// Muslim app — secure email service (Resend) as a Netlify Function.
// The Resend API key is saved by the owner from the Owner Panel and kept ONLY on the server
// (Netlify Blobs store "secrets"); it is never sent back to any browser.
// Every request must carry a valid Firebase ID token (Authorization: Bearer <token>).
import { getStore } from '@netlify/blobs';

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || '';
const OWNER_EMAIL = (process.env.OWNER_EMAIL || '').toLowerCase();
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const LIMITS = { userPerHour: 8, ipPerHour: 30, globalPerDay: 90 }; // Resend free plan: 100/day

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));

let jwks = null, jwksAt = 0;
async function getKey(kid) {
  if (!jwks || Date.now() - jwksAt > 3600e3) { const r = await fetch(JWKS_URL); if (!r.ok) throw new Error('jwks'); jwks = (await r.json()).keys; jwksAt = Date.now(); }
  const jwk = jwks.find(k => k.kid === kid); if (!jwk) throw new Error('kid');
  return crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}
/** Verify a Firebase ID token (RS256) without firebase-admin. Returns its claims or throws. */
export async function verifyIdToken(token) {
  if (!PROJECT_ID) throw new Error('server not configured');
  const [h, p, sig] = String(token || '').split('.'); if (!sig) throw new Error('token');
  const head = JSON.parse(new TextDecoder().decode(b64url(h)));
  if (head.alg !== 'RS256') throw new Error('alg');
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', await getKey(head.kid), b64url(sig), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw new Error('signature');
  const c = JSON.parse(new TextDecoder().decode(b64url(p))), now = Date.now() / 1000;
  if (c.aud !== PROJECT_ID || c.iss !== 'https://securetoken.google.com/' + PROJECT_ID || !c.sub || c.exp < now || c.iat > now + 300 || (c.auth_time && c.auth_time > now + 300)) throw new Error('claims');
  return c;
}

async function hit(store, key, limit, windowMs) {
  const now = Date.now();
  const rec = (await store.get(key, { type: 'json' })) || { n: 0, start: now };
  if (now - rec.start > windowMs) { rec.n = 0; rec.start = now; }
  if (rec.n >= limit) return false;
  rec.n++; await store.setJSON(key, rec); return true;
}

const TEMPLATES = {
  test: (d, lang) => ({ subject: lang === 'ar' ? 'رسالة تجريبية من تطبيق مسلم ✅' : 'Muslim app test email ✅', body: lang === 'ar' ? 'إرسال البريد يعمل بنجاح.' : 'Email sending works.' }),
  pairCode: (d, lang) => ({ subject: lang === 'ar' ? `رمز ربط هاتف ${d.kidName || ''}` : `Phone link code for ${d.kidName || ''}`, body: (lang === 'ar' ? 'رمز الربط (صالح ١٥ دقيقة، يُستخدم مرة واحدة):' : 'Link code (valid 15 minutes, one use only):') + `<p style="font-size:28px;letter-spacing:6px;font-weight:700">${esc(String(d.code || '').slice(0, 8))}</p>` }),
  missedPrayer: (d, lang) => ({ subject: lang === 'ar' ? `تنبيه: لم يُسجَّل حضور ${d.kidName || ''} للمسجد` : `Alert: no mosque check-in for ${d.kidName || ''}`, body: lang === 'ar' ? `لم يتم تسجيل حضور صلاة ${esc(d.prayer || '')} في المسجد اليوم.` : `No mosque check-in for ${esc(d.prayer || '')} prayer today.` })
};
const page = (title, body, lang) => `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><body style="font-family:Tahoma,Arial,sans-serif;background:#f4f1ea;padding:24px"><div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:24px"><h2 style="color:#0d6b4f">🕌 ${esc(title)}</h2><div style="font-size:16px;line-height:1.7">${body}</div><p style="color:#5c6b64;font-size:12px">Muslim app</p></div></body></html>`;

export default async (req, context) => {
  const url = new URL(req.url);
  const action = url.pathname.replace(/^\/api\/email\/?/, '');
  // same-site only
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== url.host) return json(403, { error: 'origin' });
  let user;
  try { user = await verifyIdToken((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')); }
  catch (e) { return json(401, { error: 'auth' }); }
  const email = String(user.email || '').toLowerCase();
  const isOwner = !!OWNER_EMAIL && email === OWNER_EMAIL && user.email_verified === true;
  const secrets = getStore('secrets'), limits = getStore('ratelimits');

  if (action === 'status' && req.method === 'GET') {
    if (!isOwner) return json(403, { error: 'owner' });
    const cfg = await secrets.get('resend', { type: 'json' });
    const day = new Date().toISOString().slice(0, 10);
    const used = (await limits.get('global:' + day, { type: 'json' })) || { n: 0 };
    return json(200, { configured: !!(cfg && cfg.key), from: cfg ? cfg.from : '', savedAt: cfg ? cfg.at : 0, sentToday: used.n, dailyLimit: LIMITS.globalPerDay });
  }
  if (action === 'key' && (req.method === 'POST' || req.method === 'DELETE')) {
    if (!isOwner) return json(403, { error: 'owner' });
    if (req.method === 'DELETE') { await secrets.delete('resend'); return json(200, { ok: true }); }
    const b = await req.json().catch(() => ({}));
    const key = String(b.key || '').trim(), from = String(b.from || '').trim();
    if (!/^re_[A-Za-z0-9_]{10,}$/.test(key)) return json(400, { error: 'badKey' });
    if (from && !/^[^<>\s@]+@[^<>\s@]+\.[a-z]{2,}$/i.test(from)) return json(400, { error: 'badFrom' });
    await secrets.setJSON('resend', { key, from: from || 'Muslim App <onboarding@resend.dev>', at: Date.now() });
    return json(200, { ok: true });
  }
  if (action === 'send' && req.method === 'POST') {
    if (!email || user.email_verified !== true) return json(403, { error: 'verifyEmail' });
    const b = await req.json().catch(() => ({}));
    const tpl = TEMPLATES[b.template];
    if (!tpl || (b.template === 'test' && !isOwner)) return json(400, { error: 'template' });
    const lang = b.lang === 'ar' ? 'ar' : 'en';
    const cfg = await secrets.get('resend', { type: 'json' });
    if (!cfg || !cfg.key) return json(503, { error: 'notConfigured' });
    const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    if (!(await hit(limits, 'u:' + user.sub, LIMITS.userPerHour, 3600e3))) return json(429, { error: 'rate' });
    if (!(await hit(limits, 'ip:' + ip, LIMITS.ipPerHour, 3600e3))) return json(429, { error: 'rate' });
    if (!(await hit(limits, 'global:' + day, LIMITS.globalPerDay, 864e5))) return json(429, { error: 'dailyLimit' });
    const m = tpl(b.data || {}, lang);
    // recipients are limited to the signed-in user's own verified address (no spam relay)
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + cfg.key, 'content-type': 'application/json' }, body: JSON.stringify({ from: cfg.from, to: [email], subject: m.subject, html: page(m.subject, m.body, lang) }) });
    if (!r.ok) { const e = await r.json().catch(() => ({})); return json(502, { error: 'resend', status: r.status, message: String(e.message || '').slice(0, 200) }); }
    return json(200, { ok: true });
  }
  return json(404, { error: 'notFound' });
};

export const config = { path: ['/api/email/status', '/api/email/key', '/api/email/send'] };
