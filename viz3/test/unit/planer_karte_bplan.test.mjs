// Which development plans hold for a property (viz3/src/grund/karte/bplan.js), and what the adviser says to that (grund/welt/schutz_rein.js). No network: made-up answers in the form of
// the two services (Berlin, Mecklenburg-Western Pomerania), looked at on 28 December 2026.
//   node --test viz3/test/unit/planer_karte_bplan.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BPLAN } from '../../src/grund/karte/bplan.js';
import { SCHUTZREIN } from '../../src/grund/welt/schutz_rein.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { RECHTECK } from './planer_karte_bfg.mjs';

const PARK = { lat: 52.4856, lon: 13.328, bundesland: 'BE' }, // (Volkspark Wilmersdorf)
  SCHLOSS = { lat: 53.622, lon: 11.4187, bundesland: 'MV' }, // (Schlossgarten Schwerin)
  GARTEN = RECHTECK(-20, -20, 20, 20),
  WEIT = RECHTECK(-300, -300, 300, 300),
  nah = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} ± ${tol}`);
const flaeche = (ort, ring, loecher = []) => ({
  type: 'Polygon',
  coordinates: [ring, ...loecher].map(R => [...R, R[0]].map(([x, y]) => GRUNDGEO.utm(...GRUNDGEO.grad(ort, x, y), 33))),
});
// what stands in the lists: { b_bp_fs: [{ ring, …fields }], a_bp_iv: […] } or { B_Plan_wfs: […] }; aus: lists that do not answer
function dienst(ort, listen, { aus = [] } = {}) {
  const gefragt = [];
  const holen = async url => {
    gefragt.push(url);
    const typ = new URL(url).searchParams.get('TYPENAMES').split(':')[1];
    if (aus.includes(typ)) throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify({ type: 'FeatureCollection', features: (listen[typ] || []).map(({ ring = WEIT, loecher, ...properties }) => ({ type: 'Feature', geometry: flaeche(ort, ring, loecher), properties })) })); // prettier-ignore
  };
  return { holen, gefragt };
}
const BLATT = 'https://www.berlin.de/ba-charlottenburg-wilmersdorf/bebauungsplaene/9b-045.pdf',
  IX45 = { planname: 'IX-45', planartname: 'Qualifizierter B-Plan', bp_rechtsstand: 'In Kraft getreten', festsg_am: '1968-01-19', scan_www: BLATT, grund_www: BLATT.replace('9b', 'beg9b'), url_www: null }, // prettier-ignore
  IXA = { ...IX45, planname: 'IX-A', planartname: 'Einfacher B-Plan', festsg_am: '1971-07-09', grund_www: null },
  LINK = 'https://www.bauportal-mv.de/bauportal/Uebersicht/Details?type=bplan&id=1',
  NR5 = { nummer: '5', anzeigename: 'BPlan Nr. 5  Roggentin Wohngebiet Kösterbeck 4. Änderung 4. Änderung', gemeinde: [{ gemeindename: 'Roggentin' }], planart_text: 'Bebauungsplan', rechtsstand: '4000', inkrafttretensdatum: '2003-06-21 00:00:00', link: LINK }; // prettier-ignore
const berlin = (listen, o = {}) => BPLAN.fuer({ ort: PARK, grenze: o.grenze || GARTEN }, dienst(PARK, listen, o)),
  mv = (L, o = {}) => BPLAN.fuer({ ort: SCHLOSS, grenze: o.grenze || GARTEN }, dienst(SCHLOSS, { B_Plan_wfs: L }, o));

test('Berlin: the plan a property lies in, since when, and where to read it', async () => {
  const b = await berlin({ b_bp_fs: [IX45] });
  assert.match(b.stand, /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(b.plaene, [{ art: 'voll', nr: 'IX-45', jahr: 1968, anteil: 1, plan: BLATT, gruende: IX45.grund_www }]); // prettier-ignore
});

test('Mecklenburg: its name without number and village, each change once', async () => {
  const eins = async o => (await mv([{ ...NR5, ...o }])).plaene[0];
  assert.deepEqual(await eins({}), { art: '', nr: '5', name: 'Wohngebiet Kösterbeck 4. Änderung', jahr: 2003, anteil: 1, seite: LINK }); // prettier-ignore
  const schwerin = { nummer: '01.90.02, 1. Änderung', gemeinde: [{ gemeindename: 'Schwerin, Landeshauptstadt' }] };
  assert.equal((await eins({ ...schwerin, anzeigename: 'BPlan Nr. 01.90.02, 1. Änderung  Schwerin, Landeshauptstadt Busbahnhof (Burgseegalerie)' })).name, 'Busbahnhof (Burgseegalerie)'); // prettier-ignore
  // (what says nothing, and the number a machine gave)
  const name = async s => (await eins({ anzeigename: 'BPlan Nr. 5  Roggentin ' + s })).name;
  assert.equal(await name('Solarpark Neese 1 Ursprungsplan'), 'Solarpark Neese 1');
  assert.equal(await name('Plan'), undefined);
  assert.equal(await name('OT Polz Photovoltaik_PV'), 'Ortsteil Polz Photovoltaik');
  assert.match(await name('Sonstiges Sondergebiet Photovoltaik zwischen dem Redefiner Weg und der Landstraße Nummer vier'), /^Sonstiges Sondergebiet.{20,50}…$/); // prettier-ignore
  assert.equal((await eins({ nummer: '13072109-BPv-00200' })).nr, '');
  // (nothing but the number and the village; a year of the Middle Ages)
  const kahl = await eins({ anzeigename: 'BPlan Nr. 5  Roggentin ', inkrafttretensdatum: '0212-11-01 00:00:00' });
  assert.ok(!('name' in kahl) && !('jahr' in kahl), JSON.stringify(kahl));
});

test('… and its statutes are not development plans', async () => {
  const L = [['Innenbereichssatzung', 'innen'], ['Ergaenzungssatzung', 'innen'], ['Klarstellungssatzung', 'innen'], ['Aussenbereichssatzung', 'aussen'], ['Örtliche Bauvorschrift', 'vorschrift'], ['Vorhaben- und Erschließungsplan', 'vorhaben'], ['Einfacher B-Plan', 'einfach']]; // prettier-ignore
  for (const [text, art] of L) {
    const [p] = (await mv([{ ...NR5, nummer: '0', planart_text: text, anzeigename: text + ' Rühn OT Rühn', gemeinde: [{ gemeindename: 'Rühn' }] }])).plaene; // prettier-ignore
    assert.deepEqual([p.art, p.nr, p.name], [art, '', 'Ortsteil Rühn'], text);
  }
});

test('only a part of the property, and a line that merely brushes the border', async () => {
  const b = await berlin({ b_bp_fs: [{ ...IX45, ring: RECHTECK(-300, 5, 300, 300) }] }),
    [p] = b.plaene;
  nah(p.anteil, 0.375, 0.02);
  // (where, in metres, and a little beyond the border)
  assert.equal(p.flaechen.length, 1);
  const kasten = R => [0, 1].flatMap(k => [Math.min(...R.map(q => q[k])), Math.max(...R.map(q => q[k]))]);
  kasten(p.flaechen[0].umriss).forEach((v, i) => nah(v, [-25, 25, 5, 25][i], 0.6));
  const [q] = BPLAN.lies(GRUND.lies(BPLAN.trageEin({ v: 1, id: 'x', name: 'Probe', ort: PARK, grenze: GARTEN }, b)).paket.bplan); // prettier-ignore
  assert.deepEqual(q.flaechen, [{ umriss: p.flaechen[0].umriss, loecher: [] }]);
  assert.ok(JSON.stringify(b).length < 700);
  assert.ok(!('flaechen' in (await berlin({ b_bp_fs: [IX45] })).plaene[0]));
  assert.deepEqual((await berlin({ b_bp_fs: [{ ...IX45, ring: RECHTECK(18, -300, 300, 300) }] })).plaene, []);
  assert.deepEqual((await berlin({ b_bp_fs: [{ ...IX45, loecher: [RECHTECK(-60, -60, 60, 60)] }] })).plaene, []);
});

test('what no longer holds stays out; what is being made is said, unless it has been lying for decades', async () => {
  const jetzt = new Date().getFullYear(),
    neu = { planname: '4-61', planartname: 'Qualifizierter B-Plan', bp_rechtsstand: 'Im Verfahren', afs_beschl: `${jetzt - 3}-05-16` }, // prettier-ignore
    b = await berlin({ b_bp_fs: [IX45], a_bp_iv: [neu, { ...neu, planname: 'IX-9', afs_beschl: '1966-01-01' }] });
  assert.deepEqual(b.plaene.map(p => [p.nr, !!p.neu, p.jahr]), [['IX-45', false, 1968], ['4-61', true, jetzt - 3]]); // prettier-ignore
  // (in Mecklenburg a third of those in the making have no date: they are said)
  const M = [['1', '4000'], ['2', '2000'], ['3', '5000'], ['4', '50001'], ['5', '4500'], ['6', '1000', '1993-04-01 00:00:00']].map(([nummer, rechtsstand, aufstellungsbeschlussdatum]) => ({ ...NR5, nummer, rechtsstand, aufstellungsbeschlussdatum })); // prettier-ignore
  assert.deepEqual((await mv(M)).plaene.map(p => p.nr + (p.neu ? ' neu ' + (p.jahr || '?') : '')), ['1', '5', '2 neu ?']); // prettier-ignore
});

test('the strongest first: in force before in the making, then the one that covers more, then the newer; four are enough', async () => {
  const halb = RECHTECK(-300, 0, 300, 300);
  const b = await berlin({ b_bp_fs: [{ ...IXA, ring: halb }, IX45, IXA, { ...IX45, planname: 'IX-7', festsg_am: '1959-01-01' }, { ...IX45, planname: 'IX-8', festsg_am: '1958-01-01' }] }); // prettier-ignore
  assert.deepEqual(
    b.plaene.map(p => p.nr),
    ['IX-A', 'IX-45', 'IX-7', 'IX-8']
  );
});

test('asked is the box of the property, in the system of the state', async () => {
  const d = dienst(PARK, { b_bp_fs: [] });
  await BPLAN.fuer({ ort: PARK, grenze: GARTEN }, d);
  assert.equal(d.gefragt.length, 2);
  const p = new URL(d.gefragt[0]).searchParams,
    [e, n] = GRUNDGEO.utm(PARK.lon, PARK.lat, 33),
    K = p.get('BBOX').split(',');
  assert.equal(K[4], 'EPSG:25833');
  K.slice(0, 4).forEach((v, i) => nah(+v, [e - 20, n - 20, e + 20, n + 20][i], 2.5));
  assert.ok(K.slice(0, 4).every(v => /^\d+$/.test(v)));
});

test('nobody is asked where no service is known, and no answer is no statement', async () => {
  const d = dienst(PARK, {});
  assert.equal(await BPLAN.fuer({ ort: { ...PARK, bundesland: 'TH' }, grenze: GARTEN }, d), null);
  assert.equal(await BPLAN.fuer({ ort: { lat: 47, lon: 8, land: 'CH' }, grenze: GARTEN }, d), null);
  assert.equal(d.gefragt.length, 0);
  assert.equal(await berlin({ b_bp_fs: [IX45] }, { aus: ['b_bp_fs'] }), null);
  assert.equal(await BPLAN.fuer({ ort: PARK, grenze: GARTEN }, { holen: async () => new Response('<html>', { status: 200 }) }), null); // prettier-ignore
  // (the plans in the making are an extra: without them the others still hold)
  assert.equal((await berlin({ b_bp_fs: [IX45] }, { aus: ['a_bp_iv'] })).plaene.length, 1);
});

test('the packet carries them with their source, a second answer replaces the first', async () => {
  const b = await berlin({ b_bp_fs: [IX45] }),
    P = { v: 1, id: 'x', name: 'Probe', ort: PARK, grenze: GARTEN, quellen: [{ was: 'Grenze', von: 'Hand' }] },
    q = BPLAN.trageEin(BPLAN.trageEin(P, b), b);
  assert.deepEqual(q.bplan, b);
  assert.deepEqual(
    q.quellen.map(k => k.was),
    ['Grenze', 'Bebauungspläne']
  );
  assert.equal(q.quellen[1].lizenz, 'dl-de/zero-2-0');
  assert.ok(q.quellen[1].stand === b.stand && /^https:/.test(q.quellen[1].link));
  assert.deepEqual(GRUND.lies(q).paket.bplan, b);
  assert.equal(BPLAN.trageEin(P, null), P);
  assert.deepEqual([BPLAN.quelle('BE').lizenz, BPLAN.quelle('MV').von, BPLAN.quelle('TH')], ['dl-de/zero-2-0', 'Land Mecklenburg-Vorpommern', null]); // prettier-ignore
  // (asked, and nothing there: the source is named all the same)
  assert.equal(BPLAN.trageEin(P, { ...b, plaene: [] }).quellen.length, 2);
});

test('what a file or a link brings is looked at first: no markup, no address but the offices’', () => {
  const boes = [null, 7, { art: '<b>', nr: '<img src=x>4', name: 'a'.repeat(300), jahr: '1e9', anteil: 'x', plan: 'https://example.org/plan.pdf', seite: 'javascript:alert(1)' }, { nr: '4', plan: 'https://www.berlin.de.example.org/x', gruende: 'http://www.berlin.de/x', seite: LINK }]; // prettier-ignore
  const L = BPLAN.lies({ plaene: boes });
  assert.equal(L.length, 2);
  assert.deepEqual([L[0].art, L[0].nr, L[0].jahr, L[0].anteil, L[0].plan, L[0].seite], ['', 'img src=x4', 0, 1, '', '']); // prettier-ignore
  assert.ok(L[0].name.length <= 91);
  assert.deepEqual([L[1].plan, L[1].gruende, L[1].seite], ['', '', LINK]);
  assert.equal(L[1].flaechen, null);
  const wo = f => BPLAN.lies({ plaene: [{ nr: '4', anteil: 0.5, flaechen: f }] })[0].flaechen;
  assert.deepEqual([wo('x'), wo([{ umriss: [[0, 'a']] }]), wo([{ umriss: RECHTECK(0, 0, 9, 9), loecher: 7 }])], [null, [], [{ umriss: RECHTECK(0, 0, 9, 9), loecher: [] }]]); // prettier-ignore
  assert.deepEqual([BPLAN.lies(undefined), BPLAN.lies({ plaene: 'x' })], [[], []]);
});

test('one line for the page: what holds, what that means, where it stands', () => {
  const P = { art: 'voll', nr: 'IX-45', jahr: 1968, anteil: 1, plan: BLATT },
    zeile = (...plaene) => BPLAN.zeile({ stand: '2026-12-28', plaene });
  assert.equal(BPLAN.zeile({ plaene: [] }), null);
  assert.equal(BPLAN.zeile(null), null);
  const a = zeile(P);
  assert.equal(a.satz, 'Bebauungsplan IX-45');
  assert.equal(a.rat, 'Er kann festlegen, wo gebaut werden darf und was gepflanzt werden muss. Die Karte kennt nur seinen Umriss: Was genau gilt, steht im Plan.'); // prettier-ignore
  assert.deepEqual(a.plaene, [{ wort: 'Bebauungsplan IX-45, gilt seit 1968', links: [{ wort: 'Plan ansehen', link: BLATT }], flaechen: null, vorn: true }]); // prettier-ignore
  assert.equal(zeile({ ...P, anteil: 0.6 }).satz, 'Zum Teil im Bebauungsplan IX-45');
  assert.match(
    zeile({ ...P, anteil: 0.6 }).rat,
    /^Etwa 60 % deines Grundstücks gehören dazu, auf dem Bild schraffiert\. Er kann/
  );
  assert.match(zeile({ ...P, art: 'einfach' }).rat, /regelt nur einen Teil/);
  // two, or more
  const a2 = zeile(P, { ...P, nr: 'IX-A', jahr: 1971 });
  assert.equal(a2.satz, 'Bebauungspläne IX-45 und IX-A');
  assert.match(a2.rat, /^Sie können festlegen.*ihre Umrisse/);
  assert.deepEqual(
    a2.plaene.map(p => p.wort),
    ['Bebauungsplan IX-45, gilt seit 1968', 'Bebauungsplan IX-A, gilt seit 1971']
  );
  assert.equal(zeile(P, P, { ...P, nr: '' }).satz, '3 Bebauungspläne');
  // … of which one does not hold everywhere: the list shows where (planer/weiter.js)
  const teil = { ...P, nr: 'IX-A', anteil: 0.4, flaechen: [{ umriss: RECHTECK(-20, 5, 20, 20) }] },
    a3 = zeile(P, teil, { ...teil, nr: '4-61', neu: true });
  assert.match(a3.rat, /Zeig in der Liste auf einen Plan: Auf dem Bild ist dann schraffiert, wo er gilt\./);
  assert.doesNotMatch(a2.rat, /schraffiert/);
  assert.deepEqual(a3.plaene.map(p => [p.vorn, !!p.flaechen]), [[true, false], [true, true], [false, true]]); // prettier-ignore
  // in the making: alone, and beside one that holds
  const neu = { ...P, nr: '4-61', jahr: 2023, neu: true, plan: '' };
  assert.equal(zeile(neu).satz, 'Bebauungsplan 4-61, in Arbeit');
  assert.deepEqual([zeile(neu).plaene[0].wort, zeile({ ...neu, jahr: 0 }).plaene[0].wort], ['Bebauungsplan 4-61, in Arbeit seit 2023', 'Bebauungsplan 4-61, in Arbeit']); // prettier-ignore
  assert.match(zeile(neu).rat, /zurückstellen/);
  assert.doesNotMatch(zeile(neu).rat, /kann festlegen/);
  assert.equal(zeile(P, neu).satz, 'Bebauungsplan IX-45');
  // (which one is said in the list below)
  assert.match(zeile(P, neu).rat, /steht im Plan\. Solange ein neuer Plan in Arbeit ist, kann das Bauamt Vorhaben zurückstellen \(§ 15 Baugesetzbuch\)\.$/); // prettier-ignore
  assert.deepEqual(zeile(P, neu).plaene.map(p => p.wort), ['Bebauungsplan IX-45, gilt seit 1968', 'Bebauungsplan 4-61, in Arbeit seit 2023']); // prettier-ignore
  assert.deepEqual([BPLAN.vorn({ plaene: [P, neu] }).map(p => p.nr), BPLAN.vorn({ plaene: [neu] }).map(p => p.nr), BPLAN.vorn(null)], [['IX-45'], ['4-61'], []]); // prettier-ignore
  // statutes speak for themselves, and none of it is a promise
  const S = { art: 'innen', nr: '', name: 'Ortsteil Rühn', jahr: 2006, anteil: 1, seite: LINK },
    s = zeile(S);
  assert.deepEqual([s.satz, s.plaene[0].wort], ['Innenbereichssatzung „Ortsteil Rühn“', 'Innenbereichssatzung „Ortsteil Rühn“, gilt seit 2006']); // prettier-ignore
  assert.match(s.rat, /^Sie zählt das Grundstück zum bebauten Ort.*ihren Umriss.*in der Satzung\.$/);
  assert.equal(s.plaene[0].links[0].wort, 'Im Bauportal ansehen');
  assert.equal(zeile({ ...S, name: '', anteil: 0.5 }).satz, 'Zum Teil: Innenbereichssatzung');
  assert.equal(
    zeile({ ...P, art: 'vorhaben', nr: '12-34', anteil: 0.5 }).satz,
    'Zum Teil: Vorhabenbezogener Bebauungsplan 12-34'
  ); // (not „im Vorhabenbezogener …“)
  assert.equal(zeile({ ...P, art: 'einfach', nr: '12-34', anteil: 0.5 }).satz, 'Zum Teil im Bebauungsplan 12-34');
  assert.equal(zeile({ ...P, nr: '5' }, S).satz, 'Bebauungsplan 5 und Innenbereichssatzung');
  assert.equal(zeile(P, P, S).satz, '3 Pläne und Satzungen');
  assert.equal(zeile({ ...P, nr: '5', name: 'Wohngebiet Kösterbeck', jahr: 2003 }).satz, 'Bebauungsplan 5 „Wohngebiet Kösterbeck“'); // prettier-ignore
});

test('the adviser says it once, as soon as something is planned that such a plan may order', () => {
  const steht = (typ, x = 0, y = 0) => ({ id: typ, typ, x, y, az: 0, B: GBBAU.build(typ) }),
    b = { plaene: [{ art: 'voll', nr: 'IX-45', jahr: 1968, anteil: 1, plan: BLATT }] },
    rat = (dinge, x = b) => SCHUTZREIN.plan(dinge, BPLAN.lies(x));
  assert.deepEqual(rat([steht('hochbeet')]), []);
  assert.deepEqual(rat([steht('laube')], { plaene: [] }), []);
  const L = rat([steht('laube'), steht('laube', 5, 5), steht('hochbeet')]);
  assert.equal(L.length, 1);
  assert.deepEqual([L[0].id, L[0].lvl, L[0].k], [null, 'hint', 'bplan']);
  assert.match(L[0].text, /gilt: Bebauungsplan IX-45\. Sieh/);
  assert.match(L[0].grund, /§ 9 Baugesetzbuch/);
  // where it covers but a part: only for what stands in it
  const halb = { plaene: [{ ...b.plaene[0], anteil: 0.5, flaechen: [{ umriss: RECHTECK(-20, 5, 20, 20) }] }] };
  assert.deepEqual(rat([steht('laube', 0, -9), steht('hochbeet', 0, 9)], halb), []);
  const [h, ...mehr] = rat([steht('laube', 0, -9), steht('laube', 0, 12)], halb);
  assert.deepEqual([mehr.length, h.id, h.k], [0, null, 'bplan']);
  assert.equal(h.text, 'Für einen Teil des Grundstücks gilt: Bebauungsplan IX-45. Sieh vor dem Bauen hinein.'); // prettier-ignore
  // (without a site there are no places: said all the same. The place finder and the handles take what is said there for nothing new, so a place inside the plan stays green)
  assert.equal(SCHUTZREIN.plan([steht('laube', 0, -9)], BPLAN.lies(halb), { platz: false }).length, 1);
  // a statute is no plan
  const s = rat([steht('laube')], { plaene: [{ art: 'innen', nr: '', name: 'Ortsteil Rühn', jahr: 2006, anteil: 1 }] })[0]; // prettier-ignore
  assert.match(s.text, /^Für das Grundstück gilt: Innenbereichssatzung „Ortsteil Rühn“\./);
  assert.match(s.grund, /Umriss der Satzung/);
  // a plan in the making alone: only a word of care
  assert.equal(rat([steht('laube')], { plaene: [{ ...b.plaene[0], neu: true }] })[0].text, 'Bebauungsplan IX-45, in Arbeit seit 1968: Kann bald für das Grundstück gelten, frag vor dem Bauen beim Bauamt.'); // prettier-ignore
});
