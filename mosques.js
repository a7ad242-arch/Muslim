// Mosques from OpenStreetMap (Overpass API) + Leaflet map loader
import { fetchWithTimeout, store } from './util.js';
import { distanceKm } from './geo.js';

const LEAF = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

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
  return { id: e.type[0] + e.id, lat, lng, name: tg.name || '', nameAr: tg['name:ar'] || '', nameEn: tg['name:en'] || '', jumuah: /friday|jum/i.test(tg.description || '') };
}

async function overpass(query) {
  let lastErr;
  for (const base of OVERPASS) {
    try {
      const r = await fetchWithTimeout(base, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 25000);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      return (j.elements || []).map(toMosque).filter(Boolean);
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('overpass');
}
const Q = sel => `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"]${sel};way["amenity"="place_of_worship"]["religion"="muslim"]${sel};relation["amenity"="place_of_worship"]["religion"="muslim"]${sel};);out center 600;`;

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
  if (c && distanceKm(lat, lng, c.lat, c.lng) < 0.7 && Date.now() - c.at < 7 * 864e5) return c.list;
  try {
    const list = await overpass(Q(`(around:${radiusM},${lat},${lng})`));
    store.set('nearMosques', { lat, lng, at: Date.now(), list: list.slice(0, 200) });
    return list;
  } catch (e) { return c ? c.list : []; }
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
