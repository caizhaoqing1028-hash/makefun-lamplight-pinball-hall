import * as THREE from '../vendor/three.module.min.js';

// Light that blooms: lit inserts, bumper caps, lanterns and flashers spill a soft halo over the
// glass the way real lamps do. The scene is drawn into a high-range buffer; its brightest parts
// are picked out, blurred at three sizes (a tight glow, a wider one and a faint wash) and added
// back on top, and only then is the picture tone mapped for the screen.
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const BRIGHT = `
uniform sampler2D tSrc; uniform float threshold; uniform float knee; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  float s = clamp(l - threshold + knee, 0.0, 2.0 * knee);
  s = s * s / (4.0 * knee + 1e-4);
  gl_FragColor = vec4(c * max(s, l - threshold) / max(l, 1e-4), 1.0);
}`;

const BLUR = `
uniform sampler2D tSrc; uniform vec2 step; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270;
  c += (texture2D(tSrc, vUv + step * 1.3846).rgb + texture2D(tSrc, vUv - step * 1.3846).rgb) * 0.3162;
  c += (texture2D(tSrc, vUv + step * 3.2308).rgb + texture2D(tSrc, vUv - step * 3.2308).rgb) * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;

const COMPOSE = `
uniform sampler2D tScene; uniform sampler2D tB0; uniform sampler2D tB1; uniform sampler2D tB2;
uniform float strength; varying vec2 vUv;
void main() {
  vec3 glow = texture2D(tB0, vUv).rgb * 0.55 + texture2D(tB1, vUv).rgb * 0.3 + texture2D(tB2, vUv).rgb * 0.15;
  gl_FragColor = vec4(texture2D(tScene, vUv).rgb + glow * strength, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createBloom(renderer, width, height, { strength = 0.8, threshold = 1.1, knee = 0.4 } = {}) {
  const hdr = { type: THREE.HalfFloatType, depthBuffer: false };
  const sceneTarget = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  const levels = [2, 4, 8].map((d) => {
    const w = Math.max(1, Math.round(width / d));
    const h = Math.max(1, Math.round(height / d));
    return { w, h, a: new THREE.WebGLRenderTarget(w, h, hdr), b: new THREE.WebGLRenderTarget(w, h, hdr) };
  });
  const bright = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BRIGHT, uniforms: { tSrc: { value: null }, threshold: { value: threshold }, knee: { value: knee } }, depthTest: false });
  const blur = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BLUR, uniforms: { tSrc: { value: null }, step: { value: new THREE.Vector2() } }, depthTest: false });
  const compose = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: COMPOSE, depthTest: false,
    uniforms: { tScene: { value: sceneTarget.texture }, tB0: { value: levels[0].a.texture }, tB1: { value: levels[1].a.texture }, tB2: { value: levels[2].a.texture }, strength: { value: strength } },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bright);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCamera);
  }

  return {
    strength: compose.uniforms.strength,
    render(scene, camera) {
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);
      // Level one keeps only the bright parts; each smaller level starts from the one before it.
      levels.forEach((lv, i) => {
        if (i === 0) {
          bright.uniforms.tSrc.value = sceneTarget.texture;
          pass(bright, lv.a);
        } else {
          blur.uniforms.tSrc.value = levels[i - 1].a.texture;
          blur.uniforms.step.value.set(0, 0);
          pass(blur, lv.a);
        }
        blur.uniforms.tSrc.value = lv.a.texture;
        blur.uniforms.step.value.set(1 / lv.w, 0);
        pass(blur, lv.b);
        blur.uniforms.tSrc.value = lv.b.texture;
        blur.uniforms.step.value.set(0, 1 / lv.h);
        pass(blur, lv.a);
      });
      pass(compose, null);
    },
  };
}
