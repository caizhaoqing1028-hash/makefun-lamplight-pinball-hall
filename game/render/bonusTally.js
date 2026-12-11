import { label, roundRect, FONT_BODY } from './canvasKit.js';
import { formatScore } from '../rules/scoring.js';

// The end-of-ball bonus count: each line of what the ball hit appears in turn with its count and
// value, then the bonus multiplier and the total that is added to the score.
export function drawBonusTally(ctx, session, pal, onTick) {
  const b = session.state.bonus;
  if (!b) return;
  const x = 640;
  const y = 214;
  ctx.save();
  ctx.fillStyle = 'rgba(6,4,2,0.88)';
  roundRect(ctx, x - 210, y - 40, 420, 330, 14);
  ctx.fill();
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, b.tilted ? 'TILT – NO BONUS' : 'END OF BALL BONUS', x, y - 12, 26, pal.title, { glow: pal.glow, blur: 14 });
  const shown = Math.min(b.lines.length, Math.floor(b.t / 0.32));
  b.lines.forEach((l, i) => {
    if (i >= shown) return;
    const ly = y + 30 + i * 34;
    label(ctx, l.label, x - 180, ly, 18, '#ffffff', { align: 'left', font: FONT_BODY });
    label(ctx, `${l.count} × ${formatScore(l.each)}`, x + 10, ly, 15, '#bfb6a2', { align: 'center', font: FONT_BODY });
    label(ctx, formatScore(l.value), x + 180, ly, 18, '#ffe14d', { align: 'right', font: FONT_BODY });
  });
  if (shown !== b.lastShown) {
    b.lastShown = shown;
    onTick?.();
  }
  if (b.t > b.lines.length * 0.32 + 0.2) {
    label(ctx, `BONUS × ${b.x}`, x, y + 248, 22, pal.hud2 ?? '#9fe8ff', { font: FONT_BODY });
    label(ctx, formatScore(b.total), x, y + 278, 30, '#ffffff', { glow: pal.glow, blur: 12, font: FONT_BODY });
  }
  ctx.restore();
}
