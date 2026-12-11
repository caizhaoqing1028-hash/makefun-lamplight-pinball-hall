import { TUNING } from './tableTuning.js';

// Nudging: a shove of the cabinet moves every ball on the playfield a little (left, right or
// up the table) and shakes the view. Each shove fills the tilt meter, which drains slowly; let
// it overflow and the bob swings: a DANGER warning, and past the last warning the table TILTS:
// flippers die, scoring stops and the ball's bonus is lost.
const SHOVE = 3600;          // units/s^2 for the length of a shove
const SHOVE_SECONDS = 0.07;
const METER_LIMIT = 2.5;

export function createNudgeAndTilt(session) {
  const st = session.state;
  st.tilt = { meter: 0, warnings: 0 };
  st.tilted = false;
  const force = { x: 0, y: 0, t: 0 };

  return {
    force,
    nudge(dx, dy) {
      if (st.tilted) return;
      force.x = dx * SHOVE;
      force.y = dy * SHOVE;
      force.t = SHOVE_SECONDS;
      st.tilt.meter += 1;
      session.emit('nudge', { dx, dy });
      if (st.tilt.meter > METER_LIMIT) {
        st.tilt.warnings++;
        st.tilt.meter = 1.2;
        if (st.tilt.warnings > TUNING.TILT_WARNINGS) {
          st.tilted = true;
          for (const f of session.flippers) { f.dead = true; f.pressed = false; }
          session.banner('TILT', 'BALL LOST, NO BONUS', 'red');
          session.emit('tilt', {});
        } else {
          session.banner('DANGER', `TILT WARNING ${st.tilt.warnings} OF ${TUNING.TILT_WARNINGS}`, 'red');
          session.emit('tiltWarning', { warnings: st.tilt.warnings });
        }
      }
    },
    // The force applied to free balls this substep.
    current() {
      return force.t > 0 ? force : ZERO;
    },
    update(dt) {
      st.tilt.meter = Math.max(0, st.tilt.meter - dt * 0.6);
      if (force.t > 0) force.t -= dt;
    },
    resetForNewBall() {
      st.tilted = false;
      st.tilt.meter = 0;
      st.tilt.warnings = 0;
      for (const f of session.flippers) f.dead = false;
    },
  };
}

const ZERO = { x: 0, y: 0, t: 0 };
