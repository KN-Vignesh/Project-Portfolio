import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SITE_CONTENT } from '../content/content';
import {
  useGarageStore,
  getCameraPoseForState,
  isGarageRoomState,
  GarageSceneState,
} from '../store/useGarageStore';
import { garageAudio } from '../utils/audio';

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
    position: [-0.83, 1.12, -2.44],
  },
  {
    id: 'notebook',
    code: SITE_CONTENT.ui.hotspots.notebook.code,
    label: SITE_CONTENT.ui.hotspots.notebook.label,
    sublabel: SITE_CONTENT.ui.hotspots.notebook.sublabel,
    position: [-0.12, 0.92, -2.18],
  },
  {
    id: 'lights',
    code: SITE_CONTENT.ui.hotspots.lights.code,
    label: SITE_CONTENT.ui.hotspots.lights.label,
    sublabel: SITE_CONTENT.ui.hotspots.lights.sublabel,
    position: [0.83, 1.38, -3.48],
  },
  {
    id: 'key-transition',
    code: SITE_CONTENT.ui.hotspots.key.code,
    label: SITE_CONTENT.ui.hotspots.key.label,
    sublabel: SITE_CONTENT.ui.hotspots.key.sublabel,
    position: [2.47, 1.38, -3.48],
  },
  {
    id: 'b-roll',
    code: SITE_CONTENT.ui.hotspots.broll.code,
    label: SITE_CONTENT.ui.hotspots.broll.label,
    sublabel: SITE_CONTENT.ui.hotspots.broll.sublabel,
    position: [3.05, 1.44, -2.45],
  },
];

function createMonitorCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#203521';
    ctx.fillRect(0, 0, 512, 384);

    ctx.fillStyle = '#a4c99c';
    ctx.font = '14px monospace';
    ctx.fillText('VKN / WORKSPACE', 28, 48);
    ctx.fillStyle = '#e0edce';
    ctx.font = '18px monospace';
    ctx.fillText('Selected work', 28, 105);
    ctx.fillStyle = '#a8c49b';
    ctx.font = '13px monospace';
    ctx.fillText('01  AI systems', 28, 155);
    ctx.fillText('02  Software engineering', 28, 190);
    ctx.fillText('03  Experiments & notes', 28, 225);
    ctx.fillStyle = '#8caf81';
    ctx.fillText('> open projects_', 28, 300);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let y = 0; y < 384; y += 4) ctx.fillRect(0, y, 512, 1);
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
    ctx.fillText('Look closer.', 256, 220);
    ctx.fillText('A different light reveals more.', 256, 262);

    ctx.fillStyle = '#7B2FFF';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('CURIOSITY IS THE KEY', 256, 390);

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
    ctx.fillText('SOMETHING IS BEHIND YOU', 256, 830);
    ctx.fillText('FIND THE KEY', 256, 865);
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

function createSurfaceTexture(kind: 'plaster' | 'wood'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = kind === 'plaster' ? '#b7a790' : '#65503d';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 22000; i++) {
      const x = (i * 73 + i * i * 19) % 512;
      const y = (i * 137 + i * i * 7) % 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,244,218,.09)' : 'rgba(30,22,17,.07)';
      ctx.fillRect(x, y, kind === 'wood' ? 20 + i % 65 : 1 + i % 2, 1);
    }
    if (kind === 'wood') {
      for (let y = 8; y < 512; y += 14) {
        ctx.strokeStyle = 'rgba(30,20,14,.12)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(150, y - 5, 340, y + 6, 512, y);
        ctx.stroke();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createContactShadow(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(0,0,0,0.65)');
    gradient.addColorStop(0.55, 'rgba(0,0,0,0.27)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

function createWallLettering(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#302a23';
    ctx.textAlign = 'center';
    ctx.font = '900 156px Impact, "Arial Narrow", sans-serif';
    ctx.letterSpacing = '9px';
    ctx.fillText('VIGNESH', 512, 157);
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 14500; i++) {
      const x = (i * 73 + i * i * 19) % 1024;
      const y = (i * 137 + i * i * 7) % 256;
      ctx.globalAlpha = 0.25 + (i % 5) * 0.15;
      ctx.fillRect(x, y, 1 + i % 4, 1 + i % 3);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = '18px monospace';
    ctx.letterSpacing = '4px';
    ctx.fillText('AI ENGINEER  /  FIELD NOTES', 512, 211);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPaperTexture(kind: 'notes' | 'cover'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = kind === 'cover' ? '#302b23' : '#cbbd9e';
    ctx.fillRect(0, 0, 512, 640);
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,244,218,.08)';
      ctx.fillRect((i * 73) % 512, (i * 137) % 640, 1, 2);
    }
    ctx.strokeStyle = kind === 'cover' ? '#8a7753' : '#97876a';
    ctx.strokeRect(28, 28, 456, 584);
    ctx.fillStyle = kind === 'cover' ? '#b9a171' : '#463d30';
    ctx.font = '22px monospace';
    ctx.fillText(kind === 'cover' ? 'FIELD NOTES' : 'SYSTEM / 01', 55, 94);
    ctx.font = '15px monospace';
    ctx.fillText(kind === 'cover' ? 'VIGNESH K N' : 'INPUT > RETRIEVE > VERIFY', 55, 132);
    if (kind === 'notes') {
      for (let row = 0; row < 13; row++) {
        ctx.globalAlpha = 0.4 + (row % 3) * 0.15;
        ctx.fillRect(55, 185 + row * 25, 180 + (row * 47) % 200, 2);
      }
      ctx.globalAlpha = 1;
      ctx.strokeRect(55, 525, 105, 44);
      ctx.strokeRect(230, 525, 180, 44);
      ctx.beginPath();
      ctx.moveTo(160, 547);
      ctx.lineTo(230, 547);
      ctx.stroke();
    } else {
      ctx.fillText('IDEAS / SYSTEMS / PRACTICE', 55, 540);
      ctx.fillText('VOL. 01', 55, 577);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const GarageScene: React.FC = () => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const hotspotDomRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const requestRenderRef = useRef<(() => void) | null>(null);
  const loadBayRef = useRef<(() => Promise<void>) | null>(null);
  const bayPanelRef = useRef<HTMLElement | null>(null);
  const focusUvClueRef = useRef<(() => void) | null>(null);

  const sceneState = useGarageStore((s) => s.sceneState);
  const lightMode = useGarageStore((s) => s.lightMode);
  const quality = useGarageStore((s) => s.quality);
  const uvClueRevealed = useGarageStore((s) => s.uvClueRevealed);
  const cameraYawOffset = useGarageStore((s) => s.cameraYawOffset);
  const cameraPitchOffset = useGarageStore((s) => s.cameraPitchOffset);
  const setCameraLookOffset = useGarageStore((s) => s.setCameraLookOffset);
  const setSceneState = useGarageStore((s) => s.setSceneState);
  const cycleLights = useGarageStore((s) => s.cycleLights);

  const [webglError, setWebglError] = useState(false);
  const [roomModelError, setRoomModelError] = useState(false);
  const [deskModelError, setDeskModelError] = useState(false);
  const [detailModelError, setDetailModelError] = useState(false);
  const [bayStatus, setBayStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [bayAttempt, setBayAttempt] = useState(0);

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

  useEffect(() => {
    if (sceneState === 'garage-uv' && uvClueRevealed) focusUvClueRef.current?.();
  }, [sceneState, uvClueRevealed]);

  const handleHotspotAction = (id: HotspotAnchor['id']) => {
    if (id === 'lights') {
      const nextMode = cycleLights();
      garageAudio.playSwitchClick(nextMode);
      return;
    }
    if (id === 'key-transition') {
      if (sceneState !== 'garage-uv' || !uvClueRevealed) return;
      garageAudio.playKeyFobChime();
      setSceneState('key-transition');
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
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Basic Render/i.test(rendererStr);

    const maxDpr = isSoftwareGl ? 1 : quality === 'high' ? 2 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl && quality === 'high';
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070605);
    const garageFog = new THREE.FogExp2(0x070605, 0.075);
    scene.fog = garageFog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.008;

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
      color: 0xa59a8a,
      map: createSurfaceTexture('plaster'),
      roughness: 0.96,
      metalness: 0,
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x9a8673,
      map: createSurfaceTexture('wood'),
      roughness: 0.82,
      metalness: 0,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0x806947,
      roughness: 0.58,
      metalness: 0.58,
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
    const detailGroup = new THREE.Group();
    detailGroup.name = 'GarageLivedInDetails';
    scene.add(detailGroup);
    const addDetailBox = (
      size: [number, number, number],
      position: [number, number, number],
      material: THREE.Material,
      parent: THREE.Object3D = detailGroup
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    };
    const paperTexture = createPaperTexture('notes');
    const paperDetailMat = new THREE.MeshStandardMaterial({ map: paperTexture, roughness: 1 });
    const notebookTexture = createPaperTexture('cover');
    const notebookDetailMat = new THREE.MeshStandardMaterial({ map: notebookTexture, roughness: 0.95 });
    const mirrorReflectionTex = createMirrorReflectionTexture();
    const mirrorGlassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mirrorReflectionTex,
      roughness: 0.08,
      metalness: 0.35,
    });

    // 1. Garage Room Shell
    const roomGroup = new THREE.Group();
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    roomGroup.add(floorMesh);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.5), wallMat);
    backWall.position.set(0, 2.75, -3.72);
    roomGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.5), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-4.6, 2.75, 0);
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.5), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(4.6, 2.75, 0);
    roomGroup.add(rightWall);

    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.03, 0.03), brassMat);
    frontTrim.position.set(0, 0.02, -3.69);
    roomGroup.add(frontTrim);
    const wallBeam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.10, 0.12), walnutMat);
    wallBeam.position.set(0, 2.75, -3.58);
    roomGroup.add(wallBeam);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(10, 16), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4;
    roomGroup.add(ceiling);

    for (const x of [-3.1, 0, 3.1]) {
      const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 8), walnutMat);
      ceilingBeam.position.set(x, 3.9, -0.5);
      roomGroup.add(ceilingBeam);
    }

    const noticeBoard = new THREE.Group();
    noticeBoard.position.set(-1.85, 1.65, -3.64);
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.73, 0.58, 0.06), walnutMat);
    noticeBoard.add(boardFrame);
    const boardSurface = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.5), new THREE.MeshStandardMaterial({ color: 0x75614d, roughness: 1 }));
    boardSurface.position.z = 0.032;
    noticeBoard.add(boardSurface);
    for (const [x, y, rotation] of [[-0.18, 0.05, -0.08], [0.02, 0.03, 0.04], [0.19, -0.04, -0.06]]) {
      const note = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.26), paperDetailMat);
      note.position.set(x, y, 0.036);
      note.rotation.z = rotation;
      noticeBoard.add(note);
    }
    roomGroup.add(noticeBoard);
    for (let i = 0; i < 4; i++) {
      const note = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.3), paperDetailMat);
      note.position.set(-1.72 + (i % 2) * 0.27, 1.15 + Math.floor(i / 2) * 0.32, -3.68);
      note.rotation.z = (i % 2 ? 1 : -1) * 0.07;
      detailGroup.add(note);
    }

    for (const x of [2.78, 2.85, 2.94]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.5, 8), carbonMat);
      pipe.position.set(x, 1.95, -3.66);
      detailGroup.add(pipe);
      for (const y of [0.55, 2.4, 3.35]) addDetailBox([0.24, 0.025, 0.035], [2.86, y, -3.63], brassMat);
    }
    addDetailBox([1.25, 0.045, 0.28], [1.73, 2.8, -3.5], walnutMat);
    for (const x of [1.25, 2.2]) {
      addDetailBox([0.025, 0.2, 0.22], [x, 2.7, -3.52], carbonMat);
    }
    for (let i = 0; i < 3; i++) {
      addDetailBox([0.32, 0.24 + i * 0.03, 0.23], [1.35 + i * 0.37, 2.94 + i * 0.015, -3.5], walnutMat);
      addDetailBox([0.11, 0.05, 0.003], [1.35 + i * 0.37, 2.94, -3.382], paperDetailMat);
    }
    const cableCoil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), leatherMat);
    cableCoil.position.set(0.78, 2.45, -3.56);
    detailGroup.add(cableCoil);
    const floorCrate = addDetailBox([0.48, 0.3, 0.42], [-2.05, 0.15, -3.15], walnutMat);
    floorCrate.rotation.y = -0.12;
    for (let i = 0; i < 3; i++) {
      const rolledDrawing = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.68 + i * 0.08, 12, 1, true), paperDetailMat);
      rolledDrawing.position.set(-2.2 + i * 0.11, 0.42, -3.15);
      rolledDrawing.rotation.z = 0.06 + i * 0.04;
      detailGroup.add(rolledDrawing);
    }

    const letteringTexture = createWallLettering();
    const letteringMaterial = new THREE.MeshStandardMaterial({ map: letteringTexture, transparent: true, roughness: 1, depthWrite: false });
    const lettering = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.7),
      letteringMaterial
    );
    lettering.position.set(-0.65, 2.22, -3.70);
    roomGroup.add(lettering);

    const pendantCable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), leatherMat);
    pendantCable.position.set(-0.65, 3.55, -3.12);
    roomGroup.add(pendantCable);
    const pendantShade = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12), leatherMat);
    pendantShade.position.set(-0.65, 3.08, -3.12);
    roomGroup.add(pendantShade);

    const butterfly = new THREE.Group();
    butterfly.position.set(0.5, 2.63, -3.58);
    const butterflyBody = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), leatherMat);
    butterflyBody.scale.set(0.55, 1.8, 0.65);
    butterfly.add(butterflyBody);
    const butterflyWings: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), leatherMat);
      wing.scale.set(1, 0.72, 1);
      wing.position.x = side * 0.05;
      butterfly.add(wing);
      butterflyWings.push(wing);
    }
    roomGroup.add(butterfly);
    scene.add(roomGroup);

    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(-2.75, 0, -3.32);
    const fallbackShelfParts: THREE.Object3D[] = [];
    // Measured upward-facing surfaces of the local bookshelf at its rendered scale.
    const shelfSurfaceHeights = [0.12, 0.43, 0.74, 1.06, 1.4, 1.83, 2.27];
    for (const y of shelfSurfaceHeights) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.34), walnutMat);
      shelf.position.y = y - 0.025;
      shelfGroup.add(shelf);
      fallbackShelfParts.push(shelf);
    }
    for (const x of [-0.5, 0.5]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.3, 0.32), walnutMat);
      upright.position.set(x, 1.14, 0);
      shelfGroup.add(upright);
      fallbackShelfParts.push(upright);
    }
    const bookMaterials = [0x6a5548, 0x46473f, 0x8c7b65, 0x51433b, 0x77705e].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.95 })
    );
    for (let shelf = 0; shelf < shelfSurfaceHeights.length - 1; shelf++) {
      for (let i = 0; i < 7; i++) {
        const height = Math.min(0.25 + (i % 3) * 0.045, shelfSurfaceHeights[shelf + 1] - shelfSurfaceHeights[shelf] - 0.055);
        const x = -0.39 + i * 0.115;
        const baseY = shelfSurfaceHeights[shelf] + 0.005;
        const book = addDetailBox([0.075 + (i % 2) * 0.02, height, 0.22], [x, baseY + height / 2, 0.03], bookMaterials[(i + shelf) % bookMaterials.length], shelfGroup);
        book.rotation.z = i === 6 ? -0.07 : 0;
        for (const offset of [0.05, height - 0.05]) {
          addDetailBox([0.066, 0.008, 0.005], [0, offset - height / 2, 0.1125], brassMat, book);
        }
      }
    }
    const storageBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.26), leatherMat);
    storageBox.position.set(0.1, 2.425, 0);
    shelfGroup.add(storageBox);
    addDetailBox([0.16, 0.065, 0.006], [0.1, 2.425, 0.134], ivoryMat, shelfGroup);
    scene.add(shelfGroup);

    const companion = new THREE.Group();
    companion.position.set(-2.75, 2.4, -3.14);
    const companionBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), carbonMat);
    companionBody.scale.set(1, 0.85, 0.7);
    companion.add(companionBody);
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe7d8bd });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x191714 });
    const companionEyes: THREE.Mesh[] = [];
    for (const x of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), eyeWhiteMat);
      eye.scale.set(1, 1.1, 0.3);
      eye.position.set(x, 0.01, 0.079);
      companion.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), pupilMat);
      pupil.position.set(x, 0.01, 0.089);
      companion.add(pupil);
      companionEyes.push(pupil);
    }
    scene.add(companion);

    // 2. Left Station: Desk Workstation, Monitor, Warm Lamp & Leather Notebook
    const workstationGroup = new THREE.Group();
    workstationGroup.position.set(-0.75, 0, -2.35);
    workstationGroup.rotation.y = 0.08;

    const deskShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.8),
      new THREE.MeshBasicMaterial({ map: createContactShadow(), transparent: true, depthWrite: false })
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

    const deskMetal = new THREE.MeshStandardMaterial({ color: 0x3e3730, roughness: 0.7, metalness: 0.45 });
    const legGeo = new THREE.CylinderGeometry(0.028, 0.022, 0.76, 12);
    const fallbackDeskParts: THREE.Object3D[] = [deskTop, deskEdge];
    [
      [-0.82, 0.38, -0.36],
      [0.82, 0.38, -0.36],
      [-0.82, 0.38, 0.36],
      [0.82, 0.38, 0.36],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, deskMetal);
      leg.position.set(lx, ly, lz);
      workstationGroup.add(leg);
      fallbackDeskParts.push(leg);
    });
    const drawerBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.63), walnutMat);
    drawerBody.position.set(0.59, 0.63, -0.04);
    workstationGroup.add(drawerBody);
    const drawerPull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.025), brassMat);
    drawerPull.position.set(0.59, 0.65, 0.28);
    workstationGroup.add(drawerPull);
    fallbackDeskParts.push(drawerBody, drawerPull);

    const monitorStand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.25), deskMetal);
    monitorStand.position.set(-0.12, 0.84, -0.18);
    workstationGroup.add(monitorStand);

    const monitorBezel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.24), deskMetal);
    monitorBezel.position.set(-0.12, 1.1, -0.2);
    monitorBezel.userData = { hotspotId: 'workstation' };
    workstationGroup.add(monitorBezel);

    const monitorTex = createMonitorCanvasTexture();
    const monitorScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.36),
      new THREE.MeshBasicMaterial({ map: monitorTex })
    );
    monitorScreen.position.set(-0.12, 1.12, -0.074);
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

    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd69a });
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), lampBulbMat);
    lampBulb.position.set(-0.62, 1.25, -0.1);
    workstationGroup.add(lampBulb);
    const fallbackLampParts: THREE.Object3D[] = [lampBase, lampStem, lampShade, lampBulb];

    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.025, 0.2), carbonMat);
    keyboard.position.set(-0.1, 0.83, 0.16);
    workstationGroup.add(keyboard);
    const keyMat = new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: 0.8 });
    const keyGeometry = new THREE.BoxGeometry(0.036, 0.008, 0.025);
    const keys = new THREE.InstancedMesh(keyGeometry, keyMat, 48);
    const keyTransform = new THREE.Object3D();
    for (let i = 0; i < 48; i++) {
      keyTransform.position.set(-0.37 + (i % 12) * 0.048, 0.848, 0.095 + Math.floor(i / 12) * 0.035);
      keyTransform.updateMatrix();
      keys.setMatrixAt(i, keyTransform.matrix);
    }
    workstationGroup.add(keys);

    const paperMat = new THREE.MeshStandardMaterial({ color: 0xc3b7a3, roughness: 1 });
    for (let i = 0; i < 3; i++) {
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.004, 0.31), paperMat);
      paper.position.set(0.56 + i * 0.008, 0.825 + i * 0.005, -0.12);
      paper.rotation.y = -0.15 + i * 0.08;
      workstationGroup.add(paper);
    }
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 16), ivoryMat);
    mug.position.set(0.66, 0.89, -0.29);
    workstationGroup.add(mug);
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 16, Math.PI), ivoryMat);
    mugHandle.position.set(0.715, 0.9, -0.29);
    mugHandle.rotation.z = -Math.PI / 2;
    workstationGroup.add(mugHandle);

    const notebookGroup = new THREE.Group();
    notebookGroup.position.set(0.52, 0.835, 0.14);
    notebookGroup.rotation.y = -0.22;

    const notebookCover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.038, 0.48), leatherMat);
    notebookCover.userData = { hotspotId: 'notebook' };
    notebookGroup.add(notebookCover);

    const notebookPages = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 0.46), ivoryMat);
    notebookPages.position.set(0.005, 0.024, 0);
    notebookPages.userData = { hotspotId: 'notebook' };
    notebookGroup.add(notebookPages);

    const notebookHinge = new THREE.Group();
    notebookHinge.position.set(-0.18, 0.04, 0);
    const notebookLid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.009, 0.48), leatherMat);
    notebookLid.position.x = 0.18;
    notebookHinge.add(notebookLid);
    const notebookTitle = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.45), notebookDetailMat);
    notebookTitle.rotation.x = -Math.PI / 2;
    notebookTitle.position.set(0.18, 0.005, 0);
    notebookHinge.add(notebookTitle);
    notebookGroup.add(notebookHinge);
    const notebookWriting = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), paperDetailMat);
    notebookWriting.rotation.x = -Math.PI / 2;
    notebookWriting.position.set(0.005, 0.038, 0);
    notebookGroup.add(notebookWriting);
    const goldRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.004, 0.54), brassMat);
    goldRibbon.position.set(0.08, 0.041, 0.025);
    goldRibbon.userData = { hotspotId: 'notebook' };
    notebookGroup.add(goldRibbon);
    notebookGroup.traverse((object) => {
      if (object instanceof THREE.Mesh) object.userData.hotspotId = 'notebook';
    });

    workstationGroup.add(notebookGroup);
    scene.add(workstationGroup);
    // Keep detail props independent of the asynchronously replaced workstation.
    scene.updateMatrixWorld(true);
    detailGroup.attach(notebookGroup);
    const desktopDetails = new THREE.Group();
    desktopDetails.position.copy(workstationGroup.position);
    desktopDetails.rotation.copy(workstationGroup.rotation);
    detailGroup.add(desktopDetails);
    for (let i = 0; i < 4; i++) {
      const report = addDetailBox([0.24, 0.023, 0.3], [0.71, 0.84 + i * 0.025, -0.25], bookMaterials[i], desktopDetails);
      report.rotation.y = -0.12 + i * 0.09;
    }
    addDetailBox([0.09, 0.12, 0.09], [-0.48, 0.89, -0.24], carbonMat, desktopDetails);
    for (let i = 0; i < 5; i++) {
      const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), brassMat);
      pencil.position.set(-0.51 + i * 0.013, 1.01, -0.24);
      pencil.rotation.z = (i - 2) * 0.07;
      desktopDetails.add(pencil);
    }
    for (const x of [-0.67, 0.42]) {
      addDetailBox([0.14, 0.22, 0.13], [x, 0.93, -0.28], carbonMat, desktopDetails);
      const speaker = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), leatherMat);
      speaker.position.set(x, 0.94, -0.212);
      desktopDetails.add(speaker);
    }
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.8, 0.8, -2.6), new THREE.Vector3(-0.65, 0.48, -2.8),
      new THREE.Vector3(-0.6, 0.06, -2.7), new THREE.Vector3(0.15, 0.03, -3.4),
    ]);
    detailGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 24, 0.008, 6, false), leatherMat));
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x392b21, roughness: 1 });
    addDetailBox([1.7, 0.008, 1.35], [-0.75, 0.009, -1.33], rugMat);
    for (const x of [-1.52, 0.02]) addDetailBox([0.025, 0.002, 1.23], [x, 0.014, -1.33], brassMat);
    for (const z of [-1.9, -0.76]) addDetailBox([1.56, 0.002, 0.025], [-0.75, 0.014, z], brassMat);

    // 3. Centre Station: 6 ft Full-Length Floor Mirror + UV Overlay + Brass Switch + Key Hook
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(1.65, 0, -3.52);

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
    const uvInscriptionMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        inscription: { value: uvMirrorTex },
        beamCenter: { value: new THREE.Vector2(-2, -2) },
        revealOpacity: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D inscription;
        uniform vec2 beamCenter;
        uniform float revealOpacity;
        varying vec2 vUv;
        void main() {
          vec4 ink = texture2D(inscription, vUv);
          float distanceToBeam = length((vUv - beamCenter) * vec2(0.94, 1.84));
          float beam = 1.0 - smoothstep(0.35, 0.7, distanceToBeam);
          gl_FragColor = vec4(ink.rgb, ink.a * beam * revealOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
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
    brollGroup.position.set(3.05, 0, -2.35);
    brollGroup.rotation.y = -0.42;

    const pinboardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 0.05), walnutMat);
    pinboardFrame.position.set(0, 1.48, 0);
    pinboardFrame.userData = { hotspotId: 'b-roll' };
    brollGroup.add(pinboardFrame);

    const pinboardBorder = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.18, 0.03), brassMat);
    pinboardBorder.position.set(0, 1.48, -0.01);
    brollGroup.add(pinboardBorder);

    const polaroidArtMat = new THREE.MeshStandardMaterial({ map: createPolaroidTexture(), roughness: 0.85 });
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

    // The rear bay shares the Awakening model's +Z-forward orientation.
    const jeskoBayGroup = new THREE.Group();
    jeskoBayGroup.position.set(0, 0, 7);
    jeskoBayGroup.rotation.y = Math.PI - 0.62;
    scene.add(jeskoBayGroup);

    const bayStudio = new THREE.Group();
    bayStudio.visible = false;
    scene.add(bayStudio);
    const sweepPositions: number[] = [];
    const sweepIndices: number[] = [];
    const sweepProfile: [number, number][] = [[0.008, 0.5], [0.008, 9]];
    for (let i = 1; i <= 20; i++) {
      const angle = i / 20 * Math.PI / 2;
      sweepProfile.push([0.008 + 2 * (1 - Math.cos(angle)), 9 + 2 * Math.sin(angle)]);
    }
    sweepProfile.push([7, 11]);
    sweepProfile.forEach(([y, z], index) => {
      sweepPositions.push(-12, y, z, 12, y, z);
      if (index > 0) {
        const n = index * 2;
        sweepIndices.push(n - 2, n, n - 1, n - 1, n, n + 1);
      }
    });
    const sweepGeometry = new THREE.BufferGeometry();
    sweepGeometry.setAttribute('position', new THREE.Float32BufferAttribute(sweepPositions, 3));
    sweepGeometry.setIndex(sweepIndices);
    sweepGeometry.computeVertexNormals();
    const sweepMaterial = new THREE.MeshStandardMaterial({
      color: 0x101215, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide,
    });
    bayStudio.add(new THREE.Mesh(sweepGeometry, sweepMaterial));

    // A soft contact gradient anchors the tyres without a bright display plinth.
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = contactCanvas.height = 128;
    const contactContext = contactCanvas.getContext('2d')!;
    const contactGradient = contactContext.createRadialGradient(64, 64, 12, 64, 64, 64);
    contactGradient.addColorStop(0, 'rgba(0,0,0,0.8)');
    contactGradient.addColorStop(1, 'rgba(0,0,0,0)');
    contactContext.fillStyle = contactGradient;
    contactContext.fillRect(0, 0, 128, 128);
    const contactTexture = new THREE.CanvasTexture(contactCanvas);
    const contactMaterial = new THREE.MeshBasicMaterial({
      map: contactTexture, transparent: true, depthWrite: false, opacity: 0.85,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.3), contactMaterial);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.014;
    jeskoBayGroup.add(contactShadow);

    let bayRig: Awaited<ReturnType<typeof import('../utils/jeskoModelLoader').createJeskoRiggedInstance>> | null = null;
    let bayLoadId = 0;
    let bayTextureRaf = 0;
    loadBayRef.current = async () => {
      if (bayRig) return;
      const loadId = ++bayLoadId;
      const { createJeskoRiggedInstance } = await import('../utils/jeskoModelLoader');
      const rigged = await createJeskoRiggedInstance(undefined, false);
      if (disposed || loadId !== bayLoadId || stateRef.current.sceneState !== 'key-transition') return;
      bayRig = rigged;
      // Keep the loader's X/Z centering rather than replacing its normalized pose.
      rigged.root.position.y += 0.018;
      rigged.setLightingState({ mode: 'off', headlightIntensity: 0.08, drlIntensity: 0.3, taillightIntensity: 0.08 });
      jeskoBayGroup.add(rigged.root);
      requestRenderRef.current?.();
      if (isSoftwareGl || reducedMotion) {
        const textures = new Set<THREE.Texture>();
        rigged.root.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => Object.values(material).forEach((value) => {
            if (value instanceof THREE.Texture) textures.add(value);
          }));
        });
        // TextureLoader finishes after the FBX promise; static renderers still need
        // a final upload frame. Bound retries so a failed texture cannot keep a loop alive.
        const textureDeadline = performance.now() + 8000;
        const settleTextures = () => {
          if (disposed || stateRef.current.sceneState !== 'key-transition') return;
          requestRenderRef.current?.();
          const pending = [...textures].some((texture) => !texture.image ||
            (texture.image instanceof HTMLImageElement && !texture.image.complete));
          if (pending && performance.now() < textureDeadline) {
            bayTextureRaf = window.requestAnimationFrame(settleTextures);
          }
        };
        settleTextures();
      }
    };

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xe9d5b9, 0x070605, 0.008);
    scene.add(hemiLight);

    const warmDeskLight = new THREE.PointLight(0xffcb8b, 0.22, 1.25, 2);
    warmDeskLight.position.set(-1.4, 1.45, -2.35);
    scene.add(warmDeskLight);

    const monitorGlow = new THREE.PointLight(0x9aca8f, 0.1, 0.65, 2);
    monitorGlow.position.set(-0.83, 1.13, -2.37);
    scene.add(monitorGlow);

    const uvBlackLight = new THREE.SpotLight(0x7b2fff, 0, 8, 0.32, 0.65, 2);
    uvBlackLight.position.set(-0.75, 2.85, -0.7);
    scene.add(uvBlackLight);

    const bayLightTarget = new THREE.Object3D();
    bayLightTarget.position.set(0, 0.65, 7);
    bayStudio.add(bayLightTarget);
    const bayKey = new THREE.DirectionalLight(0xfff5e8, 1.2);
    bayKey.position.set(3.4, 5.5, 3);
    const bayFill = new THREE.DirectionalLight(0xdce7f3, 0.3);
    bayFill.position.set(-4, 2, 5);
    const bayRim = new THREE.SpotLight(0xe4eaf3, 22, 14, 0.7, 0.8, 2);
    bayRim.position.set(-2.5, 3.8, 9);
    [bayKey, bayFill, bayRim].forEach((light) => {
      light.target = bayLightTarget;
      bayStudio.add(light);
    });

    const wallSpot = new THREE.SpotLight(0xffe6c6, 80, 8, 0.32, 0.65, 2);
    wallSpot.position.set(-0.75, 2.85, -0.7);
    wallSpot.target.position.set(-0.75, 1.45, -3.7);
    uvBlackLight.target = wallSpot.target;
    wallSpot.castShadow = renderer.shadowMap.enabled;
    wallSpot.shadow.mapSize.set(1024, 1024);
    wallSpot.shadow.bias = -0.00015;
    wallSpot.shadow.normalBias = 0.015;
    wallSpot.shadow.camera.near = 0.1;
    wallSpot.shadow.camera.far = 8;
    scene.add(wallSpot, wallSpot.target);
    const setRoomShadows = (root: THREE.Object3D) => root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    [roomGroup, detailGroup, shelfGroup, workstationGroup, mirrorGroup, brollGroup, companion].forEach(setRoomShadows);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let interactables: THREE.Object3D[] = [
      monitorBezel,
      monitorScreen,
      notebookCover,
      notebookPages,
      notebookLid,
      notebookTitle,
      notebookWriting,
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
    const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 3.7);
    const pointerOnWall = new THREE.Vector3(-0.75, 1.45, -3.7);
    const targetOnWall = pointerOnWall.clone();
    targetOnWall.set(-0.65, 2.1, -3.7);
    const eyeTarget = new THREE.Vector2();
    const keyWorldPosition = new THREE.Vector3();
    const beamLocalPosition = new THREE.Vector3();
    focusUvClueRef.current = () => {
      keyGroup.getWorldPosition(keyWorldPosition);
      targetOnWall.set(keyWorldPosition.x, keyWorldPosition.y, -3.7);
      requestRenderRef.current?.();
    };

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
      if (e.pointerType === 'touch') onPointerMove(e);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging && e.target instanceof Element && e.target.closest('button, a, input, select, textarea')) return;
      eyeTarget.set(
        THREE.MathUtils.clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1),
        THREE.MathUtils.clamp(1 - (e.clientY / window.innerHeight) * 2, -1, 1)
      );
      if (stateRef.current.sceneState === 'garage-lights-on' || stateRef.current.sceneState === 'garage-uv') {
        const rect = canvasEl.getBoundingClientRect();
        pointerNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(wallPlane, pointerOnWall)) {
          targetOnWall.set(
            THREE.MathUtils.clamp(pointerOnWall.x, -4.3, 4.3),
            THREE.MathUtils.clamp(pointerOnWall.y, 0.3, 3.5),
            -3.7
          );
          if (stateRef.current.sceneState === 'garage-uv' && !useGarageStore.getState().uvClueRevealed) {
            keyGroup.getWorldPosition(keyWorldPosition);
            if (Math.hypot(targetOnWall.x - keyWorldPosition.x, targetOnWall.y - keyWorldPosition.y) < 0.65) {
              useGarageStore.getState().revealUvClue();
            }
          }
          if (isSoftwareGl || reducedMotion) requestRenderRef.current?.();
        }
      }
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
    const cameraTargetPosition = new THREE.Vector3();
    const scratchWorldPos = new THREE.Vector3();
    let currentYaw = 0;
    let currentPitch = 0;
    let currentFov = 54;
    let prevTime = performance.now();
    let rafId = 0;
    let disposed = false;
    let workstationModel: THREE.Group | null = null;
    let detailedDesk: THREE.Group | null = null;
    let detailedLamp: THREE.Group | null = null;
    let detailedShelf: THREE.Group | null = null;
    let modelBulb: THREE.Object3D | null = null;
    const detailedLampEmitters = new Set<THREE.MeshStandardMaterial>();

    const hideGeneratedDesk = (model: THREE.Group) => {
      model.traverse((object) => {
        if (/^(desktop|desktop_front_edge|desk_leg|side_brace|rear_brace|drawer_cabinet|drawer_front|drawer_pull)(_\d+)?$/.test(object.name)) {
          object.visible = false;
        }
      });
    };
    const hideGeneratedLamp = (model: THREE.Group) => {
      model.traverse((object) => {
        if (/^lamp_(foot|lower_arm|upper_arm|joint|shade|bulb)(_\d+)?$/.test(object.name)) object.visible = false;
      });
    };
    const disposeDetailedDesk = (model: THREE.Group) => {
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.map?.dispose();
              material.normalMap?.dispose();
              material.roughnessMap?.dispose();
              material.metalnessMap?.dispose();
            }
            material.dispose();
          });
        }
      });
    };

    setDeskModelError(false);
    setDetailModelError(false);
    new GLTFLoader().load('/models/garage/polyhaven-wooden-bookshelf-worn/wooden_bookshelf_worn_1k.gltf', (gltf) => {
      if (disposed) {
        disposeDetailedDesk(gltf.scene);
        return;
      }
      detailedShelf = gltf.scene;
      detailedShelf.position.copy(shelfGroup.position);
      detailedShelf.scale.set(0.8, 1.1, 0.65);
      setRoomShadows(detailedShelf);
      fallbackShelfParts.forEach((part) => { part.visible = false; });
      scene.add(detailedShelf);
      requestRenderRef.current?.();
    }, undefined, (error) => {
      console.error('Unable to load the detailed shelf:', error);
      if (!disposed) setDetailModelError(true);
    });
    new GLTFLoader().load('/models/garage/polyhaven-desk-lamp-arm-01/desk_lamp_arm_01_1k.gltf', (gltf) => {
      if (disposed) {
        disposeDetailedDesk(gltf.scene);
        return;
      }
      detailedLamp = gltf.scene;
      setRoomShadows(detailedLamp);
      detailedLamp.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material instanceof THREE.MeshStandardMaterial && material.name === 'desk_lamp_arm_01_light') {
            detailedLampEmitters.add(material);
          }
        });
      });
      const lampMount = new THREE.Group();
      lampMount.position.copy(workstationGroup.position);
      lampMount.rotation.copy(workstationGroup.rotation);
      detailedLamp.position.set(-0.74, 0.885, -0.16);
      detailedLamp.scale.setScalar(0.65);
      lampMount.add(detailedLamp);
      fallbackLampParts.forEach((part) => { part.visible = false; });
      if (workstationModel) hideGeneratedLamp(workstationModel);
      scene.add(lampMount);
      requestRenderRef.current?.();
    }, undefined, (error) => {
      console.error('Unable to load the detailed lamp:', error);
      if (!disposed) setDetailModelError(true);
    });
    new GLTFLoader().load('/models/garage/polyhaven-metal-office-desk/metal_office_desk_1k.gltf', (gltf) => {
      if (disposed) {
        disposeDetailedDesk(gltf.scene);
        return;
      }
      detailedDesk = gltf.scene;
      setRoomShadows(detailedDesk);
      detailedDesk.position.copy(workstationGroup.position);
      detailedDesk.rotation.copy(workstationGroup.rotation);
      detailedDesk.scale.y = 1.045;
      fallbackDeskParts.forEach((part) => { part.visible = false; });
      if (workstationModel) hideGeneratedDesk(workstationModel);
      scene.add(detailedDesk);
      requestRenderRef.current?.();
    }, undefined, (error) => {
      console.error('Unable to load the detailed desk model:', error);
      if (!disposed) setDeskModelError(true);
    });

    setRoomModelError(false);
    new GLTFLoader().load('/models/garage/workstation.glb', (gltf) => {
      if (disposed) {
        gltf.scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => material.dispose());
          }
        });
        return;
      }
      workstationModel = gltf.scene;
      setRoomShadows(workstationModel);
      workstationModel.position.copy(workstationGroup.position);
      workstationModel.rotation.copy(workstationGroup.rotation);
      if (detailedDesk) hideGeneratedDesk(workstationModel);
      if (detailedLamp) hideGeneratedLamp(workstationModel);
      workstationModel.traverse((object) => {
        if (object.name === 'monitor_screen' && object instanceof THREE.Mesh) {
          object.material = new THREE.MeshBasicMaterial({ map: monitorTex });
          object.userData.hotspotId = 'workstation';
          interactables.push(object);
        }
        if (object.name === 'monitor_frame') {
          object.userData.hotspotId = 'workstation';
          interactables.push(object);
        }
        if (object.name === 'notebook_cover' || object.name === 'notebook_pages') {
          object.visible = false;
        }
        if (object.name === 'lamp_bulb') modelBulb = object;
      });
      const oldDeskTargets = new Set<THREE.Object3D>([monitorBezel, monitorScreen]);
      interactables = interactables.filter((object) => !oldDeskTargets.has(object));
      scene.updateMatrixWorld(true);
      scene.attach(deskShadow);
      scene.remove(workstationGroup);
      scene.add(workstationModel);
      requestRenderRef.current?.();
    }, undefined, (error) => {
      console.error('Unable to load the workstation model:', error);
      if (!disposed) setRoomModelError(true);
    });

    let previousSceneState: GarageSceneState | null = null;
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
      const targetWarmIntensity = activeLight === 'on' ? 0.22 : 0;
      const targetUvIntensity = activeLight === 'uv' ? 14 : 0;
      const targetUvOpacity = activeLight === 'uv' ? 0.94 : 0;
      const inBay = activeState === 'key-transition';
      if (previousSceneState !== activeState) {
        if (activeState === 'notebook') targetOnWall.set(-0.24, 0.88, -2.17);
        else if (activeState === 'workstation' || activeState === 'case-study') targetOnWall.set(-0.83, 1.12, -2.44);
        else if (activeState === 'b-roll') targetOnWall.set(3.05, 1.48, -2.35);
        else if (activeState === 'garage-lights-on') targetOnWall.set(-0.65, 2.1, -3.7);
        previousSceneState = activeState;
      }
      wallSpot.target.position.lerp(targetOnWall, damp);
      wallSpot.intensity = THREE.MathUtils.lerp(wallSpot.intensity, activeLight === 'on' ? 80 : 0, damp);
      notebookHinge.rotation.z = THREE.MathUtils.lerp(notebookHinge.rotation.z, activeState === 'notebook' ? 2.65 : 0, damp);
      lampBulb.visible = !detailedLamp && activeLight === 'on';
      if (modelBulb) modelBulb.visible = !detailedLamp && activeLight === 'on';
      detailedLampEmitters.forEach((material) => {
        material.emissiveIntensity = THREE.MathUtils.lerp(material.emissiveIntensity, activeLight === 'on' ? 1 : 0, damp);
      });
      keyGroup.getWorldPosition(keyWorldPosition);
      keyGroup.visible = activeState === 'garage-uv' &&
        Math.hypot(wallSpot.target.position.x - keyWorldPosition.x, wallSpot.target.position.y - keyWorldPosition.y) < 0.75;

      warmDeskLight.intensity = THREE.MathUtils.lerp(warmDeskLight.intensity, targetWarmIntensity, damp);
      uvBlackLight.intensity = THREE.MathUtils.lerp(uvBlackLight.intensity, targetUvIntensity, damp);
      beamLocalPosition.copy(wallSpot.target.position);
      uvInscriptionPlane.worldToLocal(beamLocalPosition);
      uvInscriptionMat.uniforms.beamCenter.value.set(beamLocalPosition.x / 0.94 + 0.5, beamLocalPosition.y / 1.84 + 0.5);
      uvInscriptionMat.uniforms.revealOpacity.value = THREE.MathUtils.lerp(uvInscriptionMat.uniforms.revealOpacity.value, targetUvOpacity, damp);

      if (!isSoftwareGl && !reducedMotion) {
        keyGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.05;
        butterfly.position.y = 2.63 + Math.sin(elapsed * 0.8) * 0.025;
        butterflyWings.forEach((wing, index) => {
          wing.rotation.y = (index === 0 ? 1 : -1) * Math.sin(elapsed * 5) * 0.6;
        });
      }
      companionEyes.forEach((eye, index) => {
        eye.position.x = (index === 0 ? -0.048 : 0.048) + eyeTarget.x * 0.009;
        eye.position.y = 0.01 + eyeTarget.y * 0.008;
      });

      const pose = getCameraPoseForState(activeState);
      if (activeState === 'workstation' || activeState === 'case-study') {
        cameraTargetPosition.set(-0.75, 1.48, -0.45);
      } else if (activeState === 'notebook') {
        cameraTargetPosition.set(-0.35, 1.42, -0.5);
      } else {
        cameraTargetPosition.set(inBay && camera.aspect > 2 ? 1.5 : 0, 1.58, 1.15);
      }
      camera.position.lerp(cameraTargetPosition, damp);
      const swayYaw = inBay || isSoftwareGl || reducedMotion ? 0 : Math.sin(elapsed * 0.65) * 0.012;
      const swayPitch = inBay || isSoftwareGl || reducedMotion ? 0 : Math.cos(elapsed * 0.5) * 0.008;
      const desiredYaw = pose.yaw + yawOff + swayYaw;
      const desiredPitch = pose.pitch + pitchOff + swayPitch;
      const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(22)) / camera.aspect));
      const desiredFov = inBay
        ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(pose.fov / 2)) * Math.max(1, 1.22 / camera.aspect)))
        : Math.max(pose.fov, Math.min(86, portraitFov));

      currentYaw = THREE.MathUtils.lerp(currentYaw, desiredYaw, damp);
      currentPitch = THREE.MathUtils.lerp(currentPitch, desiredPitch, damp);
      currentFov = THREE.MathUtils.lerp(currentFov, desiredFov, damp);

      const facingBay = Math.cos(currentYaw) < 0;
      bayStudio.visible = inBay || facingBay;
      jeskoBayGroup.visible = inBay || facingBay;
      roomGroup.visible = !inBay || !facingBay;
      scene.environmentIntensity = bayStudio.visible ? 0.24 : activeLight === 'on' ? 0.008 : 0.002;
      hemiLight.intensity = activeLight === 'on' ? 0.008 : 0.002;
      detailGroup.visible = !inBay || !facingBay;
      scene.fog = bayStudio.visible ? null : garageFog;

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

    if (isSoftwareGl || reducedMotion) {
      requestRenderRef.current = () => renderSingleFrame(true);
      renderSingleFrame(true);
    } else {
      const hardwareLoop = () => {
        if (disposed) return;
        if (!document.hidden && stateRef.current.sceneState !== 'preloader') {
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
      loadBayRef.current = null;
      focusUvClueRef.current = null;
      requestRenderRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(bayTextureRaf);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      workstationModel?.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      if (detailedDesk) disposeDetailedDesk(detailedDesk);
      if (detailedShelf) disposeDetailedDesk(detailedShelf);
      if (detailedLamp) disposeDetailedDesk(detailedLamp);
      const detailGeometries = new Set<THREE.BufferGeometry>();
      const detailMaterials = new Set<THREE.Material>();
      [detailGroup, shelfGroup, noticeBoard].forEach((group) => group.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        detailGeometries.add(object.geometry);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => detailMaterials.add(material));
      }));
      detailGeometries.forEach((geometry) => geometry.dispose());
      detailMaterials.forEach((material) => material.dispose());
      paperTexture.dispose();
      notebookTexture.dispose();
      wallSpot.shadow.dispose();
      companionBody.geometry.dispose();
      companionEyes.forEach((eye) => eye.geometry.dispose());
      companion.children.forEach((object) => {
        if (object instanceof THREE.Mesh && !companionEyes.includes(object) && object !== companionBody) object.geometry.dispose();
      });
      eyeWhiteMat.dispose();
      pupilMat.dispose();
      lettering.geometry.dispose();
      letteringMaterial.dispose();
      letteringTexture.dispose();
      uvInscriptionMat.dispose();
      uvMirrorTex.dispose();
      pendantCable.geometry.dispose();
      pendantShade.geometry.dispose();
      sweepGeometry.dispose();
      sweepMaterial.dispose();
      contactShadow.geometry.dispose();
      contactMaterial.dispose();
      contactTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [quality, setCameraLookOffset]);

  useEffect(() => {
    if (sceneState !== 'key-transition' || quality === 'lite' || webglError) return;
    const loadBay = loadBayRef.current;
    if (!loadBay) return;
    let cancelled = false;
    setBayStatus('loading');
    loadBay().then(() => {
      if (!cancelled) setBayStatus('ready');
    }).catch((error: unknown) => {
      console.error('Unable to load the garage car:', error);
      if (!cancelled) setBayStatus('error');
    });
    return () => { cancelled = true; };
  }, [sceneState, quality, webglError, bayAttempt]);

  useEffect(() => {
    if (sceneState === 'key-transition') bayPanelRef.current?.focus({ preventScroll: true });
  }, [sceneState]);

  const bayPanel = sceneState === 'key-transition' && (
    <section ref={bayPanelRef} tabIndex={-1} aria-label="Hidden garage bay" className="absolute z-10 garage-panel garage-bay-panel">
      {quality === 'lite' || webglError ? (
        <p className="text-sm text-[#EDE6D8]">The garage preview is unavailable in this graphics mode.</p>
      ) : bayStatus === 'loading' ? (
        <p role="status" className="text-sm text-[#EDE6D8]">Turning around · loading the hidden bay…</p>
      ) : bayStatus === 'error' ? (
        <p role="alert" className="text-sm text-[#EDE6D8]">The car could not be loaded. Check your connection and try again.</p>
      ) : (
        <p className="text-sm text-[#EDE6D8]">Koenigsegg Jesko Attack</p>
      )}
      <div className="mt-3 flex justify-center gap-2">
        {bayStatus === 'error' && quality !== 'lite' && !webglError && (
          <button type="button" className="gold-hairline-btn px-4 py-2" onClick={() => setBayAttempt((attempt) => attempt + 1)}>Retry</button>
        )}
        {(bayStatus === 'ready' || quality === 'lite' || webglError) && (
          <button type="button" className="gold-hairline-btn px-4 py-2" onClick={() => setSceneState('jesko-reveal')}>Explore the Jesko</button>
        )}
        <button type="button" className="gold-hairline-btn px-4 py-2" onClick={() => useGarageStore.getState().returnToGarage()}>Return to desk</button>
      </div>
    </section>
  );

  if (quality === 'lite' || webglError) {
    return (
      <div
        data-testid="garage-lite-scene"
        className={`garage-lite-scene garage-lite-scene--${lightMode}`}
      >
        <div className="garage-lite-art" aria-hidden="true">
          <svg viewBox="0 0 1000 650" preserveAspectRatio="xMidYMid meet">
            <defs>
              <radialGradient id="lite-wall-glow">
                <stop offset="0" stopColor="#c3a47d" stopOpacity=".72" />
                <stop offset=".48" stopColor="#74563d" stopOpacity=".42" />
                <stop offset="1" stopColor="#100d0b" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="lite-floor" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#211b17" /><stop offset="1" stopColor="#070605" />
              </linearGradient>
            </defs>
            <path fill="#14100d" d="M75 30H925V480H75z" />
            <ellipse className="garage-lite-glow" cx="500" cy="262" rx="340" ry="285" fill="url(#lite-wall-glow)" />
            <path fill="url(#lite-floor)" d="M75 480H925L1000 650H0z" />
            <path stroke="#30261f" strokeWidth="9" d="M75 140H925" />
            <path stroke="#12100e" strokeWidth="3" d="M500 30V105" />
            <circle cx="500" cy="116" r="22" fill="#12100e" />
            <text x="500" y="252" textAnchor="middle" fill="#352a22" fontFamily="sans-serif" fontSize="75" fontWeight="700" letterSpacing="7">VIGNESH</text>
            <text x="500" y="280" textAnchor="middle" fill="#59483a" fontFamily="monospace" fontSize="11" letterSpacing="3">ENGINEERING / EXPLORATION</text>
            <path fill="#181411" stroke="#382d23" strokeWidth="8" d="M160 300h125v180H160z M170 355h105 M170 410h105" />
            <path fill="#443528" d="M177 317h12v36h-12z M192 309h15v44h-15z M210 320h11v33h-11z" />
            <path fill="#1a1512" stroke="#443225" strokeWidth="5" d="M326 443h352v20H326z M345 462h19v110h-19z M640 462h19v110h-19z" />
            <path fill="#141311" stroke="#675445" strokeWidth="7" d="M424 344h151v91H424z" />
            <path fill="#263128" d="M435 354h129v70H435z" />
            <path stroke="#78927c" opacity=".6" strokeWidth="2" d="M447 370h38 M447 380h64 M447 390h51" />
            <path fill="#29221b" d="M488 435h23v8h-23z M390 437h67v5h-67z" />
            <path fill="#554330" d="M365 435l10-65h5l10 65z" />
            <path fill="#b09a78" d="M360 371l17-19 18 19z" />
            <path fill="#121110" stroke="#302822" strokeWidth="5" d="M452 464h97v115h-97z" />
            <path fill="#181411" stroke="#584838" strokeWidth="6" d="M727 285h115v194H727z" />
          </svg>
        </div>
        {isGarageRoomState(sceneState) && <div className="garage-lite-actions" aria-label="Explore the garage">
          {HOTSPOT_ANCHORS.filter((spot) => spot.id !== 'key-transition' || (sceneState === 'garage-uv' && uvClueRevealed)).map((spot) => (
            <button
              key={spot.id}
              type="button"
              data-testid={`hotspot-${spot.id}`}
              onClick={() => handleHotspotAction(spot.id)}
              className="garage-lite-action"
            >
              <span className="garage-hotspot-dot" aria-hidden="true" />
              {spot.label}
            </button>
          ))}
        </div>}
        {bayPanel}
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
      {roomModelError && <p role="alert" className="absolute left-4 top-20 z-10 garage-panel p-3 text-xs">The workstation model could not be loaded. Showing a simplified room.</p>}
      {deskModelError && !roomModelError && <p role="alert" className="absolute left-4 top-20 z-10 garage-panel p-3 text-xs">The detailed desk could not be loaded. Showing the simplified desk.</p>}
      {detailModelError && !roomModelError && !deskModelError && <p role="alert" className="absolute left-4 top-20 z-10 garage-panel p-3 text-xs">Some room details could not be loaded. Showing simplified details.</p>}

      <div
        className={`pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-200 ${
          sceneState === 'garage-lights-on' || sceneState === 'garage-lights-off' || sceneState === 'garage-uv'
            ? 'opacity-100'
            : 'opacity-0 invisible'
        }`}
      >
        {HOTSPOT_ANCHORS.filter((spot) => spot.id !== 'key-transition' || (sceneState === 'garage-uv' && uvClueRevealed)).map((spot) => (
          <button
            key={spot.id}
            ref={(el) => {
              hotspotDomRefs.current[spot.id] = el;
            }}
            type="button"
            data-testid={`hotspot-${spot.id}`}
            onClick={() => handleHotspotAction(spot.id)}
            className="garage-hotspot absolute top-0 left-0 cursor-pointer"
            style={{ opacity: 0 }}
          >
            <span className="garage-hotspot-dot" aria-hidden="true" />
            <span>{spot.label}</span>
          </button>
        ))}
      </div>
      {bayPanel}
    </div>
  );
};
