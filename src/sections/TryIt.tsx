import { useEffect, useMemo, useRef, useState } from 'react';
import { content } from '../content';
import { inputBus } from '../core/input';
import { scrollController } from '../core/scroll';
import { buildPrompt } from '../lib/promptBuilder';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaCoord, MarginaliaIndex, MarginaliaNote } from '../ui/Marginalia';

export function TryIt({
  totalSections,
  onAnnounce,
}: {
  totalSections: number;
  onAnnounce: (msg: string) => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const blockRef = useRef<HTMLDivElement | null>(null);
  const composingRef = useRef(false);
  const debounceRef = useRef<number | null>(null);

  const [rawInput, setRawInput] = useState('');
  const [committedSubject, setCommittedSubject] = useState('');
  const [exampleIdx, setExampleIdx] = useState(0);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'fallback'>('idle');
  const [washNonce, setWashNonce] = useState(0);

  useEffect(() => {
    scrollController.registerSection('try-it', sectionRef.current, 5);
    return () => scrollController.registerSection('try-it', null, 5);
  }, []);

  // Cycle placeholder example subject every 4s when empty
  useEffect(() => {
    if (rawInput.trim().length > 0) return;
    const timer = window.setInterval(() => {
      setExampleIdx((i) => (i + 1) % content.tryIt.examples.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [rawInput]);

  const scheduleCommit = (nextVal: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      setCommittedSubject(nextVal);
      setWashNonce((n) => n + 1);
    }, 120);
  };

  const built = useMemo(() => buildPrompt(committedSubject, 'en'), [committedSubject]);

  const fullPromptString = useMemo(
    () => built.blocks.map((b) => `${b.label}: ${b.text}`).join('\n'),
    [built]
  );

  const handleCopyPrompt = async () => {
    inputBus.pushRipple(0.5, 0.45, performance.now() / 1000);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(8);
    }

    try {
      await navigator.clipboard.writeText(fullPromptString);
      setCopyStatus('copied');
      onAnnounce('Generated prompt copied to clipboard.');
      window.setTimeout(() => setCopyStatus('idle'), 1800);
    } catch {
      // Fallback: select the text node and instruct Ctrl/Cmd+C
      if (blockRef.current) {
        const range = document.createRange();
        range.selectNodeContents(blockRef.current);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      setCopyStatus('fallback');
      onAnnounce('Clipboard blocked. Press Ctrl or Command C to copy.');
      window.setTimeout(() => setCopyStatus('idle'), 3000);
    }
  };

  return (
    <section
      id="try-it"
      ref={sectionRef}
      aria-labelledby="tryit-heading"
      className="foundry-section relative min-h-screen w-full overflow-hidden flex flex-col justify-between px-5 md:px-14 py-24"
    >
      {/* Live artwork responding directly to user's subject & mood keywords */}
      <ArtAnchor
        id="tryit-bg"
        style="dust"
        params={built.params}
        progress={() => scrollController.getSectionMetrics('try-it').progress}
        dissolve={() => [
          scrollController.getSectionMetrics('try-it').enter < 1
            ? (1 - scrollController.getSectionMetrics('try-it').enter) * 0.4
            : 0,
          scrollController.getSectionMetrics('try-it').exit * 0.55,
        ]}
        className="absolute inset-0 pointer-events-none"
        zOrder={2}
      />

      <div className="absolute inset-0 bg-[rgba(5,5,7,0.52)] pointer-events-none z-[3]" aria-hidden="true" />

      {/* Top marginalia */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div>
          <span className="t-meta text-[var(--ivory-dim)] block mb-2">
            INTERACTIVE SYNTHESIZER · LOCAL ONLY
          </span>
          <h2 id="tryit-heading" className="t-pack text-[clamp(32px,4.5vw,68px)] m-0">
            Test a Subject
          </h2>
        </div>
        <div className="flex items-center gap-6">
          <MarginaliaCoord />
          <MarginaliaIndex current={6} total={totalSections} />
        </div>
      </div>

      {/* Giant hairline-baseline input + assembled prompt */}
      <div className="relative z-10 my-auto py-10 flex flex-col gap-10 max-w-[1200px]">
        <div>
          <label htmlFor="tryit-subject-input" className="t-meta text-[var(--ivory-dim)] block mb-3">
            TYPE A SUBJECT OR MOOD (DARK, WARM, FOG, ANCIENT, MACRO)
          </label>
          <input
            id="tryit-subject-input"
            type="text"
            value={rawInput}
            placeholder={content.tryIt.examples[exampleIdx]}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={(e) => {
              composingRef.current = false;
              const val = (e.target as HTMLInputElement).value;
              setRawInput(val);
              scheduleCommit(val);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setRawInput(val);
              if (!composingRef.current) {
                scheduleCommit(val);
              }
            }}
            className="w-full bg-transparent border-0 border-b border-[rgba(242,234,216,0.32)] focus:border-[var(--cream-hi)] focus:outline-none py-3 font-bold tracking-[-0.03em] text-[clamp(32px,6.2vw,104px)] leading-[1.05] text-[var(--cream-hi)] placeholder:text-[rgba(242,234,216,0.28)] transition-colors"
          />
        </div>

        {/* Click-to-copy assembled prompt block */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Copy generated prompt"
          onClick={handleCopyPrompt}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCopyPrompt();
            }
          }}
          className="group relative border border-[rgba(242,234,216,0.16)] bg-[rgba(10,10,13,0.72)] hover:border-[rgba(255,246,226,0.45)] p-6 md:p-8 transition-colors text-left"
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <span className="t-meta text-[var(--accent-1)]">
              {built.isEmpty ? 'GHOST EXAMPLE OUTPUT' : 'ASSEMBLED INSTRUCTION'}
            </span>
            <span className="roll-label t-meta text-[var(--cream-hi)]" style={{ height: '18px' }}>
              <span
                className="roll-label-inner"
                style={{
                  transform: copyStatus === 'copied' ? 'translateY(-50%)' : 'translateY(0%)',
                }}
              >
                <span className="leading-[18px]">
                  {copyStatus === 'fallback' ? content.locales.en.ui.selectPromptHelp : 'CLICK BLOCK TO COPY'}
                </span>
                <span className="leading-[18px] text-[var(--accent-1)]">
                  {content.locales.en.ui.copied}
                </span>
              </span>
            </span>
          </div>

          <div
            ref={blockRef}
            key={washNonce}
            className="flex flex-col gap-3 font-mono text-[clamp(15px,1.5vw,21px)] leading-[1.5]"
          >
            {built.blocks.map((block) => (
              <div key={block.label} className="flex flex-col sm:flex-row sm:gap-5">
                <span className="t-meta text-[var(--ivory-dim)] w-24 shrink-0 pt-1">
                  {block.label}
                </span>
                <span className="text-[var(--ivory)] transition-colors duration-700">
                  {block.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footnote */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <MarginaliaNote code="NOTE">
          The full packs add {content.counters.prompts} structured prompts across {content.counters.packs} disciplines, variables guides, and 12 months of updates.
        </MarginaliaNote>
        <span className="t-meta text-[var(--ivory-dim)]">
          INPUT STAYS IN MEMORY · NEVER LOGGED
        </span>
      </div>
    </section>
  );
}
