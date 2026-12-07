import { THREE, G, M, B, RB, CY, SP, GRP, mk, PLN, MT, rep, TX, colRect, addLamp, addInteract, glowPoints } from './util.js';

// ---- Ghar ka mandir (home temple) with Ganpati, in the study's north wall ----
export const MD = { x: 36.6, z: 22.5, lit: false, bellT: 0, flames: [], lamps: [], litT: 0 };
const LA = (pts, mat, x, y, z, p, seg = 22) => mk(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), mat, x, y, z, p, true);
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, ...o });

export function buildMandir() {
  const H = GRP(0, 0.1, 0, G.scene), md = GRP(MD.x, 0, MD.z, H); MD.g = md;
  const white = M('#fffdf8'), blue = M('#3f78c8', { type: 'phong', shininess: 60 }), blueL = M('#74a8ea', { type: 'phong', shininess: 40 }), blueD = M('#2f5fae', { type: 'phong', shininess: 60 });
  const yel = M('#f6c62e', { type: 'phong', shininess: 70, specular: 0x886600 });
  const gold = std('#f2c24a', { metalness: 0.5, roughness: 0.34, emissive: '#8a5a00', emissiveIntensity: 0.3 });
  const brass = std('#dcab45', { metalness: 0.6, roughness: 0.3, emissive: '#5a3800', emissiveIntensity: 0.28 });
  const clay = M('#b8602e'), red = M('#c1232d'), cream = M('#f0e4c8');
  const y0 = 0.85, bh = 0.95;

  // ---- cabinet + shelf ----
  RB(1.6, 0.8, 0.8, 0.02, white, 0, 0.4, 0, md, true);
  B(1.5, 0.07, 0.72, blueD, 0, 0.035, 0.02, md);
  RB(1.7, 0.05, 0.85, 0.02, yel, 0, 0.825, 0.025, md, true);
  [-1, 1].forEach((s) => { RB(0.7, 0.58, 0.02, 0.012, blueL, s * 0.38, 0.42, 0.405, md); B(0.56, 0.44, 0.012, blue, s * 0.38, 0.42, 0.418, md); SP(0.024, gold, s * 0.04, 0.42, 0.44, md); });
  // ---- mandir box ----
  B(1.24, 0.03, 0.5, cream, 0, y0 + 0.015, -0.15, md);
  B(1.24, bh, 0.03, white, 0, y0 + bh / 2, -0.385, md);
  const archShape = (w, hR, ext) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, hR); s.absarc(0, hR, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); return s; };
  mk(new THREE.ShapeGeometry(archShape(1.08, 0.34), 28), blue, 0, y0 + 0.03, -0.366, md);
  mk(new THREE.ShapeGeometry(archShape(0.94, 0.3), 28), blueL, 0, y0 + 0.05, -0.364, md);
  [-1, 1].forEach((s) => B(0.03, bh, 0.5, white, s * 0.62, y0 + bh / 2, -0.15, md));
  { // yellow arched frame at the front
    const o = archShape(1.3, 0.3), h = new THREE.Path(); h.moveTo(-0.5, 0); h.lineTo(-0.5, 0.3); h.absarc(0, 0.3, 0.5, Math.PI, 0, true); h.lineTo(0.5, 0); h.closePath(); o.holes.push(h);
    mk(new THREE.ExtrudeGeometry(o, { depth: 0.05, bevelEnabled: false, curveSegments: 28 }), yel, 0, y0, 0.07, md, true);
  }
  // turned yellow pillars
  const pil = []; pil.push([0.052, 0], [0.052, 0.04], [0.032, 0.07]);
  for (let t = 0.07; t < 0.84; t += 0.15) pil.push([0.03, t + 0.01], [0.046, t + 0.05], [0.032, t + 0.1], [0.032, t + 0.13]);
  pil.push([0.032, 0.88], [0.05, 0.92], [0.055, 0.95]);
  [-1, 1].forEach((s) => { LA(pil, yel, s * 0.7, y0, 0.14, md, 14); LA(pil, yel, s * 0.7, y0, -0.36, md, 14); });
  // cornice + dome
  RB(1.64, 0.07, 0.68, 0.02, yel, 0, y0 + bh + 0.035, -0.12, md, true);
  RB(1.5, 0.045, 0.58, 0.015, white, 0, y0 + bh + 0.095, -0.12, md);
  for (let i = 0; i < 17; i++) SP(0.017, white, -0.78 + i * 0.0975, y0 + bh - 0.01, 0.21, md);
  const domeGeo = new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = mk(domeGeo, blue, 0, y0 + bh + 0.115, -0.12, md, true); dome.scale.set(1.28, 0.95, 0.88);
  const ring = mk(new THREE.TorusGeometry(0.5, 0.016, 8, 48), yel, 0, y0 + bh + 0.12, -0.12, md); ring.rotation.x = Math.PI / 2; ring.scale.set(1.28, 0.88, 1);
  const top = y0 + bh + 0.115 + 0.475;
  CY(0.035, 0.05, 0.07, yel, 0, top + 0.02, -0.12, md); LA([[0.0, 0], [0.04, 0.0], [0.05, 0.03], [0.035, 0.06], [0.018, 0.1], [0.022, 0.15], [0.03, 0.19], [0.012, 0.25], [0.0, 0.28]], gold, 0, top + 0.05, -0.12, md, 12);
  [[-1, 0.22], [1, 0.22], [-1, -0.46], [1, -0.46]].forEach(([s, z]) => {
    CY(0.05, 0.05, 0.09, yel, s * 0.7, y0 + bh + 0.13, z, md, true, 12);
    const d = mk(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), blue, s * 0.7, y0 + bh + 0.175, z, md, true); d.scale.set(1, 1.1, 1);
    LA([[0, 0], [0.012, 0.0], [0.014, 0.05], [0.0, 0.1]], gold, s * 0.7, y0 + bh + 0.25, z, md, 8);
  });
  // ---- Ganesha ----
  const gn = GRP(0, y0 + 0.03, -0.12, md); MD.gn = gn;
  LA([[0, 0], [0.2, 0], [0.22, 0.02], [0.2, 0.05], [0.12, 0.07], [0, 0.07]], M('#e86fa0'), 0, 0, 0, gn, 16);
  const y1 = 0.07;
  SP(0.15, gold, 0, y1 + 0.17, 0, gn, true, 1.05, 1.1, 0.95); SP(0.13, gold, 0, y1 + 0.13, 0.04, gn, false, 1.15, 1.0, 0.9);
  SP(0.1, gold, 0, y1 + 0.40, 0.02, gn, true, 1, 1.05, 1);
  [-1, 1].forEach((s) => {
    const e = SP(0.08, gold, s * 0.125, y1 + 0.41, 0.0, gn, false, 0.3, 1.15, 0.95); e.rotation.y = s * 0.45;
    SP(0.009, M('#17110c'), s * 0.045, y1 + 0.425, 0.092, gn);
    SP(0.075, gold, s * 0.1, y1 + 0.06, 0.07, gn, false, 1.5, 0.6, 1.2); // crossed legs
    const arm = mk(new THREE.CapsuleGeometry(0.028, 0.1, 4, 8), gold, s * 0.16, y1 + 0.2, 0.07, gn, true); arm.rotation.z = s * -0.7; arm.rotation.x = -0.3;
    const up = mk(new THREE.CapsuleGeometry(0.024, 0.1, 4, 8), gold, s * 0.17, y1 + 0.28, 0.0, gn, true); up.rotation.z = s * -0.55;
  });
  { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, y1 + 0.39, 0.095), new THREE.Vector3(0, y1 + 0.33, 0.14), new THREE.Vector3(-0.01, y1 + 0.25, 0.155), new THREE.Vector3(-0.06, y1 + 0.215, 0.135), new THREE.Vector3(-0.09, y1 + 0.235, 0.11)]); mk(new THREE.TubeGeometry(c, 14, 0.027, 8), gold, 0, 0, 0, gn, true); }
  const tusk = mk(new THREE.ConeGeometry(0.011, 0.06, 6), M('#fffaf0'), 0.05, y1 + 0.355, 0.115, gn); tusk.rotation.set(0.9, 0, -0.35);
  CY(0.032, 0.085, 0.1, gold, 0, y1 + 0.52, 0.02, gn, false, 12); SP(0.014, M('#e23d4f'), 0, y1 + 0.59, 0.02, gn);
  SP(0.03, M('#ff8f1f'), 0.1, y1 + 0.27, 0.12, gn, false, 1.3, 0.8, 1); // modak
  { const h = mk(new THREE.TorusGeometry(0.23, 0.012, 8, 48), gold, 0, y1 + 0.4, -0.17, gn); }
  mk(new THREE.RingGeometry(0.0, 0.215, 40), M('#ffd96b', { type: 'basic', transparent: true, opacity: 0.35 }), 0, y1 + 0.4, -0.172, gn);
  // mushika the mouse
  const ms = GRP(0.3, y0 + 0.03, 0.02, md); ms.rotation.y = -0.8; SP(0.035, M('#9a8a7a'), 0, 0.035, 0, ms, false, 1.3, 1, 1); SP(0.02, M('#9a8a7a'), 0.05, 0.035, 0, ms); SP(0.014, M('#d98a8a'), 0.06, 0.05, 0.013, ms); SP(0.014, M('#d98a8a'), 0.06, 0.05, -0.013, ms);
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.04, 0.03, 0), new THREE.Vector3(-0.09, 0.02, 0.03), new THREE.Vector3(-0.13, 0.03, -0.01)]), 8, 0.004, 4), M('#d98a8a'), 0, 0, 0, ms);

  // ---- flames ----
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ff9a2a', transparent: true, opacity: 0.95 }), coreMat = new THREE.MeshBasicMaterial({ color: '#fff3b8' });
  const mkFlame = (x, y, z, parent, s = 1) => {
    const f = GRP(x, y, z, parent); const o = SP(0.014 * s, flameMat, 0, 0.026 * s, 0, f, false, 1, 2.2, 1, 10); SP(0.008 * s, coreMat, 0, 0.018 * s, 0, f, false, 1, 2, 1, 8);
    const gl = glowPoints([0, 0.03 * s, 0], '#ffb060', 0.28 * s, 0.9); f.add(gl); f.visible = false; MD.flames.push({ f, ph: Math.random() * 6, s }); return f;
  };
  const diya = (x, z, p) => { LA([[0, 0], [0.03, 0], [0.05, 0.012], [0.064, 0.034], [0.052, 0.036], [0.044, 0.02], [0, 0.018]], clay, x, 0, z, p, 16); CY(0.04, 0.04, 0.004, M('#f2d58a'), x, 0.026, z, p); CY(0.004, 0.004, 0.02, M('#2b1d12'), x + 0.04, 0.034, z, p); return mkFlame(x + 0.04, 0.042, z, p); };
  [[-0.4, 0.0], [0.32, -0.02]].forEach(([x, z]) => diya(x, z, GRP(0, y0 + 0.03, 0, md)));
  // brass samai (standing lamp) on the shelf
  const sa = GRP(-0.42, y0, 0.3, md);
  LA([[0, 0], [0.075, 0], [0.078, 0.014], [0.03, 0.03], [0.02, 0.1], [0.036, 0.13], [0.022, 0.17], [0.03, 0.2], [0.085, 0.235], [0.095, 0.26], [0.082, 0.272], [0.055, 0.262], [0, 0.255]], brass, 0, 0, 0, sa);
  CY(0.004, 0.004, 0.02, M('#2b1d12'), 0, 0.272, 0, sa); const sf = mkFlame(0, 0.28, 0, sa, 1.2);
  // brass kalash vase with marigolds
  const va = GRP(-0.7, y0, 0.28, md);
  LA([[0, 0], [0.06, 0], [0.07, 0.02], [0.045, 0.06], [0.03, 0.1], [0.036, 0.15], [0.065, 0.18], [0.08, 0.2], [0.06, 0.205], [0.035, 0.18], [0, 0.18]], brass, 0, 0, 0, va);
  const cols = ['#ff8f1f', '#ffb21e', '#ffd23d', '#ff7a1a'];
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.018; const f = SP(0.032, M(cols[i % 4]), Math.cos(a) * r, 0.23 + (i % 4) * 0.018, Math.sin(a) * r, va, false, 1, 0.75, 1, 10); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5; const lf = SP(0.04, M('#4f9c46'), Math.cos(a) * 0.075, 0.21, Math.sin(a) * 0.075, va, false, 1, 0.12, 0.55, 8); lf.rotation.y = -a; lf.rotation.z = 0.5; }
  // thali with kumkum, rice, flowers + small aarti diya
  const th = GRP(0.3, y0, 0.3, md); MD.thali = th; MD.thaliHome = { x: 0.3, y: y0, z: 0.3 };
  LA([[0, 0], [0.14, 0], [0.165, 0.02], [0.18, 0.035], [0.17, 0.035], [0.15, 0.014], [0, 0.012]], brass, 0, 0, 0, th, 26);
  LA([[0, 0], [0.026, 0], [0.026, 0.026], [0, 0.04]], red, -0.07, 0.014, 0.03, th, 10); LA([[0, 0], [0.026, 0], [0.026, 0.024], [0, 0.036]], M('#f4c21a'), -0.07, 0.014, -0.04, th, 10);
  LA([[0, 0], [0.034, 0], [0, 0.03]], M('#fff'), 0.01, 0.014, 0.07, th, 10);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; SP(0.02, M(cols[i % 4]), 0.07 + Math.cos(a) * 0.04, 0.03, -0.01 + Math.sin(a) * 0.04, th, false, 1, 0.7, 1, 8); }
  const thd = new THREE.Group(); th.add(thd); thd.position.set(0.0, 0.014, -0.01);
  LA([[0, 0], [0.02, 0], [0.034, 0.012], [0.042, 0.03], [0.034, 0.032], [0.028, 0.018], [0, 0.016]], clay, 0, 0, 0, thd, 12); MD.thaliFlame = mkFlame(0.026, 0.03, 0, thd, 0.9);
  // bell (ghanti)
  const be = GRP(-0.02, y0, 0.3, md); MD.bell = be; MD.bellHome = { x: -0.02, y: y0, z: 0.3 };
  LA([[0.0, 0.04], [0.012, 0.06], [0.018, 0.12], [0.03, 0.15], [0.05, 0.15], [0.06, 0.12], [0.065, 0.08], [0.07, 0.065], [0.07, 0.055], [0.055, 0.05], [0.0, 0.05]], brass, 0, 0, 0, be, 18);
  CY(0.009, 0.012, 0.09, brass, 0, 0.19, 0, be, false, 8); SP(0.014, brass, 0, 0.24, 0, be);
  // incense
  const ic = GRP(0.62, y0, 0.3, md); B(0.07, 0.02, 0.05, M('#6b4a2a'), 0, 0.01, 0, ic); [-0.015, 0, 0.015].forEach((x, i) => { const st = CY(0.0025, 0.0025, 0.16, M('#c9a06a'), x, 0.1, 0.0, ic, false, 5); st.rotation.z = (i - 1) * 0.12; SP(0.004, M('#ff6a2a'), x + (i - 1) * 0.0095, 0.18, 0, ic); });
  MD.smoke = []; for (let i = 0; i < 8; i++) { const s = SP(0.02, new THREE.MeshBasicMaterial({ color: '#e8e8ee', transparent: true, opacity: 0, depthWrite: false }), 0, 0.2, 0, ic); MD.smoke.push({ m: s, ph: i / 8 }); }
  // loose petals
  for (let i = 0; i < 9; i++) SP(0.018, M(cols[i % 4]), -0.2 + i * 0.07, y0 + 0.012, 0.18 + (i % 3) * 0.05, md, false, 1, 0.3, 1, 8).rotation.y = i;
  // marigold garlands (instanced)
  const garland = (pts, r = 0.022) => {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshLambertMaterial({ color: '#ffffff' }), pts.length); const m4 = new THREE.Matrix4(), c = new THREE.Color();
    pts.forEach((p, i) => { m4.compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 0.75, 1)); im.setMatrixAt(i, m4); c.set(cols[(i * 7) % 4]); im.setColorAt(i, c); });
    md.add(im); im.castShadow = false; return im;
  };
  { const pts = []; for (let i = 0; i <= 44; i++) { const a = Math.PI - i / 44 * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * 0.665, y0 + 0.3 + Math.sin(a) * 0.665 + 0.0, 0.135)); } garland(pts); }
  [-1, 1].forEach((s) => { const pts = []; for (let i = 0; i <= 14; i++) pts.push(new THREE.Vector3(s * (0.665 + Math.sin(i * 0.5) * 0.012), y0 + 0.3 - i * 0.021, 0.135)); garland(pts); });
  { const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new THREE.Vector3(-0.8 + t * 1.6, 0.76 - Math.sin(t * Math.PI) * 0.1, 0.43)); } garland(pts, 0.02); }
  // pooja mat
  const mat = mk(new THREE.PlaneGeometry(1.7, 0.95), M('#b3202a'), 0, 0.016, 1.12, md); mat.rotation.x = -Math.PI / 2;
  const matB = mk(new THREE.PlaneGeometry(1.55, 0.8), M('#f2c230'), 0, 0.019, 1.12, md); matB.rotation.x = -Math.PI / 2;
  const matC = mk(new THREE.PlaneGeometry(1.4, 0.65), M('#b3202a'), 0, 0.022, 1.12, md); matC.rotation.x = -Math.PI / 2;
  colRect(MD.x, MD.z + 0.05, 1.75, 0.95);

  // ---- lights (shown only while the diyas burn) ----
  MD.lampA = { x: MD.x, y: 0.1 + 1.25, z: MD.z + 0.2, color: new THREE.Color('#ffae55'), I: 0, dist: 5.2, room: 'study' };
  MD.lampB = { x: MD.x, y: 0.1 + 1.1, z: MD.z + 0.75, color: new THREE.Color('#ffb868'), I: 0, dist: 3.4, room: 'study' };

  // ---- behaviour ----
  MD.light = (on, quiet) => {
    if (MD.lit === on) return; MD.lit = on; MD.litT = on ? 150 : 0;
    MD.flames.forEach((o) => { o.f.visible = on; });
    if (on) { if (!G.lamps.includes(MD.lampA)) G.lamps.push(MD.lampA, MD.lampB); MD.lampA.I = 3.4; MD.lampB.I = 2.0; }
    else { MD.lampA.I = 0; MD.lampB.I = 0; const i = G.lamps.indexOf(MD.lampA); if (i >= 0) G.lamps.splice(i, 2); }
    if (!quiet) { G.sfx && G.sfx('ding'); G.toast && G.toast(on ? '🪔 The diyas are lit' : 'The diyas went out'); }
  };
  MD.ring = () => { MD.bellT = 2.4; G.sfx && G.sfx('bell'); };
  G.mandir = MD;
  G.upd.push((dt, t) => {
    if (MD.lit) { MD.litT -= dt; if (MD.litT <= 0 && !G.cs) MD.light(false); }
    MD.flames.forEach((o) => { if (!o.f.visible) return; const k = 1 + Math.sin(t * 13 + o.ph) * 0.1 + Math.sin(t * 7.3 + o.ph * 2) * 0.08; o.f.scale.set(1 / k * 0.95, k, 1 / k * 0.95); o.f.rotation.z = Math.sin(t * 5 + o.ph) * 0.09; });
    if (MD.lit) { const fl = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17) * 0.04; MD.lampA.I = 3.4 * fl; }
    if (MD.bellT > 0 && MD.bell.parent === md) { MD.bellT -= dt; MD.bell.rotation.z = Math.sin(t * 22) * 0.12 * Math.min(1, MD.bellT); } else if (MD.bell.parent === md) MD.bell.rotation.z = 0;
    const inc = MD.lit || MD.smokeOn; MD.smoke.forEach((s) => { const k = (t * 0.22 + s.ph) % 1; s.m.position.set(Math.sin(k * 6 + s.ph * 9) * 0.03 * k, 0.2 + k * 0.5, Math.cos(k * 5) * 0.02 * k); s.m.scale.setScalar(0.6 + k * 1.6); s.m.material.opacity = inc ? 0.11 * Math.sin(k * Math.PI) : 0; });
  });
  addInteract({ x: MD.x, z: MD.z + 1.05, r: 1.6, label: () => (MD.lit ? 'Pray with him 🙏' : 'Light the diyas 🪔'), act: () => { if (!MD.lit) MD.light(true); else G.startScene && G.startScene('pray'); } });
}
