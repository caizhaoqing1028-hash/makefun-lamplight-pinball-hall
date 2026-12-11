import { flipperTip } from '../flippers/flipperSnap.js';

// The attract-mode player: it watches each ball coming down at the flippers and flips when the
// ball reaches the sweet spot of the bat, sometimes cradling first and aiming the next shot.
// It also plunges new balls with a varied pull. It plays the demo behind the table menu and
// drives the scripted scenes used for screenshots.
export function createAttractPlayer(session, rng, skill = 0.85) {
  const hold = { L: 0, R: 0 };
  const cradle = { L: 0, R: 0 };
  let plungeIn = 0.6 + rng() * 0.8;
  let pulling = false;
  let pullFor = 0.45;

  return {
    update(dt) {
      const trough = session.trough;
      if (trough.ballOnPlunger()) {
        plungeIn -= dt;
        if (!pulling && plungeIn < pullFor) { trough.setPulling(true); pulling = true; }
        if (pulling && plungeIn <= 0) {
          trough.setPulling(false);
          pulling = false;
          plungeIn = 0.6 + rng() * 0.8;
          pullFor = 0.2 + rng() * 0.75;   // a soft plunge for the skill shot, a hard one for the orbit
        }
      }
      // In video mode it steers the catcher under the lowest treasure and away from hazards.
      const v = session.state.video;
      if (v?.active) {
        const good = v.items.filter((it) => it.good && it.y < 32).sort((a, b) => b.y - a.y)[0];
        const target = good ? good.x : 64;
        session.setFlipper('L', target < v.catcherX - 3 && rng() < skill + 0.05);
        session.setFlipper('R', target > v.catcherX + 3 && rng() < skill + 0.05);
        return;
      }
      // The magna-save: hold it while a ball falls into the right outlane, let go once it is caught.
      const mg = session.magnaSave;
      if (mg) {
        const falling = session.balls.some((b) => b.state === 'play' && b.x > 408 && b.x < 448 && b.y > 640 && b.y < 760 && b.vy > 0);
        const want = mg.held ? mg.holdFor < 0.5 : falling && session.state.magna.charges > 0 && rng() < skill + 0.1;
        if (want !== mg.on) session.setMagnaSave(want);
      }
      for (const f of session.flippers) {
        const side = f.side;
        if (hold[side] > 0) {
          hold[side] -= dt;
          if (hold[side] <= 0) session.setFlipper(side, false);
          continue;
        }
        const [tx, ty] = flipperTip(f);
        let want = false;
        for (const b of session.balls) {
          if (b.state !== 'play') continue;
          const minX = Math.min(f.x, tx) - 10;
          const maxX = Math.max(f.x, tx) + 10;
          if (b.x < minX || b.x > maxX || b.y < f.y - 70 || b.y > f.y + 45) continue;
          const t = (b.x - f.x) / (tx - f.x);
          const sweet = t > 0.25 && t < 0.95;
          const slow = Math.hypot(b.vx, b.vy) < 120;
          if (slow) {
            // Cradled: wait a moment, then shoot.
            cradle[side] += dt;
            if (cradle[side] > 0.4 + rng() * 1.2) { want = true; cradle[side] = 0; }
          } else if (b.vy > 0 && sweet && b.y > f.y - 34 && rng() < skill) {
            want = true;
          }
        }
        if (want) {
          session.setFlipper(side, true);
          hold[side] = 0.16 + rng() * 0.12;
        }
      }
    },
  };
}
