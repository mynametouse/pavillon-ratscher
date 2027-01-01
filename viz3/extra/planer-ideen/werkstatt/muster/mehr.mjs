// Patterns for what 34 photographs of strangers showed and the book did not know: a kitchen, a dining set, a pond, a trough, a swing seat in a frame … Metres, x to the right, y up, z to the
// front (docs/planer/ideen-bauen.md).
const W = { kind: 'wood', color: '#9c7a54', worn: 0.3 },
  HELL = { kind: 'wood', color: '#b9966a', worn: 0.15 },
  EISEN = { kind: 'metal', color: '#2c2d2e', worn: 0.15, gloss: 0.35 },
  STAHL = { kind: 'metal', color: '#b9bcbd', gloss: 0.6 },
  STEIN = { kind: 'stone', color: '#a8a295', worn: 0.4 },
  ERDE = { kind: 'soil', color: '#43352a' },
  WASSER = { kind: 'water', color: '#4f6a6e' },
  GRUEN = '#587f42';
const box = (at, size, mat, m = {}) => ({ is: 'box', at, size, mat, ...m }),
  bar = (from, to, thick, mat, m = {}) => ({ is: 'bar', from, to, thick, mat, ...m }),
  rund = (from, to, thick, mat, m = {}) => bar(from, to, thick, mat, { round: true, ...m }),
  rohr = (path, thick, mat, m = {}) => ({ is: 'tube', path, thick, mat, ...m }),
  dreh = (profile, mat, m = {}) => ({ is: 'lathe', at: [0, 0], profile, mat, ...m }),
  tafel = (corners, thick, mat, m = {}) => ({ is: 'panel', corners, thick, mat, ...m }),
  brett = (plane, at, thick, outline, mat, m = {}) => ({ is: 'plate', plane, at, thick, outline, mat, ...m }),
  grp = (use, at, m = {}) => ({ is: 'group', use, at, ...m }),
  kraut = (kind, at, size, m = {}) => ({ is: 'plant', kind, at, size, color: GRUEN, ...m }),
  reihe = (n, step) => ({ repeat: { n, step } }),
  ring = (n, m = {}) => ({ repeat: { n, around: [0, 0, 0], angle: 360, ...m } }),
  wenn = (w, L) => L.map(p => ({ ...p, if: p.if ? [p.if, w].flat() : w })),
  rad = g => (g * Math.PI) / 180,
  r3 = v => Math.round(v * 1e3) / 1e3;
// numbers that look thrown, the same every time
const wurf = n => ((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1; // prettier-ignore
// a stone of this breadth, height and depth, standing on the ground
const stein = (b, h, t, mat, e = 0.45) => ({ is: 'loft', rings: [[0, 0, 0, b * 0.9, t * 0.9, e], [0.01 * b, 0.18 * h, 0, b, t, e + 0.05], [-0.015 * b, 0.62 * h, 0.01 * t, 0.96 * b, 0.95 * t, e, 4], [0, 0.9 * h, 0, 0.78 * b, 0.76 * t, e - 0.1, -3], [0, h, 0, 0.42 * b, 0.42 * t, e - 0.15]].map(r => r.map(r3)), mat }); // prettier-ignore
// flowers and green in a row from x0 to x1
const beet = (x0, x1, y, t, hoch, bluete, m = {}) => {
  const n = Math.max(2, Math.round((x1 - x0) / 0.34));
  return Array.from({ length: n }, (_, i) => kraut(bluete && i % 2 === 0 ? 'flower' : i % 3 === 1 ? 'grass' : bluete ? 'flower' : 'shrub', [r3(x0 + ((i + 0.5) / n) * (x1 - x0)), y, r3((wurf(i + n) - 0.5) * 0.2 * t)], [r3(((x1 - x0) / n) * 1.35), r3(hoch * (0.8 + 0.4 * wurf(i * 3 + n))), r3(t * 0.95)], { ...(bluete ? { bloom: [bluete, '#e7e2e6', '#d9b44a'][i % 3] } : {}), ...m })); // prettier-ignore
};

// ---------------- beds and troughs ----------------
export const hochbeetStein = {
  v: 1,
  id: 'hochbeet-stein',
  name: 'Gemauertes Hochbeet',
  looks: 'a raised garden bed built of bricks|a stone raised bed with plants|a raised planter made of concrete blocks',
  kinds: { hochbeet: 1, steinmauer: 0.5, gemuesebeet: 0.3, staudenbeet: 0.3 },
  vary: { wall: ['brick', 'stone', 'block'], plants: ['green', 'flowers', 'none'], cap: ['yes', 'no'] },
  knots: { y: [0.5, 0.22, 0.85] },
  turns: 180,
  give: [0.45, 0.35],
  mats: {
    ziegel: { kind: 'brick', color: '#9a5f4a' },
    feld: { kind: 'brick', color: '#a39c8e', color2: '#c3bdb0', joint: [0.26, 0.15], worn: 0.6 },
    block: { kind: 'brick', color: '#a9a69f', color2: '#bab7b0', joint: [0.4, 0.2] },
    platte: STEIN,
    erde: ERDE,
  },
  parts: [
    ...[
      ['brick', 'ziegel'],
      ['stone', 'feld'],
      ['block', 'block'],
    ].flatMap(([w, mat]) => [
      box([0, 0.26, 0.42], [1.9, 0.52, 0.16], mat, { mirror: 'z', if: `wall=${w}` }),
      box([0.87, 0.26, 0], [0.16, 0.52, 0.68], mat, { mirror: 'x', if: `wall=${w}` }),
    ]),
    box([0, 0.545, 0.42], [1.98, 0.05, 0.22], 'platte', { mirror: 'z', round: 0.008, if: 'cap=yes' }),
    box([0.87, 0.545, 0], [0.22, 0.05, 0.62], 'platte', { mirror: 'x', round: 0.008, if: 'cap=yes' }),
    box([0, 0.46, 0], [1.6, 0.04, 0.7], 'erde'),
    ...wenn('plants=green', beet(-0.76, 0.76, 0.47, 0.62, 0.42, '')),
    ...wenn('plants=flowers', beet(-0.76, 0.76, 0.47, 0.62, 0.44, '#c8434f')),
  ],
};
export const hochbeetTisch = {
  v: 1,
  id: 'hochbeet-tisch',
  name: 'Tischbeet',
  looks: 'an elevated wooden planter box on legs with herbs|a raised planter table on legs',
  kinds: { hochbeet: 1, kraeuter: 0.8, blumenkasten: 0.4 },
  vary: { plants: ['green', 'flowers', 'none'], shelf: ['yes', 'no'] },
  knots: { y: [0.52, 0.3, 0.7] },
  turns: 180,
  give: [0.3, 0.2],
  mats: { holz: { ...HELL }, brett: { ...HELL, color: '#c2a077' }, erde: ERDE },
  parts: [
    bar([0.54, 0, 0.24], [0.54, 0.82, 0.24], [0.06, 0.06], 'holz', { mirror: 'xz' }),
    box([0, 0.575, 0.262], [1.12, 0.088, 0.02], 'brett', { mirror: 'z', n: 'boards', ...reihe(3, [0, 0.092, 0]) }),
    box([0.562, 0.575, 0], [0.02, 0.088, 0.44], 'brett', { mirror: 'x', n: 'boards', ...reihe(3, [0, 0.092, 0]) }),
    box([0, 0.828, 0.262], [1.2, 0.022, 0.07], 'brett', { mirror: 'z' }),
    box([0.572, 0.828, 0], [0.07, 0.022, 0.46], 'brett', { mirror: 'x' }),
    box([0, 0.75, 0], [1.1, 0.04, 0.5], 'erde'),
    box([0, 0.22, -0.18], [1.06, 0.02, 0.085], 'brett', { if: 'shelf=yes', ...reihe(5, [0, 0, 0.09]) }),
    ...wenn('plants=green', beet(-0.5, 0.5, 0.76, 0.42, 0.34, '')),
    ...wenn('plants=flowers', beet(-0.5, 0.5, 0.76, 0.42, 0.34, '#b95a8a')),
  ],
};
export const steintrog = {
  v: 1,
  id: 'steintrog',
  name: 'Steintrog',
  looks: 'an old stone trough|a granite trough planter|a rectangular stone basin with water or plants',
  kinds: { kuebel: 0.5, miniteich: 0.5, upcycling: 0.5, brunnen: 0.4, findling: 0.3 },
  vary: { fill: ['plants', 'water', 'earth'] },
  turns: 180,
  give: [0.4, 0.25],
  mats: { stein: { kind: 'stone', color: '#9d9a90', worn: 0.7 }, erde: ERDE, wasser: WASSER },
  parts: [
    box([0, 0.2, 0.205], [1.12, 0.4, 0.09], 'stein', { mirror: 'z', round: 0.03 }),
    box([0.515, 0.2, 0], [0.09, 0.4, 0.42], 'stein', { mirror: 'x', round: 0.03 }),
    box([0, 0.06, 0], [1.02, 0.12, 0.4], 'stein'),
    box([0, 0.31, 0], [0.96, 0.03, 0.34], 'erde', { if: 'fill!=water' }),
    box([0, 0.33, 0], [0.96, 0.01, 0.34], 'wasser', { if: 'fill=water' }),
    ...wenn('fill=plants', beet(-0.46, 0.46, 0.32, 0.32, 0.24, '#c26a9a')),
  ],
};
const TEICH = Array.from({ length: 20 }, (_, i) => {
  const w = (i / 20) * 2 * Math.PI,
    a = 1 + 0.07 * Math.sin(3 * w + 1);
  return grp(`s${1 + Math.floor(wurf(i) * 3)}`, [r3(1.42 * a * Math.cos(w)), -0.02, r3(1.0 * a * Math.sin(w))], { rot: [0, r3(-(w * 180) / Math.PI + 90 + 24 * (wurf(i + 40) - 0.5)), 0], scale: r3(0.85 + 0.4 * wurf(i + 9)) }); // prettier-ignore
});
export const teich = {
  v: 1,
  id: 'teich',
  name: 'Gartenteich',
  looks: 'a garden pond with stones around it|a small pond with water lilies',
  kinds: { teich: 1, miniteich: 0.8, steingarten: 0.3, bachlauf: 0.3 },
  vary: { plants: ['lilies', 'reeds', 'none'] },
  turns: 180,
  give: [0.4, 0.4],
  mats: { stein: STEIN, stein2: { ...STEIN, color: '#8b857b' }, wasser: { kind: 'water', color: '#3c5352' }, blatt: { kind: 'leaves', color: '#5d8443' }, seerose: { kind: 'cloth', color: '#f2e4ea' } }, // prettier-ignore
  groups: {
    s1: [stein(0.44, 0.2, 0.32, 'stein')],
    s2: [stein(0.36, 0.26, 0.3, 'stein2')],
    s3: [stein(0.5, 0.16, 0.36, 'stein')],
    lilie: [
      { is: 'ball', at: [0, 0.055, 0], size: [0.26, 0.012, 0.24], mat: 'blatt' },
      { is: 'ball', at: [0.24, 0.055, 0.1], size: [0.22, 0.012, 0.2], mat: 'blatt' },
      { is: 'ball', at: [0.1, 0.055, -0.2], size: [0.2, 0.012, 0.2], mat: 'blatt' },
      { is: 'ball', at: [0.07, 0.09, -0.02], size: [0.11, 0.08, 0.11], mat: 'seerose' },
    ],
  },
  parts: [
    { is: 'plate', plane: 'top', at: 0.045, thick: 0.01, smooth: true, outline: Array.from({ length: 16 }, (_, i) => [r3(1.42 * (1 + 0.07 * Math.sin((3 * i * Math.PI) / 8 + 1)) * Math.cos((i * Math.PI) / 8)), r3(1.0 * (1 + 0.07 * Math.sin((3 * i * Math.PI) / 8 + 1)) * Math.sin((i * Math.PI) / 8))]), mat: 'wasser' }, // prettier-ignore
    ...TEICH,
    ...wenn('plants!=none', [
      grp('lilie', [-0.45, 0, 0.2]),
      grp('lilie', [0.35, 0, -0.25], { rot: [0, 130, 0], scale: 0.85 }),
      kraut('grass', [-1.05, 0.02, -0.72], [0.5, 0.75, 0.4]),
      kraut('grass', [1.1, 0.02, -0.6], [0.45, 0.6, 0.4]),
    ]),
    ...wenn('plants=reeds', [
      kraut('grass', [-0.5, 0.02, -0.95], [0.6, 1.1, 0.35]),
      kraut('grass', [0.3, 0.02, -0.98], [0.6, 0.95, 0.35]),
      kraut('flower', [0.85, 0.02, -0.82], [0.4, 0.7, 0.35], { bloom: '#7a66b8' }),
    ]),
  ],
};

// ---------------- fire and kitchen ----------------
// flames over a tray, as broad and as high as said
const FLAMME = (b, h) =>
  Array.from({ length: 13 }, (_, i) => {
    const w = i * 2.4, r = b * 0.42 * Math.sqrt((i + 0.3) / 13), [x, z] = [r * Math.cos(w), r * Math.sin(w)], H = h * (0.45 + 0.6 * wurf(i + 3)) * (1.25 - i / 22), d = b * 0.15; // prettier-ignore
    return { is: 'loft', rings: [[x, -0.02, z, d * 0.5, d * 0.45, 0], [x * 0.98, 0.2 * H, z * 0.98, d, d * 0.85, 0], [x * 0.8 + 0.02 * (wurf(i) - 0.5), 0.52 * H, z * 0.8, d * 0.62, d * 0.55, 0], [x * 0.72, 0.8 * H, z * 0.7 + 0.03 * (wurf(i + 7) - 0.5), d * 0.24, d * 0.22, 0], [x * 0.6, H, z * 0.66, 0.002, 0.002, 0]].map(q => q.map(r3)), mat: i % 3 ? 'flamme' : 'flamme2' }; // prettier-ignore
  });
const GLUT = { flamme: { kind: 'glow', color: '#ffd257', color2: '#ff5a12' }, flamme2: { kind: 'glow', color: '#ffe27c', color2: '#ff9a24' } }; // prettier-ignore
export const feuertisch = {
  v: 1,
  id: 'feuertisch',
  name: 'Feuertisch',
  looks:
    'a gas fire pit table with flames in the middle|a square outdoor fire table with lava rocks|a round fire pit table',
  kinds: { feuerstelle: 0.9, feuerschale: 0.7, lounge: 0.3 },
  vary: { top: ['square', 'long', 'round'], fire: ['flames', 'none'] },
  knots: { y: [0.5, 0.3, 0.6] },
  turns: 90,
  give: [0.25, 0.1],
  mats: { korpus: { kind: 'concrete', color: '#6f6c67' }, platte: { kind: 'concrete', color: '#8a867e' }, innen: EISEN, lava: { kind: 'gravel', color: '#4a4541' }, ...GLUT }, // prettier-ignore
  groups: { feuer: FLAMME(0.42, 0.34) },
  parts: [
    ...wenn('top=square', [
      box([0, 0.27, 0], [0.8, 0.54, 0.8], 'korpus', { round: 0.01 }),
      box([0, 0.57, 0.375], [1.06, 0.06, 0.31], 'platte', { mirror: 'z', round: 0.008 }),
      box([0.375, 0.57, 0], [0.31, 0.06, 0.44], 'platte', { mirror: 'x', round: 0.008 }),
      box([0, 0.565, 0], [0.44, 0.03, 0.44], 'innen'),
      box([0, 0.585, 0], [0.42, 0.03, 0.42], 'lava'),
      grp('feuer', [0, 0.6, 0], { if: 'fire=flames' }),
    ]),
    ...wenn('top=long', [
      box([0, 0.27, 0], [1.16, 0.54, 0.52], 'korpus', { round: 0.01 }),
      box([0, 0.57, 0.25], [1.46, 0.06, 0.26], 'platte', { mirror: 'z', round: 0.008 }),
      box([0.57, 0.57, 0], [0.32, 0.06, 0.24], 'platte', { mirror: 'x', round: 0.008 }),
      box([0, 0.565, 0], [0.82, 0.03, 0.24], 'innen'),
      box([0, 0.585, 0], [0.8, 0.03, 0.22], 'lava'),
      grp('feuer', [-0.22, 0.6, 0], { scale: 0.6, if: 'fire=flames' }),
      grp('feuer', [0.2, 0.6, 0], { scale: 0.6, rot: [0, 70, 0], if: 'fire=flames' }),
    ]),
    ...wenn('top=round', [
      dreh([[0, 0], [0.38, 0], [0.4, 0.02], [0.4, 0.53], [0, 0.53]], 'korpus'), // prettier-ignore
      dreh([[0.24, 0.54], [0.53, 0.54], [0.54, 0.555], [0.54, 0.59], [0.53, 0.6], [0.24, 0.6], [0.24, 0.54]], 'platte'), // prettier-ignore
      dreh([[0, 0.555], [0.24, 0.555], [0.24, 0.57], [0, 0.57]], 'innen'), // prettier-ignore
      dreh([[0, 0.595], [0.15, 0.592], [0.235, 0.58], [0.235, 0.57], [0, 0.57]], 'lava'), // prettier-ignore
      grp('feuer', [0, 0.6, 0], { if: 'fire=flames' }),
    ]),
  ],
};
export const gartenkueche = {
  v: 1,
  id: 'gartenkueche',
  name: 'Gartenküche',
  looks:
    'an outdoor kitchen with a built-in grill and a worktop|an outdoor kitchen counter with cabinets|a built-in barbecue in a garden kitchen',
  kinds: { aussenkueche: 1, grill: 0.5, kamin: 0.2, pizzaofen: 0.2 },
  vary: { base: ['wood', 'brick', 'steel', 'stone'], back: ['no', 'yes'], grill: ['hood', 'flat', 'none'] },
  knots: { y: [0.86, 0.7, 0.95] },
  give: [0.4, 0.15],
  mats: {
    korpus: { ...W, color: '#8a6a48' },
    front: { kind: 'wood', color: '#a5835a', joint: [0.1, 1.2] },
    ziegel: { kind: 'brick', color: '#9a5f4a' },
    feld: { kind: 'brick', color: '#a39c8e', color2: '#c3bdb0', joint: [0.26, 0.15], worn: 0.5 },
    platte: { kind: 'stone', color: '#5b5a58', gloss: 0.3 },
    stahl: STAHL,
    innen: EISEN,
  },
  parts: [
    ...wenn('base=wood', [
      box([0, 0.46, -0.02], [2.36, 0.8, 0.58], 'korpus'),
      box([0, 0.05, -0.04], [2.28, 0.1, 0.5], 'innen'),
      box([-0.885, 0.47, 0.282], [0.57, 0.72, 0.022], 'front', { round: 0.003, ...reihe(4, [0.59, 0, 0]) }),
      rund([-0.98, 0.76, 0.31], [-0.79, 0.76, 0.31], 0.014, 'innen', reihe(4, [0.59, 0, 0])),
    ]),
    ...wenn('base=steel', [
      box([0, 0.46, -0.02], [2.36, 0.8, 0.58], 'stahl'),
      box([0, 0.05, -0.04], [2.28, 0.1, 0.5], 'innen'),
      box([-0.885, 0.38, 0.282], [0.57, 0.54, 0.02], 'stahl', { round: 0.003, ...reihe(4, [0.59, 0, 0]) }),
      box([-0.885, 0.76, 0.282], [0.57, 0.17, 0.02], 'stahl', { round: 0.003, ...reihe(4, [0.59, 0, 0]) }),
      rund([-0.98, 0.61, 0.31], [-0.79, 0.61, 0.31], 0.014, 'innen', reihe(4, [0.59, 0, 0])),
    ]),
    ...['brick', 'stone'].flatMap(w =>
      wenn(`base=${w}`, [
        box([0, 0.43, -0.24], [2.36, 0.86, 0.12], w === 'brick' ? 'ziegel' : 'feld'),
        box([-1.1, 0.43, 0.04], [0.16, 0.86, 0.5], w === 'brick' ? 'ziegel' : 'feld', reihe(4, [0.7333, 0, 0])),
        box([0, 0.06, 0.04], [2.2, 0.12, 0.44], w === 'brick' ? 'ziegel' : 'feld'),
        box([-0.7333, 0.47, 0.03], [0.58, 0.03, 0.44], 'korpus', reihe(2, [1.4666, 0, 0])),
      ])
    ),
    box([0, 0.885, 0], [2.46, 0.05, 0.68], 'platte', { round: 0.006 }),
    // the sink with its tap
    box([-0.74, 0.9125, 0.02], [0.46, 0.006, 0.36], 'stahl', { round: 0.002 }),
    box([-0.74, 0.9165, 0.02], [0.38, 0.004, 0.28], 'innen'),
    rohr([[-0.74, 0.91, -0.22], [-0.74, 1.14, -0.22], [-0.74, 1.2, -0.16], [-0.74, 1.17, -0.08], [-0.74, 1.12, -0.07]], 0.022, 'stahl'), // prettier-ignore
    // the grill
    ...wenn('grill!=none', [
      box([0.5, 0.96, 0.01], [0.84, 0.1, 0.54], 'stahl', { round: 0.008 }),
      box([0.5, 0.8, 0.335], [0.84, 0.14, 0.03], 'stahl', { round: 0.005 }),
      rund([0.22, 0.8, 0.345], [0.22, 0.8, 0.385], 0.05, 'innen', reihe(4, [0.187, 0, 0])),
    ]),
    { is: 'plate', plane: 'side', at: 0.5, thick: 0.8, smooth: true, outline: [[-0.25, 1.01], [-0.25, 1.1], [-0.16, 1.2], [0.0, 1.235], [0.16, 1.19], [0.25, 1.08], [0.265, 1.01]], mat: 'stahl', if: 'grill=hood' }, // prettier-ignore
    rund([0.18, 1.12, 0.285], [0.82, 1.12, 0.285], 0.024, 'innen', { if: 'grill=hood' }),
    rund([0.16, 1.02, -0.2], [0.84, 1.02, -0.2], 0.01, 'innen', { if: 'grill=flat', ...reihe(12, [0, 0, 0.038]) }),
    // (a wall behind it with a shelf)
    ...wenn('back=yes', [
      box([0, 1.3, -0.32], [2.46, 0.8, 0.05], 'korpus'),
      box([-0.6, 1.5, -0.2], [1.0, 0.03, 0.2], 'front'),
      box([0, 1.72, -0.26], [2.5, 0.04, 0.16], 'korpus'),
    ]),
  ],
};
export const lehmofen = {
  v: 1,
  id: 'lehmofen',
  name: 'Lehmofen',
  looks: 'a clay bread oven on a stone base|a cob oven in a garden|a round mud oven',
  kinds: { pizzaofen: 1, kamin: 0.3, feuerstelle: 0.3 },
  vary: { base: ['stone', 'logs', 'brick'], roof: ['no', 'yes'] },
  knots: { y: [0.62, 0.3, 0.9] },
  give: [0.2, 0.15],
  mats: { lehm: { kind: 'concrete', color: '#b98d62', worn: 0.4 }, feld: { kind: 'brick', color: '#a39c8e', color2: '#c3bdb0', joint: [0.26, 0.15], worn: 0.6 }, ziegel: { kind: 'brick', color: '#9a5f4a' }, holz: W, dunkel: EISEN, platte: STEIN }, // prettier-ignore
  parts: [
    dreh([[0, 0], [0.58, 0], [0.6, 0.03], [0.59, 0.56], [0, 0.56]], 'feld', { if: 'base=stone' }), // prettier-ignore
    box([0, 0.28, 0], [1.12, 0.56, 1.12], 'ziegel', { if: 'base=brick' }),
    ...wenn('base=logs', [
      rund([-0.6, 0.07, 0.48], [0.6, 0.07, 0.48], 0.14, 'holz', { mirror: 'z', ...reihe(3, [0, 0.21, 0]) }),
      rund([0.48, 0.175, -0.6], [0.48, 0.175, 0.6], 0.14, 'holz', { mirror: 'x', ...reihe(2, [0, 0.21, 0]) }),
      box([0, 0.3, 0], [0.9, 0.5, 0.9], 'lehm'),
    ]),
    dreh([[0, 0.55], [0.62, 0.55], [0.64, 0.565], [0.64, 0.61], [0.62, 0.625], [0, 0.625]], 'platte', { if: 'base!=logs' }), // prettier-ignore
    dreh([[0, 0.56], [0.6, 0.56], [0.6, 0.63], [0, 0.63]], 'lehm', { if: 'base=logs' }), // prettier-ignore
    { is: 'loft', rings: [[0, 0.61, 0, 1.0, 1.0, 0.05], [0, 0.72, 0, 1.04, 1.02, 0.05, 2], [0.01, 0.9, 0, 0.98, 0.96, 0.05, 4], [0, 1.06, 0.01, 0.8, 0.78, 0.05], [0, 1.17, 0, 0.5, 0.48, 0.05], [0, 1.215, 0, 0.2, 0.19, 0.05], [0, 1.22, 0, 0.02, 0.02, 0]], mat: 'lehm' }, // prettier-ignore
    // its mouth, a little way out, with the dark behind it
    { is: 'plate', plane: 'front', at: 0.5, thick: 0.16, smooth: false, outline: [[-0.25, 0.62], [-0.25, 0.78], [-0.19, 0.9], [-0.1, 0.96], [0, 0.98], [0.1, 0.96], [0.19, 0.9], [0.25, 0.78], [0.25, 0.62], [0.17, 0.62], [0.17, 0.76], [0.12, 0.84], [0, 0.88], [-0.12, 0.84], [-0.17, 0.76], [-0.17, 0.62]], mat: 'lehm' }, // prettier-ignore
    { is: 'plate', plane: 'front', at: 0.51, thick: 0.02, outline: [[-0.17, 0.62], [-0.17, 0.76], [-0.12, 0.84], [0, 0.88], [0.12, 0.84], [0.17, 0.76], [0.17, 0.62]], mat: 'dunkel' }, // prettier-ignore
    ...wenn('roof=yes', [
      bar([0.85, 0, 0.72], [0.85, 1.85, 0.72], [0.1, 0.1], 'holz', { mirror: 'xz' }),
      bar([-1.0, 1.88, 0.72], [1.0, 1.88, 0.72], [0.1, 0.08], 'holz', { mirror: 'z' }),
      tafel(
        [
          [-1.08, 1.84, 0.95],
          [1.08, 1.84, 0.95],
          [1.08, 2.4, 0],
          [-1.08, 2.4, 0],
        ],
        0.04,
        'holz',
        { mirror: 'z' }
      ),
    ]),
  ],
};

// ---------------- to sit and to lie on ----------------
const STUHL = (mat, sitz) => [
  bar([0.22, 0, 0.21], [0.22, 0.44, 0.21], [0.034, 0.034], mat, { mirror: 'x' }),
  bar([0.21, 0, -0.22], [0.2, 0.9, -0.28], [0.034, 0.036], mat, { mirror: 'x' }),
  box([0, 0.445, 0], [0.48, 0.03, 0.46], sitz, { round: 0.01 }),
  box([0, 0.58, -0.262], [0.4, 0.055, 0.018], sitz, { rot: [-7, 0, 0], ...reihe(4, [0, 0.09, -0.006]) }),
  bar([0.235, 0.64, -0.24], [0.235, 0.64, 0.22], [0.04, 0.022], mat, { mirror: 'x' }),
  bar([0.235, 0.44, 0.2], [0.235, 0.64, 0.2], [0.03, 0.03], mat, { mirror: 'x' }),
];
export const sitzgruppe = {
  v: 1,
  id: 'sitzgruppe',
  name: 'Sitzgruppe',
  looks: 'an outdoor dining table with chairs around it|a garden table with six chairs|a patio dining set',
  kinds: { esstisch: 1, bistro: 0.7, lounge: 0.2 },
  vary: { table: ['long', 'round'], chairs: ['six', 'four', 'two'] },
  knots: { y: [0.74, 0.68, 0.78] },
  turns: 180,
  give: [0.3, 0.2],
  mats: { holz: { ...HELL }, platte: { ...HELL, color: '#b08c60' }, gestell: { ...HELL, color: '#a5825a' } },
  groups: { stuhl: STUHL('gestell', 'holz') },
  parts: [
    ...wenn('table=long', [
      box([0, 0.735, -0.36], [1.7, 0.03, 0.114], 'platte', { n: 'boards', round: 0.004, ...reihe(7, [0, 0, 0.12]) }),
      box([0, 0.68, 0.36], [1.5, 0.08, 0.025], 'holz', { mirror: 'z' }),
      box([0.74, 0.68, 0], [0.025, 0.08, 0.72], 'holz', { mirror: 'x' }),
      bar([0.74, 0, 0.35], [0.74, 0.72, 0.35], [0.07, 0.07], 'holz', { mirror: 'xz' }),
      grp('stuhl', [-0.42, 0, -0.66], { if: 'chairs=six|four', ...reihe(2, [0.84, 0, 0]) }),
      grp('stuhl', [-0.42, 0, 0.66], { rot: [0, 180, 0], if: 'chairs=six|four', ...reihe(2, [0.84, 0, 0]) }),
      grp('stuhl', [-1.12, 0, 0], { rot: [0, 90, 0], if: 'chairs=six|two' }),
      grp('stuhl', [1.12, 0, 0], { rot: [0, -90, 0], if: 'chairs=six|two' }),
    ]),
    ...wenn('table=round', [
      dreh([[0, 0.72], [0.56, 0.72], [0.565, 0.728], [0.565, 0.745], [0.56, 0.75], [0, 0.75]], 'platte'), // prettier-ignore
      dreh([[0, 0.02], [0.05, 0.03], [0.05, 0.3], [0.045, 0.72], [0, 0.72]], 'holz'), // prettier-ignore
      bar([0.02, 0.06, 0], [0.34, 0.03, 0], [0.06, 0.06], 'holz', ring(4)),
      grp('stuhl', [0, 0, -0.82], { if: 'chairs=four', ...ring(4) }),
      grp('stuhl', [0, 0, -0.84], { if: 'chairs=six', ...ring(6) }),
      grp('stuhl', [0, 0, -0.8], { if: 'chairs=two', ...ring(2) }),
    ]),
  ],
};
// cushions: how broad, how high, how deep
const KISSEN = (at, size, m = {}) =>
  box(at, size, 'stoff', { round: Math.min(0.06, size[1] * 0.45, size[2] * 0.45), ...m });
export const palettensofa = {
  v: 1,
  id: 'palettensofa',
  name: 'Palettensofa',
  looks: 'a sofa made of wooden pallets with cushions|pallet garden furniture with cushions|a diy pallet couch',
  kinds: { paletten: 1, lounge: 0.8, kissen: 0.3 },
  vary: { high: ['two', 'one'], back: ['pallet', 'none'], cushions: ['yes', 'no'] },
  knots: { y: [0.3, 0.14, 0.4] },
  give: [0.3, 0.12],
  mats: {
    holz: { ...HELL, color: '#c19f72' },
    klotz: { ...HELL, color: '#a98659' },
    stoff: { kind: 'cloth', color: '#d9d4c8' },
  },
  groups: {
    // a pallet 1.2 × 0.8, 14.4 cm high
    palette: [
      box([0, 0.011, -0.35], [1.2, 0.022, 0.1], 'holz', reihe(3, [0, 0, 0.35])),
      box([-0.55, 0.061, -0.35], [0.1, 0.078, 0.1], 'klotz', { repeat: [{ n: 3, step: [0.55, 0, 0] }, { n: 3, step: [0, 0, 0.35] }] }), // prettier-ignore
      box([-0.55, 0.111, 0], [0.1, 0.022, 0.8], 'holz', reihe(3, [0.55, 0, 0])),
      box([0, 0.133, -0.35], [1.2, 0.022, 0.1], 'holz', reihe(5, [0, 0, 0.175])),
    ],
  },
  parts: [
    grp('palette', [-0.61, 0, 0], reihe(2, [1.22, 0, 0])),
    grp('palette', [-0.61, 0.145, 0], { if: 'high=two', ...reihe(2, [1.22, 0, 0]) }),
    grp('palette', [-0.61, 0.56, -0.35], { rot: [82, 0, 0], if: ['back=pallet', 'high=two'], ...reihe(2, [1.22, 0, 0]) }), // prettier-ignore
    grp('palette', [-0.61, 0.42, -0.35], { rot: [82, 0, 0], if: ['back=pallet', 'high=one'], ...reihe(2, [1.22, 0, 0]) }), // prettier-ignore
    ...wenn(
      ['cushions=yes', 'high=two'],
      [
        KISSEN([-0.61, 0.36, 0.06], [1.19, 0.14, 0.68], reihe(2, [1.22, 0, 0])),
        KISSEN([-0.61, 0.6, -0.2], [1.17, 0.4, 0.15], { rot: [-12, 0, 0], ...reihe(2, [1.22, 0, 0]) }),
      ]
    ),
    ...wenn(
      ['cushions=yes', 'high=one'],
      [
        KISSEN([-0.61, 0.215, 0.06], [1.19, 0.14, 0.68], reihe(2, [1.22, 0, 0])),
        KISSEN([-0.61, 0.455, -0.2], [1.17, 0.4, 0.15], { rot: [-12, 0, 0], ...reihe(2, [1.22, 0, 0]) }),
      ]
    ),
  ],
};
export const steinbank = {
  v: 1,
  id: 'steinbank',
  name: 'Steinbank',
  looks: 'a stone bench without a back|a granite slab bench|a garden bench of rough stone',
  kinds: { bank: 1, findling: 0.6, steingarten: 0.3, steinmauer: 0.3 },
  vary: { slab: ['straight', 'rough'] },
  knots: { y: [0.38, 0.26, 0.44] },
  turns: 180,
  give: [0.3, 0.15],
  mats: { stein: { kind: 'stone', color: '#a39e92', worn: 0.5 } },
  parts: [
    ...wenn('slab=straight', [
      box([0.42, 0.18, 0], [0.18, 0.36, 0.34], 'stein', { mirror: 'x', round: 0.015 }),
      box([0, 0.41, 0], [1.3, 0.1, 0.42], 'stein', { round: 0.018 }),
    ]),
    ...wenn('slab=rough', [
      { ...stein(0.26, 0.36, 0.38, 'stein', 0.6), mirror: undefined },
      { is: 'loft', rings: [[0.44, 0, 0, 0.3, 0.38, 0.6], [0.45, 0.16, 0, 0.27, 0.36, 0.65, 5], [0.43, 0.36, 0, 0.25, 0.34, 0.6]], mat: 'stein' }, // prettier-ignore
      { is: 'loft', rings: [[-0.44, 0, 0, 0.32, 0.36, 0.6], [-0.42, 0.18, 0, 0.27, 0.34, 0.65, -6], [-0.43, 0.36, 0, 0.26, 0.35, 0.6]], mat: 'stein' }, // prettier-ignore
      { is: 'loft', axis: 'x', rings: [[-0.72, 0.4, 0, 0.2, 0.07, 0.6], [-0.66, 0.41, 0.01, 0.4, 0.13, 0.7], [-0.3, 0.42, -0.01, 0.46, 0.15, 0.7, 1], [0.1, 0.41, 0.015, 0.43, 0.14, 0.7, -1], [0.5, 0.42, 0, 0.47, 0.15, 0.7], [0.68, 0.41, -0.01, 0.38, 0.12, 0.65], [0.73, 0.4, 0, 0.18, 0.06, 0.6]], mat: 'stein' }, // prettier-ignore
    ]),
  ].map(({ mirror, ...p }) => (mirror ? { ...p, mirror } : p)),
};
steinbank.parts = steinbank.parts.filter(p => !(p.is === 'loft' && !p.axis && p.rings[0][0] === 0));
export const stammbank = {
  v: 1,
  id: 'stammbank',
  name: 'Bank aus Baumstamm',
  looks: 'a rustic bench made of a split log|a log bench on two stumps|a bench from a tree trunk',
  kinds: { stammbank: 1, bank: 0.6, upcycling: 0.2 },
  vary: { back: ['none', 'log'] },
  knots: { y: [0.34, 0.24, 0.4] },
  turns: 180,
  give: [0.35, 0.15],
  mats: { rinde: { kind: 'wood', color: '#6b543c', worn: 0.6 }, holz: { kind: 'wood', color: '#c0a071', worn: 0.2 } },
  parts: [
    // two stumps, and half a trunk with its flat side up
    dreh([[0, 0], [0.16, 0], [0.15, 0.03], [0.14, 0.3], [0, 0.3]], 'rinde', { at: [-0.5, 0] }), // prettier-ignore
    dreh([[0, 0], [0.15, 0], [0.145, 0.03], [0.135, 0.3], [0, 0.3]], 'rinde', { at: [0.5, 0] }), // prettier-ignore
    ...[-84, -60, -36, -12, 12, 36, 60, 84].map(g => box([0, r3(0.452 - 0.178 * Math.cos(rad(g))), r3(0.192 * Math.sin(rad(g)))], [1.6, 0.03, 0.088], 'rinde', { rot: [-g, 0, 0], round: 0.012 })), // prettier-ignore
    box([0, 0.4, 0], [1.59, 0.1, 0.32], 'holz'),
    box([0, 0.455, 0], [1.605, 0.014, 0.405], 'holz', { round: 0.004 }),
    ...wenn('back=log', [
      rund([0.55, 0.4, -0.19], [0.55, 0.86, -0.27], 0.07, 'rinde', { mirror: 'x' }),
      { is: 'plate', plane: 'front', at: -0.235, thick: 0.05, smooth: true, outline: [[-0.78, 0.68], [-0.4, 0.66], [0, 0.675], [0.4, 0.655], [0.79, 0.68], [0.8, 0.84], [0.4, 0.87], [0, 0.85], [-0.4, 0.875], [-0.79, 0.85]], mat: 'holz' }, // prettier-ignore
    ]),
  ],
};
export const schaukelbank = {
  v: 1,
  id: 'schaukelbank',
  name: 'Schaukelbank',
  looks: 'a garden swing bench hanging in a wooden frame|a porch swing bench on an a-frame|a white swinging bench',
  kinds: { schaukel: 1, bank: 0.7 },
  vary: { frame: ['legs', 'none'], back: ['upright', 'level'] },
  knots: { y: [0.42, 0.34, 0.6] },
  turns: 180,
  give: [0.2, 0.15],
  mats: { frame: { ...W }, bank: { ...W }, kette: { ...EISEN, color: '#8a8c8d' } },
  groups: {
    bank: [
      box([0, 0.43, -0.17], [1.34, 0.022, 0.07], 'bank', { n: 'seat', round: 0.004, ...reihe(6, [0, 0, 0.082]) }),
      box([0, 0.405, 0.24], [1.34, 0.06, 0.024], 'bank'),
      bar([0.64, 0.4, -0.2], [0.64, 0.4, 0.25], [0.06, 0.035], 'bank', { mirror: 'x' }),
      bar([0.65, 0.42, -0.19], [0.65, 0.92, -0.3], [0.05, 0.035], 'bank', { mirror: 'x' }),
      bar([-0.66, 0.5, -0.215], [0.66, 0.5, -0.215], [0.05, 0.026], 'bank'),
      { is: 'plate', plane: 'front', at: -0.295, thick: 0.026, smooth: true, outline: [[-0.67, 0.85], [-0.33, 0.9], [0, 0.93], [0.33, 0.9], [0.67, 0.85], [0.67, 0.92], [0.34, 0.98], [0, 1.01], [-0.34, 0.98], [-0.67, 0.92]], mat: 'bank' }, // prettier-ignore
      box([-0.56, 0.7, -0.253], [0.05, 0.42, 0.014], 'bank', { rot: [-12, 0, 0], n: 'uprights', if: 'back=upright', ...reihe(13, [0.0933, 0, 0]) }), // prettier-ignore
      box([0, 0.6, -0.235], [1.28, 0.07, 0.018], 'bank', { rot: [-12, 0, 0], n: 'rails', if: 'back=level', ...reihe(3, [0, 0.1, -0.021]) }), // prettier-ignore
      box([0.66, 0.66, 0], [0.06, 0.022, 0.52], 'bank', { mirror: 'x', round: 0.006 }),
      bar([0.65, 0.42, 0.22], [0.65, 0.66, 0.22], [0.04, 0.03], 'bank', { mirror: 'x' }),
    ],
  },
  parts: [
    grp('bank', [0, 0.06, 0], { if: 'frame=legs' }),
    grp('bank', [0, -0.36, 0], { if: 'frame=none' }),
    ...wenn('frame=legs', [
      bar([-1.02, 1.95, 0], [1.02, 1.95, 0], [0.1, 0.09], 'frame'),
      bar([0.98, 0, 0.66], [0.9, 1.98, 0.02], [0.08, 0.08], 'frame', { mirror: 'xz' }),
      bar([0.95, 0.62, -0.46], [0.95, 0.62, 0.46], [0.07, 0.05], 'frame', { mirror: 'x' }),
      bar([0.92, 1.5, 0], [0.6, 1.92, 0], [0.06, 0.05], 'frame', { mirror: 'x' }),
      { is: 'chain', path: [[0.69, 0.5, 0.22], [0.69, 1.2, 0.04]], thick: 0.007, link: 0.07, mat: 'kette', mirror: 'x' }, // prettier-ignore
      { is: 'chain', path: [[0.69, 0.56, -0.24], [0.69, 1.2, 0.04]], thick: 0.007, link: 0.07, mat: 'kette', mirror: 'x' }, // prettier-ignore
      { is: 'chain', path: [[0.69, 1.2, 0.04], [0.69, 1.9, 0]], thick: 0.007, link: 0.07, mat: 'kette', mirror: 'x' }, // prettier-ignore
    ]),
  ],
};
// the hood over a round bed: four bows, hinged left and right, cloth between them
const BOGEN = (g, r) => Array.from({ length: 9 }, (_, i) => { const w = (i / 8) * Math.PI, s = Math.sin(w) * r; return [r3(-Math.cos(w) * r), r3(0.42 + s * Math.sin(rad(g)) * 0.95), r3(-s * Math.cos(rad(g)))]; }), // prettier-ignore
  BUEGEL = [14, 42, 70, 98].map(g => BOGEN(g, 0.93));
export const sonneninsel = {
  v: 1,
  id: 'sonneninsel',
  name: 'Sonneninsel',
  looks:
    'a round wicker daybed with a canopy|a round outdoor daybed with cushions|a rattan sun island with a folding hood',
  kinds: { liege: 0.8, lounge: 0.8, strandkorb: 0.2, kissen: 0.3 },
  vary: { hood: ['yes', 'no'] },
  knots: { y: [0.42, 0.34, 0.5] },
  give: [0.12, 0.12],
  mats: { korb: { kind: 'wicker', color: '#6f5b48' }, stoff: { kind: 'cloth', color: '#e3ddd0' }, dach: { kind: 'cloth', color: '#d8cfbd' }, iron: EISEN }, // prettier-ignore
  parts: [
    dreh([[0, 0.02], [0.88, 0.02], [0.93, 0.05], [0.94, 0.3], [0.92, 0.33], [0, 0.33]], 'korb'), // prettier-ignore
    dreh([[0, 0.32], [0.84, 0.32], [0.89, 0.35], [0.89, 0.42], [0.84, 0.46], [0, 0.46]], 'stoff'), // prettier-ignore
    KISSEN([-0.42, 0.58, -0.5], [0.5, 0.34, 0.16], { rot: [-24, 30, 0] }),
    KISSEN([0.42, 0.58, -0.5], [0.5, 0.34, 0.16], { rot: [-24, -30, 0] }),
    KISSEN([0, 0.58, -0.66], [0.5, 0.36, 0.16], { rot: [-20, 0, 0] }),
    ...wenn('hood=yes', [
      ...BUEGEL.map(p => rohr(p, 0.022, 'iron')),
      ...BUEGEL.slice(1).flatMap((B, j) => B.slice(1).map((q, i) => tafel([BUEGEL[j][i], BUEGEL[j][i + 1], q, B[i]], 0.006, 'dach')).filter((_, i) => i || true)), // prettier-ignore
    ]),
  ],
};
export const haengebett = {
  v: 1,
  id: 'haengebett',
  name: 'Hängebett',
  looks:
    'a round hanging bed with a canopy of cloth|a hanging daybed with curtains|a floating garden bed hung from ropes',
  kinds: { haengematte: 0.9, haengesessel: 0.6, liege: 0.5, lounge: 0.4, boho: 0.3 },
  vary: { curtain: ['yes', 'no'] },
  knots: { y: [0.21, 0.14, 0.45] },
  turns: 180,
  give: [0.15, 0.1],
  mats: { korb: { kind: 'wicker', color: '#a58c68' }, stoff: { kind: 'cloth', color: '#e9e3d6' }, tuch: { kind: 'cloth', color: '#efe8d8' }, seil: { kind: 'straw', color: '#c2ad83' } }, // prettier-ignore
  // (in the garden it stands on the ground: nobody knows what it hangs from)
  groups: {
    bett: [
      dreh([[0, 0.16], [0.86, 0.16], [0.9, 0.19], [0.9, 0.24], [0.86, 0.27], [0, 0.27]], 'korb'), // prettier-ignore
      dreh([[0, 0.26], [0.82, 0.26], [0.87, 0.3], [0.87, 0.36], [0.82, 0.4], [0, 0.4]], 'stoff'), // prettier-ignore
      KISSEN([-0.36, 0.5, -0.46], [0.52, 0.32, 0.17], { rot: [-26, 24, 0] }),
      KISSEN([0.36, 0.5, -0.46], [0.52, 0.32, 0.17], { rot: [-26, -24, 0] }),
      rund([0.62, 0.24, 0.62], [0.02, 2.2, 0.02], 0.022, 'seil', { mirror: 'xz' }),
      dreh([[0, 2.14], [0.06, 2.15], [0.06, 2.25], [0, 2.27]], 'korb'), // prettier-ignore
      // the cloth hangs in folds from the top over the back and both sides, open to the front
      ...wenn(
        'curtain=yes',
        Array.from({ length: 12 }, (_, i) => {
          const w = (k, r, y) => { const a = rad(-140 + ((i + k) / 12) * 280); return [r3(Math.sin(a) * r), y, r3(-Math.cos(a) * r)]; }, // prettier-ignore
            f = i % 2 ? 0.96 : 1.03;
          return [tafel([w(0, 0.05, 2.2), w(1, 0.05, 2.2), w(1, 0.72 * f, 1.05), w(0, 0.72 * (1.99 - f), 1.05)], 0.008, 'tuch'), tafel([w(0, 0.72 * (1.99 - f), 1.05), w(1, 0.72 * f, 1.05), w(1, 0.96 * f, 0.16), w(0, 0.96 * (1.99 - f), 0.16)], 0.008, 'tuch')]; // prettier-ignore
        }).flat()
      ),
    ],
  },
  parts: [grp('bett', [0, -0.15, 0])],
};

// ---------------- iron ----------------
const KUPPEL = [[1.5, 2.15, 0], [1.42, 2.42, 0], [1.14, 2.74, 0], [0.68, 2.95, 0], [0.22, 3.04, 0], [0, 3.06, 0]]; // prettier-ignore
export const pavillonEisen = {
  v: 1,
  id: 'pavillon-eisen',
  name: 'Eisenpavillon',
  looks: 'a round wrought iron gazebo with a dome|a metal garden pavilion of thin iron bars|a white iron rose pavilion',
  kinds: { pavillon: 1, rosenbogen: 0.6, pergola: 0.3, romantisch: 0.3 },
  vary: { sides: ['open', 'rails'], roof: ['ribs', 'cloth'] },
  knots: { y: [2.15, 1.7, 2.4] },
  turns: 60,
  give: [0.2, 0.05],
  mats: { iron: EISEN, tuch: { kind: 'cloth', color: '#ece6d8' } },
  parts: [
    rund([1.5, 0, 0], [1.5, 2.15, 0], 0.045, 'iron', ring(6)),
    rund([1.38, 0, 0.12], [1.38, 2.15, 0.12], 0.02, 'iron', { ...ring(6), if: 'sides=rails' }),
    rohr(Array.from({ length: 24 }, (_, i) => [r3(1.5 * Math.cos(rad(i * 15))), 2.15, r3(1.5 * Math.sin(rad(i * 15)))]), 0.035, 'iron', { closed: true }), // prettier-ignore
    rohr(Array.from({ length: 24 }, (_, i) => [r3(1.5 * Math.cos(rad(i * 15))), 1.95, r3(1.5 * Math.sin(rad(i * 15)))]), 0.02, 'iron', { closed: true }), // prettier-ignore
    rohr(KUPPEL, 0.03, 'iron', ring(12)),
    rohr(Array.from({ length: 20 }, (_, i) => [r3(1.14 * Math.cos(rad(i * 18))), 2.74, r3(1.14 * Math.sin(rad(i * 18)))]), 0.018, 'iron', { closed: true }), // prettier-ignore
    { is: 'ball', at: [0, 3.15, 0], size: [0.14, 0.16, 0.14], mat: 'iron' },
    rund([0, 3.2, 0], [0, 3.42, 0], 0.02, 'iron'),
    // curls in the corners
    rohr(
      [
        [1.5, 1.5, 0.01],
        [1.49, 1.76, 0.13],
        [1.455, 1.89, 0.32],
        [1.41, 1.95, 0.51],
      ],
      0.016,
      'iron',
      ring(6)
    ),
    rohr(
      [
        [1.5, 1.5, -0.01],
        [1.49, 1.76, -0.13],
        [1.455, 1.89, -0.32],
        [1.41, 1.95, -0.51],
      ],
      0.016,
      'iron',
      ring(6)
    ),
    ...wenn('sides=rails', Array.from({ length: 5 }, (_, k) => Array.from({ length: 7 }, (_, i) => { const a = rad(30 + k * 60 + 4 + i * 8.7); return rund([r3(1.5 * Math.cos(a)), 0.08, r3(1.5 * Math.sin(a))], [r3(1.5 * Math.cos(a)), 0.86, r3(1.5 * Math.sin(a))], 0.014, 'iron'); })).flat()), // prettier-ignore
    rohr(Array.from({ length: 24 }, (_, i) => [r3(1.5 * Math.cos(rad(33 + i * (292 / 23)))), 0.88, r3(1.5 * Math.sin(rad(33 + i * (292 / 23))))]), 0.028, 'iron', { if: 'sides=rails' }), // prettier-ignore
    ...wenn('roof=cloth', KUPPEL.slice(1).flatMap((q, j) => { const p = KUPPEL[j], [c, s] = [Math.cos(rad(30)), Math.sin(rad(30))], an = ([x, y], f) => (f ? [r3(x * c), y - 0.02, r3(x * s)] : [x, y - 0.02, 0]); return q[0] ? [{ ...tafel([an(p, 0), an(p, 1), an(q, 1), an(q, 0)], 0.006, 'tuch'), ...ring(12) }] : [{ ...tafel([an(p, 0), an(p, 1), [0, q[1] - 0.02, 0]], 0.006, 'tuch'), ...ring(12) }]; })), // prettier-ignore
  ],
};
const TOR = x => 1.5 + 0.42 * (1 - (Math.abs(x) / 1.55) ** 2); // how high the gate is there
export const torEinfahrt = {
  v: 1,
  id: 'tor-einfahrt',
  name: 'Einfahrtstor',
  looks:
    'a wide wrought iron driveway gate between brick pillars|ornamental iron park gates with two leaves|a large double iron gate',
  kinds: { gartentor: 1 },
  vary: { posts: ['brick', 'stone', 'iron'], top: ['arched', 'level'] },
  turns: 180,
  give: [0.35, 0.15],
  mats: { iron: EISEN, ziegel: { kind: 'brick', color: '#96604c' }, kopf: STEIN },
  parts: [
    box([1.84, 1.0, 0], [0.46, 2.0, 0.46], 'ziegel', { mirror: 'x', if: 'posts=brick' }),
    box([1.84, 1.0, 0], [0.46, 2.0, 0.46], 'kopf', { mirror: 'x', if: 'posts=stone' }),
    ...wenn('posts!=iron', [
      box([1.84, 2.04, 0], [0.58, 0.08, 0.58], 'kopf', { mirror: 'x', round: 0.01 }),
      { is: 'ball', at: [1.84, 2.25, 0], size: [0.34, 0.34, 0.34], mat: 'kopf', mirror: 'x' },
    ]),
    bar([1.64, 0, 0], [1.64, 2.1, 0], [0.09, 0.09], 'iron', { mirror: 'x', if: 'posts=iron' }),
    // the bars, two rails, the curved top
    ...Array.from({ length: 24 }, (_, i) => r3(-1.5 + (i * 3) / 23)).flatMap(x => [
      rund([x, 0.08, 0], [x, r3(TOR(x) + 0.14), 0], 0.018, 'iron', { if: 'top=arched' }),
      { is: 'ball', at: [x, r3(TOR(x) + 0.19), 0], size: [0.035, 0.11, 0.025], mat: 'iron', if: 'top=arched' },
    ]),
    rund([-1.5, 0.08, 0], [-1.5, 1.72, 0], 0.018, 'iron', { if: 'top=level', ...reihe(24, [0.1304, 0, 0]) }),
    { is: 'ball', at: [-1.5, 1.77, 0], size: [0.035, 0.11, 0.025], mat: 'iron', if: 'top=level', ...reihe(24, [0.1304, 0, 0]) }, // prettier-ignore
    bar([0.02, 0.14, 0], [1.56, 0.14, 0], [0.045, 0.022], 'iron', { mirror: 'x' }),
    bar([0.02, 0.62, 0], [1.56, 0.62, 0], [0.04, 0.02], 'iron', { mirror: 'x' }),
    bar([0.02, 1.58, 0], [1.56, 1.58, 0], [0.04, 0.02], 'iron', { mirror: 'x', if: 'top=level' }),
    rohr([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(k => [r3(k * 1.55), r3(TOR(k * 1.55)), 0]), [0.022, 0.04], 'iron', { round: false, if: 'top=arched' }), // prettier-ignore
    bar([0.03, 0.06, 0], [0.03, 1.66, 0], [0.04, 0.03], 'iron', { mirror: 'x' }),
    bar([1.56, 0.06, 0], [1.56, 1.6, 0], [0.04, 0.03], 'iron', { mirror: 'x' }),
    rohr(Array.from({ length: 12 }, (_, i) => [r3(0.0 + 0.1 * Math.cos(rad(i * 30))), r3(0.38 + 0.1 * Math.sin(rad(i * 30))), 0]), 0.012, 'iron', { closed: true, ...reihe(1, [1, 0, 0]) }), // prettier-ignore
    rohr(Array.from({ length: 12 }, (_, i) => [r3(-1.3 + 0.1 * Math.cos(rad(i * 30))), r3(0.38 + 0.1 * Math.sin(rad(i * 30))), 0]), 0.012, 'iron', { closed: true, ...reihe(11, [0.26, 0, 0]) }), // prettier-ignore
  ],
};
export const rankobelisk = {
  v: 1,
  id: 'rankobelisk',
  name: 'Rankobelisk',
  looks: 'a garden obelisk trellis|a pyramid trellis for climbing plants|a tall metal plant support cone',
  kinds: { rankgitter: 1, rosenbogen: 0.4, clematis: 0.4 },
  vary: { kind: ['wood', 'iron'], plants: ['no', 'yes'] },
  turns: 90,
  give: [0.2, 0.05],
  mats: { holz: { ...W }, iron: EISEN },
  parts: [
    ...wenn('kind=wood', [
      bar([0.24, 0, 0.24], [0.045, 1.72, 0.045], [0.035, 0.035], 'holz', { mirror: 'xz' }),
      ...[0.2, 0.45, 0.7, 0.95, 1.18, 1.38, 1.55].map(y => { const r = r3(0.24 - (0.195 * y) / 1.72); return bar([-r, y, r], [r, y, r], [0.026, 0.016], 'holz', { ...ring(4) }); }), // prettier-ignore
      box([0, 1.735, 0], [0.16, 0.025, 0.16], 'holz'),
      { is: 'ball', at: [0, 1.82, 0], size: [0.12, 0.14, 0.12], mat: 'holz' },
    ]),
    ...wenn('kind=iron', [
      rohr(
        [
          [0.24, 0, 0],
          [0.235, 0.9, 0],
          [0.19, 1.35, 0],
          [0.09, 1.66, 0],
          [0, 1.8, 0],
        ],
        0.014,
        'iron',
        ring(8)
      ),
      ...[[0.3, 0.24], [0.8, 0.236], [1.3, 0.2]].map(([y, r]) => rohr(Array.from({ length: 16 }, (_, i) => [r3(r * Math.cos(rad(i * 22.5))), y, r3(r * Math.sin(rad(i * 22.5)))]), 0.01, 'iron', { closed: true })), // prettier-ignore
      { is: 'ball', at: [0, 1.86, 0], size: [0.1, 0.12, 0.1], mat: 'iron' },
    ]),
    kraut('vine', [0, 0.02, 0.02], [0.5, 1.5, 0.5], { bloom: '#7a5fb0', if: 'plants=yes' }),
  ],
};

// ---------------- small things ----------------
export const futterspender = {
  v: 1,
  id: 'futterspender',
  name: 'Futterspender',
  looks: 'a hanging bird feeder with seeds|a tube bird feeder with a roof|a bird seed dispenser',
  kinds: { vogelhaus: 1 },
  vary: { hang: ['none', 'pole'], body: ['tube', 'house'] },
  turns: 180,
  give: [0.2, 0.15],
  mats: { dach: { kind: 'metal', color: '#4a5a50', gloss: 0.3 }, glas: { kind: 'glass', color: '#dfe6e2', clear: 0.5 }, korn: { kind: 'gravel', color: '#8a6a3c' }, iron: EISEN }, // prettier-ignore
  groups: {
    rohr: [
      dreh([[0, 0], [0.13, 0], [0.145, 0.012], [0.145, 0.03], [0.135, 0.03], [0.13, 0.015], [0, 0.015]], 'dach'), // prettier-ignore
      dreh([[0.072, 0.02], [0.072, 0.26]], 'glas'), // prettier-ignore
      dreh([[0, 0.02], [0.066, 0.02], [0.066, 0.2], [0, 0.215]], 'korn'), // prettier-ignore
      dreh([[0, 0.34], [0.03, 0.33], [0.1, 0.295], [0.15, 0.262], [0.152, 0.255], [0.07, 0.258], [0, 0.26]], 'dach'), // prettier-ignore
      rohr(
        [
          [-0.03, 0.325, 0],
          [-0.02, 0.4, 0],
          [0, 0.42, 0],
          [0.02, 0.4, 0],
          [0.03, 0.325, 0],
        ],
        0.006,
        'iron'
      ),
    ],
    haus: [
      box([0, 0.012, 0], [0.3, 0.022, 0.24], 'dach', { round: 0.006 }),
      box([0, 0.14, 0], [0.2, 0.22, 0.13], 'korn'),
      box([0, 0.14, 0.07], [0.22, 0.24, 0.004], 'glas', { mirror: 'z' }),
      box([0.115, 0.14, 0], [0.016, 0.25, 0.17], 'dach', { mirror: 'x' }),
      tafel([[-0.18, 0.245, 0.16], [0.18, 0.245, 0.16], [0.18, 0.35, 0], [-0.18, 0.35, 0]], 0.012, 'dach', { mirror: 'z' }), // prettier-ignore
      rohr(
        [
          [-0.09, 0.3, 0],
          [-0.06, 0.44, 0],
          [0, 0.48, 0],
          [0.06, 0.44, 0],
          [0.09, 0.3, 0],
        ],
        0.006,
        'iron'
      ),
    ],
  },
  parts: [
    grp('rohr', [0, 0, 0], { if: ['hang=none', 'body=tube'] }),
    grp('haus', [0, 0, 0], { if: ['hang=none', 'body=house'] }),
    grp('rohr', [0, 1.3, 0], { if: ['hang=pole', 'body=tube'] }),
    grp('haus', [0, 1.24, 0], { if: ['hang=pole', 'body=house'] }),
    rohr([[-0.34, 0, 0], [-0.34, 1.2, 0], [-0.33, 1.7, 0], [-0.24, 1.9, 0], [-0.1, 1.93, 0], [0, 1.84, 0], [0.01, 1.74, 0]], 0.014, 'iron', { if: 'hang=pole' }), // prettier-ignore
  ],
};
export const sonnenuhr = {
  v: 1,
  id: 'sonnenuhr',
  name: 'Sonnenuhr',
  looks: 'a sundial on a stone pedestal|an armillary sphere sundial in a garden',
  kinds: { skulptur: 0.9, vogelbad: 0.15, formal: 0.3 },
  vary: { top: ['plate', 'sphere'] },
  knots: { y: [0.8, 0.5, 1.0] },
  turns: 180,
  give: [0.2, 0.05],
  mats: {
    stein: { kind: 'stone', color: '#b0aa9b', worn: 0.5 },
    messing: { kind: 'metal', color: '#8a7340', worn: 0.3, gloss: 0.4 },
  },
  parts: [
    box([0, 0.05, 0], [0.38, 0.1, 0.38], 'stein', { round: 0.01 }),
    dreh([[0, 0.1], [0.16, 0.1], [0.16, 0.13], [0.12, 0.17], [0.095, 0.24], [0.11, 0.42], [0.085, 0.66], [0.1, 0.72], [0.15, 0.76], [0, 0.76]], 'stein'), // prettier-ignore
    dreh([[0, 0.76], [0.2, 0.76], [0.21, 0.772], [0.21, 0.79], [0.2, 0.8], [0, 0.8]], 'stein'), // prettier-ignore
    ...wenn('top=plate', [
      dreh([[0, 0.8], [0.165, 0.8], [0.165, 0.81], [0, 0.812]], 'messing'), // prettier-ignore
      { is: 'plate', plane: 'side', at: 0, thick: 0.008, outline: [[0.1, 0.81], [-0.11, 0.81], [-0.1, 0.83], [-0.05, 0.9], [-0.085, 0.965], [0.09, 0.82]], mat: 'messing' }, // prettier-ignore
    ]),
    ...wenn('top=sphere', [
      rund([0, 0.8, 0], [0, 0.88, 0], 0.03, 'messing'),
      ...[[0, 0], [90, 0], [0, 68]].map(([a, b]) => rohr(Array.from({ length: 20 }, (_, i) => { const w = rad(i * 18), x = 0.19 * Math.cos(w), y = 0.19 * Math.sin(w); return b ? [r3(x), r3(1.06 + y * Math.cos(rad(b))), r3(y * Math.sin(rad(b)))] : a ? [0, r3(1.06 + y), r3(x)] : [r3(x), r3(1.06 + y), 0]; }), [0.008, 0.024], 'messing', { closed: true })), // prettier-ignore
      rund([0.02, 0.84, 0.13], [-0.02, 1.28, -0.13], 0.01, 'messing'),
    ]),
  ],
};
export const schubkarre = {
  v: 1,
  id: 'schubkarre',
  name: 'Schubkarre mit Blumen',
  looks: 'a wheelbarrow planted with flowers|an old wooden wheelbarrow|a garden wheelbarrow',
  kinds: { upcycling: 1, kuebel: 0.4, blumenkasten: 0.3 },
  vary: { plants: ['flowers', 'green', 'none'], kind: ['wood', 'metal'] },
  give: [0.2, 0.15],
  mats: { holz: { ...W }, wanne: { kind: 'metal', color: '#5f7466', worn: 0.4 }, iron: EISEN, reifen: { kind: 'plastic', color: '#26272a' }, erde: ERDE }, // prettier-ignore
  parts: [
    // (its wheel to the left, the handles to the right)
    bar([-0.66, 0.24, 0.1], [0.78, 0.5, 0.27], [0.045, 0.04], 'holz', { mirror: 'z' }),
    { is: 'lathe', at: [-0.62, 0.22, -0.03], rot: [90, 0, 0], profile: [[0.19, 0.005], [0.22, 0.01], [0.22, 0.05], [0.19, 0.055], [0.19, 0.005]], mat: 'holz', if: 'kind=wood' }, // prettier-ignore
    { is: 'lathe', at: [-0.62, 0.22, -0.035], rot: [90, 0, 0], profile: [[0.14, 0.01], [0.18, 0], [0.215, 0.015], [0.22, 0.035], [0.215, 0.055], [0.18, 0.07], [0.14, 0.06], [0.14, 0.01]], mat: 'reifen', if: 'kind=metal' }, // prettier-ignore
    bar([-0.62, 0.22, 0], [-0.62, 0.41, 0], [0.03, 0.02], 'holz', { repeat: { n: 6, around: [-0.62, 0.22, 0], axis: 'z', angle: 360 } }), // prettier-ignore
    rund([-0.62, 0.22, -0.11], [-0.62, 0.22, 0.11], 0.028, 'iron'),
    bar([0.3, 0.42, 0.2], [0.36, 0, 0.24], [0.045, 0.04], 'holz', { mirror: 'z' }),
    ...wenn('kind=wood', [
      tafel([[-0.4, 0.34, 0.2], [0.34, 0.47, 0.2], [0.44, 0.74, 0.31], [-0.5, 0.62, 0.31]], 0.022, 'holz', { mirror: 'z' }), // prettier-ignore
      tafel(
        [
          [-0.4, 0.34, -0.2],
          [-0.4, 0.34, 0.2],
          [-0.52, 0.62, 0.3],
          [-0.52, 0.62, -0.3],
        ],
        0.022,
        'holz'
      ),
      tafel(
        [
          [0.34, 0.47, -0.2],
          [0.34, 0.47, 0.2],
          [0.42, 0.74, 0.3],
          [0.42, 0.74, -0.3],
        ],
        0.022,
        'holz'
      ),
      tafel(
        [
          [-0.4, 0.34, -0.2],
          [0.34, 0.47, -0.2],
          [0.34, 0.47, 0.2],
          [-0.4, 0.34, 0.2],
        ],
        0.022,
        'holz'
      ),
    ]),
    { is: 'loft', rings: [[-0.02, 0.36, 0, 0.56, 0.34, 0.6], [-0.03, 0.46, 0, 0.84, 0.5, 0.6], [-0.04, 0.6, 0, 0.98, 0.62, 0.6], [-0.04, 0.63, 0, 1.02, 0.66, 0.6]], mat: 'wanne', if: 'kind=metal' }, // prettier-ignore
    {
      is: 'loft',
      rings: [
        [-0.03, 0.56, 0, 0.8, 0.5, 0.6],
        [-0.03, 0.62, 0, 0.86, 0.54, 0.6],
      ],
      mat: 'erde',
    },
    ...wenn('plants=flowers', beet(-0.46, 0.38, 0.6, 0.46, 0.34, '#d0476a')),
    ...wenn('plants=green', beet(-0.46, 0.38, 0.6, 0.46, 0.32, '')),
  ],
};
const TOPF = (r, h) => [
  dreh([[0, 0], [r * 0.68, 0], [r * 0.92, h * 0.82], [r, h * 0.82], [r, h], [r * 0.9, h], [r * 0.86, h * 0.86], [0, h * 0.84]].map(q => q.map(r3)), 'topf'), // prettier-ignore
];
export const pflanztreppe = {
  v: 1,
  id: 'pflanztreppe',
  name: 'Pflanztreppe',
  looks: 'a plant stand with shelves of flower pots|a ladder shelf with potted plants|a tiered wooden flower stand',
  kinds: { kuebel: 0.9, kraeuter: 0.6, upcycling: 0.4, blumenkasten: 0.3 },
  vary: { shape: ['stairs', 'rack'], pots: ['yes', 'no'] },
  give: [0.25, 0.15],
  mats: { holz: { ...HELL }, topf: { kind: 'clay', color: '#b5694a' } },
  groups: { topf: [...TOPF(0.095, 0.16), kraut('flower', [0, 0.13, 0], [0.26, 0.24, 0.26], { bloom: '#c8434f' })], gruen: [...TOPF(0.1, 0.17), kraut('shrub', [0, 0.14, 0], [0.26, 0.26, 0.26])] }, // prettier-ignore
  parts: [
    ...wenn('shape=stairs', [
      ...[[0.24, 0.36], [0.56, 0.1], [0.88, -0.16]].map(([y, z]) => box([0, y, r3(z - 0.06)], [0.98, 0.02, 0.1], 'holz', reihe(2, [0, 0, 0.115]))), // prettier-ignore
      bar([0.47, 0.02, 0.44], [0.47, 0.88, -0.24], [0.05, 0.024], 'holz', { mirror: 'x' }),
      bar([0.47, 0, -0.26], [0.47, 0.9, -0.26], [0.04, 0.03], 'holz', { mirror: 'x' }),
      ...wenn('pots=yes', [[0.25, 0.36], [0.57, 0.1], [0.89, -0.16]].flatMap(([y, z], k) => [-0.32, 0, 0.32].map((x, i) => grp((i + k) % 2 ? 'gruen' : 'topf', [x, y, z], { rot: [0, 40 * (i + k), 0] })))), // prettier-ignore
    ]),
    ...wenn('shape=rack', [
      bar([0.45, 0, 0.16], [0.45, 1.5, 0.16], [0.04, 0.04], 'holz', { mirror: 'xz' }),
      ...[0.16, 0.6, 1.04, 1.46].map(y => box([0, y, -0.13], [0.92, 0.02, 0.08], 'holz', reihe(4, [0, 0, 0.087]))),
      ...wenn('pots=yes', [0.17, 0.61, 1.05].flatMap((y, k) => [-0.3, 0, 0.3].map((x, i) => grp((i + k) % 2 ? 'gruen' : 'topf', [x, y, 0], { rot: [0, 50 * (i + k), 0] })))), // prettier-ignore
    ]),
  ],
};
export const quellstein = {
  v: 1,
  id: 'quellstein',
  name: 'Quellstein',
  looks: 'a bubbling boulder fountain with pebbles|a stone column with water running down|a stone ball water feature',
  kinds: { brunnen: 1, findling: 0.6, steingarten: 0.3, japanisch: 0.2 },
  vary: { shape: ['column', 'boulder', 'ball'] },
  turns: 180,
  give: [0.25, 0.2],
  mats: { stein: { kind: 'stone', color: '#8f8b82', worn: 0.4 }, kies: { kind: 'gravel', color: '#a8a296' }, wasser: WASSER, nass: { kind: 'stone', color: '#6f6c66', gloss: 0.6 } }, // prettier-ignore
  parts: [
    dreh([[0, 0], [0.62, 0], [0.6, 0.03], [0.42, 0.06], [0, 0.075]], 'kies'), // prettier-ignore
    ...Array.from({ length: 14 }, (_, i) => ({ is: 'ball', at: [r3(0.52 * Math.cos(rad(i * 25.7))), 0.05, r3(0.52 * Math.sin(rad(i * 25.7)))], size: [r3(0.13 + 0.06 * wurf(i)), r3(0.08 + 0.04 * wurf(i + 5)), r3(0.11 + 0.05 * wurf(i + 9))], mat: 'stein', rot: [0, i * 40, 0] })), // prettier-ignore
    { is: 'loft', rings: [[0, 0.03, 0, 0.32, 0.27, 0.6], [0.01, 0.3, 0, 0.3, 0.26, 0.6, 3], [-0.01, 0.62, 0.01, 0.28, 0.24, 0.55, -2], [0, 0.92, 0, 0.25, 0.22, 0.5, 4], [0.01, 1.0, 0, 0.17, 0.15, 0.4]], mat: 'stein', if: 'shape=column' }, // prettier-ignore
    { is: 'loft', rings: [[0, 0.02, 0, 0.56, 0.44, 0.35], [0.02, 0.16, 0, 0.66, 0.52, 0.35, 4], [-0.01, 0.34, 0.01, 0.58, 0.46, 0.3, 8], [0, 0.46, 0, 0.36, 0.28, 0.2, 5], [0, 0.5, 0, 0.1, 0.08, 0.1]], mat: 'nass', if: 'shape=boulder' }, // prettier-ignore
    { is: 'ball', at: [0, 0.36, 0], size: [0.62, 0.62, 0.62], mat: 'nass', if: 'shape=ball' },
    dreh([[0, 1.03], [0.035, 1.02], [0.06, 1.0], [0, 0.99]], 'wasser', { if: 'shape=column' }), // prettier-ignore
  ],
};
export const gabione = {
  v: 1,
  id: 'gabione',
  name: 'Steinkorb',
  looks: 'a gabion wall of wire baskets filled with stones|a gabion bench with a wooden seat|wire cages with stones',
  kinds: { steinmauer: 0.9, bank: 0.3, hochbeet: 0.2, sichtschutz: 0.2 },
  vary: { top: ['none', 'wood'] },
  knots: { y: [0.5, 0.3, 1.2] },
  turns: 180,
  give: [0.45, 0.25],
  mats: { stein: { kind: 'brick', color: '#8f8a80', color2: '#a9a397', joint: [0.15, 0.1], worn: 0.9 }, draht: { kind: 'metal', color: '#9ea1a1', gloss: 0.4 }, holz: { ...HELL } }, // prettier-ignore
  parts: [
    box([0, 0.25, 0], [1.56, 0.49, 0.46], 'stein', { round: 0.02 }),
    bar([-0.8, 0.0, 0.245], [-0.8, 0.505, 0.245], 0.007, 'draht', {
      round: true,
      mirror: 'z',
      ...reihe(17, [0.1, 0, 0]),
    }),
    bar([-0.8, 0.005, 0.25], [0.8, 0.005, 0.25], 0.007, 'draht', {
      round: true,
      mirror: 'z',
      ...reihe(6, [0, 0.1, 0]),
    }),
    bar([0.8, 0.005, -0.25], [0.8, 0.005, 0.25], 0.007, 'draht', {
      round: true,
      mirror: 'x',
      ...reihe(6, [0, 0.1, 0]),
    }),
    bar([0.8, 0.0, -0.2], [0.8, 0.505, -0.2], 0.007, 'draht', { round: true, mirror: 'x', ...reihe(5, [0, 0, 0.1]) }),
    bar([-0.8, 0.505, -0.25], [-0.8, 0.505, 0.25], 0.007, 'draht', { round: true, if: 'top=none', ...reihe(17, [0.1, 0, 0]) }), // prettier-ignore
    box([0, 0.525, -0.18], [1.62, 0.035, 0.11], 'holz', { round: 0.005, if: 'top=wood', ...reihe(4, [0, 0, 0.12]) }),
  ],
};
export const pumpe = {
  v: 1,
  id: 'pumpe',
  name: 'Schwengelpumpe',
  looks: 'an old cast iron hand water pump|a garden hand pump with a basin|a green village water pump',
  kinds: { brunnen: 0.8, fass: 0.2, laendlich: 0.3, upcycling: 0.2 },
  vary: { base: ['none', 'trough', 'barrel'] },
  give: [0.2, 0.15],
  mats: {
    guss: { kind: 'metal', color: '#2f4a3a', worn: 0.3, gloss: 0.4 },
    stein: STEIN,
    wasser: WASSER,
    daube: { ...W },
    iron: EISEN,
  },
  groups: {
    pumpe: [
      dreh([[0, 0], [0.13, 0], [0.13, 0.025], [0.06, 0.05], [0.05, 0.1], [0.05, 0.5], [0.065, 0.53], [0.08, 0.56], [0.085, 0.84], [0.1, 0.86], [0.1, 0.885], [0.05, 0.92], [0.02, 0.96], [0, 0.965]], 'guss'), // prettier-ignore
      rohr(
        [
          [0.06, 0.7, 0],
          [0.16, 0.71, 0],
          [0.24, 0.68, 0],
          [0.27, 0.6, 0],
        ],
        0.05,
        'guss'
      ),
      rohr([[0.0, 0.96, 0], [-0.07, 1.06, 0], [-0.16, 1.1, 0], [-0.3, 1.0, 0], [-0.4, 0.72, 0], [-0.42, 0.5, 0], [-0.47, 0.42, 0]], [0.03, 0.04], 'guss'), // prettier-ignore
      rund([0, 0.9, 0], [0, 1.02, 0], 0.022, 'iron'),
    ],
  },
  parts: [
    grp('pumpe', [0, 0, 0], { if: 'base!=barrel' }),
    grp('pumpe', [0, 0.62, 0], { if: 'base=barrel' }),
    ...wenn('base=trough', [
      box([0.48, 0.16, 0.2], [0.56, 0.32, 0.08], 'stein', { mirror: 'z', round: 0.015 }),
      box([0.24, 0.16, 0], [0.08, 0.32, 0.36], 'stein', { round: 0.015 }),
      box([0.72, 0.16, 0], [0.08, 0.32, 0.36], 'stein', { round: 0.015 }),
      box([0.48, 0.25, 0], [0.42, 0.01, 0.34], 'wasser'),
    ]),
    ...wenn('base=barrel', [
      dreh([[0, 0], [0.26, 0], [0.3, 0.2], [0.31, 0.32], [0.3, 0.45], [0.27, 0.62], [0, 0.62]], 'daube'), // prettier-ignore
      ...[0.1, 0.5].map(y => dreh([[0.27, y], [0.315, y], [0.317, y + 0.035], [0.27, y + 0.035]].map(q => q.map(r3)), 'iron')), // prettier-ignore
    ]),
  ],
};
export const wegleuchte = {
  v: 1,
  id: 'wegleuchte',
  name: 'Wegleuchte',
  looks: 'a modern bollard light|a garden path light|a low outdoor post lamp',
  kinds: { wegleuchte: 1, laterne: 0.4 },
  vary: { form: ['round', 'square', 'hat'] },
  turns: 90,
  give: [0.2, 0.05],
  mats: {
    stahl: { kind: 'metal', color: '#4a4c4e', gloss: 0.4 },
    licht: { kind: 'glow', color: '#ffe9bf', color2: '#ffd58a' },
  },
  parts: [
    ...wenn('form=round', [
      dreh([[0, 0], [0.1, 0], [0.1, 0.012], [0.055, 0.014], [0.055, 0.6], [0, 0.6]], 'stahl'), // prettier-ignore
      dreh([[0, 0.6], [0.05, 0.6], [0.05, 0.72], [0, 0.72]], 'licht'), // prettier-ignore
      dreh([[0, 0.72], [0.058, 0.72], [0.058, 0.79], [0.05, 0.8], [0, 0.8]], 'stahl'), // prettier-ignore
    ]),
    ...wenn('form=square', [
      box([0, 0.3, 0], [0.1, 0.6, 0.1], 'stahl', { round: 0.004 }),
      box([0, 0.66, 0], [0.088, 0.12, 0.088], 'licht'),
      box([0, 0.76, 0], [0.1, 0.08, 0.1], 'stahl', { round: 0.004 }),
    ]),
    ...wenn('form=hat', [
      rund([0, 0, 0], [0, 0.56, 0], 0.03, 'stahl'),
      dreh([[0, 0.5], [0.035, 0.5], [0.04, 0.58], [0, 0.6]], 'licht'), // prettier-ignore
      dreh([[0, 0.68], [0.02, 0.675], [0.06, 0.64], [0.13, 0.59], [0.132, 0.582], [0.05, 0.6], [0, 0.61]], 'stahl'), // prettier-ignore
    ]),
  ],
};

// ---------------- large things ----------------
export const badefass = {
  v: 1,
  id: 'badefass',
  name: 'Badefass',
  looks: 'a round wooden hot tub with steps|a barrel hot tub with a stove pipe|a wood fired garden bath tub',
  kinds: { badezuber: 1, fass: 0.3, pool: 0.3, sauna: 0.2 },
  vary: { stove: ['yes', 'no'], steps: ['yes', 'no'] },
  give: [0.15, 0.08],
  mats: { holz: { ...HELL }, iron: { ...STAHL }, rohr: EISEN, wasser: { kind: 'water', color: '#5c8c90' } },
  parts: [
    box([0, 0.5, 0.9], [0.118, 1.0, 0.042], 'holz', { round: 0.004, ...ring(48) }),
    dreh([[0.87, 0], [0.87, 0.9], [0, 0.9]], 'holz', { seen: false }), // prettier-ignore
    dreh([[0.9, 0.995], [0.96, 0.995], [0.965, 1.005], [0.965, 1.03], [0.84, 1.03], [0.84, 0.995], [0.9, 0.995]], 'holz'), // prettier-ignore
    ...[0.2, 0.72].map(y => dreh([[0.921, y], [0.927, y], [0.927, y + 0.03], [0.921, y + 0.03]].map(q => q.map(r3)), 'iron')), // prettier-ignore
    dreh([[0, 0.9], [0.87, 0.9], [0.87, 0.905], [0, 0.905]], 'wasser'), // prettier-ignore
    rund([-0.46, 0.84, -0.46], [-0.46, 2.15, -0.46], 0.13, 'rohr', { if: 'stove=yes' }),
    { is: 'lathe', at: [-0.46, 2.15, -0.46], profile: [[0, 0.12], [0.11, 0.05], [0.11, 0.035], [0, 0.04]], mat: 'rohr', if: 'stove=yes' }, // prettier-ignore
    ...wenn('steps=yes', [
      box([0, 0.27, 1.14], [0.7, 0.03, 0.26], 'holz'),
      box([0, 0.54, 1.03], [0.7, 0.03, 0.2], 'holz'),
      { is: 'plate', plane: 'side', at: 0.36, thick: 0.035, outline: [[0.94, 0], [1.28, 0], [1.28, 0.27], [1.13, 0.27], [1.13, 0.54], [0.94, 0.54]], mat: 'holz', mirror: 'x' }, // prettier-ignore
    ]),
  ],
};
export const fasssauna = {
  v: 1,
  id: 'fasssauna',
  name: 'Fasssauna',
  looks: 'a barrel sauna in a garden|a round wooden sauna shaped like a barrel',
  kinds: { sauna: 1, gartenhaus: 0.3, fass: 0.2, wagen: 0.2 },
  vary: { front: ['glass', 'door'], pipe: ['yes', 'no'] },
  give: [0.1, 0.2],
  mats: {
    holz: { ...HELL },
    tuer: { ...HELL, color: '#a98659' },
    glas: { kind: 'glass', color: '#3d464a', clear: 0.35 },
    iron: EISEN,
  },
  parts: [
    // staves round an axis that lies along z
    box([0, 2.05, 0], [0.148, 0.045, 2.3], 'holz', { repeat: { n: 42, around: [0, 1.06, 0], axis: 'z', angle: 360 } }),
    ...[1.0, 0.55, -0.55, -1.0].map(z => rohr(Array.from({ length: 24 }, (_, i) => [r3(1.02 * Math.cos(rad(i * 15))), r3(1.06 + 1.02 * Math.sin(rad(i * 15))), z]), [0.006, 0.035], 'iron', { closed: true, round: false })), // prettier-ignore
    { is: 'plate', plane: 'front', at: 0.98, thick: 0.045, smooth: true, outline: Array.from({ length: 20 }, (_, i) => [r3(0.97 * Math.cos(rad(i * 18))), r3(1.06 + 0.97 * Math.sin(rad(i * 18)))]), holes: [[[-0.33, 0.2], [0.33, 0.2], [0.33, 1.88], [-0.33, 1.88]]], mat: 'holz' }, // prettier-ignore
    { is: 'plate', plane: 'front', at: -1.05, thick: 0.045, smooth: true, outline: Array.from({ length: 20 }, (_, i) => [r3(0.97 * Math.cos(rad(i * 18))), r3(1.06 + 0.97 * Math.sin(rad(i * 18)))]), mat: 'holz', seen: false }, // prettier-ignore
    box([0, 1.04, 0.98], [0.64, 1.66, 0.02], 'glas', { if: 'front=glass' }),
    box([0, 1.04, 0.98], [0.64, 1.66, 0.035], 'tuer', { if: 'front=door' }),
    box([0, 1.45, 1.001], [0.3, 0.4, 0.01], 'glas', { if: 'front=door' }),
    rund([0.26, 0.9, 1.03], [0.26, 1.2, 1.03], 0.03, 'holz'),
    // its two cradles
    { is: 'plate', plane: 'front', at: 0.72, thick: 0.09, outline: [[-0.95, 0], [0.95, 0], [0.9, 0.48], [0.72, 0.34], [0.42, 0.13], [0, 0.05], [-0.42, 0.13], [-0.72, 0.34], [-0.9, 0.48]], mat: 'tuer', mirror: 'z' }, // prettier-ignore
    rund([0.3, 1.95, -0.6], [0.3, 2.55, -0.6], 0.13, 'iron', { if: 'pipe=yes' }),
    { is: 'lathe', at: [0.3, 2.55, -0.6], profile: [[0, 0.13], [0.12, 0.06], [0.12, 0.045], [0, 0.05]], mat: 'iron', if: 'pipe=yes' }, // prettier-ignore
  ],
};
export const gartenschrank = {
  v: 1,
  id: 'gartenschrank',
  name: 'Gartenschrank',
  looks: 'a tall wooden garden tool cabinet with doors|an outdoor storage cupboard|a narrow wooden garden locker',
  kinds: { gartenhaus: 0.4, holzlager: 0.2 },
  vary: { roof: ['slope', 'flat'], doors: [2, 1] },
  give: [0.3, 0.2],
  mats: { holz: { kind: 'wood', color: '#a98458', joint: [0.09, 2] }, rahmen: { ...W, color: '#8d6d49' }, dach: { kind: 'felt', color: '#4c4b49' }, iron: EISEN }, // prettier-ignore
  parts: [
    box([0, 0.9, -0.24], [0.9, 1.7, 0.02], 'holz', { seen: false }),
    box([0.44, 0.9, 0], [0.02, 1.7, 0.48], 'holz', { mirror: 'x' }),
    box([0, 0.07, 0], [0.88, 0.03, 0.48], 'rahmen'),
    bar([0.43, 0, 0.23], [0.43, 1.74, 0.23], [0.045, 0.045], 'rahmen', { mirror: 'x' }),
    bar([0.43, 0, -0.23], [0.43, 1.74, -0.23], [0.045, 0.045], 'rahmen', { mirror: 'x' }),
    box([0.205, 0.9, 0.245], [0.4, 1.62, 0.022], 'holz', { mirror: 'x', if: 'doors=2' }),
    box([0, 0.9, 0.245], [0.81, 1.62, 0.022], 'holz', { if: 'doors=1' }),
    box([0.205, 0.3, 0.262], [0.38, 0.07, 0.014], 'rahmen', { mirror: 'x', if: 'doors=2', ...reihe(2, [0, 1.2, 0]) }),
    box([0, 0.3, 0.262], [0.78, 0.07, 0.014], 'rahmen', { if: 'doors=1', ...reihe(2, [0, 1.2, 0]) }),
    bar([0.05, 0.86, 0.275], [0.05, 0.98, 0.275], 0.016, 'iron', { round: true }),
    tafel([[-0.53, 1.72, 0.36], [0.53, 1.72, 0.36], [0.53, 1.9, -0.3], [-0.53, 1.9, -0.3]], 0.03, 'dach', { if: 'roof=slope' }), // prettier-ignore
    { is: 'plate', plane: 'side', at: 0.44, thick: 0.02, outline: [[-0.24, 1.7], [0.24, 1.7], [0.24, 1.74], [-0.24, 1.87]], mat: 'holz', mirror: 'x', if: 'roof=slope' }, // prettier-ignore
    box([0, 1.76, 0.02], [1.02, 0.04, 0.6], 'dach', { if: 'roof=flat' }),
  ],
};
export const gartendusche = {
  v: 1,
  id: 'gartendusche',
  name: 'Gartendusche',
  looks: 'an outdoor garden shower|an outdoor shower with a wooden wall|a garden shower column',
  kinds: { dusche: 1 },
  vary: { wall: ['boards', 'none'] },
  give: [0.3, 0.2],
  mats: { holz: { ...HELL }, stahl: STAHL },
  parts: [
    box([0, 0.05, -0.36], [0.94, 0.028, 0.09], 'holz', { round: 0.004, ...reihe(9, [0, 0, 0.1]) }),
    box([0.4, 0.018, 0.04], [0.06, 0.036, 0.88], 'holz', { mirror: 'x' }),
    ...wenn('wall=boards', [
      box([-0.42, 1.06, -0.46], [0.13, 2.12, 0.024], 'holz', { round: 0.003, ...reihe(7, [0.14, 0, 0]) }),
      box([0, 0.5, -0.487], [0.98, 0.08, 0.03], 'holz', reihe(2, [0, 1.2, 0])),
    ]),
    box([0, 1.05, -0.4], [0.1, 2.1, 0.05], 'holz', { if: 'wall=none' }),
    rund([0, 0.95, -0.42], [0, 2.1, -0.42], 0.024, 'stahl'),
    rohr(
      [
        [0, 2.08, -0.42],
        [0, 2.15, -0.36],
        [0, 2.16, -0.2],
        [0, 2.13, -0.1],
      ],
      0.022,
      'stahl'
    ),
    { is: 'lathe', at: [0, 2.1, -0.08], profile: [[0, 0.03], [0.02, 0.028], [0.1, 0.012], [0.102, 0], [0, 0]], mat: 'stahl' }, // prettier-ignore
    rund([-0.07, 1.05, -0.4], [0.07, 1.05, -0.4], 0.04, 'stahl'),
    rund([0.07, 1.05, -0.4], [0.12, 1.05, -0.4], 0.055, 'stahl'),
  ],
};
export const sonnensegel = {
  v: 1,
  id: 'sonnensegel',
  name: 'Sonnensegel',
  looks: 'a triangular shade sail on posts|a sun sail over a terrace|a canvas awning stretched between poles',
  kinds: { segel: 1, schirm: 0.2, pergola: 0.2 },
  vary: { corners: ['three', 'four'] },
  give: [0.3, 0.3],
  mats: { tuch: { kind: 'cloth', color: '#e6dcc6' }, mast: { ...W }, iron: STAHL },
  parts: [
    ...wenn('corners=three', [
      tafel(
        [
          [-1.75, 2.15, 1.2],
          [1.75, 2.35, 1.1],
          [0, 2.75, -1.6],
        ],
        0.008,
        'tuch',
        { sag: 0.16 }
      ),
      rund([-2.0, 0, 1.4], [-1.95, 2.3, 1.36], 0.1, 'mast'),
      rund([2.0, 0, 1.3], [1.95, 2.5, 1.26], 0.1, 'mast'),
      rund([0, 0, -1.9], [0, 2.9, -1.84], 0.1, 'mast'),
      rund([-1.75, 2.15, 1.2], [-1.96, 2.24, 1.37], 0.012, 'iron'),
      rund([1.75, 2.35, 1.1], [1.96, 2.44, 1.27], 0.012, 'iron'),
      rund([0, 2.75, -1.6], [0, 2.84, -1.84], 0.012, 'iron'),
    ]),
    ...wenn('corners=four', [
      tafel(
        [
          [-1.7, 2.1, 1.3],
          [1.7, 2.55, 1.3],
          [1.7, 2.1, -1.3],
          [-1.7, 2.55, -1.3],
        ],
        0.008,
        'tuch',
        { sag: 0.14 }
      ),
      rund([-1.9, 0, 1.5], [-1.86, 2.25, 1.46], 0.1, 'mast'),
      rund([1.9, 0, 1.5], [1.86, 2.7, 1.46], 0.1, 'mast'),
      rund([1.9, 0, -1.5], [1.86, 2.25, -1.46], 0.1, 'mast'),
      rund([-1.9, 0, -1.5], [-1.86, 2.7, -1.46], 0.1, 'mast'),
    ]),
  ],
};
export const spielturm = {
  v: 1,
  id: 'spielturm',
  name: 'Spielturm',
  looks: 'a wooden climbing tower with a slide|a playground tower with swings and a slide|a backyard play set',
  kinds: { spielturm: 1, spielhaus: 0.5, schaukel: 0.4, baumhaus: 0.3 },
  vary: { swing: ['yes', 'no'], roof: ['cloth', 'wood'] },
  knots: { y: [1.4, 1.0, 1.7] },
  give: [0.2, 0.2],
  mats: { holz: { ...W }, brett: { ...HELL }, rutsche: { kind: 'plastic', color: '#3f8a4f' }, tuch: { kind: 'cloth', color: '#3f7a5a' }, seil: { kind: 'straw', color: '#c9b78f' }, sitz: { kind: 'plastic', color: '#c9503c' } }, // prettier-ignore
  groups: { schaukel: [box([0, 0.42, 0], [0.42, 0.025, 0.17], 'sitz', { round: 0.01 }), rund([0.19, 0.42, 0], [0.19, 2.18, 0], 0.014, 'seil', { mirror: 'x' })] }, // prettier-ignore
  parts: [
    // the tower stands to the left
    bar([-1.55, 0, 0.5], [-1.55, 2.3, 0.5], [0.09, 0.09], 'holz', { mirror: 'z' }),
    bar([-0.5, 0, 0.5], [-0.5, 2.3, 0.5], [0.09, 0.09], 'holz', { mirror: 'z' }),
    box([-1.025, 1.42, -0.5], [1.14, 0.028, 0.12], 'brett', reihe(9, [0, 0, 0.125])),
    bar([-1.6, 1.36, 0.5], [-0.45, 1.36, 0.5], [0.09, 0.045], 'holz', { mirror: 'z' }),
    box([-1.58, 1.52, 0], [0.022, 0.11, 1.0], 'brett', reihe(4, [0, 0.14, 0])),
    box([-1.025, 1.52, -0.53], [1.0, 0.11, 0.022], 'brett', reihe(4, [0, 0.14, 0])),
    box([-1.36, 1.72, 0.53], [0.34, 0.5, 0.022], 'brett'),
    // the slide to the front, the ladder
    ...[[1.44, 0.58], [1.36, 0.8], [0.5, 1.95], [0.2, 2.35], [0.14, 2.7]].map((q, i, L) => i && tafel([[-1.0, L[i - 1][0], L[i - 1][1]], [-0.56, L[i - 1][0], L[i - 1][1]], [-0.56, q[0], q[1]], [-1.0, q[0], q[1]]], 0.02, 'rutsche')).filter(Boolean), // prettier-ignore
    ...[-1.01, -0.55].map(x => rohr([[x, 1.52, 0.6], [x, 1.44, 0.84], [x, 0.58, 1.98], [x, 0.28, 2.38], [x, 0.21, 2.7]], [0.03, 0.12], 'rutsche', { round: false })), // prettier-ignore
    bar([-1.72, 0, 0.3], [-1.6, 1.44, 0.3], [0.05, 0.04], 'holz', { mirror: 'z' }),
    ...[0.28, 0.56, 0.84, 1.12].map(y =>
      rund([r3(-1.7 + y * 0.08), y, -0.3], [r3(-1.7 + y * 0.08), y, 0.3], 0.035, 'holz')
    ),
    // its roof
    ...['cloth', 'wood'].map(w => tafel([[-1.72, 2.2, 0.68], [-0.33, 2.2, 0.68], [-0.33, 2.78, 0], [-1.72, 2.78, 0]], w === 'cloth' ? 0.01 : 0.03, w === 'cloth' ? 'tuch' : 'brett', { mirror: 'z', if: `roof=${w}` })), // prettier-ignore
    bar([-1.62, 2.75, 0], [-0.43, 2.75, 0], [0.06, 0.05], 'holz'),
    bar([-1.55, 2.28, 0.48], [-1.55, 2.75, 0], [0.05, 0.05], 'holz', { mirror: 'z' }),
    bar([-0.5, 2.28, 0.48], [-0.5, 2.75, 0], [0.05, 0.05], 'holz', { mirror: 'z' }),
    // the swings to the right
    ...wenn('swing=yes', [
      bar([-0.5, 2.24, 0], [1.95, 2.24, 0], [0.11, 0.08], 'holz'),
      bar([2.0, 0, 0.75], [1.82, 2.28, 0.02], [0.08, 0.08], 'holz', { mirror: 'z' }),
      bar([1.94, 0.8, -0.5], [1.94, 0.8, 0.5], [0.06, 0.05], 'holz'),
      grp('schaukel', [0.25, 0, 0], reihe(2, [0.85, 0, 0])),
    ]),
  ],
};
export const huehnerstall = {
  v: 1,
  id: 'huehnerstall',
  name: 'Hühnerstall',
  looks: 'a wooden chicken coop with a wire run|a hen house with a ramp|a rabbit hutch with a run',
  kinds: { huehner: 1, gartenhaus: 0.3, spielhaus: 0.2 },
  vary: { run: ['yes', 'no'] },
  give: [0.25, 0.15],
  mats: { holz: { kind: 'wood', color: '#a67c50', joint: [0.1, 2] }, rahmen: { ...W, color: '#8a6846' }, dach: { kind: 'felt', color: '#55524d' }, draht: { kind: 'metal', color: '#8c9090' }, dunkel: EISEN }, // prettier-ignore
  parts: [
    // the house on legs to the left
    bar([-1.05, 0, 0.36], [-1.05, 1.1, 0.36], [0.055, 0.055], 'rahmen', { mirror: 'z' }),
    bar([-0.2, 0, 0.36], [-0.2, 1.1, 0.36], [0.055, 0.055], 'rahmen', { mirror: 'z' }),
    box([-0.625, 0.78, 0.375], [0.84, 0.64, 0.02], 'holz', { mirror: 'z' }),
    box([-1.06, 0.78, 0], [0.02, 0.64, 0.74], 'holz'),
    { is: 'plate', plane: 'side', at: -0.19, thick: 0.02, outline: [[-0.37, 0.46], [0.37, 0.46], [0.37, 1.1], [0, 1.36], [-0.37, 1.1]], holes: [[[-0.13, 0.5], [0.13, 0.5], [0.13, 0.86], [-0.13, 0.86]]], mat: 'holz' }, // prettier-ignore
    {
      is: 'plate',
      plane: 'side',
      at: -1.06,
      thick: 0.02,
      outline: [
        [-0.37, 1.08],
        [0.37, 1.08],
        [0, 1.36],
      ],
      mat: 'holz',
    },
    box([-0.625, 0.47, 0], [0.86, 0.02, 0.74], 'rahmen'),
    box([-0.625, 0.8, 0.39], [0.34, 0.4, 0.014], 'rahmen'),
    box([-0.625, 0.8, 0.399], [0.26, 0.32, 0.01], 'dunkel'),
    tafel(
      [
        [-1.18, 1.04, 0.5],
        [-0.07, 1.04, 0.5],
        [-0.07, 1.4, 0],
        [-1.18, 1.4, 0],
      ],
      0.03,
      'dach',
      { mirror: 'z' }
    ),
    // the ramp, the run
    tafel(
      [
        [-0.16, 0.47, 0.1],
        [-0.16, 0.47, -0.1],
        [0.5, 0.03, -0.1],
        [0.5, 0.03, 0.1],
      ],
      0.02,
      'rahmen'
    ),
    ...wenn('run=yes', [
      bar([-0.2, 0.03, 0.36], [1.25, 0.03, 0.36], [0.05, 0.045], 'rahmen', { mirror: 'z', ...reihe(2, [0, 0.85, 0]) }),
      bar([0.5, 0, 0.36], [0.5, 0.9, 0.36], [0.045, 0.045], 'rahmen', { mirror: 'z', ...reihe(2, [0.73, 0, 0]) }),
      bar([1.23, 0.03, -0.36], [1.23, 0.03, 0.36], [0.05, 0.045], 'rahmen', reihe(2, [0, 0.85, 0])),
      rund([-0.14, 0.05, 0.36], [-0.14, 0.87, 0.36], 0.004, 'draht', { mirror: 'z', ...reihe(23, [0.06, 0, 0]) }),
      rund([-0.18, 0.1, 0.36], [1.22, 0.1, 0.36], 0.004, 'draht', { mirror: 'z', ...reihe(13, [0, 0.06, 0]) }),
      rund([1.23, 0.05, -0.33], [1.23, 0.87, -0.33], 0.004, 'draht', reihe(12, [0, 0, 0.06])),
      rund([1.23, 0.1, -0.35], [1.23, 0.1, 0.35], 0.004, 'draht', reihe(13, [0, 0.06, 0])),
    ]),
  ],
};
