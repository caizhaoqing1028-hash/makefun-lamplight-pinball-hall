import { glow, label, withAlpha, mix } from './canvasKit.js';

// The moving and lighting parts of the playfield, drawn every frame over the cached base.
export function drawBumpers(ctx, session, pal, t, rendered = false) {
  for (const b of session.shots.bumpers.bumpers) {
    const f = b.flash;
    if (rendered) {
      // The bumper itself is in the rendered hardware: add its lamp, the fired ring and its mark.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, b.x, b.y - 2, b.r * 0.9, pal.bumperCap, 0.35 + f * 0.7);
      glow(ctx, b.x, b.y, b.r * 2.4, pal.bumperGlow, 0.25 + 0.15 * Math.sin(t * 3 + b.x) + f * 0.9);
      ctx.restore();
      if (f > 0) {
        ctx.strokeStyle = `rgba(255,255,255,${f})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4 - f * 2, 0, Math.PI * 2); ctx.stroke();
      }
      label(ctx, pal.bumperMark ?? '\u2605', b.x, b.y - 2, b.r * 0.62, withAlpha('#3a2400', 0.7));
      continue;
    }
    // Skirt and base ring.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 5, b.r + 3, b.r + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix(pal.bumperRing, '#000000', 0.35);
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.bumperRing;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, 0, Math.PI * 2); ctx.fill();
    // Ring that fires down on a hit.
    ctx.strokeStyle = mix('#c8d0d6', '#ffffff', f);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4 - f * 2, 0, Math.PI * 2); ctx.stroke();
    // Cap.
    const cr = b.r * 0.68;
    const g = ctx.createRadialGradient(b.x - cr * 0.3, b.y - cr * 0.4, 1, b.x, b.y, cr);
    g.addColorStop(0, mix(pal.bumperCap, '#ffffff', 0.6 + f * 0.4));
    g.addColorStop(0.6, pal.bumperCap);
    g.addColorStop(1, mix(pal.bumperCap, '#000000', 0.4));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y - 2, cr, 0, Math.PI * 2); ctx.fill();
    label(ctx, pal.bumperMark ?? '★', b.x, b.y - 2, cr * 0.9, withAlpha('#3a2400', 0.75));
    const pulse = 0.25 + 0.15 * Math.sin(t * 3 + b.x);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, b.x, b.y, b.r * 2.4, pal.bumperGlow, pulse + f * 0.9);
    ctx.restore();
  }
}

// A drop target stands as a block: its top edge catches the light, its face (toward the
// flippers) carries a bullseye, and a fallen target leaves only its dark slot.
function targetBlock(ctx, x, y, w, h, color, lit) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x + 3, y + 4, w, h);
  const face = ctx.createLinearGradient(0, y, 0, y + h);
  face.addColorStop(0, mix(color, '#ffffff', lit ? 0.75 : 0.45));
  face.addColorStop(0.35, color);
  face.addColorStop(1, mix(color, '#000000', 0.45));
  ctx.fillStyle = face;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x, y, w, 2);
  const cx = x + w / 2;
  const cy = y + h * 0.58;
  const r = Math.min(w, h) * 0.32;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2); ctx.fill();
}

export function drawDropTargets(ctx, session, pal) {
  for (const bank of session.shots.drops.banks) {
    for (const tg of bank.targets) {
      if (tg.down) continue;
      const x = Math.min(tg.a[0], tg.b[0]);
      const w = Math.max(6, Math.abs(tg.b[0] - tg.a[0]));
      const y = Math.min(tg.a[1], tg.b[1]);
      targetBlock(ctx, x, y - 9, w, 14 + Math.abs(tg.b[1] - tg.a[1]), pal.target, tg.flash > 0);
      if (tg.flash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, x + w / 2, y, 30, pal.target, tg.flash);
        ctx.restore();
      }
    }
  }
}

export function drawStandups(ctx, session, pal) {
  for (const s of session.shots.standups.targets) {
    const x0 = Math.min(s.a[0], s.b[0]);
    const y0 = Math.min(s.a[1], s.b[1]);
    const vertical = s.a[0] === s.b[0];
    const w = vertical ? 7 : Math.abs(s.b[0] - s.a[0]);
    const h = vertical ? Math.abs(s.b[1] - s.a[1]) : 7;
    const bx = vertical ? x0 - 3 : x0;
    const by = vertical ? y0 : y0 - 4;
    const bw = vertical ? 9 : w;
    const bh = vertical ? h : 9;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(bx + 2, by + 3, bw, bh);
    ctx.fillStyle = s.lit ? mix(pal.standup, '#ffffff', 0.5) : mix(pal.standup, '#000000', 0.15);
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.beginPath();
    ctx.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    if (s.lit || s.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x0 + 2, y0 + h / 2, 22, pal.standup, s.lit ? 0.6 : s.flash);
      ctx.restore();
    }
    label(ctx, s.label, x0 + (vertical ? 12 : w / 2), y0 + h / 2, 9, s.lit ? '#fff' : 'rgba(255,255,255,0.45)');
  }
}

export function drawSpinners(ctx, session, pal) {
  for (const s of session.shots.spinners.spinners) {
    const cx = (s.a[0] + s.b[0]) / 2;
    const cy = s.a[1];
    const half = (s.b[0] - s.a[0]) / 2;
    ctx.strokeStyle = pal.rail;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.a[0], cy); ctx.lineTo(s.b[0], cy); ctx.stroke();
    const open = Math.abs(Math.cos(s.angle));
    ctx.fillStyle = mix(pal.spinner, '#ffffff', open * 0.5);
    ctx.fillRect(cx - half + 2, cy - 1 - open * 7, half * 2 - 4, 2 + open * 14 * (Math.sin(s.angle) > 0 ? 1 : 0.6));
    if (s.rate > 4) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, cx, cy, 30, pal.spinner, Math.min(0.8, s.rate / 40));
      ctx.restore();
    }
  }
}

export function drawLanes(ctx, session, pal, t) {
  const skill = session.state.skill;
  session.shots.lanes.topLanes.forEach((lane, i) => {
    const isSkill = skill.armed && skill.lane === i;
    const lit = lane.lit || (isSkill && Math.sin(t * 16) > 0);
    ctx.fillStyle = lit ? mix(pal.lane, '#ffffff', 0.3) : withAlpha(pal.lane, 0.25);
    ctx.beginPath(); ctx.arc(lane.x, lane.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, lane.x, lane.y, 26, isSkill ? '#ffffff' : pal.lane, 0.8);
      ctx.restore();
    }
    label(ctx, lane.label, lane.x, lane.y + 0.5, 9, lit ? '#221500' : 'rgba(255,255,255,0.7)');
  });
}

export function drawSlingRubbers(ctx, session, pal) {
  for (const s of session.shots.slings.slings) {
    const bow = s.flash * 6;
    const mx = (s.a[0] + s.c[0]) / 2 + s.nx * bow;
    const my = (s.a[1] + s.c[1]) / 2 + s.ny * bow;
    ctx.strokeStyle = pal.rubber;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.a[0], s.a[1]); ctx.quadraticCurveTo(mx, my, s.c[0], s.c[1]); ctx.stroke();
    if (s.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, mx - s.nx * 16, my - s.ny * 16, 40, pal.glow, s.flash * 0.8);
      ctx.restore();
    }
  }
}

export function drawPlunger(ctx, session, pal) {
  const p = session.layout.plunger;
  const pull = session.trough.state.pull;
  const top = p.floorY + pull * 26;
  const x = (p.laneLeft + p.laneRight) / 2;
  ctx.strokeStyle = '#8c9499';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const y = top + 6 + i * ((1000 - top - 6) / 10);
    ctx.lineTo(x + (i % 2 ? 6 : -6), y);
  }
  ctx.stroke();
  const g = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
  g.addColorStop(0, '#5b6267'); g.addColorStop(0.5, '#e8ecee'); g.addColorStop(1, '#5b6267');
  ctx.fillStyle = g;
  ctx.fillRect(x - 9, top - 3, 18, 7);
  ctx.fillRect(x - 3, top, 6, 1000 - top);
  // The pull gauge beside the lane, with the skill shot band marked.
  const gx = p.laneLeft - 9;
  const g0 = 900;
  const g1 = 990;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(gx - 3, g0, 6, g1 - g0);
  const [b0, b1] = session.trough.state.skillBand;
  ctx.fillStyle = 'rgba(255,215,90,0.55)';
  ctx.fillRect(gx - 3, g0 + (g1 - g0) * b0, 6, (g1 - g0) * (b1 - b0));
  if (pull > 0) {
    const inBand = pull >= b0 && pull <= b1;
    ctx.fillStyle = inBand ? '#ffe14d' : '#ff7a3a';
    ctx.fillRect(gx - 3, g0, 6, (g1 - g0) * pull);
    label(ctx, inBand ? 'SKILL' : `${Math.round(pull * 100)}%`, x - 4, top - 18, 8, inBand ? '#ffe14d' : pal.title, { glow: pal.glow });
  }
}

// The whirlpool disc: a turntable flush with the playfield, its spiral turning with the disc.
export function drawWhirlpool(ctx, session, pal) {
  const d = session.whirlpool;
  if (!d) return;
  ctx.save();
  ctx.translate(d.x, d.y);
  const water = ctx.createRadialGradient(0, 0, 2, 0, 0, d.r);
  water.addColorStop(0, '#0a2a3a');
  water.addColorStop(0.7, '#14506a');
  water.addColorStop(1, '#2a8aa0');
  ctx.fillStyle = water;
  ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(d.angle);
  ctx.strokeStyle = 'rgba(200,250,255,0.55)';
  ctx.lineWidth = 2.4;
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const u = k / 24;
      const a = arm * Math.PI / 2 + u * 2.6;
      const rr = u * d.r * 0.95;
      if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = pal.rail;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 1.5, 0, Math.PI * 2); ctx.stroke();
}

// The ice cave magnet's plate: a frosted disc with a crystal ring, lit while it is armed.
export function drawMagnetPlate(ctx, session) {
  const m = session.magnet;
  if (!m) return;
  ctx.save();
  const g = ctx.createRadialGradient(m.x, m.y, 2, m.x, m.y, m.r * 0.8);
  g.addColorStop(0, 'rgba(230,250,255,0.9)');
  g.addColorStop(1, 'rgba(120,200,240,0.15)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = m.rest > 0 ? 'rgba(120,150,255,0.6)' : 'rgba(220,250,255,0.95)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + m.pulse * 0.4;
    ctx.beginPath();
    ctx.moveTo(m.x + Math.cos(a) * m.r * 0.3, m.y + Math.sin(a) * m.r * 0.3);
    ctx.lineTo(m.x + Math.cos(a) * m.r * 0.85, m.y + Math.sin(a) * m.r * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}
