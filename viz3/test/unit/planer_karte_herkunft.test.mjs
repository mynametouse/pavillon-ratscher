// The list of sources behind a garden (grund/karte/herkunft.js liste, shown by grund/welt/quellen.js): every licence wants its giver named where the data is seen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../../src/grund/grund_text.js';
import { HERKUNFT } from '../../src/grund/karte/herkunft.js';

const BKG = { von: '© GeoBasis-DE / BKG', lizenz: 'CC BY 4.0', link: 'https://basemap.de' },
  OSM = { was: 'Bäume, Hecken, Zäune, Wege', von: '© OpenStreetMap-Mitwirkende', lizenz: 'ODbL 1.0', stand: '2026-12-28', link: 'https://www.openstreetmap.org/copyright' }; // prettier-ignore

test('one row for each giver, with all that came from them, in the order of the packet', () => {
  const L = HERKUNFT.liste([
    { was: 'Wege, Gewässer, Hecken, Zäune', stand: '2026', ...BKG },
    OSM,
    { was: 'Schutzgebiete', stand: '2026-12-28', ...BKG },
    { was: 'Schutzgebiete', stand: '2026-12-28', ...BKG },
  ]);
  assert.deepEqual(L, [
    { was: ['Wege, Gewässer, Hecken, Zäune', 'Schutzgebiete'], von: BKG.von, lizenz: BKG.lizenz, stand: '2026, 28.12.2026', link: 'https://basemap.de/', wo: 'basemap.de' }, // prettier-ignore
    { was: ['Bäume, Hecken, Zäune, Wege'], von: OSM.von, lizenz: OSM.lizenz, stand: '28.12.2026', link: OSM.link, wo: 'openstreetmap.org' }, // prettier-ignore
  ]);
});

test('a border put right afterwards: with a parcel clicked to it, by hand, or another one in its place', () => {
  const AMT = { was: 'Grenze, amtliche Flurstücke (ALKIS)', von: '© GDI-Th', lizenz: 'dl-de/by-2-0', stand: '2026-12-28', link: '' }, // prettier-ignore
    NACHBAR = { ...AMT, von: '© GeoSN' },
    Q = [AMT, OSM],
    was = L => L.map(q => q.was.replace(/^.*\(ALKIS\)/, '') + q.von);
  assert.deepEqual(HERKUNFT.nachher(Q, [], false), [AMT]);
  assert.deepEqual(was(HERKUNFT.nachher(Q, [], true)), [', von Hand geändert© GDI-Th']);
  const zwei = HERKUNFT.nachher(Q, [AMT, NACHBAR], true);
  assert.deepEqual(was(zwei), [', von Hand geändert© GDI-Th', '© GeoSN']);
  assert.deepEqual(was(HERKUNFT.nachher(HERKUNFT.nachher(Q, [], true), [], true)), [', von Hand geändert© GDI-Th'], 'said once, however often'); // prettier-ignore
  assert.deepEqual(HERKUNFT.statt(zwei.concat(OSM), [NACHBAR]), [NACHBAR, OSM]);
  // drawn first, a parcel clicked to it later
  const G = HERKUNFT.eintraege([], true);
  assert.ok(HERKUNFT.gezeichnet([...G, OSM]) && !HERKUNFT.gezeichnet([OSM]) && !HERKUNFT.gezeichnet([...G, AMT]));
  assert.equal(HERKUNFT.zeile(HERKUNFT.nachher(G, [], true)), 'Grenze: von Hand gezeichnet');
  assert.equal(HERKUNFT.zeile(HERKUNFT.nachher(G, [AMT], false)), 'Grenze: amtlich, von Hand geändert, © GDI-Th, dl-de/by-2-0'); // prettier-ignore
});

test('what nobody has to be named for is left out: drawn by hand, invented, no giver', () => {
  const Q = [
    ...HERKUNFT.eintraege([], true),
    { was: 'Grundstück, Häuser, Bäume', von: 'erfunden für Tests', lizenz: 'frei', stand: '2026-12-27', link: '' },
    { was: 'Boden' },
    null,
  ];
  assert.deepEqual(HERKUNFT.liste(Q), []);
  assert.deepEqual(HERKUNFT.liste(undefined), []);
});

test('a border put right by hand says so in the language of the page, and the days are written as one writes them there', () => {
  const Q = HERKUNFT.eintraege([{ was: 'Grenze, amtliche Flurstücke (ALKIS)', von: '© GDI-Th', lizenz: 'dl-de/by-2-0', stand: '2026-12-28', link: '' }], true); // prettier-ignore
  assert.deepEqual(HERKUNFT.liste(Q)[0].was, ['Grenze, amtliche Flurstücke (ALKIS) · von Hand geändert']);
  T.sprache = 'en';
  T.woerter('en', { 'von Hand geändert': 'changed by hand', 'Grenze, amtliche Flurstücke (ALKIS)': 'Border, official parcels (ALKIS)' }); // prettier-ignore
  try {
    const [q] = HERKUNFT.liste(Q);
    assert.deepEqual(q.was, ['Border, official parcels (ALKIS) · changed by hand']);
    assert.equal(q.stand, '28 Dec 2026');
  } finally {
    T.sprache = 'de';
  }
});

test('the packet’s short names are words one understands, in the language of the page; a giver keeps the name he wants', () => {
  const Q = [
    { was: 'Boden', von: 'BÜK200, © BGR, Hannover, 2018', lizenz: 'GeoNutzV', stand: '2018', link: '' },
    { was: 'Gelände', von: '© Mapterhorn, offene Geländemodelle der Länder', lizenz: 'offene Daten, je Land (siehe Link)', stand: '', link: '' }, // prettier-ignore
    { was: 'Häuser und Dächer', von: '© GeoBasis-DE/BKG 2026 (Daten verändert)', lizenz: 'Testlizenz', stand: '2026', link: '' }, // prettier-ignore
  ];
  assert.deepEqual(HERKUNFT.liste(Q)[0].was, ['Bodenart']);
  T.sprache = 'en';
  T.woerter('en', { Boden: 'Floor', Bodenart: 'Soil type', Gelände: 'Terrain', 'Häuser und Dächer': 'Houses and roofs', 'Daten verändert': 'data changed', '© Mapterhorn, offene Geländemodelle der Länder': '© Mapterhorn, open terrain models', 'offene Daten, je Land (siehe Link)': 'open data, per state (see link)' }); // prettier-ignore
  T.offen.clear();
  try {
    const [b, g, h] = HERKUNFT.liste(Q);
    assert.deepEqual([b.was, b.von, b.lizenz], [['Soil type'], Q[0].von, 'GeoNutzV']);
    assert.deepEqual(
      [g.was, g.von, g.lizenz],
      [['Terrain'], '© Mapterhorn, open terrain models', 'open data, per state (see link)']
    );
    assert.deepEqual([h.was, h.von], [['Houses and roofs'], '© GeoBasis-DE/BKG 2026 (data changed)']);
    assert.deepEqual([...T.offen], [], 'names are no sentences that wait for their English');
  } finally {
    T.sprache = 'de';
  }
});

test('a packet from somebody else: only links to the web, and one sees where they lead; nothing that is not text', () => {
  const eins = link => HERKUNFT.liste([{ ...OSM, link }])[0];
  for (const link of [
    'javascript:alert(1)',
    'http://example.org/',
    'data:text/html,x',
    'nirgends',
    7,
    undefined,
    'https://a:b@example.org/',
  ])
    // prettier-ignore
    assert.deepEqual([eins(link).link, eins(link).wo], ['', ''], String(link));
  assert.deepEqual([eins('https://www.example.org/a?b').link, eins('https://www.example.org/a?b').wo], ['https://www.example.org/a?b', 'example.org']); // prettier-ignore
  const [q] = HERKUNFT.liste([{ was: { a: 1 }, von: 'x'.repeat(900), lizenz: ['CC0'], stand: {}, link: '' }]);
  assert.ok(q.von.length <= 200 && q.lizenz === 'CC0' && q.stand === '' && q.was.length === 0, JSON.stringify(q));
});
