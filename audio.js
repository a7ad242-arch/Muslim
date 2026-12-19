// Quran audio: full-surah recitations (mp3quran.net) + ayah-by-ayah (alquran.cloud) with offline downloads
import { settings, store, fetchWithTimeout, toast } from './util.js';
import { SURAHS } from './surahs.js';
import { ayahAudioUrls } from './quran.js';
import { t } from './i18n.js';

export const AUDIO_CACHE = 'muslim-audio-v1';

// Bundled fallback list (used offline / if the live list cannot be fetched)
export const FALLBACK_RECITERS = [
  ['mishary-alafasy', 'Mishary Alafasy', 'مشاري العفاسي', 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/'],
  ['abdulrahman-sudais', 'Abdulrahman Al-Sudais', 'عبدالرحمن السديس', 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/'],
  ['maher-muaiqly', 'Maher Al-Muaiqly', 'ماهر المعيقلي', 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/'],
  ['saud-shuraim', 'Saud Al-Shuraim', 'سعود الشريم', 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/'],
  ['yasser-dosari', 'Yasser Al-Dosari', 'ياسر الدوسري', 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/'],
  ['abdulbasit-murattal', 'Abdul Basit Abdul Samad (Murattal)', 'عبدالباسط عبدالصمد (مرتل)', 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/'],
  ['abdulbasit-mujawwad', 'Abdul Basit Abdul Samad (Mujawwad)', 'عبدالباسط عبدالصمد (مجود)', 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/'],
  ['muhammad-minshawi', 'Mohamed Siddiq Al-Minshawi', 'محمد صديق المنشاوي', 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/'],
  ['mahmoud-husary', 'Mahmoud Khalil Al-Husary', 'محمود خليل الحصري', 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/'],
  ['saad-ghamdi', 'Saad Al-Ghamdi', 'سعد الغامدي', 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/'],
  ['nasser-qatami', 'Nasser Al-Qatami', 'ناصر القطامي', 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/'],
  ['ahmad-ajmi', 'Ahmad Al-Ajmy', 'أحمد العجمي', 'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/'],
  ['abubakr-shatri', 'Abu Bakr Al-Shatri', 'أبو بكر الشاطري', 'https://cdn.mp3quran.net/audio/abubakr-shatri/r1/'],
  ['hani-rifai', 'Hani Ar-Rifai', 'هاني الرفاعي', 'https://cdn.mp3quran.net/audio/hani-rifai/r1/'],
  ['fares-abbad', 'Fares Abbad', 'فارس عباد', 'https://cdn.mp3quran.net/audio/fares-abbad/r1/'],
  ['idrees-abkar', 'Idrees Abkar', 'إدريس أبكر', 'https://cdn.mp3quran.net/audio/idrees-abkar/r1/'],
  ['muhammad-ayyub', 'Muhammad Ayyub', 'محمد أيوب', 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/'],
  ['ali-jaber', 'Ali Jaber', 'علي جابر', 'https://cdn.mp3quran.net/audio/ali-jaber/r1/'],
  ['abdullah-juhani', 'Abdullah Al-Juhany', 'عبدالله الجهني', 'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/'],
  ['bandar-baleela', 'Bandar Baleela', 'بندر بليلة', 'https://cdn.mp3quran.net/audio/bandar-baleela/r1/'],
  ['khalid-jalil', 'Khalid Al-Jaleel', 'خالد الجليل', 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/'],
  ['islam-sobhi', 'Islam Sobhi', 'إسلام صبحي', 'https://cdn.mp3quran.net/audio/islam-sobhi/r1/'],
  ['hazza-balushi', 'Hazza Al-Balushi', 'هزاع البلوشي', 'https://cdn.mp3quran.net/audio/hazza-balushi/r1/'],
  ['abdulbari-thubaiti', 'Abdulbari Al-Thubaity', 'عبدالباري الثبيتي', 'https://cdn.mp3quran.net/audio/abdulbari-thubaiti/r1/']
].map(([id, en, ar, server]) => ({ id, name: en, nameAr: ar, server, surahs: null }));

/** Live reciter list from mp3quran.net (Hafs murattal/mujawwad, cached), merged in both languages */
export async function getReciters() {
  const cached = store.get('reciters', null);
  const fresh = cached && Date.now() - cached.at < 7 * 864e5;
  if (fresh && cached.list && cached.list.length) return cached.list;
  try {
    const [en, ar] = await Promise.all(['eng', 'ar'].map(l => fetchWithTimeout(`https://mp3quran.net/api/v3/reciters?language=${l}`, {}, 15000).then(r => r.json())));
    const arById = {}; for (const r of ar.reciters || []) arById[r.id] = r;
    const list = [];
    for (const r of en.reciters || []) {
      for (const m of r.moshaf || []) {
        if (+m.rewaya_id !== 1 && !/hafs/i.test(m.name)) continue; // Hafs 'an 'Asim only
        const arM = (arById[r.id] && (arById[r.id].moshaf || []).find(x => x.id === m.id)) || {};
        const many = (r.moshaf || []).filter(x => +x.rewaya_id === 1).length > 1;
        const kind = /mojawwad|mujawwad/i.test(m.name) ? ' (Mujawwad)' : (many && /murattal|moratal/i.test(m.name) ? '' : '');
        list.push({
          id: `${r.id}-${m.id}`,
          name: r.name + kind,
          nameAr: ((arById[r.id] || {}).name || r.name) + (kind ? ' (مجوّد)' : ''),
          server: m.server.endsWith('/') ? m.server : m.server + '/',
          surahs: String(m.surah_list || '').split(',').map(Number).filter(Boolean),
          count: +m.surah_total || 0
        });
      }
    }
    const dedup = []; const seen = new Set();
    for (const x of list.sort((a, b) => b.count - a.count)) { if (seen.has(x.server)) continue; seen.add(x.server); dedup.push(x); }
    dedup.sort((a, b) => a.name.localeCompare(b.name));
    if (dedup.length > 10) { store.set('reciters', { at: Date.now(), list: dedup }); return dedup; }
  } catch (e) { }
  return (cached && cached.list) || FALLBACK_RECITERS;
}

export const surahUrl = (server, s) => `${server}${String(s).padStart(3, '0')}.mp3`;

// ---------- downloads (Cache Storage) ----------
async function cache() { return caches.open(AUDIO_CACHE); }
export async function isCached(url) {
  try { return !!(await (await cache()).match(url)); } catch (e) { return false; }
}
export async function cachedBlobUrl(url) {
  try {
    const res = await (await cache()).match(url);
    if (!res || res.type === 'opaque') return null;
    const blob = await res.blob();
    if (!blob.size) return null;
    return URL.createObjectURL(blob);
  } catch (e) { return null; }
}
const inflight = new Map();
export async function downloadUrl(url, onProgress) {
  if (inflight.has(url)) return inflight.get(url);
  const p = (async () => {
    const c = await cache();
    let res;
    try { res = await fetch(url, { mode: 'cors' }); }
    catch (e) { res = await fetch(url, { mode: 'no-cors' }); }
    if (res.type !== 'opaque' && !res.ok) throw new Error('HTTP ' + res.status);
    if (res.type !== 'opaque' && res.body && onProgress) {
      const total = +res.headers.get('content-length') || 0;
      const reader = res.body.getReader(); const chunks = []; let got = 0;
      for (; ;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; total && onProgress(got / total); }
      const blob = new Blob(chunks, { type: res.headers.get('content-type') || 'audio/mpeg' });
      await c.put(url, new Response(blob, { headers: { 'Content-Type': blob.type, 'Content-Length': String(blob.size) } }));
    } else {
      await c.put(url, res);
    }
    const meta = store.get('audioDl', {}); meta[url] = Date.now(); store.set('audioDl', meta);
    return true;
  })().finally(() => inflight.delete(url));
  inflight.set(url, p);
  return p;
}
export async function deleteCached(url) {
  try { await (await cache()).delete(url); } catch (e) { }
  const meta = store.get('audioDl', {}); delete meta[url]; store.set('audioDl', meta);
}
export async function listDownloads() {
  try {
    const c = await cache(); const reqs = await c.keys();
    const out = [];
    for (const r of reqs) {
      const res = await c.match(r);
      let size = +(res.headers.get('content-length') || 0);
      out.push({ url: r.url, size, opaque: res.type === 'opaque' });
    }
    return out;
  } catch (e) { return []; }
}

// ---------- Player ----------
class QuranPlayer extends EventTarget {
  constructor() {
    super();
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.state = { mode: null, surah: 0, ayah: 0, reciter: null, edition: null, urls: null, title: '', playing: false, loading: false };
    this.sleepAt = 0;
    this._blob = null;
    this.audio.addEventListener('play', () => { this.state.playing = true; this.emit(); });
    this.audio.addEventListener('pause', () => { this.state.playing = false; this.emit(); });
    this.audio.addEventListener('waiting', () => { this.state.loading = true; this.emit(); });
    this.audio.addEventListener('playing', () => { this.state.loading = false; this.emit(); });
    this.audio.addEventListener('canplay', () => { this.state.loading = false; this.emit(); });
    this.audio.addEventListener('timeupdate', () => {
      this.dispatchEvent(new Event('time'));
      if (this.sleepAt && Date.now() >= this.sleepAt) { this.sleepAt = 0; this.pause(); toast(t('sleepDone')); }
    });
    this.audio.addEventListener('ended', () => this.onEnded());
    this.audio.addEventListener('error', () => this.onError());
    this.setupMediaSession();
  }
  emit() { this.dispatchEvent(new Event('change')); this.updateMediaSession(); }

  async setSrc(url, alt) {
    if (this._blob) { URL.revokeObjectURL(this._blob); this._blob = null; }
    const blob = await cachedBlobUrl(url);
    this._alt = alt || null;
    if (blob) { this._blob = blob; this.audio.src = blob; }
    else this.audio.src = url;
    this.audio.playbackRate = settings.playbackRate || 1;
  }

  /** Play a full surah with a mp3quran reciter */
  async playSurah(s, reciter = settings.reciter) {
    if (reciter.surahs && reciter.surahs.length && !reciter.surahs.includes(s)) { toast(t('surahNotAvailable')); return; }
    this.state = { ...this.state, mode: 'surah', surah: s, ayah: 0, reciter, edition: null, loading: true };
    this.state.title = t('surahPrefix') + ' ' + (settings.lang === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1]);
    await this.setSrc(surahUrl(reciter.server, s));
    this.play();
    this.emit();
  }

  /** Ayah-by-ayah recitation (with highlighting events) starting at ayah a */
  async playAyahs(s, a = 1, edition = settings.ayahReciter, endAyah = null) {
    this.state = { ...this.state, mode: 'ayah', surah: s, ayah: a, startAyah: a, edition, endAyah, loading: true, reciter: null };
    this.state.title = t('surahPrefix') + ' ' + (settings.lang === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1]);
    this.emit();
    try { this.state.urls = await ayahAudioUrls(s, edition); }
    catch (e) { toast(t('audioError')); return; }
    await this.loadAyah(a);
    this.play();
  }
  async loadAyah(a) {
    this.state.ayah = a;
    const u = this.state.urls[a - 1];
    await this.setSrc(u.main, u.alt);
    this.dispatchEvent(new CustomEvent('ayah', { detail: { s: this.state.surah, a } }));
    this.emit();
    // prefetch next ayah
    const nx = this.state.urls[a];
    if (nx && navigator.onLine) { const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'audio'; l.href = nx.main; document.head.appendChild(l); setTimeout(() => l.remove(), 30000); }
  }

  play() {
    const p = this.audio.play();
    if (p && p.catch) p.catch(err => { if (err && err.name === 'NotAllowedError') toast(t('tapToPlay')); });
  }
  pause() { this.audio.pause(); }
  toggle() { if (!this.state.mode) return; this.audio.paused ? this.play() : this.pause(); }
  stop() {
    this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load();
    this.state = { mode: null, surah: 0, ayah: 0, playing: false, loading: false, title: '' };
    this.dispatchEvent(new CustomEvent('ayah', { detail: null }));
    this.emit();
  }
  seek(sec) { if (isFinite(this.audio.duration)) this.audio.currentTime = Math.max(0, Math.min(this.audio.duration - 0.2, sec)); }
  setRate(r) { settings.playbackRate = r; this.audio.playbackRate = r; this.emit(); }

  async next() {
    const st = this.state;
    if (st.mode === 'surah') { if (st.surah < 114) this.playSurah(st.surah + 1, st.reciter); }
    else if (st.mode === 'ayah') {
      if (st.ayah < st.urls.length && (!st.endAyah || st.ayah < st.endAyah)) { await this.loadAyah(st.ayah + 1); this.play(); }
      else if (!st.endAyah && st.surah < 114) this.playAyahs(st.surah + 1, 1, st.edition);
    }
  }
  async prev() {
    const st = this.state;
    if (this.audio.currentTime > 4) { this.audio.currentTime = 0; return; }
    if (st.mode === 'surah' && st.surah > 1) this.playSurah(st.surah - 1, st.reciter);
    else if (st.mode === 'ayah' && st.ayah > 1) { await this.loadAyah(st.ayah - 1); this.play(); }
  }
  async onEnded() {
    const st = this.state;
    const rep = settings.repeatMode;
    if (rep === 'one') { this.audio.currentTime = 0; this.play(); return; }
    if (st.mode === 'ayah') {
      if (st.ayah < st.urls.length && (!st.endAyah || st.ayah < st.endAyah)) { await this.loadAyah(st.ayah + 1); this.play(); }
      else if (rep === 'all') { await this.loadAyah(st.endAyah ? (st.startAyah || 1) : 1); this.play(); }
      else if (!st.endAyah && settings.autoNextSurah !== false && st.surah < 114) this.playAyahs(st.surah + 1, 1, st.edition);
      else { this.state.playing = false; this.dispatchEvent(new CustomEvent('ayah', { detail: null })); this.emit(); }
    } else if (st.mode === 'surah') {
      if (rep === 'all') { this.audio.currentTime = 0; this.play(); }
      else if (settings.autoNextSurah !== false && st.surah < 114) this.playSurah(st.surah + 1, st.reciter);
    }
  }
  async onError() {
    if (!this.state.mode || !this.audio.getAttribute('src')) return;
    if (this._alt && this.audio.src !== this._alt) { const alt = this._alt; this._alt = null; this.audio.src = alt; this.play(); return; }
    this.state.loading = false; this.state.playing = false; this.emit();
    toast(navigator.onLine ? t('audioError') : t('audioOffline'), 4000);
  }
  setSleep(minutes) { this.sleepAt = minutes ? Date.now() + minutes * 60000 : 0; this.emit(); }

  setupMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => this.play());
      ms.setActionHandler('pause', () => this.pause());
      ms.setActionHandler('previoustrack', () => this.prev());
      ms.setActionHandler('nexttrack', () => this.next());
      ms.setActionHandler('seekto', d => this.seek(d.seekTime));
    } catch (e) { }
  }
  updateMediaSession() {
    if (!('mediaSession' in navigator) || !this.state.mode) return;
    try {
      const st = this.state;
      const artist = st.reciter ? (settings.lang === 'ar' ? st.reciter.nameAr : st.reciter.name) : st.edition;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: st.title + (st.mode === 'ayah' ? ` — ${st.ayah}` : ''),
        artist: artist || '', album: t('appName'),
        artwork: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
      });
      navigator.mediaSession.playbackState = st.playing ? 'playing' : 'paused';
    } catch (e) { }
  }
}
export const player = new QuranPlayer();
