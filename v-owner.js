// Owner dashboard: overview, users, announcements, lessons, email (Resend) and security
import { esc, icon, num, toast, copyText, confirmSheet, sheet } from './util.js';
import { t } from './i18n.js';
import { account, errKey } from './auth.js';
import { header } from './v-settings.js';
import { statsOf, relTime } from './v-family.js';
import { OWNER_EMAIL, APP_CHECK_SITE_KEY } from './config.js';
import { emailStatus, saveEmailKey, deleteEmailKey, sendEmail } from './email.js';

const SECTIONS = [['overview', 'grid'], ['users', 'hands'], ['ann', 'bell'], ['lessons', 'book'], ['email', 'globe'], ['security', 'check']];
const day = 864e5;

export async function render(el, ctx = { query: {} }) {
  await account.readyPromise;
  if (!account.isOwner()) {
    el.innerHTML = `${header(t('ownerPanel'), '#/more')}<div class="empty">${icon('settings')}<p>${esc(t('ownerOnly'))}</p>
      <p class="tiny">${esc(t('ownerHowTo'))}</p><a class="btn primary" href="#/account">${esc(t('account'))}</a></div>`;
    return;
  }
  const live = account.mode === 'firebase';
  let cur = SECTIONS.some(s => s[0] === ctx.query.s) ? ctx.query.s : 'overview';
  let users = [], kids = [], loadErr = null, loaded = false;

  el.innerHTML = `${header(t('ownerPanel'), '#/more', `<button class="icon-btn" id="ow-refresh" aria-label="${esc(t('refresh'))}">${icon('refresh')}</button>`)}
    <div class="ow-status" id="ow-status"></div>
    <nav class="ow-nav" id="ow-nav">${SECTIONS.map(([id, ic]) => `<button data-s="${id}" class="${id === cur ? 'on' : ''}">${icon(ic)}<span>${esc(t('ow_' + id))}</span></button>`).join('')}</nav>
    <div id="ow-body" class="ow-body"></div>`;
  const body = el.querySelector('#ow-body');

  const drawStatus = () => {
    const todo = [];
    if (!live) todo.push(t('fbNotConnected'));
    else if (!account.emailVerified) todo.push(t('ownerVerifyHint'));
    el.querySelector('#ow-status').innerHTML = todo.length
      ? `<button class="status-pill warn" data-go="security">${icon('info')} ${esc(t('needsAttention', { n: num(todo.length) }))}</button>`
      : `<span class="status-pill ok">${icon('check')} ${esc(t('allGood'))}</span>`;
    const g = el.querySelector('[data-go]'); if (g) g.onclick = () => go('security');
  };

  const load = async () => {
    loadErr = null;
    try { [users, kids] = await Promise.all([account.ownerListUsers(), account.ownerAllKids()]); }
    catch (e) { loadErr = e; users = []; kids = []; }
    loaded = true;
  };

  const stat = (n, label, ic) => `<div class="ow-stat"><span>${ic}</span><b>${num(n)}</b><small>${esc(label)}</small></div>`;

  const S = {
    overview: () => {
      if (loadErr) { body.innerHTML = `<section class="card warn-card">${esc(t(errKey(loadErr)))}<p class="tiny">${esc(t('ownerRulesHint'))}</p></section>`; return; }
      const now = Date.now(), ks = kids.map(k => statsOf(k.progress));
      const activeToday = users.filter(u => u.lastActive && now - u.lastActive < day).length + ks.filter(s => s.last && now - s.last < day).length;
      const newest = [...users].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
      body.innerHTML = `<div class="ow-stats">
          ${stat(users.length, t('parents'), '👨‍👩‍👧')}${stat(kids.length, t('children'), '🧒')}
          ${stat(users.filter(u => now - (u.createdAt || 0) < 7 * day).length, t('newThisWeek'), '✨')}${stat(activeToday, t('activeToday'), '🟢')}
          ${stat(ks.reduce((n, s) => n + s.lessonsDone, 0), t('lessonsDone'), '🎓')}${stat(ks.reduce((n, s) => n + s.pages, 0), t('pagesRead'), '📖')}
        </div>
        <section class="card"><div class="card-head">${icon('sparkle')} <b>${esc(t('quickActions'))}</b></div>
          <div class="ow-actions"><button class="btn ghost" data-go="ann">${icon('bell')} ${esc(t('newAnnouncement'))}</button><button class="btn ghost" data-go="lessons">${icon('book')} ${esc(t('newLesson'))}</button><button class="btn ghost" data-go="email">${icon('globe')} ${esc(t('ow_email'))}</button><button class="btn ghost" data-go="security">${icon('check')} ${esc(t('ow_security'))}</button></div></section>
        <section class="card"><div class="card-head">${icon('hands')} <b>${esc(t('newestUsers'))}</b><button class="link end-link" data-go="users">${esc(t('seeAll'))}</button></div>
          ${newest.map(userRow).join('') || `<p class="muted center tiny">${esc(t('noUsers'))}</p>`}</section>`;
      bindGo(); bindUserRows();
    },
    users: () => {
      let filter = 'all', q = '';
      const kidsBy = {}; kids.forEach(k => { kidsBy[k.parentUid] = (kidsBy[k.parentUid] || 0) + 1; });
      body.innerHTML = `<div class="search-box">${icon('search')}<input type="search" id="ow-q" placeholder="${esc(t('searchUsers'))}"></div>
        <div class="chips" id="ow-f">${['all', 'new', 'active', 'blocked'].map(f => `<button class="chip ${f === filter ? 'on' : ''}" data-f="${f}">${esc(t('uf_' + f))}</button>`).join('')}</div>
        <section class="card list-card" id="ow-users"></section>`;
      const draw = () => {
        const now = Date.now(), qq = q.toLowerCase();
        const list = users.filter(u => (!qq || (u.name || '').toLowerCase().includes(qq) || (u.email || '').toLowerCase().includes(qq))
          && (filter === 'all' || (filter === 'new' && now - (u.createdAt || 0) < 7 * day) || (filter === 'active' && u.lastActive && now - u.lastActive < 7 * day) || (filter === 'blocked' && u.blocked)))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        body.querySelector('#ow-users').innerHTML = list.map(u => userRow(u, kidsBy[u.uid] || 0)).join('') || `<p class="muted center tiny pad">${esc(loadErr ? t(errKey(loadErr)) : t('noUsers'))}</p>`;
        bindUserRows(draw);
      };
      body.querySelector('#ow-q').addEventListener('input', e => { q = e.target.value; draw(); });
      body.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; body.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
      draw();
    },
    ann: async () => {
      body.innerHTML = `<section class="card set-sec"><h3>${icon('bell')} ${esc(t('newAnnouncement'))}</h3>
          <label class="set-col"><span>${esc(t('title'))}</span><input id="an-title" maxlength="80"></label>
          <label class="set-col"><span>${esc(t('message'))}</span><textarea id="an-body" rows="3" maxlength="600"></textarea></label>
          <div class="set-col"><span>${esc(t('preview'))}</span><div class="ann-card preview" id="an-prev"><b></b><p></p></div></div>
          <button class="btn primary block" id="an-send">${icon('bell')} ${esc(t('publish'))}</button><p class="tiny muted">${esc(t('annHint'))}</p></section>
        <h3 class="section-title">${esc(t('published'))}</h3><section class="card list-card" id="an-list"><div class="loader"></div></section>`;
      const ti = body.querySelector('#an-title'), bo = body.querySelector('#an-body'), pv = body.querySelector('#an-prev');
      const prev = () => { pv.querySelector('b').textContent = ti.value || t('title'); pv.querySelector('p').textContent = bo.value || t('message'); };
      ti.oninput = bo.oninput = prev; prev();
      const drawA = async () => {
        const list = await account.listShared('announcements');
        if (!body.isConnected) return;
        body.querySelector('#an-list').innerHTML = list.map(a => `<div class="ann-row"><div><b>${esc(a.title)}</b><p class="muted">${esc(a.body)}</p><small class="muted">${esc(new Date(a.createdAt).toLocaleString())}</small></div><button class="icon-btn" data-del="${esc(a.id)}" aria-label="${esc(t('delete'))}">${icon('trash')}</button></div>`).join('') || `<p class="muted center tiny pad">${esc(t('nothingYet'))}</p>`;
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmSheet(t('delete'), t('deleteAnnConfirm'), t('delete'), t('cancel')))) return; try { await account.deleteShared('announcements', b.dataset.del); drawA(); } catch (e) { toast(t(errKey(e))); } });
      };
      let busy = false;
      body.querySelector('#an-send').onclick = async () => {
        const title = ti.value.trim(), msg = bo.value.trim();
        if (!title) { toast(t('titleRequired')); return; }
        if (busy) return; busy = true;
        try { await account.addShared('announcements', { title, body: msg }); ti.value = ''; bo.value = ''; prev(); toast(t('published')); drawA(); }
        catch (e) { toast(t(errKey(e))); } finally { busy = false; }
      };
      drawA();
    },
    lessons: async () => {
      body.innerHTML = `<section class="card set-sec"><h3>${icon('book')} ${esc(t('newLesson'))}</h3>
          <label class="set-col"><span>${esc(t('title'))}</span><input id="ls-title" maxlength="80"></label>
          <div class="grid2"><label class="set-col"><span>${esc(t('forWho'))}</span><select id="ls-level"><option value="kids">${esc(t('levelKids'))}</option><option value="adults">${esc(t('levelAdults'))}</option><option value="all">${esc(t('levelAll'))}</option></select></label>
          <label class="set-col"><span>${esc(t('language'))}</span><select id="ls-lang"><option value="all">${esc(t('allLanguages'))}</option><option value="ar">العربية</option><option value="en">English</option></select></label></div>
          <div class="set-col"><span>${esc(t('lessonCards'))}</span><div id="ls-cards"></div><button class="btn sm ghost" id="ls-addcard">${icon('plus')} ${esc(t('addCard'))}</button></div>
          <div class="set-col"><span>${esc(t('quizOptional'))}</span><div id="ls-qs"></div><button class="btn sm ghost" id="ls-addq">${icon('plus')} ${esc(t('addQuestion'))}</button></div>
          <button class="btn primary block" id="ls-save">${esc(t('publish'))}</button></section>
        <h3 class="section-title">${esc(t('published'))}</h3><section class="card list-card" id="ls-list"><div class="loader"></div></section>`;
      const cardsEl = body.querySelector('#ls-cards'), qsEl = body.querySelector('#ls-qs');
      const addCard = () => { const d = document.createElement('div'); d.className = 'ls-item'; d.innerHTML = `<textarea rows="3" dir="auto" maxlength="1200" placeholder="${esc(t('cardText'))}"></textarea><button class="icon-btn sm" aria-label="${esc(t('delete'))}">${icon('close')}</button>`; d.querySelector('button').onclick = () => d.remove(); cardsEl.appendChild(d); };
      const addQ = () => { const d = document.createElement('div'); d.className = 'ls-item q'; d.innerHTML = `<input dir="auto" maxlength="200" placeholder="${esc(t('question'))}"><input dir="auto" maxlength="120" class="ok" placeholder="✓ ${esc(t('correctAnswer'))}"><input dir="auto" maxlength="120" placeholder="✗ ${esc(t('wrongAnswer'))}"><input dir="auto" maxlength="120" placeholder="✗ ${esc(t('wrongAnswer'))}"><button class="icon-btn sm" aria-label="${esc(t('delete'))}">${icon('close')}</button>`; d.querySelector('button').onclick = () => d.remove(); qsEl.appendChild(d); };
      body.querySelector('#ls-addcard').onclick = addCard; body.querySelector('#ls-addq').onclick = addQ; addCard();
      const drawL = async () => {
        const list = await account.listShared('lessons');
        if (!body.isConnected) return;
        body.querySelector('#ls-list').innerHTML = list.map(a => `<div class="ann-row"><div><b>${esc(a.title)}</b><small class="muted block">${esc(t('level_' + (a.level || 'all')))} · ${num((a.cards || []).length)} ${esc(t('cardsWord'))} · ${num((a.quiz || []).length)} ${esc(t('questionsWord'))}</small></div><button class="icon-btn" data-del="${esc(a.id)}" aria-label="${esc(t('delete'))}">${icon('trash')}</button></div>`).join('') || `<p class="muted center tiny pad">${esc(t('nothingYet'))}</p>`;
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmSheet(t('delete'), t('deleteLessonConfirm'), t('delete'), t('cancel')))) return; try { await account.deleteShared('lessons', b.dataset.del); drawL(); } catch (e) { toast(t(errKey(e))); } });
      };
      body.querySelector('#ls-save').onclick = async () => {
        const title = body.querySelector('#ls-title').value.trim();
        const cards = [...cardsEl.querySelectorAll('textarea')].map(x => x.value.trim()).filter(Boolean);
        const quiz = [...qsEl.querySelectorAll('.ls-item')].map(d => [...d.querySelectorAll('input')].map(i => i.value.trim())).filter(p => p[0] && p[1] && (p[2] || p[3])).map(p => ({ q: p[0], a: [p[1], ...p.slice(2).filter(Boolean)] }));
        if (!title || !cards.length) { toast(t('lessonNeedsText')); return; }
        try { await account.addShared('lessons', { title, level: body.querySelector('#ls-level').value, lang: body.querySelector('#ls-lang').value, cards, quiz }); toast(t('published')); S.lessons(); }
        catch (e) { toast(t(errKey(e))); }
      };
      drawL();
    },
    email: async () => {
      body.innerHTML = `<section class="card set-sec"><h3>${icon('globe')} ${esc(t('emailSending'))}</h3><p class="tiny muted">${esc(t('emailWhat'))}</p><div id="em-status"><div class="loader"></div></div></section>
        <section class="card set-sec"><h3>${esc(t('emailSetupTitle'))}</h3>
          <ol class="steps-list"><li>${esc(t('emailStep1'))}</li><li>${esc(t('emailStep2'))}</li><li>${esc(t('emailStep3'))}</li></ol>
          <label class="set-col"><span>${esc(t('resendKey'))}</span><input id="em-key" type="password" autocomplete="off" spellcheck="false" dir="ltr" placeholder="re_..."></label>
          <label class="set-col"><span>${esc(t('emailFrom'))} <small class="muted">(${esc(t('optional'))})</small></span><input id="em-from" dir="ltr" autocomplete="off" placeholder="Muslim App <noreply@yourdomain.com>"></label>
          <p class="tiny muted">${esc(t('emailKeySafe'))}</p>
          <button class="btn primary block" id="em-save">${esc(t('saveKey'))}</button>
          <p class="tiny warn-text">${esc(t('emailDomainNote'))}</p></section>`;
      if (!live) { body.querySelector('#em-status').innerHTML = `<p class="warn-text">${esc(t('emailNeedsFirebase'))}</p>`; return; }
      const st = body.querySelector('#em-status');
      const refresh = async () => {
        try {
          const s = await emailStatus();
          if (!body.isConnected) return;
          st.innerHTML = s.configured
            ? `<div class="check-row ok">${icon('check')}<span>${esc(t('emailReady'))}<small class="block muted" dir="ltr">${esc(s.from)}</small><small class="block muted">${esc(t('emailUsage', { a: num(s.sentToday), b: num(s.dailyLimit) }))}</small></span></div>
               <div class="row gap"><button class="btn ghost grow" id="em-test">${icon('bell')} ${esc(t('sendTestEmail'))}</button><button class="btn ghost grow" id="em-del">${icon('trash')} ${esc(t('removeKey'))}</button></div>`
            : `<div class="check-row todo">${icon('info')}<span>${esc(t('emailNotSet'))}</span></div>`;
          const tb = st.querySelector('#em-test'); if (tb) tb.onclick = async () => { tb.disabled = true; try { await sendEmail('test'); toast(t('testEmailSent', { e: account.user.email }), 5000); refresh(); } catch (e) { toast(emailErr(e), 6000); } finally { tb.disabled = false; } };
          const db = st.querySelector('#em-del'); if (db) db.onclick = async () => { if (!(await confirmSheet(t('removeKey'), t('removeKeyConfirm'), t('removeKey'), t('cancel')))) return; try { await deleteEmailKey(); toast(t('saved')); refresh(); } catch (e) { toast(emailErr(e)); } };
        } catch (e) { st.innerHTML = `<p class="warn-text">${esc(emailErr(e))}</p>`; }
      };
      body.querySelector('#em-save').onclick = async () => {
        const k = body.querySelector('#em-key'), f = body.querySelector('#em-from');
        if (!/^re_[A-Za-z0-9_]{10,}$/.test(k.value.trim())) { toast(t('badResendKey')); return; }
        try { await saveEmailKey(k.value.trim(), f.value.trim()); k.value = ''; toast(t('keySaved')); refresh(); }
        catch (e) { toast(emailErr(e), 5000); }
      };
      refresh();
    },
    security: async () => {
      const checks = [
        [live, t('fbConnected'), t('fbNotConnected')],
        [live && account.emailVerified, t('ownerVerified'), t('ownerVerifyHint'), 'verify'],
        [true, t('secRules'), ''],
        [true, t('secPairing'), ''],
        [true, t('secHeaders'), ''],
        [true, t('secEmailLimits'), ''],
        [!!APP_CHECK_SITE_KEY, t('appCheckOn'), t('appCheckOff'), 'appcheck']
      ];
      body.innerHTML = `<section class="card set-sec"><h3>${icon('check')} ${esc(t('securityStatus'))}</h3>
          ${checks.map(([ok, yes, no, act]) => `<div class="check-row ${ok ? 'ok' : 'todo'}">${icon(ok ? 'check' : 'info')}<span>${esc(ok ? yes : no)}</span>${!ok && act === 'verify' && live ? `<button class="btn sm primary" id="ow-send">${esc(t('verifyOwnerEmail'))}</button><button class="btn sm ghost" id="ow-check">${esc(t('iVerified'))}</button>` : ''}</div>`).join('')}
          <div class="check-row" id="sec-hdr">${icon('info')}<span>${esc(t('checkingHeaders'))}</span></div></section>
        <section class="card set-sec"><h3>🛡️ ${esc(t('ddosTitle'))}</h3><p class="tiny">${esc(t('ddosWhat'))}</p>
          <ul class="tiny bullet"><li>${esc(t('ddos1'))}</li><li>${esc(t('ddos2'))}</li><li>${esc(t('ddos3'))}</li><li>${esc(t('ddos4'))}</li></ul>
          <h4>${esc(t('appCheckTitle'))}</h4><ol class="steps-list tiny"><li>${esc(t('appCheck1'))}</li><li>${esc(t('appCheck2'))}</li><li>${esc(t('appCheck3'))}</li></ol></section>
        <section class="card set-sec"><h3>${icon('info')} ${esc(t('ownerAccount'))}</h3>
          <div class="check-row"><span>${esc(t('ownerEmailSet'))}</span><b dir="ltr">${esc(OWNER_EMAIL)}</b></div>
          ${live ? `<div class="check-row"><span>${esc(t('yourOwnerId'))}</span><code dir="ltr">${esc(account.uid)}</code><button class="icon-btn sm" id="ow-copy" aria-label="${esc(t('copy'))}">${icon('copy')}</button></div>` : `<p class="tiny muted">${esc(t('localOwnerHint'))}</p>`}</section>`;
      const sendB = body.querySelector('#ow-send'), checkB = body.querySelector('#ow-check');
      if (sendB) sendB.onclick = async () => { try { await account.sendVerifyEmail(); toast(t('verifyEmailSent'), 5000); } catch (e) { toast(t(errKey(e)), 4000); } };
      if (checkB) checkB.onclick = async () => { try { if (await account.refreshVerified()) { toast(t('ownerVerified')); drawStatus(); S.security(); } else toast(t('ownerVerifyHint'), 4000); } catch (e) { toast(t(errKey(e)), 4000); } };
      const cp = body.querySelector('#ow-copy'); if (cp) cp.onclick = async () => { await copyText(account.uid); toast(t('copied')); };
      // verify the live security headers really are served (only meaningful on the real site)
      try {
        const r = await fetch(location.origin + '/manifest.webmanifest', { method: 'HEAD', cache: 'no-store' });
        const ok = !!r.headers.get('content-security-policy') && !!r.headers.get('x-frame-options');
        const h = body.querySelector('#sec-hdr'); if (h) h.outerHTML = `<div class="check-row ${ok ? 'ok' : 'todo'}">${icon(ok ? 'check' : 'info')}<span>${esc(ok ? t('headersOk') : t('headersMissing'))}</span></div>`;
      } catch (e) { }
    }
  };

  function userRow(u, kidCount) {
    const kc = kidCount ?? kids.filter(k => k.parentUid === u.uid).length;
    return `<button class="user-row ${u.blocked ? 'blocked' : ''}" data-u="${esc(u.uid)}">
      <span class="avatar-sm">${esc((u.name || '?').slice(0, 1).toUpperCase())}</span>
      <span class="sr-main"><b>${esc(u.name || '—')}${u.uid === account.uid ? ` <small class="badge warn">${esc(t('roleOwner'))}</small>` : ''}${u.blocked ? ` <small class="badge danger">${esc(t('blocked'))}</small>` : ''}</b>
      <small class="muted" dir="ltr">${esc(u.email || '')}</small>
      <small class="muted">${esc(t('kidsCount', { n: num(kc) }))}${u.lastActive ? ' · ' + esc(relTime(u.lastActive)) : ''}</small></span>${icon('chev', 'flip-rtl end')}</button>`;
  }
  function bindUserRows(redraw) {
    body.querySelectorAll('[data-u]').forEach(b => b.onclick = () => userSheet(users.find(x => x.uid === b.dataset.u), redraw));
  }
  function userSheet(u, redraw) {
    if (!u) return;
    const theirKids = kids.filter(k => k.parentUid === u.uid);
    const s = sheet(`<div class="center"><span class="avatar-lg">${esc((u.name || '?').slice(0, 1).toUpperCase())}</span><h3>${esc(u.name || '—')}</h3><p class="muted" dir="ltr">${esc(u.email || '')}</p></div>
      <div class="ow-stats sm">${stat(theirKids.length, t('children'), '🧒')}${stat(theirKids.reduce((n, k) => n + statsOf(k.progress).stars, 0), t('stars'), '⭐')}</div>
      <p class="tiny muted">${esc(t('joined'))} ${u.createdAt ? esc(new Date(u.createdAt).toLocaleDateString()) : '—'}${u.lastActive ? ' · ' + esc(t('lastActive')) + ' ' + esc(relTime(u.lastActive)) : ''}</p>
      ${theirKids.length ? `<div class="kid-chips">${theirKids.map(k => `<span class="chip">${esc(k.avatar || '🧒')} ${esc(k.name)}</span>`).join('')}</div>` : ''}
      <button class="btn ghost block" id="us-copy">${icon('copy')} ${esc(t('copyEmail'))}</button>
      ${u.uid === account.uid ? '' : `<button class="btn ${u.blocked ? 'primary' : 'danger'} block" id="us-block">${esc(u.blocked ? t('unblock') : t('block'))}</button><p class="tiny muted">${esc(t('blockExplain'))}</p>`}`);
    s.el.querySelector('#us-copy').onclick = async () => { await copyText(u.email || ''); toast(t('copied')); };
    const bb = s.el.querySelector('#us-block');
    if (bb) bb.onclick = async () => {
      const block = !u.blocked;
      if (block && !(await confirmSheet(t('block'), t('blockConfirm'), t('block'), t('cancel')))) return;
      try { await account.ownerSetBlocked(u.uid, block); u.blocked = block; s.close(); toast(t('saved')); redraw ? redraw() : S[cur](); }
      catch (e) { toast(t(errKey(e))); }
    };
  }
  function bindGo() { body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go)); }
  function emailErr(e) {
    const m = { auth: 'emailErrAuth', owner: 'emailErrOwner', notConfigured: 'emailNotSet', rate: 'emailErrRate', dailyLimit: 'emailErrDaily', badKey: 'badResendKey', badFrom: 'badFromAddress', verifyEmail: 'ownerVerifyHint', resend: 'emailErrResend', http404: 'emailErrNoServer' };
    return t(m[e.code] || 'err_unknown') + (e.detail ? ' — ' + e.detail : '');
  }
  async function go(id) {
    cur = id;
    el.querySelectorAll('#ow-nav [data-s]').forEach(x => x.classList.toggle('on', x.dataset.s === id));
    if (!loaded && (id === 'overview' || id === 'users')) { body.innerHTML = '<div class="loader"></div>'; await load(); }
    if (el.isConnected) S[id]();
  }
  el.querySelectorAll('#ow-nav [data-s]').forEach(b => b.onclick = () => go(b.dataset.s));
  el.querySelector('#ow-refresh').onclick = async () => { loaded = false; await go(cur); toast(t('refreshed')); };
  drawStatus();
  await go(cur);
}
