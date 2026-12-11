import { label, roundRect, withAlpha, FONT_BODY } from './canvasKit.js';
import { createDotMatrix } from './dotMatrixDisplay.js';
import { formatScore } from '../rules/scoring.js';

// The right-hand panel: the dot-matrix score display and a card for every rule in play, so the
// state of the table is readable at a glance: multiplier, the mission and its timer, the climb up
// the ladder, locks and jackpots, combo, ball save, kickback, tilt and the table's high score.
export function createHud(theme) {
  const dmd = createDotMatrix(theme.palette.dmd ?? '#ff9a2e');
  const pal = theme.palette;
  const X = 900;
  const W = 380;

  function card(ctx, y, h, title, accent) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    roundRect(ctx, X + 12, y, W - 24, h, 9);
    ctx.fill();
    ctx.strokeStyle = withAlpha(accent, 0.55);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    label(ctx, title, X + 26, y + 15, 13, accent, { align: 'left', font: FONT_BODY });
  }

  function bar(ctx, x, y, w, h, frac, color) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    if (frac > 0) {
      ctx.fillStyle = color;
      roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill();
    }
  }

  return {
    draw(ctx, session, t, extra = {}) {
      const st = session.state;
      const bg = ctx.createLinearGradient(X, 0, X + W, 0);
      bg.addColorStop(0, pal.bgPanel);
      bg.addColorStop(1, pal.bg);
      ctx.fillStyle = bg;
      ctx.fillRect(X, 0, W, 720);
      ctx.fillStyle = withAlpha(pal.glow, 0.6);
      ctx.fillRect(X, 0, 3, 720);

      // Dot-matrix display: the newest banner, else the score.
      // The score always leads; the newest banner, or the ball and ladder, runs beneath it.
      const b = session.banners[session.banners.length - 1];
      const lines = [
        { text: formatScore(st.score), size: 21, y: 13 },
        b && b.t < b.life
          ? { text: `${b.title}${b.sub ? '  ' + b.sub : ''}`, size: 9, y: 30 }
          : { text: `BALL ${st.ballNumber}/${st.ballsTotal}   ${st.mission.done}/${st.mission.total} MISSIONS`, size: 8, y: 30 },
      ];
      dmd.draw(ctx, X + 17, 16, 2.7, lines);

      // Ball, multiplier, bonus.
      let y = 128;
      card(ctx, y, 70, 'BALL', pal.hud);
      label(ctx, `${st.ballNumber}`, X + 54, y + 46, 30, '#ffffff', { font: FONT_BODY });
      label(ctx, `/ ${st.ballsTotal}`, X + 88, y + 50, 15, '#cfcfcf', { font: FONT_BODY });
      label(ctx, 'PLAYFIELD', X + 190, y + 15, 13, pal.hud, { font: FONT_BODY });
      label(ctx, `${st.multiplier}X`, X + 190, y + 44, 30, st.multiplier > 1 ? '#ffe14d' : '#8a8a8a', { glow: st.multiplier > 1 ? '#ffb000' : null, font: FONT_BODY });
      if (st.multiplier > 1) bar(ctx, X + 150, y + 60, 80, 5, st.mult.timer / 30, '#ffd23f');
      label(ctx, 'BONUS', X + 312, y + 15, 13, pal.hud, { font: FONT_BODY });
      label(ctx, `${st.bonusX}X`, X + 312, y + 44, 26, '#ffffff', { font: FONT_BODY });

      // Mission.
      y = 206;
      const m = session.rules.ladder.current();
      card(ctx, y, 122, `MISSION ${Math.min(st.mission.index + 1, st.mission.total)} OF ${st.mission.total}`, pal.hud2);
      if (st.mission.wizard > 0) {
        label(ctx, session.sheet.wizard.name, X + W / 2, y + 44, 19, '#ffffff', { glow: pal.hud2, font: FONT_BODY, maxWidth: W - 50 });
        label(ctx, `${Math.ceil(st.mission.wizard)}s LEFT`, X + W / 2, y + 70, 15, pal.hud2, { font: FONT_BODY });
      } else if (m) {
        label(ctx, m.name, X + 26, y + 40, 20, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: W - 60 });
        label(ctx, m.desc, X + 26, y + 63, 14, '#cfe9ef', { align: 'left', font: FONT_BODY, maxWidth: W - 60 });
        if (st.mission.active) {
          bar(ctx, X + 26, y + 77, 200, 9, st.mission.time / m.time, st.mission.time < 8 ? '#ff4a3a' : pal.hud2);
          label(ctx, `${Math.ceil(st.mission.time)}s`, X + 240, y + 82, 14, '#ffffff', { align: 'left', font: FONT_BODY });
          label(ctx, `${st.mission.progress}/${m.count}`, X + 340, y + 82, 16, '#ffe14d', { align: 'right', font: FONT_BODY });
        } else {
          label(ctx, 'SHOOT THE SCOOP TO START', X + 26, y + 82, 13, Math.sin(t * 6) > 0 ? '#ffe14d' : '#a08a40', { align: 'left', font: FONT_BODY });
        }
      }
      for (let i = 0; i < st.mission.total; i++) {
        const done = i < st.mission.index;
        const cur = i === st.mission.index;
        ctx.fillStyle = done ? pal.hud2 : cur ? (Math.sin(t * 8) > 0 ? '#ffffff' : withAlpha(pal.hud2, 0.4)) : 'rgba(255,255,255,0.12)';
        roundRect(ctx, X + 26 + i * 25.5, y + 96, 21, 16, 3);
        ctx.fill();
      }

      // Locks, multiball and jackpots.
      y = 334;
      card(ctx, y, 102, st.multiball ? 'MULTIBALL' : 'LOCK', '#7cb8ff');
      for (let i = 0; i < 3; i++) {
        const filled = st.multiball || st.lock.locked > i;
        const gx = X + 44 + i * 36;
        const g = ctx.createRadialGradient(gx - 4, y + 44, 1, gx, y + 48, 13);
        g.addColorStop(0, filled ? '#ffffff' : '#555');
        g.addColorStop(1, filled ? '#4f6e8a' : '#1c1c1c');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(gx, y + 48, 13, 0, Math.PI * 2); ctx.fill();
      }
      if (st.multiball) {
        label(ctx, `${session.ballsInPlay()} BALLS`, X + 44, y + 82, 14, '#ffffff', { align: 'left', font: FONT_BODY });
        label(ctx, 'JACKPOT', X + 262, y + 36, 14, '#ff8fe6', { font: FONT_BODY });
        label(ctx, formatScore(st.jackpot.value * st.multiplier), X + 262, y + 60, 21, '#ffffff', { glow: '#ff5ad8', font: FONT_BODY });
        label(ctx, st.jackpot.superLit ? 'SUPER JACKPOT LIT!' : `${st.jackpot.lit.size} RAMPS LIT`, X + 262, y + 84, 13,
          st.jackpot.superLit ? (Math.sin(t * 10) > 0 ? '#ffe14d' : '#ff5ad8') : '#ffb8f0', { font: FONT_BODY });
      } else {
        label(ctx, `${st.lock.locked} OF 3 LOCKED`, X + 44, y + 82, 14, '#ffffff', { align: 'left', font: FONT_BODY });
        label(ctx, st.lock.lit ? 'LOCK IS LIT' : 'CLEAR THE BANK', X + 262, y + 44, 16, st.lock.lit ? '#7cb8ff' : '#9a9a9a', { glow: st.lock.lit ? '#2f7cff' : null, font: FONT_BODY });
        label(ctx, `${st.multiballsPlayed} MULTIBALLS`, X + 262, y + 72, 13, '#bcd3ea', { font: FONT_BODY });
      }

      // Combo, ball save, kickback, tilt.
      y = 442;
      card(ctx, y, 92, 'FEEL', pal.hud);
      label(ctx, 'COMBO', X + 62, y + 38, 13, '#cfcfcf', { font: FONT_BODY });
      label(ctx, st.combo.count > 1 ? `x${st.combo.count}` : '-', X + 62, y + 64, 24, st.combo.count > 1 ? '#ffe14d' : '#777', { font: FONT_BODY });
      if (st.combo.timer > 0) bar(ctx, X + 32, y + 80, 60, 5, st.combo.timer / 3.6, '#ffe14d');
      label(ctx, 'BALL SAVE', X + 152, y + 38, 13, '#cfcfcf', { font: FONT_BODY });
      label(ctx, st.save.timer > 0 ? `${Math.ceil(st.save.timer)}s` : 'OFF', X + 152, y + 64, 22, st.save.timer > 0 ? '#7dff8a' : '#777', { font: FONT_BODY });
      label(ctx, 'KICKBACK', X + 240, y + 38, 13, '#cfcfcf', { font: FONT_BODY });
      label(ctx, st.kickbackLit ? 'LIT' : 'OFF', X + 240, y + 64, 22, st.kickbackLit ? '#7dff8a' : '#777', { font: FONT_BODY });
      label(ctx, 'TILT', X + 318, y + 38, 13, '#cfcfcf', { font: FONT_BODY });
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = st.tilted ? '#ff3b3b' : (i < st.tilt.warnings ? '#ffae3b' : 'rgba(255,255,255,0.18)');
        ctx.beginPath(); ctx.arc(X + 302 + i * 16, y + 62, 6, 0, Math.PI * 2); ctx.fill();
      }
      bar(ctx, X + 294, y + 76, 50, 5, st.tilt.meter / 2.5, st.tilt.meter > 1.8 ? '#ff3b3b' : '#ffae3b');

      // The table's own signature rule, or the challenge, or the high score.
      y = 540;
      const sig = session.rules.signature?.hud?.();
      if (sig && !extra.challenge) {
        card(ctx, y, 84, sig.title, pal.hud2);
        const letters = sig.letters.split('');
        const step = Math.min(34, (W - 60) / letters.length);
        letters.forEach((ch, i) => {
          const on = i < sig.lit || (sig.dots && sig.dots[i]);
          const bx = X + 26 + i * step;
          ctx.fillStyle = on ? pal.hud2 : 'rgba(255,255,255,0.1)';
          roundRect(ctx, bx, y + 24, step - 5, 26, 5);
          ctx.fill();
          label(ctx, ch, bx + (step - 5) / 2, y + 38, 15, on ? '#0a0a0a' : 'rgba(255,255,255,0.45)', { font: FONT_BODY });
        });
        label(ctx, sig.line, X + 26, y + 68, 13, '#e8e0c8', { align: 'left', font: FONT_BODY, maxWidth: W - 52 });
      } else {
      card(ctx, y, 84, extra.challenge ? 'SEEDED CHALLENGE' : 'HIGH SCORE', pal.hud);
      if (extra.challenge) {
        label(ctx, extra.challenge, X + 26, y + 42, 17, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: W - 60 });
        label(ctx, `TARGET ${formatScore(extra.target ?? 0)}`, X + 26, y + 66, 15, '#ffe14d', { align: 'left', font: FONT_BODY });
      } else {
        const best = extra.best?.[0];
        label(ctx, best ? `${best.name}  ${formatScore(best.score)}` : 'NO SCORE YET', X + 26, y + 44, 19, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: W - 60 });
        label(ctx, `BUMPERS LV ${st.bumperLevel}  ·  RAMP ${formatScore(st.rampValue)}`, X + 26, y + 68, 13, '#cfcfcf', { align: 'left', font: FONT_BODY });
      }
      }

      // Controls.
      y = 632;
      label(ctx, 'Z / ← / L-CLICK   LEFT FLIPPER', X + 22, y + 10, 12.5, '#bdb3a0', { align: 'left', font: FONT_BODY });
      label(ctx, 'M / → / R-CLICK   RIGHT FLIPPER', X + 22, y + 30, 12.5, '#bdb3a0', { align: 'left', font: FONT_BODY });
      label(ctx, 'HOLD SPACE   PLUNGER      Q / P / ↑   NUDGE', X + 22, y + 50, 12.5, '#bdb3a0', { align: 'left', font: FONT_BODY });
      label(ctx, 'ESC   TABLES      H   HIGH SCORES', X + 22, y + 70, 12.5, '#bdb3a0', { align: 'left', font: FONT_BODY });
    },
  };
}
