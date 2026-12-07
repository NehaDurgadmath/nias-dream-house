import { THREE, G, M, rng, lampMat, glowPoints, addLamp } from './util.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---- a pastel city south of the house (built the first time you go for a drive) ----
export const CITY = { B: 64, RW: 14, SW: 3, built: false };
export const RWIDTH = 14;
const B = CITY.B, RW = CITY.RW, SW = CITY.SW;
const IX = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5], JZ = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const GATE_I = 4;
export const xLines = IX.map((i) => 26 + B * i), zLines = JZ.map((j) => 66 + B * j);
const rb = { x0: xLines[0] - 30, x1: xLines[xLines.length - 1] + 30, z0: zLines[0] - 6, z1: zLines[zLines.length - 1] + 30 };
// the walkable / drivable world is bigger than the grid: hills to the west, blossom garden to the east, beach to the south
export const bounds = { x0: -470, x1: 570, z0: rb.z0, z1: 700 };
// blocks that places.js fills with its own shops
export const RESERVED = new Set(['3,0', '4,0', '3,1', '4,1', '5,0', '2,0']);

function facadeTex(lit) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const R = rng(lit ? 5 : 5);
  g.fillStyle = lit ? '#000' : '#f6f2ee'; g.fillRect(0, 0, 256, 256);
  const cols = 4, rows = 3, cw = 256 / cols, rh = 256 / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = k * cw + cw * 0.17, y = r * rh + rh * 0.2, w = cw * 0.66, h = rh * 0.56;
    if (!lit) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#b9dcf5'); gr.addColorStop(1, '#7fa8cf'); g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = '#ffffffaa'; g.fillRect(x + w / 2 - 1.5, y, 3, h); }
    else if (R() < 0.42) { g.fillStyle = R() < 0.8 ? '#ffd98a' : '#ffb7d5'; g.fillRect(x, y, w, h); }
    else R();
  }
  if (!lit) { g.fillStyle = '#00000014'; g.fillRect(0, 252, 256, 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildCity() {
  if (CITY.built) return CITY;
  const R = rng(777), root = new THREE.Group(); root.visible = false; G.scene.add(root); CITY.root = root;
  const pastel = ['#ffd3df', '#d9c8f5', '#cfeee6', '#fff0c0', '#cfe3fb', '#ffe0cc', '#f6a9c3', '#e8e4ff', '#d7f0c8'].map((c) => new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.25));
  // ground
  const gx0 = bounds.x0 - 260, gx1 = bounds.x1 + 260, gz0 = 58.6, gz1 = bounds.z1 + 260; const gnd = new THREE.Mesh(new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0), new THREE.MeshLambertMaterial({ color: '#86cf74', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); gnd.rotation.x = -Math.PI / 2; gnd.position.set((gx0 + gx1) / 2, 0.02, (gz0 + gz1) / 2); gnd.receiveShadow = true; root.add(gnd);
  // roads: non-overlapping pieces
  const road = [], inter = [];
  const quad = (x0, z0, x1, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; };
  xLines.forEach((x) => zLines.forEach((z) => road.push(quad(x - RW / 2, z - RW / 2, x + RW / 2, z + RW / 2, 0.05))));
  xLines.forEach((x) => { for (let j = 0; j < zLines.length - 1; j++) road.push(quad(x - RW / 2, zLines[j] + RW / 2, x + RW / 2, zLines[j + 1] - RW / 2, 0.05)); road.push(quad(x - RW / 2, zLines[zLines.length - 1] + RW / 2, x + RW / 2, rb.z1, 0.05)); });
  zLines.forEach((z) => { for (let i = 0; i < xLines.length - 1; i++) road.push(quad(xLines[i] + RW / 2, z - RW / 2, xLines[i + 1] - RW / 2, z + RW / 2, 0.05)); road.push(quad(rb.x0, z - RW / 2, xLines[0] - RW / 2, z + RW / 2, 0.05)); road.push(quad(xLines[xLines.length - 1] + RW / 2, z - RW / 2, rb.x1, z + RW / 2, 0.05)); });
  const rm = new THREE.Mesh(mergeGeometries(road.map((g) => { g.deleteAttribute('uv'); return g; })), new THREE.MeshLambertMaterial({ color: '#555864', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); rm.receiveShadow = true; root.add(rm);
  // lane markings + zebra crossings
  const dash = [], zeb = []; const dm = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  const dashAlong = (fixed, a0, a1, alongX) => { for (let t = a0; t < a1; t += 6) dash.push([alongX ? t : fixed, 0.07, alongX ? fixed : t, alongX]); };
  xLines.forEach((x) => { for (let j = 0; j < zLines.length - 1; j++) dashAlong(x, zLines[j] + RW / 2 + 5, zLines[j + 1] - RW / 2 - 4, false); });
  zLines.forEach((z) => { for (let i = 0; i < xLines.length - 1; i++) dashAlong(z, xLines[i] + RW / 2 + 5, xLines[i + 1] - RW / 2 - 4, true); });
  xLines.forEach((x) => zLines.forEach((z) => { for (let k = -2; k <= 2; k++) { const o = k * 2.4; [-1, 1].forEach((s) => { zeb.push([x + o, 0.07, z + s * (RW / 2 + 1.4), false]); zeb.push([x + s * (RW / 2 + 1.4), 0.07, z + o, true]); }); } }));
  const mkInst = (list, geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((d, i) => { dm.compose(new THREE.Vector3(d[0], d[1], d[2]), d[3] ? qy : q0, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, dm); }); root.add(im); return im; };
  mkInst(dash, new THREE.BoxGeometry(0.22, 0.012, 2.6).rotateY(Math.PI / 2 * 0).translate(0, 0, 0), new THREE.MeshBasicMaterial({ color: '#f6efd0', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  mkInst(zeb, new THREE.BoxGeometry(0.9, 0.012, 3.2), new THREE.MeshBasicMaterial({ color: '#f4f4f4', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  // blocks: raised sidewalk slab, parks and buildings
  const sideG = [], topG = [], slabs = [], parkG = [], rects = {}; const trees = [];
  const facade = new THREE.MeshLambertMaterial({ map: facadeTex(false), vertexColors: true, emissive: '#ffffff', emissiveMap: facadeTex(true), emissiveIntensity: 0 });
  const topM = new THREE.MeshLambertMaterial({ vertexColors: true });
  const addB = (x0, z0, x1, z1, h, col, tall) => {
    const w = x1 - x0, d = z1 - z0; const g = new THREE.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, h / 2 + 0.15, (z0 + z1) / 2);
    const uv = g.attributes.uv, ou = R(), ov = R(); for (let f = 0; f < 6; f++) { const su = (f < 2 ? d : w) / 10, sv = h / 9; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov); } }
    const cl = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < g.attributes.position.count; i++) { cl[i * 3] = col.r; cl[i * 3 + 1] = col.g; cl[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const idx = Array.from(g.index.array); const s = g.clone(), t = g.clone(); s.setIndex(idx.slice(0, 12).concat(idx.slice(24))); t.setIndex(idx.slice(12, 18));
    const tc = new THREE.Color(col).multiplyScalar(0.92); const tcl = t.attributes.color; for (let i = 0; i < tcl.count; i++) tcl.setXYZ(i, tc.r, tc.g, tc.b);
    sideG.push(s); topG.push(t); return [x0, z0, x1, z1];
  };
  for (let i = 0; i < xLines.length - 1; i++) for (let j = 0; j < zLines.length - 1; j++) {
    const bx0 = xLines[i] + RW / 2, bx1 = xLines[i + 1] - RW / 2, bz0 = zLines[j] + RW / 2, bz1 = zLines[j + 1] - RW / 2;
    const sg = new THREE.BoxGeometry(bx1 - bx0, 0.15, bz1 - bz0); sg.translate((bx0 + bx1) / 2, 0.075, (bz0 + bz1) / 2); slabs.push(sg);
    const lx0 = bx0 + SW, lx1 = bx1 - SW, lz0 = bz0 + SW, lz1 = bz1 - SW, key = i + ',' + j; rects[key] = [];
    if (RESERVED.has(key)) continue;
    const cdist = Math.hypot((i - 4.5) * 0.7, (j - 3.5) * 1.1), park = (i * 7 + j * 3) % 9 === 4 || (i + j) % 11 === 5;
    if (park) {
      const pg = new THREE.PlaneGeometry(lx1 - lx0, lz1 - lz0); pg.rotateX(-Math.PI / 2); pg.translate((lx0 + lx1) / 2, 0.16, (lz0 + lz1) / 2); parkG.push(pg);
      for (let k = 0; k < 22; k++) trees.push([lx0 + 3 + R() * (lx1 - lx0 - 6), lz0 + 3 + R() * (lz1 - lz0 - 6), 0.9 + R() * 0.7, R() < 0.35]);
      continue;
    }
    const mode = R(); const gap = 2.2; const cells = [];
    if (mode < 0.3) cells.push([lx0 + 1, lz0 + 1, lx1 - 1, lz1 - 1]);
    else if (mode < 0.6) { const m = (lx0 + lx1) / 2; cells.push([lx0 + 1, lz0 + 1, m - gap / 2, lz1 - 1], [m + gap / 2, lz0 + 1, lx1 - 1, lz1 - 1]); }
    else { const mx = (lx0 + lx1) / 2, mz = (lz0 + lz1) / 2; cells.push([lx0 + 1, lz0 + 1, mx - gap / 2, mz - gap / 2], [mx + gap / 2, lz0 + 1, lx1 - 1, mz - gap / 2], [lx0 + 1, mz + gap / 2, mx - gap / 2, lz1 - 1], [mx + gap / 2, mz + gap / 2, lx1 - 1, lz1 - 1]); }
    cells.forEach((c) => { const h = 9 + Math.pow(R(), 1.8) * (90 - cdist * 8); addB(c[0], c[1], c[2], c[3], Math.max(9, h), pastel[(R() * pastel.length) | 0]); rects[key].push(c); });
  }
  const sideMesh = new THREE.Mesh(mergeGeometries(sideG), facade); const topMesh = new THREE.Mesh(mergeGeometries(topG), topM); sideMesh.castShadow = topMesh.castShadow = true; sideMesh.receiveShadow = true; root.add(sideMesh, topMesh); CITY.facade = facade;
  root.add(new THREE.Mesh(mergeGeometries(slabs), new THREE.MeshLambertMaterial({ color: '#eee6df' })));
  if (parkG.length) root.add(new THREE.Mesh(mergeGeometries(parkG), new THREE.MeshLambertMaterial({ color: '#7fd16f' })));
  CITY.rects = rects;
  // street trees (instanced) + lamps
  const side = 'xz';
  xLines.forEach((x) => { for (let z = zLines[0] + RW; z < rb.z1; z += 13) { if (zLines.some((l) => Math.abs(z - l) < RW / 2 + 3)) continue; [-1, 1].forEach((s) => trees.push([x + s * (RW / 2 + 1.6), z, 0.8 + R() * 0.4, R() < 0.25])); } });
  zLines.forEach((z) => { for (let x = rb.x0 + 8; x < rb.x1; x += 13) { if (xLines.some((l) => Math.abs(x - l) < RW / 2 + 3)) continue; [-1, 1].forEach((s) => trees.push([x, z + s * (RW / 2 + 1.6), 0.8 + R() * 0.4, R() < 0.25])); } });
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 2.4, 6), new THREE.MeshLambertMaterial({ color: '#7a5535' }), trees.length), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.35, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), trees.length);
  const gr = ['#5fb85a', '#6fc56a', '#4fa850', '#7bd076'].map((c) => new THREE.Color(c)), pk = ['#ffb3cf', '#ff9ec5', '#ffd0e0'].map((c) => new THREE.Color(c)); const o3 = new THREE.Object3D();
  trees.forEach((t, i) => { o3.position.set(t[0], 1.3 + 0.15, t[1]); o3.scale.set(0.8 * t[2], t[2], 0.8 * t[2]); o3.rotation.set(0, 0, 0); o3.updateMatrix(); trunk.setMatrixAt(i, o3.matrix); o3.position.y = (2.3 + 0.9 * t[2]) + 0.15; o3.scale.set(t[2], t[2] * 0.9, t[2]); o3.updateMatrix(); crown.setMatrixAt(i, o3.matrix); crown.setColorAt(i, t[3] ? pk[i % 3] : gr[i % 4]); });
  root.add(trunk, crown); CITY.trees = trees; CITY.tb = {}; trees.forEach((t) => { const k = Math.floor(t[0] / 12) + ',' + Math.floor(t[1] / 12); (CITY.tb[k] = CITY.tb[k] || []).push(t); });
  const lamps = []; const lampMs = [];
  xLines.forEach((x) => { for (let z = zLines[0] + 20; z < rb.z1; z += 34) { if (zLines.some((l) => Math.abs(z - l) < RW / 2 + 2)) continue; lamps.push([x + (Math.floor(z / 34) % 2 ? 1 : -1) * (RW / 2 + 0.6), z]); } });
  zLines.forEach((z) => { for (let x = rb.x0 + 20; x < rb.x1; x += 34) { if (xLines.some((l) => Math.abs(x - l) < RW / 2 + 2)) continue; lamps.push([x, z + (Math.floor(x / 34) % 2 ? 1 : -1) * (RW / 2 + 0.6)]); } });
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 6, 6), new THREE.MeshLambertMaterial({ color: '#4a4f5a' }), lamps.length), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 8, 6), lampMat('#ffe9b8', 0.25, 1.0), lamps.length);
  const gp = []; lamps.forEach((l, i) => { o3.position.set(l[0], 3.15, l[1]); o3.scale.set(1, 1, 1); o3.updateMatrix(); pole.setMatrixAt(i, o3.matrix); o3.position.y = 6.2; o3.updateMatrix(); head.setMatrixAt(i, o3.matrix); gp.push(l[0], 6.2, l[1]); });
  root.add(pole, head, glowPoints(gp, '#ffd9a0', 4.2, 0.0)); CITY.lamps = lamps; lamps.forEach((l) => addLamp(l[0], 6.1, l[1], '#ffe2b0', 16, 15, 'street'));
  CITY.update = (dark) => { facade.emissiveIntensity = Math.max(0, Math.min(1, (dark - 0.2) * 1.5)); };
  CITY.built = true; return CITY;
}
// push a circle out of the buildings near it; returns true when it hit something
export function cityCollide(p, r) {
  const i = Math.floor((p.x - xLines[0]) / B), j = Math.floor((p.z - zLines[0]) / B); let hit = false;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const L = CITY.rects[a + ',' + b]; if (!L) continue;
    for (const c of L) {
      const nx = Math.max(c[0], Math.min(p.x, c[2])), nz = Math.max(c[1], Math.min(p.z, c[3])), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d < r) { hit = true; if (d < 1e-4) { p.x = c[0] - r; } else { p.x += dx / d * (r - d); p.z += dz / d * (r - d); } }
    }
  }
  const tx = Math.floor(p.x / 12), tz = Math.floor(p.z / 12);
  for (let a = tx - 1; a <= tx + 1; a++) for (let b = tz - 1; b <= tz + 1; b++) {
    const L = CITY.tb[a + ',' + b]; if (!L) continue;
    for (const t of L) { const dx = p.x - t[0], dz = p.z - t[1], d = Math.hypot(dx, dz), rr = r + 0.3; if (d < rr && d > 1e-4) { hit = true; p.x += dx / d * (rr - d); p.z += dz / d * (rr - d); } }
  }
  p.x = Math.max(bounds.x0, Math.min(bounds.x1, p.x)); p.z = Math.max(bounds.z0, Math.min(bounds.z1, p.z)); return hit;
}
