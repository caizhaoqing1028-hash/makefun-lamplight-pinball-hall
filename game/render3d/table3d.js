import * as THREE from '../vendor/three.module.min.js';
import { createStage } from './threeStage.js';
import { tableMaterials, buildTableModel, buildRamps, W } from './tableModel.js';
import { buildMovingParts } from './movingParts.js';
import { buildDecor } from './tableDecor.js';
import { createPlayfieldTexture } from './playfieldTexture.js';
import { giSpots } from '../lights/generalIllumination.js';

// One table in 3D: the stage, the static model, the ramps, the printed playfield, the lights of
// the cabinet (warm general illumination along the rails, two flashers at the head of the table)
// and the moving parts of the game being played on it.
export function createTable3D(renderer, theme, layout, art, width, height) {
  const stage = createStage(renderer, width, height);
  const { scene } = stage;
  const mats = tableMaterials(theme, layout);
  const model = buildTableModel(theme, layout, mats);
  const ramps = buildRamps(layout, mats);
  const texture = createPlayfieldTexture(stage.renderer, theme, layout, art);
  const playfield = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 10),
    new THREE.MeshPhysicalMaterial({ map: texture.map, emissiveMap: texture.glow, emissive: '#ffffff', emissiveIntensity: 1.1,
      roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.18, envMapIntensity: 0.18 }),
  );
  playfield.rotation.x = -Math.PI / 2;
  playfield.receiveShadow = true;
  const decor = buildDecor(theme, layout);
  scene.add(playfield, model.group, ramps.group, decor.group);

  const giColor = theme.palette.gi ?? '#ffcf8a';
  for (const [x, y] of giSpots(layout).filter((_, i) => i % 2 === 0)) {
    const l = new THREE.PointLight(giColor, 0.28, 2.2, 2);
    l.position.copy(W(x, y, 40));
    scene.add(l);
  }
  const flashers = [[44, 52], [456, 52]].map(([x, y]) => {
    const l = new THREE.PointLight(theme.palette.flasher ?? '#ff3a3a', 0, 7, 1.6);
    l.position.copy(W(x, y, 90));
    scene.add(l);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: theme.palette.flasher ?? '#ff3a3a', emissive: theme.palette.flasher ?? '#ff3a3a', emissiveIntensity: 0.3, transparent: true, opacity: 0.9, clearcoat: 1 }));
    dome.position.copy(W(x, y, 46));
    scene.add(dome);
    return { l, dome };
  });

  let moving = null;
  let attached = null;
  const previewCamera = new THREE.PerspectiveCamera(36, 0.46, 0.1, 80);
  previewCamera.position.set(0, 12.5, 6.2);
  previewCamera.lookAt(0, 0, 0.35);

  return {
    stage,
    attach(session) {
      if (attached === session) return;
      if (moving) scene.remove(moving.group);
      moving = buildMovingParts(theme, layout, mats, session);
      scene.add(moving.group);
      attached = session;
    },
    // The menu's look at the table: the same scene through a steeper camera, drawn plainly into the
    // bottom-left w x h of the canvas, for the menu to copy into its card.
    preview(session, fx, t, w, h) {
      this.attach(session);
      animate(session, texture.paint(session, fx, t, 0), t, 0);
      previewCamera.aspect = w / h;
      previewCamera.updateProjectionMatrix();
      const r = stage.renderer;
      r.setRenderTarget(null);
      r.setViewport(0, 0, w, h);
      r.setScissor(0, 0, w, h);
      r.setScissorTest(true);
      r.render(scene, previewCamera);
      r.setScissorTest(false);
      r.setViewport(0, 0, stage.width, stage.height);
    },
    draw(session, fx, t, show) {
      this.attach(session);
      animate(session, texture.paint(session, fx, t, show), t, show);
      stage.render();
    },
  };

  function animate(session, lights, t, show) {
    moving.update(session, t);
    decor.update(session, lights, t);
    for (const cap of model.bumperCaps) {
      const b = session.shots.bumpers.bumpers.find((x) => x.id === cap.id);
      cap.mat.emissiveIntensity = 0.35 + (b ? b.flash * 3.2 : 0) + 0.12 * Math.sin(t * 3 + cap.cap.position.x * 9);
    }
    for (const r of ramps.lit) {
      const light = lights.get(`ramp:${r.id}`);
      const on = light && light.level > 0.5;
      r.mat.emissive.set(on && light.color ? light.color : r.base);
      r.mat.emissiveIntensity = on ? 0.4 : 0.1;
    }
    for (const fl of flashers) {
      fl.l.intensity = show > 0 ? 14 * show : 0;
      fl.dome.material.emissiveIntensity = show > 0 ? 4 : 0.3;
    }
  }
}
