// Nia's accessories: jewellery, hair bands, bag, shoe choice. Attached to the female person rig.
import { THREE, clamp } from './util.js';

export const METALS = [['Gold', '#f1c75b'], ['Rose gold', '#e8a08a'], ['Silver', '#e9edf3']];
export const GEMS = [['Pearl', '#fff6ee'], ['Diamond', '#f2fbff'], ['Ruby', '#d6204a'], ['Emerald', '#17a864'], ['Sapphire', '#2b5fd6'], ['Pink', '#ff7fb6']];
export const BAND_COLS = ['#ff8fb8', '#ffffff', '#1e1e24', '#c1102f', '#b9a2f0', '#ffd45e', '#7fd0c3'];
export const SHOE_COLS = ['#ffffff', '#ff9ec5', '#1e1e24', '#c1102f', '#d9a77b', '#b9a2f0', '#ffd45e', '#8fd3ff'];
export const BAG_COLS = ['#ff9ec5', '#c1102f', '#1e1e24', '#f5e6d3', '#b9a2f0', '#ffd45e'];

export const ACC_LISTS = {
  neck: [['none', 'None'], ['choker', 'Choker'], ['chain', 'Gold chain'], ['pendant', 'Pendant'], ['pearls', 'Pearl strand'], ['layered', 'Layered']],
  ears: [['studs', 'Studs'], ['hoops', 'Hoops'], ['drops', 'Drops'], ['jhumka', 'Jhumkas'], ['none', 'None']],
  wrist: [['none', 'None'], ['bangles', 'Bangles'], ['pearls', 'Pearl bracelet'], ['charm', 'Charm bracelet'], ['watch', 'Watch'], ['scrunchie', 'Scrunchie']],
  ring: [['none', 'None'], ['solitaire', 'Solitaire'], ['stack', 'Stack'], ['flower', 'Flower']],
  anklet: [['none', 'None'], ['chain', 'Chain'], ['beads', 'Beads'], ['payal', 'Payal']],
  hair: [['none', 'None'], ['headband', 'Headband'], ['bow', 'Big bow'], ['flowers', 'Flower crown'], ['tiara', 'Tiara'], ['clips', 'Butterfly clips']],
  shoe: [['auto', 'With outfit'], ['sneaker', 'Sneakers'], ['platform', 'Platforms'], ['flats', 'Ballet flats'], ['heels', 'Heels'], ['boots', 'Boots'], ['sandal', 'Sandals']],
  purse: [['auto', 'With dresses'], ['always', 'Always'], ['never', 'Never']],
};
export const ACC_DEFAULT = { metal: 0, gem: 0, neck: 'none', ears: 'studs', wrist: 'none', ring: 'none', anklet: 'none', hair: 'none', hairCol: 0, shoe: 'auto', shoeCol: -1, purse: 'auto', purseCol: 0 };

const _n = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

export function attachAcc(P, c) {
  const { std, sph, grp, tube, AL, AR, L, R, head, torso, TR, DEPTH, HW, scalp, SK, box } = c;
  const S = { ...ACC_DEFAULT };
  const metal = new THREE.MeshStandardMaterial({ color: METALS[0][1], metalness: 0.9, roughness: 0.2, envMapIntensity: 1.2 });
  const gem = new THREE.MeshPhysicalMaterial({ color: GEMS[0][1], roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, emissive: GEMS[0][1], emissiveIntensity: 0.12 });
  const pearl = new THREE.MeshPhysicalMaterial({ color: '#fff4ee', roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color('#ffd9e6') });
  const band = new THREE.MeshPhysicalMaterial({ color: BAND_COLS[0], roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
  const leaf = std('#5cae6b', { roughness: 0.7 });
  const petalMats = ['#ffffff', '#ffc0d9', '#e4d4ff', '#fff2a8'].map(cc => std(cc, { roughness: 0.75 }));
  const bagMat = new THREE.MeshPhysicalMaterial({ color: BAG_COLS[0], roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const strapMat = std('#e9d9c4', { roughness: 0.6 });
  const dark = std('#14141a', { roughness: 0.25 });

  const mk = (parent) => { const g = new THREE.Group(); parent.add(g); return g; };
  const G_ = { neck: mk(torso), earL: mk(head), earR: mk(head), wrL: mk(AL.wr), wrR: mk(AR.wr), anL: mk(L.ank), anR: mk(R.ank), hair: mk(head), purse: mk(torso) };
  const clear = (g) => { for (let i = g.children.length - 1; i >= 0; i--) { const ch = g.children[i]; g.remove(ch); ch.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } };
  const T = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; parent.add(m); return m; };
  const tor = (Rr, r, mat, parent, x, y, z, rx = 0, ry = 0, rz = 0, seg = 22, rad = 6) => { const m = T(new THREE.TorusGeometry(Rr, r, rad, seg), mat, parent, x, y, z); m.rotation.set(rx, ry, rz); return m; };
  const ball = (r, mat, parent, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = T(new THREE.SphereGeometry(r, 12, 9), mat, parent, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const diamond = (r, parent, x, y, z, sy = 1.25, sz = 0.7) => { const m = T(new THREE.OctahedronGeometry(r, 0), gem, parent, x, y, z); m.scale.set(0.95, sy, sz); return m; };

  // height of the torso skin above which a point at plan radius rho (x, z/DEPTH) clears the shoulder slope
  const _ys = [], _rs = []; for (let y = 0.586; y > 0.3; y -= 0.004) { _ys.push(y); _rs.push(TR.r(y)); }
  const yOf = (rho) => { if (rho > _rs[_rs.length - 1]) return -9; for (let i = 1; i < _rs.length; i++) if (_rs[i] >= rho) { const t = (rho - _rs[i - 1]) / ((_rs[i] - _rs[i - 1]) || 1); return _ys[i - 1] + (_ys[i] - _ys[i - 1]) * t; } return _ys[_ys.length - 1]; };
  const lift = (p) => { const rho = Math.hypot(p[0], (p[2] - 0.0) / DEPTH); p[1] = Math.max(p[1], yOf(rho) + 0.009); return p; };

  // ------------------------------------------------------------ necklace
  const buildNeck = () => {
    const g = G_.neck; clear(g); const k = S.neck; if (k === 'none') return;
    const strap = P.outfitObj && P.outfitObj.neck === 'strap'; const y1 = strap ? 0.452 : 0.556;
    const Rr = (y) => Math.max(0.02, TR.r(clamp(y, -0.1, 0.585)));
    const zr = (y, x) => { const r = Rr(y), xx = clamp(x, -r * 0.97, r * 0.97); return DEPTH * Math.sqrt(r * r - xx * xx) * (y <= y1 ? 1.055 : 1) + (y <= y1 ? 0.007 : 0) + 0.008; };
    if (k === 'choker') {
      tor(0.0415, 0.0034, metal, g, 0, 0.642, 0.006, Math.PI / 2, 0, 0, 30, 6);
      tor(0.0415, 0.0022, pearl, g, 0, 0.628, 0.006, Math.PI / 2, 0, 0, 30, 5);
      ball(0.0058, gem, g, 0, 0.628, 0.0485); return;
    }
    const mkLoop = (drop, xm = 0.062, topY = 0.598, n = 44) => {
      const pts = []; for (let i = 0; i < n; i++) { const ph = i / n * Math.PI * 2, cs = Math.cos(ph); const f = Math.max(0, cs); const y = topY - (topY - drop) * Math.pow(f, 1.5);
        const x = Math.sin(ph) * xm; const w = clamp(cs / 0.4, 0, 1), sw = w * w * (3 - 2 * w); pts.push(lift([x, y, 0.006 + (cs > 0 ? sw * (zr(y, x) - 0.006) : cs * 0.05)])); }
      return pts;
    };
    const chainTo = (pts, r = 0.0022, mat = metal) => T(tube(pts, r, r, pts.length * 3, 5, true), mat, g);
    const pearlsOn = (pts, rr = 0.0046) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), true); const n = 34; for (let i = 0; i < n; i++) { const p = cv.getPointAt(i / n); ball(rr, pearl, g, p.x, p.y, p.z); } };
    const pend = (y, s = 1) => { const z = zr(y, 0) + 0.006; tor(0.0065 * s, 0.0015, metal, g, 0, y + 0.004 * s, z - 0.002, 0, 0, 0, 16, 5); diamond(0.0082 * s, g, 0, y - 0.006 * s, z + 0.001); };
    if (k === 'chain') chainTo(mkLoop(0.5), 0.0028);
    else if (k === 'pendant') { chainTo(mkLoop(0.485)); pend(0.485 - 0.003, 1.15); }
    else if (k === 'pearls') pearlsOn(mkLoop(0.505));
    else if (k === 'layered') { chainTo(mkLoop(0.54, 0.058), 0.002); chainTo(mkLoop(0.455), 0.0022); pend(0.455 - 0.003, 1.0); ball(0.0038, pearl, g, 0, 0.535, zr(0.535, 0) + 0.003); }
  };

  // ------------------------------------------------------------ earrings
  const buildEars = () => {
    [[G_.earL, 1], [G_.earR, -1]].forEach(([g, sx]) => {
      clear(g); const k = S.ears; if (k === 'none') return; const x0 = sx * (HW + 0.005), y0 = -0.026, z0 = -0.0035;
      ball(0.0042, metal, g, x0, y0, z0);
      if (k === 'studs') ball(0.0046, S.gem === 0 ? pearl : gem, g, x0 + sx * 0.0022, y0, z0);
      else if (k === 'hoops') { tor(0.0175, 0.0017, metal, g, x0 + sx * 0.002, y0 - 0.0165, z0, 0, Math.PI / 2, 0, 28, 6); }
      else if (k === 'drops') { T(tube([[x0, y0, z0], [x0 + sx * 0.003, y0 - 0.011, z0], [x0 + sx * 0.003, y0 - 0.019, z0]], 0.0009, 0.0009, 6, 4), metal, g); diamond(0.0066, g, x0 + sx * 0.003, y0 - 0.0275, z0, 1.5, 0.9); }
      else if (k === 'jhumka') {
        ball(0.0042, S.gem === 0 ? pearl : gem, g, x0 + sx * 0.0025, y0, z0);
        const cx = x0 + sx * 0.004, cy = y0 - 0.0105;
        const dome = T(new THREE.SphereGeometry(0.0125, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2), metal, g, cx, cy - 0.004, z0); dome.material = metal.clone(); dome.material.side = THREE.DoubleSide; dome.material.color = metal.color; dome.userData.follow = 1;
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ball(0.0021, pearl, g, cx + Math.cos(a) * 0.0123, cy - 0.0045, z0 + Math.sin(a) * 0.0123); }
        ball(0.0025, gem, g, cx, cy - 0.0136, z0);
      }
    });
  };

  // ------------------------------------------------------------ wrists + rings + anklets
  const buildWrists = () => {
    [[G_.wrL, 1], [G_.wrR, -1]].forEach(([g, sx]) => {
      clear(g); const k = S.wrist; if (k === 'none') return; const Rw = 0.0245;
      if (k === 'bangles' || (k === 'watch' && sx < 0)) { [0.0005, -0.0035, -0.0075].forEach((y, i) => tor(Rw + 0.0003 * i, 0.0017, metal, g, 0, y, 0, Math.PI / 2, 0, 0, 24, 5)); if (k === 'bangles') tor(Rw, 0.0021, band, g, 0, 0.0045, 0, Math.PI / 2, 0, 0, 24, 5); }
      else if (k === 'pearls') { for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2; ball(0.0034, pearl, g, Math.cos(a) * Rw, -0.002, Math.sin(a) * Rw); } }
      else if (k === 'charm') { tor(Rw, 0.0011, metal, g, 0, -0.002, 0, Math.PI / 2, 0, 0, 24, 4); [0, 1, 2].forEach(i => { const a = Math.PI * 0.5 + i * 0.5 - 0.5; ball(0.0042, i === 1 ? gem : metal, g, Math.cos(a) * (Rw + 0.002) * 1, -0.009, Math.sin(a) * (Rw + 0.002)); }); }
      else if (k === 'scrunchie') { if (sx > 0) tor(Rw + 0.0035, 0.0072, band, g, 0, -0.001, 0, Math.PI / 2, 0, 0, 20, 8); }
      else if (k === 'watch' && sx > 0) {
        tor(Rw + 0.0006, 0.0028, std('#e9d9c4', { roughness: 0.5 }), g, 0, -0.002, 0, Math.PI / 2, 0, 0, 24, 5);
        const face = T(new THREE.CylinderGeometry(0.0125, 0.0125, 0.0055, 20), metal, g, 0.0255, -0.002, 0); face.rotation.z = Math.PI / 2;
        const dial = T(new THREE.CylinderGeometry(0.0105, 0.0105, 0.0012, 20), dark, g, 0.0286, -0.002, 0); dial.rotation.z = Math.PI / 2;
        T(new THREE.BoxGeometry(0.0008, 0.0008, 0.0085), gem, g, 0.0294, -0.002, 0).rotation.x = 0.8;
      }
    });
  };
  const buildRings = () => {
    [AL, AR].forEach((A, ai) => {
      const sd = A.hand.side; A.hand.fingers.forEach(f => { for (let i = f.f1.children.length - 1; i >= 0; i--) { const ch = f.f1.children[i]; if (ch.userData.acc) { f.f1.remove(ch); ch.traverse(o => o.geometry && o.geometry.dispose()); } } for (let i = f.f2.children.length - 1; i >= 0; i--) { const ch = f.f2.children[i]; if (ch.userData.acc) { f.f2.remove(ch); ch.traverse(o => o.geometry && o.geometry.dispose()); } } });
      const k = S.ring; if (k === 'none') return; const r = 0.0082;
      const on = (f, make) => { const g = new THREE.Group(); g.userData.acc = 1; f.add(g); make(g); };
      const ringFinger = A.hand.fingers[2], index = A.hand.fingers[0], mid = A.hand.fingers[1];
      if (k === 'solitaire') { if (ai === 0) on(ringFinger.f1, g => { tor(r + 0.0012, 0.0016, metal, g, 0, -0.017, 0, Math.PI / 2, 0, 0, 14, 5); diamond(0.0052, g, sd * (r + 0.0045), -0.017, 0, 1.0, 1.0); }); else on(index.f1, g => { tor(r + 0.0012, 0.0014, metal, g, 0, -0.017, 0, Math.PI / 2, 0, 0, 14, 5); }); }
      else if (k === 'stack') { [ringFinger, index].forEach((f, fi) => { if (ai === 1 && fi === 1) return; on(f.f1, g => { [-0.012, -0.018, -0.024].forEach((y, i) => tor(r + 0.0011, 0.0011, i === 1 ? metal : (S.metal === 2 ? metal : metal), g, 0, y, 0, Math.PI / 2, 0, 0, 14, 4)); ball(0.0032, gem, g, sd * (r + 0.003), -0.018, 0); }); }); on(mid.f1, g => tor(r + 0.0011, 0.0011, metal, g, 0, -0.016, 0, Math.PI / 2, 0, 0, 14, 4)); }
      else if (k === 'flower') { on(ringFinger.f1, g => { tor(r + 0.0012, 0.0016, metal, g, 0, -0.017, 0, Math.PI / 2, 0, 0, 14, 5); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ball(0.0033, gem, g, sd * (r + 0.0042), -0.017 + Math.cos(a) * 0.0045, Math.sin(a) * 0.0045); } ball(0.0028, pearl, g, sd * (r + 0.0052), -0.017, 0); }); if (ai === 1) on(index.f1, g => tor(r + 0.0012, 0.0014, metal, g, 0, -0.017, 0, Math.PI / 2, 0, 0, 14, 5)); }
    });
  };
  const buildAnklets = () => {
    [[G_.anL, 1], [G_.anR, -1]].forEach(([g, sx]) => {
      clear(g); const k = S.anklet; if (k === 'none') return; const Ra = 0.0305, y0 = 0.018;
      if (k === 'chain') { tor(Ra, 0.0012, metal, g, 0, y0, 0, Math.PI / 2, 0, 0, 26, 4); ball(0.0044, gem, g, sx * 0.0, y0 - 0.006, Ra + 0.002); ball(0.0033, metal, g, 0.012, y0 - 0.005, Ra - 0.002); ball(0.0033, metal, g, -0.012, y0 - 0.005, Ra - 0.002); }
      else if (k === 'beads') { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ball(0.0034, i % 4 === 0 ? gem : pearl, g, Math.cos(a) * Ra, y0, Math.sin(a) * Ra); } }
      else if (k === 'payal') { tor(Ra, 0.0013, metal, g, 0, y0 + 0.003, 0, Math.PI / 2, 0, 0, 26, 4); tor(Ra, 0.0013, metal, g, 0, y0 - 0.002, 0, Math.PI / 2, 0, 0, 26, 4); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const bx = Math.cos(a) * (Ra + 0.001), bz = Math.sin(a) * (Ra + 0.001); T(new THREE.CylinderGeometry(0.0004, 0.0004, 0.006, 4), metal, g, bx, y0 - 0.006, bz); ball(0.0038, metal, g, bx, y0 - 0.011, bz); } }
    });
  };

  // ------------------------------------------------------------ hair accessories
  const place = (g, lam, psi, off, roll = 0) => {
    const p = scalp(lam, psi, off); _n.set(p.x / (SK.a * SK.a), (p.y - SK.cy) / (SK.b * SK.b), (p.z - SK.cz) / (SK.c * SK.c)).normalize();
    g.position.copy(p); g.quaternion.setFromUnitVectors(_z, _n); if (roll) g.rotateZ(roll); return g;
  };
  const buildHair = () => {
    const g = G_.hair; clear(g); const k = S.hair; if (k === 'none') return; const OFF = 0.03;
    if (k === 'headband') {
      const pts = []; for (let i = -10; i <= 10; i++) { const u = i / 10, a = Math.abs(u); const psi = 0.22 + 1.2 * Math.pow(a, 1.15), lam = Math.sign(u) * 1.25 * Math.pow(a, 0.85); const p = scalp(lam, psi, 0.009); pts.push([p.x, p.y, p.z + 0.01 * (1 - a)]); }
      T(tube(pts, 0.0072, 0.0072, 40, 8), band, g);
    } else if (k === 'bow') {
      const b = new THREE.Group(); g.add(b); place(b, 0.55, 0.78, OFF + 0.004, -0.5);
      [-1, 1].forEach(s => { const w = ball(0.034, band, b, s * 0.033, 0, 0.004, 1.3, 0.85, 0.45); w.rotation.z = s * 0.28; ball(0.015, band, b, s * 0.052, 0, 0.012, 1.0, 0.5, 0.5).rotation.z = s * 0.3; });
      ball(0.0155, band, b, 0, 0, 0.012, 1, 1, 0.75);
      [-1, 1].forEach(s => { const tl = T(tube([[s * 0.006, -0.008, 0.006], [s * 0.016, -0.03, 0.004], [s * 0.026, -0.05, 0.001]], 0.007, 0.0045, 8, 5), band, b); });
    } else if (k === 'flowers') {
      const n = 13; for (let i = 0; i < n; i++) { const lam = i / n * Math.PI * 2 + 0.2; const f = new THREE.Group(); g.add(f); place(f, lam, 1.1, OFF + 0.002, i * 1.1);
        for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2; ball(0.0098, petalMats[(i + (i % 3 === 0 ? 1 : 0)) % petalMats.length], f, Math.cos(a) * 0.0105, Math.sin(a) * 0.0105, 0, 1, 1, 0.5); }
        ball(0.0066, std('#ffb62e', { roughness: 0.6 }), f, 0, 0, 0.003);
        const lf = new THREE.Group(); g.add(lf); place(lf, lam + Math.PI / n, 1.12, OFF - 0.003, 0.7); ball(0.012, leaf, lf, 0, 0, 0, 1.6, 0.6, 0.3); }
    } else if (k === 'tiara') {
      const pts = []; for (let i = -8; i <= 8; i++) { const u = i / 8; const p = scalp(u * 0.95, 0.82 + 0.1 * Math.abs(u), OFF - 0.004); pts.push([p.x, p.y, p.z]); }
      T(tube(pts, 0.0034, 0.0034, 30, 5), metal, g);
      [-4, -3, -2, -1, 0, 1, 2, 3, 4].forEach(i => { const u = i / 4, hgt = 0.036 - 0.0075 * Math.abs(i); const s = new THREE.Group(); g.add(s); place(s, u * 0.88, 0.83 + 0.09 * Math.abs(u), OFF - 0.004);
        const cone = T(new THREE.ConeGeometry(0.0055, hgt, 6), metal, s, 0, 0, hgt / 2); cone.rotation.x = Math.PI / 2; diamond(0.0055 + (i === 0 ? 0.0035 : 0), s, 0, 0, hgt + 0.002, 1.0, 1.0).rotation.x = Math.PI / 2; });
    } else if (k === 'clips') {
      [-1, 1].forEach(s => { const b = new THREE.Group(); g.add(b); place(b, s * 1.05, 0.98, OFF + 0.004, s * 0.6);
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([wx, wy]) => { const w = ball(0.0125, band, b, wx * 0.0125, wy * 0.0085, 0, 1, 0.8, 0.4); w.rotation.z = wx * wy * 0.5; });
        ball(0.0032, metal, b, 0, 0, 0.002, 0.7, 2.2, 0.8); ball(0.0024, gem, b, -0.0125, 0.0085, 0.005); ball(0.0024, gem, b, 0.0125, 0.0085, 0.005); });
    }
  };

  // ------------------------------------------------------------ purse (crossbody mini bag)
  const buildPurse = () => {
    const g = G_.purse; clear(g); const o = P.outfitObj; if (!o) return;
    const dress = !!(o.skirt || o.hem === 'dress') && !/pyjamas/i.test(o.name || '');
    const show = S.purse === 'always' || (S.purse === 'auto' && dress); if (!show) return;
    const strap = o.neck === 'strap'; const y1 = strap ? 0.452 : 0.556;
    const Rr = (y) => Math.max(0.02, TR.r(clamp(y, -0.1, 0.585)));
    const zs = (y, x, back) => { const r = Rr(y), xx = clamp(x, -r * 0.97, r * 0.97); const z = DEPTH * Math.sqrt(r * r - xx * xx) * (y <= y1 ? 1.055 : 1) + (y <= y1 ? 0.006 : 0) + 0.008; return back ? -z : z; };
    const pts = [[0.1, 0.55, 0.002], [0.062, 0.46, zs(0.46, 0.062)], [-0.005, 0.32, zs(0.32, -0.005)], [-0.08, 0.19, zs(0.19, -0.08)], [-0.15, 0.085, zs(0.085, -0.15)], [-0.2, 0.03, 0.09],
      [-0.2, 0.05, -0.06], [-0.15, 0.15, zs(0.15, -0.15, true)], [-0.06, 0.32, zs(0.32, -0.06, true)], [0.06, 0.5, zs(0.5, 0.06, true) * 0.9]];
    pts.forEach(lift);
    T(tube(pts, 0.0036, 0.0036, 60, 5, true), strapMat, g);
    // bag body at right hip
    const b = new THREE.Group(); g.add(b); b.position.set(-0.2, 0.0, 0.085); b.rotation.set(0, -Math.PI / 2 + 0.75, 0); b.scale.setScalar(1.2);
    const body = T(box(0.105, 0.078, 0.04, 0.014), bagMat, b); body.castShadow = true;
    const flap = T(box(0.108, 0.044, 0.043, 0.012), bagMat, b, 0, 0.02, 0.0016); flap.castShadow = true;
    T(new THREE.SphereGeometry(0.0072, 12, 8), metal, b, 0, 0.0, 0.0225);
    tor(0.0075, 0.0011, metal, b, -0.058, 0.04, 0.0, 0, Math.PI / 2, 0, 12, 4); tor(0.0075, 0.0011, metal, b, 0.058, 0.04, 0.0, 0, Math.PI / 2, 0, 12, 4);
  };

  // ------------------------------------------------------------ API
  const apply = (k) => {
    const all = !k;
    if (all || k === 'neck') buildNeck(); if (all || k === 'ears') buildEars(); if (all || k === 'wrist') buildWrists();
    if (all || k === 'ring') buildRings(); if (all || k === 'anklet') buildAnklets(); if (all || k === 'hair') buildHair(); if (all || k === 'purse') buildPurse();
  };
  const colours = () => {
    metal.color.set(METALS[S.metal % METALS.length][1]); const gc = GEMS[S.gem % GEMS.length][1]; gem.color.set(gc); gem.emissive.set(gc);
    band.color.set(BAND_COLS[S.hairCol % BAND_COLS.length]); bagMat.color.set(BAG_COLS[S.purseCol % BAG_COLS.length]);
  };
  P.acc = {
    S, lists: ACC_LISTS,
    get() { return { ...S }; },
    set(patch, quiet) {
      if (!patch) return; const prev = { ...S };
      for (const k in patch) if (k in S) S[k] = patch[k];
      colours();
      const shoeChanged = S.shoe !== prev.shoe || S.shoeCol !== prev.shoeCol;
      P.shoeStyle = S.shoe; P.shoeColor = S.shoeCol >= 0 ? SHOE_COLS[S.shoeCol % SHOE_COLS.length] : '';
      if (shoeChanged && P.outfitObj) P.wear(P.outfitObj); // rebuilds shoes (and calls onWear)
      ['neck', 'ears', 'wrist', 'ring', 'anklet', 'hair', 'purse'].forEach(k => { if (S[k] !== prev[k]) apply(k); });
      if (S.gem !== prev.gem && (S.ears === 'jhumka' || S.ears === 'studs')) apply('ears');
    },
    refresh() { apply(); },
  };
  P.onWear = () => { buildNeck(); buildPurse(); };
  colours(); apply();
  return P.acc;
}
