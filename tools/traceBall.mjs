import { readFileSync } from 'node:fs';
import { createTableInPlay } from '../game/src/play/tableInPlay.js';
import { createAttractPlayer } from '../game/src/demo/attractModeAI.js';
import { seededRandom } from '../game/src/core/seededRandom.js';
import { mergeLayouts } from '../game/src/tables/tableLoader.js';
const r='game/src/tables/';
const layout=mergeLayouts(JSON.parse(readFileSync(r+'sharedLowerPlayfield.json')),JSON.parse(readFileSync(r+'abyssalLighthouse/layout.json')));
const sheet=JSON.parse(readFileSync(r+'abyssalLighthouse/missions.json'));
const rng=seededRandom(1);
const s=createTableInPlay({layout,sheet,rng,tableName:'x'});
const ai=createAttractPlayer(s,rng,0.9);
s.on('*',(p,n)=>{ if(!['flipperHit','score','flipperUp','flipperDown','spin'].includes(n)) console.log(s.time.toFixed(2),n,p.id??''); });
s.rules.start();
for(let i=0;i<120*30;i++){ ai.update(1/120); s.step(1/120); if(i%240==0) console.log('t',(i/120).toFixed(1), s.state.phase, s.balls.map(b=>`${b.state} ${b.x.toFixed(0)},${b.y.toFixed(0)} v${Math.hypot(b.vx,b.vy).toFixed(0)}`).join(' | ')); }
