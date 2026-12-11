import * as THREE from '../vendor/three.module.min.js';
import { S, W, rampFloor } from './tableModel.js';

// Everything on the table that moves or lights, rebuilt into the scene each frame from the
// physics state: the flipper bats turning on their pivots, the chrome balls (raised while they
// ride a ramp), drop targets sinking when hit, standups, the spinner blade, the plunger, and the
// bumper caps that blaze when fired.
function flipperShape(f, inset) {
  const rb = f.rb - inset;
  const rt = f.rt - inset;
  const L = f.len;
  const s = new THREE.Shape();
  // Built pointing along +x from the pivot; y is mirrored because the shape is laid flat.
  s.absarc(0, 0, rb * S, Math.PI / 2, Math.PI * 1.5, false);
  s.lineTo(L * S, -rt * S);
  s.absarc(L * S, 0, rt * S, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(0, rb * S);
  return s;
}

function bullseyeTexture(color) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 64, 64);
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.45)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.beginPath(); g.arc(32, 36, 17, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(32, 36, 7, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildMovingParts(theme, layout, mats, session) {
  const pal = theme.palette;
  const group = new THREE.Group();

  const flippers = session.flippers.map((f) => {
    const pivot = new THREE.Group();
    pivot.position.copy(W(f.x, f.y, 0));
    const rubber = new THREE.Mesh(new THREE.ExtrudeGeometry(flipperShape(f, 0), { depth: 12 * S, bevelEnabled: false, curveSegments: 16 }), mats.rubber);
    const bat = new THREE.Mesh(new THREE.ExtrudeGeometry(flipperShape(f, 2.4), { depth: 13.5 * S, bevelEnabled: true, bevelThickness: 0.8 * S, bevelSize: 0.8 * S, bevelSegments: 2, curveSegments: 16 }),
      new THREE.MeshPhysicalMaterial({ color: pal.flipper, roughness: 0.3, clearcoat: 1 }));
    for (const m of [rubber, bat]) {
      m.rotation.x = -Math.PI / 2;
      m.castShadow = true;
      m.receiveShadow = true;
      pivot.add(m);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.6 * S, 4.6 * S, 2 * S, 20), mats.chrome);
    cap.position.y = 15 * S;
    pivot.add(cap);
    group.add(pivot);
    return { f, pivot };
  });

  const ballMat = new THREE.MeshStandardMaterial({ color: '#eef1f4', metalness: 1, roughness: 0.07 });
  const ballGeo = new THREE.SphereGeometry(12.5 * S, 32, 20);
  const balls = [];
  // A fast ball leaves a fading streak of light behind it, from the positions the physics recorded.
  const GHOSTS = 6;
  const ghostMats = Array.from({ length: GHOSTS }, (_, k) => new THREE.MeshBasicMaterial({
    color: pal.glow ?? '#ffd27a', transparent: true, opacity: 0.32 * (1 - k / GHOSTS), depthWrite: false, blending: THREE.AdditiveBlending }));
  function ballMesh(i) {
    while (balls.length <= i) {
      const m = new THREE.Mesh(ballGeo, ballMat);
      m.castShadow = true;
      m.ghosts = ghostMats.map((gm, k) => {
        const g = new THREE.Mesh(ballGeo, gm);
        g.scale.setScalar(1 - k * 0.11);
        g.visible = false;
        group.add(g);
        return g;
      });
      group.add(m);
      balls.push(m);
    }
    return balls[i];
  }

  const targetMat = new THREE.MeshPhysicalMaterial({ map: bullseyeTexture(pal.target), roughness: 0.35, clearcoat: 0.8 });
  const targetFlash = new THREE.MeshPhysicalMaterial({ map: bullseyeTexture('#ffffff'), roughness: 0.3, emissive: pal.target, emissiveIntensity: 1.2 });
  const drops = [];
  for (const bank of session.shots.drops.banks) {
    for (const tg of bank.targets) {
      const len = Math.hypot(tg.b[0] - tg.a[0], tg.b[1] - tg.a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len * S, 20 * S, 5 * S), targetMat);
      m.position.copy(W((tg.a[0] + tg.b[0]) / 2, (tg.a[1] + tg.b[1]) / 2, 10));
      m.rotation.y = -Math.atan2(tg.b[1] - tg.a[1], tg.b[0] - tg.a[0]);
      m.castShadow = true;
      group.add(m);
      drops.push({ tg, m, y: 10 });
    }
  }

  const standMat = new THREE.MeshPhysicalMaterial({ map: bullseyeTexture(pal.standup), roughness: 0.35, clearcoat: 0.8 });
  const standLit = new THREE.MeshPhysicalMaterial({ map: bullseyeTexture(pal.standup), roughness: 0.3, emissive: pal.standup, emissiveIntensity: 0.9 });
  const standups = session.shots.standups.targets.map((s) => {
    const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len * S, 18 * S, 4 * S), standMat);
    m.position.copy(W((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, 9));
    m.rotation.y = -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
    m.castShadow = true;
    group.add(m);
    return { s, m };
  });

  const spinners = session.shots.spinners.spinners.map((sp) => {
    const len = Math.hypot(sp.b[0] - sp.a[0], sp.b[1] - sp.a[1]);
    const holder = new THREE.Group();
    holder.position.copy(W((sp.a[0] + sp.b[0]) / 2, (sp.a[1] + sp.b[1]) / 2, 22));
    holder.rotation.y = -Math.atan2(sp.b[1] - sp.a[1], sp.b[0] - sp.a[0]);
    const blade = new THREE.Mesh(new THREE.BoxGeometry((len - 6) * S, 16 * S, 1.4 * S), new THREE.MeshStandardMaterial({ color: pal.spinner, metalness: 0.9, roughness: 0.2 }));
    blade.position.y = -8 * S;
    const axle = new THREE.Group();
    axle.add(blade);
    holder.add(axle);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * S, 0.9 * S, len * S, 8), mats.chrome);
    wire.rotation.z = Math.PI / 2;
    holder.add(wire);
    group.add(holder);
    return { sp, axle };
  });

  const p = layout.plunger;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(4 * S, 4 * S, 60 * S, 16), mats.chrome);
  rod.rotation.x = Math.PI / 2;
  group.add(rod);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(9 * S, 9 * S, 6 * S, 20), mats.chrome);
  knob.rotation.x = Math.PI / 2;
  group.add(knob);

  return {
    group,
    update(sess, t) {
      for (const { f, pivot } of flippers) pivot.rotation.y = -f.angle;
      let i = 0;
      for (const b of sess.balls) {
        if (b.state === 'gone' || b.state === 'locked') continue;
        const m = ballMesh(i++);
        m.visible = true;
        const lift = b.state === 'ramp' ? rampFloor(b.z ?? 0) : 0;
        m.position.copy(W(b.x, b.y, lift + b.r));
        m.rotation.x += b.vy * 0.0004;
        m.rotation.z -= b.vx * 0.0004;
        const fast = b.state === 'play' && Math.hypot(b.vx, b.vy) > 900 && b.trail.length >= 4;
        m.ghosts.forEach((g, k) => {
          const at = b.trail.length - 2 * (k + 1);
          g.visible = fast && at >= 0;
          if (g.visible) g.position.copy(W(b.trail[at], b.trail[at + 1], b.r));
        });
      }
      for (; i < balls.length; i++) {
        balls[i].visible = false;
        for (const g of balls[i].ghosts) g.visible = false;
      }
      for (const d of drops) {
        const goal = d.tg.down ? -12 : 10;
        d.y += (goal - d.y) * 0.45;
        d.m.position.y = d.y * S;
        d.m.material = d.tg.flash > 0.2 ? targetFlash : targetMat;
      }
      for (const st of standups) st.m.material = st.s.lit || st.s.flash > 0.3 ? standLit : standMat;
      for (const sp of spinners) sp.axle.rotation.x = sp.sp.angle;
      const pull = sess.trough.state.pull;
      const px = (p.laneLeft + p.laneRight) / 2;
      rod.position.copy(W(px, p.floorY + 30 + pull * 26, 8));
      knob.position.copy(W(px, p.floorY + 4 + pull * 26, 8));
      void t;
    },
  };
}
