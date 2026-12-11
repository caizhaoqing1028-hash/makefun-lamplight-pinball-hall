// A spinning disc set into the playfield (a turntable). Its surface turns at `speed` rad/s and a
// ball rolling across it is dragged toward the surface's own velocity by friction: a slow ball
// is swept round and flung off sideways, a fast one only curves. Each pass across the disc counts
// as a whirl for the rules (once the ball has ridden it for a moment), and so does every further
// half second a ball stays on it.
const GRIP = 1.7;   // 1/s: how strongly the surface pulls the ball's velocity toward its own
const FIRST = 0.06; // s on the disc before a pass counts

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
      const was = disc.time.get(ball.id);
      const t = (was ?? -FIRST) + h;
      if (t >= 0 && (was === undefined || was < 0 || t >= 0.5)) {
        disc.whirls++;
        session.emit('whirl', { x: disc.x, y: disc.y, ball });
        disc.time.set(ball.id, t >= 0.5 ? 0 : t);
      } else disc.time.set(ball.id, t);
    },
    update(dt) {
      disc.angle += disc.speed * dt;
    },
  };
}
