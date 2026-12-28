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

test('what belongs to a brook is offered where one runs through the garden or along it, not for a pond', () => {
  const nah = (n, f = p => p) => ortVon(f(B(n))).amBach,
    ohne = p => ({
      ...p,
      bestand: p.bestand.filter(d => d.typ !== 'wasser'),
      umgebung: { ...p.umgebung, wasser: [] },
    }),
    mit = d => p => ({ ...ohne(p), bestand: [...ohne(p).bestand, { typ: 'wasser', id: 'w', ...d }] }),
    um = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]; // prettier-ignore
  assert.equal(nah('hang'), true, 'the brook below the slope');
  assert.equal(nah('hang', ohne), false);
  const [x, y] = B('eben').grenze[0];
  assert.equal(nah('eben', mit({ art: 'teich', umriss: um(x, y, 2) })), false, 'a pond is none');
  assert.equal(nah('eben', mit({ art: 'fluss', umriss: um(x, y, 2) })), true, 'a river drawn by both its banks is one');
  assert.equal(nah('eben', mit({ art: 'graben', linie: [[x - 9, y], [x + 9, y]], breite: 1 })), true); // prettier-ignore
  assert.equal(nah('eben', mit({ art: 'bach', linie: [[x - 9, y - 400], [x + 9, y - 400]], breite: 1 })), false, 'far away'); // prettier-ignore
});

test('without a bank to spring to a thing of the brook has no place of its own; without timber of one’s own there is one price', async () => {
  const { GBUFER } = await import('../../src/gbau/gb_bachufer.js'),
    { GBLISTE } = await import('../../src/gbau/gb_liste.js'),
    T = { ufer: { vorn: 0.4 } },
    S = { alles: 500, eigen: 200 };
  assert.ok(GBUFER.da(), 'the pure module by itself: the bank as it is at the other garden');
  assert.equal(GBLISTE.eigenes(S), true);
  assert.equal(GBLISTE.eigenes({ alles: 200, eigen: 200 }), false, 'the same twice is said once');
  globalThis.window = { STREAM: { D: 0, WT: 0, across: () => 1e5 }, SITE: ortVon(B('eben')) };
  try {
    assert.equal(GBUFER.da(), false);
    assert.equal(GBUFER.ort(T, { w: 2, d: 1 }, 0, 0), null);
    assert.equal(GBLISTE.eigenes(S), false);
    window.SITE = {};
    assert.equal(GBLISTE.eigenes(S), true, 'a garden that does not say has it, as before');
  } finally {
    delete globalThis.window;
  }
});
