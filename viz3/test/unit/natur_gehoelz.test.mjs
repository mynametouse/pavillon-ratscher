// V55: every planned tree and shrub stands as what it is (gplan/gp_gehoelz_rein.js): which shape, leaves and bark each plant of the library has – and that a plant somebody adds later
// gets a sensible one by itself
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GPGEHOELZ } from '../../src/gplan/gp_gehoelz_rein.js';
import { GBBAUMREIN } from '../../src/gbau/gb_baumart_rein.js';
import { GBSUEDFORM } from '../../src/gbau/gb_suedform_rein.js';
import { GPMODEL as M } from '../../src/gplan/gplan_model.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
const P = JSON.parse(
    fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/pflanzen.json', import.meta.url), 'utf8')
  ).arten,
  ALLE = [...P, ...ARTENNEU.arten],
  // (the bed rose is a shrub by its data, but drawn as the rose of the beds: gplan/gplan_3d.js KARTE)
  HOLZ = ALLE.filter(p => /laubbaum|obstbaum|nadelbaum|strauch|kletter/.test(p.darstellung.typ) && p.id !== 'beetrose'),
  { BAU, LOOK, MITTEL } = GBBAUMREIN,
  GARTEN = ['oakA', 'oakB', 'ash', 'aspen', 'birke', 'kirsche', 'weide', 'pine', 'alder']; // garden/baum_arten.js LISTE
const wie = (id, h) => GPGEHOELZ.wie(ALLE.find(p => p.id === id) || { id, darstellung: {} }, h);

test('every tree, shrub and climber of the library is named in the table, and its shape can be grown', () => {
  assert.ok(HOLZ.length >= 105, HOLZ.length);
  for (const p of HOLZ) {
    const n = GPGEHOELZ.name(p),
      L = GPGEHOELZ.wie(p, 5);
    assert.ok(
      Object.hasOwn(GPGEHOELZ.WIE, p.id) || Object.hasOwn(GPGEHOELZ.WIE, p.id.split('-')[0]),
      `${p.id} is not in the table`
    );
    assert.ok(typeof n === 'object' || LOOK[n], `${p.id}: no look ${n}`);
    assert.ok(BAU[L.form] || GBSUEDFORM.FORM[L.form] || GARTEN.includes(L.form), `${p.id}: no shape ${L.form}`);
    assert.ok(!L.bild || MITTEL[L.bild], `${p.id}: no picture ${L.bild}`);
    // (the hedge's shapes show a quarter of a picture of four: with another picture they would show a quarter of a twig)
    assert.ok(!(BAU[L.form] && BAU[L.form].viertel != null && L.bild), `${p.id}: ${L.form} with a whole picture`);
  }
  // … and none of the table is for nobody
  for (const k of Object.keys(GPGEHOELZ.WIE))
    assert.ok(
      HOLZ.some(p => p.id === k || p.id.split('-')[0] === k),
      `${k}: no such plant`
    );
});

test('they look different: some thirty shapes, a currant is no hazel and no lilac; the varieties of a kind are one', () => {
  const F = new Set(HOLZ.map(p => GPGEHOELZ.wie(p, 5).form));
  assert.ok(F.size >= 30, [...F].join(' '));
  const vier = ['johannisbeere-rot', 'hasel', 'flieder', 'himbeere-herbst', 'rhododendron', 'holunder'].map(
    id => wie(id, 1.5).key
  );
  assert.equal(new Set(vier).size, vier.length);
  assert.equal(wie('apfel-rebella', 5).key, wie('apfel-topaz', 5).key);
  assert.equal(wie('johannisbeere-rot', 1).key, wie('jostabeere', 1).key);
});

test('a young tree is the whip from the nursery, a shrub, a conifer and a holly are bushy from the first day', () => {
  for (const p of HOLZ) {
    const h = M.sizeAt(p, 0).h,
      L = GPGEHOELZ.wie(p, h);
    // (a palm has no whip: it begins as a tuft of fronds on the ground)
    if (GPGEHOELZ.WIE[p.id]?.klein) assert.equal(L.form, GPGEHOELZ.WIE[p.id].klein[0], p.id);
    else if (/laubbaum|obstbaum/.test(p.darstellung.typ) && M.isTree(p) && h < GPGEHOELZ.JUNG)
      assert.equal(L.form, 'jung', p.id);
    else assert.notEqual(L.form, 'jung', p.id);
  }
  assert.equal(wie('apfel-rebella', 6).form, 'apfel');
  assert.equal(wie('stechpalme', 0.5).form, 'dicht');
  assert.equal(wie('walnuss-nr26', 1.5).bild, 'laub_esche'); // its own leaves
});

test('a plant nobody has named: by its first word, by its data, by its habit', () => {
  assert.equal(GPGEHOELZ.name({ id: 'apfel-boskoop', darstellung: { typ: 'obstbaum' } }), 'apple');
  assert.equal(GPGEHOELZ.name({ id: 'schwarzkiefer', gehoelz: 'kiefer', darstellung: { typ: 'nadelbaum' } }), 'kiefer');
  for (const [id, d] of [
    ['a1', { typ: 'laubbaum', krone: 'saeule' }],
    ['a2', { typ: 'laubbaum' }],
    ['a3', { typ: 'nadelbaum' }],
    ['a4', { typ: 'strauch', krone: 'buschig' }],
    ['a5', { typ: 'strauch', krone: 'ueberhaengend' }],
    ['a6', { typ: 'kletter' }],
    ['a7', { typ: 'obstbaum' }],
  ]) {
    const L = GPGEHOELZ.wie({ id, darstellung: d }, 5);
    assert.ok(BAU[L.form] || GARTEN.includes(L.form), `${id}: ${L.form}`);
    assert.match(L.laub, /^#[0-9a-f]{6}$/i);
  }
});
