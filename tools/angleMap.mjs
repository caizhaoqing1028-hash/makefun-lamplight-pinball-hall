// Angle map: fire a ball from each flipper's sweet spot at every angle and report the first
// shot it makes. Used to place ramps, orbits and the scoop where a flipper can aim at them.
import { readFileSync } from 'node:fs';
import { createTableInPlay } from '../game/play/tableInPlay.js';
import { seededRandom } from '../game/core/seededRandom.js';
import { mergeLayouts } from '../game/tables/tableLoader.js';
import { createBall } from '../game/ball/ballWithRealWeight.js';

const id = process.argv[2] ?? 'abyssalLighthouse';
const speed = Number(process.argv[3] ?? 2700);
const r = 'game/tables/';
const layout = mergeLayouts(JSON.parse(readFileSync(`${r}sharedLowerPlayfield.json`, 'utf8')), JSON.parse(readFileSync(`${r}${id}/layout.json`, 'utf8')));
const sheet = JSON.parse(readFileSync(`${r}${id}/missions.json`, 'utf8'));
const KEY = new Set(['ramp', 'orbit', 'scoop', 'bumper', 'drop', 'standup', 'lane', 'rampFail', 'drain']);
for (const [side, x0] of [['L', 185], ['R', 281]]) {
  const row = [];
  for (let deg = -40; deg <= 40; deg += 2.5) {
    const s = createTableInPlay({ layout, sheet, rng: seededRandom(1), tableName: id });
    s.state.phase = 'play';
    const ball = createBall(x0, 846);
    const a = deg * Math.PI / 180;
    ball.vx = Math.sin(a) * speed;
    ball.vy = -Math.cos(a) * speed;
    s.balls.push(ball);
    let first = null;
    s.on('*', (p, n) => { if (!first && KEY.has(n)) first = n + (p.id && n !== 'drop' ? ':' + p.id : ''); });
    for (let t = 0; t < 2.5 && !first; t += 1 / 120) s.step(1 / 120);
    row.push(`${deg}:${first ?? '-'}`);
  }
  console.log(side, row.join(' '));
}
