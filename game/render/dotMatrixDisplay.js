import { FONT_DIGITS } from './canvasKit.js';

// A 128 x 36 dot-matrix display, like the score screen above a real playfield: text is drawn
// into a tiny canvas and every lit pixel becomes a glowing amber dot.
const COLS = 128;
const ROWS = 36;

export function createDotMatrix(color = '#ff9a2e') {
  const src = document.createElement('canvas');
  src.width = COLS;
  src.height = ROWS;
  const sctx = src.getContext('2d', { willReadFrequently: true });
  return {
    draw(ctx, x, y, dot, lines) {
      sctx.fillStyle = '#000';
      sctx.fillRect(0, 0, COLS, ROWS);
      sctx.fillStyle = '#fff';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      for (const l of lines) {
        sctx.font = `bold ${l.size}px ${l.font ?? FONT_DIGITS}`;
        let w = sctx.measureText(l.text).width;
        if (w > COLS - 2) sctx.font = `bold ${Math.floor(l.size * (COLS - 2) / w)}px ${l.font ?? FONT_DIGITS}`;
        sctx.fillText(l.text, l.x ?? COLS / 2, l.y);
      }
      const data = sctx.getImageData(0, 0, COLS, ROWS).data;
      ctx.save();
      ctx.fillStyle = '#120802';
      ctx.fillRect(x - 6, y - 6, COLS * dot + 12, ROWS * dot + 12);
      ctx.fillStyle = 'rgba(255,120,30,0.10)';
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ctx.fillRect(x + c * dot, y + r * dot, dot - 0.8, dot - 0.8);
      ctx.fillStyle = color;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = data[(r * COLS + c) * 4];
          if (v > 110) {
            ctx.globalAlpha = v / 255;
            ctx.fillRect(x + c * dot, y + r * dot, dot - 0.6, dot - 0.6);
          }
        }
      }
      ctx.restore();
    },
  };
}
