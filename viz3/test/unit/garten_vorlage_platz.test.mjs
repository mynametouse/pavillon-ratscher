// vorlage-platz (E2.5): eckPlatz – die Ring-Suche nach einem Platz, an dem alle Teile der eigenen Ecke passen – rein, ohne Browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBMASSE as M } from '../../src/gbau/gb_masse.js';

// ein Garten von 40 m; az 90: das lokale x zeigt ost, die Front nord
const site = {
  boundary: [
    [-20, -20],
    [20, -20],
    [20, 20],
    [-20, 20],
  ],
  buildings: [],
};
const klein = {
  boundary: [
    [-4, -4],
    [4, -4],
    [4, 4],
    [-4, 4],
  ],
  buildings: [],
};
const block = {
  ...site,
  buildings: [
    {
      key: 'b',
      name: 'B',
      g: 'm',
      foot: [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ],
    },
  ],
};
const gang = {
  boundary: [
    [0, -20],
    [60, -20],
    [60, 20],
    [0, 20],
  ],
  buildings: [
    {
      key: 'b',
      name: 'B',
      g: 'm',
      foot: [
        [3, -5],
        [20, -5],
        [20, 5],
        [3, 5],
      ],
    },
  ],
};
const V = (az, items) => ({ id: 'e1', name: 'Ecke', az, items });
const it = (id, typ, x, y, az = 90, o = {}) => ({ id, typ, x, y, az, o, B: GBBAU.build(typ, o) });
const F = i => GBREGELN.grundriss(i, i.B);
const box = P => [
  P.map(p => p[0])
    .map(v => +v.toFixed(4))
    .sort((a, b) => a - b),
  P.map(p => p[1])
    .map(v => +v.toFixed(4))
    .sort((a, b) => a - b),
];

test('die Ecke passt in der Mitte der boundary: Anker und ihre az', () => {
  assert.deepEqual(
    M.eckPlatz(
      V(90, [
        ['laube', 0, 0, 0, {}],
        ['gartenbank', 3, 0, 0, {}],
      ]),
      [],
      site
    ),
    { x: 0, y: 0, az: 90 }
  );
});

test('die Teile stehen an den Katalog-Offsets: die Bank 3 m zur lokalen Front, ihre eigene az gedreht', () => {
  const r = M.eckPlatz(
    V(90, [
      ['laube', 0, 0, 0, {}],
      ['gartenbank', 0, 3, 90, {}],
    ]),
    [],
    site
  );
  assert.deepEqual(r, { x: 0, y: 0, az: 90 });
  // lokales +y läuft zur Front (az − 90° = nord); die Bank (1,8 × 0,7 m) steht bei (0, 3), az 90 + 90
  assert.deepEqual(box(F(it(9, 'gartenbank', 0, 3, 180))), [
    [-0.35, -0.35, 0.35, 0.35],
    [2.1, 2.1, 3.9, 3.9],
  ]);
});

test('Ring-Suche um einen Block: der erste freie Ring, zuerst die eigene az', () => {
  // die Bank (1,8 m lang) rückt ringweise vom Block ab; bei 2,5 m hält sie die 0,5 m zum Block
  assert.deepEqual(M.eckPlatz(V(90, [['gartenbank', 0, 0, 0, {}]]), [], block), { x: 2.5, y: 0, az: 90 });
});

test('der Mindestabstand ist ein benannter Parameter: abstand 1 m rückt die Ecke einen Ring weiter', () => {
  assert.deepEqual(M.eckPlatz(V(90, [['gartenbank', 0, 0, 0, {}]]), [], block, { abstand: 1 }), { x: 3, y: 0, az: 90 });
});

test('die 3-m-Linie: eine Laube hat in 8 m keinen Platz, eine Bank schon', () => {
  assert.equal(M.eckPlatz(V(90, [['laube', 0, 0, 0, {}]]), [], klein), null);
  assert.deepEqual(M.eckPlatz(V(90, [['gartenbank', 0, 0, 0, {}]]), [], klein), { x: 0, y: 0, az: 90 });
});

test('start und 45°-Schritte: der Korridor erzwingt die erste freie Richtung', () => {
  // ost (die eigene az) führt in das Gebäude; die erste freie Richtung ist az 90 + 45, Ring 21
  assert.deepEqual(M.eckPlatz(V(90, [['laube', 0, 0, 0, {}]]), [], gang, { start: [0, 0] }), {
    x: 7.4246,
    y: -7.4246,
    az: 135,
  });
});

test('was nicht gebaut werden kann, hat keinen Platz', () => {
  assert.equal(M.eckPlatz(V(90, [['unbekannt-xyz', 0, 0, 0, {}]]), [], site), null);
  assert.equal(M.eckPlatz(null, [], site), null);
  assert.equal(M.eckPlatz(V(90, []), [], site), null);
});

test('Schon Stehendes blockiert: Überlappen und der Mindestabstand werden respektiert', () => {
  // eine Bank im Anker: der erste freie Platz ist az 180 im vierten Ring (0,5 m zum Bestehenden)
  assert.deepEqual(M.eckPlatz(V(90, [['gartenbank', 0, 0, 0, {}]]), [it(1, 'gartenbank', 0, 0)], site), {
    x: 0,
    y: -2,
    az: 180,
  });
  // eine Laube 5 m östlich: die Mitte bleibt frei (2 m Abstand)
  assert.deepEqual(M.eckPlatz(V(90, [['laube', 0, 0, 0, {}]]), [it(2, 'laube', 5, 0)], site), { x: 0, y: 0, az: 90 });
});

test('eine Lichterkette hängt über allem: sie blockiert nichts', () => {
  assert.deepEqual(
    M.eckPlatz(V(90, [['gartenbank', 0, 0, 0, {}]]), [it(3, 'lichterkette-frei', 0, 0, 90, { w: 6, d: 0.6 })], site),
    { x: 0, y: 0, az: 90 }
  );
});

test('deterministisch: gleiche Eingaben, gleiche Antwort', () => {
  const a = M.eckPlatz(V(90, [['laube', 0, 0, 0, {}]]), [], gang, { start: [0, 0] });
  assert.deepEqual(M.eckPlatz(V(90, [['laube', 0, 0, 0, {}]]), [], gang, { start: [0, 0] }), a);
});
