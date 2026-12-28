// How much of a property an area covers, and where it lies in it (viz3/src/grund/karte/anteil.js). Made-up shapes, no network.
//   node --test viz3/test/unit/planer_karte_anteil.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ANTEIL } from '../../src/grund/karte/anteil.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { RECHTECK } from './planer_karte_bfg.mjs';

const GARTEN = RECHTECK(-20, -20, 20, 20);
// what lies west of a line through (0, 0) that leans so many degrees from north to east
const HALB = grad => {
  const a = (grad * Math.PI) / 180,
    [x, y] = [Math.sin(a) * 900, Math.cos(a) * 900];
  return [[x, y], [-900, 900], [-900, -900], [-x, -y]]; // prettier-ignore
};
// how far the points of an outline that lie inside the property are from that line
const neben = (R, grad) => {
  const a = (grad * Math.PI) / 180;
  return R.filter(p => GBFORM.drin(GARTEN, ...p)).map(([x, y]) => Math.abs(x * Math.cos(a) - y * Math.sin(a)));
};

test('a piece of a large outline: cut to the property and a little beyond, its edge as exact as it came', () => {
  for (const grad of [0, 17, 44, 80]) {
    const { umriss, loecher } = ANTEIL.stueck([HALB(grad)], GARTEN);
    assert.equal(loecher, undefined);
    assert.ok(umriss.every(p => p.every(v => Math.abs(v) <= 25)) && umriss.length <= 6, JSON.stringify(umriss));
    assert.ok(GBFORM.inhalt(umriss) > 0); // (counter-clockwise)
    assert.ok(GBFORM.drin(umriss, -9, 9) && !GBFORM.drin(umriss, 15, -9));
    // the edge runs from one end of the frame to the other: how far is its middle from the line?
    const a = (grad * Math.PI) / 180,
      E = umriss.map((p, i) => [p, umriss[(i + 1) % umriss.length]]).filter(([p, q]) => [p, q].every(([x, y]) => Math.abs(x * Math.cos(a) - y * Math.sin(a)) < 0.12)); // prettier-ignore
    assert.equal(E.length, 1, JSON.stringify(umriss));
  }
});

test('… with what is cut out of it, and nothing where it does not reach', () => {
  const s = ANTEIL.stueck([RECHTECK(-300, -300, 300, 300), RECHTECK(-5, -5, 5, 5), RECHTECK(100, 100, 120, 120)], GARTEN); // prettier-ignore
  assert.deepEqual(GBFORM.kasten(s.umriss), [-25, 25, -25, 25]);
  assert.equal(s.loecher.length, 1);
  assert.deepEqual(GBFORM.kasten(s.loecher[0]), [-5, 5, -5, 5]);
  assert.equal(ANTEIL.stueck([RECHTECK(100, 100, 200, 200)], GARTEN), null);
  // (a hair along the frame is nothing)
  assert.equal(ANTEIL.stueck([RECHTECK(24.98, -300, 300, 300)], GARTEN), null);
});

test('out of the cells of a grid: a slanting edge is a line, not a stair', () => {
  const K = ANTEIL.gitter(GARTEN, ANTEIL.RAND);
  for (const grad of [3, 17, 31, 44, 62, 80]) {
    const F = ANTEIL.fuelle(new Uint8Array(K.b * K.h), K, [HALB(grad)]),
      L = ANTEIL.wo(F, K, GARTEN),
      N = neben(L[0].umriss, grad);
    assert.equal(L.length, 1);
    assert.ok(N.length <= 8, `${grad}°: ${N.length} points on the edge`);
    assert.ok(Math.max(0, ...N) < 0.4, `${grad}°: ${Math.max(...N).toFixed(2)} m beside it`);
  }
});
