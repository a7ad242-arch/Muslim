// Achievements & levels for every member of the family
import { settings, esc, icon, num, shareText } from './util.js';
import { t } from './i18n.js';
import { header } from './v-settings.js';
import { family } from './family.js';
import { account } from './auth.js';
import { BADGES, levelOf } from './achievements.js';

export async function render(el, ctx) {
  await account.readyPromise;
  const members = () => [{ id: 'self', name: account.user ? account.user.name : t('me'), avatar: '🙂', progress: family.selfData.progress || {} }, ...family.kids];
  let who = ctx.query.who || family.active().id;
  const draw = () => {
    if (!el.isConnected) return;
    const list = members();
    const m = list.find(x => x.id === who) || list[0];
    const p = m.progress || {};
    const lv = levelOf(p.stars || 0);
    const got = p.badges || {};
    el.innerHTML = `${header(t('achievements'), '#/learn')}
      ${list.length > 1 ? `<div class="chips">${list.map(x => `<button class="chip ${x.id === m.id ? 'on' : ''}" data-who="${esc(x.id)}">${esc(x.avatar || '🙂')} ${esc(x.name || t('me'))}</button>`).join('')}</div>` : ''}
      <section class="card level-card">
        <div class="lv-badge"><small>${esc(t('level'))}</small><b>${num(lv.level)}</b></div>
        <div class="grow"><b>${esc(m.avatar || '🙂')} ${esc(m.name || t('me'))}</b><small class="muted block">⭐ ${num(p.stars || 0)} · 🔥 ${num((p.streak || {}).count || 0)} · 🏅 ${num(Object.keys(got).length)}/${num(BADGES.length)}</small>
          <div class="progress"><i style="width:${lv.pct}%"></i></div><small class="muted">${esc(t('toNextLevel', { n: num(lv.need - lv.into) }))}</small></div>
      </section>
      <div class="badge-grid">${BADGES.map(b => `<button class="bdg ${got[b.id] ? 'got' : ''}" data-b="${b.id}"><span>${b.icon}</span><b>${esc(t('bd_' + b.id))}</b><small>${esc(got[b.id] ? new Date(got[b.id]).toLocaleDateString() : t('bdd_' + b.id))}</small></button>`).join('')}</div>`;
    el.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { who = b.dataset.who; draw(); });
    el.querySelectorAll('.bdg.got').forEach(b => b.onclick = () => shareText(`${BADGES.find(x => x.id === b.dataset.b).icon} ${t('bd_' + b.dataset.b)} — ${m.name || ''} · ${t('appName')}`, t('appName')));
  };
  draw();
  const on = () => draw();
  family.addEventListener('change', on);
  return () => family.removeEventListener('change', on);
}
