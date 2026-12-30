/** 垂直剖面地形：海岸 → 山頂，含河道、剖面地層、海水與植群帶界線著色器。 */
import * as THREE from 'three';
import { Water } from 'three/addons';

export const BLOCK = { x0: -134, x1: 112, z0: -46, z1: 36, base: -14 };
export const SITES = {
  hub: { x: -92, z: 4, h: 2.6, r: 13 },
  tropical: { x: -56, z: -2, h: 4.4, r: 13 },
  subtropical: { x: -21, z: 3, h: 14, r: 11.5 },
  cloudforest: { x: 13, z: -2, h: 25, r: 12 },
  conifer: { x: 47, z: 2, h: 36, r: 11.5 },
  alpine: { x: 80, z: 0, h: 47, r: 11.5 }
};
export const PEAK = { x: 95, z: -20 };

const PROFILE = [[-134, -9], [-118, -5], [-108, -0.6], [-102, 1.4], [-92, 2.6], [-56, 4.6], [-40, 8], [-21, 14], [-4, 19], [13, 25], [30, 30], [47, 36], [63, 41], [80, 47], [96, 50], [112, 45]];
const RIVER = [[-134, -9], [-112, -2.6], [-100, -0.6], [-80, 0.4], [-56, 1.8], [-42, 4.6], [-34, 9.4], [-21, 11.4], [-8, 14.6], [4, 20.4], [16, 22.4], [30, 27], [40, 31]];
const ALT = [[0, 0], [4.4, 120], [14, 900], [25, 2000], [36, 3000], [47, 3700], [64, 3952]];

function interp(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [bx, by] = table[i];
    if (x <= bx) {
      const [ax, ay] = table[i - 1];
      let t = (x - ax) / (bx - ax);
      return ay + (by - ay) * t;
    }
  }
  return table[table.length - 1][1];
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const yToMeters = (y) => interp(ALT, y);
export const metersToY = (m) => { const inv = ALT.map(([a, b]) => [b, a]); return m > 3952 ? 64 + (m - 3952) * 0.07 : interp(inv, m); };

function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
}
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3) * 0.17;

export const riverZ = (x) => 21 + 3.2 * Math.sin(x * 0.07) - smooth(16, 40, x) * 14;
export const riverY = (x) => interp(RIVER, x);

export function heightAt(x, z) {
  let h = 0; // 輕度平滑剖面
  for (const o of [-4, 0, 4]) h += interp(PROFILE, x + o) / 3;
  const land = smooth(-108, -88, x);
  const high = smooth(-70, 60, x);
  const back = Math.max(0, -z - 13);
  h += back * (0.12 + 0.42 * high) * land * (0.55 + 0.9 * fbm(x * 0.05 + 9, z * 0.06));
  const front = Math.max(0, z - 15);
  h -= front * (0.05 + 0.22 * high) * land;
  h += (fbm(x * 0.09, z * 0.09) - 0.5) * (1.4 + 4.6 * high) * land;
  const pd = Math.hypot((x - PEAK.x) * 0.9, z - PEAK.z);
  h += 15 * Math.pow(Math.max(0, 1 - pd / 25), 1.35) + (pd < 24 ? (noise(x * 0.5, z * 0.5) - 0.5) * 2.4 * (1 - pd / 24) : 0);
  for (const k in SITES) {
    const s = SITES[k], d = Math.hypot(x - s.x, z - s.z);
    if (d < s.r + 9) { const w = 1 - smooth(s.r, s.r + 9, d); h = h * (1 - w) + s.h * w; }
  }
  if (x < 38) {
    const d = Math.abs(z - riverZ(x)), w = 1 - smooth(1.8, 6.2, d);
    if (w > 0) h = h * (1 - w) + (riverY(x) - 1.1 * (1 - smooth(0, 3, d))) * w;
  }
  return h;
}

const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+3.1)*.27+vn(p*4.1+7.7)*.15+vn(p*8.3)*.08;}`;

export function buildTerrain(scene, hi) {
  const { x0, x1, z0, z1, base } = BLOCK;
  const U = {
    uSnow: { value: 50 }, uAlpine: { value: metersToY(3600) }, uBands: { value: 0 }, uTime: { value: 0 },
    uB: { value: [500, 1500, 2500, 3600].map(metersToY) }, uNight: { value: 0 }
  };
  const W = x1 - x0, D = z1 - z0, step = hi ? 0.72 : 1.05;
  const nx = Math.round(W / step), nz = Math.round(D / step);
  const geo = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vN2; uniform float uSnow,uAlpine,uBands,uTime; uniform float uB[4];${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `
float n=fb(vW.xz*.16), f=fb(vW.xz*1.7), g=vn(vW.xz*7.);
float slope=1.-normalize(vN2).y; float y=vW.y+(n-.5)*3.2;
vec3 sand=mix(vec3(.72,.62,.44),vec3(.83,.75,.58),f);
vec3 low=mix(vec3(.23,.33,.10),vec3(.42,.47,.17),f);
vec3 sub=mix(vec3(.10,.23,.08),vec3(.22,.35,.12),f);
vec3 cld=mix(vec3(.08,.19,.10),vec3(.20,.29,.13),f);
vec3 con=mix(vec3(.21,.26,.12),vec3(.38,.38,.19),f);
vec3 alp=mix(vec3(.36,.35,.32),vec3(.56,.55,.51),f);
vec3 c=mix(sand,low,smoothstep(1.2,3.6,y));
c=mix(c,sub,smoothstep(7.,11.,y)); c=mix(c,cld,smoothstep(18.,22.,y));
c=mix(c,con,smoothstep(28.5,32.5,y)); c=mix(c,alp,smoothstep(uAlpine-4.,uAlpine+1.,y));
vec3 rock=mix(vec3(.27,.26,.24),vec3(.47,.45,.41),fb(vec2(vW.x*.6+vW.z*.5,vW.y*1.6)));
c=mix(c,rock,smoothstep(.24,.46,slope+(f-.5)*.18)*smoothstep(1.,6.,vW.y));
c*=.8+.38*g;
float sn=smoothstep(uSnow-1.5,uSnow+3.5,vW.y+(f-.5)*7.)*smoothstep(.62,.3,slope);
c=mix(c,vec3(.93,.96,1.),sn);
if(vW.y<.3) c=mix(c,vec3(.10,.25,.26),smoothstep(.3,-3.,vW.y)*.8);
diffuseColor.rgb=c;
float band=0.; for(int i=0;i<4;i++){ float dd=abs(vW.y-uB[i])/max(fwidth(vW.y),.02); band=max(band,1.-smoothstep(1.2,2.6,dd)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=mix(vec3(1.,.82,.25),vec3(1.,.35,.45),step(uB[3]-.01,vW.y))*band*uBands;`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'terrain';
  scene.add(mesh);

  // 剖面：四面地層
  const pos = [], idx = [];
  const wall = (n, fn) => {
    const s = pos.length / 3;
    for (let i = 0; i <= n; i++) { const [x, z] = fn(i / n); pos.push(x, heightAt(x, z), z, x, base, z); }
    for (let i = 0; i < n; i++) { const a = s + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  };
  wall(nx, (t) => [x0 + W * t, z1]); wall(nx, (t) => [x1 - W * t, z0]);
  wall(nz, (t) => [x1, z1 - D * t]); wall(nz, (t) => [x0, z0 + D * t]);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals();
  const sm = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  sm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `
float along=vW.x+vW.z; float fold=vW.y-vW.x*.17+sin(along*.045)*3.4+fb(vec2(along*.06,vW.y*.1))*5.;
float l=fold*.34; float id=floor(l), fr=fract(l); float r=h21(vec2(id,3.));
vec3 a=vec3(.30,.31,.33), b=vec3(.52,.47,.40), d=vec3(.41,.33,.27), e=vec3(.61,.58,.53);
vec3 c=r<.3?a:(r<.55?b:(r<.8?d:e));
c*=.82+.3*fb(vec2(along*.9,vW.y*3.)); c*=.72+.28*smoothstep(0.,.09,fr);
diffuseColor.rgb=c;`);
  };
  const skirt = new THREE.Mesh(sg, sm); skirt.receiveShadow = true; scene.add(skirt);

  // 展示基座
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 8, 5, D + 8), new THREE.MeshStandardMaterial({ color: 0x23302f, roughness: 0.5, metalness: 0.15 }));
  plinth.position.set((x0 + x1) / 2, base - 2.5, (z0 + z1) / 2); plinth.receiveShadow = true; scene.add(plinth);

  // 海水：水面 + 剖面水體
  const seaX1 = -98, sw = seaX1 - x0;
  const normals = makeWaterNormals();
  const water = new Water(new THREE.PlaneGeometry(sw, D), { textureWidth: hi ? 512 : 256, textureHeight: hi ? 512 : 256, waterNormals: normals, sunDirection: new THREE.Vector3(0.5, 0.7, 0.4), sunColor: 0xfff1d8, waterColor: 0x0f5a66, distortionScale: 1.6, alpha: 0.9 });
  water.rotation.x = -Math.PI / 2; water.position.set(x0 + sw / 2, 0, (z0 + z1) / 2); water.material.transparent = true; water.material.uniforms.size.value = 5; scene.add(water);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1c7f8a, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false });
  const bshape = (z) => { const v = [], ix = []; const n = 40; for (let i = 0; i <= n; i++) { const x = x0 + sw * i / n; v.push(x, -0.02, z, x, Math.min(-0.02, heightAt(x, z)), z); } for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  scene.add(new THREE.Mesh(bshape(z1 + 0.03), bodyMat));
  const side = new THREE.Mesh(new THREE.PlaneGeometry(D, 9), bodyMat); side.rotation.y = -Math.PI / 2; side.position.set(x0 - 0.03, -4.5, (z0 + z1) / 2); scene.add(side);

  // 河流
  const rp = [], ruv = [], ri = []; const rn = 260; let len = 0, prev = null;
  for (let i = 0; i <= rn; i++) {
    const x = 37 - (37 + 108) * i / rn, z = riverZ(x), y = riverY(x) + 0.12;
    const cur = new THREE.Vector3(x, y, z); if (prev) len += cur.distanceTo(prev); prev = cur;
    const hw = 2.1 + 0.7 * smooth(20, -90, x);
    rp.push(x, y, z - hw, x, y, z + hw); ruv.push(0, len * 0.16, 1, len * 0.16);
    if (i < rn) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); rg.setIndex(ri); rg.computeVertexNormals();
  const rm = new THREE.MeshStandardMaterial({ color: 0x4aa3a8, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
  rm.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=uv; vS=1.-abs(normal.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vR; varying float vS; uniform float uTime;${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `
float w1=fb(vec2(vR.x*5.,vR.y*3.-uTime*1.1)); float w2=fb(vec2(vR.x*11.+4.,vR.y*7.-uTime*1.9));
float foam=smoothstep(.52,.78,w1*.6+w2*.4+clamp(vS*2.6,0.,.34)+pow(abs(vR.x-.5)*2.,6.)*.16);
diffuseColor.rgb=mix(vec3(.10,.36,.38),vec3(.9,.97,.98),foam); diffuseColor.a=mix(.8,.97,foam);`);
  };
  const river = new THREE.Mesh(rg, rm); river.receiveShadow = true; scene.add(river);

  return {
    mesh, uniforms: U, water,
    setWarming(d) {
      const up = d * 181;
      U.uB.value = [500, 1500, 2500, 3600].map((m) => metersToY(m + up));
      U.uAlpine.value = metersToY(3600 + up);
      U.uSnow.value = 50 + d * 4.6;
    },
    update(t) { U.uTime.value = t; water.material.uniforms.time.value = t * 0.45; }
  };
}

function makeWaterNormals() {
  const n = 256, data = new Uint8Array(n * n * 4), H = new Float32Array(n * n);
  const waves = Array.from({ length: 26 }, (_, i) => { const k = 1 + (i % 9), l = 1 + ((i * 5) % 11); return [k * (i % 2 ? 1 : -1), l, hash(i, 2) * 6.28, 1 / (k + l)]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0; for (const [a, b, ph, am] of waves) h += Math.sin((x * a + y * b) / n * 6.28318 + ph) * am; H[y * n + x] = h; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x];
    const v = new THREE.Vector3(-dx * 5, -dy * 5, 1).normalize(), i = (y * n + x) * 4;
    data[i] = v.x * 127 + 128; data[i + 1] = v.y * 127 + 128; data[i + 2] = v.z * 127 + 128; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
