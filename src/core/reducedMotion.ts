type Listener = (reduced: boolean) => void;

class ReducedMotionController {
  private systemReduced = false;
  private manualOverride: boolean | null = null;
  private listeners = new Set<Listener>();
  private mediaQuery: MediaQueryList | null = null;
  private initialized = false;

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.systemReduced = this.mediaQuery.matches;
    this.mediaQuery.addEventListener('change', this.onMediaChange);
    window.addEventListener('keydown', this.onKeyDown);
    this.syncDom();
  }

  private onMediaChange = (e: MediaQueryListEvent): void => {
    this.systemReduced = e.matches;
    this.syncDom();
    this.emit();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        this.toggle();
      }
    }
  };

  isReduced(): boolean {
    return this.manualOverride ?? this.systemReduced;
  }

  toggle(): void {
    this.manualOverride = !this.isReduced();
    this.syncDom();
    this.emit();
  }

  private syncDom(): void {
    if (typeof document === 'undefined') return;
    const reduced = this.isReduced();
    document.documentElement.classList.toggle('reduced-motion', reduced);
    document.documentElement.classList.toggle('motion-override', this.manualOverride === false);
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    const val = this.isReduced();
    this.listeners.forEach((fn) => fn(val));
  }

  destroy(): void {
    if (!this.initialized) return;
    this.mediaQuery?.removeEventListener('change', this.onMediaChange);
    window.removeEventListener('keydown', this.onKeyDown);
    this.listeners.clear();
    this.initialized = false;
  }
}

export const reducedMotion = new ReducedMotionController();
