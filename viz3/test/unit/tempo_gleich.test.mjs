// grund/tempo: a garden that starts faster looks as it did – the numbers a tree, a stone or a tuft takes for its turn are those it always took
// (core/zufall.js rnd is one sequence for the whole page: whoever takes fewer of them moves everything that is built after)
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = { SITE: { tempo: true } };
const { rnd, rr } = await import('../../src/core/zufall.js');
const { BODENMALEN } = await import('../../src/grund/tempo/boden_malen.js');

test('a jump ahead is the same as so many numbers one after another', () => {
  const a = rnd.stand();
  for (let i = 0; i < 4321; i++) rnd();
  const b = rnd();
  rnd.stand(a);
  rnd.vor(4321);
  assert.equal(rnd(), b);
  rnd.vor(0);
  rnd.vor(-5); // (whoever took more than before cannot take them back)
  const c = rnd();
  rnd.stand(a);
  rnd.vor(4322);
  assert.equal(rnd(), c);
});

test('the grain of the ground as a tile leaves the sequence where the single specks left it', () => {
  const p = 3072,
    a = rnd.stand();
  for (let k = 0; k < (p * p) / 90; k++) {
    (rr(-0.025, 0.025), rr(-0.08, 0.06), rr(-0.08, 0.08));
    (rnd(), rnd(), rr(1, 3), rr(1, 4));
  }
  const b = rnd();
  rnd.stand(a);
  const nix = () => {},
    g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : nix), set: (o, k, v) => ((o[k] = v), true) });
  globalThis.document = { createElement: () => ({ getContext: () => g }) };
  BODENMALEN.korn(g, p, '#71834d');
  assert.equal(rnd(), b);
});

test('V63: ein kleineres Bodenbild (Handy) lässt die Reihe dort, wo das große sie lässt – dieselben Bäume auf jedem Gerät', () => {
  const nix = () => {},
    g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : nix), set: (o, k, v) => ((o[k] = v), true) }),
    a = rnd.stand(),
    nach = [];
  globalThis.document = { createElement: () => ({ getContext: () => g }) };
  for (const p of [3072, 2048, 1024]) {
    rnd.stand(a);
    BODENMALEN.korn(g, p, '#71834d', 3072);
    nach.push(rnd());
  }
  assert.equal(nach[1], nach[0]);
  assert.equal(nach[2], nach[0]);
});
