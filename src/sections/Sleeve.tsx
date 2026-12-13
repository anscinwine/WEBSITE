import { useEffect, useRef, useState } from 'react';
import { type Pack, type ParamSet } from '../content';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { damp } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { formatMoney } from '../lib/money';
import { buildMaskedPreview } from '../lib/preview';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaIndex, MarginaliaSpec } from '../ui/Marginalia';

interface SleeveProps {
  pack: Pack | null;
  sourceRect: DOMRect | null;
  onClose: () => void;
}

export function Sleeve({ pack, sourceRect, onClose }: SleeveProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const artBoxRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const holdingRef = useRef(false);
  const devProgressRef = useRef(0);
  const swipeStartY = useRef<number | null>(null);

  const [entered, setEntered] = useState(false);
  const [activePromptIdx, setActivePromptIdx] = useState(0);
  const [devProgress, setDevProgress] = useState(0);
  const [artParams, setArtParams] = useState<ParamSet | null>(null);

  useEffect(() => {
    if (!pack) {
      setEntered(false);
      devProgressRef.current = 0;
      setDevProgress(0);
      return;
    }

    setActivePromptIdx(0);
    setArtParams(pack.prompts[0]?.params ?? pack.params);
    devProgressRef.current = 0;
    setDevProgress(0);

    // Shared-element flight from poster sourceRect
    if (sourceRect && artBoxRef.current && !reducedMotion.isReduced()) {
      const targetRect = artBoxRef.current.getBoundingClientRect();
      const dx = sourceRect.left - targetRect.left;
      const dy = sourceRect.top - targetRect.top;
      const sx = sourceRect.width / Math.max(targetRect.width, 1);
      const sy = sourceRect.height / Math.max(targetRect.height, 1);
      artBoxRef.current.style.transition = 'none';
      artBoxRef.current.style.transformOrigin = 'top left';
      artBoxRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
      requestAnimationFrame(() => {
        if (!artBoxRef.current) return;
        artBoxRef.current.style.transition = 'transform 680ms var(--ease-expo)';
        artBoxRef.current.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
      });
    }

    const raf = requestAnimationFrame(() => {
      setEntered(true);
      closeBtnRef.current?.focus();
    });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
    };
  }, [pack, sourceRect]);

  // Hold-to-develop preview (40% -> 55% over 1.2s, slow release lambda=2)
  useEffect(() => {
    if (!pack) return;
    const unsub = clock.subscribe((dt) => {
      if (holdingRef.current) {
        devProgressRef.current = Math.min(1, devProgressRef.current + dt / 1.2);
        inputBus.holdProgress = devProgressRef.current;
      } else if (devProgressRef.current > 0) {
        devProgressRef.current = damp(devProgressRef.current, 0, 2, dt);
        if (devProgressRef.current < 0.01) devProgressRef.current = 0;
        inputBus.holdProgress = devProgressRef.current;
      }
      const rounded = Math.round(devProgressRef.current * 50) / 50;
      setDevProgress((prev) => (prev !== rounded ? rounded : prev));
    });
    return () => {
      unsub();
      inputBus.holdProgress = 0;
    };
  }, [pack]);

  // Keyboard navigation + focus trap + Esc close
  useEffect(() => {
    if (!pack) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActivePromptIdx((i) => {
          const next = Math.min(pack.prompts.length - 1, i + 1);
          setArtParams(pack.prompts[next]?.params ?? pack.params);
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActivePromptIdx((i) => {
          const next = Math.max(0, i - 1);
          setArtParams(pack.prompts[next]?.params ?? pack.params);
          return next;
        });
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pack, onClose]);

  if (!pack) return null;

  const activePrompt = pack.prompts[activePromptIdx] ?? pack.prompts[0];

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sleeve-title"
      className="fixed inset-0 z-50 flex flex-col lg:flex-row bg-[rgba(5,5,7,0.92)] transition-opacity duration-500"
      style={{ opacity: entered ? 1 : 0 }}
      onPointerDown={(e) => {
        swipeStartY.current = e.clientY;
      }}
      onPointerUp={(e) => {
        if (swipeStartY.current !== null && e.clientY - swipeStartY.current > 110) {
          onClose();
        }
        swipeStartY.current = null;
      }}
    >
      {/* Left 60%: Full-bleed live art + bottom-left spec sheet + left edge strip close */}
      <div
        ref={artBoxRef}
        className="relative w-full lg:w-[56%] h-[36vh] lg:h-full shrink-0 overflow-hidden border-b lg:border-b-0 lg:border-r border-[rgba(242,234,216,0.14)]"
      >
        <ArtAnchor
          id={`sleeve-art-${pack.id}`}
          style={pack.style}
          params={artParams ?? pack.params}
          className="w-full h-full"
          zOrder={20}
        />

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,7,0.35) 0%, rgba(5,5,7,0.12) 45%, rgba(5,5,7,0.88) 100%)',
          }}
        />

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close pack sleeve"
          className="absolute top-5 left-5 z-20 px-4 py-2 rounded-full border border-[rgba(242,234,216,0.3)] bg-[rgba(10,10,13,0.85)] t-meta text-[var(--cream-hi)] hover:border-[var(--cream-hi)]"
        >
          ← Close (Esc)
        </button>

        <div className="absolute bottom-5 left-5 right-5 z-10 hidden sm:flex flex-col gap-3">
          <MarginaliaSpec
            rows={[
              { label: 'Edition', value: pack.number },
              { label: 'Prompts', value: pack.promptCount },
              { label: 'Tools', value: pack.tools.join(' · ') },
              { label: 'Version', value: pack.version },
              { label: 'Updated', value: pack.updated },
            ]}
          />
        </div>
      </div>

      {/* Right 44%: Sleeve index, expandable masked previews, included & checkout */}
      <div className="flex-1 h-[64vh] lg:h-full overflow-y-auto px-6 md:px-10 py-6 md:py-10 flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <MarginaliaIndex current={pack.number} total={5} />
            <span className="t-meta text-[var(--accent-1)]">HOLD ROW TO DEVELOP PREVIEW</span>
          </div>
          <h2 id="sleeve-title" className="t-pack text-[clamp(32px,4vw,64px)] m-0">
            {pack.number} — {pack.name}
          </h2>
          <p className="t-body text-[var(--ivory-dim)] m-0">{pack.promise}</p>
        </div>

        {/* Prompt index rows */}
        <div className="border-t border-[rgba(242,234,216,0.16)] divide-y divide-[rgba(242,234,216,0.1)]">
          {pack.prompts.map((entry, idx) => {
            const isActive = idx === activePromptIdx;
            const preview = buildMaskedPreview(
              entry.previewText,
              entry.wordLengths,
              `${pack.id}-${entry.n}`,
              isActive ? devProgress : 0
            );

            return (
              <div
                key={entry.n}
                data-cursor="hold"
                onPointerEnter={() => {
                  setActivePromptIdx(idx);
                  setArtParams(entry.params);
                }}
                onPointerDown={() => {
                  setActivePromptIdx(idx);
                  setArtParams(entry.params);
                  holdingRef.current = true;
                }}
                onPointerUp={() => {
                  holdingRef.current = false;
                }}
                onPointerLeave={() => {
                  holdingRef.current = false;
                }}
                onPointerCancel={() => {
                  holdingRef.current = false;
                }}
                className="py-3.5 transition-colors"
              >
                <button
                  type="button"
                  onFocus={() => {
                    setActivePromptIdx(idx);
                    setArtParams(entry.params);
                  }}
                  onClick={() => {
                    setActivePromptIdx(idx);
                    setArtParams(entry.params);
                  }}
                  className="w-full flex items-baseline justify-between gap-4 text-left"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="t-meta text-[var(--ivory-dim)]">{entry.n}</span>
                    <span
                      className={`text-[17px] font-medium transition-colors ${
                        isActive ? 'text-[var(--cream-hi)]' : 'text-[var(--ivory)]'
                      }`}
                    >
                      {entry.title}
                    </span>
                  </span>
                  <span className="t-meta text-[var(--ivory-dim)]">
                    {isActive ? '▾' : '▸'}
                  </span>
                </button>

                {isActive ? (
                  <div className="mt-3 pl-8 pr-2 flex flex-col gap-2">
                    <div className="t-meta text-[var(--accent-1)]">
                      {entry.tool} · {entry.description}
                    </div>
                    <p className="t-mono-prose text-[13px] text-[var(--ivory)] m-0 bg-[rgba(242,234,216,0.03)] p-3 border border-[rgba(242,234,216,0.1)]">
                      <span>{preview.readableText} </span>
                      <span
                        aria-hidden="true"
                        className="text-[var(--ivory-subtle)] tracking-[0.04em] select-none"
                      >
                        {preview.maskedText}
                      </span>
                      <span className="sr-only">
                        {preview.remainingWordCount} more words, included in the pack.
                      </span>
                    </p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Included & Purchase corner */}
        <div className="pt-4 border-t border-[rgba(242,234,216,0.16)] flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-1.5 max-w-[40ch]">
            <span className="t-meta text-[var(--ivory-dim)]">INCLUDED IN EDITION</span>
            <p className="t-meta text-[var(--ivory)] m-0 normal-case tracking-normal">
              {pack.included.join(' · ')}
            </p>
          </div>

          <a
            href={pack.checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-baseline gap-3 px-6 py-3 rounded-full border border-[rgba(255,246,226,0.45)] hover:bg-[rgba(255,246,226,0.08)] transition-colors"
          >
            <span className="t-numeral text-[36px]">{formatMoney(pack.price, pack.currency)}</span>
            <span className="t-meta text-[var(--cream-hi)]">Buy Pack ↗</span>
          </a>
        </div>

        {activePrompt ? (
          <span className="sr-only">
            Active preview: {activePrompt.title}
          </span>
        ) : null}
      </div>
    </div>
  );
}
