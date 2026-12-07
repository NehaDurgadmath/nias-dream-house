import { G } from './util.js';
import { sfx } from './sfx.js';

// ---- Nia's money: earn and spend together. Big numbers are BigInt so every digit is real ----
const START = '10000000000000000000000000000';   // $10,000,000,000,000,000,000,000,000,000
const NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
const big = (a) => (typeof a === 'bigint' ? a : BigInt(Math.round(a)));
const group = (b) => { const neg = b < 0n; let s = (neg ? -b : b).toString(), o = ''; while (s.length > 3) { o = ',' + s.slice(-3) + o; s = s.slice(0, -3); } return (neg ? '-' : '') + s + o; };
export const fmt = (a) => '$' + group(big(a));
export const short = (a) => {
  const b = big(a), s = (b < 0n ? -b : b).toString(), L = s.length; if (L <= 6) return '$' + group(b);
  const gi = Math.min(NAMES.length - 1, Math.floor((L - 1) / 3)), lead = s.slice(0, L - gi * 3), dec = s.slice(L - gi * 3, L - gi * 3 + 2);
  return '$' + lead + '.' + dec + ' ' + NAMES[gi];
};
const CSS = `
#lifebar{position:fixed;left:12px;top:max(66px,calc(env(safe-area-inset-top) + 60px));z-index:6;display:flex;flex-direction:column;gap:6px;align-items:flex-start;pointer-events:none;max-width:calc(100vw - 24px)}
#lifebar>*{pointer-events:auto}
#lifebar .row{display:flex;gap:6px;align-items:center}
#wallet{padding:5px 11px;background:#161a1f;color:#8dff52;border-radius:16px;font-weight:700;font-size:12.5px;letter-spacing:.2px;border:1.5px solid #3a4a30;box-shadow:0 4px 12px rgba(0,0,0,.25);font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100vw - 80px)}
#wallet small{display:block;font-size:9.5px;color:#9fd9a0;font-weight:600;opacity:.8;margin-top:-1px}
#phoneBtn{position:relative;font:inherit;font-size:22px;border:1.5px solid var(--line);background:var(--glass);border-radius:16px;width:44px;height:38px;cursor:pointer;backdrop-filter:blur(8px);box-shadow:0 4px 12px rgba(255,120,170,.2)}
#phoneBtn .bd{position:absolute;right:-4px;top:-4px;min-width:17px;height:17px;border-radius:9px;background:#ff3d6e;color:#fff;font-size:11px;font-weight:800;display:none;align-items:center;justify-content:center;padding:0 4px}
#phoneBtn.has .bd{display:flex}
#workhud{display:none;padding:5px 12px;background:linear-gradient(135deg,#ffe3ef,#ffc2da);border:1.5px solid var(--line);border-radius:16px;font-weight:700;font-size:13px}
#workhud.on{display:block}
body.scene:not(.driving) #lifebar{opacity:.0;pointer-events:none}
@media (max-width:640px){#lifebar{top:calc(env(safe-area-inset-top) + 186px)}#wallet{font-size:10.5px}}
`;
export function initEconomy() {
  const S = G.save; let bal = BigInt(S.cash || START); if (!S.cash) S.cash = START; S.tx = S.tx || []; S.worked = S.worked || 0;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'lifebar';
  bar.innerHTML = '<div class="row"><div id="wallet" title="Open bank app"></div><button id="phoneBtn" title="Phone (P)">📱<span class="bd"></span></button></div><div id="workhud"></div>'; document.body.appendChild(bar);
  const wEl = bar.querySelector('#wallet');
  const render = () => { wEl.innerHTML = '💰 ' + fmt(bal) + '<small>' + short(bal) + '</small>'; };
  let saveT = 0, dirty = false; const flush = () => { if (!dirty) return; dirty = false; saveT = 0; G.persist && G.persist(); };
  const store = () => { S.cash = bal.toString(); S.tx = S.tx.slice(-60); dirty = true; };   // writing to storage is throttled (photos make the save big)
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  const log = (sign, a, why) => { S.tx.push({ s: sign, a: a.toString(), w: why || '', t: Date.now() }); G.onMoney && G.onMoney.forEach((f) => f()); };
  const wr = () => { const r = wEl.getBoundingClientRect(); return [r.left + 60, r.bottom + 10]; };
  G.money = {
    get bal() { return bal; }, fmt, short, big,
    earn(a, why, quiet) { a = big(a); if (a <= 0n) return true; bal += a; render(); log('+', a, why); if (!quiet) { const [x, y] = wr(); G.floatText('+' + fmt(a), false, x, y); } store(); return true; },
    spend(a, why, quiet) { a = big(a); if (a < 0n) a = -a; if (bal < a) { G.toast('Not enough money for that 😅'); return false; } bal -= a; render(); log('-', a, why); if (!quiet) { const [x, y] = wr(); G.floatText('-' + fmt(a), true, x, y); sfx('coin'); } store(); return true; },
    can(a) { return bal >= big(a); },
  };
  render(); wEl.onclick = () => G.phone && G.phone.open('bank');

  // ---- work at a laptop: money ticks up while she sits and types ----
  const hud = bar.querySelector('#workhud'); const W = G.work = { on: false, t: 0, tick: 0, label: '' };
  const level = () => Math.min(12, 1 + Math.floor(S.worked / 90));
  W.level = level; W.rate = () => Math.round(12500 * level() * (1 + 0.25 * (S.lap || 0)));
  const isChair = (id) => id === 'studyChair' || (id && id.startsWith('off'));
  W.start = (label) => { if (!isChair(G.sitting)) return; W.on = true; W.t = 0; W.tick = 0; W.lv = level(); W.label = label || 'Working'; hud.classList.add('on'); G.toast('💻 Typing away… money is coming in!', 2400); sfx('click'); };
  W.stop = (quiet) => { if (!W.on) return; W.on = false; hud.classList.remove('on'); store(); if (!quiet) G.toast('Good work today, Nia ✨', 2000); };
  W.toggle = () => (W.on ? W.stop() : W.start());
  G.upd.push((dt) => {
    if (!W.on) return; if (!isChair(G.sitting)) { W.stop(true); return; }
    W.t += dt; W.tick += dt; S.worked += dt;
    if (W.tick >= 1) { W.tick -= 1; G.money.earn(W.rate(), 'Work 💻'); }
    if (level() > W.lv) { W.lv = level(); const bonus = 250000 * W.lv; G.money.earn(bonus, 'Promotion bonus 🎉', true); G.toast('🎉 Promotion! Level ' + W.lv + ' — bonus ' + fmt(bonus), 3600); sfx('cheer'); }
    hud.textContent = '💻 ' + W.label + ' · Level ' + level() + ' · +' + fmt(W.rate()) + '/sec';
  });
  setInterval(() => { if (dirty && ++saveT >= 3) flush(); }, 1000);
}
