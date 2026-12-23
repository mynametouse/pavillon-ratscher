// ===================== natur-klang 3: rain, wind, water and fire as numbers (KLANGWETTER, pure) =====================
// Falko, 22.12.2026 (ticked): „Regen je Dach, Wind je Baum“. What rain sounds like is what it falls on: a sheet of tin rings and drums, tiles hiss, a pane
// drums and tinkles after, taut cloth pats dryly, shingles are dull; and every kind of crown has its own wind: an aspen’s leaves flutter, needles hum, the oak’s dry leaves rattle.
// Each sound is a loop of some seconds without a seam, made once of thousands of drops, leaves, bubbles – in slices, so that no picture waits.
//   KLANGWETTER.schleife(art, dichte)   → { x: Float32Array, weiter(ms) → true when done }    dichte 0 single drops · 1 steady rain · 2 a downpour (rain only)
//   KLANGWETTER.tropfen(auf, R)         one drop falling from the eaves: auf 'stein' | 'boden' | 'wasser' | 'laub' | 'blech' → Float32Array
//   KLANGWETTER.knacken(art, R)         one crack: 'feuer' a log, 'holz' the timber of a house that settles → Float32Array
//   KLANGWETTER.ARTEN                   { art: { db: loudness aim (root mean square), s: seconds } }
import { GGKLANG } from '../gg/gg_schau_klang.js';
export const KLANGWETTER = (() => {
  const SR = GGKLANG.SR,
    T = GGKLANG.TON,
    zw = (R, a, b) => a + (b - a) * R(),
    lw = (R, a, b) => a * Math.pow(b / a, R()),
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // a filter that goes on where it stopped (block by block): f may be a function of the time in seconds
  function filt(art, f, q) {
    let s1 = 0,
      s2 = 0;
    const fest = typeof f === 'number',
      k = 1 / q;
    let g = 0,
      a1 = 0,
      a2 = 0,
      a3 = 0;
    const set = v => {
      g = Math.tan((Math.PI * clamp(v, 20, SR * 0.45)) / SR);
      a1 = 1 / (1 + g * (g + k));
      a2 = g * a1;
      a3 = g * a2;
    };
    set(fest ? f : f(0));
    return (x, i0, i1) => {
      for (let i = i0; i < i1; i++) {
        if (!fest && (i & 63) === 0) set(f(i / SR));
        const v3 = x[i] - s2,
          v1 = a1 * s1 + a2 * v3,
          v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1;
        s2 = 2 * v2 - s2;
        x[i] = art === 'bp' ? v1 * k : art === 'lp' ? v2 : x[i] - k * v1 - v2;
      }
    };
  }
  const BLOCK = 4096;
  // n little sounds at random times over the loop (they may run on past its end: x is longer, the tail is laid over the beginning)
  function* streue(n, len, R, fn) {
    for (let i = 0; i < n; i++) {
      fn(R() * len, i);
      if ((i & 15) === 15) yield;
    }
  }
  // a bed of noise through filters, its strength from `hub` (a slow swell, periodic over the loop)
  function* bett(x, R, a, filter, hub, len) {
    const y = new Float32Array(BLOCK);
    // (two seconds of run-up so that the filters have settled, and the seam is laid over at the end)
    const F = filter.map(q => filt(...q));
    for (let i = 0; i < x.length; i += BLOCK) {
      const n = Math.min(BLOCK, x.length - i);
      for (let k = 0; k < n; k++) y[k] = R() * 2 - 1;
      for (const f of F) f(y, 0, n);
      // (the swell is slow: worked out every 128 samples, a straight line between)
      let h = hub ? hub((i / SR) % len) : 1;
      for (let k = 0; k < n; k += 128) {
        const m = Math.min(128, n - k),
          h1 = hub ? hub(((i + k + m) / SR) % len) : 1,
          dh = (h1 - h) / m;
        for (let q = 0; q < m; q++, h += dh) x[i + k + q] += y[k + q] * a * h;
      }
      yield;
    }
  }
  // a slow, smooth unrest that closes over the loop: k waves of whole periods
  function welle(R, len, tiefe, von = 1, bis = 5) {
    const W = Array.from({ length: bis - von + 1 }, (_, i) => [
        ((von + i) * 6.2832) / len,
        R() * 6.2832,
        zw(R, 0.5, 1) / Math.sqrt(von + i),
      ]),
      s = W.reduce((a, w) => a + w[2], 0);
    return t => {
      let v = 0;
      for (const [w, p, a] of W) v += a * Math.sin(w * t + p);
      return 1 + (tiefe * v) / s;
    };
  }
  // grains with a heavy tail: most faint, a few loud
  const schwer = (R, p = 3) => 0.1 + 0.9 * Math.pow(R(), p);
  const sgn = R => (R() < 0.5 ? -1 : 1);

  // ---------------- the loops ----------------
  // rain: [drops a second at density 0, 1, 2]
  const RATE = {
    blech: [26, 230, 620],
    ziegel: [30, 520, 1300],
    glas: [20, 170, 460],
    schindel: [24, 300, 800],
    plane: [18, 190, 520],
    wagen: [20, 210, 560],
    gruen: [20, 260, 600],
    laub: [22, 420, 1100],
    wasser: [16, 130, 380],
  };
  const TROPF = {
    // corrugated sheet on battens: a hard tick, the sheet's own ringing, the drum of the field between two battens – every field another one
    // (its spectrum after real rain on tin roofs: broad from 250 Hz to 3 kHz, viz3/extra/natur-klang/QUELLE.md)
    blech(x, R, t) {
      const a = schwer(R, 2.6) * sgn(R),
        f = lw(R, 0.82, 1.24);
      T.mode(x, t, lw(R, 170, 420), 0.17 * a, 0.045, 0.0012);
      T.mode(x, t, lw(R, 420, 1000), 0.3 * a, 0.026, 0.0006);
      T.mode(x, t, 1130 * f, 0.26 * a, 0.03, 0.0004);
      T.mode(x, t, 2350 * lw(R, 0.75, 1.3), 0.3 * a, 0.018, 0.0002);
      T.mode(x, t, lw(R, 3300, 6400), 0.3 * a, 0.009, 0.0001);
      T.mode(x, t, lw(R, 6400, 12500), 0.34 * a, 0.004, 0.00005);
    },
    ziegel(x, R, t) {
      const a = schwer(R, 3) * sgn(R);
      T.mode(x, t, lw(R, 230, 800), 0.36 * a, 0.012, 0.001);
      T.mode(x, t, lw(R, 800, 2100), 0.4 * a, 0.007, 0.0004);
      T.mode(x, t, lw(R, 2300, 4600), 0.24 * a, 0.004, 0.0002);
    },
    // a pane in its frame: the pane drums, and behind it each drop rings for a moment
    glas(x, R, t) {
      const a = schwer(R, 2.4) * sgn(R),
        s = [2480, 3150, 3900][Math.floor(R() * 3)] * zw(R, 0.985, 1.015);
      T.mode(x, t, lw(R, 190, 480), 0.3 * a, 0.03, 0.0012);
      T.mode(x, t, lw(R, 480, 1150), 0.36 * a, 0.018, 0.0006);
      T.mode(x, t, lw(R, 1150, 2500), 0.32 * a, 0.01, 0.0004);
      T.mode(x, t, s, 0.13 * a, 0.04, 0.0003);
      T.mode(x, t, s * 1.83, 0.09 * a, 0.024, 0.0002);
      T.mode(x, t, s * 2.71, 0.05 * a, 0.014, 0.0001);
    },
    // wood under felt or shingles
    schindel(x, R, t) {
      const a = schwer(R, 2.8) * sgn(R);
      T.mode(x, t, lw(R, 120, 250), 0.16 * a, 0.04, 0.002);
      T.mode(x, t, lw(R, 210, 520), 0.36 * a, 0.026, 0.0014);
      T.mode(x, t, lw(R, 520, 1250), 0.38 * a, 0.013, 0.0008);
      T.mode(x, t, lw(R, 1250, 2900), 0.27 * a, 0.006, 0.0004);
      T.mode(x, t, lw(R, 2900, 7000), 0.13 * a, 0.003, 0.0002);
    },
    // taut cloth: a dry pat, brighter than one thinks, and a soft thud below it
    plane(x, R, t) {
      const a = schwer(R, 2.4) * sgn(R);
      T.mode(x, t, lw(R, 100, 190), 0.05 * a, 0.05, 0.003, -0.12);
      T.mode(x, t, lw(R, 280, 800), 0.3 * a, 0.016, 0.0012, -0.08);
      T.mode(x, t, lw(R, 800, 2100), 0.36 * a, 0.009, 0.0005);
      T.mode(x, t, lw(R, 2100, 5600), 0.3 * a, 0.005, 0.0002);
      T.mode(x, t, lw(R, 5600, 10500), 0.2 * a, 0.0025, 0.0001);
    },
    wagen(x, R, t) {
      const a = schwer(R, 2.6) * sgn(R),
        f = lw(R, 0.9, 1.12);
      T.mode(x, t, 385 * f, 0.42 * a, 0.034, 0.001);
      T.mode(x, t, 910 * f, 0.3 * a, 0.022, 0.0006);
      T.mode(x, t, lw(R, 1200, 2300), 0.24 * a, 0.012, 0.0004);
      T.mode(x, t, lw(R, 2300, 5200), 0.2 * a, 0.006, 0.0003);
    },
    gruen(x, R, t) {
      const a = schwer(R, 3) * sgn(R);
      T.mode(x, t, lw(R, 420, 1300), 0.26 * a, 0.007, 0.002);
    },
    // on leaves: a soft pat, a leaf nods
    laub(x, R, t) {
      const a = schwer(R, 3.2) * sgn(R);
      T.mode(x, t, lw(R, 1300, 3200), 0.3 * a, 0.006, 0.0009);
      T.mode(x, t, lw(R, 480, 1000), 0.22 * a, 0.01, 0.0014);
    },
    // on a pond: the bubble each drop leaves sings, higher the smaller it is
    wasser(x, R, t) {
      const a = schwer(R, 2.4),
        f = lw(R, 1500, 6200);
      T.mode(x, t, f, 0.3 * a * Math.pow(1500 / f, 0.3), lw(R, 0.018, 0.05) * Math.pow(2000 / f, 0.3), 0.0015, 0.05);
      T.mode(x, t, lw(R, 2800, 7000), 0.12 * a, 0.003, 0.0003);
    },
  };
  // what lies under the single drops
  const TEPPICH = {
    blech: [
      0.09,
      [
        ['hp', 420, 0.6],
        ['lp', 7000, 0.6],
      ],
    ],
    ziegel: [
      0.5,
      [
        ['bp', 1050, 0.3],
        ['lp', 5200, 0.7],
      ],
    ],
    glas: [0.07, [['bp', 800, 0.4]]],
    schindel: [
      0.17,
      [
        ['lp', 1900, 0.6],
        ['hp', 140, 0.7],
      ],
    ],
    plane: [
      0.07,
      [
        ['bp', 1100, 0.35],
        ['lp', 5200, 0.6],
      ],
    ],
    wagen: [0.1, [['bp', 700, 0.5]]],
    gruen: [
      0.34,
      [
        ['lp', 900, 0.6],
        ['hp', 160, 0.7],
      ],
    ],
    laub: [
      0.24,
      [
        ['bp', 2600, 0.4],
        ['lp', 6000, 0.7],
      ],
    ],
    wasser: [0.1, [['hp', 1600, 0.6]]],
  };
  const BAU = {};
  for (const art of Object.keys(RATE))
    BAU[art] = function* (x, R, len, dichte) {
      const d = clamp(dichte, 0, 2),
        a = RATE[art],
        r = d < 1 ? a[0] * Math.pow(a[1] / a[0], d) : a[1] * Math.pow(a[2] / a[1], d - 1),
        [v, F] = TEPPICH[art];
      yield* streue(Math.round(r * len), len, R, t => TROPF[art](x, R, t));
      if (d > 0.3) yield* bett(x, R, v * Math.pow(d, 1.3) * 0.8, F, welle(R, len, 0.16, 2, 7), len);
    };
  Object.assign(BAU, {
    // broad leaves, green: thousands of soft touches
    *laubwind(x, R, len) {
      yield* bett(
        x,
        R,
        0.4,
        [
          ['bp', welle2(R, len, 2300, 0.18), 0.42],
          ['lp', 7000, 0.6],
        ],
        welle(R, len, 0.42, 2, 9),
        len
      );
      // (the crown as a whole, below the leaves)
      yield* bett(x, R, 0.2, [['bp', welle2(R, len, 560, 0.2), 0.6]], welle(R, len, 0.42, 2, 9), len);
      yield* streue(Math.round(620 * len), len, R, t =>
        T.mode(x, t, lw(R, 1700, 5600), 0.24 * schwer(R, 3) * sgn(R), lw(R, 0.003, 0.011), 0.0008)
      );
    },
    // aspen, birch, willow: each leaf slaps the next, eight to thirteen times a second, in patches that run through the crown
    *flirr(x, R, len) {
      const P = Array.from({ length: 26 }, () => [R() * len, zw(R, 0.35, 1.3), zw(R, 8, 13.5), zw(R, 0.4, 1)]);
      for (const [t0, dauer, takt, v] of P) {
        const n = Math.round(dauer * takt);
        for (let i = 0; i < n; i++) {
          const u = i / n,
            t = (t0 + (i + zw(R, -0.12, 0.12)) / takt + len) % len;
          for (let k = 0; k < 9; k++)
            T.mode(
              x,
              t + R() * 0.03,
              lw(R, 2700, 8200),
              0.3 * v * Math.sin(Math.PI * u) * schwer(R, 2) * sgn(R),
              lw(R, 0.002, 0.007),
              0.0003
            );
        }
        yield;
      }
      yield* bett(x, R, 0.075, [['bp', welle2(R, len, 4300, 0.16), 0.55]], welle(R, len, 0.5, 3, 11), len);
      yield* bett(x, R, 0.1, [['bp', welle2(R, len, 900, 0.2), 0.45]], welle(R, len, 0.45, 2, 9), len);
    },
    // needles: no leaf that slaps – the air itself hums, now higher, now lower, like a far sea
    *nadel(x, R, len) {
      const w = welle(R, len, 0.42, 1, 6);
      yield* bett(
        x,
        R,
        0.9,
        [
          ['bp', welle2(R, len, 640, 0.3), 0.9],
          ['lp', 2100, 0.6],
        ],
        w,
        len
      );
      yield* bett(
        x,
        R,
        0.32,
        [
          ['bp', welle2(R, len, 1500, 0.24), 0.7],
          ['lp', 3000, 0.6],
        ],
        w,
        len
      );
      yield* bett(x, R, 0.045, [['bp', welle2(R, len, 3600, 0.2), 0.6]], w, len);
    },
    // dry leaves that stay on the oak: rattle and scratch
    *trocken(x, R, len) {
      for (let k = 0; k < 30; k++) {
        const t0 = R() * len,
          d = zw(R, 0.25, 0.95),
          n = Math.round(d * zw(R, 90, 210));
        for (let i = 0; i < n; i++) {
          const u = R();
          T.mode(
            x,
            (t0 + u * d) % len,
            lw(R, 1400, 6400),
            0.46 * Math.sin(Math.PI * u) * schwer(R, 3) * sgn(R),
            lw(R, 0.002, 0.012),
            0.0003
          );
        }
        yield;
      }
      yield* bett(x, R, 0.07, [['bp', welle2(R, len, 3100, 0.2), 0.5]], welle(R, len, 0.55, 3, 12), len);
    },
    // bare twigs: a thin sough, now and then one knocks against another
    *kahl(x, R, len) {
      const w = welle(R, len, 0.45, 1, 6);
      yield* bett(x, R, 0.62, [['bp', welle2(R, len, 430, 0.3), 1.6]], w, len);
      yield* bett(x, R, 0.17, [['bp', welle2(R, len, 2400, 0.22), 1.1]], w, len);
      yield* streue(9, len, R, t => {
        T.mode(x, t, lw(R, 800, 2100), 0.16 * schwer(R, 2), 0.02, 0.0004);
        T.mode(x, t + 0.0006, lw(R, 2200, 3900), 0.08, 0.01, 0.0002);
      });
    },
    // reeds and high grass
    *halm(x, R, len) {
      yield* bett(
        x,
        R,
        0.55,
        [
          ['bp', welle2(R, len, 3700, 0.2), 0.5],
          ['hp', 900, 0.7],
        ],
        welle(R, len, 0.6, 3, 10),
        len
      );
      yield* streue(Math.round(150 * len), len, R, t =>
        T.mode(x, t, lw(R, 2200, 7200), 0.12 * schwer(R, 3) * sgn(R), lw(R, 0.003, 0.012), 0.0004)
      );
    },
    // the brook where it runs over a stone or down a step: bubbles of all sizes, the big ones slow and round
    *gurgel(x, R, len) {
      yield* bett(x, R, 0.06, [['bp', welle2(R, len, 1100, 0.2), 0.5]], welle(R, len, 0.3, 3, 14), len);
      yield* streue(Math.round(120 * len), len, R, t => {
        const f = lw(R, 380, 2700);
        T.mode(
          x,
          t,
          f,
          0.3 * schwer(R, 2) * Math.pow(400 / f, 0.28),
          lw(R, 0.016, 0.06) * Math.pow(500 / f, 0.35),
          0.002,
          zw(R, 0.06, 0.22)
        );
      });
      // now and then a gulp
      for (let i = 0; i < len * 0.9; i++) {
        const t = R() * len,
          f = zw(R, 230, 420);
        for (let k = 0; k < 3; k++) T.mode(x, t + k * zw(R, 0.05, 0.09), f * (1 + 0.16 * k), 0.24, 0.09, 0.006, 0.25);
      }
    },
    // the downpipe: water talks in a tube
    *rinne(x, R, len) {
      yield* bett(x, R, 0.3, [['bp', 420, 2.4]], welle(R, len, 0.5, 4, 16), len);
      yield* bett(x, R, 0.1, [['bp', 1250, 1.6]], welle(R, len, 0.5, 4, 16), len);
      yield* streue(Math.round(34 * len), len, R, t => {
        const f = [236, 410, 655, 930][Math.floor(R() * 4)] * zw(R, 0.95, 1.06);
        T.mode(x, t, f, 0.4 * schwer(R, 1.8), zw(R, 0.05, 0.12), 0.003, zw(R, 0.05, 0.3));
      });
    },
    // a fire behind iron: it breathes low, the wood ticks
    *ofen(x, R, len) {
      const w = welle(R, len, 0.4, 2, 9);
      yield* bett(
        x,
        R,
        0.7,
        [
          ['lp', 170, 0.8],
          ['hp', 45, 0.7],
        ],
        w,
        len
      );
      yield* bett(x, R, 0.09, [['bp', 760, 0.6]], w, len);
      yield* streue(Math.round(7 * len), len, R, t =>
        T.mode(x, t, lw(R, 1400, 8800), 1.1 * schwer(R, 2.4) * sgn(R), lw(R, 0.002, 0.01), 0.0001)
      );
    },
    // an open fire: the flames flap low, and bright sparks crackle in bursts – between the two there is little
    *lagerfeuer(x, R, len) {
      const w = welle(R, len, 0.5, 3, 18);
      yield* bett(
        x,
        R,
        0.62,
        [
          ['lp', 210, 0.7],
          ['hp', 55, 0.7],
        ],
        w,
        len
      );
      yield* bett(x, R, 0.035, [['bp', 900, 0.4]], w, len);
      for (let k = 0; k < len * 2.6; k++) {
        const t0 = R() * len,
          n = Math.round(zw(R, 2, 13)),
          v = 0.5 + 0.9 * R();
        for (let i = 0; i < n; i++)
          T.mode(
            x,
            t0 + Math.pow(R(), 1.6) * 0.35,
            R() < 0.12 ? lw(R, 480, 1500) : lw(R, 2400, 12800),
            1.5 * v * schwer(R, 2.6) * sgn(R),
            lw(R, 0.0014, 0.008),
            0.00005
          );
        yield;
      }
    },
  });
  // a pitch that wanders and comes back over the loop
  function welle2(R, len, f, tiefe) {
    const w = welle(R, len, tiefe, 1, 6);
    return t => f * w(t % len);
  }
  const ARTEN = {
    blech: { s: 5, db: -20 },
    ziegel: { s: 5, db: -24 },
    glas: { s: 5, db: -23 },
    schindel: { s: 5, db: -24 },
    plane: { s: 5, db: -22 },
    wagen: { s: 5, db: -22 },
    gruen: { s: 5, db: -30 },
    laub: { s: 5, db: -26 },
    wasser: { s: 5, db: -27 },
    laubwind: { s: 9, db: -22 },
    flirr: { s: 9, db: -22 },
    nadel: { s: 9, db: -22 },
    trocken: { s: 9, db: -22 },
    kahl: { s: 9, db: -24 },
    halm: { s: 8, db: -24 },
    gurgel: { s: 7, db: -24 },
    rinne: { s: 6, db: -26 },
    ofen: { s: 8, db: -26 },
    lagerfeuer: { s: 9, db: -24 },
  };
  function schleife(art, dichte = 1, seed = 1) {
    const A = ARTEN[art];
    if (!A) return null;
    const n = Math.round(A.s * SR),
      m = Math.round(0.35 * SR), // what runs on past the end, and the seam
      y = new Float32Array(n + m),
      R = T.zufall(
        art.length * 97 + art.charCodeAt(0) * 13 + art.charCodeAt(1) + Math.round(dichte * 8) * 1009 + seed * 31
      ),
      x = new Float32Array(n);
    for (let i = 0; i < 5; i++) R();
    const G = BAU[art](y, R, A.s, dichte);
    let teil = 0,
      j = 0,
      e = 0;
    const jetzt = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    return {
      x,
      weiter(ms = 1e9) {
        const t0 = jetzt();
        for (;;) {
          if (teil === 0) {
            if (G.next().done) teil = 1;
          } else if (teil === 1) {
            // the piece past the end faded into the beginning, equal in power: no seam
            const bis = Math.min(n, j + 8192);
            for (; j < bis; j++) {
              let v = y[j];
              if (j < m) {
                const u = j / m;
                v = y[j] * Math.sin((u * Math.PI) / 2) + y[n + j] * Math.cos((u * Math.PI) / 2);
              }
              x[j] = v;
              e += v * v;
            }
            if (j >= n) {
              teil = 2;
              j = 0;
            }
          } else {
            // as loud as it should be – a downpour is louder than single drops –, no peak above 0.95
            const rms = Math.sqrt(e / n) || 1,
              soll = Math.pow(10, (A.db + (RATE[art] ? (dichte - 1) * 7 : 0)) / 20);
            let g = soll / rms;
            const bis = n;
            for (; j < bis; j++) {
              const v = x[j] * g;
              x[j] =
                v > 0.6
                  ? 0.6 + 0.35 * Math.tanh((v - 0.6) / 0.35)
                  : v < -0.6
                    ? -0.6 + 0.35 * Math.tanh((v + 0.6) / 0.35)
                    : v;
            }
            return true;
          }
          if (jetzt() - t0 >= ms) return false;
        }
      },
    };
  }
  // ---------------- single sounds ----------------
  function tropfen(auf, R) {
    const x = new Float32Array(Math.round(0.16 * SR)),
      f = lw(R, 0.85, 1.2);
    if (auf === 'stein') {
      T.rauschen(x, R, 0, 0.006, { art: 'hp', f: 2200, q: 0.7, a: 0.5, env: u => Math.exp(-5 * u) });
      T.mode(x, 0, 1450 * f, 0.4, 0.012, 0.0003);
      T.mode(x, 0.004, lw(R, 2600, 4200), 0.2, 0.022, 0.001, 0.1);
    } else if (auf === 'blech') {
      TROPF.blech(x, () => 0.35 + 0.5 * R(), 0);
    } else if (auf === 'wasser') {
      // „plitsch“: the splash, then the bubble
      T.rauschen(x, R, 0, 0.01, { art: 'hp', f: 2600, q: 0.7, a: 0.24, env: u => Math.exp(-4 * u) });
      T.mode(x, 0.012, lw(R, 620, 1500), 0.55, 0.06, 0.003, zw(R, 0.12, 0.34));
      if (R() < 0.5) T.mode(x, 0.045, lw(R, 1200, 2400), 0.2, 0.03, 0.002, 0.2);
    } else if (auf === 'laub') {
      T.rauschen(x, R, 0, 0.014, { f: 2300 * f, q: 0.7, a: 0.4, env: u => Math.exp(-4 * u) });
      T.mode(x, 0, 760 * f, 0.4, 0.018, 0.001);
    } else {
      T.rauschen(x, R, 0, 0.02, { f: 900 * f, q: 0.7, a: 0.5, env: u => Math.exp(-4 * u) });
      T.mode(x, 0, 240 * f, 0.4, 0.022, 0.0015, -0.2);
      if (R() < 0.4) T.mode(x, 0.014, lw(R, 700, 1500), 0.22, 0.035, 0.003, 0.25);
    }
    return T.fertig(x, { stein: -30, blech: -28, wasser: -27, laub: -33, boden: -35 }[auf] || -34, 0.0002, 0.01);
  }
  function knacken(art, R) {
    const x = new Float32Array(Math.round((art === 'holz' ? 0.3 : 0.22) * SR));
    if (art === 'holz') {
      // the beam eases: a dull tock, sometimes two
      for (let i = 0, t = 0; i < (R() < 0.35 ? 2 : 1); i++, t += zw(R, 0.05, 0.13)) {
        const f = lw(R, 260, 620);
        T.mode(x, t, f, 0.6, 0.05, 0.0005);
        T.mode(x, t, f * 2.6, 0.34, 0.026, 0.0003);
        T.rauschen(x, R, t, 0.005, { art: 'hp', f: 1500, q: 0.7, a: 0.4, env: u => Math.exp(-5 * u) });
      }
      return T.fertig(x, -34, 0.0002, 0.02);
    }
    // a log cracks open, sparks after it
    T.rauschen(x, R, 0, 0.008, { art: 'hp', f: 1100, q: 0.7, a: 1, env: u => Math.exp(-5 * u) });
    for (const f of [430, 1150, 2300, 3700]) T.mode(x, 0, f * zw(R, 0.8, 1.25), 0.34, 0.022, 0.0002);
    T.koerner(x, R, 0.015, 0.17, 3 + Math.floor(R() * 9), {
      dichte: u => Math.exp(-3 * u),
      f: [1500, 6500],
      a: 0.4,
      d: [0.002, 0.009],
    });
    return T.fertig(x, -23, 0.0002, 0.01);
  }
  function ganz(art, dichte, seed) {
    const r = schleife(art, dichte, seed);
    r.weiter();
    return r.x;
  }
  return { SR, ARTEN, RATE, schleife, ganz, tropfen, knacken };
})();
if (typeof window !== 'undefined') window.KLANGWETTER = KLANGWETTER;
