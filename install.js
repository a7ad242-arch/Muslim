// "Home Screen only" gate: shows install steps for iPhone / Android / computer
import { settings, esc, icon, copyText, toast } from './util.js';
import { t, LANGS } from './i18n.js';
import { bindLangChoices } from './langpick.js';

export function isStandalone() {
  return ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia(`(display-mode: ${m})`).matches)
    || navigator.standalone === true || document.referrer.startsWith('android-app://');
}
export function previewAllowed() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('preview') === '1') sessionStorage.setItem('muslim.preview', '1');
    return sessionStorage.getItem('muslim.preview') === '1';
  } catch (e) { return false; }
}
export function platform() {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return { os: 'ios', safari: !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua) };
  if (/Android/i.test(ua)) return { os: 'android', samsung: /SamsungBrowser/i.test(ua), chrome: /Chrome\//.test(ua) && !/SamsungBrowser|OPR|EdgA|Firefox/i.test(ua) };
  return { os: 'desktop' };
}

let deferred = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; document.dispatchEvent(new Event('can-install')); });

export function renderGate(root, rerender) {
  const pf = platform();
  const step = (n, txt, ill = '') => `<li><span class="st-n">${n}</span><div><p>${txt}</p>${ill}</div></li>`;
  const shareIc = `<svg class="ic inline-ic" viewBox="0 0 24 24"><path d="M12 15V3m-4 4 4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const plusIc = `<svg class="ic inline-ic" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  const dots = `<b class="kbd">⋮</b>`;
  let steps = '';
  if (pf.os === 'ios') {
    steps = (pf.safari ? '' : `<p class="warn-line">${esc(t('iosUseSafari'))}</p>`)
      + step(1, t('iosStep1', { i: '' }) + ' ' + shareIc)
      + step(2, t('iosStep2') + ' ' + plusIc)
      + step(3, t('iosStep3'))
      + step(4, t('openFromHome'));
  } else if (pf.os === 'android') {
    steps = `<button class="btn primary block install-btn" id="ig-install" ${deferred ? '' : 'hidden'}>${icon('download')} ${esc(t('installNow'))}</button>`
      + step(1, pf.samsung ? t('samsungStep1') : t('androidStep1', { i: '' }) + ' ' + dots)
      + step(2, pf.samsung ? t('samsungStep2') : t('androidStep2'))
      + step(3, t('androidStep3'))
      + step(4, t('openFromHome'));
  } else {
    steps = `<button class="btn primary block install-btn" id="ig-install" ${deferred ? '' : 'hidden'}>${icon('download')} ${esc(t('installNow'))}</button>`
      + step(1, t('desktopStep1'))
      + step(2, t('desktopStep2'));
  }
  root.innerHTML = `
    <div class="gate">
      <div class="hero-pattern"></div>
      <div class="gate-top">
        <div class="gate-langs">${['ar', 'en'].map(c => `<button type="button" class="${settings.lang === c ? 'on' : ''}" data-lang="${c}">${c === 'ar' ? 'العربية' : 'English'}</button>`).join('')}<button type="button" class="${['ar', 'en'].includes(settings.lang) ? '' : 'on'}" data-lang-more>${icon('globe')} ${esc(['ar', 'en'].includes(settings.lang) ? t('more') : (LANGS.find(l => l.code === settings.lang) || {}).name || t('more'))}</button></div>
      </div>
      <img class="gate-logo" src="icon-192.png" alt="">
      <h1>${esc(t('appName'))}</h1>
      <p class="gate-sub">${esc(t('installTitle'))}</p>
      <div class="gate-card">
        <h3>${esc(pf.os === 'ios' ? t('installIphone') : pf.os === 'android' ? t('installAndroid') : t('installComputer'))}</h3>
        <ol class="install-steps">${steps}</ol>
        ${pf.os === 'desktop' ? `<div class="copy-link"><code dir="ltr">${esc(location.origin + location.pathname)}</code><button class="icon-btn sm" id="ig-copy" aria-label="${esc(t('copy'))}">${icon('copy')}</button></div>` : ''}
      </div>
      <p class="gate-why">${esc(t('installWhy'))}</p>
    </div>`;
  bindLangChoices(root, () => rerender());
  const ib = root.querySelector('#ig-install');
  const showBtn = () => { if (ib) ib.hidden = !deferred; };
  document.addEventListener('can-install', showBtn);
  if (ib) ib.onclick = async () => {
    if (!deferred) return;
    deferred.prompt();
    const r = await deferred.userChoice.catch(() => null);
    deferred = null; showBtn();
    if (r && r.outcome === 'accepted') toast(t('installedOpen'), 6000);
  };
  const cp = root.querySelector('#ig-copy'); if (cp) cp.onclick = async () => { await copyText(location.origin + location.pathname); toast(t('copied')); };
  window.addEventListener('appinstalled', () => toast(t('installedOpen'), 8000));
}
