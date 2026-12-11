// The magna-save: a magnet under the right outlane that the player works with N (or the middle
// mouse button). Hold it as a ball drops toward the outlane and the magnet catches it; let go and
// it flings the ball back up the lane into play. Each catch spends a charge, and completing the top
// lanes earns one back (three at most), so saving a ball is a skill with a price.
const PULL = 15000;    // units/s^2 at the centre of its reach
const REACH = 28;
const MAX_HOLD = 2.5;  // a held ball is let go by itself after this long

export function buildMagnaSave(session) {
  const out = (session.layout.outlanes ?? []).find((o) => o.id === 'R');
  if (!out) return null;
  const m = { x: out.x, y: out.y - 46, on: false, held: null, holdFor: 0, flash: 0 };
  session.state.magna = { charges: 1, max: 3, catches: 0 };
  session.magnaSave = m;
  session.on('lanesComplete', () => {
    const mg = session.state.magna;
    if (mg.charges < mg.max) {
      mg.charges++;
      session.banner('MAGNA SAVE', `${mg.charges} CHARGE${mg.charges > 1 ? 'S' : ''} · HOLD N`, 'blue');
    }
  });
  return {
    kind: 'magnaSave',
    magna: m,
    apply(ball, h) {
      if (!m.on || m.held || session.state.magna.charges <= 0) return;
      const dx = m.x - ball.x;
      const dy = m.y - ball.y;
      const d = Math.hypot(dx, dy);
      if (d > REACH || d < 1e-6) return;
      const pull = PULL * (1 - d / REACH);
      ball.vx += (dx / d) * pull * h;
      ball.vy += (dy / d) * pull * h;
      if (d < 9 && Math.hypot(ball.vx, ball.vy) < 1000) {
        m.held = ball;
        m.holdFor = 0;
        m.flash = 1;
        session.state.magna.charges--;
        session.state.magna.catches++;
        Object.assign(ball, { state: 'held', x: m.x, y: m.y, vx: 0, vy: 0 });
        session.emit('magnaCatch', { x: m.x, y: m.y, ball });
      }
    },
    update(dt) {
      m.flash = Math.max(0, m.flash - dt * 2);
      if (!m.held) return;
      m.holdFor += dt;
      if (m.on && m.holdFor < MAX_HOLD) return;
      const ball = m.held;
      m.held = null;
      Object.assign(ball, { state: 'play', vx: -80, vy: -1250 });
      session.emit('magnaFling', { x: m.x, y: m.y, ball });
    },
    setButton(down) {
      m.on = down;
    },
  };
}
