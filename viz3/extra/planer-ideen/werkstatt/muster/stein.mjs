// Patterns that stand in many gardens: a well with a roof, a stone lantern, a field gate, a deck chair. Metres, x to the right, y up, z to the front (docs/planer/ideen-bauen.md).
const W = { kind: 'wood', color: '#9c7a54', worn: 0.3 },
  EISEN = { kind: 'metal', color: '#2c2d2e', worn: 0.15, gloss: 0.35 };
const box = (at, size, mat, m = {}) => ({ is: 'box', at, size, mat, ...m }),
  bar = (from, to, thick, mat, m = {}) => ({ is: 'bar', from, to, thick, mat, ...m }),
  dreh = (profile, mat, m = {}) => ({ is: 'lathe', at: [0, 0], profile, mat, ...m }),
  reihe = (n, step) => ({ repeat: { n, step } });

const DACH = [0.66, 1.56, 0.56, 2.02]; // half its length, its eaves, how far they stand out, its ridge
const dach = (x, mat, m = {}) => ({ is: 'panel', corners: [[-x, DACH[1], DACH[2]], [x, DACH[1], DACH[2]], [x, DACH[3], 0], [-x, DACH[3], 0]], thick: 0.03, mat, mirror: 'z', ...m }); // prettier-ignore
export const brunnenHaus = {
  v: 1,
  id: 'brunnen-haus',
  name: 'Ziehbrunnen',
  looks: 'a stone wishing well with a little roof|an old well with a bucket|a garden well with a wooden roof',
  kinds: { brunnen: 1, vogelbad: 0.1, miniteich: 0.2 },
  vary: { wall: ['brick', 'stone', 'boards'], roof: ['gable', 'none'], bucket: ['yes', 'no'] },
  knots: { y: [0.66, 0.42, 0.95] },
  turns: 180,
  give: [0.18, 0.15],
  size: [1.32, 2.04, 1.12],
  mats: {
    ring: { kind: 'brick', color: '#9a6a55' },
    feld: { kind: 'brick', color: '#a39c8e', color2: '#c3bdb0', joint: [0.26, 0.15], worn: 0.6 },
    kranz: { kind: 'stone', color: '#b3ab9c' },
    daube: { ...W },
    post: { ...W },
    dach: { ...W, color: '#7d6348' },
    iron: EISEN,
    seil: { kind: 'straw', color: '#b9a47c' },
    eimer: { ...W, color: '#8d6f4d' },
    wasser: { kind: 'water', color: '#4f6a6e' },
  },
  parts: [
    dreh(
      [
        [0.4, 0],
        [0.54, 0],
        [0.54, 0.6],
        [0.4, 0.6],
        [0.4, 0],
      ],
      'ring',
      { if: 'wall=brick' }
    ),
    dreh(
      [
        [0.4, 0],
        [0.54, 0],
        [0.545, 0.3],
        [0.53, 0.6],
        [0.4, 0.6],
        [0.4, 0],
      ],
      'feld',
      { if: 'wall=stone' }
    ),
    box([0, 0.3, 0.515], [0.15, 0.6, 0.032], 'daube', { if: 'wall=boards', repeat: { n: 22, around: [0, 0, 0] } }),
    dreh(
      [
        [0.5, 0],
        [0.5, 0.58],
      ],
      'daube',
      { if: 'wall=boards', seen: false }
    ),
    dreh([[0.38, 0.595], [0.585, 0.595], [0.595, 0.605], [0.595, 0.652], [0.58, 0.665], [0.385, 0.665], [0.38, 0.595]], 'kranz', { if: 'wall=brick|stone' }), // prettier-ignore
    dreh(
      [
        [0.4, 0.58],
        [0.565, 0.58],
        [0.565, 0.62],
        [0.4, 0.62],
        [0.4, 0.58],
      ],
      'daube',
      { if: 'wall=boards' }
    ),
    dreh(
      [
        [0.4, 0.34],
        [0, 0.34],
      ],
      'wasser'
    ),
    // two posts, the windlass between them, and its crank
    bar([0.47, 0.6, 0], [0.47, 1.62, 0], [0.09, 0.09], 'post', { mirror: 'x' }),
    bar([-0.53, 1.22, 0], [0.6, 1.22, 0], 0.026, 'iron', { round: true }),
    bar([-0.36, 1.22, 0], [0.36, 1.22, 0], 0.12, 'post', { round: true }),
    bar([0.6, 1.22, 0], [0.6, 1.04, 0.05], 0.022, 'iron', { round: true }),
    bar([0.59, 1.04, 0.05], [0.72, 1.04, 0.05], 0.028, 'post', { round: true }),
    { is: 'tube', path: [[-0.06, 1.285, 0], [-0.03, 1.22, 0.067], [0, 1.155, 0], [0.03, 1.22, -0.067], [0.06, 1.285, 0]], thick: 0.02, mat: 'seil' }, // prettier-ignore
    bar([0.02, 1.2, 0.066], [0.02, 1.0, 0.066], 0.016, 'seil', { round: true, if: 'bucket=yes' }),
    { is: 'tube', path: [[-0.1, 0.9, 0.066], [-0.06, 0.975, 0.066], [0.02, 1.005, 0.066], [0.1, 0.975, 0.066], [0.14, 0.9, 0.066]], thick: 0.01, mat: 'iron', if: 'bucket=yes' }, // prettier-ignore
    { is: 'lathe', at: [0.02, 0.69, 0.066], profile: [[0, 0], [0.098, 0], [0.122, 0.22], [0.11, 0.22], [0.09, 0.02], [0, 0.02]], mat: 'eimer', if: 'bucket=yes' }, // prettier-ignore
    { is: 'lathe', at: [0.02, 0.69, 0.066], profile: [[0.1025, 0.035], [0.1065, 0.035], [0.1085, 0.06], [0.1045, 0.06]], mat: 'iron', if: 'bucket=yes' }, // prettier-ignore
    { is: 'lathe', at: [0.02, 0.69, 0.066], profile: [[0.1185, 0.17], [0.1225, 0.17], [0.1245, 0.195], [0.1205, 0.195]], mat: 'iron', if: 'bucket=yes' }, // prettier-ignore
    // the roof on a beam across every post, braced
    bar([0.47, 1.6, -0.47], [0.47, 1.6, 0.47], [0.07, 0.07], 'post', { mirror: 'x', if: 'roof=gable' }),
    bar([0.47, 1.58, 0.47], [0.47, 1.985, 0], [0.06, 0.05], 'post', { mirror: 'xz', if: 'roof=gable' }),
    bar([0.47, 1.62, 0], [0.47, 1.97, 0], [0.07, 0.07], 'post', { mirror: 'x', if: 'roof=gable' }),
    bar([0.47, 1.34, 0], [0.47, 1.58, 0.26], [0.045, 0.045], 'post', { mirror: 'xz', if: 'roof=gable' }),
    dach(DACH[0], 'dach', { if: 'roof=gable' }),
    bar([-0.67, 2.03, 0], [0.67, 2.03, 0], [0.09, 0.035], 'dach', { if: 'roof=gable' }),
    // (without a roof: a beam over the posts)
    bar([-0.58, 1.64, 0], [0.58, 1.64, 0], [0.1, 0.09], 'post', { if: 'roof=none' }),
  ],
};

// what is square or six-sided is turned with so many sides; a flat side looks to the front
const sechs = (profile, mat, m = {}) => dreh(profile, mat, { sides: 6, ...m });
export const steinlaterne = {
  v: 1,
  id: 'steinlaterne',
  name: 'Steinlaterne',
  looks: 'a japanese stone lantern|a stone garden lantern with a wide roof|a toro lantern in a japanese garden',
  kinds: { laterne: 0.5, skulptur: 0.7, vogelbad: 0.15, japanisch: 0.6 },
  vary: { foot: ['legs', 'column'], cap: ['wide', 'pointed'] },
  knots: { y: [0.42, 0.26, 0.62] },
  turns: 60,
  give: [0.18, 0.05],
  size: [0.62, 0.86, 0.62],
  mats: { stein: { kind: 'stone', color: '#9c9a90', worn: 0.5 }, innen: { kind: 'concrete', color: '#3d3c38' } },
  parts: [
    // on bent legs, or on a turned column
    { is: 'loft', rings: [[0.3, 0, 0, 0.13, 0.12, 0.6], [0.285, 0.1, 0, 0.11, 0.11, 0.6], [0.235, 0.22, 0, 0.11, 0.12, 0.6], [0.15, 0.3, 0, 0.16, 0.15, 0.6], [0.08, 0.34, 0, 0.16, 0.18, 0.6]], mat: 'stein', if: 'foot=legs', repeat: { n: 4, around: [0, 0, 0], angle: 360 } }, // prettier-ignore
    sechs([[0, 0], [0.24, 0], [0.245, 0.012], [0.245, 0.05], [0.2, 0.085], [0.13, 0.1], [0, 0.1]], 'stein', { if: 'foot=column' }), // prettier-ignore
    dreh([[0, 0.09], [0.1, 0.09], [0.092, 0.12], [0.088, 0.2], [0.1, 0.21], [0.1, 0.225], [0.088, 0.235], [0.09, 0.33], [0.11, 0.35], [0, 0.35]], 'stein', { if: 'foot=column' }), // prettier-ignore
    // the plate, the box for the light with its windows
    sechs([[0, 0.325], [0.13, 0.325], [0.235, 0.385], [0.245, 0.395], [0.245, 0.425], [0.22, 0.44], [0, 0.44]], 'stein'), // prettier-ignore
    sechs(
      [
        [0, 0.44],
        [0.118, 0.44],
        [0.118, 0.605],
        [0, 0.605],
      ],
      'innen'
    ),
    sechs(
      [
        [0.118, 0.44],
        [0.162, 0.44],
        [0.162, 0.472],
        [0.118, 0.472],
      ],
      'stein'
    ),
    sechs(
      [
        [0.118, 0.578],
        [0.162, 0.578],
        [0.162, 0.61],
        [0.118, 0.61],
      ],
      'stein'
    ),
    bar([0, 0.44, 0.152], [0, 0.61, 0.152], [0.05, 0.03], 'stein', { repeat: { n: 6, around: [0, 0, 0], angle: 360 }, rot: [0, 30, 0] }), // prettier-ignore
    // the roof and the bud on top of it
    sechs([[0, 0.6], [0.2, 0.6], [0.318, 0.632], [0.33, 0.642], [0.327, 0.665], [0.24, 0.7], [0.14, 0.738], [0.07, 0.76], [0, 0.765]], 'stein', { if: 'cap=wide' }), // prettier-ignore
    sechs([[0, 0.6], [0.16, 0.6], [0.255, 0.618], [0.27, 0.63], [0.262, 0.652], [0.17, 0.71], [0.1, 0.77], [0.06, 0.8], [0, 0.805]], 'stein', { if: 'cap=pointed' }), // prettier-ignore
    dreh([[0, 0.75], [0.055, 0.752], [0.062, 0.765], [0.045, 0.778], [0.06, 0.805], [0.055, 0.83], [0.03, 0.85], [0.008, 0.868], [0, 0.872]], 'stein', { if: 'cap=wide' }), // prettier-ignore
    dreh([[0, 0.79], [0.05, 0.792], [0.056, 0.805], [0.04, 0.818], [0.056, 0.845], [0.05, 0.872], [0.026, 0.895], [0.006, 0.915], [0, 0.918]], 'stein', { if: 'cap=pointed' }), // prettier-ignore
  ],
};

export const torFeld = {
  v: 1,
  id: 'tor-feld',
  name: 'Weidetor',
  looks: 'a wooden five-bar field gate|a farm gate with horizontal bars|a wooden gate between two posts on a meadow',
  kinds: { gartentor: 1, holzzaun: 0.7 },
  vary: { bars: [5, 4, 6], brace: ['one', 'two', 'none'] },
  turns: 180,
  give: [0.4, 0.2],
  size: [1.9, 1.3, 0.16],
  mats: { post: { ...W }, gate: { ...W }, iron: EISEN },
  parts: [
    bar([0.87, 0, 0], [0.87, 1.28, 0], [0.15, 0.15], 'post', { mirror: 'x' }),
    { is: 'panel', corners: [[0.79, 1.29, -0.08], [0.95, 1.29, -0.08], [0.95, 1.29, 0.08], [0.79, 1.29, 0.08]], thick: 0.022, mat: 'post', mirror: 'x' }, // prettier-ignore
    bar([0.72, 0.12, 0], [0.72, 1.17, 0], [0.075, 0.055], 'gate', { mirror: 'x' }),
    box([0, 0.2, 0], [1.44, 0.085, 0.026], 'gate', { n: 'bars', ...reihe(5, [0, 0.22, 0]) }),
    bar([-0.68, 0.18, -0.026], [0.68, 1.1, -0.026], [0.075, 0.022], 'gate', { if: 'brace=one' }),
    bar([-0.68, 0.18, -0.026], [0, 1.1, -0.026], [0.07, 0.022], 'gate', { if: 'brace=two', mirror: 'x' }),
    bar([0, 0.16, -0.026], [0, 1.12, -0.026], [0.07, 0.022], 'gate', { if: 'brace=none' }),
    box([-0.62, 0.2, 0.03], [0.36, 0.032, 0.008], 'iron', { ...reihe(2, [0, 0.88, 0]) }),
    box([0.77, 0.86, 0.03], [0.14, 0.03, 0.014], 'iron'),
  ],
};

// the cloth hangs from the top of one frame to the front of the other: how high, how far forward      (a strip of it from x0 to x1)
const HANG = [[0.945, -0.485], [0.79, -0.42], [0.62, -0.33], [0.465, -0.215], [0.345, -0.075], [0.285, 0.08], [0.285, 0.235], [0.335, 0.37], [0.425, 0.475]]; // prettier-ignore
const bahn = (x0, x1, mat, m = {}) => HANG.slice(1).map(([y, z], i) => ({ is: 'panel', corners: [[x0, HANG[i][0], HANG[i][1]], [x1, HANG[i][0], HANG[i][1]], [x1, y, z], [x0, y, z]], thick: 0.006, mat, ...m })); // prettier-ignore
const STREIF = 0.5 / 9;
export const liegestuhl = {
  v: 1,
  id: 'liegestuhl',
  name: 'Liegestuhl',
  looks: 'a folding deck chair with striped fabric|a canvas beach chair|a sling deck chair',
  kinds: { liege: 1, strandkorb: 0.1, bistro: 0.1 },
  vary: { cloth: ['stripes', 'plain'], arms: ['no', 'yes'] },
  give: [0.1, 0.14],
  size: [0.66, 0.99, 1.14],
  // (two names that differ by a 2 are the two colours of one cloth: bau_passt.js toene)
  mats: { frame: { ...W }, stoff: { kind: 'cloth', color: '#e9e4d6' }, stoff2: { kind: 'cloth', color: '#3f7f86' } },
  parts: [
    bar([0.27, 0.02, 0.43], [0.27, 0.985, -0.51], [0.024, 0.05], 'frame', { mirror: 'x' }),
    bar([0.302, 0.02, -0.62], [0.302, 0.455, 0.515], [0.024, 0.05], 'frame', { mirror: 'x' }),
    bar([0.33, 0.64, -0.172], [0.33, 0.115, -0.44], [0.02, 0.042], 'frame', { mirror: 'x' }),
    bar([-0.29, 0.95, -0.476], [0.29, 0.95, -0.476], 0.032, 'frame', { round: true }),
    bar([-0.27, 0.06, 0.39], [0.27, 0.06, 0.39], [0.04, 0.022], 'frame'),
    bar([-0.315, 0.438, 0.47], [0.315, 0.438, 0.47], 0.032, 'frame', { round: true }),
    bar([-0.315, 0.05, -0.54], [0.315, 0.05, -0.54], [0.04, 0.022], 'frame'),
    bar([-0.345, 0.125, -0.435], [0.345, 0.125, -0.435], 0.024, 'frame', { round: true }),
    // (arms: a board on a post of its own)
    box([0.36, 0.6, 0.02], [0.05, 0.022, 0.6], 'frame', { mirror: 'x', round: 0.008, if: 'arms=yes' }),
    bar([0.345, 0.36, 0.27], [0.355, 0.6, 0.25], [0.022, 0.042], 'frame', { mirror: 'x', if: 'arms=yes' }),
    ...bahn(-0.25, 0.25, 'stoff', { if: 'cloth=plain' }),
    ...Array.from({ length: 9 }, (_, i) => bahn(-0.25 + i * STREIF, -0.25 + (i + 1) * STREIF, i % 2 ? 'stoff2' : 'stoff', { if: 'cloth=stripes' })).flat(), // prettier-ignore
  ],
};
