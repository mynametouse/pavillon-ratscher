// What an aerial photo says about a slope that is told (src/grund/daten/dachlicht.js). Photos and houses are made up here: a lawn, streets, roofs in the light of a sun in the south-south-east
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DACHLICHT } from '../../src/grund/daten/dachlicht.js';
import { DACHPROBE } from '../../src/grund/daten/dachprobe.js';

const eck = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
  // a gable with its ridge along x, a flat roof
  sattel = (x, y, b, t, u, o) => ({ typ: 'haus', grundriss: eck(x, y, b, t), dach: 'sattel', az: 90, traufe: u, first: o, neigung: Math.round((Math.atan2(o - u, t / 2) * 180) / Math.PI), funktion: 'wohnhaus', quelle: 'lod2', sicher: 0.95,
    flaechen: [[[x, y, u], [x + b, y, u], [x + b, y + t / 2, o], [x, y + t / 2, o]], [[x + b, y + t, u], [x, y + t, u], [x, y + t / 2, o], [x + b, y + t / 2, o]]] }), // prettier-ignore
  flach = (x, y, b, t, z) => ({
    ...sattel(x, y, b, t, z, z),
    dach: 'flach',
    neigung: 0,
    flaechen: [eck(x, y, b, t).map(p => [...p, z])],
  }),
  // a photo of what is really there: 120 × 120 m, 20 cm a point
  foto = echt => {
    const W = 600,
      m = 0.2,
      d = new Uint8ClampedArray(4 * W * W),
      sonne = [0.35 * 0.77, -0.94 * 0.77, 0.64]; // (from where it shines: east, north, up)
    let z = 7;
    const zufall = () => ((z = (z * 48271) % 2147483647) / 2147483647 - 0.5) * 14;
    for (let j = 0; j < W; j++)
      for (let i = 0; i < W; i++) {
        const [x, y] = [-60 + (i + 0.5) * m, 60 - (j + 0.5) * m],
          h = echt.find(
            q => x > q.grundriss[0][0] && x < q.grundriss[2][0] && y > q.grundriss[0][1] && y < q.grundriss[2][1]
          ),
          n = zufall();
        let F = [88, 104, 62];
        if (h) {
          const mitte = (h.grundriss[0][1] + h.grundriss[2][1]) / 2,
            s = ((h.first - h.traufe) / (h.grundriss[2][1] - mitte)) * (y > mitte ? -1 : 1), // rise to the north
            l = Math.hypot(s, 1),
            hell = 0.35 + Math.max(0, (-s * sonne[1] + sonne[2]) / l);
          F = [150, 142, 135].map(c => c * hell);
          // the rim of a flat roof, and its shadow
          if (!s && Math.min(x - h.grundriss[0][0], h.grundriss[2][0] - x, y - h.grundriss[0][1], h.grundriss[2][1] - y) < 0.4) F = [205, 203, 198]; // prettier-ignore
        } else if (echt.some(q => x > q.grundriss[0][0] - 1 && x < q.grundriss[2][0] - 1 && y > q.grundriss[2][1] && y < q.grundriss[2][1] + 4)) F = [30, 36, 34]; // prettier-ignore
        for (let c = 0; c < 3; c++) d[4 * (j * W + i) + c] = F[c] + n;
        d[4 * (j * W + i) + 3] = 255;
      }
    return { data: { width: W, height: W, data: d }, x0: -60, y0: 60, mProPx: m };
  },
  ringsum = mach => [-30, 30].flatMap(x => [-34, 0, 34].map(y => mach(x, y)));

test('the little picture: the photo, the outline and the slopes told, north up', () => {
  const h = sattel(-6, -5, 12, 10, 4, 7),
    Z = DACHLICHT.bild(foto([h]), h),
    an = (x, y) => Array.from(Z.slice(6 * ((23 - Math.floor(y / 0.4)) * 48 + 24 + Math.floor(x / 0.4)), 6 * ((23 - Math.floor(y / 0.4)) * 48 + 25 + Math.floor(x / 0.4)))); // prettier-ignore
  const [sued, nord, rasen] = [an(1, -3), an(1, 3), an(8, -3)];
  assert.ok(sued[0] > nord[0] + 0.2, `lit ${sued[0]}, in the shade ${nord[0]}`);
  assert.deepEqual([sued[3], nord[3], rasen[3]], [1, 1, 0]);
  assert.ok(Math.abs(sued[5] - 0.6) < 0.01 && Math.abs(nord[5] + 0.6) < 0.01 && Math.abs(sued[4]) < 0.01, JSON.stringify([sued, nord])); // prettier-ignore
  assert.deepEqual(rasen.slice(3), [0, 0, 0]);
  // a house at the edge of the photo: nothing to be said
  assert.equal(DACHLICHT.bild(foto([]), sattel(48, 0, 12, 10, 4, 7)), null);
});

test('the light on the photo tells a gable from a flat roof', () => {
  const amtlich = sattel(-6, -5, 12, 10, 3.6, 4.6), // told as a gable of 11°
    rund = ringsum((x, y) => (y || x > 0 ? flach(x - 5, y - 5, 11, 9, 4) : sattel(x - 5, y - 5, 11, 9, 4, 8))),
    H = [amtlich, ...rund],
    gerade = DACHLICHT.mach(foto([flach(-6, -5, 12, 10, 4), ...rund]), H),
    schraeg = DACHLICHT.mach(foto(H), H),
    dach = o => DACHPROBE.pruefe(H, o)[0];
  assert.ok(gerade(H[0]) > 0.5 && schraeg(H[0]) < -0.5, `${gerade(H[0])} ${schraeg(H[0])}`);
  // … and the check hears it: flat, a gable without a doubt, and without a photo a gable in doubt
  assert.deepEqual([dach({ licht: gerade }).dach, dach({ licht: gerade }).dachGeschaetzt], ['flach', true]);
  assert.equal(dach({ licht: schraeg }), H[0]);
  assert.deepEqual([dach().dach, dach().dachGeschaetzt], ['sattel', true]);
  assert.deepEqual([dach({ licht: () => null }).dach, dach({ licht: () => null }).dachGeschaetzt], ['sattel', true]);
});

test('only where there is a doubt the photo is asked', () => {
  const H = [sattel(-6, -5, 12, 10, 4, 9), ...ringsum((x, y) => sattel(x - 5, y - 5, 11, 9, 4, 8))];
  assert.equal(DACHPROBE.pruefe(H, { licht: () => assert.fail('asked') })[0], H[0]);
});
