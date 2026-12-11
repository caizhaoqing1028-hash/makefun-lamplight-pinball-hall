// ABYSSAL LIGHTHOUSE's signature: the lamp's beam sweeps back and forth across the table's five
// big shots. The shot standing in the beam pays triple and lights a letter of B-E-A-M; spell the
// word and the keeper pays 5,000,000 and doubles the next jackpot. Timing a shot to the sweep is
// the skill: the beam moves on every 1.4 seconds.
const SHOTS = ['orbit:L', 'ramp:L', 'scoop', 'ramp:R', 'orbit:R'];
const STEP = 1.4;

export function createBeamSweep(session, scoring) {
  const st = session.state;
  const inserts = session.layout.inserts ?? [];
  const shots = SHOTS.filter((key) => inserts.some((i) => i.light === key));
  const aim = Object.fromEntries(shots.map((key) => {
    const ins = inserts.find((i) => i.light === key);
    return [key, [ins.x, ins.y]];
  }));
  const lamp = session.layout.lamp ?? [233, 312];
  st.signature = { name: 'BEAM SWEEP', at: 0, dir: 1, timer: STEP, letters: 0, strikes: 0, flash: 0 };

  function keyOf(name, p) {
    if (name === 'ramp') return `ramp:${p.id}`;
    if (name === 'orbit') return p.id;
    if (name === 'scoop') return 'scoop';
    return null;
  }

  return {
    onEvent(name, p) {
      const key = keyOf(name, p);
      if (!key || st.tilted) return;
      const s = st.signature;
      if (shots[s.at] !== key) return;
      s.strikes++;
      s.flash = 1;
      const pts = scoring.add(750000 * Math.min(4, 1 + s.letters), p.x ?? aim[key][0], p.y ?? aim[key][1], 'BEAM STRIKE');
      s.letters++;
      if (s.letters >= 4) {
        s.letters = 0;
        scoring.add(5000000, 233, 400, 'KEEPER OF THE BEAM');
        st.jackpot.value *= 2;
        session.banner('B-E-A-M!', 'KEEPER PAYS 5,000,000 · JACKPOT DOUBLED', 'gold');
      } else {
        session.banner('BEAM STRIKE', `+${pts.toLocaleString('en-US')} · ${'BEAM'.slice(0, s.letters)}`, 'gold');
      }
      session.emit('award', { kind: 'beam' });
    },
    update(dt) {
      const s = st.signature;
      s.flash = Math.max(0, s.flash - dt * 2);
      s.timer -= dt;
      if (s.timer <= 0 && shots.length > 1) {
        s.timer = STEP;
        if (s.at + s.dir < 0 || s.at + s.dir >= shots.length) s.dir = -s.dir;
        s.at += s.dir;
      }
    },
    // The beam itself, painted across the playfield from the lighthouse to the lit shot.
    // Drawn with the painter's helpers passed in, so the rules never depend on the renderer.
    drawPlayfield(ctx, t, { glow }) {
      const s = st.signature;
      const target = aim[shots[s.at]];
      if (!target) return;
      const [lx, ly] = lamp;
      const [tx, ty] = target;
      const a = Math.atan2(ty - ly, tx - lx);
      const len = Math.hypot(tx - lx, ty - ly) + 40;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(lx, ly);
      ctx.rotate(a);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, `rgba(255,236,170,${0.34 + s.flash * 0.36})`);
      g.addColorStop(1, 'rgba(255,236,170,0.05)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(len, -34);
      ctx.lineTo(len, 34);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, tx, ty, 40, '#ffe9a8', 0.55 + 0.25 * Math.sin(t * 10));
      glow(ctx, lx, ly, 30, '#fff4d0', 0.9);
      ctx.restore();
    },
    // The screenshot scenes' look at the rule mid-flight: three letters of B-E-A-M lit.
    showcase() {
      Object.assign(st.signature, { letters: 3, flash: 0.6 });
      session.banner('BEAM STRIKE', 'B-E-A LIT · ONE LETTER TO FULL BEAM', 'gold');
    },
    hud() {
      const s = st.signature;
      return { title: 'BEAM SWEEP', line: `LIT SHOT PAYS 3X · ${shots[s.at]?.toUpperCase().replace(':', ' ') ?? ''}`, letters: 'BEAM', lit: s.letters };
    },
  };
}
