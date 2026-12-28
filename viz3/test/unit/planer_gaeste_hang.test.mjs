// a party on a slope: what stands level, what one sits on, how a level area helps (gbau/gb_gaeste_platz.js, gb_gaeste_regeln.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBGANETZ as NZ } from '../../src/gbau/gb_gaeste_netz.js';
import { GBGAORT as ORT } from '../../src/gbau/gb_gaeste_ort.js';
import { GBGAREGELN as RE } from '../../src/gbau/gb_gaeste_regeln.js';
import { befunde, lade, schau, welt } from './planer_gaeste_hilfe.mjs';
const hang = (g, o = {}) => welt('eben', { hoehe: (x, y) => y * g, ...o }).W;
test('up to a gentle slope chairs, from thirteen per cent on blankets, everybody on them looks down the slope', () => {
  assert.equal(lade(hang(0.04), 'kaffee', 8).P0.stuehle.length, 6);
  assert.equal(lade(hang(0.11), 'kaffee', 8).P0.stuehle.length, 6);
  const L = lade(hang(0.2), 'kaffee', 8),
    D = L.N.sitze.filter(s => s.decke);
  assert.equal(L.P0.stuehle.length, 0);
  assert.equal(D.length, 6);
  for (const s of D) assert.ok(Math.abs(NZ.dreh(s.yaw, 180)) < 3, `Blick nach ${s.yaw}`);
  // … two rows, and nobody sits on another's blanket
  D.forEach((a, i) => D.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0.9)));
  assert.deepEqual(schau(L), []);
  assert.ok(
    D.some(s => s.mal > 0),
    'jemand saß dort'
  );
  const alt = L.F.G.filter(a => a.alter > 60).map(a => a.i);
  assert.ok(!L.F.mess.sitz.wer || alt.every(i => !D.some(s => s.wer === i)));
});
test('in the snow nobody sits on a blanket: they stand round the fire, and the findings say so', () => {
  for (const g of [0.15, 0.25]) {
    const L = lade(hang(g), 'gluehwein', 8);
    assert.equal(L.N.sitze.filter(s => s.decke).length, 0, `${g}`);
    assert.deepEqual(schau(L), []);
    assert.equal(L.F.mess.kommt, 8);
    const T = befunde(L),
      s = T.find(q => q.k === 'sitze');
    assert.equal(s.titel, 'Nirgends zum Hinsetzen');
    assert.match(s.text, /Im Winter steht man gern am Feuer/);
    assert.ok(!T.some(q => /Gras|Decke/.test(q.titel + q.text)), T.map(q => q.text).join(' | '));
  }
});
test('table, grill and fire stand on slopes up to thirty per cent, with something under their feet; beyond that the garden needs a level area', () => {
  for (const g of [0.08, 0.15, 0.25, 0.29]) {
    const L = lade(hang(g), 'grill', 8);
    assert.ok(L.P0.tisch && L.P0.grill, `${g}`);
    assert.ok(
      L.P0.schief.some(q => q.was === 'tisch' && Math.abs(q.g - g) < 0.03),
      `${g}`
    );
    schau(L);
    const b = befunde(L).find(q => q.k === 'eben');
    assert.equal(b.titel, 'Der Tisch steht auf Klötzen');
    assert.equal(b.abhilfe.art, 'eben');
    assert.equal(befunde(L, { boden: false }).find(q => q.k === 'eben').abhilfe, null);
  }
  const L = lade(hang(0.4), 'grill', 8);
  assert.equal(L.P0.tisch, null);
  schau(L);
  const b = befunde(L).find(q => q.k === 'eben');
  assert.equal(b.titel, 'Nirgends eben genug');
  assert.ok(b.w > 90 && b.oben, 'zuerst zu sehen');
});
test('the party stays together: nothing is carried across the garden for a place that is a little more level', () => {
  for (const name of ['hang', 'steil', 21, 9]) {
    const { P0 } = lade(welt(name).W, 'grill', 8);
    for (const k of ['tisch', 'grill', 'feuer']) if (P0[k]) assert.ok(Math.hypot(P0[k].x - P0.m[0], P0[k].y - P0.m[1]) < 17, `${name} ${k}`); // prettier-ignore
  }
});
test('„Ebene Fläche anlegen“: along the slope, on free ground, large enough – and the next party takes place there', () => {
  const g = 0.25,
    W = hang(g),
    L = lade(W, 'grill', 8);
  schau(L);
  const A = befunde(L).find(q => q.k === 'eben').abhilfe,
    N = NZ.netz(W, ORT.verbinde),
    q = RE.ebene(N, A.bei, A.w, A.d);
  assert.ok(q);
  assert.ok(Math.abs(NZ.dreh(q.az, 90)) < 2 || Math.abs(NZ.dreh(q.az, 270)) < 2, `Längsseite nach ${q.az}`);
  assert.ok(Math.abs(q.fall - g * q.d) < 0.1);
  assert.ok(NZ.flaeche(N, q.x, q.y, q.az, q.w, q.d), 'frei');
  // the ground with it: level inside, as it was outside
  const M = lade(hang(0, { hoehe: (x, y) => (Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y) < q.d / 2 ? q.y * g : y * g) }), 'grill', 8), // prettier-ignore
    drin = p => p && Math.abs(p.x - q.x) < q.w / 2 && Math.abs(p.y - q.y) < q.d / 2;
  assert.ok(M.P0.stuehle.length >= 4 && M.P0.stuehle.every(drin), `${M.P0.stuehle.length} Stühle`);
  assert.ok(drin(M.P0.tisch), 'der Tisch');
  // nothing to do on level ground
  assert.equal(RE.ebene(NZ.netz(welt('eben').W, ORT.verbinde), [0, 0], 6, 4), null);
});
