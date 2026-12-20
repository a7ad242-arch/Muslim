// Settings + Downloads manager + location picker
import { settings, patchSetting, esc, icon, toast, sheet, num, fmtBytes, confirmSheet, store, allSettings, replaceSettings, DEVICE_TZ, fmtTime } from './util.js';
import { t, LANGS } from './i18n.js';
import { account } from './auth.js';
import { METHODS, defaultMethodFor } from './prayer.js';
import { CITIES, COUNTRY_NAMES } from './cities.js';
import { getPosition, buildLocation, cityToLocation, locationName } from './geo.js';
import { ADHAN_VOICES, playAdhan, stopAdhan, voiceUrl, requestNotifications, notifSupported, cacheVoices } from './adhan.js';
import { idb, storageEstimate } from './idb.js';
import { TRANSLATIONS, AYAH_RECITERS, isQuranDownloaded, downloadQuran, deleteQuran, isEditionDownloaded, downloadEdition, deleteEdition, TAFSIR } from './quran.js';
import { listDownloads, deleteCached, AUDIO_CACHE, isCached, downloadUrl } from './audio.js';
import { methodId, today, tz } from './times.js';
import { family } from './family.js';
import { langChoicesHtml, bindLangChoices } from './langpick.js';
import { SURAHS } from './surahs.js';

export function header(title, back = '#/more', extra = '') {
  return `<header class="topbar"><a class="icon-btn" href="${back}" aria-label="${esc(t('back'))}">${icon('back', 'flip-rtl')}</a><h1>${esc(title)}</h1><div class="topbar-actions">${extra}</div></header>`;
}

// ---------- location ----------
export async function requestGps() {
  toast(t('locating'), 8000);
  try {
    const p = await getPosition();
    const loc = await buildLocation(p.lat, p.lng, 'gps');
    settings.location = loc;
    toast(t('locationSet', { n: locationName(loc) }));
    return true;
  } catch (e) {
    const code = e && e.code;
    toast(code === 1 ? t('locationDenied') : t('locationFailed'), 6000);
    return false;
  }
}

export function openLocationPicker(onDone) {
  const lang = settings.lang;
  const s = sheet(`
    <h3 class="sheet-title">${esc(t('chooseCity'))}</h3>
    <div class="search-box">${icon('search')}<input type="search" id="lp-q" placeholder="${esc(t('searchCity'))}" autocomplete="off"></div>
    <button class="btn ghost block sm" id="lp-gps">${icon('pin')} ${esc(t('useMyLocation'))}</button>
    <div class="city-list" id="lp-list"></div>
    <details class="manual"><summary>${esc(t('manualCoords'))}</summary>
      <div class="grid2 mt"><label>${esc(t('latitude'))}<input type="number" step="any" id="lp-lat" placeholder="25.2048"></label>
      <label>${esc(t('longitude'))}<input type="number" step="any" id="lp-lng" placeholder="55.2708"></label></div>
      <label>${esc(t('placeName'))}<input type="text" id="lp-name" placeholder="${esc(t('placeName'))}"></label>
      <button class="btn primary block mt" id="lp-save">${esc(t('save'))}</button>
    </details>`, { className: 'tall' });
  const list = s.el.querySelector('#lp-list');
  const draw = (q = '') => {
    q = q.trim().toLowerCase();
    const items = CITIES.filter(c => !q || c[0].toLowerCase().includes(q) || c[1].includes(q) || (COUNTRY_NAMES[c[2]] || []).some(n => n.toLowerCase().includes(q)));
    list.innerHTML = items.map((c, i) => `<button class="city" data-i="${CITIES.indexOf(c)}"><b>${esc(lang === 'ar' ? c[1] : c[0])}</b><small>${esc((COUNTRY_NAMES[c[2]] || [c[2], c[2]])[lang === 'ar' ? 1 : 0])}</small></button>`).join('') || `<p class="muted center">${esc(t('noResults'))}</p>`;
  };
  draw();
  s.el.querySelector('#lp-q').addEventListener('input', e => draw(e.target.value));
  list.addEventListener('click', e => {
    const b = e.target.closest('.city'); if (!b) return;
    const c = CITIES[+b.dataset.i];
    settings.location = cityToLocation(c);
    toast(t('locationSet', { n: locationName(settings.location) }));
    s.close(); onDone && onDone();
  });
  s.el.querySelector('#lp-gps').onclick = async () => { if (await requestGps()) { s.close(); onDone && onDone(); } };
  s.el.querySelector('#lp-save').onclick = async () => {
    const lat = parseFloat(s.el.querySelector('#lp-lat').value), lng = parseFloat(s.el.querySelector('#lp-lng').value);
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) { toast(t('invalidCoords')); return; }
    const loc = await buildLocation(lat, lng, 'manual');
    const nm = s.el.querySelector('#lp-name').value.trim();
    if (nm) { loc.name = nm; loc.nameAr = nm; }
    settings.location = loc;
    s.close(); onDone && onDone();
  };
}

// ---------- view ----------
export async function render(el, ctx) {
  if (ctx.route === 'downloads') return renderDownloads(el);
  const L = settings.lang;
  const loc = settings.location;
  const mid = methodId();
  const autoMethod = loc ? defaultMethodFor(loc.cc, loc.tz) : 'mwl';
  const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(label)}</option>`;
  const T = today();

  const SECS = [
    ['setGroupApp', [['general', 'globe', 'general'], ['family', 'hands', 'familyOptional']]],
    ['setGroupPrayer', [['location', 'pin', 'location'], ['prayer', 'mosque', 'prayerCalc'], ['alerts', 'bell', 'alertsSounds']]],
    ['setGroupQuran', [['quran', 'book', 'quranSettings'], ['qibla', 'compass', 'qibla']]],
    ['setGroupData', [['backup', 'layers', 'backup'], ['about', 'info', 'about']]]
  ];
  const all = SECS.flatMap(g => g[1]);
  const sub = all.find(x => x[0] === ctx.query.sec);
  el.innerHTML = `
    ${sub ? header(t(sub[2]), '#/settings') : header(t('settings'), '#/more')}
    <div class="settings ${sub ? 'is-sub' : 'is-index'}" ${sub ? `data-sec="${sub[0]}"` : ''}>
      <a class="card set-sec account-row" href="#/account">${icon('globe')}<span><b>${esc(account.user ? account.user.name : t('loginSignup'))}</b><small class="muted">${esc(account.user ? account.user.email : t('loginDesc'))}</small></span>${icon('chev', 'flip-rtl end')}</a>
      <section class="card set-sec" id="sec-general">
        <h3>${icon('globe')} ${esc(t('general'))}</h3>
        <div class="set-col"><span>${esc(t('language'))}</span>${langChoicesHtml(settings.lang, true)}</div>
        <div class="set-row"><span>${esc(t('theme'))}</span>
          <div class="seg sm">${['auto', 'light', 'dark'].map(v => `<button data-set-theme="${v}" class="${settings.theme === v ? 'on' : ''}">${esc(t('theme_' + v))}</button>`).join('')}</div></div>
        <label class="set-row"><span>${esc(t('largeText'))}<small>${esc(t('largeTextDesc'))}</small></span><input type="checkbox" class="switch" data-bool="largeText" ${settings.largeText ? 'checked' : ''}></label>
        <label class="set-row"><span>${esc(t('time24'))}</span><input type="checkbox" class="switch" data-bool="time24" ${settings.time24 ? 'checked' : ''}></label>
        <label class="set-row"><span>${esc(t('keepAwake'))}<small>${esc(t('keepAwakeHint'))}</small></span><input type="checkbox" class="switch" data-bool="keepAwake" ${settings.keepAwake ? 'checked' : ''}></label>
      </section>

      <section class="card set-sec" id="sec-family">
        <h3>${icon('hands')} ${esc(t('familyOptional'))}</h3>
        <p class="tiny muted">${esc(t('familyOptionalDesc'))}</p>
        ${family.kids.length ? `<div class="kid-chips">${family.kids.map(k => `<a class="chip" href="#/family">${esc(k.avatar)} ${esc(k.name)}</a>`).join('')}</div>` : ''}
        <div class="row gap"><button class="btn primary grow" id="s-addkid">${icon('plus')} ${esc(t('addChild'))}</button>${family.kids.length ? `<a class="btn ghost grow" href="#/family">${esc(t('parentsPanel'))}</a>` : ''}</div>
      </section>

      <section class="card set-sec" id="sec-location">
        <h3>${icon('pin')} ${esc(t('location'))}</h3>
        <div class="loc-box">
          <b>${esc(loc ? locationName(loc) : t('notSet'))}</b>
          ${loc ? `<small class="muted">${num(loc.lat.toFixed(4))}°, ${num(loc.lng.toFixed(4))}° · ${esc(loc.tz || DEVICE_TZ)} · ${esc(t('src_' + (loc.source || 'city')))}</small>` : ''}
        </div>
        <div class="row gap"><button class="btn primary grow sm" id="s-gps">${icon('pin')} ${esc(t('updateGps'))}</button><button class="btn ghost grow sm" id="s-city">${icon('search')} ${esc(t('chooseCity'))}</button></div>
      </section>

      <section class="card set-sec" id="sec-prayer">
        <h3>${icon('mosque')} ${esc(t('prayerCalc'))}</h3>
        <label class="set-col"><span>${esc(t('calcMethod'))}</span>
          <select id="s-method">${opt('', t('autoMethod') + ' — ' + (METHODS[autoMethod].name[L] || METHODS[autoMethod].name.en), !settings.method)}
          ${Object.keys(METHODS).map(k => opt(k, METHODS[k].name[L] || METHODS[k].name.en, settings.method === k)).join('')}</select></label>
        <div class="grid2" id="s-custom" ${mid === 'custom' ? '' : 'hidden'}>
          <label>${esc(t('fajrAngle'))}<input type="number" step="0.1" id="s-fa" value="${settings.fajrAngle}"></label>
          <label>${esc(t('ishaAngle'))}<input type="number" step="0.1" id="s-ia" value="${settings.ishaAngle}"></label>
        </div>
        <label class="set-col"><span>${esc(t('asrMethod'))}</span>
          <select id="s-asr">${opt('standard', t('asrStandard'), settings.asr === 'standard')}${opt('hanafi', t('asrHanafi'), settings.asr === 'hanafi')}</select></label>
        <label class="set-col"><span>${esc(t('highLat'))}</span>
          <select id="s-hl">${['angle', 'middle', 'seventh', 'none'].map(v => opt(v, t('hl_' + v), settings.highLat === v)).join('')}</select></label>
        ${mid === 'makkah' ? `<label class="set-row"><span>${esc(t('ramadanIsha'))}</span><input type="checkbox" class="switch" data-bool="ramadanIsha120" ${settings.ramadanIsha120 ? 'checked' : ''}></label>` : ''}
        <h4>${esc(t('adjustMinutes'))} <small class="muted">${esc(t('adjustHint'))}</small></h4>
        <div class="adj-grid">${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => `
          <div class="adj"><span>${esc(t('p_' + p))}</span><div class="stepper" data-adj="${p}"><button data-d="-1" aria-label="${esc(t('decrease'))}">${icon('minus')}</button><b>${num(settings.adjust[p] || 0)}</b><button data-d="1" aria-label="${esc(t('increase'))}">${icon('plus')}</button></div><small class="muted">${T ? fmtTime(T[p], tz()) : ''}</small></div>`).join('')}</div>
        <h4>${esc(t('iqamaAfter'))}</h4>
        <div class="adj-grid">${['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumuah'].map(p => `
          <div class="adj"><span>${esc(t('p_' + p))}</span><div class="stepper" data-iq="${p}"><button data-d="-1" aria-label="${esc(t('decrease'))}">${icon('minus')}</button><b>${num(settings.iqama[p] ?? 0)}</b><button data-d="1" aria-label="${esc(t('increase'))}">${icon('plus')}</button></div><small class="muted">${esc(t('minutes'))}</small></div>`).join('')}</div>
        <div class="set-row"><span>${esc(t('hijriAdj'))}</span><div class="stepper" id="s-hadj"><button data-d="-1" aria-label="${esc(t('decrease'))}">${icon('minus')}</button><b>${num(settings.hijriAdj)}</b><button data-d="1" aria-label="${esc(t('increase'))}">${icon('plus')}</button></div></div>
      </section>

      <section class="card set-sec" id="sec-alerts">
        <h3>${icon('bell')} ${esc(t('alertsSounds'))}</h3>
        <div class="perm-row" id="s-perm"></div>
        <div class="notif-grid">${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => `<label class="chip-toggle"><input type="checkbox" data-notify="${p}" ${settings.notify[p] !== false && (p !== 'sunrise' || settings.notify.sunrise) ? 'checked' : ''}><span>${esc(t('p_' + p))}</span></label>`).join('')}</div>
        <label class="set-col"><span>${esc(t('adhanVoice'))}</span><div class="row gap"><select id="s-voice" class="grow">${Object.keys(ADHAN_VOICES).filter(k => !ADHAN_VOICES[k].fajr).map(k => opt(k, ADHAN_VOICES[k][L] || ADHAN_VOICES[k].en, settings.adhanVoice === k)).join('')}</select><button class="icon-btn bordered" data-preview="adhan" aria-label="preview">${icon('play')}</button></div></label>
        <label class="set-col"><span>${esc(t('fajrVoice'))}</span><div class="row gap"><select id="s-fvoice" class="grow">${Object.keys(ADHAN_VOICES).map(k => opt(k, ADHAN_VOICES[k][L] || ADHAN_VOICES[k].en, settings.fajrVoice === k)).join('')}</select><button class="icon-btn bordered" data-preview="fajr" aria-label="preview">${icon('play')}</button></div></label>
        <div class="set-col" id="s-custom-wrap"><span>${esc(t('customSound'))} <small class="muted" id="s-custom-state"></small></span><input type="file" accept="audio/*" id="s-custom-file"></div>
        <label class="set-col"><span>${esc(t('volume'))} <small class="muted" id="s-vol-v">${num(Math.round(settings.adhanVolume * 100))}%</small></span><input type="range" min="0" max="1" step="0.05" value="${settings.adhanVolume}" id="s-vol"></label>
        <label class="set-col"><span>${esc(t('preReminder'))}</span><select id="s-pre">${[0, 5, 10, 15, 20, 30].map(v => opt(v, v ? t('minBefore', { m: num(v) }) : t('off'), +settings.preReminder === v)).join('')}</select></label>
        <label class="set-row"><span>${esc(t('iqamaAlert'))}</span><input type="checkbox" class="switch" data-bool="iqamaAlert" ${settings.iqamaAlert ? 'checked' : ''}></label>
        <label class="set-row"><span>${esc(t('athkarReminder'))}</span><input type="checkbox" class="switch" data-bool="athkarReminder" ${settings.athkarReminder ? 'checked' : ''}></label>
        <label class="set-row"><span>${esc(t('kahfReminder'))}</span><input type="checkbox" class="switch" data-bool="fridayKahf" ${settings.fridayKahf ? 'checked' : ''}></label>
        <button class="btn ghost block sm" id="s-test">${icon('volume')} ${esc(t('testAlert'))}</button>
        <p class="tiny muted">${esc(t('alertsNote'))}</p>
      </section>

      <section class="card set-sec" id="sec-quran">
        <h3>${icon('book')} ${esc(t('quranSettings'))}</h3>
        <label class="set-row"><span>${esc(t('showTranslation'))}</span><input type="checkbox" class="switch" data-bool="showTranslation" ${settings.showTranslation ? 'checked' : ''}></label>
        <label class="set-col"><span>${esc(t('translation'))}</span><select id="s-tr">${TRANSLATIONS.map(x => opt(x.id, x.name, settings.translation === x.id)).join('')}</select></label>
        <label class="set-col"><span>${esc(t('quranFont'))}</span><select id="s-font">${[['amiri', 'Amiri Quran'], ['scheherazade', 'Scheherazade New'], ['naskh', 'Noto Naskh Arabic'], ['system', t('systemFont')]].map(([v, n]) => opt(v, n, settings.quranFont === v)).join('')}</select></label>
        <label class="set-col"><span>${esc(t('fontSize'))} <small class="muted" id="s-fs-v">${num(settings.quranSize)}</small></span><input type="range" min="20" max="48" step="1" value="${settings.quranSize}" id="s-fs"></label>
        <p class="quran-text preview-text" id="s-fs-prev" style="font-size:${settings.quranSize}px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
        <label class="set-col"><span>${esc(t('ayahReciter'))}</span><select id="s-ar">${AYAH_RECITERS.map(r => opt(r.id, r[L] || r.en, settings.ayahReciter === r.id)).join('')}</select></label>
        <a class="btn ghost block sm" href="#/downloads">${icon('download')} ${esc(t('downloadsManager'))}</a>
      </section>

      <section class="card set-sec" id="sec-qibla">
        <h3>${icon('compass')} ${esc(t('qibla'))}</h3>
        <div class="set-row"><span>${esc(t('compassOffset'))}<small>${esc(t('compassOffsetHint'))}</small></span><div class="stepper" id="s-coff"><button data-d="-1" aria-label="${esc(t('decrease'))}">${icon('minus')}</button><b>${num(settings.compassOffset)}°</b><button data-d="1" aria-label="${esc(t('increase'))}">${icon('plus')}</button></div></div>
      </section>

      <section class="card set-sec" id="sec-backup">
        <h3>${icon('layers')} ${esc(t('backup'))}</h3>
        <div class="row gap"><button class="btn ghost grow sm" id="s-export">${icon('download')} ${esc(t('exportData'))}</button><label class="btn ghost grow sm">${icon('refresh')} ${esc(t('importData'))}<input type="file" accept="application/json" id="s-import" hidden></label></div>
        <button class="btn danger block sm mt" id="s-reset">${icon('trash')} ${esc(t('resetApp'))}</button>
      </section>

      <section class="card set-sec about" id="sec-about">
        <img src="icon-192.png" alt="" width="56" height="56">
        <div><b>${esc(t('appName'))}</b> <small class="muted">v6.0</small><p class="tiny muted">${esc(t('aboutText'))}</p></div>
      </section>
    </div>`;

  const $ = s => el.querySelector(s);
  const rerender = () => render(el, ctx);

  if (sub) {
    el.querySelectorAll('.settings > .set-sec').forEach(x => { x.hidden = x.id !== 'sec-' + sub[0]; });
    window.scrollTo(0, 0);
  } else {
    // the settings menu: one clear row per section with a short summary of the current value
    const lang = (LANGS.find(l => l.code === settings.lang) || {}).name || '';
    const method = (el.querySelector('#s-method option:checked') || {}).textContent || '';
    const summary = {
      general: `${lang} · ${t('theme_' + settings.theme)}`,
      family: family.kids.length ? t('kidsCount', { n: num(family.kids.length) }) : t('noKidsYet'),
      location: settings.location ? settings.location.name : t('notSet'),
      prayer: (() => { const parts = method.split('—').map(x => x.trim()); return (parts[0] === t('autoMethod') && parts[1] ? parts[1] : parts[0]).split('(')[0].trim(); })(),
      alerts: t('setDesc_alerts'), quran: t('setDesc_quran'), qibla: t('setDesc_qibla'), backup: t('setDesc_backup'), about: t('appName')
    };
    el.querySelectorAll('.settings > .set-sec').forEach(x => { if (x.id && x.id.startsWith('sec-')) x.hidden = true; });
    const menu = document.createElement('div');
    menu.className = 'set-menu';
    menu.innerHTML = SECS.map(([g, items]) => `<h3 class="section-title">${esc(t(g))}</h3><div class="menu-list">${items.map(([id, ic, k]) =>
      `<a class="menu-row" href="#/settings?sec=${id}"><span class="mr-ic ic-${id}">${icon(ic)}</span><span class="mr-text"><b>${esc(t(k))}</b><small>${esc(summary[id] || '')}</small></span>${icon('chev', 'flip-rtl mr-chev')}</a>`).join('')}</div>`).join('');
    el.querySelector('.settings').appendChild(menu);
  }

  bindLangChoices(el, () => rerender());
  el.querySelectorAll('[data-set-theme]').forEach(b => b.onclick = () => { settings.theme = b.dataset.setTheme; rerender(); });
  const ak = el.querySelector('#s-addkid');
  if (ak) ak.onclick = async () => { const { quickAddKid } = await import('./v-family.js'); quickAddKid(() => setTimeout(() => render(el, ctx), 200)); };
  el.querySelectorAll('[data-bool]').forEach(c => c.onchange = () => { settings[c.dataset.bool] = c.checked; if (c.dataset.bool === 'showTranslation' && c.checked) downloadEdition(settings.translation).catch(() => { }); });
  $('#s-gps').onclick = async () => { if (await requestGps()) rerender(); };
  $('#s-city').onclick = () => openLocationPicker(rerender);
  $('#s-method').onchange = e => { settings.method = e.target.value || null; rerender(); };
  $('#s-fa') && ($('#s-fa').onchange = e => { settings.fajrAngle = +e.target.value || 18; });
  $('#s-ia') && ($('#s-ia').onchange = e => { settings.ishaAngle = +e.target.value || 17; });
  $('#s-asr').onchange = e => { settings.asr = e.target.value; };
  $('#s-hl').onchange = e => { settings.highLat = e.target.value; };

  const stepper = (box, get, set, min, max) => box.querySelectorAll('button').forEach(b => b.onclick = () => {
    const v = Math.max(min, Math.min(max, get() + +b.dataset.d)); set(v); box.querySelector('b').textContent = box.id === 's-coff' ? num(v) + '°' : num(v);
  });
  el.querySelectorAll('[data-adj]').forEach(box => {
    const p = box.dataset.adj;
    stepper(box, () => settings.adjust[p] || 0, v => { patchSetting('adjust', { [p]: v }); const T2 = today(); const sm = box.parentElement.querySelector('small'); if (T2 && sm) sm.textContent = fmtTime(T2[p], tz()); }, -60, 60);
  });
  el.querySelectorAll('[data-iq]').forEach(box => { const p = box.dataset.iq; stepper(box, () => settings.iqama[p] ?? 0, v => patchSetting('iqama', { [p]: v }), 0, 90); });
  stepper($('#s-hadj'), () => settings.hijriAdj, v => { settings.hijriAdj = v; }, -3, 3);
  stepper($('#s-coff'), () => settings.compassOffset, v => { settings.compassOffset = v; }, -30, 30);

  // permissions
  const perm = $('#s-perm');
  const drawPerm = () => {
    if (!notifSupported()) { perm.innerHTML = `<p class="tiny muted">${esc(t('notifUnsupported'))}</p>`; return; }
    const st = Notification.permission;
    perm.innerHTML = st === 'granted' ? `<span class="badge ok">${icon('check')} ${esc(t('notifGranted'))}</span>`
      : `<span class="badge warn">${esc(st === 'denied' ? t('notifDenied') : t('notifDefault'))}</span>${st === 'default' ? `<button class="btn sm primary" id="s-np">${esc(t('allow'))}</button>` : ''}`;
    const b = perm.querySelector('#s-np'); if (b) b.onclick = async () => { await requestNotifications(); drawPerm(); };
  };
  drawPerm();
  el.querySelectorAll('[data-notify]').forEach(c => c.onchange = () => patchSetting('notify', { [c.dataset.notify]: c.checked }));
  $('#s-voice').onchange = e => { settings.adhanVoice = e.target.value; updateCustom(); };
  $('#s-fvoice').onchange = e => { settings.fajrVoice = e.target.value; updateCustom(); };
  let previewing = false;
  el.querySelectorAll('[data-preview]').forEach(b => b.onclick = async () => {
    if (previewing) { stopAdhan(); previewing = false; el.querySelectorAll('[data-preview]').forEach(x => x.innerHTML = icon('play')); return; }
    previewing = true; b.innerHTML = icon('stop');
    await playAdhan(b.dataset.preview === 'fajr' ? 'fajr' : 'dhuhr');
  });
  const updateCustom = async () => {
    const need = settings.adhanVoice === 'custom' || settings.fajrVoice === 'custom';
    $('#s-custom-wrap').hidden = !need;
    const blob = await idb.get('customAdhan');
    $('#s-custom-state').textContent = blob ? '✓ ' + t('customSaved') : '';
  };
  updateCustom();
  $('#s-custom-file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 25 * 1048576) { toast(t('fileTooBig')); return; }
    await idb.set('customAdhan', f); toast(t('customSaved')); updateCustom();
  };
  $('#s-vol').oninput = e => { settings.adhanVolume = +e.target.value; $('#s-vol-v').textContent = num(Math.round(e.target.value * 100)) + '%'; };
  $('#s-pre').onchange = e => { settings.preReminder = +e.target.value; };
  $('#s-test').onclick = async () => {
    const { notify } = await import('./adhan.js');
    if (notifSupported() && Notification.permission === 'default') await requestNotifications();
    notify(t('adhanNowTitle', { p: t('p_dhuhr') }), t('testBody'), 'test');
    playAdhan('dhuhr');
    const s = sheet(`<div class="alert-card is-adhan"><div class="alert-icon">${icon('volume')}</div><h3>${esc(t('testAlert'))}</h3><button class="btn primary block" data-close>${icon('stop')} ${esc(t('stopAdhan'))}</button></div>`, { onClose: stopAdhan });
  };

  // quran
  $('#s-tr').onchange = e => { settings.translation = e.target.value; if (settings.showTranslation) downloadEdition(e.target.value).catch(() => { }); };
  $('#s-font').onchange = e => { settings.quranFont = e.target.value; document.documentElement.dataset.qfont = e.target.value; };
  $('#s-fs').oninput = e => { settings.quranSize = +e.target.value; $('#s-fs-v').textContent = num(e.target.value); $('#s-fs-prev').style.fontSize = e.target.value + 'px'; };
  $('#s-ar').onchange = e => { settings.ayahReciter = e.target.value; };

  // backup
  $('#s-export').onclick = () => {
    const data = { settings: allSettings(), bookmarks: store.get('bookmarks', []), lastRead: store.get('lastRead', null), khatma: store.get('khatma', null), tasbih: store.get('tasbih', null), exportedAt: new Date().toISOString() };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'muslim-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('#s-import').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.settings) replaceSettings(d.settings);
      for (const k of ['bookmarks', 'lastRead', 'khatma', 'tasbih']) if (d[k] != null) store.set(k, d[k]);
      toast(t('imported')); rerender();
    } catch (er) { toast(t('importError')); }
  };
  $('#s-reset').onclick = async () => {
    if (!(await confirmSheet(t('resetApp'), t('resetConfirm'), t('reset'), t('cancel')))) return;
    try { localStorage.clear(); await idb.clear(); const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); } catch (er) { }
    location.href = location.pathname;
  };
}

// ---------- downloads manager ----------
async function renderDownloads(el) {
  el.innerHTML = `${header(t('downloadsManager'), '#/settings')}<div class="settings" id="dl"><div class="loader"></div></div>`;
  const box = el.querySelector('#dl');
  const draw = async () => {
    const q = await isQuranDownloaded();
    const tr = await isEditionDownloaded(settings.translation);
    const tf = await isEditionDownloaded(TAFSIR);
    const audio = await listDownloads();
    const est = await storageEstimate();
    const reciterFiles = audio.filter(a => /\.mp3/i.test(a.url));
    const total = reciterFiles.reduce((n, a) => n + (a.size || 0), 0);
    const trName = (TRANSLATIONS.find(x => x.id === settings.translation) || {}).name || settings.translation;
    const item = (id, title, sub, ok) => `<div class="dl-item"><div>${icon(ok ? 'check' : 'download', ok ? 'ok' : '')}<span><b>${esc(title)}</b><small class="muted">${esc(sub)}</small></span></div>
      ${ok ? `<button class="icon-btn" data-del="${id}" aria-label="${esc(t('delete'))}">${icon('trash')}</button>` : `<button class="btn sm primary" data-dl="${id}">${esc(t('download'))}</button>`}</div>`;
    box.innerHTML = `
      <section class="card set-sec">
        <h3>${icon('book')} ${esc(t('quranText'))}</h3>
        ${item('quran', t('quranArabic'), q ? t('availableOffline') : t('notDownloaded'), q)}
        ${item('tr', trName, tr ? t('availableOffline') : t('notDownloaded'), tr)}
        ${item('tafsir', t('tafsirMuyassar'), tf ? t('availableOffline') : t('notDownloaded'), tf)}
        <div class="progress" id="dl-prog" hidden><i></i></div>
      </section>
      <section class="card set-sec">
        <h3>${icon('headphones')} ${esc(t('audioDownloads'))} <small class="muted">${fmtBytes(total)}</small></h3>
        ${reciterFiles.length ? reciterFiles.map(a => `<div class="dl-item"><div>${icon('headphones')}<span><b>${esc(describeAudio(a.url))}</b><small class="muted">${a.size ? fmtBytes(a.size) : ''}</small></span></div><button class="icon-btn" aria-label="${esc(t('delete'))}" data-delurl="${esc(a.url)}">${icon('trash')}</button></div>`).join('') : `<p class="muted tiny">${esc(t('noAudioDownloads'))}</p>`}
        <a class="btn ghost block sm" href="#/listen">${icon('download')} ${esc(t('downloadRecitations'))}</a>
      </section>
      ${est ? `<p class="tiny muted center">${esc(t('storageUsed'))}: ${fmtBytes(est.usage)} / ${fmtBytes(est.quota)}</p>` : ''}`;
    const prog = box.querySelector('#dl-prog');
    const onP = p => { prog.hidden = false; prog.firstElementChild.style.width = Math.round(p * 100) + '%'; };
    box.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => {
      if (!navigator.onLine) { toast(t('needInternet')); return; }
      b.disabled = true; b.textContent = t('downloading');
      try {
        if (b.dataset.dl === 'quran') await downloadQuran(onP);
        if (b.dataset.dl === 'tr') await downloadEdition(settings.translation, onP);
        if (b.dataset.dl === 'tafsir') await downloadEdition(TAFSIR, onP);
        toast(t('downloadDone'));
      } catch (e) { toast(t('downloadFailed')); }
      draw();
    });
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!(await confirmSheet(t('delete'), t('deleteConfirm'), t('delete'), t('cancel')))) return;
      if (b.dataset.del === 'quran') await deleteQuran();
      if (b.dataset.del === 'tr') await deleteEdition(settings.translation);
      if (b.dataset.del === 'tafsir') await deleteEdition(TAFSIR);
      draw();
    });
    box.querySelectorAll('[data-delurl]').forEach(b => b.onclick = async () => { await deleteCached(b.dataset.delurl); draw(); });
  };
  draw();
}

function describeAudio(url) {
  const m = url.match(/\/(\d{3})\.mp3$/);
  const L = settings.lang;
  const recs = store.get('reciters', null);
  const list = (recs && recs.list) || [];
  const base = url.replace(/\d{3}\.mp3$/, '');
  const r = list.find(x => x.server === base) || (settings.reciter && settings.reciter.server === base ? settings.reciter : null);
  if (m) {
    const s = +m[1];
    return `${L === 'ar' ? SURAHS[s - 1][0] : SURAHS[s - 1][1]}${r ? ' — ' + (L === 'ar' ? r.nameAr : r.name) : ''}`;
  }
  if (/Athan/i.test(url)) return t('adhanSound') + ' — ' + decodeURIComponent(url.split('/').pop()).replace(/\.mp3$/i, '');
  return decodeURIComponent(url.split('/').pop());
}
