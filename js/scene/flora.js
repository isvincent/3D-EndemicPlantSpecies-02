/** 植物模型：以程序繪製的葉片圖集 + 實體枝幹、花、毬果幾何組成，全部可實例化並隨風擺動。 */
import * as THREE from 'three';
import { BufferGeometryUtils as BGU } from 'three/addons';

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + (b - a) * rnd();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const N = 4; // 4×4 圖集
const CELL = { broad: 0, pinnate: 1, azalea: 2, fir: 3, spruce: 4, cypress: 5, juniper: 6, grass: 7, yellow: 8, capsule: 9, gold: 10, fern: 11, bark: 12, barkGrey: 13, white: 14, barkRed: 15 };

function drawAtlas(cs) {
  const c = document.createElement('canvas'); c.width = c.height = cs * N;
  const g = c.getContext('2d', { willReadFrequently: true });
  const cell = (i, fn) => { g.save(); g.translate((i % N) * cs, Math.floor(i / N) * cs); g.beginPath(); g.rect(2, 2, cs - 4, cs - 4); g.clip(); g.scale(cs / 256, cs / 256); fn(); g.restore(); };
  const leaf = (x, y, a, l, w, col, vein = 'rgba(255,255,220,.25)') => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill();
    if (vein) { g.strokeStyle = vein; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2, 0); g.lineTo(l * 0.9, 0); g.stroke(); } g.restore();
  };
  const twig = (x1, y1, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const hs = (h, s, l) => `hsl(${h + R(-7, 7)},${s}%,${l + R(-7, 7)}%)`;
  const clump = (h, s, l, n, len, w) => { for (let k = 0; k < n; k++) { const a = R(0, 6.28), r = Math.sqrt(rnd()) * 88; leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a + R(-1, 1), R(len * 0.7, len * 1.2), w, hs(h, s, l)); } };
  cell(CELL.broad, () => clump(105, 42, 30, 64, 42, 13));
  cell(CELL.gold, () => clump(40, 68, 46, 64, 38, 14));
  const pin = (x, y, a, L, h, s, l, w = 7, n = 9) => { const dx = Math.cos(a), dy = Math.sin(a); twig(x, y, x + dx * L, y + dy * L, 2, hs(h, 30, 28)); for (let i = 1; i <= n; i++) { const t = i / n, px = x + dx * L * t, py = y + dy * L * t, ll = 34 * (1 - t * 0.45); leaf(px, py, a + 1.05, ll, w, hs(h, s, l)); leaf(px, py, a - 1.05, ll, w, hs(h, s, l)); } };
  cell(CELL.pinnate, () => { for (let i = 0; i < 8; i++) pin(128, 128, i * 0.785 + R(-0.2, 0.2), R(86, 108), 96, 42, 32); });
  cell(CELL.azalea, () => { for (let k = 0; k < 15; k++) { const x = R(50, 206), y = R(50, 206); for (let i = 0; i < 7; i++) leaf(x, y, i * 0.9 + R(-0.2, 0.2), R(34, 52), 6.5, hs(112, 34, 31)); } });
  const needles = (h, s, l, dens, len, comb) => {
    const br = (x, y, a, L, d) => { const dx = Math.cos(a), dy = Math.sin(a); twig(x, y, x + dx * L, y + dy * L, d ? 3 : 5, '#5a4634'); for (let i = 0; i < L / dens; i++) { const t = i * dens; for (const sg of [-1, 1]) { const na = a + sg * (comb ? 1.25 : R(0.5, 1.2)); twig(x + dx * t, y + dy * t, x + dx * t + Math.cos(na) * len, y + dy * t + Math.sin(na) * len, 3.1, hs(h, s, l)); } } };
    br(128, 250, -1.571, 226, 0); for (let i = 0; i < 6; i++) { const y = 216 - i * 32, L = 96 - i * 12; br(128, y, -0.62, L, 1); br(128, y, -2.52, L, 1); }
  };
  cell(CELL.fir, () => needles(150, 24, 29, 5, 17, true));
  cell(CELL.spruce, () => needles(128, 28, 27, 4.5, 14, false));
  cell(CELL.cypress, () => { const fr = (x, y, a, L, d) => { if (L < 7) return; const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; twig(x, y, ex, ey, Math.max(3.4, 8 - d * 1.6), hs(118, 34, 27 + d * 3)); if (d < 4) { for (let i = 1; i <= 4; i++) { const t = i / 4.4; fr(x + (ex - x) * t, y + (ey - y) * t, a + 0.68, L * 0.46 * (1.15 - t * 0.5), d + 1); fr(x + (ex - x) * t, y + (ey - y) * t, a - 0.68, L * 0.46 * (1.15 - t * 0.5), d + 1); } } }; for (const a of [-1.57, -0.95, -2.2, -0.35, -2.8]) fr(128, 236, a, a === -1.57 ? 190 : 140, 0); });
  cell(CELL.juniper, () => { for (let k = 0; k < 26; k++) { const x = R(44, 212), y = R(44, 212), a = R(0, 6.28); for (let i = 0; i < 15; i++) { const px = x + Math.cos(a) * i * 3, py = y + Math.sin(a) * i * 3; for (const s of [-0.7, 0.7]) twig(px, py, px + Math.cos(a + s) * 10, py + Math.sin(a + s) * 10, 3, hs(140, 24, 31)); } } });
  cell(CELL.grass, () => { for (let i = 0; i < 46; i++) { const x = R(40, 216), top = R(20, 120), bend = R(-54, 54); g.strokeStyle = hs(74, 38, 40); g.lineWidth = R(3.5, 6); g.beginPath(); g.moveTo(128 + (x - 128) * 0.5, 254); g.quadraticCurveTo(x, 150, x + bend, top); g.stroke(); } });
  cell(CELL.yellow, () => { for (let k = 0; k < 7; k++) { const a = -1.57 + (k - 3) * 0.32, L = R(150, 205); twig(128, 244, 128 + Math.cos(a) * L, 244 + Math.sin(a) * L, 3, '#8a8a30'); for (let i = 4; i < 26; i++) { const t = i / 26, px = 128 + Math.cos(a) * L * t, py = 244 + Math.sin(a) * L * t; for (let j = 0; j < 3; j++) { g.fillStyle = hs(49, 95, 55); g.beginPath(); g.arc(px + R(-13, 13) * (1.2 - t * 0.6), py + R(-11, 11), R(3, 6), 0, 7); g.fill(); } } } });
  cell(CELL.capsule, () => { for (let k = 0; k < 46; k++) { const x = R(34, 222), y = R(34, 222), r = R(12, 19), a = R(0, 6); const col = hs(8, 56, 48); for (let i = 0; i < 3; i++) leaf(x - Math.cos(a + i * 2.09) * r * 0.4, y - Math.sin(a + i * 2.09) * r * 0.4, a + i * 2.09, r * 1.7, r * 0.8, col, 'rgba(255,220,200,.45)'); } });
  cell(CELL.fern, () => { for (let i = 0; i < 9; i++) pin(128, 128, i * 0.698, 116, 92, 45, 34, 5, 13); });
  const bark = (i, h, s, l) => cell(i, () => { g.fillStyle = `hsl(${h},${s}%,${l}%)`; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 420; k++) { const x = R(0, 256), y = R(-30, 256); g.strokeStyle = `hsla(${h + R(-6, 6)},${s}%,${l + R(-15, 13)}%,.55)`; g.lineWidth = R(1, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-6, 6), y + R(20, 90)); g.stroke(); } });
  bark(CELL.bark, 28, 22, 33); bark(CELL.barkGrey, 38, 8, 52); bark(CELL.barkRed, 16, 36, 34);
  cell(CELL.white, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); });
  // 透明處填入葉色，避免 mipmap 產生黑邊
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  const avg = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
  const ci = (i) => { const px = (i / 4) % c.width, py = Math.floor(i / 4 / c.width); return Math.floor(px / cs) + Math.floor(py / cs) * N; };
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const a = avg[ci(i)]; a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++; }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 128) { const a = avg[ci(i)]; if (a[3]) { d[i] = a[0] / a[3]; d[i + 1] = a[1] / a[3]; d[i + 2] = a[2] / a[3]; } }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), c.width, c.height);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const uvOf = (cell, u, v) => { const e = 0.012; return [((cell % N) + e + u * (1 - 2 * e)) / N, (Math.floor(cell / N) + e + (1 - v) * (1 - 2 * e)) / N]; };

/** 幾何累積器 */
class Mesher {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; }
  get count() { return this.p.length / 3; }
  card(center, up, right, w, h, cell, normal, sway, tint = 1, base = false) {
    const s = this.count, col = Array.isArray(tint) ? tint : [tint, tint, tint];
    for (const [a, b] of [[-0.5, base ? 0 : -0.5], [0.5, base ? 0 : -0.5], [0.5, base ? 1 : 0.5], [-0.5, base ? 1 : 0.5]]) {
      this.p.push(center.x + right.x * w * a + up.x * h * b, center.y + right.y * w * a + up.y * h * b, center.z + right.z * w * a + up.z * h * b);
      this.n.push(normal.x, normal.y, normal.z); this.u.push(...uvOf(cell, a + 0.5, base ? b : b + 0.5)); this.c.push(...col); this.s.push(sway);
    }
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  /** 沿曲線的漸細枝幹 */
  tube(pts, r0, r1, seg, cell, opt = {}) {
    const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0], pts[1]);
    const n = opt.n || Math.max(2, pts.length * 2), s0 = this.count, flute = opt.flute || 0, up = V(0.13, 0.21, 0.97).normalize();
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = curve.getPoint(t), tan = curve.getTangent(t);
      const a = V(0, 0, 0).crossVectors(up, tan).normalize(), b = V(0, 0, 0).crossVectors(tan, a);
      const flare = opt.flare ? 1 + opt.flare * Math.pow(1 - t, 7) : 1;
      for (let j = 0; j <= seg; j++) {
        const th = j / seg * 6.28318, r = (r0 + (r1 - r0) * t) * flare * (1 + flute * Math.sin(th * 5 + t * 3) * (1.2 - t));
        const d = a.clone().multiplyScalar(Math.cos(th)).addScaledVector(b, Math.sin(th));
        this.p.push(c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); this.n.push(d.x, d.y, d.z);
        const vv = (t * (opt.rep || 3)) % 1; this.u.push(...uvOf(cell, Math.abs((j / seg) * 2 - 1), Math.abs(vv * 2 - 1)));
        const k = opt.tint || 1; this.c.push(...(Array.isArray(k) ? k : [k, k, k])); this.s.push((opt.sway || 0) * t);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = s0 + i * (seg + 1) + j, b = a + seg + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); }
    return curve;
  }
  /** 加入任意純色幾何 */
  geo(g, m, color, sway = 0.1) {
    const s = this.count, q = g.index ? g : BGU.mergeVertices(g); const pos = q.attributes.position, nor = q.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), v = V(0, 0, 0), col = new THREE.Color(color), w = uvOf(CELL.white, 0.5, 0.5);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(...w); this.c.push(col.r, col.g, col.b); this.s.push(sway); }
    for (let i = 0; i < q.index.count; i++) this.i.push(s + q.index.getX(i));
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
const M4 = (pos, quat, sc) => new THREE.Matrix4().compose(pos, quat || new THREE.Quaternion(), typeof sc === 'number' ? V(sc, sc, sc) : sc || V(1, 1, 1));
const qTo = (dir) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());

/** 橢球樹冠：外殼卡片，法線朝外，得到柔和的立體受光 */
function crown(m, c, rx, ry, rz, n, size, cell, sway = 0.5, t0 = 0.62, t1 = 1.12) {
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + R(-0.3, 0.3), k = R(0.62, 1.02), d = V(Math.cos(a) * r, y, Math.sin(a) * r);
    const pos = V(c.x + d.x * rx * k, c.y + d.y * ry * k, c.z + d.z * rz * k), up = V(R(-0.6, 0.6), 1, R(-0.6, 0.6)).normalize(), right = V(0, 0, 0).crossVectors(up, d.clone().add(V(R(-0.7, 0.7), R(-0.3, 0.3), R(-0.7, 0.7)))).normalize();
    const nor = d.clone().multiplyScalar(0.8).add(V(0, 0.45, 0)).normalize(), light = t0 + (t1 - t0) * (0.35 + 0.65 * (d.y * 0.5 + 0.5)) * k, s = size * R(0.8, 1.25);
    m.card(pos, up, right, s, s, cell, nor, sway, light);
  }
}
/** 針葉樹：分層輪生枝 */
function conifer(m, { h, r, layers, per, cell, droop = 0.15, start = 0.16, bark = CELL.bark, tr = 0.3, lean = 0, shape = 1, size = 1, tint = 1, round = 0, bare = 0 }) {
  m.tube([V(0, -0.4, 0), V(lean * 0.4, h * 0.5, 0), V(lean, h, 0)], tr, 0.04, 9, bark, { n: 9, flare: 0.8, rep: Math.max(2, h / 4), flute: 0.03, sway: 0.15 });
  for (let i = 0; i < layers; i++) {
    const t = start + (1 - start) * (i / (layers - 1)), y = h * t; let L = r * Math.pow(1 - t, shape) + r * 0.09; if (round) L = r * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.15 + 0.06) * 1.57), 0.8);
    L *= R(0.82, 1.12); const cnt = Math.max(4, Math.round(per * (0.55 + 0.45 * L / r)));
    for (let j = 0; j < cnt; j++) {
      if (rnd() < bare) continue;
      const a = j / cnt * 6.283 + i * 1.1 + R(-0.18, 0.18), out = V(Math.cos(a), 0, Math.sin(a)), dir = V(out.x, -droop + t * 0.5 + R(-0.08, 0.08), out.z).normalize(), side = V(-out.z, 0, out.x), l = L * R(0.85, 1.1), base = V(lean * t * t + out.x * 0.05, y, out.z * 0.05);
      const nor = V(out.x * 0.55, 0.85, out.z * 0.55).normalize(), li = (0.62 + 0.4 * t + R(-0.08, 0.08)) * tint, w = l * 0.86 * size;
      m.card(base, dir, side.clone().addScaledVector(V(0, 1, 0), 0.34).normalize(), w, l * 1.1, cell, nor, 0.25 + 0.4 * t, li, true);
      m.card(base, dir, side.clone().addScaledVector(V(0, 1, 0), -0.34).normalize(), w, l * 1.1, cell, nor, 0.25 + 0.4 * t, li * 0.86, true);
    }
  }
}

/** 五瓣花 */
function flower5(m, pos, dir, size, col, throat, sway) {
  const q = qTo(dir), pet = new THREE.SphereGeometry(1, 7, 5, 0, 6.283, 0, 1.5);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566, lq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)); const off = V(Math.cos(a) * size * 0.55, size * 0.18, Math.sin(a) * size * 0.55).applyQuaternion(q); const tilt = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5); m.geo(pet, M4(pos.clone().add(off), q.clone().multiply(lq).multiply(tilt), V(size * 0.56, size * 0.12, size * 0.36)), i === 0 ? throat : col, sway); }
  m.geo(new THREE.CylinderGeometry(size * 0.04, size * 0.03, size * 0.9, 4), M4(pos.clone().addScaledVector(dir, size * 0.4), q), 0xf6d9e6, sway);
}

export const BUILD = {
  koelreuteria(hero) {
    const m = new Mesher(), h = 8.6; m.tube([V(0, -0.3, 0), V(0.15, 1.8, 0.1), V(-0.05, 3.6, 0)], 0.3, 0.18, 9, CELL.barkGrey, { flare: 0.7, n: 6 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; m.tube([V(-0.05, 3.3, 0), V(Math.cos(a) * 1.3, 4.7, Math.sin(a) * 1.3), V(Math.cos(a) * 2.3, 6.1, Math.sin(a) * 2.3)], 0.12, 0.03, 5, CELL.barkGrey, { sway: 0.2 }); }
    crown(m, V(0, h * 0.66, 0), 3.1, 2.3, 3.1, hero ? 330 : 70, hero ? 1.25 : 2.3, CELL.pinnate);
    const n = hero ? 60 : 16; for (let i = 0; i < n; i++) { const a = i * 2.4, y = 0.35 + 0.62 * (i / n), r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r), p = V(d.x * 3.2, h * 0.66 + d.y * 2.3, d.z * 3.2), up = V(d.x * 0.5, 1, d.z * 0.5).normalize(), rt = V(0, 0, 0).crossVectors(up, V(Math.cos(a + 1), 0.1, Math.sin(a + 1))).normalize(); const s = hero ? 1.05 : 1.7; m.card(p, up, rt, s, s, i % 5 < 3 ? CELL.yellow : CELL.capsule, d, 0.6, 1.1, true); }
    return m.build();
  },
  cycas(hero) {
    const m = new Mesher(), h = hero ? 2.1 : 1.1; m.tube([V(0, -0.2, 0), V(0.04, h * 0.5, 0), V(0, h, 0)], 0.3, 0.26, 12, CELL.bark, { n: 12, rep: 5, flute: 0.1 });
    const cnt = hero ? 38 : 16, lf = hero ? 26 : 11;
    for (let i = 0; i < cnt; i++) {
      const a = i * 2.39996, tier = i / cnt, el = 1.25 - tier * 1.45, L = R(1.35, 1.65), out = V(Math.cos(a), 0, Math.sin(a)), side = V(-out.z, 0, out.x); let prev = V(out.x * 0.12, h, out.z * 0.12);
      for (let k = 1; k <= lf; k++) {
        const t = k / lf, e = el - t * t * 1.15, p = prev.clone().addScaledVector(out, Math.cos(e) * L / lf).add(V(0, Math.sin(e) * L / lf, 0)); const dir = p.clone().sub(prev).normalize(), nn = V(0, 0, 0).crossVectors(side, dir).normalize(); if (nn.y < 0) nn.negate(); const ll = 0.34 * Math.sin(Math.min(1, t * 1.25 + 0.12) * 2.6) + 0.05, g = 0.75 + t * 0.35, w = 0.03 * (lf < 15 ? 2.2 : 1);
        for (const s of [-1, 1]) { const tip = p.clone().addScaledVector(side, s * ll).addScaledVector(dir, ll * 0.42).addScaledVector(nn, ll * 0.24), b = m.count; for (const q of [p.clone().addScaledVector(dir, -w), p.clone().addScaledVector(dir, w), tip]) { m.p.push(q.x, q.y, q.z); m.n.push(nn.x * 0.7, nn.y * 0.7 + 0.35, nn.z * 0.7); m.u.push(...uvOf(CELL.white, 0.5, 0.5)); m.c.push(0.05 * g, 0.19 * g, 0.045 * g); m.s.push(0.35 * t); } m.i.push(b, b + 1, b + 2); }
        m.geo(new THREE.CylinderGeometry(0.012, 0.014, L / lf * 1.1, 4), M4(p.clone().lerp(prev, 0.5), qTo(dir)), 0x6f7c34, 0.35 * t); prev = p;
      }
    }
    m.geo(new THREE.SphereGeometry(0.27, 14, 9), M4(V(0, h + 0.1, 0), null, V(1, 0.8, 1)), 0xc08a3c, 0); if (hero) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.24; m.geo(new THREE.ConeGeometry(0.045, 0.2, 4), M4(V(Math.cos(a) * r, h + 0.2 + (i % 5) * 0.02, Math.sin(a) * r), qTo(V(Math.cos(a), 1.2, Math.sin(a)))), 0xd9a95a, 0); }
    return m.build();
  },
  lily(hero) {
    const m = new Mesher(), n = hero ? 7 : 1;
    for (let k = 0; k < n; k++) {
      const a = k * 2.2, r = k ? R(0.25, 0.7) : 0, h = R(0.95, 1.4), bx = Math.cos(a) * r, bz = Math.sin(a) * r, top = V(bx + R(-0.12, 0.12), h, bz + R(-0.12, 0.12)); m.tube([V(bx, 0, bz), V(bx, h * 0.5, bz), top], 0.022, 0.014, 5, CELL.white, { tint: [0.13, 0.22, 0.06], sway: 0.5 });
      for (let i = 0; i < 30; i++) { const t = 0.08 + i / 34, la = i * 2.4, o = V(Math.cos(la), 0.35, Math.sin(la)).normalize(), p = V(bx, 0, bz).lerp(top, t); m.geo(new THREE.ConeGeometry(0.014, 0.21, 4), M4(p.clone().addScaledVector(o, 0.1), qTo(o), V(1, 1, 0.35)), 0x3f7a2c, 0.5 * t); }
      const fl = hero ? 2 + (k % 2) : 2;
      for (let f = 0; f < fl; f++) {
        const fa = a + f * 6.283 / fl, d = V(Math.cos(fa), 0.12, Math.sin(fa)).normalize(), q = qTo(d);
        for (let i = 0; i < 6; i++) { // 喇叭狀：六片反捲花被
          const g = new THREE.PlaneGeometry(1, 1, 3, 6), ps = g.attributes.position; for (let v = 0; v < ps.count; v++) { const u = ps.getX(v), t = ps.getY(v) + 0.5, wd = 0.115 * Math.sin(Math.min(1, t * 0.86 + 0.18) * 3.0), rr = 0.02 + 0.05 * t * t + 0.055 * Math.pow(t, 6), an = i * 1.0472 + u * wd / (rr + 0.012); ps.setXYZ(v, Math.cos(an) * rr, 0.3 * t - 0.05 * Math.pow(t, 9), Math.sin(an) * rr); } g.computeVertexNormals();
          m.geo(g, M4(top.clone(), q), i % 2 ? 0xffffff : 0xf7eef0, 0.6);
        }
        for (let i = 0; i < 3; i++) { const an = i * 2.094; m.geo(new THREE.SphereGeometry(0.012, 5, 4), M4(top.clone().add(V(Math.cos(an) * 0.03, 0.27, Math.sin(an) * 0.03).applyQuaternion(q)), q, V(0.7, 1.8, 0.7)), 0xc7892b, 0.6); }
      }
    }
    return m.build();
  },
  azalea(hero) { return shrub({ r: 0.85, h: 0.95, n: hero ? 130 : 26, size: hero ? 0.42 : 0.8, cell: CELL.azalea, flowers: hero ? 58 : 16, fs: hero ? 0.13 : 0.2, col: 0xd865a8, throat: 0xa82a74 }); },
  rhodo(hero) {
    const m = new Mesher(); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.tube([V(0, -0.1, 0), V(Math.cos(a) * 0.35, 0.4, Math.sin(a) * 0.35), V(Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.7)], 0.05, 0.02, 5, CELL.bark); }
    crown(m, V(0, 0.75, 0), 1.05, 0.62, 1.05, hero ? 130 : 28, hero ? 0.46 : 0.85, CELL.azalea, 0.25, 0.5, 0.95);
    const n = hero ? 17 : 7; for (let i = 0; i < n; i++) { const y = 0.25 + 0.72 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.4, d = V(Math.cos(a) * r, y, Math.sin(a) * r), c = V(d.x * 1.05, 0.78 + d.y * 0.62, d.z * 1.05), pk = i % 4 === 0; const k = hero ? 9 : 3; for (let j = 0; j < k; j++) { const b = j * 2.4, e = (j ? V(Math.cos(b) * 0.8, 0.9 - (j / k) * 0.8, Math.sin(b) * 0.8) : V(0, 1, 0)).applyQuaternion(qTo(d)).normalize(); flower5(m, c.clone().addScaledVector(e, 0.12), e, hero ? 0.085 : 0.15, pk ? 0xf1a6bd : 0xfdf3f3, pk ? 0xdb6f92 : 0xf3b9c4, 0.3); } }
    return m.build();
  },
  keteleeria(hero) { const m = new Mesher(); conifer(m, { h: 13, r: 4.6, layers: hero ? 15 : 7, per: hero ? 11 : 6, cell: CELL.fir, droop: -0.02, start: 0.34, tr: 0.48, round: 1, size: 0.8, tint: 1.22, bark: CELL.barkGrey }); cones(m, hero ? 26 : 0, 13, 4.0, 0.5, 0x8a7a3e, 0.3, 1); return m.build(); },
  redcypress(hero) {
    const m = new Mesher(), h = 23; m.tube([V(0, -0.8, 0), V(0.1, h * 0.3, 0), V(-0.1, h * 0.6, 0.1), V(0.1, h * 0.88, 0)], 1.65, 0.28, hero ? 26 : 10, CELL.barkRed, { flare: 0.75, flute: 0.09, n: 16, rep: 6 });
    m.tube([V(0.3, h * 0.34, 0.2), V(1.7, h * 0.52, 0.9), V(1.9, h * 0.84, 1.0)], 0.75, 0.16, 10, CELL.barkRed, { n: 8, flute: 0.05, rep: 4 });
    const br = hero ? 26 : 9; for (let i = 0; i < br; i++) { const t = 0.42 + 0.56 * (i / br), a = i * 2.4, L = 4.6 * (1.15 - t * 0.75), y = h * t, o = V(Math.cos(a), 0, Math.sin(a)), end = V(o.x * L, y + 0.5, o.z * L); m.tube([V(0, y - 0.5, 0), V(o.x * L * 0.55, y + 0.15, o.z * L * 0.55), end], 0.2, 0.05, 5, CELL.barkRed, { n: 4, sway: 0.2 }); crown(m, V(end.x * 0.8, end.y + 0.1, end.z * 0.8), 1.9, 0.75, 1.9, hero ? 26 : 9, hero ? 1.5 : 2.3, CELL.cypress, 0.35, 0.55, 1.05); }
    crown(m, V(0.3, h * 0.94, 0.2), 2.1, 1.7, 2.1, hero ? 60 : 16, hero ? 1.5 : 2.3, CELL.cypress, 0.4, 0.6, 1.1);
    if (hero) for (let i = 0; i < 70; i++) { const a = R(0, 6.28), y = R(0.1, 8), r = 1.72 - y * 0.055 + (y < 1 ? 0.5 : 0), o = V(Math.cos(a), 0, Math.sin(a)); m.card(V(o.x * r, y, o.z * r), V(o.x * 0.5, 0.86, o.z * 0.5).normalize(), V(-o.z, 0, o.x), 0.55, 0.55, CELL.fern, o, 0.15, [0.75, 1, 0.5]); }
    return m.build();
  },
  yellowcypress(hero) { const m = new Mesher(); conifer(m, { h: 17, r: 3.3, layers: hero ? 21 : 9, per: hero ? 10 : 6, cell: CELL.cypress, droop: 0.18, start: 0.26, tr: 0.62, bark: CELL.barkRed, shape: 0.62, size: 1.05, tint: 1.12 }); cones(m, hero ? 40 : 0, 17, 2.8, 0.45, 0x9a6b3a, 0.13, 0, true); return m.build(); },
  spruce(hero) { const m = new Mesher(); conifer(m, { h: 19, r: 3.2, layers: hero ? 24 : 10, per: hero ? 10 : 6, cell: CELL.spruce, droop: 0.26, start: 0.16, tr: 0.5, bark: CELL.barkGrey, shape: 0.8 }); cones(m, hero ? 34 : 0, 19, 2.4, 0.62, 0x8d5b34, 0.34, -1); return m.build(); },
  fir(hero) { const m = new Mesher(); conifer(m, { h: 13.5, r: 3.0, layers: hero ? 19 : 9, per: hero ? 11 : 6, cell: CELL.fir, droop: 0.1, start: 0.1, tr: 0.36, bark: CELL.barkGrey, shape: 0.92, tint: 1.05 }); cones(m, hero ? 34 : 0, 13.5, 1.5, 0.6, 0x4a4275, 0.3, 1, false, 0.9); return m.build(); },
  juniper(hero) {
    const m = new Mesher(), k = hero ? 7 : 3; for (let i = 0; i < k; i++) { const a = -0.7 + i * (hero ? 0.36 : 0.7), L = R(1.8, 3.1), o = V(Math.cos(a), 0, Math.sin(a)), s = V(-o.z, 0, o.x); m.tube([V(0, -0.1, 0), o.clone().multiplyScalar(L * 0.3).addScaledVector(s, R(-0.4, 0.4)).add(V(0, R(0.3, 0.7), 0)), o.clone().multiplyScalar(L * 0.65).addScaledVector(s, R(-0.5, 0.5)).add(V(0, R(0.2, 0.7), 0)), o.clone().multiplyScalar(L).add(V(0, R(0.6, 1.1), 0))], 0.19, 0.05, 7, CELL.barkGrey, { n: 10, flute: 0.12, tint: 1.2 }); for (const t of [0.5, 0.78, 1]) crown(m, o.clone().multiplyScalar(L * t).add(V(0, 0.75 * t + 0.2, 0)), 0.8, 0.42, 0.8, hero ? 30 : 9, hero ? 0.55 : 0.95, CELL.juniper, 0.22, 0.6, 1.1); }
    if (hero) for (let i = 0; i < 5; i++) { const a = 2.4 + i * 0.4; m.tube([V(0, 0.1, 0), V(Math.cos(a) * 0.5, 0.6, Math.sin(a) * 0.5), V(Math.cos(a) * R(0.7, 1.2), R(0.9, 1.5), Math.sin(a) * 0.9)], 0.09, 0.015, 5, CELL.barkGrey, { tint: 1.7 }); } return m.build();
  },
  edelweiss(hero) {
    const m = new Mesher(), n = hero ? 24 : 7;
    for (let k = 0; k < n; k++) { const a = k * 2.4, r = 0.075 * Math.sqrt(k) * (hero ? 1 : 1.4), x = Math.cos(a) * r, z = Math.sin(a) * r, h = R(0.09, 0.15), s = hero ? 0.055 : 0.08;
      m.geo(new THREE.CylinderGeometry(0.004, 0.006, h, 4), M4(V(x, h / 2, z)), 0x9aa88a, 0.2);
      for (let i = 0; i < 6; i++) { const b = i * 1.05, o = V(Math.cos(b), 0.5, Math.sin(b)).normalize(); m.geo(new THREE.ConeGeometry(0.011, 0.075, 4), M4(V(x, 0.02, z).addScaledVector(o, 0.035), qTo(o), V(1, 1, 0.5)), 0x93a583, 0.1); }
      for (let i = 0; i < 9; i++) { const b = i * 0.698, L = i % 2 ? 0.8 : 1.05, o = V(Math.cos(b), 0.12, Math.sin(b)).normalize(); m.geo(new THREE.SphereGeometry(1, 6, 4), M4(V(x, h, z).addScaledVector(o, s * 0.62 * L), qTo(o), V(s * 0.21, s * 0.6 * L, s * 0.1)), 0xf4f5ef, 0.25); }
      for (let i = 0; i < 6; i++) { const b = i * 1.2566, rr = i ? s * 0.22 : 0; m.geo(new THREE.SphereGeometry(s * 0.15, 6, 4), M4(V(x + Math.cos(b) * rr, h + s * 0.1, z + Math.sin(b) * rr)), i ? 0xe2c64c : 0xcfa92f, 0.25); } }
    return m.build();
  },
  broadleaf() { const m = new Mesher(); m.tube([V(0, -0.4, 0), V(0.2, 2.4, 0.1), V(0, 4.8, 0)], 0.32, 0.16, 7, CELL.barkGrey, { flare: 0.6 }); crown(m, V(0, 6.4, 0), 3.2, 2.5, 3.2, 62, 2.4, CELL.broad); crown(m, V(1.6, 5.4, 0.8), 1.8, 1.3, 1.8, 18, 2.0, CELL.broad); return m.build(); },
  beech() { const m = new Mesher(); m.tube([V(0, -0.4, 0), V(0.1, 2.4, 0), V(0, 5.2, 0)], 0.26, 0.12, 7, CELL.barkGrey); crown(m, V(0, 6.2, 0), 2.5, 2.7, 2.5, 60, 1.9, CELL.gold, 0.5, 0.7, 1.15); return m.build(); },
  treefern() { const m = new Mesher(); m.tube([V(0, -0.3, 0), V(0.1, 2, 0), V(0, 4, 0)], 0.16, 0.13, 7, CELL.bark, { rep: 4 }); for (let i = 0; i < 12; i++) { const a = i * 0.5236, o = V(Math.cos(a), 0.32, Math.sin(a)).normalize(), s = V(-o.z, 0, o.x).normalize(); m.card(V(0, 4, 0), o, s, 1.5, 2.6, CELL.fir, V(o.x * 0.3, 0.95, o.z * 0.3), 0.7, [0.95, 1.5, 0.6], true); } return m.build(); },
  grass() { const m = new Mesher(); for (let i = 0; i < 3; i++) { const a = i * 1.047; m.card(V(0, -0.05, 0), V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a)), 1, 0.85, CELL.grass, V(0, 1, 0), 0.5, 1, true); } return m.build(); },
  fern() { const m = new Mesher(); for (let i = 0; i < 7; i++) { const a = i * 0.9, o = V(Math.cos(a), 0.8, Math.sin(a)).normalize(); m.card(V(0, 0, 0), o, V(-Math.sin(a), 0, Math.cos(a)), 0.55, 1.05, CELL.fir, V(0, 1, 0), 0.35, [0.9, 1.45, 0.55], true); } return m.build(); }
};
function cones(m, n, h, r, from, col, size, hang, round, to = 0.97) { const g = round ? new THREE.SphereGeometry(0.6, 7, 6) : new THREE.CapsuleGeometry(0.28, 0.6, 3, 8); for (let i = 0; i < n; i++) { const t = from + (to - from) * (i / n), a = i * 2.4, rr = r * (1 - t) * 1.35 + 0.35; m.geo(g, M4(V(Math.cos(a) * rr, h * t + 0.3 + hang * size * 0.7, Math.sin(a) * rr), null, size), col, 0.5); } }
function shrub({ r, h, n, size, cell, flowers, fs, col, throat }) { const m = new Mesher(); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.tube([V(0, -0.1, 0), V(Math.cos(a) * r * 0.3, h * 0.45, Math.sin(a) * r * 0.3), V(Math.cos(a) * r * 0.65, h * 0.9, Math.sin(a) * r * 0.65)], 0.035, 0.012, 5, CELL.bark); } crown(m, V(0, h * 0.72, 0), r, h * 0.55, r, n, size, cell, 0.35, 0.6, 1.1); for (let i = 0; i < flowers; i++) { const y = 0.02 + 0.95 * (i + 0.5) / flowers, q = Math.sqrt(1 - y * y), a = i * 2.4, d = V(Math.cos(a) * q, y, Math.sin(a) * q); flower5(m, V(d.x * r * 1.05, h * 0.72 + d.y * h * 0.6, d.z * r * 1.05), d, fs, col, throat, 0.4); } return m.build(); }

export function createFlora(hi) {
  const tex = drawAtlas(hi ? 512 : 256);
  const uniforms = { uTime: { value: 0 }, uWind: { value: 1 } };
  const material = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSway; uniform float uTime,uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #else
        vec3 wo=(modelMatrix*vec4(position,1.)).xyz;
      #endif
      float ph=wo.x*.35+wo.z*.45; float gust=.6+.4*sin(uTime*.5+wo.x*.05);
      transformed.x+=aSway*uWind*gust*(.09*sin(uTime*1.5+ph)+.03*sin(uTime*4.1+ph*3.+wo.y));
      transformed.z+=aSway*uWind*gust*.06*sin(uTime*1.2+ph*1.3);`);
    // 雙面葉片背面不反轉法線，保留樹冠柔和受光
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
  };
  const cache = {};
  const geo = (id, hero) => cache[id + hero] || (cache[id + hero] = BUILD[id](hero));
  return {
    material, uniforms,
    hero(id) { const o = new THREE.Mesh(geo(id, true), material); o.castShadow = o.receiveShadow = true; return o; },
    small(id) { const o = new THREE.Mesh(geo(id, false), material); o.castShadow = o.receiveShadow = true; return o; },
    scatter(id, list, shadow = true) { if (!list.length) return null; const o = new THREE.InstancedMesh(geo(id, false), material, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color(); list.forEach((e, i) => { q.setFromAxisAngle(up, e.r ?? rnd() * 6.28); m.compose(V(e.x, e.y, e.z), q, V(e.s, e.s * (e.sy || R(0.88, 1.12)), e.s)); o.setMatrixAt(i, m); const k = R(0.82, 1.14); o.setColorAt(i, c.setRGB(k * R(0.94, 1.08), k, k * R(0.88, 1.02))); }); o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); return o; }
  };
}
