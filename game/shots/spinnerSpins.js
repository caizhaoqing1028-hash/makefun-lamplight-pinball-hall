import { segmentCrossed } from '../physics/bounceAndFriction.js';

// The spinner: a flat blade on a wire across a lane. A ball passing through sets it turning at
// a rate set by the ball's speed; it slows with friction, and every half turn scores.
export function buildSpinners(session) {
  const spinners = [];
  for (const def of session.layout.spinners ?? []) {
    spinners.push({ id: def.id, name: def.name, a: def.a, b: def.b, angle: 0, rate: 0, halfTurns: 0, total: 0 });
  }
  return {
    spinners,
    sense(ball, px, py) {
      for (const s of spinners) {
        if (segmentCrossed(px, py, ball.x, ball.y, s.a, s.b)) {
          const speed = Math.hypot(ball.vx, ball.vy);
          s.rate = Math.min(36, speed / 75);   // radians per second
          ball.vx *= 0.94;
          ball.vy *= 0.94;
        }
      }
    },
    update(dt) {
      for (const s of spinners) {
        if (s.rate <= 0) continue;
        s.angle += s.rate * dt;
        s.rate = Math.max(0, s.rate - dt * (3 + s.rate * 0.35));
        const half = Math.floor(s.angle / Math.PI);
        while (s.halfTurns < half) {
          s.halfTurns++;
          s.total++;
          session.emit('spin', { id: s.id, x: (s.a[0] + s.b[0]) / 2, y: s.a[1] });
        }
      }
    },
  };
}
