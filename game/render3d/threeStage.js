import * as THREE from '../vendor/three.module.min.js';
import { createBloom } from './glowBloom.js';

// The 3D stage: the WebGL renderer with filmic tone mapping and soft shadows, the player's camera
// standing at the front of the cabinet, the hall's lights, and a small studio room baked into an
// environment map so every steel rail, chrome ball and clear ramp has something to reflect.
export function createRenderer(canvas, width, height) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

// Each table gets its own scene, camera and lights on the shared renderer.
export function createStage(renderer, width, height) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040302');
  scene.fog = new THREE.Fog('#040302', 16, 34);

  // Framed so the back of the cabinet meets the top of the view and the flippers sit low and large.
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
  camera.position.set(0, 7, 7);
  camera.lookAt(0, 0, 0.75);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studioRoom(), 0.035).texture;
  scene.environmentIntensity = 0.9;

  scene.add(new THREE.HemisphereLight('#ffe9cc', '#140c06', 0.25));
  const key = new THREE.DirectionalLight('#fff1de', 1.6);
  key.position.set(-2.2, 10, 5.5);
  key.target.position.set(0, 0, -0.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 6.4, bottom: -6.4, near: 2, far: 26 });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 2.5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#9ec4ff', 0.6);
  rim.position.set(3, 4, -8);
  scene.add(rim);

  return {
    THREE, renderer, scene, camera,
    width, height,
    render() {
      const bloom = bloomFor(renderer, width, height);
      if (bloom) bloom.render(scene, camera);
      else renderer.render(scene, camera);
    },
  };
}

// One bloom chain per renderer, shared by every table; without it the frame is drawn plainly.
const blooms = new Map();
function bloomFor(renderer, width, height) {
  if (!blooms.has(renderer)) {
    let bloom = null;
    try { bloom = createBloom(renderer, width, height); } catch (e) { console.warn('bloom off:', e); }
    blooms.set(renderer, bloom);
  }
  return blooms.get(renderer);
}

// A dim room with a few bright panels: ceiling strips over the cabinet and coloured signs in the
// hall, rendered once into the reflection map.
function studioRoom() {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: '#18120c', side: THREE.BackSide })));
  const panel = (w, h, x, y, z, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(9, 1.4, 0, 6.8, 1, '#fff1d8', 7);
  panel(9, 1.4, 0, 6.8, -5, '#fff1d8', 5);
  panel(4, 5, -14, 3, -3, '#ffcf8a', 2.6);
  panel(4, 5, 14, 3, 3, '#8ec2ff', 2.2);
  panel(12, 3, 0, 2.5, -14, '#ffffff', 1.4);
  panel(10, 3, 0, 1.5, 14, '#ff9a5a', 1.1);
  return room;
}
