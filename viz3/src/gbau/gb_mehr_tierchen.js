// ===================== natur-tierchen: what brings animals into the garden – to be set in the plan (TIERE2, pure – gathered by gb_mehr.js) =====================
// Falko, 22.12.2026: „Kleine Tiere überall“. A nest box, a feeder, a heap of leaves, a heap of field stones, a hedgehog's hut (the dead hedge
// is natur-linien's: hecke-frei, „Benjeshecke“): each built as one builds it (hole sizes, heights, the sand in front of the stones), each with the word of the adviser and what it costs. Whom it brings says
// tiere/garten_tierchen_rein.js; the tits sit on the box and the feeder, the hedgehog comes out of the leaves.
// Looks: everything is one free mesh with colours per point (K.netz, a key 'weg_kante_…' – the plain material with point colours that the ways'
// loose stones and edgings use, gb_weg3d.js): boards with their grain, bark, single leaves, stones with moss – one draw call, no picture.
//   TIERE2 = { typen, klein, ganz, PREISE, STUNDEN, SCHRITTE, rat(typ, o, front), sitz(typ, o) }
export const TIERE2 = (() => {
  const TAU = Math.PI * 2,
    { sin, cos, abs, min, max, floor, sqrt, PI, hypot } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    mix = (a, b, t) => a + (b - a) * t;
  const rnd = (i, k = 0) => {
    const v = sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453;
    return v - floor(v);
  };
  // sRGB hex → linear
  const F = {};
  const lin = h =>
    F[h] ||
    (F[h] = [16, 8, 0].map(s => {
      const v = ((h >> s) & 255) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    }));
  const misch = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
    hell = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  // soft noise in space, 0 … 1
  function rausch(x, y, z) {
    const X = floor(x),
      Y = floor(y),
      Z = floor(z),
      s = t => t * t * (3 - 2 * t),
      u = s(x - X),
      v = s(y - Y),
      w = s(z - Z),
      g = (i, j, k) => rnd(X + i + (Y + j) * 57.3, Z + k + 13);
    return mix(
      mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v),
      mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v),
      w
    );
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm = a => {
      const l = hypot(...a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // ---------------------------------------------------------------- the mesh ----------------------------------------------------------------
  function netz() {
    const N = { pos: [], nor: [], c: [], tri: [] };
    const v = (p, n, f) => {
      N.pos.push(p[0], p[1], p[2]);
      N.nor.push(n[0], n[1], n[2]);
      N.c.push(f[0], f[1], f[2]);
      return N.pos.length / 3 - 1;
    };
    const t = (a, b, c) => N.tri.push(a, b, c);
    // a frame: where a piece stands and how it is turned (az about the vertical, kipp about its own x) – (p) → place, (n, true) → direction
    const lage = (o, az = 0, kipp = 0, roll = 0) => {
      const ca = cos(az),
        sa = sin(az),
        ck = cos(kipp),
        sk = sin(kipp),
        cr = cos(roll),
        sr = sin(roll);
      return (p, nur) => {
        const x0 = p[0] * cr + p[2] * sr,
          z0 = -p[0] * sr + p[2] * cr,
          y1 = p[1] * ck - z0 * sk,
          z1 = p[1] * sk + z0 * ck,
          x = x0 * ca - y1 * sa,
          y = x0 * sa + y1 * ca;
        return nur ? [x, y, z1] : [x + o[0], y + o[1], z1 + o[2]];
      };
    };
    const hier = p => p;
    // a board: its length along `lang` (0 x, 1 y, 2 z); the grain in strips, a knot here and there, the end grain darker, the edges worn
    function brett(a, farbe, k, L = hier, lang = 0, o = {}) {
      const B = [
          [a[0], a[1]],
          [a[2], a[3]],
          [a[4], a[5]],
        ],
        ton = 0.86 + 0.24 * rnd(k, 1);
      if (o.grau !== 0) farbe = misch(farbe, lin(0x8d8577), 0.12 + 0.38 * rnd(k, 2)); // (weathered, each board its own way)
      for (let ax = 0; ax < 3; ax++)
        for (const s of [0, 1]) {
          const u = (ax + 1) % 3,
            w = (ax + 2) % 3,
            // strips across the grain, a few pieces along it
            nu =
              ax === lang
                ? 1
                : u === lang
                  ? max(1, Math.round((B[u][1] - B[u][0]) / 0.16))
                  : max(1, Math.round((B[u][1] - B[u][0]) / 0.018)),
            nw =
              ax === lang
                ? 1
                : w === lang
                  ? max(1, Math.round((B[w][1] - B[w][0]) / 0.16))
                  : max(1, Math.round((B[w][1] - B[w][0]) / 0.018)),
            n = [0, 0, 0];
          n[ax] = s ? 1 : -1;
          const nn = L(n, true),
            id = [];
          for (let i = 0; i <= nu; i++)
            for (let j = 0; j <= nw; j++) {
              const p = [0, 0, 0];
              p[ax] = B[ax][s];
              p[u] = mix(B[u][0], B[u][1], i / nu);
              p[w] = mix(B[w][0], B[w][1], j / nw);
              const quer = u === lang ? j : i,
                laengs = u === lang ? p[u] : p[w],
                rand = ax !== lang && (quer === 0 || quer === (u === lang ? nw : nu)) ? 0.86 : 1,
                f =
                  ax === lang
                    ? 0.62
                    : ton *
                      rand *
                      (0.74 + 0.46 * rnd(quer + k * 7, ax * 3 + s)) *
                      (0.86 + 0.28 * rausch(laengs * 7, quer * 0.7, k)),
                ast = ax !== lang && rnd(floor(laengs * 5) + k * 3, quer + ax) > 0.985 ? 0.55 : 1;
              id.push(v(L(p), nn, hell(o.nass && p[2] < o.nass ? hell(farbe, 0.7) : farbe, f * ast)));
            }
          const q = (i, j) => id[i * (nw + 1) + j];
          for (let i = 0; i < nu; i++)
            for (let j = 0; j < nw; j++)
              if (s) {
                t(q(i, j), q(i + 1, j), q(i + 1, j + 1));
                t(q(i, j), q(i + 1, j + 1), q(i, j + 1));
              } else {
                t(q(i, j), q(i + 1, j + 1), q(i + 1, j));
                t(q(i, j), q(i, j + 1), q(i + 1, j + 1));
              }
        }
    }
    // the same path with n points, smoothly through the old ones
    const fein = (P, n) =>
      Array.from({ length: n }, (_, i) => {
        const u = (i / (n - 1)) * (P.length - 1),
          e = min(P.length - 2, floor(u)),
          f = u - e,
          a = P[max(0, e - 1)],
          b = P[e],
          c = P[e + 1],
          d = P[min(P.length - 1, e + 2)];
        return [0, 1, 2].map(
          q =>
            0.5 *
            (2 * b[q] +
              (c[q] - a[q]) * f +
              (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f +
              (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)
        );
      });
    // a branch, a trunk, a stake: through the points P, thinner to its end; rinde(u, w, i) → colour; the cut end pale with its rings
    function ast(P, r0, r1, seiten, rinde, k, o = {}) {
      if (o.ringe) P = fein(P, o.ringe);
      const n = P.length,
        R = [];
      for (let i = 0; i < n; i++) {
        const d = norm(sub(P[min(n - 1, i + 1)], P[max(0, i - 1)])),
          a = norm(kreuz(abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], d)),
          b = kreuz(d, a),
          u = i / (n - 1),
          r = mix(r0, r1, u),
          row = [];
        for (let j = 0; j < seiten; j++) {
          const w = (j / seiten) * TAU,
            m = 1 + (o.knorr || 0.1) * (rnd(i * 3 + j + k, 5) - 0.5) * 2,
            q = add([a[0] * cos(w), a[1] * cos(w), a[2] * cos(w)], b, sin(w));
          row.push(v(add(P[i], q, r * m), q, rinde(u, w, i * 7 + j, P[i][2], j + k * 3)));
        }
        R.push(row);
      }
      for (let i = 0; i < n - 1; i++)
        for (let j = 0; j < seiten; j++) {
          const j2 = (j + 1) % seiten;
          t(R[i][j], R[i][j2], R[i + 1][j2]);
          t(R[i][j], R[i + 1][j2], R[i + 1][j]);
        }
      for (const [e, s] of o.enden === false
        ? []
        : [
            [0, -1],
            [n - 1, 1],
          ]) {
        const r = mix(r0, r1, e ? 1 : 0);
        if (r < 0.006) continue;
        const d = norm(sub(P[e ? n - 1 : 1], P[e ? n - 2 : 0])),
          m = [d[0] * s, d[1] * s, d[2] * s],
          h = o.holz || lin(0xc7a878),
          c = v(add(P[e], m, r * 0.03), m, hell(h, 0.72)),
          ring = R[e].map((q, j) =>
            v([N.pos[q * 3], N.pos[q * 3 + 1], N.pos[q * 3 + 2]], m, hell(h, 0.88 + 0.2 * rnd(j, k)))
          );
        for (let j = 0; j < seiten; j++)
          s > 0 ? t(c, ring[j], ring[(j + 1) % seiten]) : t(c, ring[(j + 1) % seiten], ring[j]);
      }
    }
    // a path from a in the direction d, bent a little by the way
    const lauf = (a, d, len, n, k, krumm = 0.12, haengt = 0) => {
      const P = [a];
      let q = norm(d);
      for (let i = 1; i < n; i++) {
        q = norm([
          q[0] + (rnd(k + i, 21) - 0.5) * krumm * 2,
          q[1] + (rnd(k + i, 22) - 0.5) * krumm * 2,
          q[2] + (rnd(k + i, 23) - 0.5) * krumm * 2 - haengt,
        ]);
        P.push(add(P[i - 1], q, len / (n - 1)));
      }
      return P;
    };
    // a dry leaf: folded along its rib, its edges curled up; `beide`: seen from below as well (what lies flat is not)
    function blatt(m, richt, hoch, l, b, farbe, k, beide = true) {
      const d = norm(richt),
        q = norm(kreuz(hoch, d)),
        h = norm(kreuz(d, q)),
        f = 0.12 + 0.3 * rnd(k, 31),
        pt = (x, y, z) => add(add(add(m, d, x * l), q, y * b), h, z * b),
        P = [
          pt(-0.5, 0, 0),
          pt(-0.14, 0.5, f),
          pt(0.24, 0.42, f * 1.2),
          pt(0.5, 0, 0.1),
          pt(0.24, -0.42, f * 1.2),
          pt(-0.14, -0.5, f),
        ],
        F = P.map((p, i) => hell(farbe, i === 0 || i === 3 ? 0.74 : 0.9 + 0.22 * rnd(k + i, 32)));
      for (const s of beide ? [1, -1] : [1]) {
        const id = P.map((p, i) =>
          v(
            p,
            norm(add([h[0] * s, h[1] * s, h[2] * s], q, i === 0 || i === 3 ? 0 : (i < 3 ? -0.35 : 0.35) * s)),
            s > 0 ? F[i] : hell(F[i], 0.8)
          )
        );
        for (const [e, g, i] of [
          [0, 3, 2],
          [0, 2, 1],
          [0, 4, 3],
          [0, 5, 4],
        ])
          s > 0 ? t(id[e], id[g], id[i]) : t(id[e], id[i], id[g]);
      }
    }
    // a field stone: a lump with a dozen broken faces, its edges rubbed blunt, lying as it came to lie; moss on what looks up, lichen in spots.
    // Its skin is where sum (x·n / e)^p = 1 over the faces (n, e) – so the normal is exact and the faces stay flat on a coarse net.
    function stein(m, r, k, farbe, o = {}) {
      const nb = r > 0.13 ? (o.grob ? 13 : 18) : r > 0.07 ? (o.grob ? 9 : 12) : o.grob ? 7 : 8,
        nh = r > 0.13 ? (o.grob ? 9 : 12) : r > 0.07 ? (o.grob ? 6 : 8) : 5,
        s = [1 + 0.4 * rnd(k, 41), 0.8 + 0.25 * rnd(k, 42), 0.55 + 0.25 * rnd(k, 43)],
        L = lage(m, rnd(k, 44) * TAU, (rnd(k, 45) - 0.5) * 0.7, (rnd(k, 46) - 0.5) * 0.7),
        nf = 11 + floor(rnd(k, 47) * 4),
        pw = o.rund || 14 + 16 * rnd(k, 48),
        FL = Array.from({ length: nf }, (_, i) => {
          const z = 1 - (2 * (i + 0.5)) / nf + (rnd(k + i, 49) - 0.5) * 0.25,
            w = i * 2.39996 + (rnd(k + i, 50) - 0.5) * 0.9,
            q = sqrt(max(0, 1 - z * z)),
            e = 0.74 + 0.24 * rnd(k + i, 53);
          return [(q * cos(w)) / e, (q * sin(w)) / e, z / e];
        }),
        id = [];
      const haut = d => {
        let S = 0;
        const g = [0, 0, 0];
        for (const n of FL) {
          const e = n[0] * d[0] + n[1] * d[1] + n[2] * d[2];
          if (e <= 0) continue;
          const h = Math.pow(e, pw - 1);
          S += h * e;
          for (let i = 0; i < 3; i++) g[i] += h * n[i];
        }
        return [Math.pow(S, -1 / pw), g];
      };
      for (let j = 0; j <= nh; j++) {
        const row = [];
        for (let i = 0; i < nb; i++) {
          const a = (j / nh) * PI,
            b = (i / nb) * TAU,
            d = [sin(a) * cos(b), sin(a) * sin(b), cos(a)],
            [f, g] = haut(d),
            nn = L(norm([g[0] / s[0], g[1] / s[1], g[2] / s[2]]), true),
            w = L([d[0] * r * s[0] * f, d[1] * r * s[1] * f, d[2] * r * s[2] * f]),
            fl = rausch(w[0] * 13 + k, w[1] * 13, w[2] * 13),
            moos =
              (o.moos || 0) *
              clamp((nn[2] - 0.3) * 1.8, 0, 1) *
              clamp((rausch(w[0] * 6, w[1] * 6, k * 0.1) - 0.42) * 4, 0, 1);
          let c = hell(farbe, 0.68 + 0.6 * fl);
          if (rausch(w[0] * 27, w[1] * 27, w[2] * 27 + k) > 0.72) c = misch(c, lin(0xc4bd9c), 0.45);
          c = misch(c, lin(0x59652a), moos * 0.85);
          row.push(v(w, nn, hell(c, clamp(0.5 + (w[2] - (o.fuss || 0)) * 5, 0.5, 1))));
        }
        id.push(row);
      }
      for (let j = 0; j < nh; j++)
        for (let i = 0; i < nb; i++) {
          const i2 = (i + 1) % nb;
          // (its underside lies on others or in the ground: nobody sees it)
          if (
            (!o.ganz && N.nor[id[j + 1][i] * 3 + 2] < -0.6) ||
            max(N.pos[id[j][i] * 3 + 2], N.pos[id[j][i2] * 3 + 2]) < (o.boden ?? -9)
          )
            continue;
          t(id[j][i], id[j + 1][i], id[j + 1][i2]);
          t(id[j][i], id[j + 1][i2], id[j][i2]);
        }
    }
    // a hill over its foot: h(x, y) its height inside the ellipse (a, b); colours by farbe(x, y, u)
    function huegel(a, b, h, farbe, ringe = 7, seiten = 26, k = 0, franse = 0, von = 0, bis = ringe) {
      const id = [],
        rand = w =>
          1 +
          0.09 * sin(w * 3 + k) +
          0.06 * sin(w * 5 - k * 2) +
          franse * (rausch(cos(w) * 3.2 + k, sin(w) * 3.2, 1) - 0.62),
        p = (i, j) => {
          const u = i / ringe,
            w = (j / seiten) * TAU,
            f = rand(w) * u,
            x = a * f * cos(w),
            y = b * f * sin(w);
          return [x, y, h(x, y, u, w)];
        };
      for (let i = von; i <= bis; i++) {
        const row = [];
        for (let j = 0; j < seiten; j++) {
          const q = p(i, j),
            e = 0.02,
            f = (x, y) => {
              const w = Math.atan2(y / b, x / a);
              return h(x, y, min(1.05, hypot(x / a, y / b) / rand(w)), w);
            },
            n = norm([f(q[0] - e, q[1]) - f(q[0] + e, q[1]), f(q[0], q[1] - e) - f(q[0], q[1] + e), 2 * e]);
          row.push(v(q, n, farbe(q[0], q[1], i / ringe)));
        }
        id.push(row);
      }
      for (let i = 0; i < bis - von; i++)
        for (let j = 0; j < seiten; j++) {
          const j2 = (j + 1) % seiten;
          t(id[i][j], id[i + 1][j], id[i + 1][j2]);
          t(id[i][j], id[i + 1][j2], id[i][j2]);
        }
    }
    // a blade of grass or straw from p
    const halm = (p, d, l, b, farbe) => {
      const e = add(p, norm(d), l),
        q = norm(kreuz(d, [0, 0, 1])),
        n = [0, 0, 1];
      for (const s of [1, -1]) {
        const i = [v(add(p, q, b), n, hell(farbe, 0.7)), v(add(p, q, -b), n, hell(farbe, 0.7)), v(e, n, farbe)];
        s > 0 ? t(...i) : t(i[0], i[2], i[1]);
      }
    };
    // a round, flat disc looking along +y (the entrance hole), with a paler rim
    const loch = (x, y, z, r, rand) => {
      const n = [0, 1, 0],
        c = v([x, y, z], n, [0.004, 0.003, 0.002]),
        a = [],
        b = [],
        e = [];
      for (let i = 0; i < 18; i++) {
        const w = (i / 18) * TAU;
        a.push(v([x + cos(w) * r, y, z + sin(w) * r], n, [0.012, 0.009, 0.006]));
        b.push(v([x + cos(w) * r, y + 0.0006, z + sin(w) * r], n, hell(rand, 0.6)));
        e.push(v([x + cos(w) * r * 1.16, y + 0.0004, z + sin(w) * r * 1.16], n, rand));
      }
      for (let i = 0; i < 18; i++) {
        const j = (i + 1) % 18;
        t(c, a[j], a[i]);
        t(b[i], b[j], e[j]);
        t(b[i], e[j], e[i]);
      }
    };
    return Object.assign(N, { v, t, lage, brett, ast, lauf, blatt, stein, huegel, halm, loch });
  }
  // what a part is made of, for the drawings of the booklet (gb_heft_bild.js): [material there, loose: leaves, seeds, twigs]
  const STOFF = {
    Pfahl: ['stamm'],
    Einflug: ['zink'],
    Dachpappe: ['dach_pappe'],
    Stamm: ['stamm'],
    Dachseite: ['dach_schindel'],
    Futter: ['erde', 1],
    Knödel: ['sand'],
    Laub: ['mulch', 1],
    Reisig: ['stamm', 1],
    Sand: ['sand'],
    Findling: ['w_stein'],
    Stein: ['w_stein'],
    Wurzel: ['stamm'],
    Kräuter: ['blatt', 1],
    Ziegel: ['klinker'],
    Polster: ['mulch', 1],
    Grün: ['blatt', 1],
  };
  // what was meshed so far becomes a part of the thing: of the phase ph (gb_aufbau.js), named bt (the building plan, gb_werk_tierchen.js, takes the
  // parts by their names; bg: which one of several), kg heavy, with the box round it, x: more for the plan. Hands back an empty mesh for what comes next
  const teil = (K, N, ph, bt, kg, bg, x) => {
    K.phase(ph);
    if (N.tri.length) {
      const a = [9, -9, 9, -9, 9, -9];
      for (let i = 0; i < N.pos.length; i++) {
        const q = (i % 3) * 2;
        if (N.pos[i] < a[q]) a[q] = N.pos[i];
        if (N.pos[i] > a[q + 1]) a[q + 1] = N.pos[i];
      }
      K.netz(
        'weg_kante_tier',
        Object.assign(
          { ph, bt, kg, a, hm: (STOFF[bt] || ['schal'])[0], blatt: !!(STOFF[bt] || [])[1] },
          { pos: N.pos, nor: N.nor, c: N.c, tri: N.tri },
          bg != null ? { bg: String(bg) } : null,
          x
        )
      );
    }
    return netz();
  };
  // barks: (u along, w around, i a number of the point, z its height, j its strip) → colour
  const RINDE = {
    fichte: (u, w, i) => hell(lin(0x6f5a48), 0.72 + 0.5 * rnd(i, 51)),
    hasel: (u, w, i) => hell(lin(0x7a6650), 0.75 + 0.45 * rnd(i, 52)),
    weide: (u, w, i) => hell(lin(0x7f7448), 0.75 + 0.45 * rnd(i, 53)),
    grau: (u, w, i) => hell(lin(0x837a6c), 0.7 + 0.5 * rnd(i, 54)),
    // birch: white skin, dark scars lying across it, blacker and torn towards the foot
    birke: (u, w, i, z, j) => {
      const q = rausch(cos(w) * 2.1 + 5, sin(w) * 2.1 + 5, z * 38 + 40),
        fuss = clamp(0.42 - z * 0.75, 0, 0.3);
      return q > 0.7 - fuss
        ? misch(lin(0x3a332d), lin(0xa59c90), clamp(1 - (q - 0.7 + fuss) * 9, 0, 0.7))
        : hell(misch(lin(0xe0dbd0), lin(0xb9a58c), 0.5 * rausch(w * 2, z * 9, 3)), 0.86 + 0.16 * rnd(j, 56));
    },
    // a peeled robinia pole, greying, with cracks along it
    rob: (u, w, i, z, j) =>
      hell(
        misch(lin(0x8a7352), lin(0x8b867c), 0.35 + 0.5 * rausch(w * 1.5, z * 2, 7)),
        (0.7 + 0.42 * rnd(j, 57)) * (0.88 + 0.24 * rausch(w * 3, z * 16, 2))
      ),
  };
  const HERBST = [
    0x6e4c2e, 0x7c5736, 0x5c4129, 0x8a643c, 0x98703f, 0x745233, 0xa67f42, 0x664b36, 0x865c33, 0x503928,
  ].map(lin);
  const laubfarbe = k => hell(HERBST[floor(rnd(k, 61) * HERBST.length)], 0.78 + 0.4 * rnd(k, 62));
  // loose leaves on a height h(x, y), n of them inside the ellipse; lose: beside the heap in the grass
  function streuLaub(N, a, b, h, n, k, o = {}) {
    for (let i = 0; i < n; i++) {
      const w = rnd(i, k) * TAU,
        u = sqrt(rnd(i, k + 1));
      if (o.von != null && (u < o.von || u >= o.bis)) continue;
      const x = a * u * cos(w),
        y = b * u * sin(w),
        e = 0.03,
        g = [h(x - e, y) - h(x + e, y), h(x, y - e) - h(x, y + e), 2 * e],
        kx = (rnd(i, k + 2) - 0.5) * 0.9,
        ky = (rnd(i, k + 3) - 0.5) * 0.9,
        n0 = norm(add(norm(g), [kx, ky, 0])),
        d = [cos(w * 3 + i), sin(w * 3 + i), (rnd(i, k + 4) - 0.5) * 0.4],
        l = 0.055 + 0.05 * rnd(i, k + 5);
      N.blatt(
        [x, y, h(x, y) + 0.006 + 0.012 * rnd(i, k + 6)],
        d,
        n0,
        l,
        l * (0.5 + 0.25 * rnd(i, k + 7)),
        laubfarbe(i * 3 + k),
        i + k,
        abs(kx) + abs(ky) > 0.5
      );
    }
  }
  // ---------------------------------------------------------------- nest box ----------------------------------------------------------------
  const FUER = {
    kohl: { r: 0.016, name: 'Kohlmeise', w: 0.15, h: 0.27 },
    blau: { r: 0.0135, name: 'Blaumeise', w: 0.13, h: 0.24 },
    star: { r: 0.0235, name: 'Star', w: 0.17, h: 0.33 },
    halb: { r: 0, name: 'Rotkehlchen', w: 0.15, h: 0.21 },
  };
  // its measures: w half as wide, z0 … z1, y0 the back (it leans on the post), y1 the front's outer face, zl the hole's middle, vz the front's upper edge
  function nistMass(o) {
    const E = FUER[o.fuer] || FUER.kohl,
      w = E.w / 2 + (o.w - 0.4) * 0.15, // (drawn wider: up to 3 cm more room inside)
      z0 = o.h - E.h - 0.05,
      z1 = z0 + E.h;
    return {
      E,
      w,
      z0,
      z1,
      y0: 0.052,
      y1: 0.115 + w,
      zl: z1 - 0.088,
      vz: o.fuer === 'halb' ? z0 + E.h * 0.52 : z1 - 0.028,
    };
  }
  function nistkasten(K, T, o, B) {
    let N = netz();
    const { E, w, z0, z1, y0, y1, zl, vz } = nistMass(o),
      h = o.h,
      t = 0.018,
      holz = lin(0xa58d68),
      vorn = lin(0xb49a72),
      k = Math.round(h * 40);
    // the post: a peeled robinia pole (what is in the ground is not drawn)
    N.ast(
      [
        [0, 0, -0.05],
        [0.004, -0.003, h * 0.3],
        [-0.004, 0.003, h * 0.7],
        [0, 0, z1 + 0.02],
      ],
      0.05,
      0.042,
      12,
      RINDE.rob,
      k,
      { knorr: 0.06, ringe: 26 }
    );
    N = teil(K, N, 1, 'Pfahl', 14);
    // (60 cm of it stand in the ground; it is sold in half metres)
    K.fl('Garten', `Pfahl Robinie 8 cm, ${String(Math.ceil((z1 + 0.62) * 2) / 2).replace('.', ',')} m`, 1, 'Stück');
    // the back board with its two fixing laths ends, above and below
    N.brett(
      [-w * 0.55, w * 0.55, y0 - 0.008, y0 + t * 0.9, z0 - 0.09, z1 + 0.07],
      hell(holz, 0.9),
      k + 1,
      undefined,
      2
    );
    N = teil(K, N, 2, 'Leiste', 0.6);
    N.brett([-w, w, y0 + t * 0.9, y0 + t * 1.9, z0, z1 - 0.004], holz, k + 2, undefined, 2);
    N = teil(K, N, 2, 'Rückwand', 0.5);
    for (const s of [-1, 1]) {
      N.brett(
        [s > 0 ? w - t : -w, s > 0 ? w : -w + t, y0 + t * 1.9, y1 - t, z0, z1 - 0.02],
        hell(holz, 0.95),
        k + 4 + s,
        undefined,
        2
      );
      N = teil(K, N, 2, 'Seite', 0.4, s < 0 ? 'l' : 'r');
    }
    N.brett([-w + t, w - t, y0 + t * 1.9, y1 - t, z0 + 0.012, z0 + 0.012 + t], hell(holz, 0.8), k + 7, undefined, 0);
    N = teil(K, N, 2, 'Boden', 0.1);
    N.brett([-w, w, y1 - t, y1, z0, vz], vorn, k + 8, undefined, 2);
    N = teil(K, N, 2, 'Vorderwand', 0.5);
    if (o.fuer === 'halb') {
      // the half-open front: the dark inside behind it, a few stalks and leaves over the sill
      N.brett(
        [-w + t, w - t, y0 + t * 2, y0 + t * 2 + 0.002, vz - 0.04, z1 - 0.02],
        lin(0x1c1712),
        k + 9,
        undefined,
        2
      );
      for (let i = 0; i < 26; i++)
        N.halm(
          [(rnd(i, 71) - 0.5) * (E.w - 0.05), y1 - 0.04 - rnd(i, 72) * 0.05, vz - 0.01],
          [(rnd(i, 73) - 0.5) * 1.6, 0.5 + rnd(i, 74), 0.35 * (rnd(i, 75) - 0.3)],
          0.05 + 0.05 * rnd(i, 76),
          0.0012,
          hell(lin(0xb79a5c), 0.7 + 0.5 * rnd(i, 77))
        );
    } else {
      // the plate against the woodpecker, four nails, the hole
      if (o.fuer !== 'star') {
        N.brett([-0.034, 0.034, y1, y1 + 0.0012, zl - 0.034, zl + 0.034], lin(0x9ea3a4), k + 10, undefined, 2);
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          N.brett(
            [
              x * 0.027 - 0.0022,
              x * 0.027 + 0.0022,
              y1 + 0.001,
              y1 + 0.0032,
              zl + z * 0.027 - 0.0022,
              zl + z * 0.027 + 0.0022,
            ],
            lin(0x4a4a48),
            k + 11,
            undefined,
            2
          );
      }
      N.loch(0, y1 + 0.0016, zl, E.r, o.fuer === 'star' ? lin(0xc9ae82) : lin(0x7f8486));
      for (let i = 0; i < 5; i++)
        N.halm(
          [(rnd(i, 81) - 0.5) * E.r, y1 + 0.001, zl - E.r * 0.8],
          [(rnd(i, 82) - 0.5) * 1.4, 1, -0.5 * rnd(i, 83)],
          0.02 + 0.02 * rnd(i, 84),
          0.0009,
          lin(0xc0a468)
        );
    }
    N = teil(K, N, 2, 'Einflug', 0.1);
    // the roof: a wide board falling to the front, felt over it, a drip edge
    const L = N.lage([0, y0 - 0.012, z1 + 0.012], 0, -0.13);
    N.brett([-w - 0.035, w + 0.035, 0, y1 - y0 + 0.065, 0, 0.018], hell(holz, 0.85), k + 12, L, 0);
    N = teil(K, N, 2, 'Dach', 0.5);
    N.brett([-w - 0.039, w + 0.039, -0.004, y1 - y0 + 0.07, 0.018, 0.0215], lin(0x3b3c3a), k + 13, L, 0);
    N.brett([-w - 0.039, w + 0.039, y1 - y0 + 0.066, y1 - y0 + 0.07, 0.0, 0.0215], lin(0x34353a), k + 14, L, 0);
    teil(K, N, 2, 'Dachpappe', 0.2);
    K.col(-0.06, 0.06, -0.06, 0.06, 0, z0);
    K.fl('Garten', `Nistkasten ${E.name} – Bretter 20 mm, ungehobelt, nur außen geölt`, 1, 'Stück');
    B.top = h + 0.03;
    B.bare = false;
    B.info = { fuer: o.fuer };
    return B;
  }
  // ---------------------------------------------------------------- bird feeder ----------------------------------------------------------------
  function futterhaus(K, T, o, B) {
    let N = netz();
    const h = o.h,
      k = Math.round(h * 50),
      zt = h - 0.36,
      hx = o.w / 2 - 0.07,
      hy = 0.17,
      la = lin(0xb08a5a),
      gr = lin(0x9b8a70);
    // a birch trunk in a ground sleeve (not drawn)
    N.ast(
      [
        [0, 0, -0.05],
        [0.006, 0.004, zt * 0.35],
        [-0.006, 0.002, zt * 0.7],
        [0, 0, zt - 0.02],
      ],
      0.056,
      0.046,
      11,
      RINDE.birke,
      k,
      { knorr: 0.05, ringe: 84 }
    );
    N = teil(K, N, 1, 'Stamm', 9);
    K.fl('Garten', 'Birkenstamm als Fuß, 10 cm, mit Bodenhülse', 1, 'Stück');
    for (const s of [-1, 1]) {
      N.ast(
        [
          [s * 0.03, 0, zt - 0.22],
          [s * hx * 0.75, 0, zt - 0.02],
        ],
        0.016,
        0.014,
        6,
        RINDE.birke,
        k + s
      );
      N = teil(K, N, 2, 'Strebe', 0.3, s < 0 ? 'l' : 'r');
    }
    // the table with its rim, open at the corners so that rain runs off
    N.brett([-hx, hx, -hy, hy, zt - 0.02, zt], la, k + 1);
    N = teil(K, N, 2, 'Tisch', 1.8);
    for (const s of [-1, 1]) {
      N.brett(
        [-hx + 0.03, hx - 0.03, s > 0 ? hy - 0.014 : -hy, s > 0 ? hy : -hy + 0.014, zt, zt + 0.032],
        hell(la, 0.92),
        k + 2 + s
      );
      N = teil(K, N, 2, 'Rand', 0.2, s < 0 ? 'h' : 'v');
      N.brett(
        [s > 0 ? hx - 0.014 : -hx, s > 0 ? hx : -hx + 0.014, -hy + 0.03, hy - 0.03, zt, zt + 0.032],
        hell(la, 0.88),
        k + 5 + s,
        undefined,
        1
      );
      N = teil(K, N, 2, 'Rand', 0.2, s < 0 ? 'l' : 'r');
    }
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        N.brett(
          [
            x * (hx - 0.03) - 0.011,
            x * (hx - 0.03) + 0.011,
            y * (hy - 0.026) - 0.011,
            y * (hy - 0.026) + 0.011,
            zt,
            zt + 0.2,
          ],
          hell(la, 0.95),
          k + 8 + x * 2 + y,
          undefined,
          2
        );
        N = teil(K, N, 2, 'Pfosten', 0.1, x + ',' + y);
      }
    // the roof: split shingles in three courses on each side, each a little askew
    const nei = 0.62,
      lf = (hy + 0.075) / cos(nei);
    for (const s of [-1, 1]) {
      for (let r = 0; r < 3; r++) {
        const n = Math.round((2 * hx + 0.1) / 0.07),
          b = (2 * hx + 0.1) / n;
        for (let i = 0; i < n; i++) {
          const x = -hx - 0.05 + (i + 0.5 + (r % 2 ? 0.25 : -0.05)) * b,
            q = r * 40 + i + (s > 0 ? 300 : 0),
            u0 = lf * (1 - (r + 1) / 3) - 0.0,
            L = N.lage(
              [x, 0, zt + 0.2 + hy * Math.tan(nei) + 0.012],
              s > 0 ? 0 : PI,
              -nei - 0.035 + (rnd(q, 91) - 0.5) * 0.03
            );
          N.brett(
            [
              -b * 0.47,
              b * 0.47,
              max(0, u0 - 0.03),
              u0 + lf / 3 + 0.012 + 0.012 * rnd(q, 92),
              (2 - r) * -0.004,
              (2 - r) * -0.004 + 0.008,
            ],
            hell(misch(gr, lin(0x6f6a60), rnd(q, 93)), 0.85 + 0.3 * rnd(q, 94)),
            q,
            L,
            1
          );
        }
      }
      N = teil(K, N, 2, 'Dachseite', 1.4, s < 0 ? 'h' : 'v');
    }
    N.brett(
      [
        -hx - 0.055,
        hx + 0.055,
        -0.022,
        0.022,
        zt + 0.2 + hy * Math.tan(nei) + 0.012,
        zt + 0.2 + hy * Math.tan(nei) + 0.024,
      ],
      hell(gr, 0.8),
      k + 20
    );
    N = teil(K, N, 2, 'First', 0.2);
    // the gables
    for (const s of [-1, 1]) {
      const x = s * (hx - 0.03),
        n = [s, 0, 0],
        c = hell(la, 0.85),
        a = [
          [x, -hy, zt + 0.2],
          [x, hy, zt + 0.2],
          [x, 0, zt + 0.2 + hy * Math.tan(nei)],
        ].map(p => N.v(p, n, c)),
        b = [
          [x - s * 0.012, -hy, zt + 0.2],
          [x - s * 0.012, hy, zt + 0.2],
          [x - s * 0.012, 0, zt + 0.2 + hy * Math.tan(nei)],
        ].map(p => N.v(p, [-s, 0, 0], hell(c, 0.8)));
      s > 0 ? (N.t(a[0], a[1], a[2]), N.t(b[0], b[2], b[1])) : (N.t(a[0], a[2], a[1]), N.t(b[0], b[1], b[2]));
      N = teil(K, N, 2, 'Giebel', 0.3, s < 0 ? 'l' : 'r');
    }
    // what is on the table: sunflower seeds, oats, crumbs of fat
    for (let i = 0; i < 230; i++) {
      const u = sqrt(rnd(i, 95)),
        w = rnd(i, 96) * TAU,
        x = cos(w) * u * (hx - 0.05),
        y = sin(w) * u * (hy - 0.04),
        z = zt + 0.004 + 0.012 * (1 - u) * rnd(i, 97),
        f = [lin(0x1f1c1a), lin(0x2c2826), lin(0xd8c392), lin(0xc9a868)][floor(rnd(i, 98) * 4)],
        d = rnd(i, 99) * TAU,
        l = 0.0055,
        n = [0, 0, 1],
        p = [
          N.v([x + cos(d) * l, y + sin(d) * l, z], n, f),
          N.v([x - sin(d) * l * 0.5, y + cos(d) * l * 0.5, z + 0.002], n, hell(f, 1.2)),
          N.v([x - cos(d) * l, y - sin(d) * l, z], n, f),
          N.v([x + sin(d) * l * 0.5, y - cos(d) * l * 0.5, z + 0.002], n, hell(f, 0.8)),
        ];
      N.t(p[0], p[1], p[2]);
      N.t(p[0], p[2], p[3]);
    }
    N = teil(K, N, 2, 'Futter', 0.3);
    // two fat balls in their net under the eaves
    for (const s of [-1, 1]) {
      const m = [s * (hx + 0.028), s * 0.05, zt + 0.1];
      N.stein(m, 0.03, 700 + s, lin(0xb59c74), { fuss: -9, ganz: true, rund: 4 });
      // (v25-sinn: up to the shingles – it ended below the eaves)
      N.ast([add(m, [0, 0, 0.025]), [m[0] * 0.98, m[1], zt + 0.3]], 0.0016, 0.0016, 4, () => lin(0x4d6a3a), 3, {
        enden: false,
      });
      N = teil(K, N, 2, 'Knödel', 0.1, s < 0 ? 'l' : 'r');
    }
    K.col(-0.07, 0.07, -0.07, 0.07, 0, h);
    K.fl('Garten', 'Futterhaus aus Lärche mit Schindeldach', 1, 'Stück');
    K.fl('Garten', 'Sonnenblumenkerne, Haferflocken, Fettfutter für einen Winter', 1, 'Satz');
    B.top = h;
    B.bare = false;
    return B;
  }
  // ---------------------------------------------------------------- the heap of leaves ----------------------------------------------------------------
  function laubhaufen(K, T, o, B) {
    let N = netz();
    const a = o.w / 2,
      b = o.d / 2,
      H = o.h,
      k = Math.round(o.w * 30 + o.d * 70),
      // the height: steep at the side, a hollow way in at the front (local +y) for the one who lives in it
      h = (x, y) => {
        const u = hypot(x / a, y / b),
          v0 = max(0, 1 - Math.pow(min(1, u / 0.96), 2.3)),
          ein = Math.exp(-((x / 0.17) ** 2)) * clamp((y / b - 0.35) * 2.2, 0, 1);
        return H * v0 * (0.88 + 0.24 * rausch(x * 2.6 + k, y * 2.6, 1)) * (1 - 0.72 * ein);
      };
    const kubik = v => max(0.1, +v.toFixed(1)),
      A = PI * a * b;
    // a frame of branches leaning against each other keeps the hollow open
    let da = 0;
    for (let i = 0; i < 15; i++) {
      const w = rnd(i, k + 11) * TAU,
        x = a * 0.72 * cos(w),
        y = b * 0.72 * sin(w);
      if (abs(x) < 0.16 && y > 0) continue; // (not across the way in)
      N.ast(
        N.lauf([x, y, 0.02], [-cos(w), -sin(w), 0.62 * (H / a)], a * 0.9, 5, i * 9 + k, 0.08, 0.02),
        0.013,
        0.007,
        5,
        i % 3 ? RINDE.hasel : RINDE.grau,
        i
      );
      if (++da % 3 === 0) N = teil(K, N, 1, 'Ast', 1.2, da / 3);
    }
    N = teil(K, N, 1, 'Ast', 0.8, 'x');
    K.fl('Garten', 'Reisig als Gerüst', kubik(A * H * 0.12), 'm³');
    // the leaves in rings from the foot to the top: below one skin, mottled like leaves in the shade of others, on it the single ones
    for (const [von, bis] of [
      [11, 15],
      [8, 11],
      [4, 8],
      [0, 4],
    ]) {
      N.huegel(
        a * 0.97,
        b * 0.97,
        (x, y) => h(x, y) - 0.014 + 0.02 * (rausch(x * 21, y * 21, 9) - 0.5),
        (x, y, u) =>
          hell(
            laubfarbe(floor(x * 37 + 900) * 7 + floor(y * 37 + 900) * 131),
            0.42 + 0.3 * rausch(x * 17, y * 17, 2) - 0.12 * u
          ),
        15,
        52,
        k,
        0,
        von,
        bis
      );
      streuLaub(N, a * 0.95, b * 0.95, h, Math.round(clamp(A * 900, 700, 2200)), k + 20, {
        von: von / 15,
        bis: bis / 15 + (bis === 15 ? 1 : 0),
      });
      if (bis === 15) {
        // the dark way in
        const y = b * 0.8,
          n = [0, 0.8, 0.6],
          c = N.v([0, y - 0.05, 0.075], n, [0.006, 0.004, 0.003]),
          r = [];
        for (let i = 0; i <= 10; i++) {
          const w = PI * (i / 10);
          r.push(N.v([cos(w) * 0.09, y - 0.02 - 0.05 * sin(w), 0.01 + sin(w) * 0.125], n, [0.02, 0.014, 0.009]));
        }
        for (let i = 0; i < 10; i++) N.t(c, r[i + 1], r[i]);
      }
      N = teil(K, N, 2, 'Laub', Math.round(A * H * 0.45 * 60 * ((bis * bis - von * von) / 225) * 10) / 10 + 0.5, von);
    }
    // branches on top keep the wind from taking the leaves
    for (let i = 0; i < 20; i++) {
      const w = rnd(i, k + 11) * TAU,
        u = 0.35 + 0.5 * rnd(i, k + 12),
        x = a * u * cos(w),
        y = b * u * sin(w);
      N.ast(
        N.lauf(
          [x, y, h(x, y) - 0.04],
          [cos(w + 2 + i), sin(w + 2 + i), 0.25 * rnd(i, 13)],
          (0.32 + 0.45 * rnd(i, k + 14)) * min(1, a / 0.85),
          5,
          i * 9 + k,
          0.16,
          0.05
        ),
        0.006 + 0.007 * rnd(i, 15),
        0.0025,
        5,
        i % 3 ? RINDE.hasel : RINDE.grau,
        i
      );
      if (i % 7 === 6) N = teil(K, N, 2, 'Reisig', 0.7, (i - 6) / 7);
    }
    // and leaves the wind has carried off all the same, on the grass around
    streuLaub(
      N,
      a + min(0.3, a * 0.3),
      b + min(0.3, b * 0.35),
      (x, y) => max(0.012, h(x, y)),
      Math.round(clamp(A * 60, 60, 150)),
      k + 40
    );
    teil(K, N, 2, 'Reisig', 0.6, 'x');
    K.fl('Garten', 'Laub, trocken', kubik(A * H * 0.45), 'm³');
    K.col(-a * 0.75, a * 0.75, -b * 0.75, b * 0.75, 0, H * 0.8);
    B.top = H;
    return B;
  }
  // ---------------------------------------------------------------- the heap of field stones ----------------------------------------------------------------
  function steinhaufen(K, T, o, B) {
    let N = netz();
    const a = o.w / 2,
      b = o.d / 2,
      H = o.h,
      k = Math.round(o.w * 50 + o.d * 30),
      by = -b * 0.18, // the heap stands at the back, the sand lies in front of it (local +y: to the sun)
      hb = b * 0.8,
      h = (x, y) => H * 0.86 * max(0, 1 - Math.pow(min(1, hypot(x / (a * 0.92), (y - by) / hb)), 1.7));
    // sand to lay eggs in: a flat bed in front, its edge fraying into the grass
    N.huegel(
      a * 0.95,
      b * 0.97,
      (x, y, u) =>
        0.035 * (1 - u ** 4) * (0.6 + 0.8 * rausch(x * 6, y * 6, 4)) +
        0.006 * (rausch(x * 30, y * 30, 6) - 0.5) -
        0.022 * u ** 6,
      (x, y, u) =>
        misch(
          hell(
            lin(0xb39a6c),
            0.74 + 0.4 * rausch(x * 34, y * 34, 5) + (rnd(floor(x * 60), floor(y * 60)) > 0.9 ? -0.22 : 0)
          ),
          lin(0x5d5434),
          clamp((u - 0.72) * 2.6 + 0.6 * (rausch(x * 12, y * 12, 8) - 0.5), 0, 0.85)
        ),
      12,
      48,
      k,
      0.3
    );
    N = teil(K, N, 1, 'Sand', Math.round(o.w * o.d * 0.35 * 0.3 * 1600));
    K.fl('Garten', 'Sand, ungewaschen, 30 cm tief', max(0.1, +(o.w * o.d * 0.35 * 0.3).toFixed(2)), 'm³');
    const FARBE = [0xa39a86, 0x8f8470, 0xb3a487, 0x857c6c, 0xbcae90, 0x9c8b70, 0xa07d62].map(lin), // shell limestone and a little red sandstone
      S = [];
    // big ones below, half in the ground, then up in courses, small ones into the gaps
    let q = 0;
    const kg = r => Math.round(r ** 3 * 5400), // (limestone, a lump of about half the ball's volume)
      lege = (r0, r1, anzahl, innen, tief, name, je) => {
        let n = 0,
          m = 0,
          gr = 0;
        // (how many in this load, and the largest one's size in cm – for the plan)
        const dazu = () => ({ zahl: ((n - 1) % je) + 1, mass: [1.24, 1.84, 2.4].map(f => Math.round(gr * f * 100)) });
        for (let i = 0; i < anzahl * 6 && q < 400; i++) {
          if (anzahl <= 0) break;
          const w = rnd(i, k + q + 61) * TAU,
            u = sqrt(rnd(i, k + q + 62)) * innen,
            x = a * 0.9 * u * cos(w),
            y = by + hb * u * sin(w),
            r = mix(r0, r1, rnd(i, k + q + 63)) * min(1, 0.6 + H * 0.8);
          // it comes to lie on those beneath it
          let z = -r * tief;
          for (const s of S) {
            const d = hypot(s[0] - x, s[1] - y),
              m = (s[3] + r) * 0.86;
            if (d < m) z = max(z, s[2] + sqrt(max(0, m * m - d * d)) * 0.62);
          }
          if (z > h(x, y) + r * 0.35) continue;
          S.push([x, y, z, r]);
          N.stein([x, y, z + r * 0.2], r, k * 3 + q * 7, FARBE[floor(rnd(q, 64) * FARBE.length)], {
            moos: 0.75,
            grob: o.w * o.d > 4, // (a large heap: many stones, each a little coarser)
            boden: 0,
            fuss: z < 0.02 ? 0 : z - 0.1,
          });
          q++;
          anzahl--;
          m += kg(r);
          gr = max(gr, r);
          if (++n % je === 0) {
            N = teil(K, N, 2, name, max(1, m), q, dazu());
            m = gr = 0;
          }
        }
        N = teil(K, N, 2, name, max(1, m), q + 'x', dazu());
      };
    const A = o.w * o.d;
    lege(0.17, 0.24, Math.round(4 + A * 3), 0.85, 0.25, 'Findling', 1);
    lege(0.12, 0.18, Math.round(6 + A * 7), 0.8, 0.2, 'Stein', 3);
    lege(0.07, 0.12, Math.round(8 + A * 10), 0.95, 0.2, 'Stein', 5);
    lege(0.04, 0.07, Math.round(8 + A * 9), 1.05, 0.2, 'Stein', 8);
    // a dead root laid over it: a warm place to look out from
    N.ast(
      N.lauf([-a * 0.55, by + hb * 0.2, h(-a * 0.5, by) * 0.8 + 0.1], [1, 0.25, 0.12], o.w * 0.55, 7, k, 0.16),
      0.045,
      0.018,
      8,
      RINDE.grau,
      k,
      { knorr: 0.22 }
    );
    N = teil(K, N, 2, 'Wurzel', 4);
    // thyme and stonecrop at the foot
    for (let i = 0; i < Math.round(26 * o.w); i++) {
      const w = rnd(i, k + 71) * PI,
        x = a * 0.86 * cos(w) + (rnd(i, 72) - 0.5) * 0.12,
        y = by + hb * 0.98 * sin(w) + (rnd(i, 73) - 0.5) * 0.1,
        l = 0.02 + 0.015 * rnd(i, 74);
      if (rnd(floor(w * 5), k + 75) < 0.45) continue;
      for (let j = 0; j < 4; j++)
        N.blatt(
          [x + (rnd(i * 4 + j, 76) - 0.5) * 0.05, y + (rnd(i * 4 + j, 77) - 0.5) * 0.05, 0.035 + 0.02 * rnd(i + j, 78)],
          [cos(j * 1.7 + i), sin(j * 1.7 + i), 0.7],
          [0, 0.2, 1],
          l,
          l * 0.7,
          hell(lin(rnd(i, 79) > 0.86 ? 0xb06a94 : 0x6b8048), 0.8 + 0.4 * rnd(i + j, 80)),
          i + j
        );
    }
    teil(K, N, 2, 'Kräuter', 1);
    K.fl(
      'Garten',
      'Feldsteine und Bruchsteine, 10–40 cm',
      max(0.1, +(PI * a * 0.9 * hb * H * 0.42 * 1.7).toFixed(1)),
      't'
    );
    K.col(-a * 0.7, a * 0.7, by - hb * 0.75, by + hb * 0.75, 0, H * 0.8);
    B.top = H;
    return B;
  }
  // ---------------------------------------------------------------- the hedgehog's hut ----------------------------------------------------------------
  function igelhaus(K, T, o, B) {
    let N = netz();
    const a = o.w / 2,
      b = o.d / 2,
      H = o.h,
      k = Math.round(o.w * 100),
      la = lin(0x9a7f58),
      zi = 0.03;
    // on two rows of bricks, so that the wood stays dry
    for (const s of [-1, 1]) {
      N.brett(
        [s * a * 0.6 - 0.05, s * a * 0.6 + 0.05, -b + 0.04, b - 0.04, -0.03, zi],
        lin(0x8f5444),
        k + s,
        undefined,
        1,
        { grau: 0 }
      );
      N = teil(K, N, 1, 'Ziegel', 7, s < 0 ? 'l' : 'r');
    }
    K.fl('Garten', 'Ziegelsteine als Auflager', 4, 'Stück');
    // boards one over the other; at the front the way in, 13 by 13 cm, at the left
    const hoch = (H - zi - 0.03) / 3,
      zo = zi + 0.145;
    for (const w of ['h', 'l', 'r', 'v']) {
      for (let r = 0; r < 3; r++) {
        const u = zi + r * hoch + 0.003,
          z = zi + (r + 1) * hoch,
          s = w === 'r';
        if (w === 'h') N.brett([-a, a, -b, -b + 0.02, u, z], la, k + 3 + r);
        else if (w !== 'v')
          N.brett(
            [s ? a - 0.02 : -a, s ? a : -a + 0.02, -b + 0.02, b - 0.02, u, z],
            hell(la, 0.94),
            k + 7 + r * 2 + s,
            undefined,
            1
          );
        else if (u < zo) {
          N.brett([-a, -a + 0.075, b - 0.02, b, u, z], la, k + 17 + r);
          N.brett([-a + 0.205, a, b - 0.02, b, u, z], la, k + 20 + r);
          if (z > zo) N.brett([-a + 0.075, -a + 0.205, b - 0.02, b, zo, z], la, k + 23 + r);
        } else N.brett([-a, a, b - 0.02, b, u, z], la, k + 26 + r);
      }
      N = teil(K, N, 2, 'Wand', w === 'l' || w === 'r' ? 1.6 : 2, w);
    }
    // inside: dark, with a partition against the cat, dry leaves in the way in
    N.brett([-a + 0.07, -a + 0.21, b - 0.17, b - 0.168, zi, zi + 0.16], [0.012, 0.009, 0.006], k + 30, undefined, 0, {
      grau: 0,
    });
    N = teil(K, N, 2, 'Trennwand', 1);
    N.brett([-a + 0.075, -a + 0.205, b - 0.17, b - 0.005, zi, zi + 0.006], lin(0x2e2115), k + 31, undefined, 0, {
      grau: 0,
    });
    for (let i = 0; i < 26; i++) {
      const l = 0.05 + 0.03 * rnd(i, 101);
      N.blatt(
        [-a + 0.14 + (rnd(i, 102) - 0.5) * 0.11, b - 0.1 + rnd(i, 103) * 0.16, zi + 0.01 + 0.025 * rnd(i, 104)],
        [cos(i * 2.3), sin(i * 2.3), 0.1],
        [(rnd(i, 105) - 0.5) * 0.7, 0.2, 1],
        l,
        l * 0.6,
        laubfarbe(i + 7),
        i + 50
      );
    }
    N = teil(K, N, 2, 'Polster', 0.4);
    // the lid, felt on it, turf and leaves over all
    const L = N.lage([0, 0, H - 0.03], 0, -0.045);
    N.brett([-a - 0.04, a + 0.04, -b - 0.03, b + 0.05, 0, 0.02], hell(la, 0.85), k + 33, L);
    N = teil(K, N, 2, 'Deckel', 3.5);
    N.brett([-a - 0.042, a + 0.042, -b - 0.032, b + 0.054, 0.018, 0.024], lin(0x34352f), k + 34, L, 0, { grau: 0 });
    N = teil(K, N, 2, 'Dachpappe', 0.8);
    for (let i = 0; i < 190; i++) {
      const p = L([
          (rnd(i, 111) - 0.5) * (2 * a + 0.06),
          (rnd(i, 112) - 0.5) * (2 * b + 0.05),
          0.026 + 0.014 * rnd(i, 113),
        ]),
        gruen = rnd(i, 114) < 0.35,
        l = 0.045 + 0.04 * rnd(i, 115);
      if (gruen)
        for (let j = 0; j < 5; j++)
          N.halm(
            add(p, [(rnd(i + j, 116) - 0.5) * 0.04, (rnd(i + j, 117) - 0.5) * 0.04, -0.01]),
            [(rnd(i + j, 118) - 0.5) * 0.8, (rnd(i + j, 119) - 0.5) * 0.8, 1],
            0.03 + 0.045 * rnd(i + j, 120),
            0.0022,
            hell(lin(0x6d8a3c), 0.7 + 0.6 * rnd(i + j, 121))
          );
      else
        N.blatt(
          p,
          [cos(i), sin(i), 0.1],
          [(rnd(i, 122) - 0.5) * 0.7, (rnd(i, 123) - 0.5) * 0.7, 1],
          l,
          l * 0.6,
          laubfarbe(i + 31),
          i + 200
        );
    }
    N = teil(K, N, 2, 'Grün', 1.5);
    // three branches so that nothing blows away, leaves heaped against the walls
    for (let i = 0; i < 4; i++)
      N.ast(
        N.lauf(
          [-a - 0.12 + 0.05 * i, (rnd(i, 131) - 0.5) * b * 1.4, H + 0.01 + 0.012 * i],
          [1, (rnd(i, 132) - 0.5) * 0.7, 0.02],
          o.w + 0.2 + 0.2 * rnd(i, 133),
          6,
          i * 11 + k,
          0.08
        ),
        0.011,
        0.005,
        6,
        [RINDE.hasel, RINDE.grau][i % 2],
        i
      );
    N = teil(K, N, 2, 'Zweige', 1.2);
    for (let i = 0; i < 210; i++) {
      const s = i % 3,
        x =
          s === 0
            ? -a - 0.02 - rnd(i, 141) * 0.16
            : s === 1
              ? a + 0.02 + rnd(i, 142) * 0.16
              : (rnd(i, 143) - 0.5) * 2 * a,
        y = s === 2 ? -b - 0.02 - rnd(i, 144) * 0.16 : (rnd(i, 145) - 0.5) * 2 * b,
        dist = s === 0 ? -a - x : s === 1 ? x - a : -b - y,
        l = 0.05 + 0.04 * rnd(i, 146);
      N.blatt(
        [x, y, max(0.012, (0.15 - dist * 0.85) * rnd(i, 147))],
        [cos(i * 1.3), sin(i * 1.3), 0.15],
        [
          (rnd(i, 148) - 0.5) * 0.9 + (s === 0 ? -0.5 : s === 1 ? 0.5 : 0),
          (rnd(i, 149) - 0.5) * 0.9 - (s === 2 ? 0.5 : 0),
          1,
        ],
        l,
        l * 0.6,
        laubfarbe(i + 77),
        i + 500
      );
    }
    teil(K, N, 2, 'Laub', 2);
    K.col(-a, a, -b, b, 0, H);
    K.fl('Garten', 'Igelhaus: Bretter 20 mm, unbehandelt, Dachpappe', 1, 'Stück');
    B.top = H + 0.04;
    return B;
  }
  // ---------------------------------------------------------------- the catalogue ----------------------------------------------------------------
  const DATEN = [
    {
      id: 'nistkasten',
      name: 'Nistkasten',
      text: 'Ungehobelte Bretter auf einem Robinienpfahl, das Dach mit Überstand, das Einflugloch passend für den, der einziehen soll.',
      w: 0.4,
      d: 0.5,
      h: 2.2,
      gr: [
        ['niedrig', 0.4, 0.5, 1.8],
        ['mittel', 0.4, 0.5, 2.2],
        ['hoch', 0.4, 0.5, 2.8],
      ],
      lim: { w: [0.4, 0.5], d: [0.5, 0.5], h: [1.6, 3] },
      wahl: [
        {
          k: 'fuer',
          name: 'Für wen',
          def: 'kohl',
          opt: [
            { id: 'kohl', name: 'Kohlmeise', text: 'Loch 32 mm' },
            { id: 'blau', name: 'Blaumeise', text: 'Loch 26–28 mm' },
            { id: 'star', name: 'Star', text: 'Loch 45–50 mm, größerer Kasten' },
            { id: 'halb', name: 'Halbhöhle', text: 'halb offen: Rotkehlchen, Bachstelze, Hausrotschwanz' },
          ],
        },
      ],
      bau: nistkasten,
      schritte: [
        [
          'Pfahl',
          'Robinienpfahl mindestens 60 cm tief einschlagen und feststampfen. Glatt lassen, dann kommen Katze und Marder schlechter hinauf; eine Blechmanschette hilft zusätzlich.',
        ],
        [
          'Kasten',
          'Kasten mit der Rückwand anschrauben, das Loch nach Osten bis Südosten, leicht nach vorn geneigt, damit kein Regen hineinläuft. Die Vorderwand bleibt zum Ausräumen abnehmbar.',
        ],
      ],
      std: 3,
      rat: (o, x) => [
        [
          x.nord ? 'hint' : 'gut',
          'nistkasten',
          x.nord
            ? 'Der Nistkasten schaut zur Wetterseite – besser nach Osten bis Südosten drehen.'
            : 'Der Nistkasten schaut von der Wetterseite weg.',
          'Loch nach Osten bis Südosten, zwei bis drei Meter hoch, freier Anflug, kein Ast darunter, auf dem eine Katze sitzen kann. Im September ausräumen und mit heißem Wasser ausbürsten, ohne Spritzmittel. Zwei Kästen für dieselbe Art mindestens zehn Meter auseinander.',
        ],
      ],
    },
    {
      id: 'futterhaus',
      name: 'Vogelfutterhaus',
      text: 'Tisch mit Rand und Schindeldach auf einem Birkenstamm – für Meisen, Spatzen und Rotkehlchen, die schönste Aussicht im Winter.',
      w: 0.6,
      d: 0.5,
      h: 1.75,
      gr: [
        ['mittel', 0.6, 0.5, 1.75],
        ['hoch', 0.6, 0.5, 2],
      ],
      lim: { w: [0.55, 0.9], d: [0.5, 0.5], h: [1.6, 2.1] },
      bau: futterhaus,
      schritte: [
        [
          'Stamm',
          'Bodenhülse einschlagen, den Birkenstamm einsetzen und lotrecht festschrauben. Ringsum zwei Meter frei lassen.',
        ],
        [
          'Tisch und Dach',
          'Tisch mit zwei Streben auf den Stamm setzen, die Ecken im Rand offen lassen, damit Wasser abläuft. Dach aufsetzen und in drei Reihen mit Schindeln decken, immer die Fuge der unteren Reihe überdeckt.',
        ],
      ],
      std: 5,
      rat: () => [
        [
          'tipp',
          'futterhaus',
          'Futterhaus: frei stellen, zwei bis drei Meter neben Busch oder Hecke.',
          'So sehen die Vögel die Katze kommen und haben es doch nicht weit in die Deckung. Füttern von November bis Februar: Sonnenblumenkerne, Haferflocken in Fett; nichts Gesalzenes, kein Brot. Den Tisch jede Woche ausfegen, damit sich keine Krankheiten ausbreiten. Fensterscheiben mindestens drei Meter weg oder beklebt.',
        ],
      ],
    },
    {
      id: 'laubhaufen',
      name: 'Laubhaufen',
      text: 'Laub vom eigenen Rasen über ein Gerüst aus Zweigen gehäuft, vorn ein Eingang: hier schläft der Igel von November bis März.',
      w: 1.7,
      d: 1.4,
      h: 0.6,
      gr: [
        ['klein', 1.3, 1.1, 0.5],
        ['mittel', 1.7, 1.4, 0.6],
        ['groß', 2.4, 1.8, 0.8],
      ],
      lim: { w: [1, 3], d: [0.9, 2.4], h: [0.4, 1] },
      bau: laubhaufen,
      schritte: [
        [
          'Gerüst',
          'Zweige und dünne Äste kreuz und quer zu einer flachen Kuppel legen, innen einen Hohlraum lassen, zur ruhigen Seite einen Eingang so breit wie eine Hand.',
        ],
        [
          'Laub',
          'Trockenes Laub einen halben Meter hoch darüber häufen, kein nasses und kein Gras darunter mischen, zum Schluss Reisig gegen den Wind auflegen.',
        ],
      ],
      std: 1,
      rat: () => [
        [
          'tipp',
          'laubhaufen',
          'Laubhaufen: in eine ruhige, halbschattige Ecke, von Oktober bis April nicht anrühren.',
          'Erst Zweige als Gerüst, darüber einen halben Meter trockenes Laub, obenauf etwas Reisig gegen den Wind. Der Igel will darunter schlafen, nicht umziehen. Im Mai kommt der Rest unter die Hecke oder auf den Kompost.',
        ],
      ],
    },
    {
      id: 'steinhaufen',
      name: 'Lesesteinhaufen',
      text: 'Feldsteine locker aufgeschichtet, davor ein Bett aus Sand: Sonnenplatz und Winterquartier für Eidechsen und Blindschleichen.',
      w: 1.9,
      d: 1.6,
      h: 0.65,
      gr: [
        ['klein', 1.4, 1.2, 0.5],
        ['mittel', 1.9, 1.6, 0.65],
        ['groß', 2.8, 2.2, 0.9],
      ],
      lim: { w: [1.2, 3.4], d: [1, 2.6], h: [0.4, 1.1] },
      bau: steinhaufen,
      schritte: [
        [
          'Mulde und Sand',
          'Mulde ausheben, am besten 80 cm tief, unten Kies und grobe Steine. Zur Sonne hin ein Bett aus ungewaschenem Sand, 30 cm tief.',
        ],
        [
          'Steine',
          'Große Steine zuerst und halb eingegraben, dann kleinere darauf, locker und mit Spalten. Obenauf eine Wurzel als Sonnenplatz, Aushub auf der Nordseite anschütten.',
        ],
      ],
      std: 6,
      rat: (o, x) => [
        [
          x.sued ? 'gut' : 'hint',
          'steinhaufen',
          x.sued
            ? 'Der Steinhaufen liegt mit dem Sand zur Sonne.'
            : 'Den Steinhaufen so drehen, dass das Sandbett nach Süden liegt.',
          'Halb eingraben, unten 80 cm tief: dort bleibt es frostfrei. Steine verschieden groß und locker, ohne Mörtel, damit Spalten bleiben. Der Sand davor muss in der Sonne liegen, dorthin legen Zauneidechsen im Juni ihre Eier. Ringsum einen Streifen hohes Gras stehen lassen.',
        ],
      ],
    },
    {
      id: 'igelhaus',
      name: 'Igelhaus',
      text: 'Kleine Hütte aus Brettern mit Eingang 13 × 13 cm und einer Trennwand gegen Katzen, darüber Dachpappe, Laub und Zweige.',
      w: 0.6,
      d: 0.5,
      h: 0.38,
      gr: [['passend', 0.6, 0.5, 0.38]],
      lim: { w: [0.5, 0.8], d: [0.4, 0.7], h: [0.34, 0.45] },
      bau: igelhaus,
      schritte: [
        ['Auflager', 'Vier Ziegelsteine waagerecht auf den Boden legen, damit das Holz nicht im Nassen steht.'],
        [
          'Hütte',
          'Wände verschrauben, innen die Trennwand mit Durchschlupf, den Deckel nur auflegen. Dachpappe darüber, dann Laub und Zweige.',
        ],
      ],
      std: 3,
      rat: (o, x) => [
        [
          x.nord ? 'hint' : 'gut',
          'igelhaus',
          x.nord
            ? 'Der Eingang vom Igelhaus schaut zur Wetterseite – besser nach Osten oder Süden drehen.'
            : 'Der Eingang vom Igelhaus liegt geschützt.',
          'In den Schatten unter eine Hecke stellen, trockenes Laub daneben legen: einrichten will der Igel selbst. Nicht hineinschauen, solange er schläft. Im April säubern. Damit er überhaupt kommt, braucht der Zaun eine Lücke von 13 × 13 cm.',
        ],
      ],
    },
  ];
  const typen = (H, KLEIN) =>
    DATEN.map(e => ({
      id: e.id,
      name: e.name,
      gruppe: 'Garten und Ausstattung',
      kind: 'klein',
      text: e.text,
      def: Object.assign(
        H({ w: e.w, d: e.d, h: e.h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: e.id, regen: false }),
        Object.fromEntries((e.wahl || []).map(q => [q.k, q.def]))
      ),
      gr: e.gr,
      lim: e.lim,
      fest: KLEIN,
      wahl: e.wahl || [],
    }));
  const BY = Object.fromEntries(DATEN.map(e => [e.id, e]));
  // what the list's rows cost: [beginning of the name, € per unit, is it wood of one's own] (gb_liste.js)
  const PREISE = [
    ['Pfahl Robinie', 14, true],
    ['Nistkasten', 18, true],
    ['Birkenstamm', 12, true],
    ['Futterhaus', 45, true],
    ['Sonnenblumenkerne', 25, false],
    ['Reisig als', 0, false],
    ['Laub, trocken', 0, false],
    ['Sand, ungewaschen', 45, false],
    ['Feldsteine', 40, false],
    ['Ziegelsteine', 0.8, false],
    ['Igelhaus', 30, true],
  ];
  const STUNDEN = Object.fromEntries(DATEN.map(e => [e.id, e.std])),
    SCHRITTE = Object.fromEntries(DATEN.map(e => [e.id, e.schritte])); // the words of the building's phases (gb_aufbau.js)
  // the adviser's words: front: where the thing's front looks (true compass degrees) → [[level, key, text, reason] …]
  const rat = (typ, o, front) => {
    const e = BY[typ];
    if (!e) return [];
    const w = ((front % 360) + 360) % 360;
    return e.rat(o, { nord: w > 215 || w < 20, sued: w > 110 && w < 250 });
  };
  // the places they keep for birds, in the thing's own frame (tiere/garten_tierchen.js): [{ art: 'loch' | 'rand', x, y, z, nx, ny: outwards }]
  const sitz = (typ, o0) => {
    const e = BY[typ];
    if (!e) return [];
    const o = Object.assign({ w: e.w, d: e.d, h: e.h, fuer: 'kohl' }, o0); // (what a planned thing keeps may leave out the defaults)
    if (typ === 'nistkasten') {
      const m = nistMass(o);
      return [{ art: 'loch', x: 0, y: m.y1, z: o.fuer === 'halb' ? m.vz - 0.05 : m.zl - 0.045, nx: 0, ny: 1 }];
    }
    if (typ !== 'futterhaus') return [];
    const z = o.h - 0.36 + 0.032,
      hx = o.w / 2 - 0.07;
    return [-0.62, 0.1, 0.66, 0.6, -0.12, -0.66].map((u, i) => ({
      art: 'rand',
      x: u * hx,
      y: i < 3 ? 0.163 : -0.163,
      z,
      nx: 0,
      ny: i < 3 ? 1 : -1,
    }));
  };
  return {
    typen,
    sitz,
    klein: Object.fromEntries(DATEN.map(e => [e.id, e.bau])),
    ganz: {},
    PREISE,
    STUNDEN,
    SCHRITTE,
    rat,
    DATEN,
  };
})();
