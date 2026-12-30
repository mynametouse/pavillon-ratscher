// V60: the way of the garden onto the phone (gg/gg_handylink.js): the code in the window is the one that was read back when it was made (30.12.2026, jsQR 1.4.0: the address of the page),
// and it stands in the module as it was: three corners, the quiet edge, no field out of its place.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const s = fs.readFileSync(new URL('../../src/gg/gg_handylink.js', import.meta.url), 'utf8'),
  n = +s.match(/FELDER = (\d+)/)[1],
  p = s.match(/CODE =\s*'([^']+)'/)[1];
test('the code on the window says the address of the page', () => {
  const M = new Uint8Array(n * n);
  let lang = 0;
  for (const [ganz, x, y, w, z] of p.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)) {
    lang += ganz.length;
    assert.equal(w, z);
    assert.ok(+x + +w <= n && +y < n);
    for (let i = 0; i < +w; i++) M[+y * n + +x + i] = 1;
  }
  assert.equal(lang, p.length, 'nothing else in the path');
  // the three corners a camera looks for: a ring of seven, a ring of five without, a block of three
  for (const [X, Y] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ])
    // prettier-ignore
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const r = Math.max(Math.abs(x - 3), Math.abs(y - 3));
        assert.equal(M[(Y + y) * n + X + x], r === 3 || r <= 1 ? 1 : 0, X + x + ',' + (Y + y));
      }
  assert.equal(createHash('sha256').update(Buffer.from(M)).digest('hex').slice(0, 16), 'ca296a825ca3efbe');
  assert.match(s, /LIVE = 'https:\/\/mynametouse\.github\.io\/pavillon-ratscher\/'/);
  assert.match(s, /viewBox="-3 -3/, 'white round it');
});
