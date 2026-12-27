// The plants that are new in the general planner (src/grund/klima/arten_neu.js, arten_mehr.js): complete, in the planner's own form, each with a source, a law category and a verdict.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { ARTENMEHR } from '../../src/grund/klima/arten_mehr.js';
import { PASST } from '../../src/grund/klima/passt.js';
import { RECHT } from '../../src/grund/klima/recht.js';
import { GPSCHEMA } from '../../src/gplan/gplan_schema.js';

const lies = n => JSON.parse(fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url), 'utf8')),
  alt = lies('pflanzen.json'),
  alle = [...alt.arten, ...ARTENNEU.arten, ...ARTENMEHR.arten];

test('the new plants pass the planner’s own check, put behind the 137', () => {
  const db = { ...alt, quellen: { ...alt.quellen, ...ARTENNEU.quellen }, arten: [...alt.arten, ...ARTENNEU.arten] };
  for (const land of ['TH', 'BY', 'HH']) assert.deepEqual(GPSCHEMA.validatePlants(db, RECHT.regeln(land)).errors, [], land);
  assert.ok(ARTENNEU.arten.length >= 60);
});

test('no name twice, and what children should not eat is known for every new one', () => {
  assert.equal(new Set(alle.map(p => p.id)).size, alle.length);
  for (const p of ARTENNEU.arten) {
    const m = ARTENNEU.mehr[p.id];
    assert.ok(m, p.id);
    assert.ok([null, 'leicht', 'giftig', 'stark'].includes(m.giftig), p.id + ' ' + m.giftig);
    if (m.giftig) assert.ok(m.giftig_text.length > 5, p.id);
    assert.ok(m.trocken >= 0 && m.trocken <= 3 && m.hitze >= 0 && m.hitze <= 2, p.id);
  }
});

test('the short entries have all that decides on a place, and a source', () => {
  for (const p of ARTENMEHR.arten) {
    assert.ok(p.name && p.art && p.licht.length && p.boden.art.length && p.boden.ph.length === 2 && p.boden.feuchte.length, p.id);
    assert.ok(Number.isFinite(p.frosthaerte_c) && p.hoehe_m[1] > 0, p.id);
    assert.ok(p.quellen.length && p.quellen.every(q => ARTENMEHR.quellen[q]), p.id);
    assert.ok(RECHT.abstand('HE', p.nachbarrecht), p.id + ' ' + p.nachbarrecht);
  }
});

test('every plant gets a verdict with a sentence', () => {
  const klima = { tmin: -13.4, frostfrei: ['04-22', '10-20'], spaet: '05-08', regen: Array(12).fill(55), sonne: Array(12).fill(4.5), heiss: 8 };
  const L = PASST.liste(alle, { klima, boden: { art: 'lehm', ph: 6.5 }, licht: 'sonne' });
  assert.equal(L.length, alle.length);
  for (const r of L) assert.ok(/[.!]$/.test(r.warum) && !/undefined|null|NaN/.test(r.warum), r.id + ': ' + r.warum);
  assert.equal(L.find(r => r.id === 'rhododendron').passt === 'ja', false, 'the rhododendron wants it sour and not in the full sun');
});
