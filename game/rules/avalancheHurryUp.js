// AURORA GLACIER's signature: the ice cave magnet. When it grabs the ball an AVALANCHE begins: a
// hurry-up worth 6,000,000 that melts away to 1,000,000 over 20 seconds; shoot the SUMMIT ramp
// to collect what is left. Orbits light the letters of A-U-R-O-R-A; spell it for the AURORA:
// 30 seconds of double scoring with the northern lights over the table.
const HURRY = 20;

export function createAvalancheHurryUp(session, scoring) {
  const st = session.state;
  const summit = session.sheet.summitRamp ?? 'C';
  st.signature = { name: 'AVALANCHE', timer: 0, value: 0, letters: 0, aurora: 0, collected: 0, flash: 0 };

  return {
    onEvent(name, p) {
      if (st.tilted) return;
      const s = st.signature;
      if (name === 'magnetGrab') {
        scoring.add(150000, p.x, p.y, 'ICE CAVE');
        if (s.timer <= 0) {
          s.timer = HURRY;
          s.value = 6000000;
          session.banner('AVALANCHE!', 'SHOOT THE SUMMIT RAMP TO COLLECT', 'red');
        }
      } else if (name === 'ramp' && p.id === summit && s.timer > 0) {
        const pts = scoring.add(s.value, p.x, p.y, 'AVALANCHE');
        s.collected++;
        s.timer = 0;
        s.flash = 1;
        session.banner('AVALANCHE COLLECTED', `+${pts.toLocaleString('en-US')}`, 'jackpot');
        session.emit('award', { kind: 'avalanche' });
      } else if (name === 'orbit') {
        s.letters++;
        if (s.letters >= 6) {
          s.letters = 0;
          s.aurora = 30;
          scoring.add(2500000, 233, 300, 'AURORA');
          session.banner('AURORA BOREALIS', 'EVERY SCORE DOUBLED FOR 30 SECONDS', 'wizard');
        }
      }
    },
    update(dt) {
      const s = st.signature;
      s.flash = Math.max(0, s.flash - dt);
      if (s.aurora > 0) s.aurora -= dt;
      if (s.timer > 0) {
        s.timer -= dt;
        s.value = Math.round((1000000 + 5000000 * Math.max(0, s.timer) / HURRY) / 10000) * 10000;
        if (s.timer <= 0) session.banner('AVALANCHE MELTED', 'GRAB THE BALL IN THE ICE CAVE AGAIN', 'blue');
      }
    },
    scoreFactor() {
      return st.signature.aurora > 0 ? 2 : 1;
    },
    // Northern lights rippling over the head of the table, brighter with every letter lit, and
    // the hurry-up's value counting down at the summit ramp.
    // Drawn with the painter's helpers passed in, so the rules never depend on the renderer.
    drawPlayfield(ctx, t, { glow, label }) {
      const s = st.signature;
      const strength = s.aurora > 0 ? 1 : 0.25 + s.letters * 0.1;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        for (let x = 30; x <= 470; x += 10) {
          const y = 150 + band * 34 + Math.sin(x * 0.02 + t * (0.8 + band * 0.3)) * 18;
          if (x === 30) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = ['rgba(90,255,170,', 'rgba(120,200,255,', 'rgba(200,120,255,'][band] + (0.28 * strength) + ')';
        ctx.lineWidth = 16 - band * 3;
        ctx.stroke();
      }
      const m = session.magnet;
      if (m) glow(ctx, m.x, m.y, m.r * 1.4, m.rest > 0 ? '#3a6aff' : '#9ff4ff', m.rest > 0 ? 0.3 : 0.55 + 0.25 * Math.sin(m.pulse * 4));
      ctx.restore();
      if (s.timer > 0) {
        const ramp = (session.layout.ramps ?? []).find((r) => r.id === summit);
        if (ramp) label(ctx, (s.value / 1e6).toFixed(1) + 'M', (ramp.mouth.a[0] + ramp.mouth.b[0]) / 2, ramp.mouth.a[1] + 34, 13, '#ffffff', { glow: '#ff3a3a', blur: 10 });
      }
    },
    // The screenshot scenes' look at the rule mid-flight: an avalanche melting and A-U-R-O-R-A half spelled.
    showcase() {
      Object.assign(st.signature, { timer: 13, value: 4250000, letters: 4, flash: 0.6 });
    },
    hud() {
      const s = st.signature;
      return { title: s.timer > 0 ? 'AVALANCHE HURRY-UP' : 'ICE CAVE · AURORA', line: s.timer > 0 ? `${(s.value / 1e6).toFixed(2)}M AT THE SUMMIT · ${Math.ceil(s.timer)}s` : (s.aurora > 0 ? `AURORA 2X · ${Math.ceil(s.aurora)}s` : 'MAGNET STARTS AVALANCHE · ORBITS SPELL AURORA'),
        letters: 'AURORA', lit: s.aurora > 0 ? 6 : s.letters };
    },
  };
}
