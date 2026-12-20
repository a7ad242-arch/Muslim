// Maps: mosques of the world (OpenStreetMap) and the family map (children's live location)
import { settings, esc, icon, num, toast, debounce, sheet } from './util.js';
import { t } from './i18n.js';
import { header } from './v-settings.js';
import { loadLeaflet, OSM_TILES, OSM_ATTR, nearby, mosqueName, directionsUrl, searchPlace } from './mosques.js';
import { distanceKm, getPosition } from './geo.js';
import { family } from './family.js';
import { account } from './auth.js';
import { monitor, liveAvailable } from './childlink.js';
import { relTime } from './v-family.js';

const fmtDist = m => m < 1000 ? `${num(Math.round(m))} ${t('mShort')}` : `${num((m / 1000).toFixed(m < 10000 ? 1 : 0))} ${t('kmShort')}`;

export async function render(el, ctx) {
  return ctx.route === 'mosques' ? mosqueMap(el, ctx) : familyMap(el, ctx);
}

async function baseMap(el, center, zoom) {
  let L;
  try { L = await loadLeaflet(); }
  catch (e) { el.querySelector('.map-full').innerHTML = `<div class="empty">${icon('wifi-off')}<p>${esc(t('mapNeedsInternet'))}</p></div>`; return null; }
  if (!el.isConnected) return null;
  const map = L.map(el.querySelector('.map-full'), { zoomControl: false, attributionControl: true }).setView(center, zoom);
  L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTR }).addTo(map);
  L.control.zoom({ position: settings.lang === 'ar' || document.dir === 'rtl' ? 'topleft' : 'topright' }).addTo(map);
  setTimeout(() => map.invalidateSize(), 200);
  return { L, map };
}

// ---------------- Mosques near me / near my child ----------------
const walkMin = m => Math.max(1, Math.round(m / 80));
async function mosqueMap(el, ctx) {
  await account.readyPromise;
  const loc = settings.location;
  // who can we centre on? me, plus each linked child whose live location is shared with this parent
  if (liveAvailable()) monitor.start();
  const kidsWithLive = () => liveAvailable() ? family.kids.filter(k => { const lv = monitor.live[k.id]; return lv && lv.lat != null && lv.sharing !== false; }) : [];
  let mode = ctx.query.kid ? 'kid:' + ctx.query.kid : 'me';
  let radius = +(settings.mosqueRadius || 3000);
  let me = loc ? { lat: loc.lat, lng: loc.lng } : null;
  let area = null; // "this area" centre after the user moves the map
  el.innerHTML = `${header(t('mosquesNearby'), '#/more', `<button class="icon-btn" id="mm-search" aria-label="${esc(t('search'))}">${icon('search')}</button>`)}
    <div class="mq-controls"><div class="chips" id="mm-who"></div>
      <div class="seg sm" id="mm-r">${[1000, 3000, 5000].map(r => `<button data-r="${r}" class="${r === radius ? 'on' : ''}">${num(r / 1000)} ${esc(t('kmShort'))}</button>`).join('')}</div></div>
    <div class="map-wrap mq-map"><div class="map-full"><div class="loader"></div></div><div class="map-hint" id="mm-hint" hidden></div><button class="btn sm primary map-area-btn" id="mm-area" hidden>${icon('search')} ${esc(t('searchThisArea'))}</button></div>
    <section class="map-list"><div class="row-between"><b id="mm-title"></b><small class="muted" id="mm-count"></small></div><div id="mm-list" class="list"></div>
    <p class="tiny muted">${esc(t('mosqueDataNote'))}</p></section>`;
  const base = await baseMap(el, me ? [me.lat, me.lng] : [21.4225, 39.8262], 14);
  if (!base) return;
  const { L, map } = base;
  const layer = L.layerGroup().addTo(map);
  const pin = L.divIcon({ className: 'mq-pin', html: '<span>🕌</span>', iconSize: [30, 30], iconAnchor: [15, 15] });
  const hint = el.querySelector('#mm-hint'), areaBtn = el.querySelector('#mm-area');
  let busy = false, programmatic = false, results = [];

  const centre = () => {
    if (mode === 'area' && area) return { ...area, label: t('thisArea'), emoji: '📍' };
    if (mode.startsWith('kid:')) {
      const k = family.kids.find(x => x.id === mode.slice(4)); const lv = k && monitor.live[k.id];
      if (k && lv && lv.lat != null) return { lat: lv.lat, lng: lv.lng, label: k.name, emoji: k.avatar || '🧒' };
      mode = 'me';
    }
    return me ? { ...me, label: t('me'), emoji: '🙂' } : null;
  };
  const drawWho = () => {
    const ks = kidsWithLive();
    el.querySelector('#mm-who').innerHTML = `<button class="chip ${mode === 'me' ? 'on' : ''}" data-who="me">🙂 ${esc(t('nearMe'))}</button>` +
      ks.map(k => `<button class="chip ${mode === 'kid:' + k.id ? 'on' : ''}" data-who="kid:${esc(k.id)}">${esc(k.avatar || '🧒')} ${esc(t('nearKid', { n: k.name }))}</button>`).join('') +
      (mode === 'area' ? `<button class="chip on" data-who="area">📍 ${esc(t('thisArea'))}</button>` : '');
    el.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { mode = b.dataset.who; load(); });
  };
  const drawList = c => {
    el.querySelector('#mm-title').textContent = mode === 'me' ? t('nearestToYou') : t('nearestTo', { n: c.label });
    el.querySelector('#mm-count').textContent = results.length ? t('mosquesFound', { n: num(results.length) }) : '';
    el.querySelector('#mm-list').innerHTML = results.map((m, i) => `<div class="surah-row mq-row" data-i="${i}">
      <span class="num-badge">${num(i + 1)}</span><span class="sr-main"><b>${esc(mosqueName(m, settings.lang) || (m.small ? t('prayerRoom') : t('aMosque')))}</b><small class="muted">${fmtDist(m.meters)} · 🚶 ${esc(t('walkMin', { n: num(walkMin(m.meters)) }))}</small></span>
      <a class="btn sm ghost" href="${directionsUrl(m.lat, m.lng)}" target="_blank" rel="noopener">${icon('pin')} ${esc(t('directions'))}</a></div>`).join('')
      || `<div class="empty">${icon('mosque')}<p>${esc(t('noMosquesRadius'))}</p>${radius < 5000 ? `<button class="btn sm primary" id="mm-wider">${esc(t('searchWider'))}</button>` : ''}</div>`;
    el.querySelectorAll('.mq-row').forEach(r => r.onclick = e => { if (e.target.closest('a')) return; const m = results[+r.dataset.i]; programmatic = true; map.setView([m.lat, m.lng], 17); markers[r.dataset.i] && markers[r.dataset.i].openPopup(); });
    const w = el.querySelector('#mm-wider'); if (w) w.onclick = () => { radius = radius < 3000 ? 3000 : 5000; settings.mosqueRadius = radius; syncR(); load(); };
  };
  let markers = [];
  const syncR = () => el.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', +b.dataset.r === radius));
  const load = async () => {
    if (!el.isConnected || busy) return;
    drawWho();
    const c = centre();
    if (!c) { hint.hidden = false; hint.textContent = t('setLocationFirst'); return; }
    busy = true; areaBtn.hidden = true; hint.hidden = false; hint.textContent = t('loadingMosques');
    layer.clearLayers(); markers = [];
    L.circle([c.lat, c.lng], { radius, weight: 1, opacity: .5, fillOpacity: .05 }).addTo(layer);
    L.marker([c.lat, c.lng], { icon: L.divIcon({ className: 'kid-pin', html: `<span>${esc(c.emoji)}</span>`, iconSize: [36, 36], iconAnchor: [18, 18] }) }).addTo(layer);
    programmatic = true; { const dLat = radius / 111320, dLng = radius / (111320 * Math.max(.2, Math.cos(c.lat * Math.PI / 180))); map.fitBounds([[c.lat - dLat, c.lng - dLng], [c.lat + dLat, c.lng + dLng]], { padding: [10, 10] }); }
    try {
      results = await nearby(c.lat, c.lng, { radius, limit: 15 });
      if (!el.isConnected) return;
      results.forEach((m, i) => {
        const name = mosqueName(m, settings.lang) || (m.small ? t('prayerRoom') : t('aMosque'));
        markers[i] = L.marker([m.lat, m.lng], { icon: pin, title: name }).addTo(layer)
          .bindPopup(`<b>${esc(name)}</b><br><small>${fmtDist(m.meters)}</small><br><a href="${directionsUrl(m.lat, m.lng)}" target="_blank" rel="noopener">${esc(t('directions'))} ›</a>`);
      });
      hint.hidden = true; drawList(c);
    } catch (e) { results = []; hint.hidden = false; hint.textContent = navigator.onLine ? t('mosquesBusy') : t('mapNeedsInternet'); drawList(c); }
    finally { busy = false; setTimeout(() => { programmatic = false; }, 600); }
  };
  map.on('moveend', () => { if (!programmatic) areaBtn.hidden = false; });
  areaBtn.onclick = () => { const m = map.getCenter(); area = { lat: m.lat, lng: m.lng }; mode = 'area'; load(); };
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { radius = +b.dataset.r; settings.mosqueRadius = radius; syncR(); load(); });
  if (!me) { try { const p = await getPosition(); me = p; } catch (e) { } }
  load();
  const onLive = () => drawWho();
  monitor.addEventListener('change', onLive);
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
    }, 600));
  };
  return () => { monitor.removeEventListener('change', onLive); try { map.remove(); } catch (e) { } };
}

// ---------------- Family map (children's live location) ----------------
async function familyMap(el, ctx) {
  await account.readyPromise;
  if (!account.user) { location.hash = '#/family'; return; }
  if (!liveAvailable()) {
    el.innerHTML = `${header(t('familyMap'), '#/family')}<div class="empty">${icon('pin')}<p>${esc(t('familyMapNeedsLive'))}</p></div>`;
    return;
  }
  monitor.start();
  el.innerHTML = `${header(t('familyMap'), '#/family')}
    <div class="map-wrap"><div class="map-full"><div class="loader"></div></div></div>
    <section class="map-list"><div id="fm-list" class="list"></div><p class="tiny muted">${esc(t('familyMapNote'))}</p></section>`;
  const loc = settings.location;
  const base = await baseMap(el, loc ? [loc.lat, loc.lng] : [21.4225, 39.8262], 13);
  if (!base) return;
  const { L, map } = base;
  const layer = L.layerGroup().addTo(map);
  let fitted = false;
  const draw = () => {
    if (!el.isConnected) return;
    layer.clearLayers();
    const pts = [];
    const rows = family.kids.map(k => {
      const lv = monitor.live[k.id];
      const has = lv && lv.lat != null;
      if (has && lv.sharing !== false) {
        const ic = L.divIcon({ className: 'kid-pin', html: `<span>${esc(k.avatar || '🧒')}</span><b>${esc(k.name)}</b>`, iconSize: [44, 56], iconAnchor: [22, 50] });
        L.marker([lv.lat, lv.lng], { icon: ic }).addTo(layer).bindPopup(`<b>${esc(k.name)}</b><br><small>${esc(t('lastSeen'))}: ${esc(relTime(lv.at))}</small><br><a href="${directionsUrl(lv.lat, lv.lng)}" target="_blank" rel="noopener">${esc(t('directions'))} ›</a>`);
        if (lv.acc) L.circle([lv.lat, lv.lng], { radius: lv.acc, weight: 1, opacity: .4, fillOpacity: .08 }).addTo(layer);
        pts.push([lv.lat, lv.lng]);
      }
      const online = lv && lv.sharing !== false && Date.now() - lv.at < 3 * 60000;
      const status = !lv ? t('notLinkedYet') : lv.sharing === false ? (lv.paused ? t('sharingPaused') : t('sharingOff')) : online ? t('onlineNow') : t('lastSeen') + ' ' + relTime(lv.at);
      return `<div class="surah-row" data-k="${esc(k.id)}"><span class="kid-av sm">${esc(k.avatar)}</span><span class="sr-main"><b>${esc(k.name)}</b><small class="muted"><i class="dot-status ${online ? 'on' : ''}"></i> ${esc(status)}</small></span>${has ? `<button class="icon-btn" data-focus="${esc(k.id)}">${icon('target')}</button>` : ''}</div>`;
    }).join('');
    el.querySelector('#fm-list').innerHTML = rows || `<p class="muted center">${esc(t('noKids'))}</p>`;
    el.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { const lv = monitor.live[b.dataset.focus]; if (lv) map.setView([lv.lat, lv.lng], 17); });
    if (!fitted && pts.length) { fitted = true; pts.length === 1 ? map.setView(pts[0], 16) : map.fitBounds(pts, { padding: [40, 40] }); }
    if (ctx.query.kid && monitor.live[ctx.query.kid] && monitor.live[ctx.query.kid].lat != null && !draw.focused) { draw.focused = true; const lv = monitor.live[ctx.query.kid]; map.setView([lv.lat, lv.lng], 17); }
  };
  draw();
  monitor.addEventListener('change', draw);
  family.addEventListener('change', draw);
  const tick = setInterval(draw, 30000);
  return () => { monitor.removeEventListener('change', draw); family.removeEventListener('change', draw); clearInterval(tick); try { map.remove(); } catch (e) { } };
}
