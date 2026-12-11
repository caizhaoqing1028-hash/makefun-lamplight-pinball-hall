import { TUNING } from '../feel/tableTuning.js';
import { createBall } from './ballWithRealWeight.js';

// The ball trough and the plunger. A new ball is served to the bottom of the shooter lane, where
// it sits on the plunger tip; hold the launch button to draw the plunger back (the longer you
// hold, the harder it fires, up to a full pull) and release it to shoot. Balls added by a lock or
// a multiball are fired automatically, one at a time, as soon as the lane is clear.
export function createPlungerAndTrough(session) {
  const p = session.layout.plunger;
  const st = { pull: 0, pulling: false, autoQueue: 0, autoDelay: 0, launches: 0, skillBand: SKILL_BAND };

  function ballOnPlunger() {
    for (const b of session.balls) {
      if (b.state !== 'play') continue;
      if (b.x > p.laneLeft && b.y > p.y - 10 && Math.abs(b.vy) < 120) return b;
    }
    return null;
  }

  function laneBusy() {
    return session.balls.some((b) => b.state === 'play' && b.x > p.laneLeft && b.y > p.y - 120);
  }

  function serve() {
    const ball = createBall(p.x, p.y, TUNING.BALL_R);
    session.balls.push(ball);
    return ball;
  }

  function fire(ball, strength) {
    ball.vy = -plungerSpeed(strength);
    ball.vx = 0;
    st.launches++;
    session.emit('launch', { strength, x: ball.x, y: ball.y });
  }

  return {
    state: st,
    serve,
    ballOnPlunger,
    autoLaunch(n) {
      st.autoQueue += n;
      st.autoDelay = Math.max(st.autoDelay, 0.5);
    },
    pending() {
      return st.autoQueue > 0;
    },
    setPulling(down) {
      if (down) {
        st.pulling = true;
        return;
      }
      if (!st.pulling) return;
      st.pulling = false;
      const ball = ballOnPlunger();
      if (ball) fire(ball, st.pull);
      st.pull = 0;
    },
    update(dt) {
      if (st.pulling) st.pull = Math.min(1, st.pull + dt * 0.8);
      if (st.autoQueue > 0) {
        st.autoDelay -= dt;
        if (st.autoDelay <= 0 && !laneBusy()) {
          st.autoQueue--;
          st.autoDelay = 0.9;
          fire(serve(), 0.93 + session.rng() * 0.05);
        }
      }
    },
  };
}

// The plunger's pull-to-speed curve. The middle of the pull (the SKILL band marked on the gauge)
// spreads the narrow range of speeds that lets the ball die on the arch and drop into the top
// lanes (weaker: the right lane, stronger: the left), so the skill shot is a matter of feel. A
// short pull falls back down the lane; a full pull rides the arch round the left orbit.
const SKILL_BAND = [0.35, 0.65];
const BAND_SPEEDS = [1665, 1755];

export function plungerSpeed(k) {
  const [a, b] = SKILL_BAND;
  const [lo, hi] = BAND_SPEEDS;
  if (k <= a) return TUNING.PLUNGER_MIN + (lo - TUNING.PLUNGER_MIN) * (k / a);
  if (k <= b) return lo + (hi - lo) * ((k - a) / (b - a));
  return hi + (TUNING.PLUNGER_MAX - hi) * ((k - b) / (1 - b));
}
