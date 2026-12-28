// ===================== V54: eight plants that had to borrow the model of another one (STAUDEN_G, pure) =====================
// Falko, 28.12.2026, 9:18: „Grundsätzlich möchte ich auch Verbesserungen, die der allgemeine Gartenplaner entwickelt … neue Baumsorten … höherwertige Grafiken … auch im Privatgartenprojekt“. Of
// the sixty plants found for the general planner (grund/klima/arten_neu.js) most have a model here already. A crocus is no small tulip, though, a radish no carrot, and a
// Christmas rose has white bowls: these are built the way they grow, out of the kit's own pictures (gb_staude_a.js … f.js), and serve the beds, the planner and the cards of both pages.
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, wehen } from './gb_staude_a.js';
import { wahl } from './gb_staude_b.js';
import { krone, triebe } from './gb_staude_d.js';
import { breit, kugel, STAUDEN_F } from './gb_staude_f.js';
const { sin, cos, PI, min, sqrt, round, hypot } = Math,
  { clamp, misch, glatt, norm, kreuz, richt } = K,
  P2 = 2 * PI;
const anteil = s => min(1, s.bl + s.kn + s.vb + s.sa),
  gruen = (s, d = 0.14) => (s.R() < s.gelb ? [1.65, 1.15, 0.5, 1] : wie(s.R, d)),
  // a leaf's picture in another green
  um = (f, c) => [f[0] * c[0], f[1] * c[1], f[2] * c[2], f[3]],
  aoVon =
    (h, k = 0.8, tief = 0.24) =>
    (x, y, z) =>
      misch(tief, 1, glatt(0, 0.6, y / h + hypot(x, z) * k));

// the radish's leaf: broad and round at its end, small lobes down the stalk, rough
breit('rad_blatt', 104, 224, {
  stiel: 0.1,
  rib0: 5,
  rib: 0.1,
  n: 7,
  k: 0.45,
  welle: 0.07,
  wn: 34,
  runzel: 1.3,
  c: ['#3d7428', '#63a03e', '#b9cf8c', '#c98a92'],
  prof: t =>
    t > 0.46
      ? sqrt(clamp(1 - ((t - 0.7) / 0.3) ** 2, 0, 1)) ** 0.8
      : 0.16 + 0.3 * Math.abs(sin((t / 0.46) * PI * 2)) * (0.5 + t) + 0.22 * glatt(0.3, 0.46, t),
});

const G = {
  krokus(B, s) {
    const { R, fein, g } = s,
      F = ['#8b69bd', '#eab32c', '#efebf2'][s.v % 3];
    B.ao = aoVon(0.09, 5, 0.42);
    B.wind = wehen(0.1, 0.02);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.um(0, 0.4),
        q = 0.05 * sqrt((i + 0.2) / n),
        o = [cos(a) * q, 0, sin(a) * q];
      for (let j = 0; j < (fein > 0.7 ? 5 : 3); j++) {
        const w = a + j * 1.7,
          l = 0.085 * R.v(0.75, 1.2) * misch(0.3, 1, g);
        B.blatt({
          p: o,
          d: richt(w, R.v(1.0, 1.4)),
          l,
          b: 0.0026,
          zelle: 'riemen',
          f: ton('#4f7a3a', R.v(0.85, 1.1)),
          seg: fein > 0.7 ? 3 : 2,
          bog: R.v(0.4, 1),
          falte: 0.3,
          gl: 0.8,
        });
      }
      if (R() > anteil(s)) continue;
      const w = wahl(s),
        auf = w === 'kn' ? 0.02 : w === 'bl' ? R.v(0.3, 0.72) : 1.1,
        h = 0.058 * R.v(0.85, 1.15) * (w === 'kn' ? 0.75 : 1) * misch(0.4, 1, g),
        P = bogen(o, richt(a, 1.5), h, 2, R.um(0, 0.12)),
        f = ton(F, R.v(0.92, 1.08)),
        N = P.t,
        x = norm(kreuz(N, [1, 0.1, 0])),
        z = kreuz(N, x);
      B.band({ P, r: [0.0019, 0.0021, 0.0028], zelle: 'stiel', f: [ton('#e9e6dc'), ton('#e4dfe4'), mal(f, 0.9)] });
      for (let j = 0; j < 6; j++) {
        const wi = (j / 6) * P2,
          d = [0, 1, 2].map(k => x[k] * cos(wi) + z[k] * sin(wi)),
          e = auf * (j % 2 ? 0.86 : 1);
        B.blatt({
          p: add3(P[2], d, 0.0012),
          d: norm([0, 1, 2].map(k => d[k] * sin(e) + N[k] * cos(e))),
          n: norm([0, 1, 2].map(k => d[k] * cos(e) - N[k] * sin(e))),
          l: 0.037 * (w === 'kn' ? 0.86 : 1),
          b: 0.0112,
          zelle: 'tul_blatt',
          f: mal(f, 0.8),
          f1: f,
          seg: fein > 0.7 ? 3 : 2,
          bog: misch(1.2, 0.4, auf),
          gl: 0.9,
        });
      }
      if (w === 'bl') {
        const c = add3(P[2], N, 0.017);
        B.teller({ c, n: N, r: 0.0062, hoch: 0.5, zelle: 'ros_staub', f: ton('#e07a1c', 1.3), seg: 5 });
        B.offen(add3(P[2], N, 0.03), N, 0.012);
      }
    }
  },
  christrose(B, s) {
    const { R, fein, g } = s,
      n = round(13 * misch(1, fein, 0.4));
    B.ao = aoVon(0.24, 1, 0.26);
    B.wind = wehen(0.28, 0.03);
    // each leaf seven fingers on one stalk, leathery and dark
    for (let i = 0; i < n; i++) {
      const u = sqrt((i + 0.5) / n),
        a = i * 2.39996 + R.um(0, 0.25),
        P = bogen(
          [cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u],
          richt(a, misch(1.4, 0.75, u)),
          misch(0.11, 0.17, u) * misch(0.5, 1, g),
          2,
          0.35
        ),
        aus = [cos(a), 0, sin(a)],
        sei = [-sin(a), 0, cos(a)],
        f = um(wie(R, 0.12), [0.4, 0.54, 0.42]);
      B.band({ P, r: [0.0028, 0.0026, 0.0022], zelle: 'stiel', f: ton('#7d8a58') });
      for (let j = 0; j < 7; j++) {
        const w = (j - 3) * 0.44,
          d = norm(add3(add3([0, 0.18 - 0.05 * Math.abs(j - 3), 0], aus, cos(w)), sei, sin(w))),
          l = 0.105 * (1 - 0.1 * Math.abs(j - 3)) * R.v(0.9, 1.08) * misch(0.5, 1, g);
        B.blatt({
          p: P[2],
          d,
          n: norm(add3([0, 1, 0], aus, 0.25)),
          l,
          b: l * 0.19,
          zelle: 'rud_blatt',
          f: mal(f, 0.9),
          f1: f,
          seg: fein > 0.7 ? 2 : 1,
          bog: 0.5,
          gl: 1.3,
        });
      }
    }
    const m = round(7 * anteil(s) * misch(1, fein, 0.6));
    for (let i = 0; i < m; i++) {
      const a = i * 2.39996 + 1,
        w = wahl(s),
        P = bogen([cos(a) * 0.03, 0, sin(a) * 0.03], richt(a, R.v(1.2, 1.45)), R.v(0.14, 0.21), 3, 0.3),
        N = norm([cos(a) * R.v(0.5, 1), R.v(0.45, 0.8), sin(a) * R.v(0.5, 1)]);
      B.band({ P, r: [0.0032, 0.003, 0.0028, 0.0022], zelle: 'stiel', f: ton('#a8a878') });
      if (w === 'kn') {
        kugel(B, add3(P[3], N, 0.006), N, 0.0095, 'frucht', ton('#eee9e0'), { flach: 1.2, seg: 6 });
        continue;
      }
      // the white bowl turns green as it fades and stays for weeks
      const f = w === 'bl' ? [1.02, 1, 0.98, 1] : [0.62, 0.8, 0.5, 1];
      B.teller({
        c: add3(P[3], N, 0.004),
        n: N,
        r: 0.034 * R.v(0.88, 1.08),
        hoch: 0.16,
        zelle: 'erd_bluete',
        f,
        seg: fein > 0.7 ? 10 : 6,
        w0: i,
        gl: 0.7,
      });
      if (w === 'bl') B.offen(add3(P[3], N, 0.008), N, 0.03);
    }
  },
  bergenie(B, s) {
    const { R, fein } = s,
      winter = clamp(s.tr, 0, 1);
    B.ao = aoVon(0.26, 0.9, 0.22);
    B.wind = wehen(0.4, 0.02);
    // leaves like leather, as large as a hand, close to the ground; some turn red in the cold
    krone(B, s, {
      n: 19,
      grob: 0.5,
      el: [0.6, 1.4],
      stiel: [0.06, 0.1],
      l: [0.13, 0.19],
      b: 0.43,
      zelle: 'koh_blatt',
      f: () => um(wie(R, 0.12), R() < 0.03 + 0.5 * winter ? [1.2, 0.26, 0.2] : [0.34, 0.6, 0.2]),
      sc: '#a5695a',
      sd: 0.0052,
      neig: 0.55,
      mit: 1.1,
      bogen: 0.35,
      falte: 0.1,
      seg: 3,
      fuss: 0.08,
      gl: 1.7,
    });
    triebe(B, s, {
      n: 5 * anteil(s),
      grob: 0.7,
      h: 0.3,
      fuss: 0.05,
      neig: 0.35,
      dick: 0.0048,
      sc: '#a4545a',
      kopf: (P, a, i, w) => {
        const m = fein > 0.7 ? 17 : 9;
        for (let j = 0; j < m; j++) {
          const u = sqrt((j + 0.5) / m),
            q = j * 2.39996,
            e = norm([cos(q) * u, 0.75 - 0.75 * u, sin(q) * u]),
            c = add3(P[3], e, 0.02 + 0.018 * u);
          B.band({ P: [add3(P[3], [0, -0.012, 0]), c], r: 0.0013, zelle: 'stiel', f: ton('#a4545a') });
          B.teller({
            c,
            n: norm(add3(e, [0, -0.15, 0])),
            r: w === 'kn' ? 0.0055 : 0.0105 * R.v(0.9, 1.12),
            hoch: w === 'bl' ? 0.35 : 0.8,
            zelle: 'erd_bluete',
            f: ton(w === 'vb' || w === 'sa' ? '#a8786c' : '#e06aa0', R.v(0.88, 1.12)),
            seg: fein > 0.7 ? 6 : 5,
            w0: j,
            gl: 0.8,
          });
        }
        if (w === 'bl') B.offen(add3(P[3], [0, 0.03, 0]), [cos(a) * 0.4, 1, sin(a) * 0.4], 0.03);
      },
    });
  },
  radieschen(B, s) {
    const { g, fein } = s;
    B.ao = aoVon(0.12, 2.4, 0.34);
    B.wind = wehen(0.16, 0.05);
    krone(B, s, {
      n: 8,
      grob: 0.7,
      el: [1.1, 1.5],
      stiel: [0.018, 0.03],
      l: [0.1, 0.165],
      b: 0.23,
      zelle: 'rad_blatt',
      sc: '#c98a92',
      sd: 0.0021,
      neig: 0.5,
      mit: 6,
      bogen: 0.65,
      falte: 0.2,
      seg: 3,
      fuss: 0.006,
      gl: 0.6,
    });
    // the red shoulder looks out of the soil
    if (g > 0.55)
      kugel(B, [0, 0.003, 0], [0, 1, 0], 0.0165 * glatt(0.5, 1, g), 'frucht', ton('#c91f3f'), {
        seg: fein > 0.7 ? 10 : 6,
        gl: 1.3,
      });
  },
  kohlrabi(B, s) {
    const { R, fein, g } = s,
      blau = s.v % 3 === 2, // every third a violet one
      r = 0.043 * misch(0.15, 1, glatt(0.35, 1, g)),
      c = [0, 0.018 + r, 0],
      kn = ton(blau ? '#7b4f86' : '#a9cb8c'),
      st = ton(blau ? '#8d6496' : '#a5c48a'),
      n = round(11 * misch(1, fein, 0.6) * misch(0.5, 1, g));
    B.ao = (x, y, z) => misch(0.4, 1, glatt(0.01, 0.2, hypot(x, z) * 0.6 + y * 0.8));
    B.wind = wehen(0.32, 0.03);
    B.band({
      P: [
        [0, 0, 0],
        [0, 0.03, 0],
      ],
      r: 0.008,
      zelle: 'holz',
      f: ton('#b8b48c'),
    });
    kugel(B, c, [0, 1, 0], r, 'frucht', kn, { flach: 0.88, seg: fein > 0.7 ? 14 : 8, ringe: 3, gl: 0.9 });
    for (let i = 0; i < n; i++) {
      const u = (i + 0.4) / n,
        a = i * 2.39996 + R.um(0, 0.2),
        p0 = add3(c, richt(a, misch(1.35, 0.05, u)), r * 0.94),
        P = bogen(p0, richt(a, misch(1.42, 0.62, u)), misch(0.09, 0.15, u) * R.v(0.9, 1.1) * misch(0.4, 1, g), 2, 0.3),
        l = misch(0.1, 0.16, u) * R.v(0.9, 1.1) * misch(0.35, 1, g),
        f = gruen(s, 0.1);
      B.band({ P, r: [0.0042, 0.0034, 0.0028], zelle: 'stiel', f: st });
      B.blatt({
        p: add3(P[2], P.t, -0.005),
        d: P.t,
        n: norm([-cos(a) * 0.55, 1, -sin(a) * 0.55]),
        l,
        b: l * 0.4,
        zelle: 'koh_blatt',
        f: mal(f, 0.85),
        f1: f,
        seg: fein > 0.7 ? 3 : 2,
        bog: misch(0.35, 0.9, u),
        falte: fein > 0.7 ? 0.16 : 0,
        drall: R.um(0, 0.3),
        gl: 0.9,
      });
    }
  },
  // the same species as chard: its leaves with red ribs only, and the beet
  rote_bete(B, s) {
    const { g, fein } = s;
    STAUDEN_F.mangold.bau(B, Object.assign({}, s, { v: 0 }));
    if (g > 0.45)
      kugel(B, [0, 0.014, 0], [0, 1, 0], 0.041 * glatt(0.4, 1, g), 'frucht', ton('#6d1a34'), {
        seg: fein > 0.7 ? 12 : 7,
        ringe: 3,
        gl: 0.7,
      });
  },
  spinat(B, s) {
    B.ao = aoVon(0.13, 2, 0.32);
    B.wind = wehen(0.16, 0.03);
    krone(B, s, {
      n: 17,
      grob: 0.6,
      el: [1, 1.52],
      stiel: [0.05, 0.075],
      l: [0.065, 0.105],
      b: 0.34,
      zelle: 'sob_blatt',
      f: () => um(gruen(s, 0.12), [0.6, 0.86, 0.6]),
      sc: '#8db75c',
      sd: 0.0024,
      neig: 0.6,
      mit: 7,
      bogen: 0.6,
      falte: 0.2,
      seg: 3,
      fuss: 0.012,
      gl: 1.1,
    });
  },
  paprika(B, s) {
    const { R, fein, g } = s,
      H = 0.5 * misch(0.2, 1, g),
      sc = ton('#7d9c4e'),
      reifc = ['#bf1d1a', '#e9b41f', '#d9531c'][s.v % 3];
    B.ao = (x, y, z) => misch(0.3, 1, glatt(0.02, 0.3, hypot(x, z) + 0.45 * y));
    B.wind = wehen(0.5, 0.04);
    // one stem, a fork of three, each forks again
    const T = bogen([0, 0, 0], richt(R() * 6, 1.52), H * 0.27, 2, 0.04),
      W = [T];
    B.band({ P: T, r: [0.0062, 0.0058, 0.0052], zelle: 'stiel', f: sc });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + R.um(0, 0.2),
        A = bogen(T[2], richt(a, 1.02), H * 0.38, 2, -0.15);
      B.band({ P: A, r: [0.0046, 0.0042, 0.0036], zelle: 'stiel', f: sc });
      W.push(A);
      for (const d of [-0.55, 0.55]) {
        const C = bogen(A[2], richt(a + d, 1.12), H * 0.38 * R.v(0.85, 1.1), 2, -0.05);
        B.band({ P: C, r: [0.0034, 0.0028, 0.002], zelle: 'stiel', f: sc });
        W.push(C);
      }
    }
    const an = (P, t) => {
        const k = t < 0.5 ? 0 : 1;
        return [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t * 2 - k));
      },
      n = round(58 * misch(0.35, 1, g) * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const P = W[1 + (i % (W.length - 1))],
        a = i * 2.39996 + R.um(0, 0.3),
        l = 0.092 * R.v(0.7, 1.12) * misch(0.5, 1, g),
        f = R() < s.gelb * 0.3 ? [1.65, 1.15, 0.5, 1] : wie(R, 0.12);
      B.blatt({
        p: an(P, R.v(0.2, 0.99)),
        d: richt(a, R.v(0.05, 0.75)),
        l,
        b: l * 0.27,
        zelle: 'ech_blatt',
        f: mal(f, 0.95),
        f1: mal(f, 1.12),
        seg: fein > 0.7 ? 3 : 1,
        bog: R.v(0.5, 1.2),
        falte: fein > 0.7 ? 0.2 : 0,
        drall: R.um(0, 0.3),
        gl: 1.5,
      });
    }
    // what sets hangs from the forks: green first, then its colour; the lowest first
    const m = s.sa > 0.1 ? 5 : round(7 * s.bl);
    for (let i = 0; i < m; i++) {
      const P = W[1 + ((i * 2) % (W.length - 1))],
        p = an(P, 0.92),
        a = i * 2.4 + 0.7,
        aus = [cos(a) * 0.022, 0, sin(a) * 0.022];
      if (s.sa <= 0.1) {
        const c = add3(p, [aus[0], -0.012, aus[2]]);
        B.teller({
          c,
          n: norm([cos(a), -0.3, sin(a)]),
          r: 0.0115,
          hoch: 0.1,
          zelle: 'erd_bluete',
          f: [1, 1, 1, 1],
          seg: 6,
          w0: i,
        });
        B.offen(c, norm([cos(a), -0.3, sin(a)]), 0.01);
        continue;
      }
      const reif = clamp(s.sa * 1.7 - i * 0.24, 0, 1),
        r = 0.027 * misch(0.5, 1, clamp(s.sa * 2 - i * 0.15, 0, 1)),
        c = add3(p, [aus[0], -0.03 - r * 1.3, aus[2]]),
        f = reif > 0.55 ? ton(reifc) : reif > 0.35 ? ton('#8f7a24') : ton('#4c8233');
      B.band({
        P: [p, add3(p, [aus[0] * 0.8, -0.012, aus[2] * 0.8]), add3(c, [0, r * 1.2, 0])],
        r: [0.0024, 0.0026, 0.003],
        zelle: 'stiel',
        f: ton('#6f9a44'),
      });
      // four shoulders, narrower below
      for (let j = 0; j < (fein > 0.7 ? 4 : 1); j++) {
        const q = j * (PI / 2) + a,
          k = fein > 0.7 ? 0.36 : 0;
        kugel(
          B,
          add3(c, [cos(q) * r * k, 0, sin(q) * r * k]),
          norm([cos(q) * 0.22 * (k ? 1 : 0), 1, sin(q) * 0.22 * (k ? 1 : 0)]),
          r * (k ? 0.72 : 0.95),
          'frucht',
          mal(f, R.v(0.94, 1.04)),
          {
            flach: k ? 1.75 : 1.3,
            seg: fein > 0.7 ? 7 : 6,
            ringe: 3,
            gl: 2.2,
          }
        );
      }
    }
  },
};
const M = {
  krokus: [0.12, 0.12],
  christrose: [0.28, 0.42],
  bergenie: [0.4, 0.5],
  radieschen: [0.16, 0.2],
  kohlrabi: [0.32, 0.4],
  rote_bete: [0.36, 0.36],
  spinat: [0.16, 0.24],
  paprika: [0.55, 0.42],
};
export const STAUDEN_G = Object.fromEntries(
  Object.entries(G).map(([k, bau]) => [k, { hoch: M[k][0], breit: M[k][1], bau }])
);
