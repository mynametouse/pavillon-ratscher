// V27c: the router's sheet of numbers is one machine – everything the program needs lies within its travel, nothing meets anything
import test from 'node:test';
import assert from 'node:assert/strict';
import { FMASS as M } from '../../src/fert/fert_mass.js';
const in_ = (v, [a, b], e = 1e-9) => v >= a - e && v <= b + e;
test('the travel is the machine’s: 479 × 743 × 194 mm, the table 643 × 850', () => {
  const d = ([a, b]) => Math.round((b - a) * 1000);
  assert.deepEqual([d(M.WEG.x), d(M.WEG.y), d(M.WEG.z)], [479, 743, 194]);
  assert.deepEqual([M.TAFEL.b, M.TAFEL.t], [0.643, 0.85]);
});
test('all ten places and the length sensor are within reach, 47 mm apart', () => {
  assert.equal(M.MAG.x.length, 10);
  for (const x of [...M.MAG.x, M.MAG.sensor[0]]) assert.ok(in_(x, M.WEG.x), 'x ' + x);
  assert.ok(in_(M.MAG.y, M.WEG.y) && in_(M.GREIF, M.WEG.z));
  for (const [w, l] of Object.entries(M.LAENGE)) assert.ok(in_(M.MAG.sensor[2] + l, M.WEG.z), 'sensor ' + w);
  assert.ok(Math.abs(M.MAG.sensor[0] - M.MAG.x[9] - 0.047) < 1e-9);
});
test('the largest board: every edge can be bevelled 12 mm beyond it, and it ends in front of the magazine', () => {
  const { l, b } = M.BRETT,
    [x, y] = M.platz(l, b);
  assert.ok(in_(x - b / 2000 - 0.012, M.WEG.x) && in_(x + b / 2000 + 0.012, M.WEG.x));
  assert.ok(in_(y + l / 2000 + 0.012, M.WEG.y) && in_(y - l / 2000 - 0.012, M.WEG.y));
  assert.ok(y - l / 2000 > M.MAG.platte[1] + 0.05, 'the board and the magazine');
  assert.equal(M.passt(600, 400), '');
  assert.equal(M.passt(400, 600), 'drehen');
  assert.equal(M.passt(700, 400), 'gross');
});
test('the shoe: on the wood while a tool cuts, over the cones of the neighbours when it is lifted, between the gantry’s cheeks', () => {
  for (const [w, l] of Object.entries(M.LAENGE))
    if (w !== 'taster') assert.ok(-l > M.ABS.tief, w + ' reaches out of the bristles');
  const kegel = M.MAG.z + M.HALTER.kragen + M.HALTER.kegel + M.HALTER.bolzen;
  assert.ok(M.GREIF + M.ABS.hoch > kegel, `bristles ${M.GREIF + M.ABS.hoch}, cones ${kegel}`);
  assert.ok(M.WEG.x[1] + M.ABS.x[1] < 0.33 && M.WEG.x[0] + M.ABS.x[0] > -0.33);
});
