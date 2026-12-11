import { createPerspective } from '../render/perspectiveTable.js';
import { label, roundRect, withAlpha, FONT_BODY } from '../render/canvasKit.js';
import { formatScore } from '../rules/scoring.js';

// The hall's front: the three tables side by side, each with its own demo game running, the
// chosen table's backglass on the left and its mission ladder and high scores on the right.
// Up and down switch between a classic game and a seeded challenge.
const cardViews = [0, 1, 2].map((i) => createPerspective({ centerX: 470 + i * 170, bottomY: 452, topY: 96, nearScale: 0.305, k: 0.26 }));
const still = { x: 0, y: 0 };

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
  label(ctx, app.mode === 'challenge' ? 'SEEDED CHALLENGE' : 'CLASSIC GAME · 3 BALLS', 640, 66, 15, '#d8c7a4', { font: FONT_BODY });

  app.previews.forEach((p, i) => {
    const view = cardViews[i] ?? cardViews[0];
    const cx = view.centerX;
    const active = i === sel;
    ctx.save();
    ctx.fillStyle = active ? withAlpha(p.def.theme.palette.glow, 0.22) : 'rgba(0,0,0,0.35)';
    roundRect(ctx, cx - 82, 86, 164, 470, 12);
    ctx.fill();
    ctx.strokeStyle = active ? p.def.theme.palette.glow : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    ctx.restore();
    p.view.renderer.draw(ctx, p.session, p.fx, t, still, 0, view);
    const words = p.def.theme.name.split(' ');
    label(ctx, words[0], cx, 478, 15, active ? '#ffffff' : '#cfc2a8', { maxWidth: 150 });
    label(ctx, words.slice(1).join(' '), cx, 497, 15, active ? '#ffffff' : '#cfc2a8', { maxWidth: 150 });
    label(ctx, `${p.sheet.missions.length} MISSIONS`, cx, 520, 13, p.def.theme.palette.hud2, { font: FONT_BODY });
    const best = highScores(p.def.id)[0];
    label(ctx, best ? formatScore(best.score) : '', cx, 540, 12, '#bdb3a0', { font: FONT_BODY });
    if (active) label(ctx, '▲', cx, 566 + Math.sin(t * 6) * 3, 16, p.def.theme.palette.glow);
  });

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
    label(ctx, '3 TABLES · 39 MISSIONS · 999 SEEDED CHALLENGES', 640, 645, 16, '#ffffff', { font: FONT_BODY });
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
