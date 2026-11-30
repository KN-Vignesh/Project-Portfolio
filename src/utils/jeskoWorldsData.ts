/**
 * BEYOND THE MACHINE — Koenigsegg Jesko Attack Digital Universe Data & Cinematography Engine
 *
 * Implements:
 * - Part 02: Eight Interconnected Cinematic Worlds (Mystery -> Immortality)
 *            Palette: #030405, #080B0F, #10151B, #20262E, #AEB5BD, #E9ECEF, #B52B30 (Controlled Crimson)
 * - Part 03: Five Virtual Spaces (Obsidian Chamber, Engineering Vault, Power Chamber, The Circuit, Configuration Studio)
 * - Part 04: Virtual Cinematography System (CAMERA A through CAMERA H with true full-frame focal lengths)
 * - Part 05: 7-Source Professional Studio Lighting Architecture & Light Studio Presets
 * - Part 07 & 08: 9 Anatomy Hotspots, Origin Heritage Timeline, Attack vs Absolut, Power Chamber Dyno,
 *                 Circuit Tracking Cameras, Material Explorer, Technical Overlay & Discovery System
 */

export type JeskoWorldId =
  | 'awakening'
  | 'origin'
  | 'anatomy'
  | 'heart'
  | 'attack'
  | 'personalization'
  | 'science'
  | 'legacy';

export type JeskoVirtualSpaceId =
  | 'obsidian-chamber'
  | 'engineering-vault'
  | 'power-chamber'
  | 'the-circuit'
  | 'configuration-studio';

export type JeskoCameraPresetId =
  | 'CAM_A'
  | 'CAM_B'
  | 'CAM_C'
  | 'CAM_D'
  | 'CAM_E'
  | 'CAM_F'
  | 'CAM_G'
  | 'CAM_H';

export type JeskoLightPresetId =
  | 'obsidian-chamber'
  | 'neutral-daylight'
  | 'cool-studio'
  | 'warm-studio'
  | 'rear-rim';

export interface JeskoCameraPreset {
  id: JeskoCameraPresetId;
  code: string;
  name: string;
  lensMm: number;
  verticalFovDeg: number;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
  dollyVector: [number, number, number];
}

/**
 * Converts a 35mm full-frame equivalent focal length (24mm vertical sensor height)
 * into a Three.js PerspectiveCamera vertical FOV in degrees.
 * Notice how wide-angle lenses are scaled slightly on compact viewports while preserving lens compression feel.
 */
export function focalLengthToVerticalFov(focalLengthMm: number): number {
  const sensorHeightMm = 24;
  const rad = 2 * Math.atan(sensorHeightMm / (2 * Math.max(24, focalLengthMm)));
  return Number(((rad * 180) / Math.PI).toFixed(2));
}

export function getAwakeningFraming(aspect: number, baseFov: number): {
  fov: number;
  distanceScale: number;
} {
  const safeAspect = Math.max(0.25, aspect);
  const desiredHorizontalHalf = Math.tan((40 * Math.PI) / 360);
  const neededFov = (2 * Math.atan(desiredHorizontalHalf / safeAspect) * 180) / Math.PI;
  const fov = Math.max(baseFov, Math.min(44, neededFov));
  const actualHorizontalHalf = safeAspect * Math.tan((fov * Math.PI) / 360);
  return { fov, distanceScale: Math.max(1, desiredHorizontalHalf / actualHorizontalHalf) };
}

/**
 * PART 04 — THE EIGHT VIRTUAL CINEMATOGRAPHY PRESETS (CAMERA A – CAMERA H)
 * Calibrated against actual Jesko Attack model dimensions (4.626m length × 2.030m width × 1.210m height).
 */
export const JESKO_CAMERA_PRESETS: Record<JeskoCameraPresetId, JeskoCameraPreset> = {
  CAM_A: {
    id: 'CAM_A',
    code: 'CAM A // 50MM',
    name: 'THE REVELATION SHOT',
    lensMm: 50,
    verticalFovDeg: focalLengthToVerticalFov(50), // 27.0°
    description:
      'Low front three-quarter composition (10° elevation, 35° front-axis offset). Full silhouette with negative space above.',
    position: [4.65, 1.42, 6.45],
    target: [0.0, 0.62, 0.0],
    dollyVector: [-0.24, -0.02, -0.25],
  },
  CAM_B: {
    id: 'CAM_B',
    code: 'CAM B // 70MM',
    name: 'THE PREDATOR',
    lensMm: 70,
    verticalFovDeg: focalLengthToVerticalFov(70), // 19.5°
    description:
      'Ultra-low front bumper-level stance focused on the enlarged carbon splitter, underbody flaps, and curved LED DRLs.',
    position: [3.25, 0.95, 9.85],
    target: [0.0, 0.52, 0.25],
    dollyVector: [-0.35, 0.02, -0.15],
  },
  CAM_C: {
    id: 'CAM_C',
    code: 'CAM C // 85MM',
    name: 'THE SCULPTURE',
    lensMm: 85,
    verticalFovDeg: focalLengthToVerticalFov(85), // 16.1°
    description:
      'Compressed 85mm telephoto side profile at body centerline revealing the teardrop cockpit and swan-neck rear wing.',
    position: [12.4, 1.15, 1.85],
    target: [0.0, 0.58, 0.0],
    dollyVector: [0.0, 0.04, 0.35],
  },
  CAM_D: {
    id: 'CAM_D',
    code: 'CAM D // 50MM',
    name: 'THE AERODYNAMIC REVEAL',
    lensMm: 50,
    verticalFovDeg: focalLengthToVerticalFov(50), // 27.0°
    description:
      'High-angle three-quarter crane composition exposing the hood evacuation nostrils, roofline channel, and twin-profile wing.',
    position: [4.85, 2.85, 5.85],
    target: [0.0, 0.56, -0.1],
    dollyVector: [-0.25, -0.18, -0.25],
  },
  CAM_E: {
    id: 'CAM_E',
    code: 'CAM E // 65MM',
    name: 'THE REAR MONUMENT',
    lensMm: 65,
    verticalFovDeg: focalLengthToVerticalFov(65), // 20.9°
    description:
      'Low rear three-quarter framing highlighting the top-mounted swan-neck wing, Venturi diffuser, and Inconel exhaust.',
    position: [-5.65, 1.48, -8.45],
    target: [0.0, 0.62, -0.25],
    dollyVector: [0.28, 0.04, 0.18],
  },
  CAM_F: {
    id: 'CAM_F',
    code: 'CAM F // 100MM',
    name: 'THE MECHANICAL MACRO',
    lensMm: 100,
    verticalFovDeg: focalLengthToVerticalFov(100), // 13.7°
    description:
      'Tight 100mm macro framing on the Aircore hollow carbon wheel, 410mm carbon-ceramic disc, and 6-piston caliper.',
    position: [6.85, 0.78, 2.65],
    target: [0.55, 0.42, 1.15],
    dollyVector: [-0.15, 0.02, -0.25],
  },
  CAM_G: {
    id: 'CAM_G',
    code: 'CAM G // 60MM',
    name: 'THE AERIAL ENGINEERING VIEW',
    lensMm: 60,
    verticalFovDeg: focalLengthToVerticalFov(60), // 22.6°
    description:
      'High-altitude technical view displaying complete 4,626 mm × 2,030 mm planform geometry and CFD streamlines.',
    position: [3.85, 7.45, 5.95],
    target: [0.0, 0.45, 0.0],
    dollyVector: [-0.25, -0.12, -0.25],
  },
  CAM_H: {
    id: 'CAM_H',
    code: 'CAM H // 70MM',
    name: 'THE FINAL FRAME',
    lensMm: 70,
    verticalFovDeg: focalLengthToVerticalFov(70), // 19.5°
    description:
      'Symmetrical low rear silhouette in the Obsidian Chamber with rear LED signature and slow cinematic pullback.',
    position: [0.0, 1.18, -10.25],
    target: [0.0, 0.64, 0.0],
    dollyVector: [0.0, 0.06, -0.45],
  },
};

export const JESKO_CAMERA_PRESET_LIST: JeskoCameraPreset[] = [
  JESKO_CAMERA_PRESETS.CAM_A,
  JESKO_CAMERA_PRESETS.CAM_B,
  JESKO_CAMERA_PRESETS.CAM_C,
  JESKO_CAMERA_PRESETS.CAM_D,
  JESKO_CAMERA_PRESETS.CAM_E,
  JESKO_CAMERA_PRESETS.CAM_F,
  JESKO_CAMERA_PRESETS.CAM_G,
  JESKO_CAMERA_PRESETS.CAM_H,
];

/**
 * PART 05 — PROFESSIONAL 7-SOURCE STUDIO LIGHTING PRESETS
 * Ratios baseline: Key 1.0 · Side Strip 0.75 · Rear Rim 0.65 · Front Fill 0.25 · Red Accent (#B52B30) 0.12
 */
export interface JeskoLightStudioPreset {
  id: JeskoLightPresetId;
  name: string;
  kelvinLabel: string;
  description: string;
  bgColorHex: number;
  fogDensity: number;
  exposure: number;
  envIntensity: number;
  keyColorHex: number;
  keyRatio: number; // baseline 1.0
  sideStripColorHex: number;
  sideStripRatio: number; // baseline 0.75
  rearRimColorHex: number;
  rearRimRatio: number; // baseline 0.65
  frontFillColorHex: number;
  frontFillRatio: number; // baseline 0.25
  crimsonAccentHex: number;
  crimsonAccentRatio: number; // baseline 0.12
  topLightRatio: number;
  floorRoughness: number;
}

export const JESKO_LIGHT_STUDIO_PRESETS: Record<JeskoLightPresetId, JeskoLightStudioPreset> = {
  'obsidian-chamber': {
    id: 'obsidian-chamber',
    name: 'OBSIDIAN CHAMBER',
    kelvinLabel: '5200K KEY · #B52B30 CRIMSON RIM',
    description:
      'Signature black architectural studio with 5200K overhead softbox, 6500K rear wing separation, and controlled crimson atmosphere.',
    bgColorHex: 0x030405,
    fogDensity: 0.038,
    exposure: 1.08,
    envIntensity: 0.74,
    keyColorHex: 0xfff9f2, // 5200K neutral
    keyRatio: 1.0,
    sideStripColorHex: 0xe9ecef,
    sideStripRatio: 0.75,
    rearRimColorHex: 0xdbeafe, // 6500K cool rim
    rearRimRatio: 0.65,
    frontFillColorHex: 0xfef3c7, // 4800K neutral-warm fill
    frontFillRatio: 0.25,
    crimsonAccentHex: 0xb52b30, // Controlled crimson signature
    crimsonAccentRatio: 0.14,
    topLightRatio: 0.85,
    floorRoughness: 0.16,
  },
  'neutral-daylight': {
    id: 'neutral-daylight',
    name: 'NEUTRAL DAYLIGHT',
    kelvinLabel: '5500K TRUE COLOR REFERENCE',
    description:
      'High-CRI daylight calibration for evaluating bespoke paint pigments, exposed carbon weave, and caliper contrast.',
    bgColorHex: 0x080b0f,
    fogDensity: 0.025,
    exposure: 1.22,
    envIntensity: 0.95,
    keyColorHex: 0xffffff,
    keyRatio: 1.15,
    sideStripColorHex: 0xf8fafc,
    sideStripRatio: 0.85,
    rearRimColorHex: 0xe2e8f0,
    rearRimRatio: 0.7,
    frontFillColorHex: 0xf1f5f9,
    frontFillRatio: 0.38,
    crimsonAccentHex: 0xb52b30,
    crimsonAccentRatio: 0.05,
    topLightRatio: 0.95,
    floorRoughness: 0.22,
  },
  'cool-studio': {
    id: 'cool-studio',
    name: 'ENGINEERING VAULT',
    kelvinLabel: '6500K AEROSPACE GRAPHITE',
    description:
      'Crisp 6500K technical illumination emphasizing sharp carbon-fibre crease lines, Venturi strakes, and machined titanium.',
    bgColorHex: 0x080b0f,
    fogDensity: 0.032,
    exposure: 1.12,
    envIntensity: 0.82,
    keyColorHex: 0xe2e8f0,
    keyRatio: 1.05,
    sideStripColorHex: 0xcbd5e1,
    sideStripRatio: 0.8,
    rearRimColorHex: 0x93c5fd,
    rearRimRatio: 0.78,
    frontFillColorHex: 0xe2e8f0,
    frontFillRatio: 0.28,
    crimsonAccentHex: 0xb52b30,
    crimsonAccentRatio: 0.1,
    topLightRatio: 0.88,
    floorRoughness: 0.18,
  },
  'warm-studio': {
    id: 'warm-studio',
    name: 'WARM ATELIER',
    kelvinLabel: '4200K TUNGSTEN GALLERY',
    description:
      'Warm architectural gallery lighting bringing out metallic flake depth, Swedish gold accents, and sculpted body shoulders.',
    bgColorHex: 0x060505,
    fogDensity: 0.036,
    exposure: 1.14,
    envIntensity: 0.78,
    keyColorHex: 0xffedd5,
    keyRatio: 1.05,
    sideStripColorHex: 0xfde68a,
    sideStripRatio: 0.72,
    rearRimColorHex: 0xfef3c7,
    rearRimRatio: 0.62,
    frontFillColorHex: 0xffedd5,
    frontFillRatio: 0.26,
    crimsonAccentHex: 0xb52b30,
    crimsonAccentRatio: 0.16,
    topLightRatio: 0.8,
    floorRoughness: 0.17,
  },
  'rear-rim': {
    id: 'rear-rim',
    name: 'CRIMSON SILHOUETTE',
    kelvinLabel: 'LOW-KEY RIM & #B52B30 ACCENT',
    description:
      'Dramatic low-key silhouette lighting isolating the roofline, active swan-neck wing, and rear LED signature.',
    bgColorHex: 0x030405,
    fogDensity: 0.045,
    exposure: 0.94,
    envIntensity: 0.48,
    keyColorHex: 0xfff9f2,
    keyRatio: 0.42,
    sideStripColorHex: 0xe9ecef,
    sideStripRatio: 0.55,
    rearRimColorHex: 0xdbeafe,
    rearRimRatio: 1.15,
    frontFillColorHex: 0xfef3c7,
    frontFillRatio: 0.14,
    crimsonAccentHex: 0xb52b30,
    crimsonAccentRatio: 0.38,
    topLightRatio: 0.65,
    floorRoughness: 0.12,
  },
};

export const JESKO_LIGHT_PRESET_LIST: JeskoLightStudioPreset[] = [
  JESKO_LIGHT_STUDIO_PRESETS['obsidian-chamber'],
  JESKO_LIGHT_STUDIO_PRESETS['neutral-daylight'],
  JESKO_LIGHT_STUDIO_PRESETS['cool-studio'],
  JESKO_LIGHT_STUDIO_PRESETS['warm-studio'],
  JESKO_LIGHT_STUDIO_PRESETS['rear-rim'],
];

/**
 * PART 02 & PART 07 — THE EIGHT INTERCONNECTED CINEMATIC WORLDS
 * Narrative progression:
 * MYSTERY -> REVELATION -> HERITAGE -> ENGINEERING -> POWER -> PERFORMANCE -> PERSONALIZATION -> IMMORTALITY
 */
export interface JeskoWorldDefinition {
  index: number; // 1..8
  number: string; // '01'..'08'
  id: JeskoWorldId;
  shortNavLabel: string;
  narrativeStage: string;
  title: string;
  headlineCopy: string;
  secondaryCopy: string;
  editorialParagraph: string;
  virtualSpace: JeskoVirtualSpaceId;
  virtualSpaceLabel: string;
  defaultCamera: JeskoCameraPresetId;
  secondaryCamera: JeskoCameraPresetId;
  defaultLightPreset: JeskoLightPresetId;
  startProgress: number;
  endProgress: number;
  metrics: { label: string; value: string; note?: string }[];
}

export const JESKO_EIGHT_WORLDS: JeskoWorldDefinition[] = [
  {
    index: 1,
    number: '01',
    id: 'awakening',
    shortNavLabel: 'AWAKENING',
    narrativeStage: 'MYSTERY → REVELATION',
    title: 'THE AWAKENING',
    headlineCopy: 'NOT BUILT TO FOLLOW.',
    secondaryCopy: 'ENGINEERED TO DEFY.',
    editorialParagraph:
      'In the pitch-black Obsidian Chamber, a single beam reveals the carbon-fibre silhouette. Hold ignition to awaken the 180-degree flat-plane V8, ignite the curved LED DRLs, and step into the Jesko Attack universe.',
    virtualSpace: 'obsidian-chamber',
    virtualSpaceLabel: 'SPACE A // THE OBSIDIAN CHAMBER',
    defaultCamera: 'CAM_A',
    secondaryCamera: 'CAM_B',
    defaultLightPreset: 'obsidian-chamber',
    startProgress: 0.0,
    endProgress: 0.125,
    metrics: [
      { label: 'OUTPUT (E85)', value: '1,600 HP', note: '1,280 HP ON 98 RON' },
      { label: 'PEAK DOWNFORCE', value: '1,400 KG', note: 'ACTIVE SWAN-NECK WING' },
      { label: 'REDLINE', value: '8,500 RPM', note: '12.5 KG FLAT-PLANE CRANK' },
    ],
  },
  {
    index: 2,
    number: '02',
    id: 'origin',
    shortNavLabel: 'ORIGIN',
    narrativeStage: 'HERITAGE',
    title: 'THE ORIGIN',
    headlineCopy: 'EVERY GREAT MACHINE BEGINS WITH A QUESTION.',
    secondaryCopy: 'NAMED IN HONOR OF JESKO VON KOENIGSEGG.',
    editorialParagraph:
      'When Christian von Koenigsegg founded Koenigsegg Automotive in 1994 at age 22, his father Jesko von Koenigsegg stood behind the vision through every engineering trial. Revealed at Geneva 2019, the Jesko Attack is the uncompromising track-focused expression of that legacy.',
    virtualSpace: 'obsidian-chamber',
    virtualSpaceLabel: 'SPACE A // THE OBSIDIAN ARCHIVE',
    defaultCamera: 'CAM_C',
    secondaryCamera: 'CAM_A',
    defaultLightPreset: 'obsidian-chamber',
    startProgress: 0.125,
    endProgress: 0.25,
    metrics: [
      { label: 'DEDICATION', value: 'JESKO VON K.', note: 'FATHER & CO-ARCHITECT' },
      { label: 'PRODUCTION CAP', value: '125 UNITS', note: 'ATTACK & ABSOLUT COMBINED' },
      { label: 'HOMOLOGATION', value: 'GLOBAL', note: 'TRACK & ROAD LEGAL' },
    ],
  },
  {
    index: 3,
    number: '03',
    id: 'anatomy',
    shortNavLabel: 'ANATOMY',
    narrativeStage: 'ENGINEERING',
    title: 'THE ANATOMY',
    headlineCopy: 'EVERY CURVE IS A DECISION.',
    secondaryCopy: '1,400 KG OF ACTIVE AERODYNAMIC AUTHORITY.',
    editorialParagraph:
      'Inspect all 9 aerodynamic and structural systems inside The Engineering Vault. Toggle illustrative CFD particle streamlines, articulate the active twin-profile rear wing from 0° cruise to +25° aerodynamic braking, or engage the orthographic dimension overlay.',
    virtualSpace: 'engineering-vault',
    virtualSpaceLabel: 'SPACE B // THE ENGINEERING VAULT',
    defaultCamera: 'CAM_D',
    secondaryCamera: 'CAM_G',
    defaultLightPreset: 'cool-studio',
    startProgress: 0.25,
    endProgress: 0.375,
    metrics: [
      { label: 'AT 250 KM/H', value: '800 KG', note: 'DOWNFORCE LOAD' },
      { label: 'AT 275 KM/H', value: '1,000 KG', note: 'DOWNFORCE LOAD' },
      { label: 'MAXIMUM LOAD', value: '1,400 KG', note: 'EXCEEDS DRY WEIGHT' },
    ],
  },
  {
    index: 4,
    number: '04',
    id: 'heart',
    shortNavLabel: 'THE HEART',
    narrativeStage: 'POWER',
    title: 'THE HEART',
    headlineCopy: 'THE SOUND OF ENGINEERING.',
    secondaryCopy: '5.0L TWIN-TURBO V8 · 9-SPEED LIGHT SPEED TRANSMISSION.',
    editorialParagraph:
      'At the center of The Power Chamber sits a 5.0-litre twin-turbo V8 built around the world’s lightest production V8 crankshaft (12.5 kg milled from a single solid steel billet) and mated to the 9-speed, 7-clutch Koenigsegg Light Speed Transmission (LST) with UPOD instantaneous gear selection.',
    virtualSpace: 'power-chamber',
    virtualSpaceLabel: 'SPACE C // THE POWER CHAMBER',
    defaultCamera: 'CAM_E',
    secondaryCamera: 'CAM_F',
    defaultLightPreset: 'rear-rim',
    startProgress: 0.375,
    endProgress: 0.5,
    metrics: [
      { label: 'CRANKSHAFT MASS', value: '12.5 KG', note: '180° FLAT-PLANE BILLET' },
      { label: 'PEAK TORQUE', value: '1,500 NM', note: '@ 5,100 RPM (E85)' },
      { label: 'TRANSMISSION', value: '9-SPEED LST', note: '90 KG WET WEIGHT' },
    ],
  },
  {
    index: 5,
    number: '05',
    id: 'attack',
    shortNavLabel: 'THE ATTACK',
    narrativeStage: 'PERFORMANCE',
    title: 'THE ATTACK',
    headlineCopy: 'THE CIRCUIT IS ITS NATURAL LANGUAGE.',
    secondaryCopy: 'VIRTUAL TRACK TELEMETRY & REAL-TIME ¼-MILE LAUNCH.',
    editorialParagraph:
      'Switch between guided circuit tracking cameras (Low Wheel, Front Splitter, Rear Wing Chase, Aerial Apex, and Cornering G-Force) or take live manual command on the Ängelholm strip with Christmas Tree staging and 9-speed UPOD upshifts.',
    virtualSpace: 'the-circuit',
    virtualSpaceLabel: 'SPACE D // THE CIRCUIT',
    defaultCamera: 'CAM_B',
    secondaryCamera: 'CAM_E',
    defaultLightPreset: 'obsidian-chamber',
    startProgress: 0.5,
    endProgress: 0.625,
    metrics: [
      { label: 'FRONT BRAKES', value: '410 × 38 MM', note: '6-PISTON CERAMIC' },
      { label: 'REAR BRAKES', value: '395 × 32 MM', note: '4-PISTON CERAMIC' },
      { label: 'SUSPENSION', value: 'TRIPLEX', note: 'FRONT & REAR DAMPER' },
    ],
  },
  {
    index: 6,
    number: '06',
    id: 'personalization',
    shortNavLabel: 'ATELIER',
    narrativeStage: 'PERSONALIZATION',
    title: 'THE ART OF PERSONALIZATION',
    headlineCopy: 'PRECISION, EXPRESSED YOUR WAY.',
    secondaryCopy: 'CONFIGURATION STUDIO & FIVE-ENVIRONMENT LIGHT LAB.',
    editorialParagraph:
      'Commission your Jesko Attack across eight documented factory specifications, three surface weave finishes (Gloss Clearcoat, Satin Matte, Exposed Carbon), Aircore hollow carbon or forged alloy wheels, five brake caliper finishes, and five calibrated studio lighting environments.',
    virtualSpace: 'configuration-studio',
    virtualSpaceLabel: 'SPACE E // THE CONFIGURATION STUDIO',
    defaultCamera: 'CAM_A',
    secondaryCamera: 'CAM_C',
    defaultLightPreset: 'neutral-daylight',
    startProgress: 0.625,
    endProgress: 0.75,
    metrics: [
      { label: 'FACTORY SPECS', value: '8 CURATED', note: 'VERIFIED COMMISSIONS' },
      { label: 'WHEEL OPTIONS', value: '20" / 21"', note: 'AIRCORE CARBON OR FORGED' },
      { label: 'LIGHT STUDIO', value: '5 PRESETS', note: '4200K TO 6500K + CRIMSON' },
    ],
  },
  {
    index: 7,
    number: '07',
    id: 'science',
    shortNavLabel: 'SCIENCE',
    narrativeStage: 'VERIFIED DATA',
    title: 'THE SCIENCE OF PERFORMANCE',
    headlineCopy: 'BEHIND EVERY NUMBER IS AN ENGINEERING DECISION.',
    secondaryCopy: 'VERIFIED KOENIGSEGG TECHNICAL SPECIFICATION MANIFEST.',
    editorialParagraph:
      'Every dimension, force vector, and mass figure of the Jesko Attack serves track lap time. Inspect the verified technical specification dataset, E85 vs. 98 RON output curves, aerodynamic load progression, and monocoque structural rigidity.',
    virtualSpace: 'engineering-vault',
    virtualSpaceLabel: 'SPACE B // TECHNICAL SPECIFICATION VAULT',
    defaultCamera: 'CAM_G',
    secondaryCamera: 'CAM_F',
    defaultLightPreset: 'cool-studio',
    startProgress: 0.75,
    endProgress: 0.875,
    metrics: [
      { label: 'TORSIONAL RIGIDITY', value: '65,000 NM/°', note: 'CARBON/KEVLAR TUB' },
      { label: 'CURB WEIGHT', value: '1,420 KG', note: '1,320 KG DRY WEIGHT' },
      { label: 'DIMENSIONS', value: '4,626 × 2,030', note: 'HEIGHT 1,210 MM' },
    ],
  },
  {
    index: 8,
    number: '08',
    id: 'legacy',
    shortNavLabel: 'LEGACY',
    narrativeStage: 'IMMORTALITY',
    title: 'THE LEGACY',
    headlineCopy: 'THE LIMIT WAS NEVER THE DESTINATION.',
    secondaryCopy: 'BEYOND THE MACHINE · KOENIGSEGG JESKO ATTACK.',
    editorialParagraph:
      'In the Obsidian Chamber, the Jesko Attack stands as a monument to mechanical courage. Replay the cinematic journey or step into The Garage engineering portfolio.',
    virtualSpace: 'obsidian-chamber',
    virtualSpaceLabel: 'SPACE A // THE OBSIDIAN CHAMBER — FINAL FRAME',
    defaultCamera: 'CAM_H',
    secondaryCamera: 'CAM_A',
    defaultLightPreset: 'rear-rim',
    startProgress: 0.875,
    endProgress: 1.0,
    metrics: [
      { label: 'PHILOSOPHY', value: 'BEYOND', note: 'THE MACHINE' },
      { label: 'ORIGIN', value: 'ÄNGELHOLM', note: 'SWEDEN · EST. 1994' },
      { label: 'STATUS', value: 'IMMORTAL', note: '125 WORLDWIDE' },
    ],
  },
];

/**
 * PART 07 (WORLD 02) — HERITAGE TIMELINE & ATTACK VS ABSOLUT DISTINCTION
 */
export interface JeskoOriginMilestone {
  year: string;
  code: string;
  title: string;
  summary: string;
  technicalNote: string;
}

export const JESKO_ORIGIN_MILESTONES: JeskoOriginMilestone[] = [
  {
    year: '1994',
    code: 'ORIGIN // 01',
    title: 'ÄNGELHOLM FOUNDING & JESKO VON KOENIGSEGG',
    summary:
      'Christian von Koenigsegg founds Koenigsegg Automotive at age 22, backed by his father Jesko von Koenigsegg’s unwavering business stewardship and belief.',
    technicalNote: 'Hangar facility established at former Swedish Air Force F10 Ghost Squadron base.',
  },
  {
    year: '2002–2017',
    code: 'ORIGIN // 02',
    title: 'CC8S TO AGERA RS: SHATTERING PRODUCTION RECORDS',
    summary:
      'From the Guinness-record CC8S engine to the Agera RS 447.19 km/h two-way speed record in Nevada, Koenigsegg pioneers carbon monocoques, Triplex suspension, and Freevalve.',
    technicalNote: 'Every chassis iteration increases torsional stiffness while reducing unsprung mass.',
  },
  {
    year: '2019',
    code: 'ORIGIN // 03',
    title: 'GENEVA REVEAL: THE TRIBUTE TO JESKO',
    summary:
      'Named in secret to surprise Jesko von Koenigsegg on his 80th birthday, the Jesko debuts the 12.5 kg flat-plane V8 crankshaft and 9-speed Light Speed Transmission.',
    technicalNote: '125 total chassis commissioned globally across two distinct aerodynamic philosophies.',
  },
  {
    year: '2023–PRESENT',
    code: 'ORIGIN // 04',
    title: 'JESKO ATTACK VS. JESKO ABSOLUT',
    summary:
      'The Jesko Attack is engineered for maximum circuit cornering speed and braking stability with 1,400 kg of downforce, while the Absolut strips wing surfaces for minimum drag (Cd 0.278).',
    technicalNote: 'Active top-mounted swan-neck twin-profile rear wing + enlarged front splitter & flaps.',
  },
];

export const ATTACK_VS_ABSOLUT_COMPARISON = [
  {
    dimension: 'PRIMARY MISSION',
    attack: 'Ultimate Track Lap Time & Cornering Downforce',
    absolut: 'Minimum Aerodynamic Drag & Straight-Line Top Speed',
  },
  {
    dimension: 'REAR AERODYNAMICS',
    attack: 'Active Top-Mounted Twin-Profile Swan-Neck Wing',
    absolut: 'Twin Rear Stabilizer Fins (No Rear Wing)',
  },
  {
    dimension: 'PEAK DOWNFORCE',
    attack: '1,400 kg (800 kg @ 250 km/h · 1,000 kg @ 275 km/h)',
    absolut: '150 kg Maximum (Cd 0.278 Low-Drag Profile)',
  },
  {
    dimension: 'FRONT FASCIA & HOOD',
    attack: 'Enlarged Splitter, Active Underbody Flaps & Open Hood Vent',
    absolut: 'Streamlined Front Splitter, Closed Hood & Rear Wheel Fairings',
  },
  {
    dimension: 'FRONT SUSPENSION',
    attack: 'Active Triplex Front Damper to Counter 1,400 kg Aero Load',
    absolut: 'Compact Front Packaging for High-Speed Composure',
  },
] as const;

/**
 * PART 07 (WORLD 03) — 9 DEDICATED INTERACTIVE ANATOMY HOTSPOTS
 */
export type JeskoAnatomyHotspotId =
  | 'splitter'
  | 'flaps'
  | 'hood'
  | 'headlights'
  | 'intakes'
  | 'wing'
  | 'diffuser'
  | 'wheels-brakes'
  | 'chassis';

export interface JeskoAnatomyHotspot {
  id: JeskoAnatomyHotspotId;
  code: string;
  label: string;
  metric: string;
  subsystem: 'AERODYNAMICS' | 'OPTICS' | 'THERMAL' | 'CHASSIS';
  detail: string;
  worldPosition: [number, number, number];
  focusCamera: JeskoCameraPresetId;
}

export const JESKO_ANATOMY_HOTSPOTS: JeskoAnatomyHotspot[] = [
  {
    id: 'splitter',
    code: '01 // SPLITTER',
    label: 'ENLARGED FRONT SPLITTER',
    metric: 'CARBON-FIBRE AERO SHELF',
    subsystem: 'AERODYNAMICS',
    detail:
      'The Jesko Attack features Koenigsegg’s deepest structural carbon-fibre front splitter with side aero winglets to anchor the front axle during high-G turn-in.',
    worldPosition: [0.0, 0.24, 2.24],
    focusCamera: 'CAM_B',
  },
  {
    id: 'flaps',
    code: '02 // AERO FLAPS',
    label: 'ACTIVE UNDERBODY AERO FLAPS',
    metric: 'INDEPENDENT LEFT / RIGHT ACTUATION',
    subsystem: 'AERODYNAMICS',
    detail:
      'Active independent underbody flaps beneath the front splitter dynamically balance front-to-rear aerodynamic center of pressure and stall during straight-line bursts.',
    worldPosition: [0.58, 0.22, 2.02],
    focusCamera: 'CAM_B',
  },
  {
    id: 'hood',
    code: '03 // HOOD VENT',
    label: 'FRONT HOOD EVACUATION NOSTRILS',
    metric: 'HIGH-PRESSURE BOUNDARY VENTING',
    subsystem: 'AERODYNAMICS',
    detail:
      'Twin sculpted hood evacuation channels route high-pressure air from the front radiator and under-nose splitter directly over the wraparound windshield.',
    worldPosition: [0.0, 0.72, 1.42],
    focusCamera: 'CAM_D',
  },
  {
    id: 'headlights',
    code: '04 // OPTICS',
    label: 'CURVED LED DRL & PROJECTOR ARRAY',
    metric: 'CARBON HOUSING · ACTIVE COOLING VENTS',
    subsystem: 'OPTICS',
    detail:
      'Sweeping curved LED daytime running light blades frame multi-element low/high-beam projector lenses housed inside structural carbon-fibre pods.',
    worldPosition: [0.76, 0.54, 1.85],
    focusCamera: 'CAM_B',
  },
  {
    id: 'intakes',
    code: '05 // INTAKES',
    label: 'SIDE INTERCOOLER & OIL INTAKES',
    metric: 'HIGH-MASS-FLOW CARBON DUCTS',
    subsystem: 'THERMAL',
    detail:
      'Sculpted dihedral door channels feed high-velocity air into the twin air-to-liquid intercoolers and engine/LST oil heat exchangers.',
    worldPosition: [0.96, 0.66, -0.35],
    focusCamera: 'CAM_C',
  },
  {
    id: 'wing',
    code: '06 // REAR WING',
    label: 'ACTIVE TWIN-PROFILE SWAN-NECK WING',
    metric: '1,400 KG PEAK DOWNFORCE',
    subsystem: 'AERODYNAMICS',
    detail:
      'Top-mounted on swan-neck pylons to keep the high-suction underside clean. Articulates continuously from 0° minimum drag to +12° track attack and +25° airbrake.',
    worldPosition: [0.0, 1.22, -2.06],
    focusCamera: 'CAM_E',
  },
  {
    id: 'diffuser',
    code: '07 // DIFFUSER',
    label: 'REAR VENTURI DIFFUSER & INCONEL EXHAUST',
    metric: 'VERTICAL STRAKES · CENTER TWIN EXIT',
    subsystem: 'AERODYNAMICS',
    detail:
      'Massive rear Venturi tunnels scavenge low-pressure underbody air around the 3D-printed thin-wall Inconel center exhaust.',
    worldPosition: [0.0, 0.36, -2.28],
    focusCamera: 'CAM_E',
  },
  {
    id: 'wheels-brakes',
    code: '08 // UNSPRUNG',
    label: 'AIRCORE CARBON WHEELS & 410MM CERAMICS',
    metric: '20×9.5" FR · 21×12.5" RR · 6/4-PISTON',
    subsystem: 'CHASSIS',
    detail:
      'Optional Koenigsegg Aircore hollow one-piece carbon-fibre centre-lock wheels shod in Michelin Pilot Sport Cup 2 R over 410mm front / 395mm rear ceramic discs.',
    worldPosition: [0.86, 0.38, 1.29],
    focusCamera: 'CAM_F',
  },
  {
    id: 'chassis',
    code: '09 // MONOCOQUE',
    label: 'CARBON-FIBRE / KEVLAR MONOCOQUE',
    metric: '65,000 NM/DEG TORSIONAL RIGIDITY',
    subsystem: 'CHASSIS',
    detail:
      'Aluminium-honeycomb core sandwiched between pre-preg carbon-fibre and Kevlar skins with integrated structural fuel tanks and Autoskin dihedral synchro-helix doors.',
    worldPosition: [0.0, 0.94, 0.15],
    focusCamera: 'CAM_G',
  },
];

/**
 * PART 07 (WORLD 05) — CIRCUIT GUIDED TRACKING SHOTS
 */
export type JeskoCircuitCamId =
  | 'low-wheel'
  | 'front-tracking'
  | 'rear-tracking'
  | 'aerial-circuit'
  | 'cornering-apex';

export interface JeskoCircuitCameraShot {
  id: JeskoCircuitCamId;
  code: string;
  label: string;
  lensMm: number;
  position: [number, number, number];
  target: [number, number, number];
  telemetrySpeedKmh: number;
  telemetryRpm: number;
  telemetryGear: number;
  telemetryDownforceKg: number;
  telemetryLatG: number;
  telemetryLongG: number;
  wingAngleDeg: number;
  phaseNote: string;
}

export const JESKO_CIRCUIT_SHOTS: JeskoCircuitCameraShot[] = [
  {
    id: 'front-tracking',
    code: 'SHOT 01 // 50MM',
    label: 'FRONT SPLITTER TRACKING',
    lensMm: 50,
    position: [3.65, 1.08, 6.85],
    target: [0.0, 0.54, 0.15],
    telemetrySpeedKmh: 275,
    telemetryRpm: 7850,
    telemetryGear: 6,
    telemetryDownforceKg: 1000,
    telemetryLatG: 0.15,
    telemetryLongG: 0.92,
    wingAngleDeg: 10,
    phaseNote: 'MAIN STRAIGHT COMPRESSION · FRONT TRIPLEX DAMPER ENGAGED',
  },
  {
    id: 'low-wheel',
    code: 'SHOT 02 // 85MM',
    label: 'LOW WHEEL & CERAMIC BRAKE CAM',
    lensMm: 85,
    position: [5.85, 0.68, 3.25],
    target: [0.45, 0.42, 0.85],
    telemetrySpeedKmh: 192,
    telemetryRpm: 6900,
    telemetryGear: 4,
    telemetryDownforceKg: 680,
    telemetryLatG: 0.45,
    telemetryLongG: -1.65,
    wingAngleDeg: 25,
    phaseNote: 'HEAVY BRAKING ZONE · 410MM 6-PISTON CERAMIC + 25° AIRBRAKE',
  },
  {
    id: 'cornering-apex',
    code: 'SHOT 03 // 65MM',
    label: 'CORNERING APEX & SLIP ANGLE',
    lensMm: 65,
    position: [6.25, 1.42, 5.45],
    target: [0.0, 0.56, 0.0],
    telemetrySpeedKmh: 158,
    telemetryRpm: 7420,
    telemetryGear: 3,
    telemetryDownforceKg: 540,
    telemetryLatG: 1.85,
    telemetryLongG: 0.35,
    wingAngleDeg: 14,
    phaseNote: 'MID-CORNER APEX · KOENIGSEGG ELECTRONIC DIFFERENTIAL VECTORING',
  },
  {
    id: 'rear-tracking',
    code: 'SHOT 04 // 65MM',
    label: 'REAR SWAN-NECK & DIFFUSER CHASE',
    lensMm: 65,
    position: [-4.45, 1.28, -8.25],
    target: [0.0, 0.62, -0.35],
    telemetrySpeedKmh: 248,
    telemetryRpm: 8380,
    telemetryGear: 5,
    telemetryDownforceKg: 810,
    telemetryLatG: 0.28,
    telemetryLongG: 1.18,
    wingAngleDeg: 12,
    phaseNote: 'CORNER EXIT SURGE · UPOD INSTANTANEOUS SHIFT TO 5TH',
  },
  {
    id: 'aerial-circuit',
    code: 'SHOT 05 // 60MM',
    label: 'AERIAL RACING LINE',
    lensMm: 60,
    position: [3.65, 7.15, 5.85],
    target: [0.0, 0.45, 0.0],
    telemetrySpeedKmh: 312,
    telemetryRpm: 8450,
    telemetryGear: 7,
    telemetryDownforceKg: 1400,
    telemetryLatG: 0.12,
    telemetryLongG: 0.78,
    wingAngleDeg: 12,
    phaseNote: 'PEAK AERODYNAMIC LOAD · 1,400 KG DOWNFORCE AT VELOCITY',
  },
];

/**
 * PART 07 (WORLD 06) — BRAKE CALIPER FINISHES FOR CONFIGURATION STUDIO
 */
export interface JeskoCaliperFinish {
  id: string;
  name: string;
  hex: string;
}

export const JESKO_CALIPER_FINISHES: JeskoCaliperFinish[] = [
  { id: 'crimson', name: 'Controlled Crimson', hex: '#B52B30' },
  { id: 'acid-lime', name: 'Koenigsegg Acid Lime', hex: '#94D60A' },
  { id: 'swedish-gold', name: '24K Swedish Gold', hex: '#D4AF37' },
  { id: 'titanium', name: 'Machined Titanium', hex: '#AEB5BD' },
  { id: 'obsidian', name: 'Obsidian Anodized', hex: '#20262E' },
];

/**
 * PART 07 (WORLD 07) — THE SCIENCE OF PERFORMANCE VERIFIED SPECIFICATION GROUPS
 */
export interface JeskoScienceSpecGroup {
  code: string;
  category: string;
  headlineMetric: string;
  headlineUnit: string;
  rows: { label: string; value: string }[];
}

export const JESKO_SCIENCE_SPEC_GROUPS: JeskoScienceSpecGroup[] = [
  {
    code: '01 // POWERTRAIN',
    category: '5.0L TWIN-TURBO V8 ARCHITECTURE',
    headlineMetric: '1,600',
    headlineUnit: 'BHP @ 7,800 RPM (E85)',
    rows: [
      { label: 'Configuration', value: '5,065 cc 90° V8, Twin Ceramic-Bearing Turbos' },
      { label: 'Crankshaft', value: '180° Flat-Plane Milled Steel Billet (12.5 kg)' },
      { label: 'Output (Standard 98 RON)', value: '1,280 hp @ 7,800 rpm (1.7 bar boost)' },
      { label: 'Output (E85 Biofuel)', value: '1,600 hp @ 7,800 rpm (2.2 bar boost)' },
      { label: 'Peak Torque', value: '1,500 Nm @ 5,100 rpm (1,000+ Nm 2,700–6,170 rpm)' },
      { label: 'Redline & Valvetrain', value: '8,500 rpm · DOHC 4 Valves/Cyl · Individual Cylinder Pressure Sensor' },
    ],
  },
  {
    code: '02 // TRANSMISSION',
    category: 'LIGHT SPEED TRANSMISSION (LST)',
    headlineMetric: '9',
    headlineUnit: 'FORWARD GEARS · 7 WET CLUTCHES',
    rows: [
      { label: 'Gearbox Architecture', value: '9-Speed Koenigsegg Multi-Clutch (No Traditional Synchros)' },
      { label: 'Shift Intelligence', value: 'UPOD (Ultimate Power On Demand) Direct Multi-Gear Skip' },
      { label: 'Transmission Weight', value: '90 kg Including Fluids, Clutches & Starter/Alternator' },
      { label: 'Differential', value: 'Koenigsegg Electronic Differential (KED) Torque Vectoring' },
      { label: 'Flywheel Mass', value: '0 kg Dual-Mass Flywheel (Ultra-Low Polar Moment of Inertia)' },
    ],
  },
  {
    code: '03 // AERODYNAMICS',
    category: 'ACTIVE TRACK DOWNFORCE PACKAGE',
    headlineMetric: '1,400',
    headlineUnit: 'KG PEAK DOWNFORCE LOAD',
    rows: [
      { label: 'Downforce @ 250 km/h', value: '800 kg Vertical Load' },
      { label: 'Downforce @ 275 km/h', value: '1,000 kg Vertical Load' },
      { label: 'Maximum Downforce', value: '1,400 kg (Exceeds 1,320 kg Dry Vehicle Mass)' },
      { label: 'Rear Wing System', value: 'Top-Mounted Swan-Neck Active Twin-Profile Carbon Wing' },
      { label: 'Front Aero System', value: 'Enlarged Carbon Splitter + Independent Underbody Flaps' },
    ],
  },
  {
    code: '04 // CHASSIS, BRAKES & DIMENSIONS',
    category: 'MONOCOQUE, TRIPLEX & UNSPRUNG MASS',
    headlineMetric: '65,000',
    headlineUnit: 'NM/DEG TORSIONAL RIGIDITY',
    rows: [
      { label: 'Monocoque Structure', value: 'Pre-Preg Carbon-Fibre / Kevlar & Aluminium Honeycomb' },
      { label: 'Suspension', value: 'Double Wishbones + Front & Rear Horizontal Triplex Dampers' },
      { label: 'Front Braking System', value: '410 × 38 mm Ventilated Carbon-Ceramic · 6-Piston Caliper' },
      { label: 'Rear Braking System', value: '395 × 32 mm Ventilated Carbon-Ceramic · 4-Piston Caliper' },
      { label: 'Wheels & Tyres', value: '20×9.5" (265/35 R20) Front · 21×12.5" (325/30 R21) Rear Cup 2 R' },
      { label: 'Dimensions & Weight', value: '4,626 × 2,030 × 1,210 mm · WB 2,700 mm · 1,420 kg Curb' },
    ],
  },
];

/**
 * Pure helper mapping any scroll progress `[0, 1]` to its active World (1..8) and local progress `[0, 1]`.
 */
export function evaluateJeskoWorldForScroll(rawScroll: number): {
  world: JeskoWorldDefinition;
  worldIndex: number;
  localProgress: number;
} {
  const s = Math.max(0, Math.min(1, rawScroll));
  for (let i = 0; i < JESKO_EIGHT_WORLDS.length; i++) {
    const w = JESKO_EIGHT_WORLDS[i];
    if (s >= w.startProgress && s <= w.endProgress) {
      const span = Math.max(0.0001, w.endProgress - w.startProgress);
      return {
        world: w,
        worldIndex: i,
        localProgress: Math.max(0, Math.min(1, (s - w.startProgress) / span)),
      };
    }
  }
  const lastIdx = JESKO_EIGHT_WORLDS.length - 1;
  return {
    world: JESKO_EIGHT_WORLDS[lastIdx],
    worldIndex: lastIdx,
    localProgress: 1,
  };
}
