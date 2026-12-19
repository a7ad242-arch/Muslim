// Owner panel: statistics, users (block/unblock), announcements, custom lessons, setup status
import { settings, esc, icon, num, toast, copyText, confirmSheet, sheet } from './util.js';
import { t } from './i18n.js';
import { account, errKey } from './auth.js';
import { header } from './v-settings.js';
import { statsOf, relTime } from './v-family.js';
import { FIREBASE_CONFIG, OWNER_EMAIL } from './config.js';

export async function render(el) {
  await account.readyPromise;
  if (!account.isOwner()) {
    el.innerHTML = `${header(t('ownerPanel'), '#/more')}<div class="empty">${icon('settings')}<p>${esc(t('ownerOnly'))}</p>
      <p class="tiny">${esc(t('ownerHowTo'))}</p><a class="btn primary" href="#/account">${esc(t('account'))}</a></div>`;
    return;
  }
  const live = account.mode === 'firebase';
  el.innerHTML = `${header(t('ownerPanel'), '#/account', `<button class="icon-btn" id="ow-refresh">${icon('refresh')}</button>`)}
    <section class="card setup-card">
      <h3>${icon('info')} ${esc(t('setupStatus'))}</h3>
      <div class="check-row ${live ? 'ok' : 'todo'}">${icon(live ? 'check' : 'info')}<span>${esc(live ? t('fbConnected') : t('fbNotConnected'))}</span></div>
      <div class="check-row ok">${icon('check')}<span>${esc(t('ownerEmailSet'))}: <b dir="ltr">${esc(OWNER_EMAIL)}</b></span></div>
      ${live ? `<div class="check-row ${account.emailVerified ? 'ok' : 'todo'}" id="ow-ver">${icon(account.emailVerified ? 'check' : 'info')}<span>${esc(account.emailVerified ? t('ownerVerified') : t('ownerVerifyHint'))}</span>${account.emailVerified ? '' : `<button class="btn sm primary" id="ow-send">${esc(t('verifyOwnerEmail'))}</button><button class="btn sm ghost" id="ow-check">${esc(t('iVerified'))}</button>`}</div>` : ''}
      ${live ? `<div class="check-row"><span>${esc(t('yourOwnerId'))}</span><code dir="ltr" id="ow-uid">${esc(account.uid)}</code><button class="icon-btn sm" id="ow-copy">${icon('copy')}</button></div><p class="tiny muted">${esc(t('ownerRulesHint'))}</p>` : `<p class="tiny muted">${esc(t('localOwnerHint'))}</p>`}
    </section>
    <div class="stat-grid big" id="ow-stats"><div class="loader"></div></div>
    <div class="seg tabs" id="ow-tabs"><button data-t="users" class="on">${esc(t('users'))}</button><button data-t="ann">${esc(t('announcements'))}</button><button data-t="lessons">${esc(t('lessons'))}</button><button data-t="ai">${esc(t('aiAssistant'))}</button></div>
    <div id="ow-body"></div>`;
  const body = el.querySelector('#ow-body');
  const sendB = el.querySelector('#ow-send'), checkB = el.querySelector('#ow-check');
  if (sendB) sendB.onclick = async () => { try { await account.sendVerifyEmail(); toast(t('verifyEmailSent'), 5000); } catch (e) { toast(t(errKey(e)), 4000); } };
  if (checkB) checkB.onclick = async () => { try { if (await account.refreshVerified()) { toast(t('ownerVerified')); render(el); } else toast(t('ownerVerifyHint'), 4000); } catch (e) { toast(t(errKey(e)), 4000); } };
  const cp = el.querySelector('#ow-copy'); if (cp) cp.onclick = async () => { await copyText(account.uid); toast(t('copied')); };
  let users = [], kids = [], loadErr = null;

  const load = async () => {
    loadErr = null;
    try { [users, kids] = await Promise.all([account.ownerListUsers(), account.ownerAllKids()]); }
    catch (e) { loadErr = e; users = []; kids = []; }
    const now = Date.now();
    const st = el.querySelector('#ow-stats');
    if (loadErr) { st.innerHTML = `<div class="card warn-card">${esc(t(errKey(loadErr)))}<br><small>${esc(t('ownerRulesHint'))}</small></div>`; return; }
    const kidStats = kids.map(k => statsOf(k.progress));
    const active = users.filter(u => u.lastActive && now - u.lastActive < 864e5).length + kidStats.filter(s => s.last && now - s.last < 864e5).length;
    st.innerHTML = `
      <div><b>${num(users.length)}</b><small>${esc(t('parents'))}</small></div>
      <div><b>${num(kids.length)}</b><small>${esc(t('children'))}</small></div>
      <div><b>${num(users.filter(u => now - (u.createdAt || 0) < 7 * 864e5).length)}</b><small>${esc(t('newThisWeek'))}</small></div>
      <div><b>${num(active)}</b><small>${esc(t('activeToday'))}</small></div>
      <div><b>${num(kidStats.reduce((n, s) => n + s.lessonsDone, 0))}</b><small>${esc(t('lessonsDone'))}</small></div>
      <div><b>${num(kidStats.reduce((n, s) => n + s.pages, 0))}</b><small>${esc(t('pagesRead'))}</small></div>`;
  };

  const tabs = {
    users: () => {
      const kidsBy = {}; kids.forEach(k => { kidsBy[k.parentUid] = (kidsBy[k.parentUid] || 0) + 1; });
      body.innerHTML = `<div class="search-box">${icon('search')}<input type="search" id="ow-q" placeholder="${esc(t('searchUsers'))}"></div><div class="list" id="ow-users"></div>`;
      const drawU = (q = '') => {
        q = q.toLowerCase();
        const list = users.filter(u => !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        body.querySelector('#ow-users').innerHTML = list.map(u => `<div class="user-row ${u.blocked ? 'blocked' : ''}">
          <span class="avatar-sm">${esc((u.name || '?').slice(0, 1).toUpperCase())}</span>
          <span class="sr-main"><b>${esc(u.name || '—')}</b><small class="muted" dir="ltr">${esc(u.email || '')}</small>
          <small class="muted">${esc(t('joined'))} ${u.createdAt ? esc(new Date(u.createdAt).toLocaleDateString()) : '—'} · ${esc(t('kidsCount', { n: num(kidsBy[u.uid] || 0) }))}${u.lastActive ? ' · ' + esc(relTime(u.lastActive)) : ''}</small></span>
          ${u.uid === account.uid ? `<span class="badge warn">${esc(t('roleOwner'))}</span>` : `<button class="btn sm ${u.blocked ? 'primary' : 'danger'}" data-block="${esc(u.uid)}" data-b="${u.blocked ? 0 : 1}">${esc(u.blocked ? t('unblock') : t('block'))}</button>`}
        </div>`).join('') || `<p class="muted center">${esc(loadErr ? t(errKey(loadErr)) : t('noUsers'))}</p>`;
        body.querySelectorAll('[data-block]').forEach(b => b.onclick = async () => {
          const block = b.dataset.b === '1';
          if (block && !(await confirmSheet(t('block'), t('blockConfirm'), t('block'), t('cancel')))) return;
          try { await account.ownerSetBlocked(b.dataset.block, block); const u = users.find(x => x.uid === b.dataset.block); if (u) u.blocked = block; drawU(body.querySelector('#ow-q').value); toast(t('saved')); }
          catch (e) { toast(t(errKey(e))); }
        });
      };
      drawU();
      body.querySelector('#ow-q').addEventListener('input', e => drawU(e.target.value));
    },
    ann: async () => {
      body.innerHTML = `<section class="card set-sec"><h3>${icon('bell')} ${esc(t('newAnnouncement'))}</h3>
        <input id="an-title" placeholder="${esc(t('title'))}" maxlength="80"><textarea id="an-body" rows="3" placeholder="${esc(t('message'))}" maxlength="600"></textarea>
        <button class="btn primary block" id="an-send">${esc(t('publish'))}</button><p class="tiny muted">${esc(t('annHint'))}</p></section><div class="list" id="an-list"><div class="loader"></div></div>`;
      const drawA = async () => {
        const list = await account.listShared('announcements');
        body.querySelector('#an-list').innerHTML = list.map(a => `<div class="ann-row"><div><b>${esc(a.title)}</b><p class="muted">${esc(a.body)}</p><small class="muted">${esc(new Date(a.createdAt).toLocaleString())}</small></div><button class="icon-btn" data-del="${esc(a.id)}">${icon('trash')}</button></div>`).join('') || `<p class="muted center">${esc(t('nothingYet'))}</p>`;
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { try { await account.deleteShared('announcements', b.dataset.del); drawA(); } catch (e) { toast(t(errKey(e))); } });
      };
      body.querySelector('#an-send').onclick = async () => {
        const title = body.querySelector('#an-title').value.trim(), msg = body.querySelector('#an-body').value.trim();
        if (!title) { toast(t('titleRequired')); return; }
        try { await account.addShared('announcements', { title, body: msg }); body.querySelector('#an-title').value = ''; body.querySelector('#an-body').value = ''; toast(t('published')); drawA(); }
        catch (e) { toast(t(errKey(e))); }
      };
      drawA();
    },
    lessons: async () => {
      body.innerHTML = `<section class="card set-sec"><h3>${icon('book')} ${esc(t('newLesson'))}</h3>
        <input id="ls-title" placeholder="${esc(t('title'))}" maxlength="80">
        <div class="grid2"><select id="ls-level"><option value="kids">${esc(t('levelKids'))}</option><option value="adults">${esc(t('levelAdults'))}</option><option value="all">${esc(t('levelAll'))}</option></select>
        <select id="ls-lang"><option value="all">${esc(t('allLanguages'))}</option><option value="ar">العربية</option><option value="en">English</option></select></div>
        <textarea id="ls-text" rows="6" placeholder="${esc(t('lessonTextHint'))}"></textarea>
        <textarea id="ls-quiz" rows="3" dir="auto" placeholder="${esc(t('lessonQuizHint'))}"></textarea>
        <button class="btn primary block" id="ls-save">${esc(t('publish'))}</button></section><div class="list" id="ls-list"><div class="loader"></div></div>`;
      const drawL = async () => {
        const list = await account.listShared('lessons');
        body.querySelector('#ls-list').innerHTML = list.map(a => `<div class="ann-row"><div><b>${esc(a.title)}</b><small class="muted block">${esc(t('level_' + (a.level || 'all')))} · ${num((a.cards || []).length)} ${esc(t('cardsWord'))} · ${num((a.quiz || []).length)} ${esc(t('questionsWord'))}</small></div><button class="icon-btn" data-del="${esc(a.id)}">${icon('trash')}</button></div>`).join('') || `<p class="muted center">${esc(t('nothingYet'))}</p>`;
        body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { try { await account.deleteShared('lessons', b.dataset.del); drawL(); } catch (e) { toast(t(errKey(e))); } });
      };
      body.querySelector('#ls-save').onclick = async () => {
        const title = body.querySelector('#ls-title').value.trim();
        const cards = body.querySelector('#ls-text').value.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
        const quiz = body.querySelector('#ls-quiz').value.split('\n').map(l => l.split('|').map(s => s.trim()).filter(Boolean)).filter(p => p.length >= 3).map(p => ({ q: p[0], a: p.slice(1) }));
        if (!title || !cards.length) { toast(t('lessonNeedsText')); return; }
        try { await account.addShared('lessons', { title, level: body.querySelector('#ls-level').value, lang: body.querySelector('#ls-lang').value, cards, quiz }); toast(t('published')); body.querySelector('#ls-title').value = ''; body.querySelector('#ls-text').value = ''; body.querySelector('#ls-quiz').value = ''; drawL(); }
        catch (e) { toast(t(errKey(e))); }
      };
      drawL();
    },
    ai: () => {
      body.innerHTML = `<section class="card center pad-lg"><div class="big-ic">${icon('sparkle')}</div><h3>${esc(t('aiAssistant'))}</h3><p class="muted">${esc(t('aiComingSoon'))}</p></section>`;
    }
  };
  let cur = 'users';
  el.querySelectorAll('#ow-tabs [data-t]').forEach(b => b.onclick = () => { cur = b.dataset.t; el.querySelectorAll('#ow-tabs [data-t]').forEach(x => x.classList.toggle('on', x === b)); tabs[cur](); });
  el.querySelector('#ow-refresh').onclick = async () => { await load(); tabs[cur](); };
  await load();
  if (el.isConnected) tabs.users();
}
