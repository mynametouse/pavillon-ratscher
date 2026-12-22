// luftbild (22.12.2026): corners of the border and of a fence (gg/gg_ecken.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GGECKEN as E } from '../../src/gg/gg_ecken.js';

const Q = [
  [0, 0],
  [10, 0],
  [10, 20],
  [0, 20],
];
test('area, girth, one corner more and less', () => {
  assert.equal(E.flaeche(Q), 200);
  assert.equal(E.umfang(Q), 60);
  assert.equal(E.umfang(Q, false), 40);
  const m = E.mit(Q, 3, [-1, 10]);
  assert.equal(m.length, 5);
  assert.equal(E.flaeche(m), 210);
  assert.deepEqual(E.ohne(m, 4, true), Q);
  assert.equal(E.ohne(Q.slice(0, 3), 0, true), null);
  assert.equal(E.ohne(Q.slice(0, 2), 0, false), null);
});
test('a corner is taken before a side, nothing out of reach', () => {
  assert.deepEqual(E.nah(Q, true, [9.8, 0.2], 0.5), { ecke: 1 });
  const k = E.nah(Q, true, [0.2, 9], 0.5);
  assert.equal(k.kante, 3);
  assert.deepEqual(
    k.p.map(v => +v.toFixed(6)),
    [0, 9]
  );
  assert.equal(E.nah(Q, false, [0.2, 9], 0.5), null); // an open line has no last side
  assert.equal(E.nah(Q, true, [5, 9], 0.5), null);
});
test('a line that crosses itself', () => {
  assert.equal(E.kreuzt(Q), false);
  assert.equal(E.kreuzt([Q[0], Q[2], Q[1], Q[3]]), true);
});
test('the border of the site keeps its shape with fewer corners', () => {
  const S = JSON.parse(readFileSync(new URL('../../site.json', import.meta.url), 'utf8'));
  for (const P of [S.garden, S.echt.garden]) {
    const V = E.vereinfacht(P, 0.3);
    assert.ok(V.length >= 8 && V.length <= P.length, String(V.length));
    assert.ok(Math.abs(E.flaeche(V) - E.flaeche(P)) < 25, `${E.flaeche(V)} ${E.flaeche(P)}`);
    assert.equal(E.kreuzt(V), false);
    for (const p of P) assert.ok(E.nah(V, true, p, 0.62), JSON.stringify(p));
    // it begins and ends where it began and ended: whoever goes round it by number meets the same sides
    assert.deepEqual([V[0], V[V.length - 1]], [P[0], P[P.length - 1]].map(p => p.slice(0, 2)));
  }
});
test('a gate stays where it is when a fence gets another corner or a longer end', () => {
  const A = [
      [0, 0],
      [10, 0],
    ],
    B = [
      [-4, 0],
      [3, 0],
      [10, 0],
    ];
  assert.equal(E.tor(A, 5, B), 9);
  assert.equal(E.tor(A, null, B), null);
  assert.equal(E.tor(A, 0.2, A), 0.6);
});
