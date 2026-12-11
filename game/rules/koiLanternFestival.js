// KOI LANTERN GARDEN's signature: seven paper lanterns (the L-A-N-T-E-R-N targets) hang round the
// pond, and every lantern lit turns the whirlpool faster. Light all seven for the LANTERN
// FESTIVAL: 25 seconds in which every score counts double and the pond spins at full speed.
// Each half second a ball rides the whirlpool scores, and every twelfth whirl a koi leaps for
// 2,000,000.
const BASE_SPIN = 2.6;
const FESTIVAL = 25;

export function createKoiLanternFestival(session, scoring) {
  const st = session.state;
  st.signature = { name: 'LANTERN FESTIVAL', lit: 0, festival: 0, whirls: 0, leaps: 0, flash: 0 };
  const disc = session.whirlpool;

  function spin() {
    if (!disc) return;
    const s = st.signature;
    disc.speed = s.festival > 0 ? 8 : BASE_SPIN + s.lit * 0.6;
  }
  spin();

  return {
    onEvent(name, p) {
      if (st.tilted) return;
      const s = st.signature;
      if (name === 'standup') {
        s.lit = session.shots.standups.targets.filter((t) => t.lit).length;
        spin();
      } else if (name === 'standupsComplete') {
        s.lit = 0;
        s.festival = FESTIVAL;
        s.flash = 1;
        scoring.add(3000000, 233, 400, 'LANTERN FESTIVAL');
        session.banner('LANTERN FESTIVAL', 'EVERY SCORE DOUBLED · THE POND SPINS', 'wizard');
        session.emit('award', { kind: 'festival' });
        spin();
      } else if (name === 'whirl') {
        s.whirls++;
        scoring.add(25000, p.x, p.y);
        if (s.whirls % 12 === 0) {
          s.leaps++;
          scoring.add(2000000, p.x, p.y, 'KOI LEAP');
          session.banner('KOI LEAP', '+2,000,000', 'gold');
        }
      }
    },
    update(dt) {
      const s = st.signature;
      s.flash = Math.max(0, s.flash - dt);
      if (s.festival > 0) {
        s.festival -= dt;
        if (s.festival <= 0) spin();
      }
    },
    scoreFactor() {
      return st.signature.festival > 0 ? 2 : 1;
    },
    // Koi circling the whirlpool, and the lanterns that are lit glowing over their targets.
    // Drawn with the painter's helpers passed in, so the rules never depend on the renderer.
    drawPlayfield(ctx, t, { glow }) {
      const s = st.signature;
      if (disc) {
        for (let k = 0; k < 3; k++) {
          const a = disc.angle * 0.8 + (k * Math.PI * 2) / 3;
          const rr = disc.r * (0.55 + 0.15 * k);
          const x = disc.x + Math.cos(a) * rr;
          const y = disc.y + Math.sin(a) * rr;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillStyle = k === 1 ? '#fff4ea' : '#ff7a2a';
          ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = k === 1 ? '#ff5a2a' : '#fff4ea';
          ctx.beginPath(); ctx.ellipse(0, -3, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,170,120,0.85)';
          ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(-5, 16 + Math.sin(t * 9 + k) * 2); ctx.lineTo(5, 16 - Math.sin(t * 9 + k) * 2); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const tg of session.shots.standups.targets) {
        const on = tg.lit || s.festival > 0;
        const x = (tg.a[0] + tg.b[0]) / 2 + (tg.a[0] < 250 ? 16 : -16);
        const y = (tg.a[1] + tg.b[1]) / 2;
        glow(ctx, x, y, on ? 26 : 12, s.festival > 0 ? `hsl(${(t * 120 + y) % 360},90%,60%)` : '#ff5a4a', on ? 0.9 : 0.25);
      }
      ctx.restore();
    },
    // The screenshot scenes' look at the rule mid-flight: all seven lanterns lit and the festival on.
    showcase() {
      for (const tg of session.shots.standups.targets) tg.lit = true;
      Object.assign(st.signature, { lit: 7, festival: 19, whirls: 11, flash: 0.8 });
      spin();
      session.banner('LANTERN FESTIVAL', 'EVERY SCORE DOUBLED · THE POND SPINS', 'wizard');
    },
    hud() {
      const s = st.signature;
      return { title: 'LANTERN FESTIVAL', line: s.festival > 0 ? `FESTIVAL 2X · ${Math.ceil(s.festival)}s` : `POND SPIN ${(disc?.speed ?? 0).toFixed(1)} · ${s.whirls % 12}/12 TO KOI LEAP`,
        letters: 'LANTERN', lit: s.festival > 0 ? 7 : s.lit };
    },
  };
}
