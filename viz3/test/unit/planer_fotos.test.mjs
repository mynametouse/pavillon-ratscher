// Where a photo was taken and which way it looks (src/grund/fotos/foto_exif.js, foto_lage.js): the notes in the file, and the camera in the garden they stand for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FOTOEXIF } from '../../src/grund/fotos/foto_exif.js';
import { FOTOLAGE } from '../../src/grund/fotos/foto_lage.js';
import { mitNotizen, notizen } from '../../planer/probe/fotos_notizen.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ortVon } from '../../src/grund/grund_ort.js';
import { GGTBREIN } from '../../src/gg/gg_tagebuch_rein.js';
import { GGTBKAM } from '../../src/gg/gg_tagebuch_kamera.js';

const LEER = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 4, 0, 0, 0xff, 0xd9]),
  utf = s => new TextEncoder().encode(s),
  kette = (...T) => {
    const B = new Uint8Array(T.reduce((s, t) => s + t.length, 0));
    let i = 0;
    for (const t of T) (B.set(t, i), (i += t.length));
    return B;
  },
  nah = (a, b, tol, was = '') => assert.ok(Math.abs(a - b) <= tol, `${was} ${a} statt ${b} (± ${tol})`),
  // the pump room meadow of a public park, a place everybody may know
  PARK = { lat: 50.9762, lon: 11.3338 };

test('a phone says where it stood, how sure it is and which way it looked', () => {
  for (const le of [true, false]) {
    const n = FOTOEXIF.lies(mitNotizen(LEER, { ...PARK, hoehe: 214.5, genau: 4.75, richtung: 123.4 }, le));
    nah(n.lat, PARK.lat, 1e-7, 'Breite');
    nah(n.lon, PARK.lon, 1e-7, 'Länge');
    assert.deepEqual([n.hoehe, n.genau, n.richtung, n.magnetisch], [214.5, 4.75, 123.4, false]);
  }
});
test('south and west are negative, below the sea too, and a compass that points to the magnetic pole says so', () => {
  const n = FOTOEXIF.lies(mitNotizen(LEER, { lat: -33.5, lon: -70.25, hoehe: -3, richtung: 360, bezug: 'M' }));
  nah(n.lat, -33.5, 1e-7);
  nah(n.lon, -70.25, 1e-7);
  assert.deepEqual([n.hoehe, n.richtung, n.magnetisch], [-3, 0, true]);
});
test('a photo without a place says nothing: no notes, only time and lens, zeros instead of a place, or notes cut off', () => {
  assert.equal(FOTOEXIF.lies(LEER), null);
  assert.equal(FOTOEXIF.lies(new Uint8Array(0)), null);
  assert.equal(FOTOEXIF.lies(mitNotizen(LEER, { zeit: '2027:05:09 10:42:31', b35: 26 })), null);
  assert.equal(FOTOEXIF.lies(mitNotizen(LEER, { lat: 0, lon: 0, richtung: 12 })), null);
  assert.equal(FOTOEXIF.lies(mitNotizen(LEER, { lat: 95, lon: 11 })), null);
  const B = mitNotizen(LEER, { ...PARK, richtung: 12 });
  for (let i = 0; i < B.length; i += 7) assert.doesNotThrow(() => FOTOEXIF.lies(B.subarray(0, i)));
});
test('the block is found in every kind of file a phone writes', () => {
  const T = notizen({ ...PARK, richtung: 80 }),
    zahl = n => new Uint8Array([n >> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]),
    PNG = kette(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), zahl(T.length), utf('eXIf'), T, zahl(0)),
    WEBP = kette(utf('RIFF'), zahl(0), utf('WEBPVP8X'), new Uint8Array(14), utf('EXIF'), zahl(0), T),
    HEIC = kette(zahl(24), utf('ftypheic'), new Uint8Array(4000), zahl(6), utf('Exif\0\0'), T);
  for (const [was, B] of Object.entries({ PNG, WEBP, HEIC })) {
    const n = FOTOEXIF.lies(B);
    assert.ok(n, was);
    nah(n.lat, PARK.lat, 1e-7, was);
    assert.equal(n.richtung, 80, was);
  }
});
test('the diary reads time and lens of the same file as before', () => {
  const b = GGTBREIN.bilddaten(mitNotizen(LEER, { ...PARK, zeit: '2027:05:09 10:42:31', b35: 26, w: 4032, h: 3024 }));
  assert.deepEqual([b.tag, b.zeit, b.von, b.b35, b.mass], ['2027-05-09', '10:42', 'aufnahme', 26, [4032, 3024]]);
});

// ---------------- the camera in the garden ----------------
const paket = n =>
    GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  HANG = paket('hang'),
  hoehe = GRUND.hoehe(HANG),
  von = (x, y, o = {}) => {
    const [lon, lat] = GRUNDGEO.grad(HANG.ort, x, y);
    return FOTOLAGE.start({ lat, lon, ...o }, { paket: HANG, hoehe, fov: 52 });
  };

test("the camera stands where the photo was taken, at the height of one's eyes, and looks the same way", () => {
  const r = von(-6, -20, { richtung: 15, genau: 4 }),
    k = r.kam;
  nah(k.x, -6, 0.01);
  nah(k.y, -20, 0.01);
  nah(k.z, hoehe(-6, -20) + 1.6, 1e-6);
  assert.deepEqual([k.yaw, k.fov, k.roll, r.blick, r.genau], [15, 52, 0, true, 4]);
});
test('a reading of the magnetic needle is turned to true north, by the few degrees it is off in Germany', () => {
  const d = von(-6, -20, { richtung: 15, magnetisch: true }).kam.yaw - 15;
  assert.ok(d > 2 && d < 6.5, String(d));
  assert.ok(FOTOLAGE.abweichung(14.9) > FOTOLAGE.abweichung(6.1));
});
test('without a direction it looks into the garden, and says that it only guesses', () => {
  const r = von(4, -45),
    [mx, my] = ortVon(HANG).mitte,
    soll = (Math.atan2(mx - r.kam.x, my - r.kam.y) * 180) / Math.PI;
  assert.equal(r.blick, false);
  nah(((r.kam.yaw - soll + 540) % 360) - 180, 0, 0.5);
  assert.equal(r.genau, FOTOLAGE.UNGEFAEHR);
});
test('the place a few metres off inside a house is put before its wall: from in there nothing of the garden would be seen', () => {
  const H = HANG.bestand.find(d => d.typ === 'haus').grundriss,
    m = H.reduce((s, q) => [s[0] + q[0] / H.length, s[1] + q[1] / H.length], [0, 0]),
    { kam: k } = von(...m),
    d = Math.min(
      ...H.map((a, i) => {
        const b = H[(i + 1) % H.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          t = Math.max(0, Math.min(1, ((k.x - a[0]) * (b[0] - a[0]) + (k.y - a[1]) * (b[1] - a[1])) / l / l));
        return Math.hypot(k.x - a[0] - t * (b[0] - a[0]), k.y - a[1] - t * (b[1] - a[1]));
      })
    );
  nah(d, 0.8, 0.05, 'vor der Wand');
});
test('a photo from somewhere else does not move the camera: only how far away it was is said', () => {
  assert.equal(von(900, 1200).kam, null);
  nah(von(900, 1200).fern, 1480, 60);
  assert.equal(von(-6, -20).fern, 0);
  assert.ok(von(4, -60).kam && von(4, -60).fern > 25, 'from the street');
});
test('how far the place may still be off: as much as the phone says, and free with four spots', () => {
  assert.equal(FOTOLAGE.spiel(5, 2).lage, 5);
  assert.equal(FOTOLAGE.spiel(0.4, 2).lage, 1.5);
  assert.equal(FOTOLAGE.spiel(60, 3).lage, 15);
  assert.equal(FOTOLAGE.spiel(5, 4).lage, 8);
});
test("on a slope the height of one's eyes goes with the ground: the camera is found although the phone was five metres off, up or down the hill", () => {
  // (a slope of one in five that rises to the north)
  const hang = (x, y) => y * 0.2,
    wahr = { x: 3, y: -14, z: hang(3, -14) + 1.6, yaw: 8, pitch: 3, roll: 0, fov: 52 },
    punkte = [[-4, 2, 0.4], [6, 3, 6.4], [1, 4, 0.8]], // prettier-ignore
    paare = punkte.map(p => {
      const b = GGTBKAM.bild(wahr, 4 / 3, p);
      return { u: b[0], v: b[1], p };
    });
  for (const [dx, dy] of [
    [0, 4.5],
    [2, -4.5],
    [-4, 1],
  ]) {
    // prettier-ignore
    const x = wahr.x + dx,
      y = wahr.y + dy,
      k0 = { ...wahr, x, y, z: hang(x, y) + 1.6, yaw: 20, pitch: -2 },
      E = FOTOLAGE.loese(paare, k0, { a: 4 / 3, fovSicher: true, genau: 6, hoehe: hang });
    nah(Math.hypot(E.k.x - wahr.x, E.k.y - wahr.y), 0, 0.3, `${dx}, ${dy}:`);
    nah(E.k.z, hang(E.k.x, E.k.y) + 1.6, 0.15);
    assert.equal(E.guete, 'gut');
    nah(E.weg, Math.hypot(dx, dy), 0.35, 'how far from where the phone said');
  }
});
