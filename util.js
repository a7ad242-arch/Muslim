// Shared helpers: settings store, DOM helpers, formatting, toasts and sheets
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LS_KEY = 'muslim.settings.v1';
const deviceTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();
export const DEVICE_TZ = deviceTz;

export const DEFAULTS = {
  lang: (() => { const l = (navigator.language || 'en').toLowerCase().slice(0, 2); return ['ar', 'en', 'ur', 'id', 'tr', 'fr', 'bn', 'ms', 'fa', 'ru', 'es', 'de', 'hi', 'sw', 'so'].includes(l) ? l : 'en'; })(),
  theme: 'auto',
  largeText: false,
  mosqueRadius: 3000,
  onboarded: false,
  location: null,           // {lat,lng,name,nameAr,cc,tz,source}
  method: null,             // null → auto by country
  fajrAngle: 18, ishaAngle: 17,
  asr: 'standard',
  highLat: 'angle',
  adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  iqama: { fajr: 25, dhuhr: 20, asr: 20, maghrib: 10, isha: 20, jumuah: 30 },
  hijriAdj: 0,
  ramadanIsha120: true,
  time24: false,
  notify: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true, sunrise: false },
  adhanVoice: 'makkah',
  fajrVoice: 'fajr_chebae',
  adhanVolume: 0.9,
  preReminder: 10,
  iqamaAlert: true,
  fridayKahf: true,
  athkarReminder: true,
  keepAwake: false,
  keepAlive: false,
  compassOffset: 0,
  reciter: { id: 'mishary-alafasy', server: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/', name: 'Mishary Alafasy', nameAr: 'مشاري العفاسي' },
  ayahReciter: 'ar.alafasy',
  translation: 'en.sahih',
  showTranslation: !(navigator.language || 'en').toLowerCase().startsWith('ar'),
  activeProfile: 'self',
  quranFont: 'amiri',
  quranSize: 30,
  readerMode: 'list',
  playbackRate: 1,
  repeatMode: 'none',
  tasbihSound: true,
  tasbihVibrate: true
};

function deepMerge(base, over) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const k in over) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') out[k] = deepMerge(base[k], over[k]);
    else out[k] = over[k];
  }
  return out;
}

let _settings;
try { _settings = deepMerge(DEFAULTS, JSON.parse(localStorage.getItem(LS_KEY) || '{}')); }
catch (e) { _settings = { ...DEFAULTS }; }

const listeners = new Set();
export const settings = new Proxy({}, {
  get: (_, k) => _settings[k],
  set: (_, k, v) => { _settings[k] = v; saveSettings(); listeners.forEach(fn => fn(k, v)); return true; }
});
export function saveSettings() { try { localStorage.setItem(LS_KEY, JSON.stringify(_settings)); } catch (e) { } }
export function patchSetting(k, partial) { settings[k] = { ...(_settings[k] || {}), ...partial }; }
export function onSettingsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function allSettings() { return JSON.parse(JSON.stringify(_settings)); }
export function replaceSettings(obj) { _settings = deepMerge(DEFAULTS, obj || {}); saveSettings(); listeners.forEach(fn => fn('*')); }

// Generic small JSON store in localStorage
export const store = {
  get(key, def) { try { const v = localStorage.getItem('muslim.' + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(key, val) { try { localStorage.setItem('muslim.' + key, JSON.stringify(val)); } catch (e) { } },
  del(key) { try { localStorage.removeItem('muslim.' + key); } catch (e) { } }
};

// ---------- number / time formatting ----------
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arNum = n => String(n).replace(/[0-9]/g, d => AR_DIGITS[d]);
export const num = n => settings.lang === 'ar' ? arNum(n) : String(n);
const LOCALES = { ar: 'ar-AE-u-nu-arab', en: 'en-GB', ur: 'ur-PK-u-nu-latn', id: 'id-ID', tr: 'tr-TR', fr: 'fr-FR', bn: 'bn-BD-u-nu-latn', ms: 'ms-MY', fa: 'fa-IR-u-nu-latn', ru: 'ru-RU', es: 'es-ES', de: 'de-DE', hi: 'hi-IN-u-nu-latn', sw: 'sw-KE', so: 'so-SO' };
export const locale = () => LOCALES[settings.lang] || 'en-GB';
export const pad2 = n => String(n).padStart(2, '0');

export function fmtTime(ts, tz) {
  if (ts == null) return '--:--';
  try {
    const s = new Intl.DateTimeFormat(settings.lang === 'en' ? 'en-US' : locale(), {
      hour: 'numeric', minute: '2-digit', hour12: !settings.time24, timeZone: tz || DEVICE_TZ
    }).format(new Date(ts));
    return s;
  } catch (e) {
    const d = new Date(ts); return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
}
export function fmtDate(ts, tz, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  try { return new Intl.DateTimeFormat(locale(), { ...opts, timeZone: tz || DEVICE_TZ }).format(new Date(ts)); }
  catch (e) { return new Date(ts).toDateString(); }
}
export function fmtCountdown(ms) {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return num(`${pad2(h)}:${pad2(m)}:${pad2(sec)}`);
}
export function fmtDuration(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return num(h ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`);
}
export function fmtBytes(b) {
  if (!b) return num('0') + ' MB';
  const mb = b / 1048576;
  return num(mb >= 100 ? mb.toFixed(0) : mb.toFixed(1)) + ' MB';
}

// ---------- UI helpers ----------
let toastTimer;
export function toast(msg, ms = 2600) {
  let t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/** Bottom sheet / modal. Returns {el, close}. content: html string */
export function sheet(html, { onClose, className = '', dismissable = true } = {}) {
  const root = $('#overlay-root');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap ' + className;
  wrap.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div>${html}</div>`;
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    wrap.classList.remove('open');
    setTimeout(() => wrap.remove(), 260);
    document.removeEventListener('keydown', onKey);
    onClose && onClose();
  };
  const onKey = e => { if (e.key === 'Escape' && dismissable) close(); };
  document.addEventListener('keydown', onKey);
  if (dismissable) wrap.querySelector('.sheet-backdrop').addEventListener('click', close);
  wrap.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  return { el: wrap.querySelector('.sheet'), close };
}

export function confirmSheet(title, body, okLabel, cancelLabel) {
  return new Promise(res => {
    const s = sheet(`<h3 class="sheet-title">${esc(title)}</h3><p class="muted">${esc(body)}</p>
      <div class="row gap mt"><button class="btn ghost grow" data-act="no">${esc(cancelLabel)}</button><button class="btn primary grow" data-act="yes">${esc(okLabel)}</button></div>`,
      { onClose: () => res(false) });
    s.el.querySelector('[data-act=yes]').onclick = () => { res(true); s.close(); };
    s.el.querySelector('[data-act=no]').onclick = () => { res(false); s.close(); };
  });
}

export function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (er) { } ta.remove(); return ok;
  }
}
export async function shareText(text, title) {
  if (navigator.share) { try { await navigator.share({ title, text }); return true; } catch (e) { return false; } }
  return copyText(text);
}

export function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

/** Remove Arabic diacritics & normalise letters for search */
export function normalizeArabic(s) {
  return String(s || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627')
    .replace(/\u0640/g, '')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0624]/g, '\u0648')
    .replace(/[\u0626]/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim();
}

export const icon = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

export const online = () => navigator.onLine !== false;

export function fetchWithTimeout(url, opts = {}, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { ...opts, signal: ctl.signal }).finally(() => clearTimeout(t));
}
