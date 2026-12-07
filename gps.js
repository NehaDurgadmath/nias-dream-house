import { THREE, G, clamp } from './util.js';
import { PLACES } from './places.js';
import { TR } from './traffic.js';
import { bounds, xLines, zLines, RWIDTH } from './city.js';
import { sfx } from './sfx.js';

// ---- GPS: pick a place on the phone map → pink beam + arrow + little heading-up minimap ----
export const HOME = { id: 'home', name: 'Home 🏡 (Nia’s Dream House)', emoji: '🏡', x: 26, z: 58.5, cat: 'home' };
export const allPlaces = () => [HOME, ...PLACES.filter((p) => p.cat !== 'hidden')];
export const findPlace = (id) => allPlaces().find((p) => p.id === id);

const CSS = `
#gps{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:9px;padding:6px 8px 6px 12px;background:var(--glass);border:1.5px solid var(--line);border-radius:22px;font-weight:700;font-size:13.5px;box-shadow:0 6px 18px rgba(255,90,150,.25);backdrop-filter:blur(8px);max-width:calc(100vw - 24px)}
#gps.on{display:flex}
#gps .ar{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#ff8fb8,#ff5c8f);display:flex;align-items:center;justify-content:center;color:#fff;font-size:17px;transition:transform .12s linear;flex:none}
#gps small{display:block;font-size:11px;opacity:.7;font-weight:600}
#gps button{font:inherit;border:0;background:rgba(255,255,255,.7);border-radius:12px;padding:3px 9px;cursor:pointer;color:var(--ink);font-weight:700}
#mini{position:fixed;left:12px;bottom:max(14px,env(safe-area-inset-bottom));z-index:6;width:132px;height:132px;border-radius:50%;border:3px solid #fff;box-shadow:0 6px 18px rgba(80,30,60,.35);display:none;background:#cfe8d4;pointer-events:none}
#mini.on{display:block}
body.touch #mini{width:98px;height:98px;bottom:auto;top:max(240px,calc(env(safe-area-inset-top) + 236px));left:auto;right:10px}
body.touch #gps{top:auto;bottom:max(200px,calc(env(safe-area-inset-bottom) + 196px));left:50%}
body.scene:not(.driving) #mini,body.scene:not(.driving) #gps{display:none}
body.driving #mini{bottom:max(14px,env(safe-area-inset-bottom))}
body.touch.driving #mini{top:auto;bottom:max(100px,calc(env(safe-area-inset-bottom) + 92px));right:10px}
`;

export function initGPS() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const pill = document.createElement('div'); pill.id = 'gps'; pill.innerHTML = '<div class="ar">➤</div><div><span class="nm"></span><small class="ds"></small></div><button>✕</button>'; document.body.appendChild(pill);
  const mini = document.createElement('canvas'); mini.id = 'mini'; mini.width = mini.height = G.mobile ? 196 : 264; document.body.appendChild(mini);
  const ar = pill.querySelector('.ar'), nm = pill.querySelector('.nm'), ds = pill.querySelector('.ds'), mg = mini.getContext('2d');
  // beacon
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,120,180,0)'); gr.addColorStop(0.5, 'rgba(255,120,180,0.55)'); gr.addColorStop(1, 'rgba(255,200,230,0.95)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 160, 18, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.4, 36), new THREE.MeshBasicMaterial({ color: '#ff7eb6', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.rotation.x = -Math.PI / 2; beam.visible = ring.visible = false; beam.frustumCulled = ring.frustumCulled = false; G.scene.add(beam, ring);

  G.allPlaces = allPlaces; G.findPlace = findPlace;
  const GP = G.gps = { id: null, pl: null, set, clear, arrived: [], fire: (pl, drv) => GP.arrived.forEach((f) => f(pl, drv)) };
  function set(id) { const pl = typeof id === 'string' ? findPlace(id) : id; if (!pl) return; GP.id = pl.id; GP.pl = pl; GP.t = 0; nm.textContent = pl.emoji + ' ' + pl.name.replace(/ 🏡.*/, ''); pill.classList.add('on'); beam.visible = ring.visible = true; beam.position.set(pl.x, 80, pl.z); ring.position.set(pl.x, 0.2, pl.z); sfx('chime'); }
  function clear() { GP.id = null; GP.pl = null; pill.classList.remove('on'); beam.visible = ring.visible = false; }
  pill.querySelector('button').onclick = () => { clear(); sfx('click'); G.toast('GPS off', 1400); };
  pill.addEventListener('pointerdown', (e) => e.stopPropagation());

  const who = () => (TR.me && G.cs && G.cs.kind === 'drive' ? { x: TR.me.x, z: TR.me.z, yaw: TR.me.phi, drv: true } : { x: G.player.x, z: G.player.z, yaw: G.cam ? (G.view === 'top' ? Math.PI : G.cam.yaw) : Math.PI });
  const MR = 105; // metres shown from the middle to the edge
  let mt = 0;
  G.upd.push((dt, t) => {
    if (!G.started) return; const w = who();
    // ---- pill + arrival
    if (GP.pl) {
      const dx = GP.pl.x - w.x, dz = GP.pl.z - w.z, d = Math.hypot(dx, dz); GP.t += dt;
      ar.style.transform = 'rotate(' + ((w.yaw - Math.atan2(dx, dz)) * 180 / Math.PI - 90).toFixed(1) + 'deg)';
      ds.textContent = d < 1000 ? Math.round(d) + ' m away' : (d / 1000).toFixed(1) + ' km away';
      const s = 1 + Math.sin(t * 4) * 0.08; ring.scale.set(s, s, 1); beam.material.opacity = 0.75 + Math.sin(t * 3) * 0.2;
      if (d < (w.drv ? 14 : 6) && GP.t > 1) { const pl = GP.pl; clear(); G.toast(w.drv ? '🎉 You’ve arrived at ' + pl.name + '! Tap “Park” to get out' : '🎉 You’ve arrived at ' + pl.name + '!', 3600); sfx('ding'); GP.last = pl; GP.fire(pl, w.drv); }
    }
    // ---- minimap
    const show = (G.player.z > 36 || w.drv || GP.pl) && !G.shopOpen && !(G.cs && !w.drv);
    mini.classList.toggle('on', !!show); if (!show) return; mt -= dt; if (mt > 0) return; mt = 0.05;
    const W = mini.width, S = W / 2 / MR; mg.clearRect(0, 0, W, W); mg.save(); mg.beginPath(); mg.arc(W / 2, W / 2, W / 2, 0, 7); mg.clip(); mg.fillStyle = '#bfe3cb'; mg.fillRect(0, 0, W, W);
    mg.translate(W / 2, W / 2); mg.rotate(w.yaw - Math.PI); mg.scale(S, S); mg.translate(-w.x, -w.z);
    // sea / sand / hills / blossom
    mg.fillStyle = '#9ed8f0'; mg.fillRect(bounds.x0 - 300, 640, 1700, 900); mg.fillStyle = '#f3e3b8'; mg.fillRect(bounds.x0 - 300, 612, 1700, 30);
    mg.fillStyle = '#d9c8f2'; mg.fillRect(bounds.x0 - 300, 120, 245, 420); mg.fillStyle = '#ffd3e3'; mg.fillRect(400, 120, 300, 200);
    mg.fillStyle = '#7e8494'; const rw = RWIDTH; xLines.forEach((x) => mg.fillRect(x - rw / 2, 60, rw, 560)); zLines.forEach((z) => mg.fillRect(xLines[0] - 7, z - rw / 2, xLines[xLines.length - 1] - xLines[0] + 14, rw));
    mg.fillStyle = '#ffd5e5'; mg.fillRect(2, 4, 48, 52);
    // places
    mg.font = '15px system-ui,"Apple Color Emoji","Segoe UI Emoji"'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    allPlaces().forEach((p) => { const dx = p.x - w.x, dz = p.z - w.z; if (dx * dx + dz * dz > (MR * 1.5) ** 2) return; mg.save(); mg.translate(p.x, p.z); mg.rotate(-(w.yaw - Math.PI)); mg.scale(1 / S, 1 / S); mg.fillText(p.emoji, 0, 0); mg.restore(); });
    // gps line
    if (GP.pl) { mg.strokeStyle = '#ff3d6e'; mg.lineWidth = 3 / S; mg.setLineDash([10 / S, 7 / S]); mg.beginPath(); mg.moveTo(w.x, w.z); mg.lineTo(GP.pl.x, GP.pl.z); mg.stroke(); mg.setLineDash([]); }
    // traffic dots
    if (TR.cars) { mg.fillStyle = '#6b5cff'; TR.cars.forEach((c) => { const dx = c.x - w.x, dz = c.z - w.z; if (dx * dx + dz * dz < MR * MR * 2) mg.fillRect(c.x - 1.4, c.z - 1.4, 2.8, 2.8); }); }
    mg.restore();
    // me (always the middle, pointing up)
    mg.save(); mg.translate(W / 2, W / 2); mg.fillStyle = '#2f7bff'; mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(0, -10); mg.lineTo(8, 9); mg.lineTo(0, 4); mg.lineTo(-8, 9); mg.closePath(); mg.fill(); mg.stroke(); mg.restore();
    if (GP.pl) { const dx = GP.pl.x - w.x, dz = GP.pl.z - w.z, d = Math.hypot(dx, dz); if (d > MR * 0.92) { const b = w.yaw - Math.atan2(dx, dz), r = W / 2 - 12; mg.fillStyle = '#ff3d6e'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.beginPath(); mg.arc(W / 2 + Math.sin(b) * r, W / 2 - Math.cos(b) * r, 7, 0, 7); mg.fill(); mg.stroke(); } }
  });
}
