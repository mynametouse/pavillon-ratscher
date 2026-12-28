// ===================== planer: the retaining walls of a level area as bodies (FORMENMAUER, pure) =====================
// formen_rein.js says where the ground jumps and how high (mauern(i)); here a wall stands in front of it: dry stone, concrete elements, gabions or palisades. The outline runs
// counter-clockwise, so the wall stands to its right, outside of the area: on the valley side it looks down the slope and its top is the area's edge, in the hill it looks at
// the area and holds the ground behind it. Stones, posts and sheets are those of the garden's other walls (gbau/gb_linie_mauer.js, gb_linie.js, gb_gelaende.js).
//   FORMENMAUER.ARTEN                      kind → { name, text, dick }
//   FORMENMAUER.blatt(N, E, c, uv)         a sheet of four corners into a net of gb_linie.js      .ton(k): the colour of the k-th sandstone (both for formen_stufen.js)
//   FORMENMAUER.baue(K, o, mauern, B)      mauern: [{ seite: 'tal' | 'berg', zu, hoch, lang, p: [[x, y, foot, top] …] }] in the thing's frame (formen_typen.js miss); K: the kit of gb_bau.js
import { GBFORM } from '../../gbau/gb_form.js';
import { GBGEL } from '../../gbau/gb_gelaende.js';
import { GBLINIE } from '../../gbau/gb_linie.js';
import { FORMENREIN } from './formen_rein.js';
export const FORMENMAUER = (() => {
  const { min, max, ceil, round, hypot, atan2, PI } = Math,
    rnd = GBGEL.rnd,
    D = FORMENREIN.DICK,
    EIN = 0.1, // so deep it goes on below the ground
    DUNKEL = [0.13, 0.13, 0.13];
  const ARTEN = {
    trocken: {
      name: 'Trockenmauer',
      text: 'Naturstein ohne Mörtel, Eidechsen und Farne wohnen darin',
      dick: D.trocken,
    },
    beton: { name: 'Winkelsteine', text: 'glatter Beton, schmal und schnell gesetzt', dick: D.beton },
    gabionen: { name: 'Gabionen', text: 'Drahtkörbe voller Steine', dick: D.gabionen },
    palisaden: { name: 'Holzpalisaden', text: 'runde Pfosten dicht an dicht', dick: D.palisaden },
  };
  // the wall's line `a` metres outside of the edge, cut at its corners: [{ G, at(s) → { x, y, nx, ny (outwards), fuss, kopf } }]
  function bahn(M, a) {
    const P = M.p,
      n = P.length,
      r = i => {
        const u = P[(i + n) % n],
          v = P[(i + 1 + n) % n],
          l = hypot(v[0] - u[0], v[1] - u[1]) || 1;
        return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l];
      },
      Q = P.map((p, i) => {
        const u = i || M.zu ? r(i - 1) : r(0),
          v = i < n - 1 || M.zu ? r(i) : r(n - 2),
          c = u[0] * v[0] + u[1] * v[1],
          e = max(0.35, 1 + c),
          m = [(u[0] + v[0]) / e, (u[1] + v[1]) / e];
        return { x: p[0] + m[0] * a, y: p[1] + m[1] * a, nx: m[0], ny: m[1], fuss: p[2], kopf: p[3], ecke: c < 0.9 };
      });
    if (M.zu) {
      // a closed one begins at a corner, if it has any
      const k = max(
        0,
        Q.findIndex(q => q.ecke)
      );
      Q.push(...Q.splice(0, k));
      Q.push(Q[0]);
    }
    const T = [];
    let von = 0;
    for (let i = 1; i < Q.length; i++)
      if (i === Q.length - 1 || Q[i].ecke) {
        const L = Q.slice(von, i + 1),
          S = [0];
        for (let j = 1; j < L.length; j++) S.push(S[j - 1] + hypot(L[j].x - L[j - 1].x, L[j].y - L[j - 1].y));
        von = i;
        const G = S[S.length - 1];
        if (G > 0.05)
          T.push({
            G,
            at(s) {
              let j = 0;
              while (j < L.length - 2 && S[j + 1] < s) j++;
              const t = max(0, min(1, (s - S[j]) / (S[j + 1] - S[j] || 1))),
                f = k => L[j][k] + (L[j + 1][k] - L[j][k]) * t;
              return { x: f('x'), y: f('y'), nx: f('nx'), ny: f('ny'), fuss: f('fuss'), kopf: f('kopf') };
            },
          });
      }
    return T;
  }
  // one corner of a triangle into a net of gb_linie.js (it keeps y up and z south; teil() turns it back)
  function ecke(N, p, n, t, c) {
    const l = hypot(...n) || 1;
    N.p.push(p[0], p[2], -p[1]);
    N.n.push(n[0] / l, n[2] / l, -n[1] / l);
    N.t.push(...t);
    N.c.push(...c);
  }
  // a sheet of four corners [x, y, z], counter-clockwise seen from where it looks to
  function blatt(N, E, c, uv) {
    const u = E[1].map((v, k) => v - E[0][k]),
      v = E[3].map((q, k) => q - E[0][k]),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      b = hypot(...u),
      h = hypot(...v),
      t = uv || [[0, 0], [b, 0], [b, h], [0, h]]; // prettier-ignore
    for (const i of [0, 1, 2, 0, 2, 3]) ecke(N, E[i], n, t[i], c);
  }
  // how the face of a piece lies in the garden: s metres along it, z up, d metres towards who looks at it. Seen from there the way runs to the right (tal) or to the left (berg)
  const flaeche = (M, X, lehnt = 0) => {
    const w = M.seite === 'tal' ? 1 : -1;
    return (s, z, d) => {
      const q = X.at(s),
        a = w * (d - lehnt * max(0, z - q.fuss));
      return [q.x + q.nx * a, q.y + q.ny * a, z];
    };
  };
  const nachRechts = M => M.seite === 'tal';
  // … and its end, where it stops in the open (hin: +1 at the end of the piece, -1 at its beginning): (u from the face to the back, z up, d out of it) → place; um: u runs to the left
  function ende(M, B, s, hin, ort) {
    const q = B.at(s),
      v = B.at(s - hin * 0.05),
      l = hypot(q.x - v.x, q.y - v.y) || 1,
      t = [(q.x - v.x) / l, (q.y - v.y) / l]; // (out of the wall)
    return {
      q,
      um: nachRechts(M) !== hin > 0,
      E: (u, z, d) => (p => [p[0] + t[0] * d, p[1] + t[1] * d, z])(ort(s, z, -u)),
    };
  }
  const gedreht = (um, L) => (um ? [L[1], L[0], L[3], L[2]] : L);
  const maximal = (X, s0, s1, k, f) => f(...[0, 0.25, 0.5, 0.75, 1].map(t => X.at(s0 + (s1 - s0) * t)[k]));

  // ---------------- dry stone ----------------
  const ton = (S, k) => {
    const [a, b] = [S.T[Math.floor(rnd(k, 101) * S.T.length)], S.T[Math.floor(rnd(k, 102) * S.T.length)]],
      t = 0.35 * rnd(k, 103),
      f = 0.86 + 0.28 * rnd(k, 104);
    return a.map((v, i) => (v + (b[i] - v) * t) * f);
  };
  function trocken(K, M, saat, X) {
    const S = GBLINIE.STEINE.sand,
      T = D.trocken,
      LEHNT = 0.1,
      DECK = 0.07,
      gross = X.m2 > 45, // long, high walls of larger, simpler stones
      NS = GBLINIE.netz(),
      ND = GBLINIE.netz();
    bahn(M, M.seite === 'tal' ? T : 0).forEach((B, b, alle) => {
      const seed = saat + b * 131,
        lo = maximal(B, 0, B.G, 'fuss', min) - EIN,
        hi = maximal(B, 0, B.G, 'kopf', max) - DECK;
      if (hi - lo < 0.08) return;
      const ort = flaeche(M, B, LEHNT),
        Z = GBGEL.lager(hi - lo, seed, gross ? 0.21 : S.lage).map(z => z + lo),
        fein = X.m2 < 14 ? 0.085 : gross ? 0 : 0.14;
      for (const l of GBGEL.lagen(
        Z,
        () => 0,
        () => B.G,
        seed,
        { welle: 0.015, grob: gross ? 1.5 : 1 }
      ))
        // prettier-ignore
        for (const q of l.steine) {
          const P = q.P.map(([u, v]) => [u, min(v, B.at(u).kopf - DECK - 0.004)]),
            oben = max(...P.map(p => p[1])),
            unten = min(...P.map(p => p[1]));
          if (oben - unten < 0.045 || oben < B.at((q.u0 + q.u1) / 2).fuss - 0.05) continue;
          GBLINIE.stein(NS, P, ort, {
            k: q.k,
            d0: -0.075,
            d1: (rnd(q.k, 11) - 0.5) * 0.022,
            r: S.r * (0.8 + 0.6 * rnd(q.k, 12)),
            w: 0.008 + 0.016 * rnd(q.k, 13),
            rau: S.rau,
            fein,
            mitte: !gross && (q.u1 - q.u0) * (oben - unten) > 0.03,
            ton: ton(S, q.k),
            um: !nachRechts(M),
            fleck: (u, v, nz) => {
              const f = GBFORM.welle(u * 0.9 + v * 0.7, 3) * 0.5 + GBFORM.welle(u * 2.6 - v * 1.9, 4) * 0.3,
                fuss = max(0, min(1, 1 - (v - B.at(u).fuss) / 0.32));
              return [(1 - 0.32 * fuss) * (1 + 0.12 * f), max(0, min(0.6, fuss * 0.55 + f * 0.35 - 0.2 + (nz > 0.5 ? 0.16 : 0)))];
            },
          });
        }
      hinten(NS, M, B, ort, -0.062, DECK, lo);
      deckel(NS, M, B, -0.062, DECK);
      if (!M.zu && !b) stirn(NS, M, B, 0, -1, seed);
      if (!M.zu && b === alle.length - 1) stirn(NS, M, B, B.G, 1, seed + 7);
    });
    // Where the wall ends in the open – beside the lowest step, where the slope has come up to it – one sees its end: a course of one or two stones on the other, over the whole thickness
    function stirn(N, M, B, s, hin, k0) {
      const { q, um, E } = ende(M, B, s, hin, flaeche(M, B, LEHNT)),
        oben = q.kopf - DECK - 0.004;
      if (oben - q.fuss < 0.02) return;
      const Z = GBGEL.lager(oben - q.fuss + EIN, k0 + 3, S.lage).map(z => z + q.fuss - EIN);
      for (let i = 1; i < Z.length; i++) {
        const [z0, z1] = [Z[i - 1] + (i > 1 ? 0.006 : 0), min(oben, Z[i] - 0.006)],
          tief = T - LEHNT * max(0, z1 - q.fuss),
          m = tief * (i % 2 ? 0.36 + 0.12 * rnd(k0, i) : 0.6 + 0.12 * rnd(k0, i));
        if (z1 - z0 < 0.03) continue;
        for (const [a, b] of tief > 0.3 ? [[0, m - 0.006], [m + 0.006, tief]] : [[0, tief]]) // prettier-ignore
          GBLINIE.stein(N, [[a, z0], [b, z0], [b, z1], [a, z1]], E, {
            k: k0 + i * 5.3 + a, d0: -0.075, d1: 0.004 + 0.01 * rnd(k0 + a, i), r: S.r, w: 0.008, rau: S.rau, fein: gross ? 0 : 0.14, mitte: false,
            ton: ton(S, k0 + i * 5.3 + a * 9), um,
          }); // prettier-ignore
      }
      blatt(N, gedreht(um, [E(0, q.fuss - EIN, -0.062), E(T, q.fuss - EIN, -0.062), E(T, oben, -0.062), E(0, oben, -0.062)]), DUNKEL); // prettier-ignore
    }
    // the slabs on top: from a little over the face to a little over the back
    const back = M.seite === 'tal' ? -0.01 : 0;
    bahn(M, 0).forEach((B, b) => {
      const n = max(1, round(B.G / (gross ? 0.75 : 0.5))),
        F = Array.from({ length: n }, (_, i) => 0.72 + 0.56 * rnd(saat + b * 17 + i, 71)),
        sum = F.reduce((x, y) => x + y, 0);
      let u = 0;
      for (let i = 0; i < n; i++) {
        const e = u + (B.G * F[i]) / sum,
          k = saat + b * 40 + i * 3.7,
          Q = B.at((u + e) / 2),
          lehnt = LEHNT * (Q.kopf - Q.fuss),
          // across the wall: from its back to its face
          [y0, y1] = M.seite === 'tal' ? [back, T - lehnt + 0.03] : [lehnt - 0.03, T],
          f = 0.004 + 0.005 * rnd(k, 90),
          g = q => min(0.05, (e - u) * 0.14) * (0.3 + 0.7 * rnd(k, 80 + q)),
          c = q => y0 + 0.02 * rnd(k, 84 + q),
          d = q => y1 - 0.02 * rnd(k, 88 + q);
        if (Q.kopf - Q.fuss > 0.05)
          GBLINIE.stein(
            ND,
            [[u + f + g(0), c(0)], [(u + e) / 2, c(1)], [e - f - g(1), c(2)], [e - f, y0 + 0.04], [e - f, y1 - 0.04], [e - f - g(2), d(0)], [(u + e) / 2, d(1)], [u + f + g(3), d(2)], [u + f, y1 - 0.04], [u + f, y0 + 0.04]], // prettier-ignore
            (s, y, h) => {
              const q = B.at(s);
              return [q.x + q.nx * y, q.y + q.ny * y, q.kopf - DECK + h];
            },
            { k, d0: 0, d1: DECK * (0.95 + 0.25 * rnd(k, 93)), r: 0.014, w: 0.004, rau: 0.005, fein: gross ? 0 : 0.14, mitte: !gross, ton: ton(S, k).map(v => v * 1.05), um: true, seite: [0.86, 0.6] } // prettier-ignore
          );
        u = e;
      }
    });
    GBLINIE.teil(K, 'ln_stein', NS, { ph: 2, bt: 'Mauerstein' });
    GBLINIE.teil(K, 'ln_stein', ND, { ph: 3, bt: 'Deckstein' });
  }
  // what is seen through the joints: dark, behind the face – and never the sky, for behind the wall the ground has no side of its own
  function hinten(N, M, B, ort, d, deck, lo) {
    const n = max(1, ceil(B.G / 0.3));
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [(B.G * i) / n, (B.G * (i + 1)) / n],
        [a, b] = [s0, s1].map(s => B.at(s).kopf - deck);
      if (max(a, b) - lo < 0.05) continue;
      const E = [ort(s0, lo, d), ort(s1, lo, d), ort(s1, max(lo + 0.01, b), d), ort(s0, max(lo + 0.01, a), d)];
      blatt(N, nachRechts(M) ? E : [E[1], E[0], E[3], E[2]], DUNKEL);
    }
  }

  // … and from above, between the slabs
  function deckel(N, M, B, d, deck) {
    const ort = flaeche(M, B),
      n = max(1, ceil(B.G / 0.6)),
      T = D.trocken - 0.02;
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [(B.G * i) / n, (B.G * (i + 1)) / n],
        [a, b] = [s0, s1].map(s => B.at(s).kopf - deck - 0.003),
        E = [ort(s0, a, d - 0.03), ort(s1, b, d - 0.03), ort(s1, b, -T), ort(s0, a, -T)];
      blatt(N, nachRechts(M) ? E : [E[1], E[0], E[3], E[2]], DUNKEL);
    }
  }

  // ---------------- concrete elements side by side ----------------
  // a box along the line: from s0 to s1, from z0 to z1, from the face d1 back to d0. It touches its neighbours, its edges are broken by f: these are the joints one sees
  // (an open gap of a few millimetres is finer than a pixel and falls apart into black dashes)
  // hoch: its height at s1 where that is another one than at s0; ruecken: from this height up its back is seen, too (beside steps)
  function kasten(N, M, B, s0, s1, z0, z1, d0, d1, c, f, { hoch = z1, ruecken = null } = {}) {
    const ort = flaeche(M, B),
      re = nachRechts(M),
      wende = L => (re ? L : [L[1], L[0], L[3], L[2]]),
      // four corners [s, z, d]; the picture lies on them by two of these measures, in metres
      bl = (E, [i, j], hell = 1) =>
        blatt(
          N,
          wende(E.map(q => ort(...q))),
          c.map(v => v * hell),
          wende(E.map(q => [q[i], q[j]]))
        ),
      [l, r, v] = [s0 + f, s1 - f, d1 - f],
      z = s => z1 + ((hoch - z1) * (s - s0)) / (s1 - s0),
      o = s => z(s) - f,
      [VORN, OBEN, SEITE, FUGE] = [[0, 1], [0, 2], [2, 1], 0.8]; // prettier-ignore
    bl([[l, z0, d1], [r, z0, d1], [r, o(r), d1], [l, o(l), d1]], VORN); // prettier-ignore
    bl([[l, o(l), d1], [r, o(r), d1], [r, z(r), v], [l, z(l), v]], VORN); // prettier-ignore
    bl([[l, z(l), v], [r, z(r), v], [r, z(r), d0], [l, z(l), d0]], OBEN); // prettier-ignore
    bl([[s0, z0, v], [l, z0, d1], [l, o(l), d1], [s0, o(s0), v]], VORN, FUGE); // prettier-ignore
    bl([[r, z0, d1], [s1, z0, v], [s1, o(s1), v], [r, o(r), d1]], VORN, FUGE); // prettier-ignore
    bl([[s0, o(s0), v], [l, z(l), v], [l, z(l), d0], [s0, o(s0), d0]], OBEN, FUGE); // prettier-ignore
    bl([[r, z(r), v], [s1, o(s1), v], [s1, o(s1), d0], [r, z(r), d0]], OBEN, FUGE); // prettier-ignore
    bl([[s0, o(s0), v], [l, o(l), d1], [l, z(l), v], [l, z(l), v]], VORN, FUGE); // prettier-ignore
    bl([[r, o(r), d1], [s1, o(s1), v], [r, z(r), v], [r, z(r), v]], VORN, FUGE); // prettier-ignore
    // its two ends, seen where the next one is lower
    bl([[s1, z0, v], [s1, z0, d0], [s1, o(s1), d0], [s1, o(s1), v]], SEITE, 0.8); // prettier-ignore
    bl([[s0, z0, d0], [s0, z0, v], [s0, o(s0), v], [s0, o(s0), d0]], SEITE, 0.8); // prettier-ignore
    if (ruecken !== null) bl([[s1, ruecken, d0], [s0, ruecken, d0], [s0, z(s0), d0], [s1, z(s1), d0]], VORN); // prettier-ignore
  }
  const BETON = [0.95, 1.04, 1.01]; // light grey, as a factor on the picture of ln_beton (its mean: 0.41, 0.37, 0.35)
  function beton(K, M, saat, X, steg) {
    const N = GBLINIE.netz();
    bahn(M, M.seite === 'tal' ? D.beton : 0).forEach(B => {
      const n = max(1, round(B.G / 0.5)),
        l = B.G / n;
      for (let i = 0; i < n; i++) {
        const [s0, s1] = [i * l, (i + 1) * l],
          h1 = maximal(B, s0, s1, 'kopf', max),
          // in the hill the elements step up with the ground, five centimetres at a time
          z1 = M.seite === 'tal' ? h1 + 0.02 : ceil(h1 / 0.05 - 1e-6) * 0.05,
          z0 = maximal(B, s0, s1, 'fuss', min) - EIN,
          hell = 0.98 + 0.04 * rnd(saat + i, 7);
        if (z1 - z0 < EIN + 0.05) continue;
        const c = BETON.map(v => v * hell);
        // beside steps they are cut to the slope of the stair, and one sees their backs
        if (steg && M.seite === 'tal') {
          const [ha, hb] = [B.at(s0).kopf + 0.02, B.at(s1).kopf + 0.02];
          kasten(N, M, B, s0, s1, z0, ha, -D.beton, 0, c, 0.006, { hoch: hb, ruecken: max(z0, min(ha, hb) - 0.35) });
        } else kasten(N, M, B, s0, s1, z0, z1, -D.beton, 0, c, 0.006);
      }
    });
    GBLINIE.teil(K, 'ln_beton', N, { ph: 2, bt: 'Winkelstein' });
  }

  // ---------------- gabions ----------------
  function gabionen(K, M, saat, X, steg) {
    const S = GBLINIE.STEINE.kalk || GBLINIE.STEINE.sand,
      T = D.gabionen,
      NS = GBLINIE.netz(),
      ND = GBLINIE.netz(),
      g = X.m2 > 30 ? 0.24 : 0.17;
    bahn(M, M.seite === 'tal' ? T : 0).forEach((B, b, alle) => {
      // (beside steps half as long, so that they go down with them; there one sees their backs, too)
      const auf = steg && M.seite === 'tal',
        n = max(1, round(B.G / (auf ? 0.5 : 1))),
        l = B.G / n,
        ort = flaeche(M, B),
        re = nachRechts(M),
        bl = (N, E, c, uv) =>
          blatt(N, re ? E : [E[1], E[0], E[3], E[2]], c, uv && (re ? uv : [uv[1], uv[0], uv[3], uv[2]]));
      const hoch = i => {
        const h = maximal(B, i * l + 0.006, (i + 1) * l - 0.006, 'kopf', max);
        return M.seite === 'tal' ? h + 0.02 : ceil(h / 0.1 - 1e-6) * 0.1;
      };
      for (let i = 0; i < n; i++) {
        const [s0, s1] = [i * l + 0.006, (i + 1) * l - 0.006],
          z1 = hoch(i),
          z0 = maximal(B, s0, s1, 'fuss', min) - EIN,
          k = saat + b * 97 + i * 13;
        if (z1 - z0 < EIN + 0.06) continue;
        const stein = (P, ort_, q) => {
          if (P.length > 2) GBLINIE.stein(NS, P, ort_, { k: q, d0: -0.06, d1: -0.012 + 0.012 * rnd(q, 5), r: 0.024, w: 0.02, rau: 0.008, fein: 0, mitte: true, ton: ton(S, q), um: !re }); // prettier-ignore
        };
        GBGEL.zellen(s0 + 0.01, s1 - 0.01, z0, z1 - 0.012, g, g * 0.88, k, 0.007, 0.7).forEach((c, j) =>
          stein(c.P || c, ort, k + j * 0.7)
        );
        // on top, from the face to the back
        GBGEL.zellen(s0 + 0.01, s1 - 0.01, 0.012, T - 0.01, g, g * 0.88, k + 50, 0.007, 0.7).forEach((c, j) =>
          stein(c.P || c, (s, y, d) => ort(s, z1 + d, -y), k + 60 + j * 0.7)
        );
        // dark between the stones; the wire over them, a mesh every ten centimetres
        bl(NS, [ort(s0, z0, -0.05), ort(s1, z0, -0.05), ort(s1, z1 - 0.05, -0.05), ort(s0, z1 - 0.05, -0.05)], DUNKEL);
        bl(NS, [ort(s0, z1 - 0.05, 0), ort(s1, z1 - 0.05, 0), ort(s1, z1 - 0.05, -T), ort(s0, z1 - 0.05, -T)], DUNKEL);
        const mass = (w, h) => [[0, 0], [w / 0.1, 0], [w / 0.1, h / 0.1], [0, h / 0.1]]; // prettier-ignore
        bl(
          ND,
          [ort(s0, z0, 0.004), ort(s1, z0, 0.004), ort(s1, z1 + 0.004, 0.004), ort(s0, z1 + 0.004, 0.004)],
          [1, 1, 1],
          mass(l, z1 - z0)
        );
        bl(
          ND,
          [ort(s0, z1 + 0.004, 0.004), ort(s1, z1 + 0.004, 0.004), ort(s1, z1 + 0.004, -T), ort(s0, z1 + 0.004, -T)],
          [1, 1, 1],
          mass(l, T)
        );
        if (auf) {
          const zu = max(z0, maximal(B, s0, s1, 'kopf', min) - 0.3),
            rueck = (s, z, d) => ort(s, z, -T - d);
          for (const [j, c] of GBGEL.zellen(s0 + 0.01, s1 - 0.01, zu, z1 - 0.012, g, g * 0.88, k + 30, 0.007, 0.7).entries()) // prettier-ignore
            if ((c.P || c).length > 2)
              GBLINIE.stein(NS, c.P || c, rueck, { k: k + 35 + j * 0.7, d0: -0.06, d1: -0.012 + 0.012 * rnd(k + j, 7), r: 0.024, w: 0.02, rau: 0.008, fein: 0, mitte: true, ton: ton(S, k + j * 1.1), um: re }); // prettier-ignore
          for (const [N, d, c] of [[NS, -0.05, DUNKEL], [ND, 0.004, [1, 1, 1]]]) // prettier-ignore
            bl(N, [rueck(s1, zu, d), rueck(s0, zu, d), rueck(s0, z1, d), rueck(s1, z1, d)], c, N === ND && mass(l, z1 - zu)); // prettier-ignore
        }
        // the end of the row – and beside steps that of every basket that stands higher than the next one
        for (const [da, s, hin, zu] of [
          [!M.zu && !b && !i, s0, -1, z0],
          [!M.zu && b === alle.length - 1 && i === n - 1, s1, 1, z0],
          ...(auf ? [-1, 1].map(e => [i + e >= 0 && i + e < n && hoch(i + e) < z1 - 0.04, e < 0 ? s0 : s1, e, hoch(i + e) - 0.05]) : []), // prettier-ignore
        ]) {
          if (!da) continue;
          const { um, E } = ende(M, B, s, hin, ort),
            tafel = d => gedreht(um, [E(0, zu, d), E(T, zu, d), E(T, z1, d), E(0, z1, d)]);
          for (const [j, c] of GBGEL.zellen(0.01, T - 0.01, zu, z1 - 0.012, g, g * 0.88, k + 80 + hin, 0.007, 0.7).entries()) // prettier-ignore
            if ((c.P || c).length > 2)
              GBLINIE.stein(NS, c.P || c, E, { k: k + 85 + hin * 3 + j * 0.7, d0: -0.06, d1: -0.012 + 0.012 * rnd(k + j, 6), r: 0.024, w: 0.02, rau: 0.008, fein: 0, mitte: true, ton: ton(S, k + j * 1.7), um }); // prettier-ignore
          blatt(NS, tafel(-0.05), DUNKEL);
          blatt(ND, tafel(0.004), [1, 1, 1], mass(T, z1 - zu));
        }
      }
    });
    GBLINIE.teil(K, 'ln_stein', NS, { ph: 2, bt: 'Gabionenstein' });
    GBLINIE.teil(K, 'gel_draht', ND, { ph: 2, bt: 'Drahtkorb' });
  }

  // ---------------- palisades ----------------
  function palisaden(K, M, saat) {
    const N = GBLINIE.netz(),
      T = D.palisaden,
      R = 0.06,
      e = 8;
    let zahl = 0;
    bahn(M, T / 2).forEach((B, b) => {
      const n = max(1, round(B.G / 0.124)),
        l = B.G / n;
      for (let i = 0; i < n; i++) {
        const q = B.at((i + 0.5) * l),
          k = saat + b * 71 + i,
          z1 = q.kopf + 0.03 + (rnd(k, 1) - 0.5) * 0.02,
          z0 = q.fuss - EIN;
        if (q.kopf - q.fuss < 0.05) continue;
        zahl++;
        const r = R * (0.97 + 0.06 * rnd(k, 2)),
          w = rnd(k, 3) * 6,
          ring = (z, f) =>
            Array.from({ length: e }, (_, j) => [
              q.x + Math.cos((j / e) * 2 * PI) * r * f,
              q.y + Math.sin((j / e) * 2 * PI) * r * f,
              z,
            ]),
          c = GBLINIE.ton(k, 'grau'),
          hell = [0.86, 0.8, 0.7].map((v, j) => v * (0.9 + 0.2 * rnd(k, 5)) * (0.6 + 0.4 * c[j]));
        GBLINIE.loft(N, [ring(z0, 1), ring(z1 - 0.012, 1), ring(z1, 0.8)], {
          rund: true,
          uv: (a, j) => [w + (j / e) * 0.38, a ? z1 - z0 : 0],
          farbe: a => (a ? c : c.map(v => v * 0.7)),
          zu: [false, true],
          stirn: hell,
        });
      }
    });
    GBLINIE.teil(K, 'ln_holz', N, { ph: 2, bt: 'Palisade' });
    return zahl;
  }

  // ---------------- all walls of one area ----------------
  // steg: they stand beside steps, whoever goes up there sees their backs
  function baue(K, o, L, B = {}, steg = false) {
    if (!L.length) return B;
    const art = ARTEN[o.mauer] ? o.mauer : 'trocken',
      T = D[art],
      X = { m2: 0, lang: 0, hoch: 0 };
    for (const M of L) {
      const z = M.p.length - (M.zu ? 0 : 1);
      for (let i = 0; i < z; i++) {
        const [a, b] = [M.p[i], M.p[(i + 1) % M.p.length]],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        X.lang += l;
        X.m2 += (l * (a[3] - a[2] + b[3] - b[2])) / 2;
      }
      X.hoch = max(X.hoch, M.hoch || 0);
    }
    let zahl = 0;
    const NH = GBLINIE.netz();
    L.forEach((M, i) => {
      zahl += { trocken, beton, gabionen, palisaden }[art](K, M, 31 + i * 517, X, steg) || 0;
      if (art !== 'trocken')
        for (const P of bahn(M, M.seite === 'tal' ? 0.038 : T - 0.01))
          // (just before the ground's own edge)
          hinten(NH, M, P, flaeche(M, P), 0, 0.02, maximal(P, 0, P.G, 'fuss', min) - EIN);
      // what stops the walker below it, what carries the one on top
      for (const P of bahn(M, T / 2)) {
        const n = max(1, ceil(P.G / 0.9 - 1e-6));
        for (let j = 0; j < n; j++) {
          const [a, b] = [P.at((P.G * j) / n), P.at((P.G * (j + 1)) / n)],
            l = hypot(b.x - a.x, b.y - a.y),
            lage = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (atan2(b.y - a.y, b.x - a.x) * 180) / PI },
            [z0, z1] = [min(a.fuss, b.fuss), max(a.kopf, b.kopf)];
          if (z1 - z0 < 0.05) continue;
          K.C.push([-l / 2, l / 2, -T / 2, T / 2, z0, z1, lage]);
          K.W.push([-l / 2, l / 2, -T / 2, T / 2, z1, lage]);
        }
      }
    });
    GBLINIE.teil(K, 'ln_stein', NH, { ph: 1, bt: 'Hinterfüllung' });
    einkauf(K, art, X, zahl);
    return Object.assign(B, { mauer: { art, ...X } });
  }
  // what is bought for it, in the words of the other walls (gbau/gb_gelaende.js: the prices go by them)
  function einkauf(K, art, { lang, m2 }, zahl) {
    const G = GBGEL.MASS,
      r = v => round(v * 100) / 100,
      fl = (was, menge, e) => K.fl('Garten', was, r(menge), e);
    fl('Schotter 0/32 für das Fundament (30 cm)', lang * (ARTEN[art].dick + 0.2) * G.FUND, 'm³');
    if (art === 'trocken') {
      const t = m2 * ARTEN.trocken.dick * G.HOHL * G.DICHTE;
      fl('Mauersteine Naturstein, bruchrau, 10 bis 40 cm', t, 't');
      fl('Hintermauerung und Zwicker (kleine Steine, Bruch)', t * 0.15, 't');
      fl('Decksteine Naturstein, 7 cm stark', lang, 'm');
    } else if (art === 'beton') fl('Winkelstütze Beton, 50 cm breit', ceil(lang / 0.5), 'Stück');
    else if (art === 'gabionen') {
      fl('Gabionenkörbe verzinkt, Maschen 10 × 10 cm', ceil(lang * max(1, ceil((m2 / lang) * 2 - 0.2))), 'Stück');
      fl('Gabionensteine 60/120, frostfest', m2 * ARTEN.gabionen.dick * 1.6, 't');
    } else {
      K.holz('Garten', 'Palisaden, Rundholz Ø 12 cm', [12, 12], r((m2 / lang) * 1.5 + 0.03), zahl);
      fl('Noppenbahn hinter dem Holz', m2, 'm²');
    }
    fl('Dränagekies 16/32 hinter der Mauer (20 cm)', m2 * G.DRAEN, 'm³');
    fl('Filtervlies hinter der Mauer', m2 * 1.2, 'm²');
    fl('Dränrohr DN 100 mit Auslass', lang + 2, 'm');
  }
  return { BETON, ARTEN, baue, bahn, blatt, ton: k => ton(GBLINIE.STEINE.sand, k) };
})();
