import {
  THREE, G, M, MT, B, RB, CY, SP, CAP, PLN, GRP, mk, glass, lampMat, TX, rep, rng,
  colBox, colRect, colCirc, glowPoints, addLamp, addRoof, addInteract, clamp,
} from './util.js';
import { wall } from './walls.js';
import { makePorsche, makeRolls } from './cars.js';
import { makeTree, canopy, trunk, initBushes, bushLeaves, finishBushes, flowerHeadMesh, buildGrass, buildPetals } from './foliage.js';

export const LAY = {
  gate: { x: 26, z: 56 },
  fountain: { x: 26, z: 45 },
  porch: { x: 26, z: 30.4 },
  plot: { x0: 2.2, x1: 49.8, z0: 4.2, z1: 56 },
  tree: { x: 40.4, z: 39.6, r: 0.95 },
  deckY: 3.4,
  ladder: { x: 37.1, zBot: 44.9, zTop: 43.3 },
  glass: { x: 12, z: 38.4 },
  fairy: { x: 18.6, z: 42.6 },
  dogArea: { x0: 4, x1: 48, z0: 31, z1: 54 },
  gym: { x0: 42.4, x1: 48.6, z0: 9.6, z1: 20.4 },
  garage: { x0: 13.6, x1: 21.6, z0: 46.0, z1: 50.0 },
};

const inst = { bush: null, head: null, stem: null, nb: 0, nf: 0 };
const dummy = new THREE.Object3D();
function bush(x, y, z, sx, sy, sz, color) {
  if (inst.nb >= 600) return;
  dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, Math.random() * 6, 0); dummy.updateMatrix();
  inst.bush.setMatrixAt(inst.nb, dummy.matrix); inst.bush.setColorAt(inst.nb, new THREE.Color(color).multiplyScalar(0.5)); inst.nb++;
  bushLeaves(x, y, z, sx, sy, sz, color);
}
function flower(x, z, color, h = 0.4 + Math.random() * 0.25) {
  if (inst.nf >= 1600) return;
  dummy.rotation.set(0, 0, 0);
  dummy.position.set(x, h / 2, z); dummy.scale.set(1, h / 0.4, 1); dummy.updateMatrix();
  inst.stem.setMatrixAt(inst.nf, dummy.matrix);
  dummy.rotation.set(0, Math.random() * 6.28, 0); dummy.position.set(x, h + 0.03, z); const s = 0.75 + Math.random() * 0.55; dummy.scale.set(s, s, s); dummy.updateMatrix();
  inst.head.setMatrixAt(inst.nf, dummy.matrix); inst.head.setColorAt(inst.nf, new THREE.Color(color)); inst.nf++;
}

function tree(x, z, s = 1, kind = 'green', o = {}) {
  const g = makeTree(G.scene, x, z, s, kind, o);
  colCirc(x, z, 0.34 * s);
  return g;
}

export function buildWorld() {
  const S = G.scene;
  const R = rng(77);
  // instanced bushes / flowers
  inst.bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: 0xffffff }), 600);
  inst.bush.castShadow = true; inst.bush.receiveShadow = true; S.add(inst.bush);
  inst.stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.014, 0.4, 5), new THREE.MeshLambertMaterial({ color: '#58a850' }), 1600);
  inst.head = flowerHeadMesh(1600);
  inst.stem.receiveShadow = true; inst.head.receiveShadow = true; S.add(inst.stem); S.add(inst.head);
  initBushes(S);

  // ---------- ground & street ----------
  const grass = TX.grass();
  mk(new THREE.PlaneGeometry(700, 700), MT(rep(grass, 190, 190)), 26, 0, 30, S).rotation.x = -Math.PI / 2;
  PLN(520, 15, MT(rep(TX.asphalt(), 120, 4)), 26, 0.012, 66, S);
  PLN(520, 2.2, MT(rep(TX.stone('#eadfd6'), 200, 1)), 26, 0.02, 57.1, S);
  for (let x = -150; x < 220; x += 5) PLN(2.2, 0.16, M('#f4efe0'), x, 0.02, 66, S);
  // street lamp posts + trees across the road
  for (let x = -20; x < 80; x += 18) {
    CY(0.05, 0.07, 3.6, M('#4a4f5a'), x, 1.8, 59.3, S, true, 8);
    SP(0.2, lampMat('#ffe9b8', 0.25, 1.0), x, 3.75, 59.3, S);
  }
  // distant soft hills
  const hillGrp = GRP(0, 0, 0, S); G.hills = hillGrp;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, d = 230 + R() * 40;
    const h = mk(new THREE.SphereGeometry(55 + R() * 40, 18, 10), M(i % 2 ? '#8cc7a0' : '#9bd1b0', { fog: true }), 26 + Math.cos(a) * d, -22, 30 + Math.sin(a) * d, hillGrp);
    h.scale.y = 0.6; h.receiveShadow = false;
  }

  // ---------- perimeter ----------
  const P = LAY.plot;
  const hedgeCols = ['#5aae58', '#66bb62', '#4fa352'];
  function hedge(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.3);
    for (let i = 0; i <= n; i++) {
      const t = i / n; bush(x0 + (x1 - x0) * t, 0.8, z0 + (z1 - z0) * t, 0.85, 0.9 + R() * 0.25, 0.85, hedgeCols[i % 3]);
    }
    colBox(Math.min(x0, x1) - 0.5, Math.min(z0, z1) - 0.5, Math.max(x0, x1) + 0.5, Math.max(z0, z1) + 0.5);
  }
  hedge(P.x0, P.z0, 24.3, P.z0); hedge(27.7, P.z0, P.x1, P.z0);   // a gap in the back hedge = the tennis court gate
  hedge(P.x0, P.z0, P.x0, P.z1);
  hedge(P.x1, P.z0, P.x1, P.z1);
  // front wall with gate gap
  const wallM = M('#fff3f6'), capM = M('#f7c9d6'), pillM = M('#fff8fa');
  [[P.x0 - 0.2, 23.4], [28.6, P.x1 + 0.2]].forEach(([a, b]) => {
    B(b - a, 1.5, 0.45, wallM, (a + b) / 2, 0.75, P.z1, S, true);
    B(b - a, 0.14, 0.6, capM, (a + b) / 2, 1.57, P.z1, S);
    colBox(a, P.z1 - 0.25, b, P.z1 + 0.25);
    for (let x = a + 1.5; x < b - 0.5; x += 3) { B(0.12, 1.05, 0.5, pillM, x, 0.78, P.z1, S); }
  });
  // lamps on gate pillars
  [23.7, 28.3].forEach(x => {
    RB(0.7, 2.5, 0.7, 0.08, pillM, x, 1.25, P.z1, S, true);
    B(0.9, 0.12, 0.9, capM, x, 2.56, P.z1, S);
    SP(0.24, lampMat('#ffe9b8', 0.3, 1.0), x, 2.9, P.z1, S);
    const gp = glowPoints([x, 2.9, P.z1], '#ffd9a0', 1.2, 0.0); S.add(gp);
    addLamp(x, 3.0, P.z1 - 0.8, '#ffdca8', 14, 9, 'gate');
  });
  colBox(23.35, P.z1 - 0.35, 24.05, P.z1 + 0.35); colBox(27.95, P.z1 - 0.35, 28.65, P.z1 + 0.35);

  // ---------- designer gate ----------
  const gateGold = M('#e8c36a', { type: 'phong', shininess: 80, specular: 0xffeeaa });
  const gateWhite = M('#ffffff', { type: 'phong', shininess: 60 });
  function leaf(side) { // side +1 = left leaf (hinge x=24.05) , -1 = right leaf (hinge x=27.95)
    const hinge = GRP(side > 0 ? 24.05 : 27.95, 0, P.z1, S);
    const g = GRP(0, 0, 0, hinge);
    const sx = side > 0 ? 1 : -1, w = 1.9;
    B(w, 0.1, 0.1, gateWhite, sx * w / 2, 0.35, 0, g, true);
    B(w, 0.1, 0.1, gateWhite, sx * w / 2, 1.85, 0, g, true);
    B(0.1, 1.9, 0.1, gateWhite, sx * 0.05, 1.1, 0, g, true);
    B(0.1, 1.9, 0.1, gateWhite, sx * (w - 0.05), 1.1, 0, g, true);
    for (let i = 1; i < 9; i++) {
      const x = sx * (i * w / 9);
      CY(0.02, 0.02, 1.7, gateWhite, x, 1.1, 0, g, false, 6);
      mk(new THREE.ConeGeometry(0.045, 0.14, 6), gateGold, x, 1.97, 0, g);
    }
    for (let i = 0; i < 2; i++) {
      const tor = mk(new THREE.TorusGeometry(0.28, 0.025, 8, 24), gateGold, sx * (0.5 + i * 0.9), 1.1, 0, g);
    }
    // little heart in the middle
    const hs = new THREE.Shape(); hs.moveTo(0, -0.12); hs.bezierCurveTo(-0.2, 0.0, -0.12, 0.2, 0, 0.08); hs.bezierCurveTo(0.12, 0.2, 0.2, 0.0, 0, -0.12);
    mk(new THREE.ExtrudeGeometry(hs, { depth: 0.04, bevelEnabled: false }), M('#ff7aa6'), sx * w * 0.5, 1.1, -0.02, g);
    return { hinge, g, sx };
  }
  const gl = leaf(1), gr = leaf(-1);
  const gateCol = colBox(24.05, P.z1 - 0.12, 27.95, P.z1 + 0.12);
  const gateState = { a: 0, open: false };
  G.upd.push((dt) => {
    const pl = G.player; if (!pl) return;
    const d = Math.hypot(pl.x - LAY.gate.x, pl.z - LAY.gate.z);
    if (d < 6.5) gateState.open = true; else if (d > 9) gateState.open = false;
    const tgt = gateState.open ? 1.75 : 0;
    gateState.a += (tgt - gateState.a) * (1 - Math.exp(-2.6 * dt));
    gl.hinge.rotation.y = gateState.a; gr.hinge.rotation.y = -gateState.a;
    gateCol.off = gateState.a > 0.9;
  });

  // ---------- paths + fountain ----------
  const stone = TX.stone();
  const path = (x, z, w, d) => PLN(w, d, MT(rep(stone, w / 1.6, d / 1.6)), x, 0.03, z, S);
  path(26, 51, 4.2, 10);             // gate -> fountain road
  path(26, 35.6, 2.8, 10.6);         // fountain -> porch path
  path(26, 29.2, 3.8, 2.4);          // porch stone
  const ring = mk(new THREE.RingGeometry(3.4, 6.3, 48), MT(rep(stone, 4, 4)), LAY.fountain.x, 0.032, LAY.fountain.z, S); ring.rotation.x = -Math.PI / 2;
  // carport pavements
  path(17.5, 52, 12, 3.6); path(34.5, 52, 12, 3.6);
  // inner lawn is the grass ground; fountain
  const F = LAY.fountain;
  CY(2.7, 2.85, 0.5, M('#fff6f8'), F.x, 0.25, F.z, S, true, 36);
  CY(2.45, 2.45, 0.1, M('#f4cddb'), F.x, 0.52, F.z, S, false, 36);
  const water = CY(2.35, 2.35, 0.05, M('#8ed8f2', { type: 'phong', transparent: true, opacity: 0.8, shininess: 100, specular: 0xffffff }), F.x, 0.5, F.z, S, false, 36);
  CY(0.35, 0.5, 1.1, M('#fff6f8'), F.x, 1.05, F.z, S, true, 16);
  CY(1.1, 0.45, 0.28, M('#fff6f8'), F.x, 1.7, F.z, S, true, 24);
  CY(0.96, 0.96, 0.04, M('#8ed8f2', { type: 'phong', transparent: true, opacity: 0.85 }), F.x, 1.83, F.z, S, false, 24);
  CY(0.14, 0.2, 0.9, M('#fff6f8'), F.x, 2.25, F.z, S, false, 12);
  SP(0.3, M('#ffd9e6'), F.x, 2.8, F.z, S, true);
  colCirc(F.x, F.z, 2.9);
  // water spray particles
  const NP = 90, pp = new Float32Array(NP * 3), pv = [];
  for (let i = 0; i < NP; i++) pv.push({ t: R() * 2, vx: 0, vz: 0, vy: 0 });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const spray = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#d7f3ff', size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })); spray.frustumCulled = false; S.add(spray);
  const resp = (p) => { const a = Math.random() * 6.28, v = 1.2 + Math.random() * 1.1; p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = 3.1 + Math.random() * 1.4; p.t = 0; p.y0 = 2.85; };
  pv.forEach(p => { resp(p); p.t = R() * 1.2; });
  G.upd.push((dt, t) => {
    for (let i = 0; i < NP; i++) {
      const p = pv[i]; p.t += dt; const tt = p.t;
      const y = p.y0 + p.vy * tt - 4.9 * tt * tt;
      if (y < 0.55) { resp(p); }
      pp[i * 3] = F.x + p.vx * tt * 0.7; pp[i * 3 + 1] = Math.max(0.55, y); pp[i * 3 + 2] = F.z + p.vz * tt * 0.7;
    }
    pg.attributes.position.needsUpdate = true;
    water.position.y = 0.5 + Math.sin(t * 2) * 0.01;
  });
  addInteract({ x: F.x, z: F.z, r: 4.0, label: () => 'Make a wish', act: () => G.toast('You tossed a coin and made a wish ✨'), vis: 1 });
  // flower rings around the fountain island
  for (let i = 0; i < 120; i++) { const a = R() * 6.28, d = 3.1 - R() * 0.1; flower(F.x + Math.cos(a) * 3.05, F.z + Math.sin(a) * 3.05, ['#ff9ec5', '#fff', '#ffd166', '#c9a7ff'][i % 4]); }

  // ---------- carports + cars ----------
  function carport(cx, cz, car, rotY, name) {
    const g = GRP(cx, 0, cz, S);
    const w = 6.4, d = 3.8, h = 2.55;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      B(0.22, h, 0.22, M('#ffffff'), sx * (w / 2 - 0.15), h / 2, sz * (d / 2 - 0.15), g, true);
      colRect(cx + sx * (w / 2 - 0.15), cz + sz * (d / 2 - 0.15), 0.3, 0.3);
    });
    B(w + 0.8, 0.18, d + 0.8, M('#fbd5e1'), 0, h + 0.09, 0, g, true);
    B(w + 0.9, 0.08, d + 0.9, M('#ffffff'), 0, h + 0.22, 0, g);
    B(w, 0.08, d, M('#dccdc4'), 0, 0.045, 0, g);
    addRoof(cx - w / 2 - 0.4, cz - d / 2 - 0.4, cx + w / 2 + 0.4, cz + d / 2 + 0.4, h + 0.25);
    const wrap = GRP(0, 0.04, 0, g); car.position.x = -car.userData.L / 2; wrap.add(car); wrap.rotation.y = rotY;
    colRect(cx, cz, car.userData.L - 0.4, car.userData.W - 0.1);
    car.traverse(o => { if (o.isMesh) o.castShadow = true; });
    addInteract({ x: cx, z: cz + 2.8, r: 2.6, label: () => name === 'Porsche' ? 'Take the Porsche out 🏎️💕' : 'Take the Rolls-Royce out 🖤', act: () => { G.sfx && G.sfx('honk'); G.openDrive && G.openDrive(name === 'Porsche' ? 'porsche' : 'rolls'); } });
    // string lights under the roof
    const pts = []; for (let i = 0; i <= 18; i++) { const x = -w / 2 + (w * i) / 18; pts.push(cx + x, h - 0.1 - Math.sin((i / 18) * Math.PI) * 0.1, cz + d / 2 - 0.2); }
    S.add(glowPoints(pts, '#ffd9a0', 0.22, 0.2));
    return g;
  }
  const por = makePorsche(), rr = makeRolls();
  carport(11.3, 52, por, 0, 'Porsche');           // nose to +x (towards the driveway)
  carport(38.7, 52, rr, Math.PI, 'Rolls-Royce');  // nose to -x
  addRoof(7.7, 49.5, 14.9, 54.5, 2.8); addRoof(35.1, 49.5, 42.3, 54.5, 2.8);
  G.roofs.pop(); G.roofs.pop(); // (carport() already registered them)

  // ---------- trees, bushes, flowers ----------
  tree(5.5, 20, 1.2, 'blossom'); tree(5.2, 31, 1.15, 'blossom'); tree(46.5, 6.6, 1.3, 'green'); tree(46.8, 25.6, 1.2, 'blossom');
  tree(6, 46, 1.3, 'green'); tree(44.5, 46.5, 1.25, 'blossom'); tree(7.4, 7.5, 1.2, 'light'); tree(44, 7, 1.2, 'green');
  tree(22, 6.5, 1.1, 'blossom'); tree(32, 6.5, 1.1, 'light'); tree(46.5, 31, 1.15, 'light'); tree(30.5, 49, 0.9, 'blossom');
  // bushes around the house + path
  [[9.4, 28.9], [20, 29.2], [22, 29.4], [30.5, 29.4], [32.5, 29.4], [37.5, 29.4], [40.8, 29.2]].forEach(([x, z], i) => {
    bush(x, 0.45, z, 0.7, 0.55, 0.7, ['#6fc56a', '#7bd076'][i % 2]);
  });
  // flower beds
  function bed(x0, z0, x1, z1, n, palette) {
    for (let i = 0; i < n; i++) { flower(x0 + R() * (x1 - x0), z0 + R() * (z1 - z0), palette[(R() * palette.length) | 0]); }
  }
  const pastel = ['#ff9ec5', '#ffd1e0', '#ffffff', '#c9a7ff', '#ffe27a', '#ff8fa3', '#9fd8ff'];
  bed(23.2, 30.6, 24.4, 40, 40, pastel); bed(27.6, 30.6, 28.8, 40, 40, pastel);
  bed(23.0, 41, 24.0, 44, 12, pastel); bed(28.0, 41, 29, 44, 12, pastel);
  bed(9, 29.3, 23, 30.2, 60, pastel); bed(29, 29.3, 41, 30.2, 60, pastel);
  bed(23.6, 47, 24.6, 55, 14, pastel); bed(27.4, 47, 28.4, 55, 14, pastel);
  bed(4, 33, 9, 35, 40, pastel); bed(44, 32, 48, 36, 40, pastel);
  bed(3, 9, 8, 14, 30, pastel); bed(41, 21.3, 48, 23.2, 24, pastel);
  // big meadow patches (butterfly spots)
  bed(31, 46, 38, 49, 45, pastel);
  bed(4, 22, 8, 27, 30, pastel); bed(43, 24, 48, 28, 30, pastel);
  [[18, 33], [20, 34], [33, 33], [35, 35], [37, 47], [6, 40], [47, 40]].forEach(([x, z], i) => bush(x, 0.5, z, 0.9, 0.6, 0.9, ['#74cc6e', '#5db95e'][i % 2]));
  [[18, 33], [20, 34], [33, 33], [35, 35], [14.5, 48], [37, 47], [6, 40], [47, 40]].forEach(([x, z]) => colCirc(x, z, 0.6));

  // ---------- glass cosy room (left) ----------
  {
    const { x: gx, z: gz } = LAY.glass, w = 5.2, d = 4.6, h = 2.4;
    const g = GRP(gx, 0, gz, S);
    B(w + 0.4, 0.22, d + 0.4, M('#e6c9a8'), 0, 0.11, 0, g, true);
    const flo = PLN(w, d, MT(rep(TX.wood('#e6c79f', '#d8b78d', 4), 2.6, 2.3)), 0, 0.23, 0, g);
    const frame = M('#ffffff'), gM = glass('#d8f0ff', 0.2);
    // posts
    for (let i = 0; i <= 3; i++) for (const sz of [-1, 1]) B(0.1, h, 0.1, frame, -w / 2 + (w * i) / 3, 0.22 + h / 2, sz * d / 2, g, true);
    for (const sx of [-1, 1]) for (let i = 1; i < 2; i++) B(0.1, h, 0.1, frame, sx * w / 2, 0.22 + h / 2, -d / 2 + (d * i) / 2, g, true);
    // glass walls (door gap on east side)
    B(w, h, 0.04, gM, 0, 0.22 + h / 2, -d / 2, g); B(w, h, 0.04, gM, 0, 0.22 + h / 2, d / 2, g);
    B(0.04, h, d, gM, -w / 2, 0.22 + h / 2, 0, g);
    B(0.04, h, d / 2 - 0.5, gM, w / 2, 0.22 + h / 2, -d / 4 - 0.25, g);
    B(0.04, h, d / 2 - 0.5, gM, w / 2, 0.22 + h / 2, d / 4 + 0.25, g);
    B(0.1, 0.08, d, frame, w / 2, 0.22 + h, 0, g); B(0.1, 0.08, d, frame, -w / 2, 0.22 + h, 0, g);
    B(w, 0.08, 0.1, frame, 0, 0.22 + h, -d / 2, g); B(w, 0.08, 0.1, frame, 0, 0.22 + h, d / 2, g);
    B(0.1, 0.07, 1.0, frame, w / 2, 0.22 + 2.1, 0, g);
    // gable glass roof (ridge along x)
    const rise = 1.1;
    for (const sz of [-1, 1]) {
      const pane = B(w + 0.3, 0.05, Math.hypot(d / 2 + 0.2, rise), gM, 0, 0.22 + h + rise / 2, sz * (d / 4 + 0.1), g);
      pane.rotation.x = -sz * Math.atan2(rise, d / 2);
      for (let i = 0; i <= 5; i++) { const r = B(0.06, 0.07, Math.hypot(d / 2 + 0.2, rise), frame, -w / 2 + (w * i) / 5, 0.22 + h + rise / 2 + 0.03, sz * (d / 4 + 0.1), g); r.rotation.x = -sz * Math.atan2(rise, d / 2); }
    }
    B(w + 0.3, 0.1, 0.12, frame, 0, 0.22 + h + rise + 0.02, 0, g);
    // gable ends (glass triangles)
    const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rise); tri.lineTo(-d / 2, 0);
    for (const sx of [-1, 1]) { const m = mk(new THREE.ShapeGeometry(tri), gM, sx * w / 2, 0.22 + h, 0, g); m.rotation.y = Math.PI / 2; }
    // cosy interior
    const sofaM = M('#f7c8d8'), cush = M('#fff1c9'), cush2 = M('#c9b6f2');
    RB(2.6, 0.45, 0.95, 0.15, sofaM, -0.9, 0.5, -1.6, g, true);
    RB(2.6, 0.7, 0.28, 0.12, sofaM, -0.9, 0.85, -2.0, g, true);
    RB(0.28, 0.6, 0.95, 0.12, sofaM, -2.15, 0.65, -1.6, g, true); RB(0.28, 0.6, 0.95, 0.12, sofaM, 0.35, 0.65, -1.6, g, true);
    RB(0.55, 0.14, 0.5, 0.06, cush, -1.5, 0.8, -1.55, g); RB(0.5, 0.5, 0.14, 0.06, cush2, -0.5, 0.95, -1.8, g).rotation.z = 0.15;
    RB(0.5, 0.5, 0.14, 0.06, cush, 0.0, 0.95, -1.8, g);
    RB(1.0, 0.04, 0.7, 0.02, M('#fff'), -0.9, 0.85, -1.4, g).rotation.y = 0.2; // blanket
    const rug = mk(new THREE.CircleGeometry(1.7, 40), MT(rep(TX.carpet('#ffe6ee'), 2, 2)), 0, 0.235, 0.2, g); rug.rotation.x = -Math.PI / 2;
    CY(0.5, 0.5, 0.36, M('#d9b48f'), -0.5, 0.4, 0.1, g, true, 20); CY(0.55, 0.55, 0.05, M('#f0d8bd'), -0.5, 0.6, 0.1, g);
    CY(0.07, 0.07, 0.1, M('#fff'), -0.4, 0.68, 0.0, g); // cup
    SP(0.55, M('#c9b6f2'), 1.5, 0.45, 0.8, g, true, 1, 0.8, 1).rotation.y = 0.5; // beanbag
    SP(0.5, M('#ffd6a5'), 0.9, 0.4, 1.5, g, true, 1, 0.75, 1);
    CY(0.03, 0.03, 1.6, M('#555'), 2.1, 1.0, -1.7, g); SP(0.28, lampMat('#ffe2b0', 0.45, 0.9), 2.1, 1.85, -1.7, g);
    // books shelf
    B(0.8, 1.3, 0.3, M('#e9cba9'), 2.1, 0.88, 1.8, g, true);
    for (let i = 0; i < 4; i++) B(0.6, 0.18, 0.2, M(['#ff9ec5', '#9fd8ff', '#ffe27a', '#b9e5b0'][i]), 2.1, 0.45 + i * 0.3, 1.8, g);
    // plants
    CY(0.2, 0.15, 0.3, M('#f3b6a0'), -2.2, 0.4, 1.7, g); SP(0.38, M('#5eb55e'), -2.2, 0.85, 1.7, g, true);
    CY(0.2, 0.15, 0.3, M('#f3b6a0'), -2.25, 0.4, -0.3, g); SP(0.3, M('#74cc6e'), -2.25, 0.75, -0.3, g, true);
    // fairy lights on rafters
    const pts = [];
    for (let i = 0; i < 14; i++) { const x = -w / 2 + (w * i) / 13; pts.push(x, 0.22 + h + 0.55 + Math.sin(i * 1.3) * 0.08, -0.5 + Math.sin(i) * 0.3); pts.push(x, 0.22 + h + 0.2, -d / 2 + 0.2); pts.push(x, 0.22 + h + 0.2, d / 2 - 0.2); }
    g.add(glowPoints(pts, '#ffd9a0', 0.3, 0.25));
    addLamp(gx, 2.2, gz, '#ffd7a0', 20, 8, 'glass');
    addRoof(gx - w / 2 - 0.2, gz - d / 2 - 0.2, gx + w / 2 + 0.2, gz + d / 2 + 0.2, 3.8);
    // colliders
    colBox(gx - w / 2 - 0.1, gz - d / 2 - 0.1, gx - w / 2 + 0.1, gz + d / 2 + 0.1);
    colBox(gx - w / 2, gz - d / 2 - 0.1, gx + w / 2, gz - d / 2 + 0.1); colBox(gx - w / 2, gz + d / 2 - 0.1, gx + w / 2, gz + d / 2 + 0.1);
    colBox(gx + w / 2 - 0.1, gz - d / 2, gx + w / 2 + 0.1, gz - 0.55); colBox(gx + w / 2 - 0.1, gz + 0.55, gx + w / 2 + 0.1, gz + d / 2);
    colBox(gx - 2.3, gz - 2.2, gx + 0.5, gz - 1.1);   // sofa
    colCirc(gx - 0.5, gz + 0.1, 0.55);               // coffee table
    // sit on the sofa
    G.seats.glassSofa = { x: gx - 0.9, z: gz - 1.55, y: 0.72, h: 0, exit: { x: gx - 0.9, z: gz - 0.3 }, label: 'Cuddle up on the sofa', pose: 'sit' };
    G.seats.glassBean = { x: gx + 1.5, z: gz + 0.8, y: 0.62, h: Math.PI * 0.8, exit: { x: gx + 0.9, z: gz + 0.3 }, label: 'Flop on the beanbag', pose: 'sit' };
    addInteract({ x: gx - 0.9, z: gz - 0.75, r: 1.4, label: () => G.raining ? 'Cuddle up and listen to the rain' : 'Cuddle up on the sofa', act: () => G.sit('glassSofa'), seat: true });
    addInteract({ x: gx + 1.2, z: gz + 0.6, r: 1.1, label: () => 'Flop on the beanbag', act: () => G.sit('glassBean'), seat: true });
  }

  // ---------- fairy light tree ----------
  {
    const { x, z } = LAY.fairy;
    const t = tree(x, z, 1.55, 'blossom');
    const pts = [];
    for (let i = 0; i < 260; i++) {
      const a = R() * 6.28, b = Math.acos(2 * R() - 1), r = 2.1 + R() * 1.1;
      pts.push(x + Math.sin(b) * Math.cos(a) * r, 4.6 + Math.cos(b) * r * 0.85, z + Math.sin(b) * Math.sin(a) * r);
    }
    for (let s = 0; s < 8; s++) { // hanging strings
      const a = (s / 8) * 6.28, r = 1.9 + R() * 0.8;
      for (let k = 0; k < 9; k++) pts.push(x + Math.cos(a) * r, 5.0 - k * 0.32, z + Math.sin(a) * r);
    }
    S.add(glowPoints(pts, '#ffd9a0', 0.27, 0.22));
    addLamp(x, 3.2, z + 1.2, '#ffd7a0', 20, 10, 'fairy');
    // little bench under the tree
    const benchYaw = Math.atan2(-2.6, -1.4); // sitter faces the fairy-light tree
    const bg = GRP(x + 2.6, 0, z + 1.4, S); bg.rotation.y = benchYaw;
    B(1.5, 0.08, 0.5, M('#e9c79f'), 0, 0.5, 0, bg, true); B(1.5, 0.5, 0.06, M('#e9c79f'), 0, 0.8, -0.22, bg, true);
    B(0.08, 0.5, 0.4, M('#fff'), -0.65, 0.25, 0, bg); B(0.08, 0.5, 0.4, M('#fff'), 0.65, 0.25, 0, bg);
    colRect(x + 2.6, z + 1.4, 1.3, 1.1);
    G.seats.bench = { x: x + 2.6, z: z + 1.4, y: 0.62, h: benchYaw, exit: { x: x + 1.2, z: z + 0.7 }, label: 'Sit on the bench', pose: 'sit' };
    addInteract({ x: x + 1.5, z: z + 0.8, r: 1.6, label: () => 'Sit under the fairy lights', act: () => G.sit('bench'), seat: true });
  }

  // ---------- the big tree + tree house ----------
  {
    const T = LAY.tree, y0 = LAY.deckY;
    const g = GRP(T.x, 0, T.z, S);
    const bark = M('#8f6446');
    trunk(g, { h: 8.4, r0: 0.98, r1: 0.5, bend: 0.25 });
    canopy(g, [[0, 9.6, 0, 3.4], [-3, 8.6, 1, 2.6], [3, 9, -1, 2.8], [1.5, 11.2, 0.5, 2.5], [-1.5, 8.2, -3, 2.4], [1, 8.3, 3.2, 2.3], [-3.2, 10, -1.5, 2.2], [3.5, 10.8, 1.5, 2.1], [-0.5, 11.8, -1, 2.0]], { kind: 'green', size: 0.55, density: 0.85 });
    // thick branches
    const b1 = CY(0.14, 0.3, 4.4, bark, 2.8, 5.6, -0.4, g, true, 8); b1.rotation.z = -0.9;
    const b2 = CY(0.14, 0.26, 3.6, bark, -1.7, 6.6, 0.5, g, true, 8); b2.rotation.z = 0.85;
    colCirc(T.x, T.z, T.r);

    // ===== tree house =====
    const th = GRP(0, 0, 0, S);
    const wood = M('#e7c7a2'), woodD = M('#c99a72'), pink = M('#ffd3df');
    const D = { x0: 35.9, x1: 41.3, z0: 37.9, z1: 43.5 }, cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2;
    B(D.x1 - D.x0, 0.2, D.z1 - D.z0, woodD, cx, y0 - 0.1, cz, th, true);
    for (let i = 0; i < 9; i++) B(0.03, 0.02, D.z1 - D.z0, M('#a9794f'), D.x0 + 0.3 + i * 0.6, y0 + 0.005, cz, th);
    // support posts
    [[D.x0 + 0.3, D.z1 - 0.3], [D.x1 - 0.4, D.z1 - 0.3], [D.x0 + 0.3, D.z0 + 0.4]].forEach(([x, z]) => {
      CY(0.11, 0.14, y0, woodD, x, y0 / 2, z, th, true, 8); colCirc(x, z, 0.16);
    });
    const brace = CY(0.07, 0.07, 2.0, woodD, 39.2, y0 - 0.9, 38.4, th, true, 6); brace.rotation.z = 0.7;
    // cabin
    const C = { x0: 36.5, x1: 39.5, z0: 38.5, z1: 41.5 };
    const cabinCol = (x, z) => (x > C.x0 && x < C.x1 && z > C.z0 && z < C.z1) ? '#ffe0ea' : '#e9c9a6';
    const o = { H: 2.3, t: 0.14, y0: y0, parent: th, lvl: 1, col: cabinCol, edge: '#d9b48c', frame: '#ffffff', trim: '#fff' };
    wall('x', C.z0, C.x0, C.x1, [{ a: 37.3, b: 38.7, k: 'win', sill: 0.85, top: 1.75 }], o);               // north window (cosy)
    wall('x', C.z1, C.x0, C.x1, [{ a: 37.4, b: 38.6, k: 'door', top: 2.0 }], o);                          // south wall with door
    wall('z', C.x0, C.z0, C.z1, [{ a: 39.3, b: 40.7, k: 'win', sill: 0.85, top: 1.75 }], o);               // west window (fairy)
    wall('z', C.x1, C.z0, C.z1, [], o);                                                                     // east wall
    // pitched roof
    const rg = GRP((C.x0 + C.x1) / 2, y0 + 2.3, (C.z0 + C.z1) / 2, th);
    const rw = 3.9, rd = 2.0;
    for (const sz of [-1, 1]) { const p = B(rw, 0.1, rd, M('#f7a8c2'), 0, 0.5, sz * 1.05, rg, true); p.rotation.x = sz * 0.5; }
    B(rw, 0.1, 0.15, M('#fff'), 0, 1.0, 0, rg);
    const gab = new THREE.Shape(); gab.moveTo(-1.5, 0); gab.lineTo(1.5, 0); gab.lineTo(0, 0.95); gab.lineTo(-1.5, 0);
    for (const sx of [-1, 1]) { const m = mk(new THREE.ShapeGeometry(gab), wood, sx * 1.5, 0, 0, rg); m.rotation.y = Math.PI / 2 * sx; }
    addRoof(C.x0 - 0.3, C.z0 - 0.4, C.x1 + 0.3, C.z1 + 0.4, y0 + 3.3);
    // interior: cosy window seat, cushions, lantern
    const fl = PLN(3, 3, MT(rep(TX.carpet('#ffe7ef'), 2, 2)), (C.x0 + C.x1) / 2, y0 + 0.02, (C.z0 + C.z1) / 2, th);
    RB(1.4, 0.4, 0.5, 0.1, M('#f7c8d8'), 38.0, y0 + 0.25, 38.85, th, true);
    RB(0.4, 0.3, 0.12, 0.05, M('#fff1c9'), 37.5, y0 + 0.55, 38.7, th); RB(0.4, 0.3, 0.12, 0.05, M('#c9b6f2'), 38.5, y0 + 0.55, 38.7, th);
    SP(0.42, M('#ffd6a5'), 36.95, y0 + 0.28, 40.9, th, true, 1, 0.7, 1);
    SP(0.36, M('#c9e7ff'), 38.9, y0 + 0.24, 40.9, th, true, 1, 0.7, 1);
    CY(0.14, 0.14, 0.3, lampMat('#ffd9a0', 0.5, 0.8), 38.2, y0 + 1.95, 40.0, th);
    CY(0.02, 0.02, 0.4, M('#555'), 38.2, y0 + 2.2, 40.0, th);
    // fairy light window (west) + eave string
    const fp = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; fp.push(36.45, y0 + 0.85 + t * 0.9, 39.3 + 0.0); fp.push(36.45, y0 + 0.85 + t * 0.9, 40.7); }
    for (let i = 0; i <= 8; i++) { const t = i / 8; fp.push(36.45, y0 + 0.85 + (i % 2) * 0.0, 39.3 + t * 1.4); fp.push(36.45, y0 + 1.75, 39.3 + t * 1.4); }
    for (let i = 0; i <= 26; i++) { const t = i / 26; fp.push(C.x0 - 0.2 + t * 3.4, y0 + 2.28 - Math.sin(t * 6.28 * 2) * 0.05, C.z1 + 0.18); }
    for (let i = 0; i <= 16; i++) { const t = i / 16; fp.push(C.x0 - 0.2, y0 + 2.28 - Math.sin(t * 6.28 * 2) * 0.05, C.z0 + t * 3.1); }
    th.add(glowPoints(fp, '#ffd9a0', 0.22, 0.25));
    addLamp(38.0, y0 + 1.7, 40.0, '#ffd7a0', 16, 6.5, 'treehouse');
    // railings on deck (level 1 colliders)
    const rail = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.45));
      for (let i = 0; i <= n; i++) CY(0.03, 0.03, 1.0, wood, x0 + (x1 - x0) * i / n, y0 + 0.5, z0 + (z1 - z0) * i / n, th, false, 6);
      const mid = [(x0 + x1) / 2, (z0 + z1) / 2];
      const horiz = B(Math.abs(x1 - x0) > 0.01 ? len : 0.07, 0.07, Math.abs(z1 - z0) > 0.01 ? len : 0.07, wood, mid[0], y0 + 1.0, mid[1], th, true);
      colBox(Math.min(x0, x1) - 0.05, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, Math.max(z0, z1) + 0.05, 1);
    };
    rail(D.x0 + 0.05, D.z0 + 0.05, D.x1 - 0.05, D.z0 + 0.05);
    rail(D.x0 + 0.05, D.z0 + 0.05, D.x0 + 0.05, D.z1 - 0.05);
    rail(D.x1 - 0.05, D.z0 + 0.05, D.x1 - 0.05, D.z1 - 0.05);
    rail(D.x0 + 0.05, D.z1 - 0.05, 36.55, D.z1 - 0.05);
    rail(37.75, D.z1 - 0.05, D.x1 - 0.05, D.z1 - 0.05);
    colCirc(T.x, T.z, T.r, 1);
    // bunting flags
    for (let i = 0; i < 9; i++) { const fx = D.x0 + 0.4 + i * 0.55; const fl2 = mk(new THREE.ConeGeometry(0.12, 0.22, 3), M(['#ff9ec5', '#ffe27a', '#9fd8ff', '#c9a7ff'][i % 4]), fx, y0 + 0.88 - Math.sin(i / 8 * Math.PI) * 0.06, D.z1 - 0.05, th); fl2.rotation.x = Math.PI; }
    // ladder
    const L = LAY.ladder, lg = GRP(L.x, 0, 0, th);
    const lenL = Math.hypot(y0, L.zBot - L.zTop), ang = Math.atan2(L.zBot - L.zTop, y0);
    for (const sx of [-0.32, 0.32]) {
      const rail2 = B(0.07, lenL + 0.2, 0.07, woodD, sx, y0 / 2, (L.zBot + L.zTop) / 2, lg, true);
      rail2.rotation.x = -ang;
    }
    for (let i = 0; i <= 9; i++) {
      const t = i / 9; B(0.7, 0.05, 0.07, wood, 0, 0.25 + t * (y0 - 0.45), L.zBot + (L.zTop - L.zBot) * (0.1 + t * 0.9), lg, true);
    }
    // swing hanging from the thick east branch
    const sw = GRP(43.4, 5.2, 41.5, S);
    const brA = CY(0.12, 0.2, 4.6, bark, 41.9, 5.7, 40.2, S, true, 8); brA.rotation.z = -1.35; brA.rotation.x = 0.0; brA.position.set(42.1, 5.9, 40.6);
    const swp = GRP(0, 0, 0, sw);
    CY(0.015, 0.015, 3.6, M('#c9a37a'), -0.4, -1.8, 0, swp, false, 5); CY(0.015, 0.015, 3.6, M('#c9a37a'), 0.4, -1.8, 0, swp, false, 5);
    RB(0.95, 0.07, 0.4, 0.03, M('#ffbfd3'), 0, -3.6, 0, swp, true);
    G.swingGarden = swp;
    G.seats.gardenSwing = { node: swp, off: { x: 0, y: -3.6 + 0.4, z: 0 }, y: 0.55, h: Math.PI / 2, exit: { x: 43.4, z: 43.2 }, label: 'Swing on the tree swing', pose: 'sit', swing: true };
    addInteract({ x: 43.4, z: 42.7, r: 1.3, label: () => 'Hop on the tree swing', act: () => G.sit('gardenSwing'), seat: true });
    // interactions for ladder
    addInteract({ x: L.x, z: L.zBot + 0.4, r: 1.3, label: () => 'Climb up the ladder', act: () => G.climb(true), lvl: 0 });
    addInteract({ x: L.x, z: L.zTop - 0.4, r: 1.3, label: () => 'Climb down', act: () => G.climb(false), lvl: 1 });
    // sit by cosy window
    G.seats.windowSeat = { x: 38.0, z: 39.05, y: LAY.deckY + 0.68, h: 0, exit: { x: 38.0, z: 40.4 }, label: 'Sit by the cosy window', pose: 'sit', lvl: 1 };
    addInteract({ x: 38.0, z: 39.8, r: 1.0, label: () => 'Sit by the cosy window', act: () => G.sit('windowSeat'), lvl: 1, seat: true });
    colBox(37.3, 38.6, 38.7, 39.15, 1);
  }

  // ---------- little garden lamps ----------
  [[24.2, 33], [27.8, 33], [24.2, 40], [27.8, 40], [23, 48], [29, 48]].forEach(([x, z]) => {
    CY(0.04, 0.05, 1.0, M('#4a4f5a'), x, 0.5, z, S, false, 8); SP(0.12, lampMat('#ffe9b8', 0.25, 1.0), x, 1.05, z, S);
    S.add(glowPoints([x, 1.05, z], '#ffd9a0', 0.9, 0.0));
  });
  addLamp(26, 2.2, 36, '#ffdca8', 12, 9, 'path'); addLamp(26, 2.2, 48, '#ffdca8', 12, 9, 'drive');

  // ---------- perches / spots for animals ----------
  G.perches = [
    [LAY.tree.x - 3, 8.2, LAY.tree.z], [LAY.tree.x + 1.5, 10.8, LAY.tree.z - 1], [LAY.tree.x + 3.5, 6.8, LAY.tree.z + 1.5],
    [LAY.fairy.x - 1, 5.2, LAY.fairy.z], [LAY.fairy.x + 1.4, 4.3, LAY.fairy.z + 1], [LAY.fairy.x, 5.8, LAY.fairy.z - 1.2],
    [23.7, 3.1, 56], [28.3, 3.1, 56], [26, 3.3, 45], [12, 4.5, 38.4], [11.3, 2.95, 52], [38.7, 2.95, 52], [25, 3.6, 28], [14, 3.2, 28.2],
  ];
  G.flowerSpots = [[26, 33], [26, 38], [18, 48], [34, 47], [26, 50], [7, 12], [45, 22.5], [10, 29.7], [35, 29.7], [6, 25], [46, 26], [6, 34], [46, 34]];
  finishBushes();
  buildGrass(S, (x, z) => {
    if (x > 7.6 && x < 41.8 && z > 6.6 && z < 31.2) return false;
    if (x > LAY.gym.x0 - 0.4 && x < LAY.gym.x1 + 0.4 && z > LAY.gym.z0 - 0.4 && z < LAY.gym.z1 + 0.4) return false;
    if (x > LAY.garage.x0 - 0.6 && x < LAY.garage.x1 + 0.6 && z > LAY.garage.z0 - 0.6 && z < LAY.garage.z1 + 0.6) return false;
    if (Math.abs(x - 26) < 2.6 && z > 45) return false;
    if (Math.abs(x - 26) < 1.9 && z > 29 && z < 42) return false;
    if (Math.hypot(x - 26, z - 45) < 6.8) return false;
    if (x > 10.6 && x < 41.4 && z > 49.8 && z < 54.4 && !(x > 24 && x < 28)) return false;
    if (x > 7.8 && x < 16.2 && z > 35.2 && z < 41.8) return false;
    if (x > 34.8 && x < 42.2 && z > 37.2 && z < 44.2) return false;
    return true;
  });
  buildPetals(S);
  inst.bush.count = inst.nb; inst.head.count = inst.nf; inst.stem.count = inst.nf;
  inst.bush.instanceMatrix.needsUpdate = true; inst.head.instanceMatrix.needsUpdate = true; inst.stem.instanceMatrix.needsUpdate = true;
  if (inst.bush.instanceColor) inst.bush.instanceColor.needsUpdate = true;
  if (inst.head.instanceColor) inst.head.instanceColor.needsUpdate = true;
}
