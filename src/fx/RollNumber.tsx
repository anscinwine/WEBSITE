import { useEffect, useState } from 'react';
import { reducedMotion } from '../core/reducedMotion';

interface RollNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  pad?: number;
  className?: string;
}

/**
 * Tabular numeral roller: each digit glides vertically inside a masked column (600ms out).
 */
export function RollNumber({
  value,
  prefix = '',
  suffix = '',
  pad = 0,
  className = '',
}: RollNumberProps) {
  const [reduced, setReduced] = useState(() => reducedMotion.isReduced());

  useEffect(() => {
    return reducedMotion.subscribe(setReduced);
  }, []);

  const formatted =
    pad > 0 ? String(Math.round(value)).padStart(pad, '0') : String(Math.round(value));

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      {prefix ? <span>{prefix}</span> : null}
      {formatted.split('').map((ch, idx) => {
        const digit = Number(ch);
        if (Number.isNaN(digit) || reduced) {
          return <span key={`${idx}-${ch}`}>{ch}</span>;
        }
        return (
          <span
            key={idx}
            aria-hidden="true"
            className="relative inline-block overflow-hidden"
            style={{ height: '1.05em', lineHeight: '1.05em' }}
          >
            <span
              className="flex flex-col"
              style={{
                transform: `translateY(-${digit * 10}%)`,
                transition: 'transform 600ms var(--ease-out)',
              }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <span key={n} style={{ height: '1.05em', lineHeight: '1.05em' }}>
                  {n}
                </span>
              ))}
            </span>
          </span>
        );
      })}
      {!reduced ? <span className="sr-only">{formatted}</span> : null}
      {suffix ? <span>{suffix}</span> : null}
    </span>
  );
}
