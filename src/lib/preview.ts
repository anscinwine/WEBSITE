const MASK_GLYPHS = ['▒', '░', '▓', '│', '╎', 'a', 'e', 'o', 'n', 'r', 's', 't', 'i'] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MaskedPreviewResult {
  readableText: string;
  maskedText: string;
  remainingWordCount: number;
}

/**
 * Generates deterministic masked glyph blocks preserving word lengths and spacing.
 * Never reveals or stores paid remainder text; developProgress (0..1) gently shifts
 * the readable/masked split inside the already-shipped previewText slice.
 */
export function buildMaskedPreview(
  previewText: string,
  wordLengths: number[],
  seedKey: string,
  developProgress = 0
): MaskedPreviewResult {
  const words = previewText.trim().split(/\s+/).filter(Boolean);
  // Base shows ~72% of shipped previewText (~40% of total prompt), developing up to 100% of previewText (~55% of total prompt)
  const clampedDev = Math.max(0, Math.min(1, developProgress));
  const revealFraction = 0.72 + 0.28 * clampedDev;
  const visibleWordCount = Math.max(1, Math.round(words.length * revealFraction));

  const readableWords = words.slice(0, visibleWordCount);
  const heldBackWords = words.slice(visibleWordCount);

  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = mulberry32(hash);

  const maskedSegments: string[] = [];
  const allMaskedLengths = [
    ...heldBackWords.map((w) => w.length),
    ...wordLengths,
  ];

  for (let w = 0; w < allMaskedLengths.length; w += 1) {
    const len = Math.max(2, allMaskedLengths[w]);
    let token = '';
    for (let c = 0; c < len; c += 1) {
      const r = rand();
      const idx =
        r < 0.72
          ? Math.floor(rand() * 5) // mostly block/hairline glyphs
          : 5 + Math.floor(rand() * (MASK_GLYPHS.length - 5));
      token += MASK_GLYPHS[idx];
    }
    maskedSegments.push(token);
  }

  return {
    readableText: readableWords.join(' '),
    maskedText: maskedSegments.join(' '),
    remainingWordCount: allMaskedLengths.length,
  };
}
