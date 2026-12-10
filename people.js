import { THREE, G, clamp, damp, lerp, angDiff } from './util.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { attachAcc } from './acc.js';
import { buildHairNew, HAIR_KEYS, HAIR_KEYS_M, HAIRS_F, HAIRS_M, HAIR_COLORS as HC } from './hair.js';

// ---------------------------------------------------------------------------
//  A semi-realistic adult rig built from lathes / tubes (no external assets).
//  Units are metres for a 1.78 m person; `scale` shrinks it for Nia.
// ---------------------------------------------------------------------------
export const HIP = 0.92;           // hip-joint height above the floor
const TAU = Math.PI * 2;
const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const OUTFITS = [
  { name: 'Pink sundress', top: '#ffb3cf', neck: 'strap', hem: 'dress', sleeve: 'none', skirt: { c: '#ffb3cf', len: 0.58, flare: 1.15 }, shoes: '#ffffff', extra: 'bow' },
  { name: 'Denim & crop top', top: '#ffffff', neck: 'crew', hem: 'crop', sleeve: 'short', legs: { up: '#5f8fd6', lo: '#5f8fd6', fit: 'loose' }, shoes: '#ffffff' },
  { name: 'Cosy hoodie', top: '#d9c8f5', neck: 'crew', hem: 'hip', sleeve: 'long', legs: { up: '#b7a3e6', lo: '#b7a3e6', fit: 'loose' }, shoes: '#fff0f5', extra: 'hood' },
  { name: 'Cherry party dress', top: '#c1102f', neck: 'strap', hem: 'dress', sleeve: 'none', skirt: { c: '#c1102f', len: 0.46, flare: 1.35 }, shoes: '#1e1e22' },
  { name: 'Black co-ord set', top: '#25252b', neck: 'crew', hem: 'crop', sleeve: 'short', skirt: { c: '#25252b', len: 0.34, flare: 0.95 }, shoes: '#ffffff' },
  { name: 'Sunshine floral', top: '#ffe27a', neck: 'strap', hem: 'dress', sleeve: 'short', skirt: { c: '#ffe27a', len: 0.84, flare: 1.5 }, shoes: '#d9a77b', extra: 'flower' },
  { name: 'Pastel kurti set', top: '#bfe6d3', neck: 'crew', hem: 'dress', sleeve: 'long', skirt: { c: '#bfe6d3', len: 0.78, flare: 1.0 }, shoes: '#f0d9a8', extra: 'dupatta' },
  { name: 'Cosy pyjamas', top: '#cfe6ff', neck: 'crew', hem: 'hip', sleeve: 'long', legs: { up: '#cfe6ff', lo: '#cfe6ff', fit: 'loose' }, shoes: '#ffb3cf' },
  { name: 'Gym set', top: '#ff6fa3', neck: 'strap', hem: 'crop', sleeve: 'none', legs: { up: '#2b2b3a', lo: '#2b2b3a', fit: 'tight' }, shoes: '#ffffff' },
];
export const HAIRS = HAIRS_F, HAIRS_MALE = HAIRS_M, HAIR_COLORS = HC;
export const PREMIUM = {
  'Silk dress': { name: 'Silk dress', top: '#e9b8cc', neck: 'strap', hem: 'dress', sleeve: 'none', skirt: { c: '#e9b8cc', len: 0.96, flare: 1.25 }, shoes: '#d9a77b' },
  'Designer saree': { name: 'Designer saree', top: '#b4153f', neck: 'crew', hem: 'dress', sleeve: 'short', skirt: { c: '#b4153f', len: 0.98, flare: 1.05 }, shoes: '#c9a24a', extra: 'dupatta' },
  'Cosy jacket': { name: 'Cosy jacket', top: '#c9a37a', neck: 'crew', hem: 'hip', sleeve: 'long', legs: { up: '#34445f', lo: '#34445f', fit: 'tight' }, shoes: '#f4f4f4', extra: 'hood' },
};
export const MOUTFITS = [
  { name: 'Blue tee & jeans', top: '#7aa8e6', pants: '#3b4766', shoes: '#f4f4f4' },
  { name: 'White shirt & chinos', top: '#f4f1ea', pants: '#c9b48a', shoes: '#8c6a4a', sleeve: 'long' },
  { name: 'Black tee & jeans', top: '#1c1c24', pants: '#34445f', shoes: '#ffffff' },
  { name: 'Cosy hoodie', top: '#8b6cf0', pants: '#2a2a36', shoes: '#f4f4f4', sleeve: 'long', extra: 'hood' },
  { name: 'Cream kurta', top: '#f3e3c3', pants: '#f4f4f4', shoes: '#8c6a4a', sleeve: 'long' },
  { name: 'Formal suit', top: '#232634', pants: '#232634', shoes: '#15151a', sleeve: 'long' },
  { name: 'Maroon sherwani', top: '#7a1f3a', pants: '#f1e6cf', shoes: '#c9a24a', sleeve: 'long' },
  { name: 'Green sports tee', top: '#2fa66a', pants: '#2a2a36', shoes: '#ffffff' },
  { name: 'Pastel pink tee', top: '#ffb3cf', pants: '#6b6358', shoes: '#f4f4f4' },
  { name: 'Gym tank', top: '#222230', pants: '#2a2a36', shoes: '#ffffff', sleeve: 'none', fit: 'tight' },
  { name: 'Sunny yellow', top: '#ffd25a', pants: '#f4f4f4', shoes: '#ffffff' },
  { name: 'Denim on denim', top: '#5d86b8', pants: '#34445f', shoes: '#8c6a4a', sleeve: 'long' },
];
export const M_SHOES = [['auto', 'Auto'], ['sneaker', 'Sneakers'], ['boots', 'Boots'], ['sandal', 'Slides'], ['flats', 'Loafers']];
export const M_SHOE_COLS = ['#f4f4f4', '#1d1d26', '#8c6a4a', '#c9a24a', '#ff8fc2', '#2b4a9e', '#c0392b', '#3f7d4e'];


const _soft = {};
const softTex = (hex) => { if (_soft[hex]) return _soft[hex]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, hex); g.addColorStop(0.55, hex + '88'); g.addColorStop(1, hex + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_soft[hex] = t); };
const softMat = (hex, op) => new THREE.MeshBasicMaterial({ map: softTex(hex), transparent: true, opacity: op, depthWrite: false });
// ---------- procedural surface detail (pores, iris, weave) ----------
const _tx = {};
function noiseCanvas(n, f) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); const id = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = Math.max(0, Math.min(255, f(x, y) | 0)); const k = (y * n + x) * 4; id.data[k] = id.data[k + 1] = id.data[k + 2] = v; id.data[k + 3] = 255; }
  g.putImageData(id, 0, 0); return c;
}
function skinBump() {
  if (_tx.skin) return _tx.skin; const n = 256; let seed = 7; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const lo = new Float32Array(32 * 32).map(() => r()); const sm = (x, y) => { const fx = x / 8, fy = y / 8, ix = Math.floor(fx) & 31, iy = Math.floor(fy) & 31, tx = fx - Math.floor(fx), ty = fy - Math.floor(fy); const a = lo[iy * 32 + ix], b = lo[iy * 32 + ((ix + 1) & 31)], c = lo[((iy + 1) & 31) * 32 + ix], d = lo[((iy + 1) & 31) * 32 + ((ix + 1) & 31)]; return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty; };
  const pits = []; for (let i = 0; i < 1500; i++) pits.push([r() * n, r() * n, 0.8 + r() * 1.4, 18 + r() * 28]);
  const c = noiseCanvas(n, (x, y) => 150 + (sm(x, y) - 0.5) * 36 + (r() - 0.5) * 16);
  const g = c.getContext('2d'); pits.forEach(([x, y, rad, d]) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(0,0,0,${d / 100})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 4; return (_tx.skin = t);
}
function fabricBump() {
  if (_tx.fab) return _tx.fab; const n = 128; const c = noiseCanvas(n, (x, y) => { const a = Math.sin(x * Math.PI / 2), b = Math.sin(y * Math.PI / 2); return 150 + 40 * (a * b) + 12 * Math.sin((x + y) * 0.7); });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); return (_tx.fab = t);
}
function irisTex(hex) {
  const key = 'iris' + hex; if (_tx[key]) return _tx[key]; const W = 256, H = 64; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const base = new THREE.Color(hex); const lit = base.clone().lerp(new THREE.Color('#c98a4a'), 0.55), dk = base.clone().multiplyScalar(0.45);
  const css = (col) => col.getStyle(); const bs = base, ls = lit, ds = dk;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, css(bs)); gr.addColorStop(0.46, css(ls)); gr.addColorStop(0.7, css(bs)); gr.addColorStop(0.9, css(ds)); gr.addColorStop(1, '#0a0605'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  let seed = 31; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 520; i++) { const x = r() * W, y0 = H * (0.42 + r() * 0.1), y1 = y0 + H * (0.2 + r() * 0.3); g.strokeStyle = r() < 0.5 ? `rgba(255,214,160,${0.05 + r() * 0.1})` : `rgba(20,8,2,${0.08 + r() * 0.14})`; g.lineWidth = 0.7 + r() * 1.4; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (r() - 0.5) * 3, y1); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return (_tx[key] = t);
}
// skin with a warm "light under the skin" rim and fine pores
function skinMat(hex, F) {
  const m = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.5, metalness: 0, emissive: '#8a3a26', emissiveIntensity: 0.22, bumpMap: skinBump(), bumpScale: 0.35, sheen: 0.55, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ff9b86'), specularIntensity: 0.7, clearcoat: 0.08, clearcoatRoughness: 0.4 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float sssF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.4);
      outgoingLight += diffuseColor.rgb * vec3(0.62, 0.14, 0.06) * sssF * 0.5 * (0.35 + 0.65 * clamp(length(totalDiffuse) * 0.6, 0.0, 1.0));
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'skinSSS'; return m;
}
const tint = (mesh, c) => { const n = mesh.geometry.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; } mesh.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)); return mesh; };

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0, ...o });

// ---------- geometry helpers ----------
function profile(pts) {
  const sp = new THREE.SplineCurve(pts.map(p => V2(p[0], p[1]))).getPoints(pts.length * 8);
  const r = (y) => {
    if (y <= sp[0].y) return sp[0].x;
    for (let i = 1; i < sp.length; i++) if (sp[i].y >= y) { const a = sp[i - 1], b = sp[i]; return a.x + (b.x - a.x) * ((y - a.y) / ((b.y - a.y) || 1)); }
    return sp[sp.length - 1].x;
  };
  return { sp, r };
}
const latheOf = (pts, seg = 26, mult = 5) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => V2(p[0], p[1]))).getPoints(pts.length * mult), seg);
function shellGeo(prof, y0, y1, k, add, n = 22, seg = 30) {
  const pts = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push(V2(Math.max(0.004, prof.r(y) * k + add), y)); }
  return new THREE.LatheGeometry(pts, seg);
}
function limbGeo(L, rTop, rBot, bulge = 1.0, bulgeAt = 0.4) {
  const rm = lerp(rTop, rBot, bulgeAt) * bulge;
  return latheOf([[rBot * 0.82, -L], [rBot, -L * 0.93], [rm, -L * (1 - bulgeAt)], [rTop * 0.98, -L * 0.1], [rTop * 0.9, 0]], 16, 5);
}
// tapered tube along a path, used for hair clumps / straps
function tube(pts, r0, r1, seg = 14, rad = 5, close = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), close, 'catmullrom', 0.5);
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const pos = g.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg), r = lerp(r0, r1, Math.pow(i / seg, 0.8));
    for (let j = 0; j <= rad; j++) { const id = i * (rad + 1) + j; pos.setXYZ(id, c.x + (pos.getX(id) - c.x) * r, c.y + (pos.getY(id) - c.y) * r, c.z + (pos.getZ(id) - c.z) * r); }
  }
  g.computeVertexNormals(); return g;
}
function ribbon(pts, width, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])));
  const pos = [], idx = []; const up = V3(0, 0, 1);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t), tg = curve.getTangentAt(t); const side = new THREE.Vector3().crossVectors(tg, up).normalize().multiplyScalar(width * 0.5);
    pos.push(c.x - side.x, c.y - side.y, c.z - side.z, c.x + side.x, c.y + side.y, c.z + side.z);
    if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const part = (geo, mat, parent, x = 0, y = 0, z = 0, cs = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cs; m.receiveShadow = true; if (parent) parent.add(m); return m; };
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
const sph = (r, mat, parent, x, y, z, sx = 1, sy = 1, sz = 1, cs = false) => { const m = part(new THREE.SphereGeometry(r, 14, 10), mat, parent, x, y, z, cs); m.scale.set(sx, sy, sz); return m; };
let _rs = 12345; const rnd = () => { _rs = (_rs * 1664525 + 1013904223) >>> 0; return _rs / 4294967296; };


// ---- two-bone arm IK (used by couple scenes so hands really meet / hold / touch) ----
const _ik = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), a: new THREE.Vector3(), b: new THREE.Vector3(), n: new THREE.Vector3(), d: new THREE.Vector3(), u: new THREE.Vector3(), f: new THREE.Vector3(), X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), q0: new THREE.Quaternion() };
function solveArm(A, tgt, pole, w) {
  const par = A.sh.parent; par.updateWorldMatrix(true, false); const { a, b, n, d, u, f, X, Y, Z, m, q, q0 } = _ik;
  a.copy(tgt); par.worldToLocal(a); a.sub(A.sh.position); const L1 = 0.285, L2 = 0.33; const dist = a.length(); const dc = clamp(dist, Math.abs(L1 - L2) + 0.03, (L1 + L2) * 0.998);
  n.copy(a).normalize(); const cosB = clamp((L1 * L1 + dc * dc - L2 * L2) / (2 * L1 * dc), -1, 1), bb = Math.acos(cosB), sinB = Math.sin(bb);
  d.set(pole[0], pole[1], pole[2]); d.addScaledVector(n, -d.dot(n)); if (d.lengthSq() < 1e-5) d.set(0, 0, -1).addScaledVector(n, n.z); d.normalize();
  u.copy(n).multiplyScalar(cosB).addScaledVector(d, sinB);
  b.copy(u).multiplyScalar(L1); f.copy(n).multiplyScalar(dc).sub(b).normalize();
  const flex = Math.acos(clamp(u.dot(f), -1, 1));
  Y.copy(u).negate(); Z.copy(f).addScaledVector(Y, -f.dot(Y)); if (Z.lengthSq() < 1e-6) Z.copy(d); Z.normalize(); X.crossVectors(Y, Z);
  m.makeBasis(X, Y, Z); q.setFromRotationMatrix(m); q0.copy(A.sh.quaternion);
  A.sh.quaternion.slerpQuaternions(q0, q, w); A.el.rotation.x = lerp(A.el.rotation.x, -flex, w);
}

const cache = {};
export function makePerson({ female = true, skin = '#f1c4a0', hair = '#3a2218', scale = 0.93, outfit = null, hairStyle = 0 } = {}) {
  const root = new THREE.Group();
  const body = grp(root);
  const fab = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, metalness: 0, bumpMap: fabricBump(), bumpScale: 0.28, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#8a8a8a'), ...o });
  const m = {
    skin: skinMat(skin, female), top: fab('#fff'), skirt: fab('#fff', { side: THREE.DoubleSide }),
    bottom: fab('#fff'), shoe: std('#fff', { roughness: 0.55 }), sole: std('#f4f4f4', { roughness: 0.8 }),
    hair: new THREE.MeshPhysicalMaterial({ color: hair, roughness: 0.4, vertexColors: true, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color('#b99a8a'), clearcoat: 0.35, clearcoatRoughness: 0.28 }), brow: std('#201410', { roughness: 0.9 }), extra: std('#fff', { roughness: 0.9, side: THREE.DoubleSide }),
    lip: new THREE.MeshPhysicalMaterial({ color: female ? '#d4566e' : '#b8706a', roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }), sclera: std('#f3ece4', { roughness: 0.3 }), iris: new THREE.MeshStandardMaterial({ map: irisTex('#4a2a18'), roughness: 0.3 }), black: std('#0b0707', { roughness: 0.2 }),
    gold: std('#f1c75b', { roughness: 0.25, metalness: 0.8 }), nail: std(female ? '#ffb5c9' : skin, { roughness: 0.3 }),
  };
  m.face = skinMat(skin, female); m.face.vertexColors = true; m.face.color = m.skin.color;
  m.cornea = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.05, depthWrite: false });
  const F = female;
  // ----------------------------------------------------------- torso
  const torsoPts = F
    ? [[0.001, -0.17], [0.09, -0.155], [0.15, -0.11], [0.172, -0.04], [0.168, 0.02], [0.145, 0.11], [0.12, 0.2], [0.122, 0.27], [0.138, 0.34], [0.148, 0.41], [0.15, 0.47], [0.135, 0.52], [0.09, 0.555], [0.052, 0.585]]
    : [[0.001, -0.17], [0.09, -0.155], [0.145, -0.11], [0.16, -0.04], [0.155, 0.03], [0.145, 0.12], [0.14, 0.2], [0.15, 0.28], [0.165, 0.36], [0.175, 0.43], [0.172, 0.48], [0.15, 0.525], [0.1, 0.56], [0.058, 0.59]];
  const TR = profile(torsoPts); const DEPTH = F ? 0.72 : 0.68;
  const SHX = F ? 0.178 : 0.205, SHY = F ? 0.505 : 0.51;
  const hips = grp(body, 0, HIP, 0);
  // legs
  const legR = F ? 1 : 1.13;
  const mkLeg = (sx) => {
    const hip = grp(hips, sx * (F ? 0.088 : 0.092), -0.02, 0);
    const thigh = part(limbGeo(0.43, 0.082 * legR, 0.052 * legR, 1.04, 0.35), m.skin, hip, 0, 0, 0, true);
    const knee = grp(hip, 0, -0.43, 0);
    sph(0.052 * legR, m.skin, knee, 0, 0, 0, 1, 1, 1, false);
    const shin = part(latheOf([[0.02, -0.395], [0.029 * legR, -0.37], [0.04 * legR, -0.29], [0.056 * legR, -0.19], [0.05 * legR, -0.08], [0.05 * legR, 0]], 16, 5), m.skin, knee, 0, 0, 0, true);
    const ank = grp(knee, 0, -0.395, 0);
    const foot = grp(ank, 0, 0, 0);
    return { hip, knee, ank, thigh, shin, foot };
  };
  const L = mkLeg(1), R = mkLeg(-1);
  // torso group
  const torso = grp(hips, 0, 0, 0);
  const torsoMesh = part(new THREE.LatheGeometry(new THREE.SplineCurve(torsoPts.map(p => V2(p[0], p[1]))).getPoints(torsoPts.length * 6), 32), m.skin, torso, 0, 0, 0, true); torsoMesh.scale.z = DEPTH;
  // neck + head
  const neckLen = 0.13;
  part(new THREE.CylinderGeometry(F ? 0.037 : 0.046, F ? 0.043 : 0.052, neckLen, 14), m.skin, torso, 0, 0.58 + 0.03, 0.006, true);
  const head = grp(torso, 0, 0.738, 0.014); head.scale.setScalar(F ? 1.1 : 1.08);

  // ----------------------------------------------------------- head + face
  const HW = F ? 0.076 : 0.084, HH = F ? 0.112 : 0.118, HD = F ? 0.092 : 0.1;
  const jawK = F ? 0.34 : 0.2, jawP = F ? 1.15 : 1.7;
  const wAt = (uy) => { const t = clamp((0.1 - uy) / 1.1, 0, 1); return 1 - jawK * Math.pow(t, jawP); };
  const headGeo = new THREE.SphereGeometry(1, 44, 32);
  { const p = headGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i); const t = clamp((0.1 - uy) / 1.1, 0, 1);
      let x = ux * HW * wAt(uy), y = uy * HH, z = uz * HD;
      x *= 1 + 0.05 * Math.exp(-Math.pow((uy + 0.15) / 0.4, 2));
      if (uz > 0) z *= (1 - 0.1 * t); else z *= 1.05;
      if (uy < 0 && uz > 0) y -= 0.004 * t;
      p.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
    const cl = new Float32Array(p.count * 3); const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let r = 1, g = 1, b = 1; const fr = z > 0 ? clamp(z / HD * 1.8, 0, 1) : 0;
      [-1, 1].forEach(sx => {
        let k = Math.exp(-(Math.pow((x - sx * 0.041) / 0.026, 2) + Math.pow((y + 0.03) / 0.024, 2))) * fr * (F ? 0.9 : 0.55); g -= 0.22 * k; b -= 0.17 * k;
        k = Math.exp(-(Math.pow((x - sx * 0.034) / 0.02, 2) + Math.pow((y + 0.006) / 0.007, 2))) * fr * 0.55; r -= 0.04 * k; g -= 0.07 * k; b -= 0.01 * k;
        k = Math.exp(-(Math.pow((x - sx * 0.03) / 0.022, 2) + Math.pow((y - 0.035) / 0.006, 2))) * fr * (F ? 0.25 : 0.1); r -= 0.02 * k; g -= 0.05 * k; b -= 0.02 * k;
      });
      let k = Math.exp(-(Math.pow(x / 0.012, 2) + Math.pow((y + 0.024) / 0.013, 2))) * fr * 0.55; g -= 0.11 * k; b -= 0.09 * k;
      if (!F) { const jaw = sstep(-0.034, -0.085, y) * sstep(0.092, 0.05, Math.abs(x)) * (0.55 + 0.45 * fr) + Math.exp(-(Math.pow(x / 0.03, 2) + Math.pow((y + 0.043) / 0.008, 2))) * fr * 0.7; const sk = clamp(jaw, 0, 1) * (0.78 + 0.22 * Math.sin(x * 900) * Math.sin(y * 760)); r -= 0.2 * sk; g -= 0.2 * sk; b -= 0.17 * sk; }
      cl[i * 3] = clamp(r, 0, 1); cl[i * 3 + 1] = clamp(g, 0, 1); cl[i * 3 + 2] = clamp(b, 0, 1);
    }
    headGeo.setAttribute('color', new THREE.BufferAttribute(cl, 3)); }
  part(headGeo, m.face, head, 0, 0, 0, true);
  const surfZ = (x, y) => { const uy = y / HH, w = wAt(uy), ux = x / (HW * w); const uz = Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)); const t = clamp((0.1 - uy) / 1.1, 0, 1); return uz * HD * (1 - 0.1 * t); };
  // ears
  [-1, 1].forEach(sx => { const e = sph(0.016, m.face, head, sx * (HW + 0.001), -0.005, -0.004, 0.38, 1.05, 0.7); tint(e, [1, 0.86, 0.84]); e.rotation.y = sx * 0.25; });
  // eyes
  const eyeX = F ? 0.0335 : 0.036, eyeY = 0.014, eyes = [];
  [-1, 1].forEach(sx => {
    const ez = surfZ(sx * eyeX, eyeY) - 0.0082;
    const eg = grp(head, sx * eyeX, eyeY, ez);
    sph(0.0125, m.sclera, eg, 0, 0, 0);
    const irisG = grp(eg, 0, 0, 0);
    const iris = part(new THREE.SphereGeometry(0.0127, 18, 8, 0, TAU, 0, 0.56), m.iris, irisG, 0, 0, 0); iris.rotation.x = Math.PI / 2;
    const pup = part(new THREE.SphereGeometry(0.0129, 14, 6, 0, TAU, 0, 0.26), m.black, irisG, 0, 0, 0); pup.rotation.x = Math.PI / 2;
    sph(0.0017, std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), irisG, -0.0032, 0.004, 0.0117);
    part(new THREE.SphereGeometry(0.0132, 20, 14), m.cornea, eg, 0, 0, 0).renderOrder = 2;
    const lid = part(new THREE.SphereGeometry(0.0136, 18, 10, 0, TAU, 0, 1.25), m.skin, eg, 0, 0, 0);
    const lash = part(new THREE.TorusGeometry(0.0128, F ? 0.0021 : 0.0014, 5, 20, Math.PI), m.black, lid, 0, 0.0043, 0); lash.rotation.x = Math.PI / 2;
    if (F) { // winged liner + lash flick on the outer corner, soft eyeshadow above the lid
      const wing = part(new THREE.ConeGeometry(0.0022, 0.0105, 5), m.black, lid, sx * 0.0118, 0.0062, 0.0058); wing.rotation.set(0, 0, -sx * 1.15); wing.scale.set(1, 1, 0.5);
      const sh = part(new THREE.CircleGeometry(0.0155, 18), softMat('#d0708a', 0.55), eg, 0, 0.0062, 0.0132); sh.scale.set(1.5, 0.9, 1);
    }
    const closed = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-0.011, 0.0014, 0), V3(0, -0.003, 0), V3(0.011, 0.0014, 0)]), 8, 0.0011, 4), m.black, eg, 0, 0, 0.0137); closed.visible = false;
    eyes.push({ eg, irisG, lid, closed, sx });
  });
  // brows
  const browCurve = new THREE.CatmullRomCurve3([V3(-0.016, -0.0015, 0), V3(-0.005, 0.0065, 0.001), V3(0.01, 0.0078, 0), V3(0.021, 0.0005, -0.0012)]);
  const browG = new THREE.TubeGeometry(browCurve, 10, F ? 0.0029 : 0.0042, 5);
  const brows = [-1, 1].map(sx => { const b = part(browG, m.brow, head, sx * 0.0345, 0.052, surfZ(sx * 0.0345, 0.052) + 0.0005); b.scale.x = -sx; b.rotation.x = -0.22; return b; });
  // nose
  { const nz = surfZ(0, -0.02);
    const bridge = tint(sph(0.0058, m.face, head, 0, -0.004, surfZ(0, -0.004) + 0.0006, 0.55, 2.7, 0.55), [1, 1, 1]); bridge.rotation.x = -0.2;
    tint(sph(0.0082, m.face, head, 0, -0.0235, nz + 0.0105), [1, 0.9, 0.89]);
    [-1, 1].forEach(sx => { tint(sph(0.0058, m.face, head, sx * 0.0100, -0.0245, nz + 0.005, 1, 0.9, 0.9), [1, 0.9, 0.89]); sph(0.0017, m.black, head, sx * 0.0052, -0.0288, nz + 0.0128, 1.4, 0.6, 0.6); }); }
  // mouth
  const mouthZ = surfZ(0, -0.058) + 0.001; const mouthG = grp(head, 0, -0.058, mouthZ);
  const mouthIn = sph(0.014, m.black, mouthG, 0, -0.0035, -0.001, 1.25, 0.55, 0.3); mouthIn.visible = false;
  let upLip = part(new THREE.BufferGeometry(), m.lip, mouthG), loLip = part(new THREE.BufferGeometry(), m.lip, mouthG);
  const mouthState = { s: -1, o: -1 };
  const setMouth = (smile, open) => {
    if (Math.abs(smile - mouthState.s) < 0.03 && Math.abs(open - mouthState.o) < 0.03) return; mouthState.s = smile; mouthState.o = open;
    const w = F ? 0.0215 : 0.0225, cs = smile * 0.0075, ou = F ? 0.0041 : 0.0031, ol = F ? 0.0055 : 0.0037;
    upLip.geometry.dispose(); loLip.geometry.dispose();
    const cz = (x) => -Math.abs(x) * 0.12;
    upLip.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-w, cs, cz(w)), V3(-w * 0.5, 0.0012 - open * 0.001, cz(w * 0.5) + 0.0012), V3(0, 0.0022 - open * 0.001, 0.0024), V3(w * 0.5, 0.0012 - open * 0.001, cz(w * 0.5) + 0.0012), V3(w, cs, cz(w))]), 12, ou, 5);
    loLip.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-w, cs, cz(w)), V3(-w * 0.5, -0.0025 - open * 0.008, cz(w * 0.5) + 0.0015), V3(0, -0.0042 - open * 0.013, 0.0028), V3(w * 0.5, -0.0025 - open * 0.008, cz(w * 0.5) + 0.0015), V3(w, cs, cz(w))]), 12, ol, 5);
    mouthIn.visible = open > 0.08; mouthIn.scale.set(1.25 * (1 - smile * 0.1), 0.2 + open * 1.1, 0.3); mouthIn.position.y = -0.003 - open * 0.006;
  };
  setMouth(0.15, 0);
  // cheeks (blush)
  [-1, 1].forEach(sx => { const c = part(new THREE.CircleGeometry(F ? 0.028 : 0.022, 18), softMat('#ff7f9c', F ? 0.55 : 0.22), head, sx * 0.052, -0.026, surfZ(sx * 0.052, -0.026) + 0.0006); c.lookAt(sx * 0.07, -0.026, 0.3); });

  // ----------------------------------------------------------- hair (clumps merged per style)
  const H = {};
  const SK = { a: 0.082, b: 0.12, c: 0.101, cy: 0.006, cz: -0.006 };
  const scalp = (lam, psi, off = 0.004) => V3(Math.sin(lam) * Math.sin(psi) * (SK.a + off), SK.cy + Math.cos(psi) * (SK.b + off), SK.cz + Math.cos(lam) * Math.sin(psi) * (SK.c + off));
  const hairParts = (list) => {
    const gs = list.map(({ pts, r0, r1, flat, seg, rad }) => {
      const g = tube(pts, r0, r1, seg || 14, rad || 5);
      const n = g.attributes.position.count, col = new Float32Array(n * 3), k = 0.82 + rnd() * 0.3;
      for (let i = 0; i < n; i++) { col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g;
    });
    return mergeGeometries(gs, false);
  };
  const capGeo = (shift = 0, vol = 0.003) => {
    const rows = 22, seg = 44, pos = [], col = [], idx = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) {
      const lam = j / seg * TAU, cl = Math.cos(lam);
      const psiMax = 1.55 - 0.66 * Math.pow(Math.max(0, cl), 1.5) + 0.4 * Math.max(0, -cl) + shift;
      const psi = (i / rows) * psiMax;
      pos.push(Math.sin(lam) * Math.sin(psi) * (SK.a + vol), SK.cy + Math.cos(psi) * (SK.b + vol), SK.cz + Math.cos(lam) * Math.sin(psi) * (SK.c + vol)); col.push(0.8, 0.8, 0.8);
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  // a soft sheet behind the neck so loose hair reads thick and never shows the back through the strands
  const curtainGeo = (len, wide = 1.05) => {
    const cols = 26, rows = 3, pos = [], col = [], idx = [];
    for (let j = 0; j <= cols; j++) { const u = j / cols, lam = Math.PI + (u - 0.5) * 2 * wide, sx = Math.sin(lam), top = scalp(lam, 1.5, 0.012);
      const wob = Math.sin(j * 1.9) * 0.012, ly = -0.12 - len * (0.82 + 0.18 * Math.cos((u - 0.5) * 3.1) + 0.06 * Math.sin(j * 2.3));
      const rowsPts = [[top.x, top.y, top.z], [sx * 0.128 + wob, -0.14, -0.128], [sx * 0.132 + wob * 1.4, ly * 0.55 - 0.05, -0.136], [sx * 0.118 + wob * 2, ly, -0.128]];
      rowsPts.forEach((p) => { pos.push(p[0], p[1], p[2]); col.push(0.78, 0.78, 0.78); }); }
    const R = rows + 1;
    for (let j = 0; j < cols; j++) for (let i = 0; i < rows; i++) { const a = j * R + i, b = (j + 1) * R + i; idx.push(a, b, a + 1, b, b + 1, a + 1, a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const addHair = (key, build) => {
    const g = grp(head); build(g); g.visible = false; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); H[key] = g; return g;
  };
  const bangsClumps = (n, len = 0.085) => {
    // side-swept curtain fringe: sits on the forehead above the brows and sweeps to the temples (never hangs over the eyes)
    const out = []; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, u = (i / n); const lam = side * (0.1 + u * 0.95);
      const a = scalp(0.02 * side, 0.78 + u * 0.05, 0.002), b = scalp(lam * 0.6, 0.95 + u * 0.08, 0.006), c = scalp(lam * 1.0, 1.08 + u * 0.1, 0.011), e = scalp(lam * (1.35 + u * 0.35), 1.18 + u * 0.22, 0.011);
      out.push({ pts: [[a.x, a.y, a.z], [b.x, b.y, b.z], [c.x, c.y, c.z], [e.x, e.y - 0.004, e.z]], r0: 0.0062, r1: 0.0012 }); }
    return out;
  };
  const longClumps = (n, len, curl = 0.0, backOnly = false, th = 1) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), side = u < 0.5 ? -1 : 1; const lam = side * (1.0 + Math.abs(u - 0.5) * 2 * 1.95) * (0.97 + rnd() * 0.06); // azimuth around the head
      const psi0 = 0.55 + rnd() * 0.25; const r1 = scalp(lam, psi0, 0.003), r2 = scalp(lam, 1.15, 0.012), r3 = scalp(lam, 1.65, 0.016);
      const back = Math.abs(lam) > 1.05; const sideF = !back;
      const sw = Math.sin(i * 1.7) * curl;
      let p4, p5, p6;
      if (back) { p4 = [r3.x * 1.1 + sw * 0.4, -0.12, -0.118]; p5 = [r3.x * 1.15 + sw, -0.26, -0.128 - rnd() * 0.01]; p6 = [r3.x * 1.1 - sw * 0.6, -0.12 - len, -0.125]; }
      else { const sgn = Math.sign(lam), fr = true; p4 = [sgn * 0.108, -0.1, fr ? 0.03 : -0.04]; p5 = [sgn * (0.118 + rnd() * 0.01), -0.2, fr ? 0.108 : 0.0]; p6 = [sgn * (0.098 + sw * 0.3), -0.12 - len * (fr ? 0.85 : 0.95), fr ? 0.13 : 0.02]; }
      out.push({ pts: [[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x, r3.y, r3.z], p4, p5, p6], r0: 0.012 * th, r1: 0.003 * th, seg: 22 });
    }
    return out;
  };
  const buildHair = (key) => {
    if (H[key]) return;
    if (buildHairNew({ part, grp, sph, std, m, addHair, scalp, SK, rnd, capGeo, curtainGeo, bangsClumps, tube, H }, key)) return;
    const hm = (geo, g) => { const mesh = part(geo, m.hair, g); return mesh; };
    if (key === 'long') addHair('long', g => { hm(capGeo(0.0, 0.008), g); hm(hairParts([...longClumps(96, 0.34, 0.016, false, 1.5), ...bangsClumps(18, 0.09)]), g); hm(curtainGeo(0.33), g); });
    else if (key === 'pony') addHair('pony', g => {
      hm(capGeo(0.0, 0.007), g); hm(hairParts(bangsClumps(14, 0.085)), g);
      const tie = scalp(Math.PI, 0.8, 0.01); const list = [];
      for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, rr = 0.02; const s = scalp(Math.PI + (i - 13) * 0.11, 0.5 + (i % 3) * 0.2, 0.003);
        list.push({ pts: [[s.x, s.y, s.z], [tie.x * 0.5 + Math.cos(a) * 0.01, tie.y + 0.012, tie.z - 0.012], [Math.cos(a) * 0.022, tie.y - 0.03, tie.z - 0.07], [Math.cos(a) * 0.04 + Math.sin(i) * 0.01, tie.y - 0.2, tie.z - 0.115], [Math.cos(a) * 0.035, tie.y - 0.38, tie.z - 0.105]], r0: 0.016, r1: 0.004, seg: 18 }); }
      const tg = grp(g, 0, 0, 0); H.ponyTail = tg; hm(hairParts(list), tg);
      const sc = part(new THREE.TorusGeometry(0.026, 0.009, 8, 16), std('#ff7aa6', { roughness: 0.9 }), g, tie.x, tie.y + 0.002, tie.z - 0.014); sc.rotation.x = 1.0;
    });
    else if (key === 'buns') addHair('buns', g => {
      hm(capGeo(0.0), g); hm(hairParts([...bangsClumps(14, 0.08), ...longClumps(8, 0.01, 0).filter((_, i) => i % 2 === 0).map(c => ({ ...c, pts: c.pts.slice(0, 4) }))]), g);
      [-1, 1].forEach(sx => { const b = sph(0.04, m.hair, g, sx * 0.085, 0.125, -0.035, 1, 0.9, 1, true); b.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.geometry.attributes.position.count * 3).fill(0.9), 3));
        for (let k = 0; k < 3; k++) { const r = part(new THREE.TorusGeometry(0.035 - k * 0.006, 0.006, 5, 14), m.hair, g, sx * 0.085, 0.125 + (k - 1) * 0.004, -0.035); r.rotation.x = 1.3; r.rotation.z = sx * 0.4 + k; r.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(r.geometry.attributes.position.count * 3).fill(0.75), 3)); }
        part(new THREE.TorusGeometry(0.033, 0.005, 6, 14), std('#ff7aa6', { roughness: 0.9 }), g, sx * 0.083, 0.098, -0.034).rotation.x = 1.2; });
    });
    else if (key === 'braid') addHair('braid', g => {
      hm(capGeo(0.0), g);
      const list = [...bangsClumps(14, 0.085), ...longClumps(22, 0.2, 0.0).filter((c, i) => i % 3 !== 0).map(c => ({ ...c, pts: c.pts.slice(0, 3) }))];
      hm(hairParts(list), g);
      // braid over the right shoulder: chain of plaited lobes
      const bpts = [V3(0.075, -0.02, -0.07), V3(0.115, -0.13, -0.045), V3(0.125, -0.25, 0.05), V3(0.11, -0.4, 0.125), V3(0.1, -0.55, 0.135)];
      const bc = new THREE.CatmullRomCurve3(bpts); const nb = 13;
      for (let i = 0; i < nb; i++) { const t = i / (nb - 1), p = bc.getPointAt(t), tg = bc.getTangentAt(t); const lobe = sph(0.0215 - t * 0.008, m.hair, g, p.x, p.y, p.z, 1.15, 1.35, 1.0, true); lobe.lookAt(p.x + tg.x, p.y + tg.y, p.z + tg.z); lobe.rotateZ((i % 2 ? 1 : -1) * 0.7); lobe.rotateX(Math.PI / 2); lobe.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lobe.geometry.attributes.position.count * 3).fill(i % 2 ? 0.92 : 0.8), 3)); }
      const tail = bc.getPointAt(1); sph(0.012, std('#ff7aa6', { roughness: 0.9 }), g, tail.x, tail.y - 0.012, tail.z);
      const t2 = tube([[tail.x, tail.y - 0.01, tail.z], [tail.x + 0.002, tail.y - 0.045, tail.z + 0.004], [tail.x, tail.y - 0.075, tail.z + 0.004]], 0.011, 0.003); part(t2, m.hair, g).geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(t2.attributes.position.count * 3).fill(0.9), 3));
    });
    else if (key === 'bob') addHair('bob', g => {
      hm(capGeo(0.0), g);
      const list = []; for (let i = 0; i < 30; i++) { const u = i / 29, lam = Math.sign(u - 0.5 || 1) * (0.95 + Math.abs(u - 0.5) * 2 * 1.6) * (0.97 + rnd() * 0.05), r1 = scalp(lam, 0.6 + rnd() * 0.2, 0.003), r2 = scalp(lam, 1.2, 0.02), r3 = scalp(lam, 1.75, 0.03);
        const sx = Math.sin(lam), cz = Math.cos(lam); list.push({ pts: [[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x * 1.05, r3.y - 0.02, r3.z * 1.0], [sx * 0.098, -0.12, cz * 0.075 - 0.005], [sx * 0.087, -0.165, cz * 0.07 - 0.005]], r0: 0.013, r1: 0.004, seg: 16 }); }
      hm(hairParts([...list, ...bangsClumps(15, 0.07)]), g);
    });
    else if (key === 'short') addHair('short', g => {
      hm(capGeo(-0.3), g);
      const list = []; for (let i = 0; i < 18; i++) { const lam = (i / 17 - 0.5) * 2 * 1.5, a = scalp(lam, 0.35, 0.004), b = scalp(lam, 0.75, 0.014); const c = V3(a.x * 0.6, a.y + 0.028, a.z * 0.4 + 0.045 + 0.02 * Math.cos(lam));
        list.push({ pts: [[a.x, a.y, a.z], [c.x, c.y + 0.018, c.z], [b.x * 0.9, b.y + 0.004, b.z + 0.03 + Math.abs(lam) * 0.01], [b.x * 0.95, b.y - 0.035, b.z + 0.052]], r0: 0.012, r1: 0.003, seg: 10 }); }
      hm(hairParts(list), g);
    });
  };

  // ----------------------------------------------------------- arms + hands
  const armR = F ? 1 : 1.2;
  const mkHand = (side) => { // side: +1 = character's left (x+), -1 = right
    const h = grp(null); const fingers = [];
    const palm = part(new THREE.BoxGeometry(0.026 * armR, 0.088, 0.072 * (F ? 1 : 1.1)), m.skin, h, 0, -0.052, 0.0); palm.geometry = new THREE.BoxGeometry(1, 1, 1);
    const pw = 0.072 * (F ? 1 : 1.1); palm.scale.set(0.028 * armR, 0.088, pw); palm.castShadow = false;
    const rb = part(new THREE.CapsuleGeometry(0.0145 * armR, 0.07, 3, 8), m.skin, h, 0, -0.045, 0); rb.rotation.x = Math.PI / 2; rb.scale.set(0.9, 1, 0.7); rb.rotation.z = 0; rb.scale.set(0.9, 1, 0.9); rb.visible = false;
    const defs = [[0.0285, 1.0], [0.0095, 1.1], [-0.0095, 1.0], [-0.0275, 0.82]];
    defs.forEach(([z, len], i) => {
      const fz = z * (F ? 1 : 1.1); const f1 = grp(h, 0, -0.092, fz); const l1 = 0.034 * len, l2 = 0.027 * len, l3 = 0.021 * len;
      const r = (F ? 0.0082 : 0.0098);
      part(new THREE.CapsuleGeometry(r, l1, 3, 6), m.skin, f1, 0, -l1 / 2, 0); const f2 = grp(f1, 0, -l1 - 0.002, 0);
      sph(r * 0.95, m.skin, f2, 0, 0.002, 0);
      part(new THREE.CapsuleGeometry(r * 0.92, l2, 3, 6), m.skin, f2, 0, -l2 / 2, 0); const f3 = grp(f2, 0, -l2 - 0.002, 0);
      sph(r * 0.85, m.skin, f3, 0, 0.002, 0);
      part(new THREE.CapsuleGeometry(r * 0.82, l3, 3, 6), m.skin, f3, 0, -l3 / 2, 0);
      const nail = sph(r * 0.7, m.nail, f3, -side * r * 0.35 * 0, -l3 + 0.004, r * 0.1, 0.6, 0.9, 0.9); nail.position.x = -side * 0; nail.visible = F;
      fingers.push({ f1, f2, f3, i });
    });
    // thumb
    const t1 = grp(h, -side * 0.0, -0.036, pw / 2 + 0.002); t1.rotation.set(0.0, 0, 0);
    const tr = F ? 0.0095 : 0.0112;
    part(new THREE.CapsuleGeometry(tr, 0.03, 3, 6), m.skin, t1, 0, -0.016, 0); const t2 = grp(t1, 0, -0.034, 0); sph(tr * 0.95, m.skin, t2, 0, 0.002, 0); part(new THREE.CapsuleGeometry(tr * 0.88, 0.026, 3, 6), m.skin, t2, 0, -0.014, 0);
    const anchor = grp(h, -side * 0.012, -0.075, 0.0);
    return { h, fingers, thumb: { t1, t2 }, anchor, side };
  };
  const mkArm = (sx) => {
    const sh = grp(torso, sx * SHX, SHY, 0);
    sph(0.04 * armR, m.skin, sh, 0, -0.004, 0, 1, 1, 1, true);
    part(limbGeo(0.285, 0.043 * armR, 0.033 * armR, 1.0, 0.3), m.skin, sh, 0, 0, 0, true);
    const el = grp(sh, 0, -0.285, 0);
    sph(0.033 * armR, m.skin, el, 0, 0, 0);
    part(latheOf([[0.019 * armR, -0.255], [0.021 * armR, -0.22], [0.029 * armR, -0.1], [0.033 * armR, 0]], 14, 5), m.skin, el, 0, 0, 0, true);
    const wr = grp(el, 0, -0.255, 0);
    const hand = mkHand(sx); wr.add(hand.h); hand.h.rotation.y = 0;
    return { sh, el, wr, hand };
  };
  const AL = mkArm(1), AR = mkArm(-1);

  // ----------------------------------------------------------- clothes
  const worn = []; let skirtMesh = null, skirtBase = null, skirtInfo = null;
  const W = (mesh, parent) => { parent.add(mesh); worn.push(mesh); mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };
  const clearWorn = () => { worn.forEach(w => { w.parent && w.parent.remove(w); w.geometry && w.geometry.dispose(); }); worn.length = 0; skirtMesh = null; };
  const rim = (parent, y, r, mat, tube = 0.0045) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 32), mat); t.rotation.x = Math.PI / 2; t.position.y = y; parent.add(t); t.receiveShadow = true; t.castShadow = false; return t; };
  const buildSkirt = (len, flare) => {
    const rings = 12, seg = 30, y0 = 0.17;
    const rW = TR.r(0.17) * 1.05 + 0.004, rH = TR.r(-0.02) * 1.06 + 0.006, rHem = rH + len * 0.34 * flare;
    const pos = new Float32Array((rings + 1) * (seg + 1) * 3), idx = [];
    const base = new Float32Array(pos.length), info = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, y = y0 - t * len; const tt = clamp((0.17 - y) / 0.19, 0, 1);
      const r = (y > -0.02 ? lerp(rW, rH, tt) : rH + (rHem - rH) * Math.pow(clamp((-0.02 - y) / Math.max(0.05, len - 0.19), 0, 1), 0.85));
      const dz = lerp(DEPTH, 1.0, Math.pow(t, 0.7));
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU, wav = 1 + 0.035 * Math.sin(a * 9 + 0.7) * t * flare;
        const k = (i * (seg + 1) + j) * 3; base[k] = Math.sin(a) * r * wav; base[k + 1] = y; base[k + 2] = Math.cos(a) * r * wav * dz; info.push({ a, t, s: t * len });
      }
    }
    pos.set(base);
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    skirtBase = base; skirtInfo = { info, rings, seg, len, rW }; return g;
  };
  const drapeSkirt = (sit) => {
    if (!skirtMesh) return; const p = skirtMesh.geometry.attributes.position, { info, len, rW } = skirtInfo;
    for (let k = 0; k < info.length; k++) {
      const { a, s } = info[k]; const bx = skirtBase[k * 3], by = skirtBase[k * 3 + 1], bz = skirtBase[k * 3 + 2];
      const f = Math.max(0, Math.cos(a)); const w = sit * Math.pow(f, 0.6) * clamp(s / 0.06, 0, 1);
      if (w < 0.001) { p.setXYZ(k, bx, by, bz); continue; }
      let ty, tz;
      if (s <= 0.07) { ty = 0.17 - s; tz = Math.abs(bz); }
      else if (s <= 0.07 + 0.43) { ty = 0.105; tz = rW + (s - 0.07); }
      else { ty = 0.105 - (s - 0.5); tz = rW + 0.44; }
      const lateral = bx * (1 + 0.1 * (s / len));
      p.setXYZ(k, lerp(bx, lateral, w), lerp(by, ty, w), lerp(bz, bz < 0 ? bz : tz, w));
    }
    p.needsUpdate = true; skirtMesh.geometry.computeVertexNormals();
  };
  let hood = null, dupatta = null, bow = null, flowerClip = null;
  const wear = (o) => {
    clearWorn();
    m.top.color.set(o.top); m.shoe.color.set(o.shoes);
    const bottomC = o.skirt ? o.skirt.c : (o.legs ? o.legs.up : o.top);
    m.bottom.color.set(o.legs ? o.legs.up : bottomC); m.skirt.color.set(o.skirt ? o.skirt.c : '#fff'); m.extra.color.set('#ffd3df');
    const y0 = o.hem === 'crop' ? 0.255 : o.hem === 'hip' ? -0.06 : 0.15;
    const strap = o.neck === 'strap'; const y1 = strap ? 0.452 : 0.556;
    // pelvis layer (pants colour / skirt colour)
    if (o.legs || o.skirt || o.hem !== 'dress') { const bm = o.legs ? m.bottom : (o.skirt ? m.skirt : m.top); const pTop = o.skirt ? 0.2 : (o.hem === 'crop' ? 0.185 : Math.max(y0 + 0.03, 0.16)); const pel = W(new THREE.Mesh(shellGeo(TR, -0.168, pTop, 1.045, 0.004, 14), bm), torso); pel.scale.z = DEPTH; }
    // top
    const top = W(new THREE.Mesh(shellGeo(TR, y0, y1, 1.055, 0.006), m.top), torso); top.scale.z = DEPTH; rim(top, y0, TR.r(y0) * 1.055 + 0.006, m.top); rim(top, y1, TR.r(y1) * 1.055 + 0.006, m.top, strap ? 0.006 : 0.007);
    if (F) { [-1, 1].forEach(sx => { const b = W(new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), m.top), torso); b.position.set(sx * 0.062, 0.378, 0.07); b.scale.set(1, 0.9, 0.85); b.visible = !strap || true; }); }
    if (strap) [-1, 1].forEach(sx => { const s = W(new THREE.Mesh(tube([[sx * 0.072, 0.45, 0.07], [sx * 0.093, 0.51, 0.045], [sx * 0.105, 0.54, 0.0], [sx * 0.098, 0.52, -0.055], [sx * 0.075, 0.45, -0.07]], 0.0075, 0.0075, 16, 5), m.top), torso); });
    // sleeves
    const sl = o.sleeve;
    [AL, AR].forEach(A => {
      if (sl === 'none') return;
      const cap = W(new THREE.Mesh(new THREE.SphereGeometry(0.046 * armR, 14, 10), m.top), A.sh); cap.position.y = -0.004;
      const lenU = sl === 'short' ? 0.13 : 0.285;
      const ug = latheOf([[(sl === 'short' ? 0.044 : 0.0345) * armR * 1.13, -lenU], [(0.0425 - (0.0425 - 0.034) * (lenU / 0.285)) * armR * 1.14, -lenU * 0.8], [0.0445 * armR * 1.13, 0]], 14, 4);
      W(new THREE.Mesh(ug, m.top), A.sh);
      if (sl === 'long') { const fg = latheOf([[0.0235 * armR * 1.15, -0.25], [0.027 * armR * 1.12, -0.18], [0.0345 * armR * 1.12, 0]], 14, 4); W(new THREE.Mesh(fg, m.top), A.el); rim(A.el, -0.25, 0.0235 * armR * 1.15, m.top, 0.003).castShadow = false; }
    });
    // legs
    if (o.legs) {
      const k = o.legs.fit === 'tight' ? 1.04 : 1.1; const lr = legR;
      [L, R].forEach(Lg => { W(new THREE.Mesh(limbGeo(0.43, 0.082 * lr * k + 0.002, 0.052 * lr * k + 0.002, 1.04, 0.35), m.bottom), Lg.hip); W(new THREE.Mesh(new THREE.SphereGeometry(0.052 * lr * k + 0.002, 12, 8), m.bottom), Lg.knee);
        W(new THREE.Mesh(latheOf([[0.027 * lr * k, -0.375], [0.04 * lr * k, -0.29], [0.056 * lr * k, -0.19], [0.05 * lr * k, -0.08], [0.052 * lr * k, 0]], 16, 5), m.bottom), Lg.knee); });
    }
    // skirt
    if (o.skirt) { skirtMesh = W(new THREE.Mesh(buildSkirt(o.skirt.len, o.skirt.flare), m.skirt), hips); skirtMesh.position.y = 0; skirtMesh.castShadow = true; drapeSkirt(P.sit || 0); }
    // shoes
    const sandal = /kurti|floral/i.test(o.name || '');
    let style = (P.shoeStyle && P.shoeStyle !== 'auto' && (F || P.shoeStyle !== 'heels' && P.shoeStyle !== 'platform')) ? P.shoeStyle : (sandal ? 'sandal' : 'sneaker');
    if (F && /gym/i.test(o.name || '') && !['sneaker', 'platform'].includes(style)) style = 'sneaker';
    if (F && /pyjamas/i.test(o.name || '') && ['heels', 'boots'].includes(style)) style = 'flats';
    if (P.shoeColor) m.shoe.color.set(P.shoeColor);
    const LIFT = { sneaker: 0, flats: 0, sandal: 0, heels: 0.04, boots: 0.012, platform: 0.03 };
    P.lift = LIFT[style] || 0; P.shoeNow = style;
    [L, R].forEach(Lg => {
      const f = Lg.foot, sw = F ? 1 : 1.12, sl = F ? 0.96 : 1.04;
      const add = (geo, mat, x, y, z, par = f) => { const me = W(new THREE.Mesh(geo, mat), par); me.position.set(x, y, z); return me; };
      if (style === 'sneaker' || style === 'platform' || style === 'boots') {
        const lf = LIFT[style], th = 0.022 + lf;
        add(new RoundedBoxLike(0.092 * sw, th, 0.255 * sl), style === 'boots' ? m.shoe : m.sole, 0, -0.075 - lf + th / 2, 0.055);
        add(new RoundedBoxLike(0.084 * sw, 0.052, 0.225 * sl, 0.022), m.shoe, 0, -0.075 - lf + th + 0.026 - 0.008, 0.045);
        if (style === 'boots') {
          add(latheOf([[0.046, -0.05], [0.0475, 0.0], [0.049, 0.06], [0.052, 0.13]], 18, 4), m.shoe, 0, 0, 0.0);
          const cuff = add(new THREE.TorusGeometry(0.0525, 0.0045, 6, 20), m.shoe, 0, 0.13, 0); cuff.rotation.x = Math.PI / 2;
          add(new THREE.BoxGeometry(0.01, 0.012, 0.006), m.gold, 0, 0.06, 0.054);
        }
      } else if (style === 'flats') {
        add(new RoundedBoxLike(0.074, 0.012, 0.235, 0.005), m.shoe, 0, -0.069, 0.05);
        add(new RoundedBoxLike(0.068, 0.03, 0.09, 0.014), m.shoe, 0, -0.052, 0.12);
        add(new RoundedBoxLike(0.066, 0.045, 0.15, 0.02), m.skin, 0, -0.034, 0.012);
        add(new RoundedBoxLike(0.07, 0.034, 0.04, 0.012), m.shoe, 0, -0.045, -0.052);
        const bw = add(new THREE.SphereGeometry(0.009, 8, 6), m.gold, 0, -0.036, 0.098); bw.scale.set(1.6, 0.8, 0.8);
      } else if (style === 'heels') {
        const lf = LIFT.heels, sin = (0.043 + lf) / 0.2, al = Math.asin(sin);
        const sg = W(new THREE.Group(), f); sg.position.set(0, -0.026, -0.05); sg.rotation.x = al;
        add(new RoundedBoxLike(0.07, 0.008, 0.214, 0.003), m.shoe, 0, 0, 0.094, sg);
        const toe = add(new THREE.SphereGeometry(0.034, 14, 10), m.shoe, 0, 0.004, 0.165, sg); toe.scale.set(1, 0.5, 1.5);
        add(new RoundedBoxLike(0.062, 0.03, 0.05, 0.014), m.shoe, 0, 0.014, 0.008, sg);
        add(new RoundedBoxLike(0.056, 0.026, 0.1, 0.013), m.skin, 0, 0.016, 0.075, sg);
        const hh = -0.032 + 0.075 + lf; const sp = add(new THREE.CylinderGeometry(0.0048, 0.0032, hh, 8), m.gold, 0, -0.032 - hh / 2, -0.044);
        const tp = add(new THREE.CylinderGeometry(0.0036, 0.0036, 0.004, 8), m.sole, 0, -0.075 - lf + 0.002, -0.044);
        const as = add(new THREE.TorusGeometry(0.031, 0.0035, 6, 18), m.shoe, 0, -0.012, 0.002); as.rotation.x = Math.PI / 2;
        add(new THREE.SphereGeometry(0.006, 8, 6), m.gold, 0, -0.012, 0.034);
      } else { // sandal (open, flat)
        add(new RoundedBoxLike(0.092 * sw, 0.022, 0.255 * sl), m.sole, 0, -0.064, 0.055);
        const up = add(new RoundedBoxLike(0.084 * sw, 0.052, 0.225 * sl, 0.022), m.shoe, 0, -0.045, 0.045); up.scale.y = 0.3;
        add(new RoundedBoxLike(0.07, 0.04, 0.2, 0.02), m.skin, 0, -0.03, 0.04);
        const strap = add(new THREE.TorusGeometry(0.036, 0.006, 6, 12, Math.PI), m.shoe, 0, -0.026, 0.05); strap.rotation.set(0, Math.PI / 2, 0);
      }
    });
    // extras
    bow && (bow.visible = o.extra === 'bow'); flowerClip && (flowerClip.visible = o.extra === 'flower'); dupatta && (dupatta.visible = o.extra === 'dupatta');
    if (o.extra === 'hood') { const h = W(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.045, 10, 24, Math.PI * 1.55), m.top), torso); h.position.set(0, 0.595, -0.045); h.rotation.set(Math.PI / 2 - 0.55, 0, -Math.PI * 0.275 + Math.PI / 2 * 0); h.rotation.set(1.0, 0, 0); h.scale.set(1, 1, 0.8); }
    if (o.extra === 'dupatta') { const d = W(new THREE.Mesh(ribbon([[0.17, 0.52, 0.0], [0.09, 0.45, 0.12], [-0.02, 0.28, 0.135], [-0.1, 0.12, 0.12], [-0.17, -0.1, 0.07], [-0.17, -0.35, 0.03]], 0.12, 24), m.extra), torso); }
    if (F && (o.extra === 'bow' || o.extra === 'flower' || o.name === 'Cosy pyjamas' || true)) {}
    P.outfitObj = o; P.onWear && P.onWear(o);
  };
  // small helper because three has RoundedBoxGeometry in examples; use a stretched sphere-box for light weight
  function RoundedBoxLike(w, h, d, r = 0.01) { const g = new THREE.BoxGeometry(w, h, d, 4, 2, 6); const p = g.attributes.position; const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cx = clamp(x, -hx, hx), cy = clamp(y, -hy, hy), cz = clamp(z, -hz, hz); const dx = x - cx, dy = y - cy, dz = z - cz; const l = Math.hypot(dx, dy, dz) || 1; p.setXYZ(i, cx + dx / l * r, cy + dy / l * r, cz + dz / l * r); }
    g.computeVertexNormals(); return g; }
  // head accessories (always built, toggled by outfit)
  bow = grp(head, 0.07, 0.115, 0.0); [-1, 1].forEach(sx => { const w = sph(0.026, std('#ff7aa6', { roughness: 0.7 }), bow, sx * 0.026, 0, 0, 1.1, 0.8, 0.5, true); w.rotation.z = sx * 0.2; }); sph(0.013, std('#ff5c8a', { roughness: 0.7 }), bow, 0, 0, 0.004); bow.visible = false; bow.rotation.set(0.1, 0.5, -0.2);
  flowerClip = grp(head, -0.07, 0.1, 0.03); [0, 1, 2, 3, 4].forEach(i => sph(0.016, std('#ffffff', { roughness: 0.8 }), flowerClip, Math.cos(i * 1.256) * 0.02, Math.sin(i * 1.256) * 0.02, 0, 1, 1, 0.5)); sph(0.011, std('#ffb13d', { roughness: 0.6 }), flowerClip, 0, 0, 0.007); flowerClip.visible = false; flowerClip.rotation.y = -0.6;

  // ----------------------------------------------------------- API
  root.scale.setScalar(scale);
  const P = {
    root, body, m, H, hand: AR.hand.anchor, handL: AL.hand.anchor, head, hips, torso, phase: Math.random() * 6, lastY: 0,
    sit: 0, lean: 0, arm: 0, armMode: 'none', speed: 0, look: 0, scale, lie: 0, smile: 0.2, talk: 0, eyesClosed: 0,
    ov: null, ovW: 0, fingers: [0.28, 0.28], lookTarget: null, outfit: 0, hairStyle: 0, F, shoeStyle: 'auto', shoeColor: '', lift: 0,
  };
  P.eyes = eyes; P.setMouth = setMouth;
  P.applyOutfit = (i) => { const o = OUTFITS[i % OUTFITS.length]; P.outfit = i % OUTFITS.length; wear(o); };
  P.wear = (o) => wear(o);
  P.setHair = (style, color) => {
    if (color) { m.hair.color.set(color); m.brow.color.set(color).multiplyScalar(0.8); }
    const KS = F ? HAIR_KEYS : HAIR_KEYS_M, key = KS[((style % KS.length) + KS.length) % KS.length];
    buildHair(key); for (const k in H) if (H[k] && H[k].isGroup && k !== 'ponyTail') H[k].visible = (k === key); P.hairStyle = ((style % KS.length) + KS.length) % KS.length;
  };
  P.setMale = (o) => wear({ top: o.top, neck: 'crew', hem: 'hip', sleeve: o.sleeve || 'short', legs: { up: o.pants, lo: o.pants, fit: o.fit || 'loose' }, shoes: o.shoes, name: 'male', extra: o.extra });
  m.brow.color.set(hair).multiplyScalar(0.8);
  if (F) { dupatta = null; }
  P.setHair(hairStyle); if (F) P.applyOutfit(outfit ?? 0);

  // ---------- pose solver
  const setRot = (o, a) => { o.rotation.set(a[0], a[1], a[2]); };
  const blend = (a, b, w) => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
  const curlHand = (hnd, c, spread = 0) => {
    const s = hnd.side;
    hnd.fingers.forEach(({ f1, f2, f3, i }) => { f1.rotation.z = -s * (c * 1.25 + i * 0.05 * c); f2.rotation.z = -s * c * 1.45; f3.rotation.z = -s * c * 1.0; f1.rotation.x = (i - 1.5) * spread; });
    hnd.thumb.t1.rotation.z = -s * (0.15 + c * 0.35); hnd.thumb.t1.rotation.x = 0.7 - c * 0.2; hnd.thumb.t2.rotation.z = -s * c * 0.7;
  };
  let blinkT = 2 + Math.random() * 3, blinkK = 0, curBlink = 0;
  P.update = (dt, t) => {
    const sp = P.speed, k = clamp(sp / 2.2, 0, 1.4) * (1 - P.sit);
    P.phase += dt * (3.0 + sp * 1.6) * (sp > 0.05 ? 1 : 0);
    const s = Math.sin(P.phase), c = Math.cos(P.phase);
    const swing = 0.58 * Math.min(1, k + (sp > 0.05 ? 0.12 : 0)), sk = P.sit;
    const q = {
      lHip: [(-s * swing) * (1 - sk) - 1.52 * sk, 0, 0.03 * sk], rHip: [(s * swing) * (1 - sk) - 1.52 * sk, 0, -0.03 * sk],
      lKnee: [Math.max(0, c) * 0.95 * k * (1 - sk) + 1.5 * sk, 0, 0], rKnee: [Math.max(0, -c) * 0.95 * k * (1 - sk) + 1.5 * sk, 0, 0],
      lSh: [s * 0.6 * k * (1 - sk) - 0.3 * sk, 0, -0.07], rSh: [-s * 0.6 * k * (1 - sk) - 0.3 * sk, 0, 0.07], lEl: [-0.12 - 0.5 * sk - 0.35 * k, 0, 0], rEl: [-0.12 - 0.5 * sk - 0.35 * k, 0, 0],
      torso: [P.lean + Math.sin(t * 1.6 + P.phase0) * 0.012, -s * 0.1 * k, 0], hips: [0, s * 0.07 * k, 0], head: [0, 0, 0],
    };
    // idle breathing + slight sway
    q.torso[0] += Math.sin(t * 1.5 + P.phase0) * 0.01; q.torso[2] += Math.sin(t * 0.7 + P.phase0) * 0.008 * (1 - k);
    const am = P.armMode, a = P.arm;
    const fing = [0.28 + 0.1 * Math.sin(t * 0.8 + P.phase0), 0.28 + 0.1 * Math.sin(t * 0.8 + 1 + P.phase0)];
    if (am === 'drink') { q.rSh = blend(q.rSh, [-2.35, 0, 0.2], a); q.rEl = blend(q.rEl, [-1.9, 0, 0], a); fing[1] = lerp(fing[1], 0.75, a); }
    else if (am === 'cook') { q.rSh = blend(q.rSh, [-1.0 + Math.sin(t * 6) * 0.15, 0, 0.1], a); q.lSh = blend(q.lSh, [-0.9, 0, -0.1], a); q.rEl = blend(q.rEl, [-0.6, 0, 0], a); q.lEl = blend(q.lEl, [-0.6, 0, 0], a); fing[1] = lerp(fing[1], 0.7, a); fing[0] = lerp(fing[0], 0.5, a); }
    else if (am === 'pet') { q.rSh = blend(q.rSh, [-0.9 + Math.sin(t * 9) * 0.2, 0, 0.1], a); q.rEl = blend(q.rEl, [-0.3, 0, 0], a); fing[1] = lerp(fing[1], 0.1, a); }
    else if (am === 'wave') { q.rSh = blend(q.rSh, [-2.7, 0, 0.3], a); q.rEl = blend(q.rEl, [-0.5 + Math.sin(t * 9) * 0.5, 0, 0], a); fing[1] = lerp(fing[1], 0.05, a); }
    else if (am === 'type') { q.rSh = blend(q.rSh, [-1.0, 0, 0.05], a); q.lSh = blend(q.lSh, [-1.0, 0, -0.05], a); q.rEl = blend(q.rEl, [-1.0 + Math.sin(t * 12) * 0.1, 0, 0], a); q.lEl = blend(q.lEl, [-1.0 + Math.sin(t * 12 + 2) * 0.1, 0, 0], a); fing[0] = lerp(fing[0], 0.55, a); fing[1] = lerp(fing[1], 0.55, a); }
    else if (am === 'hug') { q.rSh = blend(q.rSh, [-1.3, 0.5, 0.2], a); q.lSh = blend(q.lSh, [-1.3, -0.5, -0.2], a); q.rEl = blend(q.rEl, [-0.6, 0, 0], a); q.lEl = blend(q.lEl, [-0.6, 0, 0], a); }
    else if (am === 'flowers') { q.rSh = blend(q.rSh, [-1.0, -0.2, 0.15], a); q.rEl = blend(q.rEl, [-1.0, 0, 0], a); fing[1] = lerp(fing[1], 0.8, a); }
    else if (am === 'give') { q.rSh = blend(q.rSh, [-1.35, 0.1, 0.1], a); q.rEl = blend(q.rEl, [-0.5, 0, 0], a); q.lSh = blend(q.lSh, [-1.25, 0, -0.1], a); q.lEl = blend(q.lEl, [-0.6, 0, 0], a); fing[0] = lerp(fing[0], 0.8, a); fing[1] = lerp(fing[1], 0.8, a); }
    else if (am === 'pad') { q.rSh = blend(q.rSh, [-0.95, 0.15, 0.05], a); q.lSh = blend(q.lSh, [-0.95, -0.15, -0.05], a); q.rEl = blend(q.rEl, [-1.0, 0, 0], a); q.lEl = blend(q.lEl, [-1.0, 0, 0], a); fing[0] = lerp(fing[0], 0.8, a); fing[1] = lerp(fing[1], 0.8, a); } // holding a game controller
    let fingers = fing;
    if (P.ov && P.ovW > 0.001) {
      const w = P.ovW, o = P.ov;
      for (const key of ['lHip', 'rHip', 'lKnee', 'rKnee', 'lSh', 'rSh', 'lEl', 'rEl', 'torso', 'hips', 'head']) if (o[key]) q[key] = blend(q[key], o[key], w);
      if (o.fingers) fingers = [lerp(fing[0], o.fingers[0], w), lerp(fing[1], o.fingers[1], w)];
    }
    setRot(L.hip, q.lHip); setRot(R.hip, q.rHip); setRot(L.knee, q.lKnee); setRot(R.knee, q.rKnee);
    // ankles: keep feet roughly flat
    L.ank.rotation.x = clamp(-(q.lHip[0] + q.lKnee[0]) * 0.85, -0.9, 0.6) + Math.max(0, -s) * 0.3 * k; R.ank.rotation.x = clamp(-(q.rHip[0] + q.rKnee[0]) * 0.85, -0.9, 0.6) + Math.max(0, s) * 0.3 * k;
    setRot(AL.sh, q.lSh); setRot(AR.sh, q.rSh); setRot(AL.el, q.lEl); setRot(AR.el, q.rEl);
    AL.wr.rotation.set(-0.05, 0, 0); AR.wr.rotation.set(-0.05, 0, 0);
    curlHand(AL.hand, fingers[0]); curlHand(AR.hand, fingers[1]);
    setRot(torso, q.torso); setRot(hips, q.hips);
    hips.position.y = HIP + (sp > 0.05 ? Math.abs(s) * 0.022 * k : 0) + (P.ov && P.ov.hipsY ? P.ov.hipsY * P.ovW : 0);
    // lying down (pivot at hips)
    if (P.lie > 0.001) { const th = -Math.PI / 2 * P.lie; body.rotation.set(th, (P.roll || 0) * P.lie, 0); body.position.set(0, 0.1 + (P.rollLift || 0) * Math.abs(P.roll || 0) - HIP * Math.cos(th), -HIP * Math.sin(th)); } else { body.rotation.set(0, 0, 0); body.position.set(0, (P.lift || 0) * (1 - clamp(P.sit, 0, 1)), 0); }
    // arm IK targets (world space) set by couple scenes
    if (P.ik) { root.updateWorldMatrix(true, true); const sx = (A, k, sgn) => { const o = P.ik[k]; if (o && o.w > 0.002) solveArm(A, o.t, o.pole || [sgn * 0.5, -1, -0.15], o.w); }; sx(AL, 'l', 1); sx(AR, 'r', -1); }
    // head: gaze + manual look
    let yaw = P.look, pit = 0; let eyeYaw = 0, eyePit = 0;
    if (P.lookTarget) { head.getWorldPosition(_hv); const lt = P.lookTarget; const wy = Math.atan2(lt.x - _hv.x, lt.z - _hv.z); const rootH = P.hRef !== undefined ? P.hRef : root.rotation.y; const d = angDiff(rootH + (torso.rotation.y || 0), wy); const dist = Math.hypot(lt.x - _hv.x, lt.z - _hv.z) || 1; pit = clamp(-Math.atan2((lt.y ?? _hv.y) - _hv.y, dist) * 0.7, -0.4, 0.5); yaw = clamp(d * 0.7, -0.9, 0.9); eyeYaw = clamp(d * 0.3, -0.35, 0.35); eyePit = clamp(pit * 0.4, -0.2, 0.2); }
    const hr = q.head; head.rotation.set(hr[0] + pit + (P.ov && P.ov.headPit ? P.ov.headPit : 0), hr[1] + yaw, hr[2]);
    eyes.forEach(e => { e.irisG.rotation.set(-eyePit, eyeYaw, 0); });
    // blink + expressions
    blinkT -= dt; if (blinkT <= 0) { blinkK = 0.16; blinkT = 2.5 + Math.random() * 4; }
    if (blinkK > 0) blinkK -= dt; const bl = blinkK > 0 ? Math.sin(clamp(blinkK / 0.16, 0, 1) * Math.PI) : 0;
    const closeT = Math.max(bl, P.eyesClosed); curBlink = damp(curBlink, closeT, 28, dt);
    eyes.forEach(e => { e.lid.rotation.x = lerp(-0.5, Math.PI / 2, curBlink); e.closed.visible = curBlink > 0.85; });
    const sm = clamp(P.smile + (P.talk > 0 ? 0.1 : 0), 0, 1); const op = P.talk > 0 ? 0.25 + 0.25 * Math.abs(Math.sin(t * 11)) : (am === 'drink' ? 0.1 * a : 0) + (P.openMouth || 0);
    setMouth(Math.round(sm * 12) / 12, Math.round(op * 12) / 12);
    brows.forEach((b, i) => { b.position.y = 0.057 + (P.brow || 0) * 0.006 + Math.sin(t * 0.5) * 0.0004; });
    if (H.ponyTail) H.ponyTail.rotation.x = Math.sin(P.phase * 1.0) * 0.08 * k + Math.sin(t * 2) * 0.03 + 0.05;
    if (skirtMesh && (P.sit > 0.003 || P._lastSit > 0.003)) drapeSkirt(P.sit); P._lastSit = P.sit;
  };
  P.phase0 = Math.random() * 10;
  if (F) attachAcc(P, { std, sph, grp, tube, AL, AR, L, R, head, torso, TR, DEPTH, HW, scalp, SK, box: RoundedBoxLike });
  P.wornSkirt = () => !!skirtMesh;
  return P;
}
const _hv = new THREE.Vector3();
