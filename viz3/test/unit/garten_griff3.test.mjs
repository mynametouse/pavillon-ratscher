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
  // two points on each other (the line's own start and the end of its first piece): the one named first takes the hand
  r = G.pflockPunkt([0.1, 0.05], [4, 3], {
    punkte: [
      [0, 0, 'Anfang'],
      [0.004, 0.003, 'Ende'],
    ],
    tolP: 0.3,
  });
  assert.equal(r.was, 'Anfang');
  r = G.pflockPunkt([0.004, 0.003], [4, 3], {
    punkte: [
      [0, 0, 'Anfang'],
      [0.004, 0.003, 'Ende'],
    ],
    tolP: 0.3,
  });
  assert.equal(r.was, 'Anfang');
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

test('a gate takes its place in a fence line: the fence before and after it, in steps of 10 cm, never shorter than a fence may be', () => {
  const lim = GBKAT.typ('zaun').lim.w, // 1.5 … 24 m
    zaun = { x: 10, y: 5, az: 90, w: 6 }, // from (7, 5) east to (13, 5)
    wT = GBKAT.typ('gartentor').def.w; // 1.2 m
  // held over the middle, 30 cm beside the line: it stands in the line, the fence runs on before and after it
  let r = G.torInZaun({ x: 10.04, y: 5.3, w: wT }, zaun, lim);
  assert.ok(near(r.x, 10) && near(r.y, 5) && r.az === 90 && near(r.d, 0.3));
  assert.deepEqual([r.links.w, r.rechts.w], [2.4, 2.4]);
  // fence, gate, fence run through: each part ends where the next begins
  const e = [
    G.enden({ ...r.links, az: 90 }),
    G.enden({ x: r.x, y: r.y, az: 90, w: wT }),
    G.enden({ ...r.rechts, az: 90 }),
  ];
  assert.ok(
    near(e[0][0][0], 7) && near(e[0][1][0], e[1][0][0]) && near(e[1][1][0], e[2][0][0]) && near(e[2][1][0], 13)
  );
  // anywhere along the piece: the three parts fill it exactly; no part is shorter than 1.5 m
  for (let x = 7; x <= 13; x += 0.137) {
    const q = G.torInZaun({ x, y: 4.8, w: wT }, zaun, lim),
      a = q.links ? q.links.w : 0,
      b = q.rechts ? q.rechts.w : 0;
    assert.ok(near(a + wT + b, 6, 1e-9), 'the parts fill the piece at x = ' + x.toFixed(2));
    assert.ok(
      (a === 0 || a >= 1.5 - 1e-9) && (b === 0 || b >= 1.5 - 1e-9),
      'no stub at x = ' + x.toFixed(2) + ': ' + a + ' / ' + b
    );
    assert.ok(near(a * 10, Math.round(a * 10), 1e-9), 'steps of 10 cm');
    assert.ok(Math.abs(q.x - x) <= 1.5 + 1e-9, 'the gate stays near the hand');
  }
  // near the start: the gate goes to the very start (no part before it) – or keeps the least length away
  r = G.torInZaun({ x: 7.9, y: 5, w: wT }, zaun, lim);
  assert.ok(r.links === null && near(r.x, 7.6) && near(r.rechts.w, 4.8));
  r = G.torInZaun({ x: 8.8, y: 5, w: wT }, zaun, lim);
  assert.ok(near(r.links.w, 1.5) && near(r.x, 9.1));
  // beside the line by more than the reach, or beyond its ends: not on the piece
  assert.equal(G.torInZaun({ x: 10, y: 5.7, w: wT }, zaun, lim), null);
  assert.equal(G.torInZaun({ x: 6.8, y: 5, w: wT }, zaun, lim), null);
  assert.ok(G.torInZaun({ x: 10, y: 5.7, w: wT }, zaun, lim, { quer: 1 }));
  // a slanting fence: the gate in its direction; the side the gate looked to is kept (the opposite direction when that is nearer)
  const schraeg = { x: 0, y: 0, az: 37, w: 8 };
  r = G.torInZaun({ x: 0.2, y: -0.1, w: wT, az: 200 }, schraeg, lim);
  assert.equal(r.az, 217);
  assert.equal(G.torInZaun({ x: 0.2, y: -0.1, w: wT, az: 50 }, schraeg, lim).az, 37);
  assert.ok(
    Math.abs(r.x * Math.cos((37 * Math.PI) / 180) - r.y * Math.sin((37 * Math.PI) / 180)) < 1e-9,
    'on the axis'
  );
  // a piece hardly longer than the gate: the gate takes its place; one that cannot leave a part of the least length: no place
  r = G.torInZaun({ x: 10.2, y: 5, w: 3.3 }, { x: 10, y: 5, az: 90, w: 3.5 }, lim);
  assert.ok(r.links === null && r.rechts === null && near(r.x, 10));
  assert.equal(G.torInZaun({ x: 10, y: 5, w: wT }, { x: 10, y: 5, az: 90, w: 2.2 }, lim), null);
  // just long enough for the gate and one part: the gate at one end
  r = G.torInZaun({ x: 10.3, y: 5, w: wT }, { x: 10, y: 5, az: 90, w: 3 }, lim);
  assert.ok((r.links === null) !== (r.rechts === null) && near((r.links || r.rechts).w, 1.8));
});

test('a gate leaves its place in a line: the fence closes behind it', () => {
  const lim = GBKAT.typ('zaun').lim.w,
    zaun = { x: 10, y: 5, az: 90, w: 6 },
    wT = 1.2,
    r = G.torInZaun({ x: 10.04, y: 5.3, w: wT }, zaun, lim),
    tor = { x: r.x, y: r.y, az: r.az, w: wT },
    stk = (id, q, k = 'zaun|{}') => ({ id, x: q.x, y: q.y, az: 90, w: q.w, k, max: lim[1] });
  // both parts of one kind: one piece again, from the old start to the old end – the piece before the gate stays, the other goes
  let l = G.torLuecke(tor, [stk(1, r.links), stk(2, r.rechts)]);
  assert.deepEqual([l.id, l.weg, l.w], [1, 2, 6]);
  assert.ok(near(l.x, 10) && near(l.y, 5));
  // the gate turned the other way round in the line: the same
  l = G.torLuecke({ ...tor, az: 270 }, [stk(1, r.links), stk(2, r.rechts)]);
  assert.deepEqual([l.id, l.weg, l.w], [2, 1, 6]);
  // parts of two kinds: the one before the gate grows over the gate's place, the other stays as it is
  l = G.torLuecke(tor, [stk(1, r.links), stk(2, r.rechts, 'lattenzaun|{}')]);
  assert.deepEqual([l.id, l.weg, l.w], [1, null, 3.6]);
  assert.ok(near(l.x, 7 + 1.8));
  // only one neighbour (the gate stood at the fence's end)
  l = G.torLuecke(tor, [stk(2, r.rechts)]);
  assert.deepEqual([l.id, l.weg, l.w], [2, null, 3.6]);
  assert.ok(near(l.x, 13 - 1.8));
  // a gate that stood free, a fence that only crosses its end, a piece that would become too long: nothing closes
  assert.equal(G.torLuecke({ x: 0, y: 0, az: 90, w: wT }, [stk(1, r.links), stk(2, r.rechts)]), null);
  assert.equal(G.torLuecke(tor, [{ id: 3, x: r.x - 0.6, y: 5 + 2, az: 0, w: 4, k: 'zaun|{}', max: 24 }]), null);
  assert.equal(G.torLuecke(tor, [Object.assign(stk(1, r.links), { max: 3 })]), null);
  // set into a line and taken out again: the fence is as it was
  for (let x = 7.2; x < 13; x += 0.31) {
    const q = G.torInZaun({ x, y: 5.1, w: wT }, zaun, lim),
      Z = [q.links && stk(1, q.links), q.rechts && stk(2, q.rechts)].filter(Boolean),
      h = G.torLuecke({ x: q.x, y: q.y, az: q.az, w: wT }, Z);
    assert.ok(h && near(h.w, 6) && near(h.x, 10, 1e-9) && near(h.y, 5, 1e-9), 'whole again at x = ' + x.toFixed(2));
  }
});
