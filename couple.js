import { THREE, G, M, B, RB, CY, SP, GRP, mk, clamp, lerp, damp, angDiff, resolve, rng, lampMat, TX, addInteract } from './util.js';
import { HIP, OUTFITS, MOUTFITS } from './people.js';
import { bf, navPath, nearestNode } from './npc.js';
import { burstHearts } from './animals.js';
import { musicStart, musicStop, sfx } from './sfx.js';
import { sceneDrive } from './drive.js';
import { sceneGym } from './gym.js';
import { sceneBake } from './bake.js';
import { sceneTennis } from './tennis.js';

const $ = (id) => document.getElementById(id);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pick = (a) => a[(Math.random() * a.length) | 0];
const PI2 = Math.PI * 2;
const mixOv = (a, b, w) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] ?? b[k], y = b[k] ?? a[k]; o[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * w) : x + (y - x) * w; } return o; };
const BF_OUTFIT = { top: '#7aa8e6', pants: '#3b4766', shoes: '#f4f4f4' };
// Nia can dress him herself (wardrobe → Him). If she has, that look is worn everywhere except in bed.
const bfSet = () => !!(G.save && G.save.bf && G.save.bf.set);
const dressBF = (o) => { const b = (G.save && G.save.bf) || {}, on = bfSet(); bf.p.shoeStyle = on ? (b.shoe || 'auto') : 'auto'; bf.p.shoeColor = on && b.shoeCol ? b.shoeCol : ''; bf.p.setMale(on ? { ...MOUTFITS[(b.outfit || 0) % MOUTFITS.length] } : o); };
G.bfDress = dressBF;
const OUT = { tennis: { top: '#ffffff', pants: '#f2f2f8', shoes: '#ffffff' }, dinner: { top: '#f7f4ee', pants: '#1d1d26', shoes: '#1d1d26', sleeve: 'long' }, dance: { top: '#1c1c24', pants: '#2f2f3c', shoes: '#ffffff' }, slow: { top: '#f4f1ea', pants: '#3b4766', shoes: '#8c6a4a', sleeve: 'long' }, cook: { top: '#e9e9ef', pants: '#c9b48a', shoes: '#f4f4f4', sleeve: 'long' }, game: { top: '#4c3d9e', pants: '#2a2a36', shoes: '#ff8fc2', sleeve: 'long', extra: 'hood' }, tv: { top: '#8f9bb5', pants: '#4a5568', shoes: '#cfd6e6', sleeve: 'long' }, pray: { top: '#f3e8cf', pants: '#f3e8cf', shoes: '#cfa56a', sleeve: 'long' }, drive: { top: '#f6efe6', pants: '#3b4766', shoes: '#f4f4f4' }, gym: { top: '#1b1b22', pants: '#3a3a46', shoes: '#ff6f9f', sleeve: 'none' } };
const BF_PYJ = { top: '#9db4ec', pants: '#6f7fb8', shoes: '#9db4ec', sleeve: 'long' };
const sitRoot = (seatY, scale) => seatY - (HIP * scale - 0.075);

function resetPerson(p) {
  p.ik = null; p.roll = 0; p.rollLift = 0;
  p.ov = null; p.ovW = 0; p.lie = 0; p.sit = 0; p.armMode = 'none'; p.arm = 0; p.eyesClosed = 0; p.openMouth = 0; p.lookTarget = null; p.look = 0; p.smile = 0.2; p.talk = 0; p.brow = 0; p.speed = 0; p.lean = 0;
}
function setOv(p, o, dt, w = 1) { p.ov = o; p.ovW = damp(p.ovW || 0, w, 7, dt); }

// ------------------------------------------------------------------ compliments
const COMP = [
  'You look so beautiful today 😍', 'I love your smile, you know that? 🥰', 'Your hair looks amazing right now ✨', 'You’re honestly the smartest person I know 💡',
  'I’m so proud of you, Nia 💗', 'You make this house feel like home 🏡', 'How are you this cute?! 🥹', 'You have the prettiest eyes 💫', 'You make everything better just by being here 💕',
];
function outfitName() { const o = G.girl && G.girl.outfitObj; return o ? o.name.toLowerCase() : 'outfit'; }
function complimentText(kind) {
  if (kind === 'outfit') return pick([`Wow… that ${outfitName()} looks so good on you 😍`, `Okay that ${outfitName()}?? You look stunning 🔥`, `You look like a movie star in that ${outfitName()} ✨`]);
  if (G.rainAmt > 0.5) return pick(['Even in the rain you’re the sunshine ☀️💗', 'Rainy day + you = my favourite kind of day 🌧️💕']);
  if (G.dark > 0.85) return pick(['The stars are jealous of you tonight ⭐', 'Gorgeous, even by moonlight 🌙💗']);
  return pick(COMP);
}
function near(a, b, d) { return Math.hypot(a.x - b.x, a.z - b.z) < d; }
function say(text, ms = 3400, actor = bf) {
  const P = G.player; if (actor === bf && !near(bf, P, 10)) { G.toast('💬 ' + text, ms); return; } G.say(actor, text, ms);
}
function lookAtHer(ms = 3000) { const P = G.player; bf.p.lookTarget = { x: P.x, y: 1.45, z: P.z }; setTimeout(() => { if (bf.p.lookTarget && bf.p.lookTarget.x === P.x) bf.p.lookTarget = null; }, ms); }

// ------------------------------------------------------------------ overlay helpers
function fade(on, ms = 650) { const f = $('fade'); f.style.transitionDuration = ms + 'ms'; f.classList.toggle('on', on); return new Promise((r) => setTimeout(r, ms + 70)); }
function caption(txt, ms = 2600) { const c = $('cap'); c.textContent = txt; c.classList.add('on'); clearTimeout(caption.t); caption.t = setTimeout(() => c.classList.remove('on'), ms); }

// ------------------------------------------------------------------ bouquet
function makeBouquet(s = 1) {
  const g = new THREE.Group(); const cols = ['#ff4f86', '#ffd166', '#ffffff', '#c9a7ff', '#ff8fb8', '#ff7a5c', '#ffffff'];
  const stemM = M('#4f9a4f'); const UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * PI2 + 0.4, rr = i === 0 ? 0 : 0.075; const hx = Math.cos(a) * rr, hz = Math.sin(a) * rr, hy = 0.21 + (i === 0 ? 0.05 : 0) + Math.sin(i * 2.3) * 0.02;
    const d = new THREE.Vector3(hx, hy, hz); const st = CY(0.006, 0.006, d.length(), stemM, hx / 2, hy / 2, hz / 2, g, false, 5); st.quaternion.setFromUnitVectors(UP, d.clone().normalize());
    const hd = GRP(hx, hy, hz, g); const pm = M(cols[i % cols.length]);
    for (let p = 0; p < 6; p++) { const pa = p / 6 * PI2; SP(0.03, pm, Math.cos(pa) * 0.034, 0, Math.sin(pa) * 0.034, hd, false, 1, 0.5, 1, 8); }
    SP(0.02, M('#ffcf3d'), 0, 0.012, 0, hd, false, 1, 1, 1, 8);
    if (i % 2) SP(0.045, M('#6bbf6b'), hx * 1.2, hy - 0.07, hz * 1.2, g, false, 1.4, 0.35, 0.8, 6);
  }
  const cone = mk(new THREE.ConeGeometry(0.1, 0.26, 10, 1, true), M('#fff3e4', { side: THREE.DoubleSide }), 0, 0.09, 0, g); cone.rotation.x = Math.PI;
  const rb = mk(new THREE.TorusGeometry(0.052, 0.008, 6, 14), M('#ff6fa0'), 0, 0.05, 0, g); rb.rotation.x = Math.PI / 2;
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); g.scale.setScalar(s); return g;
}

// ------------------------------------------------------------------ state
let cs = null, busy = false, stash = null, menuOpen = false, menuInit = false;
let vase = null, vaseBq = null;
const sceneProps = [];
const addProp = (o) => { sceneProps.push(o); return o; };
function clearProps() { while (sceneProps.length) { const o = sceneProps.pop(); o.parent && o.parent.remove(o); } }

// ------------------------------------------------------------------ slow dance (garden)
function sceneSlow() {
  const C0 = { x: 26, z: 38.4 }; const S = { t: 0, hT: 1.2, c: [false, false, false, false] };
  musicStart('slow');
  const mel = G.mobile ? 0 : 1;
  return {
    dbg: S, kind: 'slow', dur: 66, exit: null,
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      const ang = 0.5 + T * 0.3, cx = C0.x + Math.cos(T * 0.42) * 0.3, cz = C0.z + Math.sin(T * 0.42) * 0.3;
      const cyc = T % 17, sep = sm(11, 11.9, cyc) - sm(14.6, 15.5, cyc), d = 0.52 + 0.1 * sep, sx = Math.sin(ang), sz = Math.cos(ang);
      const tw = sm(11.8, 14.6, cyc) * PI2, s = Math.sin(T * 1.9);
      bf.x = cx - sx * d / 2; bf.z = cz - sz * d / 2; bf.h = ang; bf.y = G.groundY(bf.x, bf.z);
      P.x = cx + sx * d / 2; P.z = cz + sz * d / 2; P.h = ang + Math.PI + tw; P.y = G.groundY(P.x, P.z);
      const legsB = { lHip: [0.1 * s, 0, 0.04], rHip: [-0.1 * s, 0, -0.04], lKnee: [0.12 + 0.1 * Math.max(0, s), 0, 0], rKnee: [0.12 + 0.1 * Math.max(0, -s), 0, 0] };
      const legsG = { lHip: [-0.1 * s, 0, 0.04], rHip: [0.1 * s, 0, -0.04], lKnee: [0.12 + 0.1 * Math.max(0, -s), 0, 0], rKnee: [0.12 + 0.1 * Math.max(0, s), 0, 0] };
      const emB = { ...legsB, lSh: [-0.7, -0.3, -0.05], rSh: [-0.7, 0.3, 0.05], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0], torso: [0.03, 0, 0.03 * s], hips: [0, 0.04 * s, 0.04 * s], head: [0.12, 0, 0.07 * s] };
      const twB = { ...legsB, lSh: [-2.1, -0.1, -0.3], lEl: [-0.3, 0, 0], rSh: [-0.45, 0, 0.3], rEl: [-0.5, 0, 0], torso: [0, -0.15, 0], hips: [0, 0, 0], head: [0, 0.25, 0] };
      const emG = { ...legsG, lSh: [-1.2, -0.28, -0.1], rSh: [-1.2, 0.28, 0.1], lEl: [-1.1, 0, 0], rEl: [-1.1, 0, 0], torso: [0.02, 0, -0.03 * s], hips: [0, -0.04 * s, -0.04 * s], head: [0.0, 0, -0.1] };
      const sp9 = Math.sin(T * 9) * 0.25;
      const twG = { lHip: [sp9, 0, 0.04], rHip: [-sp9, 0, -0.04], lKnee: [0.2, 0, 0], rKnee: [0.2, 0, 0], rSh: [-2.5, 0, 0.2], rEl: [-0.25, 0, 0], lSh: [-0.5, 0, -0.9], lEl: [-0.35, 0, 0], torso: [0, 0, 0.05], hips: [0, 0, 0], head: [-0.05, 0, 0] };
      setOv(b, mixOv(emB, twB, sep), dt); setOv(g, mixOv(emG, twG, sep), dt);
      // hands really meet: his left hand + her right hand join, then lift over her head while she twirls under it
      { const hw = sm(10.2, 11.2, cyc) - sm(15.6, 16.6, cyc), up = sm(11.5, 12.5, cyc) - sm(14.4, 15.4, cyc);
        const gyy = G.groundY(cx, cz) || 0; Mv.set(cx, gyy + 1.2, cz); Mo.set(P.x - sx * 0.12, P.y + 1.86, P.z - sz * 0.12); Mv.lerp(Mo, up);
        b.ik = hw > 0.003 ? { l: { t: Mv, pole: [0.6, -1, -0.2], w: hw } } : null; g.ik = hw > 0.003 ? { r: { t: Mv, pole: [-0.6, -1, -0.2], w: hw } } : null; S.M = Mv; S.hw = hw; }
      const closed = cyc < 11 ? 0.9 : 0; g.eyesClosed = closed; b.eyesClosed = closed * 0.8; g.smile = b.smile = 1;
      if (sep > 0.35) { g.lookTarget = { x: bf.x, y: 1.5, z: bf.z }; b.lookTarget = { x: P.x, y: 1.4, z: P.z }; } else { g.lookTarget = b.lookTarget = null; }
      S.hT -= dt; if (S.hT <= 0) { S.hT = 2.3; burstHearts(cx, 1.95, cz, 3); }
      if (T > 2.5 && !S.c[0]) { S.c[0] = 1; G.say(bf, 'I could dance with you forever 💞', 4200); }
      if (T > 11.2 && !S.c[1]) { S.c[1] = 1; G.say(bf, 'Twirl for me, princess ✨', 3000); }
      if (T > 19 && !S.c[2]) { S.c[2] = 1; G.say(P, 'Don’t stop… 🥹', 3000); }
      if (T > 33 && !S.c[3]) { S.c[3] = 1; G.say(bf, 'You’re the best thing in my life 🥰', 4200); }
    },
    cam(c, dt) {
      const T = S.t, a = 0.9 + T * 0.16, r = 3.3 - 0.5 * Math.sin(T * 0.25), P = G.player;
      const cx = (bf.x + P.x) / 2, cz = (bf.z + P.z) / 2;
      c.position.set(cx + Math.sin(a) * r, 1.35 + 0.3 * Math.sin(T * 0.3) + (G.groundY(cx, cz) || 0), cz + Math.cos(a) * r); c.lookAt(cx, 1.15 + (G.groundY(cx, cz) || 0), cz); setFov(c, 52);
    },
    prompt: () => 'Enjoy the dance 💞  ·  Esc to stop',
    onAct() { burstHearts((bf.x + G.player.x) / 2, 1.9, (bf.z + G.player.z) / 2, 6); sfx('aww'); },
    teardown() { G.lampMul = 1; },
  };
}

// ------------------------------------------------------------------ party dance (gaming room)
function scenePartyDance() {
  const CX = 36.1, CZ = 15.2; const S = { t: 0, hT: 1, cl: 0, tiles: [], lights: [], ball: null }; const FY = 0.1;
  musicStart('party'); G.lampMul = 0.5;
  // disco ball + coloured lights + dance floor
  const ball = addProp(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: '#dfe6ff', metalness: 1, roughness: 0.15, flatShading: true, emissive: '#8f98d8', emissiveIntensity: 1.0 })));
  ball.position.set(CX, FY + 2.35, CZ); G.scene.add(ball); S.ball = ball;
  const wire = addProp(CY(0.006, 0.006, 0.7, M('#888'), CX, FY + 2.75, CZ, G.scene, false, 4));
  const cols = ['#ff3fb4', '#35e6ff', '#ffe27a'];
  cols.forEach((c, i) => { const l = new THREE.PointLight(c, 8, 10, 1.6); addProp(l); G.scene.add(l); S.lights.push(l); });
  for (let i = 0; i < 16; i++) { const x = i % 4, z = (i / 4) | 0; const m = new THREE.MeshBasicMaterial({ color: '#ff5fb3', transparent: true, opacity: 0.85, toneMapped: false }); const t = addProp(new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), m)); t.rotation.x = -Math.PI / 2; t.position.set(CX - 1.5 + x, FY + 0.03, CZ - 1.5 + z); G.scene.add(t); S.tiles.push(t); }
  const beat = 60 / 120;
  const pm = (idx, tb, w) => {
    const c1 = Math.sin(tb * Math.PI), c2 = Math.cos(tb * Math.PI), bob = Math.abs(c1) * 0.05, kn = 0.3 + Math.abs(c1) * 0.45;
    const legs = { lHip: [-0.25 * Math.max(0, c1), 0, 0.06], rHip: [-0.25 * Math.max(0, -c1), 0, -0.06], lKnee: [kn, 0, 0], rKnee: [kn, 0, 0], hipsY: -0.08 + bob * 0.6 };
    if (idx === 0) return { ...legs, rSh: [-1.3 - 1.3 * Math.max(0, c1), 0, 0.35], lSh: [-1.3 - 1.3 * Math.max(0, -c1), 0, -0.35], rEl: [-1.1, 0, 0], lEl: [-1.1, 0, 0], torso: [0.05, 0.15 * c1, 0], hips: [0, 0.2 * c1, 0.05 * c1], head: [0, 0, 0.08 * c1] };
    if (idx === 1) return { ...legs, rSh: [-2.6, 0, 0.45 + 0.25 * c1], lSh: [-2.6, 0, -0.45 + 0.25 * c1], rEl: [-0.15, 0, 0], lEl: [-0.15, 0, 0], torso: [0, 0, 0.12 * c1], hips: [0, 0.3 * c1, 0.1 * c1], head: [0, 0, -0.1 * c1] };
    if (idx === 2) return { ...legs, rSh: [-2.7, 0, 0.15 + 0.15 * c1], rEl: [-0.1, 0, 0], lSh: [-0.35, 0, -0.75], lEl: [-1.3, 0, 0], torso: [0, 0.3 * c1, 0.05], hips: [0, -0.3 * c1, 0.1 * c2], head: [0, 0.2 * c1, 0] };
    return { ...legs, rSh: [-2.5, 0, 0.35], lSh: [-2.5, 0, -0.35], rEl: [-0.3, 0, 0], lEl: [-0.3, 0, 0], torso: [0, 0, 0.05 * c1], hips: [0, 0.2 * c1, 0], head: [-0.05, 0, 0] };
  };
  return {
    dbg: S, kind: 'party', dur: 70, exit: { gx: 35.0, gz: 17.0, bx: 36.4, bz: 17.1 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player, tb = T / beat; const idx = ((tb / 4) | 0) & 3, frac = (tb % 4) / 4;
      bf.x = CX - 0.15 + Math.sin(T * 0.8) * 0.1; bf.z = CZ - 0.85; bf.h = 0; bf.y = FY;
      P.x = CX + 0.15 + Math.sin(T * 0.8 + 2) * 0.1; P.z = CZ + 0.85; P.y = FY; P.h = Math.PI + (idx === 3 ? sm(0, 1, frac) * PI2 : 0);
      const bIdx = idx === 3 ? 1 : (idx + 2) & 3;
      let ovB = pm(bIdx, tb + 0.5), ovG = pm(idx, tb);
      if (idx === 3) { const c = Math.sin(tb * Math.PI * 2) * 0.35; ovB = { ...ovB, rSh: [-1.2, 0.5 + c, 0.1], lSh: [-1.2, -0.5 - c, -0.1], rEl: [-1.0, 0, 0], lEl: [-1.0, 0, 0] }; }
      setOv(b, ovB, dt); setOv(g, ovG, dt); g.smile = b.smile = 1; g.openMouth = b.openMouth = 0.35; g.lookTarget = { x: bf.x, y: 1.5, z: bf.z }; b.lookTarget = { x: P.x, y: 1.4, z: P.z };
      // lights
      S.lights.forEach((l, i) => { const a = T * (0.9 + i * 0.25) + i * 2.1; l.position.set(CX + Math.cos(a) * 2.6, FY + 2.0 + Math.sin(T * 1.7 + i) * 0.3, CZ + Math.sin(a) * 2.6); l.intensity = 5 + 6 * Math.abs(Math.sin(tb * Math.PI * 0.5 + i)); });
      S.ball.rotation.y = T * 0.9; S.ball.rotation.x = 0.2;
      S.tiles.forEach((t, i) => { const h = ((tb * 0.18 + i * 0.07) % 1); t.material.color.setHSL(h, 0.95, 0.55); t.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(tb * Math.PI * 0.5 + i * 0.7)); });
      S.hT -= dt; if (S.hT <= 0) { S.hT = 3.0; burstHearts(CX, 1.9, CZ, 4); }
      if (T > 2 && !S.said) { S.said = 1; G.say(bf, 'Let’s gooo! 🔥', 2500); }
      if (T > 24 && S.said === 1) { S.said = 2; G.say(P, 'Best night ever!! 🥳', 3000); }
      if (T > 44 && S.said === 2) { S.said = 3; G.say(bf, 'You dance so cute 😍', 3000); }
    },
    cam(c) {
      const T = S.t, a = -0.7 + Math.sin(T * 0.2) * 0.7, r = 3.4; c.position.set(CX + Math.sin(a) * r * 0.9, FY + 1.6 + 0.25 * Math.sin(T * 0.4), CZ + Math.cos(a) * r); c.lookAt(CX, FY + 1.1, CZ); setFov(c, 56);
    },
    prompt: () => 'Party time! 🪩  ·  E = cheer  ·  Esc to stop',
    onAct() { sfx('cheer'); burstHearts(CX, 1.9, CZ, 8); },
    teardown() { G.lampMul = 1; },
  };
}

// ------------------------------------------------------------------ play games together (gaming room loveseat + projector)
function sceneGames() {
  const FY = 0.1, SC = { x: 35.4, z: 14.0 };
  musicStart('game'); G.lampMul = 0.4;
  // temporary loveseat facing the projector wall (west, -x)
  const sofa = addProp(GRP(SC.x, FY, SC.z, G.scene)); sofa.rotation.y = -Math.PI / 2;
  RB(2.0, 0.32, 0.95, 0.1, M('#b79cff'), 0, 0.24, 0, sofa, true); RB(0.9, 0.16, 0.8, 0.07, M('#d4c2ff'), -0.47, 0.42, 0.05, sofa); RB(0.9, 0.16, 0.8, 0.07, M('#d4c2ff'), 0.47, 0.42, 0.05, sofa);
  RB(2.0, 0.65, 0.22, 0.09, M('#a283f5'), 0, 0.62, -0.42, sofa, true); RB(0.2, 0.52, 0.95, 0.08, M('#a283f5'), -1.0, 0.42, 0, sofa, true); RB(0.2, 0.52, 0.95, 0.08, M('#a283f5'), 1.0, 0.42, 0, sofa, true);
  RB(0.4, 0.4, 0.14, 0.06, M('#ff8fc2'), -0.7, 0.62, -0.28, sofa).rotation.z = 0.2; RB(0.4, 0.4, 0.14, 0.06, M('#ffe27a'), 0.72, 0.62, -0.28, sofa).rotation.z = -0.2;
  const seatY = FY + 0.4;
  // controllers
  const pad = () => { const g = new THREE.Group(); RB(0.15, 0.03, 0.075, 0.015, M('#1b1b26'), 0, 0, 0, g); SP(0.012, M('#ff5fb3'), 0.04, 0.02, 0, g); SP(0.012, M('#35e6ff'), -0.04, 0.02, 0, g); return g; };
  const padG = pad(), padB = pad(); G.girl.hand.add(padG); bf.p.hand.add(padB); addProp(padG); addProp(padB); padG.position.set(0, 0, 0.0); padB.position.set(0, 0, 0.0);
  G.projLock = true; G.projOn = true; G.projBeam && (G.projBeam.visible = true);
  const S = { t: 0, phase: 'ready', ph: 0, p1: 0, p2: 0, score: [0, 0], rate: 4, tapT: 0, last1: -9, last2: -9, said: false, round: 0, hT: 0 };
  const cv = G.projScreen, W = 480, H = 270;
  const startCount = () => { S.phase = 'count'; S.ph = 0; S.p1 = S.p2 = 0; S.cdn = 4; };
  const roundedRect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  const car = (g, x, y, col, boost, name) => {
    g.fillStyle = col; roundedRect(g, x, y + 10, 56, 20, 7); g.fill(); roundedRect(g, x + 14, y, 30, 16, 6); g.fill();
    g.fillStyle = '#d9f3ff'; roundedRect(g, x + 19, y + 3, 9, 9, 3); g.fill(); roundedRect(g, x + 31, y + 3, 9, 9, 3); g.fill();
    g.fillStyle = '#16161e'; [x + 12, x + 44].forEach((wx) => { g.beginPath(); g.arc(wx, y + 31, 7, 0, PI2); g.fill(); }); g.fillStyle = '#ddd'; [x + 12, x + 44].forEach((wx) => { g.beginPath(); g.arc(wx, y + 31, 3, 0, PI2); g.fill(); });
    if (boost) { g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x - 22 - Math.random() * 10, y + 20); g.lineTo(x, y + 27); g.fill(); g.fillStyle = '#ff6b6b'; g.beginPath(); g.moveTo(x, y + 17); g.lineTo(x - 12, y + 20); g.lineTo(x, y + 24); g.fill(); }
    g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText(name, x + 28, y - 7);
  };
  const draw = () => {
    const g = cv.g, t = S.t; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#271350'); gr.addColorStop(1, '#6a2d99'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(t * 2 + i)})`; g.fillRect((i * 97) % W, (i * 53) % 64, 2, 2); }
    g.fillStyle = '#ffd1ec'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('♥ HEART RACE ♥', W / 2, 26);
    g.font = 'bold 15px sans-serif'; g.fillStyle = '#fff'; g.fillText(`Nia ${S.score[0]}  –  ${S.score[1]} Him`, W / 2, 48);
    [0, 1].forEach((i) => {
      const y0 = 70 + i * 84; g.fillStyle = '#2a2342'; g.fillRect(24, y0, 432, 62); g.fillStyle = 'rgba(255,255,255,.35)';
      const off = (S.phase === 'race' ? t * 220 : 0) % 40; for (let x = -40 + off; x < 432; x += 40) g.fillRect(24 + x, y0 + 30, 22, 3);
      for (let k = 0; k < 7; k++) { g.fillStyle = (k + i) % 2 ? '#fff' : '#111'; g.fillRect(430, y0 + k * 9, 9, 9); g.fillStyle = (k + i) % 2 ? '#111' : '#fff'; g.fillRect(439, y0 + k * 9, 9, 9); }
    });
    car(g, 40 + S.p1 * 345, 90 - 2, '#ff5fb3', t - S.last1 < 0.12, 'NIA'); car(g, 40 + S.p2 * 345, 174 - 2, '#4aa3ff', t - S.last2 < 0.12, 'HIM');
    g.textAlign = 'center'; g.fillStyle = '#fff';
    if (S.phase === 'ready') { g.font = 'bold 20px sans-serif'; g.fillText('Press E to start!', W / 2, 252); }
    if (S.phase === 'count') { g.font = 'bold 74px sans-serif'; g.fillStyle = '#ffe27a'; g.fillText(S.cdn > 1 ? Math.ceil(S.cdn - 1) + '' : 'GO!', W / 2, 168); }
    if (S.phase === 'race') { g.font = 'bold 18px sans-serif'; g.fillText('TAP E!! TAP E!!', W / 2, 252); }
    if (S.phase === 'done') { g.font = 'bold 30px sans-serif'; g.fillStyle = '#ffe27a'; g.fillText(S.win === 0 ? 'NIA WINS! 💖' : 'HE WINS! 😝', W / 2, 168); g.font = 'bold 16px sans-serif'; g.fillStyle = '#fff'; g.fillText('Press E for the next round', W / 2, 252); }
    cv.tex.needsUpdate = true;
  };
  const gseat = (lx) => ({ x: SC.x, z: SC.z + lx });
  return {
    dbg: S, kind: 'games', dur: 1e9, exit: { gx: 34.8, gz: 17.2, bx: 36.2, bz: 17.1 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      const gs = gseat(-0.45), bs = gseat(0.45);
      P.x = gs.x; P.z = gs.z; P.y = sitRoot(seatY, g.scale); P.h = -Math.PI / 2; bf.x = bs.x; bf.z = bs.z; bf.y = sitRoot(seatY, 1); bf.h = -Math.PI / 2;
      g.sit = damp(g.sit, 1, 8, dt); b.sit = damp(b.sit, 1, 8, dt); g.armMode = b.armMode = 'pad'; g.arm = b.arm = damp(g.arm, 1, 6, dt); g.speed = b.speed = 0;
      g.look = Math.sin(T * 0.6) * 0.05; b.look = Math.sin(T * 0.5 + 1) * 0.05;
      const sit = { lHip: [-1.45, 0.03, 0.03], rHip: [-1.45, -0.03, -0.03], lKnee: [1.45, 0, 0], rKnee: [1.45, 0, 0] };
      let og = { ...sit }, ob = { ...sit };
      const tapping = (x, last) => T - last < 0.15 ? [0.7 + 0.25 * Math.sin(T * 40), 0.7 + 0.25 * Math.cos(T * 40)] : [0.82, 0.82];
      og.fingers = tapping(0, S.last1); ob.fingers = tapping(1, S.last2);
      // race logic
      if (S.phase === 'count') { const prev = Math.ceil(S.cdn); S.cdn -= dt; if (Math.ceil(S.cdn) !== prev) sfx(S.cdn > 0.2 ? 'count' : 'go'); if (S.cdn <= 0) { S.phase = 'race'; S.rate = 3.3 + Math.random() * 1.2; S.tapT = 0.2; S.round++; } }
      else if (S.phase === 'race') {
        S.tapT -= dt; if (S.tapT <= 0) { S.tapT = (1 / S.rate) * (0.75 + Math.random() * 0.5); let k = 1; if (S.p2 - S.p1 > 0.12) k = 0.5; if (S.p1 - S.p2 > 0.15) k = 1.25; if (Math.random() < k * 0.97) { S.p2 += 0.028; S.last2 = T; } }
        S.p1 = Math.min(S.p1, 1); if (S.p1 >= 1 || S.p2 >= 1) { S.phase = 'done'; S.ph = 0; S.win = S.p1 >= S.p2 ? 0 : 1; S.score[S.win]++; sfx(S.win === 0 ? 'cheer' : 'lose'); burstHearts(SC.x - 0.5, 1.7, SC.z, 8);
          const lines = S.win === 0 ? ['Okay okay, you win… you ALWAYS win 😤💕', 'Wow you’re so good at this! 😍', 'Pro gamer girlfriend!! 🏆'] : ['Aww don’t worry, you’re still the cutest gamer 🥰', 'I won?! …I let you almost win 😏💗', 'Rematch? I like losing to you anyway 😘'];
          setTimeout(() => cs && cs.kind === 'games' && G.say(bf, pick(lines), 3800), 500); }
      }
      if (S.phase === 'done') { S.ph += dt; const w = S.win, jump = Math.abs(Math.sin(S.ph * 7)) * 0.06; const cheer = { rSh: [-2.6, 0, 0.35], lSh: [-2.6, 0, -0.35], rEl: [-0.3, 0, 0], lEl: [-0.3, 0, 0], head: [-0.1, 0, 0], hipsY: jump }; const sad = { rSh: [-0.8, 0, 0.1], lSh: [-0.8, 0, -0.1], rEl: [-0.7, 0, 0], lEl: [-0.7, 0, 0], head: [0.3, 0, 0] };
        if (w === 0) { og = { ...og, ...cheer }; ob = { ...ob, ...sad }; g.armMode = 'none'; b.armMode = 'pad'; } else { ob = { ...ob, ...cheer }; og = { ...og, ...sad }; b.armMode = 'none'; g.armMode = 'pad'; }
        g.smile = b.smile = 1; g.openMouth = w === 0 ? 0.5 : 0.1; b.openMouth = w === 1 ? 0.5 : 0.1; }
      else { g.smile = b.smile = 0.7; g.openMouth = b.openMouth = 0; }
      setOv(g, og, dt); setOv(b, ob, dt);
      if (S.phase === 'ready' && T > 1.0 && !S.said) { S.said = true; G.say(bf, 'Ready to lose? 😏🎮', 3000); }
      if (S.phase !== 'ready' || true) { S.drawT = (S.drawT || 0) - dt; if (S.drawT <= 0) { S.drawT = 0.033; draw(); } }
    },
    cam(c, dt) {
      const T = S.t; if (S.phase === 'done') { c.position.set(33.3 + Math.sin(T * 0.5) * 0.2, FY + 2.05, 17.0); c.lookAt(SC.x - 0.3, FY + 1.0, SC.z); setFov(c, 55); }
      else { c.position.set(39.0, FY + 2.15, 17.0); c.lookAt(33.2, FY + 1.15, 13.9); setFov(c, 60); }
    },
    prompt: () => S.phase === 'ready' ? 'Press E to start the race 🏎️' : S.phase === 'race' ? 'Tap E as fast as you can!! 🏎️' : S.phase === 'done' ? 'Next round (E)  ·  Esc to stop' : 'Get ready…',
    onAct(rep) {
      const g = G.girl; if (S.phase === 'ready' || (S.phase === 'done' && S.ph > 1.6)) { if (!rep) startCount(); return; }
      if (S.phase === 'race') { S.p1 += 0.028; S.last1 = S.t; sfx('boost'); }
    },
    teardown() { G.projLock = false; G.projOn = false; G.projBeam && (G.projBeam.visible = false); G.lampMul = 1; G.girl.hand.remove(padG); bf.p.hand.remove(padB); const gg = cv.g; gg.fillStyle = '#ecebf3'; gg.fillRect(0, 0, W, H); cv.tex.needsUpdate = true; },
  };
}

// ------------------------------------------------------------------ sleep together (bedroom)
function zTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.shadowColor = '#bcd4ff'; g.shadowBlur = 8; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.fillText('Z', 32, 48); const t = new THREE.CanvasTexture(c); return t; }
function sceneSleep() {
  const BX = 14.2; const gx = 13.2, bx = 15.2, hipZ = 19.62, ry = 1.04;
  musicStart('lull'); G.lampMul = 0.35; G.setSky && G.setSky('night', true);
  G.girl.wear(OUTFITS.find((o) => o.name === 'Cosy pyjamas')); bf.p.setMale(BF_PYJ);
  const bl = addProp(RB(3.7, 0.3, 2.5, 0.12, M('#ddd0ff'), BX, 1.12, 21.15, G.scene, true)); const fold = addProp(RB(3.72, 0.16, 0.42, 0.07, M('#f4eeff'), BX, 1.29, 19.98, G.scene));
  [G.girl.m, bf.p.m].forEach((m) => { m.shoe.visible = false; m.sole.visible = false; });
  const moon = new THREE.PointLight('#9bb2ff', 5, 8, 1.4); moon.position.set(BX, 2.5, 21.2); G.scene.add(moon); addProp(moon); const warm = new THREE.PointLight('#ffb27a', 2.2, 5, 1.6); warm.position.set(BX, 1.7, 18.9); G.scene.add(warm); addProp(warm);
  const zt = zTex(); const zs = []; for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: zt, transparent: true, depthWrite: false, fog: false })); sp.visible = false; G.scene.add(sp); addProp(sp); zs.push(sp); }
  const S = { t: 0, said: 0, phase: 'sleep', wake: 0 };
  S.cu = { gx: 14.2, bx: 14.62, gz: 0.2, gy: 0, by: 0, gr: 1.45, br: 0, gl: 0.08, bl: 0, gp: { head: [0, 0.2, 0.6], rSh: [-1.6, 0.5, 0.5], rEl: [-1.0, 0, 0], lSh: [0, 0, -0.1] }, bp: { head: [0, 0.3, -0.4], lSh: [0.4, 0.6, -1.0], lEl: [-0.4, 0, 0], rSh: [0.05, 0, 0.1] } };
  const T0 = { lieDur: 24 };
  return {
    dbg: S, kind: 'sleep', dur: 1e9, exit: { gx: 13.3, gz: 23.8, bx: 15.2, bz: 23.8 }, noEsc: false,
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      if (S.phase === 'sleep') {
        const cu = S.cu; const k1 = sm(1.2, 4.0, T), kiss = sm(6.5, 7.6, T) * (1 - sm(10.2, 11.2, T)), calm = sm(11, 13, T);
        P.x = lerp(cu.gx - 0.45, cu.gx, k1); P.z = hipZ + cu.gz * k1 + 0.05 * kiss; P.y = ry + cu.gy; P.h = 0; bf.x = cu.bx; bf.z = hipZ; bf.y = ry + cu.by; bf.h = 0;
        g.lie = damp(g.lie, 1, 6, dt); b.lie = damp(b.lie, 1, 6, dt); g.roll = cu.gr * k1; b.roll = cu.br; g.rollLift = cu.gl; b.rollLift = cu.bl; g.sit = b.sit = 0; g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
        const br = Math.sin(T * 1.1) * 0.012;
        const flat = { head: [0, 0, 0], rSh: [0.05, 0, 0.2], lSh: [0.05, 0, -0.2] };
        const gHug = { head: [0, 0.2, 0.6], rSh: [-1.3, 0, 0.3], rEl: [-0.6, 0, 0], lSh: [0, 0, -0.1] }, gKiss = { head: [-0.12, 0.35, 0.7], rSh: [-1.5, -0.1, 0.35], rEl: [-0.9, 0, 0], lSh: [0, 0, -0.1] }, gSleep = cu.gp;
        const bHug = { head: [0, 0.3, -0.4], lSh: [-0.8, -0.5, -0.9], lEl: [-1.2, 0, 0], rSh: [0.05, 0, 0.1] }, bKiss = { head: [0.25, 0.75, -0.5], lSh: [-0.8, -0.5, -0.9], lEl: [-1.2, 0, 0], rSh: [0.05, 0, 0.1] }, bSleep = cu.bp;
        let gpose = mixOv(flat, gHug, k1 * (1 - calm)), bpose = mixOv(flat, bHug, k1 * (1 - calm)); gpose = mixOv(gpose, gKiss, kiss); bpose = mixOv(bpose, bKiss, kiss); gpose = mixOv(gpose, gSleep, calm); bpose = mixOv(bpose, bSleep, calm);
        setOv(g, mixOv(gpose, { torso: [br, 0, 0] }, 0.5), dt, 1); setOv(b, mixOv(bpose, { torso: [br, 0, 0] }, 0.5), dt, 1);
        g.eyesClosed = T > 12 ? 1 : (kiss > 0.3 ? 0.95 : 0.15); b.eyesClosed = T > 12.5 ? 1 : (kiss > 0.3 ? 0.9 : 0.1); g.smile = b.smile = T > 12 ? 0.5 : 1;
        if (T > 1 && S.said < 1) { S.said = 1; G.say(bf, 'Come here, baby… let me hold you 🤍', 3200); }
        if (T > 5.2 && S.said < 2) { S.said = 2; G.say(P, 'Mmm… I love you 💗', 2400); }
        if (T > 8 && S.said < 3) { S.said = 3; burstHearts(BX, 1.6, hipZ - 0.6, 6); sfx('aww'); G.say(bf, '*kiss* Goodnight, my love 🌙', 3000); }
        if (T > 12.5 && S.said < 3.5) { S.said = 3.5; G.say(P, 'Goodnight… 💤', 2200); }
        zs.forEach((sp, i) => { const k = ((T * 0.28 + i / 6) % 1); sp.visible = T > 4; const who = i % 2 ? gx : bx; sp.position.set(who + Math.sin(k * 6 + i) * 0.1, 1.45 + k * 0.9, hipZ - 0.75 - k * 0.1); const s = 0.12 + k * 0.2; sp.scale.set(s, s, s); sp.material.opacity = Math.sin(k * Math.PI) * 0.9; });
        if (T > T0.lieDur && S.said < 4) { S.said = 4; (async () => { await fade(true, 1400); caption('The next morning ☀️', 3200); G.setSky('sunrise', true); G.lampMul = 0.9; musicStop(); setTimeout(() => cs && cs.kind === 'sleep' && musicStart('slow'), 300);
            // wake: sit up in bed
            S.phase = 'wake'; S.wake = 0; zs.forEach((z) => z.visible = false); g.lie = b.lie = 0; g.eyesClosed = b.eyesClosed = 0.6; await fade(false, 1600); })(); S.said = 4; }
      } else {
        S.wake += dt; const w = S.wake;
        P.x = gx; P.z = 19.95; P.h = 0; P.y = sitRoot(0.9 + 0.05, g.scale); bf.x = bx; bf.z = 19.95; bf.h = 0; bf.y = sitRoot(0.95, 1);
        g.sit = damp(g.sit, 1, 6, dt); b.sit = damp(b.sit, 1, 6, dt); g.lie = b.lie = 0; g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
        const stretch = sm(1.2, 2.4, w) - sm(5, 6, w); const yawn = sm(2.2, 2.8, w) * (1 - sm(4.6, 5.4, w));
        setOv(g, { rSh: [-2.7 * stretch, 0, 0.3 * stretch + 0.07], lSh: [-2.7 * stretch, 0, -0.3 * stretch - 0.07], rEl: [-0.2 * stretch - 0.5, 0, 0], lEl: [-0.2 * stretch - 0.5, 0, 0], lHip: [-1.45, 0, 0.03], rHip: [-1.45, 0, -0.03], lKnee: [0.3, 0, 0], rKnee: [0.3, 0, 0], torso: [-0.1 * stretch, 0, 0], head: [-0.15 * stretch, 0, 0] }, dt);
        setOv(b, { lHip: [-1.45, 0, 0.03], rHip: [-1.45, 0, -0.03], lKnee: [0.3, 0, 0], rKnee: [0.3, 0, 0], rSh: [-0.6, 0.2, 0.1], rEl: [-0.5, 0, 0], head: [0, 0.35, 0] }, dt);
        g.openMouth = yawn * 0.8; g.eyesClosed = w < 1.8 ? 0.7 : (w < 5 && w > 2.4 && w < 4.4 ? 0.9 * yawn : 0); b.eyesClosed = w < 1.2 ? 0.6 : 0; g.smile = b.smile = w > 5 ? 1 : 0.4;
        if (w > 5.4 && S.said < 5) { S.said = 5; G.say(bf, 'Good morning, beautiful ☀️ You look gorgeous even right after waking up 😍', 5200); burstHearts(BX, 1.9, 19.9, 6); sfx('aww'); }
        if (w > 11 && S.said < 6) { S.said = 6; G.say(P, 'Good morning, handsome 💗', 3400); }
        if (w > 15.5 && S.said < 7) { S.said = 7; endScene(); }
      }
    },
    cam(c, dt) {
      const T = S.t; if (S.phase === 'sleep') { const k = sm(0, 24, T); c.position.set(lerp(16.4, 14.6, k), lerp(2.3, 2.5, k), lerp(23.6, 21.0, k)); c.lookAt(lerp(14.3, 14.4, k), 1.2, 19.1); setFov(c, lerp(52, 40, k)); }
      else { c.position.set(14.2 + Math.sin(S.wake * 0.2) * 0.4, 1.8, 22.3); c.lookAt(BX, 1.4, 19.9); setFov(c, 46); }
    },
    prompt: () => S.phase === 'sleep' ? 'Sweet dreams 💤  ·  Esc to wake up' : null,
    onAct() {}, teardown() { G.lampMul = 1; [G.girl.m, bf.p.m].forEach((m) => { m.shoe.visible = true; m.sole.visible = true; }); G.girl.applyOutfit(G.save.outfit); dressBF(BF_OUTFIT); },
  };
}


// ------------------------------------------------------------------ TV time on the sofa (sit close, hold hands, head on shoulder)
function sceneTV() {
  G.lampMul = 0.55; const SX = 28.78, SY = 0.8, zb = 21.9, zg = 22.45;
  const S = { t: 0, said: 0, ch: -1, nextCh: 11 }; S.tv = { gHand: [-0.55, -0.2, 0.15], gEl: [-0.9, 0, 0], bHand: [-0.55, 0.2, -0.15], bEl: [-0.9, 0, 0], gHead: [0.05, 0, 0.35], bHead: [0, 0, 0] };
  return {
    dbg: S, kind: 'tv', dur: 80, exit: { gx: 27.0, gz: 22.9, bx: 27.0, bz: 21.3 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player, tv = S.tv;
      P.x = SX; P.z = zg; P.y = sitRoot(SY, g.scale); P.h = -Math.PI / 2; bf.x = SX; bf.z = zb; bf.y = sitRoot(SY, 1); bf.h = -Math.PI / 2;
      g.sit = damp(g.sit, 1, 6, dt); b.sit = damp(b.sit, 1, 6, dt); g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
      const snug = sm(1.5, 5, T), laugh = Math.max(0, Math.sin(T * 0.37 + 1)) > 0.93 ? 1 : 0, kiss = sm(30, 31, T) * (1 - sm(34, 35, T));
      const hold = sm(8, 11, T), sw = Math.sin(T * 1.2) * 0.01;
      const gArm = { rSh: mixArr([-0.1, 0, 0.1], tv.gHand, hold), rEl: mixArr([-0.5, 0, 0], tv.gEl, hold), lSh: [-0.35, 0, -0.1], lEl: [-0.6, 0, 0] };
      const bArm = { lSh: mixArr([-0.1, 0, -0.1], tv.bHand, hold), lEl: mixArr([-0.5, 0, 0], tv.bEl, hold), rSh: [-0.5, 0.1, 0.1], rEl: [-0.9, 0, 0] };
      setOv(g, { ...gArm, head: [0.04 - 0.1 * laugh + 0.05 * kiss, 0, tv.gHead[2] * snug + 0.2 * kiss + (laugh ? 0.05 * Math.sin(T * 14) : 0)], torso: [0.02 + sw, 0, -0.1 * snug] }, dt);
      setOv(b, { ...bArm, head: [0.05 + 0.2 * kiss, 0.5 * kiss, -0.1 * kiss], torso: [0.02 - sw, 0, 0.05 * snug] }, dt);
      g.smile = 0.9; b.smile = 0.8; g.openMouth = laugh * 0.5; g.eyesClosed = kiss > 0.4 ? 0.9 : 0; b.eyesClosed = kiss > 0.4 ? 0.8 : 0;
      // eyes follow the screen, now and then a glance at each other
      const glance = Math.sin(T * 0.23) > 0.9;
      g.lookTarget = glance ? { x: bf.x, y: 1.4, z: bf.z } : { x: 21.5, y: 1.5, z: 22.1 }; b.lookTarget = glance ? { x: P.x, y: 1.35, z: P.z } : { x: 21.5, y: 1.5, z: 22.1 };
      if (T > S.nextCh) { S.nextCh = T + 14; G.tvNext && G.tvNext(); }
      if (T > 2.5 && S.said < 1) { S.said = 1; G.say(bf, 'Come closer, I won’t bite 😘', 3200); }
      if (T > 6 && S.said < 2) { S.said = 2; G.say(P, '*cuddles in* This is my favourite place 🥰', 3400); burstHearts(SX, 1.7, (zb + zg) / 2, 4); }
      if (T > 12 && S.said < 3) { S.said = 3; G.say(bf, 'Holding your hand is my favourite part 🤝', 3600); }
      if (T > 22 && S.said < 4) { S.said = 4; G.say(P, 'Hehe look at that 😂', 2600); }
      if (T > 29.5 && S.said < 5) { S.said = 5; G.say(bf, '*kiss on the forehead* 💋', 2800); burstHearts(SX, 1.8, (zb + zg) / 2, 6); sfx('aww'); }
      if (T > 46 && S.said < 6) { S.said = 6; G.say(P, 'Don’t move… I’m so comfy 😴', 3200); }
      if (T > 62 && S.said < 7) { S.said = 7; G.say(bf, 'Movie night with you > everything 💞', 3600); }
    },
    cam(c, dt) { const T = S.t; c.position.set(25.1 + 0.25 * Math.sin(T * 0.15), 1.3, 22.1 + 0.3 * Math.sin(T * 0.11)); c.lookAt(SX, 1.0, (zb + zg) / 2); setFov(c, 50); },
    prompt: () => 'Press E to change channel 📺  ·  Esc to stop',
    onAct() { G.tvNext && G.tvNext(); }, teardown() { G.lampMul = 1; },
  };
}
const Mv = new THREE.Vector3(), Mo = new THREE.Vector3(), Mg = new THREE.Vector3(), Mb = new THREE.Vector3();
const mixArr = (a, b, w) => a.map((v, i) => v + (b[i] - v) * w);

// ------------------------------------------------------------------ candle-light dinner (he asks "are you hungry?", cooks spaghetti, serves drinks)
const mkFork = () => { const f = new THREE.Group(); const m = M('#e6e6ee', { type: 'phong', shininess: 90 }); CY(0.0028, 0.0028, 0.11, m, 0, -0.055, 0, f); [-0.006, 0, 0.006].forEach((x) => CY(0.0013, 0.0013, 0.035, m, x, -0.125, 0, f)); B(0.016, 0.004, 0.003, m, 0, -0.108, 0, f); return f; };
const mkGlass = (col = '#e0457b') => { const g = new THREE.Group(); const gm = M('#ffffff', { type: 'phong', transparent: true, opacity: 0.3, shininess: 120 }); CY(0.034, 0.018, 0.075, gm, 0, 0.095, 0, g); CY(0.0035, 0.0035, 0.07, gm, 0, 0.04, 0, g); CY(0.026, 0.026, 0.004, gm, 0, 0.004, 0, g); CY(0.03, 0.017, 0.035, M(col, { transparent: true, opacity: 0.85 }), 0, 0.083, 0, g); return g; };
const mkPlate = () => { const g = new THREE.Group(); CY(0.15, 0.1, 0.02, M('#ffffff', { type: 'phong', shininess: 70 }), 0, 0.01, 0, g); const pasta = new THREE.Mesh(new THREE.TorusKnotGeometry(0.045, 0.016, 90, 8, 2, 5), M('#f4c95d')); pasta.rotation.x = Math.PI / 2; pasta.position.y = 0.05; pasta.scale.setScalar(1.2); g.add(pasta); const sauce = SP(0.05, M('#c43a2a'), 0, 0.085, 0, g, false, 1, 0.5, 1); SP(0.012, M('#3f8f4a'), 0.015, 0.1, 0.0, g, false, 1.4, 0.3, 0.8); SP(0.012, M('#3f8f4a'), -0.012, 0.1, 0.012, g, false, 1.4, 0.3, 0.8); g.userData.pasta = [pasta, sauce]; return g; };
const mkChair = (x, z, ry) => { const ch = GRP(x, 0.1, z, G.scene); ch.rotation.y = ry; CY(0.22, 0.22, 0.06, M('#f5a3c1'), 0, 0.46, 0, ch, true); B(0.4, 0.5, 0.05, M('#f5a3c1'), 0, 0.75, -0.2, ch, true); [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(([a, b]) => CY(0.018, 0.018, 0.46, M('#ffffff'), a, 0.23, b, ch)); return ch; };
function sceneDinner() {
  const prevSky = G.skyName || 'day'; const CX = 23.2, CZ = 16.0, TY = 0.1 + 0.78; const glowT = TX.glow();
  musicStart('lull'); G.lampMul = 0.5;
  const S = { t: 0, ph: 'cook', said: 0, pt: 0, eat: 0, toast: 0, sw: 0 };
  // ---- cooking props (pot on the stove)
  const pot = addProp(GRP(25.4, 1.06, 8.72, G.scene)); CY(0.14, 0.13, 0.15, M('#c9ccd6', { type: 'phong', shininess: 80 }), 0, 0.08, 0, pot, true); CY(0.145, 0.145, 0.02, M('#9aa0b0'), 0, 0.16, 0, pot); const lid = pot.children[pot.children.length - 1]; lid.visible = false;
  const spoon = new THREE.Group(); CY(0.007, 0.007, 0.26, M('#c9a06a'), 0, -0.1, 0, spoon); SP(0.025, M('#c9a06a'), 0, -0.23, 0, spoon, false, 1, 0.4, 0.8);
  const puffs = []; for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, opacity: 0, color: '#ffffff' })); sp.visible = false; G.scene.add(sp); addProp(sp); puffs.push(sp); }
  // ---- table props
  const chairB = addProp(mkChair(CX, 14.98, 0)); chairB.visible = false;
  const gx = 24.1, gz = CZ, bxx = CX, bzz = 15.1;
  const plateG = addProp(mkPlate()), plateB = addProp(mkPlate()); G.scene.add(plateG, plateB); plateG.position.set(CX + 0.5, TY, CZ + 0.08); plateB.position.set(CX - 0.12, TY, CZ - 0.52); plateG.visible = plateB.visible = false;
  const glG = addProp(mkGlass('#e0457b')), glB = addProp(mkGlass('#ffb347')); G.scene.add(glG, glB); glG.position.set(CX + 0.38, TY, CZ + 0.45); glB.position.set(CX + 0.4, TY, CZ - 0.5); glG.visible = glB.visible = false;
  const candles = addProp(new THREE.Group()); candles.position.set(CX, TY, CZ); G.scene.add(candles); candles.visible = false;
  const flames = []; [[0.0, 0.16], [0.0, -0.16]].forEach(([x, z]) => { const base = CY(0.012, 0.014, 0.26, M('#fff4e0'), x, 0.13, z, candles); const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffb25a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fl.position.set(x, 0.3, z); fl.scale.set(0.12, 0.12, 0.12); candles.add(fl); flames.push(fl); CY(0.045, 0.05, 0.01, M('#d9b36a', { type: 'phong' }), x, 0.005, z, candles); });
  const cl = new THREE.PointLight('#ffa95a', 0, 8, 1.5); cl.position.set(CX, TY + 0.4, CZ); G.scene.add(cl); addProp(cl);
  const petals = []; for (let i = 0; i < 8; i++) { const r = SP(0.025, M('#ff5c8a'), CX + (i % 4 - 1.5) * 0.18, TY + 0.005, CZ + (i < 4 ? 0.05 : -0.05) + Math.sin(i) * 0.06, G.scene, false, 1, 0.2, 1.3); addProp(r); r.visible = false; petals.push(r); }
  const fork1 = mkFork(), fork2 = mkFork(); fork1.rotation.set(0.5, 0, 0); fork2.rotation.set(0.5, 0, 0); fork1.position.set(0, -0.03, 0.01); fork2.position.set(0, -0.03, 0.01); G.girl.hand.add(fork1); bf.p.hand.add(fork2); addProp(fork1); addProp(fork2); fork1.visible = fork2.visible = false;
  const holdG = new THREE.Group(); G.girl.hand.add(holdG); const holdB = new THREE.Group(); bf.p.hand.add(holdB); addProp(holdG); addProp(holdB);
  dressBF(OUT.dinner); const Mc = new THREE.Vector3(), Mh = new THREE.Vector3();
  const serve = async () => { await fade(true, 800); S.ph = 'dine'; S.pt = 0; G.setSky('night', true); G.lampMul = 0.2; pot.visible = false; chairB.visible = true; plateG.visible = plateB.visible = glG.visible = glB.visible = candles.visible = true; petals.forEach((q) => q.visible = true); pot.children.forEach((c) => c.visible = false); caption('Dinner is served 🍝🕯️', 2800); await fade(false, 1100); };
  return {
    dbg: S, kind: 'dinner', dur: 1e9, exit: { gx: 24.6, gz: 17.4, bx: 22.6, bz: 17.4 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player; S.pt += dt; const pt = S.pt;
      if (S.ph === 'cook') {
        bf.x = 25.7; bf.z = 9.3; bf.h = Math.PI; bf.y = G.groundY(bf.x, bf.z); P.x = 24.4; P.z = 11.1; P.h = Math.PI - 0.5; P.y = G.groundY(P.x, P.z);
        b.armMode = 'cook'; b.arm = damp(b.arm, 1, 5, dt); g.armMode = 'none'; g.sit = b.sit = 0; g.speed = b.speed = 0;
        setOv(b, { torso: [0.12, Math.sin(T * 1.4) * 0.05, 0], head: [0.2, 0, 0] }, dt); setOv(g, { rSh: [-0.95, 0.45, 0.1], rEl: [-1.7, 0, 0], lSh: [-0.95, -0.45, -0.1], lEl: [-1.7, 0, 0], head: [0, 0, 0.1 * Math.sin(T * 0.8)] }, dt);
        g.smile = b.smile = 1; b.lookTarget = T < 4.2 ? { x: P.x, y: 1.45, z: P.z } : { x: 25.4, y: 1.1, z: 8.7 }; g.lookTarget = { x: bf.x, y: 1.5, z: bf.z };
        if (!spoon.parent) { b.hand.add(spoon); addProp(spoon); spoon.position.set(0, -0.03, 0); spoon.rotation.x = 0.6; }
        puffs.forEach((sp, i) => { const k = ((T * 0.45 + i / 7) % 1); sp.visible = T > 3.4; sp.position.set(25.4 + Math.sin(k * 5 + i) * 0.05, 1.3 + k * 0.7, 8.72); const sc = 0.12 + k * 0.28; sp.scale.set(sc, sc, sc); sp.material.opacity = Math.sin(k * Math.PI) * 0.4; });
        if (T > 1 && S.said < 1) { S.said = 1; G.say(bf, 'Hey love… are you hungry? 🥺', 3200); }
        if (T > 4.5 && S.said < 2) { S.said = 2; G.say(P, 'Starving, honestly 😭', 2600); }
        if (T > 7 && S.said < 3) { S.said = 3; G.say(bf, 'Sit tight — I’m making my special spaghetti 🍝', 3800); sfx('ding'); }
        if (T > 11.5 && S.said < 4) { S.said = 4; G.say(P, 'It smells SO good… 🤤', 2800); }
        if (T > 15 && S.said < 5) { S.said = 5; G.say(bf, 'Dinner is almost ready, my queen 👑', 2800); }
        if (T > 18 && S.said < 6) { S.said = 6; S.ph = 'transition'; serve(); }
      } else if (S.ph === 'transition') {
        // frozen while fading
      } else {
        puffs.forEach((sp) => sp.visible = false); if (spoon.parent) { spoon.parent.remove(spoon); }
        const lean = 0.22 * sm(14, 18, pt) + 0.05 * Math.sin(pt * 0.8);
        P.x = gx; P.z = gz; P.y = sitRoot(0.64, g.scale); P.h = -Math.PI / 2; bf.x = bxx; bf.z = bzz; bf.y = sitRoot(0.64, 1); bf.h = 0;
        g.sit = damp(g.sit, 1, 7, dt); b.sit = damp(b.sit, 1, 7, dt); g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
        // flicker
        const fk = 0.85 + 0.15 * Math.sin(T * 13) * Math.sin(T * 7.3); cl.intensity = 5.5 * fk * sm(0, 2, pt); flames.forEach((f, i) => { const sc = 0.11 + 0.025 * Math.sin(T * 11 + i * 2); f.scale.set(sc, sc * 1.4, sc); });
        // phases: 0-4 settle, 4-12 toast, 12-40 eat, 40-52 feed, 52-80 hold hands
        const toast = sm(5, 7, pt) * (1 - sm(11, 12.6, pt)), feedG = sm(26, 27, pt) * (1 - sm(29, 30, pt)), hold = sm(34, 38, pt) * (1 - sm(62, 66, pt));
        const bite = (ph) => Math.pow(Math.max(0, Math.sin((pt + ph) * 1.5)), 2);
        let eatW = sm(12.5, 14, pt) * (1 - hold);
        // table props
        const eatenG = clamp((pt - 14) / 50, 0, 0.8), eatenB = clamp((pt - 14.5) / 50, 0, 0.8); [[plateG, eatenG], [plateB, eatenB]].forEach(([pl, e]) => { const [pa, sa] = pl.userData.pasta; pa.scale.setScalar(1.2 - e * 0.9); sa.scale.set(1 - e, 0.5 * (1 - e), 1 - e); });
        fork1.visible = fork2.visible = eatW > 0.02 || feedG > 0.02;
        // glasses: in hands during the toast
        const inHand = toast > 0.05; if (inHand && glG.parent !== holdG) { holdG.add(glG); glG.position.set(0, -0.06, 0.0); glG.rotation.set(0, 0, 0); holdB.add(glB); glB.position.set(0, -0.06, 0.0); glB.rotation.set(0, 0, 0); } else if (!inHand && glG.parent === holdG) { G.scene.add(glG); glG.position.set(CX + 0.38, TY, CZ + 0.45); G.scene.add(glB); glB.position.set(CX + 0.4, TY, CZ - 0.5); }
        // base FK poses: hands resting on the table / eating
        const gE = bite(0), bE = bite(1.7);
        const gRest = { rSh: [-0.75, 0, 0.18], rEl: [-1.15, 0, 0], lSh: [-0.7, 0.1, -0.15], lEl: [-1.2, 0, 0] }, bRest = { lSh: [-0.75, 0, -0.18], lEl: [-1.15, 0, 0], rSh: [-0.7, -0.1, 0.15], rEl: [-1.2, 0, 0] };
        const gEat = { rSh: [-1.0 - 0.3 * gE, 0.1, 0.15], rEl: [-1.1 - 0.7 * gE, 0, 0] }, bEat = { rSh: [-1.0 - 0.3 * bE, -0.1, 0.1], rEl: [-1.1 - 0.7 * bE, 0, 0] };
        setOv(g, { ...mixOv(gRest, gEat, eatW), torso: [lean, 0, 0.04 * Math.sin(pt * 0.6)], head: [0.08 + 0.12 * gE * eatW, 0, 0], hips: [0, 0, 0] }, dt);
        setOv(b, { ...mixOv(bRest, bEat, eatW), torso: [lean, 0, 0], head: [0.06 + 0.12 * bE * eatW, 0.3 * (1 - eatW), 0] }, dt);
        // IK: toast (right hands meet over the candles) and hand-holding across the corner
        Mc.set(CX + 0.0, TY + 0.38, CZ + 0.0); Mh.set((gx + bxx) / 2 - 0.12, TY + 0.14, (gz + bzz) / 2 - 0.05);
        const ikG = {}, ikB = {};
        if (toast > 0.01) { ikG.r = { t: Mc.clone().add(new THREE.Vector3(0.03, 0, 0.03)), pole: [-0.5, -1, -0.3], w: toast }; ikB.r = { t: Mc.clone().add(new THREE.Vector3(-0.03, 0, -0.03)), pole: [-0.5, -1, -0.3], w: toast }; }
        if (hold > 0.01) { ikG.l = { t: Mh, pole: [0.5, -1, -0.2], w: hold }; ikB.r = { t: Mh, pole: [-0.5, -1, -0.2], w: hold }; }
        { // forks travel to their mouths
          const mouth = (pp, tgt, dirX, dirZ) => { pp.head.getWorldPosition(tgt); tgt.x += dirX * 0.1; tgt.z += dirZ * 0.1; tgt.y -= 0.14; };
          mouth(g, Mg, -1, 0); mouth(b, Mb, 0, 1);
          const wg = gE * eatW * (1 - toast), wb = bE * eatW * (1 - toast) * (1 - hold);
          if (wg > 0.01 && !ikG.r) ikG.r = { t: Mg, pole: [-0.6, -1, 0.2], w: Math.min(1, wg * 1.6) }; if (wb > 0.01 && !ikB.r) ikB.r = { t: Mb, pole: [-0.6, -1, 0.2], w: Math.min(1, wb * 1.6) };
        }
        g.ik = Object.keys(ikG).length ? ikG : null; b.ik = Object.keys(ikB).length ? ikB : null;
        g.smile = b.smile = 0.9; g.eyesClosed = b.eyesClosed = 0; g.openMouth = 0.4 * gE * eatW;
        const toBoth = (toast > 0.2 || hold > 0.2 || pt < 5 || feedG > 0.1);
        g.lookTarget = toBoth ? { x: bf.x, y: 1.42, z: bf.z } : { x: gx - 0.5, y: 0.95, z: gz }; b.lookTarget = toBoth ? { x: P.x, y: 1.42, z: P.z } : { x: bxx, y: 0.95, z: bzz + 0.5 };
        if (pt > 0.6 && S.said < 7) { S.said = 7; G.say(bf, 'Cheers to us 🥂', 2600); }
        if (pt > 3.6 && S.said < 8) { S.said = 8; G.say(P, 'To you… always 💗', 2800); }
        if (pt > 6.6 && S.said < 9) { S.said = 9; sfx('ding'); burstHearts(CX, 1.5, CZ, 4); }
        if (pt > 17 && S.said < 10) { S.said = 10; G.say(bf, 'So… how is it? 👀', 2600); }
        if (pt > 20 && S.said < 11) { S.said = 11; G.say(P, 'Best spaghetti I’ve ever had 😍', 3200); }
        if (pt > 25 && S.said < 12) { S.said = 12; G.say(P, 'Open up — try a bite from my plate 😋', 3200); }
        if (pt > 31 && S.said < 13) { S.said = 13; G.say(bf, 'You’re spoiling me 🥰', 2600); burstHearts(CX, 1.5, CZ, 3); }
        if (pt > 38 && S.said < 14) { S.said = 14; G.say(bf, 'Can I hold your hand? 🤍', 2800); }
        if (pt > 44 && S.said < 15) { S.said = 15; G.say(P, 'You make every night feel like a movie 🎬', 3600); burstHearts(CX, 1.7, CZ, 6); sfx('aww'); }
        if (pt > 54 && S.said < 16) { S.said = 16; G.say(bf, 'I love you, Nia 💞', 3600); }
        if (pt > 68 && S.said < 17) { S.said = 17; endScene(); }
      }
    },
    cam(c, dt) {
      if (S.ph === 'cook') { c.position.set(28.6 - 0.4 * Math.sin(S.t * 0.2), 1.55, 11.3); c.lookAt(25.2, 1.2, 9.6); setFov(c, 52); }
      else { const k = sm(0, 60, S.pt); c.position.set(lerp(21.7, 22.2, k), lerp(1.85, 1.7, k), lerp(17.8, 17.9, k)); c.lookAt(CX + 0.35, 0.98, CZ - 0.45); setFov(c, 48); }
    },
    prompt: () => S.ph === 'cook' ? 'He’s cooking for you 🍝  ·  Esc to skip' : 'Candle-light dinner 🕯️  ·  Esc to stop',
    onAct() { burstHearts(CX, 1.5, CZ, 5); sfx('aww'); },
    teardown() { G.lampMul = 1; G.setSky(prevSky, true); [fork1, fork2, spoon].forEach((o) => o.parent && o.parent.remove(o)); },
  };
}

function setFov(c, f) { if (Math.abs(c.fov - f) > 0.1) { c.fov = f; c.updateProjectionMatrix(); } }


// ------------------------------------------------------------------ pooja at the ghar ka mandir
const _q = new THREE.Quaternion();
const V3 = () => new THREE.Vector3();
function uprightIn(o) { if (!o.parent) return; o.parent.getWorldQuaternion(_q).invert(); o.quaternion.copy(_q); }
function scenePray() {
  const MD = G.mandir, FL = 0.1, GX = 36.55, BX = 37.2, PZ = 23.42;
  const S = { t: 0, said: 0, bt: 0, bb: 0, hold: false }; musicStart('pooja'); G.lampMul = 0.7; MD.light(true, true); MD.smokeOn = true;
  const bell = MD.bell, thali = MD.thali;
  const gN = { l: V3(), r: V3() }, bN = { l: V3(), r: V3() }, gS = { l: V3(), r: V3() }, gF = { l: V3(), r: V3() }, gT = { l: V3(), r: V3() }, hp = V3(), hq = V3();
  const dot = SP(0.0075, M('#d3202a'), 0, 0.052, 0.086, G.girl.head, false, 1, 1, 0.45, 10); dot.visible = false; addProp(dot);
  const put = () => { MD.g.add(thali); MD.g.add(bell); thali.position.set(MD.thaliHome.x, MD.thaliHome.y, MD.thaliHome.z); bell.position.set(MD.bellHome.x, MD.bellHome.y, MD.bellHome.z); thali.quaternion.identity(); bell.quaternion.identity(); };
  return {
    dbg: S, kind: 'pray', dur: 40, exit: { gx: 36.6, gz: 24.9, bx: 35.3, bz: 24.9 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      const turn = sm(31.0, 32.4, T), gx = P.x = GX + 0.0 * turn, bx = bf.x = BX - 0.12 * turn; P.z = bf.z = PZ; P.y = bf.y = FL;
      P.h = Math.PI - turn * Math.PI / 2; bf.h = Math.PI + turn * Math.PI / 2;   // after the prayer they turn to face each other
      g.sit = b.sit = 0; g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
      const bow1 = sm(2.8, 4.2, T) * (1 - sm(5.0, 6.4, T)), bow2 = sm(22.0, 23.4, T) * (1 - sm(24.4, 25.8, T)), bowF = sm(27.4, 28.4, T) * (1 - sm(29.6, 30.6, T));
      const circ = sm(7.0, 8.2, T) * (1 - sm(20.6, 21.6, T)), th = -T * 2.6;
      const nam = (V, x, z, y) => { V.l.set(x - 0.01, y, z - 0.2); V.r.set(x + 0.01, y, z - 0.2); };
      nam(gN, gx, PZ, FL + 1.15); nam(bN, bx, PZ, FL + 1.3);
      // her: shelf (thali on her right, bell on her left) and the aarti position in front
      gS.r.set(MD.x + MD.thaliHome.x, FL + MD.thaliHome.y + 0.06, MD.z + MD.thaliHome.z); gS.l.set(MD.x + MD.bellHome.x, FL + MD.bellHome.y + 0.08, MD.z + MD.bellHome.z);
      gF.r.set(gx + 0.12 + Math.cos(th) * 0.12 * circ, FL + 1.2 + Math.sin(th) * 0.12 * circ, PZ - 0.36); gF.l.set(gx - 0.16, FL + 1.24 + Math.sin(T * 18) * 0.02 * circ, PZ - 0.28);
      const s1 = sm(2.6, 4.2, T), s2 = sm(5.6, 7.0, T), s3 = sm(21.4, 22.8, T), s4 = sm(24.8, 26.2, T);
      ['l', 'r'].forEach((k) => { gT[k].copy(gN[k]).lerp(gS[k], s1).lerp(gF[k], s2).lerp(gS[k], s3).lerp(gN[k], s4); });
      // tilak: his right hand goes to her forehead
      let bik = { l: { t: bN.l, pole: [0.6, -1, -0.45], w: 1 }, r: { t: bN.r, pole: [-0.6, -1, -0.45], w: 1 } };
      const til = sm(33.0, 34.2, T) * (1 - sm(36.6, 37.6, T));
      if (turn > 0.5) { g.head.getWorldPosition(hp); hq.set(Math.sin(P.h), 0, Math.cos(P.h)); hp.addScaledVector(hq, 0.13); hp.y += 0.03; bN.r.lerp(hp, til); bN.l.set(bx + 0.0, FL + 1.0, PZ - 0.1).lerp(bN.l, 0); }
      const ar = (V, o) => ({ l: { t: V.l, pole: [0.6, -1, -0.45], w: 1 }, r: { t: V.r, pole: [-0.6, -1, -0.45], w: 1 } });
      g.ik = ar(gT); b.ik = turn > 0.5 ? { l: { t: bN.l, pole: [0.5, -1, -0.3], w: 1 }, r: { t: bN.r, pole: [-0.5, -1, -0.5], w: 1 } } : ar(bN);
      if (turn > 0.5) { g.ik = { l: { t: V3().set(gx - 0.01, FL + 1.15, PZ - 0.2), pole: [0.6, -1, -0.45], w: 1 }, r: { t: V3().set(gx + 0.01, FL + 1.15, PZ - 0.2), pole: [-0.6, -1, -0.45], w: 1 } }; }
      // pick up / put down the thali + bell
      if (T > 4.7 && T < 23.7 && !S.hold) { S.hold = true; g.hand.add(thali); g.handL.add(bell); thali.position.set(0, 0, 0); bell.position.set(0, 0, 0); MD.ring(); }
      if (T >= 23.7 && S.hold) { S.hold = false; put(); }
      if (S.hold) { uprightIn(thali); uprightIn(bell); bell.rotation.x += Math.sin(T * 18) * 0.3 * circ; }
      const tw = bow1 + bow2;
      setOv(g, { torso: [0.5 * tw + 0.25 * bowF + 0.02, 0, 0], head: [0.12 + 0.25 * bowF - 0.1 * til, 0, 0], hips: [-0.2 * tw, 0, 0] }, dt);
      setOv(b, { torso: [0.06 + 0.32 * bowF * (1 - turn), 0, 0], head: [0.22 + 0.2 * bowF * (1 - turn) - 0.2 * turn, 0, 0] }, dt);
      g.smile = 0.5 + 0.4 * turn; b.smile = 0.5 + 0.4 * turn; g.eyesClosed = (T > 2 && T < 33) ? 0.9 : (til > 0.2 ? 0.8 : 0); b.eyesClosed = (T > 2 && T < 31) ? 0.9 : 0;
      g.lookTarget = turn > 0.5 && T > 35 ? { x: bf.x, y: 1.5, z: bf.z } : null; b.lookTarget = turn > 0.5 ? { x: P.x, y: 1.5, z: P.z } : null;
      dot.visible = T > 34.6;
      if (S.hold && circ > 0.5) { S.bt -= dt; if (S.bt <= 0) { S.bt = 0.42; sfx('ting'); } S.bb -= dt; if (S.bb <= 0) { S.bb = 2.6; sfx('bell'); } }
      if (T > 1.5 && S.said < 1) { S.said = 1; G.say(bf, 'Om Gan Ganapataye Namah 🙏', 4200); }
      if (T > 8 && S.said < 2) { S.said = 2; caption('🪔 Aarti 🔔', 3000); }
      if (T > 14 && S.said < 3) { S.said = 3; G.say(P, 'Ganpati Bappa… Morya 💛', 3600); }
      if (T > 28 && S.said < 4) { S.said = 4; G.say(bf, 'Ganpati Bappa Morya! 🙏', 3000); }
      if (T > 32.6 && S.said < 5) { S.said = 5; G.say(bf, 'Come… let me put the tilak 🔴', 3400); }
      if (T > 36.5 && S.said < 6) { S.said = 6; burstHearts(P.x, 1.9, P.z, 8); sfx('aww'); G.say(P, 'Thank you for praying with me 🥹💞', 3600); }
    },
    cam(c, dt) {
      const T = S.t; let x, y, z, lx = 36.7, ly = 1.25, lz = 22.7, f = 46;
      if (T < 7) { x = 39.0 - T * 0.2; y = 1.7; z = 25.9; f = 52; lz = 23.0; ly = 1.2; }
      else if (T < 22) { const k = (T - 7) / 15; x = 34.0 + k * 0.6; y = 1.45; z = 24.9 - k * 0.3; lx = 36.6; lz = 22.9; f = 50; }
      else if (T < 31) { x = 36.9; y = 1.55; z = 25.8; lx = 36.8; ly = 1.2; lz = 22.8; f = 50; }
      else { x = 36.0; y = 1.45; z = 25.7; lx = 36.9; ly = 1.4; lz = 23.4; f = 42; }
      c.position.set(x, y, z); c.lookAt(lx, ly, lz); setFov(c, f);
    },
    prompt: () => 'Praying together 🙏  ·  Esc to stop',
    onAct() { MD.ring(); },
    teardown() { G.lampMul = 1; MD.smokeOn = false; const g = G.girl, b = bf.p; if (S.hold) put(); g.ik = b.ik = null; dot.visible = false; },
  };
}

// ------------------------------------------------------------------ shower + face wash (frosted glass keeps it modest)
function sceneShower() {
  const S = { t: 0, step: 0, st: 0, said: 0 }; G.lampMul = 0.9;
  const g0 = G.girl, FL = 0.1, SX = 15.45, SZ = 9.15, VX = 16.4, VZ = 16.35;
  const steps = [{ n: 'Shower on 🚿', d: 7, c: 'The water is lovely and warm 🚿' }, { n: 'Shampoo 🧴', d: 10, c: 'Shampoo time 🧴' }, { n: 'Soap 🧼', d: 10, c: 'Soap and bubbles 🧼' }, { n: 'Rinse 💦', d: 6, c: 'Rinsing off 💦' }, { n: 'Face wash 🫧', d: 12, c: 'Face wash time 🫧' }, { n: 'Towel dry 🧖‍♀️', d: 8, c: 'All fresh and clean ✨' }];
  const frost = M('#e9f6fa', { transparent: true, opacity: 0.84, depthWrite: false });
  const f1 = B(0.045, 1.4, 2.0, frost, 16.7, 0.1 + 0.8, 9.3, G.scene), f2 = B(2.0, 1.4, 0.045, frost, 15.7, 0.1 + 0.8, 10.3, G.scene); addProp(f1); addProp(f2);
  // water
  const N = 170, pos = new Float32Array(N * 3), vel = []; for (let i = 0; i < N; i++) vel.push(0.3 + Math.random() * 0.7);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const water = new THREE.Points(wg, new THREE.PointsMaterial({ color: '#d4ecff', size: 0.032, transparent: true, opacity: 0.85, depthWrite: false })); water.frustumCulled = false; G.scene.add(water); addProp(water);
  const spray = (i, t) => { const k = (t * vel[i] * 1.4 + i * 0.137) % 1; const a = i * 2.399; const r = 0.05 + k * 0.55 * ((i % 7) / 7 + 0.2); pos[i * 3] = 14.98 + Math.cos(a) * r * 0.9; pos[i * 3 + 1] = 2.2 - k * 2.05; pos[i * 3 + 2] = 8.42 + Math.sin(a) * r * 0.9 + k * 0.45 + 0.1; };
  // foam, bubbles, towel
  const foamM = M('#ffffff', { transparent: true, opacity: 0.96 }); const foam = new THREE.Group(); g0.head.add(foam); addProp(foam);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, e = 0.4 + (i % 5) * 0.16; const r = 0.1 + (i % 3) * 0.012; SP(0.028 + (i % 4) * 0.007, foamM, Math.cos(a) * Math.sin(e) * r * 0.95, Math.cos(e) * r * 1.1 + 0.015, Math.sin(a) * Math.sin(e) * r, foam); }
  foam.visible = false;
  const faceFoam = new THREE.Group(); g0.head.add(faceFoam); addProp(faceFoam);
  [[-0.045, -0.02, 0.078], [0.045, -0.02, 0.078], [0, -0.075, 0.07], [0, 0.05, 0.083], [-0.02, -0.045, 0.09], [0.022, -0.04, 0.09], [-0.06, 0.02, 0.07], [0.06, 0.02, 0.07], [0, -0.01, 0.1]].forEach(([x, y, z], i) => SP(0.014 + (i % 3) * 0.004, foamM, x, y, z, faceFoam, false, 1, 0.8, 0.6)); faceFoam.visible = false;
  const towel = new THREE.Group(); g0.head.add(towel); addProp(towel); SP(0.13, M('#f7c6d9'), 0, 0.045, -0.012, towel, false, 1, 0.78, 1.1); SP(0.05, M('#f7c6d9'), 0, 0.12, -0.04, towel, false, 1, 0.9, 1.1); B(0.2, 0.012, 0.01, M('#fff'), 0, 0.07, 0.085, towel).rotation.x = 0.2; towel.visible = false;
  const bubs = []; for (let i = 0; i < 18; i++) { const b = SP(0.035 + (i % 4) * 0.012, M('#dff4ff', { type: 'phong', transparent: true, opacity: 0.45, shininess: 120 }), 0, 0, 0, G.scene); b.visible = false; addProp(b); bubs.push({ b, ph: i / 18, a: i * 2.1 }); }
  const rinseT = V3(), hp = V3(), hq = V3(), hk = { l: V3(), r: V3() };
  let sfxT = 0;
  const go = (k) => { S.step = k; S.st = 0; caption(steps[k].c, 2600); G.toast && 0; sfx('pop'); if (k === 4) { G.girl.m && 0; } };
  const loopSnd = () => { sfx('whoosh'); };
  return {
    dbg: S, kind: 'shower', dur: 999, exit: { gx: 18.8, gz: 16.0, bx: 19.3, bz: 19.4 },
    update(dt) {
      const T = S.t += dt; S.st += dt; const g = G.girl, b = bf.p, P = G.player, k = S.step, st = S.st;
      if (st > steps[k].d && k < steps.length - 1) go(k + 1); else if (st > steps[k].d && k === steps.length - 1) { if (!S.done) { S.done = true; setTimeout(() => cs && endScene(), 1200); } }
      const inSh = k <= 3;
      // positions
      if (inSh) { P.x = SX; P.z = SZ; P.h = Math.PI + 0.55; } else { P.x = VX; P.z = VZ; P.h = 1.15; }
      P.y = FL; bf.x = 19.3; bf.z = 19.5; bf.y = FL; bf.h = Math.PI; g.sit = b.sit = 0; g.speed = b.speed = 0; g.armMode = b.armMode = 'none'; b.ik = null;
      // visuals per step
      water.visible = inSh && k !== 5; foam.visible = k === 1 || k === 2 || (k === 3 && st < 2.5); faceFoam.visible = k === 4 && st > 1.2 && st < 9; towel.visible = k >= 4;
      f1.visible = f2.visible = inSh; if (water.visible) { for (let i = 0; i < N; i++) spray(i, T); wg.attributes.position.needsUpdate = true; sfxT -= dt; if (sfxT <= 0) { sfxT = 0.7; loopSnd(); } }
      bubs.forEach((o) => { const show = k === 2 || (k === 1 && st > 4); o.b.visible = show; if (show) { const u = (T * 0.25 + o.ph) % 1; o.b.position.set(SX + Math.cos(o.a) * (0.25 + u * 0.2), 1.1 + u * 1.2, SZ + Math.sin(o.a) * (0.25 + u * 0.2)); o.b.scale.setScalar(0.7 + u * 0.5); } });
      // arms
      g.head.getWorldPosition(hp); const sx = Math.sin(P.h), cz = Math.cos(P.h), lx = cz, lz = -sx; // character's left (local +x)
      let ik = null;
      if (k === 1) { const w = sm(0, 1, st), t = st * 7; hk.l.set(hp.x + lx * 0.1 + sx * 0.0, hp.y + 0.13 + Math.sin(t) * 0.025, hp.z + lz * 0.1); hk.r.set(hp.x - lx * 0.1, hp.y + 0.13 + Math.sin(t + 2) * 0.025, hp.z - lz * 0.1); ik = { l: { t: hk.l, pole: [0.9, -0.5, -0.2], w }, r: { t: hk.r, pole: [-0.9, -0.5, -0.2], w } }; }
      else if (k === 2) { const t = st * 3.2; hk.l.set(hp.x + lx * 0.3, hp.y - 0.1 + Math.sin(t) * 0.12, hp.z + lz * 0.3 + sx * 0.1); hk.r.set(hp.x - lx * 0.2 + Math.sin(t + 1) * 0.1, hp.y - 0.25 + Math.cos(t) * 0.1, hp.z - lz * 0.2 + sx * 0.2); ik = { l: { t: hk.l, pole: [0.8, -1, 0], w: 1 }, r: { t: hk.r, pole: [-0.8, -1, 0], w: 1 } }; }
      else if (k === 3) { hk.l.set(hp.x + lx * 0.12, hp.y + 0.12, hp.z + lz * 0.12); hk.r.set(hp.x - lx * 0.12, hp.y + 0.12, hp.z - lz * 0.12); ik = { l: { t: hk.l, pole: [0.9, -0.5, -0.2], w: 0.6 * (1 - sm(1, 5, st)) + 0.001 }, r: { t: hk.r, pole: [-0.9, -0.5, -0.2], w: 0.6 * (1 - sm(1, 5, st)) + 0.001 } }; }
      else if (k === 4) { const t = st * 6, fw = Math.sin(P.h), fz = Math.cos(P.h); const washing = st < 9; hk.l.set(hp.x + lx * 0.055 + fw * 0.1, hp.y - 0.03 + Math.sin(t) * 0.016, hp.z + lz * 0.055 + fz * 0.1); hk.r.set(hp.x - lx * 0.055 + fw * 0.1, hp.y - 0.03 + Math.sin(t + 3) * 0.016, hp.z - lz * 0.055 + fz * 0.1); ik = { l: { t: hk.l, pole: [0.8, -1, -0.2], w: 1 }, r: { t: hk.r, pole: [-0.8, -1, -0.2], w: 1 } }; if (!washing) { hk.l.set(VX + 0.1, 1.05, VZ + 0.45); hk.r.set(VX - 0.1, 1.05, VZ + 0.45); } }
      else if (k === 5) { const fw = Math.sin(P.h), fz = Math.cos(P.h); hk.l.set(hp.x + lx * 0.07 + fw * 0.12, hp.y - 0.03 + Math.sin(st * 4) * 0.01, hp.z + lz * 0.07 + fz * 0.12); hk.r.set(hp.x - lx * 0.07 + fw * 0.12, hp.y - 0.03 - Math.sin(st * 4) * 0.01, hp.z - lz * 0.07 + fz * 0.12); ik = { l: { t: hk.l, pole: [0.8, -1, -0.2], w: 1 }, r: { t: hk.r, pole: [-0.8, -1, -0.2], w: 1 } }; }
      g.ik = ik;
      setOv(g, { head: [k === 1 ? -0.22 : (k === 3 ? -0.3 : 0.05), 0, k === 2 ? Math.sin(T * 1.5) * 0.1 : 0], torso: [k === 4 ? 0.22 : 0.02, 0, 0] }, dt);
      g.eyesClosed = (k >= 1 && k <= 3) || (k === 4 && st > 1.2 && st < 9) ? 0.95 : 0; g.smile = 0.7; g.lookTarget = null;
      b.lookTarget = null; setOv(b, { head: [0, 0, 0] }, dt);
      if (S.said < 1 && T > 0.5) { S.said = 1; caption(steps[0].c, 2600); }
    },
    cam(c, dt) {
      const k = S.step, T = S.t;
      if (k <= 3) { c.position.set(18.4 - Math.sin(T * 0.15) * 0.3, 1.85, 12.9); c.lookAt(15.5, 1.5, 9.2); setFov(c, 50); }
      else { c.position.set(18.6, 1.5, 16.1); c.lookAt(VX + 0.1, 1.42, VZ - 0.05); setFov(c, 38); }
    },
    prompt: () => `${steps[S.step].n}  ·  E = next step  ·  Esc to stop`,
    onAct() { if (S.step < steps.length - 1) go(S.step + 1); },
    teardown() { G.lampMul = 1; g0.ik = null; },
  };
}

// ------------------------------------------------------------------ massage (both ways)
function sceneMassage() {
  musicStart('lull'); G.lampMul = 0.6;
  const S = { t: 0, said: 0, swap: 0, swapping: false }; const PX = 24.3, PZ = 22.4;
  const pf = GRP(PX, 0.1, PZ, G.scene); CY(0.3, 0.32, 0.4, M('#f6a9c3'), 0, 0.2, 0, pf, true, 24); CY(0.31, 0.31, 0.05, M('#ffd3df'), 0, 0.43, 0, pf, false, 24); addProp(pf);
  const SEAT = 0.1 + 0.44, hp = V3(), kn = { l: V3(), r: V3() }; let first = true;
  return {
    dbg: S, kind: 'massage', dur: 46, exit: { gx: 25.4, gz: 24.0, bx: 25.9, bz: 21.0 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      const sitter = S.swap ? b : g, giver = S.swap ? g : b;   // before the swap he massages her
      const sc = sitter === g ? g.scale : 1;
      const set = (p, x, z, y) => { if (p === g) { P.x = x; P.z = z; P.y = y; P.h = -Math.PI / 2; } else { bf.x = x; bf.z = z; bf.y = y; bf.h = -Math.PI / 2; } };
      set(sitter, PX, PZ, sitRoot(SEAT, sc)); set(giver, PX + 0.55, PZ, 0.1);
      sitter.sit = damp(sitter.sit, 1, 6, dt); giver.sit = damp(giver.sit, 0, 6, dt); g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
      sitter.head.getWorldPosition(hp); const shY = hp.y - 0.25, kneadT = T * 4.2;
      const walk = 0.5 + 0.5 * Math.sin(T * 0.45);   // hands wander between shoulders and neck
      kn.l.set(PX + 0.02, shY + 0.1 * walk + Math.sin(kneadT) * 0.012, PZ + 0.17 - 0.05 * walk); kn.r.set(PX + 0.02, shY + 0.1 * walk + Math.sin(kneadT + 3) * 0.012, PZ - 0.17 + 0.05 * walk);
      giver.ik = { l: { t: kn.l, pole: [0.6, -1, -0.4], w: 1 }, r: { t: kn.r, pole: [-0.6, -1, -0.4], w: 1 } }; sitter.ik = null;
      setOv(sitter, { head: [0.3 + Math.sin(T * 0.7) * 0.08, 0, Math.sin(T * 0.5) * 0.14], torso: [0.12, 0, 0], lSh: [-0.1, 0, -0.12], rSh: [-0.1, 0, 0.12], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0] }, dt);
      setOv(giver, { torso: [0.14, 0, 0], head: [0.28, 0, 0] }, dt);
      sitter.eyesClosed = 0.9; sitter.smile = 0.8; giver.eyesClosed = 0; giver.smile = 0.7; giver.lookTarget = { x: PX, y: shY, z: PZ }; sitter.lookTarget = null;
      if (T > 21 && !S.swap && !S.swapping) { S.swapping = true; fade(true, 500).then(() => { S.swap = 1; resetPerson(g); resetPerson(b); fade(false, 600); S.swapping = false; S.said = Math.max(S.said, 5); }); }
      if (T > 1.2 && S.said < 1) { S.said = 1; G.say(bf, 'Sit here, I’ve got you 💆‍♂️', 3000); }
      if (T > 6 && S.said < 2) { S.said = 2; G.say(P, 'Ahhh… right there 😌', 3000); }
      if (T > 12 && S.said < 3) { S.said = 3; G.say(bf, 'You carry so much stress in your shoulders', 3600); }
      if (T > 18 && S.said < 4) { S.said = 4; G.say(P, 'Mmm… don’t stop 🥹', 3000); }
      if (S.swap && S.said < 6) { S.said = 6; G.say(P, 'My turn! Sit down mister 😤💪', 3000); }
      if (S.swap && T > 26 && S.said < 7) { S.said = 7; G.say(bf, 'Ohh that’s heaven… 😭', 3000); }
      if (S.swap && T > 33 && S.said < 8) { S.said = 8; G.say(P, 'I’m the best masseuse ever 😎', 3000); }
      if (T > 40 && S.said < 9) { S.said = 9; burstHearts((P.x + bf.x) / 2, 1.8, PZ, 8); sfx('aww'); G.say(bf, 'Thank you, love 💞', 3000); }
    },
    cam(c, dt) { const T = S.t; c.position.set(26.6 + Math.sin(T * 0.2) * 0.3, 1.45, 24.3); c.lookAt(PX + 0.2, 1.05, PZ - 0.1); setFov(c, 50); },
    prompt: () => 'A little massage 💆  ·  Esc to stop',
    onAct() { sfx('aww'); },
    teardown() { G.lampMul = 1; G.girl.ik = null; bf.p.ik = null; },
  };
}

// ------------------------------------------------------------------ jumping on the gaming-room bed
function sceneJump() {
  musicStart('party'); G.lampMul = 0.55;
  const S = { t: 0, said: 0, bx: 32.4, bz: 19.7 }; const BY = 0.1 + 0.9, hk = { l: V3(), r: V3() };
  const hop = (T, ph, A = 0.62) => { const u = (((T + ph) % 0.86) + 0.86) % 0.86 / 0.86; return { y: 4 * u * (1 - u) * A, u }; };
  const pose = (p, h, T, ph, dt, hands) => {
    const { y, u } = hop(T, ph); const air = Math.sin(Math.PI * u); const tuck = air;
    setOv(p, { lHip: [-0.35 - 0.7 * tuck, 0, 0.06], rHip: [-0.35 - 0.7 * tuck, 0, -0.06], lKnee: [0.5 + 0.7 * tuck - 0.3 * (1 - air), 0, 0], rKnee: [0.5 + 0.7 * tuck - 0.3 * (1 - air), 0, 0], lSh: hands ? [-1.4, 0, 0] : [-2.5 * air - 0.2, 0, -0.35 * air], rSh: hands ? [-1.4, 0, 0] : [-2.5 * air - 0.2, 0, 0.35 * air], lEl: [-0.3 * air, 0, 0], rEl: [-0.3 * air, 0, 0], torso: [0.08 - 0.1 * air, 0, 0], hips: [0, 0, 0], head: [-0.1 * air, 0, 0] }, dt);
    p.openMouth = 0.5 * air; p.smile = 1; p.eyesClosed = 0; return y;
  };
  return {
    dbg: S, kind: 'jump', dur: 34, exit: { gx: 36.4, gz: 18.6, bx: 36.4, bz: 20.3 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player; g.sit = b.sit = 0; g.speed = b.speed = 0; g.armMode = b.armMode = 'none'; g.ik = b.ik = null;
      const together = T > 11 && T < 18.5, sync = T > 24, after = T > 18.5;
      const ent = sm(3.4, 7.2, T), onBed = sm(7.4, 8.4, T);
      P.x = 38.5; P.z = together ? 17.85 : (after ? 18.3 : 18.4); P.h = together ? 0 : -Math.PI / 2;
      P.y = BY + pose(g, 0, T, 0, dt, false);
      if (T < 7.4) { bf.x = S.bx + (37.15 - S.bx) * ent; bf.h = Math.PI / 2; b.speed = 1.2 * (ent > 0 && ent < 0.99 ? 1 : 0); bf.z = S.bz + (19.2 - S.bz) * ent; bf.h = Math.PI / 2; bf.y = 0.1 + (T > 6.4 ? Math.sin((T - 6.4) * Math.PI) * 0.5 : 0); setOv(b, { lSh: [-0.2, 0, 0], rSh: [-0.2, 0, 0] }, dt); b.smile = 1; }
      else {
        bf.x = 37.15 + 1.35 * onBed; bf.z = together ? 18.75 : (after ? (sync ? 19.0 : 19.1) : 19.2); bf.h = together ? Math.PI : (after ? -Math.PI / 2 : Math.PI / 2 + 0.3);
        bf.y = 0.1 + (BY - 0.1) * onBed + pose(b, 0, T, sync ? 0 : 0.43, dt, together);
      }
      if (together) {
        const my = (P.y + bf.y) / 2, w = sm(11, 12, T) * (1 - sm(17.5, 18.4, T));
        hk.l.set(38.62, my + 1.05, 18.3); hk.r.set(38.38, my + 1.05, 18.3);
        g.ik = { l: { t: hk.l, pole: [0.5, -1, -0.2], w }, r: { t: hk.r, pole: [-0.5, -1, -0.2], w } }; b.ik = { l: { t: hk.r, pole: [0.5, -1, -0.2], w }, r: { t: hk.l, pole: [-0.5, -1, -0.2], w } };
      }
      if (T > 3.2 && T < 5 && !together) { g.armMode = 'wave'; g.arm = 1; }
      if (T > 1 && S.said < 1) { S.said = 1; G.say(P, 'Wheeee!! 😆', 2400); }
      if (T > 3.2 && S.said < 2) { S.said = 2; G.say(P, 'Come jump with me!! 🥰', 3200); }
      if (T > 4.4 && S.said < 3) { S.said = 3; G.say(bf, 'Haha, I’m coming! 🏃‍♂️', 2600); }
      if (T > 9 && S.said < 4) { S.said = 4; G.say(P, 'Higher!! 😂', 2200); }
      if (T > 12 && S.said < 5) { S.said = 5; burstHearts(38.5, 2.4, 18.4, 5); G.say(bf, 'Holding hands while we jump 🤍', 3000); }
      if (T > 20 && S.said < 6) { S.said = 6; G.say(P, 'Race you to the ceiling 🚀', 2800); }
      if (T > 29 && S.said < 7) { S.said = 7; G.say(bf, 'Okay okay… I’m dizzy 😵‍💫💞', 3000); burstHearts(38.5, 2.2, 18.7, 8); sfx('cheer'); }
      if (T > 6.5 && S.said < 8) { S.said = 8; sfx('pop'); }
    },
    cam(c, dt) { const T = S.t; c.position.set(35.0 + Math.sin(T * 0.25) * 0.4, 2.0, 15.4 + Math.sin(T * 0.2) * 0.5); c.lookAt(38.4, 1.6, 18.6); setFov(c, 58); },
    prompt: () => 'Jumping on the bed 🛏️  ·  Esc to stop',
    onAct() { sfx('cheer'); }, teardown() { G.lampMul = 1; G.girl.ik = null; bf.p.ik = null; },
  };
}

// ------------------------------------------------------------------ family time (garden: dogs, kitty, birds, butterflies all dancing)
function sceneFamily() {
  const S = { t: 0, said: 0, ju: 0, hh: 1.5 }; const C = { x: 26, z: 40.3 }; musicStart('party');
  const prevSky = G.skyName || 'day'; G.setSky('day', true); G.lampMul = 1; G.family = { cx: C.x, cz: C.z, t: 0, jump: 0 };
  const hA = V3(), hB = V3(); const J = [8, 17, 26, 35, 44];
  return {
    dbg: S, kind: 'family', dur: 54, exit: null,
    update(dt) {
      const T = S.t += dt, F = G.family, g = G.girl, b = bf.p, P = G.player; F.t = T; F.jump = Math.max(0, F.jump - dt);
      if (S.ju < J.length && T > J[S.ju]) { S.ju++; F.jump = 0.8; sfx('cheer'); burstHearts(C.x, 2.1, C.z, 10); }
      const ang = T * 1.2, d = 0.52, gy0 = G.groundY(C.x, C.z) || 0, jp = F.jump > 0 ? Math.sin(Math.PI * Math.min(1, F.jump / 0.8)) : 0;
      const hop = Math.abs(Math.sin(T * 5.2)) * 0.05 + 0.32 * jp;
      P.x = C.x + Math.cos(ang) * d; P.z = C.z + Math.sin(ang) * d; bf.x = C.x - Math.cos(ang) * d; bf.z = C.z - Math.sin(ang) * d;
      P.h = Math.atan2(bf.x - P.x, bf.z - P.z); bf.h = P.h + Math.PI; P.y = bf.y = gy0 + hop;
      g.sit = b.sit = 0; g.speed = b.speed = 1.0 * (1 - jp); g.armMode = b.armMode = 'none'; g.eyesClosed = b.eyesClosed = 0;
      const gl = { x: Math.cos(P.h), z: -Math.sin(P.h) }, up = 1.12 + 0.35 * jp;
      hA.set(C.x + gl.x * 0.09, gy0 + hop + up, C.z + gl.z * 0.09); hB.set(C.x - gl.x * 0.09, gy0 + hop + up, C.z - gl.z * 0.09);
      g.ik = { l: { t: hA, pole: [0.7, -1, -0.3], w: 1 }, r: { t: hB, pole: [-0.7, -1, -0.3], w: 1 } }; b.ik = { l: { t: hB, pole: [0.7, -1, -0.3], w: 1 }, r: { t: hA, pole: [-0.7, -1, -0.3], w: 1 } };
      setOv(g, { head: [-0.15 - 0.15 * jp, 0, Math.sin(T * 2) * 0.12], torso: [-0.04, 0, Math.sin(T * 2.4) * 0.06] }, dt); setOv(b, { head: [-0.12, 0, -Math.sin(T * 2) * 0.1], torso: [-0.03, 0, -Math.sin(T * 2.4) * 0.06] }, dt);
      g.smile = b.smile = 1; g.openMouth = b.openMouth = 0.45 + 0.3 * Math.sin(T * 3); g.lookTarget = { x: bf.x, y: 1.5, z: bf.z }; b.lookTarget = { x: P.x, y: 1.4, z: P.z };
      S.hh -= dt; if (S.hh <= 0) { S.hh = 2.6; burstHearts(C.x + (Math.random() - 0.5) * 2, 1.8, C.z + (Math.random() - 0.5) * 2, 3); }
      if (T > 2 && S.said < 1) { S.said = 1; G.say(bf, 'Look at everyone! Our little family 🐶🐱🦜🦋', 4000); }
      if (T > 9 && S.said < 2) { S.said = 2; G.say(P, 'Mochi! Coco! Biscuit! 🐶🐶🐶', 3200); }
      if (T > 18 && S.said < 3) { S.said = 3; G.say(bf, 'Even Mango is dancing 😹', 3200); }
      if (T > 27 && S.said < 4) { S.said = 4; G.say(P, 'Happy happy happy 🥹💞', 3200); }
      if (T > 36 && S.said < 5) { S.said = 5; G.say(bf, 'This is my favourite family in the world 💛', 3600); }
      if (T > 45 && S.said < 6) { S.said = 6; G.say(P, 'I never want this day to end ✨', 3400); }
    },
    cam(c, dt) {
      const T = S.t, a = 0.5 + T * 0.13, r = 5.8 - 1.0 * Math.sin(T * 0.2), gy = G.groundY(C.x, C.z) || 0;
      c.position.set(C.x + Math.sin(a) * r, gy + 2.5 + 0.4 * Math.sin(T * 0.3), C.z + Math.cos(a) * r); c.lookAt(C.x, gy + 1.1, C.z); setFov(c, 58);
    },
    prompt: () => 'Family time 💞🐶🐱🦜🦋  ·  Esc to stop',
    onAct() { G.family && (G.family.jump = 0.8); sfx('cheer'); burstHearts(C.x, 2.0, C.z, 8); },
    teardown() { G.family = null; G.lampMul = 1; G.setSky(prevSky, true); G.girl.ik = null; bf.p.ik = null; },
  };
}

// ------------------------------------------------------------------ lap-sit, bridal carry, piggyback
const Vh = new THREE.Vector3(), Vp = new THREE.Vector3();
const fwd = (h) => [Math.sin(h), Math.cos(h)], lft = (h) => [Math.cos(h), -Math.sin(h)];
// point relative to a heading: fw metres forward, lf metres to the left, y absolute
function relPt(out, x, z, h, fw, lf, y) { const f = fwd(h), l = lft(h); return out.set(x + f[0] * fw + l[0] * lf, y, z + f[1] * fw + l[1] * lf); }

function sceneLap() {
  const BX = 21.2, BZ = 44.0, A = -0.5, SEAT = 0.54; const ca = Math.cos(A), sa = Math.sin(A);
  const S = { t: 0, said: 0 }; const TB = { l: V3(), r: V3() }, TG = { l: V3(), r: V3() };
  const loc = (lx, lz) => [BX + lx * ca + lz * sa, BZ - lx * sa + lz * ca];
  return {
    dbg: S, kind: 'lap', dur: 52, exit: { gx: 22.9, gz: 46.0, bx: 21.6, bz: 46.2 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      const [bx, bz] = loc(-0.16, 0.0); bf.x = bx; bf.z = bz; bf.h = A; bf.y = sitRoot(SEAT, 1); b.sit = damp(b.sit, 1, 6, dt);
      const rock = Math.sin(T * 0.8) * 0.02;
      // she sits sideways across his thighs, torso twisted towards him
      const gp = [bx, bz]; const f = fwd(A), l = lft(A); P.x = gp[0] + f[0] * 0.1 + l[0] * 0.14; P.z = gp[1] + f[1] * 0.1 + l[1] * 0.14; P.h = A + 1.15;
      P.y = sitRoot(SEAT + 0.23, g.scale); g.sit = damp(g.sit, 1, 6, dt); g.speed = b.speed = 0; g.armMode = b.armMode = 'none';
      const hug = sm(2.5, 5, T), cheek = sm(14, 15, T) * (1 - sm(18, 19, T)), fore = sm(27, 28, T) * (1 - sm(31, 32, T)), snug = sm(8, 12, T);
      // arms: she circles his neck, he holds her waist
      b.head.getWorldPosition(Vh); const hx = Vh.x, hy = Vh.y, hz = Vh.z;
      relPt(TG.l, hx, hz, A, -0.07, 0.13, hy - 0.16); relPt(TG.r, hx, hz, A, -0.07, -0.13, hy - 0.16);
      relPt(TB.r, bx, bz, A, 0.12, -0.07, SEAT + 0.4 - 0.02); relPt(TB.l, bx, bz, A, 0.2, 0.3, SEAT + 0.28);
      g.ik = hug > 0.01 ? { l: { t: TG.l, pole: [0.6, -1, -0.3], w: hug }, r: { t: TG.r, pole: [-0.6, -1, -0.3], w: hug } } : null;
      b.ik = hug > 0.01 ? { l: { t: TB.l, pole: [0.6, -1, -0.2], w: hug }, r: { t: TB.r, pole: [-0.6, -1, -0.2], w: hug } } : null;
      setOv(g, { torso: [-0.12 * snug, 0.65 + 0.1 * cheek, 0.12 * snug + rock], head: [-0.15 - 0.1 * cheek, 0.25 * cheek, 0.3 * snug + 0.1 * fore], lSh: [-0.5, 0, 0.2], rSh: [-0.5, 0, -0.2], lKnee: [1.45, 0, 0], rKnee: [1.45, 0, 0] }, dt);
      setOv(b, { torso: [-0.02 + rock, 0.0, 0.0], head: [0.1 + 0.05 * fore, -0.25 * snug, 0.05 * fore], lKnee: [1.45, 0, 0], rKnee: [1.45, 0, 0] }, dt);
      g.smile = 0.9; b.smile = 0.9; g.eyesClosed = (cheek > 0.4 || fore > 0.4) ? 0.9 : 0; b.eyesClosed = (cheek > 0.4 || fore > 0.4) ? 0.85 : 0;
      g.lookTarget = (cheek > 0.4 || fore > 0.4) ? null : { x: hx, y: hy + 0.02, z: hz }; g.head.getWorldPosition(Vp); b.lookTarget = (cheek > 0.4) ? null : { x: Vp.x, y: Vp.y, z: Vp.z };
      if (T > 1.5 && S.said < 1) { S.said = 1; G.say(bf, 'Come sit with me, princess 🥰', 3200); }
      if (T > 5 && S.said < 2) { S.said = 2; G.say(P, '*cuddles into his lap* Is it okay? I’m heavy 🙈', 3600); burstHearts(P.x, 1.7, P.z, 4); }
      if (T > 9.5 && S.said < 3) { S.said = 3; G.say(bf, 'You weigh nothing. Stay right here 😘', 3600); }
      if (T > 14.4 && S.said < 4) { S.said = 4; G.say(bf, '*kiss on the cheek* 💋', 2600); burstHearts(P.x, 1.9, P.z, 6); sfx('aww'); }
      if (T > 21 && S.said < 5) { S.said = 5; G.say(P, 'The fairy lights are so pretty tonight ✨', 3400); }
      if (T > 27.4 && S.said < 6) { S.said = 6; G.say(bf, '*forehead kiss* I love you so much 💞', 3200); burstHearts(P.x, 1.9, P.z, 8); sfx('aww'); }
      if (T > 36 && S.said < 7) { S.said = 7; G.say(P, 'Five more minutes… 😴💗', 3000); }
      if (T > 44 && S.said < 8) { S.said = 8; G.say(bf, 'Ten more? 😏', 2600); }
    },
    cam(c, dt) { const T = S.t; c.position.set(23.4 + 0.35 * Math.sin(T * 0.15), 1.5 + 0.06 * Math.sin(T * 0.2), 46.0 + 0.25 * Math.cos(T * 0.12)); c.lookAt(21.2, 1.0, 44.0); setFov(c, 46); },
    prompt: () => 'Cuddled up under the fairy lights 🤍  ·  Esc to stop',
    onAct() { burstHearts(G.player.x, 1.9, G.player.z, 8); sfx('aww'); }, teardown() { G.girl.ik = null; bf.p.ik = null; },
  };
}

function sceneCarry(mode) {
  const C = { x: 26, z: 40.2 }, R = 3.0; const piggy = mode === 'piggy', dur = piggy ? 56 : 52;
  const S = { t: 0, said: 0, a: 0.6, spin: 0 }; const TB = { l: V3(), r: V3() }, TG = { l: V3(), r: V3() };
  return {
    dbg: S, kind: piggy ? 'piggy' : 'bridal', dur, exit: { gx: 26.8, gz: 37.0, bx: 25.4, bz: 37.0 },
    update(dt) {
      const T = S.t += dt, g = G.girl, b = bf.p, P = G.player;
      const lift = sm(0.8, 3.2, T) * (1 - sm(dur - 4.5, dur - 1.5, T));       // 0 → 1 as he picks her up
      const walkK = sm(3.0, 4.2, T) * (1 - sm(dur - 7, dur - 4.5, T));
      const sp = 1.15 * walkK; S.a += (sp / R) * dt;
      // a joyful twirl in the middle of the bridal carry
      const tw = piggy ? 0 : sm(26, 28, T) * (1 - sm(34.5, 36.5, T)) * 0 + (sm(26, 33, T) - sm(33, 34, T)) * PI2;
      const a = S.a; bf.x = C.x + Math.cos(a) * R; bf.z = C.z + Math.sin(a) * R; bf.h = Math.atan2(-Math.sin(a), Math.cos(a)) + tw; bf.y = G.groundY(bf.x, bf.z);
      b.speed = sp; b.sit = 0; g.speed = 0; g.armMode = b.armMode = 'none'; g.sit = 0;
      const bounce = Math.sin(T * 5.5) * 0.012 * walkK;
      b.head.getWorldPosition(Vh); const hx = Vh.x, hy = Vh.y, hz = Vh.z; const H = bf.h;
      if (!piggy) {
        // ---- bridal: she lies across his arms, head on his right shoulder
        const st = { x: bf.x + fwd(H)[0] * 0.95 + lft(H)[0] * 0.15, z: bf.z + fwd(H)[1] * 0.95 + lft(H)[1] * 0.15 };   // where she stood before he scooped her up
        const hip = { x: bf.x + fwd(H)[0] * 0.34 + lft(H)[0] * 0.25, z: bf.z + fwd(H)[1] * 0.34 + lft(H)[1] * 0.25 };
        P.x = lerp(st.x, hip.x, lift); P.z = lerp(st.z, hip.z, lift); P.y = bf.y + lerp(0, 0.98 + bounce, lift);
        P.h = H + lerp(Math.PI * 1.0, Math.PI / 2, lift); g.lie = lift;
        g.head.getWorldPosition(Vp);
        relPt(TG.l, bf.x, bf.z, H, -0.06, -0.1, hy - 0.17); relPt(TG.r, bf.x, bf.z, H, 0.15, 0.04, hy - 0.3);
        relPt(TB.r, bf.x, bf.z, H, 0.32, -0.02, bf.y + 0.88 + bounce); relPt(TB.l, bf.x, bf.z, H, 0.32, 0.58, bf.y + 0.85 + bounce);
        const w = sm(1.6, 3.2, T) * (1 - sm(dur - 4.0, dur - 2.2, T));
        g.ik = w > 0.01 ? { l: { t: TG.l, pole: [0.5, -1, -0.5], w }, r: { t: TG.r, pole: [-0.5, -1, -0.5], w } } : null;
        b.ik = w > 0.01 ? { l: { t: TB.l, pole: [0.6, -1, -0.3], w }, r: { t: TB.r, pole: [-0.6, -1, -0.3], w } } : null;
        const kick = Math.sin(T * 3.1) * 0.12 * lift;
        setOv(g, { lHip: [0.05 + kick, 0, 0.04], rHip: [0.05 - kick, 0, -0.04], lKnee: [0.28, 0, 0], rKnee: [0.28, 0, 0], head: [-0.25, 0, 0], torso: [0, 0, 0] }, dt);
        setOv(b, { torso: [-0.1 * lift, 0, 0], head: [0.28 * lift, 0, 0] }, dt);
        g.lookTarget = lift > 0.5 ? { x: hx, y: hy, z: hz } : null; b.lookTarget = lift > 0.5 ? { x: Vp.x, y: Vp.y, z: Vp.z } : null;
      } else {
        // ---- piggyback: she hops onto his back, legs round his waist
        const st = { x: bf.x - fwd(H)[0] * 0.75, z: bf.z - fwd(H)[1] * 0.75 };
        const on = { x: bf.x - fwd(H)[0] * 0.27, z: bf.z - fwd(H)[1] * 0.27 };
        P.x = lerp(st.x, on.x, lift); P.z = lerp(st.z, on.z, lift); P.h = H; P.y = bf.y + lerp(0, 0.2 + bounce * 2, lift); g.lie = 0;
        const crouch = sm(0.2, 1.4, T) * (1 - sm(2.0, 3.0, T)) + sm(dur - 4.5, dur - 3.5, T) * (1 - sm(dur - 2.5, dur - 1.5, T));
        relPt(TG.l, bf.x, bf.z, H, 0.12, 0.1, bf.y + 1.42); relPt(TG.r, bf.x, bf.z, H, 0.12, -0.1, bf.y + 1.42);
        relPt(TB.l, bf.x, bf.z, H, -0.3, 0.27, bf.y + 0.78 + bounce); relPt(TB.r, bf.x, bf.z, H, -0.3, -0.27, bf.y + 0.78 + bounce);
        const w = sm(1.8, 3.2, T) * (1 - sm(dur - 4.5, dur - 3.5, T));
        g.ik = w > 0.01 ? { l: { t: TG.l, pole: [0.6, -1, -0.2], w }, r: { t: TG.r, pole: [-0.6, -1, -0.2], w } } : null;
        b.ik = w > 0.01 ? { l: { t: TB.l, pole: [0.6, -1, 0.2], w }, r: { t: TB.r, pole: [-0.6, -1, 0.2], w } } : null;
        const cl = lift, wave = Math.sin(T * 3) * 0.06 * walkK;
        setOv(g, { lHip: [-1.25 * cl, 0, 0.42 * cl], rHip: [-1.25 * cl, 0, -0.42 * cl], lKnee: [1.25 * cl + wave, 0, 0], rKnee: [1.25 * cl - wave, 0, 0], torso: [0.32 * cl, 0, 0.04 * Math.sin(T * 1.7)], head: [-0.15, 0.0, 0.2 * cl] }, dt);
        setOv(b, { torso: [0.1 * crouch + 0.1 * lift, 0, 0], hipsY: -0.18 * crouch, lHip: [-0.55 * crouch, 0, 0], rHip: [-0.55 * crouch, 0, 0], lKnee: [1.1 * crouch, 0, 0], rKnee: [1.1 * crouch, 0, 0], head: [-0.05, 0, 0] }, dt);
        g.lookTarget = null; b.lookTarget = null; g.head.getWorldPosition(Vp);
      }
      g.smile = 1; b.smile = 0.9; g.openMouth = Math.max(0, Math.sin(T * 1.3)) > 0.9 ? 0.5 : 0; g.eyesClosed = 0; b.eyesClosed = 0;
      if (!piggy) {
        if (T > 1.0 && S.said < 1) { S.said = 1; G.say(bf, 'Come here, my princess 👑', 3000); }
        if (T > 3.6 && S.said < 2) { S.said = 2; G.say(P, 'Eeek!! Don’t drop me 😂😂', 3000); burstHearts(P.x, 1.7, P.z, 5); }
        if (T > 9 && S.said < 3) { S.said = 3; G.say(bf, 'I could carry you forever 💪💕', 3400); }
        if (T > 15 && S.said < 4) { S.said = 4; G.say(P, '*arms around his neck* My hero 🥰', 3200); }
        if (T > 24 && S.said < 5) { S.said = 5; G.say(bf, 'Hold on tight… spin time! 🌀', 2600); }
        if (T > 30 && S.said < 6) { S.said = 6; G.say(P, 'WHEEEE!! 🎠', 2400); sfx('cheer'); burstHearts(P.x, 2.0, P.z, 8); }
        if (T > 38 && S.said < 7) { S.said = 7; G.say(bf, '*kiss on the forehead* 💋', 2800); burstHearts(P.x, 1.9, P.z, 6); sfx('aww'); }
        if (T > dur - 6 && S.said < 8) { S.said = 8; G.say(P, 'Okay okay, put me down now 🥹💗', 3000); }
      } else {
        if (T > 0.6 && S.said < 1) { S.said = 1; G.say(bf, 'Hop on! Piggyback ride 🐷💨', 3000); }
        if (T > 4.5 && S.said < 2) { S.said = 2; G.say(P, 'Giddy up!! 🐴😂', 2800); burstHearts(P.x, 1.9, P.z, 5); }
        if (T > 12 && S.said < 3) { S.said = 3; G.say(bf, 'You’re lighter than my laptop bag 😅', 3400); }
        if (T > 19 && S.said < 4) { S.said = 4; G.say(P, '*kisses his cheek from behind* 😘', 2800); burstHearts(P.x, 2.0, P.z, 6); sfx('aww'); }
        if (T > 28 && S.said < 5) { S.said = 5; G.say(bf, 'Faster?? 😏🏃', 2400); }
        if (T > 31 && S.said < 6) { S.said = 6; sfx('cheer'); G.say(P, 'WOOHOOO 🎉', 2400); }
        if (T > 42 && S.said < 7) { S.said = 7; G.say(P, 'Best taxi ever 🚕💗', 3000); }
      }
    },
    cam(c, dt) {
      const T = S.t, H = bf.h; const ang = H + 0.55 + 0.25 * Math.sin(T * 0.2); const mx = bf.x, mz = bf.z;
      const tx = mx + Math.sin(ang) * 3.3, tz = mz + Math.cos(ang) * 3.3, ty = 1.55;
      if (T < 0.1) c.position.set(tx, ty, tz); c.position.x = damp(c.position.x, tx, 3, dt); c.position.y = damp(c.position.y, ty, 3, dt); c.position.z = damp(c.position.z, tz, 3, dt);
      c.lookAt(mx - Math.sin(H) * 0.05, 1.05, mz - Math.cos(H) * 0.05); setFov(c, 48);
    },
    prompt: () => piggy ? 'Piggyback ride 🐷💨  ·  Esc to stop' : 'He’s carrying you 👑  ·  Esc to stop',
    onAct() { burstHearts(G.player.x, 2.0, G.player.z, 8); sfx('aww'); }, teardown() { G.girl.ik = null; bf.p.ik = null; G.girl.lie = 0; G.girl.root.rotation.set(0, 0, 0); },
  };
}

// ------------------------------------------------------------------ scene lifecycle
const SCENES = { tennis: sceneTennis, slow: sceneSlow, party: scenePartyDance, games: sceneGames, sleep: sceneSleep, tv: sceneTV, dinner: sceneDinner, pray: scenePray, shower: sceneShower, massage: sceneMassage, jump: sceneJump, family: sceneFamily, drive: () => sceneDrive({ addProp, V3, setOv, sm, setFov, mixOv }), bake: () => sceneBake({ addProp, V3, setOv, sm, setFov, mixOv, caption }), lap: sceneLap, bridal: () => sceneCarry('bridal'), piggy: () => sceneCarry('piggy'), gym: () => sceneGym({ addProp, V3, setOv, sm, setFov, mixOv, caption }) };
async function begin(kind) {
  if (G.cs || busy || !G.canScene()) return; busy = true; closeMenu(); cancelFlowers(); cancelHungry();
  await fade(true, 650);
  if (G.sitting) G.standUp();
  const P = G.player; stash = { x: P.x, z: P.z, h: P.h, view: G.view };
  G.setView('third'); bf.state = 'ext'; bf.p.sit = 0; bf.sat = 0; bf.kissT = 0; bf.p.armMode = 'none';
  G.cs = cs = SCENES[kind](); cs.t0 = 0; { const o = { slow: OUT.slow, party: OUT.dance, games: OUT.game, tv: OUT.tv, lap: OUT.tv, bake: OUT.cook, tennis: OUT.tennis, bridal: OUT.slow, piggy: OUT.tv, gym: OUT.gym, pray: OUT.pray, drive: OUT.drive }[kind]; if (o) { dressBF(o); if (!bfSet()) caption('He changed into something for the occasion 👔', 2400); } } document.body.classList.add('scene'); document.body.classList.toggle('noviews', kind === 'drive' || kind === 'bake' || kind === 'tennis'); G.girl.root.visible = true; G.girl.armMode = 'none';
  await fade(false, 800); busy = false;
}
export async function endScene() {
  if (!G.cs || busy) return; busy = true; const c = G.cs; document.body.classList.remove('scene'); document.body.classList.remove('noviews');
  const dark = $('fade').classList.contains('on'); if (!dark) await fade(true, 600);
  try { c.teardown && c.teardown(); } catch (e) { console.warn(e); }
  dressBF(BF_OUTFIT);
  clearProps(); musicStop(); G.lampMul = 1; G.projLock = false; G.cs = cs = null;
  const g = G.girl, P = G.player; resetPerson(g); resetPerson(bf.p); g.root.rotation.set(0, 0, 0);
  if (c.exit) { P.x = c.exit.gx; P.z = c.exit.gz; P.h = Math.PI / 2 * (c.kind === 'sleep' ? 0 : 1); bf.x = c.exit.bx; bf.z = c.exit.bz; }
  else { P.x = stash.x; P.z = stash.z; bf.x = P.x + 1.2 * Math.sin(P.h + 1.2); bf.z = P.z + 1.2 * Math.cos(P.h + 1.2); }
  P.y = G.groundY(P.x, P.z); P.lvl = 0; bf.y = G.groundY(bf.x, bf.z); bf.h = P.h + Math.PI; bf.state = 'stand'; bf.poi = 7; bf.t = 3 + Math.random() * 3; bf.speed = 0; bf.path = [];
  G.setView(stash.view || 'third'); G.camReset && G.camReset();
  g.root.position.set(P.x, P.y, P.z); g.root.rotation.y = P.h;
  sched.flower = 60 + Math.random() * 40; sched.comp = 20;
  await fade(false, 800); busy = false;
}
G.startHungry = () => startHungry(); G.endScene = endScene; G.startScene = begin; G.flStage = () => (fl ? fl.stage : null);
function closeMenu() { menuOpen = false; G.menuOpen = false; $('cmenu').classList.remove('on'); $('dmenu').classList.remove('on'); }
G.openDrive = (v) => { if (!G.canScene() || G.cs || busy) return; if (v && G.setDriveVehicle) G.setDriveVehicle(v); menuOpen = true; G.menuOpen = true; sfx('pop'); $('dmenu').classList.add('on'); };
G.openCouple = () => { if (!G.canScene() || G.cs || busy) return; menuOpen = true; G.menuOpen = true; sfx('pop'); $('cmenu').classList.add('on'); };

// ------------------------------------------------------------------ flowers + compliments
let fl = null; const sched = { flower: 55, comp: 28, outfitIn: -1, hungry: 95 };
function bfWalk(tx, tz, dt, spd = 1.45) {
  const dx = tx - bf.x, dz = tz - bf.z, d = Math.hypot(dx, dz); if (d < 0.06) { bf.p.speed = 0; return d; }
  bf.h += angDiff(bf.h, Math.atan2(dx, dz)) * Math.min(1, dt * 8); bf.speed = damp(bf.speed, spd, 5, dt); const st = Math.min(d, bf.speed * dt); bf.x += Math.sin(bf.h) * st; bf.z += Math.cos(bf.h) * st;
  const q = { x: bf.x, z: bf.z }; resolve(q, 0.3, 0); bf.x = q.x; bf.z = q.z; bf.y = damp(bf.y, G.groundY(bf.x, bf.z), 8, dt); bf.p.speed = bf.speed; return d;
}
function startFlowers() {
  if (fl || G.cs || busy) return; fl = { stage: 'wait', t: 0, bq: null, path: null, pi: 0, rep: 0 };
  if (bf.state === 'sit') { bf.state = 'standup'; bf.t = 0.7; }
}
function cancelFlowers() { if (!fl) return; if (fl.bq && fl.bq.parent) fl.bq.parent.remove(fl.bq); fl = null; G.flowerGive = false; if (bf.state === 'ext' && !G.cs) { bf.state = 'plan'; } resetArm(bf.p); resetArm(G.girl); }
function resetArm(p) { p.armMode = 'none'; p.arm = 0; p.ov = null; p.ovW = 0; p.lookTarget = null; }
function settleBouquet() {
  if (!fl) return; const bq = fl.bq; if (bq && bq.parent) bq.parent.remove(bq);
  G.save.flowers = (G.save.flowers || 0) + 1; G.persist(); showVase(); G.toast(`Bouquet #${G.save.flowers} from him 💐 It’s on your bedside table`, 3600);
  fl = null; G.flowerGive = false; resetArm(bf.p); resetArm(G.girl); G.girl.armMode = 'none'; bf.state = 'plan'; bf.p.sit = 0;
  sched.flower = 80 + Math.random() * 70;
}
function showVase() {
  if (!vase) return; vase.visible = true;
  if (vaseBq) vase.remove(vaseBq); vaseBq = makeBouquet(0.8); vaseBq.position.set(0, 0.06, 0); vase.add(vaseBq);
}
G.takeFlowers = () => {
  if (!fl || fl.stage !== 'give') return; const g = G.girl, P = G.player; fl.stage = 'thanks'; fl.t = 0; G.flowerGive = false;
  G.faceTo(bf.x, bf.z); if (fl.bq.parent) fl.bq.parent.remove(fl.bq); g.hand.add(fl.bq); fl.bq.position.set(0, 0, 0); fl.bq.rotation.set(1.2, 0, 0); g.armMode = 'flowers'; bf.p.armMode = 'none'; burstHearts(P.x, 1.9, P.z, 10); sfx('aww');
  G.say(P, pick(['Aww thank you!! 🥹💕', 'These are so pretty!! 😭💐', 'You’re the sweetest 💗']), 3000); bf.p.smile = 1;
};
function updateFlowers(dt) {
  const P = G.player, g = G.girl, b = bf.p; if (!fl) return; fl.t += dt;
  if (fl.stage === 'wait') { if (bf.state === 'plan' || bf.state === 'stand' || bf.state === 'walk') { bf.state = 'ext'; b.sit = 0; b.armMode = 'none'; fl.stage = 'toGarden'; fl.path = navPath(nearestNode(bf.x, bf.z), 'Ga').slice(); fl.pi = 0; } else if (fl.t > 6) { fl = null; } return; }
  if (fl.stage === 'toGarden') { const tgt = fl.path[fl.pi]; if (!tgt) { const d = bfWalk(26, 41.0, dt); if (d < 0.25) { fl.stage = 'pick'; fl.t = 0; } } else { if (bfWalk(tgt[0], tgt[1], dt) < 0.3) fl.pi++; } return; }
  if (fl.stage === 'pick') {
    bf.h += angDiff(bf.h, 0) * Math.min(1, dt * 6); b.speed = 0; const k = sm(0, 0.6, fl.t) - sm(1.7, 2.3, fl.t);
    setOv(b, { torso: [0.7 * k, 0, 0], hipsY: -0.3 * k, lHip: [-0.9 * k, 0, 0.05], rHip: [-0.9 * k, 0, -0.05], lKnee: [1.7 * k, 0, 0], rKnee: [1.7 * k, 0, 0], rSh: [-0.5 * k, 0, 0.1], rEl: [-0.7 * k, 0, 0], head: [-0.4 * k, 0, 0] }, dt, 1);
    if (fl.t > 1.2 && !fl.bq) { fl.bq = makeBouquet(1); b.hand.add(fl.bq); fl.bq.position.set(0, 0, 0); fl.bq.rotation.set(1.2, 0, 0); sfx('pop'); }
    if (fl.t > 2.4) { fl.stage = 'toHer'; fl.t = 0; fl.path = null; b.armMode = 'flowers'; b.arm = 0; }
    return;
  }
  if (fl.stage === 'toHer') {
    b.ov = null; b.ovW = 0; b.armMode = 'flowers'; b.arm = damp(b.arm, 1, 6, dt);
    const dd = Math.hypot(P.x - bf.x, P.z - bf.z);
    if (!fl.path || fl.rep <= 0) { fl.path = navPath(nearestNode(bf.x, bf.z), nearestNode(P.x, P.z)).slice(); fl.pi = 0; fl.rep = 2.5; } fl.rep -= dt;
    const nd = Math.hypot(P.x - bf.x, P.z - bf.z); const inHouse = (o) => o.z < 29.6 && o.x > 8.5 && o.x < 40.5; const useNav = inHouse(bf) || inHouse(P);
    const tgt = fl.path[fl.pi];
    if (useNav && tgt && nd > 2.5) { if (bfWalk(tgt[0], tgt[1], dt, 1.7) < 0.35) fl.pi++; } else { bfWalk(P.x, P.z, dt, 1.5); if (nd < 1.25) { fl.stage = 'give'; fl.t = 0; } }
    if (fl.t > 70) { settleBouquet(); }
    return;
  }
  if (fl.stage === 'give') {
    b.speed = 0; b.p; bf.h += angDiff(bf.h, Math.atan2(P.x - bf.x, P.z - bf.z)) * Math.min(1, dt * 6); b.armMode = 'give'; b.arm = damp(b.arm, 1, 6, dt); b.lookTarget = { x: P.x, y: 1.45, z: P.z }; b.smile = 1;
    if (fl.t < dt * 2) { burstHearts(bf.x, 2.0, bf.z, 5); G.say(bf, pick(['These are for you 💐 Because you’re amazing', 'I picked these myself, just for you 🌸', 'Flowers for my favourite person 💕']), 4600); G.toast('He’s holding out flowers — press E 💐', 3600); G.flowerGive = true; sfx('aww'); }
    if (Math.hypot(P.x - bf.x, P.z - bf.z) > 3.2 && fl.t > 2) { fl.stage = 'toHer'; fl.path = null; G.flowerGive = false; b.arm = 0; }
    if (fl.t > 30) { G.say(bf, 'I’ll put them in a vase for you 🌷', 2800); settleBouquet(); }
    return;
  }
  if (fl.stage === 'thanks') {
    b.speed = 0; bf.h += angDiff(bf.h, Math.atan2(P.x - bf.x, P.z - bf.z)) * Math.min(1, dt * 6); b.smile = 1; g.arm = damp(g.arm, 1, 6, dt); g.smile = 1; g.lookTarget = { x: bf.x, y: 1.6, z: bf.z };
    if (fl.t > 1.6 && !fl.c) { fl.c = 1; G.say(bf, complimentText(), 3800); }
    if (fl.t > 4.2) { g.lookTarget = null; settleBouquet(); }
  }
}

// ------------------------------------------------------------------ "are you hungry?" — he walks over and offers to cook
let hg = null;
function startHungry() { if (hg || fl || G.cs || busy) return; hg = { stage: 'wait', t: 0, path: null, pi: 0, rep: 0 }; if (bf.state === 'sit') { bf.state = 'standup'; bf.t = 0.7; } }
function cancelHungry() { if (!hg) return; hg = null; G.hungryAsk = false; if (bf.state === 'ext' && !G.cs) bf.state = 'plan'; resetArm(bf.p); }
G.takeDinner = () => { if (!hg || hg.stage !== 'ask') return; G.hungryAsk = false; hg = null; sfx('pop'); G.faceTo && G.faceTo(bf.x, bf.z); begin('dinner'); };
function updateHungry(dt) {
  if (!hg) return; const P = G.player, b = bf.p; hg.t += dt;
  if (hg.stage === 'wait') { if (bf.state === 'plan' || bf.state === 'stand' || bf.state === 'walk') { bf.state = 'ext'; b.sit = 0; b.armMode = 'none'; hg.stage = 'go'; hg.path = null; } else if (hg.t > 6) hg = null; return; }
  if (hg.stage === 'go') {
    const nd = Math.hypot(P.x - bf.x, P.z - bf.z); if (!hg.path || hg.rep <= 0) { hg.path = navPath(nearestNode(bf.x, bf.z), nearestNode(P.x, P.z)).slice(); hg.pi = 0; hg.rep = 2.5; } hg.rep -= dt;
    const inHouse = (o) => o.z < 29.6 && o.x > 8.5 && o.x < 40.5; const useNav = inHouse(bf) || inHouse(P); const tgt = hg.path[hg.pi];
    if (useNav && tgt && nd > 2.5) { if (bfWalk(tgt[0], tgt[1], dt, 1.7) < 0.35) hg.pi++; } else { bfWalk(P.x, P.z, dt, 1.5); if (nd < (useNav ? 2.1 : 1.3)) { hg.stage = 'ask'; hg.t = 0; } }
    if (hg.t > 70) cancelHungry(); return;
  }
  if (hg.stage === 'ask') {
    b.speed = 0; bf.h += angDiff(bf.h, Math.atan2(P.x - bf.x, P.z - bf.z)) * Math.min(1, dt * 6); b.lookTarget = { x: P.x, y: 1.45, z: P.z }; b.smile = 1; b.armMode = 'none';
    if (hg.t < dt * 2) { G.say(bf, 'Hey love… are you hungry? 🥺 Let me cook you something', 5200); G.toast('He’s offering to cook for you 🍝 — press E to say yes', 4200); G.hungryAsk = true; sfx('aww'); }
    if (Math.hypot(P.x - bf.x, P.z - bf.z) > 3.4 && hg.t > 2) { hg.stage = 'go'; hg.path = null; G.hungryAsk = false; }
    if (hg.t > 26) { G.say(bf, 'Okay, I’ll keep it warm for later 💕', 3000); cancelHungry(); sched.hungry = 240 + Math.random() * 120; }
  }
}

function updateSched(dt) {
  const P = G.player; if (!G.started || G.cs || busy || menuOpen) return;
  if (fl || hg || G.sitting === 'bed') { return; }
  sched.flower -= dt; sched.comp -= dt; sched.hungry -= dt;
  if (sched.hungry <= 0) { if (G.canScene() && !G.sitting) { startHungry(); sched.hungry = 300; } else sched.hungry = 8; }
  if (sched.outfitIn > 0) { sched.outfitIn -= dt; if (sched.outfitIn <= 0) { sched.outfitIn = -1; lookAtHer(); say(complimentText('outfit'), 4200); burstHearts(bf.x, 2.0, bf.z, 4); sfx('aww'); } }
  if (sched.flower <= 0) { if (G.canScene() && !G.sitting) { startFlowers(); sched.flower = 90; } else sched.flower = 6; }
  if (sched.comp <= 0) { sched.comp = 55 + Math.random() * 60; if ((bf.state === 'sit' || bf.state === 'stand') && near(bf, P, 6) && G.canScene()) { lookAtHer(); G.say(bf, complimentText(), 3800); burstHearts(bf.x, 2.0, bf.z, 3); } }
}
G.onOutfitDone = () => { if (!G.cs) sched.outfitIn = 2.5; };
G.triggerFlowers = () => { sched.flower = 0.1; };

// ------------------------------------------------------------------ public
export function buildCouple() {
  // vase on the right bedside table
  vase = GRP(16.8, 0.1 + 0.58, 18.45, G.scene); CY(0.07, 0.05, 0.17, M('#cfeaff', { type: 'phong', transparent: true, opacity: 0.7, shininess: 90 }), 0, 0.085, 0, vase, false, 14); vase.visible = false;
  G.upd; if ((G.save.flowers || 0) > 0) showVase();
  // menu
  const menu = $('cmenu');
  menu.querySelectorAll('button[data-a]').forEach((b) => b.onclick = () => { const a = b.dataset.a; sfx('pop'); if (a === 'close') { closeMenu(); return; } if (a === 'kiss') { closeMenu(); G.kissBF(); return; } if (a === 'drive') { closeMenu(); G.openDrive(); return; } if (a === 'boards') { closeMenu(); G.openGames && G.openGames(); return; } begin(a); });
  addInteract({ x: 15.7, z: 11.1, r: 1.5, label: () => 'Take a shower 🚿', act: () => G.startScene('shower') });
  { const dm = $('dmenu'), dOpt = { driver: 'her', radio: 0, sky: 'day', vehicle: 'porsche', solo: 'with' };
    const setOpt = (k, v) => { dOpt[k] = k === 'radio' ? +v : v; dm.querySelectorAll(`button[data-k="${k}"]`).forEach((x) => x.classList.toggle('sel', x.dataset.v === String(v))); };
    G.setDriveVehicle = (v) => setOpt('vehicle', v);
    dm.querySelectorAll('button[data-k]').forEach((b) => (b.onclick = () => { setOpt(b.dataset.k, b.dataset.v); sfx('pop'); }));
    $('dgo').onclick = () => { G.driveOpts = { ...dOpt, solo: dOpt.solo === 'solo', driver: dOpt.solo === 'solo' ? 'her' : dOpt.driver }; sfx('honk'); begin('drive'); };
    $('dx').onclick = () => closeMenu();
    $('dRadio').onclick = () => G.driveCtl && G.driveCtl.radio(); $('dCam').onclick = () => G.driveCtl && G.driveCtl.cam(); $('dHorn').onclick = () => G.driveCtl && G.driveCtl.horn(); }
  $('usBtn').onclick = () => { if (menuOpen) closeMenu(); else G.openCouple(); };
  $('endBtn').onclick = () => endScene();
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (menuOpen) closeMenu(); else if (G.cs && !busy) endScene(); } });
}
export function updateCouple(dt, t) {
  if (G.cs) {
    cs.t0 += dt; cs.update(dt, t);
    const g = G.girl, P = G.player; g.root.position.set(P.x, P.y, P.z); g.root.rotation.y = P.h; g.root.visible = true; bf.p.root.position.set(bf.x, bf.y, bf.z); bf.p.root.rotation.y = bf.h;
    g.update(dt, t); bf.p.update(dt, t);
    if (cs && cs.t0 > cs.dur && !busy) endScene();
    return;
  }
  updateFlowers(dt); updateHungry(dt); updateSched(dt);
}
