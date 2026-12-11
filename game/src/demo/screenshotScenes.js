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
    const [r0, r1] = s.layout.ramps;
    s.emit('ramp', { id: r0.id, name: r0.name, x: r0.path.at(-1)[0], y: r0.path.at(-1)[1], ball: s.balls[0] });
    s.emit('ramp', { id: r1.id, name: r1.name, x: r1.path.at(-1)[0], y: r1.path.at(-1)[1], ball: s.balls[0] });
    st.combo.count = 4; st.combo.timer = 3;
    const scoop = s.layout.scoops[0];
    s.emit('scoop', { id: scoop.id, x: scoop.x, y: scoop.y, ball: s.balls[0] });
    run(app, 0.35, ai);
  } else if (name === 'mission') {
    st.ballNumber = 1;
    st.mission.index = 3; st.mission.done = 3;
    run(app, 2, ai);
    s.rules.ladder.start();
    run(app, secs || 6, ai);
  } else if (name === 'bonus') {
    st.ballNumber = 3;
    st.mission.index = 9; st.mission.done = 9;
    run(app, secs || 10, ai);
    st.counts.ramp += 9; st.counts.orbit += 6; st.counts.mission += 3;
    st.phase = 'play';
    for (const b of s.balls) b.state = 'gone';
    s.balls = [];
    s.rules.drained();
    run(app, 1.6, null);
  }
  app.frozen = params.get('live') !== '1';
  if (!app.frozen) app.ai = ai;
  void TABLES;
}
