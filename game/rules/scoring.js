// Score keeping: every award passes through here, so the playfield multiplier applies to all of
// it and a tilted table scores nothing. Each award also raises a floating score popup.
export function createScoring(session) {
  const st = session.state;
  return {
    add(points, x, y, label) {
      if (st.tilted || points <= 0) return 0;
      const p = Math.round(points * st.multiplier * (st.scoreFactor ?? 1) / 10) * 10;
      st.score += p;
      session.emit('score', { points: p, x, y, label });
      return p;
    },
  };
}

export function formatScore(n) {
  return Math.floor(n).toLocaleString('en-US');
}
