import { useEffect, useRef, useState } from 'react';
import { clock } from '../core/clock';
import { scrollController } from '../core/scroll';

export interface ThreadSectionItem {
  id: string;
  label: string;
}

export function Thread({ sections }: { sections: ThreadSectionItem[] }) {
  const beadRef = useRef<HTMLDivElement | null>(null);
  const mobileBarRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const lastIdxRef = useRef(0);

  useEffect(() => {
    const unsub = clock.subscribe(() => {
      const prog = scrollController.docProgress;
      if (beadRef.current) {
        beadRef.current.style.transform = `translate3d(-50%, ${(prog * 100).toFixed(2)}%, 0)`;
      }
      if (mobileBarRef.current) {
        mobileBarRef.current.style.transform = `scaleX(${prog.toFixed(4)})`;
      }
      const nextIdx = scrollController.activeSectionIndex;
      if (nextIdx !== lastIdxRef.current) {
        lastIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
        setPulseKey((k) => k + 1);
      }
    });
    return unsub;
  }, []);

  return (
    <>
      {/* Mobile 2px top progress bar */}
      <div
        aria-hidden="true"
        className="md:hidden fixed top-0 left-0 right-0 z-50 h-[2px] bg-[rgba(242,234,216,0.08)] pointer-events-none"
      >
        <div
          ref={mobileBarRef}
          className="h-full bg-[var(--cream-hi)] origin-left"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Desktop vertical thread hairline on left edge */}
      <aside
        aria-label="Section index"
        className="hidden md:flex fixed left-3 lg:left-5 top-20 bottom-10 z-30 flex-col justify-between items-center pointer-events-auto"
      >
        <div className="relative w-px flex-1 bg-[rgba(242,234,216,0.12)] flex flex-col justify-between items-center py-1">
          {/* Moving scroll bead */}
          <div
            ref={beadRef}
            aria-hidden="true"
            className="absolute top-0 left-1/2 w-2 h-full pointer-events-none"
            style={{ transform: 'translate3d(-50%, 0%, 0)' }}
          >
            <span
              key={pulseKey}
              className="block w-[7px] h-[7px] rounded-full bg-[var(--cream-hi)] mx-auto"
              style={{
                boxShadow: '0 0 10px rgba(255, 246, 226, 0.35)',
                transition: 'transform 420ms var(--ease-expo)',
              }}
            />
          </div>

          {sections.map((sec, idx) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              aria-label={`Jump to ${sec.label}`}
              title={sec.label}
              onClick={(e) => {
                e.preventDefault();
                scrollController.scrollToId(sec.id);
              }}
              className="group relative flex items-center justify-center w-6 h-4"
            >
              <span
                className="block transition-all duration-300"
                style={{
                  width: idx === activeIdx ? 12 : 6,
                  height: 1,
                  backgroundColor:
                    idx === activeIdx ? 'var(--cream-hi)' : 'rgba(242, 234, 216, 0.28)',
                }}
              />
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-5 t-meta text-[var(--ivory)] bg-[var(--bg-2)] px-2 py-0.5 border border-[rgba(242,234,216,0.14)] whitespace-nowrap">
                {String(idx + 1).padStart(2, '0')} · {sec.label}
              </span>
            </a>
          ))}
        </div>
      </aside>
    </>
  );
}
