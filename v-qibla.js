// Qibla compass: device sensors (iOS + Android), smoothing, alignment feedback, sun cross-check
import { settings, esc, icon, num, vibrate, toast } from './util.js';
import { t } from './i18n.js';
import { qiblaBearing, distanceKm, sunAzimuth, locationName } from './geo.js';

const ticks = () => {
  let s = '';
  for (let d = 0; d < 360; d += 5) {
    const major = d % 30 === 0;
    s += `<line x1="150" y1="${major ? 14 : 18}" x2="150" y2="${major ? 30 : 25}" transform="rotate(${d} 150 150)" class="${major ? 'tk-major' : 'tk'}"/>`;
    if (major && d % 90 !== 0) s += `<text x="150" y="46" transform="rotate(${d} 150 150)" class="tk-num">${num(d)}</text>`;
  }
  return s;
};

export async function render(el) {
  const loc = settings.location;
  if (!loc) {
    el.innerHTML = `<header class="topbar big"><h1>${esc(t('qibla'))}</h1></header>
      <section class="card center pad-lg"><div class="big-ic">${icon('pin')}</div><p>${esc(t('needLocationBody'))}</p>
      <a class="btn primary block" href="#/settings?sec=location">${esc(t('setLocation'))}</a></section>`;
    return;
  }
  const bearing = qiblaBearing(loc.lat, loc.lng);
  const dist = distanceKm(loc.lat, loc.lng);
  const isAr = settings.lang === 'ar';
  const cardinal = isAr ? ['ش', 'ق', 'ج', 'غ'] : ['N', 'E', 'S', 'W'];

  el.innerHTML = `
    <header class="topbar big"><h1>${esc(t('qiblaDirection'))}</h1><div class="topbar-actions"><a class="icon-btn" href="#/settings?sec=qibla" aria-label="${esc(t('qiblaSettings'))}">${icon('settings')}</a></div></header>
    <div class="qibla-status" id="qb-status">${esc(t('compassTapStart'))}</div>
    <div class="compass-wrap" id="qb-wrap">
      <div class="phone-pointer"></div>
      <svg class="compass" viewBox="0 0 300 300" id="qb-svg" aria-label="compass">
        <defs>
          <radialGradient id="cg" cx="50%" cy="45%" r="60%"><stop offset="0" class="cg0"/><stop offset="1" class="cg1"/></radialGradient>
        </defs>
        <g id="qb-dial">
          <circle cx="150" cy="150" r="146" fill="url(#cg)" class="dial-bg"/>
          <circle cx="150" cy="150" r="146" class="dial-ring"/>
          ${ticks()}
          <text x="150" y="62" class="card-n">${cardinal[0]}</text>
          <text x="244" y="156" class="card-x">${cardinal[1]}</text>
          <text x="150" y="250" class="card-x">${cardinal[2]}</text>
          <text x="56" y="156" class="card-x">${cardinal[3]}</text>
          <g transform="rotate(${bearing.toFixed(2)} 150 150)">
            <line x1="150" y1="150" x2="150" y2="58" class="qibla-line"/>
            <g transform="translate(150 44)"><g class="kaaba-mark" transform="translate(-14 -14)">
              <rect x="2" y="5" width="24" height="21" rx="2"/><rect x="2" y="10" width="24" height="3.4" class="kaaba-band"/><rect x="11" y="17" width="6" height="9" class="kaaba-door"/>
            </g></g>
          </g>
          <g id="qb-sun" visibility="hidden"><circle cx="150" cy="40" r="8" class="sun-mark"/></g>
        </g>
        <circle cx="150" cy="150" r="5" class="hub"/>
      </svg>
      <div class="aligned-badge" id="qb-ok">${icon('check')} ${esc(t('facingQibla'))}</div>
    </div>
    <div class="qibla-readout">
      <div><small>${esc(t('qiblaAngle'))}</small><b>${num(bearing.toFixed(1))}°</b></div>
      <div><small>${esc(t('yourHeading'))}</small><b id="qb-head">—</b></div>
      <div><small>${esc(t('turn'))}</small><b id="qb-turn">—</b></div>
    </div>
    <button class="btn primary block" id="qb-start">${icon('compass')} ${esc(t('startCompass'))}</button>
    <section class="card qibla-info">
      <div class="row-between"><span>${icon('pin')} ${esc(locationName(loc))}</span><span class="muted">${num(Math.round(dist).toLocaleString('en'))} ${esc(t('kmToMakkah'))}</span></div>
      <div class="sun-help" id="qb-sunhelp"></div>
      <details><summary>${esc(t('compassTips'))}</summary>
        <ul class="tips"><li>${esc(t('tip1'))}</li><li>${esc(t('tip2'))}</li><li>${esc(t('tip3'))}</li><li>${esc(t('tip4'))}</li></ul>
        <div class="fig8" aria-hidden="true"><svg viewBox="0 0 120 60"><path d="M60 30c-15-22-50-22-50 0s35 22 50 0 50-22 50 0-35 22-50 0z"/></svg></div>
      </details>
    </section>`;

  const dial = el.querySelector('#qb-dial');
  const status = el.querySelector('#qb-status');
  const okBadge = el.querySelector('#qb-ok');
  const wrap = el.querySelector('#qb-wrap');
  const startBtn = el.querySelector('#qb-start');

  // sun cross-check (works without any sensor)
  const updateSun = () => {
    const sun = sunAzimuth(Date.now(), loc.lat, loc.lng);
    const box = el.querySelector('#qb-sunhelp');
    const sg = el.querySelector('#qb-sun');
    if (sun.altitude > 2) {
      sg.setAttribute('visibility', 'visible');
      sg.setAttribute('transform', `rotate(${sun.azimuth.toFixed(1)} 150 150)`);
      let diff = ((bearing - sun.azimuth + 540) % 360) - 180;
      const side = diff >= 0 ? t('rightOfSun') : t('leftOfSun');
      box.innerHTML = `${icon('sun')} <span>${esc(t('sunCheck', { a: num(Math.abs(diff).toFixed(0)), side }))}</span>`;
    } else {
      sg.setAttribute('visibility', 'hidden');
      box.innerHTML = `${icon('moon')} <span class="muted">${esc(t('sunBelow'))}</span>`;
    }
  };
  updateSun();
  const sunTimer = setInterval(updateSun, 30000);

  // ---- sensor handling ----
  let sx = 0, sy = 0, have = false, display = 0, gotAbs = false, lastEvt = 0, rafId = 0, aligned = false, started = false;
  let accuracyWarn = false, tilted = false, eventsSeen = 0;

  const screenAngle = () => (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0);

  function onOrient(e) {
    eventsSeen++;
    let heading = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
      heading = e.webkitCompassHeading;
      accuracyWarn = typeof e.webkitCompassAccuracy === 'number' && (e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 25);
      gotAbs = true;
    } else if (e.alpha != null && (e.type === 'deviceorientationabsolute' || e.absolute === true)) {
      if (e.type === 'deviceorientation' && gotAbsEvent) return; // prefer the dedicated absolute event
      heading = 360 - e.alpha;
      gotAbs = true;
    } else return;
    tilted = e.beta != null && (Math.abs(e.beta) > 55 || Math.abs(e.gamma || 0) > 55);
    heading = (heading + screenAngle() + (+settings.compassOffset || 0) + 720) % 360;
    const r = heading * Math.PI / 180;
    if (!have) { sx = Math.sin(r); sy = Math.cos(r); have = true; }
    else { const k = 0.18; sx = sx * (1 - k) + Math.sin(r) * k; sy = sy * (1 - k) + Math.cos(r) * k; }
    lastEvt = performance.now();
  }
  let gotAbsEvent = false;
  const onAbs = e => { gotAbsEvent = true; onOrient(e); };

  function frame() {
    rafId = requestAnimationFrame(frame);
    if (!have) return;
    const h = (Math.atan2(sx, sy) * 180 / Math.PI + 360) % 360;
    // shortest-path rotation to avoid spinning at 0/360
    let delta = ((h - (display % 360)) + 540) % 360 - 180;
    display += delta;
    dial.setAttribute('transform', `rotate(${(-display).toFixed(2)} 150 150)`);
    el.querySelector('#qb-head').textContent = num(Math.round(h)) + '°';
    let turn = ((bearing - h + 540) % 360) - 180;
    const abs = Math.abs(turn);
    el.querySelector('#qb-turn').textContent = abs < 3 ? '✓' : `${num(Math.round(abs))}° ${turn > 0 ? t('right') : t('left')}`;
    const nowAligned = abs < 3;
    if (nowAligned !== aligned) {
      aligned = nowAligned;
      wrap.classList.toggle('aligned', aligned);
      okBadge.classList.toggle('show', aligned);
      if (aligned) vibrate([60, 40, 60]);
    }
    const stale = performance.now() - lastEvt > 2500;
    status.className = 'qibla-status' + (accuracyWarn || tilted || stale ? ' warn' : ' good');
    status.textContent = stale ? t('compassNoData') : accuracyWarn ? t('calibrate') : tilted ? t('holdFlat') : (aligned ? t('facingQibla') : t('rotateToKaaba'));
  }

  const needsPermission = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  let checkTimer = 0;
  function attach() {
    if (!started) {
      started = true;
      if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', onAbs, true);
      window.addEventListener('deviceorientation', onOrient, true);
      rafId = requestAnimationFrame(frame);
    }
    clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      if (gotAbs || !el.isConnected) return;
      status.className = 'qibla-status warn';
      if (needsPermission && !permAsked) { status.textContent = t('compassTapStart'); startBtn.hidden = false; }
      else { status.textContent = eventsSeen ? t('compassRelativeOnly') : t('noCompass'); wrap.classList.add('static'); startBtn.hidden = !needsPermission; }
    }, needsPermission && !permAsked ? 1200 : 3500);
  }
  let permAsked = false;
  async function start() {
    permAsked = true;
    if (needsPermission) {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') { status.textContent = t('compassDenied'); status.className = 'qibla-status warn'; return; }
      } catch (e) { /* not from a user gesture or unsupported — listeners may still work */ }
    }
    startBtn.hidden = true;
    wrap.classList.remove('static');
    status.className = 'qibla-status';
    status.textContent = t('compassStarting');
    attach();
  }
  startBtn.onclick = start;
  // Start listening right away (Android/Chrome deliver events without a prompt); iPhone needs the button tap
  startBtn.hidden = true;
  status.textContent = t('compassStarting');
  attach();

  return () => {
    cancelAnimationFrame(rafId); clearInterval(sunTimer); clearTimeout(checkTimer);
    window.removeEventListener('deviceorientationabsolute', onAbs, true);
    window.removeEventListener('deviceorientation', onOrient, true);
  };
}
