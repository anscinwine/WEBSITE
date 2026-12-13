import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const veinsFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

float voronoiEdge(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  vec2 mg = vec2(0.0), mr = vec2(0.0);
  float md = 8.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g + uSeed * 13.0);
      o = 0.5 + 0.42 * sin(t * 0.55 + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  }

  md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 o = hash22(n + g + uSeed * 13.0);
      o = 0.5 + 0.42 * sin(t * 0.55 + 6.2831 * o);
      vec2 r = g + o - f;
      if (dot(mr - r, mr - r) > 0.00001) {
        md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
      }
    }
  }
  return md;
}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);
  float t = uTime * (0.08 + uEnergy * 0.14);

  // Liquid press-and-hold lens distortion
  vec2 ptr = (uPointerLocal - 0.5) * vec2(uRect.z / max(uRect.w, 1.0), 1.0);
  float ptrDist = length(p - ptr);
  float lensR = 0.12 + uVeinLens * 0.34;
  float lensFalloff = smoothstep(lensR, 0.0, ptrDist);
  vec2 lensP = p - (p - ptr) * lensFalloff * (0.18 + uVeinLens * 0.36);

  vec2 vp = lensP * mix(3.0, 5.2, uScale) + vec2(fbm3(lensP * 2.0 + t * 0.1) * 0.45) + ripple * 0.08;
  float edge = voronoiEdge(vp, t);
  float ridge = 1.0 - smoothstep(0.015, 0.11, edge);

  // Bookend SDF motif rising at 90% finale visibility
  float motifDist = length(p - vec2(0.0, mix(-0.45, 0.04, uBloomRise))) - mix(0.08, 0.28, uBloomRise);
  float motifGlow = exp(-abs(motifDist) * 12.0) * uBloomRise * 0.38;

  // Soft spotlight reveals veins through refraction
  float spot = exp(-ptrDist * ptrDist * 5.2) * (0.35 + uVeinLens * 0.65);
  vec3 col = uPalette[0];
  vec3 veinCol = mix(uPalette[3] * 0.45, uPalette[1] * 0.72, spot);
  col += veinCol * ridge * (0.16 + spot * 0.65 + abs(ripple) * 0.45);
  col += uPalette[2] * motifGlow;

  col = applyLightBibleGrade(col, uv, ridge * spot, length(p));
  gl_FragColor = vec4(col, 1.0);
}
`;
