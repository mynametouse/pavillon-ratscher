// heute (Falko, 23.12.2026: „grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“): the garage on its slab
// is a building like the others for a draft – the change it starts from (GBBEST.aufPlatte) puts the garage a draft moves exactly where the
// old one stands, its door on the same side; put back there it is today's garage again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lade } from './fixtures/garten_bauten.mjs';

const M = await lade(
  'core/geo.js',
  'pavilion/interior.js',
  'garden/site_base.js',
  'garden/garten_kit.js',
  'garden/huelle.js',
  'garden/garage.js',
  'gbau/gb_bestand.js'
);
const { GBBEST, GARAGE } = M;
const mitte = R => [0, 1].map(i => R.reduce((s, r) => s + r.c[i], 0) / R.length);
const dreh = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

test('the change a draft starts from lies on the slab, the door on the side it has today', () => {
  window.PHASE = 0;
  const p = GBBEST.aufPlatte();
  assert.ok(p && !p.weg, JSON.stringify(p));
  const m = mitte(GBBEST.rechtecke('garage', p));
  assert.ok(Math.hypot(m[0] - 2, m[1] - 2) < 0.02, 'middle ' + m);
  const heim = GARAGE.headOf(GARAGE.GAR.alt);
  GBBEST.setze({ garage: p });
  assert.equal(GARAGE.stand, 'neu');
  assert.ok(dreh(GARAGE.headOf(GARAGE.GAR.sued), heim) < 0.5, `${GARAGE.headOf(GARAGE.GAR.sued)} ${heim}`);
  // moved: not on the slab any more, the way back is still known
  assert.equal(GBBEST.aufPlatte(), null);
  const q = GBBEST.aufPlatte(true);
  assert.ok(Math.hypot(q.dx - p.dx, q.dy - p.dy) < 0.02 && dreh(q.da, p.da) < 0.5, JSON.stringify([p, q]));
  GBBEST.setze({});
  assert.equal(GARAGE.stand, '');
  assert.deepEqual(GBBEST.aufPlatte(), p);
});
test('once the large house is tried out there is no garage on the slab', () => {
  window.PHASE = 5;
  assert.equal(GBBEST.aufPlatte(), null);
  assert.equal(GBBEST.aufPlatte(true), null);
  window.PHASE = 0;
});
