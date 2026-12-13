import * as THREE from 'three';
import { SHARED_VERTEX_SHADER } from './shaderLib';
import { qualityGovernor } from './quality';

const BLOOM_EXTRACT_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSource;

void main() {
  vec4 c = texture2D(tSource, vUv);
  float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  float soft = smoothstep(0.55, 1.15, lum);
  gl_FragColor = vec4(c.rgb * soft, 1.0);
}
`;

const BLUR_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uDir;

void main() {
  vec4 sum = texture2D(tSource, vUv) * 0.2941176;
  vec2 off1 = uDir * 1.38461538;
  vec2 off2 = uDir * 3.23076923;
  sum += texture2D(tSource, vUv + off1) * 0.31764706;
  sum += texture2D(tSource, vUv - off1) * 0.31764706;
  sum += texture2D(tSource, vUv + off2) * 0.03529412;
  sum += texture2D(tSource, vUv - off2) * 0.03529412;
  gl_FragColor = sum;
}
`;

const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform vec2 uResolution;
uniform float uTime;
uniform float uAllowBloom;
uniform float uAllowHalation;
uniform float uReduced;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 filmicTonemap(vec3 x) {
  // Soft filmic curve capped at --cream-hi (#fff6e2 -> 1.0, 0.965, 0.886)
  x = max(x, vec3(0.0));
  vec3 num = x * (2.51 * x + 0.03);
  vec3 den = x * (2.43 * x + 0.59) + 0.14;
  vec3 mapped = clamp(num / den, 0.0, 1.0);
  return min(mapped, vec3(1.0, 0.965, 0.886));
}

void main() {
  vec2 center = vUv - 0.5;
  float r = length(center * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0));

  // Edge-only chromatic fringing (<= 1px)
  vec2 px = 1.0 / max(uResolution, vec2(1.0));
  float edgeAmount = smoothstep(0.35, 0.95, r) * 0.95;
  vec2 shift = normalize(center + vec2(0.0001)) * px * edgeAmount;

  float cr = texture2D(tScene, vUv + shift).r;
  float cg = texture2D(tScene, vUv).g;
  float cb = texture2D(tScene, vUv - shift).b;
  vec3 hdr = vec3(cr, cg, cb);

  if (uAllowBloom > 0.5) {
    vec3 bloom = texture2D(tBloom, vUv).rgb;
    hdr += bloom * 0.26;
    if (uAllowHalation > 0.5) {
      hdr += vec3(bloom.r * 0.08, bloom.g * 0.04, bloom.b * 0.02);
    }
  }

  // Vignette smoothstep(.35, 1.05, r)
  float vig = 1.0 - smoothstep(0.35, 1.05, r) * 0.42;
  hdr *= vig;

  vec3 col = filmicTonemap(hdr);

  // Temporally interpolated film grain (~12 Hz, amplitude 0.024)
  float frame = floor(uTime * 12.0);
  float frac = fract(uTime * 12.0);
  float g0 = hash12(gl_FragCoord.xy + frame * 17.13);
  float g1 = hash12(gl_FragCoord.xy + (frame + 1.0) * 17.13);
  float grain = mix(g0, g1, frac) - 0.5;
  col += grain * (uReduced > 0.5 ? 0.015 : 0.024);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class CompositePipeline {
  sceneTarget: THREE.WebGLRenderTarget;
  bloomTargetA: THREE.WebGLRenderTarget;
  bloomTargetB: THREE.WebGLRenderTarget;

  private quadGeo: THREE.PlaneGeometry;
  private quadScene: THREE.Scene;
  private quadCamera: THREE.OrthographicCamera;
  private quadMesh: THREE.Mesh;

  private extractMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  private compositeMat: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    const canHalfFloat =
      renderer.capabilities.isWebGL2 &&
      Boolean(renderer.getContext().getExtension('EXT_color_buffer_half_float'));
    const type = canHalfFloat && !qualityGovernor.isSoftwareGl
      ? THREE.HalfFloatType
      : THREE.UnsignedByteType;

    this.sceneTarget = new THREE.WebGLRenderTarget(width, height, {
      type,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    const bw = Math.max(2, Math.floor(width / 4));
    const bh = Math.max(2, Math.floor(height / 4));
    this.bloomTargetA = new THREE.WebGLRenderTarget(bw, bh, {
      type,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.bloomTargetB = new THREE.WebGLRenderTarget(bw, bh, {
      type,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.extractMat = new THREE.ShaderMaterial({
      vertexShader: SHARED_VERTEX_SHADER,
      fragmentShader: BLOOM_EXTRACT_FRAG,
      uniforms: { tSource: { value: this.sceneTarget.texture } },
      depthTest: false,
      depthWrite: false,
    });

    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: SHARED_VERTEX_SHADER,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tSource: { value: null },
        uDir: { value: new THREE.Vector2(1 / bw, 0) },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.compositeMat = new THREE.ShaderMaterial({
      vertexShader: SHARED_VERTEX_SHADER,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tBloom: { value: this.bloomTargetA.texture },
        uResolution: { value: new THREE.Vector2(width, height) },
        uTime: { value: 0 },
        uAllowBloom: { value: 1 },
        uAllowHalation: { value: 1 },
        uReduced: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.compositeMat);
    this.quadScene.add(this.quadMesh);
  }

  resize(width: number, height: number): void {
    const safeW = Math.max(2, Math.floor(width));
    const safeH = Math.max(2, Math.floor(height));
    this.sceneTarget.setSize(safeW, safeH);

    const bw = Math.max(2, Math.floor(safeW / 4));
    const bh = Math.max(2, Math.floor(safeH / 4));
    this.bloomTargetA.setSize(bw, bh);
    this.bloomTargetB.setSize(bw, bh);
    this.compositeMat.uniforms.uResolution.value.set(safeW, safeH);
  }

  renderComposite(
    renderer: THREE.WebGLRenderer,
    time: number,
    reduced: boolean
  ): void {
    const allowBloom = qualityGovernor.allowsBloom();
    const allowHalation = qualityGovernor.allowsHalation();

    if (allowBloom) {
      const bw = this.bloomTargetA.width;
      const bh = this.bloomTargetA.height;

      // 1. Extract bright highlights into 1/4 res A
      this.quadMesh.material = this.extractMat;
      renderer.setRenderTarget(this.bloomTargetA);
      renderer.setViewport(0, 0, bw, bh);
      renderer.render(this.quadScene, this.quadCamera);

      // 2. Horizontal blur A -> B
      this.quadMesh.material = this.blurMat;
      this.blurMat.uniforms.tSource.value = this.bloomTargetA.texture;
      this.blurMat.uniforms.uDir.value.set(1.5 / bw, 0);
      renderer.setRenderTarget(this.bloomTargetB);
      renderer.render(this.quadScene, this.quadCamera);

      // 3. Vertical blur B -> A
      this.blurMat.uniforms.tSource.value = this.bloomTargetB.texture;
      this.blurMat.uniforms.uDir.value.set(0, 1.5 / bh);
      renderer.setRenderTarget(this.bloomTargetA);
      renderer.render(this.quadScene, this.quadCamera);
    }

    // Final composite pass to screen
    this.quadMesh.material = this.compositeMat;
    this.compositeMat.uniforms.uTime.value = time;
    this.compositeMat.uniforms.uAllowBloom.value = allowBloom ? 1 : 0;
    this.compositeMat.uniforms.uAllowHalation.value = allowHalation ? 1 : 0;
    this.compositeMat.uniforms.uReduced.value = reduced ? 1 : 0;

    const dpr = Math.max(1, renderer.getPixelRatio());
    renderer.setRenderTarget(null);
    renderer.setViewport(
      0,
      0,
      Math.max(2, Math.floor(this.sceneTarget.width / dpr)),
      Math.max(2, Math.floor(this.sceneTarget.height / dpr))
    );
    renderer.render(this.quadScene, this.quadCamera);
  }

  dispose(): void {
    this.sceneTarget.dispose();
    this.bloomTargetA.dispose();
    this.bloomTargetB.dispose();
    this.quadGeo.dispose();
    this.extractMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
  }
}
