import { label } from './canvasKit.js';

// Sparks where the ball strikes something lively, and the score each award adds floating up
// from the spot that earned it. All in table units, drawn before the perspective warp.
export function createParticles() {
  const sparks = [];
  const popups = [];
  return {
    burst(x, y, color, n = 12, speed = 260) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.8);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.35, t: 0, color });
      }
      if (sparks.length > 400) sparks.splice(0, sparks.length - 400);
    },
    popup(x, y, text, color) {
      popups.push({ x, y, text, color, t: 0 });
      if (popups.length > 14) popups.shift();
    },
    update(dt) {
      for (const s of sparks) {
        s.t += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.92;
        s.vy *= 0.92;
      }
      for (const p of popups) p.t += dt;
      while (sparks.length && sparks[0].t > sparks[0].life) sparks.shift();
      for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].t > sparks[i].life) sparks.splice(i, 1);
      for (let i = popups.length - 1; i >= 0; i--) if (popups[i].t > 1.1) popups.splice(i, 1);
    },
    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sparks) {
        const k = 1 - s.t / s.life;
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = k;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
        ctx.stroke();
      }
      ctx.restore();
      for (const p of popups) {
        const k = Math.min(1, 2.2 - p.t * 2);
        ctx.save();
        ctx.globalAlpha = Math.max(0, k);
        label(ctx, p.text, p.x, p.y - p.t * 40, 13, p.color, { stroke: 'rgba(0,0,0,0.8)', strokeWidth: 3 });
        ctx.restore();
      }
    },
  };
}
