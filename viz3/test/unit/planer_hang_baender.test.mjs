// Bands of plants across a slope (entwurf/entwurf_plan.js baender; K.baender in entwurf_vorlagen.js): what a template is about grows there where on level ground its lawn and its beds would lie
import test from 'node:test';
import assert from 'node:assert/strict';
import { FELD } from '../../extra/entwurf/gelaende.mjs';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTVORLAGEN } from '../../src/entwurf/entwurf_vorlagen.js';
const L0 = new Map(),
  lage = ort => L0.get(ort) || L0.set(ort, ENTWURF.lies(FELD[ort](), {})).get(ort),
  zeichne = (ort, id) => {
    const { K } = ENTVORLAGEN.fuer(lage(ort), {}).find(q => q.K.id === id);
    return ENTWURF.zeichne(lage(ort), K, {}, { versuche: 1 });
  },
  hoehe = (L, p) => L.relief.z[L.R.zelle(...L.R.lok(p[0], p[1]))],
  spanne = a => Math.max(...a) - Math.min(...a);

for (const [ort, id, was] of [
  ['hang800-ab25', 'rosengarten', 'rosen'],
  ['hang900-auf30', 'mediterran', 'lavendel'],
  ['hang800-ab45', 'japanisch', 'wolke'],
])
  test(`${id} on ${ort}: bands of ${was} lie across the slope, each at one height`, () => {
    const D = zeichne(ort, id),
      B = D.flaechen.filter(f => f.band);
    assert.ok(B.length, 'no band');
    assert.ok(
      B.some(b => b.pflanzung === was),
      B.map(b => b.pflanzung).join()
    );
    for (const b of B) {
      const z = b.linie.map(p => hoehe(D.L, p));
      assert.ok(spanne(z) < 0.5, `${b.id} climbs ${spanne(z).toFixed(2)} m`);
      assert.ok(GBFORM.laenge(b.linie) > 2.8, 'too short to be seen');
      // it is cut out of the meadow it lies in, and nothing one walks or sits on is planted over
      assert.ok(D.flaechen.some(f => f.art === 'wiese' && (f.loecher || []).includes(b.P)));
      for (const w of D.flaechen.filter(f => f.art === 'weg' && f.linie && f.linie.length > 1))
        for (const p of GBFORM.kurve(w.linie, false, 0.3))
          assert.ok(!GBFORM.drin(b.P, p[0], p[1]), `${b.id} lies on „${w.name}“`);
      for (const f of D.flaechen.filter(f => f.P && /^(platz|terrasse|kueche|hof|wasser)$/.test(f.art)))
        assert.ok(!f.P.some(p => GBFORM.drin(b.P, p[0], p[1])), `${b.id} lies on „${f.name}“`);
    }
  });

test('one walks through between the bands: each leaves a good part of the meadow open beside it', () => {
  const D = zeichne('hang800-ab25', 'rosengarten'),
    { R } = D.L;
  for (const b of D.flaechen.filter(f => f.band)) {
    const w = D.flaechen.find(f => (f.loecher || []).includes(b.P)),
      z = b.linie.reduce((s, p) => s + hoehe(D.L, p), 0) / b.linie.length;
    let offen = 0;
    for (let k = 0; k < R.n; k++)
      if (D.art[k] === w.nr && Math.abs(D.L.relief.z[k] - z) < 0.1 * D.L.relief.steil[k] * 5) offen++;
    assert.ok(offen * R.q * R.q > 1.2, `${b.id} closes the slope`);
  }
});

test('no bands on level ground, nor where the garden is about its meadow', () => {
  assert.equal(zeichne('land3000', 'rosengarten').flaechen.filter(f => f.band).length, 0);
  assert.equal(zeichne('hang800-ab25', 'waldgarten').flaechen.filter(f => f.band).length, 0);
});

// ---------------- what else a template says about its slope ----------------
import { BODEN, nass } from '../../extra/entwurf/gelaende.mjs';
import { motor } from './planer_entwuerfe_hilfe.mjs';
const { ENTWMOTOR } = await motor(),
  dinge = (ort, id) => ENTWMOTOR.idee(zeichne(ort, id), FELD[ort]()).items;

test('a wave of clipped evergreens lies on bark, nothing else grows under it', () => {
  const D = zeichne('hang800-ab45', 'japanisch'),
    b = D.flaechen.find(f => f.band && f.pflanzung === 'wolke');
  assert.ok(D.hecken.some(h => h.art === 'wolke' && h.L === b.linie));
  assert.ok(!D.beete.some(q => q.flaeche === b.id), 'perennials under the wave');
  const [x, y] = GBFORM.mitte(b.P),
    I = dinge('hang800-ab45', 'japanisch').find(q => q.typ === 'beet-frei' && Math.hypot(q.x - x, q.y - y) < 1.5);
  assert.equal(I && I.o.pflanzung, 'leer');
});

test('one water in a garden: where the ground is wet the pond with the jetty goes there, and no second one lies beside it', () => {
  for (const [ort, boden] of [
    ['hang800-ab25', 'nass'],
    ['hang900-auf30', 'moor'],
  ]) {
    // prettier-ignore
    const site = nass({ ...FELD[ort](), ort: { ...FELD[ort]().ort, boden: BODEN[boden] } }),
      L = ENTWURF.lies(site, {}),
      { K } = ENTVORLAGEN.fuer(L, {}).find(q => q.K.id === 'wassergarten'),
      D = ENTWURF.zeichne(L, K, {}, { versuche: 1 }),
      W = D.flaechen.filter(f => !f.bestand && (f.art === 'wasser' || f.ecke === 'teich'));
    assert.deepEqual(W.map(f => f.ecke || f.id), ['teich'], ort); // prettier-ignore
  }
});

test('a modern garden holds its ground with concrete, a Mediterranean one with dry walls of natural stone', () => {
  for (const [id, art] of [
    ['modern', 'beton'],
    ['mediterran', 'trocken'],
  ]) {
    // prettier-ignore
    const I = dinge('hang900-auf30', id),
      E = I.filter(q => q.typ === 'boden-eben' && q.o.rand !== 'boeschung'),
      S = I.filter(q => q.typ === 'boden-stufen' && q.o.mauer);
    assert.ok(E.length && S.length, `${id}: ${E.length} level places with walls, ${S.length} stairs through them`);
    for (const q of [...E, ...S]) assert.equal(q.o.mauer || 'trocken', art, `${id} ${q.typ}`);
  }
});
