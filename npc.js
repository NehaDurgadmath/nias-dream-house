import { THREE, G, M, rng, damp, clamp, angDiff, resolve, addInteract, lineClear } from './util.js';
import { makePerson, HIP } from './people.js';
import { burstHearts } from './animals.js';

// ----- navigation graph (plan metres) -----
export const N = {
  F1: [26, 26.8], FDo: [26, 29.0], P1: [26, 31.6], Ga: [26, 36.5],
  H1: [24.4, 25.6], H2: [24.0, 21.0], H3: [28.4, 18.9], H3b: [29.9, 19.0], H4: [28.4, 25.8],
  GDi: [30.2, 19.7], GDo: [32.5, 19.7], G1: [34.6, 18.6], G1b: [36.2, 16.2], G2: [36.2, 12.4],
  SDi: [30.4, 25.3], SDo: [32.6, 24.8], S1: [35.3, 24.3],
  KAi: [29.3, 18.9], KAo: [29.3, 17.0], K1: [30.1, 16.3], K2: [26.5, 15.7], K3: [22.9, 12.6], K4: [25.7, 10.5], K5: [30.1, 10.5], K6: [22.4, 10.6],
  BHi: [22.2, 24.5], BDo: [19.8, 24.5], B1: [16.8, 25.4], B1b: [11.8, 23.0], B2: [11.2, 19.7], BB: [18.8, 19.6],
  DD: [11.15, 16.9], D1: [12.6, 15.0], D2: [13.1, 12.6], DBd: [13.9, 12.6], BTd: [15.2, 12.6], BT: [17.8, 14.0], BA: [18.8, 16.9],
};
export const E = [['H1', 'F1'], ['F1', 'FDo'], ['FDo', 'P1'], ['P1', 'Ga'], ['H1', 'H2'], ['H2', 'H3'], ['H3', 'H3b'], ['H3b', 'GDi'], ['GDi', 'GDo'], ['H3', 'KAi'], ['KAi', 'KAo'], ['KAo', 'K1'], ['K1', 'K2'], ['K2', 'K3'], ['K3', 'K6'], ['K3', 'K4'], ['K4', 'K5'], ['K1', 'K5'],
  ['H1', 'H4'], ['H4', 'SDi'], ['SDi', 'SDo'], ['SDo', 'S1'], ['GDo', 'G1'], ['G1', 'G1b'], ['G1b', 'G2'], ['H1', 'BHi'], ['BHi', 'BDo'], ['BDo', 'B1'], ['B1', 'B1b'], ['B1b', 'B2'], ['B1', 'BB'], ['B2', 'DD'], ['DD', 'D1'], ['D1', 'D2'], ['D2', 'DBd'], ['DBd', 'BTd'], ['BTd', 'BT'], ['BT', 'BA'], ['BA', 'BB']];
const adj = {}; Object.keys(N).forEach(k => adj[k] = []);
E.forEach(([a, b]) => { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); adj[a].push([b, d]); adj[b].push([a, d]); });
// nearest node he can actually walk to in a straight line (not one on the other side of a wall)
export function nearestNodeLOS(x, z) { let best = null, bd = 1e9; for (const k in N) { const d = Math.hypot(N[k][0] - x, N[k][1] - z); if (d < bd && lineClear(x, z, N[k][0], N[k][1], 0.28)) { bd = d; best = k; } } return best || nearestNode(x, z); }
export function nearestNode(x, z) { let best = null, bd = 1e9; for (const k in N) { const d = Math.hypot(N[k][0] - x, N[k][1] - z); if (d < bd) { bd = d; best = k; } } return best; }
export function navPath(a, b) {
  const dist = {}, prev = {}, q = new Set(Object.keys(N)); Object.keys(N).forEach(k => dist[k] = 1e9); dist[a] = 0;
  while (q.size) { let u = null; for (const k of q) if (u === null || dist[k] < dist[u]) u = k; q.delete(u); if (u === b) break; for (const [v, d] of adj[u]) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; } }
  const path = []; let c = b; while (c) { path.unshift(N[c]); c = prev[c]; } return path;
}

const R = rng(99);
export const bf = { x: 28.8, z: 23.0, y: 0.1, h: -Math.PI / 2, state: 'sit', seat: 'sofaB', t: 20, path: [], speed: 0, poi: 0, kissT: 0, sat: 1 };

const POIS = [
  { id: 'sofa', w: 4, seat: 'sofaB', node: 'H4', dwell: [40, 70] },
  { id: 'fridge', w: 1.2, node: 'K6', face: Math.PI, dwell: [3, 5], act: 'stand' },
  { id: 'stove', w: 1.2, node: 'K4', face: Math.PI, dwell: [6, 9], act: 'cook' },
  { id: 'juice', w: 1.0, node: 'K5', face: Math.PI, dwell: [4, 6], act: 'stand' },
  { id: 'game', w: 1.4, seat: 'gamingChair', node: 'G2', dwell: [25, 40] },
  { id: 'study', w: 1.0, seat: 'studyChair', node: 'S1', dwell: [14, 22] },
  { id: 'window', w: 0.8, node: 'B1', face: 0, dwell: [6, 9], act: 'stand' },
  { id: 'porch', w: 1.0, node: 'P1', face: 0, dwell: [8, 12], act: 'stand' },
  { id: 'fish', w: 0.8, node: 'H2', face: Math.PI, dwell: [6, 9], act: 'stand' },
];

export function buildBoyfriend() {
  const p = makePerson({ female: false, skin: '#e8b88f', hair: '#1f1612', scale: 1.0 });
  p.setMale({ top: '#7aa8e6', pants: '#3b4766', shoes: '#f4f4f4' });
  G.scene.add(p.root); bf.p = p;
  const s = G.seats.sofaB; bf.x = s.x; bf.z = s.z; bf.y = s.y; bf.h = s.h;
  addInteract({ get x() { return bf.x; }, get z() { return bf.z; }, get r() { return G.hungryAsk ? 2.8 : 1.7; }, label: () => G.flowerGive ? 'Take the flowers 💐' : (G.hungryAsk ? 'Yes please! 🍝' : 'Talk to him 💕'), act: () => (G.flowerGive ? G.takeFlowers() : (G.hungryAsk ? G.takeDinner() : G.openCouple())), dyn: true });
}

G.kissBF = () => {
  bf.kissT = 3.2; bf.faceP = true;
  const pl = G.player; if (pl) { G.faceTo(bf.x, bf.z); }
  burstHearts(bf.x, 2.0, bf.z, 10); G.sfx && G.sfx('kiss'); G.playerAct && G.playerAct('hug', 2.2);
  G.say(bf, ['Aww, you’re so cute 💕', 'Mwah! Love you ❤️', 'You just made my day 🥰', 'Hehe… my favourite person 💗'][(R() * 4) | 0]);
};

function pickPoi() {
  const pl = G.player;
  let tot = 0; const ws = POIS.map(p => { let w = p.w; if (p.seat && G.sitting && G.seats[p.seat] === G.seats[G.sitting]) w = 0; if (p.id === 'porch' && G.raining) w = 0; tot += w; return w; });
  let r = R() * tot; for (let i = 0; i < POIS.length; i++) { r -= ws[i]; if (r <= 0) return i; } return 0;
}

export function updateBoyfriend(dt, t) {
  const p = bf.p; if (!p) return; const pl = G.player;
  bf.t -= dt;
  if (G.bfDressUp && !G.cs && bf.state !== 'ext') { // Nia is dressing him: he stands and faces the camera
    if (bf.state === 'sit' || bf.state === 'toseat' || bf.state === 'standup') { const sA = G.seats[bf.seat]; if (sA && sA.exit) { bf.x = sA.exit.x; bf.z = sA.exit.z; } }
    if (bf.state !== 'stand') { bf.state = 'stand'; bf.poi = bf.poi ?? 0; } bf.t = 9;
  }
  if (bf.state === 'ext') { if (G.cs) return; p.root.position.set(bf.x, bf.y, bf.z); p.root.rotation.y = bf.h; p.update(dt, t); return; }
  const standSit = (target) => { bf.sat = damp(bf.sat, target, 6, dt); p.sit = bf.sat; };
  if (bf.kissT > 0) {
    bf.kissT -= dt; p.speed = 0; if (pl) bf.h += angDiff(bf.h, Math.atan2(pl.x - bf.x, pl.z - bf.z)) * Math.min(1, dt * 6);
    p.look = 0; p.m.skin.color.lerp(new THREE.Color('#f2a0a0'), 0.05);
  } else {
    p.m.skin.color.lerp(new THREE.Color('#e8b88f'), 0.02);
    if (bf.state === 'sit') {
      p.speed = 0; standSit(1); p.armMode = 'none'; p.arm = 0;
      const sA = G.seats[bf.seat]; bf.x = damp(bf.x, sA.x, 6, dt); bf.z = damp(bf.z, sA.z, 6, dt); bf.y = damp(bf.y, sA.y, 6, dt); bf.h += angDiff(bf.h, sA.h) * Math.min(1, dt * 6);
      if (bf.seat === 'gamingChair') { p.armMode = 'type'; p.arm = damp(p.arm, 1, 6, dt); G.gaming = G.gaming || false; }
      if (bf.seat === 'studyChair') { p.armMode = 'type'; p.arm = damp(p.arm, 1, 6, dt); }
      p.look = Math.sin(t * 0.7) * 0.15;
      if (bf.t <= 0) { bf.state = 'standup'; bf.t = 0.7; }
    } else if (bf.state === 'standup') {
      standSit(0); p.arm = damp(p.arm, 0, 6, dt); const sA = G.seats[bf.seat]; bf.x = damp(bf.x, sA.exit.x, 5, dt); bf.z = damp(bf.z, sA.exit.z, 5, dt); bf.y = damp(bf.y, G.groundY(bf.x, bf.z), 8, dt);
      if (bf.t <= 0) { bf.state = 'plan'; }
    } else if (bf.state === 'plan' || bf.state === 'stand') {
      if (bf.state === 'plan') {
        const i = pickPoi(); bf.poi = i; const poi = POIS[i];
        bf.path = navPath(nearestNodeLOS(bf.x, bf.z), poi.node).slice(); bf.state = 'walk'; bf.pi = 0; bf.stuck = 0; bf.stkT = 0; bf.sx = bf.x; bf.sz = bf.z; bf.replanned = false;
      } else {
        p.speed = 0; standSit(0); bf.y = damp(bf.y, G.groundY(bf.x, bf.z), 8, dt);
        const poi = POIS[bf.poi]; const ck = poi.act === 'cook' && !G.bfDressUp; p.armMode = ck ? 'cook' : 'none'; p.arm = damp(p.arm, ck ? 1 : 0, 6, dt);
        bf.h += angDiff(bf.h, G.bfDressUp ? (G.bfDressFace ?? 0) : (poi.face ?? 0)) * Math.min(1, dt * 5);
        if (bf.t <= 0) { bf.state = 'plan'; }
      }
    } else if (bf.state === 'walk') {
      const tgt = bf.path[bf.pi]; standSit(0); p.arm = damp(p.arm, 0, 6, dt);
      if (!tgt) {
        const poi = POIS[bf.poi];
        if (poi.seat) { bf.seat = poi.seat; bf.state = 'toseat'; bf.seatT = 0; } else { bf.state = 'stand'; bf.t = R() * (poi.dwell[1] - poi.dwell[0]) + poi.dwell[0]; }
      } else {
        const dx = tgt[0] - bf.x, dz = tgt[1] - bf.z, d = Math.hypot(dx, dz);
        if (d < 0.3) bf.pi++;
        else { bf.h += angDiff(bf.h, Math.atan2(dx, dz)) * Math.min(1, dt * 8); bf.speed = damp(bf.speed, 1.35, 5, dt); bf.x += Math.sin(bf.h) * bf.speed * dt; bf.z += Math.cos(bf.h) * bf.speed * dt; }
        const q = { x: bf.x, z: bf.z }; resolve(q, 0.3, 0); bf.x = q.x; bf.z = q.z;
        bf.y = damp(bf.y, G.groundY(bf.x, bf.z), 8, dt);
        // watchdog: if he is pushing against something and not getting anywhere, re-plan once, then hop to the node
        bf.stkT += dt;
        if (bf.stkT >= 0.6) {
          bf.stuck = Math.hypot(bf.x - bf.sx, bf.z - bf.sz) < 0.25 ? bf.stuck + 1 : 0; bf.sx = bf.x; bf.sz = bf.z; bf.stkT = 0;
          if (bf.stuck >= 2 && !bf.replanned) { bf.replanned = true; bf.path = navPath(nearestNodeLOS(bf.x, bf.z), POIS[bf.poi].node).slice(); bf.pi = 0; bf.stuck = 0; }
          else if (bf.stuck >= 4) { bf.x = tgt[0]; bf.z = tgt[1]; bf.stuck = 0; }
        }
      }
      p.speed = bf.speed; if (!tgt) p.speed = 0;
    } else if (bf.state === 'toseat') {
      const sA = G.seats[bf.seat]; const dx = sA.exit.x - bf.x, dz = sA.exit.z - bf.z, d = Math.hypot(dx, dz);
      bf.seatT = (bf.seatT || 0) + dt; if (bf.seatT > 6) { bf.x = sA.exit.x; bf.z = sA.exit.z; }
      if (d > 0.25) { bf.h += angDiff(bf.h, Math.atan2(dx, dz)) * Math.min(1, dt * 8); bf.speed = damp(bf.speed, 1.2, 5, dt); bf.x += Math.sin(bf.h) * bf.speed * dt; bf.z += Math.cos(bf.h) * bf.speed * dt; p.speed = bf.speed; }
      else { bf.state = 'sit'; bf.t = R() * (POIS[bf.poi].dwell[1] - POIS[bf.poi].dwell[0]) + POIS[bf.poi].dwell[0]; p.speed = 0; }
    }
  }
  if (bf.state !== 'walk' && bf.state !== 'toseat') { bf.speed = damp(bf.speed, 0, 8, dt); if (bf.kissT <= 0) p.speed = bf.speed; }
  // sitting look at the TV
  p.update(dt, t);
    p.root.position.set(bf.x, p.sit > 0.01 ? (bf.y - HIP * p.scale + 0.075) * p.sit + bf.y * (1 - p.sit) : bf.y, bf.z);
  p.root.rotation.y = bf.h;
}
