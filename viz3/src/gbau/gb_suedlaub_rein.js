// ===================== the leaves of the south as pictures (GBSUEDLAUB, pure) =====================
// Olive, citrus, oleander, cypress, stone pine and the fronds of the palms have leaves no picture of the tree kit shows (viz3/dist/tree/laub_*.webp: oak, ash, aspen, willow, birch).
// They are not files: each is a list of flat shapes worked out here, painted in the page when the first plant wants it (gbau/gb_suedlaub.js, a few thousandths of a second), so that a
// garden in Germany neither loads nor draws them and nothing new has to lie on the website. The tool that looks at them without a browser paints the same lists.
//   GBSUEDLAUB.NAMEN          their names, all beginning with „sued_“ (eztree/textures.js hands them over by that)
//   GBSUEDLAUB.male(name)     → { w, h, teile: [[colour '#rrggbb', [x, y, x, y, …]] …] }   polygons in pixels, y down, the ones behind first
//   GBSUEDLAUB.MITTEL[name]   the mean colour where there is leaf (linear), measured once (test/unit/planer_sueden.test.mjs paints them and measures again)
export const GBSUEDLAUB = (() => {
  const { PI, sin, cos, pow, hypot, max, min, round, floor, abs } = Math;
  function zufall(s) {
    let a = (s * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hex = c =>
    '#' +
    c
      .map(v =>
        max(0, min(255, round(v)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('');
  const mal = (c, k) => c.map(v => v * k),
    misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // a picture being laid: x to the right, y up from the foot (shares of its width), a: angle from upright, clockwise
  function blatt(w, h) {
    const teile = [],
      P = (x, y) => [round(x * w * 10) / 10, round((h - y * w) * 10) / 10];
    return {
      w,
      h,
      teile,
      // a stroke: b wide at its foot, b2 at its end
      strich(x, y, x2, y2, b, b2, f) {
        const l = hypot(x2 - x, y2 - y) || 1,
          u = (y2 - y) / l / 2,
          v = -(x2 - x) / l / 2;
        teile.push([hex(f), [P(x - u * b, y - v * b), P(x2 - u * b2, y2 - v * b2), P(x2 + u * b2, y2 + v * b2), P(x + u * b, y + v * b)].flat()]); // prettier-ignore
      },
      // a leaf from (x, y) in the direction a: l long, b wide, bent sideways by k, bauch: where it is widest (0 foot, 1 tip), one half a little darker, the midrib f2
      laub(x, y, a, l, b, f, { f2 = null, k = 0.06, bauch = 0.45, hell = 0.86, n = 5, rippe = 0.06 } = {}) {
        const c = cos(a),
          s = sin(a),
          at = (v, u) => {
            const q = u + k * l * v * v;
            return P(x + s * v * l + c * q, y + c * v * l - s * q);
          },
          breit = v => (b / 2) * pow(sin(PI * pow(v, Math.log(0.5) / Math.log(bauch))), 0.8),
          L = [],
          R = [],
          M = [];
        for (let i = 0; i <= n; i++) {
          const v = i / n,
            q = i === 0 || i === n ? 0 : breit(v);
          L.push(at(v, -q));
          R.push(at(v, q));
          M.push(at(v, 0));
        }
        teile.push([hex(mal(f, hell)), [...L, ...M.slice().reverse()].flat()]);
        teile.push([hex(f), [...M, ...R.slice().reverse()].flat()]);
        if (f2) {
          const r = (b * rippe) / 2;
          teile.push([hex(f2), [at(0, -r), at(0.92, 0), at(0, r)].flat()]);
        }
      },
      fertig: () => ({ w, h, teile }),
    };
  }
  // a shoot from (x, y), its tip l away in the direction a, bent by k: → t → [x, y, direction]
  const trieb = (x, y, a, l, k) => t => {
    const s = 0.02,
      o = q => [x + sin(a + k * q) * l * q, y + cos(a + k * q) * l * q],
      [x0, y0] = o(max(0, t - s)),
      [x1, y1] = o(min(1, t + s)),
      [px, py] = o(t);
    return [px, py, Math.atan2(x1 - x0, y1 - y0)];
  };
  const HOLZ = [106, 92, 70];
  function bougain(bunt) {
    const z = zufall(67),
      B = blatt(512, 512),
      GRUEN = [
        [86, 122, 50],
        [102, 140, 58],
        [122, 158, 72],
      ],
      BUNT = [
        [226, 12, 138],
        [206, 4, 150],
        [246, 44, 150],
        [188, 2, 128],
      ],
      haupt = trieb(0.5, 0, 0, 0.84, 0.16),
      drei = (x, y, a, r, tief) => {
        const f = BUNT[floor(z() * 4)];
        for (let i = 0; i < 3; i++) B.laub(x, y, a + (i / 3) * 2 * PI + 0.3 * (z() - 0.5), r * (0.9 + 0.2 * z()), r * 0.82, mal(f, tief * (0.82 + 0.24 * z())), { f2: mal(f, tief * 0.7), hell: 0.86, bauch: 0.42, n: 5, k: 0.1 * (z() - 0.5) }); // prettier-ignore
        B.laub(x, y - r * 0.12, 0, r * 0.24, r * 0.22, mal([250, 240, 196], tief), { hell: 1, n: 4, bauch: 0.5, k: 0 });
      },
      zweig = (x, y, a, l, k, n, tief) => {
        const T = trieb(x, y, a, l, k);
        for (let i = 0; i < 6; i++) {
          const [a0, b0] = T(i / 6),
            [a1, b1] = T((i + 1) / 6);
          B.strich(a0, b0, a1, b1, 0.008 * (1 - i / 9), 0.008 * (1 - (i + 1) / 9), mal([122, 106, 72], tief));
        }
        for (let i = 0; i <= n; i++) {
          const t = min(1, 0.1 + (0.9 * (i + 0.4 * z())) / n),
            [px, py, r] = T(t),
            s = i % 2 ? 1 : -1,
            f = mal(GRUEN[floor(z() * 3)], tief * (0.84 + 0.28 * z())),
            g = bunt ? 0.62 : 1;
          B.laub(px, py, r + s * (0.8 + 0.5 * z()), 0.125 * g * (0.8 + 0.4 * z()), 0.082 * g, f, { f2: misch(f, [190, 205, 130], 0.3), bauch: 0.36, hell: 0.8, n: 6, k: 0.1 * (z() - 0.5) }); // prettier-ignore
          if (bunt && i > 0 && z() < 0.9)
            drei(px + cos(r) * s * 0.03, py - sin(r) * s * 0.03, z() * 6.28, 0.062 + 0.016 * z(), tief);
        }
      };
    for (const [tief, von, m] of [
      [0.6, 0.06, 6],
      [0.84, 0, 6],
      [1, 0.14, 5],
    ])
      for (let i = 0; i < m; i++) {
        const t = von + (0.8 * (i + 0.4 * z())) / m,
          [x, y, r] = haupt(t),
          s = (i % 2 ? 1 : -1) * (tief === 0.84 ? -1 : 1);
        zweig(x, y, r + s * (0.66 + 0.5 * z()), (0.38 + 0.12 * z()) * (1 - 0.3 * t), s * 0.3, bunt ? 9 : 8, tief);
      }
    zweig(0.5, 0, 0, 0.88, 0.16, 12, 1);
    return B.fertig();
  }
  const BILDER = {
    // olive: narrow leathery leaves in pairs along thin shoots, grey-green above; half of them show their silver backs – that is what makes the tree glitter
    olive() {
      const z = zufall(31),
        B = blatt(512, 512),
        OBEN = [118, 131, 102],
        UNTEN = [196, 203, 184],
        haupt = trieb(0.5, 0, 0.04, 0.86, 0.16),
        zweig = (x, y, a, l, k, n, tief) => {
          const T = trieb(x, y, a, l, k);
          for (let i = 0; i < 8; i++) {
            const [a0, b0] = T(i / 8),
              [a1, b1] = T((i + 1) / 8);
            B.strich(a0, b0, a1, b1, 0.0065 * (1 - i / 11), 0.0065 * (1 - (i + 1) / 11), mal(HOLZ, tief));
          }
          for (let i = 0; i <= n; i++)
            for (const s of i === n ? [0] : [-1, 1]) {
              const t = min(1, 0.07 + (0.93 * (i + 0.4 * z())) / n),
                [px, py, r] = T(t),
                f = z() < 0.47 ? UNTEN : OBEN,
                ab = s * (0.62 + 0.5 * z()) * (1 - 0.35 * t);
              B.laub(px, py, r + ab, 0.1 * (0.75 + 0.5 * z()) * (1 - 0.25 * t), 0.0215 * (0.8 + 0.45 * z()), mal(f, tief * (0.86 + 0.26 * z())), { k: 0.1 * (z() - 0.5), bauch: 0.5, hell: 0.92 }); // prettier-ignore
            }
        };
      for (const [tief, von, m] of [
        [0.66, 0.1, 6],
        [1, 0.02, 7],
      ])
        for (let i = 0; i < m; i++) {
          const t = von + (0.8 * (i + 0.35 * z())) / m,
            [x, y, r] = haupt(t),
            s = (i % 2 ? 1 : -1) * (tief < 1 ? -1 : 1);
          zweig(x, y, r + s * (0.72 + 0.42 * z()), (0.4 + 0.12 * z()) * (1 - 0.35 * t), s * 0.28, 11, tief);
        }
      zweig(0.5, 0, 0.04, 0.9, 0.16, 20, 1);
      return B.fertig();
    },
    // lemon and orange: broad glossy leaves, dark, a pale midrib, the light on one half of each
    zitrus() {
      const z = zufall(77),
        B = blatt(512, 512),
        F = [
          [62, 92, 38],
          [72, 106, 42],
          [84, 120, 46],
          [108, 142, 58],
        ],
        zweig = (x, y, a, l, k, n, tief) => {
          const T = trieb(x, y, a, l, k);
          for (let i = 0; i < 6; i++) {
            const [a0, b0] = T(i / 6),
              [a1, b1] = T((i + 1) / 6);
            B.strich(a0, b0, a1, b1, 0.009 * (1 - i / 9), 0.009 * (1 - (i + 1) / 9), mal([96, 110, 62], tief));
          }
          for (let i = 0; i <= n; i++) {
            const t = min(1, 0.12 + (0.88 * (i + 0.5 * z())) / n),
              [px, py, r] = T(t),
              s = i % 2 ? 1 : -1,
              f = mal(F[floor(z() * 3.4)], tief * (0.86 + 0.28 * z()));
            B.laub(px, py, r + (i === n ? 0.1 : s * (0.72 + 0.5 * z())), 0.19 * (0.78 + 0.4 * z()), 0.088 * (0.8 + 0.3 * z()), f, { f2: misch(f, [190, 205, 130], 0.45), k: 0.16 * (z() - 0.5), bauch: 0.42, hell: 0.72, n: 7, rippe: 0.07 }); // prettier-ignore
          }
        },
        haupt = trieb(0.5, 0, 0, 0.8, 0.1);
      for (const [tief, von, m] of [
        [0.56, 0.08, 6],
        [0.82, 0.02, 6],
        [1, 0.18, 5],
      ])
        for (let i = 0; i < m; i++) {
          const t = von + (0.78 * (i + 0.4 * z())) / m,
            [x, y, r] = haupt(t),
            s = (i % 2 ? 1 : -1) * (tief === 0.82 ? -1 : 1);
          zweig(x, y, r + s * (0.66 + 0.5 * z()), (0.36 + 0.1 * z()) * (1 - 0.3 * t), s * 0.3, 7, tief);
        }
      zweig(0.5, 0, 0, 0.82, 0.1, 9, 1);
      return B.fertig();
    },
    // oleander: stiff upright shoots, long narrow leaves in whorls of three, the pale midrib seen from afar
    oleander() {
      const z = zufall(53),
        B = blatt(512, 512),
        F = [
          [78, 104, 56],
          [92, 120, 62],
          [108, 136, 72],
        ];
      for (const [tief, m] of [
        [0.62, 5],
        [1, 6],
      ])
        for (let j = 0; j < m; j++) {
          const q = m === 1 ? 0 : (j / (m - 1)) * 2 - 1,
            T = trieb(0.5 + 0.07 * q, 0, q * 0.42 + 0.1 * (z() - 0.5), 0.74 + 0.14 * z() - 0.1 * abs(q), q * 0.12);
          for (let i = 0; i < 8; i++) {
            const [a0, b0] = T(i / 8),
              [a1, b1] = T((i + 1) / 8);
            B.strich(a0, b0, a1, b1, 0.01 * (1 - i / 12), 0.01 * (1 - (i + 1) / 12), mal([118, 128, 82], tief));
          }
          const n = 9;
          for (let i = 0; i < n; i++)
            for (let e = 0; e < 3; e++) {
              const t = min(1, 0.16 + (0.84 * (i + 0.15 * z())) / (n - 1)),
                [px, py, r] = T(t),
                f = mal(F[floor(z() * 3)], tief * (0.84 + 0.26 * z())),
                ab = (e - 1) * (0.62 + 0.28 * z()) + 0.16 * (z() - 0.5);
              B.laub(px, py, r + ab, 0.2 * (0.8 + 0.35 * z()) * (1 - 0.22 * t), 0.029 * (0.85 + 0.3 * z()), f, { f2: misch(f, [206, 214, 160], 0.5), k: 0.1 * (z() - 0.5), bauch: 0.52, hell: 0.82, n: 6, rippe: 0.16 }); // prettier-ignore
            }
        }
      return B.fertig();
    },
    // cypress: fern-like sprays of scales, all of them upright, very dark and dense
    zypresse() {
      const z = zufall(19),
        B = blatt(512, 512),
        F = [
          [54, 76, 44],
          [64, 88, 50],
          [78, 102, 58],
        ],
        ast = (x, y, a, l, st, tief) => {
          const T = trieb(x, y, a, l, 0.1 * (z() - 0.5)),
            f = mal(F[floor(z() * 3)], tief * (0.84 + 0.3 * z())),
            n = st ? 5 : 9;
          for (let i = 0; i < n; i++) {
            const t = 0.1 + (0.82 * i) / n,
              [px, py, r] = T(t),
              s = i % 2 ? 1 : -1;
            if (st < 2)
              ast(px, py, r + s * (0.42 + 0.22 * z()), l * (st ? 0.42 : 0.36) * (1.1 - 0.5 * t), st + 1, tief);
          }
          const [x1, y1] = T(1),
            [xm, ym] = T(0.5),
            b = st ? 0.0155 : 0.013;
          B.strich(x, y, xm, ym, b, b, f);
          B.strich(xm, ym, x1, y1, b, b * 0.4, mal(f, 1.12));
        };
      for (const [tief, m] of [
        [0.5, 7],
        [0.76, 7],
        [1, 6],
      ])
        for (let j = 0; j < m; j++) {
          const q = (j / (m - 1)) * 2 - 1;
          ast(0.5 + 0.3 * q, 0.02 + 0.1 * z(), 0.2 * q + 0.1 * (z() - 0.5), 0.8 - 0.22 * abs(q) + 0.1 * z(), 0, tief);
        }
      return B.fertig();
    },
    // stone pine: long needles in pairs, thick tufts at the ends of the twigs, that stand up
    pinie() {
      const z = zufall(7),
        B = blatt(512, 512),
        F = [
          [92, 122, 62],
          [108, 140, 70],
          [126, 158, 80],
        ],
        bueschel = (x, y, a, r, tief) => {
          for (let i = 0; i < 54; i++) {
            const q = z() * 2 - 1,
              w = a + q * 1.5,
              l = r * (0.72 + 0.36 * z()) * (1 - 0.16 * abs(q)),
              f = mal(F[floor(z() * 3)], tief * (0.74 + 0.36 * z()) * (1 - 0.14 * abs(q)));
            B.strich(x, y, x + sin(w) * l, y + cos(w) * l, 0.0085, 0.0045, f);
          }
        };
      for (const [tief, m, yy] of [
        [0.56, 6, 0.3],
        [0.78, 6, 0.36],
        [1, 7, 0.34],
      ])
        for (let j = 0; j < m; j++) {
          const q = (j / (m - 1)) * 2 - 1 + 0.16 * (z() - 0.5),
            x = 0.5 + 0.34 * q,
            y = yy + 0.3 * z() - 0.12 * q * q;
          B.strich(0.5, 0, x, y, 0.016, 0.009, mal([124, 96, 66], tief));
          bueschel(x, y, 0.55 * q, 0.21 + 0.05 * z(), tief);
        }
      return B.fertig();
    },
    // an almond in January: dark bare twigs, every one covered with flowers, white with a pink heart; no leaf yet
    mandelbluete() {
      const z = zufall(61),
        B = blatt(512, 512),
        DUNKEL = [84, 66, 58],
        bluete = (x, y, r, tief) => {
          const a0 = z() * 6.28,
            k = 0.66 + 0.34 * z(),
            weiss = misch([252, 243, 244], [248, 214, 226], z());
          for (let i = 0; i < 5; i++) {
            const a = a0 + (i / 5) * 2 * PI;
            B.laub(x + sin(a) * r * 0.1, y + cos(a) * r * 0.1 * k, Math.atan2(sin(a), cos(a) * k), r * hypot(sin(a), cos(a) * k), r * 0.86, mal(weiss, tief * (0.93 + 0.08 * z())), { bauch: 0.62, hell: 0.95, n: 4, k: 0 }); // prettier-ignore
          }
          const h = mal([206, 96, 128], tief),
            q = r * 0.17;
          B.laub(x, y - q, 0, 2 * q, 2 * q, h, { bauch: 0.5, hell: 1, n: 4, k: 0 });
        },
        zweig = (x, y, a, l, k, n, tief, st) => {
          const T = trieb(x, y, a, l, k);
          for (let i = 0; i < 8; i++) {
            const [a0, b0] = T(i / 8),
              [a1, b1] = T((i + 1) / 8),
              b = st ? 0.008 : 0.013;
            B.strich(a0, b0, a1, b1, b * (1 - i / 12), b * (1 - (i + 1) / 12), mal(DUNKEL, tief));
          }
          for (let i = 0; i < n; i++) {
            const [px, py, r] = T(0.1 + (0.9 * (i + 0.5 * z())) / n),
              s = z() < 0.5 ? 1 : -1;
            bluete(px + cos(r) * s * 0.018, py - sin(r) * s * 0.018, 0.031 + 0.009 * z(), tief);
          }
        },
        haupt = trieb(0.5, 0, 0, 0.86, 0.1);
      for (const [tief, von, m] of [
        [0.78, 0.1, 6],
        [1, 0.03, 7],
      ])
        for (let i = 0; i < m; i++) {
          const t = von + (0.8 * (i + 0.35 * z())) / m,
            [x, y, r] = haupt(t),
            s = (i % 2 ? 1 : -1) * (tief < 1 ? -1 : 1);
          zweig(x, y, r + s * (0.62 + 0.4 * z()), (0.42 + 0.12 * z()) * (1 - 0.35 * t), s * 0.24, 9, tief, 1);
        }
      zweig(0.5, 0, 0, 0.9, 0.1, 13, 1, 0);
      return B.fertig();
    },
    // bougainvillea: long thorny shoots, soft heart-shaped leaves …
    bougainlaub: () => bougain(false),
    // … and in summer hardly a leaf to be seen for the coloured bracts, thin as paper, three and three round a tiny cream flower
    bougainvillea: () => bougain(true),
    // a frond of a date palm, its foot below: a stiff keel, narrow leaflets to both sides, folded along themselves, in two planes
    wedel() {
      const z = zufall(41),
        B = blatt(256, 512),
        F = [
          [70, 104, 38],
          [84, 122, 44],
          [102, 140, 54],
        ],
        n = 62;
      for (const [tief, v] of [
        [0.66, 0.5],
        [1, 0],
      ])
        for (let i = 0; i < n; i++)
          for (const s of [-1, 1]) {
            const t = (i + v) / n,
              y = 0.06 + 1.84 * t,
              l = 0.5 * pow(sin(PI * min(1, 0.1 + 0.82 * t)), 0.42) * (0.92 + 0.12 * z()),
              a = s * (1.16 - 0.72 * t + 0.16 * (z() - 0.5)),
              f = mal(F[floor(z() * 3)], tief * (0.84 + 0.26 * z()));
            B.laub(0.5, y, a, min(l, 0.47 / max(0.3, abs(sin(a)))), 0.033, f, { k: s * 0.05, bauch: 0.3, hell: 0.74, n: 4 }); // prettier-ignore
          }
      B.strich(0.5, 0, 0.5, 1.94, 0.042, 0.008, [148, 152, 78]);
      B.strich(0.508, 0, 0.504, 1.9, 0.014, 0.004, [186, 188, 112]);
      return B.fertig();
    },
    // a fan of the dwarf palm: some two dozen stiff fingers out of one hand, slit to two thirds
    faecher() {
      const z = zufall(23),
        B = blatt(256, 256),
        n = 25,
        F = [
          [104, 126, 84],
          [120, 142, 94],
          [138, 158, 110],
        ];
      for (let i = 0; i < n; i++) {
        const j = i % 2 ? n - 1 - i : i,
          q = (j / (n - 1)) * 2 - 1,
          a = q * 1.92,
          f = mal(F[floor(z() * 3)], 0.84 + 0.24 * z());
        B.laub(0.5, 0.36, a, 0.5 * (0.9 + 0.12 * z()) * (1 - 0.14 * q * q), 0.062, f, { f2: misch(f, [212, 218, 170], 0.4), k: 0.03 * q, bauch: 0.56, hell: 0.76, n: 5, rippe: 0.16 }); // prettier-ignore
      }
      B.strich(0.5, 0, 0.5, 0.4, 0.03, 0.022, [126, 134, 84]);
      return B.fertig();
    },
    // the trunk of a date palm: where each frond was cut a broad lozenge, its upper rim light and torn, a dark seam below; it goes on at all four sides
    palmstamm() {
      const z = zufall(14),
        B = blatt(256, 256),
        GRAU = [128, 114, 96],
        n = 6,
        m = 8;
      B.teile.push([hex(mal(GRAU, 0.5)), [0, 0, 256, 0, 256, 256, 0, 256]]);
      const raute = (x, y, f) => {
        const w = 0.5 / n,
          h = 1 / m,
          P = (a, b) => [round((x + a * w) * 2560) / 10, round((1 - y - b * h) * 2560) / 10];
        B.teile.push([hex(f), [P(-0.95, 0.02), P(-0.4, 0.66), P(0, 0.9), P(0.4, 0.66), P(0.95, 0.02), P(0.5, -0.52), P(0, -0.74), P(-0.5, -0.52)].flat()]); // prettier-ignore
        B.teile.push([hex(mal(f, 1.3)), [P(-0.95, 0.02), P(-0.4, 0.66), P(0, 0.9), P(0.4, 0.66), P(0.95, 0.02), P(0.38, 0.4), P(0, 0.56), P(-0.38, 0.4)].flat()]); // prettier-ignore
        for (let k = 0; k < 5; k++) {
          const a = z() * 1.2 - 0.6,
            b = z() * 0.8 - 0.5;
          B.teile.push([hex(mal(f, 0.72 + 0.2 * z())), [P(a, b), P(a + 0.06, b + 0.3), P(a + 0.12, b)].flat()]);
        }
      };
      for (let j = -1; j <= m; j++)
        for (let i = -1; i <= n; i++) {
          const g = ((((i % n) + n) % n) * 7 + (((j % m) + m) % m) * 13) % 11;
          raute((i + (abs(j) % 2 ? 0.5 : 0)) / n, (j + 0.5) / m, mal(GRAU, 0.84 + 0.032 * g));
        }
      return B.fertig();
    },
    // the skin of a prickly pear: grey-green, in slanting rows the small cushions, each with a few pale bristles
    kaktus() {
      const z = zufall(3),
        B = blatt(256, 256),
        GRUND = [112, 138, 92];
      B.teile.push([hex(GRUND), [0, 0, 256, 0, 256, 256, 0, 256]]);
      for (let i = 0; i < 90; i++) B.laub(z(), z(), z() * 6.28, 0.16 + 0.14 * z(), 0.09 + 0.08 * z(), mal(GRUND, 0.95 + 0.1 * z()), { hell: 1, n: 4, bauch: 0.5, k: 0 }); // prettier-ignore
      for (let j = 0; j < 11; j++)
        for (let i = 0; i < 8; i++) {
          const x = (i + (j % 2 ? 0.75 : 0.25)) / 8 + 0.012 * (z() - 0.5),
            y = (j + 0.5) / 11 + 0.012 * (z() - 0.5);
          B.laub(x - 0.013, y - 0.017, 0.5, 0.042, 0.03, mal(GRUND, 0.62), { hell: 1, n: 4, bauch: 0.5, k: 0 });
          B.laub(x - 0.006, y - 0.008, 0.5, 0.02, 0.016, [196, 176, 124], { hell: 1, n: 4, bauch: 0.5, k: 0 });
          for (let k = 0; k < 3; k++) {
            const a = (k - 1) * 0.8 + 0.5 * (z() - 0.5) + (z() < 0.5 ? 3.14 : 0);
            B.strich(x, y, x + sin(a) * 0.036, y + cos(a) * 0.036, 0.0065, 0.003, [232, 226, 200]);
          }
        }
      return B.fertig();
    },
  };
  const NAMEN = Object.keys(BILDER).map(k => 'sued_' + k),
    MITTEL = {
      sued_olive: [0.2494, 0.2809, 0.2035],
      sued_zitrus: [0.0611, 0.1163, 0.0214],
      sued_oleander: [0.0977, 0.151, 0.0482],
      sued_zypresse: [0.0466, 0.0858, 0.0285],
      sued_pinie: [0.101, 0.1387, 0.0383],
      sued_mandelbluete: [0.7246, 0.5756, 0.6171],
      sued_wedel: [0.1152, 0.1746, 0.0486],
      sued_faecher: [0.1688, 0.2288, 0.1027],
      sued_kaktus: [0.1877, 0.27, 0.1245],
      sued_bougainlaub: [0.13, 0.2, 0.05],
      sued_bougainvillea: [0.4, 0.07, 0.16],
      sued_palmstamm: [0.17, 0.14, 0.1],
    };
  const male = name => (BILDER[name.slice(5)] ? BILDER[name.slice(5)]() : null);
  return { NAMEN, male, MITTEL };
})();
