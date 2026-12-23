// ===================== natur-haus2 (23.12.2026): tools and what stands on shelves – pure =====================
// The hand tools of somebody who builds end-grain boards, the clamps, the wall with their outlines, offcuts sorted by the wood; and what gathers in a garage in
// forty years. Built into a set (garden/details_haus2_netz.js) like the other things. HANGING things hang flat before a wall towards −y (the wall is y = 0), their
// nail at the origin; the others stand or lie on z = 0, their front towards +y. No brands, no lettering. Placed by garden/details_haus2.js.
import { lin, mische, rausch, TAU } from './details_haus2_netz.js';
const L = (a, b, t) => mische(lin(a), lin(b), Math.max(0, Math.min(1, t)));
const mal = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const STAHL = 0x9aa0a3,
  DUNKEL = 0x4a4744,
  ESCHE = 0xc9a26c,
  BUCHE = 0xc89a68,
  MESSING = 0xb8924a,
  GUSS = 0x9d2a20;
const holz =
  (a, b = 0x8f6a42, kx = 4, kz = 50) =>
  (x, y, z) =>
    L(a, b, rausch(x * kx + z * kz * 0.12, z * kz + y * kz) * 0.8);
const blank = (x, y, z) => L(STAHL, 0xc6cbcd, rausch(x * 30, z * 30 + y * 20));
const ring = (n, r, z) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, z]);
// a flat piece in the plane of the wall: its outline P in (x, z), from y0 to y1
const platte = (S, P, y0, y1, f, o) =>
  S.an({ kipp: -90 }, () =>
    S.vieleck(
      P.map(q => [q[0], -q[1]]),
      y0,
      y1,
      f,
      o
    )
  );
// the outline of a tool painted on its board: a line along the points P (x, z), a hand's width of it missing here and there
export function umrisslinie(S, P, f = 0x23211f) {
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.004) continue;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      e = 0.0012;
    S.stab([a[0] - u[0] * e, 0.0006, a[1] - u[1] * e], [b[0] + u[0] * e, 0.0006, b[1] + u[1] * e], 0.0008, 0.0026, f, {
      j: 0.12,
      oben: [u[1], 0, -u[0]],
    });
  }
}
// ---------------- for striking, sawing, planing ----------------
export const UMRISS = {
  hammer: [
    [-0.066, 0.024],
    [0.06, 0.024],
    [0.06, -0.018],
    [0.022, -0.022],
    [0.022, -0.305],
    [-0.022, -0.305],
    [-0.022, -0.022],
    [-0.066, -0.022],
  ],
  kluepfel: [
    [-0.082, 0.05],
    [0.082, 0.05],
    [0.074, -0.05],
    [0.022, -0.05],
    [0.022, -0.3],
    [-0.022, -0.3],
    [-0.022, -0.05],
    [-0.074, -0.05],
  ],
  saege: [
    [-0.128, 0.03],
    [0.0, 0.03],
    [0.49, -0.012],
    [0.49, -0.074],
    [0.0, -0.106],
    [-0.09, -0.112],
    [-0.13, -0.07],
  ],
  winkel: [
    [-0.03, 0.026],
    [0.03, 0.026],
    [0.03, -0.022],
    [0.214, -0.022],
    [0.214, -0.07],
    [0.03, -0.07],
    [0.03, -0.128],
    [-0.03, -0.128],
  ],
  zange: [
    [-0.02, 0.02],
    [0.02, 0.02],
    [0.026, -0.045],
    [0.05, -0.17],
    [0.03, -0.19],
    [0.0, -0.09],
    [-0.03, -0.19],
    [-0.05, -0.17],
    [-0.026, -0.045],
  ],
};
// a joiner's hammer between two nails, its head up
export function hammer(S, o = {}) {
  for (const s of [-1, 1])
    S.rund([s * 0.021, -0.004, -0.018], [s * 0.021, 0.034, -0.016], 0.002, 0.002, STAHL, { k: 'b', seg: 5 });
  S.an({ y: 0.018 }, () => {
    S.kasten(-0.03, 0.014, -0.012, 0.012, -0.013, 0.014, DUNKEL, { k: 'b', w: 0.0008, fest: false });
    S.rund([-0.03, 0, 0.0005], [-0.056, 0, 0.0005], 0.0105, 0.0125, DUNKEL, { k: 'b', seg: 10, kf: 0xb6bbbd });
    platte(
      S,
      [
        [0.014, 0.013],
        [0.05, 0.007],
        [0.05, 0.003],
        [0.014, -0.012],
      ],
      -0.011,
      0.011,
      DUNKEL,
      { k: 'b' }
    );
    S.rohr(
      [
        [0, 0, 0.0165],
        [0, 0, -0.06],
        [0.002, 0, -0.17],
        [0, 0, -0.29],
      ],
      t => 0.0088 + 0.0035 * Math.sin(Math.max(0, t - 0.35) * 3.4),
      (x, y, z) => L(o.griff || ESCHE, 0x7d5a36, z < -0.17 ? 0.6 : 0.2),
      { k: 'g', seg: 9 }
    );
  });
}
// a joiner's mallet of beech; o.liegt: lying on its side on z = 0, else hanging head up
export function kluepfel(S, o = {}) {
  const bau = () => {
    platte(
      S,
      [
        [-0.072, 0.043],
        [0.072, 0.043],
        [0.065, -0.043],
        [-0.065, -0.043],
      ],
      -0.033,
      0.033,
      holz(BUCHE, 0xa9784a, 40, 9),
      { k: 'm', w: 0.001 }
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        S.kugel([s * 0.0695, S.z(-0.022, 0.022), S.z(-0.03, 0.03)], [0.0025, 0.008, 0.007], 0x8f6238, { n: 6, m: 4 });
    S.rohr(
      [
        [0, 0, 0.05],
        [0, 0, -0.05],
        [0, 0, -0.29],
      ],
      t => 0.0125 + 0.002 * Math.sin(t * 3),
      holz(ESCHE, 0x9a7448, 9, 5),
      { k: 'g', seg: 9 }
    );
  };
  if (o.liegt) S.an({ z: 0.033, kipp: 90 }, bau);
  else {
    for (const s of [-1, 1])
      S.rund([s * 0.024, -0.004, -0.048], [s * 0.024, 0.07, -0.046], 0.0025, 0.0025, STAHL, { k: 'b', seg: 5 });
    S.an({ y: 0.037 }, bau);
  }
}
// a handsaw hanging by its wooden handle, the blade towards +x
export function fuchsschwanz(S) {
  S.rund([-0.062, -0.004, -0.008], [-0.062, 0.032, -0.004], 0.0025, 0.0025, STAHL, { k: 'b', seg: 5 });
  // the blade, its teeth
  S.tuch(
    24,
    2,
    (u, v) => {
      const x = u * 0.478,
        o = 0.02 - 0.04 * u,
        m = -0.098 + 0.032 * u;
      return [x, 0.0125, m + (o - m) * v];
    },
    (x, y, z) => L(0xb4babc, 0x8a8078, rausch(x * 14, z * 60) * 0.8),
    { k: 'b', dicke: 0.0012 }
  );
  for (let i = 0; i < 44; i++) {
    const x = 0.008 + i * 0.0106,
      z = -0.0975 + (0.032 * x) / 0.478;
    S.stab([x, 0.0125, z], [x + 0.003, 0.0125, z - 0.0055], 0.001, 0.0045, 0xa9aeb0, { k: 'b', oben: [1, 0, 0.3] });
  }
  // the handle: a loop one's hand goes through
  S.rohr(
    [
      [0.012, 0.0125, 0.012],
      [-0.05, 0.0125, 0.018],
      [-0.098, 0.0125, 0.012],
      [-0.11, 0.0125, -0.022],
      [-0.1, 0.0125, -0.066],
      [-0.076, 0.0125, -0.096],
      [-0.03, 0.0125, -0.092],
      [0.012, 0.0125, -0.084],
      [0.022, 0.0125, -0.04],
    ],
    0.0112,
    holz(0x9a6238, 0x6f4426, 20, 14),
    { k: 'g', seg: 8, zu: true }
  );
  for (const z of [-0.008, -0.05])
    S.rund([0.014, 0.02, z], [0.014, 0.0255, z], 0.0055, 0.0055, MESSING, { k: 'b', seg: 8 });
}
// a fine saw with a brass back, lying flat on z = 0, its handle at −x
export function feinsaege(S) {
  S.kasten(0, 0.25, -0.055, 0.0, 0.006, 0.0072, blank, { k: 'b' });
  S.kasten(0, 0.25, -0.004, 0.006, 0.0025, 0.0105, MESSING, { k: 'b', w: 0.0004 });
  S.rohr(
    [
      [0.01, -0.012, 0.0125],
      [-0.03, -0.012, 0.0135],
      [-0.08, -0.013, 0.0145],
      [-0.125, -0.012, 0.0135],
    ],
    t => 0.0115 + 0.003 * Math.sin(t * 5),
    holz(0xa86a3a, 0x7a4a28, 14, 30),
    { k: 'g', seg: 9 }
  );
}
// a try square hanging by its stock, the blade towards +x
export function winkel(S) {
  S.rund([0, -0.004, 0.012], [0, 0.026, 0.015], 0.0022, 0.0022, STAHL, { k: 'b', seg: 5 });
  S.kasten(-0.022, 0.022, 0.003, 0.018, -0.12, 0.018, holz(0x7a4a2c, 0x54301c, 30, 6), {
    k: 'g',
    w: 0.0006,
    fest: false,
  });
  S.kasten(0.018, 0.022, 0.0026, 0.0184, -0.12, 0.018, MESSING, { k: 'b', fest: false });
  S.kasten(0.02, 0.206, 0.0095, 0.0112, -0.064, -0.028, blank, { k: 'b', fest: false });
}
// a marking gauge lying on z = 0
export function streichmass(S) {
  S.kasten(-0.1, 0.1, -0.0085, 0.0085, 0.012, 0.028, holz(BUCHE, 0x9a6f42, 4, 80), { w: 0.0006, fest: false });
  S.kasten(-0.03, -0.006, -0.03, 0.03, 0, 0.056, holz(0xa9784a, 0x7a5230, 20, 30), { w: 0.0012 });
  S.rund([-0.018, 0, 0.056], [-0.018, 0, 0.068], 0.007, 0.0085, MESSING, { k: 'b', seg: 9 });
  S.rund([0.088, 0, 0.012], [0.088, 0, 0.002], 0.0012, 0.0002, STAHL, { k: 'b', seg: 5 });
}
// a chisel along −z: its blade b wide, its handle from z 0 up to 0.12
export function stecheisen(S, b = 0.016, f = ESCHE) {
  S.rund([0, 0, 0], [0, 0, -0.012], 0.0095, 0.0075, MESSING, { k: 'b', seg: 9 });
  S.drehe(
    [
      [0.0095, 0],
      [0.0125, 0.02],
      [0.0115, 0.05],
      [0.0145, 0.085],
      [0.0135, 0.104],
      [0.0125, 0.114],
      [0, 0.116],
    ],
    (x, y, z) => mal(lin(f), 0.85 + 0.2 * rausch(x * 90, z * 40)),
    { k: 'g', seg: 11 }
  );
  S.rund([0, 0, 0.1], [0, 0, 0.106], 0.0146, 0.0146, DUNKEL, { k: 'b', seg: 11 });
  S.stab([0, 0, -0.01], [0, 0, -0.045], 0.007, 0.007, STAHL, { k: 'b' });
  S.kasten(-b / 2, b / 2, -0.0024, 0.0024, -0.128, -0.04, blank, { k: 'b', fest: false });
  S.an({ z: -0.128 }, () =>
    S.vieleck(
      [
        [-b / 2, -0.0024],
        [b / 2, -0.0024],
        [b / 2, 0.0024],
        [-b / 2, 0.0024],
      ],
      -0.0002,
      0,
      STAHL,
      { k: 'b' }
    )
  );
  S.stab([0, -0.0004, -0.128], [0, -0.0021, -0.142], b, 0.0022, 0xd3d7d9, { k: 'b', oben: [0, 1, 0] });
}
// a strip with n chisels in it, hanging at the wall; one place stays empty
export function eisenleiste(S, n = 6, leer = 3) {
  const w = n * 0.044 + 0.03;
  S.kasten(-w / 2, w / 2, 0.0, 0.012, -0.022, 0.012, holz(ESCHE, 0x9a7a50, 6, 30), { w: 0.0008, fest: false });
  S.kasten(-w / 2, w / 2, 0.036, 0.046, -0.022, 0.012, holz(ESCHE, 0x9a7a50, 6, 30), { w: 0.0008, fest: false });
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.006 + (i * (w - 0.012)) / n;
    S.kasten(x - 0.006, x + 0.006, 0.012, 0.036, -0.022, 0.012, holz(ESCHE, 0x9a7a50, 6, 30), { fest: false });
  }
  [0.006, 0.01, 0.014, 0.018, 0.024, 0.03].slice(0, n).forEach((b, i) => {
    if (i === leer) return;
    const x = -w / 2 + 0.006 + ((i + 0.5) * (w - 0.012)) / n;
    S.an({ x, y: 0.024, z: 0.0125, dreh: S.z(-7, 7), neig: S.z(-1.5, 1.5) }, () =>
      stecheisen(S, b, [0xb5402c, 0xd2a62a, ESCHE][i % 3])
    );
  });
}
// a wooden smoothing plane standing on z = 0, its horn towards +x
export function hobel(S) {
  const f = holz(BUCHE, 0x9a6b3e, 5, 60);
  S.kasten(-0.118, 0.118, -0.033, 0.033, 0, 0.062, f, { k: 'g', w: 0.001 });
  S.kasten(-0.118, 0.118, -0.0325, 0.0325, 0, 0.006, 0x6f4a2a, { k: 'g' });
  S.kasten(0.0, 0.034, -0.026, 0.026, 0.0615, 0.0625, 0x2a1c12);
  // iron, cap and wedge leaning back
  S.stab([0.018, 0, 0.02], [-0.034, 0, 0.132], 0.048, 0.0045, STAHL, { k: 'b', oben: [1, 0, 0.4] });
  S.stab([0.026, 0, 0.034], [-0.014, 0, 0.12], 0.046, 0.011, holz(0xb98a58, 0x8f6238, 6, 40), {
    k: 'g',
    oben: [1, 0, 0.4],
    w: 0.0008,
  });
  S.rohr(
    [
      [0.088, 0, 0.058],
      [0.092, 0, 0.088],
      [0.108, 0, 0.115],
      [0.132, 0, 0.128],
    ],
    t => 0.0155 - 0.007 * t + 0.003 * Math.sin(t * 6),
    holz(0x8a5a34, 0x5f3a20, 20, 20),
    { k: 'g', seg: 9 }
  );
  S.kugel([-0.119, 0, 0.044], [0.005, 0.011, 0.011], 0xd9c8a0, { k: 'g', n: 9, m: 6 });
}
// ---------------- for holding ----------------
// an F-clamp hanging by its fixed arm: the bar l long down the wall, s where the sliding arm stands, the turned handle of its spindle
export function zwinge(S, l = 0.5, s = 0.3, o = {}) {
  const g = o.f || GUSS,
    y = 0.016;
  S.rund([0.03, -0.004, -0.012], [0.03, 0.034, -0.009], 0.003, 0.003, STAHL, { k: 'b', seg: 5 });
  S.kasten(
    -0.0105,
    0.0105,
    y - 0.003,
    y + 0.003,
    -l,
    0.012,
    (x, yy, z) => mal(blank(x, yy, z), Math.abs(((z * 130) % 1) + 1) % 1 < 0.3 ? 0.62 : 1),
    { k: 'b', fest: false }
  );
  const arm = (z, unten) => {
    platte(
      S,
      [
        [-0.019, z + 0.017],
        [0.026, z + (unten ? 0.0155 : 0.019)],
        [0.094, z + (unten ? 0.008 : 0.011)],
        [0.098, z - 0.008],
        [0.026, z - 0.016],
        [-0.019, z - 0.017],
      ],
      y - 0.0095,
      y + 0.0095,
      g,
      { k: 'g' }
    );
  };
  arm(0, false);
  arm(-s, true);
  S.rund([0.086, y, -0.009], [0.086, y, -0.016], 0.011, 0.012, 0x3a3836, { k: 'b', seg: 10 });
  S.rund([0.086, y, -s + 0.07], [0.086, y, -s - 0.06], 0.0052, 0.0052, STAHL, { k: 'b', seg: 8 });
  S.rund([0.086, y, -s + 0.07], [0.086, y, -s + 0.079], 0.0125, 0.0125, 0x3a3836, { k: 'b', seg: 10 });
  S.an({ x: 0.086, y, z: -s - 0.155 }, () =>
    S.drehe(
      [
        [0, 0],
        [0.012, 0.002],
        [0.0145, 0.02],
        [0.0135, 0.06],
        [0.0145, 0.085],
        [0.009, 0.097],
        [0.0055, 0.1],
      ],
      holz(o.griff || 0xb5763e, 0x7f4c26, 9, 9),
      { k: 'g', seg: 11 }
    )
  );
}
// a batten over which clamps hang, w long
export function zwingenleiste(S, w, n = 6, o = {}) {
  S.kasten(-w / 2, w / 2, 0, 0.02, -0.024, 0.02, holz(0xb99a70, 0x8f7350, 4, 40), { w: 0.0014, fest: false });
  for (let i = 0; i < n; i++)
    S.an({ x: -w / 2 + ((i + 0.32) * w) / n, y: 0.018, z: -0.002, neig: S.z(-1.6, 1.6) }, () =>
      zwinge(S, (o.l ?? 0.4) * S.z(0.92, 1.04), (o.l ?? 0.4) * S.z(0.38, 0.62), {
        griff: [0xb5763e, 0xa8672f][i % 2],
        f: o.f && o.f[i % o.f.length],
      })
    );
}
// a spirit level hanging by its end
export function wasserwaage(S, l = 0.6, f = 0xd2a62a) {
  S.rund([0, -0.004, -0.02], [0, 0.03, -0.017], 0.0025, 0.0025, STAHL, { k: 'b', seg: 5 });
  S.kasten(
    -0.0245,
    0.0245,
    0.002,
    0.024,
    -l + 0.008,
    -0.008,
    (x, y, z) => mal(lin(f), rausch(x * 60, z * 30) > 0.78 ? 0.72 : 1),
    { k: 'g', fest: false }
  );
  for (const z of [-l, -0.008]) S.kasten(-0.026, 0.026, 0.001, 0.025, z, z + 0.008, 0x24211f, { fest: false });
  for (const [z, q] of [
    [-l / 2, 1],
    [-0.1, 0],
  ]) {
    S.kasten(-0.016, 0.016, 0.0235, 0.0246, z - 0.026, z + 0.026, 0x1f1e1c, { fest: false });
    S.rund(
      q ? [0, 0.022, z - 0.02] : [-0.012, 0.022, z],
      q ? [0, 0.022, z + 0.02] : [0.012, 0.022, z],
      0.0062,
      0.0062,
      0xc9e04a,
      { k: 'g', seg: 9 }
    );
    S.rund(
      q ? [0, 0.0232, z - 0.004] : [-0.0035, 0.0232, z],
      q ? [0, 0.0232, z + 0.005] : [0.0045, 0.0232, z],
      0.0056,
      0.0056,
      0xeef5b8,
      { k: 'g', seg: 8 }
    );
  }
}
// pliers hanging over a nail
export function zange(S, f = 0xb5402c) {
  S.rund([0, -0.004, -0.024], [0, 0.022, -0.021], 0.0022, 0.0022, STAHL, { k: 'b', seg: 5 });
  for (const s of [-1, 1]) {
    platte(
      S,
      [
        [s * 0.001, 0.016],
        [s * 0.011, 0.012],
        [s * 0.015, -0.03],
        [s * 0.003, -0.045],
      ],
      0.005,
      0.014,
      DUNKEL,
      { k: 'b' }
    );
    S.rohr(
      [
        [s * 0.004, 0.0095, -0.034],
        [s * 0.02, 0.0095, -0.075],
        [s * 0.036, 0.0095, -0.12],
        [s * 0.034, 0.0095, -0.172],
      ],
      t => 0.0055 + (t > 0.3 ? 0.0022 : 0),
      (x, y, z) => lin(z < -0.066 ? f : DUNKEL),
      { k: 'g', seg: 7 }
    );
  }
  S.rund([0, 0.004, -0.034], [0, 0.0165, -0.034], 0.0085, 0.0085, STAHL, { k: 'b', seg: 10 });
}
// an open-jaw spanner hanging by its ring, l long
export function schluessel(S, l = 0.18) {
  const b = 0.018 + l * 0.05;
  S.rund([0, -0.004, 0], [0, 0.018, 0.002], 0.002, 0.002, STAHL, { k: 'b', seg: 5 });
  S.an({ y: 0.008, z: -b * 0.42, kipp: 90 }, () =>
    S.rohr(ring(12, b * 0.42, 0), 0.0036, blank, { k: 'b', seg: 5, zu: true })
  );
  S.stab([0, 0.008, -b * 0.9], [0, 0.008, -l + b * 0.8], 0.0045, b * 0.42, blank, { k: 'b', oben: [1, 0, 0] });
  platte(
    S,
    [
      [-b * 0.32, -l + b * 0.9],
      [b * 0.32, -l + b * 0.9],
      [b * 0.62, -l + b * 0.3],
      [b * 0.5, -l - b * 0.32],
      [b * 0.24, -l - b * 0.3],
      [b * 0.2, -l + b * 0.16],
      [-b * 0.2, -l + b * 0.16],
    ],
    0.005,
    0.011,
    blank,
    { k: 'b' }
  );
  platte(
    S,
    [
      [-b * 0.32, -l + b * 0.9],
      [b * 0.2, -l + b * 0.16],
      [-b * 0.2, -l + b * 0.16],
      [-b * 0.24, -l - b * 0.3],
      [-b * 0.5, -l - b * 0.32],
      [-b * 0.62, -l + b * 0.3],
    ],
    0.005,
    0.011,
    blank,
    { k: 'b' }
  );
}
// a screwdriver hanging in its hole, the blade down
export function schraubendreher(S, l = 0.2, f = 0xb5402c) {
  S.an({ y: 0.017 }, () => {
    S.drehe(
      [
        [0.006, -0.012],
        [0.0125, 0],
        [0.0115, 0.03],
        [0.0135, 0.062],
        [0.012, 0.086],
        [0, 0.09],
      ],
      (x, y, z) => mal(lin(z > 0.066 ? 0x2a2724 : f), 0.8 + 0.2 * Math.abs(Math.cos(Math.atan2(y, x) * 3))),
      { k: 'g', seg: 12 }
    );
    S.rund([0, 0, -0.01], [0, 0, -l + 0.09], 0.0032, 0.0032, blank, { k: 'b', seg: 7 });
    S.stab([0, 0, -l + 0.092], [0, 0, -l + 0.08], 0.0075, 0.0016, STAHL, { k: 'b' });
  });
  S.kasten(-0.017, 0.017, 0, 0.032, -0.014, -0.006, 0x8f7350, { fest: false });
}
// ---------------- on the bench ----------------
// a bench hook over the front edge of the bench (the edge at y = 0, the bench towards −y, its top at z = 0): board, two cleats, kerfs, a piece of walnut on it
export function bankhaken(S, w = 0.24, d = 0.28) {
  const f = holz(0xc4a272, 0x957448, 5, 60);
  S.kasten(-w / 2, w / 2, -d, 0.022, 0.0006, 0.02, f, { w: 0.0008, fest: false });
  S.kasten(-w / 2, w / 2, 0.003, 0.025, -0.036, 0.001, f, { w: 0.0008, fest: false });
  S.kasten(-w / 2 + 0.03, w / 2, -d, -d + 0.034, 0.02, 0.052, f, { w: 0.0008, fest: false });
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 0.05 + S.z(0, 0.03);
    S.stab([x, -d + 0.05, 0.0204], [x + S.z(-0.002, 0.002), -d + S.z(0.1, 0.17), 0.0204], 0.0011, 0.0008, 0x4a3420);
  }
  for (const x of [-0.045, 0.012]) S.kasten(x, x + 0.0014, -d + 0.0005, -d + 0.0345, 0.034, 0.0522, 0x3a2818);
  S.kasten(-w / 2 + 0.055, w / 2 + 0.05, -d + 0.0345, -d + 0.078, 0.0202, 0.046, holz(0x6b4428, 0x3f2616, 3, 50), {
    w: 0.0005,
    fest: false,
  });
}
// the marks years of work leave on a top x0 … x1, y0 … y1 at z = 0: knife cuts, saw kerfs at the front edge (y1), rings of glue, pencil strokes
export function kerben(S, x0, x1, y0, y1, n = 30) {
  for (let i = 0; i < n; i++) {
    const a = S.z(0, TAU),
      l = S.z(0.012, 0.05),
      x = S.z(x0 + 0.05, x1 - 0.05),
      y = S.z(y0 + 0.05, y1 - 0.05);
    S.stab(
      [x - Math.cos(a) * l, y - Math.sin(a) * l, 0.0002],
      [x + Math.cos(a) * l, y + Math.sin(a) * l, 0.0002],
      S.z(0.0007, 0.0016),
      0.0005,
      i % 5 ? 0x8a6d4c : 0x6f6250,
      { kappe: false }
    );
  }
  for (let i = 0; i < n / 3; i++) {
    const x = S.z(x0 + 0.05, x1 - 0.05);
    S.kasten(x, x + S.z(0.0012, 0.002), y1 - S.z(0.008, 0.026), y1 + 0.0004, -S.z(0.004, 0.011), 0.0003, 0x6b5138, {
      fest: false,
    });
  }
  for (let i = 0; i < n / 4; i++)
    S.kugel(
      [S.z(x0 + 0.06, x1 - 0.06), S.z(y0 + 0.06, y1 - 0.06), 0.0004],
      [S.z(0.003, 0.009), S.z(0.003, 0.007), 0.0011],
      0xe0d3b0,
      { k: 'g', n: 8, m: 4 }
    );
}
// a folding rule, half open, lying
export function zollstock(S, f = 0xd9b65a) {
  let p = [0, 0],
    a = 0;
  for (let i = 0; i < 5; i++) {
    const l = 0.2,
      q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l],
      z = 0.002 + (i % 2) * 0.0034;
    S.stab([p[0], p[1], z], [q[0], q[1], z], 0.015, 0.0032, f, { k: 'g' });
    S.rund([q[0], q[1], 0], [q[0], q[1], 0.0075], 0.0035, 0.0035, STAHL, { k: 'b', seg: 7 });
    for (let k = 1; k < 9; k++) {
      const t = k / 9,
        m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      S.stab(
        [m[0], m[1], z + 0.0018],
        [m[0] - Math.sin(a) * 0.0065, m[1] + Math.cos(a) * 0.0065, z + 0.0018],
        0.0009,
        0.0003,
        0x2a2520,
        { kappe: false }
      );
    }
    p = q;
    a += (i % 2 ? -1 : 1) * [2.7, 2.2, 3.0, 2.5, 2.8][i];
  }
}
// strips ripped for the next boards, stacked crosswise on two bearers: along x, l long
export function kanteln(S, l = 0.5, n = 5) {
  const W = [0xd9b98a, 0x6b4428, 0xc99a63, 0x7d5232, 0xe0c69a];
  for (const x of [-l * 0.3, l * 0.3]) S.kasten(x - 0.012, x + 0.012, -0.13, 0.13, 0, 0.016, 0xa98c64, { w: 0.001 });
  let z = 0.016;
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < n - (k === 3 ? 2 : 0); i++) {
      const y = -0.12 + i * 0.05 + S.z(-0.002, 0.002),
        v = S.z(-0.014, 0.014),
        f = W[Math.floor(S.r() * 5)];
      S.kasten(-l / 2 + v, l / 2 + v, y, y + 0.045, z, z + 0.0445, holz(f, 0x6a5236, 2, 70), {
        w: 0.0004,
        fest: false,
      });
    }
    z += 0.045;
  }
}
// a case of n compartments for offcuts, one for each wood, w × d × h: end grain to the front, a paper label under each
export function restefach(S, w = 0.84, d = 0.4, h = 0.36, n = 4) {
  const A = [
      [0xd9b98a, 0xc2a070],
      [0x6b4428, 0x4a2d1a],
      [0xb5713f, 0x8f5530],
      [0xe3cf9f, 0xcdb27c],
    ],
    f = holz(0xb99a70, 0x8f7350, 4, 40);
  S.kasten(-w / 2, w / 2, -d / 2, d / 2, 0, 0.014, f, { w: 0.0008 });
  S.kasten(-w / 2, w / 2, -d / 2, d / 2, h - 0.014, h, f, { w: 0.0008 });
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.007 + (i * (w - 0.014)) / n;
    S.kasten(x - 0.007, x + 0.007, -d / 2, d / 2 - 0.004, 0.014, h - 0.014, f, { w: 0.0008, fest: false });
  }
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + 0.018 + (i * (w - 0.014)) / n,
      b = (w - 0.014) / n - 0.024;
    let z = 0.0145;
    for (let r = 0; r < 9 && z < h * (0.55 + 0.35 * ((i * 7) % 3) * 0.5); r++) {
      let x = x0;
      const t = S.z(0.022, 0.044);
      while (x < x0 + b - 0.02) {
        const q = Math.min(S.z(0.022, 0.062), x0 + b - x),
          l = S.z(0.16, d - 0.05),
          v = S.z(0.0, 0.035),
          c = A[i % 4][Math.floor(S.r() * 2)];
        S.kasten(
          x,
          x + q - 0.0014,
          d / 2 - 0.012 - v - l,
          d / 2 - 0.012 - v,
          z,
          z + t - 0.001 - (S.r() < 0.3 ? 0.006 : 0),
          (px, py, pz) => mal(lin(c), 0.82 + 0.26 * Math.abs(Math.sin(Math.hypot(px - x0 - 0.02, pz + 0.05) * 420))),
          { fest: false, j: 0.12 }
        );
        x += q;
      }
      z += t;
    }
    S.kasten(x0 + b * 0.28, x0 + b * 0.72, d / 2 - 0.0005, d / 2 + 0.0005, 0.0015, 0.0128, 0xece5d2);
    S.kasten(x0 + b * 0.34, x0 + b * (0.5 + 0.05 * i), d / 2 + 0.0005, d / 2 + 0.0008, 0.0055, 0.0085, 0x3f4a63);
  }
}
// a lamp clamped to an edge: the clamp round the edge at the origin (the board towards −z), a bent arm, a spun aluminium shade looking down and forward
export function klemmlampe(S) {
  S.kasten(-0.014, 0.014, -0.05, 0.012, 0.001, 0.006, 0x8f9598, { k: 'b', fest: false });
  S.kasten(-0.014, 0.014, -0.05, 0.012, -0.034, -0.029, 0x8f9598, { k: 'b', fest: false });
  S.kasten(-0.014, 0.014, 0.008, 0.014, -0.034, 0.006, 0x8f9598, { k: 'b', fest: false });
  S.rund([0, -0.02, 0.006], [0, -0.02, 0.03], 0.006, 0.006, STAHL, { k: 'b', seg: 8 });
  S.rohr(
    [
      [0, -0.02, 0.028],
      [0.01, -0.03, 0.12],
      [0.03, 0.0, 0.21],
      [0.045, 0.08, 0.25],
      [0.05, 0.15, 0.225],
    ],
    t => 0.0065 + 0.0008 * Math.sin(t * 190),
    0x2b2a29,
    { k: 'g', seg: 7 }
  );
  S.an({ x: 0.051, y: 0.158, z: 0.216, kipp: 28 }, () => {
    S.rund([0, 0, 0.02], [0, 0, -0.03], 0.017, 0.021, 0x2b2a29, { k: 'g', seg: 12 });
    S.tuch(
      22,
      6,
      (u, v) => {
        const r = 0.021 + 0.06 * Math.sin(v * 1.5);
        return [Math.cos(u * TAU) * r, -Math.sin(u * TAU) * r, -0.02 - 0.085 * v * v - 0.012 * v];
      },
      blank,
      { k: 'b', dicke: 0.001 }
    );
    S.kugel([0, 0, -0.062], [0.024, 0.024, 0.032], 0xf0ead8, { k: 'g', n: 12, m: 8 });
  });
}
// an oil can with its long thin spout
export function oelkanne(S, f = 0x6a7f74) {
  S.drehe(
    [
      [0, 0.002],
      [0.044, 0],
      [0.046, 0.004],
      [0.044, 0.03],
      [0.014, 0.078],
      [0.011, 0.088],
      [0, 0.088],
    ],
    (x, y, z) => (rausch(x * 70 + 1, y * 70 + z * 40) > 0.7 ? L(f, 0x6b4a38, 0.7) : lin(f)),
    { k: 'g', seg: 18 }
  );
  S.rohr(
    [
      [0, 0, 0.082],
      [0.006, 0, 0.13],
      [0.034, 0, 0.185],
      [0.075, 0, 0.222],
    ],
    t => 0.0052 - 0.0034 * t,
    MESSING,
    { k: 'b', seg: 7 }
  );
  S.rohr(
    [
      [-0.03, 0, 0.05],
      [-0.066, 0, 0.066],
      [-0.066, 0, 0.034],
      [-0.044, 0, 0.018],
    ],
    0.0035,
    DUNKEL,
    { k: 'b', seg: 6 }
  );
}
// a bottle of brown glass with a cork, a third full; no label but a strip of tape
export function flasche(S, f = 0x5a3216, h = 0.2) {
  const r = h * 0.19;
  S.drehe(
    [
      [0, 0.004],
      [r * 0.92, 0],
      [r, 0.006],
      [r, h * 0.58],
      [r * 0.82, h * 0.7],
      [r * 0.36, h * 0.8],
      [r * 0.34, h * 0.93],
      [r * 0.42, h * 0.935],
      [r * 0.42, h * 0.965],
      [r * 0.3, h * 0.97],
    ],
    (x, y, z) => mal(lin(f), z < h * 0.32 ? 0.55 : 0.9 + 0.3 * Math.max(0, Math.cos(Math.atan2(y, x) * 1 - 0.8)) ** 8),
    { k: 'g', seg: 18 }
  );
  S.rund([0, 0, h * 0.95], [0, 0, h * 1.03], r * 0.3, r * 0.36, 0xb98f63, { seg: 9 });
  S.drehe(
    [
      [r * 1.012, h * 0.3],
      [r * 1.012, h * 0.42],
    ],
    0xe6dcc2,
    { seg: 10, bogen: 2.1, a0: 0.5 }
  );
}
// a thermos flask with its cup beside it, coffee in it
export function thermos(S, f = 0x3f5a46) {
  S.drehe(
    [
      [0, 0],
      [0.042, 0],
      [0.044, 0.006],
      [0.044, 0.0125],
      [0.044, 0.014],
      [0.044, 0.09],
      [0.044, 0.15],
      [0.044, 0.198],
      [0.044, 0.2],
      [0.044, 0.21],
      [0.034, 0.232],
      [0.03, 0.236],
      [0.03, 0.262],
      [0, 0.264],
    ],
    (x, y, z) =>
      z < 0.013 || z > 0.199 ? lin(0xb4babc) : mal(lin(f), rausch(x * 60, y * 60 + z * 25) > 0.8 ? 1.5 : 1),
    { k: 'g', seg: 20 }
  );
  S.an({ x: 0.1, y: 0.02 }, () => {
    S.drehe(
      [
        [0, 0],
        [0.029, 0],
        [0.035, 0.055],
        [0.033, 0.055],
        [0.029, 0.03],
      ],
      0xb4babc,
      { k: 'b', seg: 16 }
    );
    S.drehe(
      [
        [0.031, 0.036],
        [0, 0.0362],
      ],
      0x2c1a10,
      { k: 'g', seg: 14, j: 0 }
    );
  });
}
// a cable drum on its frame, the cable wound on it, its end with the plug on the floor
export function kabeltrommel(S, f = 0xc8601f) {
  const m = 0.165;
  for (const s of [-1, 1]) {
    S.rohr(
      [
        [-0.13, s * 0.085, 0.009],
        [0.13, s * 0.085, 0.009],
        [0.05, s * 0.085, 0.3],
        [0, s * 0.085, 0.34],
        [-0.05, s * 0.085, 0.3],
      ],
      0.0085,
      0x2f3234,
      { k: 'g', seg: 7, zu: true }
    );
    S.an({ y: s * 0.066, z: m, kipp: 90 }, () =>
      S.drehe(
        [
          [0, -0.004],
          [0.13, -0.004],
          [0.134, 0],
          [0.13, 0.004],
          [0, 0.004],
        ],
        0x24211f,
        { k: 'g', seg: 26 }
      )
    );
  }
  S.rund([-0.0, -0.085, 0.34], [0, 0.085, 0.34], 0.011, 0.011, 0x24211f, { k: 'g', seg: 8 });
  S.rund([0, -0.09, m], [0, 0.09, m], 0.012, 0.012, DUNKEL, { k: 'b', seg: 9 });
  for (let i = 0; i < 9; i++)
    S.an({ y: -0.055 + i * 0.0137, z: m, kipp: 90, dreh: 0 }, () =>
      S.rohr(ring(22, 0.098 + 0.004 * (i % 2), 0), 0.0068, f, { k: 'g', seg: 5, zu: true, j: 0.1 })
    );
  S.rohr(
    [
      [0.098, 0.02, m],
      [0.12, 0.05, 0.08],
      [0.17, 0.1, 0.007],
      [0.26, 0.13, 0.007],
      [0.3, 0.07, 0.007],
    ],
    0.0068,
    f,
    { k: 'g', seg: 6 }
  );
  S.rund([0.3, 0.07, 0.0175], [0.318, 0.022, 0.0175], 0.0175, 0.016, 0x24211f, { k: 'g', seg: 9 });
}
// one plain tile lying, its round end towards +y, moss on it
export function biber(S, f = 0x9a4f38) {
  const P = [
    [-0.085, -0.19],
    [0.085, -0.19],
    [0.085, 0.1],
  ];
  for (let i = 1; i < 8; i++) P.push([Math.cos((i / 8) * Math.PI) * 0.085, 0.1 + Math.sin((i / 8) * Math.PI) * 0.09]);
  P.push([-0.085, 0.1]);
  S.vieleck(
    P,
    0,
    0.014,
    (x, y, z) => (rausch(x * 26 + f, y * 26) > 0.66 ? L(f, 0x5d6b3f, 0.75) : L(f, 0x6b4a3c, rausch(x * 60, y * 40))),
    {}
  );
}
// ---------------- what stands on the shelves of a garage ----------------
// each: along x from 0, its depth round y = 0, → its width
export const REGAL = {
  // a cardboard box, taped, one flap up, a corner soft
  karton(S, w = 0.3, h = 0.2, d = 0.3) {
    const f = (x, y, z) => L(0xb08a58, 0x8f6c42, rausch(x * 9, z * 9 + y * 5) + (z < 0.02 ? 0.3 : 0));
    S.kasten(0, w, -d / 2, d / 2, 0, h, f, { w: 0.0035 });
    S.kasten(w / 2 - 0.022, w / 2 + 0.022, -d / 2 - 0.0008, d / 2 + 0.0008, h - 0.055, h + 0.0012, 0xc9ab7c, {
      k: 'g',
      fest: false,
    });
    S.stab([0.003, -d / 2 + 0.01, h + 0.001], [0.003, d / 2 - 0.01, h + 0.001], 0.002, 0.003, 0x7a5a36);
    S.tuch(3, 2, (u, v) => [w * (1 - 0.32 * v), (u - 0.5) * d * 0.96, h + 0.002 + 0.075 * Math.sin(v * 1.3)], f, {
      dicke: 0.003,
    });
    for (const s of [-1, 1])
      S.kasten(
        w * 0.3,
        w * 0.62,
        s * (d / 2 + 0.0006) - 0.0006,
        s * (d / 2 + 0.0006) + 0.0006,
        h * 0.32,
        h * 0.6,
        0xe9e4d6,
        { fest: false }
      );
    return w;
  },
  // a stacking box of plastic with a grip and ribs, full of odds and ends
  kasten(S, w = 0.34, h = 0.18, d = 0.32, f = 0x3f5f86) {
    const t = 0.006,
      g = { k: 'g', w: 0.0006 };
    S.kasten(0, w, -d / 2, d / 2, 0, t, f, g);
    for (const s of [-1, 1]) {
      S.kasten(0, w, s > 0 ? d / 2 - t : -d / 2, s > 0 ? d / 2 : -d / 2 + t, 0, h, f, g);
      S.kasten(s > 0 ? w - t : 0, s > 0 ? w : t, -d / 2, d / 2, 0, h * (s < 0 ? 0.72 : 1), f, g);
      for (let i = 1; i < 5; i++)
        S.kasten(
          (i * w) / 5 - 0.003,
          (i * w) / 5 + 0.003,
          s * (d / 2 + 0.002) - 0.003,
          s * (d / 2 + 0.002) + 0.003,
          0.012,
          h - 0.02,
          f,
          { k: 'g', fest: false }
        );
    }
    S.rohr(
      Array.from({ length: 2 }, (_, i) => [0, (i - 0.5) * d, h * 0.72]),
      0.005,
      f,
      { k: 'g', seg: 6 }
    );
    for (let i = 0; i < 9; i++) {
      const x = S.z(0.04, w - 0.05),
        y = S.z(-d / 2 + 0.05, d / 2 - 0.05);
      S.stab(
        [x, y, 0.0065],
        [x + S.z(-0.02, 0.02), y + S.z(-0.02, 0.02), h * S.z(0.8, 1.15)],
        S.z(0.012, 0.04),
        S.z(0.01, 0.03),
        [0xa98a62, 0x6d7276, 0xb5402c, 0x2f4f86, 0xd2a62a, 0x24211f][i % 6],
        { k: i % 3 ? 'g' : 'm' }
      );
    }
    return w;
  },
  // paint tins, drops down their sides, one on another
  dosen(S, n = 3) {
    let x = 0;
    for (let i = 0; i < n; i++) {
      const r = S.z(0.052, 0.082),
        h = r * S.z(1.5, 2),
        f = [0xe2b92c, 0x8a3b32, 0xe9e6da, 0x55705a, 0x5d7f94, 0x6a3f2b][Math.floor(S.r() * 6)],
        dose = (q, k) => {
          S.drehe(
            [
              [0, 0.002],
              [q, 0],
              [q * 1.02, 0.004],
              [q, 0.008],
              [q, k * 0.95],
              [q * 1.03, k * 0.965],
              [q * 1.03, k],
              [q * 0.93, k],
              [q * 0.9, k * 0.975],
              [0, k * 0.975],
            ],
            (a, b, z) =>
              z > k * 0.18 && z < k * 0.8
                ? L(0xe4dfd0, 0xbfb8a6, rausch(a * 40, b * 40 + z * 20))
                : L(0xa9b0b3, 0x7b7168, rausch(a * 60 + 2, b * 60)),
            { k: 'b', seg: 18 }
          );
          for (let j = 0; j < 4; j++) {
            const a = S.z(0, TAU),
              l = S.z(0.2, 0.65) * k;
            S.rohr(
              [0, 0.4, 1].map(t => [
                Math.cos(a + t * 0.04) * (q + 0.0016),
                Math.sin(a + t * 0.04) * (q + 0.0016),
                k * 0.99 - t * l,
              ]),
              t => 0.0035 + 0.0022 * t,
              f,
              { k: 'g', seg: 5 }
            );
          }
          S.drehe(
            [
              [q * 0.6, k * 0.98],
              [q * 0.35, k * 0.983],
              [0, k * 0.982],
            ],
            f,
            { k: 'g', seg: 9, form: w => 1 + 0.25 * Math.sin(w * 3) }
          );
        };
      S.an({ x: x + r * 1.03, y: S.z(-0.04, 0.04), dreh: S.z(0, 360) }, () => {
        dose(r, h);
        if (S.r() < 0.35) S.an({ z: h, x: 0.004 }, () => dose(r * 0.86, h * 0.8));
      });
      x += 2 * r * 1.03 + 0.014;
    }
    return x;
  },
  // canisters of oil and coolant: a grip cast in, a ribbed cap; no labels, only what is left of them
  kanister(S, n = 3) {
    const F = [0x3a3f45, 0xb5402c, 0x39604a, 0xc9c4b4, 0x2f4f86];
    for (let i = 0; i < n; i++) {
      const f = F[Math.floor(S.r() * 5)];
      S.an({ x: 0.046 + i * 0.104, y: S.z(-0.03, 0.03), dreh: 90 + S.z(-8, 8) }, () => {
        const h = S.z(0.2, 0.235);
        S.kasten(-0.066, 0.066, -0.037, 0.037, 0, h * 0.8, f, { k: 'g', w: 0.002 });
        platteX(
          S,
          [
            [-0.066, h * 0.8],
            [0.066, h * 0.8],
            [0.05, h],
            [0.012, h],
            [-0.062, h * 0.9],
          ],
          -0.034,
          0.034,
          f
        );
        S.rund([0.031, 0, h], [0.031, 0, h + 0.022], 0.0155, 0.0155, 0x24211f, { k: 'g', seg: 12 });
        S.rohr(
          [
            [-0.06, 0, h * 0.88],
            [-0.05, 0, h * 1.03],
            [-0.004, 0, h * 1.06],
            [0.01, 0, h * 0.99],
          ],
          0.0075,
          f,
          { k: 'g', seg: 7 }
        );
        for (const s of [-1, 1])
          S.kasten(-0.045, 0.045, s * 0.0378 - 0.0006, s * 0.0378 + 0.0006, h * 0.2, h * 0.62, L2(f), { fest: false });
      });
    }
    return n * 0.104;
  },
  // clay pots one in another, lying a little askew
  toepfe(S, r = 0.09, n = 5) {
    for (let i = 0; i < n; i++)
      S.an(
        { x: r * 1.05 + S.z(-0.003, 0.003), y: S.z(-0.003, 0.003), z: i * r * 0.36, kipp: i ? S.z(-2.5, 2.5) : 0 },
        () => {
          const h = r * 1.65;
          S.drehe(
            [
              [0, 0.002],
              [r * 0.66, 0],
              [r * 0.9, h * 0.74],
              [r * 1.0, h * 0.75],
              [r * 1.02, h],
              [r * 0.92, h],
              [r * 0.84, h * 0.74],
              [r * 0.6, 0.012],
            ],
            (x, y, z) => L(0xb4653f, 0xd0a488, rausch(x * 34 + i, y * 34 + z * 20) * (z < h * 0.5 ? 1 : 0.5)),
            { seg: 20 }
          );
        }
      );
    return r * 2.1;
  },
  // spray cans with their caps
  spray(S, n = 4) {
    for (let i = 0; i < n; i++) {
      const f = [0xb5402c, 0x2f4f86, 0xb9bdbf, 0xd2a62a, 0x39604a][(i * 3 + Math.floor(S.r() * 5)) % 5];
      S.an({ x: 0.032 + i * 0.07, y: S.z(-0.05, 0.05) }, () => {
        S.drehe(
          [
            [0, 0.002],
            [0.027, 0],
            [0.028, 0.006],
            [0.028, 0.0085],
            [0.028, 0.05],
            [0.028, 0.095],
            [0.028, 0.1385],
            [0.028, 0.142],
            [0.021, 0.153],
            [0.0215, 0.155],
          ],
          (x, y, z) =>
            z < 0.008 || z > 0.14 ? lin(0xb9bdbf) : L(f, 0x9a9488, rausch(x * 80, z * 30 + y * 60) > 0.8 ? 0.5 : 0),
          { k: 'g', seg: 16 }
        );
        S.drehe(
          [
            [0.0235, 0.153],
            [0.023, 0.186],
            [0.02, 0.19],
            [0, 0.19],
          ],
          i % 3 ? f : 0xe9e4d6,
          { k: 'g', seg: 16 }
        );
      });
    }
    return n * 0.07;
  },
  // jars with screws and nails, their lids
  glaeser(S, n = 4, glas) {
    for (let i = 0; i < n; i++)
      S.an({ x: 0.04 + i * 0.085, y: S.z(-0.035, 0.035) }, () => glas(S, Math.floor(S.r() * 6)));
    return n * 0.085;
  },
  // an electric hedge trimmer, its blade in the sheath
  heckenschere(S) {
    const f = 0xc8601f;
    S.kasten(0, 0.2, -0.045, 0.045, 0.004, 0.085, f, { k: 'g', w: 0.004 });
    S.kasten(0.02, 0.17, -0.0465, 0.0465, 0.03, 0.045, 0x24211f, { k: 'g', w: 0.001, fest: false });
    S.rohr(
      [
        [0.02, 0, 0.08],
        [0.0, 0, 0.14],
        [0.09, 0, 0.155],
        [0.17, 0, 0.13],
        [0.18, 0, 0.08],
      ],
      0.0125,
      0x24211f,
      { k: 'g', seg: 8 }
    );
    S.rohr(
      [
        [0.194, -0.04, 0.036],
        [0.215, -0.066, 0.045],
        [0.215, -0.075, 0.1],
        [0.215, 0, 0.15],
        [0.215, 0.075, 0.1],
        [0.215, 0.066, 0.045],
        [0.194, 0.04, 0.036],
      ],
      0.0095,
      0x24211f,
      { k: 'g', seg: 7 }
    );
    S.kasten(0.2, 0.62, -0.022, 0.022, 0.018, 0.034, 0x2b2a29, { k: 'g', w: 0.0014, fest: false });
    S.kasten(0.6, 0.645, -0.014, 0.014, 0.022, 0.028, STAHL, { k: 'b', fest: false });
    S.kasten(0.6, 0.61, -0.02, 0.02, 0, 0.018, 0x24211f, { k: 'g' });
    return 0.65;
  },
  // work gloves thrown on a heap
  handschuhe(S) {
    for (const [x, y, a, f] of [
      [0.08, 0.02, 20, 0xc9a24a],
      [0.14, -0.03, 160, 0xa9803a],
    ])
      S.an({ x, y, z: 0.013 + (a > 90 ? 0.018 : 0), dreh: a }, () => {
        S.kugel([0, 0, 0], [0.056, 0.042, 0.013], (px, py) => L(f, 0x7a5a30, rausch(px * 50, py * 50)), {
          k: 's',
          n: 12,
          m: 6,
        });
        S.kugel([-0.075, 0, 0.001], [0.034, 0.038, 0.0125], 0x6d7a70, { k: 'y', n: 10, m: 6 });
        for (let i = 0; i < 4; i++)
          S.rohr(
            [
              [0.04, -0.027 + i * 0.018, 0],
              [0.078, -0.032 + i * 0.021, 0.004],
              [0.1 + (i === 1 || i === 2 ? 0.012 : 0), -0.034 + i * 0.023, -0.003],
            ],
            0.0093,
            f,
            { k: 's', seg: 6 }
          );
        S.rohr(
          [
            [-0.01, 0.034, 0],
            [0.018, 0.058, 0.002],
            [0.042, 0.066, -0.002],
          ],
          0.0098,
          f,
          { k: 's', seg: 6 }
        );
      });
    return 0.22;
  },
};
// (a prism lying along y over an outline in (x, z), as platte but for things standing on z = 0)
function platteX(S, P, y0, y1, f) {
  S.an({ kipp: -90 }, () =>
    S.vieleck(
      P.map(q => [q[0], -q[1]]),
      y0,
      y1,
      f,
      { k: 'g' }
    )
  );
}
const L2 = f => (x, y, z) => L(0xe6e0cf, f, rausch(x * 60 + 3, z * 40) > 0.56 ? 0.8 : 0.1);
// a steel tool box that opens like a stair, closed, its long handle up; about 42 × 20 × 21 cm
export function werkzeugkasten(S, f = 0xa8322a) {
  const lack = (x, y, z) => (rausch(x * 28 + 1, z * 34 + y * 20) > 0.78 ? L(f, 0x5a3f32, 0.75) : lin(f)),
    g = { k: 'g', w: 0.0012 };
  S.kasten(-0.21, 0.21, -0.1, 0.1, 0, 0.115, lack, g);
  for (const s of [-1, 1]) {
    S.an({ y: s * 0.052, z: 0.117, kipp: -s * 3 }, () => S.kasten(-0.208, 0.208, -0.048, 0.048, 0, 0.055, lack, g));
    for (const x of [-0.2115, 0.2115]) {
      S.stab([x, s * 0.03, 0.06], [x, s * 0.075, 0.15], 0.0025, 0.014, STAHL, { k: 'b', oben: [1, 0, 0] });
      S.stab([x, s * 0.075, 0.06], [x, s * 0.03, 0.15], 0.0025, 0.014, STAHL, { k: 'b', oben: [1, 0, 0] });
    }
  }
  S.rohr(
    [
      [-0.2, 0, 0.165],
      [-0.2, 0, 0.196],
      [-0.17, 0, 0.206],
      [0.17, 0, 0.206],
      [0.2, 0, 0.196],
      [0.2, 0, 0.165],
    ],
    0.0065,
    STAHL,
    { k: 'b', seg: 7 }
  );
  S.rund([-0.06, 0, 0.206], [0.06, 0, 0.206], 0.0115, 0.0115, 0x24211f, { k: 'g', seg: 9 });
}
// a parallel vice on the edge of a bench: the edge at y = 0, the top at z = 0
export function schraubstock(S, f = 0x34568a) {
  const lack = (x, y, z) => (rausch(x * 50 + 1, z * 50 + y * 30) > 0.8 ? lin(0x6d5a4c) : lin(f)),
    g = { k: 'g', w: 0.0012 };
  S.drehe(
    [
      [0, 0],
      [0.078, 0],
      [0.078, 0.014],
      [0.05, 0.022],
      [0.046, 0.045],
      [0, 0.045],
    ],
    lack,
    { k: 'g', seg: 18 }
  );
  S.kasten(-0.045, 0.045, -0.06, 0.055, 0.04, 0.085, lack, g);
  S.kasten(-0.055, 0.055, -0.03, 0.008, 0.08, 0.142, lack, g);
  S.kasten(-0.03, 0.03, 0.05, 0.15, 0.046, 0.08, lack, g);
  S.kasten(-0.055, 0.055, 0.05, 0.088, 0.045, 0.142, lack, g);
  for (const y of [0.0075, 0.05])
    S.kasten(-0.056, 0.056, y - 0.004, y + 0.004, 0.116, 0.143, STAHL, { k: 'b', fest: false });
  S.rund([0, 0.088, 0.063], [0, 0.185, 0.063], 0.0095, 0.0095, STAHL, { k: 'b', seg: 9 });
  S.rund([-0.075, 0.176, 0.045], [0.075, 0.176, 0.083], 0.0048, 0.0048, STAHL, { k: 'b', seg: 7 });
  for (const s of [-1, 1]) S.kugel([s * 0.075, 0.176, 0.064 + s * 0.019], 0.008, STAHL, { k: 'b', n: 8, m: 6 });
  for (const s of [-1, 1])
    S.rund([s * 0.058, -0.03, 0.013], [s * 0.058, -0.03, 0.022], 0.0075, 0.0075, 0x7b7168, { k: 'b', seg: 6 });
}
// a sack w × d, h high, lying: soft edges, creases, its seam at both ends
export function sack(S, w = 0.55, d = 0.36, h = 0.14, f = 0x5a4030, o = {}) {
  const ph = S.z(0, 9),
    A = lin(f),
    B = lin(o.f2 || 0x3a2a20);
  for (const s of [1, -1])
    S.tuch(
      22,
      14,
      (u, v) => {
        const X = (s > 0 ? 1 : -1) * Math.sin((u - 0.5) * Math.PI) * 0.5,
          Y = Math.sin((v - 0.5) * Math.PI) * 0.5,
          q = Math.pow(Math.max(0, (1 - Math.abs(2 * X) ** 3) * (1 - Math.abs(2 * Y) ** 3)), 0.42),
          k =
            0.05 * Math.sin(X * 26 + ph + Y * 4) * (Math.abs(2 * X) > 0.55 ? 1 : 0.3) +
            0.16 * (rausch(X * 5 + ph, Y * 4) - 0.5);
        return [
          X * w * (1 - 0.05 * Math.cos(Math.PI * Y)),
          Y * d,
          s > 0 ? h * 0.3 + h * 0.7 * q * (1 + k) : h * 0.3 * (1 - q),
        ];
      },
      (x, y) => mische(A, B, rausch(x * 9 + ph, y * 9) * 0.6 + (o.streif && Math.abs(x) < w * 0.22 ? -0.4 : 0)),
      { k: 'g', beide: false, j: 0 }
    );
  if (o.streif)
    S.tuch(
      6,
      8,
      (u, v) => [
        (u - 0.5) * w * 0.44,
        (v - 0.5) * d * 0.7,
        h * (1.0 + 0.012) + 0.1 * h * (rausch((u - 0.5) * 2.2 + ph, (v - 0.5) * 2.8) - 0.5),
      ],
      o.streif,
      { k: 'g', beide: false }
    );
}
// a car tyre lying, r its radius, b its width: tread blocks round it
export function reifen(S, r = 0.3, b = 0.18) {
  const f = (x, y, z) => L(0x24221f, 0x4a4640, rausch(x * 20, y * 20 + z * 30) * 0.8);
  S.drehe(
    [
      [r * 0.6, b * 0.12],
      [r * 0.64, 0.01],
      [r * 0.82, 0],
      [r * 0.95, b * 0.08],
      [r, b * 0.22],
      [r, b * 0.78],
      [r * 0.95, b * 0.92],
      [r * 0.82, b],
      [r * 0.64, b - 0.01],
      [r * 0.6, b * 0.88],
      [r * 0.7, b * 0.6],
      [r * 0.7, b * 0.4],
      [r * 0.6, b * 0.12],
    ],
    f,
    { seg: 34 }
  );
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    for (const [z0, z1, v] of [
      [0.2, 0.46, 0],
      [0.54, 0.8, 0.5],
    ])
      S.an({ dreh: ((a + (v * TAU) / 40) * 180) / Math.PI }, () =>
        S.kasten(r - 0.004, r + 0.006, -0.017, 0.017, b * z0, b * z1, 0x2b2926, { fest: false })
      );
  }
}
// ---------------- garden tools leaning at a wall: the foot on z = 0 at y = 0, the wall at y = −t, the top at height h against it ----------------
export function gartengeraet(S, art, t = 0.24, h = 1.42) {
  const kipp = (Math.atan2(t, h) * 180) / Math.PI,
    l = Math.hypot(t, h),
    stiel = (z0, z1, f = ESCHE) =>
      S.rohr(
        [
          [0, 0, z0],
          [0.004, 0.002, (z0 + z1) / 2],
          [0, 0, z1],
        ],
        u => 0.0155 - 0.0012 * Math.sin(u * 3),
        holz(f, 0x7d5f3c, 6, 4),
        { seg: 9 }
      );
  S.an({ kipp }, () => {
    if (art === 'spaten') {
      S.tuch(
        8,
        8,
        (u, v) => {
          const x = (u - 0.5) * 0.19 * (v < 0.12 ? 0.86 + v * 1.2 : 1);
          return [x, 0.012 * Math.cos((u - 0.5) * 3) - 0.008 + 0.018 * Math.sin(v * 2.6), v * 0.29];
        },
        (x, y, z) =>
          z < 0.1 ? L(0x6b5a46, 0x8a7a62, rausch(x * 40, z * 40)) : L(0x7d8284, 0x7b4a31, rausch(x * 24 + 2, z * 20)),
        { k: 'b', dicke: 0.0025 }
      );
      S.rund([0, 0.0, 0.22], [0, 0, 0.42], 0.02, 0.0165, 0x6d7276, { k: 'b', seg: 10 });
      stiel(0.4, l - 0.09);
      S.rohr(
        [
          [0, 0, l - 0.1],
          [-0.055, 0, l - 0.05],
          [-0.055, 0, l - 0.012],
          [0.055, 0, l - 0.012],
          [0.055, 0, l - 0.05],
          [0, 0, l - 0.1],
        ],
        0.0125,
        holz(ESCHE),
        { k: 'g', seg: 8 }
      );
    } else if (art === 'gabel') {
      for (let i = 0; i < 4; i++)
        S.rohr(
          [
            [-0.081 + i * 0.054, 0.012, 0.0],
            [-0.081 + i * 0.054, 0.004, 0.15],
            [-0.075 + i * 0.05, -0.002, 0.27],
            [(i - 1.5) * 0.02, 0, 0.31],
          ],
          u => 0.0042 + 0.0026 * u,
          (x, y, z) => L(0x6d7276, 0x7b4a31, rausch(x * 40, z * 20)),
          { k: 'b', seg: 6 }
        );
      S.stab([-0.078, 0, 0.275], [0.078, 0, 0.275], 0.012, 0.014, 0x6d7276, { k: 'b' });
      S.rund([0, 0, 0.28], [0, 0, 0.42], 0.02, 0.0165, 0x6d7276, { k: 'b', seg: 10 });
      stiel(0.4, l - 0.09);
      S.rohr(
        [
          [0, 0, l - 0.1],
          [-0.055, 0, l - 0.05],
          [-0.055, 0, l - 0.012],
          [0.055, 0, l - 0.012],
          [0.055, 0, l - 0.05],
          [0, 0, l - 0.1],
        ],
        0.0125,
        0x24211f,
        { k: 'g', seg: 8 }
      );
    } else {
      stiel(0, l);
      if (art === 'harke') {
        S.stab([-0.2, 0.016, l], [0.2, 0.016, l], 0.012, 0.016, 0x6d7276, { k: 'b' });
        for (let i = 0; i < 13; i++)
          S.rohr(
            [
              [-0.192 + i * 0.032, 0.016, l],
              [-0.192 + i * 0.032, 0.05, l - 0.012],
              [-0.192 + i * 0.032, 0.078, l - 0.03],
            ],
            u => 0.0042 - 0.002 * u,
            0x6d7276,
            { k: 'b', seg: 5 }
          );
      } else if (art === 'hacke') {
        S.rohr(
          [
            [0, 0, l - 0.06],
            [0, 0.006, l + 0.012],
            [0, 0.03, l + 0.03],
          ],
          0.01,
          0x6d7276,
          { k: 'b', seg: 7 }
        );
        S.stab(
          [0, 0.028, l + 0.03],
          [0, 0.14, l - 0.012],
          0.15,
          0.003,
          (x, y, z) => L(0x6d7276, 0x7b4a31, rausch(x * 24, y * 30 + z * 9)),
          { k: 'b', oben: [0, 0.4, 1] }
        );
      }
    }
  });
}
// a bow saw hanging by its frame, l long along x
export function buegelsaege(S, l = 0.61, f = 0xb5402c) {
  const P = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    P.push([-Math.cos(a) * l * 0.5, 0.014, -0.17 + 0.165 * Math.sin(a) ** 0.62]);
  }
  S.rohr(P, 0.0098, (x, y, z) => (rausch(x * 40, z * 40) > 0.8 ? lin(0x6b4a38) : lin(f)), { k: 'g', seg: 8 });
  S.tuch(20, 1, (u, v) => [(u - 0.5) * l * 0.98, 0.0135, -0.178 - v * 0.022], blank, { k: 'b', dicke: 0.001 });
  for (let i = 0; i < 44; i++)
    S.stab([(i / 44 - 0.49) * l, 0.0138, -0.2], [(i / 44 - 0.485) * l, 0.0138, -0.2068], 0.001, 0.006, 0xa9aeb0, {
      k: 'b',
      oben: [1, 0, 0],
    });
  S.rund([0, -0.004, -0.018], [0, 0.036, -0.014], 0.0032, 0.0032, STAHL, { k: 'b', seg: 6 });
}
