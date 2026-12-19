// Achievements (badges) and levels — computed from a profile's progress
import { COURSES, HIFZ_PATH, READ_LESSONS } from './lessons-data.js';

const JUZ_AMMA = Array.from({ length: 37 }, (_, i) => 78 + i);
const hifzDone = p => Object.entries(p.hifz || {}).filter(([, v]) => v.status === 'done').map(([k]) => +k);
const fullPrayerDays = p => Object.entries(p.prayers || {}).filter(([, d]) => ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].every(k => d[k])).map(([k]) => k).sort();
function longestRun(days) {
  let best = 0, run = 0, prev = null;
  for (const d of days) {
    const t = new Date(d + 'T12:00:00').getTime();
    run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  }
  return best;
}

export const BADGES = [
  { id: 'firstLesson', icon: '🎓', test: p => Object.keys(p.lessons || {}).filter(k => !k.startsWith('hifz-')).length >= 1 },
  { id: 'fiveLessons', icon: '📚', test: p => Object.keys(p.lessons || {}).filter(k => !k.startsWith('hifz-')).length >= 5 },
  { id: 'allLessons', icon: '🏅', test: p => COURSES.every(c => (p.lessons || {})[c.id]) },
  { id: 'lettersMaster', icon: '🔤', test: p => ((p.lessons || {}).letters || {}).stars >= 3 },
  { id: 'firstSurah', icon: '🌱', test: p => hifzDone(p).length >= 1 },
  { id: 'tenSurahs', icon: '🌿', test: p => hifzDone(p).length >= 10 },
  { id: 'juzAmma', icon: '🌳', test: p => JUZ_AMMA.every(s => hifzDone(p).includes(s)) },
  { id: 'hifzPath', icon: '🏆', test: p => HIFZ_PATH.every(s => hifzDone(p).includes(s)) },
  { id: 'firstTasmee', icon: '🎙️', test: p => Object.keys(p.tasmee || {}).length >= 1 },
  { id: 'perfectTasmee', icon: '💯', test: p => Object.values(p.tasmee || {}).some(x => x.best >= 100) },
  { id: 'pages100', icon: '📜', test: p => (p.pages || 0) >= 100 },
  { id: 'firstJuz', icon: '📖', test: p => [0, 1, 2, 3].every(i => (p.read || {})[i]) },
  { id: 'khatm', icon: '👑', test: p => READ_LESSONS.every((_, i) => (p.read || {})[i]) },
  { id: 'fivePrayers', icon: '🕌', test: p => fullPrayerDays(p).length >= 1 },
  { id: 'prayerWeek', icon: '🌙', test: p => longestRun(fullPrayerDays(p)) >= 7 },
  { id: 'streak7', icon: '🔥', test: p => (p.streakBest || (p.streak || {}).count || 0) >= 7 },
  { id: 'streak30', icon: '☄️', test: p => (p.streakBest || (p.streak || {}).count || 0) >= 30 },
  { id: 'stars100', icon: '⭐', test: p => (p.stars || 0) >= 100 },
  { id: 'stars500', icon: '🌟', test: p => (p.stars || 0) >= 500 },
  { id: 'stars1000', icon: '✨', test: p => (p.stars || 0) >= 1000 }
];

/** Adds newly earned badges to p.badges; returns their ids */
export function updateBadges(p) {
  p.badges = p.badges || {};
  p.streakBest = Math.max(p.streakBest || 0, (p.streak || {}).count || 0);
  const fresh = [];
  for (const b of BADGES) if (!p.badges[b.id] && b.test(p)) { p.badges[b.id] = Date.now(); fresh.push(b.id); }
  return fresh;
}

/** Level from stars: 1, 2, 3… each level needs a bit more */
export function levelOf(stars = 0) {
  let lvl = 1, need = 20, acc = 0;
  while (stars >= acc + need) { acc += need; lvl++; need = Math.round(need * 1.35); }
  return { level: lvl, into: stars - acc, need, pct: Math.round((stars - acc) / need * 100) };
}

/** Where a learner has reached — for the family board */
export function reachedOf(p = {}) {
  const done = hifzDone(p);
  const nextHifz = HIFZ_PATH.find(s => !done.includes(s));
  const learning = Object.entries(p.hifz || {}).filter(([, v]) => v.status === 'learning').sort((a, b) => b[1].at - a[1].at)[0];
  const nextRead = READ_LESSONS.findIndex((_, i) => !(p.read || {})[i]);
  return {
    hifzCount: done.length,
    memorizing: learning ? +learning[0] : nextHifz || null,
    readLesson: nextRead < 0 ? null : READ_LESSONS[nextRead],
    khatmPct: Math.round(Object.keys(p.read || {}).length / READ_LESSONS.length * 100),
    badges: Object.keys(p.badges || {}).length
  };
}
