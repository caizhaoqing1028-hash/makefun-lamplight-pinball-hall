// Scoops: a cup in the playfield. A ball that rolls in slowly enough drops and is held while the
// rules award whatever the scoop is lit for (start a mission, collect an extra ball, a super
// jackpot), then a solenoid kicks it back out along the scoop's eject direction.
const CAPTURE_SPEED = 1150;
const HOLD_SECONDS = 1.1;

export function buildScoops(session) {
  const scoops = (session.layout.scoops ?? []).map((d) => ({ ...d, held: null, holdLeft: 0, cooldown: new Map(), flash: 0, kicks: 0 }));
  return {
    scoops,
    sense(ball) {
      for (const s of scoops) {
        if (s.held || (s.cooldown.get(ball.id) ?? 0) > 0) continue;
        const dx = ball.x - s.x;
        const dy = ball.y - s.y;
        if (dx * dx + dy * dy > s.r * s.r) continue;
        if (Math.hypot(ball.vx, ball.vy) > CAPTURE_SPEED) continue;
        s.held = ball;
        s.holdLeft = HOLD_SECONDS;
        s.flash = 1;
        ball.state = 'held';
        ball.x = s.x; ball.y = s.y; ball.vx = 0; ball.vy = 0;
        const extra = session.emit('scoop', { id: s.id, x: s.x, y: s.y, ball }) ?? 0;
        s.holdLeft += typeof extra === 'number' ? extra : 0;
      }
    },
    update(dt) {
      for (const s of scoops) {
        s.flash = Math.max(0, s.flash - dt * 1.5);
        for (const [id, t] of s.cooldown) s.cooldown.set(id, t - dt);
        if (!s.held) continue;
        s.holdLeft -= dt;
        if (s.holdLeft > 0 || session.holdScoops) continue;
        const ball = s.held;
        s.held = null;
        s.kicks++;
        ball.state = 'play';
        ball.vx = s.eject[0] * (0.95 + session.rng() * 0.1);
        ball.vy = s.eject[1];
        s.cooldown.set(ball.id, 0.6);
        session.emit('scoopKick', { id: s.id, x: s.x, y: s.y });
      }
    },
  };
}
