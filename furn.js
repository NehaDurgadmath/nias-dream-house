import {
  THREE, G, M, MT, B, RB, CY, SP, CAP, PLN, GRP, mk, TX, rep, rng, ctex, glass, lampMat,
  colBox, colRect, colCirc, glowPoints, addLamp, addInteract,
} from './util.js';
import { makeScreen, TV_CH, drawGame } from './screens.js';

const W = '#ffffff';
function plant(x, z, s, p, pot = '#f3b6a0', leaf = '#5eb55e') {
  const g = GRP(x, 0, z, p);
  CY(0.22 * s, 0.16 * s, 0.34 * s, M(pot), 0, 0.17 * s, 0, g, true, 14);
  CY(0.2 * s, 0.2 * s, 0.03 * s, M('#4a3426'), 0, 0.33 * s, 0, g, false, 12);
  const m1 = M(leaf), m2 = M(new THREE.Color(leaf).offsetHSL(0.0, 0.0, -0.1).getStyle());
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, tilt = 0.28 + 0.55 * (((i * 37) % 10) / 10), h = 0.62 + 0.32 * (((i * 13) % 7) / 7);
    const lf = SP(0.1 * s, i % 2 ? m1 : m2, 0, 0, 0, g, false, 1, 3.4, 0.22, 8);
    lf.position.set(Math.cos(a) * 0.07 * s, h * s * 0.75, Math.sin(a) * 0.07 * s); lf.rotation.set(Math.sin(a) * tilt, a, -Math.cos(a) * tilt);
    lf.position.x += Math.cos(a) * tilt * 0.12 * s; lf.position.z += Math.sin(a) * tilt * 0.12 * s;
  }
  return g;
}
function pendant(x, y, z, p, col = '#ffe8c0') {
  CY(0.01, 0.01, 3 - y, M('#555'), x, (3 + y) / 2, z, p, false, 4);
  const s = CY(0.1, 0.28, 0.3, lampMat(col, 0.45, 0.9), x, y, z, p, false, 16);
  return s;
}
function bookRow(x, y, z, n, p, axisZ = false, h = 0.28) {
  const cols = ['#ff9ec5', '#9fd8ff', '#ffe27a', '#b9e5b0', '#c9a7ff', '#ffb38a', '#fff'];
  for (let i = 0; i < n; i++) {
    const w = 0.05 + ((i * 7) % 5) * 0.012, hh = h - 0.03 + ((i * 3) % 4) * 0.025;
    const c = M(cols[(i * 5 + (x * 3 | 0)) % cols.length]);
    if (axisZ) B(0.2, hh, w, c, x, y + hh / 2, z + i * 0.065, p, false); else B(w, hh, 0.2, c, x + i * 0.065, y + hh / 2, z, p, false);
  }
}

export function buildFurniture() {
  const S = G.scene, H = GRP(0, 0.1, 0, S);
  const white = M(W), cream = M('#fff6ee');
  const pinkD = M('#f6a9c3'), pinkL = M('#ffd3df'), lilac = M('#d9c8f5'), mint = M('#cfeee6'), butter = M('#fff0c0');
  const chrome = M('#e8edf3', { type: 'phong', shininess: 120, specular: 0xffffff });
  const gold = M('#e8c36a', { type: 'phong', shininess: 80, specular: 0xffeeaa });
  const mirrorM = M('#dff2ff', { type: 'phong', shininess: 130, specular: 0xffffff });

  // =============== BEDROOM ===============
  {
    const g = GRP(14.2, 0, 20.5, H);
    RB(3.9, 0.34, 4.4, 0.1, cream, 0, 0.3, 0, g, true);
    RB(3.7, 0.3, 4.2, 0.14, white, 0, 0.62, 0, g, true);
    RB(3.74, 0.12, 2.9, 0.05, M('#ffc2d6'), 0, 0.81, 0.65, g);
    RB(3.76, 0.17, 0.55, 0.07, M('#ffe0ea'), 0, 0.84, -0.78, g);
    [[-1.0, -1.6], [1.0, -1.6]].forEach(([x, z]) => RB(1.25, 0.24, 0.62, 0.11, white, x, 0.9, z, g, true));
    RB(0.7, 0.26, 0.2, 0.1, M('#ff8fb3'), 0, 1.0, -1.15, g).rotation.z = 0.2;
    RB(0.5, 0.26, 0.2, 0.1, M('#c9b6f2'), 0.9, 0.98, -1.15, g).rotation.z = -0.2;
    RB(4.0, 1.5, 0.2, 0.1, pinkD, 0, 0.95, -2.3, g, true);
    for (let i = -2; i <= 2; i++) SP(0.42, pinkD, i * 0.78, 1.7, -2.3, g, true, 1, 0.6, 0.45);
    const bear = GRP(1.4, 0.95, 0.9, g); SP(0.2, M('#d9a77b'), 0, 0.12, 0, bear, false, 1, 1, 0.9); SP(0.14, M('#d9a77b'), 0, 0.4, 0, bear); SP(0.05, M('#d9a77b'), -0.1, 0.52, 0, bear); SP(0.05, M('#d9a77b'), 0.1, 0.52, 0, bear);
    colRect(14.2, 20.5, 3.95, 4.45);
    // nightstands + lamps
    [[11.6], [16.8]].forEach(([x]) => {
      RB(0.65, 0.58, 0.5, 0.08, white, x, 0.29, 18.45, H, true);
      CY(0.03, 0.05, 0.3, M('#e8c36a'), x, 0.73, 18.45, H); CY(0.14, 0.2, 0.22, lampMat('#ffe6bd', 0.4, 0.9), x, 0.99, 18.45, H);
      colRect(x, 18.45, 0.7, 0.55);
    });
    addLamp(11.6, 1.3, 18.8, '#ffdca8', 5, 5, 'bedlampL');
    // fairy-light curtain over the headboard
    const pts = [];
    for (let s = 0; s < 9; s++) for (let k = 0; k < 9; k++) pts.push(11.3 + s * 0.74, 2.9 - k * 0.2 - (s % 2) * 0.1, 18.2);
    S.add(glowPoints(pts, '#ffd9a0', 0.2, 0.25));
    // dressing table + mirror
    const dt = GRP(9.75, 0, 20.1, H);
    B(0.6, 0.07, 2.1, white, 0, 0.78, 0, dt, true);
    RB(0.5, 0.7, 0.55, 0.05, pinkL, 0, 0.38, -0.7, dt, true); RB(0.5, 0.7, 0.55, 0.05, pinkL, 0, 0.38, 0.7, dt, true);
    [[-0.75], [0.75]].forEach(([z]) => SP(0.03, gold, 0.26, 0.55, z, dt));
    const mr = CY(0.58, 0.58, 0.05, mirrorM, -0.42, 1.7, 0, dt); mr.rotation.z = Math.PI / 2;
    const ring = mk(new THREE.TorusGeometry(0.6, 0.04, 8, 36), gold, -0.4, 1.7, 0, dt); ring.rotation.y = Math.PI / 2;
    const bp = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; bp.push(9.4, 0.1 + 1.7 + Math.sin(a) * 0.72, 20.1 + Math.cos(a) * 0.72); }
    S.add(glowPoints(bp, '#fff0c8', 0.18, 0.5));
    [['#ff8fb3', 0.18], ['#9fd8ff', 0.14], ['#ffe27a', 0.2], ['#c9a7ff', 0.12]].forEach(([c, h], i) => { CY(0.04, 0.045, h, glass(c, 0.8), 0.1, 0.82 + h / 2, -0.7 + i * 0.35, dt); });
    B(0.2, 0.03, 0.3, M('#ff6b9d'), 0.05, 0.83, 0.6, dt);
    CY(0.22, 0.22, 0.45, M('#f6a9c3'), 1.15, 0.22, 0, dt, true, 16).position.set(0.85, 0.22, 0);
    colRect(9.8, 20.1, 0.65, 2.15); colCirc(10.6, 20.1, 0.26);
    G.seats.dressTable = { x: 10.6, z: 20.1, y: 0.1 + 0.52, h: -Math.PI / 2, exit: { x: 11.6, z: 21.0 }, label: 'Do your hair at the mirror', pose: 'sit' };
    addInteract({ x: 10.9, z: 20.1, r: 1.1, label: () => 'Do your hair at the mirror', act: () => G.openWardrobe('hair'), seat: false });
    // armchair + side table by the window
    const ac = GRP(10.5, 0, 24.5, H); ac.rotation.y = -Math.PI / 2 + 0.5;
    RB(1.0, 0.42, 0.95, 0.15, pinkL, 0, 0.3, 0, ac, true); RB(1.0, 0.8, 0.28, 0.14, pinkL, 0, 0.7, -0.42, ac, true);
    RB(0.22, 0.55, 0.9, 0.1, pinkD, -0.5, 0.5, 0, ac, true); RB(0.22, 0.55, 0.9, 0.1, pinkD, 0.5, 0.5, 0, ac, true); RB(0.7, 0.14, 0.6, 0.06, M('#fff1c9'), 0, 0.55, 0.06, ac);
    colRect(10.5, 24.5, 1.1, 1.1);
    CY(0.28, 0.28, 0.5, white, 10.2, 0.25, 26.6, H, true, 16); CY(0.07, 0.07, 0.1, M('#ff9ec5'), 10.2, 0.55, 26.6, H); colCirc(10.2, 26.6, 0.3);
    plant(20.3, 19.2, 1.2, H); colCirc(20.3, 19.2, 0.3);
    plant(10.3, 27.2, 1.0, H, '#fff', '#74cc6e'); colCirc(10.3, 27.2, 0.28);
    // curtains
    const cm = M('#ffffff', { transparent: true, opacity: 0.75, side: THREE.DoubleSide });
    B(0.9, 2.6, 0.05, cm, 13.4, 1.45, 27.8, H); B(0.9, 2.6, 0.05, cm, 20.4, 1.45, 27.8, H); CY(0.025, 0.025, 7.8, gold, 16.9, 2.8, 27.8, H).rotation.z = Math.PI / 2;
    // rug
    const rug = mk(new THREE.CircleGeometry(2.3, 48), MT(rep(TX.carpet('#ffd6e2'), 3, 3)), 0, 0.012, 0, H); rug.rotation.x = -Math.PI / 2; rug.position.set(14.8, 0.012, 24.4);
    const rug2 = mk(new THREE.CircleGeometry(1.4, 48), MT(rep(TX.carpet('#fff4d6'), 2, 2)), 14.8, 0.016, 24.4, H); rug2.rotation.x = -Math.PI / 2;
    // cat basket
    const cb = GRP(19.3, 0, 26.4, H);
    mk(new THREE.CylinderGeometry(0.5, 0.42, 0.3, 24, 1, true), M('#c99a6b', { side: THREE.DoubleSide }), 0, 0.15, 0, cb, true);
    CY(0.42, 0.42, 0.04, M('#c99a6b'), 0, 0.03, 0, cb); CY(0.4, 0.4, 0.08, M('#ffc2d6'), 0, 0.1, 0, cb);
    const rim = mk(new THREE.TorusGeometry(0.5, 0.04, 8, 28), M('#b78556'), 0, 0.3, 0, cb); rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; B(0.02, 0.28, 0.02, M('#a97a4e'), Math.cos(a) * 0.46, 0.15, Math.sin(a) * 0.46, cb); }
    colCirc(19.3, 26.4, 0.5);
    G.catBasket = { x: 19.3, z: 26.4, y: 0.1 + 0.2 };
    // bed seat
    G.seats.bed = { x: 14.2, z: 22.5, y: 0.1 + 0.98, h: 0, exit: { x: 14.2, z: 23.6 }, label: 'Sit on your bed', pose: 'sit' };
    addInteract({ x: 14.2, z: 23.1, r: 1.5, label: () => 'Sit on your bed', act: () => G.sit('bed'), seat: true });
    // wall frames
    [[9.15, 1.9, 24.0], [9.15, 1.9, 25.4]].forEach(([x, y, z]) => { B(0.04, 0.5, 0.4, white, x + 0.02, y, z, H); B(0.03, 0.4, 0.3, M(['#ffb3cf', '#bfe3ff'][z > 24.5 ? 1 : 0]), x + 0.045, y, z, H); });
  }

  // =============== DRESSING ROOM ===============
  {
    // closet wall (west)
    const g = GRP(9.5, 0, 12.4, H);
    const car = M('#fff5f8');
    B(0.04, 2.55, 6.6, car, -0.38, 1.27, 0, g, true); B(0.8, 0.05, 6.6, car, 0, 2.55, 0, g, true); B(0.8, 0.1, 6.6, pinkL, 0, 0.05, 0, g);
    for (let i = 0; i < 4; i++) B(0.8, 2.5, 0.04, car, 0, 1.27, -3.3 + i * 2.2, g, true);
    for (let s = 0; s < 3; s++) {
      const zc = -2.2 + s * 2.2;
      B(0.8, 0.03, 2.15, car, 0, 2.15, zc, g); B(0.8, 0.03, 2.15, car, 0, 0.6, zc, g);
      const rail = CY(0.015, 0.015, 2.1, chrome, 0.05, 1.95, zc, g, false, 6); rail.rotation.x = Math.PI / 2;
    }
    const dressCols = ['#ff9ec5', '#ffd1e0', '#fff', '#c9a7ff', '#ffe27a', '#9fd8ff', '#ff8fa3', '#b9e5b0', '#111', '#ffb38a', '#e8c8ff', '#ff5c5c'];
    let k = 0;
    for (let s = 0; s < 3; s++) {
      const zc = -2.2 + s * 2.2;
      for (let i = 0; i < 9; i++) {
        const len = s === 2 ? 0.55 : 0.55 + ((i * 3) % 4) * 0.15, c = dressCols[k++ % dressCols.length];
        B(0.05, len, 0.3, M(c), 0.05, 1.95 - len / 2 - 0.02, zc - 0.9 + i * 0.225, g);
      }
      // folded stacks on lower shelf and top
      for (let i = 0; i < 4; i++) B(0.45, 0.07, 0.4, M(dressCols[(k + i * 2) % dressCols.length]), 0.1, 0.64 + i * 0.07, zc - 0.5 + (i % 2) * 0.5, g);
      for (let i = 0; i < 3; i++) B(0.45, 0.07, 0.4, M(dressCols[(k + i * 5) % dressCols.length]), 0.1, 2.2 + i * 0.07, zc + 0.3, g);
    }
    // handbags on the lowest shelf (south section)
    colBox(9.1, 8.9, 9.9, 15.7);
    // shoe rack on the north wall
    const sr = GRP(12.0, 0, 8.55, H);
    B(4.2, 0.05, 0.6, white, 0, 0.05, 0, sr); B(4.2, 1.0, 0.04, white, 0, 0.55, -0.29, sr);
    for (let t = 0; t < 3; t++) B(4.2, 0.04, 0.6, white, 0, 0.3 + t * 0.3, 0, sr, true);
    colBox(9.9, 8.1, 14.1, 8.9);
    const soles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.025, 0.28), new THREE.MeshLambertMaterial({ color: 0xffffff }), 40);
    const straps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.03, 0.1), new THREE.MeshLambertMaterial({ color: 0xffffff }), 40);
    const dm = new THREE.Object3D(); let n = 0; const sc = ['#ff9ec5', '#fff', '#d9a77b', '#ffe27a', '#c9a7ff', '#9fd8ff', '#ff8fa3', '#222'];
    for (let t = 0; t < 3 && n < 40; t++) for (let i = 0; i < 12 && n < 40; i++) {
      const x = -1.9 + i * 0.34 + (i % 2) * 0.0, y = 0.34 + t * 0.3 - 0.0, z = 0.0;
      dm.position.set(12.0 + x, 0.1 + y, 8.55 + z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); soles.setMatrixAt(n, dm.matrix); soles.setColorAt(n, new THREE.Color('#f6f1ec'));
      dm.position.set(12.0 + x, 0.1 + y + 0.025, 8.55 + z - 0.04); dm.updateMatrix(); straps.setMatrixAt(n, dm.matrix); straps.setColorAt(n, new THREE.Color(sc[(i + t * 3) % sc.length])); n++;
    }
    soles.count = straps.count = n; S.add(soles); S.add(straps);
    // bag shelves on the east wall
    const bs = GRP(14.2, 0, 15.4, H);
    B(0.4, 0.05, 4.3, white, 0, 0.05, 0, bs); B(0.04, 2.3, 4.3, white, 0.19, 1.15, 0, bs, true);
    for (let t = 0; t < 4; t++) B(0.4, 0.04, 4.3, white, 0, 0.55 + t * 0.55, 0, bs);
    colBox(13.95, 13.2, 14.4, 17.7);
    const bagCols = ['#ff9ec5', '#222', '#d9a77b', '#c9a7ff', '#ffe27a', '#fff', '#9fd8ff', '#ff5c8a'];
    let bi = 0;
    for (let t = 0; t < 4; t++) for (let i = 0; i < 3; i++) {
      const bg = GRP(0, 0.59 + t * 0.55, -1.4 + i * 1.3, bs), c = M(bagCols[bi++ % bagCols.length]);
      RB(0.28, 0.26 + (i % 2) * 0.06, 0.38, 0.06, c, 0, 0.14, 0, bg, true);
      const h = mk(new THREE.TorusGeometry(0.09, 0.012, 6, 14, Math.PI), gold, 0, 0.3 + (i % 2) * 0.06, 0, bg); h.rotation.y = Math.PI / 2;
    }
    // ottoman, standing mirror
    CY(0.45, 0.45, 0.4, pinkD, 11.8, 0.2, 13.2, H, true, 20); CY(0.42, 0.42, 0.06, M('#ffd3df'), 11.8, 0.43, 13.2, H); colCirc(11.8, 13.2, 0.46);
    const sm = GRP(13.4, 0, 17.85, H);
    B(1.1, 2.1, 0.05, gold, 0, 1.1, 0, sm); B(0.95, 1.95, 0.02, mirrorM, 0, 1.1, -0.03, sm);
    const rg = mk(new THREE.CircleGeometry(1.0, 36), MT(rep(TX.carpet('#f1e4ff'), 2, 2)), 11.8, 0.014, 13.3, H); rg.rotation.x = -Math.PI / 2;
    // wardrobe interact
    addInteract({ x: 11.0, z: 12.3, r: 2.6, label: () => 'Open your wardrobe', act: () => G.openWardrobe('outfit') });
    pendant(11.8, 2.45, 13.2, H, '#ffe0f0');
  }

  // =============== BATHROOM ===============
  {
    const tub = GRP(20.0, 0, 9.9, H);
    RB(1.6, 0.62, 2.9, 0.3, white, 0, 0.31, 0, tub, true);
    RB(1.3, 0.1, 2.6, 0.25, M('#bfeaf7', { transparent: true, opacity: 0.85 }), 0, 0.55, 0, tub);
    for (let i = 0; i < 14; i++) SP(0.1 + (i % 3) * 0.04, M('#ffffff', { transparent: true, opacity: 0.9 }), -0.4 + (i * 0.37) % 0.8, 0.62, -1.0 + (i * 0.43) % 2.0, tub);
    SP(0.1, M('#ffe27a'), 0.2, 0.68, -0.6, tub); SP(0.06, M('#ffe27a'), 0.2, 0.78, -0.55, tub);
    CY(0.03, 0.03, 0.35, chrome, 0, 0.85, -1.35, tub); B(0.07, 0.05, 0.28, chrome, 0, 1.0, -1.25, tub);
    colRect(20.0, 9.9, 1.65, 2.95);
    // shower corner
    const sh = GRP(15.7, 0, 9.3, H);
    B(2.0, 0.08, 2.0, M('#e8f4f6'), 0, 0.04, 0, sh);
    B(0.03, 2.2, 2.0, glass('#cfeeff', 0.25), 1.0, 1.15, 0, sh); B(2.0, 2.2, 0.03, glass('#cfeeff', 0.25), 0, 1.15, 1.0, sh);
    CY(0.015, 0.015, 0.4, chrome, -0.9, 2.1, -0.9, sh); CY(0.14, 0.14, 0.03, chrome, -0.7, 2.28, -0.9, sh).rotation.z = 0.5;
    B(0.04, 1.6, 0.04, chrome, -0.95, 1.2, -0.95, sh);
    colBox(14.7, 8.3, 16.8, 10.4);
    // toilet
    const tl = GRP(17.9, 0, 8.7, H);
    RB(0.5, 0.42, 0.6, 0.16, white, 0, 0.21, 0.1, tl, true); RB(0.55, 0.5, 0.2, 0.06, white, 0, 0.62, -0.2, tl, true); CY(0.2, 0.2, 0.04, M('#ffd3df'), 0, 0.44, 0.15, tl); B(0.06, 0.04, 0.06, chrome, 0.12, 0.9, -0.2, tl);
    colRect(17.9, 8.7, 0.6, 0.9);
    // vanity
    const vn = GRP(16.4, 0, 17.4, H);
    RB(2.0, 0.85, 0.8, 0.05, pinkL, 0, 0.43, 0, vn, true); B(2.1, 0.05, 0.9, white, 0, 0.88, 0, vn);
    mk(new THREE.SphereGeometry(0.22, 18, 10, 0, 6.3, 0, 1.4), white, 0, 0.88, 0, vn).scale.set(1, 0.5, 0.8);
    CY(0.02, 0.02, 0.28, chrome, 0, 1.0, 0.25, vn); B(0.04, 0.04, 0.18, chrome, 0, 1.13, 0.17, vn);
    RB(1.4, 1.1, 0.04, 0.08, mirrorM, 0, 1.55, 0.42, vn); RB(1.5, 1.2, 0.03, 0.08, gold, 0, 1.55, 0.44, vn);
    colRect(16.4, 17.4, 2.05, 0.85);
    CY(0.05, 0.05, 0.16, M('#ff9ec5'), -0.7, 0.98, 0.1, vn); CY(0.05, 0.05, 0.12, M('#9fd8ff'), 0.7, 0.96, 0.1, vn);
    // mat, towels, plant
    const mat = RB(1.0, 0.03, 0.6, 0.015, M('#ffd1e0'), 18.8, 0.015, 16.7, H);
    B(0.05, 0.9, 0.6, M('#bfe3ff'), 14.7, 1.3, 15.6, H); B(0.05, 0.9, 0.6, M('#ffd1e0'), 14.7, 1.3, 16.35, H); B(0.05, 0.05, 1.5, chrome, 14.62, 1.8, 16.0, H);
    plant(20.3, 12.8, 1.0, H, '#fff', '#78d076'); colCirc(20.3, 12.8, 0.28);
    addInteract({ x: 18.5, z: 11.2, r: 1.5, label: () => 'Take a bubble bath', act: () => G.toast('Bubble bath time... so relaxing 🛁✨') });
    pendant(17.7, 2.45, 13.5, H, '#e8fbff');
  }

  // =============== KITCHEN ===============
  {
    const canTex = ctex(64, 128, (g, w, h) => {
      g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#7dff3a'; for (let i = 0; i < 3; i++) { g.save(); g.translate(12 + i * 18, 20); g.rotate(0.12); g.fillRect(0, 0, 8, 80); g.restore(); }
      g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    }, 1, 1);
    const canMat = [MT(canTex), M('#bfbfbf'), M('#bfbfbf')];
    G.canMat = canMat;
    // fridge
    const fg = GRP(22.4, 0, 8.65, H);
    const fb = M('#e6f6f2'), fi = M('#f7fffd');
    B(0.06, 2.3, 0.9, fb, -0.97, 1.15, 0, fg, true); B(0.06, 2.3, 0.9, fb, 0.97, 1.15, 0, fg, true);
    B(2.0, 2.3, 0.05, fi, 0, 1.15, -0.42, fg, true); B(2.0, 0.08, 0.9, fb, 0, 2.28, 0, fg, true); B(2.0, 0.08, 0.9, fb, 0, 0.1, 0, fg, true);
    for (let s = 0; s < 4; s++) B(1.9, 0.03, 0.8, M('#dff3ee', { transparent: true, opacity: 0.9 }), 0, 0.55 + s * 0.55, 0.0, fg);
    const cans = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 12), canMat, 140);
    const dm = new THREE.Object3D(); let n = 0;
    for (let s = 0; s < 4; s++) for (let r = 0; r < 3; r++) for (let i = 0; i < 12 && n < 140; i++) { dm.position.set(22.4 - 0.85 + i * 0.155, 0.1 + 0.55 + s * 0.55 + 0.075, 8.65 - 0.25 + r * 0.17); dm.updateMatrix(); cans.setMatrixAt(n++, dm.matrix); }
    cans.count = n; S.add(cans);
    // leaves
    const mkLeaf = (side) => {
      const h = GRP(side * 0.99, 0, 0.45, fg);
      const l = GRP(0, 0, 0, h);
      RB(0.97, 2.25, 0.1, 0.05, fb, -side * 0.49, 1.15, 0.05, l, true);
      RB(0.05, 0.9, 0.06, 0.02, chrome, -side * 0.9, 1.2, 0.14, l);
      return h;
    };
    const fl = mkLeaf(-1), fr = mkLeaf(1);
    const fs = { a: 0, t: 0 }; G.fridge = fs;
    G.upd.push((dt) => { fs.a += (fs.t - fs.a) * (1 - Math.exp(-6 * dt)); fl.rotation.y = fs.a * 1.8; fr.rotation.y = -fs.a * 1.8; });
    colRect(22.4, 8.7, 2.1, 1.1);
    // counters
    const cab = (cx, w, c = white) => { RB(w, 0.85, 0.75, 0.03, c, cx, 0.425, 8.5, H, true); RB(w + 0.05, 0.06, 0.82, 0.02, M('#fbe6ee'), cx, 0.88, 8.5, H, true); };
    cab(24.4, 1.0); cab(26.7 - 0.0, 1.6, mint); cab(28.0 + 0.4 - 0.0, 0.8); cab(30.1, 1.9, pinkL);
    // (using H for positions: cab places at z=8.5 inside group H)
    colBox(23.9, 8.1, 31, 8.95);
    // stove
    const st = GRP(25.7, 0.9, 8.55, H);
    B(1.2, 0.03, 0.62, M('#2b2b30'), 0, 0.03, 0, st);
    [[-0.3, -0.15], [0.3, -0.15], [-0.3, 0.17], [0.3, 0.17]].forEach(([x, z]) => CY(0.11, 0.11, 0.025, M('#555'), x, 0.06, z, st));
    RB(1.5, 0.38, 0.62, 0.1, pinkL, 0, 1.7, -0.02, st); B(0.35, 0.9, 0.3, chrome, 0, 2.2, -0.05, st);
    G.stove = { x: 25.7, z: 9.5 };
    // sink under window
    const sk = GRP(27.5, 0.9, 8.55, H);
    B(1.2, 0.03, 0.55, chrome, 0, 0.03, 0, sk); CY(0.02, 0.02, 0.3, chrome, 0.0, 0.2, -0.2, sk); B(0.03, 0.03, 0.2, chrome, 0, 0.35, -0.12, sk);
    // juice bar + sign
    const jb = GRP(30.0, 0.9, 8.6, H);
    CY(0.12, 0.14, 0.3, glass('#ffd0a0', 0.55), -0.4, 0.17, 0.0, jb); CY(0.14, 0.14, 0.1, M('#ff6b9d'), -0.4, 0.02, 0, jb); CY(0.1, 0.12, 0.03, M('#fff'), -0.4, 0.35, 0, jb);
    [['#ff9a3d', 0.0], ['#ff5c5c', 0.2], ['#ffe27a', 0.4], ['#8fd77e', 0.55]].forEach(([c, x], i) => SP(0.08, M(c), x + 0.1, 0.1, 0.0 + (i % 2) * 0.1, jb));
    CY(0.2, 0.15, 0.1, M('#fff'), 0.3, 0.05, 0.12, jb);
    [0.55, 0.7, 0.85].forEach((x, i) => CY(0.04, 0.035, 0.12, glass(['#ffb26b', '#ff7aa6', '#ffe27a'][i], 0.6), x, 0.08, -0.05, jb));
    const signT = ctex(256, 96, (g, w, h) => { g.fillStyle = '#ff7aa6'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('Juice Bar', w / 2, 52); g.font = '24px sans-serif'; g.fillText('🍊 🍓 🥭 🍉', w / 2, 84); });
    RB(1.8, 0.7, 0.05, 0.06, MT(signT), 29.9, 1.9, 8.2, H);
    G.juice = { x: 30.0, z: 9.7 };
    // upper cabinets
    RB(1.7, 0.65, 0.5, 0.04, white, 29.9, 2.1, 8.4, H, true);
    // island
    RB(4.8, 0.92, 1.5, 0.08, pinkL, 26.8, 0.46, 13.15, H, true); RB(5.0, 0.07, 1.65, 0.03, white, 26.8, 0.95, 13.15, H, true);
    colRect(26.8, 13.15, 4.9, 1.6);
    for (let i = 0; i < 3; i++) { CY(0.22, 0.22, 0.06, pinkD, 25.4 + i * 1.4, 0.65, 14.45, H, true, 18); CY(0.03, 0.03, 0.62, chrome, 25.4 + i * 1.4, 0.32, 14.45, H, false, 6); colCirc(25.4 + i * 1.4, 14.45, 0.24); }
    // fruit bowl on island
    CY(0.28, 0.16, 0.14, white, 24.9, 1.05, 13.65, H); [['#ff9a3d', 0], ['#ff5c5c', 0.12], ['#ffe27a', -0.1]].forEach(([c, x]) => SP(0.07, M(c), 24.9 + x, 1.17, 13.65 + x * 0.3, H));
    G.island = { x: 28.3, y: 0.1 + 0.98, z: 13.0 };
    // dining table
    const dt = GRP(23.2, 0, 16.0, H);
    CY(0.85, 0.85, 0.06, M('#fff6ee'), 0, 0.75, 0, dt, true, 28); CY(0.1, 0.18, 0.72, white, 0, 0.36, 0, dt, true, 12);
    CY(0.4, 0.4, 0.04, white, 0, 0.03, 0, dt);
    [0, 2.1, 4.2].forEach((a, i) => { const cx = Math.cos(a) * 1.15, cz = Math.sin(a) * 1.15; const ch = GRP(cx, 0, cz, dt); ch.rotation.y = -a + Math.PI / 2; CY(0.22, 0.22, 0.06, [pinkD, lilac, butter][i], 0, 0.46, 0, ch, true); B(0.4, 0.5, 0.05, [pinkD, lilac, butter][i], 0, 0.75, -0.2, ch, true); for (const sx of [-0.15, 0.15]) for (const sz of [-0.15, 0.15]) CY(0.02, 0.02, 0.45, white, sx, 0.22, sz, ch, false, 5); });
    CY(0.07, 0.05, 0.2, glass('#bfe3ff', 0.7), 0, 0.88, 0, dt); [['#ff9ec5', 0.05], ['#fff', -0.05], ['#ffe27a', 0]].forEach(([c, x], i) => SP(0.05, M(c), x, 1.0 + i * 0.01, (i - 1) * 0.04, dt));
    colCirc(23.2, 16.0, 0.95);
    G.table = { x: 23.2, y: 0.1 + 0.8, z: 16.0 };
    pendant(23.2, 2.1, 16.0, H, '#fff0d0'); pendant(25.4, 2.2, 13.15, H, '#ffe0f0'); pendant(28.0, 2.2, 13.15, H, '#ffe0f0');
    // pantry shelves on the west wall
    B(0.5, 2.3, 4.6, white, 21.35, 1.15, 14.2, H, true); colBox(21.1, 11.9, 21.62, 16.5);
    for (let t = 0; t < 4; t++) { B(0.52, 0.04, 4.5, white, 21.37, 0.45 + t * 0.55, 14.2, H); bookRow(21.3, 0.47 + t * 0.55, 12.3, 20, H, true, 0.24); }
    plant(30.4, 16.9, 1.1, H); colCirc(30.4, 16.9, 0.3);
    const kr = mk(new THREE.PlaneGeometry(2.4, 6), MT(rep(TX.carpet('#ffe9c9'), 2, 4)), 26.5, 0.012, 15.2, H); kr.rotation.x = -Math.PI / 2; kr.rotation.z = Math.PI / 2; kr.scale.set(1, 0.5, 1);
    // interactions
    addInteract({ x: 22.4, z: 10.3, r: 1.5, label: () => 'Grab a Monster from the fridge', act: () => G.grabMonster() });
    addInteract({ x: 25.7, z: 10.0, r: 1.3, label: () => G.cooking ? 'Cooking…' : 'Cook something yummy', act: () => G.cook() });
    addInteract({ x: 30.0, z: 10.0, r: 1.3, label: () => 'Make fresh juice', act: () => G.makeJuice() });
    addInteract({ x: 23.2, z: 16.0, r: 1.6, label: () => G.plate ? 'Eat your meal' : 'Sit at the table', act: () => G.plate ? G.eat() : G.sit('dining'), seat: false });
    G.seats.dining = { x: 23.2 - 0.0, z: 17.15, y: 0.1 + 0.55, h: Math.PI, exit: { x: 24.2, z: 17.3 }, label: 'Sit at the table', pose: 'sit' };
  }

  // =============== HALL ===============
  {
    // fish tank
    const tk = GRP(24.2, 0, 18.7, H);
    RB(3.7, 0.85, 0.85, 0.05, white, 0, 0.43, 0, tk, true); B(3.5, 0.05, 0.75, M('#dff3ee'), 0, 0.86, 0, tk);
    B(3.5, 1.05, 0.65, M('#7fd4ea', { transparent: true, opacity: 0.38, depthWrite: false }), 0, 1.42, 0, tk);
    B(3.5, 0.1, 0.65, M('#f1e3c3'), 0, 0.93, 0, tk);
    const gl = glass('#dff6ff', 0.15);
    B(3.6, 1.15, 0.03, gl, 0, 1.42, 0.35, tk); B(0.04, 1.15, 0.7, gl, -1.8, 1.42, 0, tk); B(0.04, 1.15, 0.7, gl, 1.8, 1.42, 0, tk);
    B(3.7, 0.06, 0.8, white, 0, 2.0, 0, tk); B(3.2, 0.03, 0.1, lampMat('#bff2ff', 0.7, 0.3), 0, 1.96, 0.2, tk);
    [[-1.3, '#ff7aa6'], [0.9, '#8fd77e'], [1.4, '#5fc26a'], [-0.4, '#8fe0a0']].forEach(([x, c], i) => { const pl = mk(new THREE.ConeGeometry(0.1, 0.55 + i * 0.08, 6), M(c), x, 1.28, -0.1 + (i % 2) * 0.1, tk); });
    SP(0.2, M('#a9a1b0'), -0.2, 1.05, -0.05, tk, false, 1, 0.8, 1); SP(0.15, M('#8d869a'), 0.5, 1.03, 0.05, tk);
    B(0.3, 0.3, 0.2, M('#ffc7d9'), 1.0, 1.1, 0.1, tk);
    colRect(24.2, 18.7, 3.8, 0.9);
    // fish
    const fish = []; const fc = ['#ff9a3d', '#ffd23d', '#5ec8ff', '#ff6b9d', '#fff', '#c9a7ff', '#ff9a3d'];
    for (let i = 0; i < 7; i++) {
      const f = GRP(0, 0, 0, tk);
      SP(0.07, M(fc[i]), 0, 0, 0, f, false, 1.7, 1, 0.55, 10);
      const tail = mk(new THREE.ConeGeometry(0.06, 0.11, 4), M(fc[i]), -0.15, 0, 0, f); tail.rotation.z = Math.PI / 2;
      fish.push({ f, x: -1.5 + i * 0.45, y: 1.25 + (i % 3) * 0.2, z: -0.12 + (i % 2) * 0.2, vx: (0.2 + (i % 4) * 0.08) * (i % 2 ? 1 : -1), ph: i });
    }
    G.fishFeed = 0;
    G.upd.push((dt, t) => {
      for (const o of fish) {
        o.x += o.vx * dt * (G.fishFeed > 0 ? 2.2 : 1); if (o.x > 1.6) { o.x = 1.6; o.vx = -Math.abs(o.vx); } if (o.x < -1.6) { o.x = -1.6; o.vx = Math.abs(o.vx); }
        const ty = G.fishFeed > 0 ? 1.8 : 1.25 + (o.ph % 3) * 0.2 + Math.sin(t * 0.8 + o.ph) * 0.08;
        o.y += (ty - o.y) * (1 - Math.exp(-2 * dt));
        o.f.position.set(o.x, o.y, o.z + Math.sin(t * 0.5 + o.ph) * 0.1); o.f.rotation.y = o.vx > 0 ? 0 : Math.PI; o.f.children[1].rotation.y = Math.sin(t * 9 + o.ph) * 0.5;
      }
      if (G.fishFeed > 0) G.fishFeed -= dt;
    });
    const bub = []; for (let i = 0; i < 12; i++) { const b = SP(0.02, M('#e8fbff', { transparent: true, opacity: 0.7 }), 0, 0, 0, tk); bub.push({ b, ph: i * 0.7, x: -1.4 + (i * 0.62) % 2.8 }); }
    G.upd.push((dt, t) => bub.forEach(o => { const k = ((t * 0.35 + o.ph) % 1); o.b.position.set(o.x + Math.sin(k * 8 + o.ph) * 0.03, 0.98 + k * 0.95, 0.1); }));
    addInteract({ x: 24.2, z: 20.0, r: 1.8, label: () => 'Feed the fish', act: () => { G.fishFeed = 4; G.toast('The fish are so happy! 🐠'); } });

    // TV wall
    const tvs = makeScreen(320, 180); G.tvScreen = tvs; G.tvCh = 0;
    const tv = GRP(21.2, 0, 21.4, H);
    RB(0.5, 0.5, 3.6, 0.06, white, 0.15, 0.25, 0, tv, true); RB(0.52, 0.04, 3.7, 0.02, M('#e9c79f'), 0.15, 0.52, 0, tv);
    RB(0.1, 1.15, 2.0, 0.03, M('#15151a'), 0.05, 1.5, 0, tv, true);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.07), tvs.mat); scr.position.set(0.108, 1.5, 0); scr.rotation.y = Math.PI / 2; tv.add(scr);
    colRect(21.4, 21.4, 0.6, 3.7);
    plant(21.7, 19.3, 1.0, H, '#fff'); SP(0.1, M('#ff9ec5'), 21.5, 0.62, 22.8, H); B(0.18, 0.22, 0.22, M('#ffe27a'), 21.4, 0.63, 20.1, H);
    G.tvNext = () => { G.tvCh = (G.tvCh + 1) % TV_CH.length; G.toast('📺 ' + TV_CH[G.tvCh].name); };
    addInteract({ x: 23.6, z: 21.4, r: 1.6, label: () => 'Change the TV channel', act: () => G.tvNext() });
    // sofa
    const sf = GRP(28.95, 0, 22.15, H); sf.rotation.y = -Math.PI / 2;     // faces -x (the TV)
    RB(4.9, 0.5, 1.1, 0.18, M('#f8b9cf'), 0, 0.35, 0, sf, true); RB(4.9, 0.95, 0.35, 0.16, M('#f8b9cf'), 0, 0.72, -0.5, sf, true);
    RB(0.35, 0.65, 1.1, 0.14, M('#f19ab9'), -2.5, 0.45, 0, sf, true); RB(0.35, 0.65, 1.1, 0.14, M('#f19ab9'), 2.5, 0.45, 0, sf, true);
    [-1.6, 0, 1.6].forEach((x, i) => RB(1.5, 0.16, 0.85, 0.08, M('#ffcadb'), x, 0.64, 0.12, sf));
    RB(0.5, 0.5, 0.15, 0.07, M('#fff1c9'), -1.9, 0.95, -0.2, sf).rotation.z = 0.15; RB(0.5, 0.5, 0.15, 0.07, M('#c9b6f2'), 1.9, 0.95, -0.2, sf).rotation.z = -0.15;
    colBox(28.2, 19.65, 29.75, 24.65);
    G.seats.sofaA = { x: 28.8, z: 20.9, y: 0.1 + 0.78, h: -Math.PI / 2, exit: { x: 27.0, z: 20.6 }, label: 'Sit on the sofa', pose: 'sit' };
    G.seats.sofaB = { x: 28.8, z: 23.0, y: 0.1 + 0.78, h: -Math.PI / 2, exit: { x: 27.0, z: 23.4 }, label: 'Sit on the sofa', pose: 'sit', npc: true };
    addInteract({ x: 27.4, z: 20.9, r: 1.2, label: () => 'Sit on the sofa', act: () => G.sit('sofaA'), seat: true });
    // coffee table + rug
    RB(1.6, 0.04, 0.9, 0.04, M('#fff6ee'), 26.4, 0.5, 22.1, H, true); [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]].forEach(([x, z]) => CY(0.03, 0.03, 0.48, M('#e8c36a'), 26.4 + x, 0.24, 22.1 + z, H, false, 6));
    CY(0.07, 0.06, 0.1, M('#fff'), 26.1, 0.57, 22.0, H); CY(0.12, 0.1, 0.05, M('#ffd3df'), 26.7, 0.55, 22.3, H);
    colRect(26.4, 22.1, 1.7, 1.0);
    const hr = mk(new THREE.CircleGeometry(2.8, 48), MT(rep(TX.carpet('#ffe1ea'), 3, 3)), 26.0, 0.012, 22.4, H); hr.rotation.x = -Math.PI / 2; hr.scale.set(1, 0.8, 1);
    const hr2 = mk(new THREE.CircleGeometry(2.0, 48), MT(rep(TX.carpet('#fff6ec'), 3, 3)), 26.0, 0.016, 22.4, H); hr2.rotation.x = -Math.PI / 2; hr2.scale.set(1, 0.8, 1);
    // projector over the sofa
    RB(0.5, 0.18, 0.35, 0.04, white, 27.2, 2.75, 22.1, H); SP(0.06, M('#222'), 26.9, 2.75, 22.1, H);
    pendant(24.8, 2.4, 24.6, H, '#ffe8cc'); pendant(26.6, 2.4, 24.6, H, '#ffe8cc');
    // console by the door + shoes + plant
    const cs = GRP(28.8, 0, 27.4, H);
    RB(1.6, 0.8, 0.5, 0.05, white, 0, 0.4, 0, cs, true); B(1.7, 0.05, 0.55, M('#e9c79f'), 0, 0.83, 0, cs);
    CY(0.09, 0.07, 0.3, glass('#bfe3ff', 0.7), -0.4, 1.0, 0, cs); SP(0.09, M('#ff9ec5'), -0.4, 1.2, 0, cs); SP(0.08, M('#fff'), -0.32, 1.17, 0.03, cs);
    B(0.2, 0.2, 0.2, M('#ffe27a'), 0.4, 0.95, 0, cs);
    colRect(28.8, 27.4, 1.7, 0.55);
    plant(21.8, 27.0, 1.2, H); colCirc(21.8, 27.0, 0.3);
    B(0.8, 0.02, 0.5, M('#ffd1e0'), 26, 0.12, 27.3, H);
    plant(24.3, 27.2, 1.0, H, '#fff'); colCirc(24.3, 27.2, 0.28);
    G.hallCenter = { x: 26, z: 23 };
    // projector control interaction lives in gaming room
  }

  // =============== GAMING ROOM ===============
  {
    const pcs = makeScreen(300, 128); G.pcScreen = pcs; G.gaming = false;
    // desk
    const ds = GRP(35.0, 0, 9.1, H);
    RB(5.6, 0.07, 1.0, 0.03, M('#1c1830'), 0, 0.76, 0, ds, true);
    RB(0.1, 0.76, 0.9, 0.02, M('#2a2147'), -2.7, 0.38, 0, ds, true); RB(0.1, 0.76, 0.9, 0.02, M('#2a2147'), 2.7, 0.38, 0, ds, true);
    const ledU = lampMat('#ff4fd8', 0.7, 0.3); G.ledMat = ledU; B(5.4, 0.03, 0.03, ledU, 0, 0.7, 0.42, ds);
    const mon = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.72), pcs.mat); mon.position.set(0, 1.35, -0.18); ds.add(mon);
    RB(1.78, 0.78, 0.05, 0.03, M('#101018'), 0, 1.35, -0.215, ds, true); B(0.08, 0.35, 0.08, M('#222'), 0, 0.95, -0.2, ds); B(0.5, 0.03, 0.3, M('#222'), 0, 0.8, -0.18, ds);
    RB(0.5, 0.72, 0.04, 0.02, M('#101018'), -1.35, 1.25, -0.1, ds).rotation.y = 0.35; RB(0.5, 0.72, 0.04, 0.02, M('#101018'), 1.35, 1.25, -0.1, ds).rotation.y = -0.35;
    const sm1 = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.66), M('#3b2c85', { type: 'basic' })); sm1.position.set(-1.35 + 0.0, 1.25, -0.075 + 0.0); sm1.rotation.y = 0.35; ds.add(sm1); sm1.translateZ(0.0);
    const sm2 = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.66), M('#ff5fb3', { type: 'basic' })); sm2.position.set(1.35, 1.25, -0.075); sm2.rotation.y = -0.35; ds.add(sm2);
    RB(0.9, 0.03, 0.3, 0.015, M('#15151a'), 0, 0.8, 0.3, ds); const kb = B(0.9, 0.01, 0.3, lampMat('#7a5cff', 0.5, 0.5), 0, 0.82, 0.3, ds);
    RB(0.14, 0.04, 0.2, 0.02, M('#15151a'), 0.8, 0.81, 0.3, ds);
    // headset
    const hs = mk(new THREE.TorusGeometry(0.1, 0.015, 6, 14, Math.PI), M('#ff7ac2'), -1.8, 0.95, 0.2, ds); SP(0.045, M('#ff7ac2'), -1.9, 0.82, 0.2, ds); SP(0.045, M('#ff7ac2'), -1.7, 0.82, 0.2, ds);
    // PC tower
    RB(0.5, 1.0, 0.9, 0.04, M('#17142a'), 2.1, 1.3, 0.1, ds, true); B(0.02, 0.8, 0.7, lampMat('#6d5cff', 0.5, 0.7), 2.1 - 0.255, 1.3, 0.1, ds);
    colRect(35.0, 9.1, 5.7, 1.1);
    // chair
    const ch = GRP(35.0, 0, 10.45, H); ch.rotation.y = Math.PI;
    const chm = M('#17142a'), chp = M('#ff5fb3');
    CY(0.03, 0.03, 0.4, chrome, 0, 0.25, 0, ch); CY(0.32, 0.32, 0.04, chm, 0, 0.04, 0, ch); RB(0.6, 0.12, 0.6, 0.05, chm, 0, 0.5, 0, ch, true);
    RB(0.55, 0.95, 0.14, 0.06, chm, 0, 1.0, -0.3, ch, true); RB(0.2, 0.5, 0.16, 0.05, chp, 0, 1.1, -0.28, ch); RB(0.14, 0.14, 0.3, 0.04, chm, 0.34, 0.75, 0, ch); RB(0.14, 0.14, 0.3, 0.04, chm, -0.34, 0.75, 0, ch);
    colCirc(35.0, 10.45, 0.4);
    G.seats.gamingChair = { x: 35.0, z: 10.55, y: 0.1 + 0.62, h: Math.PI, exit: { x: 35.0, z: 12.0 }, label: 'Play games', pose: 'sit', npc: true, gaming: true };
    addInteract({ x: 35.0, z: 11.9, r: 1.3, label: () => 'Sit down & play games', act: () => G.sit('gamingChair'), seat: true });
    // bed (east wall)
    const gb = GRP(38.55, 0, 18.1, H);
    RB(2.6, 0.35, 4.0, 0.1, M('#231c3f'), 0, 0.3, 0, gb, true); RB(2.4, 0.3, 3.8, 0.12, M('#6d4dd8'), 0, 0.63, 0, gb, true); RB(2.44, 0.14, 2.4, 0.06, M('#ff5fb3'), 0, 0.82, 0.6, gb);
    RB(0.9, 0.2, 0.55, 0.09, M('#fff'), -0.55, 0.88, -1.5, gb); RB(0.9, 0.2, 0.55, 0.09, M('#c9a7ff'), 0.55, 0.88, -1.5, gb);
    B(0.1, 1.2, 2.7, M('#231c3f'), 1.25, 0.85, -0.2, gb, true).visible = false;
    B(2.6, 0.04, 0.04, lampMat('#35e6ff', 0.8, 0.3), 0, 0.12, 2.02, gb);
    colRect(38.55, 18.1, 2.7, 4.1);
    G.seats.gamingBed = { x: 38.5, z: 19.2, y: 0.1 + 0.95, h: Math.PI + 0.2, exit: { x: 36.4, z: 19.2 }, label: 'Sit on your gaming bed', pose: 'sit' };
    addInteract({ x: 36.6, z: 19.2, r: 1.2, label: () => 'Sit on your gaming bed', act: () => G.sit('gamingBed'), seat: true });
    // shelf + figures
    const sh = GRP(39.65, 0, 12.2, H);
    B(0.4, 2.3, 3.2, M('#231c3f'), 0, 1.15, 0, sh, true);
    for (let t = 0; t < 4; t++) { B(0.4, 0.04, 3.1, M('#4b3a8f'), -0.02, 0.5 + t * 0.55, 0, sh); }
    for (let i = 0; i < 8; i++) { const c = ['#ff7ac2', '#35e6ff', '#ffe27a', '#8fd77e'][i % 4]; SP(0.1, M(c), -0.1, 0.62 + (i % 3) * 0.55, -1.2 + i * 0.32, sh, false, 1, 1.3, 1); }
    B(0.02, 0.5, 2.8, lampMat('#9c6dff', 0.7, 0.3), -0.22, 2.0, 0, sh);
    colRect(39.65, 12.2, 0.5, 3.3);
    // mini fridge
    RB(0.95, 1.2, 0.8, 0.05, M('#ffdfee'), 36.2, 0.6, 21.3, H, true); B(0.04, 0.4, 0.04, chrome, 35.85, 0.8, 20.88, H);
    colRect(36.2, 21.3, 1.0, 0.85);
    // beanbags
    SP(0.62, M('#ff7ac2'), 33.4, 0.4, 13.0, H, true, 1, 0.75, 1); SP(0.62, M('#6dd5ff'), 33.9, 0.4, 15.0, H, true, 1, 0.75, 1);
    colCirc(33.4, 13.0, 0.6); colCirc(33.9, 15.0, 0.6);
    // rug
    const gr = mk(new THREE.CircleGeometry(2.6, 48), MT(rep(TX.carpet('#4a3a99'), 3, 3)), 35.6, 0.012, 15.2, H); gr.rotation.x = -Math.PI / 2;
    const gr2 = mk(new THREE.RingGeometry(2.0, 2.3, 48), M('#ff5fb3', { type: 'basic' }), 35.6, 0.016, 15.2, H); gr2.rotation.x = -Math.PI / 2;
    // neon strips / signs
    const neon = [lampMat('#ff5fb3', 0.9, 0.2), lampMat('#35e6ff', 0.9, 0.2)];
    B(0.04, 0.05, 13.4, neon[0], 31.14, 2.85, 14.9, H); B(8.6, 0.05, 0.04, neon[1], 35.5, 2.85, 8.14, H); B(0.04, 0.05, 13.4, neon[1], 39.86, 2.85, 14.9, H);
    const signT = ctex(256, 96, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = '#ff7ac2'; g.shadowColor = '#ff7ac2'; g.shadowBlur = 16; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('LEVEL UP', w / 2, 64); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.68), new THREE.MeshBasicMaterial({ map: signT, transparent: true, toneMapped: false })); sg.position.set(31.12 + 0.02, 0.1 + 2.0, 19.6 - 8.2); sg.rotation.y = Math.PI / 2; S.add(sg);
    G.neonMats = neon;
    // projector + screen on the west wall
    const prs = makeScreen(480, 270); G.projScreen = prs; G.projOn = false;
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.08), prs.mat); ps.position.set(31.145, 0.1 + 1.65, 14.0); ps.rotation.y = Math.PI / 2; S.add(ps);
    B(0.06, 2.2, 3.8, M('#e6e3ee'), 31.1, 0.1 + 1.65, 14.0, S);
    G.projFrame = ps;
    RB(0.5, 0.2, 0.4, 0.05, M('#e9e6f4'), 35.6, 2.75 + 0.1, 14.0, S); CY(0.07, 0.07, 0.05, M('#111'), 35.3, 2.85, 14.0, S).rotation.z = Math.PI / 2;
    const beam = mk(new THREE.ConeGeometry(1.8, 4.3, 4, 1, true), new THREE.MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 33.2, 2.5, 14.0, S);
    beam.rotation.z = Math.PI / 2; beam.rotation.x = Math.PI / 4; beam.visible = false; G.projBeam = beam;
    G.toggleProj = () => { G.projOn = !G.projOn; beam.visible = G.projOn; G.toast(G.projOn ? 'Projector on — movie time! 🍿' : 'Projector off'); };
    addInteract({ x: 33.0, z: 14.0, r: 1.9, label: () => G.projOn ? 'Turn the projector off' : 'Turn the projector on', act: () => G.toggleProj() });
    // clock for TV/pc screens
    let acc = 0;
    G.upd.push((dt, t) => {
      acc += dt; if (acc < 0.1) return; acc = 0;
      const p = G.player; if (!p) return;
      const near = (x, z, d) => Math.hypot(p.x - x, p.z - z) < d;
      if (near(25, 22, 22) || G.view === 'top') { TV_CH[G.tvCh].draw(G.tvScreen.g, 320, 180, t); G.tvScreen.tex.needsUpdate = true; }
      if (near(35, 10, 20) || G.view === 'top') { drawGame(G.pcScreen.g, 300, 128, t, G.gaming); G.pcScreen.tex.needsUpdate = true; }
      if (G.projLock) { /* the couple game owns the screen */ }
      else if (G.projOn && (near(33, 14, 22) || G.view === 'top')) { TV_CH[3 - 0].draw(G.projScreen.g, 480, 270, t); G.projScreen.tex.needsUpdate = true; }
      else if (!G.projOn && near(33, 14, 22)) { const g = G.projScreen.g; g.fillStyle = '#ecebf3'; g.fillRect(0, 0, 480, 270); G.projScreen.tex.needsUpdate = true; }
      // RGB cycling
      const hue = (t * 40) % 360; G.ledMat.color.setHSL(hue / 360, 1, 0.6);
    });
    pendant(35.5, 2.5, 17.5, H, '#c9a7ff');
  }

  // =============== STUDY ===============
  {
    const ds = GRP(35.3, 0, 27.15, H);
    RB(4.2, 0.07, 1.0, 0.03, M('#fff6ee'), 0, 0.76, 0, ds, true); RB(0.08, 0.76, 0.9, 0.02, M('#e9c79f'), -2.0, 0.38, 0, ds, true); RB(0.08, 0.76, 0.9, 0.02, M('#e9c79f'), 2.0, 0.38, 0, ds, true);
    const lap = GRP(-0.2, 0.8, 0.1, ds); RB(0.7, 0.03, 0.45, 0.015, M('#e8e8ee'), 0, 0.015, 0, lap); const lid = RB(0.7, 0.45, 0.02, 0.01, M('#e8e8ee'), 0, 0.25, 0.22, lap); lid.rotation.x = 0.2;
    B(0.62, 0.38, 0.01, lampMat('#bfe3ff', 0.7, 0.2), 0, 0.26, 0.212, lap).rotation.x = 0.2; lap.rotation.y = Math.PI;
    for (let i = 0; i < 3; i++) RB(0.4, 0.05, 0.3, 0.015, M(['#ff9ec5', '#9fd8ff', '#ffe27a'][i]), 1.2, 0.8 + i * 0.05, 0.0, ds).rotation.y = i * 0.2;
    CY(0.06, 0.05, 0.12, M('#ff9ec5'), 1.7, 0.84, -0.3, ds); CY(0.01, 0.01, 0.12, M('#ffe27a'), 1.7, 0.95, -0.3, ds);
    CY(0.03, 0.03, 0.4, gold, -1.7, 1.0, -0.25, ds); CY(0.15, 0.1, 0.2, lampMat('#fff3d0', 0.5, 0.8), -1.7, 1.25, -0.25, ds);
    plant(-1.2, 0.8, 0.5, ds, '#fff');
    colRect(35.3, 27.15, 4.3, 1.0);
    const ch = GRP(35.3, 0, 25.95, H);
    CY(0.25, 0.25, 0.06, pinkD, 0, 0.48, 0, ch, true, 16); B(0.45, 0.5, 0.06, pinkD, 0, 0.8, -0.22, ch, true); CY(0.03, 0.03, 0.46, chrome, 0, 0.23, 0, ch, false, 6);
    colCirc(35.3, 25.95, 0.3);
    G.seats.studyChair = { x: 35.3, z: 26.05, y: 0.1 + 0.62, h: 0, exit: { x: 35.3, z: 24.6 }, label: 'Study at your desk', pose: 'sit', npc: true, study: true };
    // the chair seat faces south (+z) => sitting at the desk; the chair back is on the north
    ch.rotation.y = Math.PI;
    addInteract({ x: 35.3, z: 24.8, r: 1.3, label: () => 'Sit & study', act: () => G.sit('studyChair'), seat: true });
    // bookshelf
    const bk = GRP(39.65, 0, 25.0, H);
    B(0.4, 2.3, 3.8, M('#e9c79f'), 0, 1.15, 0, bk, true); for (let t = 0; t < 5; t++) { B(0.4, 0.04, 3.7, M('#f7e2c9'), -0.0, 0.1 + t * 0.5, 0, bk); if (t < 4) bookRow(-0.04, 0.12 + t * 0.5, -1.7, 48, bk, true, 0.36); }
    colRect(39.65, 25.0, 0.5, 3.9);
    SP(0.55, M('#9fd8ff'), 32.2, 0.36, 27.0, H, true, 1, 0.7, 1); colCirc(32.2, 27.0, 0.55);
    // cork board
    B(0.04, 0.9, 1.5, M('#d9a77b'), 31.13, 1.7, 23.0, H); [['#ff9ec5', -0.4, 0.2], ['#ffe27a', 0.0, -0.1], ['#9fd8ff', 0.4, 0.15], ['#b9e5b0', 0.1, 0.25]].forEach(([c, z, y]) => B(0.02, 0.22, 0.22, M(c), 31.17, 1.7 + y, 23.0 + z, H));
    // clock
    CY(0.22, 0.22, 0.04, white, 39.85, 2.3, 22.9, H).rotation.z = Math.PI / 2;
    const ru = mk(new THREE.PlaneGeometry(3.2, 2.2), MT(rep(TX.carpet('#d9ebcf'), 3, 2)), 35.3, 0.012, 24.8, H); ru.rotation.x = -Math.PI / 2;
    pendant(35.5, 2.45, 24.5, H, '#fff3d0');
  }

  // =============== BALCONY SWING ===============
  {
    const fr = GRP(14.0, 0, 30.4, H);
    B(0.1, 0.1, 3.6, white, 0, 2.72, 0, fr);
    const sw = GRP(0, 2.72, 0, fr); G.swingBalcony = sw;
    [-0.9, 0.9].forEach(x => [-0.35, 0.35].forEach(z => CY(0.012, 0.012, 1.95, M('#c9a37a'), x, -0.97, z, sw, false, 5)));
    RB(2.0, 0.1, 0.8, 0.04, M('#ffb3cf'), 0, -1.95, 0, sw, true); RB(2.0, 0.6, 0.1, 0.05, M('#ffb3cf'), 0, -1.65, -0.38, sw, true);
    RB(0.5, 0.45, 0.15, 0.07, M('#fff1c9'), -0.5, -1.65, -0.25, sw); RB(0.5, 0.45, 0.15, 0.07, M('#c9b6f2'), 0.5, -1.65, -0.25, sw);
    sw.rotation.z = 0; G.swingAmp = 0.05;
    G.upd.push((dt, t) => { const a = G.swingAmp; sw.rotation.x = Math.sin(t * 1.3) * a; if (G.garden) G.garden = null; if (G.swingGarden) G.swingGarden.rotation.x = Math.sin(t * 1.1 + 1) * (G.sitting === 'gardenSwing' ? 0.35 : 0.05); });
    G.upd.push((dt) => { const target = G.sitting === 'balconySwing' ? 0.22 : 0.05; G.swingAmp += (target - G.swingAmp) * (1 - Math.exp(-1.5 * dt)); });
    G.seats.balconySwing = { node: sw, off: { x: 0, y: -1.85, z: 0 }, y: 0.5, h: 0, exit: { x: 14.0, z: 29.1 }, label: 'Swing on the balcony', pose: 'sit', swing: true };
    addInteract({ x: 14.0, z: 29.3, r: 1.5, label: () => 'Sit on the balcony swing', act: () => G.sit('balconySwing'), seat: true });
    colRect(14.0, 30.4, 0.1, 0.1);
    plant(10.6, 31.4, 1.2, H, '#fff'); plant(17.1, 31.4, 1.3, H, '#ffd3df'); plant(16.9, 28.7, 0.9, H, '#fff'); colCirc(10.6, 31.4, 0.3); colCirc(17.1, 31.4, 0.3);
    const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(10 + t * 7.5, 0.1 + 2.55 - Math.sin(t * 6.28 * 3) * 0.06, 32.15); }
    for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(9.95, 0.1 + 2.55 - Math.sin(t * 6.28 * 2) * 0.06, 28.1 + t * 4.0); pts.push(17.6, 0.1 + 2.55 - Math.sin(t * 6.28 * 2) * 0.06, 28.1 + t * 4.0); }
    S.add(glowPoints(pts, '#ffd9a0', 0.2, 0.25));
  }
}
