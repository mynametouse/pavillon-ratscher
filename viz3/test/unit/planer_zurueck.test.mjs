// the way back to the garden the planner was started from (src/grund/ablage/zurueck.js): only the word of that garden counts, and it leaves the address without taking anything along
import test from 'node:test';
import assert from 'node:assert/strict';
import { ZURUECK } from '../../src/grund/ablage/zurueck.js';

test('the address: von=ratscher is read and taken out, everything else stays as it was', () => {
  const L = [
    ['?von=ratscher', true, ''],
    ['?von=ratscher&g=g-1', true, '?g=g-1'],
    ['?beispiel=hang&von=ratscher&gg', true, '?beispiel=hang&gg'],
    ['?g=a%20b', false, '?g=a%20b'],
    ['', false, ''],
  ];
  for (const [s, von, rest] of L) assert.deepEqual(ZURUECK.lies(s), { von, rest }, s);
});
test('nothing else opens the way: another word, a longer one, one inside another name', () => {
  for (const s of ['?von=', '?von=RATSCHER', '?von=ratscher2', '?davon=ratscher', '?von=https://beispiel.de']) assert.equal(ZURUECK.lies(s).von, false, s); // prettier-ignore
  assert.equal(ZURUECK.lies('?davon=ratscher').rest, '?davon=ratscher');
});
test('without a page there is no way back, and asking does no harm', () => {
  assert.equal(ZURUECK.gemerkt(), false);
  assert.equal(ZURUECK.garten(), null);
});
test('this browser remembers it; the card leads to the main address and takes its picture from there', () => {
  const L = new Map([['gp-von', 'ratscher']]);
  globalThis.localStorage = { getItem: k => L.get(k) ?? null, setItem: (k, v) => L.set(k, v) };
  const q = ZURUECK.garten();
  delete globalThis.localStorage;
  assert.deepEqual([q.name, q.ziel, q.bild], ['Ratscher', '../?modus=garten', '../modus/garten.jpg']);
});
