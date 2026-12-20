// Client for the secure email service (netlify/functions/email.mjs). The Resend key never reaches the browser.
import { account } from './auth.js';
import { settings } from './util.js';

async function token() {
  const u = account.fb && account.fb.auth && account.fb.auth.currentUser;
  if (!u || u.isAnonymous) throw Object.assign(new Error('auth'), { code: 'auth' });
  return u.getIdToken();
}
export async function emailApi(path, method = 'GET', body) {
  const r = await fetch('/api/email/' + path, { method, headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok) throw Object.assign(new Error(j.error || 'http' + r.status), { code: j.error || 'http' + r.status, status: r.status, detail: j.message || '' });
  return j;
}
export const emailStatus = () => emailApi('status');
export const saveEmailKey = (key, from) => emailApi('key', 'POST', { key, from });
export const deleteEmailKey = () => emailApi('key', 'DELETE');
/** Send one of the server templates (test, pairCode, missedPrayer) to the signed-in user's own email */
export const sendEmail = (template, data = {}) => emailApi('send', 'POST', { template, data, lang: settings.lang === 'ar' ? 'ar' : 'en' });
export const emailAvailable = () => account.mode === 'firebase' && !!account.user && !account.isChildDevice;
