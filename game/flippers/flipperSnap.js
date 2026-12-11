import { resolveContact, closestT, material } from '../physics/bounceAndFriction.js';

// A flipper is a tapered capsule turning on its pivot. It snaps up at full speed the moment its
// button goes down and falls back when released; while it turns, the point the ball touches is
// moving, so a hit near the tip throws harder than one near the pivot, and a raised flipper
// cradles a ball that rolls onto it. Angles grow clockwise on screen (y points down).
export function createFlipper(def, speeds = { up: 38, down: 20 }) {
  const toRad = Math.PI / 180;
  const side = def.side;
  const rest = def.rest * toRad;
  const up = def.up * toRad;
  return {
    id: def.id, side, x: def.x, y: def.y, len: def.len,
    rb: def.rb ?? 11, rt: def.rt ?? 5.5,
    rest, up, angle: rest, omega: 0,
    dir: side === 'L' ? -1 : 1,      // the sign of the turn that raises it
    pressed: false, dead: false,
    snapped: 0,                      // seconds since it last hit its top stop (for sound and glow)
    holdTime: 0,
    upSpeed: speeds.up, downSpeed: speeds.down,
  };
}

export function setFlipperButton(f, down) {
  f.pressed = down && !f.dead;
}

// Turn the flipper for one substep.
export function stepFlipper(f, dt) {
  const lo = Math.min(f.rest, f.up);
  const hi = Math.max(f.rest, f.up);
  const wasUp = f.angle === f.up;
  if (f.pressed) {
    f.omega = f.dir * f.upSpeed;
    f.holdTime += dt;
  } else {
    f.omega = -f.dir * f.downSpeed;
    f.holdTime = 0;
  }
  f.angle += f.omega * dt;
  if (f.angle <= lo) { f.angle = lo; f.omega = 0; }
  if (f.angle >= hi) { f.angle = hi; f.omega = 0; }
  if (!wasUp && f.angle === f.up) f.snapped = 0;
  f.snapped += dt;
}

export function flipperTip(f) {
  return [f.x + Math.cos(f.angle) * f.len, f.y + Math.sin(f.angle) * f.len];
}

const FLIPPER_MAT = material('flipper');

// Resolve the ball against the moving capsule. Returns the approach speed of the hit.
export function collideFlipper(f, ball) {
  const [tx, ty] = flipperTip(f);
  const t = closestT(f.x, f.y, tx, ty, ball.x, ball.y);
  const qx = f.x + (tx - f.x) * t;
  const qy = f.y + (ty - f.y) * t;
  const r = f.rb + (f.rt - f.rb) * t;
  let nx = ball.x - qx;
  let ny = ball.y - qy;
  const dist = Math.hypot(nx, ny);
  const reach = r + ball.r;
  if (dist >= reach || dist < 1e-6) return 0;
  nx /= dist;
  ny /= dist;
  // Velocity of the flipper's surface where the ball touches it: omega x (contact - pivot).
  const cx = qx + nx * r;
  const cy = qy + ny * r;
  const svx = -f.omega * (cy - f.y);
  const svy = f.omega * (cx - f.x);
  return resolveContact(ball, nx, ny, reach - dist, FLIPPER_MAT, svx, svy);
}
