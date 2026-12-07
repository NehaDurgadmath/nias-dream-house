import { THREE, G, clamp } from './util.js';
import { xLines, zLines, RWIDTH, CITY } from './city.js';
import { TR } from './traffic.js';
import { sfx } from './sfx.js';

// ---- lots of people walking the sidewalks and crossing at the zebras (instanced, so it stays smooth) ----
const RW = RWIDTH, SW = 3, INS = SW / 2, NI = xLines.length - 1, NJ = zLines.length - 1;
const SHIRT = ['#ffb3cf', '#d9c8f5', '#cfe3fb', '#fff0a8', '#c9f0d8', '#ffd0a8', '#ff8fb8', '#ffffff', '#9ad0f5', '#f6a9c3', '#e0584f', '#3d5a99', '#2e2e38', '#f4c95d', '#7bc67e'];
const PANTS = ['#3d5a8a', '#2b2b35', '#c9b79c', '#5f6f8f', '#7a5a43', '#e8e0d0'];
const SKIN = ['#f1c4a0', '#e0ac85', '#c98f62', '#a8704a', '#8d5a3b', '#f6d4b8'];
const HAIR = ['#1f1410', '#2b1a12', '#4a2f20', '#6b4a30', '#c8a14a', '#9a9a9a', '#101010'];
const SAYS = ['Hi Nia! 😊', 'Love your outfit!', 'Omg are you Nia?! 😍', 'Nice day, na? ☀️', 'Hello hello! 👋', 'Cute bag!', 'Namaste 🙏', 'Have a lovely day!'];
const pickC = (a) => new THREE.Color(a[(Math.random() * a.length) | 0]);

function nbrs(i, j, c) {
  const o = [[i, j, (c + 1) % 4, false], [i, j, (c + 3) % 4, false]];
  if (c === 0) { if (i > 0) o.push([i - 1, j, 1, true]); if (j > 0) o.push([i, j - 1, 3, true]); }
  if (c === 1) { if (i < NI - 1) o.push([i + 1, j, 0, true]); if (j > 0) o.push([i, j - 1, 2, true]); }
  if (c === 2) { if (i < NI - 1) o.push([i + 1, j, 3, true]); if (j < NJ - 1) o.push([i, j + 1, 1, true]); }
  if (c === 3) { if (i > 0) o.push([i - 1, j, 2, true]); if (j < NJ - 1) o.push([i, j + 1, 0, true]); }
  return o;
}
function corner(i, j, c) {
  const x0 = xLines[i] + RW / 2 + INS, x1 = xLines[i + 1] - RW / 2 - INS, z0 = zLines[j] + RW / 2 + INS, z1 = zLines[j + 1] - RW / 2 - INS;
  return [c === 0 || c === 3 ? x0 : x1, c === 0 || c === 1 ? z0 : z1];
}

export const CROWD = { peds: [], built: false };
export function initCrowd() {
  if (CROWD.built) return CROWD; CROWD.built = true;
  const N = G.mobile ? 44 : 84; const root = new THREE.Group(); G.scene.add(root);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const mkI = (geo) => { const im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false; im.castShadow = false; im.setColorAt(0, new THREE.Color('#fff')); for (let k = 0; k < N; k++) im.setColorAt(k, new THREE.Color('#fff')); root.add(im); return im; };
  const gLeg = new THREE.BoxGeometry(0.15, 0.82, 0.15).translate(0, -0.41, 0), gArm = new THREE.BoxGeometry(0.1, 0.56, 0.1).translate(0, -0.26, 0);
  const P = {
    torso: mkI(new THREE.BoxGeometry(0.37, 0.58, 0.22).translate(0, 0.29, 0)), legL: mkI(gLeg), legR: mkI(gLeg), armL: mkI(gArm), armR: mkI(gArm),
    head: mkI(new THREE.SphereGeometry(0.125, 10, 8)), hair: mkI(new THREE.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    back: mkI(new THREE.BoxGeometry(0.22, 0.42, 0.07).translate(0, -0.2, 0)), skirt: mkI(new THREE.CylinderGeometry(0.19, 0.3, 0.46, 10, 1, true).translate(0, -0.23, 0)), bag: mkI(new THREE.BoxGeometry(0.16, 0.2, 0.08).translate(0, -0.1, 0)),
  };
  mat.side = THREE.DoubleSide;
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ'; const rootM = new THREE.Matrix4(), tmpM = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const setCol = (key, k, c) => P[key].setColorAt(k, c);
  for (let k = 0; k < N; k++) CROWD.peds.push({ k, on: false, x: 0, z: 0, tx: 0, tz: 0, fx: 0, fz: 0, t: 1, len: 1, sp: 1.3, ph: Math.random() * 6, h: 0, ci: 0, cj: 0, cc: 0, dir: 1, crossing: false, hit: 0, sc: 1, say: 0, pi: -1, pj: -1, pc: -1 });
  const dress = (p, dr, kid) => {   // choose a look
    p.sc = kid ? 0.66 : 0.94 + Math.random() * 0.12; p.dress = dr; const shirt = pickC(SHIRT), skin = pickC(SKIN), hair = pickC(HAIR), pants = dr ? skin.clone() : pickC(PANTS);
    setCol('torso', p.k, shirt); setCol('legL', p.k, dr && Math.random() < 0.5 ? new THREE.Color('#2b2b35') : pants); setCol('legR', p.k, dr && Math.random() < 0.5 ? new THREE.Color('#2b2b35') : pants);
    setCol('armL', p.k, Math.random() < 0.6 ? shirt : skin); setCol('armR', p.k, Math.random() < 0.6 ? shirt : skin); setCol('head', p.k, skin); setCol('hair', p.k, hair); setCol('back', p.k, hair);
    setCol('skirt', p.k, shirt.clone().offsetHSL(0, 0, 0.04)); setCol('bag', p.k, pickC(['#ff8fb8', '#f4c95d', '#8d5a3b', '#2e2e38']));
    p.longHair = dr && Math.random() < 0.8; p.bag = Math.random() < 0.3; p.kid = kid; Object.keys(P).forEach((key) => { if (P[key].instanceColor) P[key].instanceColor.needsUpdate = true; });
  };
  const spawn = (p, fx, fz, dmin, dmax) => {
    const bi = clamp(Math.floor((fx - xLines[0]) / 64), 0, NI - 1), bj = clamp(Math.floor((fz - zLines[0]) / 64), 0, NJ - 1);
    for (let tries = 0; tries < 30; tries++) {
      const i = clamp(bi + ((Math.random() * 5) | 0) - 2, 0, NI - 1), j = clamp(bj + ((Math.random() * 5) | 0) - 2, 0, NJ - 1), c = (Math.random() * 4) | 0, [x, z] = corner(i, j, c), d = Math.hypot(x - fx, z - fz);
      if (d < dmin || d > dmax) continue;
      p.ci = i; p.cj = j; p.cc = c; p.x = x; p.z = z; p.pi = -1; p.dir = Math.random() < 0.5 ? 1 : -1; p.hit = 0; p.crossing = false; p.on = true; dress(p, Math.random() < 0.5, Math.random() < 0.09); p.sp = 1.1 + Math.random() * 0.6 + (p.kid ? 0.2 : 0); pickNext(p, true); return true;
    }
    p.on = false; return false;
  };
  const pickNext = (p, fresh) => {
    const opts = nbrs(p.ci, p.cj, p.cc).filter((n) => !(n[0] === p.pi && n[1] === p.pj && n[2] === p.pc)); const ws = opts.map((n) => (n[3] ? 1.4 : (((n[2] - p.cc + 4) % 4 === 1) === (p.dir === 1) ? 6 : 0.6))); let tot = 0; ws.forEach((w) => (tot += w));
    let r = Math.random() * tot, k = 0; for (; k < opts.length - 1; k++) { r -= ws[k]; if (r <= 0) break; } const n = opts[k]; const [tx, tz] = corner(n[0], n[1], n[2]);
    p.fx = p.x; p.fz = p.z; p.tx = tx; p.tz = tz; p.len = Math.max(0.5, Math.hypot(tx - p.x, tz - p.z)); p.t = 0; p.crossing = n[3]; p.nn = n; if (n[3]) p.dir = Math.random() < 0.5 ? 1 : -1;
    p.h = Math.atan2(tx - p.x, tz - p.z); if (fresh) { p.t = Math.random() * 0.8; p.x = p.fx + (tx - p.fx) * p.t; p.z = p.fz + (tz - p.fz) * p.t; }
  };
  let was = false;
  G.upd.push((dt) => {
    dt = Math.min(dt, 0.05); const f = TR.me || G.player, active = !!(f && (TR.me || f.z > 34)) && G.started;
    if (!active) { if (was) { was = false; CROWD.peds.forEach((p) => { p.on = false; Object.values(P).forEach((im) => im.count = 0); }); } return; }
    const first = !was; was = true; const fx = f.x, fz = f.z; TR.crossers.length = 0;
    Object.values(P).forEach((im) => (im.count = N));
    const W = G.player, onFoot = !TR.me, me = TR.me;
    for (const p of CROWD.peds) {
      if (!p.on || Math.hypot(p.x - fx, p.z - fz) > 150) { if (!spawn(p, fx, fz, first ? 6 : 70, first ? 120 : 130)) { setHidden(p); continue; } }
      if (p.hit > 0) { p.hit += dt; if (p.hit > 6) { p.on = false; } }
      else {
        let sp = p.sp; if (onFoot && Math.hypot(p.x - W.x, p.z - W.z) < 1.1) sp *= 0.3;
        p.t += sp * dt / p.len; p.ph += sp * dt * 3.4;
        if (p.t >= 1) { p.pi = p.ci; p.pj = p.cj; p.pc = p.cc; p.ci = p.nn[0]; p.cj = p.nn[1]; p.cc = p.nn[2]; p.x = p.tx; p.z = p.tz; pickNext(p); }
        else { p.x = p.fx + (p.tx - p.fx) * p.t; p.z = p.fz + (p.tz - p.fz) * p.t; }
        if (p.crossing) TR.crossers.push(p);
        // say hi
        if (onFoot) { const d = Math.hypot(p.x - W.x, p.z - W.z); if (d < 3.2 && p.say <= 0 && Math.random() < dt * 0.15 && !G.menuOpen) { p.say = 40; G.say({ x: p.x, y: 0, z: p.z }, SAYS[(Math.random() * SAYS.length) | 0], 2200); } }
        if (me && Math.abs(me.v) > 1.2) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 1.9) { p.hit = 0.01; p.hx = Math.sin(me.phi); p.hz = Math.cos(me.phi); sfx('ouch'); G.toast('😱 You hit someone!!', 2400); if (TR.copCall) TR.copCall('You ran over a pedestrian!! They are in hospital — you cover their bills too.', Math.round((5 + Math.random() * 8) * 100) * 10000); } }
      }
      if (p.say > 0) p.say -= dt;
      setPose(p);
    }
    Object.values(P).forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  });
  function setHidden(p) { Object.values(P).forEach((im) => im.setMatrixAt(p.k, zero)); }
  function setPose(p) {
    const k = p.k, sw = p.hit > 0 ? 0 : Math.sin(p.ph) * 0.65, y = (p.crossing ? 0.06 : 0.15) + (p.hit ? 0 : Math.abs(Math.sin(p.ph)) * 0.02);
    if (p.hit > 0) { const slide = Math.min(1, p.hit * 3) * 2.2; p.x += (p.hx || 0) * Math.max(0, 1 - p.hit * 3) * 0.12; p.z += (p.hz || 0) * Math.max(0, 1 - p.hit * 3) * 0.12; void slide; }
    o.position.set(p.x, p.hit > 0 ? 0.3 : y, p.z); o.rotation.set(p.hit > 0 ? -Math.PI / 2 * Math.min(1, p.hit * 4) : 0, p.h, 0); o.scale.setScalar(p.sc); o.updateMatrix(); rootM.copy(o.matrix);
    const put = (key, px, py, pz, rx, s = 1) => { o.position.set(px, py, pz); o.rotation.set(rx, 0, 0); o.scale.setScalar(s); o.updateMatrix(); tmpM.multiplyMatrices(rootM, o.matrix); P[key].setMatrixAt(k, tmpM); };
    put('torso', 0, 0.85, 0, 0); put('legL', -0.1, 0.85, 0, sw); put('legR', 0.1, 0.85, 0, -sw); put('armL', -0.23, 1.4, 0, -sw * 0.8); put('armR', 0.23, 1.4, 0, sw * 0.8);
    put('head', 0, 1.57, 0.0, 0); put('hair', 0, 1.585, -0.012, 0.18); put('back', 0, 1.58, -0.1, 0, p.longHair ? 1 : 0.0001); put('skirt', 0, 0.9, 0, 0, p.dress ? 1 : 0.0001); put('bag', 0.3, 0.98, 0.0, -sw * 0.8, p.bag ? 1 : 0.0001);
  }
}
