// Ball save and kickback: for the first seconds of each ball (and of a multiball) a drained ball
// is put back at the plunger. The left outlane's kickback, while lit, fires a ball that falls in
// straight back up the table; it relights by completing the top lanes or the standup set.
const KICK_SPEED = 2050;

export function createBallSaveAndKickback(session, saveSeconds) {
  const st = session.state;
  st.save = { timer: 0, grace: 0 };
  st.kickbackLit = true;
  const kb = session.layout.kickback;
  let kickCooldown = 0;

  return {
    startSave(seconds = saveSeconds) {
      st.save.timer = Math.max(st.save.timer, seconds);
    },
    // Called when a ball drains: true if the saver took it.
    trySave() {
      if (st.tilted) return false;
      if (st.save.timer > 0 || st.save.grace > 0) {
        session.banner('BALL SAVED', 'DON’T MOVE', 'blue');
        session.emit('ballSaved', {});
        return true;
      }
      return false;
    },
    sense(ball) {
      if (!kb || kickCooldown > 0) return;
      const dx = ball.x - kb.x;
      const dy = ball.y - kb.y;
      if (dx * dx + dy * dy > kb.r * kb.r) return;
      if (!st.kickbackLit || st.tilted) return;
      ball.vx = 30;
      ball.vy = -KICK_SPEED;
      st.kickbackLit = false;
      kickCooldown = 0.5;
      session.banner('KICKBACK', 'RELIGHT AT THE TOP LANES', 'blue');
      session.emit('kickback', { x: kb.x, y: kb.y });
    },
    onEvent(name) {
      if ((name === 'lanesComplete' || name === 'standupsComplete') && !st.kickbackLit) {
        st.kickbackLit = true;
        session.banner('KICKBACK IS LIT', '', 'blue');
      }
      if (name === 'multiballStart') this.startSave(session.multiballSaveSeconds);
    },
    update(dt) {
      // The saver's light goes out at zero, but a ball already rolling into the drain is still saved.
      if (st.save.timer > 0) {
        st.save.timer -= dt;
        if (st.save.timer <= 0) st.save.grace = 1.5;
      } else if (st.save.grace > 0) st.save.grace -= dt;
      kickCooldown = Math.max(0, kickCooldown - dt);
    },
  };
}
