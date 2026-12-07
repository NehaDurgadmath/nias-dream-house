import { THREE, B, M, G, colBox, glass } from './util.js';

const KIND = {
  door: { sill: 0, top: 2.25 },
  win: { sill: 0.9, top: 2.15 },
  bigwin: { sill: 0.35, top: 2.5 },
  arch: { sill: 0, top: 2.6 },
  slide: { sill: 0, top: 2.45 },
};

// axis 'x': wall runs along x at z=c ; axis 'z': runs along z at x=c.  openings: {a,b,k}
export function wall(axis, c, a, b, ops = [], o = {}) {
  const H = o.H ?? 3, t = o.t ?? 0.2, y0 = o.y0 ?? 0, P = o.parent ?? G.scene, lvl = o.lvl ?? 0;
  const edge = M(o.edge ?? '#fffaf6');
  const fc = (x, z) => M(o.col ? o.col(x, z) : '#ffffff');
  const list = ops.map(op => ({ ...KIND[op.k || 'door'], ...op })).sort((p, q) => p.a - q.a);
  const pieces = [];
  let cur = a;
  for (const op of list) {
    if (op.a > cur) pieces.push({ a: cur, b: op.a, y0: 0, y1: H, col: true });
    if (op.sill > 0.02) pieces.push({ a: op.a, b: op.b, y0: 0, y1: op.sill, col: true });
    if (op.top < H - 0.02) pieces.push({ a: op.a, b: op.b, y0: op.top, y1: H, col: false });
    cur = op.b;
  }
  if (cur < b) pieces.push({ a: cur, b, y0: 0, y1: H, col: true });

  for (const p of pieces) {
    const len = p.b - p.a, h = p.y1 - p.y0, m = (p.a + p.b) / 2, yc = y0 + p.y0 + h / 2;
    let me;
    if (axis === 'x') {
      const mats = [edge, edge, edge, edge, fc(m, c + t / 2 + 0.2), fc(m, c - t / 2 - 0.2)];
      me = B(len, h, t, mats, m, yc, c, P, true);
      if (p.col) colBox(p.a, c - t / 2, p.b, c + t / 2, lvl).w = true;
    } else {
      const mats = [fc(c + t / 2 + 0.2, m), fc(c - t / 2 - 0.2, m), edge, edge, edge, edge];
      me = B(t, h, len, mats, c, yc, m, P, true);
      if (p.col) colBox(c - t / 2, p.a, c + t / 2, p.b, lvl).w = true;
    }
  }
  // frames + glass for windows
  const frameM = M(o.frame ?? '#ffffff');
  for (const op of list) {
    if (op.k !== 'win' && op.k !== 'bigwin') continue;
    const len = op.b - op.a, h = op.top - op.sill, m = (op.a + op.b) / 2, yc = y0 + op.sill + h / 2, ft = 0.07;
    const ax = axis === 'x';
    const put = (w, hh, dd, x, y, z) => ax ? B(w, hh, dd, frameM, m + x, yc + y, c + z, P) : B(dd, hh, w, frameM, c + z, yc + y, m + x, P);
    put(len, ft, t + 0.06, 0, h / 2 - ft / 2, 0);
    put(len, ft, t + 0.1, 0, -h / 2 + ft / 2, 0);
    put(ft, h, t + 0.06, -len / 2 + ft / 2, 0, 0);
    put(ft, h, t + 0.06, len / 2 - ft / 2, 0, 0);
    const nm = Math.max(0, Math.round(len / 1.5) - 1);
    for (let i = 1; i <= nm; i++) put(0.04, h, t * 0.5, -len / 2 + (len * i) / (nm + 1), 0, 0);
    put(len, 0.03, t * 0.5, 0, 0, 0); // transom
    // glass
    ax ? B(len - 0.04, h - 0.04, 0.025, glass(), m, yc, c, P) : B(0.025, h - 0.04, len - 0.04, glass(), c, yc, m, P);
  }
  // door / arch trim
  for (const op of list) {
    if (op.k === 'win' || op.k === 'bigwin') continue;
    const len = op.b - op.a, m = (op.a + op.b) / 2, ft = 0.08, ax = axis === 'x';
    const tc = M(o.trim ?? '#ffffff');
    const put = (w, hh, dd, x, y) => ax ? B(w, hh, dd, tc, m + x, y0 + y, c, P) : B(dd, hh, w, tc, c, y0 + y, m + x, P);
    put(len + 0.16, ft, t + 0.1, 0, op.top + ft / 2);
    put(ft, op.top, t + 0.1, -len / 2 - ft / 2 + 0.0, op.top / 2);
    put(ft, op.top, t + 0.1, len / 2 + ft / 2, op.top / 2);
  }
}
