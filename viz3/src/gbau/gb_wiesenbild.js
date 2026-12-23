// ===================== natur-flaechen 12: a meadow from a few steps away (GBWIESENBILD, pure) =====================
// The style gardens have meadows of fifty to a hundred square metres and more, seen from above. Built leaf by leaf they cost a hundred thousand
// triangles each, and their leafy foot closed into a dark mat. So only the flowers along the rim – where one walks – are built leaf by leaf
// (gb_bausatz.js). Further in stand light ones: a thin stem, a head from a sheet of painted flowers, a tuft of fine grass – three triangles to a
// flower instead of twenty, twice as many flowers, and between them one sees the sunlit ground. The same sheet makes the daisies in a lawn.
//   GBWIESENBILD.bild()                                  { n, px } the sheet (RGBA, n × n): heads from above, spikes, panicles, tufts of grass
//   GBWIESENBILD.netz({ liste, halme }, { tag, schnitt })  → { pos, nor, uv, col, wind, idx, n, stiele } as GBBAUSATZ.netz
//       liste: [{ art, x, y, h, k }] flowers and grasses · halme: [{ x, y, h, k }] tufts of grass
//   GBWIESENBILD.KLEIN                                   the flowers of a lawn: daisy, white clover, speedwell, self-heal, dandelion
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { GBGRUEN } from './gb_gruen.js';
export const GBWIESENBILD = (() => {
  const { sin, cos, PI, min, max, floor, sqrt, hypot, round } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    N = 512,
    T = 128, // a picture
    M = 4; // so far from its edge it is used
  // ---------------- the sheet ----------------
  const ORT = {
    voll: 0,
    margerite: 1,
    mohn: 2,
    kornblume: 3,
    dolde: 4,
    hahnenfuss: 5,
    klee: 6,
    glocke: 7,
    rispe: 8,
    knaul: 9,
    busch1: 10,
    busch2: 11,
    stern: 12,
    gaense: 13,
    ehrenpreis: 14,
    loewenzahn: 15,
  };
  let BILD = null;
  // (da: painted already, beside the page – v26-fluss, gbau/gb_entwurf.js)
  function bild(da) {
    if (BILD) return BILD;
    if (da) return (BILD = da);
    const F = new Float32Array(T * T * 4),
      px = new Uint8Array(N * N * 4);
    let s = 7;
    const R = () => {
      s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d);
      s = Math.imul(s ^ (s >>> 12), 0x297a2d39);
      s ^= s >>> 15;
      return (s >>> 0) / 4294967296;
    };
    // a brush stroke from a to b in a picture of −1 … 1 (v up): half widths w0, w1, colours c0, c1, lighter in its middle by `rund`
    const strich = (x0, y0, x1, y1, w0, w1, c0, c1 = c0, rund = 0.16) => {
      const h = T / 2,
        w = max(w0, w1) + 1.2 / h,
        i0 = max(0, floor((min(x0, x1) - w + 1) * h)),
        i1 = min(T - 1, floor((max(x0, x1) + w + 1) * h)),
        j0 = max(0, floor((min(y0, y1) - w + 1) * h)),
        j1 = min(T - 1, floor((max(y0, y1) + w + 1) * h)),
        dx = x1 - x0,
        dy = y1 - y0,
        l2 = dx * dx + dy * dy || 1e-9;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = (i + 0.5) / h - 1,
            y = (j + 0.5) / h - 1,
            t = clamp(((x - x0) * dx + (y - y0) * dy) / l2, 0, 1),
            d = hypot(x - x0 - dx * t, y - y0 - dy * t),
            b = w0 + (w1 - w0) * t,
            a = clamp((b - d) * h + 0.5, 0, 1) * min(1, b * h * 1.4);
          if (a <= 0) continue;
          const o = (j * T + i) * 4,
            f = 1 - rund * (d / (b || 1)) * (d / (b || 1)),
            q = a + F[o + 3] * (1 - a);
          for (let k = 0; k < 3; k++)
            F[o + k] = ((c0[k] + (c1[k] - c0[k]) * t) * f * a + F[o + k] * F[o + 3] * (1 - a)) / q;
          F[o + 3] = q;
        }
    };
    const punkt = (x, y, r, c, rund = 0.2) => strich(x, y, x, y, r, r, c, c, rund);
    // a blade that bends over: root, direction, length, width, how far it bends
    const halm = (x, y, w, l, b, biegt, c0, c1) => {
      const n = 7;
      let X = x,
        Y = y,
        a = w;
      for (let i = 0; i < n; i++) {
        const u = X + (sin(a) * l) / n,
          v = Y + (cos(a) * l) / n,
          t = i / n,
          f = [0, 1, 2].map(k => c0[k] + (c1[k] - c0[k]) * t),
          g = [0, 1, 2].map(k => c0[k] + (c1[k] - c0[k]) * (t + 1 / n));
        strich(X, Y, u, v, b * (1 - t * 0.8), b * (1 - (t + 1 / n) * 0.8), f, g, 0.1);
        X = u;
        Y = v;
        a += (biegt * (0.4 + t * 1.6)) / n;
      }
    };
    const rad = (n, f) => {
      for (let i = 0; i < n; i++) f((i / n) * 2 * PI, i);
    };
    const MALE = {
      voll() {
        for (let i = 0; i < F.length; i++) F[i] = 1;
      },
      margerite() {
        rad(19, (a, i) => {
          const w = a + (R() - 0.5) * 0.08,
            l = 0.81 + 0.08 * R(),
            g = 0.94 + 0.06 * R();
          strich(
            cos(w) * 0.2,
            sin(w) * 0.2,
            cos(w) * l,
            sin(w) * l,
            0.055,
            0.086,
            [0.8 * g, 0.8 * g, 0.74 * g],
            [0.985 * g, 0.98 * g, 0.95 * g],
            i % 2 ? 0.1 : 0.2
          );
        });
        punkt(0, 0, 0.27, [0.93, 0.69, 0.1], 0.3);
        for (let i = 0; i < 60; i++) {
          const r = 0.25 * sqrt(i / 60);
          punkt(cos(i * 2.4) * r, sin(i * 2.4) * r, 0.022, i % 3 ? [0.97, 0.79, 0.2] : [0.78, 0.5, 0.06], 0.4);
        }
      },
      mohn() {
        for (const [a, r, g] of [
          [0.3, 0.53, 0.9],
          [3.4, 0.53, 0.9],
          [1.9, 0.52, 1.04],
          [5.0, 0.52, 1.04],
        ]) {
          for (let i = 0; i < 15; i++) {
            const w = a + (i / 14 - 0.5) * 1.75,
              l = 0.8 + 0.06 * sin(i * 2.7 + a) + 0.03 * R(),
              f = g * (0.86 + 0.16 * R());
            strich(
              cos(w) * 0.12,
              sin(w) * 0.12,
              cos(w) * l,
              sin(w) * l,
              0.05,
              r * 0.2,
              [0.62 * f, 0.08 * f, 0.05 * f],
              [0.92 * f, 0.22 * f, 0.13 * f],
              0.05
            );
          }
          punkt(cos(a) * 0.27, sin(a) * 0.27, 0.1, [0.13, 0.05, 0.07], 0.1);
        }
        for (let i = 0; i < 34; i++)
          punkt(cos(i * 2.4) * (0.15 + 0.1 * R()), sin(i * 2.4) * (0.15 + 0.1 * R()), 0.022, [0.12, 0.08, 0.12], 0.1);
        punkt(0, 0, 0.12, [0.45, 0.5, 0.3], 0.3);
      },
      kornblume() {
        rad(9, a => {
          const w = a + (R() - 0.5) * 0.15,
            g = 0.9 + 0.2 * R(),
            c0 = [0.2 * g, 0.26 * g, 0.66 * g],
            c1 = [0.34 * g, 0.48 * g, 0.93 * g];
          strich(cos(w) * 0.18, sin(w) * 0.18, cos(w) * 0.62, sin(w) * 0.62, 0.03, 0.12, c0, c1);
          for (const d of [-0.27, -0.09, 0.09, 0.27])
            strich(cos(w) * 0.55, sin(w) * 0.55, cos(w + d) * 0.94, sin(w + d) * 0.94, 0.07, 0.035, c1, c1, 0.1);
        });
        for (let i = 0; i < 40; i++) {
          const r = 0.3 * sqrt(i / 40);
          strich(
            cos(i * 2.4) * r * 0.5,
            sin(i * 2.4) * r * 0.5,
            cos(i * 2.4) * r,
            sin(i * 2.4) * r,
            0.02,
            0.03,
            [0.28, 0.16, 0.46],
            i % 3 ? [0.44, 0.28, 0.68] : [0.8, 0.72, 0.88]
          );
        }
      },
      dolde() {
        for (let i = 0; i < 15; i++) {
          const r = 0.76 * sqrt((i + 0.3) / 15),
            x = cos(i * 2.4) * r,
            y = sin(i * 2.4) * r;
          strich(0, 0, x, y, 0.018, 0.018, [0.5, 0.58, 0.36]);
          for (let j = 0; j < 9; j++) {
            const q = 0.15 * sqrt((j + 0.2) / 9),
              g = 0.9 + 0.1 * R();
            punkt(x + cos(j * 2.4 + i) * q, y + sin(j * 2.4 + i) * q, 0.052, [0.97 * g, 0.955 * g, 0.9 * g], 0.25);
            if (j % 3 === 0) punkt(x + cos(j * 2.4 + i) * q, y + sin(j * 2.4 + i) * q, 0.014, [0.75, 0.74, 0.55], 0);
          }
        }
      },
      hahnenfuss() {
        rad(5, a => {
          const g = 0.94 + 0.08 * R();
          punkt(cos(a) * 0.5, sin(a) * 0.5, 0.4, [0.97 * g, 0.79 * g, 0.09], 0.14);
          strich(
            cos(a) * 0.24,
            sin(a) * 0.24,
            cos(a) * 0.62,
            sin(a) * 0.62,
            0.05,
            0.2,
            [0.94, 0.76, 0.1],
            [0.985, 0.83, 0.16],
            0.05
          );
        });
        for (let i = 0; i < 30; i++)
          punkt(
            cos(i * 2.4) * 0.24 * sqrt(i / 30),
            sin(i * 2.4) * 0.24 * sqrt(i / 30),
            0.03,
            i < 9 ? [0.62, 0.68, 0.2] : [0.95, 0.77, 0.16],
            0.3
          );
      },
      klee() {
        for (let i = 0; i < 110; i++) {
          const q = 1 - i / 110,
            r = 0.86 * sqrt(q),
            a = i * 2.4,
            g = 0.72 + 0.3 * (1 - q) + 0.12 * R();
          strich(
            cos(a) * r * 0.72,
            sin(a) * r * 0.72,
            cos(a) * r,
            sin(a) * r,
            0.035,
            0.06,
            [0.62 * g, 0.22 * g, 0.42 * g],
            [0.98 * g, 0.62 * g, 0.78 * g],
            0.3
          );
        }
      },
      glocke() {
        strich(0, -1, 0.05, 0.92, 0.022, 0.014, [0.42, 0.52, 0.28]);
        [-0.46, -0.2, 0.04, 0.27, 0.48, 0.67].forEach((v, i) => {
          const e = i % 2 ? 1 : -1,
            f = 1 - i * 0.09,
            g = 0.92 + 0.14 * R();
          strich(0.02, v + 0.1, e * 0.17 * f, v + 0.12, 0.012, 0.012, [0.42, 0.52, 0.28]);
          strich(
            e * 0.17 * f,
            v + 0.12,
            e * 0.34 * f,
            v - 0.14 * f,
            0.05 * f,
            0.17 * f,
            [0.36 * g, 0.31 * g, 0.66 * g],
            [0.62 * g, 0.57 * g, 0.92 * g],
            0.3
          );
        });
      },
      // v25-blick: panicles as they are – a thread of a stalk, whorls of hair-thin branches, longer below, each with a few narrow spikelets hanging out at its end;
      // air between them. They were cobs of thick grains, straw-white in June
      rispe() {
        const G = [0.5, 0.55, 0.33];
        strich(0, -1, 0.02, 0.25, 0.013, 0.01, G);
        strich(0.02, 0.25, 0.09, 0.94, 0.01, 0.004, G, [0.66, 0.62, 0.42]);
        const ast = (x, y, e, l, hoch) => {
          const x1 = x + e * l * 0.62,
            y1 = y + l * hoch,
            x2 = x1 + e * l * 0.38,
            y2 = y1 + l * (hoch * 0.35 - 0.12);
          strich(x, y, x1, y1, 0.005, 0.0045, G, [0.6, 0.58, 0.38]);
          strich(x1, y1, x2, y2, 0.0045, 0.004, [0.6, 0.58, 0.38]);
          const n = max(3, round(l * 12));
          for (let q = 0; q < n; q++) {
            const t = 0.34 + (0.66 * (q + 0.5 * R())) / n,
              X = t < 0.62 ? x + ((x1 - x) * t) / 0.62 : x1 + ((x2 - x1) * (t - 0.62)) / 0.38,
              Y = t < 0.62 ? y + ((y1 - y) * t) / 0.62 : y1 + ((y2 - y1) * (t - 0.62)) / 0.38,
              g = 0.8 + 0.34 * R(),
              rot = R() < 0.35 ? 0.07 : 0; // (a breath of violet on some)
            strich(
              X,
              Y,
              X + e * (0.012 + 0.03 * R()),
              Y - 0.04 - 0.05 * R(),
              0.011,
              0.021,
              [0.62 * g, 0.59 * g, 0.38 * g],
              [(0.8 + rot * 0.4) * g, (0.74 - rot) * g, (0.5 + rot) * g],
              0.28
            );
          }
        };
        for (let i = 0; i < 10; i++) {
          const t = i / 9.4,
            v = -0.5 + 1.3 * t,
            l = 0.6 * Math.pow(1 - t, 0.75) + 0.1,
            m = i > 7 ? 2 : 4;
          for (let q = 0; q < m; q++)
            ast(
              0.012 + 0.07 * max(0, t - 0.4),
              v + 0.03 * q,
              (q + i) % 2 ? 1 : -1,
              l * (0.42 + 0.58 * R()),
              0.42 + 0.55 * R()
            );
        }
        for (let q = 0; q < 4; q++) punkt(0.07 + 0.012 * q, 0.8 + 0.035 * q, 0.014, [0.68, 0.62, 0.42], 0.3);
      },
      // … cock's-foot: thick little bunches on one side, one of them on a longer branch below
      knaul() {
        const G = [0.5, 0.56, 0.34];
        strich(0, -1, 0.02, 0.3, 0.014, 0.011, G);
        strich(0.02, 0.3, 0.05, 0.86, 0.01, 0.005, G);
        const bund = (x, y, r, w) => {
          for (let i = 0; i < 22; i++) {
            const a = w + (R() - 0.5) * 1.5,
              l = r * (0.5 + 0.6 * R()),
              g = 0.76 + 0.34 * R(),
              u = x + (R() - 0.5) * r * 0.7,
              v = y + (R() - 0.5) * r * 0.9;
            strich(
              u,
              v,
              u + sin(a) * l,
              v + cos(a) * l,
              0.021,
              0.011,
              [0.58 * g, 0.6 * g, 0.38 * g],
              [0.78 * g, 0.7 * g, 0.52 * g],
              0.3
            );
          }
        };
        strich(0.01, -0.28, 0.24, 0.04, 0.008, 0.006, G);
        bund(0.26, 0.08, 0.13, 0.5);
        [0.2, 0.36, 0.52, 0.68, 0.8].forEach((v, i) =>
          bund(0.03 + 0.07 * (i % 2 ? -0.4 : 1) * (1 - i / 6), v, 0.15 - 0.018 * i, 0.25)
        );
      },
      busch(n, k) {
        // blades from one foot, light at their tips; the lighter ones in front
        for (let i = 0; i < n; i++) {
          const w = (R() - 0.5) * 1.1,
            g = 0.62 + (0.32 * i) / n + 0.08 * R();
          halm(
            (R() - 0.5) * 0.34,
            -1,
            w * 0.55,
            1.25 + 0.72 * R() * k,
            0.017 + 0.012 * R(),
            w * 1.25,
            [0.6 * g, 0.72 * g, 0.5 * g],
            [1.08 * g, 1.06 * g, 0.86 * g]
          );
        }
      },
      busch1: () => MALE.busch(46, 1),
      busch2: () => MALE.busch(38, 0.9),
      stern() {
        for (let i = 0; i < 74; i++) {
          const a = i * 2.4,
            r = 0.3 * R(),
            g = 0.66 + (0.28 * i) / 74 + 0.08 * R();
          halm(
            cos(a) * r,
            sin(a) * r,
            PI / 2 - a + (R() - 0.5) * 0.7,
            0.35 + 0.4 * R(),
            0.018 + 0.012 * R(),
            (R() - 0.5) * 1.4,
            [0.66 * g, 0.76 * g, 0.54 * g],
            [1.06 * g, 1.05 * g, 0.85 * g]
          );
        }
      },
      gaense() {
        rad(34, (a, i) => {
          const w = a + (R() - 0.5) * 0.06,
            l = i % 2 ? 0.93 : 0.84,
            g = 0.93 + 0.07 * R();
          strich(
            cos(w) * 0.2,
            sin(w) * 0.2,
            cos(w) * l,
            sin(w) * l,
            0.03,
            0.055,
            [0.86 * g, 0.86 * g, 0.8 * g],
            [0.99 * g, 0.93 * g, 0.93 * g],
            0.2
          );
        });
        punkt(0, 0, 0.32, [0.95, 0.75, 0.13], 0.35);
        for (let i = 0; i < 46; i++)
          punkt(
            cos(i * 2.4) * 0.3 * sqrt(i / 46),
            sin(i * 2.4) * 0.3 * sqrt(i / 46),
            0.026,
            i % 2 ? [0.99, 0.85, 0.25] : [0.84, 0.6, 0.08],
            0.3
          );
      },
      ehrenpreis() {
        rad(4, (a, i) => {
          punkt(cos(a) * 0.46, sin(a) * 0.46, i === 3 ? 0.3 : 0.4, [0.36, 0.5, 0.92], 0.15);
          for (let j = -2; j <= 2; j++)
            strich(
              cos(a) * 0.2,
              sin(a) * 0.2,
              cos(a + j * 0.22) * 0.72,
              sin(a + j * 0.22) * 0.72,
              0.012,
              0.01,
              [0.2, 0.26, 0.68]
            );
        });
        punkt(0, 0, 0.17, [0.95, 0.97, 0.96], 0.1);
      },
      loewenzahn() {
        for (let i = 0; i < 120; i++) {
          const q = 1 - i / 120,
            r = 0.92 * sqrt(q),
            a = i * 2.4,
            g = 0.86 + 0.14 * (1 - q) + 0.06 * R();
          strich(
            cos(a) * r * 0.3,
            sin(a) * r * 0.3,
            cos(a) * r,
            sin(a) * r,
            0.02,
            0.045,
            [0.88 * g, 0.62 * g, 0.03],
            [0.99 * g, 0.8 * g, 0.08],
            0.2
          );
        }
      },
    };
    for (const [id, ort] of Object.entries(ORT)) {
      F.fill(0);
      s = 7 + ort * 131;
      MALE[id]();
      // what is cut away keeps the picture's mean colour: small in the distance no dark rim creeps in
      const m = [0, 0, 0];
      let g = 0;
      for (let i = 0; i < F.length; i += 4) {
        g += F[i + 3];
        for (let k = 0; k < 3; k++) m[k] += F[i + k] * F[i + 3];
      }
      const X = (ort % 4) * T,
        Y = floor(ort / 4) * T;
      for (let j = 0; j < T; j++)
        for (let i = 0; i < T; i++) {
          const o = (j * T + i) * 4,
            p = ((Y + j) * N + X + i) * 4,
            a = F[o + 3];
          for (let k = 0; k < 3; k++)
            px[p + k] = 255 * clamp(a > 0 ? F[o + k] * a + (m[k] / g) * (1 - a) : m[k] / g, 0, 1);
          px[p + 3] = 255 * a;
        }
    }
    return (BILD = { n: N, px });
  }

  // ---------------- the flowers ----------------
  const lin = GBGRUEN.lin,
    AR = GBGRUEN.ARTEN;
  // the picture of a kind's head, how many heads a plant has, how they lie: 0 upright cards, 1 seen from above
  const KOPF = {
    w_mohn: ['mohn', 3, 1],
    w_kornblume: ['kornblume', 4, 1],
    w_margerite: ['margerite', 4, 1],
    w_schafgarbe: ['dolde', 3, 1],
    w_hahnenfuss: ['hahnenfuss', 5, 1],
    w_glockenblume: ['glocke', 3, 0],
    w_rotklee: ['klee', 4, 1],
    w_moehre: ['dolde', 3, 1],
    w_rispe: ['rispe', 4, 0],
    w_knaul: ['knaul', 3, 0],
  };
  // how deep a head's bowl is, in half widths
  const TIEF = { mohn: 0.5, hahnenfuss: 0.42 };
  // what blooms in a mown lawn, close to the ground: height, heads, half a head's width, its colour (over the picture), days in bloom
  const KLEIN = {
    gaense: { bild: 'gaense', h: 0.075, n: 5, r: 0.0145, b: 0.11, bl: [[88, 305]] },
    weissklee: { bild: 'klee', h: 0.085, n: 4, r: 0.014, b: 0.13, ton: [1.12, 1.75, 1.3], bl: [[142, 262]] },
    ehrenpreis: { bild: 'ehrenpreis', h: 0.06, n: 9, r: 0.0078, b: 0.11, bl: [[108, 176]] },
    braunelle: { bild: 'klee', h: 0.08, n: 4, r: 0.011, b: 0.1, ton: [0.55, 0.62, 1.05], bl: [[168, 256]] },
    loewenzahn: {
      bild: 'loewenzahn',
      h: 0.09,
      n: 2,
      r: 0.021,
      b: 0.08,
      bl: [
        [98, 142, 1],
        [225, 270, 0.2],
      ],
    },
  };
  const blueht = (Z, d) => {
    let b = 0;
    for (const [v, z, s = 1] of Z) b = max(b, s * clamp((d - v + 5) / 11, 0, 1) * clamp((z + 5 - d) / 14, 0, 1));
    return b;
  };
  const h01 = (k, s) => {
    let x = Math.imul((k | 0) ^ Math.imul(s, 0x9e3779b1), 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  };
  // how far the wind moves a place z metres up (as gb_gruen.js)
  const wiegen = (z, weich) => z * z * weich * 0.55 + z * 0.05;

  function netz(p, o = {}) {
    const tag = round(o.tag ?? 160),
      cut = o.schnitt ? o.schnitt.filter(c => c <= tag) : [],
      nach = cut.length ? tag - cut[cut.length - 1] : 999,
      // (v25-blick: short through the winter, as gb_gruen.js)
      wuchs =
        o.schnitt && o.schnitt.length > 1 && tag < 150
          ? clamp((tag - 80) / 62, 0, 1)
          : nach > 200
            ? 1
            : cut.length > 1
              ? 0
              : clamp((nach - 6) / 52, 0, 1),
      jahr = LAUBREIN.boden(tag),
      liste = p.liste || [],
      halme = p.halme || [];
    // at most: a plant has twelve heads of five triangles and two cards of blades, a tuft three cards
    const EC = liste.length * (12 * 8 + 8) + halme.length * 12,
      pos = new Float32Array(EC * 3),
      nor = new Float32Array(EC * 3),
      uv = new Float32Array(EC * 2),
      col = new Float32Array(EC * 4),
      wind = new Float32Array(EC),
      idx = new Uint32Array(liste.length * (12 * 15 + 12) + halme.length * 18),
      stiele = new Float32Array((liste.length + halme.length) * 4);
    let v = 0,
      t = 0,
      st = 0;
    const ecke = (x, y, z, nx, ny, nz, u, w, c, f, wd) => {
      pos[v * 3] = x;
      pos[v * 3 + 1] = z;
      pos[v * 3 + 2] = -y;
      nor[v * 3] = nx;
      nor[v * 3 + 1] = nz;
      nor[v * 3 + 2] = -ny;
      uv[v * 2] = u;
      uv[v * 2 + 1] = w;
      col[v * 4] = c[0] * f;
      col[v * 4 + 1] = c[1] * f;
      col[v * 4 + 2] = c[2] * f;
      col[v * 4 + 3] = 1;
      wind[v] = wd;
      return v++;
    };
    const ort = id => {
      const q = ORT[id];
      return [((q % 4) * T + M) / N, (floor(q / 4) * T + M) / N, (T - 2 * M) / N];
    };
    // a card: its middle m, half its sides a and b (vectors), normal, picture, colours below and above
    const karte = (m, a, b, n, bi, c0, f0, c1, f1, w0, w1) => {
      const q = ort(bi),
        i = v;
      ecke(m[0] - a[0] - b[0], m[1] - a[1] - b[1], m[2] - a[2] - b[2], n[0], n[1], n[2], q[0], q[1], c0, f0, w0);
      ecke(m[0] + a[0] - b[0], m[1] + a[1] - b[1], m[2] + a[2] - b[2], n[0], n[1], n[2], q[0] + q[2], q[1], c0, f0, w0);
      ecke(
        m[0] + a[0] + b[0],
        m[1] + a[1] + b[1],
        m[2] + a[2] + b[2],
        n[0],
        n[1],
        n[2],
        q[0] + q[2],
        q[1] + q[2],
        c1,
        f1,
        w1
      );
      ecke(m[0] - a[0] + b[0], m[1] - a[1] + b[1], m[2] - a[2] + b[2], n[0], n[1], n[2], q[0], q[1] + q[2], c1, f1, w1);
      idx[t++] = i;
      idx[t++] = i + 1;
      idx[t++] = i + 2;
      idx[t++] = i;
      idx[t++] = i + 2;
      idx[t++] = i + 3;
    };
    // a bowl of petals: four triangles round a middle that lies deeper
    const schale = (m, a, b, n, tief, bi, f0, wd) => {
      const q = ort(bi),
        i = v,
        k = 0.62;
      ecke(
        m[0] - n[0] * tief,
        m[1] - n[1] * tief,
        m[2] - n[2] * tief,
        n[0] * 0.4,
        n[1] * 0.4,
        1,
        q[0] + q[2] / 2,
        q[1] + q[2] / 2,
        EINS,
        f0 * 0.9,
        wd
      );
      for (const [s, t2] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        // (each corner's light: the bowl opens towards it)
        const x = m[0] + a[0] * s + b[0] * t2,
          y = m[1] + a[1] * s + b[1] * t2,
          z = m[2] + a[2] * s + b[2] * t2;
        ecke(
          x,
          y,
          z,
          n[0] * k - (x - m[0]) * 6,
          n[1] * k - (y - m[1]) * 6,
          1,
          q[0] + (q[2] * (s + 1)) / 2,
          q[1] + (q[2] * (t2 + 1)) / 2,
          EINS,
          f0,
          wd
        );
      }
      for (let j = 0; j < 4; j++) {
        idx[t++] = i;
        idx[t++] = i + 1 + j;
        idx[t++] = i + 1 + ((j + 1) % 4);
      }
    };
    const EINS = [1, 1, 1],
      VO = ort('voll'),
      vu = VO[0] + VO[2] / 2,
      vv = VO[1] + VO[2] / 2,
      SAAT = lin('#8d7650'),
      STROH = lin('#c9b27c'),
      // grass: sunlit green to straw, in winter dull like the lawn round it
      welk = (c, tr) => c.map((e, i) => e + (STROH[i] - e) * tr),
      fahl = c => {
        const l = (0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]) * 0.86,
          k = 0.85 * jahr.k;
        return c.map((e, i) => e + (l * (0.3 + 0.7 * jahr.ton[i]) - e) * k); // (v25-blick: dry grass is pale, not ochre)
      },
      // (v25-blick: nearer to the blades of the sward they stand in – they were pale tussocks on a green ground)
      G0 = fahl(lin('#7d984a')),
      G1 = fahl(lin('#a5b468'));
    const plan = (x, y, v0) => {
      stiele[st++] = v0;
      stiele[st++] = v - v0;
      stiele[st++] = x;
      stiele[st++] = y;
    };
    for (const e of halme) {
      const v0 = v,
        r = h01(e.k, 1),
        a0 = r * PI,
        hoch = 0.3 * e.h * (0.75 + 0.5 * h01(e.k, 2)) * (0.3 + 0.7 * wuchs) * (1 - 0.35 * jahr.k),
        breit = 0.21 * e.h * (0.85 + 0.3 * h01(e.k, 3)),
        f = 0.88 + 0.24 * h01(e.k, 4),
        g = h01(e.k, 5);
      for (let i = 0; i < 2; i++) {
        const w = a0 + i * (PI / 2 + 0.35 * (r - 0.5)),
          c = cos(w),
          s = sin(w);
        karte(
          [e.x, e.y, hoch / 2 - 0.01],
          [c * breit, s * breit, 0],
          [-s * 0.12 * hoch * (g - 0.5), c * 0.12 * hoch * (g - 0.5), hoch / 2],
          [0, 0, 1],
          (i + (g > 0.5 ? 1 : 0)) % 2 ? 'busch1' : 'busch2',
          G0,
          f * 0.86,
          G1,
          f,
          0,
          wiegen(hoch, 1.4)
        );
      }
      const w = a0 * 2.7,
        q = breit * 1.15,
        kx = (g - 0.5) * 0.3,
        ky = (h01(e.k, 6) - 0.5) * 0.3;
      karte(
        [e.x, e.y, 0.035 + 0.05 * hoch],
        [cos(w) * q, sin(w) * q, cos(w) * q * kx + sin(w) * q * ky],
        [-sin(w) * q, cos(w) * q, -sin(w) * q * kx + cos(w) * q * ky],
        [0, 0, 1],
        'stern',
        G0,
        f,
        G1,
        f * 0.96,
        0,
        0
      );
      plan(e.x, e.y, v0);
    }
    for (const e of liste) {
      const v0 = v,
        KL = KLEIN[e.art],
        A = KL || AR[e.art];
      if (!A) continue;
      const d = tag + (h01(e.k, 7) - 0.5) * 9,
        s = KL ? { g: 1, bl: blueht(KL.bl, d), sa: 0, tr: 0 } : GBGRUEN.stufe(e.art, tag, e.k | 0);
      if (!s || s.g < 0.04 || (!KL && wuchs < 0.12)) continue;
      const [bi, n0, oben] = KL ? [KL.bild, KL.n, 1] : KOPF[e.art] || ['dolde', 3, 1],
        n = max(1, round(n0 * (0.75 + 0.5 * h01(e.k, 8)))),
        H = A.h * (e.h || 1) * (0.88 + 0.24 * h01(e.k, 9)) * s.g * (KL ? 1 : 0.35 + 0.65 * wuchs),
        gras = e.art === 'w_rispe' || e.art === 'w_knaul',
        weich = A.weich || 1,
        a0 = h01(e.k, 10) * 6.2832,
        f = 0.9 + 0.2 * h01(e.k, 11),
        c0 = KL ? G0 : welk(lin(A.gruen), s.tr),
        c1 = KL ? G1 : welk(lin(A.spitzen || A.gruen), s.tr);
      // leaves: one low card of blades, a grass has a second
      if (!KL)
        for (let i = 0; i < (gras ? 2 : 1); i++) {
          const w = a0 + 1.3 + i * 1.7,
            hb = H * (gras ? 0.62 : 0.5),
            b = gras ? 0.17 : 0.09;
          karte(
            [e.x, e.y, hb / 2 - 0.01],
            [cos(w) * b, sin(w) * b, 0],
            [0, 0, hb / 2],
            [0, 0, 1],
            i ? 'busch2' : 'busch1',
            welk(G0, 0.6 * s.tr),
            f * 0.9,
            welk(G1, 0.6 * s.tr),
            f,
            0,
            wiegen(hb, weich)
          );
        }
      for (let i = 0; i < n; i++) {
        const w = a0 + i * 2.4 + 0.6 * h01(e.k, 20 + i),
          ne = KL ? 0 : (A.neig ?? 0.25) * (0.35 + 0.9 * h01(e.k, 30 + i)),
          hh = H * (0.78 + 0.26 * h01(e.k, 40 + i)),
          aus = KL ? KL.b * sqrt(h01(e.k, 50 + i)) : 0.02,
          x0 = e.x + cos(w) * aus,
          y0 = e.y + sin(w) * aus,
          x = x0 + cos(w) * sin(ne) * hh,
          y = y0 + sin(w) * sin(ne) * hh,
          z = hh * cos(ne),
          wd = wiegen(z, weich),
          zust = h01(e.k, 60 + i);
        // its stem: one thin triangle
        const sx = -sin(w + 0.8) * 0.0027,
          sy = cos(w + 0.8) * 0.0027,
          i0 = v;
        ecke(x0 - sx, y0 - sy, 0, 0, 0, 1, vu, vv, c0, f * 0.8, 0);
        ecke(x0 + sx, y0 + sy, 0, 0, 0, 1, vu, vv, c0, f * 0.8, 0);
        ecke(x, y, z, 0, 0, 1, vu, vv, c1, f, wd);
        idx[t++] = i0;
        idx[t++] = i0 + 1;
        idx[t++] = i0 + 2;
        const bl = zust < s.bl,
          sa = !bl && !KL && zust < max(s.sa, s.tr > 0.5 ? 0.6 : 0);
        if (!bl && !sa && !(gras && s.g > 0.7)) continue;
        // … and its head
        const g = 0.9 + 0.2 * h01(e.k, 70 + i),
          c = KL && KL.ton ? KL.ton : bl || gras ? EINS : SAAT;
        if (oben) {
          const r = (KL ? KL.r : (A.kr || 0.025) * 1.12 * (e.h || 1)) * (sa ? 0.55 : 1),
            ki = 0.15 + 0.6 * h01(e.k, 80 + i), // how far it leans, away from the plant's middle
            kn = cos(ki),
            ks = sin(ki),
            dx = cos(w),
            dy = sin(w);
          const tief = sa ? 0 : TIEF[bi] || 0;
          if (tief)
            schale(
              [x, y, z + 0.002],
              [-dy * r, dx * r, 0],
              [dx * kn * r, dy * kn * r, -ks * r],
              [dx * ks, dy * ks, kn],
              r * tief,
              bi,
              g,
              wd
            );
          else
            karte(
              [x, y, z + 0.002],
              [-dy * r, dx * r, 0],
              [dx * kn * r, dy * kn * r, -ks * r],
              [dx * ks * 0.4, dy * ks * 0.4, 1],
              sa ? 'dolde' : bi,
              c,
              g,
              c,
              g,
              wd,
              wd
            );
        } else {
          const l = (gras ? (A.kl || 0.12) * (1.25 + 0.5 * h01(e.k, 90 + i)) : (A.kl || 0.12) * 1.25) * (e.h || 1),
            b = l * (gras ? (e.art === 'w_knaul' ? 0.32 : 0.3 + 0.12 * h01(e.k, 100 + i)) : 0.36),
            q = w + 1.1,
            // v25-blick: a panicle in bloom is grey-green, straw only when it is ripe
            tb = gras
              ? [0, 1, 2].map(
                  u =>
                    [0.8, 0.86, 0.66][u] +
                    ([1, 0.95, 0.8][u] - [0.8, 0.86, 0.66][u]) * clamp(max(sa ? 0.85 : 0, s.tr * 1.6), 0, 1)
                )
              : c;
          karte(
            [x, y, z - l * 0.08],
            [cos(q) * b, sin(q) * b, 0],
            [cos(w) * sin(ne) * l * 0.5, sin(w) * sin(ne) * l * 0.5, l * 0.5],
            [0, 0, 1],
            bi,
            tb,
            g,
            tb,
            g,
            wd * 0.85,
            wd * 1.1
          );
        }
      }
      plan(e.x, e.y, v0);
    }
    return {
      pos: pos.slice(0, v * 3),
      nor: nor.slice(0, v * 3),
      uv: uv.slice(0, v * 2),
      col: col.slice(0, v * 4),
      wind: wind.slice(0, v),
      idx: v > 65535 ? idx.slice(0, t) : new Uint16Array(idx.subarray(0, t)),
      n: t / 3,
      stiele: stiele.slice(0, st),
    };
  }
  return { bild, netz, KLEIN, KOPF, ORT, N, T };
})();
if (typeof window !== 'undefined') window.GBWIESENBILD = GBWIESENBILD;
