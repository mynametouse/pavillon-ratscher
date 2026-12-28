// Flood plains and water protection areas out of the federal map (viz3/src/grund/karte/bundwasser.js). No network: planer_karte_bfg.mjs answers as the real service does.
//   node --test viz3/test/unit/planer_karte_bundwasser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUNDWASSER } from '../../src/grund/karte/bundwasser.js';
import { RECHTECK, bfg } from './planer_karte_bfg.mjs';

const ORT = { lat: 50.973, lon: 11.3345, bundesland: 'TH' },
  K = { b: 100, h: 80, m: 0.5, x0: -25, y1: 20 }, // 50 m wide, 40 m high
  GANZ = RECHTECK(-300, -300, 300, 300),
  FLUT = { schicht: 15, Name: 'Null', thematicIdentifier: 'Ilm II', specialisedZoneType: 'establishedFloodplain' },
  WSG = { schicht: 1, Name: 'WSG Mühltal', thematicIdentifier: 'DETH_PD_1' },
  frage = (gebiete, o = {}) => BUNDWASSER.fuer(o.ort || ORT, K, bfg(gebiete, { ort: ORT, ...o })),
  anteil = g => g.K.reduce((s, v) => s + v, 0) / g.K.length,
  bei = (g, x, y) => g.K[Math.floor((K.y1 - y) / K.m) * K.b + Math.floor((x - K.x0) / K.m)],
  nah = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} ± ${tol}`);

test('a flood plain, a water protection area, a healing spring: each by its kind', async () => {
  const L = await frage([{ ...FLUT, ring: GANZ }, { ...WSG, ring: GANZ }, { schicht: 2, Name: 'HQS Bad Berka', thematicIdentifier: 'x', ring: GANZ }]); // prettier-ignore
  assert.deepEqual(L.map(g => [g.art, g.name, g.zone, anteil(g)]), [['usg', '', '', 1], ['wsg', 'Mühltal', '', 1], ['hqs', 'Bad Berka', '', 1]]); // prettier-ignore
  // one that is only secured for the time being counts the same (§ 78 (8), § 78a (6) WHG)
  assert.equal((await frage([{ ...FLUT, specialisedZoneType: 'preliminaryFloodplain', ring: GANZ }]))[0].art, 'usg');
});

test('where it lies, to half a metre: east, west, north and south as they are', async () => {
  const [g] = await frage([{ ...FLUT, ring: RECHTECK(5, -300, 300, 10) }]);
  nah(anteil(g), (20 / 50) * (30 / 40), 0.02);
  assert.deepEqual([bei(g, 6, 9), bei(g, 4, 9), bei(g, 6, 11), bei(g, 20, -19)], [1, 0, 0, 1]);
});

test('nothing there: one short question and no picture', async () => {
  const D = bfg([{ ...FLUT, ring: RECHTECK(100, 100, 300, 300) }], { ort: ORT });
  assert.deepEqual(await BUNDWASSER.fuer(ORT, K, D), []);
  assert.deepEqual(D.gefragt, ['identify']);
});

test('an area in several pieces is one, with one picture', async () => {
  const D = bfg([{ ...WSG, ring: RECHTECK(-300, -300, -5, 300) }, { ...WSG, ring: RECHTECK(-5, -300, 300, 300) }], { ort: ORT }), // prettier-ignore
    L = await BUNDWASSER.fuer(ORT, K, D);
  assert.deepEqual(L.map(g => [g.name, anteil(g)]), [['Mühltal', 1]]); // prettier-ignore
  assert.deepEqual(D.gefragt, ['identify', 'export']);
});

test('Saxony and Mecklenburg write the zone into the number: every zone is an area of its own', async () => {
  const wie = async (nr, land) => (await frage([{ ...WSG, thematicIdentifier: nr, ring: GANZ }], { ort: { ...ORT, bundesland: land } }))[0].zone; // prettier-ignore
  assert.equal(await wie('DE_PD_T-5371319_II-01', 'SN'), 'II');
  assert.equal(await wie('DE_PD_T-5371319_IIIA-02', 'SN'), 'III a');
  assert.equal(await wie('DE_PD_T-5371324_III_B-01', 'SN'), 'III b');
  assert.equal(await wie('DE_PD_T-5411665_III-01_1', 'SN'), 'III');
  assert.equal(await wie('DEPD_DEMV_WSG_2233_12_3b', 'MV'), 'III b');
  assert.equal(await wie('DEPD_DEMV_WSG_2233_12_2', 'MV'), 'II');
  assert.equal(await wie('DEPD_DEMV_WSG_1643_09_3o', 'MV'), 'III');
  assert.equal(await wie('DEPD_DEMV_WSG_1744_03_4', 'MV'), '');
  // (elsewhere the end of a number is only a number)
  assert.equal(await wie('DEPD_DEBE_5820_03', 'BE'), '');
  assert.equal(await wie('DE_PD_NI_03152012101_002', 'NI'), '');
  const L = await frage([{ ...WSG, thematicIdentifier: 'DE_PD_T-1_II-01', ring: RECHTECK(-300, -300, 0, 300) }, { ...WSG, thematicIdentifier: 'DE_PD_T-1_III-01', ring: RECHTECK(0, -300, 300, 300) }]); // prettier-ignore
  assert.deepEqual(L.map(g => [g.zone, anteil(g)]), [['II', 0.5], ['III', 0.5]]); // prettier-ignore
});

test('names as one would say them', async () => {
  const wie = async Name => (await frage([{ ...WSG, Name, ring: GANZ }]))[0].name;
  assert.equal(await wie('WSG WW Saloppe/Albertstadt'), 'Wasserwerk Saloppe/Albertstadt');
  assert.equal(await wie('StegemÃ¼hle'), 'Stegemühle'); // (written twice as UTF-8)
  assert.equal(await wie('Biewerbachtal - Nr.524'), 'Biewerbachtal');
  assert.equal(await wie('WSG St. Arnual_B. 2'), 'St. Arnual');
  assert.equal(await wie('Forstenrieder Park (gemfrei)'), 'Forstenrieder Park');
  assert.equal(
    await wie('Pullach VBS Forstenrieder Park Br. 1 und 2'),
    'Pullach VBS Forstenrieder Park Brunnen 1 und 2'
  );
  assert.equal(await wie('alt-WSG TB Tränkeweg'), 'Tiefbrunnen Tränkeweg');
  assert.equal(await wie('EBERSHEIM, HECHTSHEIM'), 'Ebersheim, Hechtsheim');
  assert.equal(await wie('Null'), '');
  assert.equal(await wie('Westhoven'), 'Westhoven');
});

test('an ordinance that has run out protects nothing any more', async () => {
  const Name = ['Irsch "Weiberborn" Nr.003 - RVO abgelaufen', 'Ramstein Nr.520 - RVO abgelaufen - im Entwurf'];
  assert.deepEqual(await frage(Name.map(Name => ({ ...WSG, Name, ring: GANZ }))), []);
});

test('no answer is none: neither to the question nor to the picture', async () => {
  const D = o => bfg([{ ...FLUT, ring: GANZ }], { ort: ORT, ...o });
  assert.equal(await BUNDWASSER.fuer(ORT, K, D({ aus: 'identify' })), null);
  assert.equal(await BUNDWASSER.fuer(ORT, K, D({ aus: 'export' })), null);
  assert.equal(await BUNDWASSER.fuer(ORT, K, D({ fehler: true })), null); // (ArcGIS says „error“ with status 200)
  // … and one that hangs is given up
  const t0 = Date.now();
  assert.equal(await BUNDWASSER.fuer(ORT, K, { ...D({ haengt: true }), geduld: 60 }), null);
  assert.ok(Date.now() - t0 < 1500);
});

test('what the states do not hand on is known beforehand', () => {
  assert.deepEqual(BUNDWASSER.fehlt('BW'), ['usg', 'wsg', 'hqs']);
  assert.deepEqual(BUNDWASSER.fehlt('BY'), ['usg']);
  assert.deepEqual(BUNDWASSER.fehlt('NW'), []);
});
