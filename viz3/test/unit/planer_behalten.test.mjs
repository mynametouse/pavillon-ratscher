// planer/ladegewicht: builds that were there a moment ago are kept for a while (gbau/gb_behalten.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBBEHALTEN } from '../../src/gbau/gb_behalten.js';

const bau = (name, mb = 0) => ({
  name,
  parts: [{ u: { pos: new Float32Array((mb * 1e6) / 4) } }, { liste: [{ x: 1 }] }],
});

test('a build comes back once, the last one of its kind first', () => {
  const K = GBBEHALTEN.neu(10),
    a = bau('a'),
    b = bau('b');
  K.leg('beet|{}', a);
  K.leg('beet|{}', b);
  assert.equal(K.nimm('hecke|{}'), undefined);
  assert.equal(K.nimm('beet|{}'), b);
  assert.equal(K.nimm('beet|{}'), a);
  assert.equal(K.nimm('beet|{}'), undefined);
  assert.deepEqual(K.stand, { n: 0, mb: 0 });
});

test('only so many megabytes: the oldest goes first', () => {
  const K = GBBEHALTEN.neu(10);
  for (let i = 0; i < 5; i++) K.leg('k' + i, bau('b' + i, 3));
  assert.equal(K.stand.n, 3);
  assert.ok(K.stand.mb <= 10, String(K.stand.mb));
  assert.equal(K.nimm('k1'), undefined);
  assert.equal(K.nimm('k4').name, 'b4');
  K.leg('gross', bau('gross', 11)); // (too large for all of it: the others stay)
  assert.equal(K.nimm('gross'), undefined);
  assert.equal(K.nimm('k2').name, 'b2');
});

test('a number weighs eight bytes, a plant about a hundred: two whole gardens fit', () => {
  const K = GBBEHALTEN.neu(10);
  K.leg('beet|{}', { parts: [{ t: 'netz', pos: new Array(1e6).fill(0) }] });
  assert.equal(K.stand.mb, 8);
  K.leg('wiese|{}', { parts: [{ t: 'halme', liste: new Array(1e4).fill({ art: 'a', x: 1, y: 2 }) }] });
  assert.deepEqual(K.stand, { n: 2, mb: 9 });
});

test('no room, nothing kept: on a phone', () => {
  const K = GBBEHALTEN.neu(0);
  K.leg('beet|{}', bau('a'));
  assert.equal(K.nimm('beet|{}'), undefined);
});

test('a loose thing and what stands at the brook are not kept: they ask for more than their options', () => {
  const K = GBBEHALTEN.neu(10);
  for (const k of ['ding|{}', 'uferkies|{}']) {
    K.leg(k, bau('a'));
    assert.equal(K.nimm(k), undefined, k);
  }
  K.leg('beet|{}', null); // (a type this page does not know has no build)
  assert.equal(K.stand.n, 0);
});
