// The pictures on the planner's cards (viz3/planer/beispiele/bilder/, taken by tools/planer/bilder.py in the three invented gardens): every template, every corner
// and the few single things of viz3/planer/naht_bilder.py EIGEN have their own, small enough, and none is left over from one that is no longer there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';

const DIR = new URL('../../planer/beispiele/bilder/', import.meta.url),
  da = fs.existsSync(DIR) ? fs.readdirSync(DIR) : [],
  dinge = JSON.parse(
    execFileSync('python3', ['-c', 'import json, naht_bilder; print(json.dumps(naht_bilder.EIGEN))'], {
      cwd: fileURLToPath(new URL('../../planer/', import.meta.url)),
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    })
  ),
  soll = [
    ...ENTVORLAGEN.LISTE.flatMap(v => [`v-${v.id}-tag`, `v-${v.id}-abend`]),
    ...GBSZENEN.LISTE.flatMap(z => [`ecke-${z.id}-tag`, `ecke-${z.id}-abend`]),
    ...dinge.map(k => `ding-${k}`),
  ];

test('every template and every corner has its pictures', () => {
  assert.ok(soll.length >= 70, `${soll.length} pictures`);
  assert.deepEqual(
    soll.filter(n => !da.includes(n + '.webp')),
    []
  );
});

test('no picture without a card', () => {
  assert.deepEqual(
    da.filter(f => !soll.includes(f.replace(/\.webp$/, ''))),
    []
  );
});

test('small: 480 × 288, at most 40 kB each, 4 MB in all', () => {
  let summe = 0;
  for (const f of da) {
    const b = fs.readFileSync(new URL(f, DIR));
    summe += b.length;
    assert.ok(b.length > 3000 && b.length <= 40000, `${f}: ${b.length} bytes`);
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16), 'RIFFWEBPVP8 ', f);
    // (a lossy WebP: width and height stand in its first frame, 14 bits each)
    assert.deepEqual([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], [480, 288], f);
  }
  assert.ok(summe <= 4e6, `${summe} bytes`);
});
