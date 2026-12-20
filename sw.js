// Muslim — Service Worker: full offline support
const VERSION = '4d98360548';
const SHELL = 'muslim-shell-' + VERSION;
const DATA = 'muslim-data-v1';
const FONTS = 'muslim-fonts-v1';
const AUDIO = 'muslim-audio-v1';
const MAPS = 'muslim-maps-v1';
const PRECACHE = [
  "./",
  "./achievements.js",
  "./adhan.js",
  "./adhkar.js",
  "./app.css",
  "./app.js",
  "./apple-touch-icon.png",
  "./audio.js",
  "./auth.js",
  "./badge-96.png",
  "./childlink.js",
  "./cities.js",
  "./config.js",
  "./duas.js",
  "./email.js",
  "./family.js",
  "./favicon-32.png",
  "./favicon.svg",
  "./geo.js",
  "./hadith.js",
  "./hijri.js",
  "./i18n-extra.js",
  "./i18n-feat.js",
  "./i18n-fix.js",
  "./i18n-map.js",
  "./i18n-mosq.js",
  "./i18n-new.js",
  "./i18n-owner.js",
  "./i18n-ui.js",
  "./i18n.js",
  "./icon-192.png",
  "./icon-512.png",
  "./idb.js",
  "./index.html",
  "./install.js",
  "./langpick.js",
  "./lessons-data.js",
  "./manifest.webmanifest",
  "./mapkit.js",
  "./maskable-192.png",
  "./maskable-512.png",
  "./mosque-core.js",
  "./mosques.js",
  "./names.js",
  "./onboard.js",
  "./prayer.js",
  "./quran.js",
  "./surahs.js",
  "./times.js",
  "./util.js",
  "./v-account.js",
  "./v-achieve.js",
  "./v-athkar.js",
  "./v-family.js",
  "./v-help.js",
  "./v-home.js",
  "./v-learn.js",
  "./v-listen.js",
  "./v-map.js",
  "./v-more.js",
  "./v-owner.js",
  "./v-qibla.js",
  "./v-quran.js",
  "./v-reader.js",
  "./v-settings.js",
  "./v-tasmee.js",
  "./v-tools.js"
];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&family=Scheherazade+New:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600&family=Tajawal:wght@400;500;700;800&family=Inter:wght@400;500;600;700&display=swap';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })));
    // fonts are best-effort (may fail offline)
    try {
      const fc = await caches.open(FONTS);
      const res = await fetch(FONT_CSS, { mode: 'cors' });
      if (res.ok) {
        await fc.put(FONT_CSS, res.clone());
        const css = await res.text();
        // Only the Arabic + basic Latin subsets are needed
        const blocks = css.split('/*').slice(1).filter(b => /^\s*(arabic|latin)\s*\*\//.test(b));
        const urls = blocks.map(b => (b.match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/) || [])[1]).filter(Boolean);
        await Promise.all(urls.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && fc.put(u, r)).catch(() => { })));
      }
    } catch (e) { }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [SHELL, DATA, FONTS, AUDIO, MAPS];
    for (const k of await caches.keys()) if (k.startsWith('muslim-') && !keep.includes(k)) await caches.delete(k);
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.disable(); } catch (e) { } }
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

function rangeResponse(req, res) {
  const range = req.headers.get('range');
  if (!range || res.type === 'opaque' || res.status !== 200) return res;
  // Blob slices are read lazily from disk, so a long recitation is not loaded fully into memory
  return res.blob().then(buf => {
    const size = buf.size;
    const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
    let start = m[1] ? parseInt(m[1], 10) : 0;
    let end = m[2] ? parseInt(m[2], 10) : size - 1;
    if (!m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
    end = Math.min(end, size - 1);
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(buf.slice(start, end + 1, res.headers.get('Content-Type') || 'audio/mpeg'), {
      status: 206, statusText: 'Partial Content',
      headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
    });
  });
}

async function cacheFirst(req, cacheName, { ignoreSearch = false } = {}) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req, { ignoreSearch, ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(() => { });
  return res;
}
// cache-first with a size cap (oldest entries are removed first) — used for map tiles
async function cacheLimited(req, cacheName, max) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) {
    await c.put(req, res.clone()).catch(() => { });
    c.keys().then(keys => { if (keys.length > max) keys.slice(0, keys.length - max + 50).forEach(k => c.delete(k)); }).catch(() => { });
  }
  return res;
}
async function staleWhileRevalidate(req, cacheName) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req, { ignoreVary: true });
  const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()).catch(() => { }); return res; }).catch(() => null);
  return hit || (await net) || new Response('', { status: 504 });
}
async function networkFirst(req, cacheName, timeout = 4000) {
  const c = await caches.open(cacheName);
  try {
    const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeout))]);
    if (res && res.ok) c.put(req, res.clone()).catch(() => { });
    return res;
  } catch (e) {
    const hit = await c.match(req, { ignoreVary: true });
    if (hit) return hit;
    throw e;
  }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Our server functions (/api/…) are live answers: never serve them from the app-file cache
  if (url.origin === location.origin && (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/'))) return;

  // App navigation → always serve the app shell (works offline)
  if (req.mode === 'navigate' && url.origin === location.origin) {
    event.respondWith((async () => {
      try {
        const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('t')), 3500))]);
        if (res && res.ok) { (await caches.open(SHELL)).put('./index.html', res.clone()).catch(() => { }); return res; }
        throw new Error('bad');
      } catch (e) {
        const c = await caches.open(SHELL);
        return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }

  // Downloaded audio (recitations & adhan) — served from cache, with Range support for seeking
  if (/\.(mp3|m4a|ogg|opus|wav)(\?|$)/i.test(url.pathname)) {
    event.respondWith((async () => {
      const c = await caches.open(AUDIO);
      const hit = await c.match(req.url, { ignoreVary: true, ignoreSearch: false });
      if (hit) return rangeResponse(req, hit);
      return fetch(req);
    })());
    return;
  }

  // Same-origin app files → cache first, refreshed in background
  if (url.origin === location.origin) {
    event.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req, { ignoreSearch: true });
      const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()).catch(() => { }); return res; }).catch(() => null);
      return hit || (await net) || new Response('', { status: 504 });
    })());
    return;
  }

  // Map library
  if (url.hostname === 'cdn.jsdelivr.net' && (url.pathname.includes('/leaflet@') || url.pathname.includes('/maplibre-gl@') || url.pathname.includes('/mapbox-gl-rtl-text@'))) { event.respondWith(cacheFirst(req, FONTS)); return; }
  // Vector map (OpenFreeMap): styles/fonts/sprites refresh in the background; tiles are versioned, keep the most recent ones
  if (url.hostname === 'tiles.openfreemap.org') {
    event.respondWith(/\.pbf$/.test(url.pathname) ? cacheLimited(req, MAPS, 700) : staleWhileRevalidate(req, MAPS));
    return;
  }
  // Firebase SDK (so login works offline after the first visit)
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) { event.respondWith(cacheFirst(req, FONTS)); return; }
  // Fonts
  if (url.hostname === 'fonts.googleapis.com') { event.respondWith(staleWhileRevalidate(req, FONTS)); return; }
  if (url.hostname === 'fonts.gstatic.com') { event.respondWith(cacheFirst(req, FONTS)); return; }

  // Quran data — immutable, cache first
  if (url.hostname === 'api.alquran.cloud' || (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('quran-api'))) {
    event.respondWith(cacheFirst(req, DATA));
    return;
  }
  // Reciter list — network first, offline fallback
  if (url.hostname === 'mp3quran.net' || url.hostname === 'www.mp3quran.net') {
    event.respondWith(networkFirst(req, DATA, 8000));
    return;
  }
  // everything else: default network
});

// Notification click → focus or open the app
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './#/home';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // app already open: bring it forward and tell it which screen to show
    for (const c of all) { if ('focus' in c) { await c.focus(); try { c.postMessage({ go: target }); } catch (e) { } return; } }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
