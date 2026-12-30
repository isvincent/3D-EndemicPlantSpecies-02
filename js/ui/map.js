/** MapLibre GL JS：臺灣真實立體地形與特有植物代表地點。 */
import { SPECIES, zoneById } from '../data/content.js';
let map = null;
export async function openMap(onPick) {
  if (map) { map.resize(); return; }
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/maplibre/maplibre-gl.css'; document.head.appendChild(l);
  const M = await import('../../vendor/maplibre/maplibre-gl.mjs'); M.setWorkerUrl(new URL('../../vendor/maplibre/maplibre-gl-worker.mjs', import.meta.url).href);
  const dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13 };
  map = new M.Map({ container: 'map', center: [121.0, 23.35], zoom: innerWidth < 700 ? 6.7 : 7.7, pitch: 46, bearing: -18, maxPitch: 78, minZoom: 6, maxBounds: [[115, 19], [127, 28]], attributionControl: { compact: true },
    style: { version: 8, sources: { base: { type: 'raster', tiles: ['https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18, attribution: '正射影像：內政部國土測繪中心｜地形：Mapzen, AWS Terrain Tiles' }, dem, hs: { ...dem } }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#a9c9cf' } }, { id: 'base', type: 'raster', source: 'base' }, { id: 'hs', type: 'hillshade', source: 'hs', paint: { 'hillshade-exaggeration': 0.3 } }], terrain: { source: 'dem', exaggeration: 1.7 } } });
  map.addControl(new M.NavigationControl({ visualizePitch: true })); map.on('error', () => {});
  const at = []; for (const id in SPECIES) { const s = SPECIES[id], e = document.createElement('button'); e.className = 'mk'; e.textContent = s.name; e.style.setProperty('--c', zoneById[s.zone].color); e.addEventListener('click', () => onPick(id)); const n = at.filter((p) => Math.hypot(p[0] - s.map[0], p[1] - s.map[1]) < 0.45).length; at.push(s.map); new M.Marker({ element: e, offset: [0, n * -27] }).setLngLat([s.map[1], s.map[0]]).addTo(map); }
}
