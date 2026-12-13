import { useEffect, useRef, useState } from 'react';
import { content, DEFAULT_PARAMS } from '../content';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { damp } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { formatMoney } from '../lib/money';
import { useMagnetic } from '../fx/interactions';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaCoord, MarginaliaIndex } from '../ui/Marginalia';

export function Finale({
  totalSections,
  onAnnounce,
}: {
  totalSections: number;
  onAnnounce: (msg: string) => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const lensRef = useRef(0);
  const holdingRef = useRef(false);
  const bloomRef = useRef(0);
  const [emailCopied, setEmailCopied] = useState(false);
  const [bloomTriggered, setBloomTriggered] = useState(false);

  const { ref: ctaRef, innerRef: ctaInnerRef } = useMagnetic<HTMLAnchorElement>(8);

  useEffect(() => {
    scrollController.registerSection('finale', sectionRef.current, 8);
    return () => scrollController.registerSection('finale', null, 8);
  }, []);

  useEffect(() => {
    const unsub = clock.subscribe((dt) => {
      const m = scrollController.getSectionMetrics('finale');
      if (m.presence >= 0.65 && !bloomTriggered) {
        setBloomTriggered(true);
      }
      if (holdingRef.current) {
        lensRef.current = Math.min(1, lensRef.current + dt / 1.2);
        inputBus.holdProgress = lensRef.current;
      } else {
        lensRef.current = damp(lensRef.current, 0, 5, dt);
        if (lensRef.current < 0.01) lensRef.current = 0;
      }

      if (bloomTriggered) {
        bloomRef.current = reducedMotion.isReduced()
          ? 1
          : damp(bloomRef.current, 1, 1.4, dt);
      }
    });
    return unsub;
  }, [bloomTriggered]);

  const handleCopyEmail = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(content.store.contactEmail);
      setEmailCopied(true);
      onAnnounce('Contact email copied.');
      window.setTimeout(() => setEmailCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${content.store.contactEmail}`;
    }
  };

  const primaryCtaHref = content.bundle?.url ?? content.packs[0].checkoutUrl;
  const primaryCtaLabel = content.bundle
    ? `Acquire All ${content.packs.length} Packs · ${formatMoney(content.bundle.price)}`
    : `Acquire ${content.packs[0].name} · ${formatMoney(content.packs[0].price)}`;

  return (
    <section
      id="finale"
      ref={sectionRef}
      aria-labelledby="finale-heading"
      data-cursor="hold"
      onPointerDown={() => {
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
      className="foundry-section relative min-h-screen w-full overflow-hidden flex flex-col justify-between px-5 md:px-14 pt-20 pb-8"
    >
      {/* Liquid veins background shader with press-and-hold liquid lens */}
      <ArtAnchor
        id="finale-veins"
        style="veins"
        params={{ ...DEFAULT_PARAMS, seed: 0.77, scale: 0.55, rim: 0.65 }}
        veinLens={() => lensRef.current}
        bloomRise={() => bloomRef.current}
        progress={() => scrollController.getSectionMetrics('finale').progress}
        dissolve={() => [
          scrollController.getSectionMetrics('finale').enter < 1
            ? (1 - scrollController.getSectionMetrics('finale').enter) * 0.45
            : 0,
          0,
        ]}
        className="absolute inset-0 pointer-events-none"
        zOrder={2}
      />

      <div className="relative z-10 flex items-start justify-between gap-4">
        <span className="t-meta text-[var(--ivory-dim)]">
          PRESS &amp; HOLD ANYWHERE FOR LIQUID LENS
        </span>
        <div className="flex items-center gap-6">
          <MarginaliaCoord />
          <MarginaliaIndex current={9} total={totalSections} />
        </div>
      </div>

      {/* Enormous store name bleeding both sides + single primary CTA pill */}
      <div className="relative z-10 my-auto flex flex-col items-start gap-8">
        <h2
          id="finale-heading"
          className="t-hero text-[clamp(44px,12.5vw,76px)] md:text-[clamp(52px,8.3vw,138px)] md:whitespace-nowrap select-none m-0"
        >
          {content.store.name}
        </h2>

        <div className="grid-12 w-full items-end gap-y-8">
          <div className="col-span-12 lg:col-span-6 flex flex-col gap-3">
            {content.store.locked.subtitles.map((line, i) => (
              <p key={i} className="t-sub m-0 text-[var(--ivory)]">
                {line}
              </p>
            ))}
            <div className="pt-2">
              <a
                href={`mailto:${content.store.contactEmail}`}
                onClick={handleCopyEmail}
                className="roll-label t-meta text-[var(--ivory-dim)] hover:text-[var(--cream-hi)]"
                style={{ height: '20px' }}
              >
                <span
                  className="roll-label-inner"
                  style={{
                    transform: emailCopied ? 'translateY(-50%)' : 'translateY(0%)',
                  }}
                >
                  <span className="leading-[20px]">{content.store.contactEmail}</span>
                  <span className="leading-[20px] text-[var(--accent-1)]">
                    {content.locales.en.ui.copied}
                  </span>
                </span>
              </a>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-6 flex lg:justify-end">
            <a
              ref={ctaRef}
              href={primaryCtaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex items-center justify-center rounded-full px-8 py-4 border border-[rgba(255,246,226,0.58)] bg-[rgba(10,10,13,0.82)] hover:bg-[var(--cream-hi)] hover:text-[var(--bg)] transition-colors"
            >
              <span
                ref={ctaInnerRef as React.RefObject<HTMLSpanElement>}
                className="t-meta tracking-[0.1em] whitespace-nowrap"
              >
                {primaryCtaLabel} ↗
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 pt-6 border-t border-[rgba(242,234,216,0.14)] flex flex-wrap items-center justify-between gap-4 t-meta text-[var(--ivory-dim)]">
        <span>
          © {content.store.year} {content.store.name}
        </span>
        {content.sampleNotice ? (
          <span>Sample content · Demonstration storefront</span>
        ) : null}
        <span>Press M to toggle reduced motion</span>
      </footer>
    </section>
  );
}
