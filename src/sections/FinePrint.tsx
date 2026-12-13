import { useEffect, useRef, useState } from 'react';
import { content } from '../content';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { MarginaliaCoord, MarginaliaIndex, MarginaliaNote } from '../ui/Marginalia';

export function FinePrint({ totalSections }: { totalSections: number }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeId, setActiveId] = useState<string | null>(content.finePrint[0]?.id ?? null);
  const [reduced, setReduced] = useState(() => reducedMotion.isReduced());

  useEffect(() => {
    scrollController.registerSection('fine-print', sectionRef.current, 7);
    const unsub = reducedMotion.subscribe(setReduced);
    return () => {
      scrollController.registerSection('fine-print', null, 7);
      unsub();
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const btns = sectionRef.current?.querySelectorAll<HTMLButtonElement>('[data-fine-btn]');
    if (!btns) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      btns[Math.min(btns.length - 1, idx + 1)]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      btns[Math.max(0, idx - 1)]?.focus();
    }
  };

  return (
    <section
      id="fine-print"
      ref={sectionRef}
      aria-labelledby="fine-print-heading"
      className="foundry-section relative w-full py-24 px-5 md:px-14 border-t border-[rgba(242,234,216,0.12)]"
    >
      <div className="flex items-start justify-between gap-4 mb-14">
        <span className="t-meta text-[var(--ivory-dim)]">TERMS &amp; SPECIFICATION</span>
        <div className="flex items-center gap-6">
          <MarginaliaCoord />
          <MarginaliaIndex current={8} total={totalSections} />
        </div>
      </div>

      <div className="grid-12 items-start gap-y-12">
        {/* Left editorial pull-quote */}
        <div className="col-span-12 lg:col-span-5 lg:sticky lg:top-28 flex flex-col gap-6">
          <h2 id="fine-print-heading" className="t-pack text-[clamp(36px,5.2vw,84px)] m-0">
            Plain terms, commercial clarity.
          </h2>
          <MarginaliaNote code="LIC">
            Hover or focus any clause to read scope, delivery formats, and sample notice.
          </MarginaliaNote>
        </div>

        {/* Right 8 editorial statements expanding via grid-template-rows */}
        <div className="col-span-12 lg:col-span-7 border-t border-[rgba(242,234,216,0.16)]">
          {content.finePrint.map((item, idx) => {
            const isOpen = reduced || activeId === item.id;
            const dimmed = !reduced && activeId !== null && activeId !== item.id;

            return (
              <div
                key={item.id}
                onPointerEnter={() => setActiveId(item.id)}
                className="border-b border-[rgba(242,234,216,0.12)] py-5 transition-opacity duration-300"
                style={{ opacity: dimmed ? 0.55 : 1 }}
              >
                <button
                  type="button"
                  data-fine-btn=""
                  aria-expanded={isOpen}
                  onFocus={() => setActiveId(item.id)}
                  onClick={() => setActiveId((cur) => (cur === item.id ? null : item.id))}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className="w-full text-left flex items-baseline gap-5"
                >
                  <span className="t-meta text-[var(--ivory-dim)] shrink-0">{item.code}</span>
                  <span className="text-[clamp(18px,1.5vw,23px)] font-semibold text-[var(--cream-hi)] leading-[1.3]">
                    {item.statement}
                  </span>
                </button>

                <div
                  className="grid transition-[grid-template-rows,opacity] duration-300 pl-10"
                  style={{
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                    opacity: isOpen ? 1 : 0,
                    transitionTimingFunction: 'var(--ease-out)',
                  }}
                >
                  <div className="overflow-hidden">
                    <p className="t-body text-[var(--ivory-dim)] pt-3 pb-1 m-0">
                      {item.detail}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
