// Small drawing helpers shared by the table art, the backglass and the HUD.
export const FONT_DISPLAY = '"Copperplate Gothic Bold", "Copperplate", "Trebuchet MS", "Segoe UI", sans-serif';
export const FONT_BODY = '"Segoe UI", "Trebuchet MS", Arial, sans-serif';
export const FONT_DIGITS = '"Consolas", "Lucida Console", monospace';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(0.35, withAlpha(color, alpha * 0.45));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function withAlpha(hex, a) {
  if (hex.startsWith('rgba') || hex.startsWith('hsla')) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

// A metal rail along a polyline: dark edge, bright core and a thin specular line.
export function rail(ctx, pts, width, base = '#a9b4bb') {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = width + 4;
  ctx.stroke();
  path();
  ctx.strokeStyle = mix(base, '#000000', 0.45);
  ctx.lineWidth = width + 1.5;
  ctx.stroke();
  path();
  ctx.strokeStyle = base;
  ctx.lineWidth = width - 1;
  ctx.stroke();
  path();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(0.8, width * 0.22);
  ctx.stroke();
}

// Text fitted to a width, with an optional glow.
export function label(ctx, text, x, y, size, color, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? 'bold'} ${size}px ${opts.font ?? FONT_DISPLAY}`;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = opts.baseline ?? 'middle';
  if (opts.maxWidth) {
    const w = ctx.measureText(text).width;
    if (w > opts.maxWidth) ctx.font = `${opts.weight ?? 'bold'} ${size * opts.maxWidth / w}px ${opts.font ?? FONT_DISPLAY}`;
  }
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = opts.blur ?? 12;
  }
  if (opts.stroke) {
    ctx.lineWidth = opts.strokeWidth ?? 3;
    ctx.strokeStyle = opts.stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// A seeded stream of numbers for art that must look the same every run.
export function artRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
