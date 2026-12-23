// ===================== natur-tierchen 2: the bodies of the garden's small animals, built from measurements (GTKOERPER) =====================
// Hedgehog, squirrel, wood mouse, cat; blackbird, robin, great and blue tit, house sparrow, white wagtail, dipper, kingfisher; common frog
// and toad, alpine newt, sand lizard, slow-worm; two snails; a pipistrelle. No model from elsewhere: lofts, balls, feathers, spines and
// tufts of hair from the kit of tiere/tiere_koerper.js (TKOERPER.kit), measured in centimetres here and in the animals' true size in the
// world. Each is ONE SkinnedMesh with TKOERPER.mat – one draw call, no texture, no new shader program –, coat and plumage in the vertices.
//   GTKOERPER.make(kind, variant) → A { g, mesh, b (bones), len, wid, hgt, anim(dt, v, o), dispose() }
// Frame: x to the animal's left, y up, z forward (the nose), the feet at y = 0; g turns with rotation.y = π − azimuth.
// o of anim: birds { flug, schlag, kopf, nick, pick, wipp, tauch, sing, wurm } · mammals { sitz, lieg, kugel, grab, kopf, nick, lausch } ·
// frogs { sprung, kehle } · newt, lizard, slow-worm { schwimm, kopf } · snails { rein }
import * as THREE from 'three';
import { TKOERPER } from './tiere_koerper.js';
export const GTKOERPER = (() => {
  const { Builder, loft, ball, skel, V3, mix, sst, hash } = TKOERPER.kit,
    lin = TKOERPER.lin;
  const S = { built: {}, n: 0 };
  const PI = Math.PI,
    TAU = PI * 2,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // ---------- small helpers of the workshop (all in centimetres) ----------
  const w1 = (sk, n, w = 1) => [sk.idx[n], w];
  const korn = (c, q, k = 0.08) => {
    const v = 1 + (hash(q.x * 0.31, q.y * 0.37, q.z * 0.29) - 0.5) * 2 * k;
    return [c[0] * v, c[1] * v, c[2] * v];
  };
  // the stations drawn smooth: place, girth and bones run in one curve through them (the kit's own steps between two stations start and end
  // level – on something small one sees a ring at every station)
  const crom = (a, b, c, d, t) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function glatt(st, sub) {
    const O = [],
      n = st.length,
      at = i => st[clamp(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < sub; k++) {
        const t = k / sub,
          [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
          M = new Map(),
          f = (g, min) => Math.max(min, crom(g(a), g(b), g(c), g(d), t));
        for (const [j, w] of b.w) M.set(j, (M.get(j) || 0) + w * (1 - t));
        for (const [j, w] of c.w) M.set(j, (M.get(j) || 0) + w * t);
        const lo = Math.min(b.rx, c.rx) * 0.8,
          lo2 = Math.min(b.ry, c.ry) * 0.8;
        O.push({
          p: V3(
            f(q => q.p.x, -1e9),
            f(q => q.p.y, -1e9),
            f(q => q.p.z, -1e9)
          ),
          rx: f(q => q.rx, lo),
          ry: f(q => q.ry, lo2),
          e: b.e + (c.e - b.e) * t,
          w: [...M.entries()],
          u: b.u + (c.u - b.u) * t,
        });
      }
    O.push(st[n - 1]);
    return O;
  }
  // stations [x, y, z, rx, ry, e?] with the bones of each
  const rohr = (B, L, wt, o) =>
    loft(
      B,
      glatt(
        L.map(([x, y, z, rx, ry, e], i) => ({
          p: V3(x, y, z),
          rx,
          ry: ry ?? rx,
          e: e || 2,
          w: typeof wt === 'function' ? wt(i, x, y, z) : wt,
          u: i / (L.length - 1),
        })),
        (o && o.sub) || 2
      ),
      Object.assign({ sides: 8, zu: true }, o, { sub: 1 })
    );
  // a flat blade seen from both sides: a feather, a tuft of hair, a leaf of skin (points in order round it)
  const blatt = (B, P, C, wt) => {
    const f = P.map((p, i) => B.v(p, Array.isArray(C[0]) ? C[i] : C, Array.isArray(wt[0][0]) ? wt[i] : wt)),
      r = P.map((p, i) => B.v(p, Array.isArray(C[0]) ? C[i] : C, Array.isArray(wt[0][0]) ? wt[i] : wt));
    for (let i = 1; i < P.length - 1; i++) {
      B.t(f[0], f[i], f[i + 1]);
      B.t(r[0], r[i + 1], r[i]);
    }
  };
  // a hair or a spine: three sides, thick at the root, its tip in another colour
  const stachel = (B, p, d, len, r, c0, c1, wt) => {
    const D = V3(...d).normalize(),
      a = Math.abs(D.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0),
      s = V3(0, 0, 0).crossVectors(D, a).normalize(),
      u = V3(0, 0, 0).crossVectors(s, D),
      R = [];
    for (let k = 0; k < 3; k++) {
      const t = (k / 3) * TAU;
      R.push(
        B.v(
          [0, 1, 2].map(i => {
            const e = ['x', 'y', 'z'][i];
            return p[i] + (s[e] * Math.cos(t) + u[e] * Math.sin(t)) * r;
          }),
          c0,
          wt
        )
      );
    }
    const T = B.v([p[0] + D.x * len, p[1] + D.y * len, p[2] + D.z * len], c1, wt);
    for (let k = 0; k < 3; k++) B.t(R[k], R[(k + 1) % 3], T);
  };
  // an eye: dark, moist, a spark of the sky in it; ring: its lid or iris
  const auge = (B, s, [x, y, z], r, wt, o = {}) => {
    if (o.ring) ball(B, V3(s * (x - r * 0.28), y, z), r * 1.28, lin(o.ring), wt);
    ball(B, V3(s * x, y, z), r, lin(o.farbe || 0x0d0a08), wt);
    ball(B, V3(s * (x + r * 0.62), y + r * 0.52, z + r * 0.34), r * 0.3, [0.9, 0.92, 0.95], wt);
  };
  const rauf = (a, b, x) => clamp((x - a) / (b - a), 0, 1);

  // ==================== songbirds ====================
  // The perched bird is modelled as it sits (its back tilted by `neig`), its folded wings a part of their own; the spread wings exist
  // beside them and one of the two pairs is always folded to nothing (scale) – a bird between the two is only there for an instant.
  function vogel(P, v) {
    const t = P.neig ?? 0.6,
      a = [0, Math.sin(t), Math.cos(t)], // along the back, forward
      n = [0, Math.cos(t), -Math.sin(t)], // out of the back
      w = P.breit || 1,
      bl = P.lauf || 2.4, // the length of the bare leg one sees
      y0 = bl - 2.3; // the whole body up or down with it
    const M = [0, 4.9 + y0, 0.2],
      auf = (x, l, h) => [x, M[1] + a[1] * l + n[1] * h, M[2] + a[2] * l + n[2] * h]; // a place in the body's own frame
    const HK = P.kopf || 1,
      K = auf(0, 3.55 + (P.hals || 0), 0.55);
    const SCH = auf(1.75 * w, 1.7, 0.7);
    const sk = skel([
      ['root', null, [0, 0, 0]],
      ['leib', 'root', M],
      ['kopf', 'leib', auf(0, 2.7 + (P.hals || 0), 0.4)],
      ['schnabel', 'kopf', [0, K[1] - 0.05, K[2] + 1.4 * HK]],
      ['wurm', 'schnabel', [0, K[1] - 0.35, K[2] + 1.4 * HK + (P.schnabel || 1.2)]],
      ['schwanz', 'leib', auf(0, -2.7, 0.35)],
      ['falt', 'leib', M],
      ['fluL', 'leib', SCH],
      ['fluR', 'leib', [-SCH[0], SCH[1], SCH[2]]],
      ['hanL', 'fluL', auf(P.spann * 0.42, 1.9, 0.7)],
      ['hanR', 'fluR', auf(-P.spann * 0.42, 1.9, 0.7)],
      ['beinL', 'root', [0.95, bl + 0.4, 0.3]],
      ['beinR', 'root', [-0.95, bl + 0.4, 0.3]],
    ]);
    const B = Builder(),
      C = q => P.kleid(q, v || {}),
      W = (nm, k) => w1(sk, nm, k);
    // the trunk along the back: rump, belly, breast, into the neck
    const T = [
      [-3.5, 0.15, 0.55, 0.5],
      [-2.6, -0.05, 1.3, 1.2],
      [-1.3, -0.2, 1.95, 1.95],
      [0.2, -0.3, 2.3, 2.35],
      [1.5, -0.15, 2.2, 2.25],
      [2.6, 0.15, 1.75, 1.8],
      [3.4, 0.4, 1.35, 1.35],
    ];
    rohr(
      B,
      T.map(([l, h, rx, ry]) => [...auf(0, l, h), rx * w, ry * (P.dick || 1)]),
      i => (i < 5 ? [W('leib')] : i === 5 ? [W('leib', 0.6), W('kopf', 0.4)] : [W('kopf')]),
      { part: 'leib', sides: 22, sub: 5, coat: C, cap0: 0.2, cap1: false }
    );
    // the head: rounder than it is long, the crown a little flat
    const k = HK;
    rohr(
      B,
      [
        [-1.75, -0.35, 0.55],
        [-1.45, -0.2, 1.1],
        [-0.8, 0, 1.52],
        [0, 0.05, 1.66],
        [0.75, 0, 1.45],
        [1.25, -0.08, 0.98],
        [1.55, -0.12, 0.5],
      ].map(([z, y, r]) => [0, K[1] + y * k, K[2] + z * k, r * k * 0.95, r * k]),
      [W('kopf')],
      {
        part: 'kopf',
        sides: 20,
        sub: 4,
        coat: q => C({ ...q, kx: q.x / k, ky: (q.y - K[1]) / k, kz: (q.z - K[2]) / k }),
      }
    );
    // the bill: upper and lower half
    {
      const bz = K[2] + 1.38 * k,
        by = K[1] - 0.1 * k,
        L = P.schnabel || 1.2,
        d = P.schnabelD || 0.3,
        c = P.schnabelF;
      rohr(
        B,
        [
          [0, by + 0.05, bz - 0.15, d * 1.05, d * 0.75],
          [0, by + 0.03, bz + L * 0.45, d * 0.62, d * 0.55],
          [0, by - 0.1, bz + L * 0.85, d * 0.26, d * 0.28],
          [0, by - 0.16, bz + L, d * 0.08, d * 0.08],
        ],
        [W('kopf')],
        { coat: () => lin(c), sides: 8, cap0: false }
      );
      rohr(
        B,
        [
          [0, by - 0.2, bz - 0.15, d * 0.85, d * 0.5],
          [0, by - 0.2, bz + L * 0.45, d * 0.5, d * 0.36],
          [0, by - 0.2, bz + L * 0.9, d * 0.1, d * 0.1],
        ],
        [W('schnabel')],
        { coat: () => mix(lin(c), [0, 0, 0], 0.15), sides: 8, cap0: false }
      );
      // the earthworm it sometimes has (hidden: its bone scaled to nothing)
      if (P.wurm)
        rohr(
          B,
          [0, 1, 2, 3, 4, 5].map(i => [
            Math.sin(i * 1.3) * 0.35,
            by - 0.35 - i * 0.95,
            bz + L - 0.1 + Math.sin(i * 0.9) * 0.4,
            i === 5 ? 0.08 : 0.17,
          ]),
          [W('wurm')],
          { coat: q => mix(lin(0xb46a5a), lin(0x7e4238), hash(q.ri, 1, 2)), sides: 6 }
        );
    }
    for (const s of [1, -1])
      auge(B, s, [1.32 * k, K[1] + 0.22 * k, K[2] + 0.62 * k], (P.auge || 0.33) * k, [W('kopf')], {
        ring: P.augenring,
      });
    // the tail: twelve feathers, the outer ones first, the middle pair on top
    {
      const L = P.schwanz || 5,
        b0 = 0.35,
        b1 = P.schwanzB || 0.95;
      for (let i = 5; i >= 0; i--)
        for (const s of i ? [1, -1] : [1]) {
          const f = i / 5,
            x0 = s * f * b0,
            x1 = s * f * b1,
            br = 0.42,
            len = L * (1 - (P.stufe || 0.04) * f - (P.kerbe ? P.kerbe * (1 - f) : 0)),
            h = 0.42 - f * 0.12,
            ct = C({ part: 'schwanz', f, s, x: x1, y: 0, z: -L, u: 0.3 }),
            ce = C({ part: 'schwanz', f, s, x: x1, y: 0, z: -L, u: 0.95 });
          blatt(
            B,
            [
              auf(x0 - br * 0.5, -2.5, h),
              auf(x0 + br * 0.5, -2.5, h),
              auf(x1 + br, -2.7 - len * 0.86, h - 0.2),
              auf(x1 + br * 0.25, -2.7 - len, h - 0.24),
              auf(x1 - br, -2.7 - len * 0.88, h - 0.2),
            ],
            [ct, ct, ce, ce, ce],
            [W('schwanz')]
          );
        }
    }
    // the folded wing: a shield on the flank that ends in the long primaries over the rump
    for (const s of [1, -1]) {
      const L = [
        [1.72, 2.35, 0.25, 0.2, 0.55],
        [2.12, 1.7, 0.2, 0.36, 1.15],
        [2.3, 0.4, 0.2, 0.42, 1.42],
        [2.02, -1.1, 0.35, 0.38, 1.22],
        [1.45, -2.5, 0.55, 0.3, 0.82],
        [0.95, -3.7 - (P.schwinge || 0) * 0.5, 0.62, 0.2, 0.42],
        [0.62, -4.7 - (P.schwinge || 0), 0.58, 0.08, 0.14],
      ];
      rohr(
        B,
        L.map(([x, l, h, rx, ry]) => [...auf(s * x * w, l, h), rx, ry]),
        [W('falt')],
        {
          part: 'falt',
          sides: 16,
          sub: 5,
          // q.h: up (1) or down (−1) on the wing's face; q.u from the shoulder to the tips
          coat: q => C({ ...q, h: Math.cos(q.th), s }),
          cap0: 0.1,
          cap1: 0.1,
        }
      );
    }
    // the spread wing: arm and hand, both faces, then the primaries as feathers of their own
    for (const s of [1, -1]) {
      const sp = P.spann, // half the span
        R = [
          [0.0, 2.0, -1.6, 'flu'],
          [0.22, 2.25, -1.9, 'flu'],
          [0.42, 2.2, -1.75, 'beide'],
          [0.62, 1.75, -1.35, 'han'],
          [0.74, 1.35, -0.7, 'han'],
        ],
        LR = s > 0 ? 'L' : 'R',
        bw = b =>
          b === 'flu' ? [W('flu' + LR)] : b === 'han' ? [W('han' + LR)] : [W('flu' + LR, 0.5), W('han' + LR, 0.5)];
      const F = R.map(([x, l0, l1, b]) => {
        const o = [];
        for (let i = 0; i <= 5; i++) {
          const q = i / 5,
            l = l0 + (l1 - l0) * q,
            d = Math.sin(PI * Math.min(1, q * 1.15 + 0.06)) * 0.22 * (1 - x),
            X = s * (SCH[0] - 0.4 + x * sp);
          const u = C({ part: 'fluegel', oben: true, sp: x, t: q, s, x: X, y: 0, z: l }),
            v2 = C({ part: 'fluegel', oben: false, sp: x, t: q, s, x: X, y: 0, z: l });
          o.push([B.v(auf(X, l, 0.72 + d), u, bw(b)), B.v(auf(X, l, 0.66 + d * 0.5), v2, bw(b))]);
        }
        return o;
      });
      for (let r = 0; r < F.length - 1; r++)
        for (let i = 0; i < 5; i++) {
          const A1 = F[r][i],
            B1 = F[r][i + 1],
            C1 = F[r + 1][i],
            D1 = F[r + 1][i + 1];
          const tri = (p, q, z) => (s > 0 ? B.t(p, q, z) : B.t(p, z, q));
          tri(A1[0], C1[0], B1[0]);
          tri(B1[0], C1[0], D1[0]);
          tri(A1[1], B1[1], C1[1]);
          tri(B1[1], D1[1], C1[1]);
        }
      for (let f = 0; f < 8; f++) {
        const q = f / 7,
          x0 = s * (SCH[0] - 0.4 + (0.72 - q * 0.22) * sp),
          l0 = 1.2 - q * 2.2,
          ang = 0.12 + q * 1.15,
          len = sp * (0.36 - 0.05 * Math.abs(q - 0.3)),
          dx = s * Math.cos(ang) * len,
          dl = -Math.sin(ang) * len,
          c = C({ part: 'fluegel', oben: true, sp: 0.95, t: 0.7, s, x: x0, y: 0, z: l0 }),
          br = 0.42;
        blatt(
          B,
          [
            auf(x0, l0 + br, 0.7),
            auf(x0 + dx * 0.9, l0 + dl * 0.9 + br * 0.6, 0.74),
            auf(x0 + dx, l0 + dl, 0.74),
            auf(x0 + dx * 0.75, l0 + dl * 0.8 - br * 0.8, 0.72),
            auf(x0, l0 - br, 0.68),
          ],
          c,
          [W('han' + LR)]
        );
      }
    }
    // legs: the feathered thigh, the bare shank, three toes forward and one back
    const bf = lin(P.bein || 0x6b4a34);
    for (const s of [1, -1]) {
      const wt = [W('bein' + (s > 0 ? 'L' : 'R'))],
        c = () => bf,
        x = s * 0.95;
      rohr(
        B,
        [
          [x, bl + 1.1, 0.2, 0.75],
          [x, bl + 0.35, 0.05, 0.5],
          [x, bl - 0.25, -0.12, 0.2],
        ],
        wt,
        {
          part: 'hose',
          coat: C,
          sides: 10,
          cap1: false,
        }
      );
      rohr(
        B,
        [
          [x, bl, -0.1, 0.13],
          [x, bl * 0.45, 0.05, 0.1],
          [x, 0.14, 0.12, 0.12],
        ],
        wt,
        { coat: c, sides: 6 }
      );
      for (const [dx, dz] of [
        [0, 1.25],
        [0.55, 1.05],
        [-0.55, 1.05],
        [0, -0.95],
      ])
        rohr(
          B,
          [
            [x, 0.14, 0.12, 0.11],
            [x + dx * 0.6, 0.12, 0.12 + dz * 0.65, 0.1],
            [x + dx, 0.04, 0.12 + dz, 0.04],
          ],
          wt,
          {
            coat: c,
            sides: 5,
            sub: 1,
          }
        );
    }
    return { B, sk, achse: V3(...a), neig: t, len: 8, wid: 4.4 * w, hgt: 8 + y0 };
  }
  function animVogel(A, dt, v, o) {
    const b = A.b,
      G = A.bau,
      p = A.p,
      k = 1 - Math.exp(-dt * 14);
    A.t += dt;
    const fl = (p.flug += ((o.flug ? 1 : 0) - p.flug) * (1 - Math.exp(-dt * 16)));
    const auf = fl > 0.5;
    for (const s of ['L', 'R']) {
      const m = auf ? 1 : 0.001;
      b['flu' + s].scale.setScalar(m);
    }
    b.falt.scale.setScalar(auf ? 0.001 : 1);
    // wing beats: the hand follows the arm; a pause with the wings against the body belongs to the bounding flight (o.schlag 0)
    A.ph = (A.ph + dt * (A.P.hz || 14)) % 1;
    const sch = o.schlag ?? 1,
      w = Math.sin(TAU * A.ph) * 0.95 * sch + 0.12,
      w2 = Math.sin(TAU * A.ph - 0.9) * 0.6 * sch;
    for (const s of ['L', 'R']) {
      const sx = s === 'L' ? 1 : -1;
      b['flu' + s].quaternion.setFromAxisAngle(G.achse, sx * w);
      b['han' + s].quaternion.setFromAxisAngle(G.achse, sx * w2);
      if (sch < 0.2) b['flu' + s].scale.set(auf ? 0.45 : 0.001, auf ? 1 : 0.001, auf ? 1 : 0.001);
    }
    // the trunk: level in the air, forward when it pecks, dipping in the knees (o.wipp)
    p.pick += ((o.pick || 0) - p.pick) * k;
    p.nick += ((o.nick || 0) - p.nick) * k;
    p.kopf += ((o.kopf || 0) - p.kopf) * k;
    p.kipp += ((o.kipp || 0) - p.kipp) * k;
    p.dreh += ((o.dreh || 0) - p.dreh) * (1 - Math.exp(-dt * 7));
    const R = A.rest;
    b.leib.rotation.x = fl * (G.neig - 0.08) + (1 - fl) * (p.pick * 1.05 + (o.lauf || 0) * 0.28 - (o.sing || 0) * 0.16);
    b.leib.rotation.z = (1 - fl) * p.dreh * 0.25;
    b.leib.position.y = R.leib.y - (o.wipp || 0) * 0.012 * A.P.k - (1 - fl) * p.pick * 0.006;
    b.kopf.rotation.x = -fl * (G.neig - 0.25) + (1 - fl) * (p.nick * 0.6 + p.pick * 0.35 - (o.sing || 0) * 0.35);
    b.kopf.rotation.y = (1 - fl) * p.kopf;
    b.kopf.rotation.z = (1 - fl) * p.kipp;
    b.schnabel.rotation.x = (o.sing || 0) * (0.35 + 0.2 * Math.sin(A.t * 41)) + (o.auf || 0) * 0.4;
    b.wurm.scale.setScalar(o.wurm ? Math.max(0.05, o.wurm) : 0.001);
    b.schwanz.rotation.x = (o.schwanz || 0) * 0.5 - (1 - fl) * p.pick * 0.35;
    // legs: hopping with both, running one after the other; in the air drawn up
    A.lp = (A.lp + dt * (v > 0.05 ? (A.P.huepf ? 5.2 : 4 + v * 3.2) : 0)) % 1;
    const l = v > 0.05 && !auf ? 1 : 0;
    for (const s of ['L', 'R']) {
      const f = A.P.huepf ? 0 : s === 'L' ? 0 : 0.5,
        bn = b['bein' + s];
      bn.rotation.x = auf ? 1.25 : Math.sin(TAU * (A.lp + f)) * 0.7 * l + (o.wipp || 0) * 0.12;
      bn.scale.setScalar(auf ? 0.55 : 1);
      bn.position.y = R['bein' + s].y - (o.wipp || 0) * 0.004;
    }
    A.hub = l && A.P.huepf ? Math.abs(Math.sin(TAU * A.lp)) * 0.028 * A.P.k : 0;
    b.root.position.y = A.hub;
  }
  // where on the head: kx to the side, ky up, kz forward, in the head's radius
  const FED = {
    // European robin (Erithacus rubecula), 14 cm: olive brown, the orange from the forehead to the breast with its grey border
    rotkehlchen: {
      k: 1,
      spann: 9,
      schwanz: 4.6,
      lauf: 3,
      neig: 0.75,
      kopf: 1.06,
      auge: 0.4,
      schnabelF: 0x2c2620,
      bein: 0x7a5238,
      huepf: true,
      hz: 15,
      kleid(q) {
        const br = lin(0x74664c),
          or = lin(0xc85c20),
          gr = lin(0x97a0a2),
          bau = lin(0xddd8ca);
        if (q.part === 'kopf') {
          const f = q.kz * 0.8 - Math.abs(q.ky - 0.05) * 0.35 - Math.max(0, q.ky) * 0.55 + Math.max(0, -q.ky) * 0.55;
          return korn(mix(mix(br, gr, sst(-0.35, 0.02, f)), or, sst(0.06, 0.24, f)), q, 0.07);
        }
        if (q.part === 'leib') {
          const u = -Math.cos(q.th),
            m = u + (q.u - 0.55) * 1.1;
          let c = mix(br, mix(gr, bau, sst(0.7, 0.45, q.u)), sst(-0.1, 0.25, u));
          c = mix(c, or, sst(0.22, 0.42, m) * sst(0.4, 0.52, q.u + u * 0.04));
          return korn(c, q, 0.07);
        }
        if (q.part === 'hose') return bau;
        if (q.part === 'falt')
          return korn(mix(br, lin(0x4e4334), sst(0.45, 0.9, q.u) * (0.6 + 0.4 * Math.sin(q.th * 9))), q, 0.06);
        if (q.part === 'fluegel') return q.oben ? mix(br, lin(0x4e4334), q.sp) : lin(0xb0a48e);
        return mix(br, lin(0x5a4e3a), q.u || 0);
      },
    },
    // common blackbird (Turdus merula), 25 cm: the cock black with the orange-yellow bill and eye ring, the hen dark brown
    amsel: {
      k: 1.55,
      spann: 11,
      schwanz: 6.6,
      schwanzB: 1.15,
      lauf: 2.7,
      neig: 0.42,
      dick: 0.92,
      breit: 0.95,
      kopf: 0.9,
      schnabel: 1.75,
      schnabelD: 0.3,
      schnabelF: 0xe08e12,
      augenring: 0xd89018,
      bein: 0x3a2c22,
      auge: 0.3,
      wurm: true,
      hz: 9,
      kleid(q, v) {
        if (v.henne) {
          const b = lin(0x4d3c2c),
            h = lin(0x7d6248);
          if (q.part === 'leib' && Math.cos(q.th) < 0.1)
            return korn(
              mix(b, h, 0.35 + 0.5 * (hash(Math.round(q.x * 3), Math.round(q.y * 3), Math.round(q.z * 1.6)) > 0.6)),
              q,
              0.1
            );
          if (q.part === 'kopf' && q.ky < -0.35 && q.kz > 0) return korn(mix(h, b, 0.3), q, 0.1);
          return korn(b, q, 0.08);
        }
        const c = lin(q.part === 'fluegel' && !q.oben ? 0x2e2c2c : 0x17161a);
        // the edges of the folded feathers catch the light
        if (q.part === 'falt') return mix(c, lin(0x2e2d34), 0.5 + 0.5 * Math.sin(q.th * 8));
        return korn(c, q, 0.12);
      },
    },
    // great tit (Parus major), 14 cm: black head, white cheeks, yellow below with the black tie, green back, one white wing bar
    kohlmeise: {
      k: 0.98,
      spann: 9,
      schwanz: 5,
      kerbe: 0.06,
      lauf: 2.2,
      neig: 0.7,
      kopf: 1.04,
      schnabel: 0.95,
      schnabelD: 0.28,
      schnabelF: 0x1c1e22,
      bein: 0x5c6874,
      huepf: true,
      hz: 17,
      kleid(q) {
        const sw = lin(0x10131a),
          ge = lin(0xd6bc34),
          gn = lin(0x74843c),
          bl = lin(0x5d7288),
          ws = lin(0xeceae2);
        if (q.part === 'kopf') {
          const w = Math.hypot((q.kz + 0.12) / 0.92, (q.ky + 0.38) / 0.52);
          return Math.abs(q.kx) > 0.55 && w < 1 ? mix(ws, sw, sst(0.86, 1, w)) : korn(sw, q, 0.1);
        }
        if (q.part === 'leib') {
          const u = -Math.cos(q.th);
          if (q.u > 0.86) return u > -0.2 ? sw : mix(gn, ws, 0.25);
          let c = mix(gn, ge, sst(-0.05, 0.2, u));
          if (u > 0) c = mix(c, sw, sst(0.62, 0.42, Math.abs(q.x)) * sst(0.1, 0.2, q.u));
          return korn(c, q, 0.06);
        }
        if (q.part === 'hose') return lin(0xc8c090);
        if (q.part === 'falt') {
          if (q.u > 0.3 && q.u < 0.37) return ws;
          const c = q.u < 0.3 ? mix(gn, bl, sst(0.05, 0.25, q.u)) : bl;
          return mix(c, lin(0x2e3a48), q.u > 0.4 ? 0.45 + 0.45 * Math.sin(q.th * 10) : 0.1);
        }
        if (q.part === 'fluegel') return q.oben ? (q.sp < 0.55 && q.t > 0.4 && q.t < 0.55 ? ws : bl) : lin(0xb8bcbc);
        return q.f > 0.9 ? ws : bl;
      },
    },
    // Eurasian blue tit (Cyanistes caeruleus), 11–12 cm: the blue cap, the white face with the dark stripe through the eye
    blaumeise: {
      k: 0.82,
      spann: 8.6,
      schwanz: 4.4,
      lauf: 2.1,
      neig: 0.68,
      kopf: 1.12,
      schnabel: 0.7,
      schnabelD: 0.26,
      schnabelF: 0x2a2e34,
      bein: 0x56647a,
      huepf: true,
      hz: 19,
      kleid(q) {
        const bl = lin(0x3a78b8),
          ws = lin(0xeef0ec),
          st = lin(0x1d2c48),
          ge = lin(0xdcca48),
          gn = lin(0x7c9048);
        if (q.part === 'kopf') {
          if (q.ky > 0.78 && q.kz < 0.75) return korn(bl, q, 0.08);
          if (q.ky < -0.62 && q.kz > 0.1 && Math.abs(q.kx) < 0.8) return st;
          if (Math.abs(q.ky - 0.24) < 0.17 && q.kz > -1.2) return st;
          if (q.kz < -0.95) return q.ky > -0.5 ? st : mix(st, gn, 0.4);
          return ws;
        }
        if (q.part === 'leib') {
          const u = -Math.cos(q.th);
          let c = mix(gn, ge, sst(-0.05, 0.2, u));
          if (u > 0)
            c = mix(c, lin(0x48566a), sst(0.36, 0.16, Math.abs(q.x)) * sst(0.25, 0.4, q.u) * sst(0.75, 0.6, q.u) * 0.7);
          return korn(q.u > 0.92 ? mix(c, st, 0.6) : c, q, 0.06);
        }
        if (q.part === 'hose') return lin(0xd6d09a);
        if (q.part === 'falt') {
          if (q.u > 0.31 && q.u < 0.37) return ws;
          return mix(bl, lin(0x274a78), q.u > 0.4 ? 0.45 + 0.45 * Math.sin(q.th * 10) : 0.15);
        }
        if (q.part === 'fluegel') return q.oben ? bl : lin(0xb8c4cc);
        return bl;
      },
    },
    // house sparrow (Passer domesticus), 15 cm: the cock with the grey crown, chestnut behind the eye, the black bib; the hen plain
    haussperling: {
      k: 1.05,
      spann: 9.4,
      schwanz: 4.6,
      kerbe: 0.05,
      lauf: 1.9,
      neig: 0.62,
      dick: 1.05,
      breit: 1.05,
      schnabel: 1.05,
      schnabelD: 0.48,
      schnabelF: 0x4a443e,
      bein: 0xa07a62,
      huepf: true,
      hz: 15,
      kleid(q, v) {
        const br = lin(0x8c6844),
          du = lin(0x382a1e),
          ba = lin(0xb4aa9a),
          kst = lin(0x743f22),
          gr = lin(0x85827c),
          sw = lin(0x16130f);
        if (q.part === 'kopf') {
          if (v.henne)
            return korn(
              q.ky > 0.1 && q.ky < 0.55 && q.kz < 0.5 ? lin(0xc8b48e) : mix(lin(0x8e7a5e), ba, sst(0.1, -0.5, q.ky)),
              q,
              0.1
            );
          if (q.ky > 0.95 || (q.ky > 0.5 && Math.abs(q.kx) < 0.75)) return korn(gr, q, 0.08);
          if (q.kz > 0.75 && Math.abs(q.ky) < 0.45) return sw;
          if (q.ky < -0.45 && q.kz > 0.1 && Math.abs(q.kx) < 0.85) return sw;
          if (q.ky > 0.02 || q.kz < -0.9) return korn(kst, q, 0.1);
          return lin(0xc9c5bb);
        }
        const strich = hash(Math.round(q.x * 2.4), 3, 1) > 0.5;
        if (q.part === 'leib') {
          const u = -Math.cos(q.th);
          if (u < -0.05) return korn(q.u < 0.35 ? gr : strich ? du : br, q, 0.1);
          if (!v.henne && q.u > 0.62 && u > 0.55) return mix(sw, ba, sst(0.75, 0.62, q.u));
          return korn(ba, q, 0.07);
        }
        if (q.part === 'hose') return ba;
        if (q.part === 'falt') {
          if (!v.henne && q.u > 0.24 && q.u < 0.3) return lin(0xe8e2d4);
          if (q.u < 0.24) return korn(v.henne ? br : kst, q, 0.08);
          return mix(br, du, 0.5 + 0.5 * Math.sin(q.th * 9 + q.u * 5));
        }
        if (q.part === 'fluegel') return q.oben ? mix(br, du, 0.3 + q.t * 0.4) : lin(0xa69c8c);
        return mix(du, br, 0.35);
      },
    },
    // white wagtail (Motacilla alba), 18 cm, half of it the tail that never rests: grey back, white face, black crown and bib
    bachstelze: {
      k: 1.02,
      spann: 10,
      schwanz: 8.6,
      schwanzB: 0.6,
      lauf: 2.9,
      neig: 0.3,
      dick: 0.86,
      breit: 0.88,
      kopf: 0.92,
      schnabel: 1.25,
      schnabelD: 0.24,
      schnabelF: 0x1c1b1c,
      bein: 0x1f1c1c,
      hz: 11,
      kleid(q) {
        const gr = lin(0x8f979d),
          sw = lin(0x141518),
          ws = lin(0xeff0ec);
        if (q.part === 'kopf') {
          if (q.ky > 0.55 && q.kz < 0.7) return sw;
          if (q.kz < -0.75) return sw;
          if (q.ky < -0.55 && q.kz > -0.6 && Math.abs(q.kx) < 1) return sw;
          return ws;
        }
        if (q.part === 'leib') {
          const u = -Math.cos(q.th);
          if (q.u > 0.62 && u > 0.05) return mix(ws, sw, sst(0.62, 0.68, q.u));
          return korn(mix(gr, ws, sst(-0.12, 0.12, u)), q, 0.05);
        }
        if (q.part === 'hose') return ws;
        if (q.part === 'falt') {
          if (q.u < 0.2) return gr;
          return mix(lin(0x2a2d32), ws, clamp(Math.sin(q.th * 7 + 1) * 1.6 - 0.75, 0, 1));
        }
        if (q.part === 'fluegel') return q.oben ? mix(gr, lin(0x2a2d32), sst(0.2, 0.7, q.t)) : lin(0xc4c8ca);
        return q.f > 0.75 ? ws : sw;
      },
    },
    // white-throated dipper (Cinclus cinclus), 18 cm: a round brown ball with the short cocked tail and the big white bib
    wasseramsel: {
      k: 1.32,
      spann: 8.4,
      schwanz: 3,
      lauf: 2.2,
      neig: 0.5,
      dick: 1.1,
      breit: 1.1,
      kopf: 0.94,
      schnabel: 1.2,
      schnabelD: 0.27,
      schnabelF: 0x1e1a18,
      bein: 0x4a3c34,
      hz: 14,
      kleid(q) {
        const br = lin(0x3a2c24),
          ko = lin(0x4e3628),
          ws = lin(0xf0eee6),
          ba = lin(0x54301f);
        if (q.part === 'kopf') return q.ky < -0.32 && q.kz > -0.5 ? ws : korn(ko, q, 0.08);
        if (q.part === 'leib') {
          const u = -Math.cos(q.th);
          let c = mix(br, ba, sst(0, 0.3, u));
          c = mix(c, ws, sst(0.02, 0.16, u) * sst(0.5, 0.56, q.u));
          return korn(c, q, 0.07);
        }
        if (q.part === 'fluegel') return q.oben ? br : lin(0x5a4a40);
        return korn(br, q, 0.1);
      },
    },
    // common kingfisher (Alcedo atthis), 17 cm: a big head, the dagger of a bill, tiny red feet; the back shines
    eisvogel: {
      k: 1.12,
      spann: 8.6,
      schwanz: 2.6,
      lauf: 0.9,
      neig: 0.9,
      kopf: 1.28,
      schnabel: 3.9,
      schnabelD: 0.36,
      schnabelF: 0x17171a,
      bein: 0xc84826,
      hz: 12,
      schwinge: -0.8,
      kleid(q) {
        const tu = lin(0x0f6f88),
          he = lin(0x1fb4e0),
          or = lin(0xce6a20),
          ws = lin(0xeee9de);
        if (q.part === 'kopf') {
          if (q.ky < -0.5 && q.kz > -0.6) return ws;
          if (Math.abs(q.kx) > 0.75 && q.kz < -0.55 && Math.abs(q.ky + 0.1) < 0.5) return ws;
          if (q.ky > -0.3 && q.ky < 0.3 && q.kz > -0.75 && Math.abs(q.kx) > 0.5) return korn(or, q, 0.06);
          return hash(Math.round(q.x * 5), Math.round(q.y * 5), Math.round(q.z * 5)) > 0.72 ? he : tu;
        }
        if (q.part === 'leib') {
          const u = -Math.cos(q.th);
          return korn(u < -0.72 ? he : mix(tu, or, sst(-0.35, -0.1, u)), q, 0.06);
        }
        if (q.part === 'hose') return or;
        if (q.part === 'falt')
          return q.u < 0.4 && hash(Math.round(q.x * 6), Math.round(q.y * 5), Math.round(q.z * 5)) > 0.75
            ? he
            : korn(tu, q, 0.1);
        if (q.part === 'fluegel') return q.oben ? (q.sp < 0.12 ? he : tu) : lin(0xb8642a);
        return lin(0x1788b8);
      },
    },
  };

  // ==================== four legs: hedgehog, squirrel, mouse, cat ====================
  // P: rumpf [[z, y, rx, ry]] from the rump to the neck, kopf the same on to the nose, joints of the legs [x, y, z] × 4 (hip, knee, heel,
  // toe) with radii, the tail as points, ears, eyes. Bones: root → hinten, vorn → kopf; per leg an upper and a lower one; the tail a chain.
  function vierbein(P, v) {
    const R = P.rumpf,
      zh = P.hinten[0][2],
      zv = P.vorn[0][2],
      N = P.schwanz.length - 1,
      LB = [
        ['root', null, [0, 0, 0]],
        ['mitte', 'root', [0, P.hinten[0][1], (zh + zv) / 2]],
        ['hinten', 'mitte', [0, P.hinten[0][1], zh]],
        ['vorn', 'mitte', [0, P.vorn[0][1], zv]],
        ['hals', 'vorn', [0, R[R.length - 1][1], R[R.length - 1][0]]],
        ['kopf', 'hals', [0, P.kopf[0][1], P.kopf[0][0]]],
      ];
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? 1 : -1;
      LB.push(['ho' + s, 'hinten', [x * P.hinten[0][0], P.hinten[0][1], P.hinten[0][2]]]);
      LB.push(['hu' + s, 'ho' + s, [x * P.hinten[1][0], P.hinten[1][1], P.hinten[1][2]]]);
      LB.push(['hf' + s, 'hu' + s, [x * P.hinten[2][0], P.hinten[2][1], P.hinten[2][2]]]);
      LB.push(['vo' + s, 'vorn', [x * P.vorn[0][0], P.vorn[0][1], P.vorn[0][2]]]);
      LB.push(['vu' + s, 'vo' + s, [x * P.vorn[1][0], P.vorn[1][1], P.vorn[1][2]]]);
      LB.push(['vf' + s, 'vu' + s, [x * P.vorn[2][0], P.vorn[2][1], P.vorn[2][2]]]);
      LB.push(['oh' + s, 'kopf', [x * P.ohr.p[0], P.ohr.p[1], P.ohr.p[2]]]);
    }
    for (let i = 0; i < N; i++) LB.push(['s' + i, i ? 's' + (i - 1) : 'hinten', [0, P.schwanz[i][1], P.schwanz[i][0]]]);
    if (P.kugel) LB.push(['kugel', 'root', [0, P.kugel, 0]]);
    const sk = skel(LB),
      B = Builder(),
      W = (n, k) => w1(sk, n, k),
      C = q => P.fell(q, v || {});
    const wr = z => {
      const t = rauf(zh, zv, z);
      return t < 0.5 ? [W('hinten', 1 - 2 * t), W('mitte', 2 * t)] : [W('mitte', 2 - 2 * t), W('vorn', 2 * t - 1)];
    };
    const nR = R.length,
      G2 = [...R, ...P.kopf],
      nG = G2.length;
    const HV = []; // the head's skin as it was built: [x, y, z]
    loft(
      B,
      glatt(
        G2.map(([z, y, rx, ry, e], i) => ({
          p: V3(0, y, z),
          rx,
          ry,
          e: e || 2,
          u: i / (nG - 1),
          w:
            i < nR - 1
              ? wr(z)
              : i === nR - 1
                ? [W('vorn', 0.4), W('hals', 0.6)]
                : i === nR
                  ? [W('hals', 0.45), W('kopf', 0.55)]
                  : [W('kopf')],
        })),
        P.fein || 5
      ),
      {
        zu: true,
        part: 'rumpf',
        sides: P.seiten || 22,
        sub: 1,
        coat: q => {
          if (q.u <= (nR - 0.55) / (nG - 1)) return C(q);
          HV.push([Math.abs(q.x), q.y, q.z]);
          return C({ ...q, part: 'kopf' });
        },
        fur: P.zott || 0,
        furU: u => (u < (nR - 1) / (nG - 1) ? 1 : 0.4),
        cap1: P.nase * 0.5,
      }
    );
    // where the head's skin is at (x, y), as far forward as it holds the point, and which way it faces there
    const vorn = (x, y) => {
      for (let w = P.augeR * 0.6; ; w *= 1.4) {
        let z = -1e9;
        for (const h of HV) if (Math.abs(h[0] - x) < w && Math.abs(h[1] - y) < w && h[2] > z) z = h[2];
        if (z > -1e8) return z;
      }
    };
    const haut = (x, y) => {
      const d = P.augeR * 0.9,
        z = vorn(x, y),
        yc = P.kopf[1][1];
      return {
        z: Math.min(z, vorn(x + d * 0.4, y) + d * 0.5),
        n: V3(
          x,
          (y - yc) * 0.6,
          clamp((vorn(Math.max(0, x - d), y) - vorn(x + d, y)) / (2 * d), 0.1, 3) ** -1 * x * 0.9
        ).normalize(),
      };
    };
    // the nose, the eyes, the ears
    const K = P.kopf[P.kopf.length - 1];
    ball2(
      B,
      [0, K[1] + K[3] * 0.4, K[0] + P.nase * 0.15],
      [P.nase, P.nase * (P.nasenH || 0.9), P.nase * 0.85],
      () => lin(P.nasenF || 0x1a1412),
      [W('kopf')]
    );
    for (const s of [1, -1]) {
      {
        const h = haut(P.auge[0], P.auge[1]),
          e = P.augeR,
          I = P.iris || {},
          at = k => V3(s * (P.auge[0] + h.n.x * e * k), P.auge[1] + h.n.y * e * k, h.z + h.n.z * e * k).toArray(),
          wk = [W('kopf')],
          kd = I.schlitz ? -0.42 : I.ring ? -0.5 : -0.34;
        // sunk into the head: the dark rim of the lids, the iris, the dark of the eye (a cat's is a slit), a spark of the sky
        if (I.lid) ball2(B, at(-1.25), [e * 1.42, e * 1.36, e * 1.42], () => lin(I.lid), wk);
        if (I.ring) ball2(B, at(I.schlitz ? -1.05 : -0.88), [e * 1.24, e * 1.14, e * 1.24], () => lin(I.ring), wk);
        ball2(B, at(kd), I.schlitz ? [e * 0.36, e * 0.78, e * 0.62] : [e, e, e], () => lin(0x0d0a08), wk);
        const g = at(kd + (I.schlitz ? 0.52 : 0.8));
        ball(B, V3(g[0], g[1] + e * 0.4, g[2] + e * 0.15), e * 0.2, [0.9, 0.92, 0.95], wk);
      }
      const O = P.ohr,
        o = [W('oh' + (s > 0 ? 'L' : 'R'))],
        d = V3(s * O.d[0], O.d[1], O.d[2]).normalize();
      const pt = (t, r) => [
        s * O.p[0] + d.x * O.l * t,
        O.p[1] + d.y * O.l * t,
        O.p[2] + d.z * O.l * t,
        O.b * r,
        O.b * r * 0.22,
      ];
      rohr(
        B,
        [pt(-0.15, 0.55), pt(0.2, 0.62), pt(0.55, O.rund ? 0.62 : 0.46), pt(0.85, O.rund ? 0.42 : 0.2), pt(1, 0.06)],
        o,
        {
          part: 'ohr',
          ref: 'z',
          sides: 12,
          sub: 2,
          coat: q => C({ ...q, innen: Math.cos(q.th) > 0.1 }),
          cap0: false,
        }
      );
      // whiskers
      for (let i = 0; i < (P.bart || 0); i++) {
        const y = K[1] + (i / P.bart - 0.4) * K[3] * 1.2;
        stachel(
          B,
          [s * K[2] * 0.8, y, K[0] - P.nase],
          [s, (i / P.bart - 0.4) * 0.5, -0.15 + (0.25 * i) / P.bart],
          P.bartL,
          P.nase * 0.07,
          lin(P.bartF || 0x2a2420),
          lin(P.bartF || 0x2a2420),
          [W('kopf')]
        );
      }
    }
    // legs
    for (const [nm, J, r] of [
      ['h', P.hinten, P.hr],
      ['v', P.vorn, P.vr],
    ])
      for (const s of [1, -1]) {
        const z = s > 0 ? 'L' : 'R',
          m = (p, q) => [0, 1, 2].map(i => (p[i] + q[i]) / 2),
          st = [
            [
              m(J[0], [J[0][0] * 0.5, J[0][1] + r[0] * 0.4, J[0][2]]),
              r[0] * 0.8,
              [W(nm === 'h' ? 'hinten' : 'vorn', 0.6), W(nm + 'o' + z, 0.4)],
            ],
            [J[0], r[0], [W(nm + 'o' + z)]],
            [m(J[0], J[1]), (r[0] + r[1]) / 2, [W(nm + 'o' + z)]],
            [J[1], r[1], [W(nm + 'o' + z, 0.5), W(nm + 'u' + z, 0.5)]],
            [m(J[1], J[2]), (r[1] + r[2]) / 2, [W(nm + 'u' + z)]],
            [J[2], r[2], [W(nm + 'u' + z, 0.5), W(nm + 'f' + z, 0.5)]],
            [m(J[2], J[3]), r[3], [W(nm + 'f' + z)]],
            [J[3], r[3] * 1.05, [W(nm + 'f' + z)]],
          ];
        if (P.pfote) {
          st.push([[J[3][0], J[3][1], J[3][2] + P.pfote * 0.6], r[3] * 1.18, [W(nm + 'f' + z)]]);
          st.push([[J[3][0], J[3][1], J[3][2] + P.pfote], r[3] * 0.8, [W(nm + 'f' + z)]]);
        }
        loft(
          B,
          glatt(
            st.map(([p, q, w], i) => ({
              p: V3(s * p[0], Math.max(p[1], r[3] * 0.8), p[2]),
              rx: q * (P.beinB || 0.82),
              ry: i > 5 ? q * 0.8 : q,
              e: 2,
              w,
              u: Math.min(1, i / 7),
            })),
            3
          ),
          {
            zu: true,
            part: nm === 'h' ? 'hbein' : 'vbein',
            sides: 12,
            sub: 1,
            ref: 'z',
            coat: C,
            cap0: false,
            cap1: r[3] * 0.6,
          }
        );
      }
    // the tail
    if (N > 0)
      rohr(
        B,
        P.schwanz.map(([z, y, r]) => [0, y, z, r]),
        i =>
          i === 0
            ? [W('hinten', 0.5), W('s0', 0.5)]
            : i >= N
              ? [W('s' + (N - 1))]
              : [W('s' + (i - 1), 0.5), W('s' + i, 0.5)],
        { part: 'schwanz', sides: 12, sub: 4, coat: C, cap0: false, cap1: 0.2 }
      );
    if (P.dazu) P.dazu(B, sk, W, C, v || {});
    const l0 = R[0][0],
      l1 = K[0];
    return { B, sk, len: l1 - l0, wid: 2 * Math.max(...R.map(r => r[2])), hgt: Math.max(...R.map(r => r[1] + r[3])) };
  }
  // gaits: 'schritt' four beats, 'hopp' the bounds of squirrel and mouse (hind feet together, front feet together, the back bends)
  function animVier(A, dt, v, o) {
    const b = A.b,
      P = A.P,
      p = A.p,
      R = A.rest,
      k = 1 - Math.exp(-dt * 7);
    A.t += dt;
    for (const n of ['sitz', 'lieg', 'grab', 'kopf', 'nick', 'lausch', 'kugel', 'duck', 'hoch'])
      p[n] += ((o[n] || 0) - p[n]) * k;
    const hopp = P.hopp && v > P.hopp,
      f = v < 0.02 ? 0 : hopp ? clamp(v / (P.sprung || 0.5), 2, 6.5) : v / (P.schritt || 0.16);
    A.ph = (A.ph + dt * f) % 1;
    const g = v < 0.02 ? 0 : 1,
      ph = A.ph,
      sitz = p.sitz * (1 - p.lieg),
      lieg = p.lieg;
    const beug = hopp ? Math.sin(TAU * ph) * 0.42 : 0;
    A.hub = hopp
      ? Math.max(0, Math.sin(TAU * ph + 0.6)) * 0.022 * (P.hebe || 1)
      : g * Math.abs(Math.sin(TAU * ph * 2)) * 0.002 * (P.hebe || 1);
    b.root.position.y = A.hub;
    b.mitte.position.y =
      R.mitte.y - lieg * (P.liegTief || 0) * 0.01 - p.duck * (P.duck || 0) * 0.01 + sitz * (P.sitzHoch || 0) * 0.01;
    b.mitte.rotation.x = -sitz * (P.sitzNeig || 0.7) + p.grab * 0.22 - p.hoch * 0.3;
    b.hinten.rotation.x = -beug * 0.8 + sitz * (P.sitzHueft || 0);
    b.vorn.rotation.x = beug * 0.8 - sitz * (P.sitzVorn || 0) + p.grab * 0.15;
    b.vorn.rotation.y = 0;
    const nick = p.nick + (g && !hopp ? Math.sin(TAU * ph * 2) * 0.04 : 0);
    b.hals.rotation.x = sitz * (P.sitzHals ?? 0.35) + nick * 0.5 + p.grab * 0.3 - p.lausch * 0.25;
    b.kopf.rotation.x =
      sitz * (P.sitzKopf ?? 0.35) + nick * 0.5 + p.grab * 0.25 + Math.sin(A.t * 9) * 0.02 * (o.schnupper || 0) * 3;
    b.hals.rotation.y = p.kopf * 0.4;
    b.kopf.rotation.y = p.kopf * 0.6;
    b.kopf.rotation.z = (o.schief || 0) * 0.25;
    const zuck = Math.sin(A.t * 0.9 + A.zuf * 9) > 0.96 ? Math.sin(A.t * 34) * 0.25 : 0;
    b.ohL.rotation.z = -(o.anlegen || 0) * 0.7;
    b.ohR.rotation.z = (o.anlegen || 0) * 0.7;
    b.ohL.rotation.x = zuck - (o.anlegen || 0) * 0.4;
    b.ohR.rotation.x = -(o.anlegen || 0) * 0.4;
    const OFF = { hL: 0, vL: 0.25, hR: 0.5, vR: 0.75 };
    for (const n of ['hL', 'vL', 'hR', 'vR']) {
      const h = n[0] === 'h',
        s = n[1];
      let sw, hb;
      if (hopp) {
        const q = TAU * (ph + (h ? 0 : 0.5) + (s === 'L' ? 0.03 : 0));
        sw = Math.sin(q) * (h ? 0.85 : 0.75);
        hb = Math.max(0, Math.cos(q)) * 0.7;
      } else {
        const q = (ph + OFF[n]) % 1;
        sw = q < 0.64 ? 1 - (2 * q) / 0.64 : -1 + (2 * (q - 0.64)) / 0.36;
        hb = q < 0.64 ? 0 : Math.sin(((q - 0.64) / 0.36) * PI) * 0.8;
        sw *= P.weite || 0.42;
      }
      sw *= -g;
      hb *= g;
      const L = h ? P.liegH : P.liegV,
        Z = h ? P.sitzH : P.sitzV;
      let a0 = sw + (h ? hb * -0.15 : hb * -0.2),
        a1 = h ? hb * 0.9 : hb * -0.9,
        a2 = h ? hb * -0.6 : hb * 0.9;
      if (Z) {
        a0 += (Z[0] - a0) * sitz;
        a1 += (Z[1] - a1) * sitz;
        a2 += (Z[2] - a2) * sitz;
      }
      if (L) {
        a0 += (L[0] - a0) * lieg;
        a1 += (L[1] - a1) * lieg;
        a2 += (L[2] - a2) * lieg;
      }
      if (!h && p.grab > 0.05) a0 += Math.sin(A.t * 17 + (s === 'L' ? 0 : PI)) * 0.5 * p.grab;
      b[n[0] + 'o' + s].rotation.x = a0;
      b[n[0] + 'u' + s].rotation.x = a1;
      b[n[0] + 'f' + s].rotation.x = a2;
    }
    if (P.schwanzPose) P.schwanzPose(A, b, o, { sitz, lieg, hopp, g, v });
    if (b.kugel) {
      const zu = p.kugel;
      b.kugel.scale.setScalar(Math.max(0.001, zu < 0.35 ? 0.001 : 0.86 + 0.14 * sst(0.35, 1, zu)));
      b.mitte.scale.setScalar(zu > 0.4 ? 0.001 : 1 - zu * 0.5);
      b.kugel.rotation.x = 0.25 * (1 - zu);
      b.kugel.position.y = R.kugel.y * (1 + Math.sin(A.t * 2.4) * 0.008);
    }
  }
  const FELL = {
    // West European hedgehog (Erinaceus europaeus), 25 cm: some seven thousand spines there, nine hundred here; the pointed brown face
    igel: {
      k: 1,
      rumpf: [
        [-11, 5, 2, 1.8],
        [-10, 5.6, 5, 3.9],
        [-6.5, 6.4, 7.2, 5.4],
        [-1, 6.8, 7.7, 5.9],
        [4, 6.3, 6.6, 5.2],
        [7.5, 5.4, 4.8, 4.1],
      ],
      kopf: [
        [9, 4.9, 3.7, 3.4],
        [11, 4.2, 2.6, 2.5],
        [13, 3.5, 1.4, 1.4],
        [14.6, 3.2, 0.7, 0.7],
      ],
      nase: 0.62,
      auge: [1.95, 5.3, 11.3],
      augeR: 0.52,
      ohr: { p: [2.9, 6.6, 9.1], d: [0.7, 0.8, 0.1], l: 1.5, b: 1.7, rund: true },
      hinten: [
        [3.6, 3.6, -5.5],
        [4.4, 2.2, -4.2],
        [4.2, 0.8, -5.6],
        [4.4, 0.4, -3.2],
      ],
      vorn: [
        [3.2, 3.4, 5],
        [3.7, 2, 4.2],
        [3.5, 0.8, 5],
        [3.6, 0.4, 6.8],
      ],
      hr: [1.7, 1.1, 0.7, 0.65],
      vr: [1.4, 1, 0.65, 0.6],
      schwanz: [
        [-10.5, 4, 0.6],
        [-12, 3.4, 0.3],
      ],
      bart: 5,
      bartL: 2.4,
      kugel: 7.4,
      schritt: 0.13,
      hebe: 1,
      duck: 1.4,
      weite: 0.5,
      fell(q) {
        const g = lin(0x8a7458),
          d = lin(0x4a3a2c);
        if (q.part === 'kopf') {
          let c = mix(lin(0x9a8262), d, sst(9.5, 13.5, q.z) * 0.7);
          if (q.z > 9.6 && q.z < 13 && Math.abs(Math.cos(q.th) - 0.35) < 0.4) c = mix(c, lin(0x3a2c22), 0.55);
          return korn(c, q, 0.14);
        }
        if (q.part === 'rumpf') return korn(Math.cos(q.th) < -0.25 ? g : lin(0x3a2e24), q, 0.2);
        if (q.part === 'ohr') return lin(0x6a5444);
        return korn(d, q, 0.12);
      },
      dazu(B, sk, W) {
        const zh = -5.5,
          zv = 5,
          bone = z => {
            const t = rauf(zh, zv, z);
            return t < 0.5
              ? [W('hinten', 1 - 2 * t), W('mitte', 2 * t)]
              : [W('mitte', 2 - 2 * t), W('vorn', 2 * t - 1)];
          };
        const wurzel = lin(0x64523e),
          spitz = (h, i) => (h > 0.2 ? lin(0xf0e6cc) : lin(0x9a8468)).map(c => c * (0.85 + 0.3 * hash(i, 5, 2)));
        // on the back: over an ellipsoid a little outside the skin, laid backwards; at the brow they stand up
        const n = 820;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            z = -11 + 19.2 * u,
            th = ((i * 0.61803) % 1) * 3.7 - 1.85,
            r = Math.sqrt(Math.max(0, 1 - Math.pow((z + 1.6) / 10.6, 2))),
            rx = 7.4 * r,
            ry = 5.6 * r,
            y0 = 6.3,
            p = [Math.sin(th) * rx, y0 + Math.cos(th) * ry, z];
          if (p[1] < 3.4) continue;
          const h1 = hash(i, 1, 1),
            h2 = hash(i, 2, 1),
            stirn = sst(4.5, 8, z);
          stachel(
            B,
            p,
            [
              Math.sin(th) + (h1 - 0.5) * 0.7,
              Math.cos(th) * 0.9 + 0.12 + (h2 - 0.5) * 0.5,
              -0.85 + stirn * 0.95 + (h1 - 0.5) * 0.4,
            ],
            2.1 + h2 * 0.7,
            0.13,
            wurzel,
            spitz(hash(i, 3, 1), i),
            bone(z)
          );
        }
        // the hair of the flanks, over the legs
        for (let i = 0; i < 190; i++) {
          const s = i % 2 ? 1 : -1,
            z = -9.5 + 17 * hash(i, 7, 1),
            r = Math.sqrt(Math.max(0, 1 - Math.pow((z + 1.6) / 10.8, 2)));
          stachel(
            B,
            [s * 7 * r, 4.6 + hash(i, 8, 1) * 1.2, z],
            [s * 0.45, -1, -0.35],
            1.7 + hash(i, 9, 1),
            0.16,
            lin(0x6e5a44),
            lin(0x9c8566),
            bone(z)
          );
        }
        // rolled up: a ball of spines (its own bone; one of the two is always folded away)
        const wk = [W('kugel')];
        rohr(
          B,
          [-6.6, -5.4, -3, 0, 3, 5.4, 6.6].map(z => [0, 7.4, z, Math.sqrt(47 - z * z), Math.sqrt(47 - z * z) * 0.94]),
          wk,
          {
            sides: 16,
            coat: q => korn(lin(0x3a2e24), q, 0.2),
          }
        );
        for (let i = 0; i < 760; i++) {
          const y = 1 - (2 * (i + 0.5)) / 760,
            r = Math.sqrt(1 - y * y),
            a = i * 2.39996,
            d = [Math.cos(a) * r, y, Math.sin(a) * r];
          if (y < -0.86) continue;
          const j = k => (hash(i, k, 4) - 0.5) * 0.75;
          stachel(
            B,
            [d[0] * 6.6, 7.4 + d[1] * 6.2, d[2] * 6.6],
            [d[0] + j(1), d[1] + j(2), d[2] + j(3)],
            2 + hash(i, 4, 4) * 0.7,
            0.13,
            wurzel,
            spitz(hash(i, 5, 4), i),
            wk
          );
        }
      },
    },
    // red squirrel (Sciurus vulgaris), 22 cm and a tail of 18: red or dark brown, the belly white; tufts on the ears in winter
    eichhoernchen: {
      k: 1,
      rumpf: [
        [-9.6, 6.2, 1.2, 1.2],
        [-8.6, 6.5, 2.7, 2.6],
        [-5.5, 6.8, 3.7, 3.8],
        [-1, 6.5, 3.4, 3.4],
        [3.2, 6.1, 2.9, 3],
        [6.2, 6.7, 2.4, 2.6],
        [8.2, 7.6, 2.05, 2.2],
      ],
      kopf: [
        [9.4, 8.6, 2.35, 2.5],
        [10.9, 9, 2.6, 2.6],
        [12.4, 8.8, 2.35, 2.3],
        [13.7, 8.2, 1.6, 1.55],
        [14.6, 7.8, 0.95, 0.9],
      ],
      nase: 0.42,
      nasenF: 0x2a1c18,
      auge: [2.05, 9.5, 12.2],
      augeR: 0.56,
      iris: { ring: 0xb07a50 },
      ohr: { p: [1.5, 11, 10.2], d: [0.32, 1, -0.1], l: 2.3, b: 1.5 },
      hinten: [
        [2.3, 5.6, -5.4],
        [3.3, 3.8, -2.4],
        [2.9, 1.1, -7],
        [3.1, 0.45, -2.6],
      ],
      vorn: [
        [1.9, 5, 4.6],
        [2.3, 3, 3],
        [2, 0.7, 4.6],
        [2, 0.4, 6.2],
      ],
      hr: [2.7, 1.8, 0.65, 0.6],
      vr: [1.4, 0.95, 0.55, 0.5],
      schwanz: [
        [-9.2, 6.6, 1],
        [-12.6, 7.4, 1.5],
        [-16.4, 8.4, 1.6],
        [-20.2, 9.2, 1.5],
        [-24, 9.6, 1.1],
        [-27, 9.6, 0.5],
      ],
      bart: 5,
      bartL: 3.4,
      hopp: 0.25,
      sprung: 0.42,
      hebe: 2.2,
      sitzNeig: 1.02,
      sitzHoch: 1.4,
      sitzHueft: 0.28,
      sitzHals: 0.62,
      sitzKopf: 0.42,
      sitzH: [0.62, 0.35, 0.1],
      sitzV: [0.25, -1.45, 0.5],
      fell(q, v) {
        const r = lin(v.dunkel ? 0x4a2c1e : 0x86421f),
          r2 = lin(v.dunkel ? 0x33201a : 0x6a3219),
          ws = lin(0xeee6d8);
        if (q.part === 'ohr') return q.innen ? mix(r, lin(0xb08a70), 0.5) : r2;
        if (q.part === 'schwanz') return korn(mix(r, r2, q.u), q, 0.12);
        const u = -Math.cos(q.th);
        let c = mix(r, r2, sst(0.2, 0.95, -u) * 0.6);
        if (q.part === 'rumpf') c = mix(c, ws, sst(0.42, 0.62, u));
        if (q.part === 'kopf') c = mix(c, ws, sst(0.45, 0.7, u) * sst(16, 13, q.z));
        if ((q.part === 'vbein' || q.part === 'hbein') && q.u > 0.6) c = mix(c, r2, 0.4);
        return korn(c, q, 0.13);
      },
      dazu(B, sk, W, C, v) {
        const r = lin(v.dunkel ? 0x4a2c1e : 0x84401e),
          hell = lin(v.dunkel ? 0x74503a : 0xb47444);
        // the brush: hairs to both sides, as the squirrel parts them
        const T = this.schwanz;
        for (let i = 0; i < 760; i++) {
          const u = ((i + 0.5) / 760) * (T.length - 1.02),
            j = Math.floor(u),
            f = u - j,
            z = T[j][0] + (T[j + 1][0] - T[j][0]) * f,
            y = T[j][1] + (T[j + 1][1] - T[j][1]) * f,
            s = i % 2 ? 1 : -1,
            h = hash(i, 2, 7),
            up = (hash(i, 3, 7) - 0.5) * 1.1,
            L = (3.6 + h * 1.8) * Math.sin(clamp(0.35 + (u / 5) * 2.4, 0, PI) * 0.92 + 0.12);
          stachel(
            B,
            [0, y, z],
            [s * (0.75 + 0.3 * h), up, -0.75],
            Math.max(1.2, L) + 0.8,
            0.24,
            r,
            mix(hell, r, hash(i, 4, 7)),
            [W('s' + Math.min(4, Math.max(0, j)))]
          );
        }
        for (let i = 0; i < 26; i++)
          stachel(B, [0, 9.6, -26.4], [Math.sin(i * 2.4) * 0.6, Math.cos(i * 2.4) * 0.5, -1], 2.2, 0.2, r, hell, [
            W('s4'),
          ]);
        if (v.winter !== false)
          for (const s of [1, -1])
            for (let i = 0; i < 9; i++)
              stachel(
                B,
                [s * 2.1, 12.9, 10],
                [s * (0.25 + (hash(i, 1, 9) - 0.5) * 0.5), 1, (hash(i, 2, 9) - 0.5) * 0.5 - 0.1],
                1.5 + hash(i, 3, 9) * 0.8,
                0.14,
                lin(0x5a2a16),
                lin(0x3a1c10),
                [W('oh' + (s > 0 ? 'L' : 'R'))]
              );
      },
      // the tail: streaming behind in the bounds, laid up along the back when it sits, the tip out
      schwanzPose(A, b, o, q) {
        const w = Math.sin(A.t * 1.7) * 0.05 + (o.zuck || 0) * Math.sin(A.t * 26) * 0.22;
        const SZ = [2.1, 0.5, 0, -0.75, -1],
          LZ = [-0.1, -0.05, 0.02, 0.06, 0.05];
        for (let i = 0; i < 5; i++) {
          const z = SZ[i] + w * (i + 1) * 0.4,
            l = LZ[i] + (q.hopp ? Math.sin(TAU * A.ph - i * 0.7) * 0.16 : 0) + w;
          // at rest on four feet it is carried in a low arch
          const r = q.g ? l : [0.35, 0.2, -0.1, -0.25, -0.2][i] + w;
          A.sw[i] = (A.sw[i] ?? r) + (r + (z - r) * q.sitz - (A.sw[i] ?? r)) * 0.22;
          b['s' + i].rotation.x = A.sw[i];
        }
      },
    },
    // wood mouse (Apodemus sylvaticus), 9 cm and a tail as long: big ears, big black eyes, brown above, the belly white
    maus: {
      k: 1,
      rumpf: [
        [-4.3, 1.7, 0.5, 0.5],
        [-3.7, 1.9, 1.3, 1.2],
        [-2, 2.1, 1.65, 1.6],
        [0.2, 1.95, 1.45, 1.4],
        [1.8, 1.85, 1.15, 1.15],
      ],
      kopf: [
        [2.6, 1.9, 1.05, 1.05],
        [3.4, 1.85, 0.9, 0.9],
        [4.4, 1.6, 0.55, 0.55],
        [5.1, 1.4, 0.25, 0.25],
      ],
      nase: 0.17,
      nasenF: 0xb07a70,
      auge: [0.74, 2.2, 3.75],
      augeR: 0.27,
      ohr: { p: [0.75, 2.65, 2.7], d: [0.55, 1, -0.25], l: 1.35, b: 1.25, rund: true },
      hinten: [
        [1.1, 1.5, -2.2],
        [1.5, 1, -1.1],
        [1.2, 0.35, -2.7],
        [1.25, 0.15, -1],
      ],
      vorn: [
        [0.8, 1.3, 1.5],
        [0.95, 0.8, 1],
        [0.8, 0.25, 1.5],
        [0.8, 0.14, 2],
      ],
      hr: [1, 0.65, 0.2, 0.18],
      vr: [0.5, 0.32, 0.17, 0.15],
      schwanz: [
        [-4.2, 1.6, 0.22],
        [-6, 1, 0.17],
        [-8, 0.5, 0.14],
        [-10.2, 0.35, 0.1],
        [-12.6, 0.4, 0.05],
      ],
      bart: 5,
      bartL: 1.8,
      hopp: 0.15,
      sprung: 0.16,
      hebe: 0.7,
      sitzNeig: 0.8,
      sitzHoch: 0.5,
      sitzHals: 0.35,
      sitzH: [0.6, 0.3, 0.1],
      sitzV: [0.2, -1.4, 0.4],
      fell(q) {
        const b = lin(0x8a6440),
          ws = lin(0xe8e2d6);
        if (q.part === 'ohr') return q.innen ? lin(0xc09a88) : lin(0x7a5e4a);
        if (q.part === 'schwanz') return lin(0x8a6e62);
        if (q.part === 'vbein' || q.part === 'hbein') return q.u > 0.55 ? lin(0xd8b4a4) : korn(b, q, 0.1);
        return korn(
          mix(mix(b, lin(0x5a3e28), sst(0.3, 1, Math.cos(q.th)) * 0.6), ws, sst(0.15, 0.4, -Math.cos(q.th))),
          q,
          0.12
        );
      },
      schwanzPose(A, b, o, q) {
        for (let i = 0; i < 4; i++) {
          b['s' + i].rotation.y = Math.sin(A.t * (q.g ? 9 : 1.1) - i * 0.9) * (q.g ? 0.12 : 0.16);
          b['s' + i].rotation.x = 0;
        }
      },
    },
    // the neighbour's cat, 46 cm and a tail of 28, 30 cm at the shoulder: a grey tabby with a white bib and white paws
    katze: {
      k: 1,
      rumpf: [
        [-20.4, 22.8, 1.6, 2],
        [-19.2, 22.4, 4.1, 5.2],
        [-14.5, 21.9, 5.3, 6.5],
        [-7.5, 21.6, 4.9, 5.7],
        [0.5, 20.9, 5.2, 6.5],
        [8, 21, 5.2, 7],
        [12.4, 23, 4.5, 6],
      ],
      kopf: [
        [15.4, 26.4, 3.9, 4.6],
        [17.6, 28.8, 4.3, 4.3],
        [19.8, 29.8, 4.9, 4.4],
        [22, 29.4, 4.8, 4],
        [23.6, 28.5, 3.8, 3.1],
        [24.6, 27.9, 2.7, 2.2],
        [25.5, 27.5, 2, 1.6],
        [26.1, 27.4, 1.1, 1],
      ],
      nase: 0.46,
      nasenH: 0.6,
      nasenF: 0x8e5248,
      auge: [2.15, 29.7],
      augeR: 0.8,
      iris: { ring: 0x9c9434, schlitz: true, lid: 0x2c241e },
      ohr: { p: [2.9, 32.8, 19], d: [0.4, 1, 0.02], l: 4.4, b: 4.1 },
      hinten: [
        [3.7, 19.5, -13.8],
        [4.3, 13.4, -9.6],
        [3.9, 7, -17.2],
        [3.9, 1.2, -15.6],
      ],
      vorn: [
        [3.4, 18.5, 9],
        [3.7, 12.4, 6.6],
        [3.3, 4.6, 8.2],
        [3.3, 1.2, 8.8],
      ],
      pfote: 3,
      hr: [5.2, 3.2, 1.55, 1.4],
      vr: [3.5, 2.2, 1.45, 1.4],
      schwanz: [
        [-19.8, 24.4, 1.8],
        [-25, 22, 1.7],
        [-30, 17.5, 1.6],
        [-33, 13, 1.55],
        [-36.5, 10, 1.45],
        [-41.5, 9.4, 1.2],
        [-46, 10.8, 0.7],
      ],
      bart: 7,
      bartL: 6.4,
      bartF: 0xe8e4dc,
      schritt: 0.44,
      weite: 0.4,
      beinB: 0.8,
      hebe: 2,
      zott: 0.02,
      fein: 6,
      seiten: 26,
      // sitting: the haunches on the ground, the front legs straight; lying: the paws tucked under („Brotlaib“)
      sitzNeig: 0.86,
      sitzHoch: -7.6,
      sitzHals: 0.38,
      sitzKopf: 0.44,
      sitzH: [-0.55, 1.5, -0.12],
      sitzV: [0.98, -0.3, 0.2],
      liegTief: 14.6,
      liegH: [-1.0, 2.05, -1.1],
      liegV: [-1.15, 0.2, 2.2],
      fell(q) {
        const g = lin(0x8f8474),
          s = lin(0x3a312a),
          ws = lin(0xeae6dd),
          u = -Math.cos(q.th),
          st = (x, w) => sst(1 - w, 1 - w * 0.35, Math.sin(x));
        if (q.part === 'ohr') return q.innen ? mix(g, lin(0xc89a8c), 0.55) : mix(g, s, 0.35);
        if (q.part === 'schwanz') return korn(q.u > 0.9 ? s : mix(g, s, st(q.u * 44, 0.8) * 0.85), q, 0.1);
        // the bib: from the chin down the throat to the breast in one piece
        const latz = sst(5, 11, q.z) * sst(0.32, 0.62, u);
        let c = g;
        if (q.part === 'rumpf') {
          // the line along the back, the broken mackerel stripes down the flanks
          c = mix(c, s, sst(0.93, 0.985, -u) * 0.85);
          const bruch = 0.45 + 0.55 * sst(0.25, 0.6, hash(Math.round(q.z * 0.9), Math.round(q.y * 0.42), 6));
          c = mix(c, s, st(q.z * 1.5 + Math.sin(q.y * 0.3 + q.z * 0.12) * 1.3, 0.62) * sst(0.6, -0.1, u) * 0.6 * bruch);
          c = mix(c, ws, sst(0.6, 0.9, u) * 0.75);
        } else if (q.part === 'kopf') {
          const x = Math.abs(q.x);
          if (q.z > 17.5 && q.y > 31 && q.z < 23.4) c = mix(c, s, st(x * 3 + 0.9, 0.85) * 0.75);
          if (q.z > 15 && q.z < 22.5 && q.y < 31 && q.y > 26.4 && x > 2.6)
            c = mix(c, s, st(q.y * 2.3 + q.z * 0.4, 0.7) * 0.55);
          // white: the muzzle, the chin, a blaze up between the eyes
          if (q.z > 21.5) c = mix(c, ws, sst(29.4, 28.4, q.y + x * 0.42 - (q.z - 24) * 0.6));
          if (q.z > 22.4 && x < 0.55) c = mix(c, ws, sst(31, 29.8, q.y));
        } else {
          c = mix(c, s, st(q.y * 1.35, 0.7) * 0.5);
          c = mix(c, ws, sst(5.2, 3.8, q.y + (q.part === 'hbein' ? 1 : 0)));
        }
        return korn(mix(c, ws, q.part === 'rumpf' || q.part === 'kopf' ? latz : 0), q, 0.1);
      },
      schwanzPose(A, b, o, q) {
        // hanging in a curve when it walks (raised when it greets), round the paws when it sits or lies
        const w = Math.sin(A.t * 0.8 + A.zuf * 6),
          tip = Math.sin(A.t * 2.1) * (0.12 + 0.25 * (o.zuck || 0));
        const h = o.schwanzHoch || 0,
          um = Math.max(q.sitz, q.lieg);
        A.sh = (A.sh ?? 0) + (h - (A.sh ?? 0)) * 0.08;
        for (let i = 0; i < 6; i++) {
          const n = b['s' + i];
          n.rotation.x =
            A.sh * (i ? (i > 4 ? 0.45 : 0.18) : 1.35) + um * [q.sitz ? -0.2 : 0.25, -0.12, 0.42, 0.45, 0.32, 0.1][i];
          n.rotation.y =
            um * [0.45, 0.42, 0.45, 0.5, 0.45, 0.35][i] + (1 - um) * w * 0.07 * (i + 1) * 0.5 + (i > 3 ? tip : 0);
          n.rotation.z = 0;
        }
      },
    },
  };

  // ==================== frog and toad ====================
  function lurch(P, v) {
    const LB = [
      ['root', null, [0, 0, 0]],
      ['leib', 'root', [0, 2, -2.4]],
      ['kehle', 'leib', [0, 1.9, 2]],
    ];
    const H = P.hinten,
      F = P.vorn;
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? 1 : -1;
      LB.push(['ho' + s, 'leib', [x * H[0][0], H[0][1], H[0][2]]]);
      LB.push(['hu' + s, 'ho' + s, [x * H[1][0], H[1][1], H[1][2]]]);
      LB.push(['hf' + s, 'hu' + s, [x * H[2][0], H[2][1], H[2][2]]]);
      LB.push(['vo' + s, 'leib', [x * F[0][0], F[0][1], F[0][2]]]);
      LB.push(['vu' + s, 'vo' + s, [x * F[1][0], F[1][1], F[1][2]]]);
    }
    const sk = skel(LB),
      B = Builder(),
      W = (n, k) => w1(sk, n, k),
      C = q => P.haut(q, v || {});
    rohr(
      B,
      P.leib.map(([z, y, rx, ry, e]) => [0, y, z, rx, ry, e || 2.3]),
      [W('leib')],
      { part: 'leib', sides: 24, sub: 6, coat: C, cap0: 0.3, cap1: 0.12 }
    );
    // the throat that beats when it breathes and swells when it calls
    ball2(B, [0, 2.0, 2.7], [1.3 * P.breit, 0.62, 1.2], q => C({ ...q, part: 'kehle' }), [W('kehle')]);
    for (const s of [1, -1]) {
      const e = P.auge;
      ball2(
        B,
        [s * e[0], e[1], e[2]],
        [0.62, 0.56, 0.68],
        q => (q.y > e[1] + 0.3 ? C({ part: 'leib', u: 0.8, th: 0, x: q.x, y: q.y, z: q.z }) : lin(P.iris)),
        [W('leib')]
      );
      ball2(B, [s * (e[0] + 0.3), e[1] + 0.06, e[2] + 0.08], [0.38, 0.2, 0.42], () => lin(0x090807), [W('leib')]);
      ball(B, V3(s * (e[0] + 0.58), e[1] + 0.24, e[2] + 0.2), 0.1, [0.9, 0.92, 0.95], [W('leib')]);
      const z = s > 0 ? 'L' : 'R',
        seg = (a, b2, r0, r1, wt, pt, o) =>
          rohr(
            B,
            [0, 0.35, 0.7, 1].map(t => [
              s * (a[0] + (b2[0] - a[0]) * t),
              a[1] + (b2[1] - a[1]) * t,
              a[2] + (b2[2] - a[2]) * t,
              (r0 + (r1 - r0) * t) * (1 + Math.sin(t * PI) * 0.22),
            ]),
            wt,
            { part: pt, sides: 10, sub: 3, coat: C, ...o }
          );
      seg(H[0], H[1], P.hr[0], P.hr[1], [W('ho' + z)], 'schenkel');
      seg(H[1], H[2], P.hr[1], P.hr[2], [W('hu' + z)], 'wade');
      seg(H[2], H[3], P.hr[2], P.hr[2] * 0.8, [W('hf' + z)], 'fuss');
      for (const [dx, dz, l] of [
        [0.2, 1, 0.75],
        [0.5, 0.95, 1],
        [0.8, 0.8, 1.15],
        [1.05, 0.55, 0.9],
        [1.2, 0.2, 0.6],
      ]) {
        const q = [H[3][0] + dx * l * P.zehe, 0.08, H[3][2] + dz * l * P.zehe];
        seg(H[3], q, 0.17, 0.07, [W('hf' + z)], 'fuss', { sides: 5, sub: 1 });
      }
      seg(F[0], F[1], P.vr[0], P.vr[1], [W('vo' + z)], 'arm');
      seg(F[1], F[2], P.vr[1], P.vr[2], [W('vu' + z)], 'arm');
      for (const [dx, dz] of [
        [-0.55, 0.6],
        [-0.1, 0.95],
        [0.4, 0.85],
        [0.75, 0.35],
      ])
        seg(F[2], [F[2][0] + dx, 0.07, F[2][2] + dz], 0.15, 0.08, [W('vu' + z)], 'arm', { sides: 5, sub: 1 });
    }
    if (P.warzen)
      for (let i = 0; i < P.warzen; i++) {
        const t = hash(i, 1, 3),
          st = P.leib,
          u = 0.8 + t * (st.length - 2.6),
          j = Math.floor(u),
          f = u - j,
          m = k => st[j][k] + (st[j + 1][k] - st[j][k]) * f,
          a = (hash(i, 2, 3) - 0.5) * 2.7;
        ball(
          B,
          V3(Math.sin(a) * m(2) * 0.97, m(1) + Math.cos(a) * m(3) * 0.97, m(0)),
          0.13 + hash(i, 3, 3) * 0.17,
          P.haut({ part: 'warze', x: i, y: 0, z: 0, u: t, th: a }, v || {}),
          [W('leib')]
        );
      }
    return { B, sk, len: P.leib[P.leib.length - 1][0] - P.leib[0][0], wid: 7, hgt: 4 };
  }
  // an ellipsoid, finer than the kit's ball, with its own colours
  function ball2(B, c, r, col, wt, n = 12, m = 8) {
    const id = [];
    for (let j = 0; j <= m; j++) {
      const o = [];
      for (let i = 0; i < n; i++) {
        const a = (j / m) * PI,
          b = (i / n) * TAU,
          p = [
            c[0] + r[0] * Math.sin(a) * Math.cos(b),
            c[1] + r[1] * Math.cos(a),
            c[2] + r[2] * Math.sin(a) * Math.sin(b),
          ];
        o.push(B.v(p, col({ x: p[0], y: p[1], z: p[2], u: j / m, th: a }), wt));
      }
      id.push(o);
    }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = id[j][i],
          b = id[j][(i + 1) % n],
          e = id[j + 1][i],
          d = id[j + 1][(i + 1) % n];
        B.t(a, b, e);
        B.t(b, d, e);
      }
  }
  function animLurch(A, dt, v, o) {
    const b = A.b,
      p = A.p,
      k = 1 - Math.exp(-dt * 22);
    A.t += dt;
    p.sprung += ((o.sprung || 0) - p.sprung) * k;
    const j = p.sprung;
    A.ph = (A.ph + dt * (v > 0.01 && !o.sprung ? 1.1 : 0)) % 1;
    const g = v > 0.01 && !o.sprung ? 1 : 0;
    b.leib.rotation.x = -j * 0.12 + (o.schwimm || 0) * 0.35;
    // the legs: folded like a spring at rest, stretched out in the leap
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? 1 : -1,
        q = Math.sin(TAU * (A.ph + (x > 0 ? 0 : 0.5))) * g;
      b['ho' + s].rotation.y = x * j * 1.35 + q * 0.25;
      b['hu' + s].rotation.y = -x * j * 2.35 - q * 0.2;
      b['hf' + s].rotation.y = x * j * 2.1;
      b['vo' + s].rotation.x = j * 1.2 - q * 0.4;
      b['vu' + s].rotation.x = j * 0.4;
    }
    const at = Math.sin(A.t * 8.5) * 0.09,
      ruf = o.kehle || 0;
    b.kehle.scale.set(1 + at + ruf * 0.75, 1 + at * 1.6 + ruf * 1.3, 1 + at + ruf * 0.45);
  }
  const HAUT = {
    // common frog (Rana temporaria), 8 cm: brown with dark spots, the dark patch behind the eye, bars across the legs
    frosch: {
      k: 1,
      breit: 1,
      leib: [
        [-4.2, 1.7, 0.7, 0.5],
        [-3.5, 2.1, 1.7, 1.1],
        [-2, 2.7, 2.35, 1.6],
        [0, 3, 2.45, 1.65],
        [1.8, 3, 2.3, 1.35],
        [3.2, 2.75, 1.75, 0.95],
        [4.3, 2.45, 0.85, 0.5],
      ],
      auge: [1.42, 3.72, 2.35],
      iris: 0xb08a30,
      hinten: [
        [1.3, 1.6, -3.2],
        [3.6, 1.7, -0.1],
        [2.5, 0.75, -3.6],
        [3.2, 0.3, -1.2],
      ],
      vorn: [
        [1.8, 2.1, 1.7],
        [2.6, 1.3, 1],
        [2.1, 0.2, 2.2],
      ],
      hr: [0.95, 0.62, 0.36],
      vr: [0.55, 0.4, 0.25],
      zehe: 1.6,
      haut(q, v) {
        const g = lin(v.gruen ? 0x5e8a34 : v.rot ? 0x8e5634 : 0x7a6a3e),
          d = lin(0x2e2418),
          hell = lin(0xc9bd92),
          h = hash(Math.round(q.x * 0.85), Math.round(q.z * 0.8 + 0.3), 3);
        if (q.part === 'kehle') return mix(hell, g, 0.15);
        if (q.part === 'schenkel' || q.part === 'wade' || q.part === 'fuss')
          return korn(mix(g, d, sst(0.35, 0.75, Math.sin(q.u * 15)) * (Math.cos(q.th) > -0.4 ? 0.75 : 0.1)), q, 0.1);
        if (q.part === 'arm') return korn(mix(g, d, q.u > 0.4 && q.u < 0.6 ? 0.5 : 0), q, 0.1);
        const u = Math.cos(q.th);
        let c = mix(hell, g, sst(-0.45, -0.05, u));
        if (u > -0.1 && h > 0.62) c = mix(c, d, 0.7);
        // the patch behind the eye, the pale line of the lip under it
        if (q.z > 0.5 && q.z < 3.6 && u > -0.08 && u < 0.42) c = mix(c, d, 0.9);
        // the two folds along the back
        if (u > 0 && Math.abs(Math.abs(q.x) - 1.25) < 0.16 && q.z < 1.6) c = mix(c, hell, 0.4);
        return korn(c, q, 0.1);
      },
    },
    // common toad (Bufo bufo), 9 cm: broad, dry and warty, copper eyes; it walks
    kroete: {
      k: 1.12,
      breit: 1.25,
      leib: [
        [-4.3, 1.5, 1.1, 0.7],
        [-3.5, 2.1, 2.4, 1.4],
        [-1.8, 2.6, 3.1, 1.95],
        [0, 2.75, 3, 1.95],
        [1.8, 2.75, 2.6, 1.6],
        [3.1, 2.6, 2.1, 1.2],
        [4, 2.35, 1.2, 0.75],
      ],
      auge: [1.62, 3.6, 2.3],
      iris: 0xb4602a,
      warzen: 150,
      hinten: [
        [1.9, 1.5, -2.9],
        [3.7, 1.4, -0.7],
        [2.9, 0.65, -3.2],
        [3.4, 0.3, -1.6],
      ],
      vorn: [
        [2.2, 2, 1.8],
        [3.2, 1.3, 1.2],
        [2.5, 0.25, 2.3],
      ],
      hr: [1.15, 0.8, 0.45],
      vr: [0.8, 0.6, 0.35],
      zehe: 1.05,
      haut(q) {
        const g = lin(0x7c6446),
          d = lin(0x4a3826),
          hell = lin(0xb8a684);
        if (q.part === 'kehle') return hell;
        if (q.part === 'warze') return mix(lin(0x9a7e58), d, hash(q.x, 1, 1));
        const u = Math.cos(q.th),
          h = hash(Math.round(q.x * 0.7), Math.round(q.z * 0.7), 9);
        let c = mix(hell, g, sst(-0.5, 0, u));
        if (h > 0.6 && u > -0.1) c = mix(c, d, 0.5);
        return korn(c, q, 0.13);
      },
    },
  };

  // ==================== newt, lizard, slow-worm: a spine of nine bones that swings ====================
  const GL = 9;
  function schlank(P, v) {
    const n = P.leib.length,
      z0 = P.leib[0][0],
      z1 = P.leib[n - 1][0],
      zg = i => z1 + ((z0 - z1) * i) / GL; // the joints from the nose to the tip of the tail
    const mid = P.mitte ?? 3, // the joint that stays: the shoulders
      LB = [['root', null, [0, 0, 0]]];
    LB.push(['g' + mid, 'root', [0, P.hoch, zg(mid)]]);
    for (let i = mid - 1; i >= 0; i--) LB.push(['g' + i, 'g' + (i + 1), [0, P.hoch, zg(i + 0.98)]]);
    for (let i = mid + 1; i < GL; i++) LB.push(['g' + i, 'g' + (i - 1), [0, P.hoch, zg(i)]]);
    const nah = z => clamp(((z1 - z) / (z1 - z0)) * GL, 0, GL - 0.001);
    const gz = z => Math.floor(nah(z));
    for (const [k, z, x] of P.beine || [])
      for (const s of ['L', 'R']) {
        const m = s === 'L' ? 1 : -1;
        LB.push([k + 'o' + s, 'g' + gz(z), [m * x, P.hoch, z]]);
      }
    const sk = skel(LB),
      B = Builder(),
      W = (nm, k) => w1(sk, nm, k),
      wz = z => {
        const u = nah(z) - 0.5,
          i = clamp(Math.floor(u), 0, GL - 2),
          f = clamp(u - i, 0, 1);
        return [W('g' + i, 1 - f), W('g' + (i + 1), f)];
      },
      C = q => P.haut(q, v || {});
    rohr(
      B,
      P.leib.map(([z, y, rx, ry]) => [0, y, z, rx, ry]),
      (i, x, y, z) => wz(z),
      { part: 'leib', sides: 18, sub: P.fein || 6, coat: C, cap0: 0.1, cap1: P.schnauze || 0.1 }
    );
    for (const s of [1, -1]) auge(B, s, P.auge, P.augeR, wz(P.auge[2]), P.iris ? { ring: P.iris } : {});
    for (const [k, z, x, L] of P.beine || [])
      for (const s of [1, -1]) {
        const w = [W(k + 'o' + (s > 0 ? 'L' : 'R'))],
          h = P.hoch,
          e = [s * (x + L * 0.62), h * 0.95, z + (k === 'v' ? -0.25 : 0.25) * L],
          f = [s * (x + L * 0.85), 0.1, z + (k === 'v' ? 0.5 : 0.1) * L];
        rohr(
          B,
          [
            [s * x * 0.6, h, z, P.br],
            [...e, P.br * 0.8],
            [...f, P.br * 0.5],
          ],
          w,
          { part: 'bein', sides: 8, sub: 3, coat: C }
        );
        for (let i = 0; i < 4; i++) {
          const a = (i - 1.5) * 0.55 + (k === 'v' ? 0 : 0.5);
          rohr(
            B,
            [
              [...f, P.br * 0.32],
              [f[0] + s * Math.cos(a) * L * 0.36, 0.05, f[2] + Math.sin(a) * L * 0.36 + 0.1, P.br * 0.12],
            ],
            w,
            { part: 'bein', sides: 5, sub: 1, coat: C }
          );
        }
      }
    if (P.dazu) P.dazu(B, wz, C, v || {});
    return { B, sk, len: z1 - z0, wid: P.br ? P.beine[0][2] * 4 : 2, hgt: P.hoch * 2, zg };
  }
  function animSchlank(A, dt, v, o) {
    const b = A.b,
      P = A.P;
    A.t += dt;
    const g = v > 0.004 || o.schwimm ? 1 : 0;
    A.gang = (A.gang ?? 0) + (g - (A.gang ?? 0)) * (1 - Math.exp(-dt * 9));
    A.ph = (A.ph + dt * (o.schwimm ? 1.5 + v * 8 : v / (P.welle || 0.09))) % 1;
    const mid = P.mitte ?? 3;
    for (let i = 0; i < GL; i++) {
      const n = b['g' + i],
        hin = i > mid ? (i - mid) / (GL - mid) : 0;
      // the wave runs from the shoulders to the tail; at rest the body lies in the curve it stopped in
      const w =
          Math.sin(TAU * A.ph - (i - mid) * (P.phase || 0.85)) *
          (P.schwung || 0.2) *
          (i > mid ? 0.6 + hin * 0.8 : 0.35) *
          (0.25 + 0.75 * A.gang),
        ruhe = (hash(i, Math.floor(A.zuf * 50), 1) - 0.5) * (P.ruhe ?? 0.3) * (i > mid ? 1 : 0.2);
      n.rotation.y = w + ruhe * (1 - A.gang * 0.6) + (i < mid ? (o.kopf || 0) * 0.4 : 0);
      n.rotation.x = i < mid ? -(o.hoch || 0) * 0.14 : 0;
    }
    for (const [k] of P.beine || [])
      for (const s of ['L', 'R']) {
        const f = (k === 'v' ? 0 : 0.5) + (s === 'L' ? 0 : 0.5),
          q = TAU * (A.ph * 1 + f),
          n = b[k + 'o' + s];
        n.rotation.y = (s === 'L' ? 1 : -1) * (o.schwimm ? (k === 'v' ? 1 : 0.9) : Math.sin(q) * 0.6 * A.gang);
        n.rotation.x = 0;
        n.rotation.z = (s === 'L' ? 1 : -1) * Math.max(0, Math.cos(q)) * 0.35 * A.gang * (o.schwimm ? 0 : 1);
      }
  }
  const SCHLANK = {
    // alpine newt (Ichthyosaura alpestris), 9–11 cm: slate blue above, the belly orange without a spot, a finned tail in spring
    molch: {
      k: 1,
      hoch: 0.62,
      mitte: 3,
      welle: 0.05,
      schwung: 0.3,
      leib: [
        [-5.4, 0.62, 0.05, 0.1],
        [-4.2, 0.66, 0.12, 0.42],
        [-2.6, 0.66, 0.22, 0.55],
        [-1, 0.62, 0.42, 0.5],
        [0.4, 0.6, 0.62, 0.52],
        [1.9, 0.62, 0.66, 0.54],
        [3, 0.64, 0.52, 0.45],
        [3.6, 0.66, 0.6, 0.42],
        [4.3, 0.64, 0.5, 0.34],
        [4.8, 0.6, 0.24, 0.18],
      ],
      auge: [0.42, 0.88, 4.1],
      augeR: 0.13,
      iris: 0xb09038,
      br: 0.17,
      beine: [
        ['v', 2.6, 0.45, 1.25],
        ['h', -0.7, 0.4, 1.3],
      ],
      haut(q, v) {
        const c = this.farbe(q);
        // seen through a hand's breadth of pond water: darker, greener, without its edges
        return v.wasser ? mix(c, lin(0x1c3036), 0.42) : c;
      },
      farbe(q) {
        const bl = lin(0x4a5a72),
          d = lin(0x1c222e),
          or = lin(0xdc6a1c),
          u = q.th === undefined ? 1 : Math.cos(q.th);
        if (q.part === 'bein') return korn(bl, q, 0.15);
        if (u < -0.35) return or;
        if (u < 0.12) return hash(Math.round(q.z * 3.4), Math.round(u * 3), 1) > 0.45 ? lin(0xc4ccd0) : d;
        return korn(mix(bl, d, hash(Math.round(q.x * 3), Math.round(q.z * 2.4), 5) > 0.55 ? 0.5 : 0), q, 0.12);
      },
    },
    // sand lizard (Lacerta agilis), 20 cm: sturdy, brown with rows of dark spots and a pale line; the cock's flanks green in spring
    eidechse: {
      k: 1,
      hoch: 0.85,
      mitte: 3,
      welle: 0.11,
      schwung: 0.24,
      ruhe: 0.5,
      leib: [
        [-12.6, 0.2, 0.05, 0.05],
        [-9, 0.32, 0.17, 0.17],
        [-5, 0.5, 0.32, 0.32],
        [-1.8, 0.72, 0.55, 0.52],
        [-0.4, 0.86, 0.82, 0.66],
        [2, 0.9, 0.98, 0.72],
        [4.2, 0.96, 0.78, 0.64],
        [5.2, 1.05, 0.68, 0.58],
        [6, 1.1, 0.72, 0.6],
        [7, 1.04, 0.5, 0.44],
        [7.7, 0.96, 0.2, 0.2],
      ],
      auge: [0.55, 1.28, 6.5],
      augeR: 0.14,
      iris: 0x9a7030,
      br: 0.27,
      beine: [
        ['v', 4, 0.6, 1.9],
        ['h', -0.6, 0.6, 2.3],
      ],
      haut(q, v) {
        const br = lin(0x86694a),
          d = lin(0x2e2216),
          gn = lin(0x5a8a2a),
          hell = lin(0xcdbf98);
        const f = v.weib ? lin(0x9a8462) : gn;
        if (q.part === 'bein') return korn(mix(f, br, 0.5), q, 0.12);
        const u = Math.cos(q.th),
          p = Math.abs(Math.sin(q.z * 2.6)) > 0.72;
        if (u < -0.4) return mix(hell, f, 0.35);
        if (u < 0.45) return korn(p && u > -0.1 && u < 0.3 ? d : mix(f, br, sst(-1, -4, q.z)), q, 0.12);
        // the back: the brown band, its spots, the pale broken lines
        if (u > 0.96 && !p) return hell;
        if (u > 0.55 && u < 0.7) return mix(br, hell, 0.6);
        return korn(p && u > 0.72 ? d : br, q, 0.1);
      },
    },
    // slow-worm (Anguis fragilis), 38 cm: a lizard without legs, smooth as bronze
    blindschleiche: {
      k: 1,
      hoch: 0.6,
      mitte: 2,
      welle: 0.16,
      schwung: 0.5,
      phase: 1.25,
      ruhe: 1.3,
      fein: 10,
      leib: [
        [-19, 0.35, 0.12, 0.12],
        [-13, 0.5, 0.42, 0.4],
        [-6, 0.58, 0.56, 0.54],
        [2, 0.6, 0.62, 0.58],
        [10, 0.6, 0.58, 0.55],
        [15, 0.6, 0.48, 0.48],
        [17, 0.62, 0.52, 0.48],
        [18.4, 0.58, 0.32, 0.3],
        [19, 0.54, 0.14, 0.14],
      ],
      auge: [0.42, 0.72, 17.8],
      augeR: 0.09,
      haut(q) {
        const u = Math.cos(q.th),
          br = lin(0xa07c50);
        if (u > 0.97) return lin(0x4a3420);
        return korn(u < 0.15 ? lin(0x4c3826) : mix(br, lin(0xd6b482), sst(0.3, 0.8, u) * 0.6), q, 0.05);
      },
    },
  };

  // ==================== snails ====================
  function schnecke(P, v) {
    const sk = skel([
        ['root', null, [0, 0, 0]],
        ['fuss', 'root', [0, 0, 0]],
        ['haus', 'root', [0, 1.1, -0.4]],
        ['vorn', 'fuss', [0, 0.5, 1.6]],
        ['fuehler', 'vorn', [0, 1.1, 2.9]],
      ]),
      B = Builder(),
      W = (n, k) => w1(sk, n, k);
    const koe = q => korn(mix(lin(P.koerper[0]), lin(P.koerper[1]), sst(0.5, -0.4, Math.cos(q.th))), q, 0.16);
    // the foot: flat below, running out behind, the head raised
    rohr(
      B,
      [
        [0, 0.1, -3.3, 0.12, 0.08],
        [0, 0.24, -2.4, 0.5, 0.2],
        [0, 0.36, -0.9, 0.82, 0.34],
        [0, 0.45, 0.8, 0.84, 0.44],
        [0, 0.66, 2.1, 0.66, 0.56],
        [0, 0.86, 2.9, 0.52, 0.48],
        [0, 0.82, 3.4, 0.28, 0.28],
      ],
      i => (i < 3 ? [W('fuss')] : i === 3 ? [W('fuss', 0.6), W('vorn', 0.4)] : [W('vorn')]),
      { sides: 16, sub: 5, coat: koe }
    );
    for (const s of [1, -1]) {
      const wt = [W('fuehler')];
      rohr(
        B,
        [
          [s * 0.22, 1.1, 2.95, 0.12],
          [s * 0.42, 1.65, 3.4, 0.08],
          [s * 0.6, 2.15, 3.75, 0.07],
        ],
        wt,
        { sides: 7, coat: koe }
      );
      ball(B, V3(s * 0.61, 2.2, 3.78), 0.12, lin(0x2a2018), wt);
      rohr(
        B,
        [
          [s * 0.2, 0.7, 3.3, 0.08],
          [s * 0.34, 0.6, 3.75, 0.05],
        ],
        wt,
        { sides: 6, sub: 1, coat: koe }
      );
    }
    // the shell: a tube wound four times round its axis, growing by the same share with every turn; the axis lies over to the right
    {
      const n = 64,
        win = P.windung || 4,
        ax = V3(-0.78, 0.6, -0.15).normalize(), // the way to the tip
        e1 = V3(0, 0, 1).addScaledVector(ax, -ax.z).normalize(),
        e2 = V3(0, 0, 0).crossVectors(ax, e1),
        sides = 14,
        rows = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, // from the tip to the mouth
          g = Math.pow(P.wuchs || 2.05, (t - 1) * win),
          a = -TAU * win * (1 - t) + (P.dreh ?? 0.4),
          r = 0.98 * g,
          R = 1.02 * g,
          c = V3(0, 1.62, -0.45)
            .addScaledVector(ax, (1 - g) * P.spitz)
            .addScaledVector(e1, Math.cos(a) * R)
            .addScaledVector(e2, Math.sin(a) * R),
          o1 = V3(0, 0, 0).addScaledVector(e1, Math.cos(a)).addScaledVector(e2, Math.sin(a));
        const row = [];
        for (let k = 0; k < sides; k++) {
          const th = (k / sides) * TAU,
            p = c
              .clone()
              .addScaledVector(o1, Math.cos(th) * r)
              .addScaledVector(ax, Math.sin(th) * r * 0.95);
          row.push(B.v([p.x, p.y, p.z], P.haus({ th, t, i, v: v || {} }), [W('haus')]));
        }
        rows.push(row);
      }
      for (let i = 0; i < n; i++)
        for (let k = 0; k < sides; k++) {
          const a = rows[i][k],
            b = rows[i][(k + 1) % sides],
            c = rows[i + 1][k],
            d = rows[i + 1][(k + 1) % sides];
          B.t(a, c, b);
          B.t(b, c, d);
        }
    }
    // the trail it leaves on stone: a thin, broken film behind it, paler where it has dried (on grass and earth one sees none)
    if (v && v.spur) {
      let i = 0;
      const x = z => Math.sin(z * 0.13) * 1.3 * rauf(-3, -16, z),
        breit = i => 0.34 + hash(i, 1, 8) * 0.1;
      for (let z = -2.6; z > -30; z -= 0.7, i++) {
        if (hash(i, 4, 4) > 0.8 - 0.35 * rauf(-12, -30, z)) continue;
        const c = mix(lin(0x8e918a), lin(0x74766f), hash(i, 2, 8)).map(q => q * (1 - 0.3 * rauf(-12, -30, z))),
          a = [
            [x(z) - breit(i), 0.03, z],
            [x(z) + breit(i), 0.03, z],
            [x(z - 0.7) + breit(i + 1), 0.03, z - 0.7],
            [x(z - 0.7) - breit(i + 1), 0.03, z - 0.7],
          ].map(p => B.v(p, c, [W('root')]));
        B.t(a[0], a[1], a[2]);
        B.t(a[0], a[2], a[3]);
      }
    }
    return { B, sk, len: 6, wid: 2.4, hgt: 3 };
  }
  function animSchnecke(A, dt, v, o) {
    const b = A.b,
      p = A.p;
    A.t += dt;
    p.rein += ((o.rein || 0) - p.rein) * (1 - Math.exp(-dt * 2.5));
    const r = p.rein,
      w = Math.sin(A.t * 0.8);
    b.vorn.rotation.y = Math.sin(A.t * 0.33) * 0.22 * (1 - r);
    b.vorn.rotation.x = Math.sin(A.t * 0.21) * 0.06;
    b.vorn.scale.setScalar(1 - 0.85 * r);
    b.fuehler.scale.set(1, (1 - 0.8 * r) * (0.9 + 0.1 * w), (1 - 0.8 * r) * (0.92 + 0.08 * w));
    b.fuss.scale.set(1 - 0.45 * r, 1, (1 - 0.6 * r) * (1 + 0.025 * Math.sin(A.t * 1.4)));
    b.haus.rotation.z = Math.sin(A.t * 0.7) * 0.035;
    b.haus.position.y = A.rest.haus.y - r * 0.004;
  }
  const HAUS = {
    // Roman snail (Helix pomatia): the shell 4 cm, cream with brown bands and growth lines
    schnecke: {
      k: 1.15,
      koerper: [0xb8ab92, 0x8c7e68],
      spitz: 1.5,
      haus({ th, t, i }) {
        const b = Math.sin(th),
          c = mix(
            lin(0xc8a878),
            lin(0x8a6238),
            sst(0.25, 0.45, b) * sst(0.8, 0.6, b) + 0.7 * sst(-0.5, -0.35, b) * sst(0, -0.15, b)
          ),
          w = 0.86 + 0.22 * hash(i, 3, 3);
        return mix(c, lin(0xe0d2b4), 0.25 * (1 - t)).map(q => q * w);
      },
    },
    // grove snail (Cepaea nemoralis): 2 cm, yellow or pink with dark bands and a brown lip
    baenderschnecke: {
      k: 0.6,
      koerper: [0x9c9078, 0x6c604c],
      spitz: 1.4,
      haus({ th, t, v }) {
        const b = Math.sin(th);
        if (t > 0.975) return lin(0x3a1e14);
        const band = [-0.55, -0.1, 0.35, 0.72].some(m => Math.abs(b - m) < 0.09);
        return band && !v.ohne ? lin(0x3e2416) : lin(v.rosa ? 0xc8806a : 0xd8b440);
      },
    },
  };

  // ==================== the bat ====================
  const BAT = {
    // common pipistrelle (Pipistrellus pipistrellus): 4.5 cm, 22 cm across
    fledermaus: { k: 1 },
  };
  function fleder() {
    const LB = [
      ['root', null, [0, 0, 0]],
      ['armL', 'root', [0.9, 0.4, 0.9]],
      ['armR', 'root', [-0.9, 0.4, 0.9]],
      ['hanL', 'armL', [4.6, 0.4, 1.6]],
      ['hanR', 'armR', [-4.6, 0.4, 1.6]],
    ];
    const sk = skel(LB),
      B = Builder(),
      W = (n, k) => w1(sk, n, k),
      f = lin(0x5a4030),
      h = lin(0x2a201c);
    rohr(
      B,
      [
        [0, 0, -2.4, 0.3],
        [0, 0, -1.4, 0.95],
        [0, 0.1, 0.2, 1.1],
        [0, 0.2, 1.5, 0.9],
        [0, 0.35, 2.4, 0.85],
        [0, 0.3, 3.1, 0.5],
        [0, 0.2, 3.5, 0.25],
      ],
      [W('root')],
      {
        sides: 14,
        sub: 3,
        coat: q => korn(q.z > 2.9 ? h : f, q, 0.2),
      }
    );
    for (const s of [1, -1]) {
      const z = s > 0 ? 'L' : 'R',
        a = [W('arm' + z)],
        m = [W('arm' + z, 0.5), W('han' + z, 0.5)],
        n = [W('han' + z)];
      rohr(
        B,
        [
          [s * 0.6, 0.95, 2.5, 0.4, 0.12],
          [s * 0.85, 1.6, 2.4, 0.26, 0.08],
          [s * 0.9, 2, 2.35, 0.05],
        ],
        [W('root')],
        { ref: 'z', sides: 8, coat: () => h }
      );
      const P0 = [s * 0.8, 0.4, 1.6],
        H = [s * 4.6, 0.4, 2.6],
        T1 = [s * 11, 0.3, 0.6],
        T2 = [s * 8.8, 0.2, -1.9],
        T3 = [s * 6, 0.2, -2.6],
        F = [s * 0.7, 0, -2.2],
        M = [s * 3.2, 0.1, -1.6];
      const c1 = lin(0x3a2c26),
        c2 = lin(0x4e3c34);
      const v2 = (p, w, c) => [p, w, c];
      const fl = (L, dn) => {
        const f1 = L.map(([p, w, c]) => B.v(p, c, w)),
          g1 = L.map(([p, w, c]) => B.v([p[0], p[1] - 0.04, p[2]], c, w));
        for (let i = 1; i < L.length - 1; i++) {
          B.t(f1[0], f1[i], f1[i + 1]);
          B.t(g1[0], g1[i + 1], g1[i]);
        }
      };
      fl([v2(H, m, c2), v2(P0, a, c1), v2(F, a, c1), v2(M, a, c1), v2(T3, n, c1)]);
      fl([
        v2(H, m, c2),
        v2(T3, n, c1),
        v2([s * 7.6, 0.2, -1.6], n, c1),
        v2(T2, n, c1),
        v2([s * 10, 0.2, -0.4], n, c1),
        v2(T1, n, c1),
      ]);
      const kn = (p, q, w) =>
        rohr(
          B,
          [
            [...p, 0.13],
            [...q, 0.06],
          ],
          w,
          { sides: 5, sub: 1, coat: () => f }
        );
      kn(P0, H, a);
      kn(H, T1, n);
      kn(H, T2, n);
      kn(H, T3, n);
    }
    return { B, sk, len: 6, wid: 3, hgt: 2 };
  }
  function animFleder(A, dt, v, o) {
    A.t += dt;
    A.ph = (A.ph + dt * 11) % 1;
    const w = Math.sin(TAU * A.ph),
      w2 = Math.sin(TAU * A.ph - 1.1);
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? 1 : -1;
      A.b['arm' + s].rotation.z = x * (0.15 + w * 0.75);
      A.b['han' + s].rotation.z = x * (w2 * 0.6 - 0.1);
      A.b['han' + s].rotation.y = x * Math.max(0, w2) * 0.5;
    }
    A.b.root.rotation.z = o.neig || 0;
  }

  // ---------- making one ----------
  const TAFEL = {};
  for (const k in FED) TAFEL[k] = [vogel, animVogel, FED[k]];
  for (const k in FELL) TAFEL[k] = [vierbein, animVier, FELL[k]];
  for (const k in HAUT) TAFEL[k] = [lurch, animLurch, HAUT[k]];
  for (const k in SCHLANK) TAFEL[k] = [schlank, animSchlank, SCHLANK[k]];
  for (const k in HAUS) TAFEL[k] = [schnecke, animSchnecke, HAUS[k]];
  TAFEL.fledermaus = [fleder, animFleder, BAT.fledermaus];
  const POSEN = [
    'flug',
    'pick',
    'nick',
    'kopf',
    'kipp',
    'dreh',
    'sitz',
    'lieg',
    'grab',
    'lausch',
    'kugel',
    'duck',
    'hoch',
    'sprung',
    'rein',
  ];
  function make(kind, variant = {}) {
    const E = TAFEL[kind];
    if (!E) throw new Error('no body for ' + kind);
    const [bauen, anim, P] = E,
      key = kind + ':' + JSON.stringify(variant),
      m = 0.01 * (P.k || 1);
    let G = S.built[key];
    if (!G) {
      G = S.built[key] = bauen(P, variant);
      G.geo = G.B.geo();
      G.geo.scale(m, m, m);
      G.geo.computeBoundingSphere();
      delete G.B;
    }
    const sk = G.sk,
      bones = sk.list.map(() => new THREE.Bone()),
      by = {};
    sk.list.forEach(([n, par, p], i) => {
      const b = bones[i],
        q = par ? sk.abs[par] : [0, 0, 0];
      b.name = n;
      by[n] = b;
      b.position.set((p[0] - q[0]) * m, (p[1] - q[1]) * m, (p[2] - q[2]) * m);
      if (par) bones[sk.idx[par]].add(b);
    });
    const mesh = new THREE.SkinnedMesh(G.geo, TKOERPER.mat);
    mesh.add(bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.frustumCulled = false; // (garten_tierchen.js switches the group off when it is out of sight)
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.noMerge = true;
    mesh.userData.shared = true;
    const g = new THREE.Group();
    g.add(mesh);
    g.name = 'tierchen ' + kind;
    g.userData.noMerge = true;
    S.n++;
    const A = {
      kind,
      variant,
      g,
      mesh,
      b: by,
      P,
      bau: G,
      p: Object.fromEntries(POSEN.map(n => [n, 0])),
      rest: Object.fromEntries(sk.list.map(([n]) => [n, by[n].position.clone()])),
      sw: [],
      zuf: Math.random(),
      ph: Math.random(),
      lp: 0,
      t: Math.random() * 20,
      hub: 0,
      len: G.len * m,
      wid: G.wid * m,
      hgt: G.hgt * m,
      tri: G.geo.index.count / 3,
      dispose() {
        g.removeFromParent();
        mesh.skeleton.dispose();
        S.n--;
      },
    };
    A.anim = (dt, v = 0, o = {}) => anim(A, dt, v, o);
    A.anim(0.001, 0, {});
    return A;
  }
  // geometry nobody needs any more (the last animal of the garden went): given back
  S.leeren = () => {
    if (S.n > 0) return;
    for (const k in S.built) S.built[k].geo.dispose();
    S.built = {};
  };
  S.make = make;
  S.arten = Object.keys(TAFEL);
  return S;
})();
window.GTKOERPER = GTKOERPER;
