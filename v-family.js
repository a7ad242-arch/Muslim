// Parents panel: children profiles, progress reports, prayer log, PIN lock + profile switcher
import { settings, esc, icon, num, toast, sheet, confirmSheet, copyText, shareText } from './util.js';
import { t } from './i18n.js';
import { account } from './auth.js';
import { family, AVATARS, todayStr, setPin, hasPin, checkPin } from './family.js';
import { header } from './v-settings.js';
import { COURSES, HIFZ_PATH, READ_LESSONS } from './lessons-data.js';
import { SURAHS } from './surahs.js';
import { ADHAN_PRAYERS } from './prayer.js';
import { levelOf, reachedOf } from './achievements.js';
import { emailAvailable, sendEmail } from './email.js';
import { monitor, liveAvailable, createPairCode, unlinkKid, sharing, unlinkThisPhone } from './childlink.js';

export function askPin() {
  return new Promise(res => {
    if (!hasPin()) return res(true);
    const s = sheet(`<div class="center"><div class="alert-icon">${icon('settings')}</div><h3>${esc(t('enterPin'))}</h3>
      <input type="password" inputmode="numeric" maxlength="6" id="pin-in" class="big-input pin-input" autocomplete="off">
      <p class="auth-err" hidden>${esc(t('wrongPin'))}</p><button class="btn primary block" id="pin-ok">${esc(t('ok'))}</button></div>`, { onClose: () => res(false) });
    const inp = s.el.querySelector('#pin-in'); setTimeout(() => inp.focus(), 300);
    const go = async () => { if (await checkPin(inp.value)) { res(true); s.close(); } else { s.el.querySelector('.auth-err').hidden = false; inp.value = ''; } };
    s.el.querySelector('#pin-ok').onclick = go;
    inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}

export function openProfileSwitcher() {
  if (account.isChildDevice) { toast(t('childPhoneOf', { n: account.childLink.kidName })); return; }
  const act = family.active();
  const me = { id: 'self', name: account.user ? account.user.name : t('me'), avatar: '🙂' };
  const s = sheet(`<h3 class="sheet-title">${esc(t('whoIsLearning'))}</h3>
    <div class="profiles">${[me, ...family.kids].map(p => `<button class="profile ${act.id === p.id ? 'on' : ''}" data-id="${esc(p.id)}"><span class="pf-av">${esc(p.avatar || '🙂')}</span><b>${esc(p.name)}</b>${p.id === 'self' ? `<small class="muted">${esc(t('parent'))}</small>` : ''}</button>`).join('')}
    <a class="profile add" href="#/family?add=1"><span class="pf-av">${icon('plus')}</span><b>${esc(t('addChild'))}</b></a></div>`);
  s.el.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
    const id = b.dataset.id;
    if (act.isKid && id !== act.id && !(await askPin())) return;
    family.switchTo(id); s.close(); toast(t('nowLearning', { n: b.querySelector('b').textContent }));
  });
  s.el.querySelector('.profile.add').onclick = () => s.close();
}

function kidForm(k = {}) {
  return `<label class="set-col"><span>${esc(t('childName'))}</span><input id="kf-name" maxlength="30" value="${esc(k.name || '')}"></label>
    <div class="set-col"><span>${esc(t('avatar'))}</span><div class="avatar-pick">${AVATARS.map(a => `<button type="button" class="${(k.avatar || AVATARS[0]) === a ? 'on' : ''}" data-av="${a}">${a}</button>`).join('')}</div></div>
    <div class="grid2"><label class="set-col"><span>${esc(t('age'))}</span><input id="kf-age" type="number" min="2" max="99" value="${esc(k.age || '')}"></label>
    <label class="set-col"><span>${esc(t('dailyGoal'))}</span><select id="kf-goal">${[1, 2, 3, 5, 10, 20].map(g => `<option value="${g}" ${(k.goal || 2) == g ? 'selected' : ''}>${num(g)} ${esc(t('pagesWord'))}</option>`).join('')}</select></label></div>`;
}
function quickKidForm() {
  return `<label class="set-col"><span>${esc(t('childName'))}</span><input id="kf-name" maxlength="30" autocomplete="off" placeholder="${esc(t('childNameHint'))}"></label>
    <div class="set-col"><span>${esc(t('avatar'))}</span><div class="avatar-pick">${AVATARS.map((a, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-av="${a}">${a}</button>`).join('')}</div></div>
    <details class="more-opts"><summary>${esc(t('moreOptions'))}</summary>
    <div class="grid2"><label class="set-col"><span>${esc(t('age'))}</span><input id="kf-age" type="number" inputmode="numeric" min="2" max="99"></label>
    <label class="set-col"><span>${esc(t('dailyGoal'))}</span><select id="kf-goal">${[1, 2, 3, 5, 10, 20].map(g => `<option value="${g}" ${g === 2 ? 'selected' : ''}>${num(g)} ${esc(t('pagesWord'))}</option>`).join('')}</select></label></div></details>`;
}
/** Two-tap "add a child": name + avatar, then a success sheet with next steps. Works with or without an account. */
export function quickAddKid(onDone) {
  const s = sheet(`<h3 class="sheet-title">${esc(t('addChild'))}</h3><p class="muted tiny">${esc(t('addChildEasy'))}</p>${quickKidForm()}<button class="btn primary block" id="kf-save">${icon('plus')} ${esc(t('addChild'))}</button>`);
  bindAvatar(s.el);
  const inp = s.el.querySelector('#kf-name'); setTimeout(() => inp && inp.focus(), 300);
  let busy = false;
  const save = async () => {
    if (busy) return;
    const d = readKidForm(s.el); if (!d.name) { toast(t('nameRequired')); inp.focus(); return; }
    busy = true;
    const k = await family.addKid(d); s.close();
    const canLink = account.user && account.mode === 'firebase';
    const done = sheet(`<div class="center"><div class="cel-emoji">${esc(d.avatar)}</div><h2>${esc(t('childAdded', { n: d.name }))}</h2><p class="muted">${esc(t('childAddedNext'))}</p></div>
      <button class="btn primary block" id="kd-learn">📚 ${esc(t('startLearningAs', { n: d.name }))}</button>
      ${canLink ? `<button class="btn ghost block" id="kd-link">📱 ${esc(t('linkPhoneOptional'))}</button>` : ''}
      <button class="btn ghost block" data-close>${esc(t('done'))}</button>`);
    done.el.querySelector('#kd-learn').onclick = () => { family.switchTo(k.id); done.close(); location.hash = '#/learn'; };
    const lk = done.el.querySelector('#kd-link');
    if (lk) lk.onclick = async () => { done.close(); const m = await import('./childlink.js'); pairSheet(k, m); };
    onDone && onDone(k);
  };
  s.el.querySelector('#kf-save').onclick = save;
  inp.onkeydown = e => { if (e.key === 'Enter') save(); };
}
/** Show a one-time pairing code with clear steps, copy/share and a live countdown */
async function pairSheet(k) {
  let code;
  try { code = await createPairCode(k); }
  catch (e) { toast(t(e.code === 'needLive' ? 'needsLiveForLocation' : 'err_unknown')); return; }
  const until = Date.now() + 15 * 60000;
  const sh = sheet(`<div class="center"><h3>${esc(t('linkPhoneTitle', { n: k.name }))}</h3></div>
    <ol class="steps-list"><li>${esc(t('pairStep1'))}</li><li>${esc(t('pairStep2'))}</li><li>${esc(t('pairStep3'))}</li></ol>
    <div class="pair-code" dir="ltr">${esc(code.slice(0, 3))} ${esc(code.slice(3))}</div>
    <p class="tiny muted center" id="pc-left"></p>
    <div class="row gap"><button class="btn ghost grow" id="pc-copy">${icon('copy')} ${esc(t('copy'))}</button><button class="btn ghost grow" id="pc-share">${icon('share')} ${esc(t('share'))}</button></div>
    ${emailAvailable() ? `<button class="btn ghost block" id="pc-email">✉️ ${esc(t('emailMeCode'))}</button>` : ''}
    <p class="tiny">${esc(t('linkPhoneConsent'))}</p><button class="btn primary block" data-close>${esc(t('done'))}</button>`);
  const em = sh.el.querySelector('#pc-email');
  if (em) em.onclick = async () => { em.disabled = true; try { await sendEmail('pairCode', { code, kidName: k.name }); toast(t('codeEmailed', { e: account.user.email }), 5000); } catch (e) { toast(t(e.code === 'notConfigured' ? 'emailNotSetUser' : e.code === 'rate' ? 'emailErrRate' : e.code === 'verifyEmail' ? 'verifyYourEmail' : 'err_unknown'), 5000); em.disabled = false; } };
  const left = sh.el.querySelector('#pc-left');
  const tick = () => { if (!left.isConnected) return clearInterval(tm); const ms = until - Date.now(); if (ms <= 0) { left.textContent = t('codeExpired'); clearInterval(tm); return; } left.textContent = t('codeExpiresIn', { m: num(Math.floor(ms / 60000)), s: num(String(Math.floor(ms / 1000) % 60).padStart(2, '0')) }); };
  const tm = setInterval(tick, 1000); tick();
  sh.el.querySelector('#pc-copy').onclick = async () => { toast(await copyText(code) ? t('copied') : code); };
  sh.el.querySelector('#pc-share').onclick = () => shareText(t('pairShareText', { c: code }), t('appName'));
}
function readKidForm(root) {
  const age = root.querySelector('#kf-age'), goal = root.querySelector('#kf-goal');
  return { name: root.querySelector('#kf-name').value.trim().slice(0, 30), avatar: (root.querySelector('.avatar-pick .on') || {}).dataset?.av || AVATARS[0], age: age ? age.value : '', goal: goal ? +goal.value || 2 : 2 };
}
function bindAvatar(root) { root.querySelectorAll('[data-av]').forEach(b => b.onclick = () => root.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b))); }

export function statsOf(p = {}) {
  const td = todayStr();
  const lessonsDone = Object.keys(p.lessons || {}).length;
  const hifzDone = Object.values(p.hifz || {}).filter(x => x.status === 'done').length;
  const readDone = Object.keys(p.read || {}).length;
  const prayToday = Object.keys((p.prayers || {})[td] || {}).filter(k => k !== 'sunrise').length;
  const streak = p.streak && (p.streak.last === td || p.streak.last === todayStr(new Date(Date.now() - 864e5))) ? p.streak.count : 0;
  return { stars: p.stars || 0, lessonsDone, hifzDone, readDone, pages: p.pages || 0, prayToday, streak, todayPages: (p.pagesByDay || {})[td] || 0, last: p.lastActive || 0 };
}

function childPhoneView(el) {
  const l = account.childLink;
  const draw = () => {
    if (!el.isConnected) return;
    const on = sharing.active;
    el.innerHTML = `${header(t('parentsPanel'), '#/more')}
      <section class="card center pad-lg"><div class="big-ic">📱</div><h2>${esc(t('childPhoneOf', { n: l.kidName }))}</h2>
        <p class="muted">${esc(t('linkedToParent', { n: l.parentName || t('parent') }))}</p>
        <div class="share-state ${on ? 'on' : ''}">${icon('pin')} ${esc(on ? t('sharingOnChild', { n: l.parentName || t('parent') }) : t('sharingOffChild'))}</div>
        <button class="btn ${on ? 'ghost' : 'primary'} block" id="cp-toggle">${esc(on ? t('pauseSharing') : t('resumeSharing'))}</button>
        <button class="btn danger block sm" id="cp-unlink">${esc(t('unlinkPhone'))}</button>
        <p class="tiny muted">${esc(t('childSharingNote'))}</p></section>`;
    el.querySelector('#cp-toggle').onclick = async () => { if (sharing.active) { settings.shareLocation = false; await sharing.stop(true); } else { settings.shareLocation = true; sharing.start(); } draw(); };
    el.querySelector('#cp-unlink').onclick = async () => { if (await confirmSheet(t('unlinkPhone'), t('unlinkConfirm'), t('unlinkPhone'), t('cancel'))) { await unlinkThisPhone(); location.hash = '#/home'; } };
  };
  draw();
  sharing.addEventListener('change', draw);
  return () => sharing.removeEventListener('change', draw);
}

export async function render(el, ctx) {
  await account.readyPromise;
  if (account.isChildDevice) return childPhoneView(el);

  if (family.isKidMode() || hasPin()) { if (!(await askPin())) { location.hash = '#/home'; return; } }
  if (!el.isConnected) return;
  const L = settings.lang;

  const draw = () => {
    const act = family.active();
    el.innerHTML = `${header(t('parentsPanel'), '#/more', `<button class="icon-btn" id="fp-pin" aria-label="PIN">${icon('settings')}</button>`)}
      ${account.user ? '' : `<a class="card hint-card" href="#/account">${icon('hands')}<span><b>${esc(t('familyGuestTitle'))}</b><small class="muted">${esc(t('familyGuestDesc'))}</small></span>${icon('chev', 'flip-rtl end')}</a>`}
      <button class="btn primary block pad-x-btn" id="fp-add-top">${icon('plus')} ${esc(t('addChild'))}</button>
      <section class="card family-hero"><div><small class="muted">${esc(t('nowLearningLabel'))}</small><b>${esc(act.avatar)} ${esc(act.name || t('me'))}</b></div><button class="btn sm ghost" id="fp-switch">${esc(t('switchProfile'))}</button></section>
      <a class="card map-cta" href="#/map">${icon('pin')}<span><b>${esc(t('familyMap'))}</b><small class="muted">${esc(t('familyMapDesc'))}</small></span>${icon('chev', 'flip-rtl end')}</a>
      <h3 class="section-title">🏆 ${esc(t('familyProgress'))}</h3>
      ${familyBoardHtml()}
      <h3 class="section-title">${icon('hands')} ${esc(t('children'))}</h3>
      <div class="kids-list">${family.kids.map(k => {
        const s = statsOf(k.progress);
        const goalPct = Math.min(100, Math.round(s.todayPages / (k.goal || 2) * 100));
        return `<button class="kid-card" data-kid="${esc(k.id)}">
          <span class="kid-av">${esc(k.avatar)}</span>
          <span class="kid-main"><b>${esc(k.name)}</b><small class="muted">${k.age ? esc(t('ageN', { n: num(k.age) })) + ' · ' : ''}${s.last ? esc(t('lastActive')) + ' ' + esc(relTime(s.last)) : esc(t('notStarted'))}</small>
            <span class="kid-stats"><i>⭐ ${num(s.stars)}</i><i>🔥 ${num(s.streak)}</i><i>🕌 ${num(s.prayToday)}/${num(5)}</i><i>📖 ${num(s.pages)}</i></span>
            <span class="goal-bar"><i style="width:${goalPct}%"></i></span><small class="muted">${esc(t('todayGoal', { a: num(s.todayPages), b: num(k.goal || 2) }))}</small>
            ${liveAvailable() ? mosqueChips(k) : ''}</span>
        </button>`;
      }).join('') || `<div class="empty">${icon('hands')}<p>${esc(t('noKids'))}</p></div>`}</div>
      <button class="btn primary block pad-x-btn" id="fp-add">${icon('plus')} ${esc(t('addChild'))}</button>
      <p class="tiny muted pad-x center">${esc(account.mode === 'firebase' ? t('familySynced') : t('familyLocal'))}</p>`;
    el.querySelector('#fp-add').onclick = addKid;
    el.querySelector('#fp-add-top').onclick = addKid;
    el.querySelector('#fp-switch').onclick = openProfileSwitcher;
    el.querySelector('#fp-pin').onclick = pinSheet;
    el.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => kidDetail(b.dataset.kid));
  };

  const addKid = () => quickAddKid();
  const pinSheet = () => {
    const s = sheet(`<h3 class="sheet-title">${esc(t('parentPin'))}</h3><p class="muted">${esc(t('pinHint'))}</p>
      <input type="password" inputmode="numeric" maxlength="6" id="np" class="big-input pin-input" placeholder="••••">
      <button class="btn primary block" id="np-save">${esc(t('save'))}</button>${hasPin() ? `<button class="btn ghost block" id="np-del">${esc(t('removePin'))}</button>` : ''}`);
    s.el.querySelector('#np-save').onclick = async () => { const v = s.el.querySelector('#np').value; if (!/^\d{4,6}$/.test(v)) { toast(t('pinInvalid')); return; } await setPin(v); s.close(); toast(t('pinSaved')); };
    const d = s.el.querySelector('#np-del'); if (d) d.onclick = async () => { await setPin(null); s.close(); toast(t('pinRemoved')); };
  };
  const kidDetail = id => {
    const k = family.kids.find(x => x.id === id); if (!k) return;
    const p = k.progress || {}; const s = statsOf(p);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
    const sh = sheet(`<div class="kid-detail-head"><span class="kid-av lg">${esc(k.avatar)}</span><div><h3>${esc(k.name)}</h3><small class="muted">${esc(t('stars'))}: ⭐ ${num(s.stars)} · ${esc(t('streak'))}: 🔥 ${num(s.streak)}</small></div></div>
      <div class="stat-grid"><div><b>${num(s.lessonsDone)}</b><small>${esc(t('lessonsDone'))}</small></div><div><b>${num(s.hifzDone)}</b><small>${esc(t('surahsMemorized'))}</small></div><div><b>${num(s.pages)}</b><small>${esc(t('pagesRead'))}</small></div><div><b>${num(Math.round(s.readDone / READ_LESSONS.length * 100))}%</b><small>${esc(t('khatmProgress'))}</small></div></div>
      <h4>${esc(t('prayerLog'))}</h4>
      <div class="pray-grid"><span></span>${ADHAN_PRAYERS.map(pr => `<span class="pg-h">${esc(t('p_' + pr)).slice(0, 4)}</span>`).join('')}
        ${days.map(d => { const ds = todayStr(d); const day = (p.prayers || {})[ds] || {}; return `<span class="pg-d">${esc(d.toLocaleDateString(L === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' }))}</span>${ADHAN_PRAYERS.map(pr => `<span class="pg-c ${day[pr] ? 'on' : ''}">${day[pr] ? '✓' : ''}</span>`).join('')}`; }).join('')}</div>
      <h4>${esc(t('lessons'))}</h4>
      <div class="chips wrap">${COURSES.map(c => { const r = (p.lessons || {})[c.id]; return `<span class="chip ${r ? 'on' : ''}">${esc(c.title[L] || c.title.en)}${r ? ' ' + '⭐'.repeat(r.stars || 1) : ''}</span>`; }).join('')}</div>
      <h4>${esc(t('memorized'))}</h4>
      <div class="chips wrap">${HIFZ_PATH.filter(sn => (p.hifz || {})[sn]).map(sn => `<span class="chip ${p.hifz[sn].status === 'done' ? 'on' : ''}">${esc(L === 'ar' ? SURAHS[sn - 1][0] : SURAHS[sn - 1][1])}</span>`).join('') || `<small class="muted">${esc(t('nothingYet'))}</small>`}</div>
      <h4>${icon('pin')} ${esc(t('phoneLocation'))}</h4>
      ${liveAvailable() ? (() => {
        const lv = monitor.live[k.id];
        const online = lv && lv.sharing !== false && Date.now() - lv.at < 3 * 60000;
        return `<div class="loc-status"><i class="dot-status ${online ? 'on' : ''}"></i> ${esc(!lv ? t('notLinkedYet') : lv.sharing === false ? (lv.paused ? t('sharingPaused') : t('sharingOff')) : online ? t('onlineNow') : t('lastSeen') + ' ' + relTime(lv.at))}</div>
        <div class="row gap"><button class="btn sm primary grow" id="kd-link">${icon('plus')} ${esc(lv ? t('relinkPhone') : t('linkPhone'))}</button>${lv ? `<a class="btn sm ghost grow" href="#/map?kid=${esc(k.id)}">${icon('pin')} ${esc(t('showOnMap'))}</a><button class="btn sm danger" id="kd-unlink" aria-label="${esc(t('unlinkPhone'))}">${icon('trash')}</button>` : ''}</div>
        <h4>${icon('mosque')} ${esc(t('mosqueAlerts'))}</h4><p class="tiny muted">${esc(t('mosqueAlertsHint'))}</p>
        <div class="notif-grid">${ADHAN_PRAYERS.map(pr => `<label class="chip-toggle"><input type="checkbox" data-mon="${pr}" ${(k.monitor || {})[pr] ? 'checked' : ''}><span>${esc(t('p_' + pr))}</span></label>`).join('')}</div>
        <div class="checkin-list">${ADHAN_PRAYERS.map(pr => { const st = monitor.statusOf(k, pr); return st.s === 'off' ? '' : `<div class="ci ${st.s}"><b>${esc(t('p_' + pr))}</b><span>${esc(st.s === 'in' ? '🕌 ' + (st.c.mosque || t('aMosque')) + ' · ' + new Date(st.c.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : st.s === 'missed' ? t('noCheckin') : t('waiting'))}</span></div>`; }).join('')}</div>`;
      })() : `<p class="tiny muted">${esc(t('needsLiveForLocation'))}</p>`}
      <div class="row gap mt"><button class="btn primary grow" id="kd-go">${esc(t('learnAs', { n: k.name }))}</button></div>
      <div class="row gap"><button class="btn ghost grow sm" id="kd-edit">${icon('text')} ${esc(t('edit'))}</button><button class="btn ghost grow sm" id="kd-reset">${icon('refresh')} ${esc(t('resetProgress'))}</button><button class="btn danger grow sm" id="kd-del" aria-label="${esc(t('deleteChild'))}">${icon('trash')}</button></div>`, { className: 'tall' });
    sh.el.querySelector('#kd-go').onclick = () => { family.switchTo(k.id); sh.close(); location.hash = '#/learn'; };
    sh.el.querySelectorAll('[data-mon]').forEach(c => c.onchange = async () => { const mon = { ...(k.monitor || {}), [c.dataset.mon]: c.checked }; await family.updateKid(k.id, { monitor: mon }); toast(t('saved')); });
    const lk = sh.el.querySelector('#kd-link');
    if (lk) lk.onclick = () => { sh.close(); pairSheet(k); };
    const ul = sh.el.querySelector('#kd-unlink');
    if (ul) ul.onclick = async () => { if (await confirmSheet(t('unlinkPhone'), t('unlinkParentConfirm', { n: k.name }), t('unlinkPhone'), t('cancel'))) { await unlinkKid(k.id); sh.close(); toast(t('saved')); } };
    sh.el.querySelector('#kd-edit').onclick = () => {
      sh.close();
      const s2 = sheet(`<h3 class="sheet-title">${esc(t('edit'))}</h3>${kidForm(k)}<button class="btn primary block" id="kf-save">${esc(t('save'))}</button>`);
      bindAvatar(s2.el);
      s2.el.querySelector('#kf-save').onclick = async () => { const d = readKidForm(s2.el); if (!d.name) return; await family.updateKid(k.id, d); s2.close(); };
    };
    sh.el.querySelector('#kd-reset').onclick = async () => { if (await confirmSheet(t('resetProgress'), t('resetProgressConfirm', { n: k.name }), t('reset'), t('cancel'))) { await family.updateKid(k.id, { progress: {} }); sh.close(); } };
    sh.el.querySelector('#kd-del').onclick = async () => { if (await confirmSheet(t('deleteChild'), t('deleteChildConfirm', { n: k.name }), t('delete'), t('cancel'))) { await family.removeKid(k.id); sh.close(); } };
  };

  draw();
  if (ctx.query.add) addKid();
  const onCh = () => { if (el.isConnected) draw(); };
  family.addEventListener('change', onCh);
  monitor.addEventListener('change', onCh);
  monitor.start();
  return () => { family.removeEventListener('change', onCh); monitor.removeEventListener('change', onCh); };
}

function mosqueChips(k) {
  const items = ADHAN_PRAYERS.map(p => ({ p, st: monitor.statusOf(k, p) })).filter(x => x.st.s !== 'off');
  if (!items.length) return '';
  return `<span class="mq-chips">${items.map(x => `<i class="mqc ${x.st.s}" title="${esc(t('p_' + x.p))}">${x.st.s === 'in' ? '🕌' : x.st.s === 'missed' ? '✗' : '…'} ${esc(t('p_' + x.p))}</i>`).join('')}</span>`;
}

/** Family board: every member, their level and where they have reached */
export function familyBoardHtml(compact = false) {
  const L = settings.lang;
  const me = { id: 'self', name: account.user ? account.user.name : t('me'), avatar: '🙂', progress: family.selfData.progress || {} };
  const list = [me, ...family.kids].map(m => ({ m, p: m.progress || {} })).sort((a, b) => (b.p.stars || 0) - (a.p.stars || 0));
  const sn = s => L === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1];
  return `<div class="board">${list.map(({ m, p }, i) => {
    const r = reachedOf(p), lv = levelOf(p.stars || 0), st = statsOf(p);
    const lv2 = liveAvailable() && m.id !== 'self' ? monitor.live[m.id] : null;
    const online = lv2 && lv2.sharing !== false && Date.now() - lv2.at < 3 * 60000;
    return `<a class="board-row" href="#/achievements?who=${esc(m.id)}">
      <span class="rank">${i < 3 && (p.stars || 0) > 0 ? ['🥇', '🥈', '🥉'][i] : num(i + 1)}</span>
      <span class="kid-av sm">${esc(m.avatar || '🙂')}${online ? '<i class="online-dot"></i>' : ''}</span>
      <span class="sr-main"><b>${esc(m.name || t('me'))} <small class="lv-chip">${esc(t('levelShort'))} ${num(lv.level)}</small></b>
        ${compact ? '' : `<small class="muted">${r.memorizing ? '🧠 ' + esc(t('nowMemorizing', { s: sn(r.memorizing) })) : '🧠 ' + esc(t('hifzPathDone'))}</small>
        <small class="muted">${r.readLesson ? '📖 ' + esc(t('readingAt', { j: num(r.readLesson.juz), p: num(r.readLesson.part) })) : '👑 ' + esc(t('khatmaComplete'))} · <bdi>${num(r.khatmPct)}%</bdi></small>`}
        <small class="muted">⭐ ${num(p.stars || 0)} · 🔥 ${num(st.streak)} · 🕌 <bdi>${num(st.prayToday)}/${num(5)}</bdi> · 🏅 ${num(r.badges)}</small></span></a>`;
  }).join('')}</div>`;
}

export function relTime(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return t('justNow');
  if (m < 60) return t('minAgo', { n: num(m) });
  const h = Math.round(m / 60); if (h < 24) return t('hoursAgo', { n: num(h) });
  return t('daysAgo', { n: num(Math.round(h / 24)) });
}
