import { create } from 'zustand';
import { QualityTier } from '../theme/theme';
import { SITE_CONTENT } from '../content/content';
import { detectDevicePerformance } from '../utils/quality';

export type GarageSceneState =
  | 'preloader'
  | 'garage-lights-on'
  | 'garage-lights-off'
  | 'garage-uv'
  | 'key-transition'
  | 'jesko-reveal'
  | 'jesko-chapter-1'
  | 'jesko-chapter-2'
  | 'jesko-chapter-3'
  | 'jesko-chapter-4'
  | 'jesko-chapter-5'
  | 'jesko-chapter-6'
  | 'jesko-chapter-7'
  | 'jesko-chapter-8'
  | 'jesko-chapter-9'
  | 'jesko-chapter-10'
  | 'workstation'
  | 'case-study'
  | 'notebook'
  | 'b-roll'
  | 'resume-overlay';

export type GarageLightMode = 'on' | 'off' | 'uv';
export type GarageRoomState = 'garage-lights-on' | 'garage-lights-off' | 'garage-uv';

export interface CameraTargetPose {
  yaw: number;   // radians: 0 is facing the 6ft mirror, + is left (workstation), - is right (b-roll), Math.PI is 180 deg behind (Jesko)
  pitch: number; // radians
  fov: number;
}

/**
 * Pure helper mapping any scene state to its canonical first-person camera look pose.
 */
export function getCameraPoseForState(state: GarageSceneState): CameraTargetPose {
  switch (state) {
    case 'workstation':
    case 'case-study':
      return { yaw: 0.16, pitch: -0.05, fov: 46 };
    case 'notebook':
      return { yaw: 0.1, pitch: -0.16, fov: 44 };
    case 'b-roll':
      return { yaw: -0.62, pitch: 0.02, fov: 46 };
    case 'key-transition':
      return { yaw: Math.PI, pitch: -0.21, fov: 42 };
    case 'jesko-reveal':
    case 'jesko-chapter-1':
    case 'jesko-chapter-2':
    case 'jesko-chapter-3':
    case 'jesko-chapter-4':
    case 'jesko-chapter-5':
    case 'jesko-chapter-6':
    case 'jesko-chapter-7':
    case 'jesko-chapter-8':
    case 'jesko-chapter-9':
    case 'jesko-chapter-10':
      return { yaw: Math.PI, pitch: -0.04, fov: 48 };
    case 'garage-lights-off':
    case 'garage-uv':
    case 'garage-lights-on':
    default:
      return { yaw: 0.12, pitch: -0.04, fov: 58 };
  }
}

/**
 * Pure helper cycling the garage lighting state:
 * garage-lights-on -> garage-lights-off -> garage-uv -> garage-lights-on
 */
export function getNextLightingState(current: GarageSceneState): {
  nextState: GarageRoomState;
  nextLightMode: GarageLightMode;
} {
  if (current === 'garage-lights-on') {
    return { nextState: 'garage-lights-off', nextLightMode: 'off' };
  }
  if (current === 'garage-lights-off') {
    return { nextState: 'garage-uv', nextLightMode: 'uv' };
  }
  return { nextState: 'garage-lights-on', nextLightMode: 'on' };
}

/**
 * Pure helper determining whether a state is one of the open first-person garage room states
 */
export function isGarageRoomState(state: GarageSceneState): state is GarageRoomState {
  return (
    state === 'garage-lights-on' ||
    state === 'garage-lights-off' ||
    state === 'garage-uv'
  );
}

export interface GarageStore {
  sceneState: GarageSceneState;
  lastGarageLightState: GarageRoomState;
  lightMode: GarageLightMode;
  uvClueRevealed: boolean;
  quality: QualityTier;
  isSoftwareGl: boolean;
  soundEnabled: boolean;
  audioUnlocked: boolean;
  loadProgress: number;
  menuOpen: boolean;
  resumeOpen: boolean;
  activeCaseStudySlug: string;
  activeTimelineDotId: number;
  activeBRollId: string;
  activeJeskoChapter: number;
  gyroEnabled: boolean;
  cameraYawOffset: number;
  cameraPitchOffset: number;

  // Actions
  setLoadProgress: (progress: number) => void;
  enterGarage: (withSound: boolean) => void;
  setSceneState: (next: GarageSceneState) => void;
  setLightMode: (mode: GarageLightMode) => void;
  cycleLights: () => GarageLightMode;
  revealUvClue: () => void;
  returnToGarage: () => void;
  setQuality: (tier: QualityTier) => void;
  cycleQuality: () => QualityTier;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => boolean;
  setMenuOpen: (open: boolean) => void;
  setResumeOpen: (open: boolean) => void;
  openCaseStudy: (slug: string) => void;
  setActiveCaseStudy: (slug: string) => void;
  setActiveTimelineDot: (id: number) => void;
  setActiveBRoll: (id: string) => void;
  setActiveJeskoChapter: (chapterIndex: number) => void;
  setGyroEnabled: (enabled: boolean) => void;
  setCameraLookOffset: (yawOffset: number, pitchOffset: number) => void;
}

const initialPerf = detectDevicePerformance();

function getInitialSceneState(): GarageSceneState {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const sceneParam = params.get('scene');
    const chapterParam = params.get('chapter');
    if (sceneParam === 'garage') {
      return 'garage-lights-on';
    }
    if (sceneParam === 'preloader') {
      return 'preloader';
    }
    if (sceneParam === 'jesko' || chapterParam) {
      const ch = Math.max(1, Math.min(10, Number(chapterParam) || 1));
      return `jesko-chapter-${ch}` as GarageSceneState;
    }
    if (params.get('autostart') === '1' || params.get('skipPreloader') === '1') {
      return 'garage-lights-on';
    }
  }
  return 'garage-lights-on';
}

function getInitialJeskoChapter(): number {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const chapterParam = params.get('chapter');
    if (chapterParam) {
      return Math.max(1, Math.min(10, Number(chapterParam) || 1));
    }
  }
  return 1;
}

export const useGarageStore = create<GarageStore>((set, get) => ({
  sceneState: getInitialSceneState(),
  lastGarageLightState: 'garage-lights-on',
  lightMode: 'on',
  uvClueRevealed: false,
  quality: initialPerf.recommendedTier,
  isSoftwareGl: initialPerf.isSoftwareGl,
  soundEnabled: false,
  audioUnlocked: false,
  loadProgress: 0,
  menuOpen: false,
  resumeOpen: false,
  activeCaseStudySlug: SITE_CONTENT.caseStudies[0].slug,
  activeTimelineDotId: SITE_CONTENT.timelineDots[12].id, // VERO milestone default
  activeBRollId: SITE_CONTENT.bRollItems[0].id,
  activeJeskoChapter: getInitialJeskoChapter(),
  gyroEnabled: false,
  cameraYawOffset: 0,
  cameraPitchOffset: 0,

  setLoadProgress: (progress) =>
    set({ loadProgress: Math.max(0, Math.min(100, Math.round(progress))) }),

  enterGarage: (withSound) =>
    set({
      sceneState: 'garage-lights-on',
      lastGarageLightState: 'garage-lights-on',
      lightMode: 'on',
      uvClueRevealed: false,
      soundEnabled: withSound,
      audioUnlocked: true,
      loadProgress: 100,
      cameraYawOffset: 0,
      cameraPitchOffset: 0,
    }),

  setSceneState: (next) =>
    set((state) => {
      if (next === 'resume-overlay') {
        return {
          resumeOpen: true,
          menuOpen: false,
        };
      }
      const updatedLightState =
        next === 'garage-lights-on' || next === 'garage-lights-off' || next === 'garage-uv'
          ? next
          : state.lastGarageLightState;
      const updatedLightMode: GarageLightMode =
        updatedLightState === 'garage-lights-off'
          ? 'off'
          : updatedLightState === 'garage-uv'
            ? 'uv'
            : 'on';

      return {
        sceneState: next,
        lastGarageLightState: updatedLightState,
        lightMode: updatedLightMode,
        uvClueRevealed: updatedLightMode === 'uv' ? state.uvClueRevealed : false,
        menuOpen: false,
        resumeOpen: false,
        cameraYawOffset: 0,
        cameraPitchOffset: 0,
      };
    }),

  setLightMode: (mode) =>
    set((state) => {
      const nextState: GarageRoomState = mode === 'on' ? 'garage-lights-on' : mode === 'off' ? 'garage-lights-off' : 'garage-uv';
      return {
        sceneState: isGarageRoomState(state.sceneState) ? nextState : state.sceneState,
        lastGarageLightState: nextState,
        lightMode: mode,
        uvClueRevealed: mode === 'uv' ? state.uvClueRevealed : false,
      };
    }),

  cycleLights: () => {
    const { nextLightMode } = getNextLightingState(get().lastGarageLightState);
    get().setLightMode(nextLightMode);
    return nextLightMode;
  },

  revealUvClue: () => {
    if (get().sceneState === 'garage-uv') set({ uvClueRevealed: true });
  },

  returnToGarage: () =>
    set((state) => ({
      sceneState: state.lastGarageLightState,
      menuOpen: false,
      resumeOpen: false,
      cameraYawOffset: 0,
      cameraPitchOffset: 0,
    })),

  setQuality: (tier) => set({ quality: tier }),

  cycleQuality: () => {
    const order: QualityTier[] = ['high', 'balanced', 'lite'];
    const current = get().quality;
    const next = order[(order.indexOf(current) + 1) % order.length];
    set({ quality: next });
    return next;
  },

  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    return next;
  },

  setMenuOpen: (open) => set({ menuOpen: open }),

  setResumeOpen: (open) => set({ resumeOpen: open }),

  openCaseStudy: (slug) =>
    set({
      activeCaseStudySlug: slug,
      sceneState: 'case-study',
      menuOpen: false,
    }),

  setActiveCaseStudy: (slug) => set({ activeCaseStudySlug: slug }),

  setActiveTimelineDot: (id) => set({ activeTimelineDotId: id }),

  setActiveBRoll: (id) => set({ activeBRollId: id }),

  setActiveJeskoChapter: (chapterIndex) => {
    const clamped = Math.max(1, Math.min(10, chapterIndex));
    const chapterState = `jesko-chapter-${clamped}` as GarageSceneState;
    set({
      activeJeskoChapter: clamped,
      sceneState: chapterState,
    });
  },

  setGyroEnabled: (enabled) => set({ gyroEnabled: enabled }),

  setCameraLookOffset: (yawOffset, pitchOffset) =>
    set({
      cameraYawOffset: Math.max(-0.85, Math.min(0.85, yawOffset)),
      cameraPitchOffset: Math.max(-0.35, Math.min(0.35, pitchOffset)),
    }),
}));
