// Reading a parcel off a coloured map (src/grund/karte/abtasten.js), as Bavaria's parcel map is one: black lines of one pixel round parcels and round houses, houses grey, gardens
// pink, streets white. Pure, in node: the maps are drawn here, 10 cm a pixel, nothing of them is real
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABTAST } from '../../src/grund/karte/abtasten.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const B = 700,
  H = 560,
  GARTEN = [252, 224, 224],
  HAUS = [178, 178, 178],
  GARAGE = [229, 229, 229],
  WEG = [255, 255, 255];
// the way the service draws: areas first, then every outline in black, one pixel wide, no soft edges
function karte(flaechen, extra = () => {}) {
  const d = new Uint8ClampedArray(B * H * 4).fill(255),
    setz = (x, y, f) => {
      if (x >= 0 && y >= 0 && x < B && y < H) d.set(f, (y * B + x) * 4);
    };
  for (const [P, f] of flaechen)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < B; x++) {
        let in_ = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > y + 0.5 !== P[j][1] > y + 0.5 && x + 0.5 < ((P[j][0] - P[i][0]) * (y + 0.5 - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) in_ = !in_; // prettier-ignore
        if (in_) setz(x, y, f);
      }
  const strich = (a, b) => {
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
    for (let i = 0; i <= n; i++) setz(Math.floor(a[0] + ((b[0] - a[0]) * i) / (n || 1)), Math.floor(a[1] + ((b[1] - a[1]) * i) / (n || 1)), [0, 0, 0]); // prettier-ignore
  };
  for (const [P] of flaechen) P.forEach((p, i) => strich(p, P[(i + 1) % P.length]));
  extra(strich);
  return d;
}
// a block turned by 7 degrees: metres / 10 → pixels
const W = (7 * Math.PI) / 180,
  dreh = P => P.map(([x, y]) => [350 + (x - 350) * Math.cos(W) - (y - 280) * Math.sin(W), 280 + (x - 350) * Math.sin(W) + (y - 280) * Math.cos(W)]); // prettier-ignore
const eck = (x0, y0, x1, y1) => dreh([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); // prettier-ignore
const wo = (x, y) => dreh([[x, y]])[0];
const inhalt = P => Math.abs(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2); // prettier-ignore
const umfang = P => P.reduce((s, p, i) => s + Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]), 0); // prettier-ignore
function gleich(r, P, was) {
  assert.ok(r.ring, `${was}: ${r.grund}`);
  assert.equal(r.ring.length, P.length, `${was}: ${r.ring.length} Ecken`);
  const weit = Math.max(...P.map(p => Math.min(...r.ring.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))));
  assert.ok(weit < 1.6, `${was}: eine Ecke ${weit.toFixed(2)} px daneben`);
  assert.ok(Math.abs(inhalt(P) - inhalt(r.ring)) / umfang(P) < 0.6, `${was}: ${inhalt(r.ring)} statt ${inhalt(P)}`);
}
const MEIN = eck(230, 120, 470, 440),
  LINKS = eck(20, 120, 230, 440),
  RECHTS = eck(470, 120, 680, 440),
  BLOCK = [[LINKS, GARTEN], [MEIN, GARTEN], [RECHTS, GARTEN]]; // prettier-ignore

test('a garden with a house in it comes back with its corners, wherever one clicks', () => {
  const d = karte([...BLOCK, [eck(300, 180, 400, 270), HAUS], [eck(520, 200, 610, 280), HAUS]]);
  gleich(ABTAST.parzelle(d, B, H, wo(260, 400)), MEIN, 'garden');
  gleich(ABTAST.parzelle(d, B, H, wo(350, 220)), MEIN, 'house');
  assert.equal(ABTAST.parzelle(d, B, H, wo(230, 300)).ring.length, 4, 'on the line itself: one of the two beside it');
});

test('a garage on the border belongs to the garden that lies round it, the one of the neighbour does not', () => {
  const d = karte([...BLOCK, [eck(230, 300, 290, 360), GARAGE], [eck(470, 200, 530, 270), GARAGE], [eck(320, 160, 420, 240), HAUS]]); // prettier-ignore
  gleich(ABTAST.parzelle(d, B, H, wo(260, 420)), MEIN, 'garden');
  gleich(ABTAST.parzelle(d, B, H, wo(260, 330)), MEIN, 'garage');
  gleich(ABTAST.parzelle(d, B, H, wo(650, 420)), RECHTS, 'right');
  gleich(ABTAST.parzelle(d, B, H, wo(500, 230)), RECHTS, 'garage of the right one');
});

test('garages side by side: each goes to its own side; an annex goes with its house', () => {
  const d = karte([...BLOCK, [eck(170, 120, 230, 190), GARAGE], [eck(230, 120, 290, 190), GARAGE], [eck(380, 200, 470, 300), HAUS], [eck(430, 300, 470, 340), GARAGE]]); // prettier-ignore
  gleich(ABTAST.parzelle(d, B, H, wo(300, 420)), MEIN, 'mine');
  gleich(ABTAST.parzelle(d, B, H, wo(60, 420)), LINKS, 'left');
  gleich(ABTAST.parzelle(d, B, H, wo(600, 420)), RECHTS, 'right');
});

test('a row of houses at the street: the garden behind brings its own house, not the ones beside it, not the street', () => {
  const reihe = [80, 160, 240, 320, 400, 480].flatMap(x => [[eck(x, 200, x + 80, 300), HAUS], [eck(x, 300, x + 80, 460), GARTEN]]); // prettier-ignore
  const d = karte([[eck(-200, 60, 900, 200), WEG], ...reihe]);
  gleich(ABTAST.parzelle(d, B, H, wo(280, 400)), eck(240, 200, 320, 460), 'garden');
  gleich(ABTAST.parzelle(d, B, H, wo(280, 250)), eck(240, 200, 320, 460), 'house');
});

test('writing, symbols and dashes on the map change nothing', () => {
  const d = karte([...BLOCK, [eck(300, 180, 400, 270), HAUS]], strich => {
    const kreuz = (x, y) => (strich(wo(x, y), wo(x + 8, y)), strich(wo(x + 4, y - 5), wo(x + 4, y + 6))); // prettier-ignore
    kreuz(340, 330);
    kreuz(231, 390); // (a letter that touches the border)
    for (let y = 280; y < 430; y += 9) strich(wo(420, y), wo(420, y + 5));
    for (let x = 231; x < 290; x += 9) strich(wo(x, 350), wo(x + 5, 350)); // (a dashed line that begins at the border)
  });
  gleich(ABTAST.parzelle(d, B, H, wo(260, 420)), MEIN, 'garden');
});

test('a corner that goes inward stays one corner', () => {
  const P = dreh([[230, 120], [470, 120], [470, 440], [360, 440], [360, 300], [230, 300]]), // prettier-ignore
    d = karte([[P, GARTEN], [eck(230, 300, 360, 440), GARTEN], [eck(300, 240, 360, 300), GARAGE]]); // prettier-ignore
  gleich(ABTAST.parzelle(d, B, H, wo(400, 200)), P, 'L');
});

test('it says why there is nothing: it runs out of the picture, or there is only line', () => {
  const d = karte([...BLOCK, [eck(300, 180, 400, 270), HAUS]]);
  assert.equal(ABTAST.parzelle(d, B, H, [350, 20]).grund, 'rand');
  assert.equal(ABTAST.parzelle(d, B, H, [-5, 20]).grund, 'rand');
  assert.equal(ABTAST.parzelle(new Uint8ClampedArray(B * H * 4), B, H, [350, 280]).grund, 'rand');
  assert.equal(ABTAST.parzelle(new Uint8ClampedArray(B * H * 4).map((_, i) => (i % 4 === 3 ? 255 : 0)), B, H, [350, 280]).grund, 'linie'); // prettier-ignore
  // a tiny box is not meant, what lies round it is
  const k = karte([...BLOCK, [eck(300, 200, 306, 206), GARTEN]]);
  gleich(ABTAST.parzelle(k, B, H, wo(303, 203)), MEIN, 'box');
});

test('of the map of lines only the lines are shown over the photo, not its writing', () => {
  const d = new Uint8ClampedArray(B * H * 4),
    strich = (x0, y0, x1, y1) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) d[(Math.round(y0 + ((y1 - y0) * i) / n) * B + Math.round(x0 + ((x1 - x0) * i) / n)) * 4 + 3] = 255; // prettier-ignore
    },
    da = (x, y) => d[(y * B + x) * 4 + 3];
  strich(100, 100, 400, 130);
  strich(400, 130, 380, 400);
  strich(200, 200, 208, 200); // (a letter)
  strich(204, 200, 204, 211);
  strich(0, 300, 60, 310); // (a line that runs out of the picture)
  d[(205 * B + 210) * 4 + 3] = 60; // (its soft edge)
  ABTAST.nurLinien(d, B, H);
  assert.deepEqual([da(100, 100), da(400, 130), da(380, 400), da(30, 305), da(204, 200), da(204, 205), da(210, 205)], [255, 255, 255, 255, 0, 0, 0]); // prettier-ignore
});

test('an arc stays an arc', () => {
  const P = [...Array(14)].map((_, i) => [350 + 220 * Math.cos((Math.PI * i) / 13), 120 + 260 * Math.sin((Math.PI * i) / 13)]), // prettier-ignore
    r = ABTAST.parzelle(karte([[P, GARTEN]]), B, H, [350, 250]);
  assert.ok(Math.abs(inhalt(P) - inhalt(r.ring)) / umfang(P) < 0.6);
  assert.ok(r.ring.length >= 10 && r.ring.length <= 20, String(r.ring.length));
});

test('a jog of a few decimetres never makes the border cross itself', () => {
  // (made up; each of them did, and the way on stayed shut: „Die roten Seiten kreuzen sich“)
  for (const P of [
    [
      [371, 250],
      [274, 321],
      [153, 345],
      [78, 271],
      [113, 124],
      [126, 126],
      [213, 41],
      [312, 118],
    ],
    [
      [348, 241],
      [325, 337],
      [227, 360],
      [232, 348],
      [132, 364],
      [59, 255],
      [32, 153],
      [69, 107],
      [196, 94],
      [261, 102],
      [315, 159],
    ],
    [
      [318, 249],
      [271, 330],
      [156, 372],
      [71, 322],
      [36, 149],
      [141, 116],
      [248, 88],
      [329, 143],
      [345, 131],
    ],
    [
      [365, 227],
      [298, 279],
      [293, 271],
      [245, 319],
      [128, 320],
      [102, 280],
      [26, 188],
      [101, 108],
      [218, 32],
      [270, 116],
      [371, 128],
    ],
  ]) {
    const r = ABTAST.parzelle(karte([[P, GARTEN]]), B, H, [210, 210]);
    assert.ok(r.ring && !GBFORM.kreuzt(r.ring), JSON.stringify(r.ring?.map(p => p.map(Math.round))));
    assert.ok(Math.abs(inhalt(P) - inhalt(r.ring)) / umfang(P) < 0.6, `${inhalt(r.ring)} statt ${inhalt(P)}`);
  }
});
