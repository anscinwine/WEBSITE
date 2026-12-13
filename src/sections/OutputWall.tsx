import { useEffect, useRef, useState } from 'react';
import { content, DEFAULT_PARAMS } from '../content';
import { clock } from '../core/clock';
import { inputBus } from '../core/input';
import { clamp, damp } from '../core/motion';
import { reducedMotion } from '../core/reducedMotion';
import { scrollController } from '../core/scroll';
import { ArtAnchor } from '../ui/ArtAnchor';
import { MarginaliaCoord, MarginaliaIndex, MarginaliaNote } from '../ui/Marginalia';

export function OutputWall({ totalSections }: { totalSections: number }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wallBoxRef = useRef<HTMLDivElement | null>(null);
  const lensPosRef = useRef<[number, number]>([0.5, 0.5]);
  const lensRadiusRef = useRef(0);
  const pinTimerRef = useRef<number | null>(null);

  const [hoveredTile, setHoveredTile] = useState<{
    snippet: string;
    packName: string;
    x: number;
    y: number;
    pinned: boolean;
  } | null>(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    scrollController.registerSection('wall', sectionRef.current, 3);
    return () => {
      scrollController.registerSection('wall', null, 3);
      if (pinTimerRef.current) clearTimeout(pinTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const unsub = clock.subscribe((dt) => {
      const box = wallBoxRef.current;
      if (!box || reducedMotion.isReduced()) {
        lensRadiusRef.current = 0;
        return;
      }
      const rect = box.getBoundingClientRect();
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const px = inputBus.smoothX * vw;
      const py = inputBus.smoothY * vh;

      const inside =
        px >= rect.left &&
        px <= rect.right &&
        py >= rect.top &&
        py <= rect.bottom;

      const lx = clamp((px - rect.left) / Math.max(rect.width, 1), 0, 1);
      const ly = clamp(1 - (py - rect.top) / Math.max(rect.height, 1), 0, 1);

      lensPosRef.current = [
        damp(lensPosRef.current[0], lx, 10, dt),
        damp(lensPosRef.current[1], ly, 10, dt),
      ];

      const targetRadius = inside || inputBus.down ? (vw < 768 ? 110 : 160) : 0;
      lensRadiusRef.current = damp(lensRadiusRef.current, targetRadius, 8, dt);
    });
    return unsub;
  }, []);

  const inspectAtPoint = (clientX: number, clientY: number, pinIt: boolean) => {
    const box = wallBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const rx = clamp(clientX - rect.left, 0, rect.width);
    const ry = clamp(clientY - rect.top, 0, rect.height);

    const tileSize = rect.width < 768 ? 84 : 124;
    const cols = Math.max(4, Math.floor(rect.width / tileSize));
    const rows = Math.max(4, Math.floor(rect.height / tileSize));
    const cx = Math.floor((rx / rect.width) * cols);
    const cy = Math.floor((ry / rect.height) * rows);

    const idx = Math.abs((cx * 31 + cy * 17) % content.wall.snippets.length);
    const pack = content.packs[(cx + cy) % content.packs.length];

    if (pinIt) {
      setPinned(true);
      if (pinTimerRef.current) clearTimeout(pinTimerRef.current);
      pinTimerRef.current = window.setTimeout(() => {
        setPinned(false);
      }, 3000);
    }

    setHoveredTile({
      snippet: content.wall.snippets[idx],
      packName: `${pack.number} · ${pack.name}`,
      x: clamp(rx, 24, Math.max(24, rect.width - 280)),
      y: clamp(ry - 72, 20, Math.max(20, rect.height - 96)),
      pinned: pinIt,
    });
  };

  return (
    <section
      id="wall"
      ref={sectionRef}
      aria-labelledby="wall-heading"
      className="foundry-section relative min-h-[120vh] w-full overflow-hidden flex flex-col justify-between"
    >
      <div
        ref={wallBoxRef}
        data-cursor="hover"
        onPointerMove={(e) => {
          if (!pinned) inspectAtPoint(e.clientX, e.clientY, false);
        }}
        onPointerLeave={() => {
          if (!pinned) setHoveredTile(null);
        }}
        onClick={(e) => {
          inspectAtPoint(e.clientX, e.clientY, true);
        }}
        className="relative flex-1 min-h-[120vh] w-full flex flex-col justify-between px-5 md:px-14 py-20"
      >
        {/* ONE single-pass mosaic shader covering entire viewport */}
        <ArtAnchor
          id="output-wall-mosaic"
          style="wall"
          fallbackStyleKey="dust"
          params={DEFAULT_PARAMS}
          wallMode={true}
          progress={() => scrollController.getSectionMetrics('wall').progress}
          dissolve={() => [
            scrollController.getSectionMetrics('wall').enter < 1
              ? (1 - scrollController.getSectionMetrics('wall').enter) * 0.45
              : 0,
            scrollController.getSectionMetrics('wall').exit * 0.55,
          ]}
          lensPos={() => lensPosRef.current}
          lensRadius={() => lensRadiusRef.current}
          className="absolute inset-0 pointer-events-none"
          zOrder={3}
        />

        {/* Floating tile snippet annotation */}
        {hoveredTile ? (
          <div
            role="status"
            className="pointer-events-none absolute z-30 max-w-[30ch] bg-[rgba(5,5,7,0.92)] border border-[rgba(255,246,226,0.32)] px-4 py-3 transition-transform duration-150"
            style={{
              left: hoveredTile.x,
              top: hoveredTile.y,
            }}
          >
            <div className="t-meta text-[var(--accent-1)] mb-1">
              {hoveredTile.packName} {pinned ? '· PINNED' : ''}
            </div>
            <div className="t-mono-prose text-[12px] text-[var(--cream-hi)] leading-snug">
              &ldquo;{hoveredTile.snippet}&rdquo;
            </div>
          </div>
        ) : null}

        {/* Top Marginalia */}
        <div className="relative z-20 flex items-start justify-between gap-4">
          <div className="bg-[rgba(5,5,7,0.78)] px-4 py-2 border border-[rgba(242,234,216,0.12)]">
            <span className="t-meta text-[var(--ivory-dim)] block">
              OUTPUT ARCHIVE · SINGLE-PASS MOSAIC
            </span>
            <h2 id="wall-heading" className="sr-only">
              Output Archive
            </h2>
          </div>
          <div className="flex items-center gap-6 bg-[rgba(5,5,7,0.78)] px-4 py-2 border border-[rgba(242,234,216,0.12)]">
            <MarginaliaCoord />
            <MarginaliaIndex current={4} total={totalSections} />
          </div>
        </div>

        {/* Typographic Data Statements (strictly factual counts from content.ts) */}
        <div className="relative z-20 my-auto py-16 flex flex-col gap-6 pointer-events-none">
          {content.wall.statements.map((stmt, idx) => (
            <div
              key={stmt}
              className="w-fit px-5 py-2 bg-[rgba(5,5,7,0.72)] border border-[rgba(242,234,216,0.12)]"
              style={{
                marginLeft: idx === 1 ? 'auto' : idx === 2 ? '8vw' : '0',
              }}
            >
              <span className="t-section text-[clamp(44px,8.5vw,148px)] text-[var(--cream-hi)] block">
                {stmt}
              </span>
            </div>
          ))}
        </div>

        <div className="relative z-20 flex flex-wrap items-center justify-between gap-4">
          <div className="bg-[rgba(5,5,7,0.8)] px-4 py-2 border border-[rgba(242,234,216,0.12)]">
            <MarginaliaNote code="LENS">
              Move cursor to magnify tiles (2.2x). Click any tile to pin its underlying instruction.
            </MarginaliaNote>
          </div>
          <span className="t-meta text-[var(--ivory-dim)] bg-[rgba(5,5,7,0.8)] px-3 py-1.5">
            {content.counters.formats} FORMATS · MD / JSON / PDF
          </span>
        </div>
      </div>
    </section>
  );
}
