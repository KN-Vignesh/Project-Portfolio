import React, { lazy, Suspense } from 'react';
import { useGarageStore } from './store/useGarageStore';
import { Preloader } from './components/Preloader';
import { GlobalUI } from './components/GlobalUI';
import { ResumeOverlay } from './components/ResumeOverlay';
import { KeyFobCursor } from './components/KeyFobCursor';

const GarageScene = lazy(() =>
  import('./components/GarageScene').then((module) => ({ default: module.GarageScene }))
);

class GarageSceneErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unable to load the garage scene:', error);
  }

  render() {
    return this.state.failed
      ? <div role="alert" className="fixed bottom-16 right-6 max-w-xs text-xs text-[#b8afa0]">The 3D garage could not load. Reload to try again; portfolio navigation remains available.</div>
      : this.props.children;
  }
}

export function App() {
  const sceneState = useGarageStore((s) => s.sceneState);
  const quality = useGarageStore((s) => s.quality);
  const isJeskoMode =
    sceneState === 'jesko-reveal' ||
    sceneState.startsWith('jesko-chapter-');

  return (
    <div className="relative w-full h-[100dvh] bg-[#070605] text-[#EDE6D8] overflow-hidden select-none">
      {/* Persistent 3D Nocturnal Garage Scene (unmounted during full-screen Jesko 3D studio mode to keep a single WebGL context) */}
      {!isJeskoMode && (
        <GarageSceneErrorBoundary>
          <Suspense fallback={<div role="status" className="fixed bottom-16 right-6 text-xs text-[#b8afa0]">Preparing the garage…</div>}>
            <GarageScene />
          </Suspense>
        </GarageSceneErrorBoundary>
      )}

      {/* Atmospheric Film Grain & Nocturnal Vignette (disabled in Lite mode for performance) */}
      {quality !== 'lite' && (
        <>
          <div className="garage-vignette fixed inset-0 z-10" />
          <div className="garage-film-grain fixed inset-0 z-10" />
        </>
      )}

      {/* Preloader Gate */}
      {sceneState === 'preloader' ? <Preloader /> : <GlobalUI />}

      {/* Always-accessible Skip-to-Resume Modal Overlay */}
      <ResumeOverlay />

      {/* Custom Koenigsegg Key-Fob Desktop Pointer & Mobile Visual Haptic Fallback */}
      <KeyFobCursor />
    </div>
  );
}

export default App;
