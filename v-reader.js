// Quran reader: surah view (with translation & ayah-by-ayah audio) and Mushaf page view
import { settings, esc, icon, num, store, toast, sheet, copyText, shareText, arNum } from './util.js';
import { t } from './i18n.js';
import { SURAHS, TOTAL_PAGES } from './surahs.js';
import { getSurah, getTranslation, getPage, getTafsir, pageOf, TRANSLATIONS } from './quran.js';
import { player } from './audio.js';
import { header } from './v-settings.js';

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const surahName = s => settings.lang === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1];
const ayahBadge = a => `<span class="anum" aria-label="${a}">${arNum(a)}</span>`;

export function isBookmarked(s, a) { return store.get('bookmarks', []).some(b => b.s === s && b.a === a); }
export function toggleBookmark(s, a) {
  let bm = store.get('bookmarks', []);
  if (bm.some(b => b.s === s && b.a === a)) { bm = bm.filter(b => !(b.s === s && b.a === a)); toast(t('bookmarkRemoved')); }
  else { bm.push({ s, a, at: Date.now() }); toast(t('bookmarkAdded')); }
  store.set('bookmarks', bm);
}
function setLastRead(s, a) { store.set('lastRead', { s, a, at: Date.now() }); }

export function ayahActions(s, a, text, trText) {
  const bm = isBookmarked(s, a);
  const sh = sheet(`
    <h3 class="sheet-title">${esc(surahName(s))} · ${esc(t('ayah'))} ${num(a)}</h3>
    <div class="action-grid">
      <button data-act="play">${icon('play')}<span>${esc(t('playFromHere'))}</span></button>
      <button data-act="one">${icon('repeat')}<span>${esc(t('playThisAyah'))}</span></button>
      <button data-act="bm">${icon(bm ? 'bookmark-fill' : 'bookmark')}<span>${esc(bm ? t('removeBookmark') : t('bookmark'))}</span></button>
      <button data-act="tafsir">${icon('book')}<span>${esc(t('tafsir'))}</span></button>
      <button data-act="copy">${icon('copy')}<span>${esc(t('copy'))}</span></button>
      <button data-act="share">${icon('share')}<span>${esc(t('share'))}</span></button>
      <button data-act="last">${icon('flag')}<span>${esc(t('markLastRead'))}</span></button>
      <button data-act="page">${icon('pages')}<span>${esc(t('openInMushaf'))}</span></button>
    </div>`);
  const full = () => `${text}\n﴿${SURAHS[s - 1][0]} ${arNum(a)}﴾${trText ? '\n\n' + trText.replace(/<[^>]+>/g, '') + ` (${SURAHS[s - 1][1]} ${s}:${a})` : ''}`;
  sh.el.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'play') { player.playAyahs(s, a); sh.close(); }
    if (act === 'one') { player.playAyahs(s, a, settings.ayahReciter, a); sh.close(); }
    if (act === 'bm') { toggleBookmark(s, a); sh.close(); window.dispatchEvent(new CustomEvent('bm-change', { detail: { s, a } })); }
    if (act === 'copy') { await copyText(full()); toast(t('copied')); sh.close(); }
    if (act === 'share') { await shareText(full(), t('appName')); sh.close(); }
    if (act === 'last') { setLastRead(s, a); toast(t('savedLastRead')); sh.close(); }
    if (act === 'page') { sh.close(); location.hash = '#/page/' + await pageOf(s, a) + '?s=' + s + '&a=' + a; }
    if (act === 'tafsir') { sh.close(); showTafsir(s, a, text); }
  });
}

async function showTafsir(s, a, text) {
  const sh = sheet(`<h3 class="sheet-title">${esc(t('tafsirMuyassar'))} — ${esc(surahName(s))} ${num(a)}</h3>
    <p class="quran-text sm">${esc(text)}</p><div class="tafsir-body"><div class="loader"></div></div>`, { className: 'tall' });
  try {
    const tx = await getTafsir(s, a);
    sh.el.querySelector('.tafsir-body').innerHTML = `<p class="arabic tafsir">${esc(tx)}</p>`;
  } catch (e) {
    sh.el.querySelector('.tafsir-body').innerHTML = `<p class="muted">${esc(navigator.onLine ? t('loadError') : t('tafsirOffline'))}</p>`;
  }
}

export async function render(el, ctx) {
  if (ctx.route === 'page') return renderPage(el, ctx);
  const s = Math.max(1, Math.min(114, parseInt(ctx.params[0], 10) || 1));
  const meta = SURAHS[s - 1];
  const L = settings.lang;
  document.documentElement.dataset.qfont = settings.quranFont;
  el.innerHTML = `
    ${header(surahName(s), '#/quran', `
      <button class="icon-btn" id="r-play" aria-label="${esc(t('play'))}">${icon('play')}</button>
      <button class="icon-btn" id="r-opts" aria-label="${esc(t('options'))}">${icon('text')}</button>`)}
    <div class="surah-banner">
      <div class="sb-name">${esc(meta[0])}</div>
      <small>${esc(L === 'ar' ? (meta[4] ? 'مدنية' : 'مكية') : (meta[4] ? 'Medinan' : 'Meccan'))} · ${num(meta[3])} ${esc(t('ayahs'))}${L === 'en' ? ' · ' + esc(meta[2]) : ''}</small>
    </div>
    ${s !== 1 && s !== 9 ? `<div class="basmala">${BASMALA}</div>` : ''}
    <div id="r-ayahs" class="ayahs" style="--qsize:${settings.quranSize}px"><div class="loader"></div></div>
    <nav class="surah-nav">
      ${s > 1 ? `<a class="btn ghost" href="#/read/${s - 1}">${icon('back', 'flip-rtl')} ${esc(surahName(s - 1))}</a>` : '<span></span>'}
      ${s < 114 ? `<a class="btn ghost" href="#/read/${s + 1}">${esc(surahName(s + 1))} ${icon('chev', 'flip-rtl')}</a>` : '<span></span>'}
    </nav>`;

  const box = el.querySelector('#r-ayahs');
  let ayahs, tr = null;
  try { ayahs = await getSurah(s); }
  catch (e) {
    box.innerHTML = `<div class="empty">${icon('wifi-off')}<p>${esc(navigator.onLine ? t('loadError') : t('surahOffline'))}</p><button class="btn primary" id="r-retry">${esc(t('retry'))}</button></div>`;
    box.querySelector('#r-retry').onclick = () => render(el, ctx);
    return;
  }
  if (settings.showTranslation && settings.translation) { try { tr = await getTranslation(s, settings.translation); } catch (e) { tr = null; } }
  if (!el.isConnected) return;

  const draw = () => {
    box.style.setProperty('--qsize', settings.quranSize + 'px');
    box.innerHTML = ayahs.map(x => `<div class="ayah ${isBookmarked(s, x.n) ? 'bm' : ''}" id="a-${x.n}" data-a="${x.n}">
      <div class="ayah-ar quran-text">${esc(x.text)} ${ayahBadge(x.n)}${x.sajda ? ` <span class="sajda" title="${esc(t('sajda'))}">۩</span>` : ''}</div>
      ${tr && settings.showTranslation && tr[x.n - 1] ? `<div class="ayah-tr" dir="auto">${esc(tr[x.n - 1])}</div>` : ''}
      <div class="ayah-meta"><span>${esc(t('juz'))} ${num(x.juz || '')}${x.page ? ' · ' + esc(t('page')) + ' ' + num(x.page) : ''}</span>${isBookmarked(s, x.n) ? icon('bookmark-fill', 'bm-ic') : ''}</div>
    </div>`).join('');
  };
  draw();

  box.addEventListener('click', e => {
    const d = e.target.closest('.ayah'); if (!d) return;
    const a = +d.dataset.a;
    ayahActions(s, a, ayahs[a - 1].text, tr && tr[a - 1]);
  });

  // jump to ayah
  const target = +ctx.query.a;
  if (target > 1) {
    requestAnimationFrame(() => {
      const n = el.querySelector('#a-' + target);
      if (n) { n.scrollIntoView({ block: 'center' }); n.classList.add('flash'); setTimeout(() => n.classList.remove('flash'), 2200); }
    });
  }

  // remember reading position
  let lastSaved = 0;
  const io = new IntersectionObserver(entries => {
    const vis = entries.filter(e => e.isIntersecting).map(e => +e.target.dataset.a);
    if (!vis.length) return;
    const a = Math.min(...vis);
    if (Date.now() - lastSaved > 1500) { lastSaved = Date.now(); setLastRead(s, a); }
  }, { rootMargin: '-30% 0px -60% 0px' });
  box.querySelectorAll('.ayah').forEach(n => io.observe(n));

  // audio highlight
  const onAyah = e => {
    box.querySelectorAll('.ayah.playing').forEach(n => n.classList.remove('playing'));
    const d = e.detail;
    if (d && d.s === s) {
      const n = el.querySelector('#a-' + d.a);
      if (n) { n.classList.add('playing'); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
  };
  player.addEventListener('ayah', onAyah);
  if (player.state.mode === 'ayah' && player.state.surah === s) onAyah({ detail: { s, a: player.state.ayah } });

  const playBtn = el.querySelector('#r-play');
  const syncPlay = () => {
    const mine = player.state.mode && player.state.surah === s;
    playBtn.innerHTML = icon(mine && player.state.playing ? 'pause' : 'play');
  };
  syncPlay();
  player.addEventListener('change', syncPlay);
  playBtn.onclick = () => {
    if (player.state.mode && player.state.surah === s) return player.toggle();
    const sh = sheet(`<h3 class="sheet-title">${esc(t('listenTo'))} ${esc(surahName(s))}</h3>
      <button class="btn primary block" data-m="ayah">${icon('list')} ${esc(t('ayahByAyahHighlight'))}</button>
      <button class="btn ghost block" data-m="full">${icon('headphones')} ${esc(t('fullSurahReciter'))}<small class="block muted">${esc(L === 'ar' ? settings.reciter.nameAr : settings.reciter.name)}</small></button>`);
    sh.el.querySelector('[data-m=ayah]').onclick = () => { sh.close(); player.playAyahs(s, 1); };
    sh.el.querySelector('[data-m=full]').onclick = () => { sh.close(); player.playSurah(s); };
  };

  el.querySelector('#r-opts').onclick = () => {
    const sh = sheet(`<h3 class="sheet-title">${esc(t('readingOptions'))}</h3>
      <label class="set-col"><span>${esc(t('fontSize'))}</span><input type="range" min="20" max="48" value="${settings.quranSize}" id="o-fs"></label>
      <label class="set-row"><span>${esc(t('showTranslation'))}</span><input type="checkbox" class="switch" id="o-tr" ${settings.showTranslation ? 'checked' : ''}></label>
      <label class="set-col"><span>${esc(t('translation'))}</span><select id="o-ed">${TRANSLATIONS.map(x => `<option value="${x.id}" ${x.id === settings.translation ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <a class="btn ghost block" href="#/page/${ayahs[0].page || 1}">${icon('pages')} ${esc(t('mushafMode'))}</a>
      <a class="btn primary block" href="#/learn/tasmee/${s}">🎙️ ${esc(t('tasmee'))}</a>`);
    sh.el.querySelector('#o-fs').oninput = e => { settings.quranSize = +e.target.value; box.style.setProperty('--qsize', settings.quranSize + 'px'); };
    const reloadTr = async () => {
      if (settings.showTranslation) { try { tr = await getTranslation(s, settings.translation); } catch (er) { tr = null; toast(t('translationOffline')); } }
      draw(); box.querySelectorAll('.ayah').forEach(n => io.observe(n));
    };
    sh.el.querySelector('#o-tr').onchange = e => { settings.showTranslation = e.target.checked; reloadTr(); };
    sh.el.querySelector('#o-ed').onchange = e => { settings.translation = e.target.value; reloadTr(); };
  };

  const onBm = () => { draw(); box.querySelectorAll('.ayah').forEach(n => io.observe(n)); };
  window.addEventListener('bm-change', onBm);

  return () => {
    io.disconnect();
    player.removeEventListener('ayah', onAyah);
    player.removeEventListener('change', syncPlay);
    window.removeEventListener('bm-change', onBm);
  };
}

// ---------- Mushaf page view ----------
async function renderPage(el, ctx) {
  const p = Math.max(1, Math.min(TOTAL_PAGES, parseInt(ctx.params[0], 10) || 1));
  store.set('lastPage', p);
  document.documentElement.dataset.qfont = settings.quranFont;
  el.innerHTML = `
    ${header(`${t('page')} ${num(p)}`, '#/quran', `<button class="icon-btn" id="pg-go" aria-label="${esc(t('goToPage'))}">${icon('search')}</button>`)}
    <div class="mushaf-wrap"><div class="mushaf" id="pg" style="--qsize:${settings.quranSize}px"><div class="loader"></div></div></div>
    <nav class="page-nav" dir="ltr">
      <button class="btn ghost" id="pg-next" ${p >= TOTAL_PAGES ? 'disabled' : ''}>${icon('back')} <span>${esc(t('nextPage'))}</span></button>
      <span class="muted" id="pg-info" dir="auto"></span>
      <button class="btn ghost" id="pg-prev" ${p <= 1 ? 'disabled' : ''}><span>${esc(t('prevPage'))}</span> ${icon('chev')}</button>
    </nav>`;
  const goPage = n => { if (n >= 1 && n <= TOTAL_PAGES) location.hash = '#/page/' + n; };
  el.querySelector('#pg-next').onclick = () => goPage(p + 1);
  el.querySelector('#pg-prev').onclick = () => goPage(p - 1);
  el.querySelector('#pg-go').onclick = () => {
    const sh = sheet(`<h3 class="sheet-title">${esc(t('goToPage'))}</h3><input type="number" min="1" max="604" value="${p}" id="gp" class="big-input"><button class="btn primary block mt" id="gp-ok">${esc(t('go'))}</button>`);
    sh.el.querySelector('#gp-ok').onclick = () => { sh.close(); goPage(+sh.el.querySelector('#gp').value); };
  };
  const box = el.querySelector('#pg');
  let ayahs;
  try { ayahs = await getPage(p); }
  catch (e) {
    box.innerHTML = `<div class="empty">${icon('wifi-off')}<p>${esc(navigator.onLine ? t('loadError') : t('pageOffline'))}</p><a class="btn primary" href="#/downloads">${esc(t('downloadsManager'))}</a></div>`;
    return;
  }
  if (!el.isConnected) return;
  let html = '';
  for (const x of ayahs) {
    if (x.a === 1) html += `<div class="page-surah-head"><span>${esc(SURAHS[x.s - 1][0])}</span></div>${x.s !== 1 && x.s !== 9 ? `<div class="basmala sm">${BASMALA}</div>` : ''}`;
    html += `<span class="pa" data-s="${x.s}" data-a="${x.a}" id="pa-${x.s}-${x.a}">${esc(x.text)} ${ayahBadge(x.a)}</span> `;
  }
  box.innerHTML = `<div class="page-text quran-text">${html}</div>`;
  const first = ayahs[0];
  const names = [...new Set(ayahs.map(x => x.s))].map(s => surahName(s)).join(' · ');
  el.querySelector('#pg-info').textContent = `${t('juz')} ${num(first.juz)} · ${names}`;
  if (ctx.query.s && ctx.query.a) {
    const n = el.querySelector(`#pa-${ctx.query.s}-${ctx.query.a}`);
    if (n) { n.classList.add('flash'); n.scrollIntoView({ block: 'center' }); setTimeout(() => n.classList.remove('flash'), 2500); }
  }
  store.set('lastRead', { s: first.s, a: first.a, at: Date.now() });
  box.addEventListener('click', e => {
    const n = e.target.closest('.pa'); if (!n) return;
    const s = +n.dataset.s, a = +n.dataset.a;
    ayahActions(s, a, ayahs.find(x => x.s === s && x.a === a).text, null);
  });
  // swipe navigation (Mushaf direction: swipe right → next page)
  let x0 = null, y0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) goPage(dx > 0 ? p + 1 : p - 1);
    x0 = null;
  }, { passive: true });
  const onKey = e => { if (e.key === 'ArrowLeft') goPage(p + 1); if (e.key === 'ArrowRight') goPage(p - 1); };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}
