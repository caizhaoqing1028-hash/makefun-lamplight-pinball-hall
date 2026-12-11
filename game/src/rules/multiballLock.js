// Ball lock and multiball: completing the table's lock bank lights LOCK at the lock ramp. A ball
// shot up the lit ramp is held (a new ball comes to the plunger); the third lock starts a
// three-ball multiball with a ball saver, and the jackpots light. Multiball ends when only one
// ball is left in play.
export function createMultiballLock(session, scoring, cfg) {
  const st = session.state;
  st.lock = { lit: false, locked: 0, needed: 3, ramp: cfg.lockRamp, bank: cfg.lockBank };
  st.multiball = false;
  st.multiballsPlayed = 0;

  function startMultiball() {
    st.multiball = true;
    st.multiballsPlayed++;
    st.lock.locked = 0;
    st.lock.lit = false;
    session.banner('MULTIBALL', cfg.multiballName, 'multiball');
    session.emit('multiballStart', {});
    session.trough.autoLaunch(2);
  }

  return {
    startMultiball,
    onEvent(name, p) {
      if (name === 'bankComplete' && p.bank === st.lock.bank && !st.multiball && !st.lock.lit) {
        st.lock.lit = true;
        session.banner('LOCK IS LIT', `SHOOT THE ${cfg.lockRampName}`, 'blue');
      }
    },
    // The ramp module asks before it drops a ball back on the playfield.
    rampVerdict(p) {
      if (p.id !== st.lock.ramp || !st.lock.lit || st.multiball || st.tilted) return undefined;
      st.lock.locked++;
      st.lock.lit = st.lock.locked < st.lock.needed && cfg.relightAfterLock;
      scoring.add(500000, p.x, p.y, 'LOCK');
      if (st.lock.locked >= st.lock.needed) {
        startMultiball();
        return undefined;
      }
      session.banner(`BALL ${st.lock.locked} LOCKED`, `${st.lock.needed - st.lock.locked} MORE FOR MULTIBALL`, 'blue');
      session.emit('lock', { count: st.lock.locked });
      session.trough.autoLaunch(1);
      return 'lock';
    },
    update() {
      if (st.multiball && session.ballsInPlay() <= 1 && !session.trough.pending()) {
        st.multiball = false;
        session.emit('multiballEnd', {});
        session.banner('MULTIBALL OVER', 'RELIGHT THE LOCK', 'mission');
      }
    },
  };
}
