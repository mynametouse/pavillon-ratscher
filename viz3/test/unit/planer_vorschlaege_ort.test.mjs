// what the tools of the garden propose suits the place (gp_bluete.js, gp_waldgarten_luecken.js, gp_kalender.js ask STANDORT, src/grund/klima/standort.js); where nobody knows
// the place – the first garden – it is the loam and the winters of that one, as before (natur_ernte_bluete.test.mjs, gp_waldgarten.test.mjs, gp_kalender.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
import { GPBLUETE as B } from '../../src/gplan/gp_bluete.js';
import { GPKALENDER as K } from '../../src/gplan/gp_kalender.js';
import { GPWALDLUECKEN as W } from '../../src/gplan/gp_waldgarten_luecken.js';
import { GPMODEL as M } from '../../src/gplan/gplan_model.js';

const hier = n => new URL(n, import.meta.url),
  lies = u => JSON.parse(fs.readFileSync(hier(u), 'utf8')),
  dist = n => lies('../../extra/pflanzen/dist/gartenplaner/' + n),
  pflanzen = dist('pflanzen.json');
pflanzen.arten = [...pflanzen.arten, ...ARTENNEU.arten];
const db = M.index({ pflanzen, regeln: dist('regeln.json'), gilden: dist('gilden.json') }),
  art = id => db.byId.get(id),
  SAND = lies('../../planer/beispiele/eben.json'),
  LEHM = lies('../../planer/beispiele/l-form.json');
const in_ = (paket, f) => {
  globalThis.GRUNDSTUECK = structuredClone(paket);
  globalThis.window = { STANDORT };
  try {
    return f();
  } finally {
    delete globalThis.GRUNDSTUECK;
    delete globalThis.window;
  }
};
const namen = urteil => [3, 4, 5, 6, 7, 8, 9, 10].map(m => B.vorschlaege(db, [], m, 3, urteil).map(v => v.p.id));

test('what fills a gap in the year suits the ground: on sand something else than on loam', () => {
  const sand = in_(SAND, () => namen(STANDORT.urteil)),
    lehm = in_(LEHM, () => namen(STANDORT.urteil));
  assert.ok(sand.every(L => L.length >= 1) && lehm.every(L => L.length >= 1), JSON.stringify([sand, lehm]));
  assert.notDeepEqual(sand, lehm);
  in_(SAND, () => sand.flat().forEach(id => assert.notEqual(STANDORT.urteil(art(id)).passt, 'nein', id)));
  in_(LEHM, () => lehm.flat().forEach(id => assert.notEqual(STANDORT.urteil(art(id)).passt, 'nein', id)));
  // (what only just suits says why)
  in_(SAND, () => {
    for (const v of B.vorschlaege(db, [], 6, 12, STANDORT.urteil)) if (STANDORT.urteil(v.p).passt === 'knapp') assert.ok(v.text.length > 12, v.p.id + ': ' + v.text); // prettier-ignore
  });
});
test('the woodland garden asks the ground of the place, not that of another garden', () => {
  const wert = () => Object.fromEntries(db.list.map(p => [p.id, W.taugt(p)])),
    ohne = wert(),
    sand = in_(SAND, wert),
    kalk = in_(LEHM, wert);
  // (sand: what wants a heavier soil steps back; loam with pH 7.4: a rhododendron does not come at all)
  assert.deepEqual([ohne.bergahorn, sand.bergahorn, kalk.bergahorn], [1, 0.4, 1]);
  assert.ok(ohne.rhododendron > 0);
  assert.equal(kalk.rhododendron, 0);
  assert.equal(sand.straussenfarn, 0.4); // (it wants constant moisture: the table of the first garden does not say so, standort.js ALTE)
  in_(SAND, () => db.list.forEach(p => assert.equal(sand[p.id], { ja: 1, knapp: 0.4, nein: 0 }[STANDORT.urteil(p).passt], p.id))); // prettier-ignore
});
test('fleece before the winter is for plants that this winter is too cold for', () => {
  const p = { ...art('salbei'), frosthaerte_c: -17 },
    L = () => K.schuetzen([{ p }], 11).length;
  assert.equal(L(), 0); // (nobody knows the place: −15 °C, as before)
  assert.equal(in_({ ...SAND, klima: { zone: '7b', tmin: -12 } }, L), 0);
  assert.equal(in_({ ...SAND, klima: { zone: '5b', tmin: -24 } }, L), 1);
  p.frosthaerte_c = -13;
  assert.equal(L(), 1);
  assert.equal(in_({ ...SAND, klima: { zone: '8a', tmin: -10 } }, L), 0);
});
