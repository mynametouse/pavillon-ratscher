// the ground of a property: a net of triangles near the garden, a ring to the horizon round it, and the one height everything stands on (src/grund/welt/gelaende_rein.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
const B = n => GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket;
// the height of a triangle of the net under a point: what is drawn there
function gezeichnet({ pos, ix }, x, y) {
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]].map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]),
      d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]),
      u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d,
      v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
    if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) return u * a[2] + v * b[2] + (1 - u - v) * c[2];
  }
  return NaN;
}

test('what one stands on is what is drawn: the height is the one of the triangle there', () => {
  const G = GELAENDEREIN.netz(GRUND.hoehe(B('hang')), 240, 2);
  for (const [x, y] of [[0, 0], [3.3, -7.9], [-18.25, 22.75], [-59.9, 61.1], [119.5, -119.5]]) // prettier-ignore
    assert.ok(Math.abs(gezeichnet(G, x, y) - G.hoehe(x, y)) < 1e-5, `${x} ${y}: ${gezeichnet(G, x, y)} ${G.hoehe(x, y)}`);
});
test('it follows the data of the packet to less than a hand inside the garden', () => {
  const p = B('hang'),
    h = GRUND.hoehe(p),
    G = GELAENDEREIN.netz(h, 240, 1.5);
  for (const [x, y] of p.grenze) assert.ok(Math.abs(G.hoehe(x, y) - h(x, y)) < 0.08);
});
test('the ring to the horizon begins with the very points of the net\'s edge and only grows outwards', () => {
  const G = GELAENDEREIN.netz(GRUND.hoehe(B('hang')), 240, 2),
    R = GELAENDEREIN.ring(G, 4000),
    rand = new Set();
  for (let i = 0; i < G.pos.length; i += 3)
    if (Math.max(Math.abs(G.pos[i]), Math.abs(G.pos[i + 1])) > 119.999) rand.add([G.pos[i], G.pos[i + 1], G.pos[i + 2]].map(v => v.toFixed(4)).join());
  let n = 0;
  for (let i = 0; i < R.pos.length; i += 3) {
    const m = Math.max(Math.abs(R.pos[i]), Math.abs(R.pos[i + 1]));
    assert.ok(m >= 119.999 && m <= 4000.001);
    if (m < 120.001) (n++, assert.ok(rand.has([R.pos[i], R.pos[i + 1], R.pos[i + 2]].map(v => v.toFixed(4)).join())));
  }
  assert.equal(n, rand.size);
});
test('every triangle looks up', () => {
  const G = GELAENDEREIN.netz(GRUND.hoehe(B('l-form')), 240, 4);
  for (const Q of [G, GELAENDEREIN.ring(G, 4000)])
    for (let t = 0; t < Q.ix.length; t += 3) {
      const [a, b, c] = [Q.ix[t], Q.ix[t + 1], Q.ix[t + 2]].map(i => [Q.pos[i * 3], Q.pos[i * 3 + 1]]);
      assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0);
    }
});
