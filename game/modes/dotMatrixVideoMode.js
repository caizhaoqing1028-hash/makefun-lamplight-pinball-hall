// Video mode: a game inside the game, played on the dot-matrix display. Completing the top lanes
// lights VIDEO MODE at the scoop; shoot it and the table stops with the ball held in the scoop
// while a fifteen-second catching game runs on the display. The flipper buttons steer a catcher
// along the bottom of the 128 x 36 dot screen: catch the table's treasure (koi, crystals, jade,
// fish or stars) for 150,000 each and more for a streak, dodge its hazards, which break the
// streak. The total is scored when the clock runs out and the ball is kicked back into play.
const W = 128;
const H = 36;
const SECONDS = 15;
const CATCH_VALUE = 150000;

export function createVideoMode(session, scoring, cfg = {}) {
  const st = session.state;
  const theme = { name: cfg.name ?? 'VIDEO MODE', good: cfg.good ?? 'TREASURE', bad: cfg.bad ?? 'HAZARD',
    goodShape: cfg.goodShape ?? 'gem', badShape: cfg.badShape ?? 'rock' };
  st.video = {
    lit: false, active: false, t: 0, catcherX: W / 2, items: [], spawn: 0, catches: 0, hits: 0, streak: 0,
    score: 0, flash: 0, plays: 0, best: 0, input: { L: false, R: false }, theme,
  };

  function start() {
    const v = st.video;
    Object.assign(v, { lit: false, active: true, t: SECONDS, catcherX: W / 2, items: [], spawn: 0.4, catches: 0, hits: 0, streak: 0, score: 0, flash: 0 });
    v.input.L = v.input.R = false;
    v.plays++;
    session.banner(`VIDEO MODE: ${theme.name}`, `CATCH THE ${theme.good} · DODGE THE ${theme.bad}`, 'wizard');
    session.emit('videoStart', {});
  }

  function finish() {
    const v = st.video;
    v.active = false;
    const pts = scoring.add(v.score, 250, 420, theme.name);
    v.best = Math.max(v.best, pts);
    session.banner(`${theme.name} TOTAL`, `${v.catches} CAUGHT  +${pts.toLocaleString('en-US')}`, 'jackpot');
    session.emit('videoEnd', { score: pts, catches: v.catches });
  }

  return {
    onEvent(name) {
      if (name === 'lanesComplete' && !st.video.lit && !st.video.active) {
        st.video.lit = true;
        session.banner('VIDEO MODE IS LIT', 'SHOOT THE SCOOP', 'blue');
      }
    },
    scoopClaims() {
      if (!st.video.lit || st.multiball || st.tilted) return false;
      start();
      return true;
    },
    // The flipper buttons steer the catcher while the mode runs (the flippers themselves rest).
    steer(side, down) {
      st.video.input[side] = down;
    },
    // Runs instead of the table while the mode is on: the table is frozen until it ends.
    tick(dt) {
      const v = st.video;
      if (!v.active) return;
      v.t -= dt;
      v.flash = Math.max(0, v.flash - dt * 3);
      const dir = (v.input.R ? 1 : 0) - (v.input.L ? 1 : 0);
      v.catcherX = Math.max(7, Math.min(W - 7, v.catcherX + dir * 78 * dt));
      const pace = 1 + (SECONDS - v.t) / SECONDS;   // faster as the clock runs down
      v.spawn -= dt;
      if (v.spawn <= 0) {
        v.spawn = (0.55 + session.rng() * 0.35) / pace;
        const good = session.rng() < 0.62;
        v.items.push({ x: 6 + session.rng() * (W - 12), y: -3, vy: (16 + session.rng() * 10) * pace, good });
      }
      for (const it of v.items) {
        it.y += it.vy * dt;
        if (!it.done && it.y >= H - 6 && it.y <= H - 2 && Math.abs(it.x - v.catcherX) <= 8) {
          it.done = true;
          if (it.good) {
            v.catches++;
            v.streak++;
            v.score += CATCH_VALUE * (1 + Math.min(8, v.streak - 1) * 0.25);
            session.emit('videoCatch', {});
          } else {
            v.hits++;
            v.streak = 0;
            v.flash = 1;
            session.emit('videoHit', {});
          }
        }
      }
      v.items = v.items.filter((it) => !it.done && it.y < H + 4);
      if (v.t <= 0) finish();
      for (const b of session.banners) b.t += dt;
      session.banners = session.banners.filter((b) => b.t < b.life);
    },
  };
}

export const VIDEO_SCREEN = { W, H, SECONDS };
