import { RES } from './perspectiveTable.js';
import { rail, roundRect, label, withAlpha, mix } from './canvasKit.js';
import { wallPoints } from '../play/tableInPlay.js';

// The parts of the table that never move, painted once per table into a cached canvas: the
// themed playfield art, cabinet wood, steel rails, rubber posts, slingshot plastics, ramp
// entrances, scoop cups, the plunger lane and the apron.
export function paintPlayfieldBase(layout, theme, art = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(500 * RES);
  canvas.height = Math.round(1000 * RES);
  const ctx = canvas.getContext('2d');
  ctx.scale(RES, RES);
  const pal = theme.palette;
  // Parts drawn elsewhere: by the rendered hardware image, or as real 3D models.
  const solid = !!(art.hardware || art.skipParts);

  // Cabinet wood outside the playfield.
  const wood = ctx.createLinearGradient(0, 0, 500, 0);
  wood.addColorStop(0, pal.cabinetDark);
  wood.addColorStop(0.5, pal.cabinet);
  wood.addColorStop(1, pal.cabinetDark);
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, 500, 1000);

  // The playfield itself: a pre-rendered image when the table has one, else the theme painter.
  ctx.save();
  playfieldShape(ctx);
  ctx.clip();
  if (art.playfield) ctx.drawImage(art.playfield, 0, 0, 500, 1000);
  else theme.paintPlayfield(ctx, layout);
  ctx.restore();

  // Plunger lane floor.
  const p = layout.plunger;
  const lane = ctx.createLinearGradient(p.laneLeft, 0, p.laneRight, 0);
  lane.addColorStop(0, 'rgba(0,0,0,0.55)');
  lane.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  lane.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = lane;
  ctx.fillRect(p.laneLeft, 300, p.laneRight - p.laneLeft, 700);

  // Ramp entrances: a dark mouth under the lip of the plastic.
  for (const ramp of layout.ramps ?? []) {
    const { a, b } = ramp.mouth;
    const g = ctx.createLinearGradient(0, a[1] - 40, 0, a[1]);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(a[0] - 4, a[1] - 36, b[0] - a[0] + 8, 36);
  }

  // Scoop cups.
  for (const s of layout.scoops ?? []) {
    const g = ctx.createRadialGradient(s.x, s.y + 2, 1, s.x, s.y, s.r + 4);
    g.addColorStop(0, '#000');
    g.addColorStop(0.7, '#050505');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.rail; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 1, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  }

  // Drop target slots.
  for (const bank of layout.dropBanks ?? []) {
    for (const t of bank.targets) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(t.a[0] - 1, t.a[1] - 4, t.b[0] - t.a[0] + 2, 8);
    }
  }

  // The rendered hardware (rails, posts, plastics, bumpers and their shadows) when the table has
  // it; otherwise the same parts drawn here.
  if (art.hardware) {
    ctx.drawImage(art.hardware, 0, 0, 500, 1000);
    for (const s of layout.slings ?? []) theme.paintSlingDecal?.(ctx, s);
  }
  // Slingshot plastics: the triangle body, lit from inside.
  for (const s of solid ? [] : layout.slings ?? []) {
    ctx.beginPath();
    ctx.moveTo(s.a[0], s.a[1]); ctx.lineTo(s.b[0], s.b[1]); ctx.lineTo(s.c[0], s.c[1]); ctx.closePath();
    const g = ctx.createLinearGradient(s.b[0], s.a[1], s.c[0], s.c[1]);
    g.addColorStop(0, withAlpha(pal.plastic, 0.95));
    g.addColorStop(1, withAlpha(pal.plasticDark, 0.95));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    theme.paintSlingDecal?.(ctx, s);
  }

  // Steel rails and guides.
  for (const w of solid ? [] : layout.walls ?? []) {
    if (w.id === 'plungerFloor') continue;
    const pts = wallPoints(w);
    const isWood = w.mat === 'wood';
    rail(ctx, pts, (w.r ?? 4) * 2, isWood ? pal.railWood : (w.mat === 'plastic' ? pal.plasticEdge : pal.rail));
  }
  for (const g of solid ? [] : layout.oneWay ?? []) rail(ctx, [g.a, g.b], 4, pal.rail);

  // Rubber posts.
  for (const post of solid ? [] : layout.posts ?? []) {
    ctx.beginPath(); ctx.arc(post.x, post.y, post.r + 1.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.rubber; ctx.fill();
    ctx.beginPath(); ctx.arc(post.x, post.y, post.r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = mix(pal.rail, '#ffffff', 0.4); ctx.fill();
  }

  // Apron: the steel plate below the flippers with the table's name and its card.
  ctx.save();
  const apron = ctx.createLinearGradient(0, 935, 0, 1000);
  apron.addColorStop(0, mix(pal.apron, '#ffffff', 0.25));
  apron.addColorStop(1, mix(pal.apron, '#000000', 0.45));
  ctx.fillStyle = apron;
  ctx.beginPath();
  ctx.moveTo(18, 936); ctx.lineTo(178, 936); ctx.lineTo(196, 958); ctx.lineTo(270, 958); ctx.lineTo(288, 936);
  ctx.lineTo(448, 936); ctx.lineTo(448, 1000); ctx.lineTo(18, 1000); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  roundRect(ctx, 30, 950, 120, 40, 4);
  ctx.fillStyle = '#f3ead2'; ctx.fill();
  label(ctx, '3 BALLS PER GAME', 90, 961, 8, '#2a2216');
  label(ctx, '13 MISSIONS', 90, 972, 8, '#2a2216');
  label(ctx, 'LOCK 3 FOR MULTIBALL', 90, 983, 7, '#2a2216');
  roundRect(ctx, 316, 950, 120, 40, 4);
  ctx.fillStyle = '#f3ead2'; ctx.fill();
  label(ctx, 'SCOOP STARTS MISSIONS', 376, 961, 7, '#2a2216');
  label(ctx, 'ORBITS RAISE 2X-5X', 376, 972, 7.5, '#2a2216');
  label(ctx, 'RAMPS SCORE JACKPOTS', 376, 983, 7, '#2a2216');
  label(ctx, layout.name, 233, 980, 13, pal.title, { stroke: 'rgba(0,0,0,0.7)', strokeWidth: 3, maxWidth: 150 });
  ctx.restore();

  return canvas;
}

// The playfield outline: the arched top and the straight sides.
export function playfieldShape(ctx) {
  ctx.beginPath();
  ctx.moveTo(18, 1000);
  ctx.lineTo(18, 250);
  ctx.arc(250, 250, 232, Math.PI, Math.PI * 2);
  ctx.lineTo(482, 1000);
  ctx.closePath();
}
