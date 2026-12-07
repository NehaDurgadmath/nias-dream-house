import { THREE, G, M, MT, B, RB, CY, SP, PLN, GRP, mk, TX, rep, ctex, lampMat, colBox, colRect, colCirc, addLamp, addRoof, addInteract, clamp, damp, glass } from './util.js';
import { wall } from './walls.js';
import { HIP } from './people.js';
import { bf } from './npc.js';
import { musicStart, sfx } from './sfx.js';
import { burstHearts } from './animals.js';
import { LAY } from './world.js';

export const GYM = LAY.gym;
const FY = 0.1;
const inGym = (x, z) => x > GYM.x0 && x < GYM.x1 && z > GYM.z0 && z < GYM.z1;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function dumbbell(col, s = 1) {
  const g = new THREE.Group(); const m = M(col, { type: 'phong', shininess: 60 }), steel = M('#c9ced6', { type: 'phong', shininess: 90 });
  CY(0.012 * s, 0.012 * s, 0.17 * s, steel, 0, 0, 0, g, false, 8).rotation.z = Math.PI / 2;
  [-1, 1].forEach((sd) => { const w = CY(0.05 * s, 0.05 * s, 0.05 * s, m, sd * 0.1 * s, 0, 0, g, false, 6); w.rotation.z = Math.PI / 2; CY(0.036 * s, 0.036 * s, 0.03 * s, m, sd * 0.135 * s, 0, 0, g, false, 6).rotation.z = Math.PI / 2; });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}

export function buildGym() {
  const S = G.scene, { x0, x1, z0, z1 } = GYM, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  const g0 = G.groundY; G.groundY = (x, z) => (inGym(x, z) ? FY : g0(x, z));
  const gy = GRP(0, FY, 0, S);
  // plinth + floor
  B(W + 0.4, 0.1, D + 0.4, M('#efe1d6'), cx, 0.05, cz, S, true);
  PLN(W, D, MT(rep(TX.checker('#5b5b72', '#66667f', 6), W / 1.6, D / 1.6)), cx, FY + 0.003, cz, S);
  // walls
  const inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
  const o = { H: 3.1, t: 0.2, y0: 0, parent: S, col: (x, z) => (inside(x, z) ? '#f0e8f7' : '#ffd3df'), edge: '#fffaf6' };
  wall('x', z0, x0, x1, [{ a: 44.0, b: 47.6, k: 'win', sill: 1.15, top: 2.4 }], o);
  wall('x', z1, x0, x1, [{ a: 44.2, b: 45.6, k: 'door', top: 2.3 }, { a: 46.9, b: 48.2, k: 'win' }], o);
  wall('z', x0, z0, z1, [{ a: 12.2, b: 14.2, k: 'win' }, { a: 16.2, b: 18.2, k: 'win' }], o);
  wall('z', x1, z0, z1, [], o);
  // walls sit on the plinth: lift a little by using the same y0? (house walls rest on 0.1 slab); roof
  const rg = G.roofGroup || S;
  B(W + 0.8, 0.2, D + 0.8, M('#ffffff'), cx, 3.3, cz, rg, true); B(W + 0.9, 0.08, D + 0.9, M('#ffd3df'), cx, 3.46, cz, rg);
  addRoof(x0 - 0.4, z0 - 0.4, x1 + 0.4, z1 + 0.4, 3.4);
  // mirror wall (east)
  const mirTex = ctex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#eaf6ff'); gr.addColorStop(0.5, '#bfe0f2'); gr.addColorStop(1, '#e4f2fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(90, 0); g.lineTo(30, h); g.lineTo(-20, h); g.fill(); g.beginPath(); g.moveTo(150, 0); g.lineTo(175, 0); g.lineTo(115, h); g.lineTo(90, h); g.fill(); });
  const mirM = M('#ffffff', { type: 'phong', shininess: 200, specular: 0xffffff }); mirM.map = mirTex;
  for (let i = 0; i < 3; i++) { B(0.03, 2.3, 3.2, mirM, x1 - 0.12, 1.3, z0 + 1.9 + i * 3.35, gy, false).position.y = 1.2; B(0.05, 2.36, 0.06, M('#ffffff'), x1 - 0.12, 1.2, z0 + 0.3 + i * 3.35, gy); }
  B(0.05, 2.36, 0.06, M('#ffffff'), x1 - 0.12, 1.2, z1 - 0.3, gy);
  B(0.05, 0.08, D - 0.5, M('#ffffff'), x1 - 0.12, 0.07, cz, gy); B(0.05, 0.1, D - 0.5, M('#ffffff'), x1 - 0.12, 2.38, cz, gy);
  // neon sign on the north wall
  { const t = ctex(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '800 40px "Trebuchet MS",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff4fa3'; g.shadowBlur = 18; g.fillStyle = '#ffd6ea'; g.fillText('NO EXCUSES ♡ JUST GLOW', w / 2, h / 2); g.shadowBlur = 0; g.fillText('NO EXCUSES ♡ JUST GLOW', w / 2, h / 2); });
    const nm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); nm.userData = { base: 0.9, gain: 0.3, col: new THREE.Color('#ffffff') }; G.lampMats.push(nm);
    const sg = mk(new THREE.PlaneGeometry(3.4, 0.85), nm, cx, 2.55, z0 + 0.12, gy); sg.rotation.y = 0; sg.position.y = 2.6 - 0.0; }
  // treadmills (face north)
  const belts = [];
  const beltTex = ctex(64, 128, (g, w, h) => { g.fillStyle = '#26262e'; g.fillRect(0, 0, w, h); g.fillStyle = '#34343f'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, w, 7); }, 1, 4);
  [44.3, 46.0].forEach((x, i) => {
    const t = GRP(x, 0, 11.9, gy); RB(0.86, 0.16, 1.95, 0.05, M('#2e2e38'), 0, 0.08, 0, t, true); const bt = beltTex.clone(); bt.needsUpdate = true; belts.push(bt);
    PLN(0.6, 1.55, MT(bt), 0, 0.172, 0.05, t);
    [-1, 1].forEach((sd) => { B(0.05, 0.9, 0.05, M('#c9ced6', { type: 'phong' }), sd * 0.38, 0.62, -0.78, t, true); B(0.07, 0.05, 1.7, M('#ff7fb4'), sd * 0.4, 0.2, 0, t); });
    RB(0.74, 0.3, 0.12, 0.04, M('#1c1c24'), 0, 1.1, -0.8, t, true); const scr = B(0.52, 0.16, 0.012, lampMat('#7fe7ff', 0.5, 0.6), 0, 1.12, -0.735, t); scr.rotation.x = -0.35;
    colRect(x, 11.9, 0.9, 1.95);
  });
  // dumbbell rack on the east wall (north corner)
  { const r = GRP(x1 - 0.55, 0, 11.7, gy); B(0.5, 0.06, 2.0, M('#2d2d36'), 0, 0.5, 0, r, true); B(0.5, 0.06, 2.0, M('#2d2d36'), 0, 0.95, 0, r, true); [-1, 1].forEach((sd) => B(0.5, 1.0, 0.06, M('#2d2d36'), 0, 0.5, sd * 1.0, r, true)); B(0.06, 1.0, 2.0, M('#2d2d36'), 0.22, 0.5, 0, r);
    const cols = ['#ff7fb4', '#b79cff', '#7fd8ff', '#ffd166', '#7ee0a8', '#ff9a8a'];
    for (let k = 0; k < 6; k++) { const d = dumbbell(cols[k], 0.8 + (k % 3) * 0.12); d.position.set(0, 0.57 + 0.058, -0.8 + k * 0.32); d.rotation.y = Math.PI / 2; r.add(d); const d2 = dumbbell(cols[(k + 2) % 6], 0.8 + (k % 3) * 0.12); d2.position.set(0, 1.02 + 0.058, -0.8 + k * 0.32); d2.rotation.y = Math.PI / 2; r.add(d2); }
    colRect(x1 - 0.55, 11.7, 0.55, 2.1); }
  // mats, ball, roller, kettlebells, bench
  const matCols = ['#ff9ec5', '#c9b6ff']; G.gymMats = [];
  [15.45, 16.6].forEach((z, i) => { const m = RB(1.85, 0.025, 0.66, 0.012, M(matCols[i]), 44.1, 0.013, z, gy); G.gymMats.push(m); });
  SP(0.3, M('#ff8fc2', { type: 'phong', shininess: 80 }), 43.2, 0.3, 19.2, gy, true); CY(0.07, 0.07, 0.6, M('#7fd8ff'), 43.8, 0.07, 19.5, gy, true, 12).rotation.z = Math.PI / 2;
  [[43.0, 11.0], [43.35, 11.5], [43.0, 12.0]].forEach(([x, z], i) => { const k = GRP(x, 0, z, gy); SP(0.14, M(['#2d2d36', '#ff7fb4', '#b79cff'][i], { type: 'phong', shininess: 60 }), 0, 0.17, 0, k, true); const h = mk(new THREE.TorusGeometry(0.08, 0.017, 6, 14, Math.PI), M('#2d2d36'), 0, 0.3, 0, k); colCirc(x, z, 0.2); });
  { const b = GRP(46.6, 0, 14.6, gy); RB(1.25, 0.1, 0.34, 0.04, M('#2d2d36'), 0, 0.42, 0, b, true); [-0.5, 0.5].forEach((sx) => B(0.06, 0.4, 0.28, M('#c9ced6', { type: 'phong' }), sx, 0.2, 0, b, true)); colRect(46.6, 14.6, 1.3, 0.4);
    const d1 = dumbbell('#ffd166', 1.0); d1.position.set(-0.3, 0.52, 0); b.add(d1); }
  // punching bag
  { const pb = GRP(47.0, 3.1, 19.0, gy); G.gymBag = pb; CY(0.008, 0.008, 1.25, M('#9aa'), 0, -0.625, 0, pb, false, 4); const bag = GRP(0, -1.25, 0, pb); CY(0.19, 0.19, 0.95, M('#e8467f', { type: 'phong', shininess: 40 }), 0, -0.5, 0, bag, true, 16); SP(0.19, M('#e8467f'), 0, -0.97, 0, bag, true, 1, 0.7, 1); SP(0.19, M('#e8467f'), 0, -0.03, 0, bag, true, 1, 0.5, 1); B(0.2, 0.2, 0.01, M('#ffd6ea'), 0, -0.5, 0.19, bag); pb.userData.bag = pb; B(0.3, 0.05, 0.3, M('#c9ced6'), 0, 0.02, 0, pb); }
  // shelf with water bottles + towels, plant, speaker
  { B(0.3, 0.05, 2.0, M('#e7c7a2'), x0 + 0.3, 1.05, 13.2, gy); for (let i = 0; i < 4; i++) { const col = ['#ff9ec5', '#b79cff', '#7fd8ff', '#ffd166'][i]; CY(0.04, 0.04, 0.24, M(col, { type: 'phong', shininess: 80 }), x0 + 0.3, 1.2, 12.5 + i * 0.35, gy, false, 10); CY(0.03, 0.03, 0.03, M('#fff'), x0 + 0.3, 1.34, 12.5 + i * 0.35, gy, false, 8); }
    B(0.3, 0.14, 0.5, M('#ffffff'), x0 + 0.3, 1.13, 14.0, gy); B(0.3, 0.12, 0.5, M('#ffd3df'), x0 + 0.3, 1.26, 14.0, gy); }
  { const p = GRP(x0 + 0.5, 0, z1 - 0.6, gy); CY(0.2, 0.15, 0.4, M('#ffffff'), 0, 0.2, 0, p, true, 12); for (let i = 0; i < 7; i++) { const a = i * 0.9, l = SP(0.14, M('#5fb85a'), Math.cos(a) * 0.14, 0.6 + (i % 3) * 0.12, Math.sin(a) * 0.14, p, false, 0.7, 1.6, 0.7, 8); } colCirc(x0 + 0.5, z1 - 0.6, 0.25); }
  // light
  B(2.2, 0.05, 0.12, lampMat('#ffe9f4', 0.5, 0.5), cx - 0.8, 3.18, 13.2, gy); B(2.2, 0.05, 0.12, lampMat('#ffe9f4', 0.5, 0.5), cx - 0.8, 3.18, 17.0, gy);
  addLamp(cx - 0.2, 2.75, 13.0, '#ffe6f2', 26, 11, 'gym'); addLamp(cx - 0.2, 2.75, 17.6, '#ffe6f2', 22, 10, 'gym');
  G.gym = { belts, bag: G.gymBag, dumb: dumbbell, enter: { x: 44.9, z: 21.8 } };
  addInteract({ x: cx - 0.3, z: cz + 0.4, r: 3.6, label: () => 'Work out together 💪', act: () => G.startScene('gym') });
  addInteract({ x: 44.9, z: 22.0, r: 1.6, label: () => 'Go in the gym 💪', act: () => { G.toast('Walk in — he’ll change into his gym clothes 💪', 2600); } });
  // trees that used to stand here moved by world.js
}

// ------------------------------------------------------------------ the workout scene
export function sceneGym(H) {
  const g = G.girl, b = bf.p, P = G.player;
  const S = { t: 0, said: {}, hT: 1.5, punch: 0, last: -9 };
  musicStart('game'); G.lampMul = 1; g.applyOutfit(8); H.caption && H.caption('Gym clothes on 💪', 2200);
  const dbG = [G.gym.dumb('#ff7fb4', 1.1), G.gym.dumb('#ff7fb4', 1.1)], dbB = [G.gym.dumb('#7fd8ff', 1.25), G.gym.dumb('#7fd8ff', 1.25)];
  const bot = [0, 1].map((i) => { const bt = new THREE.Group(); const body = CY(0.04, 0.04, 0.24, M(i ? '#b79cff' : '#ff9ec5', { type: 'phong', shininess: 80 }), 0, 0, 0, bt, false, 10); bt.visible = false; return bt; });
  dbG[0].rotation.z = dbG[1].rotation.z = dbB[0].rotation.z = dbB[1].rotation.z = 0; [dbG[0], dbB[0]].forEach((d) => (d.rotation.y = Math.PI / 2)); [dbG[1], dbB[1]].forEach((d) => (d.rotation.y = Math.PI / 2));
  g.hand.add(dbG[0]); g.handL.add(dbG[1]); b.hand.add(dbB[0]); b.handL.add(dbB[1]); [...dbG, ...dbB].forEach((d) => { H.addProp(d); d.visible = false; });
  g.hand.add(bot[0]); b.handL.add(bot[1]); bot.forEach((d) => { H.addProp(d); d.position.set(0, -0.02, 0.02); });
  const ph = (T, a, b2) => T >= a && T < b2;
  const place = (act, x, z, h) => { act.x = x; act.z = z; act.y = FY + (act.belt ? 0.17 : 0); act.h = h; };
  const sitless = (p) => { p.sit = damp(p.sit, 0, 8, 0.05); };
  const gIk = { l: H.V3(), r: H.V3() }, bIk = { l: H.V3(), r: H.V3() };
  const say = (k, who, txt, T0, ms = 3200) => { if (S.t > T0 && !S.said[k]) { S.said[k] = 1; G.say(who, txt, ms); } };
  return {
    dbg: S, kind: 'gym', dur: 62, exit: { gx: 44.5, gz: 21.9, bx: 45.7, bz: 22.0 },
    update(dt) {
      const T = S.t += dt; const bt = G.gym.belts;
      [g, b].forEach((p) => { p.sit = 0; p.armMode = 'none'; p.ik = null; p.smile = 0.8; });
      const c = Math.sin(T * 6.2), c2 = Math.sin(T * 3.1);
      dbG.forEach((d) => (d.visible = false)); dbB.forEach((d) => (d.visible = false)); bot.forEach((d) => (d.visible = false));
      if (ph(T, 0, 12)) {            // ---- treadmills
        place(P, 44.3, 12.45, Math.PI); P.y = FY + 0.18; place(bf, 46.0, 12.45, Math.PI); bf.y = FY + 0.18;
        g.speed = b.speed = 3.7; bt.forEach((t) => (t.offset.y -= dt * 1.4)); g.look = 0.1; b.look = 0.0;
        H.setOv(g, { torso: [0.12, 0, 0], head: [0.02, 0, 0] }, dt); H.setOv(b, { torso: [0.14, 0, 0], head: [0.0, 0, 0] }, dt);
        say(0, bf, 'Ready? Let’s see who lasts longer 😏', 1.2); say(1, P, 'You’re on 😤🔥', 4.5);
        if (T > 8.5) { g.openMouth = 0.3; }
      } else if (ph(T, 12, 25)) {   // ---- curls + squats facing the mirror
        g.speed = b.speed = 0; const k = 0.5 - 0.5 * Math.cos((T - 12) * 2.4);
        place(bf, 48.05, 14.6, Math.PI / 2); place(P, 48.05, 16.2, Math.PI / 2);
        dbB.forEach((d) => (d.visible = true));
        const arm = { lSh: [0.0, 0, -0.08], rSh: [0.0, 0, 0.08], lEl: [-0.15 - 1.9 * k, 0, 0], rEl: [-0.15 - 1.9 * (1 - k), 0, 0] };
        H.setOv(b, { ...arm, torso: [0, 0, 0], head: [0, 0, 0] }, dt);
        const sq = 0.5 - 0.5 * Math.cos((T - 12) * 1.7);
        H.setOv(g, { lHip: [-1.05 * sq, 0.02, 0.06], rHip: [-1.05 * sq, -0.02, -0.06], lKnee: [1.6 * sq, 0, 0], rKnee: [1.6 * sq, 0, 0], hipsY: -0.3 * sq, lSh: [-1.45 * sq - 0.15, 0, -0.12], rSh: [-1.45 * sq - 0.15, 0, 0.12], lEl: [-0.1, 0, 0], rEl: [-0.1, 0, 0], torso: [0.3 * sq, 0, 0], head: [-0.2 * sq, 0, 0] }, dt);
        say(2, bf, 'Look at you, so strong 💪😍', 12.8); say(3, P, '1… 2… 3… ugh, I’m dying 😂', 18.5);
      } else if (ph(T, 25, 36)) {   // ---- boxing: he punches, she holds the bag
        g.speed = b.speed = 0; place(bf, 45.95, 19.0, Math.PI / 2); place(P, 47.85, 19.0, -Math.PI / 2);
        const pT = (T - 25) * 2.6, ph2 = pT % 2, hit = ph2 < 1; const pr = Math.sin(clamp(ph2 % 1, 0, 1) * Math.PI);
        const side = Math.floor(pT) % 2 === 0;
        const jab = { lSh: [-1.45 * (side ? pr : 0) - 0.5, 0, -0.1], lEl: [-0.15 - (side ? 0 : 1.2) * 0.8, 0, 0], rSh: [-1.45 * (side ? 0 : pr) - 0.5, 0, 0.1], rEl: [-0.15 - (side ? 1.2 : 0) * 0.8, 0, 0] };
        H.setOv(b, { ...jab, torso: [0.08, (side ? -1 : 1) * 0.25 * pr, 0], lHip: [-0.35, 0, 0.1], rHip: [0.1, 0, -0.1], lKnee: [0.3, 0, 0], rKnee: [0.25, 0, 0], head: [0.05, 0, 0] }, dt);
        // she braces with both arms at the bag
        H.setOv(g, { lSh: [-1.1, 0.25, -0.1], rSh: [-1.1, -0.25, 0.1], lEl: [-0.6, 0, 0], rEl: [-0.6, 0, 0], torso: [0.1, 0, 0], lHip: [-0.1, 0, 0.05], rHip: [0.05, 0, -0.05], lKnee: [0.2, 0, 0], rKnee: [0.2, 0, 0], head: [0.0, 0, 0] }, dt);
        const bg = G.gym.bag.userData.bag; const imp = Math.floor(pT) !== S.lastHit && pr > 0.9; if (imp) { S.lastHit = Math.floor(pT); S.punch = 1; sfx('pop'); }
        S.punch = Math.max(0, S.punch - dt * 2.2); bg.rotation.z = -Math.sin((T - 25) * 9) * 0.16 * S.punch; bg.rotation.x = 0;
        say(4, bf, 'Hold it tight, I’m going in! 🥊', 25.4); say(5, P, 'Ow ow! Harder, champ 😂', 31);
      } else if (ph(T, 36, 50)) {   // ---- yoga / stretch together on the mats
        g.speed = b.speed = 0; place(P, 44.1, 15.45, Math.PI / 2); place(bf, 44.1, 16.65, Math.PI / 2);
        const yt = T - 36, cyc = (yt % 7) / 7, up = sm(0.0, 0.2, cyc) - sm(0.45, 0.6, cyc), sd = sm(0.6, 0.78, cyc) - sm(0.9, 1.0, cyc);
        const pose = (s) => ({ lSh: [-2.7 * up, 0, -0.35 + 0.1 * s * sd], rSh: [-2.7 * up, 0, 0.35 + 0.1 * s * sd], lEl: [-0.1, 0, 0], rEl: [-0.1, 0, 0], torso: [0, 0, 0.45 * s * sd], hips: [0, 0, -0.08 * s * sd], head: [0, 0, 0.2 * s * sd], lHip: [0, 0, 0.05], rHip: [0, 0, -0.05] });
        H.setOv(g, pose(-1), dt); H.setOv(b, pose(-1), dt);
        g.eyesClosed = 0.9 * (up > 0.5 ? 1 : 0); b.eyesClosed = g.eyesClosed;
        say(6, P, 'Okay this part I love 🧘‍♀️', 37); say(7, bf, 'You’re so flexible, it’s unfair 😅', 43.5);
      } else {                        // ---- water break + high five
        g.speed = b.speed = 0; place(P, 45.0, 17.6, 0.7); place(bf, 46.1, 17.6, -0.7);
        bot.forEach((d) => (d.visible = true)); const w = T - 50;
        const sip = sm(0.8, 1.6, w) - sm(3.0, 3.8, w), hf = sm(5.3, 5.8, w) - sm(6.8, 7.2, w);
        H.setOv(g, { rSh: [-0.7 * sip - 2.0 * hf, 0, 0.1 * (1 - hf)], rEl: [-2.0 * sip - 0.3 * hf, 0, 0], lSh: [-0.1, 0, -0.1], lEl: [-0.1, 0, 0], head: [-0.25 * sip, 0, 0], torso: [0, 0, 0] }, dt);
        H.setOv(b, { lSh: [-0.7 * sip - 2.0 * hf, 0, -0.1 * (1 - hf)], lEl: [-2.0 * sip - 0.3 * hf, 0, 0], rSh: [-0.1, 0, 0.1], rEl: [-0.1, 0, 0], head: [-0.25 * sip, 0, 0], torso: [0, 0, 0] }, dt);
        if (hf > 0.95 && !S.said.hf) { S.said.hf = 1; sfx('cheer'); burstHearts(45.6, 1.7, 17.6, 10); }
        if (w > 0.5 && !S.said.w1) { S.said.w1 = 1; G.say(bf, 'Best workout buddy ever 💕', 3200); }
        if (w > 4.0 && !S.said.w2) { S.said.w2 = 1; G.say(P, 'Pizza tonight? 🍕😂', 3200); }
      }
      S.hT -= dt; if (S.hT <= 0) { S.hT = 4.2; burstHearts((bf.x + P.x) / 2, 1.9, (bf.z + P.z) / 2, 2); }
      // keep camera objects in sync
      bf.y = bf.y || FY; P.y = P.y || FY;
    },
    cam(c, dt) {
      const T = S.t, bg = G.gym;
      let pos, look, fov = 52;
      if (T < 12) { pos = [43.3, 1.55, 14.3]; look = [45.15, 1.15, 12.2]; fov = 56; }
      else if (T < 25) { pos = [44.6 + Math.sin(T * 0.2) * 0.4, 1.55, 15.4]; look = [48.2, 1.1, 15.4]; fov = 54; }
      else if (T < 36) { pos = [45.6, 1.6, 16.4]; look = [47.0, 1.15, 19.0]; fov = 52; }
      else if (T < 50) { pos = [46.5, 1.5, 13.7 + Math.sin(T * 0.3) * 0.2]; look = [44.1, 1.1, 16.0]; fov = 58; }
      else { pos = [43.8, 1.5, 19.6]; look = [45.5, 1.2, 17.6]; fov = 52; }
      c.position.set(pos[0], pos[1], pos[2]); c.lookAt(look[0], look[1], look[2]); H.setFov(c, fov);
    },
    prompt: () => 'Workout time 💪  ·  Esc to stop',
    onAct() { burstHearts((bf.x + G.player.x) / 2, 1.9, (bf.z + G.player.z) / 2, 6); sfx('aww'); },
    teardown() { g.applyOutfit(G.save.outfit); g.hand.remove(...dbG, bot[0]); b.hand.remove(...dbB); g.handL.remove(dbG[1]); b.handL.remove(dbB[1], bot[1]); g.ik = null; b.ik = null; G.gym.bag.rotation.set(0, 0, 0); G.lampMul = 1; },
  };
}
