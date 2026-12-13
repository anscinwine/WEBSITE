export type ArtStyle = 'ink' | 'glass' | 'contour' | 'chrome' | 'dust' | 'silk' | 'veins';

export interface ParamSet {
  seed: number;
  scale: number;
  warp: number;
  contrast: number;
  detail: number;
  rim: number;
  haze: number;
  focus: number;
  grain: number;
  warmth: number;
  energy: number;
  symmetry: number;
  density: number;
}

export const DEFAULT_PARAMS: ParamSet = {
  seed: 0.37,
  scale: 0.5,
  warp: 0.45,
  contrast: 0.55,
  detail: 0.52,
  rim: 0.42,
  haze: 0.32,
  focus: 0.65,
  grain: 0.25,
  warmth: 0.55,
  energy: 0.38,
  symmetry: 0.28,
  density: 0.5,
};

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function applyParamDelta(base: ParamSet, delta?: Partial<ParamSet>): ParamSet {
  if (!delta) return { ...base };
  return {
    seed: delta.seed !== undefined ? clamp01(delta.seed) : base.seed,
    scale: clamp01(base.scale + (delta.scale ?? 0)),
    warp: clamp01(base.warp + (delta.warp ?? 0)),
    contrast: clamp01(base.contrast + (delta.contrast ?? 0)),
    detail: clamp01(base.detail + (delta.detail ?? 0)),
    rim: clamp01(base.rim + (delta.rim ?? 0)),
    haze: clamp01(base.haze + (delta.haze ?? 0)),
    focus: clamp01(base.focus + (delta.focus ?? 0)),
    grain: clamp01(base.grain + (delta.grain ?? 0)),
    warmth: clamp01(base.warmth + (delta.warmth ?? 0)),
    energy: clamp01(base.energy + (delta.energy ?? 0)),
    symmetry: clamp01(base.symmetry + (delta.symmetry ?? 0)),
    density: clamp01(base.density + (delta.density ?? 0)),
  };
}

export const KEYWORD_PARAM_DELTAS: Record<string, Partial<ParamSet>> = {
  'rim light': { rim: 0.5, warmth: -0.1 },
  backlit: { rim: 0.5, warmth: -0.1 },
  fog: { haze: 0.5, contrast: -0.1 },
  haze: { haze: 0.5, contrast: -0.1 },
  mist: { haze: 0.5, contrast: -0.1 },
  '35mm': { focus: 0.4 },
  'shallow depth of field': { focus: 0.4 },
  'wide angle': { scale: -0.3, symmetry: 0.2 },
  macro: { scale: 0.5, detail: 0.4 },
  'golden hour': { warmth: 0.5 },
  warm: { warmth: 0.5 },
  'high contrast': { contrast: 0.4 },
  minimal: { density: -0.4, detail: -0.2 },
  'film grain': { grain: 0.4 },
  symmetrical: { symmetry: 0.6 },
  'slow motion': { energy: -0.4 },
  dramatic: { contrast: 0.3, rim: 0.2, haze: 0.2 },
};

export interface PackPromptEntry {
  n: string;
  title: string;
  description: string;
  tool: string;
  params: ParamSet;
  previewText: string;
  maskedLength: number;
  wordLengths: number[];
}

export interface Pack {
  id: string;
  number: string;
  name: string;
  target: string;
  targetCategory: string;
  style: ArtStyle;
  promptCount: number;
  price: number; // minor units (USD cents)
  currency: 'USD';
  promise: string;
  tools: string[];
  version: string;
  updated: string;
  license: string;
  teaser: string;
  params: ParamSet;
  prompts: PackPromptEntry[];
  included: string[];
  checkoutUrl: string;
}

export interface ScrubberSegment {
  text: string;
  key?: string;
  note?: string;
  params?: Partial<ParamSet>;
}

export interface AnatomyLayer {
  id: string;
  number: string;
  label: string;
  sampleLine: string;
  explanation: string;
  effect: string;
  params: Partial<ParamSet>;
}

export interface FinePrintItem {
  id: string;
  code: string;
  statement: string;
  detail: string;
}

const CONTACT_EMAIL = 'atelier@promptfoundry.example';

function mailtoCheckout(subject: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

const RAW_PACKS: Pack[] = [
  {
    id: 'chiaroscuro',
    number: '01',
    name: 'CHIAROSCURO',
    target: 'Cinematic Stills',
    targetCategory: 'image',
    style: 'ink',
    promptCount: 40,
    price: 2800,
    currency: 'USD',
    promise: 'Directional camera, film stock, and light-shaping syntax for studio-grade frames.',
    tools: ['text-to-image', 'image-to-image'],
    version: '2.1',
    updated: '2026-04',
    license: 'personal + commercial',
    teaser:
      'Role: Architectural lighting director. Subject: [figure or material] held inside a narrow 35mm shaft of warm tungsten light across matte slate. Camera: [35mm / 50mm] anamorphic, f/2.0 shallow depth of field, negative space at upper right. Constraints: deep shadow separation, zero neon bloom, subtle 16mm silver-halide grain.',
    params: {
      ...DEFAULT_PARAMS,
      seed: 0.14,
      scale: 0.44,
      warp: 0.62,
      contrast: 0.78,
      detail: 0.58,
      rim: 0.68,
      haze: 0.36,
      focus: 0.72,
      grain: 0.42,
      warmth: 0.64,
      energy: 0.24,
      symmetry: 0.22,
      density: 0.48,
    },
    prompts: [
      {
        n: '01',
        title: 'Low-Key Editorial Silhouette',
        description: 'Splits a single subject against dark velvet shadow with crisp rim separation.',
        tool: 'text-to-image',
        params: { ...DEFAULT_PARAMS, seed: 0.19, contrast: 0.85, rim: 0.82, haze: 0.25, warmth: 0.58 },
        previewText:
          'Role: Fashion still-life director. Frame [subject] off-center on column three, lit by one hard 35-degree upper-left key and a cold silver rim grazing the silhouette edge.',
        maskedLength: 148,
        wordLengths: [7, 4, 8, 5, 3, 9, 6, 4, 5, 7, 3, 6, 8, 4, 5, 7, 4, 9, 6, 5, 4, 6],
      },
      {
        n: '02',
        title: 'Tungsten Haze Corridor',
        description: 'Builds volumetric depth planes through layered architectural apertures.',
        tool: 'text-to-image',
        params: { ...DEFAULT_PARAMS, seed: 0.27, haze: 0.74, scale: 0.38, warmth: 0.72, contrast: 0.62 },
        previewText:
          'Compose a deep perspective along raw travertine arches in [environment]. Introduce calibrated atmospheric haze that separates foreground column, mid-ground [focal subject], and recessed portal.',
        maskedLength: 164,
        wordLengths: [6, 5, 9, 4, 7, 5, 3, 8, 6, 4, 5, 9, 7, 3, 6, 5, 8, 4, 7, 5, 6, 4, 7],
      },
      {
        n: '03',
        title: 'Macro Surface Patina',
        description: 'Extracts tactile grain on brushed metal, stone, and woven textile at close focus.',
        tool: 'text-to-image',
        params: { ...DEFAULT_PARAMS, seed: 0.33, scale: 0.84, detail: 0.88, focus: 0.85, rim: 0.45 },
        previewText:
          'Macro 90mm study of [material surface] under grazing raking light at 12 degrees. Hold micro-scratches, weave tension, and specular falloff within a razor-thin focal plane.',
        maskedLength: 132,
        wordLengths: [8, 4, 6, 5, 7, 3, 9, 4, 6, 8, 5, 4, 7, 6, 3, 8, 5, 4, 7],
      },
      {
        n: '04',
        title: 'Rain-Slicked Nocturne',
        description: 'Controls specular wet reflections without synthetic color clipping.',
        tool: 'text-to-image',
        params: { ...DEFAULT_PARAMS, seed: 0.41, contrast: 0.76, warmth: 0.35, rim: 0.7, grain: 0.5 },
        previewText:
          'Night exterior in [city district] moments after rainfall. Restrict palette to wet basalt, warm sodium practicals, and muted slate reflections across [foreground surface].',
        maskedLength: 150,
        wordLengths: [5, 7, 4, 8, 6, 3, 5, 7, 9, 4, 6, 5, 8, 3, 6, 7, 4, 5, 8, 4, 6],
      },
      {
        n: '05',
        title: 'Negative Space Title Frame',
        description: 'Leaves deliberate dark breathing room for editorial typography and mastheads.',
        tool: 'text-to-image',
        params: { ...DEFAULT_PARAMS, seed: 0.48, density: 0.22, symmetry: 0.3, contrast: 0.68 },
        previewText:
          'Anchor [hero object] inside the lower-left quadrant occupying thirty percent of frame area. Keep upper and right planes quiet matte shadow for headline legibility.',
        maskedLength: 126,
        wordLengths: [6, 5, 8, 4, 7, 3, 6, 5, 9, 4, 6, 7, 4, 5, 8, 3, 6, 5],
      },
      {
        n: '06',
        title: 'Monochrome Silver Gelatin',
        description: 'Models tonal curves, deep blacks, and midtone skin/stone separation.',
        tool: 'text-to-image',
        params: { ...DEFAULT_PARAMS, seed: 0.55, contrast: 0.9, grain: 0.62, warmth: 0.48, detail: 0.66 },
        previewText:
          'Toned black-and-white plate of [portrait or monument] printed on warm fiber stock. Preserve detail inside Zone III shadows while holding highlights below paper-white.',
        maskedLength: 140,
        wordLengths: [7, 5, 6, 4, 8, 3, 7, 5, 6, 9, 4, 5, 7, 3, 8, 6, 4, 7, 5],
      },
    ],
    included: ['40 modular frame blueprints', 'Lens & lighting variable glossary', 'Negative-constraint matrix', 'Free updates for 12 months'],
    checkoutUrl: mailtoCheckout('Order Inquiry: Pack 01 — CHIAROSCURO ($28)'),
  },
  {
    id: 'kinetic-reel',
    number: '02',
    name: 'KINETIC REEL',
    target: 'Motion Boards',
    targetCategory: 'video',
    style: 'glass',
    promptCount: 36,
    price: 3400,
    currency: 'USD',
    promise: 'Time-coded camera trajectories, settle physics, and continuity beats for video generation.',
    tools: ['text-to-video', 'image-to-video'],
    version: '1.4',
    updated: '2026-05',
    license: 'personal + commercial',
    teaser:
      'Camera motion: slow 4-second dolly push from wide architectural threshold toward [glass vessel]. Subject motion: subtle condensation drift only; background remains anchored. Pacing: ease-in, linear middle, damped settle at frame 96. Guardrail: preserve rigid straight verticals.',
    params: {
      ...DEFAULT_PARAMS,
      seed: 0.28,
      scale: 0.58,
      warp: 0.34,
      contrast: 0.62,
      detail: 0.64,
      rim: 0.74,
      haze: 0.24,
      focus: 0.78,
      grain: 0.18,
      warmth: 0.46,
      energy: 0.28,
      symmetry: 0.44,
      density: 0.46,
    },
    prompts: [
      {
        n: '01',
        title: 'Damped Dolly Push-In',
        description: 'Eliminates jittery zooms by pairing lens focal lock with track deceleration.',
        tool: 'text-to-video',
        params: { ...DEFAULT_PARAMS, seed: 0.31, energy: 0.2, focus: 0.82, rim: 0.7 },
        previewText:
          'Track forward along a level floor toward [subject] over five seconds on a locked 40mm prime. Decelerate smoothly during final thirty frames until motion settles.',
        maskedLength: 158,
        wordLengths: [6, 5, 8, 4, 7, 6, 3, 9, 5, 4, 7, 6, 8, 4, 5, 6, 7, 4, 8, 5, 6],
      },
      {
        n: '02',
        title: 'Parallax Reveal Behind Pillar',
        description: 'Coordinates foreground occlusion wipe with subject turn for seamless cuts.',
        tool: 'image-to-video',
        params: { ...DEFAULT_PARAMS, seed: 0.39, scale: 0.48, haze: 0.4, energy: 0.35 },
        previewText:
          'Lateral truck left past an out-of-focus dark monolith in foreground. As frame clears [subject], hold natural eye line and subtle fabric drape.',
        maskedLength: 142,
        wordLengths: [5, 7, 4, 8, 6, 5, 3, 7, 6, 8, 4, 5, 7, 4, 6, 9, 5, 4, 6],
      },
      {
        n: '03',
        title: 'Liquid Refraction Orbit',
        description: 'Controls caustics and glass dispersion during a 30-degree arc pass.',
        tool: 'text-to-video',
        params: { ...DEFAULT_PARAMS, seed: 0.45, rim: 0.86, detail: 0.72, warmth: 0.4 },
        previewText:
          'Orbital arc twenty-five degrees around [sculpted glass object] resting on matte charcoal stone. Keep background dark while specular caustic bands glide across bevels.',
        maskedLength: 146,
        wordLengths: [7, 5, 6, 8, 4, 7, 3, 6, 9, 5, 4, 7, 6, 4, 8, 5, 7, 4, 6],
      },
      {
        n: '04',
        title: 'Whip-Pan Transition Beat',
        description: 'Encodes directional motion blur vectors for clean multi-shot stitching.',
        tool: 'text-to-video',
        params: { ...DEFAULT_PARAMS, seed: 0.52, energy: 0.78, warp: 0.6, contrast: 0.7 },
        previewText:
          'Hold static composition of [scene A] for two seconds, then accelerate horizontal pan right with 180-degree shutter blur resolving onto [scene B] axis.',
        maskedLength: 138,
        wordLengths: [6, 4, 7, 5, 8, 3, 6, 5, 9, 4, 7, 6, 4, 8, 5, 6, 7, 4],
      },
      {
        n: '05',
        title: 'Rack Focus Dialogue Pair',
        description: 'Shifts optical focal plane cleanly between near silhouette and distant figure.',
        tool: 'image-to-video',
        params: { ...DEFAULT_PARAMS, seed: 0.61, focus: 0.92, haze: 0.32, warmth: 0.58 },
        previewText:
          'Locked tripod 85mm frame. Begin sharp on [foreground detail] while [background subject] remains soft bokeh; pull focus cleanly across 1.2 seconds on beat two.',
        maskedLength: 152,
        wordLengths: [7, 4, 6, 8, 5, 3, 7, 6, 4, 9, 5, 7, 4, 6, 8, 3, 5, 7, 4, 6],
      },
      {
        n: '06',
        title: 'Seamless Ambient Loop',
        description: 'Locks start and end wave phases for background plates and exhibition walls.',
        tool: 'text-to-video',
        params: { ...DEFAULT_PARAMS, seed: 0.67, energy: 0.22, symmetry: 0.5, haze: 0.45 },
        previewText:
          'Fixed overhead camera above [draped silk or water]. Maintain cyclical micro-ripple velocity with zero camera drift so first and final frames match cleanly.',
        maskedLength: 134,
        wordLengths: [5, 8, 4, 6, 7, 3, 5, 9, 4, 6, 7, 5, 4, 8, 6, 3, 7, 5],
      },
    ],
    included: ['36 shot-sheet templates', 'Shutter & fps timing guide', 'Start/end frame anchor checklist', 'Free updates for 12 months'],
    checkoutUrl: mailtoCheckout('Order Inquiry: Pack 02 — KINETIC REEL ($34)'),
  },
  {
    id: 'editorial-voice',
    number: '03',
    name: 'EDITORIAL VOICE',
    target: 'Long-Form & Copy',
    targetCategory: 'writing',
    style: 'contour',
    promptCount: 48,
    price: 2400,
    currency: 'USD',
    promise: 'Rhythm constraints, anti-cliche rubrics, and structural outlines for essays and brand prose.',
    tools: ['long-form writing', 'editing'],
    version: '3.0',
    updated: '2026-05',
    license: 'personal + commercial',
    teaser:
      'Role: Senior print features editor. Task: Rewrite [draft] using concrete nouns and active verbs. Constraints: ban marketing superlatives, cap sentences at 22 words, open with a physical detail, end with an earned quiet turn. Format: clean prose followed by 3 line-edit notes.',
    params: {
      ...DEFAULT_PARAMS,
      seed: 0.49,
      scale: 0.46,
      warp: 0.48,
      contrast: 0.58,
      detail: 0.76,
      rim: 0.36,
      haze: 0.18,
      focus: 0.7,
      grain: 0.22,
      warmth: 0.52,
      energy: 0.2,
      symmetry: 0.34,
      density: 0.62,
    },
    prompts: [
      {
        n: '01',
        title: 'Anti-Hype Manifesto',
        description: 'Strips generic superlatives and builds persuasive authority from specific craft.',
        tool: 'long-form writing',
        params: { ...DEFAULT_PARAMS, seed: 0.51, detail: 0.8, contrast: 0.66, symmetry: 0.42 },
        previewText:
          'Act as an editorial director for [brand or studio]. Draft a 400-word position statement grounded in [three material facts], banning adjectives that lack measurable proof.',
        maskedLength: 162,
        wordLengths: [6, 5, 8, 4, 7, 3, 9, 5, 6, 4, 7, 8, 3, 5, 6, 7, 4, 8, 5, 6, 4, 7],
      },
      {
        n: '02',
        title: 'Cadence & Sentence Surgery',
        description: 'Re-scores monotonous AI paragraph cadence into varied short-long-short rhythm.',
        tool: 'editing',
        params: { ...DEFAULT_PARAMS, seed: 0.57, warp: 0.54, detail: 0.72, energy: 0.3 },
        previewText:
          'Analyze [pasted draft] strictly for syntactic monotony. Rewrite paragraph by paragraph alternating crisp 6-word declarative beats with complex subordinate clauses.',
        maskedLength: 144,
        wordLengths: [7, 4, 8, 5, 6, 3, 9, 4, 7, 5, 6, 8, 4, 5, 7, 3, 6, 8, 5],
      },
      {
        n: '03',
        title: 'Case Study Without Buzzwords',
        description: 'Structures problem, trade-off, and verifiable result as documentary narrative.',
        tool: 'long-form writing',
        params: { ...DEFAULT_PARAMS, seed: 0.63, contrast: 0.55, density: 0.58, warmth: 0.5 },
        previewText:
          'Transform raw project notes [notes] into a three-act design monograph entry: initial constraint, rejected path, and measured outcome in plain understated prose.',
        maskedLength: 154,
        wordLengths: [6, 7, 4, 8, 5, 3, 6, 9, 4, 7, 5, 6, 8, 3, 5, 7, 4, 6, 8, 4],
      },
      {
        n: '04',
        title: 'Launch Page Microcopy Audit',
        description: 'Compresses sprawling UI explanations into crisp scannable headlines and labels.',
        tool: 'editing',
        params: { ...DEFAULT_PARAMS, seed: 0.69, density: 0.3, contrast: 0.7, detail: 0.62 },
        previewText:
          'Review [interface copy table]. Cut word count by forty-five percent while preserving exact meaning, pairing each headline with one verb-led action label.',
        maskedLength: 136,
        wordLengths: [5, 7, 4, 6, 8, 3, 7, 5, 4, 9, 6, 5, 7, 3, 6, 8, 4, 5],
      },
      {
        n: '05',
        title: 'Founder Letter Tone Calibrator',
        description: 'Extracts a writer’s real voice from 3 sample paragraphs before drafting.',
        tool: 'long-form writing',
        params: { ...DEFAULT_PARAMS, seed: 0.74, warmth: 0.66, haze: 0.2, detail: 0.74 },
        previewText:
          'First infer lexical habits, punctuation preference, and emotional restraint from [3 writing samples]. Only after outputting the style profile, draft [new letter].',
        maskedLength: 148,
        wordLengths: [6, 5, 7, 4, 8, 3, 6, 5, 9, 4, 7, 6, 3, 8, 5, 4, 7, 6, 5],
      },
      {
        n: '06',
        title: 'Socratic Red-Team Reader',
        description: 'Finds logical leaps, weak transitions, and unverified claims before publication.',
        tool: 'editing',
        params: { ...DEFAULT_PARAMS, seed: 0.79, contrast: 0.78, rim: 0.5, scale: 0.52 },
        previewText:
          'Read [argument] as a skeptical domain peer. List the five weakest assumptions, quote the exact sentence of each, and propose a tighter structural bridge.',
        maskedLength: 140,
        wordLengths: [5, 8, 4, 6, 7, 3, 9, 5, 4, 7, 6, 8, 3, 5, 6, 7, 4, 6, 5],
      },
    ],
    included: ['48 structured writing prompts', 'Banned-phrase blacklist', 'Voice extraction worksheet', 'Free updates for 12 months'],
    checkoutUrl: mailtoCheckout('Order Inquiry: Pack 03 — EDITORIAL VOICE ($24)'),
  },
  {
    id: 'strict-audit',
    number: '04',
    name: 'STRICT AUDIT',
    target: 'Architecture & Review',
    targetCategory: 'code',
    style: 'chrome',
    promptCount: 32,
    price: 3200,
    currency: 'USD',
    promise: 'Adversarial code review, invariant extraction, and zero-regression refactor specifications.',
    tools: ['code review', 'architecture'],
    version: '1.8',
    updated: '2026-05',
    license: 'personal + commercial',
    teaser:
      'Role: Principal systems reviewer. Input: [diff or module]. Task: Surface race conditions, silent error swallowing, and O(N^2) loops before any style remarks. Output: severity-ranked table with file/line anchor, failure scenario, and minimal patch.',
    params: {
      ...DEFAULT_PARAMS,
      seed: 0.64,
      scale: 0.5,
      warp: 0.28,
      contrast: 0.82,
      detail: 0.7,
      rim: 0.85,
      haze: 0.16,
      focus: 0.88,
      grain: 0.14,
      warmth: 0.34,
      energy: 0.32,
      symmetry: 0.65,
      density: 0.52,
    },
    prompts: [
      {
        n: '01',
        title: 'Concurrency & Race Auditor',
        description: 'Hunts out-of-order async mutations, stale closures, and missing abort signals.',
        tool: 'code review',
        params: { ...DEFAULT_PARAMS, seed: 0.68, rim: 0.9, contrast: 0.86, warmth: 0.3 },
        previewText:
          'Inspect [async module] for non-atomic state updates, stale request overwrites, and uncleaned listeners. Trace interleaving order step by step before proposing fixes.',
        maskedLength: 166,
        wordLengths: [7, 5, 8, 4, 6, 9, 3, 7, 5, 6, 4, 8, 7, 3, 5, 9, 6, 4, 7, 5, 6, 4],
      },
      {
        n: '02',
        title: 'Boundary & Contract Refactor',
        description: 'Splits tangled God-components into pure domain functions and thin adapters.',
        tool: 'architecture',
        params: { ...DEFAULT_PARAMS, seed: 0.72, symmetry: 0.78, scale: 0.45, detail: 0.68 },
        previewText:
          'Given [component or service], extract pure state transitions into a side-effect-free module with explicit TypeScript contracts and zero behavior drift.',
        maskedLength: 150,
        wordLengths: [6, 5, 8, 4, 7, 6, 3, 9, 5, 4, 7, 8, 3, 6, 5, 7, 4, 6, 8, 5],
      },
      {
        n: '03',
        title: 'Property & Edge-Case Test Spec',
        description: 'Derives boundary assertions, overflow checks, and malformed-input fixtures.',
        tool: 'code review',
        params: { ...DEFAULT_PARAMS, seed: 0.77, detail: 0.82, focus: 0.9, energy: 0.25 },
        previewText:
          'Generate deterministic unit test cases for [function signature] covering empty inputs, boundary integers, Unicode normalization, and idempotency invariants.',
        maskedLength: 138,
        wordLengths: [8, 5, 6, 4, 7, 9, 3, 6, 5, 8, 4, 7, 6, 3, 5, 8, 4, 6],
      },
      {
        n: '04',
        title: 'SQL Query & Index Forensics',
        description: 'Spots N+1 loops, missing composite indexes, and lock-escalation hazards.',
        tool: 'architecture',
        params: { ...DEFAULT_PARAMS, seed: 0.83, contrast: 0.8, warp: 0.2, rim: 0.72 },
        previewText:
          'Examine [schema + query plan]. Identify sequential scans under [expected row volume], propose covering composite indexes, and flag unsafe migration locks.',
        maskedLength: 146,
        wordLengths: [6, 7, 4, 8, 5, 3, 9, 6, 4, 7, 5, 8, 3, 6, 7, 4, 5, 8, 5],
      },
      {
        n: '05',
        title: 'Security Threat Surface Pass',
        description: 'Audits auth checks, SSRF paths, template injection, and secret leakage.',
        tool: 'code review',
        params: { ...DEFAULT_PARAMS, seed: 0.88, contrast: 0.92, rim: 0.88, warmth: 0.28 },
        previewText:
          'Perform an untrusted-input trace across [route handler]. Verify authorization enforcement on every resource ID, parameterized queries, and response scrubbing.',
        maskedLength: 152,
        wordLengths: [7, 5, 8, 4, 6, 9, 3, 5, 7, 6, 4, 8, 5, 3, 7, 6, 8, 4, 5, 6],
      },
      {
        n: '06',
        title: 'Minimal Diff Migration Plan',
        description: 'Breaks risky rewrites into reversible, shippable PR stages with rollback steps.',
        tool: 'architecture',
        params: { ...DEFAULT_PARAMS, seed: 0.93, symmetry: 0.72, haze: 0.22, energy: 0.2 },
        previewText:
          'Plan a zero-downtime migration from [legacy interface] to [target contract] across three small pull requests, specifying feature flags and verification probes.',
        maskedLength: 142,
        wordLengths: [5, 8, 4, 6, 7, 3, 9, 5, 4, 7, 6, 8, 3, 5, 7, 4, 6, 8, 4],
      },
    ],
    included: ['32 engineering audit specs', 'Severity rubric & diff format', 'Test-invariant checklist', 'Free updates for 12 months'],
    checkoutUrl: mailtoCheckout('Order Inquiry: Pack 04 — STRICT AUDIT ($32)'),
  },
  {
    id: 'volumetric-worlds',
    number: '05',
    name: 'VOLUMETRIC WORLDS',
    target: '3D & Spatial Concept',
    targetCategory: '3D / concept',
    style: 'dust',
    promptCount: 28,
    price: 3800,
    currency: 'USD',
    promise: 'Orthographic materials, architectural light rigs, and PBR-accurate spatial lookdev briefs.',
    tools: ['3D concept', 'lookdev', 'text-to-image'],
    version: '1.2',
    updated: '2026-05',
    license: 'personal + commercial',
    teaser:
      'Spatial brief: [brutalist pavilion or artifact] rendered as an architectural lookdev study. Lighting: single 35-degree warm directional sun casting soft crisp shadows plus cool north sky fill. Materials: calibrated roughness delta between honed limestone and brushed bronze.',
    params: {
      ...DEFAULT_PARAMS,
      seed: 0.81,
      scale: 0.62,
      warp: 0.4,
      contrast: 0.66,
      detail: 0.72,
      rim: 0.56,
      haze: 0.52,
      focus: 0.68,
      grain: 0.28,
      warmth: 0.6,
      energy: 0.34,
      symmetry: 0.38,
      density: 0.58,
    },
    prompts: [
      {
        n: '01',
        title: 'Seamless PBR Material Tile',
        description: 'Generates flat orthographic albedo references free of perspective distortion.',
        tool: '3D concept',
        params: { ...DEFAULT_PARAMS, seed: 0.84, symmetry: 0.8, scale: 0.72, detail: 0.86 },
        previewText:
          'Strictly orthographic top-down seamless material tile of [weathered basalt / oxidized brass]. Flat diffused lighting with zero perspective convergence or frame borders.',
        maskedLength: 146,
        wordLengths: [7, 5, 8, 4, 6, 9, 3, 7, 5, 4, 8, 6, 3, 5, 7, 6, 4, 8, 5],
      },
      {
        n: '02',
        title: 'Three-Scale Silhouette Study',
        description: 'Separates primary mass, secondary assemblies, and fine mechanical trim.',
        tool: 'lookdev',
        params: { ...DEFAULT_PARAMS, seed: 0.89, contrast: 0.74, rim: 0.68, scale: 0.48 },
        previewText:
          'Industrial concept sheet of [vessel or instrument] at three-quarter elevation. Enforce clear hierarchy across hull mass, articulated joints, and micro-fastener accents.',
        maskedLength: 154,
        wordLengths: [6, 8, 4, 7, 5, 3, 9, 6, 4, 5, 8, 7, 3, 6, 5, 7, 4, 8, 5, 6],
      },
      {
        n: '03',
        title: 'Atmospheric Depth Layering',
        description: 'Calibrates foreground dust motes, midground relief, and horizon fog density.',
        tool: '3D concept',
        params: { ...DEFAULT_PARAMS, seed: 0.92, haze: 0.82, warmth: 0.58, density: 0.64 },
        previewText:
          'Interior sanctuary of [monolithic hall] pierced by two upper clerestory shafts. Suspend subtle dust motes in illuminated volume while distant columns dissolve into haze.',
        maskedLength: 158,
        wordLengths: [7, 4, 8, 5, 6, 3, 9, 4, 7, 5, 8, 6, 3, 5, 7, 4, 6, 8, 5, 7, 4],
      },
      {
        n: '04',
        title: 'Anisotropic Metal Lookdev Ball',
        description: 'Tests brushed specular response under controlled studio softbox reflection.',
        tool: 'lookdev',
        params: { ...DEFAULT_PARAMS, seed: 0.95, rim: 0.82, detail: 0.78, warmth: 0.42 },
        previewText:
          'Studio turntable study of [sculpted titanium housing] on neutral dark travertine. Show elongated brushed anisotropic highlight from overhead strip softbox.',
        maskedLength: 136,
        wordLengths: [6, 5, 8, 4, 7, 3, 6, 9, 5, 4, 7, 6, 8, 3, 5, 7, 4, 6],
      },
      {
        n: '05',
        title: 'Sectional Cutaway Diagram',
        description: 'Exposes internal layering and joinery without losing sculptural weight.',
        tool: '3D concept',
        params: { ...DEFAULT_PARAMS, seed: 0.11, symmetry: 0.6, focus: 0.85, contrast: 0.7 },
        previewText:
          'Architectural axonometric cutaway of [kinetic mechanism or chamber]. Tint sliced cross-sections warm graphite while interior surfaces receive soft bounce illumination.',
        maskedLength: 148,
        wordLengths: [8, 5, 7, 4, 6, 9, 3, 5, 7, 6, 4, 8, 5, 3, 7, 6, 4, 8, 5],
      },
      {
        n: '06',
        title: 'Twilight Exterior Grounding',
        description: 'Anchors architectural renders with natural contact shadow and cool sky fill.',
        tool: 'lookdev',
        params: { ...DEFAULT_PARAMS, seed: 0.17, haze: 0.55, warmth: 0.36, rim: 0.62 },
        previewText:
          'Blue-hour exterior of [cantilevered structure] anchored cleanly onto wet gravel plinth. Pair cool ambient sky dome with low warm interior window spill.',
        maskedLength: 142,
        wordLengths: [6, 7, 4, 8, 5, 3, 9, 4, 6, 7, 5, 4, 8, 6, 3, 7, 5, 6, 4],
      },
    ],
    included: ['28 spatial & material briefs', 'PBR roughness & IOR cheat-sheet', '3-point rig templates', 'Free updates for 12 months'],
    checkoutUrl: mailtoCheckout('Order Inquiry: Pack 05 — VOLUMETRIC WORLDS ($38)'),
  },
];

const totalPrompts = RAW_PACKS.reduce((sum, p) => sum + p.promptCount, 0);
const distinctTools = Array.from(new Set(RAW_PACKS.map((p) => p.targetCategory)));

export const content = {
  store: {
    name: 'PROMPT FOUNDRY',
    locked: {
      headline: 'PROMPT FOUNDRY',
      subtitles: [
        'Engineered language that bends light, framing, and structure.',
        'Five field-tested prompt packs built for creators who direct rather than guess.',
      ],
    },
    contactEmail: CONTACT_EMAIL,
    year: 2026,
  },
  languages: ['en'] as const,
  locales: {
    en: {
      nav: {
        packs: 'Packs',
        method: 'Method',
        tryIt: 'Try',
        finePrint: 'Fine print',
      },
      ui: {
        scrollCue: 'Scroll to inspect',
        openPack: 'Open',
        buyAction: 'Buy',
        holdHint: 'Hold row to develop preview',
        copied: 'Copied',
        selectPromptHelp: 'Press Ctrl/⌘+C',
        allPacksLabel: 'All packs',
        checkoutAction: 'Proceed to checkout',
        close: 'Close',
      },
    },
  },
  heroStream: [
    { text: 'cinematic low-angle, 35mm', params: { scale: -0.1, focus: 0.35, contrast: 0.15 } },
    { text: 'rim light', params: { rim: 0.5, warmth: -0.1 } },
    { text: 'volumetric fog', params: { haze: 0.5, contrast: -0.1 } },
    { text: 'golden hour', params: { warmth: 0.5 } },
    { text: 'high contrast', params: { contrast: 0.4 } },
    { text: 'macro', params: { scale: 0.45, detail: 0.4 } },
    { text: 'symmetrical', params: { symmetry: 0.6 } },
    { text: 'film grain', params: { grain: 0.4 } },
    { text: 'slow motion', params: { energy: -0.35 } },
    { text: 'dramatic', params: { contrast: 0.3, rim: 0.2, haze: 0.2 } },
  ],
  counters: {
    prompts: totalPrompts,
    packs: RAW_PACKS.length,
    tools: distinctTools.length,
    formats: 3, // Markdown, JSON, PDF
  },
  scrubber: {
    vague: 'a solitary monument in a quiet hall',
    vagueNote: 'no light direction, no lens focal plane, no atmosphere',
    vagueParams: {
      ...DEFAULT_PARAMS,
      seed: 0.22,
      scale: 0.56,
      warp: 0.08,
      contrast: 0.16,
      detail: 0.15,
      rim: 0.02,
      haze: 0.05,
      focus: 0.2,
      grain: 0.06,
      warmth: 0.42,
      energy: 0.12,
      symmetry: 0.1,
      density: 0.2,
    } as ParamSet,
    pro: [
      { text: 'Architectural lookdev study of a solitary basalt monolith, ' },
      {
        text: '35mm',
        key: '35mm',
        note: '35mm: anchors perspective compression and separates foreground plane from background.',
        params: { focus: 0.35, scale: -0.05 },
      },
      { text: ' anamorphic lens, carved out of darkness by a ' },
      {
        text: 'rim light',
        key: 'rim light',
        note: 'rim light: traces a crisp specular edge along silhouette boundaries.',
        params: { rim: 0.5, warmth: -0.1 },
      },
      { text: ' behind-right, suspended in layered ' },
      {
        text: 'volumetric fog',
        key: 'fog',
        note: 'volumetric fog: creates measurable depth steps between near and far planes.',
        params: { haze: 0.5, contrast: -0.1 },
      },
      { text: ', finished with ' },
      {
        text: 'high contrast',
        key: 'high contrast',
        note: 'high contrast: deepens shadow density while preserving cream highlights.',
        params: { contrast: 0.4 },
      },
      { text: ' and subtle ' },
      {
        text: 'film grain',
        key: 'film grain',
        note: 'film grain: replaces digital smoothness with organic tonal texture.',
        params: { grain: 0.4 },
      },
      { text: '.' },
    ] as ScrubberSegment[],
    proParams: {
      ...DEFAULT_PARAMS,
      seed: 0.22,
      scale: 0.46,
      warp: 0.68,
      contrast: 0.86,
      detail: 0.82,
      rim: 0.92,
      haze: 0.58,
      focus: 0.88,
      grain: 0.48,
      warmth: 0.62,
      energy: 0.34,
      symmetry: 0.4,
      density: 0.72,
    } as ParamSet,
  },
  packs: RAW_PACKS,
  bundle: {
    price: 11000, // $110.00
    currency: 'USD' as const,
    url: mailtoCheckout('Order Inquiry: Complete Five-Pack Foundry Bundle ($110)'),
  },
  wall: {
    statements: [
      `${RAW_PACKS.length} packs`,
      `${totalPrompts} prompts`,
      `${distinctTools.length} tool disciplines`,
    ],
    snippets: [
      '35-degree upper-left tungsten key across honed travertine',
      '180-degree shutter blur resolving onto symmetrical axis',
      'ban superlatives; anchor claims in three material facts',
      'trace async interleaving before proposing minimal diff',
      'orthographic top-down albedo, zero perspective convergence',
      'f/2.0 shallow depth of field, negative space upper right',
      'cold silver rim light grazing matte basalt edge',
      'alternate 6-word declarative beats with subordinate clauses',
      'calibrated roughness delta between brushed bronze and stone',
      'decelerate dolly push across final thirty frames to settle',
      'Zone III shadow detail held below paper-white highlight',
      'separate foreground silhouette from recessed portal with haze',
      'verify authorization on every resource ID before DB read',
      'extract lexical cadence from three authentic voice samples',
      'three-quarter elevation showing hull mass and articulated joints',
      'cyclical micro-ripple velocity with locked tripod horizon',
      'raking grazing light at 12 degrees across woven texture',
      'strictly non-atomic state race audit with line anchors',
      'two upper clerestory light shafts piercing monolithic hall',
      'wet basalt street reflecting muted sodium practicals only',
      'rack focus across 1.2 seconds between near edge and figure',
      'compress interface labels by 45% with verb-led actions',
      'composite index review against expected table growth',
      'studio strip softbox elongated across curved titanium housing',
      'lateral truck past dark monolith revealing anchored gaze',
      'documentary three-act narrative: constraint, rejection, result',
      'untrusted input trace guarding against template injection',
      'axonometric cross-section tinted warm graphite with bounce fill',
      '16mm silver-halide grain over restrained monochrome tonal curve',
      'zero-downtime three-stage migration with reversible flags',
      'blue-hour exterior grounded on wet gravel plinth',
      'skeptical peer red-team pass isolating five weak assumptions',
    ],
  },
  anatomy: [
    {
      id: 'role',
      number: '01',
      label: 'Role',
      sampleLine: 'Role: Architectural lighting director & lookdev supervisor',
      explanation: 'Sets vocabulary precision and eliminates generic consumer phrasing.',
      effect: 'Tightens structural symmetry and raises surface detail.',
      params: { symmetry: 0.2, detail: 0.25 },
    },
    {
      id: 'context',
      number: '02',
      label: 'Context',
      sampleLine: 'Context: Nocturnal limestone gallery, two stories tall, damp stone floor',
      explanation: 'Establishes physical scale, material palette, and ambient bounce.',
      effect: 'Warms the midtones and introduces atmospheric haze.',
      params: { haze: 0.35, warmth: 0.2 },
    },
    {
      id: 'task',
      number: '03',
      label: 'Task',
      sampleLine: 'Task: Frame [subject] off-center on column three beneath a narrow light shaft',
      explanation: 'Assigns spatial placement and visual hierarchy instead of vague intent.',
      effect: 'Shifts scale and drives directional light contrast.',
      params: { contrast: 0.3, scale: 0.15 },
    },
    {
      id: 'constraints',
      number: '04',
      label: 'Constraints',
      sampleLine: 'Constraints: Zero neon bloom, hold shadow detail, crisp rim separation',
      explanation: 'Closes failure modes before generation by forbidding unwanted artifacts.',
      effect: 'Amplifies rim edge lighting and sharpens optical focus.',
      params: { rim: 0.45, focus: 0.25 },
    },
    {
      id: 'format',
      number: '05',
      label: 'Format',
      sampleLine: 'Format: 35mm anamorphic plate, f/2.0 falloff, subtle 16mm silver grain',
      explanation: 'Locks lens physics, aspect cadence, and output surface texture.',
      effect: 'Adds subtle film grain and calms surface motion.',
      params: { grain: 0.35, energy: -0.15 },
    },
    {
      id: 'examples',
      number: '06',
      label: 'Examples',
      sampleLine: 'Examples: [worked variable bindings + negative boundary reference]',
      explanation: 'Anchors edge cases with concrete worked references rather than abstractions.',
      effect: 'Synthesizes balanced contrast, depth, and tonal warmth.',
      params: { contrast: 0.2, rim: 0.2, haze: 0.15, warmth: 0.15 },
    },
  ] as AnatomyLayer[],
  tryIt: {
    roles: [
      'Architectural lighting director',
      'Senior film colorist',
      'Industrial lookdev supervisor',
      'Documentary still photographer',
      'Editorial art director',
    ],
    lights: [
      'a single 35-degree upper-left tungsten key and cold silver rim light',
      'grazing morning raking light cutting across volumetric haze',
      'soft overhead strip softbox with deep ambient shadow falloff',
      'low golden hour side illumination against muted slate fill',
      'restrained chiaroscuro practicals with clean specular separation',
    ],
    lenses: [
      '35mm anamorphic prime at f/2.0 with shallow depth of field',
      '50mm medium-format plate holding razor-sharp surface texture',
      '85mm portrait telephoto with calm out-of-focus background compression',
      '28mm architectural wide angle preserving strict vertical lines',
      '90mm macro lens isolating micro-relief and surface grain',
    ],
    compositions: [
      'anchored off-center along column three with generous dark breathing room',
      'symmetrical foreground framing receding into calibrated depth planes',
      'low-angle monumental perspective bleeding past the right frame edge',
      'quiet asymmetric balance between dense material mass and matte void',
    ],
    formats: [
      'Subtle 16mm film grain, zero neon bloom, highlights held below paper-white.',
      'Calibrated tonal curve, crisp material separation, clean editorial negative space.',
      'Matte shadow depth, restrained saturation, tactile surface micro-contrast.',
      'Natural optical vignetting, authentic specular falloff, zero synthetic gloss.',
    ],
    moods: {
      dark: { phrase: 'deep obsidian shadow density', params: { contrast: 0.25, warmth: -0.15, haze: 0.1 } },
      soft: { phrase: 'diffused silk light wrap', params: { contrast: -0.15, haze: 0.25, rim: 0.1 } },
      warm: { phrase: 'amber golden hour warmth', params: { warmth: 0.45, rim: 0.1 } },
      cold: { phrase: 'cool slate winter clarity', params: { warmth: -0.35, rim: 0.25 } },
      quiet: { phrase: 'minimal uncluttered negative space', params: { density: -0.3, energy: -0.2 } },
      loud: { phrase: 'kinetic high-energy turbulence', params: { energy: 0.35, warp: 0.25, contrast: 0.2 } },
      ancient: { phrase: 'weathered limestone patina', params: { grain: 0.3, detail: 0.25, warmth: 0.15 } },
      futuristic: { phrase: 'precision brushed titanium', params: { rim: 0.35, symmetry: 0.25, warmth: -0.2 } },
      tiny: { phrase: 'macro close-focus scale', params: { scale: 0.4, detail: 0.35, focus: 0.25 } },
      vast: { phrase: 'monumental wide-angle distance', params: { scale: -0.3, haze: 0.35, symmetry: 0.2 } },
      fog: { phrase: 'layered volumetric mist', params: { haze: 0.45, contrast: -0.1 } },
      glass: { phrase: 'refractive crystal edge caustics', params: { rim: 0.35, detail: 0.2, grain: -0.1 } },
    } as Record<string, { phrase: string; params: Partial<ParamSet> }>,
    examples: [
      'obsidian monolith in mist',
      'brushed brass chronometer, warm',
      'quiet limestone atrium, 35mm',
      'ancient glass vessel, dark',
    ],
  },
  finePrint: [
    {
      id: 'license',
      code: '§1',
      statement: 'Personal and commercial deliverables are permitted under one license.',
      detail:
        'You may use outputs generated with these prompts in client campaigns, commercial products, films, publications, and internal engineering workflows without attribution or royalties.',
    },
    {
      id: 'restrictions',
      code: '§2',
      statement: 'Prompt source text may not be resold, bundled, or redistributed.',
      detail:
        'The compiled Markdown, JSON, and PDF templates remain licensed to the purchasing individual or single studio seat and cannot be republished in public prompt libraries or competing packs.',
    },
    {
      id: 'delivery',
      code: '§3',
      statement: 'Every pack ships in plain Markdown, structured JSON, and print-ready PDF.',
      detail:
        'No proprietary viewer or account lock-in. Files extract cleanly into local editors, version-controlled repositories, and automated pipeline variables.',
    },
    {
      id: 'variables',
      code: '§4',
      statement: 'Square-bracket [variables] mark every swappable subject and constraint.',
      detail:
        'Each blueprint separates fixed camera, lighting, or architectural syntax from bracketed tokens so you replace only your subject, lens, or code module.',
    },
    {
      id: 'tools',
      code: '§5',
      statement: 'Syntax is tool-agnostic across modern text, image, video, and code engines.',
      detail:
        'Prompts avoid brittle platform-specific flags where plain structural language works reliably across leading text-to-image, video, writing, and code models.',
    },
    {
      id: 'updates',
      code: '§6',
      statement: 'Twelve months of syntax revisions are included at no extra cost.',
      detail:
        'As model behavior evolves, updated pack versions are issued with changelog diffs noting tightened constraints or expanded worked examples.',
    },
    {
      id: 'refunds',
      code: '§7',
      statement: 'Digital files cannot be returned once downloaded; inspect previews first.',
      detail:
        'Every pack exposes live shader previews, a full teaser prompt, and expandable partial blueprints inside the Sleeve before purchase.',
    },
    {
      id: 'sample',
      code: '§8',
      statement: 'Sample content notice: pack catalog and mailto checkout are demonstration fixtures.',
      detail:
        'All five packs and pricing figures represent sample store entries configured for this demonstration storefront; checkout links open an email order inquiry.',
    },
  ] as FinePrintItem[],
  proof: null as string[] | null,
  sampleNotice: true,
};
