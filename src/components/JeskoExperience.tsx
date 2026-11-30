import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGarageStore } from '../store/useGarageStore';
import * as THREE from 'three';
import {
  createAsphaltTexture,
  createCinematicComposer,
  createStudioEnvironment,
  createWetFloorReflector,
  easePower2InOut,
  getNocturnalHeroScale,
  resizeWetFloorReflector,
} from '../utils/nocturnalStage';
import {
  JESKO_PAINT_PRESETS,
  JeskoFinishType,
  JeskoGhostClone,
  JeskoRiggedModel,
  JeskoWheelOption,
  createJeskoRiggedInstance,
} from '../utils/jeskoModelLoader';
import {
  ATTACK_VS_ABSOLUT_COMPARISON,
  JESKO_ANATOMY_HOTSPOTS,
  JESKO_CALIPER_FINISHES,
  JESKO_CAMERA_PRESETS,
  JESKO_CAMERA_PRESET_LIST,
  JESKO_CIRCUIT_SHOTS,
  JESKO_EIGHT_WORLDS,
  JESKO_LIGHT_PRESET_LIST,
  JESKO_LIGHT_STUDIO_PRESETS,
  JESKO_ORIGIN_MILESTONES,
  JESKO_SCIENCE_SPEC_GROUPS,
  JeskoAnatomyHotspotId,
  JeskoCameraPresetId,
  JeskoCircuitCamId,
  JeskoLightPresetId,
  evaluateJeskoWorldForScroll,
  focalLengthToVerticalFov,
  getAwakeningFraming,
} from '../utils/jeskoWorldsData';
import {
  DragRunState,
  LaneSplitTimes,
  QUARTER_MILE_METERS,
  TwoLaneTimeslip,
  buildTwoLaneTimeslip,
  createInitialDragRunState,
  stepDragRunState,
} from '../utils/jeskoTelemetry';
import { garageAudio } from '../utils/audio';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function getWorldScrollTarget(index: number): number {
  const w = JESKO_EIGHT_WORLDS[index];
  if (!w) return 0;
  return Number(((w.startProgress + w.endProgress) * 0.5).toFixed(4));
}

const SHADOW_STORAGE_KEY = 'jesko_attack_best_quarter_mile_v1';

const NOCTURNAL_BACKGROUND = 0x070809;
const NOCTURNAL_FOG_DENSITY = 0.03;
const PRE_IGNITION_ENV_INTENSITY = 0.004;
const POST_IGNITION_ENV_GAIN = 1.05;
const TORCH_PRE_IGNITION_INTENSITY = 520;
const TORCH_POST_IGNITION_INTENSITY = 140;
const IGNITION_RAMP_SECONDS = 2.6;
// Hero shot measured on the URUS reference (camera 6.2,1.45,7.6 → target −0.6,0.5,0.4, 30° fov),
// rotated into the Jesko's +Z-forward frame and scaled by the length ratio 4.626 / 5.112.
const AWAKENING_HERO_SHOT = {
  position: [-6.88, 1.31, 5.62] as [number, number, number],
  target: [-0.36, 0.45, -0.54] as [number, number, number],
  fov: 30,
};

function loadBestQuarterMileShadow(): LaneSplitTimes | null {
  try {
    const raw = window.localStorage.getItem(SHADOW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LaneSplitTimes;
    if (typeof parsed?.quarterEt === 'number') return parsed;
    return null;
  } catch {
    return null;
  }
}

function saveBestQuarterMileShadow(splits: LaneSplitTimes): void {
  try {
    const existing = loadBestQuarterMileShadow();
    if (!existing || splits.quarterEt < existing.quarterEt) {
      window.localStorage.setItem(SHADOW_STORAGE_KEY, JSON.stringify(splits));
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface JeskoExperienceProps {
  onEnterEngineeringGarage?: () => void;
}

type DragTreeStage =
  | 'idle'
  | 'prestage'
  | 'staged'
  | 'amber1'
  | 'amber2'
  | 'amber3'
  | 'green'
  | 'foul'
  | 'finished';

interface ProjectedHotspot {
  id: JeskoAnatomyHotspotId;
  code: string;
  label: string;
  metric: string;
  subsystem: string;
  detail: string;
  focusCamera: JeskoCameraPresetId;
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Generates an architectural 3D "JESKO" brushed-titanium & controlled-crimson backdrop monument
 * behind the vehicle inside The Obsidian Chamber.
 */
function create3DJeskoTypeWall(): {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  group.name = 'Jesko3DBackdropWordmark';
  const materials: THREE.MeshStandardMaterial[] = [];

  const letters = ['J', 'E', 'S', 'K', 'O'];
  const spacing = 1.65;
  const startX = -((letters.length - 1) * spacing) / 2;

  letters.forEach((char, idx) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#10151B';
      ctx.strokeStyle = 'rgba(181, 43, 48, 0.42)';
      ctx.lineWidth = 4;
      ctx.font = '900 250px "Bebas Neue", "Anton", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(char, 128, 168);
      ctx.strokeText(char, 128, 168);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.32,
      metalness: 0.82,
      opacity: 0.92,
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.2), mat);
    mesh.position.set(startX + idx * spacing, 1.32, -3.55);
    group.add(mesh);
  });

  group.position.y = 8;
  group.visible = false;
  return { group, materials };
}

/**
 * Creates a 3D orthographic engineering dimension blueprint grid on the floor around the Jesko Attack
 * (Length: 4,626 mm · Width: 2,030 mm · Wheelbase: 2,700 mm · Height: 1,210 mm).
 */
function createBlueprintDimensionRig(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'JeskoBlueprintDimensionRig';

  const lineMatCrimson = new THREE.LineBasicMaterial({
    color: 0xb52b30,
    transparent: true,
    opacity: 0.78,
  });
  const lineMatTitanium = new THREE.LineBasicMaterial({
    color: 0xaeb5bd,
    transparent: true,
    opacity: 0.45,
  });

  // Vehicle bounding rectangle (4.626m length x 2.030m width) slightly above floor (y = 0.018)
  const halfL = 2.313;
  const halfW = 1.015;
  const y = 0.018;

  const rectPts = [
    new THREE.Vector3(-halfW, y, -halfL),
    new THREE.Vector3(halfW, y, -halfL),
    new THREE.Vector3(halfW, y, halfL),
    new THREE.Vector3(-halfW, y, halfL),
    new THREE.Vector3(-halfW, y, -halfL),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rectPts), lineMatTitanium));

  // Length measurement line on right flank (x = +1.48, z = -2.313..+2.313)
  const lenPts = [
    new THREE.Vector3(1.32, y, -halfL),
    new THREE.Vector3(1.56, y, -halfL),
    new THREE.Vector3(1.48, y, -halfL),
    new THREE.Vector3(1.48, y, halfL),
    new THREE.Vector3(1.32, y, halfL),
    new THREE.Vector3(1.56, y, halfL),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lenPts), lineMatCrimson));

  // Wheelbase measurement line on left flank (x = -1.48, z = -1.35..+1.35 -> 2,700 mm)
  const wbPts = [
    new THREE.Vector3(-1.32, y, -1.35),
    new THREE.Vector3(-1.56, y, -1.35),
    new THREE.Vector3(-1.48, y, -1.35),
    new THREE.Vector3(-1.48, y, 1.35),
    new THREE.Vector3(-1.32, y, 1.35),
    new THREE.Vector3(-1.56, y, 1.35),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wbPts), lineMatCrimson));

  // Front width measurement line (z = +2.62, x = -1.015..+1.015 -> 2,030 mm)
  const widPts = [
    new THREE.Vector3(-halfW, y, 2.52),
    new THREE.Vector3(-halfW, y, 2.72),
    new THREE.Vector3(-halfW, y, 2.64),
    new THREE.Vector3(halfW, y, 2.64),
    new THREE.Vector3(halfW, y, 2.52),
    new THREE.Vector3(halfW, y, 2.72),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(widPts), lineMatTitanium));

  // Rear wing height mast (1,210 mm)
  const hgtPts = [
    new THREE.Vector3(-1.48, 0.018, -2.06),
    new THREE.Vector3(-1.48, 1.21, -2.06),
    new THREE.Vector3(-1.32, 1.21, -2.06),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hgtPts), lineMatCrimson));

  group.visible = false;
  return group;
}

/**
 * Creates a soft radial contact shadow grounding disc beneath the car so it never floats.
 */
function createContactShadowDisc(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(3.2, 5.8);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.012;
  return mesh;
}

export const JeskoExperience: React.FC<JeskoExperienceProps> = ({
  onEnterEngineeringGarage,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const anatomyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const hotspotCloseRef = useRef<HTMLButtonElement | null>(null);
  const chapterTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Check URL query params for instant ignition (?ignite=1 or ?autostart=1)
  const initialAutoIgnite = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const p = new URLSearchParams(window.location.search);
    return p.get('ignite') === '1' || p.get('autostart') === '1';
  }, []);

  // Loading & Pre-Ignition State
  const [loadPct, setLoadPct] = useState<number>(14);
  const [modelReady, setModelReady] = useState<boolean>(false);
  const [modelLoadFailed, setModelLoadFailed] = useState(false);
  const [ignited, setIgnited] = useState<boolean>(initialAutoIgnite);
  const [igniteHoldProgress, setIgniteHoldProgress] = useState<number>(initialAutoIgnite ? 1 : 0);
  const [isHoldingIgnite, setIsHoldingIgnite] = useState<boolean>(false);

  // Scroll & World State (locked at 0 until ignited)
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const scrollTargetRef = useRef<number>(0);
  const scrollCurrentRef = useRef<number>(0);
  const ignitedRef = useRef<boolean>(initialAutoIgnite);
  const igniteHoldRef = useRef<number>(initialAutoIgnite ? 1 : 0);
  const isHoldingIgniteRef = useRef<boolean>(false);
  const postIgnitionElapsedRef = useRef<number>(initialAutoIgnite ? 2.0 : 0);

  // Part 04 & Part 08: Camera Director, Light Studio, Car Examination, Blueprint Overlay, Discovery
  const [cameraOverride, setCameraOverride] = useState<JeskoCameraPresetId | 'AUTO'>('AUTO');
  const cameraOverrideRef = useRef<JeskoCameraPresetId | 'AUTO'>('AUTO');
  const [lightStudioOverride, setLightStudioOverride] = useState<JeskoLightPresetId | 'AUTO'>('AUTO');
  const lightStudioOverrideRef = useRef<JeskoLightPresetId | 'AUTO'>('AUTO');
  const [examinationMode, setExaminationMode] = useState<boolean>(false);
  const examinationModeRef = useRef<boolean>(false);
  const [technicalOverlay, setTechnicalOverlay] = useState<boolean>(false);
  const technicalOverlayRef = useRef<boolean>(false);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [directorDrawerTab, setDirectorDrawerTab] = useState<
    'none' | 'cameras' | 'lights' | 'aero'
  >('none');

  // World 02: Origin Milestone & Attack vs Absolut Drawer
  const [activeOriginIdx, setActiveOriginIdx] = useState<number>(0);
  const [showAttackVsAbsolut, setShowAttackVsAbsolut] = useState<boolean>(false);

  // World 03: Anatomy Hotspots, Illustrative CFD Airflow, Wing Angle, Exploded X-Ray & Discovery
  const [windTunnelEnabled, setWindTunnelEnabled] = useState<boolean>(false);
  const [anatomyControlsOpen, setAnatomyControlsOpen] = useState(false);
  const anatomyControlsOpenRef = useRef(false);
  const [chapterDetailsOpen, setChapterDetailsOpen] = useState(false);
  const chapterDetailsOpenRef = useRef(false);
  const windTunnelRef = useRef<boolean>(false);
  const [wingAngleOverride, setWingAngleOverride] = useState<number | null>(null);
  const wingAngleOverrideRef = useRef<number | null>(null);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const explodeTargetRef = useRef<number>(0);
  const currentExplodeRef = useRef<number>(0);
  const [activeHotspot, setActiveHotspot] = useState<JeskoAnatomyHotspotId | null>(null);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [discoveredHotspots, setDiscoveredHotspots] = useState<JeskoAnatomyHotspotId[]>([]);

  // World 04: The Heart — Fuel Map (E85 1,600 HP vs 98 RON 1,280 HP) & Interactive Throttle Dyno
  const [fuelMode, setFuelMode] = useState<'E85' | '98_RON'>('E85');
  const [isRevvingHeart, setIsRevvingHeart] = useState<boolean>(false);
  const isRevvingHeartRef = useRef<boolean>(false);
  const [heartDynoRpm, setHeartDynoRpm] = useState<number>(1350);
  const heartDynoRpmRef = useRef<number>(1350);

  // World 05: The Attack — Guided Circuit Camera vs Interactive ¼-Mile Drag Strip
  const [attackExperienceMode, setAttackExperienceMode] = useState<'circuit' | 'drag'>('drag');
  const attackModeRef = useRef<'circuit' | 'drag'>('drag');
  const [dragPresentationOpen, setDragPresentationOpen] = useState(false);
  const dragPresentationOpenRef = useRef(false);
  const [activeCircuitShotId, setActiveCircuitShotId] =
    useState<JeskoCircuitCamId>('front-tracking');
  const activeCircuitShotRef = useRef<JeskoCircuitCamId>('front-tracking');

  // World 06: The Art of Personalization — Paint, Finish, Wheels, Calipers, Headlight Mode
  const [selectedPaintIndex, setSelectedPaintIndex] = useState<number>(0);
  const [selectedFinish, setSelectedFinish] = useState<JeskoFinishType>('gloss');
  const [selectedWheel, setSelectedWheel] = useState<JeskoWheelOption>('aircore-carbon');
  const [selectedCaliperIdx, setSelectedCaliperIdx] = useState<number>(0);
  const [headlightMode, setHeadlightMode] = useState<'off' | 'drl' | 'high'>('high');
  const headlightModeRef = useRef(headlightMode);

  // World 07: The Science of Performance — Active Spec Tab
  const [activeScienceTab, setActiveScienceTab] = useState<number>(0);

  // Sound & Fullscreen
  const soundEnabled = useGarageStore((state) => state.soundEnabled);
  const setSoundEnabled = useGarageStore((state) => state.setSoundEnabled);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Real-Time Quarter-Mile Drag Race State (World 05)
  const [dragStage, setDragStage] = useState<DragTreeStage>('idle');
  const dragStageRef = useRef<DragTreeStage>('idle');
  const [isHoldingLaunch, setIsHoldingLaunch] = useState<boolean>(false);
  const isHoldingLaunchRef = useRef<boolean>(false);
  const [playerDragState, setPlayerDragState] = useState<DragRunState>(() =>
    createInitialDragRunState(145)
  );
  const playerDragRef = useRef<DragRunState>(createInitialDragRunState(145));
  const cpuDragRef = useRef<DragRunState>(createInitialDragRunState(158));
  const [cpuDistanceM, setCpuDistanceM] = useState<number>(0);
  const [timeslip, setTimeslip] = useState<TwoLaneTimeslip | null>(null);
  const [scoreYou, setScoreYou] = useState<number>(0);
  const [scoreOpponent, setScoreOpponent] = useState<number>(0);
  const [savedShadowSplits, setSavedShadowSplits] = useState<LaneSplitTimes | null>(() =>
    loadBestQuarterMileShadow()
  );
  const greenTimestampRef = useRef<number>(0);
  const treeTimersRef = useRef<number[]>([]);

  // User Orbit & Zoom Offset
  const userOrbitYawRef = useRef<number>(0);
  const userOrbitPitchRef = useRef<number>(0);
  const userZoomScaleRef = useRef<number>(1.0);
  const isDraggingOrbitRef = useRef<boolean>(false);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Pointer NDC for flashlight torch raycasting in pitch-black pre-ignition
  const pointerNdcRef = useRef<THREE.Vector2>(new THREE.Vector2(0, -0.1));

  // Refs to Three.js Rig & Lights
  const jeskoRigRef = useRef<JeskoRiggedModel | null>(null);
  const ghostCloneRef = useRef<JeskoGhostClone | null>(null);
  const exhaustFlamePowerRef = useRef<number>(0);

  // Evaluate active World (01..08) from scrollProgress
  const { world: activeWorld, worldIndex: activeWorldIndex } = useMemo(
    () => evaluateJeskoWorldForScroll(scrollProgress),
    [scrollProgress]
  );

  useEffect(() => {
    setAnatomyControlsOpen(false);
    setChapterDetailsOpen(false);
    setActiveHotspot(null);
  }, [activeWorld.id]);
  useEffect(() => {
    if (activeHotspot && activeWorld.id === 'anatomy') hotspotCloseRef.current?.focus();
  }, [activeHotspot, activeWorld.id]);

  // Sync mutable refs for zero-re-mount animation loop
  useEffect(() => {
    ignitedRef.current = ignited;
  }, [ignited]);
  useEffect(() => {
    cameraOverrideRef.current = cameraOverride;
  }, [cameraOverride]);
  useEffect(() => {
    lightStudioOverrideRef.current = lightStudioOverride;
  }, [lightStudioOverride]);
  useEffect(() => {
    examinationModeRef.current = examinationMode;
  }, [examinationMode]);
  useEffect(() => {
    technicalOverlayRef.current = technicalOverlay;
  }, [technicalOverlay]);
  useEffect(() => {
    windTunnelRef.current = windTunnelEnabled;
  }, [windTunnelEnabled]);
  useEffect(() => {
    anatomyControlsOpenRef.current = anatomyControlsOpen;
  }, [anatomyControlsOpen]);
  useEffect(() => {
    chapterDetailsOpenRef.current = chapterDetailsOpen;
  }, [chapterDetailsOpen]);
  useEffect(() => {
    dragPresentationOpenRef.current = dragPresentationOpen;
  }, [dragPresentationOpen]);
  useEffect(() => {
    wingAngleOverrideRef.current = wingAngleOverride;
  }, [wingAngleOverride]);
  useEffect(() => {
    isRevvingHeartRef.current = isRevvingHeart;
  }, [isRevvingHeart]);
  useEffect(() => {
    attackModeRef.current = attackExperienceMode;
  }, [attackExperienceMode]);
  useEffect(() => {
    activeCircuitShotRef.current = activeCircuitShotId;
  }, [activeCircuitShotId]);
  useEffect(() => {
    dragStageRef.current = dragStage;
  }, [dragStage]);
  useEffect(() => {
    isHoldingLaunchRef.current = isHoldingLaunch;
  }, [isHoldingLaunch]);
  useEffect(() => {
    headlightModeRef.current = headlightMode;
  }, [headlightMode]);

  // Apply Bespoke Paint, Finish, Wheel & Caliper Configuration to the 3D Jesko Rig
  useEffect(() => {
    const rig = jeskoRigRef.current;
    if (!rig) return;
    const basePreset = JESKO_PAINT_PRESETS[selectedPaintIndex] || JESKO_PAINT_PRESETS[0];
    const caliper = JESKO_CALIPER_FINISHES[selectedCaliperIdx] || JESKO_CALIPER_FINISHES[0];
    rig.applyPaint(
      {
        ...basePreset,
        caliperHex: caliper.hex,
      },
      selectedFinish
    );
    rig.setWheelOption(selectedWheel);
  }, [selectedPaintIndex, selectedFinish, selectedWheel, selectedCaliperIdx, modelReady]);

  useEffect(() => {
    const rig = jeskoRigRef.current;
    if (!rig || !ignited) return;
    if (headlightMode === 'off') {
      rig.setLightingState({
        mode: 'off',
        headlightIntensity: 0.0,
        drlIntensity: 0.0,
        taillightIntensity: 0.0,
        brakeIntensity: 0.0,
      });
    } else if (headlightMode === 'drl') {
      rig.setLightingState({
        mode: 'drl',
        headlightIntensity: 1.2,
        drlIntensity: 1.9,
        taillightIntensity: 1.2,
        brakeIntensity: 0.8,
      });
    } else {
      rig.setLightingState({
        mode: 'headlights',
        headlightIntensity: 3.2,
        drlIntensity: 2.5,
        taillightIntensity: 1.9,
        brakeIntensity: 1.4,
      });
    }
  }, [headlightMode, ignited, modelReady]);

  const clearTreeTimers = useCallback(() => {
    treeTimersRef.current.forEach((id) => window.clearTimeout(id));
    treeTimersRef.current = [];
  }, []);

  // Complete Ignition Sequence
  const triggerCompleteIgnition = useCallback(() => {
    if (ignitedRef.current) return;
    ignitedRef.current = true;
    isHoldingIgniteRef.current = false;
    igniteHoldRef.current = 1;
    setIgniteHoldProgress(1);
    setIsHoldingIgnite(false);
    setIgnited(true);
    postIgnitionElapsedRef.current = 0.001;

    garageAudio.stopIgnitionCrank(true);
    exhaustFlamePowerRef.current = 1.65;
  }, []);

  // Replay entire experience from pre-ignition darkness
  const handleReplayExperience = useCallback(() => {
    clearTreeTimers();
    scrollTargetRef.current = 0;
    scrollCurrentRef.current = 0;
    setScrollProgress(0);
    setCameraOverride('AUTO');
    setLightStudioOverride('AUTO');
    setExaminationMode(false);
    setAnatomyControlsOpen(false);
    setChapterDetailsOpen(false);
    setDragPresentationOpen(false);
    userOrbitYawRef.current = 0;
    userOrbitPitchRef.current = 0;
    userZoomScaleRef.current = 1.0;
    ignitedRef.current = false;
    igniteHoldRef.current = 0;
    postIgnitionElapsedRef.current = 0;
    setIgniteHoldProgress(0);
    setIgnited(false);
    if (jeskoRigRef.current) {
      jeskoRigRef.current.setLightingState({
        mode: 'off',
        headlightIntensity: 0,
        drlIntensity: 0,
        taillightIntensity: 0,
        brakeIntensity: 0,
      });
    }
  }, [clearTreeTimers]);

  const startHoldIgnite = useCallback(() => {
    if (ignitedRef.current || isHoldingIgniteRef.current) return;
    isHoldingIgniteRef.current = true;
    setIsHoldingIgnite(true);
    garageAudio.startIgnitionHoldAudio();
  }, []);

  const stopHoldIgnite = useCallback(() => {
    if (ignitedRef.current) return;
    if (isHoldingIgniteRef.current) {
      isHoldingIgniteRef.current = false;
      setIsHoldingIgnite(false);
      garageAudio.stopIgnitionCrank(false);
    }
  }, []);

  // Quarter-Mile Drag Race Controls (World 05)
  const resetDragRace = useCallback(() => {
    clearTreeTimers();
    setDragStage('idle');
    dragStageRef.current = 'idle';
    setIsHoldingLaunch(false);
    isHoldingLaunchRef.current = false;
    const initialYou = createInitialDragRunState(145);
    const initialCpu = createInitialDragRunState(158);
    playerDragRef.current = initialYou;
    cpuDragRef.current = initialCpu;
    setPlayerDragState(initialYou);
    setCpuDistanceM(0);
    setTimeslip(null);
  }, [clearTreeTimers]);

  const handleLaunchPressDown = useCallback(() => {
    const stage = dragStageRef.current;

    if (stage === 'finished' || stage === 'foul') {
      resetDragRace();
      return;
    }

    if (stage === 'green') {
      const curr = playerDragRef.current;
      if (!curr.finished && curr.gear < 9) {
        const inOptimalWindow = curr.rpm >= 7600 && curr.rpm <= 8480;
        const speedBoost = inOptimalWindow ? 4.8 : 1.1;
        const nextGear = curr.gear + 1;
        const nextRpm = Math.max(4800, Math.round(curr.rpm * 0.72));
        playerDragRef.current = {
          ...curr,
          gear: nextGear,
          speedKmh: Math.min(435, curr.speedKmh + speedBoost),
          rpm: nextRpm,
        };
        setPlayerDragState(playerDragRef.current);
        exhaustFlamePowerRef.current = inOptimalWindow ? 1.35 : 0.75;
        garageAudio.playExhaustBackfire(inOptimalWindow ? 0.85 : 0.45);
      }
      return;
    }

    if (stage === 'idle') {
      setIsHoldingLaunch(true);
      isHoldingLaunchRef.current = true;
      setDragStage('prestage');
      dragStageRef.current = 'prestage';
      garageAudio.playJeskoRevAsset();

      clearTreeTimers();
      const t1 = window.setTimeout(() => {
        if (!isHoldingLaunchRef.current) return;
        setDragStage('staged');
        dragStageRef.current = 'staged';
      }, 360);
      const t2 = window.setTimeout(() => {
        if (!isHoldingLaunchRef.current) return;
        setDragStage('amber1');
        dragStageRef.current = 'amber1';
      }, 850);
      const t3 = window.setTimeout(() => {
        if (!isHoldingLaunchRef.current) return;
        setDragStage('amber2');
        dragStageRef.current = 'amber2';
      }, 1250);
      const t4 = window.setTimeout(() => {
        if (!isHoldingLaunchRef.current) return;
        setDragStage('amber3');
        dragStageRef.current = 'amber3';
      }, 1650);
      const t5 = window.setTimeout(() => {
        if (!isHoldingLaunchRef.current) return;
        greenTimestampRef.current = performance.now();
        setDragStage('green');
        dragStageRef.current = 'green';
      }, 2050);

      treeTimersRef.current = [t1, t2, t3, t4, t5];
    }
  }, [clearTreeTimers, resetDragRace]);

  const handleLaunchRelease = useCallback(() => {
    if (!isHoldingLaunchRef.current) return;
    setIsHoldingLaunch(false);
    isHoldingLaunchRef.current = false;

    const stage = dragStageRef.current;
    if (
      stage === 'prestage' ||
      stage === 'staged' ||
      stage === 'amber1' ||
      stage === 'amber2' ||
      stage === 'amber3'
    ) {
      clearTreeTimers();
      setDragStage('foul');
      dragStageRef.current = 'foul';
      setScoreOpponent((s) => s + 1);
      return;
    }

    if (stage === 'green') {
      const rtMs = Math.max(
        45,
        Math.min(650, Math.round(performance.now() - greenTimestampRef.current))
      );
      const runYou = createInitialDragRunState(rtMs);
      const runCpu = createInitialDragRunState(savedShadowSplits?.rtMs ?? 158);
      playerDragRef.current = {
        ...runYou,
        speedKmh: 18,
        rpm: 5200,
      };
      cpuDragRef.current = {
        ...runCpu,
        speedKmh: 16,
        rpm: 5000,
      };
      setPlayerDragState(playerDragRef.current);
      exhaustFlamePowerRef.current = 1.45;
      garageAudio.playJeskoRevAsset();
    }
  }, [clearTreeTimers, savedShadowSplits]);

  // Select hotspot & record discovery
  const handleSelectHotspot = useCallback((id: JeskoAnatomyHotspotId) => {
    setActiveHotspot((prev) => (prev === id ? null : id));
    setDiscoveredHotspots((prev) => (prev.includes(id) ? prev : [...prev, id]));
    const found = JESKO_ANATOMY_HOTSPOTS.find((h) => h.id === id);
    if (found) {
      setCameraOverride(found.focusCamera);
    }
  }, []);

  // Reset camera & orbit offsets
  const handleResetView = useCallback(() => {
    userOrbitYawRef.current = 0;
    userOrbitPitchRef.current = 0;
    userZoomScaleRef.current = 1.0;
    setCameraOverride('AUTO');
    setActiveHotspot(null);
  }, []);

  // Toggle Fullscreen
  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  // Keyboard bindings (Spacebar to ignite / rev / launch, H for Zen HUD toggle, 1-8 for Worlds)
  useEffect(() => {
    const isInteractiveControl = (target: EventTarget | null) =>
      target instanceof Element &&
      !!target.closest('button:not(#igniteBtn):not(#launchBtn), a, input, select, textarea, [contenteditable="true"]');

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' && isInteractiveControl(e.target)) return;
      if (e.code === 'KeyH' && !e.repeat) {
        setHudCollapsed((v) => !v);
        return;
      }
      if (e.code === 'Escape') {
        if (chapterDetailsOpenRef.current) {
          setChapterDetailsOpen(false);
          chapterTriggerRef.current?.focus();
        }
        if (document.activeElement === hotspotCloseRef.current && anatomyTriggerRef.current) {
          handleResetView();
        }
        if (anatomyControlsOpenRef.current || document.activeElement === hotspotCloseRef.current) {
          setAnatomyControlsOpen(false);
          anatomyTriggerRef.current?.focus();
        }
        setActiveHotspot(null);
        setDirectorDrawerTab('none');
        setShowAttackVsAbsolut(false);
        return;
      }
      if (e.code === 'Space' && !e.repeat) {
        if (!ignitedRef.current) {
          e.preventDefault();
          startHoldIgnite();
          return;
        }
        const { world } = evaluateJeskoWorldForScroll(scrollCurrentRef.current);
        if (world.id === 'attack' && attackModeRef.current === 'drag') {
          e.preventDefault();
          if (!dragPresentationOpenRef.current) {
            dragPresentationOpenRef.current = true;
            setDragPresentationOpen(true);
          }
          handleLaunchPressDown();
        } else if (world.id === 'heart') {
          e.preventDefault();
          setIsRevvingHeart(true);
          garageAudio.playJeskoRevAsset();
          exhaustFlamePowerRef.current = 1.4;
        } else {
          e.preventDefault();
          garageAudio.playJeskoRevAsset();
          exhaustFlamePowerRef.current = 1.25;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (isInteractiveControl(e.target)) return;
        if (!ignitedRef.current) {
          e.preventDefault();
          stopHoldIgnite();
          return;
        }
        const { world } = evaluateJeskoWorldForScroll(scrollCurrentRef.current);
        if (world.id === 'attack' && attackModeRef.current === 'drag') {
          e.preventDefault();
          handleLaunchRelease();
        } else if (world.id === 'heart') {
          e.preventDefault();
          setIsRevvingHeart(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startHoldIgnite, stopHoldIgnite, handleLaunchPressDown, handleLaunchRelease, handleResetView]);

  // ===========================================================================
  // PERSISTENT 3D SCENE, 7-SOURCE STUDIO LIGHTING RIG & CINEMATOGRAPHY ENGINE
  // ===========================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(NOCTURNAL_BACKGROUND);
    scene.background = bgColor;
    const sceneFog = new THREE.FogExp2(NOCTURNAL_BACKGROUND, NOCTURNAL_FOG_DENSITY);
    scene.fog = sceneFog;

    const camera = new THREE.PerspectiveCamera(AWAKENING_HERO_SHOT.fov, width / height, 0.1, 220);
    camera.position.set(...AWAKENING_HERO_SHOT.position);
    camera.lookAt(...AWAKENING_HERO_SHOT.target);
    const heroFrameShift = new THREE.Vector3();
    const heroFrameAppliedShift = new THREE.Vector3();
    const heroFrameRight = new THREE.Vector3();
    const heroFrameUp = new THREE.Vector3();
    const heroFrameLookTarget = new THREE.Vector3();

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Basic Render/i.test(rendererStr);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = false;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Emissive studio strips are the main post-ignition light source; before ignition the
    // environment is almost black so only the torch reveals the car.
    const studioEnvTexture = createStudioEnvironment(renderer);
    scene.environment = studioEnvTexture;
    scene.environmentIntensity = PRE_IGNITION_ENV_INTENSITY;

    // -------------------------------------------------------------------------
    // 1. Viewer-held torch: a narrow beam from just above the camera that follows the cursor
    // -------------------------------------------------------------------------
    const torchLight = new THREE.SpotLight(0xf4f6ff, TORCH_PRE_IGNITION_INTENSITY, 0, 0.17, 0.75, 2);
    torchLight.position.set(0, 3.8, 3.6);
    torchLight.castShadow = false;
    scene.add(torchLight);
    scene.add(torchLight.target);

    // -------------------------------------------------------------------------
    // 2. PART 05: 7-SOURCE PROFESSIONAL AUTOMOTIVE LIGHTING RIG
    //    Key (1.0) · Side Strip (0.75) · Rear Rim (0.65) · Front Fill (0.25) · Crimson Accent (0.12) · Top Light
    // -------------------------------------------------------------------------
    const hemiFill = new THREE.HemisphereLight(0xdbeafe, 0x080b0f, 0.0);
    scene.add(hemiFill);

    // Source 1: KEY LIGHT (5200K Neutral Front-Side Softbox Directional)
    const keyLight = new THREE.DirectionalLight(0xfff9f2, 0.0);
    keyLight.position.set(4.6, 6.8, 5.4);
    scene.add(keyLight);

    // Source 2: SIDE STRIP (Vertical Strip Highlight beside the vehicle)
    const sideStripLight = new THREE.DirectionalLight(0xe9ecef, 0.0);
    sideStripLight.position.set(-6.5, 2.2, 1.2);
    scene.add(sideStripLight);

    // Source 3: REAR RIM (6500K Cool Rim separating the swan-neck rear wing)
    const rearRimLight = new THREE.SpotLight(0xdbeafe, 0.0, 32, Math.PI * 0.38, 0.65, 1.3);
    rearRimLight.position.set(0.0, 3.8, -6.8);
    scene.add(rearRimLight);

    // Source 4: FRONT FILL (4800K Low-intensity front splitter & optics fill)
    const frontFillLight = new THREE.DirectionalLight(0xfef3c7, 0.0);
    frontFillLight.position.set(0.0, 1.4, 7.5);
    scene.add(frontFillLight);

    // Source 5: RED ACCENT (#B52B30 Controlled Crimson architectural atmosphere)
    const crimsonAccentLight = new THREE.SpotLight(0xb52b30, 0.0, 30, Math.PI * 0.42, 0.75, 1.4);
    crimsonAccentLight.position.set(-4.8, 2.6, -5.2);
    scene.add(crimsonAccentLight);

    // Source 6: TOP LIGHT (Overhead Rectangular Studio Softbox Rig above roofline)
    const overheadStripGroup = new THREE.Group();
    overheadStripGroup.position.set(0, 3.95, 0);
    scene.add(overheadStripGroup);

    const stripFrameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.06, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x10151b, roughness: 0.4, metalness: 0.85 })
    );
    overheadStripGroup.add(stripFrameMesh);

    const stripDiffuserMat = new THREE.MeshBasicMaterial({
      color: 0xe9ecef,
      transparent: true,
      opacity: 0.0,
    });
    const stripDiffuserMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 5.95),
      stripDiffuserMat
    );
    stripDiffuserMesh.rotation.x = Math.PI / 2;
    stripDiffuserMesh.position.y = -0.032;
    overheadStripGroup.add(stripDiffuserMesh);

    // Thin crimson architectural laser line on the studio horizon
    const crimsonHorizonMat = new THREE.MeshBasicMaterial({
      color: 0xb52b30,
      transparent: true,
      opacity: 0.0,
    });
    const crimsonHorizonLine = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 0.018),
      crimsonHorizonMat
    );
    crimsonHorizonLine.position.set(0, 0.02, -6.8);
    scene.add(crimsonHorizonLine);

    overheadStripGroup.visible = false;

    // -------------------------------------------------------------------------
    // 3. Source 7: FLOOR REFLECTION & CONTACT SHADOW GROUNDING
    // -------------------------------------------------------------------------
    const floorGeo = new THREE.PlaneGeometry(160, 160);
    const asphaltTexture = createAsphaltTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x060607,
      roughness: 0.9,
      metalness: 0.1,
      map: asphaltTexture,
      roughnessMap: asphaltTexture,
      envMapIntensity: 0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);

    // Wet-asphalt planar reflection (hardware GPUs only; it re-renders the scene at half resolution).
    const wetFloor = isSoftwareGl ? null : createWetFloorReflector(40, renderer.getPixelRatio());
    if (wetFloor) scene.add(wetFloor);

    const contactShadowDisc = createContactShadowDisc();
    scene.add(contactShadowDisc);

    // Studio fixtures above the car: a halo ring and four strip bars that flicker on at ignition.
    const fixtureGroup = new THREE.Group();
    const fixtureGeometries: THREE.BufferGeometry[] = [];
    const studioFixtures: { material: THREE.MeshBasicMaterial; base: THREE.Color; delay: number }[] = [];
    const addFixture = (geometry: THREE.BufferGeometry, hex: number, strength: number, setup: (mesh: THREE.Mesh) => void) => {
      const material = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
      const mesh = new THREE.Mesh(geometry, material);
      setup(mesh);
      fixtureGeometries.push(geometry);
      studioFixtures.push({ material, base: new THREE.Color(hex).multiplyScalar(strength), delay: 0.3 + studioFixtures.length * 0.12 });
      fixtureGroup.add(mesh);
    };
    addFixture(new THREE.TorusGeometry(4.2, 0.035, 12, 160), 0xf3f5ff, 4, (mesh) => {
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 4.1;
    });
    for (const x of [-2.2, -0.75, 0.75, 2.2]) {
      addFixture(new THREE.BoxGeometry(0.12, 0.03, 11), 0xffffff, 3.2, (mesh) => mesh.position.set(x, 5.6, 0));
    }
    scene.add(fixtureGroup);

    const post = isSoftwareGl ? null : createCinematicComposer(renderer, scene, camera, {
      bloomStrength: 0.85,
      bloomRadius: 0.68,
      bloomThreshold: 0.92,
    });
    const renderFrame = (elapsedSeconds: number) => {
      if (post) post.render(elapsedSeconds);
      else renderer.render(scene, camera);
    };

    // -------------------------------------------------------------------------
    // 4. 3D "JESKO" Monument Wall & Blueprint Orthographic Dimension Rig
    // -------------------------------------------------------------------------
    const jeskoBackdrop = create3DJeskoTypeWall();
    scene.add(jeskoBackdrop.group);

    const blueprintRig = createBlueprintDimensionRig();
    scene.add(blueprintRig);

    // -------------------------------------------------------------------------
    // 5. Twin Exhaust Flame Cones (Ignition & 9-Speed LST Upshifts)
    // -------------------------------------------------------------------------
    const exhaustFlameGroup = new THREE.Group();
    const flameMatOuter = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flameMatCore = new THREE.MeshBasicMaterial({
      color: 0xb52b30,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const leftFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 16), flameMatOuter);
    leftFlame.rotation.x = -Math.PI / 2;
    leftFlame.position.set(-0.14, 0.48, -2.42);
    const rightFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 16), flameMatCore);
    rightFlame.rotation.x = -Math.PI / 2;
    rightFlame.position.set(0.14, 0.48, -2.42);
    const exhaustPointLight = new THREE.PointLight(0xb52b30, 0, 6.5, 1.8);
    exhaustPointLight.position.set(0, 0.52, -2.55);
    exhaustFlameGroup.add(leftFlame, rightFlame, exhaustPointLight);
    scene.add(exhaustFlameGroup);

    // -------------------------------------------------------------------------
    // 6. SPACE D: THE CIRCUIT — Asphalt Lane Markings, Curbs & Velocity Arches
    // -------------------------------------------------------------------------
    const circuitGroup = new THREE.Group();
    const tunnelArchCount = 24;
    const tunnelArches: THREE.Mesh[] = [];
    const archGeo = new THREE.BoxGeometry(10.8, 0.035, 0.16);
    const archMat = new THREE.MeshBasicMaterial({
      color: 0xb52b30,
      transparent: true,
      opacity: 0.55,
    });
    for (let i = 0; i < tunnelArchCount; i++) {
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(0, 2.85, 18 - i * 4.2);
      circuitGroup.add(arch);
      tunnelArches.push(arch);
    }
    circuitGroup.visible = false;
    scene.add(circuitGroup);

    // -------------------------------------------------------------------------
    // 7. SPACE B: THE ENGINEERING VAULT — Illustrative CFD Aerodynamic Streamlines
    // -------------------------------------------------------------------------
    const aeroGroup = new THREE.Group();
    const aeroStreams: THREE.Line[] = [];
    for (let s = 0; s < 14; s++) {
      const pts: THREE.Vector3[] = [];
      const xOff = (s - 6.5) * 0.24;
      for (let p = 0; p <= 40; p++) {
        const z = 3.2 - p * 0.16;
        const hoodArch = Math.exp(-Math.pow((z - 0.15) / 1.45, 2)) * 0.68;
        const wingKick = z < -1.6 ? Math.min(0.45, (-1.6 - z) * 0.36) : 0;
        pts.push(new THREE.Vector3(xOff, 0.42 + hoodArch + wingKick, z));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: s % 3 === 0 ? 0xb52b30 : 0xaeb5bd,
        transparent: true,
        opacity: 0.62,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      aeroGroup.add(line);
      aeroStreams.push(line);
    }
    aeroGroup.visible = false;
    scene.add(aeroGroup);

    // -------------------------------------------------------------------------
    // 8. Load Authentic 2023 Koenigsegg Jesko Attack Model (Untouched Loader)
    // -------------------------------------------------------------------------
    let isDisposed = false;
    createJeskoRiggedInstance((pct) => {
      if (!isDisposed) setLoadPct(Math.max(15, Math.min(99, Math.round(pct))));
    }, isSoftwareGl)
      .then((rig) => {
        if (isDisposed) return;
        jeskoRigRef.current = rig;
        rig.root.position.set(0, 0, 0);
        rig.setLightingState({
          mode: ignitedRef.current ? 'headlights' : 'off',
          headlightIntensity: ignitedRef.current ? 3.0 : 0.0,
          drlIntensity: ignitedRef.current ? 2.4 : 0.0,
          taillightIntensity: ignitedRef.current ? 1.8 : 0.0,
          brakeIntensity: ignitedRef.current ? 1.2 : 0.0,
        });
        scene.add(rig.root);

        const ghost = rig.createGhostClone();
        ghost.root.visible = false;
        scene.add(ghost.root);
        ghostCloneRef.current = ghost;

        setLoadPct(100);
        setModelReady(true);
      })
      .catch((err) => {
        if (isDisposed) return;
        console.error('Unable to load the Jesko model:', err);
        setModelLoadFailed(true);
      });

    // Pre-allocated math objects outside render loop (zero GC)
    const raycaster = new THREE.Raycaster();
    const torchAimTarget = new THREE.Vector3(...AWAKENING_HERO_SHOT.target);
    const desiredCamPos = new THREE.Vector3();
    const smoothedLookTarget = new THREE.Vector3(...AWAKENING_HERO_SHOT.target);
    const targetLookVec = new THREE.Vector3();
    const offsetVec = new THREE.Vector3();
    const spherical = new THREE.Spherical();
    const projVec = new THREE.Vector3();
    const smoothedPointer = new THREE.Vector2();
    const torchViewPlane = new THREE.Plane();
    const cameraForward = new THREE.Vector3();
    const torchOffset = new THREE.Vector3(0, 1.2, 0);
    const heroTargetVec = new THREE.Vector3();
    let shakeClock = 0;

    // The torch rides 1.2 m above the lens and aims where the cursor ray meets the focal plane.
    const aimTorchAtPointer = (focus: THREE.Vector3, damping: number) => {
      camera.getWorldDirection(cameraForward);
      torchViewPlane.setFromNormalAndCoplanarPoint(cameraForward, focus);
      raycaster.setFromCamera(smoothedPointer, camera);
      if (raycaster.ray.intersectPlane(torchViewPlane, projVec)) torchAimTarget.lerp(projVec, damping);
      torchLight.position.copy(camera.position).add(torchOffset);
      torchLight.target.position.copy(torchAimTarget);
      torchLight.target.updateMatrixWorld();
    };

    // Camera-space parallax and ignition shake, applied after lookAt so the aim point stays put.
    const applyLensMotion = (lookAt: THREE.Vector3, shakeAmount: number, parallax: boolean) => {
      camera.updateMatrixWorld(true);
      heroFrameRight.setFromMatrixColumn(camera.matrixWorld, 0);
      heroFrameUp.setFromMatrixColumn(camera.matrixWorld, 1);
      heroFrameShift.set(0, 0, 0);
      if (parallax) {
        heroFrameShift.addScaledVector(heroFrameRight, -smoothedPointer.x * 0.35)
          .addScaledVector(heroFrameUp, smoothedPointer.y * 0.18);
      }
      if (shakeAmount > 0) {
        heroFrameShift.x += Math.sin(shakeClock * 1.3) * Math.cos(shakeClock * 0.7) * shakeAmount;
        heroFrameShift.y += Math.sin(shakeClock * 2.1) * shakeAmount * 0.7;
      }
      camera.position.add(heroFrameShift);
      camera.lookAt(lookAt);
      heroFrameAppliedShift.copy(heroFrameShift);
    };

    // Pointer & Scroll Listeners
    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdcRef.current.set(nx, ny);

      const canOrbit =
        ignitedRef.current &&
        (scrollCurrentRef.current > 0.035 ||
          examinationModeRef.current ||
          cameraOverrideRef.current !== 'AUTO');

      if (isDraggingOrbitRef.current && canOrbit) {
        const dx = e.clientX - lastPointerPosRef.current.x;
        const dy = e.clientY - lastPointerPosRef.current.y;
        lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
        const maxYaw = examinationModeRef.current ? Math.PI : 1.35;
        userOrbitYawRef.current = Math.max(
          -maxYaw,
          Math.min(maxYaw, userOrbitYawRef.current - dx * 0.005)
        );
        userOrbitPitchRef.current = Math.max(
          -0.28,
          Math.min(0.42, userOrbitPitchRef.current + dy * 0.0035)
        );
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdcRef.current.set(nx, ny);

      if (ignitedRef.current) {
        isDraggingOrbitRef.current = true;
        lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handlePointerUp = () => {
      isDraggingOrbitRef.current = false;
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
        const rect = renderer.domElement.getBoundingClientRect();
        const nx = ((e.touches[0].clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.touches[0].clientY - rect.top) / rect.height) * 2 + 1;
        pointerNdcRef.current.set(nx, ny);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const touch = e.touches[0];
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((touch.clientY - rect.top) / rect.height) * 2 + 1;
      pointerNdcRef.current.set(nx, ny);

      if (!ignitedRef.current || examinationModeRef.current) return;
      const dy = touchStartY - touch.clientY;
      touchStartY = touch.clientY;
      scrollTargetRef.current = clamp01(scrollTargetRef.current + dy * 0.00085);
    };

    const handleWheel = (e: WheelEvent) => {
      if (!ignitedRef.current) return;
      e.preventDefault();
      // In Car Examination Mode or World 03 Anatomy with Shift held, wheel zooms camera cleanly
      if (examinationModeRef.current || e.shiftKey) {
        userZoomScaleRef.current = Math.max(
          0.62,
          Math.min(1.55, userZoomScaleRef.current + e.deltaY * 0.0006)
        );
        return;
      }
      scrollTargetRef.current = clamp01(scrollTargetRef.current + e.deltaY * 0.00036);
      userOrbitYawRef.current *= 0.86;
      userOrbitPitchRef.current *= 0.86;
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointermove', handlePointerMove);
    domElem.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    domElem.addEventListener('touchstart', handleTouchStart, { passive: true });
    domElem.addEventListener('touchmove', handleTouchMove, { passive: true });
    domElem.addEventListener('wheel', handleWheel, { passive: false });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      if (camera.aspect < 1.0) {
        camera.fov = 48;
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      post?.setSize(w, h);
      if (wetFloor) resizeWetFloorReflector(wetFloor, w, h, renderer.getPixelRatio());
      renderFrame(performance.now() / 1000);
    };
    window.addEventListener('resize', handleResize);

    // Master Animation Loop (uses WebGL2 fenceSync afterDraw pacing on software WebGL per threejs skill)
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let hotspotFrameCounter = 0;
    let lastReportedScroll = 0;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

    const afterDraw = (cb: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (isDisposed) return;
          const state = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
          if (state === gl2.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl2.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, 80);
      }
    };

    const scheduleNextFrame = () => {
      if (isDisposed) return;
      if (isSoftwareGl) {
        afterDraw(() => animate(performance.now()));
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const animate = (now: number) => {
      if (isDisposed) return;
      const realDt = Math.min(0.5, Math.max(0.001, (now - lastTime) / 1000));
      const dt = Math.min(0.1, realDt);
      lastTime = now;

      const rig = jeskoRigRef.current;
      const reducedMotion = motionPreference.matches;

      // =======================================================================
      // PHASE A: PRE-IGNITION PITCH-BLACK OBSIDIAN CHAMBER + TORCH + HOLD IGNITE
      // =======================================================================
      if (!ignitedRef.current) {
        bgColor.setHex(NOCTURNAL_BACKGROUND);
        sceneFog.color.setHex(NOCTURNAL_BACKGROUND);
        sceneFog.density = NOCTURNAL_FOG_DENSITY;
        overheadStripGroup.visible = false;
        jeskoBackdrop.group.visible = false;
        blueprintRig.visible = false;
        circuitGroup.visible = false;
        aeroGroup.visible = false;
        if (ghostCloneRef.current) ghostCloneRef.current.root.visible = false;
        if (rig) rig.root.position.x = 0;
        // Only the torch lights the chamber before ignition.
        sideStripLight.intensity = 0;
        crimsonHorizonMat.opacity = 0;
        scene.environmentIntensity = PRE_IGNITION_ENV_INTENSITY;
        renderer.toneMappingExposure = 1;
        hemiFill.intensity = 0;
        keyLight.intensity = 0;
        frontFillLight.intensity = 0;
        rearRimLight.intensity = 0;
        crimsonAccentLight.intensity = 0;
        floorMat.envMapIntensity = 0;
        studioFixtures.forEach((fixture) => fixture.material.color.setScalar(0));
        torchLight.decay = 2;
        torchLight.intensity = 9;
        if (isHoldingIgniteRef.current) {
          igniteHoldRef.current = Math.min(1, igniteHoldRef.current + realDt / 1.45);
          setIgniteHoldProgress(igniteHoldRef.current);
          garageAudio.playStarterHold(igniteHoldRef.current);

          if (rig) {
            if (igniteHoldRef.current > 0.68) {
              const flicker = reducedMotion ? 0.55 : 0.35 + igniteHoldRef.current * 0.4;
              rig.setLightingState({
                mode: 'drl',
                drlIntensity: flicker,
                headlightIntensity: flicker * 0.65,
                taillightIntensity: flicker * 0.85,
              });
            } else {
              rig.setLightingState({
                mode: 'off',
                headlightIntensity: 0,
                drlIntensity: 0,
                taillightIntensity: 0,
                brakeIntensity: 0,
              });
            }
          }

          if (igniteHoldRef.current >= 1) {
            triggerCompleteIgnition();
          }
        } else if (igniteHoldRef.current > 0) {
          igniteHoldRef.current = Math.max(0, igniteHoldRef.current - realDt * 1.85);
          setIgniteHoldProgress(igniteHoldRef.current);
          if (rig) {
            rig.setLightingState({
              mode: 'off',
              headlightIntensity: 0,
              drlIntensity: 0,
              taillightIntensity: 0,
              brakeIntensity: 0,
            });
          }
        }

        // Raycast cursor onto floor plane for 60fps torch tracking
        raycaster.setFromCamera(pointerNdcRef.current, camera);
        const hits = raycaster.intersectObject(floorMesh, false);
        if (hits.length > 0) {
          const hitPt = hits[0].point;
          hitPt.y = 0.45;
          torchAimTarget.lerp(hitPt, reducedMotion ? 1 : 1 - Math.exp(-4 * dt));
        } else {
          torchAimTarget.lerp(
            new THREE.Vector3(pointerNdcRef.current.x * 2.6, 0.55, 0.5),
            reducedMotion ? 1 : 1 - Math.exp(-4 * dt)
          );
        }

        torchLight.position.set(
          torchAimTarget.x * 0.35,
          3.65,
          2.95 + torchAimTarget.z * 0.25
        );
        torchLight.target.position.copy(torchAimTarget);
        torchLight.target.updateMatrixWorld();

        const shake = !reducedMotion && isHoldingIgniteRef.current ? igniteHoldRef.current * 0.006 : 0;
        const framing = getAwakeningFraming(camera.aspect, 29);
        camera.fov = framing.fov;
        camera.updateProjectionMatrix();
        camera.position.set(4.65 * framing.distanceScale + (Math.random() - 0.5) * shake,
          0.62 + 0.8 * framing.distanceScale + (Math.random() - 0.5) * shake,
          6.45 * framing.distanceScale);
        camera.lookAt(0, 0.62, 0);

        renderer.render(scene, camera);
        scheduleNextFrame();
        return;
      }

      // =======================================================================
      // PHASE B: POST-IGNITION AWAKENING, 8 WORLDS & 7-SOURCE LIGHTING RIG
      // =======================================================================
      postIgnitionElapsedRef.current += realDt;
      const postT = postIgnitionElapsedRef.current;

      const reveal = reducedMotion ? 1 : THREE.MathUtils.smoothstep(postT, 0, 1.4);
      torchLight.intensity = 9 * (1 - reveal);

      overheadStripGroup.visible = true;
      const studioLightFlicker = reveal;

      // Advance scroll progress smoothly
      const scrollDiff = scrollTargetRef.current - scrollCurrentRef.current;
      if (Math.abs(scrollDiff) < 0.0004) {
        scrollCurrentRef.current = scrollTargetRef.current;
      } else {
        scrollCurrentRef.current += scrollDiff * (reducedMotion ? 1 : 1 - Math.exp(-9.5 * realDt));
      }
      if (Math.abs(scrollCurrentRef.current - lastReportedScroll) > 0.001) {
        lastReportedScroll = scrollCurrentRef.current;
        setScrollProgress(scrollCurrentRef.current);
      }

      const { world, localProgress } = evaluateJeskoWorldForScroll(scrollCurrentRef.current);

      // Drop 3D "JESKO" monument wall in Worlds 01, 02, and 08
      if (world.id === 'awakening' || world.id === 'origin' || world.id === 'legacy') {
        jeskoBackdrop.group.visible = true;
        const dropTargetY = world.id === 'awakening' ? 0.0 : 0.35;
        jeskoBackdrop.group.position.y +=
          (dropTargetY - jeskoBackdrop.group.position.y) * (reducedMotion ? 1 : Math.min(1, dt * 6.5));
      } else {
        jeskoBackdrop.group.visible = false;
      }

      // Blueprint Dimension Overlay visibility (World 03, World 07, or manual Technical Overlay toggle)
      blueprintRig.visible = technicalOverlayRef.current;

      // Select active Studio Lighting Preset (user Light Studio override OR world default)
      const lightPresetKey: JeskoLightPresetId =
        lightStudioOverrideRef.current !== 'AUTO'
          ? lightStudioOverrideRef.current
          : world.index >= 4 ? 'obsidian-chamber' : world.defaultLightPreset;
      const lp =
        JESKO_LIGHT_STUDIO_PRESETS[lightPresetKey] ||
        JESKO_LIGHT_STUDIO_PRESETS['obsidian-chamber'];

      bgColor.setHex(lp.bgColorHex);
      sceneFog.color.setHex(lp.bgColorHex);
      sceneFog.density = lp.fogDensity;

      const isSubtleHeroRig =
        world.id !== 'origin' &&
        lightStudioOverrideRef.current === 'AUTO';
      const baseRigMultiplier = (isSubtleHeroRig ? 1.65 : 4.2) * studioLightFlicker;
      scene.environmentIntensity = THREE.MathUtils.lerp(0.24, lp.envIntensity * (isSubtleHeroRig ? 0.48 : 1), studioLightFlicker);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.65, lp.exposure * (isSubtleHeroRig ? 0.68 : 1), studioLightFlicker);
      hemiFill.intensity = THREE.MathUtils.lerp(0.3, isSubtleHeroRig ? 0.28 : 0.42, studioLightFlicker);

      keyLight.color.setHex(lp.keyColorHex);
      keyLight.intensity = THREE.MathUtils.lerp(0.7, lp.keyRatio * (isSubtleHeroRig ? 1.65 : 4.2), studioLightFlicker);

      sideStripLight.color.setHex(lp.sideStripColorHex);
      sideStripLight.intensity = lp.sideStripRatio * baseRigMultiplier * 0.72;

      rearRimLight.color.setHex(lp.rearRimColorHex);
      rearRimLight.intensity = THREE.MathUtils.lerp(1.6, lp.rearRimRatio * (isSubtleHeroRig ? 2.8 : 5.67), studioLightFlicker);

      frontFillLight.color.setHex(lp.frontFillColorHex);
      frontFillLight.intensity = THREE.MathUtils.lerp(0.45, lp.frontFillRatio * (isSubtleHeroRig ? 1.65 : 4.2), studioLightFlicker);

      crimsonAccentLight.color.setHex(lp.crimsonAccentHex);
      crimsonAccentLight.intensity = THREE.MathUtils.lerp(1.0, lp.crimsonAccentRatio * (isSubtleHeroRig ? 1.65 : 4.2) * 2.2, studioLightFlicker);

      stripDiffuserMat.opacity = lp.topLightRatio * studioLightFlicker;
      crimsonHorizonMat.opacity = lp.crimsonAccentRatio * 1.8 * studioLightFlicker;
      floorMat.roughness = lp.floorRoughness;

      overheadStripGroup.position.y = world.id === 'origin' ? 3.55 : 4.15;

      // Exhaust Flame Decay
      if (exhaustFlamePowerRef.current > 0 && !reducedMotion) {
        exhaustFlamePowerRef.current = Math.max(0, exhaustFlamePowerRef.current - dt * 2.8);
        const f = exhaustFlamePowerRef.current;
        flameMatOuter.opacity = Math.min(0.95, f * 0.85);
        flameMatCore.opacity = Math.min(0.95, f * 0.95);
        const scaleZ = 0.6 + f * 1.2 + Math.sin(now * 0.08) * 0.25;
        leftFlame.scale.set(1, scaleZ, 1);
        rightFlame.scale.set(1, scaleZ * 0.92, 1);
        exhaustPointLight.intensity = f * 8.5;
      } else {
        exhaustFlamePowerRef.current = 0;
        flameMatOuter.opacity = 0;
        flameMatCore.opacity = 0;
        exhaustPointLight.intensity = 0;
      }

      // =======================================================================
      // PHASE C: WORLD-SPECIFIC INTERACTIVE DYNAMICS (HEART DYNO & CIRCUIT/DRAG)
      // =======================================================================
      let activeSpeedKmh = 0;
      let activeRpm = 1350;

      // World 04: The Heart — Interactive Throttle & Dyno RPM
      if (world.id === 'heart') {
        if (isRevvingHeartRef.current) {
          heartDynoRpmRef.current = Math.min(8500, heartDynoRpmRef.current + realDt * 5800);
          if (heartDynoRpmRef.current > 7800 && Math.random() < 0.25) {
            exhaustFlamePowerRef.current = Math.max(exhaustFlamePowerRef.current, 0.95);
          }
        } else {
          heartDynoRpmRef.current = Math.max(1350, heartDynoRpmRef.current - realDt * 3400);
        }
        activeRpm = Math.round(heartDynoRpmRef.current);
        if (Math.abs(activeRpm - heartDynoRpm) > 45) {
          setHeartDynoRpm(activeRpm);
        }
      }

      // World 05: The Attack — Circuit Tracking OR ¼-Mile Drag Strip Duel
      const showAttackAction = world.id === 'attack' &&
        (attackModeRef.current === 'circuit' || dragPresentationOpenRef.current);
      if (showAttackAction) {
        circuitGroup.visible = true;

        if (attackModeRef.current === 'circuit') {
          const shot =
            JESKO_CIRCUIT_SHOTS.find((s) => s.id === activeCircuitShotRef.current) ||
            JESKO_CIRCUIT_SHOTS[0];
          activeSpeedKmh = shot.telemetrySpeedKmh;
          activeRpm = shot.telemetryRpm;
          if (rig) rig.root.position.x = 0;
          if (ghostCloneRef.current) ghostCloneRef.current.root.visible = false;
        } else {
          // Drag Strip Duel Mode
          if (dragStageRef.current === 'green' && !playerDragRef.current.finished) {
            const nextYou = stepDragRunState(playerDragRef.current, dt, {
              autoShift: false,
              throttle: 1.0,
            });
            const nextCpu = stepDragRunState(cpuDragRef.current, dt, {
              autoShift: true,
              throttle: 0.97,
            });
            playerDragRef.current = nextYou;
            cpuDragRef.current = nextCpu;
            setPlayerDragState(nextYou);
            setCpuDistanceM(nextCpu.distanceM);

            activeSpeedKmh = nextYou.speedKmh;
            activeRpm = nextYou.rpm;

            if (rig) {
              rig.root.position.x = 1.45;
              const leadDelta = (nextCpu.distanceM - nextYou.distanceM) * 0.28;
              if (ghostCloneRef.current) {
                ghostCloneRef.current.root.visible = true;
                ghostCloneRef.current.root.position.set(
                  -1.45,
                  0,
                  Math.max(-14, Math.min(14, leadDelta))
                );
                ghostCloneRef.current.spinWheels(nextCpu.speedKmh * 0.28 * dt, 0);
              }
            }

            if (nextYou.finished) {
              setDragStage('finished');
              dragStageRef.current = 'finished';
              const slip = buildTwoLaneTimeslip(nextYou, savedShadowSplits);
              setTimeslip(slip);
              if (slip.winner === 'you') {
                setScoreYou((s) => s + 1);
              } else {
                setScoreOpponent((s) => s + 1);
              }
              saveBestQuarterMileShadow(slip.you);
              setSavedShadowSplits(loadBestQuarterMileShadow());
            }
          } else {
            if (rig) rig.root.position.x = 1.45;
            if (ghostCloneRef.current) {
              ghostCloneRef.current.root.visible = true;
              ghostCloneRef.current.root.position.set(-1.45, 0, 0);
            }
            activeSpeedKmh = isHoldingLaunchRef.current ? 0 : 14;
            activeRpm = isHoldingLaunchRef.current ? 4800 + Math.sin(now * 0.05) * 350 : 1400;
          }
        }

        const archSpeed = Math.max(8, activeSpeedKmh * 0.22);
        tunnelArches.forEach((arch) => {
          arch.position.z -= archSpeed * dt;
          if (arch.position.z < -45) {
            arch.position.z += tunnelArchCount * 4.2;
          }
        });
      } else {
        circuitGroup.visible = false;
        if (rig) rig.root.position.x = 0;
        if (ghostCloneRef.current) ghostCloneRef.current.root.visible = false;
      }

      // Illustrative CFD Aerodynamic Streamlines (World 03 Anatomy or manual toggle)
      aeroGroup.visible = windTunnelRef.current;
      if (aeroGroup.visible) {
        aeroStreams.forEach((line, idx) => {
          line.position.y = Math.sin(now * 0.0045 + idx * 0.6) * 0.032;
        });
      }

      // Continuous V8 Audio Synthesis during active dyno rev or drag launch
      if (
        (world.id === 'attack' &&
          attackModeRef.current === 'drag' &&
          dragStageRef.current !== 'idle' &&
          dragStageRef.current !== 'finished') ||
        (world.id === 'heart' && isRevvingHeartRef.current)
      ) {
        garageAudio.setContinuousV8Rpm(activeRpm, 0.92, true);
      } else {
        garageAudio.setContinuousV8Rpm(0, 0, false);
      }

      // Update Rigged Vehicle Components (Wheels, Active Twin-Profile Wing, X-Ray, Lights)
      if (rig) {
        contactShadowDisc.position.x = rig.root.position.x;
        const deltaWheelRad = activeSpeedKmh * 0.28 * dt;
        const steerAngle =
          world.id === 'attack' &&
          attackModeRef.current === 'circuit' &&
          activeCircuitShotRef.current === 'cornering-apex'
            ? -0.24
            : 0;
        rig.spinWheels(deltaWheelRad, steerAngle, 1.0);

        const defaultWingDeg =
          world.id === 'anatomy'
            ? 12 + Math.sin(localProgress * Math.PI) * 13
            : world.id === 'attack'
              ? 14
              : world.id === 'heart'
                ? 10
                : 4;
        rig.setWingPitchDeg(
          wingAngleOverrideRef.current !== null ? wingAngleOverrideRef.current : defaultWingDeg
        );

        const targetExplode = explodeTargetRef.current;
        currentExplodeRef.current +=
          (targetExplode - currentExplodeRef.current) * Math.min(1, dt * 6);
        rig.setXRayAmount(currentExplodeRef.current);

        if (postT < 1.4 || (postT - realDt < 1.4)) {
          const mode = headlightModeRef.current;
          rig.setLightingState({
            mode: mode === 'high' ? 'headlights' : mode,
            headlightIntensity: (mode === 'high' ? 3.2 : mode === 'drl' ? 1.2 : 0) * reveal,
            drlIntensity: (mode === 'high' ? 2.5 : mode === 'drl' ? 1.9 : 0) * reveal,
            taillightIntensity: (mode === 'high' ? 1.9 : mode === 'drl' ? 1.2 : 0) * reveal,
            brakeIntensity: (mode === 'high' ? 1.4 : mode === 'drl' ? 0.8 : 0) * reveal,
          });
        }
      }

      // =======================================================================
      // PHASE D: PART 04 VIRTUAL CINEMATOGRAPHY SYSTEM (CAM A – CAM H)
      // =======================================================================
      let targetPosTuple: [number, number, number];
      let targetLookTuple: [number, number, number];
      let targetFovDeg: number;

      if (cameraOverrideRef.current !== 'AUTO') {
        const preset =
          JESKO_CAMERA_PRESETS[cameraOverrideRef.current] || JESKO_CAMERA_PRESETS.CAM_A;
        targetPosTuple = preset.position;
        targetLookTuple = preset.target;
        targetFovDeg = preset.verticalFovDeg;
      } else if (showAttackAction && attackModeRef.current === 'circuit') {
        const shot =
          JESKO_CIRCUIT_SHOTS.find((s) => s.id === activeCircuitShotRef.current) ||
          JESKO_CIRCUIT_SHOTS[0];
        targetPosTuple = shot.position;
        targetLookTuple = shot.target;
        targetFovDeg = focalLengthToVerticalFov(shot.lensMm);
      } else if (showAttackAction && attackModeRef.current === 'drag') {
        targetPosTuple = [3.25, 1.35, 6.85];
        targetLookTuple = [0.35, 0.58, 0.25];
        targetFovDeg = 32;
      } else {
        const camPrimary =
          JESKO_CAMERA_PRESETS[world.index >= 4 ? 'CAM_A' : world.defaultCamera] || JESKO_CAMERA_PRESETS.CAM_A;
        const dollyShift = examinationModeRef.current || reducedMotion ? 0 : (localProgress - 0.5) * 0.45;

        targetPosTuple = [
          camPrimary.position[0] + camPrimary.dollyVector[0] * dollyShift,
          camPrimary.position[1] + camPrimary.dollyVector[1] * dollyShift,
          camPrimary.position[2] + camPrimary.dollyVector[2] * dollyShift,
        ];
        targetLookTuple = camPrimary.target;
        targetFovDeg = camPrimary.verticalFovDeg;
      }

      const isPortrait = camera.aspect < 1.0;
      const awakeningFraming = getAwakeningFraming(camera.aspect, targetFovDeg);
      const useAwakeningFraming = world.id === 'awakening' && cameraOverrideRef.current === 'AUTO' && !examinationModeRef.current;
      const useAnatomyFraming = world.id === 'anatomy' && cameraOverrideRef.current === 'AUTO' && !examinationModeRef.current;
      const useFullCarFraming = useAwakeningFraming || useAnatomyFraming ||
        (world.index >= 4 && !showAttackAction && cameraOverrideRef.current === 'AUTO' && !examinationModeRef.current);
      // Approximate framing calibration from a matching-aspect screenshot; reference camera internals are unavailable.
      const aspectScale = (useFullCarFraming
        ? awakeningFraming.distanceScale * (useAnatomyFraming ? 1.25 : useAwakeningFraming ? 1.05 : 1)
        : isPortrait ? 1.08 : Math.sqrt(Math.max(1, Math.min(1.65, 1.55 / camera.aspect)))) * userZoomScaleRef.current;

      targetLookVec.set(
        targetLookTuple[0],
        targetLookTuple[1] + (isPortrait && !useFullCarFraming ? -0.18 : 0),
        targetLookTuple[2]
      );
      offsetVec.set(...targetPosTuple).sub(targetLookVec).multiplyScalar(aspectScale);

      spherical.setFromVector3(offsetVec);
      if (
        scrollCurrentRef.current > 0.035 ||
        examinationModeRef.current ||
        cameraOverrideRef.current !== 'AUTO'
      ) {
        spherical.theta += userOrbitYawRef.current;
        spherical.phi = Math.max(
          0.22,
          Math.min(Math.PI * 0.47, spherical.phi - userOrbitPitchRef.current)
        );
      }
      spherical.radius = Math.max(6.2, spherical.radius);
      offsetVec.setFromSpherical(spherical);

      desiredCamPos.copy(targetLookVec).add(offsetVec);

      const dampFactor = reducedMotion ? 1 : isSoftwareGl ? 0.68 : 1 - Math.exp(-(useFullCarFraming ? 3.8 : 11) * dt);
      smoothedLookTarget.lerp(targetLookVec, dampFactor);

      // Orbit in spherical coordinates around smoothedLookTarget so camera never cuts through the roof
      camera.position.sub(heroFrameAppliedShift);
      heroFrameAppliedShift.set(0, 0, 0);
      const currOffset = camera.position.clone().sub(smoothedLookTarget);
      const currSph = new THREE.Spherical().setFromVector3(currOffset);
      let dTheta = spherical.theta - currSph.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;

      currSph.theta += dTheta * dampFactor;
      currSph.phi = THREE.MathUtils.lerp(currSph.phi, spherical.phi, dampFactor);
      currSph.radius = Math.max(
        6.2,
        THREE.MathUtils.lerp(currSph.radius, spherical.radius, dampFactor)
      );

      camera.position.copy(smoothedLookTarget).add(new THREE.Vector3().setFromSpherical(currSph));

      // Adapt vertical FOV on portrait viewports so horizontal FOV remains wide enough to frame the entire 4.626m hypercar
      const portraitAdaptedFov = useFullCarFraming ? awakeningFraming.fov : isPortrait
        ? THREE.MathUtils.radToDeg(
            2 *
              Math.atan(
                Math.tan(THREE.MathUtils.degToRad(targetFovDeg) * 0.5) /
                  Math.pow(Math.max(0.38, camera.aspect), 0.72)
              )
          )
        : targetFovDeg;

      camera.fov = THREE.MathUtils.lerp(camera.fov, portraitAdaptedFov, dampFactor);
      camera.updateProjectionMatrix();
      camera.lookAt(smoothedLookTarget);
      if (useAwakeningFraming) {
        camera.updateMatrixWorld(true);
        heroFrameRight.setFromMatrixColumn(camera.matrixWorld, 0);
        heroFrameUp.setFromMatrixColumn(camera.matrixWorld, 1);
        heroFrameShift.copy(heroFrameRight).multiplyScalar(-0.84)
          .addScaledVector(heroFrameUp, -0.37);
        camera.position.add(heroFrameShift);
        heroFrameLookTarget.copy(smoothedLookTarget).add(heroFrameShift);
        camera.lookAt(heroFrameLookTarget);
        heroFrameAppliedShift.copy(heroFrameShift);
      }

      // =======================================================================
      // PHASE E: PROJECT 9 ANATOMY HOTSPOTS IN WORLD 03 OR EXAMINATION MODE
      // =======================================================================
      hotspotFrameCounter++;
      const shouldShowHotspots =
        (world.id === 'anatomy' && anatomyControlsOpenRef.current) ||
        examinationModeRef.current || technicalOverlayRef.current;

      if (shouldShowHotspots && hotspotFrameCounter % 3 === 0) {
        const rect = renderer.domElement.getBoundingClientRect();
        const nextProjected: ProjectedHotspot[] = JESKO_ANATOMY_HOTSPOTS.map((h) => {
          projVec.set(...h.worldPosition);
          projVec.project(camera);
          const x = (projVec.x * 0.5 + 0.5) * rect.width;
          const y = (-projVec.y * 0.5 + 0.5) * rect.height;
          const visible =
            projVec.z < 1 && x > 36 && x < rect.width - 36 && y > 64 && y < rect.height - 96;
          return {
            id: h.id,
            code: h.code,
            label: h.label,
            metric: h.metric,
            subsystem: h.subsystem,
            detail: h.detail,
            focusCamera: h.focusCamera,
            x,
            y,
            visible,
          };
        });
        setProjectedHotspots(nextProjected);
      } else if (!shouldShowHotspots && projectedHotspots.length > 0) {
        setProjectedHotspots([]);
      }

      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    scheduleNextFrame();

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      domElem.removeEventListener('pointermove', handlePointerMove);
      domElem.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      domElem.removeEventListener('touchstart', handleTouchStart);
      domElem.removeEventListener('touchmove', handleTouchMove);
      domElem.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [triggerCompleteIgnition]);

  const jumpToWorld = (index: number) => {
    if (!ignited) {
      triggerCompleteIgnition();
    }
    setCameraOverride('AUTO');
    const target = index === 0 ? 0.01 : getWorldScrollTarget(index);
    scrollTargetRef.current = target;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scrollCurrentRef.current = target;
      setScrollProgress(target);
    }
  };

  const toggleAudio = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    garageAudio.unlock(next);
    if (next) {
      garageAudio.playJeskoRevAsset();
      exhaustFlamePowerRef.current = 1.35;
    }
  };

  const triggerManualRev = () => {
    garageAudio.playJeskoRevAsset();
    exhaustFlamePowerRef.current = 1.5;
  };

  const isHeroPostIgnition = ignited && activeWorld.id === 'awakening' && !examinationMode;
  const isAttackWorld = ignited && activeWorld.id === 'attack';
  const isDragIntro = isAttackWorld && attackExperienceMode === 'drag' && !dragPresentationOpen;
  const isCompactChapter = activeWorld.index >= 4 &&
    !(isAttackWorld && attackExperienceMode === 'drag' && dragPresentationOpen);
  const activeCameraPresetObj =
    cameraOverride !== 'AUTO'
      ? JESKO_CAMERA_PRESETS[cameraOverride]
      : JESKO_CAMERA_PRESETS[isCompactChapter && (activeWorld.id !== 'attack' || isDragIntro) ? 'CAM_A' : activeWorld.defaultCamera];
  const activeLightPresetObj =
    lightStudioOverride !== 'AUTO'
      ? JESKO_LIGHT_STUDIO_PRESETS[lightStudioOverride]
      : JESKO_LIGHT_STUDIO_PRESETS[activeWorld.index >= 4 ? 'obsidian-chamber' : activeWorld.defaultLightPreset];

  const rpmRatio = clamp01((playerDragState.rpm - 3200) / (8500 - 3200));
  const litLeds = Math.round(rpmRatio * 10);
  const inOptimalShiftWindow =
    dragStage === 'green' && playerDragState.rpm >= 7750 && playerDragState.rpm <= 8460;

  const activeHotspotObj = useMemo(
    () => JESKO_ANATOMY_HOTSPOTS.find((h) => h.id === activeHotspot) || null,
    [activeHotspot]
  );

  const activeCircuitShot = useMemo(
    () =>
      JESKO_CIRCUIT_SHOTS.find((s) => s.id === activeCircuitShotId) || JESKO_CIRCUIT_SHOTS[0],
    [activeCircuitShotId]
  );

  return (
    <div
      className="jesko-experience relative w-screen h-screen overflow-hidden bg-[#030405] text-[#E9ECEF] select-none"
      data-testid="jesko-experience-root"
    >
      {/* Persistent Full-Viewport 3D WebGL Canvas */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-[1]"
        data-cursor={
          !ignited
            ? ''
            : examinationMode || scrollProgress > 0.035 || cameraOverride !== 'AUTO'
              ? 'DRAG'
              : 'SCROLL'
        }
      />

      {/* High-Velocity Warp Streak Vignette during active Drag Race */}
      <div
        className={`fixed inset-0 z-[2] jesko-warp-streaks transition-opacity duration-300 pointer-events-none ${
          isAttackWorld &&
          attackExperienceMode === 'drag' &&
          dragStage === 'green' &&
          playerDragState.speedKmh > 140
            ? 'opacity-90'
            : 'opacity-0'
        }`}
      />

      {/* =====================================================================
          1. INITIAL 3D ASSET LOADER (Obsidian & Controlled Crimson #B52B30)
         ===================================================================== */}
      {!modelReady && (
        <div
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#030405] transition-opacity duration-700"
          data-testid="jesko-preloader"
          role={modelLoadFailed ? 'alert' : 'status'}
        >
          {modelLoadFailed ? (
            <div className="flex flex-col items-center gap-4 px-6 text-center">
              <p>The car model could not be loaded. Check your connection and try again.</p>
              <div className="flex gap-4">
                <button type="button" className="gold-hairline-btn px-4" onClick={() => window.location.reload()}>Reload</button>
                {onEnterEngineeringGarage && (
                  <button type="button" className="gold-hairline-btn px-4" onClick={onEnterEngineeringGarage}>Return to garage</button>
                )}
              </div>
            </div>
          ) : (
            <>
          <div className="font-mono text-[10px] tracking-[0.42em] uppercase text-[#AEB5BD] mb-3">
            KOENIGSEGG // ÄNGELHOLM · BEYOND THE MACHINE
          </div>
          <div
            className="text-5xl md:text-7xl font-black tracking-[0.18em] uppercase text-[#E9ECEF]"
            style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
          >
            JESKO ATTACK
          </div>
          <div className="mt-6 w-56 h-[2px] bg-[#20262E] overflow-hidden">
            <div
              className="h-full bg-[#B52B30] transition-all duration-200"
              style={{ width: `${loadPct}%` }}
            />
          </div>
          <div className="mt-3 font-mono text-[10px] tracking-[0.3em] text-[#AEB5BD]">
            INITIALIZING VIRTUAL STUDIO · {loadPct}%
          </div>
            </>
          )}
        </div>
      )}

      {/* =====================================================================
          2. WORLD 01 PRE-IGNITION: PITCH-BLACK OBSIDIAN CHAMBER
             Hold-to-Ignite Hexagonal Trigger + Discreet Skip Intro Option
         ===================================================================== */}
      {modelReady && !ignited && (
        <div
          className="fixed inset-x-0 bottom-[3vh] z-[30] flex flex-col items-center gap-2 px-4 text-center"
          data-testid="jesko-pre-ignition-layer"
        >
          <div className="hidden sm:block font-mono text-[9px] tracking-[0.25em] uppercase text-[#AEB5BD]/70">
            WORLD 01 // THE OBSIDIAN CHAMBER · NOT BUILT TO FOLLOW
          </div>

          <button
            id="igniteBtn"
            type="button"
            data-testid="jesko-ignite-btn"
            data-cursor="HOLD"
            onPointerDown={startHoldIgnite}
            onPointerUp={stopHoldIgnite}
            onPointerLeave={stopHoldIgnite}
            onPointerCancel={stopHoldIgnite}
            onBlur={stopHoldIgnite}
            aria-label="Hold to ignite Jesko V8"
            className="relative w-[56px] h-[56px] grid place-items-center bg-transparent border-0 text-[#E9ECEF] cursor-pointer transition-transform duration-200 active:scale-95"
          >
            <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
              <polygon
                className="fill-[#080B0F]/85 stroke-[#20262E] transition-colors duration-300"
                strokeWidth="1.4"
                points="50,4 93,27 93,73 50,96 7,73 7,27"
              />
              <polygon
                className="fill-none stroke-[#B52B30] transition-[stroke-dashoffset] duration-75"
                strokeWidth="2.6"
                strokeLinecap="round"
                points="50,4 93,27 93,73 50,96 7,73 7,27"
                style={{
                  strokeDasharray: 280,
                  strokeDashoffset: 280 * (1 - igniteHoldProgress),
                  filter: 'drop-shadow(0 0 12px rgba(181, 43, 48, 0.85))',
                }}
              />
            </svg>
            <span
              className={`absolute jesko-ignite-core transition-transform duration-150 ${
                isHoldingIgnite ? 'scale-150' : ''
              }`}
            />
          </button>

          <p className="font-mono text-[10px] tracking-[0.34em] uppercase text-[#E9ECEF] text-center">
            {isHoldingIgnite
              ? `CRANKING 5.0L FLAT-PLANE V8 · ${Math.round(igniteHoldProgress * 100)}%`
              : 'HOLD TO IGNITE · SPACE'}
          </p>

          <div className="flex items-center gap-5 font-mono text-[9px] tracking-[0.26em] uppercase text-[#AEB5BD]/65">
            <span>
              <span className="hidden md:inline">Move cursor to light the dark</span>
              <span className="md:hidden">Drag to light the dark</span>
            </span>
            <span>·</span>
            <button
              type="button"
              data-testid="jesko-skip-intro-btn"
              data-cursor="SKIP"
              onClick={triggerCompleteIgnition}
              className="bg-transparent border-0 text-[#AEB5BD] hover:text-[#E9ECEF] underline underline-offset-4 cursor-pointer font-mono text-[9px] tracking-[0.26em] uppercase"
            >
              Skip Intro →
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          3. POST-IGNITION MINIMAL ARCHITECTURAL TOP BAR
         ===================================================================== */}
      <header
        hidden={!ignited}
        className={`fixed top-0 left-0 right-0 z-[25] flex items-center justify-between gap-2 px-4 py-3 md:px-7 md:py-4 pointer-events-none transition-opacity duration-500 ${
          ignited ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            jumpToWorld(0);
          }}
          data-cursor="HOME"
          className="pointer-events-auto inline-flex items-center gap-2 text-[#E9ECEF] no-underline font-mono text-[10px] tracking-[0.22em] uppercase whitespace-nowrap shrink-0"
        >
          <span className="inline-block w-2 h-2 bg-[#B52B30]" />
          <span className="font-bold">JESKO ATTACK</span>
          <span className="hidden 2xl:inline text-[#AEB5BD]/60">BEYOND THE MACHINE</span>
        </a>

        {/* Zone 2: Eight-World Navigator */}
        <nav
          className="hidden xl:flex items-center gap-2.5 2xl:gap-4 pointer-events-auto"
          aria-label="Eight Cinematic Worlds"
        >
          {JESKO_EIGHT_WORLDS.map((w, idx) => {
            const isActive = idx === activeWorldIndex;
            return (
              <button
                key={w.id}
                type="button"
                data-testid={`jesko-world-nav-${w.index}`}
                data-cursor={w.shortNavLabel}
                onClick={() => jumpToWorld(idx)}
                className={`bg-transparent border-0 pb-1 font-mono text-[9px] tracking-[0.16em] uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#E9ECEF] border-b-2 border-[#B52B30]'
                    : 'text-[#AEB5BD]/60 hover:text-[#E9ECEF]'
                }`}
              >
                <span className="text-[#B52B30] mr-1">{w.number}</span>
                {w.shortNavLabel}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Rev V8, Sound, Fullscreen, Replay & Garage Portfolio */}
        <div className="flex items-center gap-2 md:gap-2.5 pointer-events-auto shrink-0">
          <button
            type="button"
            data-testid="jesko-header-rev-btn"
            data-cursor="REV V8"
            onClick={triggerManualRev}
            title="Rev 5.0L Flat-Plane V8 (Spacebar)"
            className="px-2 py-0.5 bg-[#B52B30]/20 border border-[#B52B30] hover:bg-[#B52B30] text-[#E9ECEF] font-mono text-[9px] tracking-[0.16em] uppercase transition-colors cursor-pointer whitespace-nowrap"
          >
            Rev V8
          </button>

          <button
            type="button"
            data-testid="jesko-sound-toggle"
            data-cursor="SOUND"
            onClick={toggleAudio}
            aria-label="Toggle engine sound"
            className="inline-flex items-center gap-1.5 bg-transparent border-0 text-[#E9ECEF] font-mono text-[9px] tracking-[0.16em] uppercase cursor-pointer whitespace-nowrap"
          >
            <span className="inline-flex items-end gap-[2px] h-3">
              <i
                className={`w-[2px] bg-[#B52B30] transition-all ${
                  soundEnabled ? 'h-3' : 'h-1 opacity-40'
                }`}
              />
              <i
                className={`w-[2px] bg-[#E9ECEF] transition-all ${
                  soundEnabled ? 'h-2' : 'h-1 opacity-40'
                }`}
              />
              <i
                className={`w-[2px] bg-[#B52B30] transition-all ${
                  soundEnabled ? 'h-3.5' : 'h-1 opacity-40'
                }`}
              />
            </span>
            <span className="hidden sm:inline">{soundEnabled ? 'Audio On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            data-testid="jesko-replay-btn"
            data-cursor="REPLAY"
            onClick={handleReplayExperience}
            title="Replay Awakening Sequence"
            className="hidden sm:inline-block bg-transparent border-0 font-mono text-[9px] tracking-[0.16em] uppercase text-[#AEB5BD] hover:text-[#E9ECEF] cursor-pointer whitespace-nowrap"
          >
            Replay
          </button>

          <button
            type="button"
            data-testid="jesko-fullscreen-btn"
            data-cursor="FULLSCREEN"
            onClick={handleToggleFullscreen}
            className="hidden md:inline-block bg-transparent border-0 font-mono text-[9px] tracking-[0.16em] uppercase text-[#AEB5BD] hover:text-[#E9ECEF] cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? 'Exit Full' : 'Fullscreen'}
          </button>

          <button
            type="button"
            data-testid="enter-portfolio-garage-btn"
            data-cursor="GARAGE"
            onClick={onEnterEngineeringGarage}
            className="px-2.5 py-1 bg-[#10151B] border border-[#20262E] hover:border-[#B52B30] font-mono text-[9px] tracking-[0.16em] uppercase text-[#E9ECEF] transition-colors cursor-pointer whitespace-nowrap"
          >
            The Garage ↗
          </button>
        </div>
      </header>

      {/* =====================================================================
          4. WORLD 01 POST-IGNITION HERO REVEAL ("NOT BUILT TO FOLLOW. ENGINEERED TO DEFY.")
         ===================================================================== */}
      {isHeroPostIgnition && !hudCollapsed && (
        <div
          className="fixed left-0 bottom-24 md:bottom-20 z-[15] flex flex-col items-start pointer-events-none px-5 md:px-10 text-left max-w-[50vw] sm:max-w-sm"
          data-testid="jesko-hero-resurrected"
        >
          <div className="font-mono text-[9px] tracking-[0.22em] uppercase text-[#B52B30] mb-2 jesko-text-shadow">
            01 / AWAKENING
          </div>
          <h1
            className="text-xl sm:text-3xl md:text-4xl font-black uppercase tracking-[0.03em] text-[#E9ECEF] leading-[0.98] jesko-text-shadow"
            style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
          >
            NOT BUILT TO FOLLOW.{' '}
            <span className="text-[#AEB5BD]">ENGINEERED TO DEFY.</span>
          </h1>
          <button
            type="button"
            data-testid="jesko-begin-journey-btn"
            data-cursor="EXPLORE"
            onClick={() => jumpToWorld(1)}
            className="mt-3 pointer-events-auto flex items-center gap-3 bg-transparent border-0 text-[#AEB5BD] hover:text-[#E9ECEF] cursor-pointer"
          >
            <span className="font-mono text-[9px] tracking-[0.16em] uppercase">
              Explore the story →
            </span>
          </button>
        </div>
      )}

      {ignited && !hudCollapsed && activeWorld.id === 'anatomy' && (
        <>
          <section className="jesko-anatomy-intro" aria-label="Anatomy">
            <p className="jesko-anatomy-eyebrow">03 / ANATOMY</p>
            <h1>EVERY CURVE<br />IS A DECISION.</h1>
            <button
              type="button"
              className="jesko-anatomy-action"
              ref={anatomyTriggerRef}
              aria-expanded={anatomyControlsOpen}
              aria-controls="jesko-anatomy-controls"
              onClick={() => setAnatomyControlsOpen((open) => !open)}
            >
              {anatomyControlsOpen ? 'Close details' : 'Explore details'} →
            </button>
          </section>

          {anatomyControlsOpen && (
            <section
              id="jesko-anatomy-controls"
              className="jesko-anatomy-panel"
              aria-label="Anatomy controls"
              data-testid="jesko-anatomy-controls"
            >
              <div className="jesko-anatomy-panel-header">
                <span>Explore the anatomy</span>
                <button type="button" onClick={() => {
                  setAnatomyControlsOpen(false);
                  anatomyTriggerRef.current?.focus();
                }} aria-label="Close anatomy controls">×</button>
              </div>
              <p>{activeWorld.editorialParagraph}</p>
              <p>{activeWorld.metrics.map((metric) => `${metric.value} · ${metric.label}`).join(' / ')}</p>
              <p>Choose a component or select a marker on the car.</p>
              <div className="jesko-anatomy-components">
                {JESKO_ANATOMY_HOTSPOTS.map((hotspot) => (
                  <button
                    type="button"
                    key={hotspot.id}
                    onClick={() => {
                      handleSelectHotspot(hotspot.id);
                      setAnatomyControlsOpen(false);
                    }}
                  >
                    {hotspot.code}
                  </button>
                ))}
              </div>
              <p>Camera</p>
              <div className="jesko-anatomy-options">
                {([
                  ['Front View', 'CAM_B'],
                  ['Side Profile', 'CAM_C'],
                  ['Rear Wing', 'CAM_E'],
                  ['Aerial View', 'CAM_G'],
                ] as const).map(([label, camera]) => (
                  <button type="button" key={camera} aria-pressed={cameraOverride === camera} onClick={() => setCameraOverride(camera)}>{label}</button>
                ))}
                <button type="button" onClick={handleResetView}>Reset</button>
              </div>
              <p>Engineering</p>
              <div className="jesko-anatomy-options">
                <button type="button" aria-pressed={windTunnelEnabled} onClick={() => setWindTunnelEnabled((enabled) => !enabled)}>CFD Streamlines</button>
                {[
                  { label: 'Wing 0° Cruise', deg: 0 },
                  { label: 'Wing +12° Track', deg: 12 },
                  { label: 'Wing +25° Brake', deg: 25 },
                ].map((option) => (
                  <button type="button" key={option.deg} aria-pressed={wingAngleOverride === option.deg} onClick={() => setWingAngleOverride(option.deg)}>{option.label}</button>
                ))}
                <button
                  type="button"
                  aria-pressed={explodeFactor > 0.1}
                  onClick={() => {
                    const next = explodeFactor > 0.1 ? 0 : 0.85;
                    setExplodeFactor(next);
                    explodeTargetRef.current = next;
                  }}
                >
                  X-Ray Cutaway
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {ignited && !hudCollapsed && isCompactChapter && (
        <section className="jesko-anatomy-intro" aria-label={`${activeWorld.shortNavLabel} introduction`}>
          <p className="jesko-anatomy-eyebrow">{activeWorld.number} / {activeWorld.shortNavLabel}</p>
          <h1>{activeWorld.headlineCopy}</h1>
          <button
            type="button"
            className="jesko-anatomy-action"
            ref={chapterTriggerRef}
            aria-expanded={isDragIntro ? dragPresentationOpen : chapterDetailsOpen}
            aria-controls={isDragIntro ? 'jesko-drag-hud' : 'jesko-chapter-details'}
            onClick={() => {
              if (isDragIntro) setDragPresentationOpen(true);
              else setChapterDetailsOpen((open) => !open);
            }}
          >
            {isDragIntro ? 'Enter drag race' : chapterDetailsOpen ? 'Close details' : 'Explore details'} →
          </button>
        </section>
      )}

      {/* =====================================================================
          5. FLOATING ARCHITECTURAL WORLD OVERLAY (Worlds 01..08 except Drag HUD)
             Leaves central 3D viewport unobstructed on both Desktop & Mobile
         ===================================================================== */}
      {ignited &&
        !hudCollapsed &&
        !isHeroPostIgnition &&
        activeWorld.id !== 'anatomy' &&
        (!isCompactChapter || (chapterDetailsOpen && !isDragIntro)) &&
        !(isAttackWorld && attackExperienceMode === 'drag') && (
          <section
            id={isCompactChapter ? 'jesko-chapter-details' : undefined}
            aria-label={isCompactChapter ? `${activeWorld.shortNavLabel} details` : undefined}
            className={isCompactChapter
              ? 'jesko-anatomy-panel jesko-chapter-panel'
              : 'fixed inset-0 z-[14] pointer-events-none flex flex-col justify-between px-5 pt-16 pb-24 md:px-12 md:pt-20 md:pb-24'}
            data-testid="jesko-editorial-overlay"
          >
            {isCompactChapter ? (
              <>
                <div className="jesko-anatomy-panel-header">
                  <span>{activeWorld.shortNavLabel}</span>
                  <button type="button" aria-label="Close chapter details" onClick={() => {
                    setChapterDetailsOpen(false);
                    chapterTriggerRef.current?.focus();
                  }}>×</button>
                </div>
                <p>{activeWorld.secondaryCopy}</p>
                <p>{activeWorld.editorialParagraph}</p>
              </>
            ) : (
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="max-w-lg">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="jesko-eyebrow-tag">
                    WORLD {activeWorld.number} // {activeWorld.narrativeStage}
                  </span>
                  <span className="font-mono text-[9px] tracking-[0.24em] uppercase text-[#AEB5BD] jesko-text-shadow">
                    {activeWorld.virtualSpaceLabel}
                  </span>
                </div>

                <h1
                  className="text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-[0.04em] leading-[0.92] text-[#E9ECEF] jesko-text-shadow"
                  style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
                >
                  {activeWorld.headlineCopy}
                </h1>
                <p className="mt-1.5 font-mono text-[10px] md:text-xs tracking-[0.22em] uppercase text-[#B52B30] font-semibold jesko-text-shadow">
                  {activeWorld.secondaryCopy}
                </p>
                <p className="mt-2 text-xs md:text-sm text-[#AEB5BD] leading-relaxed max-w-md jesko-text-shadow hidden sm:block">
                  {activeWorld.editorialParagraph}
                </p>
              </div>

              {/* Top-Right Compact Cinematography & Light Readout */}
              <div className="hidden lg:flex flex-col items-end font-mono text-[9px] tracking-[0.24em] uppercase text-[#AEB5BD] jesko-text-shadow">
                <div>
                  LENS: <strong className="text-[#E9ECEF]">{activeCameraPresetObj.code}</strong> ·{' '}
                  {activeCameraPresetObj.name}
                </div>
                <div className="mt-1">
                  LIGHT RIG: <strong className="text-[#E9ECEF]">{activeLightPresetObj.name}</strong>{' '}
                  ({activeLightPresetObj.kelvinLabel})
                </div>
                <div className="mt-1 text-[#B52B30]">
                  DISCOVERED COMPONENTS: {discoveredHotspots.length} / {JESKO_ANATOMY_HOTSPOTS.length}
                </div>
              </div>
            </div>
            )}

            {/* Bottom Contextual World Interactive Strip */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              {/* Unboxed Tabular Metrics */}
              <div className="flex items-center gap-6 md:gap-10">
                {activeWorld.metrics.map((m) => (
                  <div key={m.label} className="jesko-text-shadow">
                    <div
                      className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-[#E9ECEF] tabular-nums"
                      style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
                    >
                      {m.value}
                    </div>
                    <div className="font-mono text-[9px] tracking-[0.24em] uppercase text-[#AEB5BD]">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* WORLD 02: THE ORIGIN — Editorial Heritage Timeline & Attack vs Absolut */}
              {activeWorld.id === 'origin' && (
                <div
                  className="pointer-events-auto max-w-xl w-full jesko-vault-panel p-3.5"
                  data-testid="jesko-origin-timeline"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-[#20262E]">
                    <div className="flex items-center gap-1.5">
                      {JESKO_ORIGIN_MILESTONES.map((ms, idx) => (
                        <button
                          key={ms.year}
                          type="button"
                          onClick={() => setActiveOriginIdx(idx)}
                          className={`px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border transition-colors cursor-pointer ${
                            activeOriginIdx === idx
                              ? 'bg-[#B52B30] border-[#B52B30] text-[#E9ECEF]'
                              : 'bg-[#10151B] border-[#20262E] text-[#AEB5BD] hover:text-[#E9ECEF]'
                          }`}
                        >
                          {ms.year}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      data-testid="jesko-attack-vs-absolut-btn"
                      onClick={() => setShowAttackVsAbsolut((v) => !v)}
                      className="px-2.5 py-1 bg-[#10151B] border border-[#B52B30] font-mono text-[9px] tracking-[0.2em] uppercase text-[#E9ECEF] cursor-pointer"
                    >
                      {showAttackVsAbsolut ? 'Hide Comparison' : 'Attack vs. Absolut'}
                    </button>
                  </div>

                  {!showAttackVsAbsolut ? (
                    <div>
                      <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#B52B30]">
                        {JESKO_ORIGIN_MILESTONES[activeOriginIdx].code} ·{' '}
                        {JESKO_ORIGIN_MILESTONES[activeOriginIdx].title}
                      </div>
                      <p className="mt-1 text-xs text-[#E9ECEF]/90 leading-relaxed">
                        {JESKO_ORIGIN_MILESTONES[activeOriginIdx].summary}
                      </p>
                      <div className="mt-1.5 font-mono text-[9px] tracking-[0.18em] uppercase text-[#AEB5BD]">
                        {JESKO_ORIGIN_MILESTONES[activeOriginIdx].technicalNote}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto font-mono text-[9px]">
                      <div className="grid grid-cols-3 text-[#AEB5BD] border-b border-[#20262E] pb-1">
                        <span>DIMENSION</span>
                        <span className="text-[#B52B30] font-bold">JESKO ATTACK</span>
                        <span>JESKO ABSOLUT</span>
                      </div>
                      {ATTACK_VS_ABSOLUT_COMPARISON.map((row) => (
                        <div
                          key={row.dimension}
                          className="grid grid-cols-3 gap-2 py-0.5 border-b border-[#20262E]/50"
                        >
                          <span className="text-[#AEB5BD]">{row.dimension}</span>
                          <span className="text-[#E9ECEF]">{row.attack}</span>
                          <span className="text-[#AEB5BD]/80">{row.absolut}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* WORLD 04: THE HEART — E85 vs 98 RON Fuel Selector & Live Throttle Dyno */}
              {activeWorld.id === 'heart' && (
                <div
                  className="pointer-events-auto jesko-vault-panel p-4 max-w-md w-full"
                  data-testid="jesko-heart-power-chamber"
                >
                  <div className="flex items-center justify-between border-b border-[#20262E] pb-2 mb-3">
                    <span className="font-mono text-[9px] tracking-[0.22em] uppercase text-[#AEB5BD]">
                      ILLUSTRATIVE POWERTRAIN TELEMETRY VISUALIZATION
                    </span>
                    <span className="font-mono text-[9px] tracking-[0.22em] uppercase text-[#B52B30]">
                      9-SPEED LST · UPOD
                    </span>
                  </div>

                  {/* Fuel Calibration Toggle */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                      type="button"
                      data-testid="jesko-fuel-98-btn"
                      onClick={() => setFuelMode('98_RON')}
                      className={`p-2 text-left border font-mono cursor-pointer ${
                        fuelMode === '98_RON'
                          ? 'border-[#B52B30] bg-[#10151B] text-[#E9ECEF]'
                          : 'border-[#20262E] bg-[#080B0F] text-[#AEB5BD]'
                      }`}
                    >
                      <div className="text-[9px] tracking-[0.2em]">STANDARD 98 RON</div>
                      <div className="text-lg font-bold tabular-nums">1,280 HP · 1.7 BAR</div>
                    </button>
                    <button
                      type="button"
                      data-testid="jesko-fuel-e85-btn"
                      onClick={() => setFuelMode('E85')}
                      className={`p-2 text-left border font-mono cursor-pointer ${
                        fuelMode === 'E85'
                          ? 'border-[#B52B30] bg-[#10151B] text-[#E9ECEF]'
                          : 'border-[#20262E] bg-[#080B0F] text-[#AEB5BD]'
                      }`}
                    >
                      <div className="text-[9px] tracking-[0.2em] text-[#B52B30]">E85 BIOFUEL</div>
                      <div className="text-lg font-bold tabular-nums">1,600 HP · 2.2 BAR</div>
                    </button>
                  </div>

                  {/* Live RPM Bar & Throttle Trigger */}
                  <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                    <span className="text-[#AEB5BD]">FLAT-PLANE CRANKSHAFT SPEED</span>
                    <span className="text-[#E9ECEF] font-bold tabular-nums">
                      {heartDynoRpm.toLocaleString()} / 8,500 RPM
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#10151B] border border-[#20262E] mb-3 overflow-hidden">
                    <div
                      className="h-full bg-[#B52B30] transition-all duration-75"
                      style={{ width: `${Math.min(100, (heartDynoRpm / 8500) * 100)}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    data-testid="jesko-heart-rev-btn"
                    onPointerDown={() => {
                      setIsRevvingHeart(true);
                      garageAudio.playJeskoRevAsset();
                      exhaustFlamePowerRef.current = 1.45;
                    }}
                    onPointerUp={() => setIsRevvingHeart(false)}
                    onPointerLeave={() => setIsRevvingHeart(false)}
                    onPointerCancel={() => setIsRevvingHeart(false)}
                    onKeyDown={(event) => {
                      if (event.code !== 'Space' || event.repeat) return;
                      event.preventDefault();
                      setIsRevvingHeart(true);
                      garageAudio.playJeskoRevAsset();
                      exhaustFlamePowerRef.current = 1.45;
                    }}
                    onKeyUp={(event) => {
                      if (event.code === 'Space') setIsRevvingHeart(false);
                    }}
                    onBlur={() => setIsRevvingHeart(false)}
                    className={`w-full py-2.5 font-mono text-[10px] tracking-[0.28em] uppercase border transition-colors cursor-pointer ${
                      isRevvingHeart
                        ? 'bg-[#B52B30] border-[#B52B30] text-[#E9ECEF]'
                        : 'bg-[#10151B] border-[#20262E] text-[#E9ECEF] hover:border-[#B52B30]'
                    }`}
                  >
                    {isRevvingHeart
                      ? 'REVVING 5.0L TWIN-TURBO V8 (8,500 RPM)...'
                      : 'HOLD THROTTLE TO REV V8 · SPACE'}
                  </button>
                  <button
                    type="button"
                    className="jesko-chapter-xray"
                    aria-pressed={explodeFactor > 0.1}
                    onClick={() => {
                      const next = explodeFactor > 0.1 ? 0 : 0.55;
                      setExplodeFactor(next);
                      explodeTargetRef.current = next;
                    }}
                  >
                    {explodeFactor > 0.1 ? 'Close X-ray' : 'Explore X-ray'}
                  </button>
                </div>
              )}

              {/* WORLD 05: THE ATTACK (Guided Circuit Camera Mode) */}
              {activeWorld.id === 'attack' && attackExperienceMode === 'circuit' && (
                <div
                  className="pointer-events-auto jesko-vault-panel p-4 max-w-xl w-full"
                  data-testid="jesko-circuit-director"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-[#20262E]">
                    <span className="font-mono text-[9px] tracking-[0.22em] uppercase text-[#AEB5BD]">
                      ILLUSTRATIVE CIRCUIT TELEMETRY · {activeCircuitShot.phaseNote}
                    </span>
                    <button
                      type="button"
                      data-testid="switch-to-drag-strip-btn"
                      onClick={() => setAttackExperienceMode('drag')}
                      className="px-2.5 py-1 bg-[#B52B30] border-0 font-mono text-[9px] tracking-[0.2em] uppercase text-[#E9ECEF] cursor-pointer"
                    >
                      Launch ¼-Mile Drag Strip →
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mb-3 font-mono text-[10px] tabular-nums">
                    <div className="p-2 bg-[#10151B] border border-[#20262E]">
                      <div className="text-[8px] text-[#AEB5BD]">VELOCITY</div>
                      <div className="text-base font-bold text-[#E9ECEF]">
                        {activeCircuitShot.telemetrySpeedKmh} KM/H
                      </div>
                    </div>
                    <div className="p-2 bg-[#10151B] border border-[#20262E]">
                      <div className="text-[8px] text-[#AEB5BD]">DOWNFORCE</div>
                      <div className="text-base font-bold text-[#B52B30]">
                        {activeCircuitShot.telemetryDownforceKg} KG
                      </div>
                    </div>
                    <div className="p-2 bg-[#10151B] border border-[#20262E]">
                      <div className="text-[8px] text-[#AEB5BD]">LATERAL / LONG G</div>
                      <div className="text-base font-bold text-[#E9ECEF]">
                        {activeCircuitShot.telemetryLatG}G / {activeCircuitShot.telemetryLongG}G
                      </div>
                    </div>
                    <div className="p-2 bg-[#10151B] border border-[#20262E]">
                      <div className="text-[8px] text-[#AEB5BD]">GEAR / WING</div>
                      <div className="text-base font-bold text-[#E9ECEF]">
                        G{activeCircuitShot.telemetryGear} · +{activeCircuitShot.wingAngleDeg}°
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {JESKO_CIRCUIT_SHOTS.map((shot) => (
                      <button
                        key={shot.id}
                        type="button"
                        onClick={() => setActiveCircuitShotId(shot.id)}
                        className={`px-2.5 py-1.5 font-mono text-[9px] tracking-[0.18em] uppercase border cursor-pointer ${
                          activeCircuitShotId === shot.id
                            ? 'bg-[#B52B30] border-[#B52B30] text-[#E9ECEF]'
                            : 'bg-[#10151B] border-[#20262E] text-[#AEB5BD] hover:text-[#E9ECEF]'
                        }`}
                      >
                        {shot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* WORLD 06: THE ART OF PERSONALIZATION — Paint, Finish, Wheels, Calipers & Light Studio */}
              {activeWorld.id === 'personalization' && (
                <div
                  className="pointer-events-auto jesko-vault-panel p-4 max-w-xl w-full"
                  data-testid="jesko-spec-bar"
                >
                  <div className="flex items-center justify-between border-b border-[#20262E] pb-2 mb-3 font-mono text-[9px] tracking-[0.22em] uppercase">
                    <span className="text-[#E9ECEF]">
                      SPEC:{' '}
                      <strong className="text-[#B52B30]">
                        {JESKO_PAINT_PRESETS[selectedPaintIndex]?.name}
                      </strong>{' '}
                      · {selectedFinish.toUpperCase()} ·{' '}
                      {JESKO_CALIPER_FINISHES[selectedCaliperIdx]?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPaintIndex(0);
                        setSelectedFinish('gloss');
                        setSelectedWheel('aircore-carbon');
                        setSelectedCaliperIdx(0);
                        setLightStudioOverride('AUTO');
                        handleResetView();
                      }}
                      className="bg-transparent border-0 text-[#AEB5BD] hover:text-[#E9ECEF] cursor-pointer font-mono text-[9px] uppercase"
                    >
                      Reset Spec
                    </button>
                  </div>

                  {/* Row 1: 8 Body Paint Specifications */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] tracking-[0.2em] uppercase text-[#AEB5BD] mr-1">
                        PAINT
                      </span>
                      {JESKO_PAINT_PRESETS.map((swatch, idx) => (
                        <button
                          key={swatch.id}
                          type="button"
                          data-cursor={swatch.name}
                          onClick={() => setSelectedPaintIndex(idx)}
                          title={swatch.name}
                          className={`w-6 h-6 border transition-transform cursor-pointer ${
                            selectedPaintIndex === idx
                              ? 'scale-125 border-[#B52B30]'
                              : 'border-[#20262E] opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: swatch.bodyHex }}
                        />
                      ))}
                    </div>

                    {/* Caliper Finishes */}
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[9px] tracking-[0.2em] uppercase text-[#AEB5BD] mr-1">
                        CALIPER
                      </span>
                      {JESKO_CALIPER_FINISHES.map((cal, idx) => (
                        <button
                          key={cal.id}
                          type="button"
                          onClick={() => setSelectedCaliperIdx(idx)}
                          title={cal.name}
                          className={`w-5 h-5 border transition-transform cursor-pointer ${
                            selectedCaliperIdx === idx
                              ? 'scale-125 border-[#E9ECEF]'
                              : 'border-[#20262E] opacity-75'
                          }`}
                          style={{ backgroundColor: cal.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Row 2: Surface Finish, Wheel Option & 5 Light Studio Presets */}
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] tracking-[0.2em] uppercase">
                    <div className="flex items-center gap-1.5">
                      {(['gloss', 'matte', 'carbon'] as JeskoFinishType[]).map((fin) => (
                        <button
                          key={fin}
                          type="button"
                          onClick={() => setSelectedFinish(fin)}
                          className={`px-2 py-1 border cursor-pointer ${
                            selectedFinish === fin
                              ? 'border-[#B52B30] text-[#E9ECEF] bg-[#10151B]'
                              : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F]'
                          }`}
                        >
                          {fin}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'aircore-carbon', label: 'Aircore Carbon' },
                          { id: 'forged-alloy', label: 'Forged Alloy' },
                        ] as { id: JeskoWheelOption; label: string }[]
                      ).map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setSelectedWheel(w.id)}
                          className={`px-2 py-1 border cursor-pointer ${
                            selectedWheel === w.id
                              ? 'border-[#B52B30] text-[#E9ECEF] bg-[#10151B]'
                              : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F]'
                          }`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      {JESKO_LIGHT_PRESET_LIST.map((lp) => (
                        <button
                          key={lp.id}
                          type="button"
                          onClick={() => setLightStudioOverride(lp.id)}
                          title={lp.description}
                          className={`px-2 py-1 border cursor-pointer ${
                            activeLightPresetObj.id === lp.id
                              ? 'border-[#B52B30] text-[#E9ECEF] bg-[#10151B]'
                              : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F]'
                          }`}
                        >
                          {lp.name.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* WORLD 07: THE SCIENCE OF PERFORMANCE — Verified Engineering Data Matrix */}
              {activeWorld.id === 'science' && (
                <div
                  className="pointer-events-auto jesko-vault-panel p-4 max-w-xl w-full"
                  data-testid="jesko-science-matrix"
                >
                  <div className="flex flex-wrap items-center gap-1.5 pb-2.5 mb-2.5 border-b border-[#20262E]">
                    {JESKO_SCIENCE_SPEC_GROUPS.map((grp, idx) => (
                      <button
                        key={grp.code}
                        type="button"
                        onClick={() => setActiveScienceTab(idx)}
                        className={`px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border cursor-pointer ${
                          activeScienceTab === idx
                            ? 'bg-[#B52B30] border-[#B52B30] text-[#E9ECEF]'
                            : 'bg-[#10151B] border-[#20262E] text-[#AEB5BD]'
                        }`}
                      >
                        {grp.code}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-baseline justify-between mb-2">
                    <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#B52B30]">
                      {JESKO_SCIENCE_SPEC_GROUPS[activeScienceTab].category}
                    </span>
                    <span className="font-mono text-sm font-bold text-[#E9ECEF] tabular-nums">
                      {JESKO_SCIENCE_SPEC_GROUPS[activeScienceTab].headlineMetric}{' '}
                      <small className="text-[9px] text-[#AEB5BD]">
                        {JESKO_SCIENCE_SPEC_GROUPS[activeScienceTab].headlineUnit}
                      </small>
                    </span>
                  </div>

                  <div className="space-y-1 font-mono text-[10px]">
                    {JESKO_SCIENCE_SPEC_GROUPS[activeScienceTab].rows.map((r) => (
                      <div
                        key={r.label}
                        className="flex items-center justify-between gap-4 py-1 border-b border-[#20262E]/60"
                      >
                        <span className="text-[#AEB5BD]">{r.label}</span>
                        <span className="text-[#E9ECEF] text-right tabular-nums">{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* WORLD 08: THE LEGACY — Cinematic Replay & Enter The Garage Portfolio */}
              {activeWorld.id === 'legacy' && (
                <div
                  className="pointer-events-auto flex flex-wrap items-center gap-3"
                  data-testid="jesko-legacy-actions"
                >
                  <button
                    type="button"
                    onClick={handleReplayExperience}
                    className="px-5 py-3 bg-[#10151B] border border-[#20262E] hover:border-[#B52B30] font-mono text-[10px] tracking-[0.26em] uppercase text-[#E9ECEF] cursor-pointer"
                  >
                    Replay Awakening
                  </button>
                  <button
                    type="button"
                    onClick={onEnterEngineeringGarage}
                    className="px-5 py-3 bg-[#B52B30] border border-[#B52B30] font-mono text-[10px] tracking-[0.26em] uppercase text-[#E9ECEF] font-bold cursor-pointer"
                  >
                    Enter The Garage // Vignesh K N ↗
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

      {/* =====================================================================
          6. PROJECTED 3D ANATOMY PINS & CONTEXTUAL EXPLANATION DRAWER
         ===================================================================== */}
      {ignited &&
        !hudCollapsed &&
        ((activeWorld.id === 'anatomy' && anatomyControlsOpen) || examinationMode || technicalOverlay) &&
        projectedHotspots.map((pin) =>
          pin.visible ? (
            <div
              key={pin.id}
              style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              className="fixed z-[16] -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            >
              <button
                type="button"
                data-testid={`jesko-hotspot-${pin.id}`}
                data-cursor={pin.code}
                aria-label={`Inspect ${pin.label}`}
                title={pin.label}
                onClick={() => {
                  handleSelectHotspot(pin.id);
                  if (activeWorld.id === 'anatomy') setAnatomyControlsOpen(false);
                }}
                className="jesko-anatomy-pin"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    discoveredHotspots.includes(pin.id) ? 'bg-[#E9ECEF]' : 'bg-[#B52B30]'
                  }`}
                />
              </button>
            </div>
          ) : null
        )}

      {/* Active Anatomy Hotspot Explanation Panel */}
      {ignited && activeHotspotObj && (
        <div
          className="fixed top-20 right-5 md:top-24 md:right-12 z-[22] w-80 jesko-vault-panel p-4 pointer-events-auto"
          data-testid="jesko-hotspot-detail-panel"
        >
          <div className="flex items-center justify-between border-b border-[#20262E] pb-2 mb-2">
            <span className="font-mono text-[9px] tracking-[0.24em] uppercase text-[#B52B30]">
              {activeHotspotObj.code} · {activeHotspotObj.subsystem}
            </span>
            <button
              type="button"
              ref={hotspotCloseRef}
              onClick={() => {
                if (activeWorld.id === 'anatomy') {
                  handleResetView();
                  anatomyTriggerRef.current?.focus();
                } else {
                  setActiveHotspot(null);
                }
              }}
              aria-label="Close component details"
              className="bg-transparent border-0 font-mono text-[10px] text-[#AEB5BD] hover:text-[#E9ECEF] cursor-pointer"
            >
              [ESC]
            </button>
          </div>
          <div className="font-mono text-xs font-bold tracking-[0.12em] uppercase text-[#E9ECEF]">
            {activeHotspotObj.label}
          </div>
          <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#AEB5BD] mt-0.5">
            {activeHotspotObj.metric}
          </div>
          <p className="mt-2 text-xs text-[#E9ECEF]/85 leading-relaxed">
            {activeHotspotObj.detail}
          </p>
        </div>
      )}

      {/* =====================================================================
          7. WORLD 05: THE ATTACK — REAL-TIME ¼-MILE DRAG STRIP DUEL HUD
         ===================================================================== */}
      {isAttackWorld && attackExperienceMode === 'drag' && dragPresentationOpen && !hudCollapsed && (
        <div
          id="jesko-drag-hud"
          className="fixed inset-0 z-[18] pointer-events-none"
          data-testid="jesko-velocity-drag-hud"
        >
          {/* Top-Left Minimal Chapter Tag + Mode Switch to Guided Circuit Cameras */}
          <div className="fixed top-16 left-5 md:top-20 md:left-12 pointer-events-auto">
            <div className="jesko-eyebrow-tag mb-1.5">WORLD 05 // THE CIRCUIT · ¼ MILE DUEL</div>
            <div
              className="text-3xl md:text-5xl font-black uppercase tracking-[0.04em] text-[#E9ECEF] jesko-text-shadow"
              style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
            >
              THE ATTACK
            </div>
            <button
              type="button"
              data-testid="switch-to-circuit-cams-btn"
              onClick={() => setAttackExperienceMode('circuit')}
              className="mt-2 px-3 py-1 bg-[#10151B] border border-[#20262E] hover:border-[#B52B30] font-mono text-[9px] tracking-[0.22em] uppercase text-[#E9ECEF] cursor-pointer"
            >
              Switch to 5 Circuit Tracking Cameras →
            </button>
            {(dragStage === 'idle' || dragStage === 'finished' || dragStage === 'foul') && (
              <button
                type="button"
                onClick={() => {
                  resetDragRace();
                  setDragPresentationOpen(false);
                }}
                className="ml-3 text-[#AEB5BD] hover:text-[#E9ECEF] font-mono text-[9px] uppercase cursor-pointer"
              >
                Close race view
              </button>
            )}
          </div>

          {/* Top-Center Duel Scoreboard & Two-Lane Drag Strip Progress Bar */}
          <div className="fixed top-16 md:top-20 left-1/2 -translate-x-1/2 w-[92vw] max-w-xl flex flex-col items-center gap-2">
            <div className="flex items-center gap-5 font-mono text-[10px] tracking-[0.26em] uppercase jesko-text-shadow">
              <span className="text-[#AEB5BD]">
                {savedShadowSplits ? 'YOUR SHADOW' : 'CPU'} ·{' '}
                <strong className="text-[#E9ECEF]">{scoreOpponent}</strong>
              </span>
              <span className="text-[#B52B30] font-bold">VS</span>
              <span className="text-[#AEB5BD]">
                YOU · <strong className="text-[#E9ECEF]">{scoreYou}</strong>
              </span>
            </div>

            <div className="w-full flex flex-col gap-1.5 bg-[#080B0F]/90 px-3 py-2 border border-[#20262E]">
              <div className="relative h-1.5 bg-[#10151B]">
                <div
                  className="absolute top-0 left-0 h-full bg-[#AEB5BD] transition-all duration-75"
                  style={{
                    width: `${Math.min(100, (cpuDistanceM / QUARTER_MILE_METERS) * 100)}%`,
                  }}
                />
              </div>
              <div className="relative h-1.5 bg-[#10151B]">
                <div
                  className="absolute top-0 left-0 h-full bg-[#B52B30] transition-all duration-75"
                  style={{
                    width: `${Math.min(
                      100,
                      (playerDragState.distanceM / QUARTER_MILE_METERS) * 100
                    )}%`,
                  }}
                />
              </div>
              <div className="flex justify-between font-mono text-[8px] tracking-[0.2em] uppercase text-[#AEB5BD]">
                <span>STAGE</span>
                <span>60&apos;</span>
                <span>330&apos;</span>
                <span>⅛ MI</span>
                <span>1000&apos;</span>
                <span>¼ MI</span>
              </div>
            </div>
          </div>

          {/* Bottom-Center Christmas Tree + Hold to Stage / Release on Green / Shift Button */}
          <div className="fixed bottom-20 md:bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 pointer-events-auto">
            <div
              className="flex items-center gap-3 px-4 py-2 bg-[#080B0F]/95 border border-[#20262E]"
              data-testid="jesko-christmas-tree"
            >
              <div className="flex gap-1.5 pr-2 border-r border-[#20262E]">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    dragStage !== 'idle' ? 'bg-[#E9ECEF]' : 'bg-[#20262E]'
                  }`}
                />
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    dragStage !== 'idle' && dragStage !== 'prestage'
                      ? 'bg-[#E9ECEF]'
                      : 'bg-[#20262E]'
                  }`}
                />
              </div>
              <span
                className={`w-3 h-3 rounded-full ${
                  dragStage === 'amber1' || dragStage === 'amber2' || dragStage === 'amber3'
                    ? 'bg-amber-400'
                    : 'bg-[#20262E]'
                }`}
              />
              <span
                className={`w-3 h-3 rounded-full ${
                  dragStage === 'amber2' || dragStage === 'amber3'
                    ? 'bg-amber-400'
                    : 'bg-[#20262E]'
                }`}
              />
              <span
                className={`w-3 h-3 rounded-full ${
                  dragStage === 'amber3' ? 'bg-amber-400' : 'bg-[#20262E]'
                }`}
              />
              <span
                className={`w-3.5 h-3.5 rounded-full ${
                  dragStage === 'green' || dragStage === 'finished'
                    ? 'bg-emerald-400'
                    : 'bg-[#20262E]'
                }`}
              />
              <span
                className={`w-3.5 h-3.5 rounded-full ${
                  dragStage === 'foul' ? 'bg-[#B52B30]' : 'bg-[#20262E]'
                }`}
              />
            </div>

            <button
              id="launchBtn"
              type="button"
              data-testid="jesko-launch-btn"
              data-cursor={dragStage === 'green' ? 'SHIFT' : 'LAUNCH'}
              onPointerDown={handleLaunchPressDown}
              onPointerUp={handleLaunchRelease}
              onPointerCancel={handleLaunchRelease}
              onBlur={handleLaunchRelease}
              className={`px-7 py-3.5 font-mono text-[10px] tracking-[0.3em] uppercase border transition-all cursor-pointer ${
                dragStage === 'foul'
                  ? 'border-[#B52B30] text-[#E9ECEF] bg-[#B52B30]/30'
                  : dragStage === 'green' && isHoldingLaunch
                    ? 'border-[#E9ECEF] text-[#030405] bg-[#E9ECEF] font-bold'
                    : inOptimalShiftWindow
                      ? 'border-[#B52B30] text-[#E9ECEF] bg-[#B52B30]'
                      : 'border-[#20262E] text-[#E9ECEF] bg-[#080B0F] hover:border-[#B52B30]'
              }`}
            >
              {dragStage === 'idle' && 'Hold to Stage · Space'}
              {(dragStage === 'prestage' ||
                dragStage === 'staged' ||
                dragStage === 'amber1' ||
                dragStage === 'amber2' ||
                dragStage === 'amber3') &&
                'Hold Revs... Release on Green!'}
              {dragStage === 'green' && isHoldingLaunch && 'GREEN! RELEASE TO LAUNCH!'}
              {dragStage === 'green' &&
                !isHoldingLaunch &&
                (inOptimalShiftWindow
                  ? 'UPOD SHIFT NOW! (SPACE / TAP)'
                  : `Gear ${playerDragState.gear} · Tap or Space to Upshift`)}
              {dragStage === 'foul' && 'JUMP START FOUL · Tap to Re-Stage'}
              {dragStage === 'finished' && 'Run Complete · Tap to Race Again'}
            </button>
          </div>

          {/* Bottom-Right Giant Borderless Speedometer + 10-LED Shift Bar */}
          <div className="fixed bottom-20 right-5 md:bottom-24 md:right-12 flex flex-col items-end jesko-text-shadow">
            <div className="flex items-center gap-1 mb-2" aria-hidden="true">
              {Array.from({ length: 10 }).map((_, i) => {
                const isLit = i < litLeds;
                const colorClass = inOptimalShiftWindow
                  ? 'bg-[#E9ECEF]'
                  : i < 6
                    ? 'bg-[#AEB5BD]'
                    : 'bg-[#B52B30]';
                return (
                  <span
                    key={i}
                    className={`w-2.5 h-1.5 transition-colors ${
                      isLit ? colorClass : 'bg-[#20262E]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-baseline gap-3">
              <span
                className="text-5xl sm:text-6xl md:text-8xl font-black tracking-tight text-[#E9ECEF] leading-none tabular-nums"
                style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
                data-testid="jesko-velocity-speed"
              >
                {Math.round(playerDragState.speedKmh).toString().padStart(3, '0')}
              </span>
              <div className="flex flex-col items-start font-mono text-[10px] tracking-[0.22em] uppercase text-[#AEB5BD]">
                <span>KM/H</span>
                <span className="text-[#B52B30] font-bold">
                  GEAR {dragStage === 'idle' ? 'N' : playerDragState.gear}
                </span>
              </div>
            </div>
            <div className="font-mono text-[9px] tracking-[0.24em] uppercase text-[#AEB5BD] tabular-nums">
              {playerDragState.rpm.toLocaleString()} RPM · {playerDragState.longitudinalG.toFixed(2)} G
            </div>
          </div>

          {/* Perforated Quarter-Mile Timeslip Modal */}
          {timeslip && dragStage === 'finished' && (
            <div
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[40] w-[90vw] max-w-sm p-6 jesko-timeslip pointer-events-auto"
              data-testid="jesko-timeslip-modal"
            >
              <div className="flex items-center justify-between border-b border-[#20262E] pb-3">
                <div>
                  <div className="font-mono text-[9px] tracking-[0.28em] uppercase text-[#B52B30]">
                    ÄNGELHOLM TEST STRIP // ¼ MILE
                  </div>
                  <div
                    className="text-2xl font-black tracking-wider uppercase text-[#E9ECEF]"
                    style={{ fontFamily: "'Bebas Neue', 'Anton', sans-serif" }}
                  >
                    {timeslip.winner === 'you' ? 'WINNER: YOU' : 'WINNER: OPPONENT'}
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] text-[#AEB5BD] tabular-nums">
                  <div>MARGIN</div>
                  <div className="text-[#E9ECEF] font-bold">
                    +{timeslip.marginSeconds.toFixed(3)}s
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2 font-mono text-[11px] tabular-nums">
                <div className="grid grid-cols-3 text-[#AEB5BD] text-[9px] tracking-[0.2em] uppercase pb-1 border-b border-[#20262E]">
                  <span>SPLIT</span>
                  <span className="text-right">YOU</span>
                  <span className="text-right">{timeslip.isShadowReplay ? 'SHADOW' : 'CPU'}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-[#AEB5BD]">R/T</span>
                  <span className="text-right text-[#E9ECEF]">{timeslip.you.rtMs} ms</span>
                  <span className="text-right text-[#AEB5BD]">{timeslip.opponent.rtMs} ms</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-[#AEB5BD]">60 FT</span>
                  <span className="text-right text-[#E9ECEF]">{timeslip.you.ft60.toFixed(3)}s</span>
                  <span className="text-right text-[#AEB5BD]">
                    {timeslip.opponent.ft60.toFixed(3)}s
                  </span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-[#AEB5BD]">330 FT</span>
                  <span className="text-right text-[#E9ECEF]">{timeslip.you.ft330.toFixed(3)}s</span>
                  <span className="text-right text-[#AEB5BD]">
                    {timeslip.opponent.ft330.toFixed(3)}s
                  </span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-[#AEB5BD]">⅛ MILE</span>
                  <span className="text-right text-[#E9ECEF]">{timeslip.you.eighth.toFixed(3)}s</span>
                  <span className="text-right text-[#AEB5BD]">
                    {timeslip.opponent.eighth.toFixed(3)}s
                  </span>
                </div>
                <div className="grid grid-cols-3 pt-2 border-t border-[#20262E] font-bold text-xs">
                  <span className="text-[#B52B30]">¼ MILE ET</span>
                  <span className="text-right text-[#E9ECEF]">
                    {timeslip.you.quarterEt.toFixed(3)}s
                  </span>
                  <span className="text-right text-[#AEB5BD]">
                    {timeslip.opponent.quarterEt.toFixed(3)}s
                  </span>
                </div>
                <div className="grid grid-cols-3 text-[10px]">
                  <span className="text-[#AEB5BD]">TRAP SPEED</span>
                  <span className="text-right text-[#E9ECEF]">
                    {timeslip.you.trapKmh.toFixed(1)} km/h
                  </span>
                  <span className="text-right text-[#AEB5BD]">
                    {timeslip.opponent.trapKmh.toFixed(1)} km/h
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={resetDragRace}
                  className="w-full py-2.5 bg-[#B52B30] text-[#E9ECEF] font-mono text-[10px] font-bold tracking-[0.28em] uppercase border-0 cursor-pointer"
                >
                  Stage Next Run · Space
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          8. PART 08 BEYOND THE EIGHT CHAPTERS: COLLAPSIBLE BOTTOM DIRECTOR DOCK
             Camera Director (CAM A–H) · Light Studio (5 Presets) · Examine 360° · Blueprint Overlay
         ===================================================================== */}
      {ignited && (
        <footer
          className="fixed bottom-0 left-0 right-0 z-[24] flex flex-col items-center pointer-events-none"
          data-testid="jesko-bottom-director-dock"
        >
          {/* Expandable Camera Director / Light Studio Sub-Drawer */}
          {!hudCollapsed && directorDrawerTab !== 'none' && (
            <div
              className="pointer-events-auto mb-2 w-[94vw] max-w-4xl jesko-vault-panel p-3"
              data-testid={`jesko-drawer-${directorDrawerTab}`}
            >
              {directorDrawerTab === 'cameras' && (
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#20262E] font-mono text-[9px] tracking-[0.24em] uppercase">
                    <span className="text-[#B52B30]">
                      PART 04 // VIRTUAL CINEMATOGRAPHY DIRECTOR (FULL-FRAME EQUIVALENT LENSES)
                    </span>
                    <button
                      type="button"
                      onClick={() => setCameraOverride('AUTO')}
                      className={`px-2 py-0.5 border cursor-pointer ${
                        cameraOverride === 'AUTO'
                          ? 'border-[#B52B30] text-[#E9ECEF]'
                          : 'border-[#20262E] text-[#AEB5BD]'
                      }`}
                    >
                      AUTO WORLD CINEMA
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {JESKO_CAMERA_PRESET_LIST.map((cam) => {
                      const active = cameraOverride === cam.id;
                      return (
                        <button
                          key={cam.id}
                          type="button"
                          data-testid={`camera-preset-btn-${cam.id}`}
                          onClick={() => setCameraOverride(cam.id)}
                          className={`p-2 text-left border font-mono transition-colors cursor-pointer ${
                            active
                              ? 'border-[#B52B30] bg-[#10151B] text-[#E9ECEF]'
                              : 'border-[#20262E] bg-[#080B0F] text-[#AEB5BD] hover:text-[#E9ECEF]'
                          }`}
                        >
                          <div className="text-[8px] text-[#B52B30]">{cam.code}</div>
                          <div className="text-[10px] font-bold truncate">{cam.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {directorDrawerTab === 'lights' && (
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#20262E] font-mono text-[9px] tracking-[0.24em] uppercase">
                    <span className="text-[#B52B30]">
                      PART 05 // 7-SOURCE AUTOMOTIVE STUDIO LIGHTING ARCHITECTURE
                    </span>
                    <button
                      type="button"
                      onClick={() => setLightStudioOverride('AUTO')}
                      className={`px-2 py-0.5 border cursor-pointer ${
                        lightStudioOverride === 'AUTO'
                          ? 'border-[#B52B30] text-[#E9ECEF]'
                          : 'border-[#20262E] text-[#AEB5BD]'
                      }`}
                    >
                      AUTO WORLD LIGHTING
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                    {JESKO_LIGHT_PRESET_LIST.map((lp) => {
                      const active = activeLightPresetObj.id === lp.id;
                      return (
                        <button
                          key={lp.id}
                          type="button"
                          data-testid={`light-preset-btn-${lp.id}`}
                          onClick={() => setLightStudioOverride(lp.id)}
                          className={`p-2 text-left border font-mono transition-colors cursor-pointer ${
                            active
                              ? 'border-[#B52B30] bg-[#10151B] text-[#E9ECEF]'
                              : 'border-[#20262E] bg-[#080B0F] text-[#AEB5BD] hover:text-[#E9ECEF]'
                          }`}
                        >
                          <div className="text-[8px] text-[#B52B30] truncate">{lp.kelvinLabel}</div>
                          <div className="text-[10px] font-bold truncate">{lp.name}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Main Bottom Bar: World Progress Bars + Beyond-8-Chapters Tools + Zen Mode Toggle */}
          <div className="w-full bg-[#030405]/92 border-t border-[#20262E] px-4 py-2 md:px-10 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
            {/* Left: Active World Indicator & 8-World Progress Strip */}
            <div className="flex items-center gap-3">
              <span className="font-mono text-[9px] tracking-[0.24em] uppercase text-[#AEB5BD] whitespace-nowrap">
                <strong className="text-[#B52B30]">{activeWorld.number}</strong> / 08 ·{' '}
                {activeWorld.shortNavLabel}
              </span>
              <div className="flex items-center gap-1.5">
                {JESKO_EIGHT_WORLDS.map((w, idx) => {
                  const active = idx === activeWorldIndex;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      aria-label={`Jump to World ${w.number} ${w.title}`}
                      onClick={() => jumpToWorld(idx)}
                      className={`h-1.5 transition-all border-0 cursor-pointer ${
                        active ? 'w-7 bg-[#B52B30]' : 'w-2.5 bg-[#20262E] hover:bg-[#AEB5BD]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Center/Right: Beyond The Eight Chapters Interactive Tools */}
            <div className="flex items-center gap-2 overflow-x-auto max-w-full">
              {!hudCollapsed && (
                <>
                  <button
                    type="button"
                    data-testid="toggle-camera-director-btn"
                    onClick={() =>
                      setDirectorDrawerTab((t) => (t === 'cameras' ? 'none' : 'cameras'))
                    }
                    className={`px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                      directorDrawerTab === 'cameras' || cameraOverride !== 'AUTO'
                        ? 'border-[#B52B30] text-[#E9ECEF] bg-[#10151B]'
                        : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F] hover:text-[#E9ECEF]'
                    }`}
                  >
                    Camera Director ({activeCameraPresetObj.id.replace('_', ' ')})
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-light-studio-btn"
                    onClick={() =>
                      setDirectorDrawerTab((t) => (t === 'lights' ? 'none' : 'lights'))
                    }
                    className={`px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                      directorDrawerTab === 'lights' || lightStudioOverride !== 'AUTO'
                        ? 'border-[#B52B30] text-[#E9ECEF] bg-[#10151B]'
                        : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F] hover:text-[#E9ECEF]'
                    }`}
                  >
                    Light Studio
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-examination-mode-btn"
                    onClick={() => setExaminationMode((v) => !v)}
                    className={`px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                      examinationMode
                        ? 'border-[#B52B30] text-[#E9ECEF] bg-[#B52B30]'
                        : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F] hover:text-[#E9ECEF]'
                    }`}
                  >
                    Examine 360°
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-blueprint-overlay-btn"
                    onClick={() => setTechnicalOverlay((v) => !v)}
                    className={`px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                      technicalOverlay
                        ? 'border-[#B52B30] text-[#E9ECEF] bg-[#B52B30]'
                        : 'border-[#20262E] text-[#AEB5BD] bg-[#080B0F] hover:text-[#E9ECEF]'
                    }`}
                  >
                    Blueprint MM
                  </button>
                </>
              )}

              <button
                type="button"
                data-testid="toggle-zen-hud-btn"
                onClick={() => setHudCollapsed((v) => !v)}
                className="px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase border border-[#20262E] text-[#AEB5BD] hover:text-[#E9ECEF] bg-[#080B0F] cursor-pointer whitespace-nowrap shrink-0"
              >
                {hudCollapsed ? '▴ Show HUD (H)' : '▾ Zen View (H)'}
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default JeskoExperience;
