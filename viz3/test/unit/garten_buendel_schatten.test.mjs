// garten-buendel-schatten: the parts of one thing as one net for the sun's shadow (render/schatten_wahl_netz.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHATTENNETZ as N } from '../../src/render/schatten_wahl_netz.js';

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const tri = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);

test('two parts become one net: positions moved into the thing\'s frame, indices offset', () => {
  const move = I.slice();
  move[12] = 5; // x + 5
  const r = N.merge([
    { pos: tri, idx: new Uint16Array([0, 1, 2]), m: I },
    { pos: tri, idx: null, m: move },
  ]);
  assert.equal(r.n, 6);
  assert.deepEqual(Array.from(r.idx), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(Array.from(r.pos.slice(9, 12)), [5, 0, 0]);
  assert.deepEqual(Array.from(r.pos.slice(12, 15)), [6, 0, 0]);
  assert.ok(r.idx instanceof Uint16Array);
});

test('a mirrored part keeps the side three would draw: its triangles are turned', () => {
  const mir = I.slice();
  mir[0] = -1; // x mirrored
  assert.ok(N.det(mir) < 0 && N.det(I) > 0);
  const r = N.merge([{ pos: tri, idx: new Uint16Array([0, 1, 2]), m: mir }]);
  assert.deepEqual(Array.from(r.idx), [0, 2, 1]);
  assert.deepEqual(Array.from(r.pos.slice(3, 6)), [-1, 0, 0]);
});

test('rotation and scale (column-major), more than 65535 vertices take 32-bit indices', () => {
  // 90° about z, scale 2: (1, 0, 0) → (0, 2, 0)
  const m = [0, 2, 0, 0, -2, 0, 0, 0, 0, 0, 2, 0, 1, 1, 1, 1];
  const r = N.merge([{ pos: tri, idx: null, m }]);
  assert.deepEqual(Array.from(r.pos.slice(3, 6)), [1, 3, 1]);
  const big = new Float32Array(70000 * 3);
  const r2 = N.merge([{ pos: big, idx: null, m: I }]);
  assert.ok(r2.idx instanceof Uint32Array);
  assert.equal(r2.idx.length, 69999);
});
