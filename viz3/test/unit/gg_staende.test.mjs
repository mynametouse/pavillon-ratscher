// v25-haerte: earlier states of a draft, kept by themselves – which of them stay, what they are called (gg/gg_staende_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGSTAENDEREIN as R } from '../../src/gg/gg_staende_rein.js';
const JETZT = new Date(2026, 11, 23, 9, 30).getTime(),
  H = 36e5,
  p = (n, name = '') => ({
    art: 'pavillon-ratscher-entwurf',
    v: 1,
    ts: n,
    entwuerfe: [
      {
        k: 'A',
        name,
        items: Array.from({ length: n }, (_, i) => ({ id: i + 1, typ: 'gartenbank', x: i, y: n, az: 0, o: {} })),
        pflanzen: [],
        best: {},
      },
    ],
  }),
  q = (std, n) => ({ t: JETZT - std * H, p: p(n) });
test('the youngest five stay, of every earlier day the last one, ten days at most', () => {
  const L = [];
  for (let d = 0; d < 20; d++) for (const s of [1, 3, 5]) L.push(q(d * 24 + s, 1 + d * 3 + s));
  const B = R.bleiben(L.sort(() => 0.5 - Math.random()));
  assert.deepEqual(
    B.map(e => (JETZT - e.t) / H).sort((a, b) => a - b),
    [1, 3, 5, 25, 27, 49, 73, 97, 121, 145, 169, 193, 217]
  );
  assert.ok(
    B.every((e, i) => !i || e.t > B[i - 1].t),
    'oldest first'
  );
  assert.equal(R.bleiben([]).length, 0);
});
test('never more text than fits, and the youngest always stays', () => {
  const L = Array.from({ length: 5 }, (_, i) => q(5 - i, 40 + i)),
    eins = JSON.stringify(L[4]).length;
  assert.deepEqual(
    R.bleiben(L, { zeichen: eins * 2.5 }).map(e => e.t),
    [L[3].t, L[4].t]
  );
  assert.deepEqual(
    R.bleiben(L, { zeichen: 10 }).map(e => e.t),
    [L[4].t]
  );
});
test('the same plan is not kept twice, an empty one not at all', () => {
  const L = [q(3, 4)];
  assert.ok(R.schon(L, { ...p(4, 'anders genannt'), ts: 99 }));
  assert.ok(!R.schon(L, p(5)));
  // taken back: new numbers, the fifth decimal rounded – the same plan; a bench moved by five centimetres or painted is another one
  const zurueck = p(4),
    anders = p(4);
  zurueck.entwuerfe[0].items = zurueck.entwuerfe[0].items.map(it => ({ ...it, id: it.id + 7, x: it.x + 0.00004 }));
  assert.ok(R.schon(L, zurueck));
  anders.entwuerfe[0].items[1].x += 0.05;
  assert.ok(!R.schon(L, anders));
  const rot = p(4);
  rot.entwuerfe[0].items[0].o = { farbe: 'rot' };
  assert.ok(!R.schon(L, rot));
  assert.ok(R.leer(p(0)) && R.leer(null) && R.leer({ entwuerfe: [] }) && !R.leer(p(1)));
  const nurHeute = p(0);
  nurHeute.entwuerfe[0].best = { garage: { weg: true } };
  assert.ok(!R.leer(nurHeute));
  assert.equal(R.inhalt(nurHeute), 'Änderungen am Garten von heute');
});
test('how much of a draft another plan lacks: things and plants at their places, what was changed about today', () => {
  const a = {
      items: p(4).entwuerfe[0].items,
      pflanzen: [{ id: 'apfel', x: 1, y: 2 }],
      best: { garage: { weg: true } },
    },
    b = JSON.parse(JSON.stringify(a));
  assert.equal(R.verlust(a, b), 0);
  b.items.push({ id: 9, typ: 'laube', x: 0, y: 0, az: 0, o: {} });
  b.items.forEach(it => (it.id += 5));
  assert.equal(R.verlust(a, b), 0, 'one step on, other numbers: nothing is gone');
  b.items[0].x += 1;
  assert.equal(R.verlust(a, b), 1, 'a bench somewhere else');
  b.items = b.items.filter(it => it.typ === 'laube');
  assert.equal(R.verlust(a, b), 4);
  assert.equal(R.verlust(a, {}), 6);
  assert.equal(R.verlust(a, null), 6);
  // two of a kind at one place are two
  const zwei = { items: [a.items[0], a.items[0]] };
  assert.equal(R.verlust(zwei, { items: [a.items[0]] }), 1);
});
test('when it was and what is in it, as one says it', () => {
  const w = (...a) => R.wann(new Date(...a).getTime(), JETZT);
  assert.equal(w(2026, 11, 23, 0, 5), 'heute, 0:05');
  assert.equal(w(2026, 11, 22, 23, 59), 'gestern, 23:59');
  assert.equal(w(2026, 11, 20, 14, 7), 'Sonntag, 14:07');
  assert.equal(w(2026, 11, 3, 8, 0), '3.12., 8:00');
  const e = p(1);
  assert.equal(R.inhalt(e), 'ein Ding');
  e.entwuerfe[0].pflanzen = [{}, {}];
  e.entwuerfe[0].fremd = { items: [{}, {}] };
  assert.equal(R.inhalt(e), '3 Dinge, 2 Pflanzen', 'what waits for a newer version counts');
});
test('what is stored is checked as a whole: anything else counts as nothing kept', () => {
  assert.ok(R.ok(null) && R.ok({ v: 1, L: [] }) && R.ok({ v: 1, L: [q(1, 1)] }));
  for (const v of [
    undefined,
    3,
    [],
    {},
    { v: 2, L: [] },
    { v: 1, L: [null] },
    { v: 1, L: [{ t: 1 }] },
    { v: 1, L: [{ t: 'x', p: p(1) }] },
  ])
    assert.ok(!R.ok(v), JSON.stringify(v));
});
