// Muslim app — nearby mosques with a shared cache (Netlify Function).
// GET /api/mosques?lat=25.20&lng=55.27&r=3000
// • People near each other share one answer (≈1 km cells), saved for 7 days in Netlify Blobs and at Netlify's CDN,
//   so the free OpenStreetMap servers are asked rarely and the app keeps working when they are down.
// • Per-IP limit to stop abuse. No personal data is stored (only the rounded map cell).
import { getStore } from '@netlify/blobs';
import { serversFor, buildQuery, raceServers, cellFor } from '../../mosque-core.js';

const FRESH = 7 * 864e5, STALE_OK = 60 * 864e5, PER_IP_HOUR = 120, GLOBAL_HOUR = 900;
const UA = 'MuslimApp/6.0 (+https://muslim-app-yyun.netlify.app; nearby mosque search)';
// Netlify-Vary: each map area (lat, lng, r) is cached separately at the CDN
const json = (status, body, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache, 'netlify-vary': 'query=lat|lng|r', 'x-content-type-options': 'nosniff' } });

async function bump(store, key, max) {
  const now = Date.now();
  const rec = (await store.get(key, { type: 'json' })) || { n: 0, start: now };
  if (now - rec.start > 3600e3) { rec.n = 0; rec.start = now; }
  if (rec.n >= max) return false;
  rec.n++; await store.setJSON(key, rec); return true;
}
// a new (not yet saved) area costs one call to the free map servers: limit per person and overall
const allow = async (store, ip) => (await bump(store, 'mq-ip:' + ip, PER_IP_HOUR)) && (await bump(store, 'mq-all', GLOBAL_HOUR));

export default async (req, context) => {
  if (req.method !== 'GET') return json(405, { error: 'method' });
  const u = new URL(req.url);
  const lat = +u.searchParams.get('lat'), lng = +u.searchParams.get('lng'), r = +u.searchParams.get('r') || 3000;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return json(400, { error: 'coords' });
  if (![1000, 3000, 5000].includes(r)) return json(400, { error: 'radius' });
  const cell = cellFor(lat, lng, r);
  const store = getStore('mosques');
  const cached = await store.get('c2:' + cell.key, { type: 'json' }).catch(() => null);
  if (cached && Date.now() - cached.at < FRESH) return json(200, { ...cached, cell: cell.key, src: 'cache' }, 'public, max-age=3600, s-maxage=86400');

  const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (!(await allow(getStore('ratelimits'), ip).catch(() => true))) return cached ? json(200, { ...cached, cell: cell.key, src: 'stale' }) : json(429, { error: 'rate' });

  try {
    const list = await raceServers(serversFor(cell.lat, cell.lng), buildQuery(cell.lat, cell.lng, cell.queryRadius), { timeout: 18000, stagger: 1500, headers: { 'User-Agent': UA } });
    const rec = { at: Date.now(), lat: cell.lat, lng: cell.lng, r: cell.queryRadius, list: list.slice(0, 400) };
    await store.setJSON('c2:' + cell.key, rec).catch(() => { });
    return json(200, { ...rec, cell: cell.key, src: 'live' }, 'public, max-age=3600, s-maxage=86400');
  } catch (e) {
    if (cached && Date.now() - cached.at < STALE_OK) return json(200, { ...cached, cell: cell.key, src: 'stale' }, 'public, max-age=600');
    return json(503, { error: 'upstream' });
  }
};

export const config = { path: '/api/mosques' };
