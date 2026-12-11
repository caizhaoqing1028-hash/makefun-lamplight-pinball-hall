import { segmentCrossed } from '../physics/bounceAndFriction.js';

// Ramps: raised plastic or wire tracks. A ball that crosses a ramp's mouth going up it, fast
// enough, leaves the playfield and rides the track: the playfield's slope slows it on the
// climb and speeds it on the way down, and a ball too slow to crest rolls back out of the mouth
// (a failed ramp, no score). A completed ramp scores and drops the ball into an inlane, where it
// feeds a flipper: a ramp shot is a reward for control, never a random bounce.
const RAMP_GRAVITY = 0.82;   // share of the playfield slope felt along the track
const RAMP_DRAG = 140;       // units/s^2 of rolling drag on plastic

function measure(path) {
  const lens = [0];
  for (let i = 1; i < path.length; i++) {
    lens.push(lens[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  }
  return lens;
}

// Position, direction and height at distance s along the track.
export function rampPointAt(ramp, s) {
  const { path, lens } = ramp;
  let i = 1;
  while (i < path.length - 1 && lens[i] < s) i++;
  const seg = lens[i] - lens[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (s - lens[i - 1]) / seg));
  const p = path[i - 1];
  const q = path[i];
  return {
    x: p[0] + (q[0] - p[0]) * t,
    y: p[1] + (q[1] - p[1]) * t,
    z: (p[2] ?? 0) + ((q[2] ?? 0) - (p[2] ?? 0)) * t,
    dx: (q[0] - p[0]) / seg,
    dy: (q[1] - p[1]) / seg,
  };
}

export function buildRamps(session, gravity) {
  const ramps = (session.layout.ramps ?? []).map((def) => {
    const lens = measure(def.path);
    return { ...def, lens, length: lens[lens.length - 1], flash: 0, made: 0, riders: 0 };
  });

  function enter(ball, ramp, speed) {
    ball.state = 'ramp';
    ball.ramp = { ramp, s: 0, v: speed * 0.92 };
    ramp.riders++;
    session.emit('rampEnter', { id: ramp.id, ball });
  }

  function leave(ball, ramp, completed) {
    const r = ball.ramp;
    ramp.riders--;
    ball.ramp = null;
    ball.z = 0;
    if (completed) {
      ramp.made++;
      ramp.flash = 1;
      const end = rampPointAt(ramp, ramp.length);
      ball.x = end.x; ball.y = end.y;
      ball.vx = end.dx * r.v; ball.vy = end.dy * r.v;
      ball.state = 'play';
      const verdict = session.emit('ramp', { id: ramp.id, name: ramp.name, x: end.x, y: end.y, ball });
      if (verdict === 'lock') ball.state = 'locked';
    } else {
      const start = rampPointAt(ramp, 0);
      ball.x = start.x - ramp.dir[0] * 4;
      ball.y = start.y - ramp.dir[1] * 4;
      ball.vx = start.dx * r.v; ball.vy = start.dy * r.v;   // r.v is negative: rolling back out
      ball.state = 'play';
      session.emit('rampFail', { id: ramp.id, ball });
    }
  }

  return {
    ramps,
    sense(ball, px, py) {
      for (const ramp of ramps) {
        if (!segmentCrossed(px, py, ball.x, ball.y, ramp.mouth.a, ramp.mouth.b)) continue;
        const along = ball.vx * ramp.dir[0] + ball.vy * ramp.dir[1];
        if (along < ramp.minSpeed) continue;
        enter(ball, ramp, Math.hypot(ball.vx, ball.vy));
        return;
      }
    },
    // Move a riding ball along its track for one substep.
    stepRider(ball, dt) {
      const r = ball.ramp;
      const p = rampPointAt(r.ramp, r.s);
      r.v += gravity * RAMP_GRAVITY * p.dy * dt - Math.sign(r.v) * RAMP_DRAG * dt;
      r.s += r.v * dt;
      const q = rampPointAt(r.ramp, Math.max(0, Math.min(r.ramp.length, r.s)));
      ball.x = q.x; ball.y = q.y; ball.z = q.z;
      ball.vx = q.dx * r.v; ball.vy = q.dy * r.v;
      if (r.s >= r.ramp.length) leave(ball, r.ramp, true);
      else if (r.s <= 0 && r.v < 0) leave(ball, r.ramp, false);
    },
    update(dt) {
      for (const r of ramps) r.flash = Math.max(0, r.flash - dt * 1.6);
    },
  };
}
