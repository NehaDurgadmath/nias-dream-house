import { THREE, G, M, MT, B, RB, CY, SP, PLN, GRP, mk, TX, rep, glass, lampMat, colBox, colRect, addLamp, addRoof, glowPoints } from './util.js';
import { wall } from './walls.js';
import { buildFurniture } from './furn.js';

export const ROOMS = [
  { id: 'bed', x0: 9, x1: 21, z0: 18, z1: 28, wall: '#fbd9e4' },
  { id: 'dress', x0: 9, x1: 14.5, z0: 8, z1: 18, wall: '#e6dcf8' },
  { id: 'bath', x0: 14.5, x1: 21, z0: 8, z1: 18, wall: '#d4f0ee' },
  { id: 'kitchen', x0: 21, x1: 31, z0: 8, z1: 18, wall: '#fff0c8' },
  { id: 'hall', x0: 21, x1: 31, z0: 18, z1: 28, wall: '#fdf3ec' },
  { id: 'gaming', x0: 31, x1: 40, z0: 8, z1: 22, wall: '#5b48a3' },
  { id: 'study', x0: 31, x1: 40, z0: 22, z1: 28, wall: '#dcebd2' },
];
export const EXT = '#ffd3df';
export function roomAt(x, z) { for (const r of ROOMS) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r; return null; }
const wallCol = (x, z) => { const r = roomAt(x, z); return r ? r.wall : EXT; };
export const FLOOR_Y = 0.1;

export function buildHouse() {
  const S = G.scene;
  // slab + floors
  B(31.8, 0.1, 20.8, M('#efe1d6'), 24.5, 0.05, 18, S, true);
  const wood = TX.wood('#e4c29b', '#d6ae84', 2), wood2 = TX.wood('#efd3b0', '#e3c19b', 7), darkF = TX.carpet('#3d3270');
  const floorOf = (r) => {
    const w = r.x1 - r.x0, d = r.z1 - r.z0;
    switch (r.id) {
      case 'bath': return MT(rep(TX.tiles('#f2fbfb', '#bfdde0', 4), w / 2, d / 2));
      case 'kitchen': return MT(rep(TX.checker('#fff8ec', '#ffd3df', 8), w / 2, d / 2));
      case 'hall': return MT(rep(wood2, w / 3, d / 3));
      case 'gaming': return MT(rep(darkF, w / 1.5, d / 1.5));
      default: return MT(rep(wood, w / 3, d / 3));
    }
  };
  ROOMS.forEach(r => PLN(r.x1 - r.x0, r.z1 - r.z0, floorOf(r), (r.x0 + r.x1) / 2, 0.101, (r.z0 + r.z1) / 2, S));

  // ---------- walls ----------
  const o = { H: 3, t: 0.2, col: wallCol, edge: '#fffaf6', trim: '#ffffff' };
  // outer
  wall('x', 8, 8.9, 40.1, [{ a: 10.8, b: 12.8, k: 'win' }, { a: 15.6, b: 20, k: 'win' }, { a: 25, b: 29, k: 'win' }, { a: 33, b: 37, k: 'win' }], o);
  wall('x', 28, 8.9, 40.1, [
    { a: 10, b: 12.8, k: 'slide' }, { a: 13.6, b: 20.2, k: 'bigwin' }, { a: 22, b: 23.8, k: 'win' }, { a: 25, b: 27, k: 'door', top: 2.55 },
    { a: 28.2, b: 30, k: 'win' }, { a: 33.4, b: 37.2, k: 'win' }], o);
  wall('z', 9, 7.9, 28.1, [{ a: 22, b: 26.6, k: 'win' }], o);
  wall('z', 40, 7.9, 28.1, [{ a: 10, b: 15, k: 'win' }, { a: 23, b: 26.5, k: 'win' }], o);
  // inner
  wall('z', 21, 8.1, 27.9, [{ a: 23.6, b: 25.4, k: 'door' }], o);
  wall('x', 18, 9.1, 30.9, [{ a: 10.5, b: 11.8, k: 'door' }, { a: 18.1, b: 19.5, k: 'door' }, { a: 27.9, b: 30.7, k: 'arch' }], o);
  wall('z', 14.5, 8.1, 17.9, [{ a: 12, b: 13.2, k: 'door' }], o);
  wall('z', 31, 8.1, 27.9, [{ a: 19, b: 20.4, k: 'door' }, { a: 24, b: 25.4, k: 'door' }], o);
  wall('x', 22, 31.1, 39.9, [], o);

  // skirting boards (white) along the base of interior walls
  // (kept light: a thin strip inside each room)
  ROOMS.forEach(r => {
    const m = M('#ffffff'), y = 0.2;
    B(r.x1 - r.x0 - 0.3, 0.2, 0.03, m, (r.x0 + r.x1) / 2, y, r.z0 + 0.115, S);
    B(r.x1 - r.x0 - 0.3, 0.2, 0.03, m, (r.x0 + r.x1) / 2, y, r.z1 - 0.115, S);
  });

  // ---------- roof ----------
  const rg = GRP(0, 0, 0, S); G.roofGroup = rg;
  const slab = B(32.4, 0.35, 21.6, M('#fff0f4'), 24.5, 3.175, 18, rg, true);
  B(32.4, 0.5, 0.25, M('#ffd3df'), 24.5, 3.55, 7.1, rg, true); B(32.4, 0.5, 0.25, M('#ffd3df'), 24.5, 3.55, 28.9, rg, true);
  B(0.25, 0.5, 21.6, M('#ffd3df'), 8.3, 3.55, 18, rg, true); B(0.25, 0.5, 21.6, M('#ffd3df'), 40.7, 3.55, 18, rg, true);
  B(32.6, 0.08, 21.8, M('#ffffff'), 24.5, 3.02, 18, rg);
  // pink pitched feature above the hall + a chimney for cuteness
  const gab = new THREE.Shape(); gab.moveTo(-5.8, 0); gab.lineTo(5.8, 0); gab.lineTo(0, 2.0); gab.lineTo(-5.8, 0);
  mk(new THREE.ExtrudeGeometry(gab, { depth: 0.5, bevelEnabled: false }), M('#ffc3d4'), 26, 3.8, 28.3, rg, true);
  mk(new THREE.ExtrudeGeometry(gab, { depth: 0.1, bevelEnabled: false }), M('#ffffff'), 26, 3.8, 28.85, rg);
  RB(0.7, 1.4, 0.7, 0.05, M('#ffe3ea'), 35, 4.5, 11, rg, true);
  // porch canopy + balcony canopy
  B(4.6, 0.14, 3.4, M('#ffd3df'), 26, 2.75, 29.7, rg, true); B(4.7, 0.05, 3.5, M('#fff'), 26, 2.67, 29.7, rg);
  [[24.0, 31.1], [28.0, 31.1]].forEach(([x, z]) => { CY(0.1, 0.1, 2.7, M('#ffffff'), x, 1.35, z, S, true, 10); colRect(x, z, 0.25, 0.25); });
  B(8.2, 0.14, 4.7, M('#ffe3ea'), 13.7, 2.85, 30.3, rg, true); B(8.3, 0.05, 4.8, M('#fff'), 13.7, 2.77, 30.3, rg);
  [[10.0, 32.2], [17.4, 32.2]].forEach(([x, z]) => { CY(0.09, 0.09, 2.8, M('#ffffff'), x, 1.4, z, S, true, 10); colRect(x, z, 0.25, 0.25); });
  addRoof(8.6, 7.6, 40.4, 28.4, 3.4);
  addRoof(23.7, 28, 28.3, 31.4, 2.85);
  addRoof(9.6, 28, 17.8, 32.6, 2.95);

  // foundation steps + porch floor + balcony deck
  PLN(4.6, 3.0, MT(rep(TX.stone('#f1e6dc'), 3, 2)), 26, 0.102, 29.6, S);
  B(3.6, 0.1, 0.5, M('#efe1d6'), 26, 0.05, 31.3, S, true);
  PLN(7.9, 4.2, MT(rep(TX.wood('#d9b08a', '#cba17b', 5), 3, 1.5)), 13.75, 0.102, 30.05, S);
  B(8.0, 0.1, 4.3, M('#eddacd'), 13.75, 0.05, 30.05, S, true);
  // balcony railing
  const rl = M('#ffffff'), rp = M('#ffc4d6');
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.35);
    B(Math.abs(x1 - x0) > 0.01 ? len : 0.08, 0.08, Math.abs(z1 - z0) > 0.01 ? len : 0.08, rp, (x0 + x1) / 2, 1.05, (z0 + z1) / 2, S, true);
    for (let i = 0; i <= n; i++) CY(0.02, 0.02, 1.0, rl, x0 + (x1 - x0) * i / n, 0.6, z0 + (z1 - z0) * i / n, S, false, 6);
    colBox(Math.min(x0, x1) - 0.05, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, Math.max(z0, z1) + 0.05);
  };
  rail(9.9, 32.1, 17.6, 32.1); rail(9.85, 28.1, 9.85, 32.1); rail(17.65, 28.1, 17.65, 32.1);

  // front door leaf
  const dh = GRP(25.05, 0.1, 28, S);
  const leaf = GRP(0, 0, 0, dh);
  RB(1.9, 2.35, 0.1, 0.03, M('#ff9fbd'), 0.95, 1.18, 0, leaf, true);
  RB(1.4, 0.9, 0.04, 0.03, M('#ffd3df'), 0.95, 1.7, 0.04, leaf); RB(1.4, 0.9, 0.04, 0.03, M('#ffd3df'), 0.95, 1.7, -0.04, leaf);
  SP(0.07, M('#e8c36a', { type: 'phong' }), 1.7, 1.05, 0.1, leaf);
  const df = { a: 0 };
  G.upd.push((dt) => {
    const p = G.player; if (!p) return;
    const d = Math.hypot(p.x - 26, p.z - 28.6);
    const tgt = d < 3.0 ? 1.75 : 0;
    df.a += (tgt - df.a) * (1 - Math.exp(-5 * dt));
    leaf.rotation.y = df.a;
  });
  // house number plate + wall lanterns
  [[24.2, 28.2], [27.8, 28.2]].forEach(([x, z]) => { SP(0.14, lampMat('#ffe9b8', 0.3, 1.0), x, 2.2, z + 0.2, S); S.add(glowPoints([x, 2.2, z + 0.25], '#ffd9a0', 0.9, 0.0)); });

  // lamps (switched on by the lamp pool when it gets dark / the player is near)
  addLamp(14.8, 2.55, 23.2, '#ffe4c2', 20, 9, 'bed'); addLamp(11.7, 2.55, 13, '#ffe4c2', 16, 8, 'dress');
  addLamp(17.7, 2.55, 13, '#e8fbff', 18, 8, 'bath'); addLamp(26, 2.55, 13.5, '#fff0cf', 22, 10, 'kitchen');
  addLamp(26, 2.55, 23, '#ffe8cc', 22, 10, 'hall'); addLamp(35.5, 2.55, 14, '#c58bff', 40, 12, 'gaming'); addLamp(33, 2.4, 19, '#ff9ed8', 22, 9, 'gaming');
  addLamp(35.5, 2.55, 25, '#fff0d8', 18, 8, 'study'); addLamp(13.7, 2.4, 30.2, '#ffdca8', 14, 8, 'balcony');
  addLamp(26, 2.4, 29.4, '#ffdca8', 12, 7, 'porch');

  // ground height lookup (floors are a little higher than the garden)
  G.groundY = (x, z) => {
    if (x > 8.9 && x < 40.1 && z > 7.9 && z < 28.1) return FLOOR_Y;
    if (x > 9.9 && x < 17.7 && z >= 28 && z < 32.2) return FLOOR_Y;
    if (x > 23.8 && x < 28.2 && z >= 28 && z < 31.0) return FLOOR_Y;
    if (x > 9.3 && x < 14.7 && z > 36.1 && z < 40.7 && false) return 0.23;
    const gx = 12, gz = 38.4; if (Math.abs(x - gx) < 2.6 && Math.abs(z - gz) < 2.3) return 0.23;
    return 0;
  };

  buildFurniture();
}
