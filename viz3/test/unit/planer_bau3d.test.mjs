// bau3d as a whole: the three invented properties, everything that stands there and around it (viz3/src/grund/bau/) – without three, the bags only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { BAULINIE } from '../../src/grund/bau/bau_linie.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { BAUNETZ } from '../../src/grund/bau/bau_netz.js';
import { BAUDACH } from '../../src/grund/bau/bau_dach.js';
import { BAUWAND } from '../../src/grund/bau/bau_wand.js';
const lade = b => GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;
const MACHER = { haus: BAUHAUS, hecke: BAULINIE, zaun: BAULINIE, mauer: BAULINIE, weg: BAUBODEN, wasser: BAUBODEN, flaeche: BAUBODEN };
const gesund = (N, wer) => {
  for (const [s, t] of N.teile) {
    const n = t.pos.length / 3;
    assert.ok(t.pos.every(Number.isFinite) && t.nor.every(Number.isFinite) && t.uv.every(Number.isFinite) && t.col.every(Number.isFinite), `${wer}/${s}: a number that is none`); // prettier-ignore
    assert.equal(t.nor.length, 3 * n, `${wer}/${s}: normals`);
    assert.equal(t.uv.length, 2 * n, `${wer}/${s}: uv`);
    assert.equal(t.col.length, 3 * n, `${wer}/${s}: colours`);
    assert.ok(t.idx.every(i => i >= 0 && i < n), `${wer}/${s}: corners`);
  }
};
for (const b of ['eben', 'hang', 'l-form'])
  test(`${b}: sound, on the ground, within the budget`, () => {
    const p = lade(b),
      hoehe = GRUND.hoehe(p),
      H = { hoehe, land: p.ort.bundesland, paket: p, fein: true };
    let summe = 0;
    const alles = BAUNETZ.neu();
    for (const d of p.bestand) {
      const m = MACHER[d.typ];
      if (!m) continue;
      const N = m.netz(d, H);
      gesund(N, `${b} ${d.id}`);
      assert.ok(N.zahl() > 0, `${d.id}: something to see`);
      summe += N.zahl();
    }
    for (const [k, typ] of [['haeuser', 'haus'], ['wege', 'weg']]) // prettier-ignore
      for (const d of p.umgebung[k] || []) alles.dazu(MACHER[typ].netz({ ...d, typ }, { ...H, fein: false, fern: true }));
    gesund(alles, `${b} around`);
    assert.ok(alles.teile.size <= 14, `materials of the surroundings: ${[...alles.teile.keys()]}`);
    assert.ok(summe + alles.zahl() < 130000, `triangles without ground and trees: ${summe} + ${alles.zahl()}`);
  });
test('a house says where its doors are', () => {
  for (const b of ['eben', 'hang', 'l-form']) {
    const p = lade(b),
      hoehe = GRUND.hoehe(p);
    for (const d of p.bestand.filter(d => d.typ === 'haus')) {
      const D = BAUHAUS.netz(d, { hoehe, land: p.ort.bundesland, paket: p, fein: true }).daten;
      assert.ok(D.tueren.length, `${b} ${d.id}: a way in`);
      assert.ok(Math.abs(D.fuss - BAUHAUS.fuss(d, { hoehe })) < 1e-9);
      for (const t of D.tueren) {
        // on the outline, and a step along az leads out of it
        const P = BAUHAUS.rein(d.grundriss),
          ab = Math.min(...P.map((a, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); return Math.abs(((q[0] - a[0]) * (t.y - a[1]) - (q[1] - a[1]) * (t.x - a[0])) / l); })), // prettier-ignore
          x = t.x + Math.sin((t.az * Math.PI) / 180) * 0.5,
          y = t.y + Math.cos((t.az * Math.PI) / 180) * 0.5;
        let innen = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) innen = !innen;
        assert.ok(ab < 0.01 && !innen, `${b} ${d.id}: ${JSON.stringify(t)}`);
      }
      if (d.funktion === 'wohnhaus') assert.equal(D.tueren[0].art, 'tuer', 'the front door comes first');
    }
  }
});
test('every material has a name of its own: no maker takes the place of another one\'s', () => {
  const wer = {};
  for (const [k, T] of Object.entries({ dach: BAUDACH.STOFFE, wand: BAUWAND.STOFFE, linie: BAULINIE.STOFFE, boden: BAUBODEN.STOFFE }))
    for (const n in T) (wer[n] ||= []).push(k);
  assert.deepEqual(Object.entries(wer).filter(([, L]) => L.length > 1), []);
});
