// A steel ball: gravity pulls it down the tilted playfield every substep, it loses a sliver of
// speed to rolling resistance, its speed is capped like a real ball's, and two balls in
// multiball knock each other apart as equal masses. A ball is in one of a few states:
// 'play' (free on the playfield), 'ramp' (riding a raised ramp), 'held' (in a scoop or the
// plunger lane) or 'gone' (drained).
let nextId = 1;

export function createBall(x, y, r = 11.5) {
  return {
    id: nextId++, x, y, vx: 0, vy: 0, r,
    state: 'play', ramp: null, held: null,
    trail: [], age: 0, inLane: false,
    z: 0,                        // height above the playfield, while on a ramp
    lastHitBy: null,
  };
}

// Advance one substep of free flight. `nudge` is a short table shove {x, y} in units/s^2 and
// `w` the table's weight settings (gravity along the playfield, rolling resistance, top speed).
export function stepBallWeight(ball, dt, nudge, w) {
  ball.vy += (w.GRAVITY + nudge.y) * dt;
  ball.vx += nudge.x * dt;
  const damp = 1 - w.ROLL_DAMP * dt;
  ball.vx *= damp;
  ball.vy *= damp;
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > w.MAX_SPEED) {
    ball.vx *= w.MAX_SPEED / sp;
    ball.vy *= w.MAX_SPEED / sp;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

// Two balls touching: push them apart and swap the velocity along the line between them.
export function collideBalls(a, b) {
  let nx = b.x - a.x;
  let ny = b.y - a.y;
  const d = Math.hypot(nx, ny);
  const reach = a.r + b.r;
  if (d >= reach || d < 1e-6) return 0;
  nx /= d;
  ny /= d;
  const pen = (reach - d) / 2;
  a.x -= nx * pen; a.y -= ny * pen;
  b.x += nx * pen; b.y += ny * pen;
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel >= 0) return 0;
  const j = -rel * 0.92;
  a.vx -= nx * j; a.vy -= ny * j;
  b.vx += nx * j; b.vy += ny * j;
  return -rel;
}

export function recordTrail(ball) {
  ball.trail.push(ball.x, ball.y);
  if (ball.trail.length > 16) ball.trail.splice(0, 2);
}
