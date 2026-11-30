/**
 * Master Scroll-Driven Timeline & Official Koenigsegg Jesko Attack Specification Engine
 * Implements Parts 1–12:
 * - Single coordinated master timeline across 10 chapters with named labels
 * - Forward & reverse scrub-based interpolation
 * - Zero unwanted continuous car rotation
 * - Physically distinct vehicle heading vs. travel direction during Chapter 06 Sideways
 * - Side-by-side two-car racing choreography during Chapter 05 Velocity
 */

export type JeskoChapterId =
  | 'awakening'
  | 'lighting'
  | 'aerodynamics'
  | 'engine-sound'
  | 'velocity'
  | 'sideways'
  | 'wheels-brakes'
  | 'chroma'
  | 'return';

export interface JeskoChapterDefinition {
  index: number; // 1..9
  number: string; // '01'..'09'
  id: JeskoChapterId;
  title: string;
  subtitle: string;
  serifAccent: string;
  description: string;
  startProgress: number; // 0..1
  endProgress: number;   // 0..1
}

export const JESKO_MASTER_CHAPTERS: JeskoChapterDefinition[] = [
  {
    index: 1,
    number: '01',
    id: 'awakening',
    title: 'AWAKENING',
    subtitle: 'SILHOUETTE TO CARBON REVEAL · STATIONARY FRONT 3/4',
    serifAccent: 'The Silhouette',
    description:
      'Stationary in the dark studio. As you scroll, environmental light traces the top-mounted twin-profile rear wing, exposes the carbon-fibre bodywork, activates the daytime running lights and LED headlights, and glides from front splitter to side profile.',
    startProgress: 0.0,
    endProgress: 0.1,
  },
  {
    index: 2,
    number: '02',
    id: 'lighting',
    title: 'LIGHT & DESIGN',
    subtitle: 'CURVED LED DRL · HEADLIGHT HOUSING · REAR BRAKE & INDICATOR ARRAYS',
    serifAccent: 'Precision Optics',
    description:
      'Authentic Koenigsegg Jesko Attack lighting architecture: sweeping front LED daytime running lights, multi-element projector housings, side-mirror turn indicators, and rear LED tail and high-mount wing brake illumination.',
    startProgress: 0.1,
    endProgress: 0.2,
  },
  {
    index: 3,
    number: '03',
    id: 'aerodynamics',
    title: 'THE AERODYNAMIC ANATOMY',
    subtitle: 'ACTIVE TWIN-PROFILE REAR WING · ENLARGED SPLITTER · 1,400 KG DOWNFORCE',
    serifAccent: '1,400 kg Downforce',
    description:
      'Engineered for maximum track downforce: an active top-mounted twin-profile rear wing suspended from swan-neck supports, enlarged front splitter with active independent underbody aero flaps, side front and skirt winglets, and a deep Venturi rear diffuser.',
    startProgress: 0.2,
    endProgress: 0.3,
  },
  {
    index: 4,
    number: '04',
    id: 'engine-sound',
    title: 'THE SOUND OF POWER',
    subtitle: '5.0L TWIN-TURBO V8 · 180° FLAT-PLANE CRANK · 8,500 RPM REDLINE',
    serifAccent: '1,600 hp on E85',
    description:
      'A 5.0-litre twin-turbocharged aluminium V8 with a 180-degree flat-plane crankshaft producing 1,280 hp on standard gasoline and 1,600 hp / 1,500 Nm on E85 biofuel, mated to the 9-speed Koenigsegg Light Speed Transmission (LST).',
    startProgress: 0.3,
    endProgress: 0.4,
  },
  {
    index: 5,
    number: '05',
    id: 'velocity',
    title: 'VELOCITY',
    subtitle: 'SIDE-BY-SIDE JESKO ATTACK DUEL · PLAYER CAR VS. GHOST CAR',
    serifAccent: 'Dual Launch',
    description:
      'Two complete Koenigsegg Jesko Attack vehicles stage side-by-side: your commissioned specification alongside the semi-transparent blue-white Ghost car. Scroll through approach, brake hold, 3-2-1 countdown, launch, side-by-side acceleration, and overtaking.',
    startProgress: 0.4,
    endProgress: 0.52,
  },
  {
    index: 6,
    number: '06',
    id: 'sideways',
    title: 'SIDEWAYS',
    subtitle: 'CONTROLLED OVERSTEER · SLIP ANGLE · COUNTER-STEER & TRACTION RECOVERY',
    serifAccent: 'Electronic Differential',
    description:
      'Governed by the Koenigsegg Electronic Differential. Watch the Jesko Attack approach the apex, turn in, progressively shed rear traction into controlled oversteer with genuine front-wheel counter-steer and rear tyre smoke, then recover grip along the exit line.',
    startProgress: 0.52,
    endProgress: 0.64,
  },
  {
    index: 7,
    number: '07',
    id: 'wheels-brakes',
    title: 'ENGINEERED TO THE EDGE',
    subtitle: '20" FRONT / 21" REAR · FORGED ALUMINIUM VS. AIRCORE CARBON · 410MM CERAMIC BRAKES',
    serifAccent: 'Unsprung Precision',
    description:
      'Staggered 20 × 9.5" front (265/35 R20) and 21 × 12.5" rear (325/30 R21) Michelin Pilot Sport Cup 2 / Cup 2 R tyres, available with Forged Aluminium or optional Koenigsegg Aircore hollow carbon-fibre centre-locking wheels over 410 mm 6-piston front and 395 mm 4-piston rear carbon-ceramic discs.',
    startProgress: 0.64,
    endProgress: 0.74,
  },
  {
    index: 8,
    number: '08',
    id: 'chroma',
    title: 'CHROMA',
    subtitle: 'DOCUMENTED CUSTOMER & FACTORY REFERENCE CONFIGURATIONS · PBR CLEARCOAT & CARBON',
    serifAccent: 'Bespoke Finishes',
    description:
      'Explore documented Koenigsegg Jesko Attack reference configurations across Gloss, Matte, Metallic, and Exposed Carbon finishes while preserving authentic carbon-fibre weave, glass, wheels, tyres, brake calipers, and lighting.',
    startProgress: 0.74,
    endProgress: 0.88,
  },
  {
    index: 9,
    number: '09',
    id: 'return',
    title: 'RETURN',
    subtitle: 'FINAL CINEMATIC REVEAL · OFFICIAL TECHNICAL SPECIFICATIONS',
    serifAccent: 'Engineering Masterpiece',
    description:
      'The Jesko Attack settles into its final stationary three-quarter stance under studio lights. Review the complete official technical specification manifest or return 180° to The Garage workstation.',
    startProgress: 0.88,
    endProgress: 1.0,
  },
];

/**
 * Official Koenigsegg Jesko Attack Technical Specifications (Part 1 Source of Truth)
 * Source: https://www.koenigsegg.com/model/jesko-attack & technical-specifications-jesko-attack
 */
export const OFFICIAL_JESKO_ATTACK_SPECS = {
  engine: {
    configuration: '5.0-litre twin-turbocharged V8, aluminium block & heads',
    crankshaft: '180-degree flat-plane crankshaft (12.5 kg milled steel billet)',
    powerGasoline: '1,280 hp @ 7,800 rpm',
    powerE85: '1,600 hp @ 7,800 rpm (E85 biofuel)',
    maxTorque: '1,500 Nm @ 5,100 rpm (1,000 Nm from 2,700 to 6,170 rpm)',
    redline: '8,500 rpm',
  },
  transmission: {
    gearbox: '9-speed Koenigsegg Light Speed Transmission (LST) · 7 wet multi-disc clutches',
    differential: 'Koenigsegg Electronic Differential (KED)',
    shiftSystem: 'Ultimate Power On Demand (UPOD) simultaneous clutch actuation',
  },
  aerodynamics: {
    rearWing: 'Active top-mounted twin-profile rear wing on swan-neck supports',
    frontSplitter: 'Enlarged carbon-fibre front splitter with active independent underbody aero flaps',
    winglets: 'Side front aero winglets & side skirt winglets',
    diffuser: 'Large rear Venturi diffuser with vertical strakes',
    maxDownforce: '1,400 kg maximum aerodynamic downforce (800 kg @ 250 km/h, 1,000 kg @ 275 km/h)',
  },
  dimensions: {
    length: '4,626 mm',
    width: '2,030 mm',
    height: '1,210 mm',
    wheelbase: '2,700 mm',
  },
  wheels: {
    front: '20 × 9.5 inches (Centre-locking)',
    rear: '21 × 12.5 inches (Centre-locking)',
    optionA: 'Forged aluminium wheels (Standard)',
    optionB: 'Optional Koenigsegg Aircore hollow carbon-fibre wheels',
  },
  tyres: {
    front: '265/35 R20',
    rear: '325/30 R21',
    standard: 'Michelin Pilot Sport Cup 2',
    optional: 'Michelin Pilot Sport Cup 2 R',
  },
  brakes: {
    front: '410 mm × 38 mm ventilated carbon-ceramic discs · 6-piston calipers',
    rear: '395 mm × 32 mm ventilated carbon-ceramic discs · 4-piston calipers',
  },
} as const;

export interface JeskoTimelineEvaluation {
  globalProgress: number; // 0..1
  chapterIndex: number;   // 1..10
  chapterId: JeskoChapterId;
  chapterProgress: number; // 0..1 within chapter

  // Camera
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  cameraFov: number;

  // Player Jesko Attack
  playerPos: [number, number, number];
  playerHeadingRad: number;
  travelDirectionRad: number;
  frontSteerAngleRad: number;
  wheelSpinRateRadPerSec: number;
  rearSpinMultiplier: number;
  wingPitchDeg: number;
  wingConfigLabel:
    | 'NORMAL CONFIGURATION (0°)'
    | 'INCREASED DOWNFORCE (+12° · 1,400 KG)'
    | 'AERODYNAMIC BRAKING (+25°)';
  doorsOpen0to1: number;

  // Lighting & Studio
  studioKeyIntensity: number;
  studioRimIntensity: number;
  lightingMode: 'off' | 'drl' | 'headlights' | 'brakes' | 'indicators';
  headlightIntensity: number;
  brakeIntensity: number;
  indicatorIntensity: number;
  revealStageLabel: string;

  // Telemetry & Instrument Readouts
  engineRpm: number;
  speedKmh: number;
  gear: number;
  drivingMode: 'COMFORT' | 'TRACK' | 'ATTACK // E85';
  longitudinalG: number;
  lateralG: number;
  slipAngleDeg: number;
  rearGripPct: number;
  smokeIntensity0to1: number;
  vibrationAmplitude: number;

  // Chapter 05 Ghost Car (Side-by-Side Racing)
  ghostVisible: boolean;
  ghostOpacity0to1: number;
  ghostPos: [number, number, number];
  racePhaseLabel: string;
  countdownValue: string | null;

  // Chapter 07 & 08 Inspection State
  wheelInspectionTarget: 'front-20' | 'rear-21';
  chromaPaintIndex: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const u = clamp01(t);
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}

/**
 * Pure master timeline evaluator. Given `rawProgress` in `[0, 1]`, computes the exact
 * coordinated state for Camera, Player Jesko, Ghost Jesko, Wing, Lights, Wheels, Drift, and Telemetry.
 * Works identically scrolling forward (`0 -> 1`) or scrolling backward (`1 -> 0`).
 */
export function evaluateJeskoTimeline(rawProgress: number): JeskoTimelineEvaluation {
  const p = clamp01(rawProgress);

  let activeCh = JESKO_MASTER_CHAPTERS[0];
  for (const ch of JESKO_MASTER_CHAPTERS) {
    if (p >= ch.startProgress && p <= ch.endProgress) {
      activeCh = ch;
      break;
    }
  }
  const span = Math.max(0.0001, activeCh.endProgress - activeCh.startProgress);
  const t = clamp01((p - activeCh.startProgress) / span);

  // Baseline defaults (stationary car at origin facing +Z)
  let cameraPos: [number, number, number] = [2.9, 1.08, 3.8];
  let cameraTarget: [number, number, number] = [0, 0.52, 0.1];
  let cameraFov = 40;

  let playerPos: [number, number, number] = [0, 0, 0];
  let playerHeadingRad = 0;
  let travelDirectionRad = 0;
  let frontSteerAngleRad = 0;
  let wheelSpinRateRadPerSec = 0;
  let rearSpinMultiplier = 1.0;
  let wingPitchDeg = 0;
  let wingConfigLabel: JeskoTimelineEvaluation['wingConfigLabel'] = 'NORMAL CONFIGURATION (0°)';
  let doorsOpen0to1 = 0;

  let studioKeyIntensity = 8.2;
  let studioRimIntensity = 5.5;
  let lightingMode: JeskoTimelineEvaluation['lightingMode'] = 'headlights';
  let headlightIntensity = 2.6;
  let brakeIntensity = 1.2;
  let indicatorIntensity = 0;
  let revealStageLabel = 'FULL STUDIO ILLUMINATION';

  let engineRpm = 1250;
  let speedKmh = 0;
  let gear = 1;
  let drivingMode: JeskoTimelineEvaluation['drivingMode'] = 'TRACK';
  let longitudinalG = 0.0;
  let lateralG = 0.0;
  let slipAngleDeg = 0;
  let rearGripPct = 100;
  let smokeIntensity0to1 = 0;
  let vibrationAmplitude = 0;

  let ghostVisible = false;
  let ghostOpacity0to1 = 0;
  let ghostPos: [number, number, number] = [-2.55, 0, 0];
  let racePhaseLabel = 'STANDBY';
  let countdownValue: string | null = null;

  let wheelInspectionTarget: 'front-20' | 'rear-21' = 'front-20';
  let chromaPaintIndex = 0;

  switch (activeCh.id) {
    case 'awakening': {
      // Chapter 01 Awakening: Stationary Jesko Attack in front of giant 3D "JESKO" wall,
      // transitioning smoothly from wide hero front stance toward the wide Origin studio framing.
      lightingMode = 'headlights';
      studioKeyIntensity = 8.6;
      studioRimIntensity = 5.8;
      headlightIntensity = 3.2;
      brakeIntensity = 1.6;
      cameraFov = lerp(36, 34, t);

      if (t < 0.35) {
        const u = t / 0.35;
        revealStageLabel = '01 AWAKENING // A BEAST RESURRECTED';
        cameraPos = lerpVec3([0.0, 1.32, 6.35], [1.45, 1.55, 7.65], u);
        cameraTarget = lerpVec3([0, 0.88, 0], [0, 0.96, 0], u);
      } else if (t < 0.72) {
        const u = (t - 0.35) / 0.37;
        revealStageLabel = 'CARBON-FIBRE MONOCOQUE & CURVED LED DRL SIGNATURE';
        cameraPos = lerpVec3([1.45, 1.55, 7.65], [2.85, 1.78, 9.25], u);
        cameraTarget = lerpVec3([0, 0.96, 0], [0, 1.02, 0], u);
      } else {
        const u = (t - 0.72) / 0.28;
        revealStageLabel = 'TRANSITION TO ORIGIN // FULL STUDIO SILHOUETTE';
        cameraPos = lerpVec3([2.85, 1.78, 9.25], [0.55, 2.15, 11.2], u);
        cameraTarget = lerpVec3([0, 1.02, 0], [0, 1.12, 0], u);
      }
      break;
    }

    case 'lighting': {
      // Chapter 02 Origin & Illumination: Wide cinematic studio distance (z ~ 10.4 - 11.4, fov 34)
      // with the overhead rectangular studio softbox directly above the Jesko Attack and an empty screen.
      cameraFov = 34;
      studioKeyIntensity = 9.2;
      studioRimIntensity = 6.4;

      if (t < 0.25) {
        const u = t / 0.25;
        lightingMode = 'drl';
        headlightIntensity = lerp(1.4, 2.2, u);
        brakeIntensity = 1.1;
        revealStageLabel = 'ORIGIN // THIRTY YEARS OF ÄNGELHOLM OBSESSION';
        cameraPos = lerpVec3([0.55, 2.15, 11.2], [0.15, 2.08, 10.85], u);
        cameraTarget = [0, 1.12, 0];
      } else if (t < 0.5) {
        const u = (t - 0.25) / 0.25;
        lightingMode = 'headlights';
        headlightIntensity = lerp(2.2, 3.5, u);
        brakeIntensity = 1.4;
        revealStageLabel = 'NAMED AFTER JESKO VON KOENIGSEGG // THE FATHER WHO BELIEVED';
        cameraPos = lerpVec3([0.15, 2.08, 10.85], [-0.45, 1.98, 10.45], u);
        cameraTarget = [0, 1.08, 0];
      } else if (t < 0.75) {
        const u = (t - 0.5) / 0.25;
        lightingMode = 'indicators';
        headlightIntensity = 2.8;
        brakeIntensity = 1.8;
        indicatorIntensity = 3.8;
        revealStageLabel = '1,600 HORSEPOWER · 1,400 KG DOWNFORCE · CURVED LED SIGNATURE';
        cameraPos = lerpVec3([-0.45, 1.98, 10.45], [-2.35, 1.65, 8.65], u);
        cameraTarget = lerpVec3([0, 1.08, 0], [0, 0.82, 0], u);
      } else {
        const u = (t - 0.75) / 0.25;
        lightingMode = 'brakes';
        headlightIntensity = 2.6;
        brakeIntensity = lerp(2.4, 4.6, u);
        revealStageLabel = 'IT REMEMBERS // OVERHEAD STUDIO LIGHT & REAR SIGNATURE';
        cameraPos = lerpVec3([-2.35, 1.65, 8.65], [-3.45, 1.42, 6.25], u);
        cameraTarget = lerpVec3([0, 0.82, 0], [0, 0.68, 0], u);
      }
      break;
    }

    case 'aerodynamics': {
      // PART 4: Active Top-Mounted Twin-Profile Rear Wing, Enlarged Front Splitter, Underbody Flaps & Rear Diffuser
      // Wing articulates around its mechanical pivot: Normal (0°) -> Increased Downforce (+12°) -> Braking (+25°)
      if (t < 0.34) {
        const u = t / 0.34;
        wingPitchDeg = lerp(0, 12, u);
        wingConfigLabel = u < 0.4 ? 'NORMAL CONFIGURATION (0°)' : 'INCREASED DOWNFORCE (+12° · 1,400 KG)';
        revealStageLabel = 'ENLARGED FRONT SPLITTER, UNDERBODY FLAPS & SIDE WINGLETS';
        cameraPos = lerpVec3([2.35, 0.72, 3.25], [2.85, 0.85, 1.15], u);
        cameraTarget = lerpVec3([0, 0.35, 1.65], [0, 0.48, 0.2], u);
      } else if (t < 0.68) {
        const u = (t - 0.34) / 0.34;
        wingPitchDeg = 12;
        wingConfigLabel = 'INCREASED DOWNFORCE (+12° · 1,400 KG)';
        revealStageLabel = 'ACTIVE TOP-MOUNTED TWIN-PROFILE REAR WING & SWAN-NECK SUPPORTS';
        cameraPos = lerpVec3([2.85, 0.85, 1.15], [2.15, 1.28, -3.25], u);
        cameraTarget = lerpVec3([0, 0.48, 0.2], [0, 0.96, -1.75], u);
      } else {
        const u = (t - 0.68) / 0.32;
        wingPitchDeg = lerp(12, 25, u);
        wingConfigLabel = 'AERODYNAMIC BRAKING (+25°)';
        brakeIntensity = 4.2;
        revealStageLabel = 'REAR VENTURI DIFFUSER, FINS, INCONEL EXHAUST & AERO BRAKING';
        cameraPos = lerpVec3([2.15, 1.28, -3.25], [-1.85, 0.78, -3.55], u);
        cameraTarget = [0, 0.62, -1.92];
      }
      break;
    }

    case 'engine-sound': {
      // PART 5: 5.0L Twin-Turbo V8 (1,280 hp gas / 1,600 hp E85 · 8,500 RPM Redline)
      // Sequence: Silence (0..0.12) -> Ignition/Cold Start (0.12..0.28) -> Idle (0.28..0.45) -> Progressive Revs to 8,500 RPM (0.45..0.82) -> LST Upshift & Acceleration (0.82..1.0)
      drivingMode = 'ATTACK // E85';
      cameraPos = lerpVec3([-2.15, 1.22, -2.95], [1.95, 1.32, -2.65], t);
      cameraTarget = [0, 0.66, -1.25];
      wingPitchDeg = 8;

      if (t < 0.12) {
        engineRpm = 0;
        gear = 0;
        revealStageLabel = 'SILENCE // PRE-IGNITION TELEMETRY CHECK';
      } else if (t < 0.28) {
        const u = (t - 0.12) / 0.16;
        engineRpm = Math.round(lerp(600, 3200, Math.sin(u * Math.PI)));
        gear = 0;
        vibrationAmplitude = 0.008;
        revealStageLabel = 'COLD START // 180° FLAT-PLANE CRANKSHAFT BARK';
      } else if (t < 0.45) {
        engineRpm = 1350;
        gear = 1;
        vibrationAmplitude = 0.003;
        revealStageLabel = 'FLAT-PLANE V8 IDLE // ZERO FLYWHEEL MASS';
      } else if (t < 0.82) {
        const u = (t - 0.45) / 0.37;
        engineRpm = Math.round(lerp(1350, 8500, u));
        gear = u < 0.5 ? 2 : 3;
        vibrationAmplitude = lerp(0.004, 0.014, u);
        revealStageLabel = `PROGRESSIVE THROTTLE REV // ${engineRpm} RPM (8,500 REDLINE)`;
      } else {
        const u = (t - 0.82) / 0.18;
        engineRpm = Math.round(lerp(6400, 8350, u));
        gear = 4;
        speedKmh = Math.round(lerp(45, 168, u));
        wheelSpinRateRadPerSec = 14 + u * 22;
        vibrationAmplitude = 0.009;
        revealStageLabel = '9-SPEED LIGHT SPEED TRANSMISSION (LST) // UPOD SHIFT';
      }
      break;
    }

    case 'velocity': {
      // PART 6: Side-by-Side Racing (Player Car at x = +1.35 vs Ghost Car at x = -1.35)
      // Sequence:
      // 0.00-0.15: Both cars approach starting line & stop; brake lights illuminate
      // 0.15-0.30: Countdown 3, 2, 1
      // 0.30-0.55: Launch! Wheels rotate with speed; Ghost moves slightly ahead
      // 0.55-0.82: Cinematic overtaking sequence — Player Jesko engages UPOD and overtakes Ghost
      // 0.82-1.00: Wide shot showing both complete Jesko Attack vehicles at velocity
      ghostVisible = true;
      ghostOpacity0to1 = 1.0;
      drivingMode = 'ATTACK // E85';
      wingPitchDeg = 12;
      wingConfigLabel = 'INCREASED DOWNFORCE (+12° · 1,400 KG)';

      const playerLaneX = 1.32;
      const ghostLaneX = -1.32;

      if (t < 0.15) {
        const u = t / 0.15;
        const approachZ = lerp(-3.5, 0, u);
        playerPos = [playerLaneX, 0, approachZ];
        ghostPos = [ghostLaneX, 0, approachZ];
        speedKmh = Math.round(lerp(42, 0, u));
        engineRpm = Math.round(lerp(2200, 1400, u));
        wheelSpinRateRadPerSec = lerp(8, 0, u);
        lightingMode = 'brakes';
        brakeIntensity = 4.6;
        racePhaseLabel = 'APPROACHING STARTING LINE // BRAKE HOLD';
        cameraPos = [0, 1.35, 5.2];
        cameraTarget = [0, 0.55, approachZ];
      } else if (t < 0.30) {
        const u = (t - 0.15) / 0.15;
        playerPos = [playerLaneX, 0, 0];
        ghostPos = [ghostLaneX, 0, 0];
        speedKmh = 0;
        engineRpm = Math.round(lerp(3200, 6800, u));
        lightingMode = 'brakes';
        brakeIntensity = 4.8;
        countdownValue = u < 0.33 ? '3' : u < 0.66 ? '2' : '1';
        racePhaseLabel = `LAUNCH CONTROL ARMED // COUNTDOWN ${countdownValue}`;
        cameraPos = lerpVec3([0, 1.35, 5.2], [3.4, 1.15, 3.8], u);
        cameraTarget = [0, 0.55, 0];
      } else if (t < 0.55) {
        const u = (t - 0.30) / 0.25;
        // Both launch forward; Ghost surges slightly ahead initially
        playerPos = [playerLaneX, 0, lerp(0, 1.2, u)];
        ghostPos = [ghostLaneX, 0, lerp(0, 1.85, u)];
        speedKmh = Math.round(lerp(0, 195, u));
        engineRpm = Math.round(lerp(5800, 8400, u));
        gear = u < 0.35 ? 1 : u < 0.7 ? 2 : 3;
        longitudinalG = Number(lerp(1.48, 1.18, u).toFixed(2));
        wheelSpinRateRadPerSec = lerp(12, 38, u);
        lightingMode = 'headlights';
        brakeIntensity = 1.2;
        countdownValue = u < 0.2 ? 'LAUNCH' : null;
        racePhaseLabel = 'SIDE-BY-SIDE LAUNCH // GHOST CAR ALONGSIDE';
        cameraPos = lerpVec3([3.6, 1.1, 3.6], [3.9, 1.05, 1.2], u);
        cameraTarget = [0, 0.55, 1.1];
      } else if (t < 0.82) {
        const u = (t - 0.55) / 0.27;
        // Cinematic overtaking sequence: Player Jesko pulls past Ghost Jesko
        playerPos = [playerLaneX, 0, lerp(1.2, 2.35, u)];
        ghostPos = [ghostLaneX, 0, lerp(1.85, 0.55, u)];
        speedKmh = Math.round(lerp(195, 318, u));
        engineRpm = Math.round(lerp(7200, 8480, u));
        gear = u < 0.4 ? 5 : u < 0.75 ? 6 : 7;
        longitudinalG = Number(lerp(1.12, 0.86, u).toFixed(2));
        wheelSpinRateRadPerSec = lerp(38, 56, u);
        racePhaseLabel = 'OVERTAKING SEQUENCE // 1,600 HP E85 SURGE';
        cameraPos = lerpVec3([3.9, 1.05, 1.2], [-3.8, 1.12, 4.4], u);
        cameraTarget = [0, 0.55, 1.45];
      } else {
        const u = (t - 0.82) / 0.18;
        playerPos = [playerLaneX, 0, lerp(2.35, 2.1, u)];
        ghostPos = [ghostLaneX, 0, lerp(0.55, 0.85, u)];
        speedKmh = Math.round(lerp(318, 354, u));
        engineRpm = 8240;
        gear = 8;
        longitudinalG = 0.68;
        wheelSpinRateRadPerSec = 60;
        racePhaseLabel = 'WIDE TELEMETRY SHOT // DUAL JESKO ATTACK FORMATION';
        cameraPos = lerpVec3([-3.8, 1.12, 4.4], [0, 2.15, 6.45], u);
        cameraTarget = [0, 0.52, 1.25];
        cameraFov = 46;
      }
      break;
    }

    case 'sideways': {
      // PART 7: Realistic Drift Experience (Never spins around its centre!)
      // Distinguishes vehicle heading (`playerHeadingRad`) from travel direction (`travelDirectionRad`)
      // Sequence:
      // 0.00-0.20: Vehicle approaches corner along entry line, accelerates
      // 0.20-0.42: Turn-in & progressive rear grip decrease
      // 0.42-0.75: Controlled oversteer — rear steps outward (slip angle up to 28°), front wheels counter-steer (-24°), rear tyre smoke trails behind
      // 0.75-1.00: Traction recovery — Koenigsegg Electronic Differential stabilises yaw along exit line
      drivingMode = 'TRACK';
      wingPitchDeg = 12;
      wingConfigLabel = 'INCREASED DOWNFORCE (+12° · 1,400 KG)';

      // Curved corner trajectory arc in X/Z plane
      const cornerArcAngle = lerp(-0.42, 0.52, t);
      const trackRadius = 6.2;
      const trackX = Math.sin(cornerArcAngle) * trackRadius * 0.38;
      const trackZ = (t - 0.5) * 3.2;
      playerPos = [trackX, 0, trackZ];
      travelDirectionRad = cornerArcAngle * 0.65;

      // Bell-curve oversteer slip angle peaking at mid-corner (t = 0.58)
      const driftEnvelope =
        t < 0.18
          ? 0
          : t < 0.78
            ? Math.sin(((t - 0.18) / 0.6) * Math.PI)
            : Math.max(0, 1 - (t - 0.78) / 0.22) * 0.25;

      const slipRad = driftEnvelope * 0.48; // up to ~27.5 deg oversteer yaw offset
      playerHeadingRad = travelDirectionRad + slipRad; // Rear steps outward relative to travel vector!
      frontSteerAngleRad = -slipRad * 0.88; // Front wheels counter-steer into the slide!

      slipAngleDeg = Math.round((slipRad * 180) / Math.PI);
      rearGripPct = Math.round(100 - driftEnvelope * 62); // Drops to 38% at peak slip, recovers to 100%
      smokeIntensity0to1 = clamp01((driftEnvelope - 0.15) * 1.25);
      rearSpinMultiplier = 1.0 + driftEnvelope * 0.85; // Rear wheels spin faster than road speed under slip
      wheelSpinRateRadPerSec = 26 + driftEnvelope * 24;

      speedKmh = Math.round(lerp(118, 146, Math.sin(t * Math.PI)));
      engineRpm = Math.round(5200 + driftEnvelope * 2950);
      gear = 3;
      lateralG = Number((driftEnvelope * 1.42).toFixed(2));

      if (t < 0.2) {
        revealStageLabel = 'CORNER APPROACH // ENTRY VELOCITY & TURN-IN';
      } else if (t < 0.45) {
        revealStageLabel = 'PROGRESSIVE REAR GRIP LOSS // OVERSTEER INITIATION';
      } else if (t < 0.76) {
        revealStageLabel = `CONTROLLED OVERSTEER // ${slipAngleDeg}° SLIP ANGLE & COUNTER-STEER`;
      } else {
        revealStageLabel = 'TRACTION RECOVERY // ELECTRONIC DIFFERENTIAL STABILISATION';
      }

      cameraPos = [trackX + 3.65, 1.08, trackZ + 3.45];
      cameraTarget = [trackX, 0.48, trackZ];
      cameraFov = 44;
      break;
    }

    case 'wheels-brakes': {
      // PART 8: Engineered to the Edge — Wheels, Rims, Tyres & Carbon-Ceramic Brakes
      // First half inspects Front 20 x 9.5" (265/35 R20) & 410mm 6-piston caliper at (0.85, 0.35, +1.29)
      // Second half glides to Rear 21 x 12.5" (325/30 R21) & 395mm 4-piston caliper at (0.82, 0.36, -1.40)
      if (t < 0.5) {
        const u = t / 0.5;
        wheelInspectionTarget = 'front-20';
        revealStageLabel = 'FRONT AXLE // 20 × 9.5" WHEEL · 265/35 R20 · 410MM 6-PISTON CERAMIC DISC';
        cameraPos = lerpVec3([2.45, 0.58, 1.65], [1.92, 0.44, 1.32], u);
        cameraTarget = [0.65, 0.35, 1.29];
        cameraFov = 34;
      } else {
        const u = (t - 0.5) / 0.5;
        wheelInspectionTarget = 'rear-21';
        revealStageLabel = 'REAR AXLE // 21 × 12.5" WHEEL · 325/30 R21 · 395MM 4-PISTON CERAMIC DISC';
        cameraPos = lerpVec3([1.92, 0.44, 1.32], [2.05, 0.46, -1.38], u);
        cameraTarget = lerpVec3([0.65, 0.35, 1.29], [0.65, 0.36, -1.40], u);
        cameraFov = 34;
      }
      break;
    }

    case 'chroma': {
      // PART 9: Chroma — Stationary vehicle while camera slowly moves around it, synchronised with scroll
      chromaPaintIndex = Math.min(7, Math.floor(t * 8));
      const orbitAngle = lerp(0.45, 2.65, t);
      const radius = 4.55;
      cameraPos = [
        Math.sin(orbitAngle) * radius,
        1.08,
        Math.cos(orbitAngle) * radius,
      ];
      cameraTarget = [0, 0.52, 0];
      cameraFov = 40;
      wingPitchDeg = 8;
      revealStageLabel = 'BESPOKE PAINT & CARBON ATELIER // SCROLL-SYNCHRONISED FINISHES';
      break;
    }

    case 'return':
    default: {
      // Final Reveal — Stationary front 3/4 stance, camera pulls slowly away, doors stay closed
      doorsOpen0to1 = 0;
      wingPitchDeg = 10;
      lightingMode = 'headlights';
      headlightIntensity = 3.2;
      brakeIntensity = 1.8;
      studioKeyIntensity = 8.8;
      studioRimIntensity = 6.2;
      cameraPos = lerpVec3([3.45, 1.15, 4.35], [3.95, 1.32, 5.15], t);
      cameraTarget = [0, 0.5, 0.05];
      cameraFov = 42;
      revealStageLabel = 'FINAL CINEMATIC STANCE // KOENIGSEGG JESKO ATTACK';
      break;
    }
  }

  return {
    globalProgress: p,
    chapterIndex: activeCh.index,
    chapterId: activeCh.id,
    chapterProgress: t,
    cameraPos,
    cameraTarget,
    cameraFov,
    playerPos,
    playerHeadingRad,
    travelDirectionRad,
    frontSteerAngleRad,
    wheelSpinRateRadPerSec,
    rearSpinMultiplier,
    wingPitchDeg,
    wingConfigLabel,
    doorsOpen0to1,
    studioKeyIntensity,
    studioRimIntensity,
    lightingMode,
    headlightIntensity,
    brakeIntensity,
    indicatorIntensity,
    revealStageLabel,
    engineRpm,
    speedKmh,
    gear,
    drivingMode,
    longitudinalG,
    lateralG,
    slipAngleDeg,
    rearGripPct,
    smokeIntensity0to1,
    vibrationAmplitude,
    ghostVisible,
    ghostOpacity0to1,
    ghostPos,
    racePhaseLabel,
    countdownValue,
    wheelInspectionTarget,
    chromaPaintIndex,
  };
}
