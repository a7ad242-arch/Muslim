// Maps: mosques near me / near my child, and the family map (children's live location)
import { settings, esc, icon, num, toast, debounce, sheet } from './util.js';
import { t, tp } from './i18n.js';
import { header } from './v-settings.js';
import { nearby, nearbyCached, mosqueName, directionsUrl, searchPlace } from './mosques.js';
import { getPosition } from './geo.js';
import { family } from './family.js';
import { account } from './auth.js';
import { monitor, liveAvailable } from './childlink.js';
import { relTime } from './v-family.js';
import { createMap } from './mapkit.js';

const fmtDist = m => m < 1000 ? `${num(Math.round(m))} ${t('mShort')}` : `${num((m / 1000).toFixed(m < 10000 ? 1 : 0))} ${t('kmShort')}`;
const walkMin = m => Math.max(1, Math.round(m / 80));
// Arabic counts words differently: دقيقة واحدة، دقيقتان، ٣–١٠ دقائق، ١١+ دقيقة
const walkText = meters => { const n = walkMin(meters);
  if (settings.lang === 'ar') { if (n === 1) return t('walkMin1'); if (n === 2) return t('walkMin2'); if (n <= 10) return t('walkMinFew', { n: num(n) }); }
  return t('walkMin', { n: num(n) }); };
const MOSQUE_PIN = n => `<span class="pin-body"><b>${num(n)}</b></span>`;

export async function render(el, ctx) {
  return ctx.route === 'mosques' ? mosqueMap(el, ctx) : familyMap(el, ctx);
}

async function mapOrMessage(box, opts) {
  try { return await createMap(box, opts); }
  catch (e) { if (box.isConnected) box.innerHTML = `<div class="empty">${icon('wifi-off')}<p>${esc(t('mapNeedsInternet'))}</p></div>`; return null; }
}

// ---------------- Mosques near me / near my child ----------------
async function mosqueMap(el, ctx) {
  await account.readyPromise;
  if (liveAvailable()) monitor.start();
  const kidsWithLive = () => liveAvailable() ? family.kids.filter(k => { const lv = monitor.live[k.id]; return lv && lv.lat != null && lv.sharing !== false; }) : [];
  let mode = ctx.query.kid ? 'kid:' + ctx.query.kid : 'me';
  let radius = [1000, 3000, 5000].includes(+settings.mosqueRadius) ? +settings.mosqueRadius : 3000;
  const loc = settings.location;
  let me = loc ? { lat: loc.lat, lng: loc.lng } : null;
  let area = null, results = [], pins = [], selected = -1, reqId = 0, map = null;

  el.innerHTML = `${header(t('mosquesNearby'), '#/more', `<button class="icon-btn" id="mm-search" aria-label="${esc(t('searchPlace'))}">${icon('search')}</button>`)}
    <div class="mq-top"><div class="chips scroll-x" id="mm-who"></div>
      <div class="seg sm" id="mm-r" role="group" aria-label="${esc(t('distance'))}">${[1000, 3000, 5000].map(r => `<button data-r="${r}" class="${r === radius ? 'on' : ''}">${num(r / 1000)} ${esc(t('kmShort'))}</button>`).join('')}</div></div>
    <div class="mq-mapbox"><div class="mq-canvas"><div class="map-loading"><div class="loader"></div></div></div>
      <button class="btn sm primary map-area-btn" id="mm-area" hidden>${icon('search')} ${esc(t('searchThisArea'))}</button>
      <div class="map-status" id="mm-status" hidden></div></div>
    <section class="mq-sheet"><div class="mq-sheet-head"><b id="mm-title"></b><small class="muted" id="mm-count"></small></div>
      <div id="mm-list" class="mq-list"></div>
      <p class="tiny muted mq-note">${esc(t('mosqueDataNote'))}</p></section>`;
  const status = el.querySelector('#mm-status'), areaBtn = el.querySelector('#mm-area'), listEl = el.querySelector('#mm-list');
  const setStatus = (txt, spin) => { status.hidden = !txt; status.innerHTML = txt ? `${spin ? '<span class="spin-sm"></span>' : ''}<span>${esc(txt)}</span>` : ''; };

  const centre = () => {
    if (mode === 'area' && area) return { ...area, label: t('thisArea'), emoji: '📍' };
    if (mode.startsWith('kid:')) {
      const k = family.kids.find(x => x.id === mode.slice(4)); const lv = k && monitor.live[k.id];
      if (k && lv && lv.lat != null && lv.sharing !== false) return { lat: lv.lat, lng: lv.lng, label: k.name, emoji: k.avatar || '🧒' };
      mode = 'me';
    }
    return me ? { ...me, label: t('me'), emoji: '🙂' } : null;
  };
  const drawWho = () => {
    const ks = kidsWithLive();
    el.querySelector('#mm-who').innerHTML = `<button class="chip ${mode === 'me' ? 'on' : ''}" data-who="me">📍 ${esc(t('nearMe'))}</button>` +
      ks.map(k => `<button class="chip ${mode === 'kid:' + k.id ? 'on' : ''}" data-who="kid:${esc(k.id)}">${esc(k.avatar || '🧒')} ${esc(t('nearKid', { n: k.name }))}</button>`).join('') +
      (mode === 'area' ? `<button class="chip on" data-who="area">🗺️ ${esc(t('thisArea'))}</button>` : '');
    el.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { if (b.dataset.who === mode) return; mode = b.dataset.who; load(); });
  };
  const nameOf = m => mosqueName(m, settings.lang) || ((m.small ? t('prayerRoom') : t('aMosque')) + (m.street ? ' · ' + m.street : ''));
  const select = i => {
    selected = i;
    pins.forEach((p, j) => p.el && p.el.classList.toggle('on', j === i));
    listEl.querySelectorAll('.mq-row').forEach((r, j) => r.classList.toggle('on', j === i));
    const m = results[i]; if (!m || !map) return;
    map.setView(m.lat, m.lng, 16.5); pins[i] && pins[i].open();
  };
  const drawList = c => {
    el.querySelector('#mm-title').textContent = mode === 'me' ? t('nearestToYou') : t('nearestTo', { n: c.label });
    el.querySelector('#mm-count').textContent = results.length ? tp('mosquesFound', results.length, { n: num(results.length) }) : '';
    listEl.innerHTML = results.map((m, i) => `<div class="mq-row" data-i="${i}" role="button" tabindex="0">
        <span class="mq-num">${num(i + 1)}</span>
        <span class="sr-main"><b>${esc(nameOf(m))}</b><small class="muted">${fmtDist(m.meters)} · 🚶 ${esc(walkText(m.meters))}</small></span>
        <a class="btn sm ghost" href="${directionsUrl(m.lat, m.lng)}" target="_blank" rel="noopener" aria-label="${esc(t('directions'))}">${icon('pin')}<span>${esc(t('directions'))}</span></a></div>`).join('');
    listEl.querySelectorAll('.mq-row').forEach(r => {
      const go = e => { if (e.target.closest('a')) return; select(+r.dataset.i); el.querySelector('.mq-mapbox').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      r.onclick = go; r.onkeydown = e => { if (e.key === 'Enter') go(e); };
    });
  };
  const drawEmpty = (msg, wider) => {
    listEl.innerHTML = `<div class="empty sm">${icon('mosque')}<p>${esc(msg)}</p>${wider ? `<button class="btn sm primary" id="mm-wider">${esc(t('searchWider'))}</button>` : ''}</div>`;
    const w = el.querySelector('#mm-wider'); if (w) w.onclick = () => { radius = radius < 3000 ? 3000 : 5000; settings.mosqueRadius = radius; syncR(); load(); };
  };
  const meta = { mePin: null };
  const drawPins = c => {
    if (!map) return;
    pins.forEach(p => p.remove()); pins = [];
    if (meta.mePin) meta.mePin.remove();
    meta.mePin = map.addMarker({ lat: c.lat, lng: c.lng, html: `<span class="pin-me">${esc(c.emoji)}</span>`, className: 'me' });
    results.forEach((m, i) => pins.push(map.addMarker({
      lat: m.lat, lng: m.lng, html: MOSQUE_PIN(i + 1), className: 'mosque',
      popup: `<b>${esc(nameOf(m))}</b><br><small>${fmtDist(m.meters)} · 🚶 ${esc(walkText(m.meters))}</small><br><a href="${directionsUrl(m.lat, m.lng)}" target="_blank" rel="noopener">${esc(t('directions'))} ›</a>`,
      onClick: () => select(i)
    })));
  };
  const syncR = () => el.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', +b.dataset.r === radius));

  const load = async () => {
    if (!el.isConnected) return;
    const my = ++reqId;
    drawWho(); areaBtn.hidden = true; selected = -1;
    const c = centre();
    if (!c) { drawList({ label: '' }); drawEmpty(t('setLocationFirst')); setStatus(''); return; }
    if (map) { map.setCircle(c.lat, c.lng, radius); map.fitRadius(c.lat, c.lng, radius); }
    // 1) show what we already know instantly
    const cached = nearbyCached(c.lat, c.lng, { radius });
    if (cached) { results = cached.list; drawList(c); drawPins(c); if (!results.length) drawEmpty(t('noMosquesRadius'), radius < 5000); }
    else { results = []; drawList(c); listEl.innerHTML = '<div class="mq-skeleton"><i></i><i></i><i></i></div>'; drawPins(c); }
    // 2) refresh from the internet if nothing cached or the cache is older than a day
    if (cached && Date.now() - cached.at < 864e5) { setStatus(''); return; }
    if (!navigator.onLine) { setStatus(cached ? t('offlineShowingSaved') : t('mapNeedsInternet')); if (!cached) drawEmpty(t('mapNeedsInternet')); return; }
    setStatus(t('loadingMosques'), true);
    try {
      const fresh = await nearby(c.lat, c.lng, { radius, limit: 15, fresh: !!cached });
      if (my !== reqId || !el.isConnected) return;
      results = fresh; drawList(c); drawPins(c); setStatus('');
      if (!results.length) drawEmpty(t('noMosquesRadius'), radius < 5000);
    } catch (e) {
      if (my !== reqId || !el.isConnected) return;
      if (cached) setStatus(t('showingSaved'));
      else { setStatus(''); drawEmpty(t('mosquesBusy')); const b = document.createElement('button'); b.className = 'btn sm primary'; b.textContent = t('tryAgain'); b.onclick = load; listEl.querySelector('.empty').appendChild(b); }
    }
  };

  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (+b.dataset.r === radius) return; radius = +b.dataset.r; settings.mosqueRadius = radius; syncR(); load(); });
  areaBtn.onclick = () => { if (!map) return; area = map.center(); mode = 'area'; load(); };
  el.querySelector('#mm-search').onclick = () => {
    const s = sheet(`<h3 class="sheet-title">${esc(t('searchPlace'))}</h3><div class="search-box">${icon('search')}<input type="search" id="sp-q" placeholder="${esc(t('searchPlaceHint'))}"></div><div class="city-list" id="sp-list"></div>`);
    const inp = s.el.querySelector('#sp-q'); setTimeout(() => inp.focus(), 250);
    inp.addEventListener('input', debounce(async () => {
      const q = inp.value.trim(); if (q.length < 3) return;
      try {
        const res = await searchPlace(q, settings.lang);
        s.el.querySelector('#sp-list').innerHTML = res.map((r, i) => `<button class="city" data-i="${i}"><b>${esc(r.name.split(',')[0])}</b><small>${esc(r.name.split(',').slice(1, 3).join(','))}</small></button>`).join('') || `<p class="muted center">${esc(t('noResults'))}</p>`;
        s.el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const r = res[+b.dataset.i]; s.close(); area = { lat: r.lat, lng: r.lng }; mode = 'area'; load(); });
      } catch (e) { s.el.querySelector('#sp-list').innerHTML = `<p class="muted center">${esc(t('mapNeedsInternet'))}</p>`; }
    }, 700));
  };

  // the list can show before the map is ready
  if (!me) { try { me = await getPosition(); } catch (e) { } }
  load();
  const box = el.querySelector('.mq-canvas');
  const c0 = centre() || { lat: 21.4225, lng: 39.8262 };
  map = await mapOrMessage(box, { center: [c0.lat, c0.lng], zoom: 14 });
  if (!el.isConnected) { if (map) map.remove(); return; }
  const loading = box.querySelector('.map-loading'); if (loading) loading.remove();
  if (map) {
    const c = centre();
    if (c) { map.setCircle(c.lat, c.lng, radius); map.fitRadius(c.lat, c.lng, radius, false); drawPins(c); }
    map.onUserMove(() => { areaBtn.hidden = false; });
  }
  const onLive = () => drawWho();
  monitor.addEventListener('change', onLive);
  return () => { reqId++; monitor.removeEventListener('change', onLive); if (map) map.remove(); };
}

// ---------------- Family map ----------------
async function familyMap(el, ctx) {
  await account.readyPromise;
  if (!account.user) { location.hash = '#/family'; return; }
  if (!liveAvailable()) {
    el.innerHTML = `${header(t('familyMap'), '#/family')}<div class="empty">${icon('pin')}<p>${esc(t('familyMapNeedsLive'))}</p></div>`;
    return;
  }
  monitor.start();
  el.innerHTML = `${header(t('familyMap'), '#/family')}
    <div class="mq-mapbox tall"><div class="mq-canvas"><div class="map-loading"><div class="loader"></div></div></div></div>
    <section class="mq-sheet"><div id="fm-list" class="mq-list"></div><p class="tiny muted mq-note">${esc(t('familyMapNote'))}</p></section>`;
  const loc = settings.location;
  const box = el.querySelector('.mq-canvas');
  let map = null, pins = [], fitted = false, focused = false;
  const draw = () => {
    if (!el.isConnected) return;
    pins.forEach(p => p.remove()); pins = [];
    const pts = [];
    const rows = family.kids.map(k => {
      const lv = monitor.live[k.id];
      const has = lv && lv.lat != null && lv.sharing !== false;
      if (has && map) {
        pins.push(map.addMarker({ lat: lv.lat, lng: lv.lng, className: 'kid', html: `<span class="pin-kid"><i>${esc(k.avatar || '🧒')}</i><b>${esc(k.name)}</b></span>`,
          popup: `<b>${esc(k.name)}</b><br><small>${esc(t('lastSeen'))}: ${esc(relTime(lv.at))}</small><br><a href="${directionsUrl(lv.lat, lv.lng)}" target="_blank" rel="noopener">${esc(t('directions'))} ›</a>` }));
        pts.push([lv.lat, lv.lng]);
      }
      const online = lv && lv.sharing !== false && Date.now() - lv.at < 3 * 60000;
      const st = !lv ? t('notLinkedYet') : lv.sharing === false ? (lv.paused ? t('sharingPaused') : t('sharingOff')) : online ? t('onlineNow') : t('lastSeen') + ' ' + relTime(lv.at);
      return `<div class="mq-row"><span class="kid-av sm">${esc(k.avatar || '🧒')}</span><span class="sr-main"><b>${esc(k.name)}</b><small class="muted"><i class="dot-status ${online ? 'on' : ''}"></i> ${esc(st)}</small></span>
        ${has ? `<button class="icon-btn" data-focus="${esc(k.id)}" aria-label="${esc(t('showOnMap'))}">${icon('target')}</button><a class="icon-btn" href="#/mosques?kid=${esc(k.id)}" aria-label="${esc(t('nearKid', { n: k.name }))}">${icon('mosque')}</a>` : ''}</div>`;
    }).join('');
    el.querySelector('#fm-list').innerHTML = rows || `<div class="empty sm"><p>${esc(t('noKids'))}</p><a class="btn sm primary" href="#/settings?sec=family">${esc(t('addChild'))}</a></div>`;
    el.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { const lv = monitor.live[b.dataset.focus]; if (lv && map) { map.setView(lv.lat, lv.lng, 16.5); el.querySelector('.mq-mapbox').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    if (map && !fitted && pts.length) { fitted = true; map.fitPoints(pts); }
    const fk = ctx.query.kid && monitor.live[ctx.query.kid];
    if (map && fk && fk.lat != null && !focused) { focused = true; map.setView(fk.lat, fk.lng, 16.5); }
  };
  draw();
  map = await mapOrMessage(box, { center: loc ? [loc.lat, loc.lng] : [21.4225, 39.8262], zoom: 13 });
  if (!el.isConnected) { if (map) map.remove(); return; }
  const loading = box.querySelector('.map-loading'); if (loading) loading.remove();
  draw();
  monitor.addEventListener('change', draw);
  family.addEventListener('change', draw);
  const tick = setInterval(draw, 30000);
  return () => { monitor.removeEventListener('change', draw); family.removeEventListener('change', draw); clearInterval(tick); if (map) map.remove(); };
}
