// "More" hub — every feature in one place
import { settings, esc, icon } from './util.js';
import { t } from './i18n.js';
import { account } from './auth.js';

export async function render(el) {
  await account.readyPromise;
  const groups = [
    ['moreMain', [
      ['#/account', 'globe', account.user ? 'account' : 'loginSignup', account.user ? 'accountDesc' : 'loginDesc'],
      ['#/settings', 'settings', 'settings', 'settingsDesc'],
      ['#/mosques', 'mosque', 'mosquesNearby', 'mosquesNearbyDesc'],
      ['#/help', 'info', 'help', 'helpDesc'],
      ...(account.isOwner() ? [['#/owner', 'sparkle', 'ownerPanel', 'ownerPanelDesc']] : [])
    ]],
    ['moreFamily', [
      ['#/family', 'hands', 'parentsPanel', 'parentsDesc'],
      ['#/learn', 'star', 'learn', 'learnDesc'],
      ['#/achievements', 'flag', 'achievements', 'achievementsDesc']
    ]],
    ['moreWorship', [
      ['#/athkar', 'sunrise', 'athkar', 'athkarDesc'],
      ['#/tasbih', 'beads', 'tasbih', 'tasbihDesc'],
      ['#/names', 'name', 'names99', 'namesDesc'],
      ['#/duas', 'hands', 'quranDuas', 'duasDesc']
    ]],
    ['moreQuran', [
      ['#/listen', 'headphones', 'listen', 'listenDesc'],
      ['#/khatma', 'book', 'khatma', 'khatmaDesc'],
      ['#/bookmarks', 'bookmark', 'bookmarks', 'bookmarksDesc'],
      ['#/search', 'search', 'searchQuran', 'searchDesc'],
      ['#/downloads', 'download', 'downloadsManager', 'downloadsDesc']
    ]],
    ['moreTools', [
      ['#/calendar', 'calendar', 'calendar', 'calendarDesc'],
      ['#/timetable', 'list', 'timetable', 'timetableDesc'],
      ['#/zakat', 'calc', 'zakat', 'zakatDesc'],
      ['#/converter', 'refresh', 'dateConverter', 'converterDesc']
    ]]
  ];
  el.innerHTML = `<header class="topbar big"><h1>${esc(t('more'))}</h1></header>
    ${groups.map(([g, items]) => `<h3 class="section-title">${esc(t(g))}</h3><div class="more-grid">${items.map(([h, ic, k, d]) => `<a class="more-item" href="${h}"><span class="mi-ic">${icon(ic)}</span><span><b>${esc(t(k))}</b><small class="muted">${esc(t(d))}</small></span></a>`).join('')}</div>`).join('')}
    <p class="tiny muted center pad-lg">${esc(t('installHint'))}</p>`;
}
