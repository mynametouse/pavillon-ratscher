// Patterns with a roof: sheds, greenhouses, pavilions, a seat under a roof. Metres, x to the right, y up, z to the front (docs/planer/ideen.md, „Das Musterbuch“).
const box = (at, size, mat, m = {}) => ({ is: 'box', at, size, mat, ...m }),
  bar = (from, to, thick, mat, m = {}) => ({ is: 'bar', from, to, thick, mat, ...m }),
  reihe = (n, step) => ({ repeat: { n, step } }),
  wand = (plane, at, outline, holes, mat, m = {}) => ({ is: 'plate', plane, at, thick: 0.03, outline, ...(holes && holes.length ? { holes } : {}), mat, ...m }), // prettier-ignore
  loch = (x, y, b, h) => [[x - b / 2, y], [x + b / 2, y], [x + b / 2, y + h], [x - b / 2, y + h]]; // prettier-ignore
const HOLZ = { kind: 'wood', color: '#9c7a54', worn: 0.3 };

// a door of boards, its frame, hinges and handle: x its middle, z the wall's outside
const tuer = (x, z, b, h, wenn, glas = false) => [
  box([x, h / 2 + 0.06, z - 0.005], [b - 0.02, h - 0.02, 0.034], 'door', wenn),
  ...(glas
    ? [box([x, h * 0.66 + 0.04, z + 0.008], [b - 0.24, h * 0.5, 0.016], 'pane', wenn), box([x, h * 0.66 + 0.04, z + 0.02], [0.022, h * 0.5, 0.012], 'door', wenn), box([x, h * 0.66 + 0.04, z + 0.02], [b - 0.24, 0.022, 0.012], 'door', wenn)] // prettier-ignore
    : [box([x, h * 0.22, z + 0.02], [b - 0.1, 0.1, 0.018], 'door', wenn), box([x, h * 0.84, z + 0.02], [b - 0.1, 0.1, 0.018], 'door', wenn)]), // prettier-ignore
  box([x - b / 2 - 0.035, h / 2 + 0.06, z + 0.014], [0.07, h + 0.02, 0.03], 'trim', wenn),
  box([x + b / 2 + 0.035, h / 2 + 0.06, z + 0.014], [0.07, h + 0.02, 0.03], 'trim', wenn),
  box([x, h + 0.085, z + 0.014], [b + 0.14, 0.08, 0.03], 'trim', wenn),
  box([x + b / 2 - 0.1, h * 0.52, z + 0.035], [0.03, 0.13, 0.03], 'iron', wenn),
  box([x - b / 2 + 0.16, h * 0.22, z + 0.032], [0.28, 0.035, 0.006], 'iron', wenn),
  box([x - b / 2 + 0.16, h * 0.84, z + 0.032], [0.28, 0.035, 0.006], 'iron', wenn),
];
// two leaves side by side, with long hinges (b: both together); kreuz: each with a cross in the colour of the frames, as barns have them
const fluegel = (x, z, b, h, wenn, kreuz = false) => {
  const e = b / 2;
  return [
    ...[-1, 1].flatMap(s => [
      box([x + (s * e) / 2, h / 2 + 0.06, z - 0.005], [e - 0.012, h - 0.02, 0.034], 'door', wenn),
      ...(kreuz
        ? [0.06, h / 2, h - 0.06].map(y => box([x + (s * e) / 2, y + 0.06, z + 0.02], [e - 0.03, 0.09, 0.02], 'trim', wenn)).concat([-1, 1].map(r => box([x + (s * e) / 2 + r * (e / 2 - 0.06), h / 2 + 0.06, z + 0.02], [0.09, h - 0.04, 0.02], 'trim', wenn)), bar([x + (s * e) / 2 - e / 2 + 0.1, 0.17, z + 0.02], [x + (s * e) / 2 + e / 2 - 0.1, h / 2 + 0.02, z + 0.02], [0.08, 0.018], 'trim', wenn), bar([x + (s * e) / 2 + e / 2 - 0.1, 0.17, z + 0.021], [x + (s * e) / 2 - e / 2 + 0.1, h / 2 + 0.02, z + 0.021], [0.08, 0.018], 'trim', wenn)) // prettier-ignore
        : [0.14, 0.84].map(y => box([x + s * (e - 0.17), h * y + 0.06, z + 0.02], [0.32, 0.045, 0.008], 'iron', wenn))),
    ]),
    box([x - e - 0.035, h / 2 + 0.06, z + 0.014], [0.07, h + 0.02, 0.03], 'trim', wenn),
    box([x + e + 0.035, h / 2 + 0.06, z + 0.014], [0.07, h + 0.02, 0.03], 'trim', wenn),
    box([x, h + 0.085, z + 0.014], [b + 0.14, 0.08, 0.03], 'trim', wenn),
    box([x + 0.07, h * 0.5, z + 0.03], [0.03, 0.14, 0.03], 'iron', wenn),
  ];
};
// a window with its bars, its frame and a sill
const fenster = (x, y, z, b, h, wenn = {}) => [
  box([x, y + h / 2, z - 0.01], [b - 0.02, h - 0.02, 0.012], 'pane', wenn),
  box([x, y + h / 2, z + 0.004], [0.026, h, 0.024], 'trim', wenn),
  box([x, y + h / 2, z + 0.004], [b, 0.026, 0.024], 'trim', wenn),
  box([x - b / 2 - 0.03, y + h / 2, z + 0.016], [0.06, h + 0.12, 0.03], 'trim', wenn),
  box([x + b / 2 + 0.03, y + h / 2, z + 0.016], [0.06, h + 0.12, 0.03], 'trim', wenn),
  box([x, y + h + 0.03, z + 0.016], [b + 0.12, 0.06, 0.03], 'trim', wenn),
  box([x, y - 0.03, z + 0.03], [b + 0.18, 0.04, 0.08], 'trim', wenn),
];
const B = 1.25, // half its breadth
  T = 1.3, // half its depth
  E = 1.95, // the eaves
  F = 2.72; // the ridge
const giebel = (z, holes, wenn) => wand('front', z, [[-B, 0.05], [B, 0.05], [B, E], [0, F - 0.03], [-B, E]], holes, 'wall', wenn); // prettier-ignore
const dachhaelfte = { is: 'panel', corners: [[0, F + 0.035, T + 0.22], [B + 0.24, E - 0.11, T + 0.22], [B + 0.24, E - 0.11, -T - 0.22], [0, F + 0.035, -T - 0.22]], thick: 0.045, mat: 'roof', mirror: 'x' }; // prettier-ignore
// a roof of sheet metal: the same slope, and a rib every so often (from the ridge to the eaves)
const blech = (oben, unten, von, bis, n, achse, wenn) => {
  const i = achse === 'x' ? 0 : 2,
    setz = (p, v) => p.map((q, e) => (e === i ? v : q)),
    s = (bis - von) / (n - 1);
  return bar(setz(oben, von), setz(unten, von), [0.022, 0.05], 'sheet', { repeat: { n, step: [0, 1, 2].map(e => (e === i ? s : 0)) }, ...wenn }); // prettier-ignore
};
const STOFFE = {
  sheet: { kind: 'metal', color: '#8d9396', worn: 0.2 },
  wall: { kind: 'wood', color: '#9c7a54', worn: 0.3, pattern: 'boards', joint: [0.12, 2.4] },
  roof: { kind: 'felt', color: '#4c4d4d', worn: 0.3, pattern: 'shingles', joint: [0.3, 0.16] },
  trim: { kind: 'wood', color: '#a98a62', worn: 0.2 },
  door: { kind: 'wood', color: '#8a6a47', worn: 0.3 },
  pane: { kind: 'glass', color: '#c6d3d2', clear: 0.55 },
  iron: { kind: 'metal', color: '#2c2d2e' },
  floor: { kind: 'wood', color: '#8d7350', worn: 0.4 },
};
export const hausGiebel = {
  v: 1,
  id: 'haus-giebel',
  looks:
    'a small wooden garden shed with a pitched roof|a wooden cabin|a little garden house|a log hut|an outhouse|a small concrete hut',
  kinds: { gartenhaus: 1, spielhaus: 0.5, sauna: 0.5, huehner: 0.5, teehaus: 0.4 },
  vary: { door: ['middle', 'side', 'glass', 'double', 'barn'], windows: ['two', 'none', 'one'], roof: ['shingles', 'sheet'], porch: ['no', 'yes'] }, // prettier-ignore
  knots: { y: [E, 1.5, 2.4] },
  size: [2.98, 2.78, 3.04],
  mats: STOFFE,
  parts: [
    box([0, 0.03, 0], [2 * B + 0.06, 0.1, 2 * T + 0.06], 'floor'),
    giebel(T - 0.015, [loch(0, 0.06, 0.86, 1.85)], { if: 'door=middle|glass' }),
    giebel(T - 0.015, [loch(-0.55, 0.06, 0.82, 1.82), loch(0.52, 1.0, 0.62, 0.62)], { if: ['door=side', 'windows!=none'] }), // prettier-ignore
    giebel(T - 0.015, [loch(-0.55, 0.06, 0.82, 1.82)], { if: ['door=side', 'windows=none'] }),
    giebel(T - 0.015, [loch(0, 0.06, 1.52, 1.85)], { if: 'door=double|barn' }),
    giebel(-T + 0.015, []),
    wand('side', B - 0.015, [[-T, 0.05], [T, 0.05], [T, E], [-T, E]], [loch(0, 1.0, 0.8, 0.66)], 'wall', { if: 'windows=two|one' }), // prettier-ignore
    wand(
      'side',
      B - 0.015,
      [
        [-T, 0.05],
        [T, 0.05],
        [T, E],
        [-T, E],
      ],
      [],
      'wall',
      { if: 'windows=none' }
    ),
    wand('side', -B + 0.015, [[-T, 0.05], [T, 0.05], [T, E], [-T, E]], [loch(0, 1.0, 0.8, 0.66)], 'wall', { if: 'windows=two' }), // prettier-ignore
    wand(
      'side',
      -B + 0.015,
      [
        [-T, 0.05],
        [T, 0.05],
        [T, E],
        [-T, E],
      ],
      [],
      'wall',
      { if: 'windows=none|one' }
    ),
    ...tuer(0, T, 0.84, 1.83, { if: 'door=middle' }),
    ...tuer(0, T, 0.84, 1.83, { if: 'door=glass' }, true),
    ...fluegel(0, T, 1.5, 1.83, { if: 'door=double' }),
    ...fluegel(0, T, 1.5, 1.83, { if: 'door=barn' }, true),
    ...tuer(-0.55, T, 0.8, 1.8, { if: 'door=side' }),
    ...fenster(0.52, 1.0, T, 0.6, 0.62, { if: ['door=side', 'windows!=none'] }),
    { is: 'group', use: 'side', at: [B, 0, 0], rot: [0, 90, 0], if: 'windows=two|one' },
    { is: 'group', use: 'side', at: [-B, 0, 0], rot: [0, -90, 0], if: 'windows=two' },
    bar([B, 0.05, T], [B, E - 0.02, T], [0.1, 0.1], 'trim', { mirror: 'xz' }),
    { ...dachhaelfte, if: 'roof=shingles' },
    { ...dachhaelfte, mat: 'sheet', if: 'roof=sheet' },
    { ...blech([0.02, F + 0.045, 0], [B + 0.23, E - 0.09, 0], -T - 0.19, T + 0.19, 8, 'z', { if: 'roof=sheet' }), mirror: 'x' }, // prettier-ignore
    bar([0, F + 0.05, -T - 0.24], [0, F + 0.05, T + 0.24], [0.16, 0.03], 'roof', { if: 'roof=shingles' }),
    bar([0, F + 0.055, -T - 0.24], [0, F + 0.055, T + 0.24], [0.2, 0.03], 'sheet', { if: 'roof=sheet' }),
    bar([0, F - 0.02, T + 0.215], [B + 0.24, E - 0.165, T + 0.215], [0.026, 0.13], 'trim', { mirror: 'xz' }),
    bar([B - 0.06, E - 0.05, -T - 0.2], [B - 0.06, E - 0.05, T + 0.2], [0.07, 0.1], 'trim', { mirror: 'x' }),
    // a little roof over the door, on two posts
    bar([0.95, 0, T + 1.0], [0.95, 1.95, T + 1.0], [0.1, 0.1], 'trim', { mirror: 'x', if: 'porch=yes' }),
    box([0, 2.0, T + 1.0], [2.3, 0.12, 0.08], 'trim', { if: 'porch=yes' }),
    { is: 'panel', corners: [[-1.3, 2.34, T + 0.02], [1.3, 2.34, T + 0.02], [1.3, 2.05, T + 1.22], [-1.3, 2.05, T + 1.22]], thick: 0.045, mat: 'roof', if: 'porch=yes' }, // prettier-ignore
    box([0, 0.05, T + 0.56], [2.3, 0.1, 1.1], 'floor', { if: 'porch=yes' }),
  ],
  groups: { side: fenster(0, 1.0, 0, 0.78, 0.66) },
};
// the same turned: its door under the eaves, the ridge runs across
const GIEBEL2 = [[-1.1, 0.05], [1.1, 0.05], [1.1, 2.02], [0, 2.78], [-1.1, 2.02]]; // prettier-ignore
const FRONT2 = [[-1.5, 0.05], [1.5, 0.05], [1.5, 2.02], [-1.5, 2.02]]; // prettier-ignore
export const hausTraufe = {
  v: 1,
  id: 'haus-traufe',
  like: 'haus-giebel',
  kinds: { gartenhaus: 0.9, spielhaus: 0.3, sauna: 0.4, orangerie: 0.3 },
  vary: { door: ['middle', 'side', 'glass', 'double', 'barn'], windows: ['yes', 'no'], side: ['closed', 'window'], roof: ['shingles', 'sheet'], porch: ['no', 'yes'] }, // prettier-ignore
  knots: { y: [2.02, 1.5, 2.4] },
  size: [3.5, 2.85, 2.7],
  mats: STOFFE,
  parts: [
    box([0, 0.03, 0], [3.06, 0.1, 2.26], 'floor'),
    ...[
      ['middle', [loch(0, 0.06, 0.9, 1.84)], [loch(0.98, 0.95, 0.66, 0.72), loch(-0.98, 0.95, 0.66, 0.72)]],
      ['side', [loch(-0.78, 0.06, 0.88, 1.84)], [loch(0.6, 0.95, 1.1, 0.72)]],
      ['double', [loch(0, 0.06, 1.52, 1.86)], [loch(1.16, 1.12, 0.4, 0.62), loch(-1.16, 1.12, 0.4, 0.62)]],
    ].flatMap(([d, T, G]) => [['yes', [...T, ...G]], ['no', T]].map(([w, L]) => wand('front', 1.085, FRONT2, L, 'wall', { if: [`door=${d}`, `windows=${w}`] }))), // prettier-ignore
    wand('front', 1.085, FRONT2, [loch(0, 0.06, 1.64, 1.88)], 'wall', { if: 'door=glass|barn' }),
    wand(
      'front',
      -1.085,
      [
        [-1.5, 0.05],
        [1.5, 0.05],
        [1.5, 2.02],
        [-1.5, 2.02],
      ],
      [],
      'wall'
    ),
    wand('side', 1.485, GIEBEL2, [], 'wall', { if: 'side=closed' }),
    wand('side', 1.485, GIEBEL2, [loch(0, 1.0, 0.72, 0.72)], 'wall', { if: 'side=window' }),
    wand('side', -1.485, GIEBEL2, [], 'wall', { if: 'side=closed' }),
    wand('side', -1.485, GIEBEL2, [loch(0, 1.0, 0.72, 0.72)], 'wall', { if: 'side=window' }),
    { is: 'group', use: 'side', at: [1.5, 0, 0], rot: [0, 90, 0], if: 'side=window' },
    { is: 'group', use: 'side', at: [-1.5, 0, 0], rot: [0, -90, 0], if: 'side=window' },
    ...tuer(0, 1.1, 0.88, 1.82, { if: 'door=middle' }),
    ...fenster(0.98, 0.95, 1.1, 0.64, 0.72, { if: ['door=middle', 'windows=yes'] }),
    ...fenster(-0.98, 0.95, 1.1, 0.64, 0.72, { if: ['door=middle', 'windows=yes'] }),
    ...tuer(-0.78, 1.1, 0.86, 1.82, { if: 'door=side' }),
    ...fenster(0.6, 0.95, 1.1, 1.08, 0.72, { if: ['door=side', 'windows=yes'] }),
    ...tuer(-0.41, 1.1, 0.8, 1.84, { if: 'door=glass' }, true),
    ...tuer(0.41, 1.1, 0.8, 1.84, { if: 'door=glass' }, true),
    ...fluegel(0, 1.1, 1.5, 1.83, { if: 'door=double' }),
    ...fenster(1.16, 1.12, 1.1, 0.38, 0.62, { if: ['door=double', 'windows=yes'] }),
    ...fenster(-1.16, 1.12, 1.1, 0.38, 0.62, { if: ['door=double', 'windows=yes'] }),
    ...fluegel(0, 1.1, 1.62, 1.85, { if: 'door=barn' }, true),
    bar([1.5, 0.05, 1.1], [1.5, 2.0, 1.1], [0.1, 0.1], 'trim', { mirror: 'xz' }),
    ...['roof', 'sheet'].map(m => ({ is: 'panel', corners: [[-1.74, 2.82, 0], [1.74, 2.82, 0], [1.74, 1.93, 1.34], [-1.74, 1.93, 1.34]], thick: 0.045, mat: m, mirror: 'z', if: 'roof=' + (m === 'roof' ? 'shingles' : 'sheet') })), // prettier-ignore
    { ...blech([0, 2.835, 0.02], [0, 1.955, 1.33], -1.7, 1.7, 10, 'x', { if: 'roof=sheet' }), mirror: 'z' },
    bar([-1.76, 2.84, 0], [1.76, 2.84, 0], [0.03, 0.16], 'roof', { if: 'roof=shingles' }),
    bar([-1.76, 2.845, 0], [1.76, 2.845, 0], [0.03, 0.2], 'sheet', { if: 'roof=sheet' }),
    bar([1.73, 2.77, 0], [1.73, 1.88, 1.34], [0.026, 0.13], 'trim', { mirror: 'xz' }),
    bar([-1.72, 1.9, 1.3], [1.72, 1.9, 1.3], [0.03, 0.09], 'trim', { mirror: 'z' }),
    bar([1.4, 0, 2.1], [1.4, 1.72, 2.1], [0.1, 0.1], 'trim', { mirror: 'x', if: 'porch=yes' }),
    box([0, 1.77, 2.1], [3.1, 0.12, 0.08], 'trim', { if: 'porch=yes' }),
    { is: 'panel', corners: [[-1.74, 1.98, 1.28], [1.74, 1.98, 1.28], [1.74, 1.8, 2.36], [-1.74, 1.8, 2.36]], thick: 0.045, mat: 'roof', if: 'porch=yes' }, // prettier-ignore
    box([0, 0.05, 1.68], [3.06, 0.1, 1.1], 'floor', { if: 'porch=yes' }),
  ],
  groups: { side: fenster(0, 1.0, 0, 0.7, 0.72) },
};
// of today: one slope or none, large panes
export const hausPult = {
  v: 1,
  id: 'haus-pult',
  looks: 'a modern garden shed with a flat roof|a contemporary garden office cube',
  kinds: { gartenhaus: 0.9, sauna: 0.5, pavillon: 0.2, orangerie: 0.3 },
  vary: { front: ['glass', 'door', 'wide'], roof: ['flat', 'slope'] },
  size: [3.3, 2.5, 2.7],
  mats: { ...STOFFE, wall: { ...STOFFE.wall, color: '#8b7355', pattern: 'planks', joint: [0.12, 3] }, roof: { kind: 'metal', color: '#3c3f42' }, trim: { kind: 'metal', color: '#3c3f42' }, door: { kind: 'metal', color: '#3c3f42' } }, // prettier-ignore
  parts: [
    box([0, 0.03, 0], [3.06, 0.1, 2.3], 'floor'),
    wand('front', 1.105, [[-1.5, 0.05], [1.5, 0.05], [1.5, 2.3], [-1.5, 2.3]], [loch(-0.5, 0.08, 1.7, 2.02)], 'wall', { if: 'front=glass' }), // prettier-ignore
    wand('front', 1.105, [[-1.5, 0.05], [1.5, 0.05], [1.5, 2.3], [-1.5, 2.3]], [loch(-0.8, 0.06, 0.9, 1.95), loch(0.5, 1.25, 1.3, 0.5)], 'wall', { if: 'front=door' }), // prettier-ignore
    wand('front', 1.105, [[-1.5, 0.05], [1.5, 0.05], [1.5, 2.3], [-1.5, 2.3]], [loch(0, 0.08, 2.72, 2.06)], 'wall', { if: 'front=wide' }), // prettier-ignore
    wand(
      'front',
      -1.105,
      [
        [-1.5, 0.05],
        [1.5, 0.05],
        [1.5, 2.2],
        [-1.5, 2.2],
      ],
      [],
      'wall'
    ),
    wand(
      'side',
      1.485,
      [
        [-1.12, 0.05],
        [1.12, 0.05],
        [1.12, 2.3],
        [-1.12, 2.2],
      ],
      [],
      'wall',
      { mirror: 'x' }
    ),
    box([-0.5, 1.09, 1.1], [1.66, 1.98, 0.014], 'pane', { if: 'front=glass' }),
    box([-1.32, 1.09, 1.105], [0.05, 2.0, 0.05], 'door', { if: 'front=glass', ...reihe(3, [0.82, 0, 0]) }),
    box([-0.5, 0.11, 1.105], [1.7, 0.06, 0.05], 'door', { if: 'front=glass', ...reihe(2, [0, 1.95, 0]) }),
    box([0, 1.11, 1.1], [2.7, 2.02, 0.014], 'pane', { if: 'front=wide' }),
    box([-1.34, 1.11, 1.105], [0.05, 2.04, 0.05], 'door', { if: 'front=wide', ...reihe(4, [0.8933, 0, 0]) }),
    box([0, 0.11, 1.105], [2.72, 0.06, 0.05], 'door', { if: 'front=wide', ...reihe(2, [0, 1.99, 0]) }),
    ...tuer(-0.8, 1.12, 0.88, 1.93, { if: 'front=door' }),
    box([0.5, 1.5, 1.1], [1.28, 0.48, 0.014], 'pane', { if: 'front=door' }),
    box([0.5, 1.25, 1.12], [1.38, 0.05, 0.04], 'trim', { if: 'front=door', ...reihe(2, [0, 0.5, 0]) }),
    box([-0.165, 1.5, 1.12], [0.05, 0.5, 0.04], 'trim', { if: 'front=door', ...reihe(3, [0.665, 0, 0]) }),
    box([0, 2.37, 0.06], [3.3, 0.16, 2.66], 'roof', { if: 'roof=flat' }),
    { is: 'panel', corners: [[-1.68, 2.52, 1.48], [1.68, 2.52, 1.48], [1.68, 2.2, -1.32], [-1.68, 2.2, -1.32]], thick: 0.1, mat: 'roof', if: 'roof=slope' }, // prettier-ignore
  ],
};

// the cube of these years: dark boards, a flat roof, glass from the floor to the roof. What stands behind the glass makes three things of it: a sauna (after the person's picture of
// 1 January 2027), a room, a study
const KUBUS = {
  wall: { kind: 'wood', color: '#3b3a3a', worn: 0.1, pattern: 'boards', joint: [0.12, 2.4] },
  trim: { kind: 'metal', color: '#2b2c2e', gloss: 0.35 },
  pane: { kind: 'glass', color: '#dfeaec', clear: 0.9 },
  inner: { kind: 'wood', color: '#d9b98c', pattern: 'planks', joint: [2.4, 0.1] },
  floor: { kind: 'wood', color: '#c9a877', pattern: 'planks', joint: [2.4, 0.14] },
  felt: { kind: 'felt', color: '#4a4b4c' },
};
// one front: glass from a to b, n panes, frames between them or only a gap (a sauna's door has none), and boards for the rest of it
const glasfront = (a, b, n, rahmen, wenn) => {
  const g = (b - a) / n,
    z = 1.14;
  return [
    ...Array.from({ length: n }, (_, i) => box([a + g * (i + 0.5), 1.27, z], [g - 0.016, 2.2, 0.012], 'pane', wenn)),
    box([(a + b) / 2, 0.145, z], [b - a + 0.05, 0.05, 0.06], 'trim', { ...wenn, ...reihe(2, [0, 2.245, 0]) }),
    box([a, 1.27, z], [0.05, 2.28, 0.06], 'trim', {
      ...wenn,
      ...reihe(rahmen ? n + 1 : 2, [rahmen ? g : b - a, 0, 0]),
    }),
    ...[[-1.53, a - 0.025], [b + 0.025, 1.53]].filter(([u, v]) => v - u > 0.1).flatMap(([u, v]) => [box([(u + v) / 2, 1.28, 1.13], [v - u, 2.32, 0.07], 'wall', wenn), box([(u + v) / 2, 1.28, 1.085], [v - u - 0.06, 2.3, 0.02], 'inner', wenn)]), // prettier-ignore
  ];
};
// (s: which side the glass is on, -1 left)
const griff = (x, wenn) => box([x, 1.15, 1.18], [0.03, 0.5, 0.035], 'grip', wenn);
const kubus = ({ id, name, looks, kinds, rahmen, pipe, innen, mats }) => ({
  v: 1,
  id,
  name,
  looks,
  kinds,
  vary: { front: ['left', 'right', 'wide', 'middle', 'door'], side: ['closed', 'left', 'right'], roof: ['flat', 'slope'], porch: ['no', 'yes'], ...(pipe ? { pipe: ['yes', 'no'] } : {}) }, // prettier-ignore
  knots: { y: [2.3, 1.9, 2.9] },
  give: [0.35, 0.3],
  size: [3.3, 2.57, 2.62],
  mats: { ...KUBUS, grip: { kind: 'wood', color: '#e2c79c' }, ...mats },
  parts: [
    box([0, 0.06, 0], [3.04, 0.12, 2.34], 'trim'),
    box([0, 0.14, 0], [2.9, 0.04, 2.2], 'floor'),
    box([0, 1.28, -1.15], [3.06, 2.32, 0.06], 'wall'),
    box([0, 1.28, -1.1], [2.9, 2.3, 0.03], 'inner'),
    ...[-1, 1].flatMap(s => {
      const da = s < 0 ? 'left' : 'right';
      return [
        box([s * 1.5, 1.28, 0], [0.06, 2.32, 2.36], 'wall', { if: 'side!=' + da }),
        box([s * 1.45, 1.28, 0], [0.03, 2.3, 2.2], 'inner', { if: 'side!=' + da }),
        // (the corner all in glass: the back half stays closed)
        box([s * 1.5, 1.28, -0.64], [0.06, 2.32, 1.08], 'wall', { if: 'side=' + da }),
        box([s * 1.45, 1.28, -0.6], [0.03, 2.3, 1.0], 'inner', { if: 'side=' + da }),
        box([s * 1.5, 1.27, 0.5], [0.012, 2.2, 1.16], 'pane', { if: 'side=' + da }),
        box([s * 1.5, 0.145, 0.52], [0.06, 0.05, 1.24], 'trim', { if: 'side=' + da, ...reihe(2, [0, 2.245, 0]) }),
      ];
    }),
    ...glasfront(-1.455, 0.425, 2, rahmen, { if: 'front=left' }),
    ...glasfront(-0.425, 1.455, 2, rahmen, { if: 'front=right' }),
    ...glasfront(-1.455, 1.455, 3, rahmen, { if: 'front=wide' }),
    ...glasfront(-0.95, 0.95, 2, rahmen, { if: 'front=middle' }),
    ...glasfront(-0.42, 0.42, 1, rahmen, { if: 'front=door' }),
    griff(-0.42, { if: 'front=left|wide' }),
    griff(0.42, { if: 'front=right' }),
    griff(0.07, { if: 'front=middle' }),
    griff(0.33, { if: 'front=door' }),
    box([0, 2.39, 0], [2.94, 0.03, 2.3], 'inner'),
    box([0, 2.48, 0], [3.3, 0.16, 2.62], 'trim', { if: ['roof=flat', 'porch=no'] }),
    box([0, 2.566, 0], [3.2, 0.02, 2.52], 'felt', { if: ['roof=flat', 'porch=no'] }),
    // (… drawn forward over a place to sit, on two posts)
    box([0, 2.48, 0.6], [3.3, 0.16, 3.82], 'trim', { if: ['roof=flat', 'porch=yes'] }),
    box([0, 2.566, 0.6], [3.2, 0.02, 3.72], 'felt', { if: ['roof=flat', 'porch=yes'] }),
    box([1.53, 1.2, 2.4], [0.1, 2.42, 0.1], 'trim', { mirror: 'x', if: 'porch=yes' }),
    box([0, 0.06, 1.83], [3.2, 0.12, 1.32], 'deck', { if: 'porch=yes' }),
    ...[['no', 1.42, 2.72], ['yes', 2.5, 2.83]].map(([w, z, y]) => ({ is: 'panel', corners: [[-1.65, y, z], [1.65, y, z], [1.65, 2.47, -1.34], [-1.65, 2.47, -1.34]], thick: 0.13, mat: 'trim', if: ['roof=slope', 'porch=' + w] })), // prettier-ignore
    wand('side', 1.5, [[-1.18, 2.4], [1.16, 2.4], [1.16, 2.6], [-1.18, 2.42]], [], 'wall', { thick: 0.06, mirror: 'x', if: 'roof=slope' }), // prettier-ignore
    box([0, 2.52, 1.13], [3.06, 0.2, 0.07], 'wall', { if: 'roof=slope' }),
    ...innen,
  ],
});
// its inside, and the same the other way round when the glass is on the right
const beide = f => [...f(1, { if: 'front!=right' }), ...f(-1, { if: 'front=right' })];
export const kubusSauna = kubus({
  id: 'kubus-sauna',
  name: 'Gartensauna',
  looks: 'a modern garden sauna with a glass front|a black sauna cabin with wooden benches behind a large window|a small square outdoor sauna house', // prettier-ignore
  kinds: { sauna: 1, gartenhaus: 0.5 },
  rahmen: false,
  pipe: true,
  mats: {
    bank: { kind: 'wood', color: '#e2c79c' },
    oven: { kind: 'metal', color: '#26272a', gloss: 0.3 },
    stone: { kind: 'stone', color: '#77736d' },
    light: { kind: 'glow', color: '#ffc98a' },
    deck: { kind: 'wood', color: '#9c8364', pattern: 'planks', joint: [2.4, 0.14], worn: 0.3 },
  },
  innen: [
    // (two benches one above the other, what one leans against, a strip of light under each)
    ...beide((s, wenn) => [
      box([-0.15 * s, 0.95, -0.78], [2.5, 0.03, 0.09], 'bank', { ...wenn, ...reihe(6, [0, 0, 0.1]) }),
      box([-0.15 * s, 0.5, -0.25], [2.5, 0.03, 0.09], 'bank', { ...wenn, ...reihe(5, [0, 0, 0.1]) }),
      box([-0.15 * s, 0.72, -0.24], [2.5, 0.42, 0.02], 'inner', wenn),
      box([-0.15 * s, 0.33, 0.17], [2.5, 0.3, 0.02], 'inner', wenn),
      box([-0.15 * s, 1.35, -1.05], [2.5, 0.09, 0.03], 'bank', { ...wenn, ...reihe(2, [0, 0.2, 0]) }),
      box([-0.15 * s, 0.88, -0.27], [2.4, 0.02, 0.02], 'light', wenn),
      box([-0.15 * s, 1.62, -1.06], [2.4, 0.02, 0.02], 'light', wenn),
      box([1.1 * s, 0.5, 0.55], [0.45, 0.7, 0.4], 'oven', wenn),
      { is: 'ball', at: [1.1 * s - 0.12, 0.89, 0.45], size: [0.13, 0.1, 0.12], mat: 'stone', repeat: [{ n: 3, step: [0.12, 0.01, 0] }, { n: 3, step: [0.01, 0, 0.1] }], ...wenn }, // prettier-ignore
    ]),
    ...[1, -1].flatMap(s => {
      const wenn = { if: ['pipe=yes', s > 0 ? 'front!=right' : 'front=right'] };
      return [
        bar([1.1 * s, 0.8, 0.5], [1.1 * s, 3.0, 0.5], 0.13, 'trim', { round: true, ...wenn }),
        { is: 'lathe', at: [1.1 * s, 0.5], profile: [[0.11, 3.0], [0.11, 3.05], [0.02, 3.1]], mat: 'trim', ...wenn }, // prettier-ignore
      ];
    }),
  ],
});
const DIELE = { deck: { kind: 'wood', color: '#9c8364', pattern: 'planks', joint: [2.4, 0.14], worn: 0.3 }, inner: { kind: 'wood', color: '#e4dccb', pattern: 'boards', joint: [0.14, 2.4] }, grip: { kind: 'metal', color: '#3a3b3d' } }; // prettier-ignore
export const kubusZimmer = kubus({
  id: 'kubus-zimmer',
  name: 'Modernes Gartenhaus',
  looks: 'a modern garden room with a glass front and a flat roof|a garden studio with sliding glass doors|a small modern pavilion with large windows', // prettier-ignore
  kinds: { gartenhaus: 0.9, orangerie: 0.4, pavillon: 0.3, sauna: 0.3 },
  rahmen: true,
  mats: DIELE,
  innen: [],
});
export const kubusBuero = kubus({
  id: 'kubus-buero',
  name: 'Gartenbüro',
  looks: 'a garden office with a desk behind a large window|a backyard office shed with a desk and a chair inside', // prettier-ignore
  kinds: { gartenhaus: 0.7 },
  rahmen: true,
  mats: { ...DIELE, desk: { kind: 'wood', color: '#c79a63' }, leg: { kind: 'metal', color: '#2c2d2f' }, seat: { kind: 'cloth', color: '#4d5b66' }, lamp: { kind: 'glow', color: '#ffe2b0' } }, // prettier-ignore
  innen: beide((s, wenn) => [
    box([-0.5 * s, 0.89, -0.62], [1.6, 0.04, 0.74], 'desk', wenn),
    ...[-1, 1].flatMap(e => [bar([-0.5 * s + e * 0.72, 0.16, -0.93], [-0.5 * s + e * 0.72, 0.87, -0.93], [0.04, 0.04], 'leg', wenn), bar([-0.5 * s + e * 0.72, 0.16, -0.31], [-0.5 * s + e * 0.72, 0.87, -0.31], [0.04, 0.04], 'leg', wenn)]), // prettier-ignore
    box([-0.5 * s, 1.12, -0.84], [0.62, 0.36, 0.03], 'leg', wenn),
    box([-0.5 * s, 0.92, -0.84], [0.2, 0.03, 0.16], 'leg', wenn),
    box([-0.45 * s, 0.62, 0.02], [0.46, 0.06, 0.44], 'seat', wenn),
    box([-0.45 * s, 0.93, 0.24], [0.42, 0.42, 0.05], 'seat', wenn),
    bar([-0.45 * s, 0.2, 0.02], [-0.45 * s, 0.6, 0.02], 0.05, 'leg', { round: true, ...wenn }),
    box([-0.45 * s, 0.19, 0.02], [0.5, 0.04, 0.07], 'leg', wenn),
    box([-0.45 * s, 0.19, 0.02], [0.07, 0.04, 0.5], 'leg', wenn),
    bar([0.1 * s, 0.91, -0.8], [0.1 * s, 1.3, -0.8], 0.02, 'leg', { round: true, ...wenn }),
    { is: 'ball', at: [0.1 * s, 1.34, -0.8], size: [0.16, 0.14, 0.16], mat: 'lamp', ...wenn },
  ]),
});

// a greenhouse: bars and panes, a door in its gable, sometimes on a low wall of brick
const gb = 1.2,
  gt = 1.6,
  ge = 1.62,
  gf = 2.35;
export const gewaechshaus = {
  v: 1,
  id: 'gewaechshaus',
  looks: 'a glass greenhouse with a pitched roof|a small greenhouse',
  kinds: { gewaechshaus: 1, altglas: 0.8, orangerie: 0.7 },
  vary: { base: ['none', 'brick'], bays: [5, 4, 7], door: ['one', 'two'] },
  knots: { y: [ge, 1.2, 2.0] },
  turns: 180,
  size: [2.5, 2.45, 3.3],
  mats: { frame: { kind: 'metal', color: '#4e5a52', gloss: 0.3 }, pane: { kind: 'glass', color: '#d5e0dc', clear: 0.72 }, base: { kind: 'brick', color: '#9c5a44' }, soil: { kind: 'soil', color: '#4b3a2c' }, bench: { ...HOLZ } }, // prettier-ignore
  parts: [
    box([0, 0.02, 0], [2 * gb - 0.1, 0.03, 2 * gt - 0.1], 'soil'),
    box([gb - 0.06, 0.24, 0], [0.12, 0.48, 2 * gt], 'base', { mirror: 'x', if: 'base=brick' }),
    box([0, 0.24, -gt + 0.06], [2 * gb - 0.24, 0.48, 0.12], 'base', { if: 'base=brick' }),
    box([gb - 0.42, 0.24, gt - 0.06], [0.6, 0.48, 0.12], 'base', { mirror: 'x', if: 'base=brick' }),
    bar([gb, 0.04, -gt], [gb, 0.04, gt], [0.06, 0.06], 'frame', { mirror: 'x' }),
    bar([-gb, 0.04, -gt], [gb, 0.04, -gt], [0.06, 0.06], 'frame', { mirror: 'z' }),
    bar([gb, ge, -gt - 0.02], [gb, ge, gt + 0.02], [0.05, 0.06], 'frame', { mirror: 'x' }),
    bar([0, gf, -gt - 0.03], [0, gf, gt + 0.03], [0.06, 0.07], 'frame'),
    bar([gb, 0.04, -gt], [gb, ge, -gt], [0.035, 0.035], 'frame', { mirror: 'x', n: 'bays', ...reihe(6, [0, 0, (2 * gt) / 5]) }), // prettier-ignore
    bar([gb, ge, -gt], [0, gf, -gt], [0.035, 0.035], 'frame', { mirror: 'x', n: 'bays', ...reihe(6, [0, 0, (2 * gt) / 5]) }), // prettier-ignore
    bar([gb, 0.85, -gt], [gb, 0.85, gt], [0.025, 0.025], 'frame', { mirror: 'x' }),
    bar([0.42, 0.04, gt], [0.42, 2.05, gt], [0.04, 0.04], 'frame', { mirror: 'xz' }),
    bar([-0.42, 1.98, gt], [0.42, 1.98, gt], [0.04, 0.04], 'frame', { mirror: 'z' }),
    bar([0.42, 1.0, gt], [gb, 1.0, gt], [0.025, 0.025], 'frame', { mirror: 'xz' }),
    bar([0, 0.04, gt], [0, 1.98, gt], [0.03, 0.03], 'frame', { if: 'door=two' }),
    bar([-0.42, 0.95, gt + 0.01], [0.42, 0.95, gt + 0.01], [0.035, 0.03], 'frame', { mirror: 'z' }),
    box([0.34, 1.05, gt + 0.03], [0.02, 0.14, 0.04], 'frame'),
    { is: 'panel', corners: [[gb, 0.06, -gt], [gb, 0.06, gt], [gb, ge, gt], [gb, ge, -gt]], thick: 0.006, mat: 'pane', mirror: 'x' }, // prettier-ignore
    { is: 'panel', corners: [[gb + 0.02, ge + 0.012, -gt], [gb + 0.02, ge + 0.012, gt], [0, gf + 0.03, gt], [0, gf + 0.03, -gt]], thick: 0.006, mat: 'pane', mirror: 'x' }, // prettier-ignore
    { is: 'plate', plane: 'front', at: gt, thick: 0.006, outline: [[-gb, 0.06], [gb, 0.06], [gb, ge], [0, gf], [-gb, ge]], mat: 'pane', mirror: 'z' }, // prettier-ignore
    box([gb - 0.36, 0.72, 0], [0.55, 0.03, 2 * gt - 0.5], 'bench', { mirror: 'x' }),
    bar([gb - 0.14, 0, -1.2], [gb - 0.14, 0.71, -1.2], [0.05, 0.05], 'bench', { mirror: 'x', ...reihe(3, [0, 0, 1.2]) }), // prettier-ignore
    bar([gb - 0.6, 0, -1.2], [gb - 0.6, 0.71, -1.2], [0.05, 0.05], 'bench', { mirror: 'x', ...reihe(3, [0, 0, 1.2]) }), // prettier-ignore
    { is: 'plant', kind: 'herb', at: [gb - 0.36, 0.73, -1.05], size: [0.4, 0.38, 0.5], color: '#5f8347', mirror: 'x', ...reihe(4, [0, 0, 0.7]) }, // prettier-ignore
  ],
};

// posts and a roof, open all round: a pyramid, or a gable
const dachVier = (r, y, f) => ({ is: 'panel', corners: [[-r, y, r], [r, y, r], [0, f, 0]], thick: 0.05, mat: 'roof', repeat: { n: 4, around: [0, 0, 0], axis: 'y', angle: 360 } }); // prettier-ignore
export const pavillonDach = {
  v: 1,
  id: 'pavillon-dach',
  looks: 'a square wooden gazebo with a tiled roof|an open pavilion with four posts and a roof',
  kinds: { pavillon: 1, pergola: 0.3, teehaus: 0.6 },
  vary: { rail: ['no', 'yes'], braces: ['yes', 'no'] },
  knots: { y: [2.15, 1.7, 2.6] },
  turns: 180,
  size: [3.7, 3.25, 3.7],
  mats: { post: { ...HOLZ }, roof: { kind: 'clay', color: '#7c5646', pattern: 'shingles', joint: [0.25, 0.3] }, floor: { ...STOFFE.floor } }, // prettier-ignore
  parts: [
    box([0, 0.05, 0], [3.1, 0.1, 3.1], 'floor'),
    bar([1.4, 0.05, 1.4], [1.4, 2.12, 1.4], [0.14, 0.14], 'post', { mirror: 'xz' }),
    bar([-1.55, 2.16, 1.4], [1.55, 2.16, 1.4], [0.09, 0.16], 'post', { mirror: 'z' }),
    bar([1.4, 2.16, -1.55], [1.4, 2.16, 1.55], [0.09, 0.16], 'post', { mirror: 'x' }),
    bar([1.4, 1.66, 1.4], [0.94, 2.1, 1.4], [0.06, 0.1], 'post', { mirror: 'xz', if: 'braces=yes' }),
    bar([1.4, 1.66, 1.4], [1.4, 2.1, 0.94], [0.06, 0.1], 'post', { mirror: 'xz', if: 'braces=yes' }),
    bar([1.78, 2.06, 1.78], [0, 3.16, 0], [0.07, 0.1], 'post', { mirror: 'xz' }),
    dachVier(1.84, 2.12, 3.24),
    bar([0, 3.16, 0], [0, 3.42, 0], 0.09, 'post', { end: 0.02, round: true }),
    bar([1.33, 0.95, 1.4], [-1.33, 0.95, 1.4], [0.05, 0.09], 'post', { if: 'rail=yes', repeat: { n: 3, around: [0, 0, 0], axis: 'y', angle: 180 } }), // prettier-ignore
    bar([1.33, 0.2, 1.4], [-1.33, 0.2, 1.4], [0.04, 0.06], 'post', { if: 'rail=yes', repeat: { n: 3, around: [0, 0, 0], axis: 'y', angle: 180 } }), // prettier-ignore
    { is: 'group', use: 'rail', if: 'rail=yes', at: [0, 0, 0], repeat: { n: 3, around: [0, 0, 0], axis: 'y', angle: 180 } }, // prettier-ignore
  ],
  groups: { rail: [bar([-1.2, 0.22, 1.4], [-1.2, 0.92, 1.4], [0.03, 0.03], 'post', reihe(17, [0.15, 0, 0]))] },
};
const ecke = (r, n, k) => [r * Math.sin(((k + 0.5) * 2 * Math.PI) / n), r * Math.cos(((k + 0.5) * 2 * Math.PI) / n)];
function vieleck(n, id, kinds, looks) {
  const r = 1.55,
    [x, z] = ecke(r, n, 0),
    [X, Z] = ecke(r + 0.32, n, 0),
    ring = { repeat: { n, around: [0, 0, 0], axis: 'y', angle: 360 } },
    // the railing leaves one side open
    zaun = { repeat: { n: n - 1, around: [0, 0, 0], axis: 'y', angle: 360 - 720 / n } },
    h = Math.floor((2 * x - 0.1) / 0.12);
  return {
    v: 1,
    id,
    kinds,
    looks,
    vary: { rail: ['yes', 'no'] },
    knots: { y: [2.2, 1.8, 2.7] },
    turns: 360,
    size: [2 * (r + 0.32), 3.5, 2 * (r + 0.32)],
    mats: { post: { kind: 'paint', color: '#eceae3', worn: 0.15 }, roof: { kind: 'wood', color: '#6f6254', pattern: 'shingles', joint: [0.14, 0.18] }, floor: { ...STOFFE.floor } }, // prettier-ignore
    groups: {
      rail: [
        bar([-x + 0.05, 1.02, -z], [x - 0.05, 1.02, -z], [0.06, 0.09], 'post'),
        bar([-x + 0.05, 0.27, -z], [x - 0.05, 0.27, -z], [0.05, 0.07], 'post'),
        bar([-x + 0.12, 0.28, -z], [-x + 0.12, 1.0, -z], [0.032, 0.032], 'post', reihe(h, [(2 * x - 0.24) / (h - 1), 0, 0])), // prettier-ignore
      ],
    },
    parts: [
      { is: 'lathe', at: [0, 0], profile: [[0, 0], [r + 0.16, 0], [r + 0.16, 0.14], [0, 0.14]], sides: n, mat: 'floor', rot: [0, 180 / n, 0] }, // prettier-ignore
      bar([x, 0.12, z], [x, 2.2, z], [0.11, 0.11], 'post', ring),
      bar([-x, 2.24, z], [x, 2.24, z], [0.07, 0.15], 'post', ring),
      { is: 'tube', path: [[-x + 0.06, 1.86, z], [-x * 0.5, 2.06, z], [0, 2.14, z], [x * 0.5, 2.06, z], [x - 0.06, 1.86, z]], thick: [0.05, 0.07], round: false, mat: 'post', ...ring }, // prettier-ignore
      {
        is: 'panel',
        corners: [
          [-X, 2.24, Z],
          [X, 2.24, Z],
          [0, 3.3, 0],
        ],
        thick: 0.05,
        mat: 'roof',
        ...ring,
      },
      bar([0, 3.2, 0], [0, 3.62, 0], 0.1, 'post', { end: 0.02, round: true }),
      { is: 'ball', at: [0, 3.36, 0], size: [0.16, 0.14, 0.16], mat: 'post' },
      { is: 'group', use: 'rail', at: [0, 0, 0], rot: [0, 360 / n, 0], if: 'rail=yes', ...zaun },
    ],
  };
}
export const pavillonSechs = vieleck(
  6,
  'pavillon-sechs',
  { pavillon: 1, teehaus: 0.4 },
  'a hexagonal wooden gazebo with railings'
);
export const pavillonAcht = vieleck(8, 'pavillon-acht', { pavillon: 0.95, teehaus: 0.3 }, 'a white octagonal gazebo');
export const pavillonStoff = {
  v: 1,
  id: 'pavillon-stoff',
  looks: 'a metal gazebo with a fabric canopy|a party tent pavilion',
  kinds: { pavillon: 0.9, segel: 0.5, schirm: 0.3 },
  vary: { curtains: ['no', 'yes'] },
  knots: { y: [2.02, 1.7, 2.4] },
  turns: 180,
  size: [3.2, 2.75, 3.2],
  mats: { frame: { kind: 'metal', color: '#3a3c3d' }, cloth: { kind: 'cloth', color: '#ddd3bf' } },
  parts: [
    bar([1.5, 0, 1.5], [1.5, 2.02, 1.5], [0.05, 0.05], 'frame', { mirror: 'xz' }),
    bar([-1.5, 2.02, 1.5], [1.5, 2.02, 1.5], [0.03, 0.04], 'frame', { mirror: 'z' }),
    bar([1.5, 2.02, -1.5], [1.5, 2.02, 1.5], [0.03, 0.04], 'frame', { mirror: 'x' }),
    { is: 'panel', corners: [[-1.56, 2.05, 1.56], [1.56, 2.05, 1.56], [0.2, 2.62, 0.2], [-0.2, 2.62, 0.2]], thick: 0.006, sag: 0.05, mat: 'cloth', repeat: { n: 4, around: [0, 0, 0], axis: 'y', angle: 360 } }, // prettier-ignore
    { is: 'panel', corners: [[-0.34, 2.62, 0.34], [0.34, 2.62, 0.34], [0, 2.78, 0]], thick: 0.006, mat: 'cloth', repeat: { n: 4, around: [0, 0, 0], axis: 'y', angle: 360 } }, // prettier-ignore
    { is: 'panel', corners: [[-1.57, 2.06, 1.57], [1.57, 2.06, 1.57], [1.57, 1.86, 1.58], [-1.57, 1.86, 1.58]], thick: 0.005, mat: 'cloth', repeat: { n: 4, around: [0, 0, 0], axis: 'y', angle: 360 } }, // prettier-ignore
    { is: 'loft', rings: [[1.42, 0.05, 1.42, 0.3, 0.3, 0], [1.42, 0.9, 1.42, 0.16, 0.16, 0], [1.42, 1.1, 1.42, 0.12, 0.12, 0], [1.42, 1.9, 1.42, 0.34, 0.34, 0]], mat: 'cloth', mirror: 'xz', if: 'curtains=yes' }, // prettier-ignore
  ],
};
// a seat with a little roof, lattice at its sides
export const laubeSitz = {
  v: 1,
  id: 'laube-sitz',
  looks: 'a garden arbor with a bench inside|a wooden seat under a small roof',
  kinds: { rosenbogen: 0.7, bank: 0.35, pergola: 0.5, pavillon: 0.6, schaukel: 0.3 },
  vary: { top: ['rafters', 'gable', 'arched'], sides: ['rails', 'lattice'] },
  size: [1.75, 2.2, 0.85],
  mats: { frame: { ...HOLZ }, seat: { ...HOLZ }, roof: { ...HOLZ } },
  parts: [
    bar([0.72, 0, 0.3], [0.72, 2.0, 0.3], [0.07, 0.07], 'frame', { mirror: 'xz' }),
    box([0, 0.43, -0.18], [1.38, 0.026, 0.1], 'seat', reihe(5, [0, 0, 0.115])),
    box([0, 0.37, 0.29], [1.38, 0.09, 0.03], 'seat'),
    box([0, 0.37, -0.27], [1.38, 0.09, 0.03], 'seat'),
    box([0, 0.56, -0.28], [1.38, 0.08, 0.022], 'seat', reihe(5, [0, 0.115, 0])),
    box([0, 1.16, -0.3], [1.44, 0.07, 0.03], 'frame'),
    box([0.72, 0.66, 0], [0.06, 0.05, 0.56], 'frame', { mirror: 'x' }),
    bar([0.72, 0.24, -0.28], [0.72, 0.24, 0.28], [0.03, 0.05], 'frame', { mirror: 'x', if: 'sides=rails', ...reihe(7, [0, 0.27, 0]) }), // prettier-ignore
    bar([0.72, 0.2, -0.28], [0.72, 0.76, 0.28], [0.012, 0.028], 'frame', { mirror: 'xz', if: 'sides=lattice', ...reihe(6, [0, 0.235, 0]) }), // prettier-ignore
    box([0, 2.04, 0.3], [1.74, 0.09, 0.045], 'frame', { mirror: 'z', if: 'top=rafters|gable' }),
    box([-0.7, 2.12, 0], [0.04, 0.08, 0.86], 'roof', { if: 'top=rafters', ...reihe(7, [0.2333, 0, 0]) }),
    { is: 'panel', corners: [[0, 2.42, 0.42], [0.92, 2.04, 0.42], [0.92, 2.04, -0.42], [0, 2.42, -0.42]], thick: 0.03, mat: 'roof', mirror: 'x', if: 'top=gable' }, // prettier-ignore
    { is: 'tube', path: [[-0.72, 1.98, 0.3], [-0.4, 2.2, 0.3], [0, 2.28, 0.3], [0.4, 2.2, 0.3], [0.72, 1.98, 0.3]], thick: [0.045, 0.07], round: false, mat: 'frame', mirror: 'z', if: 'top=arched' }, // prettier-ignore
    bar([-0.6, 2.1, -0.36], [-0.6, 2.1, 0.36], [0.05, 0.02], 'roof', { mirror: 'x', if: 'top=arched' }),
    bar([0.32, 2.255, -0.36], [0.32, 2.255, 0.36], [0.05, 0.02], 'roof', { mirror: 'x', if: 'top=arched' }),
    bar([0, 2.32, -0.36], [0, 2.32, 0.36], [0.05, 0.02], 'roof', { if: 'top=arched' }),
  ],
};
