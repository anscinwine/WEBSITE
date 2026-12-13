import { useEffect, useRef } from 'react';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';

export function MarginaliaIndex({
  current,
  total,
  className = '',
}: {
  current: number | string;
  total: number | string;
  className?: string;
}) {
  const a = String(current).padStart(2, '0');
  const b = String(total).padStart(2, '0');
  return (
    <span className={`marginalia-index ${className}`}>
      {a} / {b}
    </span>
  );
}

export function MarginaliaSpec({
  rows,
  className = '',
}: {
  rows: Array<{ label: string; value: string | number }>;
  className?: string;
}) {
  return (
    <dl className={`marginalia-spec ${className}`}>
      {rows.map((r) => (
        <div key={r.label} className="contents">
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MarginaliaCoord({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    let last = '';
    const unsub = clock.subscribe(() => {
      const el = ref.current;
      if (!el) return;
      const next = `X ${inputBus.smoothX.toFixed(2)} Y ${inputBus.smoothY.toFixed(2)}`;
      if (next !== last) {
        last = next;
        el.textContent = next;
      }
    });
    return unsub;
  }, []);

  return (
    <span ref={ref} className={`marginalia-coord ${className}`}>
      X 0.50 Y 0.42
    </span>
  );
}

export function MarginaliaNote({
  code,
  children,
  className = '',
}: {
  code?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`marginalia-note ${className}`}>
      <span className="marginalia-note-leader" aria-hidden="true" />
      <span>
        {code ? <span className="text-[var(--ivory)] mr-2">{code}</span> : null}
        {children}
      </span>
    </div>
  );
}

export function MarginaliaTicks({
  count,
  activeIndex,
  onSelect,
  labels,
  className = '',
}: {
  count: number;
  activeIndex: number;
  onSelect?: (index: number) => void;
  labels?: string[];
  className?: string;
}) {
  return (
    <div className={`marginalia-ticks ${className}`} role={onSelect ? 'group' : undefined}>
      {Array.from({ length: count }).map((_, i) =>
        onSelect ? (
          <button
            key={i}
            type="button"
            aria-label={labels?.[i] ?? `Item ${i + 1}`}
            onClick={() => onSelect(i)}
            className="p-2 -m-2 flex items-center justify-center"
          >
            <span className={`marginalia-tick block ${i === activeIndex ? 'is-active' : ''}`} />
          </button>
        ) : (
          <span
            key={i}
            aria-hidden="true"
            className={`marginalia-tick ${i === activeIndex ? 'is-active' : ''}`}
          />
        )
      )}
    </div>
  );
}
