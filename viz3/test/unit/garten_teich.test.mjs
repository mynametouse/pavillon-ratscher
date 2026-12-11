// garten-realismus (V21b): the garden pond – level water without rims, a band of pebbles, rounded field stones (pure, no browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const teich = (o = {}) => GBBAU.build('teich', o);

test('the water: three flat discs at one height, their picture in metres; round them a band of pebbles a hand lower', () => {
  const B = teich(),
    W = B.parts.filter(p => p.m === 'w_wasser'),
    U = B.parts.filter(p => p.m === 'w_ufer'),
    D = B.parts.filter(p => p.m === 'w_damm');
  assert.equal(W.length, 3);
  assert.ok(W.every(p => p.t === 'pipe' && p.scheibe && p.uvm > 0 && p.c[2] === W[0].c[2]), 'flat, one height');
  assert.equal(U.length, 3);
  U.forEach((u, i) => {
    assert.ok(u.scheibe && u.c[2] < W[i].c[2] && u.c[2] > 0, 'the band below the water');
    assert.ok(Math.abs(u.r - W[i].r - 0.2) < 1e-9 && u.c[0] === W[i].c[0] && u.c[1] === W[i].c[1], '20 cm of pebbles');
    // the dam under it ends just inside the band's edge and below it
    assert.ok(D[i].r < u.r && D[i].r > W[i].r && D[i].c[2] + D[i].len / 2 < u.c[2], 'the dam under the band');
  });
});

test('everything of the pond lies level with the water (the bank is built up on falling ground)', () => {
  const B = teich({ w: 6, d: 4 });
  assert.ok(B.parts.length > 150);
  assert.ok(B.parts.every(p => p.m.startsWith('w_')), [...new Set(B.parts.map(p => p.m))].join(' '));
  // inside the pond's place
  for (const p of B.parts) if (p.c) assert.ok(Math.abs(p.c[0]) <= 3.05 && Math.abs(p.c[1]) <= 2.05, p.m + ' ' + p.c);
});

test('field stones on the water line: rounded, of many sizes and three greys, each its own shape; pebbles on the band', () => {
  const B = teich(),
    S = B.parts.filter(p => p.t === 'ball' && p.knorrig != null),
    K = B.parts.filter(p => p.t === 'ball' && p.knorrig == null && p.m.startsWith('w_stein'));
  assert.ok(S.length >= 20 && S.length <= 45, 'stones ' + S.length);
  assert.ok(S.every(p => p.det >= 1 && p.s && p.s.length === 2 && Number.isFinite(p.rot)), 'smooth, drawn out, turned');
  assert.equal(new Set(S.map(p => p.m)).size, 3);
  assert.equal(new Set(S.map(p => p.knorrig)).size, S.length);
  const r = S.map(p => p.r).sort((a, b) => a - b);
  assert.ok(r[0] < 0.1 && r[r.length - 1] > 0.15 && r[r.length - 1] < 0.2, 'sizes ' + r[0] + ' … ' + r[r.length - 1]);
  assert.ok(K.length >= 30 && K.every(p => p.r <= 0.06), 'pebbles ' + K.length);
  // the same pond twice is the same pond
  assert.deepEqual(teich().parts, B.parts);
});

test('the list: the stones counted, the pebbles of the band by area, the liner, the plants', () => {
  const B = teich(),
    S = B.parts.filter(p => p.t === 'ball' && p.knorrig != null),
    L = B.list,
    row = t => L.find(r => r.bez.startsWith(t));
  assert.equal(row('Feldsteine').m2, S.length);
  assert.equal(row('Feldsteine').einheit, 'Stück');
  assert.ok(row('Kies 16/32').m2 > 1.5 && row('Kies 16/32').m2 < 3.5, String(row('Kies 16/32').m2));
  assert.ok(row('Teichfolie') && row('Wasserpflanzen'));
  const sum = GBLISTE.summe(B);
  assert.ok(sum.alles > 300 && sum.alles < 1500, String(sum.alles));
});
