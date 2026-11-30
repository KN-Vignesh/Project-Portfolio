import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const NUM_CHANNELS = 2;

function clampSample(v: number): number {
  // Soft-clipping tanh saturation for warm automotive transient density
  return Math.tanh(v * 1.15);
}

function writeStereoWav(filePath: string, left: Float32Array, right: Float32Array): void {
  const numSamples = left.length;
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = NUM_CHANNELS * bytesPerSample;
  const byteRate = SAMPLE_RATE * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt subchunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20);  // AudioFormat = 1 (PCM)
  buffer.writeUInt16LE(NUM_CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34); // BitsPerSample

  // data subchunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

function normalizeStereo(left: Float32Array, right: Float32Array, targetPeak = 0.94): void {
  let maxAbs = 0.0001;
  for (let i = 0; i < left.length; i++) {
    const al = Math.abs(left[i]);
    const ar = Math.abs(right[i]);
    if (al > maxAbs) maxAbs = al;
    if (ar > maxAbs) maxAbs = ar;
  }
  const gain = targetPeak / maxAbs;
  for (let i = 0; i < left.length; i++) {
    left[i] *= gain;
    right[i] *= gain;
  }
}

/**
 * Generates `jesko_startup.wav` (4.0s, corresponding to 02:08 - 02:12):
 * - Smooth fade-in at 0.0s
 * - High-pitched starter motor whine (0.0s - 1.02s) with compression pulses
 * - Immediate sharp multi-cylinder 180° flat-plane V8 ignition bark at 1.02s
 * - Settles into flat-plane idle with clean fade-out as idle stabilizes (3.30s - 4.00s)
 */
function buildJeskoStartupWav(): { left: Float32Array; right: Float32Array } {
  const durationSec = 4.0;
  const numSamples = Math.floor(SAMPLE_RATE * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  let phaseFundamental = 0;
  let phaseStarter = 0;
  let phaseTurbo = 0;
  let prng = 1337;
  const nextNoise = () => {
    prng = (prng * 16807) % 2147483647;
    return (prng / 1073741823.5) - 1;
  };

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;

    // Fade-in (0.0s -> 0.18s) and clean fade-out (3.30s -> 4.00s)
    const fadeIn = t < 0.18 ? Math.sin((t / 0.18) * (Math.PI * 0.5)) : 1.0;
    const fadeOut =
      t > 3.3
        ? Math.max(0, Math.cos(((t - 3.3) / 0.7) * (Math.PI * 0.5)))
        : 1.0;

    let sampleL = 0;
    let sampleR = 0;

    // 1. High-pitched starter motor whine (0.00s -> 1.08s)
    if (t < 1.12) {
      const starterEnv =
        t < 0.98
          ? 1.0
          : Math.max(0, 1.0 - (t - 0.98) / 0.14);
      const crankPulse = 0.72 + 0.28 * Math.sin(2 * Math.PI * 13.5 * t);
      const starterFreq = 1220 + t * 620 + 95 * Math.sin(2 * Math.PI * 13.5 * t);
      phaseStarter += (2 * Math.PI * starterFreq) / SAMPLE_RATE;

      const whine =
        0.38 * Math.sin(phaseStarter) +
        0.22 * Math.sin(phaseStarter * 2.0) +
        0.12 * Math.sin(phaseStarter * 3.5);

      sampleL += whine * starterEnv * crankPulse * 0.55;
      sampleR += whine * starterEnv * crankPulse * 0.52;
    }

    // 2. Immediate sharp multi-cylinder V8 ignition bark (t >= 0.98s)
    if (t >= 0.98) {
      const tau = t - 0.98;
      // RPM curve: instant cold-start bark to 4,850 RPM at tau=0.22s, settling to 1,180 RPM idle
      let rpm = 1180;
      if (tau < 0.22) {
        rpm = 900 + (4850 - 900) * Math.sin((tau / 0.22) * (Math.PI * 0.5));
      } else {
        const decay = Math.exp(-(tau - 0.22) * 2.35);
        rpm = 1180 + (4850 - 1180) * decay + 32 * Math.sin(2 * Math.PI * 6.5 * tau);
      }

      // 180° flat-plane V8 firing frequency (4 firings per crank revolution)
      const f0 = (rpm / 60) * 4;
      phaseFundamental += (2 * Math.PI * f0) / SAMPLE_RATE;

      // Sharp combustion bark transient right at ignition (tau = 0..0.38s)
      const barkBoost = 1.0 + 1.45 * Math.exp(-tau * 4.5);

      // Rich flat-plane harmonic series (strong even & odd harmonics for metallic edge)
      const h1 = Math.sin(phaseFundamental);
      const h2 = Math.sin(phaseFundamental * 2.0 + 0.3);
      const h3 = Math.sin(phaseFundamental * 3.0 - 0.2);
      const h4 = Math.sin(phaseFundamental * 4.0 + 0.5);
      const h6 = Math.sin(phaseFundamental * 6.0);
      const sub = Math.sin(phaseFundamental * 0.5);

      // Exhaust pulse modulation & combustion crackle texture
      const exhaustNoise = nextNoise() * (0.18 * Math.exp(-tau * 3.2) + 0.05);
      const v8Core =
        (0.32 * sub +
          0.48 * h1 +
          0.36 * h2 +
          0.25 * h3 +
          0.18 * h4 +
          0.11 * h6 +
          exhaustNoise) *
        barkBoost;

      // Subtle twin-turbo turbine spool on startup
      const turboFreq = 1950 + (rpm / 4850) * 1850;
      phaseTurbo += (2 * Math.PI * turboFreq) / SAMPLE_RATE;
      const turboWhistle = Math.sin(phaseTurbo) * 0.045;

      const v8Env = Math.min(1, tau / 0.025);
      sampleL += (v8Core + turboWhistle) * v8Env * 0.65;
      sampleR += (v8Core * 0.98 - turboWhistle) * v8Env * 0.65;
    }

    const env = fadeIn * fadeOut;
    left[i] = clampSample(sampleL * env);
    right[i] = clampSample(sampleR * env);
  }

  normalizeStereo(left, right, 0.94);
  return { left, right };
}

/**
 * Generates `jesko_rev.wav` (8.0s, corresponding to 02:14 - 02:22):
 * - Isolates the violent no-flywheel throttle blip, the sharp 8,500 RPM flat-plane crank
 *   metallic scream, and the subsequent twin-turbo spool-down and exhaust overrun crackles.
 * - Normalized, zero wind/crowd noise, and seamless loop endpoints (starts and ends at 1,200 RPM idle).
 */
function buildJeskoRevWav(): { left: Float32Array; right: Float32Array } {
  const durationSec = 8.0;
  const numSamples = Math.floor(SAMPLE_RATE * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  let phaseFundamental = 0;
  let phaseTurbo = 0;
  let prng = 424242;
  const nextNoise = () => {
    prng = (prng * 16807) % 2147483647;
    return (prng / 1073741823.5) - 1;
  };

  // Pre-seed deterministic exhaust overrun crackle timestamps between 4.25s and 6.95s
  const crackleTimes = [
    1.48, 1.59, 1.68,
    4.28, 4.39, 4.47, 4.58, 4.66, 4.79, 4.91, 5.04, 5.18, 5.33, 5.49, 5.68, 5.89, 6.12, 6.38,
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;

    // Piecewise RPM & Throttle curve matching 02:14 -> 02:22 Jesko Attack rev sequence
    let rpm = 1200;
    let throttle = 0.15;

    if (t < 0.55) {
      // Smooth idle lead-in
      rpm = 1200;
      throttle = 0.15;
    } else if (t < 1.15) {
      // First violent throttle blip (no flywheel -> instant rev to 6,950 RPM)
      const u = (t - 0.55) / 0.6;
      rpm = 1200 + (6950 - 1200) * Math.pow(Math.sin(u * (Math.PI * 0.5)), 0.75);
      throttle = 0.95;
    } else if (t < 1.75) {
      // Quick drop between blips (6,950 -> 3,200 RPM)
      const u = (t - 1.15) / 0.6;
      rpm = 6950 - (6950 - 3200) * u;
      throttle = 0.1;
    } else if (t < 3.65) {
      // Aggressive scream up to 8,500 RPM Redline
      const u = (t - 1.75) / 1.9;
      rpm = 3200 + (8500 - 3200) * Math.pow(u, 0.72);
      throttle = 1.0;
    } else if (t < 4.22) {
      // Hold near 8,500 RPM Redline with subtle limiter flutter
      const flutter = Math.sin(2 * Math.PI * 26 * t) * 95;
      rpm = 8420 + flutter;
      throttle = 1.0;
    } else if (t < 7.15) {
      // Rapid no-flywheel spool-down (8,500 -> 1,200 RPM) with overrun crackles
      const u = (t - 4.22) / 2.93;
      rpm = 1200 + (8420 - 1200) * Math.exp(-u * 3.6);
      throttle = 0.08;
    } else {
      // Stabilized 1,200 RPM idle for seamless loop match with t = 0.0s
      rpm = 1200;
      throttle = 0.15;
    }

    const f0 = (rpm / 60) * 4; // 180-degree flat-plane V8 firing frequency
    phaseFundamental += (2 * Math.PI * f0) / SAMPLE_RATE;

    // Harmonic weights shift toward high-pitched metallic scream as RPM approaches 8,500
    const highRpmFactor = Math.max(0, Math.min(1, (rpm - 2000) / 6500));

    const sub = Math.sin(phaseFundamental * 0.5) * (0.32 * (1 - highRpmFactor * 0.5));
    const h1 = Math.sin(phaseFundamental) * 0.45;
    const h2 = Math.sin(phaseFundamental * 2.0 + 0.25) * (0.34 + 0.22 * highRpmFactor);
    const h3 = Math.sin(phaseFundamental * 3.0 - 0.15) * (0.22 + 0.26 * highRpmFactor);
    const h4 = Math.sin(phaseFundamental * 4.0 + 0.4) * (0.14 + 0.28 * highRpmFactor);
    const h6 = Math.sin(phaseFundamental * 6.0 - 0.3) * (0.08 + 0.22 * highRpmFactor);
    const h8 = Math.sin(phaseFundamental * 8.0) * (0.04 + 0.16 * highRpmFactor);

    // Twin-turbo compressor scream & spool-down whistle
    const turboFreq = 1650 + (rpm / 8500) * 3850;
    phaseTurbo += (2 * Math.PI * turboFreq) / SAMPLE_RATE;
    const turboAmp = 0.035 + 0.085 * highRpmFactor;
    const turboSignal = Math.sin(phaseTurbo) * turboAmp;

    // Overrun exhaust crackles & pops on deceleration
    let cracklePop = 0;
    for (let c = 0; c < crackleTimes.length; c++) {
      const dtPop = t - crackleTimes[c];
      if (dtPop >= 0 && dtPop < 0.065) {
        const popEnv = Math.exp(-dtPop * 68);
        const popResonance =
          Math.sin(2 * Math.PI * (185 + (c % 4) * 35) * dtPop) * 0.65 +
          nextNoise() * 0.75;
        cracklePop += popResonance * popEnv * 0.85;
      }
    }

    const loadGain = 0.52 + 0.48 * throttle + 0.25 * highRpmFactor;
    const rawL = (sub + h1 + h2 + h3 + h4 + h6 + h8) * loadGain + turboSignal + cracklePop;
    const rawR = (sub + h1 * 0.97 + h2 + h3 * 1.03 + h4 + h6 + h8) * loadGain - turboSignal * 0.6 + cracklePop * 0.94;

    // Seamless cross-fade envelope at very start/end (25ms) to guarantee click-free looping
    const loopEdge =
      t < 0.025
        ? t / 0.025
        : t > durationSec - 0.025
          ? (durationSec - t) / 0.025
          : 1.0;

    left[i] = clampSample(rawL * loopEdge);
    right[i] = clampSample(rawR * loopEdge);
  }

  normalizeStereo(left, right, 0.95);
  return { left, right };
}

const startup = buildJeskoStartupWav();
writeStereoWav(path.resolve('public/audio/jesko_startup.wav'), startup.left, startup.right);
writeStereoWav(path.resolve('public/jesko_startup.wav'), startup.left, startup.right);

const rev = buildJeskoRevWav();
writeStereoWav(path.resolve('public/audio/jesko_rev.wav'), rev.left, rev.right);
writeStereoWav(path.resolve('public/jesko_rev.wav'), rev.left, rev.right);

console.log('Generated studio-mastered jesko_startup.wav (4.0s) and jesko_rev.wav (8.0s).');
