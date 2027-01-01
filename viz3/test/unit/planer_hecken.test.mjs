// the net's map of a photo becomes hedges, and every side of the border gets its answer (grund/baeume/hecken_spur.js); what is ticked along the border because of it (ringsum_foto.js); the net itself beside the page (hecken_netz.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { HECKENSPUR } from '../../src/grund/baeume/hecken_spur.js';
import { HECKEN } from '../../src/grund/baeume/baeume_hecken.js';
import { HECKENNETZ } from '../../src/grund/baeume/hecken_netz.js';
import { NETZSCHNELL } from '../../src/grund/baeume/netz_schnell.js';
import { SCHREBERNETZ } from '../../src/grund/karte/schreber_netz.js';
import { BAEUME } from '../../src/grund/baeume/baeume_finde.js';
import { RINGSUM } from '../../src/grund/baeume/ringsum_rein.js';
import { RINGFOTO } from '../../src/grund/baeume/ringsum_foto.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';

// a map of 40 × 40 m round the middle, hedges given as [ax, ay, bx, by, wide, how clear]
function karte(L, b = 80, h = 80) {
  const K = { P: new Float32Array(b * h).fill(0.03), b, h, m: 0.5, x0: -b / 4, y0: h / 4 };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < b; i++)
      for (const [ax, ay, bx, by, w, v = 0.9] of L) {
        const x = K.x0 + (i + 0.5) / 2 - ax,
          y = K.y0 - (j + 0.5) / 2 - ay,
          l = Math.hypot(bx - ax, by - ay) || 1e-6,
          t = Math.max(0, Math.min(l, (x * (bx - ax) + y * (by - ay)) / l)),
          d = Math.hypot(x - ((bx - ax) * t) / l, y - ((by - ay) * t) / l);
        K.P[j * b + i] = Math.max(K.P[j * b + i], v * Math.max(0, Math.min(1, (w / 2 - d) / 0.5 + 0.5)));
      }
  return K;
}
const lang = q => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]),
  neben = (q, x, y) => Math.abs(((q.b[0] - q.a[0]) * (y - q.a[1]) - (q.b[1] - q.a[1]) * (x - q.a[0])) / lang(q));

test('a hedge in the map is found where it stands, as long and as wide as it is', () => {
  const [q, ...rest] = HECKENSPUR.suche(karte([[-12, -5, 11, 3, 1.5, 1]]));
  assert.equal(rest.length, 0);
  assert.ok(Math.abs(lang(q) - Math.hypot(23, 8)) < 1.5, `length ${lang(q)}`);
  assert.ok(neben(q, -12, -5) < 0.3 && neben(q, 11, 3) < 0.3, 'beside it');
  assert.ok(Math.abs(q.breite - 1.5) < 0.5, `width ${q.breite}`);
  assert.ok(q.s > 0.5, `sure ${q.s}`);
});

test('a gate does not end a hedge, a drive does; a corner makes two, a bush is none', () => {
  const tor = HECKENSPUR.suche(karte([[-14, 0, -2, 0, 1.2], [-0.8, 0, 13, 0, 1.2]])); // prettier-ignore
  assert.equal(tor.length, 1);
  assert.ok(lang(tor[0]) > 25);
  const zufahrt = HECKENSPUR.suche(karte([[-14, 0, -4, 0, 1.2], [-0.5, 0, 13, 0, 1.2]])); // prettier-ignore
  assert.equal(zufahrt.length, 2);
  for (const q of zufahrt) assert.ok(![-3, -2.2, -1.5].some(x => (q.a[0] - x) * (q.b[0] - x) < 0), 'nothing across the drive'); // prettier-ignore
  assert.equal(HECKENSPUR.suche(karte([[-10, 8, 10, 8, 1.2], [10, 8, 10, -9, 1.2]])).length, 2); // prettier-ignore
  assert.equal(HECKENSPUR.suche(karte([[3, 3, 3.1, 3, 2.4]])).length, 0);
  assert.equal(HECKENSPUR.suche(karte([])).length, 0);
});

test('what runs along the border runs exactly along it, the rest stays where it is', () => {
  const G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
    L = HECKENSPUR.suche(karte([[-9.5, -7.7, 9.5, -7, 1.2], [-3, -5, 4, 4, 1.2]])), // prettier-ignore
    A = HECKENSPUR.anGrenze(L, G);
  const [unten, quer] = A[0].grenze ? A : [A[1], A[0]];
  assert.ok(unten.grenze && !quer.grenze);
  assert.ok(Math.abs(unten.a[1] - unten.b[1]) < 1e-9 && Math.abs(unten.a[1] + 7.35) < 0.4, `at ${unten.a[1]}`);
  assert.ok(neben(quer, -3, -5) < 0.4 && neben(quer, 4, 4) < 0.4);
});

test('a line a little askew still runs along the border, one that leaves it does not', () => {
  const G = [[-15, -10], [15, -10], [15, 10], [-15, 10]], // prettier-ignore
    an = (y0, y1) => HECKENSPUR.anGrenze(HECKENSPUR.suche(karte([[-13, y0, 13, y1, 1.4, 1]])), G)[0];
  const q = an(-9.8, -7.1);
  assert.ok(q.grenze && Math.abs(q.a[1] - q.b[1]) < 1e-9 && Math.abs(q.a[1] + 8.4) < 0.5, `at ${q.a[1]}`);
  assert.ok(!an(-9.8, -3).grenze);
});

test('a border that bends a little: the hedge goes round with it; what goes on past the corner is the neighbour’s', () => {
  // the side in the south bends twice by 15°; the net shows the hedge half a metre inside as one straight line, which goes on past the corner in the east
  const G = [[-15, -8], [-5, -10.7], [5, -10.7], [15, -8], [15, 10], [-15, 10]], // prettier-ignore
    [q, rest, ...mehr] = HECKENSPUR.anGrenze(
      [{ a: [-14, -9.3], b: [20, -9.3], breite: 1, l: 34, s: 0.8, z: Array(15).fill(0) }],
      G
    ),
    weg = (x, y) => Math.min(...[0, 1, 2].map(i => HECKEN.abst(G[i], G[i + 1], x, y))); // (the side in the south)
  assert.ok(q.grenze && q.p.length >= 4, JSON.stringify(q.p));
  const D = q.p
    .slice(0, 4)
    .map(p => weg(p[0], p[1]))
    .sort((a, b) => a - b); // (as far off everywhere, whatever the line of the net did)
  assert.ok(D[3] - D[0] < 0.25, JSON.stringify(D));
  assert.ok(Math.abs(q.p.at(-1)[0] - 15) < 0.8, `as far as the corner, not ${q.p.at(-1)}`); // prettier-ignore
  assert.deepEqual([q.a, q.b], [q.p[0], q.p.at(-1)]);
  assert.ok(!rest.grenze && !mehr.length && Math.abs(rest.b[0] - 20) < 0.6 && Math.hypot(rest.a[0] - q.b[0], rest.a[1] - q.b[1]) < 1e-6, JSON.stringify(rest)); // prettier-ignore
});

test('one hedge behind a whole row of gardens: each garden has its piece of it', () => {
  // a garden six metres wide in the middle of a row, the hedge runs 34 m along all their backs
  const schmal = [[-3, -12], [3, -12], [3, 9], [-3, 9]], // prettier-ignore
    L = HECKENSPUR.suche(karte([[-17, 8.6, 17, 8.6, 1.3, 1]])),
    A = HECKENSPUR.anGrenze(L, schmal),
    [mein, ...nein] = [A.filter(q => q.grenze), A.filter(q => !q.grenze)].flat();
  assert.equal(A.length, 3);
  assert.ok(mein.grenze && nein.every(q => !q.grenze));
  const X = mein.p.map(p => p[0]).sort((a, b) => a - b);
  assert.ok(Math.abs(X[0] + 3) < 0.01 && Math.abs(X.at(-1) - 3) < 0.01, `from corner to corner: ${X}`);
  assert.ok(mein.s >= 0.5, `as sure as the whole hedge is: ${mein.s}`);
  // in the garden itself: one hedge along the back, the rest is known as the neighbours'
  const Z = FUNDEREIN.neu({ v: 1, id: 'g', name: 'g', ort: { lat: 52, lon: 13 }, grenze: schmal, bestand: [], umgebung: {}, quellen: [] }); // prettier-ignore
  Z.finde(
    A.map(q => ({ typ: 'hecke', linie: q.p || [q.a, q.b], breite: 1, hoehe: 1.8, sicher: q.s, quelle: 'luftbild' }))
  );
  assert.equal(Z.dinge.length, 1);
  assert.equal(RINGSUM.steht([[-3, 9], [3, 9]], Z.dinge).art, 'hecke'); // prettier-ignore
  assert.equal(Z.aussen.length, 2);
  // a border with a step in it: the same hedge stands along both parts of it
  const stufe = [[-16, -10], [16, -10], [16, 9], [2, 9], [2, 8.2], [-16, 8.2]], // prettier-ignore
    B = HECKENSPUR.anGrenze(L, stufe).filter(q => q.grenze);
  assert.equal(B.length, 2, JSON.stringify(B.map(q => q.p)));
  assert.ok(Math.abs(B.reduce((l, q) => l + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0) - 32) < 2.5);
  // the border steps back behind it: the hedge goes on across the garden, and is still the same one
  const C = HECKENSPUR.anGrenze(L, [[-16, -10], [16, -10], [16, 12.5], [0, 12.5], [0, 9], [-16, 9]]); // prettier-ignore
  assert.deepEqual(C.map(q => !!q.grenze), [true, false]); // prettier-ignore
  assert.ok(C[1].s === C[0].s && C[0].s > L[0].s && Math.abs(lang(C[1]) - 17.5) < 1, `${C.map(q => q.s)}`);
  // most of it belongs to the neighbours, five metres of it stand at a long side: they come along, but only as sure as the line itself is
  const [stueck] = HECKENSPUR.anGrenze(L, [[12, -12], [40, -12], [40, 9], [12, 9]]); // prettier-ignore
  assert.ok(stueck.grenze && !stueck.ganz && stueck.s === L[0].s, JSON.stringify(stueck));
  assert.ok(lang(stueck) > 4.5 && lang(stueck) < 6, `${lang(stueck)} m`);
});

test('the shadow of a wall is no hedge: what lies along the line counts as well as the map', () => {
  // the same line in the map twice: once woody and in the open, once bare and dark along a house
  const linie = [[-12, 0, 12, 0, 1.6, 0.75]],
    feld = (K, f) => Float32Array.from(K.P, (p, i) => f(K.x0 + ((i % K.b) + 0.5) / 2, K.y0 - (Math.floor(i / K.b) + 0.5) / 2, p)), // prettier-ignore
    K = karte(linie),
    leer = feld(K, () => 0),
    hecke = { ...K, W: feld(K, (x, y, p) => p), L: feld(K, (x, y, p) => -0.5 * p), G: leer },
    schatten = { ...K, W: leer, L: feld(K, (x, y, p) => -2 * p), G: leer },
    haus = [{ grundriss: [[-14, 1.2], [14, 1.2], [14, 9], [-14, 9]] }], // prettier-ignore
    [a] = HECKENSPUR.suche(hecke),
    [b] = HECKENSPUR.suche(schatten, { haeuser: haus });
  assert.equal(a.z.length, b.z.length);
  assert.ok(a.s > b.s + 0.2, `hedge ${a.s}, shadow ${b.s}`);
});

test('every side of the border: how much of it has a hedge; one that only crosses it does not count', () => {
  const G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
    K = karte([[-10, -7.4, 10, -7.4, 1.2], [10.6, -8, 10.6, 0, 1.2], [-4, 8, -4, 2, 1.2]]), // prettier-ignore
    S = RINGSUM.seiten(G).map(s => ({ y: s.linie.every(p => p[1] === -8), x: s.linie.every(p => p[0] === 10), ...HECKENSPUR.seite(K, s.linie) })); // prettier-ignore
  const unten = S.find(s => s.y),
    rechts = S.find(s => s.x);
  assert.ok(unten.anteil > 0.95 && unten.s > 0.7, `below ${unten.anteil} ${unten.s}`);
  assert.ok(Math.abs(unten.abstand - 0.6) < 0.3, `its middle ${unten.abstand} on the own ground`);
  assert.ok(Math.abs(rechts.anteil - 0.5) < 0.15, `half of the right one ${rechts.anteil}`);
  assert.ok(rechts.abstand < -0.3, 'the neighbour’s');
  for (const s of S) if (!s.x && !s.y) assert.ok(s.anteil < 0.15, `none ${s.anteil}`);
});

test('the sides at which the photo shows a hedge are ticked; an answer keeps, replaces or adds', () => {
  const G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
    S = RINGSUM.seiten(G),
    seite = f => S.findIndex(s => s.linie.every(f)),
    [unten, rechts, oben, links] = [p => p[1] === -8, p => p[0] === 10, p => p[1] === 8, p => p[0] === -10].map(seite),
    H = (id, linie, sicher, mehr) => ({
      id,
      typ: 'hecke',
      breite: 1,
      hoehe: 1.8,
      linie,
      sicher,
      quelle: 'luftbild',
      ...mehr,
    }),
    ganz = H(
      'ganz',
      [
        [-9.5, -7.4],
        [9.5, -7.4],
      ],
      0.7
    ),
    teil = H(
      'teil',
      [
        [9.4, -7],
        [9.4, 1.5],
      ],
      0.55
    ),
    quer = H(
      'quer',
      [
        [-4, -3],
        [-4, 4],
      ],
      0.6
    ),
    baum = { id: 'baum', typ: 'baum', x: 0, y: 0, krone: 4, hoehe: 6, sicher: 0.3, quelle: 'luftbild' },
    D = [ganz, teil, quer, baum],
    sicher = A => Object.fromEntries(A.dinge.map(d => [d.id, d.sicher]));
  const g = RINGFOTO.gesehen(G, D);
  assert.deepEqual([g.seiten, g.dinge], [[unten, rechts].sort(), [ganz, teil]]);
  assert.ok(
    g.haken.length === 2 &&
      Math.abs(g.haken[g.seiten.indexOf(unten)][1] + 7.4) < 0.1 &&
      Math.abs(g.haken[g.seiten.indexOf(rechts)][1] + 2.75) < 0.6,
    JSON.stringify(g.haken)
  );
  assert.deepEqual(
    RINGFOTO.gesehen(G, [
      { ...ganz, sicher: 1 },
      { ...teil, quelle: 'hand' },
      { ...teil, sicher: 0.4 },
    ]),
    { seiten: [], dinge: [], haken: [] },
    'judged, set by hand or not sure: nothing to tick'
  );
  // a fence at the others: what was ticked is right, what stands inside the garden stays a question
  let A = RINGFOTO.antwort(G, D, 'zaun', [oben, links], true);
  assert.deepEqual([sicher(A), A.weg, A.neu], [{ ganz: 1, teil: 1, quer: 0.6, baum: 0.3 }, [], [oben, links]]);
  assert.deepEqual(
    sicher(RINGFOTO.antwort(G, D, 'zaun', [oben])),
    sicher({ dinge: D }),
    'one side only: nothing is said about the others'
  );
  // „a hedge“ at a side that has one all along: it stays as it is; at a side with half of one a whole one comes in its place
  A = RINGFOTO.antwort(G, D, 'hecke', [unten]);
  assert.deepEqual([sicher(A).ganz, A.weg, A.neu], [1, [], []]);
  A = RINGFOTO.antwort(G, D, 'hecke', [rechts]);
  assert.deepEqual([A.weg, A.neu], [[teil], [rechts]]);
  // no hedge there: it goes
  for (const art of ['zaun', 'nichts']) {
    A = RINGFOTO.antwort(G, D, art, [unten]);
    assert.deepEqual([A.weg, A.neu, A.dinge.some(d => d.id === 'ganz')], [[ganz], [unten], false]);
  }
  // one hedge round the corner: a tick for each of its sides; a fence along one of them leaves the other
  const winkel = H(
      'winkel',
      [
        [-9, -7.4],
        [9.4, -7.4],
        [9.4, 7],
      ],
      0.8
    ),
    w = RINGFOTO.gesehen(G, [winkel]);
  assert.ok(w.seiten.length === 2 && w.dinge.length === 1 && w.haken.length === 2, JSON.stringify(w));
  A = RINGFOTO.antwort(G, [winkel], 'zaun', [unten]);
  assert.deepEqual(
    [A.weg, A.neu, A.dinge.map(d => [d.linie, d.sicher])],
    [
      [],
      [unten],
      [
        [
          [
            [9.4, -7.4],
            [9.4, 7],
          ],
          0.8,
        ],
      ],
    ]
  );
  A = RINGFOTO.antwort(G, [winkel], 'hecke', [unten]);
  assert.deepEqual([A.weg, A.neu, A.dinge], [[], [], [{ ...winkel, sicher: 1 }]]);
});

test('along the border every side has its own hedge, and two of them close the corner', () => {
  const Z = HECKENSPUR.ecken([
      { p: [[-9, -7.4], [8.6, -7.4]], breite: 1 }, // prettier-ignore
      { p: [[9.5, 6], [9.5, -6.6]], breite: 1.4 }, // prettier-ignore
      { p: [[-9, 7.4], [2, 7.4]], breite: 1 }, // prettier-ignore
    ]),
    rund = L => L.map(p => p.map(x => Math.round(x * 100) / 100));
  assert.deepEqual(rund(Z[0].p), [[-9, -7.4], [10.2, -7.4]]); // prettier-ignore
  assert.deepEqual(rund(Z[1].p), [[9.5, 6], [9.5, -7.9]]); // prettier-ignore
  assert.deepEqual(rund(Z[2].p), [[-9, 7.4], [2, 7.4]], 'far from the others: as it was'); // prettier-ignore
});

test('hedges that nearly meet do meet; a gate or a path between them stays open', () => {
  const rund = L => L.map(p => p.map(x => Math.round(x * 100) / 100)),
    sued = [-9, -7, 9, -7, 1.2],
    hecke = karte([sued, [2, 6, 2, -7, 1.2]]),
    weg = karte([sued, [2, 6, 2, -5, 1.2]]), // (it ends 1.4 m before the other one: a path)
    // one along the south, and one that comes down to it and ends at y: how far does it go now?
    bis = (y, K, [oben, unten] = [0.8, 0.8]) => {
      const Z = HECKENSPUR.ecken([{ p: [[-9, -7], [9, -7]], breite: 1, s: unten }, { p: [[2, 6], [2, y]], breite: 1, s: oben }], K); // prettier-ignore
      assert.deepEqual(rund(Z[0].p), [[-9, -7], [9, -7]], 'the one it comes to stays as it is'); // prettier-ignore
      return rund(Z[1].p)[1][1];
    };
  assert.deepEqual([bis(-5.5, hecke), bis(-4, hecke)], [-7, -7], 'on to its middle');
  assert.deepEqual([bis(-5, weg), bis(-2, hecke)], [-5, -2], 'a path; too far off');
  assert.deepEqual([bis(-7.9, hecke), bis(-9, hecke)], [-7.5, -9], 'a little past it is cut off, more is a hedge of its own'); // prettier-ignore
  assert.deepEqual([bis(-5, hecke, [0.3, 0.8]), bis(-5, hecke, [0.8, 0.3])], [-7, -5], 'a sure one does not change for a doubtful one'); // prettier-ignore

  // two that end near the corner (9, -7)
  const ecke = (x, y, K) =>
    HECKENSPUR.ecken([{ p: [[-9, -7], [x, -7]], breite: 1 }, { p: [[9, 6], [9, y]], breite: 1 }], K).map(z => rund(z.p).slice(1)); // prettier-ignore
  const ganz = karte([sued, [9, 6, 9, -7, 1.2]]),
    tor = karte([[-9, -7, 7, -7, 1.2], [9, 6, 9, -7, 1.2]]), // prettier-ignore
    schraeg = karte([[-9, -7, 6.5, -7, 1.2], [6.5, -7, 9, -4.5, 1.2], [9, -4.5, 9, 6, 1.2]]); // prettier-ignore
  assert.deepEqual(ecke(7.6, -7, ganz), [[[9.5, -7]], [[9, -7.5]]], 'to the outer edge of the other');
  assert.deepEqual(ecke(7, -4.5, ganz), [[[9.5, -7]], [[9, -7.5]]]);
  assert.deepEqual(ecke(7, -7, tor), [[[7, -7]], [[9, -7]]], 'a gate at the corner');
  assert.deepEqual(ecke(6.5, -4.5, schraeg), [[[6.5, -7], [7.75, -5.75]], [[9, -4.5], [7.75, -5.75]]], 'round the corner'); // prettier-ignore

  // my hedge goes on behind the neighbours: the one between the gardens comes to its middle, and nothing opens there
  const Z = HECKENSPUR.ecken([{ p: [[-9, -7], [9, -7]], breite: 1 }, { p: [[9, -7], [19, -7]], breite: 1 }, { p: [[9, 6], [9, -5.6]], breite: 1 }], karte([[-9, -7, 19, -7, 1.2], [9, 6, 9, -7, 1.2]])); // prettier-ignore
  assert.deepEqual(Z.map(z => rund(z.p)), [[[-9, -7], [9, -7]], [[9, -7], [19, -7]], [[9, 6], [9, -7]]]); // prettier-ignore
});

test('the net four cells at a time says the same as one at a time, whatever the size', () => {
  const ort = new URL('../../planer/netz/hecken', import.meta.url).pathname,
    { lagen } = JSON.parse(readFileSync(ort + '.json')),
    b = readFileSync(ort + '.bin'),
    bytes = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  for (const n of [64, 100, 132]) {
    const A = new Uint8ClampedArray(n * n * 4);
    for (let i = 0, q = 7; i < A.length; i++)
      ((q = (q * 48271) % 2147483647), (A[i] = 90 + 60 * Math.sin(i / 977) + (q % 60)));
    const x = SCHREBERNETZ.norm(A, n),
      [u, w] = [SCHREBERNETZ, NETZSCHNELL].map(N => N.rechne(x, n, lagen, bytes));
    assert.ok(w, 'this node knows the instructions');
    for (const k of ['kante', 'innen']) {
      assert.equal(w[k].length, u[k].length);
      assert.ok(w[k].every((v, i) => Math.abs(v - u[k][i]) < 1e-5), `${n} ${k}`); // prettier-ignore
    }
  }
});

test('somebody has said fence before the photo was looked at: no hedge from the photo comes to that side', () => {
  const G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
    Z = FUNDEREIN.neu({ v: 1, id: 'g', name: 'g', ort: { lat: 52, lon: 13 }, grenze: G, bestand: [], umgebung: {}, quellen: [] }), // prettier-ignore
    seite = RINGSUM.seiten(G).findIndex(s => s.linie.every(p => p[1] === -8)),
    H = linie => ({ typ: 'hecke', breite: 1, hoehe: 1.8, linie, sicher: 0.8, quelle: 'luftbild' });
  Z.ringsum('zaun', [seite], false);
  Z.finde([H([[-9, -7.4], [9.4, -7.4]]), H([[9.4, -7], [9.4, 7]])]); // prettier-ignore
  assert.deepEqual(Z.dinge.map(d => [d.typ, d.linie[0][1] === d.linie[1][1]]).sort(), [['hecke', false], ['zaun', true]]); // prettier-ignore
  // … and what was done meanwhile can still be undone: then the photo's hedge stands there
  const [hecke] = Z.dinge.filter(d => d.typ === 'hecke');
  Z.zurueck();
  assert.deepEqual(
    Z.dinge.map(d => d.typ),
    ['hecke', 'hecke']
  );
  assert.ok(Z.ding(hecke.id), 'the same thing before and after');
  Z.vor();
  assert.deepEqual(Z.dinge.map(d => d.typ).sort(), ['hecke', 'zaun']);
});
