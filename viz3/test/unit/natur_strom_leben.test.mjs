// natur-strom: how the mower drives (vs/vs_strom_leben_rein.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VSMAEH as M } from '../../src/vs/vs_strom_leben_rein.js';
const zufall = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('der Mäher bleibt auf dem Rasen, mäht den größten Teil und steht am Ende wieder in seiner Station', () => {
  const baum = [2.5, 3],
    frei = (x, y) => x > -5 && x < 5 && y > -0.6 && y < 8 && Math.hypot(x - baum[0], y - baum[1]) > 0.7;
  const Z = M.neu({ x: 0, y: 0, az: 0, laden: 5, maehen: 1500 }),
    z = zufall(7),
    feld = new Set();
  let war = 0;
  for (let i = 0; i < 40000; i++) {
    M.schritt(Z, 0.1, frei, z);
    if (Z.tut === 'maehen') {
      war++;
      feld.add(Math.floor(Z.x) + ',' + Math.floor(Z.y));
    }
    assert.ok(frei(Z.x, Z.y), `${Z.tut}: ${Z.x.toFixed(2)}, ${Z.y.toFixed(2)}`);
    assert.ok(Number.isFinite(Z.az));
    if (i > 8000 && Z.tut === 'laden') break;
  }
  assert.ok(war > 4000);
  assert.ok(feld.size > 55, 'Felder von 80: ' + feld.size);
  assert.equal(Z.tut, 'laden');
  assert.deepEqual([Z.x, Z.y, Z.az], [0, 0, 0]);
});

test('ruht er, kommt er heim und bleibt', () => {
  const Z = M.neu({ x: 0, y: 0, az: 90, laden: 1, maehen: 1e6 }),
    frei = (x, y) => Math.hypot(x, y) < 6,
    z = zufall(3);
  for (let i = 0; i < 600; i++) M.schritt(Z, 0.1, frei, z);
  assert.notEqual(Z.tut, 'laden');
  Z.ruht = true;
  for (let i = 0; i < 2500; i++) M.schritt(Z, 0.1, frei, z);
  assert.equal(Z.tut, 'laden');
});
