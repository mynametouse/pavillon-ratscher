// src/grund/daten/misch.js (pure): the finds of several sources put together without doubles, and sorted into „on the property“ and „around it“
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { MISCH } from '../../src/grund/daten/misch.js';

const ort = { lat: 52.4042, lon: 13.0385, land: 'DE', bundesland: 'BB', hoehe: 35 },
  { laenge, abstand, kasten } = GBFORM,
  nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const kiste = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const RECHT = kiste(-12, -15, 12, 15), // 24 × 30 m
  ECKE = [
    [-15, -15],
    [15, -15],
    [15, 0],
    [0, 0],
    [0, 15],
    [-15, 15],
  ],
  dreh = (P, grad) => {
    const c = Math.cos((grad * Math.PI) / 180),
      s = Math.sin((grad * Math.PI) / 180);
    return P.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  };
const einfrieren = o => {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(einfrieren);
    Object.freeze(o);
  }
  return o;
};
// every call is watched: the given lists stay as they are, and the result is a good packet
function misch(grenze, listen, haeuser = [], radius = 120) {
  const ein = einfrieren({ haeuser, listen }),
    vorher = JSON.stringify(ein),
    r = MISCH.zusammen({ grenze: einfrieren(grenze), radius }, ein);
  assert.equal(JSON.stringify(ein), vorher, 'die Listen bleiben, wie sie sind');
  const p = GRUND.lies({ ...GRUND.leer({ ort, grenze }), bestand: r.bestand, umgebung: r.umgebung });
  assert.deepEqual([p.fehler, p.hinweise], [[], []]);
  assert.deepEqual(p.paket.bestand, r.bestand, 'nichts wird beim Lesen geändert');
  assert.deepEqual(p.paket.umgebung, r.umgebung);
  assert.equal(new Set(r.bestand.map(b => b.id)).size, r.bestand.length);
  return r;
}
const weg = (linie, o = {}) => ({ typ: 'weg', art: 'strasse', linie, breite: 5, belag: 'asphalt', quelle: 'karte', sicher: 0.9, ...o }), // prettier-ignore
  hecke = (linie, o = {}) => ({ typ: 'hecke', linie, breite: 1, hoehe: 1.7, quelle: 'karte', ...o }),
  zaun = (linie, o = {}) => ({ typ: 'zaun', linie, hoehe: 1.2, quelle: 'karte', ...o }),
  bach = (linie, o = {}) => ({ typ: 'wasser', art: 'bach', linie, breite: 2, quelle: 'karte', ...o }),
  baum = (x, y, o = {}) => ({ typ: 'baum', x, y, krone: 6, hoehe: 8, quelle: 'karte', ...o }),
  flaeche = (umriss, art = 'wiese', o = {}) => ({ typ: 'flaeche', art, umriss, quelle: 'karte', ...o }),
  haus = (grundriss, o = {}) => ({ typ: 'haus', grundriss, traufe: 4, first: 8, dach: 'sattel', quelle: 'lod2', ...o });
const metres = L => L.reduce((s, d) => s + laenge(d.linie), 0);

// ---------------- doubles ----------------
test('a road both know is one road, also shifted by a metre; what the first guessed the second fills in', () => {
  const A = [
      [-100, 40],
      [0, 42],
      [100, 40],
    ],
    r = misch(RECHT, [
      [weg(A, { breiteGeschaetzt: true, belagGeschaetzt: true })],
      [weg(A.map(([x, y]) => [x + 0.4, y + 1.2]), { breite: 6.2, belag: 'pflaster', name: 'Musterweg', quelle: 'osm' })], // prettier-ignore
    ]);
  assert.equal(r.umgebung.wege.length, 1);
  const w = r.umgebung.wege[0];
  assert.deepEqual([w.breite, w.belag, w.name, w.quelle], [6.2, 'pflaster', 'Musterweg', 'karte']);
  assert.ok(!('breiteGeschaetzt' in w) && !('belagGeschaetzt' in w));
  // the other way round nothing measured is lost to a guess
  const s = misch(RECHT, [[weg(A, { breite: 6.2 })], [weg(A, { breite: 5, breiteGeschaetzt: true, quelle: 'osm' })]]);
  assert.equal(s.umgebung.wege[0].breite, 6.2);
  assert.ok(!('breiteGeschaetzt' in s.umgebung.wege[0]));
});

test('crossing roads, a footway beside the road and tracks in it are things of their own', () => {
  const quer = weg([
      [30, -100],
      [30, 100],
    ]),
    laengs = [
      [-100, 40],
      [100, 40],
    ];
  assert.equal(misch(RECHT, [[weg(laengs)], [quer]]).umgebung.wege.length, 2);
  assert.equal(metres(misch(RECHT, [[weg(laengs)], [quer]]).umgebung.wege), 400);
  const fuss = weg(laengs.map(([x, y]) => [x, y + 5]), { art: 'weg', breite: 1.6 }); // prettier-ignore
  assert.equal(misch(RECHT, [[weg(laengs)], [fuss]]).umgebung.wege.length, 2);
  const gleis = weg(laengs.map(([x, y]) => [x, y + 0.5]), { art: 'gleis', breite: 2.6 }); // prettier-ignore
  assert.equal(misch(RECHT, [[weg(laengs)], [gleis]]).umgebung.wege.length, 2);
  // within one list nothing is compared: two lanes drawn three metres apart
  assert.equal(misch(RECHT, [[weg(laengs), weg(laengs.map(([x, y]) => [x, y + 2.5]))]]).umgebung.wege.length, 2); // prettier-ignore
});

test('half known, half new: the new half stays and joins on without a gap', () => {
  const r = misch(RECHT, [
      [
        weg([
          [-100, 40],
          [0, 40],
        ]),
      ],
      [
        weg(
          [
            [-60, 40.5],
            [80, 40.5],
          ],
          { quelle: 'osm' }
        ),
      ],
    ]),
    neu = r.umgebung.wege.filter(w => w.quelle === 'osm');
  assert.equal(neu.length, 1);
  const K = kasten(neu[0].linie);
  assert.ok(K[0] <= 0.05 && K[0] > -3, 'beginnt bei ' + K[0]);
  nah(K[1], 80, 0.05);
  // a way only the second knows, off the road: whole, however short
  const pfad = weg([[-3, 6], [-3, 9]], { art: 'pfad', breite: 1, quelle: 'osm' }); // prettier-ignore
  const s = misch(RECHT, [[weg([[-100, 40], [100, 40]])], [pfad]]); // prettier-ignore
  assert.deepEqual(s.bestand.map(b => b.linie), [pfad.linie]); // prettier-ignore
  // stubs of up to four metres are only differences in drawing
  const t = misch(RECHT, [[weg([[-50, 40], [50, 40]])], [weg([[-53, 40], [53.5, 40]])]]); // prettier-ignore
  assert.equal(t.umgebung.wege.length, 1);
});

test('a road that bends is known all along, and a branch at its side is not swallowed', () => {
  const A = [[-90, 30], [30, 30], [34, 34], [34, 95]], // prettier-ignore
    r = misch(RECHT, [[weg(A)], [weg(A.map(([x, y]) => [x + 1.1, y - 1.1]), { quelle: 'osm' })]]); // prettier-ignore
  assert.equal(r.umgebung.wege.length, 1);
  const ast = weg([[-20, 30], [-14, 32], [0, 45], [0, 80]], { art: 'fahrweg', breite: 3, quelle: 'osm' }), // prettier-ignore
    s = misch(RECHT, [[weg(A)], [ast]]).umgebung.wege.filter(w => w.quelle === 'osm');
  assert.equal(s.length, 1);
  assert.ok(metres(s) > laenge(ast.linie) - 8, 'der Abzweig bleibt');
  assert.ok(Math.abs(s[0].linie[0][1] - 30) < 2.5, 'und beginnt noch in der Straße');
});

test('a bridge and steps only the second knows part the way of the first, nothing is lost', () => {
  const A = weg([[-100, 40], [0, 40], [100, 40]], { name: 'Musterweg' }), // prettier-ignore
    r = misch(RECHT, [
      [A],
      [
        weg([[-100, 41], [20, 41]], { quelle: 'osm' }), // prettier-ignore
        weg([[29, 41], [20, 41]], { quelle: 'osm', bruecke: true }), // prettier-ignore
        weg([[29, 41], [60, 41]], { quelle: 'osm' }), // prettier-ignore
        weg([[60, 41], [64, 41]], { quelle: 'osm', art: 'treppe', breite: 1.5 }), // prettier-ignore
      ],
    ]).umgebung.wege.sort((a, b) => a.linie[0][0] - b.linie[0][0]);
  assert.deepEqual(
    r.map(w => [w.linie[0][0], w.linie.at(-1)[0], !!w.bruecke, w.art, w.name, w.quelle]),
    [
      [-100, 20, false, 'strasse', 'Musterweg', 'karte'],
      [20, 29, true, 'strasse', 'Musterweg', 'karte'],
      [29, 60, false, 'strasse', 'Musterweg', 'karte'],
      [60, 64, false, 'treppe', 'Musterweg', 'karte'],
      [64, 100, false, 'strasse', 'Musterweg', 'karte'],
    ]
  );
});

test('hedges, fences and walls: each by itself, the part the map lacks stays', () => {
  const L = [[-12, -15], [-12, 15]], // prettier-ignore
    r = misch(RECHT, [
      [hecke([[-12, -15], [-12, 0]])], // prettier-ignore
      [hecke(L.map(([x, y]) => [x + 0.6, y]), { quelle: 'osm', art: 'hainbuche' }), zaun(L, { quelle: 'osm' })], // prettier-ignore
    ]);
  assert.deepEqual(
    r.bestand.map(b => b.id),
    ['hecke1', 'hecke2', 'zaun1']
  );
  nah(metres(r.bestand.filter(b => b.typ === 'hecke')), 30, 3.1);
});

test('one tree of two finds: the place of the first, the kind and the measured crown of the second', () => {
  const r = misch(RECHT, [
    [baum(5, 5, { krone: 7, hoehe: 9.45, art: 'laubbaum', geschaetzt: true }), baum(-8, 3, { art: 'eiche' })],
    [
      baum(6.2, 5.5, { krone: 9, hoehe: 12, art: 'linde', quelle: 'osm' }),
      baum(-8.4, 3, { krone: 7, hoehe: 9, art: 'buche', geschaetzt: true, quelle: 'osm' }),
      baum(-8, -9, { quelle: 'osm' }),
    ],
  ]);
  assert.equal(r.bestand.length, 3);
  const b = r.bestand.find(q => q.x === 5);
  assert.deepEqual([b.y, b.krone, b.hoehe, b.art, 'geschaetzt' in b], [5, 9, 12, 'linde', false]);
  const e = r.bestand.find(q => q.y === 3);
  assert.deepEqual([e.krone, e.art], [6, 'eiche']);
  // two trunks of the same list stay two, however near
  assert.equal(misch(RECHT, [[baum(0, 0), baum(1, 0)]]).bestand.length, 2);
});

test('no tree in a house, none of a drawn row on the road or where a real one stands', () => {
  const H = haus(kiste(-6, -6, 6, 2)),
    r = misch(
      RECHT,
      [
        [weg([[-100, 8], [100, 8]], { breite: 4 })], // prettier-ignore
        [
          baum(0, 0), // in the house
          baum(6 - 0.3, 0), // at its wall
          baum(-9, 9, { reihe: true }), // on the road
          baum(-9, 7.5), // drawn by hand beside it: stays
          baum(9, 12, { reihe: true }),
          baum(9.8, 12.3),
        ],
      ],
      [H]
    );
  assert.deepEqual(
    r.bestand.filter(b => b.typ === 'baum').map(b => [b.x, b.y]).sort((a, b) => a[0] - b[0]), // prettier-ignore
    [
      [-9, 7.5],
      [5.7, 0],
      [9.8, 12.3],
    ]
  );
  // the court of a house is not the house
  const hof = haus(kiste(-10, -10, 10, 10), { loecher: [kiste(-5, -5, 5, 5)] });
  assert.equal(misch(RECHT, [[baum(0, 0)]], [hof]).bestand.filter(b => b.typ === 'baum').length, 1);
});

test('one row of trees drawn in two maps is one row; real trees take the place of made-up ones', () => {
  const reihe = (x0, o) => Array.from({ length: 10 }, (_, i) => baum(x0 + 9 * i, 40, { krone: 8, hoehe: 11, sicher: 0.5, ...o })), // prettier-ignore
    amtlich = reihe(4.5, { quelle: 'basemap' }), // (basemap.js marks them by sicher 0.5 alone)
    osm = reihe(0, { quelle: 'osm', reihe: true }).map(b => ({ ...b, y: 41 }));
  assert.equal(misch(RECHT, [amtlich, osm]).umgebung.baeume.length, 10);
  assert.equal(misch(RECHT, [osm, amtlich]).umgebung.baeume.length, 10);
  const echt = Array.from({ length: 12 }, (_, i) => baum(8 * i, 40.5, { quelle: 'osm', art: 'linde', sicher: 0.9 })),
    r = misch(RECHT, [amtlich, echt]).umgebung.baeume;
  assert.equal(r.length, 12);
  assert.ok(r.every(b => b[4] === 'linde'));
});

test('water: the line inside the outline goes, two outlines of one pond are one', () => {
  const teich = { typ: 'wasser', art: 'teich', umriss: kiste(20, -10, 50, 10), quelle: 'karte' },
    r = misch(RECHT, [
      [bach([[0, 60], [35, 60], [35, -60]])], // prettier-ignore
      [teich, { ...teich, umriss: kiste(22, -9, 52, 11), quelle: 'osm', name: 'Musterteich' }],
      [{ ...teich, umriss: kiste(60, -10, 80, 10), quelle: 'osm' }],
    ]),
    L = r.umgebung.wasser.filter(w => w.linie),
    F = r.umgebung.wasser.filter(w => w.umriss);
  assert.equal(L.length, 2);
  nah(metres(L), 35 + 50 + 50, 1.5);
  for (const w of L) for (const p of w.linie) assert.ok(abstand(teich.umriss, p[0], p[1]) < 0.4);
  assert.equal(F.length, 3, 'in einer Liste wird nicht verglichen');
  const s = misch(RECHT, [[teich], [{ ...teich, umriss: kiste(22, -9, 52, 11), quelle: 'osm', name: 'Musterteich' }]]);
  assert.equal(s.umgebung.wasser.length, 1);
  assert.deepEqual([s.umgebung.wasser[0].quelle, s.umgebung.wasser[0].name], ['karte', 'Musterteich']);
});

test('areas: the same kind covered to more than 60 % is there once, another kind stays', () => {
  const A = kiste(20, 20, 60, 60),
    r = misch(RECHT, [
      [flaeche(A)],
      [flaeche(kiste(24, 22, 62, 60), 'wiese', { quelle: 'osm' }), flaeche(A, 'wald', { quelle: 'osm' })],
    ]);
  assert.deepEqual(r.umgebung.flaechen.map(f => f.art).sort(), ['wald', 'wiese']);
  const s = misch(RECHT, [[flaeche(A)], [flaeche(kiste(45, 20, 85, 60), 'wiese', { quelle: 'osm' })]]);
  assert.equal(s.umgebung.flaechen.length, 2);
  // the official map cuts its areas at the edges of its tiles: the pieces together are the whole
  const t = misch(RECHT, [
    [flaeche(kiste(20, 20, 40, 60)), flaeche(kiste(40, 20, 60, 60))],
    [flaeche(A, 'wiese', { quelle: 'osm' })],
  ]);
  assert.equal(t.umgebung.flaechen.length, 2);
});

test('a square is a square, whether a map calls it an area or a way', () => {
  const platz = flaeche(kiste(20, 20, 50, 50), 'platz', { quelle: 'basemap' }),
    r = misch(RECHT, [
      [platz],
      [
        {
          typ: 'weg',
          art: 'platz',
          umriss: kiste(21, 20, 50, 51),
          belag: 'pflaster',
          name: 'Musterplatz',
          quelle: 'osm',
        },
        weg([[0, 35], [70, 35]], { art: 'weg', breite: 2, quelle: 'osm' }), // prettier-ignore
      ],
    ]).umgebung;
  assert.deepEqual(r.flaechen.map(f => [f.art, f.belag, f.name]), [['platz', 'pflaster', 'Musterplatz']]); // prettier-ignore
  // the footway across it is there only on its way to it
  assert.equal(r.wege.length, 2);
  nah(metres(r.wege), 40, 8.1);
});

test('a house two sources know is one, a shed only the second knows is added', () => {
  const r = misch(
    RECHT,
    [],
    [
      haus(kiste(-6, 0, 4, 9)),
      { typ: 'haus', grundriss: kiste(-5.5, 0.4, 4.4, 9.2), funktion: 'wohnhaus', geschosse: 2, quelle: 'osm' },
      { typ: 'haus', grundriss: kiste(6, -12, 9, -9), funktion: 'schuppen', quelle: 'osm' },
      { grundriss: kiste(6.2, -12, 9, -9.1), funktion: 'gebaeude', quelle: 'basemap' }, // (an outline as basemap.js gives it, without typ)
    ]
  );
  assert.deepEqual(
    r.bestand.map(b => [b.id, b.quelle, b.funktion]),
    [
      ['haus1', 'lod2', 'wohnhaus'],
      ['haus2', 'osm', 'schuppen'],
    ]
  );
});

// ---------------- sorting ----------------
test('a palace: its wings in one map, one ring around the court in the other', () => {
  // (the Zwinger in Dresden: the ring's outline alone is three times as large as all that is built)
  const F = [[-60, 40, 60, 60], [-60, -60, 60, -40], [-60, -40, -40, 40], [40, -40, 60, 40]].map(q => kiste(...q)), // prettier-ignore
    ring = { grundriss: kiste(-60, -60, 60, 60), loecher: [kiste(-40, -40, 40, 40)], quelle: 'osm', funktion: 'schloss' },
    { umgebung } = MISCH.zusammen({ grenze: kiste(-10, -10, 10, 10) }, { haeuser: [...F.map(g => ({ grundriss: g, first: 12, quelle: 'lod2' })), ring] }); // prettier-ignore
  assert.deepEqual(umgebung.haeuser.map(h => h.quelle), ['lod2', 'lod2', 'lod2', 'lod2']); // prettier-ignore
  // the other way round, too: the ring is there first, the wings add nothing
  const um = MISCH.zusammen({ grenze: kiste(-10, -10, 10, 10) }, { haeuser: [{ ...ring, quelle: 'lod2' }, ...F.map(g => ({ grundriss: g, quelle: 'osm' }))] }); // prettier-ignore
  assert.equal(um.umgebung.haeuser.length, 1);
  // a house in the middle of the court is one of its own
  const hof = MISCH.zusammen({ grenze: kiste(-10, -100, 10, -80) }, { haeuser: [{ ...ring, quelle: 'lod2' }, { grundriss: kiste(-5, -5, 5, 5), quelle: 'osm' }] }); // prettier-ignore
  assert.equal(hof.umgebung.haeuser.length, 2);
});

test('sorted for a rectangle, an L and a turned property', () => {
  for (const [name, G, innen, aussen] of [
    ['Rechteck', RECHT, [5, 5], [16, 3]],
    ['L-Form', ECKE, [-5, 5], [6, 6]], // (6, 6) lies in the notch, inside its box
    ['gedreht', dreh(RECHT, 30), [5, 5], dreh([[16, 3]], 30)[0]],
  ]) {
    const M = G.map((a, i) => [(a[0] + G[(i + 1) % G.length][0]) / 2, (a[1] + G[(i + 1) % G.length][1]) / 2]),
      // 0.4 and 0.8 m outside the middle of the first side
      raus = d => {
        const [a, b] = G,
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [M[0][0] + ((b[1] - a[1]) / l) * d, M[0][1] - ((b[0] - a[0]) / l) * d];
      },
      r = misch(G, [
        [
          baum(...innen),
          baum(...aussen),
          baum(...raus(0.4)),
          baum(...raus(0.8), { krone: 2, hoehe: 3 }),
          hecke([...G.map(p => p.map(v => v * 1.02)), G[0].map(v => v * 1.02)]), // along the border, a hand outside
          zaun([raus(3), raus(9)]),
          zaun([raus(0.2), raus(9)]), // the neighbour's fence only ends at the border
          { typ: 'strauch', x: innen[0], y: innen[1] - 3, krone: 1.8, hoehe: 1.8, quelle: 'karte' },
        ],
      ]);
    assert.deepEqual(r.bestand.map(b => b.id).sort(), ['baum1', 'baum2', 'hecke1', 'strauch1'], name);
    assert.equal(r.umgebung.baeume.length, 2, name);
    assert.equal(r.umgebung.linien.length, 2, name);
    assert.ok(r.umgebung.baeume.every(b => abstand(G, b[0], b[1]) < -0.5));
  }
});

test('houses at the border belong to the side where most of them stands', () => {
  const r = misch(
    RECHT,
    [],
    [haus(kiste(8, 0, 18, 8)), haus(kiste(10, -14, 18, -6)), haus(kiste(-6, -12, 4, 0)), haus(kiste(200, 0, 210, 9))]
  );
  assert.deepEqual(
    r.bestand.map(b => [b.id, b.grundriss[0]]),
    [
      ['haus1', [-6, -12]],
      ['haus2', [8, 0]],
    ]
  ); // the second with 40 % of its area
  assert.deepEqual(
    r.umgebung.haeuser.map(h => h.grundriss[0]),
    [[10, -14]]
  ); // 25 %; the last one is out of sight
});

test('a road across the property is cut 20 m beyond it, both halves share the point; one along it stays outside', () => {
  const r = misch(RECHT, [
      [weg([[-100, 2], [0, 3], [100, 2]]), weg([[-100, 19], [100, 19]], { name: 'Außenweg' })], // prettier-ignore
    ]),
    B = r.bestand,
    U = r.umgebung.wege;
  assert.deepEqual(
    B.map(b => b.id),
    ['weg1']
  );
  const K = kasten(B[0].linie);
  nah(K[0], -32, 0.1);
  nah(K[1], 32, 0.1);
  assert.equal(U.length, 3);
  const enden = [B[0].linie[0], B[0].linie.at(-1)];
  for (const e of enden)
    assert.ok(U.some(w => w.linie.some(p => p[0] === e[0] && p[1] === e[1])), 'gemeinsamer Punkt ' + e); // prettier-ignore
  assert.equal(U.filter(w => w.name === 'Außenweg').length, 1);
  // a large property: the cut lies far from the origin, where the surroundings are rounded coarser – still the same point
  const G = kiste(-70, -50, 70, 50.37),
    g = misch(G, [[weg([[-131, 0.333], [131, 7.777]])]]); // prettier-ignore
  for (const e of [g.bestand[0].linie[0], g.bestand[0].linie.at(-1)])
    assert.ok(g.umgebung.wege.some(w => w.linie.some(p => p[0] === e[0] && p[1] === e[1])));
  // a stream exactly on the border is not on the property; one that bends in for five metres is
  assert.equal(misch(RECHT, [[bach([[12, -60], [12, 60]])]]).bestand.length, 0); // prettier-ignore
  assert.equal(misch(RECHT, [[bach([[14, -60], [14, 0], [9, 2], [14, 4], [14, 60]])]]).bestand.length, 1); // prettier-ignore
});

test('areas are cut to the property; what covers all of it, and what lies wholly in it, is there once', () => {
  const r = misch(ECKE, [[flaeche(kiste(-5, -5, 40, 40), 'garten')]]);
  assert.equal(r.bestand.length, 1);
  const f = r.bestand[0];
  assert.equal(f.id, 'flaeche1');
  nah(GRUND.inhalt(f.umriss), 5 * 20 + 15 * 5, 0.01); // round the inner corner
  assert.equal(f.umriss.length, 6);
  assert.deepEqual(r.umgebung.flaechen[0].umriss, kiste(-5, -5, 40, 40));
  const alles = misch(ECKE, [[flaeche(kiste(-90, -90, 90, 90), 'garten')]]);
  assert.deepEqual([alles.bestand.length, alles.umgebung.flaechen.length], [0, 1]);
  const beet = misch(ECKE, [[flaeche(kiste(-10, -10, -7, -9.5), 'garten'), flaeche(kiste(14.9, -9, 40, 9), 'acker')]]);
  assert.deepEqual(
    beet.bestand.map(b => b.art),
    ['garten']
  ); // the field reaches in by a hand's breadth: 0.9 m²
  assert.deepEqual(
    beet.umgebung.flaechen.map(b => b.art),
    ['acker']
  );
  // two arms of the L: one outline, two pieces
  const zwei = misch(ECKE, [[flaeche(kiste(-20, -20, 20, 20), 'park', { loecher: [kiste(-16, -8, 5, 5)] })]]);
  assert.equal(zwei.bestand.length, 2);
  nah(
    zwei.bestand.reduce((s, b) => s + GRUND.inhalt(b.umriss), 0),
    GRUND.inhalt(ECKE) - 15 * 13 - 5 * 8,
    0.02
  );
});

test('a strip of the neighbouring field that only comes from drawing is not on the property', () => {
  const r = misch(RECHT, [
    [
      flaeche(kiste(11.8, -60, 60, 60), 'acker'), // 20 cm along 30 m: 6 m²
      flaeche(kiste(-40, -60, -11, 60), 'wald'), // a metre: that is one
      flaeche(kiste(-5, 0, 5, 0.3), 'garten'), // a narrow bed, all of it inside
    ],
  ]);
  assert.deepEqual(r.bestand.map(b => b.art).sort(), ['garten', 'wald']);
  assert.deepEqual(r.umgebung.flaechen.map(b => b.art).sort(), ['acker', 'wald']);
});

test('nothing breaks on things that are hardly there', () => {
  const r = misch(
    RECHT,
    [
      [
        weg([[0, 0], [0, 0]]), // prettier-ignore
        flaeche([[0, 0], [5, 5], [10, 10]]), // prettier-ignore
        flaeche(kiste(0, 0, 4, 4), 'wiese', { loecher: [kiste(-9, -9, 9, 9)] }),
        { typ: 'ufo' },
        null,
      ],
      [flaeche(kiste(0, 0, 4, 4), 'wiese', { loecher: [kiste(-9, -9, 9, 9)] }), baum(3, 3, { krone: 'x' })],
    ],
    [haus(kiste(80, 0, 95, 0.2)), haus([[80, 20], [85, 20], [90, 20]])] // prettier-ignore
  );
  assert.equal(r.bestand.length, 0);
  assert.deepEqual(MISCH.zusammen({ grenze: RECHT }).bestand, []);
});

test('the names of the things do not hang on the order they come in', () => {
  const L = [
      baum(5, 5),
      baum(-8, 3),
      baum(0, -9),
      zaun(kiste(-12, -15, 12, 15)),
      weg([[0, 0], [8, 8]], { breite: 1 }), // prettier-ignore
      flaeche(kiste(-9, -9, -4, -4), 'rasen'),
      hecke([[3, 3], [9, 3]]), // prettier-ignore
    ],
    H = [haus(kiste(-3, 6, 3, 12)), haus(kiste(4, -12, 11, -4))],
    a = misch(RECHT, [L], H),
    b = misch(RECHT, [L.slice().reverse()], H.slice().reverse());
  assert.deepEqual(a.bestand, b.bestand);
  assert.deepEqual(
    a.bestand.map(q => q.id),
    ['haus1', 'haus2', 'baum1', 'baum2', 'baum3', 'hecke1', 'zaun1', 'weg1', 'flaeche1']
  );
  assert.equal(GRUND.inhalt(a.bestand[0].grundriss), 56);
});

// ---------------- size ----------------
test('the surroundings are thinned, rounded and end at the radius', () => {
  const welle = Array.from({ length: 601 }, (_, i) => [-150 + i / 2, 30 + 0.2 * Math.sin(i * 0.9) + i / 60]),
    kreis = Array.from({ length: 400 }, (_, i) => [70 + 60 * Math.cos(i / 63.66), 60 * Math.sin(i / 63.66)]),
    baeume = Array.from({ length: 900 }, (_, i) => baum(20 + (i % 30) * 3.3333, -100 + Math.floor(i / 30) * 6.6666)),
    r = misch(RECHT, [
      [
        weg(welle),
        flaeche(kreis, 'wald', { holz: 'misch' }),
        ...baeume,
        zaun([[60, 60], [60.5, 60.5]]), // prettier-ignore
        weg([[300, 300], [400, 300]]), // prettier-ignore
      ],
    ]),
    U = r.umgebung;
  assert.equal(U.radius, 120);
  assert.equal(U.wege.length, 1);
  assert.ok(U.wege[0].linie.length < 25, U.wege[0].linie.length + ' Punkte');
  assert.ok(U.flaechen[0].umriss.length < 40 && U.flaechen[0].umriss.length > 10);
  nah(GRUND.inhalt(U.flaechen[0].umriss), Math.PI * 3600, 350);
  assert.equal(U.baeume.length, 600);
  assert.equal(U.linien.length, 0);
  const alle = [...U.wege[0].linie, ...U.flaechen[0].umriss, ...U.baeume];
  for (const [x, y] of alle) {
    assert.ok(Math.max(Math.abs(x), Math.abs(y)) <= 125.001);
    const k = Math.hypot(x, y) > 60.1 ? 10 : 100;
    nah(x * k, Math.round(x * k), 1e-6);
    nah(y * k, Math.round(y * k), 1e-6);
  }
  const weit = baeume.map(b => Math.hypot(b.x, b.y)).sort((a, b) => a - b);
  nah(Math.max(...U.baeume.map(b => Math.hypot(b[0], b[1]))), weit[599], 0.1, 'die nächsten, nicht irgendwelche:');
});

test('400 trees and 300 lines of two sources take less than 300 ms', () => {
  let k = 7;
  const z = () => (k = (k * 16807) % 2147483647) / 2147483647,
    linien = n =>
      Array.from({ length: n }, (_, i) => {
        let x = z() * 240 - 120,
          y = z() * 240 - 120,
          w = z() * 6.28;
        const L = [[x, y]];
        for (let j = 0; j < 12; j++) L.push([(x += 5 * Math.cos((w += z() - 0.5))), (y += 5 * Math.sin(w))]);
        return [weg, hecke, zaun, bach][i % 4](L);
      }),
    baeume = n => Array.from({ length: n }, () => baum(z() * 240 - 120, z() * 240 - 120)),
    A = [...linien(150), ...baeume(200)],
    B = A.map(d => (d.linie ? { ...d, linie: d.linie.map(p => [p[0] + 0.3, p[1]]) } : { ...d, x: d.x + 0.4 }));
  const ein = [A, B, [...linien(20)]];
  // (the quickest of up to six: the machine may be busy with something else)
  let r,
    dt = 1e9;
  for (let i = 0; i < 6 && dt >= 300; i++) {
    const t = performance.now();
    r = MISCH.zusammen({ grenze: ECKE }, { listen: ein });
    dt = Math.min(dt, performance.now() - t);
  }
  assert.ok(dt < 300, dt.toFixed(0) + ' ms');
  assert.ok(r.umgebung.baeume.length + r.bestand.filter(b => b.typ === 'baum').length <= 200);
});

// ---------------- outline ∩ outline ----------------
// what lies in both, counted on a grid; and exactly: the second in triangles, the first cut to each (its signed area is right, even where the cut outline runs back on itself)
const inBeiden = (A, B, x, y) => GBFORM.drin(A, x, y) && GBFORM.drin(B, x, y);
function gezaehlt(A, B, n = 90) {
  const a = kasten(A),
    b = kasten(B),
    x0 = Math.max(a[0], b[0]),
    x1 = Math.min(a[1], b[1]),
    y0 = Math.max(a[2], b[2]),
    y1 = Math.min(a[3], b[3]);
  if (x1 <= x0 || y1 <= y0) return 0;
  let c = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (inBeiden(A, B, x0 + ((i + 0.5) * (x1 - x0)) / n, y0 + ((j + 0.5) * (y1 - y0)) / n)) c++;
  return (c / n / n) * (x1 - x0) * (y1 - y0);
}
function genau(A, B) {
  const T = GBFORM.dreiecke(B);
  let s = 0;
  for (let i = 0; i < T.length; i += 3) {
    let Q = A;
    for (let k = 0; k < 3 && Q.length; k++) {
      const a = B[T[i + k]],
        b = B[T[i + ((k + 1) % 3)]],
        d = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      Q = Q.flatMap((p, j) => {
        const q = Q[(j + 1) % Q.length],
          u = d(p),
          v = d(q),
          z = u >= 0 ? [p] : [];
        if (u >= 0 !== v >= 0) z.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
        return z;
      });
    }
    if (Q.length > 2) s += GRUND.inhalt(Q);
  }
  return Math.abs(s);
}
const summe = S =>
  S.reduce((s, q) => s + GRUND.inhalt(q.umriss) - (q.loecher || []).reduce((l, r) => l + GRUND.inhalt(r), 0), 0);

test('what two outlines share: 200 pairs by chance, against a count on a grid', () => {
  let k = 4711;
  const z = () => (k = (k * 16807) % 2147483647) / 2147483647,
    // stars with bays, every second one with spikes; and stairs on whole metres, so that sides and corners fall on one another
    stern = spitz => {
      const n = 3 + Math.floor(z() * 14),
        x = z() * 14 - 7,
        y = z() * 14 - 7;
      return Array.from({ length: n }, (_, i) => {
        const w = ((i + 0.8 * z()) / n) * 2 * Math.PI,
          r = spitz ? (i % 2 ? 2 + 2 * z() : 8 + 8 * z()) : 4 + 12 * z();
        return [x + r * Math.cos(w), y + r * Math.sin(w)];
      });
    },
    treppe = () => {
      const x = Math.round(z() * 8 - 8),
        y = Math.round(z() * 8 - 8),
        n = 2 + Math.floor(z() * 4),
        P = [[x, y], [x + 3 * n, y]]; // prettier-ignore
      for (let i = 0; i < n; i++) P.push([x + 3 * (n - i), y + 3 * (i + 1)], [x + 3 * (n - i - 1), y + 3 * (i + 1)]);
      P.pop();
      P.push([x, y + 3 * n]);
      return P;
    };
  let mehrere = 0;
  for (let i = 0; i < 200; i++) {
    const A = i % 4 === 3 ? treppe() : stern(i % 8 > 3),
      B = i % 4 >= 2 ? treppe() : stern(i % 4),
      S = MISCH.schnitt(A, i % 3 ? B : B.slice().reverse()),
      f = summe(S),
      klein = Math.min(Math.abs(GRUND.inhalt(A)), Math.abs(GRUND.inhalt(B)));
    nah(f, gezaehlt(A, B), 0.02 * klein, `Paar ${i}, gezählt:`);
    nah(f, genau(A, B), 1e-3 * klein, `Paar ${i}, genau:`);
    for (const q of S) {
      assert.ok(GRUND.inhalt(q.umriss) > 0, 'gegen den Uhrzeigersinn');
      assert.ok(!GBFORM.kreuzt(q.umriss), `Paar ${i} kreuzt sich`);
      for (const [x, y] of q.umriss) assert.ok(abstand(A, x, y) > -2e-3 && abstand(B, x, y) > -2e-3, `Paar ${i}: ragt hinaus`); // prettier-ignore
    }
    if (S.length > 1) mehrere++;
  }
  assert.ok(mehrere > 15, 'auch Paare mit mehreren Stücken: ' + mehrere);
});

test('sides and corners that fall on one another, holes, pieces, nothing', () => {
  const Q = kiste(0, 0, 10, 10),
    s = (A, B) => MISCH.schnitt(A, B);
  assert.deepEqual(
    s(Q, Q).map(q => summe([q])),
    [100]
  );
  assert.equal(s(Q, Q)[0].umriss.length, 4);
  nah(summe(s(Q, kiste(0, 0, 5, 10))), 50, 1e-6);
  nah(summe(s(Q, kiste(5, 5, 20, 20))), 25, 1e-6);
  assert.deepEqual(s(Q, kiste(10, 0, 20, 10)), []); // side by side
  assert.deepEqual(s(Q, kiste(10, 10, 20, 20)), []); // corner to corner
  assert.deepEqual(s(Q, kiste(30, 30, 40, 40)), []);
  assert.deepEqual(s(Q, kiste(-5, -5, 15, 15)), [{ umriss: s(Q, Q)[0].umriss }]);
  // a hole inside stays a hole, one across the border opens the outline, one round the whole leaves nothing
  const ring = { umriss: kiste(-20, -20, 20, 20), loecher: [kiste(3, 3, 6, 6)] };
  assert.equal(s(ring, Q)[0].loecher.length, 1);
  nah(summe(s(ring, Q)), 91, 1e-6);
  assert.ok(GRUND.inhalt(s(ring, Q)[0].loecher[0]) > 0);
  const offen = s({ umriss: ring.umriss, loecher: [kiste(3, -3, 6, 6)] }, Q);
  assert.deepEqual([offen.length, 'loecher' in offen[0], Math.round(summe(offen))], [1, false, 82]);
  assert.deepEqual(s({ umriss: ring.umriss, loecher: [kiste(-1, -1, 11, 11)] }, Q), []);
  // a hole from side to side leaves two pieces, the larger one first
  const zwei = s({ umriss: ring.umriss, loecher: [kiste(-1, 3, 11, 4)] }, Q);
  assert.deepEqual(
    zwei.map(q => Math.round(summe([q]))),
    [60, 30]
  );
  // nearly the same side, a millimetre askew
  nah(summe(s(Q, [[0, 0.001], [10, -0.001], [10, 10.001], [0, 9.999]])), 100, 0.03); // prettier-ignore
});

test('a line is cut where the measure changes its sign, neighbours share the point', () => {
  const f = (x, y) => 10 - Math.max(Math.abs(x), Math.abs(y)),
    T = MISCH.teile([[-30, 0], [0, 0], [0, 30], [5, 30], [5, -30]], f); // prettier-ignore
  assert.deepEqual(
    T.map(t => t.innen),
    [false, true, false, true, false]
  );
  for (let i = 1; i < T.length; i++) assert.deepEqual(T[i].linie[0], T[i - 1].linie.at(-1));
  nah(laenge(T[1].linie), 20, 1e-3);
  nah(laenge(T[3].linie), 20, 1e-3);
  assert.equal(MISCH.teile([[-30, 10], [30, 10]], f).filter(t => t.innen).length, 0); // prettier-ignore
  assert.deepEqual(MISCH.teile([[1, 1], [2, 2]], f), [{ linie: [[1, 1], [2, 2]], innen: true }]); // prettier-ignore
});
