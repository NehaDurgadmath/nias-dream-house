import { THREE, G, M, MT, B, RB, CY, SP, CAP, GRP, mk, TX, rng, damp, clamp, angDiff, resolve, addInteract, colRect, blockedAt, lineClear } from './util.js';
import { LAY } from './world.js';

const R = rng(2024);
const rr = (a, b) => a + R() * (b - a);

// ---------- floating hearts / sparkles ----------
const heartTex = TX.heart('#ff5c8a'), starTex = TX.glow();
const hearts = [];
export function burstHearts(x, y, z, n = 6, color = null) {
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false, fog: false }));
    sp.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
    const s = 0.22 + Math.random() * 0.18; sp.scale.set(s, s, s);
    G.scene.add(sp); hearts.push({ sp, t: -i * 0.12, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3 });
  }
}
G.upd.push((dt) => {
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i]; h.t += dt;
    if (h.t < 0) { h.sp.visible = false; continue; }
    h.sp.visible = true; h.sp.position.y += dt * 0.7; h.sp.position.x += h.vx * dt + Math.sin(h.t * 5) * 0.003; h.sp.position.z += h.vz * dt;
    h.sp.material.opacity = Math.max(0, 1 - h.t / 1.6);
    if (h.t > 1.6) { G.scene.remove(h.sp); h.sp.material.dispose(); hearts.splice(i, 1); }
  }
});

// ---------- Dogs ----------
function makeDog(c1, c2, scale = 1) {
  const g = GRP(); const body = GRP(0, 0, 0, g);
  const m1 = M(c1), m2 = M(c2);
  const bd = CAP(0.17, 0.38, m1, 0, 0.5, 0, body, true); bd.rotation.x = Math.PI / 2;
  SP(0.2, m2, 0, 0.5, 0.2, body, true, 0.9, 0.9, 0.8);
  const head = GRP(0, 0.7, 0.5, body);
  SP(0.15, m1, 0, 0, 0, head, true);
  RB(0.12, 0.1, 0.16, 0.04, m2, 0, -0.04, 0.14, head, true); SP(0.03, M('#1b1b1f'), 0, -0.0, 0.225, head);
  SP(0.022, M('#1b1b1f'), -0.06, 0.04, 0.12, head); SP(0.022, M('#1b1b1f'), 0.06, 0.04, 0.12, head);
  const ears = [-1, 1].map(sx => { const e = GRP(sx * 0.1, 0.1, 0, head); RB(0.07, 0.17, 0.12, 0.03, m2, sx * 0.03, -0.06, -0.01, e, true); e.rotation.z = -sx * 0.4; return e; });
  const tongue = RB(0.04, 0.01, 0.06, 0.005, M('#ff7a9a'), 0, -0.1, 0.19, head); tongue.visible = false;
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const l = GRP(sx * 0.1, 0.38, sz * 0.24, body); CY(0.04, 0.035, 0.36, m1, 0, -0.18, 0, l, true, 8); SP(0.045, m2, 0, -0.37, 0.01, l, false, 1, 0.6, 1.3); return l;
  });
  const tail = GRP(0, 0.6, -0.42, body); const tl = CAP(0.035, 0.25, m1, 0, 0.1, 0, tail, true); tail.rotation.x = -0.9;
  g.scale.setScalar(scale);
  return { g, body, head, legs, tail, ears, tongue };
}

export const dogs = [];
export function buildDogs() {
  const defs = [['Mochi', '#f5efe6', '#fffaf2', 0.85, 'a fluffy white pup'], ['Coco', '#7b4b2d', '#a96a42', 0.95, 'chocolate brown'], ['Biscuit', '#dba85f', '#f0c987', 1.05, 'golden']];
  const A = LAY.dogArea;
  defs.forEach(([name, c1, c2, sc], i) => {
    const d = makeDog(c1, c2, sc); G.scene.add(d.g);
    const o = { name, ...d, x: 24 + i * 3, z: 38 + i * 2, y: 0, h: R() * 6, tx: 0, tz: 0, state: 'wander', t: R() * 3, vy: 0, jy: 0, phase: R() * 6, speed: 0, petT: 0, sc };
    o.pos = o; // alias for interact getters
    o.tx = o.x; o.tz = o.z;
    dogs.push(o); d.g.position.set(o.x, 0, o.z);
    addInteract({ get x() { return o.x; }, get z() { return o.z; }, r: 1.7, label: () => `Pet ${name}`, act: () => G.petDog(o), dyn: true });
  });
}

// ---------- Dog houses (the dogs go inside when it rains) ----------
export const kennels = [];
function nameTex(txt, bg) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(5, 5, 246, 86); g.fillStyle = '#fff'; g.font = 'bold 54px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function buildKennels() {
  const defs = [['Mochi', '#f58fb4', '#ffd3df', 44.4], ['Coco', '#6ea8e8', '#cfe3fb', 47.2], ['Biscuit', '#f0b429', '#fff0c0', 50.0]];
  defs.forEach(([name, roof, wall, z], i) => {
    const hx = 10.6, g = GRP(hx, 0.0, z, G.scene); const wm = M(wall), rm = M(roof), wd = M('#e9c79f');
    B(1.9, 0.08, 1.7, wd, 0, 0.04, 0, g, true);
    B(0.06, 1.0, 1.7, wm, -0.92, 0.55, 0, g, true); B(1.84, 1.0, 0.06, wm, 0, 0.55, 0.82, g, true); B(1.84, 1.0, 0.06, wm, 0, 0.55, -0.82, g, true);
    B(0.06, 1.0, 0.47, wm, 0.92, 0.55, 0.615, g, true); B(0.06, 1.0, 0.47, wm, 0.92, 0.55, -0.615, g, true); B(0.06, 0.3, 0.8, wm, 0.92, 0.95, 0, g, true);
    // roof (gable along x)
    [-1, 1].forEach((sz) => { const r = B(2.1, 0.08, 1.2, rm, 0, 1.33, sz * 0.5, g, true); r.rotation.x = sz * 0.5; });
    B(2.1, 0.07, 0.1, rm, 0, 1.58, 0, g);
    const tri = new THREE.Shape(); tri.moveTo(-0.9, 0); tri.lineTo(0.9, 0); tri.lineTo(0, 0.58); tri.closePath();
    [-1, 1].forEach((sx) => { const tg = mk(new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false }), wm, sx * 0.95 - (sx > 0 ? 0 : 0.05), 1.03, 0, g, true); tg.rotation.y = Math.PI / 2; });
    const sign = mk(new THREE.PlaneGeometry(0.62, 0.23), new THREE.MeshBasicMaterial({ map: nameTex(name, roof) }), 0.97, 1.0, 0, g); sign.rotation.y = Math.PI / 2;
    CY(0.4, 0.4, 0.08, M('#ffb3cf'), -0.1, 0.12, 0, g, false, 20); // cushion
    const bowl = (z0, c, food) => { CY(0.16, 0.12, 0.08, M(c), 1.45, 0.04, z0, g, true, 16); CY(0.13, 0.13, 0.01, M(food), 1.45, 0.082, z0, g, false, 16); };
    bowl(-0.35, '#ff9ec5', '#b5703a'); bowl(0.35, '#9fd8ff', '#8fd3f4');
    colRect(hx, z, 2.0, 1.8);
    const o = { x: hx, z, name, g }; kennels.push(o); if (dogs[i]) dogs[i].house = o;
  });
}

function pickDogTarget(o) {
  const A = LAY.dogArea, pl = G.player;
  for (let tries = 0; tries < 8; tries++) {
    const r = R();
    if (r < 0.25 && pl && Math.abs(pl.z - 40) < 25 && pl.z > 29) { o.tx = pl.x + rr(-3, 3); o.tz = pl.z + rr(-3, 3); }
    else if (r < 0.5) { const other = dogs[(R() * dogs.length) | 0]; o.tx = other.x + rr(-1.5, 1.5); o.tz = other.z + rr(-1.5, 1.5); }
    else { o.tx = rr(A.x0 + 1, A.x1 - 1); o.tz = rr(A.z0 + 1, A.z1 - 1); }
    o.tx = clamp(o.tx, A.x0, A.x1); o.tz = clamp(o.tz, A.z0, A.z1);
    // only walk to spots that are free AND reachable in a straight line (no wall / glass room / garage in between)
    if (!blockedAt(o.tx, o.tz, 0.45) && lineClear(o.x, o.z, o.tx, o.tz, 0.4)) return;
  }
  o.tx = o.x; o.tz = o.z; o.t = Math.min(o.t, 0.4);
}
G.petDog = (o) => {
  if (o.sheltering) { burstHearts(o.x, 0.9, o.z, 6); G.sfx && G.sfx('bark'); G.toast(`${o.name} is cosy in the dog house 🏠💕`); return; }
  o.petT = 2.8; o.state = 'pet'; G.faceTo && G.faceTo(o.x, o.z);
  burstHearts(o.x, 1.0 * o.sc + 0.4, o.z, 7); G.sfx && G.sfx('bark'); G.toast(`${o.name} loves you! 🐶💕`);
  G.playerAct && G.playerAct('pet', 2.4);
};
export function updateDogs(dt, t) {
  const pl = G.player;
  dogs.forEach((o, idx) => {
    o.t -= dt;
    const rainy = (G.rainAmt || 0) > 0.35, dry = (G.rainAmt || 0) < 0.12;
    if (G.family) { o.state = 'fam'; o.sheltering = false; }
    else if (o.state === 'fam') { o.state = 'wander'; o.jy = 0; pickDogTarget(o); }
    else if (rainy && o.house && !o.sheltering && o.state !== 'pet') { o.sheltering = true; o.sh = 0; o.state = 'shelter'; }
    if (o.state === 'fam') {
      const F = G.family, a = F.t * (0.55 + idx * 0.12) + idx * 2.1, rad = 2.3 + idx * 0.55 + Math.sin(F.t * 0.8 + idx) * 0.3;
      const tx = F.cx + Math.cos(a) * rad, tz = F.cz + Math.sin(a) * rad, dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
      o.speed = damp(o.speed, clamp(d * 3, 0, 3.4), 5, dt); o.h += angDiff(o.h, Math.atan2(dx, dz)) * Math.min(1, dt * 7);
      o.x += Math.sin(o.h) * o.speed * dt; o.z += Math.cos(o.h) * o.speed * dt;
      o.jy = Math.abs(Math.sin(F.t * 5 + idx * 2)) * 0.22 + (F.jump > 0 ? 0.55 * Math.sin(Math.PI * Math.min(1, F.jump / 0.8)) : 0);
    } else if (o.state === 'shelter') {
      const H = o.house; o.lieK = o.lieK || 0;
      if (o.sh === 0) { const tx = H.x + 2.0, tz = H.z, dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz); o.speed = damp(o.speed, d > 6 ? 3.6 : 2.2, 5, dt); o.h += angDiff(o.h, Math.atan2(dx, dz)) * Math.min(1, dt * 7); o.x += Math.sin(o.h) * o.speed * dt; o.z += Math.cos(o.h) * o.speed * dt; if (d < 0.35) { o.sh = 1; } }
      else if (o.sh === 1) { const tx = H.x - 0.05, dx = tx - o.x; o.z += (H.z - o.z) * Math.min(1, dt * 5); o.h += angDiff(o.h, -Math.PI / 2) * Math.min(1, dt * 8); o.speed = damp(o.speed, 1.5, 5, dt); o.x += Math.sin(o.h) * o.speed * dt; if (dx > -0.05 && o.x <= tx + 0.02) { o.sh = 2; o.shT = 0; o.speed = 0; } }
      else if (o.sh === 2) { o.shT += dt; o.speed = 0; o.h += angDiff(o.h, Math.PI / 2) * Math.min(1, dt * 4); o.x += (H.x + 0.12 - o.x) * Math.min(1, dt * 2); o.lieK = damp(o.lieK, 1, 3, dt); if (dry && o.shT > 3) o.sh = 3; }
      else if (o.sh === 3) { o.lieK = damp(o.lieK, 0, 4, dt); if (o.lieK < 0.1) { o.speed = damp(o.speed, 1.6, 4, dt); o.h += angDiff(o.h, Math.PI / 2) * Math.min(1, dt * 6); o.x += Math.sin(o.h) * o.speed * dt; if (o.x > H.x + 2.2) { o.sheltering = false; o.state = 'wander'; o.t = 0; pickDogTarget(o); } } }
    } else if (o.state === 'pet') {
      o.petT -= dt; o.speed = 0; if (pl) o.h += angDiff(o.h, Math.atan2(pl.x - o.x, pl.z - o.z)) * Math.min(1, dt * 6);
      if (o.petT <= 0) { o.state = 'wander'; o.t = 0; }
    } else if (o.state === 'wander') {
      const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz);
      if (o.t <= 0 && d < 0.6) { o.state = R() < 0.35 ? 'idle' : (R() < 0.4 ? 'jump' : 'wander'); o.t = rr(1, 3); pickDogTarget(o); if (o.state === 'jump') { o.jt = 0; } }
      const run = d > 6 ? 3.6 : 1.9; const sp = d > 0.6 ? run : 0;
      o.speed = damp(o.speed, sp, 5, dt);
      if (d > 0.1) o.h += angDiff(o.h, Math.atan2(dx, dz)) * Math.min(1, dt * 7);
      o.x += Math.sin(o.h) * o.speed * dt; o.z += Math.cos(o.h) * o.speed * dt;
      if (o.t <= -6) { pickDogTarget(o); o.t = 0; }
      o.wd = (o.wd || 0) + dt;
      if (o.wd > 0.7) { if (o.speed > 1 && Math.hypot(o.x - (o.wx ?? o.x), o.z - (o.wz ?? o.z)) < 0.2) { pickDogTarget(o); o.t = 0; o.speed = 0.5; } o.wd = 0; o.wx = o.x; o.wz = o.z; }
    } else if (o.state === 'idle') {
      o.speed = damp(o.speed, 0, 6, dt); if (o.t <= 0) { o.state = 'wander'; pickDogTarget(o); o.t = 0; }
    } else if (o.state === 'jump') {
      o.speed = damp(o.speed, 0.4, 6, dt); o.jt = (o.jt || 0) + dt;
      o.jy = Math.abs(Math.sin(o.jt * 7)) * 0.35; if (o.t <= 0) { o.state = 'wander'; o.jy = 0; pickDogTarget(o); }
      const other = dogs[(idx + 1) % dogs.length]; o.h += angDiff(o.h, Math.atan2(other.x - o.x, other.z - o.z)) * Math.min(1, dt * 3);
    }
    if (o.state !== 'jump' && o.state !== 'fam') o.jy = damp(o.jy, 0, 12, dt);
    if (o.state !== 'shelter' && o.state !== 'fam') { const p = { x: o.x, z: o.z }; resolve(p, 0.4 * o.sc, 0); o.x = p.x; o.z = p.z; }
    // keep inside the garden
    const A = LAY.dogArea; if (o.state !== 'shelter') { o.x = clamp(o.x, A.x0 - 0.5, A.x1 + 0.5); o.z = clamp(o.z, A.z0 - 0.5, A.z1 + 0.5); }
    o.phase += dt * (4 + o.speed * 3.2);
    const k = clamp(o.speed / 2.5, 0, 1.3), s = Math.sin(o.phase);
    o.legs[0].rotation.x = s * 0.9 * k; o.legs[3].rotation.x = s * 0.9 * k; o.legs[1].rotation.x = -s * 0.9 * k; o.legs[2].rotation.x = -s * 0.9 * k;
    const wag = (o.state === 'pet' ? 14 : 5 + o.speed * 2); o.tail.rotation.z = Math.sin(t * wag + idx) * (o.state === 'pet' ? 0.7 : 0.4);
    o.tail.rotation.x = -0.9 + (o.speed > 2 ? 0.3 : 0);
    o.body.rotation.x = o.state === 'jump' ? -0.25 : 0; o.head.rotation.x = o.state === 'pet' ? 0.2 : Math.sin(t * 2 + idx) * 0.04;
    o.tongue.visible = o.speed > 2.5 || o.state === 'pet';
    o.ears.forEach((e, i) => { e.rotation.x = Math.sin(o.phase * 1) * 0.2 * k; });
    const lk = o.lieK || 0; o.g.scale.set(o.sc, o.sc * (1 - 0.38 * lk), o.sc);
    if (lk > 0.05) { o.head.rotation.x = 0.35 * lk; o.tongue.visible = false; o.tail.rotation.z = Math.sin(t * 2 + idx) * 0.25; }
    o.g.position.set(o.x, G.groundY(o.x, o.z) + 0.08 * lk + o.jy + Math.abs(s) * 0.03 * k, o.z); o.g.rotation.y = o.h;
    o.g.visible = true;
  });
}

// ---------- Cat (Mango) ----------
export const cat = { state: 'sleep', t: 6, x: 19.3, z: 26.4, y: 0.3, h: 0.5, speed: 0, ph: 0, jt: 0, from: null, to: null, petT: 0 };
export function buildCat() {
  const g = GRP(); G.scene.add(g); cat.g = g;
  const orange = M('#f0a860'), white = M('#fff6ee'), dark = M('#d98842');
  const body = GRP(0, 0, 0, g); cat.body = body;
  const bd = CAP(0.1, 0.26, orange, 0, 0.17, 0, body, true); bd.rotation.x = Math.PI / 2; cat.bodyMesh = bd;
  SP(0.11, white, 0, 0.13, 0.12, body, true, 1, 0.75, 1);
  for (let i = 0; i < 3; i++) B(0.1, 0.012, 0.03, dark, 0, 0.27, -0.08 + i * 0.09, body);
  const head = GRP(0, 0.27, 0.24, body); cat.head = head;
  SP(0.1, orange, 0, 0, 0, head, true, 1.1, 0.95, 1); SP(0.05, white, 0, -0.03, 0.07, head, false, 1.2, 0.8, 0.8);
  SP(0.012, M('#222'), -0.045, 0.02, 0.085, head); SP(0.012, M('#222'), 0.045, 0.02, 0.085, head); SP(0.01, M('#ff8fa3'), 0, -0.01, 0.105, head);
  [-1, 1].forEach(sx => { const e = mk(new THREE.ConeGeometry(0.04, 0.09, 4), orange, sx * 0.065, 0.1, -0.01, head, true); e.rotation.z = -sx * 0.2; });
  cat.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const l = GRP(sx * 0.07, 0.14, sz * 0.15, body); CY(0.025, 0.022, 0.14, orange, 0, -0.07, 0, l, true, 6); SP(0.03, white, 0, -0.14, 0.01, l); return l; });
  const tail = GRP(0, 0.2, -0.28, body); cat.tail = tail;
  const t1 = CAP(0.022, 0.16, orange, 0, 0.08, 0, tail, true); const t2 = GRP(0, 0.18, 0, tail); CAP(0.02, 0.14, orange, 0, 0.07, 0, t2, true); tail.rotation.x = -0.6; t2.rotation.x = -0.5; cat.tail2 = t2;
  g.position.set(cat.x, cat.y, cat.z);
  addInteract({ get x() { return cat.x; }, get z() { return cat.z; }, r: 1.5, label: () => 'Pet Mango the cat', act: () => G.petCat(), dyn: true });
}
G.petCat = () => {
  cat.petT = 2.5; burstHearts(cat.x, cat.y + 0.5, cat.z, 6); G.sfx && G.sfx('meow'); G.toast('Mango purrs… 😻'); G.faceTo && G.faceTo(cat.x, cat.z); G.playerAct && G.playerAct('pet', 2.2);
  if (cat.state === 'sleep') cat.t = Math.max(cat.t, 4);
};
const catSpots = [[12.5, 25.5], [16.5, 24.8], [17.5, 21.8], [15, 26.8], [18.5, 23.5], [11.8, 22.4]];
function catJump(to, dur, next) { cat.from = { x: cat.x, y: cat.y, z: cat.z }; cat.to = to; cat.dur = dur; cat.jt = 0; cat.state = 'jump'; cat.next = next; }
export function updateCat(dt, t) {
  const b = G.catBasket; if (!b) return;
  const gy = 0.1;
  cat.t -= dt;
  const sleepY = b.y - 0.05;
  if (G.family) { const F = G.family; cat.state = 'fam'; const a = -F.t * 0.9 + 1, rad = 1.5 + Math.sin(F.t * 0.7) * 0.3, tx = F.cx + Math.cos(a) * rad, tz = F.cz + Math.sin(a) * rad, dx = tx - cat.x, dz = tz - cat.z; cat.speed = damp(cat.speed, clamp(Math.hypot(dx, dz) * 3, 0, 2.2), 5, dt); cat.h += angDiff(cat.h, Math.atan2(dx, dz)) * Math.min(1, dt * 9); cat.x += Math.sin(cat.h) * cat.speed * dt; cat.z += Math.cos(cat.h) * cat.speed * dt; cat.y = G.groundY(cat.x, cat.z) + Math.abs(Math.sin(F.t * 4.5)) * 0.2 + (F.jump > 0 ? 0.5 * Math.sin(Math.PI * Math.min(1, F.jump / 0.8)) : 0); }
  else if (cat.state === 'fam') { cat.state = 'sleep'; cat.t = rr(14, 24); }
  else if (cat.state === 'sleep') {
    cat.x = b.x; cat.z = b.z; cat.y = sleepY; cat.speed = 0;
    if (cat.t <= 0 && cat.petT <= 0) { const s = catSpots[(R() * catSpots.length) | 0]; cat.target = s; catJump({ x: b.x - 0.9, y: gy, z: b.z - 0.7 }, 0.75, 'roam'); }
  } else if (cat.state === 'jump') {
    cat.jt += dt; const k = clamp(cat.jt / cat.dur, 0, 1);
    cat.x = cat.from.x + (cat.to.x - cat.from.x) * k; cat.z = cat.from.z + (cat.to.z - cat.from.z) * k;
    cat.y = cat.from.y + (cat.to.y - cat.from.y) * k + Math.sin(k * Math.PI) * 0.6;
    cat.h += angDiff(cat.h, Math.atan2(cat.to.x - cat.from.x, cat.to.z - cat.from.z)) * Math.min(1, dt * 10);
    cat.speed = 2;
    if (k >= 1) {
      if (cat.next === 'roam') { cat.state = 'roam'; cat.stops = 2 + ((R() * 3) | 0); cat.t = 0; cat.pause = 0; }
      else { cat.state = 'sleep'; cat.t = rr(14, 24); }
    }
  } else if (cat.state === 'roam') {
    if (cat.pause > 0) { cat.pause -= dt; cat.speed = damp(cat.speed, 0, 8, dt); }
    else {
      const tg = cat.target || catSpots[0]; const dx = tg[0] - cat.x, dz = tg[1] - cat.z, d = Math.hypot(dx, dz);
      if (d < 0.25) {
        cat.stops--; cat.pause = rr(1.2, 2.5);
        if (cat.stops <= 0) { cat.state = 'return'; } else cat.target = catSpots[(R() * catSpots.length) | 0];
      } else { cat.h += angDiff(cat.h, Math.atan2(dx, dz)) * Math.min(1, dt * 8); cat.speed = damp(cat.speed, 1.1, 5, dt); cat.x += Math.sin(cat.h) * cat.speed * dt; cat.z += Math.cos(cat.h) * cat.speed * dt; }
    }
    cat.y = gy;
    const p = { x: cat.x, z: cat.z }; resolve(p, 0.2, 0); cat.x = p.x; cat.z = p.z;
  } else if (cat.state === 'return') {
    const tx = b.x - 0.9, tz = b.z - 0.7; const dx = tx - cat.x, dz = tz - cat.z, d = Math.hypot(dx, dz);
    if (d < 0.2) { catJump({ x: b.x, y: sleepY, z: b.z }, 0.7, 'sleep'); }
    else { cat.h += angDiff(cat.h, Math.atan2(dx, dz)) * Math.min(1, dt * 8); cat.speed = damp(cat.speed, 1.3, 5, dt); cat.x += Math.sin(cat.h) * cat.speed * dt; cat.z += Math.cos(cat.h) * cat.speed * dt; }
    cat.y = gy;
  }
  if (cat.petT > 0) cat.petT -= dt;
  cat.ph += dt * (3 + cat.speed * 6);
  const walking = cat.state === 'roam' || cat.state === 'return' || cat.state === 'fam';
  const k = walking ? clamp(cat.speed, 0, 1.3) : 0, s = Math.sin(cat.ph);
  cat.legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3 ? s : -s) * 0.8 * k);
  const sleeping = cat.state === 'sleep';
  // curled-up pose in the basket
  const curl = sleeping ? 1 : 0; cat.curl = damp(cat.curl ?? 0, curl, 8, dt);
  cat.body.scale.set(1 + cat.curl * 0.2, 1 - cat.curl * 0.35 + Math.sin(t * 1.8) * 0.02 * cat.curl, 1 - cat.curl * 0.35);
  cat.head.position.set(0.0 - cat.curl * 0.14, 0.27 - cat.curl * 0.11, 0.24 - cat.curl * 0.2); cat.head.rotation.y = cat.curl * 0.7; cat.head.rotation.x = cat.curl * 0.3;
  cat.tail.rotation.z = Math.sin(t * 2.6) * (0.3 + (cat.petT > 0 ? 0.4 : 0)) + cat.curl * 1.0; cat.tail2.rotation.z = Math.sin(t * 3.2 + 1) * 0.3;
  cat.g.position.set(cat.x, cat.y, cat.z); cat.g.rotation.y = sleeping ? 0.6 : cat.h;
}

// ---------- Birds ----------
export const birds = [];
function makeBird(kind) {
  const g = GRP();
  const cfg = {
    parrot: { body: '#58cf6a', belly: '#9be88f', beak: '#ff4d4d', tail: '#2f9e50', wing: '#2f9e50', tip: '#ffd23d', size: 1.0, tailLen: 0.3 },
    macaw: { body: '#ff4f5e', belly: '#ff8a8a', beak: '#f5f0e6', tail: '#2d7fe0', wing: '#2d7fe0', tip: '#ffd23d', size: 1.15, tailLen: 0.36 },
    love: { body: '#8fdc5a', belly: '#c8f08a', beak: '#ff8a5c', tail: '#4fb64a', wing: '#4fb64a', tip: '#35a0e8', size: 0.6, tailLen: 0.12, face: '#ff9a5c' },
    sparrow: { body: '#9c7a58', belly: '#e7dac9', beak: '#7a5a3a', tail: '#6f573f', wing: '#7b5d40', tip: '#4f3d2c', size: 0.5, tailLen: 0.1 },
  }[kind];
  const body = GRP(0, 0, 0, g);
  SP(0.1, M(cfg.body), 0, 0, 0, body, true, 0.9, 0.85, 1.4); SP(0.07, M(cfg.belly), 0, -0.025, 0.05, body, false, 0.9, 0.8, 1.3);
  const head = GRP(0, 0.07, 0.12, body); SP(0.07, M(cfg.face || cfg.body), 0, 0, 0, head, true);
  SP(0.012, M('#111'), -0.04, 0.015, 0.045, head); SP(0.012, M('#111'), 0.04, 0.015, 0.045, head);
  const beak = mk(new THREE.ConeGeometry(0.025, 0.06, 6), M(cfg.beak), 0, -0.01, 0.085, head); beak.rotation.x = Math.PI / 2;
  const tail = B(0.06, 0.02, cfg.tailLen, M(cfg.tail), 0, 0.0, -0.13 - cfg.tailLen / 2, body, true); tail.rotation.x = 0.15;
  const wings = [-1, 1].map(sx => { const w = GRP(sx * 0.07, 0.03, 0.0, body); B(0.16, 0.012, 0.13, M(cfg.wing), sx * 0.08, 0, -0.02, w); B(0.07, 0.012, 0.05, M(cfg.tip), sx * 0.15, 0, -0.04, w); return w; });
  g.scale.setScalar(cfg.size);
  return { g, body, head, wings, tail, kind };
}

function buildNests() {
  const twig = M('#7a5836'), twig2 = M('#9b7547'), leaf = M('#6fbf62'), egg = M('#bfe6f2');
  const idxs = [0, 3, 1, 4, 2]; G.nests = [];
  idxs.forEach((pi, i) => {
    const p = G.perches[pi], g = GRP(p[0], p[1] - 0.08, p[2], G.scene);
    const bowl = mk(new THREE.TorusGeometry(0.27, 0.075, 8, 24), twig, 0, 0.06, 0, g, true); bowl.rotation.x = Math.PI / 2;
    const b2 = mk(new THREE.TorusGeometry(0.22, 0.06, 8, 22), twig2, 0, 0.0, 0, g); b2.rotation.x = Math.PI / 2;
    SP(0.27, twig2, 0, -0.04, 0, g, true, 1, 0.45, 1, 14);
    for (let k = 0; k < 9; k++) { const a = k * 0.7; const t = CY(0.012, 0.012, 0.5, k % 2 ? twig : twig2, Math.cos(a) * 0.27, 0.08 + (k % 3) * 0.03, Math.sin(a) * 0.27, g, false, 4); t.rotation.set(Math.sin(a) * 1.4, 0, Math.cos(a) * 1.4); }
    for (let k = 0; k < 3; k++) SP(0.04, egg, (k - 1) * 0.07, 0.07, ((k + 1) % 2) * 0.05, g, false, 1, 1.25, 1, 8);
    SP(0.05, leaf, 0.3, 0.1, 0.1, g, false, 1.6, 0.2, 1, 6);
    G.nests.push({ x: p[0], y: p[1], z: p[2], perch: pi });
  });
}
export function buildBirds() {
  ['parrot', 'macaw', 'love', 'love', 'sparrow'].forEach((k, i) => {
    const b = makeBird(k); G.scene.add(b.g);
    const p = G.perches[(i * 3) % G.perches.length];
    const o = { ...b, x: p[0], y: p[1], z: p[2], state: 'perch', t: rr(1, 6), from: null, to: null, jt: 0, dur: 1, h: R() * 6, ph: R() * 6, idx: i, perch: (i * 3) % G.perches.length };
    o.nestPerch = [0, 3, 1, 4, 2][i]; birds.push(o); b.g.position.set(o.x, o.y, o.z);
  });
  buildNests();
}
export function updateBirds(dt, t) {
  const calm = G.dark > 0.75 || (G.rainAmt || 0) > 0.12, rain = (G.rainAmt || 0) > 0.3;
  birds.forEach(o => {
    o.t -= dt;
    if (G.family) {
      const F = G.family, a = F.t * (0.8 + o.idx * 0.1) + o.idx * 1.3, rad = 3.0 + o.idx * 0.4, tx = F.cx + Math.cos(a) * rad, tz = F.cz + Math.sin(a) * rad, ty = G.groundY(tx, tz) + 3.0 + o.idx * 0.35 + Math.sin(F.t * 1.5 + o.idx) * 0.4 + (F.jump > 0 ? 0.8 : 0);
      if (o.state !== 'fam') { o.state = 'fam'; }
      const px = o.x, pz = o.z; o.x = damp(o.x, tx, 2.5, dt); o.z = damp(o.z, tz, 2.5, dt); o.y = damp(o.y, ty, 2.5, dt); o.h = Math.atan2(o.x - px, o.z - pz);
      const f = Math.sin(t * 24 + o.idx) * 0.9; o.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * f; }); o.body.rotation.x = -0.2;
      o.g.position.set(o.x, o.y, o.z); o.g.rotation.y = o.h; return;
    } else if (o.state === 'fam') { const p = G.perches[o.perch]; o.from = { x: o.x, y: o.y, z: o.z }; o.to = { x: p[0], y: p[1], z: p[2] }; o.dur = 2.8; o.jt = 0; o.state = 'fly'; }
    if (o.state === 'perch' && rain && o.perch !== o.nestPerch) { const p = G.perches[o.nestPerch]; o.perch = o.nestPerch; o.from = { x: o.x, y: o.y, z: o.z }; o.to = { x: p[0], y: p[1] - 0.02, z: p[2] }; o.dur = clamp(Math.hypot(o.to.x - o.x, o.to.z - o.z, o.to.y - o.y) / 4.5, 1.2, 6); o.jt = 0; o.state = 'fly'; }
    const nested = o.state === 'perch' && o.perch === o.nestPerch && (G.rainAmt || 0) > 0.15; o.nk = damp(o.nk || 0, nested ? 1 : 0, 4, dt);
    if (o.state === 'perch') {
      o.head.rotation.y = Math.sin(t * 1.3 + o.idx * 2) * 0.5 * (o.t > 0 ? 1 : 0.2); o.head.rotation.x = Math.sin(t * 7 + o.idx) * 0.1;
      o.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 0.2; });
      if (o.t <= 0 && !calm) {
        let n; do { n = (R() * G.perches.length) | 0; } while (n === o.perch);
        const p = G.perches[n]; o.perch = n;
        o.from = { x: o.x, y: o.y, z: o.z }; o.to = { x: p[0], y: p[1], z: p[2] }; const d = Math.hypot(o.to.x - o.x, o.to.z - o.z, o.to.y - o.y); o.dur = clamp(d / 4.5, 1.2, 6); o.jt = 0; o.state = 'fly';
      } else if (o.t <= 0) o.t = rr(3, 8);
    } else {
      o.jt += dt; const k = clamp(o.jt / o.dur, 0, 1); const e = k * k * (3 - 2 * k);
      const arc = Math.sin(k * Math.PI) * Math.min(3, o.dur * 0.8);
      o.x = o.from.x + (o.to.x - o.from.x) * e + Math.sin(k * 6 + o.idx) * 0.4 * Math.sin(k * Math.PI); o.z = o.from.z + (o.to.z - o.from.z) * e; o.y = o.from.y + (o.to.y - o.from.y) * e + arc;
      o.h += angDiff(o.h, Math.atan2(o.to.x - o.from.x, o.to.z - o.from.z)) * Math.min(1, dt * 6);
      const f = Math.sin(t * 28 + o.idx) * 0.9;
      o.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * f; });
      o.body.rotation.x = -0.25;
      if (k >= 1) { o.state = 'perch'; o.t = rr(5, 12); o.body.rotation.x = 0; }
    }
    o.body.scale.set(1 + 0.1 * o.nk, 1 - 0.18 * o.nk, 1 + 0.05 * o.nk); o.g.position.set(o.x, o.y - 0.07 * o.nk + (o.state === 'perch' ? Math.abs(Math.sin(t * 2 + o.idx)) * 0.01 * (1 - o.nk) : 0), o.z); o.g.rotation.y = o.h;
  });
}

// ---------- Butterflies ----------
const flies = [];
export function buildButterflies() {
  const cols = ['#ffb3d9', '#ffe27a', '#b9e5ff', '#d9b8ff', '#ffc999', '#fff'];
  for (let i = 0; i < 16; i++) {
    const g = GRP(); const c = cols[i % cols.length];
    const wm = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false });
    const w1 = GRP(0, 0, 0, g), w2 = GRP(0, 0, 0, g);
    const geo = new THREE.CircleGeometry(0.07, 8); geo.scale(1, 0.85, 1);
    const a = new THREE.Mesh(geo, wm), b = new THREE.Mesh(geo, wm); a.position.x = 0.07; b.position.x = -0.07; a.rotation.x = -Math.PI / 2; b.rotation.x = -Math.PI / 2; w1.add(a); w2.add(b);
    const bd = CAP(0.01, 0.06, M('#4a3a3a'), 0, 0, 0, g); bd.rotation.x = Math.PI / 2;
    G.scene.add(g);
    const spot = G.flowerSpots[i % G.flowerSpots.length];
    flies.push({ g, w1, w2, cx: spot[0], cz: spot[1], ph: R() * 10, a: rr(0.4, 0.9), b: rr(0.5, 1.0), r: rr(1.5, 3.2), y: rr(0.5, 1.7), spot: i % G.flowerSpots.length });
  }
}
export function updateButterflies(dt, t) {
  const show = (G.dark < 0.7 && !G.raining) || !!G.family;
  flies.forEach((o, i) => {
    o.g.visible = show; if (!show) return;
    if (G.family) { o.cx = G.family.cx; o.cz = G.family.cz; }
    if (!G.family && ((t * 0.05 + o.ph) % 1) < 0.003) { const s = G.flowerSpots[(R() * G.flowerSpots.length) | 0]; o.cx = s[0]; o.cz = s[1]; }
    const x = o.cx + Math.sin(t * o.a + o.ph) * o.r, z = o.cz + Math.cos(t * o.b + o.ph * 1.3) * o.r, y = o.y + Math.sin(t * 1.7 + o.ph) * 0.35 + 0.0;
    const px = o.g.position.x, pz = o.g.position.z;
    o.g.position.x = damp(px, x, 1.5, dt); o.g.position.z = damp(pz, z, 1.5, dt); o.g.position.y = y + G.groundY(x, z);
    o.g.rotation.y = Math.atan2(o.g.position.x - px, o.g.position.z - pz);
    const f = Math.sin(t * 22 + o.ph) * 0.9; o.w1.rotation.z = -0.3 - Math.abs(f); o.w2.rotation.z = 0.3 + Math.abs(f);
  });
}
