// Plunge map: launch a ball at every plunger strength and report what it hits first, so the
// skill shot lanes and the orbit are both reachable from the plunger.
import { readFileSync } from 'node:fs';
import { createTableInPlay } from '../game/play/tableInPlay.js';
import { seededRandom } from '../game/core/seededRandom.js';
import { mergeLayouts } from '../game/tables/tableLoader.js';

const id = process.argv[2] ?? 'abyssalLighthouse';
const r = 'game/tables/';
const layout = mergeLayouts(JSON.parse(readFileSync(`${r}sharedLowerPlayfield.json`, 'utf8')), JSON.parse(readFileSync(`${r}${id}/layout.json`, 'utf8')));
const sheet = JSON.parse(readFileSync(`${r}${id}/missions.json`, 'utf8'));
const row = [];
for (let k = Number(process.argv[3] ?? 0); k <= Number(process.argv[4] ?? 1) + 1e-6; k += Number(process.argv[5] ?? 0.05)) {
  const s = createTableInPlay({ layout, sheet, rng: seededRandom(1), tableName: id });
  s.rules.start();
  for (let i = 0; i < 30; i++) s.step(1 / 120);
  const seen = [];
  s.on('*', (p, n) => { if (['lane', 'bumper', 'orbit', 'spin', 'outlane', 'inlane', 'drain', 'ramp', 'drop', 'standup', 'scoop', 'sling'].includes(n) && seen.length < 4 && seen.at(-1) !== n) seen.push(n + (p.id && n !== 'drop' ? ':' + p.id : '')); });
  s.trough.state.pull = k; s.trough.state.pulling = true; s.trough.setPulling(false);
  for (let t = 0; t < 4; t += 1 / 120) s.step(1 / 120);
  row.push(`${k.toFixed(2)}: ${seen.join(' > ')}`);
}
console.log(row.join('\n'));
