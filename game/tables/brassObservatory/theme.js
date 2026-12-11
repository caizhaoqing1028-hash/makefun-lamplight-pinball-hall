import { artRandom, glow, label } from '../../render/canvasKit.js';

// BRASS OBSERVATORY: a clockwork observatory on a mountain at midnight. Brass rails, violet
// plastics, a sky of constellations, and an orrery whose planets circle the mission ladder.
export const theme = {
  id: 'brassObservatory',
  name: 'BRASS OBSERVATORY',
  tagline: 'THE PLANETS ALIGN',
  palette: {
    gi: '#ffe0a8', flasher: '#b46bff',
    cabinet: '#2c1c10', cabinetDark: '#120a05', rail: '#dcc184', railWood: '#6b4a2c', plasticEdge: '#ffe2a0',
    plastic: '#6a52d6', plasticDark: '#21185a', rubber: '#ffcf5a', flipper: '#f3e4c0', glow: '#ffc85a',
    insert: '#ffb84a', ladder: '#9fd0ff', bumperCap: '#ffe7a8', bumperRing: '#3b2d7a', bumperGlow: '#ffcf5a',
    bumperMark: '✶', target: '#ffb13b', standup: '#9fd0ff', lane: '#ffe7a8', spinner: '#ffe2a0',
    apron: '#4a3a2a', title: '#ffe0a0', ballReflect: 'rgba(150,120,255,0.6)', hud: '#ffcf5a', hud2: '#9fd0ff',
    bg: '#0a0720', bgPanel: '#150f38', dmd: '#ffb347',
  },

  paintPlayfield(ctx) {
    const R = artRandom(23);
    const sky = ctx.createLinearGradient(0, 0, 0, 1000);
    sky.addColorStop(0, '#2a1d6e');
    sky.addColorStop(0.45, '#160f45');
    sky.addColorStop(1, '#07051a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 500, 1000);
    // Milky way band.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      glow(ctx, 40 + t * 420, 120 + t * 360 + Math.sin(t * 6) * 30, 70, '#8a6cff', 0.12);
    }
    ctx.restore();
    // Stars and constellations.
    const stars = [];
    for (let i = 0; i < 160; i++) {
      const x = R() * 480 + 10;
      const y = R() * 900 + 20;
      const b = R();
      stars.push([x, y]);
      ctx.fillStyle = `rgba(255,248,220,${0.3 + b * 0.7})`;
      ctx.beginPath(); ctx.arc(x, y, 0.6 + b * 1.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(160,200,255,0.28)';
    ctx.lineWidth = 1;
    for (const shape of [[[70, 560], [110, 520], [150, 540], [170, 600], [130, 640]], [[300, 150], [340, 120], [390, 140], [420, 190]], [[330, 540], [380, 520], [410, 580], [370, 620], [330, 600]]]) {
      ctx.beginPath();
      shape.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      for (const [x, y] of shape) { ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
    }
    // The orrery: brass orbits round the mission ladder with their planets.
    const cx = 233;
    const cy = 680;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, cx, cy, 70, '#ffcf5a', 0.5);
    ctx.restore();
    const planets = [['#ff9a5a', 6], ['#9fd0ff', 5], ['#ffe08a', 8], ['#c6a0ff', 7], ['#7fe0c0', 5]];
    planets.forEach(([color, pr], i) => {
      const rx = 78 + i * 26;
      const ry = 30 + i * 11;
      ctx.strokeStyle = `rgba(220,193,132,${0.55 - i * 0.07})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.12, 0, Math.PI * 2); ctx.stroke();
      const a = 0.7 + i * 1.35;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry - Math.cos(a) * rx * 0.12;
      const g = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, 0.5, px, py, pr);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, color);
      g.addColorStop(1, '#1a1030');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    });
    // Brass gears in the corners.
    const gear = (x, y, r, teeth, a0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a0);
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rr = i % 2 ? r : r * 0.84;
        const a = (i / (teeth * 2)) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      g.addColorStop(0, 'rgba(255,230,160,0.55)');
      g.addColorStop(1, 'rgba(120,80,30,0.45)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,150,0.5)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(20,12,40,0.9)';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    gear(120, 380, 34, 14, 0.2);
    gear(160, 420, 20, 10, 0.5);
    gear(380, 880, 28, 12, 0.1);
    gear(90, 880, 26, 12, 0.3);
    // The great telescope across the upper playfield.
    ctx.save();
    ctx.translate(250, 470);
    ctx.rotate(-0.5);
    const tube = ctx.createLinearGradient(0, -14, 0, 14);
    tube.addColorStop(0, '#f6dc96');
    tube.addColorStop(0.5, '#9a7434');
    tube.addColorStop(1, '#4a3212');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = tube;
    ctx.fillRect(-150, -12, 300, 24);
    ctx.fillRect(130, -16, 34, 32);
    ctx.fillStyle = 'rgba(30,20,60,0.8)';
    ctx.fillRect(-100, -13, 6, 26);
    ctx.fillRect(40, -13, 6, 26);
    ctx.restore();
    // A comet over the right side.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const comet = ctx.createLinearGradient(330, 230, 440, 330);
    comet.addColorStop(0, 'rgba(255,255,255,0.9)');
    comet.addColorStop(1, 'rgba(140,180,255,0)');
    ctx.strokeStyle = comet;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(330, 230); ctx.lineTo(440, 330); ctx.stroke();
    glow(ctx, 330, 230, 18, '#ffffff', 0.9);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,215,140,0.12)';
    ctx.fillRect(280, 98, 128, 66);
    label(ctx, 'LIGHT O-R-B FOR BONUS X', 344, 174, 7, 'rgba(255,230,180,0.75)');
    label(ctx, 'GEAR', 429, 378, 7, 'rgba(255,230,180,0.8)');
  },

  paintSlingDecal(ctx, s) {
    const cx = (s.a[0] + s.b[0] + s.c[0]) / 3;
    const cy = (s.a[1] + s.b[1] + s.c[1]) / 3;
    ctx.strokeStyle = 'rgba(255,230,170,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy + 8, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 16, 5, -0.3, 0, Math.PI * 2); ctx.stroke();
  },

  paintBackglass(ctx, w, h) {
    const R = artRandom(9);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0b0726');
    sky.addColorStop(0.5, '#25185e');
    sky.addColorStop(1, '#3a1f4c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 120, 260, 180, '#7a4cff', 0.25);
    glow(ctx, 300, 380, 160, '#ff6ab0', 0.15);
    ctx.restore();
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,250,230,${0.3 + R() * 0.7})`;
      const s = R() * 1.8 + 0.4;
      ctx.fillRect(R() * w, R() * 520, s, s);
    }
    // The ringed planet.
    const px = 262;
    const py = 236;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, px, py, 120, '#ffb86a', 0.3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,220,160,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(px, py, 108, 26, -0.35, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
    const pg = ctx.createRadialGradient(px - 22, py - 24, 6, px, py, 62);
    pg.addColorStop(0, '#ffe6b0');
    pg.addColorStop(0.5, '#e08a4a');
    pg.addColorStop(1, '#5a2a3a');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, 60, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,40,0.35)';
    ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(px, py + i * 16, 58 - Math.abs(i) * 8, 6, -0.35, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,230,180,0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(px, py, 108, 26, -0.35, -0.05, Math.PI * 0.95); ctx.stroke();
    // Moons.
    for (const [mx, my, mr] of [[96, 170, 12], [330, 360, 8], [60, 330, 6]]) {
      const mg = ctx.createRadialGradient(mx - 3, my - 3, 1, mx, my, mr);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(1, '#6a6aa0');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    }
    // The mountain and the observatory.
    ctx.fillStyle = '#120b26';
    ctx.beginPath();
    ctx.moveTo(0, 560); ctx.lineTo(70, 500); ctx.lineTo(130, 520); ctx.lineTo(190, 470); ctx.lineTo(260, 505); ctx.lineTo(330, 480);
    ctx.lineTo(380, 520); ctx.lineTo(380, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
    const wall = ctx.createLinearGradient(110, 0, 270, 0);
    wall.addColorStop(0, '#3a2a4a'); wall.addColorStop(0.5, '#6a5070'); wall.addColorStop(1, '#2a1c38');
    ctx.fillStyle = wall;
    ctx.fillRect(112, 470, 156, 120);
    const dome = ctx.createLinearGradient(112, 0, 268, 0);
    dome.addColorStop(0, '#6a4a1a'); dome.addColorStop(0.45, '#f6d690'); dome.addColorStop(1, '#5a3a12');
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.arc(190, 470, 78, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(80,50,20,0.7)';
    ctx.lineWidth = 2;
    for (let a = 1.15; a < 2; a += 0.17) { ctx.beginPath(); ctx.moveTo(190, 470); ctx.lineTo(190 + Math.cos(a * Math.PI) * 78, 470 + Math.sin(a * Math.PI) * 78); ctx.stroke(); }
    ctx.fillStyle = '#0d0820';
    ctx.beginPath(); ctx.moveTo(176, 470); ctx.lineTo(182, 394); ctx.lineTo(206, 394); ctx.lineTo(212, 470); ctx.closePath(); ctx.fill();
    // The telescope reaching out of the slit toward the planet.
    ctx.save();
    ctx.translate(196, 440);
    ctx.rotate(-0.62);
    const tg = ctx.createLinearGradient(0, -10, 0, 10);
    tg.addColorStop(0, '#fff0c0'); tg.addColorStop(0.5, '#b08a3a'); tg.addColorStop(1, '#5a3a12');
    ctx.fillStyle = tg;
    ctx.fillRect(0, -9, 120, 18);
    ctx.fillRect(110, -13, 22, 26);
    ctx.restore();
    // Windows and gears.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(126 + i * 36, 520, 14, 22);
      glow(ctx, 133 + i * 36, 531, 18, '#ffb84a', 0.6);
    }
    for (const [gx, gy, gr] of [[60, 620, 40], [310, 640, 52], [180, 670, 30]]) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.beginPath();
      for (let i = 0; i < 32; i++) {
        const rr = i % 2 ? gr : gr * 0.86;
        const a = (i / 32) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-gr * 0.3, -gr * 0.3, 2, 0, 0, gr);
      g.addColorStop(0, '#ffe6a0'); g.addColorStop(1, '#6a4612');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = '#1a1030';
      ctx.beginPath(); ctx.arc(0, 0, gr * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  },

  paintBackglassLive(ctx, w, h, t, rendered = false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const k = (t * 0.08) % 1;
    const x = 380 - k * 460;
    const y = 120 + k * 120;
    const g = ctx.createLinearGradient(x, y, x + 90, y - 26);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(150,190,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y - 26); ctx.stroke();
    glow(ctx, x, y, 12, '#ffffff', 0.9);
    for (let i = 0; i < 6; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      glow(ctx, 30 + i * 61, 90 + (i % 3) * 70, 10, '#fff6d8', tw * 0.8);
    }
    const [ex, ey] = rendered ? [116, 290] : [196 + Math.cos(-0.62) * 132, 440 + Math.sin(-0.62) * 132];
    glow(ctx, ex, ey, 26, '#ffe6a0', 0.5 + 0.3 * Math.sin(t * 2));
    ctx.restore();
  },
};
