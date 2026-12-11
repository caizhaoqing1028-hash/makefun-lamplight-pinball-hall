// Add-a-ball: when multiball starts the scoop lights ADD-A-BALL; shoot it and one more ball joins
// the table, up to four at once. Every second jackpot relights it while the multiball lasts.
export function createAddABall(session, scoring) {
  const st = session.state;
  st.addBall = { lit: false, added: 0, jackpots: 0 };
  return {
    onEvent(name) {
      if (name === 'multiballStart') Object.assign(st.addBall, { lit: true, added: 0, jackpots: 0 });
      else if (name === 'multiballEnd') st.addBall.lit = false;
      else if (name === 'jackpot' && st.multiball) {
        st.addBall.jackpots++;
        if (st.addBall.jackpots % 2 === 0 && !st.addBall.lit) st.addBall.lit = true;
      }
    },
    scoopClaims() {
      if (!st.multiball || !st.addBall.lit || session.ballsInPlay() >= 4) return false;
      st.addBall.lit = false;
      st.addBall.added++;
      session.trough.autoLaunch(1);
      scoring.add(1000000, 250, 420, 'ADD-A-BALL');
      session.banner('ADD-A-BALL', `${Math.min(4, session.ballsInPlay() + 1)}-BALL MULTIBALL`, 'multiball');
      session.emit('award', { kind: 'addABall' });
      return true;
    },
  };
}
