import { createMissionLadder } from './missionLadder.js';
import { createVideoMode } from '../modes/dotMatrixVideoMode.js';
import { createMultiballLock } from './multiballLock.js';
import { createJackpots } from './jackpotAndSuperJackpot.js';
import { createSignature } from './tableSignatures.js';
import { createSkillShot } from './skillShot.js';
import { createRampCombos } from './rampCombos.js';
import { createPlayfieldMultiplier } from './playfieldMultiplier.js';
import { createBallSaveAndKickback } from './ballSaveAndKickback.js';
import { createExtraBall } from './extraBall.js';
import { createAddABall } from './addABall.js';
import { createMysteryAward } from './mysteryAward.js';
import { createTrophyCase } from './trophyCase.js';
import { createEndOfBallBonus } from './endOfBallBonus.js';
import { createScoring } from './scoring.js';

// The rule sheet of a table: what every switch scores, who gets the scoop when several rules
// want it, and the flow of a game (serve, play, drain, bonus, next ball, game over).
const SWITCH_VALUES = {
  bumper: 10000, sling: 1010, drop: 25000, standup: 15000, lane: 50000, spin: 5000,
  orbit: 150000, inlane: 5000, scoopKick: 0,
};

export function createTableRules(session, sheet) {
  const st = session.state;
  const scoring = createScoring(session);
  const rampIds = (session.layout.ramps ?? []).map((r) => r.id);
  const multiplier = createPlayfieldMultiplier(session);
  const skill = createSkillShot(session, scoring);
  const ladder = createMissionLadder(session, scoring, sheet.missions, sheet.wizard);
  const lock = createMultiballLock(session, scoring, sheet);
  const jackpots = createJackpots(session, scoring, rampIds);
  const combos = createRampCombos(session, scoring);
  const save = createBallSaveAndKickback(session, session.saveSeconds);
  const extra = createExtraBall(session, scoring);
  const addBall = createAddABall(session, scoring);
  const mystery = createMysteryAward(session, scoring);
  const video = createVideoMode(session, scoring, sheet.video);
  const bonus = createEndOfBallBonus(session);
  const signature = createSignature(session, scoring, sheet.signature);
  const listeners = [skill, ladder, lock, jackpots, combos, multiplier, save, extra, addBall, mystery, video, bonus];
  if (signature) listeners.push(signature);
  const trophies = createTrophyCase(session, session.layout.id);
  listeners.push(trophies);

  st.ballNumber = 1;
  st.ballsTotal = session.ballsPerGame;
  st.phase = 'plunger';
  st.rampValue = 250000;
  st.scoopValue = 300000;
  st.bumperLevel = 1;

  function baseScores(name, p) {
    if (name in SWITCH_VALUES && SWITCH_VALUES[name]) {
      let v = SWITCH_VALUES[name];
      if (name === 'bumper') v *= st.bumperLevel;
      if (name === 'lane' && p.fresh) v *= 2;
      if (name === 'standup' && p.fresh) v *= 3;
      scoring.add(v, p.x, p.y);
    }
    if (name === 'bumper' && st.counts.bumper > 0 && st.counts.bumper % 25 === 0 && st.bumperLevel < 5) {
      st.bumperLevel++;
      session.banner(`BUMPERS LEVEL ${st.bumperLevel}`, `${(10000 * st.bumperLevel).toLocaleString('en-US')} A HIT`, 'combo');
    }
    if (name === 'ramp') {
      scoring.add(st.rampValue, p.x, p.y, p.name);
      st.rampValue = Math.min(1000000, st.rampValue + 50000);
    }
    if (name === 'bankComplete') {
      scoring.add(500000 * p.completions, 250, 600, p.name);
      session.banner(p.name, 'BANK COMPLETE', 'gold');
    }
    if (name === 'lanesComplete') scoring.add(300000, p.x, p.y, 'LANES');
    if (name === 'standupsComplete') scoring.add(400000, 40, 570, 'TARGETS');
  }

  // The scoop goes to the most valuable rule that wants it.
  function scoop(p) {
    if (jackpots.scoopClaims()) return 1.0;
    if (addBall.scoopClaims()) return 0.9;
    if (extra.scoopClaims()) return 0.8;
    if (video.scoopClaims()) return 0.75;
    if (mystery.scoopClaims()) return 0.7;
    if (ladder.readyToStart()) { ladder.start(); return 0.6; }
    scoring.add(st.scoopValue, p.x, p.y, 'SCOOP');
    st.scoopValue += 100000;
    return 0;
  }

  session.onAny((name, p) => {
    if (st.phase === 'over') return undefined;
    if (name === 'ramp') {
      baseScores(name, p);
      for (const l of listeners) l.onEvent?.(name, p);
      return lock.rampVerdict(p);
    }
    if (name === 'scoop') {
      for (const l of listeners) l.onEvent?.(name, p);
      return scoop(p);
    }
    baseScores(name, p);
    for (const l of listeners) l.onEvent?.(name, p);
    return undefined;
  });

  function serveNextBall() {
    session.nudge.resetForNewBall();
    st.phase = 'plunger';
    st.multiplier = 1;
    session.trough.serve();
    skill.arm();
  }

  return {
    scoring, ladder, lock, jackpots, combos, multiplier, skill, save, extra, bonus, signature, video, trophies,
    start() {
      session.trough.serve();
      skill.arm();
      session.banner(session.tableName, 'BALL 1', 'title');
    },
    launched() {
      if (st.phase === 'plunger') {
        st.phase = 'play';
        save.startSave();
        skill.launched();
      }
    },
    sense(ball) {
      save.sense(ball);
    },
    // Balls left the playfield at the drain. While the saver is lit every drained ball is put
    // back, in multiball too; otherwise the ball ends only when the last one is gone.
    drained(count = 1) {
      if (st.phase !== 'play') return;
      if (save.trySave()) {
        session.trough.autoLaunch(count);
        return;
      }
      if (session.ballsInPlay() > 0 || session.trough.pending()) return;
      st.phase = 'bonus';
      st.mission.active = false;
      st.multiball = false;
      bonus.begin();
      session.emit('ballEnd', { tilted: st.tilted });
    },
    update(dt) {
      skill.update(dt, !!session.trough.ballOnPlunger() && st.phase === 'plunger');
      ladder.update(dt);
      combos.update(dt);
      multiplier.update(dt);
      save.update(dt);
      lock.update(dt);
      signature?.update(dt);
      st.scoreFactor = (signature?.scoreFactor?.() ?? 1) * mystery.scoreFactor();
      if (st.phase === 'bonus' && st.bonus) {
        st.bonus.t += dt;
        if (st.bonus.t > 3.4) {
          st.score += st.bonus.total;
          bonus.finish();
          if (st.extraBalls > 0) {
            st.extraBalls--;
            session.banner('SHOOT AGAIN', 'SAME PLAYER SHOOTS AGAIN', 'gold');
            serveNextBall();
          } else if (st.ballNumber >= st.ballsTotal) {
            st.phase = 'over';
            session.emit('gameOver', { score: st.score });
          } else {
            st.ballNumber++;
            session.banner(`BALL ${st.ballNumber}`, '', 'title');
            serveNextBall();
          }
        }
      }
    },
  };
}
