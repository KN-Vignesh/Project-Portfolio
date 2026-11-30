/**
 * Pure Telemetry, Quarter-Mile Drag Physics, Timeslip Formatter & Drift Scoring Engine
 * for the 2023 Koenigsegg Jesko Attack ("The Ghost").
 * Decoupled from DOM/WebGL so it can be unit-tested in Node.js (`node:test`).
 */

export const QUARTER_MILE_METERS = 402.336; // 1,320 ft
export const SPLIT_DISTANCES_METERS = {
  ft60: 18.288,
  ft330: 100.584,
  eighth: 201.168,
  ft1000: 304.8,
  quarter: 402.336,
} as const;

export interface LaneSplitTimes {
  rtMs: number;
  ft60: number;
  ft330: number;
  eighth: number;
  eighthKmh: number;
  ft1000: number;
  quarterEt: number;
  trapKmh: number;
}

export interface TwoLaneTimeslip {
  opponentName: string;
  isShadowReplay: boolean;
  winner: 'you' | 'opponent';
  marginSeconds: number;
  you: LaneSplitTimes;
  opponent: LaneSplitTimes;
  timestampIso: string;
}

export interface DragRunState {
  distanceM: number;
  speedKmh: number;
  rpm: number;
  gear: number; // 1..9
  longitudinalG: number;
  peakG: number;
  elapsedSec: number;
  rtMs: number;
  splits: Partial<LaneSplitTimes>;
  finished: boolean;
}

// 9-Speed Light Speed Transmission (LST) max speed (km/h) per gear at 8,500 RPM redline
export const LST_GEAR_MAX_KMH = [0, 86, 134, 182, 232, 280, 326, 368, 408, 448] as const;

export function createInitialDragRunState(rtMs: number = 145): DragRunState {
  return {
    distanceM: 0,
    speedKmh: 0,
    rpm: 1100,
    gear: 1,
    longitudinalG: 0,
    peakG: 0,
    elapsedSec: 0,
    rtMs,
    splits: { rtMs },
    finished: false,
  };
}

/**
 * Advances the Jesko Attack 1,600 HP quarter-mile telemetry by `dt` seconds.
 * When `autoShift` is true (or player shifts near optimal 7,800-8,400 RPM), it achieves ~8.6s @ 285+ km/h.
 */
export function stepDragRunState(
  prev: DragRunState,
  dt: number,
  options: { autoShift?: boolean; throttle?: number } = {}
): DragRunState {
  if (prev.finished || dt <= 0) return prev;

  const throttle = options.throttle ?? 1.0;
  const nextElapsed = prev.elapsedSec + dt;
  let gear = prev.gear;
  const gearMaxSpeed = LST_GEAR_MAX_KMH[gear] || 448;

  // Base acceleration curve for 1,600 HP / 1,420 kg Jesko Attack on Michelin Cup 2 R
  const speedRatioInGear = Math.min(1.06, prev.speedKmh / gearMaxSpeed);
  const currentRpm = Math.min(8500, Math.round(2400 + speedRatioInGear * 6100));

  // If over-revving past 8,400 RPM without upshifting, rev limiter cuts acceleration
  const hittingLimiter = !options.autoShift && currentRpm >= 8420 && gear < 9;
  const torqueFactor =
    currentRpm >= 6800 && currentRpm <= 8350
      ? 1.12
      : hittingLimiter
        ? 0.15
        : 0.94;

  // Base m/s^2 acceleration (launch ~1.52G, reaching ~282 km/h at 402.34m in ~8.65s)
  const aeroDrag = 0.000095 * (prev.speedKmh * prev.speedKmh);
  const baseAccelMs2 = Math.max(4.5, (15.4 - gear * 0.42) * torqueFactor * throttle - aeroDrag);
  const longitudinalG = Number((baseAccelMs2 / 9.80665).toFixed(2));
  const peakG = Math.max(prev.peakG, longitudinalG);

  const deltaSpeedKmh = baseAccelMs2 * 3.6 * dt;
  const nextSpeedKmh = Math.min(435, prev.speedKmh + deltaSpeedKmh);
  const avgSpeedMs = ((prev.speedKmh + nextSpeedKmh) * 0.5) / 3.6;
  const nextDistanceM = prev.distanceM + avgSpeedMs * dt;

  // Auto-shift in demo mode or UPOD assist
  if (options.autoShift && gear < 9 && nextSpeedKmh >= gearMaxSpeed * 0.94) {
    gear += 1;
  }

  const nextGearMax = LST_GEAR_MAX_KMH[gear] || 448;
  const nextRpm = Math.min(
    8500,
    Math.max(1200, Math.round(2600 + (nextSpeedKmh / nextGearMax) * 5850))
  );

  const splits: Partial<LaneSplitTimes> = { ...prev.splits };
  if (splits.ft60 === undefined && nextDistanceM >= SPLIT_DISTANCES_METERS.ft60) {
    splits.ft60 = Number(nextElapsed.toFixed(3));
  }
  if (splits.ft330 === undefined && nextDistanceM >= SPLIT_DISTANCES_METERS.ft330) {
    splits.ft330 = Number(nextElapsed.toFixed(3));
  }
  if (splits.eighth === undefined && nextDistanceM >= SPLIT_DISTANCES_METERS.eighth) {
    splits.eighth = Number(nextElapsed.toFixed(3));
    splits.eighthKmh = Number(nextSpeedKmh.toFixed(1));
  }
  if (splits.ft1000 === undefined && nextDistanceM >= SPLIT_DISTANCES_METERS.ft1000) {
    splits.ft1000 = Number(nextElapsed.toFixed(3));
  }

  let finished = false;
  if (nextDistanceM >= QUARTER_MILE_METERS) {
    finished = true;
    splits.quarterEt = Number(nextElapsed.toFixed(3));
    splits.trapKmh = Number(nextSpeedKmh.toFixed(1));
  }

  return {
    distanceM: Math.min(QUARTER_MILE_METERS, nextDistanceM),
    speedKmh: nextSpeedKmh,
    rpm: nextRpm,
    gear,
    longitudinalG,
    peakG,
    elapsedSec: nextElapsed,
    rtMs: prev.rtMs,
    splits,
    finished,
  };
}

/**
 * Generates a complete LaneSplitTimes record from a completed DragRunState or benchmark target ET.
 */
export function finalizeLaneSplits(run: DragRunState): LaneSplitTimes {
  const et = run.splits.quarterEt ?? Number(Math.max(8.35, run.elapsedSec).toFixed(3));
  const trap = run.splits.trapKmh ?? Number(Math.max(255, run.speedKmh).toFixed(1));
  return {
    rtMs: Math.round(run.rtMs),
    ft60: run.splits.ft60 ?? Number((et * 0.185).toFixed(3)),
    ft330: run.splits.ft330 ?? Number((et * 0.445).toFixed(3)),
    eighth: run.splits.eighth ?? Number((et * 0.658).toFixed(3)),
    eighthKmh: run.splits.eighthKmh ?? Number((trap * 0.81).toFixed(1)),
    ft1000: run.splits.ft1000 ?? Number((et * 0.845).toFixed(3)),
    quarterEt: et,
    trapKmh: trap,
  };
}

/**
 * Builds a complete Two-Lane Timeslip comparing the player's run against either
 * "Your Shadow" (saved best run) or the Ängelholm Factory Test Driver CPU benchmark.
 */
export function buildTwoLaneTimeslip(
  playerRun: DragRunState,
  shadowBestSplits: LaneSplitTimes | null
): TwoLaneTimeslip {
  const you = finalizeLaneSplits(playerRun);
  const opponent: LaneSplitTimes = shadowBestSplits ?? {
    rtMs: 162,
    ft60: 1.642,
    ft330: 3.984,
    eighth: 5.842,
    eighthKmh: 224.6,
    ft1000: 7.468,
    quarterEt: 8.884,
    trapKmh: 278.4,
  };

  const yourTotal = you.quarterEt + you.rtMs / 1000;
  const oppTotal = opponent.quarterEt + opponent.rtMs / 1000;
  const winner = yourTotal <= oppTotal ? 'you' : 'opponent';
  const marginSeconds = Number(Math.abs(yourTotal - oppTotal).toFixed(3));

  return {
    opponentName: shadowBestSplits ? 'YOUR SHADOW' : 'CPU // FACTORY DRIVER',
    isShadowReplay: Boolean(shadowBestSplits),
    winner,
    marginSeconds,
    you,
    opponent,
    timestampIso: new Date().toISOString(),
  };
}

export interface DriftTelemetryState {
  score: number;
  combo: number;
  bestCombo: number;
  tyreTempC: number;
  slipAngleDeg: number;
  donuts: number;
  cumulativeYawRad: number;
  carYawRad: number;
}

export function createInitialDriftState(): DriftTelemetryState {
  return {
    score: 0,
    combo: 1,
    bestCombo: 1,
    tyreTempC: 24,
    slipAngleDeg: 0,
    donuts: 0,
    cumulativeYawRad: 0,
    carYawRad: 0,
  };
}

/**
 * Advances Chapter 05 Sideways burnout/drift telemetry by `dt` seconds.
 */
export function stepDriftTelemetry(
  prev: DriftTelemetryState,
  dt: number,
  isBurning: boolean,
  steerInputMinus1To1: number = 0.65
): DriftTelemetryState {
  if (dt <= 0) return prev;

  if (!isBurning) {
    const cooledTemp = Math.max(24, prev.tyreTempC - dt * 11);
    const decayedAngle = Math.max(0, prev.slipAngleDeg - dt * 45);
    return {
      ...prev,
      combo: 1,
      tyreTempC: Number(cooledTemp.toFixed(1)),
      slipAngleDeg: Math.round(decayedAngle),
    };
  }

  const absSteer = Math.max(0.28, Math.min(1, Math.abs(steerInputMinus1To1)));
  const direction = steerInputMinus1To1 >= 0 ? 1 : -1;
  const targetSlip = Math.round(18 + absSteer * 24); // up to 42 deg slip angle
  const nextSlip = Math.round(prev.slipAngleDeg + (targetSlip - prev.slipAngleDeg) * Math.min(1, dt * 6));
  const nextTemp = Math.min(118, prev.tyreTempC + dt * (16 + absSteer * 14));

  const yawRate = (1.65 + absSteer * 1.45) * direction;
  const deltaYaw = Math.abs(yawRate * dt);
  const nextCumulativeYaw = prev.cumulativeYawRad + deltaYaw;
  const nextDonuts = Math.floor(nextCumulativeYaw / (Math.PI * 2));

  const nextCombo = Math.min(8, 1 + Math.floor(nextCumulativeYaw / (Math.PI * 0.85)));
  const nextBestCombo = Math.max(prev.bestCombo, nextCombo);
  const pointsAdded = Math.round((240 + nextSlip * 12) * nextCombo * dt);

  return {
    score: prev.score + pointsAdded,
    combo: nextCombo,
    bestCombo: nextBestCombo,
    tyreTempC: Number(nextTemp.toFixed(1)),
    slipAngleDeg: nextSlip,
    donuts: nextDonuts,
    cumulativeYawRad: nextCumulativeYaw,
    carYawRad: prev.carYawRad + yawRate * dt,
  };
}
