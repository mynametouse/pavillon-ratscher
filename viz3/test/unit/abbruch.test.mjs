// V60 (boot/ohne_3d.js): a visit the phone cut off – the note that a page is there and seen, taken back when it is left or covered; one that still stands and is fresh means the simple view.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const speicher = (o = {}) => ({
  m: new Map(Object.entries(o)),
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  },
  setItem(k, v) {
    this.m.set(k, String(v));
  },
  removeItem(k) {
    this.m.delete(k);
  },
});
let nr = 0;
async function besuch({ finger = true, raum, merk = {}, suche = '' } = {}) {
  const hoert = {},
    uhr = [],
    auf = (t, f) => (hoert[t] ||= []).push(f),
    ruf = t => (hoert[t] || []).forEach(f => f({})),
    alt = globalThis.setInterval;
  Object.assign(globalThis, {
    window: { matchMedia: () => ({ matches: finger }), addEventListener: auf, PAV_RAUM: raum },
    document: { hidden: false, addEventListener: auf, getElementById: () => null, createElement: () => ({}) },
    location: { search: suche, href: 'https://x/' + suche },
    localStorage: speicher(merk),
    sessionStorage: speicher(),
    setInterval: f => uhr.push(f),
  });
  try {
    const { OHNE3D } = await import('../../src/boot/ohne_3d.js?abbruch=' + ++nr);
    return { O: OHNE3D, L: localStorage, ruf, uhr };
  } finally {
    globalThis.setInterval = alt;
  }
}
const jetzt = (vor = 0, n = 0) => JSON.stringify({ t: Date.now() - vor, n });

test('a first visit notes that it is there, and takes the note back when it is left or covered', async () => {
  const { O, L, ruf, uhr } = await besuch();
  assert.equal(O.S.abbruch, 0);
  assert.equal(O.einfach, false);
  assert.ok(L.getItem('pav-da'));
  assert.equal(uhr.length, 1);
  document.hidden = true;
  ruf('visibilitychange');
  assert.equal(L.getItem('pav-da'), null);
  document.hidden = false;
  ruf('visibilitychange');
  assert.ok(L.getItem('pav-da'));
  ruf('pagehide');
  assert.equal(L.getItem('pav-da'), null);
  uhr[0](); // (a clock that ticks once more while the page goes)
  assert.equal(L.getItem('pav-da'), null);
  ruf('pageshow'); // (… and one that comes back out of the browser's own store)
  assert.ok(L.getItem('pav-da'));
});

test('cut off: the next visit is the simple view, and the one after that knows it is the second time', async () => {
  const { O, L } = await besuch({ merk: { 'pav-da': jetzt(3000) } });
  assert.equal(O.S.abbruch, 1);
  assert.equal(O.einfach, true);
  assert.equal(JSON.parse(L.getItem('pav-einfach-v1')).speicher, 1);
  const b = await besuch({ merk: Object.fromEntries(L.m) });
  assert.equal(b.O.S.abbruch, 2);
  assert.equal(JSON.parse(b.L.getItem('pav-einfach-v1')).speicher, 2);
});

test('an old note says nothing: whoever closed the browser and comes back later gets the full view', async () => {
  const { O } = await besuch({ merk: { 'pav-da': jetzt(60000) } });
  assert.equal(O.S.abbruch, 0);
  assert.equal(O.einfach, false);
});

test('a laptop notes nothing and is not judged by a note', async () => {
  const { O, L, uhr } = await besuch({ finger: false, merk: { 'pav-da': jetzt(1000) } });
  assert.equal(O.S.abbruch, 0);
  assert.equal(O.einfach, false);
  assert.equal(uhr.length, 0);
  assert.deepEqual([...L.m.keys()], ['pav-da']);
});

test('another garden of the same address keeps a note of its own', async () => {
  const { O, L } = await besuch({ raum: 'pav-planer', merk: { 'pav-da': jetzt(1000) } });
  assert.equal(O.S.abbruch, 0);
  assert.ok(L.getItem('pav-planer-da'));
});
