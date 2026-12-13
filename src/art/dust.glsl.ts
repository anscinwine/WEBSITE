import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const dustFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);
  float t = uTime * (0.05 + uEnergy * 0.15);

  // Subtle volumetric light shafts from upper-left key
  float shaftAngle = dot(p - vec2(-0.35, 0.45), normalize(vec2(0.75, 0.66)));
  float shafts = pow(0.5 + 0.5 * sin(shaftAngle * 9.0 + fbm3(p * 2.0 + t * 0.1) * 2.5), 2.2);
  vec3 col = mix(uPalette[0], uPalette[2] * 0.16, shafts * (0.28 + uHaze * 0.42));

  // 3 depth-parallax layers of hashed dust bokeh cells (never a storm)
  vec2 ptrParallax = (uPointerLocal - 0.5) * 0.06;
  float accum = 0.0;
  float rimAccum = 0.0;

  for (int layer = 0; layer < 3; layer++) {
    float fl = float(layer);
    float depth = 1.0 + fl * 0.65;
    float gridScale = mix(6.0, 13.0, uDensity) * depth;
    vec2 lp = p * gridScale + ptrParallax * (3.5 - fl) + vec2(t * (0.18 + fl * 0.08), -t * 0.11) + ripple * 0.15;

    vec2 cell = floor(lp);
    vec2 f = fract(lp) - 0.5;
    vec2 rnd = hash22(cell + fl * 19.3 + uSeed * 17.0);

    if (rnd.x > 0.48 - uDensity * 0.22) {
      vec2 offset = (rnd - 0.5) * 0.62;
      float d = length(f - offset);
      float size = mix(0.04, 0.16, rnd.y) * (1.0 - fl * 0.18);
      float blur = mix(0.04, 0.14, abs(fl - 1.0) * 0.5 + (1.0 - uFocus) * 0.5);
      float dotAlpha = smoothstep(size + blur, size * 0.2, d) * (0.25 + 0.45 * rnd.y);
      accum += dotAlpha / (1.0 + fl * 0.4);
      rimAccum += smoothstep(size + blur, size * 0.4, d) * 0.25;
    }
  }

  col += mix(uPalette[1], uPalette[2], 0.35) * accum * 0.55;
  col = applyLightBibleGrade(col, uv, rimAccum, length(p));
  gl_FragColor = vec4(col, 1.0);
}
`;
