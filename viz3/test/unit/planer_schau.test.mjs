// the show while a garden loads (planer/schau_rein.js): the small model of any plot, the places where its scenes play, the programme
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCHAUREIN as S } from '../../planer/schau_rein.js';
import { RISS } from '../../src/grund/ablage/ablage_riss.js';
const B = n => JSON.parse(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')),
  BEISPIELE = ['eben', 'hang', 'l-form', 'schrebergarten'],
  leer = grenze => ({ grenze, ort: { lat: 51, lon: 10 }, bestand: [] }),
  ORTE = ['baum', 'bank', 'haufen', 'feuer'];
const formen = {
  winzig: [[0, 0], [7, 0], [7, 6], [0, 6]], // prettier-ignore
  handtuch: [[0, 0], [6, 0], [6, 42], [0, 42]], // prettier-ignore
  gross: [[-60, -45], [55, -50], [70, 40], [-50, 52]], // prettier-ignore
  haken: [[0, 0], [30, 0], [30, 8], [9, 8], [9, 30], [0, 30]], // prettier-ignore
  andersherum: [[0, 6], [7, 6], [7, 0], [0, 0]], // prettier-ignore
  dreieck: [[0, 0], [24, 2], [6, 19]], // prettier-ignore
};
const imGarten = (M, q, wer) => assert.ok(S.drin(M.rand, q[0], q[1]) || S.naechster(M.rand, q[0], q[1]).d < 0.05, `${wer} liegt draußen: ${q}`);

test('jedes Beispiel wird ein Modell, das an einen Helfer gehen kann, und jede Szene hat ihren Platz im Garten', () => {
  for (const n of BEISPIELE)
    for (const seite of [0, 70, 160, 250, 340]) {
      const p = B(n),
        M = S.modell(p, RISS.geplant(p), seite);
      structuredClone(M);
      assert.ok(M.m2 > 100 && M.haeuser.length && M.baeume.length, n);
      for (const o of ORTE) {
        imGarten(M, M.orte[o], `${n} ${seite} ${o}`);
        assert.ok(!M.haeuser.some(h => S.drin(h.P, ...M.orte[o])), `${n} ${seite}: ${o} steht im Haus`);
      }
      // (nobody plants an apple tree in the middle of his terrace)
      for (const f of M.flaechen.filter(f => f.P && /terrasse|hof/.test(f.art))) assert.ok(!S.drin(f.P, ...M.orte.baum), `${n} ${seite}: Baum auf dem Pflaster`);
      // the way begins at a wall of a house
      const w = M.orte.weg[0];
      assert.ok(Math.min(...M.haeuser.map(h => S.naechster(h.P, w[0], w[1]).d)) < 0.05, `${n} ${seite}: Weg beginnt nicht am Haus`);
      assert.ok(M.orte.wegLang > 1 && M.orte.weg.every(q => q.every(Number.isFinite)));
    }
});
test('was die Hand bringt, steht nicht hinter einem Baum oder einem Haus', () => {
  // (one looks down at 40 degrees: what stands before a place within that slope hides it)
  for (const n of BEISPIELE) {
    const p = B(n),
      M = S.modell(p, {}, 250),
      e2 = M.orte.e2;
    for (const o of ['baum', 'bank', 'haufen'])
      for (let d = 0.5; d < 14; d += 0.5) {
        const [x, y] = [M.orte[o][0] - e2[0] * d, M.orte[o][1] - e2[1] * d],
          h = 0.6 + d * 0.84;
        assert.ok(!M.baeume.some(b => h > b.h * 0.25 && h < b.h * 0.95 && Math.hypot(b.x - x, b.y - y) < b.r * 0.8), `${n}: ${o} hinter einem Baum`);
        assert.ok(!M.haeuser.some(q => h < q.F * 0.85 && S.drin(q.P, x, y)), `${n}: ${o} hinter einem Haus`);
      }
  }
});
test('auch auf winzigen, schmalen, großen und verwinkelten Grundstücken ohne Haus und Baum', () => {
  for (const [n, g] of Object.entries(formen)) {
    const M = S.modell(leer(g), {}, 200);
    structuredClone(M);
    assert.ok(S.inhalt(M.rand) > 0, `${n}: gegen den Uhrzeigersinn`);
    for (const o of ORTE) imGarten(M, M.orte[o], `${n} ${o}`);
    assert.ok(M.orte.R >= 1.6 && M.orte.R <= 6.5, n);
    assert.deepEqual(M.eben, [0, 0, 0]);
  }
});
test('der Hang wird eine schiefe Ebene, so steil wie er ist', () => {
  const p = B('hang'),
    [a, b] = S.modell(p, {}, 250).eben;
  assert.ok(Math.hypot(a, b) > 0.1 && Math.hypot(a, b) < 0.25, `${a} ${b}`);
  assert.ok(Math.hypot(...S.modell(B('eben'), {}, 250).eben.slice(0, 2)) < 0.02);
});
test('jede Dachform: die Wände reichen bis ans Dach, nichts ist höher als der First', () => {
  const G = [[0, 0], [10, 0], [10, 7], [0, 7]]; // prettier-ignore
  for (const dach of ['flach', 'pult', 'sattel', 'krueppelwalm', 'mansard', 'walm', 'zelt', undefined])
    for (const az of [90, 0, 37, undefined]) {
      const D = S.dach({ grundriss: G, traufe: 3, first: 6, dach, az }),
        Z = D.G.flat().map(q => q[2]);
      assert.ok(D.G.length >= 1 && D.G.every(f => f.length >= 3 && f.flat().every(Number.isFinite)), `${dach} ${az}`);
      assert.ok(Math.max(...Z) <= 6.001 && Math.min(...Z) >= 2.9, `${dach} ${az}: ${Math.min(...Z)} … ${Math.max(...Z)}`);
      assert.ok(D.P.every(q => q[2] >= 2.9 && q[2] <= 6.001), `${dach} ${az}: Wand`);
    }
  // the roof as the offices have measured it goes before the form
  const D = S.dach({ grundriss: G, flaechen: [[[0, 0, 3], [10, 0, 3], [5, 3.5, 8]]] }); // prettier-ignore
  assert.equal(D.G.length, 1);
  assert.equal(D.F, 8);
});
test('die Sonne: morgens im Osten, mittags hoch im Süden, abends im Westen', () => {
  const [o] = S.sonne(51, 8),
    m = S.sonne(51, 13.2),
    [w, , t] = S.sonne(51, 20.5);
  assert.ok(o > 0.7 && w < -0.7 && t > 0 && t < 0.2);
  assert.ok(Math.abs(m[0]) < 0.01 && m[1] < 0 && m[2] > 0.85);
});
test('der Ablauf: lückenlos, kurze Sätze, und wer wiederkommt, sieht die nächste Szene', () => {
  const A = S.ablauf();
  assert.deepEqual(A.slice(0, 3).map(s => s.id), ['anfang', 'heute', 'baum']);
  A.forEach((s, i) => assert.equal(s.von, i ? A[i - 1].bis : 0));
  assert.ok(A[1].bis <= 7000, 'der erste Handgriff kommt in den ersten sieben Sekunden');
  for (const s of [...A, ...S.SZENEN]) {
    assert.ok(s.satz.length <= 48, `zu lang: ${s.satz}`);
    for (const w of [s.wo, s.finger]) if (w) assert.ok(w.length <= 62, `zu lang: ${w}`);
  }
  const C = S.ablauf(5);
  assert.equal(C[2].id, S.SZENEN[5].id);
  assert.ok(C[1].bis < A[1].bis, 'beim Wiederkommen steht der Garten schneller da');
  assert.equal(new Set(C.map(s => s.id)).size, S.SZENEN.length + 2);
});
