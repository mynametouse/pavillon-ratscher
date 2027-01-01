// Everything at once (src/grund/daten/daten.js) against a made-up place that answers like the services (daten/muster.js). docs/planer/daten.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { NETZ } from '../../src/grund/daten/netz.js';
import { PASSEND } from '../../src/grund/daten/passend.js';

const ORT = { lat: 52.4042, lon: 13.0385 };
const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b} (± ${tol})`);
const hole = (m, o = {}) => DATEN.hole({ ort: m.ort, grenze: m.grenze }, { daecher: true, holen: m.holen, entziffere: MUSTER.entziffere, pause: async () => {}, stand: '2026-12-27', ...o }); // prettier-ignore

test('a whole place: houses, ground, ways, water, hedge, trees – each once, and the packet is sound', async () => {
  const m = MUSTER.ort(ORT),
    sagt = [],
    r = await hole(m, { meldung: (t, a) => sagt.push([t, a]) }),
    p = DATEN.paket({ id: 'probe', name: 'Probe', ort: m.ort, grenze: m.grenze }, r),
    g = GRUND.lies(p);
  assert.deepEqual(g.fehler, []);
  assert.deepEqual(g.hinweise, []);
  assert.deepEqual(r.hinweise, []);
  const zahl = L => L.reduce((o, d) => ((o[d.typ] = (o[d.typ] || 0) + 1), o), {}),
    B = zahl(r.bestand);
  assert.equal(B.haus, 2, JSON.stringify(B));
  assert.equal(B.baum, 3);
  assert.equal(B.hecke, 1);
  assert.equal(B.zaun, 1);
  assert.equal(B.weg, 1); // the garden path, known to OSM alone
  assert.equal(r.umgebung.haeuser.length, 7);
  assert.equal(r.umgebung.wege.filter(w => w.art === 'strasse').length, 1); // known to both, once
  assert.ok(r.umgebung.wasser.length >= 1);
  assert.ok(r.umgebung.flaechen.some(f => f.art === 'wald'));
  // the houses of the official source have roofs, those of the map did not come a second time
  const haus = r.bestand.find(d => d.typ === 'haus');
  assert.equal(haus.quelle, 'lod2');
  assert.equal(haus.dach, 'sattel');
  assert.ok(haus.flaechen.length === 2);
  assert.ok(r.umgebung.haeuser.every(h => h.quelle === 'lod2' && !h.kennung));
  // heights count from the ground in the middle of a house, wherever the source counts from: here the lowest ground along its walls
  const H = GRUND.hoehe(g.paket),
    mitte = P => [0, 1].map(k => P.reduce((s, q) => s + q[k], 0) / P.length);
  for (const d of m.haeuser) {
    const f = [...g.paket.bestand.filter(b => b.typ === 'haus'), ...g.paket.umgebung.haeuser].find(b => Math.hypot(mitte(b.grundriss)[0] - d.x, mitte(b.grundriss)[1] - d.y) < 0.5), // prettier-ignore
      tief = Math.min(...f.grundriss.map(q => m.hoehe(...q))),
      hier = p.ort.hoehe + H(...mitte(f.grundriss));
    nah(hier + f.first, tief + d.first, 0.2, d.kennung + ' ridge');
    nah(hier + f.traufe, tief + d.traufe, 0.2, d.kennung + ' eaves');
    if (f.flaechen)
      nah(hier + Math.max(...f.flaechen.flat().map(q => q[2])), tief + d.first, 0.2, d.kennung + ' faces');
  }
  // the ground as it was made up
  const h = GRUND.hoehe(g.paket);
  for (const [x, y] of [[0, 0], [10, -20], [-12, 20], [100, 90]]) assert.ok(Math.abs(p.ort.hoehe + h(x, y) - m.hoehe(x, y)) < 0.25, `${x} ${y}`); // prettier-ignore
  // sources with names, and how much it took
  assert.equal(r.quellen.length, 4);
  for (const q of r.quellen) assert.ok(q.was && q.von && q.lizenz && /^https:/.test(q.link), JSON.stringify(q));
  assert.ok(r.messung.anfragen >= 6 && r.messung.bytes > 1000);
  assert.ok(DATEN.groesse(p) < 120000, DATEN.groesse(p));
  // the bar only goes forward and ends at 1
  assert.ok(sagt.every((s, i) => !i || s[1] >= sagt[i - 1][1] - 1e-9));
  assert.equal(sagt.at(-1)[1], 1);
});

for (const [host, was] of [
  ['sgx.geodatenzentrum.de', r => r.gelaende && !r.umgebung.haeuser.some(h => h.quelle === 'lod2') && r.bestand.some(d => d.typ === 'baum')], // prettier-ignore
  ['tiles.mapterhorn.com', r => !r.gelaende && r.bestand.some(d => d.typ === 'haus')],
  ['overpass.private.coffee', r => r.bestand.some(d => d.typ === 'baum')], // (the second server answers)
])
  test(`${host} is down: the rest is there, with a sentence`, async () => {
    const m = MUSTER.ort(ORT);
    m.aus.add(host);
    const r = await hole(m);
    assert.ok(was(r), JSON.stringify(r.hinweise));
    if (host !== 'overpass.private.coffee') assert.ok(r.hinweise.length >= 1);
    const g = GRUND.lies(DATEN.paket({ id: 'x', name: 'x', ort: m.ort, grenze: m.grenze }, r));
    assert.deepEqual([...g.fehler, ...g.hinweise], []);
  });

// The licence of the official 3D houses („3D-Beta“, 2.3): only together with the service, never stored. What a garden is made of comes from sources that may be kept
test('what goes into a garden that is kept: nobody asks for the official 3D houses, the open map has the outlines', async () => {
  const m = MUSTER.ort(ORT),
    gefragt = [],
    r = await hole(m, { daecher: undefined, holen: (u, o) => (gefragt.push(String(u)), m.holen(u, o)) }),
    H = [...r.bestand.filter(d => d.typ === 'haus'), ...r.umgebung.haeuser];
  assert.deepEqual(
    gefragt.filter(u => /lod2|3d_gebaeude/.test(u)),
    []
  );
  assert.ok(H.length >= 7, String(H.length));
  assert.ok(r.bestand.some(d => d.typ === 'haus'));
  for (const h of H)
    assert.ok(h.quelle !== 'lod2' && h.traufe > 1 && h.first >= h.traufe && h.dach, JSON.stringify(h).slice(0, 200));
  assert.ok(!r.quellen.some(q => /3D/.test(q.was + q.link)), JSON.stringify(r.quellen));
  assert.deepEqual(r.hinweise, []);
});

test('nothing answers at all: an empty property, sentences, no throw', async () => {
  const m = MUSTER.ort(ORT),
    r = await DATEN.hole({ ort: m.ort, grenze: m.grenze }, { netz: NETZ.mach({ versuche: 1, pause: async () => {}, holen: async () => { throw new TypeError('Failed to fetch'); } }) }); // prettier-ignore
  assert.equal(r.gelaende, null);
  assert.deepEqual(r.bestand, []);
  assert.equal(r.quellen.length, 0);
  assert.ok(r.hinweise.length >= 3);
  assert.deepEqual(GRUND.lies(DATEN.paket({ id: 'x', name: 'x', ort: m.ort, grenze: m.grenze }, r)).fehler, []);
});

test('a slow OpenStreetMap: the rest is shown meanwhile, and in the end it is the same as always', async () => {
  const m = MUSTER.ort(ORT),
    ganz = await hole(MUSTER.ort(ORT)),
    schon = [];
  let los;
  const frei = new Promise(r => (los = r)),
    p = hole(m, { holen: async (u, o) => (/overpass|ovp/.test(u) && (await frei), m.holen(u, o)), zwischen: r => (schon.push(r), los()) }), // prettier-ignore
    r = await p;
  assert.equal(schon.length, 1);
  const [z] = schon;
  assert.deepEqual([z.offen, r.offen, ganz.offen], [['osm'], [], []]);
  assert.deepEqual(z.hinweise, []);
  assert.equal(z.quellen.length, 3);
  assert.ok(z.gelaende && z.bestand.filter(d => d.typ === 'haus').length === 2);
  assert.ok(z.bestand.length < r.bestand.length);
  assert.deepEqual(GRUND.lies(DATEN.paket({ id: 'x', name: 'x', ort: m.ort, grenze: m.grenze }, z)).hinweise, []);
  // (putting it together twice leaves no traces)
  for (const k of ['bestand', 'umgebung', 'quellen', 'gelaende']) assert.deepEqual(r[k], ganz[k], k);
  // nothing slow, nothing in between
  await hole(MUSTER.ort(ORT), { zwischen: () => assert.fail('OpenStreetMap was there first') });
});

test('given up in the middle: it stops and says so', async () => {
  const m = MUSTER.ort(ORT),
    ac = new AbortController(),
    p = hole(m, { abbruch: ac.signal, holen: (u, o) => new Promise((_, weg) => o.signal.addEventListener('abort', () => weg(new Error('aborted')))) }); // prettier-ignore
  setTimeout(() => ac.abort(), 20);
  await assert.rejects(p, { art: 'abbruch' });
});

test('a second try, a time-out, an address asked once', async () => {
  let n = 0;
  const antwort = (status, t) => ({
      ok: status < 400,
      status,
      arrayBuffer: async () => new TextEncoder().encode(t).buffer,
    }),
    netz = NETZ.mach({ holen: async () => (n++ ? antwort(200, '{"a":1}') : antwort(503, '')) });
  assert.deepEqual(await netz.hole('https://a.b/c', 'json'), { a: 1 });
  assert.deepEqual(await netz.hole('https://a.b/c', 'json'), { a: 1 });
  assert.equal(n, 2);
  const zaeh = NETZ.mach({ zeit: 30, versuche: 1, holen: (u, o) => new Promise((_, weg) => o.signal.addEventListener('abort', () => weg(new Error('aborted')))) }); // prettier-ignore
  await assert.rejects(zaeh.hole('https://a.b/c'), { art: 'zeit', dienst: 'a.b' });
  await assert.rejects(NETZ.mach({ holen: async () => antwort(200, '<html>') }).hole('https://a.b/c'), {
    art: 'inhalt',
  });
  assert.equal(await NETZ.mach({ holen: async () => antwort(404, '') }).hole('https://a.b/c'), null);
});

test('a house known only by its outline: the usual one of its size, and it says what was guessed', () => {
  const kasten = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]]; // prettier-ignore
  // two floors and a gable: the eaves above the second floor, the ridge as high as its pitch makes it
  const a = PASSEND.haus({
    typ: 'haus',
    grundriss: kasten(12, 9),
    dach: 'sattel',
    geschosse: 2,
    funktion: 'wohnhaus',
    quelle: 'osm',
  });
  nah(a.traufe, 6, 0.3, 'eaves');
  nah(a.first - a.traufe, 4.5 * Math.tan((40 * Math.PI) / 180), 0.1, 'rise');
  assert.deepEqual([a.hoeheGeschaetzt, a.dachGeschaetzt, a.funktionGeschaetzt], [true, undefined, undefined]);
  // somebody measured it: the top counts, the eaves follow from the roof
  const b = PASSEND.haus({ typ: 'haus', grundriss: kasten(12, 9), dach: 'walm', hoehe: 8.4, quelle: 'osm' });
  assert.equal(b.first, 8.4);
  assert.ok(b.traufe > 4.4 && b.traufe < 6, 'eaves of a measured house: ' + b.traufe);
  assert.deepEqual([b.hoeheGeschaetzt, b.funktion, b.funktionGeschaetzt], [undefined, 'haus', true]);
  // … or its roof as well
  assert.equal(
    PASSEND.haus({ typ: 'haus', grundriss: kasten(12, 9), dach: 'walm', hoehe: 8.4, dachhoehe: 2.4 }).traufe,
    6
  );
  // the ridge runs the long way, unless somebody says otherwise
  assert.deepEqual([a.az, b.az], [90, 90]);
  assert.equal(PASSEND.haus({ typ: 'haus', grundriss: kasten(12, 9), dach: 'sattel', quer: true }).az, 0);
  assert.equal(PASSEND.haus({ typ: 'haus', grundriss: kasten(12, 9), dach: 'sattel', az: 17 }).az, 17);
  // nothing known: a garage, a shed, a house, a hall
  const c = [[6, 3], [3, 2.5], [11, 9], [60, 30]].map(q => PASSEND.haus({ typ: 'haus', grundriss: kasten(...q) })); // prettier-ignore
  assert.deepEqual(c.map(h => [h.funktion, h.dach]), [['garage', 'flach'], ['schuppen', 'pult'], ['haus', 'unbekannt'], ['haus', 'flach']]); // prettier-ignore
  for (const h of c)
    assert.ok(
      h.hoeheGeschaetzt && h.dachGeschaetzt && h.funktionGeschaetzt && h.traufe >= 2 && h.first >= h.traufe,
      JSON.stringify(h)
    );
  // a canopy is a roof on posts, however wide
  const d = PASSEND.haus({ typ: 'haus', grundriss: kasten(20, 9), funktion: 'ueberdachung' });
  assert.deepEqual([d.dach, d.first < 4.5], ['flach', true]);
  for (const h of [a, b, ...c, d]) assert.deepEqual(GRUND.lies({ ...GRUND.leer({ ort: ORT, grenze: kasten(80, 60) }), bestand: [{ ...h, id: 'haus1' }] }).hinweise, []); // prettier-ignore
});

test('a house around a court: its roof leaves the court open', () => {
  const kiste = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], // prettier-ignore
    h = PASSEND.haus({ typ: 'haus', grundriss: kiste(-20, -15, 20, 15), loecher: [kiste(-12, -8, -4, 8), kiste(4, -8, 12, 8)], hoehe: 9 }); // prettier-ignore
  assert.equal(h.dach, 'flach');
  const F = h.flaechen.map(f => f.map(q => q.slice(0, 2)));
  nah(
    F.reduce((s, f) => s + Math.abs(GRUND.inhalt(f)), 0),
    40 * 30 - 2 * 8 * 16,
    0.5,
    'roof'
  );
  assert.ok(h.flaechen.flat().every(q => q[2] === 9));
  for (const [x, y, da] of [[-8, 0, false], [8, 5, false], [0, 0, true], [-16, 0, true], [8, 12, true]]) assert.equal(F.some(f => GBFORM.drin(f, x, y)), da, x + ' ' + y); // prettier-ignore
});

test('a wall that holds a slope ends a little above the upper ground', () => {
  // terraces: 2 m down at y = 0, all else level. The ground is known every metre: the step is a ramp of two metres
  const stufe = (x, y) => (y > 1 ? 2 : y < -1 ? 0 : 1 + y),
    linie = [[-20, 0], [20, 0]]; // prettier-ignore
  const a = PASSEND.amHang({ typ: 'mauer', art: 'stuetzmauer', linie, hoehe: 2, breite: 0.4 }, stufe);
  nah(a.hoehe + stufe(0, -0.2), 2.12, 0.03, 'top');
  // the map only says „a wall“ and nobody knows how high: the ground shows what it is there for
  const b = PASSEND.amHang({ typ: 'mauer', linie, hoehe: 1.2, hoeheGeschaetzt: true, breite: 0.4 }, stufe);
  assert.deepEqual([b.art, b.hoehe], ['stuetzmauer', a.hoehe]);
  // a wall somebody measured stays, and so does one on an even slope
  const c = { typ: 'mauer', linie, hoehe: 3, breite: 0.4 },
    d = { typ: 'mauer', linie, hoehe: 1.2, hoeheGeschaetzt: true, breite: 0.4 };
  assert.equal(PASSEND.amHang(c, stufe), c);
  assert.equal(
    PASSEND.amHang(d, (x, y) => 0.4 * y),
    d
  );
});

test('a wall around a basin is its rim, not a wall to look over', () => {
  const becken = { typ: 'wasser', umriss: [[-6, -4], [6, -4], [6, 4], [-6, 4]] }, // prettier-ignore
    rand = [[-6.3, -4.3], [6.3, -4.3], [6.3, 4.3], [-6.3, 4.3], [-6.3, -4.3]]; // prettier-ignore
  const a = PASSEND.amWasser({ typ: 'mauer', linie: rand, hoehe: 1.2, hoeheGeschaetzt: true }, [becken]);
  assert.deepEqual([a.hoehe, a.hoeheGeschaetzt], [0.45, true]);
  // measured, or only passing by, or no wall: as it was
  const quer = [[-30, 5], [30, 5]]; // prettier-ignore
  for (const d of [
    { typ: 'mauer', linie: rand, hoehe: 1.2 },
    { typ: 'mauer', linie: quer, hoehe: 1.2, hoeheGeschaetzt: true },
    { typ: 'zaun', linie: rand, hoehe: 1.2, hoeheGeschaetzt: true },
  ])
    assert.equal(PASSEND.amWasser(d, [becken]), d);
});

test('water with a wall along its whole rim is a basin, also where the border cuts it', () => {
  const rand = { typ: 'mauer', linie: [[-6.3, -4.3], [6.3, -4.3], [6.3, 4.3], [-6.3, 4.3], [-6.3, -4.3]] }, // prettier-ignore
    teich = { typ: 'wasser', art: 'teich', umriss: [[-6, -4], [6, -4], [6, 4], [-6, 4]] }, // prettier-ignore
    grenze = [[0, -20], [30, -20], [30, 20], [0, 20]], // prettier-ignore
    halb = { ...teich, umriss: [[0, -4], [6, -4], [6, 4], [0, 4]] }; // prettier-ignore
  assert.equal(PASSEND.gefasst(teich, [rand], grenze).art, 'becken');
  assert.equal(PASSEND.gefasst(halb, [rand], grenze).art, 'becken');
  // a wall on one side, none at all, a river: as it was
  assert.equal(PASSEND.gefasst(teich, [{ typ: 'mauer', linie: rand.linie.slice(0, 2) }], grenze), teich);
  assert.equal(PASSEND.gefasst(teich, [], grenze), teich);
  const fluss = { ...teich, art: 'fluss' };
  assert.equal(PASSEND.gefasst(fluss, [rand], grenze), fluss);
});

// (public places: the botanical garden of Cape Town, the palace garden of Vienna, Central Park)
const FERN = [
  { lat: -33.9877, lon: 18.4326, land: 'ZA' },
  { lat: 48.1845, lon: 16.3119, land: 'AT' },
  { lat: 40.7812, lon: -73.9665, land: 'US' },
];
const haeuserVon = r => [...r.bestand.filter(d => d.typ === 'haus'), ...r.umgebung.haeuser];

test('abroad nobody asks the German services, and OpenStreetMap has the houses', async () => {
  for (const ort of FERN) {
    const m = MUSTER.ort(ort),
      gefragt = new Set(),
      r = await hole(m, { holen: (url, o) => (gefragt.add(new URL(url).host), m.holen(url, o)) });
    assert.deepEqual([...gefragt].sort(), ['overpass.private.coffee', 'tiles.mapterhorn.com'], ort.land);
    assert.equal(haeuserVon(r).length, m.haeuser.length, ort.land);
    assert.equal(r.bestand.filter(d => d.typ === 'haus').length, 2, ort.land);
    assert.deepEqual(r.quellen.map(q => q.was), ['Gelände', 'Häuser, Bäume, Hecken, Zäune, Wege'], ort.land); // prettier-ignore
  }
});

test('abroad it says how many heights are guessed; near the German border both sides are asked', async () => {
  const m = MUSTER.ort(FERN[0]);
  assert.deepEqual((await hole(m)).hinweise, ['Bei 4 von 9 Häusern steht in OpenStreetMap keine Höhe, sie ist nach der Größe geschätzt.']); // prettier-ignore
  const n = MUSTER.ort({ lat: 47.5617, lon: 7.602, land: 'CH' }), // (Basel, on the Rhine: a kilometre and a half from Weil)
    gefragt = new Set();
  await hole(n, { holen: (url, o) => (gefragt.add(new URL(url).host), n.holen(url, o)) });
  assert.ok(gefragt.has('sgx.geodatenzentrum.de'));
});

test('abroad without OpenStreetMap: the sentence names the houses, too', async () => {
  const m = MUSTER.ort(FERN[1]);
  m.aus.add('overpass.private.coffee').add('ovp.dresel.systems');
  const r = await hole(m);
  assert.equal(haeuserVon(r).length, 0);
  assert.ok(r.gelaende);
  assert.equal(r.hinweise.length, 1);
  assert.match(
    r.hinweise[0],
    /^Häuser, Bäume, Hecken, Zäune und Wege aus OpenStreetMap ließen sich gerade nicht laden/
  );
});

test('north is up and east is right on either half of the earth', async () => {
  for (const ort of FERN) {
    const m = MUSTER.ort(ort),
      r = await hole(m),
      g = GRUND.lies(DATEN.paket({ id: 'fern', name: 'Fern', ort: m.ort, grenze: m.grenze }, r)),
      H = GRUND.hoehe(g.paket),
      mitte = P => [0, 1].map(k => P.reduce((s, q) => s + q[k], 0) / P.length);
    assert.deepEqual([g.fehler, g.hinweise], [[], []]);
    for (const [x, y] of [[0, 0], [12, 20], [-11, -24], [90, -60]]) nah(r.hoehe + H(x, y), m.hoehe(x, y), Math.abs(x) > 40 ? 0.6 : 0.12, ort.land + ' ground ' + x); // prettier-ignore
    m.haeuser.forEach((d, i) => {
      const f = haeuserVon(r).find(b => Math.hypot(mitte(b.grundriss)[0] - d.x, mitte(b.grundriss)[1] - d.y) < 0.5);
      assert.ok(f, ort.land + ' ' + d.kennung);
      if (i > 4) return assert.equal(f.hoeheGeschaetzt, true);
      assert.equal(f.dach, d.art);
      nah(r.hoehe + H(...mitte(f.grundriss)) + f.first, Math.min(...f.grundriss.map(q => m.hoehe(...q))) + d.first, 0.25, d.kennung + ' ridge'); // prettier-ignore
    });
  }
});

// The roofs were measured from the air: above a hut under a tree that is the tree
test('a hut under a tree is no tower, a tower beside its house stays one', () => {
  const kasten = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
    haus = (x, y, b, t, mehr) => ({ typ: 'haus', grundriss: kasten(x, y, b, t), dach: 'sattel', az: 0, traufe: 15.4, first: 17.1, funktion: 'wohnhaus', quelle: 'lod2', sicher: 0.95, ...mehr }), // prettier-ignore
    villa = haus(0, 0, 14, 12, { traufe: 9, first: 14 }),
    L = [
      villa,
      haus(14.1, 3, 4, 4.5, { id: 'treppenturm' }),
      haus(40, 0, 4, 4.5, { id: 'laube', flaechen: [[[40, 0, 15], [44, 0, 15], [44, 4, 17]]] }), // prettier-ignore
      haus(60, 0, 4, 4.5, { funktion: 'kirche' }),
      haus(80, 0, 5, 6, { traufe: 2.4, first: 3.6 }),
      haus(100, 0, 8, 8, { traufe: 12, first: 12 }),
      haus(120, 0, 3, 3, { traufe: 8, first: 8.95, quelle: 'basemap', dach: 'unbekannt' }),
    ],
    A = PASSEND.huetten(L);
  assert.equal(A.length, L.length);
  for (const i of [0, 1, 3, 4, 5]) assert.equal(A[i], L[i], 'untouched: ' + i);
  for (const i of [2, 6]) {
    const h = A[i];
    assert.ok(h.dach === 'flach' && h.traufe > 1.9 && h.traufe < 2.7 && h.first === h.traufe, `a hut: ${h.dach} ${h.traufe} ${h.first}`); // prettier-ignore
    assert.ok(
      h.hoeheGeschaetzt && h.dachGeschaetzt && h.funktionGeschaetzt && !h.flaechen && h.funktion === 'schuppen'
    );
    assert.deepEqual([h.grundriss, h.quelle, h.id], [L[i].grundriss, L[i].quelle, L[i].id]);
  }
  // by the lake in Berlin: a hut in two halves, wall to wall; a small public pavilion in the park; a shed at the wall of a low house
  const B = [
      haus(140, 0, 4, 4.5),
      haus(144, 0, 4, 5),
      haus(170, 0, 7.1, 7.2, { funktion: 'oeffentlich', traufe: 13.92, first: 18.8 }),
      haus(200, 0, 12, 10, { traufe: 4.2, first: 8.5 }),
      haus(212.1, 2, 4, 4, { traufe: 14.2, first: 15 }),
      haus(230, 0, 7.1, 7.2, { funktion: 'kirche', traufe: 13.92, first: 18.8 }),
    ],
    C = PASSEND.huetten(B);
  for (const i of [0, 1, 4]) assert.ok(C[i].traufe < 2.7 && C[i].funktion === 'schuppen', 'a hut: ' + i);
  assert.ok(C[2].traufe < 3.6 && C[2].first < 7 && C[2].funktion === 'oeffentlich' && C[2].hoeheGeschaetzt, JSON.stringify(C[2])); // prettier-ignore
  for (const i of [3, 5]) assert.equal(C[i], B[i], 'untouched: ' + i);
});
