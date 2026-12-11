// End-of-ball bonus: the table counts what you hit this ball, and when the ball drains each line
// is tallied on screen and multiplied by the bonus multiplier (raised by completing the top
// lanes, up to 10X). A tilted ball forfeits its bonus.
const LINES = [
  ['BUMPERS', 'bumper', 1500],
  ['RAMPS', 'ramp', 40000],
  ['ORBITS', 'orbit', 30000],
  ['TARGETS', 'target', 10000],
  ['SPINS', 'spin', 600],
  ['MISSIONS', 'mission', 400000],
];

export function createEndOfBallBonus(session) {
  const st = session.state;
  st.bonusX = 1;
  st.counts = {};
  st.bonus = null;

  function resetCounts() {
    for (const [, key] of LINES) st.counts[key] = 0;
  }
  resetCounts();

  return {
    onEvent(name) {
      if (name === 'bumper') st.counts.bumper++;
      else if (name === 'ramp') st.counts.ramp++;
      else if (name === 'orbit') st.counts.orbit++;
      else if (name === 'drop' || name === 'standup') st.counts.target++;
      else if (name === 'spin') st.counts.spin++;
      else if (name === 'missionComplete') st.counts.mission++;
      else if (name === 'lanesComplete') {
        st.bonusX = Math.min(10, st.bonusX + 1);
        session.banner(`BONUS ${st.bonusX}X`, 'TOP LANES COMPLETE', 'mult');
      }
    },
    // Build the tally shown between balls; the caller adds `total` when it is done counting.
    begin() {
      const lines = LINES.map(([label, key, each]) => ({ label, count: st.counts[key], each, value: st.counts[key] * each }));
      const sum = lines.reduce((a, l) => a + l.value, 0);
      const total = st.tilted ? 0 : sum * st.bonusX;
      st.bonus = { lines, sum, x: st.bonusX, total, t: 0, tilted: st.tilted };
      return st.bonus;
    },
    finish() {
      st.bonus = null;
      st.bonusX = 1;
      resetCounts();
    },
  };
}
