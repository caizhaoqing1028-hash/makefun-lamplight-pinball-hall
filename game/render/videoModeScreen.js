import { label, roundRect, withAlpha, FONT_BODY } from './canvasKit.js';
import { createDotMatrix } from './dotMatrixDisplay.js';
import { formatScore } from '../rules/scoring.js';

// The video mode on screen. paintVideoMode draws the catching game into the 128 x 36 dot canvas
// (the HUD's display shows it too); the overlay frames a large copy of the display over the
// middle of the table, with the mode's name, the clock, the catch count and the running total.
export function paintVideoMode(s, v) {
  s.fillStyle = '#fff';
  s.strokeStyle = '#fff';
  // Faint currents drifting across the screen behind the game.
  s.globalAlpha = 0.46;
  const drift = (15 - v.t) * 9;
  for (let row = 0; row < 3; row++) {
    const y = 8 + row * 9;
    for (let x = 0; x < 128; x += 16) s.fillRect((x + drift * (row % 2 ? -1 : 1) + 256) % 128, y + ((x >> 4) & 1), 4, 1);
  }
  s.globalAlpha = 1;
  for (let x = 0; x < 128; x += 4) s.fillRect(x, 35, 2, 1);
  for (const it of v.items) drawShape(s, it.good ? v.theme.goodShape : v.theme.badShape, it.x, it.y, it.good);
  const cx = Math.round(v.catcherX);
  s.globalAlpha = v.flash > 0 && Math.sin(v.flash * 40) > 0 ? 0.35 : 1;
  s.fillRect(cx - 7, 30, 1, 4);
  s.fillRect(cx + 6, 30, 1, 4);
  s.fillRect(cx - 7, 33, 14, 1);
  s.globalAlpha = 0.6;
  for (let x = cx - 5; x < cx + 6; x += 2) s.fillRect(x, 31 + ((x >> 1) & 1), 1, 1);
  s.globalAlpha = 1;
}

function drawShape(s, shape, x, y, good) {
  const X = Math.round(x);
  const Y = Math.round(y);
  s.save();
  s.translate(X, Y);
  s.scale(1.35, 1.35);
  s.translate(-X, -Y);
  s.beginPath();
  switch (shape) {
    case 'fish':
      s.ellipse(X, Y, 3, 1.6, 0, 0, Math.PI * 2); s.fill();
      s.beginPath(); s.moveTo(X + 3, Y); s.lineTo(X + 5, Y - 2); s.lineTo(X + 5, Y + 2); s.closePath(); s.fill();
      break;
    case 'star':
      s.fillRect(X - 3, Y, 7, 1); s.fillRect(X, Y - 3, 1, 7); s.fillRect(X - 1, Y - 1, 3, 3);
      break;
    case 'crystal':
      s.moveTo(X, Y - 4); s.lineTo(X + 2, Y); s.lineTo(X, Y + 4); s.lineTo(X - 2, Y); s.closePath(); s.fill();
      break;
    case 'icicle':
      s.moveTo(X - 2, Y - 3); s.lineTo(X + 2, Y - 3); s.lineTo(X, Y + 4); s.closePath(); s.fill();
      break;
    case 'skull':
      s.arc(X, Y, 3, 0, Math.PI * 2); s.fill();
      s.clearRect(X - 2, Y - 1, 1, 1); s.clearRect(X + 1, Y - 1, 1, 1);
      break;
    case 'mine':
      s.arc(X, Y, 2.2, 0, Math.PI * 2); s.fill();
      s.fillRect(X - 4, Y, 9, 1); s.fillRect(X, Y - 4, 1, 9);
      break;
    case 'meteor':
      s.arc(X, Y, 2.2, 0, Math.PI * 2); s.fill();
      s.globalAlpha = 0.5; s.fillRect(X - 1, Y - 6, 2, 4); s.globalAlpha = 1;
      break;
    case 'rock':
      s.arc(X, Y, 2.6, 0, Math.PI * 2); s.fill();
      break;
    default: // gem
      s.moveTo(X, Y - 3); s.lineTo(X + 3, Y); s.lineTo(X, Y + 3); s.lineTo(X - 3, Y); s.closePath();
      if (good) s.fill(); else s.stroke();
  }
  s.restore();
}

export function createVideoOverlay(theme) {
  const pal = theme.palette;
  const dmd = createDotMatrix(pal.dmd ?? '#ff9a2e');
  return {
    draw(ctx, v, cx, cy) {
      const dot = 4;
      const w = 128 * dot;
      const h = 36 * dot;
      const x = cx - w / 2;
      const y = cy - h / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, x - 26, y - 62, w + 52, h + 112, 14);
      ctx.fill();
      const bez = ctx.createLinearGradient(0, y - 14, 0, y + h + 14);
      bez.addColorStop(0, '#46464e');
      bez.addColorStop(0.5, '#141418');
      bez.addColorStop(1, '#36363e');
      ctx.fillStyle = bez;
      roundRect(ctx, x - 14, y - 14, w + 28, h + 28, 10);
      ctx.fill();
      ctx.strokeStyle = withAlpha(pal.glow, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      label(ctx, `VIDEO MODE · ${v.theme.name}`, cx, y - 36, 26, '#ffffff', { glow: pal.glow, blur: 14, font: FONT_BODY });
      dmd.draw(ctx, x, y, dot, [], (s) => paintVideoMode(s, v));
      label(ctx, `${Math.max(0, Math.ceil(v.t))}s`, x + 6, y + h + 32, 20, v.t < 4 ? '#ff5a4a' : '#ffffff', { align: 'left', font: FONT_BODY });
      label(ctx, `${v.catches} ${v.theme.good}${v.streak > 1 ? `  ·  STREAK x${v.streak}` : ''}`, cx, y + h + 32, 18, pal.hud2 ?? '#9ff', { font: FONT_BODY });
      label(ctx, formatScore(Math.round(v.score)), x + w - 6, y + h + 32, 20, '#ffe14d', { align: 'right', font: FONT_BODY });
      label(ctx, '◀ ▶  FLIPPER BUTTONS MOVE THE NET', cx, y + h + 58, 12, '#cfc6b0', { font: FONT_BODY });
    },
  };
}
