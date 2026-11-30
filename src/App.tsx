import React from 'react';
import { useGarageStore } from './store/useGarageStore';
import { Preloader } from './components/Preloader';
import { GarageScene } from './components/GarageScene';
import { GlobalUI } from './components/GlobalUI';
import { ResumeOverlay } from './components/ResumeOverlay';
import { KeyFobCursor } from './components/KeyFobCursor';

export function App() {
  const sceneState = useGarageStore((s) => s.sceneState);
  const quality = useGarageStore((s) => s.quality);
  const isJeskoMode =
    sceneState === 'key-transition' ||
    sceneState === 'jesko-reveal' ||
    sceneState.startsWith('jesko-chapter-');

  return (
    <div className="relative w-full h-[100dvh] bg-[#070605] text-[#EDE6D8] overflow-hidden select-none">
      {/* Persistent 3D Nocturnal Garage Scene (unmounted during full-screen Jesko 3D studio mode to keep a single WebGL context) */}
      {!isJeskoMode && <GarageScene />}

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
