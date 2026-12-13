export const tokens = {
  colors: {
    bg: '#050507',
    bg2: '#0a0a0d',
    graphite: '#1a1a1f',
    charcoal: '#2a2a30',
    ivory: '#f2ead8',
    ivoryDim: 'rgba(242, 234, 216, 0.62)',
    creamHi: '#fff6e2',
    accent1: '#b9c4ae',
    accent2: '#b3a9c9',
    accent3: '#7f8a9a',
  },
  paletteVec3: [
    [0.02, 0.02, 0.028], // bg
    [0.949, 0.918, 0.847], // ivory
    [0.725, 0.769, 0.682], // accent-1 sage
    [0.702, 0.663, 0.788], // accent-2 dusty lavender
    [0.498, 0.541, 0.604], // accent-3 blue-gray
  ] as const,
  motion: {
    curves: {
      out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      expo: 'cubic-bezier(0.16, 1, 0.30, 1)',
      silk: 'cubic-bezier(0.33, 1, 0.68, 1)',
      inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
      exit: 'cubic-bezier(0.70, 0, 0.84, 0)',
    },
    timing: {
      tick: 120,
      micro: 200,
      ui: 320,
      panel: 560,
      scene: 900,
      cine: 1400,
      epic: 2200,
    },
    lambda: {
      pointer: 7,
      pointerDot: 18,
      camera: 5,
      hover: 8,
      settle: 4,
      release: 2.5,
      magnetic: 6,
      scrubber: 9,
      scroll: 5,
    },
    springs: {
      glide: 2.5,
      soft: 4,
      firm: 8,
      crisp: 14,
    },
  },
} as const;
