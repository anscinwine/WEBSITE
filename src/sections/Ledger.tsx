import { useMemo, useRef, useState, useEffect } from 'react';
import { content, type Pack } from '../content';
import { scrollController } from '../core/scroll';
import { computeLedgerSummary, formatMoney } from '../lib/money';
import { RollNumber } from '../fx/RollNumber';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaCoord, MarginaliaIndex, MarginaliaNote } from '../ui/Marginalia';

export function Ledger({
  totalSections,
  onAnnounce,
}: {
  totalSections: number;
  onAnnounce: (msg: string) => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activePack, setActivePack] = useState<Pack>(content.packs[0]);
  const [receiptOpen, setReceiptOpen] = useState(false);

  useEffect(() => {
    scrollController.registerSection('ledger', sectionRef.current, 6);
    return () => scrollController.registerSection('ledger', null, 6);
  }, []);

  const summary = useMemo(
    () => computeLedgerSummary(content.packs, selectedIds, content.bundle),
    [selectedIds]
  );

  const togglePack = (pack: Pack) => {
    setActivePack(pack);
    const exists = selectedIds.includes(pack.id);
    const next = exists ? selectedIds.filter((id) => id !== pack.id) : [...selectedIds, pack.id];
    const nextSummary = computeLedgerSummary(content.packs, next, content.bundle);
    setSelectedIds(next);
    onAnnounce(
      `${pack.name} ${exists ? 'removed' : 'selected'}. Total ${formatMoney(nextSummary.effectiveTotal)}.`
    );
  };

  const handleRowKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const rows = sectionRef.current?.querySelectorAll<HTMLButtonElement>('[data-ledger-row]');
    if (!rows) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      rows[Math.min(rows.length - 1, idx + 1)]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rows[Math.max(0, idx - 1)]?.focus();
    }
  };

  const selectedPacksList = content.packs.filter((p) => selectedIds.includes(p.id));
  const effectiveDollars = Math.round(summary.effectiveTotal / 100);

  return (
    <section
      id="ledger"
      ref={sectionRef}
      aria-labelledby="ledger-heading"
      className="foundry-section relative min-h-screen w-full py-24 px-5 md:px-14"
    >
      {/* Top marginalia */}
      <div className="flex items-start justify-between gap-4 mb-12">
        <div>
          <span className="t-meta text-[var(--ivory-dim)] block mb-2">
            ACQUISITION LEDGER · SELECT ANY COMBINATION
          </span>
          <h2 id="ledger-heading" className="t-pack text-[clamp(32px,4.5vw,68px)] m-0">
            Pricing Ledger
          </h2>
        </div>
        <div className="flex items-center gap-6">
          <MarginaliaCoord />
          <MarginaliaIndex current={7} total={totalSections} />
        </div>
      </div>

      <div className="grid-12 items-start gap-y-10">
        {/* Sticky Side Art Preview (22vh strip mobile, 34vw sticky desktop bleeding left) */}
        <div className="col-span-12 lg:col-span-4 lg:sticky lg:top-24">
          <div className="w-full h-[22vh] lg:h-[62vh] lg:-ml-14 border border-[rgba(242,234,216,0.14)] overflow-hidden">
            <ArtAnchor
              id="ledger-preview"
              style={activePack.style}
              params={activePack.params}
              className="w-full h-full"
              zOrder={5}
            />
          </div>
          <div className="pt-4">
            <MarginaliaNote code={activePack.number}>
              {activePack.promise}
            </MarginaliaNote>
          </div>
        </div>

        {/* Typographic Ledger Rows */}
        <div className="col-span-12 lg:col-span-8 flex flex-col">
          <div className="border-t border-[rgba(242,234,216,0.2)]">
            {content.packs.map((pack, idx) => {
              const isSelected = selectedIds.includes(pack.id);
              const priceDollars = Math.round(pack.price / 100);

              return (
                <button
                  key={pack.id}
                  type="button"
                  data-ledger-row=""
                  aria-pressed={isSelected}
                  onPointerEnter={() => setActivePack(pack)}
                  onFocus={() => setActivePack(pack)}
                  onClick={() => togglePack(pack)}
                  onKeyDown={(e) => handleRowKeyDown(e, idx)}
                  className="group relative w-full text-left py-6 md:py-8 border-b border-[rgba(242,234,216,0.14)] flex flex-wrap md:flex-nowrap items-baseline justify-between gap-4 overflow-hidden transition-colors"
                >
                  {/* Selection sweep fill */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[rgba(242,234,216,0.06)] origin-left transition-transform duration-300 pointer-events-none"
                    style={{
                      transform: isSelected ? 'scaleX(1)' : 'scaleX(0)',
                      transitionTimingFunction: 'var(--ease-out)',
                    }}
                  />

                  <div className="relative z-10 min-w-0 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-baseline gap-3 md:gap-4 min-w-0">
                      <span className="t-meta text-[var(--ivory-dim)] shrink-0 whitespace-nowrap w-11">
                        {isSelected ? '●' : '○'} {pack.number}
                      </span>
                      <span
                        className={`t-pack min-w-0 text-[clamp(24px,3.3vw,52px)] leading-[1.04] transition-colors ${
                          isSelected
                            ? 'text-[var(--cream-hi)]'
                            : 'text-[var(--ivory)] group-hover:text-[var(--cream-hi)]'
                        }`}
                      >
                        {pack.name}
                      </span>
                    </div>
                    <span className="t-meta text-[var(--ivory-dim)] pl-14 md:pl-15">
                      {pack.target} · {pack.promptCount} prompts · {pack.tools.join(' / ')}
                    </span>
                  </div>

                  <div className="relative z-10 shrink-0 ml-auto pl-4 flex items-baseline gap-3">
                    <span className="t-numeral text-[clamp(28px,3.6vw,56px)]">
                      ${priceDollars}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bundle math notice */}
          {content.bundle && !summary.isDefaultAllPacks && summary.bundleApplies ? (
            <p className="t-mono-prose text-[13px] text-[var(--accent-1)] mt-6 mb-0">
              The full bundle costs {formatMoney(content.bundle.price)} for all{' '}
              {content.packs.length} packs, which is{' '}
              {formatMoney(summary.bundleSavings)} less than your selection.
            </p>
          ) : null}

          {/* Total line IS the checkout action */}
          <div className="mt-10 pt-8 border-t border-[rgba(255,246,226,0.32)] flex flex-wrap items-baseline justify-between gap-6">
            <div className="flex flex-col gap-1">
              <span className="t-meta text-[var(--ivory-dim)]">
                {summary.isDefaultAllPacks
                  ? `COMPLETE FOUNDRY BUNDLE · ALL ${content.packs.length} PACKS`
                  : summary.checkoutMode === 'bundle'
                    ? `BUNDLE APPLIED · ALL ${content.packs.length} PACKS`
                    : `${summary.selectedCount} ${summary.selectedCount === 1 ? 'PACK' : 'PACKS'} SELECTED`}
              </span>
              <span className="t-meta text-[var(--ivory-subtle)]">
                CLICK TOTAL TO PROCEED TO CHECKOUT
              </span>
            </div>

            {summary.checkoutMode === 'receipt' ? (
              <button
                type="button"
                onClick={() => setReceiptOpen(true)}
                className="group inline-flex items-baseline gap-4 text-right"
              >
                <RollNumber
                  value={effectiveDollars}
                  prefix="$"
                  className="t-numeral text-[clamp(56px,8vw,136px)] group-hover:text-[var(--accent-1)] transition-colors"
                />
                <span className="t-meta text-[var(--cream-hi)]">Checkout ↗</span>
              </button>
            ) : (
              <a
                href={summary.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-baseline gap-4 text-right"
              >
                <RollNumber
                  value={effectiveDollars}
                  prefix="$"
                  className="t-numeral text-[clamp(56px,8vw,136px)] group-hover:text-[var(--accent-1)] transition-colors"
                />
                <span className="t-meta text-[var(--cream-hi)]">Checkout ↗</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Typographic Receipt Overlay when multiple packs < bundle price */}
      {receiptOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-title"
          className="fixed inset-0 z-50 bg-[rgba(5,5,7,0.92)] flex items-center justify-center p-6"
          onClick={() => setReceiptOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl border border-[rgba(242,234,216,0.24)] bg-[var(--bg-2)] p-8 md:p-12 flex flex-col gap-6"
          >
            <div className="flex items-center justify-between">
              <span id="receipt-title" className="t-meta text-[var(--ivory-dim)]">
                ITEMIZED ORDER LINKS
              </span>
              <button
                type="button"
                onClick={() => setReceiptOpen(false)}
                className="t-meta text-[var(--cream-hi)] px-3 py-1.5 border border-[rgba(242,234,216,0.24)] rounded-full"
              >
                Close (Esc)
              </button>
            </div>

            <div className="divide-y divide-[rgba(242,234,216,0.12)] border-y border-[rgba(242,234,216,0.16)]">
              {selectedPacksList.map((p) => (
                <a
                  key={p.id}
                  href={p.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-4 flex items-baseline justify-between gap-4 hover:text-[var(--accent-1)] transition-colors"
                >
                  <span className="t-pack text-[clamp(24px,3vw,40px)]">
                    {p.number} — {p.name}
                  </span>
                  <span className="t-meta text-[var(--cream-hi)]">
                    {formatMoney(p.price, p.currency)} ↗
                  </span>
                </a>
              ))}
            </div>

            {content.bundle ? (
              <a
                href={content.bundle.url}
                target="_blank"
                rel="noopener noreferrer"
                className="t-meta text-[var(--accent-1)] hover:text-[var(--cream-hi)]"
              >
                Or acquire all {content.packs.length} packs in one bundle for{' '}
                {formatMoney(content.bundle.price)} ↗
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
