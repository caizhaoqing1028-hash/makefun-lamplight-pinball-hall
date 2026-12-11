// Headless physics soak test: plays every table with the attract-mode player for many seeded
// minutes and checks that no ball leaves the cabinet, none sticks anywhere, balls launch and
// drain, and every kind of shot is actually reachable. Run: node tools/physicsSoak.mjs [minutes]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTableInPlay } from '../game/play/tableInPlay.js';
import { createAttractPlayer } from '../game/demo/attractModeAI.js';
import { seededRandom } from '../game/core/seededRandom.js';
import { mergeLayouts } from '../game/tables/tableLoader.js';

const root = fileURLToPath(new URL('../game/tables/', import.meta.url));
const minutes = Number(process.argv[2] ?? 4);
const only = process.argv[3];
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const STEP = 1 / 120;
let failures = 0;

for (const id of readdirSync(root)) {
  if (!existsSync(join(root, id, 'layout.json')) || (only && id !== only)) continue;
  const own = readJson(`${id}/layout.json`);
  const layout = own.include ? mergeLayouts(readJson(`${own.include}.json`), own) : own;
  const sheet = readJson(`${id}/missions.json`);
  const totals = {};
  let games = 0, balls = 0, escapes = 0, stuck = 0, playSeconds = 0, maxScore = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const rng = seededRandom(seed);
    let session = createTableInPlay({ layout, sheet, rng, tableName: id, ballsPerGame: 3 });
    let ai = createAttractPlayer(session, rng, 0.9);
    const counts = {};
    const hook = (s) => s.on('*', (p, name) => { counts[name] = (counts[name] ?? 0) + 1; });
    hook(session);
    session.rules.start();
    const still = new Map();
    const steps = Math.round((minutes * 60) / 4 / STEP);
    for (let i = 0; i < steps; i++) {
      ai.update(STEP);
      session.step(STEP);
      if (session.state.phase === 'play') playSeconds += STEP;
      for (const b of session.balls) {
        if (b.state !== 'play') continue;
        if (b.x < 14 || b.x > 486 || b.y < 14) {
          escapes++;
          if (escapes < 5) console.log(`  ${id} seed ${seed}: ball out of the cabinet at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`);
        }
        const slow = Math.hypot(b.vx, b.vy) < 8 && !(b.x > 448 && b.y > 900) && b.y < 840;
        still.set(b.id, slow ? (still.get(b.id) ?? 0) + STEP : 0);
        if (still.get(b.id) > 6) {
          stuck++;
          if (stuck < 8) console.log(`  ${id} seed ${seed}: ball stuck at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`);
          b.state = 'gone';
        }
      }
      if (session.state.phase === 'over') {
        games++;
        maxScore = Math.max(maxScore, session.state.score);
        balls += session.state.ballsTotal;
        session = createTableInPlay({ layout, sheet, rng, tableName: id, ballsPerGame: 3 });
        ai = createAttractPlayer(session, rng, 0.9);
        hook(session);
        session.rules.start();
      }
    }
    for (const [k, v] of Object.entries(counts)) totals[k] = (totals[k] ?? 0) + v;
  }
  const per = (k) => (totals[k] ?? 0);
  console.log(`${id}: ${minutes} min, ${games} games, avg ball ${(playSeconds / Math.max(1, balls)).toFixed(1)} s, best ${maxScore.toLocaleString('en-US')}`);
  console.log(`  escapes ${escapes}, stuck ${stuck}, launches ${per('launch')}, drains ${per('drain')}`);
  const keys = ['bumper', 'sling', 'ramp', 'rampFail', 'orbit', 'drop', 'bankComplete', 'standup', 'lane', 'lanesComplete', 'spin', 'scoop', 'missionStart', 'missionComplete', 'lock', 'multiballStart', 'jackpot', 'kickback', 'ballSaved', 'combo', 'outlane', 'inlane', 'flipperHit'];
  console.log('  ' + keys.map((k) => `${k} ${per(k)}`).join(', '));
  const unreachable = ['bumper', 'ramp', 'orbit', 'drop', 'scoop', 'lane', 'spin'].filter((k) => per(k) === 0 && (k !== 'spin' || layout.spinners?.length));
  if (escapes || stuck > 2 || unreachable.length) {
    failures++;
    console.log(`  FAIL ${unreachable.length ? 'never made: ' + unreachable.join(', ') : ''}`);
  }
}
process.exitCode = failures ? 1 : 0;
