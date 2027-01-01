// ===================== planer: pictures of surfaces out of numbers (BAUBILD, pure) =====================
// What a plan says a thing is made of (bau_plan.js) and no photograph of ours shows in that colour and that measure: bricks with their joints, boards, tiles, corrugated sheet, wicker, stripes,
// rust, stone. Each is a height and a colour for every point of a small piece that goes on without a seam; out of the height come the normals. Nothing is loaded, nobody's picture is used.
//   BAUBILD.male(m) → { b, h, tile: [w, h] metres, farbe: RGBA, normal: RGBA, rau } or null (this kind has its photographs: bau_stoff.js)      m: a material of the plan
//   BAUBILD.fugen(m) → [w, h] of one brick, tile or board, when it has such       (rows of the pictures go upwards, as the texture's v does)
export const BAUBILD = (() => {
  const { abs, max, min, round, floor, sin, sqrt, hypot, PI } = Math,
    kanal = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    lin = h => [0, 2, 4].map(i => kanal(parseInt(h.slice(i, i + 2), 16) / 255)),
    // linear to one byte, by a table: a picture has a quarter of a million points
    BYTE = Uint8Array.from({ length: 4097 }, (_, i) => round(255 * (i / 4096 <= 0.0031308 ? (i / 4096) * 12.92 : 1.055 * (i / 4096) ** (1 / 2.4) - 0.055))), // prettier-ignore
    byte = v => BYTE[v <= 0 ? 0 : v >= 1 ? 4096 : (v * 4096) | 0],
    stufe = (a, b, v) => {
      const t = max(0, min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    mix = (a, b, t) => a + (b - a) * t;
  // noise that comes again after px, py cells
  function gitter(px, py, saat) {
    const G = new Float32Array(px * py);
    let s = (saat * 2654435761) >>> 0;
    for (let i = 0; i < G.length; i++) {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      G[i] = s / 4294967296;
    }
    return (x, y) => {
      const i = floor(x),
        j = floor(y),
        u = x - i,
        v = y - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v),
        i0 = ((i % px) + px) % px,
        i1 = (i0 + 1) % px,
        j0 = (((j % py) + py) % py) * px,
        j1 = ((((j + 1) % py) + py) % py) * px,
        o = G[j0 + i0] + (G[j0 + i1] - G[j0 + i0]) * a,
        u1 = G[j1 + i0] + (G[j1 + i1] - G[j1 + i0]) * a;
      return o + (u1 - o) * b;
    };
  }
  // a few octaves of it over a picture of [tw, th] metres, the coarsest about g metres
  function wolke(tile, g, n, saat, [dx, dy] = [1, 1]) {
    const O = [];
    for (let i = 0; i < n; i++) {
      const px = max(1, round((tile[0] / (g * dx)) * 2 ** i)),
        py = max(1, round((tile[1] / (g * dy)) * 2 ** i));
      O.push([gitter(px, py, saat + i * 17), px / tile[0], py / tile[1], 0.5 ** i]);
    }
    const s = O.reduce((a, o) => a + o[3], 0);
    return (x, y) => {
      let v = 0;
      for (const [f, a, b, k] of O) v += f(x * a, y * b) * k;
      return v / s;
    };
  }
  const zufall = (i, j, k = 0) => {
    let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  // ---------------- what stands in the plan about its measure ----------------
  const FUGE = {
    brick: [0.25, 0.077],
    tiles: [0.3, 0.3],
    boards: [0.12, 2.4],
    planks: [2.4, 0.12],
    stripes: [0.06, 0.06],
    checks: [0.06, 0.06],
    corrugated: [0.076, 1],
    shingles: [0.2, 0.16],
  };
  function fugen(m) {
    const k = m.pattern || (m.kind === 'brick' ? 'brick' : '');
    if (k === 'bands') return m.bands && [0.24, m.bands.reduce((s, q) => s + q[1], 0)];
    if (!FUGE[k]) return null;
    const j = m.joint || [];
    if (k === 'shingles') return [j[0] || (m.kind === 'clay' ? 0.21 : m.kind === 'felt' ? 0.33 : 0.2), j[1] || (m.kind === 'clay' ? 0.33 : 0.16)]; // prettier-ignore
    if (k === 'planks') return [FUGE.planks[0], j[0] ? min(...j.filter(Boolean)) : FUGE.planks[1]];
    if (k === 'boards') return [j[0] || FUGE.boards[0], FUGE.boards[1]];
    return [j[0] || FUGE[k][0], j[1] || (k === 'brick' || k === 'tiles' ? (j[0] ? (k === 'brick' ? j[0] * 0.31 : j[0]) : FUGE[k][1]) : j[0] || FUGE[k][1])]; // prettier-ignore
  }

  // ---------------- the surfaces ----------------
  // each says: the size of its piece, and for a point (metres) what is there: P = [height in metres, r, g, b (linear)]
  const MUSTER = {
    // bricks, tiles, flags: rounded, no two alike, the joint set back
    stein(m, versetzt) {
      const [w, h] = fugen(m),
        n = [max(2, round(1.1 / w)), 2 * max(1, round(0.62 / h / 2))],
        tile = [n[0] * w, n[1] * h],
        c = lin(m.color),
        // (mortar is pale; between slabs there is shade and dust)
        f = m.color2 ? lin(m.color2) : versetzt ? lin('a9a398') : c.map(v => 0.42 * v + 0.012),
        alt = m.worn ?? 0.35,
        fuge = min(0.011, 0.16 * min(w, h)),
        rund = min(0.012, 0.16 * min(w, h)),
        A = wolke(tile, 0.02, 3, 5),
        B = wolke(tile, 0.16, 3, 9),
        R = wolke(tile, 0.035, 2, 31),
        K = wolke(tile, 0.006, 2, 77),
        L = wolke(tile, 0.045, 4, 79),
        gelb = lin('a08a4a'),
        grau = lin('8d8a7c');
      return {
        tile,
        rau: m.gloss ? 1 - 0.8 * m.gloss : 0.93,
        P(x, y, P) {
          const jj = floor(y / h),
            j = ((jj % n[1]) + n[1]) % n[1],
            xs = versetzt && j % 2 ? x + w / 2 : x,
            i = ((floor(xs / w) % n[0]) + n[0]) % n[0],
            wack = (R(x, y) - 0.5) * 0.008 * (0.4 + alt),
            u = abs(((xs / w) % 1) - 0.5) * w,
            v = abs(((y / h) % 1) - 0.5) * h,
            ex = max(0, u - (w / 2 - fuge / 2 - rund)),
            ey = max(0, v - (h / 2 - fuge / 2 - rund)),
            d = hypot(ex, ey) - rund + wack, // (below 0: on the brick)
            auf = 1 - stufe(-0.0015, 0.0015, d),
            z = zufall(i, j, 3),
            zz = zufall(i, j, 8),
            fein = A(x, y),
            korn = K(x, y),
            fleck = stufe(0.56, 0.78, B(x, y)) * alt,
            hell = (0.72 + 0.52 * z) * (0.8 + 0.4 * fein) * (1 - 0.45 * fleck);
          P[0] = auf * (0.004 + 0.003 * (fein - 0.5) + 0.0012 * (korn - 0.5)) + (1 - auf) * 0.0012 * (korn - 0.5);
          const kante = 1 - 0.35 * stufe(-0.006, 0, d);
          // (one brick is more burnt, one paler; the joint is greyer and dirty where it is old)
          P[1] = mix(f[0] * (0.75 + 0.5 * korn) * (1 - 0.4 * fleck), c[0] * hell * kante * (1 + 0.1 * (zz - 0.5)), auf);
          P[2] = mix(
            f[1] * (0.75 + 0.5 * korn) * (1 - 0.4 * fleck),
            c[1] * hell * kante * (1 + 0.45 * (zz - 0.5)),
            auf
          );
          P[3] = mix(
            f[2] * (0.75 + 0.5 * korn) * (1 - 0.45 * fleck),
            c[2] * hell * kante * (1 + 0.55 * (zz - 0.5)),
            auf
          );
          // old ones: grown over, here ochre, there grey, and black where the water runs
          if (alt > 0.4) {
            const l = L(x, y) + 0.22 * (z - 0.5),
              g = stufe(0.56, 0.66, l) * (alt - 0.25),
              w = stufe(0.58, 0.7, L(y * 1.7, x * 0.6)) * (alt - 0.35),
              s = stufe(0.5, 0.75, B(x * 2, y * 0.5)) * (alt - 0.3) * 0.8;
            for (let k = 0; k < 3; k++)
              P[k + 1] =
                mix(mix(P[k + 1], gelb[k] * (0.5 + 0.8 * fein), g), grau[k] * (0.6 + 0.8 * korn), w) * (1 - 0.6 * s);
          }
        },
      };
    },
    // boards beside each other, upright: a groove between them, the grain along
    bretter(m, quer) {
      const w = fugen(m)[quer ? 1 : 0],
        n = max(2, round(0.9 / w)),
        tile = [n * w, 2.4],
        c = lin(m.color),
        alt = m.worn ?? 0.25,
        lack = m.kind === 'paint',
        A = wolke(tile, 0.012, 3, 11, [0.5, 60]),
        B = wolke(tile, 0.07, 3, 15, [0.6, 9]),
        C = wolke(tile, 0.3, 2, 19);
      return {
        tile: quer ? [tile[1], tile[0]] : tile,
        rau: m.gloss ? 0.95 - 0.7 * m.gloss : lack ? 0.72 : 0.88,
        P(x0, y0, P) {
          const [x, y] = quer ? [y0, x0] : [x0, y0],
            i = ((floor(x / w) % n) + n) % n,
            u = (0.5 - abs(((x / w) % 1) - 0.5)) * w, // from its edge
            nut = 1 - stufe(0.0015, 0.0055, u),
            z = zufall(i, 2, 5),
            a = A(x + z * 3, y),
            b = B(x + z * 7, y),
            g = (lack ? 0.07 : 0.3) * (1 + alt),
            hell = (0.94 + 0.12 * z) * (1 + g * (a - 0.5) + g * 0.8 * (b - 0.5)) * (1 - alt * 0.35 * stufe(0.5, 0.8, C(x, y))) * (1 - 0.72 * nut); // prettier-ignore
          P[0] = -0.0045 * nut + 0.0006 * (lack ? 0.5 : 1) * (a - 0.5);
          P[1] = c[0] * hell;
          P[2] = c[1] * hell;
          P[3] = c[2] * hell;
        },
      };
    },
    // paint on timber: brushed along the grain, and where it is old it has come off along it
    lack(m) {
      const tile = [0.6, 1.2],
        c = lin(m.color),
        // (paint of which nothing is said is whole: a garden house in dark grey boards had brown spots all over, 1.1.2027)
        alt = m.worn ?? 0,
        d = lin(m.color2 || '8d8272'),
        A = wolke(tile, 0.006, 2, 121, [1, 60]),
        F = wolke(tile, 0.045, 5, 127, [0.55, 3.2]),
        W = wolke(tile, 0.3, 2, 131),
        // how much has come off: nothing below .1, a few chips at .3, half of it at 1
        ab = alt < 0.1 ? 2 : 0.8 - 0.3 * alt;
      return {
        tile,
        rau: max(0.2, 0.72 - 0.5 * (m.gloss ?? 0) + 0.15 * alt),
        P(x, y, P) {
          const a = A(x, y),
            f = F(x, y) + 0.12 * (W(x, y) - 0.5),
            bloss = stufe(ab, ab + 0.012, f),
            rand = stufe(ab - 0.03, ab, f) * (1 - bloss),
            hell = (1 + 0.07 * (a - 0.5) + 0.06 * (W(x, y) - 0.5)) * (1 - 0.16 * rand),
            holz = 0.55 + 0.8 * a;
          P[0] = -0.0007 * bloss + 0.00022 * (a - 0.5) + 0.0006 * bloss * (a - 0.5);
          for (let k = 0; k < 3; k++) P[k + 1] = mix(c[k] * hell, d[k] * holz, bloss);
        },
      };
    },
    // shingles, slates, roof tiles: every row lies on the one below it, its lower edge thick and with shade under it
    schindel(m) {
      const [w, h] = fugen(m),
        ton = m.kind === 'clay',
        pappe = m.kind === 'felt',
        n = [max(2, round(1.2 / w)), 2 * max(1, round(1 / h / 2))],
        tile = [n[0] * w, n[1] * h],
        c = lin(m.color),
        alt = m.worn ?? 0.35,
        dick = ton ? 0.014 : pappe ? 0.0035 : m.kind === 'stone' ? 0.005 : 0.01,
        faser = m.kind === 'wood' || m.kind === 'paint',
        A = wolke(tile, faser ? 0.006 : 0.012, 3, 141, faser ? [1, 30] : [1, 1]),
        B = wolke(tile, 0.14, 3, 149),
        M = wolke(tile, 0.05, 4, 151),
        moos = lin('6f7350');
      return {
        tile,
        rau: m.gloss ? 0.95 - 0.7 * m.gloss : 0.9,
        P(x, y, P) {
          const jj = floor(y / h),
            j = ((jj % n[1]) + n[1]) % n[1],
            v = y / h - jj, // from its lower edge up
            xs = !ton && j % 2 ? x + w / 2 : x,
            i = ((floor(xs / w) % n[0]) + n[0]) % n[0],
            z = zufall(i, j, 21),
            zz = zufall(i, j, 27),
            u = (xs / w) % 1,
            // (a pantile is a wave, all others lie flat with a gap between them)
            seite = (0.5 - abs(u - 0.5)) * w,
            luecke = ton ? 0 : 1 - stufe(0.001, 0.004, seite - 0.0015 * (zz - 0.5)),
            unten = v * h - (ton || pappe ? 0 : 0.012 * (z - 0.5) + 0.006), // (split by hand: no row ends quite even)
            drauf = stufe(0, 0.0025, unten),
            a = A(x + z * 5, y),
            b = B(x, y),
            // (a roll, then a hollow; the roll lies over the edge of its neighbour)
            rolle = u < 0.4,
            rund = !ton ? 0 : rolle ? sin((PI * u) / 0.4) : -0.5 * sin((PI * (u - 0.4)) / 0.6),
            tief = stufe(0.9, 1, v) * 0.55 + (1 - drauf) * 0.7,
            hell =
              (0.74 + 0.5 * z) *
              (0.78 + 0.44 * a) *
              (0.84 + 0.32 * b) *
              (1 - min(0.85, tief)) *
              (1 - 0.8 * luecke) *
              (ton ? (0.8 + 0.3 * rund) * (1 - 0.6 * stufe(0.03, 0, min(u, 1 - u))) : 1),
            g = alt > 0.3 ? stufe(0.55, 0.7, M(x, y) + 0.1 * (1 - v)) * (alt - 0.2) : 0;
          P[0] = dick * (1 - 0.85 * v) * drauf + 0.0008 * (a - 0.5) - dick * 0.8 * luecke + 0.03 * rund;
          for (let k = 0; k < 3; k++)
            P[k + 1] = mix(c[k] * hell * (1 + 0.14 * (zz - 0.5) * (k - 1)), moos[k] * (0.4 + a) * (1 - 0.7 * tief), g);
        },
      };
    },
    // roofing felt: strewn with fine grit, joined in broad strips
    pappe(m) {
      const tile = [1, 1],
        c = lin(m.color),
        alt = m.worn ?? 0.3,
        K = wolke(tile, 0.004, 2, 161),
        A = wolke(tile, 0.16, 4, 163);
      return {
        tile,
        rau: 0.97,
        P(x, y, P) {
          const k = K(x, y),
            a = A(x, y),
            // (one joint to the metre, a little smear of tar along it)
            naht = stufe(0.004, 0, abs(y - 0.5)),
            teer = stufe(0.03, 0.008, abs(y - 0.5) + 0.012 * (a - 0.5)) * 0.35,
            hell = (0.5 + 1 * k) * (1 - 0.5 * alt + alt * a) * (1 - teer) * (1 - 0.4 * naht);
          P[0] = 0.0012 * k + 0.0015 * (a - 0.5) + (y > 0.5 ? 0 : 0.002 * stufe(0, 0.02, y));
          for (let q = 0; q < 3; q++) P[q + 1] = c[q] * hell;
        },
      };
    },
    // sheet in waves
    welle(m) {
      const w = fugen(m)[0],
        n = max(4, round(0.9 / w)),
        tile = [n * w, n * w],
        c = lin(m.color),
        alt = m.worn ?? 0.2,
        A = wolke(tile, 0.25, 4, 21),
        R = wolke(tile, 0.09, 4, 25, [1, 3]),
        r = lin('7a4a2e');
      return {
        tile,
        rau: 0.42 + 0.35 * alt,
        metall: 0.55,
        P(x, y, P) {
          const s = sin((2 * PI * x) / w),
            rost = alt > 0.45 ? stufe(1.1 - alt * 0.75, 1.25 - alt * 0.6, R(x, y)) : 0,
            hell = (0.84 + 0.32 * A(x, y)) * (0.93 + 0.07 * s);
          P[0] = 0.0075 * s;
          for (let k = 0; k < 3; k++) P[k + 1] = mix(c[k] * hell, r[k] * (0.7 + 0.6 * A(y, x)), rost);
        },
      };
    },
    // woven: level strands over and under the upright ones
    geflecht(m) {
      const s = m.joint ? max(0.005, min(0.06, m.joint[m.joint.length - 1])) : 0.015,
        n = 2 * max(2, round(0.24 / s / 2)),
        tile = [n * s * 1.6, n * s],
        sx = s * 1.6,
        c = lin(m.color),
        A = wolke(tile, 0.02, 2, 41, [6, 0.2]),
        B = wolke(tile, 0.12, 2, 43);
      return {
        tile,
        rau: 0.78,
        P(x, y, P) {
          const i = floor(x / sx),
            j = floor(y / s),
            u = x / sx - i - 0.5,
            v = y / s - j - 0.5,
            oben = (i + j) % 2 === 0,
            // the level strand bulges where it passes before the upright one, and goes in behind the next
            quer = sqrt(max(0, 1 - (v * 2.04) ** 2)) * (0.5 + (oben ? 1 : -1) * 0.5 * sin(PI * (u + 0.5))),
            hoch = sqrt(max(0, 1 - (u * 2.3) ** 2)) * (oben ? 0.1 : 0.62),
            h = max(quer, hoch, 0),
            ton =
              (0.82 + 0.36 * zufall(((j % n) + n) % n, 4, (((i % n) + n) % n) >> 2)) *
              (0.8 + 0.4 * A(x, y)) *
              (0.84 + 0.32 * B(x, y)) *
              // (light comes to what stands out; between the strands it is nearly black)
              (0.1 + 1.02 * h ** 0.8);
          P[0] = h * s * 0.5;
          P[1] = c[0] * ton;
          P[2] = c[1] * ton;
          P[3] = c[2] * ton;
        },
      };
    },
    // cloth: threads, and what is printed on it
    tuch(m) {
      const S = m.bands,
        gesamt = S ? S.reduce((s, q) => s + q[1], 0) : 0,
        quer = m.pattern === 'bands',
        j = !S && m.pattern && fugen(m),
        k = j ? max(1, round(0.48 / (2 * j[0]))) : 1,
        tile = S ? (quer ? [0.24, gesamt] : [gesamt, 0.24]) : j ? [2 * j[0] * k, 2 * j[0] * k] : [0.48, 0.48],
        // (where each of them ends, and its colour)
        ende = S ? S.map((_, i) => S.slice(0, i + 1).reduce((s, q) => s + q[1], 0)) : [],
        toene = S ? S.map(q => lin(q[0])) : [],
        c = lin(m.color),
        d = lin(m.color2 || 'f0ece2'),
        n = tile.map(v => max(1, round(v / 0.003))),
        web = m.kind === 'cloth' ? 1 : 0.15,
        A = wolke(tile, 0.1, 3, 51),
        F = wolke(tile, 0.004, 1, 53);
      return {
        tile,
        rau: 0.95 - 0.5 * (m.gloss ?? 0),
        P(x, y, P) {
          const fx = sin((2 * PI * x * n[0]) / tile[0]),
            fy = sin((2 * PI * y * n[1]) / tile[1]),
            wo = quer ? y : x,
            b = S
              ? max(
                  0,
                  ende.findIndex(v => wo < v)
                )
              : 0,
            t =
              m.pattern === 'stripes'
                ? (x / (2 * j[0])) % 1 < 0.5
                : m.pattern === 'checks'
                  ? (x / (2 * j[0])) % 1 < 0.5 !== (y / (2 * j[0])) % 1 < 0.5
                  : true,
            hell =
              (0.88 + 0.24 * A(x, y)) * (1 - 0.08 * web + 0.08 * web * fx * fy) * (1 - 0.1 * web + 0.2 * web * F(x, y)),
            q = S ? toene[b] : t ? c : d;
          P[0] = 0.00035 * web * (fx + fy);
          P[1] = q[0] * hell;
          P[2] = q[1] * hell;
          P[3] = q[2] * hell;
        },
      };
    },
    // rust: scaly, brighter where it is fresh
    rost(m) {
      const tile = [0.8, 0.8],
        c = lin(m.color),
        A = wolke(tile, 0.05, 4, 61),
        B = wolke(tile, 0.22, 3, 67),
        C = wolke(tile, 0.012, 2, 71);
      return {
        tile,
        rau: 0.9,
        P(x, y, P) {
          const a = A(x, y),
            b = B(x, y),
            k = C(x, y),
            hell = 0.55 + 0.9 * a * (0.7 + 0.6 * b),
            frisch = stufe(0.55, 0.75, a) * 0.5;
          P[0] = 0.0012 * (a - 0.5) + 0.0006 * (k - 0.5);
          P[1] = c[0] * hell * (1 + 0.35 * frisch);
          P[2] = c[1] * hell * (1 + 0.05 * frisch);
          P[3] = c[2] * hell * (1 - 0.35 * frisch);
        },
      };
    },
    // stone, concrete, plaster: spots, pores, lichen where it is old
    fels(m) {
      const glatt = m.kind === 'concrete' ? 0.45 : 1,
        tile = [1.2, 1.2],
        c = lin(m.color),
        alt = m.worn ?? 0.3,
        A = wolke(tile, 0.24, 5, 81),
        B = wolke(tile, 0.03, 3, 83),
        K = wolke(tile, 0.007, 2, 87),
        L = wolke(tile, 0.09, 4, 89),
        gelb = lin('b7a35a');
      return {
        tile,
        rau: m.gloss ? 0.95 - 0.8 * m.gloss : 0.92,
        P(x, y, P) {
          const a = A(x, y),
            b = B(x, y),
            k = K(x, y),
            pore = stufe(0.72, 0.86, k),
            flechte = alt > 0.4 ? stufe(0.62, 0.7, L(x, y)) * (alt - 0.2) * 0.6 : 0,
            hell = (0.68 + 0.64 * a) * (0.86 + 0.28 * b) * (1 - 0.3 * pore);
          P[0] = glatt * (0.006 * (a - 0.5) + 0.003 * (b - 0.5) - 0.0014 * pore);
          for (let q = 0; q < 3; q++) P[q + 1] = mix(c[q] * hell, gelb[q] * (0.6 + 0.6 * b), flechte);
        },
      };
    },
    // metal: quiet, a little cloudy; zinc has its flowers
    blech(m) {
      const tile = [0.9, 0.9],
        c = lin(m.color),
        alt = m.worn ?? 0.2,
        A = wolke(tile, 0.18, 4, 91),
        B = wolke(tile, 0.014, 2, 93),
        R = wolke(tile, 0.07, 4, 95),
        r = lin('7a4a2e');
      return {
        tile,
        rau: max(0.16, 0.52 + 0.3 * alt - 0.4 * (m.gloss ?? 0.25)),
        metall: 0.5,
        P(x, y, P) {
          const a = A(x, y),
            hell = 1 + (0.25 + 0.4 * alt) * (a - 0.5) + 0.12 * (B(x, y) - 0.5),
            rost = alt > 0.5 ? stufe(1.16 - alt * 0.75, 1.26 - alt * 0.6, R(x, y)) : 0;
          P[0] = 0.0004 * (a - 0.5) + 0.0003 * rost;
          for (let k = 0; k < 3; k++) P[k + 1] = mix(c[k] * hell, r[k] * (0.6 + 0.8 * a), rost);
        },
      };
    },
    // straw, reed, rope: stalk beside stalk
    halme(m) {
      const tile = [0.36, 0.9],
        c = lin(m.color),
        A = wolke(tile, 0.007, 2, 101, [1, 40]),
        B = wolke(tile, 0.05, 2, 103, [1, 8]);
      return {
        tile,
        rau: 0.94,
        P(x, y, P) {
          const a = A(x, y),
            hell = (0.35 + 1.1 * a) * (0.75 + 0.5 * B(x, y));
          P[0] = 0.004 * a;
          P[1] = c[0] * hell;
          P[2] = c[1] * hell;
          P[3] = c[2] * hell * 0.94;
        },
      };
    },
    erde(m) {
      const tile = [0.6, 0.6],
        c = lin(m.color),
        A = wolke(tile, 0.045, 4, 111),
        B = wolke(tile, 0.01, 2, 113);
      return {
        tile,
        rau: 1,
        P(x, y, P) {
          const a = A(x, y),
            b = B(x, y),
            hell = (0.35 + 1.1 * a) * (0.6 + 0.8 * b);
          P[0] = 0.014 * a + 0.005 * b;
          for (let k = 0; k < 3; k++) P[k + 1] = c[k] * hell;
        },
      };
    },
    // a clipped hedge, moss, what stands behind the leaves of a shrub: leaves over leaves, those that lie deeper in the dark
    laub(m) {
      const S = 512,
        tile = [0.72, 0.72],
        je = S / tile[0],
        c = lin(m.color),
        hoch = new Float32Array(S * S),
        hell = new Float32Array(S * S).fill(0.16),
        gelb = new Float32Array(S * S),
        N = 3100,
        // (broad near its foot, pointed at its tip)
        rand = Float32Array.from({ length: 65 }, (_, i) => sin(PI * (i / 64) ** 0.8) ** 0.85);
      for (let i = 0; i < N; i++) {
        const k = i / N,
          [x0, y0, w] = [zufall(i, 1) * S, zufall(i, 2) * S, zufall(i, 3) * 2 * PI],
          l = (0.03 + 0.014 * zufall(i, 4)) * je,
          b = l * (0.25 + 0.08 * zufall(i, 5)),
          licht = (0.3 + 0.95 * k ** 1.3) * (0.82 + 0.36 * zufall(i, 6)),
          g = zufall(i, 7) - 0.5,
          [cw, sw, r] = [sin(w + PI / 2), sin(w), (l >> 1) + 1];
        for (let y = -r; y <= r; y++)
          for (let x = -r; x <= r; x++) {
            const s = (x * cw + y * sw) / l + 0.5;
            if (s <= 0 || s >= 1) continue;
            const q = abs(y * cw - x * sw) / (b * rand[(s * 64) | 0] + 1e-6);
            if (q >= 1) continue;
            const o = ((floor(y0) + y + S) % S) * S + ((floor(x0) + x + S) % S);
            hoch[o] = 0.01 * k + 0.0022 * (1 - q * q) + 0.0014 * abs(q - 0.5);
            hell[o] = licht * (q < 0.12 ? 1.14 : 0.94 + 0.1 * q) * (0.84 + 0.28 * s);
            gelb[o] = g;
          }
      }
      const mitte = hell.reduce((a, v) => a + v, 0) / hell.length;
      return {
        tile,
        rau: 0.72,
        P(x, y, P) {
          const o = (floor(y * je) % S) * S + (floor(x * je) % S),
            h = hell[o] / mitte;
          P[0] = hoch[o];
          P[1] = c[0] * h * (1 + 0.3 * gelb[o]);
          P[2] = c[1] * h;
          P[3] = c[2] * h * (1 - 0.34 * gelb[o]);
        },
      };
    },
  };
  function welches(m) {
    const p = m.pattern;
    if (p === 'shingles') return MUSTER.schindel(m);
    if (m.kind === 'brick') return MUSTER.stein(m, p !== 'tiles');
    if (m.kind === 'cloth') return MUSTER.tuch(m);
    if (p === 'tiles') return MUSTER.stein(m, false);
    if (p === 'boards' || p === 'planks') return MUSTER.bretter(m, p === 'planks');
    if (p === 'corrugated') return MUSTER.welle(m);
    if (p === 'stripes' || p === 'checks' || p === 'bands') return MUSTER.tuch(m);
    if (m.kind === 'felt') return MUSTER.pappe(m);
    if (m.kind === 'paint') return MUSTER.lack(m);
    if (m.kind === 'wicker') return MUSTER.geflecht(m);
    if (m.kind === 'rust') return MUSTER.rost(m);
    if (m.kind === 'stone' || m.kind === 'concrete') return MUSTER.fels(m);
    if (m.kind === 'metal') return MUSTER.blech(m);
    if (m.kind === 'straw') return MUSTER.halme(m);
    if (m.kind === 'soil') return MUSTER.erde(m);
    if (m.kind === 'leaves') return MUSTER.laub(m);
    return null;
  }
  function male(m, seite = 512) {
    const W = welches(m);
    if (!W) return null;
    const [tw, th] = W.tile,
      k = max(tw, th),
      // (powers of two: the picture goes on and gets smaller without a seam)
      zwei = v => min(seite, 2 ** round(Math.log2(max(64, (v / k) * seite)))),
      b = zwei(tw),
      h = zwei(th),
      H = new Float32Array(b * h),
      farbe = new Uint8Array(b * h * 4),
      normal = new Uint8Array(b * h * 4),
      P = [0, 0, 0, 0];
    for (let j = 0, o = 0; j < h; j++)
      for (let i = 0; i < b; i++, o++) {
        W.P(((i + 0.5) / b) * tw, ((j + 0.5) / h) * th, P);
        H[o] = P[0];
        farbe[o * 4] = byte(P[1]);
        farbe[o * 4 + 1] = byte(P[2]);
        farbe[o * 4 + 2] = byte(P[3]);
        farbe[o * 4 + 3] = 255;
      }
    const [ax, ay] = [b / tw / 2, h / th / 2];
    for (let j = 0, o = 0; j < h; j++) {
      const u = ((j + h - 1) % h) * b,
        d = ((j + 1) % h) * b;
      for (let i = 0; i < b; i++, o++) {
        const l = (i + b - 1) % b,
          r = (i + 1) % b,
          x = -(H[j * b + r] - H[j * b + l]) * ax,
          y = -(H[d + i] - H[u + i]) * ay,
          n = 127.5 / sqrt(x * x + y * y + 1);
        normal[o * 4] = 127.5 + x * n;
        normal[o * 4 + 1] = 127.5 + y * n;
        normal[o * 4 + 2] = 127.5 + n;
        normal[o * 4 + 3] = 255;
      }
    }
    return { b, h, tile: [tw, th], farbe, normal, rau: W.rau, metall: W.metall || 0 };
  }
  // the leaves that stand behind those of a plant: half as bright as white, their colour comes from every point of it (bau_form.js kern)
  return { male, fugen, lin, LAUB: { kind: 'leaves', color: 'bcbcbc' } };
})();
