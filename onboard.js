// First-run steps: language → quick tour → location → notifications → account (optional) → done
import { settings, esc, icon, toast, store } from './util.js';
import { t, LANGS } from './i18n.js';
import { account } from './auth.js';
import { family, AVATARS } from './family.js';

export function runOnboarding(onFinish) {
  const wrap = document.createElement('div');
  wrap.className = 'ob-screen';
  document.body.appendChild(wrap);
  document.body.classList.add('ob-open');
  const STEPS = ['lang', 'tour1', 'location', 'notify', 'account', 'done']; // short & skippable; children are added later in Settings › Family
  let i = Math.min(store.get('obStep', 0), STEPS.length - 1);
  const finish = () => { store.del('obStep'); settings.onboarded = true; wrap.remove(); document.body.classList.remove('ob-open'); onFinish && onFinish(); };
  const go = n => { i = Math.max(0, Math.min(STEPS.length - 1, n)); if (STEPS[i] === 'kids' && !account.user) i += (n > i ? 1 : 1); store.set('obStep', i); draw(); };
  const next = () => go(i + 1);

  const tour = (emoji, title, body, bullets) => `<div class="ob-hero">${emoji}</div><h2>${esc(title)}</h2><p class="muted">${esc(body)}</p>
    <ul class="ob-bullets">${bullets.map(b => `<li>${icon('check')} ${esc(b)}</li>`).join('')}</ul>`;

  async function draw() {
    const s = STEPS[i];
    let body = '', footer = `<button class="btn primary block" id="ob-next">${esc(t('next'))}</button>`;
    if (s === 'lang') {
      body = `<img class="ob-logo" src="icon-192.png" alt=""><h2>${esc(t('chooseLanguage'))}</h2>
        <div class="lang-grid">${LANGS.map(l => `<button class="${settings.lang === l.code ? 'on' : ''}" data-l="${l.code}" dir="${l.rtl ? 'rtl' : 'ltr'}"><b>${esc(l.name)}</b><small>${esc(l.en)}</small></button>`).join('')}</div>`;
    } else if (s === 'tour1') body = tour('🕌', t('tour1Title'), t('tour1Body'), [t('tour1b1'), t('tour1b2'), t('tour1b3')]);
    else if (s === 'tour2') body = tour('📖', t('tour2Title'), t('tour2Body'), [t('tour2b1'), t('tour2b2'), t('tour2b3')]);
    else if (s === 'tour3') body = tour('👨‍👩‍👧', t('tour3Title'), t('tour3Body'), [t('tour3b1'), t('tour3b2'), t('tour3b3')]);
    else if (s === 'account') {
      await account.readyPromise;
      if (account.user || account.isChildDevice) { body = `<div class="ob-hero">✅</div><h2>${esc(t('welcomeUser', { n: account.user ? account.user.name : account.childLink.kidName }))}</h2><p class="muted">${esc(account.user ? t('alreadyLoggedIn') : t('linkedToParent', { n: account.childLink.parentName || t('parent') }))}</p>`; }
      else {
        const { authForm } = await import('./v-account.js');
        body = `<h2>${esc(t('createYourAccount'))}</h2><p class="muted">${esc(t('accountWhy'))}</p>${authForm('signup')}`;
        footer = `<button class="btn ghost block" id="ob-skip">${esc(t('continueWithout'))}</button>${account.mode === 'firebase' ? `<button class="btn ghost block sm" id="ob-child">📱 ${esc(t('isChildPhone'))}</button>` : ''}`;
      }
    } else if (s === 'location') {
      body = `<div class="ob-hero">📍</div><h2>${esc(t('needLocation'))}</h2><p class="muted">${esc(t('needLocationBody'))}</p>
        ${settings.location ? `<p class="badge ok">${icon('check')} ${esc(settings.location.name)}</p>` : ''}
        <button class="btn primary block" id="ob-gps">${icon('pin')} ${esc(t('enableLocation'))}</button>
        <button class="btn ghost block" id="ob-city">${icon('search')} ${esc(t('chooseCity'))}</button>
        <p class="tiny muted">${esc(t('locationPrivacy'))}</p>`;
      footer = settings.location ? footer : '';
    } else if (s === 'notify') {
      const ok = 'Notification' in window && Notification.permission === 'granted';
      body = `<div class="ob-hero">🔔</div><h2>${esc(t('notifTitle'))}</h2><p class="muted">${esc(t('notifBody'))}</p>
        ${ok ? `<p class="badge ok">${icon('check')} ${esc(t('notifGranted'))}</p>` : `<button class="btn primary block" id="ob-notif">${esc(t('allowNotifications'))}</button>`}`;
      footer = `<button class="btn ${ok ? 'primary' : 'ghost'} block" id="ob-next">${esc(ok ? t('next') : t('later'))}</button>`;
    } else if (s === 'kids') {
      body = `<div class="ob-hero">🧒</div><h2>${esc(t('addYourKids'))}</h2><p class="muted">${esc(t('addKidsWhy'))}</p>
        <div class="ob-kids">${family.kids.map(k => `<span class="chip on">${esc(k.avatar)} ${esc(k.name)}</span>`).join('')}</div>
        <div class="row gap"><input id="ob-kid" placeholder="${esc(t('childName'))}" maxlength="30" class="grow"><button class="btn primary" id="ob-addkid">${icon('plus')}</button></div>`;
      footer = `<button class="btn ${family.kids.length ? 'primary' : 'ghost'} block" id="ob-next">${esc(family.kids.length ? t('next') : t('skip'))}</button>`;
    } else if (s === 'done') {
      body = `<div class="ob-hero">🌙</div><h2>${esc(t('allSet'))}</h2><p class="muted">${esc(t('allSetBody'))}</p>`;
      footer = `<button class="btn primary block" id="ob-finish">${esc(t('startUsing'))}</button>`;
    }
    wrap.dir = LANGS.find(l => l.code === settings.lang)?.rtl ? 'rtl' : 'ltr';
    wrap.innerHTML = `<div class="ob-inner">
      <div class="ob-top">${i > 0 ? `<button class="icon-btn" id="ob-back">${icon('back', 'flip-rtl')}</button>` : '<span></span>'}
        <div class="ob-dots">${STEPS.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('')}</div><span></span></div>
      <div class="ob-body">${body}</div><div class="ob-foot">${footer}</div></div>`;
    const $ = q => wrap.querySelector(q);
    if ($('#ob-back')) $('#ob-back').onclick = () => go(i - 1 === STEPS.indexOf('kids') && !account.user ? i - 2 : i - 1);
    if ($('#ob-next')) $('#ob-next').onclick = next;
    if ($('#ob-skip')) $('#ob-skip').onclick = next;
    if ($('#ob-finish')) $('#ob-finish').onclick = finish;
    wrap.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { settings.lang = b.dataset.l; draw(); });
    if (s === 'account' && !account.user) {
      const { bindAuth, openLinkSheet } = await import('./v-account.js');
      bindAuth(wrap, () => next());
      if ($('#ob-child')) $('#ob-child').onclick = () => openLinkSheet(() => next());
    }
    if ($('#ob-gps')) $('#ob-gps').onclick = async () => { const { requestGps } = await import('./v-settings.js'); if (await requestGps()) next(); };
    if ($('#ob-city')) $('#ob-city').onclick = async () => { const { openLocationPicker } = await import('./v-settings.js'); openLocationPicker(() => next()); };
    if ($('#ob-notif')) $('#ob-notif').onclick = async () => { const { requestNotifications } = await import('./adhan.js'); await requestNotifications(); draw(); };
    if ($('#ob-addkid')) {
      const add = async () => {
        const n = $('#ob-kid').value.trim(); if (!n) return;
        await family.addKid({ name: n, avatar: AVATARS[family.kids.length % AVATARS.length] });
        toast(t('childAdded', { n })); draw();
      };
      $('#ob-addkid').onclick = add;
      $('#ob-kid').onkeydown = e => { if (e.key === 'Enter') add(); };
    }
  }
  draw();
}
