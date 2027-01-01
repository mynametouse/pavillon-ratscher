// core/haeppchen.js: while a garden is being laid, a view that stands still leaves the time to the work – but only where a picture takes long
import test from 'node:test';
import assert from 'node:assert/strict';

let uhr = 0;
Object.defineProperty(globalThis, 'performance', { value: { now: () => uhr }, configurable: true });
globalThis.window = globalThis.window || globalThis;
const { KERN } = await import('../../src/core/kern.js').catch(() => ({ KERN: null }));
const { HAEPPCHEN } = await import('../../src/core/haeppchen.js');
// n turns of the loop, each `ms` after the last one; in every one of them a picture is drawn or none
const lauf = (n, ms, bild = true) => {
  for (let i = 0; i < n; i++) {
    KERN.update(ms / 1000);
    if (bild) HAEPPCHEN.gemalt();
    uhr += ms;
  }
  KERN.update(ms / 1000);
};

test('nothing is being laid: every picture as always, however long it takes', () => {
  lauf(5, 400);
  assert.equal(HAEPPCHEN.an, false);
  assert.equal(HAEPPCHEN.ruht(), 0);
});

test('a garden is being laid and a picture takes 400 ms: a third of the time for the pictures', async () => {
  let fertig;
  const p = new Promise(r => (fertig = r));
  assert.equal(HAEPPCHEN.arbeit(p), p, 'the promise comes back as it was');
  lauf(5, 400);
  assert.equal(HAEPPCHEN.an, true);
  assert.equal(HAEPPCHEN.ruht(), 1200);
  fertig();
  await p;
  await 0;
  assert.equal(HAEPPCHEN.an, false);
  assert.equal(HAEPPCHEN.ruht(), 0);
});

test('turns without a picture say nothing about what a picture costs', async () => {
  let fertig;
  const p = HAEPPCHEN.arbeit(new Promise(r => (fertig = r)));
  lauf(3, 300);
  lauf(40, 16, false);
  assert.equal(HAEPPCHEN.ruht(), 900);
  assert.equal(HAEPPCHEN.ms(6), 6, 'a bite is short again, for nothing waits behind it');
  fertig();
  await p;
});

test('a quick graphics card: no picture less', async () => {
  let fertig;
  const p = HAEPPCHEN.arbeit(new Promise(r => (fertig = r)));
  lauf(6, 16);
  assert.equal(HAEPPCHEN.ruht(), 0);
  fertig();
  await p;
});

test('work that fails is over as well, and two at a time are two', async () => {
  let ja, nein;
  const a = new Promise(r => (ja = r)),
    b = new Promise((_, r) => (nein = r));
  HAEPPCHEN.arbeit(a);
  HAEPPCHEN.arbeit(b).catch(() => 0);
  ja();
  await a;
  await 0;
  assert.equal(HAEPPCHEN.an, true);
  nein(new Error('no'));
  await b.catch(() => 0);
  await 0;
  assert.equal(HAEPPCHEN.an, false);
});

test('somebody waits for a window in front of the garden: nothing is drawn for what only moves in it, what changes is', async () => {
  let fertig;
  const p = HAEPPCHEN.arbeit(new Promise(r => (fertig = r)), true);
  lauf(6, 16);
  assert.equal(HAEPPCHEN.ruht(false), 0, 'a quick graphics card goes on');
  lauf(4, 200);
  assert.equal(HAEPPCHEN.ruht(false), Infinity);
  assert.equal(HAEPPCHEN.ruht(true), 600);
  window.BLENDE = { kommt: true };
  assert.equal(HAEPPCHEN.ruht(false), 0);
  delete window.BLENDE;
  fertig();
  await p;
  await 0;
  // (one question follows the other: no picture in between, or each of them would wait for it)
  assert.equal(HAEPPCHEN.an, true);
  assert.equal(HAEPPCHEN.ruht(false), Infinity);
  uhr += 400;
  assert.equal(HAEPPCHEN.an, false);
  assert.equal(HAEPPCHEN.ruht(false), 0);
});

test('a held picture (render/blende.js) is to dissolve: what lies under it is drawn as always, or it would show the garden of before', async () => {
  let fertig;
  const p = HAEPPCHEN.arbeit(new Promise(r => (fertig = r)));
  lauf(4, 200);
  window.BLENDE = { kommt: false };
  assert.equal(HAEPPCHEN.ruht(), 600);
  window.BLENDE = { kommt: true };
  assert.equal(HAEPPCHEN.ruht(), 0);
  delete window.BLENDE;
  fertig();
  await p;
});
