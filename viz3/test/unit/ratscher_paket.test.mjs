// viz3/gaerten/ratscher.json: Falko's garden as one packet of the general planner (viz3/extra/ratscher-paket/paket.py writes it from the running page). The planner reads it without a word of
// complaint, it still says what viz3/site.json says – red: something was put right in the garden, run the script again –, and nothing private is in it
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
const lies = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8'),
  TEXT = lies('../../gaerten/ratscher.json'),
  { paket: P, fehler, hinweise } = GRUND.lies(TEXT),
  { echt } = JSON.parse(lies('../../site.json')),
  haeuser = P.bestand.filter(d => d.typ === 'haus');
const mitte = F => [0, 1].map(i => F.reduce((s, p) => s + p[i], 0) / F.length),
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  drin = (F, x, y) =>
    F.reduce((d, p, i) => {
      const q = F[(i + 1) % F.length];
      return p[1] > y !== q[1] > y && x < p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) ? !d : d;
    }, false),
  seiten = F => F.map((p, i) => weit(p, F[(i + 1) % F.length])).sort((a, b) => a - b);
test('the planner reads it and has nothing to say', () => {
  assert.deepEqual([fehler, hinweise], [[], []]);
  assert.deepEqual(JSON.parse(TEXT).bestand.length, P.bestand.length);
});
test('border, trees and buildings are those of the garden today', () => {
  seiten(P.grenze).forEach((l, i) => assert.ok(Math.abs(l - seiten(echt.garden)[i]) < 0.03, `side ${i}: ${l}`));
  assert.equal(P.bestand.filter(d => d.typ === 'baum').length + P.umgebung.baeume.length, echt.trees.length);
  for (const [k, b] of Object.entries(echt.bld)) {
    const h = haeuser.find(q => q.id === k);
    assert.ok(
      weit([h.stellung.x, h.stellung.y], b.c) < 0.02 && Math.abs(h.stellung.az - b.az) < 0.1,
      `${k} stands elsewhere`
    );
    assert.ok(weit(mitte(h.grundriss), b.c) < 0.02, `${k}: outline`);
  }
});
test('every building has a roof that can be, every one made by hand says how it stands', () => {
  for (const h of [...haeuser, ...P.umgebung.haeuser]) {
    assert.ok(
      h.dach === 'unbekannt' || (h.traufe >= 1.4 && h.first > h.traufe && h.first < 6),
      `${h.name}: ${h.dach} ${h.traufe} ${h.first}`
    );
    if (h.modell)
      assert.ok(drin(h.grundriss, h.stellung.x, h.stellung.y), `${h.name}: its middle lies outside its outline`);
    assert.ok(
      h.teilVon
        ? haeuser.some(q => q.id === h.teilVon)
        : h.modell && [h.stellung.x, h.stellung.y, h.stellung.az].every(Number.isFinite),
      h.name
    );
  }
  assert.ok(haeuser.filter(h => h.dach === 'unbekannt').length === 0);
});
test('nothing private: the place to two decimals, no address, no parcel', () => {
  for (const v of [P.ort.lat, P.ort.lon]) assert.equal(v, Math.round(v * 100) / 100);
  assert.ok(!/flurst|gemarkung|stra(ß|ss)e \d|@|\b98\d{3}\b/i.test(TEXT));
});
