// feat/garten-griff3: staking without friction – the maths (gg/gg_griff_rein.js): a line's pieces end where the hand is, what catches
// a corner (points, directions), the corner's angle in words, a gate taking its place in a fence line – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GGGRIFFREIN as G } from '../../src/gg/gg_griff_rein.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const summe = L => L.reduce((s, q) => s + q.w, 0);

test('a line in several pieces ends where the hand is: the lengths are steps of 10 cm and add up to the span', () => {
  const lim = GBKAT.typ('wasserlauf').lim.w; // 1.5 … 4 m
  // 9.5 m in three pieces: equal pieces rounded each by itself were 3 × 3.2 = 9.6 m
  let L = G.linie([0, 0], [9.5, 0], lim);
  assert.deepEqual(
    L.map(q => q.w),
    [3.2, 3.1, 3.2]
  );
  assert.ok(near(summe(L), 9.5, 1e-9) && near(G.linienEnde([0, 0], L)[0], 9.5, 1e-9));
  // every piece starts where the one before ends
  for (let i = 1; i < L.length; i++) {
    const a = G.enden(L[i - 1])[1],
      b = G.enden(L[i])[0];
    assert.ok(near(a[0], b[0], 1e-9) && near(a[1], b[1], 1e-9), 'piece ' + i + ' starts at the end of the one before');
  }
  // many spans: never more than 5 cm from the hand along the line, every piece a step of 10 cm within the type's limits
  for (let k = 0; k < 400; k++) {
    const len = 0.3 + ((k * 0.173) % 23),
      R = G.linie([1, 2], [1 + len, 2], lim),
      S = summe(R);
    assert.ok(Math.abs(S - Math.max(lim[0], len)) <= 0.05 + 1e-9, len.toFixed(3) + ' m → ' + S.toFixed(2));
    for (const q of R) {
      assert.ok(q.w >= lim[0] - 1e-9 && q.w <= lim[1] + 1e-9, 'within the limits: ' + q.w);
      assert.ok(near(q.w * 10, Math.round(q.w * 10), 1e-9), 'a step of 10 cm: ' + q.w);
    }
  }
  // a caught direction is kept to a hundredth of a degree; without one: whole degrees as before
  L = G.linie([0, 0], [3, 4], [1, 9], { az: 36.87 });
  assert.equal(L[0].az, 36.87);
  assert.ok(near(G.linienEnde([0, 0], L)[0], 3, 2e-3) && near(G.linienEnde([0, 0], L)[1], 4, 2e-3));
  assert.equal(G.linie([0, 0], [3, 4], [1, 9])[0].az, 37);
});

test('what catches a corner: points first, then directions – the piece before, the boundary, the compass; Alt leaves it free', () => {
  const punkte = [
    [10, 0, 'Ende'],
    [0, 0, 'Anfang'],
  ];
  // a point within reach takes the hand; the direction from the corner before runs through it
  let r = G.pflockPunkt([9.8, 0.15], [4, 3], { punkte, tolP: 0.3 });
  assert.deepEqual([r.p, r.art, r.was], [[10, 0], 'punkt', 'Ende']);
  assert.ok(near(r.az, G.richtung([4, 3], [10, 0]), 0.006));
  // out of reach: free
  r = G.pflockPunkt([9.5, 0.4], null, { punkte, tolP: 0.3 });
  assert.deepEqual([r.p, r.art, r.az], [[9.5, 0.4], '', null]);
  // the corner one comes from never catches (a piece of no length)
  r = G.pflockPunkt([0.1, 0.1], [0, 0], { punkte, tolP: 0.3 });
  assert.equal(r.art, '');
  // straight on and square to the piece before (it ran to az 30)
  r = G.pflockPunkt([5 + Math.sin(0.55) * 6, 5 + Math.cos(0.55) * 6], [5, 5], { vor: 30 });
  assert.deepEqual([r.art, r.az, r.was], ['winkel', 30, 'gerade']);
  r = G.pflockPunkt([5 + Math.sin(2.12) * 4, 5 + Math.cos(2.12) * 4], [5, 5], { vor: 30 });
  assert.deepEqual([r.art, r.az, r.was], ['winkel', 120, 'recht']);
  // … the point lies on that line, as far from the corner as the hand was along it
  assert.ok(near(G.richtung([5, 5], r.p), 120, 1e-6));
  assert.ok(near(Math.hypot(r.p[0] - 5, r.p[1] - 5), 4 * Math.cos(2.12 - (120 * Math.PI) / 180), 1e-9));
  // the boundary's direction (17.5°) and square to it
  r = G.pflockPunkt([Math.sin(1.9) * 8, Math.cos(1.9) * 8], [0, 0], { richtungen: [{ az: 17.5, was: 'grenze' }] });
  assert.deepEqual([r.art, r.az, r.was], ['winkel', 107.5, 'grenze']);
  // the compass
  r = G.pflockPunkt([6.3, -0.2], [0, 0], {});
  assert.deepEqual([r.art, r.az, r.was, r.p[0], Math.abs(r.p[1]) < 1e-9], ['winkel', 90, 'nord', 6.3, true]);
  // beyond four degrees nothing catches; a short piece (under half a metre) is free; Alt: free
  assert.equal(G.pflockPunkt([6, -0.6], [0, 0], {}).art, '');
  assert.equal(G.pflockPunkt([0.3, 0.01], [0, 0], {}).art, '');
  assert.equal(G.pflockPunkt([6.3, -0.2], [0, 0], { frei: true }).art, '');
  assert.equal(G.pflockPunkt([9.9, 0.1], [4, 3], { punkte, tolP: 0.3, frei: true }).art, '');
  // the nearest direction wins; the piece before comes before the compass when both ask for the same
  r = G.pflockPunkt([0.1, 7], [0, 0], { vor: 90 });
  assert.deepEqual([r.az, r.was], [0, 'recht']);
});

test('the corner in words: against the piece before its angle, for the first piece the compass', () => {
  assert.equal(G.winkelText(90, 90), 'geradeaus');
  assert.equal(G.winkelText(0, 90), 'rechter Winkel');
  assert.equal(G.winkelText(180, 90), 'rechter Winkel');
  assert.equal(G.winkelText(45, 0), 'Ecke 135°');
  assert.equal(G.winkelText(276, 0), 'Ecke 96°');
  assert.equal(G.winkelText(350, 10), 'Ecke 160°');
  assert.equal(G.winkelText(90), 'nach Osten');
  assert.equal(G.winkelText(78), 'nach Osten, 78°');
  assert.equal(G.winkelText(359), 'nach Norden, 359°');
  assert.equal(G.winkelText(225, null), 'nach Südwesten');
  // turns: −180 … 180, to the right positive
  assert.deepEqual([G.dreh(350, 10), G.dreh(10, 350), G.dreh(0, 180)], [20, -20, -180]);
  // a piece's ends: its local x axis runs along az
  const e = G.enden({ x: 2, y: 3, az: 90, w: 4 });
  assert.ok(near(e[0][0], 0) && near(e[1][0], 4) && near(e[0][1], 3) && near(e[1][1], 3));
});
