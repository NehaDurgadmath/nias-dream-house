import { THREE, G } from './util.js';

export function makeScreen(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return { c, g, tex, w, h, mat: new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) };
}

function rainStreaks(g, w, h, t, n = 40, col = 'rgba(200,220,255,0.6)') {
  g.strokeStyle = col; g.lineWidth = 1.2;
  for (let i = 0; i < n; i++) {
    const x = ((i * 53.7 + t * 40) % (w + 20)) - 10, y = ((i * 91.3 + t * 260) % (h + 30)) - 15;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 12); g.stroke();
  }
}

export const TV_CH = [
  { name: 'Cozy Rain', draw(g, w, h, t) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2650'); gr.addColorStop(1, '#4b5a8f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(w * 0.78, h * 0.25, 18, 0, 7); g.fill();
    g.fillStyle = '#10152e'; g.fillRect(0, h * 0.78, w, h * 0.22);
    g.fillStyle = '#ffd98a'; for (let i = 0; i < 6; i++) g.fillRect(20 + i * 48, h * 0.66, 22, 30 + (i % 3) * 8);
    rainStreaks(g, w, h, t);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = 'bold 16px sans-serif'; g.fillText('Cozy Rain  ♪', 12, 24);
  } },
  { name: 'Cartoon Time', draw(g, w, h, t) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9bdcff'); gr.addColorStop(1, '#d8f5ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8fd77e'; g.fillRect(0, h * 0.72, w, h * 0.28);
    g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const x = ((t * 18 + i * 120) % (w + 80)) - 40; g.beginPath(); g.arc(x, 40 + i * 14, 18, 0, 7); g.arc(x + 18, 44 + i * 14, 14, 0, 7); g.arc(x - 16, 46 + i * 14, 12, 0, 7); g.fill(); }
    const bx = w / 2 + Math.sin(t * 2) * 70, by = h * 0.72 - Math.abs(Math.sin(t * 4)) * 50;
    g.fillStyle = '#ff7aa6'; g.beginPath(); g.arc(bx, by - 18, 20, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx - 7, by - 22, 5, 0, 7); g.arc(bx + 7, by - 22, 5, 0, 7); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(bx - 7, by - 21, 2, 0, 7); g.arc(bx + 7, by - 21, 2, 0, 7); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by - 15, 6, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = '#ff7aa6'; g.font = 'bold 18px sans-serif'; g.fillText('Cartoon Time!', 12, 24);
  } },
  { name: 'Pop Hits', draw(g, w, h, t) {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6d2fb8'); gr.addColorStop(1, '#ff5fa2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      const bh = 20 + (Math.sin(t * 5 + i * 0.9) * 0.5 + 0.5) * (h * 0.55);
      g.fillStyle = `hsl(${(i * 20 + t * 40) % 360},90%,70%)`; g.fillRect(14 + i * 17, h - 14 - bh, 12, bh);
    }
    g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText('♪ Pop Hits ♪', 12, 28);
  } },
  { name: 'Movie Night', draw(g, w, h, t) {
    g.fillStyle = '#0c0f1f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t + i))})`; g.fillRect((i * 97) % w, (i * 57) % h, 2, 2); }
    g.fillStyle = '#ffe9a8'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('MOVIE NIGHT', w / 2, h / 2); g.font = '14px sans-serif'; g.fillStyle = '#ffb3cf'; g.fillText('popcorn time', w / 2, h / 2 + 24); g.textAlign = 'left';
  } },
  { name: 'Off', draw(g, w, h) { g.fillStyle = '#0a0a0e'; g.fillRect(0, 0, w, h); } },
];

export function drawGame(g, w, h, t, playing) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffb3d9'); gr.addColorStop(1, '#8e7bff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 4; i++) { const x = ((t * 20 + i * 90) % (w + 60)) - 30; g.fillRect(x, 20 + i * 12, 40, 8); }
  g.fillStyle = '#3b2c85'; g.fillRect(0, h - 22, w, 22);
  const off = (t * 90) % 24; g.fillStyle = '#5b49b5'; for (let x = -off; x < w; x += 24) g.fillRect(x, h - 22, 12, 6);
  const jy = Math.max(0, Math.sin(t * 3.2)) * 38;
  g.fillStyle = '#fff'; g.fillRect(40, h - 42 - jy, 20, 20); g.fillStyle = '#ff5c8a'; g.fillRect(44, h - 38 - jy, 4, 4); g.fillRect(52, h - 38 - jy, 4, 4);
  for (let i = 0; i < 3; i++) { const x = w - ((t * 90 + i * 110) % (w + 40)); g.fillStyle = '#ff3d7f'; g.font = '18px sans-serif'; g.fillText('♥', x, h - 60 - (i % 2) * 22); }
  g.fillStyle = '#fff'; g.font = 'bold 13px monospace'; g.fillText('SCORE ' + String(Math.floor(t * 10) % 10000).padStart(4, '0'), 8, 16);
  if (!playing) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 16px monospace'; g.fillText('PRESS START', w / 2 - 55, h / 2); }
}
