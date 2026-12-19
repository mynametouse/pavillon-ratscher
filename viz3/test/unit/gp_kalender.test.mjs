// Unit tests of the garden calendar (gplan/gp_kalender.js) without a browser: from the plant data to the month's tasks – plant,
// care, harvest, frost protection. Test data: hand-made plants (not real values). Run: node --test (tools/check.sh does it)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GPKALENDER as K } from '../../src/gplan/gp_kalender.js';

const apfel = {
  name: 'Apfel',
  sorte: 'Topaz',
  schicht: 'baum',
  form: 'halbstamm',
  frosthaerte_c: -25,
  pflanzzeit: [10, 4],
  pflege: 'Im Winter auslichten; von Mehltau weiße Triebspitzen gleich abschneiden. Früchte im Juni ausdünnen.',
  ernte: { monate: [10, 10], text: 'Im Oktober, lagerfähig bis März' },
};
const tomate = {
  name: 'Tomate',
  form: 'einjaehrig',
  frosthaerte_c: 0,
  pflanzzeit: [5, 6],
  pflege: 'An Stäben ziehen, Seitentriebe ausbrechen, nur am Boden gießen.',
  ernte: { monate: [7, 10], text: 'Früchte ab Ende Juli bis zum ersten Frost' },
};
const rosmarin = { name: 'Rosmarin', frosthaerte_c: -8, pflege: '' };
const bluet = {
  name: 'Beispielstrauch',
  pflege: 'Nach der Blüte die Triebe einkürzen. Nach der Ernte die Ranken auslichten.',
  bluete: { monate: [5, 6] },
  ernte: { monate: [8, 9] },
};
const maulbeere = { name: 'Maulbeere', pflege: 'Junge Bäume in den ersten Wintern am Stamm schützen.' };
const maibeere = { name: 'Maibeere', pflege: 'Zwei Sorten nah beieinander pflanzen – der Befruchter ist eine zweite Maibeere.' };
const EIN = [{ p: apfel, planted: true, age: 99 }, { p: tomate, planted: true, age: 99 }];

test('pflanzen: only what is not planted yet, in its planting time (over the year turn)', () => {
  const r5 = K.monat([{ p: apfel, planted: false, age: null }, { p: tomate, planted: false, age: null }], 5);
  assert.deepEqual(r5.pflanzen, [{ name: 'Tomate', n: 1, text: 'Pflanzzeit Mai–Juni' }]);
  const r10 = K.monat([{ p: apfel, planted: false, age: null }], 10);
  assert.deepEqual(r10.pflanzen, [{ name: 'Apfel ‚Topaz‘', n: 1, text: 'Pflanzzeit Oktober–April' }]);
  assert.equal(K.monat([{ p: apfel, planted: true, age: 99 }], 10).pflanzen.length, 0, 'planted is not to plant');
});

test('pflegen: only the sentences that name a time, verbatim; without a time they drop out', () => {
  const r2 = K.monat(EIN, 2);
  assert.deepEqual(r2.pflegen, [{ name: 'Apfel ‚Topaz‘', n: 1, text: 'Im Winter auslichten; von Mehltau weiße Triebspitzen gleich abschneiden.' }]);
  assert.deepEqual(K.monat(EIN, 6).pflegen.map(z => z.text), ['Früchte im Juni ausdünnen.']);
  for (let m = 1; m <= 12; m++) assert.ok(!K.monat(EIN, m).pflegen.some(z => z.name === 'Tomate'), 'm=' + m);
});

test('ernten: only planted, old enough (bearingAge) and in its months', () => {
  assert.deepEqual(K.monat([{ p: apfel, planted: true, age: 1 }, { p: tomate, planted: true, age: 99 }], 10).ernten, [
    { name: 'Tomate', n: 1, text: 'Früchte ab Ende Juli bis zum ersten Frost' },
  ]);
  assert.deepEqual(K.monat([{ p: apfel, planted: true, age: 4 }], 10).ernten, [{ name: 'Apfel ‚Topaz‘', n: 1, text: 'Im Oktober, lagerfähig bis März' }]);
  assert.equal(K.monat([{ p: apfel, planted: false, age: 99 }], 10).ernten.length, 0, 'not planted');
  assert.equal(K.monat([{ p: tomate, planted: true, age: null }], 10).ernten.length, 0, 'no age');
});

test('schuetzen: only October and November, perennials with frost hardiness above -15', () => {
  const R = { name: 'Rosmarin', n: 1, text: 'hält nur −8 °C aus' };
  for (const m of [10, 11]) assert.deepEqual(K.monat(EIN.concat([{ p: rosmarin, planted: true, age: 99 }]), m).schuetzen, [R]);
  for (const m of [1, 9, 12]) assert.equal(K.monat(EIN.concat([{ p: rosmarin, planted: true, age: 99 }]), m).schuetzen.length, 0);
  assert.equal(K.monat(EIN, 10).schuetzen.length, 0, 'einjaehrig and -25 °C are out');
});

test('nach der Blüte / nach der Ernte: the month after the end of that time', () => {
  const ein = [{ p: bluet, planted: true, age: 99 }];
  assert.deepEqual(K.monat(ein, 7).pflegen.map(z => z.text), ['Nach der Blüte die Triebe einkürzen.']);
  assert.deepEqual(K.monat(ein, 10).pflegen.map(z => z.text), ['Nach der Ernte die Ranken auslichten.']);
  assert.equal(K.monat(ein, 6).pflegen.length, 0);
});

test('time words count at word start: Winters yes, Maibeere no', () => {
  const ein = [{ p: maulbeere, planted: true, age: 99 }, { p: maibeere, planted: true, age: 99 }];
  assert.deepEqual(K.monat(ein, 12).pflegen.map(z => z.name), ['Maulbeere']);
  for (let m = 1; m <= 12; m++) assert.ok(!K.monat(ein, m).pflegen.some(z => z.name === 'Maibeere'), 'm=' + m);
});

test('sMonate: the months a sentence names', () => {
  const P = { bluete: { monate: [4, 5] }, ernte: { monate: [7, 8] } };
  assert.deepEqual(K.sMonate('Ab Mitte Mai säen.', P), [5]);
  assert.deepEqual(K.sMonate('Im Winter auslichten.', P), [12, 1, 2]);
  assert.deepEqual(K.sMonate('Im Frühling und im Herbst düngen.', P), [3, 4, 5, 9, 10, 11]);
  assert.deepEqual(K.sMonate('Nach der Blüte schneiden.', P), [6]);
  assert.deepEqual(K.sMonate('Nach der Ernte kürzen.', P), [9]);
  assert.deepEqual(K.sMonate('Der Befruchter ist eine zweite Maibeere.', P), []);
});

test('guards: out-of-range months and empty input give empty lists', () => {
  const E = { pflanzen: [], pflegen: [], ernten: [], schuetzen: [] };
  for (const m of [0, 13, null]) assert.deepEqual(K.monat(EIN, m), E, 'm=' + m);
  assert.deepEqual(K.monat(null, 5), E);
  assert.deepEqual(K.monat([null, undefined, {}], 5), E);
});

test('the same variety is counted', () => {
  const ein = [{ p: apfel, planted: true, age: 99 }, { p: { ...apfel }, planted: true, age: 99 }, { p: rosmarin, planted: true, age: 99 }];
  assert.deepEqual(K.monat(ein, 2).pflegen, [{ name: 'Apfel ‚Topaz‘', n: 2, text: 'Im Winter auslichten; von Mehltau weiße Triebspitzen gleich abschneiden.' }]);
});

// Gegenprüfung A-2026-12-12-008: the docs claim a number of plants with a time-named care sentence;
// that number must match what the final rule really yields on the real plant database (months, seasons,
// "nach der Blüte/Ernte" – the month after that time).
test('docs: the claimed number of plants with a time-named care sentence matches the real data', () => {
  const HERE = path.dirname(fileURLToPath(import.meta.url));
  const pflanzen = JSON.parse(fs.readFileSync(path.join(HERE, '../../extra/pflanzen/dist/gartenplaner/pflanzen.json'), 'utf8'));
  const mitZeit = new Set();
  for (const a of pflanzen.arten) {
    const ein = [{ p: a, planted: false, age: null }];
    for (let m = 1; m <= 12; m++) if (K.pflegen(ein, m).length) { mitZeit.add(a.id); break; }
  }
  const docs = fs.readFileSync(path.join(HERE, '../../../docs/features/garten-kalender.md'), 'utf8');
  const mm = docs.match(/davon (\d+) mit Pflege-Sätzen/);
  assert.ok(mm, 'docs: "davon N mit Pflege-Sätzen" not found');
  assert.equal(parseInt(mm[1], 10), mitZeit.size, 'docs claim ' + mm[1] + ', real ' + mitZeit.size);
});
