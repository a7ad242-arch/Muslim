// Mosques from OpenStreetMap (Overpass API) + Leaflet map loader
import { fetchWithTimeout, store } from './util.js';
import { distanceKm } from './geo.js';

const LEAF = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

let leafletP = null;
export function loadLeaflet() {
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (leafletP) return leafletP;
  leafletP = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = LEAF + 'leaflet.css';
    document.head.appendChild(css);
    const s = document.createElement('script');
    s.src = LEAF + 'leaflet.js';
    s.onload = () => window.L ? resolve(window.L) : reject(new Error('leaflet'));
    s.onerror = () => { leafletP = null; s.remove(); reject(new Error('leaflet')); };
    document.head.appendChild(s);
  });
  return leafletP;
}

export const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

function toMosque(e) {
  const lat = e.lat ?? (e.center && e.center.lat), lng = e.lon ?? (e.center && e.center.lon);
  if (lat == null || lng == null) return null;
  const tg = e.tags || {};
  const small = tg.place_of_worship === 'musalla' || tg.place_of_worship === 'prayer_room' || /مصل[ىي]|musall?a|prayer\s*room/i.test(tg.name || '');
  return { id: e.type[0] + e.id, lat, lng, name: tg.name || '', nameAr: tg['name:ar'] || '', nameEn: tg['name:en'] || '', small, jumuah: /friday|jum/i.test(tg.description || '') };
}

// remove duplicates: the same mosque is often mapped as a point AND a building outline
function dedupe(list) {
  const out = [];
  for (const m of list) {
    const twin = out.find(o => distanceKm(o.lat, o.lng, m.lat, m.lng) < 0.06 && (!o.name || !m.name || o.name === m.name));
    if (twin) { if (!twin.name && m.name) Object.assign(twin, { name: m.name, nameAr: m.nameAr, nameEn: m.nameEn }); continue; }
    out.push(m);
  }
  return out;
}

let lastCall = 0;
/** Ask the public Overpass servers. Instead of waiting up to 25 s for each server in turn (the old "frozen" feeling),
 *  start with the first server and bring in the next ones after a short delay; the first good answer wins and the rest are cancelled. */
async function overpass(query, { timeout = 14000 } = {}) {
  const wait = lastCall + 1200 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastCall = Date.now();
  const ctrls = OVERPASS.map(() => new AbortController());
  const timers = [];
  const attempt = (base, i) => new Promise((resolve, reject) => {
    timers.push(setTimeout(async () => {
      const ctl = ctrls[i]; const kill = setTimeout(() => ctl.abort(), timeout); timers.push(kill);
      try {
        const r = await fetch(base, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        resolve(await r.json());
      } catch (e) { reject(e); }
    }, i * 2500));
  });
  try {
    const j = await Promise.any(OVERPASS.map(attempt));
    return dedupe((j.elements || []).map(toMosque).filter(Boolean));
  } catch (e) { throw new Error('overpass'); }
  finally { timers.forEach(clearTimeout); ctrls.forEach(c => { try { c.abort(); } catch (e) { } }); }
}
// Everything OpenStreetMap uses for mosques and prayer rooms (including ones mapped without a religion tag)
const NAME_RE = 'مسجد|جامع|مصلى|مصلي|masjid|masjed|mosque|musall?a|jami|cami';
const Q = (sel, max = 600) => `[out:json][timeout:15];(
nwr["amenity"="place_of_worship"]["religion"~"^(muslim|islam|islamic)$"]${sel};
nwr["building"="mosque"]${sel};
nwr["amenity"="place_of_worship"][!"religion"]["name"~"${NAME_RE}",i]${sel};
nwr["place_of_worship"~"^(musalla|prayer_room|mosque)$"]["religion"!~"^(christian|jewish|hindu|buddhist|sikh)$"]${sel};
);out center ${max};`;

/** Mosques inside a map area {s,w,n,e} */
const bboxCache = new Map();
export async function mosquesInBox(b) {
  const r = v => Math.round(v * 50) / 50; // ~2 km grid to reuse results
  const key = [r(b.s), r(b.w), r(b.n), r(b.e)].join(',');
  if (bboxCache.has(key)) return bboxCache.get(key);
  const list = await overpass(Q(`(${b.s},${b.w},${b.n},${b.e})`));
  bboxCache.set(key, list);
  if (bboxCache.size > 40) bboxCache.delete(bboxCache.keys().next().value);
  return list;
}

/** Mosques around a point (cached on the phone, refreshed when you move > 700 m) */
export async function mosquesNear(lat, lng, radiusM = 1500) {
  const c = store.get('nearMosques', null);
  if (c && distanceKm(lat, lng, c.lat, c.lng) < 0.7 && Date.now() - c.at < 7 * 864e5 && (c.r || 1500) >= radiusM) return c.list;
  try {
    const list = await overpass(Q(`(around:${radiusM},${lat},${lng})`));
    store.set('nearMosques', { lat, lng, r: radiusM, at: Date.now(), list: list.slice(0, 200) });
    return list;
  } catch (e) { return c ? c.list : []; }
}

/** Cached nearest mosques for instant display (or null). Same shape as nearby(). */
export function nearbyCached(lat, lng, { radius = 3000, limit = 15 } = {}) {
  const cache = store.get('mqNearby', {});
  // any cached search whose centre is within 400 m and whose radius covers this one
  const hit = Object.values(cache).filter(c => c.lat != null && c.r >= radius && distanceKm(lat, lng, c.lat, c.lng) < 0.4).sort((a, b) => b.at - a.at)[0];
  if (!hit) return null;
  return { at: hit.at, list: rank(hit.list, lat, lng, radius, limit) };
}
const rank = (list, lat, lng, radius, limit) => list.map(m => ({ ...m, meters: distanceKm(lat, lng, m.lat, m.lng) * 1000 })).filter(m => m.meters <= radius * 1.05).sort((a, b) => a.meters - b.meters).slice(0, limit);

/** The nearest mosques to a point, sorted by distance: [{...mosque, meters}] (cached 7 days per ~100 m area) */
export async function nearby(lat, lng, { radius = 3000, limit = 15, fresh = false } = {}) {
  const key = `mq:${lat.toFixed(3)},${lng.toFixed(3)},${radius}`;
  const cache = store.get('mqNearby', {});
  let list;
  if (!fresh && cache[key] && Date.now() - cache[key].at < 7 * 864e5) list = cache[key].list;
  else {
    list = await overpass(Q(`(around:${radius},${lat},${lng})`, 400));
    const keys = Object.keys(cache); if (keys.length > 15) delete cache[keys.sort((a, b) => cache[a].at - cache[b].at)[0]];
    cache[key] = { at: Date.now(), lat, lng, r: radius, list: list.slice(0, 300) };
    store.set('mqNearby', cache);
  }
  return rank(list, lat, lng, radius, limit);
}
export function nearest(list, lat, lng) {
  let best = null, bd = Infinity;
  for (const m of list) { const d = distanceKm(lat, lng, m.lat, m.lng) * 1000; if (d < bd) { bd = d; best = m; } }
  return best ? { mosque: best, meters: bd } : null;
}
export const mosqueName = (m, lang) => (lang === 'ar' ? (m.nameAr || m.name) : (m.nameEn || m.name)) || '';

export function directionsUrl(lat, lng) {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return ios ? `https://maps.apple.com/?daddr=${lat},${lng}` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** Search a place by name (OpenStreetMap Nominatim) */
export async function searchPlace(q, lang) {
  const r = await fetchWithTimeout(`https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=${lang}&q=${encodeURIComponent(q)}`, {}, 12000);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (await r.json()).map(x => ({ name: x.display_name, lat: +x.lat, lng: +x.lon, box: x.boundingbox && x.boundingbox.map(Number) }));
}
