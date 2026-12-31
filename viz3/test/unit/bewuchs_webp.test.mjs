// the small copies of the sheets of flowers, beds and crops (tools/bewuchs/webp.py): each made from the PNG that lies beside it, and the programs ask for them first
//   node --test viz3/test/unit/bewuchs_webp.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
const wo = p => new URL('../../' + p, import.meta.url),
  ORDNER = [['extra/bewuchs-pflanzen/dist/bewuchs/', 'webp.json', ['acker', 'beete']], ['extra/natur-stauden/dist/bewuchs/', 'webp-blumen.json', ['blumen']]]; // prettier-ignore

test('after a sheet was drawn anew its small copy was made anew: python3 tools/bewuchs/webp.py', () => {
  for (const [o, liste, namen] of ORDNER) {
    const S = JSON.parse(readFileSync(wo(o + liste), 'utf8'));
    assert.deepEqual(Object.keys(S).sort(), namen);
    for (const n of namen)
      assert.equal(
        createHash('sha1')
          .update(readFileSync(wo(o + n + '.png')))
          .digest('hex'),
        S[n],
        n
      );
  }
});
test('a WebP with transparency, of the same size in pixels, a quarter of the weight at most', () => {
  for (const [o, , namen] of ORDNER)
    for (const n of namen) {
      const w = readFileSync(wo(o + n + '.webp')),
        p = readFileSync(wo(o + n + '.png'));
      assert.equal(w.toString('latin1', 0, 4) + w.toString('latin1', 8, 16), 'RIFFWEBPVP8X');
      assert.equal(w[20] & 0x10, 0x10, 'alpha');
      assert.deepEqual([w.readUIntLE(24, 3) + 1, w.readUIntLE(27, 3) + 1], [p.readUInt32BE(16), p.readUInt32BE(20)]);
      assert.ok(statSync(wo(o + n + '.webp')).size < statSync(wo(o + n + '.png')).size / 4, n);
    }
});
test('both programs that draw them ask for the small one first and keep the other as a way out', () => {
  const blume = readFileSync(wo('src/bewuchs/bw_blume.js'), 'utf8'); // (before both a page may name one that is lighter still: window.LEICHT)
  assert.match(blume, /webp = file\.replace\('\.png', '\.webp'\)/);
  assert.match(blume, /return \(await lade\(webp\)\) \|\| lade\(file\);/);
  assert.match(
    readFileSync(wo('src/gbau/gb_karten.js'), 'utf8'),
    /hole\(A\.bild\.replace\('\.png', '\.webp'\)\)\.then\(t => t \|\| hole\(A\.bild\)\)/
  );
});
