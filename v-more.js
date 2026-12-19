// "More" hub — every feature in one place
import { settings, esc, icon } from './util.js';
import { t } from './i18n.js';
import { account } from './auth.js';

export async function render(el) {
  await account.readyPromise;
  const items = [
    ['#/account', 'globe', account.user ? 'account' : 'loginSignup', account.user ? 'accountDesc' : 'loginDesc'],
    ['#/family', 'hands', 'parentsPanel', 'parentsDesc'],
    ...(account.isOwner() ? [['#/owner', 'settings', 'ownerPanel', 'ownerPanelDesc']] : []),
    ['#/athkar', 'beads', 'athkar', 'athkarDesc'],
    ['#/learn', 'star', 'learn', 'learnDesc'],
    ['#/listen', 'headphones', 'listen', 'listenDesc'],
    ['#/tasbih', 'beads', 'tasbih', 'tasbihDesc'],
    ['#/names', 'name', 'names99', 'namesDesc'],
    ['#/duas', 'hands', 'quranDuas', 'duasDesc'],
    ['#/calendar', 'calendar', 'calendar', 'calendarDesc'],
    ['#/timetable', 'list', 'timetable', 'timetableDesc'],
    ['#/khatma', 'flag', 'khatma', 'khatmaDesc'],
    ['#/zakat', 'calc', 'zakat', 'zakatDesc'],
    ['#/converter', 'refresh', 'dateConverter', 'converterDesc'],
    ['#/bookmarks', 'bookmark', 'bookmarks', 'bookmarksDesc'],
    ['#/search', 'search', 'searchQuran', 'searchDesc'],
    ['#/downloads', 'download', 'downloadsManager', 'downloadsDesc'],
    ['#/settings', 'settings', 'settings', 'settingsDesc']
  ];
  el.innerHTML = `<header class="topbar big"><h1>${esc(t('more'))}</h1></header>
    <div class="more-grid">${items.map(([h, ic, k, d]) => `<a class="more-item" href="${h}"><span class="mi-ic">${icon(ic)}</span><span><b>${esc(t(k))}</b><small class="muted">${esc(t(d))}</small></span></a>`).join('')}
    <a class="more-item" href="#/mosques"><span class="mi-ic">${icon('mosque')}</span><span><b>${esc(t('mosqueMap'))}</b><small class="muted">${esc(t('mosqueMapDesc'))}</small></span></a>
    </div>
    <p class="tiny muted center pad-lg">${esc(t('installHint'))}</p>`;
}
