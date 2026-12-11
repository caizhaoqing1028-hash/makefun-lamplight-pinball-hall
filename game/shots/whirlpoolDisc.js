// A spinning disc set into the playfield (a turntable). Its surface turns at `speed` rad/s and a
// ball rolling across it is dragged toward the surface's own velocity by friction: a slow ball
// is swept round and flung off sideways, a fast one only curves. Every half second a ball spends
// on the disc counts as a whirl for the rules.
const GRIP = 1.7;   // 1/s: how strongly the surface pulls the ball's velocity toward its own

export function buildWhirlpool(session) {
  const def = session.layout.whirlpool;
  if (!def) return null;
  const disc = { x: def.x, y: def.y, r: def.r, speed: def.spin ?? 3, angle: 0, time: new Map(), whirls: 0 };
  session.whirlpool = disc;
  return {
    kind: 'whirlpool',
    disc,
    // Called every substep for each free ball.
    apply(ball, h) {
      const dx = ball.x - disc.x;
      const dy = ball.y - disc.y;
      if (dx * dx + dy * dy > disc.r * disc.r) {
        disc.time.delete(ball.id);
        return;
      }
      const svx = -disc.speed * dy;
      const svy = disc.speed * dx;
      ball.vx += (svx - ball.vx) * GRIP * h;
      ball.vy += (svy - ball.vy) * GRIP * h;
      const t = (disc.time.get(ball.id) ?? 0) + h;
      if (t >= 0.5) {
        disc.whirls++;
        session.emit('whirl', { x: disc.x, y: disc.y, ball });
        disc.time.set(ball.id, 0);
      } else disc.time.set(ball.id, t);
    },
    update(dt) {
      disc.angle += disc.speed * dt;
    },
  };
}
