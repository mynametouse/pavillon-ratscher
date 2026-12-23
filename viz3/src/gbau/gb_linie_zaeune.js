// ===================== natur-linien 1b: more kinds of fence for a curve (LINIENZAEUNE, pure) =====================
// Each like those of gb_linie.js: { name, text, std (hours a metre), feld (the longest field), winkel, stich, bau(K, X) → facts }. They get the tools of that
// module (the kit W: nets, round bars, split and sawn pieces, their tones) handed in, so this file imports nothing.
export const LINIENZAEUNE = W => {
  const {
    rohr,
    scheit,
    rundpfosten,
    riegel,
    ton,
    welle,
    reihe,
    rnd,
    pm,
    mix,
    mix3,
    mal,
    clamp,
    m1,
    ecke,
    nagel,
    FUSS,
    BRETT,
    TAU,
  } = W;
  // a grown branch: points from A to B, crooked by `krumm`, thinner towards its tip
  function ast(N, A, B, r0, r1, k, o = {}) {
    const n = o.stufen || 5,
      P = [],
      R = [],
      d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      l = Math.hypot(...d) || 1,
      kr = (o.krumm ?? 0.035) * l;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = Math.sin(Math.PI * t);
      P.push(
        [0, 1, 2].map(
          c =>
            A[c] +
            d[c] * t +
            kr *
              (s * pm(k + c * 3, 21) +
                0.55 * Math.sin(2 * Math.PI * t) * pm(k + c * 5, 22) +
                (i && i < n ? 0.22 * pm(k + i * 7 + c, 23) : 0))
        )
      );
      R.push(mix(r0, r1, t) * (1 + 0.1 * pm(k + i, 24)));
    }
    rohr(N, P, R, {
      n: o.n || 5,
      k,
      kr: 0.08,
      dreh: rnd(k, 25) * TAU,
      u: rnd(k, 26),
      v: rnd(k, 27) * 3,
      um: o.um || 2,
      lang: o.lang || 1.6,
      ton: o.ton,
      stirn: o.stirn || [1.75, 1.6, 1.4],
    });
    return P;
  }
  const RINDE = [
    [0.62, 0.5, 0.52],
    [0.85, 0.74, 0.86],
    [0.5, 0.42, 0.42],
    [0.72, 0.56, 0.5],
  ];
  const rinde = (k, f = 1) =>
    mal(
      mix3(RINDE[Math.floor(rnd(k, 91) * 4)], RINDE[Math.floor(rnd(k, 92) * 4)], rnd(k, 93)),
      f * (0.85 + 0.3 * rnd(k, 94))
    );

  return {
    zaun: {
      name: 'Staketenzaun',
      hm: [0.6, 1.05, 1.5],
      text: 'Gespaltene Staketen an zwei halbrunden Riegeln – licht, zäh, ländlich.',
      std: 1.2,
      feld: 1.9,
      winkel: 0.32,
      stich: 0.06,
      bau(K, X) {
        const { P, FE, h, alter } = X,
          holz = X.N('ln_holz', 3),
          rg = X.N('ln_holz', 2),
          pf = X.N('ln_holz', 1);
        for (const p of P)
          rundpfosten(
            pf,
            p,
            h + 0.03 * pm(p.s, 1) + (p.art === 'tor' ? 0.12 : 0.02),
            p.art === 'tor' ? 0.062 : 0.05,
            320 + p.s * 7,
            { weit: -0.062, alter, schief: 0.018, ton: mal(ton(p.s * 3, alter), 0.9) }
          );
        const Z = [0.26, h - 0.27];
        let n = 0;
        for (const F of FE) {
          for (const z of Z) {
            const A = F.at(-0.05),
              B = F.at(F.L + 0.05),
              k = F.i * 13 + z * 40;
            // half a round pole, its flat side to the pales
            riegel(
              rg,
              [A.x + A.nx * 0.004, A.y + A.ny * 0.004, z + 0.012 * pm(k, 1)],
              [B.x + B.nx * 0.004, B.y + B.ny * 0.004, z + 0.012 * pm(k, 2)],
              k,
              {
                b: 0.036,
                h: 0.074,
                Q: [
                  [-0.018, -0.036],
                  [0.004, -0.026],
                  [0.016, 0],
                  [0.004, 0.026],
                  [-0.018, 0.036],
                ]
                  .map(q => [-q[0], q[1]])
                  .reverse(),
                ton: mal(ton(k, alter), 0.88),
                durch: 0.008,
                stufen: [0, 0.5, 1],
                rauh: 0.002,
              }
            );
          }
          n += reihe(F, 0.106, 0.1, (q, k) => {
            const b = 0.036 + 0.018 * rnd(k, 42),
              d = 0.014 + 0.008 * rnd(k, 43),
              H = h + welle(q.s, 5) + 0.022 * pm(k, 44),
              sp = pm(k, 55) * b * 0.4;
            scheit(
              holz,
              q,
              [
                [-b / 2, 0.024],
                [b / 2, 0.024],
                [b * (0.4 + 0.08 * rnd(k, 49)), 0.024 + d * (0.55 + 0.4 * rnd(k, 50))],
                [b * 0.3 * pm(k, 51), 0.024 + d * (0.95 + 0.3 * rnd(k, 52))],
                [-b * (0.4 + 0.08 * rnd(k, 53)), 0.024 + d * (0.5 + 0.4 * rnd(k, 54))],
              ],
              H,
              k,
              {
                ton: ton(k, alter),
                fuss: FUSS[alter],
                schief: 0.016,
                krumm: 0.007,
                dreh: 0.1,
                stufen: [0, 0.5, 1],
                z0: 0.05,
                kopf: a => Math.abs(a - sp) * 1.7 + 0.003,
              }
            );
            for (const z of Z) nagel(holz, q, pm(k, 61) * 0.006, z + pm(k, 62) * 0.008, 0.0245 + d * 1.22);
          });
        }
        K.phase(1);
        K.fl('Garten', 'Kastanienpfähle Ø 8–10 cm, gespitzt', P.length, 'Stück');
        K.phase(2);
        K.holz('Garten', 'Zaunriegel', [7, 3.5], X.lang / FE.length, 2 * FE.length);
        K.phase(3);
        K.fl('Garten', 'Staketen 4,5 × 2 cm, angespitzt', n, 'Stück');
        return { latten: n };
      },
    },
    koppelzaun: {
      name: 'Koppelzaun',
      hm: [0.6, 1.15, 1.5],
      text: 'Runde Pfosten, drei gewachsene Stangen – weiter Blick, wie auf der Weide.',
      std: 0.6,
      feld: 2.6,
      winkel: 0.38,
      stich: 0.1,
      bau(K, X) {
        const { P, FE, h, alter } = X,
          rg = X.N('ln_holz', 2),
          pf = X.N('ln_holz', 1);
        for (const p of P)
          rundpfosten(
            pf,
            p,
            h + 0.09 + 0.03 * pm(p.s, 1),
            p.art === 'tor' ? 0.075 : 0.06 + 0.006 * pm(p.s, 2),
            340 + p.s * 7,
            { weit: -0.05, alter, schief: 0.022, schraeg: 0.35, n: 10, ton: mal(ton(p.s * 3, alter), 0.88) }
          );
        const nr = h > 1.25 ? 4 : h < 0.7 ? 2 : 3;
        for (const F of FE)
          for (let j = 0; j < nr; j++) {
            const k = F.i * 19 + j * 7,
              z = h * mix(0.3, 0.93, nr > 1 ? j / (nr - 1) : 1),
              um = (F.i + j) % 2,
              Q = [];
            for (let i = 0; i <= 6; i++) {
              const u0 = X.ueber(F, 0, 0.09),
                u1 = X.ueber(F, 1, 0.09),
                q = F.at(-u0 + ((F.L + u0 + u1) * i) / 6),
                s = Math.sin((Math.PI * i) / 6);
              Q.push([
                q.x + q.nx * (0.05 + 0.02 * s * pm(k, 3)),
                q.y + q.ny * (0.05 + 0.02 * s * pm(k, 3)),
                z + 0.012 * pm(k, 4) - 0.018 * s + 0.012 * pm(k + i, 5) + (um ? 0.012 : -0.012) * (i / 3 - 1),
              ]);
            }
            rohr(
              rg,
              Q,
              Q.map((_, i) => mix(0.048, 0.036, um ? i / 6 : 1 - i / 6) * (1 + 0.05 * pm(k + i, 6))),
              {
                n: 8,
                k,
                kr: 0.03,
                dreh: rnd(k, 7) * TAU,
                u: rnd(k, 8),
                v: rnd(k, 9),
                ton: ton(k, alter),
                stirn: mal(ton(k, 'neu'), 0.8),
              }
            );
          }
        K.phase(1);
        K.holz('Garten', 'Rundpfosten Ø 12 cm, gespitzt', [12, 12], h + 0.7, P.length);
        K.phase(2);
        K.holz('Garten', 'Riegel aus Rundholz Ø 8 cm', [8, 8], X.lang / FE.length, nr * FE.length);
        K.fl('Garten', 'Tellerkopfschrauben 8 × 160', 2 * nr * FE.length, 'Stück');
        return { riegel: nr * FE.length };
      },
    },
    astzaun: {
      name: 'Astzaun',
      hm: [0.6, 1.15, 1.8],
      text: 'Krumme Äste und Treibholz, wie sie gewachsen sind, dicht an dicht gestellt.',
      std: 1.8,
      feld: 1.9,
      winkel: 0.45,
      stich: 0.08,
      bau(K, X) {
        const { P, FE, h } = X,
          holz = X.N('ln_rinde', 3),
          bleich = X.N('ln_holz', 3),
          rg = X.N('ln_rinde', 2),
          pf = X.N('ln_rinde', 1),
          seil = X.N('ln_holz', 2);
        for (const p of P) {
          const k = 360 + p.s * 7,
            r = p.art === 'tor' ? 0.062 : 0.048 + 0.01 * rnd(k, 1),
            H = h + 0.1 + 0.11 * rnd(k, 2);
          ast(
            pf,
            [p.x - p.nx * 0.07, p.y - p.ny * 0.07, -0.05],
            [p.x - p.nx * 0.07 + pm(k, 3) * 0.05, p.y - p.ny * 0.07 + pm(k, 4) * 0.05, H],
            r,
            r * 0.78,
            k,
            { n: 8, krumm: 0.022, ton: rinde(k), um: 1.4 }
          );
        }
        // two crooked poles carry the branches, bound to the posts with cord
        const Z = [0.3, h - 0.34];
        for (const F of FE)
          Z.forEach((z, j) => {
            const k = F.i * 23 + j * 5,
              A = F.at(-X.ueber(F, 0, 0.12)),
              B = F.at(F.L + X.ueber(F, 1, 0.12));
            ast(rg, [A.x, A.y, z + 0.03 * pm(k, 1)], [B.x, B.y, z + 0.03 * pm(k, 2)], 0.03, 0.022, k, {
              stufen: 6,
              n: 6,
              krumm: 0.014,
              ton: rinde(k, 0.92),
            });
            for (const u of F.i === FE[0].i ? [0, F.L] : [F.L]) {
              const q = F.at(u);
              for (let w = 0; w < 3; w++) {
                const R = [];
                for (let i = 0; i <= 8; i++) {
                  const a = (TAU * i) / 8;
                  R.push([
                    q.x - q.nx * 0.035 + q.nx * Math.cos(a) * 0.078 + q.tx * (w - 1) * 0.009,
                    q.y - q.ny * 0.035 + q.ny * Math.cos(a) * 0.078 + q.ty * (w - 1) * 0.009,
                    z + Math.sin(a) * 0.036 + 0.006 * pm(w, 3),
                  ]);
                }
                rohr(seil, R, 0.0032, { n: 3, zu: [false, false], ton: [2.5, 2.1, 1.4], u: BRETT[1] });
              }
            }
          });
        let n = 0;
        for (const F of FE)
          n += reihe(F, 0.056, 0.26, (q, k) => {
            const r = 0.011 + 0.018 * Math.pow(rnd(k, 42), 1.4),
              H = h * (0.84 + 0.3 * rnd(k, 44)) + welle(q.s, 5) * 2,
              vor = (k % 2 ? 1 : -1) * 0.004 + 0.034 + r,
              kahl = rnd(k, 45) < 0.3, // washed bare and silver
              N = kahl ? bleich : holz,
              t = kahl ? mal(ton(k, 'grau'), 1.05) : rinde(k),
              lt = pm(k, 46) * 0.07,
              Q = ast(
                N,
                [q.x + q.nx * vor, q.y + q.ny * vor, -0.02],
                [
                  q.x + q.nx * (vor + 0.02 * pm(k, 47)) + q.tx * lt * H,
                  q.y + q.ny * (vor + 0.02 * pm(k, 47)) + q.ty * lt * H,
                  H,
                ],
                r * 1.15,
                r * 0.62,
                k,
                { krumm: 0.026, ton: t, n: r > 0.02 ? 6 : 5 }
              );
            // the stumps of side twigs
            for (let j = 0; j < 2; j++)
              if (rnd(k + j, 48) < 0.55) {
                const i = 2 + Math.floor(rnd(k + j, 49) * 3),
                  a = rnd(k + j, 50) * TAU,
                  l = 0.03 + 0.09 * rnd(k + j, 51),
                  A = Q[i];
                ast(
                  N,
                  A,
                  [A[0] + Math.cos(a) * l, A[1] + Math.sin(a) * l, A[2] + l * 0.9],
                  r * 0.5,
                  r * 0.28,
                  k + j * 3,
                  { stufen: 1, n: 4, krumm: 0, ton: t }
                );
              }
          });
        K.phase(1);
        K.fl('Garten', 'Pfosten aus Astholz Ø 10 cm, entrindet am Fuß', P.length, 'Stück');
        K.phase(2);
        K.fl('Garten', 'Kokosstrick zum Binden', m1(P.length * 2.4), 'm');
        K.phase(3);
        K.fl('Garten', 'Äste und Treibholz, 2 bis 5 cm stark', n, 'Stück');
        return { latten: n };
      },
    },
    jaegerzaun: {
      name: 'Jägerzaun',
      hm: [0.6, 0.95, 1.3],
      text: 'Gekreuzte halbrunde Latten – der Klassiker vor dem Dorfgarten.',
      std: 0.7,
      feld: 1.8,
      winkel: 0.26,
      stich: 0.05,
      bau(K, X) {
        const { P, FE, h, alter } = X,
          holz = X.N('ln_holz', 3),
          rg = X.N('ln_holz', 2),
          pf = X.N('ln_holz', 1);
        for (const p of P)
          rundpfosten(
            pf,
            p,
            h - 0.06 + (p.art === 'tor' ? 0.2 : 0),
            0.045 + (p.art === 'tor' ? 0.012 : 0),
            380 + p.s * 7,
            { weit: -0.06, alter, schief: 0.014, ton: mal(ton(p.s * 3, alter), 0.9) }
          );
        const Z = [0.2, h - 0.24];
        const dx = (h - 0.05) / Math.tan((60 * Math.PI) / 180);
        let n = 0;
        for (const F of FE) {
          for (const z of Z) {
            const A = F.at(-0.04),
              B = F.at(F.L + 0.04);
            riegel(
              rg,
              [A.x + A.nx * 0.002, A.y + A.ny * 0.002, z],
              [B.x + B.nx * 0.002, B.y + B.ny * 0.002, z],
              F.i * 3 + z * 10,
              { b: 0.03, h: 0.06, ton: mal(ton(F.i + z, alter), 0.88) }
            );
          }
          // the lattice runs through; in a field its slats are cut where they leave it
          for (const s of [1, -1]) {
            const m = Math.ceil((F.L + dx) / 0.135);
            for (let j = 0; j < m; j++) {
              const k = F.i * 71 + j * 2 + (s > 0 ? 0 : 1),
                u0 = -dx + j * 0.135 + 0.012 * pm(k, 1) + ((F.a.s % 0.135) + 0.135) * 0,
                U = s > 0 ? [u0, u0 + dx] : [u0 + dx, u0],
                y = s > 0 ? 0.026 : 0.046;
              // the piece of it inside the field
              let t0 = 0,
                t1 = 1;
              for (const [g, rechts] of [
                [0.0, false],
                [F.L, true],
              ]) {
                const t = (g - U[0]) / (U[1] - U[0]);
                if (rechts ? U[0] > g : U[0] < g) t0 = Math.max(t0, t);
                if (rechts ? U[1] > g : U[1] < g) t1 = Math.min(t1, t);
              }
              if (t1 - t0 < 0.08) continue;
              const pt = t => {
                const q = F.at(U[0] + (U[1] - U[0]) * t);
                return [q.x + q.nx * y, q.y + q.ny * y, 0.05 + (h - 0.05) * t + (t > 0.98 ? 0.012 * pm(k, 2) : 0)];
              };
              riegel(holz, pt(t0), pt(t1), k, {
                b: 0.019,
                h: 0.04,
                Q: [
                  [0.0095, -0.02],
                  [-0.004, -0.014],
                  [-0.0095, 0],
                  [-0.004, 0.014],
                  [0.0095, 0.02],
                ],
                ton: ton(k, alter),
                stirn: mal(ton(k, 'neu'), 0.75),
              });
              n++;
            }
          }
        }
        K.phase(1);
        K.holz('Garten', 'Zaunpfosten', [9, 9], h + 0.5, P.length);
        K.fl('Garten', 'Einschlaghülsen oder Pfostenschuhe', P.length, 'Stück');
        K.phase(3);
        K.fl('Garten', `Jägerzaun ${Math.round(h * 100)} cm, Kiefer kesseldruckimprägniert (Rolle)`, m1(X.lang), 'm');
        return { latten: n };
      },
    },
    sichtschutz: {
      name: 'Sichtschutz aus Leisten',
      hm: [1, 1.8, 2],
      text: 'Liegende Lärchenleisten mit Fuge zwischen Pfosten – Feld für Feld um die Kurve.',
      std: 1.8,
      feld: 1.5,
      winkel: 0.24,
      stich: 0.045,
      bau(K, X) {
        const { P, FE, h, alter } = X,
          holz = X.N('ln_holz', 3),
          pf = X.N('ln_holz', 1),
          b = 0.045;
        for (const p of P)
          scheit(
            pf,
            p,
            [
              [-b, -b],
              [b, -b],
              [b, b],
              [-b, b],
            ],
            h + 0.04 + (p.art === 'tor' ? 0.1 : 0),
            390 + p.s * 9,
            {
              ton: mal(ton(390 + p.s * 9, alter), 0.92),
              fuss: FUSS[alter],
              krumm: 0.003,
              dreh: 0.03,
              schief: 0.006,
              kopf: (a, c) => (b - c) * 0.3,
            }
          );
        let n = 0;
        for (const F of FE)
          for (let z = 0.09, j = 0; z < h - 0.03; j++) {
            const k = F.i * 41 + j,
              hl = 0.07 + 0.012 * pm(k, 1),
              A = F.at(0.04),
              B = F.at(F.L - 0.04),
              zz = z + hl / 2;
            riegel(holz, [A.x, A.y, zz + 0.003 * pm(k, 2)], [B.x, B.y, zz + 0.003 * pm(k, 3)], k, {
              b: 0.021,
              h: hl,
              ton: ton(k, alter),
              durch: 0.002,
            });
            z += hl + 0.018 + 0.005 * pm(k, 4);
            n++;
          }
        K.phase(1);
        K.holz('Garten', 'Pfosten', [9, 9], h + 0.7, P.length);
        K.fl('Garten', 'Einschlaghülsen oder Pfostenschuhe', P.length, 'Stück');
        K.phase(3);
        K.holz('Garten', 'Lärchenlatten', [7, 2.1], X.lang / FE.length, n);
        return { latten: n };
      },
    },
    maschendraht: {
      name: 'Maschendraht',
      hm: [0.8, 1.25, 2],
      text: 'Grünes Geflecht an Stahlpfosten: hält Hund und Ziege und verschwindet hinter jeder Pflanze.',
      std: 0.5,
      feld: 2.4,
      winkel: 0.4,
      stich: 0.1,
      bau(K, X) {
        const { P, FE, h } = X,
          pf = X.N('zaunpf', 1),
          dr = X.N('zaunpf', 2),
          ma = X.N('maschen', 3);
        for (const p of P) {
          rohr(
            pf,
            [
              [p.x, p.y, -0.04],
              [p.x, p.y, h + 0.05],
            ],
            p.art ? 0.022 : 0.018,
            { n: 8 }
          );
          rohr(
            pf,
            [
              [p.x, p.y, h + 0.05],
              [p.x, p.y, h + 0.062],
            ],
            [0.024, 0.014],
            { n: 8 }
          );
        }
        for (const F of FE) {
          // a strut where the wire pulls to one side: at the ends, the corners, the gate
          for (const [p, u] of [
            [F.a, 1],
            [F.b, -1],
          ])
            if (p.art) {
              const q = F.at(u > 0 ? Math.min(0.8, F.L * 0.45) : F.L - Math.min(0.8, F.L * 0.45));
              rohr(
                pf,
                [
                  [q.x, q.y, -0.02],
                  [p.x + q.tx * u * 0.02, p.y + q.ty * u * 0.02, h * 0.74],
                ],
                0.014,
                { n: 6 }
              );
            }
          const A = F.at(0),
            B = F.at(F.L);
          for (const z of [0.07, h / 2, h - 0.04])
            rohr(
              dr,
              [
                [A.x + A.nx * 0.021, A.y + A.ny * 0.021, z],
                [B.x + B.nx * 0.021, B.y + B.ny * 0.021, z],
              ],
              0.0018,
              { n: 3, zu: [false, false] }
            );
          const g = 0.0195,
            E = [
              [A, 0.04],
              [B, 0.04],
              [B, h - 0.01],
              [A, h - 0.01],
            ].map(([q, z]) => [
              [q.x + q.nx * g, q.y + q.ny * g, z],
              [-A.nx * -1, -A.ny * -1, 0],
              [q.s, z],
              [1, 1, 1],
            ]);
          for (const i of [1, 0, 3, 1, 3, 2]) ecke(ma, ...E[i]);
        }
        K.phase(1);
        K.fl('Garten', 'Zaunpfosten Stahlrohr 38 mm, grün', P.length, 'Stück');
        K.fl('Garten', 'Zaunstreben mit Schelle', P.filter(p => p.art).length, 'Stück');
        K.fl('Garten', 'Punktfundamente 30 × 30 × 60 cm', P.length, 'Stück');
        K.phase(2);
        K.fl('Garten', 'Spanndraht mit Spannern', m1(X.lang * 3), 'm');
        K.phase(3);
        K.fl('Garten', `Maschendrahtgeflecht ${Math.round(h * 100)} cm hoch, grün ummantelt`, m1(X.lang), 'm');
        return {};
      },
    },
  };
};
