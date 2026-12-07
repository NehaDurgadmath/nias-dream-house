import { THREE, G, TX, clamp, lerp, rng, damp } from './util.js';

const C = (h) => new THREE.Color(h);
const PRESETS = {
  day: { top: C('#4f9fe8'), mid: C('#8fcdf5'), bot: C('#dff3fc'), sun: [0.28, 1.05, 0.72], sunCol: C('#fff2d6'), sunI: 2.7, hemiS: C('#cfe8ff'), hemiG: C('#e6d8c8'), hemiI: 1.45, fog: C('#c6e6f7'), fogN: 70, fogF: 260, cloud: C('#ffffff'), cloudO: 0.95, stars: 0, dark: 0, rain: 0, discI: 1, moonI: 0, exp: 1.0 },
  sunrise: { top: C('#7aa4e6'), mid: C('#ffbfa0'), bot: C('#ffe0b8'), sun: [1.0, 0.16, 0.35], sunCol: C('#ffb98a'), sunI: 2.0, hemiS: C('#ffd9c9'), hemiG: C('#d8c4b0'), hemiI: 1.05, fog: C('#ffd2bd'), fogN: 50, fogF: 230, cloud: C('#ffc1c8'), cloudO: 0.9, stars: 0.15, dark: 0.3, rain: 0, discI: 1, moonI: 0, exp: 1.0 },
  sunset: { top: C('#6a64c4'), mid: C('#ff8f7a'), bot: C('#ffc27a'), sun: [-1.0, 0.13, 0.4], sunCol: C('#ff9a5c'), sunI: 2.1, hemiS: C('#ffc6b4'), hemiG: C('#c8a8a0'), hemiI: 1.0, fog: C('#ffb497'), fogN: 50, fogF: 230, cloud: C('#ffa18c'), cloudO: 0.9, stars: 0.2, dark: 0.45, rain: 0, discI: 1, moonI: 0, exp: 1.0 },
  night: { top: C('#0b1130'), mid: C('#1b2552'), bot: C('#33407a'), sun: [-0.4, 0.8, 0.6], sunCol: C('#9db8ff'), sunI: 0.55, hemiS: C('#3a4a8a'), hemiG: C('#1c2542'), hemiI: 0.7, fog: C('#141c3c'), fogN: 40, fogF: 200, cloud: C('#3c4778'), cloudO: 0.4, stars: 1, dark: 1, rain: 0, discI: 0, moonI: 1, exp: 1.0 },
  rain: { top: C('#6c7a8c'), mid: C('#8b97a6'), bot: C('#aab4bf'), sun: [0.2, 1.0, 0.3], sunCol: C('#cdd7e3'), sunI: 0.5, hemiS: C('#a7b4c4'), hemiG: C('#a8a8a8'), hemiI: 1.05, fog: C('#97a3b0'), fogN: 25, fogF: 140, cloud: C('#6f7a88'), cloudO: 0.97, stars: 0, dark: 0.7, rain: 1, discI: 0, moonI: 0, exp: 1.0 },
};
export const SKY_NAMES = Object.keys(PRESETS);

export function buildSky() {
  const S = G.scene, R = rng(5);
  // ---- lights ----
  const sun = new THREE.DirectionalLight('#fff', 2.5); sun.castShadow = true;
  const ss = G.mobile ? 1024 : 2048; sun.shadow.mapSize.set(ss, ss);
  const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 220;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2;
  S.add(sun); S.add(sun.target);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1.4); S.add(hemi);
  G.sun = sun; G.hemi = hemi;
  // ---- sky dome ----
  const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, moonDir: { value: new THREE.Vector3(-0.4, 0.8, 0.6).normalize() }, discI: { value: 1 }, moonI: { value: 0 }, uLin: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 top,mid,bot,sunDir,sunCol,moonDir; uniform float discI,moonI,uLin;
      void main(){ vec3 d = normalize(vP); float h = d.y;
        vec3 c = mix(bot, mid, smoothstep(-0.15, 0.12, h)); c = mix(c, top, smoothstep(0.08, 0.7, h));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c += sunCol * (pow(s, 1200.0) * 3.0 * discI + pow(s, 14.0) * 0.28 + pow(s, 3.0) * 0.12);
        float m = dot(d, moonDir);
        c += vec3(0.92,0.95,1.0) * smoothstep(0.9988, 0.9992, m) * moonI + vec3(0.5,0.6,0.9) * pow(max(m,0.0), 60.0) * 0.18 * moonI;
        c = mix(c, pow(max(c, vec3(0.0)), vec3(2.2)), uLin);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; S.add(dome); G.dome = dome;
  // ---- stars ----
  const sp = []; for (let i = 0; i < 1600; i++) { const a = R() * 6.283, b = Math.acos(R() * 0.98 + 0.02); const r = 700; sp.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  stars.frustumCulled = false; S.add(stars);
  // ---- clouds ----
  const ct = TX.glow(); const cloudTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    const puffs = [[70, 78, 38], [110, 62, 46], [150, 72, 42], [188, 82, 30], [96, 86, 30], [140, 88, 30]];
    puffs.forEach(([x, y, r]) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const clouds = [];
  for (let i = 0; i < 22; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
    const sp2 = new THREE.Sprite(m); const a = R() * 6.283, d = 250 + R() * 350; const sz = 150 + R() * 160;
    sp2.scale.set(sz, sz * 0.5, 1); sp2.position.set(Math.cos(a) * d, 70 + R() * 80, Math.sin(a) * d); sp2.renderOrder = -5; S.add(sp2); clouds.push({ sp: sp2, a, d, v: 0.002 + R() * 0.004, y: sp2.position.y, m });
  }
  // ---- rain ----
  const NR = G.mobile ? 1800 : 3600, pos = new Float32Array(NR * 6), off = new Float32Array(NR * 6), end = new Float32Array(NR * 2);
  for (let i = 0; i < NR; i++) { const x = R() * 36, y = R() * 24, z = R() * 36; for (let k = 0; k < 2; k++) { off[(i * 2 + k) * 3] = x; off[(i * 2 + k) * 3 + 1] = y; off[(i * 2 + k) * 3 + 2] = z; end[i * 2 + k] = k; } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('aOff', new THREE.BufferAttribute(off, 3)); rg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const roofArr = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, -1));
  const rm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 }, cam: { value: new THREE.Vector3() }, roofs: { value: roofArr }, roofY: { value: new Float32Array(10) }, op: { value: 0 }, col: { value: new THREE.Color('#dfeaff') } },
    vertexShader: `attribute vec3 aOff; attribute float aEnd; uniform float time; uniform vec3 cam; uniform vec4 roofs[10]; uniform float roofY[10]; varying float vA;
      void main(){ vec3 p; p.x = cam.x + mod(aOff.x - cam.x + 18.0, 36.0) - 18.0; p.z = cam.z + mod(aOff.z - cam.z + 18.0, 36.0) - 18.0;
        p.y = mod(aOff.y - time * 15.0, 24.0); p.x += p.y * 0.1;
        if (aEnd > 0.5) { p.y += 0.7; p.x += 0.07; }
        vA = 1.0; for (int i = 0; i < 10; i++) { if (roofs[i].w > 0.0 && p.x > roofs[i].x && p.x < roofs[i].y && p.z > roofs[i].z && p.z < roofs[i].w && p.y < roofY[i]) vA = 0.0; }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float op; uniform vec3 col; varying float vA; void main(){ if (vA < 0.5) discard; gl_FragColor = vec4(col, op); }',
  });
  const rain = new THREE.LineSegments(rg, rm); rain.frustumCulled = false; rain.renderOrder = 5; S.add(rain);
  // upload roofs to uniforms
  G.roofsToUniform = () => {
    G.roofs.slice(0, 10).forEach((r, i) => { roofArr[i].set(r[0], r[2], r[1], r[3] + 0.0001); rm.uniforms.roofY.value[i] = r[4]; });
  };
  // ---- lamp pool ----
  const POOL = G.mobile ? 4 : 6, pool = [];
  for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight('#ffdca8', 0, 10, 2); S.add(l); pool.push({ l, src: null, cur: 0, tgt: 0 }); }
  let rankT = 0;

  // ---- state ----
  const cur = { top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Vector3(), sunCol: new THREE.Color(), sunI: 1, hemiS: new THREE.Color(), hemiG: new THREE.Color(), hemiI: 1, fog: new THREE.Color(), fogN: 60, fogF: 240, cloud: new THREE.Color(), cloudO: 1, stars: 0, dark: 0, rain: 0, discI: 1, moonI: 0 };
  let name = 'day', tgt = PRESETS.day;
  S.fog = new THREE.Fog('#c6e6f7', 60, 240);
  G.setSky = (n, snap = false) => {
    if (!PRESETS[n]) return; name = n; tgt = PRESETS[n]; G.skyName = n; G.raining = n === 'rain';
    if (snap) { cur.top.copy(tgt.top); cur.mid.copy(tgt.mid); cur.bot.copy(tgt.bot); cur.sun.set(...tgt.sun).normalize(); cur.sunCol.copy(tgt.sunCol); cur.sunI = tgt.sunI; cur.hemiS.copy(tgt.hemiS); cur.hemiG.copy(tgt.hemiG); cur.hemiI = tgt.hemiI; cur.fog.copy(tgt.fog); cur.fogN = tgt.fogN; cur.fogF = tgt.fogF; cur.cloud.copy(tgt.cloud); cur.cloudO = tgt.cloudO; cur.stars = tgt.stars; cur.dark = tgt.dark; cur.rain = tgt.rain; cur.discI = tgt.discI; cur.moonI = tgt.moonI; }
    G.onSky && G.onSky(n);
  };
  G.setSky('day', true);
  let flash = 0, nextFlash = 12;
  const tmpV = new THREE.Vector3(), tc = new THREE.Color();
  G.skyUpdate = (dt, t, camPos, focus) => {
    const k = 1 - Math.exp(-1.4 * dt);
    cur.top.lerp(tgt.top, k); cur.mid.lerp(tgt.mid, k); cur.bot.lerp(tgt.bot, k);
    tmpV.set(...tgt.sun).normalize(); cur.sun.lerp(tmpV, k).normalize();
    cur.sunCol.lerp(tgt.sunCol, k); cur.sunI = lerp(cur.sunI, tgt.sunI, k); cur.hemiS.lerp(tgt.hemiS, k); cur.hemiG.lerp(tgt.hemiG, k); cur.hemiI = lerp(cur.hemiI, tgt.hemiI, k);
    cur.fog.lerp(tgt.fog, k); cur.fogN = lerp(cur.fogN, tgt.fogN, k); cur.fogF = lerp(cur.fogF, tgt.fogF, k);
    cur.cloud.lerp(tgt.cloud, k); cur.cloudO = lerp(cur.cloudO, tgt.cloudO, k); cur.stars = lerp(cur.stars, tgt.stars, k); cur.dark = lerp(cur.dark, tgt.dark, k);
    cur.rain = lerp(cur.rain, tgt.rain, 1 - Math.exp(-0.9 * dt)); cur.discI = lerp(cur.discI, tgt.discI, k); cur.moonI = lerp(cur.moonI, tgt.moonI, k);
    G.dark = cur.dark; G.rainAmt = cur.rain;
    // lightning
    if (name === 'rain') { nextFlash -= dt; if (nextFlash <= 0) { flash = 1; nextFlash = 14 + Math.random() * 24; G.thunder && setTimeout(() => G.thunder(), 500 + Math.random() * 1500); } }
    flash = Math.max(0, flash - dt * 2.5); const fl = flash > 0.5 ? flash : flash * 0.3;
    const u = dome.material.uniforms; u.top.value.copy(cur.top).lerp(tc.set('#fff'), fl * 0.5); u.mid.value.copy(cur.mid).lerp(tc.set('#fff'), fl * 0.5); u.bot.value.copy(cur.bot).lerp(tc.set('#fff'), fl * 0.4); u.sunDir.value.copy(cur.sun); u.sunCol.value.copy(cur.sunCol); u.discI.value = cur.discI; u.moonI.value = cur.moonI;
    dome.position.copy(camPos);
    // sun light follows the focus point
    sun.position.set(focus.x + cur.sun.x * 90, focus.y + cur.sun.y * 90, focus.z + cur.sun.z * 90); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    sun.color.copy(cur.sunCol); sun.intensity = cur.sunI * (1 - cur.rain * 0.5);
    sun.castShadow = cur.sunI > 0.6 && cur.rain < 0.5; if (name === 'night') sun.castShadow = true;
    hemi.color.copy(cur.hemiS).lerp(tc.set('#fff'), fl * 0.5); hemi.groundColor.copy(cur.hemiG); hemi.intensity = cur.hemiI + fl * 1.5;
    S.fog.color.copy(cur.fog); S.fog.near = cur.fogN; S.fog.far = cur.fogF;
    stars.material.opacity = cur.stars; stars.position.copy(camPos); stars.visible = cur.stars > 0.01;
    clouds.forEach(c => { c.a += c.v * dt * 0.1; c.sp.position.set(camPos.x + Math.cos(c.a) * c.d, c.y, camPos.z + Math.sin(c.a) * c.d); c.m.color.copy(cur.cloud); c.m.opacity = cur.cloudO * 0.9; });
    rm.uniforms.time.value = t; rm.uniforms.cam.value.copy(camPos); rm.uniforms.op.value = 0.38 * cur.rain; rain.visible = cur.rain > 0.02;
    // lamp factor for emissive things
    const gl = clamp(0.12 + cur.dark * 0.95, 0, 1);
    G.glowMats.forEach(m => { m.opacity = clamp(m.userData.base + cur.dark * (1 - m.userData.base), 0, 1) * (G.glowBoost || 1); });
    G.lampMats.forEach(m => { const f = m.userData.base + m.userData.gain * cur.dark; m.color.copy(m.userData.col).multiplyScalar(clamp(f, 0.35, 2.0)); });
    // lamp pool
    rankT -= dt;
    const P = G.player, px = P ? P.x : 26, pz = P ? P.z : 60;
    if (rankT <= 0) {
      rankT = 0.25;
      const ranked = G.lamps.map(l => ({ l, d: Math.hypot(l.x - px, l.z - pz) })).sort((a, b) => a.d - b.d).slice(0, POOL).map(o => o.l);
      pool.forEach(sl => { if (sl.src && !ranked.includes(sl.src)) sl.tgt = 0; });
      pool.forEach(sl => {
        if ((!sl.src || sl.cur < 0.05) && sl.tgt === 0) {
          const taken = pool.map(q => q.src).filter(Boolean);
          const next = ranked.find(r => !taken.includes(r));
          if (next) { sl.src = next; sl.l.position.set(next.x, next.y, next.z); sl.l.color.copy(next.color); sl.l.distance = next.dist; sl.tgt = 1; }
        }
      });
    }
    const indoorFactor = 0.3 + 0.7 * cur.dark;
    pool.forEach(sl => {
      sl.cur = damp(sl.cur, sl.tgt, 4, dt);
      const base = sl.src ? sl.src.I : 0;
      const isIn = sl.src && ['bed', 'dress', 'bath', 'kitchen', 'hall', 'gaming', 'study', 'gym', 'treehouse', 'glass', 'bedlampL'].includes(sl.src.room);
      sl.l.intensity = sl.cur * base * (isIn ? (sl.src.room === 'gaming' ? 1 : indoorFactor) : clamp(cur.dark * 1.3, 0, 1)) * (G.lampMul === undefined ? 1 : G.lampMul);
    });
  };
  G.skyFlash = () => { flash = 1; };
}
