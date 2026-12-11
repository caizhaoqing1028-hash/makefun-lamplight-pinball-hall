// Jackpots: in multiball every ramp lights JACKPOT. Each lit ramp you make pays the jackpot and
// goes dark; with every ramp collected the scoop lights SUPER JACKPOT, worth four jackpots, and
// the ramps relight with a bigger jackpot. Missions completed this game raise the base value.
export function createJackpots(session, scoring, rampIds) {
  const st = session.state;
  st.jackpot = { lit: new Set(), value: 2000000, superLit: false, collected: 0, supers: 0 };

  function relight() {
    for (const id of rampIds) st.jackpot.lit.add(id);
  }

  return {
    onEvent(name, p) {
      const j = st.jackpot;
      if (name === 'multiballStart') {
        j.value = 2000000 + st.mission.done * 150000;
        j.superLit = false;
        relight();
      } else if (name === 'multiballEnd') {
        j.lit.clear();
        j.superLit = false;
      } else if (name === 'ramp' && st.multiball && j.lit.has(p.id)) {
        j.lit.delete(p.id);
        j.collected++;
        const pts = scoring.add(j.value, p.x, p.y, 'JACKPOT');
        session.banner('JACKPOT', `+${pts.toLocaleString('en-US')}`, 'jackpot');
        session.emit('jackpot', { super: false });
        if (j.lit.size === 0) {
          j.superLit = true;
          session.banner('SUPER JACKPOT IS LIT', 'SHOOT THE SCOOP', 'jackpot');
        }
      }
    },
    // The scoop pays the super jackpot before anything else claims it.
    scoopClaims() {
      const j = st.jackpot;
      if (!st.multiball || !j.superLit) return false;
      j.superLit = false;
      j.supers++;
      const pts = scoring.add(j.value * 4, 250, 400, 'SUPER JACKPOT');
      session.banner('SUPER JACKPOT', `+${pts.toLocaleString('en-US')}`, 'jackpot');
      session.emit('jackpot', { super: true });
      j.value += 1000000;
      relight();
      return true;
    },
  };
}
