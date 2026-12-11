// The table is painted flat into an offscreen canvas (500 x 1000 table units at RES pixels per
// unit), then laid onto the screen row by row with a true perspective: the far end of the table
// is narrower and its rows are closer together, as a player standing at the cabinet sees it.
export const RES = 1.4;

export function createPerspective(opts = {}) {
  const view = {
    centerX: opts.centerX ?? 640,
    bottomY: opts.bottomY ?? 714,
    topY: opts.topY ?? 6,
    nearScale: opts.nearScale ?? 1.04,   // screen px per table unit at the flipper end
    k: opts.k ?? 0.34,                   // how much narrower the far end is
  };
  view.C = (view.bottomY - view.topY) * (1 + view.k);
  return view;
}

// Table point -> screen point (and the local scale there).
export function toScreen(view, x, y) {
  const t = 1 - y / 1000;
  const u = (view.C * t) / (1 + view.k * t);
  const s = view.nearScale / (1 + view.k * t);
  return { x: view.centerX + (x - 250) * s, y: view.bottomY - u, s };
}

// Draw the flat table canvas onto the screen through the perspective, one screen row at a time.
export function warpTable(ctx, view, src) {
  const top = Math.ceil(view.topY);
  const bottom = Math.floor(view.bottomY);
  const sw = src.width;
  for (let sy = top; sy < bottom; sy++) {
    const u0 = view.bottomY - sy;
    const u1 = u0 - 1;
    const t0 = u0 / (view.C - view.k * u0);
    const t1 = Math.max(0, u1 / (view.C - view.k * u1));
    const y0 = (1 - t0) * 1000 * RES;
    const y1 = (1 - t1) * 1000 * RES;
    const s = view.nearScale / (1 + view.k * (t0 + t1) / 2);
    const w = 500 * s;
    ctx.drawImage(src, 0, y0, sw, Math.max(0.5, y1 - y0), view.centerX - w / 2, sy, w, 1.02);
  }
}

// The four corners of the table on screen, for the cabinet rails and glass.
export function tableOutline(view) {
  return [toScreen(view, 0, 0), toScreen(view, 500, 0), toScreen(view, 500, 1000), toScreen(view, 0, 1000)];
}
