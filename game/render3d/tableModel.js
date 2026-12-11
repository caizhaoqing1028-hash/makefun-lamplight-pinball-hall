import * as THREE from '../vendor/three.module.min.js';
import { wallPoints } from '../play/tableInPlay.js';

// The solid hardware of a table in 3D, built from the same layout.json the physics reads, so the
// rails the ball bounces off are exactly the rails on screen: steel guides, rubber posts, the
// slingshot plastics, pop bumpers, ramp entrances, scoop rims, the cabinet's wooden sides, and the
// clear plastic ramps with their steel rails and supports. One table unit is 1 mm (0.01 here).
export const S = 0.01;
export function W(x, y, h = 0) {
  return new THREE.Vector3((x - 250) * S, h * S, (y - 500) * S);
}

export function tableMaterials(theme, layout) {
  const pal = theme.palette;
  const hw = layout.hardware ?? {};
  return {
    steel: new THREE.MeshStandardMaterial({ color: hw.rail ?? pal.rail, metalness: 1, roughness: 0.2 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#e4e7ea', metalness: 1, roughness: 0.08 }),
    rubber: new THREE.MeshStandardMaterial({ color: hw.rubber ?? pal.rubber, roughness: 0.5 }),
    plastic: new THREE.MeshPhysicalMaterial({ color: hw.plastic ?? pal.plastic, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.8,
      emissive: hw.plastic ?? pal.plastic, emissiveIntensity: 0.35 }),
    pocket: new THREE.MeshStandardMaterial({ color: hw.pocket ?? '#d0d8de', metalness: 1, roughness: 0.28 }),
    bumperBody: new THREE.MeshPhysicalMaterial({ color: hw.bumperBody ?? pal.bumperRing, roughness: 0.25, clearcoat: 1 }),
    bumperBase: new THREE.MeshStandardMaterial({ color: '#0b0b0b', roughness: 0.45 }),
    wood: new THREE.MeshStandardMaterial({ color: pal.cabinet, roughness: 0.55, metalness: 0.05 }),
    woodDark: new THREE.MeshStandardMaterial({ map: woodTexture(pal.cabinetWood ?? '#4a2a16'), roughness: 0.42, metalness: 0.05, envMapIntensity: 0.35 }),
    sideArt: new THREE.MeshStandardMaterial({ map: sideArtTexture(pal), roughness: 0.6, envMapIntensity: 0.2 }),
    gunmetal: new THREE.MeshStandardMaterial({ color: '#3a3d42', metalness: 0.9, roughness: 0.45, envMapIntensity: 0.35 }),
  };
}

function shadowed(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// A vertical strip of steel (or plastic) standing on the playfield along one segment.
function strip(group, a, b, thick, height, mat, y0 = 0) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.4) return;
  const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(len * S, height * S, thick * S), mat));
  m.position.copy(W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y0 + height / 2));
  m.rotation.y = -Math.atan2(dy, dx);
  group.add(m);
}

function cylinder(group, x, y, r, h, mat, y0 = 0, seg = 32) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r * S, r * S, h * S, seg), mat));
  m.position.copy(W(x, y, y0 + h / 2));
  group.add(m);
  return m;
}

function ring(group, x, y, major, minor, h, mat) {
  const m = shadowed(new THREE.Mesh(new THREE.TorusGeometry(major * S, minor * S, 10, 40), mat));
  m.rotation.x = Math.PI / 2;
  m.position.copy(W(x, y, h));
  group.add(m);
  return m;
}

function tube(group, pts3, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(pts3.map(([x, y, h]) => W(x, y, h)), false, 'catmullrom', 0.1);
  const m = shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, pts3.length * 6), radius * S, 8, false), mat));
  group.add(m);
  return m;
}

function rubberPost(group, x, y, r, mats) {
  cylinder(group, x, y, Math.max(2.4, r * 0.5), 26, mats.chrome, 0, 16);
  ring(group, x, y, r, 2.6, 10, mats.rubber);
  const nut = shadowed(new THREE.Mesh(new THREE.SphereGeometry(Math.max(2.6, r * 0.55) * S, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.chrome));
  nut.position.copy(W(x, y, 26));
  group.add(nut);
}

export function buildTableModel(theme, layout, mats) {
  const group = new THREE.Group();
  const bumperCaps = [];

  for (const w of layout.walls ?? []) {
    if (w.id === 'plungerFloor') continue;
    const pts = wallPoints(w);
    const r = w.r ?? 4;
    for (let i = 0; i + 1 < pts.length; i++) {
      if (w.mat === 'wood') strip(group, pts[i], pts[i + 1], r * 2.2, 30, mats.sideArt);
      else if (w.mat === 'plastic') strip(group, pts[i], pts[i + 1], r * 1.6, 24, mats.pocket);
      else if (w.mat === 'rubber') {
        strip(group, pts[i], pts[i + 1], r * 1.2, 12, mats.chrome);
      } else strip(group, pts[i], pts[i + 1], r * 1.1, 22, mats.steel);
    }
    if (w.mat === 'rubber') tube(group, pts.map(([x, y]) => [x, y, 10]), r * 0.9, mats.rubber);
    if (!w.mat || w.mat === 'metal') {
      // A rolled top edge on the steel guides, and a joint post at every bend.
      tube(group, pts.map(([x, y]) => [x, y, 22]), r * 0.62, mats.steel);
    }
  }
  for (const g of layout.oneWay ?? []) tube(group, [[...g.a, 14], [...g.b, 14]], 1.6, mats.chrome);
  for (const p of layout.posts ?? []) rubberPost(group, p.x, p.y, p.r, mats);

  for (const s of layout.slings ?? []) {
    const { a, b, c } = s;
    const cx = (a[0] + b[0] + c[0]) / 3;
    const cy = (a[1] + b[1] + c[1]) / 3;
    const shape = new THREE.Shape();
    [a, b, c].forEach(([x, y], i) => {
      const px = (cx + (x - cx) * 0.88 - 250) * S;
      const py = -(cy + (y - cy) * 0.88 - 500) * S;
      if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
    });
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 5 * S, bevelEnabled: true, bevelThickness: 1.2 * S, bevelSize: 1.2 * S, bevelSegments: 2 });
    const plastic = shadowed(new THREE.Mesh(geo, mats.plastic));
    plastic.rotation.x = -Math.PI / 2;
    plastic.position.y = 26 * S;
    group.add(plastic);
    tube(group, [[...a, 10], [...c, 10]], 4.2, mats.rubber);
    tube(group, [[...a, 10], [...b, 10], [...c, 10]], 3, mats.rubber);
    for (const p of [a, b, c]) rubberPost(group, p[0], p[1], 6, mats);
  }

  for (const bmp of layout.bumpers ?? []) {
    const { x, y, r } = bmp;
    cylinder(group, x, y, r + 2.5, 3, mats.bumperBase);
    cylinder(group, x, y, r - 1.5, 16, mats.bumperBody, 3);
    ring(group, x, y, r - 4, 1.6, 20, mats.chrome);
    const capMat = new THREE.MeshPhysicalMaterial({ color: theme.palette.bumperCap, roughness: 0.2, clearcoat: 1,
      emissive: theme.palette.bumperCap, emissiveIntensity: 0.35, transparent: true, opacity: 0.95 });
    const cap = cylinder(group, x, y, r * 0.72, 6, capMat, 19);
    const domeGeo = new THREE.SphereGeometry(r * 0.7 * S, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = shadowed(new THREE.Mesh(domeGeo, capMat));
    dome.scale.y = 0.4;
    dome.position.copy(W(x, y, 25));
    group.add(dome);
    // A lit skirt round the bumper's base, glowing in the table's colour and flaring on every hit.
    const glowMat = new THREE.MeshStandardMaterial({ color: '#111', emissive: theme.palette.bumperGlow ?? theme.palette.glow, emissiveIntensity: 0.6, roughness: 0.4 });
    const skirt = new THREE.Mesh(new THREE.TorusGeometry((r + 1.5) * S, 1.6 * S, 10, 40), glowMat);
    skirt.rotation.x = Math.PI / 2;
    skirt.position.copy(W(x, y, 4));
    group.add(skirt);
    bumperCaps.push({ id: bmp.id, mat: capMat, cap, glowMat });
  }

  for (const sc of layout.scoops ?? []) ring(group, sc.x, sc.y, sc.r + 2, 2.2, 2, mats.chrome);

  // The cabinet's side rails and back, and the lockdown bar at the front.
  const side = (x0, x1) => {
    const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) * S, 0.5, 10.4), mats.woodDark));
    m.position.set(((x0 + x1) / 2 - 250) * S, 0.12, 0);
    group.add(m);
    const trim = shadowed(new THREE.Mesh(new THREE.BoxGeometry((x1 - x0) * S * 0.5, 0.04, 10.42), mats.steel));
    trim.position.set(((x0 + x1) / 2 - 250) * S, 0.39, 0);
    group.add(trim);
  };
  side(-34, -2);
  side(502, 534);
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.7, 0.3), mats.woodDark));
  back.position.set(0, 0.25, -5.15);
  group.add(back);
  const bar = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.08, 0.22), mats.chrome));
  bar.position.set(0, 0.2, 5.14);
  group.add(bar);
  const under = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.3, 10.6), mats.woodDark);
  under.position.set(0, -0.17, 0);
  group.add(under);

  return { group, bumperCaps };
}

// ---- clear ramps ----

function smoothPath(path, step = 6) {
  let pts = path.map(([x, y, z]) => [x, y, z ?? 0]);
  for (let k = 0; k < 2; k++) {
    const out = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i];
      const q = pts[i + 1];
      out.push(p.map((v, j) => v * 0.75 + q[j] * 0.25));
      out.push(p.map((v, j) => v * 0.25 + q[j] * 0.75));
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  const res = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    let a = res[res.length - 1];
    const b = pts[i];
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (d >= step) {
      const t = step / d;
      a = a.map((v, j) => v + (b[j] - v) * t);
      res.push(a);
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
  }
  res.push(pts[pts.length - 1]);
  return res;
}

// Height of a ramp's floor above the playfield, in table units, for a path height z.
export function rampFloor(z) {
  return 6 + z * 1.6;
}

export function buildRamps(layout, mats) {
  const group = new THREE.Group();
  const lit = [];
  for (const ramp of layout.ramps ?? []) {
    const pts = smoothPath(ramp.path);
    // A real ramp is clear plastic up to its crest, then a chrome wire track down to the inlane.
    let apex = 0;
    pts.forEach((p, i) => { if (p[2] > pts[apex][2]) apex = i; });
    const cut = Math.min(pts.length - 1, apex + 2);
    const pos = [];
    const idx = [];
    const rails = [[], []];
    const frame = (i) => {
      const p = pts[i];
      const q0 = pts[Math.max(0, i - 1)];
      const q1 = pts[Math.min(pts.length - 1, i + 1)];
      let tx = q1[0] - q0[0];
      let ty = q1[1] - q0[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      return { p, nx: -ty, ny: tx };
    };
    for (let i = 0; i <= cut; i++) {
      const { p, nx, ny } = frame(i);
      const half = 15 * (1 + p[2] / 140);
      const floor = rampFloor(p[2]);
      for (const [side, up] of [[1, 1], [1, 0], [-1, 0], [-1, 1]]) {
        const v = W(p[0] + nx * half * side, p[1] + ny * half * side, floor + up * 14);
        pos.push(v.x, v.y, v.z);
      }
      rails[0].push([p[0] + nx * half, p[1] + ny * half, floor + 14]);
      rails[1].push([p[0] - nx * half, p[1] - ny * half, floor + 14]);
      if (i) {
        const b0 = (i - 1) * 4;
        const c0 = i * 4;
        for (let k = 0; k < 3; k++) idx.push(b0 + k, b0 + k + 1, c0 + k + 1, b0 + k, c0 + k + 1, c0 + k);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({ color: ramp.color, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.13,
      side: THREE.DoubleSide, depthWrite: false, emissive: ramp.color, emissiveIntensity: 0.12, envMapIntensity: 0.5 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.renderOrder = 2;
    group.add(mesh);
    for (const r of rails) tube(group, r, 1.8, mats.steel);
    // The wireform: two wires the ball rolls on, two guide wires above them, and a U-shaped hoop
    // holding all four every few inches.
    const wires = [[], [], [], []];
    for (let i = apex; i < pts.length; i++) {
      const { p, nx, ny } = frame(i);
      const half = 13;
      const floor = rampFloor(p[2]);
      const at = (side, out, up) => [p[0] + nx * half * out * side, p[1] + ny * half * out * side, floor + up];
      wires[0].push(at(1, 0.42, -1));
      wires[1].push(at(-1, 0.42, -1));
      wires[2].push(at(1, 1, 10));
      wires[3].push(at(-1, 1, 10));
      if ((i - apex) % 9 === 4) tube(group, [at(1, 1, 10), at(1, 0.95, 1), at(1, 0.42, -1.6), at(-1, 0.42, -1.6), at(-1, 0.95, 1), at(-1, 1, 10)], 1.25, mats.chrome);
    }
    for (const w of wires) tube(group, w, 1.7, mats.chrome);
    // Steel supports under the raised parts of the track.
    for (let i = 8; i < pts.length - 4; i += 14) {
      const p = pts[i];
      const h = rampFloor(p[2]);
      if (h < 20) continue;
      cylinder(group, p[0], p[1], 1.6, h, mats.steel, 0, 8);
    }
    lit.push({ id: ramp.id, mat, base: ramp.color });
  }
  return { group, lit };
}

// Cabinet wood: a lacquered grain in the table's own wood colour, running along the side rails.
function woodTexture(color) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 128, 1024);
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 80; i++) {
    const x = rnd() * 128;
    const dark = rnd() < 0.6;
    g.strokeStyle = dark ? `rgba(0,0,0,${0.12 + rnd() * 0.22})` : `rgba(255,225,190,${0.05 + rnd() * 0.08})`;
    g.lineWidth = 0.6 + rnd() * 1.8;
    g.beginPath();
    for (let y = 0; y <= 1024; y += 16) g.lineTo(x + Math.sin(y * 0.011 + i) * 3 + Math.sin(y * 0.0031 + i * 2) * 6, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// The printed art on the cabinet's inner walls: the table's colours, a band of diamonds and two
// pinstripes in the colour of its rails.
function sideArtTexture(pal) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, pal.plasticDark ?? '#202020');
  grad.addColorStop(1, pal.cabinetDark ?? '#0c0c0c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = pal.glow ?? '#ffcc66';
  g.globalAlpha = 0.45;
  for (let x = 16; x < 512; x += 32) {
    g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 9, 32); g.lineTo(x, 42); g.lineTo(x - 9, 32); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = pal.rail ?? '#d8c080';
  g.fillRect(0, 8, 512, 2);
  g.fillRect(0, 54, 512, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(10, 1);
  return t;
}
