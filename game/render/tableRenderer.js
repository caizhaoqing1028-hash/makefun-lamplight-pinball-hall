import { RES, createPerspective, warpTable, toScreen, tableOutline } from './perspectiveTable.js';
import { paintPlayfieldBase } from './playfieldBase.js';
import { drawBumpers, drawDropTargets, drawStandups, drawSpinners, drawLanes, drawSlingRubbers, drawPlunger, drawWhirlpool, drawMagnetPlate } from './drawTableParts.js';
import { drawRamps, drawRampShadows } from './drawRamps.js';
import { drawFlipper, drawBall } from './drawFlippersAndBall.js';
import { computeLights, drawInserts } from '../lights/insertLightsShowWhatIsLit.js';
import { giSpots, drawGeneralIllumination, drawFlashers } from '../lights/generalIllumination.js';
import { withAlpha } from './canvasKit.js';

// Composes one frame of the table: cached base, inserts, parts, flippers, balls, ramps, sparks,
// all flat in table units; then warps it through the perspective onto the screen and adds the
// cabinet's side rails and the glass.
export function createTableRenderer(theme, layout, art = {}) {
  const flat = document.createElement('canvas');
  flat.width = Math.round(500 * RES);
  flat.height = Math.round(1000 * RES);
  const fctx = flat.getContext('2d');
  const base = paintPlayfieldBase(layout, theme, art);
  const view = createPerspective();
  const gi = giSpots(layout);

  function drawFlat(session, fx, t, show) {
    const pal = theme.palette;
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.drawImage(base, 0, 0);
    fctx.setTransform(RES, 0, 0, RES, 0, 0);
    theme.paintLive?.(fctx, session, t);
    drawGeneralIllumination(fctx, gi, pal, session.state.tilted, t);
    const lights = computeLights(session, t);
    drawWhirlpool(fctx, session, pal);
    drawMagnetPlate(fctx, session);
    drawInserts(fctx, session, pal, lights, t, show);
    drawLanes(fctx, session, pal, t);
    session.rules.signature?.drawPlayfield?.(fctx, t);
    drawDropTargets(fctx, session, pal);
    drawStandups(fctx, session, pal);
    drawSpinners(fctx, session, pal);
    drawSlingRubbers(fctx, session, pal);
    drawPlunger(fctx, session, pal);
    if (!art.hardware) drawRampShadows(fctx, session);
    for (const b of session.balls) if (b.state !== 'ramp') drawBall(fctx, b, pal);
    drawBumpers(fctx, session, pal, t, !!art.hardware);
    for (const f of session.flippers) drawFlipper(fctx, f, pal);
    drawRamps(fctx, session, lights, t, art.ramps);
    for (const b of session.balls) if (b.state === 'ramp') drawBall(fctx, b, pal);
    drawFlashers(fctx, pal, show, t);
    fx.draw(fctx);
  }

  return {
    view,
    draw(ctx, session, fx, t, shake, show = 0, at = view) {
      drawFlat(session, fx, t, show);
      ctx.save();
      ctx.translate(shake.x, shake.y);
      drawCabinet(ctx, at, theme.palette);
      warpTable(ctx, at, flat);
      drawGlass(ctx, at);
      ctx.restore();
    },
    toScreen: (x, y) => toScreen(view, x, y),
  };
}

function drawCabinet(ctx, view, pal) {
  const [tl, tr, br, bl] = tableOutline(view);
  ctx.save();
  // Side rails of the cabinet, dark wood with a lit edge.
  ctx.fillStyle = pal.cabinetDark;
  ctx.beginPath();
  ctx.moveTo(tl.x - 26, tl.y - 6); ctx.lineTo(tr.x + 26, tr.y - 6); ctx.lineTo(br.x + 34, br.y + 6); ctx.lineTo(bl.x - 34, bl.y + 6);
  ctx.closePath();
  ctx.fill();
  const edge = ctx.createLinearGradient(bl.x - 34, 0, br.x + 34, 0);
  edge.addColorStop(0, withAlpha(pal.glow, 0.0));
  edge.addColorStop(0.04, withAlpha(pal.glow, 0.5));
  edge.addColorStop(0.08, withAlpha(pal.glow, 0.0));
  edge.addColorStop(0.92, withAlpha(pal.glow, 0.0));
  edge.addColorStop(0.96, withAlpha(pal.glow, 0.5));
  edge.addColorStop(1, withAlpha(pal.glow, 0.0));
  ctx.fillStyle = edge;
  ctx.fill();
  ctx.restore();
}

// The playfield glass: a faint sheen across the far end of the table.
function drawGlass(ctx, view) {
  const [tl, tr, br, bl] = tableOutline(view);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y); ctx.closePath();
  ctx.clip();
  const g = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
  g.addColorStop(0, 'rgba(255,255,255,0.07)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.66, 'rgba(255,255,255,0.035)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}
