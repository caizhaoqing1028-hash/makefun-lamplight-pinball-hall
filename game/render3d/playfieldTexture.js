import * as canvasKit from '../render/canvasKit.js';
import * as THREE from '../vendor/three.module.min.js';
import { RES } from '../render/perspectiveTable.js';
import { paintPlayfieldBase } from '../render/playfieldBase.js';
import { drawLanes, drawWhirlpool, drawMagnetPlate } from '../render/drawTableParts.js';
import { computeLights, drawInserts } from '../lights/insertLightsShowWhatIsLit.js';
import { giSpots, drawGeneralIllumination } from '../lights/generalIllumination.js';

// The printed playfield of the 3D table: the table's painting, its insert lamps, rollover lanes,
// the general illumination pools and the sparks, drawn each frame into a canvas that becomes the
// playfield's texture. A second, smaller canvas holds only what glows (lit inserts and lanes,
// sparks) and drives the surface's emissive light, so a lit insert shines even in a shadow.
export function createPlayfieldTexture(renderer, theme, layout, art = {}) {
  const pal = theme.palette;
  const base = paintPlayfieldBase(layout, theme, { playfield: art.playfield, skipParts: true });
  const canvas = document.createElement('canvas');
  canvas.width = base.width;
  canvas.height = base.height;
  const ctx = canvas.getContext('2d');
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = Math.round(base.width / 2);
  glowCanvas.height = Math.round(base.height / 2);
  const gctx = glowCanvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  // Repainted every frame, so it is uploaded as plain 8-bit colour (an sRGB texture format makes
  // the browser copy a canvas the slow way, about 13 ms a frame); the playfield's shader decodes it.
  map.colorSpace = THREE.NoColorSpace;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const glow = new THREE.CanvasTexture(glowCanvas);
  glow.colorSpace = THREE.NoColorSpace;
  const gi = giSpots(layout);

  return {
    map, glow,
    paint(session, fx, t, show) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(RES, 0, 0, RES, 0, 0);
      theme.paintLive?.(ctx, session, t);
      // The general illumination is real light in 3D; only a faint warmth is printed here.
      ctx.globalAlpha = 0.35;
      drawGeneralIllumination(ctx, gi, pal, session.state.tilted, t);
      ctx.globalAlpha = 1;
      const lights = computeLights(session, t);
      drawWhirlpool(ctx, session, pal);
      drawMagnetPlate(ctx, session);
      drawInserts(ctx, session, pal, lights, t, show);
      drawLanes(ctx, session, pal, t);
      session.rules.signature?.drawPlayfield?.(ctx, t, canvasKit);
      fx.draw(ctx);

      gctx.setTransform(1, 0, 0, 1, 0, 0);
      gctx.fillStyle = '#000';
      gctx.fillRect(0, 0, glowCanvas.width, glowCanvas.height);
      gctx.setTransform(RES / 2, 0, 0, RES / 2, 0, 0);
      drawInserts(gctx, session, pal, lights, t, show);
      drawLanes(gctx, session, pal, t);
      // Signature art and sparks are already printed on the map; they glow at half strength so a
      // busy moment lights the table without washing out its artwork.
      gctx.globalAlpha = 0.5;
      session.rules.signature?.drawPlayfield?.(gctx, t, canvasKit);
      fx.draw(gctx);
      gctx.globalAlpha = 1;
      map.needsUpdate = true;
      glow.needsUpdate = true;
      return lights;
    },
  };
}
