import type { ArtStyle } from '../content';
import { chromeFragmentShader } from './chrome.glsl';
import { contourFragmentShader } from './contour.glsl';
import { dustFragmentShader } from './dust.glsl';
import { glassFragmentShader } from './glass.glsl';
import { inkFragmentShader } from './ink.glsl';
import { silkFragmentShader } from './silk.glsl';
import { veinsFragmentShader } from './veins.glsl';
import { wallFragmentShader } from './wall.glsl';

export type ExtendedArtStyle = ArtStyle | 'wall';

const SHADER_REGISTRY: Record<ExtendedArtStyle, string> = {
  ink: inkFragmentShader,
  glass: glassFragmentShader,
  contour: contourFragmentShader,
  chrome: chromeFragmentShader,
  dust: dustFragmentShader,
  silk: silkFragmentShader,
  veins: veinsFragmentShader,
  wall: wallFragmentShader,
};

export function getArtFragmentShader(style: ArtStyle | 'wall'): string {
  return SHADER_REGISTRY[style] ?? inkFragmentShader;
}
