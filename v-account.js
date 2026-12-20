// Login / Sign up / Forgot password / My account
import { settings, esc, icon, toast, sheet, confirmSheet } from './util.js';
import { t } from './i18n.js';
import { account, errKey } from './auth.js';
import { header } from './v-settings.js';
import { family } from './family.js';

export function authForm(mode = 'login') {
  const live = account.mode === 'firebase';
  return `
    <div class="auth-card">
      <div class="seg" role="tablist"><button data-mode="login" class="${mode === 'login' ? 'on' : ''}">${esc(t('login'))}</button><button data-mode="signup" class="${mode === 'signup' ? 'on' : ''}">${esc(t('signup'))}</button></div>
      <form class="auth-form" novalidate>
        <label class="set-col" data-only="signup" ${mode === 'signup' ? '' : 'hidden'}><span>${esc(t('yourName'))}</span><input name="name" type="text" autocomplete="name" maxlength="40"></label>
        <label class="set-col"><span>${esc(t('email'))}</span><input name="email" type="email" autocomplete="email" inputmode="email" dir="ltr" required></label>
        <label class="set-col"><span>${esc(t('password'))}</span><div class="pw-wrap"><input name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" dir="ltr" minlength="6" required><button type="button" class="icon-btn sm" data-eye aria-label="${esc(t('showPassword'))}">${icon('eye')}</button></div></label>
        <p class="auth-err" hidden></p>
        <button class="btn primary block" type="submit">${esc(mode === 'login' ? t('login') : t('createAccount'))}</button>
        <button class="btn ghost block sm" type="button" data-forgot ${mode === 'login' && live ? '' : 'hidden'}>${esc(t('forgotPassword'))}</button>
      </form>
      <p class="tiny muted center">${esc(live ? t('liveAccountNote') : t('localAccountNote'))}</p>
    </div>`;
}

/** Wire an auth form inside `root`. onDone(user) is called after login/sign-up */
export function bindAuth(root, onDone) {
  let mode = root.querySelector('[data-mode].on').dataset.mode;
  const form = root.querySelector('.auth-form');
  const errEl = root.querySelector('.auth-err');
  const showErr = e => { errEl.hidden = false; errEl.textContent = t(errKey(e)) !== errKey(e) ? t(errKey(e)) : (t('err_unknown') + (e && e.code ? ` (${e.code})` : '')); };
  root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    root.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b));
    root.querySelector('[data-only=signup]').hidden = mode !== 'signup';
    root.querySelector('[data-forgot]').hidden = !(mode === 'login' && account.mode === 'firebase');
    form.querySelector('[type=submit]').textContent = mode === 'login' ? t('login') : t('createAccount');
    errEl.hidden = true;
  });
  root.querySelector('[data-eye]').onclick = () => { const i = form.password; i.type = i.type === 'password' ? 'text' : 'password'; };
  form.onsubmit = async e => {
    e.preventDefault();
    errEl.hidden = true;
    const btn = form.querySelector('[type=submit]'); btn.disabled = true;
    try {
      const u = mode === 'login'
        ? await account.signIn(form.email.value, form.password.value)
        : await account.signUp(form.name.value, form.email.value, form.password.value, { lang: settings.lang, country: (settings.location && settings.location.cc) || '' });
      toast(t('welcomeUser', { n: u.name }));
      onDone && onDone(u);
    } catch (er) { showErr(er); }
    btn.disabled = false;
  };
  root.querySelector('[data-forgot]').onclick = async () => {
    if (!form.email.value) { showErr({ code: 'auth/invalid-email' }); return; }
    try { await account.resetPassword(form.email.value); toast(t('resetSent'), 5000); } catch (er) { showErr(er); }
  };
}

export function openLinkSheet(onDone) {
  const s = sheet(`<div class="center"><div class="big-ic">📱</div><h3>${esc(t('linkChildTitle'))}</h3><p class="muted">${esc(t('linkChildBody'))}</p>
    <input id="lc-code" class="big-input pair-input" maxlength="7" autocomplete="off" autocapitalize="characters" dir="ltr" placeholder="ABC 123">
    <p class="auth-err" hidden></p>
    <p class="tiny muted">${esc(t('linkChildConsent'))}</p>
    <button class="btn primary block" id="lc-go">${esc(t('linkNow'))}</button></div>`);
  s.el.querySelector('#lc-go').onclick = async () => {
    const b = s.el.querySelector('#lc-go'); b.disabled = true;
    try {
      const { linkWithCode } = await import('./childlink.js');
      const l = await linkWithCode(s.el.querySelector('#lc-code').value);
      s.close(); toast(t('linkedOk', { n: l.kidName })); onDone && onDone(l);
    } catch (e) {
      const p = s.el.querySelector('.auth-err'); p.hidden = false;
      p.textContent = e.code === 'badCode' ? t('badCode') : e.code === 'needLive' ? t('needsLiveForLocation') : t(errKey(e)) !== errKey(e) ? t(errKey(e)) : t('err_unknown');
    }
    b.disabled = false;
  };
}

export function openAuthSheet(mode = 'login', onDone) {
  const s = sheet(`<h3 class="sheet-title">${esc(t('accountTitle'))}</h3>${authForm(mode)}`, { className: 'tall' });
  bindAuth(s.el, u => { s.close(); onDone && onDone(u); });
  return s;
}

export async function render(el) {
  await account.readyPromise;
  const draw = () => {
    if (!el.isConnected) return;
    const u = account.user;
    if (account.isChildDevice) { location.hash = '#/family'; return; }
    if (!u) {
      el.innerHTML = `${header(t('account'), '#/more')}
        <section class="card">${authForm('login')}</section>
        <p class="tiny muted pad-x center">${esc(t('guestNote'))}</p>
        ${account.mode === 'firebase' ? `<button class="card child-link-cta" id="ac-child">📱<span><b>${esc(t('isChildPhone'))}</b><small class="muted">${esc(t('isChildPhoneDesc'))}</small></span></button>` : ''}`;
      bindAuth(el, () => draw());
      const c = el.querySelector('#ac-child'); if (c) c.onclick = () => openLinkSheet(() => { location.hash = '#/home'; });
      return;
    }
    el.innerHTML = `${header(t('account'), '#/more')}
      <section class="card profile-card">
        <div class="avatar-lg">${esc((u.name || '?').slice(0, 1).toUpperCase())}</div>
        <div><b>${esc(u.name)}</b><small class="muted block" dir="ltr">${esc(u.email)}</small>
        <span class="badge ${account.isOwner() ? 'warn' : 'ok'}">${esc(account.isOwner() ? t('roleOwner') : t('roleParent'))}</span>
        <span class="badge">${esc(account.mode === 'firebase' ? t('modeLive') : t('modeLocal'))}</span></div>
      </section>
      <div class="more-grid">
        <a class="more-item" href="#/family"><span class="mi-ic">${icon('hands')}</span><span><b>${esc(t('parentsPanel'))}</b><small class="muted">${esc(t('kidsCount', { n: family.kids.length }))}</small></span></a>
        ${account.isOwner() ? `<a class="more-item" href="#/owner"><span class="mi-ic">${icon('settings')}</span><span><b>${esc(t('ownerPanel'))}</b><small class="muted">${esc(t('ownerPanelDesc'))}</small></span></a>` : ''}
      </div>
      <section class="card set-sec">
        <label class="set-col"><span>${esc(t('yourName'))}</span><div class="row gap"><input id="ac-name" value="${esc(u.name)}" maxlength="40" class="grow"><button class="btn sm primary" id="ac-save">${esc(t('save'))}</button></div></label>
        <button class="btn ghost block" id="ac-out">${icon('back', 'flip-rtl')} ${esc(t('logout'))}</button>
        <button class="btn danger block sm" id="ac-del">${icon('trash')} ${esc(t('deleteAccount'))}</button>
      </section>`;
    el.querySelector('#ac-save').onclick = async () => { await account.updateName(el.querySelector('#ac-name').value); toast(t('saved')); };
    el.querySelector('#ac-out').onclick = async () => { await account.signOut(); settings.activeProfile = 'self'; toast(t('loggedOut')); draw(); };
    el.querySelector('#ac-del').onclick = async () => {
      if (!(await confirmSheet(t('deleteAccount'), t('deleteAccountConfirm'), t('delete'), t('cancel')))) return;
      const s = sheet(`<h3 class="sheet-title">${esc(t('confirmPassword'))}</h3><input type="password" id="dp" dir="ltr"><p class="auth-err" hidden></p><button class="btn danger block" id="dp-go">${esc(t('deleteAccount'))}</button>`);
      s.el.querySelector('#dp-go').onclick = async () => {
        try { await account.deleteAccount(s.el.querySelector('#dp').value); s.close(); toast(t('accountDeleted')); draw(); }
        catch (er) { const p = s.el.querySelector('.auth-err'); p.hidden = false; p.textContent = t(errKey(er)); }
      };
    };
  };
  draw();
  const onCh = () => draw();
  account.addEventListener('change', onCh);
  return () => account.removeEventListener('change', onCh);
}
