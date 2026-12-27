// the little drawings of the earthworks on their cards: a cut through the slope (src/grund/formen/formen_bild.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMENBILD as B } from '../../src/grund/formen/formen_bild.js';
import { ERDE } from '../../src/grund/formen/formen_typen.js';

const typen = ERDE.typen(o => o, 'klein'),
  ids = typen.flatMap(t => [t.id, ...t.karten.map(k => `${t.id}-${k.id}`)]);
test('every card of an earthwork has a drawing of its own', () => {
  assert.ok(ids.length >= 8);
  const L = typen.flatMap(t => t.karten.map(k => B.svg(`${t.id}-${k.id}`)));
  assert.equal(new Set(L).size, L.length);
  for (const id of ids) {
    const s = B.svg(id);
    assert.ok(
      /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 160 96"/.test(s) &&
        s.endsWith('</svg>') &&
        !/NaN|undefined/.test(s),
      id
    );
    assert.ok(s.length < 3200, `${id}: ${s.length}`);
  }
});
test('as a picture of a page it is one address, for anything else there is none', () => {
  assert.ok(B.url('boden-eben-mauer').startsWith('data:image/svg+xml,%3Csvg'));
  assert.equal(B.url('sauna'), '');
  assert.equal(B.url(undefined), '');
});
