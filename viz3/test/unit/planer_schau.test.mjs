// what one sees while a garden loads (planer/schau_rein.js, schau_kapitel.js): the plot in the picture, what is counted, the chapters of the film and their clock, when it is fetched at all
//   node --test viz3/test/unit/planer_schau.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCHAUREIN as S } from '../../planer/schau_rein.js';
import { SCHAUBILD } from '../../planer/schau_bild.js';
import { KAPITEL as K } from '../../planer/schau_kapitel.js';
import { RISS } from '../../src/grund/ablage/ablage_riss.js';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
const wo = p => new URL('../../' + p, import.meta.url),
  B = n => JSON.parse(fs.readFileSync(wo(`planer/beispiele/${n}.json`), 'utf8')),
  BEISPIELE = ['eben', 'hang', 'l-form', 'schrebergarten'],
  EN = JSON.parse(fs.readFileSync(wo('src/grund/sprache/en/klein.json'), 'utf8')),
  FENSTER = [
    { b: 1280, h: 631, frei: { l: 332, r: 0, o: 10, u: 124 } },
    { b: 1280, h: 631, frei: { l: 0, r: 0, o: 10, u: 124 } },
    { b: 375, h: 812, frei: { l: 0, r: 0, o: 120, u: 236 } },
  ];

test('das Grundstück liegt im freien Teil des Bildes, genau auf dem Plan darunter', () => {
  for (const n of BEISPIELE)
    for (const f of FENSTER) {
      const p = B(n),
        M = S.platz(p, f),
        F = f.frei;
      for (const [x, y] of M.rand)
        assert.ok(x >= F.l && x <= f.b - F.r && y >= F.o && y <= f.h - F.u, `${n}: ${x} ${y}`);
      // (the border as the plan draws it, moved down by what stands above it)
      const svg = RISS.svg(p, { b: f.b, h: f.h - F.o - F.u, links: F.l }),
        L = svg
          .match(/data-t="grenze"[^>]* d="M([^Z]*)Z/)[1]
          .split('L')
          .map(q => q.split(' ').map(Number));
      M.rand.forEach(([x, y], i) =>
        assert.ok(Math.abs(L[i][0] - x) < 0.11 && Math.abs(L[i][1] + F.o - y) < 0.11, `${n} ${i}: ${L[i]} ${x} ${y}`)
      );
      structuredClone(M);
      assert.ok(M.m2 > 100 && M.meter.length === p.grenze.length);
    }
});
test('gezählt wird, was dasteht', () => {
  const p = { grenze: [[0, 0], [20, 0], [20, 20], [0, 20]], bestand: [{ typ: 'haus', funktion: 'wohnhaus', grundriss: [[1, 1], [9, 1], [9, 8], [1, 8]] }, { typ: 'haus', funktion: 'garage' }, { typ: 'baum', x: 12, y: 12, krone: 5 }, { typ: 'strauch', x: 15, y: 3 }, { typ: 'hecke' }] }; // prettier-ignore
  assert.deepEqual(S.zaehlt(p), { haus: 2, wohnhaus: 1, baum: 1, strauch: 1 });
  const M = S.platz(p, FENSTER[1]);
  assert.equal(M.haeuser.length, 1);
  assert.equal(M.baeume.length, 2);
  assert.ok(M.baeume[0][0] < M.baeume[1][0], 'von links nach rechts');
  assert.equal(Math.round(M.m2), 400);
  assert.deepEqual(S.zaehlt({ grenze: p.grenze }), { haus: 0, wohnhaus: 0, baum: 0, strauch: 0 });
});
test('das Licht läuft einmal herum und kommt an', () => {
  const M = S.platz(B('l-form'), FENSTER[0]),
    lang = L => L.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0), 0);
  for (const k of [0, 0.2, 0.5, 0.9, 1]) assert.ok(Math.abs(lang(S.spur(M, k)) - k * M.lang) < 0.01, String(k));
  const E = S.spur(M, 1).at(-1);
  assert.ok(Math.hypot(E[0] - M.rand[0][0], E[1] - M.rand[0][1]) < 0.01);
});
test('die Zahlen stehen in einer Ecke, in der wenig vom Grundstück liegt', () => {
  const p = { grenze: [[0, 0], [30, 0], [30, 5], [6, 30], [0, 30]], bestand: [] }, // prettier-ignore
    M = S.platz(p, FENSTER[1]),
    W = SCHAUBILD.block({ was: 'dein Grundstück', haus: '1 Haus', gruen: '6 Bäume' }),
    [x, y] = S.ecke(M, W, { x0: 16, y0: 36, x1: 1264, y1: 497 });
  assert.ok(x > 640 && y < 200, `${x} ${y}: oben rechts ist frei`);
  const Q = S.ecke({ rand: [[600, 0], [1280, 0], [1280, 600], [600, 600]] }, W, { x0: 16, y0: 36, x1: 1264, y1: 497 }); // prettier-ignore
  assert.ok(Q[0] < 100, 'sonst links');
});
test('jedes Kapitel hat seinen Satz, sein Bild und sein Englisch', () => {
  assert.ok(K.L.length >= 8 && K.dauer > 30 && K.dauer < 60);
  assert.equal(K.L[0][1], 0);
  K.L.forEach(([id, t], i) => {
    const s = S.SAETZE.find(q => q.id === id);
    assert.ok(s, id);
    assert.ok((i + 1 < K.L.length ? K.L[i + 1][1] : K.dauer) - t >= 2.8, `${id}: zu kurz zum Lesen`);
    assert.ok(fs.existsSync(wo(`planer/schau/${id}.webp`)), id);
  });
  // (without the film the pictures are shown; it is laid beside them by tools/planer/schau_schneiden.py)
  const film = wo('planer/schau/schau.mp4');
  assert.ok(!fs.existsSync(film) || fs.statSync(film).size < 5.2e6);
  // (this page has klein.json at once, the other tables come later)
  const offen = new Set(),
    en = UEBERSETZER.baue(EN, { offen });
  for (const s of S.SAETZE) for (const t of [s.satz, s.wo, s.tipp, s.finger].filter(Boolean)) assert.notEqual(en(t), t);
  assert.deepEqual([...offen], []);
});
test('die Uhr der Kapitel: jede Runde beginnt mit dem nächsten und lässt keine Lücke', () => {
  for (let ab = 0; ab < K.L.length; ab++) {
    const R = S.runde(K, ab);
    assert.equal(R[0].id, K.L[ab][0]);
    assert.equal(R[0].von, 0);
    R.forEach((q, i) => i && assert.ok(Math.abs(q.von - R[i - 1].bis) < 1e-6, `${ab} ${q.id}`));
    assert.ok(Math.abs(R.at(-1).bis - K.dauer * 1000) < 1e-6);
    // the film set so that this chapter begins in 1.4 s, and on air a moment later
    const s = S.stelle(K, ab, 1400);
    assert.ok(s >= 0 && s < K.dauer);
    assert.equal(S.kapitel(K, s + 1.5), ab);
    assert.equal(S.kapitel(K, s + 1.2), (ab + K.L.length - 1) % K.L.length);
  }
  assert.equal(S.kapitel(K, K.dauer - 0.1), K.L.length - 1);
});
test('der Film kommt nur, wo das Netz Platz hat', () => {
  assert.equal(S.netz(), true);
  assert.equal(S.netz({ saveData: true }), false);
  assert.equal(S.netz({ effectiveType: '3g' }), false);
  assert.equal(S.netz({ effectiveType: '4g', downlink: 1.5 }), false);
  assert.equal(S.netz({ effectiveType: '4g', downlink: 10 }), true);
  assert.equal(S.netz({}, { bytes: 3e6, ms: 6000 }), false); // 4 Mbit/s
  assert.equal(S.netz({}, { bytes: 3e6, ms: 900 }), true);
});
