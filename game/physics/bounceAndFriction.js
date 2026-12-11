// One contact between the ball and a surface: push the ball out along the normal, reflect the
// approaching part of its velocity with the surface's restitution, and bleed a little of the
// sliding part with friction. The surface may itself be moving (a flipper), so everything is
// worked out relative to the surface velocity (svx, svy).
// Returns the approach speed (0 when the ball was already leaving).
export function resolveContact(ball, nx, ny, pen, mat, svx = 0, svy = 0) {
  ball.x += nx * pen;
  ball.y += ny * pen;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  // Soft contacts do not bounce, so a ball can come to rest in a cradle or roll along a rail.
  const e = -vn < 70 ? 0 : mat.e;
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  // Coulomb friction: the grip is proportional to how hard the ball is pressed into the
  // surface, so a hard hit scrubs spin and speed but a ball rolling along a rail keeps rolling.
  const grip = Math.min(Math.abs(vt), mat.f * (1 + e) * -vn);
  const vtAfter = vt - Math.sign(vt) * grip;
  const vnAfter = -vn * e;
  ball.vx = svx + nx * vnAfter + tx * vtAfter;
  ball.vy = svy + ny * vnAfter + ty * vtAfter;
  return -vn;
}

// Closest point on segment ab to point p, as the parameter t in [0, 1].
export function closestT(ax, ay, bx, by, px, py) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return 0;
  const t = ((px - ax) * dx + (py - ay) * dy) / len2;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

// Surface materials: restitution (how much bounce is kept) and friction (tangential grip).
// Rubber posts and slings throw the ball back; steel rails and plastics soak the hit up.
export const MATERIALS = {
  metal:   { e: 0.32, f: 0.04 },
  wood:    { e: 0.28, f: 0.08 },
  plastic: { e: 0.45, f: 0.05 },
  rubber:  { e: 0.72, f: 0.12 },
  post:    { e: 0.62, f: 0.1 },
  target:  { e: 0.4, f: 0.06 },
  bumper:  { e: 0.5, f: 0.02 },
  flipper: { e: 0.52, f: 0.18 },
};

export function material(name) {
  return MATERIALS[name] ?? MATERIALS.metal;
}

// Switches that lie across a lane: did the ball's centre cross segment ab during this substep?
export function segmentCrossed(px, py, x, y, a, b) {
  const [ax, ay] = a;
  const [bx, by] = b;
  const side0 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const side1 = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  if ((side0 > 0) === (side1 > 0)) return false;
  // Where along ab the crossing happened, from the ball path's own side test.
  const s0 = (x - px) * (ay - py) - (y - py) * (ax - px);
  const s1 = (x - px) * (by - py) - (y - py) * (bx - px);
  return (s0 > 0) !== (s1 > 0);
}
