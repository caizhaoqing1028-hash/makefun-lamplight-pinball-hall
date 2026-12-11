import { label, roundRect, glow, FONT_DISPLAY } from './canvasKit.js';

// The backglass on the left of the screen: the table's illustration, its lamp effects, the hall's
// name and the table's title, and the plaque counting what the hall holds.
export function createBackglass(theme, image) {
  const W = 380;
  const H = 720;
  const art = document.createElement('canvas');
  art.width = W;
  art.height = H;
  const actx = art.getContext('2d');
  if (image) actx.drawImage(image, 0, 0, W, H);
  else theme.paintBackglass(actx, W, H);
  return {
    // PW: the panel's width on screen; a narrower panel shows the middle of the art.
    draw(ctx, t, info, PW = W) {
      const off = (W - PW) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, PW, H);
      ctx.clip();
      ctx.save();
      ctx.translate(-off, 0);
      ctx.drawImage(art, 0, 0);
      theme.paintBackglassLive?.(ctx, W, H, t, !!image);
      ctx.restore();
      // Title block.
      const shade = ctx.createLinearGradient(0, 0, 0, 120);
      shade.addColorStop(0, 'rgba(0,0,0,0.75)');
      shade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, PW, 130);
      label(ctx, 'LAMPLIGHT PINBALL HALL', PW / 2, 22, 15, '#f3e3bf', { glow: theme.palette.glow, blur: 8 });
      const [l1, l2] = splitTitle(theme.name);
      label(ctx, l1, PW / 2, 58, 40, theme.palette.title, { stroke: '#1a0d02', strokeWidth: 6, glow: theme.palette.glow, blur: 18, maxWidth: PW - 30 });
      if (l2) label(ctx, l2, PW / 2, 98, 40, theme.palette.title, { stroke: '#1a0d02', strokeWidth: 6, glow: theme.palette.glow, blur: 18, maxWidth: PW - 30 });
      // Plaque.
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      roundRect(ctx, 14, H - 78, PW - 28, 64, 10);
      ctx.fill();
      ctx.strokeStyle = theme.palette.glow;
      ctx.lineWidth = 2;
      ctx.stroke();
      label(ctx, info?.plaque ?? HALL_COUNT, PW / 2, H - 56, 21, '#fff2d0', { glow: theme.palette.glow, blur: 8, maxWidth: PW - 44 });
      label(ctx, '60 TROPHIES · 999 CHALLENGES', PW / 2, H - 31, 17, theme.palette.hud2 ?? '#9fe8ff', { maxWidth: PW - 44 });
      if (info?.challenge) label(ctx, info.challenge, PW / 2, H - 98, 15, '#ffffff', { glow: '#000', blur: 6 });
      // Frame.
      ctx.strokeStyle = theme.palette.glow;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, PW - 4, H - 4);
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(7, 7, PW - 14, H - 14);
      ctx.restore();
    },
  };
}

// What the hall holds, as the plaque and the menu show it.
export const HALL_COUNT = '5 TABLES · 65 MISSIONS';

function splitTitle(name) {
  const words = name.split(' ');
  if (words.length < 2) return [name, ''];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

export { glow, FONT_DISPLAY };
