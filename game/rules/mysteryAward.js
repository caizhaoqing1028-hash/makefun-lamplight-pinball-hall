// Mystery award: every 40 spins of the spinner lights MYSTERY at the scoop. Shoot it for one award
// drawn from the mystery bag: double scoring for 20 seconds, lock lit, more ball save, big points,
// bonus X up, kickback lit, a magna-save charge, or (rarely) extra ball lit.
const SPINS = 40;

export function createMysteryAward(session, scoring) {
  const st = session.state;
  st.mystery = { lit: false, spins: 0, double: 0, awards: 0, last: '' };
  const bag = [
    ['DOUBLE SCORING 20s', 18, () => { st.mystery.double = 20; }],
    ['LOCK IS LIT', 14, () => { if (!st.multiball) st.lock.lit = true; else scoring.add(2000000, 250, 420); }],
    ['BALL SAVE 15s', 14, () => { st.save.timer = Math.max(st.save.timer, 15); }],
    ['3,000,000', 16, () => { scoring.add(3000000, 250, 420, 'MYSTERY'); }],
    ['BONUS X UP', 12, () => { st.bonusX = Math.min(10, st.bonusX + 1); }],
    ['KICKBACK LIT', 10, () => { st.kickbackLit = true; }],
    ['MAGNA CHARGE', 10, () => { if (st.magna) st.magna.charges = Math.min(st.magna.max, st.magna.charges + 1); }],
    ['EXTRA BALL LIT', 6, () => { session.emit('lightExtraBall', {}); }],
  ];
  return {
    onEvent(name) {
      if (name !== 'spin' || st.mystery.lit) return;
      st.mystery.spins++;
      if (st.mystery.spins >= SPINS) {
        st.mystery.spins = 0;
        st.mystery.lit = true;
        session.banner('MYSTERY IS LIT', 'SHOOT THE SCOOP', 'blue');
      }
    },
    update(dt) {
      if (st.mystery.double > 0) st.mystery.double -= dt;
    },
    scoreFactor() {
      return st.mystery.double > 0 ? 2 : 1;
    },
    scoopClaims() {
      if (!st.mystery.lit || st.multiball) return false;
      st.mystery.lit = false;
      st.mystery.awards++;
      let r = session.rng() * bag.reduce((a, b) => a + b[1], 0);
      let pick = bag[0];
      for (const item of bag) {
        r -= item[1];
        if (r <= 0) { pick = item; break; }
      }
      pick[2]();
      st.mystery.last = pick[0];
      scoring.add(500000, 250, 420, 'MYSTERY');
      session.banner('MYSTERY AWARD', pick[0], 'wizard');
      session.emit('award', { kind: 'mystery' });
      return true;
    },
  };
}
