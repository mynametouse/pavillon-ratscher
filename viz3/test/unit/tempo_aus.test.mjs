// grund/tempo: a garden that does not ask for it (SITE.tempo) starts as it always did – nothing waits, no kind of tree is put off, three is left as it is
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const kopiere = THREE.Texture.prototype.copy;
globalThis.window = { SITE: {} };
const { NACHHER, TEMPO } = await import('../../src/grund/tempo/an.js');
const { FEIN } = await import('../../src/grund/tempo/fein.js');
const { BAUMSPAET } = await import('../../src/grund/tempo/baum_spaet.js');

test('without the value of the garden it is off', () => assert.equal(TEMPO.an, false));

test('what would come after the first picture runs at once, in its order', () => {
  const L = [];
  NACHHER.dann(() => L.push('a'));
  L.push('b');
  NACHHER.dann(() => L.push('c'));
  assert.deepEqual(L, ['a', 'b', 'c']);
});

test('relief and shine are photos like any other: nothing stands in for them, and three copies textures itself', () => {
  for (const f of ['tex/lawn_nrm.jpg', 'tex/lawn_orm.webp', 'tree/oak_ao_1k.jpg', 'tex/lawn_col.jpg'])
    assert.equal(FEIN.art(f), '');
  assert.equal(THREE.Texture.prototype.copy, kopiere);
});

test('every kind of tree is grown when the garden is built, and nobody is told of later ones', () => {
  const K = { bg: 'boughs', items: [] },
    L = [];
  BAUMSPAET.folge(k => L.push(k));
  assert.equal(
    BAUMSPAET.huelle({ key: 'oakA' }, () => K),
    K
  );
  assert.equal(K.spaeter, undefined);
  assert.deepEqual(L, []);
});
