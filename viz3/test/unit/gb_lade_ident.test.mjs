// garten-laden (A-2026-12-17-007): the plan after a reload must be identical to the plan before it. The random test compares
// GBAU.state.items as text before and after a reload (viz3/test/garten_zufall.py, reload_check); reading back the saved plan keeps only
// id, typ, x, y, az, o (GBLADE – the very mapping gbau/gb_modus.js load() uses), so any other key on an item makes the two plans differ.
// garten-anbau (V20y) set exactly such a key: a terrace just set or dragged got it.frischAnbau, and when the moment was past the code
// wrote false to it instead of taking the flag off. gbau/gb_modus.js loads the whole garden, catalogue and 3D scene and cannot be
// imported in node – this test pins the mapping it uses and the lines that set and clear the flag.
//   node --test viz3/test/unit/gb_lade_ident.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GBLADE } from '../../src/gbau/gb_lade_rein.js';

// a timber deck as it stands in memory (gbau/gb_modus.js): place and options, the wall it leans on (o.an) included
const VOR = { id: 43, typ: 'holzdeck', x: 0.2, y: 6.3, az: 90, o: { w: 4, d: 3, an: 'p:2' } };

test('load keeps exactly the keys that identify and make the item', () => {
  const n = GBLADE.item(VOR);
  assert.deepEqual(Object.keys(n).sort(), [...GBLADE.KEYS].sort());
  assert.equal(n.o.an, 'p:2');
  assert.notEqual(n.o, VOR.o); // a copy – the plan and the item it was read from do not share the options
});

test('a leftover key on one item breaks the identity of the reloaded plan (the cause, seed 101)', () => {
  const it = Object.assign({}, VOR, { frischAnbau: false }); // as the old code left it: the flag was set to false, not gone
  const vor = JSON.stringify([it]); // the plan as it stood before the reload (GBAU.state.items)
  const nach = JSON.stringify(GBLADE.items([it])); // the plan as it stands after the reload
  assert.match(vor, /frischAnbau/); // the plan before the reload carries the key
  assert.doesNotMatch(nach, /frischAnbau/); // the reload drops it – that is the difference
  assert.notEqual(nach, vor);
});

test('a terrace that leaves no trace is identical after the reload (the fix)', () => {
  const it = Object.assign({}, VOR); // what the fixed code leaves: no frischAnbau at all
  assert.equal('frischAnbau' in it, false);
  assert.equal(JSON.stringify(GBLADE.items([it])), JSON.stringify([it]));
});

test('gb_modus.js reads with this mapping and clears the flag without a trace', () => {
  const q = readFileSync(new URL('../../src/gbau/gb_modus.js', import.meta.url), 'utf8');
  assert.match(q, /ST\.items = GBLADE\.items\(T\.items\)/); // load() uses the mapping this test pins
  assert.match(q, /delete it\.frischAnbau/); // the moment it was set or dragged is past – and it may leave no trace
  assert.doesNotMatch(q, /it\.frischAnbau\s*=\s*false/);
});
