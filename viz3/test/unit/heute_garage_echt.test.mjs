// natur-haus2: today's garage in a draft (heute_garage.test.mjs) once more, with the garden at its real place as everybody sees it (?lage=echt)
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.SUCHE = '?lage=echt';
await import('./heute_garage.test.mjs');
test('… and it was: the garden turned to its real place', () => assert.ok(window.LAGE.an && window.LAGE.PHI !== 0));
