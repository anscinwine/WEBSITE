import { useEffect, useRef, useState } from 'react';
import { content } from '../content';
import { glyphField } from '../core/glyphField';
import { reducedMotion } from '../core/reducedMotion';
import { renderManager } from '../core/renderManager';

interface IntroProps {
  onComplete: () => void;
}

const SESSION_KEY = 'pf_intro_seen_v1';

export function shouldSkipIntroOnLoad(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return true;
  if (reducedMotion.isReduced()) return true;
  try {
    if (window.sessionStorage.getItem(SESSION_KEY) === '1') return true;
  } catch {
    // ignore storage errors
  }
  return false;
}

export function Intro({ onComplete }: IntroProps) {
  const [skipImmediate] = useState(() => shouldSkipIntroOnLoad());
  const [done, setDone] = useState(skipImmediate);
  const [lifting, setLifting] = useState(false);
  const [counter, setCounter] = useState(0);
  const [lineDrawn, setLineDrawn] = useState(false);
  const [markVisible, setMarkVisible] = useState(false);
  const finishedRef = useRef(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setLifting(true);
    window.setTimeout(() => {
      setDone(true);
      onComplete();
    }, 950);
  };

  useEffect(() => {
    if (skipImmediate) {
      onComplete();
      return;
    }

    let fontsDone = false;
    let frameDone = false;
    const startMs = performance.now();

    glyphField.ensureFontsReady().then(() => {
      fontsDone = true;
    });
    renderManager.onFirstFrame(() => {
      frameDone = true;
    });

    const tLine = window.setTimeout(() => setLineDrawn(true), 120);
    const tMark = window.setTimeout(() => setMarkVisible(true), 420);

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - startMs;
      const readyRatio = (fontsDone ? 0.5 : 0.25) + (frameDone ? 0.5 : 0.25);
      const timeProgress = Math.min(1, elapsed / 1200);
      const val = Math.min(100, Math.round(timeProgress * readyRatio * 100));
      setCounter(val);

      if (elapsed >= 1300 && fontsDone && frameDone) {
        setCounter(100);
        window.clearInterval(interval);
        window.setTimeout(() => {
          finishIntro();
        }, 160);
      }
    }, 40);

    // Safety ceiling so intro never blocks even if fonts hang
    const safety = window.setTimeout(() => {
      setCounter(100);
      window.clearInterval(interval);
      finishIntro();
    }, 2400);

    const skipHandler = () => {
      window.clearInterval(interval);
      finishIntro();
    };
    window.addEventListener('keydown', skipHandler, { once: true });

    return () => {
      window.clearTimeout(tLine);
      window.clearTimeout(tMark);
      window.clearTimeout(safety);
      window.clearInterval(interval);
      window.removeEventListener('keydown', skipHandler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipImmediate]);

  if (done) return null;

  return (
    <div
      role="presentation"
      onClick={finishIntro}
      className="fixed inset-0 z-[100] bg-[var(--bg)] flex flex-col justify-between p-6 md:p-12 select-none"
      style={{
        clipPath: lifting
          ? 'ellipse(130% 0% at 50% 0%)'
          : 'ellipse(150% 140% at 50% 50%)',
        transition: 'clip-path 950ms var(--ease-in-out)',
        pointerEvents: lifting ? 'none' : 'auto',
      }}
    >
      <div className="flex justify-between items-center t-meta text-[var(--ivory-dim)]">
        <span>{content.store.name}</span>
        <span>00 / {String(content.counters.packs).padStart(2, '0')}</span>
      </div>

      <div className="relative w-full flex flex-col items-start gap-6">
        <div
          className="h-px bg-[rgba(242,234,216,0.35)] origin-left"
          style={{
            width: '100%',
            transform: lineDrawn ? 'scaleX(1)' : 'scaleX(0)',
            transition: 'transform 700ms var(--ease-in-out)',
          }}
        />
        <div
          className="flex items-baseline justify-between w-full transition-opacity duration-300"
          style={{ opacity: markVisible && !lifting ? 1 : 0 }}
        >
          <span className="t-pack tracking-[-0.04em] text-[var(--cream-hi)]">
            {content.store.name}
          </span>
          <span className="t-numeral text-[clamp(32px,5vw,72px)] text-[var(--ivory)]">
            {String(counter).padStart(3, '0')}
          </span>
        </div>
      </div>

      <div className="flex justify-between items-center t-meta text-[var(--ivory-dim)]">
        <span>TAP OR PRESS ANY KEY TO ENTER</span>
        <span>{content.store.year}</span>
      </div>
    </div>
  );
}
