import { THREE, G, clamp } from './util.js';
import { TR } from './traffic.js';
import { findPlace } from './gps.js';
import { sfx } from './sfx.js';
import { xLines, zLines } from './city.js';
import { OUTFITS, PREMIUM } from './people.js';

// ---- Nia's health, what she eats, what she owns (inventory) and what happens when a car hits her ----
const CSS = `
#vit{display:flex;gap:6px;align-items:center;flex-wrap:wrap;pointer-events:none}
#hpbar{display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:14px;background:rgba(255,255,255,.88);border:1.5px solid var(--line);font-weight:800;font-size:12px;color:#7a2a4a;pointer-events:auto}
#hpbar i{display:block;width:74px;height:9px;border-radius:6px;background:#f3d3df;overflow:hidden}
#hpbar b{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#ff5c8f,#ff9ec5);transition:width .4s}
#hpbar.low b{background:linear-gradient(90deg,#d62a2a,#ff7a4a)}
.bchip{padding:3px 9px;border-radius:12px;background:rgba(255,248,214,.95);border:1.5px solid #ffd45e;font-weight:700;font-size:11.5px;color:#6a4a00;pointer-events:auto}
#invBtn{position:relative;font:inherit;font-size:21px;border:1.5px solid var(--line);background:var(--glass);border-radius:16px;width:44px;height:38px;cursor:pointer;backdrop-filter:blur(8px);box-shadow:0 4px 12px rgba(255,120,170,.2)}
#invp{position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(90,40,70,.35);backdrop-filter:blur(3px)}
#invp.on{display:flex}
#invp .box{width:min(520px,94vw);max-height:84vh;overflow:auto;background:var(--glass,rgba(255,255,255,.95));border:1.5px solid var(--line);border-radius:26px;padding:16px}
#invp h3{margin:0 0 4px;font-size:20px}#invp p{margin:0 0 10px;font-size:12.5px;opacity:.7}
#invp .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#invp .it{display:flex;gap:9px;align-items:center;background:rgba(255,255,255,.85);border:2px solid transparent;border-radius:16px;padding:8px 10px}
#invp .it.on{border-color:var(--ok,#47c98a)}
#invp .it .e{font-size:26px}#invp .it b{display:block;font-size:13px;line-height:1.15}#invp .it small{opacity:.6;font-size:11px}
#invp .it button{margin-left:auto;font:inherit;font-weight:700;font-size:12px;border:0;border-radius:12px;padding:6px 10px;background:linear-gradient(135deg,#ffb3cf,#ff8fb8);color:#fff;cursor:pointer}
#invp .close{margin-top:12px;width:100%;font:inherit;font-weight:700;border:0;border-radius:14px;padding:9px;background:linear-gradient(135deg,#ff9ec5,#ff6b9d);color:#fff;cursor:pointer}
#invp .empty{padding:18px;text-align:center;opacity:.7;font-size:13px}
body.scene:not(.driving) #vit{opacity:0}
`;

// what each shop item does once it is in the bag
const DEF = {
  'Silk dress': { k: 'dress' }, 'Designer saree': { k: 'dress' }, 'Cosy jacket': { k: 'dress' },
  'Block heels': { k: 'wear', set: { shoe: 'heels' } }, 'White sneakers': { k: 'wear', set: { shoe: 'sneaker', shoeCol: 0 } }, 'Little leather purse': { k: 'wear', set: { purse: 'always', purseCol: 1 } },
  'Sunglasses': { k: 'glasses' },
  'Pearl necklace': { k: 'wear', set: { neck: 'pearls', gem: 0 } }, 'Diamond studs': { k: 'wear', set: { ears: 'studs', gem: 1 } }, 'Gold bangles (set)': { k: 'wear', set: { wrist: 'bangles', metal: 0 } },
  'Classic watch': { k: 'wear', set: { wrist: 'watch' } }, 'Solitaire ring': { k: 'wear', set: { ring: 'solitaire', gem: 1 } }, 'Sparkly tiara': { k: 'wear', set: { hair: 'tiara' } },
};
const FOODISH = /[🍰🍫🎂🧁🍪🥛🥐🥪🥞🍮]/u, DRINKISH = /[☕🍵🍹🥤🧋🍋🥭🍓🍸]/u;

// the zebra crossings sit 8.4 m out from every junction centre, 12.6 m wide and 3.2 m deep
export const onZebra = (x, z) => {
  const nr = (a, v) => a.reduce((b, c) => (Math.abs(c - v) < Math.abs(b - v) ? c : b)), cx = nr(xLines, x), cz = nr(zLines, z), dx = x - cx, dz = z - cz;
  return (Math.abs(dx) < 6.6 && Math.abs(Math.abs(dz) - 8.4) < 1.9) || (Math.abs(dz) < 6.6 && Math.abs(Math.abs(dx) - 8.4) < 1.9);
};

export function initVitals() {
  G.TR = TR; G.onZebra = onZebra; const S = G.save; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  if (typeof S.hp !== 'number') S.hp = 100; S.inv = S.inv || [];
  if (S.bag && S.bag.length) { S.bag.splice(0).forEach((n) => S.inv.push({ n, e: '🛍️', k: (DEF[n] || {}).k || 'thing', q: 1 })); }
  const bar = document.getElementById('lifebar'), row = bar.querySelector('.row');
  const ib = document.createElement('button'); ib.id = 'invBtn'; ib.title = 'My bag (I)'; ib.textContent = '🎒'; row.appendChild(ib);
  const vit = document.createElement('div'); vit.id = 'vit'; vit.innerHTML = '<div id="hpbar" title="Your health. Food heals you!">❤️ <i><b></b></i><span class="hv"></span></div>'; bar.insertBefore(vit, bar.querySelector('#workhud'));
  const hpEl = vit.querySelector('#hpbar'), hpB = hpEl.querySelector('b'), hpV = hpEl.querySelector('.hv');
  let T = 0, regen = 0; const B = { fed: 0, energy: 0 }; const chips = {};
  const V = G.vitals = {
    get hp() { return S.hp; }, B,
    heal(n) { S.hp = clamp(S.hp + n, 0, 100); draw(); },
    hurt(n) { S.hp = clamp(S.hp - n, 6, 100); draw(); },
    setHp(n) { S.hp = clamp(n, 0, 100); draw(); },
    get fed() { return B.fed > T; }, get injured() { return S.hp < 35; },
    eat(it) {
      const price = Number(it.p) || 6, heal = clamp(Math.round(6 + Math.sqrt(price) * 2.2), 8, 45); V.heal(heal);
      const drink = DRINKISH.test(it.e || '') && !FOODISH.test(it.e || '');
      if (drink) { B.energy = T + 120; G.toast(`${it.e} ${it.n}… Energised ⚡ +${heal} HP · you walk faster for 2 min`, 3600); }
      else { B.fed = T + (price >= 20 ? 260 : 160); G.toast(`${it.e} ${it.n}… yum! Well-fed 🍽️ +${heal} HP · heal faster & hospital bills −70% for ${price >= 20 ? 4 : 3} min`, 4200); }
      sfx(drink ? 'gulp' : 'ding'); drawChips();
    },
  };
  const draw = () => { hpB.style.width = S.hp + '%'; hpV.textContent = Math.round(S.hp); hpEl.classList.toggle('low', S.hp < 35); };
  const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const drawChips = () => {
    const want = []; if (B.fed > T) want.push(['fed', '🍽️ Well-fed ' + mmss(B.fed - T)]); if (B.energy > T) want.push(['energy', '⚡ Energised ' + mmss(B.energy - T)]); if (S.hp < 35) want.push(['hurt', '🤕 Injured — eat or visit the hospital']);
    for (const k in chips) if (!want.find((w) => w[0] === k)) { chips[k].remove(); delete chips[k]; }
    want.forEach(([k, t]) => { if (!chips[k]) { chips[k] = document.createElement('div'); chips[k].className = 'bchip'; vit.appendChild(chips[k]); } chips[k].textContent = t; });
  };
  draw();
  let autoT = 0, uiT = 0;
  G.upd.push((dt) => {
    if (!G.started) return; T += dt; uiT += dt; regen += dt;
    if (regen >= (V.fed ? 1.5 : 5)) { regen = 0; if (S.hp < 100) { S.hp = Math.min(100, S.hp + 1); draw(); } }
    G.speedMul = (S.hp < 35 ? 0.72 : 1) * (B.energy > T ? 1.12 : 1);
    if (uiT > 0.5) { uiT = 0; drawChips(); }
    // sitting down at a desk starts the work clock after a moment, so money really does come in
    const g = G.sitting, desk = g === 'studyChair' || (g && String(g).startsWith('off'));
    if (desk && G.work && !G.work.on && !G.cs) { autoT += dt; if (autoT > 1.4) { autoT = 0; G.work.start('Working'); } } else if (!desk) autoT = 0;
  });

  // ---------------- sunglasses ----------------
  let glasses = null;
  const setGlasses = (on) => {
    S.glasses = !!on; if (!glasses) {
      glasses = new THREE.Group(); const dark = new THREE.MeshStandardMaterial({ color: '#15121c', roughness: 0.15, metalness: 0.3 }), fr = new THREE.MeshStandardMaterial({ color: '#1a1a22', roughness: 0.4 });
      [-1, 1].forEach((sx) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.0225, 18, 12), dark); l.scale.set(1.18, 0.86, 0.3); l.position.set(sx * 0.034, 0.014, 0.087); glasses.add(l);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.09), fr); arm.position.set(sx * 0.0585, 0.016, 0.045); arm.rotation.y = -sx * 0.1; glasses.add(arm); });
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.004), fr); br.position.set(0, 0.019, 0.089); glasses.add(br); G.girl.head.add(glasses);
    }
    glasses.visible = S.glasses; G.persist && G.persist();
  };
  if (S.glasses) setGlasses(true);

  // ---------------- inventory ----------------
  const AC = () => G.girl.acc;
  const outfitIdx = (name) => OUTFITS.findIndex((o) => o.name === name);
  const ensureOutfit = (name) => { const o = PREMIUM[name]; if (o && outfitIdx(name) < 0) { OUTFITS.push(o); G.addOutfitCard && G.addOutfitCard(o, OUTFITS.length - 1); } };
  Object.keys(PREMIUM).forEach((n) => { if (S.inv.find((x) => x.n === n)) ensureOutfit(n); });
  const inv = G.inv = {
    add(it) {
      const n = it.n, def = DEF[n] || {}, k = def.k || (FOODISH.test(it.e || '') ? 'food' : DRINKISH.test(it.e || '') ? 'food' : 'thing');
      const ex = S.inv.find((x) => x.n === n); if (ex) ex.q++; else S.inv.push({ n, e: it.e || '🛍️', k, q: 1, p: it.p });
      if (k === 'dress') ensureOutfit(n); G.persist(); G.toast(`🎒 ${n} — in your bag!${k === 'dress' ? ' (also in your wardrobe 👗)' : ''}`, 3000); sfx('ding'); render();
    },
    has: (n) => !!S.inv.find((x) => x.n === n),
  };
  const isOn = (x) => { const d = DEF[x.n] || {}; if (d.k === 'dress') return G.girl.outfit === outfitIdx(x.n); if (d.k === 'glasses') return !!S.glasses; if (d.k === 'wear') { const s = AC().S; return Object.keys(d.set).every((q) => s[q] === d.set[q]); } return false; };
  const use = (x) => {
    const d = DEF[x.n] || {};
    if (d.k === 'dress') { const i = outfitIdx(x.n); if (i >= 0) { G.girl.applyOutfit(i); S.outfit = i; G.persist(); G.markPanel && G.markPanel(); G.toast('✨ You look gorgeous!', 1800); sfx('pop'); } }
    else if (d.k === 'glasses') { setGlasses(!S.glasses); sfx('pop'); }
    else if (d.k === 'wear') { if (isOn(x)) { const off = {}; Object.keys(d.set).forEach((q) => { off[q] = q === 'shoe' || q === 'purse' ? 'auto' : q === 'shoeCol' ? -1 : (q === 'gem' || q === 'metal' || q === 'purseCol') ? AC().S[q] : 'none'; }); AC().set(off); } else AC().set(d.set); S.acc = AC().get(); G.persist(); G.markPanel && G.markPanel(); sfx('ting'); }
    else if (x.k === 'food') { x.q--; if (x.q <= 0) S.inv.splice(S.inv.indexOf(x), 1); V.eat({ e: x.e, n: x.n, p: x.p || 20 }); G.persist(); }
    render();
  };
  const panel = document.createElement('div'); panel.id = 'invp'; panel.innerHTML = '<div class="box"><h3>🎒 My bag</h3><p>Everything you buy lands here. Tap to wear it, or eat it!</p><div class="grid"></div><button class="close">Close</button></div>'; document.body.appendChild(panel);
  const grid = panel.querySelector('.grid');
  function render() {
    grid.innerHTML = ''; if (!S.inv.length) { grid.style.display = 'block'; grid.innerHTML = '<div class="empty">Nothing yet — go shopping in town! 🛍️<br>Clothes, jewellery and sweets you buy will show up here.</div>'; return; } grid.style.display = 'grid';
    S.inv.forEach((x) => { const d = DEF[x.n] || {}, on = isOn(x), b = document.createElement('div'); b.className = 'it' + (on ? ' on' : '');
      b.innerHTML = `<span class="e">${x.e}</span><div><b>${x.n}${x.q > 1 ? ' ×' + x.q : ''}</b><small>${d.k === 'dress' ? 'Outfit' : d.k === 'glasses' ? 'Accessory' : d.k === 'wear' ? 'Jewellery & style' : x.k === 'food' ? 'Yummy — heals you' : 'Keepsake'}</small></div>`;
      if (d.k || x.k === 'food') { const bt = document.createElement('button'); bt.textContent = x.k === 'food' ? 'Eat 😋' : on ? 'Take off' : 'Wear'; bt.onclick = () => use(x); b.appendChild(bt); } grid.appendChild(b); });
  }
  const openInv = () => { if (G.modalOpen || G.shopOpen || G.cs) return; render(); panel.classList.add('on'); G.menuOpen = true; G.invOpen = true; sfx('pop'); };
  const closeInv = () => { panel.classList.remove('on'); G.menuOpen = false; G.invOpen = false; };
  ib.onclick = openInv; panel.querySelector('.close').onclick = closeInv; panel.addEventListener('pointerdown', (e) => { if (e.target === panel) closeInv(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && G.invOpen) closeInv(); else if ((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.metaKey && G.started && !G.invOpen && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) openInv(); });

  // ---------------- a car hits her ----------------
  let busy = false;
  TR.onHitWalker = (c) => {
    if (busy || G.cs || G.sitting || G.modalOpen || G.menuOpen) return;
    busy = true; const P = G.player; P.safe = true; const zebra = onZebra(P.x, P.z), fed = V.fed;
    const dmg = Math.round((fed ? 0.6 : 1) * (30 + Math.random() * 22)); V.hurt(dmg);
    sfx('ouch'); G.toast(zebra ? '💥 Ouch!! A car hit you on the zebra crossing!' : '💥 Ouch!! A car hit you!', 2600);
    const hosp = findPlace('hospital');
    G.cine([
      { ms: 900, black: true, html: '<big>💥</big>Everything goes dark…' },
      { ms: 1900, html: '<big>🚑</big>Ambulance → City Hospital' },
      { ms: 2600, html: '<big>🏥</big>Dr. Meera: “Only bruises, Nia! You’re very lucky. Please look both ways next time 🙈”', fn: () => { if (hosp) { P.x = hosp.x; P.z = hosp.z + 1.4; } else { P.x = 26; P.z = 54.5; } P.h = 0; P.y = G.groundY(P.x, P.z); P.lvl = 0; } },
      { ms: 800, black: false },
    ]).then(() => {
      const done = () => { V.setHp(Math.max(S.hp, 80)); setTimeout(() => { P.safe = false; busy = false; }, 3000); };
      if (zebra) {
        const comp = Math.round((3 + Math.random() * 7) * 100) * 1000;
        G.modal({ icon: '🚗', title: 'The driver is so sorry!', body: `<b>The driver</b> rushed to the hospital: “Madam, I’m <b>so sorry</b> — you were on the zebra crossing and I should have stopped! Please forgive me 🙏”<br><br>He pays <b>all your hospital bills</b> and gives you <b>${G.money.fmt(comp)}</b> for your trouble.`, buttons: [{ t: 'Accept his apology 🤝', fn: () => { G.money.earn(comp, 'Compensation from driver 🚗'); G.toast('✅ Hospital bills paid by the driver. Rest well, Nia 💕', 3600); done(); } }] });
      } else {
        const full = Math.round((2 + Math.random() * 6) * 100) * 1000, bill = fed ? Math.round(full * 0.3) : full;
        const note = fed ? `<br>🍽️ <b>You ate well earlier, so you healed faster:</b> bill −70% (you saved ${G.money.fmt(full - bill)}).` : '<br><small>Tip: a good meal before a bumpy day lowers hospital bills 🍽️</small>';
        G.modal({ icon: '🏥', title: 'City Hospital — bill', body: `Treatment + ambulance: <b>${G.money.fmt(bill)}</b>${note}<br><br>👮 Officer Khan: “You weren’t on the <b>zebra crossing</b>, madam — please cross at the stripes!”`, buttons: [{ t: 'Pay the bill 💳', fn: () => { if (!G.money.can(bill)) { G.money.earn(bill, 'Boyfriend covered you 💕', true); G.toast('💕 Your boyfriend lent you the money — you owe him a date!', 3200); } G.money.spend(bill, 'City Hospital 🏥 treatment'); G.toast('🏥 Bill paid: ' + G.money.fmt(bill) + ' — take care, Nia 💕', 4200); done(); } }] });
      }
    });
  };
}
