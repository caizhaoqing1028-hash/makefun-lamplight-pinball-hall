import { flipperTip } from '../flippers/flipperSnap.js';
import { glow, mix } from './canvasKit.js';

// Flippers: a tapered bat with a coloured rubber ring and a steel pivot cap; the bat flares
// briefly when it snaps against its top stop.
export function drawFlipper(ctx, f, pal) {
  const [tx, ty] = flipperTip(f);
  const a = f.angle;
  // A swing trail: the arc the bat swept in the last moment, so a snap reads even in a still.
  if (f.omega !== 0) {
    const sweep = -f.omega * 0.028;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.arc(f.x, f.y, f.len + f.rt, Math.min(a, a + sweep), Math.max(a, a + sweep));
    ctx.closePath();
    const g = ctx.createRadialGradient(f.x, f.y, f.len * 0.3, f.x, f.y, f.len + f.rt);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(255,240,200,${f.pressed ? 0.35 : 0.15})`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  const bat = () => {
    ctx.beginPath();
    ctx.moveTo(f.x + nx * f.rb, f.y + ny * f.rb);
    ctx.lineTo(tx + nx * f.rt, ty + ny * f.rt);
    ctx.arc(tx, ty, f.rt, a + Math.PI / 2, a - Math.PI / 2, true);
    ctx.lineTo(f.x - nx * f.rb, f.y - ny * f.rb);
    ctx.arc(f.x, f.y, f.rb, a - Math.PI / 2, a + Math.PI / 2, true);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(3, 5);
  bat();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.restore();
  bat();
  ctx.fillStyle = pal.rubber;
  ctx.fill();
  ctx.save();
  ctx.translate(nx * 0.0, ny * 0.0);
  const g = ctx.createLinearGradient(f.x - nx * f.rb, f.y - ny * f.rb, f.x + nx * f.rb, f.y + ny * f.rb);
  g.addColorStop(0, mix(pal.flipper, '#ffffff', 0.5));
  g.addColorStop(0.5, pal.flipper);
  g.addColorStop(1, mix(pal.flipper, '#000000', 0.35));
  ctx.beginPath();
  const inset = 2.6;
  ctx.moveTo(f.x + nx * (f.rb - inset), f.y + ny * (f.rb - inset));
  ctx.lineTo(tx + nx * (f.rt - inset), ty + ny * (f.rt - inset));
  ctx.arc(tx, ty, f.rt - inset, a + Math.PI / 2, a - Math.PI / 2, true);
  ctx.lineTo(f.x - nx * (f.rb - inset), f.y - ny * (f.rb - inset));
  ctx.arc(f.x, f.y, f.rb - inset, a - Math.PI / 2, a + Math.PI / 2, true);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  // Pivot cap.
  const cap = ctx.createRadialGradient(f.x - 2, f.y - 2, 0.5, f.x, f.y, 5);
  cap.addColorStop(0, '#ffffff');
  cap.addColorStop(1, '#6b7378');
  ctx.fillStyle = cap;
  ctx.beginPath(); ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2); ctx.fill();
  if (f.snapped < 0.12 && f.pressed) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, (f.x + tx) / 2, (f.y + ty) / 2, 46, pal.glow, (0.12 - f.snapped) * 4);
    ctx.restore();
  }
}

// The ball: a polished steel sphere with its shadow, the room's light in a highlight and the
// table's colour in its lower reflection. On a ramp it is drawn higher and larger.
export function drawBall(ctx, ball, pal) {
  const lift = ball.z ?? 0;
  const r = ball.r * (1 + lift / 140);
  const x = ball.x;
  const y = ball.y - lift * 0.35;
  // Motion streak when fast.
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > 900 && ball.trail.length >= 6) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(200,230,255,0.10)';
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 1.5;
    ctx.beginPath();
    ctx.moveTo(ball.trail[0], ball.trail[1]);
    for (let i = 2; i < ball.trail.length; i += 2) ctx.lineTo(ball.trail[i], ball.trail[i + 1]);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 4 + lift * 0.3, ball.y + 6 + lift * 0.25, r * 1.02, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // A soft glint of the playfield lights round the ball, so it reads on a dark table.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.4);
  halo.addColorStop(0, 'rgba(255,255,255,0.22)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  ctx.restore();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.08, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.18, '#e9eef2');
  g.addColorStop(0.55, '#8d979e');
  g.addColorStop(0.85, '#2c3236');
  g.addColorStop(1, '#14181b');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // Reflection of the playfield's colour along the bottom of the sphere.
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const band = ctx.createLinearGradient(x, y + r * 0.2, x, y + r);
  band.addColorStop(0, 'rgba(0,0,0,0)');
  band.addColorStop(1, pal.ballReflect);
  ctx.fillStyle = band;
  ctx.fillRect(x - r, y, r * 2, r);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(x - r * 0.38, y - r * 0.42, r * 0.17, 0, Math.PI * 2); ctx.fill();
}
