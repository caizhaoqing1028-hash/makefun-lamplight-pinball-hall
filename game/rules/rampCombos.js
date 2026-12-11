// Combos: a ramp or orbit made within the combo window of the last one chains a combo. Each link
// pays more than the one before, so flowing from flipper to ramp to flipper is the way to score.
// Each table names its combos in its rule sheet ("comboNames": the 2-way, 3-way, 4-way ... name).
const WINDOW = 3.6;
const LINK_VALUE = 250000;

export function createRampCombos(session, scoring) {
  const st = session.state;
  st.combo = { count: 0, timer: 0, best: 0 };
  return {
    onEvent(name, p) {
      if (name !== 'ramp' && name !== 'orbit') return;
      const c = st.combo;
      c.count = c.timer > 0 ? c.count + 1 : 1;
      c.timer = WINDOW;
      if (c.count >= 2) {
        c.best = Math.max(c.best, c.count);
        const pts = scoring.add(LINK_VALUE * c.count, p.x, p.y, `COMBO x${c.count}`);
        const names = session.sheet.comboNames ?? [];
        const named = names[Math.min(names.length, c.count - 1) - 1];
        session.banner(named ?? `${c.count}-WAY COMBO`, `${c.count}-WAY COMBO  +${pts.toLocaleString('en-US')}`, 'combo');
        session.emit('combo', { count: c.count });
      }
    },
    update(dt) {
      const c = st.combo;
      if (c.timer > 0) {
        c.timer -= dt;
        if (c.timer <= 0) c.count = 0;
      }
    },
  };
}
