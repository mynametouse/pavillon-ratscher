// garten-bestand2: the garden of today put right, part 2 – the format in the plan of the site (site.heute) and the sizes of a tree
// (gbau/gb_bestand_rein.js). Pure, no browser; what it does to the world is tested in viz3/test/garten_bestand2.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBESTREIN } from '../../src/gbau/gb_bestand_rein.js';

const { ARTEN, baumLies, baumListe, hoehe, hoeheSchritt, kroneBand, krone, kroneSchritt, dingLies, dingListe } =
  GBBESTREIN;
// where a made-up site has its trees
const ORIG = [
  [0, 0],
  [10, 5],
  [-6.05, 28.21],
  [15, 3.6],
];
const rund = L => JSON.parse(JSON.stringify(baumListe(baumLies(L, ORIG), ORIG)));

// v27-arten: from seven kinds to forty-six; the seven of V26 keep their ids, so a plan of then finds its trees again
test('the kinds a tree can be added as: a name, a group, a kind of the tree kit, a usual and an old size in the limits', () => {
  const ids = Object.keys(ARTEN),
    zahl = g => ids.filter(id => ARTEN[id].gruppe === g).length;
  for (const id of ['apple', 'cherry', 'alder', 'willow', 'birch', 'spruce', 'tree']) assert.ok(ARTEN[id], id);
  assert.deepEqual([ids.length, zahl('laub'), zahl('nadel'), zahl('obst'), zahl('strauch')], [46, 24, 7, 4, 11]);
  assert.equal(new Set(ids.map(id => ARTEN[id].name)).size, 46);
  for (const [id, A] of Object.entries(ARTEN)) {
    assert.ok(A.name && /^[A-ZÄÖÜ]/.test(A.name), id);
    assert.ok(/^(apple|oakA|oakB|alder|birke|weide|aspen|kirsche|pine|ash|bush[ABCD])$/.test(A.kit), id);
    assert.equal(hoehe(A.h), A.h, id);
    assert.ok(A.r > 0.5 && A.r < A.h, id);
    // small, medium, grown, old: each larger than the one before, all within the limits
    const G = [0, 1, 2, 3].map(s => GBBESTREIN.groesse(id, s));
    assert.deepEqual(G[2], [A.h, A.r], id);
    assert.deepEqual(G[3], A.alt, id);
    for (let s = 0; s < 4; s++) {
      assert.equal(hoehe(G[s][0]), G[s][0], id);
      // (what the band of its shape makes of it: at most a twelfth)
      assert.ok(Math.abs(krone(G[s][1], G[s][0], A.r / A.h) / G[s][1] - 1) < 0.085, `${id} ${s}: ${G[s]}`);
      if (s) assert.ok(G[s][0] > G[s - 1][0] && G[s][1] > G[s - 1][1], id + ' ' + s);
    }
  }
});

test('a plan from before (V20v): four numbers per tree, read and written back unchanged', () => {
  const alt = [
    [0, 0, 3, 1.5],
    [10, 5, -2, 0],
  ];
  const Z = baumLies(alt, ORIG);
  assert.deepEqual(
    [...Z.M],
    [
      [0, [3, 1.5]],
      [1, [-2, 0]],
    ]
  );
  assert.equal(Z.G.size + Z.F.size + Z.N.size + Z.nr, 0);
  assert.deepEqual(rund(alt), alt);
});

test('a tree is named by where the site has it: the nearest within 30 cm, each tree once; nonsense is left out', () => {
  const Z = baumLies(
    [
      [0.1, -0.1, -1.5, 0.5],
      [9999, 9999, 1, 1],
      'unsinn',
      [0, 0, 500, 0],
      [0, 0, 2, 2],
      null,
      [1, 2],
      [10.2, 5.1, NaN, 1],
      { x: 1 },
    ],
    ORIG
  );
  assert.deepEqual([...Z.M], [[0, [-1.5, 0.5]]]);
  // a move of more than 80 m is no entry and does not take the tree away from the entry that follows
  assert.deepEqual(
    [
      ...baumLies(
        [
          [0, 0, 500, 0],
          [0, 0, 2, 2],
        ],
        ORIG
      ).M,
    ],
    [[0, [2, 2]]]
  );
  assert.deepEqual(baumLies('kaputt', ORIG).M.size, 0);
  // a size is two numbers, „steht nicht“ a 0 or 1: an entry with anything else there is left out as a whole
  const B = baumLies(
    [
      [0, 0, 0, 0, 'a', 'b', 1],
      [10, 5, 1, 1, 12, 3, 'ja'],
      [15, 3.6, 0, 0, -4, 3],
      [-6.05, 28.21, 0, 0, 900, 0.01, 0],
    ],
    ORIG
  );
  assert.equal(B.M.size + B.F.size, 0);
  assert.deepEqual([...B.G], [[2, [35, 0.3]]]);
  assert.deepEqual(baumLies([[0, 0, 1, 1]], null).M.size, 0);
});

test('size, „steht nicht“ and added trees: read, cleaned up, written in one order – twice the same', () => {
  const L = [
    ['neu', 1, 3.456, -20.004, 'alder', 14, 4],
    [15, 3.6, 0, 0, 22, 7, 1],
    [10, 5, 0, 0, 12.5, 0],
    [0, 0, 1, -1, 0, 0, 1],
    ['neu', 0, 1, 2, 'apple', 5, 2.6],
    [-6.05, 28.21, 0.5, 0],
  ];
  const Z = baumLies(L, ORIG);
  assert.deepEqual(
    [...Z.M],
    [
      [0, [1, -1]],
      [2, [0.5, 0]],
    ]
  );
  assert.deepEqual(
    [...Z.G],
    [
      [3, [22, 7]],
      [1, [12.5, 0]],
    ]
  );
  assert.deepEqual([...Z.F].sort(), [0, 3]);
  // the added trees are the site's trees n0 + their number
  assert.deepEqual([...Z.N.keys()].sort(), [4, 5]);
  assert.deepEqual(Z.N.get(5), { id: 1, x: 3.46, y: -20, art: 'alder', h: 14, r: 4 });
  assert.equal(Z.nr, 2);
  const out = baumListe(Z, ORIG);
  assert.deepEqual(out, [
    [0, 0, 1, -1, 0, 0, 1],
    [10, 5, 0, 0, 12.5, 0],
    [-6.05, 28.21, 0.5, 0],
    [15, 3.6, 0, 0, 22, 7, 1],
    ['neu', 0, 1, 2, 'apple', 5, 2.6],
    ['neu', 1, 3.46, -20, 'alder', 14, 4],
  ]);
  assert.deepEqual(rund(out), out);
  // an older page reads the first four numbers of an entry and leaves entries that do not start with numbers: the same check
  const alt = out.filter(
    e => Array.isArray(e) && e.length >= 4 && e.slice(0, 4).every(Number.isFinite) && (e[2] || e[3])
  );
  assert.deepEqual(
    alt.map(e => e.slice(0, 4)),
    [
      [0, 0, 1, -1],
      [-6.05, 28.21, 0.5, 0],
    ]
  );
});

test('added trees: unknown kinds, broken numbers, a number twice and places far outside are left out; no number is given twice', () => {
  const Z = baumLies(
    [
      ['neu', 0, 1, 2, 'palme', 5, 2],
      ['neu', 0.5, 1, 2, 'apple', 5, 2],
      ['neu', -1, 1, 2, 'apple', 5, 2],
      ['neu', 1, 1, 'zwei', 'apple', 5, 2],
      ['neu', 2, 1, 2, 'apple', 0, 2],
      ['neu', 3, 9000, 2, 'apple', 5, 2],
      ['neu', 4, 1, 2, 'toString', 5, 2],
      ['neu', 5, 1, 2, 'birch', 99, 2],
      ['neu', 5, 7, 7, 'spruce', 9, 2],
      ['neu', GBBESTREIN.MAX_NR, 1, 2, 'apple', 5, 2],
    ],
    ORIG
  );
  assert.deepEqual([...Z.N.values()], [{ id: 5, x: 1, y: 2, art: 'birch', h: 35, r: 2 }]);
  assert.equal(Z.nr, 6);
  // a number given up is kept (a draft that felled that tree does not fell the next one)
  assert.deepEqual(rund([['nr', 3]]), [['nr', 3]]);
  assert.deepEqual(
    rund([
      ['neu', 1, 0, 0, 'tree', 10, 3],
      ['nr', 5],
    ]),
    [
      ['neu', 1, 0, 0, 'tree', 10, 3],
      ['nr', 5],
    ]
  );
  assert.deepEqual(
    rund([
      ['neu', 4, 0, 0, 'tree', 10, 3],
      ['nr', 5],
    ]),
    [['neu', 4, 0, 0, 'tree', 10, 3]]
  );
  assert.deepEqual(
    rund([
      ['nr', -2],
      ['nr', 'x'],
      ['nr', 1e9],
    ]),
    []
  );
});

// v27-arten: four hundred may stand (the way to today's stock is long), and numbers go on after some were taken out again
test('at most 400 added trees, and a number above 400 is a number like any other', () => {
  const L = Array.from({ length: 460 }, (_, i) => ['neu', i, i % 50, i % 40, 'birch', 12, 3]);
  assert.equal(baumLies(L, ORIG).N.size, GBBESTREIN.MAX_NEU);
  assert.equal(GBBESTREIN.MAX_NEU, 400);
  assert.deepEqual(rund([['neu', 1203, 4, 5, 'eiche', 18, 6]]), [['neu', 1203, 4, 5, 'eiche', 18, 6]]);
  assert.equal(
    baumLies(
      [
        ['neu', 1, 400, -400, 'linde', 18, 6],
        ['neu', 2, 401, 0, 'linde', 18, 6],
      ],
      ORIG
    ).N.size,
    1
  );
});

test('heights: within 1.5 and 35 m, half a metre at a time below six metres and a metre above', () => {
  assert.equal(hoehe(0.2), 1.5);
  assert.equal(hoehe(80), 35);
  assert.equal(hoehe('x'), 1.5);
  assert.equal(hoeheSchritt(5, 1), 5.5);
  assert.equal(hoeheSchritt(6, 1), 7);
  assert.equal(hoeheSchritt(6, -1), 5.5);
  assert.equal(hoeheSchritt(7, -1), 6);
  assert.equal(hoeheSchritt(10.6, 1), 11.5);
  assert.equal(hoeheSchritt(35, 1), 35);
  assert.equal(hoeheSchritt(1.5, -1), 1.5);
  // up and down again ends where it began (on the half metres)
  let h = 4;
  for (let i = 0; i < 12; i++) h = hoeheSchritt(h, 1);
  for (let i = 0; i < 12; i++) h = hoeheSchritt(h, -1);
  assert.equal(h, 4);
});

test('the crown goes with the height: between three quarters and a third more of the tree’s shape', () => {
  // a tree 10 m high with a crown of 3 m radius: shape 0.3
  assert.deepEqual(kroneBand(10, 0.3), [2.25, 3.9]);
  assert.deepEqual(kroneBand(20, 0.3), [4.5, 7.8]);
  assert.equal(krone(3, 10, 0.3), 3);
  assert.equal(krone(9, 10, 0.3), 3.9);
  assert.equal(krone(1, 10, 0.3), 2.25);
  // made taller, a crown that is too narrow for it grows along
  assert.equal(krone(3, 20, 0.3), 4.5);
  assert.equal(kroneSchritt(3, 1, 10, 0.3), 3.25);
  assert.equal(kroneSchritt(3, -1, 10, 0.3), 2.75);
  assert.equal(kroneSchritt(3.9, 1, 10, 0.3), 3.9);
  assert.equal(kroneSchritt(2.25, -1, 10, 0.3), 2.25);
  // no shape: a usual one
  assert.ok(kroneBand(10, NaN)[0] > 1 && kroneBand(10, 0)[1] < 6);
});

test('small things and buildings: put right, not standing, both – only known keys, the fence is never moved', () => {
  const o = { dinge: ['tisch', 'bank', 'zaun', 'tank'], fest: ['zaun'], bauten: ['garage', 'carport'] };
  assert.deepEqual(dingLies(null, o), { lage: {}, fehlt: [], bau: [] });
  assert.deepEqual(dingLies([1, 2], o), { lage: {}, fehlt: [], bau: [] });
  const Z = dingLies(
    {
      tisch: { dx: 1.234, dy: -0.5, da: 390 },
      bank: { dx: 2, dy: 0, da: 0, weg: true },
      zaun: { dx: 5, dy: 5, da: 10, weg: true },
      tank: { weg: 'ja' },
      stuhl: { dx: 1 },
      'bau:garage': { weg: true },
      'bau:carport': { weg: 1 },
      'bau:werkstatt': { weg: true },
      'bau:bank': { weg: true },
      garage: { weg: true },
    },
    o
  );
  assert.deepEqual(Z, {
    lage: { tisch: { dx: 1.23, dy: -0.5, da: 30 }, bank: { dx: 2, dy: 0, da: 0 } },
    fehlt: ['bank', 'zaun'],
    bau: ['garage'],
  });
  const out = dingListe(Z);
  assert.deepEqual(out, {
    bank: { dx: 2, dy: 0, da: 0, weg: true },
    tisch: { dx: 1.23, dy: -0.5, da: 30 },
    zaun: { dx: 0, dy: 0, da: 0, weg: true },
    'bau:garage': { weg: true },
  });
  assert.deepEqual(dingListe(dingLies(out, o)), out);
  // an older page (V20w) reads dx, dy, da of the keys it knows: the bench is put right, nothing else
  assert.deepEqual(dingListe({ lage: { bank: { dx: 1.5, dy: -0.5, da: 30 } } }), {
    bank: { dx: 1.5, dy: -0.5, da: 30 },
  });
  assert.deepEqual(dingListe({ lage: {}, fehlt: [], bau: [] }), {});
});

test('an added tree changes its kind (G-022): place and height are kept, the crown into the band of the new kind', () => {
  const h = hoehe(15),
    q = ARTEN.spruce.r / ARTEN.spruce.h,
    r = krone(4, h, q),
    band = kroneBand(h, q);
  assert.equal(r, 3.62, 'the wider crown of the alder does not fit the spruce');
  assert.ok(r >= band[0] - 1e-9 && r <= band[1] + 1e-9, 'the crown is in the band of the new kind');
  assert.deepEqual(rund([['neu', 7, 20.2, -14.8, 'spruce', h, r]]), [['neu', 7, 20.2, -14.8, 'spruce', 15, 3.62]]);
});
