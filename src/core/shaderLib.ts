import * as THREE from 'three';
import { DEFAULT_PARAMS, type ParamSet } from '../content';
import { tokens } from '../tokens';

export const SHARED_VERTEX_SHADER = /* glsl */ `
precision highp float;
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const SHARED_GLSL_HEADER = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform float uNow;
uniform float uDelta;
uniform vec2 uResolution;
uniform vec4 uRect; // x, y, width, height in CSS pixels
uniform vec2 uPointer; // 0..1 viewport
uniform vec2 uPointerLocal; // 0..1 inside anchor rect
uniform vec2 uPointerVel;
uniform float uPointerDown;
uniform float uHold;
uniform float uScroll;
uniform float uScrollVel;
uniform float uProgress;
uniform float uEnter;
uniform float uExit;
uniform float uPresence;
uniform vec3 uRipples[8]; // x, y (viewport 0..1), t0 (seconds)
uniform float uQuality; // 0..5
uniform float uReduced; // 0 or 1
uniform vec3 uKeyDir;
uniform vec3 uPalette[5];

// ParamSet
uniform float uSeed;
uniform float uScale;
uniform float uWarp;
uniform float uContrast;
uniform float uDetail;
uniform float uRim;
uniform float uHaze;
uniform float uFocus;
uniform float uGrain;
uniform float uWarmth;
uniform float uEnergy;
uniform float uSymmetry;
uniform float uDensity;

// Feature uniforms
uniform vec2 uDissolve; // x: top dissolve 0..1, y: bottom dissolve 0..1
uniform float uWallMode;
uniform vec2 uLensPos;
uniform float uLensRadius;
uniform sampler2D uGlyphMap;
uniform float uHasGlyphMap;
uniform vec2 uWordDrag;
uniform float uVeinLens;
uniform float uBloomRise;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float fbm5(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    if (uQuality >= 3.0 && i >= 3) break;
    v += a * vnoise(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float smootherstep01(float t) {
  float x = clamp(t, 0.0, 1.0);
  return x * x * x * (x * (6.0 * x - 15.0) + 10.0);
}

float sampleRipples(vec2 viewportUv) {
  float sum = 0.0;
  for (int i = 0; i < 8; i++) {
    vec3 r = uRipples[i];
    float age = uNow - r.z;
    if (age > 0.0 && age < 2.2 && r.x >= -1.0) {
      float d = length((viewportUv - r.xy) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0));
      float radius = age * 0.48;
      float ring = exp(-pow((d - radius) * 26.0, 2.0)) * exp(-age * 1.45);
      sum += ring * sin((d - radius) * 42.0);
    }
  }
  return clamp(sum, -1.0, 1.0);
}

vec2 aspectUv(vec2 uv, vec2 rectSize) {
  float aspect = rectSize.x / max(rectSize.y, 1.0);
  vec2 p = uv - 0.5;
  p.x *= aspect;
  return p;
}

vec3 applyLightBibleGrade(vec3 col, vec2 uv, float rimMask, float focusDist) {
  // Warm key vs cool rim light temperature controlled by uWarmth
  vec3 warmKey = mix(vec3(0.85, 0.88, 0.94), vec3(1.04, 0.96, 0.84), uWarmth);
  vec3 coolRim = mix(uPalette[4], uPalette[3], 0.35);

  // Soft pointer light source in every artwork
  float ptrDist = length(uv - uPointerLocal);
  float ptrGlow = exp(-ptrDist * ptrDist * 3.8) * (0.22 + 0.16 * uPointerDown);

  col *= warmKey;
  col += coolRim * rimMask * (0.22 + uRim * 0.78);
  col += uPalette[1] * ptrGlow * 0.45;

  // Depth haze
  vec3 hazeCol = mix(uPalette[0] * 1.6, uPalette[4] * 0.22, 0.35);
  col = mix(col, hazeCol, uHaze * 0.42 * smoothstep(0.05, 0.95, 1.0 - uv.y * 0.55));

  // Shallow depth of field edge softness / contrast attenuation
  float dofFalloff = smoothstep(0.18, 0.85, focusDist) * (1.0 - uFocus * 0.45);
  col = mix(col, col * 0.78 + hazeCol * 0.12, dofFalloff * 0.35);

  // Contrast sculpt (never pure black, capped highlights)
  vec3 mid = vec3(0.06, 0.058, 0.064);
  col = mix(mid, col, 0.65 + uContrast * 0.85);
  col = max(col, vec3(0.015, 0.014, 0.018));

  // Subtle internal grain
  float g = (hash12(uv * uRect.zw + fract(uTime * 12.0) * 19.3) - 0.5) * uGrain * 0.055;
  col += g;

  // Section boundary noise-threshold dissolve with 1.5px lit edge
  if (uDissolve.x > 0.001 || uDissolve.y > 0.001) {
    float n = fbm3(uv * 3.0 + vec2(uSeed * 7.0, 1.3));
    float topMask = 1.0;
    float botMask = 1.0;
    float edgeGlow = 0.0;
    if (uDissolve.x > 0.001) {
      float field = n * 0.35 + (1.0 - uv.y);
      float t = mix(-0.1, 0.55, uDissolve.x);
      topMask = smoothstep(t - 0.08, t + 0.08, field);
      edgeGlow += smoothstep(0.015, 0.0, abs(field - t)) * 0.25;
    }
    if (uDissolve.y > 0.001) {
      float field = n * 0.35 + uv.y;
      float t = mix(-0.1, 0.55, uDissolve.y);
      botMask = smoothstep(t - 0.08, t + 0.08, field);
      edgeGlow += smoothstep(0.015, 0.0, abs(field - t)) * 0.25;
    }
    float mask = topMask * botMask;
    col = col * mask + vec3(1.0, 0.96, 0.88) * edgeGlow * mask;
  }

  return col;
}
`;

export function createShaderUniforms(): Record<string, THREE.IUniform> {
  const palette = tokens.paletteVec3.map((rgb) => new THREE.Vector3(rgb[0], rgb[1], rgb[2]));
  const ripples = Array.from({ length: 8 }, () => new THREE.Vector3(-10, -10, -100));

  return {
    uTime: { value: 0 },
    uNow: { value: 0 },
    uDelta: { value: 0.016 },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uRect: { value: new THREE.Vector4(0, 0, 1440, 900) },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerLocal: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerVel: { value: new THREE.Vector2(0, 0) },
    uPointerDown: { value: 0 },
    uHold: { value: 0 },
    uScroll: { value: 0 },
    uScrollVel: { value: 0 },
    uProgress: { value: 0 },
    uEnter: { value: 1 },
    uExit: { value: 0 },
    uPresence: { value: 1 },
    uRipples: { value: ripples },
    uQuality: { value: 0 },
    uReduced: { value: 0 },
    uKeyDir: { value: new THREE.Vector3(-0.65, 0.58, 0.48).normalize() },
    uPalette: { value: palette },

    uSeed: { value: DEFAULT_PARAMS.seed },
    uScale: { value: DEFAULT_PARAMS.scale },
    uWarp: { value: DEFAULT_PARAMS.warp },
    uContrast: { value: DEFAULT_PARAMS.contrast },
    uDetail: { value: DEFAULT_PARAMS.detail },
    uRim: { value: DEFAULT_PARAMS.rim },
    uHaze: { value: DEFAULT_PARAMS.haze },
    uFocus: { value: DEFAULT_PARAMS.focus },
    uGrain: { value: DEFAULT_PARAMS.grain },
    uWarmth: { value: DEFAULT_PARAMS.warmth },
    uEnergy: { value: DEFAULT_PARAMS.energy },
    uSymmetry: { value: DEFAULT_PARAMS.symmetry },
    uDensity: { value: DEFAULT_PARAMS.density },

    uDissolve: { value: new THREE.Vector2(0, 0) },
    uWallMode: { value: 0 },
    uLensPos: { value: new THREE.Vector2(0.5, 0.5) },
    uLensRadius: { value: 0 },
    uGlyphMap: { value: null },
    uHasGlyphMap: { value: 0 },
    uWordDrag: { value: new THREE.Vector2(0, 0) },
    uVeinLens: { value: 0 },
    uBloomRise: { value: 0 },
  };
}

export function applyParamsToUniforms(
  uniforms: Record<string, THREE.IUniform>,
  params: ParamSet
): void {
  uniforms.uSeed.value = params.seed;
  uniforms.uScale.value = params.scale;
  uniforms.uWarp.value = params.warp;
  uniforms.uContrast.value = params.contrast;
  uniforms.uDetail.value = params.detail;
  uniforms.uRim.value = params.rim;
  uniforms.uHaze.value = params.haze;
  uniforms.uFocus.value = params.focus;
  uniforms.uGrain.value = params.grain;
  uniforms.uWarmth.value = params.warmth;
  uniforms.uEnergy.value = params.energy;
  uniforms.uSymmetry.value = params.symmetry;
  uniforms.uDensity.value = params.density;
}
