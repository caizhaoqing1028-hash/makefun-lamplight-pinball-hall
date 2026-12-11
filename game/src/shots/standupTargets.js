// Standup targets: fixed faces that register a hit and light their insert. A set of them
// spells a word on the table; lighting every letter completes the set.
const MIN_HIT = 60;

export function buildStandupTargets(session) {
  const targets = [];
  for (const def of session.layout.standups ?? []) {
    const target = { id: def.id, label: def.label, a: def.a, b: def.b, lit: false, flash: 0 };
    session.world.addSegment(def.a[0], def.a[1], def.b[0], def.b[1], {
      r: 4, mat: 'target', tag: 'standup',
      onHit(ball, nx, ny, speed) {
        if (speed < MIN_HIT || target.flash > 0.7) return;
        target.flash = 1;
        const fresh = !target.lit;
        target.lit = true;
        session.emit('standup', { id: target.id, fresh, x: def.a[0], y: (def.a[1] + def.b[1]) / 2, ball });
        if (fresh && targets.every((t) => t.lit)) {
          session.emit('standupsComplete', {});
          for (const t of targets) t.lit = false;
        }
      },
    });
    targets.push(target);
  }
  return {
    targets,
    update(dt) {
      for (const t of targets) t.flash = Math.max(0, t.flash - dt * 3);
    },
  };
}
