// Quran index: surahs, juz, bookmarks, search, download state
import { settings, esc, icon, num, store, toast, debounce, normalizeArabic } from './util.js';
import { t } from './i18n.js';
import { SURAHS, JUZ_STARTS } from './surahs.js';
import { isQuranDownloaded, downloadQuran, search, firstPageOfJuz, isEditionDownloaded } from './quran.js';
import { header } from './v-settings.js';

export async function render(el, ctx) {
  if (ctx.route === 'search') return renderSearch(el, ctx);
  if (ctx.route === 'bookmarks') return renderBookmarks(el);
  const L = settings.lang;
  const tab = ctx.query.tab || store.get('quranTab', 'surah');
  const lastRead = store.get('lastRead', null);
  const khatma = store.get('khatma', null);

  el.innerHTML = `
    <header class="topbar big"><h1>${esc(t('quran'))}</h1>
      <div class="topbar-actions">
        <a class="icon-btn" href="#/search" aria-label="${esc(t('search'))}">${icon('search')}</a>
        <a class="icon-btn" href="#/bookmarks" aria-label="${esc(t('bookmarks'))}">${icon('bookmark')}</a>
        <a class="icon-btn" href="#/listen" aria-label="${esc(t('listen'))}">${icon('headphones')}</a>
      </div></header>
    <div id="q-dl"></div>
    ${lastRead ? `<a class="card continue" href="#/read/${lastRead.s}?a=${lastRead.a}">
      <div class="continue-ic">${icon('book')}</div>
      <div><small class="muted">${esc(t('continueReading'))}</small><b>${esc(L === 'ar' ? SURAHS[lastRead.s - 1][0] : SURAHS[lastRead.s - 1][1])}</b><small>${esc(t('ayah'))} ${num(lastRead.a)}</small></div>
      ${icon('chev', 'flip-rtl end')}</a>` : ''}
    <div class="row gap quick-row">
      <a class="pill" href="#/page/1">${icon('pages')} ${esc(t('mushafMode'))}</a>
      <a class="pill" href="#/khatma">${icon('flag')} ${esc(t('khatma'))}${khatma ? ` · ${num(Math.round((khatma.done || []).length / khatma.days * 100))}%` : ''}</a>
      <a class="pill" href="#/read/18">${icon('star')} ${esc(L === 'ar' ? 'الكهف' : 'Al-Kahf')}</a>
      <a class="pill" href="#/read/36">${icon('star')} ${esc(L === 'ar' ? 'يس' : 'Ya-Sin')}</a>
      <a class="pill" href="#/read/67">${icon('star')} ${esc(L === 'ar' ? 'الملك' : 'Al-Mulk')}</a>
    </div>
    <div class="seg tabs" role="tablist">
      <button data-tab="surah" class="${tab === 'surah' ? 'on' : ''}">${esc(t('surahs'))}</button>
      <button data-tab="juz" class="${tab === 'juz' ? 'on' : ''}">${esc(t('juz'))}</button>
    </div>
    <div class="search-box">${icon('search')}<input type="search" id="q-filter" placeholder="${esc(t('filterSurah'))}"></div>
    <div id="q-list" class="list"></div>`;

  const list = el.querySelector('#q-list');
  const drawSurahs = (q = '') => {
    const nq = normalizeArabic(q).toLowerCase();
    list.innerHTML = SURAHS.map((s, i) => ({ s, n: i + 1 }))
      .filter(({ s, n }) => !q || String(n) === q.trim() || normalizeArabic(s[0]).includes(nq) || s[1].toLowerCase().replace(/[-'’]/g, '').includes(nq.replace(/[-'’ ]/g, '')) || s[2].toLowerCase().includes(nq))
      .map(({ s, n }) => `<a class="surah-row" href="#/read/${n}">
        <span class="num-badge">${num(n)}</span>
        <span class="sr-main"><b>${esc(L === 'ar' ? s[0] : s[1])}</b><small class="muted">${esc(L === 'ar' ? (s[4] ? 'مدنية' : 'مكية') : s[2])} · ${num(s[3])} ${esc(t('ayahs'))}</small></span>
        <span class="sr-ar">${esc(L === 'ar' ? s[1] : s[0])}</span></a>`).join('') || `<p class="muted center">${esc(t('noResults'))}</p>`;
  };
  const drawJuz = async () => {
    list.innerHTML = JUZ_STARTS.map(([s, a], i) => `<a class="surah-row" href="#/read/${s}?a=${a}">
      <span class="num-badge">${num(i + 1)}</span>
      <span class="sr-main"><b>${esc(t('juz'))} ${num(i + 1)}</b><small class="muted">${esc(L === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1])} ${num(a)}</small></span>
      <button class="pill sm" data-juzpage="${i + 1}" aria-label="${esc(t('openJuzPages', { n: num(i + 1) }))}">${icon('pages')}</button></a>`).join('');
    list.querySelectorAll('[data-juzpage]').forEach(b => b.onclick = async e => { e.preventDefault(); location.hash = '#/page/' + await firstPageOfJuz(+b.dataset.juzpage); });
  };
  const draw = () => { const cur = store.get('quranTab', 'surah'); el.querySelector('.search-box').hidden = cur !== 'surah'; cur === 'surah' ? drawSurahs(el.querySelector('#q-filter').value) : drawJuz(); };
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    store.set('quranTab', b.dataset.tab);
    el.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); draw();
  });
  store.set('quranTab', tab);
  el.querySelector('#q-filter').addEventListener('input', debounce(() => draw(), 120));
  draw();

  // download card
  const dl = el.querySelector('#q-dl');
  const drawDl = async (p) => {
    if (await isQuranDownloaded()) { dl.innerHTML = `<div class="offline-ok">${icon('check')} ${esc(t('quranOfflineReady'))}</div>`; return; }
    dl.innerHTML = `<section class="card hint">${icon('download')}<div><b>${esc(t('downloadQuranTitle'))}</b><p class="muted tiny">${esc(t('downloadQuranBody'))}</p>
      <div class="progress" ${p == null ? 'hidden' : ''}><i style="width:${Math.round((p || 0) * 100)}%"></i></div></div>
      <button class="btn sm primary" id="q-dlbtn" ${p != null ? 'disabled' : ''}>${esc(p != null ? t('downloading') : t('download'))}</button></section>`;
    const b = dl.querySelector('#q-dlbtn');
    if (b) b.onclick = async () => {
      if (!navigator.onLine) { toast(t('needInternet')); return; }
      drawDl(0);
      try { await downloadQuran(drawDl); toast(t('quranReadyOffline')); drawDl(); } catch (e) { toast(t('downloadFailed')); drawDl(); }
    };
  };
  drawDl();
  const onQ = e => { e.detail >= 1 ? drawDl() : drawDl(e.detail); };
  window.addEventListener('qdl', onQ);
  return () => window.removeEventListener('qdl', onQ);
}

async function renderSearch(el, ctx) {
  const L = settings.lang;
  el.innerHTML = `${header(t('searchQuran'), '#/quran')}
    <div class="search-box big">${icon('search')}<input type="search" id="s-q" placeholder="${esc(t('searchPlaceholder'))}" value="${esc(ctx.query.q || '')}" autofocus></div>
    <p class="tiny muted pad-x" id="s-info"></p>
    <div id="s-res" class="list"></div>`;
  const inp = el.querySelector('#s-q'), res = el.querySelector('#s-res'), info = el.querySelector('#s-info');
  const run = async () => {
    const q = inp.value.trim();
    if (q.length < 2) { res.innerHTML = ''; info.textContent = t('searchHint'); return; }
    const hasTr = await isEditionDownloaded(settings.translation);
    const r = await search(q, hasTr ? settings.translation : null);
    if (r === null) { info.textContent = t('searchNeedsDownload'); res.innerHTML = `<a class="btn primary block" href="#/downloads">${esc(t('downloadsManager'))}</a>`; return; }
    info.textContent = t('resultsCount', { n: num(r.length >= 300 ? '300+' : r.length) });
    const nq = normalizeArabic(q);
    res.innerHTML = r.slice(0, 300).map(x => `<a class="search-hit" href="#/read/${x.s}?a=${x.a}">
      <small class="muted">${esc(L === 'ar' ? SURAHS[x.s - 1][0] : SURAHS[x.s - 1][1])} · ${num(x.a)}</small>
      <p class="quran-text sm">${esc(x.text)}</p>${x.tr && !/[\u0600-\u06FF]/.test(q) ? `<p class="tr">${highlight(x.tr, q)}</p>` : ''}</a>`).join('') || `<p class="muted center">${esc(t('noResults'))}</p>`;
  };
  inp.addEventListener('input', debounce(() => { history.replaceState(null, '', '#/search?q=' + encodeURIComponent(inp.value)); run(); }, 300));
  run();
}
function highlight(text, q) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
}

function renderBookmarks(el) {
  const L = settings.lang;
  const draw = () => {
    const bm = store.get('bookmarks', []);
    el.innerHTML = `${header(t('bookmarks'), '#/quran')}
      <div class="list">${bm.length ? bm.slice().reverse().map(b => `<div class="surah-row">
        <a class="sr-main" href="#/read/${b.s}?a=${b.a}"><b>${esc(L === 'ar' ? SURAHS[b.s - 1][0] : SURAHS[b.s - 1][1])} · ${num(b.a)}</b>
        <small class="muted">${esc(new Date(b.at).toLocaleDateString(L === 'ar' ? 'ar-EG' : 'en-GB'))}</small></a>
        <button class="icon-btn" data-rm="${b.s}:${b.a}" aria-label="${esc(t('delete'))}">${icon('trash')}</button></div>`).join('')
        : `<div class="empty">${icon('bookmark')}<p>${esc(t('noBookmarks'))}</p></div>`}</div>`;
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
      const [s, a] = b.dataset.rm.split(':').map(Number);
      store.set('bookmarks', store.get('bookmarks', []).filter(x => !(x.s === s && x.a === a))); draw();
    });
  };
  draw();
}
