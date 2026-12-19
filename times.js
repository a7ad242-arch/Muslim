// Prayer schedule service: today's/tomorrow's times, next prayer, iqama
import { settings, DEVICE_TZ } from './util.js';
import { computeTimes, defaultMethodFor, ymdInTz, addDays, weekdayInTz, ADHAN_PRAYERS, METHODS } from './prayer.js';
import { toHijri } from './hijri.js';

export const loc = () => settings.location;
export const tz = () => (settings.location && settings.location.tz) || DEVICE_TZ;
export function methodId() {
  const l = loc();
  const m = settings.method;
  if (m && METHODS[m]) return m;
  return defaultMethodFor(l && l.cc, tz());
}

const cache = new Map();
export function clearTimesCache() { cache.clear(); }

/** Times for a given local date {y,m,d} → {fajr, sunrise, ..., isha, iqama:{...}, friday, ramadan} */
export function timesFor(ymd) {
  const l = loc();
  if (!l) return null;
  const key = `${ymd.y}-${ymd.m}-${ymd.d}|${l.lat},${l.lng}|${methodId()}|${settings.asr}|${settings.highLat}|${JSON.stringify(settings.adjust)}|${JSON.stringify(settings.iqama)}|${settings.hijriAdj}|${settings.fajrAngle},${settings.ishaAngle}|${settings.ramadanIsha120}`;
  if (cache.has(key)) return cache.get(key);
  const noon = Date.UTC(ymd.y, ymd.m - 1, ymd.d, 12) - (l.lng / 15) * 3600000;
  const h = toHijri(noon, tz());
  const ramadan = h.m === 9;
  const T = computeTimes(ymd.y, ymd.m, ymd.d, l.lat, l.lng, {
    method: methodId(), asr: settings.asr, highLat: settings.highLat, adjust: settings.adjust,
    ramadan, ramadanIsha120: settings.ramadanIsha120, fajrAngle: settings.fajrAngle, ishaAngle: settings.ishaAngle
  });
  const friday = weekdayInTz(noon, tz()) === 5;
  const iq = settings.iqama || {};
  T.iqama = {};
  for (const p of ADHAN_PRAYERS) {
    const off = (p === 'dhuhr' && friday) ? (iq.jumuah ?? 30) : (iq[p] ?? 0);
    T.iqama[p] = T[p] != null ? T[p] + off * 60000 : null;
  }
  T.friday = friday; T.ramadan = ramadan; T.hijri = h; T.ymd = ymd;
  cache.set(key, T);
  if (cache.size > 120) cache.delete(cache.keys().next().value);
  return T;
}

export const todayYmd = (now = Date.now()) => ymdInTz(now, tz());
export function today(now = Date.now()) { return timesFor(todayYmd(now)); }
export function tomorrow(now = Date.now()) { return timesFor(addDays(todayYmd(now), 1)); }
export function yesterday(now = Date.now()) { return timesFor(addDays(todayYmd(now), -1)); }

/** Next adhan (fajr..isha) after now, plus current prayer window */
export function prayerStatus(now = Date.now()) {
  const t0 = today(now); if (!t0) return null;
  const t1 = tomorrow(now);
  const list = [];
  for (const T of [yesterday(now), t0, t1]) for (const p of ADHAN_PRAYERS) if (T[p]) list.push({ p, ts: T[p], iqama: T.iqama[p], T });
  list.sort((a, b) => a.ts - b.ts);
  const nextIdx = list.findIndex(x => x.ts > now);
  const next = list[nextIdx];
  const current = list[nextIdx - 1];
  // pending iqama: adhan passed but iqama still ahead
  const pendingIqama = current && current.iqama > now ? current : null;
  return { today: t0, tomorrow: t1, next, current, pendingIqama };
}

/** Upcoming schedulable events for notifications in the next ~36h */
export function upcomingEvents(now = Date.now()) {
  const out = [];
  const t0 = today(now), t1 = tomorrow(now);
  if (!t0) return out;
  for (const T of [t0, t1]) {
    const dayKey = `${T.ymd.y}${T.ymd.m}${T.ymd.d}`;
    for (const p of ADHAN_PRAYERS) {
      if (!T[p]) continue;
      out.push({ type: 'adhan', p, ts: T[p], key: `adhan-${p}-${dayKey}`, friday: T.friday });
      if (settings.preReminder > 0) out.push({ type: 'pre', p, ts: T[p] - settings.preReminder * 60000, key: `pre-${p}-${dayKey}`, friday: T.friday });
      if (settings.iqamaAlert && T.iqama[p] && T.iqama[p] !== T[p]) out.push({ type: 'iqama', p, ts: T.iqama[p], key: `iqama-${p}-${dayKey}`, friday: T.friday });
    }
    if (settings.notify.sunrise && T.sunrise) out.push({ type: 'sunrise', p: 'sunrise', ts: T.sunrise, key: `sunrise-${dayKey}` });
    if (settings.athkarReminder) {
      if (T.fajr) out.push({ type: 'athkar', p: 'morning', ts: T.fajr + 30 * 60000, key: `ath-m-${dayKey}` });
      if (T.asr) out.push({ type: 'athkar', p: 'evening', ts: T.asr + 30 * 60000, key: `ath-e-${dayKey}` });
    }
    if (settings.fridayKahf && T.friday && T.sunrise) out.push({ type: 'kahf', p: 'kahf', ts: T.sunrise + 2 * 3600000, key: `kahf-${dayKey}` });
  }
  return out.filter(e => e.ts > now - 3 * 60000).sort((a, b) => a.ts - b.ts);
}
