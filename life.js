import { G } from './util.js';
import { TR } from './traffic.js';
import { findPlace } from './gps.js';
import { sfx } from './sfx.js';

// ---- consequences of city life on foot: a car hits you → ambulance → hospital bill ----
export function initLife() {
  let busy = false, tipT = 0; const S = G.save;
  G.upd.push((dt) => {
    if (!G.started || G.cs || G.menuOpen) return; tipT += dt; const P = G.player;
    if (!S.tipPhone && tipT > 22) { S.tipPhone = 1; G.persist(); G.toast('📱 Tip: press P (or tap the phone) — camera, Instagram, chats, bank & maps', 4800); }
    else if (!S.tipCity && P.z > 62 && P.z < 120 && tipT > 5) { S.tipCity = 1; G.persist(); G.toast('🌆 Welcome to your city, Nia! Shops are on this street — use 📱 Maps to find places', 5200); }
  });
  TR.onHitWalker = (c) => {
    if (busy || G.cs || G.sitting || G.modalOpen || G.menuOpen) return;
    busy = true; const P = G.player; P.safe = true;
    const bill = Math.round((2 + Math.random() * 6) * 100) * 1000;
    sfx('ouch'); G.toast('💥 Ouch!! A car hit you!', 2600);
    const hosp = findPlace('hospital');
    G.cine([
      { ms: 900, black: true, html: '<big>💥</big>Everything goes dark…' },
      { ms: 1900, html: '<big>🚑</big>Ambulance → City Hospital' },
      { ms: 2600, html: '<big>🏥</big>Dr. Meera: “Only bruises, Nia! You’re very lucky. Please look both ways next time 🙈”', fn: () => { if (hosp) { P.x = hosp.x; P.z = hosp.z + 1.4; } else { P.x = 26; P.z = 54.5; } P.h = 0; P.y = G.groundY(P.x, P.z); P.speed = 0; G.camReset && G.camReset(); } },
      { ms: 800, black: false },
    ]).then(() => {
      G.money.spend(bill, 'City Hospital 🏥 treatment'); G.toast('🏥 Hospital bill paid: ' + G.money.fmt(bill) + ' — take care, Nia 💕', 4200);
      setTimeout(() => { P.safe = false; busy = false; }, 3000);
    });
  };
}
