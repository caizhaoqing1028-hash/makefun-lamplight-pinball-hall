import { label, roundRect, withAlpha, FONT_BODY } from './canvasKit.js';

// The pieces the panels are built from: a card, a progress bar, a pill, a lamp, a round insert with
// its letter, a row of keycaps and a short score. The in-game panel and the menu share them.
export function panel(ctx, x, y, w, h, accent) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.07)');
  g.addColorStop(0.18, 'rgba(0,0,0,0.38)');
  g.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = withAlpha(accent, 0.45);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = withAlpha(accent, 0.7);
  ctx.fillRect(x + 10, y + 1, Math.min(46, w - 20), 2);
}

export function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

export function pill(ctx, right, y, text, color) {
  ctx.save();
  ctx.font = `bold 12px ${FONT_BODY}`;
  const w = ctx.measureText(text).width + 14;
  ctx.restore();
  ctx.fillStyle = withAlpha(color, 0.22);
  roundRect(ctx, right - w, y - 8, w, 16, 8);
  ctx.fill();
  label(ctx, text, right - w / 2, y, 12, color, { font: FONT_BODY });
}

// A lamp: lit (with a glow), flashing, half-lit (some progress), or dark.
export function lamp(ctx, x, y, r, state, color, blink) {
  const col = state === 'red' ? '#ff3b3b' : state === 'amber' ? '#ffae3b' : color;
  const lit = state === 'on' || state === 'red' || state === 'amber' || (state === 'blink' && blink);
  ctx.save();
  if (lit) { ctx.shadowColor = col; ctx.shadowBlur = 10; }
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, lit ? '#ffffff' : state === 'half' ? withAlpha(col, 0.7) : 'rgba(255,255,255,0.18)');
  g.addColorStop(1, lit ? col : state === 'half' ? withAlpha(col, 0.35) : 'rgba(255,255,255,0.05)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

// A round playfield insert with its letter: glowing glass when lit, dark glass when not.
export function insert(ctx, x, y, r, ch, on, color) {
  ctx.save();
  if (on) { ctx.shadowColor = color; ctx.shadowBlur = 14; }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, on ? '#ffffff' : 'rgba(255,255,255,0.16)');
  g.addColorStop(0.45, on ? color : 'rgba(255,255,255,0.06)');
  g.addColorStop(1, on ? withAlpha(color, 0.75) : 'rgba(0,0,0,0.4)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = on ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  label(ctx, ch, x, y + 1, r * 1.05, on ? '#141414' : 'rgba(255,255,255,0.45)', { font: FONT_BODY });
}

// A row of keycaps; returns the x just past the last one.
export function keys(ctx, x, y, caps) {
  for (const [k] of caps) {
    ctx.save();
    ctx.font = `bold 9.5px ${FONT_BODY}`;
    const w = Math.max(17, ctx.measureText(k).width + 9);
    ctx.restore();
    const g = ctx.createLinearGradient(0, y - 9, 0, y + 9);
    g.addColorStop(0, '#4a4a50');
    g.addColorStop(1, '#202024');
    ctx.fillStyle = g;
    roundRect(ctx, x, y - 9, w, 18, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    label(ctx, k, x + w / 2, y, 9.5, '#f2f2f2', { font: FONT_BODY });
    x += w + 3;
  }
  return x;
}

export function shortScore(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return `${n}`;
}
