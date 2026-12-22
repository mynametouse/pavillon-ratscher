// lage (22.12.2026): the turn of the garden to its real place (core/gartenrahmen.js): there and back, headings, boxes, the matrix
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = async such => {
  globalThis.location = { search: such };
  globalThis.window = globalThis.window || {};
  const src = readFileSync(new URL('../../src/core/gartenrahmen.js', import.meta.url), 'utf8');
  const three = new URL('../../node_modules/three/build/three.module.js', import.meta.url).href;
  const m = await import('data:text/javascript,' + encodeURIComponent(src.replace("from 'three'", `from '${three}'`) + '\n// ' + such));
  return { L: m.LAGE, THREE: await import(three) };
};

test('off: everything comes back as it was given', async () => {
  const { L } = await load('');
  assert.equal(L.an, false);
  assert.deepEqual(L.nach(7, -3), [7, -3]);
  assert.deepEqual(L.zurueck(7, -3), [7, -3]);
  assert.equal(L.az(117), 117);
});

test('on: there and back, distances kept, clockwise, the slab where the tin garage stands', async () => {
  const { L, THREE } = await load('?gg&lage=echt');
  for (const [x, y] of [[0, 0], [2, 2], [14, -40], [-9.5, 33]]) {
    const [a, b] = L.zurueck(...L.nach(x, y));
    assert.ok(Math.hypot(a - x, b - y) < 1e-9);
  }
  const [cx, cy] = L.nach(2, 2);
  assert.ok(Math.abs(cx - 1.401) < 1e-9 && Math.abs(cy - 0.262) < 1e-9);
  const p = L.nach(2, 12), d = Math.atan2(p[0] - cx, p[1] - cy) * 180 / Math.PI; // what lay north of the slab: 23.5° east of north
  assert.ok(Math.abs(d - 23.457) < 1e-9 && Math.abs(Math.hypot(p[0] - cx, p[1] - cy) - 10) < 1e-9);
  assert.ok(Math.abs(L.az(0) - 23.457) < 1e-9 && Math.abs(L.az(350) - 13.457) < 1e-9);
  const v = new THREE.Vector3(14, 1.5, 40).applyMatrix4(L.M), q = L.nach(14, -40);
  assert.ok(Math.abs(v.x - q[0]) < 1e-9 && Math.abs(-v.z - q[1]) < 1e-9 && v.y === 1.5);
  const k = L.kasten([0, 4, 0, 4]);
  assert.ok(Math.abs(k.c[0] - 1.401) < 1e-9 && k.hx === 2 && Math.abs(k.az - 113.457) < 1e-9);
});
