// Adhan / Iqama alerts: scheduling, notifications, sounds, wake lock
import { settings, store, toast } from './util.js';
import { upcomingEvents } from './times.js';
import { idb } from './idb.js';
import { AUDIO_CACHE, cachedBlobUrl, downloadUrl, isCached } from './audio.js';
import { t } from './i18n.js';

const ATHAN_BASE = 'https://cdn.jsdelivr.net/gh/abodehq/Athan-MP3@master/Sounds/';
export const ADHAN_VOICES = {
  makkah: { file: 'Athan Makkah.mp3', en: 'Makkah (Al-Haram)', ar: 'أذان الحرم المكي' },
  alafasy: { file: 'Athan Mishary Alafasi.mp3', en: 'Mishary Alafasy', ar: 'مشاري العفاسي' },
  qatami: { file: 'Athan Nasser Alqatami.mp3', en: 'Nasser Al-Qatami', ar: 'ناصر القطامي' },
  abdulbaset: { file: 'Athan Abed Albase6.mp3', en: 'Abdul Basit Abdul Samad', ar: 'عبدالباسط عبدالصمد' },
  minshawi: { file: 'Athan Mohammad Almenshawy.mp3', en: 'Muhammad Al-Minshawi', ar: 'محمد المنشاوي' },
  refaat: { file: 'Athan Mohammad Ref3at.mp3', en: 'Muhammad Refaat', ar: 'محمد رفعت' },
  hamathani: { file: 'Athan Majed Al-hamathani.mp3', en: 'Majed Al-Hamathani', ar: 'ماجد الهمذاني' },
  zahrani: { file: 'Athan Mansoor Az-Zahrani.mp3', en: 'Mansour Az-Zahrani', ar: 'منصور الزهراني' },
  malki: { file: 'Athan Hamdan Almalki.mp3', en: 'Hamdan Al-Malki', ar: 'حمدان المالكي' },
  deghreri: { file: 'Athan Hamad Deghreri.mp3', en: 'Hamad Ad-Deghreri', ar: 'حمد الدغريري' },
  arkani: { file: 'Athan Ibrahim Al-Arkani.mp3', en: 'Ibrahim Al-Arkani', ar: 'إبراهيم الأركاني' },
  khatba: { file: 'Athan Suhaib Khatba.mp3', en: 'Suhaib Khatba', ar: 'صهيب خطبة' },
  nuyne: { file: 'Athan Ahmad Nuyne3.mp3', en: 'Ahmad Nuaina', ar: 'أحمد نعينع' },
  fajr_chebae: { file: 'Athan Al-fajer - Malek chebae.mp3', en: 'Fajr Adhan — Malek Chebae', ar: 'أذان الفجر — مالك شيبة', fajr: true },
  beep: { en: 'Soft chime (offline)', ar: 'تنبيه هادئ (بدون إنترنت)' },
  silent: { en: 'Notification only (silent)', ar: 'إشعار فقط (صامت)' },
  custom: { en: 'My own sound file', ar: 'ملف صوتي خاص بي' }
};
export const voiceUrl = id => ADHAN_VOICES[id] && ADHAN_VOICES[id].file ? ATHAN_BASE + encodeURIComponent(ADHAN_VOICES[id].file) : null;

// ---------- audio element (unlocked on first user gesture so it can play later automatically) ----------
const adhanAudio = new Audio();
adhanAudio.preload = 'auto';
let unlocked = false;
let actx = null;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try {
    adhanAudio.src = SILENT; adhanAudio.volume = 0;
    const p = adhanAudio.play(); if (p) p.then(() => { adhanAudio.pause(); adhanAudio.volume = 1; }).catch(() => { unlocked = false; });
  } catch (e) { unlocked = false; }
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { }
}

let blobUrl = null;
export async function playAdhan(prayer, voiceOverride) {
  stopAdhan();
  const voice = voiceOverride || (prayer === 'fajr' ? settings.fajrVoice : settings.adhanVoice);
  if (voice === 'silent') return;
  if (voice === 'beep') return chime(5);
  let src = null;
  if (voice === 'custom') {
    const blob = await idb.get('customAdhan');
    if (blob) src = blobUrl = URL.createObjectURL(blob);
  } else {
    const url = voiceUrl(voice);
    if (url) src = (blobUrl = await cachedBlobUrl(url)) || url;
  }
  if (!src) return chime(5);
  adhanAudio.src = src;
  adhanAudio.volume = Math.max(0, Math.min(1, settings.adhanVolume ?? 0.9));
  adhanAudio.onerror = () => chime(5);
  try { await adhanAudio.play(); } catch (e) { chime(5); }
}
export function stopAdhan() {
  try { adhanAudio.pause(); adhanAudio.currentTime = 0; } catch (e) { }
  adhanAudio.onerror = null;
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  stopChime();
}
export const isAdhanPlaying = () => !adhanAudio.paused && adhanAudio.currentTime > 0;

// Gentle synthesized chime — needs no network and no files
let chimeNodes = [];
export function chime(repeats = 2) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    const vol = Math.max(0.05, settings.adhanVolume ?? 0.9) * 0.35;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let r = 0; r < repeats; r++) {
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const st = now + r * 2.2 + i * 0.28;
        g.gain.setValueAtTime(0, st);
        g.gain.linearRampToValueAtTime(vol, st + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 1.6);
        o.connect(g).connect(actx.destination);
        o.start(st); o.stop(st + 1.7);
        chimeNodes.push(o);
      });
    }
  } catch (e) { }
}
function stopChime() { chimeNodes.forEach(o => { try { o.stop(); } catch (e) { } }); chimeNodes = []; }

/** Download the selected adhan voices into the offline cache */
export async function cacheVoices() {
  for (const v of new Set([settings.adhanVoice, settings.fajrVoice])) {
    const url = voiceUrl(v);
    if (url && !(await isCached(url))) { try { await downloadUrl(url); } catch (e) { } }
  }
}

// ---------- notifications ----------
export const notifSupported = () => 'Notification' in window;
export async function requestNotifications() {
  if (!notifSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try { return await Notification.requestPermission(); } catch (e) { return 'denied'; }
}
export async function notify(title, body, tag, url = './#/home') {
  if (!notifSupported() || Notification.permission !== 'granted') return;
  const opts = { body, tag, icon: 'icon-192.png', badge: 'badge-96.png', renotify: true, vibrate: [300, 150, 300, 150, 600], requireInteraction: false, lang: settings.lang, dir: settings.lang === 'ar' ? 'rtl' : 'ltr', data: { url } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return reg.showNotification(title, opts);
  } catch (e) { }
  try { new Notification(title, opts); } catch (e) { }
}

// ---------- scheduler ----------
const FIRED_KEY = 'fired';
function firedMap() { return store.get(FIRED_KEY, {}); }
function markFired(key) {
  const m = firedMap(); m[key] = Date.now();
  const cutoff = Date.now() - 3 * 864e5;
  for (const k in m) if (m[k] < cutoff) delete m[k];
  store.set(FIRED_KEY, m);
}

let handler = () => { };
export function onAlert(fn) { handler = fn; }

/** Called every second by the app clock */
export function checkAlerts(now = Date.now()) {
  if (!settings.location) return;
  const fired = firedMap();
  for (const ev of upcomingEvents(now)) {
    if (ev.ts > now) break;
    if (fired[ev.key]) continue;
    markFired(ev.key);
    if (now - ev.ts > 3 * 60000) continue; // too late (device was asleep) — skip silently
    fire(ev);
  }
}

function fire(ev) {
  const pName = t('p_' + (ev.p === 'dhuhr' && ev.friday ? 'jumuah' : ev.p));
  const enabled = ev.type === 'athkar' || ev.type === 'kahf' || ev.type === 'sunrise' ? true : settings.notify[ev.p] !== false;
  if (!enabled) return;
  if (ev.type === 'adhan') {
    notify(t('adhanNowTitle', { p: pName }), t('adhanNowBody', { p: pName }), 'adhan-' + ev.p);
    playAdhan(ev.p);
  } else if (ev.type === 'pre') {
    notify(t('preTitle', { p: pName, m: settings.preReminder }), t('preBody'), 'pre-' + ev.p);
    chime(1);
  } else if (ev.type === 'iqama') {
    notify(t('iqamaNowTitle', { p: pName }), t('iqamaNowBody'), 'iqama-' + ev.p);
    if (!isAdhanPlaying()) chime(2);
  } else if (ev.type === 'sunrise') {
    notify(t('sunriseTitle'), t('sunriseBody'), 'sunrise');
  } else if (ev.type === 'athkar') {
    notify(t(ev.p === 'morning' ? 'athkarMorningTitle' : 'athkarEveningTitle'), t('athkarRemBody'), 'athkar-' + ev.p, './#/athkar/' + ev.p);
  } else if (ev.type === 'kahf') {
    notify(t('kahfTitle'), t('kahfBody'), 'kahf', './#/read/18');
  }
  handler(ev);
}

// ---------- screen wake lock ----------
let wakeLock = null;
export async function applyWakeLock() {
  try {
    if (settings.keepAwake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    } else if (!settings.keepAwake && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', applyWakeLock);
