// Skill shot: while a fresh ball waits on the plunger, the lit top lane walks across the lanes.
// Time the launch (and its strength) so the ball drops through the lit lane: 1,000,000, and
// each skill shot made in a row on this game is worth 500,000 more. Hold the left flipper as you
// launch for the SUPER skill shot instead: catch the ball and make the first ramp within five
// seconds for 3,000,000.
const AWARD = 1000000;
const STEP_SECONDS = 0.55;
const SUPER_AWARD = 3000000;
const SUPER_SECONDS = 5;

export function createSkillShot(session, scoring) {
  const st = session.state;
  st.skill = { armed: false, lane: 0, window: 0, streak: 0, walk: 0, superWindow: 0, supers: 0 };
  const superRamp = session.layout.ramps?.[0];

  return {
    // A new ball is on the plunger: arm the skill shot.
    arm() {
      st.skill.armed = true;
      st.skill.window = 0;
      st.skill.walk = 0;
    },
    launched() {
      if (!st.skill.armed) return;
      const holding = session.flippers.some((f) => f.side === 'L' && f.pressed);
      if (holding && superRamp) {
        st.skill.armed = false;
        st.skill.superWindow = SUPER_SECONDS;
        session.banner('SUPER SKILL SHOT', `SHOOT THE ${superRamp.name}`, 'gold');
      } else st.skill.window = 5;
    },
    update(dt, ballOnPlunger) {
      const s = st.skill;
      if (s.superWindow > 0) s.superWindow -= dt;
      if (!s.armed) return;
      const lanes = session.shots.lanes.topLanes;
      if (ballOnPlunger && s.window === 0) {
        s.walk += dt;
        if (s.walk > STEP_SECONDS) {
          s.walk = 0;
          s.lane = (s.lane + 1) % Math.max(1, lanes.length);
        }
      } else if (s.window > 0) {
        s.window -= dt;
        if (s.window <= 0) { s.armed = false; s.streak = 0; }
      }
    },
    onEvent(name, p) {
      const s = st.skill;
      if (s.superWindow > 0 && name === 'ramp' && p.id === superRamp?.id) {
        s.superWindow = 0;
        s.supers++;
        const pts = scoring.add(SUPER_AWARD, p.x, p.y, 'SUPER SKILL SHOT');
        session.banner('SUPER SKILL SHOT', `+${pts.toLocaleString('en-US')}`, 'jackpot');
        session.emit('award', { kind: 'superSkill' });
        return;
      }
      if (!s.armed || s.window <= 0) return;
      if (name === 'lane') {
        const lanes = session.shots.lanes.topLanes;
        if (lanes[s.lane] && lanes[s.lane].id === p.id) {
          s.streak++;
          const pts = scoring.add(AWARD + (s.streak - 1) * 500000, p.x, p.y, 'SKILL SHOT');
          session.banner('SKILL SHOT', `+${pts.toLocaleString('en-US')}`, 'gold');
          session.emit('award', { kind: 'skill' });
        } else {
          s.streak = 0;
        }
        s.armed = false;
      } else if (name === 'bumper' || name === 'orbit' || name === 'ramp' || name === 'sling') {
        s.armed = false;
        s.streak = 0;
      }
    },
  };
}
