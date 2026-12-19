// Quran data layer: offline-first storage in IndexedDB, network fallbacks
import { idb } from './idb.js';
import { SURAHS, JUZ_STARTS, SAJDAS } from './surahs.js';
import { normalizeArabic, fetchWithTimeout, store } from './util.js';

const API = 'https://api.alquran.cloud/v1';
const FALLBACK = 'https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions';
const FALLBACK_EDITION = { 'quran-uthmani': 'ara-quranuthmanihaf', 'en.sahih': 'eng-ummmuhammad' };

export const TRANSLATIONS = [
  { id: 'en.sahih', name: 'English — Saheeh International' },
  { id: 'en.pickthall', name: 'English — Pickthall' },
  { id: 'en.yusufali', name: 'English — Yusuf Ali' },
  { id: 'ur.jalandhry', name: 'اردو — جالندہری' },
  { id: 'fr.hamidullah', name: 'Français — Hamidullah' },
  { id: 'id.indonesian', name: 'Bahasa Indonesia' },
  { id: 'ms.basmeih', name: 'Bahasa Melayu — Basmeih' },
  { id: 'tr.diyanet', name: 'Türkçe — Diyanet' },
  { id: 'ru.kuliev', name: 'Русский — Кулиев' },
  { id: 'bn.bengali', name: 'বাংলা — Muhiuddin Khan' },
  { id: 'es.cortes', name: 'Español — Cortes' },
  { id: 'de.aburida', name: 'Deutsch — Abu Rida' },
  { id: 'fa.makarem', name: 'فارسی — مکارم شیرازی' },
  { id: 'hi.hindi', name: 'हिन्दी — Suhel Farooq Khan' },
  { id: 'sw.barwani', name: 'Kiswahili — Al-Barwani' },
  { id: 'so.abduh', name: 'Soomaali — Abduh' }
];
export const TAFSIR = 'ar.muyassar';

export const AYAH_RECITERS = [
  { id: 'ar.alafasy', en: 'Mishary Alafasy', ar: 'مشاري العفاسي' },
  { id: 'ar.abdurrahmaansudais', en: 'Abdurrahman As-Sudais', ar: 'عبدالرحمن السديس' },
  { id: 'ar.mahermuaiqly', en: 'Maher Al-Muaiqly', ar: 'ماهر المعيقلي' },
  { id: 'ar.saoodshuraym', en: 'Saud Ash-Shuraym', ar: 'سعود الشريم' },
  { id: 'ar.abdulbasitmurattal', en: 'Abdul Basit (Murattal)', ar: 'عبدالباسط عبدالصمد (مرتل)' },
  { id: 'ar.husary', en: 'Mahmoud Khalil Al-Husary', ar: 'محمود خليل الحصري' },
  { id: 'ar.minshawi', en: 'Mohamed Siddiq Al-Minshawi', ar: 'محمد صديق المنشاوي' },
  { id: 'ar.ahmedajamy', en: 'Ahmed Al-Ajamy', ar: 'أحمد العجمي' },
  { id: 'ar.hudhaify', en: 'Ali Al-Hudhaify', ar: 'علي الحذيفي' },
  { id: 'ar.muhammadayyoub', en: 'Muhammad Ayyoub', ar: 'محمد أيوب' },
  { id: 'ar.shaatree', en: 'Abu Bakr Ash-Shaatree', ar: 'أبو بكر الشاطري' },
  { id: 'ar.hanirifai', en: 'Hani Ar-Rifai', ar: 'هاني الرفاعي' },
  { id: 'ar.muhammadjibreel', en: 'Muhammad Jibreel', ar: 'محمد جبريل' }
];

// cumulative ayah offsets for global numbering
export const OFFSETS = (() => { const o = [0]; for (let i = 0; i < 114; i++) o.push(o[i] + SURAHS[i][3]); return o; })();
export const globalAyah = (s, a) => OFFSETS[s - 1] + a;
export function fromGlobal(g) {
  let s = 1; while (s < 114 && OFFSETS[s] < g) s++;
  return { s, a: g - OFFSETS[s - 1] };
}
export function juzOf(s, a) {
  let j = 1;
  for (let i = 0; i < JUZ_STARTS.length; i++) {
    const [js, ja] = JUZ_STARTS[i];
    if (s > js || (s === js && a >= ja)) j = i + 1;
  }
  return j;
}

function stripBasmala(text, s, a) {
  if (a !== 1 || s === 1 || s === 9) return text;
  const w = text.split(' ');
  if (w.length > 4 && normalizeArabic(w[0]).startsWith('بسم') && normalizeArabic(w[3]).includes('رحيم')) return w.slice(4).join(' ');
  return text;
}

// ---------- in-memory caches ----------
let fullAr = null;          // [[ [text,juz,page,hizbQuarter,sajda], ...], ...]
const fullEd = {};          // edition → [[text...]...]
let pageIndex = null;       // page → [ [s,a], ...]
let loadingFull = null;

export async function loadFull() {
  if (fullAr) return fullAr;
  if (!loadingFull) loadingFull = idb.get('q:quran-uthmani').then(v => { fullAr = v || null; return fullAr; }).finally(() => { loadingFull = null; });
  return loadingFull;
}
export async function loadEdition(ed) {
  if (fullEd[ed]) return fullEd[ed];
  const v = await idb.get('q:' + ed);
  if (v) fullEd[ed] = v;
  return v || null;
}
export const isQuranDownloaded = async () => !!(await loadFull());
export const isEditionDownloaded = async ed => !!(await loadEdition(ed));

async function getJSON(url, ms = 20000) {
  const r = await fetchWithTimeout(url, {}, ms);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/** Download the full Arabic Quran (Uthmani script) for offline use */
export async function downloadQuran(onProgress) {
  onProgress && onProgress(0.05);
  let data;
  try {
    const j = await getJSON(`${API}/quran/quran-uthmani`, 90000);
    onProgress && onProgress(0.8);
    data = j.data.surahs.map(su => su.ayahs.map(a => [stripBasmala(a.text, su.number, a.numberInSurah), a.juz, a.page, a.hizbQuarter, a.sajda ? 1 : 0]));
  } catch (e) {
    const j = await getJSON(`${FALLBACK}/${FALLBACK_EDITION['quran-uthmani']}.json`, 90000);
    onProgress && onProgress(0.8);
    data = SURAHS.map(() => []);
    for (const v of j.quran) data[v.chapter - 1][v.verse - 1] = [stripBasmala(v.text, v.chapter, v.verse), juzOf(v.chapter, v.verse), 0, 0, SAJDAS.includes(v.chapter + ':' + v.verse) ? 1 : 0];
  }
  if (data.length !== 114 || data.reduce((n, s) => n + s.length, 0) !== 6236) throw new Error('incomplete');
  await idb.set('q:quran-uthmani', data);
  fullAr = data; pageIndex = null;
  onProgress && onProgress(1);
  return true;
}

/** Download a whole translation / tafsir edition */
export async function downloadEdition(ed, onProgress) {
  onProgress && onProgress(0.05);
  let data;
  try {
    const j = await getJSON(`${API}/quran/${ed}`, 120000);
    data = j.data.surahs.map(su => su.ayahs.map(a => a.text));
  } catch (e) {
    if (!FALLBACK_EDITION[ed]) throw e;
    const j = await getJSON(`${FALLBACK}/${FALLBACK_EDITION[ed]}.json`, 120000);
    data = SURAHS.map(() => []);
    for (const v of j.quran) data[v.chapter - 1][v.verse - 1] = v.text;
  }
  await idb.set('q:' + ed, data);
  fullEd[ed] = data;
  const list = store.get('editions', []); if (!list.includes(ed)) { list.push(ed); store.set('editions', list); }
  onProgress && onProgress(1);
  return true;
}
export async function deleteEdition(ed) {
  await idb.del('q:' + ed); delete fullEd[ed];
  store.set('editions', store.get('editions', []).filter(e => e !== ed));
}
export async function deleteQuran() { await idb.del('q:quran-uthmani'); fullAr = null; pageIndex = null; }

/** Arabic ayahs for a surah: [{n, text, juz, page, sajda}] */
export async function getSurah(s) {
  const full = await loadFull();
  if (full) return full[s - 1].map((x, i) => ({ n: i + 1, text: x[0], juz: x[1], page: x[2], hq: x[3], sajda: !!x[4] }));
  const cached = await idb.get('q:s:' + s);
  if (cached) return cached;
  let ayahs;
  try {
    const j = await getJSON(`${API}/surah/${s}/quran-uthmani`);
    ayahs = j.data.ayahs.map(a => ({ n: a.numberInSurah, text: stripBasmala(a.text, s, a.numberInSurah), juz: a.juz, page: a.page, hq: a.hizbQuarter, sajda: !!a.sajda }));
  } catch (e) {
    const j = await getJSON(`${FALLBACK}/${FALLBACK_EDITION['quran-uthmani']}/${s}.json`);
    ayahs = j.chapter.map(v => ({ n: v.verse, text: stripBasmala(v.text, s, v.verse), juz: juzOf(s, v.verse), page: 0, sajda: SAJDAS.includes(s + ':' + v.verse) }));
  }
  idb.set('q:s:' + s, ayahs).catch(() => { });
  return ayahs;
}

/** Translation texts for a surah: [string] */
export async function getTranslation(s, ed) {
  const full = await loadEdition(ed);
  if (full) return full[s - 1];
  const key = `q:${ed}:s:${s}`;
  const cached = await idb.get(key);
  if (cached) return cached;
  let arr;
  try {
    const j = await getJSON(`${API}/surah/${s}/${ed}`);
    arr = j.data.ayahs.map(a => a.text);
  } catch (e) {
    if (!FALLBACK_EDITION[ed]) throw e;
    const j = await getJSON(`${FALLBACK}/${FALLBACK_EDITION[ed]}/${s}.json`);
    arr = j.chapter.map(v => v.text);
  }
  idb.set(key, arr).catch(() => { });
  return arr;
}

export async function getAyahText(s, a) {
  const full = await loadFull();
  if (full) return full[s - 1][a - 1][0];
  const su = await getSurah(s);
  return su[a - 1].text;
}

export async function getTafsir(s, a) {
  const full = await loadEdition(TAFSIR);
  if (full) return full[s - 1][a - 1];
  const j = await getJSON(`${API}/ayah/${s}:${a}/${TAFSIR}`);
  return j.data.text;
}

async function buildPageIndex() {
  const full = await loadFull();
  if (!full || !full[0][0][2]) return null;
  if (pageIndex) return pageIndex;
  pageIndex = {};
  full.forEach((su, si) => su.forEach((x, ai) => { (pageIndex[x[2]] = pageIndex[x[2]] || []).push([si + 1, ai + 1]); }));
  return pageIndex;
}

/** Ayahs on a Mushaf page (Madani 604 pages) → [{s, a, text, juz}] */
export async function getPage(p) {
  const idx = await buildPageIndex();
  if (idx && idx[p]) return idx[p].map(([s, a]) => ({ s, a, text: fullAr[s - 1][a - 1][0], juz: fullAr[s - 1][a - 1][1], sajda: !!fullAr[s - 1][a - 1][4] }));
  const cached = await idb.get('q:p:' + p);
  if (cached) return cached;
  const j = await getJSON(`${API}/page/${p}/quran-uthmani`);
  const out = j.data.ayahs.map(x => ({ s: x.surah.number, a: x.numberInSurah, text: stripBasmala(x.text, x.surah.number, x.numberInSurah), juz: x.juz, sajda: !!x.sajda }));
  idb.set('q:p:' + p, out).catch(() => { });
  return out;
}

/** Page number where an ayah is located (needs downloaded data; else approximate) */
export async function pageOf(s, a) {
  const full = await loadFull();
  if (full && full[s - 1][a - 1][2]) return full[s - 1][a - 1][2];
  try { const su = await getSurah(s); if (su[a - 1] && su[a - 1].page) return su[a - 1].page; } catch (e) { }
  return Math.max(1, Math.min(604, Math.round(globalAyah(s, a) / 6236 * 604)));
}
export async function firstPageOfJuz(j) { const [s, a] = JUZ_STARTS[j - 1]; return pageOf(s, a); }

/** Full-text search across Arabic (diacritics-insensitive) and the downloaded translation */
export async function search(query, ed, limit = 300) {
  const full = await loadFull();
  if (!full) return null;
  const q = normalizeArabic(query);
  const tr = ed ? await loadEdition(ed) : null;
  const ql = query.toLowerCase();
  const res = [];
  const isArabic = /[\u0600-\u06FF]/.test(query);
  if (!normIndex) normIndex = full.map(su => su.map(x => normalizeArabic(x[0])));
  for (let s = 0; s < 114 && res.length < limit; s++) {
    for (let a = 0; a < full[s].length && res.length < limit; a++) {
      if (isArabic ? normIndex[s][a].includes(q) : (tr && tr[s][a] && tr[s][a].toLowerCase().includes(ql))) {
        res.push({ s: s + 1, a: a + 1, text: full[s][a][0], tr: tr ? tr[s][a] : '' });
      }
    }
  }
  return res;
}
let normIndex = null;

/** Ayah-by-ayah audio URLs for a reciter edition */
export async function ayahAudioUrls(s, edition) {
  const key = `q:audio:${edition}:${s}`;
  const cached = await idb.get(key);
  if (cached) return cached;
  try {
    const j = await getJSON(`${API}/surah/${s}/${edition}`);
    const urls = j.data.ayahs.map(a => ({ main: a.audio, alt: (a.audioSecondary || [])[0] || '' }));
    idb.set(key, urls).catch(() => { });
    return urls;
  } catch (e) {
    const n = SURAHS[s - 1][3];
    return Array.from({ length: n }, (_, i) => ({
      main: `https://cdn.islamic.network/quran/audio/128/${edition}/${globalAyah(s, i + 1)}.mp3`,
      alt: `https://cdn.islamic.network/quran/audio/64/${edition}/${globalAyah(s, i + 1)}.mp3`
    }));
  }
}

/** Deterministic "ayah of the day" (works offline when the Quran is downloaded) */
export async function ayahOfDay(dayIndex) {
  const full = await loadFull();
  // pick from a curated list of meaningful short ayahs, cycling daily
  const picks = ['2:152', '2:186', '2:286', '3:139', '3:173', '13:28', '14:7', '20:114', '29:69', '39:53', '40:60', '65:2', '65:3', '94:5', '94:6', '2:153', '2:45', '3:200', '8:46', '16:97', '18:46', '21:87', '25:74', '28:24', '33:41', '49:13', '55:13', '57:4', '59:18', '67:2', '93:5', '9:51', '12:87', '17:80', '2:201'];
  const [s, a] = picks[((dayIndex % picks.length) + picks.length) % picks.length].split(':').map(Number);
  let text = null;
  if (full) text = full[s - 1][a - 1][0];
  else { try { text = (await getSurah(s))[a - 1].text; } catch (e) { } }
  return { s, a, text };
}
