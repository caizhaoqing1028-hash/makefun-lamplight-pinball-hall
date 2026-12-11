import { FONT_DIGITS } from './canvasKit.js';

// A 128 x 36 dot-matrix display, like the score screen above a real playfield: text is drawn
// into a tiny canvas and every lit pixel becomes a glowing amber dot.
const COLS = 128;
const ROWS = 36;

export function createDotMatrix(color = '#ff9a2e') {
  const lit = document.createElement('canvas');
  let grid = null;
  let gridDot = 0;
  function gridFor(dot) {
    if (grid && gridDot === dot) return grid;
    grid = document.createElement('canvas');
    grid.width = Math.ceil(COLS * dot) + 12;
    grid.height = Math.ceil(ROWS * dot) + 12;
    const g = grid.getContext('2d');
    g.fillStyle = '#100602';
    g.fillRect(0, 0, grid.width, grid.height);
    g.fillStyle = 'rgba(255,120,30,0.1)';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        g.beginPath();
        g.arc(6 + c * dot + dot / 2, 6 + r * dot + dot / 2, dot * 0.38, 0, Math.PI * 2);
        g.fill();
      }
    }
    gridDot = dot;
    return grid;
  }
  const src = document.createElement('canvas');
  src.width = COLS;
  src.height = ROWS;
  const sctx = src.getContext('2d', { willReadFrequently: true });
  return {
    // lines: text to show; painter, when given, draws its own picture into the 128 x 36 canvas.
    draw(ctx, x, y, dot, lines, painter = null) {
      sctx.fillStyle = '#000';
      sctx.fillRect(0, 0, COLS, ROWS);
      sctx.fillStyle = '#fff';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      if (painter) painter(sctx);
      for (const l of lines) {
        sctx.font = `bold ${l.size}px ${l.font ?? FONT_DIGITS}`;
        let w = sctx.measureText(l.text).width;
        if (w > COLS - 2) sctx.font = `bold ${Math.floor(l.size * (COLS - 2) / w)}px ${l.font ?? FONT_DIGITS}`;
        sctx.fillText(l.text, l.x ?? COLS / 2, l.y);
      }
      const data = sctx.getImageData(0, 0, COLS, ROWS).data;
      // The unlit dots never change: they are drawn once per dot size and copied in. The lit dots
      // go on their own layer, which is laid over the grid with a glow.
      const gridCanvas = gridFor(dot);
      lit.width = gridCanvas.width;
      lit.height = gridCanvas.height;
      const lctx = lit.getContext('2d');
      lctx.fillStyle = color;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = data[(r * COLS + c) * 4];
          if (v > 110) {
            lctx.globalAlpha = v / 255;
            lctx.fillRect(6 + c * dot + dot * 0.1, 6 + r * dot + dot * 0.1, dot * 0.8, dot * 0.8);
          }
        }
      }
      ctx.save();
      ctx.drawImage(gridCanvas, x - 6, y - 6);
      ctx.shadowColor = color;
      ctx.shadowBlur = 7;
      ctx.drawImage(lit, x - 6, y - 6);
      ctx.restore();
    },
  };
}
