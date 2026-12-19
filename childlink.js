// Child phone ↔ parent: pairing code, live location (only while the child's app is open),
// automatic mosque check-ins, and parent alerts. Needs live accounts (Firebase).
import { settings, store, toast } from './util.js';
import { t } from './i18n.js';
import { account } from './auth.js';
import { family, todayStr } from './family.js';
import { prayerStatus } from './times.js';
import { ADHAN_PRAYERS } from './prayer.js';
import { mosquesNear, nearest, mosqueName } from './mosques.js';
import { distanceKm } from './geo.js';
import { notify, chime } from './adhan.js';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CHECKIN_AFTER_IQAMA_MIN = 30;   // mosque window: from Adhan until 30 min after Iqama
const fb = () => account.fb;
export const liveAvailable = () => account.mode === 'firebase' && !!account.fb;
const err = code => { const e = new Error(code); e.code = code; return e; };

// ---------------- parent: pairing ----------------
export async function createPairCode(kid) {
  if (!liveAvailable() || !account.user) throw err('needLive');
  const { F, db } = fb();
  // cryptographically secure, unbiased (rejection sampling)
  let code = '';
  while (code.length < 6) {
    const b = crypto.getRandomValues(new Uint8Array(12));
    for (const x of b) if (x < 248 && code.length < 6) code += CODE_CHARS[x % 31];
  }
  await F.setDoc(F.doc(db, 'pairCodes', code), { parentUid: account.uid, parentName: account.user.name, kidId: kid.id, kidName: kid.name, expiresAt: Date.now() + 15 * 60000 });
  return code;
}
export async function unlinkKid(kidId) {
  if (!liveAvailable() || !account.user) return;
  const { F, db } = fb();
  const snap = await F.getDocs(F.query(F.collection(db, 'links'), F.where('parentUid', '==', account.uid), F.where('kidId', '==', kidId)));
  for (const d of snap.docs) await F.deleteDoc(d.ref);
  try { await F.deleteDoc(F.doc(db, 'live', kidId)); } catch (e) { }
}

// ---------------- child: link this phone ----------------
export async function linkWithCode(code) {
  if (!liveAvailable()) throw err('needLive');
  code = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) throw err('badCode');
  const uid = account.childUid || await account.signInAnon();
  const { F, db } = fb();
  let s;
  try { s = await F.getDoc(F.doc(db, 'pairCodes', code)); } catch (e) { throw err('badCode'); }
  if (!s.exists() || s.data().expiresAt < Date.now() || s.data().usedBy) throw err('badCode');
  const c = s.data();
  const link = { parentUid: c.parentUid, parentName: c.parentName || '', kidId: c.kidId, kidName: c.kidName || '', code, at: Date.now() };
  // claim the one-time code and create the link in ONE atomic batch (rules check both)
  const batch = F.writeBatch(db);
  batch.update(F.doc(db, 'pairCodes', code), { usedBy: uid });
  batch.set(F.doc(db, 'links', uid), link);
  try { await batch.commit(); } catch (e) { throw err('badCode'); }
  account.setChildLink(link);
  settings.shareLocation = true;
  settings.activeProfile = link.kidId;
  await family.load();
  sharing.start();
  return link;
}
export async function unlinkThisPhone() {
  await sharing.stop();
  if (liveAvailable() && account.childUid) {
    const { F, db } = fb();
    try { await F.deleteDoc(F.doc(db, 'links', account.childUid)); } catch (e) { }
  }
  account.setChildLink(null);
  settings.activeProfile = 'self';
  await account.signOut();
}

// ---------------- child: live location & mosque check-ins ----------------
class Sharing extends EventTarget {
  constructor() { super(); this.watchId = null; this.pos = null; this.lastWrite = null; this.error = null; }
  get active() { return this.watchId != null; }
  emit() { this.dispatchEvent(new Event('change')); }
  start() {
    if (!account.isChildDevice || settings.shareLocation === false || this.watchId != null || !('geolocation' in navigator)) return;
    this.watchId = navigator.geolocation.watchPosition(p => this.onPos(p), e => { this.error = e.code; this.emit(); }, { enableHighAccuracy: true, maximumAge: 20000, timeout: 30000 });
    this.emit();
  }
  async stop(paused = false) {
    if (this.watchId != null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
    if (account.isChildDevice && liveAvailable()) {
      const { F, db } = fb(); const l = account.childLink;
      try { await F.setDoc(F.doc(db, 'live', l.kidId), { parentUid: l.parentUid, kidId: l.kidId, kidName: l.kidName, sharing: false, paused, at: Date.now() }, { merge: true }); } catch (e) { }
    }
    this.emit();
  }
  async onPos(p) {
    this.error = null;
    const c = p.coords;
    this.pos = { lat: c.latitude, lng: c.longitude, acc: Math.round(c.accuracy || 0), at: Date.now() };
    this.emit();
    if (!account.isChildDevice || !liveAvailable()) return;
    const l = account.childLink;
    const lw = this.lastWrite;
    const moved = lw ? distanceKm(lw.lat, lw.lng, this.pos.lat, this.pos.lng) * 1000 : Infinity;
    if (!lw || moved > 40 || Date.now() - lw.at > 45000) {
      this.lastWrite = { ...this.pos };
      const { F, db } = fb();
      try { await F.setDoc(F.doc(db, 'live', l.kidId), { parentUid: l.parentUid, kidId: l.kidId, kidName: l.kidName, lat: this.pos.lat, lng: this.pos.lng, acc: this.pos.acc, at: Date.now(), sharing: true, paused: false }, { merge: true }); } catch (e) { }
    }
    this.checkMosque();
  }
  async checkMosque() {
    const p = this.pos; if (!p || p.acc > 150) return;
    const st = prayerStatus(); if (!st) return;
    const T = st.today, now = Date.now();
    const prayer = ADHAN_PRAYERS.find(k => T[k] && now >= T[k] - 10 * 60000 && now <= (T.iqama[k] || T[k]) + CHECKIN_AFTER_IQAMA_MIN * 60000);
    if (!prayer) return;
    const key = `${todayStr()}-${prayer}`;
    const done = store.get('checkedIn', {});
    if (done[key]) return;
    const list = await mosquesNear(p.lat, p.lng);
    const n = nearest(list, p.lat, p.lng);
    if (!n || n.meters > 120 + Math.min(p.acc, 60)) return;
    done[key] = Date.now();
    for (const k of Object.keys(done)) if (Date.now() - done[k] > 3 * 864e5) delete done[k];
    store.set('checkedIn', done);
    const l = account.childLink;
    const name = mosqueName(n.mosque, settings.lang) || t('aMosque');
    if (liveAvailable()) {
      const { F, db } = fb();
      try { await F.addDoc(F.collection(db, 'checkins'), { parentUid: l.parentUid, kidId: l.kidId, kidName: l.kidName, prayer, date: todayStr(), mosque: name, lat: n.mosque.lat, lng: n.mosque.lng, at: Date.now() }); } catch (e) { }
    }
    const day = (((family.active().progress || {}).prayers) || {})[todayStr()] || {};
    if (!day[prayer]) family.togglePrayer(prayer);
    chime(1);
    toast(t('checkedIn', { m: name, p: t('p_' + prayer) }), 5000);
  }
}
export const sharing = new Sharing();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') sharing.start();
});

// ---------------- parent: watch children ----------------
class Monitor extends EventTarget {
  constructor() { super(); this.live = {}; this.checkins = []; this.unsubs = []; this.started = false; this.startedAt = 0; this.timer = null; }
  emit() { this.dispatchEvent(new Event('change')); }
  start() {
    if (this.started || !liveAvailable() || !account.user) return;
    this.started = true; this.startedAt = Date.now();
    const { F, db } = fb();
    this.unsubs.push(F.onSnapshot(F.query(F.collection(db, 'live'), F.where('parentUid', '==', account.uid)), snap => {
      this.live = {}; snap.forEach(d => { this.live[d.id] = d.data(); }); this.emit();
    }, () => { }));
    this.subscribeCheckins();
    this.timer = setInterval(() => this.checkMissed(), 60000);
    setTimeout(() => this.checkMissed(), 5000);
  }
  subscribeCheckins() {
    const { F, db } = fb();
    this.day = todayStr();
    if (this.chkUnsub) this.chkUnsub();
    this.chkUnsub = F.onSnapshot(F.query(F.collection(db, 'checkins'), F.where('parentUid', '==', account.uid), F.where('date', '==', this.day)), snap => {
      this.checkins = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const seen = store.get('chkNotified', []);
      snap.docChanges().forEach(ch => {
        const c = ch.doc.data();
        if (ch.type === 'added' && !seen.includes(ch.doc.id) && c.at > Date.now() - 2 * 3600000) {
          seen.push(ch.doc.id);
          notify(t('kidCheckedInTitle', { n: c.kidName, p: t('p_' + c.prayer) }), c.mosque || '', 'chk-' + ch.doc.id);
        }
      });
      store.set('chkNotified', seen.slice(-200));
      this.emit();
    }, () => { });
  }
  stop() { this.unsubs.forEach(u => u()); this.unsubs = []; if (this.chkUnsub) this.chkUnsub(); this.chkUnsub = null; clearInterval(this.timer); this.started = false; this.live = {}; this.checkins = []; }
  /** status of a kid for a prayer today: 'in' | 'missed' | 'pending' | 'off' */
  statusOf(kid, prayer) {
    const c = this.checkins.find(x => x.kidId === kid.id && x.prayer === prayer);
    if (c) return { s: 'in', c };
    if (!(kid.monitor || {})[prayer]) return { s: 'off' };
    const st = prayerStatus(); if (!st) return { s: 'pending' };
    const end = (st.today.iqama[prayer] || st.today[prayer]) + CHECKIN_AFTER_IQAMA_MIN * 60000;
    return { s: Date.now() > end ? 'missed' : 'pending' };
  }
  checkMissed() {
    if (todayStr() !== this.day) this.subscribeCheckins();
    const fired = store.get('missFired', {});
    for (const kid of family.kids) {
      for (const p of ADHAN_PRAYERS) {
        const s = this.statusOf(kid, p);
        if (s.s !== 'missed') continue;
        const key = `${todayStr()}-${kid.id}-${p}`;
        if (fired[key]) continue;
        const st = prayerStatus();
        const end = (st.today.iqama[p] || st.today[p]) + CHECKIN_AFTER_IQAMA_MIN * 60000;
        fired[key] = Date.now();
        if (Date.now() - end > 3 * 3600000) continue; // too old, don't alert
        notify(t('noCheckinTitle', { n: kid.name, p: t('p_' + p) }), t('noCheckinBody'), 'miss-' + key);
        chime(1);
      }
    }
    for (const k of Object.keys(fired)) if (Date.now() - fired[k] > 3 * 864e5) delete fired[k];
    store.set('missFired', fired);
    this.emit();
  }
}
export const monitor = new Monitor();
account.addEventListener('change', () => {
  if (account.user && liveAvailable()) monitor.start(); else monitor.stop();
  if (account.isChildDevice) sharing.start();
});
