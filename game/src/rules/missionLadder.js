// The mission ladder: each table has 13 missions climbed in order. When no mission is running the
// scoop is lit to START MISSION; shoot it and the next mission begins with its own timer. Hit the
// mission's shot the number of times it asks before the timer runs out: the mission pays out and
// the next one lights. Miss it and the scoop relights so you can try again. Every fourth mission
// lights an extra ball, and clearing the whole ladder starts the table's wizard mode.
export function createMissionLadder(session, scoring, missions, wizard) {
  const st = session.state;
  st.mission = { index: 0, active: false, progress: 0, time: 0, total: missions.length, done: 0, wizard: 0, failed: 0 };

  function current() {
    return missions[st.mission.index] ?? null;
  }

  function matches(m, name, p) {
    const shot = m.event === 'shot' && (name === 'ramp' || name === 'orbit');
    if (m.event !== name && !shot) return false;
    if (m.id && p.id !== m.id) return false;
    if (m.bank && p.bank !== m.bank) return false;
    return true;
  }

  function start() {
    const m = current();
    if (!m) return false;
    Object.assign(st.mission, { active: true, progress: 0, time: m.time });
    session.banner(`MISSION ${st.mission.index + 1}: ${m.name}`, m.desc, 'mission');
    session.emit('missionStart', { index: st.mission.index, mission: m });
    return true;
  }

  function complete() {
    const m = current();
    const pts = scoring.add(m.award, 250, 500, m.name);
    st.mission.active = false;
    st.mission.done++;
    st.mission.index++;
    session.banner('MISSION COMPLETE', `${m.name}  +${pts.toLocaleString('en-US')}`, 'gold');
    session.emit('missionComplete', { index: st.mission.index - 1, mission: m });
    if (st.mission.index % 4 === 0) session.emit('lightExtraBall', {});
    if (st.mission.index >= missions.length) {
      st.mission.wizard = wizard.seconds;
      session.banner(wizard.name, wizard.desc, 'wizard');
      session.emit('wizardStart', {});
    }
  }

  return {
    current,
    // The scoop starts the next mission when nothing else claims it.
    readyToStart() {
      return !st.mission.active && current() !== null && !st.multiball;
    },
    start,
    onEvent(name, p) {
      if (st.mission.wizard > 0 && ['ramp', 'orbit', 'scoop', 'bankComplete'].includes(name)) {
        scoring.add(wizard.shotValue, p.x ?? 250, p.y ?? 400, wizard.name);
        session.emit('award', { kind: 'wizard' });
        return;
      }
      if (!st.mission.active) return;
      const m = current();
      if (!matches(m, name, p)) return;
      st.mission.progress++;
      session.emit('missionProgress', { progress: st.mission.progress, count: m.count });
      if (st.mission.progress >= m.count) complete();
    },
    update(dt) {
      if (st.mission.wizard > 0) {
        st.mission.wizard -= dt;
        if (st.mission.wizard <= 0) {
          st.mission.wizard = 0;
          st.mission.index = 0;
          session.banner('WIZARD MODE OVER', 'THE LADDER STARTS AGAIN', 'mission');
        }
      }
      if (!st.mission.active || st.tilted) return;
      st.mission.time -= dt;
      if (st.mission.time <= 0) {
        st.mission.active = false;
        st.mission.failed++;
        session.banner('MISSION FAILED', 'SHOOT THE SCOOP TO TRY AGAIN', 'red');
        session.emit('missionFail', {});
      }
    },
  };
}
