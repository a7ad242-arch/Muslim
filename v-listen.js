// Listen: choose a reciter, stream or download surahs, full player controls
import { settings, esc, icon, num, toast, sheet, fmtDuration, debounce, normalizeArabic } from './util.js';
import { t } from './i18n.js';
import { SURAHS } from './surahs.js';
import { player, getReciters, surahUrl, isCached, downloadUrl, deleteCached } from './audio.js';
import { header } from './v-settings.js';

export async function render(el) {
  const L = settings.lang;
  const rname = r => L === 'ar' ? (r.nameAr || r.name) : r.name;
  el.innerHTML = `
    ${header(t('listen'), '#/quran')}
    <section class="card player-card">
      <button class="reciter-pick" id="l-rec">${icon('headphones')}<span><small class="muted">${esc(t('reciter'))}</small><b id="l-rname">${esc(rname(settings.reciter))}</b></span>${icon('chev', 'flip-rtl end')}</button>
      <div class="now"><b id="l-title">${esc(t('chooseSurah'))}</b><small class="muted" id="l-sub"></small></div>
      <div class="seek"><span id="l-cur">0:00</span><input type="range" id="l-seek" min="0" max="1000" value="0" aria-label="seek"><span id="l-dur">0:00</span></div>
      <div class="controls" dir="ltr">
        <button class="icon-btn" id="l-rep" aria-label="${esc(t('repeat'))}">${icon('repeat')}<i class="dot"></i></button>
        <button class="icon-btn lg" id="l-prev" aria-label="prev">${icon('prev')}</button>
        <button class="play-big" id="l-play" aria-label="${esc(t('play'))}">${icon('play')}</button>
        <button class="icon-btn lg" id="l-next" aria-label="next">${icon('next')}</button>
        <button class="icon-btn" id="l-more" aria-label="${esc(t('options'))}">${icon('timer')}<i class="dot"></i></button>
      </div>
      <div class="row gap center-row"><button class="pill sm" id="l-speed">${num(settings.playbackRate || 1)}×</button><span class="tiny muted" id="l-sleep"></span></div>
    </section>
    <div class="search-box">${icon('search')}<input type="search" id="l-filter" placeholder="${esc(t('filterSurah'))}"></div>
    <div class="row gap pad-x"><button class="pill sm" id="l-dlall">${icon('download')} ${esc(t('downloadAll'))}</button><span class="tiny muted" id="l-dlstate"></span></div>
    <div class="list" id="l-list"></div>`;

  const $ = s => el.querySelector(s);
  const list = $('#l-list');
  let reciter = settings.reciter;
  const cachedSet = new Set();

  const refreshCached = async () => {
    cachedSet.clear();
    await Promise.all(SURAHS.map((_, i) => isCached(surahUrl(reciter.server, i + 1)).then(ok => ok && cachedSet.add(i + 1))));
    $('#l-dlstate').textContent = cachedSet.size ? t('downloadedCount', { n: num(cachedSet.size) }) : '';
  };
  const drawList = () => {
    const q = normalizeArabic($('#l-filter').value).toLowerCase();
    const st = player.state;
    list.innerHTML = SURAHS.map((s, i) => ({ s, n: i + 1 }))
      .filter(({ s, n }) => !q || String(n) === q || normalizeArabic(s[0]).includes(q) || s[1].toLowerCase().includes(q))
      .map(({ s, n }) => {
        const avail = !reciter.surahs || !reciter.surahs.length || reciter.surahs.includes(n);
        const playing = st.mode === 'surah' && st.surah === n && st.reciter && st.reciter.server === reciter.server;
        return `<div class="surah-row ${playing ? 'active' : ''} ${avail ? '' : 'disabled'}" data-n="${n}">
          <span class="num-badge">${num(n)}</span>
          <span class="sr-main"><b>${esc(L === 'ar' ? s[0] : s[1])}</b><small class="muted">${num(s[3])} ${esc(t('ayahs'))}${cachedSet.has(n) ? ' · ✓ ' + esc(t('offline')) : ''}</small></span>
          ${avail ? `<button class="icon-btn" data-dl="${n}" aria-label="${esc(t('download'))}">${icon(cachedSet.has(n) ? 'check' : 'download', cachedSet.has(n) ? 'ok' : '')}</button>
          <button class="icon-btn play-sm" data-play="${n}" aria-label="${esc(t('play'))}">${icon(playing && st.playing ? 'pause' : 'play')}</button>` : `<small class="muted">${esc(t('notAvailable'))}</small>`}
        </div>`;
      }).join('');
  };

  list.addEventListener('click', async e => {
    const pb = e.target.closest('[data-play]');
    const db = e.target.closest('[data-dl]');
    if (pb) {
      const n = +pb.dataset.play;
      const st = player.state;
      if (st.mode === 'surah' && st.surah === n && st.reciter && st.reciter.server === reciter.server) player.toggle();
      else player.playSurah(n, reciter);
    } else if (db) {
      const n = +db.dataset.dl, url = surahUrl(reciter.server, n);
      if (cachedSet.has(n)) { await deleteCached(url); cachedSet.delete(n); drawList(); toast(t('deleted')); return; }
      if (!navigator.onLine) { toast(t('needInternet')); return; }
      db.disabled = true; db.innerHTML = '<span class="mini-prog">0%</span>';
      try {
        await downloadUrl(url, p => { db.innerHTML = `<span class="mini-prog">${num(Math.round(p * 100))}%</span>`; });
        cachedSet.add(n); toast(t('downloadDone'));
      } catch (er) { toast(t('downloadFailed')); }
      drawList();
    }
  });
  $('#l-filter').addEventListener('input', debounce(drawList, 120));

  $('#l-dlall').onclick = async () => {
    if (!navigator.onLine) { toast(t('needInternet')); return; }
    const todo = SURAHS.map((_, i) => i + 1).filter(n => !cachedSet.has(n) && (!reciter.surahs || !reciter.surahs.length || reciter.surahs.includes(n)));
    if (!todo.length) { toast(t('allDownloaded')); return; }
    const sh = sheet(`<h3 class="sheet-title">${esc(t('downloadAll'))}</h3><p class="muted">${esc(t('downloadAllWarn', { n: num(todo.length) }))}</p>
      <div class="progress"><i id="da-bar" style="width:0"></i></div><p class="tiny muted center" id="da-txt"></p>
      <div class="row gap mt"><button class="btn ghost grow" data-close>${esc(t('cancel'))}</button><button class="btn primary grow" id="da-go">${esc(t('start'))}</button></div>`, { onClose: () => { stopFlag = true; } });
    let stopFlag = false;
    sh.el.querySelector('#da-go').onclick = async e => {
      e.target.disabled = true;
      let done = 0;
      for (const n of todo) {
        if (stopFlag) break;
        sh.el.querySelector('#da-txt').textContent = `${num(done)} / ${num(todo.length)} — ${L === 'ar' ? SURAHS[n - 1][0] : SURAHS[n - 1][1]}`;
        try { await downloadUrl(surahUrl(reciter.server, n)); cachedSet.add(n); } catch (er) { }
        done++; sh.el.querySelector('#da-bar').style.width = (done / todo.length * 100) + '%';
      }
      sh.el.querySelector('#da-txt').textContent = t('downloadDone');
      drawList(); $('#l-dlstate').textContent = t('downloadedCount', { n: num(cachedSet.size) });
    };
  };

  // reciter picker
  $('#l-rec').onclick = async () => {
    const sh = sheet(`<h3 class="sheet-title">${esc(t('chooseReciter'))}</h3>
      <div class="search-box">${icon('search')}<input type="search" id="rp-q" placeholder="${esc(t('searchReciter'))}"></div>
      <div class="city-list" id="rp-list"><div class="loader"></div></div>`, { className: 'tall' });
    const all = await getReciters();
    const box = sh.el.querySelector('#rp-list');
    const drawR = (q = '') => {
      q = normalizeArabic(q).toLowerCase();
      const items = all.filter(r => !q || r.name.toLowerCase().includes(q) || normalizeArabic(r.nameAr || '').includes(q));
      box.innerHTML = items.map(r => `<button class="city ${r.server === reciter.server ? 'on' : ''}" data-srv="${esc(r.server)}"><b>${esc(rname(r))}</b><small>${r.surahs && r.surahs.length ? num(r.surahs.length) + ' ' + esc(t('surahsCount')) : ''}</small></button>`).join('') || `<p class="muted center">${esc(t('noResults'))}</p>`;
    };
    drawR();
    sh.el.querySelector('#rp-q').addEventListener('input', e => drawR(e.target.value));
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-srv]'); if (!b) return;
      const r = all.find(x => x.server === b.dataset.srv);
      reciter = { id: r.id, server: r.server, name: r.name, nameAr: r.nameAr, surahs: r.surahs || null };
      settings.reciter = reciter;
      $('#l-rname').textContent = rname(reciter);
      sh.close();
      await refreshCached(); drawList();
    });
  };

  // player controls
  const seek = $('#l-seek');
  let seeking = false;
  seek.addEventListener('input', () => { seeking = true; const d = player.audio.duration; if (isFinite(d)) $('#l-cur').textContent = fmtDuration(seek.value / 1000 * d); });
  seek.addEventListener('change', () => { const d = player.audio.duration; if (isFinite(d)) player.seek(seek.value / 1000 * d); seeking = false; });
  $('#l-play').onclick = () => {
    if (player.state.mode) player.toggle();
    else player.playSurah(1, reciter);
  };
  $('#l-prev').onclick = () => player.prev();
  $('#l-next').onclick = () => player.next();
  const REP = ['none', 'all', 'one'];
  $('#l-rep').onclick = () => { settings.repeatMode = REP[(REP.indexOf(settings.repeatMode) + 1) % 3]; toast(t('repeat_' + settings.repeatMode)); syncUi(); };
  $('#l-speed').onclick = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const r = rates[(rates.indexOf(settings.playbackRate || 1) + 1) % rates.length];
    player.setRate(r); $('#l-speed').textContent = num(r) + '×';
  };
  $('#l-more').onclick = () => {
    const sh = sheet(`<h3 class="sheet-title">${esc(t('sleepTimer'))}</h3><div class="action-grid">
      ${[0, 10, 15, 30, 45, 60, 90].map(m => `<button data-m="${m}">${icon(m ? 'timer' : 'close')}<span>${m ? esc(t('minutesN', { m: num(m) })) : esc(t('off'))}</span></button>`).join('')}</div>
      <label class="set-row mt"><span>${esc(t('autoNext'))}</span><input type="checkbox" class="switch" id="an" ${settings.autoNextSurah !== false ? 'checked' : ''}></label>`);
    sh.el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { player.setSleep(+b.dataset.m); sh.close(); syncUi(); if (+b.dataset.m) toast(t('sleepSet', { m: num(b.dataset.m) })); });
    sh.el.querySelector('#an').onchange = e => { settings.autoNextSurah = e.target.checked; };
  };

  const syncUi = () => {
    const st = player.state;
    $('#l-play').innerHTML = st.loading && st.playing ? '<span class="spin"></span>' : icon(st.playing ? 'pause' : 'play');
    $('#l-title').textContent = st.mode ? st.title + (st.mode === 'ayah' ? ` · ${t('ayah')} ${num(st.ayah)}` : '') : t('chooseSurah');
    $('#l-sub').textContent = st.reciter ? rname(st.reciter) : (st.mode === 'ayah' ? t('ayahByAyah') : '');
    $('#l-rep').classList.toggle('on', settings.repeatMode !== 'none');
    $('#l-rep').title = t('repeat_' + settings.repeatMode);
    $('#l-more').classList.toggle('on', !!player.sleepAt);
    $('#l-sleep').textContent = player.sleepAt ? t('sleepIn', { m: num(Math.max(1, Math.round((player.sleepAt - Date.now()) / 60000))) }) : '';
    drawList();
  };
  const onTime = () => {
    const a = player.audio;
    if (!seeking && isFinite(a.duration) && a.duration > 0) { seek.value = Math.round(a.currentTime / a.duration * 1000); $('#l-cur').textContent = fmtDuration(a.currentTime); $('#l-dur').textContent = fmtDuration(a.duration); }
  };
  player.addEventListener('change', syncUi);
  player.addEventListener('time', onTime);
  await refreshCached();
  syncUi(); onTime();
  // make sure the reciter list is refreshed in the background
  getReciters().catch(() => { });
  return () => { player.removeEventListener('change', syncUi); player.removeEventListener('time', onTime); };
}
