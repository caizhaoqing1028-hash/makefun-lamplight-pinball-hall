import { glow, label, withAlpha } from '../render/canvasKit.js';

// Insert lights: the coloured plastic lamps set into the playfield. Every insert is bound to one
// piece of rule state, so the table itself shows what is lit: a flashing arrow is a shot worth
// making now (a jackpot, the mission's target, the lock), a steady one is progress already made.
const TAU = Math.PI * 2;

export function computeLights(session, t) {
  const st = session.state;
  const blink = (hz) => (Math.sin(t * hz * TAU) > 0 ? 1 : 0.12);
  const mission = session.rules.ladder.current();
  const wants = (event, id) => st.mission.active && mission &&
    (mission.event === event || (mission.event === 'shot' && (event === 'ramp' || event === 'orbit'))) && (!mission.id || mission.id === id);
  const map = new Map();
  const set = (key, level, color) => map.set(key, { level, color });

  for (const ramp of session.layout.ramps ?? []) {
    const key = `ramp:${ramp.id}`;
    if (st.multiball && st.jackpot.lit.has(ramp.id)) set(key, blink(4), '#ff5ad8');
    else if (st.lock.lit && st.lock.ramp === ramp.id) set(key, blink(2.5), '#59a8ff');
    else if (wants('ramp', ramp.id)) set(key, blink(2), null);
    else if (st.mission.wizard > 0) set(key, blink(5), null);
    else set(key, st.combo.timer > 0 ? 1 : 0, null);
  }
  for (const gate of session.layout.gates ?? []) {
    const id = gate.id.split(':')[1];
    if (wants('orbit', id)) set(gate.id, blink(2), null);
    else set(gate.id, st.mult.progress > 0 ? blink(1.2) : (st.multiplier > 1 ? 0.6 : 0), '#ffd23f');
  }
  const scoopWanted = (st.multiball && (st.jackpot.superLit || st.addBall?.lit)) || st.eb.lit || st.mystery?.lit || session.rules.ladder.readyToStart();
  set('scoop', scoopWanted ? blink(st.jackpot.superLit ? 5 : 2) : 0, st.jackpot.superLit ? '#ff5ad8' : (st.eb.lit ? '#ff9a2e' : null));
  for (let i = 1; i <= 3; i++) set(`lock:${i}`, st.lock.locked >= i ? 1 : (st.lock.lit && st.lock.locked + 1 === i ? blink(2.5) : 0), '#59a8ff');
  set('lockLit', st.lock.lit ? blink(2.5) : 0, '#59a8ff');
  for (let m = 2; m <= 5; m++) set(`mult:${m}`, st.multiplier >= m ? 1 : (st.multiplier + 1 === m && st.mult.progress > 0 ? blink(1.5) : 0), '#ffd23f');
  set('eb', st.eb.lit ? blink(2) : (st.extraBalls > 0 ? 1 : 0), '#ff9a2e');
  set('shootAgain', st.save.timer > 0 ? blink(st.save.timer < 3 ? 5 : 1.5) : (st.extraBalls > 0 ? 1 : 0), '#ff3b3b');
  set('kickback', st.kickbackLit ? 1 : 0, '#7dff8a');
  const mg = session.magnaSave;
  set('magna', mg ? (mg.held || (mg.on && st.magna.charges > 0) ? blink(6) : st.magna.charges > 0 ? 1 : 0) : 0, '#5ad8ff');
  for (const s of session.shots.standups.targets) set(`standup:${s.id}`, s.lit ? 1 : 0, null);
  for (const bank of session.shots.drops.banks) {
    const down = bank.targets.filter((x) => x.down).length;
    set(`bank:${bank.id}`, st.lock.lit ? 1 : down / bank.targets.length, null);
  }
  set('inlane:L', st.combo.timer > 0 ? 1 : 0, null);
  set('inlane:R', st.combo.timer > 0 ? 1 : 0, null);
  return map;
}

// The shape of an insert, centred on its position.
function insertPath(ctx, ins) {
  const s = ins.size;
  ctx.beginPath();
  if (ins.kind === 'arrow') {
    const a = (ins.angle ?? -90) * Math.PI / 180;
    const pts = [[s * 1.25, 0], [-s * 0.8, s * 0.82], [-s * 0.38, 0], [-s * 0.8, -s * 0.82]];
    pts.forEach(([px, py], i) => {
      const x = ins.x + px * Math.cos(a) - py * Math.sin(a);
      const y = ins.y + px * Math.sin(a) + py * Math.cos(a);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
  } else if (ins.kind === 'shield') {
    ctx.moveTo(ins.x - s * 1.6, ins.y - s * 0.7);
    ctx.lineTo(ins.x + s * 1.6, ins.y - s * 0.7);
    ctx.lineTo(ins.x + s * 1.4, ins.y + s * 0.3);
    ctx.quadraticCurveTo(ins.x, ins.y + s * 1.2, ins.x - s * 1.4, ins.y + s * 0.3);
    ctx.closePath();
  } else {
    ctx.arc(ins.x, ins.y, s, 0, TAU);
  }
}

// Draw every insert: the dark coloured plastic always, its lamp glowing when lit.
export function drawInserts(ctx, session, palette, lights, t, show) {
  for (const ins of session.layout.inserts ?? []) {
    if (ins.kind === 'ladder') { drawMissionLadder(ctx, ins, session, palette, t, show); continue; }
    const light = lights.get(ins.light) ?? { level: 0, color: null };
    const color = light.color ?? ins.color ?? palette.insert;
    const level = Math.min(1, Math.max(light.level, show));
    if (ins.kind === 'text') {
      label(ctx, ins.label, ins.x, ins.y, ins.size, level > 0.3 ? '#fff6dc' : withAlpha(color, 0.45),
        { glow: level > 0.3 ? color : null, blur: 10 });
      continue;
    }
    ctx.save();
    insertPath(ctx, ins);
    ctx.fillStyle = withAlpha(color, 0.22 + level * 0.6);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = withAlpha('#ffffff', 0.25 + level * 0.5);
    ctx.stroke();
    if (level > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      insertPath(ctx, ins);
      ctx.clip();
      glow(ctx, ins.x, ins.y, ins.size * 1.3, '#ffffff', level * 0.85);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, ins.x, ins.y, ins.size * 3, color, level * 0.55);
    }
    ctx.restore();
    if (ins.label) {
      const below = ins.kind === 'arrow' ? 0 : 0;
      label(ctx, ins.label, ins.x, ins.y + below, Math.max(6, ins.size * (ins.kind === 'arrow' ? 0.42 : 0.62)),
        level > 0.3 ? '#1a1206' : 'rgba(255,255,255,0.75)');
    }
  }
}

// The mission ladder: a ring of thirteen lamps around the table's emblem. Lamps of finished
// missions burn steady, the running one flashes, and the ring sweeps in wizard mode.
function drawMissionLadder(ctx, ins, session, palette, t, show) {
  const st = session.state.mission;
  const n = st.total;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * TAU;
    const x = ins.x + Math.cos(a) * ins.size;
    const y = ins.y + Math.sin(a) * ins.size;
    let level = i < st.index ? 1 : 0;
    if (i === st.index) level = st.active ? (Math.sin(t * 12) > 0 ? 1 : 0.15) : 0.25;
    if (st.wizard > 0) level = (Math.floor(t * 14) % n === i) ? 1 : 0.5;
    level = Math.max(level, show);
    const color = palette.ladder ?? palette.insert;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, TAU);
    ctx.fillStyle = withAlpha(color, 0.25 + level * 0.65);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (level > 0.3) {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, 17, color, level * 0.6);
    }
    ctx.restore();
    label(ctx, String(i + 1), x, y + 0.5, 6.5, level > 0.3 ? '#1a1206' : 'rgba(255,255,255,0.6)');
  }
}
