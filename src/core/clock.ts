import { clamp } from './motion';
import { reducedMotion } from './reducedMotion';

export type TickSubscriber = (dt: number, elapsed: number, nowSec: number) => void;

class SingleClock {
  private subscribers = new Set<TickSubscriber>();
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private running = false;
  private lastMs = 0;
  private elapsed = 0;
  private resumeEaseElapsed = 0.4;
  private afterDrawHook: ((next: () => void) => void) | null = null;

  start(): void {
    if (this.running || typeof window === 'undefined') return;
    this.running = true;
    this.lastMs = performance.now();
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.scheduleNext();
  }

  setAfterDrawHook(hook: ((next: () => void) => void) | null): void {
    this.afterDrawHook = hook;
  }

  private onVisibilityChange = (): void => {
    if (!document.hidden) {
      this.lastMs = performance.now();
      this.resumeEaseElapsed = 0;
    }
  };

  private scheduleNext(): void {
    if (!this.running) return;
    if (this.afterDrawHook) {
      this.afterDrawHook(() => {
        if (!this.running) return;
        this.rafId = requestAnimationFrame(this.frame);
      });
    } else {
      this.rafId = requestAnimationFrame(this.frame);
    }
  }

  private frame = (nowMs: number): void => {
    if (!this.running) return;
    if (document.hidden) {
      this.scheduleNext();
      return;
    }

    const rawDt = Math.min((nowMs - this.lastMs) / 1000, 1 / 20);
    this.lastMs = nowMs;

    // Ease dt from 0 over 400ms after tab visibility return
    let dt = Math.max(0, rawDt);
    if (this.resumeEaseElapsed < 0.4) {
      this.resumeEaseElapsed += dt;
      dt *= clamp(this.resumeEaseElapsed / 0.4, 0, 1);
    }

    if (reducedMotion.isReduced()) {
      // Freeze ambient shader time at a calm curated angle while allowing UI transitions
      this.elapsed = 12.4;
    } else {
      this.elapsed += dt;
    }

    const nowSec = nowMs / 1000;
    try {
      this.subscribers.forEach((cb) => cb(dt, this.elapsed, nowSec));
    } finally {
      this.scheduleNext();
    }
  };

  subscribe(cb: TickSubscriber): () => void {
    this.subscribers.add(cb);
    return () => {
      this.subscribers.delete(cb);
    };
  }

  getElapsed(): number {
    return this.elapsed;
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  destroy(): void {
    this.stop();
    this.subscribers.clear();
    this.afterDrawHook = null;
  }
}

export const clock = new SingleClock();
