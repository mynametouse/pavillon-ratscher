// what one sees while a garden loads (planer/schau_rein.js, schau_kapitel.js): the plot in the picture, what is counted, the chapters of the film and their clock, when it is fetched at all
//   node --test viz3/test/unit/planer_schau.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCHAUREIN as S } from '../../planer/schau_rein.js';
import { SCHAUBILD } from '../../planer/schau_bild.js';
import { KAPITEL as K_, HOCH } from '../../planer/schau_kapitel.js';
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
    { b: 812, h: 354, frei: { l: 44, r: 505, o: 36, u: 4 } }, // (a phone held across: the plot at the left, the words beside it)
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
      const svg = RISS.svg(p, { b: f.b, h: f.h - F.o - F.u, links: F.l, rechts: F.r }),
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
  const K = K_;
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
test('der hochkante Film: jedes Kapitel hat seinen Satz, sein Bild und sein Englisch, und er spricht vom Finger', () => {
  assert.ok(HOCH.L.length >= 6 && HOCH.dauer >= 24 && HOCH.dauer <= 32, String(HOCH.dauer));
  assert.deepEqual(
    HOCH.L.map(q => q[0]),
    S.HOCH.map(q => q.id)
  );
  assert.equal(HOCH.L[0][1], 0);
  const offen = new Set(),
    en = UEBERSETZER.baue(EN, { offen });
  HOCH.L.forEach(([id, t], i) => {
    const s = S.HOCH[i],
      lang = (i + 1 < HOCH.L.length ? HOCH.L[i + 1][1] : HOCH.dauer) - t,
      bild = wo(`planer/schau/hoch/${id}.webp`);
    assert.ok(lang >= 3.4 && lang <= 4.7, `${id}: ${lang} s`);
    assert.ok(fs.statSync(bild).size < 9e4, id);
    for (const q of [s.satz, s.wo]) {
      assert.ok(!/klick|maus|links|rechts/i.test(q), q);
      assert.notEqual(en(q), q);
    }
    assert.ok(s.satz.length <= 62 && s.wo.length <= 62, `${id}: zwei Zeilen und zwei`);
  });
  for (const q of ['Dein Garten lädt noch', 'Film ohne Ton', 'Ein paar Bilder', 'Was du hier machen kannst', 'Solange dein Garten lädt, siehst du hier, was du darin machen kannst.']) assert.notEqual(en(q), q); // prettier-ignore
  assert.deepEqual([...offen], []);
});
test('der hochkante Film ist 720 mal 960, ohne Ton, klein genug und beginnt, bevor er ganz da ist', () => {
  const d = fs.readFileSync(wo('planer/schau/hoch.mp4')),
    i = d.indexOf('avc1', d.indexOf('stsd'));
  assert.ok(d.length <= 2.2e6, String(d.length));
  assert.deepEqual([d.readUInt16BE(i + 28), d.readUInt16BE(i + 30)], [720, 960]);
  assert.ok(d.indexOf('moov') < d.indexOf('mdat'));
  assert.equal(d.indexOf('soun'), -1);
});
test('am Handy: wo das Bild steht, hochkant und quer', () => {
  const lage = (b, h) => S.lage(b, h, true);
  assert.deepEqual([lage(375, 664), lage(812, 354), lage(667, 331), lage(820, 1106), lage(1180, 750)], ['hoch', 'quer', 'quer', 'breit', 'breit']); // prettier-ignore
  // (no finger: as it always was, a low window as well)
  assert.deepEqual([S.lage(1280, 631, false), S.lage(1280, 400, false), S.lage(600, 800, false)], ['breit', 'breit', 'hoch']); // prettier-ignore
  // as wide as the phone and 3 to 4, between the card above and the one below; with the line that says whose photo it is there is room for it
  for (const quelle of [false, true]) {
    const q = S.buehne({ b: 375, h: 664, lage: 'hoch', frei: { l: 0, r: 0, o: 103, u: 65 }, aufrecht: true, quelle });
    assert.deepEqual([q.x, q.w, q.h], [12, 351, 468]);
    assert.ok(q.y >= 103 + 8 && q.y + q.h <= 664 - 65 - (quelle ? 18 : 12), JSON.stringify(q));
  }
  // where the choice stands below it, a strip of the same film
  for (const [b, h, o, u] of [
    [375, 664, 103, 272],
    [320, 548, 89, 230],
    [412, 785, 103, 272],
    [360, 560, 89, 230],
  ]) {
    // prettier-ignore
    const q = S.buehne({ b, h, lage: 'hoch', frei: { l: 0, r: 0, o, u }, aufrecht: true, quelle: true });
    assert.ok(q.w === b - 24 && q.h >= 180 && q.y > o && q.y + q.h <= h - u, `${b} ${h}: ${JSON.stringify(q)}`);
  }
  // held across: as high as the window, and more than half of it is left for the words
  for (const [b, h, l] of [
    [812, 265, 44],
    [812, 354, 44],
    [667, 331, 0],
    [915, 300, 0],
  ]) {
    // prettier-ignore
    const q = S.buehne({ b, h, lage: 'quer', frei: { l, r: l, o: 0, u: 0 }, aufrecht: true });
    assert.ok(q.y === 10 && q.h === h - 20 && q.x === l + 10 && Math.abs(q.w / q.h - 0.75) < 0.01, JSON.stringify(q));
    assert.ok(b - l - (q.x + q.w) > b * 0.5, JSON.stringify(q));
  }
  // a tablet gets the film that fills more of its room
  const T = (b, h, l = 0) => ({ b, h, lage: 'breit', frei: { l, r: 0, o: 10, u: 164 } });
  assert.deepEqual([S.aufrecht(T(820, 1049)), S.aufrecht(T(820, 1049, 332)), S.aufrecht(T(1180, 693)), S.aufrecht(T(1180, 693, 332))], [true, true, false, false]); // prettier-ignore
  // the wide film of a laptop stands where it always stood
  assert.deepEqual(S.buehne({ b: 1280, h: 574, lage: 'breit', frei: { l: 332, r: 0, o: 10, u: 124 }, aufrecht: false }), { x: 432.6666666666667, y: 14, w: 746.6666666666666, h: 420 }); // prettier-ignore
});
for (const [K, film] of [
  [K_, 'der breite'],
  [HOCH, 'der hochkante'],
])
  test('die Uhr der Kapitel (' + film + '): jede Runde beginnt mit dem nächsten und lässt keine Lücke', () => {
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
