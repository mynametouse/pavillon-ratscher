// ===================== natur-haus2 (23.12.2026): what an old tin garage collects in forty years – pure =====================
// Falko, 23.12.2026: today's garden with the old garage on the slab is where everybody begins – so it is furnished like a room one likes to be in. Each
// function builds one thing into a set (garden/details_haus2_netz.js): it stands on z = 0, or hangs from its nail at the origin with the wall towards −y
// (said at the function). No brands, no writing one could read. Placed by garden/details_haus2.js garageDinge.
import { lin, mische, rausch, TAU } from './details_haus2_netz.js';
const L = (a, b, t) => mische(lin(a), lin(b), Math.max(0, Math.min(1, t)));
const DEG = Math.PI / 180,
  EISEN = 0x4a4540,
  ZINK = 0x9aa1a4,
  DRAHT = 0x8c8f90,
  GUMMI = 0x1c1c1e,
  ESCHE = 0xc49b66;
const zink = (x, y, z) => L(0x868e92, 0xb4babc, rausch(x * 34 + 4, y * 34 + z * 21) * 1.1);
const ringP = (n, r, z) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, z]);
const nagel = S => S.rund([0, -0.02, 0], [0, 0.05, 0.01], 0.0028, 0.0028, EISEN, { k: 'b', seg: 6 });
// ---------------- on nails ----------------
// the soil sieve: a hoop of bent ash with wire mesh; the nail goes through under its rim
export function erdsieb(S, r = 0.205) {
  nagel(S);
  S.an({ y: 0.006, z: -r + 0.012, kipp: -90 }, () => {
    S.drehe(
      [
        [r - 0.004, 0],
        [r + 0.003, 0],
        [r + 0.003, 0.088],
        [r - 0.004, 0.088],
        [r - 0.004, 0],
      ],
      (x, y, z) => L(ESCHE, 0x8a673f, rausch(Math.atan2(y, x) * 9, z * 30) * 0.9),
      { seg: 36, j: 0.02 }
    );
    S.drehe(
      [
        [r + 0.003, 0.004],
        [r + 0.0065, 0.004],
        [r + 0.0065, 0.026],
        [r + 0.003, 0.026],
      ],
      0x9a7547,
      { seg: 36 }
    );
    // the mesh, a hand's breadth of it mended with other wire
    const n = 19;
    for (let i = 1; i < n; i++) {
      const a = -r + (2 * r * i) / n,
        l = Math.sqrt(Math.max(0, r * r - a * a)) - 0.003;
      S.stab([a, -l, 0.022], [a, l, 0.022], 0.0013, 0.0013, 0x7d8386, { k: 'b' });
      S.stab([-l, a, 0.0233], [l, a, 0.0233], 0.0013, 0.0013, 0x7d8386, { k: 'b' });
    }
  });
}
// loppers for the fruit trees, hung over a nail in the crotch of their handles, the jaws up
export function astschere(S, l = 0.52) {
  S.rund([0, -0.02, -0.012], [0, 0.045, -0.002], 0.003, 0.003, EISEN, { k: 'b', seg: 6 });
  for (const s of [-1, 1]) {
    S.rund([s * 0.006, 0.022 + s * 0.004, 0.012], [s * 0.055, 0.02, -l * 0.62], 0.0085, 0.0095, 0x8a2f26, {
      k: 'g',
      seg: 9,
    });
    S.rund([s * 0.055, 0.02, -l * 0.62], [s * 0.068, 0.02, -l], 0.0125, 0.0135, GUMMI, { k: 'g', seg: 10 });
  }
  S.rund([0, 0.008, 0.02], [0, 0.034, 0.02], 0.012, 0.011, ZINK, { k: 'b', seg: 12 });
  S.an({ y: 0.024, z: 0.02, kipp: 90 }, () => {
    S.vieleck(
      [
        [-0.012, 0],
        [0.01, -0.006],
        [0.026, 0.03],
        [0.024, 0.062],
        [0.008, 0.086],
        [-0.005, 0.05],
      ],
      0,
      0.004,
      0xa9adaf,
      { k: 'b' }
    );
    S.vieleck(
      [
        [0.004, -0.004],
        [-0.014, 0.006],
        [-0.024, 0.036],
        [-0.016, 0.066],
        [-0.006, 0.064],
        [0.0015, 0.03],
      ],
      -0.008,
      -0.002,
      0x5b5f62,
      { k: 'b' }
    );
  });
}
// the keys on their board, each with a tag of another colour
export function schluesselbrett(S) {
  S.kasten(-0.11, 0.11, 0, 0.016, -0.045, 0.045, (x, y, z) => L(0x9c7447, 0x7a5836, rausch(x * 5, z * 50)), {
    w: 0.001,
  });
  for (let i = 0; i < 5; i++) {
    const x = -0.084 + i * 0.042;
    S.rohr(
      [
        [x, 0.014, 0.012],
        [x, 0.028, 0.008],
        [x, 0.032, 0.0],
        [x, 0.03, -0.006],
      ],
      0.0014,
      0xb99a4a,
      { k: 'b', seg: 5 }
    );
    if (i === 3) continue;
    const a = S.z(-9, 9),
      l = S.z(0.034, 0.05);
    S.an({ x, y: 0.0305, z: 0.0, neig: a }, () => {
      S.rohr(
        ringP(10, 0.0105, 0).map(([p, q]) => [p, 0, q - 0.0095]),
        0.0009,
        DRAHT,
        { k: 'b', seg: 4, zu: true }
      );
      S.kasten(-0.0085, 0.0085, -0.0012, 0.0012, -0.037, -0.0195, [0xa9adaf, 0xb99a4a, 0xa9adaf, 0, 0x8f9598][i], {
        k: 'b',
      });
      S.kasten(-0.0028, 0.0028, -0.001, 0.001, -0.037 - l, -0.037, [0xa9adaf, 0xb99a4a, 0xa9adaf, 0, 0x8f9598][i], {
        k: 'b',
      });
      S.kasten(0.0028, 0.0062, -0.0009, 0.0009, -0.035 - l, -0.027 - l, 0x9aa0a3, { k: 'b' });
      if (i !== 2)
        S.an({ x: 0.002, y: 0.003, z: -0.02, neig: 14 }, () =>
          S.kasten(-0.009, 0.009, -0.0006, 0.0006, -0.036, 0, [0xb5402c, 0x2f6f9f, 0, 0, 0xd2a62a][i], { k: 'g' })
        );
    });
  }
}
// an enamel thermometer on two screws, 0.22 high: a white plate, strokes without figures, the glass with its red column
export function thermometer(S, grad = 17) {
  S.an({ kipp: 90, y: 0.0045 }, () =>
    S.vieleck(
      Array.from({ length: 24 }, (_, i) => {
        const w = (i / 24) * TAU,
          q = (Math.abs(Math.cos(w)) ** 5 + Math.abs(Math.sin(w)) ** 5) ** (-1 / 5);
        return [Math.cos(w) * q * 0.029, Math.sin(w) * q * 0.11 - 0.11];
      }),
      0,
      0.0035,
      0xf1eee4,
      { k: 'g', j: 0.01 }
    )
  );
  for (const z of [-0.012, -0.208]) S.rund([0, 0.0045, z], [0, 0.0062, z], 0.0036, 0.003, 0x8a7a55, { k: 'b', seg: 8 });
  for (let i = 0; i <= 14; i++) {
    const z = -0.18 + i * 0.0108,
      w = i % 5 === 0 ? 0.012 : 0.007;
    S.kasten(0.006, 0.006 + w, 0.0044, 0.0049, z - 0.0005, z + 0.0005, 0x2b2b2e);
  }
  S.rund([-0.002, 0.007, -0.184], [-0.002, 0.007, -0.026], 0.0026, 0.0026, 0xffffff, { k: 'k', seg: 8 });
  S.rund([-0.002, 0.007, -0.184], [-0.002, 0.007, -0.18 + (grad + 20) * 0.00216], 0.0014, 0.0014, 0xb3261e, {
    k: 'g',
    seg: 6,
  });
  S.kugel([-0.002, 0.007, -0.187], 0.0044, 0xb3261e, { k: 'g', n: 9, m: 6 });
}
// a tin can for watering, zinc, a dent in it; it stands on z = 0, its rose towards +x; the handle's highest point at (−0.01, 0, 0.375)
export function giesskanne(S) {
  S.drehe(
    [
      [0, 0.006],
      [0.1, 0.006],
      [0.104, 0],
      [0.108, 0.004],
      [0.106, 0.012],
      [0.106, 0.07],
      [0.1085, 0.076],
      [0.106, 0.082],
      [0.106, 0.185],
      [0.1085, 0.191],
      [0.106, 0.197],
      [0.106, 0.25],
      [0.1095, 0.254],
      [0.1065, 0.258],
      [0.1025, 0.25],
      [0.1025, 0.04],
      [0, 0.04],
    ],
    zink,
    {
      k: 'b',
      seg: 28,
      j: 0.02,
      form: (w, z) => 1 - 0.05 * Math.exp(-(((w - 2.4) / 0.3) ** 2) - ((z - 0.13) / 0.05) ** 2),
    }
  );
  // the half lid in front, the spout with its stay, the rose
  S.tuch(
    12,
    2,
    (u, v) => {
      const a = -Math.PI / 2 + u * Math.PI;
      return [Math.cos(a) * 0.104 * (1 - v), Math.sin(a) * 0.104, 0.252 + 0.012 * v];
    },
    zink,
    { k: 'b', beide: true, j: 0.02 }
  );
  S.rund([0.092, 0, 0.045], [0.3, 0, 0.275], 0.03, 0.0125, zink, { k: 'b', seg: 14, kappe: false });
  S.rund([0.3, 0, 0.275], [0.326, 0, 0.304], 0.0125, 0.043, zink, { k: 'b', seg: 18, kappe: false });
  S.rund([0.326, 0, 0.304], [0.3305, 0, 0.309], 0.044, 0.04, 0xa88f56, { k: 'b', seg: 18 });
  S.rohr(
    [
      [0.104, 0, 0.225],
      [0.17, 0, 0.226],
      [0.246, 0, 0.222],
    ],
    0.004,
    ZINK,
    { k: 'b', seg: 6 }
  );
  S.rohr(
    [
      [0.062, 0, 0.258],
      [0.056, 0, 0.32],
      [0.03, 0, 0.36],
      [-0.01, 0, 0.375],
      [-0.06, 0, 0.36],
      [-0.115, 0, 0.3],
      [-0.138, 0, 0.23],
      [-0.128, 0, 0.16],
      [-0.107, 0, 0.12],
    ],
    0.0075,
    ZINK,
    { k: 'b', seg: 9 }
  );
}
// ---------------- overhead, on the truss and the top of the wall ----------------
// a pair of old wooden skis, along y from 0 to 2.3, 0.2 wide; the poles tied on top of them by the straps of the bindings
export function skier(S) {
  for (const s of [-1, 1]) {
    const x = s * 0.055,
      f = (p, q, z) => L(0x7a3b24, 0xa8683c, rausch(p * 40 + s, q * 9 + z * 60) * 0.9);
    S.kasten(x - 0.041, x + 0.041, 0, 2.02, 0, 0.013, f, { j: 0.02 });
    let p = [x, 2.02, 0.0065];
    for (let i = 1; i <= 5; i++) {
      const a = i * 6.2 * DEG,
        q = [x, p[1] + Math.cos(a) * 0.052, p[2] + Math.sin(a) * 0.052];
      S.stab(p, q, 0.082 * (1 - 0.11 * i), 0.0115, f, { j: 0.02 });
      p = q;
    }
    // the binding: an iron toe piece, two straps
    S.kasten(x - 0.046, x + 0.046, 1.0, 1.08, 0.0132, 0.0165, EISEN, { k: 'b' });
    for (const y of [1.02, 0.8])
      S.rohr(
        [
          [x - 0.043, y, 0.012],
          [x - 0.034, y - 0.008, 0.034],
          [x, y - 0.012, 0.041],
          [x + 0.034, y - 0.008, 0.034],
          [x + 0.043, y, 0.012],
        ],
        0.005,
        0x4c3524,
        { seg: 5 }
      );
    S.rund(
      [x + 0.012, 0.42, 0.0255],
      [x - 0.012, 1.66, 0.0255],
      0.0085,
      0.0075,
      (p2, q) => L(0xc9a45c, 0x9a7a3c, Math.sin(q * 32) > 0.93 ? 1 : 0.15),
      { k: 'g', seg: 8 }
    );
    // its basket, folded flat
    S.an({ x: x + 0.01, y: 0.54, z: 0.0215 }, () => {
      S.rohr(ringP(16, 0.05, 0), 0.0035, 0x8a673f, { seg: 5, zu: true });
      for (const w of [0.6, 2.2, 3.7, 5.3])
        S.stab([0, 0, 0.002], [Math.cos(w) * 0.049, Math.sin(w) * 0.049, 0], 0.003, 0.002, 0x4c3524);
    });
  }
}
// bean poles, bamboo and hazel, tied in two places: along y from 0 to l
export function stangen(S, l = 2.3, n = 11) {
  for (let i = 0; i < n; i++) {
    const unten = i < 6,
      x = unten ? (i - 2.5) * 0.021 : (i - 6 - (n - 7) / 2) * 0.021,
      z = unten ? 0.0095 : 0.0268,
      q = S.z(-0.06, 0.02),
      bambus = i % 3 !== 1,
      r = S.z(0.0078, 0.0096);
    S.rund(
      [x + S.z(-0.003, 0.003), 0.02 + q + 0.06, z],
      [x + S.z(-0.004, 0.004), l + q, z],
      r,
      r * 0.8,
      bambus ? [0xc9b06a, 0xa8904e] : [0x7a6248, 0x5d4a37],
      { k: bambus ? 'g' : 'm', seg: 7 }
    );
    if (bambus)
      for (let k = 1; k < 6; k++)
        S.rund([x, k * 0.37 + q, z], [x, k * 0.37 + q + 0.006, z], r * 1.16, r * 1.16, 0x8f7740, { k: 'g', seg: 7 });
  }
  for (const y of [0.45, l - 0.45])
    S.rohr(
      [
        [-0.066, y, 0.008],
        [-0.05, y, 0.034],
        [0.0, y + 0.004, 0.0405],
        [0.05, y, 0.034],
        [0.066, y, 0.008],
        [0.05, y, -0.001],
        [-0.05, y, -0.001],
      ],
      0.0028,
      0xb59a68,
      { seg: 5, zu: true }
    );
}
// ---------------- on the floor ----------------
// a fruit crate of thin slats, 0.5 × 0.32 × 0.17; art 'apfel' | 'kartoffel' | null (empty)
export function obststiege(S, art = 'apfel') {
  const w = 0.25,
    d = 0.16,
    h = 0.17,
    f = (x, y, z) => L(0xcbb084, 0xa58a60, rausch(x * 6 + y * 6, z * 70) * 1.1);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      S.kasten(
        sx * (w - 0.014) - 0.012,
        sx * (w - 0.014) + 0.012,
        sy * (d - 0.018) - 0.012,
        sy * (d - 0.018) + 0.012,
        0.004,
        h + 0.022,
        f
      );
  for (let i = 0; i < 4; i++)
    S.kasten(-w, w, -d + 0.008 + i * 0.079, -d + 0.071 + i * 0.079, 0.004, 0.0105, f, { w: 0.0008 });
  for (const s of [-1, 1])
    for (const [z0, z1] of [
      [0.012, 0.07],
      [0.092, 0.15],
    ]) {
      S.kasten(-w - 0.002, w + 0.002, s * d - 0.003, s * d + 0.003, z0, z1, f, { w: 0.0008, fest: false });
      S.kasten(s * w - 0.003, s * w + 0.003, -d + 0.003, d - 0.003, z0 + 0.004, z1 + 0.004, f, {
        w: 0.0008,
        fest: false,
      });
    }
  if (!art) return;
  const apfel = art === 'apfel',
    r0 = apfel ? 0.035 : 0.031;
  // one layer in rows, a second in its hollows
  for (let l = 0; l < 2; l++)
    for (let i = 0; i < 6 - l; i++)
      for (let k = 0; k < 4 - l; k++) {
        if (l && S.r() < 0.22) continue;
        const r = r0 * S.z(0.9, 1.08),
          p = [
            -0.19 + (i + l * 0.5) * 0.076 + S.z(-0.004, 0.004),
            -0.113 + (k + l * 0.5) * 0.0755 + S.z(-0.004, 0.004),
            0.0105 + r + l * r0 * (apfel ? 1.34 : 1.12),
          ],
          a = S.z(0, TAU),
          rot = S.z(0.25, 1);
        S.kugel(
          p,
          apfel ? [r, r, r * 0.92] : [r * 1.22, r * 0.92, r * 0.86],
          (x, y, z) => {
            if (!apfel) return L(0xa98a5a, 0x7a5f3c, rausch(x * 60 + a, y * 60 + z * 40));
            const q = Math.cos(Math.atan2(y - p[1], x - p[0]) - a) * 0.5 + 0.5;
            return mische(
              L(0xb9b04a, 0xd2b84e, rausch(x * 40, z * 40)),
              L(0xa92a20, 0xc4452c, rausch(x * 90 + a, y * 90)),
              Math.min(1, q * rot * 1.5)
            );
          },
          {
            k: apfel ? 'g' : 'm',
            n: 9,
            m: 6,
            form: e =>
              apfel
                ? 1 - 0.16 * Math.exp(-(((1 - e[2]) / 0.1) ** 2))
                : 1 + 0.09 * Math.sin(e[0] * 5 + a) * Math.cos(e[1] * 4 + a),
          }
        );
        if (apfel)
          S.rund(
            [p[0], p[1], p[2] + r * 0.74],
            [p[0] + 0.004 * Math.cos(a), p[1] + 0.004 * Math.sin(a), p[2] + r * 1.12],
            0.0012,
            0.0016,
            0x4c3524,
            { seg: 5 }
          );
      }
}
// a three-legged stool worn smooth, a felt pad on it: 0.45 high
export function hocker(S, f = 0x4f6f5a) {
  const lack = (x, y, z) =>
    rausch(x * 40 + 7, y * 40 + z * 30) > 0.63 ? L(ESCHE, 0x9a7547, rausch(x * 90, y * 90)) : lin(f);
  S.drehe(
    [
      [0, 0.402],
      [0.13, 0.402],
      [0.15, 0.408],
      [0.156, 0.42],
      [0.153, 0.433],
      [0.143, 0.437],
      [0.09, 0.434],
      [0, 0.4325],
    ],
    lack,
    { seg: 28 }
  );
  const fuss = i => {
    const a = i * 120 * DEG + 0.5;
    return [Math.cos(a), Math.sin(a)];
  };
  for (let i = 0; i < 3; i++) {
    const [c, s] = fuss(i),
      [c2, s2] = fuss(i + 1);
    S.rund([c * 0.172, s * 0.172, 0], [c * 0.1, s * 0.1, 0.404], 0.0135, 0.0165, lack, { seg: 10 });
    S.rund([c * 0.146, s * 0.146, 0.145], [c2 * 0.146, s2 * 0.146, 0.145], 0.0085, 0.0085, lack, { seg: 8 });
  }
  S.drehe(
    [
      [0, 0.433],
      [0.135, 0.435],
      [0.141, 0.441],
      [0.136, 0.449],
      [0.07, 0.4515],
      [0, 0.4505],
    ],
    (x, y) => L(0x8c4a3a, 0x5f7a6a, Math.sin(Math.hypot(x, y) * 190) > 0 ? 1 : 0),
    { k: 'y', seg: 26 }
  );
}
// the newspaper, folded and read: 0.29 × 0.2; its columns are grey strokes, nobody can read them
export function zeitung(S) {
  const Z0 = [0xe2ddcf, 0xd8d2c2];
  for (let i = 0; i < 4; i++)
    S.kasten(
      -0.145 + S.z(-0.002, 0.002),
      0.145 + S.z(-0.002, 0.002),
      -0.1 + S.z(-0.002, 0.001),
      0.1,
      i * 0.0022,
      i * 0.0022 + 0.002,
      Z0[i % 2]
    );
  S.rund([-0.145, 0.0985, 0.0044], [0.145, 0.0985, 0.0044], 0.0043, 0.0043, Z0[0], { seg: 8 });
  const z = 0.0091,
    st = (x0, x1, y0, y1, f) =>
      S.tuch(1, 1, (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z], f, { beide: false, j: 0.1 });
  st(-0.13, 0.13, 0.064, 0.068, 0x3a3a3c);
  st(-0.13, 0.05, 0.042, 0.056, 0x55555a);
  for (let c = 0; c < 4; c++)
    for (let i = 0; i < 13; i++) {
      if (c > 1 && i > 3 && i < 10) continue;
      const x = -0.13 + c * 0.067;
      st(x, x + (i % 5 === 4 ? 0.036 : 0.058), 0.03 - i * 0.0092, 0.034 - i * 0.0092, 0x86857f);
    }
  // the picture: hills under a grey sky
  S.tuch(
    8,
    4,
    (u, v) => [0.004 + 0.125 * u, -0.056 + 0.052 * v, z],
    (x, y) =>
      y > -0.03 + 0.008 * Math.sin(x * 60)
        ? L(0xb9b6ac, 0xd2cfc4, (y + 0.03) * 40)
        : L(0x4d4d4d, 0x74736e, rausch(x * 70, y * 70)),
    { beide: false, j: 0 }
  );
}
// a rubber mat before the bench: x0 … x1, y0 … y1, ribbed
export function gummimatte(S, x0, x1, y0, y1) {
  S.kasten(x0, x1, y0, y1, 0, 0.007, 0x2a2a2c);
  const n = Math.round((y1 - y0) / 0.034);
  for (let i = 0; i < n; i++) {
    const y = y0 + 0.017 + i * ((y1 - y0 - 0.01) / n);
    S.kasten(x0 + 0.02, x1 - 0.02, y - 0.006, y + 0.006, 0.007, 0.0105, 0x353537, { j: 0.12 });
  }
}
// small repairs on the bench: a spark plug, its spanner, screws in the lid of a jar
export function reparatur(S) {
  S.an({ x: 0.0, y: 0.0, z: 0.0085, dreh: 24 }, () => {
    S.rund([-0.038, 0, 0], [-0.018, 0, 0], 0.0052, 0.0052, 0x7f8486, { k: 'b', seg: 12 });
    S.rund([-0.018, 0, 0], [-0.008, 0, 0], 0.0088, 0.0088, 0xa9adaf, { k: 'b', seg: 6 });
    S.rund([-0.008, 0, 0], [0.024, 0, 0], 0.0062, 0.0046, 0xf0ede4, { k: 'g', seg: 12 });
    S.rund([0.024, 0, 0], [0.032, 0, 0], 0.0028, 0.0028, 0xb9b08a, { k: 'b', seg: 8 });
  });
  S.an({ x: 0.1, y: 0.03 }, () => {
    S.drehe(
      [
        [0, 0],
        [0.034, 0],
        [0.0355, 0.002],
        [0.0355, 0.013],
        [0.0338, 0.013],
        [0.0335, 0.003],
        [0, 0.003],
      ],
      0xc9a24e,
      { k: 'b', seg: 24 }
    );
    for (let i = 0; i < 12; i++) {
      const a = S.z(0, TAU),
        r = S.z(0, 0.021),
        w = S.z(0, TAU),
        p = [Math.cos(a) * r, Math.sin(a) * r, 0.0055 + 0.0035 * (i % 3)];
      S.rund(
        [p[0] - Math.cos(w) * 0.008, p[1] - Math.sin(w) * 0.008, p[2]],
        [p[0] + Math.cos(w) * 0.008, p[1] + Math.sin(w) * 0.008, p[2]],
        0.0016,
        0.0012,
        0x9aa0a3,
        { k: 'b', seg: 5 }
      );
      S.rund(
        [p[0] - Math.cos(w) * 0.0095, p[1] - Math.sin(w) * 0.0095, p[2]],
        [p[0] - Math.cos(w) * 0.008, p[1] - Math.sin(w) * 0.008, p[2]],
        0.0034,
        0.0034,
        0xa9adaf,
        { k: 'b', seg: 7 }
      );
    }
  });
  S.an({ x: -0.02, y: 0.085, z: 0.0085, dreh: -14 }, () => {
    S.rund([-0.06, 0, 0], [0.045, 0, 0], 0.0082, 0.0082, 0x8f9598, { k: 'b', seg: 12 });
    S.rund([0.03, -0.045, 0.0], [0.03, 0.045, 0.0], 0.0036, 0.0036, 0x8f9598, { k: 'b', seg: 8 });
  });
}
