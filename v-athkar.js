// Athkar: categories and tap-to-count cards (progress saved per day)
import { settings, esc, icon, num, store, vibrate, toast, copyText, arNum } from './util.js';
import { t } from './i18n.js';
import { ATHKAR, ATHKAR_ORDER } from './adhkar.js';
import { getSurah } from './quran.js';
import { SURAHS } from './surahs.js';
import { header } from './v-settings.js';

export async function quranRefHtml(q) {
  const [s, range] = q.split(':');
  const [a, b] = range.split('-').map(Number);
  const su = await getSurah(+s);
  const out = [];
  for (let i = a; i <= (b || a); i++) out.push(`${esc(su[i - 1].text)} <span class="anum">${arNum(i)}</span>`);
  return out.join(' ');
}
export async function quranRefText(q) {
  const [s, range] = q.split(':');
  const [a, b] = range.split('-').map(Number);
  const su = await getSurah(+s);
  const out = [];
  for (let i = a; i <= (b || a); i++) out.push(`${su[i - 1].text} ﴿${arNum(i)}﴾`);
  return out.join(' ');
}
export const refLabel = q => {
  const [s, range] = q.split(':');
  return `${settings.lang === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1]} ${num(range)}`;
};

const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function progress() {
  const p = store.get('athkarProgress', {});
  if (p.date !== todayKey()) return { date: todayKey() };
  return p;
}

export async function render(el, ctx) {
  const L = settings.lang;
  const cat = ctx.params[0];
  if (!cat || !ATHKAR[cat]) {
    const p = progress();
    el.innerHTML = `<header class="topbar big"><h1>${esc(t('athkar'))}</h1><div class="topbar-actions"><a class="icon-btn" href="#/tasbih" aria-label="${esc(t('tasbih'))}">${icon('beads')}</a></div></header>
      <div class="athkar-grid">${ATHKAR_ORDER.map(k => {
        const c = ATHKAR[k];
        const total = c.items.length;
        const done = Object.values(p[k] || {}).filter(v => v === 0).length;
        return `<a class="athkar-cat" href="#/athkar/${k}">
          <span class="ac-ic">${icon(c.icon)}</span>
          <b>${esc(L === 'ar' ? c.ar : c.en)}</b>
          <small class="muted">${esc(L === 'ar' ? c.descAr : c.descEn)}</small>
          <span class="ac-prog"><i style="width:${Math.round(done / total * 100)}%"></i></span>
        </a>`;
      }).join('')}</div>
      <div class="row gap pad-x"><a class="btn ghost grow" href="#/duas">${icon('hands')} ${esc(t('quranDuas'))}</a><a class="btn ghost grow" href="#/names">${icon('name')} ${esc(t('names99'))}</a></div>`;
    return;
  }

  const c = ATHKAR[cat];
  el.innerHTML = `${header(L === 'ar' ? c.ar : c.en, '#/athkar', `<button class="icon-btn" id="ak-reset" aria-label="${esc(t('reset'))}">${icon('refresh')}</button>`)}
    <div class="ak-progress"><span id="ak-count"></span><div class="progress"><i id="ak-bar"></i></div></div>
    <div class="athkar-list" id="ak-list"></div>`;
  const list = el.querySelector('#ak-list');
  let prog = progress();
  const rem = i => (prog[cat] && prog[cat][i] != null) ? prog[cat][i] : c.items[i].count;
  const save = () => store.set('athkarProgress', prog);

  const texts = await Promise.all(c.items.map(async it => {
    if (it.q) { try { return await quranRefText(it.q); } catch (e) { return null; } }
    return it.ar;
  }));
  const htmls = await Promise.all(c.items.map(async (it, i) => {
    if (it.q) { try { return await quranRefHtml(it.q); } catch (e) { return null; } }
    return esc(it.ar);
  }));

  const draw = () => {
    list.innerHTML = c.items.map((it, i) => {
      const r = rem(i);
      const title = it.title ? (it.title[L] || it.title.en || it.title.ar) : (it.q ? refLabel(it.q) : '');
      const txt = texts[i];
      return `<article class="thikr ${r === 0 ? 'done' : ''}" data-i="${i}">
        ${title ? `<h4>${esc(title)}${it.q ? ` <small class="muted">${esc(refLabel(it.q))}</small>` : ''}</h4>` : ''}
        ${txt ? `<p class="${it.q ? 'quran-text sm' : 'arabic thikr-text'}">${htmls[i]}</p>` : `<p class="muted">${esc(t('quranTextNeeded'))} — ${esc(refLabel(it.q))}</p>`}
        ${L !== 'ar' && it.en ? `<p class="thikr-en">${esc(it.en)}</p>` : ''}
        <div class="thikr-foot">
          <span class="src">${it.src ? esc(t('narratedBy')) + ' ' + esc(it.src) : ''}</span>
          <button class="icon-btn sm" data-copy="${i}" aria-label="${esc(t('copy'))}">${icon('copy')}</button>
          <button class="counter-btn" data-tap="${i}" aria-label="count">${r === 0 ? icon('check') : `<b>${num(r)}</b>`}<small>${num(it.count)}</small></button>
        </div>
      </article>`;
    }).join('');
    const total = c.items.length, done = c.items.filter((_, i) => rem(i) === 0).length;
    el.querySelector('#ak-count').textContent = `${num(done)} / ${num(total)}`;
    el.querySelector('#ak-bar').style.width = (done / total * 100) + '%';
  };
  draw();

  list.addEventListener('click', async e => {
    const cp = e.target.closest('[data-copy]');
    if (cp) { const i = +cp.dataset.copy; await copyText(texts[i] || ''); toast(t('copied')); return; }
    const art = e.target.closest('.thikr'); if (!art) return;
    const i = +art.dataset.i;
    let r = rem(i);
    if (r === 0) return;
    r--;
    prog = progress(); prog[cat] = prog[cat] || {}; prog[cat][i] = r; save();
    if (settings.tasbihVibrate) vibrate(r === 0 ? [40, 50, 80] : 15);
    if (r === 0) {
      draw();
      const next = list.querySelector(`.thikr[data-i="${i + 1}"]`);
      if (next) setTimeout(() => next.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
      if (c.items.every((_, k) => rem(k) === 0)) toast(t('athkarComplete'), 3500);
    } else {
      const btn = art.querySelector('.counter-btn b'); if (btn) btn.textContent = num(r);
      art.classList.remove('pulse'); void art.offsetWidth; art.classList.add('pulse');
    }
  });
  el.querySelector('#ak-reset').onclick = () => { prog = progress(); prog[cat] = {}; save(); draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
}
