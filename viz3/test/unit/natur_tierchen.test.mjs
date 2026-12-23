// natur-tierchen: who lives in the garden, when and why (viz3/src/tiere/garten_tierchen_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GTREIN as R } from '../../src/tiere/garten_tierchen_rein.js';

const MAI_ABEND = { el: -6, vor: false, m: 4, doy: 135, temp: 14, regen: 0, nass: 0, wolken: 0.2, wind: 1 },
  JULI_MITTAG = { el: 55, vor: false, m: 6, doy: 190, temp: 26, regen: 0, nass: 0, wolken: 0.1, wind: 1 },
  DEZ_MITTAG = { el: 15, vor: false, m: 11, doy: 356, temp: 1, regen: 0, nass: 0.2, wolken: 0.6, wind: 2 },
  OKT_MORGEN = { el: 12, vor: true, m: 9, doy: 285, temp: 9, regen: 0, nass: 0.3, wolken: 0.4, wind: 1 };
const ids = (l, G) => R.wer(l, G).map(q => q.id);

test('the hedgehog: from dusk, not by day, asleep in winter, more surely with a hedge and a heap of leaves', () => {
  assert.ok(R.aktiv('igel', MAI_ABEND) > 0.8);
  assert.equal(R.aktiv('igel', JULI_MITTAG), 0);
  assert.equal(R.aktiv('igel', { ...DEZ_MITTAG, el: -20 }), 0);
  const ohne = R.lohnt('igel', {}),
    mit = R.lohnt('igel', R.merkmale([{ typ: 'hecke' }, { typ: 'laubhaufen' }]));
  assert.ok(mit > ohne * 3, `${ohne} → ${mit}`);
});
test('frogs and newts: a pond brings them; croaking frogs and newts never come without one', () => {
  const T = R.merkmale([{ typ: 'teich-rund' }]);
  assert.ok(!ids(MAI_ABEND, {}).includes('teichfrosch') && !ids(MAI_ABEND, {}).includes('molch'));
  assert.ok(ids(MAI_ABEND, T).includes('teichfrosch') && ids(MAI_ABEND, T).includes('molch'));
  assert.ok(R.lohnt('frosch', T) > R.lohnt('frosch', {}));
});
test('snails after rain only; the lizard in the sun only, on stones', () => {
  assert.equal(R.aktiv('schnecke', JULI_MITTAG), 0);
  assert.ok(R.aktiv('schnecke', { ...MAI_ABEND, nass: 0.8, regen: 0.3 }) > 0.7);
  assert.ok(R.aktiv('eidechse', JULI_MITTAG) > 0.9);
  assert.equal(R.aktiv('eidechse', { ...JULI_MITTAG, wolken: 1 }), 0);
  assert.ok(R.lohnt('eidechse', R.merkmale([{ typ: 'trockenmauer' }])) > 5 * R.lohnt('eidechse', {}));
});
test('winter: robin, blackbird, tits, squirrel, dipper and cat are there, frogs, wagtail and bat are not', () => {
  const D = ids(DEZ_MITTAG, {});
  for (const id of ['rotkehlchen', 'amsel', 'kohlmeise', 'blaumeise', 'eichhoernchen', 'wasseramsel', 'katze']) assert.ok(D.includes(id), id);
  for (const id of ['frosch', 'bachstelze', 'igel', 'eidechse', 'schnecke', 'molch']) assert.ok(!D.includes(id), id);
  assert.ok(!ids({ ...DEZ_MITTAG, el: -8 }, {}).includes('fledermaus'));
});
test('at every hour of every month somebody is about, and every species has its time', () => {
  const da = new Set(),
    G = R.merkmale([{ typ: 'teich' }, { typ: 'hecke' }, { typ: 'trockenmauer' }, { typ: 'kompost' }]);
  for (let m = 0; m < 12; m++)
    for (const el of [-25, -5, 3, 20, 45])
      for (const nass of [0, 1])
        for (const temp of [[-1, 3], [5, 12], [12, 22]][m < 2 || m > 10 ? 0 : m < 4 || m > 8 ? 1 : 2]) {
          const L = R.wer({ el, m, doy: m * 30 + 15, temp, nass, regen: 0, wolken: 0.2, wind: 1 }, G);
          assert.ok(L.length >= 1, `${m} ${el}`);
          L.forEach(q => da.add(q.id));
        }
  assert.deepEqual(Object.keys(R.A).filter(id => !da.has(id)), []);
});
test('what a thing offers: known by its type, a shed (Laube) is no heap of leaves, a loose thing by its own name', () => {
  assert.deepEqual(R.zieht('laube'), ['haus']);
  assert.ok(R.zieht('laubhaufen').includes('laub'));
  assert.deepEqual(R.zieht('hecke-frei'), ['hecke']);
  assert.ok(R.zieht('beet-frei', { pflanzung: 'steingarten' }).includes('stein'));
  assert.ok(R.zieht('ding', { moebel: [{ d: 'vogeltraenke' }] }).includes('futter'));
});
test('the line in the plan names whom it brings and what still helps; nothing for a sauna', () => {
  const Z = R.zeile('hecke', R.merkmale([{ typ: 'hecke' }]));
  assert.match(Z.text, /Igel/);
  assert.match(Z.text, /noch lieber mit einem (Laubhaufen|Igelhaus)/);
  assert.equal(R.zeile('sauna', {}), null);
  assert.match(R.zeile('teich', { teich: 1 }).text, /frosch/);
});
test('every species: complete profile, a source, numbers in range whatever the weather says', () => {
  for (const [id, a] of Object.entries(R.A)) {
    for (const k of ['name', 'latin', 'size', 'wann', 'wo', 'nahrung', 'spuren', 'rolle', 'schutz']) assert.ok(a[k] && a[k].length > 3, id + ' ' + k);
    assert.match(a.sources[0][1], /^https:/);
    for (const l of [{}, { temp: NaN }, { el: 90, temp: 40, regen: 50 }, { el: -60, temp: -20 }]) {
      const v = R.aktiv(id, l);
      assert.ok(v >= 0 && v <= 1, id);
    }
    assert.ok(R.lohnt(id, { hecke: 9, teich: 9, stein: 9, laub: 9 }) <= 1);
  }
});
