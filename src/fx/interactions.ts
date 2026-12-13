import { useEffect, useRef, useState } from 'react';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { reducedMotion } from '../core/reducedMotion';

/**
 * Magnetic attraction hook: leans <= 8px toward cursor within 90px,
 * inner label drifts 1.4x further, damped return.
 */
export function useMagnetic<T extends HTMLElement>(maxOffset = 8) {
  const ref = useRef<T | null>(null);
  const innerRef = useRef<HTMLElement | null>(null);
  const stateRef = useRef({ ox: 0, oy: 0, ix: 0, iy: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const unsub = clock.subscribe((dt) => {
      if (!el || reducedMotion.isReduced() || inputBus.isTouchPrimary) {
        if (stateRef.current.ox !== 0 || stateRef.current.oy !== 0) {
          stateRef.current = { ox: 0, oy: 0, ix: 0, iy: 0 };
          el.style.transform = '';
          if (innerRef.current) innerRef.current.style.transform = '';
        }
        return;
      }

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const px = inputBus.smoothX * window.innerWidth;
      const py = inputBus.smoothY * window.innerHeight;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);

      let tx = 0;
      let ty = 0;
      if (dist < 90 && dist > 0.1) {
        const strength = (1 - dist / 90) * maxOffset;
        tx = (dx / dist) * strength;
        ty = (dy / dist) * strength;
      }

      const k = 1 - Math.exp(-6 * dt);
      const s = stateRef.current;
      s.ox += (tx - s.ox) * k;
      s.oy += (ty - s.oy) * k;
      s.ix += (tx * 1.4 - s.ix) * k;
      s.iy += (ty * 1.4 - s.iy) * k;

      if (Math.abs(s.ox) > 0.04 || Math.abs(s.oy) > 0.04) {
        el.style.transform = `translate3d(${s.ox.toFixed(2)}px, ${s.oy.toFixed(2)}px, 0)`;
        if (innerRef.current) {
          innerRef.current.style.transform = `translate3d(${(s.ix - s.ox).toFixed(2)}px, ${(s.iy - s.oy).toFixed(2)}px, 0)`;
        }
      } else if (el.style.transform) {
        el.style.transform = '';
        if (innerRef.current) innerRef.current.style.transform = '';
      }
    });

    return () => {
      unsub();
    };
  }, [maxOffset]);

  return { ref, innerRef };
}

/**
 * Masked reveal observer: reveals once at >= 20% visibility with expo curve.
 */
export function useRevealVisible<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion.isReduced()) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

/**
 * Directional underline helper: enters from cursor side, exits out opposite side.
 */
export function bindDirectionalUnderline(el: HTMLElement | null): {
  onPointerEnter: (e: React.PointerEvent) => void;
  onPointerLeave: (e: React.PointerEvent) => void;
} {
  return {
    onPointerEnter: (e: React.PointerEvent) => {
      const target = el ?? (e.currentTarget as HTMLElement);
      const rect = target.getBoundingClientRect();
      const fromLeft = e.clientX - rect.left < rect.width * 0.5;
      target.style.setProperty('--u-origin', fromLeft ? 'left center' : 'right center');
    },
    onPointerLeave: (e: React.PointerEvent) => {
      const target = el ?? (e.currentTarget as HTMLElement);
      const rect = target.getBoundingClientRect();
      const exitRight = e.clientX - rect.left > rect.width * 0.5;
      target.style.setProperty('--u-origin', exitRight ? 'right center' : 'left center');
    },
  };
}
