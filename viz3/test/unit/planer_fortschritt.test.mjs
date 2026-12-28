// how far something is and how long it still takes (src/core/haeppchen.js FORTSCHRITT), with a clock of its own
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= globalThis;
const { FORTSCHRITT } = await import('../../src/core/haeppchen.js');

// a run whose parts take so many seconds; it says after every tenth of a part how far it is → what was shown a few times a second: [seconds, p]
function lauf(name, gedacht, wirklich, { still = {}, ende = true } = {}) {
  let t = 0;
  const L = [],
    F = FORTSCHRITT.neu(name, gedacht, p => L.push([t, { ...p }]), () => t * 1000); // prettier-ignore
  for (const [id, s] of Object.entries(wirklich)) {
    F.ist(id, 0);
    for (let k = 1; k <= 10; k++) {
      for (const bis = t + s / 10; t < bis - 1e-9;) {
        t = Math.min(bis, t + 0.25);
        F.schau();
      }
      if (!still[id] || k === 10) F.ist(id, k / 10);
    }
  }
  F.ende(ende);
  return { L, dauer: t };
}

test('it never goes backwards, is full only at the end, and is about half way at half time', () => {
  const { L, dauer } = lauf('a', { eins: 4, zwei: 4 }, { eins: 4, zwei: 4 });
  assert.ok(L.length > 20, L.length + ' times');
  assert.ok(L.every(([, p], i) => !i || p.anteil >= L[i - 1][1].anteil));
  assert.ok(L.slice(0, -1).every(([, p]) => p.anteil < 1) && L.at(-1)[1].anteil === 1);
  const halb = L.find(([t]) => t >= dauer / 2)[1];
  assert.ok(Math.abs(halb.anteil - 0.5) < 0.08, 'half way: ' + halb.anteil);
});

test('a machine four times as slow is found out: after a third of the way the rest is right to a third', () => {
  const { L, dauer } = lauf('b', { eins: 3, zwei: 5 }, { eins: 12, zwei: 20 });
  for (const [t, p] of L.filter(([t]) => t > dauer / 3 && t < dauer * 0.9))
    assert.ok(Math.abs(p.rest - (dauer - t)) < 0.34 * (dauer - t) + 1.5, `at ${t} of ${dauer} s: ${p.rest} s left`);
});

test('what a part took counts the next time', () => {
  lauf('c', { eins: 1, zwei: 6 }, { eins: 9, zwei: 2 });
  const { L, dauer } = lauf('c', { eins: 1, zwei: 6 }, { eins: 9, zwei: 2 });
  for (const [t, p] of L.slice(0, -1).filter(([t]) => t < dauer * 0.9))
    assert.ok(Math.abs(p.rest - (dauer - t)) < 2.5, `at ${t} of ${dauer} s: ${p.rest} s left`);
  // (one that was given up says nothing about how long it takes)
  lauf('c', { eins: 1, zwei: 6 }, { eins: 0.5 }, { ende: false });
  assert.ok(Math.abs(lauf('c', { eins: 1, zwei: 6 }, { eins: 9, zwei: 2 }).L[0][1].rest - 11) < 2);
});

test('the words: minutes, five seconds, seconds, soon – and while a part says nothing the time runs down but not out', () => {
  const S = FORTSCHRITT.satz;
  assert.deepEqual([200, 95, 61, 33, 12, 9.4, 3, 1.2].map(S), [
    'noch etwa 3 Minuten',
    'noch etwa 2 Minuten',
    'noch etwa 60 Sekunden',
    'noch etwa 35 Sekunden',
    'noch etwa 10 Sekunden',
    'noch etwa 9 Sekunden',
    'noch etwa 3 Sekunden',
    'gleich fertig',
  ]);
  const { L } = lauf('d', { eins: 6, zwei: 6 }, { eins: 6, zwei: 6 }, { still: { eins: true } });
  assert.ok(L.filter(([t]) => t < 5.9).every(([, p]) => p.rest > 3), JSON.stringify(L.map(([t, p]) => [t, Math.round(p.rest)]))); // prettier-ignore
});

test('a part that turns out larger or smaller, and one that is left out', () => {
  let t = 0;
  const F = FORTSCHRITT.neu('e', { eins: 2, zwei: 2, drei: 2 }, () => 0, () => t * 1000); // prettier-ignore
  F.dauert('zwei', 20);
  assert.ok(F.p.rest > 15);
  F.ist('drei', 0); // (nobody asked for the two before it: they are done)
  t = 0.5;
  F.schau();
  for (let i = 0; i < 40; i++) ((t += 0.02), F.schau());
  assert.ok(F.p.rest < 6, F.p.rest + ' s left');
  F.ende();
  const p = F.p;
  F.ist('eins', 0.2); // too late: nothing changes any more
  F.ende(true);
  assert.equal(F.p, p);
});
