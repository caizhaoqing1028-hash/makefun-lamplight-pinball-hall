import * as THREE from '../vendor/three.module.min.js';
import { W } from './tableModel.js';

// Table toys that stand or hang above the playfield, listed in a table's layout.json "decor":
// paper lanterns hung over the targets they belong to (lit as their target is lit, every colour of
// the festival while it runs) and icicles hanging over the ice cave magnet (glowing while it is
// armed, blazing while it holds a ball). They are scenery: the ball rolls beneath them.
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
