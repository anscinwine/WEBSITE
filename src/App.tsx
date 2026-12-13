import { useCallback, useEffect, useRef, useState } from 'react';
import { type Pack } from './content';
import { clock } from './core/clock';
import { inputBus } from './core/input';
import { qualityGovernor } from './core/quality';
import { reducedMotion } from './core/reducedMotion';
import { renderManager } from './core/renderManager';
import { scrollController } from './core/scroll';
import { Anatomy } from './sections/Anatomy';
import { Finale } from './sections/Finale';
import { FinePrint } from './sections/FinePrint';
import { Gallery } from './sections/Gallery';
import { Hero } from './sections/Hero';
import { Intro, shouldSkipIntroOnLoad } from './sections/Intro';
import { Ledger } from './sections/Ledger';
import { OutputWall } from './sections/OutputWall';
import { Scrubber } from './sections/Scrubber';
import { Sleeve } from './sections/Sleeve';
import { TryIt } from './sections/TryIt';
import { CustomCursor } from './ui/CustomCursor';
import { Nav } from './ui/Nav';
import { Thread, type ThreadSectionItem } from './ui/Thread';

const SECTIONS: ThreadSectionItem[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'scrubber', label: 'Contrast' },
  { id: 'packs', label: 'Packs' },
  { id: 'wall', label: 'Archive' },
  { id: 'anatomy', label: 'Anatomy' },
  { id: 'try-it', label: 'Synthesizer' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'fine-print', label: 'Fine Print' },
  { id: 'finale', label: 'Finale' },
];

function DebugOverlay() {
  const [stats, setStats] = useState({ fps: 60, dpr: 1, rung: 0, active: 0 });
  const [enabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('debug');
  });

  useEffect(() => {
    if (!enabled) return;
    const unsub = clock.subscribe(() => {
      setStats({
        fps: qualityGovernor.fps,
        dpr: qualityGovernor.dpr,
        rung: qualityGovernor.rung,
        active: qualityGovernor.activeSections,
      });
    });
    return unsub;
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-4 right-4 z-[95] bg-[rgba(5,5,7,0.9)] border border-[rgba(242,234,216,0.22)] px-3 py-2 t-meta text-[var(--ivory)] pointer-events-none"
    >
      FPS {stats.fps} · DPR {stats.dpr} · RUNG {stats.rung} · SEC {stats.active}
    </div>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPosterTriggerRef = useRef<HTMLElement | null>(null);

  const [introComplete, setIntroComplete] = useState(() => shouldSkipIntroOnLoad());
  const [selectedPack, setSelectedPack] = useState<Pack | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    reducedMotion.init();
    inputBus.init();
    scrollController.init();

    if (canvasRef.current) {
      renderManager.mount(canvasRef.current);
    }

    // Global J/K section stepping keyboard shortcut
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) {
        return;
      }
      if (e.key === 'j' || e.key === 'J') {
        const next = Math.min(SECTIONS.length - 1, scrollController.activeSectionIndex + 1);
        scrollController.scrollToId(SECTIONS[next].id);
      } else if (e.key === 'k' || e.key === 'K') {
        const prev = Math.max(0, scrollController.activeSectionIndex - 1);
        scrollController.scrollToId(SECTIONS[prev].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      renderManager.destroyAll();
      scrollController.destroy();
      inputBus.destroy();
      reducedMotion.destroy();
    };
  }, []);

  const handleOpenPack = useCallback((pack: Pack, rect: DOMRect) => {
    lastPosterTriggerRef.current = document.activeElement as HTMLElement | null;
    setSourceRect(rect);
    setSelectedPack(pack);
  }, []);

  const handleCloseSleeve = useCallback(() => {
    setSelectedPack(null);
    window.setTimeout(() => {
      lastPosterTriggerRef.current?.focus();
    }, 60);
  }, []);

  const handleAnnounce = useCallback((msg: string) => {
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  const totalSections = SECTIONS.length;

  return (
    <>
      <canvas
        ref={canvasRef}
        data-testid="foundry-webgl-canvas"
        className="foundry-webgl-canvas"
        aria-hidden="true"
      />

      <Intro onComplete={() => setIntroComplete(true)} />
      <CustomCursor />
      <DebugOverlay />

      {/* Polite screen-reader live region for copy & ledger selection updates */}
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      <div
        className="foundry-app-shell transition-all duration-500"
        style={{
          filter: selectedPack ? 'blur(14px) brightness(0.45)' : 'none',
        }}
      >
        <Nav visible={introComplete} totalSections={totalSections} />
        <Thread sections={SECTIONS} />

        <main id="main-content">
          <Hero ready={introComplete} totalSections={totalSections} />
          <Scrubber totalSections={totalSections} />
          <Gallery totalSections={totalSections} onOpenPack={handleOpenPack} />
          <OutputWall totalSections={totalSections} />
          <Anatomy totalSections={totalSections} />
          <TryIt totalSections={totalSections} onAnnounce={handleAnnounce} />
          <Ledger totalSections={totalSections} onAnnounce={handleAnnounce} />
          <FinePrint totalSections={totalSections} />
          <Finale totalSections={totalSections} onAnnounce={handleAnnounce} />
        </main>
      </div>

      <Sleeve pack={selectedPack} sourceRect={sourceRect} onClose={handleCloseSleeve} />
    </>
  );
}
