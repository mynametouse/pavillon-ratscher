// garten-realismus (V21d): surfaces of gravel carry their picture in metres, the fire ring is of rounded field stones (pure, no browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';

test('the fire place: its bed of gravel has texture coordinates in metres, the ring is thirteen rounded field stones', () => {
  const B = GBBAU.build('feuerstelle', {}),
    bett = B.parts.filter(p => p.m === 'kies'),
    ring = B.parts.filter(p => p.m === 'ofenstein');
  assert.equal(bett.length, 1);
  assert.ok(bett[0].t === 'pipe' && bett[0].uvm === 1 && bett[0].r > 1);
  assert.equal(ring.length, 13);
  assert.ok(ring.every(p => p.t === 'ball' && p.knorrig != null && p.det >= 1 && p.s && Number.isFinite(p.rot)));
  assert.equal(new Set(ring.map(p => p.knorrig)).size, 13);
  // on a ring of 0.62 m round the fire, none far out of it
  for (const p of ring) assert.ok(Math.abs(Math.hypot(p.c[0], p.c[1]) - 0.62) < 0.04, String(Math.hypot(p.c[0], p.c[1])));
  assert.deepEqual(GBBAU.build('feuerstelle', {}).parts, B.parts);
});

test('the pond’s band of pebbles carries its picture in metres too', () => {
  const U = GBBAU.build('teich', {}).parts.filter(p => p.m === 'w_ufer');
  assert.ok(U.length === 3 && U.every(p => p.uvm === 1 && p.scheibe));
});
