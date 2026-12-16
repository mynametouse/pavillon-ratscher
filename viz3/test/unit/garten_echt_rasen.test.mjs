// garten-echt: the lawn seen from above (garden/rasen_echt.js) – the plan of what is painted, pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { RASENECHT as R } from '../../src/garden/rasen_echt.js';

const GARTEN = [
  [-10, -40],
  [14, -40],
  [14, 30],
  [-10, 30],
];
const plan = (o = {}) =>
  R.plan(
    Object.assign(
      {
        garten: GARTEN,
        baeume: [
          [5, 20, 3, 8],
          [-6, -10, 2, 4],
        ],
        pfade: [
          [
            [2, 0],
            [0, -20],
            [-4, -36],
          ],
        ],
        tueren: [[8, -2]],
        bach: true,
      },
      o
    )
  );

test('always the same plan for the same garden (its own random numbers, not the page’s)', () => {
  assert.deepEqual(plan(), plan());
  assert.notDeepEqual(plan({ seed: 7 }), plan());
});

test('drier and lusher places of 2–6 m inside the garden, about one every 9 m²', () => {
  const F = plan().filter(o => o.art === 'fleck' && (o.rgb === R.FARBE.hell || o.rgb === R.FARBE.dunkel));
  assert.ok(F.length > 120 && F.length < 220, String(F.length));
  for (const o of F) {
    assert.ok(R.inPoly(o.x, o.y, GARTEN));
    assert.ok(o.rx >= 1 && o.rx <= 3 && o.ry <= o.rx && o.ry >= 0.5 * o.rx);
    assert.ok(o.a >= 0.26 && o.a <= 0.5);
  }
  const hell = F.filter(o => o.rgb === R.FARBE.hell).length;
  assert.ok(hell > F.length * 0.35 && hell < F.length * 0.65, 'both kinds');
});

test('under the crowns darker and a fuller green than the lawn, along the brook too; trodden places lighter and yellower', () => {
  const L = [130, 154, 88],
    luma = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
    gelb = c => (c[0] + c[1]) / 2 - c[2],
    satt = c => Math.max(...c) - Math.min(...c);
  for (const k of ['baum', 'bach']) assert.ok(luma(R.FARBE[k]) < luma(L) - 25 && satt(R.FARBE[k]) >= satt(L) - 8, k);
  for (const k of ['pfad', 'tuer']) assert.ok(luma(R.FARBE[k]) > luma(L) + 25 && gelb(R.FARBE[k]) > gelb(L) + 20, k);
  const P = plan(),
    baum = P.filter(o => o.rgb === R.FARBE.baum);
  assert.equal(baum.length, 2);
  assert.ok(baum[0].rx > 3 && baum[0].a > baum[1].a - 0.1, 'beyond the crown');
  assert.equal(P.filter(o => o.art === 'band').length, 5);
  assert.equal(plan({ bach: false }).filter(o => o.art === 'band').length, 0);
});

test('a trodden track: patches every 45 cm along the way, broken, none far from it; a worn place at every door', () => {
  const P = plan().filter(o => o.rgb === R.FARBE.pfad),
    W = R.entlang(
      [
        [2, 0],
        [0, -20],
        [-4, -36],
      ],
      0.45
    );
  assert.equal(P.length, W.length);
  const dist = o => Math.min(...W.map(w => Math.hypot(o.x - w[0], o.y - w[1])));
  assert.ok(P.every(o => dist(o) < 0.2));
  const a = P.map(o => o.a);
  assert.ok(Math.max(...a) - Math.min(...a) > 0.2, 'broken');
  assert.equal(plan().filter(o => o.rgb === R.FARBE.tuer).length, 1);
});

test('without a garden nothing; male paints every patch and both sides of each band, clipped to the garden', () => {
  assert.deepEqual(R.plan({ garten: [] }), []);
  const calls = { fill: 0, clip: 0, band: [] },
    g = {
      save() {},
      restore() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      clip() {
        calls.clip++;
      },
      translate() {},
      rotate() {},
      scale() {},
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {
        calls.fill++;
      },
    };
  const P = plan(),
    n = R.male(
      g,
      (x, y) => [x * 10, y * 10],
      10,
      P,
      GARTEN,
      (a, b) => calls.band.push([a, b])
    );
  assert.equal(n, P.length);
  assert.equal(calls.clip, 1);
  assert.equal(calls.fill, P.filter(o => o.art === 'fleck').length);
  assert.equal(calls.band.length, 10);
  assert.ok(calls.band.every(([a, b]) => b > a && Math.sign(a + b) !== 0));
});
