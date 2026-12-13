import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const glassFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec3 glassBackdrop(vec2 p, float t) {
  float n = fbm3(p * (2.2 + uScale * 1.6) + vec2(uSeed * 5.0, t * 0.25));
  float ridge = 1.0 - abs(n * 2.0 - 1.0);
  vec3 bg = mix(uPalette[0] * 1.2, uPalette[4] * 0.34, ridge * 0.75);
  bg += uPalette[1] * pow(ridge, 3.0) * 0.18;
  return bg;
}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);
  float t = uTime * (0.08 + uEnergy * 0.14);

  vec2 ptr = (uPointerLocal - 0.5) * vec2(uRect.z / max(uRect.w, 1.0), 1.0);
  float minD = 10.0;
  vec2 grad = vec2(0.0);
  float slabAccum = 0.0;

  // 4 rounded architectural glass slabs with slow inertia
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float ang = uSeed * 6.28 + fi * 1.15 + sin(t * 0.4 + fi) * 0.12;
    mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
    vec2 center = vec2(
      sin(fi * 2.1 + uSeed * 4.0 + t * 0.22) * 0.22,
      cos(fi * 1.7 - uSeed * 3.0 + t * 0.18) * 0.18
    ) + ptr * (0.04 * (fi + 1.0));

    vec2 lp = rot * (p - center);
    vec2 dims = vec2(0.24 - fi * 0.025, 0.14 + fi * 0.015) * mix(0.85, 1.25, uScale);
    float d = sdRoundBox(lp, dims, 0.035);
    float inside = smoothstep(0.012, -0.012, d);
    slabAccum += inside * 0.28;

    if (d < minD) {
      minD = d;
      vec2 e = vec2(0.004, 0.0);
      float dx = sdRoundBox(rot * (p + e.xy - center), dims, 0.035) - d;
      float dy = sdRoundBox(rot * (p + e.yx - center), dims, 0.035) - d;
      grad = normalize(vec2(dx, dy) + vec2(0.0001));
    }
  }

  float slabMask = smoothstep(0.02, -0.015, minD);
  vec2 refracted = p - grad * (0.065 + uWarp * 0.05) * slabMask + ripple * 0.025;
  vec3 col = glassBackdrop(refracted, t);

  // Fresnel rim + soft internal caustics
  float edgeBand = smoothstep(0.035, 0.0, abs(minD));
  float fresnel = pow(edgeBand, 1.6) * (0.55 + uRim * 0.7);
  float caustic = smoothstep(0.02, 0.0, abs(minD + 0.028)) * (0.3 + uDetail * 0.45);

  col = mix(col, col * 1.18 + uPalette[3] * 0.08, clamp(slabAccum, 0.0, 0.85));
  col += uPalette[1] * (fresnel * 0.42 + caustic * 0.22);

  col = applyLightBibleGrade(col, uv, fresnel, length(p));
  gl_FragColor = vec4(col, 1.0);
}
`;
