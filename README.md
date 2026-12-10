# 🏡 Nia's Dream House

A cosy 3D virtual-life game that runs right in the browser — walk around the dream house, garden and pets,
hang out with your boyfriend, drive around a pastel city, shop, work, use your phone, and meet your girl gang.

Made with [three.js](https://threejs.org). No server, no sign-in: it is one self-contained `index.html`.

## ▶️ Play it

**Easiest:** double-click `index.html` (opens in Chrome / Edge / Safari). That's it. Works offline.

**Online link (GitHub Pages):** repo **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
After a minute your game is at `https://<your-github-nehadurgadmath>.github.io/nias-dream-house/`.

## 🎮 Controls

| Key | What it does |
| --- | --- |
| W A S D (Shift = run) | walk |
| Drag mouse / finger | look around |
| E or Space | do the thing (sit, hug, shop, chat…) |
| P | open your phone (camera, Instagram, chats, bank, maps, cab) |
| V | switch view: eyes / me / top |
| 1 – 5 | day, sunrise, sunset, night, monsoon |
| I | open your 🎒 bag (things you bought) |
| Esc | close things / park the car |

On a phone or iPad, use the on-screen buttons.

Your progress (money, photos, chats) is saved in your own browser (`localStorage`), so it stays on the device you play on.

## 🛠️ Change the game yourself

```bash
npm install      # one time
npm run build    # rebuilds index.html from src/
```

- `src/` — all the game code (`house.js`, `city.js`, `phone.js`, `economy.js`, `nature.js`, …)
- `template.html` — the page, menus and styles
- `build.mjs` — bundles everything into one `index.html`
- `npm run debug` — same, but not minified (easier to read errors)

## 🗺️ Versions

- v1–v5: house, garden, pets, boyfriend, closet, dancing, games, sleeping, TV, candle-light dinner, mandir, gym, garage & rides, baking
- **v6:** city with busy roads, shops, hospital & police · money & work · phone (camera, Instagram, chats, bank, maps, cab, GPS) · neighbours · girl-gang plans & selfies · beach, waterfall, hill café, blossom garden, lighthouse
- **v7:** no more getting stuck at the door · new luscious hairstyles + colours for her and him · dress him up (hair, outfit, shoes) · HP bar, food buffs, accidents (zebra crossings protect you) · bag/inventory · work pays at your desk · tennis court behind the house · Game night (XO, Connect 4, rock-paper-scissors, memory, reaction duel, snakes & ladders, guess my number, would you rather) · realistic cosy home look
