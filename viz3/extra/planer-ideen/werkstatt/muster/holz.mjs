// Patterns made of timber: benches, pergolas, arches, swings, gates. Metres, x to the right, y up, z to the front (docs/planer/ideen.md, „Das Musterbuch“).
const W = { kind: 'wood', color: '#9c7a54', worn: 0.3 },
  EISEN = { kind: 'metal', color: '#2c2d2e', worn: 0.15, gloss: 0.35 };
const box = (at, size, mat, m = {}) => ({ is: 'box', at, size, mat, ...m }),
  bar = (from, to, thick, mat, m = {}) => ({ is: 'bar', from, to, thick, mat, ...m }),
  reihe = (n, step) => ({ repeat: { n, step } });

const LEHNE = -13; // the back leans by so many degrees
export const bank = {
  v: 1,
  id: 'bank',
  looks: 'a wooden garden bench|a white wooden bench|a park bench with iron legs',
  kinds: { bank: 1, schaukel: 0.25, lounge: 0.2, stammbank: 0.3 },
  behind: true,
  vary: { back: ['level', 'upright', 'cross', 'none'], arms: ['yes', 'no'], legs: ['wood', 'iron'], slats: [4, 3, 5, 6] }, // prettier-ignore
  knots: { y: [0.43, 0.36, 0.56] },
  size: [1.5, 0.9, 0.62],
  mats: { seat: { ...W }, back: { ...W }, frame: { ...W }, iron: EISEN },
  parts: [
    box([0, 0.43, -0.2], [1.5, 0.026, 0.088], 'seat', { n: 'seat', ...reihe(5, [0, 0, 0.104]), round: 0.006 }),
    box([0, 0.385, 0.2], [1.36, 0.07, 0.024], 'frame', { if: 'legs=wood' }),
    box([0, 0.385, -0.24], [1.36, 0.07, 0.024], 'frame', { if: 'legs=wood' }),
    box([0.7, 0.385, -0.02], [0.03, 0.06, 0.46], 'frame', { if: 'legs=wood', mirror: 'x' }),
    // of timber: the back posts go up into the back, the front ones carry the arms
    bar([0.7, 0, -0.29], [0.7, 0.43, -0.25], [0.055, 0.055], 'frame', { if: 'legs=wood', mirror: 'x' }),
    bar([0.7, 0.42, -0.25], [0.7, 0.92, -0.366], [0.055, 0.045], 'frame', { if: ['legs=wood', 'back!=none'], mirror: 'x' }), // prettier-ignore
    bar([0.7, 0, 0.23], [0.7, 0.42, 0.23], [0.055, 0.055], 'frame', { if: 'legs=wood', mirror: 'x' }),
    bar([0.7, 0.42, 0.23], [0.7, 0.63, 0.23], [0.05, 0.05], 'frame', { if: ['legs=wood', 'arms=yes'], mirror: 'x' }),
    bar([0.7, 0.13, -0.27], [0.7, 0.13, 0.22], [0.03, 0.045], 'frame', { if: 'legs=wood', mirror: 'x' }),
    box([0.7, 0.645, -0.03], [0.075, 0.028, 0.6], 'frame', { if: ['legs=wood', 'arms=yes'], mirror: 'x', round: 0.01 }), // prettier-ignore
    // of cast iron: two scrolled ends
    { is: 'tube', path: [[0.68, 0.01, 0.3], [0.68, 0.05, 0.26], [0.68, 0.22, 0.2], [0.68, 0.4, 0.23]], thick: [0.034, 0.022], mat: 'iron', mirror: 'x', if: 'legs=iron' }, // prettier-ignore
    { is: 'tube', path: [[0.68, 0.01, -0.36], [0.68, 0.05, -0.31], [0.68, 0.22, -0.2], [0.68, 0.4, -0.24], [0.68, 0.66, -0.3], [0.68, 0.91, -0.37]], thick: [0.034, 0.022], mat: 'iron', mirror: 'x', if: ['legs=iron', 'back!=none'] }, // prettier-ignore
    { is: 'tube', path: [[0.68, 0.01, -0.3], [0.68, 0.05, -0.26], [0.68, 0.22, -0.2], [0.68, 0.4, -0.23]], thick: [0.034, 0.022], mat: 'iron', mirror: 'x', if: ['legs=iron', 'back=none'] }, // prettier-ignore
    bar([0.68, 0.4, -0.24], [0.68, 0.4, 0.24], [0.022, 0.034], 'iron', { mirror: 'x', if: 'legs=iron' }),
    { is: 'tube', path: [[0.68, 0.18, -0.2], [0.68, 0.24, 0], [0.68, 0.18, 0.2]], thick: [0.022, 0.018], mat: 'iron', mirror: 'x', if: 'legs=iron' }, // prettier-ignore
    bar([-0.68, 0.22, -0.02], [0.68, 0.22, -0.02], 0.016, 'iron', { round: true, if: 'legs=iron' }),
    { is: 'tube', path: [[0.68, 0.4, 0.23], [0.68, 0.55, 0.27], [0.68, 0.645, 0.22], [0.68, 0.64, 0], [0.68, 0.66, -0.29]], thick: [0.03, 0.026], mat: 'iron', mirror: 'x', if: ['legs=iron', 'arms=yes'] }, // prettier-ignore
    // the back
    box([0, 0.545, -0.27], [1.36, 0.088, 0.022], 'back', { rot: [LEHNE, 0, 0], if: ['back=level', 'legs=wood'], n: 'slats', ...reihe(4, [0, 0.11, -0.0254]), round: 0.005 }), // prettier-ignore
    box([0, 0.545, -0.255], [1.5, 0.088, 0.022], 'back', { rot: [LEHNE, 0, 0], if: ['back=level', 'legs=iron'], n: 'slats', ...reihe(4, [0, 0.11, -0.0254]), round: 0.005 }), // prettier-ignore
    box([0, 0.885, -0.357], [1.42, 0.085, 0.034], 'back', { rot: [LEHNE, 0, 0], if: 'back=upright|cross', round: 0.01 }), // prettier-ignore
    box([0, 0.52, -0.272], [1.36, 0.05, 0.03], 'back', { rot: [LEHNE, 0, 0], if: 'back=upright|cross' }),
    box([-0.61, 0.695, -0.3125], [0.05, 0.33, 0.016], 'back', { rot: [LEHNE, 0, 0], if: 'back=upright', n: 'uprights', ...reihe(12, [0.1109, 0, 0]) }), // prettier-ignore
    bar([0, 0.53, -0.275], [0, 0.86, -0.351], [0.045, 0.03], 'back', { if: 'back=cross' }),
    bar([0.03, 0.55, -0.279], [0.67, 0.845, -0.347], [0.04, 0.02], 'back', { if: 'back=cross', mirror: 'x' }),
    bar([0.03, 0.845, -0.347], [0.67, 0.55, -0.279], [0.04, 0.02], 'back', { if: 'back=cross', mirror: 'x' }),
  ],
};

// a beam with its ends cut to a slant, lying along z
const sparren = (x, y, l, h, dick, mat, m) => ({ is: 'plate', plane: 'side', at: x, thick: dick, outline: [[-l, y + h * 0.55], [-l + h * 0.55, y], [l - h * 0.55, y], [l, y + h * 0.55], [l, y + h], [-l, y + h]], mat, ...m }); // prettier-ignore
export const pergola = {
  v: 1,
  id: 'pergola',
  looks: 'a wooden pergola|a pergola with open rafters',
  kinds: { pergola: 1, pavillon: 0.4, segel: 0.3 },
  vary: { posts: [4, 6], roof: ['rafters', 'battens', 'solid', 'lattice'], braces: ['yes', 'no'], rafters: [8, 6, 11, 14] }, // prettier-ignore
  turns: 180,
  size: [3.9, 2.5, 3.1],
  mats: { post: { ...W }, beam: { ...W }, roof: { ...W } },
  parts: [
    bar([1.6, 0, 1.2], [1.6, 2.2, 1.2], [0.12, 0.12], 'post', { mirror: 'xz' }),
    bar([0, 0, 1.2], [0, 2.2, 1.2], [0.12, 0.12], 'post', { mirror: 'z', if: 'posts=6' }),
    { is: 'plate', plane: 'front', at: 1.2, thick: 0.08, outline: [[-1.95, 2.28], [-1.85, 2.2], [1.85, 2.2], [1.95, 2.28], [1.95, 2.36], [-1.95, 2.36]], mat: 'beam', mirror: 'z' }, // prettier-ignore
    sparren(-1.82, 2.34, 1.55, 0.14, 0.05, 'roof', { if: 'roof!=solid', n: 'rafters', ...reihe(8, [0.52, 0, 0]) }), // prettier-ignore
    sparren(-1.82, 2.34, 1.55, 0.12, 0.05, 'beam', { if: 'roof=solid', ...reihe(5, [0.91, 0, 0]) }),
    box([0, 2.5, -1.4], [3.9, 0.034, 0.045], 'roof', { if: 'roof=battens', ...reihe(9, [0, 0, 0.35]) }),
    box([0, 2.5, -1.45], [3.9, 0.03, 0.035], 'roof', { if: 'roof=lattice', ...reihe(21, [0, 0, 0.145]) }),
    box([0, 2.475, 0], [3.95, 0.03, 3.16], 'roof', { if: 'roof=solid' }),
    bar([1.6, 1.72, 1.2], [1.14, 2.2, 1.2], [0.05, 0.09], 'beam', { mirror: 'xz', if: 'braces=yes' }),
    bar([1.6, 1.72, 1.2], [1.6, 2.2, 0.74], [0.05, 0.09], 'beam', { mirror: 'xz', if: 'braces=yes' }),
  ],
};
export const pergolaWand = {
  ...pergola,
  id: 'pergola-wand',
  like: 'pergola',
  kinds: { pergola: 0.8 },
  turns: 360,
  vary: { posts: [2, 3], roof: ['rafters', 'battens', 'solid'], braces: ['yes', 'no'], rafters: [8, 6, 11] },
  size: [3.9, 2.6, 2.7],
  parts: [
    bar([1.6, 0, 1.2], [1.6, 2.12, 1.2], [0.12, 0.12], 'post', { mirror: 'x' }),
    bar([0, 0, 1.2], [0, 2.12, 1.2], [0.12, 0.12], 'post', { if: 'posts=3' }),
    { is: 'plate', plane: 'front', at: 1.2, thick: 0.1, outline: [[-1.95, 2.2], [-1.85, 2.12], [1.85, 2.12], [1.95, 2.2], [1.95, 2.28], [-1.95, 2.28]], mat: 'beam' }, // prettier-ignore
    box([0, 2.44, -1.33], [3.9, 0.16, 0.05], 'beam'),
    bar([-1.82, 2.5, -1.34], [-1.82, 2.34, 1.5], [0.05, 0.13], 'roof', { if: 'roof!=solid', n: 'rafters', ...reihe(8, [0.52, 0, 0]) }), // prettier-ignore
    bar([-1.82, 2.5, -1.34], [-1.82, 2.34, 1.5], [0.05, 0.11], 'beam', { if: 'roof=solid', ...reihe(5, [0.91, 0, 0]) }), // prettier-ignore
    box([0, 2.57, -1.2], [3.9, 0.034, 0.045], 'roof', { if: 'roof=battens', ...reihe(8, [0, -0.0208, 0.37]) }),
    { is: 'panel', corners: [[-1.97, 2.58, -1.35], [1.97, 2.58, -1.35], [1.97, 2.415, 1.56], [-1.97, 2.415, 1.56]], thick: 0.03, mat: 'roof', if: 'roof=solid' }, // prettier-ignore
    bar([1.6, 1.66, 1.2], [1.14, 2.13, 1.2], [0.05, 0.09], 'beam', { mirror: 'x', if: 'braces=yes' }),
  ],
};

// arches to walk through
const bogen = (z, hoch, rund) => ({ is: 'tube', path: rund ? [[-0.6, 0, z], [-0.6, 1, z], [-0.6, hoch - 0.6, z], [-0.424, hoch - 0.176, z], [0, hoch, z], [0.424, hoch - 0.176, z], [0.6, hoch - 0.6, z], [0.6, 1, z], [0.6, 0, z]] : [[-0.6, 0, z], [-0.6, 1, z], [-0.6, hoch - 0.75, z], [-0.38, hoch - 0.3, z], [0, hoch + 0.03, z]], thick: 0.022, mat: 'iron' }); // prettier-ignore
export const bogenMetall = {
  v: 1,
  id: 'bogen-metall',
  looks: 'a metal garden arch with climbing roses|a rose arch',
  kinds: { rosenbogen: 1, gartentor: 0.4, rankgitter: 0.4 },
  vary: { top: ['round', 'pointed'], plants: ['yes', 'no'] },
  turns: 180,
  size: [1.25, 2.3, 0.45],
  mats: { iron: EISEN },
  parts: [
    { ...bogen(0.2, 2.3, true), mirror: 'z', if: 'top=round' },
    { ...bogen(0.2, 2.35, false), mirror: 'xz', if: 'top=pointed' },
    bar([0.6, 0.25, -0.2], [0.6, 0.25, 0.2], 0.012, 'iron', { round: true, mirror: 'x', ...reihe(7, [0, 0.235, 0]) }), // prettier-ignore
    bar([0.6, 0.25, 0.2], [0.6, 1.66, -0.2], 0.008, 'iron', { round: true, mirror: 'xz' }),
    bar([-0.05, 2.298, -0.2], [-0.05, 2.298, 0.2], 0.012, 'iron', { round: true, if: 'top=round' }),
    bar([0.42, 2.125, -0.2], [0.42, 2.125, 0.2], 0.012, 'iron', { round: true, mirror: 'x', if: 'top=round' }),
    bar([0.38, 2.04, -0.2], [0.38, 2.04, 0.2], 0.012, 'iron', { round: true, mirror: 'x', if: 'top=pointed' }),
    { is: 'plant', kind: 'vine', at: [0.6, 0.02, 0], size: [0.34, 2, 0.5], color: '#4c7040', bloom: '#d98ba4', mirror: 'x', if: 'plants=yes' }, // prettier-ignore
    { is: 'plant', kind: 'vine', at: [0, 2.0, 0], size: [1.15, 0.45, 0.5], color: '#4c7040', bloom: '#d98ba4', if: 'plants=yes' }, // prettier-ignore
  ],
};
export const bogenHolz = {
  v: 1,
  id: 'bogen-holz',
  looks: 'a wooden garden arbor with a trellis|a wooden garden arch',
  kinds: { rosenbogen: 0.9, gartentor: 0.5, pergola: 0.35 },
  vary: { sides: ['rungs', 'lattice'], plants: ['no', 'yes'], gate: ['no', 'yes'] },
  turns: 180,
  size: [1.7, 2.35, 0.75],
  mats: { frame: { ...W }, iron: EISEN },
  parts: [
    bar([0.6, 0, 0.28], [0.6, 2.1, 0.28], [0.07, 0.07], 'frame', { mirror: 'xz' }),
    { is: 'plate', plane: 'front', at: 0.28, thick: 0.045, outline: [[-0.86, 2.17], [-0.78, 2.08], [0.78, 2.08], [0.86, 2.17], [0.86, 2.2], [-0.86, 2.2]], mat: 'frame', mirror: 'z' }, // prettier-ignore
    sparren(-0.66, 2.19, 0.42, 0.09, 0.04, 'frame', reihe(6, [0.264, 0, 0])),
    bar([0.6, 0.3, -0.28], [0.6, 0.3, 0.28], [0.03, 0.035], 'frame', { mirror: 'x', if: 'sides=rungs', ...reihe(7, [0, 0.28, 0]) }), // prettier-ignore
    bar([0.6, 0.25, -0.28], [0.6, 0.81, 0.28], [0.012, 0.03], 'frame', { mirror: 'xz', if: 'sides=lattice', ...reihe(6, [0, 0.24, 0]) }), // prettier-ignore
    box([0, 0.35, -0.24], [1.1, 0.06, 0.03], 'frame', { if: 'gate=yes', ...reihe(2, [0, 0.6, 0]) }),
    box([-0.5, 0.56, -0.215], [0.07, 1.0, 0.02], 'frame', { if: 'gate=yes', ...reihe(9, [0.125, 0, 0]) }),
    { is: 'plant', kind: 'vine', at: [0.62, 0.02, 0], size: [0.36, 2, 0.66], color: '#4c7040', bloom: '#d98ba4', mirror: 'x', if: 'plants=yes' }, // prettier-ignore
    { is: 'plant', kind: 'vine', at: [0, 2.05, 0], size: [1.5, 0.4, 0.8], color: '#4c7040', bloom: '#d98ba4', if: 'plants=yes' }, // prettier-ignore
  ],
};

// a swing between two pairs of legs
export const schaukelBock = {
  v: 1,
  id: 'schaukel-bock',
  looks: 'a swing set|a child swing hanging from a wooden frame',
  kinds: { schaukel: 1, spielturm: 0.5 },
  vary: { seats: [2, 1, 3] },
  turns: 180,
  size: [3.0, 2.2, 1.7],
  mats: { frame: { ...W }, seat: { kind: 'plastic', color: '#3d6b9a' }, rope: { kind: 'straw', color: '#c9b78f' }, iron: EISEN }, // prettier-ignore
  groups: {
    seat: [
      box([0, 0.42, 0], [0.45, 0.03, 0.18], 'seat', { round: 0.012 }),
      bar([0.2, 0.43, 0], [0.2, 2.03, 0], 0.014, 'rope', { round: true, mirror: 'x' }),
    ],
  },
  parts: [
    bar([-1.5, 2.1, 0], [1.5, 2.1, 0], 0.11, 'frame', { round: true }),
    bar([1.5, 0, 0.82], [1.3, 2.13, 0], 0.09, 'frame', { round: true, mirror: 'xz' }),
    bar([1.45, 0.7, -0.56], [1.45, 0.7, 0.56], 0.07, 'frame', { round: true, mirror: 'x' }),
    { is: 'group', use: 'seat', at: [-0.6, 0, 0], if: 'seats=2', ...reihe(2, [1.2, 0, 0]) },
    { is: 'group', use: 'seat', at: [0, 0, 0], if: 'seats=1' },
    { is: 'group', use: 'seat', at: [-0.8, 0, 0], if: 'seats=3', ...reihe(3, [0.8, 0, 0]) },
  ],
};

// what stands along a border, a piece of it
export const torHolz = {
  v: 1,
  id: 'tor-holz',
  looks: 'a wooden garden gate|a wooden farm gate between posts',
  kinds: { gartentor: 1, holzzaun: 0.5, sichtschutz: 0.4 },
  vary: { top: ['arched', 'level'], leaves: [1, 2], close: ['yes', 'no'] },
  turns: 180,
  size: [1.3, 1.5, 0.14],
  mats: { post: { ...W }, gate: { ...W }, iron: EISEN },
  parts: [
    bar([0.6, 0, 0], [0.6, 1.45, 0], [0.12, 0.12], 'post', { mirror: 'x' }),
    { is: 'panel', corners: [[0.52, 1.455, -0.08], [0.68, 1.455, -0.08], [0.68, 1.455, 0.08], [0.52, 1.455, 0.08]], thick: 0.03, mat: 'post', mirror: 'x' }, // prettier-ignore
    { is: 'plate', plane: 'front', at: 0.02, thick: 0.022, outline: [[-0.52, 0.06], [0.52, 0.06], [0.52, 1.1], [0.3, 1.24], [0, 1.3], [-0.3, 1.24], [-0.52, 1.1]], mat: 'gate', if: ['top=arched', 'close=yes'] }, // prettier-ignore
    { is: 'plate', plane: 'front', at: 0.02, thick: 0.022, outline: [[-0.52, 0.06], [0.52, 0.06], [0.52, 1.22], [-0.52, 1.22]], mat: 'gate', if: ['top=level', 'close=yes'] }, // prettier-ignore
    box([-0.47, 0.62, 0.02], [0.075, 1.12, 0.022], 'gate', { if: 'close=no', n: 'pales', ...reihe(8, [0.1343, 0, 0]) }),
    box([0, 0.28, -0.012], [1.04, 0.09, 0.03], 'gate'),
    box([0, 0.95, -0.012], [1.04, 0.09, 0.03], 'gate'),
    bar([-0.48, 0.32, -0.012], [0.48, 0.91, -0.012], [0.09, 0.03], 'gate'),
    bar([0, 0.06, 0.034], [0, 1.2, 0.034], [0.01, 0.004], 'iron', { if: 'leaves=2' }),
    box([-0.38, 0.28, 0.036], [0.26, 0.035, 0.006], 'iron', reihe(2, [0, 0.67, 0])),
    box([0.42, 0.68, 0.045], [0.03, 0.12, 0.025], 'iron'),
  ],
};
export const torEisen = {
  v: 1,
  id: 'tor-eisen',
  looks: 'a wrought iron garden gate|a decorative iron gate between brick pillars',
  kinds: { gartentor: 0.9, rankgitter: 0.3 },
  vary: { top: ['arched', 'level'], posts: ['brick', 'iron'] },
  turns: 180,
  size: [1.7, 1.75, 0.36],
  mats: { iron: EISEN, pier: { kind: 'brick', color: '#9c5a44' }, cap: { kind: 'stone', color: '#b5afa2' } },
  parts: [
    box([0.72, 0.78, 0], [0.34, 1.56, 0.34], 'pier', { mirror: 'x', if: 'posts=brick' }),
    box([0.72, 1.59, 0], [0.42, 0.06, 0.42], 'cap', { mirror: 'x', if: 'posts=brick', round: 0.01 }),
    bar([0.56, 0, 0], [0.56, 1.5, 0], 0.06, 'iron', { mirror: 'x', if: 'posts=iron' }),
    { is: 'ball', at: [0.56, 1.54, 0], size: [0.09, 0.09, 0.09], mat: 'iron', mirror: 'x', if: 'posts=iron' },
    bar([0.5, 0.06, 0], [0.5, 1.25, 0], [0.03, 0.03], 'iron', { mirror: 'x' }),
    bar([-0.5, 0.1, 0], [0.5, 0.1, 0], [0.03, 0.02], 'iron'),
    bar([-0.5, 0.45, 0], [0.5, 0.45, 0], [0.03, 0.02], 'iron'),
    bar([-0.5, 1.2, 0], [0.5, 1.2, 0], [0.03, 0.02], 'iron'),
    bar([-0.43, 0.1, 0], [-0.43, 1.2, 0], 0.014, 'iron', { round: true, n: 'bars', ...reihe(8, [0.1229, 0, 0]) }),
    { is: 'tube', path: [[-0.5, 1.2, 0], [-0.32, 1.43, 0], [0, 1.53, 0], [0.32, 1.43, 0], [0.5, 1.2, 0]], thick: 0.022, mat: 'iron', if: 'top=arched' }, // prettier-ignore
    { is: 'tube', path: [[0.03, 1.22, 0], [0.16, 1.27, 0], [0.19, 1.37, 0], [0.11, 1.42, 0], [0.06, 1.36, 0], [0.11, 1.33, 0]], thick: 0.012, mat: 'iron', mirror: 'x', if: 'top=arched' }, // prettier-ignore
    { is: 'ball', at: [-0.43, 1.29, 0], size: [0.03, 0.09, 0.03], mat: 'iron', if: 'top=level', n: 'bars', ...reihe(8, [0.1229, 0, 0]) }, // prettier-ignore
    bar([-0.43, 1.2, 0], [-0.43, 1.28, 0], 0.014, 'iron', { round: true, if: 'top=level', n: 'bars', ...reihe(8, [0.1229, 0, 0]) }), // prettier-ignore
  ],
};
export const zaunLatten = {
  v: 1,
  id: 'zaun-latten',
  looks: 'a white picket fence|a wooden picket fence',
  kinds: { holzzaun: 1, gartentor: 0.4, flechtzaun: 0.3 },
  vary: { heads: ['pointed', 'level', 'round'], pales: [14, 10, 18] },
  turns: 180,
  size: [2.0, 1.0, 0.1],
  mats: { pale: { ...W }, frame: { ...W } },
  parts: [
    bar([0.95, 0, -0.05], [0.95, 0.95, -0.05], [0.08, 0.08], 'frame', { mirror: 'x' }),
    box([0, 0.27, -0.022], [2, 0.07, 0.03], 'frame'),
    box([0, 0.75, -0.022], [2, 0.07, 0.03], 'frame'),
    { is: 'plate', plane: 'front', at: 0.004, thick: 0.02, outline: [[-0.985, 0.06], [-0.905, 0.06], [-0.905, 0.9], [-0.945, 0.98], [-0.985, 0.9]], mat: 'pale', if: 'heads=pointed', n: 'pales', ...reihe(14, [0.1454, 0, 0]) }, // prettier-ignore
    { is: 'plate', plane: 'front', at: 0.004, thick: 0.02, outline: [[-0.985, 0.06], [-0.905, 0.06], [-0.905, 0.95], [-0.985, 0.95]], mat: 'pale', if: 'heads=level', n: 'pales', ...reihe(14, [0.1454, 0, 0]) }, // prettier-ignore
    { is: 'plate', plane: 'front', at: 0.004, thick: 0.02, outline: [[-0.985, 0.06], [-0.905, 0.06], [-0.905, 0.91], [-0.917, 0.938], [-0.945, 0.95], [-0.973, 0.938], [-0.985, 0.91]], mat: 'pale', if: 'heads=round', n: 'pales', ...reihe(14, [0.1454, 0, 0]) }, // prettier-ignore
  ],
};
export const sichtschutz = {
  v: 1,
  id: 'sichtschutz',
  looks: 'a wooden privacy fence panel|a slatted wooden screen',
  kinds: { sichtschutz: 1, holzzaun: 0.5, rankgitter: 0.3 },
  vary: { slats: ['level', 'upright', 'close'], count: [14, 10, 20] },
  turns: 180,
  size: [1.9, 1.8, 0.1],
  mats: { slat: { ...W }, frame: { ...W } },
  parts: [
    bar([0.92, 0, 0], [0.92, 1.82, 0], [0.09, 0.09], 'frame', { mirror: 'x' }),
    box([0, 0.14, 0.02], [1.8, 0.09, 0.02], 'slat', { if: 'slats=level', n: 'count', ...reihe(14, [0, 0.125, 0]) }), // prettier-ignore
    box([-0.83, 0.93, 0.02], [0.09, 1.66, 0.02], 'slat', { if: 'slats=upright', n: 'count', ...reihe(14, [0.1277, 0, 0]) }), // prettier-ignore
    box([0, 0.3, -0.005], [1.8, 0.08, 0.03], 'frame', { if: 'slats=upright', ...reihe(2, [0, 1.25, 0]) }),
    box([0, 0.94, 0.01], [1.76, 1.7, 0.024], 'slat', { if: 'slats=close' }),
  ],
};
export const rankgitter = {
  v: 1,
  id: 'rankgitter',
  looks: 'a wooden trellis|a trellis panel for climbing plants',
  kinds: { rankgitter: 1, sichtschutz: 0.3, rosenbogen: 0.2 },
  vary: { way: ['square', 'diamond'], plants: ['no', 'yes'] },
  turns: 180,
  size: [0.95, 1.85, 0.1],
  mats: { frame: { ...W } },
  parts: [
    bar([0.45, 0, 0], [0.45, 1.85, 0], [0.045, 0.045], 'frame', { mirror: 'x' }),
    box([0, 0.2, 0], [0.9, 0.045, 0.04], 'frame', reihe(2, [0, 1.62, 0])),
    box([0, 0.36, 0.012], [0.88, 0.03, 0.012], 'frame', { if: 'way=square', ...reihe(9, [0, 0.165, 0]) }),
    box([-0.3, 1.01, -0.002], [0.03, 1.6, 0.012], 'frame', { if: 'way=square', ...reihe(5, [0.15, 0, 0]) }),
    bar([-0.44, 0.25, 0.008], [0.44, 1.13, 0.008], [0.028, 0.01], 'frame', { if: 'way=diamond', ...reihe(4, [0, 0.22, 0]) }), // prettier-ignore
    bar([0.44, 0.25, -0.006], [-0.44, 1.13, -0.006], [0.028, 0.01], 'frame', { if: 'way=diamond', ...reihe(4, [0, 0.22, 0]) }), // prettier-ignore
    { is: 'plant', kind: 'vine', at: [0, 0.02, 0.03], size: [0.85, 1.7, 0.16], color: '#4c7040', bloom: '#b58bc4', if: 'plants=yes' }, // prettier-ignore
  ],
};
