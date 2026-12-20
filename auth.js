// Accounts & cloud data.
// • With FIREBASE_CONFIG in config.js → live accounts (Firebase Auth + Firestore, works offline after first login)
// • Without it → accounts are kept on this phone only (same features, no server needed)
import { FIREBASE_CONFIG, OWNER_EMAIL, APP_CHECK_SITE_KEY } from './config.js';
import { store } from './util.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const lc = s => String(s || '').trim().toLowerCase();
const uidGen = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

async function sha256(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; }
}

class Account extends EventTarget {
  constructor() {
    super();
    this.mode = FIREBASE_CONFIG ? 'firebase' : 'local';
    this.user = null;     // {uid,email,name,role,blocked,createdAt}
    this.fb = null;       // firebase handles
    this.readyPromise = this.init();
  }
  emit() { this.dispatchEvent(new Event('change')); }
  get loggedIn() { return !!this.user; }
  isOwner() { return !!this.user && lc(this.user.email) === lc(OWNER_EMAIL) && lc(OWNER_EMAIL) !== 'owner@example.com'; }
  get uid() { return this.user ? this.user.uid : 'guest'; }

  async init() {
    if (this.mode === 'firebase') {
      try { await this.initFirebase(); return; }
      catch (e) {
        console.warn('Firebase unavailable', e);
        // offline before the SDK was ever cached → use the last known user (read-only)
        const cached = store.get('authCache', null);
        if (cached) { this.user = cached; this.offlineOnly = true; }
        else this.childLink = store.get('childLink', null);
        this.emit();
        return;
      }
    }
    const sess = store.get('local.session', null);
    const acc = sess && store.get('local.accounts', {})[sess];
    this.user = acc ? this.publicUser(acc) : null;
    this.emit();
  }
  publicUser(a) { return { uid: a.uid, email: a.email, name: a.name, role: lc(a.email) === lc(OWNER_EMAIL) ? 'owner' : 'parent', blocked: !!a.blocked, createdAt: a.createdAt }; }

  async initFirebase() {
    const [appM, authM, fsM] = await Promise.all([
      import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')
    ]);
    const app = appM.initializeApp(FIREBASE_CONFIG);
    // App Check (optional): proves requests come from this app, blocking bots and scripted abuse
    if (APP_CHECK_SITE_KEY) {
      try { const ac = await import(FB + 'firebase-app-check.js'); ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true }); }
      catch (e) { console.warn('App Check', e); }
    }
    const auth = authM.getAuth(app);
    let db;
    try { db = fsM.initializeFirestore(app, { localCache: fsM.persistentLocalCache({ tabManager: fsM.persistentMultipleTabManager() }) }); }
    catch (e) { db = fsM.getFirestore(app); }
    this.fb = { app, auth, db, A: authM, F: fsM };
    await new Promise(resolve => {
      let first = true;
      authM.onAuthStateChanged(auth, async u => {
        this.childLink = null;
        if (u && u.isAnonymous) {
          // a child's phone linked to a parent
          this.user = null; this.childUid = u.uid;
          try { const s = await fsM.getDoc(fsM.doc(db, 'links', u.uid)); this.childLink = s.exists() ? s.data() : null; } catch (e) { this.childLink = store.get('childLink', null); }
          if (this.childLink) store.set('childLink', this.childLink); else store.del('childLink');
        } else if (u) {
          let prof = {};
          try { const s = await fsM.getDoc(fsM.doc(db, 'users', u.uid)); prof = s.exists() ? s.data() : {}; } catch (e) { prof = store.get('authCache', {}) || {}; }
          this.user = { uid: u.uid, email: u.email, name: prof.name || u.displayName || (u.email || '').split('@')[0], role: lc(u.email) === lc(OWNER_EMAIL) ? 'owner' : 'parent', blocked: !!prof.blocked, createdAt: prof.createdAt || Date.now() };
          store.set('authCache', this.user);
        } else { this.user = null; this.childUid = null; store.del('authCache'); store.del('childLink'); }
        this.emit();
        if (first) { first = false; resolve(); }
      });
    });
  }

  // ---------- auth actions ----------
  async signUp(name, email, password, extra = {}) {
    await this.readyPromise;
    email = lc(email); name = String(name || '').trim();
    if (!name) throw err('nameRequired');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('auth/invalid-email');
    if (String(password).length < 6) throw err('auth/weak-password');
    if (this.mode === 'firebase') {
      if (!this.fb) throw err('auth/network-request-failed');
      const { auth, db, A, F } = this.fb;
      try {
        const cred = await A.createUserWithEmailAndPassword(auth, email, password);
        try { await A.updateProfile(cred.user, { displayName: name }); } catch (e) { }
        const doc = { name, email, role: 'parent', blocked: false, createdAt: Date.now(), ...extra };
        await F.setDoc(F.doc(db, 'users', cred.user.uid), doc);
        this.user = { uid: cred.user.uid, email, name, role: this.roleFor(email), blocked: false, createdAt: doc.createdAt };
        store.set('authCache', this.user); this.emit();
        return this.user;
      } catch (e) { throw mapErr(e); }
    }
    const accounts = store.get('local.accounts', {});
    if (Object.values(accounts).some(a => lc(a.email) === email)) throw err('auth/email-already-in-use');
    const a = { uid: uidGen(), email, name, passHash: await sha256(email + '|' + password), createdAt: Date.now(), blocked: false, ...extra };
    accounts[a.uid] = a; store.set('local.accounts', accounts);
    store.set('local.session', a.uid);
    this.user = this.publicUser(a); this.emit();
    return this.user;
  }
  get emailVerified() { return !!(this.fb && this.fb.auth.currentUser && this.fb.auth.currentUser.emailVerified); }
  async sendVerifyEmail() { if (this.fb && this.fb.auth.currentUser) await this.fb.A.sendEmailVerification(this.fb.auth.currentUser); }
  async refreshVerified() { if (this.fb && this.fb.auth.currentUser) { await this.fb.auth.currentUser.reload(); await this.fb.auth.currentUser.getIdToken(true); } return this.emailVerified; }
  roleFor(email) { return lc(email) === lc(OWNER_EMAIL) ? 'owner' : 'parent'; }

  async signIn(email, password) {
    await this.readyPromise;
    email = lc(email);
    if (this.mode === 'firebase') {
      if (!this.fb) throw err('auth/network-request-failed');
      try { await this.fb.A.signInWithEmailAndPassword(this.fb.auth, email, password); }
      catch (e) { throw mapErr(e); }
      await new Promise(r => {
        let tm = 0;
        const done = () => { clearTimeout(tm); this.removeEventListener('change', f); r(); };
        const f = () => { if (this.user) done(); };
        tm = setTimeout(done, 6000);
        this.addEventListener('change', f); f();
      });
    } else {
      const accounts = store.get('local.accounts', {});
      const a = Object.values(accounts).find(x => lc(x.email) === email);
      if (!a || a.passHash !== await sha256(email + '|' + password)) throw err('auth/invalid-credential');
      store.set('local.session', a.uid);
      this.user = this.publicUser(a); this.emit();
    }
    if (this.user && this.user.blocked) { await this.signOut(); throw err('blocked'); }
    return this.user;
  }
  async signOut() {
    if (this.mode === 'firebase' && this.fb) { try { await this.fb.A.signOut(this.fb.auth); } catch (e) { } }
    store.del('local.session'); store.del('authCache');
    this.user = null; this.emit();
  }
  async resetPassword(email) {
    await this.readyPromise;
    if (this.mode !== 'firebase') throw err('resetLocal');
    if (!this.fb) throw err('auth/network-request-failed');
    try { await this.fb.A.sendPasswordResetEmail(this.fb.auth, lc(email)); } catch (e) { throw mapErr(e); }
  }
  async updateName(name) {
    if (!this.user) return;
    name = String(name).trim().slice(0, 40); if (!name) return;
    if (this.mode === 'firebase' && this.fb) {
      await this.fb.F.setDoc(this.fb.F.doc(this.fb.db, 'users', this.uid), { name }, { merge: true });
      try { await this.fb.A.updateProfile(this.fb.auth.currentUser, { displayName: name }); } catch (e) { }
    } else {
      const accounts = store.get('local.accounts', {}); if (accounts[this.uid]) { accounts[this.uid].name = name; store.set('local.accounts', accounts); }
    }
    this.user.name = name; store.set('authCache', this.user); this.emit();
  }
  async deleteAccount(password) {
    if (!this.user) return;
    if (this.mode === 'firebase' && this.fb) {
      const { auth, A, F, db } = this.fb;
      try {
        const cred = A.EmailAuthProvider.credential(this.user.email, password);
        await A.reauthenticateWithCredential(auth.currentUser, cred);
        for (const k of await this.listKids()) await F.deleteDoc(F.doc(db, 'users', this.uid, 'kids', k.id));
        await F.deleteDoc(F.doc(db, 'users', this.uid));
        await A.deleteUser(auth.currentUser);
      } catch (e) { throw mapErr(e); }
    } else {
      const accounts = store.get('local.accounts', {});
      const a = accounts[this.uid];
      if (!a || a.passHash !== await sha256(lc(a.email) + '|' + password)) throw err('auth/invalid-credential');
      delete accounts[this.uid]; store.set('local.accounts', accounts); store.del('local.kids.' + this.uid); store.del('local.data.' + this.uid);
    }
    await this.signOut();
  }

  // ---------- per-user data (progress of the parent himself) ----------
  async getUserData() {
    if (!this.user) return store.get('local.data.guest', {});
    if (this.mode === 'firebase' && this.fb) {
      try { const s = await this.fb.F.getDoc(this.fb.F.doc(this.fb.db, 'users', this.uid)); return (s.exists() && s.data().data) || {}; } catch (e) { }
    }
    return store.get('local.data.' + this.uid, {});
  }
  async saveUserData(data) {
    store.set('local.data.' + this.uid, data);
    if (this.user && this.mode === 'firebase' && this.fb) {
      try { await this.fb.F.setDoc(this.fb.F.doc(this.fb.db, 'users', this.uid), { data, lastActive: Date.now() }, { merge: true }); } catch (e) { }
    }
  }

  // ---------- child phone (linked to a parent) ----------
  get isChildDevice() { return !this.user && !!this.childLink; }
  async signInAnon() {
    if (!this.fb) throw err('auth/network-request-failed');
    const cred = await this.fb.A.signInAnonymously(this.fb.auth).catch(e => { throw mapErr(e); });
    this.childUid = cred.user.uid; return cred.user.uid;
  }
  setChildLink(link) { this.childLink = link; if (link) store.set('childLink', link); else store.del('childLink'); this.emit(); }

  // ---------- kids ----------
  async listKids() {
    if (this.isChildDevice) {
      const { parentUid, kidId } = this.childLink;
      if (this.fb) {
        try { const s = await this.fb.F.getDoc(this.fb.F.doc(this.fb.db, 'users', parentUid, 'kids', kidId)); if (s.exists()) { const k = [{ id: kidId, ...s.data() }]; store.set('local.kids.child', k); return k; } } catch (e) { }
      }
      return store.get('local.kids.child', [{ id: kidId, name: this.childLink.kidName || '', avatar: '🧒', progress: {} }]);
    }
    if (!this.user) return store.get('local.kids.guest', []);
    if (this.mode === 'firebase' && this.fb) {
      const { F, db } = this.fb;
      try {
        const snap = await F.getDocs(F.collection(db, 'users', this.uid, 'kids'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        store.set('local.kids.' + this.uid, list);
        return list;
      } catch (e) { return store.get('local.kids.' + this.uid, []); }
    }
    return store.get('local.kids.' + this.uid, []);
  }
  async saveKid(kid) {
    kid = { ...kid };
    if (!kid.id) { kid.id = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); kid.createdAt = Date.now(); }
    kid.updatedAt = Date.now();
    if (this.isChildDevice) {
      store.set('local.kids.child', [kid]);
      // a child's phone may only change its own progress (enforced by firestore.rules)
      if (this.fb) { try { await this.fb.F.updateDoc(this.fb.F.doc(this.fb.db, 'users', this.childLink.parentUid, 'kids', kid.id), { progress: kid.progress || {}, updatedAt: kid.updatedAt }); } catch (e) { console.warn(e); } }
      return kid;
    }
    const key = 'local.kids.' + this.uid;
    const list = store.get(key, []);
    const i = list.findIndex(k => k.id === kid.id);
    if (i >= 0) list[i] = kid; else list.push(kid);
    store.set(key, list);
    if (this.user && this.mode === 'firebase' && this.fb) {
      const { F, db } = this.fb;
      const { id, ...rest } = kid;
      try { await F.setDoc(F.doc(db, 'users', this.uid, 'kids', id), { ...rest, parentUid: this.uid }); } catch (e) { console.warn(e); }
    }
    return kid;
  }
  async deleteKid(id) {
    const key = 'local.kids.' + this.uid;
    store.set(key, store.get(key, []).filter(k => k.id !== id));
    if (this.user && this.mode === 'firebase' && this.fb) {
      try { await this.fb.F.deleteDoc(this.fb.F.doc(this.fb.db, 'users', this.uid, 'kids', id)); } catch (e) { }
    }
  }

  // ---------- announcements & custom lessons (owner writes, everyone reads) ----------
  async listShared(col) {
    if (this.mode === 'firebase' && this.fb) {
      const { F, db } = this.fb;
      try {
        const snap = await F.getDocs(F.query(F.collection(db, col), F.orderBy('createdAt', 'desc'), F.limit(50)));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        store.set('cache.' + col, list);
        return list;
      } catch (e) { return store.get('cache.' + col, []); }
    }
    return store.get('local.' + col, []);
  }
  async addShared(col, item) {
    item = { ...item, createdAt: Date.now(), by: this.user ? this.user.email : '' };
    if (this.mode === 'firebase' && this.fb) {
      const { F, db } = this.fb;
      const ref = await F.addDoc(F.collection(db, col), item).catch(e => { throw mapErr(e); });
      return { id: ref.id, ...item };
    }
    const list = store.get('local.' + col, []);
    const it = { id: 's' + Date.now().toString(36), ...item };
    list.unshift(it); store.set('local.' + col, list);
    return it;
  }
  async deleteShared(col, id) {
    if (this.mode === 'firebase' && this.fb) { await this.fb.F.deleteDoc(this.fb.F.doc(this.fb.db, col, id)).catch(e => { throw mapErr(e); }); return; }
    store.set('local.' + col, store.get('local.' + col, []).filter(x => x.id !== id));
  }

  // ---------- owner tools ----------
  async ownerListUsers() {
    if (this.mode === 'firebase' && this.fb) {
      const { F, db } = this.fb;
      try {
        const snap = await F.getDocs(F.query(F.collection(db, 'users'), F.limit(1000)));
        return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
      } catch (e) { throw mapErr(e); }
    }
    return Object.values(store.get('local.accounts', {})).map(a => ({ uid: a.uid, email: a.email, name: a.name, createdAt: a.createdAt, blocked: !!a.blocked, lastActive: (store.get('local.data.' + a.uid, {}) || {}).lastActive }));
  }
  async ownerAllKids() {
    if (this.mode === 'firebase' && this.fb) {
      const { F, db } = this.fb;
      try { const snap = await F.getDocs(F.collectionGroup(db, 'kids')); return snap.docs.map(d => ({ id: d.id, ...d.data() })); }
      catch (e) { throw mapErr(e); }
    }
    const out = [];
    for (const uid of Object.keys(store.get('local.accounts', {}))) for (const k of store.get('local.kids.' + uid, [])) out.push({ ...k, parentUid: uid });
    return out;
  }
  async ownerSetBlocked(uid, blocked) {
    if (this.mode === 'firebase' && this.fb) {
      await this.fb.F.setDoc(this.fb.F.doc(this.fb.db, 'users', uid), { blocked }, { merge: true }).catch(e => { throw mapErr(e); });
      return;
    }
    const accounts = store.get('local.accounts', {}); if (accounts[uid]) { accounts[uid].blocked = blocked; store.set('local.accounts', accounts); }
  }
}

function err(code) { const e = new Error(code); e.code = code; return e; }
function mapErr(e) {
  const code = (e && e.code) || 'unknown';
  const known = ['auth/admin-restricted-operation', 'auth/email-already-in-use', 'auth/invalid-email', 'auth/weak-password', 'auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/too-many-requests', 'auth/network-request-failed', 'permission-denied', 'unavailable', 'auth/requires-recent-login', 'auth/operation-not-allowed'];
  const c = code === 'auth/wrong-password' || code === 'auth/user-not-found' ? 'auth/invalid-credential' : code;
  return err(known.includes(code) ? c : (code || 'unknown'));
}
export const errKey = e => 'err_' + String((e && e.code) || 'unknown').replace(/[^a-z]/gi, '_');

export const account = new Account();
