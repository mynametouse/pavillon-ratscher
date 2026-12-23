// ===================== natur-stauden 9: a cut stalk with its flower (STAUDEN_STIELE, pure) =====================
// For bunches in a vase, a basket of herbs, what is picked in the garden: one stalk of a kind, straight as it was cut, its foot at 0, y up, in the pictures and
// colours of the plant it comes from. gb_staude.js hands it out as a geometry (GBSTAUDE.stiel).
//   STAUDEN_STIELE[art](B, { R, l, v })   builds it into B (GBSTAUDEKIT.Bau); l the length asked for (m, or 0: the kind's own)
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, korbblume, stielblaetter } from './gb_staude_a.js';
import { rosenbluete } from './gb_staude_b.js';
import { gaense } from './gb_staude_c.js';
const { norm, richt, misch } = K,
  { cos, sin, PI } = Math,
  P2 = 2 * PI;
// the bare stalk: l long, a little bent its own way
const halm = (B, R, l, r0, r1, f, bog = 0.12) => {
  const a = R() * P2,
    P = bogen([0, 0, 0], richt(a, 1.53), l, 3, R.um(0, bog));
  B.band({ P, r: [r0, misch(r0, r1, 0.33), misch(r0, r1, 0.66), r1], zelle: 'stiel', f });
  P.a = a;
  return P;
};
const blaetter = (B, R, P, zelle, n, l, b, o = {}) =>
  stielblaetter(
    B,
    P,
    Object.assign(
      {
        R,
        n,
        von: 0.42,
        bis: 0.86,
        l,
        b,
        zelle,
        f: () => wie(R, 0.13),
        el: 0.45,
        bog: 0.6,
        falte: 0,
        seg: 2,
        klein: 0.7,
        a0: R() * 6,
      },
      o
    )
  );
// a flower at the end looks up and a little aside
const blick = (R, P, k = 0.35) => norm(add3(P.t, [R.um(0, k), 0.5, R.um(0, k)]));
// a spike: the band of its picture on the last piece of the stalk
const aehre =
  (l0, la, r, zellen, stiel, blatt = null) =>
  (B, { R, l }) => {
    const P = halm(B, R, (l || l0) - la, 0.0014, 0.0011, ton(stiel)),
      S = bogen(P[3], P.t, la * R.v(0.88, 1.12), 2, R.um(0, 0.15));
    if (blatt) blaetter(B, R, P, ...blatt);
    B.band({
      P: S,
      r: [r, r, r * 0.8],
      zelle: zellen[Math.floor(R() * zellen.length)],
      f: wie(R, 0.1),
      links: R() < 0.5,
    });
    B.offen(S[1], add3([cos(P.a), 0.3, sin(P.a)], P.t, 0.2), r);
  };
const feder =
  (l0, la, r, zelle, farbe) =>
  (B, { R, l }) => {
    const P = halm(B, R, (l || l0) - la, 0.0015, 0.0009, ton('#b5a06c'), 0.2),
      S = bogen(P[3], P.t, la * R.v(0.9, 1.1), 3, R.v(0.2, 0.6));
    B.band({ P: S, r, zelle, f: ton(farbe, R.v(0.92, 1.08)), links: R() < 0.5, gl: 0.8 });
    B.blatt({
      p: P[1],
      d: norm(add3(P.t, [cos(P.a + 1), 0, sin(P.a + 1)], 0.35)),
      l: l0 * 0.5,
      b: 0.004,
      zelle: 'halm',
      f: ton('#8d9a55'),
      seg: 3,
      bog: 0.7,
    });
  };
const ROSEN = ['#d98299', '#e6b4be', '#c8506e', '#b3142c', '#e9e2d6'];
export const STAUDEN_STIELE = {
  lavendel: aehre(0.3, 0.065, 0.0088, ['lav_bluete', 'lav_bluete2'], '#8fa079'),
  katzenminze: aehre(0.32, 0.13, 0.0165, ['nep_bluete', 'nep_bluete2'], '#8d9c78', ['nep_zweig', 2, 0.07, 0.02]),
  salbei: aehre(0.42, 0.16, 0.0135, ['sal_bluete'], '#6c6a55', ['sal_blatt', 3, 0.06, 0.012, { paar: true, seg: 1 }]),
  sonnenhut_rot(B, { R, l }) {
    const P = halm(B, R, l || 0.46, 0.0028, 0.0023, ton('#6c7f45'));
    blaetter(B, R, P, 'ech_blatt', 3, 0.1, 0.021);
    const n = blick(R, P);
    korbblume(B, {
      c: P[3],
      n,
      R,
      fein: 1,
      strahlen: 14,
      l: R.v(0.036, 0.043),
      b: 0.0063,
      haengt: R.v(0.15, 0.5),
      bog: 0.5,
      zelle: 'ech_strahl',
      kegel: 'ech_kegel',
      stachelZ: 'ech_stachel',
      kr: 0.0155,
      kh: 0.018,
      f: wie(R, 0.08),
    });
    B.offen(add3(P[3], n, 0.018), n, 0.016);
  },
  sonnenhut_gelb(B, { R, l }) {
    const P = halm(B, R, l || 0.4, 0.002, 0.0016, ton('#5f7a40'));
    blaetter(B, R, P, 'rud_blatt', 3, 0.085, 0.016);
    const n = blick(R, P);
    korbblume(B, {
      c: P[3],
      n,
      R,
      fein: 1,
      strahlen: 13,
      l: R.v(0.027, 0.032),
      b: 0.0062,
      haengt: R.v(0, 0.2),
      bog: 0.35,
      zelle: 'rud_strahl',
      kegel: 'rud_kegel',
      kr: 0.0085,
      kh: 0.0075,
      f: wie(R, 0.07),
    });
    B.offen(add3(P[3], n, 0.007), n, 0.014);
  },
  margerite(B, { R, l }) {
    const P = halm(B, R, l || 0.4, 0.0017, 0.0013, ton('#728a4c'));
    blaetter(B, R, P, 'mar_blatt', 4, 0.06, 0.009, { seg: 1 });
    const n = blick(R, P),
      r = R.v(0.024, 0.029);
    gaense(B, { c: P[3], n, r, R, fein: 1, zelle: 'mar_strahlen', f: wie(R, 0.03), el: R.v(-0.14, 0.06) });
    B.offen(add3(P[3], n, 0.004), n, r * 0.7);
  },
  aster(B, { R, l, v }) {
    const P = halm(B, R, l || 0.42, 0.0022, 0.0014, ton('#6d7f48')),
      f = ton(['#7f73c4', '#a487d6', '#c47fae'][v % 3]);
    for (let j = 0; j < 3; j++) {
      const w = j * 2.4 + P.a;
      B.blatt({
        p: P[1 + (j % 2)],
        d: norm(add3(P.t, [cos(w) * 0.5, 0, sin(w) * 0.5])),
        n: [cos(w + 1.6), 0.4, sin(w + 1.6)],
        l: 0.1,
        b: 0.021,
        zelle: 'ast_zweig',
        f: wie(R, 0.12),
      });
    }
    for (let j = 0; j < 7; j++) {
      const w = P.a + j * 2.4,
        S = bogen(
          [0, 1, 2].map(k => misch(P[2][k], P[3][k], R.v(0.5, 1))),
          richt(w, R.v(0.6, 1.3)),
          R.v(0.04, 0.1),
          1,
          0
        ),
        n = norm(add3([0, 0.8, 0], [cos(w), 0.1, sin(w)], R.v(0.2, 0.7)));
      B.band({ P: S, r: 0.0009, zelle: 'stiel', f: ton('#7a8a54') });
      gaense(B, {
        c: S[1],
        n,
        r: R.v(0.014, 0.018),
        R,
        fein: 0.5,
        zelle: 'ast_strahlen',
        f,
        el: R.v(-0.1, 0.2),
        mitte: 0.25,
      });
      if (j < 3) B.offen(S[1], n, 0.011);
    }
  },
  rose(B, { R, l, v }) {
    const P = halm(B, R, l || 0.4, 0.0032, 0.0024, ton('#5f7040'), 0.18),
      n = blick(R, P, 0.45),
      r = R.v(0.038, 0.046),
      f = ton(ROSEN[v % ROSEN.length], R.v(0.95, 1.08));
    blaetter(B, R, P, 'ros_blatt', 4, 0.095, 0.042, { von: 0.4, bis: 0.92, gl: 1 });
    rosenbluete(B, { c: P[3], n, r, f, R, fein: 1, offen: R.v(0.4, 0.9) });
    B.offen(add3(P[3], n, r * 0.3), n, r * 0.6);
  },
  fetthenne(B, { R, l, v }) {
    const P = halm(B, R, l || 0.36, 0.0038, 0.003, ton('#93ab80'));
    blaetter(B, R, P, 'sed_blatt', 3, 0.055, 0.017, { paar: true, bog: 0.3 });
    const r = R.v(0.04, 0.052),
      f = ton(['#cc7f97', '#c4728c', '#d08aa0'][v % 3]);
    for (let j = 0; j < 4; j++) {
      const w = j * 2.094 + P.a,
        rr = j ? r * 0.58 : r,
        q = j ? add3(P[3], [cos(w) * r * 0.95, -r * 0.22, sin(w) * r * 0.95]) : P[3],
        n = norm(add3(P.t, [cos(w), 0, sin(w)], j ? 0.34 : 0));
      B.teller({
        c: add3(q, n, rr * 0.3),
        n,
        r: rr,
        zelle: 'sed_dolde',
        f,
        f1: mal(f, 0.94, 0.8),
        seg: 8,
        ringe: [
          [0.62, -0.07],
          [1, -0.3],
        ],
        w0: R() * 6,
        gl: 0.7,
      });
      B.blatt({
        p: add3(q, n, -rr * 0.5),
        d: n,
        n: [cos(w + 1), 0, sin(w + 1)],
        l: rr * 0.62,
        b: rr * 0.92,
        zelle: 'sed_unten',
        f: [1, 1, 1, 0.7],
        gl: 0.5,
      });
    }
    B.offen(add3(P[3], P.t, r * 0.3), P.t, r * 0.7);
  },
  rittersporn(B, { R, l, v }) {
    const L = l || 0.62,
      P = halm(B, R, L, 0.0042, 0.0014, ton('#76904f'), 0.05),
      f = ['#4960c6', '#7f97de', '#5b4cb0'][v % 3];
    for (let j = 0; j < 30; j++) {
      const t = j / 29,
        q = misch(0.42, 0.985, t) * 3,
        k = Math.min(2, Math.floor(q)),
        p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], q - k)),
        w = j * 2.39996,
        aus = norm([cos(w), 0.22 + 0.4 * t, sin(w)]),
        ab = misch(0.026, 0.007, t),
        r = misch(0.023, 0.01, t ** 1.4) * R.v(0.9, 1.1);
      if (t < 0.8)
        B.teller({
          c: add3(p, aus, ab),
          n: norm(add3(aus, [R.um(0, 0.2), 0.12, R.um(0, 0.2)])),
          r,
          hoch: 0.3,
          zelle: v % 3 === 2 ? 'del_bluete2' : 'del_bluete',
          f: ton(f, R.v(0.9, 1.1)),
          seg: 5,
          w0: R() * 6,
          gl: 0.8,
        });
      else
        B.band({
          P: [p, add3(p, aus, ab + r * 1.1)],
          r: r * 0.55,
          zelle: 'ros_knospe',
          f: ton(t > 0.93 ? '#8b9a72' : f, 0.85),
        });
      if (j % 5 === 0 && t < 0.8) B.offen(add3(p, aus, ab), aus, r * 0.7);
    }
  },
  frauenmantel(B, { R, l }) {
    const P = halm(B, R, (l || 0.3) - 0.09, 0.0012, 0.001, ton('#9aac5f'), 0.25);
    for (const q of [0, 1.57])
      B.blatt({
        p: P[3],
        d: P.t,
        n: norm([cos(q + P.a), 0.05, sin(q + P.a)]),
        l: 0.105,
        b: 0.052,
        zelle: 'alc_bluete',
        f: wie(R, 0.08),
        gl: 0.6,
      });
    B.offen(add3(P[3], P.t, 0.05), [0, 1, 0], 0.02);
  },
  storchschnabel(B, { R, l }) {
    const P = halm(B, R, l || 0.24, 0.0012, 0.001, ton('#8a8f5a'), 0.3),
      n = blick(R, P, 0.5);
    B.blatt({
      p: P[2],
      d: norm(add3(P.t, [cos(P.a), 0, sin(P.a)])),
      n: P.t,
      l: 0.055,
      b: 0.0275,
      zelle: 'ger_blatt',
      f: wie(R, 0.12),
      seg: 2,
      bog: 0.6,
    });
    B.teller({
      c: P[3],
      n,
      r: 0.028,
      zelle: 'ger_bluete',
      f: wie(R, 0.08),
      seg: 10,
      ringe: [
        [0.5, 0.06],
        [1, 0.24],
      ],
      w0: R() * 6,
      gl: 0.6,
    });
    B.offen(P[3], n, 0.02);
  },
  chinaschilf: feder(0.75, 0.26, 0.07, 'mis_feder', '#d8c4a8'),
  reitgras: feder(0.65, 0.24, 0.016, 'cal_feder', '#d5b878'),
  lampenputzer: feder(0.5, 0.12, 0.024, 'pen_feder', '#a78a72'),
  federgras: feder(0.42, 0.21, 0.022, 'sti_feder', '#cdb888'),
};
