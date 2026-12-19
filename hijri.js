// Hijri (Umm al-Qura) calendar helpers using the browser's built-in Intl calendar — works offline
import { settings, num, DEVICE_TZ } from './util.js';

export const HIJRI_MONTHS = {
  ar: ['محرّم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوّال', 'ذو القعدة', 'ذو الحجة'],
  en: ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah']
};

let fmtCache = {};
function hijriFormatter(tz) {
  const key = tz;
  if (fmtCache[key]) return fmtCache[key];
  for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    try {
      const f = new Intl.DateTimeFormat('en-US-u-ca-' + cal + '-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: tz });
      const parts = f.formatToParts(new Date());
      if (parts.find(p => p.type === 'month') && f.resolvedOptions().calendar.startsWith('islamic')) { fmtCache[key] = f; return f; }
    } catch (e) { }
  }
  fmtCache[key] = null;
  return null;
}

// Arithmetic (tabular) fallback
function tabularHijri(date) {
  const jd = Math.floor(date.getTime() / 86400000 + 2440587.5) + 0.5;
  const l0 = Math.floor(jd - 1948439.5) + 10632;
  const n = Math.floor((l0 - 1) / 10631);
  let l = l0 - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const m = Math.floor((24 * l) / 709);
  const d = l - Math.floor((709 * m) / 24);
  const y = 30 * n + j - 30;
  return { y, m, d };
}

/** Hijri date for a timestamp. adj = day offset (moon-sighting correction) */
export function toHijri(ts, tz = DEVICE_TZ, adj = settings.hijriAdj || 0) {
  const date = new Date(ts + adj * 86400000);
  const f = hijriFormatter(tz);
  if (f) {
    try {
      const parts = f.formatToParts(date);
      const g = t => parseInt((parts.find(p => p.type === t) || {}).value, 10);
      const y = g('year') || parseInt((parts.find(p => p.type === 'relatedYear') || {}).value, 10);
      const m = g('month'), d = g('day');
      if (y && m && d) return { y, m, d };
    } catch (e) { }
  }
  return tabularHijri(date);
}

export const hijriMonths = () => HIJRI_MONTHS[settings.lang === 'ar' ? 'ar' : 'en'];
export function hijriString(h, withYear = true) {
  const lang = settings.lang === 'ar' ? 'ar' : 'en';
  const mn = HIJRI_MONTHS[lang][h.m - 1];
  const suffix = lang === 'ar' ? ' هـ' : ' AH';
  return `${num(h.d)} ${mn}${withYear ? ' ' + num(h.y) + suffix : ''}`;
}

// Notable days of the Hijri year
export const ISLAMIC_EVENTS = [
  { m: 1, d: 1, key: 'newYear' },
  { m: 1, d: 9, key: 'tasua' },
  { m: 1, d: 10, key: 'ashura' },
  { m: 3, d: 12, key: 'mawlid' },
  { m: 7, d: 27, key: 'isra' },
  { m: 8, d: 15, key: 'midShaban' },
  { m: 9, d: 1, key: 'ramadan' },
  { m: 9, d: 21, key: 'lastTen' },
  { m: 9, d: 27, key: 'qadr' },
  { m: 10, d: 1, key: 'eidFitr' },
  { m: 12, d: 1, key: 'dhulHijjah' },
  { m: 12, d: 8, key: 'tarwiyah' },
  { m: 12, d: 9, key: 'arafah' },
  { m: 12, d: 10, key: 'eidAdha' },
  { m: 12, d: 11, key: 'tashreeq' }
];

/** Find upcoming events within `days` days. Returns [{key, ts, h, daysLeft}] */
export function upcomingEvents(fromTs, tz = DEVICE_TZ, days = 390) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < days; i++) {
    const ts = fromTs + i * 86400000;
    const h = toHijri(ts, tz);
    for (const ev of ISLAMIC_EVENTS) {
      if (ev.m === h.m && ev.d === h.d) {
        const k = ev.key + h.y;
        if (!seen.has(k)) { seen.add(k); out.push({ key: ev.key, ts, h, daysLeft: i }); }
      }
    }
  }
  return out;
}
