/** 建築零件：程序材質、基本構件、場景電子螢幕、解說牌。 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons';

function tex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
const rr = (a, b) => a + Math.random() * (b - a);
const planks = (base) => (g, w, h) => { for (let i = 0; i < 8; i++) { const y = i * h / 8; g.fillStyle = `hsl(${base[0] + rr(-3, 3)},${base[1]}%,${base[2] + rr(-5, 5)}%)`; g.fillRect(0, y, w, h / 8 - 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + h / 8 - 2, w, 2); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(40,20,0,${rr(0.05, 0.2)})`; g.beginPath(); const yy = y + rr(2, h / 8 - 4); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + rr(-3, 3), w * 0.6, yy + rr(-3, 3), w, yy); g.stroke(); } } };
const stones = (g, w, h) => { g.fillStyle = '#4b4c4a'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { const x = (c + (r % 2) * 0.5) * w / 5.5 - 20, y = r * h / 8; g.fillStyle = `hsl(${rr(30, 60)},${rr(3, 9)}%,${rr(42, 62)}%)`; g.beginPath(); g.roundRect(x + 2, y + 2, w / 5.5 - rr(3, 8), h / 8 - rr(3, 6), 7); g.fill(); } };

export const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: tex(256, 256, planks([28, 38, 46])), roughness: 0.85 }),
  darkwood: new THREE.MeshStandardMaterial({ map: tex(256, 256, planks([22, 32, 27])), roughness: 0.85 }),
  stone: new THREE.MeshStandardMaterial({ map: tex(256, 256, stones), roughness: 0.95 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xb9bab4, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xaeb8ba, roughness: 0.38, metalness: 0.75 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x263033, roughness: 0.55, metalness: 0.35 }),
  white: new THREE.MeshStandardMaterial({ color: 0xeef1f0, roughness: 0.45, metalness: 0.05 }),
  red: new THREE.MeshStandardMaterial({ color: 0xa83a2e, roughness: 0.55, metalness: 0.25 }),
  green: new THREE.MeshStandardMaterial({ color: 0x2f5e50, roughness: 0.6, metalness: 0.2 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xe0a92e, roughness: 0.5 }),
  soil: new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 }),
  clay: new THREE.MeshStandardMaterial({ color: 0xb5633f, roughness: 0.85 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xcfe9e6, transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  solar: new THREE.MeshStandardMaterial({ map: tex(128, 128, (g, w, h) => { g.fillStyle = '#14284a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fa7c6'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 32, 0, 32, h); g.strokeRect(0, i * 32, w, 32); } }), roughness: 0.2, metalness: 0.5 }),
  window: new THREE.MeshStandardMaterial({ color: 0x5e7f86, emissive: 0xffc46b, emissiveIntensity: 0.05, roughness: 0.15, metalness: 0.4 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffd48a, emissiveIntensity: 0.1 })
};
const add = (g, m, p, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = m !== MAT.glass; o.receiveShadow = true; p.add(o); return o; };
export const box = (p, m, w, h, d, x = 0, y = 0, z = 0) => add(new THREE.BoxGeometry(w, h, d), m, p, x, y, z);
export const rbox = (p, m, w, h, d, x = 0, y = 0, z = 0, r = 0.05) => add(new RoundedBoxGeometry(w, h, d, 2, r), m, p, x, y, z);
export const cyl = (p, m, r0, r1, h, x = 0, y = 0, z = 0, s = 14) => add(new THREE.CylinderGeometry(r0, r1, h, s), m, p, x, y, z);
export const ball = (p, m, r, x = 0, y = 0, z = 0) => add(new THREE.SphereGeometry(r, 20, 14), m, p, x, y, z);
/** 兩點間的桿件 */
export function rod(p, m, a, b, r = 0.05, s = 6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); const o = add(new THREE.CylinderGeometry(r, r, d.length(), s), m, p, 0, 0, 0); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; }
/** 山形屋頂 */
export function gable(p, m, w, h, d, x, y, z, over = 0.4) { const s = new THREE.Shape(); s.moveTo(-w / 2 - over, 0); s.lineTo(0, h); s.lineTo(w / 2 + over, 0); s.lineTo(w / 2 + over - 0.2, -0.1); s.lineTo(0, h - 0.22); s.lineTo(-w / 2 - over + 0.2, -0.1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d + over * 2, bevelEnabled: false }); g.translate(0, 0, -d / 2 - over); return add(g, m, p, x, y, z); }
export function gableWall(p, m, w, h, d, x, y, z) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); return add(g, m, p, x, y, z - d / 2); }
export function railing(p, m, a, b, h = 1) { rod(p, m, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.035); rod(p, m, [a[0], a[1] + h * 0.55, a[2]], [b[0], b[1] + h * 0.55, b[2]], 0.02); const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.4)); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t; rod(p, m, [x, y, z], [x, y + h, z], 0.03); } }
export function lamp(p, x, y, z) { cyl(p, MAT.dark, 0.05, 0.07, 2.4, x, y + 1.2, z, 8); ball(p, MAT.lamp, 0.16, x, y + 2.5, z); }
export function solar(p, x, y, z, w = 1.8, d = 1.1, tilt = 0.45) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const o = box(g, MAT.solar, w, 0.06, d); o.rotation.x = tilt; return g; }

const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
/** 場景中的即時儀表螢幕 */
export class Screen {
  constructor(w, h, draw, legs = true) {
    this.c = document.createElement('canvas'); this.c.width = 640; this.c.height = Math.round(640 * h / w); this.g = this.c.getContext('2d'); this.draw = draw;
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8;
    this.obj = new THREE.Group(); rbox(this.obj, MAT.dark, w + 0.16, h + 0.16, 0.14, 0, 0, 0, 0.06);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.t, toneMapped: false })); m.position.z = 0.08; this.obj.add(m);
    if (legs) for (const s of [-1, 1]) cyl(this.obj, MAT.dark, 0.05, 0.05, 1.5, s * w * 0.32, -h / 2 - 0.7, -0.02, 8);
  }
  update(t, st) { const g = this.g, W = this.c.width, H = this.c.height; g.fillStyle = '#0c1b1f'; g.fillRect(0, 0, W, H); this.draw(new Pen(g, W, H), t, st); this.t.needsUpdate = true; }
}
class Pen {
  constructor(g, W, H) { this.g = g; this.W = W; this.H = H; }
  text(s, x, y, size = 24, col = '#e8f2ef', w = 500, al = 'left') { const g = this.g; g.fillStyle = col; g.font = `${w} ${size}px ${FONT}`; g.textAlign = al; g.fillText(s, x, y); }
  head(title, col) { const g = this.g; g.fillStyle = col; g.fillRect(0, 0, this.W, 50); this.text(title, 18, 35, 26, '#fff', 700); }
  stat(label, val, x, y, col = '#fff') { this.text(label, x, y, 18, '#8fb0ac'); this.text(val, x, y + 40, 36, col, 700); }
  wave(x, y, w, h, fn, col, fill) { const g = this.g; g.strokeStyle = 'rgba(150,200,195,.16)'; g.lineWidth = 1; for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(x, y + h * i / 3); g.lineTo(x + w, y + h * i / 3); g.stroke(); } g.beginPath(); for (let i = 0; i <= 80; i++) { const v = Math.max(0, Math.min(1, fn(i / 80))), X = x + w * i / 80, Y = y + h * (1 - v); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.strokeStyle = col; g.lineWidth = 3; g.stroke(); if (fill) { g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.globalAlpha = 0.18; g.fillStyle = col; g.fill(); g.globalAlpha = 1; } }
  bars(x, y, w, h, vals, max, col) { const g = this.g, n = vals.length, bw = w / n; vals.forEach((v, i) => { const bh = h * Math.min(1, v / max); g.fillStyle = typeof col === 'function' ? col(i) : col; g.fillRect(x + i * bw + 2, y + h - bh, bw - 4, bh); }); }
  gauge(cx, cy, r, v, label, val, col) { const g = this.g; g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = '#23393d'; g.beginPath(); g.arc(cx, cy, r, 2.4, 7.02); g.stroke(); g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, 2.4, 2.4 + 4.62 * Math.max(0.01, Math.min(1, v))); g.stroke(); this.text(val, cx, cy + 9, 27, '#fff', 700, 'center'); this.text(label, cx, cy + r + 14, 17, '#8fb0ac', 500, 'center'); }
}
/** 植物解說牌 */
export function plate(name, latin, color) {
  const g = new THREE.Group(); const t = tex(512, 288, (c, w, h) => { c.fillStyle = '#f5f8f6'; c.fillRect(0, 0, w, h); c.fillStyle = color; c.fillRect(0, 0, 20, h); c.fillStyle = '#12312b'; c.font = `700 78px ${FONT}`; c.fillText(name, 50, 122); c.font = 'italic 30px Georgia,serif'; c.fillStyle = '#3f5a54'; const ws = latin.split(' '); let l = '', y = 180; for (const s of ws) { if (c.measureText(l + s).width > 430) { c.fillText(l, 52, y); y += 38; l = ''; } l += s + ' '; } c.fillText(l, 52, y); });
  const b = box(g, MAT.dark, 0.98, 0.57, 0.04, 0, 0.92, 0), f = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.51), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); f.position.set(0, 0.92, 0.025); g.add(f); b.rotation.x = f.rotation.x = -0.45; f.position.y += 0.006; f.position.z = 0.024; cyl(g, MAT.dark, 0.03, 0.03, 0.9, 0, 0.45, -0.02, 6); return g;
}
/** 點選用的隱形感應區 */
export function hit(p, w, h, d, x, y, z, tap) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); o.position.set(x, y, z); o.visible = false; o.userData.tap = tap; p.add(o); return o; }
