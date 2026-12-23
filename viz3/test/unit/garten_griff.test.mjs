// feat/garten-griff: the maths of touching things in the garden mode (gg/gg_griff_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GGGRIFFREIN as G } from '../../src/gg/gg_griff_rein.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const site = {
  boundary: [
    [-20, -20],
    [20, -20],
    [20, 20],
    [-20, 20],
  ],
  buildings: [
    {
      key: 'garage',
      name: 'Garage',
      g: 'f',
      foot: [
        [8, 8],
        [14, 8],
        [14, 13],
        [8, 13],
      ],
    },
  ],
  paths: [],
  brook: (x, y) => Math.abs(y - 60),
  wet: 6,
};
const kand = (typ, x, y, az = 270, o = {}) => ({ typ, x, y, az, B: GBBAU.build(typ, o) });

test('a ray meets the ground: flat, on a slope, not in the sky, not from below', () => {
  const flat = () => 0;
  const p = G.bodenpunkt([0, 0, 1.6], [0, 1, -0.2], flat);
  assert.ok(
    near(p[0], 0) && near(p[1], 8, 1e-3) && near(p[2], 0),
    'flat: 1.6 m high, falling 0.2 per metre → 8 m ahead ' + p
  );
  const slope = (x, y) => 0.1 * y; // rising to the north
  const q = G.bodenpunkt([0, 0, 1.6], [0, 1, -0.2], slope);
  assert.ok(near(q[1], 1.6 / 0.3, 1e-3) && near(q[2], 0.1 * q[1], 1e-6), 'slope: meets it earlier ' + q);
  assert.equal(G.bodenpunkt([0, 0, 1.6], [0, 1, 0.05], flat), null, 'looking up: the sky');
  assert.equal(G.bodenpunkt([0, 0, -1], [0, 1, -0.2], flat), null, 'the eye below the ground');
  assert.equal(G.bodenpunkt([0, 0, 1.6], [0, 0, 0], flat), null);
  // ground that answers nonsense counts as level 0 (a tick must never throw)
  const r = G.bodenpunkt([0, 0, 1.6], [1, 0, -1], () => NaN);
  assert.ok(near(r[0], 1.6, 1e-3) && r[2] === 0);
  // a far, shallow hit is still found (steps grow with the distance)
  const far = G.bodenpunkt([0, 0, 2], [1, 0, -0.02], flat);
  assert.ok(near(far[0], 100, 0.01), 'far ' + far);
  const e = G.ebene([0, 0, 10], [1, 0, -1], 2);
  assert.ok(near(e[0], 8) && near(e[1], 0));
  assert.equal(G.ebene([0, 0, 10], [1, 0, 0], 2), null);
  assert.equal(G.ebene([0, 0, 10], [1, 0, 1], 2), null, 'the plane lies behind');
});

test('on foot the preview stands where one looks, 2 to 14 m away, its front to the walker', () => {
  const w = [3, -5];
  let z = G.ziel(w, [3, 3, 0], [0, 1]);
  assert.ok(near(z.x, 3) && near(z.y, 3) && near(z.d, 8), 'in reach: at the crosshair');
  z = G.ziel(w, [3, 45, 0], [0, 1]);
  assert.ok(near(z.x, 3) && near(z.y, 9) && near(z.d, 14), 'too far: 14 m, same direction');
  z = G.ziel(w, [3.5, -4.5, 0], [0, 1]);
  assert.ok(near(z.x, 3) && near(z.y, -3) && near(z.d, 2), 'too near (at the feet): 2 m ahead, where one looks');
  z = G.ziel(w, null, [1, 0]);
  assert.ok(near(z.x, 17) && near(z.y, -5), 'the sky: 14 m ahead');
  z = G.ziel(w, [3, 3, 0], [0, 1], { min: 4, max: 6 });
  assert.ok(near(z.y, 1), 'own limits');
  // the front (az − 90°) looks back to the walker
  for (const [p, want] of [
    [[0, 5], 270],
    [[5, 0], 0],
    [[0, -5], 90],
    [[-5, 0], 180],
  ]) {
    const az = G.azZumGeher([0, 0], p);
    assert.equal(az, want);
    const fr = GBREGELN.frontDeg({ az }),
      back = ((((Math.atan2(-p[0], -p[1]) * 180) / Math.PI) % 360) + 360) % 360;
    assert.ok(near(fr, back), 'front ' + fr + ' looks back ' + back);
  }
  assert.equal(G.azZumGeher([0, 0], [1, 5]) % 15, 0, 'steps of 15°');
  assert.equal(G.azZumGeher([0, 0], [1, 5], 0) % 15 === 0, false, 'free');
  assert.equal(G.drehe(350, 1), 5);
  assert.equal(G.drehe(5, -1), 350);
  assert.equal(G.drehe(90, 2, 5), 100);
  // the ring's knob: the front follows the pointer
  assert.equal(G.azAus([0, 0], [0, 4]), 90, 'pointer north of the pivot: front north, az 90');
  assert.equal(G.azAus([0, 0], [4, 0.4]), 180, 'snaps to 15°');
  assert.equal(G.azAus([0, 0], [4, 0.4], true), 174, 'free with Shift: whole degrees');
});

test('what the adviser says about one candidate here: the place counts, not the stove; overlap; the line of words', () => {
  // a sauna 1 m inside the east boundary: not allowed; in the middle: fits although the adviser always reminds of the chimney sweep
  const edge = G.pruefe(kand('sauna', 17.8, 0), [], site, {});
  assert.equal(edge.lv, 2);
  assert.match(edge.text, /^nur \d(,\d)? m von der Grenze – 3 m Abstand halten$/);
  const mid = G.pruefe(kand('sauna', 0, -8), [], site, {});
  assert.equal(mid.lv, 0, JSON.stringify(mid));
  assert.ok(
    GBREGELN.check([{ id: 1, typ: 'sauna', x: 0, y: -8, az: 270, B: GBBAU.build('sauna', {}) }], site, {}).some(
      w => w.k === 'ofen'
    ),
    'the stove hint exists'
  );
  // outside the plot
  assert.equal(G.pruefe(kand('laube', 30, 0), [], site, {}).lv, 2);
  // on another planned thing (whatever its id), beside it under a metre: a hint
  const other = { id: 7, typ: 'laube', x: 0, y: -8, az: 270, B: GBBAU.build('laube', {}) };
  const on = G.pruefe(kand('laube', 0.5, -8), [other], site, {});
  assert.equal(on.lv, 2);
  assert.match(on.text, /^überschneidet sich mit /);
  const by = G.pruefe(kand('laube', 3.5, -8), [other], site, {});
  assert.equal(by.lv, 1, JSON.stringify(by));
  // on the garage of today
  const g = G.pruefe(kand('laube', 11, 10), [], site, {});
  assert.equal(g.lv, 2);
  assert.match(g.text, /Garage/);
  // the porch to the west is praised – in a few words; turned north it is a remark about the direction, the place still fits
  const west = G.pruefe(kand('laube-veranda', 0, -8, 0), [], site, {});
  assert.equal(GBREGELN.frontDeg({ az: 0 }), 270);
  assert.deepEqual([west.lv, west.richtung], [0, ['Veranda nach Westen: Abendsonne']]);
  const north = G.pruefe(kand('laube-veranda', 0, -8, 90), [], site, {});
  assert.deepEqual([north.lv, north.richtung], [0, ['Veranda nach Norden: meist im Schatten']]);
  // distances and the line
  const B = west,
    it = kand('laube-veranda', 0, -8, 0),
    foot = GBREGELN.corners(it, GBREGELN.wallRect(it.B)),
    A = G.abstaende(foot, site);
  assert.ok(near(A.grenze, GBREGELN.polyDist(foot, site.boundary)) && A.bau.name === 'Garage' && A.bau.d > 0);
  assert.equal(
    G.zeile(B, A, 99),
    `passt hier · ${G.de(A.grenze)} m zur Grenze · ${G.de(A.bau.d)} m zur Garage · Veranda nach Westen: Abendsonne`
  );
  assert.equal(
    G.zeile(B, A, 1),
    `passt hier · ${G.de(A.grenze)} m zur Grenze · Veranda nach Westen: Abendsonne`,
    'a far building is left out'
  );
  assert.equal(G.zeile(edge, { grenze: 1, bau: null }), edge.text, 'the boundary is not said twice');
  assert.equal(
    G.abstaende(
      [
        [30, 0],
        [31, 0],
        [31, 1],
        [30, 1],
      ],
      site
    ).grenze,
    null,
    'outside: no distance to the boundary'
  );
  assert.equal(
    G.abstaende(
      [
        [9, 9],
        [10, 9],
        [10, 10],
        [9, 10],
      ],
      site
    ).bau.d,
    0
  );
  assert.deepEqual(G.abstaende(foot, null), { grenze: null, bau: null });
  // short words
  assert.equal(G.kurz('Laube: nur 1,0 m von der Grenze.', 'Laube'), 'nur 1,0 m von der Grenze');
  assert.equal(G.kurz('„Laube“: die lange Glasseite …', 'Laube'), 'die lange Glasseite …');
  assert.equal(G.kurz('Laube steht auf dem Weg.', 'Laube'), 'steht auf dem Weg');
  // two things of the same name: the sentence reads from the one being set
  assert.equal(G.kurz('Laube und Laube überschneiden sich.', 'Laube'), 'überschneidet sich mit Laube');
  assert.equal(G.kurz('Laube und Sauna stehen weniger als 1 m auseinander.', 'Laube'), 'weniger als 1 m neben Sauna');
  assert.equal(
    G.kurz('Im Grundriss von „Laube“ steht ein Baum von heute.', 'Laube'),
    'Im Grundriss von „Laube“ steht ein Baum von heute'
  );
  assert.deepEqual(
    G.stufe(
      [
        { id: 3, lvl: 'tipp', k: 'x', text: 'a' },
        { id: 3, lvl: 'gut', k: 'y', text: 'b' },
      ],
      3
    ),
    { lv: 0, text: '', k: '' }
  );
  assert.equal(
    G.stufe(
      [
        { id: 3, lvl: 'hint', k: 'x', text: 'a.' },
        { id: 3, lvl: 'warn', k: 'y', text: 'b.' },
        { id: 4, lvl: 'warn', k: 'z', text: 'c' },
      ],
      3
    ).text,
    'b'
  );
  assert.equal(G.stufe([{ id: 3, lvl: 'hint', k: 'x', text: 'a.' }], 3, new Set(['hint:x'])).lv, 0);
  // sizes and money in words
  assert.equal(G.mass({ w: 3.4, d: 2.6 }, {}), '3,4 × 2,6 m');
  assert.equal(G.mass({ w: 6, d: 0.7, h: 1.6 }, { linie: true, flaeche: true }), '6,0 m lang, 1,6 m hoch');
  assert.equal(G.mass({ w: 6, d: 4 }, { flaeche: true }), '6,0 × 4,0 m · 24 m²');
  assert.equal(G.eur(3684), '3 680 €');
  assert.equal(G.eur(120), '120 €');
  assert.equal(G.eur(12345), '12 350 €');
});

test('every type of the catalogue can be asked about a place without an error', () => {
  for (const T of GBKAT.TYPEN) {
    const S = G.pruefe(kand(T.id, 0, -8), [], site, { plants: [] });
    assert.ok([0, 1, 2].includes(S.lv) && typeof S.text === 'string' && Array.isArray(S.richtung), T.id);
  }
  // 40 things in the plan: asking for one candidate stays far below a frame
  // (v26-zusammen: forty again, every fifth of the catalogue – it had forty kinds when this was written and has 195 now)
  const many = GBKAT.TYPEN.filter((T, i) => i % Math.ceil(GBKAT.TYPEN.length / 40) === 0).map((T, i) => ({
    id: i + 1,
    typ: T.id,
    x: -15 + (i % 8) * 4,
    y: -15 + Math.floor(i / 8) * 5,
    az: 270,
    B: GBBAU.build(T.id, {}),
  }));
  const c = kand('laube', 1, 1),
    t0 = performance.now();
  for (let i = 0; i < 20; i++) G.pruefe(c, many, site, {});
  const ms = (performance.now() - t0) / 20;
  // (about 1 ms here; the bound is wide because this machine runs browsers beside the tests)
  assert.ok(ms < 60, 'one check ' + ms.toFixed(2) + ' ms');
});

test('staking out: a hedge between two points, long spans in equal pieces, an area between two corners', () => {
  const lim = GBKAT.typ('hecke').lim.w; // 2 … 20 m
  let L = G.linie([0, 0], [7.3, 0], lim);
  assert.equal(L.length, 1);
  assert.deepEqual([L[0].az, L[0].w], [90, 7.3], 'eastwards: az 90, 7.3 m long');
  assert.ok(near(L[0].x, 3.65) && near(L[0].y, 0));
  assert.ok(near(G.linienEnde([0, 0], L)[0], 7.3) && near(G.linienEnde([0, 0], L)[1], 0));
  // the piece really spans from a to b: its local x axis runs along az
  const c = GBREGELN.corners({ x: L[0].x, y: L[0].y, az: L[0].az }, [-L[0].w / 2, L[0].w / 2, 0, 0]);
  assert.ok(near(c[0][0], 0, 1e-9) && near(c[1][0], 7.3, 1e-9) && near(c[0][1], 0, 1e-9));
  L = G.linie([0, 0], [0, -30], lim);
  assert.deepEqual(
    L.map(s => [s.az, s.w, G.r1(s.y)]),
    [
      [180, 15, -7.5],
      [180, 15, -22.5],
    ],
    'southwards 30 m: two pieces of 15 m'
  );
  L = G.linie([1, 1], [1.5, 1], lim);
  assert.deepEqual([L.length, L[0].w, L[0].x], [1, 2, 2], 'too short: the least length, from the first point');
  assert.deepEqual(G.linie([1, 1], [1.01, 1], lim), []);
  L = G.linie([0, 0], [3, 4], [1, 9]);
  // a slanting line: its direction in whole degrees (36.87° → 37°), the piece starts at the first point
  assert.ok(near(L[0].w, 5) && L[0].az === 37);
  assert.ok(near(L[0].x, 2.5 * Math.sin((37 * Math.PI) / 180)) && near(L[0].y, 2.5 * Math.cos((37 * Math.PI) / 180)));
  assert.deepEqual(G.linienEnde([2, 3], []), [2, 3]);
  // areas: the two clicks are opposite corners, the sides run along az
  const la = GBKAT.typ('rasen').lim; // w 2 … 16, d 2 … 12
  let F = G.flaeche([0, 0], [6, 4], 90, la);
  assert.deepEqual([F.w, F.d, F.az], [6, 4, 90]);
  assert.ok(
    near(F.x, 3) && near(F.y, 2),
    'az 90: local x runs east, local y north – the middle lies between the corners'
  );
  // check through the adviser's own corners: both clicked points are corners of the rectangle
  const corner = (F, p) =>
    GBREGELN.corners(F, [-F.w / 2, F.w / 2, -F.d / 2, F.d / 2]).some(
      q => near(q[0], p[0], 1e-9) && near(q[1], p[1], 1e-9)
    );
  for (const [a, b, az] of [
    [[0, 0], [6, 4], 90],
    [[0, 0], [-6, 4], 90],
    [[2, 1], [8, -3], 0],
    [[2, 1], [5, 9], 30],
    [[0, 0], [-3, -7], 255],
  ]) {
    F = G.flaeche(a, b, az, la);
    assert.ok(corner(F, a), 'the first corner stays ' + JSON.stringify([a, b, az, F]));
    if (az % 90 === 0) assert.ok(corner(F, b), 'the second corner too (clean sizes) ' + JSON.stringify(F));
  }
  F = G.flaeche([0, 0], [40, 0.5], 90, la);
  assert.deepEqual([F.w, F.d], [16, 2], "within the type's limits");
  assert.ok(corner(F, [0, 0]));
});

test('picking: a ray against boxes and crowns, what a click takes, the next behind it', () => {
  const box = { x: 5, y: 0, az: 90, r: [-2, 2, -1, 1], z0: 0, z1: 2.5 };
  // az 90: local x = east → the box spans x 3 … 7, y −1 … 1
  assert.ok(near(G.strahlKasten([0, 0, 1], [1, 0, 0], box), 3));
  assert.equal(G.strahlKasten([0, 5, 1], [1, 0, 0], box), null, 'passes beside');
  assert.equal(G.strahlKasten([0, 0, 3], [1, 0, 0], box), null, 'passes above');
  assert.ok(near(G.strahlKasten([5, 0, 10], [0, 0, -1], box), 7.5), 'from above onto the roof');
  assert.equal(G.strahlKasten([5, 0, 1], [1, 0, 0], box), 0, 'from inside');
  assert.equal(G.strahlKasten([9, 0, 1], [1, 0, 0], box), null, 'behind the eye');
  // turned: az 0 → local x north: the box spans y −2 … 2, x 4 … 6
  assert.ok(near(G.strahlKasten([0, 1.5, 1], [1, 0, 0], Object.assign({}, box, { az: 0 })), 4));
  assert.equal(G.strahlKasten([0, 1.5, 1], [1, 0, 0], box), null);
  // a crown: centre 4 m high, 2 m radius, 3 m half height
  assert.ok(near(G.strahlKrone([0, 0, 4], [1, 0, 0], [10, 0, 4], 2, 3), 8));
  assert.ok(near(G.strahlKrone([10, 0, 20], [0, 0, -1], [10, 0, 4], 2, 3), 13));
  assert.equal(G.strahlKrone([0, 3, 4], [1, 0, 0], [10, 0, 4], 2, 3), null);
  assert.equal(G.strahlKrone([10, 0, 4], [1, 0, 0], [10, 0, 4], 2, 3), 0, 'inside');
  assert.equal(G.strahlKrone([20, 0, 4], [1, 0, 0], [10, 0, 4], 2, 3), null, 'behind');
  // order: what one sees first, then what stands, then what lies
  const D = [
    { art: 'bau', id: 1, liegt: true, t: 9 }, // the terrace under the pergola
    { art: 'bau', id: 2, liegt: false, t: 6 }, // the pergola's box
    { art: 'bau', id: 3, liegt: false, t: 8 }, // the table under it
    { art: 'pflanze', id: 0, liegt: false, t: null }, // not hit
  ];
  assert.deepEqual(
    G.kandidaten(D, { art: 'bau', id: 3 }).map(c => c.id),
    [3, 2, 1],
    'the table one clicked comes first'
  );
  assert.deepEqual(
    G.kandidaten(D, { art: 'bau', id: 1 }).map(c => c.id),
    [2, 3, 1],
    'on the terrace: what stands is taken before what lies'
  );
  assert.deepEqual(
    G.kandidaten(D, null).map(c => c.id),
    [2, 3, 1]
  );
  assert.deepEqual(G.kandidaten([], null), []);
  const C = G.kandidaten(D, null);
  assert.equal(G.amKlick(C, null).id, 2);
  assert.equal(G.amKlick(C, { art: 'bau', id: 2 }).id, 3, 'a second click takes the next behind');
  assert.equal(G.amKlick(C, { art: 'bau', id: 1 }).id, 2, 'and round again');
  assert.equal(G.amKlick(C, { art: 'pflanze', id: 2 }).id, 2, 'a plant with the same number is another thing');
  assert.equal(G.amKlick([], null), null);
  assert.ok(G.gleich({ art: 'bau', id: 2 }, { art: 'bau', id: '2' }) && !G.gleich(null, { art: 'bau', id: 2 }));
  // the ring: beyond the farthest corner, the knob before the front
  const R = G.ring({ x: 1, y: 2, az: 270 }, { hx: 1.7, hy: 1.3, ver: 1.8 });
  assert.ok(
    R.r > Math.hypot(1.7, 3.1) && near(R.knopf[0], 1) && near(R.knopf[1], 2 - R.r),
    'front south (az 270): the knob south ' + JSON.stringify(R)
  );
  assert.equal(G.ring({ x: 0, y: 0, az: 0 }, { hx: 0.2, hy: 0.2, ver: 0 }).r, 1, 'never smaller than a metre');
  const K = G.kreis(1, 2, 3, 12);
  assert.ok(K.length === 12 && K.every(p => near(Math.hypot(p[0] - 1, p[1] - 2), 3)));
});

test('the quick bar: new things come first, a thing used again keeps its place, the one unused longest goes', () => {
  let l = [];
  for (const id of ['laube', 'sauna', 'hochbeet']) l = G.schnellNimm(l, 'bau', id);
  assert.deepEqual(
    l.map(e => e.i),
    ['hochbeet', 'sauna', 'laube']
  );
  l = G.schnellNimm(l, 'bau', 'laube');
  assert.deepEqual(
    l.map(e => e.i),
    ['hochbeet', 'sauna', 'laube'],
    'used again: the keys stay what they were'
  );
  assert.ok(l[2].t > l[0].t);
  for (const id of ['a', 'b', 'c', 'd', 'e']) l = G.schnellNimm(l, 'bau', id);
  assert.equal(l.length, 8);
  l = G.schnellNimm(l, 'pflanze', 'apfel-rebella');
  assert.equal(l.length, 8);
  assert.deepEqual(
    l.map(e => e.i),
    ['apfel-rebella', 'e', 'd', 'c', 'b', 'a', 'hochbeet', 'laube'],
    'sauna was not used for the longest time'
  );
  assert.ok(G.schnellOk({ v: 1, l }) && G.schnellOk(null) && G.schnellOk({ v: 1, l: [] }));
  for (const bad of [
    0,
    'x',
    [],
    {},
    { v: 2, l: [] },
    { v: 1, l: {} },
    { v: 1, l: [null] },
    { v: 1, l: [{ a: 'x', i: 'laube', t: 1 }] },
    { v: 1, l: [{ a: 'bau', i: 5, t: 1 }] },
    { v: 1, l: [{ a: 'bau', i: '', t: 1 }] },
    { v: 1, l: [{ a: 'bau', i: 'laube', t: NaN }] },
    { v: 1, l: Array(9).fill({ a: 'bau', i: 'laube', t: 1 }) },
  ])
    assert.equal(G.schnellOk(bad), false, JSON.stringify(bad));
});

test('into the picture: a point ahead lies in the middle, a footprint one stands in is cut off before the eye', () => {
  const W = 1000,
    H = 500,
    f = 1 / Math.tan((60 * Math.PI) / 360),
    n = 0.1,
    fa = 1000,
    Pm = [f / (W / H), 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0],
    V = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; // the eye at the origin, looking along −Z (north)
  assert.deepEqual(G.szene(1, 2, 3), [1, 3, -2]);
  let p = G.punkt(G.szene(0, 10, 0), V, Pm, W, H);
  assert.ok(near(p[0], 500) && near(p[1], 250), 'straight ahead: the middle ' + p);
  p = G.punkt(G.szene(1, 10, 0), V, Pm, W, H);
  assert.ok(p[0] > 500 && near(p[1], 250), 'to the east: right of the middle');
  p = G.punkt(G.szene(0, 10, -1), V, Pm, W, H);
  assert.ok(p[1] > 250, 'lower: below the middle');
  assert.equal(G.punkt(G.szene(0, -10, 0), V, Pm, W, H), null, 'behind the eye');
  // a square on the ground 1.6 m below the eye, from 2 m behind to 4 m ahead: two corners behind are replaced by two cuts
  const sq = [
    [-1, -2],
    [1, -2],
    [1, 4],
    [-1, 4],
  ].map(q => G.szene(q[0], q[1], -1.6));
  const P2 = G.insBild(sq, V, Pm, W, H);
  assert.equal(P2.length, 4);
  assert.ok(P2.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1])));
  assert.ok(
    P2.filter(q => q[1] > H * 5).length === 2,
    'the cuts lie far below the picture (close before the eye) ' + JSON.stringify(P2)
  );
  assert.equal(
    G.insBild(
      [
        [-1, -2],
        [1, -2],
        [1, -4],
      ].map(q => G.szene(q[0], q[1], 0)),
      V,
      Pm,
      W,
      H
    ).length,
    0,
    'all behind'
  );
  // an open line keeps its ends open
  assert.equal(G.insBild([G.szene(0, 5, 0), G.szene(0, 6, 0)], V, Pm, W, H, { zu: false }).length, 2);
  assert.match(
    G.pfad([
      [1, 2],
      [3.04, 4],
    ]),
    /^M1\.0,2\.0L3\.0,4\.0Z$/
  );
  assert.equal(G.pfad([[1, 2]]), '');
  assert.match(
    G.pfad(
      [
        [1, 2],
        [3, 4],
      ],
      false
    ),
    /^M1\.0,2\.0L3\.0,4\.0$/
  );
});
