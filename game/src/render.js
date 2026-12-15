// Canvas painting: backdrop gradients and one painter per element kind.
// Everything is procedural vector art — no images, no fonts to load.
import { PANEL_W, PANEL_H } from './config.js';

function circ(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
function ell(ctx, x, y, rx, ry, fill, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function rrect(ctx, x, y, w, h, r, fill) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, x1, y1, x2, y2, stroke, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
// Tiny deterministic hash so speckles/windows are stable frame to frame.
function hash(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function glow(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function softShadow(ctx, x, y, rx) { ell(ctx, x, y, rx, rx * 0.22, 'rgba(20,16,40,0.18)'); }

// ------------------------------------------------------------ backdrop
export function paintBackdrop(ctx, built, t) {
  const [top, mid, low] = built.sky;
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
  rect(ctx, 0, 0, PANEL_W, PANEL_H, g);
  const gr = built.ground;
  const gg = ctx.createLinearGradient(0, gr.y, 0, PANEL_H);
  gg.addColorStop(0, gr.c); gg.addColorStop(1, gr.c2);
  ctx.beginPath();
  ctx.moveTo(0, gr.y + 14);
  ctx.bezierCurveTo(150, gr.y - 12, 300, gr.y + 18, 450, gr.y - 6);
  ctx.bezierCurveTo(520, gr.y - 16, 570, gr.y + 6, PANEL_W, gr.y);
  ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath();
  ctx.fillStyle = gg; ctx.fill();
  // Ground texture: soft speckles and short strokes.
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 3 + gr.y) * PANEL_W, y = gr.y + 12 + hash(i * 7 + 1) * (PANEL_H - gr.y - 18);
    ell(ctx, x, y, 5 + hash(i) * 12, 2 + hash(i * 5) * 3, '#ffffff');
  }
  ctx.restore();
  if (built.pond) {
    const p = built.pond;
    const pg = ctx.createLinearGradient(0, p.y - p.ry, 0, p.y + p.ry);
    pg.addColorStop(0, p.c); pg.addColorStop(1, p.c2);
    ell(ctx, p.x, p.y + 5, p.rx + 8, p.ry + 7, 'rgba(255,255,255,0.35)');
    ell(ctx, p.x, p.y, p.rx, p.ry, pg);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const x = p.x - p.rx + 30 + hash(i * 13) * (p.rx * 2 - 60);
      const y = p.y - p.ry + 12 + hash(i * 17) * (p.ry * 2 - 24);
      const w = 14 + hash(i * 19) * 26 + Math.sin(t * 1.4 + i) * 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y); ctx.stroke();
    }
    ctx.restore();
  }
  // Vignette to seat the painting in its frame.
  const v = ctx.createRadialGradient(300, 240, 260, 300, 250, 470);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(24,16,48,0.20)');
  rect(ctx, 0, 0, PANEL_W, PANEL_H, v);
}

// ------------------------------------------------------------ sky things
const PAINTERS = {
  sun(ctx, e, t) {
    glow(ctx, e.x, e.y, 92 * e.s, e.c2, 0.55);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(t * 0.03);
    ctx.globalAlpha = 0.35; ctx.fillStyle = e.c2;
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); tri(ctx, 34 * e.s, -5 * e.s, 58 * e.s, 0, 34 * e.s, 5 * e.s, e.c2); }
    ctx.restore();
    circ(ctx, e.x, e.y, 32 * e.s, e.c);
    circ(ctx, e.x - 8 * e.s, e.y - 8 * e.s, 22 * e.s, '#ffe9a8');
  },
  moon(ctx, e) {
    glow(ctx, e.x, e.y, 70 * e.s, '#fdf6e3', 0.4);
    circ(ctx, e.x, e.y, 27 * e.s, e.c);
    if (e.pat) { // crescent: bite taken out of the right side
      // Shadow disc carves the crescent out of the full moon.
      circ(ctx, e.x + 17 * e.s, e.y - 7 * e.s, 23 * e.s, 'rgba(18,22,52,0.96)');
    } else {
      [[-8, -6, 6], [7, 4, 8], [-3, 12, 5], [12, -12, 4]].forEach(([dx, dy, r]) =>
        circ(ctx, e.x + dx * e.s, e.y + dy * e.s, r * e.s, e.c2));
    }
  },
  cloud(ctx, e, t) {
    const x = e.x + Math.sin(t * 0.12 + e.seed) * 5, s = e.s;
    ctx.save(); ctx.globalAlpha = 0.92;
    ell(ctx, x, e.y + 8 * s, 44 * s, 15 * s, e.c);
    circ(ctx, x - 24 * s, e.y + 2 * s, 17 * s, e.c);
    circ(ctx, x + 2 * s, e.y - 8 * s, 23 * s, e.c);
    circ(ctx, x + 27 * s, e.y + 1 * s, 16 * s, e.c);
    ctx.globalAlpha = 0.35; ell(ctx, x + 4 * s, e.y + 13 * s, 38 * s, 9 * s, '#8d7bb8');
    ctx.restore();
  },
  bird(ctx, e, t) {
    const flap = Math.sin(t * 5 + e.seed * 2) * 5 * e.s;
    ctx.save(); ctx.translate(e.x, e.y + Math.sin(t * 1.6 + e.seed) * 3); ctx.scale(e.flip * e.s, e.s);
    ctx.strokeStyle = e.c; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, flap); ctx.quadraticCurveTo(-7, -6, 0, 0);
    ctx.quadraticCurveTo(7, -6, 16, flap); ctx.stroke();
    ctx.restore();
  },
  star(ctx, e, t) {
    const tw = 0.65 + 0.35 * Math.sin(t * 2.4 + e.seed * 3.1);
    ctx.save(); ctx.globalAlpha = tw; ctx.translate(e.x, e.y); ctx.scale(e.s, e.s);
    poly(ctx, [[0, -9], [2.2, -2.2], [9, 0], [2.2, 2.2], [0, 9], [-2.2, 2.2], [-9, 0], [-2.2, -2.2]], e.c);
    circ(ctx, 0, 0, 2.2, '#ffffff'); ctx.restore();
  },
  comet(ctx, e) {
    const grad = ctx.createLinearGradient(e.x, e.y, e.x + 92 * e.s, e.y - 44 * e.s);
    grad.addColorStop(0, e.c); grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = grad;
    poly(ctx, [[e.x, e.y - 5 * e.s], [e.x + 96 * e.s, e.y - 50 * e.s], [e.x + 88 * e.s, e.y - 34 * e.s], [e.x, e.y + 6 * e.s]], grad);
    ctx.restore();
    glow(ctx, e.x, e.y, 26 * e.s, e.c, 0.8); circ(ctx, e.x, e.y, 6.5 * e.s, '#ffffff');
  },
  snowflake(ctx, e, t) {
    const y = e.y + Math.sin(t * 0.7 + e.seed) * 4, s = e.s;
    ctx.save(); ctx.globalAlpha = 0.85; ctx.strokeStyle = e.c; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + e.seed;
      line(ctx, e.x - Math.cos(a) * 7 * s, y - Math.sin(a) * 7 * s, e.x + Math.cos(a) * 7 * s, y + Math.sin(a) * 7 * s, e.c, 1.8);
    }
    ctx.restore();
  },
  firefly(ctx, e, t) {
    const x = e.x + Math.sin(t * 0.9 + e.seed * 2.3) * 9;
    const y = e.y + Math.cos(t * 1.15 + e.seed * 1.7) * 7;
    const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + e.seed * 4));
    glow(ctx, x, y, 15 * e.s, e.c, pulse * 0.8);
    ctx.save(); ctx.globalAlpha = pulse; circ(ctx, x, y, 2.8 * e.s, '#fffbe6'); ctx.restore();
  },

  // ---------------------------------------------------------- landforms
  hill(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * e.s, e.s);
    ctx.beginPath(); ctx.moveTo(-190, 60);
    ctx.bezierCurveTo(-120, -70, -30, -108, 50, -84);
    ctx.bezierCurveTo(130, -60, 175, 6, 195, 60); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-190, 60); ctx.bezierCurveTo(-120, -70, -30, -108, 50, -84);
    ctx.bezierCurveTo(10, -40, -60, 8, -110, 60); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  rock(ctx, e) {
    softShadow(ctx, e.x, e.y + 18 * e.s, 42 * e.s);
    poly(ctx, [[e.x - 44 * e.s, e.y + 20 * e.s], [e.x - 26 * e.s, e.y - 14 * e.s], [e.x + 2 * e.s, e.y - 24 * e.s],
      [e.x + 34 * e.s, e.y - 8 * e.s], [e.x + 46 * e.s, e.y + 20 * e.s]], e.c);
    poly(ctx, [[e.x - 26 * e.s, e.y - 14 * e.s], [e.x + 2 * e.s, e.y - 24 * e.s], [e.x + 6 * e.s, e.y + 20 * e.s], [e.x - 18 * e.s, e.y + 20 * e.s]], 'rgba(255,255,255,0.16)');
  },
  wave(ctx, e, t) {
    ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = e.c; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    const w = 20 * e.s, x = e.x + Math.sin(t * 1.2 + e.seed * 2) * 4;
    ctx.beginPath(); ctx.moveTo(x - w, e.y); ctx.quadraticCurveTo(x - w / 2, e.y - 6 * e.s, x, e.y);
    ctx.quadraticCurveTo(x + w / 2, e.y + 5 * e.s, x + w, e.y); ctx.stroke(); ctx.restore();
  },
  grass(ctx, e) {
    ctx.strokeStyle = e.c; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(e.x + i * 4 * e.s, e.y);
      ctx.quadraticCurveTo(e.x + i * 6 * e.s, e.y - 10 * e.s, e.x + (i * 8 + hash(e.seed + i) * 6 - 3) * e.s, e.y - (15 + hash(e.seed * 2 + i) * 7) * e.s);
      ctx.stroke();
    }
  },
  flower(ctx, e) {
    line(ctx, e.x, e.y, e.x, e.y - 13 * e.s, '#2d6a4f', 2.4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      circ(ctx, e.x + Math.cos(a) * 6 * e.s, e.y - 16 * e.s + Math.sin(a) * 6 * e.s, 5.2 * e.s, e.c);
    }
    circ(ctx, e.x, e.y - 16 * e.s, 4 * e.s, '#ffd166');
  },
  bush(ctx, e) {
    softShadow(ctx, e.x, e.y + 12 * e.s, 34 * e.s);
    circ(ctx, e.x - 20 * e.s, e.y, 19 * e.s, e.c);
    circ(ctx, e.x + 4 * e.s, e.y - 12 * e.s, 24 * e.s, e.c);
    circ(ctx, e.x + 24 * e.s, e.y + 1 * e.s, 17 * e.s, e.c);
    circ(ctx, e.x - 6 * e.s, e.y - 18 * e.s, 13 * e.s, 'rgba(255,255,255,0.15)');
    if (e.pat) for (let i = 0; i < 9; i++)
      circ(ctx, e.x + (hash(e.seed + i * 3) - 0.5) * 58 * e.s, e.y - 6 * e.s + (hash(e.seed + i * 7) - 0.5) * 26 * e.s, 3.4 * e.s, e.c2);
  },

  // ---------------------------------------------------------- trees
  pine(ctx, e) {
    const s = e.s, base = e.y;
    softShadow(ctx, e.x, base + 4, 30 * s);
    rect(ctx, e.x - 4 * s, base - 26 * s, 8 * s, 28 * s, '#5e3d27');
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 12) * s, yTop = base - (96 - i * 30) * s, yBot = base - (34 + i * 6) * s + 8 * s;
      tri(ctx, e.x - w / 2, yBot, e.x + w / 2, yBot, e.x, yTop, e.c);
      tri(ctx, e.x, yTop, e.x + w / 2, yBot, e.x + 6 * s, yBot, 'rgba(0,0,0,0.16)');
    }
    circ(ctx, e.x, base - 98 * s, 4 * s, 'rgba(255,255,255,0.25)');
  },
  roundTree(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 6, 40 * s);
    ctx.beginPath(); ctx.moveTo(e.x - 6 * s, e.y); ctx.quadraticCurveTo(e.x - 3 * s, e.y - 44 * s, e.x - 20 * s, e.y - 62 * s);
    ctx.lineTo(e.x - 12 * s, e.y - 66 * s); ctx.quadraticCurveTo(e.x, e.y - 48 * s, e.x + 4 * s, e.y); ctx.closePath();
    ctx.fillStyle = '#6f4518'; ctx.fill();
    circ(ctx, e.x - 30 * s, e.y - 66 * s, 27 * s, e.c);
    circ(ctx, e.x + 28 * s, e.y - 70 * s, 29 * s, e.c);
    circ(ctx, e.x, e.y - 94 * s, 34 * s, e.c);
    circ(ctx, e.x - 14 * s, e.y - 104 * s, 18 * s, e.c2);
    for (let i = 0; i < 7; i++)
      circ(ctx, e.x + (hash(e.seed + i * 5) - 0.5) * 76 * s, e.y - 78 * s + (hash(e.seed + i * 9) - 0.5) * 44 * s, 3.6 * s, '#e4572e');
  },
  willow(ctx, e, t) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 8, 52 * s);
    ctx.beginPath(); ctx.moveTo(e.x - 9 * s, e.y); ctx.quadraticCurveTo(e.x - 4 * s, e.y - 70 * s, e.x - 16 * s, e.y - 104 * s);
    ctx.lineTo(e.x + 10 * s, e.y - 108 * s); ctx.quadraticCurveTo(e.x + 8 * s, e.y - 60 * s, e.x + 10 * s, e.y); ctx.closePath();
    ctx.fillStyle = '#5e503f'; ctx.fill();
    circ(ctx, e.x, e.y - 118 * s, 46 * s, e.c);
    circ(ctx, e.x - 38 * s, e.y - 100 * s, 30 * s, e.c);
    circ(ctx, e.x + 38 * s, e.y - 102 * s, 31 * s, e.c);
    ctx.strokeStyle = e.c2; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const dx = (i - 5) * 13 * s, sway = Math.sin(t * 1.1 + i * 1.3 + e.seed) * 4;
      ctx.beginPath(); ctx.moveTo(e.x + dx, e.y - 128 * s + Math.abs(i - 5) * 5 * s);
      ctx.quadraticCurveTo(e.x + dx * 1.25 + sway, e.y - 70 * s, e.x + dx * 1.35 + sway * 1.6, e.y - 18 * s);
      ctx.stroke();
    }
  },
  ornamentTree(ctx, e, t) {
    const s = e.s, base = e.y + 96 * s;
    softShadow(ctx, e.x, base + 6, 74 * s);
    rect(ctx, e.x - 8 * s, base - 34 * s, 16 * s, 36 * s, '#5e3d27');
    const tiers = [[150, 0], [118, 62], [84, 122], [50, 178]];
    tiers.forEach(([w, up], i) => {
      tri(ctx, e.x - w * s / 2, base - up * s, e.x + w * s / 2, base - up * s, e.x, base - (up + 86) * s, e.c);
      tri(ctx, e.x, base - (up + 86) * s, e.x + w * s / 2, base - up * s, e.x + 10 * s, base - up * s, 'rgba(0,0,0,0.18)');
    });
    // Garland swags + ornaments; pat=1 swaps the ornament palette.
    const cols = e.pat ? ['#7fe7dc', '#f4a6c0', '#a8dadc', '#e0b1cb'] : ['#e4572e', '#ffd166', '#f4a6c0', '#fdf6e3'];
    ctx.strokeStyle = e.c2; ctx.lineWidth = 2.6 * s;
    for (let row = 0; row < 4; row++) {
      const y = base - (26 + row * 52) * s, w = (128 - row * 28) * s;
      ctx.beginPath(); ctx.moveTo(e.x - w / 2, y);
      ctx.quadraticCurveTo(e.x, y + 20 * s, e.x + w / 2, y); ctx.stroke();
      for (let i = 0; i < 7 - row; i++) {
        const fx = e.x - w / 2 + (i + 0.5) * (w / (7 - row));
        const fy = y + Math.sin((i + 0.5) / (7 - row) * Math.PI) * 13 * s;
        const tw = 0.75 + 0.25 * Math.sin(t * 3 + i * 2 + row * 5);
        ctx.save(); ctx.globalAlpha = tw;
        circ(ctx, fx, fy + 6 * s, 6 * s, cols[(i + row) % cols.length]);
        circ(ctx, fx - 2 * s, fy + 4 * s, 2 * s, '#ffffff'); ctx.restore();
      }
    }
  },

  // ---------------------------------------------------------- buildings
  house(ctx, e) {
    const s = e.s, w = 72 * s, h = 58 * s, top = e.y - h;
    softShadow(ctx, e.x, e.y + 5, 44 * s);
    rrect(ctx, e.x - w / 2, top, w, h, 4 * s, e.c);
    rect(ctx, e.x + w / 2 - 16 * s, top - 26 * s, 11 * s, 24 * s, '#8d6e63'); // chimney
    tri(ctx, e.x - w / 2 - 9 * s, top + 3 * s, e.x + w / 2 + 9 * s, top + 3 * s, e.x, top - 34 * s, e.c2);
    tri(ctx, e.x, top - 34 * s, e.x + w / 2 + 9 * s, top + 3 * s, e.x + 12 * s, top + 3 * s, 'rgba(0,0,0,0.15)');
    // Windows: pat=1 lights them warm, pat=0 leaves them dark glass.
    [[-22, 14], [10, 14], [-22, 34]].forEach(([dx, dy], i) => {
      const lit = e.pat ? hash(e.seed + i * 7) > 0.25 : hash(e.seed + i * 7) > 0.85;
      rrect(ctx, e.x + dx * s, top + dy * s, 15 * s, 15 * s, 2.5 * s, lit ? '#ffd166' : '#3d5a80');
      line(ctx, e.x + (dx + 7.5) * s, top + dy * s, e.x + (dx + 7.5) * s, top + (dy + 15) * s, 'rgba(29,36,56,0.55)', 1.8 * s);
    });
    rrect(ctx, e.x + 12 * s, e.y - 27 * s, 15 * s, 27 * s, 6 * s, '#5e3d27');
    circ(ctx, e.x + 23 * s, e.y - 13 * s, 2 * s, '#ffd166');
  },
  lighthouse(ctx, e, t) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 66 * s, 34 * s);
    glow(ctx, e.x, e.y - 58 * s, 56 * s, '#ffd166', 0.5 + 0.18 * Math.sin(t * 2));
    // Tapered tower; pat=1 adds a third stripe.
    poly(ctx, [[e.x - 19 * s, e.y + 64 * s], [e.x - 12 * s, e.y - 40 * s], [e.x + 12 * s, e.y - 40 * s], [e.x + 19 * s, e.y + 64 * s]], e.c);
    const stripes = e.pat ? [-26, 4, 34] : [-12, 22];
    stripes.forEach((dy) => {
      const wTop = 13.5 * s, wBot = 16.5 * s;
      poly(ctx, [[e.x - wBot, e.y + (dy + 15) * s], [e.x - wTop, e.y + dy * s], [e.x + wTop, e.y + dy * s], [e.x + wBot, e.y + (dy + 15) * s]], e.c2);
    });
    rrect(ctx, e.x - 15 * s, e.y - 52 * s, 30 * s, 13 * s, 3 * s, '#1d2438');
    circ(ctx, e.x, e.y - 45 * s, 6.5 * s, '#ffd166');
    tri(ctx, e.x - 17 * s, e.y - 52 * s, e.x + 17 * s, e.y - 52 * s, e.x, e.y - 72 * s, e.c2);
    rrect(ctx, e.x - 6 * s, e.y + 40 * s, 12 * s, 24 * s, 5 * s, '#1d2438');
    circ(ctx, e.x, e.y - 6 * s, 5 * s, '#3d5a80');
  },
  shop(ctx, e) {
    const s = e.s, w = 118 * s, top = e.y - 118 * s;
    softShadow(ctx, e.x, e.y + 136 * s, 66 * s);
    rrect(ctx, e.x - w / 2, top, w, 132 * s, 5 * s, e.c);
    rect(ctx, e.x - w / 2, top, w, 10 * s, 'rgba(0,0,0,0.10)');
    tri(ctx, e.x - w / 2 - 8 * s, top + 4 * s, e.x + w / 2 + 8 * s, top + 4 * s, e.x, top - 30 * s, '#8d6e63');
    // Upper windows.
    [-34, 0, 34].forEach((dx, i) => {
      rrect(ctx, e.x + (dx - 11) * s, top + 20 * s, 22 * s, 26 * s, 3 * s, hash(e.seed + i) > 0.4 ? '#a8dadc' : '#ffd166');
      line(ctx, e.x + dx * s, top + 20 * s, e.x + dx * s, top + 46 * s, 'rgba(29,36,56,0.5)', 2 * s);
    });
    // Awning: pat=0 striped, pat=1 solid with scallops.
    const ay = e.y - 34 * s;
    if (e.pat === 0) {
      for (let i = 0; i < 8; i++)
        poly(ctx, [[e.x - 56 * s + i * 14 * s, ay], [e.x - 42 * s + i * 14 * s, ay],
          [e.x - 38 * s + i * 14 * s, ay + 20 * s], [e.x - 52 * s + i * 14 * s, ay + 20 * s]],
          i % 2 ? '#fdf6e3' : e.c2);
    } else {
      poly(ctx, [[e.x - 56 * s, ay], [e.x + 56 * s, ay], [e.x + 60 * s, ay + 18 * s], [e.x - 60 * s, ay + 18 * s]], e.c2);
      for (let i = 0; i < 8; i++) circ(ctx, e.x - 52 * s + i * 15 * s, ay + 19 * s, 7.5 * s, e.c2);
    }
    // Display window with goods + door.
    rrect(ctx, e.x - 50 * s, ay + 24 * s, 62 * s, 52 * s, 4 * s, '#fff3d6');
    ctx.save(); ctx.beginPath(); ctx.roundRect(e.x - 50 * s, ay + 24 * s, 62 * s, 52 * s, 4 * s); ctx.clip();
    for (let i = 0; i < 6; i++) {
      const gx = e.x - 40 * s + (i % 3) * 20 * s, gy = ay + (44 + Math.floor(i / 3) * 24) * s;
      circ(ctx, gx, gy, 7.5 * s, ['#f4845f', '#f2b544', '#bc4749', '#f4a6c0', '#e0b1cb', '#386641'][(i + e.seed) % 6]);
      circ(ctx, gx - 2 * s, gy - 3 * s, 2.4 * s, '#ffffff');
    }
    ctx.restore();
    rrect(ctx, e.x + 22 * s, ay + 24 * s, 28 * s, 76 * s, 12 * s, e.c2);
    circ(ctx, e.x + 28 * s, ay + 64 * s, 2.6 * s, '#ffd166');
  },
  sign(ctx, e) {
    const s = e.s;
    line(ctx, e.x - 30 * s, e.y - 26 * s, e.x + 6 * s, e.y - 26 * s, '#1d2438', 3.4 * s);
    line(ctx, e.x - 2 * s, e.y - 26 * s, e.x - 2 * s, e.y - 12 * s, '#1d2438', 2.4 * s);
    circ(ctx, e.x - 2 * s, e.y + 8 * s, 21 * s, e.c);
    circ(ctx, e.x - 2 * s, e.y + 8 * s, 16.5 * s, '#fdf6e3');
    // Icon by seed: pretzel knot / cup / cake / loaf.
    const kind = e.seed % 4, cx = e.x - 2 * s, cy = e.y + 8 * s;
    ctx.strokeStyle = e.c; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    if (kind === 0) { ctx.beginPath(); ctx.arc(cx, cy, 8 * s, 0, Math.PI * 2); ctx.stroke(); line(ctx, cx - 7 * s, cy + 7 * s, cx + 7 * s, cy - 7 * s, e.c, 3.4 * s); }
    else if (kind === 1) { rrect(ctx, cx - 8 * s, cy - 5 * s, 15 * s, 12 * s, 3 * s, e.c); ctx.beginPath(); ctx.arc(cx + 10 * s, cy + 1 * s, 4.5 * s, -1.2, 1.2); ctx.stroke(); }
    else if (kind === 2) { rect(ctx, cx - 10 * s, cy + 1 * s, 20 * s, 8 * s, e.c); rect(ctx, cx - 7 * s, cy - 7 * s, 14 * s, 8 * s, e.c); circ(ctx, cx, cy - 10 * s, 3.4 * s, '#bc4749'); }
    else { ell(ctx, cx, cy + 2 * s, 12 * s, 7.5 * s, e.c); line(ctx, cx - 6 * s, cy - 2 * s, cx - 2 * s, cy + 3 * s, '#fdf6e3', 2.4 * s); line(ctx, cx + 1 * s, cy - 2 * s, cx + 5 * s, cy + 3 * s, '#fdf6e3', 2.4 * s); }
  },
  dome(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 96 * s, 92 * s);
    rrect(ctx, e.x - 78 * s, e.y + 6 * s, 156 * s, 88 * s, 6 * s, '#3d405b');
    for (let i = 0; i < 5; i++)
      rrect(ctx, e.x + (-62 + i * 28) * s, e.y + 34 * s, 17 * s, 24 * s, 3 * s, hash(e.seed + i * 3) > 0.35 ? '#ffd166' : '#232946');
    rrect(ctx, e.x - 13 * s, e.y + 52 * s, 26 * s, 42 * s, 11 * s, '#232946');
    // Rotating dome with telescope slit; pat=1 opens the slit wider & lit.
    ctx.beginPath(); ctx.arc(e.x, e.y + 10 * s, 72 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    ctx.beginPath(); ctx.arc(e.x, e.y + 10 * s, 72 * s, Math.PI * 1.5, 0);
    ctx.lineTo(e.x, e.y + 10 * s); ctx.closePath(); ctx.fillStyle = 'rgba(106,76,147,0.25)'; ctx.fill();
    rect(ctx, e.x - 76 * s, e.y + 4 * s, 152 * s, 10 * s, e.c2);
    const slitW = (e.pat ? 26 : 15) * s;
    poly(ctx, [[e.x + 6 * s, e.y - 62 * s], [e.x + 6 * s + slitW, e.y - 58 * s], [e.x + 22 * s + slitW, e.y + 8 * s], [e.x + 22 * s, e.y + 8 * s]],
      e.pat ? '#ffd166' : '#1b1f3b');
    if (e.pat) glow(ctx, e.x + 24 * s, e.y - 30 * s, 44 * s, '#ffd166', 0.5);
    line(ctx, e.x, e.y - 62 * s, e.x, e.y - 84 * s, '#e8eaf6', 3 * s);
  },
  stall(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 74 * s, 74 * s);
    rect(ctx, e.x - 62 * s, e.y - 6 * s, 124 * s, 78 * s, '#7f5539');
    rect(ctx, e.x - 62 * s, e.y - 6 * s, 124 * s, 12 * s, '#9c6644');
    // Goods on the counter.
    for (let i = 0; i < 5; i++) {
      const gx = e.x - 44 * s + i * 22 * s;
      circ(ctx, gx, e.y - 14 * s, 8.5 * s, ['#f4845f', '#ffd166', '#bc4749', '#a3b18a', '#f4a6c0'][(i + e.seed) % 5]);
      rrect(ctx, gx - 7 * s, e.y - 8 * s, 14 * s, 10 * s, 2 * s, '#5e3d27');
    }
    line(ctx, e.x - 58 * s, e.y - 6 * s, e.x - 58 * s, e.y - 66 * s, '#5e3d27', 5 * s);
    line(ctx, e.x + 58 * s, e.y - 6 * s, e.x + 58 * s, e.y - 66 * s, '#5e3d27', 5 * s);
    // Roof: pat=0 striped, pat=1 solid with snow trim.
    if (e.pat === 0) {
      for (let i = 0; i < 7; i++)
        poly(ctx, [[e.x - 70 * s + i * 20 * s, e.y - 58 * s], [e.x - 50 * s + i * 20 * s, e.y - 58 * s],
          [e.x - 44 * s + i * 20 * s, e.y - 88 * s], [e.x - 64 * s + i * 20 * s, e.y - 88 * s]],
          i % 2 ? e.c2 : e.c);
    } else {
      poly(ctx, [[e.x - 72 * s, e.y - 56 * s], [e.x + 72 * s, e.y - 56 * s], [e.x + 46 * s, e.y - 90 * s], [e.x - 46 * s, e.y - 90 * s]], e.c);
      for (let i = 0; i < 7; i++) circ(ctx, e.x - 60 * s + i * 20 * s, e.y - 55 * s, 9 * s, '#ffffff');
    }
    ell(ctx, e.x, e.y - 90 * s, 48 * s, 8 * s, '#ffffff');
  },
  tent(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 34 * s, 58 * s);
    poly(ctx, [[e.x - 58 * s, e.y + 34 * s], [e.x, e.y - 52 * s], [e.x + 58 * s, e.y + 34 * s]], e.c);
    poly(ctx, [[e.x, e.y - 52 * s], [e.x + 58 * s, e.y + 34 * s], [e.x + 16 * s, e.y + 34 * s]], 'rgba(0,0,0,0.16)');
    poly(ctx, [[e.x - 20 * s, e.y + 34 * s], [e.x, e.y - 18 * s], [e.x + 20 * s, e.y + 34 * s]], '#1d2438');
    poly(ctx, [[e.x - 20 * s, e.y + 34 * s], [e.x, e.y - 18 * s], [e.x - 4 * s, e.y + 34 * s]], e.c2);
    if (e.pat) { circ(ctx, e.x + 30 * s, e.y - 2 * s, 9 * s, '#ffd166'); circ(ctx, e.x + 30 * s, e.y - 2 * s, 9 * s, 'rgba(255,209,102,0.35)'); }
    line(ctx, e.x, e.y - 52 * s, e.x, e.y - 66 * s, '#5e3d27', 3 * s);
    tri(ctx, e.x, e.y - 66 * s, e.x, e.y - 54 * s, e.x + 16 * s * e.flip, e.y - 60 * s, e.c2);
  },
  bridge(ctx, e) {
    const s = e.s;
    ctx.beginPath(); ctx.moveTo(e.x - 118 * s, e.y + 34 * s);
    ctx.quadraticCurveTo(e.x, e.y - 44 * s, e.x + 118 * s, e.y + 34 * s);
    ctx.lineTo(e.x + 118 * s, e.y + 52 * s);
    ctx.quadraticCurveTo(e.x, e.y - 18 * s, e.x - 118 * s, e.y + 52 * s); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    ctx.strokeStyle = e.c2; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(e.x - 118 * s, e.y + 16 * s);
    ctx.quadraticCurveTo(e.x, e.y - 58 * s, e.x + 118 * s, e.y + 16 * s); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const fx = e.x - 104 * s + i * 26 * s;
      const fy = e.y + 16 * s - Math.sin((i / 8) * Math.PI) * 52 * s;
      line(ctx, fx, fy, fx, fy + 20 * s, e.c2, 4 * s);
    }
    if (e.pat) [-96, 96].forEach((dx) => { // bridge lanterns lit
      glow(ctx, e.x + dx * s, e.y - 6 * s, 30 * s, '#ffd166', 0.65);
      rrect(ctx, e.x + (dx - 7) * s, e.y - 16 * s, 14 * s, 20 * s, 4 * s, '#ffd166');
      tri(ctx, e.x + (dx - 10) * s, e.y - 16 * s, e.x + (dx + 10) * s, e.y - 16 * s, e.x + dx * s, e.y - 27 * s, e.c2);
    });
  },
  fence(ctx, e) {
    const s = e.s, n = 7;
    for (let i = 0; i < n; i++) {
      const x = e.x - 66 * s + i * 22 * s;
      rrect(ctx, x - 4.5 * s, e.y - 30 * s, 9 * s, 44 * s, 4 * s, e.c);
      circ(ctx, x, e.y - 32 * s, 5 * s, e.c);
    }
    rect(ctx, e.x - 72 * s, e.y - 20 * s, 144 * s, 6 * s, 'rgba(0,0,0,0.28)');
    if (e.pat === 0) rect(ctx, e.x - 72 * s, e.y + 0 * s, 144 * s, 6 * s, 'rgba(0,0,0,0.28)');
  },

  // ---------------------------------------------------------- props
  lamp(ctx, e, t) {
    const s = e.s;
    glow(ctx, e.x, e.y - 52 * s, 42 * s, e.c, 0.55 + 0.1 * Math.sin(t * 3 + e.seed));
    line(ctx, e.x, e.y + 26 * s, e.x, e.y - 44 * s, '#1d2438', 5 * s);
    ell(ctx, e.x, e.y + 28 * s, 13 * s, 4.5 * s, '#1d2438');
    circ(ctx, e.x, e.y - 52 * s, 12 * s, e.c);
    circ(ctx, e.x - 3 * s, e.y - 56 * s, 5 * s, '#ffffff');
    tri(ctx, e.x - 15 * s, e.y - 60 * s, e.x + 15 * s, e.y - 60 * s, e.x, e.y - 74 * s, '#1d2438');
  },
  lantern(ctx, e, t) {
    const s = e.s;
    glow(ctx, e.x, e.y, 36 * s, e.c, 0.6 + 0.12 * Math.sin(t * 3.4 + e.seed));
    rrect(ctx, e.x - 11 * s, e.y - 15 * s, 22 * s, 30 * s, 9 * s, e.c);
    ctx.strokeStyle = 'rgba(29,36,56,0.45)'; ctx.lineWidth = 2 * s;
    [-6, 0, 6].forEach((dx) => { ctx.beginPath(); ctx.moveTo(e.x + dx * s, e.y - 14 * s); ctx.lineTo(e.x + dx * s, e.y + 14 * s); ctx.stroke(); });
    rect(ctx, e.x - 8 * s, e.y - 19 * s, 16 * s, 5 * s, '#1d2438');
    rect(ctx, e.x - 8 * s, e.y + 15 * s, 16 * s, 5 * s, '#1d2438');
  },
  stoneLantern(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 40 * s, 26 * s);
    rrect(ctx, e.x - 16 * s, e.y + 28 * s, 32 * s, 10 * s, 3 * s, e.c);
    rect(ctx, e.x - 6 * s, e.y + 2 * s, 12 * s, 27 * s, e.c);
    rrect(ctx, e.x - 15 * s, e.y - 22 * s, 30 * s, 25 * s, 4 * s, e.c);
    if (e.pat) { glow(ctx, e.x, e.y - 10 * s, 34 * s, e.c2, 0.7); rrect(ctx, e.x - 8 * s, e.y - 18 * s, 16 * s, 17 * s, 3 * s, e.c2); }
    else rrect(ctx, e.x - 8 * s, e.y - 18 * s, 16 * s, 17 * s, 3 * s, '#3d405b');
    poly(ctx, [[e.x - 22 * s, e.y - 22 * s], [e.x + 22 * s, e.y - 22 * s], [e.x + 12 * s, e.y - 36 * s], [e.x - 12 * s, e.y - 36 * s]], e.c);
    circ(ctx, e.x, e.y - 40 * s, 5.5 * s, e.c);
  },
  stringLights(ctx, e, t) {
    const s = e.s, w = 190 * s;
    ctx.strokeStyle = 'rgba(29,36,56,0.75)'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(e.x - w / 2, e.y - 34 * s);
    ctx.quadraticCurveTo(e.x, e.y + 26 * s, e.x + w / 2, e.y - 34 * s); ctx.stroke();
    const cols = e.pat ? ['#7fe7dc', '#a8dadc', '#f4a6c0', '#e0b1cb'] : [e.c, e.c2, '#f4a6c0', '#7fe7dc'];
    for (let i = 0; i < 11; i++) {
      const f = i / 10, x = e.x - w / 2 + f * w;
      const y = (1 - f) * (1 - f) * (e.y - 34 * s) + 2 * (1 - f) * f * (e.y + 26 * s) + f * f * (e.y - 34 * s);
      const tw = 0.7 + 0.3 * Math.sin(t * 3.2 + i * 1.7 + e.seed);
      line(ctx, x, y, x, y + 7 * s, 'rgba(29,36,56,0.8)', 2 * s);
      ctx.save(); ctx.globalAlpha = tw;
      glow(ctx, x, y + 13 * s, 17 * s, cols[i % cols.length], 0.65);
      circ(ctx, x, y + 13 * s, 6 * s, cols[i % cols.length]);
      circ(ctx, x - 2 * s, y + 11 * s, 2 * s, '#ffffff'); ctx.restore();
    }
  },
  flag(ctx, e, t) {
    const s = e.s, wave = Math.sin(t * 4 + e.seed) * 3 * s;
    line(ctx, e.x, e.y + 34 * s, e.x, e.y - 40 * s, '#5e3d27', 4.5 * s);
    circ(ctx, e.x, e.y - 43 * s, 4.5 * s, '#ffd166');
    ctx.beginPath(); ctx.moveTo(e.x, e.y - 40 * s);
    ctx.quadraticCurveTo(e.x + 20 * s, e.y - 44 * s + wave, e.x + 38 * s, e.y - 34 * s + wave);
    ctx.quadraticCurveTo(e.x + 20 * s, e.y - 26 * s + wave, e.x, e.y - 22 * s);
    ctx.closePath(); ctx.fillStyle = e.c; ctx.fill();
  },
  crate(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 22 * s, 30 * s);
    rrect(ctx, e.x - 24 * s, e.y - 20 * s, 48 * s, 42 * s, 3 * s, e.c);
    ctx.strokeStyle = 'rgba(60,38,20,0.55)'; ctx.lineWidth = 3 * s;
    ctx.strokeRect(e.x - 24 * s, e.y - 20 * s, 48 * s, 42 * s);
    line(ctx, e.x - 24 * s, e.y - 20 * s, e.x + 24 * s, e.y + 22 * s, 'rgba(60,38,20,0.4)', 3 * s);
    line(ctx, e.x + 24 * s, e.y - 20 * s, e.x - 24 * s, e.y + 22 * s, 'rgba(60,38,20,0.4)', 3 * s);
    circ(ctx, e.x - 10 * s, e.y - 24 * s, 8 * s, '#f4845f');
    circ(ctx, e.x + 4 * s, e.y - 26 * s, 8 * s, '#ffd166');
    circ(ctx, e.x + 15 * s, e.y - 23 * s, 7 * s, '#bc4749');
  },
  barrel(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 26 * s, 26 * s);
    ctx.beginPath(); ctx.moveTo(e.x - 17 * s, e.y - 24 * s);
    ctx.quadraticCurveTo(e.x - 24 * s, e.y, e.x - 17 * s, e.y + 25 * s);
    ctx.lineTo(e.x + 17 * s, e.y + 25 * s);
    ctx.quadraticCurveTo(e.x + 24 * s, e.y, e.x + 17 * s, e.y - 24 * s); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    ell(ctx, e.x, e.y - 24 * s, 17 * s, 5.5 * s, e.c2);
    [-12, 8].forEach((dy) => {
      ctx.beginPath(); ctx.ellipse(e.x, e.y + dy * s, 21.5 * s, 5 * s, 0, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = '#3d405b'; ctx.lineWidth = 3.4 * s; ctx.stroke();
    });
  },
  buoy(ctx, e, t) {
    const s = e.s, bob = Math.sin(t * 2 + e.seed * 3) * 3;
    ell(ctx, e.x, e.y + 16 * s + bob, 26 * s, 6 * s, 'rgba(255,255,255,0.4)');
    poly(ctx, [[e.x - 16 * s, e.y + 14 * s + bob], [e.x - 7 * s, e.y - 20 * s + bob], [e.x + 7 * s, e.y - 20 * s + bob], [e.x + 16 * s, e.y + 14 * s + bob]], e.c);
    rect(ctx, e.x - 12.5 * s, e.y - 4 * s + bob, 25 * s, 9 * s, e.c2);
    circ(ctx, e.x, e.y - 26 * s + bob, 6 * s, e.c2);
    glow(ctx, e.x, e.y - 26 * s + bob, 18 * s, '#ffd166', 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.6 + e.seed)));
  },
  boat(ctx, e, t) {
    const s = e.s, bob = Math.sin(t * 1.7 + e.seed * 2) * 3.2;
    ctx.save(); ctx.translate(e.x, e.y + bob); ctx.scale(e.flip * s, s);
    ctx.rotate(Math.sin(t * 1.3 + e.seed) * 0.02);
    ell(ctx, 0, 30, 52, 7, 'rgba(255,255,255,0.35)');
    line(ctx, 0, 12, 0, -64, '#5e3d27', 4.5);
    poly(ctx, [[3, -62], [3, 6], [40, 6]], e.c2);                       // main sail
    poly(ctx, [[-3, -52], [-3, 6], [-30, 6]], 'rgba(255,255,255,0.75)'); // jib
    tri(ctx, 0, -64, 0, -52, 18, -58, '#e4572e');                        // pennant
    poly(ctx, [[-46, 10], [46, 10], [34, 30], [-34, 30]], e.c);          // hull
    rect(ctx, -46, 6, 92, 7, 'rgba(0,0,0,0.22)');
    circ(ctx, -16, 20, 5, '#fdf6e3'); circ(ctx, 4, 20, 5, '#fdf6e3'); circ(ctx, 24, 20, 5, '#fdf6e3');
    ctx.restore();
  },
  fish(ctx, e, t) {
    const s = e.s, arc = Math.sin(t * 2.2 + e.seed) * 5;
    ctx.save(); ctx.translate(e.x, e.y + arc); ctx.rotate(-0.5); ctx.scale(s, s);
    ell(ctx, 0, 0, 24, 11, e.c);
    poly(ctx, [[20, 0], [38, -13], [38, 13]], e.c);
    circ(ctx, -13, -3, 3.4, '#1d2438');
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-2, 0, 9, -1.1, 1.1); ctx.stroke();
    ctx.restore();
    ell(ctx, e.x - 6 * s, e.y + 26 * s, 20 * s, 5 * s, 'rgba(255,255,255,0.55)');
    circ(ctx, e.x - 18 * s, e.y + 16 * s, 3.4 * s, 'rgba(255,255,255,0.8)');
    circ(ctx, e.x + 8 * s, e.y + 12 * s, 2.8 * s, 'rgba(255,255,255,0.8)');
  },
  campfire(ctx, e, t) {
    const s = e.s;
    glow(ctx, e.x, e.y - 12 * s, 78 * s, '#f4845f', 0.5 + 0.12 * Math.sin(t * 6));
    ell(ctx, e.x, e.y + 18 * s, 44 * s, 11 * s, 'rgba(0,0,0,0.3)');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI;
      circ(ctx, e.x + Math.cos(a) * 36 * s, e.y + 14 * s - Math.sin(a) * 7 * s, 7 * s, '#8d99ae');
    }
    line(ctx, e.x - 26 * s, e.y + 14 * s, e.x + 22 * s, e.y + 2 * s, '#5e3d27', 8 * s);
    line(ctx, e.x + 26 * s, e.y + 14 * s, e.x - 22 * s, e.y + 2 * s, '#7f5539', 8 * s);
    const flick = 1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 15.7) * 0.05;
    [[30, e.c], [21, '#f2b544'], [12, e.c2]].forEach(([h, col], i) => {
      ctx.beginPath();
      ctx.moveTo(e.x - h * 0.62 * s, e.y + 8 * s);
      ctx.quadraticCurveTo(e.x - h * 0.5 * s, e.y - h * 0.6 * s * flick, e.x + Math.sin(t * 7 + i) * 4 * s, e.y - h * 1.55 * s * flick);
      ctx.quadraticCurveTo(e.x + h * 0.55 * s, e.y - h * 0.55 * s * flick, e.x + h * 0.62 * s, e.y + 8 * s);
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    });
    for (let i = 0; i < 6; i++) {
      const fy = e.y - ((t * 26 + i * 17) % 62) * s;
      ctx.save(); ctx.globalAlpha = 0.85 - ((t * 26 + i * 17) % 62) / 80;
      circ(ctx, e.x + Math.sin(t * 3 + i * 2.4) * 12 * s, fy - 16 * s, 2.6 * s, '#ffd166'); ctx.restore();
    }
  },
  log(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 16 * s, 42 * s);
    rrect(ctx, e.x - 42 * s, e.y - 12 * s, 84 * s, 26 * s, 13 * s, e.c);
    ell(ctx, e.x + 40 * s * e.flip, e.y + 1 * s, 9 * s, 12.5 * s, '#e6ccb2');
    ell(ctx, e.x + 40 * s * e.flip, e.y + 1 * s, 5 * s, 7.5 * s, '#c8a27a');
    line(ctx, e.x - 30 * s, e.y - 4 * s, e.x + 26 * s, e.y - 4 * s, 'rgba(60,38,20,0.4)', 3 * s);
    circ(ctx, e.x - 14 * s, e.y - 14 * s, 6 * s, '#74c69d');
    circ(ctx, e.x + 18 * s, e.y - 14 * s, 5 * s, '#40916c');
  },
  mushroom(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 12 * s, 20 * s);
    rrect(ctx, e.x - 6 * s, e.y - 8 * s, 12 * s, 20 * s, 5 * s, '#f4f1de');
    ctx.beginPath(); ctx.arc(e.x, e.y - 6 * s, 19 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    [[-9, -16, 3.6], [4, -21, 4.4], [11, -12, 3]].forEach(([dx, dy, r]) =>
      circ(ctx, e.x + dx * s, e.y + dy * s, r * s, '#fdf6e3'));
  },
  backpack(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 26 * s, 26 * s);
    rrect(ctx, e.x - 19 * s, e.y - 26 * s, 38 * s, 50 * s, 14 * s, e.c);
    rrect(ctx, e.x - 19 * s, e.y - 26 * s, 38 * s, 16 * s, 8 * s, 'rgba(0,0,0,0.18)');
    rrect(ctx, e.x - 12 * s, e.y - 2 * s, 24 * s, 20 * s, 7 * s, e.c2);
    line(ctx, e.x - 12 * s, e.y + 6 * s, e.x + 12 * s, e.y + 6 * s, 'rgba(29,36,56,0.5)', 2.6 * s);
    ctx.beginPath(); ctx.arc(e.x, e.y - 27 * s, 9 * s, Math.PI, 0);
    ctx.strokeStyle = e.c2; ctx.lineWidth = 4 * s; ctx.stroke();
    circ(ctx, e.x + 14 * s, e.y - 14 * s, 5 * s, '#ffd166');
  },
  signpost(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 38 * s, 24 * s);
    rect(ctx, e.x - 4 * s, e.y - 42 * s, 8 * s, 80 * s, '#7f5539');
    ctx.save(); ctx.translate(e.x, e.y - 30 * s); ctx.scale(e.flip * s, s);
    poly(ctx, [[-6, -10], [34, -10], [46, 0], [34, 10], [-6, 10]], e.c);
    circ(ctx, 16, 0, 4.5, '#5e3d27');
    ctx.restore();
    ctx.save(); ctx.translate(e.x, e.y - 8 * s); ctx.scale(-e.flip * s, s);
    poly(ctx, [[-6, -9], [28, -9], [38, 0], [28, 9], [-6, 9]], '#b08968');
    ctx.restore();
    circ(ctx, e.x, e.y - 46 * s, 6 * s, '#5e3d27');
  },
  telescope(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 46 * s, 40 * s);
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    line(ctx, 0, 6, -24, 46, '#5e503f', 5); line(ctx, 0, 6, 24, 46, '#5e503f', 5); line(ctx, 0, 6, 0, 46, '#5e503f', 5);
    ctx.save(); ctx.translate(0, -6); ctx.rotate(-0.62);
    rrect(ctx, -42, -11, 88, 22, 10, e.c);
    rrect(ctx, 30, -13, 20, 26, 6, e.c2);
    rrect(ctx, -52, -7, 14, 14, 5, '#1d2438');
    circ(ctx, 47, 0, 8, '#a8dadc'); circ(ctx, 47, 0, 4.5, '#457b9d');
    rect(ctx, -6, -14, 8, 28, 'rgba(0,0,0,0.2)');
    ctx.restore(); ctx.restore();
  },
  bicycle(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 30 * s, 52 * s);
    ctx.strokeStyle = '#1d2438'; ctx.lineWidth = 4 * s;
    [-34, 34].forEach((dx) => { ctx.beginPath(); ctx.arc(e.x + dx * s, e.y + 12 * s, 19 * s, 0, Math.PI * 2); ctx.stroke(); });
    ctx.strokeStyle = e.c; ctx.lineWidth = 4.6 * s; ctx.lineCap = 'round';
    line(ctx, e.x - 34 * s, e.y + 12 * s, e.x - 8 * s, e.y - 16 * s, e.c, 4.6 * s);
    line(ctx, e.x - 8 * s, e.y - 16 * s, e.x + 22 * s, e.y - 14 * s, e.c, 4.6 * s);
    line(ctx, e.x + 22 * s, e.y - 14 * s, e.x + 34 * s, e.y + 12 * s, e.c, 4.6 * s);
    line(ctx, e.x + 22 * s, e.y - 14 * s, e.x + 2 * s, e.y + 12 * s, e.c, 4.6 * s);
    line(ctx, e.x + 2 * s, e.y + 12 * s, e.x - 34 * s, e.y + 12 * s, e.c, 4.6 * s);
    line(ctx, e.x - 8 * s, e.y - 16 * s, e.x - 13 * s, e.y - 26 * s, '#1d2438', 4 * s);
    rrect(ctx, e.x - 24 * s, e.y - 31 * s, 22 * s, 7 * s, 3.5 * s, '#5e3d27');
    line(ctx, e.x + 22 * s, e.y - 14 * s, e.x + 27 * s, e.y - 27 * s, '#1d2438', 4 * s);
    ctx.beginPath(); ctx.arc(e.x + 31 * s, e.y - 29 * s, 7 * s, Math.PI * 0.9, Math.PI * 2.1); ctx.strokeStyle = '#1d2438'; ctx.stroke();
    // Basket with baguettes.
    poly(ctx, [[e.x + 34 * s, e.y - 24 * s], [e.x + 56 * s, e.y - 24 * s], [e.x + 52 * s, e.y - 6 * s], [e.x + 38 * s, e.y - 6 * s]], '#b08968');
    line(ctx, e.x + 42 * s, e.y - 24 * s, e.x + 36 * s, e.y - 42 * s, '#e6ccb2', 6 * s);
    line(ctx, e.x + 50 * s, e.y - 24 * s, e.x + 50 * s, e.y - 44 * s, '#e6ccb2', 6 * s);
  },
  planter(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 28 * s, 34 * s);
    poly(ctx, [[e.x - 26 * s, e.y], [e.x + 26 * s, e.y], [e.x + 19 * s, e.y + 27 * s], [e.x - 19 * s, e.y + 27 * s]], e.c);
    rect(ctx, e.x - 28 * s, e.y - 6 * s, 56 * s, 9 * s, 'rgba(0,0,0,0.18)');
    circ(ctx, e.x - 16 * s, e.y - 14 * s, 13 * s, '#40916c');
    circ(ctx, e.x + 14 * s, e.y - 15 * s, 14 * s, '#2d6a4f');
    circ(ctx, e.x, e.y - 22 * s, 15 * s, '#74c69d');
    [[-18, -18], [-4, -28], [12, -22], [20, -10], [-12, -8]].forEach(([dx, dy]) => {
      circ(ctx, e.x + dx * s, e.y + dy * s, 6 * s, e.c2);
      circ(ctx, e.x + dx * s, e.y + dy * s, 2.4 * s, '#ffd166');
    });
  },
  cake(ctx, e) {
    const s = e.s;
    ell(ctx, e.x, e.y + 20 * s, 30 * s, 6 * s, '#e8eaf6');
    line(ctx, e.x, e.y + 20 * s, e.x, e.y + 8 * s, '#8d99ae', 4 * s);
    rrect(ctx, e.x - 24 * s, e.y - 6 * s, 48 * s, 16 * s, 4 * s, e.c);
    rrect(ctx, e.x - 17 * s, e.y - 20 * s, 34 * s, 15 * s, 4 * s, '#fdf6e3');
    for (let i = 0; i < 5; i++) circ(ctx, e.x - 16 * s + i * 8 * s, e.y - 6 * s, 4.6 * s, '#fdf6e3');
    circ(ctx, e.x, e.y - 26 * s, 6 * s, e.c2);
    line(ctx, e.x, e.y - 30 * s, e.x + 5 * s, e.y - 37 * s, '#386641', 2.6 * s);
  },
  balloon(ctx, e, t) {
    const s = e.s, sway = Math.sin(t * 1.5 + e.seed) * 4;
    ctx.strokeStyle = 'rgba(29,36,56,0.6)'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(e.x + sway, e.y + 26 * s);
    ctx.quadraticCurveTo(e.x - 6 * s, e.y + 48 * s, e.x + 2 * s, e.y + 70 * s); ctx.stroke();
    ell(ctx, e.x + sway, e.y, 21 * s, 26 * s, e.c);
    ell(ctx, e.x + sway - 7 * s, e.y - 9 * s, 7 * s, 11 * s, 'rgba(255,255,255,0.45)', -0.4);
    tri(ctx, e.x + sway - 4 * s, e.y + 25 * s, e.x + sway + 4 * s, e.y + 25 * s, e.x + sway, e.y + 31 * s, e.c);
  },
  gift(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 22 * s, 28 * s);
    rrect(ctx, e.x - 21 * s, e.y - 12 * s, 42 * s, 34 * s, 3 * s, e.c);
    rect(ctx, e.x - 24 * s, e.y - 20 * s, 48 * s, 11 * s, e.c);
    rect(ctx, e.x - 24 * s, e.y - 20 * s, 48 * s, 11 * s, 'rgba(0,0,0,0.14)');
    rect(ctx, e.x - 4 * s, e.y - 20 * s, 8 * s, 42 * s, e.c2);
    ell(ctx, e.x - 8 * s, e.y - 26 * s, 8 * s, 5 * s, e.c2, -0.6);
    ell(ctx, e.x + 8 * s, e.y - 26 * s, 8 * s, 5 * s, e.c2, 0.6);
  },
  wreath(ctx, e) {
    const s = e.s;
    ctx.beginPath(); ctx.arc(e.x, e.y, 19 * s, 0, Math.PI * 2);
    ctx.strokeStyle = e.c; ctx.lineWidth = 11 * s; ctx.stroke();
    if (e.pat) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      circ(ctx, e.x + Math.cos(a) * 19 * s, e.y + Math.sin(a) * 19 * s, 3.8 * s, e.c2);
    }
    poly(ctx, [[e.x, e.y + 20 * s], [e.x - 13 * s, e.y + 30 * s], [e.x - 3 * s, e.y + 34 * s]], '#bc4749');
    poly(ctx, [[e.x, e.y + 20 * s], [e.x + 13 * s, e.y + 30 * s], [e.x + 3 * s, e.y + 34 * s]], '#bc4749');
    circ(ctx, e.x, e.y + 21 * s, 4.5 * s, '#e4572e');
  },
  sled(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 18 * s, 48 * s);
    ctx.strokeStyle = '#5e3d27'; ctx.lineWidth = 4.5 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x - 44 * s, e.y + 12 * s); ctx.lineTo(e.x + 36 * s, e.y + 12 * s);
    ctx.quadraticCurveTo(e.x + 52 * s, e.y + 12 * s, e.x + 52 * s, e.y - 4 * s); ctx.stroke();
    [-30, -6, 18].forEach((dx) => line(ctx, e.x + dx * s, e.y + 12 * s, e.x + dx * s, e.y - 2 * s, '#5e3d27', 4 * s));
    rrect(ctx, e.x - 42 * s, e.y - 10 * s, 84 * s, 9 * s, 4 * s, e.c);
    rrect(ctx, e.x - 30 * s, e.y - 24 * s, 34 * s, 15 * s, 4 * s, '#2a9d8f');
    rect(ctx, e.x - 16 * s, e.y - 24 * s, 6 * s, 15 * s, '#ffd166');
  },

  // ---------------------------------------------------------- creatures
  owl(ctx, e, t) {
    const s = e.s, blink = (t * 0.5 + e.seed) % 3 > 2.85 ? 0.15 : 1;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    ell(ctx, 0, 6, 17, 21, e.c);
    ell(ctx, 0, 13, 11, 13, e.c2);
    tri(ctx, -15, -12, -6, -24, -3, -10, e.c);
    tri(ctx, 15, -12, 6, -24, 3, -10, e.c);
    circ(ctx, -7, -6, 7.5, '#fdf6e3'); circ(ctx, 7, -6, 7.5, '#fdf6e3');
    ell(ctx, -7, -6, 3.4, 3.4 * blink, '#1d2438'); ell(ctx, 7, -6, 3.4, 3.4 * blink, '#1d2438');
    tri(ctx, -3.5, 0, 3.5, 0, 0, 5.5, '#f2b544');
    ell(ctx, -17, 8, 6, 13, 'rgba(0,0,0,0.18)', 0.35);
    line(ctx, -6, 27, -6, 31, '#f2b544', 3); line(ctx, 6, 27, 6, 31, '#f2b544', 3);
    ctx.restore();
  },
  fox(ctx, e) {
    const s = e.s;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 20, 36);
    ell(ctx, 34, 2, 20, 11, e.c, -0.5);            // tail
    ell(ctx, 46, -6, 10, 7, e.c2, -0.5);
    ell(ctx, 0, 4, 30, 16, e.c);                    // body
    ell(ctx, -4, 11, 20, 9, e.c2);
    circ(ctx, -30, -10, 15, e.c);                   // head
    poly(ctx, [[-42, -8], [-24, -16], [-26, 2]], e.c2); // muzzle
    circ(ctx, -41, -7, 3.4, '#1d2438');
    circ(ctx, -31, -14, 3.2, '#1d2438');
    tri(ctx, -40, -20, -34, -36, -28, -20, e.c);
    tri(ctx, -26, -22, -18, -36, -14, -20, e.c);
    tri(ctx, -37, -23, -34, -32, -30, -23, '#1d2438');
    [-18, 14].forEach((dx) => { rect(ctx, dx - 4, 12, 8, 12, e.c); rect(ctx, dx - 4, 19, 8, 5, '#1d2438'); });
    ctx.restore();
  },
  cat(ctx, e, t) {
    const s = e.s, tail = Math.sin(t * 2.2 + e.seed) * 6;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 24, 28);
    ctx.strokeStyle = e.c; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, 16); ctx.quadraticCurveTo(34, 10, 30 + tail, -14); ctx.stroke();
    ell(ctx, 0, 8, 19, 17, e.c);
    ell(ctx, -3, 14, 11, 11, e.c2);
    circ(ctx, -4, -14, 14, e.c);
    tri(ctx, -16, -22, -13, -36, -5, -25, e.c);
    tri(ctx, 4, -25, 10, -37, 12, -22, e.c);
    tri(ctx, -13.5, -25, -12, -32, -8, -25.5, '#f4a6c0');
    circ(ctx, -9, -15, 2.8, '#ffd166'); circ(ctx, 2, -15, 2.8, '#ffd166');
    circ(ctx, -9, -15, 1.3, '#1d2438'); circ(ctx, 2, -15, 1.3, '#1d2438');
    tri(ctx, -5, -9, -1, -9, -3, -6, '#f4a6c0');
    ell(ctx, -12, 24, 8, 4.5, e.c); ell(ctx, 8, 24, 8, 4.5, e.c);
    ctx.restore();
  },
  pigeon(ctx, e, t) {
    const s = e.s, peck = Math.max(0, Math.sin(t * 2.6 + e.seed * 3)) * 4;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 16, 22);
    poly(ctx, [[12, 2], [32, -6], [34, 4], [14, 10]], '#6c7a89');
    ell(ctx, 0, 2, 19, 13, e.c);
    ell(ctx, -2, 0, 12, 8, e.c2);
    circ(ctx, -16, -8 + peck, 8.5, e.c2);
    tri(ctx, -23, -9 + peck, -31, -6 + peck, -23, -4 + peck, '#f2b544');
    circ(ctx, -18, -10 + peck, 2.2, '#1d2438');
    line(ctx, -4, 14, -4, 20, '#e4572e', 2.6); line(ctx, 5, 14, 5, 20, '#e4572e', 2.6);
    ctx.restore();
  },
  duck(ctx, e, t) {
    const s = e.s, bob = Math.sin(t * 2 + e.seed * 2) * 2.4;
    ctx.save(); ctx.translate(e.x, e.y + bob); ctx.scale(e.flip * s, s);
    ell(ctx, 0, 16, 34, 6, 'rgba(255,255,255,0.45)');
    ell(ctx, 2, 4, 27, 16, e.c);
    poly(ctx, [[24, -2], [40, -14], [38, 4]], e.c);
    ell(ctx, 4, 0, 15, 9, 'rgba(0,0,0,0.10)', -0.25);
    circ(ctx, -22, -12, 12.5, e.c);
    ell(ctx, -36, -9, 10, 5.5, e.c2);
    circ(ctx, -25, -15, 2.8, '#1d2438');
    circ(ctx, -18, -6, 4.5, 'rgba(244,166,192,0.8)');
    ctx.restore();
  },
  frog(ctx, e) {
    const s = e.s;
    softShadow(ctx, e.x, e.y + 16 * s, 26 * s);
    ell(ctx, e.x, e.y + 4 * s, 21 * s, 15 * s, e.c);
    ell(ctx, e.x, e.y + 10 * s, 13 * s, 9 * s, e.c2);
    circ(ctx, e.x - 11 * s, e.y - 12 * s, 7.5 * s, e.c);
    circ(ctx, e.x + 11 * s, e.y - 12 * s, 7.5 * s, e.c);
    circ(ctx, e.x - 11 * s, e.y - 13 * s, 4 * s, '#ffffff');
    circ(ctx, e.x + 11 * s, e.y - 13 * s, 4 * s, '#ffffff');
    circ(ctx, e.x - 11 * s, e.y - 13 * s, 2.2 * s, '#1d2438');
    circ(ctx, e.x + 11 * s, e.y - 13 * s, 2.2 * s, '#1d2438');
    ctx.strokeStyle = '#1b4332'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.arc(e.x, e.y - 2 * s, 9 * s, 0.25, Math.PI - 0.25); ctx.stroke();
    circ(ctx, e.x - 15 * s, e.y + 1 * s, 4 * s, 'rgba(244,166,192,0.85)');
    circ(ctx, e.x + 15 * s, e.y + 1 * s, 4 * s, 'rgba(244,166,192,0.85)');
    ell(ctx, e.x - 20 * s, e.y + 14 * s, 9 * s, 5 * s, e.c);
    ell(ctx, e.x + 20 * s, e.y + 14 * s, 9 * s, 5 * s, e.c);
  },
  koi(ctx, e, t) {
    const s = e.s, wig = Math.sin(t * 3 + e.seed * 2) * 0.12;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(wig); ctx.scale(e.flip * s, s);
    ctx.save(); ctx.globalAlpha = 0.92;
    ell(ctx, 0, 0, 30, 12, e.c);
    poly(ctx, [[26, 0], [46, -14], [44, 0], [46, 14]], e.c);
    ell(ctx, -8, -3, 11, 7, e.c2);
    ell(ctx, 12, 4, 8, 5.5, e.c2);
    circ(ctx, -24, -3, 3, '#1d2438');
    ell(ctx, -2, -12, 10, 5, e.c2, -0.5);
    ctx.restore(); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(e.x, e.y, 42 * s, 15 * s, 0, 0.3, Math.PI - 0.6); ctx.stroke(); ctx.restore();
  },
  dragonfly(ctx, e, t) {
    const s = e.s, hover = Math.sin(t * 6 + e.seed) * 3;
    ctx.save(); ctx.translate(e.x, e.y + hover); ctx.rotate(-0.35); ctx.scale(s, s);
    ctx.save(); ctx.globalAlpha = 0.55;
    ell(ctx, -4, -13, 20, 6.5, '#caf0f8', -0.55);
    ell(ctx, -4, 13, 20, 6.5, '#caf0f8', 0.55);
    ell(ctx, 8, -11, 15, 5.5, '#a8dadc', -0.35);
    ell(ctx, 8, 11, 15, 5.5, '#a8dadc', 0.35);
    ctx.restore();
    ell(ctx, 8, 0, 26, 5, e.c);
    circ(ctx, -20, 0, 7, e.c);
    circ(ctx, -23, -3.5, 3.6, '#1d2438'); circ(ctx, -23, 3.5, 3.6, '#1d2438');
    ctx.restore();
  },
  butterfly(ctx, e, t) {
    const s = e.s, flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 7 + e.seed * 2));
    ctx.save(); ctx.translate(e.x + Math.sin(t * 1.8 + e.seed) * 6, e.y + Math.cos(t * 2.3 + e.seed) * 5);
    ctx.scale(s, s);
    [-1, 1].forEach((side) => {
      ctx.save(); ctx.scale(side * flap, 1);
      ell(ctx, 13, -8, 14, 10, e.c, -0.5);
      ell(ctx, 11, 8, 11, 8, e.c2, 0.5);
      circ(ctx, 15, -9, 3.4, '#fdf6e3');
      ctx.restore();
    });
    ell(ctx, 0, 0, 3.6, 13, '#1d2438');
    circ(ctx, 0, -14, 4.4, '#1d2438');
    ctx.strokeStyle = '#1d2438'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.quadraticCurveTo(-8, -26, -12, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.quadraticCurveTo(8, -26, 12, -25); ctx.stroke();
    ctx.restore();
  },
  snowman(ctx, e) {
    const s = e.s;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 44, 40);
    circ(ctx, 0, 22, 27, e.c);
    circ(ctx, 0, -14, 19, e.c);
    circ(ctx, -14, 30, 12, 'rgba(168,218,220,0.5)');
    // Scarf (the difference candidate) + carrot nose shows facing.
    rrect(ctx, -17, -2, 34, 10, 5, e.c2);
    rrect(ctx, 8, 4, 10, 24, 4, e.c2);
    line(ctx, 10, 28, 10, 33, e.c2, 2.6); line(ctx, 15, 28, 15, 33, e.c2, 2.6);
    circ(ctx, -6.5, -18, 2.8, '#1d2438'); circ(ctx, 6.5, -18, 2.8, '#1d2438');
    poly(ctx, [[0, -13], [24, -10], [0, -7]], '#f4845f');
    circ(ctx, -11, -9, 4.2, 'rgba(244,166,192,0.85)');
    circ(ctx, 0, 16, 3.2, '#1d2438'); circ(ctx, 0, 27, 3.2, '#1d2438');
    line(ctx, -22, 10, -42, -8, '#7f5539', 4.5);
    line(ctx, 22, 10, 40, -2, '#7f5539', 4.5);
    line(ctx, 34, -4, 42, -14, '#7f5539', 3.4);
    rrect(ctx, -14, -44, 28, 17, 3, '#1d2438');
    rect(ctx, -20, -29, 40, 6, '#1d2438');
    rect(ctx, -14, -33, 28, 5, e.c2);
    ctx.restore();
  },

  // ---------------------------------------------------------- pond things
  lily(ctx, e) {
    const s = e.s;
    ell(ctx, e.x, e.y + 4 * s, 34 * s, 13 * s, 'rgba(0,80,110,0.25)');
    ctx.beginPath(); ctx.ellipse(e.x, e.y, 32 * s, 14 * s, 0, 0.5, Math.PI * 2 - 0.5);
    ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fillStyle = e.c; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - 24 * s, e.y - 6 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + 6 * s, e.y - 12 * s); ctx.stroke();
    if (e.pat) { // a bloom riding the pad
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ell(ctx, e.x - 8 * s + Math.cos(a) * 6 * s, e.y - 8 * s + Math.sin(a) * 4 * s, 6 * s, 4.4 * s, '#f4a6c0', a);
      }
      circ(ctx, e.x - 8 * s, e.y - 8 * s, 3.6 * s, '#ffd166');
    }
  },
  lotus(ctx, e) {
    const s = e.s;
    ell(ctx, e.x, e.y + 10 * s, 26 * s, 7 * s, 'rgba(0,80,110,0.25)');
    [-1, 1].forEach((side) => {
      ctx.save(); ctx.translate(e.x, e.y + 8 * s); ctx.rotate(side * 0.75);
      ell(ctx, 0, -13 * s, 9 * s, 16 * s, e.c); ctx.restore();
    });
    ell(ctx, e.x, e.y - 8 * s, 10.5 * s, 19 * s, e.c);
    ell(ctx, e.x, e.y - 6 * s, 5.5 * s, 12 * s, 'rgba(255,255,255,0.5)');
    circ(ctx, e.x, e.y + 2 * s, 4.4 * s, '#ffd166');
  },
  reed(ctx, e, t) {
    const s = e.s;
    ctx.strokeStyle = e.c; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(t * 1.6 + e.seed + i) * 3;
      ctx.beginPath(); ctx.moveTo(e.x + i * 7 * s, e.y + 22 * s);
      ctx.quadraticCurveTo(e.x + i * 9 * s, e.y - 22 * s, e.x + i * 12 * s + sway, e.y - (48 + hash(e.seed + i) * 18) * s);
      ctx.stroke();
    }
    rrect(ctx, e.x - 4 * s, e.y - 52 * s, 8 * s, 22 * s, 4 * s, '#7f5539');
    rrect(ctx, e.x + 10 * s, e.y - 42 * s, 7 * s, 18 * s, 3.5 * s, '#9c6644');
  },

  // ---------------------------------------------------------- oasis + fjord
  palm(ctx, e, t) {
    const s = e.s, sway = Math.sin(t * 1.1 + e.seed) * 4;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 58, 44);
    ctx.strokeStyle = '#9c6644'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 58); ctx.quadraticCurveTo(14, 6, 34 + sway, -44); ctx.stroke();
    ctx.strokeStyle = 'rgba(94,61,39,0.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const yy = 44 - i * 20;
      ctx.beginPath(); ctx.moveTo(2 + i * 5, yy); ctx.lineTo(16 + i * 5, yy - 4); ctx.stroke();
    }
    const tx = 34 + sway, ty = -44;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 1.05;
      const ex = tx + Math.cos(a) * 58, ey = ty + Math.sin(a) * 34 + 20;
      ctx.strokeStyle = i % 2 ? e.c : e.c2; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * 36, ty + Math.sin(a) * 30 - 12, ex, ey); ctx.stroke();
    }
    if (e.pat) { // a cluster of dates under the crown
      [[-8, 8], [2, 13], [11, 7]].forEach(([dx, dy]) => circ(ctx, tx + dx, ty + dy, 6.5, '#e4572e'));
    }
    circ(ctx, tx - 6, ty + 5, 7, '#7f5539'); circ(ctx, tx + 7, ty + 6, 6, '#9c6644');
    ctx.restore();
  },
  cactus(ctx, e) {
    const s = e.s;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 46, 36);
    rrect(ctx, -13, -52, 26, 98, 13, e.c);
    rrect(ctx, -34, -30, 17, 44, 8.5, e.c); rrect(ctx, -34, -16, 24, 15, 7, e.c);
    rrect(ctx, 17, -40, 17, 50, 8.5, e.c); rrect(ctx, 10, -24, 24, 15, 7, e.c);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4;
    [-6, 5].forEach((dx) => { ctx.beginPath(); ctx.moveTo(dx, -44); ctx.lineTo(dx, 38); ctx.stroke(); });
    if (e.pat) { // desert bloom on top
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ell(ctx, Math.cos(a) * 8, -58 + Math.sin(a) * 5, 7, 4.6, e.c2, a);
      }
      circ(ctx, 0, -58, 4.6, '#ffd166');
    }
    ctx.restore();
  },
  camel(ctx, e, t) {
    const s = e.s, bob = Math.sin(t * 1.8 + e.seed) * 1.6;
    ctx.save(); ctx.translate(e.x, e.y + bob); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 46, 52);
    ctx.strokeStyle = '#b08968'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    [[-30, 18, -34, 44], [-16, 20, -12, 44], [24, 20, 28, 44], [36, 18, 40, 44]]
      .forEach(([x1, y1, x2, y2]) => line(ctx, x1, y1, x2, y2, '#b08968', 8));
    ell(ctx, 0, 2, 46, 24, e.c);
    circ(ctx, -14, -20, 17, e.c); circ(ctx, 16, -20, 17, e.c);
    // Saddle blanket between the humps — the difference candidate.
    rrect(ctx, -17, -30, 34, 24, 6, e.c2);
    ctx.fillStyle = 'rgba(253,246,227,0.85)';
    for (let i = 0; i < 4; i++) circ(ctx, -11 + i * 7.4, -18, 2.4, 'rgba(253,246,227,0.85)');
    ctx.strokeStyle = e.c; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(38, -8); ctx.quadraticCurveTo(56, -30, 58, -50); ctx.stroke();
    ell(ctx, 64, -54, 15, 9, e.c, -0.25);
    circ(ctx, 60, -57, 2.8, '#1d2438');
    poly(ctx, [[52, -62], [58, -72], [62, -61]], e.c);
    line(ctx, -46, -6, -54, 20, '#9c6644', 5);
    circ(ctx, -54, 24, 5, '#7f5539');
    ctx.restore();
  },
  aurora(ctx, e, t) {
    // A ribbon of northern light; pat swaps its dominant hue.
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const cols = e.pat ? ['rgba(244,166,192,', 'rgba(127,231,220,'] : ['rgba(127,231,220,', 'rgba(168,218,220,'];
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = -260; x <= 260; x += 20) {
        const y = Math.sin((x / 260) * Math.PI * 1.4 + t * 0.35 + band * 0.7 + e.seed) * 26 + band * 22;
        if (x === -260) ctx.moveTo(e.x + x * e.s, e.y + y * e.s);
        else ctx.lineTo(e.x + x * e.s, e.y + y * e.s);
      }
      for (let x = 260; x >= -260; x -= 20) {
        const y = Math.sin((x / 260) * Math.PI * 1.4 + t * 0.35 + band * 0.7 + e.seed) * 26 + band * 22 + 44;
        ctx.lineTo(e.x + x * e.s, e.y + y * e.s);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, e.y - 30 * e.s, 0, e.y + 90 * e.s);
      g.addColorStop(0, cols[band % 2] + '0.34)');
      g.addColorStop(1, cols[band % 2] + '0)');
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.restore();
  },
  igloo(ctx, e) {
    const s = e.s;
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip * s, s);
    softShadow(ctx, 0, 40, 58);
    ctx.beginPath(); ctx.arc(0, 40, 56, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,200,0.65)'; ctx.lineWidth = 3;
    [-38, -14, 12].forEach((dy) => {
      ctx.beginPath(); ctx.arc(0, 40, 56 + dy * 0.4, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    });
    [-30, 0, 30].forEach((dx) => line(ctx, dx, 40 - Math.sqrt(Math.max(0, 56 * 56 - dx * dx)) + 8, dx, 40, 'rgba(120,160,200,0.5)', 3));
    // Entrance tunnel; its lamp glow is the difference candidate.
    rrect(ctx, 26, 8, 40, 34, 14, '#dcecf7');
    ctx.beginPath(); ctx.arc(46, 42, 15, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.pat ? '#ffd166' : '#355070'; ctx.fill();
    if (e.pat) glow(ctx, 46, 30, 34, '#ffd166', 0.55);
    ctx.restore();
  },
};

// Paint one panel's scene (caller has translated + clipped to the panel).
export function paintScene(ctx, built, elements, t) {
  paintBackdrop(ctx, built, t);
  for (const e of elements) {
    const painter = PAINTERS[e.k];
    if (painter) painter(ctx, e, t);
  }
}
export function painterKinds() { return Object.keys(PAINTERS); }
