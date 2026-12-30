// a plot in a colony of allotments (V65, docs/features/kleingarten.md): whole gardens drawn for it keep to the law that holds there – about a third for fruit and vegetables, one hut and no second one,
// no woodland trees. All plots are invented.   node --test viz3/test/unit/entwurf_schreber.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTPFLANZ } from '../../src/entwurf/entwurf_pflanzung.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const kasten = (x, y, b, t) => [[x - b / 2, y - t / 2], [x + b / 2, y - t / 2], [x + b / 2, y + t / 2], [x - b / 2, y + t / 2]]; // prettier-ignore
// a garden b × t metres, the way of the colony in the north; laube: [x, y, b, t], its door in the north
function garten(b, t, laube, feld = { name: 'Am Bach II' }) {
  const s = ENTMUSTER.ort('schrebergarten');
  return {
    ...s,
    boundary: kasten(0, -t / 2, b, t),
    buildings: laube ? [{ key: 'haus', name: 'Laube', foot: kasten(...laube), h: 3 }] : [],
    doors: laube ? [{ key: 'haus', name: 'Laube', x: laube[0], y: laube[1] + laube[3] / 2, ax: laube[0], ay: laube[1] + laube[3] / 2 + 1.3, art: 'terrasse' }] : [], // prettier-ignore
    gate: [b * 0.2, 0],
    lane: [[-30, 1.8], [30, 1.8]], // prettier-ignore
    wege: [],
    trees: [],
    belag: [],
    neigh: [],
    kleingarten: feld,
  };
}
const m2 = s => Math.abs(GBFORM.inhalt(s.boundary)),
  alle = s => {
    const L = ENTWURF.lies(s);
    return ENTVORLAGEN.fuer(L).map(({ K }) => ENTWURF.zeichne(L, K, {})).filter(Boolean); // prettier-ignore
  };
const WALD = /linde|eiche|buche|ahorn|esche|birke|kiefer|erle|weide|walnuss|magnolie|vogelkirsche/i;

test('about a third of an allotment bears fruit and vegetables, whatever the style', () => {
  for (const [name, s] of [
    ['with a hut', garten(13, 23, [3.5, -19, 5, 4.4])],
    ['narrow', garten(9.5, 27, [-2, -21, 4.4, 5])],
    ['without a hut', garten(13, 22, null)],
  ]) {
    const D = alle(s),
      A = D.map(d => ENTPFLANZ.ertrag(d) / m2(s));
    assert.ok(D.length >= 10, `${name}: ${D.length}`);
    assert.ok(Math.min(...A) > 0.2, `${name}: ${D.map((d, i) => d.K.id + ' ' + A[i].toFixed(2)).join(', ')}`);
    assert.ok(A.reduce((x, y) => x + y, 0) / A.length > 0.27, `${name}: ${A.map(v => v.toFixed(2)).join(' ')}`);
    for (const d of D) {
      assert.ok(d.raum.kueche || d.K.raeume, d.K.id);
      // one hut: where one stands, no shed beside it, no sauna, no arbour
      const huetten = (d.bauten || []).filter(b => !/kompost|gewaechs|fruehbeet/.test(b.typ));
      if (s.buildings.length)
        assert.deepEqual(huetten.map(b => b.typ), [], `${name}, ${d.K.id}`); // prettier-ignore
      else assert.ok(huetten.reduce((q, b) => q + (b.w || 0) * (b.d || 0), 0) <= 24, `${name}, ${d.K.id}`);
      assert.deepEqual(
        (d.baeume || []).filter(b => WALD.test(b.name)).map(b => b.name),
        [],
        `${name}, ${d.K.id}`
      );
      assert.ok(
        (d.hecken || []).every(h => h.art === 'beeren' || h.h <= 1.6),
        `${name}, ${d.K.id}`
      );
      assert.ok(![...d.text.warum.map(x => x.satz)].some(x => / vom Haus/.test(x)), d.K.id);
    }
  }
});

test('the usual garden beside a house, and a parcel of one’s own in a colony, are drawn as before', () => {
  const eigen = garten(13, 23, [3.5, -19, 5, 4.4], { name: 'Am Bach II', eigen: true }),
    ohne = { ...garten(13, 23, [3.5, -19, 5, 4.4]), kleingarten: undefined },
    k = d => JSON.stringify([d.flaechen.map(f => [f.id, f.name, Math.round(f.m2)]), (d.baeume || []).map(b => b.id)]);
  const A = alle(eigen).slice(0, 5),
    B = alle(ohne).slice(0, 5);
  assert.deepEqual(A.map(k), B.map(k));
  assert.ok(A.every(d => !d.W.schreber));
});
