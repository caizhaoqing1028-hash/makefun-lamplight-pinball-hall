import { artRandom, glow, label } from '../../render/canvasKit.js';

// KOI LANTERN GARDEN: a moonlit water garden. The playfield is the pond itself, with lily pads,
// ripples and koi under the glass; a red lacquer moon bridge and a waterfall are its two ramps,
// and seven paper lanterns hang round the whirlpool at its centre.
export const theme = {
  id: 'koiLanternGarden',
  name: 'KOI LANTERN GARDEN',
  tagline: 'LIGHT THE SEVEN LANTERNS',
  palette: {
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
    const pond = ctx.createRadialGradient(233, 420, 30, 233, 480, 640);
    pond.addColorStop(0, '#1d4f66');
    pond.addColorStop(0.45, '#0f2e44');
    pond.addColorStop(1, '#060f1e');
    ctx.fillStyle = pond;
    ctx.fillRect(0, 0, 500, 1000);
    // Ripple rings spreading from the whirlpool and from a few raindrops.
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 9; i++) {
      ctx.strokeStyle = `rgba(160,220,255,${0.16 - i * 0.014})`;
      ctx.beginPath(); ctx.arc(233, 392, 44 + i * 22, 0, Math.PI * 2); ctx.stroke();
    }
    for (let k = 0; k < 9; k++) {
      const x = 60 + R() * 380, y = 160 + R() * 700;
      for (let i = 1; i < 4; i++) {
        ctx.strokeStyle = `rgba(190,230,255,${0.13 - i * 0.03})`;
        ctx.beginPath(); ctx.ellipse(x, y, i * 9, i * 6, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    // Koi gliding under the surface.
    const koi = [[110, 300, 0.8, '#ff7a2a'], [360, 600, -2.3, '#fff2e6'], [150, 680, 2.6, '#ff5a2a'], [330, 330, -0.4, '#ffb84a'], [80, 900, 1.2, '#ff7a2a']];
    for (const [x, y, a, c] of koi) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-10, 34); ctx.lineTo(10, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c === '#fff2e6' ? '#ff4a2a' : '#fff2e6';
      ctx.beginPath(); ctx.ellipse(0, -6, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Lily pads, each with its notch, and a few pink blossoms.
    const pads = [[78, 360, 20], [392, 300, 18], [300, 520, 16], [140, 610, 18], [360, 690, 15], [96, 220, 14], [420, 820, 14], [56, 830, 13]];
    for (const [x, y, r] of pads) {
      const a = R() * Math.PI * 2;
      ctx.fillStyle = 'rgba(40,120,60,0.72)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a + 0.35, a + Math.PI * 2 - 0.35); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(140,220,140,0.45)';
      ctx.lineWidth = 1;
      for (let v = 0; v < 6; v++) {
        const b = a + 0.6 + v * 0.95;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b) * r * 0.85, y + Math.sin(b) * r * 0.85); ctx.stroke();
      }
      if (R() < 0.6) {
        for (let p = 0; p < 6; p++) {
          const b = (p / 6) * Math.PI * 2;
          ctx.fillStyle = p % 2 ? '#ffd2e2' : '#ff9ab8';
          ctx.beginPath(); ctx.ellipse(x + Math.cos(b) * 4, y + Math.sin(b) * 4, 3, 6, b + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ffe08a';
        ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Drifting cherry petals.
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(255,${170 + R() * 60},${200 + R() * 40},${0.25 + R() * 0.35})`;
      ctx.beginPath(); ctx.ellipse(R() * 500, R() * 1000, 2.5, 1.4, R() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // Moon reflection behind the bumpers.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 236, 236, 90, '#c8dcff', 0.28);
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(230,240,255,${0.16 - i * 0.02})`;
      ctx.fillRect(196 + Math.sin(i * 2) * 8, 196 + i * 14, 80 - i * 8, 3);
    }
    // Stepping stones up the middle to the mission ladder.
    ctx.fillStyle = 'rgba(160,150,140,0.35)';
    for (const [x, y, r] of [[233, 820, 12], [214, 800, 9], [252, 790, 9]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); }
    // Red lacquer ring round the mission ladder, like a moon gate.
    ctx.strokeStyle = 'rgba(208,42,60,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(233, 720, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,200,120,0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(233, 720, 76, 0, Math.PI * 2); ctx.stroke();
    // Bamboo along the sides.
    for (const x0 of [28, 472]) {
      ctx.strokeStyle = 'rgba(90,150,70,0.45)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x0, 250); ctx.lineTo(x0, 520); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,40,20,0.6)';
      ctx.lineWidth = 2;
      for (let y = 280; y < 520; y += 46) { ctx.beginPath(); ctx.moveTo(x0 - 4, y); ctx.lineTo(x0 + 4, y); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(255,215,160,0.1)';
    ctx.fillRect(280, 98, 128, 66);
    label(ctx, 'LIGHT K-O-I FOR BONUS X', 344, 174, 7, 'rgba(255,230,200,0.8)');
    label(ctx, 'THE WHIRLPOOL', 233, 446, 7, 'rgba(200,236,255,0.85)');
    label(ctx, 'CHIME', 429, 378, 7, 'rgba(255,230,200,0.8)');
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
