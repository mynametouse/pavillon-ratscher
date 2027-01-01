// Patterns of the cube: a sauna, a garden room, a study behind a front of glass. Metres, x to the right, y up, z to the front (docs/planer/ideen.md, „Das Musterbuch“).
const box = (at, size, mat, m = {}) => ({ is: 'box', at, size, mat, ...m }),
  bar = (from, to, thick, mat, m = {}) => ({ is: 'bar', from, to, thick, mat, ...m }),
  reihe = (n, step) => ({ repeat: { n, step } }),
  wand = (plane, at, outline, holes, mat, m = {}) => ({ is: 'plate', plane, at, thick: 0.03, outline, ...(holes && holes.length ? { holes } : {}), mat, ...m }); // prettier-ignore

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
