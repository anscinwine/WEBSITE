export type QualityRung = 0 | 1 | 2 | 3 | 4 | 5;

class QualityGovernor {
  isSoftwareGl = false;
  webglSupported = true;
  rung: QualityRung = 0;
  dpr = 1;
  fps = 60;
  activeSections = 0;
  isMobile = false;

  private frameTimeAccum = 0;
  private frameCount = 0;
  private lastStepDownTime = -10;
  private lastSampleTime = 0;

  probe(): void {
    if (typeof window === 'undefined') return;
    this.isMobile = window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent);

    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        this.webglSupported = false;
        this.rung = 5;
        document.documentElement.classList.add('no-webgl');
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();

      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.webglSupported = false;
      this.rung = 5;
      document.documentElement.classList.add('no-webgl');
      return;
    }

    document.documentElement.classList.toggle('software-gl', this.isSoftwareGl);

    if (this.isSoftwareGl) {
      // Keep scene content identical, only reduce offscreen rendering cost for CPU rasterizer
      this.dpr = 1;
      this.rung = 3;
    } else {
      const cap = this.isMobile ? 1.5 : 2;
      this.dpr = Math.min(window.devicePixelRatio || 1, cap);
      this.rung = 0;
    }
  }

  recordFrame(dtSec: number, nowSec: number, isGestureActive: boolean): void {
    this.frameTimeAccum += dtSec * 1000;
    this.frameCount += 1;

    if (nowSec - this.lastSampleTime >= 1.0) {
      const meanMs = this.frameTimeAccum / Math.max(1, this.frameCount);
      this.fps = Math.round(1000 / Math.max(1, meanMs));
      this.frameTimeAccum = 0;
      this.frameCount = 0;
      this.lastSampleTime = nowSec;

      if (
        !this.isSoftwareGl &&
        !isGestureActive &&
        meanMs > 20 &&
        nowSec - this.lastStepDownTime > 5 &&
        this.rung < 5
      ) {
        this.rung = (this.rung + 1) as QualityRung;
        this.dpr = Math.max(1, this.dpr - 0.5);
        this.lastStepDownTime = nowSec;
      }
    }
  }

  getFbmOctaves(): number {
    if (this.isMobile || this.isSoftwareGl || this.rung >= 3) return 3;
    return 5;
  }

  allowsBloom(): boolean {
    return !this.isSoftwareGl && this.rung < 4;
  }

  allowsHalation(): boolean {
    return !this.isSoftwareGl && this.rung < 1;
  }
}

export const qualityGovernor = new QualityGovernor();
