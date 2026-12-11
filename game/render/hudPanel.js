import { label, roundRect, withAlpha, FONT_BODY } from './canvasKit.js';
import { createDotMatrix } from './dotMatrixDisplay.js';
import { formatScore } from '../rules/scoring.js';

// The right-hand panel, laid out natively for the width it is given (X, W): the dot-matrix score
// display, the ball and both multipliers, the running mission and its climb up the ladder, a
// checklist of every goal on the table with a lamp for each, the table's own signature rule lit
// like its playfield inserts, the feel of the ball (combo, ball save, kickback, tilt) and the
// controls as keycaps. Everything the rules are doing is readable at a glance.
export function createHud(theme) {
  const pal = theme.palette;
  const dmd = createDotMatrix(pal.dmd ?? '#ff9a2e');

  return {
    draw(ctx, session, t, extra = {}, X = 900, W = 380) {
      const st = session.state;
      const P = 10;
      const x0 = X + P;
      const iw = W - P * 2;
      const blink = Math.sin(t * 7) > 0;

      // Panel: a dark gradient in the table's colours with fine diagonal pinstripes.
      const bg = ctx.createLinearGradient(X, 0, X, 720);
      bg.addColorStop(0, pal.bgPanel);
      bg.addColorStop(1, pal.bg);
      ctx.fillStyle = bg;
      ctx.fillRect(X, 0, W, 720);
      ctx.save();
      ctx.beginPath(); ctx.rect(X, 0, W, 720); ctx.clip();
      ctx.strokeStyle = withAlpha(pal.glow, 0.045);
      ctx.lineWidth = 1;
      for (let k = -720; k < W; k += 12) { ctx.beginPath(); ctx.moveTo(X + k, 720); ctx.lineTo(X + k + 720, 0); ctx.stroke(); }
      ctx.restore();
      const edge = ctx.createLinearGradient(0, 0, 0, 720);
      edge.addColorStop(0, withAlpha(pal.glow, 0.9));
      edge.addColorStop(0.5, withAlpha(pal.glow, 0.35));
      edge.addColorStop(1, withAlpha(pal.glow, 0.9));
      ctx.fillStyle = edge;
      ctx.fillRect(X, 0, 3, 720);

      // The dot-matrix display in a dark metal bezel with four screws.
      const dot = (iw - 16) / 128;
      const dh = 36 * dot;
      const bez = ctx.createLinearGradient(0, 6, 0, 22 + dh);
      bez.addColorStop(0, '#3a3a40');
      bez.addColorStop(0.5, '#16161a');
      bez.addColorStop(1, '#2c2c32');
      ctx.fillStyle = bez;
      roundRect(ctx, x0, 6, iw, dh + 18, 8);
      ctx.fill();
      ctx.fillStyle = '#5a5a62';
      for (const [sx, sy] of [[x0 + 5, 11], [x0 + iw - 5, 11], [x0 + 5, dh + 19], [x0 + iw - 5, dh + 19]]) {
        ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
      }
      const b = session.banners[session.banners.length - 1];
      dmd.draw(ctx, x0 + 8, 15, dot, [
        { text: formatScore(st.score), size: 21, y: 13 },
        b && b.t < b.life
          ? { text: `${b.title}${b.sub ? '  ' + b.sub : ''}`, size: 9, y: 30 }
          : { text: `BALL ${st.ballNumber}/${st.ballsTotal}   ${st.mission.done}/${st.mission.total} MISSIONS`, size: 8, y: 30 },
      ]);

      // Ball, playfield multiplier, bonus multiplier.
      let y = dh + 30;
      const tw = (iw - 12) / 3;
      const tiles = [
        ['BALL', `${st.ballNumber}`, `/${st.ballsTotal}`, '#ffffff', null],
        ['PLAYFIELD', `${st.multiplier}X`, '', st.multiplier > 1 ? '#ffe14d' : '#8a8a8a', st.multiplier > 1 ? st.mult.timer / 30 : null],
        ['BONUS', `${st.bonusX}X`, '', st.bonusX > 1 ? '#ffffff' : '#9a9a9a', null],
      ];
      tiles.forEach(([name, value, small, color, frac], i) => {
        const tx = x0 + i * (tw + 6);
        panel(ctx, tx, y, tw, 50, pal.hud);
        label(ctx, name, tx + tw / 2, y + 11, 10, pal.hud, { font: FONT_BODY });
        label(ctx, value, tx + tw / 2 - (small ? 8 : 0), y + 32, 24, color, { font: FONT_BODY, glow: color === '#ffe14d' ? '#ffb000' : null });
        if (small) label(ctx, small, tx + tw / 2 + 14, y + 36, 13, '#bdbdbd', { font: FONT_BODY, align: 'left' });
        if (frac !== null) bar(ctx, tx + 10, y + 44, tw - 20, 3, frac, '#ffd23f');
      });

      // The running mission, its timer and progress, and the ladder of thirteen.
      y += 56;
      const m = session.rules.ladder.current();
      panel(ctx, x0, y, iw, 100, pal.hud2);
      label(ctx, `MISSION ${Math.min(st.mission.index + 1, st.mission.total)} / ${st.mission.total}`, x0 + 12, y + 13, 12, pal.hud2, { align: 'left', font: FONT_BODY });
      if (st.mission.wizard > 0) {
        label(ctx, session.sheet.wizard.name, x0 + iw / 2, y + 42, 17, '#ffffff', { glow: pal.hud2, font: FONT_BODY, maxWidth: iw - 24 });
        label(ctx, `${Math.ceil(st.mission.wizard)}s LEFT · EVERY SHOT ${formatScore(session.sheet.wizard.shotValue)}`, x0 + iw / 2, y + 64, 12, pal.hud2, { font: FONT_BODY, maxWidth: iw - 24 });
      } else if (m) {
        if (st.mission.active) pill(ctx, x0 + iw - 12, y + 13, `${Math.ceil(st.mission.time)}s`, st.mission.time < 8 ? '#ff4a3a' : pal.hud2);
        label(ctx, m.name, x0 + 12, y + 34, 18, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: iw - 24 });
        label(ctx, m.desc, x0 + 12, y + 53, 12, '#cfe9ef', { align: 'left', font: FONT_BODY, maxWidth: iw - 24 });
        if (st.mission.active) {
          bar(ctx, x0 + 12, y + 66, iw - 80, 7, st.mission.progress / m.count, pal.hud2);
          label(ctx, `${st.mission.progress}/${m.count}`, x0 + iw - 12, y + 70, 15, '#ffe14d', { align: 'right', font: FONT_BODY });
        } else {
          label(ctx, 'SHOOT THE SCOOP TO START', x0 + 12, y + 70, 12, blink ? '#ffe14d' : '#a08a40', { align: 'left', font: FONT_BODY });
        }
      }
      const sw = (iw - 24 - (st.mission.total - 1) * 3) / st.mission.total;
      for (let i = 0; i < st.mission.total; i++) {
        const done = i < st.mission.index;
        const cur = i === st.mission.index;
        ctx.fillStyle = done ? pal.hud2 : cur ? (blink ? '#ffffff' : withAlpha(pal.hud2, 0.4)) : 'rgba(255,255,255,0.1)';
        roundRect(ctx, x0 + 12 + i * (sw + 3), y + 82, sw, 10, 2);
        ctx.fill();
      }

      // Every goal on the table, with a lamp: lit, flashing when it is ready, dark when it is not.
      y += 106;
      panel(ctx, x0, y, iw, 214, pal.hud);
      label(ctx, 'TABLE GOALS', x0 + 12, y + 13, 12, pal.hud, { align: 'left', font: FONT_BODY });
      const best = extra.best?.[0];
      if (best) label(ctx, `HIGH ${best.name} ${shortScore(best.score)}`, x0 + iw - 12, y + 13, 11, '#ffe9b0', { align: 'right', font: FONT_BODY });
      const balls = session.ballsInPlay();
      const goals = [
        ['SKILL SHOT', st.skill.superWindow > 0 ? `SUPER · SHOOT THE RAMP ${Math.ceil(st.skill.superWindow)}s` : st.skill.armed ? 'LIT · HOLD LEFT FOR SUPER' : st.skill.streak || st.skill.supers ? `STREAK ${st.skill.streak}${st.skill.supers ? ` · ${st.skill.supers} SUPER` : ''}` : 'ON EVERY LAUNCH',
          st.skill.armed || st.skill.superWindow > 0 ? 'blink' : st.skill.streak || st.skill.supers ? 'on' : 'off'],
        ['MULTIBALL', st.multiball ? (st.addBall?.lit ? `${balls} BALLS · ADD-A-BALL LIT` : `${balls} BALLS · JACKPOT ${shortScore(st.jackpot.value * st.multiplier)}`) : st.lock.lit ? `LOCK LIT · ${st.lock.locked}/3 LOCKED` : `${st.lock.locked}/3 LOCKED`,
          st.multiball ? 'on' : st.lock.lit ? 'blink' : st.lock.locked ? 'half' : 'off'],
        ['SUPER JACKPOT', st.jackpot.superLit ? 'LIT AT THE SCOOP!' : `${st.jackpot.collected} JACKPOTS · ${st.jackpot.supers} SUPER`,
          st.jackpot.superLit ? 'blink' : st.jackpot.supers ? 'on' : st.jackpot.collected ? 'half' : 'off'],
        ['MYSTERY AWARD', st.mystery?.double > 0 ? `DOUBLE SCORING · ${Math.ceil(st.mystery.double)}s` : st.mystery?.lit ? 'LIT AT THE SCOOP' : `${40 - (st.mystery?.spins ?? 0)} SPINS TO LIGHT`,
          st.mystery?.lit || st.mystery?.double > 0 ? 'blink' : st.mystery?.awards ? 'on' : 'off'],
        ['MAGNA SAVE', session.magnaSave?.held ? 'BALL CAUGHT · LET GO' : `${st.magna?.charges ?? 0}/${st.magna?.max ?? 3} CHARGES · HOLD N`,
          session.magnaSave?.held ? 'blink' : (st.magna?.charges ?? 0) > 0 ? 'on' : 'off'],
        ['COMBO RECORD', st.combo.best >= 2 ? `BEST x${st.combo.best}${comboName(session, st.combo.best) ? ' · ' + comboName(session, st.combo.best) : ''}` : 'CHAIN RAMPS AND ORBITS',
          st.combo.best >= 2 ? 'on' : 'off'],
        ['EXTRA BALL', st.eb.lit ? 'LIT AT THE SCOOP' : st.extraBalls ? `${st.extraBalls} EARNED` : 'EVERY 4TH MISSION',
          st.eb.lit ? 'blink' : st.extraBalls ? 'on' : 'off'],
        ['WIZARD MODE', st.mission.wizard > 0 ? `RUNNING · ${Math.ceil(st.mission.wizard)}s` : `${st.mission.total - st.mission.index} MISSIONS TO GO`,
          st.mission.wizard > 0 ? 'blink' : 'off'],
      ];
      goals.forEach(([name, status, state], i) => {
        const gy = y + 34 + i * 22.4;
        lamp(ctx, x0 + 18, gy, 6, state, pal.hud2, blink);
        label(ctx, name, x0 + 32, gy, 12.5, state === 'off' ? '#b8b8b8' : '#ffffff', { align: 'left', font: FONT_BODY });
        label(ctx, status, x0 + iw - 12, gy, 11, state === 'off' ? '#8c8c8c' : state === 'blink' ? (blink ? '#ffe14d' : '#ffffff') : pal.hud2,
          { align: 'right', font: FONT_BODY, maxWidth: iw * 0.56 });
      });

      // The table's signature rule, its letters lit like inserts; a seeded challenge shows its target.
      y += 220;
      const sig = session.rules.signature?.hud?.();
      if (sig && !extra.challenge) {
        panel(ctx, x0, y, iw, 78, pal.hud2);
        label(ctx, sig.title, x0 + 12, y + 13, 12, pal.hud2, { align: 'left', font: FONT_BODY });
        const letters = sig.letters.split('');
        const step = Math.min(38, (iw - 24) / letters.length);
        const r = Math.min(13, step / 2 - 2);
        const lx0 = x0 + iw / 2 - (step * letters.length) / 2 + step / 2;
        letters.forEach((ch, i) => {
          const on = i < sig.lit || (sig.dots && sig.dots[i]);
          insert(ctx, lx0 + i * step, y + 39, r, ch, on, pal.hud2);
        });
        label(ctx, sig.line, x0 + iw / 2, y + 66, 12, '#e8e0c8', { font: FONT_BODY, maxWidth: iw - 24 });
      } else {
        panel(ctx, x0, y, iw, 78, pal.hud);
        label(ctx, extra.challenge ? 'SEEDED CHALLENGE' : 'HIGH SCORE', x0 + 12, y + 13, 12, pal.hud, { align: 'left', font: FONT_BODY });
        if (extra.challenge) {
          label(ctx, extra.challenge, x0 + 12, y + 42, 16, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: iw - 24 });
          label(ctx, `TARGET ${formatScore(extra.target ?? 0)}`, x0 + 12, y + 66, 14, '#ffe14d', { align: 'left', font: FONT_BODY });
        } else {
          label(ctx, best ? `${best.name}  ${formatScore(best.score)}` : 'NO SCORE YET', x0 + 12, y + 44, 18, '#ffffff', { align: 'left', font: FONT_BODY, maxWidth: iw - 24 });
        }
      }

      // Feel: combo, ball save, kickback and the tilt warnings.
      y += 84;
      const fw = (iw - 18) / 4;
      const feel = [
        ['COMBO', st.combo.count > 1 ? `x${st.combo.count}` : '-', st.combo.count > 1 ? '#ffe14d' : '#777', st.combo.timer > 0 ? st.combo.timer / 3.6 : null],
        ['BALL SAVE', st.save.timer > 0 ? `${Math.ceil(st.save.timer)}s` : 'OFF', st.save.timer > 0 ? '#7dff8a' : '#777', null],
        ['KICKBACK', st.kickbackLit ? 'LIT' : 'OFF', st.kickbackLit ? '#7dff8a' : '#777', null],
        ['TILT', '', '#ffffff', null],
      ];
      feel.forEach(([name, value, color, frac], i) => {
        const fx = x0 + i * (fw + 6);
        panel(ctx, fx, y, fw, 54, pal.hud);
        label(ctx, name, fx + fw / 2, y + 12, 9.5, pal.hud, { font: FONT_BODY, maxWidth: fw - 6 });
        if (name === 'TILT') {
          for (let k = 0; k < 3; k++) lamp(ctx, fx + fw / 2 - 14 + k * 14, y + 31, 5, st.tilted ? 'red' : k < st.tilt.warnings ? 'amber' : 'off', '#ffae3b', blink);
          bar(ctx, fx + 8, y + 45, fw - 16, 3, st.tilt.meter / 2.5, st.tilt.meter > 1.8 ? '#ff3b3b' : '#ffae3b');
        } else {
          label(ctx, value, fx + fw / 2, y + 32, 18, color, { font: FONT_BODY });
          if (frac !== null) bar(ctx, fx + 8, y + 45, fw - 16, 3, frac, color);
        }
      });

      // Controls, as keycaps: keyboard and mouse.
      y += 60;
      const rows = [
        [[['Z'], ['←'], ['L-CLICK']], 'LEFT', [['M'], ['→'], ['R-CLICK']], 'RIGHT'],
        [[['SPACE']], 'PLUNGER', [['Q'], ['P'], ['↑']], 'NUDGE'],
        [[['N']], 'MAGNA SAVE', [['ESC'], ['H']], 'MENU · SCORES'],
      ];
      rows.forEach(([keysA, textA, keysB, textB], i) => {
        const ry = y + 9 + i * 22;
        let kx = keys(ctx, x0 + 4, ry, keysA);
        label(ctx, textA, kx + 4, ry, 10.5, '#c9bfa8', { align: 'left', font: FONT_BODY });
        kx = keys(ctx, x0 + iw / 2 + 4, ry, keysB);
        label(ctx, textB, kx + 4, ry, 10.5, '#c9bfa8', { align: 'left', font: FONT_BODY });
      });
    },
  };
}

function panel(ctx, x, y, w, h, accent) {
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

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

function pill(ctx, right, y, text, color) {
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
function lamp(ctx, x, y, r, state, color, blink) {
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
function insert(ctx, x, y, r, ch, on, color) {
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
function keys(ctx, x, y, caps) {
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

function comboName(session, count) {
  const names = session.sheet.comboNames ?? [];
  return names[Math.min(names.length, count - 1) - 1] ?? '';
}

function shortScore(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`;
  return `${n}`;
}
