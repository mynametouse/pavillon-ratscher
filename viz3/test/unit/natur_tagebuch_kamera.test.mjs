// natur-tagebuch: the camera of a photo from pairs of points (gg/gg_tagebuch_kamera.js) – found from two, three, many pairs, from a place and
// an angle that are only roughly known, with an unsure hand and with one wrong click
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GGTBKAM as K } from '../../src/gg/gg_tagebuch_kamera.js';

// a repeatable dice
function wuerfel(s) {
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const nah = (a, b, e, was = '') => assert.ok(Math.abs(a - b) <= e, `${was} ${a} ~ ${b} (±${e})`);
const A43 = 4 / 3;
const WAHR = { x: 3.2, y: -12.4, z: 1.62, yaw: 318, pitch: -4, roll: 0.6, fov: 53 };
// a house, a post, a shed: things as they stand in a garden, 6 to 20 m ahead
const DINGE = (() => {
  const L = [];
  const f = K.achsen({ ...WAHR, pitch: 0, roll: 0 });
  for (const [vor, seit, hoch] of [
    [9, -3.1, 2.9],
    [9.6, 2.4, 0.1],
    [14, -5, 3.4],
    [12, 4.1, 2.2],
    [7, 0.6, 1.1],
    [18, 1.5, 4.8],
  ])
    L.push([WAHR.x + f.f[0] * vor + f.r[0] * seit, WAHR.y + f.f[1] * vor + f.r[1] * seit, hoch]);
  return L;
})();
const paar = (P, k = WAHR, a = A43, zitter = 0, w = () => 0.5) => {
  const b = K.bild(k, a, P);
  assert.ok(b[2] > 0);
  return { u: b[0] + ((w() - 0.5) * 2 * zitter) / a, v: b[1] + (w() - 0.5) * 2 * zitter, p: P };
};
// what one sees matters more than the numbers: how far other things lie from where the photo has them (photo heights)
const versatz = (k, a = A43) =>
  Math.max(
    ...DINGE.map(P => {
      const s = K.bild(WAHR, a, P),
        i = K.bild(k, a, P);
      return i[2] > 0 ? Math.hypot((s[0] - i[0]) * a, s[1] - i[1]) : 9;
    })
  );

test('a point and the ray through its picture', () => {
  for (const P of DINGE) {
    const b = K.bild(WAHR, A43, P),
      d = K.strahl(WAHR, A43, b[0], b[1]),
      w = [P[0] - WAHR.x, P[1] - WAHR.y, P[2] - WAHR.z],
      L = Math.hypot(...w);
    w.forEach((v, i) => nah(v / L, d[i], 1e-9));
  }
  // north, level: the middle of the picture is straight ahead, what lies east is right, what is high is above
  const k = { x: 0, y: 0, z: 1.6, yaw: 0, pitch: 0, roll: 0, fov: 60 };
  assert.deepEqual(
    K.bild(k, 1.5, [0, 10, 1.6]).map(v => +v.toFixed(9)),
    [0.5, 0.5, 10]
  );
  assert.ok(K.bild(k, 1.5, [2, 10, 1.6])[0] > 0.5);
  assert.ok(K.bild(k, 1.5, [0, 10, 3])[1] < 0.5);
  assert.ok(K.bild(k, 1.5, [0, -10, 1.6])[2] < 0);
  // roll: the camera's right side up – a level line falls to the right in the picture
  const r = { ...k, roll: 5 };
  assert.ok(K.bild(r, 1.5, [3, 10, 1.6])[1] > K.bild(r, 1.5, [-3, 10, 1.6])[1]);
});

test('focal length as with 35 mm film → angle over the height; a photo in the middle of a higher picture', () => {
  nah(K.fov35(26, 4 / 3), 53.1, 0.3);
  nah(K.fov35(26, 3 / 4), 67.3, 0.4);
  nah(K.fov35(50, 1.5), 27, 0.1);
  assert.equal(K.fov35(0, 1.5), null);
  nah(K.leinwand(50, 500, 500), 50, 1e-9);
  assert.ok(K.leinwand(50, 500, 750) > 50);
});

test('one pair turns the view only: the spot lies where it belongs', () => {
  const k0 = { ...WAHR, yaw: 200, pitch: 20, roll: 0 },
    m = paar(DINGE[0], { ...WAHR, roll: 0 }),
    r = K.loese([m], k0, { a: A43 });
  nah(r.rms, 0, 1e-6);
  nah(K.wrap(r.k.yaw - WAHR.yaw), 0, 1e-5);
  nah(r.k.pitch, WAHR.pitch, 1e-5);
  assert.equal(r.k.x, k0.x);
});

test('two pairs from the right place: heading, tilt, turn and angle of view', () => {
  // the photo says nothing about its lens: the usual one of a phone is assumed (67°), the view is anywhere
  for (const fov of [44, 53, 62]) {
    const w = { ...WAHR, fov },
      r = K.loese([paar(DINGE[0], w), paar(DINGE[3], w)], { ...w, yaw: 10, pitch: 5, roll: 0, fov: 53 }, { a: A43 });
    assert.ok(r.rms < 0.003, 'rms ' + r.rms);
    assert.ok(r.weg < 0.9, 'weg ' + r.weg);
    nah(K.wrap(r.k.yaw - w.yaw), 0, 3);
    nah(r.k.fov, fov, 4.5);
    assert.equal(r.guete, 'gut');
  }
});

test('two pairs, a metre beside the place, the lens known: everything else lies within a hand', () => {
  const w = wuerfel(5);
  for (let i = 0; i < 12; i++) {
    const weg = 1.1,
      an = w() * 6.283,
      k0 = {
        ...WAHR,
        x: WAHR.x + weg * Math.cos(an),
        y: WAHR.y + weg * Math.sin(an),
        z: WAHR.z + (w() - 0.5) * 0.2,
        yaw: WAHR.yaw + (w() - 0.5) * 60,
        pitch: 0,
        roll: 0,
      },
      r = K.loese([paar(DINGE[0], WAHR, A43, 0.002, w), paar(DINGE[1], WAHR, A43, 0.002, w)], k0, {
        a: A43,
        fovSicher: true,
      });
    assert.ok(r.rms < 0.004, 'rms ' + r.rms);
    assert.ok(versatz(r.k) < 0.07, i + ': ' + versatz(r.k));
  }
});

test('four and six pairs find the place itself, from ten metres away and with an unsure hand', () => {
  const w = wuerfel(11);
  for (const n of [4, 6])
    for (let i = 0; i < 6; i++) {
      const an = w() * 6.283,
        r0 = 3 + w() * 5,
        k0 = {
          x: WAHR.x + r0 * Math.cos(an),
          y: WAHR.y + r0 * Math.sin(an),
          z: 1.6,
          yaw: w() * 360,
          pitch: 0,
          roll: 0,
          fov: 60,
        },
        r = K.loese(
          DINGE.slice(0, n).map(P => paar(P, WAHR, A43, 0.0015, w)),
          k0,
          { a: A43 }
        );
      assert.ok(r.rms < 0.004, `n ${n} rms ${r.rms}`);
      assert.ok(
        Math.hypot(r.k.x - WAHR.x, r.k.y - WAHR.y) < 0.9,
        `n ${n}: ${Math.hypot(r.k.x - WAHR.x, r.k.y - WAHR.y)}`
      );
      assert.ok(versatz(r.k) < 0.02, `n ${n}: ${versatz(r.k)}`);
    }
});

test('exact pairs give the exact camera', () => {
  const r = K.loese(
    DINGE.map(P => paar(P)),
    { ...WAHR, x: WAHR.x + 1, y: WAHR.y - 1, yaw: 300, pitch: 0, roll: 0, fov: 60 },
    { a: A43, spiel: { lage: 1e4, hoehe: 1e4, roll: 1e4, weite: 1e4 } }
  );
  for (const [q, e] of [
    ['x', 1e-3],
    ['y', 1e-3],
    ['z', 1e-3],
    ['pitch', 1e-2],
    ['roll', 1e-2],
    ['fov', 1e-2],
  ])
    nah(r.k[q], WAHR[q], e, q);
  nah(K.wrap(r.k.yaw - WAHR.yaw), 0, 1e-2);
});

test('one wrong click among five: named, and the others are not bent by it', () => {
  const L = DINGE.slice(0, 5).map(P => paar(P));
  L[2] = { ...L[2], u: L[2].u + 0.16, v: L[2].v + 0.1 };
  const r = K.loese(L, { ...WAHR, x: WAHR.x + 0.8, roll: 0, fov: 58 }, { a: A43 });
  assert.equal(r.zweifel, 2);
  assert.notEqual(r.guete, 'gut');
  const s = K.loese(
    L.filter((_, i) => i !== 2),
    { ...WAHR, x: WAHR.x + 0.8, roll: 0, fov: 58 },
    { a: A43 }
  );
  assert.equal(s.zweifel, -1);
  assert.equal(s.guete, 'gut');
});

test('what makes no sense is said, never thrown', () => {
  assert.equal(K.loese([], WAHR), null);
  assert.equal(K.loese([{ u: 0.5, v: NaN, p: [0, 0, 0] }], WAHR), null);
  const eng = [paar(DINGE[0]), { ...paar(DINGE[0]), u: paar(DINGE[0]).u + 0.01 }];
  assert.equal(K.loese(eng, WAHR, { a: A43 }).guete, 'schlecht'); // two spots on top of each other
  // the same two things, left and right mixed up
  const m = [paar(DINGE[0]), paar(DINGE[3])],
    v = [
      { ...m[0], p: m[1].p },
      { ...m[1], p: m[0].p },
    ],
    r = K.loese(v, { ...WAHR, roll: 0 }, { a: A43 });
  assert.equal(r.guete, 'schlecht');
  assert.ok(Object.values(r.k).every(Number.isFinite));
  // a point behind one's back
  const h = [{ u: 0.4, v: 0.5, p: [WAHR.x + 5, WAHR.y - 9, 1] }, paar(DINGE[0])];
  assert.ok(Object.values(K.loese(h, WAHR, { a: A43 }).k).every(Number.isFinite));
});

test('one photo over the other: turned at the same place exactly, a step aside for what stands at that distance', () => {
  const B = { ...WAHR, yaw: WAHR.yaw + 6, pitch: -1, roll: -2, fov: 60 },
    H = K.abbildung(WAHR, A43, B, 1.5, 11);
  for (const P of DINGE) {
    const s = K.bild(WAHR, A43, P),
      b = K.bild(B, 1.5, P),
      q = K.durch(H, b[0] * 1.5, b[1]);
    nah(q[0], s[0] * A43, 1e-9);
    nah(q[1], s[1], 1e-9);
  }
  const C = { ...B, x: B.x + 0.5, y: B.y - 0.3 },
    f = K.achsen(WAHR),
    tiefe = 11,
    P = [0, 1, 2].map(i => [WAHR.x, WAHR.y, WAHR.z][i] + f.f[i] * tiefe + f.r[i] * 2 + f.u[i] * 0.7),
    G = K.abbildung(WAHR, A43, C, 1.5, tiefe),
    b = K.bild(C, 1.5, P),
    s = K.bild(WAHR, A43, P),
    q = K.durch(G, b[0] * 1.5, b[1]);
  nah(q[0], s[0] * A43, 1e-9);
  nah(q[1], s[1], 1e-9);
  // as CSS: the identity when both are one
  const m = K.css(K.abbildung(WAHR, A43, WAHR, A43), 500)
    .match(/[-\d.e]+/g)
    .slice(1)
    .map(Number);
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1].forEach((v, i) => nah(m[i], v, 1e-6));
});

test('two photos from the same spot', () => {
  assert.equal(K.gleicherOrt(WAHR, { ...WAHR, x: WAHR.x + 1, yaw: WAHR.yaw + 20 }), true);
  assert.equal(K.gleicherOrt(WAHR, { ...WAHR, x: WAHR.x + 4 }), false);
  assert.equal(K.gleicherOrt({ ...WAHR, yaw: 350 }, { ...WAHR, yaw: 10 }), true);
  assert.equal(K.gleicherOrt(WAHR, { ...WAHR, yaw: WAHR.yaw + 90 }), false);
  assert.equal(K.ok(WAHR), true);
  assert.equal(K.ok({ ...WAHR, fov: 300 }), false);
  assert.equal(K.ok(null), false);
});

test('photos a few degrees past each other: a level camera amid them, as close as every one of them fills the picture', () => {
  const L = [
      { x: 0, y: 0, z: 1.6, yaw: 358, pitch: -3, roll: 0.8, fov: 52 },
      { x: 0.35, y: 0.05, z: 1.65, yaw: 3, pitch: -4, roll: -0.5, fov: 52 },
      { x: -0.2, y: 0.1, z: 1.55, yaw: 1, pitch: -2, roll: 0, fov: 50 },
    ],
    a = 4 / 3,
    F = L.map(kam => ({ kam, a })),
    m = K.mitte(L);
  assert.ok(Math.abs(K.wrap(m.yaw - 0.667)) < 0.01, 'across north: ' + m.yaw);
  assert.equal(m.roll, 0);
  assert.ok(m.fov > 50 && m.fov < 52 && Math.abs(m.pitch + 3) < 1e-9);
  const c = K.gemeinsam(m, a, F, 12);
  assert.ok(c > 0.8 && c < 0.97, 'share ' + c);
  // from closer every corner lies on every photo; a little less close, and one of them ends inside
  const drauf = s => {
    const nah = { ...m, fov: K.fovVon(K.T(m.fov) * s) };
    return F.every(q => {
      const I = K.umkehr(K.abbildung(nah, a, q.kam, a, 12));
      return [
        [0, 0],
        [a, 0],
        [a, 1],
        [0, 1],
      ].every(([x, y]) => {
        const p = K.durch(I, x, y);
        return p[2] > 0 && p[0] > -1e-5 && p[0] < a + 1e-5 && p[1] > -1e-5 && p[1] < 1 + 1e-5;
      });
    });
  };
  assert.ok(drauf(c));
  assert.ok(!drauf(c * 1.02));
  // one photo alone: all of it, nothing cut
  assert.ok(K.gemeinsam(L[1], a, [F[1]], 12) > 0.99999);
  // looking elsewhere altogether, or upright beside lying: nothing is cut then either
  assert.equal(K.gemeinsam(m, a, [F[0], { kam: { ...L[0], yaw: 40 }, a }], 12), 1);
  assert.equal(K.gemeinsam(L[0], a, [F[0], { kam: L[0], a: 0.5 }], 12), 1);
});

test('the matrix the other way round leads back to the same spot', () => {
  const A = { x: 0, y: 0, z: 1.6, yaw: 20, pitch: -4, roll: 1, fov: 55 },
    B = { x: 0.5, y: 0.3, z: 1.7, yaw: 26, pitch: -1, roll: -2, fov: 48 },
    M = K.abbildung(A, 1.5, B, 4 / 3, 9),
    I = K.umkehr(M);
  for (const [x, y] of [
    [0, 0],
    [1.2, 0.3],
    [0.7, 0.9],
  ]) {
    const p = K.durch(M, x, y),
      q = K.durch(I, p[0], p[1]);
    assert.ok(Math.hypot(q[0] - x, q[1] - y) < 1e-9);
  }
  assert.equal(
    K.umkehr([
      [1, 2, 3],
      [2, 4, 6],
      [0, 0, 1],
    ]),
    null
  );
});
