// Unit test of the door-leaf batching decision (viz3/src/gbau/gb_buendel.js, tuerDarf) without a browser: the module
// itself needs a browser (three.js, the scene) - the pure function is taken out of its source (as in piper.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(path.join(HERE, '..', '..', 'src', 'gbau', 'gb_buendel.js'), 'utf8');
function extract(name) {
  const i = SRC.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name + ' in gb_buendel.js');
  let d = 0,
    j = SRC.indexOf('{', i);
  for (let k = j; k < SRC.length; k++) {
    if (SRC[k] === '{') d++;
    else if (SRC[k] === '}' && --d === 0) return new Function('return ' + SRC.slice(i, k + 1))();
  }
  throw new Error('no end of ' + name);
}
const tuerDarf = extract('tuerDarf');

test('closed, not chosen, not dragged, a planned thing: in the batch', () => {
  assert.equal(tuerDarf(0, 0, false, false, true), true);
});
test('a hair open (angle 0.001): on its own', () => {
  assert.equal(tuerDarf(0.001, 1, false, false, true), false);
});
test('just opening (target 1, still 0): on its own', () => {
  assert.equal(tuerDarf(0, 1, false, false, true), false);
});
test('fully open: on its own', () => {
  assert.equal(tuerDarf(1, 1, false, false, true), false);
});
test('closing, not at zero yet: on its own', () => {
  assert.equal(tuerDarf(0.5, 0, false, false, true), false);
});
test('just closed (0, 0): back in the batch', () => {
  assert.equal(tuerDarf(0, 0, false, false, true), true);
});
test('its house is chosen: on its own', () => {
  assert.equal(tuerDarf(0, 0, true, false, true), false);
});
test('its house is dragged: on its own', () => {
  assert.equal(tuerDarf(0, 0, false, true, true), false);
});
test('not a planned thing (a house of today): never in the batch', () => {
  assert.equal(tuerDarf(0, 0, false, false, false), false);
});
test('open and chosen and dragged: on its own', () => {
  assert.equal(tuerDarf(0.3, 1, true, true, true), false);
});
