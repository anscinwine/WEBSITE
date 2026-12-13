import { useEffect, useRef, useState } from 'react';
import { applyParamDelta, content, type ParamSet, type ScrubberSegment } from '../content';
import { clock } from '../core/clock';
import { clamp, damp } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { bindDirectionalUnderline } from '../fx/interactions';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaCoord, MarginaliaIndex, MarginaliaNote } from '../ui/Marginalia';

export function Scrubber({ totalSections }: { totalSections: number }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const splitTargetRef = useRef(0.42);
  const splitCurrentRef = useRef(0.42);
  const userTouchedRef = useRef(false);
  const draggingRef = useRef(false);

  const [splitPct, setSplitPct] = useState(42);
  const [activeNote, setActiveNote] = useState<string>(
    'Hover or focus any underlined phrase to amplify its parameter delta.'
  );
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [proParams, setProParams] = useState<ParamSet>(content.scrubber.proParams);

  useEffect(() => {
    scrollController.registerSection('scrubber', sectionRef.current, 1);
    return () => scrollController.registerSection('scrubber', null, 1);
  }, []);

  useEffect(() => {
    if (reducedMotion.isReduced()) {
      splitTargetRef.current = 0.5;
      splitCurrentRef.current = 0.5;
      setSplitPct(50);
    }

    const unsub = clock.subscribe((dt, elapsed) => {
      if (!userTouchedRef.current && !reducedMotion.isReduced()) {
        // Idle gentle drift between 30% and 55%
        splitTargetRef.current = 0.425 + 0.125 * Math.sin(elapsed * 0.48);
      }
      splitCurrentRef.current = damp(splitCurrentRef.current, splitTargetRef.current, 9, dt);
      const rounded = Math.round(splitCurrentRef.current * 1000) / 10;
      setSplitPct((prev) => (Math.abs(prev - rounded) >= 0.2 ? rounded : prev));
    });
    return unsub;
  }, []);

  const updateSplitFromClientX = (clientX: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const norm = clamp((clientX - rect.left) / Math.max(rect.width, 1), 0.1, 0.9);
    userTouchedRef.current = true;
    splitTargetRef.current = norm;
  };

  const handleSegmentHover = (seg: ScrubberSegment | null) => {
    if (!seg || !seg.key) {
      setHoveredKey(null);
      setProParams(content.scrubber.proParams);
      return;
    }
    setHoveredKey(seg.key);
    setActiveNote(seg.note ?? '');
    if (seg.params) {
      // Pulse delta at double strength on hover
      const doubled: Partial<ParamSet> = {};
      (Object.keys(seg.params) as (keyof ParamSet)[]).forEach((k) => {
        doubled[k] = (seg.params![k] ?? 0) * 1.8;
      });
      setProParams(applyParamDelta(content.scrubber.proParams, doubled));
    }
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent) => {
    userTouchedRef.current = true;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      splitTargetRef.current = clamp(splitTargetRef.current - 0.04, 0.1, 0.9);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      splitTargetRef.current = clamp(splitTargetRef.current + 0.04, 0.1, 0.9);
    } else if (e.key === 'Home') {
      e.preventDefault();
      splitTargetRef.current = 0.12;
    } else if (e.key === 'End') {
      e.preventDefault();
      splitTargetRef.current = 0.88;
    }
  };

  return (
    <section
      id="scrubber"
      ref={sectionRef}
      aria-labelledby="scrubber-heading"
      className="foundry-section relative min-h-[140vh] md:min-h-[160vh] w-full"
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between px-5 md:px-14 py-20"
      >
        {/* Single scissored artwork rendering vague (left) vs pro (right) */}
        <ArtAnchor
          id="scrubber-art"
          style="ink"
          params={content.scrubber.vagueParams}
          secondaryParams={() => proParams}
          splitX={() => splitCurrentRef.current}
          progress={() => scrollController.getSectionMetrics('scrubber').progress}
          dissolve={() => [
            scrollController.getSectionMetrics('scrubber').enter < 1
              ? (1 - scrollController.getSectionMetrics('scrubber').enter) * 0.4
              : 0,
            scrollController.getSectionMetrics('scrubber').exit * 0.65,
          ]}
          className="absolute inset-0 pointer-events-none"
          zOrder={2}
        />

        {/* Header & Marginalia */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div>
            <span className="t-meta text-[var(--ivory-dim)] block mb-2">
              SAME SUBJECT · TWO INSTRUCTIONS
            </span>
            <h2 id="scrubber-heading" className="t-pack text-[clamp(32px,4.5vw,68px)] m-0">
              Vague vs. Directed
            </h2>
          </div>

          <div className="flex items-center gap-6">
            <MarginaliaCoord />
            <MarginaliaIndex current={2} total={totalSections} />
          </div>
        </div>

        {/* Left & Right Prompt Margins */}
        <div className="relative z-10 grid-12 items-center gap-y-6 my-auto">
          <div className="col-span-12 md:col-span-5 flex flex-col gap-3 pr-2 md:pr-8">
            <span className="t-meta text-[var(--ivory-dim)]">UNDIRECTED INPUT</span>
            <p className="t-mono-prose text-[var(--ivory-dim)] m-0 bg-[rgba(5,5,7,0.58)] p-4 border border-[rgba(242,234,216,0.1)]">
              &ldquo;{content.scrubber.vague}&rdquo;
            </p>
            <MarginaliaNote code="A">{content.scrubber.vagueNote}</MarginaliaNote>
          </div>

          <div className="hidden md:block md:col-span-2" />

          <div className="col-span-12 md:col-span-5 flex flex-col gap-3 pl-2 md:pl-8">
            <span className="t-meta text-[var(--accent-1)]">ENGINEERED PROMPT</span>
            <p className="t-mono-prose text-[var(--ivory)] m-0 bg-[rgba(5,5,7,0.68)] p-4 border border-[rgba(242,234,216,0.16)]">
              {content.scrubber.pro.map((seg, i) => {
                if (!seg.key) return <span key={i}>{seg.text}</span>;
                const underlineHandlers = bindDirectionalUnderline(null);
                return (
                  <button
                    key={i}
                    type="button"
                    onPointerEnter={(e) => {
                      underlineHandlers.onPointerEnter(e);
                      handleSegmentHover(seg);
                    }}
                    onPointerLeave={(e) => {
                      underlineHandlers.onPointerLeave(e);
                      handleSegmentHover(null);
                    }}
                    onFocus={() => handleSegmentHover(seg)}
                    onBlur={() => handleSegmentHover(null)}
                    className={`dir-underline text-left text-[var(--cream-hi)] underline decoration-[rgba(255,246,226,0.35)] underline-offset-4 px-0.5 ${
                      hoveredKey === seg.key ? 'is-active bg-[rgba(255,246,226,0.1)]' : ''
                    }`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </p>
            <MarginaliaNote code="B">{activeNote}</MarginaliaNote>
          </div>
        </div>

        {/* Draggable Hairline Divider */}
        <div
          className="absolute top-0 bottom-0 z-20 pointer-events-none"
          style={{ left: `${splitPct}%` }}
        >
          <div className="w-px h-full bg-[rgba(255,246,226,0.45)]" />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Compare undirected and engineered prompt artwork"
            aria-valuemin={10}
            aria-valuemax={90}
            aria-valuenow={Math.round(splitPct)}
            data-cursor="drag"
            onKeyDown={handleDividerKeyDown}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              updateSplitFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) {
                updateSplitFromClientX(e.clientX);
              }
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            className="pointer-events-auto absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-24 flex items-center justify-center"
            style={{ touchAction: 'none' }}
          >
            <span className="w-11 h-11 rounded-full border border-[rgba(255,246,226,0.62)] bg-[rgba(10,10,13,0.88)] flex items-center justify-center t-meta text-[var(--cream-hi)]">
              ‹ ›
            </span>
          </div>
        </div>

        <div className="relative z-10 flex justify-between items-center t-meta text-[var(--ivory-dim)]">
          <span>SPLIT {Math.round(splitPct)}%</span>
          <span>DRAG DIVIDER OR USE ARROWS</span>
        </div>
      </div>
    </section>
  );
}
