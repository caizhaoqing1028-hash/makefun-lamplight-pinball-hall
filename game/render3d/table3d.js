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
  const playfieldMat = new THREE.MeshPhysicalMaterial({ map: texture.map, emissiveMap: texture.glow, emissive: '#ffffff', emissiveIntensity: 1.1,
    roughness: 0.55, clearcoat: 0.65, clearcoatRoughness: 0.07, envMapIntensity: 0.26 });
  decodeSrgbInShader(playfieldMat);
  const playfield = new THREE.Mesh(new THREE.PlaneGeometry(5, 10), playfieldMat);
  playfield.rotation.x = -Math.PI / 2;
  playfield.receiveShadow = true;
  const decor = buildDecor(theme, layout);
  scene.add(playfield, model.group, ramps.group, decor.group);

  const giColor = theme.palette.gi ?? '#ffcf8a';
  const giLights = giSpots(layout).filter((_, i) => i % 2 === 0).map(([x, y]) => {
    const l = new THREE.PointLight(giColor, 0.28, 2.2, 2);
    l.position.copy(W(x, y, 40));
    scene.add(l);
    return l;
  });
  scene.background = hallBackdrop(theme);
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
    // The cabinet's lamps join a table's party: every colour while the lantern festival runs, the
    // greens and violets of the northern lights during the aurora.
    const sig = session.state.signature;
    const party = sig?.festival > 0 ? [0, 1] : sig?.aurora > 0 ? [0.3, 0.82] : null;
    giLights.forEach((l, i) => {
      if (party) l.color.setHSL(party[0] + (((t * 0.12 + i * 0.137) % 1) * (party[1] - party[0])), 0.9, 0.58);
      else l.color.set(giColor);
      l.intensity = party ? 0.5 : 0.28;
    });
    for (const cap of model.bumperCaps) {
      const b = session.shots.bumpers.bumpers.find((x) => x.id === cap.id);
      cap.mat.emissiveIntensity = 0.35 + (b ? b.flash * 3.2 : 0) + 0.12 * Math.sin(t * 3 + cap.cap.position.x * 9);
      if (cap.glowMat) cap.glowMat.emissiveIntensity = 0.7 + (b ? b.flash * 5 : 0) + 0.25 * Math.sin(t * 4 + cap.cap.position.z * 7);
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

// The hall around the cabinet: a dark room in the table's own colours with lamps glowing out of
// focus behind it, so the corners of the view are part of the place and not a black void.
function hallBackdrop(theme) {
  const pal = theme.palette;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, pal.bgPanel ?? '#140c06');
  sky.addColorStop(0.55, pal.bg ?? '#060402');
  sky.addColorStop(1, '#020101');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 512);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const colors = [pal.gi, pal.glow, pal.flasher, pal.hud2].filter(Boolean);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 256, y = rnd() * 300, r = 6 + rnd() * 22;
    const col = colors[i % colors.length];
    const blob = g.createRadialGradient(x, y, 0, x, y, r);
    blob.addColorStop(0, col);
    blob.addColorStop(0.6, col);
    blob.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.08 + rnd() * 0.14;
    g.fillStyle = blob;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The printed playfield and its glow arrive as plain 8-bit textures holding sRGB colour; decode
// them to linear light in the shader, exactly as an sRGB texture format would have.
function decodeSrgbInShader(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
vec3 srgbDecode(vec3 c) {
  return mix(pow(c * 0.9478672986 + 0.0521327014, vec3(2.4)), c * 0.0773993808, vec3(lessThanEqual(c, vec3(0.04045))));
}`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  sampledDiffuseColor.rgb = srgbDecode(sampledDiffuseColor.rgb);
  diffuseColor *= sampledDiffuseColor;
#endif`)
      .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
  totalEmissiveRadiance *= srgbDecode(texture2D(emissiveMap, vEmissiveMapUv).rgb);
#endif`);
  };
}
