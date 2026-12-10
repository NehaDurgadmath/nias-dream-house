import { THREE, G, clamp } from './util.js';
import { KEEPERS, PLACES } from './places.js';
import { sfx, musicStart, musicStop } from './sfx.js';
import { burstHearts } from './animals.js';

// ---- what you can buy in each place, and what happens when you do ----
const E = (e, n, p, t = 'eat', x) => ({ e, n, p, t, x });
const MENUS = {
  cafe: { icon: '☕', title: 'Pastel Café', hi: 'What would you like, Nia?', items: [E('☕', 'Cappuccino', 6), E('🧋', 'Iced mango latte', 7), E('🍫', 'Hot chocolate', 6), E('🍵', 'Matcha latte', 8), E('🥐', 'Butter croissant', 5), E('🥪', 'Veg club sandwich', 11), E('🥞', 'Pancake stack', 14), E('🍰', 'Slice of cake for bf 💕', 9, 'gift')] },
  restaurant: { icon: '🍽️', title: 'Saffron & Spice', hi: 'All vegetarian, made fresh 🌿', items: [E('🧆', 'Paneer butter masala + naan', 24), E('🍚', 'Veg dum biryani', 18), E('🥞', 'Masala dosa', 14), E('🍝', 'Pasta alfredo', 22), E('🍕', 'Margherita pizza', 20), E('🍮', 'Gulab jamun', 8), E('🍽️', 'Chef’s royal thali', 320), E('🥂', 'Candle-light dinner for two 💕', 480)] },
  cake: { icon: '🍰', title: 'Sugar Cloud Cakes', hi: 'Fresh from the oven 🎂', items: [E('🍰', 'Strawberry slice', 9), E('🍫', 'Chocolate truffle slice', 10), E('🎂', 'Red velvet slice', 12), E('🧁', 'Cupcake box (6)', 18, 'gift'), E('🎂', 'Whole chocolate cake', 45, 'gift'), E('🎂', 'Three-tier birthday tower', 240, 'gift')] },
  cookie: { icon: '🍪', title: 'Cookie Jar', hi: 'Warm cookies, straight from the oven!', items: [E('🍪', 'Choc-chip cookie', 3), E('🍪', 'Double-choc cookie', 3.5), E('🥛', 'Cookies & cold milk', 7), E('🍪', 'Cookie box (12)', 24, 'gift'), E('🧋', 'Cookie-dough shake', 9), E('🍪', 'Giant heart cookie 💗', 15, 'gift')] },
  jewel: { icon: '💍', title: 'Nia Jewels', hi: 'Everything sparkles for you ✨', items: [E('📿', 'Pearl necklace', 3200, 'gift'), E('💎', 'Diamond studs', 8500, 'gift'), E('🪙', 'Gold bangles (set)', 15000, 'gift'), E('⌚', 'Classic watch', 9000, 'gift'), E('💍', 'Solitaire ring', 250000, 'gift'), E('👑', 'Sparkly tiara', 1200000, 'gift')] },
  clothes: { icon: '👗', title: 'Closet Candy', hi: 'New collection just landed 💜', items: [E('👗', 'Silk dress', 420, 'bag'), E('👠', 'Block heels', 250, 'bag'), E('🥻', 'Designer saree', 2400, 'bag'), E('👜', 'Little leather purse', 1800, 'bag'), E('👟', 'White sneakers', 180, 'bag'), E('🕶️', 'Sunglasses', 160, 'bag'), E('🧥', 'Cosy jacket', 320, 'bag')], extra: [{ t: 'Try my outfits at the mirror 🪞', fn: () => G.openWardrobe && G.openWardrobe('outfit') }] },
  cinema: { icon: '🎬', title: 'Moonlight Cinema', hi: 'Pick a show 🍿', items: [E('💜', 'Love in Lavender', 30, 'movie', 'A tender love story under purple skies. You cry a little 🥹'), E('🦖', 'Dino Dash', 30, 'movie', 'A tiny dinosaur on a big adventure! You laugh so hard 😂'), E('🌧️', 'The Last Monsoon', 30, 'movie', 'Rain, chai and second chances. So beautiful ☔'), E('🍿', 'Large popcorn', 9), E('🥤', 'Fizzy drink', 5)] },
  pub: { icon: '🍹', title: 'Neon Mocktail Pub', hi: 'Mocktails and good music 🎶', items: [E('🍹', 'Virgin mojito', 9), E('🍸', 'Blue lagoon', 10), E('🍓', 'Strawberry fizz', 9), E('🥭', 'Mango lassi', 7), E('🍋', 'Pink lemonade', 6), E('🎶', 'Start the party music', 0, 'party')] },
  hospital: { icon: '🏥', title: 'City Hospital', hi: 'How can we help, Nia?', items: [E('🩺', 'Full health check-up', 350, 'health', 'Dr. Meera: “All clear — healthy as ever!” 💚'), E('💉', 'Vitamin shot', 90, 'health', 'Quick pinch… and you feel amazing ✨'), E('💊', 'Vitamins for the month', 40)] },
  police: { icon: '🚓', title: 'Police Station', hi: 'Drive safe, madam!', items: [E('🤝', 'Donate to the police welfare fund', 50000, 'donate'), E('👋', 'Just say hello', 0, 'hello')] },
  office: { icon: '🏢', title: 'Nia & Co. Office', hi: 'Your desk is ready, boss! Sit at any desk and type 💻', items: [] },
  beach: { icon: '🍹', title: 'Sunny Beach Shack', hi: 'Fresh and chilled, right on the sand 🌴', items: [E('🥥', 'Fresh coconut water', 5), E('🥭', 'Mango smoothie', 7), E('🍦', 'Strawberry ice cream', 5), E('🌽', 'Masala corn on the cob', 4), E('🍋', 'Lemon soda', 3), E('🍉', 'Watermelon slices', 4), E('🍹', 'Virgin pina colada', 9), E('🧴', 'Sunscreen + sunnies', 25, 'bag')] },
  hillcafe: { icon: '☕', title: 'Cloud Hill Café', hi: 'Chai with a view 🌄', items: [E('🍵', 'Masala chai', 4), E('☕', 'Hot chocolate', 6), E('🥐', 'Warm croissant', 5), E('🧇', 'Honey waffle', 9), E('🍰', 'Blueberry cheesecake slice', 10), E('🥪', 'Grilled veg sandwich', 11), E('🥧', 'Apple pie', 8), E('🍪', 'Cookie box for bf 💕', 14, 'gift')] },
  temple: { icon: '🛕', title: 'Shree Ganesh Mandir', hi: 'Ganpati Bappa Morya! 🙏', items: [E('🪔', 'Light a diya', 5, 'pray', 'The diya glows warm… you feel peaceful 🪔'), E('🌼', 'Offer marigold flowers', 11, 'pray', 'You lay the flowers at Bappa’s feet 🌼'), E('🥥', 'Offer a coconut', 15, 'pray', 'The coconut cracks clean — a good sign 🥥'), E('🍬', 'Offer modak', 21, 'pray', 'Bappa’s favourite modak 💛'), E('🔔', 'Ring the temple bell', 0, 'bell'), E('🙏', 'Donate to the temple', 1000, 'donate')] },
};
const CONTACTS = [['mom', 'Mom'], ['dad', 'Dad'], ['bro', 'Bro'], ['bf', 'Bf 💕'], ['b1', 'Bestie 1'], ['b2', 'Bestie 2']];
const CSS = `
#shop{position:fixed;inset:0;z-index:58;display:none;align-items:center;justify-content:center;background:rgba(60,20,40,.4);backdrop-filter:blur(3px)}
#shop.on{display:flex}
#shop .sc{width:min(560px,94vw);max-height:88vh;display:flex;flex-direction:column;background:rgba(255,248,251,.98);border:2px solid var(--line);border-radius:28px;padding:16px 16px 12px;box-shadow:0 18px 60px rgba(120,30,70,.35);animation:mpop .22s ease-out}
#shop .sh{display:flex;align-items:center;gap:12px;margin-bottom:8px}#shop .sh .si{font-size:40px}#shop .sh h3{margin:0;font-size:21px}#shop .sh p{margin:0;font-size:13.5px;opacity:.75}
#shop .sw{flex:none;font-size:13px;font-weight:700;color:#2b8a3e;background:#e8f7ec;border-radius:12px;padding:3px 10px;margin-left:auto;white-space:nowrap}
#shop .sl{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:2px}
#shop .it{font:inherit;border:1.5px solid var(--line);background:#fff;border-radius:16px;padding:9px 8px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--ink)}
#shop .it:active{transform:scale(.96)}#shop .it .e{font-size:30px}#shop .it b{font-size:13.5px;line-height:1.15;text-align:center}#shop .it i{font-style:normal;font-weight:800;color:#d6336c;font-size:14px}
#shop .sf{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#shop .sf button{flex:1 1 40%;font:inherit;font-weight:700;border:0;border-radius:15px;padding:10px;cursor:pointer;background:#fff;border:1.5px solid var(--line);color:var(--ink)}#shop .sf button.pri{background:linear-gradient(135deg,#ff8fb8,#ff5c8f);color:#fff;border:0}
`;
export function initShops() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'shop'; el.innerHTML = '<div class="sc"><div class="sh"><span class="si"></span><div><h3></h3><p></p></div><span class="sw"></span></div><div class="sl"></div><div class="sf"></div></div>'; document.body.appendChild(el);
  const q = (s) => el.querySelector(s); const S = G.save; S.bag = S.bag || [];
  const P = () => G.player; let cur = null, prevMenu = false;
  const refresh = () => { q('.sw').textContent = G.money.short(G.money.bal); };
  const close = () => { if (!cur) return; cur = null; el.classList.remove('on'); G.shopOpen = false; G.menuOpen = prevMenu; };
  const eat = (it) => { if (G.vitals) G.vitals.eat(it); else G.toast(it.e + ' ' + it.n + '… so good! 😋', 2600); const p = P(); burstHearts(p.x, 1.8, p.z, 3); };
  const gift = (it) => {
    G.modal({ icon: it.e, title: 'Who is this for?', body: it.n + ' — ' + G.money.fmt(it.p), row: true, buttons: [...CONTACTS.map(([id, nm]) => ({ t: nm, fn: () => { if (!G.money.spend(it.p, it.n + ' (gift)')) return; G.toast('🎁 Sent to ' + nm + '!', 2400); sfx('chime'); G.phone && G.phone.gift(id, it); const p = P(); burstHearts(p.x, 1.8, p.z, 4); } })), { t: 'Keep it for me 💖', fn: () => { if (!G.money.spend(it.p, it.n)) return; G.inv.add(it); } }, { t: 'Never mind', alt: true, fn: () => {} }] });
  };
  const buy = (id, it) => {
    if (!G.money.can(it.p)) { G.toast('Not enough money for that 😅'); return; }
    if (it.t === 'gift') { gift(it); return; }
    if (it.t === 'party') { musicStart('party'); G.toast('🎶 Music on! Dance, Nia!', 3000); setTimeout(() => { if (!G.cs) musicStop(); }, 45000); return; }
    if (it.t === 'bell') { sfx('bell'); G.toast('🔔 Ding-dong… the bell echoes 🙏', 2600); return; }
    if (it.t === 'hello') { G.toast('Officer Khan: “Always a pleasure, madam. Stay safe!” 👮', 3200); return; }
    if (!G.money.spend(it.p, it.n)) return;
    if (it.t === 'eat') eat(it);
    else if (it.t === 'bag') { G.inv.add(it); }
    else if (it.t === 'movie') { close(); G.cine([{ ms: 1400, black: true, html: '<big>🎬</big>Moonlight Cinema' }, { ms: 3400, html: '<big>' + it.e + '</big>“' + it.n + '”<br><small>🍿 lights down… popcorn… </small>' }, { ms: 3200, html: '<big>🥹</big>' + it.x }, { ms: 600, black: false }]).then(() => { const p = P(); burstHearts(p.x, 1.8, p.z, 5); sfx('aww'); }); }
    else if (it.t === 'health') { close(); G.vitals && G.vitals.setHp(100); G.cine([{ ms: 1200, black: true, html: '<big>🩺</big>City Hospital' }, { ms: 3000, html: '<big>💚</big>' + it.x }, { ms: 500, black: false }]); }
    else if (it.t === 'pray') { close(); sfx('bell'); G.cine([{ ms: 1000, black: true, html: '<big>🙏</big>' }, { ms: 3000, html: '<big>' + it.e + '</big>' + it.x }, { ms: 500, black: false }]).then(() => { G.toast('Blessings received 💛 +1 peace', 2400); }); }
    else if (it.t === 'donate') { G.toast('Thank you for the kindness, Nia 💛', 2800); sfx('chime'); }
    refresh();
  };
  const open = (id) => {
    const m = MENUS[id]; if (!m || G.modalOpen) return; const kp = KEEPERS.find((k) => k.id === id);
    prevMenu = !!G.menuOpen; G.menuOpen = true; G.shopOpen = true; cur = id; q('.si').textContent = m.icon; q('h3').textContent = m.title; q('.sh p').textContent = (kp ? kp.name + ': ' : '') + m.hi; refresh();
    const L = q('.sl'); L.innerHTML = '';
    m.items.forEach((it) => { const b = document.createElement('button'); b.className = 'it'; b.innerHTML = `<span class="e">${it.e}</span><b>${it.n}</b><i>${it.p ? G.money.fmt(it.p) : 'free'}</i>`; b.onclick = () => { sfx('click'); buy(id, it); }; L.appendChild(b); });
    const F = q('.sf'); F.innerHTML = ''; (m.extra || []).forEach((x) => { const b = document.createElement('button'); b.className = 'pri'; b.textContent = x.t; b.onclick = () => { close(); x.fn(); }; F.appendChild(b); });
    if (id === 'office') {
      const lv = S.lap || 0, cost = 5000000 * Math.pow(2, lv), b = document.createElement('button'); b.className = 'pri';
      b.textContent = lv >= 5 ? 'Laptop fully upgraded 💎' : 'Upgrade laptop (+25% pay) ' + G.money.fmt(cost); b.onclick = () => { if (lv >= 5) return; if (G.money.spend(cost, 'Laptop upgrade 💻')) { S.lap = lv + 1; G.persist(); G.toast('💻 Faster laptop! Pay is now ×' + (1 + 0.25 * S.lap), 3000); sfx('cheer'); close(); } }; F.appendChild(b);
    }
    const c = document.createElement('button'); c.textContent = 'Close'; c.onclick = () => { sfx('click'); close(); }; F.appendChild(c);
    el.classList.add('on'); sfx('pop');
    if (kp) { kp.wave = 2.5; }
  };
  el.addEventListener('pointerdown', (e) => { if (e.target === el) close(); });
  G.shop = { open, close, menus: MENUS };

  // ---- shopkeepers: wake up when you are near, look at you, say hello when you come in ----
  const greeted = {};
  G.upd.push((dt, t) => {
    const p = P(); if (!p) return;
    for (const k of KEEPERS) {
      const d = Math.hypot(k.x - p.x, k.z - p.z); const on = d < 30; if (k.p.root.visible !== on) k.p.root.visible = on; if (!on) continue;
      const tx = Math.atan2(p.x - k.x, p.z - k.z); k.p.root.rotation.y += ((((tx - k.p.root.rotation.y) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 3);
      k.p.lookTarget = d < 12 ? { x: p.x, y: 1.5, z: p.z } : null; k.p.smile = 1; k.p.speed = 0;
      k.wave -= dt; if (k.wave > 0) { k.p.armMode = 'wave'; k.p.arm = Math.min(1, (k.p.arm || 0) + dt * 4); } else if (k.p.armMode === 'wave') { k.p.armMode = 'none'; }
      if (k.p.armMode === 'none') k.p.arm = Math.max(0, (k.p.arm || 0) - dt * 4);
      k.p.update(dt, t);
      const pl = PLACES.find((x) => x.id === k.id); const r = pl && pl.rect;
      if (r && p.x > r[0] + 0.6 && p.x < r[2] - 0.6 && p.z > r[1] + 0.9 && p.z < r[3] - 0.5 && !greeted[k.id]) { greeted[k.id] = 1; k.wave = 3; G.say({ x: k.x, y: 0.15, z: k.z }, k.line, 3600); }
      if (r && (p.x < r[0] - 4 || p.x > r[2] + 4 || p.z < r[1] - 6)) greeted[k.id] = 0;
    }
  });

  // ---- giant wheel ----
  G.shop.wheel = () => {
    G.modal({ icon: '🎡', title: 'Giant Wheel', body: 'One lovely ride over the city — ' + G.money.fmt(40) + ' 🌆', buttons: [{ t: 'Ride! 🎡', fn: () => ride() }, { t: 'Not now', alt: true, fn: () => {} }] });
  };
  function ride() {
    if (!G.money.spend(40, 'Giant wheel 🎡')) return; const W = G.wheel, girl = G.girl, pl = P(); const v = new THREE.Vector3(); let T = 0; const dur = 30, saved = { menu: G.menuOpen }; G.menuOpen = true; let shot = false;
    G.seats.wheelCab = { node: W.gond[0], off: { x: 0, y: -1.82, z: 0 }, y: 0.5, h: 0, exit: { x: W.x - 7, z: W.z + 7 }, label: 'Giant wheel', pose: 'sit' };
    G.sit('wheelCab'); W.speed = 0.2; sfx('whoosh'); G.toast('Hold on tight… up we go! 🎡  (👀 My eyes · 🧍 Me · 🔭 Top)', 3600);
    G.camOverride = (c, dt) => {
      T += dt; const pv = W.gond[0]; pv.getWorldPosition(v); const look = Math.sin(T * 0.35) * 0.9; const seat = G.seats.wheelCab; if (seat) seat.h = look;
      let fov = 75;
      if (G.view === 'third') { const a = T * 0.22 + 0.6; c.position.set(v.x + Math.sin(a) * 6.5, v.y + 0.6, v.z + Math.cos(a) * 6.5); c.lookAt(v.x, v.y - 1.7, v.z); fov = 55; }
      else if (G.view === 'top') { c.position.set(v.x + 3, v.y + 20, v.z + 9); c.lookAt(v.x, v.y - 1.5, v.z); fov = 55; }
      else { c.position.set(v.x, v.y - 0.75, v.z); c.lookAt(v.x + Math.sin(look) * 40, v.y - 6 - Math.sin(T * 0.4) * 2, v.z + Math.cos(look) * 40); }
      if (Math.abs(c.fov - fov) > 0.1) { c.fov = fov; c.updateProjectionMatrix(); }
      if (!shot && v.y > W.hub + W.R - 3) { shot = true; G.phone && G.phone.snap('Top of the Giant Wheel 🎡', true); G.toast('📸 What a view! Photo saved to your phone', 3200); sfx('shutter'); }
      if (T > dur) { G.camOverride = null; W.speed = 0.06; G.standUp(); G.menuOpen = saved.menu; pl.x = W.x - 7; pl.z = W.z + 7; c.fov = 65; c.updateProjectionMatrix(); G.toast('That was magical ✨', 2400); burstHearts(pl.x, 1.8, pl.z, 4); }
    };
  }
}
