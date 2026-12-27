// Reading a parcel off a picture of thin lines (src/grund/karte/abtasten.js), as Bavaria's parcel map is one. Pure, in node: the pictures are drawn here, with soft edges
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABTAST } from '../../src/grund/karte/abtasten.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const B = 300,
  H = 260;
function abstand(p, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}
// closed lines (or open ones: { offen: [...] }), black on nothing, so many pixels wide
function zeichne(ringe, dick) {
  const d = new Uint8ClampedArray(B * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < B; x++) {
      let e = 1e9;
      for (const R of ringe) {
        const P = R.offen || R;
        for (let i = 0; i < P.length - (R.offen ? 1 : 0); i++)
          e = Math.min(e, abstand([x + 0.5, y + 0.5], P[i], P[(i + 1) % P.length]));
      }
      d[(y * B + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, dick / 2 + 0.5 - e)));
    }
  return ABTAST.maske(d);
}
const inhalt = P => Math.abs(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2); // prettier-ignore
// how far the outline lies beside the true one, on average
const daneben = (P, R) => Math.abs(inhalt(P) - inhalt(R)) / P.reduce((s, p, i) => s + Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]), 0); // prettier-ignore
const weiteste = (P, R) => Math.max(...P.map(p => Math.min(...R.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))));

test('the area clicked into comes back with its corners, in the middle of the lines', () => {
  const formen = {
    gerade: [[[50, 50], [250, 50], [250, 200], [50, 200]], [150, 120]],
    gedreht: [[[60.3, 40.7], [255.2, 88.1], [210.6, 230.4], [33.9, 190.2]], [90, 180]],
    ecke: [[[40, 40], [260, 60], [250, 150], [150, 141], [142, 230], [24, 220]], [90, 180]],
    spitz: [[[30, 30], [270, 60], [60, 90]], [90, 60]],
  }; // prettier-ignore
  for (const [name, [P, klick]] of Object.entries(formen))
    for (const dick of [1.6, 2.5]) {
      const r = ABTAST.flaeche(zeichne([P], dick), B, H, klick);
      assert.ok(r.ring, `${name} ${dick}: ${r.grund}`);
      assert.equal(r.ring.length, P.length, `${name} ${dick}: Ecken`);
      assert.ok(weiteste(P, r.ring) < 1.2, `${name} ${dick}: ${weiteste(P, r.ring)}`);
      assert.ok(daneben(P, r.ring) < 0.25, `${name} ${dick}: ${daneben(P, r.ring)}`);
    }
});

test('a house or a number drawn into it makes no hole, a neighbour stays out', () => {
  const P = [[40, 40], [200, 40], [200, 220], [40, 220]], // prettier-ignore
    haus = [[80, 80], [120, 80], [120, 110], [80, 110]], // prettier-ignore
    nachbar = [[200, 40], [280, 40], [280, 220], [200, 220]]; // prettier-ignore
  const r = ABTAST.flaeche(zeichne([P, haus, nachbar], 2), B, H, [60, 200]);
  assert.equal(r.ring.length, 4);
  nah(inhalt(r.ring) / inhalt(P), 1, 0.004);
  // a click on a line or on a number is meant for the area beside it
  assert.equal(ABTAST.flaeche(zeichne([P, { offen: [[100, 150], [108, 150]] }], 2), B, H, [104, 150]).ring.length, 4); // prettier-ignore
});

test('an arc stays an arc', () => {
  const P = [...Array(14)].map((_, i) => [150 + 110 * Math.cos((Math.PI * i) / 13), 60 + 130 * Math.sin((Math.PI * i) / 13)]); // prettier-ignore
  const r = ABTAST.flaeche(zeichne([P], 2), B, H, [150, 120]);
  nah(inhalt(r.ring) / inhalt(P), 1, 0.01);
  assert.ok(r.ring.length >= 7 && r.ring.length <= 20, String(r.ring.length));
});

test('it says why there is nothing: open to the edge, only line, too small', () => {
  const offen = zeichne([{ offen: [[40, 40], [200, 40], [200, 220]] }], 2); // prettier-ignore
  assert.equal(ABTAST.flaeche(offen, B, H, [150, 100]).grund, 'rand');
  assert.equal(ABTAST.flaeche(offen, B, H, [-5, 100]).grund, 'rand');
  assert.equal(ABTAST.flaeche(new Uint8Array(B * H).fill(1), B, H, [150, 100]).grund, 'linie');
  const klein = zeichne([[[100, 100], [107, 100], [107, 107], [100, 107]]], 2); // prettier-ignore
  assert.equal(ABTAST.flaeche(klein, B, H, [103, 103]).grund, 'klein');
});
