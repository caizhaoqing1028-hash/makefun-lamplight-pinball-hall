import { createPerspective } from '../render/perspectiveTable.js';
import { label, roundRect, withAlpha, FONT_BODY } from '../render/canvasKit.js';
import { formatScore } from '../rules/scoring.js';

// The hall's front: the tables on a carousel, each with its own demo game running. The chosen
// table stands in the middle at full size and its neighbours step back on either side; the
// chosen table's backglass is on the left and its mission ladder and high scores on the right.
// Up and down switch between a classic game and a seeded challenge.
const SLOTS = [
  { dx: 0, nearScale: 0.33, topY: 92, bottomY: 452, font: 15 },
  { dx: 143, nearScale: 0.2, topY: 196, bottomY: 432, font: 11 },
  { dx: 222, nearScale: 0.118, topY: 262, bottomY: 420, font: 8 },
];
const still = { x: 0, y: 0 };

// A card in real 3D: the table's own scene drawn through its preview camera on the shared WebGL
// canvas and copied in. The chosen table is redrawn every frame; the others take turns, one a
// frame, and show their last picture in between.
const CARD_H = 600;
const cache = new Map();
let turn = 0;

function drawCard3D(ctx, app, p, i, cx, slot, active) {
  const t3 = p.view.table3d;
  if (!t3 || !app.canvas3d) return false;
  const dw = Math.round(500 * slot.nearScale);
  const dh = slot.bottomY - slot.topY;
  const w = Math.round((CARD_H * dw) / dh);
  const key = p.def.id;
  let card = cache.get(key);
  if (!card || card.width !== w) {
    card = Object.assign(document.createElement('canvas'), { width: w, height: CARD_H });
    card.fresh = false;
    cache.set(key, card);
  }
  if (active || !card.fresh || turn % app.previews.length === i || app.frozen) {
    t3.preview(p.session, p.fx, app.t, w, CARD_H);
    const c = card.getContext('2d');
    c.clearRect(0, 0, w, CARD_H);
    c.drawImage(app.canvas3d, 0, app.canvas3d.height - CARD_H, w, CARD_H, 0, 0, w, CARD_H);
    card.fresh = true;
  }
  ctx.drawImage(card, cx - dw / 2, slot.topY, dw, dh);
  return true;
}

function slotOf(i, sel, n) {
  let d = i - sel;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

export function drawTableSelect(ctx, app, tables, highScores) {
  const t = app.t;
  const sel = app.sel;
  const chosen = app.previews[sel];
  const pal = chosen.def.theme.palette;
  // Hall backdrop.
  const bg = ctx.createRadialGradient(640, 300, 40, 640, 360, 640);
  bg.addColorStop(0, '#2a1a0c');
  bg.addColorStop(1, '#070402');
  ctx.fillStyle = bg;
  ctx.fillRect(380, 0, 520, 720);
  label(ctx, 'CHOOSE YOUR TABLE', 640, 34, 30, '#ffe3a6', { glow: '#ff9a1f', blur: 16 });
  label(ctx, app.mode === 'challenge' ? 'SEEDED CHALLENGE' : `CLASSIC GAME · 3 BALLS · TABLE ${sel + 1} OF ${app.previews.length}`, 640, 66, 15, '#d8c7a4', { font: FONT_BODY });

  const n = app.previews.length;
  turn++;
  const order = app.previews.map((p, i) => ({ p, i, d: slotOf(i, sel, n) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  for (const { p, i, d } of order) {
    const slot = SLOTS[Math.min(2, Math.abs(d))];
    const cx = 640 + Math.sign(d) * slot.dx;
    const view = createPerspective({ centerX: cx, bottomY: slot.bottomY, topY: slot.topY, nearScale: slot.nearScale, k: 0.26 });
    const active = i === sel;
    const half = 250 * slot.nearScale + 8;
    const top = slot.topY - 8;
    const bottom = active ? 556 : slot.bottomY + 46;
    ctx.save();
    ctx.fillStyle = active ? withAlpha(p.def.theme.palette.glow, 0.22) : 'rgba(0,0,0,0.55)';
    roundRect(ctx, cx - half, top, half * 2, bottom - top, active ? 12 : 8);
    ctx.fill();
    ctx.strokeStyle = active ? p.def.theme.palette.glow : withAlpha(p.def.theme.palette.glow, 0.35);
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    ctx.restore();
    if (!drawCard3D(ctx, app, p, i, cx, slot, active)) p.view.renderer.draw(ctx, p.session, p.fx, t, still, 0, view);
    const words = p.def.theme.name.split(' ');
    const color = active ? '#ffffff' : '#cfc2a8';
    if (active) {
      label(ctx, words[0], cx, 478, 15, color, { maxWidth: 150 });
      label(ctx, words.slice(1).join(' '), cx, 497, 15, color, { maxWidth: 150 });
      label(ctx, `${p.sheet.missions.length} MISSIONS`, cx, 520, 13, p.def.theme.palette.hud2, { font: FONT_BODY });
      const best = highScores(p.def.id)[0];
      label(ctx, best ? formatScore(best.score) : '', cx, 540, 12, '#bdb3a0', { font: FONT_BODY });
      label(ctx, '▲', cx, 566 + Math.sin(t * 6) * 3, 16, p.def.theme.palette.glow);
    } else if (Math.abs(d) === 1) {
      label(ctx, words[0], cx, slot.bottomY + 16, slot.font, color, { maxWidth: half * 2 - 6 });
      label(ctx, words.slice(1).join(' '), cx, slot.bottomY + 16 + slot.font * 1.3, slot.font, color, { maxWidth: half * 2 - 6 });
    } else {
      label(ctx, words.slice(0, Math.ceil(words.length / 2)).join(' '), cx, slot.bottomY + 14, slot.font, color, { maxWidth: half * 2 - 4 });
      label(ctx, words.slice(Math.ceil(words.length / 2)).join(' '), cx, slot.bottomY + 25, slot.font, color, { maxWidth: half * 2 - 4 });
    }
  }

  // Mode and challenge picker.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 396, 586, 488, 120, 12);
  ctx.fill();
  const classic = app.mode === 'classic';
  label(ctx, 'CLASSIC', 520, 610, 17, classic ? '#ffe14d' : '#8a7f6a', { font: FONT_BODY });
  label(ctx, 'SEEDED CHALLENGE', 730, 610, 17, !classic ? '#ffe14d' : '#8a7f6a', { font: FONT_BODY });
  if (app.challengePreview) {
    label(ctx, app.challengePreview.name, 640, 640, 20, '#ffffff', { glow: pal.glow, blur: 8 });
    label(ctx, `7 DEALT MISSIONS · BEAT ${formatScore(app.challengePreview.target)}`, 640, 664, 13, '#d8c7a4', { font: FONT_BODY });
  } else {
    label(ctx, '5 TABLES · 65 MISSIONS · 999 SEEDED CHALLENGES', 640, 645, 16, '#ffffff', { font: FONT_BODY });
  }
  label(ctx, `◀ ▶ ${classic ? 'TABLE' : 'CHALLENGE'}    ▲ ▼ MODE    ENTER PLAY`, 640, 690,
    13, Math.sin(t * 4) > 0 ? '#ffd27a' : '#9c8150', { font: FONT_BODY });

  // Backglass of the chosen table.
  chosen.view.backglass.draw(ctx, t, { challenge: app.challengePreview?.name });

  // Mission ladder and high scores of the chosen table.
  const X = 900;
  const rbg = ctx.createLinearGradient(X, 0, 1280, 0);
  rbg.addColorStop(0, pal.bgPanel);
  rbg.addColorStop(1, pal.bg);
  ctx.fillStyle = rbg;
  ctx.fillRect(X, 0, 380, 720);
  ctx.fillStyle = withAlpha(pal.glow, 0.6);
  ctx.fillRect(X, 0, 3, 720);
  const missions = app.challengePreview ? app.challengePreview.missions : chosen.sheet.missions;
  label(ctx, app.challengePreview ? 'CHALLENGE LADDER' : 'MISSION LADDER', X + 190, 30, 20, pal.hud, { glow: pal.glow, blur: 8 });
  missions.forEach((m, i) => {
    const y = 62 + i * 31;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(X + 14, y - 13, 352, 27);
    label(ctx, String(i + 1).padStart(2, '0'), X + 30, y, 14, pal.hud2, { font: FONT_BODY });
    label(ctx, m.name, X + 52, y - 3, 14, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: 200 });
    label(ctx, m.desc, X + 52, y + 9, 9.5, '#bcb3a2', { align: 'left', font: FONT_BODY, maxWidth: 210 });
    label(ctx, `${(m.award / 1e6).toFixed(2)}M`, X + 356, y, 13, '#ffe14d', { align: 'right', font: FONT_BODY });
  });
  const wiz = chosen.sheet.wizard;
  const wy = 62 + missions.length * 31 + 6;
  label(ctx, wiz.name, X + 190, wy, 15, '#e2b6ff', { glow: '#9b4dff', blur: 8, maxWidth: 340 });
  const top = highScores(chosen.def.id);
  label(ctx, 'HIGH SCORES', X + 190, 520 + (missions.length < 13 ? -100 : 0) + 0, 17, pal.hud, { font: FONT_BODY });
  top.slice(0, 5).forEach((h, i) => {
    const y = 548 + i * 27 + (missions.length < 13 ? -100 : 0);
    label(ctx, `${i + 1}. ${h.name}`, X + 40, y, 15, i === 0 ? '#ffe14d' : '#ffffff', { align: 'left', font: FONT_BODY });
    label(ctx, formatScore(h.score), X + 346, y, 15, i === 0 ? '#ffe14d' : '#ffffff', { align: 'right', font: FONT_BODY });
  });
}
