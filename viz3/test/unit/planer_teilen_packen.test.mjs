// planer: a value made as small as a link needs it (src/grund/ablage/teilen_packen.js): comes back to the last digit, says so when it is broken, never runs away
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { MUSTER } from '../../src/grund/ablage/ablage_muster.js';
import { PACKEN } from '../../src/grund/ablage/teilen_packen.js';

const bsp = n =>
    GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  hin = v => PACKEN.gross(PACKEN.klein(v));
let s = 7;
const z = () => (s = (s * 48271) % 2147483647) / 2147483647,
  eins = L => L[Math.floor(z() * L.length)];

test('every value JSON knows comes back as it was', () => {
  const nan = [0, 1, -1, 0.1, -0.25, 12.34, 1e-7, 123456.789, 1e21, -4.5e-12, 5e-324, 1.7976931348623157e308, 9007199254740991, 9007199254740993, 1 / 3, 8.399999999999999]; // prettier-ignore
  for (const v of [
    null,
    true,
    false,
    '',
    'a',
    'Grüße 🌳 „x“ \\ " \n\u0000',
    [],
    {},
    [[]],
    [{}],
    { a: [] },
    [1, 2],
    [1, 'x', null],
    [
      [1, 2],
      [3, 4],
    ],
    [[1, 2], [3]],
    [
      [1, 2],
      [3, 'x'],
    ],
    [
      [1.5, 2, 3],
      [4, 5, 6.25],
    ],
    nan,
    nan.map(q => [q, 1]),
    { x: { x: { x: [{ x: 1 }] } } },
    { '': 0, 'ä b': 1 },
    'x'.repeat(3000),
  ])
    // prettier-ignore
    assert.deepEqual(hin(v), v, JSON.stringify(v).slice(0, 80));
  assert.ok(Object.is(hin([-0])[0], 0), 'as JSON writes it');
});

test('… and four hundred made up at random', () => {
  const zahl = () => eins([() => Math.floor(z() * 20) - 9, () => Math.round(z() * 4e4 - 2e4) / 100, () => z() * 1000, () => Math.floor(z() * 1e12), () => Math.round(z() * 100) / 5])(), // prettier-ignore
    wort = () => eins(['haus', 'baum', 'baum1', 'baum2', 'baum9', 'x-12', 'zaun', '007', 'é', 'lange Rede, kurzer Sinn', String(Math.floor(z() * 500))]), // prettier-ignore
    wert = t =>
      eins([zahl, zahl, wort, () => null, () => z() < 0.5, () => (t > 3 ? 1 : liste(t)), () => (t > 3 ? 'x' : objekt(t)), () => (t > 3 ? 0 : punkte())])(), // prettier-ignore
    punkte = () => Array.from({ length: Math.floor(z() * 9) }, () => [zahl(), zahl()]),
    liste = t => Array.from({ length: Math.floor(z() * 6) }, () => wert(t + 1)),
    objekt = t => Object.fromEntries(Array.from({ length: Math.floor(z() * 5) }, () => [eins(['x', 'y', 'typ', 'id', 'art', 'z', 'nx', 'ny', 'genau', 'grundriss', 'az', 'first', 'traufe']), wert(t + 1)])); // prettier-ignore
  for (let i = 0; i < 400; i++) {
    const v = i % 2 ? liste(0) : objekt(0);
    assert.deepEqual(hin(v), JSON.parse(JSON.stringify(v)), JSON.stringify(v));
  }
});

test('gardens: nothing is lost, and it is a small part of what the packing of the browser makes of them', async () => {
  for (const [name, p, teil] of [
    ['eben', bsp('eben'), 0.5],
    ['hang', bsp('hang'), 0.6],
    ['l-form', bsp('l-form'), 0.55],
    ['alles', MUSTER.garten(), 0.72],
  ]) {
    const b = PACKEN.klein(p);
    assert.deepEqual(PACKEN.gross(b), p, name);
    const strom = new Blob([JSON.stringify(p)]).stream().pipeThrough(new CompressionStream('deflate-raw')),
      zip = (await new Response(strom).arrayBuffer()).byteLength;
    assert.ok(b.length < teil * zip, `${name}: ${b.length} statt ${zip} Bytes`);
  }
});

test('ground that is written to within some centimetres stays within them, and is written the same way again', () => {
  const p = MUSTER.garten(),
    g = p.gelaende,
    fein = PACKEN.klein(g).length;
  let vorher = fein;
  for (const genau of [2, 4, 8]) {
    const q = PACKEN.gitter(g, genau);
    assert.equal(q.genau, genau);
    assert.ok(
      q.z.every((v, i) => Number.isInteger(v) && Math.abs(v - g.z[i]) <= genau),
      '± ' + genau
    );
    const b = PACKEN.klein({ ...q, fern: undefined });
    assert.ok(b.length < 0.7 * vorher, `± ${genau} cm: ${b.length} statt ${vorher}`);
    vorher = b.length;
    assert.deepEqual(PACKEN.gitter(q, genau).z, q.z, 'no loss the second time');
    assert.deepEqual(PACKEN.gross(b).z, q.z);
  }
});

test('cut off, changed by one letter, nonsense: it is noticed, and quickly', () => {
  const b = PACKEN.klein(bsp('eben')),
    kaputt = x => assert.throws(() => PACKEN.gross(x), /unvollständig|kein Garten/);
  for (let i = 0; i < b.length; i += 7) kaputt(b.slice(0, i));
  for (let i = 0; i < b.length; i += 5) {
    const c = b.slice();
    c[i] ^= 1 << (i % 8);
    kaputt(c);
  }
  // somebody who knows how the check is made: anything may come out, but nothing hangs or fills the memory
  const t0 = Date.now();
  for (let i = 0; i < 300; i++) {
    const c = PACKEN.siegel(Uint8Array.from({ length: 4 + Math.floor(z() * 200) }, () => (i % 3 ? Math.floor(z() * 256) : i))); // prettier-ignore
    try {
      PACKEN.gross(c);
    } catch (e) {
      assert.match(e.message, /unvollständig|kein Garten/);
    }
  }
  assert.ok(Date.now() - t0 < 6000, Date.now() - t0 + ' ms');
});

test('the letters of an address: there and back; what a mail program breaks into lines is still whole', () => {
  for (const n of [0, 1, 2, 3, 4, 5, 255]) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 250) % 256),
      t = PACKEN.buchstaben(b);
    assert.match(t, /^[A-Za-z0-9_-]*$/);
    assert.deepEqual(PACKEN.bytes(t), b);
  }
  assert.equal(PACKEN.bytes('ab*c'), null);
});

test('an address never ends in a sign that programs take for the end of a sentence', () => {
  // (Android's rule for what is a link ends at the edge of a word: „…abc- “ would lose the line)
  for (const b of [
    [0, 0, 62],
    [0, 0, 63],
    [1, 2, 3, 255, 255, 255],
    [1, 2, 3, 4],
    [1, 2, 3, 4, 5],
  ]) {
    const t = PACKEN.buchstaben(Uint8Array.from(b));
    assert.match(t, /[A-Za-z0-9]$/);
    assert.deepEqual([...PACKEN.bytes(t)], b);
  }
});

test('a whole garden is packed and unpacked in the time of a click', () => {
  const p = MUSTER.garten();
  PACKEN.klein(p);
  const t0 = performance.now(),
    b = PACKEN.klein(p),
    t1 = performance.now();
  PACKEN.gross(b);
  const t2 = performance.now();
  assert.ok(t1 - t0 < 700 && t2 - t1 < 700, `${Math.round(t1 - t0)} ms, ${Math.round(t2 - t1)} ms`);
});
