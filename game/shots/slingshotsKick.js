// Slingshots: the rubber face of each triangle above the flippers kicks a ball that strikes it
// hard enough, straight out along the face's normal; its back edges are plain plastic.
const KICK = 820;
const MIN_HIT = 150;

export function buildSlingshots(session) {
  const slings = [];
  for (const def of session.layout.slings ?? []) {
    const [ax, ay] = def.a;
    const [bx, by] = def.b;
    const [cx, cy] = def.c;
    // The face's outward normal points away from the back corner b.
    let nx = -(cy - ay);
    let ny = cx - ax;
    const len = Math.hypot(nx, ny);
    nx /= len; ny /= len;
    if ((bx - ax) * nx + (by - ay) * ny > 0) { nx = -nx; ny = -ny; }
    const sling = { id: def.id, a: def.a, b: def.b, c: def.c, nx, ny, flash: 0 };
    session.world.addSegment(ax, ay, cx, cy, {
      r: 5, mat: 'rubber', tag: 'sling',
      onHit(ball, hx, hy, speed) {
        if (speed < MIN_HIT) return;
        ball.vx += nx * KICK;
        ball.vy += ny * KICK;
        sling.flash = 1;
        session.emit('sling', { id: sling.id, x: (ax + cx) / 2, y: (ay + cy) / 2, ball });
      },
    });
    session.world.addSegment(ax, ay, bx, by, { r: 4, mat: 'plastic' });
    session.world.addSegment(bx, by, cx, cy, { r: 4, mat: 'plastic' });
    session.world.addCircle(ax, ay, 6, { mat: 'post' });
    session.world.addCircle(cx, cy, 6, { mat: 'post' });
    slings.push(sling);
  }
  return {
    slings,
    update(dt) {
      for (const s of slings) s.flash = Math.max(0, s.flash - dt * 6);
    },
  };
}
