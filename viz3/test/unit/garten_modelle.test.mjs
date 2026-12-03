// feat/garten-modelle: the things of the garden mode's library – the data is complete, every model has its file, the delivered models
// keep their budget (pure, no browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';

const VIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EXTRA = path.join(VIZ, 'extra', 'garten-modelle');
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const BASE = json(path.join(VIZ, 'manifests.json')).mm; // the models the page has had before
const MAN = json(path.join(EXTRA, 'manifest.json'));
const OWN = MAN.mm; // the models of this feature
const REC = json(path.join(EXTRA, 'modelle.json'));
const D = GGDATEN;

test('the data: every thing complete, ids unique, categories and places known', () => {
  assert.deepEqual(D.pruefe(), []);
  assert.ok(D.DINGE.length >= 30, 'things: ' + D.DINGE.length);
  for (const [k] of D.KAT) assert.ok(k === 'schlafen' || D.nach(k).length >= 1, 'a thing of the kind ' + k);
  for (const o of D.ORTE) assert.ok(D.nach(null, o).length >= 5, 'things for ' + o);
  // the check finds mistakes
  const bad = D.pruefe([
    { id: 'A b', name: 'x', kat: 'sitzen', modell: 'm', mass: [1, 1, 1], passt: ['laube'], preis: 1 },
    { id: 'ok', name: 'Stuhl', kat: 'nix', modell: 'm', bau: 'b', mass: [1, 0, 1], passt: ['mond'], preis: -1 },
    { id: 'ok', name: 'Stuhl', kat: 'sitzen', bau: 'b', mass: [1, 1, 1], passt: ['laube'], preis: 1, nutzen: [{ art: 'sitzen', at: [3, 0], eye: 1, yaw: 0 }] },
  ]);
  assert.ok(bad.length >= 7, bad.join(' | '));
});

test('every model has its file; the delivered models keep their budget and are recorded with their licence', () => {
  const used = new Set();
  for (const d of D.DINGE) {
    if (!d.modell) continue;
    const m = OWN[d.modell] || BASE[d.modell];
    assert.ok(m, d.id + ': model ' + d.modell + ' is in no manifest');
    used.add(d.modell);
    if (OWN[d.modell]) assert.ok(fs.existsSync(path.join(EXTRA, 'dist', 'models', m.file)), d.id + ': file ' + m.file);
    // the size the data states is the model's (turned, scaled); leaning things are measured in the browser test
    if (!d.lehnt) {
      const w = D.massAus(d, m.bbox);
      for (let i = 0; i < 3; i++)
        assert.ok(Math.abs(w[i] - d.mass[i]) <= Math.max(0.02, d.mass[i] * 0.03), `${d.id}: mass ${d.mass} but the model gives ${w.map(v => v.toFixed(2))}`);
    }
  }
  const ids = Object.keys(OWN);
  assert.ok(ids.length >= 10 && ids.length <= 45, 'new models: ' + ids.length);
  const quellen = fs.readFileSync(path.join(EXTRA, 'QUELLEN.md'), 'utf8');
  let total = 0;
  for (const id of ids) {
    assert.ok(!BASE[id], id + ': the slot is taken by an older model');
    assert.ok(used.has(id), id + ': delivered but no thing uses it');
    const f = path.join(EXTRA, 'dist', 'models', OWN[id].file),
      size = fs.statSync(f).size,
      g = json(f),
      r = REC[id];
    total += size;
    assert.ok(size <= 700 * 1024, id + ': ' + Math.round(size / 1024) + ' KB');
    assert.ok(r && r.tris <= 8000 && r.tris > 10, id + ': triangles ' + (r && r.tris));
    assert.equal(r.lizenz, 'CC0 1.0');
    assert.ok(r.autoren.length >= 1 && r.seite === 'https://polyhaven.com/a/' + id && r.quelle.length >= 2, id + ': record');
    for (const q of r.quelle) assert.ok(/^https:\/\/dl\.polyhaven\.org\//.test(q.url) && /^[0-9a-f]{32}$/.test(q.md5), id + ': source ' + q.url);
    assert.ok(quellen.includes('`' + id + '`') && quellen.includes(r.autoren[0]), id + ': in QUELLEN.md');
    // the format of viz3/dist/models: glTF JSON, everything inline, meshopt geometry, WebP images, plain materials
    assert.equal(g.asset.version, '2.0');
    assert.deepEqual([...g.extensionsUsed].sort(), ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'], id + ': extensions');
    assert.ok(g.buffers.every(b => !b.uri || b.uri.startsWith('data:')), id + ': buffers inline');
    assert.ok(g.images.length >= 1 && g.images.length <= 8 && g.images.every(i => i.uri.startsWith('data:image/webp;base64,')), id + ': images inline as WebP');
    assert.ok(r.images.every(i => Math.max(i.w, i.h) <= 1024), id + ': images at most 1024 px');
    for (const k of ['bbox', 'bmin']) assert.ok(OWN[id][k].length === 3 && OWN[id][k].every(Number.isFinite), id + ': ' + k);
  }
  assert.ok(total <= 20 * 1024 * 1024, 'all models: ' + (total / 1048576).toFixed(1) + ' MB');
  assert.ok(MAN.credits_add.startsWith('<li>') && MAN.credits_add.includes('Poly Haven, CC0'), 'the credits line');
});

test('what belongs where: groups of buildings, the filter, the library line, a seat in the garden', () => {
  // every house and open building of the catalogue has its group
  for (const T of GBKAT.TYPEN) if (T.kind === 'haus' || T.kind === 'offen') assert.ok(D.gruppe(T.id), 'group of ' + T.id);
  assert.equal(D.gruppe('sauna-veranda'), 'sauna');
  assert.equal(D.gruppe('orangerie'), 'glas');
  assert.equal(D.gruppe('glas'), 'glas');
  assert.equal(D.gruppe('raumschiff'), null);
  const s = D.nach('sitzen', 'sauna').map(d => d.id);
  assert.ok(s.includes('hocker') && !s.includes('sessel'), s.join());
  assert.ok(D.nach('sitzen', 'laube').some(d => d.id === 'sessel'));
  assert.equal(D.nach(null, null).length, D.DINGE.length);
  assert.equal(D.nach('sitzen', 'raumschiff').length, D.nach('sitzen').length); // an unknown building: no filter
  assert.equal(D.zeile(D.byId.get('holzstuhl')), '0,43 × 0,54 m · 45 €');
  assert.deepEqual(D.massAus({ dreh: 90, skal: 2 }, [1, 2, 3]), [6, 4, 2]);
  // seats look to the front unless the data says otherwise; every seat and bed within the thing
  for (const d of D.DINGE)
    for (const n of d.nutzen || [])
      if (n.art === 'sitzen') assert.ok(n.eye > 0.9 && n.eye < 1.45, d.id + ' eye ' + n.eye);
});
