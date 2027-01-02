// ===================== plants without boughs, triangle by triangle: palms, prickly pear, agave (GBSUEDFORM, pure) =====================
// The tree kit grows a trunk, boughs, twigs and hangs leaves on them. A palm has no boughs, a prickly pear is made of its own leaves, an agave is nothing but a rosette: these are worked
// out here, corner by corner, in metres. Each has two nets, as a tree has its wood and its leaves: `fest` what is solid (a trunk, pads, thick leaves) and `laub` cards with a picture of
// gbau/gb_suedlaub_rein.js (fronds, fans), each three times: near, from 30 m, from 110 m (the distances of garden/trees.js).
// Both are drawn by the leaves' own shader program (garden/baum_licht.js): a corner beside the picture (u over 1.5) is painted in its own colour, FARBE divides out what the shader multiplies
// in – so no garden needs a program more for them (gplan/gp_bluete_form.js does the same with its blossoms). gbau/gb_baumform.js makes them into a kind like any other tree's.
//   GBSUEDFORM.baue(name)   → { H, R: its height and radius, hoch, bild, haut: the picture on the solid net (or null), fest: [net, net, net], laub: [net | null × 3], sitze: [x, y, z …] where
//                             blossom and fruit sit, mittel: the mean colour of its leaves }      net: { pos, nor, uv, col, idx }
//   GBSUEDFORM.FORM         the names
export const GBSUEDFORM = (() => {
  const { PI, sin, cos, pow, hypot, max, min, sqrt, floor, abs } = Math,
    TAU = 2 * PI,
    GOLD = 2.39996;
  // ------------------------------------------------ colours and nets ------------------------------------------------
  const U = 2.02,
    V = 0.25,
    streu = (() => {
      const x = Math.imul(floor(U * 26), 1597334673),
        y = Math.imul(floor(V * 2), 3812015801);
      return 0.78 + 0.44 * ((Math.imul(x ^ y, 1597334673) >>> 0) * 2.3283064e-10);
    })(),
    FARBE = [0.142, 0.114, 0.086].map(v => 1 / (v * streu));
  const lin = hex =>
      [1, 3, 5].map(i => {
        const v = parseInt(hex.slice(i, i + 2), 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      }),
    mal = (c, k) => [c[0] * k, c[1] * k, c[2] * k],
    misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    eins = a => mal(a, 1 / (hypot(...a) || 1)),
    weich = (a, b, v) => {
      const t = max(0, min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  function zufall(s) {
    let a = (s * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const neu = () => ({ p: [], n: [], u: [], c: [], i: [] });
  // a corner in its own colour; one that wears the picture (uv given: the colour is a factor on it)
  const ecke = (N, p, n, c, uv) => {
    N.p.push(p[0], p[1], p[2]);
    N.n.push(n[0], n[1], n[2]);
    if (uv) (N.u.push(uv[0], uv[1]), N.c.push(c[0], c[1], c[2]));
    else (N.u.push(U, V), N.c.push(c[0] * FARBE[0], c[1] * FARBE[1], c[2] * FARBE[2]));
    return N.p.length / 3 - 1;
  };
  const fertig = N =>
    N.i.length
      ? {
          pos: Float32Array.from(N.p),
          nor: Float32Array.from(N.n),
          uv: Float32Array.from(N.u),
          col: Float32Array.from(N.c),
          idx: N.p.length / 3 > 65535 ? Uint32Array.from(N.i) : Uint16Array.from(N.i),
        }
      : null;
  // a frame round a direction: two directions across
  const quer = d => {
    const u = eins(kreuz(abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], d));
    return [u, kreuz(d, u)];
  };
  // a round body along points: r(t) its radius, farbe(t, j, i) the colour of ring i, corner j
  function rohr(N, L, seg, r, farbe, dreh = 0) {
    const R = [];
    L.forEach((q, i) => {
      const t = i / (L.length - 1),
        d = eins(plus(L[min(L.length - 1, i + 1)], L[max(0, i - 1)], -1)),
        [u, v] = quer(d),
        Z = [];
      for (let j = 0; j < seg; j++) {
        const a = ((j + (i % 2 ? dreh : 0)) / seg) * TAU,
          n = plus(mal(u, cos(a)), v, sin(a));
        Z.push(ecke(N, plus(q, n, r(t, j, i)), n, farbe(t, j, i)));
      }
      R.push(Z);
    });
    for (let i = 0; i + 1 < R.length; i++)
      for (let j = 0; j < seg; j++) {
        const a = R[i][j],
          b = R[i][(j + 1) % seg],
          c = R[i + 1][j],
          d = R[i + 1][(j + 1) % seg];
        // (turned by half a side from ring to ring the two triangles make the lozenges of a palm's trunk)
        if (dreh && i % 2) N.i.push(a, b, d, a, d, c);
        else N.i.push(a, b, c, b, d, c);
      }
    return R;
  }
  // ------------------------------------------------ palms ------------------------------------------------
  // a frond: a strip along a bent line, folded like a shallow roof the other way up. o: where, a: its azimuth, h: how steep it starts (rad), l long, b half as wide, bieg: how far it bends
  // down (rad), n pieces
  function wedel(N, o, a, h, l, b, bieg, n, c, falte, z) {
    const s = [cos(a), 0, sin(a)], // outwards
      q = [-sin(a), 0, cos(a)], // across
      kipp = (z() - 0.5) * 0.5,
      P = [];
    let p = o;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = h - bieg * pow(t, 1.35),
        d = [s[0] * cos(w), sin(w), s[2] * cos(w)],
        oben = [-s[0] * sin(w), cos(w), -s[2] * sin(w)];
      if (i) p = plus(p, d, l / n);
      // (towards its tip a frond hangs its leaflets, near the trunk it holds them up)
      const f = falte * (1 - 0.9 * t) + kipp * t,
        br = b * (0.55 + 0.45 * sin(PI * min(1, 0.2 + 0.75 * t)));
      P.push({
        p,
        d,
        l: plus(plus(p, q, -br * cos(f)), oben, br * sin(f)),
        r: plus(plus(p, q, br * cos(f)), oben, br * sin(f)),
        nl: plus(mal(oben, cos(f)), q, sin(f)),
        nr: plus(mal(oben, cos(f)), q, -sin(f)),
        t,
      });
    }
    const aus = [s[0] * 0.55, 0.35, s[2] * 0.55];
    for (let i = 0; i < n; i++) {
      const A = P[i],
        B = P[i + 1];
      for (const [x, y, u0, u1, n0, n1] of [
        [A.l, B.l, 0, 0.5, A.nl, B.nl],
        [A.r, B.r, 1, 0.5, A.nr, B.nr],
      ]) {
        const e = (p, n, u, v, k) => ecke(N, p, eins(plus(n, aus, 0.8)), mal(c, k), [u, v]),
          hell = t => 0.62 + 0.5 * t,
          k = e(y, n1, u0, B.t, hell(B.t)),
          m = e(x, n0, u0, A.t, hell(A.t)),
          g = e(A.p, n0, u1, A.t, hell(A.t) * 0.94),
          w = e(B.p, n1, u1, B.t, hell(B.t) * 0.94);
        N.i.push(k, m, g, k, g, w);
      }
    }
    return P;
  }
  // the trunk in the picture of its scars, a tile as high as it is round; above it the thick collar of the last cut stalks. felder: tiles, ringe a tile
  function palmstamm(N, H, r0, r1, felder, ringe, seg) {
    const at = t => [0.1 * sin(t * 2.1) * r0 * 2, -0.25 + (H + 0.25) * t, 0.06 * sin(t * 3) * r0 * 2],
      GRAU = [1, 1, 1],
      ROST = [1.3, 0.98, 0.72];
    for (let f = 0; f < felder; f++) {
      const R = [];
      for (let i = 0; i <= ringe; i++) {
        const t = (f + i / ringe) / felder,
          p = at(t),
          r = (r0 + (r1 - r0) * weich(0, 0.25, t)) * (1 + 0.5 * pow(1 - t, 14)) * (1 + 0.42 * weich(0.86, 0.985, t)),
          Z = [];
        for (let j = 0; j <= seg; j++) {
          const a = (j / seg) * TAU,
            n = [cos(a), 0.1, sin(a)];
          Z.push(ecke(N, plus(p, [cos(a), 0, sin(a)], r), n, mal(misch(GRAU, ROST, weich(0.84, 0.97, t)), 1 - 0.4 * weich(0.9, 1, t)), [j / seg, i / ringe])); // prettier-ignore
        }
        R.push(Z);
      }
      for (let i = 0; i < ringe; i++)
        for (let j = 0; j < seg; j++) N.i.push(R[i][j], R[i][j + 1], R[i + 1][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]); // prettier-ignore
    }
    return at(1);
  }
  function palme({ H, r, l, b, n, jung }) {
    const fest = [],
      laub = [],
      sitze = [];
    [
      [n, 7, 3, 14],
      [floor(n * 0.66), 5, 1, 9],
      [floor(n * 0.42), 3, 1, 6],
    ].forEach(([anz, st, ringe, seg], stufe) => {
      const F = neu(),
        L = neu(),
        z = zufall(88),
        oben = jung ? [0, 0.05, 0] : palmstamm(F, H, r * 1.12, r, 4, ringe, seg);
      for (let i = 0; i < anz; i++) {
        // the youngest in the middle and upright, the oldest below and hanging; each on its own side of the trunk
        const t = (i + 0.5) / anz,
          a = i * GOLD + 0.3 * (z() - 0.5),
          steil = jung ? 1.36 - 0.95 * pow(t, 0.8) : 1.42 - 1.86 * pow(t, 0.82),
          bieg = (jung ? 0.75 : 0.62) + 0.55 * sin(PI * t) + 0.18 * z(),
          lang = l * (0.62 + 0.38 * weich(0, 0.35, t)) * (0.93 + 0.14 * z()),
          rr = jung ? 0.06 + 0.1 * t : r * 0.9,
          o = plus(oben, [cos(a) * rr, (jung ? 0 : 0.42 - 0.62 * t) * r * 2.2, sin(a) * rr]),
          // (the lowest dry up and turn straw)
          alt = jung ? 0 : weich(0.9, 1, t),
          c = misch(misch([1.16, 1.12, 0.92], [0.86, 0.9, 0.86], weich(0.05, 0.6, t)), [1.5, 1.02, 0.8], alt);
        wedel(L, o, a, steil, lang, b * (stufe === 2 ? 1.3 : stufe ? 1.12 : 1), bieg, st, c, 0.62, z);
      }
      if (!jung && stufe < 2) {
        // the orange stalks of its fruit, out between the fronds and over
        const ORANGE = lin('#d98a2b'),
          DATTEL = lin('#c8701c');
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.3,
            s = [cos(a), 0, sin(a)],
            at = t => plus(plus(oben, s, r * 0.9 + 1.25 * t), [0, 0.1 + 0.75 * t - 1.5 * t * t, 0]);
          rohr(F, [0, 0.5, 1].map(at), 3, () => 0.045, () => ORANGE); // prettier-ignore
          const e = at(1),
            m = stufe ? 5 : 11;
          for (let k = 0; k < m; k++) {
            const w = k * GOLD,
              q = plus(e, [cos(w) * 0.16, -0.5 - 0.22 * z(), sin(w) * 0.16]);
            rohr(F, [e, plus(e, [cos(w) * 0.13, -0.18, sin(w) * 0.13]), q], 3, t => (stufe ? 0.05 : 0.032) * (0.5 + 1.1 * t * (1.4 - t)), t => misch(ORANGE, DATTEL, t)); // prettier-ignore
            if (!stufe) sitze.push(...q);
          }
        }
      }
      fest.push(fertig(F));
      laub.push(fertig(L));
    });
    if (!sitze.length) for (let i = 0; i < 12; i++) sitze.push(cos(i) * 0.3, 0.4, sin(i) * 0.3);
    return { bild: 'sued_wedel', haut: 'sued_palmstamm', fest, laub, sitze };
  }
  // the dwarf palm: several short stems in their own fur, leaning out of one foot, each with its ball of stiff fans on long stalks
  function zwergpalme() {
    const STAEMME = [[0, 0, 1.25, 0.05, 1], [0.34, 0.9, 0.85, 0.34, 0.92], [0.36, 3.0, 0.7, 0.42, 0.9], [0.33, 4.7, 0.95, 0.3, 0.95], [0.5, 2.0, 0.35, 0.6, 0.72], [0.52, 5.7, 0.3, 0.62, 0.72], [0.5, 3.9, 0.3, 0.6, 0.7]], // prettier-ignore
      fest = [],
      laub = [],
      sitze = [];
    [
      [15, 7, 10],
      [10, 5, 5],
      [6, 3, 3],
    ].forEach(([n, seg, ringe], stufe) => {
      const F = neu(),
        L = neu(),
        z = zufall(23),
        FELL = lin('#6b5642');
      STAEMME.forEach(([r, a, h, kipp, g], k) => {
        if (stufe === 2 && k > 4) return;
        const s = [cos(a), 0, sin(a)],
          at = t => plus(mal(s, r * (1 + 0.4 * t) + kipp * h * t), [0, -0.1 + (h + 0.1) * t, 0]);
        rohr(F, Array.from({ length: ringe }, (_, i) => at(i / (ringe - 1))), seg, (t, j, i) => 0.105 * g * (i % 2 ? 1.12 : 0.9) * (1 + 0.25 * t), (t, j, i) => mal(FELL, (i % 2 ? 1.15 : 0.66) * (0.9 + 0.2 * z())), 0.5); // prettier-ignore
        const o = at(1);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n,
            b = i * GOLD + k,
            w = 1.45 - 1.75 * pow(t, 0.85) + 0.12 * (z() - 0.5),
            d = eins(plus([cos(b) * cos(w), sin(w), sin(b) * cos(w)], s, 0.25 * (1 - t))),
            l = (stufe === 2 ? 1.16 : 1.02) * g * (0.86 + 0.2 * z()), // (stalk and hand together: the whole card)
            br = l * (stufe === 2 ? 0.6 : 0.5),
            [u0, v0] = quer(d),
            dr = z() * 0.9 - 0.45,
            u = plus(mal(u0, cos(dr)), v0, sin(dr)),
            v = eins(kreuz(d, u)),
            hoch = v[1] < 0 ? -1 : 1, // the hand's palm looks up
            e0 = plus(o, d, 0.03),
            e1 = plus(plus(o, d, l), [0, -0.1 * l, 0]),
            c = mal(misch([1.06, 1.06, 1.02], [0.8, 0.84, 0.8], t), 0.9 + 0.2 * z());
          for (const q of [-1, 1]) {
            // two halves, a little cupped
            const aus = (p, k) => plus(plus(p, u, q * br * k), v, hoch * 0.24 * br * k),
              nn = eins(plus(plus(mal(v, hoch), u, -q * 0.3), plus(d, [0, 0.5, 0]), 0.5)),
              x = q < 0 ? 0 : 1,
              A = ecke(L, aus(e1, 1), nn, mal(c, 1.1), [x, 1]),
              B = ecke(L, aus(e0, 1), nn, mal(c, 0.66), [x, 0]),
              C = ecke(L, e0, nn, mal(c, 0.6), [0.5, 0]),
              D = ecke(L, e1, nn, c, [0.5, 1]);
            L.i.push(A, B, C, A, C, D);
          }
          if (!stufe && i > n * 0.4 && i < n * 0.8) sitze.push(...plus(o, [cos(b) * 0.14, -0.02, sin(b) * 0.14]));
        }
      });
      fest.push(fertig(F));
      laub.push(fertig(L));
    });
    return { bild: 'sued_faecher', fest, laub, sitze };
  }
  // ------------------------------------------------ prickly pear ------------------------------------------------
  // a pad: an oval, thick in the middle, its two faces wearing the picture of the skin; p its foot, d where it grows to, f which way its face looks
  function scheibe(N, p, d, f, l, b, dick, m, c, kern) {
    const q = eins(kreuz(d, f)),
      n = eins(kreuz(q, d)),
      mitte = plus(p, d, l * 0.5),
      rand = a => {
        // (an egg, its narrow end below)
        const y = -cos(a),
          x = sin(a) * (0.86 + 0.16 * y);
        return [x * b * 0.5, y * l * 0.5];
      },
      R = [];
    for (const s of [1, -1]) {
      const M = kern ? [] : null,
        A = [],
        nn = mal(n, s);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU,
          [x, y] = rand(a),
          aus = eins(plus(mal(q, x), d, y)),
          uv = k => [0.5 + (s * x * k) / b, 0.5 + (y * k) / l],
          at = (k, h) => plus(plus(plus(mitte, q, x * k), d, y * k), nn, h);
        A.push(ecke(N, at(1, dick * 0.1), eins(plus(mal(nn, 0.5), aus)), mal(c, 0.86), uv(0.97)));
        if (kern) M.push(ecke(N, at(0.72, dick * 0.42), eins(plus(nn, aus, 0.3)), c, uv(0.72)));
      }
      const o = ecke(N, plus(mitte, nn, dick * 0.5), nn, mal(c, 1.05), [0.5, 0.5]);
      for (let j = 0; j < m; j++) {
        const k = (j + 1) % m,
          [x, y] = s > 0 ? [k, j] : [j, k];
        if (kern) N.i.push(A[x], A[y], M[y], A[x], M[y], M[x], M[x], M[y], o);
        else N.i.push(A[x], A[y], o);
      }
      R.push(A);
    }
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      N.i.push(R[0][j], R[0][k], R[1][k], R[0][j], R[1][k], R[1][j]);
    }
    return {
      rand: a => plus(plus(mitte, q, rand(a)[0]), d, rand(a)[1]),
      aus: a => eins(plus(mal(q, rand(a)[0] / b), d, rand(a)[1] / l)),
      q,
      n,
    };
  }
  function opuntie() {
    // the plant first, pad upon pad; then the same pads three times, finer and coarser
    const z = zufall(5),
      T = [],
      sitze = [];
    const wachse = (p, d, f, st, g) => {
      const l = 0.5 * g * (0.86 + 0.24 * z()),
        b = l * (0.6 + 0.12 * z()),
        e = { p, d, f, l, b, dick: 0.055 * (st < 2 ? 1.9 : 1), st, c: 0.86 + 0.24 * z() };
      T.push(e);
      if (st >= 5 || T.length > 70) return (e.ende = true);
      const n = st < 2 ? 2 + (z() < 0.5) : st < 4 ? 1 + (z() < 0.8) + (z() < 0.25) : z() < 0.55 ? 1 : 0;
      if (!n) return (e.ende = true);
      const q = eins(kreuz(d, f));
      for (let i = 0; i < n; i++) {
        // the next ones grow out of its upper rim, each turned a little: a plant like stacked table-tennis bats
        const a = n === 1 ? (z() - 0.5) * 1.1 : (i / (n - 1) - 0.5) * 1.5 + (z() - 0.5) * 0.4,
          o = plus(plus(p, d, l * (0.5 + 0.46 * cos(a))), q, sin(a) * b * 0.48),
          dd = eins(
            plus(plus(mal(d, cos(a * 0.8)), q, sin(a * 0.8) * 1.05), plus([0, 0.32, 0], [z() - 0.5, 0, z() - 0.5], 0.7))
          ),
          w = (z() - 0.5) * 2.1,
          f0 = eins(plus(f, dd, -(f[0] * dd[0] + f[1] * dd[1] + f[2] * dd[2]))),
          ff = plus(mal(f0, cos(w)), kreuz(dd, f0), sin(w));
        wachse(o, dd, ff, st + 1, g * 0.97);
      }
    };
    for (const [x, y, a] of [[0, 0, 0.3], [0.34, 0.16, 1.5], [-0.3, 0.24, 2.4], [0.05, -0.36, 0.9]]) wachse([x, -0.04, y], eins([x * 0.9, 1, y * 0.9]), [cos(a), 0, sin(a)], 0, 1.06); // prettier-ignore
    const fest = [
      [12, true],
      [8, false],
      [5, false],
    ].map(([m, kern], stufe) => {
      const N = neu();
      T.forEach((e, i) => {
        if (stufe === 2 && i % 3 === 2 && e.ende) return;
        const alt = e.st < 2 ? 1 - e.st * 0.45 : 0,
          c = mal(misch([1, 1, 1], [1.25, 0.86, 0.8], alt * 0.8), e.c * (0.78 + 0.05 * e.st)),
          k = stufe === 2 ? 1.16 : 1,
          S = scheibe(N, e.p, e.d, e.f, e.l * k, e.b * k, e.dick, m, c, kern);
        if (!stufe && e.ende)
          for (let j = 0; j < 7; j++) {
            const a = PI + (j / 6 - 0.5) * 2.3;
            sitze.push(...plus(S.rand(a), S.aus(a), 0.012));
          }
      });
      return fertig(N);
    });
    return { bild: 'sued_kaktus', haut: 'sued_kaktus', fest, laub: [null, null, null], sitze, n: T.length };
  }
  // ------------------------------------------------ agave ------------------------------------------------
  // one thick leaf: a trough, pointed, grey-blue; near by with its teeth and the black spine at its tip
  function schwert(N, o, a, h, l, b, bieg, n, c, zahn) {
    const s = [cos(a), 0, sin(a)],
      q = [-sin(a), 0, cos(a)],
      BRAUN = lin('#3a2a22'),
      Q = [];
    let p = o;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = h - bieg * pow(t, 1.7),
        d = [s[0] * cos(w), sin(w), s[2] * cos(w)],
        up = [-s[0] * sin(w), cos(w), -s[2] * sin(w)];
      if (i) p = plus(p, d, l / n);
      const br = (b / 2) * (t < 0.42 ? 0.66 + 0.34 * weich(0, 0.42, t) : pow(max(0, 1 - (t - 0.42) / 0.585), 0.72)),
        tief = br * 0.3,
        dick = b * 0.16 * (1 - 0.86 * t) + 0.004,
        k = (0.5 + 0.56 * weich(0, 0.55, t)) * (1 - 0.06 * (i % 2));
      Q.push([
        ecke(N, plus(plus(p, q, -br), up, tief), eins(plus(up, q, 0.5)), mal(c, k * 0.94)),
        ecke(N, p, up, mal(c, k * 1.08)),
        ecke(N, plus(plus(p, q, br), up, tief), eins(plus(up, q, -0.5)), mal(c, k * 0.94)),
        ecke(N, plus(p, up, -dick), mal(up, -1), mal(c, k * 0.62)),
        p,
        q,
        up,
        br,
        tief,
        d, // prettier-ignore
      ]);
    }
    for (let i = 0; i < n; i++) {
      const [A, B, C, D] = Q[i],
        [E, F, G, H] = Q[i + 1];
      N.i.push(A, F, B, A, E, F, B, G, C, B, F, G, C, H, D, C, G, H, D, E, A, D, H, E);
    }
    const e = Q[n],
      sp = plus(e[4], e[9], l * 0.03 + 0.012);
    N.i.push(
      ecke(N, plus(e[4], q, -0.007), up3(e), BRAUN),
      ecke(N, sp, up3(e), BRAUN),
      ecke(N, plus(e[4], q, 0.007), up3(e), BRAUN) // prettier-ignore
    );
    if (zahn)
      for (let i = 1; i < n; i++)
        for (const s2 of [-1, 1])
          for (const t of [0, 0.5]) {
            // (a tooth on the rim, hooked towards the tip)
            const A = Q[i],
              B = Q[i + 1],
              m = j => A[j].map((v, k) => v + (B[j][k] - v) * t),
              br = A[7] + (B[7] - A[7]) * t,
              tf = A[8] + (B[8] - A[8]) * t;
            if (br < 0.012) continue;
            const r = plus(plus(m(4), q, s2 * br), m(6), tf);
            N.i.push(ecke(N, plus(r, m(9), -0.011), m(6), BRAUN), ecke(N, plus(plus(r, q, s2 * 0.013), m(9), 0.007), m(6), BRAUN), ecke(N, plus(r, m(9), 0.011), m(6), BRAUN)); // prettier-ignore
          }
  }
  const up3 = e => e[6];
  function agave() {
    const BLAU = lin('#7a9186'),
      z = zufall(12),
      B = [],
      n = 38;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      B.push([i * GOLD + 0.2 * (z() - 0.5), 1.5 - 1.28 * pow(t, 0.72), (0.86 + 0.66 * weich(0, 0.5, t)) * (0.92 + 0.16 * z()), 0.18 + 0.12 * weich(0, 0.5, t), t < 0.25 ? 0.1 : 0.34 + 0.75 * z() * t, t, 0.88 + 0.2 * z()]); // prettier-ignore
    }
    const fest = [
      [7, true, 1],
      [4, false, 1],
      [2, false, 0.6],
    ].map(([st, zahn, anteil]) => {
      const N = neu();
      B.forEach(([a, h, l, b, bieg, t, k], i) => {
        if (anteil < 1 && i % 5 > 2) return;
        schwert(N, [cos(a) * 0.1 * t, 0.02 + 0.16 * (1 - t), sin(a) * 0.1 * t], a, h, l, b * (anteil < 1 ? 1.4 : 1), bieg, st, mal(BLAU, k * (1.08 - 0.16 * t)), zahn); // prettier-ignore
      });
      return fertig(N);
    });
    return { bild: 'sued_kaktus', fest, laub: [null, null, null], sitze: [0, 1.2, 0] };
  }
  const FORM = {
    palme: () => palme({ H: 7.4, r: 0.36, l: 4.3, b: 0.52, n: 74 }),
    palmejung: () => palme({ H: 0, r: 0.2, l: 2.5, b: 0.36, n: 30, jung: true }),
    zwergpalme,
    opuntie,
    agave,
  };
  const HOCH = { palme: 10, palmejung: 2.5, zwergpalme: 2, opuntie: 2.5, agave: 1.5 };
  function baue(name) {
    const F = FORM[name]();
    let H = 0,
      R = 0;
    for (const N of [F.fest[0], F.laub[0]])
      if (N)
        for (let i = 0; i < N.pos.length; i += 3) {
          H = max(H, N.pos[i + 1]);
          R = max(R, sqrt(N.pos[i] ** 2 + N.pos[i + 2] ** 2));
        }
    return { ...F, H, R, hoch: HOCH[name], sitze: Float32Array.from(F.sitze) };
  }
  return { FORM, baue, FARBE };
})();
