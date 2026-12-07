// Nia's little pink garage by the driveway: scooty, sport bike and cycle on display; each one opens the ride menu.
import { THREE, G, M, MT, B, RB, CY, SP, PLN, GRP, mk, TX, rep, ctex, lampMat, colRect, addLamp, addRoof, addInteract, glowPoints } from './util.js';
import { LAY } from './world.js';
import { makeScooty, makeBike, makeCycle } from './cars.js';

export function buildGarage() {
  const S = G.scene, { x0, x1, z0, z1 } = LAY.garage, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, H = 3.0;
  const pink = M('#ffd3df'), white = M('#ffffff'), rose = M('#fbd5e1');
  B(W + 0.5, 0.1, D + 0.5, M('#efe1d6'), cx, 0.05, cz, S, true);
  PLN(W, D, MT(rep(TX.checker('#d9ccc7', '#e8dedb', 6), W / 1.4, D / 1.4)), cx, 0.108, cz, S);
  // walls (open to the south)
  B(W, H, 0.22, pink, cx, H / 2, z0 + 0.11, S, true); [-1, 1].forEach((sd) => B(0.22, H, D, pink, cx + sd * (W / 2 - 0.11), H / 2, cz, S, true));
  B(W + 0.3, 0.12, 0.3, white, cx, 0.08, z0 + 0.1, S); B(W + 0.3, 0.45, 0.34, white, cx, H - 0.28, z1 - 0.17, S, true);    // lintel beam above the opening
  B(W - 0.5, 0.34, 0.24, M('#ffb3cf'), cx, H - 0.52, z1 - 0.3, S);                                                    // rolled-up shutter
  [-1, 1].forEach((sd) => B(0.24, H, 0.24, white, cx + sd * (W / 2 - 0.12), H / 2, z1 - 0.12, S, true));
  B(W + 0.9, 0.18, D + 0.9, rose, cx, H + 0.09, cz, S, true); B(W + 1.0, 0.08, D + 1.0, white, cx, H + 0.22, cz, S);
  addRoof(x0 - 0.45, z0 - 0.45, x1 + 0.45, z1 + 0.45, H + 0.25);
  colRect(cx, z0 + 0.11, W, 0.3); colRect(x0 + 0.11, cz, 0.3, D); colRect(x1 - 0.11, cz, 0.3, D);
  // neon sign over the opening
  { const t = ctex(640, 140, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '800 62px "Trebuchet MS",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff4fa3'; g.shadowBlur = 20; g.fillStyle = '#ffe3f0'; g.fillText('NIA’S GARAGE', w / 2, h / 2 + 2); });
    const nm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); nm.userData = { base: 0.9, gain: 0.3, col: new THREE.Color('#ffffff') }; G.lampMats.push(nm);
    mk(new THREE.PlaneGeometry(4.2, 0.92), nm, cx, H + 0.62, z1 + 0.4, S).rotation.y = 0;
    B(4.4, 0.05, 0.06, M('#ffb3cf'), cx, H + 0.1 + 0.2, z1 + 0.38, S); }
  // inside: pegboard, shelf with helmets, little rug, string lights
  const pb = B(W - 1.2, 1.25, 0.05, M('#f7e8dd'), cx, 1.75, z0 + 0.25, S);
  [-1, 0, 1].forEach((i) => { B(0.05, 0.5, 0.05, M('#c9ced6', { type: 'phong' }), cx + i * 1.8, 1.8, z0 + 0.3, S); B(0.3, 0.05, 0.05, M('#ff7fb4'), cx + i * 1.8 + 0.14, 2.0, z0 + 0.3, S); });
  B(W - 2.4, 0.06, 0.4, M('#e9c9a6'), cx, 1.05, z0 + 0.45, S); ['#ff8fbf', '#ffffff', '#b9a2f0', '#ffd45e'].forEach((c, i) => { const h = SP(0.15, M(c, { type: 'phong', shininess: 110 }), cx - 1.5 + i * 1.0, 1.23, z0 + 0.5, S, true, 1, 0.85, 1.05); const v = B(0.16, 0.05, 0.04, M('#1e1e24'), cx - 1.5 + i * 1.0, 1.22, z0 + 0.65, S); });
  PLN(W - 1.4, 2.0, MT(rep(TX.checker('#ffc5da', '#ffe3ee', 4), 2.2, 1.2)), cx, 0.115, cz + 0.2, S);
  const pts = []; for (let i = 0; i <= 14; i++) { const x = x0 + 0.5 + ((W - 1.0) * i) / 14; pts.push(x, H - 0.42 - Math.sin((i / 14) * Math.PI) * 0.12, z1 - 0.5); } S.add(glowPoints(pts, '#ffd9a0', 0.2, 0.2));
  addLamp(cx - 2, H - 0.3, cz, '#ffe6f2', 22, 9, 'garage'); addLamp(cx + 2, H - 0.3, cz, '#ffe6f2', 22, 9, 'garage');
  // the rides, nose pointing out to the drive
  const place = (m, x, z, rot) => { m.position.set(x, 0.11, z); m.rotation.y = rot; S.add(m); colRect(x, z, 0.8, 1.6); return m; };
  const sc = place(makeScooty(), x0 + 1.9, cz + 0.2, -Math.PI / 2 + 0.12), bk = place(makeBike(), cx + 0.1, cz + 0.1, -Math.PI / 2 - 0.1), cy = place(makeCycle(), x1 - 1.9, cz + 0.2, -Math.PI / 2 + 0.2);
  sc.position.z -= 0.9; bk.position.z -= 1.0; cy.position.z -= 0.85; // (origin is at the back wheel → centre them)
  [[sc, 'scooty', 'Take the scooty out 🛵'], [bk, 'bike', 'Take the sport bike out 🏍️'], [cy, 'cycle', 'Take the cycle out 🚲']].forEach(([m, k, label]) => addInteract({ x: m.position.x, z: z1 + 1.3, r: 1.7, label: () => label, act: () => { G.sfx && G.sfx('bell'); G.openDrive && G.openDrive(k); } }));
  addInteract({ x: cx, z: z1 + 1.6, r: 5.2, label: () => 'Pick a ride 🛵🚲🏍️', act: () => G.openDrive && G.openDrive(), vis: 1 });
}
