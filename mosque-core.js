// Shared mosque search logic — used by the app (mosques.js) AND the Netlify server (netlify/functions/mosques.mjs).
// No browser-only APIs here.

// Free public Overpass servers (OpenStreetMap data). ovp.dresel.systems splits the world into regional databases.
const DRESEL = 'https://ovp.dresel.systems/';
export const FALLBACK_SERVERS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter'];

/** Which dresel regional databases cover this point (1–2; borders are approximate, so neighbours are added near them) */
export function dreselRegions(lat, lng) {
  const r = new Set();
  if (lng < -30) { if (lat > 14) r.add('api-na'); if (lat < 27 && lat > 5 && lng > -120) r.add('api-ca'); if (lat < 14) r.add('api-sa'); }
  else {
    const arabia = lng > 34.3 && lat > 12 && lat < 38;
    if (lat > 34 && lng > -25 && lng < 45) r.add('api');                                   // Europe (incl. Turkey, Cyprus)
    if (lat < 38 && lng > -20 && lng < 52 && !arabia) r.add('api-af');                    // Africa (incl. Egypt, Maghreb)
    if (lng > 25 && lat > -12 && !(lat > 34 && lng < 36)) r.add('api-as');               // Asia (incl. Arabia, Levant, Iran, South & East Asia)
    if (lat < -9 && lng > 110) r.add('api-oc');                                            // Oceania
    if (lng > 155) r.add('api-oc');
  }
  if (!r.size) r.add('api');
  return [...r].map(p => DRESEL + p + '/interpreter');
}
export const serversFor = (lat, lng) => [...dreselRegions(lat, lng), ...FALLBACK_SERVERS];

/** A light query: every place of worship + every building tagged as a mosque around a point.
 *  (Matching names like "مسجد" inside the query made servers time out; we filter here instead.) */
export function buildQuery(lat, lng, radius, max = 500) {
  const a = `(around:${Math.round(radius)},${(+lat).toFixed(5)},${(+lng).toFixed(5)})`;
  return `[out:json][timeout:20];(nwr["amenity"="place_of_worship"]${a};nwr["building"="mosque"]${a};);out tags center ${max};`;
}

const NAME_RE = /مسجد|جامع|مصل[ىي]|masjid|masjed|mosque|musall?a|\bjami|\bcami/i;
const OTHER_FAITH = /^(christian|jewish|hindu|buddhist|sikh|jain|shinto|taoist|bahai|zoroastrian)$/i;

/** Is this OpenStreetMap element a mosque or Muslim prayer room? */
export function isMosque(tg = {}) {
  if (tg.historic === 'ruins' || tg['disused:amenity'] || tg.abandoned === 'yes' || tg.disused === 'yes') return false;
  const rel = (tg.religion || '').toLowerCase();
  if (rel && OTHER_FAITH.test(rel)) return false;
  if (/^(muslim|islam|islamic)$/.test(rel)) return true;
  if (tg.building === 'mosque') return true;
  if (/^(musalla|prayer_room|mosque)$/.test(tg.place_of_worship || '')) return true;
  return NAME_RE.test(tg.name || '') || NAME_RE.test(tg['name:en'] || '') || NAME_RE.test(tg['name:ar'] || '');
}

const toRad = d => d * Math.PI / 180;
export function distanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Overpass JSON → compact mosque list (filtered, de-duplicated) */
export function parseElements(elements = []) {
  const list = [];
  for (const e of elements) {
    const tg = e.tags || {};
    if (!isMosque(tg)) continue;
    const lat = e.lat ?? (e.center && e.center.lat), lng = e.lon ?? (e.center && e.center.lon);
    if (lat == null || lng == null) continue;
    const small = tg.place_of_worship === 'musalla' || tg.place_of_worship === 'prayer_room' || /مصل[ىي]|musall?a|prayer\s*room/i.test(tg.name || '');
    list.push({ id: e.type[0] + e.id, lat: +(+lat).toFixed(6), lng: +(+lng).toFixed(6), name: tg.name || '', nameAr: tg['name:ar'] || '', nameEn: tg['name:en'] || '', small, ...(!tg.name && tg['addr:street'] ? { street: String(tg['addr:street']).slice(0, 60) } : {}) });
  }
  return dedupe(list);
}

// the same mosque is often mapped twice (a point AND a building outline)
export function dedupe(list) {
  const out = [];
  for (const m of list) {
    const twin = out.find(o => distanceKm(o.lat, o.lng, m.lat, m.lng) < 0.06 && (!o.name || !m.name || o.name === m.name));
    if (twin) { if (!twin.name && m.name) Object.assign(twin, { name: m.name, nameAr: m.nameAr, nameEn: m.nameEn }); continue; }
    out.push(m);
  }
  return out;
}

/** Ask several servers at once (staggered); the first answer that contains mosques wins and the rest are cancelled.
 *  If every server that answers finds none, the result is an empty list. Throws if no server answers. */
export async function raceServers(servers, query, { timeout = 15000, stagger = 1200, headers = {} } = {}) {
  const ctrls = servers.map(() => new AbortController());
  const timers = [];
  let emptyOk = false;
  try {
    return await new Promise((resolve, reject) => {
      let pending = servers.length, graceT = 0;
      const done = () => { if (--pending === 0) emptyOk ? resolve([]) : reject(new Error('overpass')); };
      // a server answered "no mosques here": give the others a few seconds to disagree, then accept it
      const graceEmpty = () => { if (!graceT) graceT = setTimeout(() => resolve([]), 4000); timers.push(graceT); };
      servers.forEach((url, i) => timers.push(setTimeout(async () => {
        const ctl = ctrls[i]; timers.push(setTimeout(() => ctl.abort(), timeout));
        try {
          const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers }, signal: ctl.signal });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const j = await r.json();
          if (j.remark && /error|timed out/i.test(j.remark) && !(j.elements || []).length) throw new Error('remark');
          const list = parseElements(j.elements || []);
          if (list.length) return resolve(list);
          emptyOk = true; graceEmpty();
        } catch (e) { /* try the others */ }
        done();
      }, i * stagger)));
    });
  } finally { timers.forEach(clearTimeout); ctrls.forEach(c => { try { c.abort(); } catch (e) { } }); }
}

/** Shared-cache cell for a search: rounds the point to ~1 km so nearby people share one server answer */
export function cellFor(lat, lng, radius) {
  const clat = Math.round(lat * 100) / 100, clng = Math.round(lng * 100) / 100;
  return { lat: clat, lng: clng, r: radius, queryRadius: radius + 1200, key: `${clat.toFixed(2)},${clng.toFixed(2)},${radius}` };
}
