// feat/garten-masse: the measures of a planned thing – distances with their end points, snapping, the handles, the tape – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBMASSE as M } from '../../src/gbau/gb_masse.js';

// a square garden of 40 m, a bungalow in its north-east; az 90: the thing's local x looks east, its front north
const site = {
  boundary: [
    [-20, -20],
    [20, -20],
    [20, 20],
    [-20, 20],
  ],
  buildings: [
    {
      key: 'bungalow',
      name: 'Bungalow',
      g: 'm',
      foot: [
        [8, 8],
        [14, 8],
        [14, 13],
        [8, 13],
      ],
    },
    {
      key: 'garage',
      name: 'Garage',
      g: 'f',
      foot: [
        [-12, 4],
        [-8, 4],
        [-8, 10],
        [-12, 10],
      ],
    },
  ],
};
const it = (id, typ, x, y, o = {}, az = 90) => ({ id, typ, x, y, az, o });
const withB = i => Object.assign({}, i, { B: GBBAU.build(i.typ, i.o) });
const near = (a, b, eps = 1e-9, msg = '') => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} ≠ ${b}`);
const foot = i => GBREGELN.grundriss(i, GBBAU.build(i.typ, i.o)); // (natur-wege: a free form by its outline, everything else its rectangle)
const onPoly = (p, P) =>
  Math.min(
    ...P.map((q, j) => {
      const r = P[(j + 1) % P.length],
        ux = r[0] - q[0],
        uy = r[1] - q[1],
        t = Math.max(0, Math.min(1, ((p[0] - q[0]) * ux + (p[1] - q[1]) * uy) / (ux * ux + uy * uy)));
      return Math.hypot(q[0] + ux * t - p[0], q[1] + uy * t - p[1]);
    })
  );

test('distances of a known rectangle: the numbers of the adviser, both end points on the outlines', () => {
  // a hut of 3 × 2.4 m at (0, −15): its back wall (south) is 3.8 m from the boundary, the bungalow 6.5 m east and far north
  const a = it(1, 'laube', 0, -15),
    A = M.abstaende(a, [a], site);
  near(A.grenze.d, 3.8, 1e-9, 'boundary');
  assert.equal(A.grenze.d, GBREGELN.polyDist(foot(a), site.boundary));
  assert.equal(A.grenze.aussen, false);
  // the dimension line starts in the middle of the wall that faces the boundary, and runs square to it
  assert.deepEqual(
    A.grenze.a.map(v => +v.toFixed(6)),
    [0, -16.2]
  );
  assert.deepEqual(
    A.grenze.b.map(v => +v.toFixed(6)),
    [0, -20]
  );
  assert.equal(A.bau.d, Math.min(...site.buildings.map(b => GBREGELN.polyDist(foot(a), b.foot))));
  assert.equal(A.teil, null);
  // every type, turned and anywhere: the same number as GBREGELN.polyDist, end points on both outlines, as far apart as said
  let n = 0;
  for (const T of GBKAT.TYPEN)
    for (const [x, y, az] of [
      [3, -6, 0],
      [-14.3, 2.2, 37],
      [16.1, 16.4, 200],
      [1.7, 0.4, 283],
    ]) {
      const q = it(7, T.id, x, y, {}, az),
        F = foot(q),
        D = M.abstaende(q, [q, it(8, 'sauna', 4, -1, {}, 15), it(9, 'rasen', 0, 0)], site);
      assert.equal(D.grenze.d, GBREGELN.polyDist(F, site.boundary), T.id + ' boundary');
      near(
        Math.hypot(D.grenze.a[0] - D.grenze.b[0], D.grenze.a[1] - D.grenze.b[1]),
        D.grenze.d,
        1e-4,
        T.id + ' boundary line'
      );
      near(onPoly(D.grenze.a, F), 0, 1e-9, T.id + ' a on the footprint');
      near(onPoly(D.grenze.b, site.boundary), 0, 1e-9, T.id + ' b on the boundary');
      for (const k of ['bau', 'teil']) {
        const e = D[k],
          P = k === 'bau' ? site.buildings.find(b => b.key === e.key).foot : foot(it(8, 'sauna', 4, -1, {}, 15));
        assert.equal(e.ueber, GBREGELN.overlap(F, P), T.id + ' overlap ' + k);
        if (e.ueber) assert.equal(e.d, 0);
        else {
          assert.equal(e.d, GBREGELN.polyDist(F, P), T.id + ' ' + k);
          near(Math.hypot(e.a[0] - e.b[0], e.a[1] - e.b[1]), e.d, 1e-4, T.id + ' line ' + k);
          near(onPoly(e.a, F), 0, 1e-9);
          near(onPoly(e.b, P), 0, 1e-9);
        }
        n++;
      }
      // the nearest other thing is the sauna – never the lawn (areas lie on the ground and overlap with nothing)
      assert.equal(D.teil.id, 8, T.id);
    }
  assert.ok(n >= 300);
  // a thing given with its construction (as the mode does) measures the same
  assert.deepEqual(M.abstaende(withB(a), [a], site), A);
});

test('the veranda counts, a thing across the boundary says so', () => {
  // az 0: the front looks west; a veranda of 1.8 m reaches 1.3 + 1.8 = 3.1 m west of the middle
  const a = it(1, 'laube-veranda', -15, 0, {}, 0),
    A = M.abstaende(a, [], site);
  near(A.grenze.d, 20 - 15 - 3.1, 1e-9);
  near(A.grenze.a[0], -18.1, 1e-9);
  near(A.grenze.b[0], -20, 1e-9);
  const out = M.abstaende(it(1, 'laube', 19.5, 0), [], site);
  assert.equal(out.grenze.aussen, true);
  assert.match(M.text(out), /^über der Grenze( · |$)/);
  assert.equal(M.stufe(it(1, 'laube', 19.5, 0), out), 'warn');
});

test('the line for a panel: metres with a comma, the right article, nothing about what is far', () => {
  const a = it(1, 'laube', -5, 7),
    A = M.abstaende(a, [a, it(2, 'hochbeet', -5, 3.5), it(3, 'badezuber', 5, -10)], site);
  // garage: its east wall at −8, the hut's west wall at −6.5; the raised bed (2 × 1 m): 7 − 1.2 − (3.5 + 0.5) = 1.8 m south
  assert.equal(M.text(A), '11,8 m zur Grenze · 1,5 m zur Garage · 1,8 m zum Hochbeet');
  assert.equal(M.text(M.abstaende(it(1, 'sauna', 4, 10.5), [], site)), '8,4 m zur Grenze · 2,8 m zum Bungalow');
  assert.equal(M.zu(M.kurz('Laube mit Veranda'), M.genus('laube-veranda', 'Laube mit Veranda')), 'zur Laube');
  assert.equal(
    M.zu(M.kurz('Offener Sitzpavillon'), M.genus('sitzpavillon', 'Offener Sitzpavillon')),
    'zum Sitzpavillon'
  );
  // v25-menue: an adjective before the name bends with „zum“ and „zur“, a noun does not
  assert.equal(M.zu('Breiter Holzsessel', 'm'), 'zum Breiten Holzsessel');
  assert.equal(M.zu('Alte Gartenbank', 'f'), 'zur Alten Gartenbank');
  assert.equal(M.zu('Kleines Sofa', 'n'), 'zum Kleinen Sofa');
  assert.equal(M.zu('Reihe Bücher', 'f'), 'zur Reihe Bücher');
  assert.equal(M.zu('Garage', 'f'), 'zur Garage');
  // V65: in a label a long name is said by its noun
  assert.deepEqual(['Bank aus einem halben Stamm', 'Rundbank um den Baum', 'Tisch mit zwei Bänken aus Lärche', 'Kasten für Gartengeräte an der Wand'].map(M.kurz), ['Bank', 'Rundbank um den Baum', 'Tisch', 'Kasten']); // prettier-ignore
  for (const [name, soll] of [
    ['Bank aus einem halben Stamm', 'zur Bank aus einem halben Stamm'],
    ['Rundbank um den Baum', 'zur Rundbank um den Baum'],
    ['Sofa aus Strohballen', 'zum Sofa aus Strohballen'],
    ['Sonnenuhr', 'zur Sonnenuhr'],
    ['Feuerkorb', 'zum Feuerkorb'],
  ])
    assert.equal(M.zu(name, M.genus('ding', name)), soll);
  // (garten-wasser2: p – a plural, the stepping stones: „zu den Trittsteinen“)
  for (const T of GBKAT.TYPEN) assert.match(M.genus(T.id, T.name), /^[fmnp]$/, T.id);
  assert.equal(M.zu(M.kurz('Trittsteine'), M.genus('trittsteine', 'Trittsteine')), 'zu den Trittsteinen');
  assert.equal(M.genus('neu', 'Fasssauna'), 'f');
  assert.equal(M.genus('neu', 'Anlehn-Gewächshaus'), 'n');
  assert.equal(M.genus('neu', 'Gartentor'), 'm');
  // 2.96 m is not „3,0 m“: the adviser would warn below a label that says three metres
  assert.equal(M.meter(2.96), '2,96');
  assert.equal(M.meter(2.94), '2,9');
  assert.equal(M.meter(3), '3,0');
  assert.equal(M.meter(9.14), '9,1');
  assert.equal(M.meter(0.98), '0,98');
  assert.equal(M.meter(1.97), '1,97');
  assert.equal(M.meter(2.04), '2,0');
  assert.equal(M.meter(1.44), '1,4');
  assert.equal(M.meter(0.999), '0,99');
});

test('the colour of the boundary label is what the adviser says', () => {
  const lvl = (i, W) => {
    const w = W.filter(w => w.id === i.id && /^(grenze-|kompost-grenze|feuer-grenze|hecke-grenze)/.test(w.k));
    return w.some(e => e.lvl === 'warn') ? 'warn' : w.some(e => e.lvl === 'hint') ? 'hint' : '';
  };
  let n = 0;
  for (const typ of [
    'laube',
    'schuppen',
    'sauna',
    'orangerie',
    'pergola',
    'holzlager',
    'hochbeet',
    'kompost',
    'feuerstelle',
    'badezuber',
    'teich',
    'hecke',
    'wildhecke',
    'zaun',
  ])
    for (const d of [0.3, 0.8, 1.6, 2.95, 3, 3.4, 6]) {
      const B = GBBAU.build(typ, {}),
        i = it(1, typ, 0, -20 + d + B.foot.hy, {}, 90),
        s = M.stufe(i, M.abstaende(i, [i], site)),
        a = lvl(i, GBREGELN.check([withB(i)], site, {}));
      assert.equal(s === 'ok' ? '' : s, a, `${typ} ${d} m: ${s} / ${a}`);
      if (!B.facts.klein) assert.equal(s === 'ok', d >= 3, typ + ' ok from 3 m on');
      n++;
    }
  assert.equal(n, 98);
  // a hedge of 1.6 m: 0.75 m from its middle (ThürNRG § 45) – its outline 0.35 m nearer
  const h = d => M.stufe(it(1, 'hecke', 0, -20 + d), M.abstaende(it(1, 'hecke', 0, -20 + d), [], site));
  assert.deepEqual([0.5, 0.74, 0.76, 1.4, 1.6].map(h), ['warn', 'warn', 'hint', 'hint', 'ok']);
});

test('snapping: the 3-m line – the wall nearest to the boundary exactly 3 m inside, and the adviser is content', () => {
  for (const [typ, x, y, az] of [
    ['laube', 0, -15.9, 90],
    ['laube', 0.3, -15.62, 90],
    ['sauna', 16.1, 3, 0],
    ['laube-veranda', -14.1, 2, 0],
    ['pergola', 5, 15.35, 270],
    ['kubus', -15.4, -15.6, 90],
  ]) {
    const a = it(1, typ, x, y, {}, az),
      s = M.raste(a, x, y, [a], site, { tol: 0.3 });
    assert.ok(s.art.includes('grenze3'), typ + ' ' + JSON.stringify(s.art));
    const b = Object.assign({}, a, { x: s.x, y: s.y }),
      d = M.abstaende(b, [b], site).grenze.d;
    assert.ok(d >= 3 && d < 3.001, typ + ' 3.00 m: ' + d);
    assert.ok(Math.hypot(s.x - x, s.y - y) <= 0.3 * 2.2 + 1e-9, typ + ' not far');
    assert.ok(!GBREGELN.check([withB(b)], site, {}).some(w => w.k === 'grenze-3m'), typ + ' no warning');
    assert.ok(
      s.linien.some(l => l.art === 'grenze3') &&
        s.linien.some(l => l.art === 'abstand' && l.text === '3,0 m zur Grenze')
    );
    for (const l of s.linien) assert.ok([...l.a, ...l.b].every(Number.isFinite));
  }
  // in a corner: 3 m from both sides at once
  const c = it(1, 'kubus', -15.4, -15.6),
    s = M.raste(c, c.x, c.y, [c], site);
  near(s.x, -15.4995, 2e-4);
  near(s.y, -15.4995, 2e-4);
  // too far from the line: nothing; small things and areas know no 3-m line; „frei“ switches it off
  const far = it(1, 'laube', 0, -15.3);
  assert.deepEqual(M.raste(far, 0, -15.3, [far], site), { x: 0, y: -15.3, linien: [], art: [] });
  for (const typ of ['hochbeet', 'rasen', 'kompost']) {
    const k = it(1, typ, 0, -16.5 + GBBAU.build(typ, {}).foot.hy);
    assert.ok(!M.raste(k, k.x, k.y, [k], site).art.includes('grenze3'), typ);
  }
  assert.deepEqual(M.raste(it(1, 'laube', 0, -15.9), 0, -15.9, [], site, { frei: true }), {
    x: 0,
    y: -15.9,
    linien: [],
    art: [],
  });
});

test('snapping: in line with a building of today, a round distance to it, both at once', () => {
  // the bungalow's south wall is y = 8, its west wall x = 8; a hut of 3 × 2.4 m
  let a = it(1, 'laube', 2.1, 9.15),
    s = M.raste(a, a.x, a.y, [a], site);
  assert.deepEqual(s.art, ['flucht']);
  near(s.y - 1.2, 8, 1e-4, 'south walls in line');
  assert.equal(s.x, 2.1);
  assert.equal(s.linien.length, 1);
  // the guide runs along y = 8 from the hut to the bungalow
  const g = s.linien[0];
  near(g.a[1], 8, 1e-4);
  near(g.b[1], 8, 1e-4);
  assert.ok(Math.min(g.a[0], g.b[0]) <= 0.6 && Math.max(g.a[0], g.b[0]) >= 14);
  // 3.1 m west of the bungalow: 3 m; and the south walls in line
  a = it(1, 'laube', 3.4, 9.15);
  s = M.raste(a, a.x, a.y, [a], site);
  assert.deepEqual(s.art.slice().sort(), ['abstand', 'flucht']);
  near(s.x + 1.5, 8 - 3, 1e-3, 'east wall 3 m from the bungalow');
  near(s.y - 1.2, 8, 1e-4);
  const b = Object.assign({}, a, { x: s.x, y: s.y }),
    d = M.abstaende(b, [b], site).bau.d;
  assert.ok(d >= 3 && d < 3.001, 'never a hair below: ' + d);
  assert.ok(s.linien.some(l => l.art === 'abstand' && l.text === '3,0 m zum Bungalow'));
  // centres in line: the hut's middle on the bungalow's (y = 10.5)
  a = it(1, 'laube', 2, 10.62);
  s = M.raste(a, a.x, a.y, [a], site);
  assert.deepEqual(s.art, ['mitte']);
  near(s.y, 10.5, 1e-4);
  // under 1 m the adviser complains: 1.0 m is kept, exactly
  a = it(1, 'schuppen', 0, 6.3, {}, 90);
  const o = it(2, 'laube', 0, 9.2);
  s = M.raste(a, a.x, a.y, [a, o], site);
  assert.ok(s.art.includes('abstand'));
  const dd = M.abstaende(Object.assign({}, a, { x: s.x, y: s.y }), [a, o], site).teil.d;
  assert.ok(dd >= 1 && dd < 1.001, String(dd));
  assert.ok(s.linien.some(l => l.text === '1,0 m zur Gartenlaube'));
  // from corner to corner across, or to something far away: no round distance (2.12 m + 2.12 m make 3.0 m across)
  a = it(1, 'hochbeet', 8 - 2.12 - 1, 8 - 2.12 - 0.5);
  s = M.raste(a, a.x, a.y, [a], { boundary: site.boundary, buildings: [site.buildings[0]] });
  near(M.abstaende(a, [a], { boundary: site.boundary, buildings: [site.buildings[0]] }).bau.d, 3, 0.01);
  assert.ok(!s.art.includes('abstand'), JSON.stringify(s.art));
  a = it(1, 'laube', 0.6, 10.6);
  assert.ok(
    !M.raste(a, a.x, a.y, [a], { boundary: site.boundary, buildings: [site.buildings[0]] }).art.includes('abstand'),
    '5.9 m is no neighbour'
  );
  // a turned thing lines up with what is turned alike – and not with what is not
  const t1 = it(1, 'hochbeet', 0, 0, {}, 30),
    t2 = it(2, 'hochbeet', 3 * Math.sin((30 * Math.PI) / 180) + 0.08, 3 * Math.cos((30 * Math.PI) / 180) - 0.1, {}, 30);
  s = M.raste(t2, t2.x, t2.y, [t1, t2], { boundary: site.boundary, buildings: [] });
  assert.ok(s.art.includes('flucht') || s.art.includes('mitte'), JSON.stringify(s.art));
  const t3 = it(2, 'hochbeet', 1.3, 2.4, {}, 50);
  assert.deepEqual(
    M.raste(t3, t3.x, t3.y, [t1, t3], { boundary: site.boundary, buildings: [] }).art.filter(k => k !== 'abstand'),
    []
  );
});

test('snapping while turning: parallel to the boundary or a building within 5°, else steps of 15°', () => {
  const skew = {
    boundary: [
      [-20, -20],
      [20, -16],
      [22, 20],
      [-20, 20],
    ],
    buildings: [{ key: 'b', name: 'Bungalow', g: 'm', foot: GBREGELN.corners({ x: 6, y: 6, az: 23 }, [-3, 3, -2, 2]) }],
  };
  // near the south side, which runs 84.29° (atan2(40, 4)): parallel within 5°
  const a = it(1, 'laube', 0, -13);
  const w = (Math.atan2(40, 4) * 180) / Math.PI;
  let r = M.rasteWinkel(a, 87, [a], skew);
  assert.equal(r.art, 'grenze');
  near(r.az, w, 0.006);
  assert.equal(r.linien[0].art, 'parallel');
  r = M.rasteWinkel(a, 176, [a], skew);
  near(r.az, w + 90, 0.006, 'square to it counts as parallel');
  // not within 5°: 15° steps
  assert.deepEqual(M.rasteWinkel(a, 68, [a], skew), { az: 75, art: 'raster', name: '', linien: [] });
  assert.equal(M.rasteWinkel(a, 52, [a], skew).az, 45);
  assert.equal(M.rasteWinkel(a, -23, [a], skew).az, 330);
  // next to the bungalow (turned 23°): parallel to it; far from everything: the grid; free: as given
  const b = it(1, 'laube', 6, 0.5);
  r = M.rasteWinkel(b, 20, [b], skew);
  assert.deepEqual([r.art, r.name, r.az], ['bau', 'Bungalow', 23]);
  assert.equal(M.rasteWinkel(b, 110.4, [b], skew).az, 113);
  assert.equal(M.rasteWinkel(b, 33, [b], skew).az, 30);
  assert.equal(M.rasteWinkel(b, 33.3, [b], skew, { frei: true }).az, 33.3);
  // another planned thing counts too
  const c = it(2, 'hochbeet', -8, 3, {}, 61);
  r = M.rasteWinkel(it(1, 'gartenbank', -8, 1), 58, [c], { boundary: site.boundary, buildings: [] });
  assert.deepEqual([r.art, r.name, r.az], ['teil', 'Hochbeet', 61]);
});

test('handles: eight on the footprint, the side opposite stays, 10-cm steps within the limits', () => {
  const T = GBKAT.typ('laube-veranda'),
    a = it(1, 'laube-veranda', 4, -3, {}, 30),
    B = GBBAU.build(a.typ, a.o),
    H = M.griffe(a, T.lim),
    F = foot(a);
  assert.equal(H.length, 8);
  // the corners are the footprint's (with the veranda), the others the middles of its sides
  for (const [g, i] of [
    [[-1, -1], 0],
    [[1, -1], 1],
    [[1, 1], 2],
    [[-1, 1], 3],
  ]) {
    const h = H.find(e => e.g[0] === g[0] && e.g[1] === g[1]);
    near(h.p[0], F[i][0], 1e-9);
    near(h.p[1], F[i][1], 1e-9);
  }
  const mid = H.find(e => e.g[0] === 1 && e.g[1] === 0);
  near(mid.p[0], (F[1][0] + F[2][0]) / 2, 1e-9);
  near(mid.p[1], (F[1][1] + F[2][1]) / 2, 1e-9);
  const start = { x: a.x, y: a.y, az: a.az, w: B.o.w, d: B.o.d, ver: B.foot.ver },
    { u, v } = M.achsen(a.az),
    at = (p, k, ax) => [p[0] + ax[0] * k, p[1] + ax[1] * k],
    edges = r => foot(Object.assign({}, a, { x: r.x, y: r.y, o: { w: r.w, d: r.d } }));
  // the right side dragged 1 m outwards: 1 m wider, the left side where it was
  let r = M.groesse(start, [1, 0], at(mid.p, 1, u), T.lim);
  near(r.w, B.o.w + 1, 1e-9);
  assert.equal(r.d, B.o.d);
  let E = edges(r);
  near(Math.hypot(E[0][0] - F[0][0], E[0][1] - F[0][1]), 0, 2e-4, 'back left stays');
  near(Math.hypot(E[3][0] - F[3][0], E[3][1] - F[3][1]), 0, 2e-4, 'front left stays');
  near(Math.hypot(E[1][0] - F[1][0], E[1][1] - F[1][1]), 1, 2e-4, 'back right 1 m further');
  // 10-cm steps: 0.26 m → 0.3 m
  near(M.groesse(start, [1, 0], at(mid.p, 0.26, u), T.lim).w, B.o.w + 0.3, 1e-9);
  // the left side inwards by 0.52 m: 0.5 m narrower, the right side stays
  r = M.groesse(start, [-1, 0], at(H.find(e => e.g[0] === -1 && e.g[1] === 0).p, 0.52, u), T.lim);
  near(r.w, B.o.w - 0.5, 1e-9);
  E = edges(r);
  near(Math.hypot(E[1][0] - F[1][0], E[1][1] - F[1][1]), 0, 2e-4, 'right stays');
  // the front (the veranda's edge) 0.4 m out: the house 0.4 m deeper, the back wall stays, the veranda keeps its depth
  r = M.groesse(start, [0, 1], at(H.find(e => e.g[0] === 0 && e.g[1] === 1).p, 0.4, v), T.lim);
  near(r.d, B.o.d + 0.4, 1e-9);
  assert.equal(r.w, B.o.w);
  E = edges(r);
  near(Math.hypot(E[0][0] - F[0][0], E[0][1] - F[0][1]), 0, 2e-4, 'back stays');
  near(Math.hypot(E[3][0] - F[3][0], E[3][1] - F[3][1]), 0.4, 2e-4, 'front 0.4 m further');
  // the back 0.6 m out: deeper, the front (and the veranda) stay
  r = M.groesse(start, [0, -1], at(H.find(e => e.g[0] === 0 && e.g[1] === -1).p, -0.6, v), T.lim);
  near(r.d, B.o.d + 0.6, 1e-9);
  E = edges(r);
  near(Math.hypot(E[2][0] - F[2][0], E[2][1] - F[2][1]), 0, 2e-4, 'front stays');
  // a corner changes both, the corner opposite stays
  r = M.groesse(start, [1, 1], at(at(F[2], 0.7, u), 0.3, v), T.lim);
  near(r.w, B.o.w + 0.7, 1e-9);
  near(r.d, B.o.d + 0.3, 1e-9);
  E = edges(r);
  near(Math.hypot(E[0][0] - F[0][0], E[0][1] - F[0][1]), 0, 2e-4, 'opposite corner stays');
  // the type's limits hold: 2.4 … 6 m wide, 2 … 5 m deep
  r = M.groesse(start, [1, 1], at(at(F[2], 30, u), 30, v), T.lim);
  assert.deepEqual([r.w, r.d, r.am], [T.lim.w[1], T.lim.d[1], [1, 1]]);
  r = M.groesse(start, [1, 1], at(at(F[2], -30, u), -30, v), T.lim);
  assert.deepEqual([r.w, r.d, r.am], [T.lim.w[0], T.lim.d[0], [-1, -1]]);
  assert.deepEqual(M.groesse(start, [1, 0], at(mid.p, 1, u), T.lim).am, [0, 0]);
  assert.deepEqual(GBKAT.opts(a.typ, { w: r.w, d: r.d }).w, r.w);
  // a size that is fixed has no handle: a fence only at its two ends, a bench likewise
  assert.deepEqual(
    M.griffe(it(1, 'zaun', 0, 0), GBKAT.typ('zaun').lim).map(h => h.g),
    [
      [-1, 0],
      [1, 0],
    ]
  );
  assert.deepEqual(
    M.griffe(it(1, 'gartenbank', 0, 0), GBKAT.typ('gartenbank').lim).map(h => h.g),
    [
      [-1, 0],
      [1, 0],
    ]
  );
  for (const T2 of GBKAT.TYPEN)
    assert.ok((T2.vs || T2.masch ? [0, 2, 8] : [2, 8]).includes(M.griffe(it(1, T2.id, 0, 0), T2.lim).length), T2.id); // (natur-strom, v25-maschinen: a device, a machine is as large as it is sold)
});

test('the tape: legs and their sum, where a look meets the ground, corners catch', () => {
  const S = M.strecke([
    [0, 0],
    [3, 4],
    [3, 10],
    [-5, 10],
  ]);
  assert.deepEqual(S.teile, [5, 6, 8]);
  assert.equal(S.summe, 19);
  assert.deepEqual(M.strecke([[1, 1]]), { teile: [], summe: 0 });
  assert.equal(M.band(4.256), '4,26 m');
  assert.equal(M.band(12.44), '12,4 m');
  assert.equal(M.band(9.999), '10,0 m');
  // level ground: from eye height 1.7 m, looking down at 45° towards the north: 1.7 m ahead
  let p = M.bodenpunkt([2, 3, 1.7], [0, 1, -1], () => 0);
  near(p[0], 2, 1e-3);
  near(p[1], 4.7, 1e-3);
  near(p[2], 0, 1e-3);
  // a slope rising to the east (10 %): the ray ends on it
  const hang = (x, y) => 0.1 * x;
  p = M.bodenpunkt([0, 0, 1.7], [1, 0, -0.2], hang);
  near(p[2], hang(p[0], p[1]), 2e-3);
  near(p[0], 1.7 / 0.3, 5e-3);
  // from far above (the bird's view): 60 m away, to the centimetre
  p = M.bodenpunkt([30, -40, 35], [-30, 40, -35], () => 0.25);
  near(Math.hypot(p[0], p[1]), 0.25 * (50 / 35), 0.02);
  // into the sky, or with the eye under the ground: nothing
  assert.equal(
    M.bodenpunkt([0, 0, 1.7], [0, 1, 0.1], () => 0),
    null
  );
  assert.equal(
    M.bodenpunkt([0, 0, -1], [0, 1, -1], () => 0),
    null
  );
  assert.equal(
    M.bodenpunkt([0, 0, 1.7], [0, 0, 0], () => 0),
    null
  );
  // corners within reach catch, the nearest first
  const C = [
    [0, 0],
    [4, 0],
    [4, 3],
  ];
  assert.deepEqual(M.fang([3.9, 0.2], C, 0.3), [4, 0]);
  assert.equal(M.fang([2, 1.5], C, 0.3), null);
  // corners first; on an edge the foot of the perpendicular from the last point (the shortest way to the wall); else the edge itself
  const N = {
    punkte: C,
    kanten: [
      [
        [0, 0],
        [4, 0],
      ],
      [
        [4, 0],
        [4, 3],
      ],
      [
        [-5, -8],
        [9, -8],
      ],
    ],
  };
  assert.deepEqual(M.fangAn([3.8, 0.1], N, 0.3, null), { p: [4, 0], art: 'ecke' });
  assert.deepEqual(M.fangAn([2.2, -7.9], N, 0.3, [2, 5]), { p: [2, -8], art: 'lot' });
  const k = M.fangAn([2.2, -7.9], N, 0.3, null);
  assert.equal(k.art, 'kante');
  near(k.p[0], 2.2, 1e-9);
  near(k.p[1], -8, 1e-9);
  assert.equal(
    M.fangAn([2.2, -7.9], N, 0.3, [30, 5]).art,
    'kante',
    'the foot of the perpendicular lies beyond the edge'
  );
  assert.equal(M.fangAn([2, -6], N, 0.3, [2, 5]), null);
  assert.equal(M.fangAn([2, -6], {}, 0.3, null), null);
});

test('a plant, a building of today, the pavilion, as a pseudo thing, measure like a planned thing', () => {
  // the plant: its trunk as a 0.3 m square where it stands – to the boundary 20 − 0.15 m, the nearest building of today is the garage
  const pfl = { id: 'p:1', x: 0, y: 0, az: 0, B: { foot: { hx: 0.15, hy: 0.15, ver: 0 }, facts: { klein: true } } };
  const Ap = M.abstaende(pfl, [], site);
  near(Ap.grenze.d, 20 - 0.15, 1e-9, 'plant to the boundary');
  assert.equal(Ap.bau.key, 'garage', 'the nearest building of today');
  // the pavilion as a 4 × 3 m rectangle: the nearest other building (itself dropped from the site's list)
  const pav = {
    id: 'b:pav',
    x: 2,
    y: 1.5,
    az: 90,
    key: 'pav',
    B: { foot: { hx: 2, hy: 1.5, ver: 0 }, facts: { name: 'Pavillon', klein: false } },
  };
  const A2 = M.abstaende(pav, [], { boundary: site.boundary, buildings: site.buildings.filter(b => b.key !== 'pav') });
  assert.ok(A2.bau.d > 0, 'another building, not itself');
  assert.equal(A2.bau.key, 'bungalow', 'the nearest other building');
});

test('a corner of a thing out of a picture: it keeps its shape, the corner opposite stays (F20, 1.1.2027)', () => {
  const lim = { w: [0.3, 12.9], d: [0.3, 12.9] },
    start = { x: 10, y: 20, az: 90, w: 2, d: 1, ver: 0 },
    { u, v } = M.achsen(90),
    an = (x, y) => [start.x + x * u[0] + y * v[0], start.y + x * u[1] + y * v[1]],
    ecke = (r, sx, sy) => [r.x + (sx * r.w * u[0]) / 2 + (sy * r.d * v[0]) / 2, r.y + (sx * r.w * u[1]) / 2 + (sy * r.d * v[1]) / 2]; // prettier-ignore
  // twice as large: the pointer one size further along the diagonal
  const r = M.groesse(start, [1, 1], an(3, 1.5), lim, { gleich: true });
  assert.deepEqual([r.w, r.d, r.f], [4, 2, 2]);
  const fest = ecke(start, -1, -1),
    jetzt = ecke(r, -1, -1);
  assert.ok(Math.hypot(fest[0] - jetzt[0], fest[1] - jetzt[1]) < 1e-3, JSON.stringify([fest, jetzt]));
  // beside the diagonal it still keeps its shape; a side changes one measure, as ever
  const s = M.groesse(start, [1, 1], an(3, 0.2), lim, { gleich: true });
  assert.ok(Math.abs(s.w / s.d - 2) < 1e-3 && s.f > 1);
  const t = M.groesse(start, [1, 0], an(2, 0), lim, { gleich: true });
  assert.deepEqual([t.w, t.d, t.f], [3, 1, undefined]);
  // no smaller than its frame can be, no larger, never turned inside out
  const k = M.groesse(start, [1, 1], an(-9, -9), lim, { gleich: true });
  assert.ok(Math.abs(k.d - 0.3) < 1e-9 && Math.abs(k.w - 0.6) < 1e-9 && k.am[0] === -1, JSON.stringify(k));
  const g = M.groesse(start, [1, 1], an(99, 99), lim, { gleich: true });
  assert.ok(Math.abs(g.w - 12.9) < 0.051 && g.am[0] === 1, JSON.stringify(g));
});
