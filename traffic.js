import { THREE, G, M, B, RB, CY, SP, GRP, clamp, damp, angDiff, lampMat } from './util.js';
import { xLines, zLines, bounds, RWIDTH } from './city.js';
import { mergeStatic } from './places.js';

// ---- shared city traffic: runs when you are out walking AND when you drive ----
const RW = RWIDTH, OFF = RW / 4, NX = xLines.length, NZ = zLines.length;
const LEFT = (d) => [d[1], -d[0]], RIGHT = (d) => [-d[1], d[0]];
export const TR = { cars: [], me: null, walker: null, crossers: [], built: false, active: false, onHitWalker: null, hitCool: 0 };

const PASTEL = ['#ffb3cf', '#b9d7ff', '#fff0a8', '#c9f0d8', '#d9c8f5', '#ffd0a8', '#ffffff'];
const LUXE = ['#15151a', '#f6f4ef', '#c1102f', '#d8b25a', '#1b2a52', '#7a1f3d', '#0f6b62'];

const paintM = (c, sh = 80) => M(c, { type: 'phong', shininess: sh });
const darkGlass = () => M('#34415a', { type: 'phong', shininess: 90 });
const tireM = () => M('#1b1b1f');
const tailM = () => lampMat('#ff2a3d', 0.55, 0.8);
const headM = () => lampMat('#fff4d0', 0.6, 0.9);
function wheel(g, x, z, r = 0.32, w = 0.22) { const t = CY(r, r, w, tireM(), x, r, z, g, false, 12); t.rotation.x = Math.PI / 2; return t; }
function shadowAll(g) { g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; }
const fuse = (g) => mergeStatic(shadowAll(g));   // a whole car becomes ~5 draw calls instead of ~15

export function mkCar(col) {
  const g = GRP(), paint = paintM(col), gl = darkGlass();
  RB(3.9, 0.62, 1.7, 0.2, paint, 2, 0.55, 0, g, true); RB(2.0, 0.5, 1.5, 0.18, gl, 1.8, 1.05, 0, g); RB(1.85, 0.12, 1.55, 0.05, paint, 1.8, 1.34, 0, g, true);
  [-1, 1].forEach((s) => { B(0.05, 0.12, 0.3, tailM(), 0.02, 0.66, s * 0.6, g); B(0.05, 0.12, 0.3, headM(), 3.9, 0.66, s * 0.6, g); });
  [[3.0, 1], [3.0, -1], [0.9, 1], [0.9, -1]].forEach(([x, s]) => wheel(g, x, s * 0.82));
  g.userData = { L: 3.9 }; return fuse(g);
}
export function mkLuxe(col) {
  const g = GRP(), paint = M(col, { type: 'phong', shininess: 150, specular: 0xffffff }), gl = M('#161c2a', { type: 'phong', shininess: 120 }), chrome = M('#eceef4', { type: 'phong', shininess: 160, specular: 0xffffff });
  RB(4.9, 0.5, 1.92, 0.24, paint, 2.45, 0.52, 0, g, true); RB(2.55, 0.46, 1.64, 0.22, gl, 2.25, 1.0, 0, g); RB(2.3, 0.1, 1.68, 0.05, paint, 2.15, 1.26, 0, g, true);
  B(0.07, 0.36, 1.2, chrome, 4.9, 0.56, 0, g); B(0.05, 0.05, 1.6, chrome, 4.88, 0.3, 0, g); B(5.0, 0.04, 0.05, chrome, 2.45, 0.78, 0.97, g); B(5.0, 0.04, 0.05, chrome, 2.45, 0.78, -0.97, g);
  [-1, 1].forEach((s) => { B(0.05, 0.1, 0.5, tailM(), 0.02, 0.7, s * 0.55, g); B(0.05, 0.09, 0.34, headM(), 4.9, 0.72, s * 0.7, g); });
  [[3.75, 1], [3.75, -1], [1.15, 1], [1.15, -1]].forEach(([x, s]) => { const t = wheel(g, x, s * 0.88, 0.36, 0.26); CY(0.2, 0.2, 0.27, chrome, x, 0.36, s * 0.88, g, false, 10).rotation.x = Math.PI / 2; });
  g.userData = { L: 4.9 }; return fuse(g);
}
export function mkAuto(col) {   // auto-rickshaw
  const g = GRP(), paint = paintM(col, 50), black = M('#2b2b33');
  RB(2.5, 0.85, 1.3, 0.22, paint, 1.3, 0.6, 0, g, true); RB(1.5, 0.1, 1.4, 0.05, black, 0.85, 1.72, 0, g, true); [-1, 1].forEach((s) => { B(0.06, 1.0, 0.06, black, 1.55, 1.2, s * 0.62, g); B(0.06, 1.0, 0.06, black, 0.15, 1.2, s * 0.62, g); });
  B(0.05, 0.7, 1.1, M('#bcd6ee', { type: 'phong', shininess: 90 }), 1.65, 1.15, 0, g); B(1.0, 0.1, 1.0, M('#6e3b2a'), 0.55, 0.8, 0, g); B(0.05, 0.1, 0.3, tailM(), 0.02, 0.5, 0, g); B(0.05, 0.1, 0.28, headM(), 2.5, 0.55, 0, g);
  wheel(g, 2.1, 0, 0.26, 0.14); wheel(g, 0.5, 0.7, 0.26, 0.14); wheel(g, 0.5, -0.7, 0.26, 0.14);
  g.userData = { L: 2.6 }; return fuse(g);
}
export function mkCyclist() {
  const g = GRP(), frameC = ['#ff6fa3', '#4fb0e8', '#ffb43a', '#7bd07a'][(Math.random() * 4) | 0], fm = paintM(frameC, 60), shirt = M(['#ffd0e0', '#cfe3fb', '#fff0a8', '#e0f5c8', '#ff9ec5'][(Math.random() * 5) | 0]), skin = M(['#f1c4a0', '#c98f62', '#8d5a3b'][(Math.random() * 3) | 0]), hair = M(['#2b1a12', '#5a3a28', '#c8a14a'][(Math.random() * 3) | 0]), pants = M('#3d4560');
  const wh = [0.35, 1.35].map((x) => { const p = GRP(x, 0.34, 0, g); const t = CY(0.34, 0.34, 0.05, tireM(), 0, 0, 0, p, false, 14); t.rotation.x = Math.PI / 2; B(0.62, 0.025, 0.025, M('#c8ccd4'), 0, 0, 0, p); B(0.025, 0.62, 0.025, M('#c8ccd4'), 0, 0, 0, p); return p; });
  const bar = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), m = B(l, 0.045, 0.045, fm, (x0 + x1) / 2, (y0 + y1) / 2, 0, g); m.rotation.z = Math.atan2(dy, dx); };
  bar(0.35, 0.34, 0.8, 0.72); bar(0.8, 0.72, 1.25, 0.72); bar(0.35, 0.34, 0.85, 0.34); bar(0.85, 0.34, 1.25, 0.72); bar(0.85, 0.34, 1.35, 0.34); bar(1.25, 0.72, 1.3, 1.02); B(0.04, 0.04, 0.5, M('#333'), 1.3, 1.02, 0, g); B(0.16, 0.05, 0.1, M('#333'), 0.78, 0.76, 0, g);
  // rider
  const tor = GRP(0.85, 0.78, 0, g); tor.rotation.z = -0.45; RB(0.2, 0.55, 0.34, 0.08, shirt, 0, 0.27, 0, tor, true); SP(0.12, skin, 0.05, 0.64, 0, tor); B(0.17, 0.09, 0.2, hair, 0.02, 0.7, 0, tor);
  [-1, 1].forEach((s) => { const a = B(0.5, 0.07, 0.07, skin, 0.25, 0.45, s * 0.2, tor); a.rotation.z = -0.8; });
  const legs = [-1, 1].map((s) => { const p = GRP(0.82, 0.8, s * 0.12, g); B(0.1, 0.5, 0.1, pants, 0, -0.25, 0, p, true).position.set(0, -0.25, 0); return p; });
  wh.forEach((p) => (p.userData.keep = true)); legs.forEach((p) => (p.userData.keep = true));
  g.userData = { L: 1.7, wheels: wh, legs, cyc: true }; return fuse(g);
}
export function mkPolice() {
  const g = mkCar('#f4f6fb'); const blue = M('#2a4fd6', { type: 'phong', shininess: 80 });
  B(3.9, 0.16, 1.72, blue, 2, 0.5, 0, g); B(0.9, 0.1, 1.2, blue, 1.8, 1.42, 0, g);
  const red = new THREE.MeshBasicMaterial({ color: '#ff2230' }), blu = new THREE.MeshBasicMaterial({ color: '#2a6bff' });
  const lr = B(0.22, 0.14, 0.5, red, 1.8, 1.52, -0.3, g), lb = B(0.22, 0.14, 0.5, blu, 1.8, 1.52, 0.3, g);
  const L1 = new THREE.PointLight('#ff2230', 0, 14, 1.6), L2 = new THREE.PointLight('#2a6bff', 0, 14, 1.6); L1.position.set(1.8, 2, -0.5); L2.position.set(1.8, 2, 0.5); g.add(L1, L2);
  g.userData = { L: 3.9, flash(t) { const a = Math.sin(t * 14) > 0; lr.visible = a; lb.visible = !a; L1.intensity = a ? 40 : 0; L2.intensity = a ? 0 : 40; }, police: true };
  return g;
}

// ---- routing + driving (shared with the drive scene) ----
export function mkRoute(c) {
  const N = [xLines[c.ni], zLines[c.nj]], d = c.d, cand = [];
  [[d, 'S'], [LEFT(d), 'L'], [RIGHT(d), 'R']].forEach(([dd, t]) => { const ni = c.ni + dd[0], nj = c.nj + dd[1]; if (ni >= 0 && ni < NX && nj >= 0 && nj < NZ) cand.push([dd, t, t === 'S' ? 3 : 1]); });
  if (!cand.length) cand.push([[-d[0], -d[1]], 'U', 1]);
  let tot = 0; cand.forEach((k) => (tot += k[2])); let r = Math.random() * tot, pick = cand[0]; for (const k of cand) { r -= k[2]; if (r <= 0) { pick = k; break; } }
  const [dd, t] = pick, lA = LEFT(d), lB = LEFT(dd);
  const A = { x: N[0] - d[0] * RW / 2 + lA[0] * OFF, z: N[1] - d[1] * RW / 2 + lA[1] * OFF }, Bp = { x: N[0] + dd[0] * RW / 2 + lB[0] * OFF, z: N[1] + dd[1] * RW / 2 + lB[1] * OFF };
  c.wps.push(A); if (t === 'L' || t === 'R') c.wps.push({ x: N[0] + (lA[0] + lB[0]) * OFF, z: N[1] + (lA[1] + lB[1]) * OFF, slow: true });
  if (t === 'U') c.wps.push({ x: N[0] + lA[0] * OFF * 2.2 + d[0] * 2, z: N[1] + lA[1] * OFF * 2.2 + d[1] * 2, slow: true });
  c.wps.push(Bp); c.ni += dd[0]; c.nj += dd[1]; c.d = dd;
}
export function follow(c, dt, vmax) {
  while (c.wps.length < 4) mkRoute(c);
  const lk = 4.5 + 0.2 * Math.abs(c.v);
  while (c.wps.length > 2 && Math.hypot(c.wps[0].x - c.x, c.wps[0].z - c.z) < lk) c.wps.shift();
  const w = c.wps[0], e = angDiff(c.phi, Math.atan2(w.x - c.x, w.z - c.z)); c.stIn = clamp(e * 1.7, -1, 1);
  let vt = vmax; if (Math.abs(e) > 0.45 || w.slow || (c.wps[1] && c.wps[1].slow)) vt = Math.min(vt, 6.5);
  c.blk = false; const sn = Math.sin(c.phi), cs = Math.cos(c.phi), L = c.L || 3.9;
  if (!(c.ghost > 0)) {
    const chk = (q, lat, front) => { const dx = q.x - c.x, dz = q.z - c.z, ah = dx * sn + dz * cs, la = dx * cs - dz * sn; if (ah > 0 && ah < front + Math.max(0, c.v) * 0.9 && Math.abs(la) < lat) { c.blk = true; vt = Math.min(vt, Math.max(0, (ah - (front - 1.1)) * 1.6)); } };
    for (const q of TR.cars) if (q !== c && q.placed) chk(q, 2.4, 5.5 + (L - 3.9) * 0.5);
    if (TR.me) chk(TR.me, 2.4, 5.5);
    if (TR.walker && !c.rash) chk(TR.walker, 1.9, L + 3.2);
    for (const q of TR.crossers) chk(q, 1.9, L + 3.0);
  }
  c.blockT = c.blk && c.v < 0.3 ? (c.blockT || 0) + dt : 0; if (c.blockT > 6) { c.ghost = 3; c.blockT = 0; } if (c.ghost > 0) c.ghost -= dt;
  c.thIn = c.v < vt - 0.4 ? 0.7 : c.v > vt + 0.8 ? -1 : 0;
}
export function drive(c, th, st, dt, maxV = 24) {
  const sp = Math.abs(c.v); let a;
  if (th > 0) a = (c.v < -0.5 ? 14 : 7.5 * (1 - Math.max(0, c.v) / (maxV + 2))) * th;
  else if (th < 0) a = (c.v > 0.5 ? -15 : (c.v < -7 ? 0 : -4.5)) * -th;
  else a = -Math.sign(c.v) * Math.min(sp / Math.max(dt, 1e-3), 1.8 + 0.012 * sp * sp);
  c.acc = damp(c.acc || 0, a, 8, dt); c.v += a * dt; if (Math.abs(c.v) < 0.05 && th === 0) c.v = 0;
  c.steer = damp(c.steer || 0, st, 7, dt); const dl = c.steer * 0.62 / (1 + sp / 9); c.yr = (c.v / (c.wb || 2.6)) * Math.tan(dl); c.phi += c.yr * dt;
  c.x += Math.sin(c.phi) * c.v * dt; c.z += Math.cos(c.phi) * c.v * dt;
}

// ---- population ----
function kindFor(i) { const k = i % 10; return k < 5 ? 'car' : k < 8 ? 'luxe' : k === 8 ? 'auto' : 'cyc'; }
function makeOne(i) {
  const kind = kindFor(i); let m, L, vmax, wb;
  if (kind === 'luxe') { m = mkLuxe(LUXE[(Math.random() * LUXE.length) | 0]); L = 4.9; vmax = 9 + Math.random() * 5; wb = 2.9; }
  else if (kind === 'auto') { m = mkAuto(['#ffd93a', '#3fae5a', '#ffb347'][(Math.random() * 3) | 0]); L = 2.6; vmax = 6.5 + Math.random() * 2; wb = 1.6; }
  else if (kind === 'cyc') { m = mkCyclist(); L = 1.7; vmax = 3.4 + Math.random() * 1.4; wb = 1.0; }
  else { m = mkCar(PASTEL[(Math.random() * PASTEL.length) | 0]); L = 3.9; vmax = 8 + Math.random() * 5; wb = 2.6; }
  m.visible = false; G.scene.add(m);
  return { kind, m, L, vmax, wb, x: 0, z: 0, phi: 0, v: 0, steer: 0, ni: 0, nj: 0, d: [0, 1], wps: [], placed: false, rash: Math.random() < 0.28, wr: 0, hitT: 0 };
}
const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];
function place(c, fx, fz, dmin, dmax) {
  for (let tries = 0; tries < 18; tries++) {
    const d = DIRS[(Math.random() * 4) | 0], ni = (Math.random() * NX) | 0, nj = (Math.random() * NZ) | 0, pi = ni - d[0], pj = nj - d[1];
    if (pi < 0 || pi >= NX || pj < 0 || pj >= NZ) continue;
    const l = LEFT(d), x = xLines[ni] - d[0] * (RW / 2 + 20) + l[0] * OFF, z = zLines[nj] - d[1] * (RW / 2 + 20) + l[1] * OFF, dd = Math.hypot(x - fx, z - fz);
    if (dd < dmin || dd > dmax || z < bounds.z0 + 8) continue;
    let ok = true; for (const q of TR.cars) if (q !== c && q.placed && Math.hypot(q.x - x, q.z - z) < 9) { ok = false; break; }
    if (!ok) continue;
    Object.assign(c, { x, z, phi: Math.atan2(d[0], d[1]), v: 0, steer: 0, ni, nj, d, wps: [], placed: true, ghost: 0, blockT: 0 }); c.v = c.vmax * 0.6; c.m.visible = true; return true;
  }
  c.placed = false; c.m.visible = false; return false;
}
export function initTraffic() {
  if (TR.built) return TR; TR.built = true;
  const n = G.mobile ? 16 : 28; for (let i = 0; i < n; i++) TR.cars.push(makeOne(i));
  G.traffic = TR; G.upd.push(updateTraffic); return TR;
}
let wasActive = false;
export function updateTraffic(dt) {
  dt = Math.min(dt, 0.05); const f = TR.me || G.player; TR.active = !!(f && (TR.me || f.z > 34)) && G.started;
  if (!TR.active) { if (wasActive) { TR.cars.forEach((c) => { c.placed = false; c.m.visible = false; }); wasActive = false; } return; }
  const first = !wasActive; wasActive = true; TR.hitCool -= dt;
  const fx = f.x, fz = f.z;
  TR.cars.forEach((c, i) => {
    if (c.placed && Math.hypot(c.x - fx, c.z - fz) > 185) c.placed = false;
    if (!c.placed) { if (!place(c, fx, fz, first ? 30 : 95, first ? 150 : 165)) return; }
    follow(c, dt, c.vmax); drive(c, c.thIn, c.stIn, dt, c.vmax + 3);
    c.m.position.set(c.x, 0.04, c.z); c.m.rotation.y = c.phi - Math.PI / 2;
    const ud = c.m.userData;
    if (ud.cyc) { c.wr += c.v * dt / 0.34; ud.wheels.forEach((w) => (w.rotation.z = -c.wr)); ud.legs.forEach((l, k) => (l.rotation.z = Math.sin(c.wr * 0.55 + k * Math.PI) * 0.6)); }
    // run over the girl on foot?
    const W = TR.walker; if (W && !W.safe && TR.hitCool <= 0 && c.v > 1.3) {
      const cx = c.x + Math.sin(c.phi) * c.L * 0.5, cz = c.z + Math.cos(c.phi) * c.L * 0.5, dx = W.x - cx, dz = W.z - cz, ah = dx * Math.sin(c.phi) + dz * Math.cos(c.phi), la = dx * Math.cos(c.phi) - dz * Math.sin(c.phi);
      if (Math.abs(ah) < c.L * 0.5 + 0.3 && Math.abs(la) < 1.05) { TR.hitCool = 20; TR.onHitWalker && TR.onHitWalker(c); c.v *= 0.2; }
    }
  });
}
