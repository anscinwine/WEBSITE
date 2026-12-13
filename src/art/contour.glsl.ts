import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const contourFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

float elevationField(vec2 p, float t) {
  vec2 symP = mix(p, vec2(abs(p.x), p.y), uSymmetry * 0.65);
  float sc = mix(1.6, 4.2, uScale);
  float n1 = fbm5(symP * sc + vec2(uSeed * 11.0, t * 0.14));
  float n2 = fbm3(symP * sc * 1.9 - vec2(t * 0.09, uSeed * 5.0));
  return mix(n1, n2, 0.35 * uWarp);
}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);
  float t = uTime * (0.06 + uEnergy * 0.14);

  vec2 eps = vec2(0.004, 0.0);
  float h = elevationField(p + ripple * 0.02, t);
  float hx = elevationField(p + eps.xy, t);
  float hy = elevationField(p + eps.yx, t);
  float slope = length(vec2(hx - h, hy - h)) / eps.x;

  // Isoline frequency scaled by density/detail
  float bands = mix(8.0, 26.0, 0.4 * uDensity + 0.6 * uDetail);
  float phase = h * bands;
  float distToLine = abs(fract(phase - 0.5) - 0.5);
  float lineWidth = clamp(0.045 + slope * 0.022, 0.035, 0.14);

  // Pointer lights and thickens nearby contour lines
  float ptrDist = length(uv - uPointerLocal);
  float ptrLight = exp(-ptrDist * ptrDist * 5.5);
  lineWidth += ptrLight * 0.05;

  float iso = smoothstep(lineWidth, lineWidth * 0.25, distToLine);
  float terrace = floor(phase) / bands;

  vec3 darkGround = uPalette[0] * 1.1;
  vec3 subtleFill = mix(darkGround, uPalette[2] * 0.16, terrace);
  vec3 lineColor = mix(uPalette[2] * 0.65, uPalette[1], 0.45 + ptrLight * 0.55);

  vec3 col = mix(subtleFill, lineColor, iso * (0.48 + uContrast * 0.45));
  col = applyLightBibleGrade(col, uv, iso * 0.5, length(p));

  gl_FragColor = vec4(col, 1.0);
}
`;
