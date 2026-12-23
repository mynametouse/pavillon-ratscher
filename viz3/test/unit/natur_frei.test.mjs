// natur-stauden: where nothing wild may grow (bewuchs/bw_frei.js), without a browser: what stands, lies, carries or opens clears its place – at once, turned as
// it lies, and gives it back when it goes. Run: node --test viz3/test/unit/natur_frei.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BWFREI as F } from '../../src/bewuchs/bw_frei.js';

const SITE = { x0: -50, x1: 42, y0: -52, y1: 48 },
  neu = () => F.schicht({ x0: SITE.x0, y0: SITE.y0, res: 0.25, w: 368, h: 400 }),
  an = (S, x, y) => S.T[Math.floor((y - SITE.y0) / 0.25) * 368 + Math.floor((x - SITE.x0) / 0.25)],
  formen = o => F.formen(Object.assign({ SITE }, o));

test('a bench of today: short lawn under it, no flower beside it, the meadow a metre away', () => {
  const S = neu();
  // (a collider of core/geo.js, turned by 30°)
  const w = Math.PI / 6;
  S.lege(
    formen({
      COL: [[-0.8, 0.8, -0.25, 0.25, 0, 0.5, 'furn', null, null, { cx: 5, cy: 6, c: Math.cos(w), s: Math.sin(w) }]],
    })
  );
  assert.equal(an(S, 5, 6), 2);
  assert.equal(an(S, 5 + 0.7 * Math.cos(w), 6 + 0.7 * Math.sin(w)), 2, 'its end, as it lies turned');
  assert.equal(an(S, 5 - 0.7 * Math.sin(w), 6 + 0.7 * Math.cos(w)), 0, 'square to it the lawn is free');
  assert.equal(an(S, 7, 7.5), 0);
});

test('a slab before a door: nothing on it, half a metre round it short lawn; a floor upstairs and a sunken stone count for nothing', () => {
  const S = neu();
  S.lege(
    formen({
      WALK: [
        [10, 12, 3, 4, 0.12, 'stone', null, null],
        [20, 22, 3, 4, 2.6, 'wood', null, null],
        [25, 26, 3, 4, -1.1, 'stone', null, null],
      ],
    })
  );
  assert.equal(an(S, 11, 3.5), 3);
  assert.equal(an(S, 12.4, 3.5), 2);
  assert.equal(an(S, 12.9, 3.5), 0);
  assert.equal(an(S, 21, 3.5), 0);
  assert.equal(an(S, 25.5, 3.5), 0);
});

test('before and behind every door 60 cm at least stay short, a hatch and a machine have no door step', () => {
  const S = neu(),
    d = { kind: 'swing', hx: 3, hy: 8, theta: Math.PI / 2, w: 0.9, z: 0.1 };
  S.lege(
    formen({
      DOORS: { a: d, b: Object.assign({}, d, { hx: 13, kind: 'flap' }), c: Object.assign({}, d, { hx: 23, z: 2.7 }) },
    })
  );
  for (const x of [3 - 0.6, 3, 3 + 0.6]) assert.equal(an(S, x, 8.45), 2, String(x));
  assert.equal(an(S, 3 + 1.2, 8.45), 0);
  assert.equal(an(S, 13, 8.45), 0);
  assert.equal(an(S, 23, 8.45), 0);
});

test('a way drawn by hand clears what lies inside its outline and a cell round it, a hole stays a hole', () => {
  const S = neu(),
    P = [
      [0, 0],
      [6, 0],
      [6, 1.2],
      [1.2, 1.2],
      [1.2, 6],
      [0, 6],
    ];
  S.lege(formen({ R: [{ r: { c: [3, 3], az: 90, hx: 3, hy: 3, P } }] }));
  assert.equal(an(S, 3, 0.6), 3);
  assert.equal(an(S, 0.6, 4), 3);
  assert.equal(an(S, 4, 4), 0, 'inside the corner nothing is laid');
  assert.equal(an(S, 3, 1.3), 1, 'no flower leans over the edge');
});

test('fences, trunks, thin boards and what hangs leave the grass alone; another phase counts for nothing', () => {
  const S = neu();
  S.lege(
    formen({
      ph: 0,
      COL: [
        [1, 1.05, 1, 4, 0, 1, '', null, null],
        [3, 4, 3, 4, 0, 4, 'tree', null, null],
        [6, 9, 3, 3.3, 0, 1.2, 'fence', null, null],
        [11, 12, 3, 4, 1.4, 2, 'furn', null, null],
        [15, 16, 3, 4, 0, 1, 'furn', 3, null],
      ],
    })
  );
  assert.equal(
    S.T.reduce((a, b) => a + b, 0),
    0
  );
});

test('set down, moved, taken away: only the new outline is worked out, the old place is free at once, and it is quick', () => {
  const S = neu(),
    tisch = (x, y) => [x - 0.6, x + 0.6, y - 0.4, y + 0.4, 0, 0.75, 'furn', null, null],
    viele = Array.from({ length: 600 }, (_, i) => tisch(-45 + (i % 30) * 2.8, -45 + Math.floor(i / 30) * 4.2));
  S.lege(formen({ COL: viele }));
  assert.equal(S.neu, 600);
  S.neu = 0;
  const t0 = performance.now();
  for (let i = 0; i < 20; i++) S.lege(formen({ COL: viele.concat([tisch(i * 0.5, 32.7)]) }));
  const ms = (performance.now() - t0) / 20;
  console.log('# ' + ms.toFixed(1) + ' ms a step with 601 things');
  assert.equal(S.neu, 20, 'one new outline a step');
  assert.equal(an(S, 9.5, 32.7), 2);
  assert.equal(an(S, 0, 32.7), 0, 'where it stood the lawn is back');
  assert.ok(ms < 40, ms.toFixed(1) + ' ms a step');
  S.lege([]);
  assert.equal(
    S.T.reduce((a, b) => a + b, 0),
    0
  );
});
