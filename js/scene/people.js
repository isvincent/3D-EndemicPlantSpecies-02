/** 可互動人物：關節骨架、行走、轉身、揮手、說話動作。 */
import * as THREE from 'three';
import { hit } from './kit.js';
const mat = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const SKIN = [0xe8b48e, 0xd29b72, 0xc08a62, 0xb97f58, 0xe3ad85, 0xcf9a72];
let k = 0;

export function makePerson(cfg) {
  const root = new THREE.Group(), i = k++; const skin = mat(SKIN[i % 6], 0.6), coat = mat(cfg.color, 0.8), pants = mat([0x39424a, 0x4a4237, 0x2f3b38][i % 3]), boot = mat(0x3a2a20), hair = mat([0x1d1613, 0x2b1c15, 0x17171a][i % 3], 0.6), pack = mat(0x35413f), white = mat(0xffffff, 0.3), black = mat(0x1a1210, 0.3);
  const m = (g, mt, p, x, y, z) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  const hips = new THREE.Group(); hips.position.y = 0.86; root.add(hips);
  m(new THREE.SphereGeometry(0.165, 14, 10), pants, hips, 0, 0, 0).scale.set(1, 0.75, 0.78);
  const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.09, -0.02, 0); hips.add(hip); m(cap(0.078, 0.28), pants, hip, 0, -0.2, 0); const knee = new THREE.Group(); knee.position.y = -0.41; hip.add(knee); m(cap(0.062, 0.26), pants, knee, 0, -0.17, 0); m(cap(0.07, 0.05), boot, knee, 0, -0.31, 0); const f = m(new THREE.BoxGeometry(0.12, 0.08, 0.26), boot, knee, 0, -0.385, 0.045); f.castShadow = true; return { hip, knee }; });
  const chest = new THREE.Group(); chest.position.y = 0.06; hips.add(chest);
  const t = m(new THREE.CylinderGeometry(0.185, 0.155, 0.46, 14), coat, chest, 0, 0.24, 0); t.scale.z = 0.68; const sh = m(new THREE.SphereGeometry(0.187, 14, 8, 0, 6.3, 0, 1.6), coat, chest, 0, 0.465, 0); sh.scale.set(1, 0.45, 0.68);
  m(new THREE.BoxGeometry(0.02, 0.44, 0.01), white, chest, 0, 0.25, 0.126); m(new THREE.BoxGeometry(0.09, 0.055, 0.012), white, chest, 0.085, 0.36, 0.124);
  const bp = m(new THREE.BoxGeometry(0.29, 0.38, 0.15), pack, chest, 0, 0.27, -0.19); bp.rotation.x = 0.05; m(cap(0.055, 0.22), mat(cfg.color), chest, 0, 0.5, -0.19).rotation.z = 1.57; for (const s of [-1, 1]) m(new THREE.BoxGeometry(0.035, 0.4, 0.015), pack, chest, s * 0.115, 0.3, 0.118);
  const neck = new THREE.Group(); neck.position.y = 0.54; chest.add(neck); m(new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10), skin, neck, 0, 0.01, 0);
  const head = new THREE.Group(); head.position.y = 0.17; neck.add(head); m(new THREE.SphereGeometry(0.125, 20, 16), skin, head, 0, 0, 0).scale.set(0.92, 1.12, 0.96);
  const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.043, 0.012, 0.108); head.add(e); m(new THREE.SphereGeometry(0.0165, 8, 6), white, e, 0, 0, 0).scale.z = 0.5; m(new THREE.SphereGeometry(0.0095, 8, 6), black, e, 0, 0, 0.008); m(new THREE.BoxGeometry(0.036, 0.006, 0.006), hair, head, s * 0.043, 0.047, 0.113); return e; });
  m(new THREE.ConeGeometry(0.014, 0.035, 6), skin, head, 0, -0.018, 0.125).rotation.x = 1.3; const mouth = m(new THREE.BoxGeometry(0.044, 0.008, 0.006), mat(0x9c4a42), head, 0, -0.062, 0.112); for (const s of [-1, 1]) m(new THREE.SphereGeometry(0.024, 8, 6), skin, head, s * 0.115, -0.005, 0).scale.x = 0.5;
  const hr = m(new THREE.SphereGeometry(0.133, 18, 12, 0, 6.3, 0, 1.55), hair, head, 0, 0.022, -0.014); hr.rotation.x = -0.3; hr.scale.set(0.96, 1.05, 1.0); if (i % 2 === 0) m(cap(0.042, 0.16), hair, head, 0, -0.07, -0.135);
  const hc = mat(cfg.hat === 'helmet' ? 0xf1c232 : cfg.hat === 'brim' ? 0xd8c391 : cfg.color, 0.5);
  if (cfg.hat === 'brim') { m(new THREE.CylinderGeometry(0.24, 0.255, 0.014, 22), hc, head, 0, 0.075, 0); m(new THREE.CylinderGeometry(0.115, 0.136, 0.11, 18), hc, head, 0, 0.13, 0); }
  if (cfg.hat === 'cap' || cfg.hat === 'helmet') { const c = m(new THREE.SphereGeometry(0.142, 18, 10, 0, 6.3, 0, 1.5), hc, head, 0, 0.04, 0); c.rotation.x = -0.08; m(new THREE.BoxGeometry(0.17, 0.012, 0.11), hc, head, 0, 0.055, 0.155); }
  if (cfg.hat === 'beanie') { m(new THREE.SphereGeometry(0.144, 18, 10, 0, 6.3, 0, 1.55), hc, head, 0, 0.035, 0); m(new THREE.TorusGeometry(0.135, 0.024, 8, 20), white, head, 0, 0.045, 0).rotation.x = 1.57; m(new THREE.SphereGeometry(0.036, 8, 6), white, head, 0, 0.19, 0); }
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.205, 0.45, 0); chest.add(a); m(cap(0.052, 0.2), coat, a, 0, -0.13, 0); const el = new THREE.Group(); el.position.y = -0.27; a.add(el); m(cap(0.044, 0.18), coat, el, 0, -0.11, 0); m(new THREE.SphereGeometry(0.045, 10, 8), skin, el, 0, -0.25, 0); return { a, el }; });
  const tab = new THREE.Group(); tab.position.set(0.06, -0.27, 0.06); arms[0].el.add(tab); m(new THREE.BoxGeometry(0.2, 0.26, 0.014), mat(0x20282b), tab, 0, 0, 0); m(new THREE.PlaneGeometry(0.175, 0.23), new THREE.MeshBasicMaterial({ color: 0x9fe0cf }), tab, 0, 0, 0.009); tab.rotation.x = -1.1;
  const h = hit(root, 1, 2, 1, 0, 1, 0, { type: 'person', id: cfg.id });
  let wave = 0, talk = 0, focus = 0, wp = 1, wait = 2 + i, yaw = 0;
  const pts = cfg.path, ground = cfg.ground; root.position.set(pts[0][0], ground(pts[0][0], pts[0][1]), pts[0][1]);
  const turn = (y, dt) => { let d = ((y - yaw + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; yaw += d * Math.min(1, dt * 5); root.rotation.y = yaw; };
  return {
    id: cfg.id, root, hit: h,
    greet() { wave = 2.6; focus = 14; }, talk(on) { talk = on ? 1 : 0; if (on) focus = 1e9; else if (focus > 1e6) focus = 5; }, hold(s) { focus = Math.max(focus, s); },
    update(t, dt, cam) {
      let walking = false; const ph = t * 6.4 + i;
      if (focus > 0) { focus -= dt; turn(Math.atan2(cam.x - root.parent.position.x - root.position.x, cam.z - root.parent.position.z - root.position.z), dt); }
      else if (wait > 0) wait -= dt;
      else { const [tx, tz] = pts[wp], dx = tx - root.position.x, dz = tz - root.position.z, d = Math.hypot(dx, dz); if (d < 0.1) { wp = (wp + 1) % pts.length; wait = 2.5 + (i * 1.7 + wp) % 4; } else { walking = true; const s = Math.min(d, dt * 0.85); root.position.x += dx / d * s; root.position.z += dz / d * s; root.position.y = ground(root.position.x, root.position.z); turn(Math.atan2(dx, dz), dt); } }
      const sw = walking ? Math.sin(ph) : 0; legs.forEach((l, n) => { const s = n ? -sw : sw; l.hip.rotation.x = s * 0.5; l.knee.rotation.x = walking ? Math.max(0, -Math.cos(ph + (n ? Math.PI : 0))) * 0.8 : 0; });
      hips.position.y = 0.86 + (walking ? Math.abs(Math.cos(ph)) * 0.025 - 0.01 : Math.sin(t * 1.7 + i) * 0.004); chest.rotation.y = -sw * 0.08;
      arms[0].a.rotation.x = -0.5; arms[0].el.rotation.x = -1.15; arms[0].a.rotation.z = 0.05;
      const R = arms[1]; if (wave > 0) { wave -= dt; R.a.rotation.set(0, 0, 2.5); R.el.rotation.set(0, 0, Math.sin(t * 9) * 0.45 + 0.2); } else if (talk) { R.a.rotation.set(-0.55 + Math.sin(t * 2.3) * 0.2, 0, 0.2); R.el.rotation.set(-1 + Math.sin(t * 3.1) * 0.35, 0, 0); } else { R.a.rotation.set(sw * 0.5, 0, 0.09); R.el.rotation.set(-0.2, 0, 0); }
      head.rotation.set(talk ? Math.sin(t * 2.1) * 0.06 : focus > 0 ? 0 : 0.14, focus > 0 ? 0 : Math.sin(t * 0.5 + i) * 0.35, 0); mouth.scale.y = talk ? 1 + Math.abs(Math.sin(t * 11)) * 3.2 : 1; const bl = (t + i) % 3.7 < 0.12 ? 0.1 : 1; eyes.forEach((e) => { e.scale.y = bl; });
    }
  };
}
