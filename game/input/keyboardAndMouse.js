// Keyboard and mouse: flippers on Z/M, the arrow keys, the shift keys or the mouse buttons; the
// plunger on Space, Enter or Down; nudges on Q, P and Up; the magna-save on N or the middle mouse
// button. Everything else goes to the screens.
const LEFT = new Set(['KeyZ', 'ShiftLeft', 'ArrowLeft', 'ControlLeft']);
const RIGHT = new Set(['KeyM', 'Slash', 'ShiftRight', 'ArrowRight', 'ControlRight']);
const PLUNGE = new Set(['Space', 'Enter', 'ArrowDown', 'NumpadEnter']);

export function attachInput(target, handlers) {
  const down = new Set();
  window.addEventListener('keydown', (e) => {
    handlers.any?.();
    if (e.repeat) { if (LEFT.has(e.code) || RIGHT.has(e.code) || PLUNGE.has(e.code)) e.preventDefault(); return; }
    if (LEFT.has(e.code)) handlers.flipper('L', true);
    else if (RIGHT.has(e.code)) handlers.flipper('R', true);
    else if (PLUNGE.has(e.code)) handlers.plunger(true, e.code);
    else if (e.code === 'KeyN' || e.code === 'Period') handlers.magna?.(true);
    else if (e.code === 'KeyQ') handlers.nudge(-1, -0.3);
    else if (e.code === 'KeyP') handlers.nudge(1, -0.3);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') handlers.nudge(0, -1);
    handlers.key?.(e.code);
    down.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    down.delete(e.code);
    if (LEFT.has(e.code)) handlers.flipper('L', [...LEFT].some((k) => down.has(k)));
    else if (RIGHT.has(e.code)) handlers.flipper('R', [...RIGHT].some((k) => down.has(k)));
    else if (PLUNGE.has(e.code)) handlers.plunger(false, e.code);
    else if (e.code === 'KeyN' || e.code === 'Period') handlers.magna?.(false);
  });
  target.addEventListener('mousedown', (e) => {
    handlers.any?.();
    if (e.button === 0) handlers.flipper('L', true);
    if (e.button === 2) handlers.flipper('R', true);
    if (e.button === 1) { handlers.magna?.(true); e.preventDefault(); }
    handlers.click?.(e);
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) handlers.flipper('L', false);
    if (e.button === 2) handlers.flipper('R', false);
    if (e.button === 1) handlers.magna?.(false);
  });
  target.addEventListener('contextmenu', (e) => e.preventDefault());
}
