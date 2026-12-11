// JADE SERPENT TEMPLE's signature: the two ramps are the serpent's head and tail, and they cross.
// Make them alternately, HEAD then TAIL then HEAD, and the serpent grows a segment each time; each
// link pays more than the last. Make the same ramp twice, or wait more than eight seconds, and the
// serpent shrinks back to nothing. At eight segments THE SERPENT AWAKENS: 10,000,000.
const WINDOW = 8;
const FULL = 8;

export function createSerpentFigureEight(session, scoring) {
  const st = session.state;
  const body = session.layout.serpentBody ?? [[420, 120], [330, 200], [170, 230], [90, 330], [140, 450], [300, 480], [380, 590], [300, 690], [233, 720]];
  st.signature = { name: 'SERPENT FIGURE-EIGHT', length: 0, last: null, timer: 0, awakenings: 0, flash: 0 };

  // Points along the carved body, for lighting its segments.
  function along(u) {
    const f = u * (body.length - 1);
    const i = Math.min(body.length - 2, Math.floor(f));
    const k = f - i;
    return [body[i][0] + (body[i + 1][0] - body[i][0]) * k, body[i][1] + (body[i + 1][1] - body[i][1]) * k];
  }

  return {
    onEvent(name, p) {
      if (name !== 'ramp' || st.tilted) return;
      const s = st.signature;
      if (s.last && s.last !== p.id && s.timer > 0) s.length = Math.min(FULL, s.length + 1);
      else s.length = 1;
      s.last = p.id;
      s.timer = WINDOW;
      s.flash = 1;
      const pts = scoring.add(400000 * s.length, p.x, p.y, 'SERPENT');
      if (s.length >= FULL) {
        s.awakenings++;
        scoring.add(10000000, 233, 400, 'THE SERPENT AWAKENS');
        session.banner('THE SERPENT AWAKENS', '+10,000,000', 'wizard');
        session.emit('award', { kind: 'serpent' });
        s.length = 0;
        s.last = null;
      } else if (s.length >= 2) {
        session.banner(`SERPENT x${s.length}`, `+${pts.toLocaleString('en-US')} · NOW THE ${p.id === 'L' ? 'TAIL' : 'HEAD'}`, 'combo');
      }
    },
    update(dt) {
      const s = st.signature;
      s.flash = Math.max(0, s.flash - dt * 1.5);
      if (s.timer > 0) {
        s.timer -= dt;
        if (s.timer <= 0) { s.length = 0; s.last = null; }
      }
    },
    // Drawn with the painter's helpers passed in, so the rules never depend on the renderer.
    drawPlayfield(ctx, t, { glow }) {
      const s = st.signature;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < FULL; i++) {
        const [x, y] = along((i + 0.5) / FULL);
        const on = i < s.length;
        glow(ctx, x, y, on ? 30 : 14, on ? '#5dffa8' : '#2a8a5a', on ? 0.85 + 0.15 * Math.sin(t * 8 + i) : 0.35);
      }
      if (s.timer > 0) {
        const next = s.last === 'L' ? 'R' : 'L';
        const ramp = (session.layout.ramps ?? []).find((r) => r.id === next);
        if (ramp) glow(ctx, ramp.mouth.a[0] / 2 + ramp.mouth.b[0] / 2, ramp.mouth.a[1] + 20, 40, '#5dffa8', 0.6 + 0.4 * Math.sin(t * 12));
      }
      ctx.restore();
    },
    // The screenshot scenes' look at the rule mid-flight: the serpent six segments long.
    showcase() {
      Object.assign(st.signature, { length: 6, last: 'L', timer: 6, flash: 0.6 });
      session.banner('THE SERPENT GROWS', '6 OF 8 · NOW SHOOT THE TAIL', 'gold');
    },
    hud() {
      const s = st.signature;
      return { title: 'SERPENT FIGURE-EIGHT', line: s.timer > 0 ? `NEXT: THE ${s.last === 'L' ? 'TAIL' : 'HEAD'} · ${Math.ceil(s.timer)}s` : 'ALTERNATE HEAD AND TAIL RAMPS',
        letters: 'SERPENT!', lit: s.length };
    },
  };
}
