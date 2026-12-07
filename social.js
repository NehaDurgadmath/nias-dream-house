import { THREE, G, M, B, CY, SP, GRP, glass, colBox, colCirc, addInteract, addLamp } from './util.js';
import { makePerson } from './people.js';
import { findPlace } from './gps.js';
import { burstHearts } from './animals.js';
import { sfx } from './sfx.js';

// ---- neighbours next door (they greet you and offer cake / cookies) + your two besties who show up at plans ----
const NEIGH = [
  { id: 'priya', cx: -14, cz: 38, wall: '#ffe3ec', roof: '#c98fa3', door: '#8fd3c4', who: [
    { name: 'Priya Aunty', f: true, outfit: 6, hs: 3, hair: '#8a8a92', skin: '#d9a77c', dx: 4.6, dz: 14.2, line: ['Hello Nia beta! 🌸 Lovely day, na?', 'Nia! Come, come — I made something for you 🍰'], offer: ['Eggless chocolate cake 🍰', 'Fresh kaju katli 🍬'] } ] },
  { id: 'fern', cx: 64, cz: 38, wall: '#e4f1ff', roof: '#8fa9d6', door: '#ffb7c8', who: [
    { name: 'Mrs. Fernandez', f: true, outfit: 5, hs: 4, hair: '#c9c9cf', skin: '#f0c6a0', dx: -2.6, dz: 14.0, line: ['Hello dear Nia! 🥰 Such a pretty day!', 'Nia, sweetheart! Do you want some cookies? 🍪'], offer: ['Warm eggless cookies 🍪', 'Eggless carrot cake 🥕🍰'] },
    { name: 'Mr. Fernandez', f: false, hair: '#d8d8dc', skin: '#e9b98d', dx: 0.8, dz: 14.6, line: ['Good morning, young lady! 👋', 'Nice to see you, Nia! Wife made too many cookies again 😄'], offer: ['Butter-free shortbread 🍪', 'Cardamom tea cake ☕'] } ] },
];
const pk = (a) => a[(Math.random() * a.length) | 0];
const OFFER_THX = ['Yum!! So delicious 😋', 'Mmm, this is the best! 🥰', 'Thank you so much, it’s heavenly ✨'];

function gableMesh(D, rise, mat) {
  const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.4, 0); sh.lineTo(D / 2 + 0.4, 0); sh.lineTo(0, rise + 0.08); sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }), mat); m.rotation.y = Math.PI / 2; m.castShadow = true; return m;
}
function house(N) {
  const g = GRP(0, 0, 0, G.scene); const W = 12, D = 9, H = 3.4, cx = N.cx, cz = N.cz, x0 = cx - W / 2, x1 = cx + W / 2, z0 = cz - D / 2, z1 = cz + D / 2;
  const wallM = M(N.wall), roofM = M(N.roof), white = M('#ffffff'), cream = M('#f5ece2');
  B(W + 0.4, 0.3, D + 0.4, M('#eadfd3'), cx, 0.15, cz, g, true); B(W, H, D, wallM, cx, 0.3 + H / 2, cz, g, true);
  const rise = 2.1, run = D / 2 + 0.55, ang = Math.atan2(rise, run), len = Math.hypot(rise, run) + 0.1;
  for (const s of [-1, 1]) { const sl = B(W + 0.9, 0.22, len, roofM, cx, 0.3 + H + rise / 2 + 0.02, cz + s * run / 2, g, true); sl.rotation.x = s * ang; }
  for (const x of [x0 - 0.02, x1 - 0.14]) { const gm = gableMesh(D, rise, wallM); gm.position.set(x, 0.3 + H, cz); g.add(gm); }
  B(0.7, 2.0, 0.7, M('#c98a78'), x0 + 2.2, 0.3 + H + rise + 0.1, cz + 0.3, g, true);
  // front: door, porch, windows
  B(1.2, 2.15, 0.14, M(N.door), cx, 0.3 + 1.08, z1 + 0.08, g); B(0.08, 0.2, 0.1, M('#d6a84a'), cx + 0.4, 1.4, z1 + 0.18, g);
  B(3.0, 0.18, 1.8, cream, cx, 0.24, z1 + 0.95, g, true); B(3.4, 0.14, 2.1, roofM, cx, 2.78, z1 + 1.0, g, true);
  [-1.5, 1.5].forEach((s) => B(0.14, 2.5, 0.14, white, cx + s, 1.5, z1 + 1.75, g, true));
  [-3.6, 3.6].forEach((s) => { B(1.9, 1.4, 0.12, white, cx + s, 2.0, z1 + 0.04, g); B(1.7, 1.2, 0.14, glass('#bfe4ff', 0.55), cx + s, 2.0, z1 + 0.06, g); B(0.07, 1.2, 0.16, white, cx + s, 2.0, z1 + 0.07, g); B(2.1, 0.12, 0.3, M(N.roof), cx + s, 1.25, z1 + 0.15, g); });
  [-2.8, 2.8].forEach((s) => B(0.14, 1.2, 0.14, white, cx + s * 1, 1.0, z1 - 0, g));
  B(1.5, 0.04, 22, M('#e7d8c9'), cx, 0.04, z1 + 11.3, g);
  addLamp(cx + 1.3, 2.6, z1 + 1.5, '#ffe2b0', 12, 10, 'porch'); colBox(x0, z0, x1, z1 + 0.15);
  // fence + gate gap, mailbox, flowers, trees
  const fz = 55.0, fx0 = x0 - 3.2, fx1 = x1 + 3.2, wood = M('#ffffff');
  const rail = (a, b, zz) => { B(b - a, 0.07, 0.06, wood, (a + b) / 2, 0.38, zz, g); B(b - a, 0.07, 0.06, wood, (a + b) / 2, 0.72, zz, g); for (let x = a; x <= b; x += 1.0) B(0.1, 0.9, 0.08, wood, x, 0.45, zz, g); };
  rail(fx0, cx - 1.3, fz); rail(cx + 1.3, fx1, fz);
  for (const x of [fx0, fx1]) { B(0.07, 0.07, fz - 31, wood, x, 0.38, (fz + 31) / 2, g); B(0.07, 0.07, fz - 31, wood, x, 0.72, (fz + 31) / 2, g); for (let z = 31; z <= fz; z += 1.3) B(0.1, 0.9, 0.08, wood, x, 0.45, z, g); }
  colBox(fx0, fz - 0.1, cx - 1.3, fz + 0.1); colBox(cx + 1.3, fz - 0.1, fx1, fz + 0.1);
  B(0.4, 0.3, 0.5, M('#ff9fbf'), cx + 2.0, 1.0, fz + 0.2, g, true); B(0.08, 0.9, 0.08, M('#555'), cx + 2.0, 0.45, fz + 0.2, g);
  const fl = ['#ff7eb6', '#ffd05a', '#ffffff', '#c6a2ff', '#ff9a6b'];
  for (let i = 0; i < 18; i++) { const a = i / 18; const x = cx + (i % 2 ? 1.3 : -1.3) + (i % 3 - 1) * 0.3, z = z1 + 3 + a * 10; CY(0.02, 0.02, 0.34, M('#4fa352'), x, 0.17, z, g); SP(0.12, M(fl[i % 5]), x, 0.42, z, g); }
  [[x0 - 1.6, z0 + 4.5], [x1 + 1.8, z0 + 6.5], [cx - 4.5, 50], [cx + 5, 47]].forEach(([x, z], i) => { CY(0.18, 0.26, 2.0, M('#8a6246'), x, 1.0, z, g, true, 8); const c = M(i % 2 ? '#7fcf8c' : '#92d99a'); SP(1.5, c, x, 3.1, z, g, true); SP(1.0, c, x + 0.7, 3.7, z - 0.4, g, true); colCirc(x, z, 0.35); });
  return g;
}

export function buildSocial() {
  G.neighbours = [];
  NEIGH.forEach((N) => {
    house(N);
    N.who.forEach((w) => {
      const p = makePerson({ female: w.f, scale: w.f ? 0.92 : 0.99, skin: w.skin, hair: w.hair, outfit: w.f ? w.outfit : null, hairStyle: w.hs ?? 0 });
      if (w.f) p.applyOutfit(w.outfit); else p.setMale({ top: '#a9c4e0', pants: '#6b6358', shoes: '#4a4036' });
      const x = N.cx + w.dx, z = N.cz + w.dz; p.root.position.set(x, 0, z); p.root.rotation.y = 0; p.root.visible = false; G.scene.add(p.root);
      const n = { ...w, p, x, z, y: 0, id: N.id, cool: 0, wave: 0, offers: w.offer, said: false };
      G.neighbours.push(n);
      addInteract({ x, z, r: 2.8, label: () => 'Chat with ' + n.name + ' 💬', act: () => chat(n) });
    });
  });
  function chat(n) {
    if (G.modalOpen) return; n.wave = 3; n.p.smile = 1; const [a, b] = n.offers;
    G.modal({ icon: n.f ? '👩' : '👨', title: n.name, body: pk(n.line) + '<br><br><b>Would you like some?</b>', buttons: [
      { t: a, fn: () => eat(n, a) }, { t: b, fn: () => eat(n, b) }, { t: 'No thank you 🙏', alt: true, fn: () => { G.toast(n.name + ': “Anytime, dear! 🌸”', 2600); } },
    ] });
  }
  function eat(n, what) {
    const P = G.player; G.faceTo(n.x, n.z); G.playerAct('drink', 2.6); sfx('gulp'); n.wave = 2.2;
    setTimeout(() => { G.toast(pk(OFFER_THX) + '  (' + what + ')', 3000); burstHearts(P.x, 1.9, P.z, 5); sfx('ting'); G.say(n, 'Enjoy, dear! 😊', 2400); }, 1400);
  }
  // wake / face / greet
  const pt = new THREE.Vector3();
  G.upd.push((dt, t) => {
    if (!G.started) return; const P = G.player;
    for (const n of G.neighbours) {
      const d = Math.hypot(n.x - P.x, n.z - P.z), on = d < 38; if (n.p.root.visible !== on) n.p.root.visible = on; if (!on) continue;
      n.cool -= dt; n.wave -= dt;
      const tx = Math.atan2(P.x - n.x, P.z - n.z), ry = n.p.root.rotation.y; let da = ((tx - ry) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; if (d > 14) da = (0 - ry) * 0.2; n.p.root.rotation.y += da * Math.min(1, dt * 3);
      n.p.lookTarget = d < 14 ? { x: P.x, y: 1.5, z: P.z } : null; n.p.smile = 1; n.p.speed = 0;
      if (n.wave > 0) { n.p.armMode = 'wave'; n.p.arm = Math.min(1, (n.p.arm || 0) + dt * 4); } else { if (n.p.armMode === 'wave') n.p.armMode = 'none'; n.p.arm = Math.max(0, (n.p.arm || 0) - dt * 4); }
      if (d < 9 && n.cool <= 0 && !G.cs && !G.menuOpen) { n.cool = 75; n.wave = 2.6; G.say(n, pk(n.line), 3800); if (!G.neighTip) { G.neighTip = 1; setTimeout(() => G.toast('🍰 Press the action button near a neighbour to chat', 3400), 2400); } }
      if (d > 20) n.cool = Math.min(n.cool, 0);
      n.p.update(dt, t);
    }
  });

}

// ================= besties: they meet you at the plans from Girl Gang =================
export function initBesties() {
  const mk = (o) => { const p = makePerson({ female: true, scale: 0.93, skin: o.skin, hair: o.hair, outfit: o.outfit, hairStyle: o.hs }); p.applyOutfit(o.outfit); p.root.visible = false; G.scene.add(p.root); return { p, x: 0, z: 0, y: 0, name: o.name, tx: 0, tz: 0, state: 'off', t: 0 }; };
  const b1 = mk({ name: 'Bestie 1', skin: '#d9a77c', hair: '#2a1a14', outfit: 1, hs: 1 }), b2 = mk({ name: 'Bestie 2', skin: '#f2c9a6', hair: '#6b3f2a', outfit: 3, hs: 2 });
  const girls = [b1, b2]; G.besties = girls; let pend = null, H = null;
  G.gps.arrived.push((pl) => {
    const plan = (G.save.plans || []).find((p) => p.place === pl.id && p.st === 'going'); if (plan) pend = { pl, plan };
  });
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function start(pd) {
    const P = G.player, pl = pd.pl; H = { pl, plan: pd.plan, st: 'come', t: 0, saved: null };
    const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = Math.cos(P.h), rz = -Math.sin(P.h);
    girls.forEach((b, i) => { const s = i ? 1 : -1; b.x = P.x + fx * 12 + rx * s * 5; b.z = P.z + fz * 12 + rz * s * 5; b.tx = P.x + fx * 2.1 + rx * s * 1.15; b.tz = P.z + fz * 2.1 + rz * s * 1.15; b.state = 'run'; b.t = 0; b.p.root.visible = true; });
    G.say(b1, 'NIAAAA!! 💖💖', 2600); G.toast('💖 Your girls are here!', 2800); sfx('cheer');
  }
  function finishSeq() {
    const plan = H.plan, pl = H.pl;
    const pay = Math.round((60 + Math.random() * 240)) * 1000;
    G.modal({ icon: '💖', title: 'Girl Gang at ' + pl.name, body: 'Bestie 1 &amp; Bestie 2 are SO happy you came!<br>Treat the girls today?', buttons: [
      { t: 'Treat everyone 💸 ' + G.money.fmt(pay), fn: () => { if (!G.money.spend(pay, 'Treated the girls at ' + pl.name + ' 💖')) return; end('Best day ever!! You’re the best, Nia 😭💖', true); } },
      { t: 'Split the bill 🧾', alt: true, fn: () => { G.money.spend(Math.round(pay / 3), 'Split the bill 🧾'); end('Okay okay, fair 😂 love you!', false); } },
    ] });
  }
  function end(line, gen) {
    const plan = H.plan; plan.st = 'done'; G.phone.say('gg', 'b1', gen ? 'That was SO fun!! Thank you for today 💖' : 'Best plan ever, let’s do it again soon 💕'); G.phone.say('gg', 'b2', 'Love you girls 🫶 sending the photos!');
    G.say(b1, line, 3400); burstHearts(G.player.x, 1.9, G.player.z, 8); sfx('cheer');
    girls.forEach((b, i) => { b.state = 'leave'; b.t = 0; b.p.armMode = 'wave'; b.wave = 2; });
    G.persist(); H.st = 'bye'; H.t = 0;
  }
  const clearDist = (x, z, a, max) => {
    for (let d = 0.4; d <= max; d += 0.3) { const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      for (const c of G.cols0) { if (c.off) continue; if (c.r !== undefined) { if (Math.hypot(px - c.x, pz - c.z) < c.r + 0.25) return d - 0.3; } else if (px > c.x0 - 0.25 && px < c.x1 + 0.25 && pz > c.z0 - 0.25 && pz < c.z1 + 0.25) return d - 0.3; } }
    return max;
  };
  function selfie() {
    const P = G.player; H.st = 'selfie'; H.t = 0; G.menuOpen = true;
    // find the open side to put the camera on (so nobody hides behind a wall)
    let best = 0, bd = -1; for (let k = 0; k < 8; k++) { const a = P.h + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4; const d = clearDist(P.x, P.z, a, 4.2) - Math.abs(Math.cos((a - P.h) / 2)) * 0.01; if (d > bd + 0.05) { bd = d; best = a; } }
    const ca = best, cd = Math.max(2.4, Math.min(4.0, bd)), cx = P.x + Math.sin(ca) * cd, cz = P.z + Math.cos(ca) * cd, nh = ca + Math.PI;   // everyone turns toward the camera
    const lx = Math.cos(ca), lz = -Math.sin(ca), sp = Math.min(1.15, Math.max(0.7, clearDist(P.x, P.z, Math.atan2(lx, lz), 1.3) - 0.2), Math.max(0.7, clearDist(P.x, P.z, Math.atan2(-lx, -lz), 1.3) - 0.2));
    girls.forEach((b, i) => { const s = i ? 1 : -1; b.tx = P.x + lx * s * sp; b.tz = P.z + lz * s * sp; b.state = 'run'; b.pose = true; b.faceRot = ca; b.p.lookTarget = null; });
    P.h = ca; G.playerAct('wave', 4.5); G.girl.smile = 1;
    let shot = false, T = 0; G.say(b2, 'Group selfie!! 📸 Everyone squeeze in!!', 2600);
    G.camOverride = (c, dt) => {
      T += dt; c.position.set(cx, 1.5, cz); c.lookAt(P.x, 1.2, P.z); if (Math.abs(c.fov - 52) > 0.1) { c.fov = 52; c.updateProjectionMatrix(); }
      if (T > 2.2 && !shot) { shot = true; G.phone.snap('Girl Gang selfie 💖', false); burstHearts(P.x, 1.9, P.z, 6); }
      if (T > 3.4) { G.camOverride = null; c.fov = 65; c.updateProjectionMatrix(); G.menuOpen = false; G.camReset && G.camReset(); girls.forEach((b) => { b.pose = false; b.state = 'stand'; }); H.st = 'talk'; finishSeq(); }
    };
  }
  G.upd.push((dt, t) => {
    if (!G.started) return; const P = G.player;
    if (pend && !G.cs && !G.menuOpen && !G.modalOpen && P.lvl === 0 && near(P, pend.pl) < 24 && !H) { const pd = pend; pend = null; start(pd); }
    for (const b of girls) {
      if (b.state === 'off') continue; b.t += dt; const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
      if (b.state === 'run') { const sp = Math.min(5.2, 1.5 + d * 1.2), st = Math.min(d, sp * dt); if (d > 0.05) { b.x += dx / d * st; b.z += dz / d * st; b.p.root.rotation.y += (((Math.atan2(dx, dz) - b.p.root.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416) * Math.min(1, dt * 9); } b.p.speed = d > 0.1 ? sp * 0.7 : 0; if (d < 0.12) { b.state = b.pose ? 'pose' : 'stand'; b.p.speed = 0; b.wave = 2; } }
      else if (b.state === 'pose') { b.p.speed = 0; b.p.root.rotation.y += (((b.faceRot - b.p.root.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416) * Math.min(1, dt * 8); b.wave = 2; }
      else if (b.state === 'stand') { b.p.speed = 0; const a = Math.atan2(P.x - b.x, P.z - b.z); b.p.root.rotation.y += (((a - b.p.root.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416) * Math.min(1, dt * 6); b.p.lookTarget = { x: P.x, y: 1.5, z: P.z }; }
      else if (b.state === 'leave') { b.p.lookTarget = null; b.tx = b.x + 40; b.tz = b.z + (b === b1 ? -6 : 6); const ex = b.tx - b.x, ez = b.tz - b.z, e = Math.hypot(ex, ez); b.x += ex / e * 2.7 * dt; b.z += ez / e * 2.7 * dt; b.p.speed = 2.3; b.p.root.rotation.y += (((Math.atan2(ex, ez) - b.p.root.rotation.y) % 6.2832 + 9.4248) % 6.2832 - 3.1416) * Math.min(1, dt * 6); if (b.t > 1.6 && b.wave > 0) b.wave = 0; if (b.t > 9) { b.state = 'off'; b.p.root.visible = false; } }
      b.wave -= dt; if (b.wave > 0) { b.p.armMode = 'wave'; b.p.arm = Math.min(1, (b.p.arm || 0) + dt * 4); } else { if (b.p.armMode === 'wave') b.p.armMode = 'none'; b.p.arm = Math.max(0, (b.p.arm || 0) - dt * 4); }
      b.p.smile = 1; b.p.root.position.set(b.x, G.groundY(b.x, b.z), b.z); b.y = b.p.root.position.y; b.p.update(dt, t);
    }
    if (H) {
      H.t += dt;
      if (H.st === 'come' && girls.every((b) => b.state === 'stand')) { H.st = 'hi'; H.t = 0; G.faceTo(b1.x, b1.z); G.say(b2, 'You look amazing!! 😍', 2600); }
      else if (H.st === 'hi' && H.t > 2.4) { H.st = 'wait'; G.modal({ icon: '💖', title: 'Girl Gang is here!', body: 'Bestie 1 &amp; Bestie 2 met you at <b>' + H.pl.name + '</b> ' + (H.pl.emoji || '') + '<br>Let’s make a memory!', buttons: [{ t: 'Group selfie 📸', fn: () => selfie() }] }); }
      else if (H.st === 'bye' && H.t > 10) { H = null; }
    }
  });
}
