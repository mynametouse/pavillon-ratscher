// tools/planer/namen.mjs: a name nobody imported is found before somebody clicks the button that needs it
import test from 'node:test';
import assert from 'node:assert/strict';
import { pruefer, unbekannt } from '../../../tools/planer/namen.mjs';

test('a name another module exports has to be imported', () => {
  const p = pruefer();
  assert.deepEqual(p("export const A = () => IDORT.zu('pinnwand.html');"), [{ name: 'IDORT', zeile: 1 }]);
  assert.deepEqual(p("import { IDORT } from './id_ort.js';\nexport const A = () => IDORT.zu('pinnwand.html');"), []);
});
test('what stands on window is known, and what the file itself asks for first', () => {
  const p = pruefer();
  assert.deepEqual(p('export const A = () => GBAU.on;'), []);
  assert.deepEqual(p('export const A = () => window.irgendwas && irgendwas(1);'), []);
});
test('every module of the planner knows the names it uses', () => {
  const { n, da } = unbekannt();
  assert.ok(n > 150, n);
  assert.deepEqual(da, []);
});
