// Flood plains and water protection areas, out of the federal map and those of two states (viz3/src/grund/karte/bundwasser.js). No network: planer_karte_bfg.mjs answers as the real services do.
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
  wie = (gebiete, o = {}) => BUNDWASSER.fuer(o.ort || ORT, K, { ...bfg(gebiete, { ort: ORT, ...o }), ...(o.geduld && { geduld: o.geduld }) }), // prettier-ignore
  frage = async (...a) => (await wie(...a)).gebiete,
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
  assert.deepEqual(await BUNDWASSER.fuer(ORT, K, D), { gebiete: [], fehlt: [] });
  assert.deepEqual(D.gefragt, ['identify']);
});

test('an area in several pieces is one, with one picture', async () => {
  const D = bfg([{ ...WSG, ring: RECHTECK(-300, -300, -5, 300) }, { ...WSG, ring: RECHTECK(-5, -300, 300, 300) }], { ort: ORT }), // prettier-ignore
    L = (await BUNDWASSER.fuer(ORT, K, D)).gebiete;
  assert.deepEqual(L.map(g => [g.name, anteil(g)]), [['Mühltal', 1]]); // prettier-ignore
  assert.deepEqual(D.gefragt, ['identify', 'export']);
});

test('Saxony and Mecklenburg write the zone into the number: every zone is an area of its own', async () => {
  const zone = async (nr, land) => (await frage([{ ...WSG, thematicIdentifier: nr, ring: GANZ }], { ort: { ...ORT, bundesland: land } }))[0].zone; // prettier-ignore
  assert.equal(await zone('DE_PD_T-5371319_II-01', 'SN'), 'II');
  assert.equal(await zone('DE_PD_T-5371319_IIIA-02', 'SN'), 'III a');
  assert.equal(await zone('DE_PD_T-5371324_III_B-01', 'SN'), 'III b');
  assert.equal(await zone('DE_PD_T-5411665_III-01_1', 'SN'), 'III');
  assert.equal(await zone('DEPD_DEMV_WSG_2233_12_3b', 'MV'), 'III b');
  assert.equal(await zone('DEPD_DEMV_WSG_2233_12_2', 'MV'), 'II');
  assert.equal(await zone('DEPD_DEMV_WSG_1643_09_3o', 'MV'), 'III');
  assert.equal(await zone('DEPD_DEMV_WSG_1744_03_4', 'MV'), '');
  // (elsewhere the end of a number is only a number)
  assert.equal(await zone('DEPD_DEBE_5820_03', 'BE'), '');
  assert.equal(await zone('DE_PD_NI_03152012101_002', 'NI'), '');
  const L = await frage([{ ...WSG, thematicIdentifier: 'DE_PD_T-1_II-01', ring: RECHTECK(-300, -300, 0, 300) }, { ...WSG, thematicIdentifier: 'DE_PD_T-1_III-01', ring: RECHTECK(0, -300, 300, 300) }]); // prettier-ignore
  assert.deepEqual(L.map(g => [g.zone, anteil(g)]), [['II', 0.5], ['III', 0.5]]); // prettier-ignore
});

test('names as one would say them', async () => {
  const name = async Name => (await frage([{ ...WSG, Name, ring: GANZ }]))[0].name;
  assert.equal(await name('WSG WW Saloppe/Albertstadt'), 'Wasserwerk Saloppe/Albertstadt');
  assert.equal(await name('StegemÃ¼hle'), 'Stegemühle'); // (written twice as UTF-8)
  assert.equal(await name('Biewerbachtal - Nr.524'), 'Biewerbachtal');
  assert.equal(await name('WSG St. Arnual_B. 2'), 'St. Arnual');
  assert.equal(await name('Forstenrieder Park (gemfrei)'), 'Forstenrieder Park');
  assert.equal(
    await name('Pullach VBS Forstenrieder Park Br. 1 und 2'),
    'Pullach VBS Forstenrieder Park Brunnen 1 und 2'
  );
  assert.equal(await name('alt-WSG TB Tränkeweg'), 'Tiefbrunnen Tränkeweg');
  assert.equal(await name('EBERSHEIM, HECHTSHEIM'), 'Ebersheim, Hechtsheim');
  assert.equal(await name('Null'), '');
  assert.equal(await name('Westhoven'), 'Westhoven');
});

test('an ordinance that has run out protects nothing any more', async () => {
  const Name = ['Irsch "Weiberborn" Nr.003 - RVO abgelaufen', 'Ramstein Nr.520 - RVO abgelaufen - im Entwurf'];
  assert.deepEqual(await frage(Name.map(Name => ({ ...WSG, Name, ring: GANZ }))), []);
});

test('no answer is none: neither to the question nor to the picture', async () => {
  const NICHTS = { gebiete: [], fehlt: ['usg', 'wsg', 'hqs'] },
    D = o => wie([{ ...FLUT, ring: GANZ }], o);
  assert.deepEqual(await D({ aus: 'identify' }), NICHTS);
  assert.deepEqual(await D({ aus: 'export' }), NICHTS);
  assert.deepEqual(await D({ fehler: true }), NICHTS); // (ArcGIS says „error“ with status 200)
  // … and one that hangs is given up
  const t0 = Date.now();
  assert.deepEqual(await D({ haengt: true, geduld: 60 }), NICHTS);
  assert.ok(Date.now() - t0 < 1500);
});

// ---------------- the two states that hand nothing, or not all, to the federal one ----------------
const BW = { ...ORT, bundesland: 'BW' },
  BY = { ...ORT, bundesland: 'BY' },
  NECKAR = { bei: 'flut', schicht: 1, CODE: '1', MELD_ID: '1', BEMERKUNG_LUBW: 'Neckar_RPT' },
  KAEFERTAL = { bei: 'zonen', schicht: 0, WSG_NR_AMT: '222039', STATUS: 'festgesetzt', RVO: '19.05.2009', WSG: 'WSG-039-Mannheim-Käfertal MVV RHE AG', ZONE: 'Zone III und IIIA' }, // prettier-ignore
  ISAR = { bei: 'lfu', schicht: 'festsetzung' };

test('Baden-Württemberg has two maps of its own: flood plains and water protection areas', async () => {
  const D = bfg(
      [
        { ...NECKAR, ring: RECHTECK(5, -300, 300, 300) },
        { ...KAEFERTAL, ring: GANZ },
      ],
      { ort: BW }
    ),
    { gebiete: L, fehlt } = await BUNDWASSER.fuer(BW, K, D);
  assert.deepEqual(L.map(g => [g.art, g.name, g.zone, anteil(g)]), [['usg', '', '', 0.4], ['wsg', 'Mannheim-Käfertal MVV RHE AG', 'III', 1]]); // prettier-ignore
  assert.deepEqual(D.gefragt.sort(), ['flut export', 'flut identify', 'zonen export', 'zonen identify']);
  assert.deepEqual(fehlt, ['hqs']); // (healing springs are in neither)
});

test('… its flood plains are those of an ordinance and, by its law, what the flood of a hundred years reaches', async () => {
  const D = bfg([{ ...NECKAR, ring: RECHTECK(-300, -300, 0, 300) }, { ...NECKAR, schicht: 0, ring: RECHTECK(0, -300, 300, 300) }], { ort: BW }), // prettier-ignore
    { gebiete: L } = await BUNDWASSER.fuer(BW, K, D);
  assert.deepEqual(L.map(g => [g.art, anteil(g)]), [['usg', 1]]); // prettier-ignore
  assert.deepEqual(D.gefragt.sort(), ['flut export', 'flut identify', 'zonen identify']); // (one picture for both)
});

test('… its zones, and only what is in force', async () => {
  const gebiet = async o => (await frage([{ ...KAEFERTAL, ...o, ring: GANZ }], { ort: BW }))[0];
  for (const [ZONE, zone] of [
    ['Zone I und II bzw. IIA', 'II'],
    ['Zone IIB', 'II b'],
    ['Zone III und IIIA', 'III'],
    ['Zone IIIB', 'III b'],
    ['Zone I', 'I'],
    ['Null', ''],
  ])
    // prettier-ignore
    assert.equal((await gebiet({ ZONE })).zone, zone, ZONE);
  assert.equal((await gebiet({ STATUS: 'vorläufig angeordnet' })).art, 'wsg');
  for (const STATUS of ['im Verfahren', 'fachtechnisch abgegrenzt', 'aufgehoben']) assert.equal(await gebiet({ STATUS }), undefined, STATUS); // prettier-ignore
  assert.equal((await gebiet({ WSG: 'WSG-436-021-TB Weiler' })).name, 'Tiefbrunnen Weiler');
});

test('… one of the two does not answer: the other counts, and it says what is missing', async () => {
  const D = aus =>
    wie(
      [
        { ...NECKAR, ring: GANZ },
        { ...KAEFERTAL, ring: GANZ },
      ],
      { ort: BW, aus }
    );
  let r = await D('flut');
  assert.deepEqual([r.gebiete.map(g => g.art), r.fehlt], [['wsg'], ['usg', 'hqs']]); // prettier-ignore
  r = await D('zonen');
  assert.deepEqual([r.gebiete.map(g => g.art), r.fehlt], [['usg'], ['wsg', 'hqs']]); // prettier-ignore
  r = await D('flut zonen');
  assert.deepEqual(r, { gebiete: [], fehlt: ['usg', 'wsg', 'hqs'] });
});

test('Bavaria hatches its flood plains: between the lines it is one as well, however far they are apart', async () => {
  for (const schraffur of [6, 8, 10, 12])
    for (const schicht of ['festsetzung', 'sicherung']) {
      const [g, ...mehr] = await frage([{ ...ISAR, schicht, ring: RECHTECK(5, -300, 300, 10) }], {
          ort: BY,
          schraffur,
        }),
        wo = `${schicht}, ${schraffur} px`;
      assert.deepEqual([g.art, g.name, g.zone, mehr.length], ['usg', '', '', 0], wo);
      nah(anteil(g), (20 / 50) * (30 / 40), 0.02);
      assert.deepEqual([bei(g, 7, 8), bei(g, 3, 8), bei(g, 7, 12), bei(g, 20, -19), bei(g, 24, 9)], [1, 0, 0, 1, 1], wo); // prettier-ignore
    }
  assert.equal(anteil((await frage([{ ...ISAR, ring: GANZ }], { ort: BY }))[0]), 1);
});

test('… its water protection areas come from the federal map as before, and each says what is missing', async () => {
  const D = (gebiete, o) => wie(gebiete, { ort: BY, ...o }),
    beide = [{ ...ISAR, ring: GANZ }, { ...WSG, ring: GANZ }]; // prettier-ignore
  let r = await D(beide);
  assert.deepEqual([r.gebiete.map(g => g.art).sort(), r.fehlt], [['usg', 'wsg'], []]); // prettier-ignore
  r = await D(beide, { aus: 'lfu' });
  assert.deepEqual([r.gebiete.map(g => g.art), r.fehlt], [['wsg'], ['usg']]); // prettier-ignore
  r = await D(beide, { aus: 'bfg' });
  assert.deepEqual([r.gebiete.map(g => g.art), r.fehlt], [['usg'], ['wsg', 'hqs']]); // prettier-ignore
  assert.deepEqual(await D([]), { gebiete: [], fehlt: [] });
});

test('whose map it is', () => {
  const von = (art, land) => `${BUNDWASSER.quelle(art, land).was}: ${BUNDWASSER.quelle(art, land).von}`;
  assert.match(von('usg', 'TH'), /^Überschwemmungs- und Wasserschutzgebiete: WasserBLIcK\/BfG/);
  assert.equal(BUNDWASSER.quelle('wsg', 'TH'), BUNDWASSER.quelle('usg', 'TH'));
  assert.match(
    von('usg', 'BW'),
    /^Überschwemmungs- und Wasserschutzgebiete: Grundlage: Daten aus dem Umweltinformationssystem \(UIS\) der LUBW/
  );
  assert.equal(BUNDWASSER.quelle('wsg', 'BW'), BUNDWASSER.quelle('usg', 'BW'));
  assert.match(von('usg', 'BY'), /^Überschwemmungsgebiete: .*Bayerisches Landesamt für Umwelt/);
  assert.match(von('wsg', 'BY'), /^Wasserschutzgebiete: WasserBLIcK\/BfG/);
  for (const [art, land] of [
    ['usg', 'TH'],
    ['usg', 'BW'],
    ['usg', 'BY'],
    ['hqs', 'BY'],
  ]) {
    // prettier-ignore
    const q = BUNDWASSER.quelle(art, land);
    assert.ok(q.lizenz && /^https:/.test(q.link), land + art);
  }
});
