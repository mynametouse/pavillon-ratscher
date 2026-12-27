// Reading and writing Mapbox vector tiles (src/grund/daten/mvt.js), against bytes written out by hand after the specification 2.1: pure, in node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { MVT } from '../../src/grund/daten/mvt.js';

const hex = s => Uint8Array.from(s.replace(/\/\/.*$/gm, '').match(/[0-9a-f]{2}/g) || [], h => parseInt(h, 16)),
  alsHex = b => Array.from(b, c => c.toString(16).padStart(2, '0')).join('');

// the example of the specification, section 4.5: two points in a layer „points“
const BEISPIEL = hex(`
  1a 67                             // a layer, 103 bytes
    78 02                           //   version 2
    0a 06 70 6f 69 6e 74 73         //   name „points“
    12 13                           //   a feature, 19 bytes
      08 01                         //     id 1
      12 06 00 00 01 00 02 01       //     tags 0 0 1 0 2 1
      18 01                         //     type POINT
      22 05 09 ea 12 88 18          //     geometry 9 2410 3080
    12 11
      08 02
      12 04 00 02 02 03
      18 01
      22 05 09 ea 12 88 18
    1a 05 68 65 6c 6c 6f            //   keys hello, h, count
    1a 01 68
    1a 05 63 6f 75 6e 74
    22 07 0a 05 77 6f 72 6c 64      //   values „world“, 1.23 (double), „again“, 2 (int)
    22 09 19 ae 47 e1 7a 14 ae f3 3f
    22 07 0a 05 61 67 61 69 6e
    22 02 20 02
    28 80 20                        //   extent 4096
`);

// a tile of one layer „a“ with one feature, its geometry as the whole numbers of the specification (each below 128: one byte)
const eins = (typ, zahlen, mehr = '') => {
  const f = [0x18, typ, 0x22, zahlen.length, ...zahlen],
    l = [0x78, 2, 0x0a, 1, 0x61, 0x12, f.length, ...f, ...hex(mehr), 0x28, 0x80, 0x20];
  return Uint8Array.from([0x1a, l.length, ...l]);
};
const geo = b => MVT.lies(b).a.dinge.map(d => [d.art, d.geo]);

test('the example of the specification, byte by byte', () => {
  assert.deepEqual(MVT.lies(BEISPIEL), {
    points: {
      umfang: 4096,
      dinge: [
        { art: 'punkt', geo: [[1205, 1540]], werte: { hello: 'world', h: 'world', count: 1.23 }, id: 1 },
        { art: 'punkt', geo: [[1205, 1540]], werte: { hello: 'again', count: 2 }, id: 2 },
      ],
    },
  });
  assert.deepEqual(MVT.lies(new Uint8Array(0)), {}); // an empty tile is a tile
  // the bytes may lie anywhere in a larger buffer
  const gross = new Uint8Array(BEISPIEL.length + 9);
  gross.set(BEISPIEL, 5);
  assert.deepEqual(MVT.lies(gross.subarray(5, 5 + BEISPIEL.length)), MVT.lies(BEISPIEL));
});

test('the geometry examples of the specification, read and written', () => {
  // prettier-ignore
  const L = [
    ['punkt', 1, [9, 50, 34], [[25, 17]]],
    ['punkt', 1, [17, 10, 14, 3, 9], [[5, 7], [3, 2]]],
    ['linie', 2, [9, 4, 4, 18, 0, 16, 16, 0], [[[2, 2], [2, 10], [10, 10]]]],
    ['linie', 2, [9, 4, 4, 18, 0, 16, 16, 0, 9, 17, 17, 10, 4, 8], [[[2, 2], [2, 10], [10, 10]], [[1, 1], [3, 5]]]],
    ['flaeche', 3, [9, 6, 12, 18, 10, 12, 24, 44, 15], [{ aussen: [[3, 6], [8, 12], [20, 34]], loecher: [] }]],
    ['flaeche', 3, [9, 0, 0, 26, 20, 0, 0, 20, 19, 0, 15, 9, 22, 2, 26, 18, 0, 0, 18, 17, 0, 15, 9, 4, 13, 26, 0, 8, 8, 0, 0, 7, 15],
      [{ aussen: [[0, 0], [10, 0], [10, 10], [0, 10]], loecher: [] },
        { aussen: [[11, 11], [20, 11], [20, 20], [11, 20]], loecher: [[[13, 13], [13, 17], [17, 17], [17, 13]]] }]],
  ];
  for (const [art, typ, zahlen, soll] of L) {
    assert.deepEqual(geo(eins(typ, zahlen)), [[art, soll]], art);
    const b = MVT.schreib({ a: { umfang: 4096, dinge: [{ art, geo: soll, werte: {} }] } });
    assert.ok(alsHex(b).includes(alsHex([0x22, zahlen.length, ...zahlen])), `${art}: ${alsHex(b)}`);
  }
});

test('every type of value, by hand and back', () => {
  const werte = `
    1a 01 6b                                     // key „k“
    22 05 15 00 00 c0 3f                         // float 1.5
    22 0b 20 fe ff ff ff ff ff ff ff ff 01       // int −2
    22 03 28 ac 02                               // uint 300
    22 02 30 05                                  // sint −3
    22 02 38 01                                  // true
    22 03 0a 01 78                               // „x“
    22 09 19 00 00 00 00 00 00 f8 bf             // double −1.5
    22 02 40 07                                  // a type of later days: the property is left out`;
  const f = i => [0x12, 0x09, 0x12, 0x02, 0x00, i, 0x18, 0x01, 0x22, 0x01, 0x01]; // (a point without a point …)
  const p = i => [0x12, 0x0b, 0x12, 0x02, 0x00, i, 0x18, 0x01, 0x22, 0x03, 0x09, 0x00, 0x00];
  const kachel = g => {
    const l = [0x0a, 1, 0x61, ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(g), ...hex(werte)];
    return Uint8Array.from([0x1a, 0x80 | (l.length & 127), l.length >> 7, ...l]);
  };
  const D = MVT.lies(kachel(p)).a;
  assert.equal(D.umfang, 4096); // (none given: the default)
  assert.deepEqual(
    D.dinge.map(d => d.werte.k),
    [1.5, -2, 300, -3, true, 'x', -1.5, undefined]
  );
  assert.deepEqual(D.dinge[7].werte, {});
  assert.deepEqual(MVT.lies(kachel(f)).a.dinge, []); // … is no thing
  // the writer takes the same bytes when it is told the type
  const b = alsHex(
    MVT.schreib({
      a: {
        umfang: 4096,
        dinge: [{ float: 1.5 }, { int: -2 }, { uint: 300 }, { sint: -3 }, true, 'x', { double: -1.5 }].map(k => ({
          art: 'punkt',
          geo: [[0, 0]],
          werte: { k },
        })),
      },
    })
  );
  for (const z of werte.trim().split('\n').slice(1, 8)) assert.ok(b.includes(alsHex(hex(z))), z);
});

test('written and read again it is the same: all kinds, holes, negative and large numbers', () => {
  // prettier-ignore
  const E = {
    'Straßen & Wege': {
      umfang: 4096,
      dinge: [
        { art: 'linie', geo: [[[-64, 4160], [0, 0], [4096, -64]], [[1, 1], [2, 1]]], werte: { name: 'Allee „Süd“', breite: 7.25, ebene: -2, bruecke: true, im_bau: false }, id: 0 },
        { art: 'linie', geo: [[[-2e9 / 2, 1e9], [1e9, -1e9]]], werte: {}, id: 2 ** 53 - 1 },
      ],
    },
    punkte: { umfang: 8192, dinge: [{ art: 'punkt', geo: [[0, 0], [-1, -1], [70000, -70000]], werte: { a: 1, b: 1, c: '1' } }] },
    flaechen: {
      umfang: 512,
      dinge: [
        { art: 'flaeche', geo: [
          { aussen: [[0, 0], [100, 0], [100, 100], [0, 100]], loecher: [[[10, 10], [10, 20], [20, 20], [20, 10]], [[50, 50], [50, 60], [60, 50]]] },
          { aussen: [[200, 0], [300, 0], [200, 90]], loecher: [] },
        ], werte: { klasse: 'Wald' } },
        // far away a small ring still knows which way round it runs
        { art: 'flaeche', geo: [{ aussen: [[1e9, 1e9], [1e9 + 9, 1e9], [1e9 + 9, 1e9 + 9]], loecher: [] }], werte: {} },
      ],
    },
    zahlen: {
      umfang: 4096,
      dinge: [0, 127, 128, 2 ** 31, 2 ** 32, 2 ** 32 + 5, 2 ** 53 - 1, -1, -128, -(2 ** 31), -(2 ** 32) - 7, -(2 ** 53) + 1, 0.1, -0.5, 1e300, -1e21, Infinity]
        .map(n => ({ art: 'punkt', geo: [[3, 4]], werte: { n } })),
    },
  };
  assert.deepEqual(MVT.lies(MVT.schreib(E)), E);
  for (const n of [0, 5, -5, 2 ** 40 + 1, -(2 ** 40) - 1, 2 ** 51 + 1, -(2 ** 51) - 1])
    for (const typ of n < 0 ? ['int', 'sint', 'double'] : ['int', 'uint', 'sint', 'double']) {
      const b = MVT.schreib({ a: { umfang: 9, dinge: [{ art: 'punkt', geo: [[1, 1]], werte: { n: { [typ]: n } } }] } });
      assert.equal(MVT.lies(b).a.dinge[0].werte.n, n, typ);
    }
  const f = MVT.schreib({ a: { umfang: 9, dinge: [{ art: 'punkt', geo: [[1, 1]], werte: { n: { float: 1.2 } } }] } });
  assert.equal(MVT.lies(f).a.dinge[0].werte.n, Math.fround(1.2));
});

test('the writer makes a tile as it has to be: whole units, no point twice, outlines and holes the right way round', () => {
  // prettier-ignore
  const b = MVT.schreib({ a: { dinge: [
    { art: 'linie', geo: [[[0.4, 0], [0.2, 0.3], [9.6, 5]]] },
    { art: 'flaeche', geo: [{ aussen: [[0, 0], [0, 50], [50, 50], [50, 0]], loecher: [[[10, 10], [20, 10], [20, 20]]] }] },
  ] } });
  // prettier-ignore
  assert.deepEqual(geo(b), [
    ['linie', [[[0, 0], [10, 5]]]],
    ['flaeche', [{ aussen: [[50, 0], [50, 50], [0, 50], [0, 0]], loecher: [[[20, 20], [20, 10], [10, 10]]] }]],
  ]);
});

test('rings: outline or hole by their area, also where a tile turns all of them round', () => {
  // the outline anticlockwise, its hole clockwise (tiles of version 1 did not say which): 40 × 40 with a hole of 10 × 10
  const zz = L => L.flatMap(v => (v < 0 ? -2 * v - 1 : 2 * v));
  const falsch = [9, ...zz([0, 0]), 26, ...zz([0, 40, 40, 0, 0, -40]), 15, 9, ...zz([-30, 10]), 26, ...zz([10, 0, 0, 10, -10, 0]), 15]; // prettier-ignore
  const [[, F]] = geo(eins(3, falsch));
  assert.equal(F.length, 1);
  assert.equal(F[0].aussen.length, 4);
  assert.equal(F[0].loecher.length, 1);
  // a ring without area says nothing, a last point that repeats the first is not one more corner
  const strich = [9, ...zz([5, 5]), 18, ...zz([5, 0, -3, 0]), 15],
    doppelt = [9, ...zz([0, 0]), 34, ...zz([10, 0, 0, 10, -10, 0, 0, -10]), 15];
  // prettier-ignore
  assert.deepEqual(geo(eins(3, doppelt)), [['flaeche', [{ aussen: [[0, 0], [10, 0], [10, 10], [0, 10]], loecher: [] }]]]);
  assert.deepEqual(geo(eins(3, strich)), []);
  assert.deepEqual(geo(eins(2, [9, 2, 2])), []); // a line of one point
  assert.deepEqual(geo(eins(0, [9, 2, 2])), []); // „unknown“ geometry
});

test('what the reader does not know is stepped over', () => {
  const mehr = `
    82 01 02 41 42             // field 16: extensions of the layer
    88 01 96 01                // field 17, a number
    3d 00 00 80 3f             // field 7, four bytes
    41 00 00 00 00 00 00 f0 3f // field 8, eight bytes
    12 0c 18 01 22 03 09 02 02 2a 01 07 30 05   // a feature with fields 5 and 6
    12 08 18 01 20 09 20 02 20 02               // its geometry not packed: one number after the other`;
  // prettier-ignore
  assert.deepEqual(geo(eins(1, [9, 2, 2], mehr)), [['punkt', [[1, 1]]], ['punkt', [[1, 1]]], ['punkt', [[1, 1]]]]);
  const vorn = Uint8Array.from([0x82, 0x01, 0x01, 0x00, 0x08, 0x01, ...BEISPIEL]); // fields 16 and 1 of the tile itself
  assert.deepEqual(MVT.lies(vorn), MVT.lies(BEISPIEL));
});

test('cut off or broken bytes throw and never run for ever', () => {
  for (let n = 1; n < BEISPIEL.length; n++)
    assert.throws(() => MVT.lies(BEISPIEL.subarray(0, n)), Error, `${n} von ${BEISPIEL.length}`);
  for (const [was, b] of [
    ['a page instead of a tile', new TextEncoder().encode('<!DOCTYPE html><title>Wartung</title>')],
    ['a number without an end', hex('1a' + 'ff'.repeat(12))],
    ['field 0', hex('02 00')],
    ['wire type 3', hex('1b')],
    ['wire type 7', hex('1f 8b 08 00')],
    ['a length beyond the end', hex('1a 05 0a 01 61')],
    ['an endless length', hex('1a ff ff ff ff ff ff ff ff 7f 0a')],
    ['a layer without a name', hex('1a 02 78 02')],
    ['extent 0', hex('1a 05 0a 01 61 28 00')],
    ['a line without a beginning', eins(2, [10, 2, 2])],
    ['command 3', eins(2, [9, 2, 2, 11, 2, 2])],
    ['fewer points than said', eins(2, [9, 2, 2, 26, 2, 2])],
    ['half a point', eins(1, [9, 2])],
    ['500 million points', eins(2, [9, 2, 2, 0xfa, 0xff, 0xff, 0xff, 0x0f, 2, 2])],
    ['500 million ends', eins(3, [9, 2, 2, 18, 2, 2, 2, 5, 0xff, 0xff, 0xff, 0xff, 0x0f])],
    ['a property without a value', hex('1a 0f 0a 01 61 12 0a 12 01 00 18 01 22 03 09 02 02')],
    ['a property nobody wrote down', hex('1a 10 0a 01 61 12 0b 12 02 00 05 18 01 22 03 09 02 02')],
  ])
    assert.throws(() => MVT.lies(b), Error, was);
  // every byte of the example changed to every other value: an answer or an Error, at once
  const t = performance.now();
  let gut = 0;
  for (let i = 0; i < BEISPIEL.length; i++)
    for (let v = 0; v < 256; v++) {
      const b = BEISPIEL.slice();
      b[i] = v;
      try {
        gut += typeof MVT.lies(b) === 'object' ? 1 : 0;
      } catch (e) {
        assert.ok(e instanceof Error && !(e instanceof RangeError || e instanceof TypeError), `${i}/${v}: ${e}`);
      }
    }
  assert.ok(gut > BEISPIEL.length); // (a changed letter is still a letter)
  assert.ok(performance.now() - t < 2000);
});

test('only the layers one asks for: the others are not even looked at', () => {
  const P = { art: 'punkt', geo: [[1, 2]], werte: {} },
    b = MVT.schreib({ wege: { dinge: [P] }, namen: { dinge: [P, P] }, wasser: { dinge: [P] } });
  assert.deepEqual(Object.keys(MVT.lies(b)), ['wege', 'namen', 'wasser']);
  assert.deepEqual(Object.keys(MVT.lies(b, ['wasser', 'wege', 'fehlt'])), ['wege', 'wasser']);
  assert.deepEqual(Object.keys(MVT.lies(b, n => n.startsWith('w'))), ['wege', 'wasser']);
  assert.deepEqual(MVT.lies(b, []), {});
  const kaputt = eins(2, [10, 2, 2]);
  assert.throws(() => MVT.lies(kaputt));
  assert.deepEqual(MVT.lies(kaputt, ['b']), {});
});

test('gzip is unpacked, everything else stays as it is', async () => {
  assert.deepEqual(await MVT.auf(new Uint8Array(gzipSync(BEISPIEL))), BEISPIEL);
  assert.equal(await MVT.auf(BEISPIEL), BEISPIEL);
  assert.equal((await MVT.auf(new Uint8Array(0))).length, 0);
  await assert.rejects(MVT.auf(new Uint8Array(gzipSync(BEISPIEL)).subarray(0, 40)));
});
