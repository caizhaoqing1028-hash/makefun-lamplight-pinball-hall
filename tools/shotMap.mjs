// Shot map: for each flipper, drop a ball onto the bat and flip after every delay from 0 to
// 0.5 s; report which shot each delay makes. Shows which targets a player can aim at.
import { readFileSync } from 'node:fs';
import { createTableInPlay } from '../game/play/tableInPlay.js';
import { seededRandom } from '../game/core/seededRandom.js';
import { mergeLayouts } from '../game/tables/tableLoader.js';
import { createBall } from '../game/ball/ballWithRealWeight.js';

const id = process.argv[2] ?? 'abyssalLighthouse';
const r = 'game/tables/';
const own = JSON.parse(readFileSync(`${r}${id}/layout.json`, 'utf8'));
const layout = mergeLayouts(JSON.parse(readFileSync(`${r}sharedLowerPlayfield.json`, 'utf8')), own);
const sheet = JSON.parse(readFileSync(`${r}${id}/missions.json`, 'utf8'));
const KEY = new Set(['ramp', 'orbit', 'scoop', 'bumper', 'drop', 'standup', 'lane', 'spin', 'rampFail', 'sling', 'outlane', 'drain']);
for (const side of ['L', 'R']) {
  const row = [];
  for (let d = 0.1; d <= 0.9; d += 0.025) {
    const s = createTableInPlay({ layout, sheet, rng: seededRandom(1), tableName: id });
    s.state.phase = 'play';
    const f = s.flippers.find((x) => x.side === side);
    const ball = createBall(side === 'L' ? f.x + 8 : f.x - 8, f.y - 40);
    s.balls.push(ball);
    let first = null;
    s.on('*', (p, n) => { if (!first && KEY.has(n) && n !== 'sling') first = n + (p.id && n !== 'drop' ? ':' + p.id : ''); });
    let t = 0;
    while (t < 3 && !first) {
      if (Math.abs(t - d) < 1e-6 || (t > d && t < d + 0.2)) s.setFlipper(side, true); else s.setFlipper(side, false);
      s.step(1 / 120); t += 1 / 120;
    }
    row.push(`${d.toFixed(2)}=${first ?? '-'}`);
  }
  console.log(side, row.join('  '));
}
