// The menu: profile card, quick shortcuts, searchable grouped list of every feature
import { settings, esc, icon, num } from './util.js';
import { t, LANGS } from './i18n.js';
import { account } from './auth.js';
import { family } from './family.js';
import { levelOf } from './achievements.js';

export async function render(el) {
  await account.readyPromise;
  const owner = account.isOwner();
  const quick = [
    ['#/mosques', 'mosque', 'mosquesNearby', 'q-green'],
    ['#/family', 'hands', 'parentsPanel', 'q-blue'],
    ['#/athkar', 'sunrise', 'athkar', 'q-amber'],
    ['#/help', 'info', 'help', 'q-violet']
  ];
  const groups = [
    ['moreWorship', 'g-amber', [
      ['#/athkar', 'sunrise', 'athkar', 'athkarDesc'],
      ['#/tasbih', 'beads', 'tasbih', 'tasbihDesc'],
      ['#/names', 'name', 'names99', 'namesDesc'],
      ['#/duas', 'hands', 'quranDuas', 'duasDesc']
    ]],
    ['moreQuran', 'g-green', [
      ['#/listen', 'headphones', 'listen', 'listenDesc'],
      ['#/khatma', 'book', 'khatma', 'khatmaDesc'],
      ['#/bookmarks', 'bookmark', 'bookmarks', 'bookmarksDesc'],
      ['#/search', 'search', 'searchQuran', 'searchDesc'],
      ['#/downloads', 'download', 'downloadsManager', 'downloadsDesc']
    ]],
    ['moreFamily', 'g-blue', [
      ['#/family', 'hands', 'parentsPanel', 'parentsDesc'],
      ['#/learn', 'star', 'learn', 'learnDesc'],
      ['#/achievements', 'flag', 'achievements', 'achievementsDesc'],
      ['#/mosques', 'mosque', 'mosquesNearby', 'mosquesNearbyDesc']
    ]],
    ['moreTools', 'g-violet', [
      ['#/calendar', 'calendar', 'calendar', 'calendarDesc'],
      ['#/timetable', 'list', 'timetable', 'timetableDesc'],
      ['#/zakat', 'calc', 'zakat', 'zakatDesc'],
      ['#/converter', 'refresh', 'dateConverter', 'converterDesc']
    ]],
    ['moreApp', 'g-gray', [
      ['#/settings', 'settings', 'settings', 'settingsDesc'],
      ['#/settings?sec=general', 'globe', 'language', null, (LANGS.find(l => l.code === settings.lang) || {}).name],
      ['#/help', 'info', 'help', 'helpDesc'],
      ...(owner ? [['#/owner', 'sparkle', 'ownerPanel', 'ownerPanelDesc']] : [])
    ]]
  ];
  const me = family.active();
  const lv = levelOf((me.progress || {}).stars || 0);
  const u = account.user;
  const initial = u && u.name ? esc(u.name.trim().slice(0, 1).toUpperCase()) : '🙂';

  el.innerHTML = `<header class="topbar big"><h1>${esc(t('more'))}</h1></header>
    <div class="menu">
      <a class="profile-card" href="#/account">
        <span class="pc-av">${initial}</span>
        <span class="pc-text"><b>${esc(u ? u.name : t('guestUser'))}</b><small>${esc(u ? (u.email || t('childPhone')) : t('signInToSync'))}</small>
          <span class="pc-meta"><span class="lv-chip">${esc(t('levelShort'))} ${num(lv.level)}</span> ⭐ ${num((me.progress || {}).stars || 0)}${family.kids.length ? ` · ${esc(t('kidsCount', { n: num(family.kids.length) }))}` : ''}</span></span>
        ${icon('chev', 'flip-rtl pc-chev')}</a>
      <div class="search-box menu-search">${icon('search')}<input type="search" id="mn-q" placeholder="${esc(t('searchMenu'))}" autocomplete="off"></div>
      <div class="quick-row" id="mn-quick">${quick.map(([h, ic, k, c]) => `<a class="quick-tile ${c}" href="${h}"><span>${icon(ic)}</span><b>${esc(t(k))}</b></a>`).join('')}</div>
      <div id="mn-groups">${groups.map(([g, color, items]) => `<section class="menu-group" data-g="${g}"><h3 class="section-title">${esc(t(g))}</h3><div class="menu-list ${color}">${items.map(([h, ic, k, d, val]) =>
        `<a class="menu-row" href="${h}" data-q="${esc((t(k) + ' ' + (d ? t(d) : '')).toLowerCase())}"><span class="mr-ic">${icon(ic)}</span><span class="mr-text"><b>${esc(t(k))}</b>${d ? `<small>${esc(t(d))}</small>` : ''}</span>${val ? `<em class="mr-val">${esc(val)}</em>` : ''}${icon('chev', 'flip-rtl mr-chev')}</a>`).join('')}</div></section>`).join('')}</div>
      <p class="muted center tiny" id="mn-none" hidden>${esc(t('noResults'))}</p>
      <p class="tiny muted center pad-lg">${esc(t('installHint'))}<br>${esc(t('appName'))} · v6.2</p>
    </div>`;

  const q = el.querySelector('#mn-q');
  q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase();
    el.querySelector('#mn-quick').hidden = !!v;
    let any = false;
    el.querySelectorAll('.menu-group').forEach(g => {
      let n = 0;
      g.querySelectorAll('.menu-row').forEach(r => { const ok = !v || r.dataset.q.includes(v); r.hidden = !ok; if (ok) n++; });
      g.hidden = !n; if (n) any = true;
    });
    el.querySelector('#mn-none').hidden = any;
  });
}
