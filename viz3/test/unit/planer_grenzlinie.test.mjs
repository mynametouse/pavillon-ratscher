// The border's line on the land (src/grund/welt/grenzlinie_rein.js): it follows the ground, and its dashes stay as long on the screen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRENZREIN as G } from '../../src/grund/welt/grenzlinie_rein.js';
const RING = [[0, 0], [20, 0], [20, 10], [0, 10]]; // prettier-ignore

test('it lies on the land, a few centimetres above, and goes all the way round', () => {
  const h = (x, y) => 0.1 * x + Math.sin(y),
    N = G.netz(RING, h);
  assert.equal(N.lang, 60);
  for (let i = 0; i < N.position.length; i += 3) {
    const [x, z, s] = N.position.slice(i, i + 3);
    assert.ok(Math.abs(z - h(x, -s) - 0.06) < 1e-5);
  }
  assert.equal(N.index.length / 3, 2 * 120, 'a point every half metre');
  assert.ok(N.index.every(i => i < N.position.length / 3));
  const sides = new Set();
  for (let i = 0; i < N.aLage.length; i += 2) sides.add(N.aLage[i]);
  assert.deepEqual([...sides].sort(), [-1, 1]);
});

test('no border, no line; a point that stands twice does no harm', () => {
  assert.equal(G.netz([], () => 0), null); // prettier-ignore
  assert.equal(G.netz([[0, 0], [1, 1]], () => 0), null); // prettier-ignore
  const N = G.netz([[0, 0], [0, 0], [4, 0], [4, 4]], () => 0); // prettier-ignore
  assert.ok(N.position.every(Number.isFinite) && N.aHin.every(Number.isFinite));
});

test('from dash to dash there are seven to fourteen pixels, from near and from far', () => {
  for (const px of [0.02, 0.05, 0.11, 0.3, 0.77, 2]) {
    const n = G.takt(px) / px;
    assert.ok(n >= 7 && n <= 14.001, `${px}: ${n}`);
    assert.ok(Number.isInteger(Math.log2(G.takt(px) / 0.25)));
  }
  assert.equal(G.takt(0.001), 0.25);
});
