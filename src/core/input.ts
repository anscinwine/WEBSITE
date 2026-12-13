import { tokens } from '../tokens';
import { clamp, damp } from './motion';
import { reducedMotion } from './reducedMotion';

export interface RipplePoint {
  x: number;
  y: number;
  t0: number;
}

export type CursorMode =
  | 'default'
  | 'hover'
  | 'pack'
  | 'drag'
  | 'hold'
  | 'text'
  | 'press';

class InputBus {
  rawX = 0.5;
  rawY = 0.42;
  smoothX = 0.5;
  smoothY = 0.42;
  dotX = 0.5;
  dotY = 0.42;
  velX = 0;
  velY = 0;
  speed01 = 0;
  down = false;
  holdTime = 0;
  dragDeltaX = 0;
  dragDeltaY = 0;
  insideWindow = false;
  isTouchPrimary = false;
  hoverTarget: HTMLElement | null = null;
  cursorMode: CursorMode = 'default';
  holdProgress = 0;

  readonly ripples: RipplePoint[] = Array.from({ length: 8 }, () => ({
    x: -10,
    y: -10,
    t0: -100,
  }));
  private rippleIdx = 0;
  private lastUserInputTime = 0;
  private attractBlend = 0;
  private initialized = false;
  private prevRawX = 0.5;
  private prevRawY = 0.42;
  private downStartX = 0.5;
  private downStartY = 0.42;

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.lastUserInputTime = performance.now() / 1000;
    this.isTouchPrimary = !window.matchMedia('(pointer: fine)').matches;

    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    window.addEventListener('pointerup', this.onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this.onPointerUp, { passive: true });
    document.addEventListener('mouseleave', this.onMouseLeave, { passive: true });
  }

  private updateHoverTarget(target: EventTarget | null): void {
    const el = target instanceof HTMLElement ? target : null;
    this.hoverTarget = el;
    if (!el) {
      this.cursorMode = 'default';
      return;
    }
    const modeEl = el.closest('[data-cursor]') as HTMLElement | null;
    const mode = modeEl?.dataset.cursor as CursorMode | undefined;
    if (mode) {
      this.cursorMode = mode;
      return;
    }
    if (el.closest('input, textarea')) {
      this.cursorMode = 'text';
      return;
    }
    if (el.closest('a, button, [role="button"]')) {
      this.cursorMode = 'hover';
      return;
    }
    this.cursorMode = 'default';
  }

  private onPointerMove = (e: PointerEvent): void => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.isTouchPrimary = e.pointerType !== 'mouse';
    this.rawX = clamp(e.clientX / w, 0, 1);
    this.rawY = clamp(e.clientY / h, 0, 1);
    this.insideWindow = true;
    this.lastUserInputTime = performance.now() / 1000;
    if (this.down) {
      this.dragDeltaX = this.rawX - this.downStartX;
      this.dragDeltaY = this.rawY - this.downStartY;
    }
    this.updateHoverTarget(e.target);
  };

  private onPointerDown = (e: PointerEvent): void => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.isTouchPrimary = e.pointerType !== 'mouse';
    this.rawX = clamp(e.clientX / w, 0, 1);
    this.rawY = clamp(e.clientY / h, 0, 1);
    this.down = true;
    this.holdTime = 0;
    this.downStartX = this.rawX;
    this.downStartY = this.rawY;
    this.dragDeltaX = 0;
    this.dragDeltaY = 0;
    this.insideWindow = true;
    this.lastUserInputTime = performance.now() / 1000;
    this.pushRipple(this.rawX, 1 - this.rawY, performance.now() / 1000);
    this.updateHoverTarget(e.target);
  };

  private onPointerUp = (): void => {
    this.down = false;
    this.holdTime = 0;
    this.holdProgress = 0;
    this.dragDeltaX = 0;
    this.dragDeltaY = 0;
  };

  private onMouseLeave = (): void => {
    this.insideWindow = false;
    this.down = false;
  };

  pushRipple(nx: number, nyGl: number, timeSec: number): void {
    this.ripples[this.rippleIdx] = { x: nx, y: nyGl, t0: timeSec };
    this.rippleIdx = (this.rippleIdx + 1) % 8;
  }

  update(dt: number, elapsedSec: number): void {
    const nowSec = performance.now() / 1000;
    const idleSec = nowSec - this.lastUserInputTime;
    const reduced = reducedMotion.isReduced();

    let targetX = this.rawX;
    let targetY = this.rawY;

    // Attract mode: after 8 s idle, virtual pointer traces slow Lissajous path
    if (!reduced && idleSec > 8 && !this.down) {
      this.attractBlend = damp(this.attractBlend, 1, 1.5, dt);
      const ax = 0.5 + 0.24 * Math.sin(elapsedSec * 0.37);
      const ay = 0.46 + 0.18 * Math.sin(elapsedSec * 0.53 + 1.1);
      targetX = targetX * (1 - this.attractBlend) + ax * this.attractBlend;
      targetY = targetY * (1 - this.attractBlend) + ay * this.attractBlend;
    } else {
      this.attractBlend = damp(this.attractBlend, 0, 4, dt);
    }

    if (reduced) {
      this.smoothX = targetX;
      this.smoothY = targetY;
      this.dotX = targetX;
      this.dotY = targetY;
      this.velX = 0;
      this.velY = 0;
      this.speed01 = 0;
      return;
    }

    this.smoothX = damp(this.smoothX, targetX, tokens.motion.lambda.pointer, dt);
    this.smoothY = damp(this.smoothY, targetY, tokens.motion.lambda.pointer, dt);
    this.dotX = damp(this.dotX, targetX, tokens.motion.lambda.pointerDot, dt);
    this.dotY = damp(this.dotY, targetY, tokens.motion.lambda.pointerDot, dt);

    const safeDt = Math.max(dt, 0.001);
    const vx = (targetX - this.prevRawX) / safeDt;
    const vy = (targetY - this.prevRawY) / safeDt;
    this.prevRawX = targetX;
    this.prevRawY = targetY;

    this.velX = damp(this.velX, vx, 10, dt);
    this.velY = damp(this.velY, vy, 10, dt);
    const mag = Math.hypot(this.velX, this.velY);
    this.speed01 = damp(this.speed01, clamp(mag / 2.2, 0, 1), 8, dt);

    if (this.down) {
      this.holdTime += dt;
    }
  }

  destroy(): void {
    if (!this.initialized) return;
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    document.removeEventListener('mouseleave', this.onMouseLeave);
    this.initialized = false;
  }
}

export const inputBus = new InputBus();
