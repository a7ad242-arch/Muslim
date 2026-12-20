// Muslim — app shell: router, clock, theme/language, mini player, alerts, onboarding
import { settings, onSettingsChange, $, $$, esc, toast, sheet, icon, fmtDuration, store } from './util.js';
import { t, applyI18n } from './i18n.js';
import { player } from './audio.js';
import { checkAlerts, onAlert, stopAdhan, unlockAudio, applyWakeLock, cacheVoices } from './adhan.js';
import { clearTimesCache } from './times.js';
import { isQuranDownloaded, downloadQuran, isEditionDownloaded, downloadEdition } from './quran.js';
import { persistStorage } from './idb.js';
import { SURAHS } from './surahs.js';
import { HOME_SCREEN_ONLY } from './config.js';
import { isStandalone, previewAllowed, renderGate } from './install.js';
import { isRtl } from './i18n.js';
import { account } from './auth.js';
import { family } from './family.js';

const routes = {
  home: () => import('./v-home.js'),
  quran: () => import('./v-quran.js'),
  read: () => import('./v-reader.js'),
  page: () => import('./v-reader.js'),
  listen: () => import('./v-listen.js'),
  qibla: () => import('./v-qibla.js'),
  athkar: () => import('./v-athkar.js'),
  more: () => import('./v-more.js'),
  tasbih: () => import('./v-tools.js'),
  names: () => import('./v-tools.js'),
  duas: () => import('./v-tools.js'),
  calendar: () => import('./v-tools.js'),
  timetable: () => import('./v-tools.js'),
  khatma: () => import('./v-tools.js'),
  zakat: () => import('./v-tools.js'),
  converter: () => import('./v-tools.js'),
  settings: () => import('./v-settings.js'),
  downloads: () => import('./v-settings.js'),
  search: () => import('./v-quran.js'),
  bookmarks: () => import('./v-quran.js'),
  learn: () => import('./v-learn.js'),
  account: () => import('./v-account.js'),
  family: () => import('./v-family.js'),
  owner: () => import('./v-owner.js'),
  mosques: () => import('./v-map.js'),
  achievements: () => import('./v-achieve.js'),
  help: () => import('./v-help.js'),
  map: () => import('./v-map.js')
};
const TAB_OF = { home: 'home', quran: 'quran', read: 'quran', page: 'quran', search: 'quran', bookmarks: 'quran', listen: 'quran', qibla: 'qibla', learn: 'learn', family: 'more', map: 'more', achievements: 'learn', help: 'more' };

let cleanup = null;
let renderSeq = 0;

export function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  return { name: parts[0] || 'home', params: parts.slice(1), query };
}
export const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

let swUpdated = false;
async function render() {
  if (swUpdated) { location.reload(); return; }
  const seq = ++renderSeq;
  const r = parseHash();
  const loader = routes[r.name] || routes.home;
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
  cleanup = null;
  const view = $('#view');
  let mod;
  try { mod = await loader(); }
  catch (e) { console.error(e); view.innerHTML = `<div class="empty">${esc(t('loadError'))}</div>`; return; }
  if (seq !== renderSeq) return;
  view.innerHTML = '';
  view.className = 'view-' + r.name;
  const host = document.createElement('div');
  host.className = 'view-host';
  view.appendChild(host);
  let c = null;
  try { c = await mod.render(host, { ...r, route: r.name }); }
  catch (e) { console.error(e); if (seq === renderSeq) host.innerHTML = `<div class="empty">${esc(t('loadError'))}<br><small>${esc(e.message)}</small></div>`; }
  if (seq !== renderSeq) { if (typeof c === 'function') { try { c(); } catch (e) { } } return; }
  cleanup = c;
  const tab = TAB_OF[r.name] || 'more';
  $$('#tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
  if (!r.query.a && !r.query.keep) window.scrollTo(0, 0);
  view.focus({ preventScroll: true });
}

// ---------- theme & language ----------
function applyTheme() {
  const th = settings.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : settings.theme;
  document.documentElement.dataset.theme = th;
  document.documentElement.classList.toggle('large-text', !!settings.largeText);
  document.documentElement.dataset.qfont = settings.quranFont || 'amiri';
  const meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (meta) meta.content = th === 'dark' ? '#07140f' : '#0f5a43';
}
function applyLang() {
  document.documentElement.lang = settings.lang;
  document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';
  document.title = t('appName') + ' — ' + t('tagline');
  applyI18n(document);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

onSettingsChange((k) => {
  if (k === 'theme' || k === 'quranFont' || k === 'largeText' || k === '*') applyTheme();
  if (k === 'lang' || k === '*') { applyLang(); updateMiniPlayer(); if (!gated && !document.body.classList.contains('ob-open') && parseHash().name !== 'settings') render(); }
  if (['location', 'method', 'asr', 'highLat', 'adjust', 'iqama', 'hijriAdj', 'fajrAngle', 'ishaAngle', 'ramadanIsha120', '*'].includes(k)) clearTimesCache();
  if (k === 'keepAwake') applyWakeLock();
  if (k === 'adhanVoice' || k === 'fajrVoice') cacheVoices();
});

// ---------- mini player ----------
function updateMiniPlayer() {
  const mp = $('#mini-player');
  const st = player.state;
  const r = parseHash();
  const hide = !st.mode || r.name === 'listen';
  mp.hidden = hide;
  document.body.classList.toggle('has-player', !hide);
  if (hide) return;
  $('#mp-title').textContent = st.title + (st.mode === 'ayah' && st.ayah ? ` · ${t('ayah')} ${settings.lang === 'ar' ? st.ayah.toLocaleString('ar-EG') : st.ayah}` : '');
  $('#mp-sub').textContent = st.reciter ? (settings.lang === 'ar' ? st.reciter.nameAr : st.reciter.name) : (st.loading ? t('loading') : t('ayahByAyah'));
  $('#mp-toggle').innerHTML = icon(st.playing ? 'pause' : 'play');
}
player.addEventListener('change', updateMiniPlayer);
player.addEventListener('time', () => {
  const a = player.audio; const bar = $('#mp-bar');
  if (bar && isFinite(a.duration) && a.duration > 0) bar.style.width = (a.currentTime / a.duration * 100).toFixed(2) + '%';
});
$('#mp-toggle').addEventListener('click', () => player.toggle());
$('#mp-close').addEventListener('click', () => player.stop());
$('#mp-open').addEventListener('click', () => {
  const st = player.state;
  if (st.mode === 'ayah') go(`#/read/${st.surah}?a=${st.ayah}`);
  else go('#/listen');
});

// ---------- alert overlay (Adhan / Iqama) ----------
onAlert(ev => {
  if (ev.type !== 'adhan' && ev.type !== 'iqama') return;
  const pName = t('p_' + (ev.p === 'dhuhr' && ev.friday ? 'jumuah' : ev.p));
  const isAdhan = ev.type === 'adhan';
  const s = sheet(`
    <div class="alert-card ${isAdhan ? 'is-adhan' : 'is-iqama'}">
      <div class="alert-icon">${icon(isAdhan ? 'mosque' : 'clock')}</div>
      <h2>${esc(isAdhan ? t('adhanNowTitle', { p: pName }) : t('iqamaNowTitle', { p: pName }))}</h2>
      <p class="muted">${esc(isAdhan ? t('adhanNowBody', { p: pName }) : t('iqamaNowBody'))}</p>
      ${isAdhan ? `<div class="dua-box"><small>${esc(t('duaAfterAdhan'))}</small><p class="arabic">اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ</p></div>` : ''}
      <button class="btn primary block" data-close>${icon('stop')} ${esc(isAdhan ? t('stopAdhan') : t('ok'))}</button>
    </div>`, { onClose: stopAdhan, className: 'alert-sheet' });
  if (!isAdhan) setTimeout(() => s.close(), 60000);
});

// ---------- clock ----------
function tick() {
  const now = Date.now();
  try { checkAlerts(now); } catch (e) { console.error(e); }
  window.dispatchEvent(new CustomEvent('clock', { detail: now }));
}
let clockTimer;
function startClock() {
  clearInterval(clockTimer);
  tick();
  // align to the start of each second
  setTimeout(() => { tick(); clockTimer = setInterval(tick, 1000); }, 1000 - (Date.now() % 1000));
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });

// ---------- online / offline ----------
function updateOnline() {
  const off = navigator.onLine === false;
  $('#offline-bar').hidden = !off;
  document.body.classList.toggle('is-offline', off);
}
addEventListener('online', () => { updateOnline(); backgroundDownloads(); });
addEventListener('offline', updateOnline);

// ---------- background downloads so the app works fully offline ----------
let bgRunning = false;
export async function backgroundDownloads(force = false) {
  if (bgRunning || navigator.onLine === false) return;
  bgRunning = true;
  try {
    await persistStorage();
    if (!(await isQuranDownloaded())) {
      const tries = store.get('qdlTries', 0);
      if (force || tries < 5) {
        store.set('qdlTries', tries + 1);
        await downloadQuran(p => window.dispatchEvent(new CustomEvent('qdl', { detail: p })));
        store.set('qdlTries', 0);
        window.dispatchEvent(new CustomEvent('qdl', { detail: 1 }));
        toast(t('quranReadyOffline'));
      }
    }
    if (settings.translation && settings.showTranslation && !(await isEditionDownloaded(settings.translation))) {
      await downloadEdition(settings.translation).catch(() => { });
    }
    await cacheVoices();
  } catch (e) { console.warn('bg download', e); }
  finally { bgRunning = false; }
}

// ---------- onboarding ----------
async function onboarding() {
  const { runOnboarding } = await import('./onboard.js');
  runOnboarding(() => render());
}

// ---------- service worker ----------
function registerSW() {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) swUpdated = true; });
  // a tapped notification asks the open app to show its screen (only our own #/ screens are accepted)
  navigator.serviceWorker.addEventListener('message', e => {
    const g = e.data && e.data.go; if (typeof g !== 'string') return;
    const h = g.slice(g.indexOf('#')); if (/^#\/[\w\/?=&.-]*$/.test(h) && location.hash !== h) location.hash = h;
  });
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw && nw.addEventListener('statechange', () => {
        if (nw.state === 'activated' && hadController) toast(t('updateReady'), 5000);
      });
    });
    setInterval(() => reg.update().catch(() => { }), 6 * 3600000);
  }).catch(e => console.warn('SW', e));
}

// ---------- boot ----------
let gated = false;
function boot() {
  applyTheme();
  applyLang();
  registerSW();
  if (HOME_SCREEN_ONLY && !isStandalone() && !previewAllowed()) {
    gated = true;
    document.body.classList.add('gated');
    const draw = () => { applyLang(); renderGate($('#view'), draw); };
    draw();
    return;
  }
  updateOnline();
  addEventListener('hashchange', () => { render(); updateMiniPlayer(); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlockAudio, { once: true, passive: true }));
  render();
  startClock();
  applyWakeLock();
  if (!settings.onboarded || !settings.location) setTimeout(onboarding, 200);
  setTimeout(() => backgroundDownloads(), 2500);
  account.addEventListener('change', () => {
    if (account.user && account.user.blocked) { account.signOut(); toast(t('err_blocked'), 6000); }
  });
  // celebrate new achievements
  let badgeQ = [], badgeT = 0;
  family.addEventListener('badges', e => {
    badgeQ.push(...e.detail.ids); clearTimeout(badgeT);
    badgeT = setTimeout(async () => {
      const ids = [...new Set(badgeQ)]; badgeQ = [];
      const { BADGES } = await import('./achievements.js');
      const b = BADGES.find(x => x.id === ids[0]); if (!b) return;
      sheet(`<div class="center badge-pop"><div class="cel-emoji">${b.icon}</div><small class="muted">${esc(t('newAchievement'))}</small><h2>${esc(t('bd_' + b.id))}</h2><p class="muted">${esc(t('bdd_' + b.id))}</p>${ids.length > 1 ? `<p class="bp-more">${ids.slice(1).map(id => { const x = BADGES.find(y => y.id === id); return x ? `<span title="${esc(t('bd_' + id))}">${x.icon}</span>` : ''; }).join('')}</p>` : ''}<a class="btn primary block" href="#/achievements" data-close>${esc(t('achievements'))}</a></div>`);
    }, 900);
  });
  // child phone: visible location-sharing bar; parent: background monitor of children
  import('./childlink.js').then(({ sharing, monitor }) => {
    const bar = $('#share-bar');
    const upd = () => {
      const on = account.isChildDevice && sharing.active;
      bar.hidden = !account.isChildDevice;
      document.body.classList.toggle('has-sharebar', account.isChildDevice);
      if (!account.isChildDevice) return;
      bar.innerHTML = `${icon('pin')}<span>${esc(on ? t('sharingOnChild', { n: account.childLink.parentName || t('parent') }) : t('sharingOffChild'))}</span><a href="#/family">${esc(t('manage'))}</a>`;
      bar.classList.toggle('off', !on);
    };
    sharing.addEventListener('change', upd); account.addEventListener('change', upd);
    account.readyPromise.then(() => { upd(); if (account.isChildDevice) sharing.start(); if (account.user) monitor.start(); });
  });
  window.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select')) return;
    if (e.code === 'Space' && player.state.mode && parseHash().name !== 'tasbih') { e.preventDefault(); player.toggle(); }
  });
}
boot();

export { render as rerender, SURAHS };
