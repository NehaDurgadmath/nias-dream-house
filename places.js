import { THREE, G, M, B, RB, CY, SP, GRP, glass, colBox, addInteract, addLamp, addRoof, lampMat, rng } from './util.js';
import { wall } from './walls.js';
import { makePerson } from './people.js';
import { xLines, zLines, RWIDTH, CITY } from './city.js';
import { addPatron } from './patrons.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---- the shops, hospital, police, office and temple of Nia's town (real walk-in buildings) ----
export const PLACES = [];            // everything the map knows about
export const KEEPERS = [];           // shopkeeper people (only drawn when you are close)
const R = rng(4242);

// squash a static group into a few meshes (one per material) so a whole street stays fast
export function mergeStatic(root) {
  root.updateMatrixWorld(true); const items = [], bad = (o) => { for (let a = o; a && a !== root; a = a.parent) if (a.userData.keep) return true; return false; };
  root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.index && o.visible && !bad(o)) items.push(o); });
  const buckets = new Map();
  for (const m of items) {
    const mats = Array.isArray(m.material) ? m.material : [m.material], geo = m.geometry, groups = geo.groups && geo.groups.length ? geo.groups : [{ start: 0, count: geo.index.count, materialIndex: 0 }];
    for (const gr of groups) {
      const mat = mats[gr.materialIndex] || mats[0]; const key = mat.uuid + (m.castShadow ? 'c' : '') + (m.receiveShadow ? 'r' : '');
      let b = buckets.get(key); if (!b) { b = { mat, cast: m.castShadow, recv: m.receiveShadow, list: [], src: [] }; buckets.set(key, b); }
      const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) if (geo.attributes[n]) g.setAttribute(n, geo.attributes[n].clone());
      g.setIndex(Array.from(geo.index.array).slice(gr.start, gr.start + gr.count)); g.applyMatrix4(m.matrixWorld); b.list.push(g); b.src.push(m);
    }
  }
  const done = new Set();
  buckets.forEach((b) => {
    let mg = null; try { mg = mergeGeometries(b.list); } catch (e) { mg = null; } b.list.forEach((g) => g.dispose());
    if (!mg) return; const me = new THREE.Mesh(mg, b.mat); me.castShadow = b.cast; me.receiveShadow = b.recv; root.add(me); b.src.forEach((s) => done.add(s));
  });
  // remove the originals only when every one of their groups got merged (they all did unless a bucket failed)
  done.forEach((m) => { if (m.parent) m.parent.remove(m); });
  return root;
}

function signTex(text, emoji, bg, fg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = fg; g.font = '700 118px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let t = text; g.font = '700 118px "Baloo 2", system-ui, sans-serif'; while (g.measureText(t).width > 760 && g.font.indexOf('px') > 0) { const s = parseInt(g.font.match(/(\d+)px/)[1], 10) - 6; g.font = `700 ${s}px "Baloo 2", system-ui, sans-serif`; }
  g.fillText(t, 560, 134); g.font = '130px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.fillText(emoji, 130, 138);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
function stripeTex(c1, c2) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 32, 0, 32, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ----- generic interior kit -----
function kit(g, x0, x1, z0, z1) {
  const k = { g, x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
  k.box = (x, y, z, w, h, d, c, o) => B(w, h, d, typeof c === 'string' ? M(c, o) : c, x, y, z, g, true);
  k.cyl = (x, y, z, r, h, c, seg = 14) => CY(r, r, h, M(c), x, y, z, g, true, seg);
  k.ball = (x, y, z, r, c, m) => SP(r, m || M(c), x, y, z, g, true);
  k.solid = (x, z, w, d) => colBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  k.table = (x, z, top = '#fffaf6', cl = '#ffb3cf') => { k.cyl(x, 0.74, z, 0.52, 0.05, top); k.cyl(x, 0.4, z, 0.06, 0.7, '#c8ccd4', 8); k.cyl(x, 0.18, z, 0.28, 0.04, '#c8ccd4'); k.ball(x, 0.84, z, 0.07, cl); [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].slice(0, 2).forEach(([a, b], i) => { k.cyl(x + (i ? -0.85 : 0.85), 0.52, z, 0.2, 0.05, cl); k.cyl(x + (i ? -0.85 : 0.85), 0.35, z, 0.03, 0.34, '#c8ccd4', 6); }); k.solid(x, z, 1.1, 1.1); };
  k.counter = (x, z, w, d = 0.95, top = '#fff', body = '#ffc2d8') => { k.box(x, 0.58, z, w, 0.85, d, body); k.box(x, 1.03, z, w + 0.1, 0.07, d + 0.12, top, { type: 'phong', shininess: 90 }); k.solid(x, z, w, d); };
  k.plant = (x, z, s = 1) => { k.cyl(x, 0.3 * s, z, 0.22 * s, 0.5 * s, '#f1d5c0'); k.ball(x, 0.78 * s, z, 0.33 * s, '#5fb85a'); k.ball(x + 0.1 * s, 0.98 * s, z, 0.22 * s, '#7bd076'); };
  k.shelf = (x, z, w, d, rows, cols, rotY = 0) => { for (let r = 0; r < rows; r++) k.box(x, 0.25 + r * 0.55, z, w, 0.05, d, '#f4e2cf'); k.box(x, rows * 0.28, z - Math.sign(rotY || 1) * 0, w, rows * 0.55, 0.04, '#e9c79f'); k.solid(x, z, w, d); };
  k.glassCase = (x, z, w, d, items = []) => { k.box(x, 0.4, z, w, 0.8, d, '#f6efe6'); B(w - 0.06, 0.5, d - 0.06, glass(), x, 1.06, z, g); k.box(x, 1.33, z, w, 0.05, d, '#d8c8b8'); items.forEach(([dx, dz, c, r]) => k.ball(x + dx, 0.86, z + dz, r || 0.07, c, M(c, { type: 'phong', shininess: 150, specular: 0xffffff }))); k.solid(x, z, w, d); };
  return k;
}

const THEMES = {
  cafe(k) {
    k.counter(k.cx + 3.2, k.z1 - 2.3, 5.2, 0.95, '#fff7ef', '#ffcfdf'); k.box(k.cx + 1.6, 1.25, k.z1 - 2.3, 0.7, 0.4, 0.5, '#c9ccd4', { type: 'phong', shininess: 100 }); k.box(k.cx + 3.4, 1.18, k.z1 - 2.3, 1.4, 0.3, 0.6, '#ffe9f2'); [-0.5, 0.2, 0.9].forEach((dx) => k.ball(k.cx + 3.5 + dx, 1.25, k.z1 - 2.3, 0.14, ['#ff8fb8', '#e8c07a', '#ffd0a8'][((dx * 3) | 0) & 1 ? 0 : 1]));
    [[k.x0 + 3, k.z0 + 4], [k.x0 + 3, k.z0 + 8], [k.x1 - 3, k.z0 + 4], [k.x1 - 3, k.z0 + 8], [k.cx - 1, k.z0 + 6]].forEach(([x, z], i) => k.table(x, z, '#fffaf6', ['#ffb3cf', '#c9f0d8', '#d9c8f5', '#ffe9a8', '#b9d7ff'][i]));
    k.plant(k.x0 + 1, k.z1 - 1.2, 1.3); k.plant(k.x1 - 1, k.z0 + 1.3, 1.1); k.box(k.cx + 3.2, 2.35, k.z1 - 0.3, 3.4, 1.0, 0.06, '#3a3a44'); k.box(k.cx - 3.6, 2.2, k.z1 - 0.3, 3.0, 1.4, 0.05, '#ffd9e6');
  },
  restaurant(k) {
    k.counter(k.cx + 4, k.z1 - 2.0, 4.4, 0.9, '#f3e6d6', '#c07a4a'); k.box(k.cx - 3, 1.5, k.z1 - 0.35, 5.2, 1.2, 0.2, '#6b3f2a');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = k.x0 + 2.6 + c * 4.4, z = k.z0 + 3.6 + r * 3.4; k.table(x, z, '#f8f0e6', ['#c1102f', '#e8c07a', '#7bc67e'][(r + c) % 3]); k.box(x, 0.78, z, 1.1, 0.02, 1.1, '#ffffff'); k.cyl(x, 0.9, z, 0.025, 0.14, '#fff4e0'); k.ball(x, 0.99, z, 0.03, '#ffb43a', new THREE.MeshBasicMaterial({ color: '#ffb43a' })); }
    [-1, 1].forEach((s) => { k.cyl(k.cx + s * 3.5, 3.2, k.cz, 0.04, 0.8, '#d8b25a', 6); k.ball(k.cx + s * 3.5, 2.7, k.cz, 0.28, '#fff3d0', lampMat('#fff3d0', 0.5, 1.0)); }); k.plant(k.x1 - 1, k.z1 - 1, 1.4);
  },
  cake(k) {
    k.glassCase(k.cx, k.cz + 1.6, 7.2, 1.2, [[-2.6, 0, '#ff8fb8', 0.28], [-1.4, 0, '#c1102f', 0.26], [-0.2, 0, '#f6e6c9', 0.28], [1.0, 0, '#7a4a2a', 0.28], [2.2, 0, '#ffd0e0', 0.26], [3.0, 0, '#cfe3fb', 0.2]]);
    k.counter(k.cx - 3.6, k.z1 - 2.2, 3.2, 0.9, '#fff', '#ffd0e0'); k.shelf(k.x1 - 0.5, k.cz + 1, 0.8, 5, 4, 3); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) k.box(k.x1 - 0.5, 0.45 + r * 0.55, k.cz - 1 + i * 1.1, 0.5, 0.3, 0.6, ['#ffb3cf', '#fff', '#d9c8f5', '#ffe9a8'][(r + i) % 4]);
    k.box(k.cx + 3.8, 0.6, k.z1 - 2.2, 1.6, 1.0, 0.9, '#f5f5f8'); k.ball(k.cx - 3.6, 1.35, k.z1 - 2.2, 0.28, '#ff8fb8'); k.plant(k.x0 + 1, k.z0 + 2, 1.2);
  },
  cookie(k) {
    k.glassCase(k.cx - 2, k.cz + 1.8, 5.6, 1.2, [[-2, 0, '#b07a45', 0.18], [-1, 0, '#6b3f2a', 0.18], [0, 0, '#d8a860', 0.18], [1, 0, '#8a5a35', 0.18], [2, 0, '#e8c898', 0.18]]);
    k.counter(k.cx + 3.4, k.z1 - 2.2, 4.4, 0.9, '#fff', '#d8a870'); for (let i = 0; i < 6; i++) { k.cyl(k.x0 + 0.8, 0.55 + (i % 3) * 0.6, k.cz - 2 + (i >> 1) * 1.5, 0.28, 0.5, ['#fff', '#ffe0e8', '#e8f2ff'][i % 3]); } k.shelf(k.x0 + 0.5, k.cz, 0.6, 6, 4, 3);
    k.box(k.cx + 3.4, 1.4, k.z1 - 0.4, 2.4, 1.2, 0.3, '#3a3a44'); k.box(k.cx - 3.5, 1.1, k.z1 - 0.7, 1.4, 1.8, 1.0, '#c9ccd4', { type: 'phong', shininess: 90 }); k.plant(k.x1 - 1, k.z0 + 1.5, 1.2);
  },
  jewel(k) {
    k.glassCase(k.cx - 3.2, k.cz, 3.4, 1.0, [[-1, 0, '#8ae0ff'], [0, 0, '#ff6fa3'], [1, 0, '#fff4c0'], [0.5, 0.2, '#ffffff']]); k.glassCase(k.cx + 3.2, k.cz, 3.4, 1.0, [[-1, 0, '#ffd95a'], [0, 0, '#c9a0ff'], [1, 0, '#ff8f8f'], [0.4, -0.2, '#ffffff']]);
    k.counter(k.cx, k.z1 - 2.3, 6, 0.95, '#1f2748', '#2a3358'); k.box(k.cx, 1.1, k.z1 - 0.3, 6.4, 1.8, 0.15, '#2a3358'); for (let i = 0; i < 6; i++) k.ball(k.cx - 2.4 + i * 0.96, 1.5, k.z1 - 0.45, 0.1, ['#ffd95a', '#8ae0ff', '#ff6fa3', '#c9a0ff', '#fff'][i % 5], M('#ffffff', { type: 'phong', shininess: 200, specular: 0xffffff }));
    [-1, 1].forEach((s) => { k.cyl(k.cx + s * 4.2, 3.0, k.cz - 1, 0.04, 1.2, '#d8b25a', 6); k.ball(k.cx + s * 4.2, 2.3, k.cz - 1, 0.3, '#fff3d0', lampMat('#cfe6ff', 0.5, 1.0)); }); k.plant(k.x0 + 1, k.z1 - 1, 1.2); k.plant(k.x1 - 1, k.z1 - 1, 1.2);
  },
  clothes(k) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const x = k.x0 + 2.8 + c * 4.4, z = k.z0 + 3.5 + r * 2.7; k.box(x, 1.5, z, 3.0, 0.04, 0.04, '#c8ccd4', { type: 'phong', shininess: 100 }); k.cyl(x - 1.5, 0.75, z, 0.03, 1.5, '#c8ccd4', 6); k.cyl(x + 1.5, 0.75, z, 0.03, 1.5, '#c8ccd4', 6); for (let i = 0; i < 8; i++) k.box(x - 1.3 + i * 0.37, 1.1, z, 0.06, 0.8, 0.5, ['#ffb3cf', '#d9c8f5', '#c9f0d8', '#fff0a8', '#cfe3fb', '#ff8fb8', '#ffffff', '#ffd0a8'][(i + r * 3 + c) % 8]); k.solid(x, z, 3.1, 0.7); }
    k.counter(k.x1 - 2.6, k.z1 - 1.8, 3.4, 0.9, '#fff', '#2a2a36'); k.box(k.x0 + 1.2, 1.2, k.cz + 2.5, 0.12, 2.0, 1.6, '#e8f3ff', { type: 'phong', shininess: 160, specular: 0xffffff }); k.box(k.x0 + 0.2, 1.2, k.cz + 2.5, 0.06, 2.2, 1.8, '#d8b25a'); k.plant(k.x1 - 1, k.z0 + 1.3, 1.2);
    k.box(k.cx + 1, 1.0, k.z1 - 0.6, 3.0, 2.0, 0.1, '#f0c8d8'); k.cyl(k.cx - 3.8, 0.9, k.z1 - 2.2, 0.25, 1.8, '#f0f0f0'); k.ball(k.cx - 3.8, 1.9, k.z1 - 2.2, 0.12, '#f1c4a0');
  },
  cinema(k) {
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 4.2), new THREE.MeshBasicMaterial({ color: '#fdf6ff', toneMapped: false })); scr.position.set(k.cx, 2.7, k.z1 - 0.3); scr.rotation.y = Math.PI; scr.userData.keep = true; k.g.add(scr); G.cineScr = scr;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { if (c === 4) continue; const x = k.x0 + 1.8 + c * 1.35, z = k.z0 + 5.0 + r * 1.35; k.box(x, 0.42, z, 0.9, 0.5, 0.8, '#b3173f'); k.box(x, 0.85, z - 0.35, 0.9, 0.7, 0.14, '#b3173f'); }
    k.counter(k.x0 + 2.2, k.z0 + 2.2, 3.0, 0.9, '#fff', '#2a2a36'); k.box(k.x1 - 1.6, 0.7, k.z0 + 2.4, 1.2, 1.4, 1.2, '#ffd95a'); k.cyl(k.x1 - 1.6, 1.55, k.z0 + 2.4, 0.5, 0.4, '#fff'); k.solid(k.x1 - 1.6, k.z0 + 2.4, 1.2, 1.2);
    [-1, 1].forEach((s) => k.box(k.cx + s * 6.2, 1.5, k.cz, 0.3, 3, 9, '#5a1226'));
  },
  pub(k) {
    k.counter(k.cx, k.z1 - 2.2, 8, 1.0, '#6b3f2a', '#3a2418'); for (let i = 0; i < 6; i++) { k.cyl(k.cx - 3.3 + i * 1.3, 0.55, k.z1 - 3.2, 0.2, 0.06, '#c1102f'); k.cyl(k.cx - 3.3 + i * 1.3, 0.28, k.z1 - 3.2, 0.04, 0.55, '#c8ccd4', 6); }
    for (let i = 0; i < 5; i++) k.ball(k.cx - 2.8 + i * 1.4, 1.35, k.z1 - 2.2, 0.12, ['#ff6fa3', '#4fd0ff', '#ffd95a', '#7bff9a', '#c9a0ff'][i], new THREE.MeshBasicMaterial({ color: ['#ff6fa3', '#4fd0ff', '#ffd95a', '#7bff9a', '#c9a0ff'][i] }));
    [[k.x0 + 2.6, k.z0 + 4], [k.x0 + 2.6, k.z0 + 7.5], [k.x1 - 2.6, k.z0 + 4], [k.x1 - 2.6, k.z0 + 7.5]].forEach(([x, z], i) => k.table(x, z, '#3a2418', ['#ff6fa3', '#4fd0ff', '#ffd95a', '#7bff9a'][i]));
    k.box(k.cx, 2.7, k.z1 - 0.2, 5, 0.9, 0.08, new THREE.MeshBasicMaterial({ color: '#ff4fa0' })); k.box(k.x0 + 0.15, 2.4, k.cz, 0.08, 0.8, 3, new THREE.MeshBasicMaterial({ color: '#4fd0ff' }));
  },
  hospital(k) {
    k.counter(k.cx, k.z0 + 3.0, 5.4, 0.95, '#fff', '#5ec4c0'); for (let i = 0; i < 3; i++) { const x = k.x0 + 3 + i * 3.6; k.box(x, 0.55, k.z1 - 2.2, 1.0, 0.4, 2.1, '#fff'); k.box(x, 0.85, k.z1 - 1.6, 0.9, 0.18, 0.6, '#cfe8ff'); k.box(x, 1.7, k.z1 - 1.0, 1.6, 2.2, 0.04, '#bfe6d3'); k.solid(x, k.z1 - 2.2, 1.0, 2.1); }
    for (let i = 0; i < 4; i++) k.box(k.x1 - 1.0, 0.42, k.z0 + 5 + i * 0.9, 0.7, 0.5, 0.8, '#6aa8d8'); k.box(k.cx, 2.4, k.z1 - 0.2, 1.0, 1.0, 0.06, '#ffffff'); k.box(k.cx, 2.4, k.z1 - 0.15, 0.7, 0.2, 0.04, '#e5304f'); k.box(k.cx, 2.4, k.z1 - 0.15, 0.2, 0.7, 0.04, '#e5304f'); k.plant(k.x0 + 1, k.z0 + 1.5, 1.2);
  },
  police(k) {
    k.counter(k.cx, k.z0 + 3.2, 4.6, 0.95, '#d8dcec', '#2a4fd6'); for (let i = 0; i < 3; i++) { k.box(k.x0 + 2.4 + i * 3.4, 0.75, k.z1 - 3.0, 1.8, 0.08, 0.9, '#8a8f9c'); k.box(k.x0 + 2.4 + i * 3.4, 0.38, k.z1 - 3.0, 1.7, 0.7, 0.8, '#6d7384'); k.solid(k.x0 + 2.4 + i * 3.4, k.z1 - 3.0, 1.8, 0.9); }
    for (let i = 0; i <= 8; i++) k.box(k.x1 - 3.2 + i * 0.36, 1.2, k.z1 - 1.0, 0.04, 2.4, 0.04, '#3a3f4c'); k.box(k.x1 - 1.7, 2.4, k.z1 - 1.0, 3.3, 0.05, 0.05, '#3a3f4c'); k.box(k.x0 + 0.2, 2.2, k.cz, 0.05, 1.2, 2.0, '#2a4fd6'); k.box(k.cx, 2.6, k.z1 - 0.2, 2.8, 0.8, 0.05, '#ffd95a');
  },
  office(k) {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const x = k.x0 + 3.0 + c * 4.0, z = k.z0 + 4.0 + r * 4.0; k.box(x, 0.72, z, 2.2, 0.06, 1.0, '#f4eee6'); k.box(x - 0.9, 0.36, z, 0.06, 0.72, 0.9, '#d8d0c4'); k.box(x + 0.9, 0.36, z, 0.06, 0.72, 0.9, '#d8d0c4'); k.solid(x, z, 2.2, 1.0);
      k.box(x, 0.8, z - 0.1, 0.55, 0.03, 0.38, '#c8ccd4', { type: 'phong', shininess: 100 }); const sc = k.box(x, 0.98, z - 0.28, 0.55, 0.34, 0.025, new THREE.MeshBasicMaterial({ color: '#bfe6ff' })); sc.rotation.x = -0.18;
      k.cyl(x, 0.4, z + 0.95, 0.24, 0.05, '#ff9ec5'); k.cyl(x, 0.2, z + 0.95, 0.03, 0.4, '#c8ccd4', 6); k.box(x, 0.75, z + 1.18, 0.46, 0.5, 0.06, '#ff9ec5');
      if ([1, 3, 4].includes(r * 3 + c)) { addPatron({ x, z: z + 0.98, y: 0.2, yaw: Math.PI, pose: 'sit', seat: 0.3, act: 'type', f: (r + c) % 2 === 0 }); continue; }
      const id = 'off' + (r * 3 + c); G.seats[id] = { x, z: z + 0.98, y: 0.1 + 0.62, h: Math.PI, exit: { x: x + 1.3, z: z + 1.4 }, label: 'Work at your desk', pose: 'sit', npc: false };
      addInteract({ x: x + 0.4, z: z + 1.5, r: 1.3, label: () => 'Sit & work 💻', act: () => G.sit(id), seat: true });
    }
    k.counter(k.x1 - 2.2, k.z1 - 1.6, 3.2, 0.9, '#fff', '#2a3358'); k.box(k.x0 + 0.15, 1.6, k.cz, 0.08, 2.4, 6, '#bfe6ff', { transparent: true, opacity: 0.4 }); k.plant(k.x1 - 1, k.z0 + 1.3, 1.4); k.plant(k.x0 + 1, k.z1 - 1, 1.4);
  },
  temple(k) {
    k.box(k.cx, 0.35, k.z1 - 1.6, 5.4, 0.5, 2.4, '#f4e4c8'); k.box(k.cx, 0.8, k.z1 - 1.6, 4.4, 0.4, 1.8, '#f0d9a8'); k.solid(k.cx, k.z1 - 1.6, 5.4, 2.4);
    const gold = M('#e8c36a', { type: 'phong', shininess: 90, specular: 0xffeeaa }); k.ball(k.cx, 1.55, k.z1 - 1.6, 0.42, '#e8c36a', gold); k.ball(k.cx, 2.1, k.z1 - 1.6, 0.26, '#e8c36a', gold); k.box(k.cx, 1.1, k.z1 - 1.6, 0.9, 0.5, 0.7, gold); CY(0.0, 0.3, 0.4, gold, k.cx, 2.55, k.z1 - 1.6, k.g, true, 8);
    k.box(k.cx, 2.2, k.z1 - 0.3, 5, 3.4, 0.1, '#ff9f43'); for (let i = 0; i < 9; i++) k.ball(k.cx - 3 + i * 0.75, 3.3, k.z1 - 1.0, 0.16, '#ffa534'); for (let i = 0; i < 5; i++) { k.cyl(k.cx - 1.6 + i * 0.8, 1.1, k.z1 - 3.1, 0.045, 0.06, '#c0392b'); k.ball(k.cx - 1.6 + i * 0.8, 1.2, k.z1 - 3.1, 0.05, '#ffcf5a', new THREE.MeshBasicMaterial({ color: '#ffcf5a' })); }
    [-1, 1].forEach((s) => { k.cyl(k.cx + s * 3.6, 1.6, k.z1 - 1.5, 0.28, 3.2, '#f4e4c8'); k.solid(k.cx + s * 3.6, k.z1 - 1.5, 0.6, 0.6); }); k.cyl(k.cx - 3.4, 3.0, k.cz - 1, 0.03, 1.2, '#8a6a30', 6); k.ball(k.cx - 3.4, 2.3, k.cz - 1, 0.2, '#e8c36a', gold);
    for (let i = 0; i < 3; i++) k.box(k.x0 + 3 + i * 3.2, 0.03 + 0.17, k.cz + 1.5, 1.4, 0.04, 1.0, '#c0392b');
  },
};


// ----- everyday people in every place -----
const H2 = Math.PI / 2, FL = 0.2;
function atTable(x, z, who, o = {}) { // who: 'L' | 'R' | 'LR' (chairs sit at x-0.85 / x+0.85)
  if (who.includes('L')) addPatron({ x: x - 0.85, z, y: FL, yaw: H2, pose: 'sit', seat: 0.345, act: o.actL || 'sip', ...(o.L || {}) });
  if (who.includes('R')) addPatron({ x: x + 0.85, z, y: FL, yaw: -H2, pose: 'sit', seat: 0.345, act: o.actR || 'talk', ...(o.R || {}) });
}
const stand = (x, z, yaw, o = {}) => addPatron({ x, z, y: FL, yaw, pose: 'stand', act: 'browse', solid: true, ...o });
const POP = {
  cafe(k) {
    atTable(k.x0 + 3, k.z0 + 4, 'LR', { L: { f: true }, R: { f: false } }); atTable(k.x1 - 3, k.z0 + 4, 'R'); atTable(k.x1 - 3, k.z0 + 8, 'LR', { actL: 'talk', actR: 'sip' }); atTable(k.cx - 1, k.z0 + 6, 'L', { actL: 'type' });
    stand(k.cx + 1.5, k.z1 - 4.2, 0, { f: true, act: 'idle' });
  },
  restaurant(k) {
    const T = (c, r) => [k.x0 + 2.6 + c * 4.4, k.z0 + 3.6 + r * 3.4];
    atTable(...T(0, 0), 'LR'); atTable(...T(1, 0), 'L'); atTable(...T(2, 0), 'LR', { actL: 'talk', actR: 'sip' }); atTable(...T(0, 1), 'R'); atTable(...T(1, 1), 'LR');
    addPatron({ x: k.x0 + 2.6 - 0.85, z: k.z0 + 3.6 + 0.85 + 0.0, y: FL, yaw: H2, pose: 'sit', seat: 0.345, act: 'sip', kid: true, f: false, shirt: '#ffd95a' });
  },
  pub(k) {
    [0, 1, 3, 4].forEach((i, n) => addPatron({ x: k.cx - 3.3 + i * 1.3, z: k.z1 - 3.2, y: FL, yaw: 0, pose: 'sit', seat: 0.38, act: n % 2 ? 'talk' : 'sip', f: n % 3 !== 1 }));
    atTable(k.x0 + 2.6, k.z0 + 4, 'LR', { actL: 'talk', actR: 'sip' }); atTable(k.x0 + 2.6, k.z0 + 7.5, 'R'); atTable(k.x1 - 2.6, k.z0 + 4, 'LR'); atTable(k.x1 - 2.6, k.z0 + 7.5, 'L', { actL: 'talk' });
  },
  cake(k) { stand(k.cx + 1.6, k.cz + 0.35, 0, { f: true }); stand(k.cx + 2.7, k.cz + 0.35, 0, { f: false }); stand(k.cx + 2.15, k.cz + 0.3, 0, { kid: true, f: true, solid: false, shirt: '#ff8fb8' }); },
  cookie(k) { stand(k.cx - 1.2, k.cz + 0.5, 0, { f: true }); stand(k.cx - 2.5, k.cz + 0.5, 0, { f: false }); },
  jewel(k) { stand(k.cx + 3.0, k.cz - 1.15, 0, { f: true, shirt: '#e0584f' }); stand(k.cx + 4.0, k.cz - 1.15, 0, { f: false }); stand(k.cx - 3.4, k.cz - 1.2, 0, { f: true, act: 'idle' }); },
  clothes(k) { stand(k.x0 + 3.4, k.z0 + 4.8, Math.PI, { f: true }); stand(k.x0 + 7.8, k.z0 + 7.5, Math.PI, { f: true }); stand(k.x0 + 3.2, k.z0 + 10.0, Math.PI, { f: false }); stand(k.x0 + 8.6, k.z0 + 4.9, Math.PI, { f: true, kid: true }); },
  cinema(k) {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { if (c === 4 || r === 0 && c !== 6) continue; if (Math.random() < 0.5 && r < 3) continue; addPatron({ x: k.x0 + 1.8 + c * 1.35, z: k.z0 + 5.0 + r * 1.35, y: FL, yaw: 0, pose: 'sit', seat: 0.47, act: 'watch' }); }
  },
  hospital(k) {
    [0, 2].forEach((i, n) => addPatron({ x: k.x1 - 1.0, z: k.z0 + 5 + i * 0.9, y: FL, yaw: -H2, pose: 'sit', seat: 0.47, act: n ? 'type' : 'idle' }));
    stand(k.cx - 3.2, k.z0 + 6.4, H2, { f: false, shirt: '#ffffff', pants: '#5ec4c0', act: 'idle' }); stand(k.x0 + 4.4, k.z1 - 4.4, 0, { f: true, shirt: '#bfe6d3', pants: '#5ec4c0', act: 'idle' });
  },
  police(k) { stand(k.x0 + 2.4, k.z1 - 4.4, 0, { f: false, shirt: '#2a4fd6', pants: '#1c2a5a', act: 'idle' }); stand(k.x0 + 8.0, k.z1 - 4.4, 0, { f: true, shirt: '#2a4fd6', pants: '#1c2a5a', act: 'type' }); stand(k.cx + 2.4, k.z0 + 5.2, 0, { f: true }); },
  office(k) { stand(k.x1 - 4.6, k.z1 - 3.3, 0, { f: true, act: 'idle' }); },
  temple(k) { stand(k.cx - 1.3, k.z1 - 4.3, 0, { f: true, act: 'pray', shirt: '#ff8fb8' }); stand(k.cx + 1.4, k.z1 - 4.3, 0, { f: false, act: 'pray', shirt: '#ffffff' }); stand(k.cx + 0.1, k.z1 - 5.6, 0, { f: true, act: 'pray', shirt: '#ffd95a' }); },
};

const WALLS = {
  cafe: ['#ffe4ee', '#fff8f2'], restaurant: ['#f6e0c8', '#fff3e4'], cake: ['#ffd0e0', '#fff4f8'], cookie: ['#f2d4b0', '#fff2e0'], jewel: ['#cfe3fb', '#eef4ff'], clothes: ['#e6dcff', '#f8f3ff'],
  cinema: ['#5a1a30', '#4a1428'], pub: ['#3f2a22', '#2c1a14'], hospital: ['#e8f7f5', '#ffffff'], police: ['#c9d6ff', '#f2f5ff'], office: ['#d9e8f7', '#f6fbff'], temple: ['#ffd9a8', '#fff0d6'],
};
const FLOOR = { cafe: '#f6e6d6', restaurant: '#c9a07a', cake: '#ffe9f2', cookie: '#e6c9a0', jewel: '#2a3358', clothes: '#efe6f6', cinema: '#2a0f1c', pub: '#2f1d16', hospital: '#e6f2f2', police: '#c8cfdf', office: '#d8dde6', temple: '#e9d3a8' };

export function buildShop(sp) {
  const { id, name, emoji, x0, x1, z0, d = 12, H = 4.2, theme, bg = '#ff9ec5', fg = '#fff', awn = ['#ffb3cf', '#ffffff'], keeper, cta, tall = 0 } = sp;
  const z1 = z0 + d, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = GRP(0, 0, 0, G.scene), k = kit(g, x0, x1, z0, z1), [outC, inC] = WALLS[theme] || ['#ffe4ee', '#fff8f2'];
  const inside = (x, z) => x > x0 + 0.05 && x < x1 - 0.05 && z > z0 + 0.05 && z < z1 - 0.05, colf = (x, z) => (inside(x, z) ? inC : outC);
  const wo = { H, parent: g, y0: 0.15, col: colf, edge: outC, trim: '#ffffff', frame: '#ffffff' };
  B(x1 - x0, 0.05, d, M(FLOOR[theme] || '#fff', { type: 'phong', shininess: 40 }), cx, 0.175, cz, g).receiveShadow = true;
  const dw = 1.15; wall('x', z0, x0, x1, [{ a: x0 + 1.0, b: cx - 3.0, k: 'bigwin' }, { a: cx - dw, b: cx + dw, k: 'door' }, { a: cx + 3.0, b: x1 - 1.0, k: 'bigwin' }], wo);
  wall('x', z1, x0, x1, [], wo); wall('z', x0, z0, z1, [{ a: cz - 1.4, b: cz + 1.4, k: 'win' }], wo); wall('z', x1, z0, z1, [{ a: cz - 1.4, b: cz + 1.4, k: 'win' }], wo);
  // roof + parapet (hidden from the top view with the other roofs)
  const rg = G.roofGroup || g; const rm = M(sp.roof || '#fff4f8');
  B(x1 - x0 + 0.5, 0.3, d + 0.5, rm, cx, 0.15 + H + 0.15, cz, rg, true); B(x1 - x0 + 0.6, 0.5, 0.2, M('#ffffff'), cx, H + 0.7, z0 - 0.25, rg, true);
  addRoof(x0, z0, x1, z1, H + 0.3);
  if (tall) { B(x1 - x0 - 1.5, tall, d - 1.5, M(sp.towerCol || '#cfe6f6', { type: 'phong', shininess: 90 }), cx, H + 0.3 + tall / 2, cz, g, true); for (let i = 1; i < tall / 3; i++) B(x1 - x0 - 1.4, 0.18, d - 1.4, M('#ffffff'), cx, H + 0.3 + i * 3, cz, g); }
  // sign + awning
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.35), new THREE.MeshBasicMaterial({ map: signTex(name, emoji, bg, fg), toneMapped: false })); sg.position.set(cx, H - 0.6 + 0.15, z0 - 0.35); sg.rotation.y = Math.PI; g.add(sg); sg.userData.keep = true;
  B(5.6, 0.12, 0.1, M('#ffffff'), cx, H - 1.32 + 0.15, z0 - 0.33, g); B(5.6, 0.12, 0.1, M('#ffffff'), cx, H + 0.08 + 0.15, z0 - 0.33, g);
  const at = stripeTex(awn[0], awn[1]); at.wrapS = THREE.RepeatWrapping; at.repeat.set(3, 1);
  [[x0 + 1.0, cx - 3.0], [cx + 3.0, x1 - 1.0]].forEach(([a, b]) => { const am = B(b - a, 0.1, 1.5, new THREE.MeshLambertMaterial({ map: at }), (a + b) / 2, 3.0, z0 - 0.75, g, true); am.rotation.x = 0.28; });
  // doorstep + planters
  B(2.8, 0.1, 1.2, M('#e9dccf'), cx, 0.2, z0 - 0.7, g); [-1, 1].forEach((s) => { CY(0.3, 0.24, 0.5, M('#f1d5c0'), cx + s * 2.0, 0.4, z0 - 0.9, g, true, 12); SP(0.34, M('#5fb85a'), cx + s * 2.0, 0.85, z0 - 0.9, g, true); SP(0.12, M(s > 0 ? '#ff8fb8' : '#ffe27a'), cx + s * 2.0 + 0.1, 1.1, z0 - 0.9, g); });
  THEMES[theme] && THEMES[theme](k);
  POP[theme] && POP[theme](k);
  // lights inside + outside glow
  addLamp(cx - 3, H - 0.5, cz, '#fff0e0', 10, 12, 'shop'); addLamp(cx + 3, H - 0.5, cz, '#fff0e0', 10, 12, 'shop');
  mergeStatic(g);
  // shopkeeper
  let kp = null;
  if (keeper) {
    kp = makePerson({ female: keeper.f !== false, scale: 0.93, skin: keeper.skin, hair: keeper.hair || '#3a2218', outfit: keeper.outfit ?? 0, hairStyle: keeper.hs ?? 0 }); if (keeper.f !== false) kp.applyOutfit(keeper.outfit ?? 0);
    const kx = cx + (sp.kx || 0), kz = z1 + (sp.kz ?? -1.3); kp.root.position.set(kx, 0.15, kz); kp.root.rotation.y = Math.PI; G.scene.add(kp.root); KEEPERS.push({ p: kp, x: kx, z: kz, id, name: keeper.name, line: keeper.line, wave: 0 }); kp.root.visible = false;
  }
  const ix = cx + (sp.ix || 0), iz = z1 + (sp.iz ?? -3.3);
  if (cta) addInteract({ x: ix, z: iz, r: 2.4, label: () => cta, act: () => G.shop && G.shop.open(id) });
  PLACES.push({ id, name, emoji, x: cx, z: z0 - 2.2, door: [cx, z0 + 1.2], cat: 'shop', rect: [x0, z0, x1, z1] });
  return g;
}

// ----- Main Street layout -----
export function buildMainStreet() {
  const row = (blockI, blockJ, specs) => {
    const bx0 = xLines[blockI] + RWIDTH / 2 + 3 + 0.6, bz0 = zLines[blockJ] + RWIDTH / 2 + 3 + 0.6; let x = bx0;
    specs.forEach((s) => { buildShop({ ...s, x0: x, x1: x + s.w, z0: bz0, d: s.d || 12 }); x += s.w + 0.5; });
  };
  const ST = (c) => ({ skin: c });
  row(4, 0, [
    { w: 14, id: 'cafe', name: 'Pastel Café', emoji: '☕', theme: 'cafe', bg: '#ff9ec5', awn: ['#ffb3cf', '#fff'], cta: 'Order at the counter ☕', kx: 3.2, ix: 3.2, keeper: { name: 'Barista Mira', line: 'Welcome to Pastel Café, Nia! ☕💗', outfit: 5, hs: 1 } },
    { w: 14, id: 'cake', name: 'Sugar Cloud Cakes', emoji: '🍰', theme: 'cake', bg: '#ff8fb8', awn: ['#ff8fb8', '#fff'], cta: 'Pick a cake 🍰', kx: -3.6, kz: -1.2, ix: -3.6, keeper: { name: 'Baker Anaya', line: 'Fresh cakes just for you, Nia! 🎂', outfit: 0, hs: 2 } },
    { w: 14, id: 'cookie', name: 'Cookie Jar', emoji: '🍪', theme: 'cookie', bg: '#c98a52', awn: ['#c98a52', '#fff3e0'], cta: 'See the cookies 🍪', kx: 3.4, ix: 3.4, keeper: { name: 'Baker Dev', f: false, line: 'Warm cookies, straight from the oven!', skin: '#c98f62', hair: '#1f1410' } },
  ]);
  row(3, 0, [
    { w: 14, id: 'jewel', name: 'Nia Jewels', emoji: '💍', theme: 'jewel', bg: '#2a3358', fg: '#ffe9a8', awn: ['#2a3358', '#d8b25a'], roof: '#2a3358', cta: 'See the jewellery 💍', keeper: { name: 'Jeweller Rhea', line: 'Everything sparkles for you, Nia ✨', outfit: 4, hs: 4 } },
    { w: 14, id: 'clothes', name: 'Closet Candy', emoji: '👗', theme: 'clothes', bg: '#b69cf0', awn: ['#b69cf0', '#fff'], cta: 'Browse the clothes 👗', kx: 4.4, kz: -0.8, ix: 4.4, keeper: { name: 'Stylist Zoya', line: 'New collection just landed! 💜', outfit: 1, hs: 3 } },
    { w: 14, id: 'restaurant', name: 'Saffron & Spice', emoji: '🍽️', theme: 'restaurant', bg: '#c9573a', fg: '#fff3e0', awn: ['#c9573a', '#fff3e0'], cta: 'Order dinner 🍽️', kx: 4, ix: 4, keeper: { name: 'Chef Arjun', f: false, line: 'Pure vegetarian feast for the lady! 🌿', skin: '#c98f62', hair: '#101010' } },
  ]);
  row(3, 1, [
    { w: 20, id: 'cinema', name: 'Moonlight Cinema', emoji: '🎬', theme: 'cinema', bg: '#7a1f45', fg: '#ffe9a8', awn: ['#7a1f45', '#ffd95a'], roof: '#5a1a30', cta: 'Tickets & popcorn 🎬', kx: -7.8, kz: -8.7, ix: -7.8, iz: -10.5, keeper: { name: 'Ticket Sana', line: 'Movie night? Pick any show! 🍿', outfit: 3, hs: 1 } },
    { w: 14, id: 'pub', name: 'Neon Mocktail Pub', emoji: '🍹', theme: 'pub', bg: '#2a1a40', fg: '#ff9ed0', awn: ['#ff4fa0', '#2a1a40'], roof: '#2a1a30', cta: 'See the drinks 🍹', keeper: { name: 'Bartender Kabir', f: false, line: 'Mocktails on the house music! 🎶', skin: '#c98f62', hair: '#2b1a12' } },
  ]);
  row(5, 0, [
    { w: 24, d: 14, H: 4.6, id: 'hospital', name: 'City Hospital', emoji: '🏥', theme: 'hospital', bg: '#ffffff', fg: '#e5304f', awn: ['#5ec4c0', '#fff'], tall: 14, towerCol: '#eaf6f6', cta: 'Reception 🏥', kz: -9.9, iz: -12, keeper: { name: 'Dr. Meera', line: 'Take care of yourself, Nia 💚', outfit: 6, hs: 3 } },
    { w: 14, id: 'police', name: 'Police Station', emoji: '🚓', theme: 'police', bg: '#2a4fd6', fg: '#fff', awn: ['#2a4fd6', '#fff'], tall: 4, towerCol: '#d8e0ff', cta: 'Talk to the officer 👮', kz: -9.7, iz: -11.9, keeper: { name: 'Officer Khan', f: false, line: 'Drive safe, madam!', skin: '#c98f62', hair: '#101010' } },
  ]);
  row(2, 0, [
    { w: 20, d: 14, H: 4.4, id: 'office', name: 'Nia & Co. Office', emoji: '🏢', theme: 'office', bg: '#3a6ea8', fg: '#fff', awn: ['#3a6ea8', '#fff'], roof: '#cfe0f2', tall: 26, towerCol: '#bcd8f2', cta: 'Reception 🏢', kx: 7.8, kz: -0.7, ix: 6.5, iz: -2.6, keeper: { name: 'Receptionist Tara', line: 'Your desk is ready, boss! 💻', outfit: 4, hs: 0 } },
    { w: 16, d: 14, H: 5.2, id: 'temple', name: 'Shree Ganesh Mandir', emoji: '🛕', theme: 'temple', bg: '#ff9f43', fg: '#fff', awn: ['#ff9f43', '#fff3d6'], roof: '#ffcf8a', tall: 8, towerCol: '#ffb866', cta: 'Offer prayers 🙏', kx: -2.2, kz: -3.6, ix: -2.2, iz: -5.4, keeper: { name: 'Panditji', f: false, line: 'Ganpati Bappa Morya! 🙏', skin: '#c98f62', hair: '#6b6b6b' } },
  ]);
  // Rose garden + giant wheel plaza (whole blocks, no random buildings)
  buildPlazas();
  PLACES.forEach((p) => { if (p.id === 'office') p.sub = 'work'; });
}

function buildPlazas() {
  // blocks (3,0) and (4,0) behind the shops: a little park strip; block (4,1): the giant wheel
  const park = (i, j, z0off) => { const bx0 = xLines[i] + RWIDTH / 2 + 3, bx1 = xLines[i + 1] - RWIDTH / 2 - 3, bz0 = zLines[j] + RWIDTH / 2 + 3 + z0off, bz1 = zLines[j + 1] - RWIDTH / 2 - 3; const pg = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0, bz1 - bz0), new THREE.MeshLambertMaterial({ color: '#8fdc7c' })); pg.rotation.x = -Math.PI / 2; pg.position.set((bx0 + bx1) / 2, 0.17, (bz0 + bz1) / 2); pg.receiveShadow = true; G.scene.add(pg); return [bx0, bz0, bx1, bz1]; };
  const rects = [park(3, 0, 12.8), park(4, 0, 12.8), park(3, 1, 12.8), park(2, 0, 14.6), park(5, 0, 14.6)];
  // trees + benches on those lawns
  const tg = GRP(0, 0, 0, G.scene);
  rects.forEach((r, ri) => { for (let n = 0; n < 9; n++) { const x = r[0] + 3 + R() * (r[2] - r[0] - 6), z = r[1] + 3 + R() * (r[3] - r[1] - 6); CY(0.16, 0.2, 2.4, M('#7a5535'), x, 1.35, z, tg, true, 6); SP(1.4 + R() * 0.4, M(R() < 0.3 ? '#ffb3cf' : ['#5fb85a', '#6fc56a', '#4fa850'][n % 3]), x, 3.3, z, tg, true); colBox(x - 0.3, z - 0.3, x + 0.3, z + 0.3); } });
  // rose garden in front of the wheel
  const rg = rects[0]; for (let n = 0; n < 30; n++) { const x = rg[0] + 4 + R() * (rg[2] - rg[0] - 8), z = rg[1] + 4 + R() * (rg[3] - rg[1] - 8); SP(0.22, M(['#ff5d8f', '#ff8fb8', '#ffd0e0', '#fff'][n % 4]), x, 0.4, z, tg); SP(0.28, M('#4fa850'), x, 0.25, z, tg); }
  mergeStatic(tg);
  // ---- giant wheel ----
  const i = 4, j = 1, wx = (xLines[i] + xLines[i + 1]) / 2, wz = (zLines[j] + zLines[j + 1]) / 2, RR = 15, HUB = 18;
  const park2 = new THREE.Mesh(new THREE.PlaneGeometry(xLines[i + 1] - xLines[i] - RWIDTH - 6, zLines[j + 1] - zLines[j] - RWIDTH - 6), new THREE.MeshLambertMaterial({ color: '#8fdc7c' })); park2.rotation.x = -Math.PI / 2; park2.position.set(wx, 0.17, wz); park2.receiveShadow = true; G.scene.add(park2);
  const wg = GRP(wx, 0, wz, G.scene), wheel = GRP(0, HUB, 0, wg), white = M('#ffffff', { type: 'phong', shininess: 90 }), pink = M('#ff8fb8', { type: 'phong', shininess: 80 });
  [-1, 1].forEach((s) => { const rim = new THREE.Mesh(new THREE.TorusGeometry(RR, 0.22, 8, 56), white); rim.position.z = s * 2.0; wheel.add(rim); const rim2 = new THREE.Mesh(new THREE.TorusGeometry(RR * 0.62, 0.14, 8, 40), pink); rim2.position.z = s * 2.0; wheel.add(rim2); });
  const gond = [];
  for (let n = 0; n < 20; n++) {
    const a = (n / 20) * Math.PI * 2; [-1, 1].forEach((s) => { const sp2 = B(RR * 1.0, 0.1, 0.1, white, Math.cos(a) * RR / 2, Math.sin(a) * RR / 2, s * 2.0, wheel); sp2.rotation.z = a; });
    const pv = GRP(Math.cos(a) * RR, Math.sin(a) * RR, 0, wheel), gc = ['#ff8fb8', '#b69cf0', '#7fd8f0', '#ffd95a', '#8ee0a0'][n % 5]; RB(2.3, 1.7, 3.4, 0.25, M(gc, { type: 'phong', shininess: 70 }), 0, -1.3, 0, pv, true); B(2.1, 0.12, 3.2, M('#fff'), 0, -0.45, 0, pv); B(0.06, 0.9, 0.06, white, -0.6, -0.2, 0, pv); B(0.06, 0.9, 0.06, white, 0.6, -0.2, 0, pv); B(2.0, 0.9, 3.0, glass(), 0, -1.2, 0, pv); gond.push(pv);
  }
  CY(0.9, 0.9, 4.6, white, 0, 0, 0, wheel, true, 14).rotation.x = Math.PI / 2; SP(1.1, pink, 0, 0, 2.4, wheel); SP(1.1, pink, 0, 0, -2.4, wheel);
  [-1, 1].forEach((s) => { B(0.4, 19.3, 0.4, white, -3.5, 9, s * 3.2, wg, true).rotation.z = -0.371; B(0.4, 19.3, 0.4, white, 3.5, 9, s * 3.2, wg, true).rotation.z = 0.371; });
  B(14, 0.5, 8, M('#e9dccf'), 0, 0.3, 0, wg); colBox(wx - 5.5, wz - 4.5, wx + 5.5, wz + 4.5);
  const bulbMat = lampMat('#fff3c8', 0.6, 1.2), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), bulbMat, 80), o3 = new THREE.Object3D(); let bi2 = 0;
  for (let n = 0; n < 40; n++) { const a = (n / 40) * Math.PI * 2; [-1, 1].forEach((s) => { o3.position.set(Math.cos(a) * RR, Math.sin(a) * RR, s * 2.0); o3.updateMatrix(); bulbs.setMatrixAt(bi2++, o3.matrix); }); } wheel.add(bulbs);
  G.wheel = { g: wg, wheel, gond, x: wx, z: wz, hub: HUB, R: RR, spin: 0, speed: 0.06 };
  G.upd.push((dt) => { const W = G.wheel; W.spin += dt * W.speed; wheel.rotation.z = W.spin; gond.forEach((pv) => (pv.rotation.z = -W.spin)); });
  // ticket booth
  const bx = wx - 9, bz = wz + 6; B(2.6, 2.6, 2.2, M('#ffe3ef'), bx, 1.5, bz, G.scene, true); B(3.0, 0.2, 2.6, M('#ff8fb8'), bx, 2.9, bz, G.scene, true); colBox(bx - 1.3, bz - 1.1, bx + 1.3, bz + 1.1);
  addInteract({ x: bx + 2.2, z: bz, r: 2.6, label: () => 'Ride the Giant Wheel 🎡', act: () => G.shop && G.shop.wheel() });
  PLACES.push({ id: 'wheel', name: 'Giant Wheel', emoji: '🎡', x: bx + 2.2, z: bz, cat: 'fun', door: [bx + 2.2, bz] });
  // glowy bulbs at night come for free from CITY.update
}
