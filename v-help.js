// Help & FAQ: short, plain-language answers to the questions new users ask
import { esc, icon } from './util.js';
import { t } from './i18n.js';
import { header } from './v-settings.js';

const FAQ = [
  ['prayer', 'compass'], ['qibla', 'kaaba'], ['offline', 'wifi-off'], ['adhan', 'bell'], ['kids', 'hands'],
  ['link', 'pin'], ['tasmee', 'volume'], ['mosques', 'mosque'], ['privacy', 'check'], ['install', 'download']
];
export async function render(el) {
  el.innerHTML = `${header(t('help'), '#/more')}
    <section class="card center"><div class="big-ic">${icon('info')}</div><h2>${esc(t('helpTitle'))}</h2><p class="muted">${esc(t('helpIntro'))}</p></section>
    <section class="card list-card faq">${FAQ.map(([k, ic]) => `<details class="faq-item"><summary>${icon(ic)}<b>${esc(t('faq_q_' + k))}</b>${icon('chev', 'end')}</summary><p>${esc(t('faq_a_' + k))}</p></details>`).join('')}</section>
    <div class="row gap pad-x"><a class="btn ghost grow" href="#/settings">${icon('settings')} ${esc(t('settings'))}</a><a class="btn ghost grow" href="#/mosques">${icon('mosque')} ${esc(t('mosquesNearby'))}</a></div>`;
}
