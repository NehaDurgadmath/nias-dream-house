import { THREE, G, M, MT, B, RB, CY, SP, GRP, mk, ctex, glass, clamp, lerp, damp, addInteract } from './util.js';
import { bf } from './npc.js';
import { sfx, musicStart } from './sfx.js';
import { burstHearts } from './animals.js';

// ---------------------------------------------------------------------------------------------
// Baking station on the kitchen island + the step-by-step "bake with him" scene
// ---------------------------------------------------------------------------------------------
const K0 = { x: 26.8, y: 1.085, z: 13.15 };            // island centre (top surface)
const WZ = -0.45;                                       // working row, local z (near edge, where she stands)
const WX = -0.35;                                       // workspace x
const MWX = -1.85, OVX = 1.95;                          // microwave / oven x
const $ = (id) => document.getElementById(id);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PI = Math.PI;
const lm = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const steel = () => M('#d8dde6', { type: 'phong', shininess: 90 });
const lab = (emo, bg) => MT(ctex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.font = '78px serif'; g.textAlign = 'center'; g.fillText(emo, w / 2, 94); }));

let K = null, BK = null;
export function buildBake() {
  if (K) return;
  const S = G.scene; K = GRP(K0.x, K0.y, K0.z, S); const k = K;
  BK = { K: k, ing: {}, rest: {} };
  const white = M('#ffffff', { type: 'phong', shininess: 70 }), pink = M('#ff9ec5', { type: 'phong', shininess: 60 });
  // ---- ingredients (back row) ----
  const addIng = (key, x, z, g) => { g.position.set(x, 0, z); k.add(g); BK.ing[key] = g; BK.rest[key] = new THREE.Vector3(x, 0, z); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); };
  { const g = GRP(); B(0.1, 0.17, 0.075, white, 0, 0.085, 0, g); const r = B(0.1, 0.05, 0.075, white, 0, 0.195, 0, g); r.rotation.z = 0; mk(new THREE.PlaneGeometry(0.08, 0.1), lab('🥛', '#e8f4ff'), 0, 0.09, 0.039, g); addIng('milk', 0.2, WZ, g); }
  { const g = GRP(); B(0.14, 0.2, 0.07, pink, 0, 0.1, 0, g); mk(new THREE.PlaneGeometry(0.11, 0.11), lab('🎂', '#ffe0ec'), 0, 0.11, 0.036, g); addIng('powder', 0.52, WZ, g); }
  { const g = GRP(); CY(0.06, 0.06, 0.15, glass('#fff', 0.35), 0, 0.075, 0, g, false, 14); for (let i = 0; i < 14; i++) SP(0.014, M('#5a331c'), Math.cos(i * 2.4) * 0.035, 0.03 + (i % 5) * 0.025, Math.sin(i * 2.4) * 0.035, g, false, 1, 0.8, 1, 6); CY(0.062, 0.062, 0.02, M('#7a4a2e'), 0, 0.16, 0, g, false, 14); addIng('choc', 0.84, WZ, g); }
  { const g = GRP(); CY(0.075, 0.075, 0.2, M('#b79cff'), 0, 0.1, 0, g, false, 16); CY(0.078, 0.078, 0.03, M('#ffffff'), 0, 0.215, 0, g, false, 16); const l = mk(new THREE.CylinderGeometry(0.0765, 0.0765, 0.1, 16, 1, true, -0.9, 1.8), lab('💪', '#d9ccff'), 0, 0.1, 0, g); addIng('protein', 1.18, WZ, g); }
  { const g = GRP(); CY(0.05, 0.05, 0.11, glass('#fff', 0.35), 0, 0.055, 0, g, false, 14); ['#ff5c8a', '#ffd23f', '#5cd6ff', '#7be07b', '#c79bff'].forEach((c, i) => { for (let j = 0; j < 4; j++) SP(0.01, M(c), Math.cos(i * 1.3 + j) * 0.03, 0.02 + ((i + j) % 4) * 0.02, Math.sin(i * 1.3 + j) * 0.03, g, false, 1, 1, 1, 5); }); CY(0.052, 0.052, 0.018, M('#ff6fa0'), 0, 0.118, 0, g, false, 14); addIng('sprinkle', 1.5, WZ, g); }
  { const g = GRP(); CY(0.095, 0.075, 0.11, M('#9fdcff'), 0, 0.055, 0, g, false, 16); for (let i = 0; i < 6; i++) B(0.04, 0.04, 0.04, glass('#ffffff', 0.7), Math.cos(i * 1.1) * 0.04, 0.12 + (i % 2) * 0.02, Math.sin(i * 1.1) * 0.04, g).rotation.y = i; addIng('ice', -0.95, WZ - 0.02, g); }
  { const g = GRP(); CY(0.05, 0.05, 0.12, M('#ffe8a0'), 0, 0.06, 0, g, false, 14); mk(new THREE.PlaneGeometry(0.07, 0.08), lab('🍦', '#fff3d6'), 0, 0.06, 0.051, g); CY(0.052, 0.052, 0.02, M('#ff8fb3'), 0, 0.13, 0, g, false, 14); addIng('cream', -0.62, WZ, g); }
  // ---- mixing bowl + whisk ----
  const bowl = GRP(WX, 0, WZ, k); BK.bowl = bowl;
  { const pts = [[0, 0], [0.1, 0], [0.14, 0.02], [0.19, 0.09], [0.215, 0.165], [0.2, 0.17]].map(([x, y]) => new THREE.Vector2(x, y)); mk(new THREE.LatheGeometry(pts, 30), M('#ffffff', { type: 'phong', shininess: 80, side: THREE.DoubleSide }), 0, 0.0, 0, bowl, true); const rim = mk(new THREE.TorusGeometry(0.21, 0.007, 6, 30), M('#ff9ec5'), 0, 0.168, 0, bowl); rim.rotation.x = PI / 2; }
  BK.batMat = lm('#d9b48d'); BK.bat = mk(new THREE.CylinderGeometry(1, 0.8, 1, 26), BK.batMat, 0, 0.02, 0, bowl); BK.bat.scale.set(0.18, 0.001, 0.18); BK.bat.visible = false;
  const whisk = GRP(0.05, 0.05, 0.02, bowl); BK.whisk = whisk; CY(0.011, 0.011, 0.24, M('#ff6fa0'), 0, 0.13, 0, whisk, false, 8); for (let i = 0; i < 4; i++) { const t = mk(new THREE.TorusGeometry(0.04, 0.0035, 5, 18), steel(), 0, 0.0, 0, whisk); t.scale.set(0.55, 1.5, 1); t.rotation.y = i * PI / 4; t.position.y = 0.045; }
  whisk.rotation.z = 0.28;
  // ---- blender ----
  const bl = GRP(WX, 0, WZ, k); BK.blender = bl; bl.visible = false;
  RB(0.17, 0.1, 0.17, 0.03, pink, 0, 0.05, 0, bl, true); mk(new THREE.CylinderGeometry(0.098, 0.075, 0.3, 22, 1, true), glass('#ffffff', 0.28), 0, 0.25, 0, bl); CY(0.075, 0.075, 0.012, M('#ffffff'), 0, 0.103, 0, bl, false, 16);
  BK.liqMat = lm('#ffb3c9'); BK.liq = mk(new THREE.CylinderGeometry(1, 0.8, 1, 22), BK.liqMat, 0, 0.11, 0, bl); BK.liq.scale.set(0.085, 0.001, 0.085); BK.liq.visible = false;
  CY(0.1, 0.1, 0.03, M('#ffffff', { type: 'phong' }), 0, 0.415, 0, bl, false, 18); CY(0.03, 0.03, 0.03, M('#ff6fa0'), 0, 0.44, 0, bl, false, 10);
  // ---- microwave (door faces north, towards her) ----
  const mw = GRP(MWX, 0, WZ + 0.05, k); mw.rotation.y = PI; BK.mw = mw;
  RB(0.58, 0.34, 0.4, 0.035, M('#f4f4f8', { type: 'phong', shininess: 70 }), 0, 0.17, 0, mw, true);
  BK.mwOpenM = new THREE.MeshBasicMaterial({ color: '#1d1a22' }); mk(new THREE.PlaneGeometry(0.4, 0.26), BK.mwOpenM, -0.07, 0.17, 0.2013, mw);
  const mwDoor = GRP(-0.27, 0.17, 0.202, mw); BK.mwDoor = mwDoor;
  B(0.4, 0.27, 0.018, M('#2c3248', { type: 'phong', shininess: 100, transparent: true, opacity: 0.82 }), 0.2, 0, 0, mwDoor); B(0.43, 0.3, 0.012, M('#ffffff'), 0.2, 0, -0.01, mwDoor); CY(0.008, 0.008, 0.18, steel(), 0.4, 0, 0.02, mwDoor, false, 6);
  RB(0.1, 0.3, 0.02, 0.01, M('#ffd0e0'), 0.245, 0.17, 0.205, mw);
  BK.mwCv = document.createElement('canvas'); BK.mwCv.width = 128; BK.mwCv.height = 48; BK.mwTex = new THREE.CanvasTexture(BK.mwCv);
  mk(new THREE.PlaneGeometry(0.08, 0.03), new THREE.MeshBasicMaterial({ map: BK.mwTex }), 0.245, 0.27, 0.217, mw); mwShow('0:00');
  [0.18, 0.1].forEach((y) => CY(0.015, 0.015, 0.012, M('#ff6fa0'), 0.245, y, 0.22, mw, false, 8).rotation.x = PI / 2);
  // ---- oven ----
  const ov = GRP(OVX, 0, WZ + 0.02, k); ov.rotation.y = PI; BK.ov = ov;
  RB(0.64, 0.42, 0.44, 0.04, M('#cfeee6', { type: 'phong', shininess: 70 }), 0, 0.21, 0, ov, true);
  BK.ovOpenM = new THREE.MeshBasicMaterial({ color: '#1d1a22' }); mk(new THREE.PlaneGeometry(0.46, 0.28), BK.ovOpenM, 0, 0.2, 0.2215, ov);
  const ovDoor = GRP(0, 0.07, 0.224, ov); BK.ovDoor = ovDoor;
  B(0.52, 0.04, 0.02, M('#ffffff'), 0, 0.0, 0, ovDoor); B(0.5, 0.26, 0.016, M('#2c3248', { type: 'phong', shininess: 100, transparent: true, opacity: 0.75 }), 0, 0.15, 0, ovDoor); CY(0.008, 0.008, 0.34, steel(), 0, 0.3, 0.03, ovDoor, false, 6).rotation.z = PI / 2;
  [-0.2, -0.1, 0.1, 0.2].forEach((x, i) => { CY(0.016, 0.016, 0.014, M(i % 2 ? '#ff6fa0' : '#ffffff'), x, 0.385, 0.226, ov, false, 8).rotation.x = PI / 2; });
  // ---- tin + tray (appear when needed) ----
  const tin = GRP(WX, 0, WZ, k); BK.tin = tin; tin.visible = false; CY(0.15, 0.135, 0.075, M('#ff9ec5', { type: 'phong', shininess: 60 }), 0, 0.037, 0, tin, true, 24);
  BK.tinBatM = lm('#6a3b22'); BK.tinBat = mk(new THREE.CylinderGeometry(1, 1, 1, 24), BK.tinBatM, 0, 0.06, 0, tin); BK.tinBat.scale.set(0.138, 0.001, 0.138); BK.tinBat.visible = false;
  const tray = GRP(WX, 0, WZ, k); BK.tray = tray; tray.visible = false; B(0.46, 0.012, 0.3, steel(), 0, 0.006, 0, tray, true); BK.dough = []; BK.doughM = lm('#e9c48f');
  for (let i = 0; i < 6; i++) { const d = mk(new THREE.SphereGeometry(0.045, 14, 8), BK.doughM, -0.13 + (i % 3) * 0.13, 0.03, -0.065 + Math.floor(i / 3) * 0.13, tray, true); d.scale.set(1, 0.55, 1); d.visible = false; BK.dough.push(d); }
  // ---- stand for the finished treat ----
  const st = GRP(WX, 0, WZ, k); BK.stand = st; CY(0.045, 0.075, 0.07, white, 0, 0.035, 0, st, true, 14); CY(0.235, 0.235, 0.014, white, 0, 0.077, 0, st, true, 28); st.visible = false;
  BK.prod = GRP(WX, 0.084, WZ, k);
  BK.treat = null;
  G.bake = BK;
  addInteract({ x: K0.x - 0.4, z: 11.55, r: 1.6, label: () => 'Bake & make treats 🎂🍪🥤', act: () => G.startScene && G.startScene('bake') });
}
function mwShow(txt) { const c = BK.mwCv.getContext('2d'); c.fillStyle = '#10241a'; c.fillRect(0, 0, 128, 48); c.fillStyle = '#7dffb0'; c.font = 'bold 34px monospace'; c.textAlign = 'center'; c.fillText(txt, 64, 36); BK.mwTex.needsUpdate = true; }

// ----------------------------------------------------------------- finished treats
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
function buildTreat(kind, o) {
  const g = new THREE.Group();
  if (kind === 'cake') {
    CY(0.17, 0.17, 0.09, M('#6a3b22'), 0, 0.045, 0, g, true, 26);
    const fc = o.frost || '#ff9ec0'; CY(0.178, 0.178, 0.03, M(fc, { type: 'phong', shininess: 40 }), 0, 0.105, 0, g, true, 26);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; SP(0.024, M(fc), Math.cos(a) * 0.172, 0.085 - (i % 3) * 0.012, Math.sin(a) * 0.172, g, false, 1, 1.6, 1, 8); }
    (o.tops || []).forEach((t) => {
      if (t === 'sprinkles') for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.15; const c = ['#ff5c8a', '#ffd23f', '#5cd6ff', '#7be07b', '#ffffff'][i % 5]; const s = B(0.02, 0.005, 0.005, M(c), Math.cos(a) * r, 0.123, Math.sin(a) * r, g); s.rotation.y = rnd() * 3; }
      if (t === 'cherry') [[0, 0], [0.08, 0.06], [-0.07, -0.08]].forEach(([x, z], i) => { SP(0.028, M('#d6143c', { type: 'phong', shininess: 90 }), x, 0.15, z, g, true); CY(0.002, 0.002, 0.05, M('#3f7a2f'), x + 0.01, 0.19, z, g, false, 4).rotation.z = 0.3; });
      if (t === 'straw') for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; const s = mk(new THREE.ConeGeometry(0.026, 0.05, 8), M('#ff3d5e'), Math.cos(a) * 0.12, 0.146, Math.sin(a) * 0.12, g, true); s.rotation.x = PI; SP(0.012, M('#4aa84a'), Math.cos(a) * 0.12, 0.178, Math.sin(a) * 0.12, g, false, 1, 0.5, 1, 6); }
      if (t === 'heart') { const sh = new THREE.Shape(); sh.moveTo(0, -0.03); sh.bezierCurveTo(-0.05, 0.01, -0.03, 0.05, 0, 0.025); sh.bezierCurveTo(0.03, 0.05, 0.05, 0.01, 0, -0.03); [[0.0, 0.0, 1.3], [0.09, 0.07, 0.8], [-0.09, 0.06, 0.8], [0.05, -0.09, 0.7], [-0.07, -0.08, 0.7]].forEach(([x, z, s], i) => { const h = mk(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }), M(i % 2 ? '#ff4f86' : '#ff9ec0'), x, 0.122, z, g, true); h.rotation.x = -PI / 2; h.scale.setScalar(s); }); }
      if (t === 'candle') [[-0.06, 0.02], [0.02, -0.06], [0.07, 0.05]].forEach(([x, z], i) => { CY(0.008, 0.008, 0.07, M(['#7fd8ff', '#ffd23f', '#ff9ec5'][i]), x, 0.158, z, g, false, 8); SP(0.011, M('#ffcf4a', { type: 'basic' }), x, 0.2, z, g, false, 0.8, 1.5, 0.8, 6); });
    });
  } else if (kind === 'cookies') {
    CY(0.2, 0.2, 0.012, M('#ffffff', { type: 'phong' }), 0, 0.006, 0, g, true, 26);
    for (let i = 0; i < 7; i++) { const a = i < 6 ? i / 6 * PI * 2 : 0, r = i < 6 ? 0.105 : 0; const c = CY(0.052, 0.05, 0.018, M('#d9a25f'), Math.cos(a) * r, 0.02 + (i === 6 ? 0.018 : 0), Math.sin(a) * r, g, true, 14); for (let j = 0; j < 5; j++) SP(0.011, M('#4a2a18'), Math.cos(j * 1.9 + i) * 0.028, 0.032 + (i === 6 ? 0.018 : 0), Math.sin(j * 1.9 + i) * 0.028, g, false, 1, 0.6, 1, 6);
      if (o.deco === 'sprinkles') for (let j = 0; j < 6; j++) B(0.014, 0.004, 0.004, M(['#ff5c8a', '#ffd23f', '#5cd6ff'][j % 3]), Math.cos(a) * r + Math.cos(j * 2.4) * 0.03, 0.04 + (i === 6 ? 0.018 : 0), Math.sin(a) * r + Math.sin(j * 2.4) * 0.03, g).rotation.y = j;
      if (o.deco === 'drizzle') for (let j = 0; j < 3; j++) B(0.09, 0.004, 0.006, M('#fff3e4'), Math.cos(a) * r, 0.039 + (i === 6 ? 0.018 : 0), Math.sin(a) * r + (j - 1) * 0.02, g).rotation.y = 0.5; }
  } else if (kind === 'shake') {
    const fc = o.col || '#ff9ec0'; mk(new THREE.CylinderGeometry(0.06, 0.042, 0.22, 20, 1, true), glass('#ffffff', 0.3), 0, 0.11, 0, g); CY(0.054, 0.04, 0.17, M(fc, { type: 'phong', shininess: 50 }), 0, 0.09, 0, g, true, 20); CY(0.042, 0.042, 0.01, white2(), 0, 0.005, 0, g, false, 14);
    if (o.top !== 'none') { for (let i = 0; i < 3; i++) SP(0.05 - i * 0.012, M('#ffffff'), 0, 0.185 + i * 0.03, 0, g, false, 1, 0.7, 1, 12); SP(0.018, M('#d6143c', { type: 'phong' }), 0, 0.28, 0, g); }
    const sw = CY(0.006, 0.006, 0.3, M('#ff4f86'), 0.02, 0.2, 0, g, false, 6); sw.rotation.z = -0.18;
  } else if (kind === 'protein') {
    const fc = o.col || '#d9b88f'; CY(0.045, 0.04, 0.2, glass('#ffffff', 0.35), 0, 0.1, 0, g, false, 18); CY(0.042, 0.037, 0.15, M(fc, { type: 'phong', shininess: 50 }), 0, 0.08, 0, g, true, 18); CY(0.048, 0.048, 0.02, M('#7c5cff'), 0, 0.21, 0, g, false, 18); CY(0.02, 0.02, 0.03, M('#ffffff'), 0, 0.235, 0, g, false, 10); CY(0.046, 0.046, 0.06, M('#7c5cff'), 0, 0.06, 0, g, false, 18).scale.set(1, 0.6, 1);
  }
  g.traverse((o2) => { if (o2.isMesh) o2.castShadow = true; });
  return g;
}
const white2 = () => M('#ffffff');
function handItem(kind, o) {
  const g = new THREE.Group();
  if (kind === 'cake') { CY(0.003, 0.003, 0.13, steel(), 0, -0.04, 0, g, false, 5).rotation.x = 1.2; const bite = B(0.04, 0.03, 0.04, M('#6a3b22'), 0, 0.012, 0.045, g); B(0.042, 0.012, 0.042, M(o.frost || '#ff9ec0'), 0, 0.03, 0.045, g); }
  else if (kind === 'cookies') { CY(0.04, 0.04, 0.012, M('#d9a25f'), 0, 0, 0.02, g, false, 14).rotation.x = 1.3; }
  else if (kind === 'shake') { const s = buildTreat('shake', o); s.scale.setScalar(0.55); s.position.y = -0.06; g.add(s); }
  else { const s = buildTreat('protein', o); s.scale.setScalar(0.6); s.position.y = -0.06; g.add(s); }
  return g;
}

// ----------------------------------------------------------------- recipes
const ING_COL = { powder: '#e6c7a0', milk: '#d9b48d', choc: '#7b4a2d' };
const RECIPES = {
  cake: {
    name: 'Chocolate cake', emo: '🎂', sub: 'eggless · microwave · frosting & toppings', tool: 'bowl', steps: [
      { t: 'Scoop 3 spoons of cake powder into the bowl', b: '🥄 Add cake powder', n: 3, ing: 'powder', col: '#e6c7a0', lvl: 0.3, say: ['bf', 'Ooh that smells chocolatey already 🤤'] },
      { t: 'Pour in some milk', b: '🥛 Pour milk', n: 2, ing: 'milk', col: '#d6aa80', lvl: 0.55 },
      { t: 'Tip in the chocolate chips', b: '🍫 Add chocolate', n: 3, ing: 'choc', col: '#7b4a2d', lvl: 0.64, say: ['bf', 'Save me a few chips!! 😋'] },
      { t: 'Stir it all together!', b: '🥄 Stir!', n: 8, stir: 1, col: '#5a3320', lvl: 0.68 },
      { t: 'Pour the batter into the cake tin', b: '🥧 Pour into tin', n: 1, act: 'pourTin' },
      { t: 'Carry the tin to the microwave', b: '📦 Put in microwave', n: 1, act: 'toMW', say: ['me', 'In you go, little cake 🥰'] },
      { t: 'Close the door and press START (90 seconds)', b: '▶ START', n: 1, act: 'cook', dev: 'mw', sec: 7, say: ['bf', 'It smells amazing already 🤤'] },
      { t: 'Take it out and let it cool', b: '🧊 Take it out', n: 1, act: 'fromMW', dev: 'mw', fin: 'cake' },
      { t: 'Spread on the frosting. Pick a flavour', pick: [['🍓 Strawberry', '#ff9ec0'], ['🍫 Chocolate', '#6b3b24'], ['🍦 Vanilla', '#fff1d6'], ['🫐 Blueberry', '#8f8cff']], key: 'frost', act: 'frost' },
      { t: 'Decorate it! Choose 3 toppings', multi: [['🌈 Sprinkles', 'sprinkles'], ['🍒 Cherries', 'cherry'], ['🍓 Strawberries', 'straw'], ['💗 Hearts', 'heart'], ['🕯️ Candles', 'candle']], need: 3, act: 'decor' },
    ], done: 'cake',
  },
  cookies: {
    name: 'Chocolate-chip cookies', emo: '🍪', sub: 'eggless · mix · shape · oven', tool: 'bowl', steps: [
      { t: 'Scoop cookie dough mix into the bowl', b: '🥄 Add dough mix', n: 3, ing: 'powder', col: '#e3c08a', lvl: 0.3 },
      { t: 'Pour in a little milk', b: '🥛 Pour milk', n: 1, ing: 'milk', col: '#dcb883', lvl: 0.45 },
      { t: 'Add lots of chocolate chips!', b: '🍫 Add chocolate', n: 3, ing: 'choc', col: '#a9733e', lvl: 0.6, say: ['bf', 'More chips. Always more chips 😏'] },
      { t: 'Mix the dough', b: '🥄 Mix!', n: 6, stir: 1, col: '#b88a55', lvl: 0.65 },
      { t: 'Roll 6 cookie balls onto the tray', b: '🍪 Roll a ball', n: 6, act: 'ball' },
      { t: 'Slide the tray into the oven', b: '📦 Into the oven', n: 1, act: 'toMW', dev: 'ov' },
      { t: 'Press START! Bake until golden', b: '▶ START', n: 1, act: 'cook', dev: 'ov', sec: 7, say: ['bf', 'That smell… I’m drooling 🤤'] },
      { t: 'Take the tray out to cool', b: '🧤 Take it out', n: 1, act: 'fromMW', dev: 'ov', fin: 'cookies' },
      { t: 'Finish them off. Pick one', pick: [['Plain 🍪', 'plain'], ['Sprinkles 🌈', 'sprinkles'], ['Choc drizzle 🍫', 'drizzle']], key: 'deco', act: 'deco' },
    ], done: 'cookies',
  },
  shake: {
    name: 'Milkshake', emo: '🥤', sub: 'blend any flavour you like', tool: 'blender', steps: [
      { t: 'Pick your flavour!', pick: [['🍓 Strawberry', '#ff9ec0'], ['🍫 Chocolate', '#8a5a3c'], ['🥭 Mango', '#ffc43d'], ['🍪 Cookies & cream', '#d8d0c8'], ['🍌 Banana', '#fbe38e']], key: 'col', act: 'flavour' },
      { t: 'Throw in some ice cubes', b: '🧊 Add ice', n: 3, ing: 'ice', lvl: 0.35 },
      { t: 'Pour in cold milk', b: '🥛 Pour milk', n: 2, ing: 'milk', lvl: 0.6 },
      { t: 'Add scoops of ice cream', b: '🍦 Add ice cream', n: 2, ing: 'cream', lvl: 0.72, say: ['bf', 'Make two. I’m stealing yours 😂'] },
      { t: 'Put the lid on and BLEND!', b: '⚡ Blend', n: 5, stir: 1, lvl: 0.72 },
      { t: 'Pour it into a tall glass', b: '🥤 Pour', n: 1, act: 'pourGlass', fin: 'shake' },
      { t: 'Top it off. Pick one', pick: [['Whipped cream 🍦', 'cream'], ['Just the straw', 'none']], key: 'top', act: 'topShake' },
    ], done: 'shake',
  },
  protein: {
    name: 'Protein drink', emo: '💪', sub: 'post-workout fuel for you or him', tool: 'blender', steps: [
      { t: 'Pick your flavour!', pick: [['🍫 Chocolate', '#7b4a2d'], ['🍌 Banana', '#f0d98a'], ['🍓 Strawberry', '#ff9ec0'], ['🥜 Peanut butter', '#c9955a']], key: 'col', act: 'flavour' },
      { t: 'Scoop 2 spoons of protein powder', b: '💪 Add protein', n: 2, ing: 'protein', lvl: 0.3 },
      { t: 'Add some milk', b: '🥛 Pour milk', n: 2, ing: 'milk', lvl: 0.58 },
      { t: 'Add ice for a cold one', b: '🧊 Add ice', n: 2, ing: 'ice', lvl: 0.66 },
      { t: 'Blend until smooth!', b: '⚡ Blend', n: 5, stir: 1, lvl: 0.66 },
      { t: 'Pour it into the shaker bottle', b: '🍶 Pour', n: 1, act: 'pourBottle', fin: 'protein' },
    ], done: 'protein',
  },
};
const LINES = {
  cake: { fin: 'Look at that cake!! 😍', bfHungry: 'Starving!! Give me a slice 😋', bfLike: 'Best cake in the world. Seriously 🥹🎂' },
  cookies: { fin: 'Golden and gooey 🍪✨', bfHungry: 'Cookies?? Yes please 🤤', bfLike: 'These are dangerous. I’ll eat them all 😂' },
  shake: { fin: 'It’s so pretty!! 🥤💗', bfHungry: 'I’m so thirsty. Is that for me? 😍', bfLike: 'Mmm… thick and creamy. Perfect 👌' },
  protein: { fin: 'Gym fuel, done 💪', bfHungry: 'Perfect. I just need protein 💪😅', bfLike: 'Tastes like victory 🏆' },
};

// ----------------------------------------------------------------- the scene
export function sceneBake(H) {
  buildBake(); const g = G.girl, b = bf.p, P = G.player; const Vh = new THREE.Vector3(), Vt = new THREE.Vector3();
  musicStart('lull'); G.lampMul = 1;
  const S = { t: 0, ph: 'pick', rk: null, R: null, si: 0, tap: 0, q: [], fetch: null, px: WX, stir: 0, stirT: 0, lvl: 0, col: new THREE.Color('#d9b48d'), carry: null, opts: {}, picks: [], parts: [], feed: null, eat: null, hold: null, bfx: 0.8, dev: { mw: 0, ov: 0 }, timer: null, treatKind: null, lastSay: -9, cam: 'back' };
  const K0w = (x, y, z, out = new THREE.Vector3()) => out.set(K0.x + x, K0.y + y, K0.z + z);
  const items = BK.ing;
  // ------------------------------------------------------------- reset station
  function reset3D() {
    Object.entries(items).forEach(([k, o]) => { o.position.copy(BK.rest[k]); o.rotation.set(0, 0, 0); });
    BK.bowl.visible = true; BK.blender.visible = false; BK.bat.visible = false; BK.liq.visible = false; BK.tin.visible = false; BK.tray.visible = false; BK.dough.forEach((d) => (d.visible = false));
    BK.tinBat.visible = false; BK.tin.position.set(WX, 0, WZ); BK.tray.position.set(WX, 0, WZ); BK.mwDoor.rotation.y = 0; BK.ovDoor.rotation.x = 0; BK.mwOpenM.color.set('#1d1a22'); BK.ovOpenM.color.set('#1d1a22'); BK.whisk.visible = true; S.lvlT = 0; S.lvlPrev = 0; S.colT = null; S.stir = 0; S.timer = null;
    S.lvl = 0; S.noBat = false; S.px = WX; S.carry = null; S.dev.mw = S.dev.ov = 0; S.opts = {}; S.picks = []; mwShow('0:00');
    BK.bowl.position.set(WX, 0, WZ); BK.blender.position.set(WX, 0, WZ);
    // old treat from a previous bake stays on the stand until a new one is finished
  }
  function clearTreat() { if (BK.treat) { BK.prod.remove(BK.treat); BK.treat = null; } BK.stand.visible = false; }
  function setTreat(kind, o) { if (BK.treat) BK.prod.remove(BK.treat); BK.treat = buildTreat(kind, o); BK.prod.add(BK.treat); BK.stand.visible = true; BK.stand.position.set(WX, 0, WZ); BK.prod.position.set(WX, 0.084, WZ); S.treatKind = kind; S.treatOpt = o; }
  // ------------------------------------------------------------- panel
  const panel = $('bake'), bT = $('bkT'), bN = $('bkN'), bBar = $('bkBar'), bTxt = $('bkTxt'), bBtn = $('bkBtn');
  function btn(label, fn, cls = '') { const e = document.createElement('button'); e.innerHTML = label; if (cls) e.className = cls; e.onclick = (ev) => { ev.stopPropagation(); sfx('pop'); fn(); }; bBtn.appendChild(e); return e; }
  function render() {
    bBtn.innerHTML = ''; panel.classList.add('on');
    if (S.ph === 'pick') {
      bT.textContent = 'Bake & make treats 🍰'; bN.textContent = ''; bBar.style.width = '0%'; bTxt.textContent = 'What shall we make today?';
      Object.entries(RECIPES).forEach(([k, r]) => btn(`<span class="big">${r.emo}</span> ${r.name}<small>${r.sub}</small>`, () => start(k), 'rcp'));
      btn('Not now', () => G.endScene(), 'ghost'); return;
    }
    if (S.ph === 'serve') {
      const r = S.R; bT.textContent = r.name + ' is ready! ' + r.emo; bN.textContent = ''; bBar.style.width = '100%'; bTxt.textContent = 'Ask him if he’s hungry… 😏';
      btn('💕 Feed him a bite', () => feed()); btn('😋 Have some myself', () => eat()); btn('🍰 Bake something else', () => { S.ph = 'pick'; S.cam = 'back'; S.snapCam = true; resetForNext(); render(); }); btn('Done', () => G.endScene(), 'ghost'); return;
    }
    const st = S.R.steps[S.si]; bT.textContent = S.R.name + ' ' + S.R.emo; bN.textContent = `Step ${S.si + 1} of ${S.R.steps.length}`; bBar.style.width = (S.si / S.R.steps.length * 100) + '%'; bTxt.textContent = st.t;
    const dis = S.busy();
    if (st.pick) st.pick.forEach(([lbl, v]) => btn(lbl, () => { if (!S.busy()) choose(st, v); }, dis ? 'off' : ''));
    else if (st.multi) {
      st.multi.forEach(([lbl, v]) => { const on = S.picks.includes(v); const e = btn(lbl + (on ? ' ✓' : ''), () => { if (S.busy()) return; if (on) S.picks = S.picks.filter((x) => x !== v); else if (S.picks.length < st.need) S.picks.push(v); S.dirty = true; decor(); }, on ? 'sel' : ''); });
      bN.textContent = `Toppings ${S.picks.length}/${st.need}`; btn('✅ Done decorating', () => { if (S.picks.length === st.need && !S.busy()) next(); }, S.picks.length === st.need ? 'go' : 'off');
    } else btn(st.b + (st.n > 1 ? ` (${S.tap}/${st.n})` : ''), () => primary(), 'go' + (dis ? ' off' : ''));
    btn('✖ Stop baking', () => G.endScene(), 'ghost');
  }
  S.busy = () => S.q.length > 0 || !!S.fetch || S.stir > 0 || !!S.feed || !!S.eat || !!S.timer;
  // ------------------------------------------------------------- flow
  function start(k) { S.ph = 'steps'; S.rk = k; S.R = RECIPES[k]; S.si = 0; S.tap = 0; reset3D(); clearTreat(); BK.bowl.visible = S.R.tool === 'bowl'; BK.blender.visible = S.R.tool === 'blender'; S.hold = null; stepSay(); render(); sfx('ding'); }
  function resetForNext() { reset3D(); }
  function stepSay() { const st = S.R.steps[S.si]; if (st && st.say) setTimeout(() => G.cs === S.self && G.say(st.say[0] === 'bf' ? bf : P, st.say[1], 3200), 500); }
  function next() {
    S.si++; S.tap = 0; S.picks = [];
    if (S.si >= S.R.steps.length) return finish();
    stepSay(); render();
  }
  function finish() {
    S.ph = 'serve'; const L = LINES[S.rk]; G.save.baked = (G.save.baked || 0) + 1; G.persist && G.persist(); sfx('cheer'); burstHearts(K0.x + S.px, 2.0, K0.z - 1.2, 10);
    BK.bowl.visible = false; BK.blender.visible = false; BK.tin.visible = false; BK.tray.visible = false;
    if (S.rk === 'cake') setTreat('cake', { frost: S.opts.frost, tops: S.picks_final || [] });
    if (S.rk === 'cookies') setTreat('cookies', { deco: S.opts.deco });
    if (S.rk === 'shake') setTreat('shake', { col: S.opts.col, top: S.opts.top });
    if (S.rk === 'protein') setTreat('protein', { col: S.opts.col });
    S.cam = 'front'; S.px = WX; S.q.push({ k: 'wait', t: 0.2 });
    setTimeout(() => { if (G.cs !== S.self) return; G.say(P, L.fin, 2800); }, 400);
    setTimeout(() => { if (G.cs !== S.self) return; G.say(P, 'Babe, are you hungry? 😏', 2800); }, 3200);
    setTimeout(() => { if (G.cs !== S.self) return; G.say(bf, L.bfHungry, 3400); }, 6000);
    render();
  }
  function primary() {
    if (S.ph !== 'steps' || S.busy()) return; const st = S.R.steps[S.si]; if (!st || st.pick || st.multi) return;
    if (st.ing) fetchIng(st); else if (st.stir) doStir(st); else doAct(st);
  }
  function choose(st, v) {
    if (st.key === 'frost') { S.opts.frost = v; } else if (st.key === 'deco') S.opts.deco = v; else if (st.key === 'col') { S.opts.col = v; S.col.set(v); } else if (st.key === 'top') S.opts.top = v;
    sfx('ting'); doAct(st, v);
  }
  // ---- action runners
  function fetchIng(st) { const it = items[st.ing]; S.fetch = { st, it, t: 0, dur: 1.15, poured: false, rest: BK.rest[st.ing].clone() }; sfx('whoosh'); }
  function doStir(st) { S.stir = 0.9; S.stirSt = st; sfx('click'); }
  function pourDone(st) {
    S.tap++; const fr = S.tap / st.n; const c0 = st.col ? new THREE.Color(st.col) : null;
    S.lvlT = lerp(S.lvlPrev || 0, st.lvl, fr); if (c0) S.colT = c0; if (S.R.tool === 'blender' && !st.col) S.colT = S.col.clone();
    if (S.tap >= st.n) { S.lvlPrev = st.lvl; }
  }
  function doAct(st, v) {
    const a = st.act;
    if (a === 'pourTin') { S.q.push({ k: 'call', fn: () => { sfx('fizz'); BK.tin.visible = true; BK.tin.position.set(WX + 0.55, 0, WZ); BK.tinBat.visible = true; BK.tinBatM.color.copy(BK.batMat.color); BK.tinBat.scale.set(0.138, 0.001, 0.138); S.tinFill = 0; S.noBat = true; } }, { k: 'tinfill' }, { k: 'call', fn: () => { S.lvl = 0; S.lvlT = 0; BK.bat.visible = false; S.tap = 1; } }, { k: 'wait', t: 0.3 }, { k: 'adv' }); }
    if (a === 'toMW') { const dev = st.dev || 'mw', it = S.rk === 'cake' ? BK.tin : BK.tray; const x = dev === 'mw' ? MWX : OVX; if (it === BK.tray) { it.visible = true; it.position.set(WX, 0, WZ); } BK.bowl.visible = false; BK.bat.visible = false; S.q.push({ k: 'carry', it }, { k: 'walk', x: x + (dev === 'mw' ? 0.0 : 0.0) }, { k: 'door', d: dev, o: 1 }, { k: 'put', it, dev }, { k: 'door', d: dev, o: 0 }, { k: 'adv' }); }
    if (a === 'cook') { S.q.push({ k: 'timer', dev: st.dev, sec: st.sec }, { k: 'door', d: st.dev, o: 1 }, { k: 'adv' }); }
    if (a === 'fromMW') { const dev = st.dev, it = S.rk === 'cake' ? BK.tin : BK.tray; S.q.push({ k: 'take', it, dev }, { k: 'door', d: dev, o: 0 }, { k: 'carry', it }, { k: 'walk', x: WX }, { k: 'drop', it }, { k: 'call', fn: () => { if (S.rk === 'cake') { BK.tinBatM.color.set('#5a3220'); BK.tinBat.scale.y = 0.05; } else { BK.doughM.color.set('#c98d4a'); BK.dough.forEach((d) => d.scale.set(1.15, 0.6, 1.15)); } sfx('ding'); } }, { k: 'wait', t: 0.6 }, { k: 'adv' }); }
    if (a === 'frost') S.q.push({ k: 'call', fn: () => { setTreat('cake', { frost: S.opts.frost, tops: [] }); BK.tin.visible = false; sfx('pop'); burstHearts(K0.x + WX, 1.7, K0.z + WZ, 4); } }, { k: 'wait', t: 0.7 }, { k: 'adv' });
    if (a === 'decor') decor();
    if (a === 'deco') S.q.push({ k: 'call', fn: () => { BK.tray.visible = false; setTreat('cookies', { deco: S.opts.deco }); burstHearts(K0.x + WX, 1.7, K0.z + WZ, 4); sfx('ting'); } }, { k: 'wait', t: 0.6 }, { k: 'adv' });
    if (a === 'ball') { const d = BK.dough[S.tap]; BK.tray.visible = true; if (d) d.visible = true; if (S.tap === 0) BK.tray.position.set(WX + 0.55, 0, WZ); sfx('pop'); S.tap++; S.q.push({ k: 'wait', t: 0.35 }); if (S.tap >= st.n) S.q.push({ k: 'adv' }); else render(); }
    if (a === 'flavour') { S.q.push({ k: 'call', fn: () => { S.col.set(S.opts.col); S.lvl = 0; S.lvlT = 0; } }, { k: 'wait', t: 0.2 }, { k: 'adv' }); }
    if (a === 'pourGlass' || a === 'pourBottle') S.q.push({ k: 'call', fn: () => { sfx('fizz'); } }, { k: 'wait', t: 0.8 }, { k: 'call', fn: () => { BK.liq.visible = false; BK.blender.visible = false; setTreat(a === 'pourGlass' ? 'shake' : 'protein', { col: '#' + S.col.getHexString(), top: 'none' }); } }, { k: 'wait', t: 0.5 }, { k: 'adv' });
    if (a === 'topShake') S.q.push({ k: 'call', fn: () => { setTreat('shake', { col: '#' + S.col.getHexString(), top: S.opts.top }); sfx('ting'); } }, { k: 'wait', t: 0.6 }, { k: 'adv' });
    render();
  }
  function decor() {
    const st = S.R.steps[S.si]; setTreat('cake', { frost: S.opts.frost, tops: S.picks.slice() }); S.picks_final = S.picks.slice(); sfx('pop'); burstHearts(K0.x + WX, 1.75, K0.z + WZ, 2); render();
  }
  function advance() { if (S.ph === 'steps') next(); }
  // ------------------------------------------------------------- feed him / eat
  function feed() {
    if (S.busy()) return; const o = S.treatOpt || {}; S.feed = { t: 0, item: handItem(S.treatKind, o), said: 0 }; g.hand.add(S.feed.item); H.addProp(S.feed.item); S.feed.item.visible = false; bBtn.innerHTML = ''; panel.classList.remove('on');
  }
  function eat() {
    if (S.busy()) return; const o = S.treatOpt || {}; S.eat = { t: 0, item: handItem(S.treatKind, o) }; g.hand.add(S.eat.item); H.addProp(S.eat.item); S.eat.item.visible = false; bBtn.innerHTML = ''; panel.classList.remove('on');
  }
  // ------------------------------------------------------------- particles
  const PG = new THREE.SphereGeometry(0.011, 6, 5); const pm = {}; const pmat = (c) => pm[c] || (pm[c] = new THREE.MeshLambertMaterial({ color: c }));
  function spawnParts(from, to, col, n = 9) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(PG, pmat(col)); m.position.copy(from).add(new THREE.Vector3((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.03)); m.userData = { v: new THREE.Vector3((to.x - from.x) * 1.2 + (Math.random() - 0.5) * 0.1, 0.1 + Math.random() * 0.2, (to.z - from.z) * 1.2 + (Math.random() - 0.5) * 0.1), t: Math.random() * 0.1 }; K.add(m); S.parts.push(m); } }
  // ------------------------------------------------------------- update
  const IK = { l: new THREE.Vector3(), r: new THREE.Vector3() }, IKB = { l: new THREE.Vector3(), r: new THREE.Vector3() };
  const ov = H.setOv;
  const doorTargets = () => ({ mw: S.dev.mw, ov: S.dev.ov });
  const scene = {
    dbg: S, kind: 'bake', dur: 1e9, exit: { gx: 26.2, gz: 11.2, bx: 27.4, bz: 11.2 },
    update(dt) {
      const T = S.t += dt;
      if (S.ph === 'steps' || S.ph === 'pick') S.cam = S.cam === 'front' ? 'front' : 'back';
      if (S.ph === 'pick') S.cam = 'back';
      // ---- queue
      const q = S.q[0]; let walking = false, walkDir = 0;
      if (q) {
        q.u = (q.u || 0) + dt;
        if (q.k === 'wait') { if (q.u >= q.t) S.q.shift(); }
        else if (q.k === 'call') { q.fn(); S.q.shift(); }
        else if (q.k === 'adv') { S.q.shift(); advance(); }
        else if (q.k === 'carry') { S.carry = q.it; S.q.shift(); }
        else if (q.k === 'drop') { S.carry = null; q.it.position.set(WX, 0, WZ); S.q.shift(); }
        else if (q.k === 'walk') { const dx = q.x - S.px; if (Math.abs(dx) < 0.04) { S.px = q.x; S.q.shift(); } else { S.px += Math.sign(dx) * Math.min(Math.abs(dx), 1.5 * dt); walking = true; walkDir = Math.sign(dx); } }
        else if (q.k === 'door') { const tgt = q.o; const key = q.d; S.dev[key] = damp(S.dev[key], tgt, 7, dt); if (Math.abs(S.dev[key] - tgt) < 0.03) { S.dev[key] = tgt; S.q.shift(); sfx(tgt ? 'click' : 'pop'); } }
        else if (q.k === 'put' || q.k === 'take') {
          const slotX = q.dev === 'mw' ? MWX + 0.05 : OVX; const slot = new THREE.Vector3(slotX, q.dev === 'mw' ? 0.045 : 0.08, WZ + 0.05), out = new THREE.Vector3(slotX, 0, WZ); const k = sm(0, 0.7, q.u);
          if (q.k === 'put') { S.carry = null; q.it.position.lerpVectors(out.set(slotX, 0, WZ - 0.05), slot, k); } else { q.it.position.lerpVectors(slot, out.set(slotX, 0, WZ), k); }
          if (q.u >= 0.75) { if (q.k === 'take') { q.it.position.set(slotX, 0, WZ); } S.q.shift(); }
        } else if (q.k === 'timer') {
          if (!S.timer) { S.timer = { t: 0, sec: q.sec, dev: q.dev }; sfx('beep'); }
          const tm = S.timer; tm.t += dt; const left = Math.max(0, 1 - tm.t / tm.sec); const secsShown = Math.ceil(left * 90);
          if (tm.dev === 'mw') mwShow(`${Math.floor(secsShown / 60)}:${String(secsShown % 60).padStart(2, '0')}`);
          if (Math.floor(tm.t * 2) !== tm.beat) { tm.beat = Math.floor(tm.t * 2); if (tm.beat % 3 === 0) sfx('sizzle'); }
          if (tm.t >= tm.sec) { S.timer = null; sfx('ding'); setTimeout(() => sfx('ding'), 260); setTimeout(() => sfx('ding'), 520); if (tm.dev === 'mw') mwShow('0:00'); S.q.shift(); }
        } else if (q.k === 'tinfill') {
          S.tinFill = (S.tinFill || 0) + dt * 1.1; const f = S.tinFill, pf = Math.min(1, f);
          BK.tinBat.scale.y = 0.001 + 0.045 * pf; BK.tinBat.position.y = 0.025 + BK.tinBat.scale.y / 2; BK.bat.scale.y = Math.max(0.001, BK.bat.scale.y * (1 - dt * 1.6)); BK.bowl.rotation.z = -0.62 * Math.sin(pf * PI);
          if (f > 1.0) { BK.bowl.visible = false; BK.bowl.rotation.z = 0; BK.tin.position.x = lerp(WX + 0.55, WX, sm(1.0, 1.5, f)); }
          if (f >= 1.5) { BK.tin.position.x = WX; S.q.shift(); }
        }
      }
      // door + glow visuals
      BK.mwDoor.rotation.y = -1.9 * S.dev.mw; BK.ovDoor.rotation.x = 1.45 * S.dev.ov;
      { const c1 = (S.timer && S.timer.dev === 'mw') ? '#ffe08a' : '#1d1a22', c2 = (S.timer && S.timer.dev === 'ov') ? '#ff9a3d' : '#1d1a22'; BK.mwOpenM.color.lerp(new THREE.Color(c1), Math.min(1, dt * 5)); BK.ovOpenM.color.lerp(new THREE.Color(c2), Math.min(1, dt * 5)); }
      // ---- carry follows her
      if (S.carry) { S.carry.position.set(S.px + (S.carry === BK.tin || S.carry === BK.tray ? 0 : 0), 0, WZ + 0.0); }
      // ---- ingredient fetch
      let fetchPos = null;
      if (S.fetch) {
        const f = S.fetch; f.t += dt / f.dur; const u = f.t; const it = f.it; const hp = new THREE.Vector3(WX + 0.05, 0.32, WZ - 0.02);
        const to = new THREE.Vector3(S.px + 0.05, S.R.tool === 'blender' ? 0.5 : 0.33, WZ - 0.02);
        if (u < 0.3) { const k = sm(0, 0.3, u); it.position.lerpVectors(f.rest, to, k); it.position.y += Math.sin(k * PI) * 0.1; it.rotation.z = 0; }
        else if (u < 0.75) { const k = sm(0.3, 0.5, u); it.position.copy(to); it.rotation.z = -1.35 * k * (1 - sm(0.68, 0.75, u)) * (it === items.ice ? 0.9 : 1); if (u > 0.4 && !f.poured) { f.poured = true; pourDone(f.st); spawnParts(new THREE.Vector3(to.x - 0.07, to.y - 0.02, to.z), new THREE.Vector3(S.px, 0.1, WZ), f.st.col || ING_COL[f.st.ing] || '#ffe0e8', 12); sfx(f.st.ing === 'milk' ? 'fizz' : 'pop'); } }
        else { const k = sm(0.75, 1, u); it.position.lerpVectors(to, f.rest, k); it.position.y += Math.sin(k * PI) * 0.06; it.rotation.z = 0; }
        fetchPos = K0w(it.position.x, it.position.y + 0.12, it.position.z);
        if (u >= 1) { it.position.copy(f.rest); it.rotation.set(0, 0, 0); const st = f.st; S.fetch = null; if (S.tap >= st.n) { S.q.push({ k: 'wait', t: 0.2 }, { k: 'adv' }); } else render(); }
      }
      // ---- stirring
      if (S.stir > 0) { S.stir -= dt; S.stirT += dt * 9; if (S.stir <= 0) { const st = S.stirSt; S.stir = 0; S.tap++; const mixk = S.tap / st.n; if (st.col) S.colT = new THREE.Color(st.col); S.lvlT = st.lvl; if (S.tap >= st.n) { S.q.push({ k: 'wait', t: 0.15 }, { k: 'adv' }); } else render(); } }
      // ---- bowl / blender contents
      if (S.lvlT !== undefined) { S.lvl = damp(S.lvl, S.lvlT, 4, dt); }
      if (S.colT) { S.col.lerp(S.colT, Math.min(1, dt * 3)); }
      if (S.ph === 'steps') {
        if (S.R.tool === 'bowl') { const h = S.lvl * 0.14; BK.bat.visible = S.lvl > 0.01 && BK.bowl.visible && !S.noBat; BK.bat.scale.y = Math.max(0.001, h); BK.bat.position.y = 0.02 + h / 2; BK.batMat.color.copy(S.col); }
        else { const h = S.lvl * 0.3; BK.liq.visible = S.lvl > 0.01 && BK.blender.visible; BK.liq.scale.y = Math.max(0.001, h); BK.liq.position.y = 0.11 + h / 2; BK.liqMat.color.copy(S.col); }
      }
      // whisk / blender shake
      const ws = S.stir > 0 ? 1 : 0; const stirA = S.stirT;
      if (S.R && S.R.tool === 'bowl') { BK.whisk.position.set(0.04 + Math.cos(stirA) * 0.05 * ws, 0.05, 0.02 + Math.sin(stirA) * 0.05 * ws); BK.whisk.rotation.set(0.28 * ws * Math.sin(stirA + 1) * 0.5, stirA * ws, 0.28); BK.whisk.visible = BK.bowl.visible; }
      if (S.R && S.R.tool === 'blender') { BK.blender.position.x = WX + (ws ? Math.sin(T * 60) * 0.004 : 0); BK.blender.position.z = WZ + (ws ? Math.cos(T * 53) * 0.004 : 0); }
      // particles
      for (let i = S.parts.length - 1; i >= 0; i--) { const m = S.parts[i], d = m.userData; d.t += dt; d.v.y -= 2.2 * dt; m.position.addScaledVector(d.v, dt); m.scale.setScalar(Math.max(0.2, 1 - d.t)); if (m.position.y < 0.05 || d.t > 0.9) { K.remove(m); S.parts.splice(i, 1); } }
      // ---- people placement
      const phase = S.ph; const feeding = S.feed || S.eat || phase === 'serve';
      let gx = K0.x + S.px, gz = K0.z - 1.0, gh = 0;
      let bx = K0.x + 0.7, bz = K0.z + 1.15, bh = PI;
      if (walking) { gh = walkDir > 0 ? PI / 2 : -PI / 2; }
      g.speed = walking ? 1.3 : 0; g.sit = 0; g.armMode = b.armMode = 'none'; b.sit = 0; b.speed = 0;
      if (phase === 'serve') { gx = K0.x + WX + 0.0; gz = K0.z - 1.05; bx = gx + 0.9; bz = gz + 0.1; gh = PI / 2 - 0.15; bh = -PI / 2 + 0.15; }
      if (phase === 'serve' && !S.snapped) { S.snapped = true; P.x = gx; P.z = gz; P.h = gh; bf.x = bx; bf.z = bz; bf.h = bh; S.snapCam = true; } if (phase !== 'serve') S.snapped = false;
      P.x = damp(P.x, gx, walking ? 30 : 10, dt); P.z = damp(P.z, gz, 10, dt); P.y = G.groundY(P.x, P.z); P.h += (gh - P.h) * Math.min(1, dt * 9) * 1;
      bf.x = damp(bf.x, bx, 4, dt); bf.z = damp(bf.z, bz, 4, dt); bf.y = G.groundY(bf.x, bf.z); bf.h += (bh - bf.h) * Math.min(1, dt * 5);
      // ---- hands
      const gik = {}; const work = phase === 'steps';
      const rest = (sd) => K0w(S.px + sd * 0.24, 0.045, WZ - 0.12);
      let lt = rest(-1), rt = rest(1); let lw = work ? 0.85 : 0, rw = work ? 0.85 : 0;
      if (S.carry) { lt = K0w(S.carry.position.x - 0.17, 0.045, S.carry.position.z); rt = K0w(S.carry.position.x + 0.17, 0.045, S.carry.position.z); lw = rw = 1; }
      else if (S.fetch && fetchPos) { rt = fetchPos.clone(); lt = K0w(WX - 0.2, 0.14, WZ + 0.02); }
      else if (S.stir > 0 && S.R.tool === 'bowl') { BK.whisk.localToWorld(rt.set(0, 0.25, 0)); lt = K0w(WX - 0.21, 0.17, WZ - 0.0); }
      else if (S.stir > 0) { rt = K0w(WX + 0.0, 0.46, WZ - 0.0); rt.x += Math.sin(T * 55) * 0.004; lt = K0w(WX - 0.12, 0.3, WZ - 0.06); rw = lw = 1; }
      else if (S.R && S.R.steps[S.si] && S.R.steps[S.si].act === 'decor') { rt = K0w(WX + 0.15, 0.24, WZ - 0.02); lt = K0w(WX - 0.22, 0.1, WZ + 0.0); }
      if (S.feed) { rw = 1; }
      IK.l.copy(lt); IK.r.copy(rt);
      const lean = work ? 0.22 : 0.05;
      if (phase === 'serve' && !feeding) { g.ik = null; }
      else if (phase === 'serve' && S.feed) {
        const F = S.feed; F.t += dt; const t = F.t; b.head.getWorldPosition(Vh); const mouth = Vt.set(Vh.x + 0.2 * Math.sign(P.x - bf.x || 1), Vh.y - 0.07, Vh.z + 0.0);
        const pick = sm(0.2, 1.0, t), reach = sm(1.0, 1.9, t) * (1 - sm(3.0, 3.8, t)); const chest = new THREE.Vector3(P.x + 0.2, 1.1, P.z - 0.1);
        F.item.visible = t > 0.4;
        const tgt = new THREE.Vector3().lerpVectors(chest, mouth, reach); IK.r.copy(tgt);
        IK.l.set(P.x - 0.05, 1.0, P.z + 0.15); g.ik = { r: { t: IK.r, pole: [-0.6, -1, -0.3], w: pick * (1 - sm(3.7, 4.0, t)) } };
        const bite = sm(1.8, 2.1, t) * (1 - sm(2.4, 2.7, t)), chew = t > 2.6 && t < 4.4 ? 0.3 + 0.2 * Math.sin(t * 12) : 0;
        b.openMouth = reach > 0.5 && t < 2.6 ? 0.55 * sm(1.4, 1.8, t) * (1 - bite) : chew; b.eyesClosed = t > 2.6 && t < 4.4 ? 0.8 : 0; g.eyesClosed = 0; b.smile = 1; g.smile = 1;
        ov(b, { head: [0.1 * reach, 0, 0], torso: [0.12 * reach, 0, 0] }, dt); ov(g, { torso: [0.1, 0, 0], head: [0, 0, 0] }, dt);
        g.lookTarget = { x: Vh.x, y: Vh.y, z: Vh.z }; b.lookTarget = reach > 0.3 ? { x: P.x, y: 1.4, z: P.z } : null;
        if (t > 2.3 && F.said < 1) { F.said = 1; G.say(bf, LINES[S.rk].bfLike, 3600); burstHearts(bf.x, 1.9, bf.z, 8); sfx('aww'); }
        if (t > 4.6) { g.ik = null; b.ik = null; F.item.parent && F.item.parent.remove(F.item); S.feed = null; S.ph = 'serve'; ov(g, {}, dt); render(); }
      } else if (phase === 'serve' && S.eat) {
        const E = S.eat; E.t += dt; const t = E.t; g.head.getWorldPosition(Vh); const mouth = Vt.set(Vh.x + Math.sin(P.h) * 0.16, Vh.y - 0.07, Vh.z + Math.cos(P.h) * 0.16); const chest = new THREE.Vector3(P.x + Math.sin(P.h) * 0.3, 1.1, P.z + Math.cos(P.h) * 0.3);
        E.item.visible = t > 0.4; const k = sm(0.8, 1.6, t) * (1 - sm(2.8, 3.4, t)); IK.r.lerpVectors(chest, mouth, k);
        g.ik = { r: { t: IK.r, pole: [-0.6, -1, -0.3], w: sm(0.2, 0.8, t) * (1 - sm(3.3, 3.7, t)) } };
        g.openMouth = t > 1.4 && t < 1.7 ? 0.5 : (t > 1.9 && t < 3.3 ? 0.25 + 0.15 * Math.sin(t * 12) : 0); g.eyesClosed = t > 1.9 && t < 3.4 ? 0.85 : 0; g.smile = 1;
        ov(g, { head: [-0.04 * k, 0, 0] }, dt);
        if (t > 2.4 && E.said !== 1) { E.said = 1; G.say(P, pick(['Mmm!! So good 😍', 'I’m so proud of this 🥹', 'Okay I’m a great baker 😎']), 3200); sfx('gulp'); }
        if (t > 3.9) { g.ik = null; E.item.parent && E.item.parent.remove(E.item); S.eat = null; render(); }
      } else {
        g.ik = { l: { t: IK.l, pole: [0.55, -1, -0.3], w: lw }, r: { t: IK.r, pole: [-0.55, -1, -0.3], w: rw } };
        const sw = Math.sin(T * 0.9) * 0.02; ov(g, { torso: [lean + (S.stir > 0 ? 0.06 * Math.sin(stirA) : 0), 0, sw], head: [0.12, S.stir > 0 ? 0.05 * Math.sin(stirA) : 0, 0] }, dt);
        g.smile = 0.8; g.eyesClosed = 0; g.openMouth = 0;
        const focus = S.fetch && fetchPos ? fetchPos : K0w(WX, 0.15, WZ); g.lookTarget = phase === 'serve' ? { x: bf.x, y: 1.5, z: bf.z } : { x: focus.x, y: focus.y, z: focus.z };
      }
      // ---- his idle: watching, now and then glancing at her, sneaking a nibble
      if (!(phase === 'serve')) {
        const sneak = Math.sin(T * 0.21 + 1) > 0.97 && phase === 'steps'; const glance = Math.sin(T * 0.35) > 0.4;
        b.ik = null; ov(b, { torso: [0.05, 0.25, 0.02 * Math.sin(T * 0.7)], head: [0.05, 0, 0], lSh: [-0.15, 0, -0.1], rSh: [-0.5, 0, 0.25], rEl: [-0.7, 0, 0], lEl: [-0.3, 0, 0] }, dt); b.smile = 0.8; b.eyesClosed = 0; b.openMouth = 0;
        b.lookTarget = glance ? { x: P.x, y: 1.45, z: P.z } : { x: K0.x + WX, y: 1.2, z: K0.z + WZ };
      }
      // let the quiet moment be: bf comment on first entry
      if (T > 1.0 && !S.hello) { S.hello = true; G.say(bf, 'Baking?! Yes please. I’m starving 😋', 3600); }
      if (T > 5 && !S.hello2) { S.hello2 = true; G.say(P, 'Pick something and let’s make it together 🥰', 3200); }
      if (!S.rendered) { S.rendered = true; render(); }
      { const bz = S.busy(); if (S.lastBusy && !bz && (S.ph === 'steps' || S.ph === 'serve')) render(); S.lastBusy = bz; }
    },
    cam(c, dt) {
      const T = S.t; const back = S.cam === 'back'; const cx = K0.x + S.px * 0.5 + (back ? 1.4 : 0.8) + 0.15 * Math.sin(T * 0.2);
      const tgt = back ? new THREE.Vector3(cx, 2.02, 9.9) : new THREE.Vector3(K0.x - 0.35 + 0.12 * Math.sin(T * 0.3), 1.7, 14.5); const look = back ? new THREE.Vector3(K0.x + S.px * 0.7 - 0.1, 1.05, K0.z - 0.55) : new THREE.Vector3(K0.x - 0.5, 1.25, 12.25);
      if (T < 0.15 || S.snapCam) { c.position.copy(tgt); S.look = null; S.snapCam = false; } c.position.x = damp(c.position.x, tgt.x, 2.4, dt); c.position.y = damp(c.position.y, tgt.y, 2.4, dt); c.position.z = damp(c.position.z, tgt.z, 2.4, dt);
      if (!S.look) S.look = look.clone(); S.look.x = damp(S.look.x, look.x, 3, dt); S.look.y = damp(S.look.y, look.y, 3, dt); S.look.z = damp(S.look.z, look.z, 3, dt);
      c.lookAt(S.look); H.setFov(c, back ? 46 : 42);
    },
    prompt: () => S.ph === 'steps' ? 'Press E to do the next bit 🥄  ·  Esc to stop' : 'Baking time 🧁  ·  Esc to stop',
    onAct() { if (S.ph === 'steps') primary(); },
    teardown() {
      panel.classList.remove('on'); g.ik = null; b.ik = null; S.parts.forEach((m) => K.remove(m)); S.parts = [];
      [S.feed, S.eat].forEach((o) => { if (o && o.item.parent) o.item.parent.remove(o.item); });
      reset3D(); BK.bowl.visible = true; BK.whisk.visible = true; BK.bowl.rotation.set(0, 0, 0); if (BK.treat) { BK.stand.position.set(-0.85, 0, 0.3); BK.prod.position.set(-0.85, 0.084, 0.3); }
    },
  };
  S.self = scene;
  const pick = (a) => a[(Math.random() * a.length) | 0];
  S.pickFn = pick;
  reset3D();
  return scene;
}
