// Tools: Tasbih, 99 Names, Quranic Duas, Hijri calendar, monthly timetable, Khatma planner, Zakat, date converter
import { settings, esc, icon, num, store, vibrate, toast, sheet, copyText, fmtTime, fmtDate, pad2, normalizeArabic, DEVICE_TZ, arNum, locale } from './util.js';
import { t } from './i18n.js';
import { header } from './v-settings.js';
import { TASBIH_PRESETS, QURAN_DUAS } from './duas.js';
import { NAMES } from './names.js';
import { SURAHS, TOTAL_PAGES } from './surahs.js';
import { toHijri, hijriString, hijriMonths, upcomingEvents, ISLAMIC_EVENTS } from './hijri.js';
import { timesFor, tz } from './times.js';
import { PRAYERS } from './prayer.js';
import { quranRefText, quranRefHtml, refLabel } from './v-athkar.js';
import { getTranslation, isEditionDownloaded } from './quran.js';
import { chime } from './adhan.js';

export async function render(el, ctx) {
  const fn = { tasbih, names, duas, calendar, timetable, khatma, zakat, converter }[ctx.route];
  return fn(el, ctx);
}

// ---------------- Tasbih ----------------
let clickCtx;
function click() {
  try {
    clickCtx = clickCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = clickCtx.createOscillator(), g = clickCtx.createGain(), n = clickCtx.currentTime;
    o.frequency.value = 1400; o.type = 'triangle';
    g.gain.setValueAtTime(0.12, n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.05);
    o.connect(g).connect(clickCtx.destination); o.start(n); o.stop(n + 0.06);
  } catch (e) { }
}
function tasbih(el) {
  const L = settings.lang;
  const st = Object.assign({ preset: 0, count: 0, rounds: 0, target: 33, custom: '', today: 0, day: '', total: 0 }, store.get('tasbih', {}));
  const dkey = new Date().toDateString();
  if (st.day !== dkey) { st.day = dkey; st.today = 0; }
  const save = () => store.set('tasbih', st);
  const phrase = () => st.preset === -1 ? (st.custom || t('customDhikr')) : TASBIH_PRESETS[st.preset].ar;
  const sub = () => st.preset === -1 ? '' : (L === 'ar' ? '' : TASBIH_PRESETS[st.preset].en);

  el.innerHTML = `${header(t('tasbih'), '#/more', `<button class="icon-btn" id="tb-reset" aria-label="${esc(t('reset'))}">${icon('refresh')}</button>`)}
    <div class="chips" id="tb-presets">${TASBIH_PRESETS.map((p, i) => `<button class="chip ${st.preset === i ? 'on' : ''}" data-p="${i}">${esc(p.ar)}</button>`).join('')}<button class="chip ${st.preset === -1 ? 'on' : ''}" data-p="-1">${icon('plus')} ${esc(t('custom'))}</button></div>
    <div class="tasbih-phrase"><p class="arabic" id="tb-phrase"></p><small class="muted" id="tb-sub"></small></div>
    <div class="tasbih-wrap">
      <button class="tasbih-btn" id="tb-btn" aria-label="${esc(t('count'))}">
        <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" class="tb-track"/><circle cx="100" cy="100" r="90" class="tb-fill" id="tb-ring" stroke-dasharray="565.5" stroke-dashoffset="565.5"/></svg>
        <span class="tb-count" id="tb-count">0</span><small id="tb-target"></small>
      </button>
    </div>
    <div class="tasbih-stats"><div><small>${esc(t('rounds'))}</small><b id="tb-rounds"></b></div><div><small>${esc(t('today'))}</small><b id="tb-today"></b></div><div><small>${esc(t('allTime'))}</small><b id="tb-total"></b></div></div>
    <div class="row gap pad-x center-row">
      <div class="seg sm" id="tb-targets">${[33, 34, 99, 100, 1000, 0].map(v => `<button data-t="${v}" class="${st.target === v ? 'on' : ''}">${v ? num(v) : '∞'}</button>`).join('')}</div>
    </div>
    <div class="row gap pad-x center-row mt">
      <label class="chip-toggle"><input type="checkbox" id="tb-snd" ${settings.tasbihSound ? 'checked' : ''}><span>${icon('volume')} ${esc(t('sound'))}</span></label>
      <label class="chip-toggle"><input type="checkbox" id="tb-vib" ${settings.tasbihVibrate ? 'checked' : ''}><span>${esc(t('vibration'))}</span></label>
    </div>
    <p class="tiny muted center">${esc(t('tasbihHint'))}</p>`;
  const $ = s => el.querySelector(s);
  const draw = () => {
    $('#tb-phrase').textContent = phrase();
    $('#tb-sub').textContent = sub();
    $('#tb-count').textContent = num(st.count);
    $('#tb-target').textContent = st.target ? '/ ' + num(st.target) : '';
    $('#tb-rounds').textContent = num(st.rounds);
    $('#tb-today').textContent = num(st.today);
    $('#tb-total').textContent = num(st.total);
    const frac = st.target ? (st.count / st.target) : (st.count % 100) / 100;
    $('#tb-ring').style.strokeDashoffset = (565.5 * (1 - frac)).toFixed(1);
  };
  draw();
  const inc = () => {
    st.count++; st.today++; st.total++;
    if (settings.tasbihSound) click();
    if (st.target && st.count >= st.target) {
      st.rounds++; st.count = 0;
      if (settings.tasbihVibrate) vibrate([80, 60, 160]);
      chime(1);
      toast(t('roundDone'));
    } else if (settings.tasbihVibrate) vibrate(12);
    save(); draw();
    const b = $('#tb-btn'); b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
  };
  $('#tb-btn').addEventListener('click', inc);
  const onKey = e => { if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadAdd' || e.key === 'AudioVolumeUp') && !e.target.matches('input,textarea')) { e.preventDefault(); inc(); } };
  document.addEventListener('keydown', onKey);
  $('#tb-reset').onclick = () => { st.count = 0; st.rounds = 0; save(); draw(); };
  $('#tb-presets').onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const p = +b.dataset.p;
    if (p === -1) {
      const v = prompt(t('enterDhikr'), st.custom || '');
      if (v == null) return;
      st.custom = v.trim();
    } else st.target = TASBIH_PRESETS[p].target;
    st.preset = p; st.count = 0; st.rounds = 0; save();
    el.querySelectorAll('#tb-presets .chip').forEach(c => c.classList.toggle('on', c === b));
    el.querySelectorAll('#tb-targets button').forEach(c => c.classList.toggle('on', +c.dataset.t === st.target));
    draw();
  };
  $('#tb-targets').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; st.target = +b.dataset.t; st.count = 0; save(); el.querySelectorAll('#tb-targets button').forEach(c => c.classList.toggle('on', c === b)); draw(); };
  $('#tb-snd').onchange = e => { settings.tasbihSound = e.target.checked; };
  $('#tb-vib').onchange = e => { settings.tasbihVibrate = e.target.checked; };
  return () => document.removeEventListener('keydown', onKey);
}

// ---------------- 99 Names ----------------
function names(el) {
  const L = settings.lang;
  el.innerHTML = `${header(t('names99'), '#/more')}
    <div class="search-box">${icon('search')}<input type="search" id="nm-q" placeholder="${esc(t('search'))}"></div>
    <div class="names-grid" id="nm-grid"></div>`;
  const grid = el.querySelector('#nm-grid');
  const draw = (q = '') => {
    const nq = normalizeArabic(q).toLowerCase();
    grid.innerHTML = NAMES.map((n, i) => ({ n, i })).filter(({ n }) => !q || normalizeArabic(n[0]).includes(nq) || n[1].toLowerCase().includes(nq) || n[2].toLowerCase().includes(nq))
      .map(({ n, i }) => `<button class="name-card" data-i="${i}"><span class="nm-no">${num(i + 1)}</span><b class="arabic">${esc(n[0])}</b><small>${esc(n[1])}</small>${L !== 'ar' ? `<small class="muted">${esc(n[2])}</small>` : ''}</button>`).join('');
  };
  draw();
  el.querySelector('#nm-q').addEventListener('input', e => draw(e.target.value));
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const n = NAMES[+b.dataset.i];
    sheet(`<div class="center"><span class="nm-no big">${num(+b.dataset.i + 1)}</span><h2 class="arabic name-big">${esc(n[0])}</h2><p><b>${esc(n[1])}</b></p><p class="muted">${esc(n[2])}</p>
      <button class="btn ghost" id="nm-copy">${icon('copy')} ${esc(t('copy'))}</button></div>`).el.querySelector('#nm-copy').onclick = async () => { await copyText(`${n[0]} — ${n[1]} (${n[2]})`); toast(t('copied')); };
  });
}

// ---------------- Quranic duas ----------------
async function duas(el) {
  const L = settings.lang;
  el.innerHTML = `${header(t('quranDuas'), '#/more')}<div class="athkar-list" id="du-list"><div class="loader"></div></div>`;
  const list = el.querySelector('#du-list');
  const showTr = settings.translation && await isEditionDownloaded(settings.translation) && (settings.showTranslation || L === 'en');
  const items = await Promise.all(QURAN_DUAS.map(async d => {
    let text = null, tr = null, html = null;
    try { text = await quranRefText(d.q); html = await quranRefHtml(d.q); } catch (e) { }
    if (showTr) {
      try {
        const [s, range] = d.q.split(':'); const [a, b] = range.split('-').map(Number);
        const arr = await getTranslation(+s, settings.translation);
        tr = arr.slice(a - 1, b || a).join(' ');
      } catch (e) { }
    }
    return { ...d, text, tr, html };
  }));
  if (!el.isConnected) return;
  list.innerHTML = items.map((d, i) => `<article class="thikr">
      <h4>${esc(L === 'ar' ? d.ar : d.en)} <small class="muted">${esc(refLabel(d.q))}</small></h4>
      ${d.html ? `<p class="quran-text sm">${d.html}</p>` : `<p class="muted">${esc(t('quranTextNeeded'))}</p>`}
      ${d.tr ? `<p class="thikr-en">${esc(d.tr)}</p>` : ''}
      <div class="thikr-foot"><a class="link" href="#/read/${d.q.split(':')[0]}?a=${d.q.split(':')[1].split('-')[0]}">${esc(t('openInQuran'))}</a><button class="icon-btn sm" aria-label="${esc(t('copy'))}" data-copy="${i}">${icon('copy')}</button></div>
    </article>`).join('');
  list.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const d = items[+b.dataset.copy]; await copyText(`${d.text || ''}\n﴿${refLabel(d.q)}﴾`); toast(t('copied'));
  });
}

// ---------------- Hijri calendar ----------------
function calendar(el, ctx) {
  const L = settings.lang;
  const zone = tz();
  const now = new Date();
  let ym = ctx.query.m ? ctx.query.m.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const evName = k => t('ev_' + k);
  const draw = () => {
    const [y, m] = ym;
    const first = new Date(Date.UTC(y, m - 1, 1, 12));
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const startDow = first.getUTCDay(); // 0=Sun
    const todayStr = new Date().toDateString();
    const weekStart = 0;
    const dows = L === 'ar' ? ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const h1 = toHijri(first.getTime(), 'UTC'), h2 = toHijri(Date.UTC(y, m - 1, days, 12), 'UTC');
    let cells = '';
    for (let i = 0; i < (startDow - weekStart + 7) % 7; i++) cells += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= days; d++) {
      const ts = Date.UTC(y, m - 1, d, 12);
      const h = toHijri(ts, 'UTC');
      const ev = ISLAMIC_EVENTS.find(e => e.m === h.m && e.d === h.d);
      const white = h.d >= 13 && h.d <= 15;
      const isToday = new Date(y, m - 1, d).toDateString() === todayStr;
      const dow = new Date(ts).getUTCDay();
      cells += `<div class="cal-cell ${isToday ? 'today' : ''} ${ev ? 'event' : ''} ${white ? 'white' : ''} ${dow === 5 ? 'fri' : ''}" ${ev ? `title="${esc(evName(ev.key))}"` : ''}>
        <b>${num(d)}</b><small>${num(h.d)}${h.d === 1 ? ' ' + esc(hijriMonths()[h.m - 1]) : ''}</small>${ev ? '<i></i>' : ''}</div>`;
    }
    const monthName = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
    const hRange = h1.m === h2.m ? `${hijriMonths()[h1.m - 1]} ${num(h1.y)}` : `${hijriMonths()[h1.m - 1]} – ${hijriMonths()[h2.m - 1]} ${num(h2.y)}`;
    const upcoming = upcomingEvents(Date.now(), zone, 380);
    el.innerHTML = `${header(t('calendar'), '#/more')}
      <section class="card cal">
        <div class="cal-head" dir="ltr"><button class="icon-btn" id="c-prev" aria-label="${esc(t('previous'))}">${icon('back')}</button><div class="center" dir="auto"><b>${esc(monthName)}</b><small class="muted block">${esc(hRange)}</small></div><button class="icon-btn" id="c-next" aria-label="${esc(t('next'))}">${icon('chev')}</button></div>
        <div class="cal-grid">${dows.map(d => `<div class="cal-dow">${esc(d)}</div>`).join('')}${cells}</div>
        <div class="cal-legend"><span><i class="lg-today"></i>${esc(t('today'))}</span><span><i class="lg-event"></i>${esc(t('occasion'))}</span><span><i class="lg-white"></i>${esc(t('whiteDays'))}</span></div>
      </section>
      <div class="today-hijri card center"><small class="muted">${esc(t('todayHijri'))}</small><b class="big-hijri">${esc(hijriString(toHijri(Date.now(), zone)))}</b><small class="muted">${esc(fmtDate(Date.now(), zone))}</small></div>
      <h3 class="section-title">${esc(t('upcomingEvents'))}</h3>
      <div class="list">${upcoming.map(e => `<div class="event-row"><span class="ev-days"><b>${e.daysLeft === 0 ? esc(t('todayShort')) : num(e.daysLeft)}</b>${e.daysLeft ? `<small>${esc(t('daysLeft'))}</small>` : ''}</span><span><b>${esc(evName(e.key))}</b><small class="muted block">${esc(hijriString(e.h))} · ${esc(fmtDate(e.ts, zone, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</small></span></div>`).join('')}</div>
      <p class="tiny muted pad-x">${esc(t('hijriNote'))}</p>`;
    el.querySelector('#c-prev').onclick = () => { ym = m === 1 ? [y - 1, 12] : [y, m - 1]; draw(); };
    el.querySelector('#c-next').onclick = () => { ym = m === 12 ? [y + 1, 1] : [y, m + 1]; draw(); };
  };
  draw();
}

// ---------------- Monthly timetable ----------------
function timetable(el) {
  const L = settings.lang;
  if (!settings.location) { el.innerHTML = `${header(t('timetable'), '#/more')}<div class="empty"><a class="btn primary" href="#/settings?sec=location">${esc(t('setLocation'))}</a></div>`; return; }
  const now = new Date();
  let ym = [now.getFullYear(), now.getMonth() + 1];
  const draw = () => {
    const [y, m] = ym;
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const zone = tz();
    const todayD = new Date();
    let rows = '';
    for (let d = 1; d <= days; d++) {
      const T = timesFor({ y, m, d });
      const isToday = todayD.getFullYear() === y && todayD.getMonth() + 1 === m && todayD.getDate() === d;
      rows += `<tr class="${isToday ? 'today' : ''} ${T.friday ? 'fri' : ''}"><td><b>${num(d)}</b><small>${num(T.hijri.d)}</small></td>${PRAYERS.map(p => `<td>${fmtTime(T[p], zone).replace(/\s?[AP]M/i, '').replace(/\s?[صم]$/, '')}</td>`).join('')}</tr>`;
    }
    const monthName = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 2)));
    el.innerHTML = `${header(t('timetable'), '#/more', `<button class="icon-btn" id="tt-print" aria-label="${esc(t('print'))}">${icon('print')}</button>`)}
      <div class="cal-head card" dir="ltr"><button class="icon-btn" id="tt-prev" aria-label="${esc(t('previous'))}">${icon('back')}</button><div class="center" dir="auto"><b>${esc(monthName)}</b><small class="muted block">${esc(settings.location.name ? (L === 'ar' ? settings.location.nameAr : settings.location.name) : '')}</small></div><button class="icon-btn" id="tt-next" aria-label="${esc(t('next'))}">${icon('chev')}</button></div>
      <div class="table-wrap card"><table class="tt"><thead><tr><th>${esc(t('day'))}</th>${PRAYERS.map(p => `<th>${esc(t('p_' + p))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
    el.querySelector('#tt-prev').onclick = () => { ym = m === 1 ? [y - 1, 12] : [y, m - 1]; draw(); };
    el.querySelector('#tt-next').onclick = () => { ym = m === 12 ? [y + 1, 1] : [y, m + 1]; draw(); };
    el.querySelector('#tt-print').onclick = () => window.print();
    const tr = el.querySelector('tr.today'); if (tr) tr.scrollIntoView({ block: 'center' });
  };
  draw();
}

// ---------------- Khatma planner ----------------
function khatma(el) {
  const L = settings.lang;
  const dayMs = 864e5;
  const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const draw = () => {
    const k = store.get('khatma', null);
    if (!k) {
      el.innerHTML = `${header(t('khatma'), '#/quran')}
        <section class="card center pad-lg"><div class="big-ic">${icon('flag')}</div><h2>${esc(t('khatmaStart'))}</h2><p class="muted">${esc(t('khatmaBody'))}</p>
        <div class="chips center-row">${[3, 7, 10, 15, 20, 30, 40, 60].map(d => `<button class="chip" data-d="${d}">${num(d)} ${esc(t('daysWord'))}</button>`).join('')}</div>
        <p class="tiny muted">${esc(t('khatmaPagesNote'))}</p></section>`;
      el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { store.set('khatma', { days: +b.dataset.d, start: startOfDay(Date.now()), done: [] }); draw(); });
      return;
    }
    const per = Math.ceil(TOTAL_PAGES / k.days);
    const idx = Math.max(0, Math.min(k.days - 1, Math.floor((startOfDay(Date.now()) - k.start) / dayMs)));
    const from = idx * per + 1, to = Math.min(TOTAL_PAGES, (idx + 1) * per);
    const doneCount = (k.done || []).length;
    const pct = Math.round(doneCount / k.days * 100);
    const behind = idx - (k.done || []).filter(d => d < idx).length;
    el.innerHTML = `${header(t('khatma'), '#/quran', `<button class="icon-btn" id="kh-reset" aria-label="${esc(t('reset'))}">${icon('trash')}</button>`)}
      <section class="card khatma-card">
        <div class="ring sm"><svg viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="54"/><circle class="ring-fg" cx="60" cy="60" r="54" stroke-dasharray="339.3" stroke-dashoffset="${(339.3 * (1 - pct / 100)).toFixed(1)}"/></svg><div class="ring-in"><b>${num(pct)}%</b></div></div>
        <div><b>${esc(t('dayN', { n: num(idx + 1), t: num(k.days) }))}</b><p class="muted">${esc(t('todaysPortion'))}: ${esc(t('pagesRange', { a: num(from), b: num(to) }))}</p>
        ${behind > 0 ? `<p class="badge warn">${esc(t('behindDays', { n: num(behind) }))}</p>` : ''}</div>
      </section>
      <div class="row gap pad-x"><a class="btn primary grow" href="#/page/${from}">${icon('book')} ${esc(t('startReading'))}</a>
      <button class="btn ${k.done.includes(idx) ? 'ghost' : 'primary'} grow" id="kh-done">${icon('check')} ${esc(k.done.includes(idx) ? t('doneToday') : t('markDone'))}</button></div>
      <div class="khatma-days">${Array.from({ length: k.days }, (_, i) => `<button class="kd ${k.done.includes(i) ? 'on' : ''} ${i === idx ? 'cur' : ''}" data-i="${i}" title="${esc(t('pagesRange', { a: num(i * per + 1), b: num(Math.min(TOTAL_PAGES, (i + 1) * per)) }))}">${num(i + 1)}</button>`).join('')}</div>
      ${doneCount >= k.days ? `<section class="card center pad-lg"><h2>🎉 ${esc(t('khatmaComplete'))}</h2><p class="arabic">اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ</p></section>` : ''}`;
    el.querySelector('#kh-done').onclick = () => { const kk = store.get('khatma'); kk.done = kk.done.includes(idx) ? kk.done.filter(x => x !== idx) : [...kk.done, idx]; store.set('khatma', kk); draw(); };
    el.querySelectorAll('.kd').forEach(b => b.onclick = () => { const i = +b.dataset.i; const kk = store.get('khatma'); kk.done = kk.done.includes(i) ? kk.done.filter(x => x !== i) : [...kk.done, i]; store.set('khatma', kk); draw(); });
    el.querySelector('#kh-reset').onclick = () => { if (confirm(t('resetKhatma'))) { store.del('khatma'); draw(); } };
  };
  draw();
}

// ---------------- Zakat ----------------
function zakat(el) {
  const z = Object.assign({ currency: 'AED', cash: '', goldG: '', goldPrice: '', silverG: '', silverPrice: '', invest: '', receivable: '', debts: '', basis: 'gold' }, store.get('zakat', {}));
  const f = (k, label, hint = '') => `<label class="set-col"><span>${esc(label)} ${hint ? `<small class="muted">${esc(hint)}</small>` : ''}</span><input type="number" inputmode="decimal" min="0" step="any" data-k="${k}" value="${esc(z[k])}"></label>`;
  el.innerHTML = `${header(t('zakat'), '#/more')}
    <section class="card set-sec">
      <label class="set-col"><span>${esc(t('currency'))}</span><input type="text" data-k="currency" value="${esc(z.currency)}" maxlength="6"></label>
      ${f('cash', t('zCash'))}
      <div class="grid2">${f('goldG', t('zGoldG'), t('grams24'))}${f('goldPrice', t('zGoldPrice'))}</div>
      <div class="grid2">${f('silverG', t('zSilverG'), t('grams'))}${f('silverPrice', t('zSilverPrice'))}</div>
      ${f('invest', t('zInvest'))}${f('receivable', t('zReceivable'))}${f('debts', t('zDebts'))}
      <div class="set-row"><span>${esc(t('nisabBasis'))}</span><div class="seg sm"><button data-b="gold" class="${z.basis === 'gold' ? 'on' : ''}">${esc(t('gold85'))}</button><button data-b="silver" class="${z.basis === 'silver' ? 'on' : ''}">${esc(t('silver595'))}</button></div></div>
    </section>
    <section class="card zakat-result" id="z-res"></section>
    <p class="tiny muted pad-x">${esc(t('zakatNote'))}</p>`;
  const calc = () => {
    const v = k => Math.max(0, parseFloat(z[k]) || 0);
    const gold = v('goldG') * v('goldPrice'), silver = v('silverG') * v('silverPrice');
    const assets = v('cash') + gold + silver + v('invest') + v('receivable');
    const net = assets - v('debts');
    const nisab = z.basis === 'gold' ? 85 * v('goldPrice') : 595 * v('silverPrice');
    const fmt = n => num(n.toLocaleString('en', { maximumFractionDigits: 2 })) + ' ' + z.currency;
    const box = el.querySelector('#z-res');
    if (!nisab) { box.innerHTML = `<p class="muted">${esc(t('enterPrice'))}</p><div class="z-line"><span>${esc(t('netWealth'))}</span><b>${fmt(net)}</b></div>`; return; }
    const due = net >= nisab ? net * 0.025 : 0;
    box.innerHTML = `<div class="z-line"><span>${esc(t('totalAssets'))}</span><b>${fmt(assets)}</b></div>
      <div class="z-line"><span>${esc(t('netWealth'))}</span><b>${fmt(net)}</b></div>
      <div class="z-line"><span>${esc(t('nisab'))}</span><b>${fmt(nisab)}</b></div>
      <div class="z-due ${due ? 'yes' : ''}"><small>${esc(due ? t('zakatDue') : t('belowNisab'))}</small><b>${fmt(due)}</b></div>`;
  };
  el.querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', () => { z[i.dataset.k] = i.value; store.set('zakat', z); calc(); }));
  el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { z.basis = b.dataset.b; store.set('zakat', z); el.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('on', x === b)); calc(); });
  calc();
}

// ---------------- Date converter ----------------
function converter(el) {
  const L = settings.lang;
  const today = new Date();
  const h = toHijri(Date.now(), DEVICE_TZ);
  el.innerHTML = `${header(t('dateConverter'), '#/more')}
    <section class="card set-sec"><h3>${icon('calendar')} ${esc(t('gregToHijri'))}</h3>
      <input type="date" id="cv-g" aria-label="${esc(t('gregDate'))}" value="${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}">
      <div class="conv-out" id="cv-g-out"></div></section>
    <section class="card set-sec"><h3>${icon('moon')} ${esc(t('hijriToGreg'))}</h3>
      <div class="grid3"><input type="number" id="cv-hd" aria-label="${esc(t('hijriDayLbl'))}" min="1" max="30" value="${h.d}"><select id="cv-hm" aria-label="${esc(t('hijriMonthLbl'))}">${hijriMonths().map((m, i) => `<option value="${i + 1}" ${i + 1 === h.m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select><input type="number" id="cv-hy" aria-label="${esc(t('hijriYearLbl'))}" min="1300" max="1600" value="${h.y}"></div>
      <div class="conv-out" id="cv-h-out"></div></section>
    <p class="tiny muted pad-x">${esc(t('hijriNote'))}</p>`;
  const g2h = () => {
    const v = el.querySelector('#cv-g').value; if (!v) return;
    const [y, m, d] = v.split('-').map(Number);
    const ts = Date.UTC(y, m - 1, d, 12);
    el.querySelector('#cv-g-out').innerHTML = `<b>${esc(hijriString(toHijri(ts, 'UTC')))}</b><small class="muted">${esc(fmtDate(ts, 'UTC'))}</small>`;
  };
  const h2g = () => {
    const hd = +el.querySelector('#cv-hd').value, hm = +el.querySelector('#cv-hm').value, hy = +el.querySelector('#cv-hy').value;
    const est = Date.UTC(622, 6, 16, 12) + ((hy - 1) * 354.36707 + (hm - 1) * 29.530589 + hd - 1) * 864e5;
    let found = null;
    for (let i = -45; i <= 45 && !found; i++) {
      const ts = est + i * 864e5; const x = toHijri(ts, 'UTC');
      if (x.y === hy && x.m === hm && x.d === hd) found = ts;
    }
    el.querySelector('#cv-h-out').innerHTML = found ? `<b>${esc(fmtDate(found, 'UTC'))}</b>` : `<span class="muted">${esc(t('invalidDate'))}</span>`;
  };
  el.querySelector('#cv-g').addEventListener('input', g2h);
  ['#cv-hd', '#cv-hm', '#cv-hy'].forEach(s => el.querySelector(s).addEventListener('input', h2g));
  g2h(); h2g();
}
