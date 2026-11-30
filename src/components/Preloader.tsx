import React, { useEffect, useState } from 'react';
import { SITE_CONTENT, PreloaderFrame } from '../content/content';
import { useGarageStore } from '../store/useGarageStore';
import { garageAudio } from '../utils/audio';

const FrameArtwork: React.FC<{ motif: PreloaderFrame['motif']; progress: number }> = ({ motif, progress }) => {
  switch (motif) {
    case 'carbon':
      return (
        <svg viewBox="0 0 600 280" className="w-full h-full" aria-hidden="true">
          <defs>
            <pattern id="carbonWeave" width="24" height="24" patternUnits="userSpaceOnUse">
              <rect width="24" height="24" fill="#070605" />
              <path d="M0 12 L12 0 L24 12 L12 24 Z" fill="#121014" stroke="#B8962E" strokeWidth="0.4" strokeOpacity="0.35" />
              <line x1="0" y1="0" x2="24" y2="24" stroke="#EDE6D8" strokeWidth="0.3" strokeOpacity="0.15" />
            </pattern>
          </defs>
          <rect width="600" height="280" fill="url(#carbonWeave)" />
          <rect x="24" y="24" width="552" height="232" fill="none" stroke="#B8962E" strokeWidth="0.75" strokeOpacity="0.45" />
          <line x1="24" y1="140" x2="576" y2="140" stroke="#B8962E" strokeWidth="0.5" strokeDasharray="4 6" />
          <circle cx="300" cy="140" r="58" fill="none" stroke="#B8962E" strokeWidth="1" strokeOpacity="0.7" />
          <text x="300" y="144" textAnchor="middle" fill="#EDE6D8" fontSize="11" fontFamily="JetBrains Mono" letterSpacing="4">
            KNC // 65,000 NM/DEG
          </text>
        </svg>
      );

    case 'telemetry':
      return (
        <svg viewBox="0 0 600 280" className="w-full h-full" aria-hidden="true">
          <rect width="600" height="280" fill="#070605" />
          <g stroke="#B8962E" strokeOpacity="0.22" strokeWidth="0.6">
            <line x1="60" y1="40" x2="60" y2="240" />
            <line x1="180" y1="40" x2="180" y2="240" />
            <line x1="300" y1="40" x2="300" y2="240" />
            <line x1="420" y1="40" x2="420" y2="240" />
            <line x1="540" y1="40" x2="540" y2="240" />
          </g>
          <path
            d="M 40 210 Q 130 190, 200 130 T 360 95 T 560 55"
            fill="none"
            stroke="#B8962E"
            strokeWidth="2"
          />
          <path
            d="M 40 225 Q 150 205, 240 165 T 420 135 T 560 110"
            fill="none"
            stroke="#B79CFF"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <text x="48" y="64" fill="#B8962E" fontSize="10" fontFamily="JetBrains Mono" letterSpacing="3">
            NF4 QUANTIZATION // VRAM: 14.2GB → 3.8GB (-73%)
          </text>
          <text x="48" y="84" fill="#9A9384" fontSize="10" fontFamily="JetBrains Mono" letterSpacing="2">
            VERO AST GATE: &lt;35MS DETERMINISTIC VERDICT
          </text>
        </svg>
      );

    case 'caliper':
      return (
        <svg viewBox="0 0 600 280" className="w-full h-full" aria-hidden="true">
          <rect width="600" height="280" fill="#070605" />
          <circle cx="300" cy="140" r="102" fill="none" stroke="#9A9384" strokeWidth="1.2" strokeOpacity="0.4" />
          <circle cx="300" cy="140" r="78" fill="none" stroke="#B8962E" strokeWidth="0.8" strokeDasharray="8 6" />
          <circle cx="300" cy="140" r="34" fill="#121014" stroke="#B8962E" strokeWidth="1.5" />
          <path
            d="M 345 68 A 96 96 0 0 1 395 162 L 362 168 A 64 64 0 0 0 326 94 Z"
            fill="#1A161D"
            stroke="#B8962E"
            strokeWidth="1.4"
          />
          <text x="300" y="262" textAnchor="middle" fill="#B8962E" fontSize="10" fontFamily="JetBrains Mono" letterSpacing="3">
            410MM CARBON-CERAMIC // ANODIZED GOLD CALIPER
          </text>
        </svg>
      );

    case 'lamplight':
      return (
        <svg viewBox="0 0 600 280" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="lampCone" cx="50%" cy="18%" r="70%">
              <stop offset="0%" stopColor="#B8962E" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#5B2A86" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#070605" stopOpacity="0.98" />
            </radialGradient>
          </defs>
          <rect width="600" height="280" fill="url(#lampCone)" />
          <path d="M 270 36 L 330 36 L 352 68 L 248 68 Z" fill="#1A161D" stroke="#B8962E" strokeWidth="1.2" />
          <line x1="120" y1="220" x2="480" y2="220" stroke="#B8962E" strokeWidth="1.2" />
          <rect x="210" y="138" width="180" height="78" fill="#121014" stroke="#EDE6D8" strokeWidth="0.8" strokeOpacity="0.5" />
          <text x="300" y="182" textAnchor="middle" fill="#EDE6D8" fontSize="11" fontFamily="JetBrains Mono" letterSpacing="3">
            02:14 AM // BY LAMPLIGHT
          </text>
        </svg>
      );

    case 'tachometer':
      return (
        <svg viewBox="0 0 600 280" className="w-full h-full" aria-hidden="true">
          <rect width="600" height="280" fill="#070605" />
          <path
            d="M 160 215 A 150 150 0 1 1 440 215"
            fill="none"
            stroke="#1A161D"
            strokeWidth="14"
          />
          <path
            d="M 160 215 A 150 150 0 1 1 428 112"
            fill="none"
            stroke="#B8962E"
            strokeWidth="4"
          />
          <line x1="300" y1="155" x2="405" y2="95" stroke="#EDE6D8" strokeWidth="2" />
          <circle cx="300" cy="155" r="7" fill="#B8962E" />
          <text x="300" y="198" textAnchor="middle" fill="#EDE6D8" fontSize="22" fontFamily="Anton" letterSpacing="2">
            8,500 RPM
          </text>
          <text x="300" y="220" textAnchor="middle" fill="#9A9384" fontSize="9" fontFamily="JetBrains Mono" letterSpacing="3">
            FLAT-PLANE BILLET CRANK // ZERO FLYWHEEL
          </text>
        </svg>
      );

    case 'jesko-ghost':
    default:
      return (
        <svg viewBox="0 0 600 280" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="jeskoGoldLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#070605" />
              <stop offset="25%" stopColor="#B8962E" />
              <stop offset="65%" stopColor="#EDE6D8" />
              <stop offset="85%" stopColor="#B79CFF" />
              <stop offset="100%" stopColor="#070605" />
            </linearGradient>
          </defs>
          <rect width="600" height="280" fill="#070605" />
          {/* Ambient horizon reflection */}
          <ellipse cx="300" cy="212" rx="235" ry="14" fill="#B8962E" fillOpacity="0.11" />
          {/* Jesko Attack Low-Slung Hypercar Silhouette & Active Top-Mounted Wing */}
          <g transform="translate(0, 8)">
            {/* Top-mounted twin-element active rear wing & shark fin */}
            <path
              d="M 430 98 L 498 84 L 512 92 L 456 108 Z"
              fill="#1A161D"
              stroke="#B8962E"
              strokeWidth="1.2"
            />
            <path
              d="M 358 106 L 466 94 L 456 126 L 380 126 Z"
              fill="#121014"
              stroke="#B8962E"
              strokeWidth="0.9"
            />
            {/* Wraparound teardrop canopy & dihedral fuselage */}
            <path
              d="M 82 178 L 138 152 L 214 114 C 258 98, 326 98, 378 118 L 478 134 L 520 154 L 526 184 L 484 188 L 72 188 L 62 180 Z"
              fill="#121014"
              stroke="url(#jeskoGoldLine)"
              strokeWidth="1.8"
            />
            {/* Teardrop cockpit visor */}
            <path
              d="M 218 118 C 256 104, 314 105, 354 122 L 328 142 L 194 144 Z"
              fill="#1A161D"
              stroke="#EDE6D8"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            {/* Aggressive front splitter & rear diffuser */}
            <line x1="52" y1="190" x2="145" y2="190" stroke="#B8962E" strokeWidth="2.2" />
            <line x1="452" y1="190" x2="538" y2="186" stroke="#B8962E" strokeWidth="2.2" />
            {/* Forged Center-Lock Wheels */}
            <circle cx="164" cy="186" r="31" fill="#070605" stroke="#B8962E" strokeWidth="1.5" />
            <circle cx="164" cy="186" r="19" fill="none" stroke="#9A9384" strokeWidth="0.8" strokeDasharray="4 4" />
            <circle cx="164" cy="186" r="5" fill="#B8962E" />
            <circle cx="436" cy="184" r="33" fill="#070605" stroke="#B8962E" strokeWidth="1.5" />
            <circle cx="436" cy="184" r="21" fill="none" stroke="#9A9384" strokeWidth="0.8" strokeDasharray="4 4" />
            <circle cx="436" cy="184" r="5" fill="#B8962E" />
          </g>
          <text x="300" y="42" textAnchor="middle" fill="#B8962E" fontSize="10" fontFamily="JetBrains Mono" letterSpacing="4">
            KOENIGSEGG JESKO ATTACK // &quot;THE GHOST&quot; // {String(progress).padStart(3, '0')}%
          </text>
        </svg>
      );
  }
};

export const Preloader: React.FC = () => {
  const loadProgress = useGarageStore((s) => s.loadProgress);
  const setLoadProgress = useGarageStore((s) => s.setLoadProgress);
  const enterGarage = useGarageStore((s) => s.enterGarage);

  const [frameIndex, setFrameIndex] = useState(0);
  const [pulseRing, setPulseRing] = useState(false);

  const frames = SITE_CONTENT.preloader.frames;

  // Deterministic real-time asset & shader warm-up progression (completes in ~1.6s)
  useEffect(() => {
    let current = 0;
    const startTime = performance.now();
    const durationMs = 1550;

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const ratio = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - ratio, 2.6);
      current = Math.min(100, Math.round(eased * 100));
      setLoadProgress(current);

      // Flash rapidly through frames 0..5, settling on final frame (5: Jesko Attack) at >= 82%
      if (current >= 82) {
        setFrameIndex(frames.length - 1);
      } else {
        const idx = Math.floor((current / 82) * (frames.length - 1)) % frames.length;
        setFrameIndex(idx);
      }

      if (current >= 100) {
        window.clearInterval(interval);
      }
    }, 36);

    return () => window.clearInterval(interval);
  }, [frames.length, setLoadProgress]);

  const handleEnter = (withSound: boolean) => {
    setPulseRing(true);
    garageAudio.unlock(withSound);
    garageAudio.triggerHaptic('heavy');
    window.setTimeout(() => {
      enterGarage(withSound);
    }, 140);
  };

  const activeFrame = frames[frameIndex] || frames[frames.length - 1];
  const formattedCounter = String(loadProgress).padStart(3, '0');

  return (
    <section
      aria-label="Preloader — The Garage"
      className="safe-viewport fixed inset-0 z-50 flex flex-col justify-between bg-[#070605] text-[#EDE6D8] select-none overflow-hidden"
    >
      <div className="garage-vignette absolute inset-0" />
      <div className="garage-film-grain absolute inset-0" />

      {/* Top Spec Header */}
      <header className="relative z-10 flex items-center justify-between border-b border-[#B8962E]/25 pb-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center px-2.5 py-1 border border-[#B8962E]/50 text-[#B8962E] font-garage-mono text-xs">
            {SITE_CONTENT.meta.monogram}
          </span>
          <span className="font-garage-mono text-[11px] text-[#9A9384] hidden sm:inline">
            {SITE_CONTENT.preloader.sublabel}
          </span>
        </div>
        <div className="font-garage-mono text-xs text-[#B8962E]">
          {activeFrame.code}
        </div>
      </header>

      {/* Centre Rapid Flash Stage & Headline */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center max-w-2xl mx-auto w-full py-4">
        {/* Rapid Image/Blueprint Flash Frame */}
        <div className="w-full aspect-[16/7.5] max-h-[220px] sm:max-h-[260px] bg-[#121014] border border-[#B8962E]/35 rounded-[2px] overflow-hidden relative mb-6">
          <FrameArtwork motif={activeFrame.motif} progress={loadProgress} />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between font-garage-mono text-[10px] text-[#9A9384] bg-[#070605]/80 px-2 py-1 border-t border-[#B8962E]/20">
            <span className="text-[#EDE6D8] truncate">{activeFrame.label}</span>
            <span className="text-[#B8962E] ml-2 shrink-0 hidden sm:inline">{activeFrame.sublabel}</span>
          </div>
        </div>

        {/* Centred Display Text: NEED MONEY FOR MY GHOST */}
        <h1 className="text-center font-garage-display text-4xl sm:text-6xl md:text-7xl tracking-wider text-[#EDE6D8] mb-3">
          NEED MONEY FOR MY{' '}
          <span className="font-garage-serif italic font-normal text-[#B8962E] tracking-normal">
            {SITE_CONTENT.preloader.headlineSerifWord}
          </span>
        </h1>

        <p className="font-garage-mono text-[11px] sm:text-xs text-[#9A9384] text-center max-w-md mb-6">
          {SITE_CONTENT.meta.heroHeadline}
        </p>

        {/* Gold Counter 000 to 100% */}
        <div className="w-full max-w-md mb-6">
          <div className="flex items-baseline justify-between mb-2">
            <span className="font-garage-mono text-[11px] text-[#9A9384]">
              {SITE_CONTENT.preloader.counterPrefix}
            </span>
            <span
              data-testid="preloader-counter"
              className="font-garage-mono text-2xl sm:text-3xl font-semibold text-[#B8962E]"
            >
              {formattedCounter}%
            </span>
          </div>
          <div className="w-full h-[2px] bg-[#1A161D] overflow-hidden">
            <div
              className="h-full bg-[#B8962E] transition-all duration-75"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>

        {/* Tap to Enter (Sound On) CTA */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md justify-center">
          <button
            type="button"
            data-testid="enter-garage-btn"
            onClick={() => handleEnter(true)}
            className={`gold-hairline-btn relative w-full sm:w-auto px-8 py-3.5 font-garage-mono text-xs sm:text-sm tracking-[0.18em] text-[#EDE6D8] border-[#B8962E] bg-[#1A161D] hover:bg-[#B8962E]/20 cursor-pointer flex items-center justify-center gap-3 ${
              pulseRing ? 'ring-2 ring-[#B8962E]' : ''
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#B8962E] animate-pulse" />
            <span>{SITE_CONTENT.preloader.enterSoundOn}</span>
          </button>

          <button
            type="button"
            data-testid="enter-muted-btn"
            onClick={() => handleEnter(false)}
            className="gold-hairline-btn w-full sm:w-auto px-5 py-3.5 font-garage-mono text-xs text-[#9A9384] hover:text-[#EDE6D8] cursor-pointer"
          >
            {SITE_CONTENT.preloader.enterMuted}
          </button>
        </div>
      </div>

      {/* Bottom Status Footer */}
      <footer className="relative z-10 flex items-center justify-between border-t border-[#B8962E]/20 pt-3 font-garage-mono text-[10px] text-[#9A9384]">
        <span>{SITE_CONTENT.preloader.audioHint}</span>
        <span className="text-[#B8962E]">{SITE_CONTENT.meta.location}</span>
      </footer>
    </section>
  );
};
