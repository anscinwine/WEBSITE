import * as THREE from 'three';
import type { ParamSet } from '../content';
import { getArtFragmentShader, type ExtendedArtStyle } from '../art';
import { clock } from './clock';
import { CompositePipeline } from './composite';
import { glyphField } from './glyphField';
import { inputBus } from './input';
import { dampParams } from './motion';
import { qualityGovernor } from './quality';
import { reducedMotion } from './reducedMotion';
import { scrollController } from './scroll';
import {
  applyParamsToUniforms,
  createShaderUniforms,
  SHARED_VERTEX_SHADER,
} from './shaderLib';

export interface ArtAnchorOptions {
  id: string;
  el: HTMLElement;
  style: ExtendedArtStyle;
  params: ParamSet;
  splitX?: () => number | null;
  secondaryParams?: () => ParamSet | null;
  progress?: () => number;
  dissolve?: () => [number, number];
  wallMode?: boolean;
  lensPos?: () => [number, number];
  lensRadius?: () => number;
  glyphText?: string;
  glyphTwoLine?: boolean;
  wordDrag?: () => [number, number];
  veinLens?: () => number;
  bloomRise?: () => number;
  zOrder?: number;
}

interface RegisteredAnchor {
  opts: ArtAnchorOptions;
  currentParams: ParamSet;
  secondaryCurrent: ParamSet | null;
  rect: DOMRect | null;
  visible: boolean;
}

class RenderManager {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private composite: CompositePipeline | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private quadGeo: THREE.PlaneGeometry | null = null;
  private quadMesh: THREE.Mesh | null = null;
  private materials = new Map<ExtendedArtStyle, THREE.ShaderMaterial>();
  private anchors = new Map<string, RegisteredAnchor>();
  private resizeObserver: ResizeObserver | null = null;
  private unsubClock: (() => void) | null = null;
  private initialized = false;
  private contextLost = false;
  private firstFrameDone = false;
  private firstFrameCallbacks = new Set<() => void>();
  private widthCss = 1440;
  private heightCss = 900;
  private sortedBuffer: RegisteredAnchor[] = [];
  private afterDrawTimer: number | null = null;

  mount(canvas: HTMLCanvasElement): void {
    if (this.initialized) return;
    this.initialized = true;
    this.canvas = canvas;
    qualityGovernor.probe();

    if (!qualityGovernor.webglSupported) {
      this.notifyFirstFrame();
      return;
    }

    this.initWebGL(canvas);
    window.addEventListener('resize', this.onResize, { passive: true });
    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(document.documentElement);

    canvas.addEventListener('webglcontextlost', this.onContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored, false);

    if (qualityGovernor.isSoftwareGl && this.renderer) {
      clock.setAfterDrawHook((next) => {
        const renderer = this.renderer;
        if (!renderer || this.contextLost) {
          this.afterDrawTimer = window.setTimeout(next, 60);
          return;
        }
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          let polls = 0;
          const poll = () => {
            if (!this.initialized) return;
            polls += 1;
            const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (state === gl.UNSIGNALED && polls < 24) {
              this.afterDrawTimer = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              this.afterDrawTimer = window.setTimeout(next, 75);
            }
          };
          this.afterDrawTimer = window.setTimeout(poll, 5);
        } else {
          this.afterDrawTimer = window.setTimeout(next, 75);
        }
      });
    }

    this.unsubClock = clock.subscribe(this.onTick);
    clock.start();
  }

  private initWebGL(canvas: HTMLCanvasElement): void {
    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !qualityGovernor.isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        depth: false,
        stencil: false,
      });
      renderer.setPixelRatio(qualityGovernor.dpr);
      this.widthCss = window.innerWidth || 1440;
      this.heightCss = window.innerHeight || 900;
      renderer.setSize(this.widthCss, this.heightCss, false);
      renderer.autoClear = false;
      renderer.setClearColor(0x050507, 1);

      const pw = Math.max(2, Math.floor(this.widthCss * qualityGovernor.dpr));
      const ph = Math.max(2, Math.floor(this.heightCss * qualityGovernor.dpr));

      this.renderer = renderer;
      this.composite = new CompositePipeline(renderer, pw, ph);
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quadGeo = new THREE.PlaneGeometry(2, 2);
      this.quadMesh = new THREE.Mesh(this.quadGeo, this.getMaterial('ink'));
      this.scene.add(this.quadMesh);
    } catch {
      qualityGovernor.webglSupported = false;
      qualityGovernor.rung = 5;
      document.documentElement.classList.add('no-webgl');
    }
  }

  private getMaterial(style: ExtendedArtStyle): THREE.ShaderMaterial {
    const existing = this.materials.get(style);
    if (existing) return existing;

    const mat = new THREE.ShaderMaterial({
      uniforms: createShaderUniforms(),
      vertexShader: SHARED_VERTEX_SHADER,
      fragmentShader: getArtFragmentShader(style),
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    this.materials.set(style, mat);
    return mat;
  }

  registerAnchor(opts: ArtAnchorOptions): () => void {
    this.anchors.set(opts.id, {
      opts,
      currentParams: { ...opts.params },
      secondaryCurrent: opts.secondaryParams?.() ? { ...opts.secondaryParams()! } : null,
      rect: null,
      visible: false,
    });
    return () => {
      this.anchors.delete(opts.id);
    };
  }

  updateAnchorParams(id: string, params: ParamSet): void {
    const entry = this.anchors.get(id);
    if (entry) {
      entry.opts.params = params;
    }
  }

  updateAnchorStyle(id: string, style: ExtendedArtStyle): void {
    const entry = this.anchors.get(id);
    if (entry) {
      entry.opts.style = style;
    }
  }

  onFirstFrame(cb: () => void): void {
    if (this.firstFrameDone) {
      cb();
    } else {
      this.firstFrameCallbacks.add(cb);
    }
  }

  private notifyFirstFrame(): void {
    if (this.firstFrameDone) return;
    this.firstFrameDone = true;
    this.firstFrameCallbacks.forEach((cb) => cb());
    this.firstFrameCallbacks.clear();
  }

  private onResize = (): void => {
    this.widthCss = window.innerWidth || 1440;
    this.heightCss = window.innerHeight || 900;
    if (!this.renderer || !this.composite || this.contextLost) return;
    this.renderer.setPixelRatio(qualityGovernor.dpr);
    this.renderer.setSize(this.widthCss, this.heightCss, false);
    const pw = Math.max(2, Math.floor(this.widthCss * qualityGovernor.dpr));
    const ph = Math.max(2, Math.floor(this.heightCss * qualityGovernor.dpr));
    this.composite.resize(pw, ph);
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    document.documentElement.classList.add('no-webgl');
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
    document.documentElement.classList.remove('no-webgl');
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.composite?.dispose();
    if (this.canvas) {
      this.initWebGL(this.canvas);
    }
  };

  private onTick = (dt: number, elapsed: number, nowSec: number): void => {
    inputBus.update(dt, elapsed);
    scrollController.update(dt);
    qualityGovernor.recordFrame(dt, nowSec, inputBus.down);

    if (!this.renderer || !this.composite || !this.scene || !this.camera || !this.quadMesh || this.contextLost) {
      this.notifyFirstFrame();
      return;
    }

    const vw = this.widthCss;
    const vh = this.heightCss;
    const margin = vh * 0.5;
    const dpr = qualityGovernor.dpr;
    const targetW = Math.max(2, Math.floor(vw * dpr));
    const targetH = Math.max(2, Math.floor(vh * dpr));

    if (this.composite.sceneTarget.width !== targetW || this.composite.sceneTarget.height !== targetH) {
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(vw, vh, false);
      this.composite.resize(targetW, targetH);
    }

    // Batch-read all DOM rects once before rendering
    this.sortedBuffer.length = 0;
    this.anchors.forEach((anchor) => {
      const rect = anchor.opts.el.getBoundingClientRect();
      anchor.rect = rect;
      const inView =
        rect.width > 1 &&
        rect.height > 1 &&
        rect.bottom >= -margin &&
        rect.top <= vh + margin &&
        rect.right >= -vw * 0.25 &&
        rect.left <= vw * 1.25;
      anchor.visible = inView;
      if (inView) {
        this.sortedBuffer.push(anchor);
      }
    });

    qualityGovernor.activeSections = this.sortedBuffer.length;
    this.sortedBuffer.sort((a, b) => (a.opts.zOrder ?? 0) - (b.opts.zOrder ?? 0));

    const renderer = this.renderer;
    renderer.setRenderTarget(this.composite.sceneTarget);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, targetW, targetH);
    renderer.clear();

    const reduced = reducedMotion.isReduced();
    const ptrX = inputBus.smoothX;
    const ptrYGl = 1 - inputBus.smoothY;

    // Render each visible anchor into its scissored viewport rect
    renderer.setScissorTest(true);
    for (let i = 0; i < this.sortedBuffer.length; i += 1) {
      const anchor = this.sortedBuffer[i];
      const rect = anchor.rect!;
      const opts = anchor.opts;

      // Smoothly tween ParamSet
      if (reduced) {
        anchor.currentParams = { ...opts.params };
      } else {
        dampParams(anchor.currentParams, opts.params, 6, dt);
      }

      const mat = this.getMaterial(opts.style);
      this.quadMesh.material = mat;
      const u = mat.uniforms;

      u.uTime.value = elapsed;
      u.uNow.value = nowSec;
      u.uDelta.value = dt;
      u.uResolution.value.set(vw, vh);
      u.uRect.value.set(rect.left, rect.top, rect.width, rect.height);
      u.uPointer.value.set(ptrX, ptrYGl);

      const localX = (inputBus.smoothX * vw - rect.left) / Math.max(rect.width, 1);
      const localY = 1 - (inputBus.smoothY * vh - rect.top) / Math.max(rect.height, 1);
      u.uPointerLocal.value.set(localX, localY);
      u.uPointerVel.value.set(inputBus.velX, -inputBus.velY);
      u.uPointerDown.value = inputBus.down ? 1 : 0;
      u.uHold.value = inputBus.holdTime;
      u.uScroll.value = scrollController.docProgress;
      u.uScrollVel.value = scrollController.scrollVel;
      u.uProgress.value = opts.progress ? opts.progress() : 0;
      u.uQuality.value = qualityGovernor.rung;
      u.uReduced.value = reduced ? 1 : 0;

      // Key light gently rotates <= 20 deg across page scroll
      const keyAngle = -0.58 + scrollController.docProgress * 0.34;
      u.uKeyDir.value.set(Math.cos(keyAngle), 0.58, Math.sin(keyAngle)).normalize();

      for (let r = 0; r < 8; r += 1) {
        const rp = inputBus.ripples[r];
        (u.uRipples.value[r] as THREE.Vector3).set(rp.x, rp.y, rp.t0);
      }

      const dis = opts.dissolve ? opts.dissolve() : [0, 0];
      u.uDissolve.value.set(dis[0], dis[1]);
      u.uWallMode.value = opts.wallMode ? 1 : 0;

      if (opts.lensPos && opts.lensRadius) {
        const lp = opts.lensPos();
        u.uLensPos.value.set(lp[0], lp[1]);
        u.uLensRadius.value = opts.lensRadius();
      } else {
        u.uLensRadius.value = 0;
      }

      if (opts.glyphText) {
        const tex = glyphField.getTexture(opts.glyphText, Boolean(opts.glyphTwoLine));
        u.uGlyphMap.value = tex;
        u.uHasGlyphMap.value = 1;
      } else {
        u.uHasGlyphMap.value = 0;
      }

      if (opts.wordDrag) {
        const wd = opts.wordDrag();
        u.uWordDrag.value.set(wd[0], wd[1]);
      } else {
        u.uWordDrag.value.set(0, 0);
      }

      u.uVeinLens.value = opts.veinLens ? opts.veinLens() : 0;
      u.uBloomRise.value = opts.bloomRise ? opts.bloomRise() : 0;

      const vx = Math.floor(rect.left * dpr);
      const vy = Math.floor((vh - rect.bottom) * dpr);
      const vWidth = Math.max(1, Math.floor(rect.width * dpr));
      const vHeight = Math.max(1, Math.floor(rect.height * dpr));

      const splitNorm = opts.splitX ? opts.splitX() : null;
      if (splitNorm !== null && opts.secondaryParams) {
        const secTarget = opts.secondaryParams();
        if (secTarget) {
          if (!anchor.secondaryCurrent) {
            anchor.secondaryCurrent = { ...secTarget };
          } else if (reduced) {
            anchor.secondaryCurrent = { ...secTarget };
          } else {
            dampParams(anchor.secondaryCurrent, secTarget, 8, dt);
          }

          const splitPx = Math.round(vWidth * Math.max(0, Math.min(1, splitNorm)));
          // Left half (vague)
          if (splitPx > 1) {
            applyParamsToUniforms(u, anchor.currentParams);
            renderer.setViewport(vx, vy, vWidth, vHeight);
            renderer.setScissor(vx, vy, splitPx, vHeight);
            renderer.render(this.scene, this.camera);
          }
          // Right half (pro)
          if (vWidth - splitPx > 1) {
            applyParamsToUniforms(u, anchor.secondaryCurrent);
            renderer.setViewport(vx, vy, vWidth, vHeight);
            renderer.setScissor(vx + splitPx, vy, vWidth - splitPx, vHeight);
            renderer.render(this.scene, this.camera);
          }
          continue;
        }
      }

      applyParamsToUniforms(u, anchor.currentParams);
      renderer.setViewport(vx, vy, vWidth, vHeight);
      renderer.setScissor(vx, vy, vWidth, vHeight);
      renderer.render(this.scene, this.camera);
    }

    renderer.setScissorTest(false);
    this.composite.renderComposite(renderer, elapsed, reduced);
    this.notifyFirstFrame();
  };

  destroyAll(): void {
    if (!this.initialized) return;
    this.initialized = false;

    if (this.afterDrawTimer !== null) {
      clearTimeout(this.afterDrawTimer);
      this.afterDrawTimer = null;
    }
    this.unsubClock?.();
    this.unsubClock = null;
    clock.destroy();

    window.removeEventListener('resize', this.onResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
      this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    }

    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
    this.quadGeo?.dispose();
    this.composite?.dispose();
    this.renderer?.dispose();
    glyphField.dispose();

    this.anchors.clear();
    this.firstFrameCallbacks.clear();
    this.renderer = null;
    this.composite = null;
    this.scene = null;
    this.camera = null;
    this.quadGeo = null;
    this.quadMesh = null;
    this.canvas = null;
  }
}

export const renderManager = new RenderManager();
