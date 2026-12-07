import { G, clamp, damp } from './util.js';

let ac = null, master = null, rainG = null, rainF = null, cricG = null, on = true, fountainG = null, windG = null;
let birdT = 3;

export function audioOn() { return on; }
export function initAudio() {
  if (ac) { try { ac.resume(); } catch (e) {} return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = on ? 0.85 : 0; master.connect(ac.destination);
    const len = ac.sampleRate * 3, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = w * 0.5 + last * 3; }
    const mkNoise = (freq, type = 'lowpass') => {
      const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); return { s, f, g };
    };
    const r = mkNoise(2600, 'lowpass'); rainG = r.g; rainF = r.f;
    const fo = mkNoise(900, 'bandpass'); fountainG = fo.g;
    const wi = mkNoise(300, 'lowpass'); windG = wi.g;
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 4700; const og = ac.createGain(); og.gain.value = 0; const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 9; const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(og.gain); o.connect(og); og.connect(master); o.start(); lfo.start(); cricG = og;
    ac.resume();
  } catch (e) { ac = null; }
}
// ---- engine hum for the drive scene
let eng = null;
export function engineStart() {
  if (!ac || eng) return; const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
  o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start(); eng = { o1, o2, f, g };
}
export function engineSet(speed01, thr) {
  if (!ac || !eng) return; const fr = 38 + speed01 * 95 + thr * 14;
  eng.o1.frequency.value = fr; eng.o2.frequency.value = fr * 0.5; eng.f.frequency.value = 260 + speed01 * 700 + thr * 300; eng.g.gain.value = (0.018 + speed01 * 0.03 + thr * 0.02);
}
export function engineStop() { if (!eng) return; const e = eng; eng = null; try { e.g.gain.value = 0; e.o1.stop(); e.o2.stop(); } catch (_) {} }
export function setSound(v) { on = v; if (master) master.gain.value = v ? 0.85 : 0; }

function tone(freq, dur, type = 'sine', vol = 0.2, glide = 0, delay = 0) {
  if (!ac || !on) return; const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t0); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * glide), t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function burst(dur, freq, vol = 0.2, q = 1) {
  if (!ac || !on) return; const t0 = ac.currentTime, len = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start(t0);
}
export function sfx(name) {
  if (!ac) return;
  switch (name) {
    case 'kiss': tone(900, 0.07, 'sine', 0.18, 1.6); burst(0.05, 2500, 0.1); tone(1400, 0.06, 'sine', 0.1, 1.2, 0.07); break;
    case 'bark': tone(420, 0.1, 'sawtooth', 0.12, 0.6); tone(380, 0.12, 'sawtooth', 0.12, 0.6, 0.17); break;
    case 'meow': tone(620, 0.35, 'triangle', 0.14, 1.5); tone(900, 0.3, 'triangle', 0.1, 0.5, 0.25); break;
    case 'honk': tone(392, 0.22, 'square', 0.08); tone(494, 0.22, 'square', 0.08); tone(392, 0.22, 'square', 0.08, 0, 0.3); tone(494, 0.22, 'square', 0.08, 0, 0.3); break;
    case 'pop': tone(700, 0.09, 'sine', 0.12, 1.8); break;
    case 'bump': tone(85, 0.28, 'sine', 0.3, 0.4); burst(0.1, 500, 0.12, 1); break;
    case 'beep': tone(520, 0.12, 'square', 0.05); break;
    case 'sip': burst(0.25, 1800, 0.12, 2); break;
    case 'gulp': tone(220, 0.1, 'sine', 0.1, 0.5); tone(180, 0.12, 'sine', 0.1, 0.5, 0.15); burst(0.12, 700, 0.07, 1); break;
    case 'fizz': burst(0.4, 5000, 0.1, 0.8); break;
    case 'sizzle': burst(1.8, 4200, 0.08, 0.6); break;
    case 'ding': tone(1320, 0.5, 'sine', 0.12); tone(1980, 0.6, 'sine', 0.08, 0, 0.05); break;
    case 'bell': [[880, 1.8, 0.14], [1318, 1.4, 0.07], [2217, 1.0, 0.05], [3520, 0.6, 0.03]].forEach(([f, d, v]) => tone(f, d, 'sine', v)); burst(0.05, 3200, 0.06, 1); break;
    case 'siren': tone(700, 0.5, 'square', 0.03, 1.4); tone(980, 0.5, 'square', 0.03, 0.7, 0.5); break;
    case 'coin': tone(988, 0.07, 'square', 0.04); tone(1319, 0.35, 'square', 0.04, 1, 0.07); break;
    case 'shutter': burst(0.05, 3200, 0.12, 1); tone(220, 0.04, 'square', 0.05); break;
    case 'chime': tone(1568, 0.3, 'sine', 0.07); tone(2093, 0.5, 'sine', 0.06, 1, 0.12); break;
    case 'notify': tone(1175, 0.12, 'sine', 0.08); tone(1568, 0.22, 'sine', 0.08, 1, 0.1); break;
    case 'ouch': tone(300, 0.25, 'sawtooth', 0.08, 0.5); burst(0.12, 400, 0.14, 1); break;
    case 'ting': tone(2093, 0.35, 'sine', 0.05); tone(3136, 0.25, 'sine', 0.025); break;
    case 'whoosh': burst(0.4, 600, 0.1, 0.5); break;
    case 'click': tone(1200, 0.03, 'square', 0.04); break;
    case 'swing': burst(0.3, 400, 0.04, 0.5); break;
    case 'cheer': burst(0.9, 2200, 0.1, 0.5); burst(0.7, 1200, 0.08, 0.6); tone(523, 0.18, 'triangle', 0.1); tone(659, 0.18, 'triangle', 0.1, 0, 0.12); tone(784, 0.3, 'triangle', 0.1, 0, 0.24); break;
    case 'boost': tone(380, 0.07, 'square', 0.035, 1.8); break;
    case 'count': tone(660, 0.18, 'square', 0.07); break;
    case 'go': tone(990, 0.5, 'square', 0.08); tone(1320, 0.5, 'square', 0.05, 0, 0.02); break;
    case 'aww': tone(784, 0.25, 'sine', 0.09); tone(988, 0.3, 'sine', 0.09, 0, 0.12); tone(1175, 0.5, 'sine', 0.08, 0, 0.26); break;
    case 'lose': tone(392, 0.2, 'triangle', 0.09); tone(330, 0.2, 'triangle', 0.09, 0, 0.18); tone(262, 0.4, 'triangle', 0.09, 0, 0.36); break;
    default: tone(600, 0.08, 'sine', 0.1);
  }
}
G.sfx = sfx;
G.thunder = () => { if (!ac || !on) return; burst(2.4, 120, 0.5, 0.4); burst(1.4, 70, 0.4, 0.3); };

function chirp() {
  const f0 = 2400 + Math.random() * 1600, n = 2 + ((Math.random() * 3) | 0);
  for (let i = 0; i < n; i++) tone(f0 + Math.random() * 600, 0.07, 'sine', 0.035, 1.3 + Math.random() * 0.6, i * 0.11);
}
// ---------------- little procedural music ----------------
let mus = null, musBus = null;
const nf = (n) => 440 * Math.pow(2, (n - 69) / 12);
function mt(freq, when, dur, type = 'sine', vol = 0.05, att = 0.012, lp = 0) {
  if (!ac || !musBus) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + att); g.gain.exponentialRampToValueAtTime(0.0006, when + dur);
  let out = g; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(musBus); o.start(when); o.stop(when + dur + 0.05);
}
function mn(when, dur, freq, vol, q = 1, type = 'bandpass') {
  if (!ac || !musBus) return; const len = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(musBus); s.start(when);
}
function kick(when, vol = 0.2) { if (!ac || !musBus) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(160, when); o.frequency.exponentialRampToValueAtTime(42, when + 0.16); g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + 0.2); o.connect(g); g.connect(musBus); o.start(when); o.stop(when + 0.25); }
const SONGS = {
  slow: { dur: 60 / 68 / 2, n: 32 },
  party: { dur: 60 / 120 / 4, n: 64 },
  game: { dur: 60 / 150 / 2, n: 32 },
  lull: { dur: 0.62, n: 32 },
  pooja: { dur: 0.5, n: 64 },
};
const SLOW_CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];
const SLOW_MEL = [76, 0, 0, 79, 0, 76, 0, 0, 76, 0, 0, 81, 0, 79, 0, 0, 77, 0, 0, 81, 0, 84, 0, 0, 83, 0, 0, 79, 0, 74, 0, 0];
const PARTY_CH = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]];
const GAME_LEAD = [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 77, 0, 79, 0, 76, 0, 72, 0, 67, 0];
const GAME_BASS = [48, 48, 48, 48, 53, 53, 53, 53, 55, 55, 55, 55, 48, 48, 43, 43];
const LULL = [84, 0, 79, 0, 81, 0, 79, 0, 76, 0, 79, 0, 74, 0, 72, 0, 84, 0, 81, 0, 79, 0, 76, 0, 79, 0, 74, 0, 72, 0, 0, 0];
const POOJA_MEL = [74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 0, 0, 72, 0, 74, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 0, 0, 74, 0, 0, 0];
function musicStep(k, i, w) {
  if (k === 'pooja') {
    if (i % 32 === 0) { [38, 45, 50].forEach((n) => mt(nf(n), w, 17, 'triangle', 0.045, 1.2, 900)); }
    const m = POOJA_MEL[i % 32]; if (m && i >= 32) { mt(nf(m), w, 0.9, 'sine', 0.045, 0.01); mt(nf(m + 12), w, 0.5, 'sine', 0.01, 0.01); }
    if (i % 4 === 0) mt(nf(86), w, 0.5, 'sine', 0.012, 0.004);
    if (i % 16 === 8) mn(w, 0.06, 3200, 0.03, 1, 'highpass');
    return;
  }
  if (k === 'slow') {
    const bar = (i >> 3) & 3, ch = SLOW_CH[bar];
    if (i % 8 === 0) { ch.forEach((n, j) => mt(nf(n + 12), w, 3.6, 'triangle', 0.035, 0.5)); mt(nf(ch[0] - 12), w, 1.6, 'sine', 0.09, 0.03); }
    if (i % 8 === 4) mt(nf(ch[0] - 12), w, 1.4, 'sine', 0.07, 0.03);
    const arp = [0, 2, 1, 2, 0, 2, 1, 2][i % 8]; mt(nf(ch[arp] + 24), w, 0.9, 'sine', 0.032, 0.01);
    const m = SLOW_MEL[i]; if (m) { mt(nf(m), w, 1.5, 'sine', 0.06, 0.01); mt(nf(m + 12), w, 0.7, 'sine', 0.014, 0.01); }
  } else if (k === 'party') {
    const s = i % 16, bar = (i >> 4) & 3, ch = PARTY_CH[bar];
    if (s % 4 === 0) kick(w, 0.2);
    if (s === 4 || s === 12) { mn(w, 0.14, 1800, 0.11, 0.7); }
    if (s % 2 === 1) mn(w, 0.04, 8000, 0.04, 1, 'highpass');
    if (s % 4 === 2) mt(nf(ch[0] - 24 + (bar === 2 ? 0 : 0)), w, 0.18, 'sawtooth', 0.07, 0.005, 700);
    const a = [0, 1, 2, 1][s % 4]; if (s % 2 === 0 || s % 4 === 3) mt(nf(ch[a] + 12), w, 0.14, 'square', 0.02, 0.004, 2400);
    if (s === 0) ch.forEach(n => mt(nf(n), w, 1.8, 'triangle', 0.02, 0.05));
  } else if (k === 'game') {
    const l = GAME_LEAD[i]; if (l) mt(nf(l), w, 0.2, 'square', 0.03, 0.005, 3000);
    if (i % 2 === 0) mt(nf(GAME_BASS[i >> 1]), w, 0.2, 'triangle', 0.07, 0.005);
    if (i % 4 === 2) mn(w, 0.03, 6000, 0.025, 1, 'highpass');
  } else if (k === 'lull') {
    const m = LULL[i]; if (m) { mt(nf(m), w, 2.0, 'sine', 0.05, 0.005); mt(nf(m + 12), w, 0.9, 'sine', 0.012, 0.005); }
    if (i % 8 === 0) mt(nf(48 + [0, -3, -7, -5][(i >> 3) & 3]), w, 3.2, 'triangle', 0.025, 0.4);
  }
}
export function musicStart(kind) {
  if (!ac) return; if (!musBus) { musBus = ac.createGain(); musBus.connect(master); }
  const t0 = ac.currentTime; musBus.gain.cancelScheduledValues(t0); musBus.gain.setValueAtTime(0.0001, t0); musBus.gain.linearRampToValueAtTime(1, t0 + 1.4);
  mus = { kind, i: 0, next: t0 + 0.12 };
}
export function musicStop() {
  if (!ac || !musBus || !mus) { mus = null; return; } mus = null; const t0 = ac.currentTime;
  musBus.gain.cancelScheduledValues(t0); musBus.gain.setValueAtTime(musBus.gain.value, t0); musBus.gain.linearRampToValueAtTime(0.0001, t0 + 1.0);
}
G.musicOn = () => !!mus;
export function audioUpdate(dt, indoor) {
  if (!ac) return;
  if (mus) { const sg = SONGS[mus.kind]; let guard = 0; while (mus && mus.next < ac.currentTime + 0.3 && guard++ < 40) { musicStep(mus.kind, mus.i % sg.n, mus.next); mus.i++; mus.next += sg.dur; } }
  const rain = G.rainAmt || 0;
  const target = rain * (indoor ? 0.2 : 0.42); rainG.gain.value = damp(rainG.gain.value, target, 3, dt);
  rainF.frequency.value = damp(rainF.frequency.value, indoor ? 650 : 2800, 4, dt);
  const night = G.dark > 0.85 && rain < 0.2 ? 1 : 0; cricG.gain.value = damp(cricG.gain.value, indoor ? 0 : night * 0.012, 2, dt);
  const p = G.player; const fd = p ? Math.hypot(p.x - 26, p.z - 45) : 99;
  fountainG.gain.value = damp(fountainG.gain.value, indoor ? 0 : clamp(1 - fd / 22, 0, 1) * 0.1, 3, dt);
  windG.gain.value = damp(windG.gain.value, indoor ? 0.0 : 0.012, 2, dt);
  birdT -= dt;
  if (birdT <= 0) { birdT = 2.5 + Math.random() * 5; if (G.dark < 0.55 && rain < 0.3 && !indoor) chirp(); else if (G.dark < 0.55 && rain < 0.3 && Math.random() < 0.35) chirp(); }
}
