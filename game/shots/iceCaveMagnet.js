// The ice cave: a magnet under the playfield. While it is armed, a ball rolling into its reach is
// pulled toward its centre, frozen there for a moment, then thrown out toward one flipper or the
// other. The magnet then rests for a few seconds before it can grab again.
const PULL = 5200;     // units/s^2 at the centre, falling to nothing at the edge of its reach
const HOLD = 1.0;
const REST = 6;

export function buildMagnet(session) {
  const def = session.layout.magnet;
  if (!def) return null;
  const m = { x: def.x, y: def.y, r: def.r, held: null, holdLeft: 0, rest: 0, cooldown: new Map(), grabs: 0, pulse: 0 };
  session.magnet = m;
  return {
    kind: 'magnet',
    magnet: m,
    apply(ball, h) {
      if (m.held || m.rest > 0 || (m.cooldown.get(ball.id) ?? 0) > 0) return;
      const dx = m.x - ball.x;
      const dy = m.y - ball.y;
      const d = Math.hypot(dx, dy);
      if (d > m.r || d < 1e-6) return;
      const pull = PULL * (1 - d / m.r);
      ball.vx += (dx / d) * pull * h;
      ball.vy += (dy / d) * pull * h;
      if (d < 9 && Math.hypot(ball.vx, ball.vy) < 800) {
        m.held = ball;
        m.holdLeft = HOLD;
        m.grabs++;
        ball.state = 'held';
        ball.x = m.x; ball.y = m.y; ball.vx = 0; ball.vy = 0;
        session.emit('magnetGrab', { x: m.x, y: m.y, ball });
      }
    },
    update(dt) {
      m.pulse += dt;
      if (m.rest > 0) m.rest -= dt;
      for (const [id, t] of m.cooldown) m.cooldown.set(id, t - dt);
      if (!m.held) return;
      m.holdLeft -= dt;
      if (m.holdLeft > 0) return;
      const ball = m.held;
      m.held = null;
      m.rest = REST;
      ball.state = 'play';
      const side = session.rng() < 0.5 ? -1 : 1;
      ball.vx = side * (220 + session.rng() * 160);
      ball.vy = 380 + session.rng() * 120;
      m.cooldown.set(ball.id, 1);
      session.emit('magnetThrow', { x: m.x, y: m.y });
    },
  };
}
