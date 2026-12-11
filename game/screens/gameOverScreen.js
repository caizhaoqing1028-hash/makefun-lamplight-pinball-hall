import { label, roundRect, FONT_BODY } from '../render/canvasKit.js';
import { formatScore } from '../rules/scoring.js';

// Game over: the final score over the table, initials entry when the score makes the table's
// top five, then the high score list.
export function drawGameOver(ctx, over, theme, t) {
  const pal = theme.palette;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(340, 0, 600, 720);
  ctx.fillStyle = 'rgba(8,6,4,0.92)';
  roundRect(ctx, 430, 150, 420, 420, 16);
  ctx.fill();
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, 'GAME OVER', 640, 196, 44, pal.title, { glow: pal.glow, blur: 18 });
  label(ctx, formatScore(over.score), 640, 250, 36, '#ffffff', { font: FONT_BODY });
  if (over.challenge) {
    const won = over.score >= (over.challenge.target ?? Infinity);
    label(ctx, won ? `CHALLENGE ${over.challenge.name} BEATEN!` : `TARGET ${formatScore(over.challenge.target)}`, 640, 284, 15, won ? '#7dff8a' : '#ffb0a0', { font: FONT_BODY });
  }
  if (over.entering) {
    label(ctx, 'NEW HIGH SCORE – ENTER YOUR INITIALS', 640, 320, 15, '#ffe14d', { font: FONT_BODY });
    over.initials.forEach((ch, i) => {
      const x = 590 + i * 50;
      const cur = i === over.cursor;
      label(ctx, ch, x, 380, 46, cur && Math.sin(t * 8) > 0 ? '#ffe14d' : '#ffffff', { font: FONT_BODY });
      ctx.fillStyle = cur ? '#ffe14d' : '#666';
      ctx.fillRect(x - 16, 408, 32, 3);
    });
    label(ctx, '← → CHANGE LETTER   ENTER NEXT', 640, 450, 13, '#bdb3a0', { font: FONT_BODY });
  } else {
    label(ctx, 'HIGH SCORES', 640, 320, 17, pal.hud, { font: FONT_BODY });
    over.list.forEach((h, i) => {
      label(ctx, `${i + 1}. ${h.name}`, 520, 356 + i * 32, 18, i === 0 ? '#ffe14d' : '#ffffff', { align: 'left', font: FONT_BODY });
      label(ctx, formatScore(h.score), 760, 356 + i * 32, 18, i === 0 ? '#ffe14d' : '#ffffff', { align: 'right', font: FONT_BODY });
    });
    label(ctx, 'ENTER – BACK TO THE TABLES', 640, 540, 14, Math.sin(t * 4) > 0 ? '#ffd27a' : '#9c8150', { font: FONT_BODY });
  }
  ctx.restore();
}
