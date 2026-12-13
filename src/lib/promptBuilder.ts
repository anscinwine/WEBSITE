import { applyParamDelta, content, DEFAULT_PARAMS, KEYWORD_PARAM_DELTAS, type ParamSet } from '../content';

export interface PromptBlock {
  label: string;
  text: string;
}

export interface BuiltPrompt {
  subject: string;
  isEmpty: boolean;
  blocks: PromptBlock[];
  params: ParamSet;
  matchedMoods: string[];
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildPrompt(rawSubject: string, _lang = 'en'): BuiltPrompt {
  const trimmed = rawSubject.trim();
  const isEmpty = trimmed.length === 0;
  const effectiveSubject = isEmpty ? content.tryIt.examples[0] : trimmed;
  const normalized = effectiveSubject.toLowerCase();

  const h = hashString(normalized);
  const { roles, lights, lenses, compositions, formats, moods } = content.tryIt;

  const role = roles[h % roles.length];
  const light = lights[(h >>> 4) % lights.length];
  const lens = lenses[(h >>> 8) % lenses.length];
  const comp = compositions[(h >>> 12) % compositions.length];
  const format = formats[(h >>> 16) % formats.length];

  let params: ParamSet = {
    ...DEFAULT_PARAMS,
    seed: ((h % 997) / 997) * 0.9 + 0.05,
    contrast: 0.56 + ((h >>> 3) % 20) * 0.01,
    rim: 0.45 + ((h >>> 6) % 25) * 0.01,
  };

  const matchedMoods: string[] = [];
  const moodPhrases: string[] = [];

  for (const [word, entry] of Object.entries(moods)) {
    if (normalized.includes(word)) {
      matchedMoods.push(word);
      moodPhrases.push(entry.phrase);
      params = applyParamDelta(params, entry.params);
    }
  }

  for (const [kw, delta] of Object.entries(KEYWORD_PARAM_DELTAS)) {
    if (normalized.includes(kw)) {
      params = applyParamDelta(params, delta);
    }
  }

  const moodSuffix = moodPhrases.length > 0 ? `, carrying ${moodPhrases.join(' and ')}` : '';

  const blocks: PromptBlock[] = [
    { label: 'ROLE', text: `${role}.` },
    { label: 'SUBJECT', text: `${effectiveSubject}, ${comp}${moodSuffix}.` },
    { label: 'LIGHT', text: `Illuminated by ${light}.` },
    { label: 'OPTICS', text: `Captured on ${lens}.` },
    { label: 'FORMAT', text: format },
  ];

  return {
    subject: effectiveSubject,
    isEmpty,
    blocks,
    params,
    matchedMoods,
  };
}
