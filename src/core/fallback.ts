import type { ArtStyle, ParamSet } from '../content';

const SVG_GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E\")";

export function getFallbackArtStyle(style: ArtStyle, params: ParamSet): React.CSSProperties {
  const hueShift = Math.round((params.warmth - 0.5) * 24);
  const glowAlpha = (0.14 + params.rim * 0.22).toFixed(2);
  const hazeAlpha = (0.12 + params.haze * 0.24).toFixed(2);

  const styleGradients: Record<ArtStyle, string> = {
    ink: `radial-gradient(ellipse 70% 60% at 32% 38%, rgba(242,234,216,${glowAlpha}) 0%, rgba(26,26,31,0.72) 48%, #050507 100%)`,
    glass: `linear-gradient(${125 + hueShift}deg, rgba(179,169,201,${glowAlpha}) 0%, rgba(127,138,154,${hazeAlpha}) 42%, #08080c 100%)`,
    contour: `repeating-radial-gradient(circle at 38% 46%, rgba(185,196,174,0.12) 0px, rgba(185,196,174,0.12) 1px, transparent 1px, transparent 18px), radial-gradient(circle at 38% 46%, #14161a 0%, #050507 100%)`,
    chrome: `linear-gradient(112deg, #070709 18%, rgba(255,246,226,${glowAlpha}) 48%, rgba(127,138,154,0.18) 62%, #050507 90%)`,
    dust: `radial-gradient(circle at 28% 30%, rgba(242,234,216,${glowAlpha}) 0%, transparent 52%), radial-gradient(circle at 72% 68%, rgba(185,196,174,${hazeAlpha}) 0%, #050507 78%)`,
    silk: `radial-gradient(ellipse 85% 55% at 62% 35%, rgba(242,234,216,${glowAlpha}) 0%, rgba(42,42,48,0.45) 55%, #050507 100%)`,
    veins: `radial-gradient(circle at 50% 45%, rgba(179,169,201,${glowAlpha}) 0%, rgba(10,10,13,0.92) 60%, #050507 100%)`,
  };

  return {
    backgroundImage: `${SVG_GRAIN_DATA_URI}, ${styleGradients[style]}`,
    backgroundBlendMode: 'overlay, normal',
  };
}
