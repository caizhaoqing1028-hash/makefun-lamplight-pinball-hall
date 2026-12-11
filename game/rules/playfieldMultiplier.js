// Playfield multiplier: every two orbits raise the multiplier one step, up to 5X, and every award
// on the table is multiplied by it. Each raise restarts a 30-second timer; when it runs out the
// multiplier falls back to 1X, so keeping it means making orbits again and again.
const ORBITS_PER_STEP = 2;
const HOLD_SECONDS = 30;

export function createPlayfieldMultiplier(session) {
  const st = session.state;
  st.multiplier = 1;
  st.mult = { progress: 0, timer: 0 };
  return {
    raise(by = 1) {
      st.multiplier = Math.min(5, st.multiplier + by);
      st.mult.timer = HOLD_SECONDS;
      session.banner(`${st.multiplier}X PLAYFIELD`, 'EVERY SCORE MULTIPLIED', 'mult');
      session.emit('multiplier', { value: st.multiplier });
    },
    onEvent(name) {
      if (name !== 'orbit') return;
      st.mult.progress++;
      if (st.mult.progress >= ORBITS_PER_STEP) {
        st.mult.progress = 0;
        this.raise();
      }
    },
    update(dt) {
      if (st.multiplier > 1 && !st.multiball) {
        st.mult.timer -= dt;
        if (st.mult.timer <= 0) {
          st.multiplier = 1;
          st.mult.progress = 0;
        }
      }
    },
  };
}
