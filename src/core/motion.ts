import type { ParamSet } from '../content';

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (6 * x - 15) + 10);
}

export function damp(a: number, b: number, lambda: number, dt: number): number {
  return a + (b - a) * (1 - Math.exp(-lambda * dt));
}

export interface SpringState {
  value: number;
  velocity: number;
}

export function stepSpring(
  state: SpringState,
  target: number,
  omega: number,
  dt: number
): SpringState {
  // Critically damped spring: never overshoots
  const exp = Math.exp(-omega * dt);
  const delta = state.value - target;
  const temp = (state.velocity + omega * delta) * dt;
  const nextVelocity = (state.velocity - omega * temp) * exp;
  const nextValue = target + (delta + temp) * exp;
  state.value = nextValue;
  state.velocity = nextVelocity;
  return state;
}

export function dampParams(
  current: ParamSet,
  target: ParamSet,
  lambda: number,
  dt: number
): ParamSet {
  const factor = 1 - Math.exp(-lambda * dt);
  const keys = Object.keys(current) as (keyof ParamSet)[];
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i];
    current[k] = current[k] + (target[k] - current[k]) * factor;
  }
  return current;
}

export function lerpParams(a: ParamSet, b: ParamSet, t: number): ParamSet {
  const s = smootherstep(t);
  return {
    seed: a.seed + (b.seed - a.seed) * s,
    scale: a.scale + (b.scale - a.scale) * s,
    warp: a.warp + (b.warp - a.warp) * s,
    contrast: a.contrast + (b.contrast - a.contrast) * s,
    detail: a.detail + (b.detail - a.detail) * s,
    rim: a.rim + (b.rim - a.rim) * s,
    haze: a.haze + (b.haze - a.haze) * s,
    focus: a.focus + (b.focus - a.focus) * s,
    grain: a.grain + (b.grain - a.grain) * s,
    warmth: a.warmth + (b.warmth - a.warmth) * s,
    energy: a.energy + (b.energy - a.energy) * s,
    symmetry: a.symmetry + (b.symmetry - a.symmetry) * s,
    density: a.density + (b.density - a.density) * s,
  };
}
