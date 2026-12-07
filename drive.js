import { THREE, G, M, B, RB, CY, GRP, clamp, lerp, damp, angDiff, lampMat } from './util.js';
import { HIP } from './people.js';
import { bf } from './npc.js';
import { makeConvertible, makeScooty, makeBike, makeCycle } from './cars.js';
import { buildCity, cityCollide, xLines, zLines, bounds, CITY, RWIDTH, GATE_I } from './city.js';
import { musicStart, musicStop, sfx, engineStart, engineSet, engineStop } from './sfx.js';
import { burstHearts } from './animals.js';
import { TR, initTraffic, follow, drive, mkPolice } from './traffic.js';

const STATIONS = [{ n: 'Love FM 💗', k: 'slow' }, { n: 'Pop FM 🎉', k: 'party' }, { n: 'Chill FM 🌿', k: 'lull' }, { n: 'Retro FM 🕹️', k: 'game' }, { n: 'Radio off 🔇', k: null }];
const RW = RWIDTH, OFF = RW / 4, NX = xLines.length, NZ = zLines.length;
const LEFT = (d) => [d[1], -d[0]], RIGHT = (d) => [-d[1], d[0]];
const PI2 = Math.PI * 2;

export function sceneDrive(H) {
  const o = Object.assign({ driver: 'her', radio: 0, sky: 'day', vehicle: 'porsche', solo: false }, G.driveOpts || {}); if (o.solo) o.driver = 'her';
  buildCity(); CITY.root.visible = true;
  const cam0 = { near: G.camera.near, far: G.camera.far }; G.camera.near = 0.25; G.camera.far = 900; G.camera.updateProjectionMatrix();
  const prevSky = G.skyName; G.setSky(o.sky, true);
  const car = H.addProp(o.vehicle === 'scooty' ? makeScooty() : o.vehicle === 'bike' ? makeBike() : o.vehicle === 'cycle' ? makeCycle() : makeConvertible(o.vehicle === 'rolls' ? 'rolls' : 'porsche')); G.scene.add(car); car.rotation.order = 'YZX'; const U = car.userData;
  const girl = G.girl, bfp = bf.p, P = G.player;
  const herDrive = o.driver === 'her', solo = !!o.solo;
  Object.assign(U, { wrad: U.wrad || { scooty: 0.21, bike: 0.33, cycle: 0.34, rolls: 0.4 }[U.kind] || 0.34, wb: U.wb || { scooty: 1.7, bike: 1.9, cycle: 1.6, rolls: 3.2 }[U.kind] || 2.6 });
  if (solo) bf.p.root.visible = false;
  const S = { t: 0, x: xLines[GATE_I] + OFF, z: 70, phi: 0, v: 0, steer: 0, acc: 0, yr: 0, cam: 0, psi: 0, st: typeof o.radio === 'number' ? o.radio : (o.radio ? 0 : 4), glance: 0, glT: 3, up: 0, upT: 6, hit: 0, said: {}, speed: 0, dbg: true, bump: 0, wr: 0, line: 0 };
  const gp = H.V3(), gl = H.V3(), gr = H.V3(), tmp = H.V3(), tmp2 = H.V3();
  const bfDrives = !herDrive;
  // ---- traffic is shared with the walking city (traffic.js)
  initTraffic(); const traffic = TR.cars;
  // ---- state of my own car (he can drive it on autopilot)
  S.me = { x: S.x, z: S.z, phi: 0, v: 0, steer: 0, ni: GATE_I, nj: 1, d: [0, 1], wps: [], blk: false, wb: U.wb };
  const me = S.me; TR.me = me; TR.walker = null;
  const radio = (i) => { S.st = i; musicStop(); if (STATIONS[i].k) musicStart(STATIONS[i].k); G.toast('📻 ' + STATIONS[i].n, 2200); sfx('beep'); };
  if (STATIONS[S.st].k) musicStart(STATIONS[S.st].k);
  if (U.kind !== 'cycle') engineStart();
  const kd = (e) => { if (!G.cs || e.repeat) return; const k = e.key.toLowerCase(); if (k === 'r') radio((S.st + 1) % STATIONS.length); if (k === 'c') S.cam = (S.cam + 1) % 3; };
  addEventListener('keydown', kd);
  document.body.classList.add('driving'); const endB = document.getElementById('endBtn'); endB.textContent = 'Park 🅿️'; const hud = document.getElementById('dspeed');
  G.driveCtl = { radio: () => radio((S.st + 1) % STATIONS.length), cam: () => (S.cam = (S.cam + 1) % 3), horn: () => horn() };
  let hornT = 0; const horn = () => { if (hornT > 0) return; hornT = 0.5; sfx('honk'); traffic.forEach((c) => { if (Math.hypot(c.x - me.x, c.z - me.z) < 30) c.ghost = 0; }); };
  // seats
  const drv = herDrive ? girl : bfp, pas = herDrive ? bfp : girl;
  const sit = { lHip: [-1.32, 0.03, 0.03], rHip: [-1.32, -0.03, -0.03], lKnee: [1.25, 0, 0], rKnee: [1.25, 0, 0] };
  const seatW = (a, v) => { tmp.set(a[0], a[1], a[2]); car.localToWorld(tmp); v.copy(tmp); return v; };
  const sayD = (txt, ms = 3600) => G.say(herDrive ? P : bf, txt, ms), sayP = (txt, ms = 3600) => { if (!solo) G.say(herDrive ? bf : P, txt, ms); };
  const WL = solo ? ['Wheee!! This is so much fun 🎶', '', 'Wind in my hair ✨', '', 'I love this city 🌆', '', 'Best day ever 💕'] : bfDrives ? ['Where to, my love? 🚗💕', 'Hold on tight, princess 😏', 'Look at that skyline ✨', 'I could drive like this forever with you 🥰'] : ['Wow, look at you driving! 😍', 'You’re such a natural 🥹', 'Hair in the wind, music on… perfect 💞', 'Best day ever, Nia 🥰'];
  // ---- police: crash into someone and they pull you over (you pay the fine)
  S.copCool = 12; S.cop = null; let sirenT = 0;
  const startCop = (why, fine) => {
    if (S.cop || S.copCool > 0) return; const m = mkPolice(); G.scene.add(m); const f = tmp2.set(Math.sin(me.phi), 0, Math.cos(me.phi));
    S.cop = { st: 'chase', t: 0, why, fine, m, x: me.x - f.x * 38, z: me.z - f.z * 38, phi: me.phi, v: 18 }; G.toast('🚨 Police! Pull over…', 3200); sfx('siren');
  };
  TR.copCall = startCop;
  const updateCop = (dt, T) => {
    const c = S.cop; if (!c) return; c.t += dt; c.m.userData.flash(T); sirenT -= dt; if (sirenT <= 0 && c.st !== 'gone') { sirenT = 1.3; sfx('siren'); }
    const sn = Math.sin(me.phi), cs = Math.cos(me.phi);
    if (c.st === 'chase') {
      const tx = me.x - sn * 7.5, tz = me.z - cs * 7.5, dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz); c.phi += angDiff(c.phi, Math.atan2(dx, dz)) * Math.min(1, dt * 5); const sp = Math.min(22, 4 + d * 0.9); c.x += Math.sin(c.phi) * Math.min(sp * dt, d); c.z += Math.cos(c.phi) * Math.min(sp * dt, d);
      if (d < 1.2 && Math.abs(me.v) < 0.5) { c.st = 'talk'; G.say(G.player, 'Oh no… 😰', 1600);
        G.modal({ icon: '👮', title: 'Officer Khan', body: c.why + '<br><br>Fine: <b>' + G.money.fmt(c.fine) + '</b>', buttons: [{ t: 'Pay the fine 💸', fn: () => { G.money.spend(c.fine, 'Police fine 🚓'); G.toast('Fine paid. Drive safe, Nia! 🙏', 2600); c.st = 'leave'; c.t = 0; S.copCool = 45; } }] }); }
    } else if (c.st === 'leave') {
      c.v = Math.min(22, c.v + dt * 14); c.x += Math.sin(c.phi) * c.v * dt; c.z += Math.cos(c.phi) * c.v * dt; if (c.t > 5) { G.scene.remove(c.m); S.cop = null; }
    }
    if (S.cop) { c.m.position.set(c.x, 0.04, c.z); c.m.rotation.y = c.phi - Math.PI / 2; }
  };
  return {
    dbg: S, kind: 'drive', dur: 1e9,
    get exit() {   // get out wherever you parked (back home → the garden gate)
      if (me.z < 64 && Math.abs(me.x - 26) < 14) return { gx: 26, gz: 52.5, bx: 27.4, bz: 52.8 };
      const nr = (arr, v) => arr.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)), cx = nr(xLines, me.x), cz = nr(zLines, me.z), dx = me.x - cx, dz = me.z - cz;
      const sn = Math.sin(me.phi), cs = Math.cos(me.phi); let gx, gz;
      if (Math.min(Math.abs(dx), Math.abs(dz)) > 9) { gx = me.x + cs * 2.6; gz = me.z - sn * 2.6; }
      else if (Math.abs(dx) < Math.abs(dz)) { gx = cx + (dx < 0 ? -8.9 : 8.9); gz = me.z; } else { gx = me.x; gz = cz + (dz < 0 ? -8.9 : 8.9); }
      return { gx, gz, bx: gx + 1.1, bz: gz + 0.8 };
    },
    update(dt) {
      dt = Math.min(dt, 0.05); const T = S.t += dt; hornT -= dt;
      const k = G.keys || {}, j = G.joy || { x: 0, y: 0, on: false };
      // --- my car
      let th = 0, st = 0;
      if (herDrive) { th = clamp((k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) + (j.on ? j.y : 0), -1, 1); st = clamp((k.a || k.arrowleft ? 1 : 0) - (k.d || k.arrowright ? 1 : 0) - (j.on ? j.x : 0), -1, 1); }
      else { follow(me, dt, Math.min(12.5, U.maxV * 0.85)); th = me.thIn; st = me.stIn; if (T < 2.5) { th = 0; } }
      if (S.cop || G.modalOpen) { th = -1; st = 0; if (Math.abs(me.v) < 0.4) { me.v = 0; th = 0; } }
      drive(me, th, st, dt, herDrive ? U.maxV : Math.min(14, U.maxV));
      // buildings + trees
      const f = tmp2.set(Math.sin(me.phi), 0, Math.cos(me.phi)); let hit = false;
      for (const s of [U.colOff, -U.colOff]) { const q = { x: me.x + f.x * s, z: me.z + f.z * s }; if (cityCollide(q, U.colR)) { hit = true; me.x += q.x - (me.x + f.x * s); me.z += q.z - (me.z + f.z * s); } }
      // other cars
      S.copCool -= dt; let serious = 0;
      traffic.forEach((c) => {
        if (!c.placed) return;
        const cx = c.x + Math.sin(c.phi) * c.L * 0.5, cz = c.z + Math.cos(c.phi) * c.L * 0.5, dx = me.x - cx, dz = me.z - cz, d = Math.hypot(dx, dz), hr = U.hitR + (c.L - 3.9) * 0.25;
        if (d < hr && d > 1e-3) { const pu = (hr - d) * 0.5; me.x += dx / d * pu; me.z += dz / d * pu; c.x -= dx / d * pu; c.z -= dz / d * pu; if (Math.abs(me.v) > 2.5 || Math.abs(c.v) > 2.5) hit = true; serious = Math.max(serious, Math.abs(me.v) + Math.abs(c.v) * 0.5); me.v *= 0.6; c.v *= 0.4; }
      });
      if (serious > 7 && !S.cop && S.copCool <= 0 && !U.cyc0) startCop('You crashed into another car. That was reckless driving!', Math.round((1.2 + Math.random() * 3.6) * 100) * 10000);
      if (hit && S.bump <= 0) { S.bump = 0.7; sfx('bump'); if (Math.abs(me.v) > 3) { me.v *= 0.4; if (herDrive) { sayP('Careful, babe!! 😱', 2200); } } }
      S.bump -= dt;
      me.x = clamp(me.x, bounds.x0, bounds.x1); me.z = clamp(me.z, bounds.z0 - 2, bounds.z1);
      if (me.z <= bounds.z0 - 1.9 && me.v < 0) me.v = 0;
      const sp = Math.abs(me.v); S.speed = sp;
      // --- car mesh
      const roll = U.two ? -clamp(me.yr * me.v * U.leanK, -0.3, 0.3) : clamp(me.yr * me.v * 0.012, -0.06, 0.06), pitch = clamp(me.acc * 0.0035, -0.04, 0.04);
      car.position.set(me.x, 0.04, me.z); car.rotation.set(roll, me.phi - Math.PI / 2, pitch);
      S.wr += me.v * dt / U.wrad; U.wheels.forEach((w) => (w.rotation.z = -S.wr)); U.pivots.forEach((p) => p && (p.rotation.y = me.steer * (U.two ? 0.38 : 0.42) / (1 + sp / (U.two ? 9 : 14))));
      if (U.spin) U.spin.rotation.x = -me.steer * 1.9; if (U.crank) { S.crk = (S.crk || 0) + (sp * 0.9 + (th > 0 ? 1.6 : 0.4)) * dt * 2.2; U.crank.rotation.z = -S.crk; } car.updateMatrixWorld(true);
      const night = clamp(G.dark * 1.4, 0, 1); U.cone.opacity = 0.055 * night;
      CITY.update(G.dark); updateCop(dt, T);
      // --- people
      const dz = 0.42, g = girl, b = bfp;
      const dPos = seatW(U.seatD, gp), pPos = seatW(U.seatP, gl);
      const place = (who, pos, isGirl) => { const act = isGirl ? P : bf; act.x = pos.x; act.z = pos.z; act.y = pos.y - (HIP * who.scale - 0.075); act.h = me.phi; };
      place(drv, dPos, herDrive); if (!solo) place(pas, pPos, !herDrive);
      [g, b].forEach((p) => { p.sit = damp(p.sit, 1, 8, dt); p.speed = 0; p.armMode = 'none'; });
      S.glT -= dt; if (S.glT <= 0) { S.glance = 2.2; S.glT = 6 + Math.random() * 6; } S.glance -= dt;
      const hd = (p) => { const v = H.V3(); p.head && p.head.getWorldPosition(v); return v; };
      if (S.glance > 0) { const hp = hd(drv); pas.lookTarget = { x: hp.x, y: hp.y, z: hp.z }; drv.lookTarget = null; } else { pas.lookTarget = null; drv.lookTarget = null; }
      drv.smile = pas.smile = 1; drv.eyesClosed = 0; pas.eyesClosed = pas.eyesClosed || 0;
      S.upT -= dt; if (S.upT <= 0 && sp > 9) { S.up = 3.2; S.upT = 12 + Math.random() * 10; sayP(pick(['Wooo! 🙌', 'Weeee! 🎉', 'Faster!! 😂', 'I love this!! 💕']), 2600); } S.up -= dt; const upw = S.up > 0 ? clamp(Math.min(3.2 - S.up, S.up) * 2.5, 0, 1) : 0;
      const lean = clamp(-me.yr * 0.25, -0.12, 0.12) + (U.two ? roll * 0.7 : 0), tq = U.torso || 0.05;
      const sitMoto = { lHip: [-1.08, 0.12, 0.03], rHip: [-1.08, -0.12, -0.03], lKnee: [1.5, 0, 0], rKnee: [1.5, 0, 0] };
      let legs = U.legs === 'moto' ? sitMoto : sit;
      if (U.legs === 'cycle') { const a = S.crk || 0; legs = { lHip: [-0.98 + 0.42 * Math.sin(a), 0.05, 0.02], rHip: [-0.98 - 0.42 * Math.sin(a), -0.05, -0.02], lKnee: [1.25 - 0.62 * Math.cos(a + 0.5), 0, 0], rKnee: [1.25 + 0.62 * Math.cos(a + 0.5), 0, 0] }; }
      H.setOv(drv, { ...legs, torso: [tq, 0, lean * 0.5], hips: [0, 0, 0], head: [0.02 - tq * 0.5, 0, lean * 0.2] }, dt);
      if (!solo) {
        const rest = { lSh: [-0.5, -0.1, -0.12], lEl: [-1.2, 0, 0], rSh: [-0.5, 0.1, 0.12], rEl: [-1.2, 0, 0] }, hi = { lSh: [-2.7, 0, -0.3], lEl: [-0.15, 0, 0], rSh: [-2.7, 0, 0.3], rEl: [-0.15, 0, 0] };
        const pLegs = U.two ? { ...sit, lKnee: [0.9, 0, 0], rKnee: [0.9, 0, 0], lHip: [-1.2, 0.25, 0.1], rHip: [-1.2, -0.25, -0.1] } : sit;
        H.setOv(pas, { ...pLegs, ...(U.two ? {} : H.mixOv(rest, hi, upw)), torso: [U.two ? 0.32 : 0.0, 0, lean * 0.4 + 0.04 * Math.sin(T * 1.1)], hips: [0, 0, 0], head: [U.two ? -0.15 : 0.0, 0.05 * Math.sin(T * 0.7), lean * 0.2 + upw * -0.1] }, dt);
      }
      drv.ik = null; pas.ik = null;
      { U.gripL.getWorldPosition(gl); U.gripR.getWorldPosition(gr); const pole = U.two ? [0.9, -1, -0.1] : [0.6, -1, -0.2], poleR = U.two ? [-0.9, -1, -0.1] : [-0.6, -1, -0.2];
        drv.ik = { l: { t: gl, pole, w: 1 }, r: { t: gr, pole: poleR, w: 1 } }; }
      if (U.two && !solo) { S.pl = S.pl || H.V3(); S.pr = S.pr || H.V3(); drv.torso.getWorldPosition(tmp); const sc = drv.scale, sn = Math.sin(me.phi), cs = Math.cos(me.phi);
        S.pl.set(tmp.x + cs * 0.15 * sc + sn * 0.13 * sc, tmp.y + 0.2 * sc, tmp.z - sn * 0.15 * sc + cs * 0.13 * sc); S.pr.set(tmp.x - cs * 0.15 * sc + sn * 0.13 * sc, tmp.y + 0.2 * sc, tmp.z + sn * 0.15 * sc + cs * 0.13 * sc);
        pas.ik = { l: { t: S.pl, pole: [0.8, -1, 0.2], w: 1 }, r: { t: S.pr, pole: [-0.8, -1, 0.2], w: 1 } }; }
      // --- chatter
      for (let i = 0; i < WL.length; i++) { const at = 4 + i * (solo ? 18 : 26); if (WL[i] && T > at && !S.said[i]) { S.said[i] = 1; if (i % 2 === 0) sayD(WL[i], 4200); else sayP(WL[i], 4200); if (i === 2) burstHearts(me.x, 1.8, me.z, 4); } }
      if (T > 12 && !S.said.fast && sp > 20) { S.said.fast = 1; if (herDrive) sayP('Slow down speedy!! 😂', 3000); else sayD('Zoom zoom 😎', 3000); }
      if (T > 6 && !S.said.end && me.z <= bounds.z0 - 1.5) { S.said.end = 1; G.toast('That’s the way back home 🏡 (tap Park to get out)', 3000); }
      if (U.kind !== 'cycle') engineSet(sp / U.maxV, Math.max(0, th));
      if (hud) { const t = Math.round(sp * 3.6) + ' km/h  ·  ' + STATIONS[S.st].n; if (hud.textContent !== t) hud.textContent = t; }
      // lamps hold near the car (so the pooled lights follow)
    },
    cam(c, dt) {
      const me = S.me; const sp = Math.abs(me.v); const f = tmp2.set(Math.sin(me.phi), 0, Math.cos(me.phi));
      S.psi += angDiff(S.psi, me.phi) * Math.min(1, dt * (S.cam === 0 ? 3.2 : 8));
      const ck = U.camK || 1; if (S.cam === 0) { const dist = (5.2 + sp * 0.06) * (0.55 + 0.45 * ck), h = (2.1 + sp * 0.02) * (0.7 + 0.3 * ck); c.position.set(me.x - Math.sin(S.psi) * dist, h, me.z - Math.cos(S.psi) * dist); c.lookAt(me.x + f.x * 3, 1.15 * (0.8 + 0.2 * ck), me.z + f.z * 3); H.setFov(c, 60 + sp * 0.5); }
      else if (S.cam === 1) { const a = me.phi + 2.2; c.position.set(me.x + Math.sin(a) * 5.6 * ck + f.x * 2.2, 1.5 * (0.6 + 0.4 * ck), me.z + Math.cos(a) * 5.6 * ck + f.z * 2.2); c.lookAt(me.x + f.x * 1.6, 1.05, me.z + f.z * 1.6); H.setFov(c, 50); }
      else { tmp.set(U.cockpit[0], U.cockpit[1], U.cockpit[2]); car.localToWorld(tmp); c.position.copy(tmp); c.lookAt(tmp.x + f.x * 10, 1.35, tmp.z + f.z * 10); H.setFov(c, 72); }
    },
    prompt: () => (G.mobile ? 'Joystick drives 🚗 · 📻 radio · 🎥 camera' : (herDrive ? 'W/S gas & brake · A/D steer · ' : 'He’s driving 😎 · ') + 'R radio · C camera · E horn · Esc park'),
    onAct() { G.driveCtl && G.driveCtl.horn(); },
    teardown() {
      endB.textContent = 'End 💕';
      removeEventListener('keydown', kd); engineStop(); G.driveCtl = null; document.body.classList.remove('driving');
      TR.me = null; TR.copCall = null; if (S.cop) { G.scene.remove(S.cop.m); S.cop = null; } G.setSky(prevSky, true); G.camera.near = cam0.near; G.camera.far = cam0.far; G.camera.updateProjectionMatrix(); G.girl.ik = null; bf.p.ik = null; G.driveOpts = null; bf.p.root.visible = true;
    },
  };
}
const pick = (a) => a[(Math.random() * a.length) | 0];
