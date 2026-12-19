// Learn: lessons & quizzes (stars), Arabic letters, Quran memorisation path, reading plan to finish the Quran
import { settings, esc, icon, num, toast, sheet, vibrate, arNum, store } from './util.js';
import { t } from './i18n.js';
import { COURSES, LETTERS, HIFZ_PATH, READ_LESSONS } from './lessons-data.js';
import { SURAHS } from './surahs.js';
import { family } from './family.js';
import { account } from './auth.js';
import { getSurah } from './quran.js';
import { player } from './audio.js';
import { header } from './v-settings.js';
import { chime } from './adhan.js';
import { levelOf, BADGES } from './achievements.js';

const tr = o => (o == null ? '' : typeof o === 'string' ? o : (o[settings.lang] || o.en || o.ar || ''));
const sName = s => settings.lang === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const starsFor = pct => pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.5 ? 1 : 0;

function profileBar() {
  const a = family.active();
  const p = a.progress || {};
  const streak = p.streak ? p.streak.count : 0;
  return `<div class="learn-bar">
    <button class="profile-chip" id="lb-switch"><span>${esc(a.avatar || '🙂')}</span><b>${esc(a.name || t('me'))}</b>${icon('chev', 'flip-rtl')}</button>
    <span class="pill">⭐ ${num(p.stars || 0)}</span><span class="pill">🔥 ${num(streak)}</span></div>`;
}
async function bindProfileBar(el) {
  const b = el.querySelector('#lb-switch'); if (!b) return;
  b.onclick = async () => {
    if (!account.user && !family.kids.length) { location.hash = '#/family'; return; }
    (await import('./v-family.js')).openProfileSwitcher();
  };
}

export async function customLessons() {
  try {
    const list = await account.listShared('lessons');
    return list.filter(l => !l.lang || l.lang === 'all' || l.lang === settings.lang || (settings.lang !== 'ar' && l.lang === 'en'));
  } catch (e) { return []; }
}

export async function render(el, ctx) {
  const [sub, arg] = ctx.params;
  if (sub === 'c') return course(el, arg);
  if (sub === 'letters') return letters(el);
  if (sub === 'hifz') return arg ? hifzSurah(el, +arg) : hifzPath(el);
  if (sub === 'read') return readPath(el);
  if (sub === 'tasmee') return (await import('./v-tasmee.js')).render(el, ctx);
  return hub(el);
}

// ---------------- hub ----------------
async function hub(el) {
  const draw = async () => {
    const p = family.active().progress || {};
    const hifzDone = HIFZ_PATH.filter(s => p.hifz && p.hifz[s] && p.hifz[s].status === 'done').length;
    const readDone = Object.keys(p.read || {}).length;
    const custom = await customLessons();
    if (!el.isConnected) return;
    const L = settings.lang;
    const all = [...COURSES, ...custom.map(c => ({ id: 'x-' + c.id, icon: 'sparkle', color: '#3a6ea5', title: c.title, desc: (c.cards && c.cards[0] || '').slice(0, 70), level: c.level || 'all', custom: true }))];
    el.innerHTML = `<header class="topbar big"><h1>${esc(t('learn'))}</h1><div class="topbar-actions"><a class="icon-btn" href="#/family" aria-label="${esc(t('parentsPanel'))}">${icon('hands')}</a></div></header>
      ${profileBar()}
      <a class="card level-card mini" href="#/achievements">${(() => { const lv = levelOf(p.stars || 0); return `<div class="lv-badge"><small>${esc(t('level'))}</small><b>${num(lv.level)}</b></div><div class="grow"><b>${esc(t('achievements'))}</b><small class="muted block">🏅 ${num(Object.keys(p.badges || {}).length)} / ${num(BADGES.length)}</small><div class="progress"><i style="width:${lv.pct}%"></i></div></div>${icon('chev', 'flip-rtl end')}`; })()}</a>
      <h3 class="section-title">${icon('book')} ${esc(t('quranJourney'))}</h3>
      <div class="journey-grid">
        <a class="journey-card hifz" href="#/learn/hifz"><span class="jc-ic">🧠</span><b>${esc(t('memorizeQuran'))}</b><small>${esc(t('memorizeDesc'))}</small>
          <span class="jc-prog"><i style="width:${Math.round(hifzDone / HIFZ_PATH.length * 100)}%"></i></span><small>${num(hifzDone)} / ${num(HIFZ_PATH.length)} ${esc(t('surahsWord'))}</small></a>
        <a class="journey-card read" href="#/learn/read"><span class="jc-ic">📖</span><b>${esc(t('finishQuran'))}</b><small>${esc(t('finishDesc'))}</small>
          <span class="jc-prog"><i style="width:${Math.round(readDone / READ_LESSONS.length * 100)}%"></i></span><small>${num(readDone)} / ${num(READ_LESSONS.length)} ${esc(t('lessonsWord'))}</small></a>
      </div>
      <h3 class="section-title">${icon('star')} ${esc(t('lessons'))}</h3>
      <div class="chips" id="lv-filter">${['all', 'kids', 'adults'].map(v => `<button class="chip ${v === 'all' ? 'on' : ''}" data-lv="${v}">${esc(t('level_' + v))}</button>`).join('')}</div>
      <div class="course-grid" id="lv-grid">${all.map(c => {
        const r = (p.lessons || {})[c.id];
        return `<a class="course-card" data-level="${c.level}" href="${c.kind === 'letters' ? '#/learn/letters' : '#/learn/c/' + esc(c.id)}" style="--cc:${c.color}">
          <span class="cc-ic">${icon(c.icon)}</span><b>${esc(tr(c.title))}</b><small>${esc(tr(c.desc))}</small>
          <span class="cc-stars">${[1, 2, 3].map(i => `<i class="${r && r.stars >= i ? 'on' : ''}">★</i>`).join('')}</span></a>`;
      }).join('')}</div>`;
    bindProfileBar(el);
    el.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => {
      el.querySelectorAll('[data-lv]').forEach(x => x.classList.toggle('on', x === b));
      el.querySelectorAll('.course-card').forEach(c => { c.hidden = b.dataset.lv !== 'all' && c.dataset.level !== b.dataset.lv && c.dataset.level !== 'all'; });
    });
  };
  await draw();
  const onCh = () => { if (el.isConnected) draw(); };
  family.addEventListener('change', onCh);
  return () => family.removeEventListener('change', onCh);
}

// ---------------- course: cards then quiz ----------------
async function course(el, id) {
  let c = COURSES.find(x => x.id === id);
  if (!c && id && id.startsWith('x-')) {
    const list = await customLessons();
    const x = list.find(l => 'x-' + l.id === id);
    if (x) c = { id, title: x.title, cards: (x.cards || []).map((txt, i) => ({ big: arNum(i + 1), t: txt })), quiz: (x.quiz || []).map(q => ({ q: q.q, a: q.a })), color: '#3a6ea5' };
  }
  if (!c) { el.innerHTML = `${header(t('learn'), '#/learn')}<div class="empty">${esc(t('notFound'))}</div>`; return; }
  let i = 0;
  const cards = c.cards || [];
  const drawCard = () => {
    const cd = cards[i];
    el.innerHTML = `${header(tr(c.title), '#/learn')}
      <div class="lesson-progress"><i style="width:${(i + 1) / (cards.length + 1) * 100}%"></i></div>
      <section class="lesson-card" style="--cc:${c.color}">
        <div class="lc-big ${/^[\u0600-\u06FF\s]+$/.test(cd.big) ? 'arabic' : ''}">${esc(cd.big)}</div>
        <p class="lc-text" dir="auto">${esc(tr(cd.t))}</p>
        ${settings.lang !== 'ar' && typeof cd.t === 'object' && cd.t.ar ? `<p class="arabic lc-ar">${esc(cd.t.ar)}</p>` : ''}
      </section>
      <div class="row gap pad-x"><button class="btn ghost grow" id="lc-prev" ${i === 0 ? 'disabled' : ''}>${esc(t('previous'))}</button>
      <button class="btn primary grow" id="lc-next">${esc(i === cards.length - 1 ? (c.quiz && c.quiz.length ? t('startQuiz') : t('finish')) : t('next'))}</button></div>
      <p class="tiny muted center">${num(i + 1)} / ${num(cards.length)}</p>`;
    el.querySelector('#lc-prev').onclick = () => { if (i > 0) { i--; drawCard(); } };
    el.querySelector('#lc-next').onclick = () => {
      if (i < cards.length - 1) { i++; drawCard(); }
      else if (c.quiz && c.quiz.length) runQuiz(el, tr(c.title), c.quiz.map(q => ({ q: tr(q.q), options: q.a.map(tr) })), score => finish(score));
      else finish(1);
    };
  };
  const finish = async pct => {
    const stars = starsFor(pct);
    if (stars > 0) await family.completeLesson(c.id, Math.round(pct * 100), stars);
    celebrate(el, tr(c.title), pct, stars, () => { i = 0; drawCard(); });
  };
  if (cards.length) drawCard(); else finish(1);
}

/** Generic multiple-choice quiz. questions: [{q, options:[correct, ...wrong], big?, html?}] */
export function runQuiz(el, title, questions, onDone, backHash = '#/learn') {
  const qs = shuffle(questions).slice(0, 10).map(q => ({ ...q, opts: shuffle(q.options.map((text, k) => ({ text, ok: k === 0 }))) }));
  let n = 0, correct = 0;
  const draw = () => {
    const q = qs[n];
    el.innerHTML = `${header(title, backHash)}
      <div class="lesson-progress"><i style="width:${n / qs.length * 100}%"></i></div>
      <section class="quiz-card">
        <small class="muted">${esc(t('questionN', { a: num(n + 1), b: num(qs.length) }))}</small>
        ${q.big ? `<div class="quiz-big arabic">${esc(q.big)}</div>` : ''}
        ${q.html ? `<div class="quiz-html">${q.html}</div>` : ''}
        <h3 dir="auto">${esc(q.q)}</h3>
        <div class="quiz-opts">${q.opts.map((o, k) => `<button class="quiz-opt ${/[\u0600-\u06FF]/.test(o.text) && o.text.length > 40 ? 'quran-text sm' : ''}" data-k="${k}" dir="auto">${esc(o.text)}</button>`).join('')}</div>
      </section>`;
    el.querySelectorAll('.quiz-opt').forEach(b => b.onclick = () => {
      const o = q.opts[+b.dataset.k];
      el.querySelectorAll('.quiz-opt').forEach((x, k) => { x.disabled = true; if (q.opts[k].ok) x.classList.add('right'); });
      if (o.ok) { correct++; b.classList.add('right'); vibrate(20); } else { b.classList.add('wrong'); vibrate([60, 40, 60]); }
      setTimeout(() => { n++; if (n < qs.length) draw(); else onDone(correct / qs.length); }, o.ok ? 700 : 1400);
    });
  };
  draw();
}

function celebrate(el, title, pct, stars, retry) {
  if (stars) chime(1);
  el.innerHTML = `${header(title, '#/learn')}
    <section class="celebrate"><div class="cel-emoji">${stars === 3 ? '🏆' : stars ? '🎉' : '💪'}</div>
      <h2>${esc(stars ? t('wellDone') : t('tryAgainMsg'))}</h2>
      <div class="cel-stars">${[1, 2, 3].map(i => `<i class="${stars >= i ? 'on' : ''}">★</i>`).join('')}</div>
      <p class="muted">${esc(t('scoreN', { n: num(Math.round(pct * 100)) }))}</p>
      <div class="row gap"><button class="btn ghost grow" id="cel-retry">${icon('refresh')} ${esc(t('retry'))}</button><a class="btn primary grow" href="#/learn">${esc(t('continue'))}</a></div>
    </section>`;
  el.querySelector('#cel-retry').onclick = retry;
}

// ---------------- Arabic letters ----------------
function speak(text) {
  try {
    if (!('speechSynthesis' in window)) throw 0;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = 0.8;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ar')); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { toast(t('noVoice')); }
}
function letters(el) {
  const L = settings.lang;
  el.innerHTML = `${header(t('arabicLetters'), '#/learn', `<button class="btn sm primary" id="lt-quiz">${esc(t('startQuiz'))}</button>`)}
    <p class="tiny muted pad-x">${esc(t('lettersHint'))}</p>
    <div class="letters-grid" dir="rtl">${LETTERS.map((l, i) => `<button class="letter" data-i="${i}"><b>${l[0]}</b><small>${esc(L === 'ar' ? l[1] : l[2])}</small></button>`).join('')}</div>`;
  el.querySelectorAll('.letter').forEach(b => b.onclick = () => {
    const l = LETTERS[+b.dataset.i];
    speak(l[1]);
    const forms = ['ا', 'د', 'ذ', 'ر', 'ز', 'و'].includes(l[0]) ? [l[0], l[0], 'ـ' + l[0], 'ـ' + l[0]] : [l[0], l[0] + 'ـ', 'ـ' + l[0] + 'ـ', 'ـ' + l[0]];
    const s = sheet(`<div class="center"><div class="letter-big arabic">${l[0]}</div><h3>${esc(l[1])} · ${esc(l[2])}</h3>
      <div class="forms" dir="rtl">${forms.map((f, k) => `<div><b class="arabic">${f}</b><small>${esc(t(['formAlone', 'formStart', 'formMiddle', 'formEnd'][k]))}</small></div>`).join('')}</div>
      <div class="forms" dir="rtl">${['َ', 'ِ', 'ُ'].map(h => `<div><b class="arabic">${l[0] === 'ا' ? 'أ' + h : l[0] + h}</b></div>`).join('')}</div>
      <button class="btn primary block" id="lt-say">${icon('volume')} ${esc(t('listen'))}</button></div>`);
    s.el.querySelector('#lt-say').onclick = () => speak(l[1]);
  });
  el.querySelector('#lt-quiz').onclick = () => {
    const qs = shuffle(LETTERS).slice(0, 10).map(l => {
      const wrong = shuffle(LETTERS.filter(x => x !== l)).slice(0, 3);
      return { big: l[0], q: t('whichLetter'), options: [l, ...wrong].map(x => L === 'ar' ? x[1] : `${x[2]} (${x[1]})`) };
    });
    runQuiz(el, t('arabicLetters'), qs, async pct => {
      const stars = starsFor(pct);
      if (stars) await family.completeLesson('letters', Math.round(pct * 100), stars);
      celebrate(el, t('arabicLetters'), pct, stars, () => letters(el));
    }, '#/learn/letters');
  };
}

// ---------------- Memorisation path ----------------
function hifzPath(el) {
  const draw = () => {
    const p = family.active().progress || {};
    const hz = p.hifz || {};
    el.innerHTML = `${header(t('memorizeQuran'), '#/learn')}${profileBar()}
      <p class="tiny muted pad-x">${esc(t('hifzIntro'))}</p>
      <div class="path">${HIFZ_PATH.map((s, i) => {
        const st = hz[s] && hz[s].status;
        return `<a class="path-node ${st || ''} ${i % 2 ? 'alt' : ''}" href="#/learn/hifz/${s}">
          <span class="pn-dot">${st === 'done' ? '✓' : num(i + 1)}</span>
          <span class="pn-txt"><b>${esc(sName(s))}</b><small class="muted">${num(SURAHS[s - 1][3])} ${esc(t('ayahs'))}${st === 'learning' ? ' · ' + esc(t('learning')) : ''}</small></span></a>`;
      }).join('')}</div>`;
    bindProfileBar(el);
  };
  draw();
  const onCh = () => { if (el.isConnected) draw(); };
  family.addEventListener('change', onCh);
  return () => family.removeEventListener('change', onCh);
}

async function hifzSurah(el, s) {
  if (!SURAHS[s - 1]) { location.hash = '#/learn/hifz'; return; }
  const p = family.active().progress || {};
  const st = p.hifz && p.hifz[s] && p.hifz[s].status;
  el.innerHTML = `${header(sName(s), '#/learn/hifz')}
    <section class="card center"><div class="sb-name hz-name">${esc(SURAHS[s - 1][0])}</div><small class="muted">${num(SURAHS[s - 1][3])} ${esc(t('ayahs'))}</small>
      <div class="hz-steps">
        <button class="hz-step" id="hz-listen"><span>1</span><b>${esc(t('stepListen'))}</b><small>${esc(t('stepListenDesc'))}</small></button>
        <a class="hz-step" href="#/read/${s}"><span>2</span><b>${esc(t('stepRead'))}</b><small>${esc(t('stepReadDesc'))}</small></a>
        <button class="hz-step" id="hz-repeat"><span>3</span><b>${esc(t('stepRepeat'))}</b><small>${esc(t('stepRepeatDesc'))}</small></button>
        <button class="hz-step" id="hz-test"><span>4</span><b>${esc(t('stepTest'))}</b><small>${esc(t('stepTestDesc'))}</small></button>
        <a class="hz-step wide tasmee-step" href="#/learn/tasmee/${s}"><span>5</span><b>🎙️ ${esc(t('tasmee'))}</b><small>${esc(t('tasmeeDesc'))}</small>${p.tasmee && p.tasmee[s] ? `<em>${esc(t('bestScore'))}: ${num(p.tasmee[s].best)}%</em>` : ''}</a>
      </div>
      <button class="btn ${st === 'done' ? 'ghost' : 'primary'} block" id="hz-done">${icon('check')} ${esc(st === 'done' ? t('memorizedUndo') : t('markMemorized'))}</button>
    </section>`;
  if (!st) family.setHifz(s, 'learning');
  el.querySelector('#hz-listen').onclick = () => { settings.repeatMode = 'none'; player.playAyahs(s, 1, settings.ayahReciter, SURAHS[s - 1][3]); toast(t('listening')); };
  el.querySelector('#hz-repeat').onclick = () => { settings.repeatMode = 'all'; player.playAyahs(s, 1, settings.ayahReciter, SURAHS[s - 1][3]); toast(t('repeatingSurah')); };
  el.querySelector('#hz-done').onclick = async () => { await family.setHifz(s, st === 'done' ? 'learning' : 'done'); if (st !== 'done') { chime(1); toast(t('mashaAllah')); } hifzSurah(el, s); };
  el.querySelector('#hz-test').onclick = async () => {
    let ayahs;
    try { ayahs = await getSurah(s); } catch (e) { toast(t('surahOffline')); return; }
    const pool = [];
    const others = await Promise.all(HIFZ_PATH.filter(x => x !== s).slice(0, 12).map(o => getSurah(o).catch(() => [])));
    others.forEach(a => pool.push(...a.slice(0, 3).map(x => x.text)));
    const qs = [];
    for (let i = 0; i < ayahs.length - 1; i++) {
      const wrong = shuffle([...ayahs.filter((_, k) => k !== i + 1 && k !== i).map(x => x.text), ...pool]).slice(0, 2);
      if (wrong.length < 2) continue;
      qs.push({ q: t('whatComesNext'), html: `<p class="quran-text sm">${esc(ayahs[i].text)} <span class="anum">${arNum(i + 1)}</span></p>`, options: [ayahs[i + 1].text, ...wrong] });
    }
    if (!qs.length) { qs.push({ q: t('whichSurahIsThis'), html: `<p class="quran-text sm">${esc(ayahs[0].text)}</p>`, options: [sName(s), ...shuffle(HIFZ_PATH.filter(x => x !== s)).slice(0, 2).map(sName)] }); }
    runQuiz(el, sName(s), qs, async pct => {
      const stars = starsFor(pct);
      if (pct >= 0.8) await family.setHifz(s, 'done');
      await family.completeLesson('hifz-' + s, Math.round(pct * 100), stars);
      celebrate(el, sName(s), pct, stars, () => hifzSurah(el, s));
    }, '#/learn/hifz/' + s);
  };
  return () => { if (settings.repeatMode === 'all') settings.repeatMode = 'none'; };
}

// ---------------- Reading plan (finish the Quran) ----------------
function readPath(el) {
  const draw = () => {
    const p = family.active().progress || {};
    const rd = p.read || {};
    const next = READ_LESSONS.findIndex((_, i) => !rd[i]);
    el.innerHTML = `${header(t('finishQuran'), '#/learn')}${profileBar()}
      ${next >= 0 ? `<section class="card next-lesson"><small class="muted">${esc(t('nextLesson'))}</small><b>${esc(t('juz'))} ${num(READ_LESSONS[next].juz)} · ${esc(t('partN', { n: num(READ_LESSONS[next].part) }))}</b><small>${esc(t('pagesRange', { a: num(READ_LESSONS[next].from), b: num(READ_LESSONS[next].to) }))}</small>
        <div class="row gap mt"><a class="btn primary grow" href="#/page/${READ_LESSONS[next].from}">${icon('book')} ${esc(t('startReading'))}</a><button class="btn ghost grow" data-done="${next}">${icon('check')} ${esc(t('markDone'))}</button></div></section>`
        : `<section class="card center pad-lg"><h2>🎉 ${esc(t('khatmaComplete'))}</h2><p class="arabic">اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ</p></section>`}
      <div class="juz-list">${Array.from({ length: 30 }, (_, j) => {
        const ls = READ_LESSONS.map((l, i) => ({ ...l, i })).filter(l => l.juz === j + 1);
        const done = ls.filter(l => rd[l.i]).length;
        return `<div class="juz-row ${done === 4 ? 'done' : ''}"><span class="num-badge">${num(j + 1)}</span><span class="juz-parts">${ls.map(l => `<button class="part ${rd[l.i] ? 'on' : ''} ${l.i === next ? 'cur' : ''}" data-l="${l.i}" title="${l.from}-${l.to}">${rd[l.i] ? '✓' : num(l.part)}</button>`).join('')}</span></div>`;
      }).join('')}</div>`;
    bindProfileBar(el);
    el.querySelectorAll('[data-done]').forEach(b => b.onclick = async () => { const i = +b.dataset.done; await family.markRead(i, READ_LESSONS[i].to - READ_LESSONS[i].from + 1, true); chime(1); toast(t('lessonDone')); });
    el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
      const i = +b.dataset.l, l = READ_LESSONS[i], isDone = !!rd[i];
      const s = sheet(`<h3 class="sheet-title">${esc(t('juz'))} ${num(l.juz)} · ${esc(t('partN', { n: num(l.part) }))}</h3><p class="muted">${esc(t('pagesRange', { a: num(l.from), b: num(l.to) }))}</p>
        <a class="btn primary block" href="#/page/${l.from}">${icon('book')} ${esc(t('startReading'))}</a>
        <button class="btn ghost block" id="rl-t">${icon('check')} ${esc(isDone ? t('markNotDone') : t('markDone'))}</button>`);
      s.el.querySelector('a').onclick = () => s.close();
      s.el.querySelector('#rl-t').onclick = async () => { await family.markRead(i, l.to - l.from + 1, !isDone); s.close(); };
    });
  };
  draw();
  const onCh = () => { if (el.isConnected) draw(); };
  family.addEventListener('change', onCh);
  return () => family.removeEventListener('change', onCh);
}
