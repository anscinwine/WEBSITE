import { useEffect, useRef } from 'react';
import { clock } from '../core/clock';
import { inputBus, type CursorMode } from '../core/input';
import { reducedMotion } from '../core/reducedMotion';

/**
 * Custom pointer cursor (fine pointers only):
 * 6px dot (lambda 18) + 36px hairline ring (lambda 7), morphing states cleanly.
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    const syncCursorClass = () => {
      document.documentElement.classList.toggle(
        'has-custom-cursor',
        !reducedMotion.isReduced() && !inputBus.isTouchPrimary
      );
    };
    syncCursorClass();
    const unsubReduced = reducedMotion.subscribe(syncCursorClass);

    let lastMode: CursorMode = 'default';
    let lastVisible = false;

    const unsubClock = clock.subscribe(() => {
      const dot = dotRef.current;
      const ring = ringRef.current;
      const label = labelRef.current;
      const arc = arcRef.current;
      if (!dot || !ring) return;

      const enabled = !reducedMotion.isReduced() && !inputBus.isTouchPrimary;
      const show = enabled && inputBus.insideWindow;

      if (show !== lastVisible) {
        lastVisible = show;
        dot.style.opacity = show ? '1' : '0';
        ring.style.opacity = show ? '1' : '0';
      }
      if (!show) return;

      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const dx = inputBus.dotX * vw;
      const dy = inputBus.dotY * vh;
      const rx = inputBus.smoothX * vw;
      const ry = inputBus.smoothY * vh;

      dot.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%)`;

      const mode: CursorMode = inputBus.down && inputBus.cursorMode === 'default'
        ? 'press'
        : inputBus.cursorMode;

      if (mode !== lastMode) {
        lastMode = mode;
        ring.dataset.mode = mode;
        if (label) {
          if (mode === 'pack') {
            label.textContent = 'Open';
          } else if (mode === 'drag') {
            label.textContent = '‹ ›';
          } else {
            label.textContent = '';
          }
        }
      }

      if (arc) {
        const circ = 113.1; // 2 * PI * 18
        const prog = mode === 'hold' ? Math.min(1, inputBus.holdProgress || Math.min(1, inputBus.holdTime / 1.2)) : 0;
        arc.style.strokeDashoffset = String(circ * (1 - prog));
        arc.style.opacity = prog > 0.02 ? '1' : '0';
      }
    });

    return () => {
      unsubClock();
      unsubReduced();
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, []);

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="fixed top-0 left-0 z-[90] pointer-events-none opacity-0 transition-opacity duration-200"
        style={{
          width: 6,
          height: 6,
          borderRadius: 999,
          backgroundColor: 'var(--cream-hi)',
        }}
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        data-mode="default"
        className="foundry-cursor-ring fixed top-0 left-0 z-[90] pointer-events-none opacity-0 flex items-center justify-center"
        style={{
          width: 36,
          height: 36,
          borderRadius: 999,
          border: '1px solid rgba(242, 234, 216, 0.55)',
          transition:
            'width 320ms var(--ease-out), height 320ms var(--ease-out), background-color 320ms var(--ease-out), border-color 320ms var(--ease-out), opacity 200ms var(--ease-out)',
        }}
      >
        <svg
          width="42"
          height="42"
          viewBox="0 0 42 42"
          className="absolute inset-0 m-auto -rotate-90 pointer-events-none"
        >
          <circle
            ref={arcRef}
            cx="21"
            cy="21"
            r="18"
            fill="none"
            stroke="var(--cream-hi)"
            strokeWidth="1.5"
            strokeDasharray="113.1"
            strokeDashoffset="113.1"
            style={{ opacity: 0 }}
          />
        </svg>
        <span
          ref={labelRef}
          className="t-meta text-[var(--cream-hi)] whitespace-nowrap"
          style={{ fontSize: 11, letterSpacing: '0.08em' }}
        />
      </div>
      <style>{`
        .foundry-cursor-ring[data-mode="hover"] {
          width: 56px !important;
          height: 56px !important;
          background-color: rgba(242, 234, 216, 0.06);
        }
        .foundry-cursor-ring[data-mode="pack"] {
          width: 68px !important;
          height: 30px !important;
          background-color: rgba(10, 10, 13, 0.86);
          border-color: rgba(255, 246, 226, 0.72) !important;
        }
        .foundry-cursor-ring[data-mode="drag"] {
          width: 52px !important;
          height: 52px !important;
        }
        .foundry-cursor-ring[data-mode="hold"] {
          width: 44px !important;
          height: 44px !important;
          background-color: rgba(242, 234, 216, 0.05);
        }
        .foundry-cursor-ring[data-mode="text"] {
          width: 2px !important;
          height: 22px !important;
          border-radius: 1px !important;
          background-color: var(--cream-hi);
          border-color: transparent !important;
        }
        .foundry-cursor-ring[data-mode="press"] {
          width: 24px !important;
          height: 24px !important;
        }
      `}</style>
    </>
  );
}
