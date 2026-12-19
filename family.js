// Profiles (parent + kids) and learning progress (stars, lessons, Quran journey, prayer tracker, streak)
import { account } from './auth.js';
import { settings, store } from './util.js';

export const AVATARS = ['🧒', '👦', '👧', '🧕', '👳', '🧑', '👶', '🌙', '⭐', '🌟', '🦁', '🐪', '🐱', '🦋', '🌸', '🌴', '📖', '🕌'];
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const clone = o => JSON.parse(JSON.stringify(o || {}));

class Family extends EventTarget {
  constructor() {
    super();
    this.kids = store.get('local.kids.' + account.uid, []);
    this.selfData = store.get('local.data.' + account.uid, {});
    this.loaded = false;
    account.addEventListener('change', () => this.load());
    this.load();
  }
  emit() { this.dispatchEvent(new Event('change')); }
  async load() {
    await account.readyPromise;
    try { this.kids = await account.listKids(); } catch (e) { this.kids = []; }
    try { this.selfData = await account.getUserData(); } catch (e) { this.selfData = {}; }
    if (account.isChildDevice) { if (settings.activeProfile !== account.childLink.kidId) settings.activeProfile = account.childLink.kidId; }
    else if (settings.activeProfile && settings.activeProfile !== 'self' && !this.kids.some(k => k.id === settings.activeProfile)) settings.activeProfile = 'self';
    this.loaded = true;
    this.emit();
  }
  active() {
    const id = settings.activeProfile || 'self';
    if (id !== 'self') { const k = this.kids.find(x => x.id === id); if (k) return { ...k, isKid: true }; }
    return { id: 'self', name: account.user ? account.user.name : '', avatar: '🙂', isKid: false, progress: this.selfData.progress || {} };
  }
  isKidMode() { return this.active().isKid; }
  progressOf(id) {
    if (id === 'self') return this.selfData.progress || {};
    const k = this.kids.find(x => x.id === id); return (k && k.progress) || {};
  }
  /** mutate the active profile's progress */
  async update(fn) {
    const prof = this.active();
    const p = clone(prof.progress);
    p.stars = p.stars || 0;
    fn(p);
    p.lastActive = Date.now();
    // daily streak
    const td = todayStr();
    p.streak = p.streak || { last: '', count: 0 };
    if (p.streak.last !== td) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      p.streak.count = p.streak.last === todayStr(y) ? p.streak.count + 1 : 1;
      p.streak.last = td;
    }
    if (prof.isKid) {
      const kid = this.kids.find(k => k.id === prof.id);
      kid.progress = p;
      await account.saveKid(kid);
    } else {
      this.selfData = { ...this.selfData, progress: p };
      await account.saveUserData(this.selfData);
    }
    this.emit();
    return p;
  }
  addStars(n) { return this.update(p => { p.stars += n; }); }
  completeLesson(id, score, stars) {
    return this.update(p => {
      p.lessons = p.lessons || {};
      const prev = p.lessons[id];
      if (!prev || score > prev.score) {
        p.stars += Math.max(0, stars - (prev ? prev.stars || 0 : 0));
        p.lessons[id] = { score, stars, at: Date.now() };
      }
    });
  }
  markRead(idx, pages, done = true) {
    return this.update(p => {
      p.read = p.read || {};
      if (done && !p.read[idx]) { p.read[idx] = Date.now(); p.pages = (p.pages || 0) + pages; p.stars += 2; }
      if (!done && p.read[idx]) { delete p.read[idx]; p.pages = Math.max(0, (p.pages || 0) - pages); p.stars = Math.max(0, p.stars - 2); }
      p.pagesByDay = p.pagesByDay || {}; const d = todayStr();
      if (done) p.pagesByDay[d] = (p.pagesByDay[d] || 0) + pages;
    });
  }
  setHifz(surah, status) {
    return this.update(p => {
      p.hifz = p.hifz || {};
      const was = p.hifz[surah] && p.hifz[surah].status;
      if (status) p.hifz[surah] = { status, at: Date.now() }; else delete p.hifz[surah];
      if (status === 'done' && was !== 'done') p.stars += 5;
    });
  }
  togglePrayer(prayer, date = todayStr()) {
    return this.update(p => {
      p.prayers = p.prayers || {};
      const day = p.prayers[date] = p.prayers[date] || {};
      if (day[prayer]) { delete day[prayer]; p.stars = Math.max(0, p.stars - 1); } else { day[prayer] = Date.now(); p.stars += 1; }
      // keep the last 60 days only
      const keys = Object.keys(p.prayers).sort(); while (keys.length > 60) delete p.prayers[keys.shift()];
    });
  }
  async addKid(data) { const k = await account.saveKid({ name: data.name, avatar: data.avatar || AVATARS[0], age: data.age || '', goal: data.goal || 2, progress: {} }); await this.load(); return k; }
  async updateKid(id, patch) { const k = this.kids.find(x => x.id === id); if (!k) return; await account.saveKid({ ...k, ...patch }); await this.load(); }
  async removeKid(id) { await account.deleteKid(id); if (settings.activeProfile === id) settings.activeProfile = 'self'; await this.load(); }
  switchTo(id) { settings.activeProfile = id; this.emit(); }
}
export const family = new Family();

// Parent PIN (protects the parents panel & leaving kid mode)
async function hash(pin) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('muslim-pin|' + pin)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { return 'p' + pin; }
}
export async function setPin(pin) { store.set('parentPin', pin ? await hash(pin) : null); }
export const hasPin = () => !!store.get('parentPin', null);
export async function checkPin(pin) { return (await hash(pin)) === store.get('parentPin', null); }
