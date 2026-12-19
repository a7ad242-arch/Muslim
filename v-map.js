// Maps: mosques of the world (OpenStreetMap) and the family map (children's live location)
import { settings, esc, icon, num, toast, debounce, sheet } from './util.js';
import { t } from './i18n.js';
import { header } from './v-settings.js';
import { loadLeaflet, OSM_TILES, OSM_ATTR, mosquesInBox, mosqueName, directionsUrl, searchPlace } from './mosques.js';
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

// ---------------- Mosques of the world ----------------
async function mosqueMap(el) {
  const loc = settings.location;
  const start = loc ? [loc.lat, loc.lng] : [21.4225, 39.8262];
  el.innerHTML = `${header(t('mosqueMap'), '#/more', `<button class="icon-btn" id="mm-search" aria-label="${esc(t('search'))}">${icon('search')}</button><button class="icon-btn" id="mm-me" aria-label="${esc(t('useMyLocation'))}">${icon('pin')}</button>`)}
    <div class="map-wrap"><div class="map-full"><div class="loader"></div></div><div class="map-hint" id="mm-hint"></div></div>
    <section class="map-list"><div class="row-between"><b>${esc(t('nearestMosques'))}</b><small class="muted" id="mm-count"></small></div><div id="mm-list" class="list"></div></section>`;
  const base = await baseMap(el, start, 14);
  if (!base) return;
  const { L, map } = base;
  const layer = L.layerGroup().addTo(map);
  const pin = L.divIcon({ className: 'mq-pin', html: '<span>🕌</span>', iconSize: [30, 30], iconAnchor: [15, 15] });
  let me = loc ? { lat: loc.lat, lng: loc.lng } : null;
  let meMarker = me ? L.circleMarker([me.lat, me.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).addTo(map) : null;
  let current = [];
  const hint = el.querySelector('#mm-hint');
  const drawList = () => {
    const c = map.getCenter();
    const ref = me || { lat: c.lat, lng: c.lng };
    const sorted = current.map(m => ({ m, d: distanceKm(ref.lat, ref.lng, m.lat, m.lng) * 1000 })).sort((a, b) => a.d - b.d).slice(0, 25);
    el.querySelector('#mm-count').textContent = current.length ? t('mosquesFound', { n: num(current.length) }) : '';
    el.querySelector('#mm-list').innerHTML = sorted.map(({ m, d }) => `<div class="surah-row mq-row" data-id="${esc(m.id)}">
      <span class="num-badge">🕌</span><span class="sr-main"><b>${esc(mosqueName(m, settings.lang) || t('aMosque'))}</b><small class="muted">${fmtDist(d)}</small></span>
      <a class="icon-btn" href="${directionsUrl(m.lat, m.lng)}" target="_blank" rel="noopener" aria-label="${esc(t('directions'))}">${icon('pin')}</a></div>`).join('') || `<p class="muted center tiny">${esc(map.getZoom() < 12 ? t('zoomInMosques') : t('noMosquesHere'))}</p>`;
    el.querySelectorAll('.mq-row').forEach(r => r.onclick = e => { if (e.target.closest('a')) return; const m = current.find(x => x.id === r.dataset.id); if (m) { map.setView([m.lat, m.lng], 17); openPopup(m); } });
  };
  const markers = {};
  const openPopup = m => { const mk = markers[m.id]; if (mk) mk.openPopup(); };
  const load = debounce(async () => {
    if (!el.isConnected) return;
    if (map.getZoom() < 12) { hint.textContent = t('zoomInMosques'); hint.hidden = false; layer.clearLayers(); current = []; drawList(); return; }
    const b = map.getBounds();
    hint.textContent = t('loadingMosques'); hint.hidden = false;
    try {
      current = await mosquesInBox({ s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() });
      if (!el.isConnected) return;
      layer.clearLayers();
      for (const m of current) {
        const name = mosqueName(m, settings.lang) || t('aMosque');
        const ref = me || map.getCenter();
        const d = distanceKm(ref.lat, ref.lng ?? ref.lon, m.lat, m.lng) * 1000;
        markers[m.id] = L.marker([m.lat, m.lng], { icon: pin, title: name }).addTo(layer)
          .bindPopup(`<b>${esc(name)}</b><br><small>${fmtDist(d)}</small><br><a href="${directionsUrl(m.lat, m.lng)}" target="_blank" rel="noopener">${esc(t('directions'))} ›</a>`);
      }
      hint.hidden = !!current.length; hint.textContent = current.length ? '' : t('noMosquesHere');
      drawList();
    } catch (e) { hint.hidden = false; hint.textContent = navigator.onLine ? t('mosquesBusy') : t('mapNeedsInternet'); }
  }, 700);
  map.on('moveend', load);
  load();
  el.querySelector('#mm-me').onclick = async () => {
    try {
      const p = await getPosition();
      me = p; if (meMarker) meMarker.setLatLng([p.lat, p.lng]); else meMarker = L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).addTo(map);
      map.setView([p.lat, p.lng], 15);
    } catch (e) { toast(t('locationFailed')); }
  };
  el.querySelector('#mm-search').onclick = () => {
    const s = sheet(`<h3 class="sheet-title">${esc(t('searchPlace'))}</h3><div class="search-box">${icon('search')}<input type="search" id="sp-q" placeholder="${esc(t('searchPlaceHint'))}"></div><div class="city-list" id="sp-list"></div>`);
    const inp = s.el.querySelector('#sp-q'); setTimeout(() => inp.focus(), 250);
    inp.addEventListener('input', debounce(async () => {
      const q = inp.value.trim(); if (q.length < 3) return;
      try {
        const res = await searchPlace(q, settings.lang);
        s.el.querySelector('#sp-list').innerHTML = res.map((r, i) => `<button class="city" data-i="${i}"><b>${esc(r.name.split(',')[0])}</b><small>${esc(r.name.split(',').slice(1, 3).join(','))}</small></button>`).join('') || `<p class="muted center">${esc(t('noResults'))}</p>`;
        s.el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const r = res[+b.dataset.i]; s.close(); map.setView([r.lat, r.lng], 14); });
      } catch (e) { s.el.querySelector('#sp-list').innerHTML = `<p class="muted center">${esc(t('mapNeedsInternet'))}</p>`; }
    }, 500));
  };
  return () => { try { map.remove(); } catch (e) { } };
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
