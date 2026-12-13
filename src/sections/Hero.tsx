import { useEffect, useMemo, useRef, useState } from 'react';
import { applyParamDelta, content, DEFAULT_PARAMS, type ParamSet } from '../content';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { damp } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { RollNumber } from '../fx/RollNumber';
import { ArtAnchor } from '../ui/ArtAnchor';
import {
  MarginaliaCoord,
  MarginaliaIndex,
  MarginaliaNote,
  MarginaliaTicks,
} from '../ui/Marginalia';

interface HeroProps {
  ready: boolean;
  totalSections: number;
}

const BASE_HERO_PARAMS: ParamSet = {
  ...DEFAULT_PARAMS,
  seed: 0.12,
  scale: 0.42,
  warp: 0.46,
  contrast: 0.64,
  rim: 0.48,
  haze: 0.34,
  warmth: 0.56,
  energy: 0.28,
};

export function Hero({ ready, totalSections }: HeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wordRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const dragState = useRef({ active: false, startX: 0, startY: 0, rx: 0, ry: 0, targetRx: 0, targetRy: 0 });

  const [streamIdx, setStreamIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [activeParams, setActiveParams] = useState<ParamSet>(BASE_HERO_PARAMS);
  const [countersVisible, setCountersVisible] = useState(false);

  const wordGroups = useMemo(() => {
    let charCounter = 0;
    return content.store.locked.headline.split(' ').map((word) => {
      const chars = word.split('').map((ch) => ({
        ch,
        index: charCounter++,
      }));
      charCounter += 1; // account for space
      return chars;
    });
  }, []);

  useEffect(() => {
    scrollController.registerSection('hero', sectionRef.current, 0);
    return () => scrollController.registerSection('hero', null, 0);
  }, []);

  useEffect(() => {
    if (ready) {
      const t = window.setTimeout(() => setCountersVisible(true), 220);
      return () => window.clearTimeout(t);
    }
  }, [ready]);

  // Prompt stream cycling: types fragment, mutates hero shader ParamSet, eases back
  useEffect(() => {
    const items = content.heroStream;
    if (!items.length) return;
    if (reducedMotion.isReduced()) {
      setTypedText(items[0].text);
      setActiveParams(applyParamDelta(BASE_HERO_PARAMS, items[0].params));
      return;
    }

    let cancelled = false;
    let idx = 0;

    const runStep = () => {
      if (cancelled) return;
      const item = items[idx % items.length];
      setStreamIdx(idx % items.length);
      let charPos = 0;

      const typeTimer = window.setInterval(() => {
        if (cancelled) {
          window.clearInterval(typeTimer);
          return;
        }
        charPos += 1;
        setTypedText(item.text.slice(0, charPos));
        if (charPos >= item.text.length) {
          window.clearInterval(typeTimer);
          setActiveParams(applyParamDelta(BASE_HERO_PARAMS, item.params));
          window.setTimeout(() => {
            if (cancelled) return;
            setActiveParams(BASE_HERO_PARAMS);
            idx += 1;
            window.setTimeout(runStep, 750);
          }, 1350);
        }
      }, 22);
    };

    const initDelay = window.setTimeout(runStep, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(initDelay);
    };
  }, []);

  // Per-letter interactive tilt + press-drag rotation in shared clock loop
  useEffect(() => {
    const unsub = clock.subscribe((dt) => {
      if (reducedMotion.isReduced()) return;
      const d = dragState.current;
      d.rx = damp(d.rx, d.targetRx, d.active ? 10 : 3, dt);
      d.ry = damp(d.ry, d.targetRy, d.active ? 10 : 3, dt);

      if (wordRef.current) {
        wordRef.current.style.transform = `perspective(1100px) rotateX(${d.rx.toFixed(2)}deg) rotateY(${d.ry.toFixed(2)}deg)`;
      }

      if (inputBus.isTouchPrimary) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const px = inputBus.smoothX * vw;
      const py = inputBus.smoothY * vh;

      for (let i = 0; i < letterRefs.current.length; i += 1) {
        const span = letterRefs.current[i];
        if (!span) continue;
        const r = span.getBoundingClientRect();
        if (r.width === 0) continue;
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const dist = Math.hypot(px - cx, py - cy);
        const prox = Math.max(0, 1 - dist / 240);
        const lift = -prox * (r.height * 0.03);
        const tilt = ((px - cx) / 240) * prox * 4.5;
        span.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      }
    });
    return unsub;
  }, []);

  const handleWordPointerDown = (e: React.PointerEvent) => {
    dragState.current.active = true;
    dragState.current.startX = e.clientX;
    dragState.current.startY = e.clientY;
    inputBus.pushRipple(e.clientX / (window.innerWidth || 1), 1 - e.clientY / (window.innerHeight || 1), performance.now() / 1000);
  };

  const handleWordPointerMove = (e: React.PointerEvent) => {
    if (!dragState.current.active) return;
    const dx = (e.clientX - dragState.current.startX) / 220;
    const dy = (e.clientY - dragState.current.startY) / 220;
    dragState.current.targetRy = Math.max(-8, Math.min(8, dx * 8));
    dragState.current.targetRx = Math.max(-6, Math.min(6, -dy * 6));
  };

  const handleWordPointerUp = () => {
    dragState.current.active = false;
    dragState.current.targetRx = 0;
    dragState.current.targetRy = 0;
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-labelledby="hero-heading"
      className="foundry-section relative min-h-screen w-full overflow-hidden flex flex-col justify-between pt-20 pb-8 md:pb-12 px-5 md:px-14"
    >
      {/* Hidden accessible h1 */}
      <h1 id="hero-heading" className="sr-only">
        {content.store.locked.headline}
      </h1>

      {/* Fullscreen silk background */}
      <ArtAnchor
        id="hero-bg"
        style="silk"
        params={activeParams}
        progress={() => scrollController.getSectionMetrics('hero').progress}
        dissolve={() => [0, scrollController.getSectionMetrics('hero').exit * 0.7]}
        className="absolute inset-0 pointer-events-none"
        zOrder={1}
      />

      {/* Readability scrim ensuring >= 7:1 contrast */}
      <div className="absolute inset-0 scrim-radial pointer-events-none z-[2]" aria-hidden="true" />

      {/* Top marginalia row */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 pt-2">
        <div className="flex flex-col gap-2 max-w-[36ch]">
          <span className="t-meta text-[var(--ivory-dim)]">LIVE PROMPT MODULATOR</span>
          <div className="flex items-center gap-2 min-h-[22px]">
            <span className="text-[var(--accent-1)] t-meta" aria-hidden="true">▸</span>
            <span className="t-meta text-[var(--cream-hi)] tracking-[0.06em]">
              {typedText || content.heroStream[0]?.text}
            </span>
          </div>
          <MarginaliaTicks count={content.heroStream.length} activeIndex={streamIdx} />
        </div>

        <div className="flex items-center gap-6">
          <MarginaliaCoord />
          <MarginaliaIndex current={1} total={totalSections} />
        </div>
      </div>

      {/* Giant Chrome Wordmark bleeding past right edge */}
      <div
        className="relative z-10 my-auto py-8 select-none"
        data-cursor="drag"
        onPointerDown={handleWordPointerDown}
        onPointerMove={handleWordPointerMove}
        onPointerUp={handleWordPointerUp}
        onPointerCancel={handleWordPointerUp}
      >
        <div className="relative w-full">
          <div
            ref={wordRef}
            aria-hidden="true"
            className="t-hero relative z-10 flex flex-wrap md:flex-nowrap gap-x-[0.24em] gap-y-2 text-[clamp(44px,12.5vw,76px)] md:text-[clamp(52px,8.3vw,138px)]"
            style={{
              textShadow: '0 24px 60px rgba(5, 5, 7, 0.72)',
              mixBlendMode: 'screen',
            }}
          >
            {wordGroups.map((chars, wIdx) => (
              <span key={wIdx} className="inline-flex whitespace-nowrap">
                {chars.map(({ ch, index }) => (
                  <span
                    key={index}
                    ref={(el) => {
                      letterRefs.current[index] = el;
                    }}
                    className="inline-block will-change-transform transition-opacity"
                    style={{
                      opacity: ready ? 1 : 0,
                      transitionDuration: '900ms',
                      transitionDelay: `${index * 45}ms`,
                      transitionTimingFunction: 'var(--ease-expo)',
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom locked subtitles + rolling counters + scroll cue */}
      <div className="relative z-10 grid-12 items-end gap-y-8">
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-3">
          {content.store.locked.subtitles.map((line, i) => (
            <p key={i} className="reveal-mask m-0">
              <span
                className={`reveal-line t-sub ${ready ? 'is-visible' : ''}`}
                style={{ transitionDelay: `${360 + i * 120}ms` }}
              >
                {line}
              </span>
            </p>
          ))}
          <div className="pt-3 flex items-center gap-4">
            <a
              href="#scrubber"
              onClick={(e) => {
                e.preventDefault();
                scrollController.scrollToId('scrubber');
              }}
              className="inline-flex items-center gap-3 t-meta text-[var(--ivory-dim)] hover:text-[var(--cream-hi)] transition-colors py-2"
            >
              <span className="inline-block w-6 h-px bg-[rgba(242,234,216,0.45)]" aria-hidden="true" />
              <span>↓ {content.locales.en.ui.scrollCue}</span>
            </a>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6 flex flex-wrap lg:justify-end items-end gap-8 md:gap-12">
          <div className="flex flex-col">
            <RollNumber
              value={countersVisible ? content.counters.prompts : 0}
              className="t-numeral text-[clamp(36px,4.5vw,68px)]"
            />
            <span className="t-meta text-[var(--ivory-dim)] mt-1">Prompts</span>
          </div>
          <div className="flex flex-col">
            <RollNumber
              value={countersVisible ? content.counters.packs : 0}
              className="t-numeral text-[clamp(36px,4.5vw,68px)]"
            />
            <span className="t-meta text-[var(--ivory-dim)] mt-1">Packs</span>
          </div>
          <div className="flex flex-col">
            <RollNumber
              value={countersVisible ? content.counters.tools : 0}
              className="t-numeral text-[clamp(36px,4.5vw,68px)]"
            />
            <span className="t-meta text-[var(--ivory-dim)] mt-1">Tool types</span>
          </div>
        </div>
      </div>

      <div className="relative z-10 hidden md:block pt-4">
        <MarginaliaNote code="01">
          Drag the title or move cursor to sweep studio key lighting across the wordmark.
        </MarginaliaNote>
      </div>
    </section>
  );
}
