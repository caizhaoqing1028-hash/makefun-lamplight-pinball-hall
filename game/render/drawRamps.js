import { rampPointAt } from '../shots/rampsThatScore.js';
import { withAlpha, mix, label } from './canvasKit.js';

// Ramps are drawn as raised clear plastic: a soft shadow on the playfield below, a tinted
// track with bright edge rails on top, and chevrons that run up the track while it is lit.
const HALF = 15;

function edges(ramp, steps = 48) {
  const left = [];
  const right = [];
  const center = [];
  for (let i = 0; i <= steps; i++) {
    const p = rampPointAt(ramp, (i / steps) * ramp.length);
    const lift = p.z * 0.35;
    const nx = -p.dy;
    const ny = p.dx;
    const w = HALF * (1 + p.z / 140);
    left.push([p.x + nx * w, p.y - lift + ny * w]);
    right.push([p.x - nx * w, p.y - lift - ny * w]);
    center.push([p.x, p.y - lift, p.z, p.dx, p.dy]);
  }
  return { left, right, center };
}

export function drawRampShadows(ctx, session) {
  for (const ramp of session.shots.ramps.ramps) {
    const steps = 40;
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = HALF * 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const p = rampPointAt(ramp, (i / steps) * ramp.length);
      const x = p.x + p.z * 0.25;
      const y = p.y + p.z * 0.2;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function drawRamps(ctx, session, lights, t, image = null) {
  if (image) ctx.drawImage(image, 0, 0, 500, 1000);
  for (const ramp of session.shots.ramps.ramps) {
    if (!ramp.edges) ramp.edges = edges(ramp);
    const { left, right, center } = ramp.edges;
    const light = lights.get(`ramp:${ramp.id}`);
    const lit = light && light.level > 0.5;
    const color = (light && light.color) || ramp.color;
    if (image) {
      // The rendered clear ramp is already drawn: light it up when it is lit or just made.
      if (lit || ramp.flash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
        ctx.fillStyle = withAlpha(color.startsWith('#') ? color : '#ffffff', 0.12 + ramp.flash * 0.35 + (lit ? 0.1 : 0));
        ctx.fill();
        ctx.restore();
      }
      if (lit) {
        for (let i = 0; i < 9; i++) {
          const u = ((i / 9) + t * 0.6) % 1;
          const [cx, cy, , dx, dy] = center[Math.floor(u * (center.length - 1))];
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.atan2(dy, dx));
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(3, 0); ctx.lineTo(-4, 7); ctx.stroke();
          ctx.restore();
        }
      }
      label(ctx, ramp.name, center[0][0], center[0][1] - 14, 7, '#ffffff', { glow: color, blur: 6 });
      continue;
    }
    // Track surface.
    ctx.beginPath();
    left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    ctx.fillStyle = withAlpha(color, 0.16 + ramp.flash * 0.3);
    ctx.fill();
    // Chevrons running up the track.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = ((i / n) + (lit ? t * 0.6 : 0)) % 1;
      const k = Math.floor(u * (center.length - 1));
      const [cx, cy, , dx, dy] = center[k];
      const a = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.strokeStyle = withAlpha(lit ? '#ffffff' : color, lit ? 0.75 : 0.22);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(3, 0); ctx.lineTo(-4, 7); ctx.stroke();
      ctx.restore();
    }
    // Edge rails.
    for (const side of [left, right]) {
      ctx.beginPath();
      side.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = mix(color.startsWith('#') ? color : '#ffffff', '#ffffff', 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // The entry flap with the ramp's name.
    const [mx, my] = [center[0][0], center[0][1]];
    ctx.fillStyle = withAlpha(color, 0.55);
    ctx.fillRect(mx - HALF - 3, my - 3, HALF * 2 + 6, 6);
    label(ctx, ramp.name, mx, my - 14, 7, '#ffffff', { glow: color, blur: 6 });
  }
}
