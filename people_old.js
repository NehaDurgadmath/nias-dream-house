import { THREE, G, M, MT, B, RB, CY, SP, CAP, GRP, mk, damp, clamp, angDiff, resolve } from './util.js';

export const OUTFITS = [
  { name: 'Pink sundress', top: '#ffb3cf', sleeve: 'none', skirt: { c: '#ffb3cf', len: 0.5, flare: 1.15 }, shoes: '#ffffff', extra: 'bow' },
  { name: 'Denim & crop top', top: '#ffffff', sleeve: 'short', legs: { up: '#6b95d6', lo: '#6b95d6' }, shoes: '#ffffff' },
  { name: 'Cosy hoodie', top: '#d9c8f5', sleeve: 'long', legs: { up: '#b7a3e6', lo: null }, shoes: '#fff0f5', extra: 'hood' },
  { name: 'Cherry party dress', top: '#c1102f', sleeve: 'none', skirt: { c: '#c1102f', len: 0.4, flare: 1.35 }, shoes: '#1e1e22' },
  { name: 'Black co-ord set', top: '#25252b', sleeve: 'none', skirt: { c: '#25252b', len: 0.34, flare: 0.95 }, shoes: '#ffffff' },
  { name: 'Sunshine floral', top: '#ffe27a', sleeve: 'short', skirt: { c: '#ffe27a', len: 0.72, flare: 1.5 }, shoes: '#d9a77b', extra: 'flower' },
  { name: 'Pastel kurti set', top: '#bfe6d3', sleeve: 'long', skirt: { c: '#bfe6d3', len: 0.66, flare: 1.0 }, shoes: '#f0d9a8', extra: 'dupatta' },
  { name: 'Cosy pyjamas', top: '#cfe6ff', sleeve: 'long', legs: { up: '#cfe6ff', lo: '#cfe6ff' }, shoes: '#ffb3cf' },
  { name: 'Gym set', top: '#ff6fa3', sleeve: 'none', legs: { up: '#2b2b3a', lo: '#2b2b3a' }, shoes: '#ffffff' },
];
export const HAIRS = ['Long & loose', 'High ponytail', 'Two buns', 'Side braid', 'Cute bob'];
export const HAIR_COLORS = ['#2a1a16', '#6b3f2a', '#8c2f4a', '#e88aa8'];

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

export function makePerson({ female = true, skin = '#f1c4a0', hair = '#2a1a16', scale = 0.93, outfit = null, hairStyle = 0 } = {}) {
  const root = new THREE.Group();
  const body = GRP(0, 0, 0, root);
  const m = { skin: mat(skin), top: mat('#fff'), skirt: new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide }), thigh: mat(skin), shin: mat(skin), shoe: mat('#fff'), hair: mat(hair), uarm: mat(skin), farm: mat(skin), extra: mat('#fff') };
  const SH = 0.5 + (female ? 0 : 0.03);
  const hips = GRP(0, 0.82, 0, body);
  const cs = true;
  // legs
  const mkLeg = (sx) => {
    const hip = GRP(sx * 0.085, 0, 0, hips);
    CAP(0.07, 0.28, m.thigh, 0, -0.21, 0, hip, cs);
    const knee = GRP(0, -0.4, 0, hip);
    CAP(0.06, 0.26, m.shin, 0, -0.2, 0, knee, cs);
    RB(0.11, 0.07, 0.22, 0.03, m.shoe, 0, -0.38, 0.045, knee, cs);
    return { hip, knee };
  };
  const L = mkLeg(1), R = mkLeg(-1);
  // torso
  const torso = GRP(0, 0, 0, hips);
  const tm = CAP(female ? 0.12 : 0.15, 0.28, m.top, 0, 0.28, 0, torso, cs); tm.scale.set(1, 1, 0.78);
  SP(female ? 0.125 : 0.15, m.top, 0, 0.02, 0, torso, cs, 1, 0.7, 0.8);
  const skirtG = GRP(0, 0.04, 0, hips);
  const skirt = mk(new THREE.CylinderGeometry(0.14, 0.3, 0.5, 24, 1, true), m.skirt, 0, -0.25, 0, skirtG, true);
  skirtG.visible = false;
  // neck + head
  CY(0.045, 0.05, 0.1, m.skin, 0, 0.6, 0, torso, false, 8);
  const head = GRP(0, 0.78, 0, torso);
  const hs = SP(0.17, m.skin, 0, 0, 0, head, cs, 1, 1.04, 1);
  const eyeM = M('#2b1d1a');
  [-1, 1].forEach(sx => {
    SP(0.025, eyeM, sx * 0.065, -0.005, 0.152, head, false, 0.9, 1.4, 0.5);
    SP(0.008, M('#fff'), sx * 0.06, 0.012, 0.164, head);
    if (female) SP(0.03, M('#ff9fb8', { transparent: true, opacity: 0.55 }), sx * 0.1, -0.05, 0.135, head, false, 1.3, 0.8, 0.4);
    else B(0.05, 0.012, 0.01, eyeM, sx * 0.065, 0.045, 0.158, head);
  });
  const mouth = mk(new THREE.TorusGeometry(0.018, 0.005, 6, 10, Math.PI), M('#c55a73'), 0, -0.065, 0.158, head); mouth.rotation.z = Math.PI;
  SP(0.012, m.skin, 0, -0.025, 0.168, head);
  // hair pieces
  const H = {};
  const cap = (g, off = 0) => {
    const c = mk(new THREE.SphereGeometry(0.188, 24, 16, 0, Math.PI * 2, 0, 1.78), m.hair, 0, 0.01, -0.015, g, true); c.rotation.x = -0.28 - off; return c;
  };
  const bangs = (g) => { SP(0.1, m.hair, 0.0, 0.1, 0.12, g, false, 1.45, 0.5, 0.7); SP(0.05, m.hair, -0.12, 0.05, 0.1, g, false, 0.8, 1.4, 0.6); SP(0.05, m.hair, 0.12, 0.05, 0.1, g, false, 0.8, 1.4, 0.6); };
  H.long = GRP(0, 0, 0, head); cap(H.long); bangs(H.long); SP(0.2, m.hair, 0, -0.3, -0.1, H.long, true, 1.0, 2.2, 0.62);
  [-1, 1].forEach(sx => CAP(0.045, 0.34, m.hair, sx * 0.165, -0.22, 0.03, H.long));
  H.pony = GRP(0, 0, 0, head); cap(H.pony); bangs(H.pony);
  { const t = CAP(0.07, 0.4, m.hair, 0, 0.0, 0, H.pony, true); const tg = GRP(0, 0.17, -0.2, H.pony); tg.add(t); t.position.set(0, -0.25, -0.05); tg.rotation.x = 0.45; H.ponyTail = tg;
    mk(new THREE.TorusGeometry(0.06, 0.02, 6, 12), M('#ff7aa6'), 0, 0.17, -0.2, H.pony).rotation.x = 1.2; }
  H.buns = GRP(0, 0, 0, head); cap(H.buns); bangs(H.buns); [-1, 1].forEach(sx => { SP(0.095, m.hair, sx * 0.13, 0.2, -0.04, H.buns, true); SP(0.03, M('#ff7aa6'), sx * 0.13, 0.12, -0.04, H.buns); });
  H.braid = GRP(0, 0, 0, head); cap(H.braid); bangs(H.braid); SP(0.16, m.hair, 0, -0.1, -0.08, H.braid, false, 1, 1.1, 0.7);
  for (let i = 0; i < 7; i++) SP(0.06 - i * 0.004, m.hair, 0.1 + i * 0.012, -0.2 - i * 0.1, 0.0 - 0.08, H.braid, true, 1, 1.15, 1);
  mk(new THREE.TorusGeometry(0.045, 0.014, 6, 10), M('#ff7aa6'), 0.18, -0.9, -0.08, H.braid);
  H.bob = GRP(0, 0, 0, head); cap(H.bob); bangs(H.bob); SP(0.2, m.hair, 0, -0.06, -0.07, H.bob, true, 1.02, 0.9, 0.85); [-1, 1].forEach(sx => SP(0.075, m.hair, sx * 0.165, -0.08, 0.03, H.bob, false, 0.7, 1.5, 1));
  H.short = GRP(0, 0, 0, head); cap(H.short, 0.0); SP(0.1, m.hair, 0.0, 0.1, 0.12, H.short, false, 1.5, 0.5, 0.7); SP(0.075, m.hair, 0, 0.17, 0.03, H.short, false, 1.0, 0.55, 1.1);
  Object.values(H).forEach(g => { if (g.isGroup) g.visible = false; });
  // accessories on head / body
  const bow = GRP(0.1, 0.2, 0.05, head); [-1, 1].forEach(sx => SP(0.05, M('#ff7aa6'), sx * 0.045, 0, 0, bow, false, 1.1, 0.8, 0.5)); SP(0.025, M('#ff5c8a'), 0, 0, 0, bow); bow.visible = false;
  const flower = GRP(-0.12, 0.17, 0.08, head); [0, 1, 2, 3, 4].forEach(i => SP(0.03, M('#fff'), Math.cos(i * 1.256) * 0.035, Math.sin(i * 1.256) * 0.035, 0, flower)); SP(0.022, M('#ffb13d'), 0, 0, 0.01, flower); flower.visible = false;
  const hood = mk(new THREE.TorusGeometry(0.17, 0.07, 8, 20, Math.PI * 1.5), m.top, 0, 0.64, -0.06, torso, true); hood.rotation.x = Math.PI / 2 - 0.5; hood.rotation.z = 0; hood.visible = false;
  const dup = GRP(0, 0.5, 0, torso); { const sc = mk(new THREE.TorusGeometry(0.13, 0.035, 6, 18, Math.PI * 1.7), m.extra, 0, 0, 0, dup); sc.rotation.x = Math.PI / 2; const tail = B(0.09, 0.6, 0.02, m.extra, -0.1, -0.25, 0.1, dup); } dup.visible = false;
  // arms
  const mkArm = (sx) => {
    const sh = GRP(sx * (female ? 0.165 : 0.2), SH, 0, torso);
    CAP(0.05, 0.2, m.uarm, 0, -0.15, 0, sh, cs);
    const el = GRP(0, -0.3, 0, sh);
    CAP(0.043, 0.17, m.farm, 0, -0.12, 0, el, cs);
    SP(0.048, m.skin, 0, -0.27, 0, el, cs);
    const hand = GRP(0, -0.28, 0.02, el);
    return { sh, el, hand };
  };
  const AL = mkArm(1), AR = mkArm(-1);
  if (!female) { /* wider shoulders handled by arm offset */ }

  root.scale.setScalar(scale);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });

  const P = {
    root, body, m, H, hand: AR.hand, handL: AL.hand, head, hips, phase: Math.random() * 6, lastY: 0,
    sit: 0, lean: 0, arm: 0, armMode: 'none', speed: 0, look: 0, scale,
  };
  P.applyOutfit = (i) => {
    const o = OUTFITS[i % OUTFITS.length]; P.outfit = i % OUTFITS.length;
    m.top.color.set(o.top);
    m.shoe.color.set(o.shoes);
    skirtG.visible = !!o.skirt;
    if (o.skirt) { m.skirt.color.set(o.skirt.c); skirt.scale.set(o.skirt.flare * 0.85, o.skirt.len / 0.5, o.skirt.flare * 0.85); skirt.position.y = -o.skirt.len / 2; }
    m.thigh.color.set(o.legs?.up ?? skin); m.shin.color.set(o.legs?.lo ?? skin);
    m.uarm.color.set(o.sleeve === 'none' ? skin : o.top); m.farm.color.set(o.sleeve === 'long' ? o.top : skin);
    bow.visible = o.extra === 'bow'; flower.visible = o.extra === 'flower'; hood.visible = o.extra === 'hood'; dup.visible = o.extra === 'dupatta';
    m.extra.color.set('#ffd3df');
  };
  P.setHair = (style, color) => {
    if (color) m.hair.color.set(color);
    const key = female ? ['long', 'pony', 'buns', 'braid', 'bob'][style % 5] : 'short';
    for (const k in H) if (H[k].isGroup) H[k].visible = (k === key); P.hairStyle = style % 5;
  };
  P.setMale = (outfit) => {
    m.top.color.set(outfit.top); m.shoe.color.set(outfit.shoes); m.thigh.color.set(outfit.pants); m.shin.color.set(outfit.pants); m.uarm.color.set(outfit.top); m.farm.color.set(skin);
  };
  P.applyOutfit(outfit ?? 0); P.setHair(hairStyle);

  // animate: speed in m/s, state in P.sit (0..1), P.armMode
  P.update = (dt, t) => {
    const sp = P.speed, k = clamp(sp / 2.2, 0, 1.4) * (1 - P.sit);
    P.phase += dt * (3.2 + sp * 1.7) * (sp > 0.05 ? 1 : 0);
    const s = Math.sin(P.phase), c = Math.cos(P.phase);
    const walkSwing = 0.75 * Math.min(1, k + (sp > 0.05 ? 0.15 : 0));
    const sitK = P.sit;
    const targets = {
      lh: -s * walkSwing, rh: s * walkSwing, lk: Math.max(0, c) * 0.9 * k, rk: Math.max(0, -c) * 0.9 * k,
      la: s * 0.7 * k, ra: -s * 0.7 * k,
    };
    // sitting overrides
    L.hip.rotation.x = targets.lh * (1 - sitK) - 1.52 * sitK; R.hip.rotation.x = targets.rh * (1 - sitK) - 1.52 * sitK;
    L.knee.rotation.x = targets.lk * (1 - sitK) + 1.5 * sitK; R.knee.rotation.x = targets.rk * (1 - sitK) + 1.5 * sitK;
    L.hip.rotation.z = 0.04 * sitK; R.hip.rotation.z = -0.04 * sitK;
    // arms
    let aL = targets.la * (1 - sitK) - 0.5 * sitK, aR = targets.ra * (1 - sitK) - 0.5 * sitK, eL = -0.1 - 0.9 * sitK, eR = -0.1 - 0.9 * sitK;
    const am = P.armMode, a = P.arm;
    if (am === 'drink') { aR = aR * (1 - a) + (-2.35) * a; eR = eR * (1 - a) + (-1.9) * a; }
    else if (am === 'cook') { aR = aR * (1 - a) + (-1.0 + Math.sin(t * 6) * 0.15) * a; aL = aL * (1 - a) + (-0.9) * a; eR = eR * (1 - a) - 0.6 * a; eL = eL * (1 - a) - 0.6 * a; }
    else if (am === 'pet') { aR = aR * (1 - a) + (-0.9 + Math.sin(t * 9) * 0.2) * a; eR = eR * (1 - a) - 0.3 * a; }
    else if (am === 'wave') { aR = aR * (1 - a) + (-2.7) * a; eR = eR * (1 - a) + (-0.5 + Math.sin(t * 9) * 0.5) * a; }
    else if (am === 'type') { aR = aR * (1 - a) + (-1.0) * a; aL = aL * (1 - a) + (-1.0) * a; eR = eR * (1 - a) + (-1.0 + Math.sin(t * 12) * 0.1) * a; eL = eL * (1 - a) + (-1.0 + Math.sin(t * 12 + 2) * 0.1) * a; }
    else if (am === 'hug') { aR = aR * (1 - a) + (-1.3) * a; aL = aL * (1 - a) + (-1.3) * a; }
    AL.sh.rotation.x = aL; AR.sh.rotation.x = aR; AL.el.rotation.x = eL; AR.el.rotation.x = eR;
    AL.sh.rotation.z = -0.06; AR.sh.rotation.z = 0.06;
    torso.rotation.x = P.lean + Math.sin(t * 1.6 + P.phase0) * 0.012;
    hips.position.y = 0.82 + (sp > 0.05 ? Math.abs(s) * 0.025 * k : 0);
    head.rotation.y = P.look; head.rotation.x = -P.lookUp * 0 || 0;
    body.position.y = 0; // sitting offset applied through root.y by caller
    if (H.ponyTail) H.ponyTail.rotation.x = 0.45 + Math.sin(P.phase * 1.0) * 0.08 * k + Math.sin(t * 2) * 0.03;
  };
  P.phase0 = Math.random() * 10;
  return P;
}
