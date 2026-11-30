import React, { useEffect, useRef, useState } from 'react';
import { garageAudio } from '../utils/audio';

/**
 * Reference-grade minimal nocturnal cursor (`mix-blend-mode: difference`):
 * - Instant 4px center dot (`cursor__dot`)
 * - Smoothly damped 38px 1px white ring (`cursor__ring`) that expands to 70px on interactive hover
 *   and 86px dashed on active drag
 * - Contextual uppercase mono label (`Hold`, `Stage`, `Steer`, `Drag · Click`, `Inspect`, `Again`)
 *   read automatically from `data-cursor` on hovered elements.
 * - Automatically hidden on coarse/touch pointers (`@media (pointer: coarse)`).
 */
export const KeyFobCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [isPointerFine, setIsPointerFine] = useState(false);
  const [isHover, setIsHover] = useState(false);
  const [isDrag, setIsDrag] = useState(false);
  const [cursorLabel, setCursorLabel] = useState<string>('');
  const [hapticFlash, setHapticFlash] = useState<'light' | 'medium' | 'heavy' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fine =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;
    setIsPointerFine(fine);

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      }

      const el = e.target as HTMLElement | null;
      if (!el) return;
      const customCursorEl = el.closest?.('[data-cursor]') as HTMLElement | null;
      const interactiveEl = el.closest?.(
        'a, button, [role="button"], input, select, [data-cursor]'
      ) as HTMLElement | null;

      if (customCursorEl) {
        const label = customCursorEl.getAttribute('data-cursor') || '';
        setCursorLabel(label);
        setIsHover(true);
      } else if (interactiveEl) {
        setCursorLabel('');
        setIsHover(true);
      } else {
        setCursorLabel('');
        setIsHover(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      const customCursorEl = el?.closest?.('[data-cursor]') as HTMLElement | null;
      const label = customCursorEl?.getAttribute('data-cursor') || '';
      if (label.toLowerCase().includes('drag') || label.toLowerCase().includes('steer')) {
        setIsDrag(true);
      }
    };

    const onPointerUp = () => {
      setIsDrag(false);
    };

    const tick = () => {
      ringX += (targetX - ringX) * 0.19;
      ringY += (targetY - ringY) * 0.19;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    if (fine) {
      rafId = window.requestAnimationFrame(tick);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
    }

    const unsubscribeHaptic = garageAudio.onHapticPulse((intensity) => {
      setHapticFlash(intensity);
      window.setTimeout(() => setHapticFlash(null), 220);
    });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      unsubscribeHaptic();
    };
  }, []);

  return (
    <>
      {/* Subtle cross-platform haptic edge pulse */}
      {hapticFlash && (
        <div
          className={`pointer-events-none fixed inset-0 z-[95] border transition-opacity duration-200 ${
            hapticFlash === 'heavy'
              ? 'border-[#EDE6D8]/35 shadow-[inset_0_0_28px_rgba(237,230,216,0.12)]'
              : 'border-[#B8962E]/30 shadow-[inset_0_0_18px_rgba(184,150,46,0.1)]'
          }`}
          aria-hidden="true"
        />
      )}

      {/* Minimal Difference-Blend Cursor (Desktop fine pointer only) */}
      {isPointerFine && (
        <div
          id="cursor"
          className={`ref-cursor ${isHover ? 'is-hover' : ''} ${isDrag ? 'is-drag' : ''}`}
          aria-hidden="true"
        >
          <div ref={dotRef} className="ref-cursor__dot" />
          <div ref={ringRef} className="ref-cursor__ring">
            <span className="ref-cursor__label">{cursorLabel}</span>
          </div>
        </div>
      )}
    </>
  );
};
