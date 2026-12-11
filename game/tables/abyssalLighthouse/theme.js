import { artRandom, glow, label, withAlpha, FONT_DISPLAY } from '../../render/canvasKit.js';

// ABYSSAL LIGHTHOUSE: a lighthouse on a storm-black reef whose lamp reaches down into the deep,
// where an anglerfish the size of a ship waits with its own light. Teal water, amber lamplight.
export const theme = {
  id: 'abyssalLighthouse',
  name: 'ABYSSAL LIGHTHOUSE',
  tagline: 'THE LAMP WAKES THE DEEP',
  palette: {
    gi: '#ffd9a0', flasher: '#ff5a2a',
    cabinet: '#3a2412', cabinetDark: '#160c05', rail: '#c3ced3', railWood: '#7a5634', plasticEdge: '#9be8ff',
    plastic: '#1f8aa1', plasticDark: '#0a3442', rubber: '#ff8a3a', flipper: '#f6efe2', glow: '#ffcf6e',
    insert: '#ffb347', ladder: '#ffcf6e', bumperCap: '#ffd27a', bumperRing: '#13697d', bumperGlow: '#ffb347',
    bumperMark: '✦', target: '#ff6a3d', standup: '#5fe1ff', lane: '#ffd27a', spinner: '#d8f4ff',
    apron: '#3f5a63', title: '#ffd98a', ballReflect: 'rgba(60,200,230,0.6)', hud: '#ffcf6e', hud2: '#5fe1ff',
    bg: '#03121a', bgPanel: '#041b26',
  },

  paintPlayfield(ctx) {
    const R = artRandom(11);
    const sea = ctx.createLinearGradient(0, 0, 0, 1000);
    sea.addColorStop(0, '#0f5d70');
    sea.addColorStop(0.35, '#0a3f50');
    sea.addColorStop(0.7, '#052735');
    sea.addColorStop(1, '#021620');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, 500, 1000);

    // Lamplight falling from the lighthouse at the head of the table.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const a = (62 + i * 7 + R() * 3) * Math.PI / 180;
      const spread = (2 + R() * 2.5) * Math.PI / 180;
      const g = ctx.createRadialGradient(250, -60, 10, 250, -60, 980);
      g.addColorStop(0, 'rgba(255,214,140,0.20)');
      g.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(250, -60);
      ctx.lineTo(250 + Math.cos(a - spread) * 1200, -60 + Math.sin(a - spread) * 1200);
      ctx.lineTo(250 + Math.cos(a + spread) * 1200, -60 + Math.sin(a + spread) * 1200);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Caustic ripples near the surface.
    ctx.strokeStyle = 'rgba(160,240,255,0.07)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) {
      const x = R() * 500;
      const y = 40 + R() * 380;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 20, y - 10, x + 40, y + 12, x + 60 + R() * 20, y);
      ctx.stroke();
    }

    // Sonar rings round the mission ladder.
    for (let r = 70; r < 230; r += 26) {
      ctx.strokeStyle = `rgba(95,225,255,${0.16 - r / 1800})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(233, 718, r, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }

    // The sunken lighthouse painted across the middle of the playfield.
    ctx.save();
    ctx.globalAlpha = 0.6;
    const baseY = 560;
    const topY = 330;
    ctx.fillStyle = '#0b1c22';
    ctx.beginPath();
    ctx.moveTo(150, baseY + 18); ctx.quadraticCurveTo(190, baseY - 14, 233, baseY - 6);
    ctx.quadraticCurveTo(280, baseY - 16, 318, baseY + 18); ctx.closePath(); ctx.fill();
    const tower = ctx.createLinearGradient(205, 0, 261, 0);
    tower.addColorStop(0, '#8d7e62'); tower.addColorStop(0.45, '#efe2c4'); tower.addColorStop(1, '#6f624b');
    ctx.fillStyle = tower;
    ctx.beginPath();
    ctx.moveTo(207, baseY); ctx.lineTo(220, topY); ctx.lineTo(246, topY); ctx.lineTo(259, baseY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8442c';
    for (const [y0, y1] of [[380, 410], [450, 480], [520, 548]]) {
      const w0 = 13 + (y0 - topY) / (baseY - topY) * 13;
      const w1 = 13 + (y1 - topY) / (baseY - topY) * 13;
      ctx.beginPath();
      ctx.moveTo(233 - w0, y0); ctx.lineTo(233 + w0, y0); ctx.lineTo(233 + w1, y1); ctx.lineTo(233 - w1, y1); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(214, topY - 6, 38, 6);
    ctx.fillStyle = '#ffe3a0';
    ctx.fillRect(220, topY - 26, 26, 20);
    ctx.fillStyle = '#3a1d14';
    ctx.beginPath(); ctx.moveTo(216, topY - 26); ctx.lineTo(233, topY - 42); ctx.lineTo(250, topY - 26); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 233, 312, 80, '#ffcf6e', 0.55);
    ctx.restore();

    // The anglerfish whose teeth are the drop targets.
    ctx.save();
    ctx.fillStyle = 'rgba(2,10,14,0.78)';
    ctx.beginPath();
    ctx.ellipse(236, 600, 96, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(95,225,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(236, 600, 96, 42, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(236, 600, 96, 42, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#e9f7f2';
    for (let i = 0; i < 9; i++) {
      const x = 170 + i * 15;
      ctx.beginPath(); ctx.moveTo(x, 612); ctx.lineTo(x + 6, 626); ctx.lineTo(x + 12, 612); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#3f6b72';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(300, 568); ctx.quadraticCurveTo(318, 520, 300, 500); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 300, 498, 30, '#a8ffef', 0.9);
    glow(ctx, 160, 588, 16, '#ff6a3d', 0.9);
    ctx.restore();

    // Kelp at the sides and sand by the flippers.
    for (const side of [0, 1]) {
      for (let k = 0; k < 5; k++) {
        const x0 = side ? 330 + k * 14 : 112 - k * 14;
        ctx.strokeStyle = `rgba(40,${120 + k * 12},90,0.45)`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x0, 940);
        for (let y = 940; y > 840 - k * 8; y -= 12) ctx.lineTo(x0 + Math.sin(y * 0.08 + k) * 6, y);
        ctx.stroke();
      }
    }
    const sand = ctx.createLinearGradient(0, 860, 0, 1000);
    sand.addColorStop(0, 'rgba(210,180,120,0)');
    sand.addColorStop(1, 'rgba(210,180,120,0.25)');
    ctx.fillStyle = sand;
    ctx.fillRect(0, 860, 500, 140);

    // Rising bubbles.
    for (let i = 0; i < 70; i++) {
      const x = R() * 440 + 20;
      const y = R() * 900 + 40;
      const r = 1 + R() * 4;
      ctx.strokeStyle = `rgba(200,250,255,${0.12 + R() * 0.25})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    }

    // Brass plate behind the top lanes.
    ctx.fillStyle = 'rgba(255,200,110,0.12)';
    ctx.fillRect(280, 98, 128, 66);
    label(ctx, 'LIGHT S-E-A FOR BONUS X', 344, 174, 7, 'rgba(255,230,180,0.7)');
    label(ctx, 'LENS', 37, 378, 7, 'rgba(200,245,255,0.8)');
  },

  paintSlingDecal(ctx, s) {
    const cx = (s.a[0] + s.b[0] + s.c[0]) / 3;
    const cy = (s.a[1] + s.b[1] + s.c[1]) / 3;
    ctx.strokeStyle = 'rgba(255,230,170,0.75)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 6 + i * 6, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  },

  // The backglass art, painted once (380 x 720 screen pixels).
  paintBackglass(ctx, w, h) {
    const R = artRandom(5);
    const sky = ctx.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, '#050b1e');
    sky.addColorStop(0.6, '#13284a');
    sky.addColorStop(1, '#2b4766');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 380);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,240,${0.3 + R() * 0.7})`;
      ctx.fillRect(R() * w, R() * 300, 1.4, 1.4);
    }
    glow(ctx, 304, 200, 90, '#cfe4ff', 0.35);
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath(); ctx.arc(304, 200, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#13284a';
    ctx.beginPath(); ctx.arc(316, 194, 24, 0, Math.PI * 2); ctx.fill();
    // Storm clouds.
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(8,14,28,${0.4 + R() * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(R() * w, 230 + R() * 90, 40 + R() * 60, 10 + R() * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The sea.
    const water = ctx.createLinearGradient(0, 360, 0, h);
    water.addColorStop(0, '#0d4a60');
    water.addColorStop(0.3, '#073142');
    water.addColorStop(1, '#010a10');
    ctx.fillStyle = water;
    ctx.fillRect(0, 360, w, h - 360);
    // Reef and the lighthouse.
    ctx.fillStyle = '#0c1216';
    ctx.beginPath();
    ctx.moveTo(60, 380); ctx.lineTo(110, 340); ctx.lineTo(150, 350); ctx.lineTo(190, 322); ctx.lineTo(240, 336);
    ctx.lineTo(282, 352); ctx.lineTo(320, 384); ctx.closePath(); ctx.fill();
    const tower = ctx.createLinearGradient(160, 0, 220, 0);
    tower.addColorStop(0, '#7d705a'); tower.addColorStop(0.45, '#f4e8cc'); tower.addColorStop(1, '#5d523f');
    ctx.fillStyle = tower;
    ctx.beginPath(); ctx.moveTo(162, 338); ctx.lineTo(176, 168); ctx.lineTo(206, 168); ctx.lineTo(220, 338); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8442c';
    for (const [y0, y1] of [[200, 228], [260, 288], [312, 338]]) {
      const f0 = (y0 - 168) / 170;
      const f1 = (y1 - 168) / 170;
      ctx.beginPath();
      ctx.moveTo(176 - f0 * 14, y0); ctx.lineTo(206 + f0 * 14, y0); ctx.lineTo(206 + f1 * 14, y1); ctx.lineTo(176 - f1 * 14, y1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#1d1d1d';
    ctx.fillRect(168, 160, 46, 8);
    ctx.strokeStyle = '#1d1d1d'; ctx.lineWidth = 1.5;
    for (let x = 170; x <= 212; x += 6) { ctx.beginPath(); ctx.moveTo(x, 160); ctx.lineTo(x, 150); ctx.stroke(); }
    ctx.fillRect(168, 148, 46, 2);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(176, 128, 30, 22);
    ctx.fillStyle = '#3a1d14';
    ctx.beginPath(); ctx.moveTo(172, 128); ctx.lineTo(191, 108); ctx.lineTo(210, 128); ctx.closePath(); ctx.fill();
    // Waves breaking on the reef.
    ctx.strokeStyle = 'rgba(190,240,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const y = 368 + i * 9;
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.07 + i * 1.7) * 3);
      ctx.stroke();
    }
    // The anglerfish in the deep.
    ctx.save();
    ctx.fillStyle = '#04141b';
    ctx.beginPath();
    ctx.moveTo(30, 560);
    ctx.bezierCurveTo(40, 470, 220, 440, 300, 520);
    ctx.bezierCurveTo(330, 560, 320, 640, 250, 650);
    ctx.bezierCurveTo(170, 666, 60, 640, 30, 560);
    ctx.fill();
    ctx.strokeStyle = 'rgba(95,225,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#010608';
    ctx.beginPath();
    ctx.moveTo(150, 560); ctx.quadraticCurveTo(250, 520, 316, 560); ctx.quadraticCurveTo(250, 640, 150, 600); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eaf7f4';
    for (let i = 0; i < 9; i++) {
      const x = 170 + i * 16;
      const y = 553 - Math.sin(i / 8 * Math.PI) * 14;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 18); ctx.lineTo(x + 11, y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 4, y + 52 - i); ctx.lineTo(x + 9, y + 36 - i); ctx.lineTo(x + 14, y + 52 - i); ctx.closePath(); ctx.fill();
    }
    glow(ctx, 112, 528, 26, '#ff5a2d', 1);
    ctx.fillStyle = '#ffd9c0';
    ctx.beginPath(); ctx.arc(112, 528, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3d6a70';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(150, 478); ctx.quadraticCurveTo(170, 420, 238, 432); ctx.stroke();
    ctx.restore();
    // The diving bell on its chain.
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(318, 360); ctx.lineTo(318, 448); ctx.stroke();
    ctx.setLineDash([]);
    const brass = ctx.createLinearGradient(296, 0, 340, 0);
    brass.addColorStop(0, '#6b4a1a'); brass.addColorStop(0.5, '#f0c870'); brass.addColorStop(1, '#5a3c12');
    ctx.fillStyle = brass;
    ctx.beginPath(); ctx.moveTo(298, 490); ctx.quadraticCurveTo(298, 446, 318, 446); ctx.quadraticCurveTo(338, 446, 338, 490); ctx.closePath(); ctx.fill();
    glow(ctx, 318, 472, 14, '#ffe28a', 1);
    // Bubbles.
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(200,250,255,${0.15 + R() * 0.3})`;
      ctx.beginPath(); ctx.arc(R() * w, 400 + R() * 300, 1 + R() * 4, 0, Math.PI * 2); ctx.stroke();
    }
  },

  // What moves on the backglass: the lamp's turning beam and the lure's pulse.
  paintBackglassLive(ctx, w, h, t, rendered = false) {
    // Lamp and lure positions: in the rendered scene, or in the painted fallback.
    const [lx, ly] = rendered ? [231, 272] : [191, 139];
    const [ux, uy] = rendered ? [102, 405] : [238, 432];
    const a = t * 1.1;
    const s = Math.cos(a);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const len = 420;
    const dir = s >= 0 ? 1 : -1;
    const g = ctx.createLinearGradient(lx, ly, lx + dir * len, ly);
    g.addColorStop(0, `rgba(255,230,160,${0.55 * Math.abs(s)})`);
    g.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + dir * len, ly - 70 * Math.abs(s) - 18);
    ctx.lineTo(lx + dir * len, ly + 70 * Math.abs(s) + 18);
    ctx.closePath();
    ctx.fill();
    glow(ctx, lx, ly, 46, '#ffe9b0', 0.7 + 0.3 * Math.abs(s));
    glow(ctx, ux, uy, 34 + Math.sin(t * 3) * 6, '#a8ffef', 0.9);
    ctx.restore();
  },
};

export function titleFont(size) {
  return `bold ${size}px ${FONT_DISPLAY}`;
}

export { withAlpha };
