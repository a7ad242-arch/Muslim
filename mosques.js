// Mosques from OpenStreetMap (Overpass API) + Leaflet map loader
import { fetchWithTimeout, store } from './util.js';
import { distanceKm } from './geo.js';
import { serversFor, buildQuery, raceServers } from './mosque-core.js';

const LEAF = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';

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

// Where mosque results come from, fastest first:
//  1. our own server (/api/mosques): one shared, saved answer per ~1 km area for everyone, so it is quick and
//     keeps working when the free map servers are down;
//  2. the free OpenStreetMap (Overpass) servers directly, several at once — the first good answer wins.
let apiOffUntil = 0, lastDirect = 0;
const API_R = r => r <= 1000 ? 1000 : r <= 3000 ? 3000 : 5000;
async function fromApi(lat, lng, radius) {
  if (Date.now() < apiOffUntil || /^(localhost|127\.)/.test(location.hostname)) throw new Error('api-off');
  try {
    // only the ~1 km area is sent (never the exact spot); the list is sorted by real distance on the phone
    const r = await fetchWithTimeout(`/api/mosques?lat=${lat.toFixed(2)}&lng=${lng.toFixed(2)}&r=${API_R(radius)}`, {}, 14000);
    if (r.status === 404) { apiOffUntil = Date.now() + 864e5; throw new Error('api-missing'); }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!Array.isArray(j.list)) throw new Error('bad');
    return j.list;
  } catch (e) { if (e.name === 'AbortError' || e.name === 'TimeoutError') apiOffUntil = Date.now() + 5 * 60e3; throw e; }
}
async function direct(lat, lng, radius) {
  const wait = lastDirect + 1200 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastDirect = Date.now();
  return raceServers(serversFor(lat, lng), buildQuery(lat, lng, radius, 400), { timeout: 15000, stagger: 1200 });
}
/** Mosques around a point from the network (server first, then public servers). Throws if nothing answers. */
export async function fetchMosques(lat, lng, radius) {
  try { return await fromApi(lat, lng, radius); }
  catch (e) { return await direct(lat, lng, radius); }
}

/** Mosques around a point (cached on the phone, refreshed when you move > 700 m) */
export async function mosquesNear(lat, lng, radiusM = 1500) {
  const c = store.get('nearMosques', null);
  if (c && distanceKm(lat, lng, c.lat, c.lng) < 0.7 && Date.now() - c.at < 7 * 864e5 && (c.r || 1500) >= radiusM) return c.list;
  try {
    const list = await fetchMosques(lat, lng, radiusM);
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
    list = await fetchMosques(lat, lng, radius);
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
