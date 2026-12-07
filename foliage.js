import { THREE, G, M, ctex, clamp } from './util.js';

// ---------------------------------------------------------------------------
//  Leafy trees, grass blades, flower heads and falling petals (all instanced)
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2;
G.windU = { value: 0 };
let _s = 4242; const R = () => { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; };

function windPatch(mat, amp = 0.04, freq = 1.4, tip = false) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = G.windU;
    shader.vertexShader = 'uniform float uWind;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3].x, instanceMatrix[3].y, instanceMatrix[3].z);
      #else
        vec3 ip = vec3(0.0);
      #endif
      float ph = ip.x * 0.9 + ip.z * 1.3 + ip.y * 0.4;
      float k = ${tip ? 'position.y * position.y * 6.0' : '(1.0 + position.y)'};
      transformed.x += sin(uWind * ${freq.toFixed(2)} + ph) * ${amp.toFixed(3)} * k;
      transformed.z += cos(uWind * ${(freq * 0.8).toFixed(2)} + ph * 1.2) * ${(amp * 0.7).toFixed(3)} * k;`);
  };
}

// ---------- textures ----------
let TXC = {};
function leafTex() {
  return TXC.leaf || (TXC.leaf = ctex(64, 64, (g) => {
    g.translate(32, 32);
    const gr = g.createLinearGradient(0, -30, 0, 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfe3c6');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(24, -14, 20, 14, 0, 30); g.bezierCurveTo(-20, 14, -24, -14, 0, -30); g.fill();
    g.strokeStyle = 'rgba(90,130,80,0.7)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, -28); g.lineTo(0, 29); g.stroke();
    g.lineWidth = 0.8; for (let i = -3; i <= 3; i++) { const y = i * 7; g.beginPath(); g.moveTo(0, y); g.lineTo(11, y - 7); g.moveTo(0, y); g.lineTo(-11, y - 7); g.stroke(); }
  }));
}
function blossomTex() {
  return TXC.blossom || (TXC.blossom = ctex(64, 64, (g) => {
    g.translate(32, 32);
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); const gr = g.createRadialGradient(0, -13, 2, 0, -13, 14); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f2d4de'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -13, 8.5, 13, 0, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = '#e07a9a'; g.beginPath(); g.arc(0, 0, 4.2, 0, TAU); g.fill();
    g.fillStyle = '#ffe9a8'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i) * 2.6, Math.sin(i) * 2.6, 1.1, 0, TAU); g.fill(); }
  }));
}
function barkTex() {
  return TXC.bark || (TXC.bark = ctex(128, 256, (g, w, h) => {
    g.fillStyle = '#9b7352'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const x = Math.random() * w, y = Math.random() * h, l = 8 + Math.random() * 40; g.fillStyle = Math.random() < 0.5 ? 'rgba(60,38,22,0.35)' : 'rgba(190,150,110,0.25)'; g.fillRect(x, y, 1 + Math.random() * 2.5, l); }
  }, 2, 2));
}
function flowerTex() {
  return TXC.flower || (TXC.flower = ctex(64, 64, (g) => {
    g.translate(32, 32);
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6 + 0.2); const gr = g.createRadialGradient(0, -12, 2, 0, -12, 16); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e8e0f0'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -13, 7, 15, 0, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = '#ffe6a0'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); g.fillStyle = '#f0b84a'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
  }));
}

const planeGeo = (() => { const g = new THREE.PlaneGeometry(1, 1, 1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * 0.35 + (p.getY(i) === 0 ? 0.06 : 0)); g.computeVertexNormals(); return g; })();

const leafMat = (tex) => { const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, metalness: 0 }); windPatch(m, 0.035, 1.5); return m; };

// ---------- canopy: leaf cards filling sphere blobs ----------
const dm = new THREE.Object3D(), tmpC = new THREE.Color(), up = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3();
export function canopy(parent, blobs, o = {}) {
  const { kind = 'green', size = 0.38, density = 1, innerCol = null, shadow = true } = o;
  const blossom = kind === 'blossom';
  const cols = blossom ? ['#ffd6e6', '#ffc2da', '#ffe6ef', '#f7a8c8', '#ffffff'] : kind === 'light' ? ['#8fd77e', '#a8e48b', '#7acb6a', '#9bdc7e'] : ['#5aa84e', '#6cbd5c', '#4c9c48', '#7ac565', '#58b05a'];
  const mob = G.mobile ? 0.6 : 1;
  let n = 0; const per = blobs.map(b => { const c = Math.round(b[3] * b[3] * (4 * Math.PI / (size * size * 0.8)) * 1.35 * density * mob); n += c; return c; });
  const mat = leafMat(blossom ? blossomTex() : leafTex());
  const im = new THREE.InstancedMesh(planeGeo, mat, n); im.castShadow = false; im.receiveShadow = false; let k = 0;
  blobs.forEach((b, bi) => {
    // solid core so light doesn't pour through the gaps
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(b[3] * 0.78, 1), new THREE.MeshLambertMaterial({ color: innerCol || (blossom ? '#d98aa9' : '#2f6b34') })); core.position.set(b[0], b[1], b[2]); core.castShadow = shadow; core.receiveShadow = true; parent.add(core);
    for (let i = 0; i < per[bi]; i++) {
      // direction biased to the shell
      const a = R() * TAU, bz = R() * 2 - 1, rxy = Math.sqrt(1 - bz * bz), d = v.set(rxy * Math.cos(a), bz, rxy * Math.sin(a));
      const rr = b[3] * (0.62 + 0.42 * Math.pow(R(), 0.4));
      dm.position.set(b[0] + d.x * rr, b[1] + d.y * rr * 0.92, b[2] + d.z * rr);
      v.x += (R() - 0.5) * 0.9; v.y += (R() - 0.3) * 0.7; v.z += (R() - 0.5) * 0.9; v.normalize();
      dm.quaternion.setFromUnitVectors(up, v); dm.rotateZ(R() * TAU);
      const s = size * (0.75 + R() * 0.55); dm.scale.set(s, s * (blossom ? 1 : 1.25), s); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix);
      tmpC.set(cols[(R() * cols.length) | 0]); const lum = 0.82 + R() * 0.3 + (d.y > 0.3 ? 0.12 : d.y < -0.3 ? -0.12 : 0); tmpC.multiplyScalar(lum); im.setColorAt(k, tmpC); k++;
    }
  });
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; parent.add(im); return im;
}

// ---------- trunk made of tapered tubes ----------
function taper(pts, r0, r1, seg = 8, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = g.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg), r = r0 + (r1 - r0) * Math.pow(i / seg, 0.85);
    for (let j = 0; j <= rad; j++) { const id = i * (rad + 1) + j; pos.setXYZ(id, c.x + (pos.getX(id) - c.x) * r, c.y + (pos.getY(id) - c.y) * r, c.z + (pos.getZ(id) - c.z) * r); }
  }
  g.computeVertexNormals(); return g;
}
const barkMat = () => { const t = barkTex().clone(); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, color: '#c9ab8c' }); };
export function trunk(parent, o) {
  const { h, r0, r1, branches = [], bend = 0.15 } = o; const mat = barkMat();
  const main = new THREE.Mesh(taper([[0, 0, 0], [bend * 0.5, h * 0.35, 0.05 * h * 0.1], [-bend * 0.4, h * 0.7, -0.04 * h * 0.1], [bend * 0.2, h, 0]], r0, r1, 10, 9), mat); main.castShadow = true; main.receiveShadow = true; parent.add(main);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; const rt = new THREE.Mesh(taper([[Math.cos(a) * r0 * 2.1, 0.0, Math.sin(a) * r0 * 2.1], [Math.cos(a) * r0 * 1.4, h * 0.05, Math.sin(a) * r0 * 1.4], [Math.cos(a) * r0 * 0.8, h * 0.17, Math.sin(a) * r0 * 0.8]], r0 * 0.28, r0 * 0.5, 4, 6), mat); rt.castShadow = true; parent.add(rt); }
  branches.forEach(b => { const m = new THREE.Mesh(taper(b.pts, b.r0, b.r1, 6, 6), mat); m.castShadow = true; parent.add(m); });
}

// a whole small tree (used all over the garden)
export function makeTree(parent, x, z, s = 1, kind = 'green', o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * TAU; parent.add(g);
  const h = 2.5 * s;
  const br = []; for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(), hh = h * (0.62 + R() * 0.3); br.push({ pts: [[0, hh, 0], [Math.cos(a) * 0.5 * s, hh + 0.35 * s, Math.sin(a) * 0.5 * s], [Math.cos(a) * 1.1 * s, hh + 0.95 * s, Math.sin(a) * 1.1 * s]], r0: 0.09 * s, r1: 0.03 * s }); }
  trunk(g, { h, r0: 0.25 * s, r1: 0.13 * s, branches: br, bend: 0.2 * s });
  const blobs = [[0, 3.3, 0, 1.7], [-1.0, 2.8, 0.4, 1.2], [1.0, 2.9, -0.3, 1.25], [0.2, 4.2, 0.1, 1.2], [0.3, 2.8, 1.0, 1.1], [-0.5, 3.6, -0.9, 1.0]].map(([a, b, c, r]) => [a * s, b * s, c * s, r * s]);
  canopy(g, blobs, { kind, size: (o.size || 0.38) * (s > 1.35 ? 1.15 : 1), density: o.density || 1 });
  return g;
}

// ---------- shrubs / hedges: leaf cards around an ellipsoid ----------
let bushIM = null, bushN = 0; const BUSH_CAP = 14000;
export function initBushes(S) {
  bushIM = new THREE.InstancedMesh(planeGeo, leafMat(leafTex()), BUSH_CAP); bushIM.receiveShadow = false; bushIM.castShadow = false; bushIM.frustumCulled = false; S.add(bushIM);
}
export function bushLeaves(x, y, z, sx, sy, sz, color) {
  if (!bushIM) return; const mob = G.mobile ? 0.6 : 1, n = Math.round(55 * mob * Math.max(0.6, sx * sy));
  const base = new THREE.Color(color);
  for (let i = 0; i < n && bushN < BUSH_CAP; i++) {
    const a = R() * TAU, bz = R() * 2 - 1, rxy = Math.sqrt(1 - bz * bz), d = v.set(rxy * Math.cos(a), bz, rxy * Math.sin(a)); const rr = 0.78 + R() * 0.3;
    dm.position.set(x + d.x * sx * rr, y + d.y * sy * rr, z + d.z * sz * rr);
    v.x += (R() - 0.5) * 0.8; v.y += (R() - 0.2) * 0.6; v.z += (R() - 0.5) * 0.8; v.normalize(); dm.quaternion.setFromUnitVectors(up, v); dm.rotateZ(R() * TAU);
    const s = 0.2 + R() * 0.12; dm.scale.set(s, s * 1.25, s); dm.updateMatrix(); bushIM.setMatrixAt(bushN, dm.matrix);
    tmpC.copy(base).multiplyScalar(0.75 + R() * 0.45 + (d.y > 0.3 ? 0.1 : 0)); bushIM.setColorAt(bushN, tmpC); bushN++;
  }
}
export function finishBushes() { if (!bushIM) return; bushIM.count = bushN; bushIM.instanceMatrix.needsUpdate = true; if (bushIM.instanceColor) bushIM.instanceColor.needsUpdate = true; }

// ---------- flower heads ----------
export function flowerHeadMesh(cap) {
  const g = new THREE.PlaneGeometry(0.22, 0.22); g.rotateX(-1.15);
  const m = new THREE.MeshLambertMaterial({ map: flowerTex(), alphaTest: 0.5, side: THREE.DoubleSide }); windPatch(m, 0.02, 1.8);
  const im = new THREE.InstancedMesh(g, m, cap); im.receiveShadow = true; return im;
}

// ---------- grass ----------
export function buildGrass(S, ok) {
  const rows = 4, hts = [0, 0.33, 0.66, 1], wid = [0.5, 0.42, 0.26, 0.0];
  const pos = [], col = [], idx = [];
  for (let i = 0; i < rows; i++) { const y = hts[i], w = wid[i]; pos.push(-w * 0.5, y, 0, w * 0.5, y, 0); const c = 0.55 + y * 0.6; col.push(c * 0.7, c, c * 0.6, c * 0.7, c, c * 0.6); }
  for (let i = 0; i < rows - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); windPatch(m, 0.05, 1.8, true);
  const N = G.mobile ? 16000 : 34000; const im = new THREE.InstancedMesh(g, m, N); let k = 0, tries = 0;
  const cols = ['#5faa48', '#6cb850', '#79c258', '#58a043', '#86cc62'];
  while (k < N && tries < N * 4) {
    tries++; const x = 2.6 + R() * 46.8, z = 4.6 + R() * 51; if (!ok(x, z)) continue;
    const h = 0.16 + R() * 0.3; dm.position.set(x, 0, z); dm.rotation.set((R() - 0.5) * 0.25, R() * TAU, (R() - 0.5) * 0.25); dm.scale.set(0.09 + R() * 0.05, h, 1); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix);
    tmpC.set(cols[(R() * cols.length) | 0]).multiplyScalar(0.85 + R() * 0.3); im.setColorAt(k, tmpC); k++;
  }
  im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; S.add(im); return im;
}

// ---------- falling blossom petals around the player ----------
export function buildPetals(S) {
  const N = G.mobile ? 60 : 130; const g = new THREE.PlaneGeometry(0.06, 0.04);
  const m = new THREE.MeshBasicMaterial({ color: '#ffc7dc', side: THREE.DoubleSide, transparent: true, opacity: 0.95, fog: true });
  const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; S.add(im);
  const P = []; for (let i = 0; i < N; i++) P.push({ x: R() * 24 - 12, y: R() * 8, z: R() * 24 - 12, ph: R() * 6, vs: 0.25 + R() * 0.3 });
  G.upd.push((dt, t) => {
    G.windU.value = t;
    const pl = G.player; if (!pl) return; const rainy = G.raining;
    for (let i = 0; i < N; i++) {
      const p = P[i]; p.y -= p.vs * dt; p.x += Math.sin(t * 0.7 + p.ph) * 0.25 * dt; p.z += Math.cos(t * 0.6 + p.ph) * 0.2 * dt;
      if (p.y < 0.05) { p.y = 5 + R() * 3; p.x = R() * 24 - 12; p.z = R() * 24 - 12; }
      const wx = pl.x + p.x, wz = pl.z + p.z; const show = !rainy && wx > 2 && wx < 50 && wz > 4 && wz < 56 && !(wx > 9 && wx < 41 && wz > 7 && wz < 31);
      dm.position.set(wx, show ? p.y : -50, wz); dm.rotation.set(t * 1.3 + p.ph, t * 0.9, p.ph); dm.scale.setScalar(1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
}
