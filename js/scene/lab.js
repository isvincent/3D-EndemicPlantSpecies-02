/** Rapier 種子傳播實驗：重力、空氣阻力與風力共同決定落點。 */
import * as THREE from 'three';
import { heightAt } from './terrain.js';
import { SEEDS } from '../data/content.js';

let R = null;
export class SeedLab {
  constructor(world) { this.w = world; this.runs = []; }
  async load() { if (R) return; const m = await import('../../vendor/rapier.mjs'); R = m.default?.init ? m.default : m; await R.init(); }
  /** 於海岸平地釋放種子；type 種類、wind 風速（m/s）、h 釋放高度 */
  async drop(type, wind, onDone) {
    await this.load(); this.clear(); const S = SEEDS[type], n = 40, ox = -101, oz = 13, h = 6, x0 = -114, nx = 84, nz = 34, oz0 = -14;
    const P = this.p = new R.World({ x: 0, y: -9.81, z: 0 }); P.timestep = 1 / 60; const vs = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i, z = oz0 + j; vs.push(x, heightAt(x, z), z); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    P.createCollider(R.ColliderDesc.trimesh(new Float32Array(vs), new Uint32Array(ix)).setFriction(1).setRestitution(0.1)); const y0 = heightAt(ox, oz) + h; this.o = [ox, oz]; this.S = S; this.wind = wind = Number.isFinite(+wind) ? Math.min(12, Math.max(0, +wind)) : 0; this.type = type; this.b = [];
    for (let i = 0; i < n; i++) { const b = P.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(ox + (Math.random() - 0.5) * 0.8, y0 + (Math.random() - 0.5) * 2, oz + (Math.random() - 0.5) * 0.8).setAngvel({ x: Math.random() * 6, y: 14, z: Math.random() * 6 }).setAngularDamping(1.5)); P.createCollider(R.ColliderDesc.ball(0.09).setFriction(1).setRestitution(0.1).setCollisionGroups(0x00020001), b); this.b.push({ b, down: false, k: 0.8 + Math.random() * 0.45 }); }
    const g = type === 'cycas' ? new THREE.SphereGeometry(0.5, 10, 8) : type === 'koel' ? new THREE.ConeGeometry(0.5, 0.9, 3) : new THREE.CircleGeometry(0.5, 8); if (type === 'fir') g.scale(0.55, 1, 1); this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xe0357c, side: THREE.DoubleSide, toneMapped: false }), n); this.m.castShadow = true; this.m.frustumCulled = false; this.w.scene.add(this.m); this.time = 0; this.onDone = onDone; this.run = true;
  }
  clear() { if (this.m) { this.w.scene.remove(this.m); this.m.dispose(); this.m = null; } if (this.p) { this.p.free(); this.p = null; } this.run = false; }
  update(dt) {
    if (!this.run) return; this.time += dt; const S = this.S, q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1).multiplyScalar(Math.max(0.8, S.size * 2.6)), M = new THREE.Matrix4(), steps = Math.max(1, Math.round(dt * 60)); let done = 0;
    for (let k = 0; k < steps; k++) { for (const o of this.b) { const b = o.b, p = b.translation(); if (o.down) continue; const l = b.linvel(), c = 9.81 / (S.vt * o.k), gust = this.wind * (0.8 + 0.35 * Math.sin(this.time * 2 + p.z)); // 線性阻力：終端速度 = vt
          const ax = (gust - l.x) * c, ay = -l.y * c, az = (Math.sin(this.time * 1.7 + p.x) * this.wind * 0.12 - l.z) * c, f = 1 / 60, lim = 1 / (1 + c * f); b.setLinvel({ x: l.x + ax * f * lim, y: l.y + ay * f * lim, z: l.z + az * f * lim }, true); if (p.y < heightAt(p.x, p.z) + 0.16 || p.x > -31 || p.z < -13.6 || p.z > 19.6) { o.down = true; b.setBodyType(R.RigidBodyType.Fixed, false); o.d = p.x - this.o[0]; } } this.p.step(); }
    this.b.forEach((o, i) => { const p = o.b.translation(), r = o.b.rotation(); if (o.down) done++; M.compose(v.set(p.x, p.y, p.z), q.set(r.x, r.y, r.z, r.w), s); this.m.setMatrixAt(i, M); }); this.m.instanceMatrix.needsUpdate = true;
    if (done === this.b.length || this.time > 16) { this.run = false; const d = this.b.map((o) => Math.max(0, o.d ?? o.b.translation().x - this.o[0])).sort((a, b) => a - b), res = { type: this.type, wind: this.wind, mean: d.reduce((a, b) => a + b, 0) / d.length, max: d[d.length - 1], all: d }; this.runs.push(res); this.onDone?.(res); }
  }
}
