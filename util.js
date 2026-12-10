import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { THREE };

// Shared game state (one object everybody can reach)
export const G = {
  scene: null, renderer: null, camera: null,
  cols0: [], cols1: [], upd: [], interacts: [], lamps: [], roofs: [], seats: {},
  dark: 0, raining: false, view: 'third', t: 0,
  glowMats: [], lampMats: [], roofGroup: null, mobile: false,
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- "realistic" palette: while G.real is set, pastel candy colours are toned down to natural interior tones ----------
export function realify(c) {
  if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) return c;
  const r = parseInt(c.slice(1, 3), 16) / 255, g = parseInt(c.slice(3, 5), 16) / 255, b = parseInt(c.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; if (d < 0.001) return c;
  const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = ((h * 60) + 360) % 360;
  if (s < 0.16 || l < 0.22) return c; if (s > 0.9 && l > 0.45 && l < 0.66 && h > 165 && h < 205) return c;
  let H = h, S = s, L = l;
  if (h >= 295 || h < 18) { if (l >= 0.8) { H = 28; S = 0.3; L = l - 0.07; } else { H = 350; S = 0.34; L = l - 0.12; } }
  else if (h < 65) { if (!(l < 0.76 && s < 0.72 && h < 45)) { H = h < 45 ? h : 40; S = Math.min(s, 0.9) * 0.45; L = l - 0.02; } else S = s * 0.9; }
  else if (h < 170) { S = s * 0.5; L = l - 0.04; } else if (h < 255) { H = h < 205 ? 200 : h; S = s * 0.4; L = l - 0.05; } else { H = 255; S = 0.2; L = l - 0.06; }
  L = Math.max(0, Math.min(1, L)); const q = S * (1 - Math.abs(2 * L - 1)), x = q * (1 - Math.abs(((H / 60) % 2) - 1)), m = L - q / 2; const k = ((H / 60) | 0) % 6;
  const [R, Gc, Bc] = [[q, x, 0], [x, q, 0], [0, q, x], [0, x, q], [x, 0, q], [q, 0, x]][k];
  const hx = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0'); return '#' + hx(R) + hx(Gc) + hx(Bc);
}
const RZ = (c) => (G.real ? realify(c) : c);
// ---------- materials ----------
const cache = new Map();
export function M(color, o = {}) {
  if (G.real) color = realify(color);
  const k = color + JSON.stringify(o);
  let m = cache.get(k);
  if (m) return m;
  const { type = 'lambert', ...rest } = o;
  const C = type === 'phong' ? THREE.MeshPhongMaterial : type === 'basic' ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  m = new C({ color, ...rest });
  cache.set(k, m);
  return m;
}
export function MT(map, o = {}) { return new THREE.MeshLambertMaterial({ map, ...o }); }
export const glass = (color = '#cfeaff', op = 0.22) => M(color, { type: 'phong', transparent: true, opacity: op, shininess: 90, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide });
// emissive "lamp" material that brightens when it gets dark
export function lampMat(color, base = 0.25, gain = 1.2) {
  const m = new THREE.MeshBasicMaterial({ color });
  m.userData = { base: Math.max(base, 0.85), gain, col: new THREE.Color(color) };
  G.lampMats.push(m);
  return m;
}

// ---------- mesh helpers ----------
export function mk(geo, mat, x = 0, y = 0, z = 0, parent = null, cs = false) {
  const me = new THREE.Mesh(geo, mat);
  me.position.set(x, y, z);
  me.castShadow = !!cs;
  me.receiveShadow = true;
  if (parent) parent.add(me);
  return me;
}
export const B = (w, h, d, m, x, y, z, p, cs) => mk(new THREE.BoxGeometry(w, h, d), m, x, y, z, p, cs);
export const RB = (w, h, d, r, m, x, y, z, p, cs) =>
  mk(new RoundedBoxGeometry(w, h, d, 3, Math.max(0.004, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002))), m, x, y, z, p, cs);
export const CY = (rt, rb, h, m, x, y, z, p, cs, seg = 20) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p, cs);
export const SP = (r, m, x, y, z, p, cs, sx = 1, sy = 1, sz = 1, seg = 18) => {
  const me = mk(new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4)), m, x, y, z, p, cs);
  me.scale.set(sx, sy, sz); return me;
};
export const CAP = (r, len, m, x, y, z, p, cs) => mk(new THREE.CapsuleGeometry(r, len, 4, 10), m, x, y, z, p, cs);
export function PLN(w, d, m, x, y, z, p) {
  const me = mk(new THREE.PlaneGeometry(w, d), m, x, y, z, p, false);
  me.rotation.x = -Math.PI / 2; return me;
}
export function GRP(x = 0, y = 0, z = 0, parent = null) {
  const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g;
}

// ---------- collision ----------
export function colBox(x0, z0, x1, z1, lvl = 0) {
  const c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) };
  (lvl ? G.cols1 : G.cols0).push(c); return c;
}
export function colRect(cx, cz, w, d, lvl = 0) { return colBox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, lvl); }
export function colCirc(x, z, r, lvl = 0) { const c = { x, z, r }; (lvl ? G.cols1 : G.cols0).push(c); return c; }

function push(p, r, c) {
  if (c.off) return false;
  if (c.r !== undefined) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = r + c.r;
    if (d >= m) return false;
    if (d < 1e-5) { p.x += m; } else { p.x += dx / d * (m - d); p.z += dz / d * (m - d); if (Math.abs(dx) < 0.12) p.x += (dx >= 0 ? 1 : -1) * 0.03; } // head-on: slide round, never freeze
    return true;
  }
  const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1);
  const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x += dx / d * (r - d); p.z += dz / d * (r - d); }
  else {
    const l = p.x - c.x0, rr = c.x1 - p.x, t = p.z - c.z0, b = c.z1 - p.z, m = Math.min(l, rr, t, b);
    if (m === l) p.x = c.x0 - r; else if (m === rr) p.x = c.x1 + r; else if (m === t) p.z = c.z0 - r; else p.z = c.z1 + r;
  }
  return true;
}
export function resolve(p, r, lvl = 0, extra = null) {
  const list = lvl ? G.cols1 : G.cols0;
  for (let it = 0; it < 3; it++) {
    let moved = false;
    for (let i = 0; i < list.length; i++) moved = push(p, r, list[i]) || moved;
    if (extra) for (let i = 0; i < extra.length; i++) moved = push(p, r, extra[i]) || moved;
    if (!moved) break;
  }
}

// is a circle of radius r at (x,z) touching anything solid?
export function blockedAt(x, z, r = 0.3, lvl = 0) { const q = { x, z }; resolve(q, r, lvl); return Math.abs(q.x - x) + Math.abs(q.z - z) > 0.03; }
// can something of radius r walk the straight line A->B without touching a wall/furniture?
export function lineClear(ax, az, bx, bz, r = 0.3, lvl = 0) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.3)); for (let i = 1; i <= n; i++) { const k = i / n; if (blockedAt(ax + (bx - ax) * k, az + (bz - az) * k, r, lvl)) return false; } return true; }

// ---------- canvas textures ----------
export function ctex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}
export function rep(t, rx, ry) { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; }

export const TX = {
  wood(base = '#e2bd94', alt = '#d3a97c', seed = 3) {
    base = RZ(base); alt = RZ(alt);
    return ctex(512, 512, (g, w, h) => {
      const r = rng(seed); const n = 8, ph = h / n;
      for (let i = 0; i < n; i++) {
        let x = 0;
        while (x < w) {
          const len = 160 + r() * 200; g.fillStyle = r() < 0.5 ? base : alt; g.globalAlpha = 0.85 + r() * 0.15;
          g.fillRect(x, i * ph, len, ph); g.globalAlpha = 1;
          g.strokeStyle = 'rgba(90,55,30,0.25)'; g.lineWidth = 2; g.strokeRect(x, i * ph, len, ph);
          g.strokeStyle = 'rgba(120,80,50,0.12)'; g.lineWidth = 1;
          for (let k = 0; k < 3; k++) { g.beginPath(); const yy = i * ph + 6 + r() * (ph - 12); g.moveTo(x + 4, yy); g.lineTo(x + len - 4, yy + (r() - 0.5) * 3); g.stroke(); }
          x += len;
        }
      }
    });
  },
  checker(a = '#fff6e6', b = '#ffd7e0', n = 8) {
    a = RZ(a); b = RZ(b);
    return ctex(512, 512, (g, w, h) => {
      const s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
    });
  },
  tiles(base = '#f4fbfb', grout = '#cfe3e6', n = 4) {
    base = RZ(base); grout = RZ(grout);
    return ctex(512, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = grout; g.lineWidth = 4;
      const s = w / n; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    });
  },
  grass(seed = 5) {
    return ctex(512, 512, (g, w, h) => {
      const r = rng(seed); g.fillStyle = '#8fd07a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const x = r() * w, y = r() * h; g.fillStyle = ['#7cc368', '#9bdc86', '#85cb70', '#a6e48f'][(r() * 4) | 0]; g.globalAlpha = 0.5;
        g.fillRect(x, y, 3 + r() * 4, 3 + r() * 4);
      }
      g.globalAlpha = 1;
    });
  },
  stone(base = '#efe3da', seed = 9) {
    base = RZ(base);
    return ctex(512, 512, (g, w, h) => {
      const r = rng(seed); g.fillStyle = '#cdbfb3'; g.fillRect(0, 0, w, h);
      const rows = 8, rh = h / rows;
      for (let j = 0; j < rows; j++) {
        let x = -(r() * 60);
        while (x < w) {
          const bw = 70 + r() * 70; g.fillStyle = base; g.globalAlpha = 0.8 + r() * 0.2;
          g.beginPath(); g.roundRect(x + 3, j * rh + 3, bw - 6, rh - 6, 10); g.fill(); g.globalAlpha = 1; x += bw;
        }
      }
    });
  },
  carpet(c = '#ffd1dc') {
    c = RZ(c);
    return ctex(256, 256, (g, w, h) => {
      const r = rng(11); g.fillStyle = c; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.05)'; g.fillRect(r() * w, r() * h, 2, 2); }
    });
  },
  asphalt() {
    return ctex(256, 256, (g, w, h) => {
      const r = rng(21); g.fillStyle = '#6c7078'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? '#7d818a' : '#5c6068'; g.fillRect(r() * w, r() * h, 2, 2); }
    });
  },
  glow() {
    return ctex(64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
  },
  heart(color = '#ff5c8a') {
    return ctex(64, 64, (g) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(32, 56);
      g.bezierCurveTo(4, 36, 8, 8, 32, 20); g.bezierCurveTo(56, 8, 60, 36, 32, 56); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(21, 22, 5, 3, -0.6, 0, 7); g.fill();
    });
  },
};

// soft glow point-cloud (fairy lights, lamps)
export function glowPoints(positions, color = '#ffd9a0', size = 0.3, base = 0.55) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const m = new THREE.PointsMaterial({
    color, size, map: TX.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false,
  });
  m.userData = { base, size };
  G.glowMats.push(m);
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

// light sources that the lamp-pool can switch on near the player
export function addLamp(x, y, z, color = '#ffdca8', I = 22, dist = 11, room = '') {
  const l = { x, y, z, color: new THREE.Color(color), I, dist, room }; G.lamps.push(l); return l;
}
export function addRoof(x0, z0, x1, z1, y) { G.roofs.push([x0, z0, x1, z1, y]); }

export function addInteract(o) { G.interacts.push(o); return o; }

export { RoundedBoxGeometry };
