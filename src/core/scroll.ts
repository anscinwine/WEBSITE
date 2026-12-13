import { tokens } from '../tokens';
import { clamp, damp, smoothstep } from './motion';
import { reducedMotion } from './reducedMotion';

export interface SectionMetrics {
  id: string;
  progress: number; // 0..1 while scrolling through section
  enter: number;    // 0..1 entering viewport
  exit: number;     // 0..1 leaving viewport
  presence: number; // 0..1 visible overlap ratio
}

class ScrollController {
  rawY = 0;
  smoothY = 0;
  scrollVel = 0;
  docProgress = 0;
  activeSectionIndex = 0;
  private prevRawY = 0;
  private sections = new Map<string, HTMLElement>();
  private orderedIds: string[] = [];
  private metrics = new Map<string, SectionMetrics>();
  private scrollAnimFrame: number | null = null;
  private initialized = false;

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.rawY = window.scrollY || 0;
    this.smoothY = this.rawY;
    this.prevRawY = this.rawY;
    window.addEventListener('scroll', this.onNativeScroll, { passive: true });
    window.addEventListener('wheel', this.cancelProgrammaticScroll, { passive: true });
    window.addEventListener('touchstart', this.cancelProgrammaticScroll, { passive: true });
  }

  private onNativeScroll = (): void => {
    this.rawY = window.scrollY || 0;
  };

  registerSection(id: string, el: HTMLElement | null, order: number): void {
    if (el) {
      this.sections.set(id, el);
      this.orderedIds[order] = id;
      if (!this.metrics.has(id)) {
        this.metrics.set(id, { id, progress: 0, enter: 0, exit: 0, presence: 0 });
      }
    } else {
      this.sections.delete(id);
    }
  }

  getSectionMetrics(id: string): SectionMetrics {
    return (
      this.metrics.get(id) ?? {
        id,
        progress: 0,
        enter: 0,
        exit: 0,
        presence: 0,
      }
    );
  }

  getOrderedSectionIds(): string[] {
    return this.orderedIds.filter(Boolean);
  }

  scrollToId = (id: string): void => {
    const el = this.sections.get(id) ?? document.getElementById(id);
    if (!el) return;
    const targetY = Math.max(0, el.getBoundingClientRect().top + window.scrollY);
    if (reducedMotion.isReduced()) {
      window.scrollTo(0, targetY);
      return;
    }

    this.cancelProgrammaticScroll();
    const startY = window.scrollY;
    const distance = targetY - startY;
    const duration = Math.min(1100, Math.max(480, Math.abs(distance) * 0.35));
    const startTime = performance.now();

    const step = (now: number) => {
      const t = clamp((now - startTime) / duration, 0, 1);
      // inOut quint-like ease
      const eased = t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
      window.scrollTo(0, startY + distance * eased);
      if (t < 1) {
        this.scrollAnimFrame = requestAnimationFrame(step);
      } else {
        this.scrollAnimFrame = null;
      }
    };
    this.scrollAnimFrame = requestAnimationFrame(step);
  };

  cancelProgrammaticScroll = (): void => {
    if (this.scrollAnimFrame !== null) {
      cancelAnimationFrame(this.scrollAnimFrame);
      this.scrollAnimFrame = null;
    }
  };

  update(dt: number): void {
    const currentRaw = window.scrollY || 0;
    this.rawY = currentRaw;

    const safeDt = Math.max(dt, 0.001);
    const instantVel = (currentRaw - this.prevRawY) / safeDt;
    this.prevRawY = currentRaw;

    if (reducedMotion.isReduced()) {
      this.smoothY = currentRaw;
      this.scrollVel = 0;
    } else {
      this.smoothY = damp(this.smoothY, currentRaw, tokens.motion.lambda.scroll, dt);
      this.scrollVel = damp(this.scrollVel, instantVel, 8, dt);
    }

    const vh = window.innerHeight || 1;
    const docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
    this.docProgress = clamp(this.smoothY / docHeight, 0, 1);

    // Batch read section rects for uniform progress & section index
    let bestIdx = 0;
    let bestOverlap = -1;
    const centerLine = vh * 0.45;

    this.orderedIds.forEach((id, idx) => {
      const el = this.sections.get(id);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const height = Math.max(1, rect.height);
      const scrollableSpan = Math.max(1, height - vh);

      const enter = smoothstep(vh, vh * 0.1, rect.top);
      const exit = smoothstep(vh * 0.9, 0, rect.bottom);
      const progress = clamp(-rect.top / scrollableSpan, 0, 1);
      const overlapTop = Math.max(0, rect.top);
      const overlapBottom = Math.min(vh, rect.bottom);
      const visiblePx = Math.max(0, overlapBottom - overlapTop);
      const presence = clamp(visiblePx / Math.min(vh, height), 0, 1);

      const m = this.metrics.get(id);
      if (m) {
        m.enter = enter;
        m.exit = exit;
        m.progress = progress;
        m.presence = presence;
      }

      if (rect.top <= centerLine && rect.bottom >= centerLine) {
        bestIdx = idx;
        bestOverlap = 99999;
      } else if (visiblePx > bestOverlap) {
        bestOverlap = visiblePx;
        bestIdx = idx;
      }
    });

    this.activeSectionIndex = bestIdx;
  }

  destroy(): void {
    if (!this.initialized) return;
    this.cancelProgrammaticScroll();
    window.removeEventListener('scroll', this.onNativeScroll);
    window.removeEventListener('wheel', this.cancelProgrammaticScroll);
    window.removeEventListener('touchstart', this.cancelProgrammaticScroll);
    this.sections.clear();
    this.metrics.clear();
    this.initialized = false;
  }
}

export const scrollController = new ScrollController();
