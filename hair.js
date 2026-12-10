import { THREE } from './util.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// -------------------------------------------------------------------------------------------------
// Nia's hair: thick, glossy locks (flat ribbons with a bright centre line and dark roots, stacked in layers)
// instead of thin strings. 11 styles for her, 8 for him.
// -------------------------------------------------------------------------------------------------
export const HAIR_KEYS = ['long', 'pony', 'buns', 'braid', 'bob', 'waves', 'topknot', 'pigtails', 'halfup', 'curly', 'sidepony'];
export const HAIRS_F = ['Long & loose', 'High ponytail', 'Two buns', 'Side braid', 'Cute bob', 'Soft waves', 'Top knot', 'Pigtails', 'Half-up bow', 'Curly volume', 'Side ponytail'];
export const HAIR_KEYS_M = ['short', 'quiff', 'slick', 'wavy', 'mcurly', 'mbun', 'buzz', 'mlong'];
export const HAIRS_M = ['Short & neat', 'Quiff', 'Slick back', 'Wavy surfer', 'Curly', 'Man bun', 'Buzz cut', 'Long & straight'];
export const HAIR_COLORS = ['#3a2218', '#6b3f2a', '#8c2f4a', '#e88aa8', '#17120f', '#b98a4e', '#c9a15a', '#a8451f', '#5b2a6e', '#8a8a94', '#d58a7a', '#4a6fd6'];
export const HAIR_COLOR_NAMES = ['Dark brown', 'Chestnut', 'Burgundy', 'Rose pink', 'Jet black', 'Caramel', 'Honey blonde', 'Ginger', 'Plum', 'Silver', 'Rose gold', 'Blue'];

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

export function buildHairNew(C, key) {
  const { part, grp, sph, std, m, addHair, scalp, SK, rnd, capGeo, curtainGeo, bangsClumps, tube } = C;
  const known = HAIR_KEYS.includes(key) || HAIR_KEYS_M.includes(key); if (!known) return false;
  m.hair.side = THREE.DoubleSide; m.hair.clearcoat = 0.06; m.hair.clearcoatRoughness = 0.6; m.hair.roughness = 0.56; m.hair.sheen = 0.35;

  // ---- one thick ribbon lock ----
  const lock = (pts, w0, w1, o = {}) => {
    const seg = o.seg || 18, curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
    const pos = [], col = [], idx = [], k = o.k || (0.88 + rnd() * 0.32), bulge = o.bulge ?? 0.2, nrm = V3(0, 0, 0), side = V3(0, 0, 0);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, c = curve.getPointAt(t), tg = curve.getTangentAt(t);
      if (o.ax !== undefined) nrm.set(c.x - o.ax, 0, c.z - o.az); else nrm.set(c.x, Math.max(0, c.y - SK.cy) * 0.5, c.z - SK.cz);
      if (nrm.lengthSq() < 1e-6) nrm.set(0, 0, -1); nrm.normalize();
      side.crossVectors(tg, nrm); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
      const w = lerp(w0, w1, Math.pow(t, 0.85)) * 0.5 * (t > 0.88 ? 1 - ((t - 0.88) / 0.12) * 0.55 : 1);
      const sh = (0.6 + 0.46 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.62 + 0.2)) * k, ed = sh * 0.72, md = sh * 1.14;
      pos.push(c.x - side.x * w, c.y - side.y * w, c.z - side.z * w, c.x + nrm.x * w * bulge * 2, c.y + nrm.y * w * bulge * 2, c.z + nrm.z * w * bulge * 2, c.x + side.x * w, c.y + side.y * w, c.z + side.z * w);
      col.push(ed, ed, ed, md, md, md, ed, ed, ed);
      if (i < seg) { const a = i * 3, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const merge = (list) => mergeGeometries(list, false);
  const hm = (geo, g) => part(geo, m.hair, g, 0, 0, 0, true);
  const colorize = (geo, v = 0.9) => { geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(v), 3)); return geo; };
  const wv = (ph, k, a) => a * Math.sin(ph + k * 1.7);

  // hair hanging BEHIND the shoulders
  const back = (lam, len, o = {}) => {
    const wave = o.wave ?? 0.01, ph = o.ph ?? rnd() * 6.28, p0 = o.p0 ?? 0.5 + rnd() * 0.25, sx = Math.sin(lam) * 0.123, curl = o.curl ?? 0;
    const r1 = scalp(lam, p0, 0.004), r2 = scalp(lam, p0 + 0.65, 0.017), r3 = scalp(lam, 1.6, 0.027);
    return lock([[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x, r3.y, r3.z], [sx * 0.99 + wv(ph, 0, wave), -0.11, -0.116], [sx * 1.04 + wv(ph, 1, wave), -0.12 - len * 0.3, -0.13], [sx + wv(ph, 2, wave), -0.12 - len * 0.64, -0.136], [sx * 0.94 + wv(ph, 3, wave) + curl, -0.12 - len, -0.128 + (o.tuck || 0)]], o.w0 ?? 0.058, o.w1 ?? 0.036, { k: o.k });
  };
  // hair falling in FRONT of the shoulders (framing the face)
  const front = (lam, len, o = {}) => {
    const wave = o.wave ?? 0.008, ph = o.ph ?? rnd() * 6.28, p0 = o.p0 ?? 0.55 + rnd() * 0.2, sg = Math.sign(Math.sin(lam)) || 1;
    const r1 = scalp(lam, p0, 0.004), r2 = scalp(lam, p0 + 0.6, 0.019), r3 = scalp(lam, 1.62, 0.03);
    return lock([[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x, r3.y, r3.z], [sg * 0.112, -0.1, 0.03], [sg * (0.12 + wv(ph, 0, wave)), -0.2, 0.1], [sg * (0.104 + wv(ph, 1, wave)), -0.12 - len * 0.6, 0.134], [sg * (0.092 + wv(ph, 2, wave) + (o.curl || 0)), -0.12 - len * 0.88, 0.138]], o.w0 ?? 0.056, o.w1 ?? 0.034, { k: o.k });
  };
  // short face-framing wisps that stop at the jaw / collar bone
  const tendril = (lam, len, o = {}) => {
    const sg = Math.sign(Math.sin(lam)) || 1, r1 = scalp(lam, 0.95, 0.004), r2 = scalp(lam, 1.5, 0.02), ph = rnd() * 6;
    return lock([[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [sg * 0.106, -0.01 + r2.y * 0.2, 0.05], [sg * (0.108 + Math.sin(ph) * 0.006), -0.04 - len * 0.5, 0.078], [sg * (0.1 + Math.sin(ph + 1) * 0.008), -0.05 - len, 0.092]], o.w0 ?? 0.03, o.w1 ?? 0.014, { seg: 12 });
  };
  const sideLams = (n, a0 = 0.95, a1 = 1.62) => { const o = []; for (let s = -1; s <= 1; s += 2) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i / Math.max(1, n - 1)); o.push(s > 0 ? a : TAU - a); } return o; };
  const backLams = (n, spread = 1.2) => Array.from({ length: n }, (_, i) => Math.PI + ((i / (n - 1)) - 0.5) * 2 * spread);
  const fringe = (n, w = 0.034) => bangsClumps(n, 0.085).map((c) => lock(c.pts, w, 0.012, { seg: 12, k: 0.95 + rnd() * 0.25 }));
  const tie = (g, x, y, z, col = '#ff7aa6', r = 0.026) => { const t = part(new THREE.TorusGeometry(r, 0.009, 8, 16), std(col, { roughness: 0.7 }), g, x, y, z); return t; };
  // locks swept up and back from the hairline to a tie point T (sleek ponytail / bun base)
  const sweepUp = (T, n, lamSpan = 2.6, psi = 1.0) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const lam = (i / (n - 1) - 0.5) * 2 * lamSpan + (rnd() - 0.5) * 0.05 + 0; const lam2 = lam < 0 ? TAU + lam : lam;
      const a = scalp(lam2, psi + rnd() * 0.25, 0.004), b = scalp(lam2, psi * 0.62, 0.014);
      out.push(lock([[a.x, a.y, a.z], [b.x, b.y, b.z], [lerp(b.x, T[0], 0.65), lerp(b.y, T[1], 0.65) + 0.012, lerp(b.z, T[2], 0.65)], T], 0.05, 0.03, { seg: 14 }));
    }
    return out;
  };
  const tail = (T, n, len, opts = {}) => {
    const out = [], wave = opts.wave ?? 0.012, drift = opts.drift || [0, 0];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU + rnd() * 0.3, ph = rnd() * 6.28, rr = (opts.rr ?? 0.022) + rnd() * 0.014;
      const pts = [[T[0], T[1], T[2]], [T[0] + Math.cos(a) * rr * 0.6 + drift[0] * 0.2, T[1] - 0.03, T[2] - 0.045 + drift[1] * 0.2], [T[0] + Math.cos(a) * rr * 1.4 + drift[0] * 0.5 + wv(ph, 0, wave), T[1] - len * 0.35, T[2] - 0.075 - Math.abs(Math.sin(a)) * 0.012 + drift[1] * 0.5], [T[0] + Math.cos(a) * rr * 1.7 + drift[0] * 0.8 + wv(ph, 1, wave), T[1] - len * 0.68, T[2] - 0.085 + drift[1] * 0.8], [T[0] + Math.cos(a) * rr * 1.3 + drift[0] + wv(ph, 2, wave * 1.3), T[1] - len, T[2] - 0.078 + drift[1]]];
      out.push(lock(pts, opts.w0 ?? 0.052, opts.w1 ?? 0.028, { ax: T[0] + drift[0] * 0.5, az: T[2] - 0.07 + drift[1] * 0.5, k: 0.85 + rnd() * 0.35 }));
    }
    return out;
  };
  const bun = (g, x, y, z, r = 0.055, loops = 7) => {
    const b = sph(r, m.hair, g, x, y, z, 1, 0.9, 1, true); colorize(b.geometry, 0.95);
    for (let k = 0; k < loops; k++) { const t = part(new THREE.TorusGeometry(r * (0.95 - k * 0.07), 0.0105, 6, 20), m.hair, g, x, y + (k - loops / 2) * 0.006, z); t.rotation.x = 1.0 + k * 0.22; t.rotation.z = k * 0.9; colorize(t.geometry, 0.7 + (k % 3) * 0.16); }
    return b;
  };
  const curlPts = (root, down, turns, rad, len) => { const pts = [root]; for (let i = 1; i <= 14; i++) { const t = i / 14, a = t * turns * TAU; pts.push([down[0] + Math.cos(a) * rad * Math.min(1, t * 2), root[1] - 0.02 - t * len, down[1] + Math.sin(a) * rad * Math.min(1, t * 2)]); } return pts; };

  const S = (lam, psi, off = 0.01) => { const v = scalp(lam < 0 ? lam + TAU : lam, psi, off); return [v.x, v.y, v.z]; };
  // short-hair locks that lie on the skull, fanning out from the crown
  const topLocks = (n, off = 0.02) => { const out = []; for (let i = 0; i < n; i++) { const lam = (i / n) * TAU + (rnd() - 0.5) * 0.3, p0 = 0.05 + rnd() * 0.2, pe = 1.2 + rnd() * 0.15 + (Math.cos(lam) < -0.3 ? 0.35 : 0); out.push(lock([S(lam, p0, off * 0.8), S(lam, 0.55, off), S(lam, (0.55 + pe) / 2 + 0.15, off), S(lam, pe, off * 0.6)], 0.05, 0.026, { seg: 10 })); } return out; };
  const fringeM = (n) => { const out = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), lam = (u - 0.5) * 2 * 0.7; out.push(lock([S(lam * 0.5, 0.52, 0.016), S(lam * 0.7, 0.8, 0.02), S(lam * 0.9, 0.98, 0.016)], 0.05, 0.024, { seg: 8 })); } return out; };
  const cap = (g, sh = 0, v = 0.008) => hm(capGeo(sh, v), g);
  switch (key) {
    // ------------------------------------------------------------------ HER
    case 'long': addHair('long', (g) => { cap(g, 0, 0.008); hm(curtainGeo(0.34), g); hm(merge([...backLams(96, 1.28).map((l) => back(l, 0.34 + rnd() * 0.12, { wave: 0.01, w0: 0.066 })), ...sideLams(24).map((l) => front(l, 0.34 + rnd() * 0.08)), ...fringe(18)]), g); }); break;
    case 'waves': addHair('waves', (g) => { cap(g, 0, 0.008); hm(curtainGeo(0.4), g); hm(merge([...backLams(90, 1.28).map((l) => back(l, 0.4 + rnd() * 0.14, { wave: 0.03, curl: (rnd() - 0.5) * 0.04, w0: 0.062 })), ...sideLams(26).map((l) => front(l, 0.4 + rnd() * 0.08, { wave: 0.026, curl: 0.02, w0: 0.06 })), ...fringe(18, 0.045)]), g); }); break;
    case 'pony': addHair('pony', (g) => {
      cap(g, 0, 0.007); const T = [0, SK.cy + 0.088, -0.066]; hm(merge([...sweepUp(T, 46, 2.7), ...fringe(14)]), g);
      const tg = new THREE.Group(); tg.position.set(T[0], T[1], T[2]); g.add(tg); C.H.ponyTail = tg; hm(merge(tail([0, 0, 0], 46, 0.44, { wave: 0.02, rr: 0.034, w0: 0.066, w1: 0.036 })), tg); tie(g, T[0], T[1] - 0.004, T[2] - 0.01, '#ff7aa6').rotation.x = 1.0;
    }); break;
    case 'buns': addHair('buns', (g) => {
      cap(g, 0, 0.007); const L = [...fringe(14)]; [-1, 1].forEach((sx) => { const T = [sx * 0.07, SK.cy + 0.1, -0.03]; for (let i = 0; i < 16; i++) { const lam = (sx > 0 ? 0 : TAU) + sx * (0.2 + (i / 15) * 2.4), a = scalp(lam, 0.95 + rnd() * 0.3, 0.004), b = scalp(lam, 0.6, 0.014); L.push(lock([[a.x, a.y, a.z], [b.x, b.y, b.z], [lerp(b.x, T[0], 0.7), lerp(b.y, T[1], 0.7), lerp(b.z, T[2], 0.7)], T], 0.05, 0.03, { seg: 12 })); } });
      hm(merge(L), g); [-1, 1].forEach((sx) => { bun(g, sx * 0.07, SK.cy + 0.118, -0.03, 0.056); tie(g, sx * 0.07, SK.cy + 0.092, -0.03, '#ff7aa6', 0.034).rotation.x = 1.25; });
      hm(merge(sideLams(3, 1.1, 1.5).map((l) => tendril(l, 0.11 + rnd() * 0.05))), g);
    }); break;
    case 'braid': addHair('braid', (g) => {
      cap(g, 0, 0.007); const L = [...fringe(15)]; for (let i = 0; i < 22; i++) { const lam = TAU - (0.7 + (i / 21) * 1.9), a = scalp(lam, 0.8 + rnd() * 0.3, 0.004), b = scalp(lam, 1.4, 0.02); L.push(lock([[a.x, a.y, a.z], [b.x, b.y, b.z], [-0.092, -0.06, -0.08], [-0.095, -0.14, -0.06]], 0.05, 0.034, { seg: 12 })); }
      for (let i = 0; i < 20; i++) { const lam = 0.6 + (i / 19) * 2.3, a = scalp(lam, 0.8 + rnd() * 0.3, 0.004), b = scalp(lam, 1.4, 0.02); L.push(lock([[a.x, a.y, a.z], [b.x, b.y, b.z], [0.1, -0.06, -0.08], [0.108, -0.14, -0.05]], 0.05, 0.034, { seg: 12 })); }
      hm(merge(L), g); const bpts = [V3(0.098, -0.1, -0.05), V3(0.118, -0.2, 0.0), V3(0.125, -0.32, 0.075), V3(0.112, -0.46, 0.125), V3(0.1, -0.6, 0.135)], bc = new THREE.CatmullRomCurve3(bpts), nb = 15;
      for (let i = 0; i < nb; i++) { const t = i / (nb - 1), p = bc.getPointAt(t), tg = bc.getTangentAt(t), lobe = sph(0.03 - t * 0.011, m.hair, g, p.x, p.y, p.z, 1.2, 1.45, 1.0, true); lobe.lookAt(p.x + tg.x, p.y + tg.y, p.z + tg.z); lobe.rotateZ((i % 2 ? 1 : -1) * 0.7); lobe.rotateX(Math.PI / 2); colorize(lobe.geometry, 0.72 + (i % 2) * 0.28); }
      const tl = bc.getPointAt(1); sph(0.014, std('#ff7aa6', { roughness: 0.8 }), g, tl.x, tl.y - 0.014, tl.z); const t2 = tube([[tl.x, tl.y - 0.012, tl.z], [tl.x + 0.003, tl.y - 0.05, tl.z + 0.005], [tl.x, tl.y - 0.085, tl.z + 0.005]], 0.014, 0.004); colorize(t2, 0.9); part(t2, m.hair, g);
      hm(merge(sideLams(3, 1.1, 1.5).map((l) => tendril(l, 0.12 + rnd() * 0.05))), g);
    }); break;
    case 'bob': addHair('bob', (g) => {
      cap(g, 0, 0.008); const L = [...fringe(16, 0.046)];
      const bobLock = (lam, len, sgn) => { const r1 = scalp(lam, 0.58 + rnd() * 0.2, 0.004), r2 = scalp(lam, 1.2, 0.022), r3 = scalp(lam, 1.74, 0.032), sx = Math.sin(lam), cz = Math.cos(lam); return lock([[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x * 1.06, r3.y - 0.02, r3.z], [sx * 0.112, -0.1, cz * 0.082 - 0.004], [sx * 0.1, -0.1 - len, cz * 0.082 - 0.004 + 0.012]], 0.06, 0.04); };
      for (let i = 0; i < 60; i++) { const lam = (i / 59) * TAU * 0.0 + (0.95 + (i / 59) * (TAU - 1.9)); L.push(bobLock(lam, 0.1 + rnd() * 0.04, 1)); }
      hm(merge(L), g);
    }); break;
    case 'topknot': addHair('topknot', (g) => {
      cap(g, 0, 0.007); const T = [0, SK.cy + 0.108, -0.01]; hm(merge([...sweepUp(T, 40, 2.8, 1.05), ...fringe(13), ...sideLams(3, 1.2, 1.55).map((l) => tendril(l, 0.1 + rnd() * 0.05)), ...backLams(5, 0.5).map((l) => back(l, 0.05, { w0: 0.03, w1: 0.018 }))]), g);
      bun(g, 0, SK.cy + 0.145, -0.012, 0.066, 9); tie(g, 0, SK.cy + 0.108, -0.012, '#ff7aa6', 0.045).rotation.x = Math.PI / 2;
    }); break;
    case 'pigtails': addHair('pigtails', (g) => {
      cap(g, 0, 0.007); const L = [...fringe(14)]; const Ts = [-1, 1].map((sx) => [sx * 0.104, SK.cy - 0.02, -0.02]);
      Ts.forEach((T) => { const sx = Math.sign(T[0]); for (let i = 0; i < 18; i++) { const lam = (sx > 0 ? 0 : TAU) + sx * (0.3 + (i / 17) * 2.5), a = scalp(lam, 0.9 + rnd() * 0.3, 0.004), b = scalp(lam, 1.25, 0.018); L.push(lock([[a.x, a.y, a.z], [b.x, b.y, b.z], [lerp(b.x, T[0], 0.8), lerp(b.y, T[1], 0.8), lerp(b.z, T[2], 0.8)], T], 0.05, 0.03, { seg: 12 })); } });
      hm(merge(L), g);
      Ts.forEach((T) => { const sx = Math.sign(T[0]), tl = []; for (let j = 0; j < 14; j++) { const ph = rnd() * 6.28, a = (j / 14) * TAU; tl.push(lock([[T[0], T[1], T[2]], [T[0] + sx * 0.02, T[1] - 0.05, T[2] + 0.012], [T[0] + sx * (0.024 + Math.cos(a) * 0.014) + wv(ph, 0, 0.012), T[1] - 0.2, T[2] + 0.05 + Math.sin(a) * 0.012], [T[0] + sx * (0.018 + Math.cos(a) * 0.016) + wv(ph, 1, 0.014), T[1] - 0.36, T[2] + 0.1 + Math.sin(a) * 0.01], [T[0] + sx * (0.01 + Math.cos(a) * 0.012) + wv(ph, 2, 0.02), T[1] - 0.46, T[2] + 0.12]], 0.05, 0.026, { ax: T[0] + sx * 0.02, az: T[2] + 0.05, k: 0.85 + rnd() * 0.35 })); } hm(merge(tl), g); tie(g, T[0], T[1] - 0.012, T[2], '#ff7aa6', 0.03).rotation.x = 1.4; });
    }); break;
    case 'halfup': addHair('halfup', (g) => {
      cap(g, 0, 0.008); hm(curtainGeo(0.38), g); const T = [0, SK.cy + 0.03, -0.108], L = [...fringe(15), ...sweepUp(T, 22, 1.5, 0.85)];
      L.push(...backLams(78, 1.25).map((l) => back(l, 0.38 + rnd() * 0.12, { wave: 0.026, curl: (rnd() - 0.5) * 0.03, p0: 0.9 + rnd() * 0.25, w0: 0.06 })), ...sideLams(22, 1.0, 1.62).map((l) => front(l, 0.36 + rnd() * 0.08, { wave: 0.02, p0: 0.95 + rnd() * 0.2 })));
      hm(merge(L), g); const bowM = std('#ff7aa6', { roughness: 0.55 }); [-1, 1].forEach((sx) => { const lp = sph(0.026, bowM, g, sx * 0.03, T[1] + 0.012, T[2] - 0.02, 1.5, 1, 0.55, true); lp.rotation.z = sx * 0.3; }); sph(0.013, bowM, g, 0, T[1] + 0.012, T[2] - 0.02);
    }); break;
    case 'curly': addHair('curly', (g) => {
      cap(g, 0, 0.012); const L = [];
      for (let i = 0; i < 74; i++) { const lam = rnd() * TAU, psi = 0.55 + rnd() * 0.75, r = scalp(lam, psi, 0.014), sx = Math.sin(lam), cz = Math.cos(lam), out = 0.018 + rnd() * 0.012; const dn = [r.x + sx * out * 1.6, r.z + cz * out * 1.6]; const pts = curlPts([r.x, r.y, r.z], dn, 2.3 + rnd() * 1.2, 0.017 + rnd() * 0.01, 0.17 + rnd() * 0.12 - (cz > 0.5 ? 0.05 : 0)); if (cz > 0.7) continue; L.push(tube(pts, 0.014, 0.007, 22, 5)); }
      const geo = merge(L.map((gg) => { const n = gg.attributes.position.count, c = new Float32Array(n * 3), kk = 0.75 + rnd() * 0.45; for (let i = 0; i < n; i++) { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = kk; } gg.setAttribute('color', new THREE.BufferAttribute(c, 3)); gg.deleteAttribute('uv'); return gg; })); hm(geo, g);
      hm(merge(fringe(12, 0.04)), g);
    }); break;
    case 'sidepony': addHair('sidepony', (g) => {
      cap(g, 0, 0.007); const T = [-0.082, SK.cy - 0.015, -0.058], L = [...fringe(15)];
      for (let i = 0; i < 40; i++) { const lam = (i / 39) * TAU * 0.95 + 0.3, a = scalp(lam, 0.95 + rnd() * 0.3, 0.004), b = scalp(lam, 1.2, 0.016); L.push(lock([[a.x, a.y, a.z], [b.x, b.y, b.z], [lerp(b.x, T[0], 0.75), lerp(b.y, T[1], 0.75), lerp(b.z, T[2], 0.75)], T], 0.05, 0.03, { seg: 12 })); }
      hm(merge(L), g); const tl = []; for (let j = 0; j < 32; j++) { const ph = rnd() * 6.28, a = (j / 32) * TAU, r = 0.016; tl.push(lock([[T[0], T[1], T[2]], [T[0] - 0.03 + Math.cos(a) * r, T[1] - 0.04, T[2] + 0.01], [T[0] - 0.05 + Math.cos(a) * r + wv(ph, 0, 0.016), T[1] - 0.17, T[2] + 0.07 + Math.sin(a) * r], [T[0] - 0.04 + Math.cos(a) * r + wv(ph, 1, 0.022), T[1] - 0.33, T[2] + 0.16 + Math.sin(a) * 0.01], [T[0] - 0.02 + Math.cos(a) * r + wv(ph, 2, 0.028), T[1] - 0.47, T[2] + 0.19]], 0.052, 0.028, { ax: T[0] - 0.04, az: T[2] + 0.1, k: 0.85 + rnd() * 0.35 })); } hm(merge(tl), g); tie(g, T[0], T[1] - 0.006, T[2], '#ff7aa6', 0.03).rotation.set(0.9, 0, 0.5);
    }); break;

    // ------------------------------------------------------------------ HIM
    case 'short': addHair('short', (g) => {
      cap(g, -0.06, 0.013); hm(merge([...topLocks(40, 0.02), ...fringeM(9)]), g);
    }); break;
    case 'quiff': addHair('quiff', (g) => {
      cap(g, -0.06, 0.013); const L = [...topLocks(26, 0.02)];
      for (let i = 0; i < 14; i++) { const u = i / 13, lam = (u - 0.5) * 2 * 0.75, a1 = S(lam * 0.9, 0.9, 0.006), a2 = S(lam * 0.7, 0.62, 0.024), a3 = S(lam * 0.45, 0.38, 0.036), a4 = S(lam * 0.3, 0.16, 0.036); L.push(lock([a1, a2, [a3[0], a3[1] + 0.012, a3[2] + 0.012], [a4[0], a4[1] + 0.006, a4[2] + 0.022]], 0.052, 0.03, { seg: 12 })); }
      hm(merge(L), g);
    }); break;
    case 'slick': addHair('slick', (g) => {
      cap(g, -0.02, 0.014); const L = [];
      for (let i = 0; i < 36; i++) { const u = i / 35, lam0 = (u - 0.5) * 2 * 1.25, lb = Math.PI + lam0 * 0.45; L.push(lock([S(lam0 * 0.95, 0.9, 0.006), S(lam0 * 0.55, 0.5, 0.022), S(lam0 * 0.12, 0.1, 0.026), S(lb, 0.55, 0.024), S(lb, 1.05, 0.022), S(lb, 1.42, 0.02)], 0.05, 0.03, { seg: 18, k: 0.78 + rnd() * 0.2 })); }
      hm(merge(L), g);
    }); break;
    case 'wavy': addHair('wavy', (g) => {
      cap(g, -0.02, 0.016); const L = [...topLocks(24, 0.024), ...fringeM(9)];
      for (let i = 0; i < 46; i++) { const lam = 0.85 + (i / 45) * (TAU - 1.7), r1 = scalp(lam, 0.6 + rnd() * 0.2, 0.006), r2 = scalp(lam, 1.2, 0.026), r3 = scalp(lam, 1.65, 0.036), sx = Math.sin(lam), cz = Math.cos(lam), ph = rnd() * 6; L.push(lock([[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x * 1.06, r3.y, r3.z * 1.04], [sx * 0.114 + wv(ph, 0, 0.012), -0.045, cz * 0.095], [sx * 0.112 + wv(ph, 1, 0.016), -0.085 - rnd() * 0.03, cz * 0.095 - 0.004]], 0.056, 0.032)); }
      hm(merge(L), g);
    }); break;
    case 'mbun': addHair('mbun', (g) => {
      cap(g, -0.15, 0.01); const T = [0, SK.cy + 0.07, -0.098], L = [...sweepUp(T, 32, 2.6, 0.95)]; L.push(...fringe(8, 0.034)); hm(merge(L), g); bun(g, 0, T[1] + 0.012, T[2] - 0.03, 0.05, 6); tie(g, T[0], T[1] - 0.004, T[2] - 0.012, '#2b2b35', 0.032).rotation.x = 1.1;
    }); break;
    case 'buzz': addHair('buzz', (g) => { const c = hm(capGeo(-0.03, 0.006), g); colorize(c.geometry, 0.5); }); break;
    case 'mcurly': addHair('mcurly', (g) => {
      cap(g, -0.12, 0.014); const L = [];
      for (let i = 0; i < 60; i++) { const lam = rnd() * TAU, psi = 0.3 + rnd() * 0.85, r = scalp(lam, psi, 0.014), sx = Math.sin(lam), cz = Math.cos(lam); if (cz > 0.15 && psi > 0.62) continue; const dn = [r.x + sx * 0.03, r.z + cz * 0.03]; L.push(tube(curlPts([r.x, r.y, r.z], dn, 1.6 + rnd(), 0.015 + rnd() * 0.008, 0.045 + rnd() * 0.05), 0.014, 0.008, 18, 5)); }
      hm(merge(L.map((gg) => { const n = gg.attributes.position.count, c = new Float32Array(n * 3), kk = 0.75 + rnd() * 0.4; for (let i = 0; i < n; i++) { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = kk; } gg.setAttribute('color', new THREE.BufferAttribute(c, 3)); gg.deleteAttribute('uv'); return gg; })), g);
    }); break;
    case 'mlong': addHair('mlong', (g) => {
      cap(g, -0.04, 0.012); const L = [...topLocks(18, 0.022)]; for (let i = 0; i < 70; i++) { const lam = 0.9 + (i / 69) * (TAU - 1.8); const r1 = scalp(lam, 0.55 + rnd() * 0.2, 0.004), r2 = scalp(lam, 1.2, 0.024), r3 = scalp(lam, 1.74, 0.038), sx = Math.sin(lam), cz = Math.cos(lam); L.push(lock([[r1.x, r1.y, r1.z], [r2.x, r2.y, r2.z], [r3.x * 1.08, r3.y - 0.02, r3.z * 1.05], [sx * 0.118, -0.09, cz * 0.09], [sx * 0.116, -0.22, cz * 0.09 - 0.008], [sx * 0.11, -0.34 - rnd() * 0.05, cz * 0.09 - 0.014]], 0.058, 0.032)); }
      for (let i = 0; i < 12; i++) { const sg = i % 2 ? 1 : -1, u = (i >> 1) / 5, lam = sg * (0.12 + u * 0.7); L.push(lock([S(lam * 0.3, 0.7, 0.016), S(lam * 0.7, 0.92, 0.024), [sg * 0.106, -0.01, 0.055], [sg * 0.112, -0.12, 0.07], [sg * 0.108, -0.24 - rnd() * 0.04, 0.062]], 0.044, 0.024, { seg: 14 })); }
      hm(merge(L), g);
    }); break;
    default: return false;
  }
  return true;
}
