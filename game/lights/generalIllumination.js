import { glow } from '../render/canvasKit.js';

// General illumination: the warm bulbs hidden under the rails and plastics of a real cabinet,
// throwing pools of light on the playfield, plus two flasher domes in the top corners that fire
// on the big moments (jackpots, multiball, wizard mode). A tilt puts the GI out.
export function giSpots(layout) {
  const spots = [];
  for (let y = 300; y <= 860; y += 112) {
    spots.push([34, y]);
    if (y > 500) spots.push([432, y]);
  }
  for (const s of layout.slings ?? []) {
    spots.push([(s.a[0] + s.b[0] + s.c[0]) / 3, (s.a[1] + s.b[1] + s.c[1]) / 3 + 10]);
  }
  for (let a = 200; a <= 340; a += 35) {
    const r = (a * Math.PI) / 180;
    spots.push([250 + Math.cos(r) * 205, 250 + Math.sin(r) * 205]);
  }
  return spots;
}

export function drawGeneralIllumination(ctx, spots, pal, tilted, t) {
  if (tilted) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  spots.forEach(([x, y], i) => {
    const flicker = 0.92 + 0.08 * Math.sin(t * 7 + i * 1.3);
    glow(ctx, x, y, 70, pal.gi ?? '#ffcf8a', 0.16 * flicker);
  });
  ctx.restore();
}

const FLASHERS = [[44, 52], [456, 52]];

export function drawFlashers(ctx, pal, power, t) {
  for (const [x, y] of FLASHERS) {
    const on = Math.max(0, power);
    const dome = ctx.createRadialGradient(x - 4, y - 5, 1, x, y, 16);
    dome.addColorStop(0, on > 0.2 ? '#ffffff' : '#ffd0d0');
    dome.addColorStop(0.5, pal.flasher ?? '#ff3a3a');
    dome.addColorStop(1, '#3a0808');
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (on > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, 60 + on * 160, pal.flasher ?? '#ff3a3a', 0.35 + on * 0.55);
      glow(ctx, x, y, 26, '#ffffff', on * 0.9);
      ctx.restore();
    }
  }
  void t;
}
