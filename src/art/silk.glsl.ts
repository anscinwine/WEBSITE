import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const silkFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

float silkSurface(vec2 p, float t) {
  vec2 symP = mix(p, vec2(abs(p.x), p.y), uSymmetry * 0.45);
  float sc = mix(1.3, 3.0, uScale);
  float w = fbm5(symP * sc + vec2(uSeed * 4.2, t * 0.12));
  float fold = sin((symP.x * 3.4 + symP.y * 1.8) * (0.8 + uWarp) + w * 4.8 - t * 0.38);
  return 0.5 + 0.5 * fold;
}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);
  float t = uTime * (0.08 + uEnergy * 0.14);

  vec2 eps = vec2(0.006, 0.0);
  float h = silkSurface(p + ripple * 0.03, t);
  float hx = silkSurface(p + eps.xy, t);
  float hy = silkSurface(p + eps.yx, t);

  vec3 n = normalize(vec3((h - hx) * 16.0, (h - hy) * 16.0, 1.0));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec2 ptrShift = (uPointerLocal - 0.5) * 0.85;
  vec3 lightDir = normalize(uKeyDir + vec3(ptrShift, 0.35));

  float diff = max(dot(n, lightDir), 0.0);
  vec3 halfVec = normalize(lightDir + viewDir);
  // Anisotropic satin sheen
  float aniso = pow(max(dot(n, halfVec), 0.0), 14.0 + uDetail * 10.0);
  float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);

  vec3 deepFold = uPalette[0] * 1.15;
  vec3 satinMid = mix(uPalette[4] * 0.44, uPalette[3] * 0.48, uWarmth);
  vec3 col = mix(deepFold, satinMid, diff * (0.65 + uContrast * 0.45));
  col += uPalette[1] * aniso * 0.58;

  col = applyLightBibleGrade(col, uv, rim * 0.85, length(p));
  gl_FragColor = vec4(col, 1.0);
}
`;
