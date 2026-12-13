import { useEffect, useRef, useState } from 'react';
import { content } from '../content';
import { clock } from '../core/clock';
import { scrollController } from '../core/scroll';
import { bindDirectionalUnderline } from '../fx/interactions';
import { MarginaliaIndex } from './Marginalia';

interface NavProps {
  visible: boolean;
  totalSections: number;
}

export function Nav({ visible, totalSections }: NavProps) {
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const lastStateRef = useRef({ hidden: false, idx: 0 });

  useEffect(() => {
    const unsub = clock.subscribe(() => {
      const vh = window.innerHeight || 900;
      const velScreens = scrollController.scrollVel / vh;
      let nextHidden = lastStateRef.current.hidden;

      if (scrollController.rawY < 80) {
        nextHidden = false;
      } else if (velScreens >= 1.2) {
        nextHidden = true;
      } else if (velScreens <= -0.18) {
        nextHidden = false;
      }

      const nextIdx = scrollController.activeSectionIndex;

      if (nextHidden !== lastStateRef.current.hidden) {
        lastStateRef.current.hidden = nextHidden;
        setHiddenOnScroll(nextHidden);
      }
      if (nextIdx !== lastStateRef.current.idx) {
        lastStateRef.current.idx = nextIdx;
        setActiveIdx(nextIdx);
      }
    });
    return unsub;
  }, []);

  const navItems = [
    { id: 'packs', label: content.locales.en.nav.packs },
    { id: 'anatomy', label: content.locales.en.nav.method },
    { id: 'try-it', label: content.locales.en.nav.tryIt },
    { id: 'fine-print', label: content.locales.en.nav.finePrint },
  ];

  const isShown = visible && !hiddenOnScroll;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 glass-surface transition-transform duration-300"
      style={{
        transform: isShown ? 'translateY(0)' : 'translateY(-110%)',
        transitionTimingFunction: 'var(--ease-out)',
      }}
    >
      <div className="mx-auto max-w-[1680px] px-5 md:px-10 h-14 flex items-center justify-between gap-8">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            scrollController.scrollToId('hero');
          }}
          className="t-meta text-[var(--cream-hi)] whitespace-nowrap shrink-0 tracking-[0.12em]"
        >
          {content.store.name}
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollController.scrollToId(item.id);
              }}
              {...bindDirectionalUnderline(null)}
              className="roll-label dir-underline t-meta text-[var(--ivory-dim)] hover:text-[var(--cream-hi)] whitespace-nowrap shrink-0 py-1"
              style={{ height: '22px' }}
            >
              <span className="roll-label-inner">
                <span className="leading-[20px]">{item.label}</span>
                <span className="leading-[20px] text-[var(--cream-hi)]" aria-hidden="true">
                  {item.label}
                </span>
              </span>
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-5 shrink-0">
          <MarginaliaIndex current={activeIdx + 1} total={totalSections} />
        </div>
      </div>
    </header>
  );
}
