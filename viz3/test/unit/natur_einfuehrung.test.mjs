// natur-einfuehrung: the introduction's pure part (viz3/src/gg/gg_einf_rein.js) – where a card stands, what is remembered, which hint is due, how the pointer
// moves, and that film, words and lessons fit together
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGEINREIN as E } from '../../src/gg/gg_einf_rein.js';
const F = { w: 1280, h: 631 }, // Falko's window
  K = { w: 336, h: 170 };
const box = o => ({ l: o.x, t: o.y, r: o.x + K.w, b: o.y + K.h });
test('the card never covers what it speaks of and stays in the picture', () => {
  for (let x = 0; x < F.w - 40; x += 62)
    for (let y = 0; y < F.h - 30; y += 47) {
      const z = { l: x, t: y, r: x + 40, b: y + 30 },
        o = E.karte(F, z, K, { l: 0, r: 0, oben: 60, unten: 60 }),
        k = box(o);
      assert.equal(E.deckt(k, z), 0, `${x} ${y} ${JSON.stringify(o)}`);
      assert.ok(k.l >= 0 && k.t >= 0 && k.r <= F.w && k.b <= F.h, JSON.stringify(o));
      assert.ok(o.pfeil >= 0 && o.pfeil <= K.w);
    }
});
test('under the bar, above the lever, beside a window', () => {
  assert.equal(E.karte(F, { l: 700, t: 20, r: 730, b: 52 }, K).seite, 'unten');
  assert.equal(E.karte(F, { l: 700, t: 585, r: 780, b: 615 }, K).seite, 'oben');
  // a shelf of the library: the card stands beside the library, its neighbours stay in sight
  const bib = { l: 12, t: 72, r: 312, b: 610 },
    o = E.karte(F, { l: 200, t: 130, r: 236, b: 172 }, K, { l: 312, frei: [bib], ein: bib });
  assert.equal(o.seite, 'rechts');
  assert.ok(o.x >= 312, JSON.stringify(o));
  // a window at the right: to its left
  const zeit = { l: 960, t: 60, r: 1250, b: 440 };
  assert.equal(E.karte(F, { l: 1000, t: 300, r: 1060, b: 330 }, K, { frei: [zeit], ein: zeit }).seite, 'links');
  // nothing to point at: in the free middle, no arrow
  assert.deepEqual(
    [E.karte(F, null, K, { l: 312, r: 0, oben: 60 }).seite, E.karte(F, null, K, { l: 312, r: 0, oben: 60 }).y],
    ['', 72]
  );
});
test('what is remembered: strange things do not get in', () => {
  assert.ok(E.ok(null) && E.ok({ v: 1, fertig: { garten: 1 }, tipps: {} }));
  assert.ok(!E.ok({ v: 2 }) && !E.ok('x') && !E.ok({ v: 1, fertig: [1] }));
  assert.deepEqual(E.stand('kaputt'), { v: 1, fertig: {}, film: 0, tipps: {}, aus: false });
  const s = E.stand({ v: 1, fertig: { garten: 1 } });
  assert.equal(E.naechste(s), 'werkstatt');
  assert.equal(E.naechste(E.stand({ v: 1, fertig: { garten: 1, werkstatt: 1, geniessen: 1 } })), null);
});
test('a hint comes once, the newest window first, with rest between two', () => {
  const s = E.stand(null);
  assert.equal(E.tipp(['ggzeit', 'ggvor'], s, { jetzt: 100, zuletzt: -1e9 }), 'ggvor');
  s.tipps.ggvor = 1;
  assert.equal(E.tipp(['ggzeit', 'ggvor'], s, { jetzt: 100, zuletzt: 90 }), null);
  assert.equal(E.tipp(['ggzeit', 'ggvor'], s, { jetzt: 100 + E.RUHE, zuletzt: 90 }), 'ggzeit');
  assert.equal(E.tipp(['gibtsnicht'], s, { jetzt: 1e3, zuletzt: 0 }), null);
  s.aus = true;
  assert.equal(E.tipp(['ggzeit'], s, { jetzt: 1e3, zuletzt: 0 }), null);
});
test('hints and film: short sentences, no dash in the middle, the film in order', () => {
  for (const [k, t] of Object.entries(E.TIPP)) {
    assert.ok(t.length <= 105, `${k}: ${t.length}`);
    assert.ok(/[.!?]$/.test(t), k);
    assert.ok(!/ [–—] /.test(t), k);
  }
  // (v60) for fingers no key and no mouse is spoken of, neither in their own nor in those they share
  for (const k of Object.keys(E.TIPPFINGER)) assert.ok(E.TIPP[k], k);
  for (const k of Object.keys(E.TIPP)) {
    const t = E.tippText(k, true);
    // (on foot the line above says it already: no card on the circle)
    if (k === 'ansicht:fuss') assert.equal(t, '');
    else assert.ok(t.length <= 105 && /[.!?]$/.test(t) && !/ [–—] /.test(t), `${k}: ${t}`);
    assert.ok(!/\bTaste\b|\bMaus\b|Klick|Entf|Mit R|\bE benutzt/.test(t), `${k}: ${t}`);
    assert.equal(E.tippText(k, false), E.TIPP[k]);
  }
  E.FILM.forEach(([a, t], i) => {
    assert.ok(t && (!i || a > E.FILM[i - 1][0]));
    assert.equal(E.satz(a + 0.1), t);
  });
  assert.equal(E.satz(0), E.FILM[0][1]);
});
test('the pointer: from one place to the other, in a bow, and evenly along a line', () => {
  assert.deepEqual(E.gleit([10, 20], [400, 300], 0).map(Math.round), [10, 20]);
  assert.deepEqual(E.gleit([10, 20], [400, 300], 1).map(Math.round), [400, 300]);
  const m = E.gleit([0, 0], [400, 0], 0.5);
  assert.ok(Math.abs(m[0] - 200) < 1 && Math.abs(m[1]) > 5 && Math.abs(m[1]) < 40, String(m));
  assert.ok(E.dauer([0, 0], [5, 0]) >= 0.5 && E.dauer([0, 0], [3000, 0]) <= 1.5);
  const P = [
    [0, 0],
    [100, 0],
    [100, 300],
  ];
  assert.deepEqual(E.strecke(P, 0.25), [100, 0]);
  assert.deepEqual(E.strecke(P, 1), [100, 300]);
  assert.deepEqual(E.strecke([[3, 4]], 0.5), [3, 4]);
  assert.deepEqual([E.winkel(350, 10), E.winkel(10, 350), E.winkel(90, 90)], [20, 20, 0]);
});
test('a lesson leaves out what has nothing to do here', () => {
  const L = [{ id: 'a' }, { id: 'b', nein: 1 }, { id: 'c' }],
    geht = s => !s.nein;
  assert.deepEqual([E.weiter(L, -1, geht), E.weiter(L, 0, geht), E.weiter(L, 2, geht)], [0, 2, -1]);
  assert.deepEqual(Object.keys(E.LEKTION), ['garten', 'werkstatt', 'geniessen']);
});
test('every area has its film: four minutes, a word about it, its music named', () => {
  assert.deepEqual(Object.keys(E.FILME), Object.keys(E.LEKTION));
  for (const [k, F] of Object.entries(E.FILME)) {
    assert.ok(F.sek > 200 && F.sek < 330, k);
    assert.equal(E.minuten(F.sek), '4 min');
    assert.ok(F.name && F.kurz && F.musik && F.satz.length <= 60 && !/[–—]/.test(F.satz), k);
  }
});
