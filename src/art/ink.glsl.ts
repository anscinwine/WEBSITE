import { SHARED_GLSL_HEADER } from '../core/shaderLib';

export const inkFragmentShader = /* glsl */ `
${SHARED_GLSL_HEADER}

void main() {
  vec2 uv = vUv;
  float ripple = sampleRipples(gl_FragCoord.xy / max(uResolution, vec2(1.0)));
  vec2 p = aspectUv(uv, uRect.zw);

  // Symmetry fold
  vec2 symP = mix(p, vec2(abs(p.x), p.y), uSymmetry * 0.72);
  float scale = mix(1.4, 3.8, uScale);
  float t = uTime * (0.04 + uEnergy * 0.12);

  // Pointer gentle push
  vec2 ptrOff = (uv - uPointerLocal);
  float ptrInfluence = exp(-dot(ptrOff, ptrOff) * 5.0);
  symP += ptrOff * ptrInfluence * 0.08 + ripple * 0.03;

  vec2 q = vec2(
    fbm5(symP * scale + vec2(uSeed * 9.3, t)),
    fbm5(symP * scale + vec2(5.2, 1.3 - t * 0.8))
  );

  vec2 r = vec2(
    fbm5(symP * scale + (1.4 + uWarp * 2.4) * q + vec2(1.7, 9.2 + t * 0.6)),
    fbm5(symP * scale + (1.4 + uWarp * 2.4) * q + vec2(8.3, 2.8 - t * 0.5))
  );

  float f = fbm5(symP * scale + (1.6 + uWarp * 1.8) * r);
  float densityMask = smoothstep(0.18 + (1.0 - uDensity) * 0.25, 0.82, f);

  // Paper-like darkening at dense folded seams
  float crease = smoothstep(0.42, 0.78, length(q)) * (1.0 - smoothstep(0.65, 0.95, f));
  vec3 baseDark = uPalette[0] * 1.15;
  vec3 inkIvory = mix(uPalette[1] * 0.68, uPalette[2] * 0.75, q.x * 0.45);
  vec3 col = mix(baseDark, inkIvory, densityMask * 0.65);
  col = mix(col, baseDark * 0.72, crease * 0.62 * (0.5 + uDetail * 0.5));

  float rim = smoothstep(0.58, 0.88, length(r)) * (0.4 + 0.6 * ptrInfluence);
  col = applyLightBibleGrade(col, uv, rim * 0.45, length(p));

  gl_FragColor = vec4(col, 1.0);
}
`;
