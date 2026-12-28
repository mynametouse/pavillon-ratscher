// outlines cut out of each other (viz3/src/entwurf/entwurf_schnitt.js): what is new on a plot ends at the paving, the ways and the walls of today, whatever shape they have
// Run: node --test viz3/test/unit/planer_schnitt.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTSCHNITT } from '../../src/entwurf/entwurf_schnitt.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const m2 = L => L.reduce((s, P) => s + GBFORM.inhalt(P), 0),
  box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  nah = (a, b, t, wort) => assert.ok(Math.abs(a - b) <= t, `${wort || ''} ${a.toFixed(3)} statt ${b.toFixed(3)}`),
  A = box(0, 0, 10, 8);

test('a corner cut off, a notch, a strip right across', () => {
  let R = ENTSCHNITT.ohne(A, box(8, 6, 12, 12));
  assert.equal(R.length, 1);
  nah(m2(R), 80 - 4, 0.05, 'corner');
  R = ENTSCHNITT.ohne(A, box(4, -2, 6, 3));
  assert.equal(R.length, 1);
  nah(m2(R), 80 - 6, 0.05, 'notch');
  R = ENTSCHNITT.ohne(A, box(4, -2, 6, 12));
  assert.equal(R.length, 2);
  nah(m2(R), 80 - 16, 0.05, 'strip');
});

test('side by side: nothing is lost, nothing is left over', () => {
  for (const B of [box(10, 0, 14, 8), box(10, 2, 14, 5), box(-3, 8, 13, 9), box(20, 0, 30, 3)]) {
    const R = ENTSCHNITT.ohne(A, B);
    assert.equal(R.length, 1, JSON.stringify(B));
    nah(m2(R), 80, 0.1, 'beside');
    assert.ok(R[0].length <= 6, `${R[0].length} points for a box`);
  }
  // … and one that lies on its edges from within
  const R = ENTSCHNITT.ohne(A, box(0, 0, 10, 3));
  assert.equal(R.length, 1);
  nah(m2(R), 50, 0.1, 'half of it');
});

test('something in the middle: the outline runs round it, a hand wide open to the edge', () => {
  const B = box(4, 3, 6, 5),
    R = ENTSCHNITT.ohne(A, B);
  assert.equal(R.length, 1);
  nah(m2(R), 76, 0.3, 'round it');
  assert.ok(!GBFORM.drin(R[0], 5, 4), 'the middle is not part of it');
  assert.ok(GBFORM.drin(R[0], 3, 4) && GBFORM.drin(R[0], 7, 6) && GBFORM.drin(R[0], 5, 1));
  assert.deepEqual(ENTSCHNITT.ohne(B, A), [], 'all of it covered');
});

test('any outlines: what is left is what the cells say', () => {
  let z = 5;
  const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const stern = (x, y, a, n) =>
    Array.from({ length: n }, (_, i) => {
      const w = (i / n) * 2 * Math.PI,
        l = a * (0.45 + 0.55 * r());
      return [Math.round((x + Math.cos(w) * l) * 100) / 100, Math.round((y + Math.sin(w) * l) * 100) / 100];
    });
  for (let n = 0; n < 300; n++) {
    let P = stern(0, 0, 6, 5 + Math.floor(r() * 9));
    if (n % 2) P = P.reverse();
    const L = Array.from({ length: 1 + (n % 3) }, () =>
        stern(r() * 8 - 4, r() * 8 - 4, 1 + r() * 4, 4 + Math.floor(r() * 7))
      ),
      R = ENTSCHNITT.ohneAlle(P, L);
    let soll = 0,
      falsch = 0;
    for (let x = -6; x < 6; x += 0.1)
      for (let y = -6; y < 6; y += 0.1) {
        const da = GBFORM.drin(P, x, y) && !L.some(B => GBFORM.drin(B, x, y));
        if (da) soll++;
        if (da !== R.some(Q => GBFORM.drin(Q, x, y))) falsch++;
      }
    assert.ok(falsch * 0.01 < 0.35 + soll * 0.01 * 0.02, `Fall ${n}: ${falsch} von ${soll} Zellen falsch`);
  }
});

test('inside another outline: what is in and what is out are the whole', () => {
  nah(m2(ENTSCHNITT.innen(A, box(8, 6, 12, 12))), 4, 0.05, 'corner');
  assert.deepEqual(ENTSCHNITT.innen(A, box(20, 0, 30, 3)), [], 'nothing of it');
  const ganz = ENTSCHNITT.innen(A, box(-1, -1, 11, 9));
  assert.equal(ganz.length, 1);
  nah(m2(ganz), 80, 0.001, 'all of it, as it is');
  nah(m2(ENTSCHNITT.innen(A, box(4, 3, 6, 5))), 4, 0.05, 'the other one lies in it');
  let z = 11;
  const r = () => (z = (z * 16807) % 2147483647) / 2147483647,
    stern = (x, y, a, n) =>
      Array.from({ length: n }, (_, i) => {
        const w = (i / n) * 2 * Math.PI,
          l = a * (0.45 + 0.55 * r());
        return [x + Math.cos(w) * l, y + Math.sin(w) * l];
      });
  for (let n = 0; n < 200; n++) {
    const P = stern(0, 0, 6, 5 + (n % 9)),
      B = stern(r() * 6 - 3, r() * 6 - 3, 2 + r() * 5, 4 + (n % 7));
    nah(m2(ENTSCHNITT.innen(P, B)) + m2(ENTSCHNITT.ohne(P, B)), GBFORM.inhalt(P), 0.3, `Fall ${n}:`);
  }
});
