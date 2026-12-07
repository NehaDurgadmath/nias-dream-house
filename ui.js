import { G } from './util.js';
import { sfx } from './sfx.js';

// ---- small shared UI: modal cards, blackout cutscenes, floating text ----
const CSS = `
#modal{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(60,20,40,.38);backdrop-filter:blur(3px);pointer-events:auto}
#modal.on{display:flex}
#modal .mc{width:min(430px,92vw);max-height:86vh;overflow:auto;background:rgba(255,248,251,.97);border:2px solid var(--line);border-radius:26px;padding:20px 20px 16px;box-shadow:0 18px 60px rgba(120,30,70,.35);text-align:center;animation:mpop .22s ease-out}
@keyframes mpop{from{transform:scale(.9);opacity:0}to{transform:none;opacity:1}}
#modal .mi{font-size:44px;line-height:1}
#modal h3{margin:6px 0 4px;font-size:21px}
#modal .mb{font-size:15px;line-height:1.35;margin:6px 0 12px;font-weight:500}
#modal .mbtn{display:flex;flex-direction:column;gap:8px}
#modal .mbtn button{font:inherit;font-weight:700;font-size:16px;border:0;border-radius:16px;padding:11px 14px;cursor:pointer;background:linear-gradient(135deg,#ff8fb8,#ff5c8f);color:#fff;box-shadow:0 4px 12px rgba(255,92,143,.35)}
#modal .mbtn button.alt{background:#fff;color:var(--ink);border:1.5px solid var(--line);box-shadow:none}
#modal .mbtn button:active{transform:scale(.97)}
#modal .mbtn.row{flex-direction:row;flex-wrap:wrap}#modal .mbtn.row button{flex:1 1 40%}
#blk{position:fixed;inset:0;z-index:55;background:#0d0710;opacity:0;pointer-events:none;transition:opacity .55s;display:flex;align-items:center;justify-content:center;text-align:center;color:#ffe9f2;padding:30px}
#blk.on{opacity:1;pointer-events:auto}
#blk .bt{font-size:21px;font-weight:700;line-height:1.5;max-width:520px;text-shadow:0 2px 12px #000}
#blk .bt big{display:block;font-size:54px;margin-bottom:8px}
.mpop{position:fixed;z-index:70;pointer-events:none;font-weight:800;font-size:15px;color:#2fb35a;text-shadow:0 1px 0 #fff,0 0 8px #fff;animation:mfloat 1.6s ease-out forwards;white-space:nowrap}
.mpop.neg{color:#e5304f}
@keyframes mfloat{from{opacity:1;transform:translate(-50%,0)}to{opacity:0;transform:translate(-50%,-46px)}}
`;
export function initUI() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const m = document.createElement('div'); m.id = 'modal'; m.innerHTML = '<div class="mc"><div class="mi"></div><h3></h3><div class="mb"></div><div class="mbtn"></div></div>'; document.body.appendChild(m);
  const blk = document.createElement('div'); blk.id = 'blk'; blk.innerHTML = '<div class="bt"></div>'; document.body.appendChild(blk);
  let prevMenu = false, open = false;
  const q = (s) => m.querySelector(s);
  G.closeModal = () => { if (!open) return; open = false; m.classList.remove('on'); G.modalOpen = false; G.menuOpen = prevMenu; };
  G.modal = ({ icon = '', title = '', body = '', buttons = [], row = false }) => {
    if (!open) prevMenu = !!G.menuOpen; open = true; G.modalOpen = true; G.menuOpen = true;
    q('.mi').textContent = icon; q('h3').textContent = title; q('.mb').innerHTML = body;
    const bx = q('.mbtn'); bx.innerHTML = ''; bx.className = 'mbtn' + (row ? ' row' : '');
    buttons.forEach((b) => { const e = document.createElement('button'); e.innerHTML = b.t; if (b.alt) e.className = 'alt'; e.onclick = () => { sfx('click'); if (b.keep !== true) G.closeModal(); b.fn && b.fn(); }; bx.appendChild(e); });
    m.classList.add('on'); sfx('pop');
  };
  // blackout cutscene:  steps = [{ ms, html, black, fn }]
  G.cine = (steps) => new Promise((res) => {
    let i = 0; const bt = blk.querySelector('.bt'); const prev = !!G.menuOpen; G.menuOpen = true;
    const run = () => {
      if (i >= steps.length) { blk.classList.remove('on'); setTimeout(() => { G.menuOpen = prev; res(); }, 560); return; }
      const s = steps[i++]; if (s.black !== undefined) blk.classList.toggle('on', s.black); if (s.html !== undefined) bt.innerHTML = s.html; try { s.fn && s.fn(); } catch (e) { console.warn(e); }
      setTimeout(run, s.ms || 800);
    }; run();
  });
  G.floatText = (txt, neg, x, y) => {
    const e = document.createElement('div'); e.className = 'mpop' + (neg ? ' neg' : ''); e.textContent = txt;
    e.style.left = (x ?? innerWidth * 0.5) + 'px'; e.style.top = (y ?? 120) + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 1700);
  };
}
