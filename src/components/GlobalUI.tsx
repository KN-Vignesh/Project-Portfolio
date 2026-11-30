import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { SITE_CONTENT } from '../content/content';
import {
  useGarageStore,
  isGarageRoomState,
  GarageSceneState,
} from '../store/useGarageStore';
import { garageAudio } from '../utils/audio';
import { FieldNotebook } from './FieldNotebook';
const JeskoExperience = lazy(() =>
  import('./JeskoExperience').then((module) => ({ default: module.JeskoExperience }))
);

class ShowcaseErrorBoundary extends React.Component<
  { onReturn: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unable to open the car experience:', error);
  }

  render() {
    if (this.state.failed) {
      return (
        <div role="alert" className="fixed inset-0 z-30 grid place-content-center gap-4 bg-[#070605] p-6 text-center">
          <p>Unable to open the car experience. Check your connection and reload to try again.</p>
          <button type="button" className="gold-hairline-btn px-4 py-2" onClick={this.props.onReturn}>Return to desk</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const GlobalUI: React.FC = () => {
  const menuRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const sceneState = useGarageStore((s) => s.sceneState);
  const lightMode = useGarageStore((s) => s.lightMode);
  const uvClueRevealed = useGarageStore((s) => s.uvClueRevealed);
  const revealUvClue = useGarageStore((s) => s.revealUvClue);
  const quality = useGarageStore((s) => s.quality);
  const soundEnabled = useGarageStore((s) => s.soundEnabled);
  const menuOpen = useGarageStore((s) => s.menuOpen);
  const resumeOpen = useGarageStore((s) => s.resumeOpen);
  const activeCaseStudySlug = useGarageStore((s) => s.activeCaseStudySlug);
  const activeBRollId = useGarageStore((s) => s.activeBRollId);
  const activeTimelineDotId = useGarageStore((s) => s.activeTimelineDotId);
  const activeJeskoChapter = useGarageStore((s) => s.activeJeskoChapter);
  const gyroEnabled = useGarageStore((s) => s.gyroEnabled);

  const setSceneState = useGarageStore((s) => s.setSceneState);
  const cycleLights = useGarageStore((s) => s.cycleLights);
  const setLightMode = useGarageStore((s) => s.setLightMode);
  const returnToGarage = useGarageStore((s) => s.returnToGarage);
  const cycleQuality = useGarageStore((s) => s.cycleQuality);
  const toggleSound = useGarageStore((s) => s.toggleSound);
  const setMenuOpen = useGarageStore((s) => s.setMenuOpen);
  const setResumeOpen = useGarageStore((s) => s.setResumeOpen);
  const openCaseStudy = useGarageStore((s) => s.openCaseStudy);
  const setActiveCaseStudy = useGarageStore((s) => s.setActiveCaseStudy);
  const setActiveBRoll = useGarageStore((s) => s.setActiveBRoll);
  const setActiveTimelineDot = useGarageStore((s) => s.setActiveTimelineDot);
  const setActiveJeskoChapter = useGarageStore((s) => s.setActiveJeskoChapter);
  const setGyroEnabled = useGarageStore((s) => s.setGyroEnabled);
  const setCameraLookOffset = useGarageStore((s) => s.setCameraLookOffset);
  const previousView = useRef({ sceneState, activeCaseStudySlug });
  const previousArchiveId = useRef(activeBRollId);

  useEffect(() => {
    const previous = previousView.current;
    previousView.current = { sceneState, activeCaseStudySlug };
    if (previous.sceneState === sceneState &&
      (sceneState !== 'case-study' || previous.activeCaseStudySlug === activeCaseStudySlug)) return;
    const panel = mainRef.current?.querySelector<HTMLElement>('[data-garage-station]');
    if (panel) {
      panel.scrollTop = 0;
      panel.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    } else if (isGarageRoomState(sceneState)) {
      const station = previous.sceneState === 'case-study' ? 'workstation' : previous.sceneState;
      dockRef.current?.querySelector<HTMLButtonElement>(`[data-station="${station}"]`)?.focus({ preventScroll: true });
    }
  }, [sceneState, activeCaseStudySlug]);

  useEffect(() => {
    if (previousArchiveId.current !== activeBRollId && sceneState === 'b-roll' &&
      window.matchMedia('(max-width: 640px)').matches) {
      mainRef.current?.querySelector<HTMLElement>('#garage-archive-story')?.focus();
    }
    previousArchiveId.current = activeBRollId;
  }, [sceneState, activeBRollId]);

  // Let the topmost overlay handle Escape without navigating the station underneath it.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (resumeOpen) return;
      if (sceneState === 'jesko-reveal' || sceneState.startsWith('jesko-chapter-')) return;
      if (e.key === 'Escape') {
        if (menuOpen) {
          setMenuOpen(false);
          garageAudio.playTick();
          return;
        }
        if (sceneState === 'case-study') {
          garageAudio.playTick();
          setSceneState('workstation');
          return;
        }
        if (!isGarageRoomState(sceneState)) {
          garageAudio.playTick();
          returnToGarage();
        }
      }
      const target = e.target;
      const editing = target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'));
      if (!menuOpen && !editing && !e.ctrlKey && !e.metaKey && !e.altKey && isGarageRoomState(sceneState)) {
        if (e.key === '1') setSceneState('workstation');
        if (e.key === '2') setSceneState('notebook');
        if (e.key === '3') {
          const mode = cycleLights();
          garageAudio.playSwitchClick(mode);
        }
        if (e.key === '5') setSceneState('b-roll');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, resumeOpen, sceneState, setMenuOpen, returnToGarage, setSceneState, cycleLights]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const menu = menuRef.current;
    const items = () => Array.from(menu?.querySelectorAll<HTMLElement>('button, a[href]') ?? []);
    items()[0]?.focus();
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = items();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onTab);
    return () => {
      window.removeEventListener('keydown', onTab);
      previousFocus?.focus();
    };
  }, [menuOpen]);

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
    sceneState === 'jesko-reveal' ||
    sceneState.startsWith('jesko-chapter-');

  const activeCaseStudy =
    SITE_CONTENT.caseStudies.find((c) => c.slug === activeCaseStudySlug) ||
    SITE_CONTENT.caseStudies[0];
  const activeBRoll =
    SITE_CONTENT.bRollItems.find((b) => b.id === activeBRollId) ||
    SITE_CONTENT.bRollItems[0];
  const activeChapter =
    SITE_CONTENT.jeskoChapters.find((ch) => ch.index === activeJeskoChapter) ||
    SITE_CONTENT.jeskoChapters[0];
  const projectIndex = SITE_CONTENT.caseStudies.indexOf(activeCaseStudy);
  const selectedProject = activeCaseStudy;
  const selectProject = (direction: number) => {
    garageAudio.playTick();
    const index = (projectIndex + direction + SITE_CONTENT.caseStudies.length) % SITE_CONTENT.caseStudies.length;
    setActiveCaseStudy(SITE_CONTENT.caseStudies[index].slug);
  };
  const closeStation = () => {
    garageAudio.playTick();
    returnToGarage();
  };
  const notebookEntryIndex = SITE_CONTENT.timelineDots.findIndex((entry) => entry.id === activeTimelineDotId);
  const notebookEntry = SITE_CONTENT.timelineDots[notebookEntryIndex];

  if (isJeskoMode) {
    return (
      <ShowcaseErrorBoundary onReturn={returnToGarage}>
        <Suspense fallback={<div role="status" className="fixed inset-0 z-30 grid place-items-center bg-[#070605] text-[#EDE6D8]">Preparing the experience…</div>}>
          <JeskoExperience onEnterEngineeringGarage={returnToGarage} />
        </Suspense>
      </ShowcaseErrorBoundary>
    );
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
            className="garage-brand cursor-pointer text-left"
          >
            <span>{SITE_CONTENT.meta.ownerName}</span>
            <small>AI engineer · Bengaluru</small>
          </button>

          {!inGarageRoom && (
            <button
              type="button"
              data-testid="back-to-garage-btn"
              onClick={() => {
                garageAudio.playTick();
                returnToGarage();
              }}
              className="garage-nav-link cursor-pointer"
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
            className="garage-nav-link garage-nav-resume cursor-pointer"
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
            aria-pressed={soundEnabled}
            className="garage-nav-link garage-nav-sound cursor-pointer"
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
            className="garage-nav-link garage-nav-quality cursor-pointer"
          >
            {SITE_CONTENT.ui.qualityLabel}: {SITE_CONTENT.ui.qualityModes[quality]}
          </button>

          <button
            type="button"
            className="garage-uv-toggle cursor-pointer"
            aria-label="Toggle ultraviolet light"
            aria-pressed={lightMode === 'uv'}
            onClick={() => {
              const next = lightMode === 'uv' ? 'on' : 'uv';
              setLightMode(next);
              garageAudio.playSwitchClick(next);
            }}
          >
            UV
          </button>

          <button
            type="button"
            data-testid="menu-toggle-btn"
            aria-expanded={menuOpen}
            aria-controls="garage-menu"
            onClick={() => {
              garageAudio.playTick(1100);
              setMenuOpen(!menuOpen);
            }}
            className="garage-menu-toggle cursor-pointer"
          >
            {menuOpen ? SITE_CONTENT.ui.closeButton : SITE_CONTENT.ui.menuButton}
          </button>
        </div>
      </header>

      {/* Center / Station Active Viewports */}
      <main ref={mainRef} className="relative my-auto w-full min-h-0 flex-1 flex flex-col justify-between py-3 overflow-hidden">
        {/* 1. Open Garage Room Hero Headline & UV Mirror Status */}
        {inGarageRoom && (
          <div className="garage-intro-layout">
            <p className="garage-lamp-instruction">Move the light to explore <span>Drag to look around</span></p>
            <div className="garage-intro">
              <p className="garage-eyebrow">AI engineer &amp; builder</p>
              <h1>Thoughtful systems.<br />Made to be useful.</h1>
              <p className="garage-intro-copy">{SITE_CONTENT.meta.subHeadline}</p>
              <button type="button" className="garage-text-action pointer-events-auto" onClick={() => setSceneState('workstation')}>
                Explore selected work <span aria-hidden="true">↗</span>
              </button>
            </div>

            {/* UV Blacklight Mirror Inscription Panel when lightMode === 'uv' */}
            {sceneState === 'garage-uv' && (
              <div
                data-testid="uv-mirror-panel"
                className="pointer-events-auto garage-uv-note"
              >
                <p className="garage-eyebrow">Ultraviolet light</p>
                <p className="garage-uv-copy">{uvClueRevealed ? 'There is something behind you.' : 'Explore the room with the light.'}</p>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      if (uvClueRevealed) {
                        garageAudio.playKeyFobChime();
                        setSceneState('key-transition');
                      } else {
                        revealUvClue();
                      }
                    }}
                    className="garage-text-action cursor-pointer"
                  >
                    {uvClueRevealed ? 'Take the key' : 'Reveal the clue'} <span aria-hidden="true">↗</span>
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
            data-garage-station
            className="pointer-events-auto my-auto garage-panel garage-station garage-work-view"
          >
            <div className="garage-station-header">
              <div>
                <span className="garage-section-label">
                  Selected work
                </span>
                <h2 tabIndex={-1} className="garage-section-title">
                  Ideas, put to work.
                </h2>
              </div>
              <button type="button" className="garage-station-close" aria-label="Close selected work" title="Close selected work (Esc)" onClick={closeStation}>×</button>
            </div>

            <article className="garage-project-feature" aria-live="polite">
              <p className="garage-project-category">{selectedProject.category} · {selectedProject.year}</p>
              <h3>{selectedProject.title}</h3>
              <p className="garage-project-description">{selectedProject.problem}</p>
              <p className="garage-project-metric">{selectedProject.metric}</p>
              <div className="garage-project-stack">{selectedProject.stack.slice(0, 4).map((technology) => <span key={technology}>{technology}</span>)}</div>
              <button
                type="button"
                data-testid={`case-card-${selectedProject.slug}`}
                onClick={() => {
                  garageAudio.playTick(1240);
                  openCaseStudy(selectedProject.slug);
                }}
                className="garage-text-action cursor-pointer"
              >
                Read case study <span aria-hidden="true">↗</span>
              </button>
            </article>
            <div className="garage-project-controls">
              <span className="garage-project-number">{String(projectIndex + 1).padStart(2, '0')} / {String(SITE_CONTENT.caseStudies.length).padStart(2, '0')}</span>
              <div>
                <button type="button" aria-label="Previous project" onClick={() => selectProject(-1)}>←</button>
                <button type="button" aria-label="Next project" onClick={() => selectProject(1)}>→</button>
              </div>
            </div>
          </section>
        )}

        {/* 3. Individual Case Study Detail View */}
        {sceneState === 'case-study' && (
          <section
            aria-label={`Case Study — ${activeCaseStudy.title}`}
            data-testid="station-case-study"
            data-garage-station
            className="pointer-events-auto my-auto garage-panel garage-station garage-detail-view"
          >
            <div className="garage-station-header">
              <div>
                <span className="garage-section-label">
                  Case study · {activeCaseStudy.category}
                </span>
                <h2 tabIndex={-1} className="garage-section-title">
                  {activeCaseStudy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  garageAudio.playTick();
                  setSceneState('workstation');
                }}
                className="garage-text-action cursor-pointer"
              >
                ← Back to work
              </button>
            </div>

            <p className="garage-detail-metric">{activeCaseStudy.metric}</p>
            <div className="garage-project-stack">{activeCaseStudy.stack.map((technology) => <span key={technology}>{technology}</span>)}</div>
            <div className="garage-detail-sections">
              <div>
                <h3>Challenge</h3>
                <p className="text-[#EDE6D8]/90 leading-relaxed">{activeCaseStudy.body.problem}</p>
              </div>
              <div>
                <h3>Approach</h3>
                <p className="text-[#EDE6D8]/90 leading-relaxed">{activeCaseStudy.body.approach}</p>
              </div>
              <div>
                <h3>Architecture</h3>
                <p className="text-[#EDE6D8]/90 leading-relaxed">
                  {activeCaseStudy.body.architecture}
                </p>
              </div>
              <div>
                <h3>Results &amp; lessons</h3>
                <ul className="space-y-1 text-[#EDE6D8]/90 mb-2">
                  {activeCaseStudy.body.results.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
                <p className="text-[#9A9384] italic">{activeCaseStudy.body.learned}</p>
              </div>
            </div>

            <pre className="garage-code-sample">
              <code>{activeCaseStudy.body.codeSnippet}</code>
            </pre>
            <div className="garage-project-controls">
              <span className="garage-project-number">Case study {String(projectIndex + 1).padStart(2, '0')} / {String(SITE_CONTENT.caseStudies.length).padStart(2, '0')}</span>
              <div>
                <button type="button" aria-label="Previous case study" onClick={() => selectProject(-1)}>←</button>
                <button type="button" aria-label="Next case study" onClick={() => selectProject(1)}>→</button>
              </div>
            </div>
          </section>
        )}

        {/* 4. Leather Notebook View (16 Connect-the-Dots Timeline) */}
        {sceneState === 'notebook' && (
          <FieldNotebook
            entry={notebookEntry}
            onSelect={(id) => {
              setActiveTimelineDot(id);
              garageAudio.playTick(700 + (id - 1) * 30);
            }}
            onClose={closeStation}
            onResume={() => {
              garageAudio.playTick();
              setResumeOpen(true);
            }}
          />
        )}

        {/* 5. B-Roll Pinned Photo Wall View */}
        {sceneState === 'b-roll' && (
          <section
            aria-label="B-Roll Photo Wall, Watch & Diary"
            data-testid="station-b-roll"
            data-garage-station
            className="pointer-events-auto my-auto garage-panel garage-station garage-archive-view"
          >
            <div className="garage-station-header">
              <div>
                <span className="garage-section-label">B-roll / Studio archive</span>
                <h2 tabIndex={-1} className="garage-section-title">
                  The things between projects.
                </h2>
              </div>
              <button type="button" className="garage-station-close" aria-label="Close B-roll" title="Close B-roll (Esc)" onClick={closeStation}>×</button>
            </div>

            <div className="garage-archive-layout">
              <nav aria-label="Archive items" className="garage-archive-list">
                {SITE_CONTENT.bRollItems.map((item, index) => {
                  const selected = item.id === activeBRoll.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`broll-card-${item.id}`}
                      aria-pressed={selected}
                      aria-controls="garage-archive-story"
                      onClick={() => {
                        garageAudio.playTick(1050);
                        setActiveBRoll(item.id);
                      }}
                      className="garage-archive-item"
                    >
                      <span className="garage-archive-number">{String(index + 1).padStart(2, '0')}</span>
                      <span><strong>{item.title}</strong><small>{item.artifactType}</small></span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  );
                })}
              </nav>

              <article id="garage-archive-story" tabIndex={-1} className="garage-archive-story" aria-live="polite" aria-atomic="true">
                <span className="garage-project-category">{activeBRoll.code} / {activeBRoll.artifactType}</span>
                <h3>{activeBRoll.title}</h3>
                <p className="garage-archive-subtitle">{activeBRoll.subtitle}</p>
                <p>{activeBRoll.caption}</p>
                <dl>
                  <div><dt>Recorded</dt><dd>{activeBRoll.date}</dd></div>
                  <div><dt>Details</dt><dd>{activeBRoll.lensSpec}</dd></div>
                </dl>
              </article>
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
      {sceneState !== 'key-transition' && <footer className="pointer-events-auto garage-footer z-30">
        {/* Direct Accessible Station Buttons (44x44px min touch targets) */}
        <div ref={dockRef} role="navigation" aria-label="Garage stations" className="garage-footer-nav">
          <button
            type="button"
            data-testid="dock-workstation"
            data-station="workstation"
            aria-current={sceneState === 'workstation' || sceneState === 'case-study' ? 'page' : undefined}
            title="Selected work (1 from the room)"
            onClick={() => {
              garageAudio.playTick();
              setSceneState('workstation');
            }}
            className="garage-footer-link cursor-pointer"
          >
            {SITE_CONTENT.ui.hotspots.work.label}
          </button>

          <button
            type="button"
            data-testid="dock-notebook"
            data-station="notebook"
            aria-current={sceneState === 'notebook' ? 'page' : undefined}
            title="Field notebook (2 from the room)"
            onClick={() => {
              garageAudio.playTick();
              setSceneState('notebook');
            }}
            className="garage-footer-link cursor-pointer"
          >
            {SITE_CONTENT.ui.hotspots.notebook.label}
          </button>

          <button
            type="button"
            data-testid="dock-lights"
            data-light-mode={lightMode}
            title="Cycle room lighting: On → Off → UV"
            onClick={() => {
              const mode = cycleLights();
              garageAudio.playSwitchClick(mode);
            }}
            className="garage-footer-link cursor-pointer"
          >
            <span aria-live="polite" aria-atomic="true">{SITE_CONTENT.ui.hotspots.lights.label}: {lightMode.toUpperCase()}</span>
          </button>

          <button
            type="button"
            data-testid="dock-broll"
            data-station="b-roll"
            aria-current={sceneState === 'b-roll' ? 'page' : undefined}
            title="Studio archive (5 from the room)"
            onClick={() => {
              garageAudio.playTick();
              setSceneState('b-roll');
            }}
            className="garage-footer-link cursor-pointer"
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
          <span className="hidden lg:inline garage-footer-hint">
            {inGarageRoom ? 'Drag to look around' : sceneState === 'case-study' ? 'Esc / Back to work' : 'Esc / Back to garage'}
          </span>
        </div>
      </footer>}

      {/* Full-Screen Menu Overlay */}
      {menuOpen && (
        <nav
          id="garage-menu"
          ref={menuRef}
          aria-label="Full-Screen Garage Navigation"
          data-testid="fullscreen-menu"
          className="pointer-events-auto fixed inset-0 z-40 garage-menu safe-viewport flex flex-col justify-between"
        >
          <div className="flex items-center justify-between border-b border-[#B8962E]/30 pb-3">
            <span className="garage-eyebrow">
              {SITE_CONTENT.meta.ownerName} / INDEX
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

          <div className="garage-menu-list my-auto max-w-4xl w-full mx-auto py-4">
            {SITE_CONTENT.ui.menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`menu-item-${item.id}`}
                onClick={() => {
                  garageAudio.playTick(1180);
                  setSceneState(item.id as GarageSceneState);
                }}
                className="garage-menu-item text-left cursor-pointer group"
              >
                <span className="garage-menu-number">{item.number}</span>
                <span className="garage-menu-name">{item.label}</span>
                <span className="garage-menu-subtitle">{item.subtitle}</span>
                <span aria-hidden="true" className="garage-menu-arrow">↗</span>
              </button>
            ))}
            <a href={`mailto:${SITE_CONTENT.resume.email}`} className="garage-menu-item text-left">
              <span className="garage-menu-number">06</span>
              <span className="garage-menu-name">Contact</span>
              <span className="garage-menu-subtitle">Start a conversation</span>
              <span aria-hidden="true" className="garage-menu-arrow">↗</span>
            </a>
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
