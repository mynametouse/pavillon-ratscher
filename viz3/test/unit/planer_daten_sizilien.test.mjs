// Sicily (src/grund/daten/sizilien.js, gelaende.js): an invented hamlet on a slope, in the form in which the Region's server answers. docs/planer/karte.md, „Sizilien“
//   node --no-warnings --test viz3/test/unit/planer_daten_sizilien.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { BAULOOK } from '../../src/grund/bau/bau_look.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { SIZILIEN } from '../../src/grund/daten/sizilien.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { FOTO } from './planer_daten_foto.mjs';

const ORT = { lat: 37.99, lon: 13.99, land: 'IT', zeitzone: 'Europe/Rome' }, // (a hillside chosen by its round numbers)
  NN = 420, // metres above the sea at the origin
  hang = (x, y) => NN - 0.12 * y + 0.02 * x, // it falls to the north
  utm = (x, y) => GRUNDGEO.utm(...GRUNDGEO.grad(ORT, x, y), 33),
  GRENZE = [[-20, -15], [20, -15], [20, 15], [-20, 15]], // prettier-ignore
  kasten = (x, y, b, h) => [
    [x, y],
    [x, y + h],
    [x + b, y + h],
    [x + b, y],
  ], // (clockwise, as the server writes outlines) prettier-ignore
  ring = (P, z) => [...P, P[0]].map(p => [...utm(...p), ...(z ? [z(...p)] : [])]),
  nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (± ${tol})`);

// the register: a house on the property in two parts, one beyond the road, a strip that is a step. The map: the first house in one, with the height of its eaves; a stable nobody has registered
const REGISTER = { features: [kasten(-12, -8, 7, 9), kasten(-5, -8, 5, 9), kasten(40, 30, 12, 9), kasten(0, 20, 30, 0.3)].map(P => ({ geometry: { rings: [ring(P)] } })) }, // prettier-ignore
  haus = (P, hoch, CODICE = 'B001') => ({ layerId: 35, attributes: { CODICE }, geometry: { rings: [ring(P, () => hang(...GBFORM.mitte(P)) + hoch)] } }), // prettier-ignore
  linie = (L, CODICE) => ({ layerId: 24, attributes: { CODICE }, geometry: { paths: [L.map(p => [...utm(...p), hang(...p)])] } }),
  punkt = (x, y, CODICE) => ({ layerId: 6, attributes: { CODICE }, geometry: { x: utm(x, y)[0], y: utm(x, y)[1] } }),
  KARTE = { results: [
    haus(kasten(-12, -8, 12, 9), 6.4), haus(kasten(-60, 40, 16, 7), 4.1, 'B011'),
    linie([[-19, 10], [19, 10]], 'E004'), linie([[-60, -30], [60, -30]], 'E005'), linie([[-60, -31], [60, -31]], 'E006'), linie([[25, -40], [25, 40]], 'E002'),
    punkt(8, 4, 'G003'), punkt(50, 50, 'G023'), punkt(-50, -50, 'G017'),
    { layerId: 26, attributes: { CODICE: 'G007', DENOMESSNZ: 'OLIVO' }, geometry: { rings: [ring(kasten(-90, -90, 60, 50))] } },
    { layerId: 37, attributes: { CODICE: 'C011' }, geometry: { rings: [ring(kasten(60, -20, 8, 4))] } },
    { layerId: 24, attributes: { CODICE: 'E999' }, geometry: { paths: [] } },
  ] }; // prettier-ignore

// the ground, as its service cuts it out
const boden = url => {
  const q = new URL(url).searchParams,
    [w, s, o, n] = q.get('bbox').split(',').map(Number),
    [b, h] = q.get('size').split(',').map(Number);
  return FOTO.tiff(b, h, (i, j) => {
    const [x, y] = GRUNDGEO.meter(ORT, ...GRUNDGEO.mercGrad(w + ((i + 0.5) * (o - w)) / b, n - ((j + 0.5) * (n - s)) / h)); // prettier-ignore
    return hang(x, y);
  });
};
const antwort = o => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(o)).buffer }); // prettier-ignore
function server(aus = []) {
  const gefragt = [];
  return [
    gefragt,
    async url => {
      const host = url.split('/')[2];
      gefragt.push(host + (/mdt_2013|kataster|catasto|ctr_10000/.exec(url) || [''])[0]);
      if (aus.some(a => url.includes(a))) return { ok: false, status: 503 };
      if (/mdt_2013/.test(url)) return { ok: true, status: 200, arrayBuffer: async () => boden(url) };
      if (/catasto/.test(url)) return antwort(REGISTER);
      if (/ctr_10000/.test(url)) return antwort(KARTE);
      if (/interpreter/.test(url)) return antwort({ elements: [] });
      return { ok: false, status: 404 };
    },
  ];
}
const hole = (holen, o = {}) => DATEN.hole({ ort: ORT, grenze: GRENZE }, { holen, pause: async () => {}, stand: '2027-01-02', ...o }); // prettier-ignore

test('a whole place in Sicily: houses with measured eaves, the terrace wall, the ground – and nobody in Germany is asked', async () => {
  const [gefragt, holen] = server(),
    frueh = [],
    r = await hole(holen, { zwischen: q => frueh.push(q) }),
    p = DATEN.paket({ id: 'x', name: 'x', ort: ORT, grenze: GRENZE }, r),
    g = GRUND.lies(p);
  assert.deepEqual([...g.fehler, ...g.hinweise, ...r.hinweise], []);
  assert.ok(!gefragt.some(h => /geodatenzentrum|bkg|mapterhorn/.test(h)), gefragt.join());
  nah(r.hoehe, NN, 0.05, 'the origin above the sea');
  const H = GRUND.hoehe(p);
  for (const [x, y] of [[0, 0], [15, -12], [-30, 10], [200, 150]]) nah(NN + H(x, y), hang(x, y), 0.08, `${x} ${y}`); // prettier-ignore
  // the two parts of the register stand, not the block of the map, and both are as high as the map says
  const B = r.bestand.filter(d => d.typ === 'haus'),
    U = r.umgebung.haeuser;
  assert.deepEqual(B.map(h => h.quelle), ['catasto', 'catasto']); // prettier-ignore
  for (const h of B) {
    nah(h.traufe, 6.4, 0.5, 'its eaves above the ground in the middle of the house');
    assert.ok(!h.hoeheGeschaetzt && h.dachGeschaetzt && h.first - h.traufe < 2 && h.first >= h.traufe);
  }
  assert.deepEqual(U.map(h => [h.quelle, h.funktion, !!h.hoeheGeschaetzt]).sort(), [['catasto', 'wohnhaus', true], ['ctr', 'stall', false]]); // prettier-ignore
  assert.ok(!('z' in B[0]) && !('z' in U[0]));
  // walls, trees, grove, pool: on the property or around it
  const typen = r.bestand.filter(d => d.typ !== 'haus').map(d => [d.typ, d.art]);
  assert.deepEqual(typen.sort(), [
    ['baum', undefined],
    ['mauer', 'trocken'],
  ]);
  assert.deepEqual(r.umgebung.linien.map(d => d.typ + ' ' + d.art).sort(), ['mauer stuetzmauer', 'zaun draht'], 'the foot of a wall is no wall'); // prettier-ignore
  assert.equal(r.umgebung.baeume.length, 1, 'the cypress; the sign of an olive stands for its grove');
  assert.deepEqual([r.umgebung.flaechen.map(d => d.art), r.umgebung.wasser.map(d => d.art)], [['obst'], ['becken']]);
  assert.equal(r.messung.unbekannt.E999, 1);
  // whose it is
  assert.ok(r.quellen.length === 4 && r.quellen.every(q => q.was && q.von && q.lizenz && /^https:/.test(q.link)));
  assert.ok(r.quellen.some(q => /Agenzia delle Entrate/.test(q.von)));
  assert.ok(frueh.length <= 1);
});

for (const [weg, was] of [
  ['catasto', r => r.bestand.filter(d => d.typ === 'haus').every(h => h.quelle === 'ctr') && r.bestand.some(d => d.typ === 'haus')], // prettier-ignore
  ['ctr_10000', r => r.bestand.filter(d => d.typ === 'haus').length === 2 && r.bestand.every(h => h.hoeheGeschaetzt)],
  ['interpreter', r => r.bestand.some(d => d.typ === 'mauer')],
])
  test(`in Sicily ${weg} does not answer: the rest is there`, async () => {
    const r = await hole(server([weg])[1]);
    assert.ok(was(r), JSON.stringify(r.bestand.map(d => [d.typ, d.quelle, d.hoeheGeschaetzt])));
    assert.deepEqual(GRUND.lies(DATEN.paket({ id: 'x', name: 'x', ort: ORT, grenze: GRENZE }, r)).fehler, []);
  });

test('roofs there: low ones of tiles or a terrace, more terraces by the sea than in the hills', () => {
  const viele = meer => Array.from({ length: 400 }, (_, i) => SIZILIEN.haus({ typ: 'haus', grundriss: [[i * 31, 0], [i * 31 + 11, 0], [i * 31 + 11, 9], [i * 31, 9]], z: meer + 6 }, { meer })), // prettier-ignore
    flach = L => L.filter(h => h.dach === 'flach').length / L.length,
    steil = L => L.filter(h => h.dach !== 'flach').map(h => (Math.atan((2 * (h.first - h.traufe)) / 9) * 180) / Math.PI); // prettier-ignore
  nah(flach(viele(10)), 0.54, 0.08, 'by the sea');
  nah(flach(viele(900)), 0.12, 0.06, 'in the hills');
  for (const g of steil(viele(500))) nah(g, 18, 1, 'degrees');
  assert.ok(viele(10).every(h => h.traufe === 6));
  // no height, one that cannot be (a shed below a cliff): as houses of that size usually are, and it says so
  for (const h of [{}, { z: 700 }, { z: 401 }]) {
    // prettier-ignore
    const q = SIZILIEN.haus({ typ: 'haus', grundriss: [[0, 0], [8, 0], [8, 7], [0, 7]], ...h }, { meer: 400 });
    assert.ok(q.hoeheGeschaetzt && q.traufe > 2.5 && q.traufe < 7, JSON.stringify(q));
  }
  // what OpenStreetMap knows of a house holds
  const o = SIZILIEN.haus({ typ: 'haus', grundriss: [[0, 0], [12, 0], [12, 8], [0, 8]], geschosse: 2, dach: 'walm' }, { meer: 5 }); // prettier-ignore
  assert.deepEqual([o.dach, o.traufe, o.dachGeschaetzt], ['walm', 6.6, undefined]);
});

test('houses in Italy look as they do there: plaster or stone, pale tiles, no timber framing and no slate; in Germany nothing changes', () => {
  const H = Array.from({ length: 300 }, (_, i) => ({ typ: 'haus', grundriss: [[i * 23, 7], [i * 23 + 12, 7], [i * 23 + 12, 16], [i * 23, 16]], traufe: 3 + (i % 4), first: 5 + (i % 4), dach: 'sattel', az: 90 })), // prettier-ignore
    L = H.map(h => BAULOOK.von(h, { land: BAULOOK.land({ land: 'IT', lat: 38, lon: 14 }) }));
  assert.ok(L.every(l => /^(putz|stein)$/.test(l.wand.stoff) && !l.fachwerk && !l.giebel && l.dach.stoff === 'ziegel'));
  assert.ok(L.every(l => l.dach.farbe[0] > l.dach.farbe[1] && l.dach.farbe[1] > l.dach.farbe[2] && l.dach.farbe[1] > 0.17), 'pale clay'); // prettier-ignore
  const laeden = L.filter(l => l.laeden).length / L.length;
  assert.ok(laeden > 0.3 && laeden < 0.8, 'shutters ' + laeden);
  assert.equal(BAULOOK.land({ bundesland: 'TH', land: 'DE', lat: 50.98, lon: 11.3 }), 'TH');
  const th = H.map(h => BAULOOK.von(h, { land: 'TH' }));
  assert.ok(th.some(l => l.fachwerk) && th.some(l => l.dach.stoff === 'schiefer'));
});
