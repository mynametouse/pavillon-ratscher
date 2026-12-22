// echt-bauen: room for a planned building – what stands in its place moves together to the nearest free spot (gbau/gb_platz_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBPLATZREIN } from '../../src/gbau/gb_platz_rein.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';

const q = (x, y, a, b = a) => [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]],
  schieb = (P, [dx, dy]) => P.map(p => [p[0] + dx, p[1] + dy]);

test('table and chairs in the way move together, the shortest way, clear of everything and on the plot', () => {
  const bau = q(0, 0, 2, 1.5),
    D = [
      { key: 'h:tisch', name: 'der Tisch', P: q(0.5, -0.5, 0.5) },
      { key: 'h:stuhl', name: 'der Stuhl', P: q(1.3, -0.5, 0.25) },
      { key: 'h:fern', name: 'die Bank', P: q(9, 9, 0.5) },
    ],
    W = GBPLATZREIN.imWeg(bau, D);
  assert.deepEqual(
    W.map(d => d.key),
    ['h:tisch', 'h:stuhl']
  );
  const haus = q(0, 4, 3, 2.4),
    bd = q(0, 0, 12, 12),
    s = GBPLATZREIN.schub(W, [bau, haus, D[2].P], bd);
  assert.ok(s, 'a spot is found');
  for (const d of W) {
    const P = schieb(d.P, s);
    for (const H of [bau, haus, D[2].P]) assert.ok(!GBREGELN.overlap(P, H) && GBREGELN.polyDist(P, H) >= 0.249, d.key);
    assert.ok(GBREGELN.ganzIn(P, bd));
  }
  assert.ok(Math.hypot(...s) < 3, 'not further than needed ' + s);
  // rather to one side
  const west = GBPLATZREIN.schub(W, [bau, haus], bd, { nach: [-1, 0] });
  assert.ok(west[0] < 0, 'to the side asked for ' + west);
  // no room at all
  assert.equal(GBPLATZREIN.schub(W, [bau], q(0, 0, 2.2, 1.7)), null);
});
