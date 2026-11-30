import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SITE_CONTENT } from '../content/content';
import {
  useGarageStore,
  getCameraPoseForState,
  GarageSceneState,
} from '../store/useGarageStore';
import { garageAudio } from '../utils/audio';
import { createJeskoRiggedInstance } from '../utils/jeskoModelLoader';

interface HotspotAnchor {
  id: 'workstation' | 'notebook' | 'lights' | 'key-transition' | 'b-roll';
  code: string;
  label: string;
  sublabel: string;
  position: [number, number, number];
}

const HOTSPOT_ANCHORS: HotspotAnchor[] = [
  {
    id: 'workstation',
    code: SITE_CONTENT.ui.hotspots.work.code,
    label: SITE_CONTENT.ui.hotspots.work.label,
    sublabel: SITE_CONTENT.ui.hotspots.work.sublabel,
    position: [-1.92, 1.44, -2.45],
  },
  {
    id: 'notebook',
    code: SITE_CONTENT.ui.hotspots.notebook.code,
    label: SITE_CONTENT.ui.hotspots.notebook.label,
    sublabel: SITE_CONTENT.ui.hotspots.notebook.sublabel,
    position: [-1.32, 0.92, -2.15],
  },
  {
    id: 'lights',
    code: SITE_CONTENT.ui.hotspots.lights.code,
    label: SITE_CONTENT.ui.hotspots.lights.label,
    sublabel: SITE_CONTENT.ui.hotspots.lights.sublabel,
    position: [-0.82, 1.38, -3.48],
  },
  {
    id: 'key-transition',
    code: SITE_CONTENT.ui.hotspots.key.code,
    label: SITE_CONTENT.ui.hotspots.key.label,
    sublabel: SITE_CONTENT.ui.hotspots.key.sublabel,
    position: [0.82, 1.38, -3.48],
  },
  {
    id: 'b-roll',
    code: SITE_CONTENT.ui.hotspots.broll.code,
    label: SITE_CONTENT.ui.hotspots.broll.label,
    sublabel: SITE_CONTENT.ui.hotspots.broll.sublabel,
    position: [1.92, 1.44, -2.45],
  },
];

function createMonitorCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070605';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#B8962E';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = '#B8962E';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('VKN WORKSTATION // 9 PRODUCTION CASE STUDIES', 22, 34);

    ctx.fillStyle = '#EDE6D8';
    ctx.font = '12px monospace';
    ctx.fillText('01 QLORA 4-BIT NF4      [-73% VRAM / 3.8GB]', 22, 66);
    ctx.fillText('02 SHAP CHURN XAI       [0.884 AUC / 12MS]', 22, 90);
    ctx.fillText('03 VERO AST PR GATE     [<35MS / 0% HALLUC.]', 22, 114);
    ctx.fillText('04 HYBRID COSMOS RAG    [SUB-80MS RETRIEVAL]', 22, 138);
    ctx.fillText('05 .NET 8 PAM BACKEND   [6,000+ CORP USERS]', 22, 162);

    ctx.strokeStyle = '#B79CFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 215);
    for (let x = 22; x < 480; x += 18) {
      const y = 205 + Math.sin(x * 0.06) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPolaroidTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#121014';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#B8962E';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, 108, 108);
    ctx.beginPath();
    ctx.arc(64, 64, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, 92);
    ctx.lineTo(54, 48);
    ctx.lineTo(82, 74);
    ctx.lineTo(106, 38);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMirrorReflectionTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 1024);
    grad.addColorStop(0, '#1A161D');
    grad.addColorStop(0.35, '#26212B');
    grad.addColorStop(0.55, '#121014');
    grad.addColorStop(1, '#070605');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle diagonal bevel reflection streaks
    ctx.strokeStyle = 'rgba(237, 230, 216, 0.08)';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(60, 180);
    ctx.lineTo(440, 520);
    ctx.stroke();

    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(90, 140);
    ctx.lineTo(460, 470);
    ctx.stroke();

    // Subtle reflected silhouette of the Jesko waiting behind the viewer in the garage
    ctx.strokeStyle = 'rgba(184, 150, 46, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(110, 760);
    ctx.quadraticCurveTo(256, 685, 402, 760);
    ctx.stroke();

    ctx.fillStyle = 'rgba(154, 147, 132, 0.45)';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('6 FT BEVELLED FLOOR MIRROR // REFLECTION', 256, 975);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createUvMirrorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 1024);
    ctx.strokeStyle = '#7B2FFF';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 464, 976);

    ctx.fillStyle = '#B79CFF';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('UV 365NM // MIRROR INSCRIPTION', 256, 110);

    ctx.fillStyle = '#EDE6D8';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('Deterministic systems', 256, 220);
    ctx.fillText('buy mechanical art.', 256, 262);

    ctx.fillStyle = '#7B2FFF';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('5.0L TWIN-TURBO V8 // 1,600 HP', 256, 390);
    ctx.fillText('9-SPEED LIGHT SPEED TRANSMISSION', 256, 430);
    ctx.fillText('QLORA NF4 + AST GATES = 0% DRIFT', 256, 470);

    ctx.strokeStyle = '#B79CFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(256, 560);
    ctx.lineTo(320, 595);
    ctx.lineTo(304, 690);
    ctx.lineTo(256, 745);
    ctx.lineTo(208, 690);
    ctx.lineTo(192, 595);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#B79CFF';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('THE GHOST SLEEPS BEHIND YOU', 256, 830);
    ctx.fillText('TAP THE KEY FOB TO TURN 180°', 256, 865);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#969696';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export const GarageScene: React.FC = () => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const hotspotDomRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const requestRenderRef = useRef<(() => void) | null>(null);

  const sceneState = useGarageStore((s) => s.sceneState);
  const lightMode = useGarageStore((s) => s.lightMode);
  const quality = useGarageStore((s) => s.quality);
  const cameraYawOffset = useGarageStore((s) => s.cameraYawOffset);
  const cameraPitchOffset = useGarageStore((s) => s.cameraPitchOffset);
  const setCameraLookOffset = useGarageStore((s) => s.setCameraLookOffset);
  const setSceneState = useGarageStore((s) => s.setSceneState);
  const cycleLights = useGarageStore((s) => s.cycleLights);

  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    sceneState,
    lightMode,
    quality,
    cameraYawOffset,
    cameraPitchOffset,
  });

  useEffect(() => {
    stateRef.current = {
      sceneState,
      lightMode,
      quality,
      cameraYawOffset,
      cameraPitchOffset,
    };
    if (requestRenderRef.current) {
      requestRenderRef.current();
    }
  }, [sceneState, lightMode, quality, cameraYawOffset, cameraPitchOffset]);

  const handleHotspotAction = (id: HotspotAnchor['id']) => {
    if (id === 'lights') {
      const nextMode = cycleLights();
      garageAudio.playSwitchClick(nextMode);
      return;
    }
    if (id === 'key-transition') {
      garageAudio.playKeyFobChime();
      setSceneState('jesko-reveal');
      return;
    }
    garageAudio.playTick(1200);
    setSceneState(id as GarageSceneState);
  };

  const handleActionRef = useRef(handleHotspotAction);
  handleActionRef.current = handleHotspotAction;

  useEffect(() => {
    if (quality === 'lite') return;
    const container = canvasMountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: quality === 'high',
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.warn('WebGL unavailable, falling back to Lite garage view:', err);
      setWebglError(true);
      return;
    }

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Basic Render/i.test(rendererStr);

    const maxDpr = isSoftwareGl ? 1 : quality === 'high' ? 2 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl && quality === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070605);
    scene.fog = new THREE.FogExp2(0x070605, 0.075);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      40
    );
    camera.position.set(0, 1.58, 1.15);

    // Materials (Strictly The Garage palette)
    const floorBump = createFloorBumpTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x121014,
      roughness: 0.42,
      metalness: 0.18,
      bumpMap: floorBump,
      bumpScale: 0.015,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x121014,
      roughness: 0.78,
      metalness: 0.08,
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x1a161d,
      roughness: 0.52,
      metalness: 0.12,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xb8962e,
      roughness: 0.24,
      metalness: 0.88,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x070605,
      roughness: 0.65,
      metalness: 0.08,
    });
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xede6d8,
      roughness: 0.38,
      metalness: 0.05,
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x121014,
      roughness: 0.22,
      metalness: 0.68,
    });
    const mirrorReflectionTex = createMirrorReflectionTexture();
    const mirrorGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mirrorReflectionTex,
      roughness: 0.08,
      metalness: 0.35,
    });

    // 1. Garage Room Shell
    const roomGroup = new THREE.Group();
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    roomGroup.add(floorMesh);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.5), wallMat);
    backWall.position.set(0, 2.75, -3.72);
    roomGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.5), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-4.6, 2.75, 0);
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.5), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(4.6, 2.75, 0);
    roomGroup.add(rightWall);

    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.03, 0.03), brassMat);
    frontTrim.position.set(0, 0.02, -3.69);
    roomGroup.add(frontTrim);
    scene.add(roomGroup);

    // 2. Left Station: Desk Workstation, Monitor, Warm Lamp & Leather Notebook
    const workstationGroup = new THREE.Group();
    workstationGroup.position.set(-1.92, 0, -2.35);
    workstationGroup.rotation.y = 0.42;

    const deskShadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0x070605, transparent: true, opacity: 0.55, depthWrite: false })
    );
    deskShadow.rotation.x = -Math.PI / 2;
    deskShadow.position.y = 0.015;
    workstationGroup.add(deskShadow);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 0.88), walnutMat);
    deskTop.position.set(0, 0.78, 0);
    workstationGroup.add(deskTop);

    const deskEdge = new THREE.Mesh(new THREE.BoxGeometry(1.87, 0.018, 0.9), brassMat);
    deskEdge.position.set(0, 0.78, 0);
    workstationGroup.add(deskEdge);

    const legGeo = new THREE.CylinderGeometry(0.028, 0.022, 0.76, 12);
    [
      [-0.82, 0.38, -0.36],
      [0.82, 0.38, -0.36],
      [-0.82, 0.38, 0.36],
      [0.82, 0.38, 0.36],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, brassMat);
      leg.position.set(lx, ly, lz);
      workstationGroup.add(leg);
    });

    const monitorStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.32, 12), brassMat);
    monitorStand.position.set(-0.12, 0.96, -0.18);
    workstationGroup.add(monitorStand);

    const monitorBezel = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.52, 0.04), carbonMat);
    monitorBezel.position.set(-0.12, 1.18, -0.16);
    monitorBezel.userData = { hotspotId: 'workstation' };
    workstationGroup.add(monitorBezel);

    const monitorTex = createMonitorCanvasTexture();
    const monitorScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.46),
      new THREE.MeshBasicMaterial({ map: monitorTex })
    );
    monitorScreen.position.set(-0.12, 1.18, -0.138);
    monitorScreen.userData = { hotspotId: 'workstation' };
    workstationGroup.add(monitorScreen);

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.03, 16), brassMat);
    lampBase.position.set(-0.72, 0.83, -0.16);
    workstationGroup.add(lampBase);

    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 10), brassMat);
    lampStem.position.set(-0.72, 1.08, -0.16);
    workstationGroup.add(lampStem);

    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 18, 1, true), brassMat);
    lampShade.position.set(-0.62, 1.32, -0.1);
    lampShade.rotation.z = -0.35;
    workstationGroup.add(lampShade);

    const notebookGroup = new THREE.Group();
    notebookGroup.position.set(0.52, 0.835, 0.14);
    notebookGroup.rotation.y = -0.22;

    const notebookCover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.038, 0.48), leatherMat);
    notebookCover.userData = { hotspotId: 'notebook' };
    notebookGroup.add(notebookCover);

    const notebookPages = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.46), ivoryMat);
    notebookPages.position.set(0.01, 0, 0);
    notebookPages.userData = { hotspotId: 'notebook' };
    notebookGroup.add(notebookPages);

    const goldRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.042, 0.52), brassMat);
    goldRibbon.userData = { hotspotId: 'notebook' };
    notebookGroup.add(goldRibbon);

    workstationGroup.add(notebookGroup);
    scene.add(workstationGroup);

    // 3. Centre Station: 6 ft Full-Length Floor Mirror + UV Overlay + Brass Switch + Key Hook
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(0, 0, -3.52);

    const mirrorOuterFrame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.08, 0.07), brassMat);
    mirrorOuterFrame.position.set(0, 1.04, 0);
    mirrorOuterFrame.rotation.x = -0.035;
    mirrorGroup.add(mirrorOuterFrame);

    const mirrorInnerBacking = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.98, 0.08), leatherMat);
    mirrorInnerBacking.position.set(0, 1.04, 0.005);
    mirrorInnerBacking.rotation.x = -0.035;
    mirrorGroup.add(mirrorInnerBacking);

    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.9), mirrorGlassMat);
    mirrorGlass.position.set(0, 1.04, 0.048);
    mirrorGlass.rotation.x = -0.035;
    mirrorGroup.add(mirrorGlass);

    const uvMirrorTex = createUvMirrorTexture();
    const uvInscriptionMat = new THREE.MeshBasicMaterial({
      map: uvMirrorTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const uvInscriptionPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.84), uvInscriptionMat);
    uvInscriptionPlane.position.set(0, 1.04, 0.055);
    uvInscriptionPlane.rotation.x = -0.035;
    mirrorGroup.add(uvInscriptionPlane);

    const switchGroup = new THREE.Group();
    switchGroup.position.set(-0.82, 1.38, 0.02);
    const switchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.03), brassMat);
    switchPlate.userData = { hotspotId: 'lights' };
    switchGroup.add(switchPlate);

    const switchToggle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 10), ivoryMat);
    switchToggle.position.set(0, 0, 0.035);
    switchToggle.rotation.x = 0.45;
    switchToggle.userData = { hotspotId: 'lights' };
    switchGroup.add(switchToggle);
    mirrorGroup.add(switchGroup);

    const keyGroup = new THREE.Group();
    keyGroup.position.set(0.82, 1.38, 0.02);

    const hookBackplate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16), carbonMat);
    hookBackplate.rotation.x = Math.PI / 2;
    hookBackplate.userData = { hotspotId: 'key-transition' };
    keyGroup.add(hookBackplate);

    const hookProng = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 10), brassMat);
    hookProng.rotation.x = Math.PI / 2;
    hookProng.position.set(0, 0.02, 0.04);
    keyGroup.add(hookProng);

    const fobShield = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.055, 0.03, 6), carbonMat);
    fobShield.rotation.x = Math.PI / 2;
    fobShield.position.set(0, -0.06, 0.065);
    fobShield.userData = { hotspotId: 'key-transition' };
    keyGroup.add(fobShield);

    const fobCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.035, 0.034, 6), brassMat);
    fobCrest.rotation.x = Math.PI / 2;
    fobCrest.position.set(0, -0.06, 0.068);
    fobCrest.userData = { hotspotId: 'key-transition' };
    keyGroup.add(fobCrest);

    mirrorGroup.add(keyGroup);
    scene.add(mirrorGroup);

    // 4. Right Station: Pinned Photo Wall (B-Roll), Polaroids, Chronograph Watch & Leather Diary
    const brollGroup = new THREE.Group();
    brollGroup.position.set(1.92, 0, -2.35);
    brollGroup.rotation.y = -0.42;

    const pinboardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 0.05), walnutMat);
    pinboardFrame.position.set(0, 1.48, 0);
    pinboardFrame.userData = { hotspotId: 'b-roll' };
    brollGroup.add(pinboardFrame);

    const pinboardBorder = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.18, 0.03), brassMat);
    pinboardBorder.position.set(0, 1.48, -0.01);
    brollGroup.add(pinboardBorder);

    const polaroidArtMat = new THREE.MeshBasicMaterial({ map: createPolaroidTexture() });
    const polaroidCoords = [
      [-0.48, 1.72, 0.035, -0.08],
      [0.0, 1.74, 0.035, 0.05],
      [0.48, 1.7, 0.035, -0.04],
      [-0.45, 1.24, 0.035, 0.06],
      [0.03, 1.22, 0.035, -0.05],
      [0.49, 1.25, 0.035, 0.07],
    ];
    polaroidCoords.forEach(([px, py, pz, rotZ]) => {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.012), ivoryMat);
      card.position.set(px, py, pz);
      card.rotation.z = rotZ;
      card.userData = { hotspotId: 'b-roll' };
      brollGroup.add(card);

      const photoInner = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), polaroidArtMat);
      photoInner.position.set(px, py + 0.03, pz + 0.008);
      photoInner.rotation.z = rotZ;
      photoInner.userData = { hotspotId: 'b-roll' };
      brollGroup.add(photoInner);

      const brassPin = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), brassMat);
      brassPin.position.set(px, py + 0.16, pz + 0.015);
      brollGroup.add(brassPin);
    });

    const brollShelf = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 0.36), walnutMat);
    brollShelf.position.set(0, 0.76, 0.16);
    brollGroup.add(brollShelf);

    const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 18), brassMat);
    watchCase.rotation.x = Math.PI / 3;
    watchCase.position.set(-0.32, 0.84, 0.2);
    watchCase.userData = { hotspotId: 'b-roll' };
    brollGroup.add(watchCase);

    const diaryMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.24), leatherMat);
    diaryMesh.position.set(0.26, 0.81, 0.2);
    diaryMesh.rotation.y = 0.25;
    diaryMesh.userData = { hotspotId: 'b-roll' };
    brollGroup.add(diaryMesh);

    scene.add(brollGroup);

    // 5. Rear 180° Bay: The Koenigsegg Jesko Attack ("The Ghost") Composite Sculpture
    const jeskoBayGroup = new THREE.Group();
    jeskoBayGroup.position.set(0, 0, 4.35);
    jeskoBayGroup.rotation.y = -0.35;

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 0.08, 36), carbonMat);
    plinth.position.y = 0.04;
    jeskoBayGroup.add(plinth);

    const plinthGoldRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.35, 48), brassMat);
    plinthGoldRing.rotation.x = -Math.PI / 2;
    plinthGoldRing.position.y = 0.085;
    jeskoBayGroup.add(plinthGoldRing);

    const carGroup = new THREE.Group();
    carGroup.position.y = 0.08;

    const mainChassis = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.42, 4.25), carbonMat);
    mainChassis.position.set(0, 0.38, 0);
    carGroup.add(mainChassis);

    const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.04, 0.85), brassMat);
    frontSplitter.position.set(0, 0.16, -1.85);
    carGroup.add(frontSplitter);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.76, 24, 16), mirrorGlassMat);
    canopy.scale.set(0.95, 0.52, 1.65);
    canopy.position.set(0, 0.64, -0.15);
    carGroup.add(canopy);

    const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 1.35), carbonMat);
    dorsalFin.position.set(0, 0.82, 1.05);
    carGroup.add(dorsalFin);

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.04, 0.36), carbonMat);
    wingBlade.position.set(0, 1.04, 1.88);
    wingBlade.rotation.x = 0.14;
    carGroup.add(wingBlade);

    const wingGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.015, 0.04), brassMat);
    wingGoldTrim.position.set(0, 1.05, 2.04);
    carGroup.add(wingGoldTrim);

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 20);
    wheelGeo.rotateZ(Math.PI / 2);
    [
      [-0.96, 0.34, -1.32],
      [0.96, 0.34, -1.32],
      [-0.98, 0.36, 1.34],
      [0.98, 0.36, 1.34],
    ].forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, leatherMat);
      wheel.position.set(wx, wy, wz);
      carGroup.add(wheel);

      const hubRing = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.29, 12), brassMat);
      hubRing.rotation.z = Math.PI / 2;
      hubRing.position.set(wx, wy, wz);
      carGroup.add(hubRing);
    });

    jeskoBayGroup.add(carGroup);
    scene.add(jeskoBayGroup);

    // On hardware GPU, also asynchronously load the 127-mesh 2023 Koenigsegg Jesko Attack FBX into the rear garage bay
    if (!isSoftwareGl) {
      createJeskoRiggedInstance(undefined, false)
        .then((rigged) => {
          if (disposed) return;
          jeskoBayGroup.remove(carGroup);
          rigged.root.position.y = 0.08;
          jeskoBayGroup.add(rigged.root);
          requestRenderRef.current?.();
        })
        .catch(() => {
          // Keep clean procedural sculpture fallback if offline
        });
    }

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xede6d8, 0x121014, 0.55);
    scene.add(hemiLight);

    const warmDeskLight = new THREE.PointLight(0xb8962e, 4.2, 8.5, 1.5);
    warmDeskLight.position.set(-2.15, 1.48, -1.95);
    scene.add(warmDeskLight);

    const mirrorGalleryLight = new THREE.PointLight(0xede6d8, 2.6, 7.5, 1.6);
    mirrorGalleryLight.position.set(0, 2.55, -2.65);
    scene.add(mirrorGalleryLight);

    const brollWarmLight = new THREE.PointLight(0xb8962e, 2.8, 7.0, 1.6);
    brollWarmLight.position.set(1.95, 2.15, -1.95);
    scene.add(brollWarmLight);

    const uvBlackLight = new THREE.PointLight(0x7b2fff, 0, 9.0, 1.3);
    uvBlackLight.position.set(0, 1.95, -2.1);
    scene.add(uvBlackLight);

    const jeskoBayLight = new THREE.PointLight(0xb8962e, 4.5, 10.0, 1.4);
    jeskoBayLight.position.set(0, 2.85, 3.8);
    scene.add(jeskoBayLight);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const interactables: THREE.Object3D[] = [
      monitorBezel,
      monitorScreen,
      notebookCover,
      notebookPages,
      goldRibbon,
      switchPlate,
      switchToggle,
      hookBackplate,
      fobShield,
      fobCrest,
      pinboardFrame,
      watchCase,
      diaryMesh,
    ];

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragDistance = 0;
    let baseYawOffset = 0;
    let basePitchOffset = 0;

    const canvasEl = renderer.domElement;
    canvasEl.style.touchAction = 'none';

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragDistance = 0;
      baseYawOffset = stateRef.current.cameraYawOffset;
      basePitchOffset = stateRef.current.cameraPitchOffset;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragDistance = Math.hypot(dx, dy);
      const nextYaw = baseYawOffset - dx * 0.0032;
      const nextPitch = basePitchOffset - dy * 0.0022;
      setCameraLookOffset(nextYaw, nextPitch);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (dragDistance < 8) {
        const rect = canvasEl.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(interactables, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData?.hotspotId as HotspotAnchor['id'] | undefined;
          if (hitId) {
            handleActionRef.current(hitId);
          }
        }
      }
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    const lookTarget = new THREE.Vector3();
    const scratchWorldPos = new THREE.Vector3();
    let currentYaw = 0;
    let currentPitch = 0;
    let currentFov = 54;
    let prevTime = performance.now();
    let rafId = 0;
    let disposed = false;

    const renderSingleFrame = (snapImmediate: boolean = false) => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      const elapsed = now * 0.001;

      const {
        sceneState: activeState,
        lightMode: activeLight,
        cameraYawOffset: yawOff,
        cameraPitchOffset: pitchOff,
      } = stateRef.current;

      const damp = snapImmediate ? 1.0 : 1 - Math.exp(-8 * dt);
      const targetWarmIntensity = activeLight === 'on' ? 4.2 : activeLight === 'uv' ? 0.5 : 0.35;
      const targetGalleryIntensity = activeLight === 'on' ? 2.6 : 0.18;
      const targetUvIntensity = activeLight === 'uv' ? 5.5 : 0;
      const targetUvOpacity = activeLight === 'uv' ? 0.94 : 0;

      warmDeskLight.intensity = THREE.MathUtils.lerp(warmDeskLight.intensity, targetWarmIntensity, damp);
      brollWarmLight.intensity = THREE.MathUtils.lerp(brollWarmLight.intensity, targetWarmIntensity * 0.65, damp);
      mirrorGalleryLight.intensity = THREE.MathUtils.lerp(mirrorGalleryLight.intensity, targetGalleryIntensity, damp);
      uvBlackLight.intensity = THREE.MathUtils.lerp(uvBlackLight.intensity, targetUvIntensity, damp);
      uvInscriptionMat.opacity = THREE.MathUtils.lerp(uvInscriptionMat.opacity, targetUvOpacity, damp);

      if (!isSoftwareGl) {
        keyGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.05;
      }

      const pose = getCameraPoseForState(activeState);
      const swayYaw = isSoftwareGl ? 0 : Math.sin(elapsed * 0.65) * 0.012;
      const swayPitch = isSoftwareGl ? 0 : Math.cos(elapsed * 0.5) * 0.008;
      const desiredYaw = pose.yaw + yawOff + swayYaw;
      const desiredPitch = pose.pitch + pitchOff + swayPitch;

      currentYaw = THREE.MathUtils.lerp(currentYaw, desiredYaw, damp);
      currentPitch = THREE.MathUtils.lerp(currentPitch, desiredPitch, damp);
      currentFov = THREE.MathUtils.lerp(currentFov, pose.fov, damp);

      if (Math.abs(camera.fov - currentFov) > 0.02) {
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      const lookDist = 4.0;
      lookTarget.set(
        camera.position.x - Math.sin(currentYaw) * Math.cos(currentPitch) * lookDist,
        camera.position.y + Math.sin(currentPitch) * lookDist,
        camera.position.z - Math.cos(currentYaw) * Math.cos(currentPitch) * lookDist
      );
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      for (const hSpot of HOTSPOT_ANCHORS) {
        const el = hotspotDomRefs.current[hSpot.id];
        if (!el) continue;
        scratchWorldPos.set(hSpot.position[0], hSpot.position[1], hSpot.position[2]);
        scratchWorldPos.project(camera);
        const isInFront = scratchWorldPos.z < 1.0;
        const rawX = (scratchWorldPos.x * 0.5 + 0.5) * w;
        const rawY = (-scratchWorldPos.y * 0.5 + 0.5) * h;
        const sx = Math.max(76, Math.min(w - 76, rawX));
        const sy = Math.max(84, Math.min(h - 84, rawY));
        const inBounds = isInFront && rawX > -40 && rawX < w + 40 && rawY > 40 && rawY < h - 40;
        el.style.opacity = inBounds ? '1' : '0';
        el.style.pointerEvents = inBounds ? 'auto' : 'none';
        el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
      }
    };

    if (isSoftwareGl) {
      requestRenderRef.current = () => renderSingleFrame(true);
      renderSingleFrame(true);
    } else {
      const hardwareLoop = () => {
        if (disposed) return;
        if (stateRef.current.sceneState !== 'preloader') {
          renderSingleFrame(false);
        }
        rafId = window.requestAnimationFrame(hardwareLoop);
      };
      renderSingleFrame(true);
      rafId = window.requestAnimationFrame(hardwareLoop);
      requestRenderRef.current = () => renderSingleFrame(false);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderSingleFrame(true);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      window.cancelAnimationFrame(rafId);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [quality, setCameraLookOffset]);

  if (quality === 'lite' || webglError) {
    return (
      <div
        data-testid="garage-lite-scene"
        className="relative w-full h-full bg-[#070605] overflow-hidden flex flex-col items-center justify-center p-4"
      >
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              lightMode === 'uv'
                ? 'radial-gradient(circle at 50% 45%, rgba(123,47,255,0.28), #070605 78%)'
                : lightMode === 'off'
                  ? 'radial-gradient(circle at 30% 50%, rgba(184,150,46,0.08), #070605 75%)'
                  : 'radial-gradient(circle at 28% 48%, rgba(184,150,46,0.24), rgba(18,16,20,0.92) 65%, #070605 100%)',
          }}
        />
        <div className="relative z-10 max-w-4xl w-full grid grid-cols-1 sm:grid-cols-3 gap-4 my-auto">
          {HOTSPOT_ANCHORS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              data-testid={`hotspot-${spot.id}`}
              onClick={() => handleHotspotAction(spot.id)}
              className="garage-panel p-5 text-left hover:border-[#B8962E] transition-all cursor-pointer"
            >
              <div className="font-garage-mono text-[10px] text-[#B8962E] mb-1">
                {spot.code} // LITE VIEW
              </div>
              <div className="font-garage-display text-2xl text-[#EDE6D8] mb-1">
                {spot.label}
              </div>
              <div className="text-xs text-[#9A9384]">{spot.sublabel}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <div
        ref={canvasMountRef}
        data-testid="garage-webgl-mount"
        className="w-full h-full"
      />

      <div
        className={`pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-200 ${
          sceneState === 'garage-lights-on' || sceneState === 'garage-lights-off'
            ? 'opacity-100'
            : 'opacity-0 invisible'
        }`}
      >
        {HOTSPOT_ANCHORS.map((spot) => (
          <button
            key={spot.id}
            ref={(el) => {
              hotspotDomRefs.current[spot.id] = el;
            }}
            type="button"
            data-testid={`hotspot-${spot.id}`}
            onClick={() => handleHotspotAction(spot.id)}
            className="gold-hairline-btn absolute top-0 left-0 px-3 py-2 flex items-center gap-2.5 cursor-pointer transition-opacity duration-150 group"
            style={{ opacity: 0 }}
          >
            <span className="w-2 h-2 rounded-full bg-[#B8962E] group-hover:scale-125 transition-transform" />
            <span className="w-4 h-[1px] bg-[#B8962E]/70" />
            <span className="text-left">
              <span className="block font-garage-mono text-[11px] font-semibold text-[#EDE6D8] leading-tight">
                {spot.label}
              </span>
              <span className="hidden sm:block font-garage-mono text-[9px] text-[#9A9384] leading-tight">
                {spot.code}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
