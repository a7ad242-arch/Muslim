// Tasmee' (تسميع): recite a surah from memory — the phone listens and checks every word
import { settings, esc, icon, num, toast, arNum, normalizeArabic, vibrate } from './util.js';
import { t } from './i18n.js';
import { SURAHS } from './surahs.js';
import { getSurah } from './quran.js';
import { family } from './family.js';
import { header } from './v-settings.js';
import { chime } from './adhan.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const sName = s => settings.lang === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1];

// Compare words by their consonant "skeleton" so Uthmani spelling (ٱلصَّلَوٰةَ) matches everyday spelling (الصلاة)
const skeleton = w => normalizeArabic(w).replace(/[^\u0621-\u064A]/g, '').replace(/[اوىيءؤئأإآ]/g, '').replace(/ه$/, '');
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function wordsMatch(expected, heard) {
  const a = skeleton(expected), b = skeleton(heard);
  if (!a || !b) return normalizeArabic(expected) === normalizeArabic(heard);
  if (a === b) return true;
  // "و" / "ف" / "ب" prefixes are often joined or split differently
  if (a.replace(/^[وفب]/, '') === b.replace(/^[وفب]/, '')) return true;
  return lev(a, b) <= (a.length >= 5 ? 1 : 0);
}

export async function render(el, ctx) {
  const s = Math.max(1, Math.min(114, parseInt(ctx.params[1], 10) || 112));
  let ayahs;
  try { ayahs = await getSurah(s); }
  catch (e) { el.innerHTML = `${header(t('tasmee'), '#/learn/hifz/' + s)}<div class="empty">${icon('wifi-off')}<p>${esc(t('surahOffline'))}</p></div>`; return; }
  if (!el.isConnected) return;

  // flatten into words (skip waqf marks and symbols)
  const words = [];
  ayahs.forEach(a => a.text.split(/\s+/).forEach(w => { if (/[\u0621-\u064A]/.test(normalizeArabic(w))) words.push({ w, a: a.n, st: 'hidden' }); }));
  let ptr = 0, hints = 0, extra = 0, hideText = true, active = false, rec = null, lastFinal = '', finished = false;

  el.innerHTML = `${header(t('tasmee') + ' — ' + sName(s), '#/learn/hifz/' + s, `<button class="icon-btn" id="tm-eye" aria-label="${esc(t('showText'))}">${icon('eye')}</button>`)}
    <section class="card tasmee-top">
      <div class="tm-stats"><span>✅ <b id="tm-ok">0</b></span><span>❌ <b id="tm-miss">0</b></span><span>💡 <b id="tm-hint">0</b></span><span class="muted"><b id="tm-pos">0</b>/${num(words.length)}</span></div>
      <div class="progress"><i id="tm-bar"></i></div>
      <p class="tm-status" id="tm-status">${esc(SR ? t('tasmeeReady') : t('tasmeeNoMic'))}</p>
      <p class="tm-heard" id="tm-heard" dir="rtl"></p>
    </section>
    <div class="tm-text quran-text" id="tm-text" dir="rtl"></div>
    <div class="tm-dock">
      ${SR ? '' : `<div class="tm-self"><button class="btn primary grow" id="tm-said">✓ ${esc(t('iSaidIt'))}</button><button class="btn danger grow" id="tm-wrong">✗ ${esc(t('iMissed'))}</button></div>`}
      <div class="tm-controls">
        <button class="btn ghost" id="tm-hintbtn">💡 ${esc(t('hint'))}</button>
        ${SR ? `<button class="mic-btn" id="tm-mic" aria-label="mic">${micSvg()}</button>` : ''}
        <button class="btn ghost" id="tm-finish">${esc(t('finish'))}</button>
      </div>
    </div>
    <p class="tiny muted center pad-x">${esc(SR ? t('tasmeeTip') : t('tasmeeSelfTip'))}</p>`;
  const $ = q => el.querySelector(q);
  const textBox = $('#tm-text');

  const draw = () => {
    let html = '', curA = 0;
    words.forEach((x, i) => {
      if (x.a !== curA && curA) html += `<span class="anum">${arNum(curA)}</span> `;
      curA = x.a;
      const show = !hideText || x.st !== 'hidden';
      html += `<span class="tw ${x.st} ${i === ptr && !finished ? 'cur' : ''}">${show ? esc(x.w) : '<i>' + '•'.repeat(Math.min(6, Math.max(2, skeleton(x.w).length))) + '</i>'}</span> `;
    });
    if (curA) html += `<span class="anum">${arNum(curA)}</span>`;
    textBox.innerHTML = html;
    const ok = words.filter(x => x.st === 'ok').length, miss = words.filter(x => x.st === 'miss').length;
    $('#tm-ok').textContent = num(ok); $('#tm-miss').textContent = num(miss); $('#tm-hint').textContent = num(hints); $('#tm-pos').textContent = num(ptr);
    $('#tm-bar').style.width = (ptr / words.length * 100) + '%';
    const cur = textBox.querySelector('.tw.cur'); if (cur) cur.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (ptr >= words.length && !finished) finish();
  };

  const consume = heard => {
    for (const h of heard.split(/\s+/).filter(Boolean)) {
      if (ptr >= words.length) break;
      let k = -1;
      for (let j = 0; j <= 3 && ptr + j < words.length; j++) if (wordsMatch(words[ptr + j].w, h)) { k = j; break; }
      if (k < 0) { extra++; continue; }
      for (let j = 0; j < k; j++) { words[ptr + j].st = 'miss'; }
      if (k > 0) vibrate([40, 40, 40]);
      words[ptr + k].st = 'ok';
      ptr += k + 1;
    }
    draw();
  };

  const status = (msg, cls = '') => { const st = $('#tm-status'); st.textContent = msg; st.className = 'tm-status ' + cls; };
  const setMic = on => { const m = $('#tm-mic'); if (m) m.classList.toggle('on', on); };

  const start = () => {
    if (!SR) return;
    if (!navigator.onLine) toast(t('tasmeeOnline'), 4000);
    rec = new SR();
    rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i], tx = r[0].transcript.trim();
        if (r.isFinal) {
          // some Android phones repeat earlier text in each final result
          const fresh = lastFinal && tx.startsWith(lastFinal) ? tx.slice(lastFinal.length) : tx;
          lastFinal = tx;
          consume(fresh);
        } else interim += tx + ' ';
      }
      $('#tm-heard').textContent = interim;
    };
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { active = false; setMic(false); status(t('micDenied'), 'warn'); }
      else if (e.error === 'network') { active = false; setMic(false); status(t('tasmeeOnline'), 'warn'); }
    };
    rec.onend = () => { lastFinal = ''; if (active && !finished) { try { rec.start(); } catch (er) { } } else setMic(false); };
    try { rec.start(); active = true; setMic(true); status(t('listeningRecite'), 'good'); } catch (e) { status(t('tasmeeNoMic'), 'warn'); }
  };
  const stop = () => { active = false; setMic(false); try { rec && rec.stop(); } catch (e) { } status(t('paused')); };

  if ($('#tm-mic')) $('#tm-mic').onclick = () => {
    if (!SR) { toast(t('tasmeeNoMic'), 4000); return; }
    active ? stop() : start();
  };
  $('#tm-eye').onclick = () => { hideText = !hideText; draw(); };
  $('#tm-hintbtn').onclick = () => { if (ptr < words.length) { words[ptr].st = 'hint'; ptr++; hints++; draw(); } };
  const said = $('#tm-said'), wrong = $('#tm-wrong');
  // self-check mode (no microphone recognition): reveal word by word
  if (said) said.onclick = () => { if (ptr < words.length) { words[ptr].st = 'ok'; ptr++; draw(); } };
  if (wrong) wrong.onclick = () => { if (ptr < words.length) { words[ptr].st = 'miss'; ptr++; draw(); } };
  $('#tm-finish').onclick = () => finish();

  async function finish() {
    if (finished) return;
    finished = true; stop();
    for (let i = ptr; i < words.length; i++) if (words[i].st === 'hidden') words[i].st = 'miss';
    const ok = words.filter(x => x.st === 'ok').length;
    const score = Math.round(ok / words.length * 100);
    await family.recordTasmee(s, score);
    if (score >= 85) await family.setHifz(s, 'done');
    if (score >= 50) chime(1);
    const missed = words.filter(x => x.st === 'miss' || x.st === 'hint');
    el.innerHTML = `${header(t('tasmee') + ' — ' + sName(s), '#/learn/hifz/' + s)}
      <section class="celebrate"><div class="cel-emoji">${score >= 95 ? '🏆' : score >= 80 ? '🎉' : score >= 50 ? '👍' : '💪'}</div>
        <h2>${esc(score >= 80 ? t('wellDone') : t('tryAgainMsg'))}</h2>
        <div class="tm-score">${num(score)}%</div>
        <p class="muted">${esc(t('tasmeeResult', { ok: num(ok), all: num(words.length), h: num(hints) }))}</p>
        ${score >= 85 ? `<p class="badge ok">${icon('check')} ${esc(t('markedMemorized'))}</p>` : ''}
        ${missed.length ? `<div class="tm-missed"><b>${esc(t('reviewThese'))}</b>${[...new Set(missed.map(x => x.a))].map(a => `<p class="quran-text sm">${esc(ayahs[a - 1].text)} <span class="anum">${arNum(a)}</span></p>`).join('')}</div>` : ''}
        <div class="row gap"><button class="btn ghost grow" id="tm-again">${icon('refresh')} ${esc(t('retry'))}</button><a class="btn primary grow" href="#/learn/hifz">${esc(t('continue'))}</a></div>
      </section>`;
    el.querySelector('#tm-again').onclick = () => render(el, ctx);
  }

  draw();
  return () => { finished = true; active = false; try { rec && rec.abort(); } catch (e) { } };
}

function micSvg() {
  return `<svg viewBox="0 0 24 24" class="ic"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>`;
}
