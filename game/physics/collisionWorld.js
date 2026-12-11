import { resolveContact, closestT, material } from './bounceAndFriction.js';

// The static and switchable solids of a table (rails, posts, bumpers, slings, targets) in a
// uniform grid, so each ball only tests the few shapes near it. Every shape may carry an onHit
// callback that turns contact into score, light and sound, and an `enabled` flag (drop targets).
export function createCollisionWorld(cellSize = 40) {
  const shapes = [];
  const grid = new Map();
  const key = (cx, cy) => cx * 4096 + cy;

  function insert(shape, minX, minY, maxX, maxY) {
    const pad = 16;
    const x0 = Math.floor((minX - pad) / cellSize);
    const x1 = Math.floor((maxX + pad) / cellSize);
    const y0 = Math.floor((minY - pad) / cellSize);
    const y1 = Math.floor((maxY + pad) / cellSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const k = key(cx, cy);
        let list = grid.get(k);
        if (!list) grid.set(k, (list = []));
        list.push(shape);
      }
    }
  }

  function addSegment(ax, ay, bx, by, opts = {}) {
    const s = { kind: 'seg', ax, ay, bx, by, r: opts.r ?? 3, mat: material(opts.mat), tag: opts.tag ?? 'wall',
      oneWay: opts.oneWay ?? null, onHit: opts.onHit ?? null, enabled: true, data: opts.data ?? null };
    shapes.push(s);
    insert(s, Math.min(ax, bx) - s.r, Math.min(ay, by) - s.r, Math.max(ax, bx) + s.r, Math.max(ay, by) + s.r);
    return s;
  }

  function addPolyline(pts, opts = {}) {
    const out = [];
    for (let i = 0; i + 1 < pts.length; i++) out.push(addSegment(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], opts));
    return out;
  }

  function addCircle(x, y, r, opts = {}) {
    const c = { kind: 'circle', x, y, r, mat: material(opts.mat), tag: opts.tag ?? 'post',
      onHit: opts.onHit ?? null, enabled: true, data: opts.data ?? null };
    shapes.push(c);
    insert(c, x - r, y - r, x + r, y + r);
    return c;
  }

  // Test one ball against every shape near it and resolve each overlap.
  function collideBall(ball) {
    const list = grid.get(key(Math.floor(ball.x / cellSize), Math.floor(ball.y / cellSize)));
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s.enabled) continue;
      let nx, ny, dist, reach;
      if (s.kind === 'seg') {
        const t = closestT(s.ax, s.ay, s.bx, s.by, ball.x, ball.y);
        const qx = s.ax + (s.bx - s.ax) * t;
        const qy = s.ay + (s.by - s.ay) * t;
        nx = ball.x - qx;
        ny = ball.y - qy;
        reach = s.r + ball.r;
        dist = Math.hypot(nx, ny);
        if (dist >= reach) continue;
        if (s.oneWay) {
          // A gate: solid only for a ball on its blocking side, moving into it.
          const side = (ball.x - s.ax) * s.oneWay[0] + (ball.y - s.ay) * s.oneWay[1];
          if (side < 0) continue;
          if (ball.vx * s.oneWay[0] + ball.vy * s.oneWay[1] > 0) continue;
        }
      } else {
        nx = ball.x - s.x;
        ny = ball.y - s.y;
        reach = s.r + ball.r;
        dist = Math.hypot(nx, ny);
        if (dist >= reach) continue;
      }
      if (dist < 1e-6) { nx = 0; ny = -1; dist = 1; }
      nx /= dist;
      ny /= dist;
      // A ball dead on top of a round post is balanced on a knife edge; a real one never stays.
      if (s.kind === 'circle' && ny < -0.995 && Math.abs(ball.vx) < 4) ball.vx += (ball.id % 2 ? 6 : -6);
      const speed = resolveContact(ball, nx, ny, reach - dist, s.mat);
      if (s.onHit) s.onHit(ball, nx, ny, speed, s);
    }
  }

  return { shapes, addSegment, addPolyline, addCircle, collideBall };
}
