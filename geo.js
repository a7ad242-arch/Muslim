// Location, Qibla bearing, sun position, reverse geocoding
import { settings, DEVICE_TZ, fetchWithTimeout } from './util.js';
import { CITIES } from './cities.js';
import { sunPosition } from './prayer.js';

export const KAABA = { lat: 21.4224779, lng: 39.8251832 };
const R = Math.PI / 180;

/** Great-circle initial bearing from point to the Kaaba (degrees from true north) */
export function qiblaBearing(lat, lng) {
  const φ1 = lat * R, φ2 = KAABA.lat * R, Δλ = (KAABA.lng - lng) * R;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (Math.atan2(y, x) / R + 360) % 360;
}
export function distanceKm(lat1, lng1, lat2 = KAABA.lat, lng2 = KAABA.lng) {
  const dφ = (lat2 - lat1) * R, dλ = (lng2 - lng1) * R;
  const a = Math.sin(dφ / 2) ** 2 + Math.cos(lat1 * R) * Math.cos(lat2 * R) * Math.sin(dλ / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Sun azimuth (deg from true north) and altitude for a timestamp and location */
export function sunAzimuth(ts, lat, lng) {
  const jd = ts / 86400000 + 2440587.5;
  const { declination, equation } = sunPosition(jd);
  const d = new Date(ts);
  const utcH = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  const solarTime = utcH + lng / 15 + equation; // hours
  const H = (solarTime - 12) * 15 * R; // hour angle
  const φ = lat * R, δ = declination * R;
  const alt = Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(H));
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(φ) - Math.tan(δ) * Math.cos(φ));
  az = (az / R + 180 + 360) % 360;
  return { azimuth: az, altitude: alt / R };
}

export function nearestCity(lat, lng) {
  let best = null, bd = Infinity;
  for (const c of CITIES) {
    const dd = distanceKm(lat, lng, c[3], c[4]);
    if (dd < bd) { bd = dd; best = c; }
  }
  return { city: best, km: bd };
}

export function cityToLocation(c) {
  return { name: c[0], nameAr: c[1], cc: c[2], lat: c[3], lng: c[4], tz: c[5], source: 'city' };
}

export function locationName(loc) {
  if (!loc) return '';
  return (settings.lang === 'ar' ? (loc.nameAr || loc.name) : (loc.name || loc.nameAr)) || `${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)}`;
}

export function getPosition(opts = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, altitude: p.coords.altitude }),
      err => reject(err),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5 * 60 * 1000, ...opts }
    );
  });
}

/** Turn coordinates into a full location object. Uses free reverse-geocoding when online, falls back to nearest built-in city. */
export async function buildLocation(lat, lng, source = 'gps') {
  const near = nearestCity(lat, lng);
  const loc = { lat, lng, tz: DEVICE_TZ, source, cc: near.km < 400 ? near.city[2] : '', name: '', nameAr: '' };
  if (near.km < 40) { loc.name = near.city[0]; loc.nameAr = near.city[1]; }
  else if (near.km < 400) { loc.name = `Near ${near.city[0]}`; loc.nameAr = `بالقرب من ${near.city[1]}`; }
  try {
    const [en, ar] = await Promise.all(['en', 'ar'].map(lang =>
      fetchWithTimeout(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=${lang}`, {}, 8000)
        .then(r => r.ok ? r.json() : null).catch(() => null)));
    if (en) {
      loc.name = en.city || en.locality || en.principalSubdivision || loc.name;
      loc.cc = (en.countryCode || loc.cc || '').toUpperCase();
      loc.country = en.countryName || '';
    }
    if (ar) { loc.nameAr = ar.city || ar.locality || ar.principalSubdivision || loc.nameAr; loc.countryAr = ar.countryName || ''; }
  } catch (e) { /* offline: keep built-in names */ }
  if (!loc.name) loc.name = `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
  if (!loc.nameAr) loc.nameAr = loc.name;
  return loc;
}
