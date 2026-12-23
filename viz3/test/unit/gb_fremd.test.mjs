// v25-haerte: the preview and the site share one store in the browser – a plan with things only the newer version knows opens in the older one with everything
// that one knows, and comes back whole (gbau/gb_fremd.js, gbau/gb_rahmen.js, gplan/gplan_model.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFREMD as F } from '../../src/gbau/gb_fremd.js';
import { GBRAHMEN } from '../../src/gbau/gb_rahmen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
const kopie = v => JSON.parse(JSON.stringify(v)),
  d = (id, typ, o = {}) => ({ id, typ, x: id, y: -id, az: 270, o }),
  // two versions: the older one knows no robots
  ALT = ['laube', 'bank', 'leitung', 'anbau'],
  NEU = [...ALT, 'roboter'],
  kennt = L => t => L.includes(t),
  key = L => k => L.includes(k);
const PLAN = {
  items: [
    d(1, 'laube', { farbe: 'rot' }),
    d(2, 'roboter', { art: 'maeher' }),
    d(3, 'bank'),
    d(4, 'leitung', { von: [2, 'strom'], nach: [1, 'dose'], weg: [[0, 0]] }),
    d(5, 'leitung', { von: [1, 'strom'], nach: [3, 'dose'] }),
    d(6, 'anbau', { an: 'p:2' }),
    d(7, 'anbau', { an: 'p:1' }),
    d(8, 'anbau', { an: 'werkstatt' }),
    d(9, 'leitung', { von: [6, 'x'], nach: [1, 'y'] }),
  ],
  best: { garage: { dx: 1, dy: 0, da: 0 }, brunnen: { weg: true } },
};
const ids = L => L.map(it => it.id);
test('an older version takes what it knows; the rest waits, with what hangs on it', () => {
  const T = F.trenne(PLAN, kennt(ALT), key(['garage']));
  assert.deepEqual(ids(T.items), [1, 3, 5, 7, 8]);
  assert.deepEqual(ids(T.fremd.items), [2, 4, 6, 9], 'the robot, its cable, the lean-to at it and the cable of that lean-to');
  assert.equal(T.n, 4);
  assert.deepEqual(T.best, { garage: PLAN.best.garage });
  assert.deepEqual(T.fremd.best, { brunnen: { weg: true } });
  assert.equal(F.nid(1, T), 10, 'a new thing gets no number of one that waits');
});
test('changed in the older version, opened in the newer one: everything is back, nothing twice', () => {
  const T = F.trenne(PLAN, kennt(ALT), key(['garage']));
  // the older version adds a bank, takes one away and moves the arbour
  const s = kopie({ items: [...T.items.filter(it => it.id !== 3), d(10, 'bank')], best: { garage: { weg: true } }, fremd: T.fremd });
  s.items[0].x = 77;
  const N = F.trenne(s, kennt(NEU), key(['garage', 'brunnen']));
  assert.equal(N.fremd, null);
  assert.equal(N.n, 0);
  assert.deepEqual(ids(N.items).sort((a, b) => a - b), [1, 2, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(N.items.find(it => it.id === 1).x, 77);
  assert.deepEqual(N.items.find(it => it.id === 2), PLAN.items[1], 'the robot as it was');
  assert.deepEqual(N.best, { garage: { weg: true }, brunnen: { weg: true } });
});
test('a plan without anything unknown stays the very same, a broken one does not stop it', () => {
  const T = F.trenne(PLAN, kennt(NEU), key(['garage', 'brunnen']));
  assert.deepEqual([T.items, T.best, T.fremd, T.n], [PLAN.items, PLAN.best, null, 0]);
  const K = F.trenne(
    { items: [null, 3, { id: 1, typ: 'bank' }, d(2, 'bank'), { ...d(3, 'bank'), x: NaN }, d(2, 'laube')], best: [], fremd: 'x' },
    kennt(NEU),
    key([])
  );
  assert.deepEqual(K.items.map(it => [it.id, it.typ]), [[2, 'bank'], [3, 'laube']], 'two of the same number: both stay');
  for (const v of [null, undefined, 5, [], {}]) assert.deepEqual(F.trenne(v, kennt(NEU), key([])), { items: [], best: {}, fremd: null, n: 0 });
  assert.equal(F.nid(undefined, null), 1);
});
test('what waits is turned with the garden like the plan it belongs to', () => {
  const L = { an: true, PHI: 7, D: [2, -8], C: [2.4, -8.3] },
    aus = { an: false, PHI: 0, D: [2, -8], C: [2, -8] },
    plan = { v: 1, nid: 9, items: [PLAN.items[0]], best: {}, fremd: { items: [PLAN.items[1]], best: { brunnen: { dx: 1, dy: 0 } } }, entw: { cur: 'A', rest: { B: { items: [], fremd: { items: [PLAN.items[0]] } } } } },
    echt = GBRAHMEN.plan(plan, L);
  const [a, b] = [echt.fremd.items[0], GBRAHMEN.plan({ v: 1, items: [PLAN.items[1]] }, L).items[0]];
  assert.deepEqual(a, b, 'the same place as if it stood in the plan');
  assert.notEqual(a.x, 2);
  assert.notEqual(echt.fremd.best.brunnen.dy, 0);
  assert.notEqual(echt.entw.rest.B.fremd.items[0].x, 1);
  const zurueck = GBRAHMEN.plan(echt, aus);
  assert.deepEqual([zurueck.fremd, zurueck.entw.rest.B.fremd], [plan.fremd, plan.entw.rest.B.fremd]);
  const g = { v: 2, items: [], fremd: [{ id: 'neue-art', x: 3, y: 4, jahr: 2026 }] };
  assert.deepEqual(GBRAHMEN.pflanzen(GBRAHMEN.pflanzen(g, L), aus).fremd, g.fremd);
  assert.notEqual(GBRAHMEN.pflanzen(g, L).fremd[0].x, 3);
});
test('a plant kind this version has no data for waits, too, and grows again where it is known', () => {
  const st = { v: 2, items: [{ id: 'apfel', x: 1, y: 2, jahr: 2027 }, { id: 'neue-art', x: 3, y: 4, jahr: 2028, st: 'gepflanzt', pd: 20000, w: 20010 }] },
    a = GPMODEL.sanitize(st, new Set(['apfel']), 2026);
  assert.deepEqual(a.items.map(e => e.id), ['apfel']);
  assert.deepEqual(a.fremd, [{ id: 'neue-art', x: 3, y: 4, jahr: 2028, st: 'gepflanzt', pd: 20000, w: 20010 }]);
  assert.deepEqual(GPMODEL.sanitize(kopie(a), new Set(['apfel']), 2026), a, 'as often as it is saved');
  const b = GPMODEL.sanitize(kopie(a), new Set(['apfel', 'neue-art']), 2026);
  assert.equal(b.fremd, undefined);
  assert.deepEqual(b.items.map(e => [e.id, e.st]), [['apfel', 'geplant'], ['neue-art', 'gepflanzt']]);
  assert.equal(GPMODEL.sanitize({ v: 2, items: [], fremd: 'kaputt' }, new Set(['apfel']), 2026).fremd, undefined);
});
