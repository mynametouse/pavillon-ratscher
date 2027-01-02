// planer: the grass where the summers are dry (src/grund/klima/sueden.js), and the far land where the German map ends (src/grund/ferne/ferne_daten.js). docs/planer/karte.md, „Sizilien“
//   node --no-warnings --test viz3/test/unit/planer_sueden.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUBREIN } from '../../src/garden/laub_jahr_rein.js';
import { BAUBAUMREIN } from '../../src/grund/bau/bau_baum_rein.js';
import { FERNEDATEN } from '../../src/grund/ferne/ferne_daten.js';
import { FERNEREIN } from '../../src/grund/ferne/ferne_rein.js';
import { SUEDEN } from '../../src/grund/klima/sueden.js';
const REGEN = { palermo: [61, 65, 64, 55, 43, 18, 5, 20, 58, 80, 64, 62], magdeburg: [32, 26, 36, 32, 48, 55, 60, 54, 40, 33, 40, 36], mailand: [60, 62, 80, 95, 105, 75, 65, 85, 80, 110, 95, 60] }, // prettier-ignore
  ort = (land, lat, hoehe, regen) => ({ ort: { land, lat, lon: 13, hoehe }, ...(regen && { klima: { regen } }) }),
  MEER = ort('IT', 38.1, 10, REGEN.palermo),
  BERG = ort('IT', 37.8, 1000, REGEN.palermo),
  DE = ort('DE', 52.1, 50, REGEN.magdeburg);

test('dry summers: by the rain, without it by the place; nowhere in Germany', () => {
  assert.deepEqual([MEER, BERG, ort('IT', 37.5, 0), ort('IT', 45.5, 120, REGEN.mailand), ort('IT', 45.5, 120), DE, ort('DE', 48, 500), {}, null].map(P => SUEDEN.hier(P)), [true, true, true, false, false, false, false, false, false]); // prettier-ignore
  for (let d = 1; d <= 366; d += 0.25) assert.equal(SUEDEN.tag(d, DE), d);
  assert.equal(SUEDEN.boden(200, DE), null, 'LAUBREIN is asked, as ever');
});

test('on Sicily the meadow is straw in June and green at Christmas, in the mountains a month later', () => {
  const k = (d, P = MEER) => SUEDEN.boden(d, P).k;
  assert.ok(k(152) > 0.7 && k(200) > 0.75 && k(280) > 0.75, 'June to October');
  assert.deepEqual([k(1), k(60), k(310), k(358)], [0, 0, 0, 0]);
  assert.ok(k(152, BERG) < 0.1 && k(200, BERG) > 0.75);
  // (it goes on from day to day and never back; one day in October the new green is there)
  let vor = SUEDEN.tag(1, MEER);
  for (let d = 2; d <= 297; d++) {
    const t = SUEDEN.tag(d, MEER);
    assert.ok(t >= vor && t - vor < 3, `${d}: ${vor} → ${t}`);
    vor = t;
  }
  assert.ok(SUEDEN.tag(298, MEER) < 110 && SUEDEN.tag(366, MEER) <= SUEDEN.tag(1, MEER));
  const [r, g, b] = SUEDEN.boden(200, MEER).ton;
  assert.ok(
    Math.abs(0.3 * r + 0.59 * g + 0.11 * b - 1) < 0.01 && r > g && g > 2 * b,
    'straw, as light as the grass was'
  );
});

test('the far land wears that year, too; for everybody else it is the one it was', () => {
  const { K, farbe } = FERNEREIN,
    gruen = c => c[1] - c[0]; // more green than red?
  const jahr = P => (FERNEREIN.fuer(P), [20, 152, 210].map(d => Math.round(gruen(farbe(K.wiese, 2, d)))));
  const vorher = jahr(null);
  assert.deepEqual(jahr(DE), vorher);
  const s = jahr(MEER);
  assert.ok(s[0] > 10 && s[1] < 0 && s[2] < 0, `green in January, straw in June and July: ${s}`);
  const laub = P => (FERNEREIN.fuer(P), farbe(K.laubwald, 0, 20));
  assert.ok(gruen(laub(MEER)) > gruen(laub(DE)) + 10, 'its trees keep their leaves');
  FERNEREIN.fuer(null);
  assert.equal(LAUBREIN.boden(20).k, 1, 'the year of the other garden is untouched');
});

test('a tile of the world map, in our classes', () => {
  const ring = [[0, 0], [9, 0], [9, 9]], // prettier-ignore
    eben = (...L) => ({ umfang: 4096, dinge: L.map(([art, werte]) => ({ art, werte, geo: art === 'linie' ? [ring] : [{ aussen: ring, loecher: [] }] })) }), // prettier-ignore
    F = (k, mehr) => ['flaeche', { class: k, ...mehr }],
    W = FERNEDATEN.worte({
      landcover: eben(F('wood'), F('farmland', { subclass: 'orchard' }), F('farmland', { subclass: 'farmland' }), F('grass', { subclass: 'scrub' }), F('unheard_of')), // prettier-ignore
      landuse: eben(F('residential'), F('military')),
      water: eben(F('ocean'), F('river', { intermittent: 1 }), F('swimming_pool')),
      waterway: eben(['linie', { class: 'river' }], ['linie', { class: 'stream', intermittent: 1 }]),
      transportation: eben(['linie', { class: 'primary' }], ['linie', { class: 'minor', brunnel: 'tunnel' }], ['linie', { class: 'path' }]), // prettier-ignore
      building: eben(F(undefined, { render_height: 7 })),
    }),
    { K } = FERNEREIN,
    ids = n => W[n].dinge.map(d => d.werte.id);
  assert.deepEqual(ids('Vegetationsflaeche'), [K.mischwald, K.obst, K.acker, K.gehoelz]);
  assert.deepEqual([ids('Siedlungsflaeche'), ids('Gewaesserflaeche')], [[K.siedlung], [K.wasser, K.fels]], 'a river that is dry all summer is a bed of stones'); // prettier-ignore
  assert.deepEqual([W.Gewaesserlinie.dinge.length, W.Verkehrslinie.dinge.map(d => d.werte.weg)], [1, [['strasse', 9]]]);
  assert.equal(W.Gebaeudeflaeche.dinge[0].werte.hoehe, 7);
});

test('beyond Germany the world map is asked and no German office, in Germany it is the other way round', async () => {
  const frag = async o => {
    const H = [],
      netz = {
        hole: async url => {
          H.push(url.split('/')[2]);
          if (url.endsWith('/planet')) return { tiles: ['https://tiles.openfreemap.org/planet/heute/{z}/{x}/{y}.pbf'] };
          if (!/\/heute\/\d+\/\d+\/\d+\.pbf$|geodatenzentrum|mapterhorn/.test(url)) throw new Error('unexpected address: ' + url); // prettier-ignore
          return null; // (nothing there)
        },
      };
    const L = await FERNEDATEN.hole(o, { netz });
    return [[...new Set(H)].sort(), L && L.quellen.map(q => q.von)];
  };
  const [it, q] = await frag({ lat: 37.99, lon: 13.99 }),
    [de] = await frag({ lat: 50.98, lon: 11.33 });
  assert.deepEqual(it, ['tiles.mapterhorn.com', 'tiles.openfreemap.org']);
  assert.ok(
    q.some(v => v.includes('OpenStreetMap')),
    q
  );
  assert.deepEqual(de, ['sgx.geodatenzentrum.de', 'tiles.mapterhorn.com']);
});

test('a tree nobody has named is no birch and no spruce there; what has a name keeps it', () => {
  const arten = P => {
      globalThis.GRUNDSTUECK = P;
      const S = new Set();
      for (let x = 0; x < 40; x++) for (const [krone, hoehe] of [[3, 9], [4, 7], [6, 8], [9, 12], [7, 11]]) S.add(BAUBAUMREIN.art({ typ: 'baum', x, y: 3 * x, krone, hoehe })); // prettier-ignore
      return S;
    },
    sued = arten(MEER),
    nord = arten(DE);
  try {
    assert.deepEqual([...sued].sort(), ['eiche', 'kiefer', 'thuja', 'tree']);
    assert.ok(nord.has('birch') && nord.has('spruce'), [...nord].join(' '));
    globalThis.GRUNDSTUECK = MEER;
    assert.equal(BAUBAUMREIN.art({ typ: 'baum', x: 1, y: 2, krone: 5, hoehe: 8, art: 'Birke' }), 'birch');
  } finally {
    delete globalThis.GRUNDSTUECK;
  }
});
