import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const wallFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

vec3 evalTileStyle(vec2 cellUv, float cellId, float t) {
  float stylePick = floor(mod(cellId * 7.0, 5.0));
  vec2 p = cellUv - 0.5;
  float seed = fract(cellId * 0.6180339);

  if (stylePick < 0.5) {
    // ink
    float f = fbm3(p * 3.5 + vec2(seed * 7.0, t * 0.12));
    float d = smoothstep(0.3, 0.78, f);
    return mix(uPalette[0] * 1.15, uPalette[1] * 0.62, d);
  } else if (stylePick < 1.5) {
    // glass
    float box = max(abs(p.x) - 0.28, abs(p.y) - 0.22);
    float rim = smoothstep(0.06, 0.0, abs(box));
    float bg = fbm3(p * 2.5 + seed * 5.0);
    return mix(uPalette[0] * 1.2, uPalette[3] * 0.42, bg) + uPalette[1] * rim * 0.48;
  } else if (stylePick < 2.5) {
    // contour
    float n = fbm3(p * 3.0 + vec2(seed * 9.0, -t * 0.08));
    float iso = smoothstep(0.09, 0.02, abs(fract(n * 11.0 - 0.5) - 0.5));
    return mix(uPalette[0] * 1.1, uPalette[2] * 0.7, iso * 0.72);
  } else if (stylePick < 3.5) {
    // chrome
    float r = 1.0 - abs(fbm3(p * 3.2 + seed * 4.0) * 2.0 - 1.0);
    float streak = pow(r, 2.2) * (0.5 + 0.5 * sin(p.x * 6.0 + t * 0.4 + seed * 6.28));
    return mix(uPalette[0] * 1.1, uPalette[1] * 0.75, streak);
  } else {
    // dust
    float d = length(p - (hash22(vec2(cellId, 3.1)) - 0.5) * 0.4);
    float glow = smoothstep(0.26, 0.02, d);
    return mix(uPalette[0] * 1.05, uPalette[2] * 0.65, glow * 0.65);
  }
}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  float t = uTime * (0.08 + uEnergy * 0.12);

  // Tile grid density (~120px desktop, ~80px mobile)
  float tileSize = uRect.z < 768.0 ? 84.0 : 124.0;
  vec2 gridDims = max(vec2(4.0), floor(uRect.zw / tileSize));

  // Optical magnifying lens around pointer (2.2x inside lensRadius)
  vec2 pxPos = uv * uRect.zw;
  vec2 lensPx = uLensPos * uRect.zw;
  float distPx = length(pxPos - lensPx);
  float lensMask = uLensRadius > 1.0 ? smoothstep(uLensRadius, uLensRadius * 0.76, distPx) : 0.0;
  float lensRim = uLensRadius > 1.0 ? smoothstep(6.0, 0.0, abs(distPx - uLensRadius)) : 0.0;

  vec2 sampleUv = uv;
  if (lensMask > 0.001) {
    // 2.2x magnification centered at lensPos
    vec2 delta = (uv - uLensPos) / mix(1.0, 2.2, lensMask);
    sampleUv = uLensPos + delta;
  }

  // Subtle parallax scroll drift
  vec2 drifted = sampleUv + vec2(uProgress * 0.06, -uProgress * 0.12) + ripple * 0.015;
  vec2 gridUv = drifted * gridDims;
  vec2 cell = floor(gridUv);
  vec2 cellUv = fract(gridUv);
  float cellId = hash12(cell);

  // Edge-only chromatic fringing on lens rim
  vec3 col;
  if (lensRim > 0.01) {
    float shift = 0.012 * lensRim;
    col.r = evalTileStyle(cellUv + vec2(shift, 0.0), cellId, t).r;
    col.g = evalTileStyle(cellUv, cellId, t).g;
    col.b = evalTileStyle(cellUv - vec2(shift, 0.0), cellId, t).b;
  } else {
    col = evalTileStyle(cellUv, cellId, t);
  }

  // Hairline 1px-feeling tile seam
  float seam = smoothstep(0.018, 0.0, min(min(cellUv.x, 1.0 - cellUv.x), min(cellUv.y, 1.0 - cellUv.y)));
  col = mix(col, uPalette[0] * 0.65, seam * 0.75);

  // Brighten & sharpen inside magnifying lens
  col *= mix(0.72, 1.24, lensMask);
  col += uPalette[1] * lensRim * 0.32;

  col = applyLightBibleGrade(col, uv, lensRim * 0.6, length(uv - 0.5));
  gl_FragColor = vec4(col, 1.0);
}
`;
