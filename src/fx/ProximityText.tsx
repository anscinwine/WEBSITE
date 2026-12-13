import { useEffect, useRef } from 'react';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { reducedMotion } from '../core/reducedMotion';

interface ProximityLineProps {
  text: string;
  className?: string;
}

/**
 * Brightens individual words near the cursor from --ivory-dim to --cream-hi
 * by updating one CSS variable per word in the shared rAF clock loop.
 */
export function ProximityText({ text, className = '' }: ProximityLineProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const words = text.split(' ');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const spans = Array.from(container.querySelectorAll<HTMLSpanElement>('[data-prox-word]'));
    const lastValues = new Float32Array(spans.length).fill(1);

    const unsub = clock.subscribe(() => {
      if (reducedMotion.isReduced() || inputBus.isTouchPrimary) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const px = inputBus.smoothX * vw;
      const py = inputBus.smoothY * vh;

      for (let i = 0; i < spans.length; i += 1) {
        const r = spans[i].getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const d = Math.hypot(px - cx, py - cy);
        const target = d < 180 ? 1 + (1 - d / 180) * 0.65 : 1;
        if (Math.abs(target - lastValues[i]) > 0.02) {
          lastValues[i] = target;
          spans[i].style.setProperty('--prox-bright', target.toFixed(2));
        }
      }
    });

    return () => unsub();
  }, [text]);

  return (
    <span ref={containerRef} className={className}>
      {words.map((word, idx) => (
        <span key={idx}>
          <span data-prox-word="" className="prox-word">
            {word}
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}
