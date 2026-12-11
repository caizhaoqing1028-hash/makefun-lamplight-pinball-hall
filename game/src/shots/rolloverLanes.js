// Rollover switches: the top lanes, the inlanes and the outlanes. Rolling over a top lane lights
// it; lighting all of a group completes it, and either flipper button shifts the lit lanes one
// step sideways (lane change), so a skilled player can steer the gaps under the falling ball.
export function buildRolloverLanes(session) {
  const lanes = [];
  const add = (def, kind) => {
    const lane = { id: def.id, group: def.group ?? kind, label: def.label ?? '', kind,
      x: def.x, y: def.y, r: def.r ?? 10, lit: false, flash: 0, inside: new Set() };
    lanes.push(lane);
  };
  for (const def of session.layout.lanes ?? []) add(def, 'top');
  for (const def of session.layout.inlanes ?? []) add(def, 'inlane');
  for (const def of session.layout.outlanes ?? []) add(def, 'outlane');
  const topLanes = lanes.filter((l) => l.kind === 'top');

  function sense(ball) {
    for (const lane of lanes) {
      const dx = ball.x - lane.x;
      const dy = ball.y - lane.y;
      const inside = dx * dx + dy * dy < lane.r * lane.r;
      if (inside && !lane.inside.has(ball.id)) {
        lane.inside.add(ball.id);
        lane.flash = 1;
        if (lane.kind === 'top') {
          const fresh = !lane.lit;
          lane.lit = true;
          session.emit('lane', { id: lane.id, fresh, x: lane.x, y: lane.y, ball });
          if (fresh && topLanes.every((l) => l.lit)) {
            session.emit('lanesComplete', { x: lane.x, y: lane.y });
            for (const l of topLanes) l.lit = false;
          }
        } else {
          session.emit(lane.kind, { id: lane.id, x: lane.x, y: lane.y, ball });
        }
      } else if (!inside && lane.inside.has(ball.id)) {
        lane.inside.delete(ball.id);
      }
    }
  }

  // Lane change: rotate the lit pattern of the top lanes left or right.
  function shift(direction) {
    if (topLanes.length < 2) return;
    const lit = topLanes.map((l) => l.lit);
    for (let i = 0; i < topLanes.length; i++) {
      const from = (i - direction + topLanes.length) % topLanes.length;
      topLanes[i].lit = lit[from];
    }
  }

  return {
    lanes, topLanes, sense, shift,
    update(dt) {
      for (const l of lanes) l.flash = Math.max(0, l.flash - dt * 2.5);
    },
  };
}
