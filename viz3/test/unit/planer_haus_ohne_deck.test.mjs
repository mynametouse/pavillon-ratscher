// a house without its terrace (grund/ideen/id_haus.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDHAUS } from '../../src/grund/ideen/id_haus.js';
const [b, h] = [60, 40];
// an outline out of boxes [x0, y0, x1, y1]
const u = (s, ...K) => {
  const p = new Float32Array(b * h);
  for (const [x0, y0, x1, y1] of K) for (let y = y0; y < y1; y++) p.fill(0.9, y * b + x0, y * b + x1);
  return { p, b, h, s };
};
const HAUS = [20, 8, 40, 30];
test('the landing stage goes, the house stays', () => {
  const alles = u(2, HAUS, [6, 28, 54, 36]),
    haus = u(1.5, HAUS);
  assert.equal(IDHAUS.ohneDeck([alles, haus]), haus);
  // (… and the ramp after it)
  const mitte = u(1.7, HAUS, [26, 28, 34, 34]);
  assert.equal(IDHAUS.ohneDeck([alles, mitte, haus]), haus);
});
test('what seems far less complete does not win, nor a part that leaves out more than its foot', () => {
  const alles = u(2, HAUS, [6, 28, 54, 36]);
  assert.equal(IDHAUS.ohneDeck([alles, u(1, HAUS)]), alles);
  const ganz = u(2, HAUS);
  for (const teil of [[20, 14, 40, 30], [20, 8, 31, 30], [25, 12, 30, 20]]) assert.equal(IDHAUS.ohneDeck([ganz, u(1.9, teil)]), ganz, String(teil)); // prettier-ignore
});
test('nothing tried, nothing chosen; the only one is the one', () => {
  const eins = u(0, HAUS);
  assert.equal(IDHAUS.ohneDeck([]), undefined);
  assert.equal(IDHAUS.ohneDeck([eins]), eins);
});
