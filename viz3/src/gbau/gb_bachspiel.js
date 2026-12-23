// ===================== natur-bach: water that plays, wood the water left – a small step, a wheel, roots, a bird bath (BACHSPIEL, pure) =====================
// Four more things of the shelf „Am Bach“, built with the tools of gb_bachdinge.js (same frame: x upstream, +y to the water, heights over a part's
// own foot or over the water). What moves or sounds says so: B.info.ufer.rad { x, y, z (its axle over the water), om (rad/s) } – its mesh is
// everything of the material 'u_rad'; B.info.ufer.klang { x, y, vol, rate } – both read by gg/gg_bachleben.js.
import { GBFORM } from './gb_form.js';
import { GBUFER } from './gb_bachufer.js';
export const BACHSPIEL = h => {
  const { familie, frei, flach, schaum, windlicht, ast, rohr, FREI, steinWahl, abendWahl } = h,
    { rnd } = GBFORM,
    { mix } = GBUFER,
    U = GBUFER,
    PI = Math.PI;
  const KNR = { kalk: 0, sand: 7, grau: 13 };
  // green and grass on both banks beside a thing that lies across the brook: L: [[kind, x, a, scale] …]
  function ufergruen(Z, L, k) {
    L.forEach(([id, x, a, s], j) =>
      Z.pflanze(id, x, Z.y(a), s, k + j * 19, id === 'gras' ? { hin: a > 0 ? PI / 2 : -PI / 2 } : {})
    );
  }
  // ---------------------------------------------------------------- the step ----------------------------------------------------------------
  // a bow of loose stones from bank to bank, a flat one in the middle a finger lower: there the water runs over and falls. Above it the water
  // stands higher and runs out into the brook's own level two metres upstream
  function stufe(K, T, o, B) {
    const Z = U.kit(K, o, -o.d / 2),
      k = Math.round(o.w * 10) + KNR[o.stein],
      f = o.fall === 'hoch' ? 0.13 : 0.085,
      M = U.mass(),
      hw = o.w / 2,
      xs = -0.32, // where the stones stand
      bogen = y => xs + 0.13 * (1 - Math.pow(y / 0.95, 2)),
      S = [],
      nass = { wasser: true };
    // where the bank lies at a height above the water
    const breit = z => U.aus(M.WZ + z) + 0.03;
    // the stones: tall and low by turns, leaning on each other
    const R = [-0.98, -0.73, -0.47, -0.25, 0.27, 0.5, 0.76, 1.0];
    R.forEach((a, i) => {
      const y = Z.y(a),
        r = 0.135 + 0.05 * rnd(i, k) + (Math.abs(a) > 0.9 ? 0.05 : 0),
        w = Math.abs(a) < 0.6,
        zt = f + 0.02 + 0.075 * rnd(i, k + 1);
      if (w)
        flach(Z, bogen(y), y, zt, r, k + i * 7, {
          ...nass,
          sz: 1.15,
          platt: 0.4,
          unter: 0.3,
          s: [0.92, 1.1],
          rot: (rnd(i, k + 2) - 0.5) * 0.8,
          ton: U.ton(o.stein, k + i),
          moos: 0.44,
          hart: o.stein === 'grau' ? 5 : 9,
        });
      else
        Z.stein(bogen(y) - 0.04, y, r * 1.12, {
          k: k + i * 7,
          sz: 0.95,
          tief: 0.3,
          moos: 0.62,
          ton: U.ton(o.stein, k + i),
          hart: o.stein === 'grau' ? 5 : 9,
          rot: rnd(i, k + 3) * 2,
        });
      S.push([bogen(y), y, r]);
    });
    // the lip, and a flat stone the water falls onto
    flach(Z, bogen(0) + 0.02, 0, f - 0.014, 0.2, k + 90, {
      ...nass,
      sz: 0.8,
      s: [0.8, 1.15],
      rot: 0.1,
      unter: 0.3,
      ton: U.ton(o.stein, k + 4),
      moos: 0.2,
    });
    flach(Z, bogen(0) - 0.27, 0.05, 0.012, 0.14, k + 91, {
      ...nass,
      sz: 0.8,
      s: [1.1, 1.2],
      unter: 0.25,
      ton: U.ton('grau', k + 5),
      moos: 0.1,
    });
    // the water above: from the brook's own level up to the lip
    const ob = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        x = mix(hw - 0.03, bogen(0) - 0.02, t),
        z = 0.004 + (f - 0.004) * U.ss(0, 0.75, t);
      ob.push([x, 0, z, Math.min(breit(z), 0.52 + 0.4 * t + 0.02)]);
    }
    Z.teil('u_wasser', 'wasserband', [0, 0, 0], hw, { L: ob, wasser: true });
    // … over the lip, dark and smooth, and falling: only where it falls it turns white
    const lippe = [],
      fall = [];
    for (let i = 0; i <= 9; i++) {
      const u = i / 9,
        q = [
          bogen(0) - 0.01 - 0.19 * u,
          0.008 * Math.sin(u * 5),
          f + 0.004 - (f + 0.016) * Math.pow(u, 2.1),
          0.155 * (1 - 0.14 * u) + 0.006 * Math.sin(u * 9),
        ];
      if (i <= 5) lippe.push(q);
      if (i >= 5) fall.push(q);
    }
    Z.teil('u_wasser', 'wasserband', [bogen(0), 0, 0], 0.2, { L: lippe, wasser: true });
    Z.teil('u_strahl', 'wasserband', [bogen(0), 0, 0], 0.2, { L: fall, wasser: true });
    // white water: streaks in the fall, foam that drifts off and thins out
    const F = [];
    for (let i = 0; i < 5; i++)
      F.push([
        bogen(0) - 0.1,
        -0.12 + i * 0.06,
        f * 0.82,
        PI,
        2.35 + 0.12 * rnd(i, k),
        f * 1.35,
        0.075,
        'schaum',
        1.05,
      ]);
    // (a flake lies flat round its middle, turned any way)
    const flocke = (x, y, w, l, b, f, i) =>
      F.push([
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
    // froth where it falls in, one flake over the other; farther down single ones, smaller and greyer
    for (let i = 0; i < 10; i++)
      flocke(
        bogen(0) - 0.17 - 0.24 * Math.pow(rnd(i, k + 20), 1.3),
        (rnd(i, k + 21) - 0.5) * 0.46,
        rnd(i, k + 22) * 6.28,
        0.17 + 0.1 * rnd(i, k + 23),
        0.13 + 0.08 * rnd(i, k + 24),
        0.98,
        i
      );
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.6 * rnd(i, k + 25)) / 11;
      flocke(
        bogen(0) - 0.42 - t * Math.max(0.2, hw + xs - 0.6),
        (rnd(i, k + 5) - 0.5) * mix(0.5, 0.86, t),
        PI + (rnd(i, k + 6) - 0.5) * 2.2,
        mix(0.17, 0.09, t) * (0.8 + 0.5 * rnd(i, k + 26)),
        mix(0.12, 0.055, t),
        mix(0.86, 0.62, t),
        i
      );
    }
    Z.teil('u_gruen', 'karten', [0, 0, 0], 0.6, { L: F, wasser: true });
    // a pool with a few stones, a spit of pebbles on the inner side
    for (const [x, a, r, i] of [
      [xs - 0.62, 0.46, 0.12, 1],
      [xs - 0.95, -0.5, 0.1, 2],
      [xs + 0.75, 0.62, 0.11, 3],
      [xs - 1.05, 0.62, 0.075, 4],
      [xs + 1.2, -0.6, 0.09, 5],
    ]) {
      if (Math.abs(x) > hw) continue;
      Z.stein(x, Z.y(a), r, {
        k: k + i * 13,
        hart: 5,
        moos: 0.45,
        ton: U.ton('grau', k + i * 3),
        rot: rnd(i, k + 7) * 3,
      });
      S.push([x, Z.y(a), r]);
    }
    const kl = [];
    for (let i = 0; i < 70; i++) {
      const x = xs - 0.3 - rnd(i, k + 10) * (hw + xs - 0.4),
        a = i % 3 ? 0.44 + 0.34 * rnd(i, k + 11) : -(0.46 + 0.22 * rnd(i, k + 11)),
        r = 0.015 + 0.028 * Math.pow(rnd(i, k + 12), 2);
      if (frei(S, x, Z.y(a), r * 0.3)) kl.push([x, Z.y(a), r, k * 3 + i]);
    }
    Z.kiesel(kl);
    ufergruen(
      Z,
      [
        ['bachbunge', xs - 0.55, 0.62, 0.8],
        ['dotterblume', xs + 0.42, 0.95, 0.95],
        ['farn', xs + 0.05, 1.3, 0.75],
        ['segge', xs - 0.3, -1.12, 0.75],
        ['vergissmeinnicht', xs - 0.9, 0.9, 1],
        ['wasserminze', xs + 0.95, 0.72, 0.8],
        ['farn', xs + 0.5, -1.35, 0.7],
        ['gras', xs - 0.55, 1.05, 0.7],
        ['gras', xs + 0.3, -0.98, 0.7],
        ['gras', xs + 0.8, 1.02, 0.8],
        ['gras', xs - 0.75, -0.85, 0.7],
        ['gras', xs + 0.9, -0.92, 0.75],
        ['gras', xs - 1.15, 0.85, 0.7],
      ].filter(q => Math.abs(q[1]) < hw),
      k
    );
    K.fl('Garten', 'Uferstein Findlinge', Z.zahl.kg / 1000, 't');
    Z.liste();
    B.drape = true;
    B.bare = false;
    B.top = 0.3;
    B.info = {
      ufer: { fall: f, frei: S, klang: { x: xs - 0.1, y: 0, vol: o.fall === 'hoch' ? 1.15 : 0.9, rate: 1.42 } },
    };
  }
  // ---------------------------------------------------------------- the water wheel ----------------------------------------------------------------
  function rad(K, T, o, B) {
    const Z = U.kit(K, o, -o.d / 2),
      k = Math.round(o.w * 10) + 3,
      R = o.gross === 'gross' ? 0.36 : 0.27,
      zA = R - 0.055, // the axle over the water: the paddles dip in two fingers deep
      b = 0.085, // half the wheel's width
      nass = { fuss: [0, 0], wasser: true },
      S = [],
      n = 10;
    // what turns: hub, two rims of short laths, ten paddles that are its spokes
    const P = (r, w, y) => [r * Math.cos(w), y, zA + r * Math.sin(w)];
    K.pipe('u_rad', 'y', [0, 0, zA], 2 * b + 0.05, 0.034, Object.assign({ seg: 10, cap: true }, nass));
    for (let i = 0; i < n; i++) {
      const w = (i / n) * 2 * PI,
        w1 = ((i + 1) / n) * 2 * PI;
      K.stab(
        'u_rad',
        P(0.03, w, 0),
        P(R + 0.018, w, 0),
        [2 * b - 0.012 * rnd(i, k), 0.011],
        Object.assign({ ph: 0, n: [-Math.sin(w), 0, Math.cos(w)] }, nass)
      );
      for (const sy of [-1, 1]) {
        K.stab(
          'u_rad',
          P(R * 0.8, w, sy * b),
          P(R * 0.8, w1, sy * b),
          [0.013, 0.032],
          Object.assign({ ph: 0, n: [Math.cos((w + w1) / 2), 0, Math.sin((w + w1) / 2)] }, nass)
        );
      }
    }
    // what stands: two forked branches rammed into the bed, the axle lying in their forks
    K.pipe('u_metall', 'y', [0, 0, zA], 0.98, 0.009, Object.assign({ seg: 8, cap: true }, nass));
    for (const sy of [-1, 1]) {
      const y = sy * 0.43,
        j = sy + 2;
      rohr(
        Z,
        'u_holz2',
        ast([0.05 * sy, y + 0.03 * sy, -0.24], [0, y, zA - 0.035], 0.03, 0.026, k + j, { n: 5, b: 0.015 }),
        nass,
        { n: 8 }
      );
      for (const q of [-1, 1])
        rohr(
          Z,
          'u_holz2',
          ast(
            [0, y, zA - 0.045],
            [q * 0.062, y + 0.012 * q, zA + 0.085 + 0.03 * rnd(j + q, k)],
            0.021,
            0.015,
            k + j + q * 3,
            { n: 4, b: 0.012 * q }
          ),
          nass,
          { n: 7 }
        );
      // cord wound round the axle's end, so that it stays in
      K.pipe('u_holz', 'y', [0, y + 0.055 * sy, zA], 0.03, 0.02, Object.assign({ seg: 8, cap: true }, nass));
    }
    // stones that lead the water to the paddles
    for (const [x, a, r, i] of [
      [0.62, 0.36, 0.13, 1],
      [0.36, 0.33, 0.1, 2],
      [0.64, -0.37, 0.12, 3],
      [0.34, -0.33, 0.105, 4],
      [-0.12, 0.62, 0.11, 5],
      [-0.42, -0.52, 0.12, 6],
      [-0.5, 0.5, 0.085, 7],
      [0.05, -0.68, 0.1, 8],
    ]) {
      if (Math.abs(a) < 0.45)
        flach(Z, x, Z.y(a), 0.03 + 0.035 * rnd(i, k), r, k + i * 7, {
          wasser: true,
          sz: 1,
          platt: 0.5,
          unter: 0.26,
          ton: U.ton('grau', k + i),
          moos: 0.42,
          hart: 5,
        });
      else
        Z.stein(x, Z.y(a), r, { k: k + i * 7, hart: 5, moos: 0.5, ton: U.ton('grau', k + i), rot: rnd(i, k + 1) * 3 });
      S.push([x, Z.y(a), r]);
    }
    const F = [];
    schaum(F, -0.12, 0, 0.13, k);
    schaum(F, -0.36, 0.04, 0.16, k + 1);
    Z.teil('u_gruen', 'karten', [0, 0, 0], 0.4, { L: F, wasser: true });
    const kl = [];
    for (let i = 0; i < 40; i++) {
      const x = (rnd(i, k + 10) - 0.5) * o.w * 0.95,
        a = (i % 2 ? 1 : -1) * (0.45 + 0.3 * rnd(i, k + 11)),
        r = 0.015 + 0.025 * rnd(i, k + 12);
      if (frei(S, x, Z.y(a), r * 0.3)) kl.push([x, Z.y(a), r, k * 3 + i]);
    }
    Z.kiesel(kl);
    ufergruen(
      Z,
      [
        ['bachbunge', -0.62, 0.62, 0.7],
        ['dotterblume', 0.52, 0.82, 0.85],
        ['segge', -0.3, -0.9, 0.7],
        ['vergissmeinnicht', 0.1, 0.95, 0.9],
        ['gras', -0.35, 0.95, 0.65],
        ['gras', 0.45, -0.85, 0.7],
        ['gras', 0.72, -0.72, 0.6],
        ['gras', -0.7, -0.78, 0.65],
      ],
      k
    );
    K.fl('Garten', 'Wasserrad aus Lärche, zehn Schaufeln, Achse aus Rundstahl', R > 0.3 ? 1.5 : 1, 'Stück');
    K.fl('Garten', 'Uferstein Findlinge', Z.zahl.kg / 1000, 't');
    Z.liste();
    B.drape = true;
    B.bare = false;
    B.top = 0.4;
    // the water pushes the lower paddles downstream (−x)
    B.info = {
      ufer: {
        frei: S,
        rad: { x: 0, y: 0, z: zA, om: (-0.42 / R) * 1.05 },
        klang: { x: -0.1, y: 0, vol: 0.42, rate: 1.75 },
      },
    };
  }
  // ---------------------------------------------------------------- roots and driftwood ----------------------------------------------------------------
  const WURZEL_VORN = 0.36;
  function wurzel(K, T, o, B) {
    const Z = U.kit(K, o, WURZEL_VORN),
      M = U.mass(),
      k = Math.round(o.w * 10) + 5,
      hw = o.w / 2,
      S = [];
    // the bank broken out below the roots: bare dark soil
    const xs = -hw * 0.3,
      aS = 1.72,
      ys = Z.y(aS),
      E = GBFORM.kurve(GBFORM.rund(1.02, 0.5, k, { wellig: 0.42 }), true, 0.16).map(q => [
        q[0] + xs + 0.05,
        q[1] + Z.y(1.27),
      ]);
    Z.boden('u_erde', E, { q: 0.22, saum: 0.12, hoch: 0.012 });
    // grass closes in on it from all sides
    for (let i = 0; i < E.length; i += 2)
      if (rnd(i, k + 70) < 0.72)
        Z.pflanze(
          i % 4 ? 'bueschel' : 'randgras',
          E[i][0],
          E[i][1] + (E[i][1] - Z.y(1.27)) * 0.12,
          0.45 + 0.4 * rnd(i, k + 71),
          k + i * 3 + 900,
          { hin: PI / 2 }
        );
    // the stump: bark, a sawn face gone grey, moss on it
    const St = { fuss: [xs, ys] };
    Z.teil(
      'stamm',
      'rohr',
      [xs, ys, 0],
      0.3,
      Object.assign(
        {
          L: [
            [xs, ys, -0.14, 0.4],
            [xs, ys, 0.02, 0.33],
            [xs + 0.004, ys, 0.12, 0.285],
            [xs + 0.01, ys, 0.26, 0.268],
            [xs + 0.012, ys, 0.37, 0.262],
          ],
          n: 16,
          rau: 0.07,
          k,
          zu: false,
        },
        St
      )
    );
    K.pipe('u_holz2', 'z', [xs + 0.012, ys, 0.36], 0.016, 0.258, Object.assign({ seg: 18, cap: true }, St));
    S.push([xs, ys, 0.34]);
    const moos = (x, y, z, bb, l, hh, f, i) =>
      Z.teil(
        'u_gruen',
        'kissen',
        [x, y, z],
        bb / 2,
        Object.assign(
          { b: bb, l, h: hh, je: [1, 1], zelle: 'mattemoos', rot: rnd(i, k + 3) * 3, t: [0.62, 0.7, 0.55] },
          f
        )
      );
    moos(xs - 0.08, ys - 0.07, 0.36, 0.34, 0.3, 0.045, St, 1);
    moos(xs + 0.13, ys + 0.1, 0.362, 0.18, 0.16, 0.03, St, 2);
    // roots: thick at the stump, feeling their way down the bank, some into the water, most back into the soil. Drawn with the stones'
    // material: it gives them moss above and makes them wet and dark at the water
    const n = 9;
    for (let i = 0; i < n; i++) {
      const w = mix(-0.35, PI + 0.35, i / (n - 1)) + (rnd(i, k + 4) - 0.5) * 0.25,
        zumBach = Math.sin(w),
        L0 = 0.75 + 0.6 * rnd(i, k + 5) + 0.45 * Math.max(0, zumBach),
        r0 = 0.05 + 0.028 * rnd(i, k + 6),
        L = [],
        m = 11;
      for (let j = 0; j <= m; j++) {
        const t = j / m,
          s = 0.2 + L0 * t,
          sch = 0.13 * GBFORM.welle(t * 4 + i * 2, k + i) * t,
          x = xs + Math.cos(w) * s - Math.sin(w) * sch,
          y = Math.min(ys + Math.sin(w) * s + Math.cos(w) * sch, Z.y(0.34 + 0.05 * rnd(i, k + 9))), // (none across the water)
          r = r0 * Math.pow(1 - t * 0.86, 0.9),
          // over the ground in waves, at its end below it
          hoch =
            r * 0.42 + 0.022 * Math.max(0, Math.sin(t * PI * (2 + (i % 2)) + i)) * (1 - t) - 0.05 * U.ss(0.8, 1, t),
          // where it leaves the stump it is a fin, down to the ground
          b = 0.075 * Math.pow(1 - t, 6);
        L.push([x, y, hoch + b, r, r + b]);
      }
      const c = 0.8 + 0.4 * rnd(i, k + 8);
      Z.teil('u_stein', 'rohr', [L[0][0], L[0][1], 0], 0.3, {
        L,
        lose: true,
        n: 7,
        rau: 0.12,
        k: k + i,
        t: [0.2 * c, 0.145 * c, 0.095 * c],
        moos: 0.62,
      });
      // a side root
      if (i % 2) {
        const q = L[5],
          w2 = w + (i % 4 === 1 ? 0.8 : -0.8),
          Q = [];
        for (let j = 0; j <= 5; j++) {
          const t = j / 5,
            x = q[0] + Math.cos(w2) * 0.42 * t,
            y = Math.min(q[1] + Math.sin(w2) * 0.42 * t, Z.y(0.36));
          Q.push([x, y, 0.01 + (q[2] - 0.01) * (1 - t) - 0.035 * U.ss(0.6, 1, t), q[3] * 0.72 * (1 - 0.75 * t)]);
        }
        Z.teil('u_stein', 'rohr', [Q[0][0], Q[0][1], 0], 0.2, {
          L: Q,
          lose: true,
          n: 6,
          rau: 0.12,
          k: k + i + 40,
          t: [0.18 * c, 0.13 * c, 0.085 * c],
          moos: 0.6,
        });
      }
    }
    // driftwood: a bleached trunk the last high water left along the edge, one end in the water; broken branches
    const A = [hw * 0.98, 0.5],
      Eh = [-hw * 0.05, 0.86],
      D = [],
      ab = f => mix(A[1], Eh[1], f) + 0.07 * Math.sin(f * 3.4),
      grund = a => Math.max(U.prof(a), M.WZ - 0.03),
      h0 = grund(ab(7 / 12)),
      liegt = { fuss: [mix(A[0], Eh[0], 7 / 12), Z.y(ab(7 / 12))] }; // it rests on the bank with its heavier half
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        x = mix(A[0], Eh[0], t),
        a = ab(t),
        r = mix(0.05, 0.088, Math.pow(t, 0.7)) * (i === 0 ? 0.6 : 1) * (1 + 0.08 * GBFORM.welle(t * 8, k + 20));
      D.push([x, Z.y(a), grund(a) - h0 + r * 0.78 + 0.025, r]);
    }
    Z.teil('u_holz', 'rohr', [D[0][0], D[0][1], 0], 1, Object.assign({ L: D, n: 10, rau: 0.09, k: k + 20 }, liegt));
    for (const [j, dx, dy, dz, r] of [
      [4, -0.2, -0.26, 0.24, 0.03],
      [7, 0.16, 0.2, 0.16, 0.034],
      [9, -0.1, -0.12, 0.27, 0.026],
    ]) {
      const q = D[j];
      rohr(
        Z,
        'u_holz',
        ast([q[0], q[1], q[2]], [q[0] + dx, q[1] + dy, q[2] + dz], r, r * 0.5, k + j, { n: 5, b: 0.03 }),
        liegt,
        { n: 7, rau: 0.1 }
      );
    }
    for (const j of [6, 10]) moos(D[j][0], D[j][1], D[j][2] + D[j][3] * 0.72, 0.2, 0.13, 0.035, liegt, j);
    D.forEach(q => S.push([q[0], q[1], q[3]]));
    // stones caught between them
    S.push(...familie(Z, hw * 0.62, Z.y(1.12), 0.17, k + 31, { stein: 'grau', hart: 5, moos: 0.7, hin: PI * 0.9 }));
    const kl = [];
    for (let i = 0; i < 40; i++) {
      const x = (rnd(i, k + 40) - 0.5) * o.w * 0.9,
        a = 0.43 + 0.45 * rnd(i, k + 41),
        r = 0.016 + 0.026 * rnd(i, k + 42);
      if (frei(S, x, Z.y(a), r * 0.3)) kl.push([x, Z.y(a), r, k * 3 + i]);
    }
    Z.kiesel(kl);
    // shade lovers
    const G = [];
    [
      ['farn', xs - 0.62, 1.95, 1.0],
      ['farn', xs + 0.6, 1.8, 0.85],
      ['farn', hw * 0.86, 1.6, 0.8],
      ['segge', xs - 0.95, 1.1, 0.8],
      ['vergissmeinnicht', hw * 0.32, 1.22, 1],
      ['dotterblume', -hw * 0.86, 0.72, 0.9],
      ['bachbunge', hw * 0.42, 0.52, 0.7],
      ['segge', hw * 0.95, 1.05, 0.7],
      ['funkie', xs + 0.2, 2.16, 0.75],
      ['vergissmeinnicht', -hw * 0.66, 1.42, 0.9],
    ].forEach(([id, x, a, s], j) => {
      if (!frei(S, x, Z.y(a), U.pflanzen[id].r * s * 0.35)) return;
      G.push([x, Z.y(a), U.pflanzen[id].r * s * 0.5]);
      Z.pflanze(id, x, Z.y(a), s, k + j * 17);
    });
    for (let i = 0; i < Math.round(o.w * 6); i++) {
      const x = (rnd(i, k + 50) - 0.5) * o.w * 0.98,
        a = 0.62 + (o.d - 0.7) * rnd(i, k + 51);
      if (!frei(S, x, Z.y(a), 0.05) || !frei(G, x, Z.y(a), 0.02)) continue;
      Z.pflanze(i % 3 ? 'bueschel' : 'gras', x, Z.y(a), 0.5 + 0.5 * rnd(i, k + 52), k + i * 7, { hin: PI / 2 });
    }
    K.fl('Garten', 'Uferstein Findlinge', Z.zahl.kg / 1000, 't');
    Z.liste();
    B.drape = true;
    B.bareForm = GBFORM.kurve(GBFORM.rund(1.3, 1.2, k, { wellig: 0.2 }), true, 0.2).map(q => [
      q[0] + xs,
      q[1] + Z.y(1.52),
    ]);
    B.top = 0.6;
    B.info = { ufer: { wurzeln: n, frei: S } };
  }
  // ---------------------------------------------------------------- the bird bath ----------------------------------------------------------------
  function traenke(K, T, o, B) {
    const Z = U.kit(K, o, 1.15),
      k = Math.round(o.w * 10) + KNR[o.stein],
      hw = o.w / 2,
      S = [],
      lampen = [],
      x0 = -hw * 0.18,
      y0 = Z.y(1.86),
      f = { fuss: [x0, y0] },
      zO = 0.33; // the boulder's level top
    // a boulder a third in the ground, on it the hollowed stone
    flach(Z, x0, y0, zO, 0.31, k, {
      s: [1.14, 0.96],
      hart: o.stein === 'grau' ? 5 : 9,
      ton: U.ton(o.stein, k + 1),
      moos: 0.5,
      unter: 0.14,
      rot: 0.4,
    });
    S.push([x0, y0, 0.36]);
    const ring = (r, i) => {
      const P = [];
      for (let j = 0; j < 20; j++) {
        const w = (j / 20) * 2 * PI,
          q = r * (1 + 0.07 * GBFORM.welle(w * 1.3 + 2, k + 5) * Math.sin(w * 0.5) + 0.012 * Math.sin(w * 7 + i));
        P.push([Math.cos(w) * q * 1.12, Math.sin(w) * q * 0.94]);
      }
      return P;
    };
    Z.teil(
      'u_stein',
      'loft',
      [x0, y0, zO - 0.012],
      0.33,
      Object.assign(
        {
          R: [
            { P: ring(0.19, 0), z: 0, f: 0.5 },
            { P: ring(0.27, 1), z: 0.045, f: 0.8 },
            { P: ring(0.32, 2), z: 0.1 },
            { P: ring(0.326, 3), z: 0.135 },
            { P: ring(0.306, 4), z: 0.15 },
            { P: ring(0.28, 5), z: 0.142 },
            { P: ring(0.235, 6), z: 0.108, f: 0.7 },
            { P: ring(0.12, 7), z: 0.085, f: 0.6 },
          ],
          oben: true,
          rau: 0.004,
          k,
          t: U.ton(o.stein, k + 3),
          moos: 0.35,
        },
        f
      )
    );
    K.pipe('wasser', 'z', [x0, y0, zO + 0.117], 0.002, 0.262, Object.assign({ seg: 24, scheibe: true, uvm: 1.2 }, f));
    // a stone in it to land on, a twig over the rim
    flach(
      Z,
      x0 + 0.12,
      y0 - 0.06,
      zO + 0.143,
      0.062,
      k + 7,
      Object.assign({ sz: 0.7, det: 1, ton: U.ton('grau', k + 7), moos: 0.2, unter: 0.6 }, f)
    );
    rohr(
      Z,
      'u_holz2',
      ast([x0 - 0.34, y0 + 0.1, zO + 0.05], [x0 + 0.02, y0 - 0.2, zO + 0.21], 0.011, 0.006, k + 8, { n: 5, b: 0.03 }),
      f,
      { n: 6 }
    );
    K.fl('Garten', 'Vogeltränke aus Naturstein, 65 cm', 1, 'Stück');
    K.fl('Garten', 'Uferstein Findlinge', 0.12, 't');
    S.push(...familie(Z, x0 + 0.52, Z.y(1.5), 0.12, k + 9, { stein: o.stein, moos: 0.9, hin: 0.4 }));
    // a willow basket planted with herbs beside it
    const kx = x0 + 0.66,
      ky = Z.y(2.08),
      kf = { fuss: [kx, ky] },
      korb = (R, x2) => Z.teil('u_gruen', 'korb', [kx, ky, 0.01], 0.2, Object.assign({ R, n: 16 }, kf, x2));
    if (kx + 0.2 < hw) {
      korb(
        [
          [0.13, 0],
          [0.165, 0.07],
          [0.18, 0.14],
          [0.176, 0.2],
        ],
        { je: 8, innen: true }
      );
      korb(
        [
          [0.187, 0.19],
          [0.193, 0.203],
          [0.187, 0.216],
          [0.172, 0.212],
        ],
        { je: 16, t: [0.86, 0.84, 0.8] }
      );
      const bg = [];
      for (let i = 0; i <= 12; i++) {
        const w = PI * (i / 12);
        bg.push([kx + 0.176 * Math.cos(w), ky, 0.18 + 0.26 * Math.sin(w), 0.008]);
      }
      rohr(Z, 'u_holz2', bg, kf, { n: 6, rau: 0.1, zu: false });
      K.pipe('gel_mutter', 'z', [kx, ky, 0.175], 0.012, 0.168, Object.assign({ seg: 16, cap: true }, kf));
      Z.pflanze('salbei', kx - 0.06, ky + 0.03, 0.62, k + 60, { auf: 0.17, fuss: kf.fuss });
      Z.pflanze('schnittlauch', kx + 0.08, ky - 0.03, 0.8, k + 61, { auf: 0.17, fuss: kf.fuss });
      Z.pflanze('thymian', kx + 0.05, ky + 0.09, 0.62, k + 62, { auf: 0.175, fuss: kf.fuss });
      K.fl('Garten', 'Weidenkorb, bepflanzt', 1, 'Stück');
      S.push([kx, ky, 0.2]);
    }
    if (o.abend === 'kerzen') {
      const lx = x0 - 0.42,
        ly = Z.y(1.56);
      flach(Z, lx, ly, 0.09, 0.12, k + 20, { sz: 0.9, ton: U.ton(o.stein, k + 6) });
      windlicht(K, lampen, lx, ly, 0.088, k + 2);
      S.push([lx, ly, 0.13]);
    }
    const G = [];
    [
      ['lavendel', -hw * 0.72, 2.2, 0.95],
      ['glockenblume', x0 + 0.24, 1.42, 1],
      ['thymian', x0 - 0.16, 1.38, 0.95],
      ['farn', hw * 0.8, 1.55, 0.7],
      ['fetthenne', x0 + 0.1, 2.36, 0.85],
      ['lichtnelke', -hw * 0.38, 2.42, 0.9],
      ['nelke', -hw * 0.78, 1.72, 0.9],
      ['vergissmeinnicht', hw * 0.4, 1.28, 0.9],
    ].forEach(([id, x, a, s], j) => {
      if (!frei(S, x, Z.y(a), U.pflanzen[id].r * s * 0.35)) return;
      G.push([x, Z.y(a), U.pflanzen[id].r * s * 0.55]);
      Z.pflanze(id, x, Z.y(a), s, k + j * 17);
    });
    const n = Math.round(o.w * 11);
    for (let i = 0; i < n; i++) {
      const w = (i / n) * 2 * PI,
        x = Math.cos(w) * hw * 0.94,
        a = 1.86 + Math.sin(w) * o.d * 0.45;
      if (rnd(i, k + 50) < 0.2 || !frei(S, x, Z.y(a), 0.04) || !frei(G, x, Z.y(a), 0.02)) continue;
      Z.pflanze(i % 3 ? 'bueschel' : 'gras', x, Z.y(a), 0.5 + 0.4 * rnd(i, k + 51), k + i * 5, { hin: PI / 2 });
    }
    Z.liste();
    K.col(x0 - 0.3, x0 + 0.3, y0 - 0.28, y0 + 0.28, 0, 0.48);
    B.drape = true;
    B.bare = false;
    B.top = 0.6;
    B.info = { ufer: { lampen } };
  }
  // ---------------------------------------------------------------- the entries ----------------------------------------------------------------
  return [
    {
      id: 'ufer-stufe',
      name: 'Kleine Plätscherstufe',
      text: 'Ein Bogen aus losen Steinen quer im Bach, in der Mitte läuft das Wasser über einen flachen Stein und fällt eine Handbreit – es plätschert und schäumt. Zum Zuhören.',
      w: 3.4,
      d: 2.6,
      h: 0.3,
      gr: [
        ['klein', 2.8, 2.6],
        ['mittel', 3.4, 2.6],
        ['lang', 4.4, 2.6],
      ],
      lim: { w: [2.6, 5], d: [2.6, 2.6] },
      wahl: [
        {
          k: 'fall',
          name: 'Fall',
          def: 'flach',
          opt: [
            { id: 'flach', name: '8 cm', text: 'plätschert leise' },
            { id: 'hoch', name: '13 cm', text: 'rauscht mehr' },
          ],
        },
        steinWahl,
      ],
      bau: stufe,
      ufer: { quer: true, rand: 0.5, karte: [-2.5, 0.75, 0.35, 1.5, -0.12, -0.6, 44] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-stufe',
          'Plätscherstufe: nur aus losen Steinen, höchstens eine Handbreit hoch, mit einer Lücke in der Mitte.',
          'Durch die Lücke kommen Fische, Krebse und Larven nach oben. Die großen Steine zuerst, im Bogen gegen den Strom, dann hält das Wasser sie selbst zusammen. Im Herbst zwei Steine herausnehmen, damit sich kein Laub staut, im Frühjahr wieder hinein.',
        ],
        [
          'hint',
          'ufer-stau',
          'Fest gebaut wäre das ein Stau: dafür braucht es eine Erlaubnis der unteren Wasserbehörde.',
          `Ein Bach soll durchgängig bleiben; auch lose Steine dürfen das Wasser nicht über das Ufer drücken. Nach jedem Hochwasser nachsehen (${quelle}).`,
        ],
      ],
    },
    {
      id: 'ufer-rad',
      name: 'Wasserrad für Kinder',
      text: 'Ein kleines Rad aus Lärchenholz mit zehn Schaufeln, die Achse liegt in zwei Astgabeln. Der Bach dreht es von selbst.',
      w: 1.6,
      d: 2,
      h: 0.4,
      gr: [
        ['klein', 1.6, 2],
        ['mit Platz', 2, 2.2],
      ],
      lim: { w: [1.4, 2.4], d: [1.8, 2.4] },
      wahl: [
        {
          k: 'gross',
          name: 'Rad',
          def: 'klein',
          opt: [
            { id: 'klein', name: '55 cm', text: 'für den schmalen Bach' },
            { id: 'gross', name: '75 cm', text: 'dreht langsamer' },
          ],
        },
      ],
      bau: rad,
      ufer: { quer: true, rand: 0.6, karte: [-1.45, 0.95, 0.02, 1.5, -0.1, -0.46, 44, 1] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-rad',
          'Wasserrad: die Schaufeln tauchen nur zwei Finger tief ein, die Achse liegt lose in den Astgabeln.',
          'Zehn Brettchen aus Lärche in einen Holzkern stecken, zwei Reifen aus Latten halten sie auf Abstand. Die Achse ist ein Rundstahl mit 8 mm, mit Seife geschmiert. Kinder am Wasser nie allein lassen – auch 15 cm Wasser sind gefährlich. Vor dem Winter und vor Hochwasser herausnehmen.',
        ],
        FREI(quelle),
      ],
    },
    {
      id: 'ufer-wurzel',
      name: 'Wurzelstock und Schwemmholz',
      text: 'Ein alter Stumpf, seine Wurzeln tasten sich moosig zum Wasser hinunter, davor ein silbergrauer Stamm, den der Bach liegen ließ. Dazwischen Farn, Funkie und Vergissmeinnicht.',
      w: 3.4,
      d: 2.1,
      h: 0.6,
      gr: [
        ['klein', 2.8, 2],
        ['mittel', 3.4, 2.1],
        ['groß', 4.2, 2.2],
      ],
      lim: { w: [2.6, 5], d: [1.9, 2.4] },
      wahl: [],
      bau: wurzel,
      ufer: { vorn: WURZEL_VORN, karte: [-1.9, -0.5, 0.35, 1.7, 1.3, -0.35, 46] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-wurzel',
          'Wurzelstock am Ufer: liegen lassen, was da ist – unter totem Holz wohnen Molche, Käfer und Zaunkönig.',
          'Stumpf und Stamm kosten nichts: sie liegen im Garten oder am Bach. Den Stamm oben an der Böschung mit einem Pflock oder Seil sichern, sonst nimmt ihn das nächste Hochwasser mit und verstopft den Durchlass. Moos kommt von allein, schneller mit etwas Buttermilch auf dem Holz. Farn und Funkie brauchen den Schatten der Bäume.',
        ],
        FREI(quelle),
      ],
    },
    {
      id: 'ufer-traenke',
      name: 'Vogeltränke und Kräuterkorb',
      text: 'Ein ausgehöhlter Stein mit flachem Wasser auf einem Findling, ein Stein zum Landen darin; daneben ein Weidenkorb mit Salbei, Schnittlauch und Thymian, ein Windlicht für den Abend.',
      w: 1.9,
      d: 1.5,
      h: 0.6,
      gr: [
        ['klein', 1.5, 1.4],
        ['mittel', 1.9, 1.5],
        ['groß', 2.4, 1.6],
      ],
      lim: { w: [1.4, 3], d: [1.3, 1.8] },
      wahl: [steinWahl, abendWahl],
      bau: traenke,
      ufer: { vorn: 1.15, karte: [-1.3, 0.35, 0.72, 1.0, 2.1, 0.12, 44] },
      rat: (B, quelle) => [
        [
          'tipp',
          'ufer-traenke',
          'Vogeltränke: höchstens 5 cm tief mit rauem Rand, drei Schritte Abstand zum nächsten Busch.',
          'So kommen die Vögel hinein und heraus, und die Katze kann sich nicht anschleichen. Im Sommer alle zwei Tage frisches Wasser und ausbürsten, sonst stecken sich die Vögel gegenseitig an; ein flacher Stein in der Mitte hilft auch Bienen beim Trinken.',
        ],
        FREI(quelle),
      ],
    },
  ];
};
