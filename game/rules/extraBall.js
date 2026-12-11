// Extra ball: every fourth mission (and the third standup set) lights EXTRA BALL at the scoop.
// Collect it and the next drained ball is played again: SHOOT AGAIN.
export function createExtraBall(session, scoring) {
  const st = session.state;
  st.eb = { lit: false, earned: 0, sets: 0 };
  st.extraBalls = 0;
  return {
    onEvent(name) {
      if (name === 'lightExtraBall' && !st.eb.lit) {
        st.eb.lit = true;
        session.banner('EXTRA BALL IS LIT', 'SHOOT THE SCOOP', 'gold');
      }
      if (name === 'standupsComplete') {
        st.eb.sets++;
        if (st.eb.sets === 3) session.emit('lightExtraBall', {});
      }
    },
    scoopClaims() {
      if (!st.eb.lit || st.multiball) return false;
      st.eb.lit = false;
      st.eb.earned++;
      st.extraBalls++;
      scoring.add(1000000, 250, 400, 'EXTRA BALL');
      session.banner('EXTRA BALL', 'SHOOT AGAIN', 'gold');
      session.emit('award', { kind: 'extraBall' });
      return true;
    },
  };
}
