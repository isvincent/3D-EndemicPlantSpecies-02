/** 場景核心：渲染、光照、天空、雲霧、鏡頭、點選、拖曳與導覽運鏡。 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons';
import { buildTerrain, SITES, PEAK, heightAt, metersToY, yToMeters, riverZ } from './terrain.js';
import { createFlora } from './flora.js';
import { buildSites, HEROES } from './sites.js';
import { MAT } from './kit.js';
import { ZONES, SPECIES, PEOPLE, MACHINES } from '../data/content.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MODES = {
  day: { top: 0x3f86bd, hor: 0xd3e6e6, low: 0xa9c0bd, sun: 0xfff0d8, si: 3.1, hemi: 0.55, env: 0.55, dir: [70, 105, 85], exp: 0.92, night: 0, name: '白天' },
  dusk: { top: 0x3b4a7d, hor: 0xf3b184, low: 0x9c7b78, sun: 0xffa45e, si: 2.9, hemi: 0.4, env: 0.5, dir: [-120, 42, 70], exp: 0.92, night: 0.55, name: '黃昏' },
  night: { top: 0x070d1f, hor: 0x23395a, low: 0x101c2b, sun: 0x9db9ff, si: 1.5, hemi: 0.75, env: 0.8, dir: [60, 90, 40], exp: 1.5, night: 1, name: '夜晚' }
};

export class World {
  constructor(host, cb) {
    this.host = host; this.cb = cb; this.warm = 0; this.mode = 'day'; this.follow = null; this.inset = { r: 0, b: 0, l: 0 }; this.zone = 'overview'; this.t = 0; this.frame = 0;
    const coarse = matchMedia('(pointer:coarse)').matches; this.mobile = coarse && Math.min(innerWidth, innerHeight) < 820; this.hi = !this.mobile && (navigator.deviceMemory || 8) >= 4;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.progress = { explored: 0, quiz: 0, actions: 0, actionsTotal: 1 };
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; this.maxDpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.6 : 1.75); this.dpr = this.maxDpr; r.setPixelRatio(this.dpr); host.appendChild(r.domElement);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(38, 1, 0.12, 1400);
    this.scene.fog = new THREE.Fog(0xd3e6e6, 150, 900);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.hi ? 2048 : 1024); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.06; this.hemi = new THREE.HemisphereLight(0xdfeffb, 0x55604a, 0.5); this.scene.add(this.sun, this.sun.target, this.hemi);
    const c = this.controls = new OrbitControls(this.camera, r.domElement); c.enableDamping = true; c.dampingFactor = 0.07; c.minDistance = 0.8; c.maxDistance = 520; c.maxPolarAngle = Math.PI * 0.54; c.rotateSpeed = 0.7; c.zoomSpeed = 0.9; c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    c.addEventListener('start', () => { this.tween?.kill(); this.tween = null; this.follow = null; c.autoRotate = false; this.cb.onManual?.(); });
  }
  async build(onStep) {
    const pause = () => new Promise((r) => setTimeout(r, 0));
    onStep('堆疊地層與山脈', 0.15); await pause(); this.terrain = buildTerrain(this.scene, this.hi); this._sky();
    onStep('培育十二種特有植物', 0.4); await pause(); this.flora = createFlora(this.hi);
    onStep('搭建觀測站與步道', 0.65); await pause(); this.sites = buildSites(this.scene, this.flora, this.hi);
    onStep('召喚雲霧與風雪', 0.85); await pause(); this._weather(); this.setMode('day', true); this._input(); this.resize(); addEventListener('resize', () => this.resize());
    this.renderer.compile(this.scene, this.camera); this.jump('overview'); this.last = performance.now(); this.renderer.setAnimationLoop((n) => this._loop(n)); onStep('準備完成', 1);
  }
  _sky() {
    const u = this.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: V(0, 1, 0) }, night: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,low,sun,dir;uniform float night;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 n=normalize(d);vec3 c=n.y>0.?mix(hor,top,pow(n.y,.55)):mix(hor,low,pow(-n.y,.4));float s=max(0.,dot(n,normalize(dir)));c+=sun*(pow(s,700.)*3.+pow(s,18.)*.14);vec3 q=floor(n*170.);float st=step(.9975,h(q))*night*smoothstep(.02,.3,n.y);c+=st*.85*h(q+1.);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.scene.add(this.sky); this.pm = new THREE.PMREMGenerator(this.renderer);
  }
  setMode(m, first) {
    this.mode = m; const k = MODES[m], u = this.skyU; for (const q of ['top', 'hor', 'low', 'sun']) u[q].value.setHex(k[q]); u.dir.value.set(...k.dir); u.night.value = k.night; this.scene.fog.color.setHex(k.hor).multiplyScalar(m === 'night' ? 0.8 : 0.92); this.sun.color.setHex(k.sun); this.sun.intensity = k.si; this.sunDir = V(...k.dir).normalize(); this.hemi.intensity = k.hemi; this.renderer.toneMappingExposure = k.exp;
    const s = new THREE.Scene(); this.sky.position.set(0, 0, 0); s.add(this.sky); const old = this.env; this.env = this.pm.fromScene(s, 0.02, 1, 2000); this.scene.add(this.sky); this.scene.environment = this.env.texture; this.scene.environmentIntensity = k.env; old?.dispose(); MAT.window.emissiveIntensity = 0.04 + k.night * 1.7; MAT.lamp.emissiveIntensity = 0.1 + k.night * 3; this.terrain.water.material.uniforms.sunDirection.value.copy(this.sunDir); this.terrain.water.material.uniforms.sunColor.value.setHex(k.sun).multiplyScalar(m === 'night' ? 0.3 : 0.8);
    if (!first) this.renderer.shadowMap.needsUpdate = true; return k.name;
  }
  cycleMode() { const o = ['day', 'dusk', 'night']; return this.setMode(o[(o.indexOf(this.mode) + 1) % 3]); }
  _weather() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 30 + Math.random() * 68, y = 48 + Math.random() * 34, r = 14 + Math.random() * 20, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.clouds = []; const n = this.hi ? 74 : 44;
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); const x = -34 + Math.random() * 84, z = -46 + Math.random() * 84, w = 13 + Math.random() * 17; s.scale.set(w, w * 0.5, 1); s.position.set(x, 21 + Math.random() * 12, z); s.userData = { y: s.position.y, v: 0.25 + Math.random() * 0.5, o: 0.4 + Math.random() * 0.5 }; this.scene.add(s); this.clouds.push(s); }
    const N = this.hi ? 1400 : 600, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = 56 + Math.random() * 56; p[i * 3 + 1] = 44 + Math.random() * 36; p[i * 3 + 2] = -44 + Math.random() * 76; } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: t, color: 0xffffff, size: 0.5, transparent: true, opacity: 0.8, depthWrite: false })); this.scene.add(this.snow);
    // 蝴蝶與鳥
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.12, 0.2, 0, -0.16, 0, 0, 0.12, 0.17, 0, 0.12, 0.2, 0, -0.16], 3)); bg.computeVertexNormals(); this.fly = []; for (let i = 0; i < 16; i++) { const g2 = new THREE.Group(), bird = i > 9, m = new THREE.MeshStandardMaterial({ color: bird ? 0x2b3236 : [0xf2b43c, 0x3a6fc4, 0xf4f1e2][i % 3], side: THREE.DoubleSide }), a = new THREE.Mesh(bg, m), b = new THREE.Mesh(bg, m); b.scale.x = -1; g2.add(a, b); g2.scale.setScalar(bird ? 4.5 : 1); this.scene.add(g2); this.fly.push({ g: g2, a, b, bird, i }); }
  }
  setWarming(d) { this.warm = d; this.terrain.setWarming(d); }
  showBands(on) { this.bands = on; }
  resize() { const w = this.host.clientWidth, h = this.host.clientHeight; this.W = w; this.H = h; this.renderer.setSize(w, h); this.camera.aspect = w / h; this._offset(); }
  setInset(l, r, b) { this.inset = { l, r, b }; this._offset(); }
  _offset() { const { l, r, b } = this.inset; if (l || r || b) this.camera.setViewOffset(this.W, this.H, (r - l) / 2, b / 2, this.W, this.H); else this.camera.clearViewOffset(); this.camera.updateProjectionMatrix(); }
  /** 可視區域長寬比（扣除面板） */
  get usable() { const w = Math.max(200, this.W - this.inset.l - this.inset.r), h = Math.max(200, this.H - this.inset.b); return { w, h, a: w / h }; }
  shot(name) {
    const [k, id] = name.split(':'), u = this.usable, tv = Math.tan(19 * Math.PI / 180) * u.h / this.H, th = tv * u.a, tall = u.a < 1;
    const make = (t, d, dist, r) => ({ target: t, pos: t.clone().addScaledVector(d.clone().normalize(), dist), r });
    if (k === 'overview') return tall ? make(V(-4, 16, -4), V(-1, 0.72, 0.62), Math.min(480, 78 / th), 135) : make(V(-9, 14, -4), V(-0.16, 0.4, 1), Math.max(112 / th, 58 / tv) + 14, 135);
    if (k === 'overview2') return tall ? make(V(30, 34, -4), V(-0.7, 0.4, 0.9), Math.min(300, 52 / th), 90) : make(V(40, 32, -6), V(-0.5, 0.34, 1), Math.max(70 / th, 42 / tv), 90);
    if (k === 'lab') return make(V(-80, 5, 12), V(-0.12, 0.34, 1), Math.max(25 / th, 11 / tv), 45);
    if (k === 'zone' || k === 'action' || k === 'threat') {
      const s = SITES[id], up = { cloudforest: 8.5, conifer: 5.5 }[id] || 2.8, half = { cloudforest: 14.5, conifer: 11 }[id] || 7, base = V(s.x, s.h + up, s.z - 1);
      if (k === 'action' && id === 'subtropical') return make(V(s.x - 2.4, s.h + 0.3, s.z + 8.2), V(0.12, 0.62, 1), Math.max(6.4 / th, 8), 18);
      if (k === 'action' && id === 'hub') return make(V(s.x - 0.4, s.h + 2, s.z + 4), V(0.12, 0.16, 1), Math.max(3.2 / th, 6), 18);
      if (k === 'threat') { if (id === 'tropical') return make(V(s.x - 5.6, s.h + 1.7, s.z + 4), V(-0.35, 0.18, 1), Math.max(3.8 / th, 6), 18); if (id === 'subtropical') return make(V(s.x + 5.5, s.h - 0.8, riverZ(s.x + 5.5) - 4), V(-0.5, 0.35, 1), Math.max(6 / th, 10), 20); if (id === 'cloudforest') return make(V(s.x - 2, s.h + 17, s.z - 4), V(-0.7, 0.35, 1), 34, 30); if (id === 'conifer') return make(V(s.x - 3.4, s.h + 1.8, s.z + 2.6), V(0.1, 0.1, 1), Math.max(2.4 / th, 5), 18); if (id === 'alpine') return make(V(PEAK.x, heightAt(PEAK.x, PEAK.z) + 1.2, PEAK.z), V(-0.5, 0.2, 1), Math.max(6 / th, 13), 22); }
      return make(base, V(-0.26, 0.36, 1), Math.max(12.5 / th, half / tv) + 4, 30);
    }
    if (k === 'species') { const [site, x, z, h, sc] = HEROES[id], s = SITES[site], H = h * sc, y = heightAt(s.x + x, s.z + z), w = { juniper: 2.6, edelweiss: 0.42, lily: 0.85, azalea: 1.15, rhodo: 1.4, cycas: 1.7 }[id] || H * 0.34; const o = id === 'juniper' ? 1.4 : 0; return make(V(s.x + x + o, y + H * (H > 6 ? 0.47 : id === 'lily' ? 0.7 : 0.52), s.z + z), V({ redcypress: -0.35, yellowcypress: -0.62, fir: 0.08 }[id] ?? 0.22, H < 0.5 ? 0.62 : H > 6 ? 0.05 : 0.26, 1), Math.max(H * 0.66 / tv, w / th) * 1.06, Math.max(12, H * 1.3)); }
    if (k === 'person') { const pid = PEOPLE[id] ? id : Object.keys(PEOPLE).find((q) => PEOPLE[q].zone === id), p = this.sites.people[pid], w = V(0, 0, 0); p.root.getWorldPosition(w); p.hold(1.5); const d = V(0.25, 0.12, 1); return { ...make(w.add(V(0, 1.28, 0)), d, Math.max(1.0 / th, 1.15 / tv) * 1.05, 16), person: pid }; }
    if (k === 'machine') { const w = V(0, 0, 0), h = this.sites.picks.find((o) => o.userData.tap?.type === 'machine' && o.userData.tap.id === id); h.getWorldPosition(w); const q = h.geometry.parameters, R = Math.max(q.width, q.height) * 0.62; return { ...make(w, V({ dish: -0.2, waterwheel: -0.45 }[id] ?? 0.3, id === 'waterwheel' ? 0.3 : 0.2, 1), Math.max(R / tv, R / th) * 1.15, 24), track: ['drone', 'boat'].includes(id) ? h : null }; }
    return this.shot('overview');
  }
  jump(name) { this.tween?.kill(); this.tween = null; const s = this.shot(name); this.camera.position.copy(s.pos); this.controls.target.copy(s.target); this._light(s.target, s.r); this.controls.update(); }
  _light(t, r) { this.lt = t.clone(); this.lr = r; const c = this.sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 420; c.updateProjectionMatrix(); this.sun.target.position.copy(t); this.sun.position.copy(t).addScaledVector(this.sunDir, 210); this.renderer.shadowMap.needsUpdate = true; }
  go(name, { dur, drift } = {}) {
    this.exitRide(); const s = this.shot(name); this.follow = null; this.controls.autoRotate = false; this.tween?.kill(); const p0 = this.camera.position.clone(), t0 = this.controls.target.clone(), dist = p0.distanceTo(s.pos), T = this.calm ? 0.01 : dur || Math.min(3.8, 1.3 + dist * 0.014), lift = Math.min(24, dist * 0.13), o = { k: 0 }; let lit = false;
    if (name === 'overview' || name.startsWith('overview')) this.zone = 'overview'; else { const [k, id] = name.split(':'); this.zone = k === 'lab' ? 'hub' : k === 'species' ? SPECIES[id].zone : k === 'machine' ? MACHINES[id].zone : PEOPLE[id]?.zone || id; }
    return new Promise((res) => { this.tween = gsap.to(o, { k: 1, duration: T, ease: 'power2.inOut', onUpdate: () => { const e = o.k, te = Math.min(1, e * 1.12); this.controls.target.lerpVectors(t0, s.target, te); this.camera.position.lerpVectors(p0, s.pos, e); this.camera.position.y += Math.sin(e * Math.PI) * lift; if (!lit && e > 0.45) { lit = true; this._light(s.target, s.r); } }, onComplete: () => { this.tween = null; if (s.person) this.follow = { o: this.sites.people[s.person].root, last: null }; if (s.track) this.follow = { o: s.track, last: null }; this.controls.autoRotate = !!drift && !this.calm && !s.person; this.controls.autoRotateSpeed = s.r > 80 ? 0.22 : 0.34; res(true); } }); });
  }
  ride(on) { if (!on) return this.exitRide(); this.tween?.kill(); this.follow = null; this.controls.autoRotate = false; this.controls.enabled = false; this.sites.cable.ride = 0.01; this.riding = true; this.look = { y: 0.0, p: -0.3 }; this._light(V(-60, 6, 0), 40); }
  exitRide(end = false) { if (!this.riding) return; this.riding = false; this.sites.cable.ride = null; this.controls.enabled = true; this.sites.cable.cabins[1].g.visible = true; const f = V(0, 0, 0); this.camera.getWorldDirection(f); this.controls.target.copy(this.camera.position).addScaledVector(f, 20); this.cb.onRide?.(end); }
  toggle(id) { const m = this.sites.state[id]; m.on = !m.on; return m.on; }
  _input() {
    const el = this.renderer.domElement, rc = this.rc = new THREE.Raycaster(), m = new THREE.Vector2(); let down = null, pot = null, look = null; const plane = new THREE.Plane(V(0, 1, 0), 0), hitp = V(0, 0, 0);
    const cast = (e) => { const b = el.getBoundingClientRect(); m.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); rc.setFromCamera(m, this.camera); };
    const pick = (e) => { cast(e); const far = this.zone === 'overview' ? 700 : 110; const hs = rc.intersectObjects(this.sites.picks, false).filter((h) => h.object.userData.tap && h.distance < far && !(h.object.userData.tap.type === 'pot' && this.sites.pots[h.object.userData.tap.id].done)); if (!hs.length) return null; const g = rc.intersectObject(this.terrain.mesh, false)[0]; const ok = hs.filter((h) => !g || h.distance < g.distance + 4); if (!ok.length) return null; const s = ok.find((h) => h.object.userData.tap.type !== 'species'); return (s && s.distance < ok[0].distance + 6 ? s : ok[0]).object.userData.tap; };
    this.pick = pick;
    el.addEventListener('pointerdown', (e) => { if (!e.isPrimary) { down = null; return; } down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (this.riding) { look = { x: e.clientX, y: e.clientY }; return; } const h = this.camera.position.distanceTo(V(SITES.subtropical.x, SITES.subtropical.h, SITES.subtropical.z)) < 60 && pick(e); if (h && h.type === 'pot') { pot = this.sites.pots[h.id]; this.controls.enabled = false; el.setPointerCapture(e.pointerId); this.cb.onPot?.('lift'); } }, { capture: true });
    el.addEventListener('pointermove', (e) => { if (look) { this.look.y += (e.clientX - look.x) * 0.004; this.look.p = Math.max(-0.9, Math.min(0.5, this.look.p + (e.clientY - look.y) * 0.003)); look = { x: e.clientX, y: e.clientY }; return; } if (pot) { cast(e); const s = SITES.subtropical; plane.constant = -(s.h + 0.2); if (rc.ray.intersectPlane(plane, hitp)) { const x = Math.max(-10, Math.min(9, hitp.x - s.x)), z = Math.max(-4, Math.min(11.6, hitp.z - s.z)); pot.o.position.set(x, heightAt(s.x + x, s.z + z) - s.h + 0.35, z); } return; } if (e.pointerType === 'mouse' && !e.buttons && this.frame % 3 === 0) { const h = pick(e); el.style.cursor = h ? (h.type === 'pot' ? 'grab' : 'pointer') : ''; this.cb.onHover?.(h, e.clientX, e.clientY); } });
    const up = (e) => { look = null; if (pot) { this._drop(pot); pot = null; this.controls.enabled = true; down = null; return; } if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y); if (d < 7 && performance.now() - down.t < 600 && !this.riding) { const h = pick(e); if (h) this.cb.onTap?.(h); } down = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { down = look = null; if (pot) { this._drop(pot); pot = null; this.controls.enabled = true; } }); el.addEventListener('pointerleave', () => this.cb.onHover?.(null));
  }
  _drop(p) { const s = SITES.subtropical, q = p.o.position; let best = null, bd = 1.3; for (const r of this.sites.rings) if (!r.done) { const d = Math.hypot(r.x - q.x, r.z - q.z); if (d < bd) { bd = d; best = r; } } if (best) this.plant(p, best); else gsap.to(q, { y: heightAt(s.x + q.x, s.z + q.z) - s.h, duration: 0.5, ease: 'bounce.out' }); }
  plant(p = this.sites.pots.find((q) => !q.done), r = this.sites.rings.find((q) => !q.done)) { if (!p || !r) return; p.done = r.done = true; gsap.to(p.o.position, { x: r.x, z: r.z, y: r.y - 0.26, duration: 0.7, ease: 'bounce.out' }); gsap.to(p.plant.scale, { x: 1, y: 1, z: 1, duration: 2.4, delay: 0.5, ease: 'elastic.out(1,.6)' }); this.cb.onPot?.('plant', this.sites.pots.filter((q) => q.done).length); }
  /** 目前鏡頭範圍的 HTML 標籤座標 */
  labels() {
    const out = [], v = V(0, 0, 0), put = (key, x, y, z, text, tap, color) => { v.set(x, y, z).project(this.camera); if (v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.96) out.push({ key, x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H, text, tap, color }); };
    if (this.zone === 'overview') { for (const z of ZONES) if (z.id !== 'overview') { const s = SITES[z.id]; put('z' + z.id, s.x, s.h + ({ cloudforest: 27, conifer: 21, alpine: 9 }[z.id] || 9), s.z, z.name, { type: 'zone', id: z.id }, z.color); } return out; }
    const s = SITES[this.zone]; const zc = ZONES.find((z) => z.id === this.zone).color; for (const id in HEROES) if (HEROES[id][0] === this.zone) { const [, x, z, h, sc] = HEROES[id]; put('s' + id, s.x + x + (id === 'juniper' ? 1.4 : 0), heightAt(s.x + x, s.z + z) + Math.min(h * sc * 0.98, 24) + 0.25, s.z + z, SPECIES[id].name, { type: 'species', id }, zc); }
    for (const id in PEOPLE) if (PEOPLE[id].zone === this.zone) { const w = this.sites.people[id].root; w.getWorldPosition(v); put('p' + id, v.x, v.y + 2.15, v.z, PEOPLE[id].name, { type: 'person', id }, '#12312b'); }
    for (const id in MACHINES) if (MACHINES[id].zone === this.zone) { const h = this._mh?.[id] || ((this._mh ||= {})[id] = this.sites.picks.find((o) => o.userData.tap?.type === 'machine' && o.userData.tap.id === id)); h.getWorldPosition(v); put('m' + id, v.x, v.y + h.geometry.parameters.height * 0.4, v.z, MACHINES[id].name, { type: 'machine', id }, '#5b6b68'); }
    return out;
  }
  altitude() { const p = this.riding ? this.camera.position : this.controls.target; return Math.round(Math.max(0, Math.min(3952, yToMeters(Math.min(64, heightAt(p.x, p.z)))))); }
  _loop(now) {
    const raw = (now - this.last) / 1000; this.last = now; const dt = Math.min(0.05, Math.max(0.001, raw)); this.t += dt; this.frame++; const t = this.t;
    this._ft = (this._ft || 0.016) * 0.95 + Math.min(raw, 0.2) * 0.05; if (this.frame % 90 === 0 && !document.hidden) { if (this._ft > 0.03 && this.dpr > 0.75) { this.dpr = Math.max(0.75, this.dpr - 0.25); this.renderer.setPixelRatio(this.dpr); } else if (this._ft < 0.0175 && this.dpr < this.maxDpr) { this.dpr = Math.min(this.maxDpr, this.dpr + 0.125); this.renderer.setPixelRatio(this.dpr); } }
    this.terrain.update(t); this.flora.uniforms.uTime.value = t; const bu = this.terrain.uniforms.uBands; bu.value += ((this.bands || this.warm > 0 ? 0.9 : 0) - bu.value) * dt * 3;
    this.sites.update(t, dt, { warm: this.warm }, this.camera.position); this.lab?.update(dt);
    if (this.riding) { const c = this.sites.cable; c.ride += dt * 0.0165; const g = c.cabins[1].g; g.visible = false; this.camera.position.copy(g.position).add(V(0, -1.95, 0)); this.camera.rotation.order = 'YXZ'; this.camera.rotation.z = 0; this.camera.rotation.y = 1.95 + 0.4 * Math.sin(t * 0.09) + this.look.y; this.camera.rotation.x = this.look.p; if (this.frame % 30 === 0) this._light(V(g.position.x + 8, g.position.y - 14, 0), 44); if (c.ride >= 0.985) this.exitRide(true); }
    else { if (this.follow) { const w = V(0, 0, 0); this.follow.o.getWorldPosition(w); if (this.follow.last) { const d = w.clone().sub(this.follow.last); this.camera.position.add(d); this.controls.target.add(d); } this.follow.last = w; } this.controls.update(dt); const p = this.camera.position, g = heightAt(p.x, p.z) + 0.35; if (p.x > -134 && p.x < 112 && p.z > -46 && p.z < 36 && p.y < g) p.y = g; }
    this.sky.position.copy(this.camera.position); const cp = this.camera.position, th = Math.max(0.12, 0.9 - this.warm * 0.22), up = metersToY(2150 + this.warm * 181) - metersToY(2150), dusk = this.mode === 'night' ? 0.35 : 1; for (const s of this.clouds) { s.position.x += s.userData.v * dt; if (s.position.x > 54) s.position.x = -38; s.position.y = s.userData.y + up; const d = s.position.distanceTo(cp), e = Math.min(1, Math.min(s.position.x + 38, 54 - s.position.x) / 14); s.material.opacity = s.userData.o * th * dusk * Math.max(0, e) * Math.min(1, Math.max(0, (d - 15) / 34)) * (this.zone === 'cloudforest' ? 0.75 : 0.85); s.visible = s.material.opacity > 0.01; }
    if (this.lr > 60 || cp.x > 30) { const a = this.snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (1.4 + (i % 5) * 0.3), x = a.getX(i) + dt * 1.6; if (y < 40) y = 80; if (x > 112) x = 56; a.setXYZ(i, x, y, a.getZ(i)); } a.needsUpdate = true; this.snow.material.opacity = Math.max(0, 0.8 - this.warm * 0.3); }
    for (const f of this.fly) { const w = Math.sin(t * (f.bird ? 5 : 13) + f.i) * 0.9; f.a.rotation.z = w; f.b.rotation.z = -w; const i = f.i, q = f.bird ? t * 0.12 + i : t * 0.35 + i * 2; if (f.bird) { f.g.position.set(-20 + Math.cos(q) * (46 + i), 40 + i + Math.sin(t * 0.3 + i) * 3, -4 + Math.sin(q) * 26); f.g.rotation.y = -q; } else { const s = i % 2 ? SITES.tropical : SITES.subtropical; f.g.position.set(s.x + Math.sin(q) * 6 + (i - 5), s.h + 1.8 + Math.sin(t * 1.3 + i * 3) * 0.6 + (i % 3) * 0.5, s.z + 4 + Math.cos(q * 1.3) * 3.5); f.g.rotation.y = q; } }
    if (this.frame % 10 === 0) for (const s of this.sites.screens) if (s.zone === this.zone || this.riding) s.update(t, { warm: this.warm, progress: this.progress }); if (this.frame === 2) for (const s of this.sites.screens) s.update(t, { warm: 0, progress: this.progress });
    if (this.frame % (this.lr > 60 ? 8 : this.hi ? 2 : 4) === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera); this.cb.onFrame?.(dt);
  }
}
