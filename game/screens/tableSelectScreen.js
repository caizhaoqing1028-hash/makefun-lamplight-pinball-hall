import { createPerspective } from '../render/perspectiveTable.js';
import { label, roundRect, withAlpha, FONT_BODY } from '../render/canvasKit.js';
import { formatScore } from '../rules/scoring.js';
import { panel, insert } from '../render/panelKit.js';
import { TROPHIES, trophiesFor } from '../rules/trophyCase.js';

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
    label(ctx, '5 TABLES · 65 MISSIONS · 60 TROPHIES · 999 CHALLENGES', 640, 645, 16, '#ffffff', { font: FONT_BODY });
  }
  label(ctx, `◀ ▶ ${classic ? 'TABLE' : 'CHALLENGE'}    ▲ ▼ MODE    ENTER PLAY`, 640, 690,
    13, Math.sin(t * 4) > 0 ? '#ffd27a' : '#9c8150', { font: FONT_BODY });

  // Backglass of the chosen table.
  chosen.view.backglass.draw(ctx, t, { challenge: app.challengePreview?.name });

  // The chosen table's mission ladder, its trophy case and its high scores, as cards.
  const X = 900;
  const W = 380;
  const bgr = ctx.createLinearGradient(X, 0, X, 720);
  bgr.addColorStop(0, pal.bgPanel);
  bgr.addColorStop(1, pal.bg);
  ctx.fillStyle = bgr;
  ctx.fillRect(X, 0, W, 720);
  ctx.fillStyle = withAlpha(pal.glow, 0.6);
  ctx.fillRect(X, 0, 3, 720);
  const x0 = X + 12;
  const iw = W - 24;
  const missions = app.challengePreview ? app.challengePreview.missions : chosen.sheet.missions;
  const rowH = missions.length > 10 ? 25 : 30;
  const ladderH = 34 + missions.length * rowH + 30;
  panel(ctx, x0, 8, iw, ladderH, pal.hud);
  label(ctx, app.challengePreview ? 'CHALLENGE LADDER' : 'MISSION LADDER', x0 + 12, 22, 13, pal.hud, { align: 'left', font: FONT_BODY });
  label(ctx, `${missions.length} MISSIONS`, x0 + iw - 12, 22, 11, '#d8cfb8', { align: 'right', font: FONT_BODY });
  missions.forEach((m, i) => {
    const y = 46 + i * rowH;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(x0 + 8, y - rowH / 2 + 1, iw - 16, rowH - 2);
    label(ctx, String(i + 1).padStart(2, '0'), x0 + 22, y, 12, pal.hud2, { font: FONT_BODY });
    label(ctx, m.name, x0 + 40, y - 5, 12.5, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: 210 });
    label(ctx, m.desc, x0 + 40, y + 6, 8.5, '#bcb3a2', { align: 'left', font: FONT_BODY, maxWidth: 220 });
    label(ctx, `${(m.award / 1e6).toFixed(2)}M`, x0 + iw - 12, y, 12, '#ffe14d', { align: 'right', font: FONT_BODY });
  });
  const wiz = chosen.sheet.wizard;
  label(ctx, wiz.name, x0 + iw / 2, 8 + ladderH - 16, 13, '#e2b6ff', { glow: '#9b4dff', blur: 8, font: FONT_BODY, maxWidth: iw - 24 });

  // The trophy case: twelve badges, lit for the ones this browser has earned on the table.
  let y = 8 + ladderH + 8;
  const earned = trophiesFor(chosen.def.id);
  const won = TROPHIES.filter((tr) => earned[tr.id]).length;
  panel(ctx, x0, y, iw, 104, pal.hud2);
  label(ctx, 'TROPHY CASE', x0 + 12, y + 14, 13, pal.hud2, { align: 'left', font: FONT_BODY });
  label(ctx, `${won} / ${TROPHIES.length}`, x0 + iw - 12, y + 14, 12, won ? '#ffe9b0' : '#9a9a9a', { align: 'right', font: FONT_BODY });
  TROPHIES.forEach((tr, i) => {
    const bx = x0 + 32 + (i % 6) * ((iw - 64) / 5);
    const by = y + 44 + Math.floor(i / 6) * 36;
    insert(ctx, bx, by, 14, tr.badge, !!earned[tr.id], '#ffcc4a');
  });

  // High scores.
  y += 112;
  const top = highScores(chosen.def.id);
  panel(ctx, x0, y, iw, 712 - y, pal.hud);
  label(ctx, 'HIGH SCORES', x0 + 12, y + 14, 13, pal.hud, { align: 'left', font: FONT_BODY });
  top.slice(0, 5).forEach((h, i) => {
    const ry = y + 38 + i * Math.min(24, (712 - y - 46) / 5);
    label(ctx, `${i + 1}. ${h.name}`, x0 + 24, ry, 13.5, i === 0 ? '#ffe14d' : '#ffffff', { align: 'left', font: FONT_BODY });
    label(ctx, formatScore(h.score), x0 + iw - 16, ry, 13.5, i === 0 ? '#ffe14d' : '#ffffff', { align: 'right', font: FONT_BODY });
  });
}
