// feat/garten-bilder: the pictures of the library (viz3/extra/garten-bilder/dist/gbau/bilder, rendered by tools/garten/bilder.py) and
// GBBILD (gbau/gb_bilder.js) – no browser. Every entry of the catalogue (gbau/gb_katalog.js) and of the plant database
// (viz3/extra/pflanzen/dist/gartenplaner) has a picture of 400 × 300 below 30 kB, the index lists exactly what is there.
// A new catalogue entry without a picture fails here – render it:
//   bash tools/browser_lock.sh python3 tools/garten/bilder.py            (what is missing; --nur bau-<id> for one)
// Run: node --test viz3/test/unit/garten_bilder.test.mjs (tools/check.sh does it)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GBMEHR } from '../../src/gbau/gb_mehr.js';
import { GGFAM } from '../../src/gg/gg_familie.js';
import { GBBESTREIN } from '../../src/gbau/gb_bestand_rein.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js'; // V54: the sixty found for the general planner, joined in gplan/gplan.js
import '../../src/gg/gg_szenen_dinge.js'; // natur-szenen: its things stand on the same shelf
import '../../src/gg/gg_alltag_dinge.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, '../../extra/garten-bilder/dist/gbau/bilder');
const PFL = path.join(HERE, '../../extra/pflanzen/dist/gartenplaner');
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const ARTEN = [...json(path.join(PFL, 'pflanzen.json')).arten, ...ARTENNEU.arten];
const GILDEN = json(path.join(PFL, 'gilden.json')).gilden;
// the buildings of today as the library names them (keys of GPLAN.site().buildings, gplan/gplan.js – not loadable without a browser)
const BESTAND = ['pavillon', 'garage', 'werkstatt', 'holzhaus', 'bungalow', 'greenhouse', 'washhouse', 'carport'];
// garten-bestand (V20t): the small things of today (garden/heute_reg.js HEUTE, marked in garden/garten_heute.js – needs the scene)
const HEUTE = [
  'feuerstelle',
  'tisch',
  'waesche',
  'bretter',
  'terrasse',
  'zaun',
  'pflanztisch',
  'bank',
  'tank',
  'liegestuhl',
  'jung-red',
  'jung-berry',
  'jung-apple',
  'jung-yellow',
  'pflanzloecher',
  'trittsteine',
  'kram', // (v26-stimmig: the tarpaulins at the workshop, werk/platz_kram.js)
];
// what the increments of the brief have delivered so far (all: every entry must have its picture)
const FERTIG = {
  bau: T => !T.ohneBild && !GGFAM.ALT[T.id], // (natur-versorgung: a line, a plain example of a device; v26-stimmig: the straight pieces of the first time have no card any more)
  vorlage: () => true,
  pflanze: () => true,
  gilde: () => true,
  bestand: () => true,
  moebel: () => true,
  heute: () => true,
  heutebaum: () => true,
};
// v27-arten: the trees and shrubs that stand there already, a card a kind
const HEUTEBAUM = Object.keys(GBBESTREIN.ARTEN);
const DINGE = GGDATEN.DINGE;
// the furnishing's own things (gbau/gb_innen.js EIGEN: the head rest) stand on the same shelf
const EIGEN = GBINNEN.EIGEN;
// natur-aussen: the strings of lights are no type of the catalogue's list, but every kind of them has a card and so a picture
const MIT_KARTEN = [...GBKAT.TYPEN, GBKAT.typ('lichterkette-frei')];
const WANT = [
  ...GBKAT.TYPEN.filter(FERTIG.bau).map(T => 'bau-' + T.id),
  ...GBKAT.typ('lichterkette-frei').karten.map(k => 'bau-lichterkette-frei-' + k.id),
  ...GBKAT.VORLAGEN.filter(FERTIG.vorlage).map(V => 'vorlage-' + V.id),
  ...GBMEHR.gruppen.map(V => 'vorlage-' + V.id), // (natur-bach: ready-made corners at the brook, on the shelf „Am Bach“)
  ...ARTEN.filter(FERTIG.pflanze).map(p => 'pflanze-' + p.id),
  ...GILDEN.filter(FERTIG.gilde).map(g => 'gilde-' + g.id),
  ...BESTAND.filter(FERTIG.bestand).map(k => 'bestand-' + k),
  ...DINGE.filter(FERTIG.moebel).map(d => 'moebel-' + d.id),
  ...EIGEN.filter(FERTIG.moebel).map(d => 'moebel-' + d.id),
  ...HEUTE.filter(FERTIG.heute).map(k => 'heute-' + k),
  ...HEUTEBAUM.filter(FERTIG.heutebaum).map(k => 'heutebaum-' + k),
];
const KNOWN = new Set([
  ...GBKAT.TYPEN.filter(T => !T.ohneBild).map(T => 'bau-' + T.id),
  ...MIT_KARTEN.flatMap(T => (T.karten || []).map(k => 'bau-' + T.id + '-' + k.id)), // natur-wege: a card per covering
  ...GBKAT.VORLAGEN.map(V => 'vorlage-' + V.id),
  ...GBMEHR.gruppen.map(V => 'vorlage-' + V.id),
  ...ARTEN.map(p => 'pflanze-' + p.id),
  ...GILDEN.map(g => 'gilde-' + g.id),
  ...BESTAND.map(k => 'bestand-' + k),
  ...DINGE.map(d => 'moebel-' + d.id),
  ...EIGEN.map(d => 'moebel-' + d.id),
  ...HEUTE.map(k => 'heute-' + k),
  ...HEUTEBAUM.map(k => 'heutebaum-' + k),
]);
const FILES = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => f.endsWith('.jpg')) : [];
const HOW = ' – render: bash tools/browser_lock.sh python3 tools/garten/bilder.py';

// width and height of a JPEG from its frame header
function jpegSize(d) {
  if (d[0] !== 0xff || d[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < d.length) {
    if (d[i] !== 0xff) return null;
    const m = d[i + 1];
    if (m === 0xc0 || m === 0xc1 || m === 0xc2) return [d.readUInt16BE(i + 7), d.readUInt16BE(i + 5)];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) i += 2;
    else i += 2 + d.readUInt16BE(i + 2);
  }
  return null;
}

test('every entry of the catalogue and of the plant database has a picture', () => {
  assert.ok(GBKAT.TYPEN.length >= 40 && GBKAT.VORLAGEN.length >= 6 && ARTEN.length >= 30 && GILDEN.length >= 3);
  const have = new Set(FILES.map(f => f.slice(0, -4)));
  assert.deepEqual(
    WANT.filter(k => !have.has(k)),
    [],
    'no picture' + HOW
  );
});

// all together: 3 MB in the brief for the 95 entries of the catalogue and the planner; with the buildings of today and the 100 things of the
// furnishing (added by the lead, 3.12. and 9.12.) the budget was 5 MB, with the small things of today 6 MB; since 18.12. 16 MB (Falko: 8 MB or
// more, for the future), with V50 (746 pictures) 20 MB – room for about 900. The library loads only the pictures of the cards in view, so the sum is no loading time
test('every picture is a JPEG of 400 × 300 below 30 kB, all together below 20 MB, none of a thing that is gone', () => {
  let total = 0;
  for (const f of FILES) {
    const d = fs.readFileSync(path.join(DIR, f));
    total += d.length;
    assert.deepEqual(jpegSize(d), [400, 300], f + ' size');
    assert.ok(d.length <= 30000, f + ' has ' + d.length + ' bytes');
    assert.ok(d.length > 3000, f + ' is almost empty (' + d.length + ' bytes)');
    assert.ok(
      KNOWN.has(f.slice(0, -4)),
      f + ': no such entry any more – delete the picture, then python3 tools/garten/bilder.py --index'
    );
  }
  assert.ok(total <= 20 * 1024 * 1024, 'all pictures: ' + total + ' bytes');
});

test('index.json lists exactly the pictures that are there', () => {
  const idx = json(path.join(DIR, 'index.json'));
  assert.deepEqual(
    Object.keys(idx).sort(),
    FILES.map(f => f.slice(0, -4)).sort(),
    'run python3 tools/garten/bilder.py --index'
  );
  assert.ok(Object.values(idx).every(v => Number.isInteger(v) && v > 0));
});

test('GBBILD: nothing before the mode starts, the index once, url and fehlt', async () => {
  // an index of its own (the logic does not depend on which pictures are rendered yet)
  const INDEX = {
    'bau-laube': 1,
    'bau-sauna-veranda': 1,
    'vorlage-orangerie': 1,
    'pflanze-apfel-rebella': 1,
    'gilde-apfel-gilde': 1,
    'bestand-bungalow': 1,
  };
  const calls = [];
  let answer = { ok: true, json: async () => INDEX };
  // the planner as far as GBBILD asks it: its database and the site's buildings (the bungalow has two rectangles)
  const buildings = [...BESTAND, 'bungalow'].map(k => ({ key: k, name: k[0].toUpperCase() + k.slice(1) }));
  globalThis.window = {
    GPLAN: { data: { db: { list: ARTEN, guilds: GILDEN } }, site: () => ({ buildings }) },
    GGDINGE: { liste: DINGE },
    GBINNEN: { EIGEN },
    // garten-bestand (V20t): the small things of today as garden/heute_reg.js registers them
    HEUTE: new Map(HEUTE.map(k => [k, { key: k, name: 'Ding ' + k }])),
  };
  globalThis.fetch = async url => {
    calls.push(url);
    if (answer instanceof Error) throw answer;
    return answer;
  };
  const { GBBILD } = await import('../../src/gbau/gb_bilder.js');
  const { KERN } = await import('../../src/core/kern.js');
  assert.equal(window.GBBILD, GBBILD);
  assert.equal(calls.length, 0, 'nothing is fetched when the module loads');
  assert.equal(GBBILD.url('bau', 'laube'), '');
  assert.deepEqual(GBBILD.stand, { st: 'none', n: 0 });
  // everything that should have one: the catalogue and – with the planner's data – plants and guilds
  const alle = GBBILD.alle();
  assert.equal(
    alle.length,
    GBKAT.TYPEN.filter(T => !T.ohneBild).length +
      MIT_KARTEN.flatMap(T => T.karten || []).length + // natur: a type with cards of its own has a picture for each
      GBKAT.VORLAGEN.length +
      GBMEHR.gruppen.length +
      ARTEN.length +
      GILDEN.length +
      BESTAND.length +
      DINGE.length +
      EIGEN.length +
      HEUTE.length +
      HEUTEBAUM.length
  );
  assert.ok(DINGE.length >= 100);
  assert.deepEqual(new Set(alle.map(e => e.art + '-' + e.id)), KNOWN);
  assert.ok(alle.every(e => typeof e.name === 'string' && e.name.length > 1));
  // a failed request, then an answer that is no index: no pictures, and the next start of the mode asks again
  answer = new Error('offline');
  assert.equal(await GBBILD.lade(), 0);
  assert.equal(GBBILD.stand.st, 'fail');
  answer = { ok: false, json: async () => INDEX };
  assert.equal(await GBBILD.lade(), 0);
  assert.equal(GBBILD.url('bau', 'laube'), '');
  assert.equal(calls.length, 2);
  // the mode starts: the index is fetched, the frame is told, pictures have URLs
  answer = { ok: true, json: async () => INDEX };
  let told = 0,
    neu = 0;
  KERN.on('gbbild:bereit', e => (told = e.n));
  window.ASSET_BASE = 'https://example.org/site/';
  KERN.emit('gbau:modus', { on: true });
  const n = await GBBILD.lade();
  assert.equal(n, 6);
  assert.equal(told, 6);
  // the frame is asked through its queue to draw the cards again (it may start later: the queue keeps the call)
  assert.equal(window.GGQ.length, 1);
  window.GGQ[0]({ neu: () => neu++ });
  window.GGQ[0]({});
  assert.equal(neu, 1);
  assert.ok(GBBILD.bereit);
  assert.equal(calls.length, 3);
  assert.equal(calls[2], 'https://example.org/site/gbau/bilder/index.json');
  assert.equal(GBBILD.url('bau', 'laube'), 'https://example.org/site/gbau/bilder/bau-laube.jpg');
  assert.equal(GBBILD.url('bau', 'sauna-veranda'), 'https://example.org/site/gbau/bilder/bau-sauna-veranda.jpg');
  assert.equal(GBBILD.url('vorlage', 'orangerie'), 'https://example.org/site/gbau/bilder/vorlage-orangerie.jpg');
  assert.equal(GBBILD.url('bau', 'orangerie'), '', 'the type orangerie is not the ready-made group orangerie');
  assert.equal(
    GBBILD.url('bau', 'v:orangerie'),
    GBBILD.url('vorlage', 'orangerie'),
    'a group as the catalogue arms it'
  );
  assert.equal(GBBILD.url('bestand', 'bungalow'), 'https://example.org/site/gbau/bilder/bestand-bungalow.jpg');
  assert.equal(GBBILD.url('bestand', 'carport'), '');
  assert.equal(GBBILD.url('bau', 'gibt-es-nicht'), '');
  assert.equal(GBBILD.url('moebel', 'laube'), '');
  // once: leaving and starting the mode again asks nothing
  KERN.emit('gbau:modus', { on: false });
  KERN.emit('gbau:modus', { on: true });
  assert.equal(await GBBILD.lade(), 6);
  assert.equal(calls.length, 3);
  assert.equal(window.GGQ.length, 1);
  // what is missing: everything but the six; the forms of the list
  assert.equal(GBBILD.fehlt().length, alle.length - 6);
  assert.ok(!GBBILD.fehlt().includes('gilde-apfel-gilde') && GBBILD.fehlt().includes('bau-orangerie'));
  assert.deepEqual(GBBILD.fehlt([{ art: 'bau', id: 'laube' }, ['bau', 'gibt-es-nicht'], ['vorlage', 'orangerie']]), [
    'bau-gibt-es-nicht',
  ]);
  // only what an index may hold gets in
  assert.deepEqual(
    GBBILD.lies({
      'bau-laube': 1,
      'bau-x': 0,
      'bau-y': '1',
      'zeug-z': 1,
      '../boese': 1,
      'bau-A': 1,
      'gilde-apfel-gilde': 3,
      'bestand-carport': 1,
      'moebel-tagesbett': 1,
    }),
    { 'bau-laube': 1, 'gilde-apfel-gilde': 3, 'bestand-carport': 1, 'moebel-tagesbett': 1 }
  );
  assert.deepEqual(GBBILD.lies(null), {});
  assert.deepEqual(GBBILD.lies([1, 2]), {});
  // the real index is one GBBILD takes whole
  const real = json(path.join(DIR, 'index.json'));
  assert.deepEqual(GBBILD.lies(real), real);
});
