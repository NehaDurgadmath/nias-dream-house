import { G, clamp, resolve } from './util.js';
import { sfx } from './sfx.js';
import { allPlaces, findPlace } from './gps.js';
import { TR } from './traffic.js';
import { bounds, xLines, zLines, RWIDTH } from './city.js';

// ---- Nia's phone: camera, photos, Instagram, contacts + chats, bank, map ----
const CON = [
  { id: 'mom', n: 'Mom', e: '👩', c: '#ffc2d8' }, { id: 'dad', n: 'Dad', e: '👨', c: '#bcd8ff' }, { id: 'bro', n: 'Bro', e: '🧑', c: '#c9f0d8' },
  { id: 'bf', n: 'Bf 💕', e: '🧑‍🦱', c: '#e0d0ff' }, { id: 'b1', n: 'Bestie 1', e: '💁‍♀️', c: '#ffd9a8' }, { id: 'b2', n: 'Bestie 2', e: '👩‍🎤', c: '#ffc8f0' },
];
const CMAP = Object.fromEntries(CON.map((c) => [c.id, c]));
const SCRIPT = {
  mom: { hi: ['Beta! How are you? Did you eat?', 'Hello my jaan 😘 Eat something, ok?'], love: ['I love you more, beta ❤️', 'Always so proud of you, Nia 🥹'], food: ['Eat dal-chawal and a glass of milk. Not only Maggi!', 'Did you eat vegetables today?? 🥦'], plan: ['Plan your tickets home soon, ok? ✈️', 'Call Nani on Sunday, she misses you 🥺'], miss: ['Come home soon… I will make your favourite 🥺', 'The house is so quiet without you ❤️'] },
  dad: { hi: ['Hello Nia. All good?', 'Hi beta. Drive carefully, ok? 🚗'], love: ['Proud of you. Always. 💙', 'Love you, beta. Work hard but rest too.'], food: ['Eat on time. Health is wealth.', 'Have some fruits today, ok?'], plan: ['Let me know when you are free, we will video call.', 'Save some money also 😄'], miss: ['I miss you too, beta. Take care.', 'Come soon. Mom keeps cooking for four 😂'] },
  bro: { hi: ['Yo sis! What’s up 😎', 'Oh the famous Nia texts me!! 😂'], love: ['Ew. Love you too 😂', 'Don’t get emotional, I’m eating 🍕'], food: ['Order pizza! I’ll pay… next month 😂', 'Share your cake, you rich queen 🍰'], plan: ['I’m free! Let’s do something fun 🎮', 'Game night? You’re buying 😜'], miss: ['I miss you too, annoying sis 🥲', 'Come home, no one to fight with 😭'] },
  bf: { hi: ['Hey beautiful 😍 I was just thinking about you', 'Hi my love ❤️ how is your day?'], love: ['I love you more!! 🥰💕', 'You are my favourite person in the world ❤️'], food: ['Come home, I’ll cook your favourite 😋', 'Let’s get something yummy together 🍰'], plan: ['Date night? I’ll plan everything ✨', 'Giant Wheel at sunset? 🎡'], miss: ['Miss you every second 🥺 come home soon', 'I’m waiting for my hug 🤗'] },
  b1: { hi: ['NIAAAA 😭 finally you texted!!', 'Heyyy queen 👑 what’s the tea?'], love: ['Love you sooo much bestie 💗', 'You’re my person, always 🫶'], food: ['I’m starving!! Café? ☕', 'Let’s get cake and gossip 🍰'], plan: ['YES let’s plan something!! 🎉', 'Girls’ day out?! I’m in!!'], miss: ['I miss you!! Come hang out 😭', 'Bestie I need a hug 🥺'] },
  b2: { hi: ['Heyyy gorgeous 💖', 'Hiii! Just thinking of you!'], love: ['Aww love you too, Nia 🥹', 'You’re the best, you know that?'], food: ['Dessert first, always 🍪', 'Let’s try that new café!'], plan: ['Ooh I have ideas 😏', 'Shopping + movie? Say yes!'], miss: ['Miss our late-night talks 🥺', 'Come over!! We’ll do face masks 🧖‍♀️'] },
};
const MONEY = { mom: [500, 'for chai and fruits, beta 🍎'], dad: [1000, 'for your expenses. Save some!'], bro: [20, 'pocket money lol 😂 don’t spend it all'] };
const COMM = { mom: ['So pretty beta 😭❤️', 'Wear a jacket na!'], dad: ['Nice. Proud of you.', 'Looking good, beta.'], bro: ['Who is this model 😂', 'Photographer needs a raise'], bf: ['My whole heart 😍', 'Stunning, as always ❤️'], b1: ['QUEEN 👑🔥', 'Girl this is giving main character'], b2: ['STOP you look unreal 😭', 'Tag me next time!!'] };
const BRANDS = ['Sparkle Jewels', 'Glow Skincare', 'Closet Candy', 'Pastel Café', 'Sugar Cloud Cakes', 'Moonlight Cinema'];
const PLANS = [['cafe', 'Brunch at Pastel Café? ☕🥞'], ['cinema', 'Movie night at Moonlight Cinema? 🎬🍿'], ['cake', 'Cake therapy at Sugar Cloud?? 🍰'], ['clothes', 'Shopping spree at Closet Candy 👗🛍️'], ['jewel', 'Jewellery window-shopping 💍✨'], ['wheel', 'Giant Wheel at sunset? 🎡'], ['pub', 'Mocktails at Neon Pub 🍹🎶'], ['beach', 'BEACH DAY!! 🏖️🌅'], ['temple', 'Temple visit + chai after 🛕'], ['waterfall', 'Waterfall picnic?? 💦🧺'], ['restaurant', 'Dinner at Saffron & Spice 🍽️'], ['blossom', 'Blossom garden photoshoot 🌸📸']];
const FEED = [['b1', 'Brunch with my girls 🥞', '🥞', 'linear-gradient(135deg,#ffd3df,#ffe9a8)'], ['b2', 'New shoes, who dis 👠', '👠', 'linear-gradient(135deg,#d9c8f5,#ffc8f0)'], ['bf', 'Sunsets are better with you 🌅', '🌅', 'linear-gradient(135deg,#ffb89a,#ffd9a8)'], ['mom', 'Made your favourite today 🍛', '🍛', 'linear-gradient(135deg,#ffe3b0,#ffc2d8)'], ['bro', 'Gaming all day, no regrets 🎮', '🎮', 'linear-gradient(135deg,#bcd8ff,#c9f0d8)'], ['b1', 'Cake therapy 🍰', '🍰', 'linear-gradient(135deg,#ffd0e0,#fff0a8)']];
const pick = (a) => a[(Math.random() * a.length) | 0];
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const CSS = `
#phone{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:14px;z-index:57;width:min(350px,94vw);height:min(690px,calc(100vh - 28px));display:none;flex-direction:column;background:#1b1520;border-radius:40px;padding:11px;box-shadow:0 22px 70px rgba(80,20,60,.55);touch-action:pan-y}
#phone.on{display:flex;animation:mpop .22s ease-out}
#phone .scr{flex:1;min-height:0;border-radius:30px;overflow:hidden;display:flex;flex-direction:column;background:linear-gradient(160deg,#ffd3e3,#e6d9ff 55%,#cfe8ff);position:relative}
#phone .sb{display:flex;justify-content:space-between;padding:9px 20px 3px;font-size:12px;font-weight:700}
#phone .hd{display:flex;align-items:center;gap:8px;padding:6px 14px 8px;font-weight:800;font-size:18px}
#phone .hd button{font:inherit;border:0;background:rgba(255,255,255,.7);border-radius:12px;padding:3px 10px;cursor:pointer;color:var(--ink)}
#phone .bd{flex:1;min-height:0;overflow:auto;padding:4px 12px 10px;-webkit-overflow-scrolling:touch}
#phone .hm{height:26px;display:flex;align-items:center;justify-content:center}#phone .hm i{width:110px;height:5px;border-radius:3px;background:rgba(60,30,60,.55);cursor:pointer}
#phone .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px;padding:10px 0}
#phone .app{font:inherit;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;color:var(--ink);position:relative}
#phone .app .ic{width:54px;height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:29px;box-shadow:0 4px 10px rgba(120,40,80,.25)}#phone .app i{font-style:normal;font-size:11px;font-weight:700}
#phone .app .nb{position:absolute;right:6px;top:-4px;background:#ff3d6e;color:#fff;border-radius:9px;min-width:17px;height:17px;font-size:11px;font-weight:800;display:none;align-items:center;justify-content:center}
#phone .pcard{background:rgba(255,255,255,.82);border-radius:18px;padding:10px 12px;margin:7px 0;font-size:14px}
#phone .row{display:flex;align-items:center;gap:10px}#phone .row>.g{flex:1;min-width:0}
#phone .av{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:23px;flex:none}
#phone .btn{font:inherit;font-weight:700;font-size:13px;border:0;border-radius:13px;padding:7px 12px;cursor:pointer;background:linear-gradient(135deg,#ff8fb8,#ff5c8f);color:#fff;flex:none}#phone .btn.alt{background:#fff;color:var(--ink);border:1.5px solid var(--line)}
#phone .chips{display:flex;flex-wrap:wrap;gap:6px;padding:6px 0}#phone .chips button{font:inherit;font-size:12.5px;font-weight:600;border:1.5px solid var(--line);background:#fff;border-radius:14px;padding:5px 10px;cursor:pointer;color:var(--ink)}
#phone .msgs{display:flex;flex-direction:column;gap:6px;padding:4px 0}#phone .m{max-width:82%;padding:7px 11px;border-radius:16px;font-size:14px;line-height:1.3;background:#fff}#phone .m.me{align-self:flex-end;background:linear-gradient(135deg,#ff9ec5,#ff6b9d);color:#fff}#phone .m small{display:block;font-size:10.5px;opacity:.65;font-weight:700}
#phone .pg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}#phone .pg img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:10px;cursor:pointer;background:#ddd}
#phone .big{font-size:21px;font-weight:800;word-break:break-all;line-height:1.2}
#phone .tx{display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px dashed rgba(120,40,80,.18);font-size:13px}#phone .tx b.p{color:#1f9d4a}#phone .tx b.n{color:#e5304f}
#phone .post img,#phone .post .art{width:100%;border-radius:14px;display:block}#phone .art{aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:92px}
#phone .tabs{display:flex;gap:4px;margin-bottom:6px}#phone .tabs button{flex:1;font:inherit;font-weight:700;font-size:13px;border:0;border-radius:12px;padding:6px;background:rgba(255,255,255,.6);cursor:pointer;color:var(--ink)}#phone .tabs button.on{background:linear-gradient(135deg,#ff9ec5,#ff6b9d);color:#fff}
#phone input[type=text]{width:100%;font:inherit;border:1.5px solid var(--line);border-radius:12px;padding:8px 10px;margin:6px 0;background:#fff;color:var(--ink);user-select:text;-webkit-user-select:text}
#pmap{width:100%;border-radius:16px;background:#cfe8d4;display:block;touch-action:manipulation}
#phoneX{position:fixed;z-index:58;right:max(18px,env(safe-area-inset-right));top:14px;display:none;font:inherit;font-weight:800;border:0;border-radius:14px;padding:5px 12px;background:rgba(255,255,255,.9);cursor:pointer}
#camhud{position:fixed;left:0;right:0;bottom:0;z-index:56;display:none;align-items:center;justify-content:center;gap:16px;padding:14px 10px max(18px,env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(40,10,30,.55),transparent)}
#camhud.on{display:flex}#camhud button{font:inherit;font-weight:700;border:0;border-radius:50%;width:54px;height:54px;font-size:24px;cursor:pointer;background:rgba(255,255,255,.88)}#camhud .sh{width:74px;height:74px;font-size:30px;background:#fff;border:5px solid #ff8fb8}
#camfx{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:59;transition:opacity .35s}
#camfx.on{opacity:.9;transition:none}
#camvf{position:fixed;inset:9% 6% 18%;border:2.5px solid rgba(255,255,255,.7);border-radius:20px;pointer-events:none;z-index:55;display:none;box-shadow:0 0 0 2000px rgba(0,0,0,.08)}
#camvf.on{display:block}
@media (max-width:520px){#phone{right:3vw;bottom:8px;height:calc(100vh - 16px)}}
`;
const APPS = [['cam', '📷', 'Camera', '#ffd9e6'], ['photos', '🖼️', 'Photos', '#d9ecff'], ['ig', '📸', 'Instagram', '#ffd0ea'], ['contacts', '👥', 'Contacts', '#d6f5e1'], ['gg', '💬', 'Girl Gang', '#ffe0f2'], ['bank', '🏦', 'Bank', '#d8f0d0'], ['map', '🗺️', 'Maps', '#e0e8ff'], ['cabs', '🚕', 'Cab', '#fff0b8']];

export function initPhone() {
  const S = G.save; S.chat = S.chat || {}; S.posts = S.posts || []; S.followers = S.followers || 12480; S.plans = S.plans || [];
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  let photos = []; try { photos = JSON.parse(localStorage.getItem('nia_photos') || '[]'); } catch (e) { photos = []; }
  const savePhotos = () => { for (let n = 0; n < 6; n++) { try { localStorage.setItem('nia_photos', JSON.stringify(photos)); return; } catch (e) { photos.pop(); } } };
  const root = document.createElement('div'); root.id = 'phone'; root.innerHTML = '<div class="scr"><div class="sb"><span class="tm"></span><span>5G 🔋</span></div><div class="hd"></div><div class="bd"></div><div class="hm"><i data-a="home"></i></div></div>'; document.body.appendChild(root);
  const xb = document.createElement('button'); xb.id = 'phoneX'; xb.textContent = '✕ Close'; document.body.appendChild(xb);
  const camhud = document.createElement('div'); camhud.id = 'camhud'; camhud.innerHTML = '<button data-c="x">✕</button><button data-c="pose">💃</button><button class="sh" data-c="shot">📸</button><button data-c="flip">🤳</button><button data-c="gal">🖼️</button>'; document.body.appendChild(camhud);
  const camfx = document.createElement('div'); camfx.id = 'camfx'; document.body.appendChild(camfx); const vf = document.createElement('div'); vf.id = 'camvf'; document.body.appendChild(vf);
  const $b = root.querySelector('.bd'), $h = root.querySelector('.hd'), $t = root.querySelector('.tm'); const btn = document.getElementById('phoneBtn'), bdg = btn.querySelector('.bd');
  let V = { app: 'home' }, openFlag = false, prevMenu = false, unread = 0, prevView = 'third', selfie = false;
  const badge = () => { bdg.textContent = unread; btn.classList.toggle('has', unread > 0); const nb = root.querySelector('.nb[data-n="gg"]'); if (nb) { nb.textContent = unread; nb.style.display = unread ? 'flex' : 'none'; } };
  const clock = () => { const d = new Date(); $t.textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const head = (title, back) => { $h.innerHTML = (back ? '<button data-a="' + back + '">‹</button>' : '') + '<span>' + title + '</span>'; };
  const near = (p) => Math.round(Math.hypot(p.x - G.player.x, p.z - G.player.z));
  const dist = (m) => (m < 1000 ? m + ' m' : (m / 1000).toFixed(1) + ' km');
  const chat = (id) => (S.chat[id] = S.chat[id] || []);
  const say = (id, from, t, extra) => { const L = chat(id); L.push({ f: from, t, ...(extra || {}) }); if (L.length > 40) L.shift(); G.persist(); if (from !== 'me' && !(openFlag && V.app === (id === 'gg' ? 'gg' : 'chat') && V.id === id)) { unread++; badge(); } };

  // ---------- views ----------
  const R = {
    home() {
      head('📱 Nia’s phone'); const g = APPS.map(([a, e, n, c]) => `<button class="app" data-a="${a}"><span class="ic" style="background:${c}">${e}</span><i>${n}</i>${a === 'gg' ? '<span class="nb" data-n="gg"></span>' : ''}</button>`).join('');
      return `<div class="pcard"><div style="font-size:12px;opacity:.7">Balance</div><div class="big">${G.money.fmt(G.money.bal)}</div></div><div class="grid">${g}</div><div class="pcard" style="font-size:12.5px">💡 Tip: tap <b>Camera</b> for selfies, post them on <b>Instagram</b>, and use <b>Maps</b> to find the shops, beach, waterfall…</div>`;
    },
    photos() {
      head('🖼️ Photos', 'home'); if (!photos.length) return '<div class="pcard">No photos yet — open the Camera 📷 and take some!</div>';
      return '<div class="pg">' + photos.map((p, i) => `<img src="${p.d}" data-a="photo" data-i="${i}">`).join('') + '</div>';
    },
    photo() {
      head('Photo', 'photos'); const p = photos[V.i]; if (!p) return '<div class="pcard">Gone!</div>';
      return `<div class="post"><img src="${p.d}"></div><div class="pcard" style="font-size:13px">${esc(p.c || 'Memory ✨')}</div><div class="row"><button class="btn" data-a="igpost" data-i="${V.i}">📸 Post it</button><button class="btn alt" data-a="delph" data-i="${V.i}">🗑️ Delete</button></div>`;
    },
    ig() {
      head('📸 Instagram', 'home'); V.tab = V.tab || 'home'; const tabs = ['home', 'profile', 'activity'].map((t) => `<button data-a="igtab" data-t="${t}" class="${V.tab === t ? 'on' : ''}">${{ home: '🏠 Feed', profile: '👤 Me', activity: '❤️ Activity' }[t]}</button>`).join('');
      let body = '';
      if (V.tab === 'home') {
        const mine = S.posts.map((p, i) => `<div class="pcard post"><div class="row"><span class="av" style="background:#ffd0e6">💗</span><b>nia.dreamhouse</b></div><img src="${p.d}" style="margin-top:6px"><div style="margin-top:6px">❤️ <b>${likes(p).toLocaleString()}</b> likes</div><div><b>nia.dreamhouse</b> ${esc(p.c)}</div></div>`).join('');
        const feed = FEED.map(([w, cap, art, bg], i) => `<div class="pcard post"><div class="row"><span class="av" style="background:${CMAP[w].c}">${CMAP[w].e}</span><b>${CMAP[w].n.replace(' 💕', '').toLowerCase().replace(' ', '')}</b></div><div class="art" style="background:${bg};margin-top:6px">${art}</div><div style="margin-top:6px"><span data-a="like" style="cursor:pointer">🤍</span> <b>${(120 + i * 83).toLocaleString()}</b> likes</div><div>${esc(cap)}</div></div>`).join('');
        body = '<button class="btn" data-a="igpost" style="width:100%;margin-bottom:4px">＋ New post</button>' + mine + feed;
      } else if (V.tab === 'profile') {
        body = `<div class="pcard row"><span class="av" style="background:#ffd0e6;width:66px;height:66px;font-size:36px">💗</span><div class="g"><b style="font-size:17px">nia.dreamhouse</b><div style="display:flex;gap:16px;margin-top:4px;font-size:13px"><span><b>${S.posts.length}</b><br>posts</span><span><b>${Math.round(followers()).toLocaleString()}</b><br>followers</span><span><b>312</b><br>following</span></div></div></div><div class="pcard" style="font-size:13px">Nia ✨ living in my dream house 🏡💗</div>` + (S.posts.length ? '<div class="pg">' + S.posts.map((p) => `<img src="${p.d}">`).join('') + '</div>' : '<div class="pcard">No posts yet. Take a photo and share it!</div>');
      } else {
        const ev = []; S.posts.forEach((p, pi) => { const age = (Date.now() - p.ts) / 1000; if (age > 8) ev.push(['❤️', `<b>mom</b> and <b>${Math.max(3, likes(p) - 1).toLocaleString()}</b> others liked your post`, p.ts + 8000]); (p.com || []).forEach((c) => { if (age > c.at) ev.push(['💬', `<b>${CMAP[c.w].n.toLowerCase().replace(/ 💕| /g, '')}</b>: ${esc(c.t)}`, p.ts + c.at * 1000]); }); if (p.collab && age > 35) ev.push(['🤝', `<b>${p.collab.brand}</b> wants to collaborate — ${G.money.fmt(p.collab.amt)}${p.collab.st === 'offer' ? ` <button class="btn" data-a="collab" data-i="${pi}">Accept 🤝</button>` : p.collab.st === 'taken' ? ' ✅ done' : ' (declined)'}`, p.ts + 35000]); });
        ev.sort((a, b) => b[2] - a[2]); body = ev.length ? ev.map((e) => `<div class="pcard row"><span style="font-size:22px">${e[0]}</span><div class="g" style="font-size:13px">${e[1]}</div></div>`).join('') : '<div class="pcard">Nothing yet — share a post and watch the love roll in 💗</div>';
      }
      return `<div class="tabs">${tabs}</div>${body}`;
    },
    igpost() {
      head('New post', 'ig'); if (!photos.length) return '<div class="pcard">Take a photo first! Open the Camera 📷</div>';
      const i = V.i ?? 0, p = photos[i];
      return `<div class="post"><img src="${p.d}"></div><div class="pg" style="margin:6px 0;grid-template-columns:repeat(6,1fr)">${photos.slice(0, 12).map((q, k) => `<img src="${q.d}" data-a="igsel" data-i="${k}" style="${k === i ? 'outline:3px solid #ff5c8f' : ''}">`).join('')}</div><input type="text" id="igcap" placeholder="Write a caption…" value="${esc(V.cap || '')}"><div class="chips">${['✨ vibes', '💗 love this', '🌸 so pretty', '🏡 dream house', '🌅 golden hour', '🎡 magical day'].map((c) => `<button data-a="igchip" data-t="${c}">${c}</button>`).join('')}</div><button class="btn" data-a="igshare" style="width:100%">Share to Instagram 💗</button>`;
    },
    contacts() {
      head('👥 Contacts', 'home'); return CON.map((c) => `<div class="pcard row"><span class="av" style="background:${c.c}">${c.e}</span><div class="g"><b>${c.n}</b></div><button class="btn alt" data-a="call" data-id="${c.id}">📞</button><button class="btn" data-a="chat" data-id="${c.id}">💬</button></div>`).join('');
    },
    chat() {
      const c = CMAP[V.id]; head(c.e + ' ' + c.n, 'contacts'); const L = chat(V.id);
      const chips = [['hi', 'Hi 👋'], ['love', 'Love you ❤️'], ['food', 'I’m hungry 😋'], ['plan', 'Let’s plan something'], ['miss', 'Miss you 🥺'], ['photo', 'Send a selfie 📷'], ...(MONEY[V.id] ? [['money', 'Send me money 😜']] : [])];
      return `<div class="msgs">${L.length ? L.map((m) => `<div class="m ${m.f === 'me' ? 'me' : ''}">${esc(m.t)}</div>`).join('') : '<div class="pcard" style="text-align:center">Say hi to ' + c.n + '!</div>'}</div><div class="chips">${chips.map(([k, t]) => `<button data-a="say" data-k="${k}">${t}</button>`).join('')}</div>`;
    },
    gg() {
      head('💬 Girl Gang 💖', 'home'); const L = chat('gg'); unread = 0; badge();
      const plan = S.plans.find((p) => p.st === 'open');
      return `<div class="msgs">${L.length ? L.map((m) => { const w = m.f === 'me' ? null : CMAP[m.f]; const card = m.plan ? planCard(m.plan) : ''; return `<div class="m ${m.f === 'me' ? 'me' : ''}">${w ? '<small>' + w.n + '</small>' : ''}${esc(m.t)}${card}</div>`; }).join('') : '<div class="pcard" style="text-align:center">The girls will message soon… or start the chat! 💖</div>'}</div><div class="chips">${[['hi', 'Hi girls 💕'], ['plan', 'What’s the plan today? 👀'], ['pic', 'Sending a selfie 📷'], ['pay', 'I’m paying today 💸']].map(([k, t]) => `<button data-a="ggsay" data-k="${k}">${t}</button>`).join('')}</div>${plan ? '' : ''}`;
    },
    bank() {
      head('🏦 Nia Bank', 'home'); const tx = (S.tx || []).slice(-30).reverse();
      return `<div class="pcard"><div style="font-size:12px;opacity:.7">Total balance</div><div class="big">${G.money.fmt(G.money.bal)}</div><div style="font-size:13px;opacity:.7;margin-top:3px">${G.money.short(G.money.bal)}</div></div><div class="pcard"><b>Send a gift 💸</b><div class="chips">${CON.map((c) => `<button data-a="send" data-id="${c.id}">${c.e} ${c.n}</button>`).join('')}</div><div style="font-size:12px;opacity:.7">Sends ${G.money.fmt(10000)}</div></div><div class="pcard"><b>Recent</b>${tx.length ? tx.map((t) => `<div class="tx"><span>${esc(t.w || '—')}</span><b class="${t.s === '+' ? 'p' : 'n'}">${t.s}${G.money.fmt(BigInt(t.a))}</b></div>`).join('') : '<div style="opacity:.7">No activity yet</div>'}</div>`;
    },
    map() {
      head('🗺️ Maps', 'home'); const list = placeList().map((p) => `<div class="pcard row" data-a="pick" data-id="${p.id}" style="cursor:pointer;${V.sel === p.id ? 'outline:2.5px solid #ff5c8f' : ''}"><span style="font-size:26px">${p.emoji}</span><div class="g"><b>${p.name}</b><div style="font-size:12px;opacity:.7">${dist(near(p))} away</div></div></div>`).join('');
      const sel = placeList().find((p) => p.id === V.sel);
      return `<canvas id="pmap" width="640" height="440"></canvas>${sel ? `<div class="pcard"><div class="row"><span style="font-size:30px">${sel.emoji}</span><div class="g"><b>${sel.name}</b><div style="font-size:12px;opacity:.7">${dist(near(sel))} · cab ${G.money.fmt(fare(sel))}</div></div></div><div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn" data-a="gps" data-id="${sel.id}">📍 Set GPS</button><button class="btn" data-a="cab" data-id="${sel.id}">🚕 Cab</button><button class="btn alt" data-a="drive" data-id="${sel.id}">🚗 Drive</button></div></div>` : '<div class="pcard" style="font-size:12.5px">Tap a pin or pick a place below ✨</div>'}${list}`;
    },
    cabs() { V.app = 'map'; return R.map(); },
  };
  const placeList = () => allPlaces().sort((a, b) => near(a) - near(b));
  const fare = (p) => Math.round(15 + near(p) * 0.8);
  const likes = (p) => { const age = (Date.now() - p.ts) / 1000; return Math.max(1, Math.round(p.tgt * (1 - Math.exp(-age / 14)))); };
  const followers = () => S.followers + S.posts.reduce((a, p) => a + (((Date.now() - p.ts) / 1000 > 20) ? p.gain || 0 : 0), 0) * 0;
  const planCard = (id) => { const p = S.plans.find((x) => x.id === id); if (!p) return ''; const pl = findPlace(p.place); return `<div style="margin-top:6px;padding:7px;border-radius:12px;background:rgba(255,200,225,.55);color:#5a2d45"><b>${pl ? pl.emoji + ' ' + pl.name : p.place}</b>${p.st === 'open' ? `<div class="row" style="margin-top:6px;gap:6px"><button class="btn" data-a="plango" data-id="${id}">Let’s go! 💃</button><button class="btn alt" data-a="plansk" data-id="${id}">Later</button></div>` : `<div style="font-size:12px;margin-top:3px">${{ going: '📍 On the way', done: '✅ Done — so fun!', skip: '— skipped' }[p.st] || ''}</div>`}</div>`; };

  // ---------- map canvas ----------
  const SX = (x, c) => ((x - bounds.x0) / (bounds.x1 - bounds.x0)) * c.width, SZ = (z, c) => ((z - 20) / (bounds.z1 + 30 - 20)) * c.height;
  function drawMap() {
    const c = document.getElementById('pmap'); if (!c) return; const g = c.getContext('2d'); g.fillStyle = '#bfe3cb'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#9ed8f0'; g.fillRect(0, SZ(bounds.z1 - 40, c), c.width, c.height); g.fillStyle = '#f3e3b8'; g.fillRect(0, SZ(612, c), c.width, SZ(bounds.z1 - 36, c) - SZ(612, c));
    g.fillStyle = '#f7dca6'; g.beginPath(); g.moveTo(SX(-470, c), SZ(200, c)); g.lineTo(SX(-260, c), SZ(130, c)); g.lineTo(SX(-260, c), SZ(520, c)); g.lineTo(SX(-470, c), SZ(520, c)); g.fill();
    g.fillStyle = '#c9b8e8'; g.beginPath(); g.moveTo(SX(-470, c), SZ(190, c)); g.lineTo(SX(-400, c), SZ(250, c)); g.lineTo(SX(-340, c), SZ(190, c)); g.lineTo(SX(-300, c), SZ(300, c)); g.lineTo(SX(-470, c), SZ(300, c)); g.fill();
    g.fillStyle = '#ffd3e3'; g.fillRect(SX(400, c), SZ(120, c), SX(560, c) - SX(400, c), SZ(300, c) - SZ(120, c));
    g.fillStyle = '#7a8091'; const rw = (RWIDTH / (bounds.x1 - bounds.x0)) * c.width + 1.5;
    xLines.forEach((x) => g.fillRect(SX(x, c) - rw / 2, SZ(60, c), rw, SZ(608, c) - SZ(60, c))); zLines.forEach((z) => g.fillRect(SX(xLines[0], c) - 10, SZ(z, c) - rw / 2, SX(xLines[xLines.length - 1], c) - SX(xLines[0], c) + 20, rw));
    g.fillStyle = '#ffb3cf'; g.fillRect(SX(2, c), SZ(4, c), SX(50, c) - SX(2, c), SZ(56, c) - SZ(4, c));
    g.font = '19px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    placeList().forEach((p) => { const x = SX(p.x, c), y = SZ(p.z, c); if (V.sel === p.id) { g.fillStyle = 'rgba(255,92,143,.35)'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); } g.fillText(p.emoji, x, y); });
    const pp = G.player, tr = TR.me && G.cs && G.cs.kind === 'drive' ? TR.me : null; const px = (tr || pp).x, pz = (tr || pp).z; g.fillStyle = '#2f7bff'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(SX(px, c), SZ(pz, c), 7, 0, 7); g.fill(); g.stroke();
    if (G.gps && G.gps.pl) { g.strokeStyle = '#ff3d6e'; g.setLineDash([6, 5]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(SX(px, c), SZ(pz, c)); g.lineTo(SX(G.gps.pl.x, c), SZ(G.gps.pl.z, c)); g.stroke(); g.setLineDash([]); }
  }
  // ---------- actions ----------
  const reply = (id, topic) => {
    const c = CMAP[id], S0 = SCRIPT[id];
    if (topic === 'money') { const [amt, why] = MONEY[id]; const now = Date.now(); S.mcool = S.mcool || {}; if (S.mcool[id] && now - S.mcool[id] < 90000) return say(id, id, 'You just got some, Nia!! 😂 Wait a bit.'); S.mcool[id] = now; G.money.earn(amt, c.n + ' sent money 💸'); sfx('coin'); return say(id, id, 'Sent you ' + G.money.fmt(amt) + ' — ' + why); }
    if (topic === 'photo') { if (!photos.length) return say(id, id, 'Where’s the selfie? Take one first 📷😜'); const m = { mom: 'Awww my beautiful girl 😭❤️', dad: 'Very nice. Looking smart.', bro: 'Ok model 😂 send more', bf: 'Wow. I’m the luckiest guy alive 😍🔥', b1: 'SLAYYY 🔥🔥🔥', b2: 'Okay stunning!! Post it!!' }; return say(id, id, m[id]); }
    if (topic === 'plan' && id === 'bf') { const pk = pick(PLANS.filter((p) => ['wheel', 'cinema', 'beach', 'restaurant', 'blossom'].includes(p[0]))); const pl = findPlace(pk[0]); say(id, id, 'Date night? Let’s do ' + (pl ? pl.name : pk[0]) + ' ' + (pl ? pl.emoji : '') + '… I’ll meet you there 😘'); if (pl && G.gps) { G.gps.set(pl.id); G.toast('📍 Date night set on your GPS', 2600); } return; }
    say(id, id, pick(S0[topic] || S0.hi));
  };
  const post = () => { const i = V.i ?? 0, p = photos[i]; if (!p) return; const cap = (document.getElementById('igcap') ? document.getElementById('igcap').value : V.cap) || 'Living my best life ✨'; const tgt = Math.round(900 + Math.random() * 7000); const ids = CON.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, 4);
    const po = { d: p.d, c: cap, ts: Date.now(), tgt, gain: Math.round(tgt * 0.035), com: ids.map((w, k) => ({ w, t: pick(COMM[w]), at: 6 + k * 7 + Math.random() * 3 })), collab: Math.random() < 0.55 ? { brand: pick(BRANDS), amt: Math.round((1 + Math.random() * 24) * 1e6), st: 'offer' } : null };
    S.posts.unshift(po); if (S.posts.length > 8) S.posts.pop(); S.followers += po.gain; G.persist(); sfx('chime'); G.toast('💗 Posted! Followers +' + po.gain.toLocaleString(), 3000); V = { app: 'ig', tab: 'home' }; render(); };
  const ACT = {
    home: () => { V = { app: 'home' }; }, photos: () => { V = { app: 'photos' }; }, photo: (d) => { V = { app: 'photo', i: +d.i }; }, delph: (d) => { photos.splice(+d.i, 1); savePhotos(); V = { app: 'photos' }; },
    ig: () => { V = { app: 'ig', tab: 'home' }; }, igtab: (d) => { V.tab = d.t; }, igpost: (d) => { V = { app: 'igpost', i: d.i !== undefined ? +d.i : 0, cap: '' }; }, igsel: (d) => { V.cap = (document.getElementById('igcap') || {}).value || ''; V.i = +d.i; },
    igchip: (d) => { const el = document.getElementById('igcap'); el.value = (el.value ? el.value + ' ' : '') + d.t; V.cap = el.value; return 'norender'; }, igshare: () => { post(); return 'norender'; },
    collab: (d) => { const p = S.posts[+d.i]; if (p && p.collab && p.collab.st === 'offer') { p.collab.st = 'taken'; G.money.earn(p.collab.amt, 'Collab: ' + p.collab.brand + ' 🤝'); sfx('cheer'); G.persist(); } }, like: () => { sfx('pop'); },
    contacts: () => { V = { app: 'contacts' }; }, chat: (d) => { V = { app: 'chat', id: d.id }; if (!chat(d.id).length) say(d.id, d.id, pick(SCRIPT[d.id].hi)); }, say: (d) => { const t = { hi: 'Hi 👋', love: 'Love you ❤️', food: 'I’m hungry 😋', plan: 'Let’s plan something!', miss: 'Miss you 🥺', photo: 'Sending you a selfie 📷', money: 'Send me money 😜' }[d.k]; say(V.id, 'me', t); render(); setTimeout(() => { reply(V.id, d.k); if (openFlag) render(); }, 900); return 'norender'; },
    call: (d) => { call(d.id); return 'norender'; },
    gg: () => { V = { app: 'gg' }; unread = 0; badge(); }, ggsay: (d) => { const t = { hi: 'Hi girls 💕', plan: 'What’s the plan today? 👀', pic: 'Sending a selfie 📷', pay: 'I’m paying today 💸' }[d.k]; say('gg', 'me', t); render(); setTimeout(() => { if (d.k === 'plan') { if (!S.plans.some((p) => p.st === 'open')) newPlan(); else say('gg', 'b1', 'Check the plan above, girl! 👆'); } else if (d.k === 'pay') { say('gg', 'b2', 'QUEEN!! we love a generous bestie 😭💸'); } else if (d.k === 'pic') { say('gg', 'b1', photos.length ? 'SLAYYY 🔥🔥' : 'Where?? take one first!! 📷'); } else { say('gg', pick(['b1', 'b2']), pick(['Heyyy 💖', 'Niaaa!! 😍', 'Hiii gorgeous!'])); } if (openFlag) render(); }, 900); return 'norender'; },
    plango: (d) => { const p = S.plans.find((x) => x.id === d.id); if (!p) return; p.st = 'going'; say('gg', 'me', 'Let’s goooo!! 💃'); G.gps.set(p.place); setTimeout(() => { say('gg', 'b1', 'On my way!! See you there 💖'); if (openFlag) render(); }, 800); G.toast('📍 GPS set — the girls will meet you there!', 3200); G.persist(); },
    plansk: (d) => { const p = S.plans.find((x) => x.id === d.id); if (p) { p.st = 'skip'; say('gg', 'me', 'Maybe next time, girls 💕'); } G.persist(); },
    bank: () => { V = { app: 'bank' }; }, send: (d) => { if (!G.money.spend(10000, 'Gift to ' + CMAP[d.id].n + ' 💸')) return; G.toast('💸 Sent to ' + CMAP[d.id].n + '!', 2000); say(d.id, d.id, pick(['Thank you beta!! 🥹❤️', 'OMG thank you sis!!! 😭', 'You’re too sweet 💕', 'Love you!! 🫶'])); sfx('coin'); },
    map: () => { V = { app: 'map' }; }, cabs: () => { V = { app: 'map' }; }, pick: (d) => { V.sel = d.id; },
    gps: (d) => { G.gps.set(d.id); close(); G.toast('📍 GPS on — follow the pink beam', 3000); }, cab: (d) => { cab(d.id); return 'norender'; }, drive: (d) => { G.gps.set(d.id); close(); setTimeout(() => G.openDrive && G.openDrive(), 250); },
    cam: () => { openCamera(); return 'norender'; },
  };
  function newPlan() { const pk = pick(PLANS); const id = 'p' + Date.now(); S.plans.push({ id, place: pk[0], st: 'open' }); if (S.plans.length > 12) S.plans.shift(); say('gg', pick(['b1', 'b2']), pk[1], { plan: id }); G.persist(); if (!openFlag) { G.toast('💬 Girl Gang: ' + pk[1], 4200); sfx('notify'); } }
  function call(id) {
    const c = CMAP[id]; const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;background:linear-gradient(160deg,#3a2450,#5b2f6e);z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;gap:10px;text-align:center;padding:20px'; ov.innerHTML = `<div style="font-size:70px">${c.e}</div><b style="font-size:24px">${c.n}</b><div class="cs">Calling…</div><div class="cl" style="min-height:70px;font-size:15px;opacity:.95"></div><button class="btn" style="background:#e5304f;margin-top:10px">End call</button>`; root.querySelector('.scr').appendChild(ov);
    let n = 0, tm = []; const end = () => { tm.forEach(clearTimeout); ov.remove(); }; ov.querySelector('button').onclick = () => { sfx('click'); end(); };
    sfx('beep'); tm.push(setTimeout(() => sfx('beep'), 900)); tm.push(setTimeout(() => { ov.querySelector('.cs').textContent = 'Connected ✅'; const lines = [].concat(SCRIPT[id].hi, SCRIPT[id].love, SCRIPT[id].plan); const next = () => { ov.querySelector('.cl').textContent = '“' + lines[n++ % lines.length] + '”'; tm.push(setTimeout(next, 3200)); }; next(); }, 1800));
  }
  function cab(id) {
    const pl = placeList().find((p) => p.id === id); if (!pl) return; const f = fare(pl); close();
    G.modal({ icon: '🚕', title: 'Book a cab?', body: 'To <b>' + pl.name + '</b><br>Fare ' + G.money.fmt(f), buttons: [{ t: 'Book it 🚕', fn: () => { if (!G.money.spend(f, 'Cab to ' + pl.name + ' 🚕')) return; G.cine([{ ms: 700, black: true, html: '<big>🚕</big>On the way to ' + pl.name + '…' }, { ms: 1800, fn: () => { const P = G.player; P.x = pl.door ? pl.x : pl.x; P.z = pl.z; if (pl.id === 'home') { P.x = 26; P.z = 54.5; } { const q = { x: P.x, z: P.z }; resolve(q, 0.4, 0, []); P.x = q.x; P.z = q.z; } P.h = Math.PI; P.y = G.groundY(P.x, P.z); P.lvl = 0; G.camReset && G.camReset(); if (G.gps) { if (G.gps.id === id) G.gps.clear(); G.gps.fire(pl, false); } } }, { ms: 500, black: false }]).then(() => G.toast('You’ve arrived at ' + pl.name + ' ✨', 2400)); } }, { t: 'No thanks', alt: true, fn: () => {} }] });
  }
  // ---------- camera ----------
  const cam = () => G.cam;
  function setSelfie(on) { selfie = on; const c = cam(), P = G.player; if (!c) return; if (on) { c.prevDist = c.prevDist || c.dist; c.yaw = P.h + Math.PI; c.dist = 1.9; c.pitch = 0.08; c.mirror = true; G.girl.root.visible = true; G.keepGirl = true; } else { c.dist = c.prevDist || 4.4; c.prevDist = 0; c.pitch = 0.3; c.mirror = false; G.keepGirl = false; } c.curDist = undefined; }
  let camPrev = 'third';
  function openCamera() { closeUI(); camPrev = G.view; G.setView('third'); G.camMode = true; prevMenu = G.menuOpen; G.menuOpen = true; camhud.classList.add('on'); vf.classList.add('on'); setSelfie(true); G.toast('📷 Drag to look around · 💃 pose · 🤳 flip', 3200); }
  function closeCamera() { if (!G.camMode) return; G.camMode = false; camhud.classList.remove('on'); vf.classList.remove('on'); setSelfie(false); G.setView(camPrev); G.menuOpen = prevMenu; }
  camhud.onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; const k = b.dataset.c; if (k === 'x') closeCamera(); else if (k === 'shot') snap('Selfie ✨'); else if (k === 'flip') { const c = cam(); c.yaw += Math.PI; if (selfie) { c.dist = 3.2; selfie = false; } else { c.dist = 1.9; selfie = true; } c.curDist = undefined; } else if (k === 'pose') { G.playerAct && G.playerAct('wave', 2.5); G.girl.smile = 1; sfx('pop'); } else if (k === 'gal') { closeCamera(); open('photos'); } };
  function snap(cap, silent) {
    G.snapReq = (cv) => {
      try { const w = 420, h = Math.round((w * cv.height) / cv.width), o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(cv, 0, 0, w, h); photos.unshift({ d: o.toDataURL('image/jpeg', 0.72), t: Date.now(), c: cap || '' }); if (photos.length > 18) photos.length = 18; savePhotos(); } catch (e) { console.warn('photo failed', e); }
      if (!silent) { camfx.classList.add('on'); setTimeout(() => camfx.classList.remove('on'), 80); sfx('shutter'); G.toast('📸 Saved to Photos', 1800); }
    };
  }
  // ---------- open / close / render ----------
  function render() { if (!openFlag) return; const f = R[V.app]; $b.innerHTML = f ? f() : ''; clock(); badge(); if (V.app === 'map') drawMap(); if (V.app === 'bank') $b.scrollTop = 0; }
  function closeUI() { if (!openFlag) return; openFlag = false; root.classList.remove('on'); xb.style.display = 'none'; G.menuOpen = prevMenu; G.phoneOpen = false; }
  function close() { closeUI(); }
  function open(app) { if (G.modalOpen || G.shopOpen || (G.cs && G.cs.kind !== 'drive') || G.camMode) return; if (!openFlag) { prevMenu = !!G.menuOpen; G.menuOpen = true; } openFlag = true; G.phoneOpen = true; root.classList.add('on'); xb.style.display = 'block'; V = { app: app || 'home' }; if (app === 'gg') unread = 0; render(); sfx('pop'); }
  root.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el) return; sfx('click'); const f = ACT[el.dataset.a]; if (!f) return; const r = f(el.dataset); if (r !== 'norender') render(); });
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.onclick = () => (openFlag ? close() : open()); xb.onclick = close;
  addEventListener('keydown', (e) => { if (!G.started) return; const t = e.target && e.target.tagName; if (t === 'INPUT') { if (e.key === 'Escape') close(); return; } if (e.key.toLowerCase() === 'p') { e.stopPropagation(); if (G.camMode) closeCamera(); else if (openFlag) close(); else open(); } else if (e.key === 'Escape') { if (G.camMode) { e.stopPropagation(); closeCamera(); } else if (openFlag) { e.stopPropagation(); close(); } } }, true);
  G.onMoney = G.onMoney || []; G.onMoney.push(() => { if (openFlag && (V.app === 'bank' || V.app === 'home')) render(); });
  G.phone = {
    open, close, snap, photos: () => photos, notify: (t) => { G.toast(t, 3000); sfx('notify'); }, camOpen: () => G.camMode,
    gift(id, item) { const lines = { mom: 'Beta!! You shouldn’t have 😭❤️', dad: 'Thank you beta. Very thoughtful.', bro: 'WAIT you bought me this?! 😂 best sis ever', bf: 'Babe… I love it so much 🥹 I love YOU', b1: 'NIAAA 😭😭 I’m literally crying', b2: 'You’re insane!! thank you thank you 💖' }; say(id, id, lines[id] + ' (' + item.n + ')'); if (id === 'bf') { G.toast('🥰 He loved it!', 2200); } },
  };
  setInterval(() => { if (!openFlag) return; clock(); if (V.app === 'ig' && V.tab !== 'profile' || V.app === 'map') { if (V.app === 'map') drawMap(); else render(); } }, 1000);
  // map taps
  root.addEventListener('click', (e) => { const c = e.target.closest && e.target.closest('#pmap'); if (!c) return; const r = c.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * c.width, pz = ((e.clientY - r.top) / r.height) * c.height; let best = null, bd = 28; placeList().forEach((p) => { const d = Math.hypot(SX(p.x, c) - px, SZ(p.z, c) - pz); if (d < bd) { bd = d; best = p; } }); if (best) { V.sel = best.id; render(); } });

  // ---------- the girls' plans + IG events arrive on their own ----------
  let planT = 70, igT = 0;
  G.upd.push((dt) => {
    if (!G.started) return; planT -= dt; if (planT <= 0) { planT = 130 + Math.random() * 90; if (!G.cs && !S.plans.some((p) => p.st === 'open' || p.st === 'going')) newPlan(); }
    igT -= dt; if (igT <= 0) { igT = 1; S.posts.forEach((p) => { const age = (Date.now() - p.ts) / 1000; p.seen = p.seen || {}; (p.com || []).forEach((c, k) => { if (age > c.at && !p.seen['c' + k] && age < c.at + 40) { p.seen['c' + k] = 1; if (!openFlag) { G.toast('💬 ' + CMAP[c.w].n + ' on Instagram: ' + c.t, 3200); sfx('notify'); } } }); if (p.collab && age > 35 && !p.seen.cb && p.collab.st === 'offer') { p.seen.cb = 1; if (!openFlag) { G.toast('🤝 ' + p.collab.brand + ' wants to collab with you!', 3600); sfx('chime'); } } }); }
  });
  G.phone.say = say; G.phone.newPlan = newPlan; G.phone.plans = () => S.plans;
  clock(); badge();
}
