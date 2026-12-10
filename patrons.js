import { THREE, G, colCirc, clamp } from './util.js';

// ---------------------------------------------------------------------------------------------
// Everyday people INSIDE the shops, pubs, cafés, cinema, hospital… (cheap blocky people drawn with a handful
// of instanced meshes, so the whole town can be full of life without slowing the game down)
// ---------------------------------------------------------------------------------------------
export const PAT = { list: [], built: false };
const SHIRT = ['#ffb3cf', '#d9c8f5', '#cfe3fb', '#fff0a8', '#c9f0d8', '#ffd0a8', '#ff8fb8', '#ffffff', '#9ad0f5', '#e0584f', '#3d5a99', '#2e2e38', '#f4c95d', '#7bc67e', '#b69cf0'];
const PANTS = ['#3d5a8a', '#2b2b35', '#c9b79c', '#5f6f8f', '#7a5a43', '#e8e0d0'];
const SKIN = ['#f1c4a0', '#e0ac85', '#c98f62', '#a8704a', '#8d5a3b', '#f6d4b8'];
const HAIR = ['#1f1410', '#2b1a12', '#4a2f20', '#6b4a30', '#c8a14a', '#9a9a9a', '#101010'];
const pick = (a) => a[(Math.random() * a.length) | 0];
const FLOOR = 0.13;

// pose: 'stand' | 'sit'  (seat = height of the seat top above the floor)   act: 'idle' | 'sip' | 'talk' | 'watch' | 'browse' | 'type' | 'pray'
export function addPatron(o) {
  const f = o.f !== undefined ? o.f : Math.random() < 0.5;
  const p = {
    x: o.x, z: o.z, y: o.y ?? FLOOR, yaw: o.yaw || 0, pose: o.pose || 'stand', seat: o.seat ?? 0.42, act: o.act || 'idle', f,
    sc: o.sc || (0.93 + Math.random() * 0.1), ph: Math.random() * 6.28, long: o.long ?? (f && Math.random() < 0.8), k: PAT.list.length,
    shirt: o.shirt || pick(SHIRT), pants: o.pants || pick(PANTS), skin: o.skin || pick(SKIN), hair: o.hair || pick(HAIR), kid: !!o.kid, said: 0,
  };
  if (p.kid) p.sc *= 0.68;
  PAT.list.push(p);
  if (o.solid && p.pose === 'stand') colCirc(p.x, p.z, 0.32);
  return p;
}

export function initPatrons() {
  if (PAT.built || !PAT.list.length) return; PAT.built = true;
  const N = PAT.list.length, root = new THREE.Group(); G.scene.add(root);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const mk = (geo) => { const im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false; im.castShadow = false; for (let k = 0; k < N; k++) im.setColorAt(k, new THREE.Color('#fff')); root.add(im); return im; };
  const gLeg = new THREE.BoxGeometry(0.15, 0.82, 0.15).translate(0, -0.41, 0), gShin = new THREE.BoxGeometry(0.14, 0.45, 0.14).translate(0, -0.225, 0), gArm = new THREE.BoxGeometry(0.1, 0.56, 0.1).translate(0, -0.26, 0);
  const I = {
    torso: mk(new THREE.BoxGeometry(0.37, 0.58, 0.22).translate(0, 0.29, 0)), legL: mk(gLeg), legR: mk(gLeg), shinL: mk(gShin), shinR: mk(gShin), armL: mk(gArm), armR: mk(gArm),
    head: mk(new THREE.SphereGeometry(0.125, 10, 8)), hair: mk(new THREE.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    back: mk(new THREE.BoxGeometry(0.22, 0.42, 0.07).translate(0, -0.2, 0)), skirt: mk(new THREE.CylinderGeometry(0.19, 0.3, 0.46, 10, 1, true).translate(0, -0.23, 0)),
  };
  const C = (k, key, c) => I[key].setColorAt(k, new THREE.Color(c));
  PAT.list.forEach((p) => {
    const sh = new THREE.Color(p.shirt), skin = new THREE.Color(p.skin), pants = p.f && Math.random() < 0.45 ? skin.clone() : new THREE.Color(p.pants);
    C(p.k, 'torso', sh); C(p.k, 'legL', pants); C(p.k, 'legR', pants); C(p.k, 'shinL', pants); C(p.k, 'shinR', pants); C(p.k, 'armL', Math.random() < 0.6 ? sh : skin); C(p.k, 'armR', Math.random() < 0.6 ? sh : skin);
    C(p.k, 'head', skin); C(p.k, 'hair', p.hair); C(p.k, 'back', p.hair); C(p.k, 'skirt', sh.clone().offsetHSL(0, 0, 0.05));
    p.skirtOn = p.f && Math.random() < 0.55;
  });
  Object.values(I).forEach((im) => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ'; const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const put = (key, p, lx, ly, lz, rx = 0, sy = 1, sx = 1) => {
    const cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), s = p.sc;
    o.position.set(p.x + (lx * cs + lz * sn) * s, p.y + ly * s, p.z + (-lx * sn + lz * cs) * s); o.rotation.set(rx, p.yaw, 0); o.scale.set(s * sx, s * sy, s * sx); o.updateMatrix(); I[key].setMatrixAt(p.k, o.matrix);
  };
  const hide = (key, p) => I[key].setMatrixAt(p.k, zero);
  function pose(p, t) {
    const ph = p.ph, sit = p.pose === 'sit';
    const sway = Math.sin(t * 1.3 + ph) * 0.02, breathe = Math.sin(t * 1.9 + ph) * 0.006;
    let hipY, hz = 0;
    if (sit) { hipY = p.seat + 0.08; } else hipY = 0.82;
    // legs
    if (sit) {
      put('legL', p, -0.09, hipY, 0, -Math.PI / 2 + 0.06, 0.52); put('legR', p, 0.09, hipY, 0, -Math.PI / 2 + 0.06, 0.52);
      const knee = hipY - 0.03, sy = Math.max(0.3, knee / 0.45); put('shinL', p, -0.09, knee, 0.42, 0, sy); put('shinR', p, 0.09, knee, 0.42, 0, sy);
      hz = -0.04;
    } else {
      const sw = p.act === 'browse' ? Math.sin(t * 1.6 + ph) * 0.12 : 0;
      put('legL', p, -0.09, hipY, 0, sw); put('legR', p, 0.09, hipY, 0, -sw); hide('shinL', p); hide('shinR', p);
    }
    // torso + head
    const lean = p.act === 'type' ? 0.18 : (p.act === 'pray' ? 0.1 : 0);
    put('torso', p, 0, hipY, hz, lean); const hy = hipY + 0.58 + 0.13 + breathe, hzz = hz + Math.sin(lean) * 0.5;
    const look = p.act === 'watch' ? 0 : Math.sin(t * 0.55 + ph) * 0.35;
    { const savedYaw = p.yaw; p.yaw = savedYaw + look; put('head', p, 0, hy, hzz); put('hair', p, 0, hy + 0.025, hzz - 0.01); p.yaw = savedYaw; }
    if (p.long) put('back', p, 0, hy - 0.06, hzz - 0.13); else hide('back', p);
    if (p.skirtOn) put('skirt', p, 0, hipY + 0.04, hz); else hide('skirt', p);
    // arms
    const sh = hipY + 0.5; let aL = 0.05 + sway, aR = -0.05 - sway;
    if (p.act === 'sip') { const c = (t * 0.22 + ph) % 1, up = c < 0.25 ? Math.sin(c / 0.25 * Math.PI) : 0; aR = -1.1 - up * 0.9; aL = -0.9; }
    else if (sit) { aL = -1.15; aR = -1.15; }
    if (p.act === 'talk') { aR = -0.7 + Math.sin(t * 3.1 + ph) * 0.25; }
    if (p.act === 'type') { aL = -1.25 + Math.sin(t * 9 + ph) * 0.06; aR = -1.25 + Math.sin(t * 9 + ph + 2) * 0.06; }
    if (p.act === 'pray') { aL = -1.7; aR = -1.7; }
    if (p.act === 'browse') { aR = -0.6 + Math.sin(t * 0.9 + ph) * 0.5; }
    put('armL', p, -0.24, sh, hz, aL); put('armR', p, 0.24, sh, hz, aR);
  }
  PAT.list.forEach((p) => { pose(p, 0); p.drawnOnce = true; }); Object.values(I).forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  const SAY = ['Hi Nia! 😊', 'Love your outfit!', 'Omg are you Nia?! 😍', 'Hello! 👋', 'Cute bag!', 'Namaste 🙏', 'Nice to see you!', 'Great place, na? ✨'];
  let said = 0;
  G.upd.push((dt, t) => {
    const pl = G.player; if (!pl) return;
    // only bother when she is somewhere near a shop
    let near = false; for (const p of PAT.list) { if (Math.abs(p.x - pl.x) < 70 && Math.abs(p.z - pl.z) < 70) { near = true; break; } }
    if (!near && PAT.once) return;
    PAT.once = true;
    for (const p of PAT.list) { if (Math.abs(p.x - pl.x) < 70 && Math.abs(p.z - pl.z) < 70) pose(p, t); else if (!p.drawnOnce) { pose(p, 0); p.drawnOnce = true; } }
    Object.values(I).forEach((im) => { im.instanceMatrix.needsUpdate = true; });
    said -= dt;
    if (said <= 0 && !G.cs && !G.modalOpen) {
      for (const p of PAT.list) { if (Math.hypot(p.x - pl.x, p.z - pl.z) < 2.3 && Math.abs(p.y - (pl.y || 0)) < 1.5) { said = 14 + Math.random() * 10; G.say({ x: p.x, y: p.y + p.seat * (p.pose === 'sit' ? 0.6 : 0), z: p.z }, SAY[(Math.random() * SAY.length) | 0], 2600); break; } }
    }
  });
  PAT.root = root;
}
