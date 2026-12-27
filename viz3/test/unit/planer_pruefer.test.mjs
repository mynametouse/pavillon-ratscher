// the place where one goes on foot for the first time (src/grund/pruefer/erster_blick.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ortVon } from '../../src/grund/grund_ort.js';
import { ersterBlick } from '../../src/grund/pruefer/erster_blick.js';
const B = n => GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket;
const drin = (F, x, y) => F.reduce((j, a, i) => { const b = F[(i + 1) % F.length]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !j : j; }, false); // prettier-ignore

test('one stands in the garden, before the house, and looks at it', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = B(n),
      z = ersterBlick(p, ortVon(p)),
      H = p.bestand.filter(d => d.typ === 'haus'),
      m = [0, 1].map(k => H[0].grundriss.reduce((s, q) => s + q[k], 0) / H[0].grundriss.length),
      zum = (Math.atan2(m[0] - z.pos[0], m[1] - z.pos[1]) * 180) / Math.PI,
      neben = Math.abs(((zum - z.yaw + 540) % 360) - 180);
    assert.ok(drin(p.grenze, ...z.pos), n + ': in the garden');
    for (const h of H) assert.ok(!drin(h.grundriss, ...z.pos), n + ': in no house');
    assert.ok(neben < 30, `${n}: the house is in the picture (${neben})`);
    assert.ok(Math.hypot(m[0] - z.pos[0], m[1] - z.pos[1]) < 30, n + ': near enough');
  }
});

test('without a house one stands where the view is longest; nobody stands in the brook', () => {
  const p = B('hang'),
    S = ortVon(p);
  assert.deepEqual(ersterBlick({ ...p, bestand: p.bestand.filter(d => d.typ !== 'haus') }, S), S.start);
  // no room round the house: a border drawn along its walls
  const h = p.bestand.find(d => d.typ === 'haus');
  assert.deepEqual(ersterBlick({ ...p, grenze: h.grundriss }, S), S.start);
});
