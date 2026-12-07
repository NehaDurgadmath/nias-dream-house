import { THREE, G } from './util.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

// ------------------------------------------------------------ environment light (reflections + soft sky ambient) from the sky dome
let pm = null, envRT = null, envScene = null, envT = 0, envKey = '';
export function initEnv(renderer) {
  try {
    pm = new THREE.PMREMGenerator(renderer); envScene = new THREE.Scene();
    const d = new THREE.Mesh(G.dome.geometry, G.dome.material); d.frustumCulled = false; envScene.add(d);
    bakeEnv(); G.scene.environmentIntensity = 0.55;
  } catch (e) { console.warn('env off', e); pm = null; }
}
function bakeEnv() {
  const u = G.dome.material.uniforms, lin = u.uLin.value; u.uLin.value = 0;
  const rt = pm.fromScene(envScene, 0, 1, 2000); u.uLin.value = lin; if (envRT) envRT.dispose(); envRT = rt; G.scene.environment = rt.texture;
}
export function tickEnv(dt) {
  if (!pm) return; envT -= dt; if (envT > 0) return; envT = 1.2;
  const u = G.dome.material.uniforms; const k = u.top.value.getHex() + '|' + u.bot.value.getHex() + '|' + u.sunDir.value.x.toFixed(2) + u.sunDir.value.y.toFixed(2) + '|' + u.moonI.value.toFixed(2);
  if (k !== envKey) { envKey = k; try { bakeEnv(); } catch (e) { pm = null; } }
}

// ------------------------------------------------------------ screen-space ambient occlusion straight from the depth buffer
const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
class AOPass extends Pass {
  constructor(camera, w, h) {
    super(); this.camera = camera; this.needsSwap = false;
    this.rt = new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null }, res: { value: new THREE.Vector2(w, h) }, projInv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, radius: { value: 0.42 } },
      vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tDepth; uniform vec2 res; uniform mat4 projInv, proj; uniform float radius; varying vec2 vUv;
      vec3 vp(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 c = projInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return c.xyz / c.w; }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        float d0 = texture2D(tDepth, vUv).x; if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
        vec3 p = vp(vUv); if (p.z < -60.0) { gl_FragColor = vec4(1.0); return; }
        vec2 px = 1.0 / res;
        vec3 pr = vp(vUv + vec2(px.x, 0.0)), pl = vp(vUv - vec2(px.x, 0.0)), pu = vp(vUv + vec2(0.0, px.y)), pd = vp(vUv - vec2(0.0, px.y));
        vec3 dx = abs(pr.z - p.z) < abs(pl.z - p.z) ? pr - p : p - pl; vec3 dy = abs(pu.z - p.z) < abs(pd.z - p.z) ? pu - p : p - pd;
        vec3 n = normalize(cross(dx, dy)); if (dot(n, p) > 0.0) n = -n;
        float ang = hash(gl_FragCoord.xy) * 6.2831853, jit = hash(gl_FragCoord.yx + 3.7);
        vec3 t = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))); vec3 b = cross(n, t);
        float occ = 0.0;
        for (int i = 0; i < 12; i++) {
          float fi = float(i); float a = ang + fi * 2.39996; float r = fract((fi + 0.5) / 12.0 + jit * 0.3);
          float h = 0.12 + 0.88 * r; float s = sqrt(1.0 - h * h); vec3 dir = t * cos(a) * s + b * sin(a) * s + n * h;
          vec3 sp = p + dir * radius * (0.2 + 0.8 * fract(r * 7.3 + jit));
          vec4 q = proj * vec4(sp, 1.0); vec2 suv = q.xy / q.w * 0.5 + 0.5;
          if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
          float sd = vp(suv).z; float rc = smoothstep(0.0, 1.0, radius / max(0.001, abs(p.z - sd)));
          occ += (sd >= sp.z + 0.02 + 0.004 * -p.z) ? rc : 0.0;
        }
        float ao = clamp(1.0 - occ / 12.0 * 1.15, 0.0, 1.0); ao = mix(ao, 1.0, smoothstep(25.0, 60.0, -p.z));
        gl_FragColor = vec4(vec3(ao), 1.0);
      }`,
    });
    this.fsq = new FullScreenQuad(this.mat);
  }
  setSize(w, h) { this.rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); this.mat.uniforms.res.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const c = this.camera; this.mat.uniforms.tDepth.value = readBuffer.depthTexture; this.mat.uniforms.projInv.value.copy(c.projectionMatrixInverse); this.mat.uniforms.proj.value.copy(c.projectionMatrix);
    renderer.setRenderTarget(this.rt); this.fsq.render(renderer);
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); this.fsq.dispose(); }
}
class ApplyPass extends Pass {
  constructor(ao, camera) {
    super(); this.ao = ao; this.camera = camera; this.needsSwap = true;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tAO: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(1, 1) }, near: { value: 0.06 }, far: { value: 1800 }, strength: { value: 0.6 }, vig: { value: 0.2 } },
      vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tDiffuse, tAO, tDepth; uniform vec2 res; uniform float near, far, strength, vig; varying vec2 vUv;
      float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float d0 = texture2D(tDepth, vUv).x;
        float ao = 0.0, wsum = 0.0; float z0 = lin(d0); vec2 ph = 2.0 / res;
        for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
          vec2 o = vec2(float(x), float(y)) * ph; float zd = lin(texture2D(tDepth, vUv + o).x);
          float w = exp(-abs(zd - z0) / (0.04 * z0 + 0.03)); ao += texture2D(tAO, vUv + o).x * w; wsum += w;
        }
        ao = ao / max(wsum, 0.0001);
        c.rgb *= mix(1.0, ao, strength);
        float asp = res.x / res.y; vec2 q = (vUv - 0.5) * vec2(asp, 1.0); c.rgb *= 1.0 - vig * smoothstep(0.35, 1.05, length(q));
        gl_FragColor = c;
      }`,
    });
    this.fsq = new FullScreenQuad(this.mat);
  }
  setSize(w, h) { this.mat.uniforms.res.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.mat.uniforms; u.tDiffuse.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture; u.tAO.value = this.ao.rt.texture; u.near.value = this.camera.near; u.far.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsq.render(renderer);
  }
}

// ------------------------------------------------------------ composer
export function initFX(renderer, scene, camera) {
  const fx = { on: false, comp: null, ok: false, slow: 0 };
  try {
    const sz = renderer.getSize(new THREE.Vector2()); const pr = renderer.getPixelRatio();
    const w = Math.floor(sz.x * pr), h = Math.floor(sz.y * pr);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(w, h);
    const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(w, h);
    const rp = new RenderPass(scene, camera); const ao = new AOPass(camera, w, h); const ap = new ApplyPass(ao, camera); ap.setSize(w, h);
    const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.4, 2.2); const out = new OutputPass();
    comp.addPass(rp); comp.addPass(ao); comp.addPass(ap); comp.addPass(bloom); comp.addPass(out);
    fx.comp = comp; fx.ok = true; fx.passes = { ao, ap, bloom };
    fx.resize = (W, H) => { const pr2 = renderer.getPixelRatio(); const ww = Math.floor(W * pr2), hh = Math.floor(H * pr2); comp.setSize(ww, hh); ao.setSize(ww, hh); ap.setSize(ww, hh); };
  } catch (e) { console.warn('fx unavailable', e); fx.ok = false; }
  fx.set = (v) => { fx.on = !!v && fx.ok; G.dome.material.uniforms.uLin.value = fx.on ? 1 : 0; };
  fx.render = (dt) => {
    if (!fx.on) { renderer.render(scene, camera); return; }
    try { fx.comp.render(dt); } catch (e) { console.warn('fx error', e); fx.set(false); renderer.render(scene, camera); }
  };
  return fx;
}
