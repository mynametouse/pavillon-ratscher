// „Womit möchtest du anfangen?“ while a garden loads (planer/laden_wahl.js): the same templates as on the shelf, each with its photo and its English words
//   node --test viz3/test/unit/planer_ladewahl.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LADEWAHL } from '../../planer/laden_wahl.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
const wo = p => new URL('../../' + p, import.meta.url),
  EN = JSON.parse(readFileSync(wo('src/grund/sprache/en/klein.json'), 'utf8'));

test('every template that is for every plot, once, under the name it has on the shelf', () => {
  const soll = ENTVORLAGEN.LISTE.filter(V => !V.passt).map(V => [V.id, V.name, V.kurz]);
  assert.deepEqual([...LADEWAHL.LISTE].sort(), soll.sort());
});
test('each has its photo, and its words in English (this page loads klein.json only)', () => {
  for (const [id, name, was] of LADEWAHL.LISTE) {
    assert.ok(existsSync(wo(`planer/beispiele/bilder/v-${id}-tag.webp`)), id);
    assert.ok(EN[name] && EN[was], `${name}: ${was}`);
  }
});
test('on a small plot those come first that need little room; nothing gets lost', () => {
  const gross = LADEWAHL.reihe(900).map(v => v[0]),
    klein = LADEWAHL.reihe(180).map(v => v[0]);
  assert.equal(gross[0], 'naturgarten');
  assert.deepEqual(klein.slice(0, 3), ['modern', 'abendgarten', 'rosengarten']);
  assert.deepEqual([...klein].sort(), [...gross].sort());
});
