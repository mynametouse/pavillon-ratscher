// planer, map: the map drawn beyond the border (weltkarte.js), and does a box lie in Germany?
//   node --no-warnings --test viz3/test/unit/planer_karte_welt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { LAND } from '../../src/grund/karte/laender.js';

// ---------------- the map of the world, drawn from vector tiles ----------------
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
const flaeche = (werte, ...ringe) => ({ art: 'flaeche', geo: ringe.map(aussen => ({ aussen, loecher: [] })), werte });
const linie = (werte, ...L) => ({ art: 'linie', geo: L, werte });
const punkt = (werte, ...P) => ({ art: 'punkt', geo: P, werte });
const KACHEL = {
  water: { umfang: 4096, dinge: [flaeche({ class: 'ocean' }, R(0, 3000, 4096, 4096)), flaeche({ class: 'swimming_pool' }, R(1000, 1000, 1020, 1010))] }, // prettier-ignore
  landcover: { umfang: 4096, dinge: [flaeche({ class: 'wood', subclass: 'forest' }, R(0, 0, 900, 900)), flaeche({ class: 'grass', subclass: 'park' }, R(900, 0, 1800, 900))] }, // prettier-ignore
  landuse: { umfang: 4096, dinge: [flaeche({ class: 'residential' }, R(0, 0, 4096, 3000))] },
  building: { umfang: 4096, dinge: [flaeche({ render_height: 6 }, R(1100, 1000, 1140, 1020), R(3000, 1000, 3040, 1020))] }, // prettier-ignore
  transportation: { umfang: 4096, dinge: [linie({ class: 'minor' }, [[0, 1100], [4096, 1100]]), linie({ class: 'motorway' }, [[0, 2000], [4096, 2000]]), linie({ class: 'path', subclass: 'footway' }, [[1000, 0], [1000, 900]]), linie({ class: 'rail' }, [[0, 2500], [4096, 2500]])] }, // prettier-ignore
  transportation_name: { umfang: 4096, dinge: [linie({ class: 'minor', name: 'Example Street', 'name:latin': 'Example Street' }, [[0, 1100], [4096, 1100]])] }, // prettier-ignore
  housenumber: { umfang: 4096, dinge: [punkt({ housenumber: '18' }, [1120, 1010], [4150, 10])] },
  place: { umfang: 4096, dinge: [punkt({ class: 'city', name: 'Cape Example', 'name:de': 'Kap Muster', rank: 1 }, [2000, 2000])] }, // prettier-ignore
};
const PLAN = { tiles: ['https://tiles.openfreemap.org/planet/20260101_pt/{z}/{x}/{y}.pbf'], maxzoom: 14 };
const KAPKACHEL = [9030, 9835]; // (Cape Town, zoom 14)

test('a finer tile is a window into the finest one there is', async () => {
  const { WELTKARTE } = await import('../../src/grund/karte/weltkarte.js');
  assert.deepEqual(WELTKARTE.fenster(14, 9030, 9835), { z: 14, x: 9030, y: 9835, n: 1, ix: 0, iy: 0 });
  assert.deepEqual(WELTKARTE.fenster(17, 9030 * 8 + 3, 9835 * 8 + 5), { z: 14, x: 9030, y: 9835, n: 8, ix: 3, iy: 5 });
  assert.deepEqual(WELTKARTE.fenster(5, 17, 19), { z: 5, x: 17, y: 19, n: 1, ix: 0, iy: 0 });
});

// a canvas that writes down what is drawn
function stift() {
  const L = [];
  let P = [];
  const g = { L, lineWidth: 1, setLineDash: d => (g.dash = d), save() {}, restore() {}, setTransform: (...a) => (g.t = a), beginPath: () => (P = []), moveTo: (x, y) => P.push([[x, y]]), lineTo: (x, y) => P[P.length - 1].push([x, y]), closePath() {}, fillRect: () => L.push({ was: 'grund', farbe: g.fillStyle }), fill: () => L.push({ was: 'flaeche', farbe: g.fillStyle, P }), stroke: () => L.push({ was: 'linie', farbe: g.strokeStyle, breite: g.lineWidth * (g.t ? g.t[0] : 1), dash: g.dash, P }) }; // prettier-ignore
  return g;
}

test('the map is drawn: water, woods, streets and houses in their order, only what lies in the window', async () => {
  const { WELTKARTE } = await import('../../src/grund/karte/weltkarte.js');
  const K = WELTKARTE.ordne(KACHEL);
  const g = stift();
  WELTKARTE.male(g, K, { z: 14, x: KAPKACHEL[0], y: KAPKACHEL[1] });
  const wo = f => g.L.findIndex(f);
  assert.equal(g.L[0].was, 'grund');
  const meer = wo(q => q.P && q.was === 'flaeche' && q.P.some(p => p[0][1] === 3000)),
    wald = wo(q => q.P && q.was === 'flaeche' && q.P.some(p => p.length === 4 && p[2][0] === 900)),
    haus = wo(q => q.P && q.was === 'flaeche' && q.P.some(p => p[0][0] === 1100)),
    strasse = wo(q => q.was === 'linie' && q.P.some(p => p[0][1] === 1100 && p[1][0] === 4096)),
    autobahn = wo(q => q.was === 'linie' && q.P.some(p => p[0][1] === 2000));
  assert.ok(meer > 0 && wald > 0 && haus > 0 && strasse > 0 && autobahn > strasse && haus > autobahn, JSON.stringify([wald, meer, strasse, autobahn, haus])); // prettier-ignore
  // a window of an eighth: the second house and the sea lie outside, the street runs through it
  const h = stift();
  WELTKARTE.male(h, K, { z: 17, x: KAPKACHEL[0] * 8 + 2, y: KAPKACHEL[1] * 8 + 2 });
  const alle = h.L.flatMap(q => q.P || []);
  assert.ok(alle.some(p => p[0][0] === 1100) && !alle.some(p => p[0][0] === 3000) && !alle.some(p => p[0][1] === 3000));
  // near by a street is as wide as in the world: some 5 m; its rim lies under all streets
  const S = h.L.filter(q => q.was === 'linie' && q.P.some(p => p[0][1] === 1100)).map(q => q.breite),
    m = (40075016.7 * Math.cos((33.93 * Math.PI) / 180)) / 2 ** 17 / 512;
  assert.ok(S.length === 2 && S[0] > S[1] && S[1] * m > 4 && S[1] * m < 8, JSON.stringify([S, S[1] * m]));
});

test('names of the world: places, streets, house numbers, in the language of the page', async () => {
  const { WELTKARTE } = await import('../../src/grund/karte/weltkarte.js');
  const K = WELTKARTE.ordne(KACHEL),
    [x, y] = KAPKACHEL,
    N = WELTKARTE.namen(K, 14, x, y, 'de');
  assert.deepEqual(N.orte.map(o => [o.text, o.art, o.rang]), [['Cape Example', 'city', 1]], 'as on its own signs'); // prettier-ignore
  assert.deepEqual(N.orte[0].w, [(x + 2000 / 4096) / 2 ** 14, (y + 2000 / 4096) / 2 ** 14]);
  assert.deepEqual(N.strassen.map(s => s.text), ['Example Street']); // prettier-ignore
  assert.deepEqual(N.nummern.map(s => s.text), ['18'], 'what lies beyond the edge comes with the neighbour'); // prettier-ignore
  const ort = (werte, sprache) => WELTKARTE.namen(WELTKARTE.ordne({ place: { umfang: 4096, dinge: [punkt({ rank: 1, ...werte }, [9, 9])] } }), 14, x, y, sprache).orte[0].text; // prettier-ignore
  assert.equal(ort({ class: 'city', name: 'Αθήνα', 'name:de': 'Athen', 'name:latin': 'Athína' }, 'de'), 'Athen', 'signs one cannot read'); // prettier-ignore
  assert.equal(ort({ class: 'state', name: 'Sicilia', 'name:de': 'Sizilien' }, 'de'), 'Sizilien');
});

test('the layer: nothing is asked inside Germany, abroad each tile of the data once however near one looks', async () => {
  const { WELTKARTE } = await import('../../src/grund/karte/weltkarte.js');
  const { MVT } = await import('../../src/grund/daten/mvt.js');
  const gefragt = [],
    holen = async u => {
      gefragt.push(u);
      return /\.pbf$/.test(u) ? { ok: true, status: 200, arrayBuffer: async () => MVT.schreib(KACHEL).buffer } : { ok: true, status: 200, json: async () => PLAN }; // prettier-ignore
    },
    W = WELTKARTE.baue({ holen, leinwand: () => ({ getContext: stift }) }),
    L = W.lage;
  assert.deepEqual(L.adressen(17, 69638, 43936), [], 'the park in Weimar: the map of Germany has it');
  const A = [0, 1, 2, 3].flatMap(i => L.adressen(17, KAPKACHEL[0] * 8 + i, KAPKACHEL[1] * 8));
  assert.equal(A.length, 4);
  await Promise.all(A.map(a => a.mal()));
  assert.deepEqual(gefragt, ['https://tiles.openfreemap.org/planet', `https://tiles.openfreemap.org/planet/20260101_pt/14/${KAPKACHEL.join('/')}.pbf`]); // prettier-ignore
  assert.ok(W.da(14, ...KAPKACHEL), 'kept for the names');
  assert.match(L.quellen({ lon: 18.4, lat: -33.9 }).map(q => q.text).join(), /OpenStreetMap/); // prettier-ignore
  assert.deepEqual(L.quellen({ lon: 11.33, lat: 50.97 }), [], 'not named where nothing of it is seen');
});

test('a box lies in Germany wholly, partly or not at all; borders between the states do not count', () => {
  const kasten = (z, x, y) => {
    const [w, n] = GRUNDGEO.kachelGrad(z, x, y),
      [o, s] = GRUNDGEO.kachelGrad(z, x + 1, y + 1);
    return [w, s, o, n];
  };
  assert.equal(LAND.deckt([5, 47, 16, 56]), 'teils', 'the whole country and its neighbours');
  assert.equal(LAND.deckt([18, -34, 19, -33]), null);
  assert.equal(LAND.deckt([11.32, 50.96, 11.34, 50.98]), 'ganz', 'the park in Weimar');
  assert.equal(LAND.deckt([10.9, 50.2, 11.5, 50.5]), 'ganz', 'across the border of Thuringia and Bavaria');
  assert.equal(LAND.deckt([13.3, 52.38, 13.6, 52.6]), 'ganz', 'Berlin and Brandenburg');
  assert.equal(LAND.deckt([12.95, 47.75, 13.1, 47.85]), 'teils', 'Salzburg and Freilassing');
  assert.equal(LAND.deckt([7.7, 54.05, 8.1, 54.35]), 'teils', 'an island in the middle of the sea');
  assert.equal(LAND.deckt(kasten(8, 136, 85)), 'ganz', 'far inside, a hundred kilometres wide');
});
