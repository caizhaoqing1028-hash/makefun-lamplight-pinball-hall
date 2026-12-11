import { createFlipper, stepFlipper, collideFlipper, setFlipperButton } from '../flippers/flipperSnap.js';
import { stepBallWeight, collideBalls, recordTrail } from '../ball/ballWithRealWeight.js';
import { buildRamps } from '../shots/rampsThatScore.js';
import { buildBumpers } from '../shots/bumpersThatScore.js';
import { createTableRules } from '../rules/tableRules.js';
import { createNudgeAndTilt } from '../feel/nudgeAndTilt.js';
import { buildSlingshots } from '../shots/slingshotsKick.js';
import { buildDropTargetBanks } from '../shots/dropTargetBanks.js';
import { buildStandupTargets } from '../shots/standupTargets.js';
import { buildRolloverLanes } from '../shots/rolloverLanes.js';
import { buildSpinners } from '../shots/spinnerSpins.js';
import { buildOrbits } from '../shots/orbitsAndLoops.js';
import { buildScoops } from '../shots/scoopsAndSaucers.js';
import { buildWhirlpool } from '../shots/whirlpoolDisc.js';
import { buildMagnet } from '../shots/iceCaveMagnet.js';
import { buildMagnaSave } from '../shots/magnaSave.js';
import { createPlungerAndTrough } from '../ball/plungerAndBallTrough.js';
import { createCollisionWorld } from '../physics/collisionWorld.js';
import { TUNING } from '../feel/tableTuning.js';

// One table being played: it builds the solids and switches from the table's layout, runs the
// fixed-step physics (every step split into substeps), routes every switch to the rule sheet and
// keeps the banners the screen shows. Everything the renderer and HUD draw is read from here.
export function createTableInPlay({ layout, sheet, rng, tableName, ballsPerGame = TUNING.BALLS_PER_GAME, demo = false }) {
  const listeners = [];
  const anyListeners = [];
  const session = {
    layout, rng, tableName, sheet, demo,
    state: { score: 0 },
    balls: [],
    banners: [],
    time: 0,
    holdScoops: false,
    ballsPerGame,
    saveSeconds: TUNING.BALL_SAVE_SECONDS,
    multiballSaveSeconds: TUNING.MULTIBALL_SAVE_SECONDS,
    on(name, fn) { listeners.push([name, fn]); },
    onAny(fn) { anyListeners.push(fn); },
    // Rules answer some events (a ramp may lock its ball, a scoop may hold longer): the first
    // answer that is not undefined is returned to the switch that asked.
    emit(name, payload = {}) {
      let answer;
      for (const fn of anyListeners) {
        const r = fn(name, payload);
        if (answer === undefined && r !== undefined) answer = r;
      }
      for (const [n, fn] of listeners) if (n === name || n === '*') fn(payload, name);
      return answer;
    },
    banner(title, sub = '', tone = 'gold') {
      session.banners.push({ title, sub, tone, t: 0, life: 2.4 });
      if (session.banners.length > 3) session.banners.shift();
    },
    ballsInPlay() {
      return session.balls.filter((b) => b.state === 'play' || b.state === 'ramp' || b.state === 'held').length;
    },
  };

  session.world = createCollisionWorld();
  buildWalls(session);
  session.flippers = (layout.flippers ?? []).map((d) => createFlipper(d, { up: TUNING.FLIPPER_UP_SPEED, down: TUNING.FLIPPER_DOWN_SPEED }));
  session.shots = {
    ramps: buildRamps(session, TUNING.GRAVITY),
    bumpers: buildBumpers(session),
    slings: buildSlingshots(session),
    drops: buildDropTargetBanks(session),
    standups: buildStandupTargets(session),
    lanes: buildRolloverLanes(session),
    spinners: buildSpinners(session),
    orbits: buildOrbits(session),
    scoops: buildScoops(session),
  };
  // Fields that act on a ball every substep while it rolls through them (a spinning disc, a magnet).
  session.fields = [buildWhirlpool(session), buildMagnet(session), buildMagnaSave(session)].filter(Boolean);
  for (const f of session.fields) session.shots[f.kind ?? `field${session.fields.indexOf(f)}`] = f;
  session.trough = createPlungerAndTrough(session);
  session.nudge = createNudgeAndTilt(session);
  session.rules = createTableRules(session, sheet);

  session.on('launch', () => session.rules.launched());

  const sensing = [session.shots.ramps, session.shots.spinners, session.shots.orbits];
  let acc = 0;

  function substep(h) {
    for (const f of session.flippers) stepFlipper(f, h);
    const force = session.nudge.current();
    for (const ball of session.balls) {
      if (ball.state === 'ramp') { session.shots.ramps.stepRider(ball, h); continue; }
      if (ball.state !== 'play') continue;
      const px = ball.x;
      const py = ball.y;
      stepBallWeight(ball, h, force, TUNING);
      for (const field of session.fields) field.apply(ball, h);
      session.world.collideBall(ball);
      for (const f of session.flippers) {
        const hit = collideFlipper(f, ball);
        if (hit > 200) session.emit('flipperHit', { side: f.side, speed: hit, x: ball.x, y: ball.y });
      }
      for (const s of sensing) {
        if (ball.state !== 'play') break;
        s.sense(ball, px, py);
      }
      if (ball.state === 'play') session.shots.lanes.sense(ball);
      if (ball.state === 'play') session.shots.scoops.sense(ball);
      if (ball.state === 'play') session.rules.sense(ball);
    }
    const live = session.balls;
    for (let i = 0; i < live.length; i++) {
      if (live[i].state !== 'play') continue;
      for (let j = i + 1; j < live.length; j++) {
        if (live[j].state !== 'play') continue;
        const hit = collideBalls(live[i], live[j]);
        if (hit > 250) session.emit('ballClack', { speed: hit, x: live[i].x, y: live[i].y });
      }
    }
  }

  function fixedStep(h) {
    const sub = h / TUNING.SUBSTEPS;
    for (let k = 0; k < TUNING.SUBSTEPS; k++) substep(sub);
    for (const shot of Object.values(session.shots)) shot.update(h);
    session.trough.update(h);
    session.nudge.update(h);
    session.rules.update(h);
    for (const ball of session.balls) {
      ball.age += h;
      if (ball.state === 'play' || ball.state === 'ramp') recordTrail(ball);
      if (ball.state === 'play' && ball.y > layout.drainY) {
        ball.state = 'gone';
        session.emit('drain', { x: ball.x, ball });
      }
      // A ball wedged off the table by an impossible overlap is returned as a drain.
      if (ball.state === 'play' && (ball.x < 0 || ball.x > 500 || ball.y < -20 || Number.isNaN(ball.x))) {
        ball.state = 'gone';
        session.emit('drain', { x: 250, ball });
      }
    }
    const drainedNow = session.balls.filter((b) => b.state === 'gone').length;
    session.balls = session.balls.filter((b) => b.state !== 'gone' && b.state !== 'locked');
    if (drainedNow > 0) session.rules.drained(drainedNow);
    for (const b of session.banners) b.t += h;
    session.banners = session.banners.filter((b) => b.t < b.life);
    session.time += h;
  }

  session.step = function step(dt) {
    // While the video mode runs on the display the table stands still, the ball held in the scoop.
    if (session.state.video?.active) {
      session.rules.video.tick(Math.min(dt, 0.1));
      return;
    }
    acc += Math.min(dt, 0.1);
    while (acc >= TUNING.STEP) {
      acc -= TUNING.STEP;
      fixedStep(TUNING.STEP);
    }
  };
  session.setMagnaSave = function setMagnaSave(down) {
    session.shots.magnaSave?.setButton(down);
  };
  session.setFlipper = function setFlipper(side, down) {
    if (session.state.video?.active) {
      session.rules.video.steer(side, down);
      return;
    }
    for (const f of session.flippers) {
      if (f.side !== side) continue;
      const was = f.pressed;
      setFlipperButton(f, down);
      if (f.pressed && !was) {
        session.emit('flipperUp', { side });
        session.shots.lanes.shift(side === 'L' ? -1 : 1);
      }
      if (!f.pressed && was) session.emit('flipperDown', { side });
    }
  };
  return session;
}

// Rails, posts and one-way gates straight from the layout data (arcs become short segments).
function buildWalls(session) {
  const { layout, world } = session;
  for (const w of layout.walls ?? []) {
    world.addPolyline(wallPoints(w), { r: w.r ?? 4, mat: w.mat ?? 'metal' });
  }
  for (const g of layout.oneWay ?? []) {
    world.addSegment(g.a[0], g.a[1], g.b[0], g.b[1], { r: 3, mat: 'metal', oneWay: g.n });
  }
  for (const p of layout.posts ?? []) world.addCircle(p.x, p.y, p.r, { mat: 'post' });
}

export function wallPoints(w) {
  if (w.pts) return w.pts;
  const [cx, cy, R, a0, a1] = w.arc;
  const n = w.seg ?? 16;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + (a1 - a0) * (i / n)) * Math.PI / 180;
    pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  return pts;
}
