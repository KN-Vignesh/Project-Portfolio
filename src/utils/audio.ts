/**
 * Procedural Web Audio, Real Sampled Jesko V8 AudioBuffer Engine & Haptic Feedback for "The Garage"
 * Combines real isolated Koenigsegg Jesko V8 recordings (`/audio/jesko_startup.wav` & `/audio/jesko_rev.wav`)
 * decoded into Web Audio API AudioBuffers (plus HTMLAudioElement fallback) with procedural flat-plane V8
 * harmonics, starter crank synthesis, and exhaust overrun crackles.
 */

type HapticListener = (intensity: 'light' | 'medium' | 'heavy') => void;

class GarageAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private v8PrimaryOsc: OscillatorNode | null = null;
  private v8SubOsc: OscillatorNode | null = null;
  private v8Filter: BiquadFilterNode | null = null;
  private v8Gain: GainNode | null = null;
  private enabled: boolean = true;
  private volume: number = 0.92;
  private unlocked: boolean = false;
  private hapticListeners: Set<HapticListener> = new Set();

  // Decoded Web Audio API Buffers for zero-latency, autoplay-safe playback
  private startupBuffer: AudioBuffer | null = null;
  private revBuffer: AudioBuffer | null = null;
  private buffersLoading: boolean = false;
  private activeStartupSource: AudioBufferSourceNode | null = null;
  private activeStartupGain: GainNode | null = null;
  private activeRevSource: AudioBufferSourceNode | null = null;
  private activeRevGain: GainNode | null = null;

  // HTML5 Audio Elements for immediate streaming before AudioBuffer decode completes
  private startupAudioEl: HTMLAudioElement | null = null;
  private revAudioEl: HTMLAudioElement | null = null;
  private isStartupPlayingOnHold: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem('vkn_garage_sound');
        if (saved !== null) {
          this.enabled = saved === 'true';
        }
        const savedVol = window.localStorage.getItem('vkn_garage_volume');
        if (savedVol !== null) {
          const parsed = Number(savedVol);
          if (!Number.isNaN(parsed) && parsed > 0.1) {
            this.volume = Math.max(0.25, Math.min(1, parsed));
          }
        }
      } catch {
        // Ignore storage restrictions
      }

      // Preload HTMLAudioElements immediately in browser environments
      try {
        this.startupAudioEl = new Audio('/audio/jesko_startup.wav');
        this.startupAudioEl.preload = 'auto';
        this.startupAudioEl.load();

        this.revAudioEl = new Audio('/audio/jesko_rev.wav');
        this.revAudioEl.preload = 'auto';
        this.revAudioEl.load();
      } catch {
        // Ignore in headless/non-audio environments
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(vol0to1: number): void {
    this.volume = Math.max(0, Math.min(1, vol0to1));
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('vkn_garage_volume', String(this.volume));
      } catch {
        // Ignore
      }
    }
    if (this.ambientGain && this.ctx && this.enabled) {
      this.ambientGain.gain.setTargetAtTime(0.018 * this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public onHapticPulse(listener: HapticListener): () => void {
    this.hapticListeners.add(listener);
    return () => {
      this.hapticListeners.delete(listener);
    };
  }

  public triggerHaptic(intensity: 'light' | 'medium' | 'heavy' = 'light'): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        const pattern =
          intensity === 'heavy' ? [28, 30, 45] : intensity === 'medium' ? [18] : [8];
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported vibration errors
      }
    }
    this.hapticListeners.forEach((cb) => cb(intensity));
  }

  /**
   * Ensures the Web Audio API AudioContext exists, resumes it if suspended,
   * and kicks off background decoding of `/audio/jesko_startup.wav` and `/audio/jesko_rev.wav`.
   */
  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx && AudioCtx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.buffersLoading && (!this.startupBuffer || !this.revBuffer)) {
        this.preloadAudioBuffers();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Fetches and decodes `/audio/jesko_startup.wav` and `/audio/jesko_rev.wav` into Web Audio
   * AudioBuffers so they can be played at any point (even inside requestAnimationFrame) without
   * HTMLAudioElement user-gesture expiration issues.
   */
  public preloadAudioBuffers(): void {
    if (typeof window === 'undefined' || this.buffersLoading) return;
    const ctx = this.ctx;
    if (!ctx) return;

    this.buffersLoading = true;
    const loadOne = async (url: string): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        return await ctx.decodeAudioData(arr.slice(0));
      } catch {
        return null;
      }
    };

    Promise.all([
      this.startupBuffer ? Promise.resolve(this.startupBuffer) : loadOne('/audio/jesko_startup.wav'),
      this.revBuffer ? Promise.resolve(this.revBuffer) : loadOne('/audio/jesko_rev.wav'),
    ])
      .then(([startup, rev]) => {
        if (startup) this.startupBuffer = startup;
        if (rev) this.revBuffer = rev;
      })
      .finally(() => {
        this.buffersLoading = false;
      });
  }

  /**
   * Must be called inside a user gesture (tap/click/keydown) to unlock Web Audio on Chrome/Safari/iOS.
   */
  public unlock(enableSound: boolean = true): void {
    this.setEnabled(enableSound);
    const ctx = this.ensureContext();
    this.unlocked = true;
    if (ctx && this.enabled) {
      this.startAmbientRoomTone();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('vkn_garage_sound', String(enabled));
      } catch {
        // Ignore storage errors
      }
    }

    if (!enabled) {
      this.stopJeskoAssets();
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      if (this.v8Gain && this.ctx) {
        this.v8Gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
    } else {
      this.ensureContext();
      if (this.unlocked) {
        this.startAmbientRoomTone();
      }
    }
  }

  private startAmbientRoomTone(): void {
    if (!this.ctx || !this.enabled) return;
    if (this.ambientOsc) {
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(0.018 * this.volume, this.ctx.currentTime, 0.25);
      }
      return;
    }

    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(55, this.ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(120, this.ctx.currentTime);

      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.018 * this.volume, this.ctx.currentTime + 0.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      this.ambientOsc = osc;
      this.ambientGain = gain;
    } catch {
      // Ignore audio graph errors
    }
  }

  public playTick(freq: number = 1100): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);

      gain.gain.setValueAtTime(0.05 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.028);
    } catch {
      // Ignore
    }
  }

  public playSwitchClick(mode: 'on' | 'off' | 'uv' = 'on'): void {
    this.triggerHaptic('medium');
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = mode === 'uv' ? 'sawtooth' : 'square';
      const baseFreq = mode === 'on' ? 680 : mode === 'uv' ? 420 : 340;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);

      gain.gain.setValueAtTime(0.09 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.065);
    } catch {
      // Ignore
    }
  }

  public playKeyFobChime(): void {
    this.triggerHaptic('heavy');
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const freqs = [880, 1318.5, 1760];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);

        gain.gain.setValueAtTime(0.065 * this.volume, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.38);
      });
    } catch {
      // Ignore
    }
  }

  private crankStarterOsc: OscillatorNode | null = null;
  private crankChugOsc: OscillatorNode | null = null;
  private crankGain: GainNode | null = null;
  private crankActive: boolean = false;
  private lastCrankPulseAt: number = 0;

  /**
   * Called synchronously inside the user's `pointerdown` / `keydown` event on the Ignite button.
   * Immediately unlocks Web Audio AND starts playing `/audio/jesko_startup.wav` from 0.0s
   * (the real high-pitched starter motor whine leading into the V8 ignition bark at 1.45s).
   * If the user releases early before ignition completes, `stopIgnitionCrank(false)` aborts it.
   */
  public startIgnitionHoldAudio(): void {
    this.unlock(true);
    this.isStartupPlayingOnHold = true;
    this.playJeskoStartupAsset(0);
  }

  /**
   * Updates live starter motor whine + compression cranking while holding Ignite (0..1).
   */
  public playStarterHold(progress0to1: number): void {
    if (!this.unlocked) {
      this.unlock(true);
    }
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const p = Math.max(0, Math.min(1, progress0to1));

      if (!this.crankActive || !this.crankStarterOsc || !this.crankGain) {
        const osc = ctx.createOscillator();
        const chug = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        chug.type = 'sawtooth';
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(540, now);
        filter.Q.setValueAtTime(1.8, now);

        osc.frequency.setValueAtTime(240, now);
        chug.frequency.setValueAtTime(95, now);
        gain.gain.setValueAtTime(0.001, now);

        osc.connect(filter);
        chug.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        chug.start(now);

        this.crankStarterOsc = osc;
        this.crankChugOsc = chug;
        this.crankGain = gain;
        this.crankActive = true;
      }

      const pulseRate = 10 + p * 8;
      const compressionMod = 0.65 + 0.35 * Math.sin(now * Math.PI * 2 * pulseRate);
      const whineFreq = (250 + p * 430) * (0.94 + 0.06 * compressionMod);
      const chugFreq = 82 + p * 145;

      this.crankStarterOsc.frequency.setTargetAtTime(whineFreq, now, 0.025);
      if (this.crankChugOsc) {
        this.crankChugOsc.frequency.setTargetAtTime(chugFreq, now, 0.025);
      }
      this.crankGain.gain.setTargetAtTime(
        (0.08 + p * 0.12) * compressionMod * this.volume,
        now,
        0.03
      );

      if (now - this.lastCrankPulseAt > 0.14) {
        this.lastCrankPulseAt = now;
        this.triggerHaptic(p > 0.7 ? 'medium' : 'light');
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Stops the starter cranking audio.
   * - If `completed === false` (user released early), immediately stops `jesko_startup.wav` and winds down the starter.
   * - If `completed === true`, lets `jesko_startup.wav` roar through its V8 ignition bark (or triggers it if skipped)
   *   and fires the twin-exhaust backfire + V8 ignition synth layer.
   */
  public stopIgnitionCrank(completed: boolean = false): void {
    if (this.crankActive && this.ctx && this.crankGain) {
      try {
        const now = this.ctx.currentTime;
        if (!completed && this.crankStarterOsc) {
          this.crankStarterOsc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
        }
        this.crankGain.gain.setTargetAtTime(0.0001, now, completed ? 0.02 : 0.06);
        const oscToStop = this.crankStarterOsc;
        const chugToStop = this.crankChugOsc;
        window.setTimeout(() => {
          try {
            oscToStop?.stop();
            chugToStop?.stop();
          } catch {
            // Ignore
          }
        }, 220);
      } catch {
        // Ignore
      }
    }
    this.crankStarterOsc = null;
    this.crankChugOsc = null;
    this.crankGain = null;
    this.crankActive = false;

    if (!completed) {
      this.isStartupPlayingOnHold = false;
      this.stopJeskoAssets();
      return;
    }

    // Ignition completed!
    if (!this.isStartupPlayingOnHold) {
      // User clicked "Skip Intro ->" or auto-ignited: start jesko_startup.wav right at the ignition bark
      this.playJeskoStartupAsset(0.65);
    }
    this.isStartupPlayingOnHold = false;
    this.playV8Ignite();
    this.playExhaustBackfire(1.0);
  }

  /**
   * Sharp twin-exhaust flame pop / overrun crackle burst
   */
  public playExhaustBackfire(intensity: number = 0.8): void {
    this.triggerHaptic(intensity > 0.7 ? 'heavy' : 'medium');
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.18);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.pow(1 - i / bufferSize, 2.0);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340, now);
      filter.Q.setValueAtTime(1.2, now);

      const gain = ctx.createGain();
      const peak = Math.min(0.35, 0.24 * intensity * this.volume);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);

      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(125, now);
      thump.frequency.exponentialRampToValueAtTime(36, now + 0.16);
      thumpGain.gain.setValueAtTime(peak * 1.25, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      thump.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.18);
    } catch {
      // Ignore
    }
  }

  /**
   * Explosive 5.0L Twin-Turbo Flat-Plane V8 ignition bark + idle rumble
   */
  public playV8Ignite(): void {
    this.triggerHaptic('heavy');
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const harmonics = [62, 124, 186, 248];
      harmonics.forEach((h, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(h * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(h * 3.1, now + 0.22);
        osc.frequency.exponentialRampToValueAtTime(h * 1.15, now + 1.35);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1250, now);

        const peak = (0.16 / (i + 1)) * this.volume;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 1.6);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Procedural 8,500 RPM Flat-Plane V8 throttle scream + overrun crackles
   * Layered with `/audio/jesko_rev.wav` so revving is always unmistakably audible.
   */
  public playV8RevSynth(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const harmonics = [90, 180, 270, 360];
      harmonics.forEach((h, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(h, now);
        osc.frequency.exponentialRampToValueAtTime(h * 3.6, now + 0.42);
        osc.frequency.exponentialRampToValueAtTime(h * 4.2, now + 0.78);
        osc.frequency.exponentialRampToValueAtTime(h * 1.05, now + 2.1);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, now);
        filter.frequency.exponentialRampToValueAtTime(2800, now + 0.75);
        filter.frequency.exponentialRampToValueAtTime(750, now + 2.1);

        const peak = (0.14 / (i + 1)) * this.volume;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 2.25);
      });
    } catch {
      // Ignore
    }
  }

  public playGearShift(gear: number = 2): void {
    this.triggerHaptic('medium');
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const startFreq = 260 + gear * 28;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.07);

      gain.gain.setValueAtTime(0.11 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore
    }
  }

  public playRevPulse(rpm0to1: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const freq = 75 + Math.max(0, Math.min(1, rpm0to1)) * 310;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.045 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {
      // Ignore
    }
  }

  public playHorn(): void {
    this.triggerHaptic('medium');
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [415.3, 523.25].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.065 * this.volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      });
    } catch {
      // Ignore
    }
  }

  public setContinuousV8Rpm(
    rpm: number,
    throttle0to1: number = 0.5,
    active: boolean = true
  ): void {
    if (!this.unlocked || !this.enabled || !this.ctx || !active || rpm < 400) {
      if (this.v8Gain && this.ctx) {
        this.v8Gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }

    try {
      const now = this.ctx.currentTime;
      if (!this.v8PrimaryOsc || !this.v8SubOsc || !this.v8Filter || !this.v8Gain) {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        filter.type = 'lowpass';
        filter.Q.setValueAtTime(2.4, now);

        gain.gain.setValueAtTime(0.0001, now);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);

        this.v8PrimaryOsc = osc1;
        this.v8SubOsc = osc2;
        this.v8Filter = filter;
        this.v8Gain = gain;
      }

      const clampedRpm = Math.max(850, Math.min(8500, rpm));
      const firingFreq = (clampedRpm / 60) * 4;
      this.v8PrimaryOsc.frequency.setTargetAtTime(firingFreq, now, 0.04);
      this.v8SubOsc.frequency.setTargetAtTime(firingFreq * 0.5, now, 0.04);
      this.v8Filter.frequency.setTargetAtTime(260 + (clampedRpm / 8500) * 1850, now, 0.05);

      const targetGain =
        (0.045 + (clampedRpm / 8500) * 0.095 * Math.max(0.25, throttle0to1)) * this.volume;
      this.v8Gain.gain.setTargetAtTime(targetGain, now, 0.06);
    } catch {
      // Ignore Web Audio graph errors
    }
  }

  /**
   * Plays `/audio/jesko_startup.wav` (4.0s: 02:08–02:12 starter motor whine + sharp V8 ignition bark + idle fade-out).
   * Uses decoded Web Audio API `AudioBuffer` first (immune to async gesture expiration), falling back to
   * `HTMLAudioElement` + procedural V8 synth.
   */
  public playJeskoStartupAsset(offsetSec: number = 0): void {
    this.unlock(true);
    this.triggerHaptic('heavy');
    if (typeof window === 'undefined') return;

    this.stopJeskoAssets();
    const ctx = this.ensureContext();

    // Path 1: Web Audio API decoded AudioBuffer (zero autoplay restriction once AudioContext is unlocked)
    if (ctx && this.startupBuffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = this.startupBuffer;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(Math.max(0.2, Math.min(1, this.volume)), ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        const clampedOffset = Math.max(
          0,
          Math.min(this.startupBuffer.duration - 0.1, offsetSec)
        );
        source.start(0, clampedOffset);
        this.activeStartupSource = source;
        this.activeStartupGain = gain;
        return;
      } catch {
        // Fallback to HTMLAudioElement below
      }
    }

    // Path 2: HTMLAudioElement playback + procedural V8 synth layer
    try {
      if (!this.startupAudioEl) {
        this.startupAudioEl = new Audio('/audio/jesko_startup.wav');
        this.startupAudioEl.preload = 'auto';
      }
      this.startupAudioEl.volume = Math.max(0.2, Math.min(1, this.volume));
      this.startupAudioEl.currentTime = offsetSec;
      const playPromise = this.startupAudioEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          this.playV8Ignite();
        });
      }
    } catch {
      this.playV8Ignite();
    }
  }

  /**
   * Plays `/audio/jesko_rev.wav` (8.0s: 02:14–02:22 violent throttle blip + 8,500 RPM flat-plane scream + turbo spool-down & overrun crackles).
   * Uses decoded Web Audio API `AudioBuffer` first, falling back to `HTMLAudioElement` + procedural V8 rev synth.
   */
  public playJeskoRevAsset(loop: boolean = false): void {
    this.unlock(true);
    this.triggerHaptic('heavy');
    if (typeof window === 'undefined') return;

    this.stopJeskoAssets();
    const ctx = this.ensureContext();

    // Always layer a subtle low-end procedural harmonic punch so even small speakers feel the flat-plane bark
    this.playV8RevSynth();

    // Path 1: Web Audio API decoded AudioBuffer
    if (ctx && this.revBuffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = this.revBuffer;
        source.loop = loop;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(Math.max(0.25, Math.min(1, this.volume)), ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        this.activeRevSource = source;
        this.activeRevGain = gain;
        return;
      } catch {
        // Fallback to HTMLAudioElement below
      }
    }

    // Path 2: HTMLAudioElement playback
    try {
      if (!this.revAudioEl) {
        this.revAudioEl = new Audio('/audio/jesko_rev.wav');
        this.revAudioEl.preload = 'auto';
      }
      this.revAudioEl.loop = loop;
      this.revAudioEl.volume = Math.max(0.25, Math.min(1, this.volume));
      this.revAudioEl.currentTime = 0;
      const playPromise = this.revAudioEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          this.playExhaustBackfire(0.9);
        });
      }
    } catch {
      this.playExhaustBackfire(0.9);
    }
  }

  public stopJeskoAssets(): void {
    try {
      if (this.activeStartupSource) {
        try {
          this.activeStartupSource.stop();
          this.activeStartupSource.disconnect();
        } catch {
          // Ignore
        }
        this.activeStartupSource = null;
        this.activeStartupGain = null;
      }
      if (this.activeRevSource) {
        try {
          this.activeRevSource.stop();
          this.activeRevSource.disconnect();
        } catch {
          // Ignore
        }
        this.activeRevSource = null;
        this.activeRevGain = null;
      }
      if (this.startupAudioEl) {
        this.startupAudioEl.pause();
        this.startupAudioEl.currentTime = 0;
      }
      if (this.revAudioEl) {
        this.revAudioEl.pause();
        this.revAudioEl.currentTime = 0;
      }
    } catch {
      // Ignore
    }
  }
}

export const garageAudio = new GarageAudioEngine();
