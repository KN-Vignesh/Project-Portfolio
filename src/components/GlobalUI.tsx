import React, { useEffect } from 'react';
import { SITE_CONTENT } from '../content/content';
import {
  useGarageStore,
  isGarageRoomState,
  GarageSceneState,
} from '../store/useGarageStore';
import { garageAudio } from '../utils/audio';
import { JeskoExperience } from './JeskoExperience';

export const GlobalUI: React.FC = () => {
  const sceneState = useGarageStore((s) => s.sceneState);
  const lightMode = useGarageStore((s) => s.lightMode);
  const quality = useGarageStore((s) => s.quality);
  const soundEnabled = useGarageStore((s) => s.soundEnabled);
  const menuOpen = useGarageStore((s) => s.menuOpen);
  const activeCaseStudySlug = useGarageStore((s) => s.activeCaseStudySlug);
  const activeTimelineDotId = useGarageStore((s) => s.activeTimelineDotId);
  const activeBRollId = useGarageStore((s) => s.activeBRollId);
  const activeJeskoChapter = useGarageStore((s) => s.activeJeskoChapter);
  const gyroEnabled = useGarageStore((s) => s.gyroEnabled);

  const setSceneState = useGarageStore((s) => s.setSceneState);
  const cycleLights = useGarageStore((s) => s.cycleLights);
  const returnToGarage = useGarageStore((s) => s.returnToGarage);
  const cycleQuality = useGarageStore((s) => s.cycleQuality);
  const toggleSound = useGarageStore((s) => s.toggleSound);
  const setMenuOpen = useGarageStore((s) => s.setMenuOpen);
  const setResumeOpen = useGarageStore((s) => s.setResumeOpen);
  const openCaseStudy = useGarageStore((s) => s.openCaseStudy);
  const setActiveTimelineDot = useGarageStore((s) => s.setActiveTimelineDot);
  const setActiveBRoll = useGarageStore((s) => s.setActiveBRoll);
  const setActiveJeskoChapter = useGarageStore((s) => s.setActiveJeskoChapter);
  const setGyroEnabled = useGarageStore((s) => s.setGyroEnabled);
  const setCameraLookOffset = useGarageStore((s) => s.setCameraLookOffset);

  // Keyboard shortcuts (Esc to return to garage / close menu; 1-5 station shortcuts in garage)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) {
          setMenuOpen(false);
          garageAudio.playTick();
          return;
        }
        if (!isGarageRoomState(sceneState)) {
          garageAudio.playTick();
          returnToGarage();
        }
      }
      if (!menuOpen && isGarageRoomState(sceneState)) {
        if (e.key === '1') setSceneState('workstation');
        if (e.key === '2') setSceneState('notebook');
        if (e.key === '3') {
          const mode = cycleLights();
          garageAudio.playSwitchClick(mode);
        }
        if (e.key === '4') {
          garageAudio.playKeyFobChime();
          setSceneState('jesko-reveal');
        }
        if (e.key === '5') setSceneState('b-roll');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, sceneState, setMenuOpen, returnToGarage, setSceneState, cycleLights]);

  // Mobile DeviceOrientation gyroscope handler (only active after user tap on GYRO button)
  useEffect(() => {
    if (!gyroEnabled) return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0; // left/right tilt -90..90
      const beta = typeof e.beta === 'number' ? e.beta : 45;  // front/back tilt
      const yaw = (gamma / 45) * 0.55;
      const pitch = ((beta - 55) / 45) * 0.25;
      setCameraLookOffset(yaw, pitch);
    };
    window.addEventListener('deviceorientation', onOrientation, true);
    return () => window.removeEventListener('deviceorientation', onOrientation, true);
  }, [gyroEnabled, setCameraLookOffset]);

  const handleRequestGyro = async () => {
    garageAudio.playTick();
    if (gyroEnabled) {
      setGyroEnabled(false);
      setCameraLookOffset(0, 0);
      return;
    }
    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DevOrient && typeof DevOrient.requestPermission === 'function') {
        const res = await DevOrient.requestPermission();
        if (res === 'granted') {
          setGyroEnabled(true);
        }
      } else {
        setGyroEnabled(true);
      }
    } catch {
      setGyroEnabled(false);
    }
  };

  const inGarageRoom = isGarageRoomState(sceneState);
  const isJeskoMode =
    sceneState === 'key-transition' ||
    sceneState === 'jesko-reveal' ||
    sceneState.startsWith('jesko-chapter-');

  const activeCaseStudy =
    SITE_CONTENT.caseStudies.find((c) => c.slug === activeCaseStudySlug) ||
    SITE_CONTENT.caseStudies[0];
  const activeDot =
    SITE_CONTENT.timelineDots.find((d) => d.id === activeTimelineDotId) ||
    SITE_CONTENT.timelineDots[0];
  const activeBRoll =
    SITE_CONTENT.bRollItems.find((b) => b.id === activeBRollId) ||
    SITE_CONTENT.bRollItems[0];
  const activeChapter =
    SITE_CONTENT.jeskoChapters.find((ch) => ch.index === activeJeskoChapter) ||
    SITE_CONTENT.jeskoChapters[0];

  if (isJeskoMode) {
    return <JeskoExperience onEnterEngineeringGarage={returnToGarage} />;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 safe-viewport flex flex-col justify-between overflow-hidden">
      {/* Top Global Navigation Bar */}
      <header className="pointer-events-auto flex items-center justify-between gap-2 z-30">
        {/* Top-left VKN Monogram (returns to garage) */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="vkn-monogram-btn"
            onClick={() => {
              garageAudio.playTick();
              returnToGarage();
            }}
            aria-label="VKN Monogram — Return to Garage"
            className="gold-hairline-btn px-3.5 py-2 font-garage-display text-xl tracking-widest text-[#EDE6D8] border-[#B8962E]/60 cursor-pointer flex items-center gap-2"
          >
            <span>{SITE_CONTENT.meta.monogram}</span>
            <span className="hidden md:inline font-garage-mono text-[10px] text-[#B8962E] tracking-widest">
              // GARAGE
            </span>
          </button>

          {!inGarageRoom && (
            <button
              type="button"
              data-testid="back-to-garage-btn"
              onClick={() => {
                garageAudio.playTick();
                returnToGarage();
              }}
              className="gold-hairline-btn px-3.5 py-2 font-garage-mono text-xs text-[#B8962E] border-[#B8962E] cursor-pointer"
            >
              ← {SITE_CONTENT.ui.backToGarage}
            </button>
          )}
        </div>

        {/* Top-right Controls: Skip to resume, Sound, Quality, Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="skip-to-resume-btn"
            onClick={() => {
              garageAudio.playTick(1280);
              setResumeOpen(true);
            }}
            className="gold-hairline-btn px-3 sm:px-3.5 py-2 font-garage-mono text-[11px] text-[#B8962E] border-[#B8962E]/70 bg-[#1A161D] cursor-pointer"
          >
            {SITE_CONTENT.ui.skipToResume}
          </button>

          <button
            type="button"
            data-testid="sound-toggle-btn"
            onClick={() => {
              const next = toggleSound();
              garageAudio.setEnabled(next);
              if (next) garageAudio.playTick(980);
            }}
            aria-label="Toggle Sound"
            className="gold-hairline-btn px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] text-[#EDE6D8] cursor-pointer hidden sm:inline-flex items-center justify-center"
          >
            {soundEnabled ? SITE_CONTENT.ui.soundOn : SITE_CONTENT.ui.soundOff}
          </button>

          <button
            type="button"
            data-testid="quality-toggle-btn"
            onClick={() => {
              const nextQ = cycleQuality();
              garageAudio.playTick(860);
              return nextQ;
            }}
            aria-label="Cycle Graphics Quality"
            className="gold-hairline-btn px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] text-[#9A9384] hover:text-[#EDE6D8] cursor-pointer hidden md:inline-flex items-center justify-center"
          >
            {SITE_CONTENT.ui.qualityLabel}: {SITE_CONTENT.ui.qualityModes[quality]}
          </button>

          <button
            type="button"
            data-testid="menu-toggle-btn"
            onClick={() => {
              garageAudio.playTick(1100);
              setMenuOpen(!menuOpen);
            }}
            className="gold-hairline-btn px-3.5 py-2 font-garage-mono text-xs text-[#EDE6D8] cursor-pointer"
          >
            {menuOpen ? SITE_CONTENT.ui.closeButton : SITE_CONTENT.ui.menuButton}
          </button>
        </div>
      </header>

      {/* Center / Station Active Viewports */}
      <main className="relative my-auto w-full flex-1 flex flex-col justify-between py-3 overflow-hidden">
        {/* 1. Open Garage Room Hero Headline & UV Mirror Status */}
        {inGarageRoom && (
          <div className="flex flex-col justify-between h-full">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#121014]/90 border border-[#B8962E]/35 font-garage-mono text-[10px] text-[#B8962E] mb-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    lightMode === 'uv'
                      ? 'bg-[#7B2FFF]'
                      : lightMode === 'on'
                        ? 'bg-[#B8962E]'
                        : 'bg-[#9A9384]'
                  }`}
                />
                <span>{SITE_CONTENT.ui.lightingStatus[lightMode]}</span>
              </div>
              <h1 className="font-garage-display text-2xl sm:text-4xl md:text-5xl text-[#EDE6D8] tracking-wide">
                {SITE_CONTENT.meta.heroHeadlineParts.name}{' '}
                <span className="text-[#B8962E]">{SITE_CONTENT.meta.heroHeadlineParts.slash}</span>{' '}
                {SITE_CONTENT.meta.heroHeadlineParts.role}{' '}
                <span className="font-garage-serif italic font-normal text-[#B8962E]">
                  {SITE_CONTENT.meta.heroHeadlineParts.serifEmphasis}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-[#9A9384] max-w-md mt-1 hidden sm:block">
                {SITE_CONTENT.meta.subHeadline}
              </p>
            </div>

            {/* UV Blacklight Mirror Inscription Panel when lightMode === 'uv' */}
            {sceneState === 'garage-uv' && (
              <div
                data-testid="uv-mirror-panel"
                className="pointer-events-auto max-w-lg mx-auto my-auto p-4 sm:p-5 bg-[#121014]/95 border border-[#7B2FFF] shadow-[0_0_32px_rgba(123,47,255,0.38)] rounded-[2px]"
              >
                <div className="font-garage-mono text-[10px] text-[#B79CFF] mb-1">
                  {SITE_CONTENT.uvMirror.header}
                </div>
                <div className="font-garage-serif italic text-xl sm:text-2xl text-[#EDE6D8] mb-3">
                  &ldquo;{SITE_CONTENT.uvMirror.primaryQuote}&rdquo;
                </div>
                <ul className="space-y-1 font-garage-mono text-[10px] sm:text-[11px] text-[#B79CFF] mb-4">
                  {SITE_CONTENT.uvMirror.annotations.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#7B2FFF]/40">
                  <span className="font-garage-mono text-[10px] text-[#9A9384]">
                    CODE: <strong className="text-[#B79CFF]">{SITE_CONTENT.uvMirror.secretCode}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      garageAudio.playKeyFobChime();
                      setSceneState('jesko-reveal');
                    }}
                    className="gold-hairline-btn px-3 py-1.5 font-garage-mono text-[10px] border-[#B79CFF] text-[#B79CFF] cursor-pointer"
                  >
                    {SITE_CONTENT.uvMirror.secretLinkLabel} →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. Workstation Monitor View (9 Production Case Studies) */}
        {sceneState === 'workstation' && (
          <section
            aria-label="Workstation — 9 Production Case Studies"
            data-testid="station-workstation"
            className="pointer-events-auto my-auto max-w-5xl w-full mx-auto garage-panel p-4 sm:p-6 max-h-[76dvh] overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8962E]/30 pb-3 mb-4">
              <div>
                <span className="font-garage-mono text-[10px] text-[#B8962E]">
                  {SITE_CONTENT.ui.hotspots.work.code} // LAMPLIGHT WORKSTATION
                </span>
                <h2 className="font-garage-display text-2xl sm:text-3xl text-[#EDE6D8]">
                  PRODUCTION ENGINEERING CASE STUDIES (9)
                </h2>
              </div>
              <span className="font-garage-mono text-[10px] text-[#9A9384] px-2.5 py-1 border border-[#B8962E]/30">
                {SITE_CONTENT.ui.phasePreviewBanner.badge}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SITE_CONTENT.caseStudies.map((cs) => (
                <button
                  key={cs.slug}
                  type="button"
                  data-testid={`case-card-${cs.slug}`}
                  onClick={() => {
                    garageAudio.playTick(1240);
                    openCaseStudy(cs.slug);
                  }}
                  className="garage-panel-raised p-4 text-left hover:border-[#B8962E] transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between font-garage-mono text-[10px] text-[#9A9384] mb-1">
                      <span>{cs.number} // {cs.category}</span>
                      <span className="text-[#B8962E]">{cs.year}</span>
                    </div>
                    <h3 className="font-garage-sans font-semibold text-sm text-[#EDE6D8] mb-1.5">
                      {cs.title}
                    </h3>
                    <p className="text-xs text-[#9A9384] line-clamp-2 mb-3">{cs.problem}</p>
                  </div>
                  <div>
                    <div className="font-garage-mono text-xs text-[#B8962E] font-semibold mb-2">
                      {cs.metric}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {cs.stack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="px-1.5 py-0.5 text-[10px] font-garage-mono bg-[#070605] border border-[#B8962E]/25 text-[#EDE6D8]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3. Individual Case Study Detail View */}
        {sceneState === 'case-study' && (
          <section
            aria-label={`Case Study — ${activeCaseStudy.title}`}
            data-testid="station-case-study"
            className="pointer-events-auto my-auto max-w-4xl w-full mx-auto garage-panel p-4 sm:p-6 max-h-[76dvh] overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8962E]/30 pb-3 mb-4">
              <div>
                <span className="font-garage-mono text-[10px] text-[#B8962E]">
                  CASE STUDY // {activeCaseStudy.number} · {activeCaseStudy.category}
                </span>
                <h2 className="font-garage-display text-2xl sm:text-4xl text-[#EDE6D8]">
                  {activeCaseStudy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  garageAudio.playTick();
                  setSceneState('workstation');
                }}
                className="gold-hairline-btn px-3 py-2 font-garage-mono text-xs text-[#B8962E] cursor-pointer"
              >
                ← ALL 9 CASE STUDIES
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="garage-panel-raised p-3">
                <div className="font-garage-mono text-[10px] text-[#9A9384]">PRIMARY METRIC</div>
                <div className="font-garage-mono text-base text-[#B8962E] font-semibold mt-0.5">
                  {activeCaseStudy.metric}
                </div>
              </div>
              <div className="garage-panel-raised p-3 sm:col-span-2">
                <div className="font-garage-mono text-[10px] text-[#9A9384] mb-1">STACK &amp; VERIFIED BENCHMARKS</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeCaseStudy.stack.map((s) => (
                    <span key={s} className="px-2 py-0.5 font-garage-mono text-[10px] bg-[#070605] border border-[#B8962E]/30 text-[#EDE6D8]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm mb-4">
              <div className="garage-panel-raised p-4">
                <h3 className="font-garage-mono text-[11px] text-[#B8962E] mb-1">01 // PROBLEM</h3>
                <p className="text-[#EDE6D8]/90 leading-relaxed">{activeCaseStudy.body.problem}</p>
              </div>
              <div className="garage-panel-raised p-4">
                <h3 className="font-garage-mono text-[11px] text-[#B8962E] mb-1">02 // APPROACH</h3>
                <p className="text-[#EDE6D8]/90 leading-relaxed">{activeCaseStudy.body.approach}</p>
              </div>
              <div className="garage-panel-raised p-4">
                <h3 className="font-garage-mono text-[11px] text-[#B8962E] mb-1">03 // ARCHITECTURE</h3>
                <p className="text-[#EDE6D8]/90 leading-relaxed font-garage-mono text-[11px]">
                  {activeCaseStudy.body.architecture}
                </p>
              </div>
              <div className="garage-panel-raised p-4">
                <h3 className="font-garage-mono text-[11px] text-[#B8962E] mb-1">04 // RESULTS &amp; LEARNED</h3>
                <ul className="space-y-1 text-[#EDE6D8]/90 mb-2">
                  {activeCaseStudy.body.results.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
                <p className="text-[#9A9384] italic">{activeCaseStudy.body.learned}</p>
              </div>
            </div>

            <pre className="p-3 bg-[#070605] border border-[#B8962E]/25 text-xs font-mono text-[#EDE6D8] overflow-x-auto">
              <code>{activeCaseStudy.body.codeSnippet}</code>
            </pre>
          </section>
        )}

        {/* 4. Leather Notebook View (16 Connect-the-Dots Timeline) */}
        {sceneState === 'notebook' && (
          <section
            aria-label="Leather Notebook — 16-Dot Timeline"
            data-testid="station-notebook"
            className="pointer-events-auto my-auto max-w-4xl w-full mx-auto garage-panel p-4 sm:p-6 max-h-[76dvh] overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8962E]/30 pb-3 mb-4">
              <div>
                <span className="font-garage-mono text-[10px] text-[#B8962E]">
                  {SITE_CONTENT.ui.hotspots.notebook.code} // CONNECT THE DOTS (16 MILESTONES)
                </span>
                <h2 className="font-garage-display text-2xl sm:text-3xl text-[#EDE6D8]">
                  STITCHED LEATHER NOTEBOOK — LIFE &amp; ARCHITECTURE TIMELINE
                </h2>
              </div>
              <span className="font-garage-mono text-xs text-[#B8962E]">
                {activeDot.code} · {activeDot.year}
              </span>
            </div>

            {/* Interactive 16-Dot Constellation Canvas */}
            <div className="relative w-full h-48 sm:h-56 bg-[#070605] border border-[#B8962E]/30 mb-4 overflow-hidden">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                <polyline
                  fill="none"
                  stroke="#B8962E"
                  strokeWidth="0.35"
                  strokeOpacity="0.55"
                  points={SITE_CONTENT.timelineDots.map((d) => `${d.x},${d.y}`).join(' ')}
                />
              </svg>
              {SITE_CONTENT.timelineDots.map((dot) => {
                const isSelected = dot.id === activeDot.id;
                return (
                  <button
                    key={dot.id}
                    type="button"
                    data-testid={`timeline-dot-${dot.id}`}
                    onClick={() => {
                      garageAudio.playTick(900 + dot.id * 35);
                      setActiveTimelineDot(dot.id);
                    }}
                    aria-label={`${dot.year}: ${dot.title}`}
                    style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center cursor-pointer group"
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                        isSelected
                          ? 'bg-[#B8962E] border-[#EDE6D8] scale-125 shadow-[0_0_12px_#B8962E]'
                          : 'bg-[#121014] border-[#B8962E]/70 group-hover:scale-110'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Active Timeline Dot Caption Bar */}
            <div className="garage-panel-raised p-4">
              <div className="flex items-center justify-between font-garage-mono text-xs text-[#B8962E] mb-1">
                <span>{activeDot.code} // {activeDot.category.toUpperCase()}</span>
                <span>{activeDot.year}</span>
              </div>
              <h3 className="font-garage-sans font-semibold text-base text-[#EDE6D8] mb-1">
                {activeDot.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#9A9384] leading-relaxed">
                {activeDot.caption}
              </p>
            </div>
          </section>
        )}

        {/* 5. B-Roll Pinned Photo Wall View */}
        {sceneState === 'b-roll' && (
          <section
            aria-label="B-Roll Photo Wall, Watch & Diary"
            data-testid="station-b-roll"
            className="pointer-events-auto my-auto max-w-5xl w-full mx-auto garage-panel p-4 sm:p-6 max-h-[76dvh] overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8962E]/30 pb-3 mb-4">
              <div>
                <span className="font-garage-mono text-[10px] text-[#B8962E]">
                  {SITE_CONTENT.ui.hotspots.broll.code} // PINNED POLAROIDS, CHRONOGRAPH &amp; DIARY
                </span>
                <h2 className="font-garage-display text-2xl sm:text-3xl text-[#EDE6D8]">
                  B-ROLL ARCHIVE — AFTER-HOURS CRAFTSMANSHIP
                </h2>
              </div>
              <span className="font-garage-mono text-xs text-[#B8962E]">{activeBRoll.code}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {SITE_CONTENT.bRollItems.map((item) => {
                const selected = item.id === activeBRoll.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`broll-card-${item.id}`}
                    onClick={() => {
                      garageAudio.playTick(1050);
                      setActiveBRoll(item.id);
                    }}
                    className={`garage-panel-raised p-4 text-left cursor-pointer transition-colors ${
                      selected ? 'border-[#B8962E]' : 'hover:border-[#B8962E]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between font-garage-mono text-[10px] text-[#B8962E] mb-1">
                      <span>{item.code}</span>
                      <span className="text-[#9A9384]">{item.artifactType.toUpperCase()}</span>
                    </div>
                    <h3 className="font-garage-sans font-semibold text-sm text-[#EDE6D8] mb-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#9A9384] line-clamp-2">{item.caption}</p>
                  </button>
                );
              })}
            </div>

            <div className="garage-panel-raised p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-garage-mono text-[10px] text-[#B8962E]">
                  {activeBRoll.date} · {activeBRoll.lensSpec}
                </div>
                <div className="font-garage-sans font-semibold text-base text-[#EDE6D8] mt-0.5">
                  {activeBRoll.title} — <span className="text-[#9A9384] font-normal">{activeBRoll.subtitle}</span>
                </div>
                <p className="text-xs sm:text-sm text-[#EDE6D8]/90 mt-1">{activeBRoll.caption}</p>
              </div>
            </div>
          </section>
        )}

        {/* 6. 180° Key Transition & Koenigsegg Jesko Attack ("The Ghost") 8-Chapter Shell */}
        {isJeskoMode && (
          <section
            aria-label="The Ghost — Koenigsegg Jesko Attack 8-Chapter Experience"
            data-testid="station-jesko"
            className="pointer-events-auto mt-auto max-w-5xl w-full mx-auto garage-panel p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8962E]/30 pb-2.5 mb-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 bg-[#B8962E]/20 border border-[#B8962E] font-garage-mono text-[10px] text-[#B8962E]">
                  CHAPTER {activeChapter.number} / 08
                </span>
                <h2 className="font-garage-display text-xl sm:text-3xl text-[#EDE6D8] tracking-wide">
                  {activeChapter.title}{' '}
                  <span className="font-garage-serif italic font-normal text-[#B8962E]">
                    — {activeChapter.serifAccent}
                  </span>
                </h2>
              </div>
              <div className="font-garage-mono text-[10px] text-[#B8962E]">
                {activeChapter.specHighlight}: <strong className="text-[#EDE6D8]">{activeChapter.specValue}</strong>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#EDE6D8]/90 leading-relaxed mb-3">
              {activeChapter.description}
            </p>

            {/* 8-Chapter Dock */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {SITE_CONTENT.jeskoChapters.map((ch) => {
                const active = ch.index === activeChapter.index;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    data-testid={`jesko-chapter-btn-${ch.index}`}
                    onClick={() => {
                      garageAudio.playTick(960 + ch.index * 50);
                      setActiveJeskoChapter(ch.index);
                    }}
                    className={`gold-hairline-btn px-2 py-2 text-left cursor-pointer ${
                      active ? 'border-[#B8962E] bg-[#B8962E]/20' : ''
                    }`}
                  >
                    <div className="font-garage-mono text-[9px] text-[#B8962E]">{ch.number}</div>
                    <div className="font-garage-mono text-[10px] text-[#EDE6D8] truncate">{ch.title}</div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Bottom Station Dock & Camera Controls Bar */}
      <footer className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#B8962E]/25 z-30">
        {/* Direct Accessible Station Buttons (44x44px min touch targets) */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5">
          <button
            type="button"
            data-testid="dock-workstation"
            onClick={() => {
              garageAudio.playTick();
              setSceneState('workstation');
            }}
            className={`gold-hairline-btn shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] cursor-pointer ${
              sceneState === 'workstation' || sceneState === 'case-study'
                ? 'border-[#B8962E] bg-[#B8962E]/20 text-[#B8962E]'
                : ''
            }`}
          >
            {SITE_CONTENT.ui.hotspots.work.label}
          </button>

          <button
            type="button"
            data-testid="dock-notebook"
            onClick={() => {
              garageAudio.playTick();
              setSceneState('notebook');
            }}
            className={`gold-hairline-btn shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] cursor-pointer ${
              sceneState === 'notebook' ? 'border-[#B8962E] bg-[#B8962E]/20 text-[#B8962E]' : ''
            }`}
          >
            {SITE_CONTENT.ui.hotspots.notebook.label}
          </button>

          <button
            type="button"
            data-testid="dock-lights"
            onClick={() => {
              const mode = cycleLights();
              garageAudio.playSwitchClick(mode);
            }}
            className={`gold-hairline-btn shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] cursor-pointer ${
              lightMode === 'uv'
                ? 'border-[#7B2FFF] text-[#B79CFF]'
                : lightMode === 'off'
                  ? 'border-[#9A9384] text-[#9A9384]'
                  : 'border-[#B8962E]/60 text-[#EDE6D8]'
            }`}
          >
            {SITE_CONTENT.ui.hotspots.lights.label}: {lightMode.toUpperCase()}
          </button>

          <button
            type="button"
            data-testid="dock-key"
            onClick={() => {
              garageAudio.playKeyFobChime();
              setSceneState('jesko-reveal');
            }}
            className={`gold-hairline-btn shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] cursor-pointer ${
              isJeskoMode ? 'border-[#B8962E] bg-[#B8962E]/25 text-[#B8962E]' : ''
            }`}
          >
            {SITE_CONTENT.ui.hotspots.key.label} (180°)
          </button>

          <button
            type="button"
            data-testid="dock-broll"
            onClick={() => {
              garageAudio.playTick();
              setSceneState('b-roll');
            }}
            className={`gold-hairline-btn shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-2 font-garage-mono text-[10px] sm:text-[11px] cursor-pointer ${
              sceneState === 'b-roll' ? 'border-[#B8962E] bg-[#B8962E]/20 text-[#B8962E]' : ''
            }`}
          >
            {SITE_CONTENT.ui.hotspots.broll.label}
          </button>
        </div>

        {/* Right side: Gyroscope Toggle on Mobile + Drag Hint on Desktop */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="gyro-toggle-btn"
            onClick={handleRequestGyro}
            className={`gold-hairline-btn px-2.5 py-2 font-garage-mono text-[10px] sm:hidden cursor-pointer ${
              gyroEnabled ? 'border-[#B8962E] text-[#B8962E]' : 'text-[#9A9384]'
            }`}
          >
            {gyroEnabled ? SITE_CONTENT.ui.gyroActive : SITE_CONTENT.ui.gyroEnable}
          </button>
          <span className="hidden lg:inline font-garage-mono text-[10px] text-[#9A9384]">
            {SITE_CONTENT.ui.dragHintDesktop}
          </span>
        </div>
      </footer>

      {/* Full-Screen Menu Overlay */}
      {menuOpen && (
        <nav
          aria-label="Full-Screen Garage Navigation"
          data-testid="fullscreen-menu"
          className="pointer-events-auto fixed inset-0 z-40 bg-[#070605]/96 safe-viewport flex flex-col justify-between"
        >
          <div className="flex items-center justify-between border-b border-[#B8962E]/30 pb-3">
            <span className="font-garage-mono text-xs text-[#B8962E]">
              NAVIGATION // THE GARAGE ({SITE_CONTENT.meta.ownerName})
            </span>
            <button
              type="button"
              data-testid="close-menu-btn"
              onClick={() => {
                garageAudio.playTick();
                setMenuOpen(false);
              }}
              className="gold-hairline-btn px-4 py-2 font-garage-mono text-xs text-[#EDE6D8] cursor-pointer"
            >
              {SITE_CONTENT.ui.closeButton} [ESC]
            </button>
          </div>

          <div className="my-auto max-w-3xl w-full mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
            {SITE_CONTENT.ui.menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`menu-item-${item.id}`}
                onClick={() => {
                  garageAudio.playTick(1180);
                  setSceneState(item.id as GarageSceneState);
                }}
                className="garage-panel-raised p-5 text-left hover:border-[#B8962E] transition-colors cursor-pointer group"
              >
                <div className="font-garage-mono text-xs text-[#B8962E] mb-1">
                  {item.number} // STATION
                </div>
                <div className="font-garage-display text-3xl text-[#EDE6D8] group-hover:text-[#B8962E] transition-colors">
                  {item.label}
                </div>
                <div className="text-xs text-[#9A9384] mt-1">{item.subtitle}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#B8962E]/25 pt-3 font-garage-mono text-xs text-[#9A9384]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = toggleSound();
                  garageAudio.setEnabled(next);
                }}
                className="text-[#EDE6D8] hover:text-[#B8962E] cursor-pointer"
              >
                {soundEnabled ? SITE_CONTENT.ui.soundOn : SITE_CONTENT.ui.soundOff}
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => cycleQuality()}
                className="text-[#EDE6D8] hover:text-[#B8962E] cursor-pointer"
              >
                {SITE_CONTENT.ui.qualityLabel}: {SITE_CONTENT.ui.qualityModes[quality]}
              </button>
            </div>
            <span>{SITE_CONTENT.resume.email}</span>
          </div>
        </nav>
      )}
    </div>
  );
};
