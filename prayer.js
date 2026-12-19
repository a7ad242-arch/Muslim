// Prayer times engine — fully offline astronomical calculation
// Based on the well-known PrayTimes.org algorithm (sun position by the U.S. Naval Observatory approximation)

const DEG = Math.PI / 180;
const dsin = d => Math.sin(d * DEG);
const dcos = d => Math.cos(d * DEG);
const dtan = d => Math.tan(d * DEG);
const darcsin = x => Math.asin(x) / DEG;
const darccos = x => Math.acos(x) / DEG;
const darctan2 = (y, x) => Math.atan2(y, x) / DEG;
const darccot = x => Math.atan(1 / x) / DEG;
const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
const fixAngle = a => fix(a, 360);
const fixHour = a => fix(a, 24);
const timeDiff = (t1, t2) => fixHour(t2 - t1);

export const METHODS = {
  dubai:     { name: { en: 'UAE — General Authority of Islamic Affairs (Dubai)', ar: 'الإمارات — الهيئة العامة للشؤون الإسلامية' }, fajr: 18.2, isha: 18.2 },
  makkah:    { name: { en: 'Umm Al-Qura University, Makkah', ar: 'جامعة أم القرى، مكة المكرمة' }, fajr: 18.5, ishaMin: 90 },
  mwl:       { name: { en: 'Muslim World League', ar: 'رابطة العالم الإسلامي' }, fajr: 18, isha: 17 },
  egypt:     { name: { en: 'Egyptian General Authority of Survey', ar: 'الهيئة المصرية العامة للمساحة' }, fajr: 19.5, isha: 17.5 },
  karachi:   { name: { en: 'University of Islamic Sciences, Karachi', ar: 'جامعة العلوم الإسلامية، كراتشي' }, fajr: 18, isha: 18 },
  isna:      { name: { en: 'Islamic Society of North America (ISNA)', ar: 'الجمعية الإسلامية لأمريكا الشمالية' }, fajr: 15, isha: 15 },
  gulf:      { name: { en: 'Gulf Region', ar: 'منطقة الخليج' }, fajr: 19.5, ishaMin: 90 },
  kuwait:    { name: { en: 'Kuwait', ar: 'الكويت' }, fajr: 18, isha: 17.5 },
  qatar:     { name: { en: 'Qatar', ar: 'قطر' }, fajr: 18, ishaMin: 90 },
  oman:      { name: { en: 'Oman', ar: 'سلطنة عُمان' }, fajr: 18, isha: 18, adj: { dhuhr: 5, asr: 5, maghrib: 5 } },
  jordan:    { name: { en: 'Jordan', ar: 'الأردن' }, fajr: 18, isha: 18, adj: { maghrib: 5 } },
  singapore: { name: { en: 'Majlis Ugama Islam Singapura', ar: 'سنغافورة' }, fajr: 20, isha: 18 },
  jakim:     { name: { en: 'JAKIM, Malaysia', ar: 'ماليزيا (جاكيم)' }, fajr: 20, isha: 18 },
  kemenag:   { name: { en: 'Kemenag, Indonesia', ar: 'إندونيسيا' }, fajr: 20, isha: 18 },
  turkey:    { name: { en: 'Diyanet, Turkey', ar: 'رئاسة الشؤون الدينية التركية' }, fajr: 18, isha: 17, adj: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } },
  tehran:    { name: { en: 'Institute of Geophysics, Tehran', ar: 'معهد الجيوفيزياء، طهران' }, fajr: 17.7, isha: 14, maghribAngle: 4.5, midnight: 'jafari' },
  jafari:    { name: { en: 'Shia Ithna-Ashari (Jafari)', ar: 'الشيعة الإثنا عشرية (جعفري)' }, fajr: 16, isha: 14, maghribAngle: 4, midnight: 'jafari' },
  russia:    { name: { en: 'Spiritual Administration of Muslims of Russia', ar: 'الإدارة الدينية لمسلمي روسيا' }, fajr: 16, isha: 15 },
  france:    { name: { en: 'Union of Islamic Organisations of France (12°)', ar: 'اتحاد المنظمات الإسلامية في فرنسا' }, fajr: 12, isha: 12 },
  morocco:   { name: { en: 'Morocco', ar: 'المغرب' }, fajr: 19, isha: 17, adj: { dhuhr: 5, maghrib: 5 } },
  algeria:   { name: { en: 'Algeria', ar: 'الجزائر' }, fajr: 18, isha: 17, adj: { maghrib: 3 } },
  tunisia:   { name: { en: 'Tunisia', ar: 'تونس' }, fajr: 18, isha: 18 },
  moonsighting: { name: { en: 'Moonsighting Committee (simplified 18°)', ar: 'لجنة رؤية الهلال (مبسّط)' }, fajr: 18, isha: 18 },
  custom:    { name: { en: 'Custom angles', ar: 'زوايا مخصصة' }, fajr: 18, isha: 17 }
};

// Default method by ISO country code
const COUNTRY_METHOD = {
  AE: 'dubai', SA: 'makkah', QA: 'qatar', KW: 'kuwait', BH: 'gulf', OM: 'oman', YE: 'makkah',
  EG: 'egypt', SD: 'egypt', LY: 'egypt', SY: 'egypt', LB: 'egypt', IQ: 'egypt', PS: 'egypt', JO: 'jordan',
  MA: 'morocco', DZ: 'algeria', TN: 'tunisia', MR: 'mwl',
  PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi',
  ID: 'kemenag', MY: 'jakim', SG: 'singapore', BN: 'jakim',
  TR: 'turkey', IR: 'tehran', RU: 'russia', FR: 'france',
  US: 'isna', CA: 'isna', GB: 'moonsighting'
};
const TZ_METHOD = {
  'Asia/Dubai': 'dubai', 'Asia/Muscat': 'oman', 'Asia/Riyadh': 'makkah', 'Asia/Qatar': 'qatar', 'Asia/Kuwait': 'kuwait',
  'Asia/Bahrain': 'gulf', 'Africa/Cairo': 'egypt', 'Asia/Amman': 'jordan', 'Asia/Karachi': 'karachi', 'Asia/Kolkata': 'karachi',
  'Asia/Dhaka': 'karachi', 'Asia/Jakarta': 'kemenag', 'Asia/Kuala_Lumpur': 'jakim', 'Asia/Singapore': 'singapore',
  'Europe/Istanbul': 'turkey', 'Asia/Tehran': 'tehran', 'Europe/Moscow': 'russia', 'Europe/Paris': 'france',
  'Africa/Casablanca': 'morocco', 'Africa/Algiers': 'algeria', 'Africa/Tunis': 'tunisia', 'Europe/London': 'moonsighting',
  'America/New_York': 'isna', 'America/Chicago': 'isna', 'America/Denver': 'isna', 'America/Los_Angeles': 'isna', 'America/Toronto': 'isna'
};
export function defaultMethodFor(cc, tz) {
  if (cc && COUNTRY_METHOD[cc.toUpperCase()]) return COUNTRY_METHOD[cc.toUpperCase()];
  if (tz && TZ_METHOD[tz]) return TZ_METHOD[tz];
  if (tz && tz.startsWith('America/')) return 'isna';
  return 'mwl';
}

function julian(year, month, day) {
  if (month <= 2) { year -= 1; month += 12; }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

export function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqt = q / 15 - fixHour(RA);
  const decl = darcsin(dsin(e) * dsin(L));
  return { declination: decl, equation: eqt };
}

/**
 * Compute prayer times for a calendar date (y, m 1-12, d) at the given location.
 * Returns absolute timestamps (ms since epoch) so they can be shown in any timezone.
 * opts: { method, asr: 'standard'|'hanafi', highLat: 'angle'|'middle'|'seventh'|'none', adjust:{}, ramadan: bool, ramadanIsha120: bool, fajrAngle, ishaAngle }
 */
export function computeTimes(y, m, d, lat, lng, opts = {}) {
  const method = { ...(METHODS[opts.method] || METHODS.mwl) };
  if (opts.method === 'custom') { method.fajr = +opts.fajrAngle || 18; method.isha = +opts.ishaAngle || 17; delete method.ishaMin; }
  if (method.ishaMin && opts.ramadan && opts.ramadanIsha120 && (opts.method === 'makkah')) method.ishaMin = 120;
  const asrFactor = opts.asr === 'hanafi' ? 2 : 1;
  const highLat = opts.highLat || 'angle';
  const jDate = julian(y, m, d) - lng / (15 * 24);
  const riseSet = 0.833;

  const midDay = t => fixHour(12 - sunPosition(jDate + t).equation);
  const sunAngleTime = (angle, t, ccw) => {
    const decl = sunPosition(jDate + t).declination;
    const noon = midDay(t);
    const v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
    if (v > 1 || v < -1) return NaN;
    const tt = darccos(v) / 15;
    return noon + (ccw ? -tt : tt);
  };
  const asrTime = (factor, t) => {
    const decl = sunPosition(jDate + t).declination;
    const angle = -darccot(factor + dtan(Math.abs(lat - decl)));
    return sunAngleTime(angle, t);
  };

  let T = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
  for (let i = 0; i < 2; i++) {
    const p = {};
    for (const k in T) p[k] = (isNaN(T[k]) ? 12 : T[k]) / 24;
    T = {
      fajr: sunAngleTime(method.fajr, p.fajr, true),
      sunrise: sunAngleTime(riseSet, p.sunrise, true),
      dhuhr: midDay(p.dhuhr),
      asr: asrTime(asrFactor, p.asr),
      sunset: sunAngleTime(riseSet, p.sunset),
      maghrib: method.maghribAngle ? sunAngleTime(method.maghribAngle, p.maghrib) : sunAngleTime(riseSet, p.maghrib),
      isha: method.ishaMin ? NaN : sunAngleTime(method.isha, p.isha)
    };
  }

  // convert local-solar hours to UTC hours (timezone 0)
  for (const k in T) T[k] += -lng / 15;

  if (method.ishaMin) T.isha = T.maghrib + method.ishaMin / 60;

  // High latitude adjustments
  if (highLat !== 'none') {
    const night = timeDiff(T.sunset, T.sunrise);
    const portion = angle => highLat === 'middle' ? night / 2 : highLat === 'seventh' ? night / 7 : angle / 60 * night;
    const adjustHL = (time, base, angle, ccw) => {
      const p = portion(angle);
      const diff = ccw ? timeDiff(time, base) : timeDiff(base, time);
      if (isNaN(time) || diff > p) time = base + (ccw ? -p : p);
      return time;
    };
    T.fajr = adjustHL(T.fajr, T.sunrise, method.fajr, true);
    if (!method.ishaMin) T.isha = adjustHL(T.isha, T.sunset, method.isha, false);
    if (method.maghribAngle) T.maghrib = adjustHL(T.maghrib, T.sunset, method.maghribAngle, false);
  }

  // midnight & last third of the night (from sunset to next fajr/sunrise)
  // the Islamic night runs from sunset (Maghrib) to Fajr of the next day
  const islamicNight = timeDiff(T.sunset, T.fajr);
  T.midnight = T.sunset + islamicNight / 2;
  T.lastThird = T.sunset + islamicNight * 2 / 3;

  // method-level and user adjustments in minutes
  const adj = { ...(method.adj || {}) };
  const user = opts.adjust || {};
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    T[k] += ((adj[k] || 0) + (+user[k] || 0)) / 60;
  }
  T.imsak = T.fajr - 10 / 60;

  const base = Date.UTC(y, m - 1, d);
  const out = {};
  for (const k in T) {
    out[k] = isNaN(T[k]) ? null : Math.round((base + T[k] * 3600000) / 60000) * 60000;
  }
  return out;
}

export const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const ADHAN_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Calendar date (y,m,d) of a timestamp in a given IANA time zone */
export function ymdInTz(ts, tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts));
    const g = t => +parts.find(p => p.type === t).value;
    return { y: g('year'), m: g('month'), d: g('day') };
  } catch (e) {
    const dt = new Date(ts);
    return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() };
  }
}
export function weekdayInTz(ts, tz) {
  try {
    const w = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(new Date(ts));
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(w);
  } catch (e) { return new Date(ts).getDay(); }
}
export function addDays({ y, m, d }, n) {
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
