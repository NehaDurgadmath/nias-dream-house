import { THREE, M, B, RB, CY, SP, GRP, mk, lampMat } from './util.js';

function wheel(r, w, parent, x, y, z) {
  const g = GRP(x, y, z, parent);
  const tire = CY(r, r, w, M('#1b1b1f'), 0, 0, 0, g, true, 24); tire.rotation.x = Math.PI / 2;
  const rim = CY(r * 0.68, r * 0.68, w + 0.02, M('#dfe3ea', { type: 'phong', shininess: 90, specular: 0xffffff }), 0, 0, 0, g, false, 20); rim.rotation.x = Math.PI / 2;
  const hub = CY(r * 0.2, r * 0.2, w + 0.04, M('#8e949e', { type: 'phong' }), 0, 0, 0, g, false, 10); hub.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const s = B(r * 1.2, 0.05, w + 0.03, M('#aeb4be', { type: 'phong' }), 0, 0, 0, g); s.rotation.z = (i / 5) * Math.PI;
  }
  return g;
}

// Cherry-red sports car (original design, 911-ish silhouette). Nose points to +x.
export function makePorsche() {
  const car = GRP();
  const L = 4.5, W = 1.8;
  const paint = M('#c1102f', { type: 'phong', shininess: 140, specular: 0xffffff });
  const dark = M('#14181f', { type: 'phong', shininess: 120, specular: 0xaabbdd });
  const s = new THREE.Shape();
  s.moveTo(0.05, 0.3);
  s.lineTo(0.0, 0.62);
  s.bezierCurveTo(0.0, 0.9, 0.5, 1.0, 1.0, 1.08);          // rear deck
  s.bezierCurveTo(1.5, 1.34, 2.2, 1.36, 2.55, 1.3);        // roof
  s.bezierCurveTo(2.95, 1.2, 3.25, 0.98, 3.5, 0.9);        // windscreen
  s.bezierCurveTo(4.0, 0.84, 4.35, 0.74, 4.47, 0.6);       // bonnet
  s.lineTo(4.5, 0.42);
  s.lineTo(4.4, 0.3);
  s.lineTo(0.05, 0.3);
  const geo = new THREE.ExtrudeGeometry(s, { depth: W - 0.3, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.12, bevelSegments: 5, curveSegments: 18 });
  geo.translate(0, 0, -(W - 0.3) / 2);
  const body = mk(geo, paint, 0, 0, 0, car, true);
  // glass
  const gs = new THREE.Shape();
  gs.moveTo(1.15, 1.08); gs.bezierCurveTo(1.55, 1.3, 2.1, 1.31, 2.5, 1.26); gs.bezierCurveTo(2.85, 1.17, 3.1, 1.0, 3.3, 0.93);
  gs.lineTo(1.1, 0.93); gs.lineTo(1.15, 1.08);
  const gg = new THREE.ExtrudeGeometry(gs, { depth: W + 0.06, bevelEnabled: false });
  gg.translate(0, 0, -(W + 0.06) / 2);
  mk(gg, dark, 0, 0, 0, car);
  // lights
  const head = lampMat('#fff6d8', 0.55, 0.6);
  [-1, 1].forEach(sd => {
    SP(0.13, head, 4.3, 0.7, sd * 0.62, car, false, 1, 0.8, 1);
    B(0.05, 0.1, 0.5, lampMat('#ff2a3d', 0.55, 0.8), 0.0, 0.7, sd * 0.45, car);
    const mir = B(0.12, 0.1, 0.2, paint, 2.9, 1.0, sd * (W / 2 + 0.12), car, true);
  });
  B(0.05, 0.1, 1.5, lampMat('#ff2a3d', 0.55, 0.8), -0.06, 0.72, 0, car);
  B(0.06, 0.2, 0.55, M('#f5f5f5'), -0.12, 0.45, 0, car);                          // number plate
  B(0.1, 0.07, 1.2, M('#10131a'), 4.45, 0.34, 0, car);                            // front lip
  const spoiler = B(0.5, 0.05, 1.3, paint, 0.2, 1.08, 0, car, true);
  // wheels
  [[3.4, 1], [3.4, -1], [0.95, 1], [0.95, -1]].forEach(([x, sd]) => wheel(0.34, 0.26, car, x, 0.34, sd * (W / 2 - 0.12)));
  car.userData = { L, W };
  return car;
}

// Classic upright black limousine (original design). Nose points to +x.
export function makeRolls() {
  const car = GRP();
  const L = 5.4, W = 2.0;
  const paint = M('#0d0d11', { type: 'phong', shininess: 150, specular: 0xffffff });
  const chrome = M('#e9edf3', { type: 'phong', shininess: 150, specular: 0xffffff });
  const glassM = M('#1b2330', { type: 'phong', shininess: 120, specular: 0x99aabb });
  RB(L, 0.8, W, 0.22, paint, 2.7, 0.75, 0, car, true);                  // lower body
  RB(2.7, 0.78, W - 0.22, 0.18, paint, 2.0, 1.46, 0, car, true);        // cabin
  RB(1.35, 0.5, W - 0.1, 0.12, paint, 4.5, 1.2, 0, car, true);          // bonnet
  RB(2.55, 0.62, W - 0.16, 0.14, glassM, 2.0, 1.48, 0, car);            // cabin glass band
  RB(2.58, 0.07, W - 0.05, 0.03, chrome, 2.0, 1.83, 0, car);           // roof trim
  B(L - 0.2, 0.05, W + 0.02, chrome, 2.7, 0.92, 0, car);               // chrome belt line
  // upright grille
  RB(0.14, 0.78, 0.82, 0.04, chrome, 5.38, 1.0, 0, car, true);
  for (let i = -3; i <= 3; i++) B(0.03, 0.7, 0.025, M('#222'), 5.46, 1.0, i * 0.11, car);
  // headlights
  const head = lampMat('#fff6d8', 0.55, 0.6);
  [-1, 1].forEach(sd => {
    CY(0.14, 0.14, 0.1, head, 5.34, 1.02, sd * 0.68, car).rotation.z = Math.PI / 2;
    B(0.06, 0.12, 0.45, lampMat('#ff2a3d', 0.55, 0.8), 0.0, 0.95, sd * 0.7, car);
    B(0.1, 0.1, 0.22, paint, 3.2, 1.22, sd * (W / 2 + 0.1), car);
  });
  B(0.06, 0.18, 0.6, M('#f5f5f5'), -0.02, 0.58, 0, car);
  [[4.45, 1], [4.45, -1], [1.0, 1], [1.0, -1]].forEach(([x, sd]) => wheel(0.4, 0.26, car, x, 0.4, sd * (W / 2 - 0.1)));
  car.userData = { L, W };
  return car;
}

// Cherry-red open-top convertible for the drive. Nose +x, x runs 0..4.3, y up, +z is the right-hand side (driver sits at +z).
export function makeConvertible(kind = 'porsche') {
  const RR = kind === 'rolls', EX = RR ? 0.85 : 0, WR = RR ? 0.4 : 0.34;
  const car = GRP(); const L = 4.3 + EX, W = RR ? 1.95 : 1.8;
  const paint = RR ? M('#0c0c10', { type: 'phong', shininess: 160, specular: 0xffffff }) : M('#c9163a', { type: 'phong', shininess: 150, specular: 0xffffff });
  const cream = RR ? M('#d9b98f') : M('#f4e7d8'), dark = M('#14181f', { type: 'phong', shininess: 90 }), chrome = M('#e9edf3', { type: 'phong', shininess: 150, specular: 0xffffff });
  RB(L - 0.2, 0.34, W - 0.1, 0.12, M('#2a2d36'), L / 2, 0.3, 0, car, true);                       // chassis
  RB(1.55 + EX, 0.5, W, 0.2, paint, 3.55 + EX / 2, 0.64, 0, car, true);                              // bonnet
  RB(1.0, 0.62, W, 0.2, paint, 0.62, 0.7, 0, car, true);                                           // boot
  [-1, 1].forEach((sd) => { RB(1.9, 0.56, 0.16, 0.07, paint, 1.95, 0.7, sd * (W / 2 - 0.08), car, true); });  // side panels
  RB(2.0, 0.08, W - 0.3, 0.02, M('#2b2230'), 1.95, 0.3, 0, car);                                  // floor
  RB(0.3, 0.55, W - 0.1, 0.1, paint, 2.95, 0.74, 0, car, true);                                    // scuttle / dash base
  B(0.28, 0.1, W - 0.35, dark, 2.85, 0.98, 0, car);                                                // dash top
  [-1, 1].forEach((sd) => {
    RB(0.55, 0.12, 0.5, 0.05, cream, 1.75, 0.55, sd * 0.42, car);                                  // seat cushion
    const back = RB(0.14, 0.62, 0.5, 0.06, cream, 1.38, 0.9, sd * 0.42, car); back.rotation.z = -0.16; // backrest
    RB(0.1, 0.18, 0.28, 0.04, cream, 1.37, 1.25, sd * 0.42, car);                                  // headrest
  });
  // windscreen (open top)
  const ws = mk(new THREE.BoxGeometry(0.04, 0.42, W - 0.2), new THREE.MeshPhongMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.28, shininess: 120, depthWrite: false }), 2.98, 1.19, 0, car); ws.rotation.z = -0.5;
  B(0.05, 0.05, W - 0.1, chrome, 2.9, 0.97, 0, car).rotation.z = -0.5;
  [-1, 1].forEach((sd) => { const p = B(0.045, 0.46, 0.045, chrome, 3.0, 1.2, sd * (W / 2 - 0.1), car); p.rotation.z = -0.5; });
  // lights
  const head = lampMat('#fff6d8', 0.55, 0.6), tail = lampMat('#ff2a3d', 0.55, 0.8);
  [-1, 1].forEach((sd) => { SP(RR ? 0.16 : 0.14, head, 4.25 + EX, RR ? 0.88 : 0.76, sd * (RR ? 0.7 : 0.62), car, false, 0.7, 0.9, 1); B(0.05, 0.12, 0.36, tail, 0.0, 0.8, sd * 0.62, car); B(0.12, 0.08, 0.16, paint, 2.95, 1.0, sd * (W / 2 + 0.08), car, true); });
  B(0.05, 0.12, 0.2, M('#f5f5f5'), -0.02, 0.5, 0, car);
  B(0.1, 0.07, 1.1, M('#10131a'), 4.28 + EX, 0.38, 0, car);
  if (RR) { // upright chrome grille, ornament and running boards (original design)
    RB(0.14, 0.7, 0.78, 0.05, chrome, 4.3 + EX - 0.02, 0.78, 0, car, true); for (let i = -3; i <= 3; i++) B(0.03, 0.62, 0.022, M('#1b1b1f'), 4.3 + EX + 0.06, 0.78, i * 0.1, car);
    SP(0.035, chrome, 4.2 + EX, 1.22, 0, car); [-1, 1].forEach((sd) => { const wg = B(0.2, 0.012, 0.08, M('#f1c75b', { type: 'phong', shininess: 120 }), 4.17 + EX, 1.22, sd * 0.07, car); wg.rotation.y = sd * 0.5; });
    [-1, 1].forEach((sd) => B(2.0, 0.05, 0.22, chrome, 1.95, 0.38, sd * (W / 2 + 0.04), car)); B(L - 0.3, 0.035, W + 0.02, chrome, L / 2, 0.97, 0, car).visible = false;
  }
  // headlight cones (shown at night)
  const cone = new THREE.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const beams = [-1, 1].map((sd) => { const c = mk(new THREE.ConeGeometry(1.15, 8, 14, 1, true), cone, 4.3 + EX + 4.0, 0.62, sd * 0.62, car); c.rotation.z = Math.PI / 2; c.rotation.x = 0; return c; });
  // wheels (front ones steer)
  const wh = [], pv = [];
  [[3.45 + EX, 1], [3.45 + EX, -1], [0.85, 1], [0.85, -1]].forEach(([x, sd], i) => {
    const pivot = GRP(x, WR, sd * (W / 2 - 0.12), car); const w = wheel(WR, 0.26, pivot, 0, 0, 0); wh.push(w); pv.push(i < 2 ? pivot : null);
  });
  // steering wheel on the right-hand (driver) side
  const col = GRP(2.42, 0.93, 0.42, car); col.rotation.z = Math.PI - 0.38;
  const spin = GRP(0, 0, 0, col);
  const ring = mk(new THREE.TorusGeometry(0.17, 0.018, 8, 26), M('#1d1a22', { type: 'phong', shininess: 60 }), 0, 0, 0, spin); ring.rotation.y = Math.PI / 2;
  [0, 1, 2].forEach((i) => { const sp = B(0.012, 0.012, 0.34, M('#2b2830'), 0, 0, 0, spin); sp.rotation.x = i * Math.PI / 3 + Math.PI / 2; });
  CY(0.045, 0.045, 0.04, chrome, 0, 0, 0, spin).rotation.z = Math.PI / 2;
  const gripL = GRP(0, 0.1, -0.145, spin), gripR = GRP(0, 0.1, 0.145, spin);
  // mirrors, little pink dice charm
  if (!RR) { const dice = B(0.06, 0.06, 0.06, M('#ff8fb8'), 2.86, 1.28, 0.1, car); dice.rotation.set(0.4, 0.5, 0); }
  car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  car.userData = { L, W, wheels: wh, pivots: pv, spin, col, beams, cone, seatX: 1.78, seatZ: 0.42, seatTop: 0.62, kind, gripL, gripR, seatD: [1.78, 0.62, 0.42], seatP: [1.78, 0.62, -0.42], cockpit: [0.83, 1.52, 0.42], camK: 1, hitR: 2.7, colOff: 1.05, colR: 1.0, maxV: RR ? 21 : 24, steerK: 1 };
  return car;
}


// ---------------------------------------------------------------- two-wheelers (original designs). Nose +x, +z = rider's right.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function rod(a, b, r, mat, parent) { const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length(); const m = CY(r, r, len, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, parent, true, 8); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; }
function thinWheel(r, parent, x, y, z) {
  const g = GRP(x, y, z, parent); mk(new THREE.TorusGeometry(r, 0.022, 8, 36), M('#1b1b1f'), 0, 0, 0, g, true); mk(new THREE.TorusGeometry(r - 0.025, 0.007, 6, 36), M('#dfe3ea', { type: 'phong', shininess: 90 }), 0, 0, 0, g);
  for (let i = 0; i < 8; i++) { const sp = B(2 * (r - 0.03), 0.004, 0.004, M('#aeb4be'), 0, 0, 0, g); sp.rotation.z = (i / 8) * Math.PI; } CY(0.025, 0.025, 0.07, M('#8e949e', { type: 'phong' }), 0, 0, 0, g, false, 8).rotation.x = Math.PI / 2; return g;
}
const finish = (car, extra) => { car.traverse((o) => { if (o.isMesh) o.castShadow = true; }); car.userData = Object.assign({ two: true, spin: null, col: null, beams: [], cone: { opacity: 0 }, colOff: 0.8, colR: 0.55, hitR: 1.9, steerK: 0.5 }, extra); return car; };

export function makeScooty() {
  const car = GRP(); const paint = M('#ff8fbf', { type: 'phong', shininess: 130, specular: 0xffffff }), cream = M('#fff1e4', { type: 'phong' }), dark = M('#1e1e24', { type: 'phong' }), chrome = M('#e9edf3', { type: 'phong', shininess: 150, specular: 0xffffff }), seatM = M('#4a3340');
  RB(0.95, 0.46, 0.42, 0.14, paint, 0.32, 0.5, 0, car, true); RB(0.55, 0.07, 0.42, 0.03, paint, 0.82, 0.22, 0, car, true); RB(0.26, 0.74, 0.44, 0.12, paint, 1.06, 0.58, 0, car, true);
  RB(1.0, 0.1, 0.37, 0.05, seatM, 0.35, 0.78, 0, car); RB(0.34, 0.1, 0.34, 0.04, paint, -0.18, 0.64, 0, car, true);
  B(0.04, 0.08, 0.22, lampMat('#ff2a3d', 0.55, 0.8), -0.36, 0.62, 0, car); RB(0.25, 0.18, 0.3, 0.05, cream, -0.3, 0.88, 0, car, true); // little top box
  B(0.05, 0.08, 0.2, M('#f5f5f5'), -0.36, 0.5, 0, car);
  const rear = wheel(0.21, 0.1, car, 0.0, 0.21, 0);
  const fork = GRP(1.2, 0.62, 0, car); const front = wheel(0.21, 0.1, fork, 0.1, -0.41, 0);
  RB(0.46, 0.05, 0.16, 0.025, paint, 0.1, -0.15, 0, fork, true); rod([0, 0, 0], [-0.04, 0.4, 0], 0.02, chrome, fork); rod([0.1, -0.4, 0.07], [0.0, 0.05, 0.05], 0.014, chrome, fork); rod([0.1, -0.4, -0.07], [0.0, 0.05, -0.05], 0.014, chrome, fork);
  B(0.05, 0.035, 0.74, dark, -0.04, 0.42, 0, fork, true); RB(0.26, 0.15, 0.4, 0.05, paint, 0.06, 0.48, 0, fork, true); SP(0.085, lampMat('#fff6d8', 0.55, 0.6), 0.2, 0.5, 0, fork, false, 0.6, 1, 1);
  [-1, 1].forEach((sd) => { CY(0.017, 0.017, 0.13, dark, -0.04, 0.42, sd * 0.37, fork, false, 8).rotation.x = Math.PI / 2; rod([-0.04, 0.44, sd * 0.3], [-0.1, 0.62, sd * 0.34], 0.006, chrome, fork); SP(0.032, chrome, -0.1, 0.63, sd * 0.34, fork, false, 0.5, 1, 1.4); });
  const gripL = GRP(-0.04, 0.42, -0.34, fork), gripR = GRP(-0.04, 0.42, 0.34, fork);
  return finish(car, { L: 1.8, W: 0.74, wheels: [rear, front], pivots: [fork], fork, gripL, gripR, seatD: [0.5, 0.78, 0], seatP: [0.08, 0.78, 0], cockpit: [0.45, 1.62, 0], camK: 0.7, maxV: 13, kind: 'scooty', leanK: 0.04, torso: 0.12, legs: 'sit' });
}

export function makeBike() {
  const car = GRP(); const paint = M('#c9163a', { type: 'phong', shininess: 150, specular: 0xffffff }), dark = M('#1a1c22', { type: 'phong', shininess: 80 }), chrome = M('#e9edf3', { type: 'phong', shininess: 150, specular: 0xffffff }), seatM = M('#23232a');
  RB(0.62, 0.3, 0.36, 0.12, paint, 0.92, 0.96, 0, car, true); RB(0.62, 0.38, 0.3, 0.06, dark, 0.7, 0.56, 0, car, true); RB(0.7, 0.14, 0.3, 0.05, paint, 0.2, 0.64, 0, car, true);
  RB(0.55, 0.08, 0.3, 0.04, seatM, 0.48, 0.84, 0, car); RB(0.42, 0.09, 0.26, 0.04, seatM, 0.0, 0.88, 0, car); RB(0.55, 0.2, 0.3, 0.08, paint, -0.25, 0.9, 0, car, true);
  B(0.04, 0.08, 0.24, lampMat('#ff2a3d', 0.55, 0.8), -0.54, 0.9, 0, car); B(0.06, 0.1, 0.2, M('#f5f5f5'), -0.5, 0.68, 0, car);
  const ex = CY(0.05, 0.065, 0.95, M('#9aa2ad', { type: 'phong', shininess: 120 }), -0.15, 0.4, 0.22, car, true, 12); ex.rotation.z = Math.PI / 2 - 0.08;
  rod([0.6, 0.5, 0.0], [0.0, 0.34, 0.0], 0.03, dark, car); [-1, 1].forEach((sd) => { B(0.05, 0.03, 0.12, chrome, 0.78, 0.4, sd * 0.3, car); rod([0.6, 0.5, sd * 0.15], [0.78, 0.4, sd * 0.28], 0.012, chrome, car); });
  const rear = wheel(0.33, 0.15, car, 0.0, 0.33, 0);
  const fork = GRP(1.28, 0.8, 0, car); const front = wheel(0.33, 0.13, fork, 0.14, -0.47, 0);
  [-1, 1].forEach((sd) => rod([0.14, -0.47, sd * 0.09], [0.0, 0.05, sd * 0.09], 0.02, chrome, fork)); RB(0.5, 0.05, 0.2, 0.025, paint, 0.14, -0.2, 0, fork, true);
  RB(0.32, 0.46, 0.38, 0.12, paint, 0.1, 0.18, 0, fork, true); SP(0.09, lampMat('#fff6d8', 0.55, 0.6), 0.27, 0.2, 0, fork, false, 0.6, 1, 1.2);
  const ws = mk(new THREE.BoxGeometry(0.03, 0.26, 0.32), new THREE.MeshPhongMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.3, depthWrite: false }), 0.14, 0.48, 0, fork); ws.rotation.z = -0.45;
  B(0.04, 0.035, 0.72, dark, -0.02, 0.2, 0, fork, true); [-1, 1].forEach((sd) => { CY(0.017, 0.017, 0.13, dark, -0.02, 0.2, sd * 0.37, fork, false, 8).rotation.x = Math.PI / 2; });
  const gripL = GRP(-0.02, 0.2, -0.34, fork), gripR = GRP(-0.02, 0.2, 0.34, fork);
  return finish(car, { L: 2.05, W: 0.8, wheels: [rear, front], pivots: [fork], fork, gripL, gripR, seatD: [0.5, 0.84, 0], seatP: [0.02, 0.9, 0], cockpit: [0.6, 1.72, 0], camK: 0.75, maxV: 28, kind: 'bike', leanK: 0.05, torso: 0.46, legs: 'moto' });
}

export function makeCycle() {
  const car = GRP(); const paint = M('#ff8fbf', { type: 'phong', shininess: 110, specular: 0xffffff }), dark = M('#26262e'), chrome = M('#e9edf3', { type: 'phong', shininess: 150, specular: 0xffffff }), cream = M('#fff1e4');
  const rear = thinWheel(0.34, car, 0, 0.34, 0); const fork = GRP(1.0, 0.68, 0, car); const front = thinWheel(0.34, fork, 0.06, -0.34, 0);
  const A = [0.0, 0.34, 0.0], BB = [0.48, 0.3, 0], ST = [0.3, 0.88, 0], HT = [0.92, 0.78, 0];
  rod(A, BB, 0.014, paint, car); rod(A, ST, 0.014, paint, car); rod(BB, ST, 0.016, paint, car); rod(ST, HT, 0.014, paint, car); rod(BB, HT, 0.016, paint, car); rod([0.92, 0.82, 0], [1.0, 0.68, 0], 0.02, chrome, car);
  [-1, 1].forEach((sd) => { rod([0, 0.34, sd * 0.06], [0.48, 0.3, sd * 0.06], 0.01, paint, car); rod([0, 0.34, sd * 0.06], [0.3, 0.86, sd * 0.04], 0.01, paint, car); });
  [-1, 1].forEach((sd) => rod([0.06, -0.34, sd * 0.05], [0.0, 0.0, sd * 0.03], 0.012, chrome, fork)); rod([0, 0, 0], [-0.05, 0.2, 0], 0.016, chrome, fork);
  B(0.04, 0.03, 0.56, chrome, -0.05, 0.21, 0, fork); [-1, 1].forEach((sd) => { CY(0.016, 0.016, 0.12, dark, -0.05, 0.21, sd * 0.3, fork, false, 8).rotation.x = Math.PI / 2; });
  RB(0.24, 0.18, 0.3, 0.04, cream, 0.1, 0.02, 0, fork, true); [-1, 1].forEach((sd) => B(0.24, 0.015, 0.012, chrome, 0.1, 0.1, sd * 0.14, fork)); // basket
  const flowers = GRP(0.1, 0.13, 0, fork); [0, 1, 2].forEach((i) => SP(0.028, M(['#ffffff', '#ffc0d9', '#fff2a8'][i]), (i - 1) * 0.07, 0, 0, flowers));
  RB(0.46, 0.05, 0.14, 0.02, dark, 0.3, 0.92, 0, car); rod([0.3, 0.88, 0], [0.3, 0.92, 0], 0.012, chrome, car);
  RB(0.4, 0.03, 0.22, 0.012, chrome, -0.2, 0.78, 0, car); rod([0, 0.34, 0.07], [-0.18, 0.78, 0.08], 0.008, chrome, car); rod([0, 0.34, -0.07], [-0.18, 0.78, -0.08], 0.008, chrome, car); // rack
  const crank = GRP(0.48, 0.3, 0, car); CY(0.07, 0.07, 0.02, chrome, 0, 0, 0.0, crank, false, 14).rotation.x = Math.PI / 2;
  [-1, 1].forEach((sd) => { rod([0, 0, sd * 0.09], [sd * 0.0 + 0.17 * sd, 0, sd * 0.09], 0.01, chrome, crank); B(0.1, 0.02, 0.07, dark, 0.17 * sd, 0, sd * 0.13, crank); });
  const gripL = GRP(-0.05, 0.21, -0.3, fork), gripR = GRP(-0.05, 0.21, 0.3, fork);
  return finish(car, { L: 1.75, W: 0.6, wheels: [rear, front], pivots: [fork], fork, gripL, gripR, crank, seatD: [0.3, 0.92, 0], seatP: [-0.2, 0.8, 0], cockpit: [0.35, 1.78, 0], camK: 0.7, maxV: 8.5, kind: 'cycle', leanK: 0.03, torso: 0.3, legs: 'cycle', colOff: 0.7, colR: 0.45, hitR: 1.7 });
}
