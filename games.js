import { G } from './util.js';
import { addInteract } from './util.js';
import { sfx } from './sfx.js';
import { bf } from './npc.js';

// ---- Game night: little board / card / reflex games to play with the boyfriend (G.openGames) ----
const CSS = `
#gm{position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(90,40,70,.4);backdrop-filter:blur(3px)}
#gm.on{display:flex}
#gm .box{width:min(520px,95vw);max-height:92vh;overflow:auto;background:var(--glass,rgba(255,255,255,.96));border:1.5px solid var(--line);border-radius:26px;padding:14px 16px 16px;color:#5a2540}
#gm h3{margin:0;font-size:20px}#gm .top{display:flex;align-items:center;gap:8px;margin-bottom:6px}
#gm .top button{margin-left:auto;font:inherit;font-weight:700;border:0;border-radius:12px;padding:6px 12px;background:#ffe1ec;color:#a02a5a;cursor:pointer}
#gm .menu{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#gm .menu button{font:inherit;text-align:left;border:2px solid transparent;border-radius:16px;padding:10px 12px;background:rgba(255,255,255,.9);cursor:pointer;color:#5a2540;box-shadow:0 3px 10px rgba(255,120,170,.15)}
#gm .menu button:hover{border-color:#ff9ec5}#gm .menu b{display:block;font-size:14px}#gm .menu small{opacity:.65;font-size:11.5px}
#gm .st{min-height:38px;margin:4px 0 8px;font-weight:700;font-size:14px;text-align:center}
#gm .sc{display:flex;justify-content:center;gap:14px;font-size:12.5px;font-weight:800;margin-bottom:6px;opacity:.85}
#gm .area{display:flex;flex-direction:column;align-items:center;gap:8px}
#gm .xo{display:grid;grid-template-columns:repeat(3,84px);gap:6px}
#gm .xo button,#gm .mem button{font:inherit;font-size:40px;font-weight:800;height:84px;border:0;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 2px #ffd0e1;cursor:pointer;color:#d6407d}
#gm .xo button.o{color:#6a63d8}
#gm .c4{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;background:#5b6ee0;padding:8px;border-radius:16px;width:min(340px,86vw)}
#gm .c4 i{display:block;aspect-ratio:1;border-radius:50%;background:#fff;cursor:pointer;transition:background .15s}
#gm .c4 i.r{background:#ff5c8f}#gm .c4 i.y{background:#ffd34a}
#gm .mem{display:grid;grid-template-columns:repeat(4,64px);gap:6px}#gm .mem button{height:64px;font-size:30px}
#gm .mem button.up{background:#fff6d8}#gm .mem button.ok{background:#d9f7e6;box-shadow:inset 0 0 0 2px #47c98a}
#gm .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#gm .row button,#gm .big{font:inherit;font-weight:800;border:0;border-radius:14px;padding:10px 16px;background:linear-gradient(135deg,#ffb3cf,#ff8fb8);color:#fff;cursor:pointer;font-size:15px}
#gm .row button.alt{background:#ffe1ec;color:#a02a5a}
#gm .big{font-size:42px;padding:24px 40px;width:min(320px,84vw)}
#gm .sl{display:grid;grid-template-columns:repeat(6,1fr);gap:2px;width:min(360px,88vw);font-size:10px}
#gm .sl div{aspect-ratio:1;border-radius:6px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;font-weight:700;box-shadow:inset 0 0 0 1px #ffd9e6}
#gm .sl div.lad{background:#e4f8ec}#gm .sl div.snk{background:#ffe3e3}
#gm .sl u{position:absolute;bottom:1px;right:2px;text-decoration:none;font-size:11px}
#gm .sl s{position:absolute;top:0;left:1px;text-decoration:none;font-size:16px;line-height:1}
`;
const pick = (a) => a[(Math.random() * a.length) | 0];
const WIN_LINES = ['Ugh, you got me 😅', 'Okay okay, you win 🏆', 'Teach me your tricks, genius!', 'Rematch?! I demand a rematch 😤', 'Proud of you, Nia 💖'];
const LOSE_LINES = ['Ha! I win 😎', 'Better luck next time, cutie 😘', 'I told you I’m good at this!', 'Winner winner 🏅', 'Aww don’t be sad, I’ll buy dinner 🍝'];
const DRAW_LINES = ['A draw! Great minds think alike 💞', 'Tie! Again? 😏'];

export function initGames() {
  const S = G.save; S.gm = S.gm || { w: 0, l: 0, d: 0 };
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'gm'; el.innerHTML = '<div class="box"><div class="top"><h3 id="gmT">🎲 Game night</h3><button id="gmX">Close</button></div><div id="gmB"></div></div>'; document.body.appendChild(el);
  const T = el.querySelector('#gmT'), B = el.querySelector('#gmB'), X = el.querySelector('#gmX');
  let cleanup = null, cur = null;
  const stop = () => { if (cleanup) { cleanup(); cleanup = null; } };
  const close = () => { stop(); el.classList.remove('on'); G.menuOpen = false; G.gamesOpen = false; };
  const tally = () => `<div class="sc"><span>💖 Nia ${S.gm.w}</span><span>🤝 Draws ${S.gm.d}</span><span>😎 Him ${S.gm.l}</span></div>`;
  function result(r, win$) { // r: 'w' | 'l' | 'd'
    S.gm[r]++; if (r === 'w') { G.money.earn(win$ || 25000, 'Game night prize 🎲'); sfx('cheer'); } else sfx(r === 'd' ? 'pop' : 'ting'); G.persist();
    return r === 'w' ? '🏆 You win! ' + pick(WIN_LINES) : r === 'l' ? '😎 He wins. ' + pick(LOSE_LINES) : '🤝 ' + pick(DRAW_LINES);
  }
  function menu() {
    stop(); cur = null; T.textContent = '🎲 Game night'; X.textContent = 'Close';
    const L = [['xo', '❌⭕', 'XO', 'Tic-tac-toe vs him'], ['c4', '🔴', 'Connect 4', 'Drop discs, make four'], ['rps', '✊', 'Rock·Paper·Scissors', 'Best of 5'], ['mem', '🧠', 'Memory match', 'Flip & find pairs, take turns'], ['react', '⚡', 'Reaction duel', 'Tap first when 💖 appears'], ['snl', '🐍', 'Snakes & ladders', 'Race to 30'], ['guess', '🔢', 'Guess my number', 'He thinks 1–50'], ['wyr', '💭', 'Would you rather', 'Cute questions for two']];
    B.innerHTML = tally() + '<div class="menu">' + L.map((g) => `<button data-g="${g[0]}"><b>${g[1]} ${g[2]}</b><small>${g[3]}</small></button>`).join('') + '</div>';
    B.querySelectorAll('button').forEach((b) => b.onclick = () => { sfx('pop'); start(b.dataset.g); });
  }
  function start(k) { stop(); cur = k; X.textContent = '← Games'; GAMES[k](); }
  X.onclick = () => { sfx('pop'); if (cur) menu(); else close(); };
  const shell = (title, status) => { T.textContent = title; B.innerHTML = tally() + '<div class="st"></div><div class="area"></div>'; const s = B.querySelector('.st'), a = B.querySelector('.area'); s.textContent = status || ''; return { s, a, say: (t) => (s.textContent = t) }; };
  const again = (ui, fn, msg, win$) => { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button>Play again 🔁</button><button class="alt">Other games</button>'; r.children[0].onclick = fn; r.children[1].onclick = menu; ui.a.appendChild(r); ui.say(msg); const sc = B.querySelector('.sc'); if (sc) sc.outerHTML = tally(); };

  const GAMES = {
    // ------------------------------------------------ XO
    xo() {
      const ui = shell('❌⭕ XO', 'You are ❌ — your move!'); const g = Array(9).fill(''); let over = false, turn = 'X';
      const wl = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      const win = (b, p) => wl.some((l) => l.every((i) => b[i] === p));
      const full = (b) => b.every(Boolean);
      const mm = (b, p) => { if (win(b, 'O')) return 1; if (win(b, 'X')) return -1; if (full(b)) return 0; let best = p === 'O' ? -2 : 2; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = p; const v = mm(b, p === 'O' ? 'X' : 'O'); b[i] = ''; best = p === 'O' ? Math.max(best, v) : Math.min(best, v); } return best; };
      const bfMove = () => { const free = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (Math.random() < 0.28) return pick(free); let bi = free[0], bv = -2; free.forEach((i) => { g[i] = 'O'; const v = mm(g, 'X') + Math.random() * 0.1; g[i] = ''; if (v > bv) { bv = v; bi = i; } }); return bi; };
      const wrap = document.createElement('div'); wrap.className = 'xo'; ui.a.appendChild(wrap);
      const cells = []; for (let i = 0; i < 9; i++) { const b = document.createElement('button'); b.onclick = () => play(i); wrap.appendChild(b); cells.push(b); }
      const draw = () => cells.forEach((b, i) => { b.textContent = g[i] === 'X' ? '❌' : g[i] === 'O' ? '⭕' : ''; b.className = g[i] === 'O' ? 'o' : ''; });
      const fin = (r) => { over = true; draw(); again(ui, GAMES.xo, result(r, 25000)); };
      function play(i) { if (over || g[i] || turn !== 'X') return; sfx('pop'); g[i] = 'X'; draw(); if (win(g, 'X')) return fin('w'); if (full(g)) return fin('d'); turn = 'O'; ui.say('He is thinking… 🤔'); const t = setTimeout(() => { if (over) return; g[bfMove()] = 'O'; turn = 'X'; draw(); sfx('pop'); if (win(g, 'O')) return fin('l'); if (full(g)) return fin('d'); ui.say('Your move! ❌'); }, 550); cleanup = () => clearTimeout(t); }
    },
    // ------------------------------------------------ Connect 4
    c4() {
      const ui = shell('🔴 Connect 4', 'You are 🔴 — tap a column!'); const W = 7, H = 6, g = Array.from({ length: W }, () => []); let over = false, turn = 'r';
      const at = (c, r) => (g[c] && g[c][r]) || '';
      const four = (p) => { for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let k = 0; while (k < 4 && at(c + dc * k, r + dr * k) === p) k++; if (k === 4) return true; } return false; };
      const drop = (c, p) => { g[c].push(p); }, undo = (c) => { g[c].pop(); };
      const bfPick = () => { const ok = [...Array(W).keys()].filter((c) => g[c].length < H); for (const c of ok) { drop(c, 'y'); const w = four('y'); undo(c); if (w) return c; }
        if (Math.random() < 0.8) for (const c of ok) { drop(c, 'r'); const w = four('r'); undo(c); if (w) return c; }
        const safe = ok.filter((c) => { drop(c, 'y'); let bad = false; if (g[c].length < H) { drop(c, 'r'); bad = four('r'); undo(c); } undo(c); return !bad; }); const pool = (safe.length ? safe : ok); const w8 = pool.map((c) => 4 - Math.abs(3 - c) + Math.random() * 3); return pool[w8.indexOf(Math.max(...w8))]; };
      const grid = document.createElement('div'); grid.className = 'c4'; ui.a.appendChild(grid); const dots = [];
      for (let r = H - 1; r >= 0; r--) for (let c = 0; c < W; c++) { const d = document.createElement('i'); d.onclick = () => play(c); grid.appendChild(d); dots.push([c, r, d]); }
      const draw = () => dots.forEach(([c, r, d]) => (d.className = at(c, r) || ''));
      const fin = (r) => { over = true; draw(); again(ui, GAMES.c4, result(r, 30000)); };
      function play(c) { if (over || turn !== 'r' || g[c].length >= H) return; sfx('pop'); drop(c, 'r'); draw(); if (four('r')) return fin('w'); if (g.every((x) => x.length >= H)) return fin('d'); turn = 'y'; ui.say('He is thinking… 🤔'); const t = setTimeout(() => { if (over) return; drop(bfPick(), 'y'); turn = 'r'; draw(); sfx('pop'); if (four('y')) return fin('l'); if (g.every((x) => x.length >= H)) return fin('d'); ui.say('Your turn! 🔴'); }, 650); cleanup = () => clearTimeout(t); }
    },
    // ------------------------------------------------ Rock paper scissors
    rps() {
      const ui = shell('✊ Rock · Paper · Scissors', 'Best of 5 — choose!'); let a = 0, b = 0, n = 0, lock = false; const E = ['✊', '✋', '✌️'], N = ['Rock', 'Paper', 'Scissors'];
      const sc = document.createElement('div'); sc.className = 'st'; sc.style.fontSize = '30px'; sc.textContent = '❔  vs  ❔'; ui.a.appendChild(sc);
      const row = document.createElement('div'); row.className = 'row'; E.forEach((e, i) => { const bt = document.createElement('button'); bt.textContent = e + ' ' + N[i]; bt.onclick = () => go(i); row.appendChild(bt); }); ui.a.appendChild(row);
      function go(i) { if (lock) return; lock = true; const j = (Math.random() * 3) | 0; n++; sfx('pop'); sc.textContent = E[i] + '  vs  ' + E[j]; const r = i === j ? 0 : (i - j + 3) % 3 === 1 ? 1 : -1; if (r > 0) a++; else if (r < 0) b++;
        ui.say((r > 0 ? 'You win this round! ' : r < 0 ? 'He wins this round! ' : 'Same! ') + `(${a} – ${b})`);
        const t = setTimeout(() => { lock = false; if (a >= 3 || b >= 3 || n >= 5) { row.remove(); again(ui, GAMES.rps, result(a > b ? 'w' : b > a ? 'l' : 'd', 20000)); } else sc.textContent = '❔  vs  ❔'; }, 900); cleanup = () => clearTimeout(t); }
    },
    // ------------------------------------------------ Memory match
    mem() {
      const ui = shell('🧠 Memory match', 'Your turn — flip two cards!'); const sym = ['🌸', '🍓', '🐶', '🦋', '🍰', '⭐', '🎀', '🌈']; const deck = [...sym, ...sym].sort(() => Math.random() - 0.5); const done = Array(16).fill(false), seen = {}; let up = [], turn = 'me', pa = 0, pb = 0, lock = false; const tm = []; const later = (fn, ms) => tm.push(setTimeout(fn, ms)); cleanup = () => tm.forEach(clearTimeout);
      const wrap = document.createElement('div'); wrap.className = 'mem'; ui.a.appendChild(wrap); const bt = deck.map((_, i) => { const b = document.createElement('button'); b.textContent = '💗'; b.onclick = () => flip(i, 'me'); wrap.appendChild(b); return b; });
      const show = (i, on) => { bt[i].textContent = on || done[i] ? deck[i] : '💗'; bt[i].className = done[i] ? 'ok' : on ? 'up' : ''; };
      const fin = () => again(ui, GAMES.mem, result(pa > pb ? 'w' : pb > pa ? 'l' : 'd', 30000) + `  (${pa} – ${pb})`);
      function flip(i, who) {
        if (lock || done[i] || up.includes(i) || (who === 'me' && turn !== 'me')) return; sfx('pop'); up.push(i); seen[i] = 1; show(i, true);
        if (up.length < 2) return; lock = true; const [p, q] = up, hit = deck[p] === deck[q];
        later(() => { if (hit) { done[p] = done[q] = true; who === 'me' ? pa++ : pb++; sfx('ting'); } show(p, false); show(q, false); up = []; lock = false; if (done.every(Boolean)) return fin();
          if (hit) { if (who === 'me') ui.say(`Match! Go again 💖  (${pa} – ${pb})`); else bfGo(); } else if (who === 'me') bfGo(); else { turn = 'me'; ui.say(`Your turn 💗  (${pa} – ${pb})`); } }, 800);
      }
      function bfGo() { turn = 'bf'; ui.say(`He is picking… 🤔  (${pa} – ${pb})`); const free = () => deck.map((_, i) => i).filter((i) => !done[i] && !up.includes(i));
        later(() => { let pi = -1, pj = -1; const mm = Object.keys(seen).map(Number).filter((i) => !done[i] && Math.random() < 0.6); for (const i of mm) for (const j of mm) if (i < j && deck[i] === deck[j]) { pi = i; pj = j; }
          const first = pi >= 0 ? pi : pick(free()); flip(first, 'bf');
          later(() => { const rest = free(); const unseen = rest.filter((x) => !seen[x]); const known = rest.find((x) => seen[x] && deck[x] === deck[first] && Math.random() < 0.6); flip(pj >= 0 ? pj : (known ?? pick(unseen.length ? unseen : rest)), 'bf'); }, 700); }, 700); }
    },
    // ------------------------------------------------ Reaction duel
    react() {
      const ui = shell('⚡ Reaction duel', 'First to 3! Wait for the 💖 …'); let a = 0, b = 0, state = 'idle', t0 = 0, timers = [];
      const big = document.createElement('button'); big.className = 'big'; big.textContent = '⏳ Get ready…'; ui.a.appendChild(big);
      const clr = () => { timers.forEach(clearTimeout); timers = []; }; cleanup = clr;
      const next = () => { clr(); if (a >= 3 || b >= 3) { big.remove(); again(ui, GAMES.react, result(a > b ? 'w' : 'l', 30000) + `  (${a} – ${b})`); return; } state = 'wait'; big.textContent = '⏳ Wait…'; big.style.background = ''; timers.push(setTimeout(() => { state = 'go'; t0 = performance.now(); big.textContent = '💖 NOW!!'; big.style.background = 'linear-gradient(135deg,#47c98a,#8be8b8)'; const bfT = 330 + Math.random() * 330; timers.push(setTimeout(() => { if (state !== 'go') return; state = 'done'; b++; ui.say(`He was faster! (${a} – ${b})`); timers.push(setTimeout(next, 1100)); }, bfT)); }, 1400 + Math.random() * 2600)); };
      big.onclick = () => { if (state === 'idle') { next(); return; } if (state === 'wait') { state = 'done'; clr(); b++; big.textContent = '🙈 Too early!'; ui.say(`Too early! Point to him (${a} – ${b})`); sfx('ting'); timers.push(setTimeout(next, 1200)); } else if (state === 'go') { state = 'done'; clr(); a++; sfx('pop'); const ms = Math.round(performance.now() - t0); big.textContent = '⚡ ' + ms + ' ms'; ui.say(`You got it! (${a} – ${b})`); timers.push(setTimeout(next, 1100)); } };
      big.textContent = 'Tap to start ▶';
    },
    // ------------------------------------------------ Snakes & ladders (1–30)
    snl() {
      const ui = shell('🐍 Snakes & ladders', 'Roll the dice, race to 30!'); const LAD = { 3: 11, 6: 17, 9: 20, 14: 25 }, SNK = { 16: 5, 19: 8, 26: 12, 28: 10 }; let me = 0, he = 0, lock = false;
      const grid = document.createElement('div'); grid.className = 'sl'; ui.a.appendChild(grid);
      const cell = (n) => `<div class="${LAD[n] ? 'lad' : SNK[n] ? 'snk' : ''}">${LAD[n] ? '🪜' : SNK[n] ? '🐍' : ''}<span>${n}</span>${LAD[n] ? '<u>→' + LAD[n] + '</u>' : SNK[n] ? '<u>→' + SNK[n] + '</u>' : ''}<s>${me === n ? '💗' : ''}${he === n ? '😎' : ''}</s></div>`;
      const draw = () => { let h = ''; for (let r = 4; r >= 0; r--) for (let c = 0; c < 6; c++) { const n = r * 6 + (r % 2 ? 5 - c : c) + 1; h += cell(n); } grid.innerHTML = h; };
      const info = document.createElement('div'); info.className = 'st'; ui.a.appendChild(info); const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<button>🎲 Roll</button>'; ui.a.appendChild(row); draw();
      const step = (p, d, who) => { let n = p + d; if (n > 30) return [p, `${who} needs an exact roll`]; let m = `${who} rolled ${d}`; if (LAD[n]) { m += ` — 🪜 ladder to ${LAD[n]}!`; n = LAD[n]; } else if (SNK[n]) { m += ` — 🐍 snake to ${SNK[n]}!`; n = SNK[n]; } return [n, m]; };
      row.firstChild.onclick = () => { if (lock) return; lock = true; sfx('pop'); const d = 1 + ((Math.random() * 6) | 0); let m; [me, m] = step(me, d, 'You'); info.textContent = '🎲 ' + m; draw(); if (me === 30) { row.remove(); return again(ui, GAMES.snl, result('w', 30000)); }
        const t = setTimeout(() => { const e = 1 + ((Math.random() * 6) | 0); let m2; [he, m2] = step(he, e, 'He'); info.textContent = '🎲 ' + m + '  ·  😎 ' + m2; draw(); if (he === 30) { row.remove(); return again(ui, GAMES.snl, result('l')); } lock = false; }, 900); cleanup = () => clearTimeout(t); };
    },
    // ------------------------------------------------ Guess my number
    guess() {
      const ui = shell('🔢 Guess my number', 'I’m thinking of a number between 1 and 50…'); const n = 1 + ((Math.random() * 50) | 0); let tries = 6, lo = 1, hi = 50;
      const inp = document.createElement('input'); inp.type = 'number'; inp.min = 1; inp.max = 50; inp.placeholder = '1 – 50'; inp.style.cssText = 'font:inherit;font-size:22px;width:120px;text-align:center;border:2px solid #ffc0d6;border-radius:14px;padding:8px'; ui.a.appendChild(inp); const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<button>Guess 💭</button>'; ui.a.appendChild(row);
      const go = () => { const v = parseInt(inp.value, 10); if (!(v >= 1 && v <= 50)) { ui.say('Pick 1 to 50 😊'); return; } sfx('pop'); tries--; if (v === n) { row.remove(); inp.remove(); return again(ui, GAMES.guess, result('w', 20000) + ` — it was ${n}!`); } if (v < n) lo = Math.max(lo, v + 1); else hi = Math.min(hi, v - 1); if (tries <= 0) { row.remove(); inp.remove(); return again(ui, GAMES.guess, result('l') + ` — it was ${n}`); } ui.say(`${v < n ? '⬆️ Higher!' : '⬇️ Lower!'}  (${tries} tries left · between ${lo} and ${hi})`); inp.value = ''; inp.focus(); };
      row.firstChild.onclick = go; inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); });
    },
    // ------------------------------------------------ Would you rather
    wyr() {
      const Q = [['a cosy rainy day at home 🌧️', 'a sunny beach day 🏖️'], ['travel the world together ✈️', 'build our dream house 🏡'], ['dance in the kitchen at midnight 💃', 'star-gaze on the roof ✨'], ['a puppy 🐶', 'a kitten 🐱'], ['cook dinner together 🍝', 'order pizza and watch a movie 🍕'], ['a surprise date 🎁', 'a planned fancy dinner 🕯️'], ['mountains 🏔️', 'sea 🌊'], ['dance class together 🪩', 'cooking class together 👩‍🍳'], ['never use a phone again 📵', 'never watch TV again 📺'], ['road trip with no map 🚗', 'luxury resort with a spa 🧖‍♀️']];
      const ui = shell('💭 Would you rather', ''); let i = ((Math.random() * Q.length) | 0), shown = 0;
      const q = document.createElement('div'); q.className = 'st'; ui.a.appendChild(q); const row = document.createElement('div'); row.className = 'row'; ui.a.appendChild(row); const res = document.createElement('div'); res.className = 'st'; ui.a.appendChild(res);
      const ask = () => { const [a, b] = Q[i % Q.length]; q.textContent = 'Would you rather…'; res.textContent = ''; row.innerHTML = ''; [a, b].forEach((t, k) => { const bt = document.createElement('button'); bt.textContent = t; bt.onclick = () => { sfx('pop'); const h = Math.random() < 0.5 ? 0 : 1; res.innerHTML = h === k ? `😍 He picked the same! <small>Soulmates… +${'💖'}</small>` : `😜 He chose “${[a, b][h]}” — ${pick(['you two balance each other!', 'compromise: do both!', 'he’ll change his mind 😏'])}`; if (h === k) { S.gm.d++; G.persist(); } row.innerHTML = '<button>Next ➡️</button>'; row.firstChild.onclick = () => { i++; shown++; ask(); }; }; row.appendChild(bt); }); };
      ask();
    },
  };

  G.openGames = () => { if (G.modalOpen || G.shopOpen || G.cs || G.gamesOpen) return; menu(); el.classList.add('on'); G.menuOpen = true; G.gamesOpen = true; sfx('pop'); };
  G.closeGames = close;
  el.addEventListener('pointerdown', (e) => { if (e.target === el) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && G.gamesOpen) close(); });
  addInteract({ x: 26.3, z: 22.0, r: 1.5, label: () => 'Game night 🎲 (XO, Connect 4 …)', act: () => G.openGames() });

  // he gets bored sometimes and suggests a game (only when nothing else is going on at home)
  let idle = 0, last = 0;
  setInterval(() => {
    if (!G.started || G.menuOpen || G.modalOpen || G.cs || G.sitting || G.shopOpen || G.busy) { idle = 0; return; }
    const P = G.player; if (!P || P.lvl !== 0 || P.x < 9 || P.x > 40 || P.z < 8 || P.z > 28) { idle = 0; return; }
    idle += 1; if (idle > 140 && performance.now() - last > 240000 && Math.random() < 0.05) { idle = 0; last = performance.now(); G.say(bf, pick(['Bored? Wanna play XO? 🎲', 'Game night? I’ll beat you at Connect 4 😏', 'Come on, one quick game? 💖']), 4500); G.toast('🎲 He wants to play! Open “Us” → Game night', 3600); }
  }, 1000);
}
