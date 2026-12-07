import { THREE, G, M, B, CY, SP, GRP, glass, colBox, colCirc, addInteract, addLamp, TX, rng } from './util.js';
import { makePerson } from './people.js';
import { PLACES, KEEPERS, mergeStatic } from './places.js';
import { bounds } from './city.js';
import { burstHearts } from './animals.js';
import { sfx } from './sfx.js';

// ---- pretty places far from home: sunset beach, rainbow waterfall + hill café, blossom garden, lighthouse ----
const R = rng(2468);
const PO = (f) => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -f });
const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
function flat(w, d, color, x, y, z, f, root, extra) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lam(color, { ...PO(f), ...(extra || {}) })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; root.add(m); return m; }
function signMesh(text, bg, fg, w = 5, h = 1.1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.fillStyle = fg; g.font = 'bold ' + Math.round(c.height * 0.5) + 'px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.userData.keep = true; return m;
}
function keeper(id, name, x, z, rotY, line, o = {}) {
  const kp = makePerson({ female: true, scale: 0.93, skin: o.skin || '#e0b08a', hair: o.hair || '#2a1a14', outfit: o.outfit ?? 5, hairStyle: o.hs ?? 1 }); kp.applyOutfit(o.outfit ?? 5);
  kp.root.position.set(x, 0.0, z); kp.root.rotation.y = rotY; kp.root.visible = false; G.scene.add(kp.root); KEEPERS.push({ p: kp, x, z, id, name, line, wave: 0 }); return kp;
}
const place = (id, name, emoji, x, z, extra) => PLACES.push({ id, name, emoji, x, z, cat: 'nature', ...(extra || {}) });

function palm(root, x, z, h, lean, rot) {
  const g = GRP(x, 0, z, root); g.rotation.y = rot; const segs = 6, sl = h / segs; let px = 0, py = 0; const tm = M('#a4825f');
  for (let i = 0; i < segs; i++) { const a = lean * (i + 1) / segs; const s = CY(0.17 - i * 0.012, 0.22 - i * 0.012, sl * 1.05, tm, px + Math.sin(a) * sl / 2, py + Math.cos(a) * sl / 2, 0, g, true, 7); s.rotation.z = -a; px += Math.sin(a) * sl; py += Math.cos(a) * sl; }
  const cr = GRP(px, py, 0, g); const fm = [M('#4faf6a'), M('#6ccb83'), M('#3f9d5d')];
  for (let i = 0; i < 9; i++) { const f = GRP(0, 0, 0, cr); f.rotation.order = 'YXZ'; f.rotation.y = i * Math.PI * 2 / 9; f.rotation.x = 0.55 + (i % 3) * 0.14; B(0.75, 0.05, 3.5, fm[i % 3], 0, 0, 1.75, f, true); B(0.4, 0.04, 1.4, fm[(i + 1) % 3], 0, -0.01, 3.9, f, true); }
  SP(0.16, M('#7a5230'), 0.22, -0.2, 0.12, cr, true); SP(0.16, M('#7a5230'), -0.2, -0.22, 0.1, cr, true); SP(0.15, M('#8a6038'), 0, -0.25, -0.22, cr, true);
  colCirc(x, z, 0.35);
}
function umbrella(root, x, z, col) {
  const g = GRP(x, 0, z, root); CY(0.03, 0.03, 2.4, M('#f3ece2'), 0, 1.2, 0, g, true, 6); const c = CY(0.04, 1.55, 0.6, M(col), 0, 2.35, 0, g, true, 10); c.userData.keep = false;
  B(1.3, 0.1, 0.55, M('#ffffff'), 1.5, 0.28, 0.6, g, true); B(1.3, 0.1, 0.55, M(col), 1.5, 0.52, 1.0, g, true).rotation.x = -0.5; B(0.7, 0.04, 1.5, M(col), -1.4, 0.04, 0.2, g);
}

export function buildNature() {
  const root = GRP(0, 0, 0, G.scene);
  const anim = [];
  // =============================== SUNSET BEACH (south) ===============================
  const bx = 26, shackZ = 628;
  { const g = GRP(0, 0, 0, root), X0 = -330, W = 780, XC = X0 + W / 2;
    flat(W, 60, '#f6e3b4', XC, 0.025, 640, 2, g); flat(W, 8, '#e6cf9c', XC, 0.03, 649, 3, g);
    const sea = flat(W + 800, 500, '#69cfe6', XC, 0.06, 900, 5, g, { transparent: false }); sea.userData.keep = true;
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d'); sg.fillStyle = '#69cfe6'; sg.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) { sg.fillStyle = 'rgba(255,255,255,' + (0.05 + R() * 0.12) + ')'; sg.beginPath(); sg.ellipse(R() * 128, R() * 128, 4 + R() * 9, 1 + R() * 1.6, 0, 0, 7); sg.fill(); }
    const st = new THREE.CanvasTexture(sc); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(160, 90); st.colorSpace = THREE.SRGBColorSpace; sea.material = new THREE.MeshLambertMaterial({ map: st, color: '#ffffff', ...PO(5) });
    const fc = document.createElement('canvas'); fc.width = 256; fc.height = 32; const fg = fc.getContext('2d'); for (let i = 0; i < 40; i++) { fg.fillStyle = 'rgba(255,255,255,' + (0.35 + R() * 0.5) + ')'; fg.beginPath(); fg.ellipse(R() * 256, 8 + R() * 16, 10 + R() * 22, 2 + R() * 3, 0, 0, 7); fg.fill(); }
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = THREE.RepeatWrapping; ft.repeat.set(60, 1);
    const foam = flat(W, 4, '#ffffff', XC, 0.07, 650, 7, g, { map: ft, transparent: true, opacity: 0.9, depthWrite: false }); foam.userData.keep = true;
    anim.push((dt, t) => { st.offset.x += dt * 0.004; st.offset.y -= dt * 0.012; foam.position.z = 650.3 + Math.sin(t * 0.7) * 1.4; foam.material.opacity = 0.55 + Math.sin(t * 0.7 + 1) * 0.35; });
    // palms
    for (let i = 0; i < 22; i++) { const x = -300 + i * 36 + R() * 14; if (Math.abs(x - bx) < 12) continue; palm(g, x, 614 + R() * 22, 5 + R() * 2.5, 0.25 + R() * 0.3, R() * 6.28); }
    [[bx - 7, 622], [bx + 7, 622], [bx - 14, 640], [bx + 15, 638]].forEach(([x, z], i) => palm(g, x, z, 6 + i * 0.4, 0.3, i * 1.7));
    // umbrellas + loungers, towels
    const cols = ['#ff8fb8', '#ffd05a', '#7fd6ff', '#c6a2ff', '#ff9a6b'];
    [[-10, 637], [-3, 642], [9, 640], [16, 635], [-18, 633], [24, 643]].forEach(([dx, z], i) => umbrella(g, bx + dx, z, cols[i % 5]));
    [[bx - 5, 645, '#ff8fb8'], [bx + 4, 646, '#ffd05a'], [bx + 12, 644, '#7fd6ff']].forEach(([x, z, c]) => { B(1.0, 0.03, 2.0, M(c), x, 0.05, z, g); B(0.5, 0.06, 0.4, M('#ffffff'), x, 0.08, z - 0.7, g); });
    // beach shack (with a keeper + menu)
    const sh = GRP(0, 0, 0, root); const wood = M('#c9976a'), woodD = M('#a8764a'), thatch = M('#e8c77a');
    B(8, 0.2, 5, woodD, bx, 0.1, shackZ, sh, true); [[-3.6, -2.2], [3.6, -2.2], [-3.6, 2.2], [3.6, 2.2]].forEach(([dx, dz]) => CY(0.14, 0.14, 3.2, wood, bx + dx, 1.7, shackZ + dz, sh, true, 8));
    B(8, 2.4, 0.2, wood, bx, 1.4, shackZ + 2.4, sh, true); B(0.2, 2.4, 5, wood, bx - 3.9, 1.4, shackZ, sh, true); B(0.2, 2.4, 5, wood, bx + 3.9, 1.4, shackZ, sh, true);
    B(8.6, 0.2, 5.8, thatch, bx, 3.35, shackZ, sh, true).rotation.x = 0.0; const rf = B(9, 0.16, 3.4, thatch, bx, 3.9, shackZ - 1.4, sh, true); rf.rotation.x = -0.28; const rf2 = B(9, 0.16, 3.4, thatch, bx, 3.9, shackZ + 1.4, sh, true); rf2.rotation.x = 0.28;
    B(7.2, 0.14, 1.2, wood, bx, 1.1, shackZ - 2.3, sh, true); B(7.4, 0.08, 1.3, M('#fff3e0'), bx, 1.19, shackZ - 2.3, sh);
    [-2.5, 0, 2.5].forEach((dx, i) => { SP(0.22, M(['#ff8fb8', '#ffd05a', '#7fd6ff'][i]), bx + dx, 1.4, shackZ - 2.2, sh, true); CY(0.09, 0.06, 0.36, glass('#ffffff', 0.5), bx + dx + 0.7, 1.4, shackZ - 2.3, sh, false, 8); });
    const sg2 = signMesh('Sunny Beach Shack 🍹', '#fff3d6', '#d6336c', 6.4, 1.1); sg2.position.set(bx, 3.0, shackZ - 2.92); sh.add(sg2); sg2.rotation.y = Math.PI;
    for (let i = 0; i < 10; i++) { const cx = bx - 4 + i * 0.9; SP(0.1, M(cols[i % 5]), cx, 2.75 - Math.sin(i / 9 * Math.PI) * -0.1, shackZ - 3.0, sh); }
    colBox(bx - 4, shackZ - 2.7, bx + 4, shackZ + 2.6); addLamp(bx, 3, shackZ - 1.6, '#ffe2b0', 10, 14, 'shop');
    keeper('beach', 'Maya', bx, shackZ - 1.1, Math.PI, 'Welcome to the beach, Nia! 🌴 Fresh and chilled!', { outfit: 5, hs: 3 });
    addInteract({ x: bx, z: shackZ - 4.0, r: 2.6, label: () => 'Order at the Beach Shack 🍹', act: () => G.shop && G.shop.open('beach') });
    place('beach', 'Sunset Beach', '🏖️', bx, shackZ - 6, { door: [bx, shackZ - 4] });
    // sandcastle + shells + a surprise
    const sc2 = GRP(bx + 13, 0, 654 - 8, g); [[0, 0.5, 1.1], [1.6, 0.4, 0.7], [-1.5, 0.4, 0.7]].forEach(([dx, h, r], i) => { CY(r * 0.8, r, h * 2, M('#e7c98a'), dx, h, 0, sc2, true, 10); CY(r * 0.6, r * 0.8, 0.5, M('#e7c98a'), dx, h * 2 + 0.2, 0, sc2, true, 10); });
    CY(0.02, 0.02, 0.9, M('#ffffff'), 0, 2.0, 0, sc2); B(0.5, 0.3, 0.02, M('#ff5c8f'), 0.25, 2.2, 0, sc2);
    addInteract({ x: bx + 13, z: 646.5, r: 2.4, label: () => 'Build a sandcastle 🏰', act: () => { G.playerAct('pet', 2.4); sfx('pop'); G.toast('🏰 You built a tiny sandcastle! (and Nia was queen of it) 👑', 3200); burstHearts(G.player.x, 1.4, G.player.z, 4); } });
    addInteract({ x: bx - 12, z: 646, r: 2.4, label: () => 'Collect seashells 🐚', act: () => { sfx('ting'); G.toast(['🐚 A shiny pink shell!', '🐚 A tiny spiral shell — so pretty!', '⭐ A starfish!! 🌟', '🐚 A pearly shell — goes in your pocket'][(Math.random() * 4) | 0], 2600); } });
    // pastel lighthouse
    const lh = GRP(bx + 190, 0, 640, root); for (let i = 0; i < 7; i++) CY(1.6 - i * 0.12, 1.72 - i * 0.12, 3.0, M(i % 2 ? '#ffffff' : '#ff9ec5'), 0, 1.5 + i * 3.0, 0, lh, true, 16);
    CY(2.1, 1.1, 0.4, M('#ffe3ef'), 0, 21.3, 0, lh, true, 16); const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.5, 14), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); lamp.position.y = 22.3; lh.add(lamp); CY(1.2, 0.1, 0.9, M('#ff6f9f'), 0, 23.5, 0, lh, true, 16);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(60, 5), new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); bm.position.set(30, 22.3, 0); const bg = new THREE.Group(); bg.position.y = 0; lh.add(bg); bg.add(bm); bm.position.set(30, 22.3, 0);
    anim.push((dt) => { bg.rotation.y += dt * 0.6; }); colCirc(bx + 190, 640, 1.9);
    place('lighthouse', 'Pink Lighthouse', '🗼', bx + 190, 628, { door: [bx + 190, 628] });
    mergeStatic(g);
  }

  // =============================== WATERFALL + HILL CAFÉ (west) ===============================
  { const g = GRP(0, 0, 0, root), WX = -352, WZ = 290;
    // path from town
    flat(130, 4.4, '#e7dccd', -296, 0.025, WZ, 2, g); for (let x = -250; x > -330; x -= 14) { B(0.5, 2.2, 0.5, M('#6a5a4a'), x, 1.1, WZ - 3.2, g, true); SP(0.3, M('#ffe9b0', { emissive: '#ffd36b' }), x, 2.35, WZ - 3.2, g); }
    // mountains behind
    const mc = ['#b5a6dc', '#a4c8e6', '#9fd3b4', '#c9b8ee']; [[-405, 255, 38, 62], [-420, 315, 45, 80], [-385, 205, 34, 50], [-440, 360, 40, 58], [-380, 350, 30, 44]].forEach(([x, z, r, h], i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshLambertMaterial({ color: mc[i % 4], flatShading: true })); m.position.set(x, h / 2 - 1, z); m.scale.z = 1.3; m.castShadow = false; g.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, h * 0.28, 9), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true })); cap.position.set(x, h - h * 0.14 - 1, z); cap.scale.z = 1.3; g.add(cap);
    });
    // cliff + waterfall
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(18, 42, 30), new THREE.MeshLambertMaterial({ color: '#a79fc4', flatShading: true })); cliff.position.set(WX - 9.5, 20, WZ); g.add(cliff); [[-3, 16, 9], [4, 24, -8], [-8, 30, 6]].forEach(([dx, y, dz]) => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(4 + (y % 3), 0), new THREE.MeshLambertMaterial({ color: '#b9b0d6', flatShading: true })); r.position.set(WX - 5 + dx * 0.2, y, WZ + dz * 1.6); g.add(r); });
    B(9, 0.8, 4, M('#7ccf95'), WX - 0.5, 38.4, WZ, g); [-3, 0, 3].forEach((dx) => { SP(2.4, M('#7ccf95'), WX - 3, 40 + Math.abs(dx) * 0.2, WZ + dx * 3.5, g, true); });
    const wc = document.createElement('canvas'); wc.width = 64; wc.height = 256; const wg = wc.getContext('2d'); for (let i = 0; i < 30; i++) { const x = R() * 64, w = 2 + R() * 6; const gr = wg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.3, 'rgba(255,255,255,' + (0.35 + R() * 0.5) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0.0)'); wg.fillStyle = gr; wg.fillRect(x, 0, w, 256); }
    const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 3);
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(8, 39), new THREE.MeshBasicMaterial({ color: '#b6ecff', transparent: true, opacity: 0.8 })); wf.userData.keep = true; wf.position.set(WX + 0.1, 19.2, WZ); wf.rotation.y = Math.PI / 2; g.add(wf);
    const wf2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 39), new THREE.MeshBasicMaterial({ map: wt, transparent: true, opacity: 0.95, depthWrite: false })); wf2.userData.keep = true; wf2.position.set(WX + 0.2, 19.2, WZ); wf2.rotation.y = Math.PI / 2; g.add(wf2);
    anim.push((dt) => { wt.offset.y += dt * 0.9; });
    // rainbow
    const rb = new THREE.Group(); ['#ff7a8a', '#ffb46b', '#ffe27a', '#8fe3a0', '#7fc8ff', '#b79cff'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(15 - i * 0.55, 0.28, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false })); rb.add(m); }); rb.position.set(WX + 7, 0, WZ); rb.rotation.y = Math.PI / 2; g.add(rb);
    // pool + rocks + lilies + mist
    const pool = new THREE.Mesh(new THREE.CircleGeometry(13, 36), new THREE.MeshLambertMaterial({ color: '#79d4ea', ...PO(3) })); pool.rotation.x = -Math.PI / 2; pool.position.set(WX + 13, 0.05, WZ); g.add(pool);
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + R() * 0.2; if (a > 2.6 && a < 3.7) continue; const rr = 13.2 + R() * 1.0; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + R() * 0.8, 0), new THREE.MeshLambertMaterial({ color: i % 2 ? '#b9b0d6' : '#cbc2e4', flatShading: true })); r.position.set(WX + 13 + Math.cos(a) * rr, 0.5, WZ + Math.sin(a) * rr); r.scale.y = 0.7; r.castShadow = true; g.add(r); colCirc(r.position.x, r.position.z, 0.9); }
    for (let i = 0; i < 9; i++) { const a = R() * 6.28, rr = 3 + R() * 8; const lp = CY(0.55, 0.55, 0.03, M('#5fc57a'), WX + 13 + Math.cos(a) * rr, 0.08, WZ + Math.sin(a) * rr, g); if (i % 3 == 0) SP(0.17, M('#ff9ec5'), lp.position.x, 0.18, lp.position.z, g); }
    const gtex = TX.glow(); const mist = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gtex, color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); s.scale.set(7, 5, 1); s.position.set(WX + 3 + R() * 6, 2 + R() * 3, WZ - 6 + R() * 12); g.add(s); mist.push([s, R() * 6]); }
    anim.push((dt, t) => mist.forEach(([s, ph]) => { s.position.y = 2.6 + Math.sin(t * 0.6 + ph) * 1.2; s.material.opacity = 0.28 + Math.sin(t * 0.5 + ph) * 0.1; }));
    // wooden bridge over the stream + picnic spot
    B(7, 0.2, 2.2, M('#b88a5a'), WX + 24, 0.5, WZ + 15, g, true).rotation.y = 0.0; [[-3.3, -1], [-3.3, 1], [3.3, -1], [3.3, 1]].forEach(([dx, dz]) => B(0.12, 1.0, 0.12, M('#8a6038'), WX + 24 + dx, 1.0, WZ + 15 + dz, g)); B(7, 0.08, 0.1, M('#8a6038'), WX + 24, 1.45, WZ + 14, g); B(7, 0.08, 0.1, M('#8a6038'), WX + 24, 1.45, WZ + 16, g);
    const pc = GRP(WX + 30, 0, WZ - 14, g); B(3.2, 0.05, 3.2, M('#ff9ec5'), 0, 0.06, 0, pc); B(3.2, 0.05, 1.0, M('#ffffff'), 0, 0.07, 0, pc); B(0.9, 0.5, 0.7, M('#c9976a'), 0.3, 0.3, 0.3, pc, true); SP(0.18, M('#ff5c5c'), -0.8, 0.22, -0.7, pc, true); SP(0.18, M('#ffd05a'), -0.5, 0.22, -0.9, pc, true);
    place('waterfall', 'Rainbow Waterfall', '💦', WX + 24, WZ - 3, { door: [WX + 24, WZ - 3] });
    addInteract({ x: WX + 31, z: WZ - 11, r: 2.8, label: () => 'Have a picnic 🧺', act: () => { G.playerAct('drink', 3); sfx('gulp'); G.toast('🧺 Sandwiches, mango juice and a view like this… perfect 🌈', 3600); burstHearts(G.player.x, 1.7, G.player.z, 6); } });
    addInteract({ x: WX + 21, z: WZ + 2, r: 3.2, label: () => 'Make a wish at the waterfall ✨', act: () => { sfx('chime'); G.toast('✨ You made a wish… it floats away with the mist 🌈', 3200); burstHearts(G.player.x, 1.8, G.player.z, 6); } });
    // hill café
    const cx = -300, cz = WZ + 34; const cab = GRP(0, 0, 0, root); const w2 = M('#fff0f4'), rf3 = M('#c9a2e8'), wd = M('#c9976a');
    B(10, 0.3, 7, M('#d9c5a8'), cx, 0.15, cz, cab, true); B(10, 3.2, 0.22, w2, cx, 1.9, cz + 3.4, cab, true); B(0.22, 3.2, 7, w2, cx - 4.9, 1.9, cz, cab, true); B(0.22, 3.2, 7, w2, cx + 4.9, 1.9, cz, cab, true);
    const roofL = B(11, 0.2, 4.6, rf3, cx, 4.0, cz - 1.7, cab, true); roofL.rotation.x = -0.18; const roofR = B(11, 0.2, 4.6, rf3, cx, 4.0, cz + 1.7, cab, true); roofR.rotation.x = 0.18;
    B(10.4, 0.1, 3.4, M('#a07850'), cx, 0.35, cz - 5.1, cab, true); B(7.4, 0.14, 1.2, wd, cx, 1.1, cz - 2.2, cab, true); [-3, 3].forEach((dx) => CY(0.1, 0.1, 3.1, wd, cx + dx, 1.9, cz - 2.8, cab, true, 8));
    const cs = signMesh('Cloud Hill Café ☕', '#fff0f6', '#7b4aa8', 5.4, 1.0); cs.position.set(cx, 3.6, cz - 2.95); cs.rotation.y = Math.PI; cab.add(cs);
    [[-3.5, -6], [0, -6.4], [3.5, -6]].forEach(([dx, dz], i) => { const t = GRP(cx + dx, 0, cz + dz, cab); CY(0.06, 0.06, 0.8, M('#f5ece2'), 0, 0.75, 0, t, true, 8); CY(0.7, 0.7, 0.05, M('#fff'), 0, 1.15, 0, t, true, 14); CY(0.03, 0.03, 2.2, M('#d9c5a8'), 0.0, 1.7, 0, t, true, 6); CY(0.05, 1.2, 0.4, M(['#ff9ec5', '#7fd6ff', '#ffd05a'][i]), 0, 2.7, 0, t, true, 10); [-1, 1].forEach((s) => B(0.4, 0.45, 0.4, wd, s * 1.1, 0.25, 0, t, true)); });
    colBox(cx - 5, cz - 1.8, cx + 5, cz + 3.5); addLamp(cx, 3.2, cz - 1, '#ffe4c2', 12, 14, 'shop');
    keeper('hillcafe', 'Tara', cx, cz - 0.5, Math.PI, 'Hello Nia! 🌸 The view is lovely today!', { outfit: 6, hs: 4, skin: '#f0c6a0', hair: '#3a2218' });
    addInteract({ x: cx, z: cz - 3.6, r: 2.6, label: () => 'Order at Cloud Hill Café ☕', act: () => G.shop && G.shop.open('hillcafe') });
    place('hillcafe', 'Cloud Hill Café', '☕', cx, cz - 9.4, { door: [cx, cz - 3.5] });
    mergeStatic(g);
  }

  // =============================== BLOSSOM GARDEN (east) ===============================
  { const g = GRP(0, 0, 0, root), GX = 470, GZ = 215;
    flat(170, 130, '#a9dcae', GX + 20, 0.05, GZ, 3, g); flat(120, 4.4, '#e7dccd', 395, 0.07, 194, 4, g);
    const bm = [M('#ffb7d0'), M('#ffc8dc'), M('#ffa3c4'), M('#ffd6e6')], tr = M('#7a5a4a'); const petalsAt = [];
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, rr = 12 + R() * 66; const x = GX + 20 + Math.cos(a) * rr * 1.2, z = GZ + Math.sin(a) * rr * 0.9; if (Math.hypot(x - (GX + 6), z - GZ) < 14) continue; const s = 0.9 + R() * 0.6; CY(0.22 * s, 0.34 * s, 3.0 * s, tr, x, 1.5 * s, z, g, true, 7); [[0, 4.1, 0, 2.5], [1.4, 3.6, 0.4, 1.7], [-1.3, 3.7, -0.5, 1.8], [0.2, 3.5, 1.4, 1.6]].forEach(([dx, y, dz, r], k) => SP(r * s, bm[(i + k) % 4], x + dx * s, y * s, z + dz * s, g, true)); colCirc(x, z, 0.4 * s); petalsAt.push([x, z]); }
    // pond + red bridge + lanterns
    const pond = new THREE.Mesh(new THREE.CircleGeometry(12, 36), new THREE.MeshLambertMaterial({ color: '#8fd9ee', ...PO(3) })); pond.rotation.x = -Math.PI / 2; pond.position.set(GX + 6, 0.05, GZ); g.add(pond); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + R() * 0.5, 0), new THREE.MeshLambertMaterial({ color: '#c9c2dd', flatShading: true })); r.position.set(GX + 6 + Math.cos(a) * 12.2, 0.35, GZ + Math.sin(a) * 12.2); r.scale.y = 0.7; g.add(r); }
    const br = GRP(GX + 6, 0, GZ, g); for (let i = 0; i <= 10; i++) { const u = i / 10, x = -9 + u * 18, y = 0.5 + Math.sin(u * Math.PI) * 1.5; B(1.9, 0.2, 2.4, M('#e8505b'), x, y, 0, br, true); } [-1.1, 1.1].forEach((s) => { for (let i = 0; i <= 10; i += 2) { const u = i / 10, x = -9 + u * 18, y = 0.5 + Math.sin(u * Math.PI) * 1.5; B(0.12, 0.9, 0.12, M('#c43a46'), x, y + 0.55, s, br); } });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = GX + 6 + Math.cos(a) * 15.5, z = GZ + Math.sin(a) * 15.5; CY(0.07, 0.09, 1.7, M('#6a5a4a'), x, 0.85, z, g, true, 6); const l = SP(0.3, M('#ffd9a0', { emissive: '#ffb86b' }), x, 1.9, z, g); }
    // gazebo + swings + benches
    const gz = GRP(GX - 22, 0, GZ - 4, g); CY(5, 5, 0.3, M('#f5ece2'), 0, 0.15, 0, gz, true, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; CY(0.14, 0.14, 3.6, M('#fff'), Math.cos(a) * 4.5, 1.9, Math.sin(a) * 4.5, gz, true, 8); } CY(0.2, 5.6, 1.6, M('#ffc2d8'), 0, 4.4, 0, gz, true, 12); SP(0.35, M('#ffd05a'), 0, 5.4, 0, gz);
    [[GX + 28, GZ + 22], [GX + 38, GZ + 18], [GX - 6, GZ + 28], [GX + 18, GZ - 26]].forEach(([x, z], i) => { B(2.4, 0.12, 0.7, M('#c9976a'), x, 0.5, z, g, true); B(2.4, 0.5, 0.1, M('#c9976a'), x, 0.8, z - 0.35, g); [-1, 1].forEach((s) => B(0.1, 0.5, 0.6, M('#6a5a4a'), x + s * 1.0, 0.25, z, g)); colBox(x - 1.2, z - 0.4, x + 1.2, z + 0.4); });
    const pn = G.mobile ? 240 : 520; const pg = new THREE.BufferGeometry(); const pa = new Float32Array(pn * 3), ps = []; for (let i = 0; i < pn; i++) { pa[i * 3] = GX + 20 + (R() - 0.5) * 150; pa[i * 3 + 1] = R() * 12; pa[i * 3 + 2] = GZ + (R() - 0.5) * 110; ps.push([R() * 6, 0.4 + R() * 0.5]); } pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffc2d8', size: 0.28, transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; g.add(pts);
    anim.push((dt, t) => { const a = pg.attributes.position.array; for (let i = 0; i < pn; i++) { a[i * 3 + 1] -= dt * ps[i][1]; a[i * 3] += Math.sin(t * 0.7 + ps[i][0]) * dt * 0.5; if (a[i * 3 + 1] < 0.05) a[i * 3 + 1] = 11 + R(); } pg.attributes.position.needsUpdate = true; });
    place('blossom', 'Blossom Garden', '🌸', GX - 8, GZ - 20, { door: [GX - 8, GZ - 20] });
    addInteract({ x: GX - 22, z: GZ - 4, r: 3.4, label: () => 'Sit and watch the petals 🌸', act: () => { G.playerAct('pet', 2.6); sfx('chime'); G.toast('🌸 Soft petals fall around you… what a perfect moment 💗', 3600); burstHearts(G.player.x, 1.8, G.player.z, 7); } });
    addInteract({ x: GX + 6, z: GZ + 15, r: 3.0, label: () => 'Feed the koi 🐟', act: () => { sfx('pop'); G.toast('🐟 The koi swirl up to say hello!', 2600); } });
    mergeStatic(g);
  }
  G.upd.push((dt, t) => { if (G.started) anim.forEach((f) => f(dt, t)); });
}
