// Home: next prayer countdown, Adhan & Iqama table, Hijri date, quick actions
import { settings, patchSetting, esc, icon, fmtTime, fmtDate, fmtCountdown, num, store, toast } from './util.js';
import { t } from './i18n.js';
import { prayerStatus, tz, methodId } from './times.js';
import { PRAYERS, METHODS } from './prayer.js';
import { hijriString } from './hijri.js';
import { locationName } from './geo.js';
import { ayahOfDay } from './quran.js';
import { SURAHS } from './surahs.js';
import { requestNotifications, notifSupported } from './adhan.js';
import { HADITHS } from './hadith.js';
import { family, todayStr } from './family.js';
import { account } from './auth.js';
import { ADHAN_PRAYERS } from './prayer.js';

const P_ICON = { fajr: 'moon', sunrise: 'sunrise', dhuhr: 'sun', asr: 'sun', maghrib: 'sunset', isha: 'moon' };

export async function render(el) {
  if (!settings.location) {
    el.innerHTML = `
      <header class="hero hero-empty">
        <div class="hero-pattern"></div>
        <div class="brand"><img src="icon-192.png" alt=""><div><h1>${esc(t('appName'))}</h1><small>${esc(t('tagline'))}</small></div></div>
      </header>
      <section class="card center pad-lg">
        <div class="big-ic">${icon('pin')}</div>
        <h2>${esc(t('needLocation'))}</h2>
        <p class="muted">${esc(t('needLocationBody'))}</p>
        <button class="btn primary block mt" id="h-gps">${icon('pin')} ${esc(t('enableLocation'))}</button>
        <button class="btn ghost block" id="h-city">${icon('search')} ${esc(t('chooseCity'))}</button>
      </section>`;
    const { requestGps, openLocationPicker } = await import('./v-settings.js');
    el.querySelector('#h-gps').onclick = async () => { if (await requestGps()) location.reload(); };
    el.querySelector('#h-city').onclick = () => openLocationPicker(() => location.reload());
    return;
  }

  const lastRead = store.get('lastRead', null);
  el.innerHTML = `
    <header class="hero">
      <div class="hero-pattern"></div>
      <div class="hero-top">
        <a class="loc-chip" href="#/settings?sec=location">${icon('pin')}<span>${esc(locationName(settings.location))}</span></a>
        <a class="icon-btn on-dark" href="#/settings" aria-label="${esc(t('settings'))}">${icon('settings')}</a>
      </div>
      <div class="hero-dates"><div id="h-hijri" class="hijri"></div><div id="h-greg" class="greg"></div></div>
      <div class="next-wrap">
        <div class="ring"><svg viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="54"/><circle id="h-ring" class="ring-fg" cx="60" cy="60" r="54" stroke-dasharray="339.3" stroke-dashoffset="339.3"/></svg>
          <div class="ring-in"><small id="h-next-label"></small><b id="h-next-name"></b><span id="h-next-time"></span></div></div>
        <div class="next-info">
          <div class="countdown" id="h-count">--:--:--</div>
          <div class="muted-light" id="h-count-label"></div>
          <div class="iqama-pill" id="h-iqama" hidden></div>
        </div>
      </div>
      <div class="now-clock" id="h-clock"></div>
    </header>

    <div id="h-ann"></div>
    <section class="card prayers" id="h-prayers"></section>
    <div class="method-note"><a href="#/settings?sec=prayer">${icon('info')} <span id="h-method"></span></a></div>

    <section class="card ramadan" id="h-ramadan" hidden></section>

    <section class="quick-grid">
      <a href="#/qibla" class="quick">${icon('kaaba')}<span>${esc(t('qibla'))}</span></a>
      <a href="${lastRead ? `#/read/${lastRead.s}?a=${lastRead.a}` : '#/quran'}" class="quick">${icon('book')}<span>${esc(lastRead ? t('continueReading') : t('quran'))}</span></a>
      <a href="#/athkar/${isMorning() ? 'morning' : 'evening'}" class="quick">${icon(isMorning() ? 'sunrise' : 'sunset')}<span>${esc(isMorning() ? t('morningAthkar') : t('eveningAthkar'))}</span></a>
      <a href="#/tasbih" class="quick">${icon('beads')}<span>${esc(t('tasbih'))}</span></a>
      <a href="#/listen" class="quick">${icon('headphones')}<span>${esc(t('listen'))}</span></a>
      <a href="#/mosques" class="quick">${icon('mosque')}<span>${esc(t('mosqueMapShort'))}</span></a>
      <a href="#/learn" class="quick">${icon('star')}<span>${esc(t('learn'))}</span></a>
      <a href="#/family" class="quick">${icon('hands')}<span>${esc(t('parentsPanel'))}</span></a>
    </section>

    <section class="card tracker" id="h-track"></section>
    <section class="card night-card" id="h-night"></section>
    <section class="card ayah-day" id="h-ayah"></section>
    <section class="card ayah-day" id="h-hadith"></section>
    <div id="h-notif"></div>
  `;

  function isMorning() {
    const st = prayerStatus(); if (!st) return true;
    const now = Date.now(); return now < st.today.asr && now > st.today.fajr - 3600000;
  }

  const prayersEl = el.querySelector('#h-prayers');
  const ring = el.querySelector('#h-ring');
  let lastDayKey = '';

  function renderTable(st) {
    const T = st.today;
    const now = Date.now();
    const rows = PRAYERS.map(p => {
      const isNext = st.next && st.next.p === p && st.next.T === T;
      const isCur = !!(st.current && st.current.T === T && st.current.p === p);
      const label = t('p_' + (p === 'dhuhr' && T.friday ? 'jumuah' : p));
      const hasIqama = p !== 'sunrise';
      const on = settings.notify[p] !== false;
      return `<div class="prow ${isNext ? 'next' : ''} ${isCur ? 'current' : ''} ${now > T[p] && !isCur && !isNext ? 'past' : ''}">
        <span class="p-ic">${icon(P_ICON[p])}</span>
        <span class="p-name">${esc(label)}</span>
        <span class="p-time">${fmtTime(T[p], tz())}</span>
        <span class="p-iq">${hasIqama ? fmtTime(T.iqama[p], tz()) : '<i class="muted">—</i>'}</span>
        <button class="p-bell ${on ? 'on' : ''}" data-p="${p}" aria-label="${esc(t('notifications'))}">${icon(on ? 'bell' : 'bell-off')}</button>
      </div>`;
    }).join('');
    prayersEl.innerHTML = `<div class="prow head"><span></span><span>${esc(t('prayer'))}</span><span>${esc(t('adhan'))}</span><span>${esc(t('iqama'))}</span><span></span></div>${rows}`;
    prayersEl.querySelectorAll('.p-bell').forEach(b => b.onclick = async () => {
      const p = b.dataset.p;
      const on = settings.notify[p] === false;
      patchSetting('notify', { [p]: on });
      if (on && notifSupported() && Notification.permission === 'default') await requestNotifications();
      toast(on ? t('alertOn', { p: t('p_' + p) }) : t('alertOff', { p: t('p_' + p) }));
      renderTable(prayerStatus());
    });
    el.querySelector('#h-method').textContent = (METHODS[methodId()].name[settings.lang] || METHODS[methodId()].name.en) + ' · ' + (settings.asr === 'hanafi' ? t('asrHanafi') : t('asrStandard'));

    // night card
    el.querySelector('#h-night').innerHTML = `
      <div class="mini-times">
        <div>${icon('moon')}<small>${esc(t('imsak'))}</small><b>${fmtTime(T.imsak, tz())}</b></div>
        <div>${icon('sunrise')}<small>${esc(t('p_sunrise'))}</small><b>${fmtTime(T.sunrise, tz())}</b></div>
        <div>${icon('clock')}<small>${esc(t('midnight'))}</small><b>${fmtTime(T.midnight, tz())}</b></div>
        <div>${icon('star')}<small>${esc(t('lastThird'))}</small><b>${fmtTime(T.lastThird, tz())}</b></div>
      </div>`;

    // ramadan card
    const rc = el.querySelector('#h-ramadan');
    if (T.ramadan) {
      rc.hidden = false;
      rc.innerHTML = `<h3>${icon('moon')} ${esc(t('ramadanKareem'))}</h3>
        <div class="mini-times two"><div><small>${esc(t('suhoorEnds'))}</small><b>${fmtTime(T.fajr, tz())}</b></div><div><small>${esc(t('iftar'))}</small><b>${fmtTime(T.maghrib, tz())}</b></div></div>
        <div class="muted center" id="h-iftar-count"></div>`;
    } else rc.hidden = true;
  }

  function update() {
    const st = prayerStatus();
    if (!st) return;
    const now = Date.now();
    const T = st.today;
    const dayKey = `${T.ymd.y}-${T.ymd.m}-${T.ymd.d}-${st.next && st.next.p}-${st.pendingIqama ? 1 : 0}`;
    if (dayKey !== lastDayKey) {
      lastDayKey = dayKey;
      renderTable(st);
      el.querySelector('#h-hijri').textContent = hijriString(T.hijri);
      el.querySelector('#h-greg').textContent = fmtDate(now, tz());
    }
    el.querySelector('#h-clock').textContent = fmtTime(now, tz()).replace(/(\d)(\s?[AP]M)/i, '$1$2');
    const nx = st.next;
    if (nx) {
      const label = t('p_' + (nx.p === 'dhuhr' && nx.T.friday ? 'jumuah' : nx.p));
      el.querySelector('#h-next-label').textContent = t('nextPrayer');
      el.querySelector('#h-next-name').textContent = label;
      el.querySelector('#h-next-time').textContent = fmtTime(nx.ts, tz());
      el.querySelector('#h-count').textContent = fmtCountdown(nx.ts - now);
      el.querySelector('#h-count-label').textContent = t('untilAdhan', { p: label });
      const startTs = st.current ? st.current.ts : nx.ts - 6 * 3600000;
      const frac = Math.min(1, Math.max(0, (now - startTs) / (nx.ts - startTs)));
      ring.style.strokeDashoffset = (339.3 * (1 - frac)).toFixed(1);
    }
    const iq = el.querySelector('#h-iqama');
    if (st.pendingIqama) {
      iq.hidden = false;
      iq.innerHTML = `${icon('clock')} ${esc(t('iqamaIn', { p: t('p_' + (st.pendingIqama.p === 'dhuhr' && st.pendingIqama.T.friday ? 'jumuah' : st.pendingIqama.p)) }))} <b>${fmtCountdown(st.pendingIqama.iqama - now)}</b>`;
    } else iq.hidden = true;
    const ic = el.querySelector('#h-iftar-count');
    if (ic && T.ramadan) {
      if (now < T.fajr) ic.textContent = t('suhoorLeft') + ' ' + fmtCountdown(T.fajr - now);
      else if (now < T.maghrib) ic.textContent = t('iftarLeft') + ' ' + fmtCountdown(T.maghrib - now);
      else ic.textContent = t('fastComplete');
    }
  }
  update();
  const onClock = () => update();
  window.addEventListener('clock', onClock);

  // ayah of the day
  const dayIdx = Math.floor(Date.now() / 864e5);
  ayahOfDay(dayIdx).then(a => {
    const box = el.querySelector('#h-ayah');
    if (!box) return;
    if (!a.text) { box.remove(); return; }
    box.innerHTML = `<div class="card-head">${icon('sparkle')} <b>${esc(t('ayahOfDay'))}</b></div>
      <p class="quran-text sm">${esc(a.text)}</p>
      <a class="link" href="#/read/${a.s}?a=${a.a}">${esc(settings.lang === 'ar' ? SURAHS[a.s - 1][0] : SURAHS[a.s - 1][1])} · ${num(a.a)} ${icon('chev', 'flip')}</a>`;
  });

  // prayer tracker for the active profile
  const drawTracker = () => {
    const box = el.querySelector('#h-track'); if (!box) return;
    const st = prayerStatus(); if (!st) return;
    const act = family.active();
    const day = ((act.progress || {}).prayers || {})[todayStr()] || {};
    const done = ADHAN_PRAYERS.filter(p => day[p]).length;
    box.innerHTML = `<div class="card-head">${icon('check')} <b>${esc(t('prayerTracker'))}</b><button class="profile-chip sm" id="h-prof"><span>${esc(act.avatar || '🙂')}</span><b>${esc(act.name || t('me'))}</b></button></div>
      <div class="track-row">${ADHAN_PRAYERS.map(p => {
        const can = Date.now() >= st.today[p];
        return `<button class="track ${day[p] ? 'on' : ''}" data-p="${p}" ${can || day[p] ? '' : 'disabled'}><span>${day[p] ? '✓' : ''}</span><small>${esc(t('p_' + (p === 'dhuhr' && st.today.friday ? 'jumuah' : p)))}</small></button>`;
      }).join('')}</div>
      <small class="muted">${esc(t('prayedToday', { n: num(done) }))}</small>`;
    box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => family.togglePrayer(b.dataset.p));
    box.querySelector('#h-prof').onclick = async () => (await import('./v-family.js')).openProfileSwitcher();
  };
  drawTracker();
  const onFam = () => drawTracker();
  family.addEventListener('change', onFam);
  let trackerMin = -1;

  // announcements from the owner
  account.readyPromise.then(() => account.listShared('announcements')).then(list => {
    const box = el.querySelector('#h-ann'); if (!box || !list) return;
    const dismissed = store.get('annDismissed', []);
    const a = list.find(x => !dismissed.includes(x.id));
    if (!a) return;
    box.innerHTML = `<section class="card announce"><div>${icon('bell')}</div><div class="grow"><b>${esc(a.title)}</b>${a.body ? `<p>${esc(a.body)}</p>` : ''}</div><button class="icon-btn sm" id="ann-x">${icon('close')}</button></section>`;
    box.querySelector('#ann-x').onclick = () => { store.set('annDismissed', [...dismissed, a.id].slice(-50)); box.innerHTML = ''; };
  }).catch(() => { });

  // hadith of the day
  const hd = HADITHS[dayIdx % HADITHS.length];
  el.querySelector('#h-hadith').innerHTML = `<div class="card-head">${icon('book')} <b>${esc(t('hadithOfDay'))}</b></div>
    <p class="arabic hadith-text">${esc(hd.ar)}</p>${settings.lang !== 'ar' ? `<p class="thikr-en">${esc(hd.en)}</p>` : ''}<small class="muted">${esc(t('narratedBy'))} ${esc(hd.src)}</small>`;

  // notification hint
  if (notifSupported() && Notification.permission === 'default') {
    const n = el.querySelector('#h-notif');
    n.innerHTML = `<section class="card hint">${icon('bell')}<div><b>${esc(t('notifTitle'))}</b><p class="muted tiny">${esc(t('notifBody'))}</p></div><button class="btn sm primary" id="h-allow">${esc(t('allow'))}</button></section>`;
    n.querySelector('#h-allow').onclick = async () => { await requestNotifications(); n.innerHTML = ''; };
  }

  const onClock2 = () => { const m = new Date().getMinutes(); if (m !== trackerMin) { trackerMin = m; drawTracker(); } };
  window.addEventListener('clock', onClock2);
  return () => { window.removeEventListener('clock', onClock); window.removeEventListener('clock', onClock2); family.removeEventListener('change', onFam); };
}
