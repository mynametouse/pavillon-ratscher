// core/meldung.js: the short notice (#toast). What must be read stands its time; a hint waits for it, a mere „done“ is left out
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
mock.timers.enable({ apis: ['setTimeout', 'Date'] });
const t = { hidden: true, textContent: '' };
globalThis.document = { getElementById: id => (id === 'toast' ? t : null) };
const { MELDUNG } = await import('../../src/core/meldung.js');
const steht = () => (t.hidden ? '' : t.textContent);
const leer = () => (MELDUNG.zu(), mock.timers.tick(60000), MELDUNG.zu());

test('a notice stands its time, the next one takes its place at once', () => {
  MELDUNG.zeig('Kopiert');
  assert.equal(steht(), 'Kopiert');
  mock.timers.tick(1000);
  MELDUNG.zeig('Gedreht');
  assert.equal(steht(), 'Gedreht');
  mock.timers.tick(3500);
  assert.equal(steht(), 'Gedreht', 'its own time counts, not the one before');
  mock.timers.tick(200);
  assert.equal(steht(), '');
});

test('what must be read is not pushed away: a hint waits, a mere „done“ is left out', () => {
  leer();
  MELDUNG.zeig('Nichts wird aufgehoben', 9000, true);
  mock.timers.tick(20);
  MELDUNG.zeig('Auch was heute steht, lässt sich ändern', 9000);
  MELDUNG.zeig('Kopiert');
  mock.timers.tick(8900);
  assert.equal(steht(), 'Nichts wird aufgehoben');
  mock.timers.tick(400);
  assert.equal(steht(), 'Auch was heute steht, lässt sich ändern');
  mock.timers.tick(9000);
  assert.equal(steht(), '');
});

test('two that must be read: the later one is shown at once', () => {
  leer();
  MELDUNG.zeig('Eins', 9000, true);
  MELDUNG.zeig('Zwei', 9000, true);
  assert.equal(steht(), 'Zwei');
});

test('closed with a tap: it is read, the next notice comes at once', () => {
  leer();
  MELDUNG.zeig('Nichts wird aufgehoben', 9000, true);
  MELDUNG.zu();
  assert.equal(steht(), '');
  MELDUNG.zeig('Kopiert');
  assert.equal(steht(), 'Kopiert');
});

test('what takes a while has a line of its own: a notice stands beside it and is not pushed away', () => {
  leer();
  const L = [],
    d = globalThis.document,
    setze = o => Object.assign(o, { setProperty: (k, v) => (o[k] = v), setAttribute: (k, v) => (o[k] = v) });
  t.before = e => L.push(e);
  globalThis.document = { ...d, createElement: () => Object.assign(setze({}), { style: setze({}) }) };
  MELDUNG.fort(); // (nothing is under way: nothing to end)
  assert.equal(L.length, 0);
  MELDUNG.fort('Der Garten entsteht … noch etwa 5 Sekunden', 0.25);
  MELDUNG.zeig('Nichts wird aufgehoben', 9000, true);
  MELDUNG.fort('Der Garten entsteht … noch etwa 4 Sekunden', 0.4);
  const f = L[0];
  assert.deepEqual([L.length, f.hidden, f.textContent], [1, false, 'Der Garten entsteht … noch etwa 4 Sekunden']);
  assert.deepEqual([f.style['--fort'], f['aria-valuenow']], [0.4, 40]);
  MELDUNG.fort();
  assert.equal(f.hidden, true);
  assert.equal(steht(), 'Nichts wird aufgehoben');
  globalThis.document = d;
});

test('a page without the notice’s place is no mistake', () => {
  const d = globalThis.document;
  globalThis.document = { getElementById: () => null };
  assert.doesNotThrow(() => (MELDUNG.zeig('x'), MELDUNG.zu()));
  globalThis.document = d;
});
