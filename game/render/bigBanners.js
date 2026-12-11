import { label } from './canvasKit.js';

// The big moments get a banner across the playfield: jackpots, multiball, wizard mode, missions
// won and lost, tilt. Smaller news stays on the dot-matrix display.
const TONES = {
  jackpot: ['#ffffff', '#ff4fd8', '#ffe14d'],
  multiball: ['#ffffff', '#3fa8ff', '#9fe8ff'],
  wizard: ['#ffffff', '#b46bff', '#ffe14d'],
  gold: ['#fff3c4', '#ff9a1f', '#ffffff'],
  combo: ['#fff3c4', '#ffb000', '#ffffff'],
  mult: ['#fff3c4', '#ffb000', '#ffffff'],
  red: ['#ffffff', '#ff2b2b', '#ffd0d0'],
  mission: ['#ffffff', '#24c6e0', '#d8fbff'],
  blue: ['#ffffff', '#3f8cff', '#d8e8ff'],
  title: ['#fff3c4', '#ff9a1f', '#ffffff'],
};
const BIG = new Set(['jackpot', 'multiball', 'wizard', 'red', 'combo', 'mult', 'gold', 'mission', 'title', 'blue']);

export function drawBigBanner(ctx, session, cx, cy, zoom = 1) {
  const b = [...session.banners].reverse().find((x) => BIG.has(x.tone));
  if (!b) return;
  const [fill, glowColor, sub] = TONES[b.tone] ?? TONES.gold;
  const inT = Math.min(1, b.t / 0.18);
  const outT = Math.min(1, (b.life - b.t) / 0.3);
  const k = Math.min(inT, outT);
  const scale = zoom * (0.6 + 0.4 * inT + (b.tone === 'jackpot' ? Math.sin(b.t * 18) * 0.03 : 0));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const bandH = b.sub ? 104 : 80;
  const band = ctx.createLinearGradient(-280, 0, 280, 0);
  band.addColorStop(0, 'rgba(0,0,0,0)');
  band.addColorStop(0.2, 'rgba(0,0,0,0.62)');
  band.addColorStop(0.8, 'rgba(0,0,0,0.62)');
  band.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = band;
  ctx.fillRect(-300, -bandH / 2, 600, bandH);
  ctx.fillStyle = glowColor;
  ctx.fillRect(-230, -bandH / 2, 460, 2);
  ctx.fillRect(-230, bandH / 2 - 2, 460, 2);
  const size = b.title.length > 16 ? 34 : b.title.length > 11 ? 44 : 58;
  label(ctx, b.title, 0, b.sub ? -14 : 0, size, fill, { glow: glowColor, blur: 26, stroke: 'rgba(20,0,20,0.7)', strokeWidth: 5, maxWidth: 480 });
  if (b.sub) label(ctx, b.sub, 0, 30, 22, sub, { glow: glowColor, blur: 10, maxWidth: 470 });
  ctx.restore();
}
