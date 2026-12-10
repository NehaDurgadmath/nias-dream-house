import { THREE, G, M, B, CY, SP, GRP, mk, clamp, lerp, damp, colBox, ctex, addInteract, addLamp } from './util.js';
import { bf } from './npc.js';
import { sfx } from './sfx.js';
import { OUTFITS } from './people.js';

// ---------------------------------------------------------------------------------------------
// Nia's tennis court, behind the house (through the new back garden gate). You can really play:
// move, swing, aim, serve — first to 3 games wins. He plays back.
//   court length runs along +x, the net is at x = 26, Nia is on the west side, he is on the east side.
// ---------------------------------------------------------------------------------------------
export const COURT = { CX: 26, CZ: -9.5, HL: 11.885, HW: 5.485, SW: 4.115, SV: 6.4, NETH: 0.914 };
const { CX, CZ, HL, SW, SV, NETH } = COURT;
const GRAV = 9.8, BR = 0.033;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

let built = false, ballM = null, shadowM = null, racketNia = null, racketHim = null;

export function buildTennis() {
  if (built) return; built = true; const S = G.scene;
  // ---- the surface with real lines painted on (40 px per metre) ----
  const PX = 40, SX = 34, SZ = 19;
  const tex = ctex(SX * PX, SZ * PX, (g, w, h) => {
    g.fillStyle = '#4c9a72'; g.fillRect(0, 0, w, h);
    const X = (x) => (x - (CX - SX / 2)) * PX, Z = (z) => (z - (CZ - SZ / 2)) * PX;
    g.fillStyle = '#3a79b6'; g.fillRect(X(CX - HL - 0.1), Z(CZ - COURT.HW - 0.1), (2 * HL + 0.2) * PX, (2 * COURT.HW + 0.2) * PX);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 0.06 * PX; g.lineCap = 'butt';
    const L = (x0, z0, x1, z1) => { g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke(); };
    L(CX - HL, CZ - COURT.HW, CX + HL, CZ - COURT.HW); L(CX - HL, CZ + COURT.HW, CX + HL, CZ + COURT.HW);
    L(CX - HL, CZ - SW, CX + HL, CZ - SW); L(CX - HL, CZ + SW, CX + HL, CZ + SW);
    L(CX - HL, CZ - COURT.HW, CX - HL, CZ + COURT.HW); L(CX + HL, CZ - COURT.HW, CX + HL, CZ + COURT.HW);
    L(CX - SV, CZ - SW, CX - SV, CZ + SW); L(CX + SV, CZ - SW, CX + SV, CZ + SW); L(CX - SV, CZ, CX + SV, CZ);
    L(CX - HL, CZ, CX - HL + 0.25, CZ); L(CX + HL, CZ, CX + HL - 0.25, CZ);
  });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(SX, SZ), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  surf.rotation.x = -Math.PI / 2; surf.position.set(CX, 0.04, CZ); surf.receiveShadow = true; S.add(surf);
  // ---- net ----
  const netTex = ctex(256, 64, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0)'; g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(245,245,245,.9)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(0, 0, w, 7); });
  const nw = 2 * (COURT.HW + 0.9), net = new THREE.Mesh(new THREE.PlaneGeometry(nw, NETH + 0.06), new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  net.rotation.y = Math.PI / 2; net.position.set(CX, (NETH + 0.06) / 2 + 0.04, CZ); S.add(net);
  const postM = M('#e8e8ee'); [-1, 1].forEach((s) => CY(0.05, 0.05, 1.12, postM, CX, 0.58, CZ + s * (COURT.HW + 0.9), S, true, 10));
  colBox(CX - 0.06, CZ - COURT.HW - 1.0, CX + 0.06, CZ + COURT.HW + 1.0);
  // ---- fence all round (a gap on the garden side) ----
  const FX0 = 11.2, FX1 = 40.8, FZ0 = -17.5, FZ1 = -1.5, FH = 3.3, GATE0 = 24.9, GATE1 = 27.1;
  const meshTex = ctex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(205,215,230,.85)'; g.lineWidth = 3; for (let i = -h; i < w + h; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } });
  const meshM = (len) => { const t = meshTex.clone(); t.repeat.set(len / 1.2, FH / 1.2); t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 }); };
  const panel = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), p = new THREE.Mesh(new THREE.PlaneGeometry(len, FH), meshM(len)); p.position.set((x0 + x1) / 2, FH / 2, (z0 + z1) / 2); p.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); S.add(p);
    const n = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= n; i++) CY(0.04, 0.04, FH, postM, x0 + (x1 - x0) * i / n, FH / 2, z0 + (z1 - z0) * i / n, S, true, 8); };
  panel(FX0, FZ0, FX1, FZ0); panel(FX0, FZ0, FX0, FZ1); panel(FX1, FZ0, FX1, FZ1); panel(FX0, FZ1, GATE0, FZ1); panel(GATE1, FZ1, FX1, FZ1);
  const bar = M('#e8e8ee'); [FZ0, FZ1].forEach((z) => B(FX1 - FX0, 0.06, 0.06, bar, (FX0 + FX1) / 2, FH, z, S)); [FX0, FX1].forEach((x) => B(0.06, 0.06, FZ1 - FZ0, bar, x, FH, (FZ0 + FZ1) / 2, S));
  colBox(FX0 - 0.1, FZ0 - 0.1, FX1 + 0.1, FZ0 + 0.1); colBox(FX0 - 0.1, FZ0, FX0 + 0.1, FZ1); colBox(FX1 - 0.1, FZ0, FX1 + 0.1, FZ1); colBox(FX0, FZ1 - 0.1, GATE0, FZ1 + 0.1); colBox(GATE1, FZ1 - 0.1, FX1, FZ1 + 0.1);
  // ---- floodlights, bench, ball basket ----
  [[FX0 + 0.8, FZ0 + 0.8], [FX1 - 0.8, FZ0 + 0.8], [FX0 + 0.8, FZ1 - 0.8], [FX1 - 0.8, FZ1 - 0.8]].forEach(([x, z]) => { CY(0.07, 0.09, 5.2, M('#cfd6e0'), x, 2.6, z, S, true, 10); B(0.7, 0.14, 0.3, M('#f4f4f4'), x, 5.25, z, S); addLamp(x, 5.0, z, '#fff6dd', 18, 22, 'tennis'); });
  const wood = M('#d9a77b'); B(2.0, 0.08, 0.5, wood, 18, 0.46, FZ1 - 0.45, S, true); B(2.0, 0.5, 0.06, wood, 18, 0.7, FZ1 - 0.12, S, true); [-0.85, 0.85].forEach((o) => B(0.08, 0.44, 0.44, M('#6b5a66'), 18 + o, 0.22, FZ1 - 0.45, S)); colBox(16.9, FZ1 - 0.75, 19.1, FZ1 - 0.1);
  const um = GRP(34, 0, FZ1 - 0.9, S); CY(0.04, 0.04, 2.3, M('#e8e8ee'), 0, 1.15, 0, um, true, 8); const top = mk(new THREE.ConeGeometry(1.35, 0.5, 16), M('#ff9ec5'), 0, 2.45, 0, um, true); B(0.7, 0.04, 0.7, M('#ffffff'), 0, 0.62, 0, um); CY(0.03, 0.03, 0.6, M('#e8e8ee'), 0, 0.3, 0, um, false, 8); colBox(33.6, FZ1 - 1.3, 34.4, FZ1 - 0.5);
  // ---- the back garden gate in the hedge + a stone path to the court ----
  const pillM = M('#fff8fa'), capM = M('#f7c9d6');
  [24.3, 27.7].forEach((x) => { B(0.5, 2.3, 0.5, pillM, x, 1.15, 4.2, S, true); B(0.7, 0.12, 0.7, capM, x, 2.36, 4.2, S); });
  B(3.9, 0.22, 0.4, pillM, 26, 2.2, 4.2, S, true);
  const signT = ctex(512, 128, (g, w, h) => { g.fillStyle = '#fff3f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6336c'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎾 Nia\'s Court', w / 2, h / 2 + 4); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: signT })); sign.position.set(26, 2.65, 4.2); S.add(sign); const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = 4.16; S.add(sign2);
  colBox(24.05, 3.95, 24.55, 4.45); colBox(27.45, 3.95, 27.95, 4.45);
  const stone = M('#e9e0d4'); for (let z = 3.6; z > -1.8; z -= 0.9) B(1.7, 0.06, 0.7, stone, 26, 0.03, z, S);
  // ---- the ball and the rackets ----
  ballM = mk(new THREE.SphereGeometry(BR * 1.5, 14, 10), new THREE.MeshStandardMaterial({ color: '#d7ff3a', emissive: '#6d8f00', emissiveIntensity: 0.5, roughness: 0.8 }), 0, -10, 0, S, true);
  shadowM = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false })); shadowM.rotation.x = -Math.PI / 2; shadowM.position.y = 0.06; shadowM.visible = false; S.add(shadowM);
  const mkRacket = (col) => { const g = new THREE.Group(); const fr = M(col), str = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    const ring = mk(new THREE.TorusGeometry(0.13, 0.011, 8, 24), fr, 0, 0.3, 0, g); ring.scale.set(0.82, 1, 1); const net2 = new THREE.Mesh(new THREE.CircleGeometry(0.125, 18), str); net2.scale.set(0.82, 1, 1); net2.position.set(0, 0.3, 0); g.add(net2);
    CY(0.012, 0.014, 0.2, M('#2b2b34'), 0, 0.0, 0, g, false, 8); B(0.012, 0.12, 0.012, fr, 0, 0.13, 0, g); g.visible = false; G.scene.add(g); return g; };
  racketNia = mkRacket('#ff6fa8'); racketHim = mkRacket('#3b7be0');
  addInteract({ x: 26, z: -0.4, r: 2.6, label: () => 'Play tennis with him 🎾', act: () => G.startScene('tennis') });
}

const PT = ['0', '15', '30', '40'];

export function sceneTennis() {
  const g = G.girl, b = bf.p, P = G.player;
  const hud = document.createElement('div'); hud.id = 'tennisHud'; document.body.appendChild(hud);
  const S = G.tennis = {
    t: 0, pts: [0, 0], games: [0, 0], server: 0, phase: 'intro', pt: 0, golden: false, over: false, auto: false,
    ball: { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, live: false, held: -1 }, last: -1, bounces: 0, serving: false, fault: 0, hitCool: 0, msg: '',
    nia: { sw: -1, hit: V(), ready: 0, vx: 0, vz: 0, aim: 0 }, him: { sw: -1, hit: V(), tx: 0, tz: 0, decided: -1, roll: 1, vx: 0, vz: 0 }, serveT: -1, serveBy: -1, bfWait: 0, toss: 0,
  };
  const ball = S.ball; ballM.visible = true; shadowM.visible = true;
  const oldOutfit = G.save.outfit; const gi = OUTFITS.findIndex((o) => o.name === 'Gym set'); if (gi >= 0) g.applyOutfit(gi);
  P.x = CX - 9; P.z = CZ; P.h = Math.PI / 2; P.y = 0; bf.x = CX + 9; bf.z = CZ; bf.h = -Math.PI / 2; bf.y = 0; bf.state = 'ext';
  racketNia.visible = racketHim.visible = true;
  const say = (m, ms = 1700) => { S.msg = m; S.msgT = ms / 1000; };
  const hudDraw = () => {
    const pn = (i) => (S.golden ? ['40', '40'][i] : PT[Math.min(3, S.pts[i])]);
    hud.innerHTML = `<b>🎾 Nia ${pn(0)} – ${pn(1)} Him</b><span>Games ${S.games[0]} – ${S.games[1]} · first to 3 wins${S.golden ? ' · <u>next point wins!</u>' : ''}</span>${S.msg && S.msgT > 0 ? `<em>${S.msg}</em>` : ''}`;
  };

  const inCourt = (x, z) => Math.abs(x - CX) <= HL && Math.abs(z - CZ) <= SW;
  const inBox = (x, z, side) => Math.abs(z - CZ) <= SW && (side === 0 ? x >= CX - SV && x <= CX : x >= CX && x <= CX + SV);
  // launch from (fx,fy,fz) so it lands on (tx,tz) after about T seconds, clearing the net if it can
  const launch = (fx, fy, fz, tx, tz, T) => {
    for (let k = 0; k < 14; k++) {
      const vx = (tx - fx) / T, vz = (tz - fz) / T, vy = (BR - fy + 0.5 * GRAV * T * T) / T, tn = (CX - fx) / (vx || 1e-6);
      const yn = tn > 0 && tn < T ? fy + vy * tn - 0.5 * GRAV * tn * tn : 9; if (yn > NETH + 0.22 || k === 13) { ball.x = fx; ball.y = fy; ball.z = fz; ball.vx = vx; ball.vy = vy; ball.vz = vz; return; } T += 0.07;
    }
  };
  const endPoint = (winner, why) => {
    if (S.phase === 'point' || S.phase === 'over') return; ball.live = false; S.pts[winner]++; S.phase = 'point'; S.pt = 2.1;
    say((winner === 0 ? 'Point Nia! 💖 ' : 'Point for him 😝 ') + why, 2000); sfx(winner === 0 ? 'chime' : 'click');
    let gameWon = -1; if (S.pts[winner] >= 4 || S.golden) gameWon = winner; else if (S.pts[0] === 3 && S.pts[1] === 3) { S.golden = true; say('Deuce — next point wins the game! 😱', 2200); }
    if (gameWon >= 0) { S.games[gameWon]++; S.pts = [0, 0]; S.golden = false; S.server = 1 - S.server; say(gameWon === 0 ? 'Game Nia! 🎉' : 'Game him!', 2200); sfx(gameWon === 0 ? 'cheer' : 'click');
      if (S.games[gameWon] >= 3) { S.phase = 'over'; S.pt = 1.8; S.winner = gameWon; } }
    G.say(winner === 0 ? bf : P, winner === 0 ? ['Nice shot!! 😍', 'Ugh, you got me 😅', 'Wow!'][(Math.random() * 3) | 0] : ['Yesss! 😝', 'Too slow, Nia! 😜', 'Ha! Mine!'][(Math.random() * 3) | 0], 1800);
  };
  const resetPoint = () => { S.phase = 'serve'; S.fault = 0; S.serving = true; S.last = -1; S.bounces = 0; S.serveT = -1; ball.live = false; S.bfWait = 1.6; S.nia.sw = -1; S.him.sw = -1; S.him.decided = -1;
    const sv = S.server === 0 ? g : b; ball.held = S.server; ball.x = S.server === 0 ? P.x : bf.x; ball.z = S.server === 0 ? P.z : bf.z; P.x = clamp(P.x, CX - 13, CX - 8); bf.x = clamp(bf.x, CX + 8, CX + 13); };
  resetPoint(); S.phase = 'intro'; hudDraw();

  // hand pose: where the right hand and racket go
  const swingPose = (pl, px, pz, fx, fz, ready, ballPos) => {
    const rx = -fz, rz = fx, y = (a, b2, c) => a;
    const idle = V(px + rx * 0.32 + fx * 0.2, 0.92, pz + rz * 0.32 + fz * 0.2), back = V(px + rx * 0.55 - fx * 0.3, 1.18, pz + rz * 0.55 - fz * 0.3), fin = V(px - rx * 0.3 + fx * 0.5, 1.5, pz - rz * 0.3 + fz * 0.5);
    let tgt, dir; const st = pl.sw;
    if (st < 0) { tgt = ready > 0.3 ? back : idle; dir = ready > 0.3 ? V(-fx * 0.2 + rx * 0.9, 0.5, -fz * 0.2 + rz * 0.9) : V(fx * 0.5 + rx * 0.1, 0.8, fz * 0.5 + rz * 0.1); }
    else if (st < 0.1) { const k = st / 0.1, c = pl.hit; tgt = back.clone().lerp(c, k * k * (3 - 2 * k)); dir = V(fx * 0.6 + rx * 0.3 * (1 - k), 0.3, fz * 0.6 + rz * 0.3 * (1 - k)); }
    else if (st < 0.36) { const k = (st - 0.1) / 0.26; tgt = pl.hit.clone().lerp(fin, k * k * (3 - 2 * k)); dir = V(fx * (0.6 - k) - rx * 0.6 * k, 0.5 + k * 0.4, fz * (0.6 - k) - rz * 0.6 * k); }
    else { const k = clamp((st - 0.36) / 0.3, 0, 1); tgt = fin.clone().lerp(idle, k * k * (3 - 2 * k)); dir = V(-rx * 0.6 + fx * 0.2, 0.9, -rz * 0.6 + fz * 0.2); }
    return { tgt, dir };
  };
  const place = (rk, person, pose) => {
    person.ik = { r: { t: pose.tgt, w: 1, pole: null }, l: person.ik && person.ik.l ? person.ik.l : null };
    rk.position.copy(pose.tgt); rk.quaternion.setFromUnitVectors(V(0, 1, 0), pose.dir.clone().normalize());
  };
  const tmpH = V();
  const handPos = (person, out) => { person.hand.getWorldPosition(out); return out; };

  // ------------------------------------------------ hits
  const reach = (px, pz, rr) => Math.hypot(ball.x - px, ball.z - pz) < rr && ball.y < 2.7 && ball.y > 0.05;
  const hitByNia = (aim, depth) => {
    const d = Math.hypot(ball.x - P.x, ball.z - P.z), q = clamp(1 - d / 2.2, 0, 1), err = (1 - q) * 1.5 + 0.3;
    const tx = CX + clamp(7.2 + depth * 3.3 + rnd(-err, err), 2.5, 13.5), tz = CZ + aim * 3.4 + rnd(-err, err) * 0.9, T = 1.0 - 0.1 * Math.max(0, depth) + (1 - q) * 0.15;
    launch(ball.x, Math.max(ball.y, 0.35), ball.z, tx, tz, T); S.last = 0; S.bounces = 0; S.serving = false; S.him.decided = -1; sfx('pop');
    S.nia.hit.set(ball.x, clamp(ball.y, 0.5, 2.3), ball.z); S.nia.sw = 0;
  };
  const hitByHim = () => {
    const tx = CX - (Math.random() < 0.12 ? rnd(12.3, 14.5) : rnd(3.2, 10.6)), away = P.z > CZ ? -1 : 1, tz = CZ + (Math.random() < 0.6 ? away * rnd(0.8, 3.7) : rnd(-3.7, 3.7)), T = rnd(0.82, 1.15);
    launch(ball.x, Math.max(ball.y, 0.35), ball.z, tx, tz, T); S.last = 1; S.bounces = 0; S.serving = false; sfx('pop');
    S.him.hit.set(ball.x, clamp(ball.y, 0.5, 2.3), ball.z); S.him.sw = 0;
  };
  const serve = (who, power, aim) => {
    const x0 = who === 0 ? P.x + 0.5 : bf.x - 0.5, z0 = who === 0 ? P.z + 0.3 : bf.z - 0.3;
    const tx = who === 0 ? CX + rnd(2.6, 5.4 + power * 1.4) : CX - rnd(2.6, 5.6), tz = CZ + (who === 0 ? aim * 3.0 + rnd(-0.8, 0.8) : rnd(-3.4, 3.4));
    launch(x0, 2.35, z0, tx, tz, 0.78 - power * 0.06); S.last = who; S.bounces = 0; S.serving = true; ball.live = true; ball.held = -1; sfx('pop');
    const sp = who === 0 ? S.nia : S.him; sp.hit.set(x0, 2.35, z0); sp.sw = 0; S.him.decided = -1;
  };

  const stepBall = (dt) => {
    const px = ball.x; ball.vy -= GRAV * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
    // net
    if ((px - CX) * (ball.x - CX) < 0 && Math.abs(ball.z - CZ) < COURT.HW + 0.9 && ball.y < NETH + 0.03) {
      ball.x = CX + (px < CX ? -0.06 : 0.06); ball.vx *= -0.15; ball.vz *= 0.3; ball.live = false; sfx('click');
      if (S.serving) { S.fault++; if (S.fault >= 2) { endPoint(1 - S.last, 'Double fault 🙈'); } else { say('Fault — into the net! Second serve', 1500); S.pendFault = true; } } else endPoint(1 - S.last, 'Into the net');
      return;
    }
    if (ball.y <= BR) {
      ball.y = BR; ball.vy = Math.abs(ball.vy) * 0.66; ball.vx *= 0.86; ball.vz *= 0.86; S.bounces++; sfx('click');
      const side = ball.x < CX ? 0 : 1;
      if (S.bounces === 1) {
        const ok = S.serving ? (side !== S.last && inBox(ball.x, ball.z, side)) : (side !== S.last && inCourt(ball.x, ball.z));
        if (!ok) { if (S.serving) { S.fault++; ball.live = false; if (S.fault >= 2) endPoint(1 - S.last, 'Double fault 🙈'); else { say('Fault! Second serve', 1500); S.pendFault = true; } } else { endPoint(1 - S.last, side === S.last ? 'Into the net' : 'Out!'); } return; }
        S.serving = false; S.faultOK = true;
      } else if (S.bounces >= 2) { endPoint(S.last, 'Missed the return'); return; }
    }
    if (Math.abs(ball.x - CX) > 22 || Math.abs(ball.z - CZ) > 14) endPoint(1 - S.last, 'Out!');
  };
  // where will it be at a good hitting height on his side?
  const predict = () => {
    let x = ball.x, y = ball.y, z = ball.z, vx = ball.vx, vy = ball.vy, vz = ball.vz, bnc = S.bounces; const out = { x: ball.x, z: ball.z, t: 0 };
    for (let t = 0; t < 2.6; t += 0.04) { vy -= GRAV * 0.04; x += vx * 0.04; y += vy * 0.04; z += vz * 0.04; if (y <= BR) { y = BR; vy = Math.abs(vy) * 0.66; vx *= 0.86; vz *= 0.86; bnc++; } if (x > CX + 0.5 && bnc >= 1 && y < 1.5 && vy <= 0) { out.x = x; out.z = z; out.t = t; return out; } out.x = x; out.z = z; }
    return out;
  };

  const sceneObj = {
    kind: 'tennis', dur: 1e9, get exit() { return { gx: 26, gz: -0.4, bx: 27.4, bz: -0.4 }; },
    update(dt) {
      dt = Math.min(dt, 0.04); S.t += dt; S.msgT = (S.msgT || 0) - dt; const k = G.keys || {}, j = G.joy || { x: 0, y: 0, on: false };
      let fwd = clamp((k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) + (j.on ? j.y : 0), -1, 1), rgt = clamp((k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + (j.on ? j.x : 0), -1, 1);
      S.nia.aim = rgt; S.nia.depth = -fwd;       // while swinging: left/right aims, forward = drop shot, back = power
      // ---- Nia moves (or the auto-player does for testing) ----
      if (S.auto) { const tz = S.phase === 'rally' && S.last === 1 ? predictNia() : CZ; rgt = clamp((tz - P.z) * 2, -1, 1); fwd = 0; }
      const nv = V(fwd * 5.2, 0, rgt * 5.2), sm = Math.min(1, dt * 9); S.nia.vx = lerp(S.nia.vx, nv.x, sm); S.nia.vz = lerp(S.nia.vz, nv.z, sm);
      if (G.modalOpen || S.phase === 'over') { S.nia.vx = S.nia.vz = 0; }
      P.x = clamp(P.x + S.nia.vx * dt, CX - 14.2, CX - 0.9); P.z = clamp(P.z + S.nia.vz * dt, CZ - 6.4, CZ + 6.4); P.h = Math.PI / 2; g.speed = Math.hypot(S.nia.vx, S.nia.vz) * 0.5;
      // ---- he moves ----
      let tx = CX + 9, tz = CZ;
      if (S.phase === 'rally' && S.last === 0 && ball.live) { const p = predict(); tx = p.x + 0.6; tz = p.z; }
      else if (S.phase === 'serve' || S.phase === 'point') { tx = CX + 9; tz = CZ + (S.server === 1 ? 2 : 0); }
      tx = clamp(tx, CX + 1.4, CX + 14.2); tz = clamp(tz, CZ - 6.4, CZ + 6.4);
      { const dx = tx - bf.x, dz = tz - bf.z, d = Math.hypot(dx, dz), sp = Math.min(d * 5, 5.6); S.him.vx = lerp(S.him.vx, d > 0.05 ? dx / d * sp : 0, Math.min(1, dt * 8)); S.him.vz = lerp(S.him.vz, d > 0.05 ? dz / d * sp : 0, Math.min(1, dt * 8)); }
      bf.x += S.him.vx * dt; bf.z += S.him.vz * dt; bf.h = -Math.PI / 2; b.speed = Math.hypot(S.him.vx, S.him.vz) * 0.5;
      // ---- phases ----
      if (S.phase === 'intro') { if (S.t > 2.6) { resetPoint(); } }
      else if (S.phase === 'serve') {
        const sv = S.server; ball.live = false;
        if (ball.held >= 0) { const who = ball.held === 0 ? P : bf; ball.x = who.x + (sv === 0 ? 0.35 : -0.35); ball.z = who.z + 0.25; ball.y = 1.0; }
        if (S.serveT >= 0) { S.serveT += dt; ball.held = -2; const k2 = S.serveT / 0.6; ball.x = S.serveX; ball.z = S.serveZ; ball.y = 1.0 + Math.sin(Math.min(1, k2) * Math.PI * 0.62) * 1.55;
          if (S.serveT > 0.62) { serve(sv, S.servePow, S.serveAim); S.phase = 'rally'; S.serveT = -1; } }
        else if (sv === 1) { S.bfWait -= dt; if (S.bfWait <= 0) { S.serveT = 0; S.serveX = bf.x - 0.4; S.serveZ = bf.z - 0.3; S.servePow = Math.random() < 0.25 ? 1 : 0; S.serveAim = 0; } }
        else if (S.auto) { S.bfWait -= dt; if (S.bfWait <= 0) { S.serveT = 0; S.serveX = P.x + 0.4; S.serveZ = P.z + 0.3; S.servePow = 0; S.serveAim = rnd(-0.6, 0.6); } }
        if (S.pendFault) { S.pendFault = false; resetServe(); }
      } else if (S.phase === 'rally') {
        if (S.pendFault) { S.pendFault = false; resetServe(); }
        else if (ball.live !== false || true) {
          if (ball.live) stepBall(dt);
          // her auto-hit (test mode) / him
          if (S.auto && ball.live && S.last === 1 && reach(P.x, P.z, 1.6) && ball.x < CX && S.nia.sw < 0) hitByNia(rnd(-0.6, 0.6), 0);
          if (ball.live && S.last === 0 && ball.x > CX && S.him.decided < 0 && reach(bf.x, bf.z, 1.75) && (S.bounces >= 1 || ball.y < 1.9)) {
            const sp = Math.hypot(ball.vx, ball.vz), dd = Math.hypot(ball.x - bf.x, ball.z - bf.z); const pr = clamp(0.9 - sp * 0.012 - dd * 0.08, 0.4, 0.9); S.him.decided = Math.random() < pr ? 1 : 0;
            if (S.him.decided === 1) hitByHim(); else { S.him.hit.set(ball.x, 1.2, ball.z); S.him.sw = 0; }
          }
        }
      } else if (S.phase === 'point') { S.pt -= dt; if (S.pt <= 0) resetPoint(); }
      else if (S.phase === 'over') { S.pt -= dt; if (S.pt <= 0 && !S.shown) { S.shown = true; finish(); } }
      // ---- ball + shadow ----
      ballM.position.set(ball.x, ball.y, ball.z); shadowM.position.set(ball.x, 0.06, ball.z); shadowM.scale.setScalar(clamp(1.2 - ball.y * 0.2, 0.4, 1.2)); ballM.visible = shadowM.visible = S.phase !== 'intro';
      if (!ball.live && S.phase !== 'serve') { /* ball rests where it died */ }
      // ---- swings ----
      [S.nia, S.him].forEach((s) => { if (s.sw >= 0) { s.sw += dt; if (s.sw > 0.7) s.sw = -1; } });
      const nr = S.phase === 'rally' && S.last === 1 ? 1 : 0, hr = S.phase === 'rally' && S.last === 0 ? 1 : 0;
      place(racketNia, g, swingPose(S.nia, P.x, P.z, 1, 0, nr)); place(racketHim, b, swingPose(S.him, bf.x, bf.z, -1, 0, hr));
      g.ik.r.w = b.ik.r.w = 1;
      hudDraw();
    },
    cam(c, dt) {
      const tx = P.x - 9.5, ty = 5.0, tz = CZ + (P.z - CZ) * 0.5; if (!S.camInit) { S.camInit = true; c.position.set(tx, ty, tz); }
      c.position.x = damp(c.position.x, tx, 3, dt); c.position.y = damp(c.position.y, ty, 3, dt); c.position.z = damp(c.position.z, tz, 3, dt);
      c.lookAt(CX + 3.5, 0.5, CZ + (ball.z - CZ) * 0.25); const fov = 58; if (Math.abs(c.fov - fov) > 0.1) { c.fov = damp(c.fov, fov, 6, dt); c.updateProjectionMatrix(); }
    },
    prompt() { if (S.phase === 'over' || S.phase === 'intro' || S.phase === 'point') return ''; if (S.phase === 'serve') return S.server === 0 && S.serveT < 0 ? 'Serve 🎾  (hold S = power)' : ''; return 'Swing 🎾  (A/D aims)'; },
    onAct() {
      if (G.modalOpen) return;
      if (S.phase === 'serve' && S.server === 0 && S.serveT < 0) { S.serveT = 0; S.serveX = P.x + 0.4; S.serveZ = P.z + 0.3; S.servePow = S.nia.depth > 0.4 ? 1 : 0; S.serveAim = S.nia.aim; return; }
      if (S.phase === 'rally' && S.nia.sw < 0) {
        if (ball.live && ball.x < CX + 0.4 && S.last !== 0 && reach(P.x, P.z, 2.2)) hitByNia(S.nia.aim, S.nia.depth);
        else { S.nia.hit.set(P.x + 0.9, 1.1, P.z + 0.2); S.nia.sw = 0; sfx('whoosh'); }
      }
    },
    teardown() {
      hud.remove(); ballM.visible = shadowM.visible = false; racketNia.visible = racketHim.visible = false; g.ik = null; b.ik = null; g.speed = 0; b.speed = 0; g.applyOutfit(G.save.outfit); G.tennis = null;
    },
  };
  const predictNia = () => { let x = ball.x, y = ball.y, z = ball.z, vx = ball.vx, vy = ball.vy, vz = ball.vz; for (let t = 0; t < 2.4; t += 0.04) { vy -= GRAV * 0.04; x += vx * 0.04; y += vy * 0.04; z += vz * 0.04; if (y <= BR) { y = BR; vy = Math.abs(vy) * 0.66; vx *= 0.86; vz *= 0.86; } if (x < CX - 0.6 && y < 1.6) return z; } return z; };
  const resetServe = () => { S.phase = 'serve'; S.serving = true; S.last = -1; S.bounces = 0; S.serveT = -1; S.bfWait = 1.2; ball.live = false; ball.held = S.server; };
  const finish = () => {
    const win = S.winner === 0, prize = 25000;
    if (win) G.money.earn(prize, 'Tennis prize money 🏆');
    G.modal({ icon: win ? '🏆' : '🎾', title: win ? 'You won the match, Nia!' : 'He won this one!', body: win ? `Nia ${S.games[0]} – ${S.games[1]} Him 💖<br>He pays for the ice creams 🍦 and you get <b>${G.money.fmt(prize)}</b> prize money!` : `Nia ${S.games[0]} – ${S.games[1]} Him<br>So close! He’s grinning… maybe a rematch? 😏`, buttons: [{ t: 'Play again 🎾', fn: () => { S.games = [0, 0]; S.pts = [0, 0]; S.golden = false; S.server = 0; S.shown = false; S.winner = -1; resetPoint(); } }, { t: 'Back home 🏡', alt: true, fn: () => G.endScene() }] });
  };
  return sceneObj;
}
