// Language picker: Arabic and English up front, every other language behind a clear "More languages" sheet
import { settings, esc, icon, sheet, num } from './util.js';
import { t, LANGS } from './i18n.js';

export const MAIN = ['ar', 'en'];
// other languages grouped by where most of their speakers live; names are shown in their own script
const GROUPS = [
  ['regSouthAsia', ['ur', 'hi', 'bn']],
  ['regSoutheastAsia', ['id', 'ms']],
  ['regMiddleEast', ['fa', 'tr']],
  ['regEurope', ['fr', 'de', 'es', 'ru']],
  ['regAfrica', ['sw', 'so']]
];
const byCode = c => LANGS.find(l => l.code === c);
const others = () => LANGS.filter(l => !MAIN.includes(l.code));

/** Three big choices: العربية, English, More languages (shows the chosen one if it is not Arabic/English) */
export function langChoicesHtml(current = settings.lang, compact = false) {
  const cur = byCode(current);
  const other = cur && !MAIN.includes(cur.code) ? cur : null;
  return `<div class="lang-choices ${compact ? 'compact' : ''}">
    ${MAIN.map(c => { const l = byCode(c); return `<button type="button" class="lang-choice ${current === c ? 'on' : ''}" data-lang="${c}" aria-pressed="${current === c}">
      <span class="lc-badge">${c === 'ar' ? 'ع' : 'En'}</span><span class="lc-text"><b><bdi>${esc(l.name)}</bdi></b><small>${esc(c === 'ar' ? 'Arabic' : 'الإنجليزية')}</small></span>${current === c ? icon('check', 'lc-check') : ''}</button>`; }).join('')}
    <button type="button" class="lang-choice more ${other ? 'on' : ''}" data-lang-more aria-haspopup="dialog">
      <span class="lc-badge">${icon('globe')}</span><span class="lc-text"><b><bdi>${esc(other ? other.name : t('moreLanguages'))}</bdi></b><small>${esc(other ? t('changeLanguage') : t('moreLanguagesDesc', { n: num(others().length) }))}</small></span>${icon('chev', 'flip-rtl lc-chev')}</button>
  </div>`;
}

/** Wire the three choices inside `root`; `onPick(code)` runs after the language changed */
export function bindLangChoices(root, onPick) {
  root.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => choose(b.dataset.lang, onPick));
  const m = root.querySelector('[data-lang-more]');
  if (m) m.onclick = () => openMoreLanguages(onPick);
}

const TR = { ur: 'ur.jalandhry', id: 'id.indonesian', tr: 'tr.diyanet', fr: 'fr.hamidullah', bn: 'bn.bengali', ms: 'ms.basmeih', ru: 'ru.kuliev', es: 'es.cortes', de: 'de.aburida', fa: 'fa.makarem', hi: 'hi.hindi', sw: 'sw.barwani', so: 'so.abduh', en: 'en.sahih' };
export function setLanguage(code) {
  if (!byCode(code)) return;
  settings.lang = code;
  if (TR[code]) { settings.translation = TR[code]; settings.showTranslation = true; } else settings.showTranslation = false;
}
function choose(code, onPick) {
  if (settings.lang !== code) setLanguage(code);
  onPick && onPick(code);
}

/** Sheet with every other language: search box + groups, native name first, English name under it */
export function openMoreLanguages(onPick) {
  const cur = settings.lang;
  const row = l => `<button type="button" class="lang-row ${cur === l.code ? 'on' : ''}" data-code="${l.code}" data-q="${esc((l.name + ' ' + l.en + ' ' + l.code).toLowerCase())}">
      <span class="lr-code">${esc(l.code.toUpperCase())}</span><span class="lr-text"><b><bdi>${esc(l.name)}</bdi></b><small><bdi>${esc(l.en)}</bdi></small></span>${cur === l.code ? icon('check', 'lr-check') : ''}</button>`;
  const s = sheet(`<h3 class="sheet-title">${esc(t('moreLanguages'))}</h3>
    <p class="tiny muted">${esc(t('moreLanguagesNote'))}</p>
    <div class="search-box">${icon('search')}<input type="search" id="lp-q" placeholder="${esc(t('searchLanguage'))}" autocomplete="off"></div>
    <div class="lang-groups" id="lp-list">
      ${GROUPS.map(([g, codes]) => `<section class="lang-group"><h4>${esc(t(g))}</h4>${codes.map(byCode).filter(Boolean).map(row).join('')}</section>`).join('')}
      <p class="muted center tiny" id="lp-none" hidden>${esc(t('noResults'))}</p>
    </div>
    <div class="lang-back">${MAIN.map(c => `<button type="button" class="chip" data-code="${c}">${esc(byCode(c).name)}</button>`).join('')}</div>`);
  const q = s.el.querySelector('#lp-q');
  q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase(); let any = false;
    s.el.querySelectorAll('.lang-group').forEach(g => {
      let vis = 0; g.querySelectorAll('.lang-row').forEach(r => { const ok = !v || r.dataset.q.includes(v); r.hidden = !ok; if (ok) vis++; });
      g.hidden = !vis; if (vis) any = true;
    });
    s.el.querySelector('#lp-none').hidden = any;
  });
  s.el.querySelectorAll('[data-code]').forEach(b => b.onclick = () => { s.close(); choose(b.dataset.code, onPick); });
}

// every language in GROUPS must exist, and every non-main language must be in a group
export const _groupsComplete = () => others().every(l => GROUPS.some(([, c]) => c.includes(l.code)));
