import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

/**
 * Shared nocturnal-stage rendering kit for the Garage and Jesko scenes:
 * an emissive studio environment for paint reflections, a wet asphalt floor,
 * and a bloom → tone map → film-finish post chain.
 */

export interface StudioEnvironmentOptions {
  /** PMREM blur (radians-ish sigma) applied to the emissive studio scene. */
  sigma?: number;
}

/**
 * Builds a dark studio whose only light comes from emissive panels: an overhead strip bank
 * running along the car (+Z), soft front/rear panels, a red panel on one flank and a cyan one
 * on the other, plus a ring above the roof. Reflections on clear-coat paint read as crisp strips.
 */
export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  { sigma = 0.035 }: StudioEnvironmentOptions = {}
): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x000000);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const materials: THREE.Material[] = [];
  const panel = (hex: number, intensity: number, position: [number, number, number], scale: [number, number, number]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(intensity) });
    materials.push(material);
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    envScene.add(mesh);
  };
  for (const x of [-2.2, -0.75, 0.75, 2.2]) panel(0xffffff, 3.2, [x, 6, 0], [0.35, 0.05, 14]);
  panel(0xeef1f5, 1.2, [-9, 2.2, 0], [0.1, 3, 16]);
  panel(0xeef1f5, 0.7, [9, 2.2, 0], [0.1, 3, 16]);
  panel(0xff2a3c, 1, [0, 1.5, -10], [10, 2.5, 0.1]);
  panel(0x7fd8ff, 0.9, [0, 1.2, 10], [8, 1.2, 0.1]);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5) });
  materials.push(ringMaterial);
  const ringGeometry = new THREE.TorusGeometry(4, 0.08, 8, 96);
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 4;
  envScene.add(ring);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(envScene, sigma).texture;
  pmrem.dispose();
  box.dispose();
  ringGeometry.dispose();
  materials.forEach((material) => material.dispose());
  return texture;
}

/** Grey speckled noise used as both colour and roughness map for a dark asphalt floor. */
export function createAsphaltTexture(repeat = 26): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) {
      const grain = 90 + Math.random() * 60 + (Math.random() < 0.02 ? 70 : 0);
      image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = grain;
      image.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  return texture;
}

const WET_FLOOR_SHADER = {
  name: 'NocturnalWetFloor',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uStrength: { value: 0.55 },
    uTravel: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vReflectUv;
    varying vec3 vWorldPos;
    void main() {
      vReflectUv = textureMatrix * vec4(position, 1.0);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorldPos = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uTravel;
    varying vec4 vReflectUv;
    varying vec3 vWorldPos;

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }
    float valueNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
                 mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
    }

    void main() {
      vec2 p = vWorldPos.xz + vec2(0.0, uTravel);
      float wetness = smoothstep(0.3, 0.8, valueNoise(p * 0.32));
      vec2 ripple = vec2(valueNoise(p * vec2(1.7, 6.5)), valueNoise(p * vec2(1.7, 6.5) + 17.3)) - 0.5;
      vec4 projected = vReflectUv;
      projected.xy += ripple * projected.w * mix(0.028, 0.005, wetness);
      float radius = length(vWorldPos.xz);
      float blur = mix(0.0045, 0.0011, wetness) * (1.0 + radius * 0.1) * projected.w;
      vec3 sum = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        float angle = float(i) * 2.399963;
        float ring = sqrt((float(i) + 0.5) / 8.0);
        vec2 offset = vec2(cos(angle), sin(angle)) * ring * blur;
        sum += texture2DProj(tDiffuse, vec4(projected.xy + offset, projected.zw)).rgb;
      }
      sum /= 8.0;
      float falloff = 1.0 - smoothstep(3.0, 21.0, radius);
      gl_FragColor = vec4(sum * uStrength * falloff * mix(0.4, 1.0, wetness), 1.0);
    }
  `,
};

/**
 * Half-resolution planar reflection rendered additively over a rough floor. The reflection is
 * rippled and blurred by a puddle mask so it reads as wet asphalt rather than a mirror.
 */
export function createWetFloorReflector(radius = 40, pixelRatio = 1): Reflector {
  const dpr = Math.min(pixelRatio, 1.5);
  const reflector = new Reflector(new THREE.CircleGeometry(radius, 64), {
    shader: WET_FLOOR_SHADER,
    textureWidth: Math.round(window.innerWidth * dpr * 0.5),
    textureHeight: Math.round(window.innerHeight * dpr * 0.5),
    clipBias: 0.003,
  });
  const material = reflector.material as THREE.ShaderMaterial;
  material.transparent = true;
  material.blending = THREE.AdditiveBlending;
  material.depthWrite = false;
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.002;
  reflector.renderOrder = 1;
  return reflector;
}

export function resizeWetFloorReflector(reflector: Reflector, width: number, height: number, pixelRatio: number): void {
  const dpr = Math.min(pixelRatio, 1.5);
  reflector.getRenderTarget().setSize(Math.round(width * dpr * 0.5), Math.round(height * dpr * 0.5));
}

export const FILM_FINISH_SHADER = {
  name: 'NocturnalFilmFinish',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uVignetteOffset: { value: 0.28 },
    uVignetteDarkness: { value: 0.72 },
    uGrain: { value: 0.12 },
    uAberration: { value: 0.002 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVignetteOffset;
    uniform float uVignetteDarkness;
    uniform float uGrain;
    uniform float uAberration;
    varying vec2 vUv;

    float grainHash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 fromCenter = vUv - 0.5;
      float radius = length(fromCenter);
      vec2 split = fromCenter * uAberration * radius * 4.0;
      vec3 color = vec3(
        texture2D(tDiffuse, vUv + split).r,
        texture2D(tDiffuse, vUv).g,
        texture2D(tDiffuse, vUv - split).b
      );
      color *= smoothstep(0.8, uVignetteOffset * 0.799, radius * (uVignetteDarkness + uVignetteOffset));
      float grain = grainHash(vUv * uResolution + fract(uTime * 7.31) * 911.0);
      color += color * grain * uGrain;
      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

export interface CinematicComposerOptions {
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  bloomSmoothing?: number;
  /** Adds vignette, grain and radial chromatic aberration after tone mapping. */
  filmFinish?: boolean;
  multisample?: number;
}

export interface CinematicComposer {
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  finish: ShaderPass | null;
  setSize: (width: number, height: number) => void;
  render: (elapsedSeconds: number) => void;
  dispose: () => void;
}

/** RenderPass → bloom (linear HDR) → OutputPass (renderer tone mapping) → optional film finish. */
export function createCinematicComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  { bloomStrength, bloomRadius, bloomThreshold, bloomSmoothing = 0.25, filmFinish = true, multisample = 4 }: CinematicComposerOptions
): CinematicComposer {
  const size = renderer.getSize(new THREE.Vector2());
  const pixelRatio = renderer.getPixelRatio();
  const target = new THREE.WebGLRenderTarget(size.x * pixelRatio, size.y * pixelRatio, {
    type: THREE.HalfFloatType,
    samples: multisample,
  });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(size.x, size.y);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), bloomStrength, bloomRadius, bloomThreshold);
  bloom.highPassUniforms['smoothWidth'].value = bloomSmoothing;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let finish: ShaderPass | null = null;
  if (filmFinish) {
    finish = new ShaderPass(FILM_FINISH_SHADER);
    finish.uniforms['uResolution'].value.set(size.x * pixelRatio, size.y * pixelRatio);
    composer.addPass(finish);
  }
  return {
    composer,
    bloom,
    finish,
    setSize: (width, height) => {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
      bloom.setSize(width, height);
      finish?.uniforms['uResolution'].value.set(width * renderer.getPixelRatio(), height * renderer.getPixelRatio());
    },
    render: (elapsedSeconds) => {
      if (finish) finish.uniforms['uTime'].value = elapsedSeconds;
      composer.render();
    },
    dispose: () => {
      bloom.dispose();
      finish?.dispose();
      composer.dispose();
      target.dispose();
    },
  };
}

/** GSAP-style power2.inOut on a clamped 0..1 input. */
export function easePower2InOut(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/** Hero framing used by the Jesko Awakening shot, widened for narrow viewports. */
export function getNocturnalHeroScale(aspect: number): number {
  return Math.sqrt(THREE.MathUtils.clamp(1.55 / Math.max(0.05, aspect), 1, 3.3));
}
