// BRASS OBSERVATORY's signature: the orrery round the mission ladder carries five planets, and
// each kind of shot winds one of them a step along its orbit (bumpers, the Telescope ramp, the
// Comet ramp, orbits, the Orrery bank). A planet standing at the top of its orbit is aligned;
// bring all five to the top together for the GRAND ALIGNMENT: 8,000,000 and 30 seconds in which
// every score counts double. Overshoot a planet and it has to come all the way round again.
const STEPS = 8;
const PLANETS = [
  { name: 'MERCURY', color: '#ff9a5a', r: 6, event: 'bumper', per: 4 },
  { name: 'VENUS', color: '#ffe08a', r: 7, event: 'ramp:C', per: 1 },
  { name: 'TERRA', color: '#9fd0ff', r: 7, event: 'ramp:R', per: 1 },
  { name: 'MARS', color: '#ff6a4a', r: 6, event: 'orbit', per: 1 },
  { name: 'JOVE', color: '#c6a0ff', r: 9, event: 'drop', per: 1 },
];

export function createOrreryAlignment(session, scoring) {
  const st = session.state;
  const center = session.layout.orrery ?? [233, 680];
  st.signature = { name: 'ORRERY ALIGNMENT', steps: [3, 5, 2, 6, 4], counts: [0, 0, 0, 0, 0], conjunction: 0, alignments: 0, flash: 0 };

  function eventKey(name, p) {
    if (name === 'ramp') return `ramp:${p.id}`;
    return name;
  }

  return {
    onEvent(name, p) {
      if (st.tilted) return;
      const s = st.signature;
      const key = eventKey(name, p);
      PLANETS.forEach((planet, i) => {
        if (planet.event !== key) return;
        s.counts[i]++;
        if (s.counts[i] % planet.per !== 0) return;
        s.steps[i] = (s.steps[i] + 1) % STEPS;
        if (s.steps[i] === 0) session.banner(`${planet.name} ALIGNED`, `${s.steps.filter((x) => x === 0).length} OF 5 PLANETS`, 'mission');
      });
      if (s.steps.every((x) => x === 0) && s.conjunction <= 0) {
        s.alignments++;
        s.conjunction = 30;
        s.flash = 1;
        scoring.add(8000000, center[0], center[1], 'GRAND ALIGNMENT');
        session.banner('GRAND ALIGNMENT', 'EVERY SCORE DOUBLED FOR 30 SECONDS', 'wizard');
        session.emit('award', { kind: 'alignment' });
        s.steps = [3, 6, 2, 5, 4];
      }
    },
    update(dt) {
      const s = st.signature;
      s.flash = Math.max(0, s.flash - dt);
      if (s.conjunction > 0) s.conjunction -= dt;
    },
    scoreFactor() {
      return st.signature.conjunction > 0 ? 2 : 1;
    },
    // Drawn with the painter's helpers passed in, so the rules never depend on the renderer.
    drawPlayfield(ctx, t, { glow, label }) {
      const s = st.signature;
      const [cx, cy] = center;
      ctx.save();
      // The alignment line from the sun straight up the table.
      ctx.globalCompositeOperation = 'lighter';
      const aligned = s.steps.filter((x) => x === 0).length;
      const g = ctx.createLinearGradient(cx, cy, cx, cy - 240);
      g.addColorStop(0, `rgba(255,220,140,${0.15 + aligned * 0.08 + s.flash * 0.5})`);
      g.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 6, cy - 240, 12, 240);
      ctx.restore();
      PLANETS.forEach((planet, i) => {
        const rx = 78 + i * 26;
        const ry = 30 + i * 11;
        // On the painted orbit: an ellipse tilted a little, as the playfield art draws it.
        const a = -Math.PI / 2 + (s.steps[i] / STEPS) * Math.PI * 2;
        const ex = Math.cos(a) * rx;
        const ey = Math.sin(a) * ry;
        const px = cx + ex * Math.cos(-0.12) - ey * Math.sin(-0.12);
        const py = cy + ex * Math.sin(-0.12) + ey * Math.cos(-0.12);
        const on = s.steps[i] === 0;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, px, py, planet.r * (on ? 4.5 : 2.6), planet.color, on ? 0.9 : 0.45);
        ctx.restore();
        const pg = ctx.createRadialGradient(px - planet.r * 0.4, py - planet.r * 0.4, 0.5, px, py, planet.r);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.45, planet.color);
        pg.addColorStop(1, '#1a1030');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(px, py, planet.r, 0, Math.PI * 2); ctx.fill();
      });
      if (s.conjunction > 0) label(ctx, `2X CONJUNCTION ${Math.ceil(s.conjunction)}`, cx, cy - 92, 10, '#ffe9b0', { glow: '#ffb000' });
      void t;
    },
    // The screenshot scenes' look at the rule mid-flight: four planets aligned, the fifth one step away.
    showcase() {
      Object.assign(st.signature, { steps: [0, 0, 1, 0, 0], flash: 0.6 });
      session.banner('PLANET ALIGNED', 'FOUR OF FIVE IN LINE', 'blue');
    },
    hud() {
      const s = st.signature;
      return { title: 'ORRERY ALIGNMENT', line: s.conjunction > 0 ? `2X CONJUNCTION · ${Math.ceil(s.conjunction)}s` : 'ALIGN ALL FIVE PLANETS AT THE TOP',
        letters: 'MVTMJ', lit: s.steps.filter((x) => x === 0).length, dots: s.steps.map((x) => x === 0) };
    },
  };
}
