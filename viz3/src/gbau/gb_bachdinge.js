// ===================== natur-bach: wild herbs, stepping stones, a plank bridge, a bench, lights … at the brook (BACHDINGE, pure) =====================
// The second half of the shelf „Am Bach“ (gb_mehr_bach.js gathers it and registers the types). As there: x runs along the brook (upstream), +y looks
// to the water; Z.y(a) is the place at the distance a from the brook's middle, heights are above the ground at a part's own foot (fuss), or above the
// water (wasser: true). What lights up in the evening says so in B.info.ufer.lampen: [{ x, y, z, wasser?, art: 'laterne' | 'kerze', k }] – halo,
// pool of light and its trail on the water: gbau/gb_bachlicht.js. Seats: B.info.ufer.sitze: [{ x, y, z (the eye), yaw, name }].
import { GBFORM } from './gb_form.js';
import { GBUFER } from './gb_bachufer.js';
import { BACHSPIEL } from './gb_bachspiel.js';
export const BACHDINGE = h => {
  const { familie, frei, geroell, VORN } = h,
    { rnd } = GBFORM,
    { mix } = GBUFER,
    U = GBUFER,
    PI = Math.PI,
    FLIESS = PI; // the water runs towards −x
  // ---------------------------------------------------------------- helpers ----------------------------------------------------------------
  // a stone with a level top: zTop its height above its foot (the ground there, or the water). One that stands high is broadest near the ground, as a
  // stone that carries something must be: without o.sz its height follows from zTop
  function flach(Z, x, y, zTop, r, k, o = {}) {
    const sz = o.sz || (zTop > 0.15 ? (zTop * 0.74) / (0.5 * r) : 0.62);
    Z.stein(
      x,
      y,
      r,
      Object.assign(
        {
          k,
          s: [1.08 + 0.3 * rnd(k, 1), 0.86 + 0.2 * rnd(k, 2)],
          sz,
          rot: rnd(k, 3) * PI,
          n: 10,
          hart: 12,
          platt: 1.25, // (cut lower than a boulder's top: level enough to stand on)
          kipp: [(rnd(k, 4) - 0.5) * 0.05, (rnd(k, 5) - 0.5) * 0.05],
          moos: 0.28 + 0.34 * rnd(k, 6),
          tief: 0.5,
          dz: zTop - r * sz * (o.platt != null ? 0.95 - 0.35 * o.platt - 0.02 : 0.5),
          unter: 0.26,
          det: r > 0.14 ? 2 : 1,
        },
        o
      )
    );
  }
  // plants in drifts over an outline, every zone (by the distance from the brook's middle) with its own kinds
  function bepflanze(Z, P, k, zonen, o = {}) {
    const G = o.G || [],
      S = o.S || [],
      eng = o.eng || 0.6,
      W = zonen.map(q =>
        GBFORM.gruppen(
          P,
          q[2].map(() => 1),
          k + q[0] * 70
        )
      );
    for (const [x, y, r] of GBFORM.streu(P, o.ab || 0.22, k + 3, o.rand ?? 0.04)) {
      const a = Z.a(y),
        i = zonen.findIndex(z => a >= z[0] && a < z[1]);
      if (i < 0) continue;
      const L = zonen[i][2],
        id = r > 0.9 ? L[Math.floor(rnd(Math.round(r * 1e5), k) * L.length)] : L[W[i](x, y)],
        A = U.pflanzen[id];
      if (!A) continue;
      const s = (0.8 + 0.4 * rnd(Math.round(r * 1e4), k)) * (o.gross || 1);
      if (!frei(S, x, y, Math.min(0.1, A.r * 0.4)) || !frei(G, x, y, A.r * s * eng)) continue;
      G.push([x, y, A.r * s * eng]);
      Z.pflanze(id, x, y, s, Math.round(r * 1e5) + k, id === 'gras' || id === 'segge' ? { hin: PI / 2 } : {});
    }
    return G;
  }
  // grass bowing towards the water along a line from (x0) to (x1) at the distance a
  function grasreihe(Z, x0, x1, a, k, o = {}) {
    const n = Math.max(1, Math.round((x1 - x0) / (o.ab || 0.24)));
    for (let i = 0; i < n; i++) {
      if (rnd(i, k + 1) < (o.luecke ?? 0.25)) continue;
      Z.pflanze(
        i % 7 === 3 ? 'segge' : i % 3 ? 'bueschel' : 'gras',
        mix(x0, x1, (i + 0.2 + 0.6 * rnd(i, k)) / n),
        Z.y(a + (rnd(i, k + 2) - 0.5) * (o.breit ?? 0.16)),
        (0.6 + 0.5 * rnd(i, k + 3)) * (i % 7 === 3 ? 0.7 : 1),
        k * 3 + i,
        { hin: a > 0 ? PI / 2 : -PI / 2 }
      );
    }
  }
  // a flake of foam lies flat on the water round its middle, turned any way (w), l × b, f: how white
  const flocke = (L, x, y, w, l, b, f, i) =>
    L.push([
      x - (Math.cos(w) * l) / 2,
      y - (Math.sin(w) * l) / 2,
      0.007 + (i % 5) * 0.0015,
      w,
      PI / 2,
      l,
      b,
      'schaum',
      f,
    ]);
  // foam behind a stone in the water: a few flakes that drift off along the flow, smaller and greyer
  const FLOCKEN = 5;
  const schaum = (L, x, y, r, k) => {
    for (let i = 0; i < FLOCKEN; i++) {
      const t = i / (FLOCKEN - 1);
      flocke(
        L,
        x - r * (0.75 + 2.1 * t),
        y + (rnd(k, i) - 0.5) * r * (1.7 - 0.5 * t),
        FLIESS + (rnd(k, i + 7) - 0.5) * 1.7,
        mix(0.16, 0.07, t) * (0.8 + 0.5 * rnd(k, i + 3)),
        mix(0.1, 0.045, t),
        mix(0.92, 0.66, t),
        i
      );
    }
  };
  // an iron lantern with a candle: hh high, b wide, standing at the height z0 above its foot (x, y); lampen: the list it joins
  function laterne(K, Z, lampen, x, y, z0, k, o = {}) {
    const hh = o.h || 0.32,
      b = hh * 0.52,
      rot = o.rot ?? rnd(k, 7) * 0.8 - 0.4,
      co = Math.cos(rot),
      si = Math.sin(rot),
      f = { fuss: o.fuss || [x, y], wasser: o.wasser },
      f0 = Object.assign({ ph: 0 }, f), // (a bar takes no phase by itself)
      P = (a, c, z) => [x + a * co - c * si, y + a * si + c * co, z0 + z],
      e = q => U.eckig(b * q, b * q, 0.006, 1),
      zd = hh * 0.66;
    const teil = (R, x2 = {}) =>
      Z.teil('u_metall', 'loft', [x, y, z0], b, Object.assign({ R, oben: true, rot }, f, x2));
    teil([
      { P: e(0.56), z: 0 },
      { P: e(0.56), z: 0.014 },
      { P: e(0.48), z: 0.018 },
    ]);
    for (const sa of [-1, 1])
      for (const sc of [-1, 1])
        K.stab(
          'u_metall',
          P(sa * b * 0.46, sc * b * 0.46, 0.012),
          P(sa * b * 0.46, sc * b * 0.46, zd),
          [0.009, 0.009],
          f0
        );
    for (const [a0, c0, a1, c1] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ])
      K.stab(
        'u_metall',
        P(a0 * b * 0.46, c0 * b * 0.46, zd * 0.5),
        P(a1 * b * 0.46, c1 * b * 0.46, zd * 0.5),
        [0.005, 0.005],
        f0
      );
    // the roof: a pyramid with a chimney, a ring to carry it by
    teil(
      [
        { P: e(0.58), z: zd - 0.004 },
        { P: e(0.6), z: zd + 0.008 },
        { P: e(0.2), z: hh * 0.86 },
        { P: e(0.2), z: hh * 0.91 },
        { P: e(0.26), z: hh * 0.92 },
        { P: e(0.06), z: hh * 0.97 },
      ],
      { unten: true }
    );
    const ring = [];
    for (let i = 0; i <= 10; i++) {
      const w = (i / 10) * 2 * PI,
        r = b * 0.2;
      ring.push([x + Math.sin(w) * r * co, y + Math.sin(w) * r * si, z0 + hh * 0.97 + r - Math.cos(w) * r, 0.003]);
    }
    Z.teil('u_metall', 'rohr', [x, y, z0], b * 0.2, Object.assign({ L: ring, n: 5, zu: false }, f));
    const kh = zd * (0.42 + 0.2 * rnd(k, 8));
    K.pipe('u_licht', 'z', [x, y, z0 + 0.016 + kh / 2], kh, b * 0.25, Object.assign({ seg: 12, cap: true }, f));
    lampen.push(Object.assign({ x, y, z: z0 + 0.03 + kh, art: 'laterne', k: hh / 0.32 }, f));
    K.fl('Garten', 'Laterne aus Eisen mit Kerze', 1, 'Stück');
  }
  // a candle in a glass, milky
  function windlicht(K, lampen, x, y, z0, k, o = {}) {
    const f = { fuss: o.fuss || [x, y], wasser: o.wasser },
      hh = 0.085 + 0.03 * rnd(k, 9),
      r = 0.036 + 0.01 * rnd(k, 10);
    K.pipe('u_licht', 'z', [x, y, z0 + hh / 2], hh, r * 1.12, Object.assign({ r2: r, seg: 12, cap: true }, f));
    lampen.push(Object.assign({ x, y, z: z0 + hh * 0.7, art: 'kerze', k: 0.8 + 0.4 * rnd(k, 11) }, f));
    K.fl('Garten', 'Windlicht im Glas', 1, 'Stück');
  }
  // a slab with a grown edge: its outline (half length l, half width b), wavy on its long sides
  function brettform(l, b, k, o = {}) {
    const n = o.n || 11,
      P = [],
      w = o.wellig ?? 0.14,
      ende = i => i === 0 || i === n,
      x = (i, j) => mix(-l, l, i / n) + (ende(i) ? (rnd(k + i, j) - 0.5) * 0.04 : 0);
    for (let i = 0; i <= n; i++) {
      const q = x(i, 1);
      P.push([q, -b * (1 + w * GBFORM.welle(q * 4 + 3, k) - (ende(i) ? 0.08 : 0))]);
    }
    for (let i = n; i >= 0; i--) {
      const q = x(i, 2);
      P.push([q, b * (1 + w * GBFORM.welle(q * 4 + 9, k + 5) - (ende(i) ? 0.08 : 0))]);
    }
    return P;
  }
  // an outline drawn in by e all round (its long sides and its two ends)
  const kleiner = (P, e) => {
    const l = Math.max(...P.map(q => Math.abs(q[0]))),
      b = Math.max(...P.map(q => Math.abs(q[1])));
    return P.map(q => [q[0] * (1 - e / l), q[1] * (1 - e / b)]);
  };
  // a board or a slab lying on something: P its outline, from c's height up by hh, a little round at its edges; m: its wood
  function brett(Z, m, c, P, hh, f, o = {}) {
    Z.teil(
      m,
      'loft',
      c,
      Math.max(...P.map(q => Math.abs(q[0]))),
      Object.assign(
        {
          R: [
            { P: kleiner(P, 0.008), z: 0, f: 0.6 },
            { P, z: hh * 0.25 },
            { P, z: hh * 0.78 },
            { P: kleiner(P, 0.006), z: hh },
          ],
          oben: true,
          unten: !!o.unten,
          laengs: o.laengs ?? 1,
          rot: o.rot || 0,
          k: o.k || 1,
        },
        f
      )
    );
  }
  // a branch's points for rohr: from A to E, bent by b (m) sideways and by hoch (m) upwards in the middle, r0 → r1 thick
  function ast(A, E, r0, r1, k, o = {}) {
    const n = o.n || 7,
      L = [],
      d = [E[0] - A[0], E[1] - A[1], E[2] - A[2]],
      l = Math.hypot(d[0], d[1]) || 1,
      s = [-d[1] / l, d[0] / l];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = Math.sin(PI * t),
        b = (o.b || 0) * w + 0.012 * GBFORM.welle(t * 9, k) * w;
      L.push([
        A[0] + d[0] * t + s[0] * b,
        A[1] + d[1] * t + s[1] * b,
        A[2] + d[2] * t + (o.hoch || 0) * w + 0.008 * GBFORM.welle(t * 11 + 4, k + 3) * w,
        mix(r0, r1, t),
      ]);
    }
    return L;
  }
  const rohr = (Z, m, L, f, o = {}) =>
    Z.teil(m, 'rohr', [L[0][0], L[0][1], L[0][2]], 0.1, Object.assign({ L, n: 7, rau: 0.07 }, f, o));
  // ---------------------------------------------------------------- wild herbs ----------------------------------------------------------------
  function wild(K, T, o, B) {
    const Z = U.kit(K, o, VORN),
      schatten = o.licht === 'schatten',
      k = Math.round(o.w * 10) + Math.round(o.d * 100) + (schatten ? 31 : 0),
      hw = o.w / 2,
      P = GBFORM.kurve(GBFORM.rund(o.w * 0.98, o.d * 0.97, k, { wellig: 0.2 }), true, 0.28),
      S = [];
    // two or three groups of brook stones at the water's edge, never in a row
    const n = Math.max(1, Math.round(o.w / 1.9));
    for (let i = 0; i < n; i++)
      S.push(
        ...familie(
          Z,
          -hw * 0.8 + ((i + 0.3 + 0.4 * rnd(i, k + 5)) * o.w * 0.8) / n + 0.1,
          Z.y(0.74 + 0.2 * rnd(i, k + 6)),
          0.17 + 0.08 * rnd(i, k + 7),
          k + i * 23,
          { stein: 'grau', hart: 5, moos: 0.66, hin: PI / 2 }
        )
      );
    // each where it grows by itself: with its feet in the water, on the wet edge, on the bank, up in the meadow
    const G = bepflanze(
      Z,
      P,
      k,
      schatten
        ? [
            [0.43, 0.74, ['bachbunge', 'dotterblume', 'wasserminze']],
            [0.74, 1.3, ['segge', 'vergissmeinnicht', 'farn', 'dotterblume']],
            [1.3, 9, ['farn', 'funkie', 'segge', 'maedesuess', 'farn']],
          ]
        : [
            [0.43, 0.72, ['bachbunge', 'wasserminze', 'dotterblume', 'wasseriris']],
            [0.72, 1.2, ['vergissmeinnicht', 'dotterblume', 'weiderich', 'wasserminze', 'segge']],
            [1.2, 9, ['maedesuess', 'weiderich', 'minze', 'lichtnelke', 'maedesuess', 'segge']],
          ],
      { S, ab: 0.2, eng: 0.62 }
    );
    // grass between and round it: it grows out of the meadow, no edge is seen
    for (const [x, y, r] of GBFORM.streu(P, 0.24, k + 40)) {
      if (r < 0.2 || !frei(G, x, y, 0.01) || Z.a(y) < 0.52) continue;
      Z.pflanze(r > 0.8 ? 'gras' : 'bueschel', x, y, 0.5 + 0.5 * r, Math.round(r * 1e4) + k, { hin: PI / 2 });
    }
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i];
      if (Z.a(y) < 0.55 || rnd(i, k + 13) > 0.7) continue;
      Z.pflanze(i % 4 ? 'bueschel' : 'gras', x * 1.02, y * 1.02, 0.6 + 0.5 * rnd(i, k + 14), k + i * 3, {
        hin: PI / 2,
      });
    }
    Z.kiesel(geroell(P, Z, Math.round(o.w * 9), k + 10, { steine: S, unten: 1.6 }), {
      toene: ['grau', 'porphyr', 'kalk'],
    });
    K.fl('Garten', 'Uferstein Findlinge', Z.zahl.kg / 1000, 't');
    Z.liste();
    B.drape = true;
    B.bareForm = P.map(q => [q[0] * 0.95, q[1] * 0.95]);
    B.top = 1.2;
    B.info = { ufer: { arten: Object.keys(Z.zahl.pflanzen).length, stauden: G.length } };
  }
  // ---------------------------------------------------------------- stepping stones ----------------------------------------------------------------
  function tritte(K, T, o, B) {
    const Z = U.kit(K, o, -o.d / 2),
      k = Math.round(o.d * 10) + { kalk: 0, sand: 7, grau: 13 }[o.stein],
      M = U.mass(),
      g0 = U.prof(0),
      L = o.d - 0.44,
      n = Math.max(6, Math.round(L / 0.6)),
      st = L / n,
      S = [],
      foam = [],
      lampen = [];
    for (let i = 0; i <= n; i++) {
      const a = L / 2 - i * st,
        x = 0.17 * Math.sin(i * 1.7 + k) + (rnd(i, k) - 0.5) * 0.07,
        nass = U.prof(a) < M.WZ + 0.03,
        oben = Math.abs(a) > M.WT - 0.3,
        zt = nass ? 0.085 : oben ? 0.02 : 0.055,
        r = (nass ? 0.235 : 0.215) * (0.94 + 0.14 * rnd(i, k + 1));
      flach(Z, x, Z.y(a), zt, r, k + i * 7, {
        wasser: nass,
        sz: nass ? 0.95 : 0.55,
        unter: nass ? 0.3 : 0.12,
        ton: U.ton(o.stein, k + i),
        hart: o.stein === 'grau' ? 8 : 13,
        moos: nass ? 0.3 : 0.5,
        s: [1.12 + 0.2 * rnd(i, k + 2), 0.92 + 0.12 * rnd(i, k + 3)],
        rot: (rnd(i, k + 4) - 0.5) * 0.8,
      });
      S.push([x, Z.y(a), r * 1.1]);
      const z = (nass ? M.WZ : U.prof(a)) + zt - g0;
      K.walk(x - r * 0.95, x + r * 0.95, Z.y(a) - r * 0.85, Z.y(a) + r * 0.85, z);
      if (nass) schaum(foam, x, Z.y(a), r, k + i);
    }
    K.fl('Garten', 'Trittplatten Naturstein, dick', n + 1, 'Stück');
    if (foam.length) Z.teil('u_gruen', 'karten', [0, 0, 0], 0.6, { L: foam, wasser: true });
    // small stones lean on them, brooklime and grass close in from both sides
    const kl = [];
    for (const sg of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = sg * (0.3 + 0.36 * rnd(i, k + 20 + sg)),
          a = (rnd(i, k + 22 + sg) < 0.5 ? -1 : 1) * (0.4 + 0.5 * rnd(i, k + 24 + sg)),
          r = 0.045 + 0.07 * Math.pow(rnd(i, k + 26 + sg), 2);
        if (!frei(S, x, Z.y(a), r * 0.6)) continue;
        S.push([x, Z.y(a), r]);
        Z.stein(x, Z.y(a), r, {
          k: k + i * 5 + sg * 90,
          hart: 5,
          moos: 0.45,
          ton: U.ton('grau', k + i),
          rot: rnd(i, k + 27) * 3,
        });
      }
    for (let i = 0; i < 46; i++) {
      const x = (rnd(i, k + 30) - 0.5) * o.w * 0.95,
        a = (rnd(i, k + 31) < 0.5 ? -1 : 1) * (0.44 + 0.36 * rnd(i, k + 32)),
        r = 0.016 + 0.024 * rnd(i, k + 33);
      if (frei(S, x, Z.y(a), r * 0.4)) kl.push([x, Z.y(a), r, k * 7 + i]);
    }
    Z.kiesel(kl);
    for (const [id, x, a, s] of [
      ['bachbunge', -0.52, 0.56, 0.75],
      ['dotterblume', 0.56, 0.68, 0.85],
      ['segge', 0.62, -0.74, 0.7],
      ['wasserminze', -0.58, -0.6, 0.8],
      ['vergissmeinnicht', 0.5, 1.05, 0.9],
      ['farn', -0.6, 1.35, 0.7],
      ['farn', 0.62, -1.4, 0.75],
    ])
      Z.pflanze(id, x * Math.min(1.3, o.w / 1.4), Z.y(a), s, k + Math.round(x * 100) + 200);
    for (const sg of [-1, 1])
      for (let i = 0; i < 8; i++)
        Z.pflanze(
          'gras',
          (i % 2 ? 1 : -1) * (0.34 + 0.2 * rnd(i, k + 40 + sg)),
          Z.y(sg * (0.95 + i * 0.2)),
          0.5 + 0.35 * rnd(i, k + 42 + sg),
          k + i * 9 + sg * 300 + 400,
          { hin: sg > 0 ? PI / 2 : -PI / 2 }
        );
    if (o.abend === 'kerzen')
      for (const [x, a, i] of [
        [0.52, 1.16, 0],
        [-0.5, -1.02, 1],
      ]) {
        flach(Z, x, Z.y(a), 0.08, 0.1, k + 60 + i, { ton: U.ton(o.stein, k + 9), sz: 0.8 });
        windlicht(K, lampen, x, Z.y(a), 0.078, k + i);
      }
    Z.liste();
    B.drape = true;
    B.bareForm = GBFORM.kurve(GBFORM.rund(o.w * 0.8, o.d * 0.96, k, { wellig: 0.1 }), true, 0.3);
    B.top = 0.4;
    // (frei: round what stands there the long grass of the bank keeps clear – circles [x, y, r])
    B.info = {
      ufer: { tritte: n + 1, nass: foam.length / FLOCKEN, lampen, frei: S.concat(lampen.map(q => [q.x, q.y, 0.12])) },
    };
  }
  // ---------------------------------------------------------------- the plank bridge ----------------------------------------------------------------
  function bruecke(K, T, o, B) {
    const Z = U.kit(K, o, -o.d / 2),
      M = U.mass(),
      hd = o.d / 2,
      hw = o.w / 2,
      k = Math.round(o.w * 10) + Math.round(o.d * 100),
      g0 = U.prof(0),
      wiese = { fuss: [0, Z.y(M.WT + 0.8)] }, // heights above the meadow
      lampen = [],
      zB = Math.min(-0.02, U.prof(hd - 0.2) + 0.05), // the beams' underside
      R = 0.085,
      buckel = 0.022 * o.d,
      zBalken = y => zB + 2 * R + buckel * (1 - Math.pow(y / hd, 2)); // … and where the planks lie on them
    // two flat stones at each bank, half in the ground, the beams on them
    for (const sy of [-1, 1])
      for (const sx of [-1, 1]) {
        const y = sy * (hd - 0.2);
        flach(Z, sx * (hw - 0.16), y, zB - U.prof(Z.a(y)) + 0.006, 0.21, k + sy * 3 + sx + 10, {
          sz: 0.7,
          ton: U.ton(o.stein, k + sx + 1),
          moos: 0.45,
          unter: 0.2,
        });
      }
    K.fl('Garten', 'Uferstein Findlinge', 0.32, 't');
    // two trunks, a little bent – laid with the bow upwards
    for (const sx of [-1, 1]) {
      const L = [];
      for (let i = 0; i <= 10; i++) {
        const y = mix(-hd + 0.03, hd - 0.03, i / 10);
        L.push([
          sx * (hw - 0.17) + 0.015 * GBFORM.welle(y * 1.4, k + sx + 1),
          y,
          zBalken(y) - R,
          R * (1 - 0.1 * (i / 10)) * (1 + 0.02 * GBFORM.welle(y * 5, k + sx + 7)),
        ]);
      }
      Z.teil('u_holz2', 'rohr', [0, 0, 0], hd, Object.assign({ L, n: 10, rau: 0.03, k: k + sx }, wiese));
    }
    K.holz('Garten', 'Rundholz Lärche, geschält', [17, 17], o.d, 2);
    // the planks: each a little longer, broader, turned, finger-wide gaps
    const ab = 0.147,
      n = Math.floor((o.d - 0.06) / ab),
      y0 = -((n - 1) * ab) / 2;
    for (let i = 0; i < n; i++) {
      const y = y0 + i * ab + (rnd(i, k + 1) - 0.5) * 0.008,
        l = hw + (rnd(i, k + 2) - 0.35) * 0.05,
        b = ab / 2 - 0.006 - 0.004 * rnd(i, k + 3);
      brett(
        Z,
        rnd(i, k + 4) < 0.36 ? 'u_holz2' : 'u_holz',
        [(rnd(i, k + 5) - 0.5) * 0.045, y, zBalken(y) - 0.002],
        brettform(l, b, k + i, { n: 5, wellig: 0.05 }),
        0.042,
        wiese,
        { rot: (rnd(i, k + 6) - 0.5) * 0.035, k: k + i * 3 }
      );
    }
    K.holz('Garten', 'Bohlen Lärche oder Eiche, unbehandelt', [14, 4], o.w, n);
    K.fl('Garten', 'Holzbauschrauben Edelstahl 6 × 100', n * 4, 'Stück');
    for (let i = 0; i < 6; i++) {
      const a = mix(-hd, hd, i / 6),
        b = mix(-hd, hd, (i + 1) / 6);
      K.walk(-hw, hw, a, b, zBalken((a + b) / 2) + 0.04 - g0);
    }
    // a step at each end
    for (const sy of [-1, 1]) {
      const y = sy * (hd + 0.2);
      flach(Z, 0.04 * sy, y, 0.075, 0.27, k + 40 + sy, {
        sz: 0.42,
        s: [1.35, 0.85],
        rot: 0.1 * sy,
        ton: U.ton(o.stein, k + 4),
        unter: 0.1,
      });
      K.walk(-0.32, 0.32, y - 0.2, y + 0.2, U.prof(y) + 0.075 - g0);
    }
    K.fl('Garten', 'Trittplatten Naturstein, dick', 2, 'Stück');
    // a handrail of peeled branches on one side
    if (o.gelaender === 'ast') {
      const x = hw - 0.05,
        ze = 0.92;
      for (const y of [-hd + 0.28, 0.02, hd - 0.28]) {
        const z0 = zBalken(y),
          j = Math.round(y * 10) + 40;
        rohr(
          Z,
          'u_holz2',
          ast([x, y, z0 - 0.14], [x + 0.035 + 0.03 * rnd(j, k), y + 0.02, z0 + ze + 0.05], 0.034, 0.027, k + j, {
            n: 5,
            b: 0.02,
          }),
          wiese,
          { n: 8 }
        );
      }
      const L = [];
      for (let i = 0; i <= 12; i++) {
        const y = mix(-hd + 0.08, hd - 0.05, i / 12);
        L.push([
          x + 0.045 + 0.02 * GBFORM.welle(y * 1.7, k + 9),
          y,
          zBalken(y) + ze + 0.025 * GBFORM.welle(y * 1.3 + 2, k + 5),
          mix(0.034, 0.024, i / 12),
        ]);
      }
      rohr(Z, 'u_holz', L, wiese, { n: 8 });
      rohr(
        Z,
        'u_holz',
        L.map(q => [q[0] - 0.004, q[1], q[2] - 0.44 + 0.02 * Math.sin(q[1] * 2.1), q[3] * 0.8]),
        wiese,
        { n: 7 }
      );
      K.col(hw - 0.05, hw + 0.05, -hd + 0.2, hd - 0.2, zB - g0, zB + 1.1 - g0);
      K.holz('Garten', 'Handlauf und Pfosten aus Ästen, entrindet', [6, 6], 1.2, 5);
    }
    // ferns, sedge and grass at the four corners, moss-grown stones at the water
    let i = 0;
    for (const sy of [-1, 1])
      for (const sx of [-1, 1]) {
        const art = ['farn', 'segge', 'dotterblume', 'farn'][i],
          sa = -sy; // this end lies on the side a > 0 (the garden's) for sy < 0
        Z.pflanze(
          art,
          sx * (hw + 0.2),
          Z.y(sa * (art === 'dotterblume' ? 0.72 : 1.3 + 0.2 * rnd(i, k))),
          0.8,
          k + i * 11
        );
        for (let j = 0; j < 5; j++)
          Z.pflanze(
            'gras',
            sx * (hw + 0.02 + 0.2 * rnd(j, k + i)),
            Z.y(sa * (1.05 + 0.24 * j)),
            0.5 + 0.4 * rnd(j, k + i + 3),
            k + i * 40 + j,
            { hin: sa > 0 ? PI / 2 : -PI / 2 }
          );
        Z.stein(sx * hw * 0.6, Z.y(sa * (0.6 + 0.12 * rnd(i, k + 8))), 0.11 + 0.05 * rnd(i, k + 9), {
          k: k + i * 3,
          hart: 5,
          moos: 0.6,
          ton: U.ton('grau', k + i),
        });
        i++;
      }
    if (o.abend === 'kerzen')
      for (const sg of [-1, 1]) {
        const x = sg * (hw + 0.24),
          y = sg * (hd + 0.1);
        flach(Z, x, y, 0.1, 0.13, k + 70 + sg, { sz: 0.9, ton: U.ton(o.stein, k + 6) });
        laterne(K, Z, lampen, x, y, 0.098, k + sg + 5, { h: 0.27 });
      }
    Z.liste();
    B.drape = true;
    B.bareForm = GBFORM.kurve(GBFORM.rund(o.w * 0.9, o.d * 0.98, k, { wellig: 0.06 }), true, 0.3);
    B.top = o.gelaender === 'ast' ? 1.1 : 0.4;
    const F = lampen.map(q => [q.x, q.y, 0.15]);
    for (let y = -hd; y <= hd + 0.01; y += 0.35) F.push([0, y, hw + 0.04]);
    B.info = { ufer: { bohlen: n, hoehe: Math.round((zB - M.WZ) * 100) / 100, lampen, frei: F } };
  }
  // ---------------------------------------------------------------- the bench at the water ----------------------------------------------------------------
  const BANK_VORN = 1.1;
  function bank(K, T, o, B) {
    const Z = U.kit(K, o, BANK_VORN),
      k = Math.round(o.w * 10) + { kalk: 0, sand: 7, grau: 13 }[o.stein],
      hw = o.w / 2,
      l = Math.min(1.05, hw - 0.5), // half the seat's length
      by = Z.y(2.82),
      gr = { fuss: [0, by] },
      lampen = [],
      S = [];
    // fine gravel, swept thin towards the grass
    const P = GBFORM.kurve(GBFORM.rund(o.w * 0.9, 1.7, k, { wellig: 0.16 }), true, 0.26).map(q => [
        q[0],
        q[1] + Z.y(2.62),
      ]),
      R = [];
    Z.boden('u_kies', P, { q: 0.32, saum: 0.2, hoch: 0.018 });
    for (let i = 0; i < P.length; i++)
      if (rnd(i, k + 11) < 0.75) R.push([P[i][0] * 0.99, P[i][1], 0.16 + 0.09 * rnd(i, k + 12), k + i]);
    Z.saum(R);
    K.fl('Garten', 'Kies 8/32 gewaschen, 5 cm', GBFORM.inhalt(P));
    // two hewn blocks carry the slab
    for (const sx of [-1, 1]) {
      flach(Z, sx * l * 0.66, by, 0.392, 0.225, k + sx + 3, {
        fuss: [0, by],
        s: [0.78, 0.92],
        hart: 13,
        n: 8,
        rot: 0.12 * sx,
        ton: U.ton(o.stein, k + 2),
        moos: 0.4,
        unter: 0.1,
      });
      S.push([sx * l * 0.66, by, 0.24]);
    }
    K.fl('Garten', 'Uferstein Findlinge', 0.22, 't');
    // the slab: grown edges, a hand thick, grey from the weather
    brett(Z, 'u_holz', [0, by, 0.386], brettform(l, 0.205, k, { n: 14, wellig: 0.11 }), 0.07, gr, { unten: true, k });
    K.holz('Garten', 'Bohle mit Baumkante (Eiche oder Lärche)', [42, 7], l * 2, 1);
    if (o.lehne === 'mit') {
      for (const sx of [-1, 1])
        rohr(
          Z,
          'u_holz2',
          ast([sx * l * 0.72, by - 0.17, 0.3], [sx * l * 0.75, by - 0.33, 0.93], 0.032, 0.026, k + sx + 1, { n: 4 }),
          gr,
          { n: 8 }
        );
      for (const [z, y, ll, i] of [
        [0.64, -0.205, 0.95, 0],
        [0.84, -0.265, 0.88, 1],
      ]) {
        const L = [];
        for (let j = 0; j <= 10; j++) {
          const x = mix(-l * ll, l * ll, j / 10) + 0.03 * (i ? 1 : -1);
          L.push([
            x,
            by + y + 0.006 * GBFORM.welle(x * 3, k + i),
            z + 0.012 * GBFORM.welle(x * 2 + i, k + 4),
            0.02,
            (0.074 + 0.01 * GBFORM.welle(x * 4, k + i + 6)) * (j === 0 || j === 10 ? 0.86 : 1),
          ]);
        }
        Z.teil('u_holz', 'rohr', [0, by, 0], l, Object.assign({ L, n: 10, rau: 0.02, k: k + i }, gr));
      }
      K.holz('Garten', 'Schwarten für die Lehne', [15, 4], l * 1.9, 2);
      K.holz('Garten', 'Pfosten aus Ästen, entrindet', [6, 6], 1, 2);
    }
    // a stone to sit on, nearer to the water
    const sx0 = -hw * 0.5,
      sy0 = Z.y(1.62);
    flach(Z, sx0, sy0, 0.36, 0.33, k + 21, {
      s: [1.16, 0.92],
      hart: 8,
      ton: U.ton(o.stein, k + 7),
      moos: 0.46,
      unter: 0.14,
    });
    S.push([sx0, sy0, 0.4]);
    S.push(...familie(Z, sx0 + 0.55, Z.y(1.42), 0.13, k + 31, { stein: o.stein, moos: 0.8, hin: 0.2 }));
    K.fl('Garten', 'Sitzstein, oben eben', 1, 'Stück');
    // slabs for the feet between bench and bank
    for (const [x, a, r, i] of [
      [0.1, 2.32, 0.24, 1],
      [0.62, 2.12, 0.2, 2],
      [-0.42, 2.2, 0.19, 3],
    ]) {
      flach(Z, x, Z.y(a), 0.022, r, k + i * 17 + 60, {
        sz: 0.3,
        s: [1.3, 0.95],
        ton: U.ton(o.stein, k + i * 5),
        moos: 0.35,
        unter: 0.05,
      });
      S.push([x, Z.y(a), r]);
    }
    // a willow basket with a rolled blanket, a cushion on the slab
    const kx = -l - 0.34,
      ky = by - 0.02,
      kf = { fuss: [kx, ky] };
    const korb = (R2, x2) => Z.teil('u_gruen', 'korb', [kx, ky, 0.012], 0.2, Object.assign({ R: R2, n: 16 }, kf, x2));
    korb(
      [
        [0.14, 0],
        [0.172, 0.07],
        [0.19, 0.15],
        [0.186, 0.225],
      ],
      { je: 8, innen: true }
    );
    korb(
      [
        [0.198, 0.212],
        [0.204, 0.226],
        [0.198, 0.24],
        [0.182, 0.236],
      ],
      { je: 16, t: [0.86, 0.84, 0.8] }
    );
    const buegel = [];
    for (let i = 0; i <= 12; i++) {
      const w = PI * (i / 12);
      buegel.push([kx + 0.185 * Math.cos(w), ky, 0.2 + 0.24 * Math.sin(w), 0.0085]);
    }
    rohr(Z, 'u_holz2', buegel, kf, { n: 6, rau: 0.1, zu: false });
    Z.teil(
      'u_gruen',
      'kissen',
      [kx - 0.01, ky, 0.16],
      0.15,
      Object.assign({ b: 0.27, l: 0.27, h: 0.12, je: [3, 3], t: [1.35, 0.42, 0.36], rot: 0.5 }, kf)
    );
    Z.teil(
      'u_gruen',
      'kissen',
      [l * 0.5, by - 0.01, 0.45],
      0.22,
      Object.assign({ b: 0.42, l: 0.36, h: 0.075, je: [5, 4], t: [0.62, 0.86, 1.28], rot: 0.12 }, gr)
    );
    K.fl('Garten', 'Weidenkorb mit Wolldecke, Sitzkissen', 1, 'Satz');
    // the evening: a lantern on its stone, a glass on the seat stone
    if (o.abend === 'kerzen') {
      const lx = l + 0.33,
        ly = by + 0.1;
      flach(Z, lx, ly, 0.17, 0.16, k + 80, { ton: U.ton(o.stein, k + 8) });
      S.push([lx, ly, 0.17]);
      laterne(K, Z, lampen, lx, ly, 0.166, k + 5, { h: 0.36 });
      windlicht(K, lampen, sx0 - 0.17, sy0 + 0.06, 0.352, k + 6, { fuss: [sx0, sy0] });
    }
    // green round it: high behind, low at the feet
    const G = [];
    [
      ['lavendel', -hw * 0.72, 3.42, 1.0],
      ['fetthenne', -hw * 0.42, 3.5, 1.0],
      ['lavendel', hw * 0.46, 3.52, 0.95],
      ['fetthenne', hw * 0.78, 3.3, 0.9],
      ['maedesuess', hw * 0.1, 3.62, 0.85],
      ['lichtnelke', -hw * 0.12, 3.55, 1.0],
      ['farn', -hw * 0.86, 1.62, 0.85],
      ['thymian', 0.36, 2.44, 0.8],
      ['thymian', -0.18, 2.02, 0.75],
      ['nelke', 0.92, 2.38, 0.9],
      ['glockenblume', -0.76, 2.3, 0.85],
      ['segge', hw * 0.7, 1.45, 0.75],
      ['vergissmeinnicht', hw * 0.42, 1.32, 1.0],
      ['dotterblume', hw * 0.1, 1.16, 0.85],
    ].forEach(([id, x, a, s], j) => {
      const y = Z.y(a),
        r = U.pflanzen[id].r * s;
      if (!frei(S, x, y, r * 0.45)) return;
      G.push([x, y, r * 0.6]);
      Z.pflanze(id, x, y, s, k * 7 + j * 13);
    });
    const ng = Math.round(o.w * 10);
    for (let i = 0; i < ng; i++) {
      const w = (i / ng) * 2 * PI,
        x = Math.cos(w) * hw * 0.93,
        y = Z.y(2.5) + Math.sin(w) * 1.18;
      if (rnd(i, k + 50) < 0.24 || !frei(S, x, y, 0.05) || !frei(G, x, y, 0.02)) continue;
      Z.pflanze(i % 3 ? 'bueschel' : 'gras', x, y, 0.55 + 0.45 * rnd(i, k + 51), k + i * 5, { hin: PI / 2 });
    }
    Z.liste();
    K.col(-l, l, by - 0.2, by + 0.2, 0, 0.45);
    B.drape = true;
    // (the reeds make room behind it too: nobody leaves them standing through the back of a bench)
    B.bareForm = GBFORM.kurve(GBFORM.rund(o.w * 1.14, o.d * 1.3, k + 2, { wellig: 0.08 }), true, 0.3).map(q => [
      q[0],
      q[1] - 0.34,
    ]);
    B.top = 1;
    B.info = {
      ufer: {
        lampen,
        umriss: GBFORM.kurve(GBFORM.rund(o.w * 0.97, o.d * 0.97, k + 2, { wellig: 0.08 }), true, 0.3), // (so far the long grass comes)
        sitze: [
          { x: -l * 0.42, y: by, z: 1.14, yaw: 0, name: 'Bank am Wasser' },
          { x: l * 0.42, y: by, z: 1.14, yaw: 0, name: 'Bank am Wasser' },
          { x: sx0, y: sy0, z: 0.98, yaw: 0, name: 'Sitzstein' },
        ],
      },
    };
  }
  // ---------------------------------------------------------------- lights at the water ----------------------------------------------------------------
  const LICHT_AB = 0.45; // its middle lies this far on the garden's side
  function lichter(K, T, o, B) {
    const Z = U.kit(K, o, LICHT_AB - o.d / 2),
      k = Math.round(o.w * 10) + { kalk: 0, sand: 7, grau: 13 }[o.stein],
      hw = o.w / 2,
      lampen = [],
      S = [],
      foam = [];
    const auf = (x, a, r, zt, nass, i) => {
      flach(Z, x, Z.y(a), zt, r, k + i * 7, {
        wasser: nass,
        sz: nass ? 1.0 : 0.85,
        unter: nass ? 0.3 : 0.14,
        ton: U.ton(o.stein, k + i * 3),
        moos: 0.4,
      });
      S.push([x, Z.y(a), r * 1.1]);
      if (nass) schaum(foam, x, Z.y(a), r * 0.8, k + i);
      return [x, Z.y(a), zt - 0.004];
    };
    const n = Math.max(2, Math.round(o.w / 1.05));
    for (let i = 0; i < n; i++) {
      const x = -hw * 0.9 + ((i + 0.28 + 0.44 * rnd(i, k + 1)) * o.w * 0.9) / n;
      if (i % 3 === 1) {
        // an iron lantern on this bank
        const q = auf(x, 1.12 + 0.24 * rnd(i, k + 2), 0.17, 0.12, false, i);
        laterne(K, Z, lampen, ...q, k + i, { h: 0.3 + 0.08 * rnd(i, k + 3) });
      } else if (i % 3 === 0) {
        // two glasses on stones in the shallow water, one a little higher
        const q = auf(x, i % 2 ? 0.36 : -0.34, 0.14, 0.07, true, i);
        windlicht(K, lampen, ...q, k + i, { wasser: true });
        const p = auf(x + 0.42, 0.74 + 0.12 * rnd(i, k + 4), 0.12, 0.07, false, i + 40);
        windlicht(K, lampen, ...p, k + i + 40);
      } else {
        // … and on the far edge: they stand in the water twice
        const q = auf(x, -0.78 - 0.14 * rnd(i, k + 5), 0.14, 0.09, false, i);
        windlicht(K, lampen, ...q, k + i);
        const p = auf(x - 0.34, -1.06, 0.12, 0.08, false, i + 40);
        windlicht(K, lampen, ...p, k + i + 40);
      }
    }
    // the shepherd's hook: a forged bow that hangs its lantern out over the water
    const hx = hw * (rnd(1, k) < 0.5 ? -0.62 : 0.62),
      hy = Z.y(1.5),
      hf = { fuss: [hx, hy] },
      zH = 1.28,
      L = [];
    for (let i = 0; i <= 6; i++) L.push([hx, hy, -0.05 + (zH + 0.05) * (i / 6), 0.0085]);
    for (let i = 1; i <= 10; i++) {
      const w = (i / 10) * PI * 1.12;
      L.push([hx, hy + 0.2 * (1 - Math.cos(w)), zH + 0.2 * Math.sin(w), 0.008]);
    }
    rohr(Z, 'u_metall', L, hf, { n: 7, rau: 0 });
    const e = L[L.length - 1];
    laterne(K, Z, lampen, e[0], e[1], e[2] - 0.32, k + 77, { h: 0.27, fuss: hf.fuss });
    K.fl('Garten', 'Schäferhaken geschmiedet, 1,5 m', 1, 'Stück');
    K.col(hx - 0.04, hx + 0.04, hy - 0.04, hy + 0.04, 0, 1.4);
    if (foam.length) Z.teil('u_gruen', 'karten', [0, 0, 0], 0.6, { L: foam, wasser: true });
    // small stones, low green at their feet
    const kl = [];
    for (let i = 0; i < Math.round(o.w * 16); i++) {
      const x = (rnd(i, k + 20) - 0.5) * o.w * 0.94,
        a = (rnd(i, k + 21) < 0.4 ? -1 : 1) * (0.45 + 0.42 * rnd(i, k + 22)),
        r = i % 8 ? 0.016 + 0.024 * rnd(i, k + 23) : 0.05 + 0.035 * rnd(i, k + 23);
      if (frei(S, x, Z.y(a), r * 0.4)) kl.push([x, Z.y(a), r, k * 5 + i]);
    }
    Z.kiesel(kl, { moos: 0.3 });
    const G = [],
      REIHE = ['vergissmeinnicht', 'segge', 'bachbunge', 'farn', 'dotterblume', 'glockenblume', 'gras'],
      ng = Math.round(o.w * 3.4);
    for (let i = 0; i < ng; i++) {
      const id = i % 2 ? 'bueschel' : REIHE[(i / 2) % REIHE.length],
        x = ((i + 0.5) / ng - 0.5) * o.w * 0.95 + (rnd(i, k + 30) - 0.5) * 0.3,
        A = U.pflanzen[id],
        a = id === 'bachbunge' ? 0.55 : Math.max(A.wo[0], 0.72) + 0.7 * rnd(i, k + 31),
        s = 0.62 + 0.3 * rnd(i, k + 32);
      if (!frei(S, x, Z.y(a), A.r * s * 0.5) || !frei(G, x, Z.y(a), A.r * s * 0.4)) continue;
      G.push([x, Z.y(a), A.r * s * 0.5]);
      Z.pflanze(id, x, Z.y(a), s, k + i * 17, { hin: PI / 2 });
    }
    grasreihe(Z, -hw * 0.95, hw * 0.95, -0.95, k + 60, { luecke: 0.35 });
    grasreihe(Z, -hw * 0.95, hw * 0.95, 1.75, k + 70, { luecke: 0.3, breit: 0.4 });
    K.fl('Garten', 'Uferstein Findlinge', Z.zahl.kg / 1000, 't');
    Z.liste();
    B.drape = true;
    B.bare = false;
    B.top = 1.5;
    // (a hand more round the lights: no tuft stands before a flame)
    B.info = { ufer: { lampen, frei: S.map(q => [q[0], q[1], q[2] + 0.17]) } };
  }
  // ---------------------------------------------------------------- the entries ----------------------------------------------------------------
  const { steinWahl, lichtWahl } = h,
    abendWahl = {
      k: 'abend',
      name: 'Am Abend',
      def: 'kerzen',
      opt: [
        { id: 'kerzen', name: 'mit Licht', text: 'geht in der Dämmerung von selbst an' },
        { id: 'ohne', name: 'ohne', text: 'bleibt dunkel' },
      ],
    };
  const FREI = quelle => [
    'hint',
    'ufer-frei',
    'Das Bachbett bleibt frei: nichts fest im Wasser, nichts, woran sich beim Hochwasser Äste stauen.',
    `Der Randstreifen am Gewässer ist geschützt: keine Bauten, kein Dünger, keine Pflanzenschutzmittel. Lose Steine und Pflanzen gehen; vor allem Festen die untere Wasserbehörde fragen (${quelle}).`,
  ];
  const DATEN = [
    {
      id: 'ufer-wild',
      name: 'Wildes Kräuterufer',
      text: 'Minze, Bachbunge und Sumpfdotterblume mit den Füßen im Wasser, darüber Blutweiderich, Mädesüß, Vergissmeinnicht und Lichtnelke – so, wie sie am Bach von selbst wachsen. Rückt von selbst ans Ufer.',
      w: 4,
      d: 2,
      h: 1.1,
      gr: [
        ['klein', 2.4, 1.8],
        ['mittel', 4, 2],
        ['groß', 7, 2.2],
      ],
      lim: { w: [1.6, 9], d: [1.4, 3] },
      wahl: [lichtWahl('Weiderich, Mädesüß, Lichtnelke', 'Farn, Segge, Funkie, Dotterblume')],
      bau: wild,
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-wild',
          `Wildes Kräuterufer: ${B.extra.ufer.stauden} Stauden aus ${B.extra.ufer.arten} Arten – einmal gepflanzt, dann fast ohne Arbeit.`,
          'Heimische Arten vom Gärtner nehmen, nie aus der Natur. Im September oder April in Gruppen zu drei bis fünf setzen, die Grasnarbe nur dort öffnen, wo eine Pflanze hinkommt – das Ufer hält sich an den Wurzeln fest. Die Minze wandert: einmal im Jahr abstechen. Trockene Stängel bis März stehen lassen, darin überwintern Insekten.',
        ],
        FREI(quelle),
      ],
    },
    {
      id: 'ufer-tritte',
      name: 'Trittsteine durchs Wasser',
      text: 'Flache Steine im Schrittmaß von Ufer zu Ufer, zwei davon mitten im Bach, das Wasser schäumt dahinter. Man kann hinübergehen.',
      w: 1.5,
      d: 4.8,
      h: 0.4,
      gr: [
        ['schmal', 1.3, 4.4],
        ['mittel', 1.5, 4.8],
        ['breit', 2, 5.4],
      ],
      lim: { w: [1.2, 2.4], d: [4, 6] },
      wahl: [steinWahl, abendWahl],
      bau: tritte,
      ufer: { quer: true, karte: [-2.3, 1.7, 0.95, 1.9, -0.55, -0.62, 46] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-tritte',
          `Trittsteine: ${B.extra.ufer.tritte} Stück, alle 60 cm einer – im Wasser nur lose gelegt, eine Handbreit darüber.`,
          'Große, raue Platten nehmen (mindestens 40 cm, 60 bis 80 kg), im Bachbett auf Schotter satt auflegen, bis nichts kippt. Zwischen den Steinen bleibt mindestens eine Fußbreite frei, damit Wasser, Laub und Fische durchkommen. Nasser Stein ist glatt: für Kinder nur mit jemandem daneben.',
        ],
        FREI(quelle),
      ],
    },
    {
      id: 'ufer-bruecke',
      name: 'Kleine Bohlenbrücke',
      text: 'Zwei Rundhölzer auf flachen Steinen, darauf graue Bohlen, jede ein wenig anders, leicht gewölbt – auf Wunsch mit einem Handlauf aus Ästen. Man kann hinübergehen.',
      w: 1.1,
      d: 3.8,
      h: 0.4,
      gr: [
        ['schmal', 0.8, 3.6],
        ['mittel', 1.1, 3.8],
        ['breit', 1.4, 4.2],
      ],
      lim: { w: [0.7, 1.6], d: [3.4, 5] },
      wahl: [
        {
          k: 'gelaender',
          name: 'Handlauf',
          def: 'ast',
          opt: [
            { id: 'ast', name: 'aus Ästen', text: 'auf einer Seite' },
            { id: 'ohne', name: 'ohne', text: 'nur die Bohlen' },
          ],
        },
        steinWahl,
        abendWahl,
      ],
      bau: bruecke,
      ufer: { quer: true, karte: [-3.3, 1.5, 0.95, 2.4, -0.35, -0.2, 46] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-bruecke',
          `Bohlenbrücke: ${B.extra.ufer.bohlen} Bohlen, ${Math.round(B.extra.ufer.hoehe * 100)} cm Luft über dem Wasser, kein Pfosten im Bach.`,
          'Lärche oder Eiche ohne Rinde, die Rundhölzer auf Steine legen statt auf Erde, ein Finger Luft zwischen den Bohlen, damit es trocknet. Gegen Glätte die Bohlen quer rillen oder feinen Splitt in Leinöl aufstreuen. Ein Ende mit einer Kette an einem Baum sichern: Ein Hochwasser hebt sie sonst ab.',
        ],
        [
          'hint',
          'ufer-steg',
          'Ein Steg über den Bach ist eine Anlage am Gewässer: vorher die untere Wasserbehörde fragen.',
          `Gefragt wird nach Länge, Höhe über dem Wasser und Auflagern; eine kleine, lose aufliegende Brücke ist oft mit einem Anruf geklärt (${quelle}).`,
        ],
      ],
    },
    {
      id: 'ufer-bank',
      name: 'Bank am Wasser',
      text: 'Eine dicke Bohle mit Baumkante auf zwei Steinen, der Blick geht aufs Wasser, davor ein Sitzstein für die Füße im Bach. Dazu Weidenkorb mit Decke, Laterne und Lavendel. Zum Hinsetzen.',
      w: 3.2,
      d: 2.7,
      h: 0.95,
      gr: [
        ['klein', 2.6, 2.7],
        ['mittel', 3.2, 2.7],
        ['groß', 4, 2.8],
      ],
      lim: { w: [2.5, 5], d: [2.6, 3] },
      wahl: [
        {
          k: 'lehne',
          name: 'Lehne',
          def: 'mit',
          opt: [
            { id: 'mit', name: 'mit Lehne', text: 'zwei Schwarten an Ästen' },
            { id: 'ohne', name: 'ohne', text: 'nur die Bohle' },
          ],
        },
        steinWahl,
        abendWahl,
      ],
      bau: bank,
      ufer: { vorn: BANK_VORN, karte: [-1.9, 0.35, 0.62, 1.9, 3.0, 0.2, 46] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-bank',
          'Bank am Wasser: die Bohle mindestens 6 cm dick, 42 bis 45 cm hoch, auf Stein statt auf Erde.',
          'Eine Eichen- oder Lärchenbohle vom Sägewerk, ungeölt wird sie in zwei Sommern silbergrau. Zwei Edelstahldübel halten sie auf den Steinen. Der Platz liegt oben an der Böschung – der Hang selbst trägt keine Last, und zum Wasser hin bleiben es zwei Schritte.',
        ],
        FREI(quelle),
      ],
    },
    {
      id: 'ufer-lichter',
      name: 'Lichter am Wasser',
      text: 'Eiserne Laternen auf Steinen, Windlichter im flachen Wasser und am anderen Ufer, eine Laterne am Schäferhaken über dem Bach. In der Dämmerung gehen sie an und spiegeln sich.',
      w: 4,
      d: 3.6,
      h: 1.5,
      gr: [
        ['klein', 2.4, 3.6],
        ['mittel', 4, 3.6],
        ['groß', 6.5, 3.6],
      ],
      lim: { w: [2, 9], d: [3.6, 3.6] },
      wahl: [steinWahl],
      bau: lichter,
      ufer: { quer: true, versatz: LICHT_AB, rand: 0, karte: [-2.4, 2.5, 0.9, 1.6, -0.3, -0.45, 46] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-lichter',
          `Lichter am Wasser: ${B.extra.ufer.lampen.length} Kerzen, warm und niedrig – hell genug, um den Bach zu sehen, dunkel genug für die Nacht.`,
          'Warmes, schwaches Licht nah am Boden lockt kaum Insekten an; Strahler und kaltes Licht über dem Wasser stören Falter und Fledermäuse. Kerzen nie allein lassen, bei Trockenheit LED-Kerzen nehmen. Die Gläser im Wasser vor dem Winter hereinholen.',
        ],
        FREI(quelle),
      ],
    },
  ];
  // the tools go on to the other things at the water (gb_bachspiel.js)
  const W = {
    flach,
    bepflanze,
    grasreihe,
    schaum,
    flocke,
    laterne,
    windlicht,
    brettform,
    brett,
    ast,
    rohr,
    FREI,
    abendWahl,
  };
  DATEN.push(...BACHSPIEL(Object.assign({}, h, W)));
  return { DATEN };
};
