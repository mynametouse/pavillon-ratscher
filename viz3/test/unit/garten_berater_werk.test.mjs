// V53: the adviser and the small things of a workshop: they stand in each other only where both are solid. The corner a sanding bench leaves free beside its vacuum may be used, a shelf may
// touch the table before it, and a lamp under the rafters is in nobody's way
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import '../../src/gbau/gb_innen.js';
import '../../src/gbau/gb_mehr_werkstatt.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
const site = { boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [], paths: [], brook: (x, y) => Math.abs(y - 60), wet: 6 };
const it = (id, typ, x, y, o = {}, az = 90) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
const ding = (id, d, x, y, z, m = [1.1, 0.4, 1.6]) => it(id, 'ding', x, y, { w: m[0], d: m[1], h: m[2], moebel: [{ d, x: 0, y: 0, az: 90, z }] });
const ueber = L => GBREGELN.check(L, site, {}).filter(w => /^ueber-/.test(w.k)).map(w => w.text); // prettier-ignore

test('the free corner of a sanding bench may be used, the bench itself not', () => {
  const bank = it(1, 'fert-schleifbank', 0, 0);
  assert.ok(bank.B.cols.length >= 2, 'table and vacuum');
  // (a packing table across, its end in the corner: V52, hall with the gable)
  assert.deepEqual(ueber([bank, it(2, 'ws-packtisch', -0.43, -1.39, {}, 0)]), []);
  assert.equal(ueber([bank, it(2, 'ws-packtisch', -0.43, -0.6, {}, 0)]).length, 1);
  assert.equal(ueber([bank, it(2, 'ws-packtisch', 0.45, -1.2, {}, 0)]).length, 1, 'the vacuum is solid too');
});
test('what touches stands beside it', () => {
  const leim = it(1, 'fert-leimplatz', 0, 0),
    [y0] = [leim.B.foot.hy];
  assert.deepEqual(ueber([leim, ding(2, 'regal-faecher', -0.8, -(y0 + 0.2))]), []);
  assert.equal(ueber([leim, ding(2, 'regal-faecher', 0, 0.5)]).length, 1);
});
test('what hangs over one’s head is in no table’s way', () => {
  const tisch = it(1, 'ws-packtisch', 0, 0);
  assert.deepEqual(ueber([tisch, ding(2, 'ledleiste', 0, 0, 2.2, [1.27, 0.1, 0.16])]), []);
  assert.equal(ueber([tisch, ding(2, 'regal-faecher', 0, 0, 0)]).length, 1);
});
