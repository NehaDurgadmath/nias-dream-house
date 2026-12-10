import { G } from './util.js';

// ---- consequences of city life on foot: a car hits you → ambulance → hospital bill ----
export function initLife() {
  let busy = false, tipT = 0; const S = G.save;
  G.upd.push((dt) => {
    if (!G.started || G.cs || G.menuOpen) return; tipT += dt; const P = G.player;
    if (!S.tipPhone && tipT > 22) { S.tipPhone = 1; G.persist(); G.toast('📱 Tip: press P (or tap the phone) — camera, Instagram, chats, bank & maps', 4800); }
    else if (!S.tipCity && P.z > 62 && P.z < 120 && tipT > 5) { S.tipCity = 1; G.persist(); G.toast('🌆 Welcome to your city, Nia! Shops are on this street — use 📱 Maps to find places', 5200); }
  });
}
