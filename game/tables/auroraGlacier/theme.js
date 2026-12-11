import { artRandom, glow, label } from '../../render/canvasKit.js';

// AURORA GLACIER: a climb up a glacier under the northern lights. Blue ice cracked into plates,
// a summit ramp to the peak and a bobsled run, the ice cave magnet on the left and icicles to
// break; spell A-U-R-O-R-A with the orbits and the sky lights up over the whole table.
// A six-fold snowflake: three crossing arms, each with two pairs of side branches.
function drawSnowflake(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(235,250,255,0.75)';
  ctx.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    ctx.rotate(Math.PI / 3);
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.stroke();
    ctx.lineWidth = Math.max(0.8, r * 0.06);
    for (const f of [0.45, 0.72]) {
      ctx.beginPath();
      ctx.moveTo(0, -r * f); ctx.lineTo(r * 0.22, -r * (f + 0.16));
      ctx.moveTo(0, -r * f); ctx.lineTo(-r * 0.22, -r * (f + 0.16));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// A snowy pine seen from the front: dark tiers with snow on their tops.
function drawPine(ctx, x, y, h) {
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(x - h * 0.04, y - h * 0.18, h * 0.08, h * 0.18);
  for (let k = 0; k < 4; k++) {
    const w = h * (0.42 - k * 0.08);
    const ty = y - h * 0.15 - k * h * 0.2;
    ctx.fillStyle = '#123a2a';
    ctx.beginPath(); ctx.moveTo(x, ty - h * 0.32); ctx.lineTo(x + w, ty); ctx.lineTo(x - w, ty); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(240,250,255,0.9)';
    ctx.beginPath(); ctx.moveTo(x, ty - h * 0.32); ctx.lineTo(x + w * 0.45, ty - h * 0.18); ctx.lineTo(x, ty - h * 0.2); ctx.lineTo(x - w * 0.45, ty - h * 0.18); ctx.closePath(); ctx.fill();
  }
}

function drawCabin(ctx, x, y) {
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(x - 22, y - 18, 44, 22);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x - 22, y - 18 + k * 4.4); ctx.lineTo(x + 22, y - 18 + k * 4.4); ctx.stroke(); }
  ctx.fillStyle = '#f2f8ff';
  ctx.beginPath(); ctx.moveTo(x - 28, y - 16); ctx.lineTo(x, y - 36); ctx.lineTo(x + 28, y - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffc070';
  ctx.fillRect(x - 14, y - 12, 8, 7);
  ctx.fillRect(x + 6, y - 12, 8, 7);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y - 8, 30, '#ffb060', 0.35);
  ctx.restore();
}

// An ice crystal: a long hexagonal prism with a pointed tip, pale with a bright edge.
function drawCrystal(ctx, x, y, h, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const w = h * 0.16;
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, 'rgba(120,200,240,0.85)');
  g.addColorStop(0.5, 'rgba(225,250,255,0.95)');
  g.addColorStop(1, 'rgba(90,170,220,0.85)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.78); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.78); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
  ctx.restore();
}

export const theme = {
  id: 'auroraGlacier',
  name: 'AURORA GLACIER',
  tagline: 'OUTRUN THE AVALANCHE',
  palette: {
    cabinetWood: '#9aa8b4',
    gi: '#bfe8ff', flasher: '#4affc0',
    cabinet: '#0c1a2a', cabinetDark: '#050b14', rail: '#cfe6f5', railWood: '#1c2a3a', plasticEdge: '#c8f6ff',
    plastic: '#2ab8e0', plasticDark: '#0a3a52', rubber: '#9ff0ff', flipper: '#f2fbff', glow: '#7affd8',
    insert: '#6af0ff', ladder: '#7affc8', bumperCap: '#e6fbff', bumperRing: '#173a5a', bumperGlow: '#5ad8ff',
    bumperMark: '❄', target: '#4ad8ff', standup: '#b88aff', lane: '#e0f8ff', spinner: '#c8f0ff',
    apron: '#14243a', title: '#c8f6ff', ballReflect: 'rgba(120,255,210,0.55)', hud: '#9ff0ff', hud2: '#7affc8',
    bg: '#030812', bgPanel: '#081426', dmd: '#6af0ff',
  },

  paintPlayfield(ctx) {
    const R = artRandom(23);
    const ice = ctx.createLinearGradient(0, 0, 0, 1000);
    ice.addColorStop(0, '#3c88bc');
    ice.addColorStop(0.45, '#22598a');
    ice.addColorStop(1, '#10304e');
    ctx.fillStyle = ice;
    ctx.fillRect(0, 0, 500, 1000);
    // Cracked ice plates: random polygons, each a little lighter or darker.
    const pts = [];
    for (let i = 0; i < 70; i++) pts.push([R() * 500, R() * 1000]);
    for (const [x, y] of pts) {
      ctx.fillStyle = `rgba(${R() < 0.5 ? '200,240,255' : '0,10,30'},${0.04 + R() * 0.06})`;
      ctx.beginPath();
      const n = 5 + Math.floor(R() * 3), rr = 30 + R() * 40;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + R() * 0.4;
        ctx.lineTo(x + Math.cos(a) * rr * (0.7 + R() * 0.4), y + Math.sin(a) * rr * (0.7 + R() * 0.4));
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(220,250,255,0.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 46; i++) {
      let x = R() * 500, y = R() * 1000;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 70; y += (R() - 0.5) * 70; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // Aurora ribbons painted faintly across the upper playfield.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      ctx.strokeStyle = ['rgba(90,255,180,0.16)', 'rgba(120,200,255,0.13)', 'rgba(190,120,255,0.12)'][b];
      ctx.lineWidth = 26 - b * 6;
      ctx.beginPath();
      for (let x = 0; x <= 500; x += 10) ctx.lineTo(x, 150 + b * 40 + Math.sin(x * 0.018 + b) * 30);
      ctx.stroke();
    }
    ctx.restore();
    // Mountain contour lines round the summit ramp mouth.
    ctx.strokeStyle = 'rgba(200,240,255,0.18)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(233, 470, 40 + i * 20, 20 + i * 12, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    // A range of snowy peaks painted behind the bumpers.
    ctx.save();
    ctx.globalAlpha = 0.5;
    const peaks = [[60, 250], [120, 170], [170, 215], [235, 150], [300, 205], [350, 165], [420, 240]];
    ctx.fillStyle = '#5a86b0';
    ctx.beginPath(); ctx.moveTo(40, 270);
    for (const [x, y] of peaks) ctx.lineTo(x, y);
    ctx.lineTo(440, 270); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eaf6ff';
    for (let i = 1; i < peaks.length - 1; i++) {
      const [x, y] = peaks[i];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 18, y + 26); ctx.lineTo(x - 6, y + 20); ctx.lineTo(x + 4, y + 30); ctx.lineTo(x + 16, y + 22); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Big six-fold snowflakes in the open ice.
    for (const [x, y, r] of [[100, 330], [372, 350], [160, 112], [300, 560], [56, 600], [236, 470]].map(([x, y], i) => [x, y, [26, 22, 16, 14, 13, 11][i]])) {
      drawSnowflake(ctx, x, y, r);
    }
    // A snowy pine wood with the lodge in the lower left corner, ice crystals in the lower right.
    for (const [x, y, h] of [[28, 1000, 110], [70, 1010, 90], [6, 930, 80], [98, 990, 64]]) drawPine(ctx, x, y, h);
    drawCabin(ctx, 52, 935);
    for (const [x, y, h, a] of [[412, 1000, 110, -0.25], [436, 990, 80, 0.15], [392, 990, 70, -0.5], [446, 950, 60, 0.4], [372, 1000, 50, -0.7]]) drawCrystal(ctx, x, y, h, a);
    // Snow drifts along the bottom and the sides.
    ctx.fillStyle = 'rgba(235,250,255,0.18)';
    for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse(R() * 500, 940 + R() * 60, 30 + R() * 30, 8 + R() * 6, 0, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + R() * 0.4})`; ctx.fillRect(R() * 500, R() * 1000, 1.6, 1.6); }
    // Yeti footprints climbing toward the Y-E-T-I targets.
    ctx.fillStyle = 'rgba(10,30,60,0.45)';
    for (let i = 0; i < 6; i++) {
      const x = 92 + (i % 2) * 14 - i * 9, y = 690 - i * 26;
      ctx.beginPath(); ctx.ellipse(x, y, 5, 8, -0.3, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x - 4 + k * 4, y - 10, 1.8, 0, Math.PI * 2); ctx.fill(); }
    }
    // Frost ring round the mission ladder.
    ctx.strokeStyle = 'rgba(160,240,255,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(233, 680, 72, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = 233 + Math.cos(a) * 72, y = 680 + Math.sin(a) * 72;
      for (let k = 0; k < 3; k++) {
        const b = a + (k / 3) * Math.PI;
        ctx.beginPath(); ctx.moveTo(x - Math.cos(b) * 5, y - Math.sin(b) * 5); ctx.lineTo(x + Math.cos(b) * 5, y + Math.sin(b) * 5); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(200,240,255,0.1)';
    ctx.fillRect(280, 98, 128, 66);
    label(ctx, 'LIGHT I-C-E FOR BONUS X', 344, 174, 7, 'rgba(220,245,255,0.8)');
    label(ctx, 'ICE CAVE', 128, 456, 7, 'rgba(200,245,255,0.85)');
    label(ctx, 'WIND', 429, 378, 7, 'rgba(220,245,255,0.8)');
    label(ctx, 'ORBITS SPELL A-U-R-O-R-A', 233, 760, 7, 'rgba(140,255,210,0.75)');
  },

  paintSlingDecal(ctx, s) {
    const cx = (s.a[0] + s.b[0] + s.c[0]) / 3;
    const cy = (s.a[1] + s.b[1] + s.c[1]) / 3 + 6;
    ctx.strokeStyle = 'rgba(220,250,255,0.85)';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) {
      const b = (k / 3) * Math.PI;
      ctx.beginPath(); ctx.moveTo(cx - Math.cos(b) * 8, cy - Math.sin(b) * 8); ctx.lineTo(cx + Math.cos(b) * 8, cy + Math.sin(b) * 8); ctx.stroke();
    }
  },

  paintBackglass(ctx, w, h) {
    const R = artRandom(31);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#020616');
    sky.addColorStop(0.5, '#0a1a3a');
    sky.addColorStop(1, '#0c2a4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(255,255,255,${R() * 0.8})`; ctx.fillRect(R() * w, R() * h * 0.6, 1.3, 1.3); }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 4; b++) {
      ctx.strokeStyle = ['rgba(80,255,170,0.35)', 'rgba(60,200,255,0.3)', 'rgba(170,110,255,0.25)', 'rgba(90,255,200,0.2)'][b];
      ctx.lineWidth = 40 - b * 6;
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 10) ctx.lineTo(x, 120 + b * 36 + Math.sin(x * 0.02 + b * 1.3) * 40);
      ctx.stroke();
    }
    ctx.restore();
    // The glacier peak.
    const peak = ctx.createLinearGradient(0, 260, 0, 560);
    peak.addColorStop(0, '#eef8ff');
    peak.addColorStop(1, '#5a8ab8');
    ctx.fillStyle = peak;
    ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(110, 380); ctx.lineTo(160, 420); ctx.lineTo(220, 270); ctx.lineTo(300, 400); ctx.lineTo(340, 360); ctx.lineTo(w, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,50,90,0.4)';
    ctx.beginPath(); ctx.moveTo(220, 270); ctx.lineTo(300, 400); ctx.lineTo(250, 560); ctx.lineTo(200, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a1a2e';
    ctx.fillRect(0, 560, w, h - 560);
    ctx.fillStyle = '#04101e';
    ctx.beginPath(); ctx.ellipse(110, 600, 60, 40, 0, Math.PI, Math.PI * 2); ctx.fill();
  },

  paintBackglassLive(ctx, w, h, t, rendered = false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // The aurora ripples, snow falls, and the ice cave breathes.
    for (let b = 0; b < 3; b++) {
      ctx.strokeStyle = ['rgba(80,255,170,0.10)', 'rgba(60,200,255,0.08)', 'rgba(170,110,255,0.08)'][b];
      ctx.lineWidth = 30;
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 12) ctx.lineTo(x, 110 + b * 40 + Math.sin(x * 0.02 + t * 0.7 + b) * 34);
      ctx.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 37 + Math.sin(t * 0.6 + i) * 20) % w;
      const y = ((i * 71 + t * (20 + (i % 5) * 8)) % h);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(x, y, 2, 2);
    }
    const [cx, cy] = rendered ? [95, 525] : [110, 590];
    glow(ctx, cx, cy, 34, '#5ad8ff', 0.35 + 0.25 * Math.sin(t * 2.2));
    ctx.restore();
  },
};
