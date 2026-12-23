// ===================== natur-haus2 (23.12.2026): the potter's corner of the wooden house – pure =====================
// Falko, 23.12.2026: „auch die Gebäude von innen … sollen wesentlich detaillierter sein“. The wheel with its splash pan and pedal, the kiln with its bands,
// lid and peephole, buckets of glaze with their runs, clay in tied bags. Each function builds one thing into a set (garden/details_haus2_netz.js), standing on
// z = 0. No brands. Placed by garden/details_haus2_innen.js; what turns, glows and is worked with stays in garden/atelier.js.
import { lin, mische, rausch, TAU } from './details_haus2_netz.js';
import { umriss } from './details_haus2_stube.js';
const L = (a, b, t) => mische(lin(a), lin(b), Math.max(0, Math.min(1, t)));
const DEG = Math.PI / 180,
  STAHL = 0xb8bcbd,
  DUNKEL = 0x26282b,
  GUMMI = 0x1c1c1e,
  STEIN = 0xe6dccb,
  TON = 0x9d9286;
const rechteck = (hx, hy, r, n = 5) =>
  [
    [1, -1, -90],
    [1, 1, 0],
    [-1, 1, 90],
    [-1, -1, 180],
  ].flatMap(([sx, sy, a0]) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const w = (a0 + (90 * i) / n) * DEG;
      return [sx * (hx - r) + Math.cos(w) * r, sy * (hy - r) + Math.sin(w) * r];
    })
  );
const acht = r =>
  Array.from({ length: 8 }, (_, i) => [22.5 + i * 45].map(a => [Math.cos(a * DEG) * r, Math.sin(a * DEG) * r])[0]);
// splashes of clay: flat drops on a level place (r0 … r1 from the middle)
function spritzer(S, n, r0, r1, z, f = TON) {
  for (let i = 0; i < n; i++) {
    const a = S.z(0, TAU),
      r = r0 + (r1 - r0) * Math.pow(S.r(), 1.6),
      q = S.z(0.003, 0.0095);
    S.kugel([Math.cos(a) * r, Math.sin(a) * r, z], [q, q * S.z(0.6, 1), 0.0012], f, { n: 8, m: 4, j: 0.2 });
  }
}
// the potter's wheel: its head turns 0.39 over the floor (garden/atelier.js), the potter sits at +x, the wall with the socket is 0.58 behind it
export function drehscheibe(S, f = 0x5f7584) {
  for (const x of [-0.195, 0.195])
    for (const y of [-0.155, 0.155]) S.rund([x, y, 0], [x, y, 0.03], 0.021, 0.017, GUMMI, { seg: 12 });
  // the housing of painted sheet metal, its cover set on with a joint
  S.vieleck(rechteck(0.24, 0.2, 0.05), 0.028, 0.286, f, { k: 'g', j: 0.02 });
  S.vieleck(rechteck(0.235, 0.195, 0.046), 0.286, 0.292, 0x2c353b, { k: 'g' });
  S.vieleck(rechteck(0.242, 0.202, 0.051), 0.292, 0.318, f, { k: 'g', j: 0.02 });
  // panel with the speed knob, the switch, a pilot light; louvres at the sides
  S.kasten(0.2399, 0.2432, -0.088, 0.088, 0.196, 0.266, DUNKEL, { k: 'g' });
  S.rund([0.2432, -0.045, 0.231], [0.2595, -0.045, 0.231], 0.017, 0.0145, 0xd9d5cb, { k: 'g', seg: 18 });
  S.kasten(0.2595, 0.2606, -0.0465, -0.0435, 0.233, 0.244, DUNKEL, { k: 'g' });
  S.kasten(0.2432, 0.2478, 0.02, 0.045, 0.214, 0.248, 0xa92a20, { k: 'g' });
  S.kugel([0.2432, 0.067, 0.231], [0.0035, 0.005, 0.005], 0x86c98a, { k: 'g', n: 8, m: 5 });
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++)
      S.kasten(-0.092 + i * 0.027, -0.08 + i * 0.027, s * 0.2 - 0.0009, s * 0.2 + 0.0009, 0.085, 0.17, 0x262d32);
  // the splash pan in two halves: slip dried on its floor and up its wall
  S.drehe(
    [
      [0.036, 0.32],
      [0.25, 0.32],
      [0.262, 0.329],
      [0.283, 0.403],
      [0.2925, 0.408],
      [0.2925, 0.4165],
      [0.2845, 0.4175],
      [0.2768, 0.408],
      [0.268, 0.375],
      [0.257, 0.337],
      [0.248, 0.3275],
      [0.23, 0.3268],
      [0.212, 0.3266],
      [0.195, 0.3266],
      [0.175, 0.3265],
      [0.12, 0.3265],
      [0.058, 0.3265],
      [0.05, 0.345],
      [0.039, 0.345],
      [0.036, 0.32],
    ],
    (x, y, z, n) => {
      // (it dried in rings on the floor, in a tide mark and runs on the wall)
      const innen = n[2] > 0.4 || x * n[0] + y * n[1] < 0,
        w = Math.atan2(y, x),
        r = Math.hypot(x, y);
      if (!innen || z > 0.413) return L(0xebe8e1, TON, 0.06 * rausch(w * 6 + 9, z * 60));
      return z < 0.3285
        ? L(
            0xcfc8bc,
            TON,
            0.45 + 0.5 * Math.sin(r * 160 + 1.4 * Math.sin(w + 1)) + 0.3 * (rausch(w * 2 + 3, r * 40) - 0.5)
          )
        : L(0xebe8e1, TON, 0.95 - (z - 0.326) * 11 + (rausch(w * 6 + 9, z * 60) - 0.5) * 0.7);
    },
    { k: 'g', seg: 56, j: 0 }
  );
  for (const s of [-1, 1]) {
    S.kasten(-0.017, 0.017, s * 0.2915 - 0.0055, s * 0.2915 + 0.0055, 0.378, 0.4195, 0xd4cfc4, { k: 'g' });
    S.kasten(-0.0008, 0.0008, s * 0.2915 - 0.006, s * 0.2915 + 0.006, 0.377, 0.4203, 0x6f6a62, { k: 'g' });
  }
  S.rund([0, 0, 0.318], [0, 0, 0.392], 0.02, 0.02, STAHL, { k: 'b', seg: 16 });
  // a strip of chamois over the rim, for the last touch at a lip
  S.an({ dreh: 208 }, () =>
    S.tuch(
      4,
      9,
      (u, v) => {
        const P = [
            [0.262, 0.362],
            [0.27, 0.388],
            [0.279, 0.4135],
            [0.287, 0.4205],
            [0.2945, 0.4165],
            [0.2965, 0.398],
            [0.2935, 0.372],
            [0.2915, 0.35],
          ],
          q = v * 7,
          i = Math.min(6, Math.floor(q)),
          t = q - i;
        return [
          P[i][0] + (P[i + 1][0] - P[i][0]) * t + 0.0016 * Math.sin(u * 7 + v * 3),
          (u - 0.5) * (0.05 + 0.006 * Math.sin(v * 5)),
          P[i][1] + (P[i + 1][1] - P[i][1]) * t,
        ];
      },
      0xa5814f,
      { dicke: 0.0012 }
    )
  );
  // the foot pedal with its cable, the mains lead to the socket at the wall
  S.an({ x: 0.385, y: 0.17 }, () => {
    S.vieleck(rechteck(0.085, 0.068, 0.014, 3), 0, 0.016, DUNKEL, { k: 'g' });
    S.kasten(-0.03, 0.03, -0.045, 0.045, 0.016, 0.03, GUMMI);
    S.an({ z: 0.032, neig: 9 }, () => {
      S.vieleck(rechteck(0.08, 0.058, 0.012, 3), 0, 0.013, 0x45494d, { k: 'g' });
      for (let i = 0; i < 6; i++) S.kasten(-0.066 + i * 0.024, -0.056 + i * 0.024, -0.047, 0.047, 0.013, 0.0165, GUMMI);
    });
  });
  S.rohr(
    [
      [0.302, 0.185, 0.009],
      [0.27, 0.215, 0.0055],
      [0.225, 0.24, 0.0055],
      [0.17, 0.243, 0.007],
      [0.128, 0.225, 0.03],
      [0.118, 0.2, 0.058],
    ],
    0.0048,
    GUMMI,
    { k: 'g', seg: 7 }
  );
  S.rohr(
    [
      [-0.238, 0.08, 0.06],
      [-0.262, 0.086, 0.04],
      [-0.29, 0.104, 0.008],
      [-0.35, 0.15, 0.005],
      [-0.43, 0.165, 0.005],
      [-0.5, 0.128, 0.006],
      [-0.538, 0.102, 0.03],
      [-0.546, 0.1, 0.1],
      [-0.546, 0.1, 0.2],
      [-0.546, 0.1, 0.262],
    ],
    0.0042,
    GUMMI,
    { k: 'g', seg: 7 }
  );
  S.kasten(-0.58, -0.568, 0.058, 0.142, 0.238, 0.322, 0xece8da, { k: 'g' });
  S.rund([-0.568, 0.1, 0.28], [-0.536, 0.1, 0.28], 0.0195, 0.0175, GUMMI, { k: 'g', seg: 14 });
  spritzer(S, 26, 0.31, 0.5, 0.0006);
  spritzer(S, 9, 0.075, 0.23, 0.3272);
}
// the kiln, a small top loader: eight sheets of steel round fire brick, two bands with their clamps, the lid; the peephole that glows (garden/atelier.js) is
// in the middle of its −x side at 0.58, the control box hangs at the wall 0.3 to +x
export function brennofen(S) {
  // the stand of angle iron
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      S.stab([x * 0.18, y * 0.1945, 0.004], [x * 0.18, y * 0.1945, 0.285], 0.032, 0.004, DUNKEL, { k: 'b' });
      S.stab([x * 0.1945, y * 0.18, 0.004], [x * 0.1945, y * 0.18, 0.285], 0.004, 0.032, DUNKEL, { k: 'b' });
      S.kasten(x * 0.18 - 0.024, x * 0.18 + 0.024, y * 0.18 - 0.024, y * 0.18 + 0.024, 0, 0.004, DUNKEL, { k: 'b' });
    }
  for (const s of [-1, 1]) {
    S.stab([-0.19, s * 0.19, 0.1], [0.19, s * 0.19, 0.1], 0.004, 0.022, DUNKEL, { k: 'b' });
    S.stab([s * 0.19, -0.19, 0.1], [s * 0.19, 0.19, 0.1], 0.004, 0.022, DUNKEL, { k: 'b' });
  }
  S.vieleck(acht(0.264), 0.283, 0.306, DUNKEL, { k: 'b' });
  S.vieleck(acht(0.249), 0.306, 0.333, STEIN);
  // the jacket, each sheet a little different, strips over the corners
  S.vieleck(acht(0.26), 0.333, 0.806, STAHL, {
    k: 'b',
    deckel: STEIN,
    seite: [0xb2b6b8, 0xbcc0c1, 0xb6babb, 0xaeb2b4, 0xbabebf, 0xb3b7b9, 0xbdc1c2, 0xb0b4b6],
  });
  for (let i = 0; i < 8; i++) {
    const a = 22.5 + i * 45;
    S.an({ dreh: a }, () => {
      S.kasten(0.2572, 0.2606, -0.0125, 0.0125, 0.337, 0.802, 0x9da2a4, { k: 'b' });
      for (const z of [0.345, 0.57, 0.794])
        S.rund([0.2606, 0, z], [0.2622, 0, z], 0.0035, 0.0028, 0x7e8386, { k: 'b', seg: 6 });
    });
  }
  // two bands drawn tight by a screw
  const E = acht(0.2642);
  for (const z of [0.42, 0.7]) {
    E.forEach((p, i) => {
      const q = E[(i + 1) % 8];
      S.stab([p[0], p[1], z], [q[0], q[1], z], 0.0024, 0.019, 0x777c7f, { k: 'b', j: 0.02 });
    });
    S.an({ dreh: 225, z }, () => {
      S.kasten(0.244, 0.257, -0.02, 0.014, -0.0115, 0.0115, 0x8b9093, { k: 'b' });
      S.rund([0.251, -0.034, 0], [0.251, -0.02, 0], 0.006, 0.006, 0x5f6467, { k: 'b', seg: 6 });
    });
  }
  // the lid: a dark joint, its rim, the top sheet; a grip in front, the hinge behind
  S.vieleck(acht(0.25), 0.806, 0.813, 0x35332f);
  S.vieleck(acht(0.263), 0.813, 0.862, 0x8f9496, { k: 'b', deckel: 0x9da2a4 });
  S.vieleck(acht(0.24), 0.862, 0.869, 0xb4b8ba, { k: 'b' });
  for (const y of [-0.058, 0.058]) S.stab([-0.24, y, 0.835], [-0.288, y, 0.852], 0.014, 0.005, 0x5f6467, { k: 'b' });
  S.rund([-0.288, -0.074, 0.853], [-0.288, 0.074, 0.853], 0.0115, 0.0115, GUMMI, { k: 'g', seg: 14 });
  for (const y of [-0.08, 0.08]) {
    S.kasten(0.2402, 0.2445, y - 0.016, y + 0.016, 0.74, 0.802, 0x5f6467, { k: 'b' });
    S.kasten(0.2425, 0.2468, y - 0.016, y + 0.016, 0.818, 0.858, 0x5f6467, { k: 'b' });
  }
  S.rund([0.25, -0.1, 0.81], [0.25, 0.1, 0.81], 0.0068, 0.0068, 0x5f6467, { k: 'b', seg: 8 });
  // peepholes: the open one with its ring of fire clay, the lower one plugged
  S.an({ x: -0.2402, z: 0.58, neig: -90 }, () =>
    S.drehe(
      [
        [0.0182, 0],
        [0.034, 0],
        [0.0325, 0.009],
        [0.0205, 0.0125],
        [0.0182, 0.0125],
        [0.0182, 0],
      ],
      STEIN,
      { seg: 20 }
    )
  );
  S.an({ x: -0.2402, z: 0.485, neig: -90 }, () =>
    S.drehe(
      [
        [0.024, 0],
        [0.0215, 0.026],
        [0.018, 0.0295],
        [0, 0.0305],
      ],
      STEIN,
      { seg: 18 }
    )
  );
  // the terminal box and its hose up to the control box
  S.an({ dreh: -45 }, () => {
    S.kasten(0.2402, 0.284, -0.056, 0.056, 0.45, 0.66, 0x83898c, { k: 'b' });
    for (let i = 0; i < 6; i++) S.kasten(0.284, 0.2847, -0.04, 0.04, 0.475 + i * 0.012, 0.48 + i * 0.012, DUNKEL);
    S.rund([0.262, 0, 0.66], [0.262, 0, 0.676], 0.013, 0.011, GUMMI, { k: 'g', seg: 12 });
  });
  S.rohr(
    [
      [0.1853, -0.1853, 0.67],
      [0.19, -0.188, 0.74],
      [0.207, -0.186, 0.83],
      [0.238, -0.155, 0.93],
      [0.265, -0.095, 1.015],
      [0.279, -0.042, 1.07],
      [0.281, -0.02, 1.104],
    ],
    0.0078,
    GUMMI,
    { k: 'g', seg: 9 }
  );
}
// a bucket of glaze: white plastic, what ran down while dipping, the wire handle laid down; o.stab: the stirring stick in it
export function glasureimer(S, c, o = {}) {
  const r = 0.084,
    h = 0.2,
    a0 = S.z(0, 9),
    laeuft = a => 0.012 + 0.15 * Math.pow(Math.max(0, rausch(a * 2.6 + a0, a0) - 0.42) / 0.58, 1.4),
    f = (x, y, z, n) => {
      const a = Math.atan2(y, x),
        aussen = x * n[0] + y * n[1] > 0;
      return aussen
        ? L(0xe4e0d6, c, (z - (h - laeuft(a))) * 160)
        : L(0xe4e0d6, c, 0.4 + (rausch(a * 5, z * 40) - 0.3) * 1.6);
    },
    P = [
      [0, 0.004],
      [r * 0.8, 0.004],
      [r * 0.83, 0],
      [r * 0.855, 0.002],
    ];
  for (let i = 1; i <= 12; i++) P.push([r * (0.855 + (0.13 * i) / 12), 0.002 + (h - 0.012) * (i / 12)]);
  P.push([r * 1.045, h - 0.01], [r * 1.05, h - 0.001], [r * 0.99, h], [r * 0.965, h - 0.012], [r * 0.94, 0.15]);
  S.drehe(P, f, { k: 'g', seg: 30, j: 0.01 });
  // the glaze, a skin of slow rings
  S.drehe(
    [
      [r * 0.945, 0.151],
      [r * 0.9, 0.1525],
      [r * 0.55, 0.152],
      [r * 0.2, 0.1525],
      [0, 0.1522],
    ],
    (x, y) => {
      const k = 0.94 + 0.12 * rausch(x * 60 + 5, y * 60);
      return lin(c).map(v => v * k);
    },
    { k: 'g', seg: 24, j: 0 }
  );
  const w = S.z(0, TAU);
  S.an({ dreh: (w * 180) / Math.PI }, () => {
    const B = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return [Math.cos(a) * r * 1.075, Math.sin(a) * r * 1.08, h - 0.018 - Math.sin(a) * 0.05];
    });
    S.rohr(B, 0.0016, 0x9aa0a3, { k: 'b', seg: 5 });
    S.rohr(B.slice(5, 8), 0.0052, 0xf0ede6, { k: 'g', seg: 8 });
    for (const s of [-1, 1])
      S.kugel([s * r * 1.05, 0, h - 0.018], [0.004, 0.009, 0.009], 0xe4e0d6, { k: 'g', n: 8, m: 5 });
  });
  // (the stirring stick: in the glaze up to 0.19, bare wood above)
  if (o.stab) {
    const p = [0.03, -0.02, 0.02],
      q = [-0.104, 0.05, 0.335],
      m = p.map((v, i) => v + (q[i] - v) * 0.55);
    S.stab(p, m, 0.0225, 0.0062, c, { oben: [0.3, 1, 0], k: 'g' });
    S.stab(m, q, 0.022, 0.006, 0xb98f5e, { oben: [0.3, 1, 0] });
  }
}
// ten kilos of clay in their plastic bag, tied at the neck: hx, hy half its length and width, h the height of the block
export function tonsack(S, hx, hy, h, o = {}) {
  const U = umriss(hx, hy),
    s0 = S.z(0, 50),
    // [along v: how much of the outline is left, height, how far it has drawn together into the neck, the neck's radius]
    P = [
      [0.55, 0.001, 0, 0],
      [0.93, 0.0005, 0, 0],
      [0.99, 0.01, 0, 0],
      [1, h * 0.3, 0, 0],
      [1.012, h * 0.62, 0, 0],
      [0.995, h * 0.9, 0, 0],
      [0.93, h, 0, 0],
      [0.6, h + 0.006, 0.1, 0.05],
      [0.3, h + 0.012, 0.75, 0.04],
      [0.2, h + 0.03, 1, 0.017],
      [0.2, h + 0.042, 1, 0.013],
      [0.2, h + 0.056, 1, 0.02],
      [0.2, h + 0.088, 1, 0.045],
    ],
    m = P.length - 1;
  S.tuch(
    40,
    m,
    (u, v) => {
      const [k, z, t, rn] = P[Math.round(v * m)],
        [x, y, nx, ny] = U(u, 0.035),
        a = Math.atan2(y / hy, x / hx),
        f = (rausch(u * 34 + s0, z * 38) - 0.5) * (z > 0.004 && z < h * 0.97 ? 0.009 : 0.003),
        ra = rn * (1 + 0.3 * Math.sin(a * 11 + s0) * (t > 0.9 ? 1 : 0.3));
      return [
        (x * k + nx * f) * (1 - t) + Math.cos(a) * ra * t,
        (y * k + ny * f) * (1 - t) + Math.sin(a) * ra * t,
        z + (t > 0.9 ? 0.006 * Math.sin(a * 7 + s0) * (z - h) * 12 : t * 0.004 * Math.sin(a * 9)),
      ];
    },
    (x, y, z) =>
      z > h + 0.008
        ? L(0xc9c5bd, 0xe6e4df, rausch(x * 90, y * 90 + z * 40))
        : L(o.f || 0x968b7f, 0xd8d5cd, Math.pow(rausch(x * 21 + s0, y * 21 + z * 34), 2) * 1.15),
    { k: 'g', beide: true, j: 0.04 }
  );
  S.rohr(
    Array.from({ length: 14 }, (_, i) => [
      Math.cos((i / 14) * TAU) * 0.0155,
      Math.sin((i / 14) * TAU) * 0.0155,
      h + 0.042,
    ]),
    0.0026,
    o.band || 0xa92a20,
    { k: 'g', seg: 6, zu: true }
  );
}
// the kiln's control box at the wall (the wall towards −y): a knob, keys, the red switch; its display is garden/atelier.js's
export function ofenregler(S) {
  S.vieleck(
    rechteck(0.1, 0.04, 0.008, 3).map(([x, y]) => [x, y + 0.04]),
    0,
    0.26,
    DUNKEL,
    { k: 'g' }
  );
  S.kasten(-0.085, 0.085, 0.08, 0.0815, 0.015, 0.245, 0x33373b, { k: 'g' });
  S.rund([-0.045, 0.0815, 0.075], [-0.045, 0.099, 0.075], 0.02, 0.0175, 0xb9bdbe, { k: 'g', seg: 18 });
  S.kasten(-0.0465, -0.0435, 0.099, 0.1, 0.077, 0.09, DUNKEL, { k: 'g' });
  for (let i = 0; i < 6; i++) {
    const x = 0.012 + (i % 3) * 0.021,
      z = 0.086 - Math.floor(i / 3) * 0.021;
    S.kasten(x, x + 0.015, 0.0815, 0.0845, z, z + 0.014, 0x8e9497, { k: 'g' });
  }
  S.kasten(0.03, 0.062, 0.0815, 0.087, 0.022, 0.046, 0xa92a20, { k: 'g' });
  S.rund([0.02, 0.04, -0.012], [0.02, 0.04, 0], 0.012, 0.013, GUMMI, { k: 'g', seg: 12 });
}
// ---------------- the painter's table ----------------
// a line drawn or painted: a flat ribbon over the points P = [[x, y] …], b wide in the middle, thin at its ends, lying at z
function strich(S, P, b, z, f, o = {}) {
  const n = P.length - 1;
  S.tuch(
    n,
    1,
    (u, v) => {
      const i = Math.round(u * n),
        p = P[i],
        a = P[Math.max(0, i - 1)],
        c = P[Math.min(n, i + 1)],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
        w = (v - 0.5) * b * (o.gleich ? 1 : 0.35 + 0.65 * Math.sin(Math.PI * (0.08 + 0.84 * u)));
      return [p[0] - ((c[1] - a[1]) / l) * w, p[1] + ((c[0] - a[0]) / l) * w, z];
    },
    f,
    { beide: false, k: o.k || 'm', j: 0.03 }
  );
}
// the palette: a kidney of thin plywood with its thumb hole, dabs along the edge, what was mixed in the middle; 0.34 × 0.25, its front towards −y
export function palette(S, farben) {
  const d = 0.005,
    rand = u => {
      const w = u * TAU,
        q = Math.atan2(Math.sin(w + 1.75), Math.cos(w + 1.75)),
        k = 1 + 0.04 * Math.cos(2 * w) - 0.2 * Math.exp(-((q / 0.34) ** 2));
      return [Math.cos(w) * 0.168 * k, Math.sin(w) * 0.122 * k];
    },
    holz = (x, y) => {
      const t = rausch(x * 34 + 3, y * 34),
        m = Math.exp(-((x * x) / 0.006 + (y - 0.004) ** 2 / 0.003));
      const alt = mische(L(0x8a6f86, 0xb98a5a, rausch(x * 22, y * 22 + 9)), lin(0x7d8f86), rausch(x * 17 + 5, y * 19));
      return mische(L(0xc99d66, 0xa87a48, t * 0.7), alt, Math.min(0.85, m * 1.25 * (0.4 + t)));
    };
  S.tuch(48, 1, (u, v) => [...rand(u), v * d], 0xa87a48, { beide: false });
  S.tuch(
    48,
    7,
    (u, v) => {
      const [x, y] = rand(u);
      return [x * (1 - v), y * (1 - v), d];
    },
    holz,
    { beide: false, k: 'g', j: 0 }
  );
  // the thumb hole: one looks onto the shadow under the board
  S.kugel([-0.02, -0.066, d - 0.0002], [0.0165, 0.0125, 0.0008], 0x3a281a, { n: 18, m: 4 });
  farben.forEach((c, i) => {
    const w = 0.55 + (i / (farben.length - 1)) * 3.75,
      x = Math.cos(w) * 0.128,
      y = Math.sin(w) * 0.088,
      q = S.z(0.85, 1.15),
      a = S.z(0, TAU);
    S.kugel([x, y, d], [0.0155 * q, 0.012 * q, 0.0085 * q], c, {
      k: 'g',
      n: 12,
      m: 7,
      form: e => 1 + 0.12 * Math.sin(Math.atan2(e[1], e[0]) * 3 + a),
    });
    S.rund(
      [x, y, d + 0.007 * q],
      [x + Math.cos(a) * 0.005, y + Math.sin(a) * 0.005, d + 0.0135 * q],
      0.0045 * q,
      0.0005,
      c,
      { k: 'g', seg: 7 }
    );
    // pulled inwards with the brush
    const z = [x * 0.45 + S.z(-0.02, 0.02), y * 0.4 + S.z(-0.012, 0.012)];
    strich(
      S,
      Array.from({ length: 7 }, (_, k) => {
        const t = k / 6;
        return [x + (z[0] - x) * t + 0.004 * Math.sin(t * 6 + a), y + (z[1] - y) * t + 0.004 * Math.cos(t * 5 + a)];
      }),
      0.011,
      d + 0.0004 + i * 0.00004,
      c,
      { k: 'g' }
    );
  });
}
// a tube of paint lying along +x, its cap at the far end; voll: how much is left (the tail pressed flat and rolled up)
export function farbtube(S, c, voll = 1) {
  const l = 0.05 + 0.036 * voll,
    r = 0.0115,
    s0 = S.z(0, 30),
    hoch = t => r * (0.1 + 0.9 * Math.pow(Math.min(1, t / (1.05 - 0.5 * voll)), 0.8));
  S.tuch(
    16,
    8,
    (u, v) => {
      const w = u * TAU,
        h = hoch(v) * (1 - 0.16 * rausch(v * 7 + s0, 1) * (1 - v)),
        b = r + 0.006 * Math.pow(1 - v, 1.3) * (1.2 - 0.4 * voll);
      return [v * l, Math.cos(w) * b, h + Math.sin(w) * h];
    },
    (x, y, z, n, t) => (t > 0.6 && t < 0.9 ? lin(c) : lin(0xe9e7e0)),
    { beide: false, k: 'g', j: 0.03 }
  );
  S.kasten(-0.0065, 0.001, -0.0176, 0.0176, 0, 0.0034 + 0.004 * (1 - voll), 0xb9bcbd, { k: 'b' });
  S.rund([l, 0, r], [l + 0.006, 0, r], r * 0.985, 0.0048, 0xc9cccb, { k: 'b', seg: 16 });
  S.rund([l + 0.005, 0, r], [l + 0.0185, 0, r], 0.0066, 0.0056, 0xefece4, { k: 'g', seg: 12 });
}
// a rag thrown down, wiped full of paint: w × l
export function lappen(S, w, l, farben) {
  const s0 = S.z(0, 40),
    F = Array.from({ length: 11 }, (_, i) => [
      S.z(-0.46, 0.46),
      S.z(-0.46, 0.46),
      S.z(0.02, 0.05),
      lin(farben[i % farben.length]),
    ]);
  S.tuch(
    22,
    20,
    (u, v) => {
      const e = Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1)),
        h =
          (0.03 * rausch(u * 4.2 + s0, v * 4.2) +
            0.014 * Math.abs(Math.sin(u * 9 + v * 5 + s0)) * rausch(u * 3, v * 3 + s0)) *
          (1 - 0.75 * e ** 4);
      return [
        (u - 0.5) * w * (0.92 + 0.12 * Math.sin(v * 7 + s0)) + 0.01 * Math.sin(v * 11),
        (v - 0.5) * l * (0.9 + 0.14 * Math.sin(u * 6 + s0)) + 0.012 * Math.sin(u * 8 + s0),
        0.0022 + h,
      ];
    },
    (x, y) => {
      let c = L(0xe4dccb, 0xcfc5b1, rausch(x * 30 + s0, y * 30));
      for (const [a, b, r, f] of F) {
        const q = Math.hypot(x - a * w, (y - b * l) * 1.3) / r;
        if (q < 1) c = mische(c, f, (1 - q * q) * 0.85);
      }
      return c;
    },
    { k: 's', beide: false, j: 0 }
  );
}
// a sketchbook with a wire spine, open at a drawing: a jug with flowers. 0.25 × 0.18, the spine towards −x, one reads it from −y
export function skizzenbuch(S) {
  const hx = 0.122,
    hy = 0.088,
    grau = 0x55555a;
  S.kasten(-hx - 0.002, hx + 0.002, -hy - 0.002, hy + 0.002, 0, 0.0022, 0x39444d);
  for (let i = 0; i < 5; i++) {
    const a = S.z(-0.0015, 0.0015);
    S.kasten(
      -hx + 0.002,
      hx + a,
      -hy + a,
      hy - a,
      0.0022 + i * 0.0014,
      0.0034 + i * 0.0014,
      [0xefe9dc, 0xe4dccb][i % 2]
    );
  }
  // the top sheet, its corner curling up
  const zb = 0.0092;
  S.tuch(
    10,
    8,
    (u, v) => {
      const e = Math.max(0, u + (1 - v) - 1.45);
      return [-hx + 0.002 + u * (2 * hx - 0.002) - e * e * 0.03, -hy + v * 2 * hy + e * e * 0.02, zb + e * e * 0.075];
    },
    0xf3eee2,
    { dicke: 0.0005 }
  );
  for (let i = 0; i < 15; i++) {
    const y = -hy + 0.012 + (i * (2 * hy - 0.024)) / 14;
    S.rohr(
      Array.from({ length: 9 }, (_, k) => {
        const w = (k / 9) * TAU;
        return [-hx - 0.0005 + Math.cos(w) * 0.0068, y + 0.0012 * Math.sin(w), 0.0052 + Math.sin(w) * 0.0068 + 0.0016];
      }),
      0.0008,
      0x8b9093,
      { k: 'b', seg: 4, zu: true }
    );
  }
  // the drawing (x to the right, y upwards on the sheet)
  const z = zb + 0.0004,
    zug = (P, b = 0.0013) => strich(S, P, b, z, grau),
    bogen = (cx, cy, rx, ry, a0, a1, n = 12) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const w = a0 + ((a1 - a0) * i) / n;
        return [cx + Math.cos(w) * rx, cy + Math.sin(w) * ry];
      });
  const seite = s =>
    [
      [0.016, -0.066],
      [0.026, -0.054],
      [0.0295, -0.038],
      [0.026, -0.021],
      [0.0165, -0.009],
      [0.0145, 0.002],
      [0.0185, 0.009],
    ].map(([x, y]) => [0.012 + s * x, y]);
  zug(seite(1), 0.0017);
  zug(seite(-1), 0.0012);
  zug(bogen(0.012, 0.009, 0.0185, 0.0045, 0, TAU, 16));
  zug(bogen(0.012, -0.066, 0.016, 0.0035, Math.PI, TAU, 8));
  zug(bogen(0.044, -0.022, 0.014, 0.018, 2.0, -1.9, 12), 0.0016);
  for (let i = 0; i < 9; i++)
    zug(
      [
        [0.018 + i * 0.0022, -0.058 + i * 0.0035],
        [0.024 + i * 0.0014, -0.048 + i * 0.0036],
      ],
      0.0008
    );
  for (const [x, y, r] of [
    [-0.03, 0.05, 0.012],
    [0.0, 0.066, 0.0135],
    [0.03, 0.058, 0.011],
    [0.05, 0.038, 0.01],
    [-0.05, 0.028, 0.009],
  ]) {
    zug(
      Array.from({ length: 8 }, (_, i) => {
        const t = i / 7;
        return [0.012 + (x - 0.012) * t * (0.55 + 0.45 * t), 0.01 + (y - r - 0.01) * t];
      }),
      0.0011
    );
    zug(
      Array.from({ length: 31 }, (_, i) => {
        const w = (i / 30) * TAU,
          q = r * (0.72 + 0.28 * Math.abs(Math.cos(w * 3)));
        return [x + Math.cos(w) * q, y + Math.sin(w) * q * 0.85];
      })
    );
    zug(bogen(x, y, r * 0.28, r * 0.24, 0, TAU, 8), 0.0012);
  }
  // the pencil laid across
  S.an({ x: 0.075, y: -0.045, z: 0.0132, dreh: 62 }, () => {
    S.rund([-0.075, 0, 0], [0.062, 0, 0], 0.0037, 0.0037, 0x2f5d4a, { k: 'g', seg: 6 });
    S.rund([0.062, 0, 0], [0.076, 0, 0], 0.0037, 0.001, 0xd9b483, { seg: 6 });
    S.rund([0.076, 0, 0], [0.0795, 0, 0], 0.001, 0.0002, 0x2b2b2e, { seg: 5 });
  });
}
// the jar for rinsing the brushes: thick glass, clouded water
export function malglas(S, f = 0x7f9aa0) {
  S.drehe(
    [
      [0, 0],
      [0.043, 0],
      [0.0465, 0.004],
      [0.048, 0.03],
      [0.048, 0.106],
      [0.0445, 0.114],
      [0.0465, 0.118],
      [0.0465, 0.13],
      [0.0432, 0.1305],
      [0.0432, 0.114],
      [0.0452, 0.106],
      [0.045, 0.082],
    ],
    0xffffff,
    { k: 'k', seg: 24 }
  );
  S.drehe(
    [
      [0, 0.005],
      [0.0425, 0.005],
      [0.0452, 0.02],
      [0.0452, 0.081],
      [0.041, 0.08],
      [0, 0.08],
    ],
    (x, y, z) => L(0x5d6f6c, f, z * 16),
    { k: 'g', seg: 20 }
  );
}
// a lamp with a heavy foot and two jointed arms, its shade 0.33 to +x looking down on the work
export function gelenklampe(S, f = 0x2c4a3e) {
  const metall = 0x9da2a4,
    A = [0, 0, 0.032],
    B0 = [-0.055, 0, 0.29],
    C = [0.29, 0, 0.435];
  S.drehe(
    [
      [0, 0],
      [0.076, 0],
      [0.079, 0.004],
      [0.078, 0.013],
      [0.069, 0.0185],
      [0.014, 0.0205],
      [0.0125, 0.028],
      [0, 0.0285],
    ],
    f,
    { k: 'g', seg: 30 }
  );
  const arm = (p, q) => {
      for (const s of [-1, 1])
        S.stab([p[0], s * 0.0085, p[2]], [q[0], s * 0.0085, q[2]], 0.0035, 0.009, metall, { k: 'b' });
    },
    gelenk = p => {
      S.rund([p[0], -0.0135, p[2]], [p[0], 0.0135, p[2]], 0.0105, 0.0105, f, { k: 'g', seg: 14 });
      S.rund([p[0], 0.0135, p[2]], [p[0], 0.022, p[2]], 0.0075, 0.006, GUMMI, { k: 'g', seg: 10 });
    },
    feder = (p, q) => {
      const n = 60;
      S.rohr(
        Array.from({ length: n + 1 }, (_, i) => {
          const t = i / n,
            w = t * TAU * 9;
          return [
            p[0] + (q[0] - p[0]) * t + Math.cos(w) * 0.0042,
            Math.sin(w) * 0.0042,
            p[2] + (q[2] - p[2]) * t + Math.cos(w) * 0.0015,
          ];
        }),
        0.0008,
        0x7e8386,
        { k: 'b', seg: 3 }
      );
    };
  arm(A, B0);
  arm(B0, C);
  gelenk(A);
  gelenk(B0);
  gelenk(C);
  const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, 0, p[2] + (q[2] - p[2]) * t];
  feder(m(A, B0, 0.12), m(A, B0, 0.6));
  feder(m(B0, C, 0.08), m(B0, C, 0.42));
  // the shade: enamelled outside, white inside, the bulb, a switch on its neck
  S.an({ x: C[0] + 0.022, z: C[2] - 0.012, neig: -14 }, () => {
    S.stab([-0.022, 0, 0.012], [0, 0, 0.004], 0.006, 0.01, metall, { k: 'b' });
    S.drehe(
      [
        [0.0765, -0.106],
        [0.0745, -0.1],
        [0.058, -0.066],
        [0.036, -0.036],
        [0.0235, -0.024],
        [0.0215, 0.012],
        [0.017, 0.018],
        [0, 0.019],
      ],
      f,
      { k: 'g', seg: 28 }
    );
    S.drehe(
      [
        [0.02, -0.025],
        [0.034, -0.038],
        [0.056, -0.068],
        [0.0735, -0.102],
        [0.0765, -0.106],
      ],
      0xf6f2e8,
      { k: 'g', seg: 28 }
    );
    S.kugel([0, 0, -0.064], [0.0215, 0.0215, 0.027], 0xffffff, { k: 'l', n: 14, m: 9 });
    S.rund([0, 0, -0.045], [0, 0, 0.0185], 0.012, 0.013, 0xc9b98a, { k: 'b', seg: 12 });
    S.rund([0, 0, 0.019], [0, 0, 0.026], 0.005, 0.004, GUMMI, { k: 'g', seg: 8 });
  });
  // its flex along the arms and away over the table
  S.rohr(
    [
      [C[0] + 0.004, 0.012, C[2] + 0.002],
      [0.2, 0.0145, 0.409],
      [0.07, 0.0145, 0.352],
      [-0.045, 0.016, 0.309],
      [-0.066, 0.016, 0.284],
      [-0.034, 0.0145, 0.19],
      [-0.012, 0.0145, 0.09],
      [-0.012, 0.02, 0.034],
      [-0.03, 0.045, 0.0225],
      [-0.058, 0.066, 0.012],
      [-0.08, 0.09, 0.003],
      [-0.09, 0.14, 0.003],
    ],
    0.0026,
    GUMMI,
    { k: 'g', seg: 6 }
  );
}
// ---------------- on the wedging table ----------------
// the potter's tools side by side: a wooden knife, a loop, a needle, a steel kidney; x 0 … 0.2, 0.16 long along y
export function toepferwerkzeug(S) {
  const buchs = 0xcfa565;
  S.an({ x: 0.012, dreh: 4 }, () => {
    S.vieleck(
      [
        [-0.0065, -0.072],
        [0.0065, -0.072],
        [0.008, -0.02],
        [0.0068, 0.045],
        [0.0028, 0.078],
        [-0.0022, 0.082],
        [-0.0062, 0.05],
        [-0.0072, -0.02],
      ],
      0,
      0.0052,
      buchs
    );
  });
  S.an({ x: 0.058, dreh: -5, z: 0.0056 }, () => {
    S.rund([0, -0.08, 0], [0, 0.022, 0], 0.0044, 0.0056, buchs, { seg: 10 });
    S.rund([0, 0.022, 0], [0, 0.036, 0], 0.0048, 0.0036, 0xc9a24e, { k: 'b', seg: 10 });
    S.rohr(
      Array.from({ length: 13 }, (_, i) => {
        const w = (i / 12) * TAU - Math.PI / 2;
        return [Math.cos(w) * 0.0115 * (0.55 + 0.45 * Math.sin((i / 12) * Math.PI)), 0.054 + Math.sin(w) * 0.019, 0];
      }),
      0.0011,
      STAHL,
      { k: 'b', seg: 5 }
    );
  });
  S.an({ x: 0.1, dreh: 7, z: 0.0052 }, () => {
    S.rund([0, -0.07, 0], [0, 0.012, 0], 0.0042, 0.0052, 0x7a3f2a, { seg: 10 });
    S.rund([0, 0.012, 0], [0, 0.062, 0], 0.0011, 0.0003, STAHL, { k: 'b', seg: 6 });
  });
  S.an({ x: 0.158, y: -0.01, dreh: 18 }, () =>
    S.vieleck(
      Array.from({ length: 15 }, (_, i) => {
        const w = (i / 14) * Math.PI - 0.12;
        return [Math.cos(w) * 0.034, Math.sin(w) * 0.044 - 0.012];
      }),
      0,
      0.0014,
      STAHL,
      { k: 'b' }
    )
  );
}
// the cutting wire: two wooden toggles, the wire in a loose bow between them; 0.2 wide
export function schneidedraht(S) {
  for (const [x, a] of [
    [-0.09, 12],
    [0.09, -28],
  ])
    S.an({ x, z: 0.0085, dreh: a }, () => S.rund([0, -0.03, 0], [0, 0.03, 0], 0.0085, 0.0085, 0xb98f5e, { seg: 12 }));
  S.rohr(
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return [
        -0.09 + 0.18 * t,
        0.045 * Math.sin(t * Math.PI) * Math.cos(t * 5),
        0.0085 * Math.pow(Math.abs(2 * t - 1), 6) + 0.0012,
      ];
    }),
    0.0009,
    0xa9adaf,
    { k: 'b', seg: 4 }
  );
}
// ---------------- what was turned here ----------------
// the outlines, foot to rim: [part of r, part of h] …
const FORM = {
  vase: [
    [0.46, 0],
    [0.56, 0.1],
    [0.64, 0.27],
    [0.6, 0.48],
    [0.44, 0.68],
    [0.3, 0.83],
    [0.285, 0.91],
    [0.36, 1],
  ],
  flasche: [
    [0.5, 0],
    [0.56, 0.1],
    [0.585, 0.3],
    [0.55, 0.52],
    [0.33, 0.68],
    [0.19, 0.78],
    [0.165, 0.92],
    [0.215, 1],
  ],
  schale: [
    [0.42, 0],
    [0.46, 0.08],
    [0.68, 0.3],
    [0.87, 0.6],
    [0.97, 0.85],
    [1, 1],
  ],
  becher: [
    [0.76, 0],
    [0.84, 0.06],
    [0.9, 0.35],
    [0.91, 0.7],
    [0.95, 1],
  ],
  krug: [
    [0.54, 0],
    [0.64, 0.12],
    [0.71, 0.32],
    [0.66, 0.55],
    [0.52, 0.76],
    [0.51, 0.87],
    [0.6, 1],
  ],
};
const zug4 = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
// a pot r wide and h high. stufe 'leder' (drying), 'schrueh' (fired once), 'glasur': the glaze f with its line over the bare foot, the rim breaking brown,
// o.f2 a second glaze it was dipped into upside down. Mugs and jugs have their handle at −x, the jug its lip at +x
export function gefaess(S, art, r, h, stufe, f, o = {}) {
  const P = FORM[art],
    n = P.length - 1,
    aussen = [],
    d = Math.min(0.0055, r * 0.09),
    s0 = S.z(0, 30),
    rillen = stufe === 'glasur' ? 0.0004 : 0.0008,
    N = Math.max(9, Math.round(h / 0.011));
  for (let i = 0; i <= N; i++) {
    const q = (i / N) * n,
      k = Math.min(n - 1, Math.floor(q)),
      t = q - k,
      g = j => P[Math.max(0, Math.min(n, j))],
      w = c => zug4(g(k - 1)[c], g(k)[c], g(k + 1)[c], g(k + 2)[c], t);
    aussen.push([w(0) * r + rillen * Math.sin(i * 2.4 + s0) * (i > 1 && i < N ? 1 : 0), Math.max(0, w(1)) * h]);
  }
  const fuss = aussen[0][0],
    tief = Math.max(0.3, 1 - (0.1 + 0.02 / h)),
    L0 = [
      [0, 0.0035],
      [fuss * 0.78, 0.0035],
      [fuss * 0.82, 0],
      [fuss, 0],
    ].concat(aussen.slice(1)),
    innen = aussen
      .slice()
      .reverse()
      .filter(
        ([, z], i) => i === 0 || (i % 2 === 0 && z > h * (art === 'schale' || art === 'becher' ? 0.12 : tief * 0.6))
      )
      .map(([q, z], i) => [Math.max(0.002, q - (i ? d : d * 0.55)), z - (i ? 0 : 0.0006)]);
  innen.push([0, Math.max(0.006, innen[innen.length - 1][1] - 0.004)]);
  const linie = o.linie ?? 0.13,
    welle = (w, a) =>
      Math.sin(w * 2 + s0) * 0.5 + Math.sin(w * 5 + s0 * 2) * 0.3 + (a ? Math.sin(w * 9 + s0) * 0.25 : 0),
    tonF = 0xc6ab8e,
    farbe = (x, y, z, m) => {
      const w = Math.atan2(y, x),
        t = z / h,
        rein = x * m[0] + y * m[1] < -0.02 || (m[2] > 0.5 && t < 0.9);
      if (stufe === 'leder') return L(0x857b70, 0xb1a79c, 0.2 + t * 0.55 + (rausch(w * 2 + s0, t * 5) - 0.5) * 0.5);
      if (stufe === 'schrueh') return L(0xdcc0ab, 0xeedfd2, rausch(w * 1.6 + s0, t * 4) * 1.1);
      if (!rein && t < linie + 0.035 * welle(w, 0)) return L(tonF, 0xb0917a, rausch(w * 4, t * 9));
      const dick =
          0.86 + 0.22 * rausch(w * 3 + s0, t * 7) - (rein ? 0.12 : 0) - 0.18 * Math.max(0, 1 - (t - linie) * 9),
        c = lin(o.f2 && !rein && t > 0.58 + 0.06 * welle(w, 1) ? o.f2 : f).map(v => v * dick);
      return mische(c, lin(0x7a5236), Math.max(0, Math.min(0.75, (t - 0.965) * 30)) * (rein ? 0.4 : 1));
    },
    k = stufe === 'glasur' ? 'g' : 'm',
    lippe =
      art === 'krug'
        ? (w, z) =>
            1 + 0.26 * Math.exp(-((Math.atan2(Math.sin(w), Math.cos(w)) / 0.42) ** 2)) * Math.max(0, z / h - 0.78) * 4.2
        : null;
  S.drehe(L0.concat(innen), farbe, { k, seg: r > 0.05 ? 26 : 20, j: 0.02, ...(lippe ? { form: lippe } : {}) });
  if (art === 'krug' || art === 'becher') {
    const am = z => {
        const i = aussen.findIndex(q => q[1] >= z);
        return aussen[Math.max(1, i)][0];
      },
      [zo, zu, b] = art === 'krug' ? [h * 0.86, h * 0.36, r * 0.62] : [h * 0.8, h * 0.24, r * 0.74],
      a = am(zo),
      e = am(zu);
    S.rohr(
      [
        [-a + 0.002, 0, zo],
        [-a - b * 0.55, 0, zo + h * 0.035],
        [-a - b * 0.95, 0, zo - h * 0.08],
        [-a - b, 0, (zo + zu) / 2 + h * 0.04],
        [-(a + e) / 2 - b * 0.72, 0, zu + h * 0.08],
        [-e - b * 0.22, 0, zu + h * 0.01],
        [-e + 0.002, 0, zu],
      ],
      t => (art === 'krug' ? 0.0062 : 0.0046) * (1.15 - 0.35 * Math.sin(Math.PI * t)),
      stufe === 'glasur' ? f : stufe === 'leder' ? 0x9c9287 : 0xe6d3c4,
      { k, seg: 8 }
    );
  }
}
