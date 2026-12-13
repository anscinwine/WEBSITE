import { useEffect, useRef, useState } from 'react';
import { applyParamDelta, content, type Pack, type ParamSet } from '../content';
import { clock } from '../core/clock';
import { clamp, damp, smootherstep } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { formatMoney } from '../lib/money';
import { RollNumber } from '../fx/RollNumber';
import { ArtAnchor } from '../ui/ArtAnchor';
import {
  MarginaliaCoord,
  MarginaliaIndex,
  MarginaliaSpec,
  MarginaliaTicks,
} from '../ui/Marginalia';

interface GalleryProps {
  totalSections: number;
  onOpenPack: (pack: Pack, sourceRect: DOMRect) => void;
}

export function Gallery({ totalSections, onOpenPack }: GalleryProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const posterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const smoothProgRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startScrollY: 0 });

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredTeaserId, setHoveredTeaserId] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    scrollController.registerSection('packs', sectionRef.current, 2);
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      scrollController.registerSection('packs', null, 2);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    const unsub = clock.subscribe((dt) => {
      const m = scrollController.getSectionMetrics('packs');
      const reduced = reducedMotion.isReduced();
      smoothProgRef.current = reduced
        ? m.progress
        : damp(smoothProgRef.current, m.progress, 5, dt);

      const p = smoothProgRef.current;
      const n = content.packs.length;
      const approxIdx = clamp(Math.round(p * (n - 1)), 0, n - 1);
      setActiveIndex((prev) => (prev !== approxIdx ? approxIdx : prev));

      if (!isDesktop || reduced || !trackRef.current) return;

      const vw = window.innerWidth || 1440;
      const trackWidth = trackRef.current.scrollWidth;
      const maxShift = Math.max(0, trackWidth - vw);
      const tx = -p * maxShift;
      trackRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;

      // Depth & focus per poster relative to center
      const centerX = vw * 0.5;
      for (let i = 0; i < content.packs.length; i += 1) {
        const poster = posterRefs.current[i];
        if (!poster) continue;
        const rect = poster.getBoundingClientRect();
        const itemCenter = rect.left + rect.width * 0.5;
        const distNorm = clamp(Math.abs(itemCenter - centerX) / (vw * 0.55), 0, 1);
        const focus = 1 - smootherstep(distNorm);
        const scale = 0.86 + 0.14 * focus;
        const bright = 0.55 + 0.45 * focus;
        poster.style.transform = `scale(${scale.toFixed(3)})`;
        poster.style.filter = `brightness(${bright.toFixed(2)})`;
      }
    });
    return unsub;
  }, [isDesktop]);

  const jumpToPack = (idx: number) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const rect = sec.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const span = Math.max(1, sec.offsetHeight - window.innerHeight);
    const target = top + (idx / Math.max(1, content.packs.length - 1)) * span;
    window.scrollTo({ top: target, behavior: reducedMotion.isReduced() ? 'auto' : 'smooth' });
  };

  return (
    <section
      id="packs"
      ref={sectionRef}
      aria-labelledby="gallery-heading"
      className="foundry-section relative w-full"
      style={{
        minHeight: isDesktop && !reducedMotion.isReduced()
          ? `${(content.packs.length + 1) * 100}vh`
          : 'auto',
      }}
    >
      <div
        className={`${
          isDesktop ? 'sticky top-0 h-screen overflow-hidden' : 'py-20'
        } w-full flex flex-col justify-between px-5 md:px-14 py-16 md:py-20`}
      >
        {/* Top editorial header */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <div>
            <span className="t-meta text-[var(--ivory-dim)] block mb-2">
              THE CATALOGUE · FIVE EDITIONS
            </span>
            <h2 id="gallery-heading" className="t-pack text-[clamp(32px,4.5vw,68px)] m-0">
              Prompt Packs
            </h2>
          </div>
          <div className="flex items-center gap-6">
            <MarginaliaCoord />
            <MarginaliaIndex current={3} total={totalSections} />
          </div>
        </div>

        {/* Horizontal track (desktop) / Vertical staggered sequence (mobile) */}
        <div
          ref={trackRef}
          data-cursor="drag"
          onPointerDown={(e) => {
            if (!isDesktop) return;
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startScrollY: window.scrollY,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active || !isDesktop) return;
            const dx = e.clientX - dragRef.current.startX;
            window.scrollTo(0, Math.max(0, dragRef.current.startScrollY - dx * 1.4));
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          className={`relative z-10 flex ${
            isDesktop
              ? 'flex-row items-center gap-[14vw] pl-[10vw] pr-[24vw] my-auto will-change-transform'
              : 'flex-col gap-16 py-10'
          }`}
        >
          {content.packs.map((pack, idx) => {
            const isTeaserActive = hoveredTeaserId === pack.id;
            const posterParams: ParamSet = isTeaserActive
              ? applyParamDelta(pack.params, { rim: 0.25, contrast: 0.15, detail: 0.2 })
              : pack.params;
            const priceDollars = Math.round(pack.price / 100);
            const staggerVh = idx % 2 === 0 ? -4 : 4;

            return (
              <div
                key={pack.id}
                ref={(el) => {
                  posterRefs.current[idx] = el;
                }}
                className="relative shrink-0 flex flex-col lg:flex-row items-start lg:items-end gap-6 lg:gap-10"
                style={{
                  marginTop: isDesktop ? `${staggerVh}vh` : undefined,
                  transition: 'filter 320ms var(--ease-out)',
                }}
              >
                {/* Giant outline numeral behind */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-extrabold leading-none tracking-[-0.05em] absolute -top-10 -right-4 lg:right-0 z-0"
                  style={{
                    fontSize: 'clamp(120px, 18vw, 280px)',
                    color: 'transparent',
                    WebkitTextStroke: '1px rgba(242, 234, 216, 0.16)',
                  }}
                >
                  {pack.number}
                </span>

                {/* Poster Artwork + Trigger */}
                <div className="relative z-10 flex flex-col gap-4">
                  <button
                    type="button"
                    data-cursor="pack"
                    aria-label={`Inspect ${pack.name} pack details`}
                    onPointerEnter={() => setHoveredTeaserId(pack.id)}
                    onPointerLeave={() => setHoveredTeaserId(null)}
                    onClick={(e) => {
                      const artEl = e.currentTarget.querySelector('[data-art-id]') as HTMLElement | null;
                      const rect = (artEl ?? e.currentTarget).getBoundingClientRect();
                      onOpenPack(pack, rect);
                    }}
                    className="group relative text-left block w-[78vw] sm:w-[64vw] lg:w-[50vh] h-[46vh] lg:h-[66vh] focus-visible:outline-2 focus-visible:outline-[var(--ivory)]"
                  >
                    <ArtAnchor
                      id={`gallery-pack-${pack.id}`}
                      style={pack.style}
                      params={posterParams}
                      className="w-full h-full border border-[rgba(242,234,216,0.14)]"
                      zOrder={4}
                    >
                      {/* Unfolding sample prompt teaser on hover */}
                      <div
                        className="absolute inset-0 p-5 md:p-7 flex flex-col justify-between transition-opacity duration-300"
                        style={{
                          opacity: isTeaserActive ? 1 : 0,
                          background:
                            'linear-gradient(180deg, rgba(5,5,7,0.45) 0%, rgba(5,5,7,0.88) 100%)',
                        }}
                      >
                        <span className="t-meta text-[var(--accent-1)]">
                          SAMPLE EXCERPT · CLICK TO OPEN SLEEVE
                        </span>
                        <p className="t-mono-prose text-[var(--cream-hi)] text-[13px] m-0">
                          {pack.teaser}
                        </p>
                      </div>
                    </ArtAnchor>
                  </button>

                  {/* Price IS the direct buy action */}
                  <div className="flex items-baseline justify-between gap-4">
                    <a
                      href={pack.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="hover"
                      aria-label={`Buy ${pack.name} for ${formatMoney(pack.price, pack.currency)}`}
                      className="inline-flex items-baseline gap-3 group"
                    >
                      <RollNumber
                        value={priceDollars}
                        prefix="$"
                        className="t-numeral text-[clamp(36px,4.5vw,64px)] group-hover:text-[var(--accent-1)] transition-colors"
                      />
                      <span className="t-meta text-[var(--ivory-dim)] group-hover:text-[var(--cream-hi)]">
                        {content.locales.en.ui.buyAction} ↗
                      </span>
                    </a>
                    <span className="t-meta text-[var(--ivory-dim)]">{pack.target}</span>
                  </div>
                </div>

                {/* Overlapping Pack Title & Spec Marginalia */}
                <div className="relative z-20 lg:pl-2 pb-2 flex flex-col gap-5 max-w-[36ch]">
                  <h3 className="t-pack lg:-ml-14 text-[clamp(36px,4.5vw,72px)] m-0">
                    {pack.name}
                  </h3>
                  <div className="w-full h-px bg-[rgba(242,234,216,0.2)]" />
                  <p className="t-body text-[var(--ivory-dim)] m-0">{pack.promise}</p>
                  <MarginaliaSpec
                    rows={[
                      { label: 'Prompts', value: pack.promptCount },
                      { label: 'Tools', value: pack.tools.join(', ') },
                      { label: 'Version', value: pack.version },
                      { label: 'Updated', value: pack.updated },
                      { label: 'License', value: pack.license },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom tick-mark progress bar */}
        <div className="relative z-10 flex items-center justify-between gap-4 pt-4 border-t border-[rgba(242,234,216,0.1)]">
          <div className="flex items-center gap-4">
            <span className="t-meta text-[var(--ivory-dim)]">EDITION</span>
            <MarginaliaTicks
              count={content.packs.length}
              activeIndex={activeIndex}
              onSelect={jumpToPack}
              labels={content.packs.map((p) => `Jump to ${p.name}`)}
            />
          </div>
          <span className="t-meta text-[var(--ivory-dim)]">
            {content.packs[activeIndex]?.number} — {content.packs[activeIndex]?.name}
          </span>
        </div>
      </div>
    </section>
  );
}
