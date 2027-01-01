// Protected areas of a property (viz3/src/grund/karte/schutz.js) and what the adviser says to that (grund/welt/schutz_rein.js). No network: made-up tiles.
//   node --test viz3/test/unit/planer_karte_schutz.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHUTZ } from '../../src/grund/karte/schutz.js';
import { SCHUTZREIN } from '../../src/grund/welt/schutz_rein.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { MVT } from '../../src/grund/daten/mvt.js';
import { RECHTECK, bfg } from './planer_karte_bfg.mjs';
import { bfn } from './planer_karte_bfn.mjs';

const PARK = { lat: 50.973, lon: 11.3345, bundesland: 'BB' },
  GARTEN = RECHTECK(-20, -20, 20, 20),
  nah = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} ± ${tol}`);
// the service, made up: areas { klasse, name, zone?, ring, loecher? } in metres round a place; every tile shows its part and a strip of its neighbours
function dienst(gebiete, { ort = PARK, aus = () => false } = {}) {
  const gefragt = [];
  const holen = async url => {
    const [x, y] = url
      .match(/15\/(\d+)\/(\d+)\.pbf$/)
      .slice(1)
      .map(Number);
    gefragt.push(`${x}/${y}`);
    if (aus(x, y)) throw new TypeError('Failed to fetch');
    const zu = R =>
        R.map(([a, b]) => {
          const [u, v] = GRUNDGEO.kachel(15, ...GRUNDGEO.grad(ort, a, b));
          return [Math.round((u - x) * 4096), Math.round((v - y) * 4096)].map(q =>
            Math.min(4096 + 64, Math.max(-64, q))
          );
        }),
      dinge = gebiete
        .map(({ ring, loecher = [], ...werte }) => ({
          art: 'flaeche',
          geo: [{ aussen: zu(ring), loecher: loecher.map(zu) }],
          werte,
        })) // prettier-ignore
        .filter(d => Math.abs(GBFORM.inhalt(d.geo[0].aussen)) > 0);
    return new Response(MVT.schreib({ Grenze_Flaeche: { umfang: 4096, dinge } }));
  };
  return { holen, gefragt };
}
const LSG = { klasse: 'Landschaftsschutzgebiet', name: 'LSG Ilmaue' },
  frage = (gebiete, o = {}) => SCHUTZ.fuer({ ort: o.ort || PARK, grenze: o.grenze || GARTEN }, dienst(gebiete, o));

test('a property inside a protected area: which one, and all of it', async () => {
  const s = await frage([{ ...LSG, ring: RECHTECK(-300, -300, 300, 300) }]);
  assert.match(s.stand, /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(s.gebiete, [{ art: 'lsg', name: 'Ilmaue', anteil: 1 }]);
});

test('only a part of it: how much, and where', async () => {
  const [g] = (await frage([{ ...LSG, ring: RECHTECK(-300, 5, 300, 300) }])).gebiete;
  nah(g.anteil, 0.375, 0.02);
  assert.equal(g.flaechen.length, 1);
  const y = g.flaechen[0].umriss.map(p => p[1]);
  nah(Math.min(...y), 5, 0.6);
  nah(Math.max(...y), 25, 0.6); // (a few metres beyond the border: it may still be put right)
  assert.ok(SCHUTZ.drin(g, 0, 10) && !SCHUTZ.drin(g, 0, 0));
});

test('a line of the map may miss the border by two metres: that is neither in nor half in', async () => {
  assert.deepEqual((await frage([{ ...LSG, ring: RECHTECK(18, -300, 300, 300) }])).gebiete, []);
  assert.deepEqual((await frage([{ ...LSG, ring: RECHTECK(-300, -300, 18, 300) }])).gebiete, [{ art: 'lsg', name: 'Ilmaue', anteil: 1 }]); // prettier-ignore
  // (a towel of land is as wide as that itself)
  const schmal = RECHTECK(-2, -20, 2, 20);
  assert.equal((await frage([{ ...LSG, ring: RECHTECK(-300, -300, 300, 300) }], { grenze: schmal })).gebiete[0].anteil, 1); // prettier-ignore
});

test('a village left out of the area is out', async () => {
  const mit = r => frage([{ ...LSG, ring: RECHTECK(-300, -300, 300, 300), loecher: [RECHTECK(-r, -r, r, r)] }]);
  assert.deepEqual((await mit(60)).gebiete, []);
  const [g] = (await mit(10)).gebiete;
  nah(g.anteil, 0.75, 0.02);
  assert.ok(g.flaechen[0].loecher.length === 1 && !SCHUTZ.drin(g, 0, 0) && SCHUTZ.drin(g, 15, 15));
});

test('a property on the seam of two tiles: both are asked, and no gap between them', async () => {
  const [x, y] = GRUNDGEO.kachel(15, PARK.lon, PARK.lat),
    [lon] = GRUNDGEO.kachelGrad(15, Math.floor(x), Math.floor(y)),
    ort = { ...PARK, lon },
    D = dienst([{ ...LSG, ring: RECHTECK(-300, -300, 300, 300) }], { ort }),
    s = await SCHUTZ.fuer({ ort, grenze: GARTEN }, D);
  assert.equal(new Set(D.gefragt).size, 2);
  assert.deepEqual(s.gebiete, [{ art: 'lsg', name: 'Ilmaue', anteil: 1 }]);
});

test('names without what the kind says already', async () => {
  const wie = async (klasse, name, zone) => (await frage([{ klasse, name, ...(zone && { zone }), ring: RECHTECK(-300, -300, 300, 300) }])).gebiete.map(g => [g.art, g.name, g.zone].filter(Boolean).join(' | ')).join(); // prettier-ignore
  assert.equal(await wie('Naturschutzgebiet', 'Naturschutzgebiet "Hammelsberg und Atzbüsch bei Perl" (N 6504-301)'), 'nsg | Hammelsberg und Atzbüsch bei Perl'); // prettier-ignore
  assert.equal(await wie('Geschützter Landschaftsbestandteil', 'GLB Adonishang bei Straußfurt'), 'glb | Adonishang bei Straußfurt'); // prettier-ignore
  assert.equal(await wie('Naturdenkmal', 'ND Felsenschlag'), 'nd | Felsenschlag');
  assert.equal(await wie('Vogelschutzgebiet', 'Vogelschutzgebiet Drömling'), 'spa | Drömling');
  assert.equal(await wie('Landschaftsschutzgebiet', 'Landschaftsschutzgebiet'), 'lsg');
  assert.equal(await wie('Wasserschutzgebiet', 'Kaulsdorf', 'Zone IIIa'), 'wsg | Kaulsdorf | III a');
  assert.equal(await wie('Wasserschutzgebiet', 'WSG Billstedt', 'Zone I'), 'wsg | Billstedt | I');
});

test('what asks nothing of a garden is left out: nature parks, the wide belt of a biosphere reserve', async () => {
  const ring = RECHTECK(-300, -300, 300, 300),
    B = zone => ({ klasse: 'Biosphärenreservat', name: 'Thüringer Wald', zone, ring }),
    arten = async G => (await frage(G)).gebiete.map(g => g.art).join();
  assert.equal(await arten([{ klasse: 'Naturpark', name: 'Westhavelland', ring }, B('Entwicklungszone'), B('Attribut trifft nicht zu'), { klasse: 'Truppenübungsplatz, Standortübungsplatz', name: 'X', ring }]), ''); // prettier-ignore
  assert.equal(await arten([B('Pflegezone')]), 'br');
});

test('several at once: the strictest first', async () => {
  const ring = RECHTECK(-300, -300, 300, 300),
    s = await frage([{ klasse: 'Wasserschutzgebiet', name: 'Kladow', zone: 'Zone III', ring }, { klasse: 'Vogelschutzgebiet', name: 'Grunewald', ring }, { ...LSG, ring }, { klasse: 'Naturschutzgebiet', name: 'Barssee', ring }]); // prettier-ignore
  assert.deepEqual(s.gebiete.map(g => g.art), ['nsg', 'lsg', 'spa', 'wsg']); // prettier-ignore
});

test('nothing there is an answer, no answer is none, and abroad nobody is asked', async () => {
  assert.deepEqual((await frage([])).gebiete, []);
  assert.equal(await frage([{ ...LSG, ring: GARTEN }], { aus: () => true }), null);
  const D = dienst([]);
  assert.equal(await SCHUTZ.fuer({ ort: { lat: 47.4, lon: 9.7 }, grenze: GARTEN }, D), null);
  assert.equal(D.gefragt.length, 0);
  // a tile that does not exist (the sea): nothing there
  assert.deepEqual((await SCHUTZ.fuer({ ort: PARK, grenze: GARTEN }, { holen: async () => new Response(null, { status: 404 }) })).gebiete, []); // prettier-ignore
});

test('into the packet, once, with its source; it passes the check of the garden file', async () => {
  const s = await frage([{ ...LSG, ring: RECHTECK(-300, 5, 300, 300) }]),
    p = {
      v: 1,
      id: 'g1',
      name: 'Park',
      ort: PARK,
      grenze: GARTEN,
      quellen: [{ was: 'Grenze', von: 'x' }],
    },
    q = SCHUTZ.trageEin(SCHUTZ.trageEin(p, s), s);
  assert.deepEqual(q.quellen.map(k => k.was), ['Grenze', 'Schutzgebiete']); // prettier-ignore
  assert.match(JSON.stringify(q.quellen[1]), /GeoBasis-DE.*BKG.*CC BY 4\.0/);
  assert.equal(SCHUTZ.trageEin(p, null), p);
  assert.deepEqual(GRUND.lies(q).paket.schutz, s);
});

// ---------------- the other maps: the waters, and the landscape protection areas where the first does not have them ----------------
const FLUT = { schicht: 15, Name: 'Null', thematicIdentifier: 'x', specialisedZoneType: 'establishedFloodplain' },
  WSG = { schicht: 1, Name: 'WSG Mühltal', thematicIdentifier: 'x' },
  WEIT = RECHTECK(-300, -300, 300, 300),
  // all services: the tiles with the areas of nature, the BfG (or the state) with those of water, the BfN with the landscape protection areas (lsg)
  beide = (natur, wasser, { land = 'TH', lsg = [], ...o } = {}) => {
    const ort = { ...PARK, bundesland: land },
      A = dienst(natur, { ort }),
      B = bfg(wasser, { ort, ...o }),
      C = bfn(lsg, { ort, ...o });
    if (o.gefragt) o.gefragt.push(B.gefragt, C.gefragt);
    return [{ ort, grenze: o.grenze || GARTEN }, { holen: (url, x) => (/bfn\.de/.test(url) ? C : /bafg|lubw|lfu/.test(url) ? B : A).holen(url, x), pixel: B.pixel, zuerst: o.zuerst }]; // prettier-ignore
  };

test('flood plains and water protection areas come along, each once and with where it lies', async () => {
  const s = await SCHUTZ.fuer(...beide([{ ...LSG, ring: WEIT }], [{ ...FLUT, ring: RECHTECK(-300, -300, 300, -10) }, { ...WSG, ring: WEIT }], { land: 'SN' })); // prettier-ignore
  assert.deepEqual(s.gebiete.map(g => [g.art, g.name]), [['lsg', 'Ilmaue'], ['usg', ''], ['wsg', 'Mühltal']]); // prettier-ignore
  const [, flut, wasser] = s.gebiete;
  nah(flut.anteil, 0.25, 0.02);
  assert.ok(SCHUTZ.drin(flut, 0, -15) && !SCHUTZ.drin(flut, 0, 0));
  assert.deepEqual([wasser.anteil, wasser.flaechen], [1, undefined]);
});

test('Berlin and Hamburg name the zones of their water protection areas in the first map: the second is left aside', async () => {
  const natur = [{ klasse: 'Wasserschutzgebiet', name: 'Wuhlheide', zone: 'Zone II', ring: WEIT }],
    s = await SCHUTZ.fuer(
      ...beide(
        natur,
        [
          { ...WSG, ring: WEIT },
          { ...FLUT, ring: WEIT },
        ],
        { land: 'BE' }
      )
    );
  assert.deepEqual(s.gebiete.map(g => [g.art, g.name, g.zone]), [['usg', '', undefined], ['wsg', 'Wuhlheide', 'II']]); // prettier-ignore
});

test('eleven states do not hand their landscape protection areas on to the first map: there the BfN has them', async () => {
  const lsg = [{ name: 'LSG "Ilmaue"', ring: RECHTECK(-900, 5, 900, 900) }],
    s = await SCHUTZ.fuer(...beide([], [], { lsg }));
  assert.deepEqual(s.gebiete.map(g => [g.art, g.name, g.zone]), [['lsg', 'Ilmaue', undefined]]); // prettier-ignore
  nah(s.gebiete[0].anteil, 0.375, 0.02);
  assert.ok(SCHUTZ.drin(s.gebiete[0], 0, 10) && !SCHUTZ.drin(s.gebiete[0], 0, 0));
  assert.deepEqual(s.fehlt, []);
  // what the first map shows of them there comes from next door: said once, by the map that has all
  assert.equal((await SCHUTZ.fuer(...beide([{ ...LSG, ring: WEIT }], [], { lsg }))).gebiete.length, 1);
  assert.deepEqual((await SCHUTZ.fuer(...beide([{ ...LSG, ring: WEIT }], [], { lsg, aus: 'wfs wms' }))).gebiete.map(g => g.anteil), [1]); // prettier-ignore
});

test('… the other five have them in the first map, exact and with their zones: the BfN is not asked', async () => {
  for (const land of ['BB', 'BE', 'HH', 'SN', 'ST']) {
    const gefragt = [],
      s = await SCHUTZ.fuer(...beide([{ ...LSG, ring: WEIT }], [], { land, gefragt, lsg: [{ name: 'X', ring: WEIT }] })); // prettier-ignore
    assert.deepEqual([s.gebiete.map(g => g.name), gefragt[1]], [['Ilmaue'], []], land);
  }
});

test('Baden-Württemberg and Bavaria: their own maps of the waters', async () => {
  const flut = [{ bei: 'flut', schicht: 1, ring: RECHTECK(-300, 5, 300, 300) }, { bei: 'lfu', schicht: 'festsetzung', ring: RECHTECK(-300, 5, 300, 300) }], // prettier-ignore
    zone = [{ bei: 'zonen', schicht: 0, STATUS: 'festgesetzt', WSG: 'WSG-1-Au', ZONE: 'Zone IIB', ring: WEIT }];
  for (const land of ['BW', 'BY']) {
    const { gebiete: G } = await SCHUTZ.fuer(...beide([], [...flut, ...zone, { ...WSG, ring: WEIT }], { land })),
      [u, w] = G;
    assert.deepEqual([u.art, w.art, w.name, w.zone, G.length], land === 'BW' ? ['usg', 'wsg', 'Au', 'II b', 2] : ['usg', 'wsg', 'Mühltal', undefined, 2]); // prettier-ignore
    nah(u.anteil, 0.375, 0.03);
  }
  // (the outer half of the inner zone: huts are forbidden there as well)
  assert.deepEqual(SCHUTZ.lies({ gebiete: ['I', 'II', 'II b', 'III', 'III a'].map(zone => ({ art: 'wsg', zone })) }).map(g => g.streng), [true, true, true, false, false]); // prettier-ignore
});

test('it says what it could not know there', async () => {
  const fehlt = async (land, o) => (await SCHUTZ.fuer(...beide([], [], { land, ...o }))).fehlt;
  for (const land of ['BE', 'TH', 'BY', 'NW']) assert.deepEqual(await fehlt(land), [], land);
  assert.deepEqual(await fehlt('BW'), ['hqs']);
  // one of the maps gives no answer: the others count all the same
  assert.deepEqual(await fehlt('TH', { aus: 'wfs wms' }), ['lsg']);
  assert.deepEqual(await fehlt('SN', { aus: 'identify' }), ['usg', 'wsg', 'hqs']);
  assert.deepEqual(await fehlt('BE', { aus: 'identify' }), ['usg', 'hqs']);
  assert.deepEqual(await fehlt('BY', { aus: 'lfu' }), ['usg']);
  // whoever reads the packet later gets that, and for one from before what was known then
  assert.deepEqual(SCHUTZ.fehlt('BY', { gebiete: [], fehlt: ['lsg', 'usg', '<b>', 7] }), ['lsg', 'usg']);
  assert.deepEqual(SCHUTZ.fehlt('SN', { gebiete: [] }), ['usg', 'wsg', 'hqs']);
  assert.deepEqual(SCHUTZ.fehlt(''), []);
});

test('what the first map knows is told at once, what the others know as soon as it is there', async () => {
  const zuerst = [],
    NSG = { klasse: 'Naturschutzgebiet', name: 'Au', ring: WEIT },
    s = await SCHUTZ.fuer(...beide([NSG], [{ ...FLUT, ring: WEIT }], { lsg: [{ name: 'Ilmaue', ring: WEIT }], zuerst: q => zuerst.push(q) })), // prettier-ignore
    arten = q => q.gebiete.map(g => g.art).join();
  assert.deepEqual([arten(zuerst[0]), zuerst[0].fehlt], ['nsg', ['lsg', 'usg', 'wsg', 'hqs']]);
  // (whichever of the two comes first)
  assert.equal(zuerst.length, 2);
  assert.ok(['nsg,lsg', 'nsg,usg'].includes(arten(zuerst[1])), arten(zuerst[1]));
  assert.ok(zuerst[1].fehlt.length < 4 && zuerst[1].fehlt.length > 0);
  assert.deepEqual([arten(s), s.fehlt], ['nsg,lsg,usg', []]);
});

test('into the packet: every map that answered is a source, no other', async () => {
  const p = land => ({ ort: { ...PARK, bundesland: land }, grenze: GARTEN, quellen: [] }),
    was = async (land, o) => SCHUTZ.trageEin(p(land), await SCHUTZ.fuer(...beide([], [{ ...FLUT, ring: WEIT }], { land, ...o }))).quellen.map(q => q.was); // prettier-ignore
  assert.deepEqual(await was('SN'), ['Schutzgebiete', 'Überschwemmungs- und Wasserschutzgebiete']);
  assert.deepEqual(await was('SN', { aus: 'export' }), ['Schutzgebiete']);
  assert.deepEqual(await was('TH'), ['Schutzgebiete', 'Landschaftsschutzgebiete', 'Überschwemmungs- und Wasserschutzgebiete']); // prettier-ignore
  assert.deepEqual(await was('TH', { aus: 'wfs wms' }), ['Schutzgebiete', 'Überschwemmungs- und Wasserschutzgebiete']);
  assert.deepEqual(await was('BY'), ['Schutzgebiete', 'Landschaftsschutzgebiete', 'Überschwemmungsgebiete', 'Wasserschutzgebiete']); // prettier-ignore
  assert.deepEqual(await was('BY', { aus: 'bfg' }), ['Schutzgebiete', 'Landschaftsschutzgebiete', 'Überschwemmungsgebiete']); // prettier-ignore
  assert.deepEqual(await was('BW'), ['Schutzgebiete', 'Landschaftsschutzgebiete', 'Überschwemmungs- und Wasserschutzgebiete']); // prettier-ignore
  // asked once more: no source twice
  const s = await SCHUTZ.fuer(...beide([], [{ ...FLUT, ring: WEIT }])),
    q = SCHUTZ.trageEin(SCHUTZ.trageEin(p('TH'), s), s);
  assert.equal(q.quellen.length, 3);
  assert.match(JSON.stringify(q.quellen[1]), /Bundesamt für Naturschutz.*GeoNutzV.*\d{4}-\d\d-\d\d/);
  assert.match(JSON.stringify(q.quellen[2]), /WasserBLIcK\/BfG.*CC BY 4\.0.*\d{4}-\d\d-\d\d/);
  // (one from before says nothing of what was missing: only the first map had been asked then)
  assert.deepEqual(SCHUTZ.trageEin(p('TH'), { stand: '2026-12-27', gebiete: [] }).quellen.map(k => k.was), ['Schutzgebiete']); // prettier-ignore
});

// ---------------- what is said ----------------
const im = (art, name = 'Ilmaue', mehr = {}) => ({ stand: '2026-12-28', gebiete: [{ art, name, anteil: 1, ...mehr }] }),
  worte = s => SCHUTZ.saetze(s, 'SN').map(z => [z.satz, z.rat].join(' ')).join(' '); // prettier-ignore

test('beside the map: where the property lies, what that means, and the law to read', () => {
  const [z] = SCHUTZ.saetze(im('lsg'));
  assert.equal(z.satz, 'Liegt im Landschaftsschutzgebiet „Ilmaue“');
  assert.match(z.rat, /^Für Bauten, Zäune und Erdarbeiten.*Naturschutzbehörde/);
  assert.deepEqual([z.wort, z.link], ['§ 26 BNatSchG', 'https://www.gesetze-im-internet.de/bnatschg_2009/__26.html']);
  assert.match(worte(im('lsg', 'Ilmaue', { anteil: 0.42 })), /^Zum Teil im Landschaftsschutzgebiet „Ilmaue“ Etwa 42 % deines Grundstücks gehören dazu, auf dem Bild schraffiert\. Für Bauten/); // prettier-ignore
  assert.match(worte(im('nsg')), /im Naturschutzgebiet „Ilmaue“.*verboten/);
  assert.match(worte(im('lsg', '')), /^Liegt im Landschaftsschutzgebiet Für /);
  assert.match(worte(im('wsg', 'Kladow', { zone: 'III a' })), /im Wasserschutzgebiet „Kladow“, Zone III a .*Brunnen.*Wasserbehörde/); // prettier-ignore
  assert.deepEqual(SCHUTZ.saetze({ stand: 'x', gebiete: [] }), []);
  assert.deepEqual(SCHUTZ.saetze(null), []);
});

test('several areas of nature: the strictest speaks, the others are named; water speaks for itself', () => {
  const s = { stand: 'x', gebiete: [['lsg', 'Grunewald'], ['ffh', 'Grunewald'], ['wsg', 'Beelitzhof']].map(([art, name]) => ({ art, name, anteil: 1 })) }, // prettier-ignore
    Z = SCHUTZ.saetze(s);
  assert.equal(Z.length, 2);
  assert.match(Z[0].satz, /Landschaftsschutzgebiet „Grunewald“/);
  assert.match(Z[0].rat, /Auch im FFH-Gebiet „Grunewald“\./);
  s.gebiete[1].anteil = 0.06;
  assert.match(SCHUTZ.saetze(s)[0].rat, /Zum Teil auch im FFH-Gebiet „Grunewald“\./);
  assert.match(Z[1].satz, /Wasserschutzgebiet/);
});

test('… and whose map says so: the waters come from the federal one, two city states name theirs themselves', () => {
  const s = { stand: 'x', gebiete: [['lsg', 'Grunewald'], ['usg', ''], ['wsg', 'Beelitzhof']].map(([art, name]) => ({ art, name, anteil: 1 })) }, // prettier-ignore
    von = land => SCHUTZ.saetze(s, land).map(z => z.quellen.map(q => `${q.von.slice(0, 12)} ${q.lizenz}`));
  assert.deepEqual(von('SN'), [['© GeoBasis-D CC BY 4.0'], ['WasserBLIcK/ CC BY 4.0']]);
  assert.deepEqual(von('BE'), [['© GeoBasis-D CC BY 4.0'], ['WasserBLIcK/ CC BY 4.0', '© GeoBasis-D CC BY 4.0']]);
  assert.deepEqual(von('TH'), [['Bundesamt fü GeoNutzV'], ['WasserBLIcK/ CC BY 4.0']]);
  assert.deepEqual(von('BW')[1], ['Grundlage: D Nutzungsvereinbarung der LUBW']);
  assert.deepEqual(von('BY')[1], ['Bayerisches  CC BY-SA 4.0', 'WasserBLIcK/ CC BY 4.0']);
  for (const land of ['BE', 'TH', 'BW', 'BY'])
    assert.ok(
      SCHUTZ.saetze(s, land).every(z => z.quellen.every(q => /^https:/.test(q.link))),
      land
    );
});

test('… where only a part lies in it and the map is the coarse one, it says that its line may be off', () => {
  const rat = (land, o) => SCHUTZ.saetze(im('lsg', 'Ilmaue', { anteil: 0.42, ...o }), land)[0].rat;
  // (paper has no picture beside it: whoever prints says in words where that part lies)
  const [papier] = SCHUTZ.saetze(im('lsg', 'Ilmaue', { anteil: 0.42 }), 'BE', { teil: (p, g) => `${p} % ${g.name}.` });
  assert.match(papier.rat, /^42 % Ilmaue\. Für Bauten/);
  assert.match(rat('TH'), /auf dem Bild schraffiert\. Die Grenze kann einige Meter anders liegen, diese Karte ist nicht so genau\. Für Bauten/); // prettier-ignore
  assert.doesNotMatch(rat('SN'), /einige Meter/);
  assert.doesNotMatch(rat('TH', { anteil: 1 }), /einige Meter/);
});

test('in a flood plain: what the water may do there, and what is forbidden without leave', () => {
  const [z] = SCHUTZ.saetze(im('usg', ''));
  assert.equal(z.satz, 'Liegt im Überschwemmungsgebiet');
  assert.match(z.rat, /Hochwasser.*Mauern.*Hecken.*Wasserbehörde/);
  assert.deepEqual([z.wort, z.link], ['§ 78a WHG', 'https://www.gesetze-im-internet.de/whg_2009/__78a.html']);
  assert.deepEqual([z.offen, z.wasser, SCHUTZ.saetze(im('lsg'))[0].wasser], [false, true, false]); // (its name says enough; the side has little room)
  assert.equal(SCHUTZ.saetze(im('nsg'))[0].offen, true);
  // the waters speak with one voice, the flood first
  const s = { stand: 'x', gebiete: [['wsg', 'Mühltal'], ['usg', ''], ['hqs', 'Bad Berka']].map(([art, name]) => ({ art, name, anteil: 1 })) }, // prettier-ignore
    Z = SCHUTZ.saetze(s);
  assert.equal(Z.length, 1);
  assert.match(Z[0].satz, /Überschwemmungsgebiet/);
  assert.match(Z[0].rat, /Auch im Wasserschutzgebiet „Mühltal“\. Auch im Heilquellenschutzgebiet „Bad Berka“\./);
});

test('a water protection area whose zone the map does not know: it says so', () => {
  assert.match(worte(im('wsg', 'Mühltal')), /Zone.*weiß die Karte nicht.*Brunnen.*Wasserbehörde/);
  assert.doesNotMatch(worte(im('wsg', 'Mühltal', { zone: 'III' })), /weiß die Karte nicht/);
  assert.match(worte(im('hqs', 'Bad Berka')), /Heilquellenschutzgebiet „Bad Berka“.*Brunnen/);
});

const ding = (id, typ, x = 0, y = 0) => ({ id, typ, x, y, az: 0, B: GBBAU.build(typ, {}) }),
  rat = (dinge, s, o = {}) => SCHUTZREIN.rat(dinge, SCHUTZ.lies(s), { platz: true, ...o });

test('in the garden: one hint for the whole plan as soon as something is planned that asks for leave', () => {
  const s = im('lsg');
  for (const typ of ['laube', 'pergola', 'zaun', 'teich', 'trockenmauer', 'vs-toilette']) {
    const L = rat([ding(1, typ), ding(2, 'laube', 9, 9)], s);
    assert.equal(L.length, 1, typ);
    assert.equal(L[0].id, null);
    assert.equal(L[0].lvl, 'hint');
    assert.match(L[0].text, /Landschaftsschutzgebiet „Ilmaue“/);
    assert.match(L[0].grund, /§ 26 Bundesnaturschutzgesetz/);
  }
  // beds, benches, a hedge: nobody has to be asked
  assert.deepEqual(rat([ding(1, 'gartenbank'), ding(2, 'gemuese'), ding(3, 'hecke'), ding(4, 'hochbeet')], s), []);
  assert.deepEqual(rat([], s), []);
  // (said without a place, too: so the place finder does not colour the whole garden for it)
  assert.equal(rat([ding(1, 'laube')], s, { platz: false }).length, 1);
});

test('only a part is protected: only what stands there is spoken of, and the place finder knows where', () => {
  const s = im('lsg', 'Ilmaue', { anteil: 0.4, flaechen: [{ umriss: RECHTECK(-25, 5, 25, 25) }] }),
    L = rat([ding(1, 'laube', 0, -10), ding(2, 'laube', 0, 12)], s);
  assert.deepEqual(L.map(w => [w.id, w.lvl]), [[2, 'hint']]); // prettier-ignore
  assert.match(L[0].text, /^[^:]+: Steht im Landschaftsschutzgebiet „Ilmaue“/);
  assert.equal(L[0].kurz, 'im Landschaftsschutzgebiet');
  assert.deepEqual(rat([ding(2, 'laube', 0, 12)], s, { platz: false }), []);
  // half in is in
  assert.equal(rat([ding(3, 'laube', 0, 4)], s).length, 1);
});

test('where nothing may be changed at all every plan is warned of', () => {
  for (const art of ['nsg', 'np', 'br', 'nd', 'glb']) {
    const [w] = rat([ding(1, 'gemuese')], im(art));
    assert.equal(w.lvl, 'warn', art);
    assert.match(w.text, /verboten/);
  }
});

test('a water protection area: wells, toilets and huts ask the water board, near the well house nearly all is forbidden', () => {
  const weit = im('wsg', 'Kladow', { zone: 'III a' }),
    eng = im('wsg', 'Kladow', { zone: 'II' });
  for (const typ of ['vs-brunnen', 'vs-toilette', 'laube']) assert.equal(rat([ding(1, typ)], weit)[0].lvl, 'hint', typ);
  assert.deepEqual(rat([ding(1, 'zaun'), ding(2, 'gartenbank')], weit), []);
  assert.equal(rat([ding(1, 'laube')], eng)[0].lvl, 'warn');
  assert.match(rat([ding(1, 'laube')], weit)[0].grund, /§ 52 Wasserhaushaltsgesetz/);
});

test('in a flood plain: huts, walls, fences, hedges and earthworks are warned of, beds and trees are not', () => {
  const s = im('usg', '');
  for (const typ of [
    'laube',
    'werkschuppen',
    'trockenmauer',
    'mauer-frei',
    'zaun',
    'sichtschutz',
    'hecke',
    'huegel-frei',
    'teich',
    'holzlager',
  ]) {
    // prettier-ignore
    const L = rat([ding(1, typ)], s);
    assert.deepEqual(L.map(w => [w.id, w.lvl, w.k]), [[null, 'warn', 'hochwasser']], typ); // prettier-ignore
    assert.match(L[0].text, /Überschwemmungsgebiet/);
    assert.match(L[0].grund, /§§ 78 und 78a Wasserhaushaltsgesetz.*Wasserbehörde/);
  }
  assert.deepEqual(rat([ding(1, 'gemuese'), ding(2, 'gartenbank'), ding(3, 'stauden'), ding(4, 'platten')], s), []);
  // only a part of the property: what stands in it
  const teil = im('usg', '', { anteil: 0.4, flaechen: [{ umriss: RECHTECK(-25, 5, 25, 25) }] }),
    [w, ...mehr] = rat([ding(1, 'laube', 0, -10), ding(2, 'laube', 0, 12)], teil);
  assert.deepEqual([w.id, w.kurz, mehr.length], [2, 'im Überschwemmungsgebiet', 0]);
});

test('flood and water protection are two matters; round a healing spring only wells ask', () => {
  const s = { stand: 'x', gebiete: [...im('usg', '').gebiete, ...im('wsg', 'Mühltal').gebiete] };
  assert.deepEqual(rat([ding(1, 'laube')], s).map(w => w.k), ['hochwasser', 'wasserschutz']); // prettier-ignore
  assert.deepEqual(rat([ding(1, 'laube')], im('hqs', 'Bad Berka')), []);
  assert.deepEqual(rat([ding(1, 'vs-brunnen')], im('hqs', 'Bad Berka')).map(w => w.k), ['wasserschutz']); // prettier-ignore
});

test('nature and water at once are two matters', () => {
  const s = { stand: 'x', gebiete: [...im('lsg').gebiete, ...im('wsg', 'Kladow', { zone: 'III' }).gebiete] };
  assert.deepEqual(rat([ding(1, 'laube')], s).map(w => w.k), ['schutzgebiet', 'wasserschutz']); // prettier-ignore
});

test('its line in the plan: only inside the property, and the name on the side that is protected', () => {
  const [g] = SCHUTZ.lies(im('lsg', 'X', { anteil: 0.4, flaechen: [{ umriss: [[-25, 25], [-25, 5], [0, 5], [25, 5], [25, 25]] }] })), // prettier-ignore
    { wege, schild } = SCHUTZREIN.linie(g, GARTEN);
  assert.equal(wege.length, 1);
  assert.ok(wege[0].length <= 3 && wege[0].every(p => Math.abs(p[1] - 5) < 0.01));
  nah(Math.min(...wege[0].map(p => p[0])), -20, 0.6);
  nah(Math.max(...wege[0].map(p => p[0])), 20, 0.6);
  nah(schild.x, 0, 0.6);
  nah(schild.y, 5, 0.01);
  assert.ok(SCHUTZ.drin(g, schild.x + schild.nx, schild.y + schild.ny) && Math.abs(schild.nx) < 0.01);
  // an island that is not protected: its shore, all the way round
  const [mit] = SCHUTZ.lies(im('lsg', 'X', { anteil: 0.9, flaechen: [{ umriss: RECHTECK(-25, -25, 25, 25), loecher: [RECHTECK(-6, -6, 6, 6)] }] })), // prettier-ignore
    L = SCHUTZREIN.linie(mit, GARTEN);
  assert.equal(L.wege.length, 1);
  nah(GBFORM.laenge(L.wege[0]), 48, 0.6);
  assert.deepEqual(SCHUTZREIN.linie(SCHUTZ.lies(im('lsg'))[0], GARTEN), { wege: [], schild: null });
});

test('where the map does not know the landscape protection areas, the word on the permit says so', () => {
  const L = [{ id: null, lvl: 'hint', k: 'aussenbereich', text: 'A', grund: 'B.' }, { id: 1, lvl: 'warn', k: 'grenze-3m', text: 'C', grund: 'D' }], // prettier-ignore
    da = { stand: 'x', gebiete: [] };
  assert.match(SCHUTZREIN.ergaenze(L, da, 'HE')[0].grund, /^B\. Landschaftsschutzgebiete .* Hessen/);
  assert.equal(SCHUTZREIN.ergaenze(L, da, 'HE')[1], L[1]);
  assert.equal(L[0].grund, 'B.');
  assert.deepEqual(SCHUTZREIN.ergaenze(L, da, 'BE'), L);
  assert.deepEqual(SCHUTZREIN.ergaenze(L, undefined, ''), L);
});

test('a file or a link may bring anything: what makes no sense is not said, and no markup gets through', () => {
  for (const s of [
    undefined,
    null,
    7,
    'x',
    {},
    { gebiete: 'x' },
    { gebiete: [null, 7, {}, { art: 'burg', name: 'X' }] },
  ]) {
    assert.deepEqual(SCHUTZ.saetze(s), []);
    assert.deepEqual(rat([ding(1, 'laube')], s), []);
  }
  const boese = im('lsg', '<img src=x onerror=alert(1)>' + 'x'.repeat(400), { zone: '<b>' });
  assert.doesNotMatch(worte(boese) + JSON.stringify(rat([ding(1, 'laube')], boese)), /[<>]/);
  assert.ok(worte(boese).length < 400);
  assert.equal(rat([ding(1, 'laube')], im('lsg', 'X', { anteil: 0.5, flaechen: [{ umriss: 'x' }, { umriss: [[0, 0], [NaN, 1], [2, 2]] }] })).length, 0); // prettier-ignore
});
