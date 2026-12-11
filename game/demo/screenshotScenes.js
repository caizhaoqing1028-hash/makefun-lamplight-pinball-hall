import { createAttractPlayer } from './attractModeAI.js';
import { seededRandom } from '../core/seededRandom.js';

// Scripted scenes for the screenshots (?shot=<scene>&table=<id>&seed=<n>): each plays the real
// game with the attract-mode player for a fixed number of physics steps from a fixed seed, steers
// the rules into the moment the scene is about, then freezes the frame. Same URL, same picture.
const STEP = 1 / 120;

function run(app, seconds, ai) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    ai?.update(STEP);
    app.session.step(STEP);
    app.fx.update(STEP);
    app.t += STEP;
  }
}

// A running mission most of the way done, so the HUD's progress bar shows a shot being chased.
function showProgress(s) {
  const m = s.rules.ladder.current();
  if (s.state.mission.active && m) s.state.mission.progress = Math.max(s.state.mission.progress, Math.ceil(m.count * 0.7) - 1);
}

export async function stageScene(app, name, { openTable, showSelect, params, TABLES }) {
  const seed = Number(params.get('seed') ?? 3);
  const secs = Number(params.get('t') ?? 0);
  if (name === 'select') {
    if (params.get('mode') === 'challenge') { app.mode = 'challenge'; app.seed = seed; }
    await showSelect();
    for (let i = 0; i < 240; i++) {
      for (const p of app.previews) { p.ai.update(STEP); p.session.step(STEP); }
      app.t += STEP;
    }
    app.frozen = params.get('live') !== '1';
    return;
  }
  await openTable(app.sel, { seed });
  app.screen = 'play';
  const s = app.session;
  const st = s.state;
  s.rules.trophies.enabled = false;   // scripted scenes earn no trophies
  const ai = createAttractPlayer(s, seededRandom(seed + 99), 0.97);
  if (name === 'play') {
    run(app, secs || 8, ai);
  } else if (name === 'cover') {
    // Mid-game: five missions done and the sixth running, the playfield at 5X, then the third
    // lock starts multiball; both ramps pay jackpots and the scoop pays the super jackpot.
    st.ballNumber = 2;
    st.mission.index = 5; st.mission.done = 5;
    run(app, 2.5, ai);
    s.rules.ladder.start();
    s.rules.multiplier.raise(4);
    st.bonusX = 4;
    st.lock.locked = 2; st.lock.lit = true;
    s.rules.lock.startMultiball();
    run(app, secs || 5.5, ai);
    s.rules.signature?.showcase?.();
    showProgress(s);
    const [r0, r1] = s.layout.ramps;
    st.jackpot.lit = new Set([r0.id, r1.id]);
    st.jackpot.superLit = false;
    s.emit('ramp', { id: r0.id, name: r0.name, x: r0.path.at(-1)[0], y: r0.path.at(-1)[1], ball: s.balls[0] });
    s.emit('ramp', { id: r1.id, name: r1.name, x: r1.path.at(-1)[0], y: r1.path.at(-1)[1], ball: s.balls[0] });
    st.combo.count = 4; st.combo.timer = 3; st.combo.best = Math.max(st.combo.best, 4);
    if (st.mystery) st.mystery.spins = 31;
    const scoop = s.layout.scoops[0];
    s.emit('scoop', { id: scoop.id, x: scoop.x, y: scoop.y, ball: s.balls[0] });
    // The right flipper caught mid-snap on a ball, as the shot is played.
    const fr = s.flippers.find((f) => f.side === 'R');
    if (fr) {
      fr.pressed = true;
      fr.angle = fr.rest + (fr.up - fr.rest) * 0.55;
      fr.omega = fr.dir * 38;
      const free = s.balls.find((b) => b.state === 'play' && b.y < 800) ?? s.balls[0];
      if (free) {
        const tipX = fr.x + Math.cos(fr.angle) * fr.len * 0.62;
        const tipY = fr.y + Math.sin(fr.angle) * fr.len * 0.62;
        free.x = tipX - 4; free.y = tipY - 16; free.vx = -1500; free.vy = -2300; free.state = 'play';
        free.trail = [];
        // Its streak shows where it came from: down the right inlane onto the flipper.
        for (let k = 7; k >= 1; k--) free.trail.push(free.x + 7 * k, free.y - 15 * k);
      }
    }
    // Let the banners reach full size without playing on (a later shot would cover this one).
    for (const b of s.banners) b.t += 0.32;
    app.fx.update(0.3);
  } else if (name === 'mission') {
    st.ballNumber = 1;
    st.mission.index = 3; st.mission.done = 3;
    run(app, 2, ai);
    s.rules.ladder.start();
    run(app, secs || 6, ai);
  } else if (name === 'mode') {
    // The table's own rule in full cry: a mission running, the signature rule mid-flight, and on a
    // table with the ice cave magnet, the ball frozen in it as the avalanche starts.
    st.ballNumber = 2;
    st.mission.index = 6; st.mission.done = 6;
    run(app, 2, ai);
    s.rules.ladder.start();
    if (params.get('mb') === '1') {
      run(app, 1.5, ai);
      st.lock.locked = 2; st.lock.lit = true;
      s.rules.lock.startMultiball();
      for (const b of s.banners) b.t = 99;
    }
    run(app, secs || 6, ai);
    s.rules.signature?.showcase?.();
    showProgress(s);
    const m = s.magnet;
    const ball = s.balls.find((b) => b.state === 'play');
    if (m && ball) {
      Object.assign(ball, { x: m.x, y: m.y, vx: 0, vy: 0, state: 'held', trail: [] });
      m.held = ball; m.holdLeft = 1; m.rest = 0;
      st.signature.timer = 0;
      s.emit('magnetGrab', { x: m.x, y: m.y, ball });
      run(app, 0.25, null);
    }
    for (const b of s.banners) b.t += 0.32;
    app.fx.update(0.3);
  } else if (name === 'video') {
    // The video mode six seconds in: the table frozen, the catching game on the big display.
    st.ballNumber = 2;
    st.mission.index = 4; st.mission.done = 4;
    run(app, secs || 5, ai);
    st.video.lit = true;
    s.rules.video.scoopClaims();
    run(app, 6, ai);
    for (const b of s.banners) b.t = b.life;
  } else if (name === 'bonus') {
    st.ballNumber = 3;
    st.mission.index = 9; st.mission.done = 9;
    run(app, secs || 10, ai);
    st.counts.ramp += 9; st.counts.orbit += 6; st.counts.mission += 3;
    st.phase = 'play';
    st.save.timer = 0;
    st.save.grace = 0;
    st.bonusX = 3;
    for (const b of s.balls) b.state = 'gone';
    s.balls = [];
    s.rules.drained();
    run(app, 1.6, null);
  }
  app.frozen = params.get('live') !== '1';
  if (!app.frozen) app.ai = ai;
  void TABLES;
}
