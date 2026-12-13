import { useEffect, useRef, useState } from 'react';
import { applyParamDelta, content, DEFAULT_PARAMS, type ParamSet } from '../content';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { clamp, damp } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaCoord, MarginaliaIndex, MarginaliaNote } from '../ui/Marginalia';

const BASE_ANATOMY_PARAMS: ParamSet = {
  ...DEFAULT_PARAMS,
  seed: 0.44,
  scale: 0.48,
  contrast: 0.56,
  rim: 0.38,
  haze: 0.28,
  warmth: 0.48,
};

export function Anatomy({ totalSections }: { totalSections: number }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef({ rx: 0, ry: 0 });

  const [scrollProg, setScrollProg] = useState(0);
  const [hoveredLayer, setHoveredLayer] = useState<number | null>(null);
  const [reduced, setReduced] = useState(() => reducedMotion.isReduced());

  useEffect(() => {
    scrollController.registerSection('anatomy', sectionRef.current, 4);
    const unsubReduced = reducedMotion.subscribe(setReduced);
    return () => {
      scrollController.registerSection('anatomy', null, 4);
      unsubReduced();
    };
  }, []);

  useEffect(() => {
    const unsub = clock.subscribe((dt) => {
      const m = scrollController.getSectionMetrics('anatomy');
      const p = reducedMotion.isReduced() ? 0.5 : m.progress;
      setScrollProg((prev) => (Math.abs(prev - p) > 0.004 ? p : prev));

      if (!stackRef.current || reducedMotion.isReduced() || inputBus.isTouchPrimary) return;
      const targetRy = (inputBus.smoothX - 0.5) * 10; // <= +/- 5 deg
      const targetRx = -(inputBus.smoothY - 0.5) * 8;
      tiltRef.current.rx = damp(tiltRef.current.rx, targetRx, 5, dt);
      tiltRef.current.ry = damp(tiltRef.current.ry, targetRy, 5, dt);
      stackRef.current.style.transform = `perspective(1400px) rotateX(${tiltRef.current.rx.toFixed(2)}deg) rotateY(${tiltRef.current.ry.toFixed(2)}deg)`;
    });
    return unsub;
  }, []);

  const layers = content.anatomy;
  // Determine separation spread: 0..0.15 flush, 0.15..0.85 exploded, 0.85..1.0 recombined
  const spread =
    reduced
      ? 1
      : scrollProg < 0.15
        ? scrollProg / 0.15
        : scrollProg <= 0.85
          ? 1
          : clamp(1 - (scrollProg - 0.85) / 0.15, 0, 1);

  const activeLayerIdx =
    hoveredLayer !== null
      ? hoveredLayer
      : clamp(Math.floor(clamp((scrollProg - 0.12) / 0.74, 0, 0.999) * layers.length), 0, layers.length - 1);

  const activeLayer = layers[activeLayerIdx] ?? layers[0];
  const activeParams = applyParamDelta(BASE_ANATOMY_PARAMS, activeLayer.params);

  return (
    <section
      id="anatomy"
      ref={sectionRef}
      aria-labelledby="anatomy-heading"
      className="foundry-section relative w-full"
      style={{ minHeight: reduced ? 'auto' : '320vh' }}
    >
      <div
        className={`${
          reduced ? 'py-20' : 'sticky top-0 h-screen overflow-hidden'
        } w-full flex flex-col justify-between px-5 md:px-14 py-20`}
      >
        {/* Background artwork shifting per active anatomy layer */}
        <ArtAnchor
          id="anatomy-bg"
          style="contour"
          params={activeParams}
          progress={() => scrollProg}
          dissolve={() => [
            scrollController.getSectionMetrics('anatomy').enter < 1
              ? (1 - scrollController.getSectionMetrics('anatomy').enter) * 0.4
              : 0,
            scrollController.getSectionMetrics('anatomy').exit * 0.6,
          ]}
          className="absolute inset-0 pointer-events-none"
          zOrder={2}
        />

        <div className="absolute inset-0 bg-[rgba(5,5,7,0.48)] pointer-events-none z-[3]" aria-hidden="true" />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div>
            <span className="t-meta text-[var(--ivory-dim)] block mb-2">
              ARCHITECTURE OF AN INSTRUCTION
            </span>
            <h2 id="anatomy-heading" className="t-pack text-[clamp(32px,4.5vw,68px)] m-0">
              Six-Layer Anatomy
            </h2>
          </div>
          <div className="flex items-center gap-6">
            <MarginaliaCoord />
            <MarginaliaIndex current={5} total={totalSections} />
          </div>
        </div>

        {/* Main 3-column exploded stack */}
        <div className="relative z-10 grid-12 items-center gap-y-6 my-auto">
          {/* Left giant active layer numeral */}
          <div className="col-span-12 md:col-span-2 flex flex-col justify-center">
            <span className="t-section text-[clamp(64px,9vw,150px)] text-[var(--cream-hi)] leading-none">
              {activeLayer.number}
            </span>
            <span className="t-meta text-[var(--accent-1)] mt-2">{activeLayer.label}</span>
          </div>

          {/* Center 6 translucent glass layers */}
          <div className="col-span-12 md:col-span-7 flex items-center justify-center">
            <div
              ref={stackRef}
              className={`w-full flex flex-col ${reduced ? 'gap-4' : 'gap-2'} will-change-transform`}
            >
              {layers.map((layer, idx) => {
                const isActive = idx === activeLayerIdx;
                const offsetFromCenter = idx - (layers.length - 1) / 2;
                const yShift = reduced ? 0 : offsetFromCenter * spread * 14;
                const rotY = reduced ? 0 : spread * 5;
                const liftZ = isActive ? 18 : 0;

                return (
                  <div
                    key={layer.id}
                    onPointerEnter={() => setHoveredLayer(idx)}
                    onPointerLeave={() => setHoveredLayer(null)}
                    className="border transition-all duration-300 px-5 py-3.5 md:px-7 md:py-4"
                    style={{
                      transform: reduced
                        ? undefined
                        : `translate3d(${isActive ? 10 : 0}px, ${yShift.toFixed(1)}px, ${liftZ}px) rotateY(${rotY.toFixed(1)}deg)`,
                      borderColor: isActive
                        ? 'rgba(255, 246, 226, 0.55)'
                        : 'rgba(242, 234, 216, 0.14)',
                      backgroundColor: isActive
                        ? 'rgba(18, 18, 22, 0.88)'
                        : 'rgba(10, 10, 13, 0.65)',
                      opacity: isActive ? 1 : 0.42,
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-4 mb-1">
                      <span className="t-meta text-[var(--ivory-dim)]">
                        {layer.number} · {layer.label}
                      </span>
                      {isActive ? (
                        <span className="t-meta text-[var(--accent-1)]">ACTIVE LAYER</span>
                      ) : null}
                    </div>
                    <p
                      className={`t-mono-prose text-[13px] md:text-[14px] m-0 ${
                        isActive ? 'text-[var(--cream-hi)]' : 'text-[var(--ivory-dim)]'
                      }`}
                    >
                      {layer.sampleLine}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right explanation & shader effect */}
          <div className="col-span-12 md:col-span-3 flex flex-col gap-4 md:pl-4">
            <span className="t-meta text-[var(--ivory-dim)]">LAYER FUNCTION</span>
            <p className="t-body text-[var(--ivory)] m-0">{activeLayer.explanation}</p>
            <MarginaliaNote code="OUTPUT">{activeLayer.effect}</MarginaliaNote>
          </div>
        </div>

        <div className="relative z-10 flex justify-between items-center t-meta text-[var(--ivory-dim)]">
          <span>SCROLL TO SEPARATE &amp; RECOMBINE</span>
          <span>{Math.round(scrollProg * 100)}% SCRUBBED</span>
        </div>
      </div>
    </section>
  );
}
