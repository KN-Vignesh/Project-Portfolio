import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

export type JeskoFinishType = 'gloss' | 'matte' | 'metallic' | 'carbon' | 'kevlar-carbon';
export type JeskoWheelOption = 'forged-aluminium' | 'aircore-carbon';

export interface JeskoLightingState {
  mode: 'off' | 'drl' | 'headlights' | 'brakes' | 'indicators';
  headlightIntensity: number; // 0..4
  drlIntensity: number;       // 0..3
  taillightIntensity: number; // 0..3
  brakeIntensity: number;     // 0..5
  indicatorIntensity: number; // 0..4
}

export interface JeskoPaintPreset {
  id: string;
  name: string;
  code: string;
  categoryNote: string;
  bodyHex: string;
  accentHex: string;
  caliperHex: string;
  finish: JeskoFinishType;
}

/**
 * Documented factory & customer example configurations for Chapter 08 — Chroma.
 * Explicitly labelled as reference configurations (not claiming every colour is a standard factory option).
 */
export const JESKO_PAINT_PRESETS: JeskoPaintPreset[] = [
  {
    id: 'pearl-white',
    name: 'Crystal Pearl White & Gold Leaf',
    code: 'Example Configuration // 01',
    categoryNote: 'Documented Geneva / Ängelholm Specification',
    bodyHex: '#EDE6D8',
    accentHex: '#B8962E',
    caliperHex: '#B8962E',
    finish: 'metallic',
  },
  {
    id: 'exposed-carbon',
    name: 'KNC Exposed Carbon & 24K Gold',
    code: 'Example Configuration // 02',
    categoryNote: 'Koenigsegg Naked Carbon (KNC) Reference',
    bodyHex: '#18161B',
    accentHex: '#B8962E',
    caliperHex: '#B8962E',
    finish: 'carbon',
  },
  {
    id: 'signature-yellow',
    name: 'Swedish Racing Yellow',
    code: 'Example Configuration // 03',
    categoryNote: 'Heritage Customer Configuration Reference',
    bodyHex: '#E5B822',
    accentHex: '#141316',
    caliperHex: '#141316',
    finish: 'gloss',
  },
  {
    id: 'gloss-black',
    name: 'Obsidian Gloss Black',
    code: 'Example Configuration // 04',
    categoryNote: 'Bespoke Customer Specification Reference',
    bodyHex: '#0D0C10',
    accentHex: '#B8962E',
    caliperHex: '#B8962E',
    finish: 'gloss',
  },
  {
    id: 'metallic-silver',
    name: 'Ängelholm Liquid Silver Metallic',
    code: 'Example Configuration // 05',
    categoryNote: 'Aerodynamic Prototype Reference Finish',
    bodyHex: '#B8BDC4',
    accentHex: '#1A181E',
    caliperHex: '#B8962E',
    finish: 'metallic',
  },
  {
    id: 'racing-red',
    name: 'Crimson Candy Clear-Coated Lacquer',
    code: 'Example Configuration // 06',
    categoryNote: 'Bespoke Customer Specification Reference',
    bodyHex: '#9E1B24',
    accentHex: '#18161B',
    caliperHex: '#EDE6D8',
    finish: 'gloss',
  },
  {
    id: 'electric-blue',
    name: 'Nordic Electric Blue Metallic',
    code: 'Example Configuration // 07',
    categoryNote: 'Bespoke Customer Specification Reference',
    bodyHex: '#1B4D8E',
    accentHex: '#EDE6D8',
    caliperHex: '#E5B822',
    finish: 'metallic',
  },
  {
    id: 'stealth-grey',
    name: 'Battleship Matte Grey & Tang Accent',
    code: 'Example Configuration // 08',
    categoryNote: 'Launch Edition Contrast Specification Reference',
    bodyHex: '#5A5E66',
    accentHex: '#D97B24',
    caliperHex: '#D97B24',
    finish: 'matte',
  },
];

export interface JeskoGhostClone {
  root: THREE.Group;
  spinWheels: (deltaRadians: number, steerAngleRad?: number) => void;
  setWingPitchDeg: (degrees: number) => void;
  setOpacity: (opacity0to1: number) => void;
}

export interface JeskoRiggedModel {
  root: THREE.Group;
  bodyPaintMaterials: THREE.MeshPhysicalMaterial[];
  accentPaintMaterials: THREE.MeshPhysicalMaterial[];
  carbonMaterials: THREE.MeshPhysicalMaterial[];
  caliperMaterials: THREE.MeshStandardMaterial[];
  lightMaterials: THREE.MeshStandardMaterial[];
  glassMaterials: THREE.MeshPhysicalMaterial[];
  engineMaterials: THREE.MeshStandardMaterial[];
  exteriorShellMeshes: THREE.Mesh[];
  internalAnatomyMeshes: THREE.Mesh[];
  wheelMeshes: THREE.Object3D[];
  doorLeftMeshes: THREE.Object3D[];
  doorRightMeshes: THREE.Object3D[];
  hoodMeshes: THREE.Object3D[];
  spoilerMeshes: THREE.Object3D[];
  applyPaint: (preset: JeskoPaintPreset, customFinish?: JeskoFinishType) => void;
  setWheelOption: (option: JeskoWheelOption) => void;
  setLightingState: (state: Partial<JeskoLightingState>) => void;
  setHeadlightsIntensity: (intensity: number) => void;
  setWingPitchDeg: (degrees: number) => void;
  setXRayAmount: (amount0to1: number) => void;
  setDoorsOpen: (open0to1: number) => void;
  spinWheels: (deltaRadians: number, frontSteerAngleRad?: number, rearSpinMultiplier?: number) => void;
  createGhostClone: () => JeskoGhostClone;
}

let cachedRawFbxPromise: Promise<THREE.Group> | null = null;
const textureCache = new Map<string, THREE.Texture>();

function loadCachedTexture(file: string, isSRGB: boolean = true, repeat: number = 1): THREE.Texture {
  const key = `${file}:${isSRGB}:${repeat}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const loader = new THREE.TextureLoader();
  const tex = loader.load(`/models/jesko/${file}`);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
  if (repeat > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  textureCache.set(key, tex);
  return tex;
}

/**
 * Loads `/models/jesko/FINAL_MODEL_AT.fbx` once and caches the parsed 127-mesh hierarchy.
 */
export function fetchRawJeskoFbx(onProgress?: (pct: number) => void): Promise<THREE.Group> {
  if (cachedRawFbxPromise) {
    if (typeof onProgress === 'function') onProgress(100);
    return cachedRawFbxPromise;
  }

  cachedRawFbxPromise = new Promise<THREE.Group>((resolve, reject) => {
    const loader = new FBXLoader();
    loader.setResourcePath('/models/jesko/');
    loader.load(
      '/models/jesko/FINAL_MODEL_AT.fbx',
      (group) => {
        if (typeof onProgress === 'function') onProgress(100);
        resolve(group);
      },
      (evt) => {
        if (typeof onProgress === 'function' && evt.total > 0) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      },
      (err) => {
        cachedRawFbxPromise = null;
        reject(err);
      }
    );
  });

  return cachedRawFbxPromise;
}

/**
 * Centers a mesh's BufferGeometry around its local bounding-box center (or a custom pivot point)
 * and shifts the mesh's position to that pivot so rotation happens around the true mechanical axis.
 */
function recenterMeshPivot(mesh: THREE.Mesh, customWorldPivot?: THREE.Vector3): THREE.Vector3 {
  mesh.geometry = mesh.geometry.clone();
  mesh.geometry.computeBoundingBox();
  const bbox = mesh.geometry.boundingBox;
  if (!bbox) return new THREE.Vector3();

  const pivot = customWorldPivot ? customWorldPivot.clone() : new THREE.Vector3();
  if (!customWorldPivot) {
    bbox.getCenter(pivot);
  }
  mesh.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
  mesh.position.add(pivot);
  return pivot;
}

/**
 * Clones the loaded 2023 Koenigsegg Jesko Attack FBX model, upgrades all Unreal MI_*
 * materials to calibrated Three.js PBR materials, and rigs true mechanical pivots for:
 * - Front & Rear wheels (axle spin + front kingpin steering)
 * - Active top-mounted twin-profile rear wing
 * - Separate Front DRL/Headlight, Rear Taillight/Brake, and Side Mirror Indicator channels
 */
export async function createJeskoRiggedInstance(
  onProgress?: (pct: number) => void,
  isSoftwareGl: boolean = false
): Promise<JeskoRiggedModel> {
  const rawGroup = await fetchRawJeskoFbx(onProgress);
  const root = rawGroup.clone(true);

  // Center X/Z and place tyres flush at Y = 0
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  box.getCenter(center);
  root.position.set(-center.x, -box.min.y, -center.z);
  root.updateMatrixWorld(true);

  // Load real PBR textures from /public/models/jesko/ on hardware GPUs
  const carbonDiff = isSoftwareGl ? null : loadCachedTexture('common_carbon05_black_diff.png', true, 12);
  const carbonNorm = isSoftwareGl ? null : loadCachedTexture('common_carbon05_norm.png', false, 12);
  const tyreDiff = isSoftwareGl ? null : loadCachedTexture('T_Tyre_D.png', true);
  const tyreNorm = isSoftwareGl ? null : loadCachedTexture('T_Tyre_N.png', false);
  const rimDiff = isSoftwareGl ? null : loadCachedTexture('T_Rim_D.png', true);
  const rimNorm = isSoftwareGl ? null : loadCachedTexture('T_Rim_N.png', false);
  const brakeDiff = isSoftwareGl ? null : loadCachedTexture('T_Brake_D.png', true);
  const brakeNorm = isSoftwareGl ? null : loadCachedTexture('T_Brake_N.png', false);
  const engineDiff = isSoftwareGl ? null : loadCachedTexture('T_Engine_D.png', true);
  const engineNorm = isSoftwareGl ? null : loadCachedTexture('T_Engine_N.png', false);
  const cabinDiff = isSoftwareGl ? null : loadCachedTexture('T_Cabin_D.png', true);
  const cabinNorm = isSoftwareGl ? null : loadCachedTexture('T_Cabin_N.png', false);
  const dashEmissive = isSoftwareGl ? null : loadCachedTexture('T_Dashboard_E.png', true);
  const lightDiff = isSoftwareGl ? null : loadCachedTexture('T_Light_D.png', true);
  const lightEmissive = isSoftwareGl ? null : loadCachedTexture('T_Light_E.png', true);
  const logoDiff = isSoftwareGl ? null : loadCachedTexture('T_Logo_D.png', true);
  const leatherDiff = isSoftwareGl ? null : loadCachedTexture('T_Leather_A_D.png', true, 4);
  const leatherNorm = isSoftwareGl ? null : loadCachedTexture('T_Leather_A_N.png', false, 4);

  // Upgraded Physically Based Rendering (PBR) Materials
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    name: 'Jesko_BodyPaint',
    color: new THREE.Color('#EDE6D8'),
    metalness: 0.35,
    roughness: 0.14,
    clearcoat: isSoftwareGl ? 0 : 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
    envMapIntensity: 1.45,
  });

  const accentPaintMat = new THREE.MeshPhysicalMaterial({
    name: 'Jesko_AccentPaint',
    color: new THREE.Color('#B8962E'),
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: isSoftwareGl ? 0 : 0.9,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5,
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({
    name: 'Jesko_CarbonWeave',
    color: new THREE.Color('#1A181E'),
    map: carbonDiff,
    normalMap: carbonNorm,
    normalScale: new THREE.Vector2(0.6, 0.6),
    metalness: 0.35,
    roughness: 0.24,
    clearcoat: isSoftwareGl ? 0 : 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    name: 'Jesko_CanopyGlass',
    color: new THREE.Color('#16141A'),
    metalness: 0.15,
    roughness: 0.06,
    transparent: true,
    opacity: 0.56,
    clearcoat: isSoftwareGl ? 0 : 1.0,
    envMapIntensity: 1.6,
  });

  const lightLensMat = new THREE.MeshPhysicalMaterial({
    name: 'Jesko_LightLens',
    color: new THREE.Color('#EDE6D8'),
    metalness: 0.1,
    roughness: 0.04,
    transparent: true,
    opacity: 0.38,
    clearcoat: isSoftwareGl ? 0 : 1.0,
  });

  // Separate Front Headlight & DRL Emitter Material
  const frontLightMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_FrontHeadlightLED',
    color: new THREE.Color('#F5F2EB'),
    map: lightDiff,
    emissive: new THREE.Color('#F5F2EB'),
    emissiveMap: lightEmissive,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Separate Rear Taillight & Brake Light Emitter Material
  const rearLightMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_RearBrakeLED',
    color: new THREE.Color('#D92B2B'),
    map: lightDiff,
    emissive: new THREE.Color('#D92B2B'),
    emissiveMap: lightEmissive,
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.2,
  });

  // Separate Side Mirror & Turn Indicator Emitter Material
  const indicatorLightMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_IndicatorLED',
    color: new THREE.Color('#E59822'),
    emissive: new THREE.Color('#E59822'),
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.3,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_WheelRim',
    color: new THREE.Color('#24202A'),
    map: rimDiff,
    normalMap: rimNorm,
    metalness: 0.82,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });

  const tyreMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_MichelinTyre',
    color: new THREE.Color('#141316'),
    map: tyreDiff,
    normalMap: tyreNorm,
    metalness: 0.08,
    roughness: 0.78,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_BrakeCaliper',
    color: new THREE.Color('#B8962E'),
    map: brakeDiff,
    normalMap: brakeNorm,
    metalness: 0.75,
    roughness: 0.24,
  });

  const engineMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_TwinTurboV8',
    color: new THREE.Color('#D8D0C2'),
    map: engineDiff,
    normalMap: engineNorm,
    metalness: 0.78,
    roughness: 0.28,
    envMapIntensity: 1.3,
  });

  const exhaustMetalMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_InconelExhaust',
    color: new THREE.Color('#C4AD78'),
    metalness: 0.88,
    roughness: 0.2,
    envMapIntensity: 1.4,
  });

  const cabinMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_CabinInterior',
    color: new THREE.Color('#1A161D'),
    map: cabinDiff,
    normalMap: cabinNorm,
    metalness: 0.2,
    roughness: 0.62,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_AlcantaraLeather',
    color: new THREE.Color('#1C1720'),
    map: leatherDiff,
    normalMap: leatherNorm,
    metalness: 0.08,
    roughness: 0.72,
  });

  const dashboardMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_SmartCluster',
    color: new THREE.Color('#EDE6D8'),
    emissive: new THREE.Color('#B8962E'),
    emissiveMap: dashEmissive,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const logoMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_GhostCrestLogo',
    color: new THREE.Color('#EDE6D8'),
    map: logoDiff,
    metalness: 0.85,
    roughness: 0.18,
  });

  const grilleMat = new THREE.MeshStandardMaterial({
    name: 'Jesko_AeroMeshGrille',
    color: new THREE.Color('#0E0C10'),
    metalness: 0.65,
    roughness: 0.42,
  });

  const exteriorShellMeshes: THREE.Mesh[] = [];
  const internalAnatomyMeshes: THREE.Mesh[] = [];
  const frontWheelSpinMeshes: THREE.Mesh[] = [];
  const frontWheelSteerMeshes: THREE.Mesh[] = [];
  const rearWheelSpinMeshes: THREE.Mesh[] = [];
  const doorLeftMeshes: THREE.Object3D[] = [];
  const doorRightMeshes: THREE.Object3D[] = [];
  const hoodMeshes: THREE.Object3D[] = [];
  const activeWingBladeMeshes: THREE.Mesh[] = [];

  const mapMaterialForMesh = (rawName: string, meshName: string): THREE.Material => {
    const n = rawName || '';
    if (n.includes('MI_1361040001_002')) return bodyPaintMat;
    if (n.includes('MI_Paint1')) return accentPaintMat;
    if (n.includes('MI_Carbon')) return carbonMat;
    if (n.includes('MI_Glass_Light')) return lightLensMat;
    if (n.includes('MI_Glass') || n.includes('MI_Mirror')) return glassMat;
    if (n.includes('MI_Light')) {
      if (/SideMirror/i.test(meshName)) return indicatorLightMat;
      if (/Light_B|Bumper_B|Spoiler/i.test(meshName)) return rearLightMat;
      return frontLightMat;
    }
    if (n.includes('MI_ChangeA_Rim')) return rimMat;
    if (n.includes('MI_ChangeA_Tyre')) return tyreMat;
    if (n.includes('MI_Change_Brake')) return caliperMat;
    if (n.includes('MI_Dashboard')) return dashboardMat;
    if (n.includes('MI_Engine_Tinfoil') || n.includes('MI_Exhaust')) return exhaustMetalMat;
    if (n.includes('MI_Engine_Grid') || n.includes('gruid_alt') || n.includes('MI_Cabin_Grid')) return grilleMat;
    if (n.includes('MI_Engine')) return engineMat;
    if (n.includes('Leather') || n.includes('Suede') || n.includes('Stitch')) return leatherMat;
    if (n.includes('MI_Logo')) return logoMat;
    if (n.includes('MI_Cabin')) return cabinMat;
    return carbonMat;
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const name = mesh.name || '';
    const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgraded = rawMats.map((m) => mapMaterialForMesh(m?.name || '', name));
    mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];

    // 1. Center Front Wheels (20 x 9.5" at z = +1.29) around their true hub axis
    if (/AttackAni_Wheel_FL133|AttackAni_Disc_Scale_FR9/i.test(name)) {
      recenterMeshPivot(mesh);
      mesh.rotation.order = 'YXZ'; // Y = steering kingpin axis, X = rolling axle axis
      frontWheelSpinMeshes.push(mesh);
      frontWheelSteerMeshes.push(mesh);
    }

    // 2. Center Rear Wheels (21 x 12.5" at z = -1.40) around their true hub axis
    if (/AttackSK_Rim_101_SK_Rim_101_MI_ChangeA_Rim3|AttackAni_Wheel_BR152/i.test(name)) {
      recenterMeshPivot(mesh);
      mesh.rotation.order = 'YXZ';
      rearWheelSpinMeshes.push(mesh);
    }

    // 3. Center Active Twin-Profile Rear Wing airfoil blades around their mechanical hinge (0, 1.01, -1.88)
    // while keeping the swan-neck mounting supports (_013) fixed to the rear engine cover
    if (/AttackSK_Spoiler_101_SK_Spoiler_101_MI_Exhaust_012|AttackSK_Spoiler_101_SK_Spoiler_101_MI_Exhaust_014/i.test(name)) {
      recenterMeshPivot(mesh, new THREE.Vector3(0, 1.01, -1.88));
      mesh.userData.baseRotX = mesh.rotation.x;
      activeWingBladeMeshes.push(mesh);
    }

    if (/Door_FL|Door_Lifting_FL|Carwindow_FL/i.test(name)) {
      doorLeftMeshes.push(mesh);
      mesh.userData.basePosY = mesh.position.y;
      mesh.userData.basePosX = mesh.position.x;
    }
    if (/Door_FR/i.test(name)) {
      doorRightMeshes.push(mesh);
      mesh.userData.basePosY = mesh.position.y;
      mesh.userData.basePosX = mesh.position.x;
    }
    if (/SK_Hood|Ani_Hood/i.test(name)) {
      hoodMeshes.push(mesh);
      mesh.userData.basePosY = mesh.position.y;
    }

    const isInternal =
      /SM_Engine|Brake|Rim|Wheel|Disc|Dashboard|Body_Bones/i.test(name) ||
      upgraded.some((m) => m === engineMat || m === caliperMat || m === rimMat || m === dashboardMat);

    if (isInternal) {
      internalAnatomyMeshes.push(mesh);
    } else {
      exteriorShellMeshes.push(mesh);
    }
  });

  const applyPaint = (preset: JeskoPaintPreset, customFinish?: JeskoFinishType) => {
    const finish = customFinish || preset.finish;
    bodyPaintMat.color.set(preset.bodyHex);
    accentPaintMat.color.set(preset.accentHex);
    caliperMat.color.set(preset.caliperHex);

    if (finish === 'gloss') {
      bodyPaintMat.metalness = 0.25;
      bodyPaintMat.roughness = 0.10;
      bodyPaintMat.clearcoat = isSoftwareGl ? 0 : 1.0;
      bodyPaintMat.clearcoatRoughness = 0.04;
      bodyPaintMat.map = null;
    } else if (finish === 'matte') {
      bodyPaintMat.metalness = 0.35;
      bodyPaintMat.roughness = 0.52;
      bodyPaintMat.clearcoat = isSoftwareGl ? 0 : 0.12;
      bodyPaintMat.clearcoatRoughness = 0.42;
      bodyPaintMat.map = null;
    } else if (finish === 'carbon' || finish === 'kevlar-carbon') {
      bodyPaintMat.metalness = 0.40;
      bodyPaintMat.roughness = 0.20;
      bodyPaintMat.clearcoat = isSoftwareGl ? 0 : 0.92;
      bodyPaintMat.clearcoatRoughness = 0.08;
      bodyPaintMat.map = carbonDiff;
    } else {
      // metallic
      bodyPaintMat.metalness = 0.62;
      bodyPaintMat.roughness = 0.16;
      bodyPaintMat.clearcoat = isSoftwareGl ? 0 : 1.0;
      bodyPaintMat.clearcoatRoughness = 0.05;
      bodyPaintMat.map = null;
    }
    bodyPaintMat.needsUpdate = true;
  };

  const setWheelOption = (option: JeskoWheelOption) => {
    if (option === 'forged-aluminium') {
      rimMat.color.set('#C8C6C0');
      rimMat.metalness = 0.92;
      rimMat.roughness = 0.16;
      rimMat.map = rimDiff;
    } else {
      // Optional Koenigsegg Aircore hollow carbon-fibre wheels
      rimMat.color.set('#1C1A22');
      rimMat.metalness = 0.45;
      rimMat.roughness = 0.22;
      rimMat.map = carbonDiff || rimDiff;
    }
    rimMat.needsUpdate = true;
  };

  const setLightingState = (state: Partial<JeskoLightingState>) => {
    if (state.mode) {
      switch (state.mode) {
        case 'off':
          frontLightMat.emissiveIntensity = 0.05;
          rearLightMat.emissiveIntensity = 0.05;
          indicatorLightMat.emissiveIntensity = 0.0;
          break;
        case 'drl':
          frontLightMat.emissive.set('#EDE6D8');
          frontLightMat.emissiveIntensity = 1.35;
          rearLightMat.emissiveIntensity = 0.65;
          indicatorLightMat.emissiveIntensity = 0.0;
          break;
        case 'headlights':
          frontLightMat.emissive.set('#F7F4EB');
          frontLightMat.emissiveIntensity = 3.2;
          rearLightMat.emissiveIntensity = 1.4;
          indicatorLightMat.emissiveIntensity = 0.0;
          break;
        case 'brakes':
          frontLightMat.emissiveIntensity = 2.4;
          rearLightMat.emissive.set('#FF1E1E');
          rearLightMat.emissiveIntensity = 4.5;
          indicatorLightMat.emissiveIntensity = 0.0;
          break;
        case 'indicators':
          frontLightMat.emissiveIntensity = 1.8;
          rearLightMat.emissiveIntensity = 1.4;
          indicatorLightMat.emissive.set('#FF9A1F');
          indicatorLightMat.emissiveIntensity = 3.8;
          break;
      }
    }
    if (typeof state.headlightIntensity === 'number') {
      frontLightMat.emissiveIntensity = Math.max(0.05, state.headlightIntensity);
    }
    if (typeof state.brakeIntensity === 'number') {
      rearLightMat.emissiveIntensity = Math.max(0.05, state.brakeIntensity);
    }
    if (typeof state.indicatorIntensity === 'number') {
      indicatorLightMat.emissiveIntensity = Math.max(0, state.indicatorIntensity);
    }
  };

  const setHeadlightsIntensity = (intensity: number) => {
    frontLightMat.emissiveIntensity = Math.max(0.08, intensity);
    rearLightMat.emissiveIntensity = Math.max(0.08, intensity * 0.55);
    dashboardMat.emissiveIntensity = Math.max(0.3, intensity * 0.65);
  };

  /**
   * Pitches the active top-mounted twin-profile rear wing around its mechanical hinge (-5° to +28°).
   */
  const setWingPitchDeg = (degrees: number) => {
    const clampedDeg = Math.max(-4, Math.min(28, degrees));
    const rad = THREE.MathUtils.degToRad(clampedDeg);
    activeWingBladeMeshes.forEach((blade) => {
      const baseRx = typeof blade.userData.baseRotX === 'number' ? blade.userData.baseRotX : 0;
      blade.rotation.x = baseRx - rad;
    });
  };

  const setXRayAmount = (amount0to1: number) => {
    const clamped = Math.max(0, Math.min(1, amount0to1));
    const isXRay = clamped > 0.02;

    bodyPaintMat.transparent = isXRay;
    bodyPaintMat.opacity = 1 - clamped * 0.82;
    bodyPaintMat.wireframe = clamped > 0.55;

    accentPaintMat.transparent = isXRay;
    accentPaintMat.opacity = 1 - clamped * 0.72;

    carbonMat.transparent = isXRay;
    carbonMat.opacity = 1 - clamped * 0.76;

    engineMat.emissive.set('#B8962E');
    engineMat.emissiveIntensity = clamped * 1.4;
    caliperMat.emissive.set('#B79CFF');
    caliperMat.emissiveIntensity = clamped * 1.2;
  };

  const setDoorsOpen = (open0to1: number) => {
    const t = Math.max(0, Math.min(1, open0to1));
    doorLeftMeshes.forEach((m) => {
      const baseY = typeof m.userData.basePosY === 'number' ? m.userData.basePosY : 0;
      const baseX = typeof m.userData.basePosX === 'number' ? m.userData.basePosX : 0;
      m.position.y = baseY + t * 0.34;
      m.position.x = baseX + t * 0.16;
    });
    doorRightMeshes.forEach((m) => {
      const baseY = typeof m.userData.basePosY === 'number' ? m.userData.basePosY : 0;
      const baseX = typeof m.userData.basePosX === 'number' ? m.userData.basePosX : 0;
      m.position.y = baseY + t * 0.34;
      m.position.x = baseX - t * 0.16;
    });
    hoodMeshes.forEach((m) => {
      const baseY = typeof m.userData.basePosY === 'number' ? m.userData.basePosY : 0;
      m.position.y = baseY + t * 0.18;
    });
  };

  /**
   * Rotates all 4 wheels around their true centered axle hubs (+Z is forward, so +X rotation rolls forward)
   * and applies steering angle `frontSteerAngleRad` around the kingpin Y axis on the front 20" wheels.
   */
  const spinWheels = (
    deltaRadians: number,
    frontSteerAngleRad: number = 0,
    rearSpinMultiplier: number = 1.0
  ) => {
    frontWheelSpinMeshes.forEach((w) => {
      w.rotation.y = frontSteerAngleRad;
      w.rotation.x += deltaRadians;
    });
    rearWheelSpinMeshes.forEach((w) => {
      w.rotation.x += deltaRadians * rearSpinMultiplier;
    });
  };

  /**
   * Creates a complete 127-mesh Ghost Jesko Attack clone for Chapter 05 Velocity side-by-side racing.
   * Uses a semi-transparent blue-white holographic material with visible twin-profile wing and spinning wheels.
   */
  const createGhostClone = (): JeskoGhostClone => {
    const ghostRoot = root.clone(true);
    const ghostBodyMat = new THREE.MeshPhysicalMaterial({
      name: 'Jesko_GhostHologramBody',
      color: new THREE.Color('#D6ECFF'),
      emissive: new THREE.Color('#4B9EFF'),
      emissiveIntensity: 0.45,
      metalness: 0.25,
      roughness: 0.18,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const ghostRimMat = new THREE.MeshStandardMaterial({
      name: 'Jesko_GhostHologramWheel',
      color: new THREE.Color('#E8F4FF'),
      emissive: new THREE.Color('#78B8FF'),
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });

    const ghostFrontWheels: THREE.Mesh[] = [];
    const ghostRearWheels: THREE.Mesh[] = [];
    const ghostWingBlades: THREE.Mesh[] = [];

    ghostRoot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const n = mesh.name || '';
      if (/AttackAni_Wheel_FL133|AttackAni_Disc_Scale_FR9/i.test(n)) {
        mesh.rotation.order = 'YXZ';
        mesh.material = ghostRimMat;
        ghostFrontWheels.push(mesh);
      } else if (/AttackSK_Rim_101_SK_Rim_101_MI_ChangeA_Rim3|AttackAni_Wheel_BR152/i.test(n)) {
        mesh.rotation.order = 'YXZ';
        mesh.material = ghostRimMat;
        ghostRearWheels.push(mesh);
      } else {
        mesh.material = ghostBodyMat;
      }
      if (/AttackSK_Spoiler_101_SK_Spoiler_101_MI_Exhaust_012|AttackSK_Spoiler_101_SK_Spoiler_101_MI_Exhaust_014/i.test(n)) {
        mesh.userData.baseRotX = mesh.rotation.x;
        ghostWingBlades.push(mesh);
      }
    });

    return {
      root: ghostRoot,
      spinWheels: (deltaRad: number, steerRad: number = 0) => {
        ghostFrontWheels.forEach((w) => {
          w.rotation.y = steerRad;
          w.rotation.x += deltaRad;
        });
        ghostRearWheels.forEach((w) => {
          w.rotation.x += deltaRad;
        });
      },
      setWingPitchDeg: (deg: number) => {
        const rad = THREE.MathUtils.degToRad(Math.max(-4, Math.min(28, deg)));
        ghostWingBlades.forEach((b) => {
          const baseRx = typeof b.userData.baseRotX === 'number' ? b.userData.baseRotX : 0;
          b.rotation.x = baseRx - rad;
        });
      },
      setOpacity: (alpha0to1: number) => {
        const c = Math.max(0, Math.min(1, alpha0to1));
        ghostBodyMat.opacity = c * 0.34;
        ghostRimMat.opacity = c * 0.52;
        ghostRoot.visible = c > 0.01;
      },
    };
  };

  return {
    root,
    bodyPaintMaterials: [bodyPaintMat],
    accentPaintMaterials: [accentPaintMat],
    carbonMaterials: [carbonMat],
    caliperMaterials: [caliperMat],
    lightMaterials: [frontLightMat, rearLightMat, indicatorLightMat],
    glassMaterials: [glassMat, lightLensMat],
    engineMaterials: [engineMat],
    exteriorShellMeshes,
    internalAnatomyMeshes,
    wheelMeshes: [...frontWheelSpinMeshes, ...rearWheelSpinMeshes],
    doorLeftMeshes,
    doorRightMeshes,
    hoodMeshes,
    spoilerMeshes: activeWingBladeMeshes,
    applyPaint,
    setWheelOption,
    setLightingState,
    setHeadlightsIntensity,
    setWingPitchDeg,
    setXRayAmount,
    setDoorsOpen,
    spinWheels,
    createGhostClone,
  };
}
