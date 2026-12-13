import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const chromeFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

float chromeHeight(vec2 p, float t) {
  vec2 symP = mix(p, vec2(abs(p.x), p.y), uSymmetry * 0.65);
  float sc = mix(1.4, 3.2, uScale);
  float f = fbm3(symP * sc + vec2(uSeed * 6.7, t * 0.18));
  float ridge = 1.0 - abs(f * 2.0 - 1.0);
  return pow(ridge, 1.4 + uContrast * 0.8);
}

vec3 studioEnv(vec3 n, vec2 ptrOffset, float t) {
  // Gradient dome + two softboxes following Light Bible
  float dome = smoothstep(-0.6, 0.9, n.y);
  vec3 env = mix(uPalette[0] * 1.1, uPalette[4] * 0.35, dome);

  // Upper-left warm key softbox + pointer sweep
  vec3 keyDir = normalize(uKeyDir + vec3(ptrOffset * 0.55, 0.25));
  float keySpec = pow(max(dot(n, keyDir), 0.0), 10.0 + uDetail * 14.0);
  // Anisotropic horizontal streak
  float aniso = exp(-pow(n.y * 4.5 - sin(t * 0.35) * 0.3, 2.0)) * smoothstep(0.15, 0.95, abs(n.x));

  // Cool rim softbox behind-right
  vec3 rimDir = normalize(vec3(0.72, -0.24, 0.62));
  float rimSpec = pow(max(dot(n, rimDir), 0.0), 7.0);

  env += uPalette[1] * (keySpec * 0.75 + aniso * 0.32);
  env += uPalette[3] * rimSpec * (0.28 + uRim * 0.62);
  return env;
}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);
  float t = uTime * (0.1 + uEnergy * 0.18);
  vec2 ptrOffset = (uPointerLocal - 0.5) * 1.4;

  // If glyph map is attached (Hero / Finale chrome typography)
  if (uHasGlyphMap > 0.5) {
    vec2 gUv = uv;
    // Interactive word drag / tilt warp
    gUv.x += (gUv.y - 0.5) * uWordDrag.x * 0.16;
    gUv.y += (gUv.x - 0.5) * uWordDrag.y * 0.08 + ripple * 0.012;

    vec2 eps = vec2(0.0035, 0.0);
    vec4 center = texture2D(uGlyphMap, clamp(gUv, 0.0, 1.0));
    float mask = smoothstep(0.25, 0.65, center.r);
    float hC = center.g;
    float hX = texture2D(uGlyphMap, clamp(gUv + eps.xy, 0.0, 1.0)).g;
    float hY = texture2D(uGlyphMap, clamp(gUv + eps.yx, 0.0, 1.0)).g;

    vec3 n = normalize(vec3((hC - hX) * 28.0, (hC - hY) * 28.0, 1.0));
    // Periodic studio light band sweep across letters
    float sweepCycle = mod(t * 0.22, 1.0);
    float sweepPos = mix(-0.35, 1.35, smoothstep(0.0, 0.42, sweepCycle));
    float sweepBand = exp(-pow((gUv.x - sweepPos) * 5.2, 2.0));

    vec3 env = studioEnv(n, ptrOffset, t);
    vec3 letterCol = mix(uPalette[1] * 0.72, uPalette[1] * 1.12, env.r + sweepBand * 0.45);
    letterCol += uPalette[3] * center.b * 0.35;

    vec3 col = letterCol;
    col = applyLightBibleGrade(col, uv, center.b * mask * 0.6, length(p));
    gl_FragColor = vec4(col, mask);
    return;
  }

  // Sculpted procedural liquid chrome plate for Pack 04 / Ledger
  vec2 eps = vec2(0.005, 0.0);
  float h = chromeHeight(p + ripple * 0.025, t);
  float hx = chromeHeight(p + eps.xy, t);
  float hy = chromeHeight(p + eps.yx, t);
  vec3 n = normalize(vec3((h - hx) * 14.0, (h - hy) * 14.0, 1.0));

  vec3 col = studioEnv(n, ptrOffset, t);
  float fresnel = pow(1.0 - max(n.z, 0.0), 2.5);
  col = applyLightBibleGrade(col, uv, fresnel, length(p));
  gl_FragColor = vec4(col, 1.0);
}
`;
