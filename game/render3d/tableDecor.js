import * as THREE from '../vendor/three.module.min.js';
import { W } from './tableModel.js';

// Table toys that stand or hang above the playfield, listed in a table's layout.json "decor":
// paper lanterns hung over the targets they belong to (lit as their target is lit, every colour of
// the festival while it runs), icicles hanging over the ice cave magnet (glowing while it is
// armed, blazing while it holds a ball), bronze braziers whose fire lights the table, a little
// lighthouse whose lamp sweeps a beam across the playfield, and brass armillary spheres turning
// round a glowing sun. They are scenery, set where the ball rolls beneath them or never goes.
export function buildDecor(theme, layout) {
  const group = new THREE.Group();
  const items = [];
  const cap = new THREE.MeshStandardMaterial({ color: '#1a0c08', roughness: 0.6 });
  const string = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.9 });

  for (const d of layout.decor ?? []) {
    if (d.kind === 'lantern') {
      const h = d.h ?? 70;
      const mat = new THREE.MeshStandardMaterial({ color: d.color ?? '#e8402a', emissive: d.color ?? '#ff6a2a', emissiveIntensity: 0.2, roughness: 0.7 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), mat);
      body.scale.set(1, 1.3, 1);
      body.position.copy(W(d.x, d.y, h));
      const ribs = new THREE.Mesh(new THREE.TorusGeometry(0.151, 0.007, 6, 24), cap);
      ribs.rotation.x = Math.PI / 2;
      body.add(ribs);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12), cap);
      top.position.copy(W(d.x, d.y, h + 20));
      const bottom = top.clone();
      bottom.position.copy(W(d.x, d.y, h - 20));
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 5), string);
      cord.position.copy(W(d.x, d.y, h + 46));
      const lamp = new THREE.PointLight(d.color ?? '#ff7a3a', 0, 1.3, 2);
      lamp.position.copy(W(d.x, d.y, h - 6));
      group.add(body, top, bottom, cord, lamp);
      items.push({ d, mat, lamp, body, phase: items.length * 1.7 });
    } else if (d.kind === 'icicle') {
      const len = d.len ?? 36;
      const mat = new THREE.MeshPhysicalMaterial({ color: '#cff4ff', emissive: '#4ad8ff', emissiveIntensity: 0.3, roughness: 0.08,
        transmission: 0.6, thickness: 0.2, transparent: true, opacity: 0.85 });
      const ice = new THREE.Mesh(new THREE.ConeGeometry(0.035 + len * 0.0006, len * 0.01, 7), mat);
      ice.rotation.x = Math.PI;
      ice.position.copy(W(d.x, d.y, (d.h ?? 96) - len / 2));
      group.add(ice);
      items.push({ d, mat, body: ice, phase: items.length * 0.9 });
    } else if (d.kind === 'brazier') {
      const bronze = new THREE.MeshStandardMaterial({ color: '#8a5a24', metalness: 1, roughness: 0.35 });
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.34, 10), bronze);
      stand.position.copy(W(d.x, d.y, 17));
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.08, 0.11, 18, 1, true), bronze);
      bowl.material.side = THREE.DoubleSide;
      bowl.position.copy(W(d.x, d.y, 39));
      const coals = new THREE.Mesh(new THREE.CircleGeometry(0.13, 18), new THREE.MeshStandardMaterial({ color: '#2a0a02', emissive: '#ff4a10', emissiveIntensity: 1.6 }));
      coals.rotation.x = -Math.PI / 2;
      coals.position.copy(W(d.x, d.y, 42));
      const flames = [0, 1, 2].map((k) => {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.08 - k * 0.018, 0.26 - k * 0.05, 10),
          new THREE.MeshBasicMaterial({ color: k ? '#ffd27a' : '#ff6a1a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        f.position.copy(W(d.x + (k - 1) * 3, d.y, 54 - k * 2));
        group.add(f);
        return f;
      });
      const lamp = new THREE.PointLight('#ff8a2a', 1.1, 2.4, 2);
      lamp.position.copy(W(d.x, d.y, 62));
      group.add(stand, bowl, coals, lamp);
      items.push({ d, flames, lamp, phase: items.length * 2.3 });
    } else if (d.kind === 'beacon') {
      const white = new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.5 });
      const red = new THREE.MeshStandardMaterial({ color: '#c8342a', roughness: 0.45 });
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.62, 20), white);
      tower.position.copy(W(d.x, d.y, 31));
      group.add(tower);
      for (const z of [12, 32, 52]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1 - z * 0.00058, 0.1 - z * 0.00058 + 0.004, 0.08, 20), red);
        band.position.copy(W(d.x, d.y, z));
        group.add(band);
      }
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), red);
      gallery.position.copy(W(d.x, d.y, 63));
      const lampRoom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#ffe9a0', emissiveIntensity: 3 }));
      lampRoom.position.copy(W(d.x, d.y, 70));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.08, 16), red);
      roof.position.copy(W(d.x, d.y, 79));
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.6, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: '#fff2c0', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.geometry.translate(0, -1.3, 0);
      const pivot = new THREE.Group();
      pivot.position.copy(W(d.x, d.y, 70));
      beam.rotation.z = Math.PI / 2 - 0.3;
      pivot.add(beam);
      const spot = new THREE.SpotLight('#ffefb0', 6, 9, 0.22, 0.6, 1.5);
      spot.position.set(0, 0, 0);
      pivot.add(spot, spot.target);
      group.add(gallery, lampRoom, roof, pivot);
      items.push({ d, pivot, spot, phase: 0 });
    } else if (d.kind === 'armillary') {
      const brass = new THREE.MeshStandardMaterial({ color: '#d8b060', metalness: 1, roughness: 0.25 });
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.4, 10), brass);
      stand.position.copy(W(d.x, d.y, 20));
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 10), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb030', emissiveIntensity: 3 }));
      const sphere = new THREE.Group();
      sphere.position.copy(W(d.x, d.y, 58));
      sphere.add(sun);
      const rings = [0, 1, 2].map((k) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15 - k * 0.025, 0.007, 8, 40), brass);
        ring.rotation.set(k * 1.1, k * 0.7, 0);
        sphere.add(ring);
        return ring;
      });
      const planet = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: '#7aa8ff', roughness: 0.4 }));
      sphere.add(planet);
      const lamp = new THREE.PointLight('#ffc060', 0.6, 1.6, 2);
      sphere.add(lamp);
      group.add(stand, sphere);
      items.push({ d, rings, planet, phase: items.length * 1.3 });
    }
  }
  // One light for the whole ice cave, under the icicles.
  let caveLight = null;
  if (layout.magnet && items.some((i) => i.d.kind === 'icicle')) {
    caveLight = new THREE.PointLight('#5ad8ff', 0, 1.6, 2);
    caveLight.position.copy(W(layout.magnet.x, layout.magnet.y, 50));
    group.add(caveLight);
  }
  const festive = new THREE.Color();

  return {
    group,
    update(session, lights, t) {
      const sig = session.state.signature;
      const festival = sig?.festival > 0;
      for (const it of items) {
        if (it.d.kind === 'lantern') {
          const lit = festival || (lights.get(it.d.light)?.level ?? 0) > 0.5;
          if (festival) {
            festive.setHSL(((t * 0.25 + it.phase * 0.1) % 1), 1, 0.45);
            it.mat.emissive.copy(festive);
            it.lamp.color.copy(festive);
          } else {
            it.mat.emissive.set(it.d.color ?? '#ff6a2a');
            it.lamp.color.set(it.d.color ?? '#ff7a3a');
          }
          const flicker = 0.85 + 0.15 * Math.sin(t * 7 + it.phase);
          it.mat.emissiveIntensity = lit ? 1.25 * flicker : 0.15;
          it.lamp.intensity = lit ? 0.7 * flicker : 0;
          it.body.rotation.z = Math.sin(t * 1.3 + it.phase) * 0.08;
        } else if (it.d.kind === 'brazier') {
          it.flames.forEach((f, k) => {
            const fl = 0.75 + 0.25 * Math.sin(t * (11 + k * 3) + it.phase + k) + 0.1 * Math.sin(t * 23 + k);
            f.scale.set(1, fl, 1);
            f.material.opacity = 0.65 + 0.25 * fl;
          });
          it.lamp.intensity = 0.9 + 0.35 * Math.sin(t * 13 + it.phase) * Math.sin(t * 7);
        } else if (it.d.kind === 'beacon') {
          // Sweep back and forth across the playfield, never out over the cabinet.
          it.pivot.rotation.y = -0.8 + 0.65 * Math.sin(t * 0.9);
          it.spot.target.position.set(3, -0.93, 0);
        } else if (it.d.kind === 'armillary') {
          it.rings.forEach((r, k) => { r.rotation.y = t * (0.4 + k * 0.25) + it.phase; });
          it.planet.position.set(Math.cos(t * 1.2 + it.phase) * 0.15, 0, Math.sin(t * 1.2 + it.phase) * 0.15);
        } else {
          const m = session.magnet;
          const level = m?.held ? 1 : m && m.rest > 0 ? 0.15 : 0.45 + 0.2 * Math.sin(t * 2.4 + it.phase);
          it.mat.emissiveIntensity = 0.2 + level * 2.2;
        }
      }
      if (caveLight) {
        const m = session.magnet;
        caveLight.intensity = m?.held ? 1.6 : m && m.rest > 0 ? 0.1 : 0.4 + 0.15 * Math.sin(t * 2.4);
      }
    },
  };
}
