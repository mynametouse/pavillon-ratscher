// ===================== natur-haus2 (22.12.2026): the small things in and around the wooden house, the carport, the tin garage and the workshop – pure =====================
// Each function builds one thing into a set (garden/details_haus2_netz.js) in a frame of its own: it stands on z = 0 with its front towards +y, or hangs
// from the nail at the origin (said at the function). No brands, nothing brand-new: worn edges, uneven rows, colours that differ from piece to piece.
// Placed by garden/details_haus2.js, where a person would have left them.
import { lin, mische, rausch, TAU, V3 } from './details_haus2_netz.js';
const { norm } = V3;
const H = {
  rinde: 0x5a4a3b,
  rindeH: 0x7a6955,
  spalt: 0xc6a274,
  spaltA: 0xa68a66,
  hirn: 0xb99468,
  grau: 0x8d877c,
  brett: 0xb99b72,
  brettA: 0x9a917f,
  eisen: 0x6d7276,
  rost: 0x7b4a31,
  zink: 0xa9b0b3,
};
const L = (a, b, t) => mische(lin(a), lin(b), Math.max(0, Math.min(1, t)));
// a colour that changes softly over the thing: a towards b where the noise is high
const fleckig = (a, b, k = 6, s = 0) => {
  const A = lin(a),
    B = lin(b);
  return (x, y, z) => mische(A, B, rausch(x * k + s + z * 1.7 * k, y * k - s + z * k));
};
// a prism lying along y: outline P in (x, z), from y0 to y1
const liegend = (S, P, y0, y1, f, o) =>
  S.an({ kipp: -90 }, () =>
    S.vieleck(
      P.map(q => [q[0], -q[1]]),
      y0,
      y1,
      f,
      o
    )
  );
// ---------------- wood ----------------
// a split log lying along y (0 … l), its corner at the origin turned by chance; r the radius of the trunk it came from
export function scheit(S, l, r, o = {}) {
  const art = o.art ?? S.r(),
    B = S.r() < 0.35 ? H.rindeH : H.rinde,
    sp = S.r() < 0.4 ? H.spaltA : H.spalt,
    a = art < 0.18 ? TAU : art < 0.55 ? Math.PI * S.z(0.8, 1.05) : Math.PI * S.z(0.42, 0.62),
    n = a > 5 ? 8 : 4,
    P = [],
    seite = [];
  if (a < 5) P.push([0, 0]);
  for (let i = 0; i < n + (a < 5 ? 1 : 0); i++) {
    const w = (i / n) * a;
    P.push([Math.cos(w) * r * S.z(0.94, 1.05), Math.sin(w) * r * S.z(0.94, 1.05)]);
  }
  P.forEach((_, i) => (seite[i] = a < 5 && (i === 0 || i === P.length - 1) ? sp : B));
  const mx = P.reduce((q, p) => q + p[0], 0) / P.length,
    mz = P.reduce((q, p) => q + p[1], 0) / P.length;
  S.an({ neig: o.dreh ?? S.z(0, 360) }, () =>
    liegend(
      S,
      P.map(p => [p[0] - mx, p[1] - mz]),
      0,
      l,
      sp,
      { seite, deckel: S.r() < 0.5 ? H.hirn : H.spaltA, j: 0.16 }
    )
  );
}
// a stack of split logs: x 0 … w, y 0 … l (the logs lie along y), about h high, on two bearers
export function brennholz(S, w, h, l) {
  for (const y of [l * 0.16, l * 0.84])
    S.kasten(-0.02, w + 0.02, y - 0.04, y + 0.04, 0, 0.07, [H.grau, H.brettA], { w: 0.004 });
  let z = 0.07,
    k = 0;
  while (z < h) {
    const hr = S.z(0.082, 0.1);
    let x = S.z(0, 0.03);
    while (x < w - 0.05) {
      const r = S.z(0.05, 0.078),
        b = r * 1.55,
        oben = z + hr >= h;
      // (the top row is not full, and lies a little lower)
      if (!(oben && S.r() < 0.32))
        S.an({ x: x + b / 2, y: S.z(-0.025, 0.025), z: z + hr * (oben ? 0.32 : 0.5) }, () =>
          scheit(S, l + S.z(-0.02, 0.03), oben ? r * 0.8 : r)
        );
      x += b + 0.004;
    }
    z += hr * 0.94;
    if (++k > 20) break;
  }
  return z + 0.012; // the highest logs reach there: a tarpaulin lies on them
}
// a tarpaulin over a stack: x 0 … w, y 0 … l, the stack's top at h; it sags between the logs, its edges hang down unevenly, weighed down with a few stones
export function plane(S, w, l, h, o = {}) {
  const f = o.f || [0x46543a, 0x5d6b4c],
    ue = o.ueber ?? 0.28,
    A = lin(f[0]),
    B = lin(f[1]),
    farbe = (x, y, z) => mische(A, B, 0.35 + 0.65 * rausch(x * 3.1, y * 7 + z * 9)),
    H0 = (x, y) =>
      h +
      0.022 * Math.sin(x * 7.3 + 0.6) +
      0.018 * Math.sin(x * 17 + y * 5) -
      0.055 * Math.sin((Math.PI * x) / w) * (0.6 + 0.4 * Math.sin(y * 9)),
    L2 = l + 2 * ue;
  S.tuch(
    34,
    12,
    (u, v) => {
      const x = -0.08 + u * (w + 0.16),
        s = v * L2 - ue, // along the cloth, across the stack
        rand = Math.max(0, -s, s - l),
        y = Math.max(-0.035, Math.min(l + 0.035, s)),
        k = rand / ue,
        welle = Math.sin(x * 11 + (s < 0 ? 0 : 2)) * 0.028 * k + 0.02 * k,
        ende = Math.max(0, -x / 0.08, (x - w) / 0.08);
      return [
        x,
        s < 0 ? y - welle : s > l ? y + welle : y,
        H0(Math.max(0, Math.min(w, x)), y) - rand * (0.9 + 0.12 * Math.sin(x * 5.1 + 1)) - ende * 0.13 * (1 - k * 0.5),
      ];
    },
    farbe,
    { k: 'g', dicke: 0.004, j: 0 }
  );
  // what holds it: two bricks, a round log, a flat stone
  S.an({ x: w * 0.17, y: l * 0.45, z: h - 0.005, dreh: 12 }, () => ziegel(S));
  S.an({ x: w * 0.8, y: l * 0.55, z: h - 0.008, dreh: -20 }, () => ziegel(S, 0x9b5a45));
  S.an({ x: w * 0.5, y: l * 0.12, z: h + 0.0, dreh: 86 }, () =>
    S.rund([0, 0, 0.0], [0, -0.55, 0.01], 0.045, 0.04, H.rinde, { kf: H.hirn, seg: 8 })
  );
}
export function ziegel(S, f = 0x8d4a36) {
  S.kasten(-0.12, 0.12, -0.057, 0.057, 0, 0.068, fleckig(f, 0xa9755e, 22, S.z(0, 9)), { w: 0.003 });
}
// the chopping block: a section of a trunk, bark round it, the top grey, cracked and full of cuts
export function hackklotz(S, r = 0.25, h = 0.44) {
  const s = S.z(0, 20),
    form = w => 1 + 0.05 * Math.sin(w * 2 + s) + 0.03 * Math.sin(w * 5 + s) + 0.012 * Math.sin(w * 13);
  S.drehe(
    [
      [r * 1.07, 0],
      [r * 1.02, 0.05],
      [r, h * 0.5],
      [r * 0.985, h - 0.012],
      [r * 0.955, h],
    ],
    (x, y, z) => L(H.rinde, H.rindeH, rausch(Math.atan2(y, x) * 9 + s, z * 7) * 0.9 - (z < 0.08 ? 0.35 : 0)),
    { seg: 26, form }
  );
  const ring = [0.955, 0.8, 0.62, 0.42, 0.2, 0];
  for (let i = 0; i < 5; i++)
    S.drehe(
      [
        [r * ring[i], h],
        [r * ring[i + 1], h],
      ],
      (x, y) => L(i % 2 ? 0xa48660 : 0x8f7757, 0x6d5f4d, rausch(x * 34 + s, y * 34) * 0.8),
      { seg: 26, form, j: 0.03 }
    );
  // cuts of the axe and two drying cracks
  for (let i = 0; i < 9; i++) {
    const a = S.z(-0.5, 0.5),
      x = S.z(-0.13, 0.13),
      y = S.z(-0.13, 0.13),
      q = S.z(0.03, 0.07);
    S.stab(
      [x - Math.cos(a) * q, y - Math.sin(a) * q, h + 0.0005],
      [x + Math.cos(a) * q, y + Math.sin(a) * q, h + 0.0005],
      0.005,
      0.002,
      0x4c3f31
    );
  }
  for (const a of [0.7, 2.9])
    S.stab(
      [0.02, 0.01, h + 0.0006],
      [Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, h + 0.0006],
      0.007,
      0.002,
      0x3a3027
    );
}
// an axe stuck in a block: the edge at the origin (3 cm deep), the handle up towards +x, the blade's plane along x
export function axt(S) {
  S.an({ neig: -47, z: -0.028 }, () => {
    // head: from the edge (z 0) to the poll (z 0.19), thin in front, 3 cm at the eye; the handle runs along +x
    const K = [
      [-0.062, 0, 0.0018],
      [0.062, 0, 0.0018],
      [0.034, 0.105, 0.015],
      [-0.03, 0.105, 0.015],
      [0.03, 0.185, 0.015],
      [-0.028, 0.185, 0.015],
    ];
    const seite = (I, s) =>
      S.tuch(
        1,
        1,
        (u, v) => {
          const a = K[I[0]],
            b = K[I[1]],
            c = K[I[2]],
            d = K[I[3]],
            p = [0, 1, 2].map(i => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v);
          return [p[0], s * p[2], p[1]];
        },
        I[0] === 0 ? [0xb9bec2, 0x5a5550] : 0x514b46,
        { k: 'b' }
      );
    for (const s of [-1, 1]) {
      seite([0, 1, 2, 3], s);
      seite([3, 2, 4, 5], s);
    }
    S.kasten(-0.028, 0.03, -0.015, 0.015, 0.183, 0.187, 0x7d7a76, { k: 'b' });
    S.stab([-0.029, 0, 0.1], [-0.028, 0, 0.187], 0.03, 0.002, 0x514b46, { k: 'b', oben: [1, 0, 0] });
    S.stab([0.034, 0, 0.1], [0.03, 0, 0.187], 0.03, 0.002, 0x514b46, { k: 'b', oben: [1, 0, 0] });
    // the handle: ash, a slight curve, darker where the hands hold it
    const P = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      P.push([-0.045 + t * 0.78, 0, 0.145 + 0.022 * Math.sin(t * Math.PI * 1.35) - 0.03 * t]);
    }
    S.rohr(
      P,
      t => 0.0145 + 0.004 * Math.abs(t - 0.45) + (t > 0.94 ? 0.005 : 0),
      (x, y, z, n, t) => L(0xc79f6c, 0x8d6a44, t > 0.55 ? 0.8 : 0.15),
      { seg: 7 }
    );
  });
}
// chips and splinters lying round a block (radius R, none under it)
export function spaene(S, n, R, innen = 0.26) {
  for (let i = 0; i < n; i++) {
    const a = S.z(0, TAU),
      d = innen + (R - innen) * Math.pow(S.r(), 1.6),
      l = S.z(0.03, 0.11);
    S.an({ x: Math.cos(a) * d, y: Math.sin(a) * d, z: 0.002, dreh: S.z(0, 180), kipp: S.z(-9, 9) }, () =>
      S.kasten(
        -l / 2,
        l / 2,
        -S.z(0.006, 0.02),
        S.z(0.006, 0.02),
        0,
        S.z(0.004, 0.012),
        S.r() < 0.25 ? H.rinde : S.r() < 0.5 ? H.spaltA : 0xd2b083,
        { w: 0.003, j: 0.14 }
      )
    );
  }
}
// ---------------- metal, tools ----------------
// a galvanised bucket (r at the top), its bail lying down; o.voll: a colour of what is in it up to 3/4
export function eimer(S, r = 0.14, h = 0.25, o = {}) {
  const f = o.f || ((x, y, z) => L(0x8f979b, 0xb6bcbf, rausch(x * 40, y * 40 + z * 23)));
  S.drehe(
    [
      [0, 0.012],
      [r * 0.7, 0.012],
      [r * 0.72, 0],
      [r * 0.985, h * 0.94],
      [r * 1.03, h * 0.95],
      [r * 1.03, h],
      [r * 0.98, h],
      [r * 0.7, 0.02],
      [0, 0.02],
    ],
    f,
    { k: o.k || 'b', seg: 18 }
  );
  if (o.voll !== undefined)
    S.drehe(
      [
        [r * 0.92, h * 0.74],
        [0, h * 0.745],
      ],
      o.voll,
      { k: 'g', seg: 16 }
    );
  const P = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    P.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.0, h - 0.02 - Math.sin(a) * 0.035]);
  }
  S.rohr(P, 0.0035, 0x7f8589, { k: 'b', seg: 4 });
}
// an open paint tin with a stirred rest, runs over the rim; the brush lies across it
export function farbdose(S, f = 0xe2b92c) {
  S.drehe(
    [
      [0.085, 0],
      [0.085, 0.17],
      [0.09, 0.175],
      [0.086, 0.18],
      [0.079, 0.175],
      [0.079, 0.1],
      [0, 0.1],
    ],
    (x, y, z) =>
      z < 0.13 && z > 0.05 && Math.hypot(x, y) > 0.08
        ? L(0xe9e6da, 0xd9d5c6, 0.4)
        : L(0xaab0b3, 0x8b9194, rausch(x * 60, y * 60)),
    { k: 'b', seg: 20 }
  );
  S.drehe(
    [
      [0.08, 0.125],
      [0, 0.127],
    ],
    f,
    { k: 'g', seg: 18, j: 0 }
  );
  for (const [a, l] of [
    [0.4, 0.09],
    [0.62, 0.05],
    [3.5, 0.12],
    [3.75, 0.06],
    [5.2, 0.04],
  ])
    S.rohr(
      [0, 0.35, 0.75, 1].map(t => [Math.cos(a + t * 0.05) * 0.0885, Math.sin(a + t * 0.05) * 0.0885, 0.178 - t * l]),
      t => 0.0055 + 0.002 * t,
      f,
      { k: 'g', seg: 5, j: 0.02 }
    );
  S.an({ z: 0.182, dreh: 24, neig: 3 }, () => pinsel(S, f));
}
export function pinsel(S, f = 0xe2b92c) {
  S.rohr(
    [
      [0.02, 0, 0.008],
      [0.09, 0, 0.011],
      [0.17, 0, 0.012],
    ],
    t => 0.007 + 0.004 * Math.sin(t * 3),
    0xb0793f,
    { seg: 6, k: 'g' }
  );
  S.kasten(-0.025, 0.022, -0.024, 0.024, 0, 0.014, 0x9aa0a2, { k: 'b' });
  S.kasten(-0.078, -0.024, -0.023, 0.023, 0.001, 0.012, f, { w: 0.004 });
}
// a broom standing on its bristles, leaning towards −y by `neigung` degrees
export function besen(S, neigung = 14, l = 1.42) {
  S.an({ kipp: neigung }, () => {
    S.kasten(-0.2, 0.2, -0.03, 0.03, 0.075, 0.115, H.brett, { w: 0.003 });
    for (let i = 0; i < 15; i++) {
      const x = -0.187 + i * 0.0267;
      S.stab(
        [x, S.z(-0.004, 0.004), 0.078],
        [x + S.z(-0.012, 0.012), S.z(-0.02, 0.012), 0.0],
        0.024,
        0.045,
        [0x6d4a2a, 0x4a3320],
        { j: 0.2 }
      );
    }
    S.rund([0, 0, 0.11], [0.012, 0, l], 0.0125, 0.0115, fleckig(0xb99466, 0x8f7350, 5), { seg: 7 });
  });
}
// a cable or a hose wound up, hanging from a nail at the origin: loops of radius R below it, one end hanging out; the wall lies towards −y
export function wickel(S, R, r, f, o = {}) {
  const n = o.n || 5;
  S.rund([0, -0.02, 0], [0, 0.06, 0.012], 0.004, 0.004, H.eisen, { k: 'b', seg: 5 });
  for (let i = 0; i < n; i++) {
    const P = [],
      q = R * S.z(0.88, 1.06),
      e = S.z(1.12, 1.35),
      y = 0.012 + r + (i % 3) * r * 1.5,
      sh = S.z(-0.02, 0.02);
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + Math.PI / 2;
      P.push([
        Math.cos(a) * q + sh * (1 - Math.sin(a)) * 0.5,
        y + 0.006 * Math.sin(a * 2 + i),
        (Math.sin(a) - 1) * q * e * 0.92 + 0.006 - i * 0.002,
      ]);
    }
    S.rohr(P, r, f, { k: 'g', seg: 5, zu: true, j: 0.07 });
  }
  // the last turns wound round the bundle, and the loose end
  const zb = -R * 0.95;
  for (let i = 0; i < 3; i++) {
    const P = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      P.push([-R * 0.98 + Math.cos(a) * r * 3.2, 0.012 + r * 2.4 + Math.sin(a) * r * 3.4, zb + i * r * 2.1]);
    }
    S.rohr(P, r, f, { k: 'g', seg: 5, zu: true, j: 0.05 });
  }
  if (o.ende !== false) {
    S.rohr(
      [
        [R * 0.9, 0.03, -R * 1.2],
        [R * 1.02, 0.045, -R * 1.9],
        [R * 0.93, 0.05, -R * 2.6],
        [R * 0.99, 0.045, -R * 3.0],
      ],
      r,
      f,
      { k: 'g', seg: 5 }
    );
    if (o.stecker)
      S.rund([R * 0.99, 0.045, -R * 3.0 + 0.01], [R * 1.0, 0.046, -R * 3.0 - 0.055], 0.017, 0.02, 0x1d1c1b, {
        k: 'g',
        seg: 8,
      });
    else
      S.rund([R * 0.99, 0.045, -R * 3.0 + 0.01], [R * 1.0, 0.046, -R * 3.0 - 0.04], r * 1.35, r * 1.35, 0xb08d57, {
        k: 'b',
        seg: 8,
      });
  }
}
// ear defenders hanging on a nail at the origin by their band; the wall towards −y
export function gehoerschutz(S, f = 0xd59b22) {
  S.rund([0, -0.01, 0], [0, 0.05, 0.008], 0.004, 0.004, H.eisen, { k: 'b', seg: 5 });
  const P = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (1.08 - (1.16 * i) / 12);
    P.push([Math.cos(a) * 0.075, 0.03, -0.075 + Math.sin(a) * 0.075]);
  }
  S.rohr(P, 0.0065, 0x232220, { k: 'g', seg: 6 });
  for (const s of [-1, 1])
    S.an({ x: s * 0.076, y: 0.03, z: -0.12, dreh: s > 0 ? -90 : 90, kipp: 90 }, () => {
      S.drehe(
        [
          [0.034, -0.028],
          [0.041, -0.018],
          [0.036, 0.0],
          [0, 0.004],
        ],
        f,
        { k: 'g', seg: 14, form: w => 1 + 0.13 * Math.cos(2 * w) }
      );
      S.drehe(
        [
          [0, -0.03],
          [0.036, -0.03],
          [0.036, -0.016],
        ],
        0x2a2927,
        { seg: 14, form: w => 1 + 0.13 * Math.cos(2 * w) }
      );
    });
}
// a tin full of pencils, a folding rule and a brush
export function stiftdose(S) {
  S.drehe(
    [
      [0.036, 0],
      [0.036, 0.1],
      [0.038, 0.103],
      [0.035, 0.103],
      [0.035, 0.01],
      [0, 0.01],
    ],
    (x, y, z) => (z > 0.02 && z < 0.085 ? lin(0x3c6a55) : lin(0xa8aeb0)),
    { k: 'b', seg: 14 }
  );
  const F = [0xc9372c, 0xe0b437, 0x2e5a3c, 0x2f4f86, 0xb98a55, 0xd6d0c0];
  F.forEach((f, i) => {
    const a = i * 1.1 + 0.3,
      q = [Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0.015],
      l = S.z(0.13, 0.18),
      d = norm([Math.cos(a) * 0.17, Math.sin(a) * 0.17, 1]),
      e = [q[0] + d[0] * l, q[1] + d[1] * l, q[2] + d[2] * l];
    S.rund(q, e, 0.0038, 0.0038, f, { seg: 6, k: 'g', kappe: false });
    S.rund(e, [e[0] + d[0] * 0.014, e[1] + d[1] * 0.014, e[2] + d[2] * 0.014], 0.0038, 0.0006, [0xd8b98a, 0x2c2a28], {
      seg: 6,
    });
  });
  S.stab([0.012, -0.012, 0.012], [0.034, -0.03, 0.225], 0.03, 0.014, 0xe8cf5a, { k: 'g' });
}
// a mug with a handle, a rest of coffee in it
export function becher(S, f = 0xf0ece0, o = {}) {
  const r = 0.041,
    h = 0.092;
  S.drehe(
    [
      [0, 0],
      [r * 0.82, 0],
      [r * 0.95, 0.012],
      [r, h],
      [r * 0.93, h + 0.001],
      [r * 0.9, h * 0.62],
    ],
    o.rand ? (x, y, z) => lin(z > h - 0.012 ? o.rand : f) : f,
    { k: 'g', seg: 16, j: 0.02 }
  );
  S.drehe(
    [
      [r * 0.905, h * 0.62],
      [0, h * 0.622],
    ],
    0x2c1a10,
    { k: 'g', seg: 14, j: 0 }
  );
  const P = [];
  for (let i = 0; i <= 8; i++) {
    const a = -1.25 + (i / 8) * 2.5;
    P.push([r * 0.93 + Math.cos(a) * 0.027, 0, h * 0.5 + Math.sin(a) * 0.029]);
  }
  S.rohr(P, 0.0052, f, { k: 'g', seg: 6, j: 0.02 });
}
// a jar with screws, nails, plugs; o.haengt: screwed by its lid under a board at z = 0 (then it hangs down)
export function glas(S, art = 0, o = {}) {
  const r = 0.034,
    h = 0.095,
    IN = [
      [0x8e9396, 0x5d6266],
      [0xb58f4c, 0x7d5f2c],
      [0xa9a29a, 0x6b645c],
      [0x9c4a32, 0xc9a28a],
      [0x5c6165, 0xa9aeb1],
      [0x3e6d9a, 0xb9c4cc],
    ][art % 6],
    D = [0xb8382b, 0xd9b13b, 0x3f7a4f, 0xc9c4b6, 0x2f5a8c, 0xb07a3a][(art * 5 + 1) % 6],
    voll = 0.35 + ((art * 37) % 50) / 100,
    f = (x, y, z) =>
      z > 0.006 && z < h * voll
        ? L(IN[0], IN[1], rausch(x * 260 + art, y * 260 + z * 300))
        : L(0xb9c6c0, 0xdde5e0, rausch(x * 30, z * 30)),
    bau = () => {
      S.drehe(
        [
          [0, 0],
          [r * 0.92, 0],
          [r, 0.008],
          [r, h * 0.78],
          [r * 0.8, h * 0.92],
        ],
        f,
        { k: 'g', seg: 12, j: 0.02 }
      );
      S.drehe(
        [
          [r * 0.86, h * 0.88],
          [r * 0.88, h * 0.89],
          [r * 0.88, h + 0.002],
          [0, h + 0.004],
        ],
        D,
        { k: 'g', seg: 14 }
      );
    };
  if (o.haengt) S.an({ z: -h - 0.004 }, bau);
  else bau();
}
// a radio of the eighties: a wooden box with a cloth front, two knobs, the aerial pulled out to one side (k: how far)
export function radio(S, k = 1) {
  S.kasten(-0.17, 0.17, -0.05, 0.05, 0.008, 0.19, [0x5d3a22, 0x704a2d], { k: 'g', w: 0.001 });
  S.kasten(-0.16, 0.05, 0.05, 0.053, 0.02, 0.18, fleckig(0xb8a27c, 0x8d7a58, 90));
  S.kasten(0.06, 0.16, 0.05, 0.053, 0.1, 0.175, 0xe6e0c8, { k: 'g' });
  for (let i = 0; i < 4; i++) S.kasten(0.068, 0.152, 0.0532, 0.054, 0.112 + i * 0.016, 0.1135 + i * 0.016, 0x4a4038);
  S.kasten(0.105, 0.107, 0.0535, 0.0545, 0.103, 0.172, 0xb8301f);
  for (const x of [0.082, 0.138])
    S.rund([x, 0.052, 0.055], [x, 0.072, 0.055], 0.018, 0.016, 0xd8d0b8, { k: 'g', seg: 14 });
  for (const x of [-0.13, 0.13]) S.kasten(x - 0.015, x + 0.015, -0.03, 0.03, 0, 0.009, 0x201d1a);
  S.rund([-0.15, -0.045, 0.185], [-0.15 - 0.21 * k, -0.05, 0.185 + 0.435 * k], 0.003, 0.0018, 0xc3c8ca, {
    k: 'b',
    seg: 5,
  });
  S.kugel([-0.15 - 0.21 * k, -0.05, 0.185 + 0.435 * k], 0.0045, 0xc3c8ca, { k: 'b', n: 6, m: 4 });
  S.rohr(
    [
      [-0.1, 0, 0.188],
      [-0.08, 0, 0.215],
      [0.08, 0, 0.215],
      [0.1, 0, 0.188],
    ],
    0.006,
    0x2b2520,
    { seg: 5 }
  );
}
// a wheelbarrow standing on its wheel (+y) and its two legs; o.voll: 'laub' | 'holz'; grey zinc tub with sloping sides, blue tubes
export function schubkarre(S, o = {}) {
  const rohrf = o.rohr || 0x2f4a96,
    // the tub: bottom and rim corners [x, y, z]
    U = [
      [-0.2, -0.24, 0.31],
      [0.2, -0.24, 0.31],
      [0.17, 0.2, 0.26],
      [-0.17, 0.2, 0.26],
    ],
    O = [
      [-0.33, -0.4, 0.57],
      [0.33, -0.4, 0.57],
      [0.29, 0.47, 0.54],
      [-0.29, 0.47, 0.54],
    ],
    fz = (x, y, z) => {
      const rost = rausch(x * 13 + 4, y * 13 + z * 9);
      return rost > 0.72
        ? L(0x9ba1a3, 0x80553c, (rost - 0.72) * 3)
        : L(o.wanne ? o.wanne[0] : 0x878e91, o.wanne ? o.wanne[1] : 0xb0b6b8, rausch(x * 6, y * 6 + z * 5));
    };
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    S.tuch(
      3,
      3,
      (u, v) => [0, 1, 2].map(k => (U[i][k] * (1 - u) + U[j][k] * u) * (1 - v) + (O[i][k] * (1 - u) + O[j][k] * u) * v),
      fz,
      { k: 'b', dicke: 0.003 }
    );
    S.rund(O[i], O[j], 0.011, 0.011, 0x8f9699, { k: 'b', seg: 6 });
  }
  S.tuch(
    2,
    2,
    (u, v) => [0, 1, 2].map(k => (U[0][k] * (1 - u) + U[1][k] * u) * (1 - v) + (U[3][k] * (1 - u) + U[2][k] * u) * v),
    fz,
    { k: 'b', dicke: 0.003 }
  );
  for (const s of [-1, 1]) {
    // one tube each side: from the axle under the tub to the grip
    S.rohr(
      [
        [s * 0.055, 0.63, 0.2],
        [s * 0.13, 0.36, 0.215],
        [s * 0.2, 0.0, 0.265],
        [s * 0.245, -0.4, 0.42],
        [s * 0.27, -0.72, 0.6],
        [s * 0.275, -0.98, 0.64],
      ],
      0.0145,
      rohrf,
      { k: 'g', seg: 7 }
    );
    S.rund([s * 0.274, -0.86, 0.624], [s * 0.276, -1.0, 0.643], 0.019, 0.0185, 0x22201e, { seg: 8 });
    S.rohr(
      [
        [s * 0.235, -0.33, 0.39],
        [s * 0.225, -0.35, 0.03],
        [s * 0.225, -0.31, 0.0125],
        [s * 0.225, -0.2, 0.0125],
        [s * 0.205, -0.03, 0.27],
      ],
      0.0125,
      rohrf,
      { k: 'g', seg: 6 }
    );
  }
  S.rund([-0.225, -0.2, 0.0125], [0.225, -0.2, 0.0125], 0.011, 0.011, rohrf, { k: 'g', seg: 6 });
  rad(S, 0, 0.63, 0.2, 0.2, 0.045);
  S.rund([-0.075, 0.63, 0.2], [0.075, 0.63, 0.2], 0.009, 0.009, H.eisen, { k: 'b', seg: 6 });
  if (o.voll === 'laub') {
    const ecke = i => [0, 1, 2].map(k => U[i][k] + (O[i][k] - U[i][k]) * 0.8),
      E = [0, 1, 2, 3].map(ecke),
      hoch = (u, v) =>
        0.17 * Math.pow(16 * u * (1 - u) * v * (1 - v), 0.62) * (0.72 + 0.5 * rausch(u * 6 + 2, v * 7)) +
        0.018 * rausch(u * 23, v * 27),
      q = (u, v) => {
        const p = [0, 1, 2].map(
          k => (E[0][k] * (1 - u) + E[1][k] * u) * (1 - v) + (E[3][k] * (1 - u) + E[2][k] * u) * v
        );
        p[2] += hoch(u, v);
        return p;
      };
    S.tuch(
      15,
      20,
      q,
      (x, y, z) =>
        mische(
          L(0x6b4a26, 0x9a7434, rausch(x * 34, y * 34 + z * 22)),
          lin(0x5d6130),
          rausch(x * 11 + 5, y * 11) > 0.66 ? 0.6 : 0.05
        ),
      { beide: false, j: 0 }
    );
    for (let i = 0; i < 120; i++) {
      const p = q(S.z(0.05, 0.95), S.z(0.04, 0.96));
      S.blatt(
        [p[0], p[1], p[2] - 0.004],
        [S.z(-1, 1), S.z(-1, 1), S.z(-0.15, 0.75)],
        S.z(0.045, 0.085),
        S.z(0.025, 0.05),
        [0xa8682c, 0x84552a, 0xb08c3a, 0x7a7f38, 0x9b4a28, 0x6b4a2c][i % 6],
        { hang: S.z(-0.3, 0.4) }
      );
    }
  }
}
// an air-filled wheel standing in the plane x = cx, its axle along x
export function rad(S, cx, cy, cz, r, d) {
  const P = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    P.push([cx, cy + Math.cos(a) * (r - d), cz + Math.sin(a) * (r - d)]);
  }
  S.rohr(P, d, 0x2a2927, { seg: 8, zu: true });
  S.an({ x: cx, y: cy, z: cz, neig: 90 }, () =>
    S.drehe(
      [
        [0, -0.02],
        [0.03, -0.025],
        [r - d * 1.7, -0.02],
        [r - d * 1.7, 0.02],
        [0.03, 0.025],
        [0, 0.02],
      ],
      0xb9a43c,
      { k: 'g', seg: 16 }
    )
  );
}
// ---------------- the bicycle ----------------
// an old touring bicycle, its length along x (front wheel at +x), upright over y = 0 on z = 0
export function fahrrad(S, f = 0x2f5d52) {
  const R = 0.345,
    HR = [-0.52, R],
    VR = [0.54, R],
    T = [-0.07, 0.285], // bottom bracket
    sk = [-0.2, 0.74], // seat cluster
    k0 = [0.36, 0.8],
    k1 = [0.385, 0.68], // head tube, top and bottom
    p = (q, y = 0) => [q[0], y, q[1]],
    lack = { k: 'g', seg: 8, j: 0.02 },
    chrom = { k: 'b', seg: 6 };
  for (const [cx, cz] of [HR, VR]) {
    const ring = q =>
      Array.from({ length: 30 }, (_, i) => [cx + Math.cos((i / 30) * TAU) * q, 0, cz + Math.sin((i / 30) * TAU) * q]);
    S.rohr(ring(R - 0.017), 0.017, 0x2b2a28, { seg: 6, zu: true });
    S.rohr(ring(R - 0.04), 0.0095, 0xb4babc, { k: 'b', seg: 5, zu: true });
    S.rund([cx, -0.045, cz], [cx, 0.045, cz], 0.018, 0.018, 0x9aa0a3, chrom);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        b = a + (i % 2 ? 0.35 : -0.35),
        y = i % 4 < 2 ? 0.03 : -0.03;
      S.rund(
        [cx + Math.cos(b) * 0.018, y, cz + Math.sin(b) * 0.018],
        [cx + Math.cos(a) * (R - 0.045), 0, cz + Math.sin(a) * (R - 0.045)],
        0.0012,
        0.0012,
        0xc6cbcd,
        { k: 'b', seg: 3, kappe: false }
      );
    }
    // mudguards: a strip a little above the tyre
    const a0 = cx < 0 ? 0.35 : 0.75,
      a1 = cx < 0 ? 3.5 : 3.05;
    S.tuch(
      16,
      2,
      (u, v) => {
        const a = a0 + (a1 - a0) * u,
          q = R + 0.016 + 0.007 * Math.sin(v * Math.PI);
        return [cx + Math.cos(a) * q, (v - 0.5) * 0.05, cz + Math.sin(a) * q];
      },
      f,
      { k: 'g' }
    );
  }
  S.rund(p(k0), p(T), 0.0155, 0.0155, f, lack);
  S.rund(p([0.352, 0.79]), p(sk), 0.0145, 0.0145, f, lack);
  S.rund(p([-0.225, 0.8]), p(T), 0.0155, 0.0155, f, lack);
  S.rund(p([k0[0] - 0.01, k0[1] + 0.02]), p(k1), 0.019, 0.019, f, lack);
  for (const y of [-0.04, 0.04]) {
    S.rund(p(sk, y * 0.3), p(HR, y * 1.3), 0.008, 0.007, f, lack);
    S.rund(p(T, y * 0.8), p(HR, y * 1.3), 0.009, 0.008, f, lack);
    S.rohr(
      [p([k1[0] + 0.004, k1[1]], y * 0.6), p([0.41, 0.6], y * 1.1), p([0.47, 0.45], y * 1.15), p(VR, y * 1.15)],
      0.0095,
      f,
      { k: 'g', seg: 6 }
    );
  }
  // stem, handlebar with grips, bell, lamp
  S.rohr([p([0.355, 0.82]), p([0.338, 0.93]), p([0.36, 0.965]), p([0.4, 0.97])], 0.011, 0xb8bdbf, chrom);
  S.rohr(
    [
      [0.2, -0.29, 0.94],
      [0.28, -0.28, 0.965],
      [0.37, -0.2, 0.985],
      [0.4, -0.08, 0.972],
      [0.4, 0.08, 0.972],
      [0.37, 0.2, 0.985],
      [0.28, 0.28, 0.965],
      [0.2, 0.29, 0.94],
    ],
    0.0105,
    0xb8bdbf,
    chrom
  );
  for (const s of [-1, 1])
    S.rund([0.29, s * 0.279, 0.966], [0.185, s * 0.291, 0.936], 0.0165, 0.0165, 0x3a2b20, { seg: 8 });
  S.kugel([0.365, 0.15, 1.005], [0.024, 0.024, 0.018], 0xc9ced0, { k: 'b', n: 10, m: 5 });
  S.an({ x: 0.45, z: 0.8, neig: 90 }, () =>
    S.drehe(
      [
        [0, -0.05],
        [0.03, -0.04],
        [0.042, 0.0],
        [0.042, 0.012],
        [0, 0.014],
      ],
      (x, y, z) => lin(z > 0.0115 ? 0xe8e6d8 : 0x33312e),
      { k: 'g', seg: 14 }
    )
  );
  S.rund(p([0.38, 0.76]), p([0.43, 0.8]), 0.006, 0.006, 0x8f9598, chrom);
  // saddle on its post
  S.rund(p([-0.225, 0.79]), p([-0.25, 0.9]), 0.0115, 0.0115, 0xb8bdbf, chrom);
  S.kugel([-0.255, 0, 0.93], [0.145, 0.085, 0.036], 0x4a2f1e, {
    k: 'g',
    n: 14,
    m: 7,
    form: d => 1 - 0.32 * Math.max(0, d[0]) * Math.abs(d[1]) - (d[0] > 0.2 ? 0.4 * Math.abs(d[1]) : 0),
  });
  // cranks, chainwheel, chain guard, pedals
  S.rund([T[0], -0.06, T[1]], [T[0], 0.07, T[1]], 0.017, 0.017, 0x8c9295, chrom);
  S.an({ x: T[0], y: -0.052, z: T[1], kipp: 90 }, () =>
    S.drehe(
      [
        [0, -0.002],
        [0.088, -0.002],
        [0.088, 0.002],
        [0, 0.002],
      ],
      0x9aa0a2,
      { k: 'b', seg: 22 }
    )
  );
  S.tuch(
    8,
    1,
    (u, v) => [
      T[0] + 0.1 - u * 0.52,
      -0.066,
      T[1] - 0.03 + (T[1] < R ? u * 0.055 : 0) + (v - 0.5) * (0.17 - 0.07 * u) + 0.03,
    ],
    f,
    { k: 'g' }
  );
  for (const [s, a] of [
    [-1, -0.5],
    [1, 2.64],
  ]) {
    const e = [T[0] + Math.cos(a) * 0.165, s * 0.078, T[1] + Math.sin(a) * 0.165];
    S.stab([T[0], s * 0.074, T[1]], e, 0.012, 0.022, 0xa9aeb1, { k: 'b' });
    S.kasten(
      e[0] - 0.045,
      e[0] + 0.045,
      Math.min(e[1], e[1] + s * 0.09),
      Math.max(e[1], e[1] + s * 0.09),
      e[2] - 0.011,
      e[2] + 0.011,
      0x2a2826,
      { w: 0.002 }
    );
  }
  // the rack with an elastic strap, a red reflector
  for (const y of [-0.055, 0.0, 0.055])
    S.rohr(
      [
        [-0.26, y, 0.735],
        [-0.5, y, 0.738],
        [-0.8, y, 0.735],
      ],
      0.0045,
      0x5b5f61,
      { k: 'b', seg: 5 }
    );
  for (const x of [-0.3, -0.52, -0.79])
    S.rund([x, -0.06, 0.736], [x, 0.06, 0.736], 0.0045, 0.0045, 0x5b5f61, { k: 'b', seg: 5 });
  for (const s of [-1, 1])
    S.rund([-0.6, s * 0.058, 0.735], [HR[0], s * 0.055, HR[1]], 0.004, 0.004, 0x5b5f61, { k: 'b', seg: 5 });
  S.stab([-0.803, 0, 0.56], [-0.78, 0, 0.6], 0.04, 0.012, 0xa8201a, { k: 'g' });
}
// ---------------- plants where no mower gets ----------------
// (W { zu: [x, y], frei }: a wall `frei` metres away in the direction zu – what grows beside it ends before it: leaves stay shorter there, blades bend
// away. Without it they came out on the other side: green tips behind the workshop's bench)
// a nettle: a square stem, leaves in pairs, each pair turned by 90° to the one below, toothed look by two tones; about h high
export function nessel(S, h = 0.6, W = null) {
  const a0 = S.z(0, TAU);
  let sx = S.z(-0.1, 0.1),
    sy = S.z(-0.1, 0.1);
  if (W) {
    const k = (sx * W.zu[0] + sy * W.zu[1]) * h,
      m = Math.max(0, W.frei - 0.03);
    if (k > m) {
      sx -= ((k - m) / h) * W.zu[0];
      sy -= ((k - m) / h) * W.zu[1];
    }
  }
  const q = t => [sx * h * t * t, sy * h * t * t, h * t],
    n = Math.max(4, Math.round(h / 0.062)),
    F = [0x3c5a2b, 0x4a6b33, 0x35512a, 0x557a3a];
  S.rohr([q(0), q(0.35), q(0.7), q(1)], t => 0.0035 * (1 - 0.6 * t), 0x55603a, { seg: 3, kappe: false });
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 0.15),
      a = a0 + i * 1.571,
      l = h * 0.16 * (1.2 - 0.62 * t) + 0.026,
      p = q(t);
    for (const s of [0, Math.PI]) {
      const b = a + s + S.z(-0.18, 0.18),
        auf = S.z(0.05, 0.5),
        // how long the leaf may be: the wall's distance from its place on the stem against what its tip or its broad side reaches that way
        k = W ? Math.cos(b) * W.zu[0] + Math.sin(b) * W.zu[1] : 0,
        c = Math.max(k, 0.38 * k + 0.3 * Math.sqrt(1 - Math.min(1, k * k))),
        m = W && c > 0.02 ? Math.min(l, (W.frei - p[0] * W.zu[0] - p[1] * W.zu[1] - 0.008) / c) : l;
      if (m < 0.03) continue;
      S.blatt(p, [Math.cos(b), Math.sin(b), auf], m, m * 0.6, F[(i + (s ? 1 : 0)) % 4], { hang: 0.42 });
    }
  }
}
// a tuft of grass: n blades from one spot, bent outwards
export function grasbuschel(S, h = 0.32, n = 11, f = [0x54722f, 0x8a9a4a], W = null) {
  for (let i = 0; i < n; i++) {
    const a = S.z(0, TAU),
      l = h * S.z(0.55, 1.1),
      b = S.z(0.004, 0.0075),
      w = S.z(0.15, 0.62),
      x0 = S.z(-0.035, 0.035),
      y0 = S.z(-0.035, 0.035),
      k0 = W ? Math.cos(a) * W.zu[0] + Math.sin(a) * W.zu[1] : 0,
      um = W && k0 > 0 && k0 * l * w + 0.045 > W.frei ? 2 * k0 : 0, // (away from the wall)
      c = Math.cos(a) - um * (W ? W.zu[0] : 0),
      s = Math.sin(a) - um * (W ? W.zu[1] : 0);
    S.tuch(
      1,
      3,
      (u, v) => {
        const d = l * w * v * v,
          k = (u - 0.5) * b * 2 * (1 - 0.85 * v);
        return [x0 + c * d - s * k, y0 + s * d + c * k, l * v * (1 - 0.22 * w * v)];
      },
      f,
      { j: 0.2 }
    );
  }
}
// a strip where no mower gets, along the points P (the wall on the left of the way, o.wand metres from the line – less than 0: the line runs under it):
// grass everywhere, nettles in groups, `dicht` per metre
export function saum(S, P, o = {}) {
  const tief = o.tief ?? 0.22,
    dicht = o.dicht ?? 9,
    hoch = o.hoch ?? 0.55;
  for (let i = 0; i + 1 < P.length; i++) {
    const [x0, y0] = P[i],
      [x1, y1] = P[i + 1],
      l = Math.hypot(x1 - x0, y1 - y0),
      ux = (x1 - x0) / l,
      uy = (y1 - y0) / l,
      n = Math.round(l * dicht);
    for (let k = 0; k < n; k++) {
      const s = ((k + S.r()) / n) * l,
        g = rausch(s * 1.7 + i * 9.1 + (o.seed || 0), 3.3), // groups: thick and thin places
        d = Math.max(Math.pow(S.r(), 1.4) * tief, o.wand === undefined ? 0 : 0.045 - o.wand),
        x = x0 + ux * s + uy * d,
        y = y0 + uy * s - ux * d,
        W = o.wand === undefined ? null : { zu: [-uy, ux], frei: d + o.wand };
      if (o.frei && o.frei(x, y)) continue;
      if (g > 0.5 && S.r() < (o.nessel ?? 0.6))
        S.an({ x, y, z: -0.01 }, () => nessel(S, hoch * S.z(0.5, 1.15) * (0.7 + 0.5 * g), W));
      else if (g > 0.22)
        S.an({ x, y, z: -0.01 }, () =>
          grasbuschel(
            S,
            S.z(0.16, 0.36) * (0.7 + 0.5 * g),
            8 + Math.floor(S.r() * 5),
            S.r() < 0.3 ? [0x7c7a3e, 0xb3a56a] : undefined,
            W
          )
        );
    }
  }
}
// ---------------- animals and their traces ----------------
// a swallow's nest: a cup of mud pellets at a beam: the wall towards −y, its rim at z 0.1, the bottom at 0
export function schwalbennest(S) {
  const s = S.z(0, 9);
  S.drehe(
    [
      [0.012, 0],
      [0.05, 0.012],
      [0.077, 0.042],
      [0.086, 0.078],
      [0.084, 0.1],
      [0.073, 0.099],
      [0.066, 0.075],
      [0.03, 0.055],
      [0, 0.052],
    ],
    (x, y, z) => L(0x6f5d49, 0x9b8a70, rausch(Math.atan2(y, x) * 14 + s, z * 95)),
    { seg: 20, form: (w, z) => 1 + 0.07 * (rausch(w * 9 + s, z * 90) - 0.5), a0: -0.25, bogen: Math.PI + 0.5 }
  );
  for (let i = 0; i < 12; i++) {
    const a = S.z(0.1, Math.PI - 0.1),
      z = S.z(0.05, 0.1);
    S.stab(
      [Math.cos(a) * 0.078, Math.sin(a) * 0.078, z],
      [Math.cos(a + 0.3) * 0.097, Math.sin(a + 0.3) * 0.097, z - S.z(0.01, 0.05)],
      0.0016,
      0.0016,
      0xc2ab72
    );
  }
  // two feathers in the lining
  S.blatt([0.02, 0.03, 0.086], [0.4, 0.5, 0.5], 0.05, 0.014, 0xe9e6dc);
  S.blatt([-0.03, 0.04, 0.086], [-0.6, 0.3, 0.6], 0.045, 0.012, 0xd8d3c6);
}
// a wasps' nest of grey paper hanging from z = 0 on a short stalk, its shells in wavy bands, the hole at the bottom
export function wespennest(S, r = 0.065) {
  const s = S.z(0, 9);
  S.drehe(
    [
      [0.012, 0],
      [0.014, -0.012],
      [r * 0.55, -0.02],
      [r * 0.92, -0.045],
      [r, -0.08],
      [r * 0.85, -0.118],
      [r * 0.45, -0.143],
      [r * 0.2, -0.146],
      [r * 0.16, -0.136],
      [0, -0.13],
    ].reverse(),
    (x, y, z) => {
      const b = Math.sin(z * 420 + 2.4 * Math.sin(Math.atan2(y, x) * 2 + s));
      return z > -0.137 && Math.hypot(x, y) < r * 0.19 ? lin(0x2a2622) : L(0x9d968a, 0xc9c2b2, 0.5 + 0.5 * b);
    },
    { seg: 18, form: w => 1 + 0.05 * Math.sin(w * 3 + s) }
  );
}
// a cat asleep, curled up on its side: about 36 × 32 cm, lying on z = 0; grey tabby with a light muzzle
export function katze(S) {
  const st = (x, y, z, w) => {
      const k = Math.sin(w * 24 + 1.7 * Math.sin(z * 38));
      return L(0x857b6e, 0x3d3832, (k > 0.2 ? 0.78 : 0.1) * (z > 0.045 ? 1 : 0.45));
    },
    o = { n: 14, m: 9, j: 0.02 };
  // the back: a thick crescent from the neck round to the rump
  const P = [];
  for (let i = 0; i <= 20; i++) {
    const a = 0.62 + (i / 20) * 4.55;
    P.push([Math.cos(a) * 0.108, Math.sin(a) * 0.094, 0.058 + 0.014 * Math.sin((i / 20) * Math.PI)]);
  }
  S.rohr(
    P,
    t => 0.04 + 0.031 * Math.sin(Math.min(1, 0.1 + t * 1.05) * Math.PI * 0.8),
    (x, y, z) => st(x, y, z, Math.atan2(y, x)),
    { seg: 11, j: 0.02 }
  );
  // the haunch, the belly inside the curl, the paws under the chin
  S.kugel([0.03, -0.078, 0.056], [0.078, 0.06, 0.055], (x, y, z) => st(x, y, z, x * 5 + y * 3), o);
  S.kugel([0, 0, 0.04], [0.075, 0.062, 0.042], 0xa79d8e, o);
  S.rohr(
    [
      [0.045, 0.03, 0.022],
      [0.085, 0.012, 0.02],
      [0.118, -0.024, 0.019],
    ],
    t => 0.019 - 0.002 * t,
    0x9d9384,
    { seg: 7 }
  );
  S.kugel([0.12, -0.028, 0.019], [0.023, 0.02, 0.018], 0xd9d2c4, { n: 8, m: 6, j: 0.02 });
  // the head laid on them: skull, muzzle, ears, shut eyes, nose, whiskers
  S.an({ x: 0.118, y: 0.028, z: 0.07, dreh: 286, neig: 13, kipp: -12 }, () => {
    S.kugel(
      [0, 0, 0],
      [0.052, 0.049, 0.043],
      (x, y, z) => (x > 0.03 && z < 0.002 ? lin(0xe4ded2) : st(x, y, z + 0.05, y * 5 + 0.6)),
      { n: 16, m: 10, j: 0.02 }
    );
    S.kugel([0.041, 0, -0.013], [0.022, 0.025, 0.016], 0xe4ded2, { n: 10, m: 6, j: 0.02 });
    S.kugel([0.062, 0, -0.005], [0.004, 0.0055, 0.0035], 0xb0766c, { n: 6, m: 4 });
    for (const s of [-1, 1]) {
      // an ear: an open triangle, light inside
      const e = [
        [0.012, s * 0.014, 0.039],
        [-0.012, s * 0.045, 0.024],
        [-0.004, s * 0.044, 0.072],
      ];
      S.tuch(
        3,
        3,
        (u, v) => {
          const p = [0, 1, 2].map(i => (e[0][i] * (1 - u) + e[1][i] * u) * (1 - v) + e[2][i] * v);
          return [p[0] - 0.012 * Math.sin(u * Math.PI) * (1 - v), p[1], p[2]];
        },
        (x, y, z, n) => (n[0] > 0.1 ? lin(0xb98f82) : lin(0x5f574c)),
        { j: 0.02, dicke: 0.002 }
      );
      S.rohr(
        [
          [0.039, s * 0.013, 0.013],
          [0.0435, s * 0.021, 0.0085],
          [0.037, s * 0.031, 0.0115],
        ],
        0.0015,
        0x25211d,
        { seg: 4 }
      );
      for (const k of [0, 1, 2])
        S.rund(
          [0.054, s * 0.012, -0.012 + k * 0.004],
          [0.062, s * 0.07, -0.022 + k * 0.014],
          0.0006,
          0.0003,
          0xe9e6de,
          { seg: 3, kappe: false }
        );
    }
  });
  // the tail laid round the outside up to the nose
  const Q = [];
  for (let i = 0; i <= 15; i++) {
    const t = i / 15,
      a = 5.1 + t * 1.32;
    Q.push([
      Math.cos(a) * (0.13 + 0.045 * Math.min(1, t * 3)),
      Math.sin(a) * (0.125 + 0.02 * Math.min(1, t * 3)),
      0.03 - 0.011 * Math.min(1, t * 3),
    ]);
  }
  S.rohr(
    Q,
    t => 0.0215 - 0.007 * t,
    (x, y, z, n, t) => L(0x857b6e, 0x35302b, Math.sin(t * 36) > 0 || t > 0.85 ? 0.9 : 0.08),
    { seg: 8 }
  );
}
// a nesting box: finished (o.fertig, hanging at a wall towards −y from its back board) or in the making: its parts on the bench
export function nistkasten(S, o = {}) {
  const f = o.f || H.brett,
    g = { w: 0.0015 };
  if (o.fertig) {
    S.kasten(-0.05, 0.05, 0, 0.018, -0.09, 0.36, f, g);
    S.kasten(-0.07, 0.07, 0.018, 0.036, 0, 0.27, f, g);
    for (const s of [-1, 1]) S.kasten(s > 0 ? 0.07 : -0.088, s > 0 ? 0.088 : -0.07, 0.018, 0.17, 0, 0.255, f, g);
    S.kasten(-0.07, 0.07, 0.152, 0.17, 0, 0.235, f, g);
    S.kasten(-0.07, 0.07, 0.036, 0.152, 0, 0.016, f, g);
    S.stab([0, 0.012, 0.29], [0, 0.23, 0.235], 0.23, 0.018, o.dach || 0x4f5a45, { w: 0.001 });
    S.rund([0, 0.168, 0.165], [0, 0.1712, 0.165], 0.0165, 0.0165, 0x1c1815, { seg: 14 });
    S.rund([0, 0.165, 0.115], [0, 0.215, 0.12], 0.005, 0.005, H.spalt, { seg: 6 });
    for (const z of [-0.07, 0.34]) S.rund([0, 0.017, z], [0, 0.021, z], 0.006, 0.006, H.eisen, { k: 'b', seg: 7 });
  } else {
    // floor, back and one side glued and standing, the front with its hole and the roof lying beside them, the other side in the clamp
    S.kasten(-0.088, 0.088, -0.07, 0.07, 0, 0.018, f, g);
    S.kasten(-0.088, -0.07, -0.07, 0.07, 0.018, 0.25, f, g);
    S.kasten(-0.07, 0.07, -0.088, -0.07, 0, 0.27, f, g);
    S.an({ x: 0.25, y: 0.02, dreh: 14 }, () => {
      S.kasten(-0.07, 0.07, -0.118, 0.118, 0, 0.018, f, g);
      S.rund([0, 0.045, 0.018], [0, 0.045, 0.0186], 0.0165, 0.0165, 0x3a2f25, { seg: 14 });
    });
    S.an({ x: 0.24, y: -0.015, z: 0.018, dreh: -22 }, () => S.kasten(-0.115, 0.115, -0.09, 0.09, 0, 0.018, H.spalt, g));
    S.an({ x: -0.24, y: 0.05, dreh: 74 }, () => S.kasten(-0.12, 0.12, -0.076, 0.076, 0, 0.018, f, g));
    // a little bottle of wood glue lying by, a drop at its tip
    S.an({ x: -0.06, y: 0.16, z: 0.021, dreh: 160 }, () => {
      S.rund([0, 0, 0], [0.11, 0, 0], 0.021, 0.021, 0xe8e4d6, { k: 'g', seg: 10 });
      S.rund([0.11, 0, 0], [0.145, 0, -0.004], 0.012, 0.004, 0xc8402c, { k: 'g', seg: 8 });
    });
  }
}
// ---------------- the workbench ----------------
// an end-grain board glued up and drying in three bar clamps: about 46 × 34 cm, on battens
export function leimling(S) {
  const nx = 9,
    ny = 7,
    a = 0.05,
    x0 = (-nx * a) / 2,
    y0 = (-ny * a) / 2,
    zb = 0.04,
    d = 0.042;
  for (const x of [-0.17, 0.17]) S.kasten(x - 0.02, x + 0.02, -0.3, 0.3, 0, 0.02, H.brettA, { w: 0.002 });
  const W = [0xd9b98a, 0x6b4428, 0xc99a63, 0x7d5232, 0xe0c69a];
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < ny; k++)
      S.kasten(
        x0 + i * a,
        x0 + (i + 1) * a - 0.0006,
        y0 + k * a,
        y0 + (k + 1) * a - 0.0006,
        zb,
        zb + d + S.z(-0.001, 0.001),
        W[(i + (k % 2) * 2 + ((i * k) % 3)) % 5],
        { j: 0.09 }
      );
  // glue squeezed out of the joints
  for (let i = 0; i < 26; i++) {
    const x = x0 + (1 + Math.floor(S.r() * (nx - 1))) * a,
      y = S.z(y0 + 0.01, -y0 - 0.01);
    S.kugel([x, y, zb + d], [0.0035, S.z(0.004, 0.011), 0.0028], 0xe6dcc0, { k: 'g', n: 6, m: 4 });
  }
  // the clamps: a bar under or over the board, a fixed and a sliding head, the spindle with its wooden grip
  [
    [-0.17, 0.02],
    [0.0, zb + d + 0.004],
    [0.17, 0.02],
  ].forEach(([x, z], i) => {
    S.kasten(x - 0.013, x + 0.013, -0.34, 0.36, z, z + 0.007, 0x7f868a, { k: 'b' });
    const zk = i === 1 ? [zb - 0.004, z + 0.02] : [z - 0.004, zb + d + 0.004];
    S.kasten(x - 0.019, x + 0.019, y0 - 0.035, y0 - 0.001, zk[0], zk[1], 0x9d2a20, { k: 'g', w: 0.001 });
    S.kasten(x - 0.019, x + 0.019, -y0 + 0.02, -y0 + 0.055, zk[0], zk[1], 0x9d2a20, { k: 'g', w: 0.001 });
    const zs = zb + d / 2;
    S.rund([x, -y0 + 0.001, zs], [x, -y0 + 0.14, zs], 0.006, 0.006, 0x8e9497, { k: 'b', seg: 7 });
    S.rund([x, -y0 + 0.001, zs], [x, -y0 + 0.008, zs], 0.015, 0.015, 0x5b5f61, { k: 'b', seg: 9 });
    S.rund([x, -y0 + 0.13, zs], [x, -y0 + 0.235, zs], 0.014, 0.0165, 0xb07a44, { k: 'g', seg: 9 });
  });
}
// shavings from the plane, curled up, lying about within R (thinner outwards)
export function hobelspaene(S, n, R) {
  for (let i = 0; i < n; i++) {
    const a = S.z(0, TAU),
      d = R * Math.pow(S.r(), 0.8),
      r0 = S.z(0.009, 0.02),
      b = S.z(0.012, 0.035),
      win = S.z(3.6, 8.5),
      f = [0xe2c48f, 0xd3ad74, 0xc89a62, 0xead6ad][i % 4];
    S.an(
      { x: Math.cos(a) * d, y: Math.sin(a) * d, z: r0 * 0.95 + S.z(0, 0.012), dreh: S.z(0, 360), kipp: S.z(-14, 14) },
      () =>
        S.tuch(
          Math.round(win * 1.6),
          1,
          (u, v) => {
            const w = u * win,
              q = r0 * (1 - 0.42 * u);
            return [Math.cos(w) * q, (v - 0.5) * b + u * 0.012, Math.sin(w) * q];
          },
          f,
          { j: 0.12 }
        )
    );
  }
}
// a box of offcuts: strips and blocks standing and lying in a crate of slats (0.5 × 0.36 × 0.3)
export function restekiste(S) {
  kiste(S, 0.5, 0.36, 0.3);
  for (let i = 0; i < 17; i++) {
    const x = S.z(-0.2, 0.2),
      y = S.z(-0.13, 0.13),
      l = S.z(0.2, 0.55),
      w = S.z(0.018, 0.05),
      f = [0xd9b98a, 0x7d5232, 0xc99a63, 0xe0c69a, 0xa98a62][i % 5];
    S.stab([x, y, 0.02], [x + S.z(-0.09, 0.09), y + S.z(-0.07, 0.07), 0.02 + l], w, S.z(0.012, 0.04), f, {
      w: 0.0015,
      j: 0.1,
    });
  }
}
// a crate of slats, open at the top, standing on z = 0 (w × d × h)
export function kiste(S, w = 0.5, d = 0.36, h = 0.28, f = H.brett) {
  const g = { w: 0.003, j: 0.12 };
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      S.kasten(
        sx * (w / 2 - 0.03) - 0.014,
        sx * (w / 2 - 0.03) + 0.014,
        sy * (d / 2 - 0.024) - 0.014,
        sy * (d / 2 - 0.024) + 0.014,
        0,
        h,
        f,
        g
      );
  const n = 3,
    b = h / n - 0.018;
  for (let i = 0; i < n; i++) {
    const z = 0.004 + (i * h) / n;
    for (const s of [-1, 1]) {
      S.kasten(-w / 2, w / 2, s > 0 ? d / 2 - 0.01 : -d / 2, s > 0 ? d / 2 : -d / 2 + 0.01, z, z + b, f, g);
      S.kasten(
        s > 0 ? w / 2 - 0.01 : -w / 2,
        s > 0 ? w / 2 : -w / 2 + 0.01,
        -d / 2 + 0.01,
        d / 2 - 0.01,
        z,
        z + b,
        f,
        g
      );
    }
  }
  for (let i = 0; i < 4; i++)
    S.kasten(
      -w / 2 + 0.01,
      w / 2 - 0.01,
      -d / 2 + 0.014 + (i * (d - 0.02)) / 4,
      -d / 2 + 0.006 + ((i + 1) * (d - 0.02)) / 4,
      0.004,
      0.013,
      f,
      g
    );
}
// ---------------- to sit, to wear ----------------
// a green plastic garden chair in one piece (as beside the caravan on the photos), front towards +y, seat 42 cm high
export function plastikstuhl(S, f = 0x3f7a52) {
  const k = { k: 'g', j: 0.02, dicke: 0.007 },
    F = (x, y, z) => L(f, 0x76a184, 0.55 * rausch(x * 5 + 2, y * 5 + z * 3)); // faded in the sun
  // seat, a little hollow; the back in slats, leaning
  S.tuch(
    8,
    8,
    (u, v) => {
      const x = (u - 0.5) * (0.43 - 0.03 * (1 - v)),
        y = -0.2 + v * 0.42;
      return [
        x,
        y,
        0.42 + 0.02 * v - 0.022 * (1 - (2 * u - 1) ** 2) * Math.sin(Math.PI * v) - (v > 0.86 ? (v - 0.86) * 0.22 : 0),
      ];
    },
    F,
    k
  );
  for (let i = 0; i < 6; i++) {
    const u0 = (i + 0.14) / 6,
      u1 = (i + 0.86) / 6;
    S.tuch(
      1,
      6,
      (u, v) => {
        const x = ((u ? u1 : u0) - 0.5) * (0.41 + 0.05 * v);
        return [x, -0.193 - 0.145 * v - 0.012 * Math.sin(v * 3) + 0.36 * x * x * v, 0.412 + v * 0.425];
      },
      F,
      k
    );
  }
  S.rohr(
    [
      [-0.235, -0.31, 0.79],
      [-0.16, -0.345, 0.835],
      [0, -0.36, 0.85],
      [0.16, -0.345, 0.835],
      [0.235, -0.31, 0.79],
    ],
    0.014,
    F,
    { k: 'g', seg: 6 }
  );
  for (const s of [-1, 1]) {
    S.rohr(
      [
        [s * 0.235, -0.31, 0.79],
        [s * 0.235, -0.24, 0.66],
        [s * 0.245, -0.06, 0.645],
        [s * 0.25, 0.14, 0.64],
        [s * 0.245, 0.2, 0.61],
      ],
      0.0165,
      F,
      { k: 'g', seg: 6 }
    );
    // legs, wide at the seat, splayed
    S.rund([s * 0.262, 0.245, 0], [s * 0.235, 0.19, 0.62], 0.015, 0.024, F, { k: 'g', seg: 6 });
    S.rund([s * 0.25, -0.33, 0], [s * 0.225, -0.2, 0.45], 0.015, 0.024, F, { k: 'g', seg: 6 });
    S.rund([s * 0.225, -0.2, 0.42], [s * 0.232, -0.3, 0.78], 0.02, 0.015, F, { k: 'g', seg: 6 });
  }
  for (const y of [-0.19, 0.2]) S.stab([-0.225, y, 0.4], [0.225, y, 0.4], 0.012, 0.045, F, { k: 'g' });
}
// one wellington boot standing with its toe towards +y; s −1 left, +1 right
export function stiefel(S, s = 1, f = 0x36483a) {
  const g = (x, y, z) =>
    z < 0.09 && rausch(x * 40, y * 40 + z * 30) > 0.45 ? L(f, 0x7a6a50, 0.75) : L(f, 0x4d6152, rausch(x * 12, z * 9));
  S.drehe(
    [
      [0.05, 0.06],
      [0.049, 0.14],
      [0.056, 0.24],
      [0.06, 0.315],
      [0.0625, 0.32],
      [0.0575, 0.322],
      [0.053, 0.24],
      [0.045, 0.14],
    ],
    g,
    { k: 'g', seg: 14, form: w => 1 + 0.1 * Math.abs(Math.sin(w)) }
  );
  S.kugel([s * 0.006, 0.075, 0.048], [0.05, 0.135, 0.05], g, {
    k: 'g',
    n: 14,
    m: 8,
    form: d => (d[2] < -0.3 ? 0.97 : 1),
  });
  S.kugel([0, -0.012, 0.055], [0.05, 0.058, 0.058], g, { k: 'g', n: 12, m: 7 });
  S.an({ z: 0 }, () => {
    const P = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      P.push([
        Math.cos(a) * (0.043 + (Math.sin(a) > 0 ? 0.008 : 0)) + (Math.sin(a) > 0.2 ? s * 0.006 : 0),
        0.058 + Math.sin(a) * 0.145,
      ]);
    }
    S.vieleck(P, 0, 0.018, 0xa58a5c, { k: 'g' });
  });
}
// a plank on two sections of a trunk, along x (w long), 0.3 deep: a bench made in five minutes
export function klotzbank(S, w = 1.5) {
  for (const x of [-w / 2 + 0.24, w / 2 - 0.22])
    S.an({ x, y: S.z(-0.02, 0.02) }, () => {
      const r = S.z(0.14, 0.165),
        s = S.z(0, 9);
      S.drehe(
        [
          [r * 1.04, 0],
          [r, 0.1],
          [r * 0.99, 0.36],
          [0, 0.36],
        ],
        (px, py, z) =>
          z > 0.359
            ? L(H.hirn, 0x8a7458, rausch(px * 30, py * 30))
            : L(H.rinde, H.rindeH, rausch(Math.atan2(py, px) * 8 + s, z * 6)),
        { seg: 16, form: a => 1 + 0.05 * Math.sin(a * 2 + s) + 0.02 * Math.sin(a * 7) }
      );
    });
  const f = (x, y, z) => L(0xa8967a, 0x867a68, rausch(x * 1.6, y * 48) * 0.75 + 0.25 * rausch(x * 9, y * 90));
  S.tuch(
    16,
    6,
    (u, v) => [
      (u - 0.5) * w,
      (v - 0.5) * 0.3 + 0.004 * Math.sin(u * 9),
      0.36 + 0.045 + 0.004 * Math.sin(u * 4 + v * 2),
    ],
    f,
    { beide: false }
  );
  S.tuch(
    16,
    1,
    (u, v) => [(u - 0.5) * w, -0.15 + 0.004 * Math.sin(u * 9), 0.36 + v * (0.045 + 0.004 * Math.sin(u * 4))],
    f,
    { beide: false }
  );
  S.tuch(
    16,
    1,
    (u, v) => [
      (0.5 - u) * w,
      0.15 + 0.004 * Math.sin((1 - u) * 9),
      0.36 + v * (0.045 + 0.004 * Math.sin((1 - u) * 4 + 2)),
    ],
    f,
    { beide: false }
  );
  for (const s of [-1, 1])
    S.tuch(
      4,
      1,
      (u, v) => [s * w * 0.5, s * (u - 0.5) * 0.3 + 0.004 * Math.sin(s > 0 ? 9 : 0), 0.36 + v * 0.045],
      H.hirn,
      { beide: false }
    );
  S.tuch(1, 1, (u, v) => [(u - 0.5) * w, (0.5 - v) * 0.3, 0.36], 0x7a6d5a, { beide: false });
}
// a horseshoe nailed up open end upwards, the wall towards −y, its middle at the origin
export function hufeisen(S) {
  const P = [];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (i / 14 - 0.5) * 4.7;
    P.push([Math.cos(a) * 0.052 * (1 - 0.12 * Math.max(0, Math.sin(a))), 0.008, Math.sin(a) * 0.062]);
  }
  S.rohr(P, t => 0.0085 + 0.002 * Math.sin(t * Math.PI), fleckig(0x6b4a38, 0x4a4644, 70), { k: 'b', seg: 5 });
}
// a grey steel gas bottle with its collar, 11 kg
export function gasflasche(S, f = 0x8b8f8d) {
  S.drehe(
    [
      [0.13, 0],
      [0.13, 0.03],
      [0.118, 0.035],
      [0.15, 0.075],
      [0.15, 0.4],
      [0.138, 0.455],
      [0.095, 0.495],
      [0.03, 0.505],
      [0.03, 0.55],
      [0, 0.55],
    ],
    (x, y, z) => (rausch(Math.atan2(y, x) * 5, z * 14) > 0.76 || z < 0.05 ? L(f, 0x7b4a31, 0.55) : lin(f)),
    { k: 'g', seg: 20 }
  );
  S.drehe(
    [
      [0.075, 0.49],
      [0.078, 0.6],
      [0.073, 0.6],
      [0.07, 0.49],
    ],
    f,
    { k: 'g', seg: 16, a0: 0.5, bogen: 5.2 }
  );
}
// ---------------- at the tin garage and the workshop ----------------
// an old wooden ladder hanging lengthwise on two hooks: along x (0 … l), the wall towards −y, its upper rail at z = 0; n rungs
export function holzleiter(S, l = 2.9, n = 9) {
  const f = (x, y, z) => L(0x9a8a70, 0x6f665a, rausch(x * 3 + 2, z * 40 + y * 60));
  for (const z of [-0.03, -0.4]) S.stab([0, 0.05, z], [l, 0.05, z - 0.004], 0.028, 0.062, f, { w: 0.003 });
  for (let i = 0; i < n; i++) {
    const x = 0.17 + (i * (l - 0.34)) / (n - 1);
    S.rund([x, 0.05, -0.02], [x + S.z(-0.004, 0.004), 0.05, -0.41], 0.0145, 0.0145, f, { seg: 7 });
  }
  for (const x of [l * 0.2, l * 0.82])
    S.rohr(
      [
        [x, -0.02, -0.062],
        [x, 0.03, -0.066],
        [x, 0.075, -0.064],
        [x, 0.083, -0.045],
        [x, 0.083, 0.0],
      ],
      0.006,
      H.rost,
      { k: 'b', seg: 6 }
    );
}
// old plain tiles stood on edge in a row, leaning against each other along x, the wall towards −y
export function dachziegel(S, n = 15) {
  let x = 0;
  for (let i = 0; i < n; i++) {
    const f = [0x9a4f38, 0x86452f, 0xa8604a, 0x7a4434][Math.floor(S.r() * 4)];
    S.an({ x, y: S.z(0.0, 0.012), neig: 9 + S.z(-1.5, 1.5) }, () => {
      S.kasten(
        0,
        0.013,
        0.004,
        0.182,
        0,
        0.36,
        (px, y, z) =>
          z < 0.05 || rausch(y * 30 + i, z * 22) > 0.74
            ? L(f, 0x55603a, 0.6)
            : L(f, 0x6b4a3c, rausch(y * 18, z * 14 + i)),
        { w: 0.002 }
      );
    });
    x += S.z(0.0165, 0.021);
  }
  S.an({ x: x + 0.075, y: 0.1, dreh: 82 }, () => ziegel(S, 0x8d4a36));
  return x;
}
// a braid of onions hanging from a nail at the origin
export function zwiebelzopf(S) {
  const P = [];
  for (let i = 0; i <= 8; i++) P.push([0.006 * Math.sin(i * 1.7), 0.006 * Math.cos(i * 2.1), -i * 0.062]);
  S.rohr(
    P,
    t => 0.016 * (1 - 0.25 * t),
    (x, y, z) => L(0xc4aa70, 0x9a8250, 0.5 + 0.5 * Math.sin(z * 170)),
    { seg: 6 }
  );
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      z = -0.09 - i * 0.029,
      r = S.z(0.027, 0.036);
    S.an(
      { x: Math.cos(a) * (0.007 + r), y: Math.sin(a) * (0.007 + r), z, dreh: (a * 180) / Math.PI, neig: S.z(-25, 10) },
      () => {
        S.kugel(
          [0, 0, 0],
          [r, r, r * 0.92],
          (x, y, q) => L(0xb87333, 0xd8a259, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 13)),
          { k: 'g', n: 10, m: 7, form: d => 1 + (d[2] > 0.75 ? (d[2] - 0.75) * 1.1 : 0) }
        );
      }
    );
  }
}
// sawdust swept together (r wide), its foot run out
export function haufen(S, r = 0.24, h = 0.11, f = [0xd9bd8c, 0xb99459]) {
  const s = S.z(0, 9);
  S.drehe(
    [
      [r * 1.12, 0],
      [r * 0.86, h * 0.2],
      [r * 0.55, h * 0.56],
      [r * 0.26, h * 0.9],
      [0, h],
    ],
    (x, y, z) => L(f[0], f[1], rausch(x * 46 + s, y * 46) * 0.8),
    { seg: 20, form: w => 1 + 0.1 * Math.sin(w * 3 + s) + 0.07 * Math.sin(w * 7) }
  );
}
// a pallet of slats on blocks, w along x, d along y
export function palette(S, w = 1.3, d = 1.2) {
  const g = { w: 0.004, j: 0.14 };
  for (const y of [0.05, d / 2, d - 0.05]) {
    S.kasten(0, w, y - 0.05, y + 0.05, 0, 0.02, H.brettA, g);
    for (const x of [0.07, w / 2, w - 0.07]) S.kasten(x - 0.07, x + 0.07, y - 0.05, y + 0.05, 0.02, 0.1, 0x8a7c66, g);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i * (w - 0.1)) / 7;
    S.kasten(x, x + 0.1, 0, d, 0.1, 0.122, i % 3 ? H.brettA : 0xa89a80, g);
  }
}
// a sheet of tarpaulin tied to four poles: the corners [x, y, z] in turn, hanging through by `sack` in the middle, the edges folded down
export function sonnensegel(S, E, sack = 0.13, f = [0x3d5786, 0x6c84ab]) {
  const A = lin(f[0]),
    B = lin(f[1]),
    q = (u, v) =>
      [0, 1, 2].map(k => (E[0][k] * (1 - u) + E[1][k] * u) * (1 - v) + (E[3][k] * (1 - u) + E[2][k] * u) * v);
  S.tuch(
    22,
    22,
    (a, b) => {
      // the outer tenth hangs down as a hem
      const u = Math.max(0, Math.min(1, a * 1.16 - 0.08)),
        v = Math.max(0, Math.min(1, b * 1.16 - 0.08)),
        p = q(u, v),
        du = Math.max(0, 0.08 - a * 1.16, a * 1.16 - 1.08),
        dv = Math.max(0, 0.08 - b * 1.16, b * 1.16 - 1.08),
        rand = Math.max(du, dv);
      p[2] -=
        sack * 16 * u * (1 - u) * v * (1 - v) * (0.85 + 0.15 * Math.sin(u * 9)) +
        0.035 * (4 * u * (1 - u) * (v < 0.02 || v > 0.98 ? 1 : 0) + 4 * v * (1 - v) * (u < 0.02 || u > 0.98 ? 1 : 0));
      p[2] -= rand * 1.7 * (1 + 0.35 * Math.sin((u + v) * 23));
      p[0] += (a < 0.5 ? -1 : 1) * du * 0.25;
      p[1] += (b < 0.5 ? -1 : 1) * dv * 0.25;
      return p;
    },
    (x, y, z) => mische(A, B, 0.15 + 0.8 * rausch(x * 3.3, y * 3.3)),
    { k: 'g', dicke: 0.003, j: 0 }
  );
}
// ---------------- the caravan's wheel ----------------
// a pressed steel rim, radius r, its middle at the origin, z outwards: the bead of the edge, the dish with its eight holes, five nuts, the cap; the
// silver paint has stood outside for forty years: dull, brown where water stays (u 1: its y points down, −1: up)
export function felge(S, r = 0.17, u = 1) {
  const s = S.z(0, 9),
    lack = (x, y, z) => {
      const q = Math.hypot(x, y) / r,
        m = rausch(x * 34 + s, y * 34);
      return mische(
        L(0xa9adab, 0xc3c5c1, m),
        lin(0x6b4a34),
        Math.max(0, (y * u > 0 ? 0.5 : 0.22) * q * q * (m - 0.35) * 2.2)
      );
    };
  S.drehe(
    [
      [r, 0],
      [r * 0.995, 0.011],
      [r * 0.955, 0.013],
      [r * 0.92, 0.006],
      [r * 0.87, 0.0015],
      [r * 0.76, 0.002],
      [r * 0.64, 0.011],
      [r * 0.56, 0.0135],
      [r * 0.44, 0.0085],
      [r * 0.3, 0.008],
      [0, 0.008],
    ],
    lack,
    { k: 'b', seg: 40, j: 0 }
  );
  S.drehe(
    [
      [r * 0.25, 0.008],
      [r * 0.245, 0.02],
      [r * 0.2, 0.027],
      [r * 0.08, 0.03],
      [0, 0.0302],
    ],
    (x, y) => L(0x8f9494, 0xd5d8d6, rausch(x * 60 + s, y * 60)),
    { k: 'b', seg: 22, j: 0 }
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2,
      c = Math.cos(a) * r * 0.77,
      d = Math.sin(a) * r * 0.77;
    S.rund([c, d, 0.0005], [c, d, 0.0034], r * 0.088, r * 0.083, 0x191715, { seg: 14, j: 0 });
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.5,
      c = Math.cos(a) * r * 0.37,
      d = Math.sin(a) * r * 0.37;
    S.rund([c, d, 0.0075], [c, d, 0.0185], 0.0098, 0.009, 0x7d7f7c, { k: 'b', seg: 6 });
  }
}
// ---------------- cloth, gear, small beasts ----------------
// a tarpaulin thrown over a machine and tied round with a cord: the machine x0 … x1, y0 … y1, its top at z1, the hem about z0. It sags a little on top, lies
// round over the edges, gathers in folds at the corners; its creases from the shop still show, the sun has bleached the top, eyelets along the hem
export function haube(S, x0, x1, y0, y1, z0, z1, o = {}) {
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    hx = (x1 - x0) / 2,
    hy = (y1 - y0) / 2,
    Hh = z1 - z0,
    ph = S.z(0, 9),
    schnur = o.schnur ?? 0.56,
    REIHEN = 20, // the cloth's rows from the middle of the top to the hem
    U = 4 * (hx + hy),
    // a point of the outline (u 0 … 1 round it) with its way out, the corners rounded by r
    rand = (u, r) => {
      let s = (((u % 1) + 1) % 1) * U;
      const K = [
        [hx, -hy, 0, 1, 2 * hy],
        [hx, hy, -1, 0, 2 * hx],
        [-hx, hy, 0, -1, 2 * hy],
        [-hx, -hy, 1, 0, 2 * hx],
      ];
      for (const [px, py, dx, dy, l] of K) {
        if (s <= l) {
          let x = px + dx * s,
            y = py + dy * s;
          const nx = dy,
            ny = -dx,
            e = Math.min(s, l - s);
          if (e < r) {
            // on the corner's arc: between this side and its neighbour
            const w = ((1 - e / r) * Math.PI) / 4,
              v = s < l - s ? -1 : 1,
              mx = x - dx * (s < l - s ? s - r : s - l + r) - nx * r,
              my = y - dy * (s < l - s ? s - r : s - l + r) - ny * r,
              ax = nx * Math.cos(w) + dx * v * Math.sin(w),
              ay = ny * Math.cos(w) + dy * v * Math.sin(w);
            return [mx + ax * r, my + ay * r, ax, ay, 1 - e / r];
          }
          return [x, y, nx, ny, 0];
        }
        s -= l;
      }
      return [hx, -hy, 1, 0, 1];
    },
    falte = (u, t) => {
      const [, , , , c] = rand(u, 0.3),
        s = u * U,
        w = 0.55 * Math.sin(s * 13 + ph) + 0.45 * Math.sin(s * 21.7 + ph * 2 + t * 1.6);
      return (0.012 + 0.05 * c) * w * Math.min(1, t * 1.6);
    },
    saum = u =>
      0.09 * Math.sin(u * U * 2.1 + ph) +
      0.05 * Math.sin(u * U * 5.3 + ph * 1.7) -
      0.03 * Math.abs(Math.sin(u * U * 13 + ph)),
    einzug = t => (schnur ? 0.05 * Math.exp(-(((t - schnur) / 0.09) ** 2)) : 0),
    punkt = (u, v) => {
      if (v < 0.36) {
        const q = v / 0.36,
          [x, y] = rand(u, 0.06 + 0.05 * q),
          k = q > 0.88 ? ((q - 0.88) / 0.12) ** 2 * 0.022 : 0;
        return [
          cx + x * q,
          cy + y * q,
          z1 -
            (o.sag ?? 0.02) * (1 - q * q) * (0.7 + 0.6 * rausch(x * q * 5 + ph, y * q * 5)) -
            k +
            0.004 * Math.sin(x * q * 19 + y * q * 11 + ph) * q,
        ];
      }
      const t = (v - 0.36) / 0.64,
        [x, y, nx, ny] = rand(u, 0.07 + 0.07 * t),
        f = (o.flare ?? 0.09) * t * t + falte(u, t) - einzug(t);
      return [cx + x + nx * f, cy + y + ny * f, z1 - 0.022 - t * (Hh - 0.022 + saum(u) * t)];
    };
  const A = lin(o.f || 0x274a86),
    B = lin(0x8197b8),
    C = lin(0x5c5a50);
  S.tuch(
    o.nu || 96,
    REIHEN,
    punkt,
    (x, y, z) => {
      const oben = Math.max(0, Math.min(1, (z - z1 + 0.1) * 12)),
        u = ((x - cx) / 0.42 + 40) % 1,
        w = ((y - cy) / 0.42 + 40) % 1,
        h = ((z1 - z) / 0.42 + 0.02) % 1,
        kniff = (oben > 0.5 ? Math.min(u, 1 - u, w, 1 - w) : Math.min(h, 1 - h)) < 0.022 ? 0.22 : 0,
        m = rausch(x * 2.7 + ph, y * 2.7 + z * 3.1),
        c = mische(A, B, Math.min(1, 0.1 + 0.42 * oben * (0.5 + m) + 0.2 * m + kniff));
      return mische(
        c,
        C,
        Math.max(0, Math.min(0.55, (z0 + 0.3 - z) * 1.5)) * (0.4 + 0.6 * rausch(x * 9, y * 9 + z * 7))
      );
    },
    { k: 'g', dicke: 0.004, j: 0 }
  );
  if (schnur) {
    // (it is tight: from crest to crest of the folds, never into them; its points are the cloth's own – and the cloth is straight between its rows:
    // measured at the bottom of the dent the cord makes, it sank into the sheet and showed only in dashes)
    const n = o.nu || 96,
      welle = u => 0.012 * Math.sin(u * TAU * 2 + ph),
      weit = (u, t) => (o.flare ?? 0.09) * t * t + falte(u, t) - einzug(t),
      netz = (u, t) => {
        const v = (0.36 + 0.64 * t) * REIHEN,
          k = Math.floor(v),
          T = q => (q / REIHEN - 0.36) / 0.64;
        return weit(u, T(k)) * (1 - v + k) + weit(u, T(k + 1)) * (v - k);
      },
      P = Array.from({ length: n }, (_, i) => {
        const u = i / n,
          t = schnur - welle(u) / (Hh - 0.022 + saum(u) * schnur),
          [x, y, nx, ny] = rand(u, 0.07 + 0.07 * t),
          kamm = Math.max(...[-3, -2, -1, 0, 1, 2, 3].map(q => netz(u + q / n, t) - 0.0012 * Math.abs(q))),
          f = kamm + 0.0072;
        return [cx + x + nx * f, cy + y + ny * f, z1 - 0.022 - t * (Hh - 0.022 + saum(u) * t)];
      });
    S.rohr(P, 0.0052, 0xb5a988, { seg: 6, zu: true });
    const k = P[Math.floor(n * (o.knoten ?? 0.62))];
    S.kugel(k, [0.014, 0.014, 0.011], 0xc9bd9c, { n: 7, m: 5 });
    for (const [a, l] of [
      [0.35, 0.2],
      [-0.4, 0.14],
    ])
      S.rohr([k, [k[0] + a * 0.03, k[1], k[2] - l * 0.4], [k[0] + a * 0.06, k[1], k[2] - l]], 0.004, 0xcfc4a6, {
        seg: 5,
      });
  }
  // eyelets along the hem
  const m = Math.round(U / 0.46);
  for (let i = 0; i < m; i++) {
    const u = (i + 0.4) / m,
      a = punkt(u, 0.965),
      b = punkt(u, 0.99),
      [, , nx, ny] = rand(u, 0.14),
      n = norm([nx, ny, 0]),
      q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    S.rund(
      [q[0] - n[0] * 0.006, q[1] - n[1] * 0.006, q[2]],
      [q[0] + n[0] * 0.0045, q[1] + n[1] * 0.0045, q[2]],
      0.0115,
      0.0095,
      0xb79a5a,
      { k: 'b', seg: 10, kf: 0x2b2a26 }
    );
  }
}
// offcuts thrown on a pallet: x 0 … w, y 0 … d, layer on layer, each resting on the one below; → the height it reaches
export function reststapel(S, w, d, n = 4) {
  const W = [0xc9ab7c, 0x8a5a3a, 0xb99a70, 0xd9c49a, 0x9a8a70, 0xa9744a];
  let z = 0;
  for (let l = 0; l < n; l++) {
    const quer = l % 2,
      t = 0.028 + 0.012 * (l === 0 ? 1 : S.r()),
      m = 5 + Math.floor(S.r() * 3) - l,
      A = quer ? d : w,
      B = quer ? w : d;
    for (let i = 0; i < m; i++) {
      const len = A * S.z(0.5, 0.92) * (1 - 0.1 * l),
        b = S.z(0.06, 0.13),
        a = quer ? 90 : 0,
        q = ((i + 0.5) / m) * B * (1 - 0.09 * l) + 0.045 * l * B + S.z(-0.02, 0.02),
        p = A / 2 + S.z(-0.12, 0.12) * A,
        f = W[Math.floor(S.r() * 6)];
      S.an({ x: quer ? q : p, y: quer ? p : q, z, dreh: a + S.z(-7, 7) }, () =>
        S.kasten(
          -len / 2,
          len / 2,
          -b / 2,
          b / 2,
          0,
          t,
          (x, y) => L(f, 0x7d7466, rausch(x * 2 + i, y * 50 + l) * 0.75),
          { w: 0.003, j: 0.12 }
        )
      );
    }
    z += t - 0.001;
  }
  return z;
}
// safety glasses on a hook at the origin, hanging by one arm; the wall towards −y
export function schutzbrille(S) {
  S.rund([0, -0.01, 0], [0, 0.045, 0.006], 0.004, 0.004, H.eisen, { k: 'b', seg: 5 });
  S.an({ y: 0.02, z: -0.004, neig: 78 }, () => {
    for (const s of [-1, 1]) {
      const glas = (u, v) => [
        s * (0.006 + u * 0.062),
        0.012 + 0.016 * Math.cos(u * 1.3) - 0.01 * v,
        0.024 - v * 0.046 * (1 - 0.35 * u * u),
      ];
      S.tuch(8, 5, glas, 0xffffff, { k: 'k', j: 0 });
      // its rim, thicker at the brow
      const rand = [];
      for (let i = 0; i < 6; i++) rand.push(glas(i / 6, 0));
      for (let i = 0; i < 3; i++) rand.push(glas(1, i / 3));
      for (let i = 6; i > 0; i--) rand.push(glas(i / 6, 1));
      for (let i = 3; i > 0; i--) rand.push(glas(0, i / 3));
      S.rohr(rand, 0.0017, 0x2c6b86, { k: 'g', seg: 5, zu: true });
      S.rohr(
        [
          [s * 0.004, 0.027, 0.025],
          [s * 0.04, 0.022, 0.028],
          [s * 0.069, 0.006, 0.024],
          [s * 0.072, -0.05, 0.02],
          [s * 0.069, -0.1, 0.004],
        ],
        0.0032,
        0x2c6b86,
        { k: 'g', seg: 5 }
      );
    }
  });
}
// dust masks on a hook at the origin: two white cups with their elastic; the wall towards −y
export function masken(S) {
  S.rund([0, -0.01, 0], [0, 0.05, 0.006], 0.004, 0.004, H.eisen, { k: 'b', seg: 5 });
  for (const [x, d, y] of [
    [-0.012, -9, 0.012],
    [0.014, 7, 0.032],
  ])
    S.an({ x, y, z: 0, neig: d }, () => {
      for (const s of [-1, 1])
        S.rohr(
          [
            [0, 0, 0.002],
            [s * 0.03, 0, -0.03],
            [s * 0.05, 0, -0.085],
          ],
          0.0017,
          0xd9b45a,
          { seg: 4 }
        );
      S.an({ z: -0.115, kipp: -90 }, () =>
        S.drehe(
          [
            // (a flat welded edge, the cup with its two pressed ribs)
            [0.0615, 0],
            [0.062, 0.0022],
            [0.0555, 0.003],
            [0.0535, 0.0075],
            [0.0505, 0.0185],
            [0.0465, 0.0262],
            [0.0452, 0.0246],
            [0.0415, 0.0302],
            [0.0345, 0.037],
            [0.0328, 0.0357],
            [0.026, 0.0405],
            [0.0135, 0.0448],
            [0, 0.0455],
          ],
          (px, py, z) => {
            const q = Math.hypot(px, py),
              staub = rausch(px * 30, py * 30) * (z > 0.02 ? 0.6 : 0.2),
              rille = Math.abs(q - 0.0456) < 0.0012 || Math.abs(q - 0.0333) < 0.0012 ? 0.5 : 0;
            return L(0xe6e5de, 0xb3a68c, Math.max(staub, rille, z < 0.0025 ? 0.35 : 0));
          },
          { seg: 26, form: w => 1 + 0.13 * Math.cos(2 * w) }
        )
      );
      // the valve one breathes out through
      S.an({ y: 0.0435, z: -0.117, kipp: -90 }, () => {
        S.rund([0, 0, -0.002], [0, 0, 0.0062], 0.0172, 0.016, 0xcfc9b4, { k: 'g', seg: 18 });
        for (const q of [-0.0075, -0.0025, 0.0025, 0.0075])
          S.kasten(-0.0098, 0.0098, q - 0.0009, q + 0.0009, 0.0058, 0.0068, 0x7d7868, { j: 0 });
      });
      S.stab([-0.02, 0.03, -0.075], [0.02, 0.03, -0.075], 0.005, 0.0015, 0xa9aeb0, { k: 'b' });
    });
}
// a pair of leather gloves over a hook at the origin, fingers down, stiff from use; the wall towards −y
export function handschuhe(S, f = 0xb98a4e) {
  S.rund([0, -0.01, 0], [0, 0.055, 0.006], 0.004, 0.004, H.eisen, { k: 'b', seg: 5 });
  for (const [s, y, d] of [
    [-1, 0.018, -8],
    [1, 0.036, 10],
  ])
    S.an({ x: s * 0.012, y, z: 0.004, neig: d }, () => {
      const leder = (x, yy, z) => L(f, 0x6f5232, 0.15 + 0.8 * rausch(x * 40 + s * 7, z * 34 + yy * 20)),
        stoff = (x, yy, z) =>
          L(0xc4bda8, 0x8f988f, (Math.floor((z + 1) * 150) % 3 ? 0.12 : 0.6) + 0.25 * rausch(x * 50, z * 50)),
        // flat as an empty glove is: wide in x, thin in y
        flach = k => w => 1 / Math.hypot(Math.cos(w), Math.sin(w) / k);
      // the cuff, open at the top (dark inside), a seam where the leather begins
      S.drehe(
        [
          [0.041, -0.066],
          [0.045, -0.03],
          [0.05, -0.002],
          [0.049, 0.001],
          [0.046, 0.001],
          [0.043, -0.022],
          [0, -0.022],
        ],
        (x, yy, z) => (Math.hypot(x, yy * 2.6) < 0.0465 && z > -0.024 ? lin(0x37322b) : stoff(x, yy, z)),
        { seg: 18, form: flach(0.42), j: 0 }
      );
      S.drehe(
        [
          [0.0425, -0.0665],
          [0.0432, -0.064],
          [0.0425, -0.0615],
        ],
        0x5f4730,
        { seg: 18, form: flach(0.43), j: 0 }
      );
      // the hand
      S.drehe(
        [
          [0, -0.148],
          [0.03, -0.147],
          [0.041, -0.14],
          [0.0455, -0.118],
          [0.0445, -0.092],
          [0.0405, -0.068],
          [0.0415, -0.063],
        ],
        leder,
        { seg: 18, form: flach(0.4), j: 0 }
      );
      for (let i = 0; i < 4; i++) {
        const x = -0.0315 + i * 0.021,
          l = [0.05, 0.066, 0.062, 0.044][s > 0 ? i : 3 - i];
        S.rohr(
          [
            [x * 0.96, 0, -0.13],
            [x * 1.05, 0.003, -0.13 - l * 0.45],
            [x * 1.08, 0.01, -0.13 - l * 0.82],
            [x * 1.08, 0.016, -0.13 - l],
          ],
          t => 0.0108 * (1 - 0.35 * Math.pow(t, 6)),
          leder,
          { seg: 8, j: 0.03 }
        );
      }
      S.rohr(
        [
          [s * -0.03, 0.001, -0.082],
          [s * -0.05, 0.007, -0.106],
          [s * -0.057, 0.012, -0.13],
          [s * -0.056, 0.016, -0.146],
        ],
        t => 0.0125 * (1 - 0.3 * Math.pow(t, 5)),
        leder,
        { seg: 8, j: 0.03 }
      );
    });
}
// used sanding discs on a nail at the origin, one over the other; the wall towards −y
export function schleifscheiben(S, f, n = 3) {
  S.rund([0, -0.01, 0], [0, 0.026, 0.003], 0.0035, 0.0035, H.eisen, { k: 'b', seg: 5 });
  // (the paper keeps its colour, wood dust sits in the ring that cut most; the holes for the dust are punched through)
  const r = [0.0745, 0.075, 0.069, 0.066, 0.047, 0.044, 0];
  for (let i = 0; i < n; i++)
    S.an({ x: S.z(-0.004, 0.004), y: 0.0022 + i * 0.0034, z: -0.05 - S.z(0, 0.004), kipp: -90, dreh: 0 }, () => {
      S.drehe(
        (i === n - 1 ? r : [0.0745, 0.075, 0]).map((q, k) => [q, k ? 0.0012 : 0]),
        (x, y) => {
          const q = Math.hypot(x, y);
          return L(f, 0xcdb48c, (q < 0.0665 && q > 0.0465 ? 0.42 : 0.1) + 0.14 * (rausch(x * 90 + i, y * 90) - 0.5));
        },
        { seg: 30, j: 0.04 }
      );
      if (i === n - 1)
        for (let k = 0; k < 8; k++) {
          const w = (k / 8) * TAU + 0.2;
          S.kugel([Math.cos(w) * 0.0565, Math.sin(w) * 0.0565, 0.0013], [0.0052, 0.0052, 0.0004], 0x2c231b, {
            n: 8,
            m: 4,
          });
        }
    });
}
// a finished end-grain board (Klingenholz), w × d × h, corner at the middle of its underside: blocks of maple, oak and walnut, oiled; muster 'schach' |
// 'ziegel' | 'streifen'
export function stirnholz(S, w = 0.36, d = 0.26, h = 0.038, muster = 'ziegel') {
  const a = muster === 'schach' ? 0.036 : 0.045,
    nx = Math.round(w / a),
    ny = Math.round(d / a),
    ax = w / nx,
    ay = d / ny,
    F = [0xd9b07a, 0x5b3622, 0xb67f48, 0x7a4a2c, 0xe2c08e],
    ring = (f, x0, y0) => {
      const c = [x0 + S.z(-0.05, 0.05), y0 + S.z(-0.05, 0.05)];
      return (x, y) => L(f, 0x3a2214, 0.1 + 0.12 * Math.sin(Math.hypot(x - c[0], y - c[1]) * 900));
    };
  for (let k = 0; k < ny; k++)
    for (let i = 0; i < nx; i++) {
      const v = muster === 'ziegel' ? (k % 2) * 0.5 : 0,
        x0 = -w / 2 + Math.max(0, i - v) * ax,
        x1 = -w / 2 + Math.min(nx, i + 1 - v + (i === nx - 1 && v ? v : 0)) * ax,
        y0 = -d / 2 + k * ay,
        f =
          muster === 'schach'
            ? F[(i + k) % 2]
            : muster === 'streifen'
              ? F[[0, 0, 2, 1, 2, 0, 0, 3][i % 8]]
              : F[(i * 3 + k * 2 + ((i * k) % 2)) % 5];
      if (x1 - x0 > 0.004) S.kasten(x0, x1, y0, y0 + ay, 0, h, ring(f, x0, y0), { k: 'g', j: 0.07 });
    }
}
// supper on an end-grain board: a loaf cut open, two slices, a piece of cheese, a knife, radishes
export function brotzeit(S) {
  stirnholz(S, 0.38, 0.26, 0.034, 'ziegel');
  S.an({ z: 0.034 }, () => {
    const kruste = (x, y, z) =>
      mische(
        L(0x8a5226, 0xb87a3a, rausch(x * 22, y * 22 + z * 9)),
        lin(0xe6d6b4),
        rausch(x * 40 + 7, y * 40) > 0.72 && z > 0.05 ? 0.6 : 0.05
      );
    // the loaf, cut at +x
    S.an({ x: -0.085, y: 0.025, dreh: 12 }, () => {
      S.kugel([0, 0, 0.038], [0.082, 0.062, 0.044], kruste, {
        n: 18,
        m: 10,
        form: d => (d[0] > 0.45 ? 0.45 / d[0] : 1) * (d[2] < -0.82 ? 0.82 / -d[2] : 1),
        j: 0.02,
      });
      S.an({ x: 0.0368, z: 0.038, neig: 90 }, () =>
        S.drehe(
          [
            [0.042, 0],
            [0.038, 0.0006],
            [0, 0.0008],
          ],
          (x, y) => L(0xe2cda0, 0xb9986a, rausch(x * 130, y * 130) * 0.8),
          { seg: 18, form: w => 1 + 0.2 * Math.abs(Math.sin(w)) }
        )
      );
    });
    for (const [x, y, a] of [
      [0.022, 0.05, 20],
      [0.055, 0.028, 41],
    ])
      S.an({ x, y, z: 0, dreh: a }, () =>
        S.drehe(
          [
            [0.05, 0],
            [0.051, 0.006],
            [0.048, 0.011],
            [0, 0.0112],
          ],
          (px, py, z) =>
            Math.hypot(px, py) > 0.044 ? lin(0x96602e) : L(0xe2cda0, 0xbd9c6c, rausch(px * 130, py * 130) * 0.8),
          { seg: 18, form: w => 1 + 0.16 * Math.cos(2 * w) }
        )
      );
    // a wedge of cheese, radishes with their green, the knife
    S.an({ x: 0.115, y: -0.055, dreh: 30 }, () =>
      S.vieleck(
        [
          [0, 0],
          [0.085, 0.008],
          [0.07, 0.055],
        ],
        0,
        0.038,
        0xe3bb55,
        { k: 'g', deckel: 0xe9c768, seite: [undefined, 0xc98f36, undefined] }
      )
    );
    for (const [x, y] of [
      [-0.02, -0.085],
      [0.012, -0.095],
      [-0.008, -0.062],
    ]) {
      S.kugel([x, y, 0.0125], 0.0135, [0xe9dcd6, 0xb52a48], { k: 'g', n: 9, m: 7 });
      for (const w of [0.4, 2.3, 4.2])
        S.blatt([x - 0.012, y, 0.016], [-1, Math.sin(w) * 0.5, 0.3 + 0.2 * Math.cos(w)], 0.05, 0.016, 0x5a7d38, {
          hang: 0.3,
        });
    }
    S.an({ x: -0.03, y: -0.12, z: 0.001, dreh: 6 }, () => {
      S.kasten(-0.01, 0.12, -0.009, 0.009, 0.004, 0.0055, 0xc9ced1, { k: 'b' });
      S.rohr(
        [
          [-0.012, 0, 0.007],
          [-0.055, 0, 0.0085],
          [-0.1, 0, 0.0075],
        ],
        0.0085,
        0x5b3622,
        { k: 'g', seg: 7 }
      );
    });
  });
}
// a banded snail on a wall: the wall is the plane z = 0, it crawls along +x; about 3 cm
export function schnecke(S, f = 0xd9b45a) {
  S.rohr(
    [
      [-0.022, 0, 0.0018],
      [-0.008, 0, 0.0035],
      [0.01, 0, 0.004],
      [0.022, 0, 0.005],
    ],
    t => 0.0012 + 0.0042 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)),
    [0x8f8672, 0x6f6755],
    { k: 'g', seg: 6 }
  );
  for (const s of [-1, 1])
    S.rund([0.021, s * 0.002, 0.007], [0.03, s * 0.0055, 0.0125], 0.0008, 0.0005, 0x7d7462, { seg: 4 });
  const P = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      a = t * 2.6 * TAU,
      r = 0.0082 * Math.pow(1 - t, 0.8);
    P.push([-0.003 + Math.cos(a) * r, Math.sin(a) * r * 0.3 + 0.0025 * t, 0.0122 + Math.sin(a) * r * 0.95]);
  }
  S.rohr(
    P,
    t => 0.0058 * Math.pow(1 - t, 0.72) + 0.0004,
    (x, y, z, n) => (Math.abs(n[1]) > 0.35 && Math.abs(n[1]) < 0.72 ? lin(0x4a2f1c) : lin(f)),
    { k: 'g', seg: 9 }
  );
}
// a garden spider sitting head down in the middle of her web: the web is the plane y = 0
export function spinne(S) {
  S.kugel(
    [0, 0.004, 0.0045],
    [0.0052, 0.0048, 0.0068],
    (x, y, z) => (Math.abs(x) < 0.0012 && rausch(z * 900, 3) > 0.35 ? lin(0xe9dcc0) : lin(0x7a5230)),
    { n: 9, m: 7 }
  );
  S.kugel([0, 0.0035, -0.0045], [0.0032, 0.003, 0.0036], 0x6a4a30, { n: 7, m: 5 });
  for (const s of [-1, 1])
    for (const [a, l] of [
      [-1.15, 0.019],
      [-0.5, 0.0165],
      [0.35, 0.0155],
      [1.05, 0.02],
    ]) {
      const d = [s * Math.cos(a), 0, Math.sin(a)];
      S.rohr(
        [
          [s * 0.002, 0.0035, -0.004],
          [d[0] * l * 0.5, 0.008, d[2] * l * 0.55 - 0.002],
          [d[0] * l, 0.0008, d[2] * l - 0.002],
        ],
        0.0006,
        0x8a6a48,
        { seg: 3, kappe: false }
      );
    }
}
// a string of lights from a to b in n sags: the cable and the sockets; → where the bulbs hang [x, y, z] (their glass is a mesh of its own: it glows)
export function lichterkette(S, punkte, je = 5, sack = 0.13) {
  const B = [];
  for (let i = 0; i + 1 < punkte.length; i++) {
    const [a, b] = [punkte[i], punkte[i + 1]],
      q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sack * 4 * t * (1 - t)],
      P = Array.from({ length: 13 }, (_, k) => q(k / 12));
    S.rohr(P, 0.0032, 0x1f2320, { k: 'g', seg: 4 });
    S.rund([a[0], a[1], a[2] + 0.004], [a[0], a[1], a[2] - 0.012], 0.006, 0.006, 0xa9aeb0, { k: 'b', seg: 5 });
    for (let k = 0; k < je; k++) {
      const p = q((k + 0.5) / je);
      S.rund([p[0], p[1], p[2] + 0.004], [p[0], p[1], p[2] - 0.026], 0.0085, 0.0098, 0x23261f, { k: 'g', seg: 8 });
      B.push([p[0], p[1], p[2] - 0.045]);
    }
  }
  return B;
}
// digits of seven bars in the plane y = 0, seen from +y, their middle at the origin, `h` high: a clock's display
export function ziffern(S, text, h = 0.04, f = 0x20261f) {
  const SEG = {
      0: 'abcdef',
      1: 'bc',
      2: 'abged',
      3: 'abgcd',
      4: 'fgbc',
      5: 'afgcd',
      6: 'afgedc',
      7: 'abc',
      8: 'abcdefg',
      9: 'abfgcd',
    },
    b = h * 0.5,
    d = h * 0.1,
    schritt = c => (c === ':' ? h * 0.32 : h * 0.72),
    ganz = [...text].reduce((n, c) => n + schritt(c), 0);
  // (seen from +y the wall's x runs to the left)
  let x = ganz / 2;
  for (const c of text) {
    const m = x - schritt(c) / 2,
      balken = (x0, x1, z0, z1) => S.kasten(m - x1, m - x0, 0, 0.0004, z0, z1, f, { j: 0 });
    if (c === ':') for (const z of [-h * 0.2, h * 0.2]) balken(-d * 0.6, d * 0.6, z - d * 0.6, z + d * 0.6);
    else
      for (const s of SEG[c])
        if (s === 'a') balken(-b / 2 + d, b / 2 - d, h / 2 - d, h / 2);
        else if (s === 'd') balken(-b / 2 + d, b / 2 - d, -h / 2, -h / 2 + d);
        else if (s === 'g') balken(-b / 2 + d, b / 2 - d, -d / 2, d / 2);
        else {
          const rechts = s === 'b' || s === 'c',
            oben = s === 'b' || s === 'f';
          balken(
            rechts ? b / 2 - d : -b / 2,
            rechts ? b / 2 : -b / 2 + d,
            oben ? d * 0.6 : -h / 2 + d * 0.6,
            oben ? h / 2 - d * 0.6 : -d * 0.6
          );
        }
    x -= schritt(c);
  }
}
