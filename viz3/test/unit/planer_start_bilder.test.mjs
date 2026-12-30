// The first page (…/planer/): its pictures (taken by tools/planer/startbilder.py) and the typefaces of all pages (planer/schrift).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const PLANER = new URL('../../planer/', import.meta.url),
  lies = p => fs.readFileSync(new URL(p, PLANER)),
  text = p => lies(p).toString('utf8'),
  GAERTEN = fs.readFileSync(new URL('../../src/grund/ablage/gaerten.js', import.meta.url), 'utf8');
// width and height out of the head of a WebP file (lossy, lossless, extended)
const groesse = b => {
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP');
  const art = b.toString('latin1', 12, 16);
  if (art === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (art === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  const n = b.readUInt32LE(21);
  return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1];
};

test('the garden by day and in the evening, and one picture for each example: there, in their size, small enough for a slow line', () => {
  const beispiele = [...GAERTEN.match(/BEISPIELE = \(\) => \[([\s\S]*?)\];/)[1].matchAll(/\['([a-z-]+)'/g)].map(
    m => m[1]
  );
  assert.deepEqual([...beispiele].sort(), ['eben', 'hang', 'l-form', 'schrebergarten']);
  const soll = {
    'garten-tag': [1600, 760, 330],
    'garten-abend': [1600, 760, 330],
    ...Object.fromEntries(beispiele.map(b => [b, [720, 450, 90]])),
  };
  assert.deepEqual(fs.readdirSync(new URL('beispiele/start/', PLANER)).sort(), Object.keys(soll).map(n => n + '.webp').sort()); // prettier-ignore
  for (const [n, [b, h, kB]] of Object.entries(soll)) {
    const f = lies(`beispiele/start/${n}.webp`);
    assert.deepEqual(groesse(f), [b, h], n);
    assert.ok(f.length < kB * 1024, `${n}: ${Math.round(f.length / 1024)} kB`);
    assert.ok(!/EXIF|XMP |ICCP/.test(f.toString('latin1', 12, 200)), `${n}: nothing but the picture`);
  }
});

test('the typefaces lie beside the pages: every file is named and there, with its licence, and no page asks a font service', () => {
  const css = text('schrift/schrift.css'),
    genannt = [...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]);
  assert.ok(genannt.length >= 6 && genannt.every(f => /^[a-z0-9-]+\.woff2$/.test(f)), genannt.join());
  assert.deepEqual(
    [...genannt].sort(),
    fs.readdirSync(new URL('schrift/', PLANER)).filter(f => f.endsWith('.woff2')).sort() // prettier-ignore
  );
  for (const f of genannt) assert.equal(lies('schrift/' + f).toString('latin1', 0, 4), 'wOF2', f);
  assert.match(text('schrift/LIZENZ.txt'), /SIL OPEN FONT LICENSE/i);
  for (const s of ['index.html', 'neu.html']) {
    assert.match(text(s), /href="schrift\/schrift\.css"/, s);
    assert.doesNotMatch(text(s), /fonts\.(googleapis|gstatic)\.com/, s);
  }
});
