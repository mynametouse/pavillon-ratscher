// Which roof an aerial photo shows (src/grund/daten/dachlicht.js). Photos and houses are made up (planer_daten_foto.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DACHLICHT } from '../../src/grund/daten/dachlicht.js';
import { DACHPROBE } from '../../src/grund/daten/dachprobe.js';
import { STUECK } from '../../src/grund/daten/stueck.js';
import { FOTO } from './planer_daten_foto.mjs';

const { haus } = FOTO,
  sattel = (x, y, b, t, u, o) => haus(x, y, b, t, 'sattel', u, o),
  flach = (x, y, b, t, z) => haus(x, y, b, t, 'flach', z, z),
  ringsum = mach => [-30, 30].flatMap(x => [-34, 0, 34].map(y => mach(x, y))),
  bestes = S => Object.keys(S).reduce((p, q) => (S[q] > S[p] ? q : p));

test('the little picture: the photo and the outline, north up', () => {
  const h = sattel(-6, -5, 12, 10, 4, 7),
    Z = DACHLICHT.bild(FOTO.von([h]), h),
    an = (x, y) => (k => Array.from(Z.slice(k, k + 4)))(4 * ((23 - Math.floor(y / 0.4)) * 48 + 24 + Math.floor(x / 0.4))), // prettier-ignore
    [sued, nord, rasen] = [an(1, -3), an(1, 3), an(8, -3)];
  assert.ok(sued[0] > nord[0] + 0.2, `lit ${sued[0]}, in the shade ${nord[0]}`);
  assert.deepEqual([sued[3], nord[3], rasen[3]], [1, 1, 0]);
  // a house at the edge of the photo: nothing to be said
  assert.equal(DACHLICHT.bild(FOTO.von([]), sattel(48, 0, 12, 10, 4, 7)), null);
});

test('the roofs it is asked about: which way each point rises, over every wing', () => {
  // an L: 14 × 8 m, and a wing of 6 × 8 m to the north at its western end
  const h = { grundriss: [[-7, -8], [7, -8], [7, 0], [-1, 0], [-1, 8], [-7, 8]] }, // prettier-ignore
    F = DACHLICHT.neigungen(h, DACHLICHT.bild(FOTO.von([]), h)),
    // (its box is 16 m long from south to north: that is its longer side)
    an = (f, x, y) => (k => [F[f][k], F[f][k + 1]].map(z => Math.round(z * 10) / 10 + 0))(2 * ((23 - Math.floor(y / 0.4)) * 48 + 24 + Math.floor(x / 0.4))); // prettier-ignore
  assert.deepEqual([an(0, -5, -4), an(0, 5, -4)], [[0.6, 0], [-0.6, 0]]); // prettier-ignore
  assert.deepEqual(
    [an(0, -6, 4), an(0, -2, 4)],
    [
      [0.6, 0],
      [-0.6, 0],
    ]
  ); // the ridge of the wing is the wing's own // prettier-ignore
  assert.deepEqual([an(1, 3, -7), an(1, 3, -1)], [[0, 0.6], [0, -0.6]]); // prettier-ignore
  assert.deepEqual(
    [an(2, 0, -7.5), an(2, 6.5, -4)],
    [
      [0, 0.6],
      [-0.6, 0],
    ]
  ); // a hip falls to the nearest edge // prettier-ignore
  assert.deepEqual(
    [an(0, 4, 4), an(1, 4, 4), an(2, 4, 4)],
    [
      [0, 0],
      [0, 0],
      [0, 0],
    ]
  ); // no house there // prettier-ignore
});

test('the light on the photo tells flat roofs, gables, hips and a lawn apart', () => {
  const H = [
      flach(-6, -5, 12, 10, 6),
      sattel(-36, -5, 12, 9, 4, 8),
      haus(24, -5, 12, 9, 'sattel', 4, 8, { az: 0 }),
      haus(-6, 25, 10, 10, 'zelt', 6, 8.6),
      sattel(-36, 25, 11, 9, 4, 8),
      flach(24, 25, 11, 9, 6),
    ],
    neu = haus(-6, -36, 12, 9, 'flach', 6, 6), // on the map, not yet in the photo
    sicht = DACHLICHT.mach(FOTO.von(H), H),
    S = [...H, neu].map(sicht);
  assert.deepEqual(S.map(bestes), ['flach', 'laengs', 'quer', 'walm', 'laengs', 'flach', 'leer']);
  for (const s of S) assert.ok(Math.abs(Object.values(s).reduce((a, b) => a + b) - 1) < 1e-6, JSON.stringify(s));
  assert.equal(sicht(H[0]), S[0]); // looked at once
  assert.equal(sicht({ ...H[0], dach: 'sattel' }), S[0]); // … the same house told otherwise
  assert.equal(sicht(sattel(52, 0, 12, 10, 4, 7)), null);
});

test('looking at many houses is done in pieces, and the page goes on in between', { timeout: 20000 }, async () => {
  const H = Array.from({ length: 25 }, (_, i) => flach(-46 + 20 * (i % 5), -46 + 20 * Math.floor(i / 5), 12, 10, 6)),
    sicht = DACHLICHT.mach(FOTO.von(H), H);
  let luft = 0;
  const uhr = setInterval(() => luft++, 1);
  await STUECK.weise(H, sicht).finally(() => clearInterval(uhr));
  assert.ok(luft > 1, `${luft} times`);
  // (asked again the answers are there: looking at them anew would take many times as long, on a busy machine as well)
  const kurz = [0, 1, 2].map(() => {
    const t = performance.now();
    assert.ok(H.every(h => sicht(h).flach > 0.5));
    return performance.now() - t;
  });
  assert.ok(Math.min(...kurz) < 5, kurz.map(v => v.toFixed(1)).join());
});

test('the check of the official roofs hears it', () => {
  const amtlich = sattel(-6, -5, 12, 10, 3.6, 4.6), // told as a gable of 11°
    rund = ringsum((x, y) => (y || x > 0 ? flach : sattel)(x - 5, y - 5, 11, 9, 4, 8)),
    H = [amtlich, ...rund],
    dach = foto => (h => [h.dach, !!h.dachGeschaetzt])(DACHPROBE.pruefe(H, foto && { sicht: DACHLICHT.mach(foto, H) })[0]); // prettier-ignore
  assert.deepEqual(dach(FOTO.von([flach(-6, -5, 12, 10, 4), ...rund])), ['flach', true]);
  assert.deepEqual(dach(FOTO.von(H)), ['sattel', false]);
  assert.deepEqual(dach(), ['sattel', true]); // without a photo in doubt
});

test('only where there is a doubt the photo is asked', () => {
  const H = [sattel(-6, -5, 12, 10, 4, 9), ...ringsum((x, y) => sattel(x - 5, y - 5, 11, 9, 4, 8))];
  assert.equal(DACHPROBE.pruefe(H, { sicht: () => assert.fail('asked') })[0], H[0]);
});
