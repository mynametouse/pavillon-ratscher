// A thing of a picture as a body in three dimensions (src/grund/ideen/raum_*.js): reckoned scenes instead of photographs. A camera stands 1.5 m above a lawn and looks at a box, a round
// tub, a bench of slats, a shelter; what it sees and how far away it is, is known to the pixel, so the outline and the body can be compared with the truth.
//   node --test viz3/test/unit/planer_raum.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { RAUMSCHNITT } from '../../src/grund/ideen/raum_schnitt.js';
import { RAUMLAGE } from '../../src/grund/ideen/raum_lage.js';
import { RAUMUMRISS } from '../../src/grund/ideen/raum_umriss.js';
import { RAUMKOERPER } from '../../src/grund/ideen/raum_koerper.js';
import { RAUMRUNDE } from '../../src/grund/ideen/raum_runde.js';
import { RAUMART } from '../../src/grund/ideen/raum_art.js';
import { RAUMHEIL } from '../../src/grund/ideen/raum_heil.js';

const { sin, cos, tan, abs, max, min, sqrt, hypot, PI, floor } = Math,
  N = 518; // the depth network's own grid

// ---------------- a scene ----------------
// things: { art: 'kiste', x, z, b, h, t, y = 0, um = 0, farbe } (x, z: the middle on the ground) or { art: 'walze', x, z, r, h, y, farbe }; n: which thing it belongs to
function szene(dinge, { b = 480, h = 360, hoch = 1.5, neig = 0.2, stuetze = 3, mal = 40, wand = 14 } = {}) {
  const f = (0.5 * max(b, h)) / tan((RAUMKOERPER.FELD * PI) / 360),
    [sp, cp] = [sin(neig), cos(neig)];
  // → how far along the line of sight, whose, and which way the surface looks
  function strahl(px, py) {
    const u = (px - b / 2) / f,
      v = (py - h / 2) / f,
      R = [u, -v * cp - sp, cp - v * sp];
    let t = Infinity,
      wer = -2,
      nr = [0, 0, 0],
      farbe = [150, 180, 215];
    const nimm = (k, w, q, c) => k > 0.05 && k < t && ((t = k), (wer = w), (nr = q), (farbe = c));
    if (R[1] < 0) nimm(-hoch / R[1], -1, [0, 1, 0], [92, 128, 58]);
    if (R[2] > 0 && hoch + (R[1] * wand) / R[2] < 3) nimm(wand / R[2], -1, [0, 0, -1], [46, 74, 40]); // a hedge far behind
    for (const [i, d] of dinge.entries()) {
      const y0 = d.y || 0,
        w = d.n ?? i;
      if (d.art === 'walze') {
        const a = R[0] ** 2 + R[2] ** 2,
          p = -d.x * R[0] - d.z * R[2],
          q = d.x ** 2 + d.z ** 2 - d.r ** 2,
          D = p * p - a * q;
        if (D > 0) {
          const k = (-p - sqrt(D)) / a,
            y = hoch + k * R[1];
          if (y >= y0 && y <= y0 + d.h) nimm(k, w, [(k * R[0] - d.x) / d.r, 0, (k * R[2] - d.z) / d.r], d.farbe);
        }
        const k = (y0 + d.h - hoch) / R[1];
        if (hypot(k * R[0] - d.x, k * R[2] - d.z) <= d.r) nimm(k, w, [0, 1, 0], d.farbe);
        continue;
      }
      // a box, turned by um: the ray in its own axes, slab by slab
      const [s, c] = [sin(d.um || 0), cos(d.um || 0)],
        O = [-d.x * c + d.z * s, hoch - y0, -d.x * s - d.z * c],
        Q = [R[0] * c - R[2] * s, R[1], R[0] * s + R[2] * c],
        lo = [-d.b / 2, 0, -d.t / 2],
        hi = [d.b / 2, d.h, d.t / 2];
      let an = -Infinity,
        aus = Infinity,
        ax = 0;
      for (let k = 0; k < 3; k++) {
        const p = (lo[k] - O[k]) / Q[k],
          q = (hi[k] - O[k]) / Q[k];
        if (min(p, q) > an) [an, ax] = [min(p, q), k];
        aus = min(aus, max(p, q));
      }
      if (an < aus) {
        const m = [0, 0, 0];
        m[ax] = -Math.sign(Q[ax]);
        nimm(an, w, [m[0] * c + m[2] * s, m[1], -m[0] * s + m[2] * c], d.farbe);
      }
    }
    return { t, wer, nr, farbe };
  }
  const px = new Uint8ClampedArray(b * h * 4),
    wer = new Int8Array(b * h),
    d = new Float32Array(N * N),
    zufall = RAUMLAGE.keim(3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < b; x++) {
      const q = strahl(x + 0.5, y + 0.5),
        // light from the upper left, and the grain every photograph has
        l =
          0.72 +
          0.3 * max(0, -0.45 * q.nr[0] + 0.75 * q.nr[1] - 0.48 * q.nr[2]) +
          (q.wer === -1 ? 0.16 : 0.05) * (zufall() - 0.5),
        i = y * b + x;
      wer[i] = q.wer;
      for (let k = 0; k < 3; k++) px[i * 4 + k] = q.farbe[k] * l;
      px[i * 4 + 3] = 255;
    }
  // what the network answers: nearness, up to a scale and a shift nobody knows
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const t = strahl(((x + 0.5) / N) * b, ((y + 0.5) / N) * h).t;
      d[y * N + x] = (t < Infinity ? mal / t : 0) + stuetze;
    }
  return { px, b, h, d, N, wer };
}
// everything up to the outline of thing `nr`, tapped in the middle of what one sees of it (or at tipp)
function sieh(S, nr = 0, tipp = null, maske = null) {
  const L = RAUMLAGE.lage(S),
    B = RAUMLAGE.boden(L),
    E = RAUMLAGE.hoehen(L, B),
    W = L.W,
    wahr = Uint8Array.from({ length: W * L.H }, (_, i) => +(S.wer[floor((((i / W) | 0) + 0.5) * (S.h / L.H)) * S.b + floor(((i % W) + 0.5) * (S.b / W))] === nr)); // prettier-ignore
  let p = tipp;
  if (!p) {
    let [sx, sy, k] = [0, 0, 0];
    wahr.forEach((w, i) => w && ((sx += i % W), (sy += (i / W) | 0), k++));
    p = [(sx / k + 0.5) / W, (sy / k + 0.5) / L.H];
  }
  const U = RAUMUMRISS.finde(L, E, B, [p], maske);
  return { L, B, E, W, H: L.H, wahr, R: U && U.R, px: S.px, b: S.b, h: S.h };
}
const deckt = ({ wahr, R }) => {
  let [beide, eins] = [0, 0];
  wahr.forEach((w, i) => ((beide += w & R[i]), (eins += w | R[i])));
  return beide / eins;
};
const koerper = (Q, o) => {
  const K = RAUMKOERPER.koerper(Q, o);
  return K && { ...K, tex: K.bild };
};
// what has to hold for every body, whatever it shows
function heil(K, hoehe, was) {
  assert.ok(K.idx.length >= 300 && K.idx.length % 3 === 0, was + ': it has triangles');
  const n = K.pos.length / 3;
  assert.equal(K.nor.length, n * 3, was);
  assert.equal(K.uv.length, n * 2, was);
  assert.ok([...K.pos, ...K.nor, ...K.uv, ...K.mass].every(Number.isFinite), was + ': no NaN');
  assert.ok(
    K.idx.every(i => i >= 0 && i < n),
    was + ': every corner exists'
  );
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 1; i < K.pos.length; i += 3) [lo, hi] = [min(lo, K.pos[i]), max(hi, K.pos[i])];
  assert.ok(lo >= 0 && lo < 0.06 * hoehe, was + ': it stands on the ground, ' + lo);
  assert.ok(abs(hi - hoehe) < 0.05 * hoehe, was + ': as tall as it was asked for, ' + hi);
  assert.ok(
    K.uv.every(v => v >= 0 && v <= 1),
    was + ': the picture covers it'
  );
  assert.ok(K.nor.reduce((s, v) => s + v * v, 0) / n > 0.9, was + ': it has normals');
  const { b, h, px } = K.bild;
  assert.equal(px.length, b * h * 4, was + ': its picture is whole');
}
const nah = (ist, soll, anteil, was) =>
  assert.ok(abs(ist - soll) <= anteil * soll, `${was}: ${ist.toFixed(3)} instead of ${soll}`);

const HOLZ = [168, 112, 66],
  BLAU = [52, 96, 160],
  TON = [188, 96, 62],
  KISTE = { art: 'kiste', x: 0, z: 4, b: 1.4, h: 1, t: 0.8, farbe: BLAU },
  KUEBEL = { art: 'walze', x: 0.1, z: 3.6, r: 0.45, h: 0.8, farbe: TON };
// a bench: four legs, three slats to sit on, two to lean on
const BANK = (x, z) =>
  [
    ...[-0.7, 0.7].flatMap(u => [-0.2, 0.2].map(v => ({ x: x + u, z: z + v, b: 0.08, h: 0.42, t: 0.08 }))),
    ...[-0.18, 0, 0.18].map(v => ({ x, z: z + v, y: 0.42, b: 1.6, h: 0.05, t: 0.15 })),
    ...[-0.7, 0.7].map(u => ({ x: x + u, z: z + 0.27, y: 0.42, b: 0.08, h: 0.48, t: 0.06 })),
    ...[0.58, 0.78].map(y => ({ x, z: z + 0.24, y, b: 1.6, h: 0.12, t: 0.04 })),
  ].map(d => ({ art: 'kiste', n: 0, farbe: HOLZ, ...d }));

// ---------------- the cheapest cut ----------------
test('RAUMSCHNITT: no other outline is cheaper (every one of them tried, on small grids)', () => {
  const zufall = RAUMLAGE.keim(11);
  for (let lauf = 0; lauf < 60; lauf++) {
    const W = 2 + (lauf % 3),
      H = 5 - (lauf % 3),
      n = W * H,
      q = Float32Array.from({ length: n }, () => (zufall() < 0.3 ? 0 : (zufall() - 0.5) * 2)),
      w = Float32Array.from({ length: n * 2 }, () => zufall() * (lauf % 2 ? 0.3 : 1.2)),
      preis = T => {
        let s = 0;
        for (let i = 0; i < n; i++) {
          s += T(i) ? max(0, -q[i]) : max(0, q[i]);
          if (i % W < W - 1 && T(i) !== T(i + 1)) s += w[i * 2];
          if (i + W < n && T(i) !== T(i + W)) s += w[i * 2 + 1];
        }
        return s;
      };
    let best = Infinity;
    for (let m = 0; m < 1 << n; m++)
      best = min(
        best,
        preis(i => (m >> i) & 1)
      );
    const S = RAUMSCHNITT.schneide(W, H, q, w);
    assert.equal(S.length, n);
    assert.ok(preis(i => S[i]) <= best + 1e-4, `${W} × ${H}, run ${lauf}: ${preis(i => S[i])} instead of ${best}`);
  }
});
test('RAUMSCHNITT: nothing speaks for it, nothing is cut out; everything does, everything is', () => {
  const w = new Float32Array(200).fill(0.5);
  assert.ok(RAUMSCHNITT.schneide(10, 10, new Float32Array(100).fill(-1), w).every(v => !v));
  assert.ok(RAUMSCHNITT.schneide(10, 10, new Float32Array(100).fill(1), w).every(v => v === 1));
});

// ---------------- the ground ----------------
test('RAUMLAGE: the ground is found, whatever scale and shift the network answers in', () => {
  for (const [mal, stuetze] of [
    [40, 0],
    [40, 3],
    [7, 0.5],
    [300, 30],
  ]) {
    // prettier-ignore
    const Q = sieh(szene([KISTE], { mal, stuetze })),
      { L, B, E, W } = Q;
    assert.ok(B, `scale ${mal}, shift ${stuetze}: there is a ground`);
    // points of the lawn are on it, those of the box are not
    let [rasen, gut, oben, hoch] = [0, 0, 0, 0];
    for (let i = 0; i < E.length; i++) {
      const wer = Q.wahr[i],
        y = (i / W) | 0;
      if (!wer && y > L.H * 0.72) {
        rasen++;
        if (abs(E[i]) < 0.035) gut++;
      }
      if (wer) {
        oben++;
        if (E[i] > 0.035) hoch++;
      }
    }
    assert.ok(gut > 0.95 * rasen, `scale ${mal}, shift ${stuetze}: ${gut} of ${rasen} points of the lawn lie on it`);
    assert.ok(
      hoch > 0.85 * oben,
      `scale ${mal}, shift ${stuetze}: ${hoch} of ${oben} points of the box stand above it`
    );
  }
});
test('RAUMLAGE: a wall seen straight on is no ground, and heights without one are harmless', () => {
  const b = 300,
    h = 220,
    px = new Uint8ClampedArray(b * h * 4).fill(140),
    L = RAUMLAGE.lage({ px, b, h, d: new Float32Array(N * N).fill(12), N });
  assert.equal(RAUMLAGE.boden(L), null);
  assert.ok(RAUMLAGE.hoehen(L, null).every(v => v === 1));
  assert.ok(L.Z.every(Number.isFinite));
});
test('RAUMLAGE: the same picture gives the same answer every time', () => {
  const S = szene([KUEBEL]),
    [p, q] = [RAUMLAGE.boden(RAUMLAGE.lage(S)), RAUMLAGE.boden(RAUMLAGE.lage(S))];
  assert.deepEqual(p, q);
});

// ---------------- the outline ----------------
const UMRISSE = {
  'a box seen straight on': [[KISTE], {}],
  'a box seen from its corner': [[{ ...KISTE, um: 0.6 }], {}],
  'a round tub': [[KUEBEL], {}],
  'a tub before a box that is not meant': [[KUEBEL, { ...KISTE, z: 6.5, x: 0.9, farbe: HOLZ }], {}],
  'the same in an upright picture': [[KISTE], { b: 360, h: 480 }],
  'a box seen from high above': [[KISTE], { hoch: 3, neig: 0.6 }],
};
for (const [name, [dinge, o]] of Object.entries(UMRISSE))
  test('RAUMUMRISS: ' + name, () => {
    const Q = sieh(szene(dinge, o));
    assert.ok(Q.R, 'something was found');
    assert.ok(deckt(Q) > 0.9, `it covers ${(deckt(Q) * 100).toFixed(1)} % of the truth`);
  });
test('RAUMUMRISS: a bench of slats keeps its legs', () => {
  const S = szene(BANK(0, 3.4)),
    Q = sieh(S, 0, [0.5, 0.49]);
  assert.ok(Q.R);
  assert.ok(deckt(Q) > 0.8, `it covers ${(deckt(Q) * 100).toFixed(1)} % of the truth`);
  // the lowest tenth of it: the feet
  let unten = 0;
  Q.wahr.forEach((w, i) => w && (unten = max(unten, (i / Q.W) | 0)));
  let [fuss, da] = [0, 0];
  Q.wahr.forEach((w, i) => w && ((i / Q.W) | 0) > unten - 12 && (fuss++, (da += Q.R[i])));
  assert.ok(da > 0.5 * fuss, `${da} of ${fuss} points of its feet`);
});
test('RAUMUMRISS: a tap on the lawn finds no thing', () => {
  const Q = sieh(szene([KISTE]), 0, [0.08, 0.95]);
  assert.equal(Q.R, null);
});

// ---------------- the body ----------------
test('RAUMKOERPER: a box seen straight on is as broad as it is and as deep as such things are', () => {
  const Q = sieh(szene([KISTE], { stuetze: 0 })),
    K = koerper(Q, { hoehe: 1, hinten: 'kasten', tief: 0.6 });
  heil(K, 1, 'box');
  nah(K.mass[0], 1.4, 0.1, 'width');
  nah(K.mass[2], 0.6 * 1.4, 0.35, 'depth');
  assert.ok(abs(K.dreh) < 0.1, 'it stands square already: ' + K.dreh);
});
test('RAUMKOERPER: a box seen from its corner is turned square, with its own depth', () => {
  for (const um of [0.5, -0.7]) {
    const Q = sieh(szene([{ ...KISTE, um }], { stuetze: 0 })),
      K = koerper(Q, { hoehe: 1, hinten: 'gedreht' });
    heil(K, 1, 'box ' + um);
    // (which of its two sides comes to lie in front does not matter)
    const [w, t] = [max(K.mass[0], K.mass[2]), min(K.mass[0], K.mass[2])];
    nah(w, 1.4, 0.15, 'long side ' + um);
    nah(t, 0.8, 0.3, 'short side ' + um);
  }
});
test('RAUMKOERPER: a tub is round all about', () => {
  const Q = sieh(szene([KUEBEL], { stuetze: 0 })),
    K = koerper(Q, { hoehe: 0.8, hinten: 'gedreht' });
  heil(K, 0.8, 'tub');
  nah(K.mass[0], 0.9, 0.12, 'width');
  nah(K.mass[2], K.mass[0], 0.2, 'depth');
});
test('RAUMKOERPER: one looks through a bench', () => {
  const Q = sieh(szene(BANK(0, 3.4), { stuetze: 0 }), 0, [0.5, 0.49]),
    K = koerper(Q, { hoehe: 0.9, hinten: 'offen' });
  heil(K, 0.9, 'bench');
  nah(K.mass[0], 1.6, 0.12, 'width');
  const A = RAUMRUNDE.ansicht(K, 0, { kante: 200, oben: 0 });
  // under its seat there is air
  let luft = 0;
  for (let x = floor(A.b * 0.3); x < A.b * 0.7; x++) if (!A.px[(floor(A.h * 0.8) * A.b + x) * 4 + 3]) luft++;
  assert.ok(luft > 0.3 * A.b, 'air under the seat: ' + luft + ' of ' + A.b * 0.4);
});
test('RAUMKOERPER: every way to close what one does not see gives a whole body', () => {
  const Q = sieh(szene([{ ...KISTE, um: 0.4 }]));
  for (const hinten of ['offen', 'gedreht', 'figur', 'kasten', 'selbst']) for (const hoehe of [0.3, 2.4]) heil(koerper(Q, { hoehe, hinten, tief: 0.8 }), hoehe, hinten + ' ' + hoehe); // prettier-ignore
});
test('RAUMKOERPER: without a ground in the picture it stands all the same', () => {
  const Q = sieh(szene([KISTE])),
    K = koerper({ ...Q, B: null }, { hoehe: 1, hinten: 'gedreht' });
  heil(K, 1, 'no ground');
});

// ---------------- seen from any side ----------------
test('RAUMRUNDE: it is there from every side, as large as before, with clear air around it', () => {
  const Q = sieh(szene([{ ...KISTE, um: 0.5 }])),
    K = koerper(Q, { hoehe: 1, hinten: 'gedreht' }),
    G = [];
  for (let k = 0; k < 8; k++) {
    const A = RAUMRUNDE.ansicht(K, (k * PI) / 4, { kante: 160 });
    assert.ok(max(A.b, A.h) <= 162 && A.px.length === A.b * A.h * 4);
    let [voll, rand] = [0, 0];
    for (let i = 0; i < A.b * A.h; i++) {
      if (!A.px[i * 4 + 3]) continue;
      voll++;
      if (i % A.b === 0 || i % A.b === A.b - 1 || i < A.b || i >= A.b * (A.h - 1)) rand++;
    }
    assert.ok(voll > 0.2 * A.b * A.h, `side ${k}: ${voll} of ${A.b * A.h} points`);
    assert.equal(rand, 0, `side ${k}: nothing is cut off`);
    G.push(A.b + '×' + A.h);
  }
  assert.equal(new Set(G).size, 1, 'the same size at every angle: ' + G);
});
test('RAUMRUNDE: its front has the colour of the picture', () => {
  const Q = sieh(szene([KISTE])),
    A = RAUMRUNDE.ansicht(koerper(Q, { hoehe: 1, hinten: 'kasten' }), 0, { kante: 160 }),
    S = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < A.b * A.h; i++) if (A.px[i * 4 + 3]) (n++, [0, 1, 2].forEach(k => (S[k] += A.px[i * 4 + k])));
  const [r, g, b] = S.map(v => v / n);
  assert.ok(b > g && g > r, `blue as the box is: ${[r, g, b].map(Math.round)}`);
});

// ---------------- in one piece and on its feet ----------------
// boxes: [x, y, z (its foot's middle), w, h, d]
function klotz(...L) {
  const pos = [],
    idx = [];
  for (const [x, y, z, w, h, d] of L) {
    const o = pos.length / 3;
    for (let i = 0; i < 8; i++) pos.push(x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : 0), z + (i & 4 ? d : -d) / 2);
    for (const [a, b, c, e] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(o + a, o + b, o + c, o + a, o + c, o + e); // prettier-ignore
  }
  const hoehe = max(...L.map(q => q[1] + q[4]));
  return { pos: Float32Array.from(pos), nor: new Float32Array(pos.length), uv: new Float32Array((pos.length / 3) * 2), idx: Uint32Array.from(idx), mass: [1, hoehe, 1] }; // prettier-ignore
}
test('RAUMHEIL: what touches belongs together, whatever it is made of', () => {
  // (a table: four legs, a top two millimetres above them)
  const K = RAUMHEIL.heil(klotz([0, 0.7, 0, 1.4, 0.04, 0.8], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * 0.6, 0, b * 0.3, 0.06, 0.698, 0.06]))); // prettier-ignore
  assert.equal(K.eins, 1);
  assert.equal(K.weg, 0);
  assert.equal(K.idx.length, 5 * 36);
});
test('RAUMHEIL: splinters and scraps in the air go, and it stands on the ground again, as tall as it was to be', () => {
  const K = RAUMHEIL.heil({ ...klotz([0, 0.2, 0, 0.6, 1, 0.6], [1.1, 0, 0.2, 0.2, 0.02, 0.05], [0.9, 1.5, 0, 0.2, 0.2, 0.2]), mass: [1.5, 1.7, 0.6] }); // prettier-ignore
  assert.equal(K.eins, 1);
  assert.ok(K.weg > 0.02 && K.weg < 0.2, 'gone: ' + K.weg);
  assert.equal(K.pos.length / 3, 8, 'its points go with it');
  const y = [...K.pos].filter((_, i) => i % 3 === 1);
  assert.ok(abs(min(...y)) < 1e-6, 'foot');
  nah(max(...y), 1.7, 1e-5, 'top');
  nah(K.mass[0], 0.6 * 1.7, 1e-5, 'width grows with it');
  assert.ok(abs(min(...[...K.pos].filter((_, i) => i % 3 === 0)) + 0.51) < 1e-5, 'in the middle');
});
test('RAUMHEIL: three chairs in a row are not one piece', () => {
  const K = RAUMHEIL.heil(klotz([0, 0, 0, 0.6, 0.9, 0.6], [0.3, 0, 1.2, 0.6, 0.9, 0.6], [0.5, 0, 2.5, 0.6, 0.9, 0.6]));
  assert.ok(K.eins < 0.4, 'the largest: ' + K.eins);
  assert.equal(K.weg, 0);
  assert.equal(RAUMHEIL.stuecke(K.pos, K.idx).L.length, 3);
});
test('RAUMHEIL: nothing in, nothing out', () => {
  const K = RAUMHEIL.heil({ pos: new Float32Array(0), idx: new Uint32Array(0), mass: [1, 1, 1] });
  assert.equal(K.eins, 0);
});
test('RAUMKOERPER: what runs away from the foot of something round to one side stays behind', () => {
  // (a tub, and a low wall that touches it at the right)
  const Q = sieh(szene([{ art: 'walze', x: 0, z: 3, r: 0.4, h: 1, y: 0, farbe: [150, 90, 60] }, { art: 'kiste', x: 1.1, z: 3, b: 1.5, h: 0.1, t: 0.2, farbe: [150, 90, 60] }])), // prettier-ignore
    K = RAUMHEIL.heil(koerper(Q, { hoehe: 1, hinten: 'gedreht', form: 'rund' }));
  assert.equal(K.hinten, 'rund');
  assert.ok(K.mass[0] < 1.15, 'width ' + K.mass[0]);
});

// ---------------- what such things are like ----------------
test('RAUMART: what one looks through stays open, what grows is taken from the library first', () => {
  assert.equal(RAUMART.von('bank').hinten, 'offen');
  assert.equal(RAUMART.von('kuebel').hinten, 'gedreht');
  assert.equal(RAUMART.von('skulptur').hinten, 'figur');
  assert.equal(RAUMART.von('').hinten, 'selbst');
  assert.ok(RAUMART.von('kamin').tief > 0);
  assert.ok(RAUMART.zuerst('bank', 'sitzen'));
  assert.ok(!RAUMART.zuerst('rosen', 'pflanze'));
  assert.ok(!RAUMART.zuerst('teich', 'wasser'));
});
test('RAUMART: a building is known for one, also when its kind is not sure', () => {
  for (const c of ['gartenhaus', 'sauna', 'gewaechshaus', 'pavillon', 'wagen']) assert.ok(RAUMART.bau(c), c);
  for (const c of ['bank', 'grill', 'vogelhaus', 'rosen', '']) assert.ok(!RAUMART.bau(c), c);
  assert.ok(RAUMART.istBau([['sauna', 'bau', 0.8], ['bank', 'sitzen', 0.2]])); // prettier-ignore
  assert.ok(RAUMART.istBau([['holzlager', 'bau', 0.6], ['gartenhaus', 'bau', 0.5]])); // prettier-ignore
  assert.ok(!RAUMART.istBau([['bank', 'sitzen', 0.9], ['pavillon', 'bau', 0.4]])); // prettier-ignore
  assert.ok(!RAUMART.istBau([['ding', 'sonst', 0.2], ['pavillon', 'bau', 0.2]])); // prettier-ignore
  assert.ok(!RAUMART.istBau([]));
});
test('RAUMART: its measures say what it cannot be', () => {
  const Q = (...L) => L.map(([c, g, v]) => [c, g, v]),
    SESSEL = [0.9, 1, 0.8];
  // gravel does not stand there; a seat for one is no bench and no lounger, however sure the small model is
  assert.equal(RAUMART.name(Q(['kies', 'boden', 0.8], ['bank', 'sitzen', 0.5]), SESSEL), 'holzsessel');
  assert.equal(RAUMART.name(Q(['bank', 'sitzen', 0.82], ['schaukel', 'sitzen', 0.78]), SESSEL), 'holzsessel');
  assert.equal(RAUMART.name(Q(['liege', 'sitzen', 0.9]), SESSEL), 'holzsessel');
  assert.equal(RAUMART.name(Q(['ding', 'sonst', 0.2], ['bank', 'sitzen', 0.14]), SESSEL), 'holzsessel');
  // what it is surely stays
  assert.equal(RAUMART.name(Q(['strandkorb', 'sitzen', 0.9], ['bank', 'sitzen', 0.5]), SESSEL), 'strandkorb');
  assert.equal(RAUMART.name(Q(['bank', 'sitzen', 0.9]), [1.7, 1, 0.7]), 'bank');
  assert.equal(RAUMART.name(Q(['liege', 'sitzen', 0.9]), [0.9, 1, 2.3]), 'liege');
  assert.equal(RAUMART.name(Q(['brunnen', 'wasser', 0.9]), SESSEL), 'brunnen');
  assert.equal(RAUMART.name(Q(['kies', 'boden', 0.9]), SESSEL), '');
  assert.equal(RAUMART.name([], SESSEL), '');
  assert.ok(RAUMART.passt('kies', 'boden', [3, 0.1, 2]));
});
