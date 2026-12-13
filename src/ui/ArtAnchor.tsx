import { useEffect, useMemo, useRef } from 'react';
import type { ExtendedArtStyle } from '../art';
import type { ParamSet } from '../content';
import { getFallbackArtStyle } from '../core/fallback';
import { renderManager } from '../core/renderManager';

interface ArtAnchorProps {
  id: string;
  style: ExtendedArtStyle;
  params: ParamSet;
  className?: string;
  children?: React.ReactNode;
  splitX?: () => number | null;
  secondaryParams?: () => ParamSet | null;
  progress?: () => number;
  dissolve?: () => [number, number];
  wallMode?: boolean;
  lensPos?: () => [number, number];
  lensRadius?: () => number;
  glyphText?: string;
  glyphTwoLine?: boolean;
  wordDrag?: () => [number, number];
  veinLens?: () => number;
  bloomRise?: () => number;
  zOrder?: number;
  fallbackStyleKey?: 'ink' | 'glass' | 'contour' | 'chrome' | 'dust' | 'silk' | 'veins';
}

export function ArtAnchor({
  id,
  style,
  params,
  className = '',
  children,
  splitX,
  secondaryParams,
  progress,
  dissolve,
  wallMode,
  lensPos,
  lensRadius,
  glyphText,
  glyphTwoLine,
  wordDrag,
  veinLens,
  bloomRise,
  zOrder = 0,
  fallbackStyleKey,
}: ArtAnchorProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({
    splitX,
    secondaryParams,
    progress,
    dissolve,
    lensPos,
    lensRadius,
    wordDrag,
    veinLens,
    bloomRise,
  });

  callbacksRef.current = {
    splitX,
    secondaryParams,
    progress,
    dissolve,
    lensPos,
    lensRadius,
    wordDrag,
    veinLens,
    bloomRise,
  };

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const unregister = renderManager.registerAnchor({
      id,
      el,
      style,
      params,
      splitX: splitX ? () => callbacksRef.current.splitX?.() ?? null : undefined,
      secondaryParams: secondaryParams
        ? () => callbacksRef.current.secondaryParams?.() ?? null
        : undefined,
      progress: progress ? () => callbacksRef.current.progress?.() ?? 0 : undefined,
      dissolve: dissolve ? () => callbacksRef.current.dissolve?.() ?? [0, 0] : undefined,
      wallMode,
      lensPos: lensPos ? () => callbacksRef.current.lensPos?.() ?? [0.5, 0.5] : undefined,
      lensRadius: lensRadius ? () => callbacksRef.current.lensRadius?.() ?? 0 : undefined,
      glyphText,
      glyphTwoLine,
      wordDrag: wordDrag ? () => callbacksRef.current.wordDrag?.() ?? [0, 0] : undefined,
      veinLens: veinLens ? () => callbacksRef.current.veinLens?.() ?? 0 : undefined,
      bloomRise: bloomRise ? () => callbacksRef.current.bloomRise?.() ?? 0 : undefined,
      zOrder,
    });

    return unregister;
    // Register once per anchor identity; updates flow via dedicated methods and callbacksRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    renderManager.updateAnchorParams(id, params);
  }, [id, params]);

  useEffect(() => {
    renderManager.updateAnchorStyle(id, style);
  }, [id, style]);

  const fallbackCss = useMemo(
    () => getFallbackArtStyle(fallbackStyleKey ?? (style === 'wall' ? 'dust' : style), params),
    [fallbackStyleKey, style, params]
  );

  return (
    <div
      ref={elRef}
      data-art-id={id}
      data-art-style={style}
      className={`art-anchor ${className}`}
    >
      <div className="art-fallback-layer" style={fallbackCss} aria-hidden="true" />
      {children}
    </div>
  );
}
