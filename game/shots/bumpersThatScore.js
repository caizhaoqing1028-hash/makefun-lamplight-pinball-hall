// Pop bumpers: a hit fires the bumper's ring, which throws the ball out along the contact
// normal at no less than KICK units/s, scores, flashes the cap and tells the rules.
const KICK = 1000;

export function buildBumpers(session) {
  const bumpers = [];
  for (const def of session.layout.bumpers ?? []) {
    const bumper = { id: def.id, x: def.x, y: def.y, r: def.r, flash: 0, hits: 0 };
    session.world.addCircle(def.x, def.y, def.r, {
      mat: 'bumper', tag: 'bumper',
      onHit(ball, nx, ny, speed) {
        if (speed < 25 && bumper.flash > 0.85) return;
        const out = ball.vx * nx + ball.vy * ny;
        if (out < KICK) {
          ball.vx += nx * (KICK - out);
          ball.vy += ny * (KICK - out);
        }
        bumper.flash = 1;
        bumper.hits++;
        session.emit('bumper', { id: bumper.id, x: bumper.x, y: bumper.y, ball });
      },
    });
    bumpers.push(bumper);
  }
  return {
    bumpers,
    update(dt) {
      for (const b of bumpers) b.flash = Math.max(0, b.flash - dt * 5);
    },
  };
}
