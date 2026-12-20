// One small map API for the whole app.
// Preferred: MapLibre GL (smooth WebGL vector map) with OpenFreeMap styles — free, no key, no limits.
// Fallback: Leaflet raster map (for phones without WebGL, or if the vector map cannot load).
import { settings } from './util.js';
import { loadLeaflet, OSM_TILES, OSM_ATTR } from './mosques.js';

const ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/';
const RTL = 'https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js';
const STYLE = name => `https://tiles.openfreemap.org/styles/${name}`;
const isDark = () => document.documentElement.dataset.theme === 'dark';
const isRtlUi = () => document.dir === 'rtl';

let mlP = null;
function loadMapLibre() {
  if (window.maplibregl && window.maplibregl.Map) return Promise.resolve(window.maplibregl);
  if (mlP) return mlP;
  mlP = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-ml]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = ML + 'maplibre-gl.css'; css.dataset.ml = '1';
      document.head.appendChild(css);
    }
    const s = document.createElement('script');
    s.src = ML + 'maplibre-gl.js';
    const to = setTimeout(() => fail(new Error('timeout')), 20000);
    const fail = e => { clearTimeout(to); mlP = null; s.remove(); reject(e); };
    s.onload = () => {
      clearTimeout(to);
      const g = window.maplibregl;
      if (!g || !g.Map) return fail(new Error('maplibre'));
      try { if (g.getRTLTextPluginStatus && g.getRTLTextPluginStatus() === 'unavailable') g.setRTLTextPlugin(RTL, true).catch(() => { }); } catch (e) { }
      resolve(g);
    };
    s.onerror = () => fail(new Error('maplibre'));
    document.head.appendChild(s);
  });
  return mlP;
}

export function webglSupported() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch (e) { return false; }
}

// Show place names in the app language (Arabic UI → Arabic names, others → Latin/English names)
function localizeLabels(map) {
  const ar = settings.lang === 'ar' || settings.lang === 'ur' || settings.lang === 'fa';
  const field = ar
    ? ['coalesce', ['get', 'name:ar'], ['get', 'name'], ['get', 'name:latin']]
    : ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
  for (const l of map.getStyle().layers || []) {
    if (l.type !== 'symbol') continue;
    const cur = map.getLayoutProperty(l.id, 'text-field');
    if (cur && JSON.stringify(cur).includes('name')) { try { map.setLayoutProperty(l.id, 'text-field', field); } catch (e) { } }
  }
}

function circlePolygon(lat, lng, meters, steps = 64) {
  const coords = [], dLat = meters / 111320, dLng = meters / (111320 * Math.max(.2, Math.cos(lat * Math.PI / 180)));
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * 2 * Math.PI; coords.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]); }
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] }, properties: {} };
}
const boundsFor = (lat, lng, meters) => {
  const dLat = meters / 111320, dLng = meters / (111320 * Math.max(.2, Math.cos(lat * Math.PI / 180)));
  return [[lat - dLat, lng - dLng], [lat + dLat, lng + dLng]];
};

/** Create a map inside `container`. Returns a small API, or throws if no map can be shown (e.g. offline first visit). */
export async function createMap(container, { center = [21.4225, 39.8262], zoom = 14 } = {}) {
  container.classList.add('mk-map');
  if (webglSupported()) {
    try { return await createGL(container, center, zoom); }
    catch (e) { console.warn('vector map unavailable, using basic map', e); container.innerHTML = ''; }
  }
  return createLeaflet(container, center, zoom);
}

async function createGL(container, center, zoom) {
  const ml = await loadMapLibre();
  if (!container.isConnected) throw new Error('gone');
  const dark = isDark();
  const map = new ml.Map({
    container, style: STYLE(dark ? 'dark' : 'liberty'), center: [center[1], center[0]], zoom,
    attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2), // lighter on 3x iPhone screens, still sharp
    fadeDuration: 150, refreshExpiredTiles: false, cooperativeGestures: false
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new ml.NavigationControl({ showCompass: false }), isRtlUi() ? 'top-left' : 'top-right');
  let circle = null;
  const addCircle = () => {
    if (!circle || !map.isStyleLoaded()) return;
    const data = circlePolygon(circle.lat, circle.lng, circle.m);
    const src = map.getSource('mk-radius');
    if (src) { src.setData(data); return; }
    map.addSource('mk-radius', { type: 'geojson', data });
    map.addLayer({ id: 'mk-radius-fill', type: 'fill', source: 'mk-radius', paint: { 'fill-color': '#0f7d5c', 'fill-opacity': .07 } });
    map.addLayer({ id: 'mk-radius-line', type: 'line', source: 'mk-radius', paint: { 'line-color': '#0f7d5c', 'line-width': 1.5, 'line-opacity': .55, 'line-dasharray': [2, 2] } });
  };
  // wait for the style; if the dark style fails, try the light one; if nothing loads, give up (caller falls back)
  const ready = await new Promise(res => {
    let triedLight = !dark;
    const ok = () => { clearTimeout(tm); res(true); };
    const tm = setTimeout(() => res(false), 15000);
    map.once('style.load', ok);
    map.on('error', e => {
      if (map.isStyleLoaded()) return;            // tile errors after load are harmless
      if (!triedLight) { triedLight = true; map.setStyle(STYLE('liberty')); map.once('style.load', ok); }
    });
  });
  if (!ready) { try { map.remove(); } catch (e) { } throw new Error('style'); }
  localizeLabels(map); addCircle();
  map.on('style.load', () => { localizeLabels(map); addCircle(); });
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => map.resize()) : null;
  if (ro) ro.observe(container);

  return {
    kind: 'gl',
    setView(lat, lng, z = map.getZoom()) { map.easeTo({ center: [lng, lat], zoom: z, duration: 450 }); },
    fitRadius(lat, lng, meters, animate = true) {
      const [[s, w], [n, e]] = boundsFor(lat, lng, meters);
      map.fitBounds([[w, s], [e, n]], { padding: 24, duration: animate ? 450 : 0 });
    },
    fitPoints(pts) {
      if (!pts.length) return;
      if (pts.length === 1) return this.setView(pts[0][0], pts[0][1], 16);
      const lats = pts.map(p => p[0]), lngs = pts.map(p => p[1]);
      map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 50, duration: 450, maxZoom: 16 });
    },
    setCircle(lat, lng, meters) { circle = { lat, lng, m: meters }; addCircle(); },
    addMarker({ lat, lng, html, className = '', popup, onClick }) {
      const el = document.createElement('div'); el.className = 'mk-pin ' + className; el.innerHTML = html;
      const mk = new ml.Marker({ element: el, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(map);
      if (popup) mk.setPopup(new ml.Popup({ offset: 26, closeButton: false, maxWidth: '240px' }).setHTML(popup));
      if (onClick) el.addEventListener('click', onClick);
      return { remove: () => mk.remove(), open: () => { if (popup && !mk.getPopup().isOpen()) mk.togglePopup(); }, el };
    },
    onUserMove(cb) { map.on('movestart', e => { if (e.originalEvent) cb(); }); },
    center() { const c = map.getCenter(); return { lat: c.lat, lng: c.lng }; },
    resize() { map.resize(); },
    remove() { if (ro) ro.disconnect(); try { map.remove(); } catch (e) { } }
  };
}

async function createLeaflet(container, center, zoom) {
  const L = await loadLeaflet();
  if (!container.isConnected) throw new Error('gone');
  const map = L.map(container, { zoomControl: false, attributionControl: true, preferCanvas: true }).setView(center, zoom);
  L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTR, updateWhenIdle: true, keepBuffer: 1 }).addTo(map);
  L.control.zoom({ position: isRtlUi() ? 'topleft' : 'topright' }).addTo(map);
  setTimeout(() => map.invalidateSize(), 200);
  let circle = null;
  return {
    kind: 'leaflet',
    setView(lat, lng, z = map.getZoom()) { map.setView([lat, lng], z); },
    fitRadius(lat, lng, meters) { map.fitBounds(boundsFor(lat, lng, meters), { padding: [10, 10] }); },
    fitPoints(pts) { if (!pts.length) return; pts.length === 1 ? map.setView(pts[0], 16) : map.fitBounds(pts, { padding: [40, 40] }); },
    setCircle(lat, lng, meters) { if (circle) circle.remove(); circle = L.circle([lat, lng], { radius: meters, weight: 1, opacity: .5, fillOpacity: .05 }).addTo(map); },
    addMarker({ lat, lng, html, className = '', popup, onClick }) {
      const mk = L.marker([lat, lng], { icon: L.divIcon({ className: 'mk-pin ' + className, html, iconSize: [36, 44], iconAnchor: [18, 44] }) }).addTo(map);
      if (popup) mk.bindPopup(popup);
      if (onClick) mk.on('click', onClick);
      return { remove: () => mk.remove(), open: () => popup && mk.openPopup(), el: null };
    },
    onUserMove(cb) { map.on('dragstart', cb); },
    center() { const c = map.getCenter(); return { lat: c.lat, lng: c.lng }; },
    resize() { map.invalidateSize(); },
    remove() { try { map.remove(); } catch (e) { } }
  };
}
