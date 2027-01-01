// the net's map of a photo becomes hedges, and every side of the border gets its answer (grund/baeume/hecken_spur.js); what is ticked along the border because of it (ringsum_foto.js); the net itself beside the page (hecken_netz.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { HECKENSPUR } from '../../src/grund/baeume/hecken_spur.js';
import { HECKENNETZ } from '../../src/grund/baeume/hecken_netz.js';
import { BAEUME } from '../../src/grund/baeume/baeume_finde.js';
import { RINGSUM } from '../../src/grund/baeume/ringsum_rein.js';
import { RINGFOTO } from '../../src/grund/baeume/ringsum_foto.js';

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
    H = (id, linie, sicher, mehr) => ({ id, typ: 'hecke', breite: 1, hoehe: 1.8, linie, sicher, quelle: 'luftbild', ...mehr }),
    ganz = H('ganz', [[-9.5, -7.4], [9.5, -7.4]], 0.7),
    teil = H('teil', [[9.4, -7], [9.4, 1.5]], 0.55),
    quer = H('quer', [[-4, -3], [-4, 4]], 0.6),
    baum = { id: 'baum', typ: 'baum', x: 0, y: 0, krone: 4, hoehe: 6, sicher: 0.3, quelle: 'luftbild' },
    D = [ganz, teil, quer, baum],
    sicher = A => Object.fromEntries(A.dinge.map(d => [d.id, d.sicher]));
  const g = RINGFOTO.gesehen(G, D);
  assert.deepEqual([g.seiten, g.dinge], [[unten, rechts].sort(), [ganz, teil]]);
  assert.ok(g.haken.length === 2 && Math.abs(g.haken[g.seiten.indexOf(unten)][1] + 7.4) < 0.1 && Math.abs(g.haken[g.seiten.indexOf(rechts)][1] + 2.75) < 0.6, JSON.stringify(g.haken));
  assert.deepEqual(RINGFOTO.gesehen(G, [{ ...ganz, sicher: 1 }, { ...teil, quelle: 'hand' }, { ...teil, sicher: 0.4 }]), { seiten: [], dinge: [], haken: [] }, 'judged, set by hand or not sure: nothing to tick');
  // a fence at the others: what was ticked is right, what stands inside the garden stays a question
  let A = RINGFOTO.antwort(G, D, 'zaun', [oben, links], true);
  assert.deepEqual([sicher(A), A.weg, A.neu], [{ ganz: 1, teil: 1, quer: 0.6, baum: 0.3 }, [], [oben, links]]);
  assert.deepEqual(sicher(RINGFOTO.antwort(G, D, 'zaun', [oben])), sicher({ dinge: D }), 'one side only: nothing is said about the others');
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
  const winkel = H('winkel', [[-9, -7.4], [9.4, -7.4], [9.4, 7]], 0.8),
    w = RINGFOTO.gesehen(G, [winkel]);
  assert.ok(w.seiten.length === 2 && w.dinge.length === 1 && w.haken.length === 2, JSON.stringify(w));
  A = RINGFOTO.antwort(G, [winkel], 'zaun', [unten]);
  assert.deepEqual([A.weg, A.neu, A.dinge.map(d => [d.linie, d.sicher])], [[], [unten], [[[[9.4, -7.4], [9.4, 7]], 0.8]]]);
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
