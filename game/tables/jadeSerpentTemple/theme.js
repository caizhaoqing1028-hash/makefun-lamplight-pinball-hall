import { artRandom, glow, label } from '../../render/canvasKit.js';

// JADE SERPENT TEMPLE: a stepped temple deep in the jungle, its stones carved with a jade serpent
// whose two ramps are its head and tail. Gold rails, jade plastics, red rubbers and fire.
// A broad jungle leaf with its midrib and veins, growing from (x, y) along `angle` (0 = up).
function drawLeaf(ctx, x, y, angle, len, w) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,15,5,0.35)';
  ctx.beginPath(); ctx.moveTo(4, 4); ctx.bezierCurveTo(w + 4, -len * 0.25, w * 0.8 + 4, -len * 0.75, 4, -len + 4); ctx.bezierCurveTo(-w * 0.8 + 4, -len * 0.75, -w + 4, -len * 0.25, 4, 4); ctx.fill();
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, '#14582a');
  g.addColorStop(0.5, '#3fa04e');
  g.addColorStop(1, '#14582a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(w, -len * 0.25, w * 0.8, -len * 0.75, 0, -len); ctx.bezierCurveTo(-w * 0.8, -len * 0.75, -w, -len * 0.25, 0, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(200,255,190,0.4)';
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.95); ctx.stroke();
  ctx.lineWidth = 0.7;
  for (let k = 1; k < 9; k++) {
    const yy = -len * k / 10;
    const ww = w * Math.sin((Math.PI * k) / 10) * 0.9;
    ctx.beginPath();
    ctx.moveTo(0, yy); ctx.quadraticCurveTo(ww * 0.5, yy - len * 0.03, ww, yy - len * 0.07);
    ctx.moveTo(0, yy); ctx.quadraticCurveTo(-ww * 0.5, yy - len * 0.03, -ww, yy - len * 0.07);
    ctx.stroke();
  }
  ctx.restore();
}

export const theme = {
  id: 'jadeSerpentTemple',
  name: 'JADE SERPENT TEMPLE',
  tagline: 'THE SERPENT WAKES',
  palette: {
    cabinetWood: '#4a2e18',
    gi: '#ffc880', flasher: '#ff3a2a',
    cabinet: '#2a1a0c', cabinetDark: '#100904', rail: '#e6c66e', railWood: '#6b4a2c', plasticEdge: '#a8ffd0',
    plastic: '#1ea56b', plasticDark: '#0a4228', rubber: '#e8402a', flipper: '#f5ecd2', glow: '#ffb43a',
    insert: '#ffcc33', ladder: '#5dffa8', bumperCap: '#ffe08a', bumperRing: '#0e5a38', bumperGlow: '#ff8a2a',
    bumperMark: '◆', target: '#e8402a', standup: '#ff8a2a', lane: '#ffe08a', spinner: '#ffd27a',
    apron: '#3a2a18', title: '#ffe08a', ballReflect: 'rgba(60,220,140,0.6)', hud: '#ffcf5a', hud2: '#5dffa8',
    bg: '#03140c', bgPanel: '#082617', dmd: '#ff9a2e',
  },

  paintPlayfield(ctx) {
    const R = artRandom(41);
    const floor = ctx.createLinearGradient(0, 0, 0, 1000);
    floor.addColorStop(0, '#2e6844');
    floor.addColorStop(0.5, '#1d4a30');
    floor.addColorStop(1, '#10301e');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 0, 500, 1000);
    // Temple flagstones.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < 1000; y += 46) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(500, y); ctx.stroke();
      for (let x = (y / 46) % 2 ? 0 : 40; x < 500; x += 80) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 46); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 260; i++) ctx.fillRect(R() * 500, R() * 1000, 2 + R() * 6, 1 + R() * 3);
    // The carved serpent winding down the table.
    const body = [[420, 120], [330, 200], [170, 230], [90, 330], [140, 450], [300, 480], [380, 590], [300, 690], [233, 720]];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(body[0][0], body[0][1]);
      for (let i = 1; i < body.length - 1; i++) {
        const mx = (body[i][0] + body[i + 1][0]) / 2;
        const my = (body[i][1] + body[i + 1][1]) / 2;
        ctx.quadraticCurveTo(body[i][0], body[i][1], mx, my);
      }
      ctx.lineTo(body[body.length - 1][0], body[body.length - 1][1]);
    };
    trace();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 50;
    ctx.stroke();
    trace();
    const jade = ctx.createLinearGradient(0, 100, 500, 800);
    jade.addColorStop(0, '#3fe09a');
    jade.addColorStop(0.5, '#1a9a5e');
    jade.addColorStop(1, '#0e6a3e');
    ctx.strokeStyle = jade;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 40;
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([6, 10]);
    trace();
    ctx.strokeStyle = '#d8ffe6';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // Serpent head with ruby eyes near the top.
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#26b874';
    ctx.beginPath(); ctx.ellipse(430, 110, 34, 22, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 418, 98, 12, '#ff3a2a', 1);
    glow(ctx, 440, 112, 12, '#ff3a2a', 1);
    ctx.restore();
    // A golden sun behind the mission ladder, its rays reaching out between the slings.
    ctx.fillStyle = 'rgba(240,200,100,0.32)';
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const a0 = a - 0.05, a1 = a + 0.05;
      ctx.beginPath();
      ctx.moveTo(233 + Math.cos(a0) * 80, 720 + Math.sin(a0) * 80);
      ctx.lineTo(233 + Math.cos(a) * (i % 2 ? 98 : 108), 720 + Math.sin(a) * (i % 2 ? 98 : 108));
      ctx.lineTo(233 + Math.cos(a1) * 80, 720 + Math.sin(a1) * 80);
      ctx.closePath();
      ctx.fill();
    }
    // Gold glyph frame round the mission ladder.
    ctx.strokeStyle = 'rgba(230,198,110,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(233, 720, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(233 + Math.cos(a) * 64, 720 + Math.sin(a) * 64);
      ctx.lineTo(233 + Math.cos(a) * 76, 720 + Math.sin(a) * 76);
      ctx.stroke();
    }
    // Masks above the drop bank.
    for (let i = 0; i < 4; i++) {
      const x = 190 + i * 21;
      ctx.fillStyle = 'rgba(230,198,110,0.5)';
      ctx.beginPath(); ctx.ellipse(x, 566, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b2416';
      ctx.fillRect(x - 5, 562, 3, 3); ctx.fillRect(x + 2, 562, 3, 3); ctx.fillRect(x - 3, 569, 6, 2);
    }
    // Braziers by the slings.
    for (const bx of [72, 394]) {
      ctx.fillStyle = 'rgba(80,50,20,0.8)';
      ctx.fillRect(bx - 10, 664, 20, 10);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, bx, 656, 26, '#ff8a2a', 0.9);
      glow(ctx, bx, 650, 12, '#ffe08a', 0.9);
      ctx.restore();
    }
    // Vines down the sides.
    ctx.strokeStyle = 'rgba(60,160,80,0.45)';
    ctx.lineWidth = 3;
    for (const x0 of [26, 474]) {
      ctx.beginPath();
      for (let y = 240; y < 900; y += 10) ctx.lineTo(x0 + Math.sin(y * 0.05) * 6, y);
      ctx.stroke();
      for (let y = 260; y < 900; y += 40) {
        ctx.fillStyle = 'rgba(70,180,90,0.5)';
        ctx.beginPath(); ctx.ellipse(x0 + Math.sin(y * 0.05) * 6 + 6, y, 7, 3, 0.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Jungle leaves crowding in at the foot of the table and up its sides.
    for (const [x, y, a, len, w] of [[30, 1004, -0.45, 150, 34], [62, 1010, -0.05, 130, 30], [8, 930, -0.95, 110, 26],
      [452, 1004, 0.45, 150, 34], [418, 1010, 0.08, 128, 30], [478, 930, 0.95, 110, 26], [26, 720, -1.2, 70, 17], [474, 700, 1.2, 70, 17]]) {
      drawLeaf(ctx, x, y, a, len, w);
    }
    // A frieze of stepped pyramids in gold along the bottom edge.
    ctx.save();
    ctx.strokeStyle = 'rgba(235,195,110,0.55)';
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 2; row++) {
      const yb = 992 - row * 22;
      ctx.beginPath();
      for (let x = 0; x <= 500; x += 40) {
        ctx.moveTo(x, yb);
        for (let k = 0; k < 4; k++) { ctx.lineTo(x + 5 * k + 2, yb - 4 * k); ctx.lineTo(x + 5 * k + 5, yb - 4 * k); }
        for (let k = 3; k >= 0; k--) { ctx.lineTo(x + 40 - 5 * k - 5, yb - 4 * k); ctx.lineTo(x + 40 - 5 * k - 2, yb - 4 * k + 4); }
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,215,140,0.12)';
    ctx.fillRect(280, 98, 128, 66);
    label(ctx, 'LIGHT J-A-D FOR BONUS X', 344, 174, 7, 'rgba(255,230,180,0.85)');
    label(ctx, 'GONG', 37, 378, 7, 'rgba(255,230,180,0.8)');
  },

  paintSlingDecal(ctx, s) {
    const cx = (s.a[0] + s.b[0] + s.c[0]) / 3;
    const cy = (s.a[1] + s.b[1] + s.c[1]) / 3;
    ctx.strokeStyle = 'rgba(255,230,170,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4); ctx.lineTo(cx + 8, cy + 8); ctx.lineTo(cx, cy + 20); ctx.lineTo(cx - 8, cy + 8); ctx.closePath();
    ctx.stroke();
  },

  paintBackglass(ctx, w, h) {
    const R = artRandom(13);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1a0a2a');
    sky.addColorStop(0.35, '#7a2a3a');
    sky.addColorStop(0.55, '#e0703a');
    sky.addColorStop(0.62, '#3a2a1a');
    sky.addColorStop(1, '#06120a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 190, 400, 150, '#ffb04a', 0.5);
    ctx.restore();
    ctx.fillStyle = '#ffd890';
    ctx.beginPath(); ctx.arc(190, 400, 46, 0, Math.PI * 2); ctx.fill();
    // Jungle silhouettes.
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = ['#2a1a1a', '#14200f', '#08140a'][layer];
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 420 + layer * 50 - Math.abs(Math.sin(x * 0.03 + layer)) * (60 - layer * 10) - R() * 20);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }
    // The stepped temple.
    for (let i = 0; i < 6; i++) {
      const tw = 250 - i * 34;
      const y = 600 - i * 34;
      const g = ctx.createLinearGradient(190 - tw / 2, 0, 190 + tw / 2, 0);
      g.addColorStop(0, '#3a3a2a');
      g.addColorStop(0.5, '#8a8460');
      g.addColorStop(1, '#2a2a1a');
      ctx.fillStyle = g;
      ctx.fillRect(190 - tw / 2, y, tw, 34);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(190 - tw / 2, y + 30, tw, 4);
    }
    ctx.fillStyle = '#5a5440';
    ctx.fillRect(160, 362, 60, 34);
    ctx.fillStyle = '#100a04';
    ctx.fillRect(178, 370, 24, 26);
    ctx.fillStyle = '#ffb04a';
    ctx.fillRect(185, 378, 10, 18);
    // The jade serpent coiled round the temple.
    ctx.save();
    ctx.lineCap = 'round';
    const coil = () => {
      ctx.beginPath();
      ctx.moveTo(30, 660);
      ctx.bezierCurveTo(60, 520, 330, 600, 320, 500);
      ctx.bezierCurveTo(310, 420, 80, 470, 70, 380);
      ctx.bezierCurveTo(60, 300, 230, 330, 270, 280);
    };
    coil();
    ctx.strokeStyle = '#06301c';
    ctx.lineWidth = 36;
    ctx.stroke();
    coil();
    const jade = ctx.createLinearGradient(0, 260, 0, 660);
    jade.addColorStop(0, '#6fffb8');
    jade.addColorStop(1, '#128a52');
    ctx.strokeStyle = jade;
    ctx.lineWidth = 28;
    ctx.stroke();
    coil();
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = 'rgba(230,255,240,0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // The serpent's head.
    ctx.fillStyle = '#2fd08a';
    ctx.beginPath();
    ctx.moveTo(262, 286); ctx.quadraticCurveTo(300, 236, 346, 246); ctx.quadraticCurveTo(360, 262, 340, 280);
    ctx.quadraticCurveTo(300, 300, 262, 286); ctx.fill();
    ctx.fillStyle = '#f2f2e0';
    ctx.beginPath(); ctx.moveTo(320, 278); ctx.lineTo(326, 296); ctx.lineTo(332, 276); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8402a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(346, 262); ctx.lineTo(366, 266); ctx.lineTo(372, 258); ctx.moveTo(366, 266); ctx.lineTo(372, 274); ctx.stroke();
    // Braziers.
    for (const bx of [70, 310]) {
      ctx.fillStyle = '#3a2a14';
      ctx.fillRect(bx - 14, 600, 28, 16);
      ctx.fillRect(bx - 4, 616, 8, 40);
    }
  },

  paintBackglassLive(ctx, w, h, t, rendered = false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const braziers = rendered ? [[42, 452], [338, 452]] : [[70, 590], [310, 590]];
    for (const [bx, by] of braziers) {
      for (let i = 0; i < 5; i++) {
        const fl = Math.sin(t * 9 + i * 2 + bx) * 0.5 + 0.5;
        glow(ctx, bx + Math.sin(t * 5 + i) * 4, by - i * 9 - fl * 6, 18 - i * 2, i < 2 ? '#ffe08a' : '#ff6a2a', 0.8);
      }
    }
    const eye = 0.6 + 0.4 * Math.sin(t * 2.5);
    const [ex, ey] = rendered ? [259, 257] : [330, 258];
    glow(ctx, ex, ey, 12, '#ff3a2a', eye);
    for (let i = 0; i < 8; i++) {
      const fx = 40 + ((i * 47 + t * 12 * (i % 3 + 1)) % 300);
      const fy = 470 + Math.sin(t * 1.3 + i) * 40 + (i % 4) * 30;
      glow(ctx, fx, fy, 6, '#d8ff7a', 0.5 + 0.5 * Math.sin(t * 4 + i));
    }
    ctx.restore();
  },
};
