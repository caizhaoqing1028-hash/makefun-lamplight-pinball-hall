import { segmentCrossed } from '../physics/bounceAndFriction.js';

// Orbit and loop switches: one-direction gates. A ball crossing a gate in its direction
// (up the orbit, say) counts as making that shot; crossing it the other way counts nothing.
export function buildOrbits(session) {
  const gates = (session.layout.gates ?? []).map((g) => ({ ...g, flash: 0, made: 0 }));
  return {
    gates,
    sense(ball, px, py) {
      for (const g of gates) {
        if (!segmentCrossed(px, py, ball.x, ball.y, g.a, g.b)) continue;
        const along = (ball.x - px) * g.dir[0] + (ball.y - py) * g.dir[1];
        if (along <= 0) continue;
        g.flash = 1;
        g.made++;
        session.emit('orbit', { id: g.id, x: (g.a[0] + g.b[0]) / 2, y: g.a[1], ball });
      }
    },
    update(dt) {
      for (const g of gates) g.flash = Math.max(0, g.flash - dt * 2);
    },
  };
}
