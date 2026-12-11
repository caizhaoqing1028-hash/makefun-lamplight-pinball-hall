import { artRandom, glow, label } from '../../render/canvasKit.js';

// KOI LANTERN GARDEN: a moonlit water garden. The playfield is the pond itself, with lily pads,
// ripples and koi under the glass; a red lacquer moon bridge and a waterfall are its two ramps,
// and seven paper lanterns hang round the whirlpool at its centre.
// Koi of the garden: body colours and the patches each kind wears, in body units (x across the
// body's half width, y along its length, head at -0.5).
const KOI = {
  kohaku: { body: ['#fbf7f0', '#ddd2c4'], fin: 'rgba(255,236,226,0.6)',
    patches: [['#e5381c', 0, -0.36, 0.75, 0.08], ['#e5381c', 0.15, -0.1, 0.9, 0.12, 0.2], ['#e5381c', -0.1, 0.16, 0.75, 0.08, -0.2]] },
  showa: { body: ['#34343a', '#0c0c10'], fin: 'rgba(235,225,215,0.5)',
    patches: [['#e0441e', 0.1, -0.3, 0.85, 0.12], ['#f2ece2', -0.25, -0.06, 0.6, 0.09, 0.3], ['#e0441e', 0.05, 0.14, 0.75, 0.08], ['#f2ece2', 0.35, 0.24, 0.4, 0.05]] },
  ogon: { body: ['#ffe08a', '#d6952a'], fin: 'rgba(255,222,150,0.6)', patches: [['rgba(255,248,210,0.55)', 0, -0.12, 0.35, 0.3]] },
  tancho: { body: ['#fbf7f0', '#d9cfc2'], fin: 'rgba(255,240,236,0.6)', patches: [['#e2301a', 0, -0.36, 0.55, 0.055]] },
  orange: { body: ['#ffa24a', '#e0641e'], fin: 'rgba(255,190,130,0.6)', patches: [['#fff4e8', 0, -0.4, 0.6, 0.06]] },
  sanke: { body: ['#fbf7f0', '#ddd2c4'], fin: 'rgba(255,236,226,0.6)',
    patches: [['#e5381c', 0.1, -0.3, 0.8, 0.1], ['#e5381c', -0.1, 0.05, 0.7, 0.09], ['#141414', 0.45, -0.16, 0.22, 0.03], ['#141414', -0.4, 0.14, 0.2, 0.025], ['#141414', 0.3, 0.22, 0.15, 0.02]] },
};

function koiBody(ctx, len, w) {
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.5);
  ctx.bezierCurveTo(w * 0.95, -len * 0.47, w, -len * 0.12, w * 0.78, len * 0.08);
  ctx.bezierCurveTo(w * 0.52, len * 0.26, w * 0.18, len * 0.33, 0, len * 0.35);
  ctx.bezierCurveTo(-w * 0.18, len * 0.33, -w * 0.52, len * 0.26, -w * 0.78, len * 0.08);
  ctx.bezierCurveTo(-w, -len * 0.12, -w * 0.95, -len * 0.47, 0, -len * 0.5);
  ctx.closePath();
}

// One koi seen from above, its head pointing along `angle` (0 = up the table), with a shadow on the
// pond floor, translucent fins, a flowing tail turned by `sway`, its pattern and a sheen.
function drawKoi(ctx, x, y, angle, len, kind, sway = 0) {
  const k = KOI[kind];
  const w = len * 0.24;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.save();
  ctx.translate(len * 0.06, len * 0.08);
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#021220';
  koiBody(ctx, len, w);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = k.fin;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * w * 0.72, -len * 0.2);
    ctx.rotate(s * 0.85);
    ctx.beginPath(); ctx.ellipse(s * w * 0.38, 0, w * 0.6, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, len * 0.32);
  ctx.rotate(sway);
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, 0);
  ctx.bezierCurveTo(-w * 1.05, len * 0.12, -w * 1.2, len * 0.3, -w * 0.55, len * 0.37);
  ctx.quadraticCurveTo(0, len * 0.2, w * 0.55, len * 0.37);
  ctx.bezierCurveTo(w * 1.2, len * 0.3, w * 1.05, len * 0.12, w * 0.2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, k.body[1]);
  g.addColorStop(0.5, k.body[0]);
  g.addColorStop(1, k.body[1]);
  koiBody(ctx, len, w);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  koiBody(ctx, len, w);
  ctx.clip();
  for (const [c, px, py, rx, ry, rot = 0] of k.patches) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(px * w, py * len, rx * w, ry * len, rot, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 0.6;
  for (let yy = -len * 0.34; yy < len * 0.3; yy += len * 0.055) {
    ctx.beginPath(); ctx.moveTo(-w, yy); ctx.quadraticCurveTo(0, yy + len * 0.03, w, yy); ctx.stroke();
  }
  const sheen = ctx.createLinearGradient(-w, 0, w, 0);
  sheen.addColorStop(0.32, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.3)');
  sheen.addColorStop(0.68, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-w, -len * 0.5, w * 2, len);
  ctx.restore();
  ctx.fillStyle = '#0c0c0c';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * w * 0.42, -len * 0.4, Math.max(1, len * 0.018), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawPad(ctx, x, y, r, a) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#6fcf62');
  g.addColorStop(1, '#1f6a32');
  ctx.fillStyle = 'rgba(0,20,30,0.3)';
  ctx.beginPath(); ctx.arc(x + 2, y + 3, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a + 0.3, a + Math.PI * 2 - 0.3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(210,255,200,0.4)';
  ctx.lineWidth = 0.8;
  for (let v = 0; v < 7; v++) {
    const b = a + 0.6 + v * 0.8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b) * r * 0.9, y + Math.sin(b) * r * 0.9); ctx.stroke();
  }
}

function drawLotus(ctx, x, y, r) {
  for (let layer = 0; layer < 3; layer++) {
    const n = 8 - layer * 2;
    const rr = r * (1 - layer * 0.28);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + layer * 0.4;
      ctx.save();
      ctx.translate(x + Math.cos(a) * rr * 0.42, y + Math.sin(a) * rr * 0.42);
      ctx.rotate(a + Math.PI / 2);
      const g = ctx.createLinearGradient(0, -rr * 0.5, 0, rr * 0.5);
      g.addColorStop(0, '#fff2f7');
      g.addColorStop(1, layer === 2 ? '#ff5f9e' : '#f489b5');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.22, rr * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = '#ffd34a';
  ctx.beginPath(); ctx.arc(x, y, r * 0.15, 0, Math.PI * 2); ctx.fill();
}

function drawBlossom(ctx, x, y, r, rot) {
  for (let p = 0; p < 5; p++) {
    const a = rot + (p * 2 * Math.PI) / 5;
    ctx.fillStyle = p % 2 ? '#ffd3e2' : '#ffadc9';
    ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.36, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#d6447a';
  ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, Math.PI * 2); ctx.fill();
}

// A cherry branch: a tapering dark limb with twigs, covered in five-petal blossoms.
function drawBranch(ctx, pts, R) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2a1410';
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.lineWidth = 7 - i * 1.8;
    ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
  }
  for (let i = 0; i < 34; i++) {
    const seg = Math.floor(R() * (pts.length - 1));
    const u = R();
    const x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u + (R() - 0.5) * 26;
    const y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u + (R() - 0.5) * 26;
    if (i % 4 === 0) {
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u); ctx.lineTo(x, y); ctx.stroke();
    }
    drawBlossom(ctx, x, y, 4 + R() * 3, R() * 6);
  }
}

// Seigaiha: rows of gold wave scales across the foot of the table, each row overlapping the last.
function seigaiha(ctx, y0, y1) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y0, 500, y1 - y0); ctx.clip();
  for (let row = 0, y = y0; y < y1 + 12; row++, y += 9) {
    for (let x = -16 + (row % 2) * 12; x < 520; x += 24) {
      ctx.fillStyle = '#0b2a46';
      ctx.beginPath(); ctx.arc(x, y + 12, 12, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(240,200,120,0.45)';
      ctx.lineWidth = 1;
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(x, y + 12, k * 3.8, Math.PI, 0); ctx.stroke(); }
    }
  }
  ctx.restore();
}

export const theme = {
  id: 'koiLanternGarden',
  name: 'KOI LANTERN GARDEN',
  tagline: 'LIGHT THE SEVEN LANTERNS',
  palette: {
    cabinetWood: '#7a1822',
    gi: '#ffb98a', flasher: '#ff4a6a',
    cabinet: '#2a0c12', cabinetDark: '#120408', rail: '#d8dde6', railWood: '#3a1418', plasticEdge: '#ffc2cf',
    plastic: '#d02a3c', plasticDark: '#5a0c18', rubber: '#fff1e2', flipper: '#fff4ea', glow: '#ff9a5a',
    insert: '#ffb84a', ladder: '#ff8ab0', bumperCap: '#ffd2e2', bumperRing: '#24163e', bumperGlow: '#ff6a8a',
    bumperMark: '✿', target: '#ff5a4a', standup: '#ff7a3a', lane: '#ffe6b8', spinner: '#ffd8a0',
    apron: '#2a1420', title: '#ffd2e2', ballReflect: 'rgba(255,140,170,0.55)', hud: '#ffb0c8', hud2: '#ffc46a',
    bg: '#080614', bgPanel: '#140c22', dmd: '#ff8a5a',
  },

  paintPlayfield(ctx) {
    const R = artRandom(77);
    // The pond: lit teal in the middle, deep blue at the edges.
    const pond = ctx.createRadialGradient(233, 520, 40, 233, 520, 640);
    pond.addColorStop(0, '#2c8199');
    pond.addColorStop(0.5, '#175072');
    pond.addColorStop(1, '#0a2440');
    ctx.fillStyle = pond;
    ctx.fillRect(0, 0, 500, 1000);
    // Caustics: the moonlight wobbling on the pond floor.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 190; i++) {
      const cx = R() * 500, cy = R() * 1000, rr = 9 + R() * 20;
      ctx.strokeStyle = `rgba(120,225,255,${0.04 + R() * 0.05})`;
      ctx.beginPath();
      for (let k = 0; k <= 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const m = rr * (0.72 + 0.32 * Math.sin(a * 3 + i));
        const px = cx + Math.cos(a) * m, py = cy + Math.sin(a) * m * 0.8;
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    glow(ctx, 236, 236, 110, '#bfe0ff', 0.22);
    ctx.restore();
    // Ripples spreading from the whirlpool.
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 8; i++) {
      ctx.strokeStyle = `rgba(190,240,255,${0.22 - i * 0.025})`;
      ctx.beginPath(); ctx.arc(233, 392, 44 + i * 20, 0, Math.PI * 2); ctx.stroke();
    }
    // The moon's reflection behind the bumpers.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(235,245,255,${0.2 - i * 0.026})`;
      ctx.fillRect(196 + Math.sin(i * 2) * 8, 196 + i * 14, 80 - i * 8, 3);
    }
    // Koi of four kinds glide under the surface: big ones in the open water low on the table,
    // smaller ones up among the ramps.
    drawKoi(ctx, 62, 925, -0.35, 132, 'kohaku', 0.25);
    drawKoi(ctx, 404, 930, 0.42, 124, 'showa', -0.3);
    drawKoi(ctx, 98, 330, 2.7, 96, 'ogon', 0.2);
    drawKoi(ctx, 368, 345, -2.75, 88, 'tancho', -0.25);
    drawKoi(ctx, 160, 112, 1.35, 62, 'orange', 0.3);
    drawKoi(ctx, 238, 975, 1.57, 70, 'sanke', 0.2);
    // Lily pads, some in flower.
    const pads = [[78, 455, 18, true], [400, 270, 19, true], [300, 550, 13, false], [158, 628, 14, false], [314, 640, 12, true],
      [92, 210, 13, false], [440, 840, 16, true], [28, 840, 13, false], [300, 905, 14, false], [168, 905, 12, true], [452, 600, 11, false], [210, 140, 11, false]];
    for (const [x, y, r, bloom] of pads) {
      drawPad(ctx, x, y, r, R() * Math.PI * 2);
      if (bloom) drawLotus(ctx, x + r * 0.15, y - r * 0.1, r * 0.95);
    }
    // Cherry branches reaching over the top of the pond.
    drawBranch(ctx, [[18, 70], [70, 96], [118, 150], [150, 200]], R);
    drawBranch(ctx, [[482, 60], [430, 78], [392, 70], [350, 86]], R);
    // Drifting petals.
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,${175 + R() * 60},${205 + R() * 40},${0.35 + R() * 0.4})`;
      ctx.beginPath(); ctx.ellipse(R() * 500, R() * 1000, 2.8, 1.6, R() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // Stepping stones up the middle to the mission ladder.
    ctx.fillStyle = 'rgba(190,180,165,0.45)';
    for (const [x, y, r] of [[233, 822, 12], [212, 800, 9], [254, 790, 9]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); }
    // Red lacquer moon gate round the mission ladder, studded with gold.
    ctx.strokeStyle = '#c4243a';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(233, 720, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,205,120,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(233, 720, 77, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(233 + Math.cos(a) * 70, 720 + Math.sin(a) * 70, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    // Gold waves along the foot of the table.
    seigaiha(ctx, 946, 1000);
    ctx.fillStyle = 'rgba(255,215,160,0.12)';
    ctx.fillRect(280, 98, 128, 66);
    label(ctx, 'LIGHT K-O-I FOR BONUS X', 344, 174, 7, 'rgba(255,235,205,0.9)');
    label(ctx, 'THE WHIRLPOOL', 233, 446, 7, 'rgba(215,245,255,0.95)');
    label(ctx, 'CHIME', 429, 378, 7, 'rgba(255,235,205,0.9)');
  },

  paintSlingDecal(ctx, s) {
    const cx = (s.a[0] + s.b[0] + s.c[0]) / 3;
    const cy = (s.a[1] + s.b[1] + s.c[1]) / 3 + 6;
    for (let p = 0; p < 5; p++) {
      const b = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = 'rgba(255,210,226,0.85)';
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(b) * 5, cy + Math.sin(b) * 5, 3, 5, b + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
    }
  },

  paintBackglass(ctx, w, h) {
    const R = artRandom(19);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#05051a');
    sky.addColorStop(0.5, '#1a1440');
    sky.addColorStop(0.62, '#0c2440');
    sky.addColorStop(1, '#03080f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,255,255,${R() * 0.7})`; ctx.fillRect(R() * w, R() * h * 0.55, 1.4, 1.4); }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 250, 170, 120, '#c8dcff', 0.4);
    ctx.restore();
    ctx.fillStyle = '#f4f2e6';
    ctx.beginPath(); ctx.arc(250, 170, 52, 0, Math.PI * 2); ctx.fill();
    // Hills and the pagoda.
    ctx.fillStyle = '#0c0f22';
    ctx.beginPath(); ctx.moveTo(0, 470);
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 420 - Math.sin(x * 0.012) * 60 - R() * 8);
    ctx.lineTo(w, 470); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const pw = 90 - i * 14, y = 420 - i * 40;
      ctx.fillStyle = '#1a0c14';
      ctx.fillRect(90 - pw / 2 + 10, y - 26, pw - 20, 26);
      ctx.fillStyle = '#3a0a14';
      ctx.beginPath(); ctx.moveTo(90 - pw / 2 - 8, y - 22); ctx.quadraticCurveTo(90, y - 40, 90 + pw / 2 + 8, y - 22); ctx.lineTo(90 + pw / 2 - 6, y - 30); ctx.lineTo(90 - pw / 2 + 6, y - 30); ctx.closePath(); ctx.fill();
    }
    // The pond with the moon bridge.
    const water = ctx.createLinearGradient(0, 470, 0, h);
    water.addColorStop(0, '#0e2a44');
    water.addColorStop(1, '#040a14');
    ctx.fillStyle = water;
    ctx.fillRect(0, 470, w, h - 470);
    ctx.strokeStyle = '#c8283a';
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(250, 600, 120, Math.PI, 0); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(250, 600, 100, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; ctx.beginPath(); ctx.moveTo(250 + Math.cos(a) * 100, 600 + Math.sin(a) * 100); ctx.lineTo(250 + Math.cos(a) * 120, 600 + Math.sin(a) * 120); ctx.stroke(); }
    // The great koi leaping.
    ctx.save();
    ctx.translate(170, 520); ctx.rotate(-0.7);
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 64, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff2e6';
    ctx.beginPath(); ctx.ellipse(0, -24, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(-28, 96); ctx.lineTo(28, 96); ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  paintBackglassLive(ctx, w, h, t, rendered = false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Paper lanterns swaying, and fireflies over the water.
    const lanterns = rendered ? [[78, 317], [150, 313], [222, 318], [298, 312], [364, 314]] : [[40, 330], [110, 300], [270, 300], [340, 330]];
    lanterns.forEach(([x, y], i) => {
      const sway = Math.sin(t * 1.6 + i) * 3;
      glow(ctx, x + sway, y, 26, '#ff7a3a', 0.65 + 0.2 * Math.sin(t * 5 + i * 2));
      glow(ctx, x + sway, y, 9, '#ffe0a0', 0.9);
    });
    for (let i = 0; i < 10; i++) {
      const fx = 30 + ((i * 53 + t * 10 * (i % 3 + 1)) % 320);
      const fy = 500 + Math.sin(t * 1.1 + i) * 30 + (i % 5) * 34;
      glow(ctx, fx, fy, 6, '#fff0a0', 0.4 + 0.5 * Math.sin(t * 3 + i));
    }
    for (let i = 0; i < 5; i++) {
      const y = 560 + i * 30 + Math.sin(t + i) * 2;
      ctx.fillStyle = `rgba(200,220,255,${0.05 + 0.03 * Math.sin(t * 2 + i)})`;
      ctx.fillRect(130 + Math.sin(t * 0.8 + i) * 10, y, 120 - i * 12, 2);
    }
    ctx.restore();
  },
};
