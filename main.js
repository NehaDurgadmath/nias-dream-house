import { THREE, G, M, MT, B, RB, CY, SP, GRP, mk, clamp, lerp, damp, angDiff, resolve, rng } from './util.js';
import { buildSky, SKY_NAMES } from './sky.js';
import { buildWorld, LAY } from './world.js';
import { buildHouse } from './house.js';
import { buildGym } from './gym.js';
import { buildGarage } from './garage.js';
import { buildBake } from './bake.js';
import { buildMandir } from './mandir.js';
import { makePerson, OUTFITS, HAIRS, HAIRS_MALE, HAIR_COLORS, MOUTFITS, M_SHOES, M_SHOE_COLS, HIP } from './people.js';
import { HAIR_COLOR_NAMES } from './hair.js';
import { ACC_LISTS, METALS, GEMS, BAND_COLS, SHOE_COLS, BAG_COLS } from './acc.js';
import { birds, buildDogs, buildKennels, updateDogs, dogs, buildCat, updateCat, cat, buildBirds, updateBirds, buildButterflies, updateButterflies, burstHearts } from './animals.js';
import { buildBoyfriend, updateBoyfriend, bf, N as NAV, E as NAVE } from './npc.js';
import { initAudio, audioUpdate, setSound, audioOn, sfx } from './sfx.js';
import { TV_CH } from './screens.js';
import { buildCouple, updateCouple } from './couple.js';
import { initEnv, tickEnv, initFX } from './fx.js';
import { buildCity, cityCollide, CITY, bounds } from './city.js';
import { TR, initTraffic } from './traffic.js';
import { initUI } from './ui.js';
import { initEconomy } from './economy.js';
import { initCrowd } from './crowd.js';
import { buildMainStreet, PLACES } from './places.js';
import { initShops } from './shops.js';
import { initPhone } from './phone.js';
import { initGPS } from './gps.js';
import { initLife } from './life.js';
import { initVitals } from './vitals.js';
import { buildTennis } from './tennis.js';
import { initGames } from './games.js';
import { buildSocial, initBesties } from './social.js';
import { buildNature } from './nature.js';
import { initPatrons } from './patrons.js';

const $ = (id) => document.getElementById(id);
G.mobile = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !G.mobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, G.mobile ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.06, 1800);
G.scene = scene; G.renderer = renderer; G.camera = camera;
let FX = null;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (FX && FX.resize) FX.resize(w, h); }
addEventListener('resize', resize); resize();

// ---------- save ----------
const SAVE_KEY = 'neha_dream_house_v1';
let save = { outfit: 0, hair: 1, hairColor: 0, monsters: 0, sky: 'day', flowers: 0, acc: null, bf: null };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) save = { ...save, ...s }; } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
save.bf = Object.assign({ set: false, outfit: 0, hair: 0, hairColor: 4, shoe: 'auto', shoeCol: '' }, save.bf || {});
G.save = save; G.persist = persist;
initUI(); initEconomy();

// ---------- build the world ----------
buildSky(); buildWorld(); G.real = true; buildHouse(); G.real = false; buildMandir(); buildGym(); buildGarage(); buildBake();
buildTennis(); buildDogs(); buildKennels(); buildCat(); buildBirds(); buildButterflies(); buildBoyfriend();
// ---------- Nia's town: city + main street + nature spots + neighbours ----------
bf.p.setHair(save.bf.hair, HAIR_COLORS[save.bf.hairColor]); G.bfDress && G.bfDress({ top: '#7aa8e6', pants: '#3b4766', shoes: '#f4f4f4' });
buildCity(); CITY.root.visible = true; buildMainStreet(); buildNature(); buildSocial();
if (G.hills) G.hills.children.forEach((h) => { if (h.position.z > -60) h.visible = false; });
G.roofsToUniform();

// ---------- player ----------
const P = G.player = { x: 26, z: 62.5, y: 0, h: Math.PI, lvl: 0, speed: 0 };
const girl = makePerson({ female: true, scale: 0.93, outfit: save.outfit, hairStyle: save.hair });
girl.setHair(save.hair, HAIR_COLORS[save.hairColor]); girl.applyOutfit(save.outfit);
scene.add(girl.root); G.girl = girl;
G.sitting = null; G.busy = null;

const cam = G.cam = { yaw: Math.PI, pitch: 0.3, pitch1: 0.0, dist: 4.4, topH: 15, pos: new THREE.Vector3(26, 3, 68), look: new THREE.Vector3() };
G.view = 'third';
const keys = {}; let joy = { x: 0, y: 0, on: false }; G.keys = keys; G.joy = joy;
const dyn = [{ x: 0, z: 0, r: 0.35 }, { x: 0, z: 0, r: 0.3 }, { x: 0, z: 0, r: 0.3 }, { x: 0, z: 0, r: 0.3 }, { x: 0, z: 0, r: 0.2 }];

// ---------- toast / speech ----------
let toastT = 0;
G.toast = (txt, ms = 2600) => { const t = $('toast'); t.textContent = txt; t.classList.add('on'); toastT = ms / 1000; };
let bubble = null;
G.say = (actor, txt, ms = 3200) => { const b = $('bubble'); b.textContent = txt; b.classList.add('on'); bubble = { actor, t: ms / 1000 }; };
G.faceTo = (x, z) => { P.h = Math.atan2(x - P.x, z - P.z); };
let actT = 0;
G.playerAct = (mode, dur) => { girl.armMode = mode; actT = dur; };

// ---------- sky buttons ----------
const SKY_LABEL = { day: ['☀️', 'Day'], sunrise: ['🌅', 'Sunrise'], sunset: ['🌇', 'Sunset'], night: ['🌙', 'Night'], rain: ['🌧️', 'Monsoon'] };
SKY_NAMES.forEach(n => {
  const b = document.createElement('button'); b.dataset.sky = n; b.innerHTML = `<span>${SKY_LABEL[n][0]}</span><i>${SKY_LABEL[n][1]}</i>`;
  b.onclick = () => { G.setSky(n); sfx('pop'); save.sky = n; persist(); }; $('sky').appendChild(b);
});
G.onSky = (n) => { document.querySelectorAll('#sky button').forEach(b => b.classList.toggle('on', b.dataset.sky === n)); if (n === 'rain') G.toast('Monsoon time… listen to the rain 🌧️'); };
G.setSky(save.sky || 'day', true);

// ---------- view buttons ----------
function setView(v) {
  if (G.view === v) return; const was = G.view; G.view = v;
  if (v === 'top') { cam.prevYaw = cam.yaw; }
  if (v === 'first') { cam.sc0 = cam.yaw; if (G.cs) cam.pitch1 = 0; }
  if (was === 'top' && cam.prevYaw !== undefined) cam.yaw = cam.prevYaw;
  document.querySelectorAll('#views button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  sfx('pop');
}
document.querySelectorAll('#views button[data-v]').forEach(b => b.onclick = () => setView(b.dataset.v));
G.setView = setView;
$('snd').onclick = () => { setSound(!audioOn()); $('snd').firstChild.textContent = audioOn() ? '🔊' : '🔇'; };
setView('third'); document.querySelector('#views button[data-v="third"]').classList.add('on');

// ---------- seats / climbing ----------
const tmpV = new THREE.Vector3();
G.sit = (id) => {
  const s = G.seats[id]; if (!s || G.busy) return;
  G.sitting = id; P.seatT = 0; sfx('pop');
  if (id === 'gamingChair') { girl.armMode = 'type'; G.gaming = false; }
  if (id === 'studyChair' || id.startsWith('off')) { girl.armMode = 'type'; }
  if (s.swing) sfx('swing');
};
function standUp() {
  const s = G.seats[G.sitting]; if (!s) return;
  if (G.work) G.work.stop(true);
  P.x = s.exit.x; P.z = s.exit.z; P.y = G.groundY(P.x, P.z) + (s.lvl ? LAY.deckY : 0); G.sitting = null; G.gaming = false; girl.armMode = 'none'; actT = 0;
}
G.standUp = standUp;
G.canScene = () => G.started && !seq && !panelOpen && !G.busy && !G.cs && P.lvl === 0;
G.camReset = () => { cam.yaw = P.h; cam.curDist = undefined; };
G.climb = (up) => {
  if (G.busy || G.sitting) return; const L = LAY.ladder;
  G.busy = { type: 'climb', up, t: 0 }; P.h = Math.PI; P.x = L.x; sfx('whoosh');
  if (up) { P.z = L.zBot + 0.2; } else { P.z = L.zTop - 0.2; }
};

// ---------- item in hand ----------
let held = null;
function hold(kind, color) {
  if (held) { held.parent && held.parent.remove(held); held = null; }
  if (!kind) return;
  const g = new THREE.Group();
  if (kind === 'can') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 12), G.canMat); g.add(c); }
  else { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.14, 12), new THREE.MeshPhongMaterial({ color, transparent: true, opacity: 0.9, shininess: 90 })); g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 4), new THREE.MeshLambertMaterial({ color: '#ff5c8a' })); st.position.set(0.02, 0.08, 0); st.rotation.z = -0.2; g.add(st); }
  g.position.set(0, -0.02, 0.02); g.rotation.x = 0.0; girl.hand.add(g); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); held = g;
}
let seq = null; // scripted sequences
function runSeq(steps) { seq = { steps, i: 0, t: 0 }; }
function updateSeq(dt) {
  if (!seq) return; const s = seq.steps[seq.i]; if (!s) { seq = null; return; }
  if (seq.t === 0 && s.start) s.start(); seq.t += dt;
  if (s.each) s.each(seq.t, dt);
  if (seq.t >= (s.d || 0)) { if (s.end) s.end(); seq.i++; seq.t = 0; if (seq.i >= seq.steps.length) seq = null; }
}
G.grabMonster = () => {
  if (seq) return;
  runSeq([
    { d: 0.6, start() { G.fridge.t = 1; sfx('whoosh'); G.faceTo(22.4, 8.4); } },
    { d: 0.5, start() { hold('can'); G.playerAct('drink', 99); girl.arm = 0; } },
    { d: 0.9, start() { sfx('fizz'); } },
    { d: 1.8, start() { G.fridge.t = 0; sfx('sip'); }, each(t) { girl.arm = Math.min(1, t * 2.5); } },
    { d: 0.3, start() { sfx('gulp'); } },
    { d: 0.1, end() { hold(null); girl.armMode = 'none'; save.monsters++; persist(); $('count').textContent = '⚡ ' + save.monsters; G.toast(`Ahh, Monster #${save.monsters}! You’re buzzing ⚡`); } },
  ]);
};
G.cooking = false; G.plate = null;
let steam = [];
G.cook = () => {
  if (seq || G.cooking) return;
  const dishes = ['Veg pasta 🍝', 'Masala dosa 🥞', 'Fluffy pancakes 🥞', 'Veg pizza 🍕', 'Paneer wrap 🌯', 'Fruit bowl 🍓'];
  const dish = dishes[(Math.random() * dishes.length) | 0];
  G.cooking = true;
  runSeq([
    { d: 0.4, start() { G.faceTo(25.7, 8.6); G.playerAct('cook', 99); sfx('sizzle'); G.toast('Cooking ' + dish + '…'); } },
    { d: 4.6, each(t) { girl.arm = Math.min(1, t * 3); if (Math.random() < 0.3) steam.push({ x: 25.5 + Math.random() * 0.5, y: 1.0, z: 8.7, t: 0 }); } },
    { d: 0.2, end() { girl.armMode = 'none'; G.cooking = false; G.plate = dish; showPlate(dish); sfx('ding'); G.toast(`${dish} is ready! Eat at the table 😋`); } },
  ]);
};
let plateG = null;
function showPlate(dish) {
  if (plateG) { scene.remove(plateG); plateG = null; }
  if (!dish) return;
  const g = GRP(23.2, 0.1 + 0.8, 16.0, scene);
  CY(0.2, 0.17, 0.03, M('#ffffff'), 0, 0.015, 0, g, true, 20);
  const food = dish.startsWith('Veg pasta') ? ['#ffcf6b', '#e8553d'] : dish.startsWith('Masala') ? ['#e9b457', '#7cc46a'] : dish.startsWith('Fluffy') ? ['#e8b873', '#ff7aa6'] : dish.startsWith('Veg pizza') ? ['#ffd37a', '#d93b3b'] : dish.startsWith('Paneer') ? ['#e7c68f', '#8fd77e'] : ['#ff5c7a', '#ffe27a'];
  for (let i = 0; i < 6; i++) { SP(0.06, M(food[i % 2]), Math.cos(i * 1.05) * 0.08, 0.06 + (i % 3) * 0.015, Math.sin(i * 1.05) * 0.08, g, true); }
  plateG = g;
}
G.eat = () => {
  if (seq || !G.plate) return;
  runSeq([
    { d: 0.3, start() { G.faceTo(23.2, 16.0); } },
    { d: 3.2, start() { G.playerAct('drink', 99); sfx('sip'); }, each(t) { girl.arm = 0.5 + Math.sin(t * 5) * 0.3; if (Math.abs((t % 1) - 0.5) < 0.02) sfx('click'); } },
    { d: 0.1, end() { girl.armMode = 'none'; showPlate(null); G.toast('Yum!! That was delicious 😋'); G.plate = null; sfx('gulp'); } },
  ]);
};
const JUICES = [['Mango lassi 🥭', '#ffc43d'], ['Orange juice 🍊', '#ff9a3d'], ['Watermelon juice 🍉', '#ff6b8a'], ['Strawberry smoothie 🍓', '#ff8fb3'], ['Pineapple juice 🍍', '#ffe27a']];
let jIdx = 0;
G.makeJuice = () => {
  if (seq) return; const [name, col] = JUICES[jIdx++ % JUICES.length];
  runSeq([
    { d: 0.4, start() { G.faceTo(30.0, 8.5); G.toast('Blending ' + name + '…'); sfx('fizz'); } },
    { d: 1.4, start() { sfx('sizzle'); }, each(t) { G.playerAct('cook', 99); girl.arm = Math.min(1, t * 3); } },
    { d: 0.6, start() { hold('glass', col); girl.armMode = 'drink'; girl.arm = 0; sfx('ding'); } },
    { d: 1.8, start() { sfx('sip'); }, each(t) { girl.arm = Math.min(1, t * 2.5); } },
    { d: 0.1, end() { hold(null); girl.armMode = 'none'; G.toast('So refreshing! ' + name); sfx('gulp'); } },
  ]);
};

// ---------- wardrobe ----------
function buildPanel() {
  const out = $('outfits'), hs = $('hairs'), cs = $('hcols');
  OUTFITS.forEach((o, i) => {
    const b = document.createElement('button'); b.className = 'card'; b.dataset.i = i;
    const c2 = o.skirt ? o.skirt.c : (o.legs?.up || '#f1c4a0');
    b.innerHTML = `<span class="sw"><b style="background:${o.top}"></b><b style="background:${c2}"></b></span><em>${o.name}</em>`;
    b.onclick = () => { girl.applyOutfit(i); save.outfit = i; persist(); sfx('pop'); mark(); }; out.appendChild(b);
  });
  HAIRS.forEach((n, i) => { const b = document.createElement('button'); b.className = 'chip2'; b.dataset.i = i; b.textContent = n; b.onclick = () => { girl.setHair(i); save.hair = i; persist(); sfx('pop'); mark(); }; hs.appendChild(b); });
  HAIR_COLORS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'dot'; b.dataset.i = i; b.style.background = c; b.onclick = () => { girl.setHair(girl.hairStyle, c); save.hairColor = i; persist(); sfx('pop'); mark(); }; cs.appendChild(b); });
  G.addOutfitCard = (o, i) => { const b = document.createElement('button'); b.className = 'card'; b.dataset.i = i; const c2 = o.skirt ? o.skirt.c : (o.legs?.up || '#f1c4a0'); b.innerHTML = `<span class="sw"><b style="background:${o.top}"></b><b style="background:${c2}"></b></span><em>⭐ ${o.name}</em>`; b.onclick = () => { girl.applyOutfit(i); save.outfit = i; persist(); sfx('pop'); mark(); }; out.appendChild(b); };
  // ---- his wardrobe ----
  const mo = $('moutfits'), mhs = $('mhairs'), mcs = $('mhcols'), msb = $('mshoeBox'), BFV = save.bf;
  const dressHim = () => { BFV.set = true; G.bfDress({ top: '#7aa8e6', pants: '#3b4766', shoes: '#f4f4f4' }); persist(); };
  { const b = document.createElement('button'); b.className = 'card'; b.dataset.i = -1; b.innerHTML = '<span class="sw"><b style="background:#ffd1e3"></b><b style="background:#cfe6ff"></b></span><em>Match the activity</em>'; b.onclick = () => { BFV.set = false; G.bfDress({ top: '#7aa8e6', pants: '#3b4766', shoes: '#f4f4f4' }); persist(); sfx('pop'); mark(); }; mo.appendChild(b); }
  MOUTFITS.forEach((o, i) => { const b = document.createElement('button'); b.className = 'card'; b.dataset.i = i; b.innerHTML = `<span class="sw"><b style="background:${o.top}"></b><b style="background:${o.pants}"></b></span><em>${o.name}</em>`; b.onclick = () => { BFV.outfit = i; dressHim(); sfx('pop'); mark(); }; mo.appendChild(b); });
  HAIRS_MALE.forEach((n, i) => { const b = document.createElement('button'); b.className = 'chip2'; b.dataset.i = i; b.textContent = n; b.onclick = () => { bf.p.setHair(i, HAIR_COLORS[BFV.hairColor]); BFV.hair = i; persist(); sfx('pop'); mark(); }; mhs.appendChild(b); });
  HAIR_COLORS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'dot'; b.dataset.i = i; b.title = HAIR_COLOR_NAMES[i]; b.style.background = c; b.onclick = () => { bf.p.setHair(BFV.hair, c); BFV.hairColor = i; persist(); sfx('pop'); mark(); }; mcs.appendChild(b); });
  { const h = document.createElement('h4'); h.textContent = 'Shoes'; msb.appendChild(h); const r = document.createElement('div'); r.className = 'row'; r.id = 'mshoeRow';
    M_SHOES.forEach(([v, n]) => { const b = document.createElement('button'); b.className = 'chip2'; b.dataset.v = v; b.textContent = n; b.onclick = () => { BFV.shoe = v; dressHim(); sfx('pop'); mark(); }; r.appendChild(b); }); msb.appendChild(r);
    const h2 = document.createElement('h4'); h2.textContent = 'Shoe colour'; msb.appendChild(h2); const r2 = document.createElement('div'); r2.className = 'dots'; r2.id = 'mshoeCols';
    const bn = document.createElement('button'); bn.className = 'chip2'; bn.dataset.v = ''; bn.textContent = 'Outfit'; bn.onclick = () => { BFV.shoeCol = ''; dressHim(); sfx('pop'); mark(); }; r2.appendChild(bn);
    M_SHOE_COLS.forEach((c) => { const b = document.createElement('button'); b.className = 'dot'; b.dataset.v = c; b.style.background = c; b.onclick = () => { BFV.shoeCol = c; dressHim(); sfx('pop'); mark(); }; r2.appendChild(b); }); msb.appendChild(r2); }
  // accessories (jewellery / shoes / bands / bag)
  const ab = $('accBox'); const AC = girl.acc;
  const hex = (c) => c;
  const chips = (key, list, title) => { const h = document.createElement('h4'); h.textContent = title; ab.appendChild(h); const r = document.createElement('div'); r.className = 'row'; r.dataset.k = key;
    list.forEach(([v, n]) => { const b = document.createElement('button'); b.className = 'chip2'; b.dataset.v = v; b.textContent = n; b.onclick = () => { AC.set({ [key]: v }); save.acc = AC.get(); persist(); sfx('ting'); mark(); }; r.appendChild(b); }); ab.appendChild(r); return r; };
  const dots = (key, cols, title, allowNone) => { const h = document.createElement('h4'); h.textContent = title; ab.appendChild(h); const r = document.createElement('div'); r.className = 'dots'; r.dataset.k = key;
    if (allowNone) { const b = document.createElement('button'); b.className = 'chip2'; b.dataset.v = -1; b.textContent = 'Outfit'; b.onclick = () => { AC.set({ [key]: -1 }); save.acc = AC.get(); persist(); sfx('pop'); mark(); }; r.appendChild(b); }
    cols.forEach((c, i) => { const b = document.createElement('button'); b.className = 'dot'; b.dataset.v = i; b.title = Array.isArray(c) ? c[0] : ''; b.style.background = hex(Array.isArray(c) ? c[1] : c); b.onclick = () => { AC.set({ [key]: i }); save.acc = AC.get(); persist(); sfx('pop'); mark(); }; r.appendChild(b); }); ab.appendChild(r); return r; };
  const accSecs = { jewel: [], shoes: [], bands: [] };
  const sec = (tab, el) => { accSecs[tab].push(el); return el; };
  const hs0 = () => ab.children.length;
  const group = (tab, fn) => { const a = hs0(); fn(); for (let i = a; i < ab.children.length; i++) ab.children[i].dataset.tab = tab; };
  group('jewel', () => { dots('metal', METALS, 'Metal'); dots('gem', GEMS, 'Stone'); chips('neck', ACC_LISTS.neck, 'Necklace'); chips('ears', ACC_LISTS.ears, 'Earrings'); chips('wrist', ACC_LISTS.wrist, 'Wrist'); chips('ring', ACC_LISTS.ring, 'Rings'); chips('anklet', ACC_LISTS.anklet, 'Anklet'); });
  group('shoes', () => { chips('shoe', ACC_LISTS.shoe, 'Shoes'); dots('shoeCol', SHOE_COLS, 'Shoe colour', true); chips('purse', ACC_LISTS.purse, 'Little bag'); dots('purseCol', BAG_COLS, 'Bag colour'); });
  group('bands', () => { chips('hair', ACC_LISTS.hair, 'Hair accessory'); dots('hairCol', BAND_COLS, 'Colour'); });
  if (save.acc) AC.set(save.acc);
  function markAcc() { const S = AC.S; ab.querySelectorAll('[data-k]').forEach(r => { const k = r.dataset.k; r.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', String(S[k]) === b.dataset.v)); }); }
  function mark() {
    out.querySelectorAll('.card').forEach(b => b.classList.toggle('on', +b.dataset.i === girl.outfit));
    hs.querySelectorAll('.chip2').forEach(b => b.classList.toggle('on', +b.dataset.i === girl.hairStyle));
    cs.querySelectorAll('.dot').forEach(b => b.classList.toggle('on', +b.dataset.i === save.hairColor));
    markAcc();
    mo.querySelectorAll('.card').forEach(b => b.classList.toggle('on', BFV.set ? +b.dataset.i === BFV.outfit : +b.dataset.i === -1));
    mhs.querySelectorAll('.chip2').forEach(b => b.classList.toggle('on', +b.dataset.i === BFV.hair));
    mcs.querySelectorAll('.dot').forEach(b => b.classList.toggle('on', +b.dataset.i === BFV.hairColor));
    $('mshoeRow').querySelectorAll('.chip2').forEach(b => b.classList.toggle('on', b.dataset.v === BFV.shoe));
    $('mshoeCols').querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === (BFV.shoeCol || '')));
  }
  G.markPanel = mark; mark();
  $('pclose').onclick = closePanel;
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => showTab(b.dataset.t));
  document.querySelectorAll('#who button').forEach(b => b.onclick = () => { who = b.dataset.w; sfx('pop'); showTab(who === 'him' && ['jewel', 'bands'].includes(curTab) ? 'outfit' : curTab); });
}
let who = 'me', curTab = 'outfit';
function showTab(t) {
  curTab = t; const him = who === 'him';
  document.querySelectorAll('#who button').forEach(b => b.classList.toggle('on', b.dataset.w === who));
  document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.style.display = him && (b.dataset.t === 'jewel' || b.dataset.t === 'bands') ? 'none' : ''; });
  $('outfits').style.display = !him && t === 'outfit' ? 'grid' : 'none'; $('hairBox').style.display = !him && t === 'hair' ? 'block' : 'none';
  $('moutfits').style.display = him && t === 'outfit' ? 'grid' : 'none'; $('mhairBox').style.display = him && t === 'hair' ? 'block' : 'none'; $('mshoeBox').style.display = him && t === 'shoes' ? 'block' : 'none';
  const acc = !him && ['jewel', 'shoes', 'bands'].includes(t); $('accBox').style.display = acc ? 'block' : 'none'; if (acc) $('accBox').querySelectorAll('[data-tab]').forEach(e => e.style.display = e.dataset.tab === t ? '' : 'none');
  $('panel').querySelector('h3').textContent = him ? 'His wardrobe' : 'My wardrobe';
}
let panelOpen = false, prevView = 'third';
G.openWardrobe = (tab = 'outfit') => {
  if (panelOpen || seq) return; panelOpen = true; who = 'me'; $('panel').classList.add('on'); showTab(tab); G.markPanel(); prevView = G.view; setView('third'); cam.prevDist = cam.dist; cam.dist = 2.7; cam.yaw = P.h + Math.PI; cam.pitch = 0.08; cam.mirror = true; sfx('whoosh');
};
function closePanel() { G.onOutfitDone && G.onOutfitDone(); panelOpen = false; $('panel').classList.remove('on'); cam.dist = cam.prevDist || 4.4; cam.mirror = false; cam.pitch = 0.3; setView(prevView); }
buildPanel();

// ---------- input ----------
addEventListener('keydown', (e) => {
  if (!G.started) return;
  const k = e.key.toLowerCase(); keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'e' || k === 'enter' || k === ' ') { G.lastRepeat = e.repeat; doAction(); G.lastRepeat = false; }
  if (k === 'v') setView(G.view === 'third' ? 'first' : G.view === 'first' ? 'top' : 'third');
  if (k >= '1' && k <= '5') { const n = SKY_NAMES[+k - 1]; G.setSky(n); }
  if (k === 'escape' && panelOpen) closePanel();
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
let drag = null;
canvas.addEventListener('pointerdown', (e) => { if (!G.started || panelOpen) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (G.view !== 'top') { cam.yaw -= dx * 0.005; if (G.view === 'first') cam.pitch1 = clamp(cam.pitch1 - dy * 0.004, -1.2, 1.2); else cam.pitch = clamp(cam.pitch + dy * 0.004, -0.15, 1.2); }
});
const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => { if (G.view === 'third') cam.dist = clamp(cam.dist + e.deltaY * 0.004, 2.0, 9); else if (G.view === 'top') cam.topH = clamp(cam.topH + e.deltaY * 0.02, 7, 44); e.preventDefault(); }, { passive: false });
// joystick
const jb = $('joy'), jk = $('knob'); let jid = null, jo = null;
jb.addEventListener('pointerdown', (e) => { jid = e.pointerId; const r = jb.getBoundingClientRect(); jo = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; try { jb.setPointerCapture(e.pointerId); } catch (_) {} jmove(e); e.stopPropagation(); });
jb.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
const jend = (e) => { if (e.pointerId === jid) { jid = null; joy.x = joy.y = 0; joy.on = false; jk.style.transform = 'translate(-50%,-50%)'; } };
jb.addEventListener('pointerup', jend); jb.addEventListener('pointercancel', jend);
function jmove(e) { let dx = (e.clientX - jo.x) / jo.r, dy = (e.clientY - jo.y) / jo.r; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = dx; joy.y = -dy; joy.on = true; jk.style.transform = `translate(calc(-50% + ${dx * jo.r * 0.55}px), calc(-50% + ${dy * jo.r * 0.55}px))`; }
addEventListener('touchstart', () => { document.body.classList.add('touch'); }, { once: true, passive: true });
if (G.mobile) document.body.classList.add('touch');
$('act').onclick = () => doAction(); $('act').addEventListener('pointerdown', (e) => e.stopPropagation());

let nearest = null;
function doAction() {
  if (!G.started || panelOpen || G.menuOpen) return;
  if (G.cs) { G.cs.onAct && G.cs.onAct(G.lastRepeat); return; }
  if (seq) return;
  if (G.sitting) {
    const s = G.seats[G.sitting];
    if (G.sitting === 'sofaA') { G.tvNext(); return; }
    if (G.sitting === 'gamingChair') { G.gaming = !G.gaming; G.toast(G.gaming ? 'Game on! Jump over the hearts ♥' : 'Paused'); sfx('click'); return; }
    if (G.sitting === 'studyChair' || G.sitting.startsWith('off')) { G.work.toggle(); return; }
    if (G.sitting === 'dining' && G.plate) { G.eat(); return; }
    standUp(); return;
  }
  if (nearest) { nearest.act(); }
}

// ---------- start screen ----------
G.started = false;
$('go').onclick = () => { G.started = true; $('start').classList.add('off'); initAudio(); if (document.body.classList.contains('touch')) $('joy').style.display = 'block'; };

// ---------- helpers ----------
function covered(x, z, y) { for (const r of G.roofs) if (x > r[0] && x < r[2] && z > r[1] && z < r[3] && y < r[4]) return true; return false; }
function camBlocked(x, y, z) {
  if (y > 3.0 && !(G.player && G.player.lvl)) return false;
  for (const c of G.cols0) { if (!c.w) continue; if (x > c.x0 - 0.18 && x < c.x1 + 0.18 && z > c.z0 - 0.18 && z < c.z1 + 0.18 && y < 3.0) return true; }
  return false;
}

// ---------- main update ----------
const hv = new THREE.Vector3(), fwd = new THREE.Vector3();
function updatePlayer(dt, t) {
  let ix = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0) + joy.x;
  let iy = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0) + joy.y;
  const mag = Math.min(1, Math.hypot(ix, iy));
  const run = keys['shift'] || (joy.on && mag > 0.92);
  if (panelOpen || G.menuOpen) { ix = iy = 0; }
  const moving = mag > 0.12;
  if (G.sitting) {
    if (moving && P.seatT > 0.5) { standUp(); }
    else {
      const s = G.seats[G.sitting]; P.seatT += dt;
      let tx = s.x, tz = s.z, ty = s.y;
      if (s.node) { s.node.updateWorldMatrix(true, false); tmpV.set(s.off.x, s.off.y, s.off.z); s.node.localToWorld(tmpV); tx = tmpV.x; tz = tmpV.z; ty = tmpV.y + 0.12; }
      P.x = damp(P.x, tx, 9, dt); P.z = damp(P.z, tz, 9, dt); P.y = damp(P.y, ty, 9, dt); P.h += angDiff(P.h, s.h) * Math.min(1, dt * 8);
      girl.sit = damp(girl.sit, 1, 8, dt); girl.speed = 0;
      if (G.sitting === 'gamingChair' || G.sitting === 'studyChair' || G.sitting.startsWith('off')) { girl.armMode = 'type'; girl.arm = damp(girl.arm, 1, 6, dt); }
      else if (girl.armMode === 'type') { girl.armMode = 'none'; }
      if (G.sitting === 'gamingChair') G.gaming = G.gaming || false;
    }
  }
  if (!G.sitting) {
    girl.sit = damp(girl.sit, 0, 9, dt);
    if (G.busy && G.busy.type === 'climb') {
      const b = G.busy, L = LAY.ladder; b.t += dt / 2.6; const k = clamp(b.t, 0, 1);
      const a = b.up ? k : 1 - k;
      P.z = L.zBot + (L.zTop - L.zBot) * a; P.x = L.x; P.y = LAY.deckY * a;
      girl.speed = 0.9; girl.armMode = 'wave'; girl.arm = 0.4; P.h = Math.PI;
      if (k >= 1) { G.busy = null; P.lvl = b.up ? 1 : 0; girl.armMode = 'none'; if (b.up) { P.z = L.zTop - 0.7; P.y = LAY.deckY; G.toast('What a view! Try the sky buttons ✨'); } else { P.z = L.zBot + 0.4; P.y = 0; } girl.speed = 0; }
    } else if (!seq || true) {
      let sp = 0;
      if (moving && !(seq && seq.steps[seq.i] && seq.steps[seq.i].lock)) {
        const yaw = G.view === 'top' ? Math.PI : cam.yaw;
        const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
        let dx = fx * iy + rx * ix, dz = fz * iy + rz * ix; const dm = Math.hypot(dx, dz) || 1; dx /= dm; dz /= dm;
        sp = (run ? 4.3 : 2.4) * (joy.on ? Math.max(0.35, mag) : 1) * (seq ? 0.0 : 1) * (G.speedMul || 1);
        if (seq) { sp = 0; }
        P.speed = damp(P.speed, sp, 10, dt);
        const nx = P.x + dx * P.speed * dt, nz = P.z + dz * P.speed * dt;
        P.x = nx; P.z = nz;
        if (G.view === 'first') P.h += angDiff(P.h, cam.yaw) * Math.min(1, dt * 12); else P.h += angDiff(P.h, Math.atan2(dx, dz)) * Math.min(1, dt * 11);
        if (actT > 0 && !seq) { actT = 0; girl.armMode = 'none'; }
      } else { P.speed = damp(P.speed, 0, 12, dt); if (G.view === 'first') P.h += angDiff(P.h, cam.yaw) * Math.min(1, dt * 10); }
      dyn[0].x = bf.x; dyn[0].z = bf.z; dogs.forEach((d, i) => { dyn[1 + i].x = d.x; dyn[1 + i].z = d.z; }); dyn[4].x = cat.x; dyn[4].z = cat.z;
      const q = { x: P.x, z: P.z }; resolve(q, 0.3, P.lvl, dyn); P.x = q.x; P.z = q.z;
      P.x = clamp(P.x, bounds.x0 + 4, bounds.x1 - 4); P.z = clamp(P.z, 3.5, bounds.z1 - 6);
      if (P.z > 57.4) { const q2 = { x: P.x, z: P.z }; cityCollide(q2, 0.3); P.x = q2.x; P.z = q2.z; }
      TR.walker = (P.z > 55 && !G.cs) ? P : null;
      const gy = G.groundY(P.x, P.z) + (P.lvl ? LAY.deckY : 0);
      P.y = damp(P.y, gy, 12, dt);
      girl.speed = P.speed;
    }
  }
  if (actT > 0 && !seq) { actT -= dt; if (actT <= 0 && girl.armMode !== 'type') girl.armMode = 'none'; }
  if (!seq && !G.sitting && girl.armMode === 'none') girl.arm = damp(girl.arm, 0, 8, dt);
  if (girl.armMode !== 'none' && !seq && !G.sitting) girl.arm = damp(girl.arm, 1, 8, dt);
  girl.lean = damp(girl.lean, girl.armMode === 'pet' ? 0.45 : 0, 8, dt);
  girl.update(dt, t);
  const sitAdj = girl.sit * (HIP * girl.scale - 0.075);
  girl.root.position.set(P.x, P.y - sitAdj, P.z); girl.root.rotation.y = P.h;
  girl.root.visible = G.view !== 'first';
}


// ---- "My eyes" and "Top" views also work inside the couple scenes (dance, cooking, TV, bed, games…) ----
const tv2 = new THREE.Vector3();
function sceneAlt(dt) {
  const cs = G.cs, k = cs.kind; if (k === 'drive' || k === 'bake') return false;
  const together = bf.state === 'ext' && bf.p;
  let fov = 60;
  if (G.view === 'first') {
    girl.head.getWorldPosition(hv); let yaw, pitch = 0;
    if (together && bf.p.head) { bf.p.head.getWorldPosition(tv2); const dx = tv2.x - hv.x, dz = tv2.z - hv.z, dd = Math.hypot(dx, dz); if (dd > 0.25 && dd < 6) { yaw = Math.atan2(dx, dz); pitch = Math.atan2(tv2.y - hv.y, dd); } }
    if (yaw === undefined) yaw = girl.root.rotation.y;
    yaw += cam.yaw - (cam.sc0 === undefined ? cam.yaw : cam.sc0); pitch = clamp(pitch + cam.pitch1, -1.2, 1.2);
    camera.position.set(hv.x + Math.sin(yaw) * 0.1, hv.y + 0.02, hv.z + Math.cos(yaw) * 0.1);
    camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), camera.position.z + Math.cos(yaw) * Math.cos(pitch));
    girl.root.visible = false; fov = 75;
  } else {
    const fx = together ? (P.x + bf.x) / 2 : P.x, fz = together ? (P.z + bf.z) / 2 : P.z;
    cam.pos.x = damp(cam.pos.x, fx, 5, dt); cam.pos.y = damp(cam.pos.y, P.y + cam.topH, 5, dt); cam.pos.z = damp(cam.pos.z, fz + cam.topH * 0.28, 5, dt);
    camera.position.copy(cam.pos); camera.lookAt(fx, P.y + 0.5, fz); fov = 55;
  }
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = damp(camera.fov, fov, 8, dt); camera.updateProjectionMatrix(); }
  return true;
}

function updateCamera(dt, t) {
  { const want = panelOpen && who === 'him' && !G.cs; if (G.bfDressUp && !want) bf.t = 0.4; G.bfDressUp = want; }
  if (G.bfDressUp && !G.debugCam && !G.camOverride) {
    let dx = P.x - bf.x, dz = P.z - bf.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; const ty = bf.y + 0.95, ca = Math.cos(0.55), sa = Math.sin(0.55), ex = dx * ca - dz * sa, ez = dx * sa + dz * ca;
    let dist = 3.0; for (let s2 = 0.3; s2 <= dist; s2 += 0.15) if (camBlocked(bf.x + ex * s2, ty + 0.5, bf.z + ez * s2)) { dist = Math.max(1.0, s2 - 0.2); break; }
    const px = bf.x + ex * dist, pz = bf.z + ez * dist; camera.position.set(px, ty + 0.45, pz); { const rx = -ez, rz = ex, k = innerWidth > 700 ? 0.7 : 0.4; camera.lookAt(bf.x - rx * k, ty, bf.z - rz * k); } camera.fov = 45; camera.updateProjectionMatrix(); G.bfDressFace = Math.atan2(px - bf.x, pz - bf.z); girl.root.visible = true; return;
  }
  if (G.camOverride) { G.camOverride(camera, dt, t); return; }
  if (G.cs && G.cs.cam && !G.debugCam) { if (!(G.view !== 'third' && sceneAlt(dt))) G.cs.cam(camera, dt, t); return; }
  if (G.debugCam) { camera.position.set(...G.debugCam.pos); camera.lookAt(...G.debugCam.look); camera.fov = G.debugCam.fov || 40; camera.updateProjectionMatrix(); return; }
  const headY = P.y + 1.5 - girl.sit * 0.4;
  if (!G.started) {
    const a = t * 0.12 + 0.6; cam.pos.set(26 + Math.sin(a) * 36, 11 + Math.sin(t * 0.2) * 1.5, 58 + Math.cos(a) * 18 - 8); cam.look.set(26, 2, 34);
    camera.position.copy(cam.pos); camera.lookAt(cam.look); camera.fov = 55; camera.updateProjectionMatrix(); return;
  }
  let fov = 65;
  if (G.view === 'first') {
    girl.head.getWorldPosition(hv);
    camera.position.set(hv.x + Math.sin(cam.yaw) * 0.12, hv.y + 0.03, hv.z + Math.cos(cam.yaw) * 0.12);
    const cp = Math.cos(cam.pitch1);
    camera.lookAt(camera.position.x + Math.sin(cam.yaw) * cp, camera.position.y + Math.sin(cam.pitch1), camera.position.z + Math.cos(cam.yaw) * cp);
    fov = 75;
  } else if (G.view === 'top') {
    const tx = P.x, tz = P.z + cam.topH * 0.28, ty = P.y + cam.topH;
    cam.pos.x = damp(cam.pos.x, tx, 6, dt); cam.pos.y = damp(cam.pos.y, ty, 6, dt); cam.pos.z = damp(cam.pos.z, tz, 6, dt);
    camera.position.copy(cam.pos); camera.lookAt(P.x, P.y + 0.5, P.z); fov = 55;
  } else {
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const tx = P.x, ty = P.y + 1.35 - girl.sit * 0.35, tz = P.z;
    let dist = cam.dist;
    // wall clipping
    const dxn = -Math.sin(cam.yaw) * cp, dzn = -Math.cos(cam.yaw) * cp, dyn2 = sp;
    for (let s = 0.25; s <= dist; s += 0.15) { if (camBlocked(tx + dxn * s, ty + dyn2 * s, tz + dzn * s)) { dist = Math.max(0.7, s - 0.2); break; } }
    cam.curDist = cam.curDist === undefined ? dist : (dist < cam.curDist ? dist : damp(cam.curDist, dist, 4, dt));
    const d = Math.min(cam.curDist, dist);
    const px = tx + dxn * d, py = Math.max(0.3, ty + dyn2 * d), pz = tz + dzn * d;
    let pyy = py;
    for (const r of G.roofs) { if (px > r[0] && px < r[2] && pz > r[1] && pz < r[3] && P.y + 1.0 < r[4] - 0.25 && pyy > r[4] - 0.55) pyy = r[4] - 0.55; }
    camera.position.set(px, pyy, pz); camera.lookAt(tx, ty + 0.1, tz);
    if (d < 1.1) girl.root.visible = false; else girl.root.visible = true;
    fov = cam.mirror ? 45 : 65;
  }
  if (G.view === 'first') girl.root.visible = false;
  if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = damp(camera.fov, fov, 8, dt); camera.updateProjectionMatrix(); }
}

// interaction prompt
function updatePrompt() {
  nearest = null; let bd = 1e9;
  if (G.cs) { const l = G.cs.prompt && G.cs.prompt(); const pr0 = $('prompt'); if (l) { $('plabel').textContent = l; pr0.classList.add('on'); } else pr0.classList.remove('on'); return; }
  if (G.menuOpen) { $('prompt').classList.remove('on'); return; }
  if (!panelOpen && !seq && !G.busy && G.started) {
    if (G.sitting) {
      const s = G.seats[G.sitting];
      const txt = G.sitting === 'sofaA' ? `Change channel (${TV_CH[G.tvCh].name})` : G.sitting === 'gamingChair' ? (G.gaming ? 'Pause the game' : 'Start the game') : (G.sitting === 'studyChair' || G.sitting.startsWith('off')) ? (G.work.on ? 'Stop working' : 'Start working 💻') : (G.sitting === 'dining' && G.plate) ? 'Eat your meal' : 'Stand up';
      $('plabel').textContent = txt + (txt === 'Stand up' ? '' : '  ·  move to stand up'); $('prompt').classList.add('on'); return;
    }
    for (const o of G.interacts) {
      if ((o.lvl || 0) !== P.lvl) continue;
      const d = Math.hypot(P.x - o.x, P.z - o.z); if (d > o.r) continue;
      if (o.seat && G.sitting) continue;
      const score = d / o.r + (o.dyn ? -0.15 : 0);
      if (score < bd) { bd = score; nearest = o; }
    }
  }
  const pr = $('prompt');
  if (nearest) { $('plabel').textContent = nearest.label(); pr.classList.add('on'); } else pr.classList.remove('on');
}

let lastT = performance.now(), simT = 0, hudAcc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; lastT = now; dt = Math.min(dt, 0.05) * (G.sim || 1); simT += dt; G.t = simT;
  if (G.started) { updateSeq(dt); if (!G.cs) updatePlayer(dt, simT); }
  else { girl.update(dt, simT); girl.root.position.set(P.x, 0, P.z); }
  for (const f of G.upd) f(dt, simT);
  updateDogs(dt, simT); updateCat(dt, simT); updateBirds(dt, simT); updateButterflies(dt, simT); updateBoyfriend(dt, simT); updateCouple(dt, simT);
  updateCamera(dt, simT);
  G.roofGroup.visible = G.view !== 'top';
  // steam
  for (let i = steam.length - 1; i >= 0; i--) { const s = steam[i]; s.t += dt; if (s.t > 1.2) steam.splice(i, 1); }
  updateSteam(dt);
  camera.updateMatrixWorld();
  const focus = G.view === 'top' ? new THREE.Vector3(P.x, P.y, P.z) : new THREE.Vector3(P.x, P.y, P.z);
  G.skyUpdate(dt, simT, camera.position, focus);
  updatePrompt();
  // toast / bubble
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  if (bubble) {
    bubble.t -= dt; const a = bubble.actor; hv.set(a.x, (a.y || 0) + 2.15, a.z).project(camera);
    const b = $('bubble'); if (hv.z < 1 && bubble.t > 0) { b.style.left = ((hv.x * 0.5 + 0.5) * innerWidth) + 'px'; b.style.top = ((-hv.y * 0.5 + 0.5) * innerHeight) + 'px'; b.classList.add('on'); } else { b.classList.remove('on'); bubble = null; }
  }
  // audio + indoor
  const indoor = covered(P.x, P.z, P.y + 1.7) && !(P.lvl && false);
  audioUpdate(dt, indoor);
  tickEnv(dt);
  if (FX) FX.render(dt); else renderer.render(scene, camera);
  if (G.snapReq) { const f = G.snapReq; G.snapReq = null; try { f(renderer.domElement); } catch (e) { console.warn(e); } }
  fxGuard();
}

// steam puffs above the stove
const steamMat = new THREE.SpriteMaterial({ map: (G.__glow || null), color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
const steamSprites = [];
import('./util.js').then(u => { steamMat.map = u.TX.glow(); steamMat.needsUpdate = true; });
function updateSteam(dt) {
  while (steamSprites.length < 14) { const s = new THREE.Sprite(steamMat.clone()); s.visible = false; scene.add(s); steamSprites.push(s); }
  steamSprites.forEach((s, i) => {
    const st = steam[i]; if (!st) { s.visible = false; return; }
    s.visible = true; s.position.set(st.x, 1.0 + st.t * 0.9 + 0.1, st.z + 0.2); const k = 0.25 + st.t * 0.5; s.scale.set(k, k, 1); s.material.opacity = 0.5 * (1 - st.t / 1.2);
  });
}

requestAnimationFrame(frame);

// debug hooks (also handy for testing)
window.__g = { G, P, cam, girl, bf, cat, dogs, setView, standUp, THREE };
window.__g.birds = birds; window.__g.NAV = NAV; window.__g.PLACES = PLACES; window.__g.NAVE = NAVE; window.__g.updBF = updateBoyfriend; window.__g.updDogs = updateDogs; window.__g.resolve = resolve;
window.__tp = (x, z, yaw = null, view = 'third') => { P.lvl = 0; G.sitting = null; G.started = true; $('start').classList.add('off'); P.x = x; P.z = z; P.y = G.groundY(x, z); if (yaw !== null) { cam.yaw = yaw; P.h = yaw; } setView(view); };
$('count').textContent = '⚡ ' + save.monsters;
buildCouple();
initTraffic(); initCrowd(); initShops(); initGPS(); initPhone(); initVitals(); initGames(); initLife(); initBesties(); initPatrons();

// ---------- realism: sky reflections + ambient occlusion + bloom (desktop), auto-falls-back if the machine is slow ----------
let fxLast = 0, fxSum = 0, fxCnt = 0;
function fxGuard() {
  const now = performance.now(), d = now - fxLast; fxLast = now;
  if (!FX || !FX.on || G.noFxGuard || document.hidden || d > 400) { fxSum = 0; fxCnt = 0; return; }
  fxSum += d; fxCnt++;
  if (fxCnt >= 120) { const avg = fxSum / fxCnt; fxSum = 0; fxCnt = 0; if (avg > 58) { setFx(false, true); G.toast('Switched to soft lighting so it runs smoothly — tap ✨ to try again'); } }
}
function setFx(on, quiet) {
  if (!FX || !FX.ok) { $('fxBtn').style.display = 'none'; return; }
  FX.set(on); save.fx = on ? 1 : 0; G.persist && G.persist();
  $('fxBtn').classList.toggle('on', FX.on); $('fxBtn').lastChild.textContent = FX.on ? 'Real' : 'Soft';
  if (!quiet) { try { G.toast && G.toast(FX.on ? 'Realistic lighting on ✨' : 'Soft lighting (faster)'); } catch (e) {} }
}
try {
  initEnv(renderer); FX = initFX(renderer, scene, camera); G.fx = FX;
  $('fxBtn').onclick = () => setFx(!FX.on);
  setFx(!G.mobile && save.fx !== 0, true);
} catch (e) { console.warn('realism off', e); FX = null; const b = $('fxBtn'); if (b) b.style.display = 'none'; }
