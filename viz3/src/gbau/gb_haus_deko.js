// ===================== natur-haeuser: the small things that make a house a home (HDEKO, pure) =====================
// Falko, 23.12.2026: „… die Gebäude von innen … wesentlich detaillierter … liebevoll ausgestattet … dass man sich einfach grundsätzlich wohlfühlen
// kann“. Cups on hooks, books someone reads, a quilt, herbs drying, candles, a hat by the door. HDEKO.von(K, H): each function sets one such thing
// where it is told, turned as it is told, from triangles that wear a field of the one picture (gb_haus_bunt.js) – a whole furnished room costs two
// draw calls more. Things with a flame or a bulb say so in D.licht; gb_haus_schein.js makes their light on what is around them in the evening.
//   D.bei([x, y, z], az, () => …)  things inside are set in a frame of their own: turned az degrees (counter-clockwise), their front towards +y
//   D.fertig('Geschirr')           what was set since then becomes parts with that name
import { HKIT } from './gb_haus_kit.js';
import { HBUNT } from './gb_haus_bunt.js';
export const HDEKO = (() => {
  const VORRAT = new Map(); // things made before (merke below)
  const { TAU, RAD, rnd, zit, add, sub, mal, kreuz, ein, len, klemm, kurve } = HKIT;
  function von(K, H) {
    const licht = [];
    let S = {},
      T = { c: [0, 0, 0], co: 1, si: 0, ks: 0, kc: 1 };
    const dreh2 = p => {
        // a tilt about the frame's own x axis first (kipp), then the turn about the upright
        const y = p[1] * T.kc - p[2] * T.ks,
          z = p[1] * T.ks + p[2] * T.kc;
        return [p[0] * T.co - y * T.si, p[0] * T.si + y * T.co, z];
      },
      welt = p => add(T.c, dreh2(p));
    function bei(c, az, f, kipp = 0) {
      const alt = T,
        a = (Math.atan2(T.si, T.co) / RAD + (az || 0)) * RAD,
        k = Math.atan2(alt.ks, alt.kc) + kipp * RAD;
      const m = welt(c);
      T = { c: m, co: Math.cos(a), si: Math.sin(a), ks: Math.sin(k), kc: Math.cos(k) };
      f();
      T = alt;
    }
    // the triangles collected for a material: numbers in a row (three's frame: x, z, −y), room is doubled when it runs out
    function platz(m, n) {
      let Z = S[m];
      if (!Z) Z = S[m] = { n: 0, pos: new Float32Array(4500), nor: new Float32Array(4500), uv: new Float32Array(3000) };
      if ((Z.n + n) * 3 > Z.pos.length) {
        const w = Math.max(Z.pos.length * 2, (Z.n + n) * 3),
          neu = (a, l) => {
            const b = new Float32Array(l);
            b.set(a);
            return b;
          };
        Z.pos = neu(Z.pos, w);
        Z.nor = neu(Z.nor, w);
        Z.uv = neu(Z.uv, (w / 3) * 2);
      }
      return Z;
    }
    // a shape's triangles (its own texture coordinates run from their least to their greatest over the field sw)
    function ab(m, sw, Q, quer) {
      const n = Q.P.length;
      if (!n) return;
      const Z = platz(m, n),
        f = HBUNT.feld(sw),
        r = [1e9, -1e9, 1e9, -1e9];
      for (const u of Q.U) {
        r[0] = Math.min(r[0], u[0]);
        r[1] = Math.max(r[1], u[0]);
        r[2] = Math.min(r[2], u[1]);
        r[3] = Math.max(r[3], u[1]);
      }
      const a = r[1] - r[0] || 1,
        b = r[3] - r[2] || 1;
      let k = Z.n;
      for (let i = 0; i < n; i++) {
        if (i % 3 === 0) {
          // (inside a tight bend a pipe folds over itself: those slivers are left out)
          const g = kreuz(sub(Q.P[i + 1], Q.P[i]), sub(Q.P[i + 2], Q.P[i]));
          if (HKIT.pkt(g, add(Q.N[i], add(Q.N[i + 1], Q.N[i + 2]))) <= 0) {
            i += 2;
            continue;
          }
        }
        let u = (Q.U[i][0] - r[0]) / a,
          v = (Q.U[i][1] - r[2]) / b;
        if (quer) [u, v] = [v, u];
        const q = welt(Q.P[i]),
          w = dreh2(Q.N[i]);
        Z.pos[k * 3] = q[0];
        Z.pos[k * 3 + 1] = q[2];
        Z.pos[k * 3 + 2] = -q[1];
        Z.nor[k * 3] = w[0];
        Z.nor[k * 3 + 1] = w[2];
        Z.nor[k * 3 + 2] = -w[1];
        Z.uv[k * 2] = f[0] + (f[2] - f[0]) * u;
        Z.uv[k * 2 + 1] = f[1] + (f[3] - f[1]) * v;
        k++;
      }
      Z.n = k;
    }
    // a thing made once stays in the store in a frame of its own; wherever it is wanted again, it is only turned and put there
    const merke =
      (name, f) =>
      (c, ...a) => {
        const key = name + JSON.stringify(a);
        let G = VORRAT.get(key);
        if (!G) {
          const S0 = S,
            T0 = T,
            l0 = licht.length;
          S = {};
          T = { c: [0, 0, 0], co: 1, si: 0, ks: 0, kc: 1 };
          f([0, 0, 0], ...a);
          G = {
            S: Object.entries(S).map(([m, Z]) => ({
              m,
              n: Z.n,
              pos: Z.pos.slice(0, Z.n * 3),
              nor: Z.nor.slice(0, Z.n * 3),
              uv: Z.uv.slice(0, Z.n * 2),
            })),
            licht: licht.splice(l0),
          };
          S = S0;
          T = T0;
          if (VORRAT.size > 700) VORRAT.clear();
          VORRAT.set(key, G);
        }
        const { co, si, ks, kc } = T,
          o = welt(c);
        for (const g of G.S) {
          const Z = platz(g.m, g.n),
            P = Z.pos,
            N = Z.nor;
          Z.uv.set(g.uv, Z.n * 2);
          for (let i = 0, k = Z.n * 3; i < g.n * 3; i += 3, k += 3) {
            // (as welt and dreh2, written out: x along the front, y = −pos.z the depth, z = pos.y up)
            let x = g.pos[i],
              y = -g.pos[i + 2],
              z = g.pos[i + 1],
              y2 = y * kc - z * ks,
              z2 = y * ks + z * kc;
            P[k] = o[0] + x * co - y2 * si;
            P[k + 1] = o[2] + z2;
            P[k + 2] = -(o[1] + x * si + y2 * co);
            x = g.nor[i];
            y = -g.nor[i + 2];
            z = g.nor[i + 1];
            y2 = y * kc - z * ks;
            z2 = y * ks + z * kc;
            N[k] = x * co - y2 * si;
            N[k + 1] = z2;
            N[k + 2] = -(x * si + y2 * co);
          }
          Z.n += g.n;
        }
        for (const l of G.licht) licht.push({ c: add(o, dreh2(l.c)), k: l.k, r: l.r });
      };
    const mach = (m, sw, f, quer) => {
      const Q = H.sammler();
      f(Q);
      ab(m, sw, Q, quer);
    };
    // ---------------------------------------------------------------- plain shapes ----------------------------------------------------------------
    // a box; s: another field for one side { oben, vorn }
    function kasten(m, sw, x0, x1, y0, y1, z0, z1, s = {}) {
      const q = (f, a, b, c, d, n, w, h) => mach(m, f, Q => Q.eck4(a, b, c, d, n, [0, 0], [w, 0], [w, h], [0, h]));
      const w = x1 - x0,
        d = y1 - y0,
        h = z1 - z0;
      q(s.vorn || sw, [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [0, 1, 0], w, h);
      q(s.hinten || sw, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], w, h);
      q(s.seite || sw, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], d, h);
      q(s.seite || sw, [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0], d, h);
      q(s.oben || sw, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], w, d);
      q(sw, [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1], w, d);
    }
    // a board or a box of real wood at any turn: in the frame set by bei(), from x0 … to z1 (a part of its own, with the wood's grain)
    const holz = (m, x0, x1, y0, y1, z0, z1, laengs) => {
      const L = laengs || (x1 - x0 >= y1 - y0 && x1 - x0 >= z1 - z0 ? 'x' : y1 - y0 >= z1 - z0 ? 'y' : 'z'),
        c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
        w = x1 - x0,
        d = y1 - y0,
        h = z1 - z0;
      if (L === 'x') H.stab(m, welt([x0, c[1], c[2]]), welt([x1, c[1], c[2]]), [d, h], { n: dreh2([0, 0, 1]) });
      else if (L === 'y') H.stab(m, welt([c[0], y0, c[2]]), welt([c[0], y1, c[2]]), [w, h], { n: dreh2([0, 0, 1]) });
      else H.stab(m, welt([c[0], c[1], z0]), welt([c[0], c[1], z1]), [w, d], { n: dreh2([0, 1, 0]) });
    };
    const rund = (m, sw, c, profil, seg = 12, glatt = true) =>
      mach(m, sw, Q => H.dreh(null, c, profil, { seg, glatt, S: Q }));
    const kugel = (m, sw, c, r, f = 1, seg = 10) => {
      const n = r < 0.02 ? 3 : 5;
      rund(
        m,
        sw,
        c,
        Array.from({ length: n + 1 }, (_, i) => [
          Math.max(0.0004, Math.sin((i / n) * Math.PI) * r),
          -Math.cos((i / n) * Math.PI) * r * f,
        ]),
        r < 0.012 ? Math.min(seg, 6) : seg
      );
    };
    const draht = (m, sw, Q0, r, seg = 5, zu) => mach(m, sw, Q => H.schlauch(null, Q0, r, { seg, S: Q, zu }));
    const band = (m, sw, Q0, q, hoch) => mach(m, sw, Q => H.leiste(null, Q0, q, hoch, { S: Q }));
    const platte = (m, sw, P, wo, d, o = {}) => mach(m, sw, Q => H.tafel(null, P, wo, d, Object.assign({ S: Q }, o)));
    // a thin leaf or petal seen from both sides: points along its middle line with a half width at each, side: which way it is broad
    function blattform(m, sw, L, B, side) {
      mach(m, sw, Q => {
        for (let i = 0; i + 1 < L.length; i++) {
          const a = add(L[i], mal(side, B[i])),
            b = add(L[i], mal(side, -B[i])),
            c = add(L[i + 1], mal(side, -B[i + 1])),
            d = add(L[i + 1], mal(side, B[i + 1]));
          for (const [p, q, r, up, uq, ur] of [
            [a, b, c, [0, i], [1, i], [1, i + 1]],
            [a, c, d, [0, i], [1, i + 1], [0, i + 1]],
          ]) {
            const n = kreuz(sub(q, p), sub(r, p));
            if (len(n) < 1e-9) continue;
            const e = ein(n),
              g = mal(e, -1);
            Q.tri(p, q, r, e, e, e, up, uq, ur);
            Q.tri(p, r, q, g, g, g, up, ur, uq);
          }
        }
      });
    }
    const wahl = (L, i, k = 0) => L[Math.floor(rnd(i, k) * L.length) % L.length];
    // ---------------------------------------------------------------- light ----------------------------------------------------------------
    const lampe = (c, k, r = 4) => licht.push({ c: welt(c), k, r });
    function flamme(c, h = 0.035) {
      rund(
        'leucht',
        'gelb',
        c,
        [
          [0.0005, 0],
          [h * 0.2, h * 0.2],
          [h * 0.19, h * 0.42],
          [h * 0.08, h * 0.76],
          [0.0004, h],
        ],
        7
      );
    }
    function kerze(c, h = 0.14, r = 0.022, sw = 'wachs', k = 0.32) {
      rund(
        'bunt',
        sw,
        c,
        [
          [r, 0],
          [r, h - 0.004],
          [r * 0.8, h],
          [0.001, h - 0.006],
        ],
        10
      );
      draht('bunt', 'schwarz', [add(c, [0, 0, h - 0.006]), add(c, [0.001, 0, h + 0.008])], 0.0012, 4);
      flamme(add(c, [0.001, 0, h + 0.006]));
      lampe(add(c, [0, 0, h + 0.04]), k, 3.2);
    }
    // three candles on a plate with fir cones
    function kerzenteller(c, k = 1) {
      bei(c, k * 40, () => {
        rund(
          'glanz',
          'ton',
          [0, 0, 0],
          [
            [0.001, 0.004],
            [0.1, 0.004],
            [0.125, 0.018],
            [0.128, 0.024],
            [0.1, 0.012],
            [0.001, 0.01],
          ],
          16
        );
        kerze([0.03, 0.03, 0.01], 0.13, 0.024);
        kerze([-0.045, 0.01, 0.01], 0.085, 0.026, 'creme');
        kerze([0.01, -0.05, 0.01], 0.055, 0.028, 'wein');
        for (let i = 0; i < 3; i++)
          kugel('bunt', 'kaffee', [Math.cos(i * 2 + 0.6) * 0.086, Math.sin(i * 2 + 0.6) * 0.086, 0.028], 0.015, 1.3, 6);
      });
    }
    // a lantern: a base, four posts, a roof with a ring, a candle in it
    function laterne(c, sw = 'eisen', g = 1, az = 0) {
      bei(c, az, () => {
        const a = 0.065 * g,
          h = 0.2 * g;
        kasten('bunt', sw, -a - 0.008, a + 0.008, -a - 0.008, a + 0.008, 0, 0.018 * g);
        kasten('bunt', sw, -a - 0.006, a + 0.006, -a - 0.006, a + 0.006, h, h + 0.012 * g);
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            kasten('bunt', sw, i * a - 0.005, i * a + 0.005, j * a - 0.005, j * a + 0.005, 0.018 * g, h);
        for (const i of [-1, 1]) {
          kasten('bunt', sw, i * a - 0.002, i * a + 0.002, -0.002, 0.002, 0.018 * g, h);
          kasten('bunt', sw, -0.002, 0.002, i * a - 0.002, i * a + 0.002, 0.018 * g, h);
        }
        bei([0, 0, h + 0.012 * g], 45, () =>
          rund(
            'bunt',
            sw,
            [0, 0, 0],
            [
              [a * 1.62, 0],
              [a * 0.6, 0.05 * g],
              [a * 0.55, 0.075 * g],
              [0.001, 0.085 * g],
            ],
            4,
            false
          )
        );
        draht(
          'bunt',
          sw,
          Array.from({ length: 12 }, (_, i) => [
            Math.cos((i / 12) * TAU) * 0.036 * g,
            0,
            h + 0.13 * g + Math.sin((i / 12) * TAU) * 0.036 * g,
          ]),
          0.0032 * g,
          5,
          true
        );
        kerze([0, 0, 0.018 * g], 0.085 * g, 0.026 * g, 'wachs', 0.62 * g);
      });
    }
    // a lamp hanging from the ceiling: rose, flex, a shade glowing inside; c: where it hangs from, l: how far down
    function pendel(c, l = 0.6, sw = 'papier', r = 0.19, art = 'schirm') {
      bei(c, 0, () => {
        rund(
          'bunt',
          'schwarz',
          [0, 0, -0.022],
          [
            [0.012, 0],
            [0.042, 0.004],
            [0.045, 0.022],
          ],
          12
        );
        // (v25-sinn: the cord goes down to the bulb, a cross of wire carries the shade – both hung free in the air)
        draht(
          'bunt',
          'schwarz',
          [
            [0, 0, -0.01],
            [0, 0, art === 'ball' ? -l - 0.006 : -l - r * (art === 'korb' ? 0.6 : 0.36) + 0.034],
          ],
          0.0035,
          5
        );
        {
          const b = art === 'ball' ? 0.024 : art === 'korb' ? r * 0.24 : r * 0.205,
            z = art === 'ball' ? -l - 0.002 : art === 'korb' ? -l + 0.03 : -l + r * 0.055;
          for (const [x, y] of [
            [b, 0],
            [0, b],
          ])
            draht(
              'bunt',
              'schwarz',
              [
                [-x, -y, z],
                [x, y, z],
              ],
              0.0022,
              4
            );
        }
        if (art === 'ball') {
          // a globe of paper on wire hoops
          const n = 9;
          rund(
            'leucht',
            'papier',
            [0, 0, -l - r],
            Array.from({ length: n + 1 }, (_, i) => [
              Math.max(0.02, Math.sin((i / n) * Math.PI) * r),
              -Math.cos((i / n) * Math.PI) * r,
            ]),
            18
          );
        } else if (art === 'korb') {
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * TAU;
            draht(
              'bunt',
              i % 2 ? 'stroh' : 'honig',
              [0, 0.25, 0.55, 0.85, 1].map(t => [
                Math.cos(a + t * 0.5) * r * (0.22 + Math.sin(t * 2.2) * 0.85),
                Math.sin(a + t * 0.5) * r * (0.22 + Math.sin(t * 2.2) * 0.85),
                -l + 0.03 - t * r * 1.35,
              ]),
              0.0045,
              4
            );
          }
          for (const t of [0.3, 0.62, 1])
            draht(
              'bunt',
              'honig',
              Array.from({ length: 20 }, (_, i) => [
                Math.cos((i / 20) * TAU) * r * (0.23 + Math.sin(t * 2.2) * 0.86),
                Math.sin((i / 20) * TAU) * r * (0.23 + Math.sin(t * 2.2) * 0.86),
                -l + 0.03 - t * r * 1.35,
              ]),
              0.006,
              4,
              true
            );
          kugel('leucht', 'gelb', [0, 0, -l - r * 0.6], 0.04, 1.15, 10);
        } else {
          rund(
            'bunt',
            sw,
            [0, 0, -l - r * 0.72],
            [
              [r, 0],
              [r * 0.93, r * 0.2],
              [r * 0.46, r * 0.72],
              [r * 0.2, r * 0.78],
            ],
            24
          );
          // its inside: the profile downwards – it looks to the lamp
          rund(
            'leucht',
            'gelb',
            [0, 0, -l - r * 0.72],
            [
              [r * 0.19, r * 0.765],
              [r * 0.45, r * 0.7],
              [r * 0.92, r * 0.19],
              [r * 0.985, 0],
            ],
            24
          );
          kugel('leucht', 'gelb', [0, 0, -l - r * 0.36], 0.036, 1.2, 10);
        }
        lampe([0, 0, -l - r * 0.5], 2.1, 5);
      });
    }
    // a string of small lights along Q (points it hangs at), sagging between them
    function lichterkette(P, o = {}) {
      const Q = [];
      for (let i = 0; i + 1 < P.length; i++) {
        const l = len(sub(P[i + 1], P[i])),
          n = Math.max(2, Math.round(l / 0.09));
        for (let k = 0; k < n; k++) {
          const t = k / n,
            q = add(P[i], mal(sub(P[i + 1], P[i]), t));
          q[2] -= Math.sin(t * Math.PI) * l * (o.durchhang ?? 0.07);
          Q.push(q);
        }
      }
      Q.push(P[P.length - 1]);
      draht('bunt', o.kabel || 'eisen', Q, 0.003, 4);
      // v25-sinn: the little hooks it hangs on, up into the wood above
      for (const p of P) draht('bunt', 'eisen', [p, add(p, [0, 0, o.haken ?? 0.05])], 0.0022, 3);
      const je = Math.max(2, Math.round((o.je || 0.3) / 0.09));
      let z = 0;
      for (let i = Math.floor(je / 2); i < Q.length; i += je) {
        const c = add(Q[i], [0, 0, -0.012]);
        rund(
          'bunt',
          'eisen',
          add(c, [0, 0, -0.012]),
          [
            [0.006, 0],
            [0.008, 0.022],
            [0.001, 0.024],
          ],
          6
        );
        rund(
          'leucht',
          'gelb',
          add(c, [0, 0, -0.046]),
          [
            [0.0005, 0],
            [0.011, 0.007],
            [0.0135, 0.019],
            [0.007, 0.034],
          ],
          7
        );
        if (z++ % 3 === 1) lampe(add(c, [0, 0, -0.06]), o.k || 0.3, 2.6);
      }
    }
    // ---------------------------------------------------------------- on the table ----------------------------------------------------------------
    function tasse(c, sw = 'emailblau', az = 0, haengt) {
      bei(c, az, () => {
        rund(
          'glanz',
          sw,
          [0, 0, 0],
          [
            [0.001, 0.002],
            [0.03, 0.002],
            [0.036, 0.01],
            [0.04, 0.05],
            [0.0405, 0.082],
            [0.037, 0.082],
            [0.035, 0.02],
            [0.001, 0.014],
          ],
          14
        );
        draht(
          'glanz',
          sw,
          kurve(
            [
              [0.037, 0, 0.068],
              [0.06, 0, 0.066],
              [0.064, 0, 0.042],
              [0.038, 0, 0.02],
            ],
            0.012
          ),
          0.0045,
          5
        );
        if (!haengt)
          rund(
            'bunt',
            'kaffee',
            [0, 0, 0.066],
            [
              [0.036, 0],
              [0.001, 0.0006],
            ],
            12
          );
      });
    }
    // four cups hanging from a rail with hooks
    function tassenleiste(c, n = 4, az = 0, farben = ['emailblau', 'creme', 'emailgruen', 'rost', 'creme']) {
      bei(c, az, () => {
        kasten('bunt', 'nuss', -n * 0.065 - 0.03, n * 0.065 + 0.03, 0, 0.018, 0, 0.05);
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.13;
          draht(
            'bunt',
            'messing',
            [
              [x, 0.018, 0.026],
              [x, 0.04, 0.02],
              [x, 0.045, 0.03],
            ],
            0.0028,
            4
          );
          bei([x, 0.045, 0.028], -90 + zit(i, 4) * 14, () =>
            tasse([-0.055, 0, -0.062], farben[i % farben.length], 0, true)
          );
        }
      });
    }
    function kanne(c, sw = 'creme', az = 0, g = 1) {
      bei(c, az, () => {
        const q = P => P.map(p => p.map(v => v * g));
        rund(
          'glanz',
          sw,
          [0, 0, 0],
          q([
            [0.001, 0.003],
            [0.055, 0.003],
            [0.082, 0.03],
            [0.09, 0.07],
            [0.078, 0.115],
            [0.045, 0.14],
            [0.047, 0.147],
            [0.03, 0.16],
            [0.008, 0.166],
            [0.013, 0.178],
            [0.001, 0.188],
          ]),
          18
        );
        draht(
          'glanz',
          sw,
          kurve(
            q([
              [0.075, 0, 0.05],
              [0.12, 0, 0.075],
              [0.135, 0, 0.125],
              [0.155, 0, 0.142],
            ]),
            0.02 * g
          ),
          t => (0.017 - t * 0.0085) * g,
          8
        );
        draht(
          'glanz',
          sw,
          kurve(
            q([
              [-0.074, 0, 0.115],
              [-0.125, 0, 0.12],
              [-0.13, 0, 0.065],
              [-0.08, 0, 0.045],
            ]),
            0.02 * g
          ),
          0.0075 * g,
          6
        );
      });
    }
    // a kettle of enamel with a bail and a wooden grip
    function kessel(c, sw = 'emailblau', az = 0) {
      bei(c, az, () => {
        rund(
          'glanz',
          sw,
          [0, 0, 0],
          [
            [0.001, 0.002],
            [0.095, 0.002],
            [0.108, 0.02],
            [0.105, 0.07],
            [0.075, 0.118],
            [0.05, 0.13],
            [0.04, 0.142],
            [0.01, 0.148],
            [0.014, 0.16],
            [0.001, 0.17],
          ],
          18
        );
        draht(
          'glanz',
          sw,
          kurve(
            [
              [0.09, 0, 0.055],
              [0.135, 0, 0.085],
              [0.15, 0, 0.125],
            ],
            0.02
          ),
          t => 0.018 - t * 0.008,
          8
        );
        draht(
          'bunt',
          'eisen',
          Array.from({ length: 11 }, (_, i) => [
            Math.cos((i / 10) * Math.PI) * 0.085,
            0,
            0.105 + Math.sin((i / 10) * Math.PI) * 0.125,
          ]),
          0.004,
          5
        );
        draht(
          'bunt',
          'nuss',
          [
            [-0.032, 0, 0.231],
            [0.032, 0, 0.231],
          ],
          0.0105,
          7
        );
      });
    }
    const topf = (c, sw = 'emailgruen', r = 0.1, h = 0.11, az = 0) =>
      bei(c, az, () => {
        rund(
          'glanz',
          sw,
          [0, 0, 0],
          [
            [0.001, 0.002],
            [r * 0.94, 0.002],
            [r, 0.014],
            [r, h],
            [r * 1.05, h + 0.004],
            [r * 0.9, h + 0.018],
            [r * 0.2, h + 0.03],
            [r * 0.16, h + 0.036],
            [r * 0.2, h + 0.048],
            [0.001, h + 0.052],
          ],
          18
        );
        for (const s of [-1, 1])
          draht(
            'glanz',
            sw,
            kurve(
              [
                [s * r * 0.98, -0.03, h * 0.74],
                [s * (r + 0.03), -0.018, h * 0.76],
                [s * (r + 0.03), 0.018, h * 0.76],
                [s * r * 0.98, 0.03, h * 0.74],
              ],
              0.02
            ),
            0.0055,
            5
          );
      });
    const schale = (c, sw = 'ton', r = 0.13, inhalt = ['apfel', 'apfelgelb', 'apfel', 'apfelgelb', 'apfel']) => {
      rund(
        'glanz',
        sw,
        c,
        [
          [0.001, 0.004],
          [r * 0.4, 0.004],
          [r * 0.42, 0.012],
          [r * 0.84, r * 0.36],
          [r, r * 0.56],
          [r * 0.95, r * 0.56],
          [r * 0.76, r * 0.36],
          [r * 0.3, 0.022],
          [0.001, 0.018],
        ],
        18
      );
      inhalt.forEach((s, i) => {
        const a = i * 2.4,
          q = i ? r * 0.44 : 0;
        kugel('glanz', s, add(c, [Math.cos(a) * q, Math.sin(a) * q, r * (i ? 0.52 : 0.76)]), r * 0.27, 0.92, 9);
        draht(
          'bunt',
          'kaffee',
          [
            add(c, [Math.cos(a) * q, Math.sin(a) * q, r * (i ? 0.76 : 1)]),
            add(c, [Math.cos(a) * q + 0.004, Math.sin(a) * q, r * (i ? 0.86 : 1.1)]),
          ],
          0.0015,
          4
        );
      });
    };
    const teller = (c, sw = 'creme', r = 0.12) =>
      rund(
        'glanz',
        sw,
        c,
        [
          [0.001, 0.003],
          [r * 0.6, 0.003],
          [r, 0.018],
          [r * 0.985, 0.022],
          [r * 0.6, 0.009],
          [0.001, 0.008],
        ],
        18
      );
    // a jar with what is kept in it, a cloth or a cork on top
    function glas(c, sw = 'zimt', h = 0.13, r = 0.042, deckel = 'karo') {
      rund(
        'glanz',
        sw,
        c,
        [
          [0.001, 0.003],
          [r * 0.94, 0.003],
          [r, 0.012],
          [r, h * 0.8],
          [r * 0.8, h * 0.93],
        ],
        12
      );
      if (deckel === 'kork')
        rund(
          'bunt',
          'kork',
          add(c, [0, 0, h * 0.92]),
          [
            [r * 0.76, 0],
            [r * 0.8, 0.022],
            [0.001, 0.023],
          ],
          10
        );
      else
        rund(
          'bunt',
          deckel,
          add(c, [0, 0, h * 0.84]),
          [
            [r * 1.22, 0],
            [r * 0.9, 0.012],
            [r * 0.86, h * 0.16],
            [r * 0.5, h * 0.2],
            [0.001, h * 0.21],
          ],
          12
        );
      platte(
        'bunt',
        'papier',
        [
          [-r * 0.5, 0],
          [r * 0.5, 0],
          [r * 0.5, h * 0.3],
          [-r * 0.5, h * 0.3],
        ],
        { o: add(c, [0, r + 0.0006, h * 0.27]), eu: [-1, 0, 0], ev: [0, 0, 1] },
        0.0006
      );
    }
    const flasche = (c, sw = 'tanne', h = 0.29, r = 0.037) => {
      rund(
        'glanz',
        sw,
        c,
        [
          [0.001, 0.003],
          [r * 0.95, 0.003],
          [r, 0.012],
          [r, h * 0.58],
          [r * 0.42, h * 0.76],
          [r * 0.36, h * 0.96],
          [r * 0.42, h * 0.97],
          [r * 0.4, h],
          [0.001, h],
        ],
        12
      );
      rund(
        'bunt',
        'kork',
        add(c, [0, 0, h - 0.002]),
        [
          [r * 0.33, 0],
          [r * 0.33, 0.014],
          [0.001, 0.015],
        ],
        8
      );
    };
    // supper on a board: bread, cheese, a knife
    function brotzeit(c, az = 0) {
      bei(c, az, () => {
        kasten('bunt', 'nuss', -0.17, 0.17, -0.1, 0.1, 0, 0.018);
        mach('bunt', 'brot', Q =>
          H.flaeche(
            null,
            (u, v) => {
              const a = u * TAU,
                t = -0.115 + v * 0.23,
                r = 0.052 * Math.sqrt(Math.max(0.0001, 1 - (t / 0.116) ** 2)) ** 0.6;
              return [-0.03 + t, 0.02 + Math.cos(a) * r * 1.1, 0.018 + Math.max(0, 0.04 + Math.sin(a) * r)];
            },
            14,
            9,
            { ring: true, S: Q }
          )
        );
        platte(
          'bunt',
          'gelb',
          [
            [0, 0],
            [0.075, 0],
            [0.012, 0.05],
          ],
          { o: [0.075, -0.05, 0.018], eu: [1, 0, 0], ev: [0, 1, 0] },
          0.042
        );
        kasten('glanz', 'taube', -0.1, 0.02, -0.078, -0.06, 0.018, 0.0195);
        kasten('bunt', 'schwarz', 0.02, 0.1, -0.077, -0.061, 0.018, 0.03);
      });
    }
    // an open book, face up
    function buchOffen(c, az = 0, sw = 'wein') {
      bei(c, az, () => {
        kasten('bunt', sw, -0.155, 0.155, -0.11, 0.11, 0, 0.005);
        const f = v =>
          (u => 0.008 + 0.014 * Math.sin(Math.min(1, Math.abs(u) * 1.15) * Math.PI) ** 0.7 * (1 - Math.abs(u) * 0.35))(
            v
          );
        mach('bunt', 'schrift', Q =>
          H.flaeche(
            null,
            (u, v) => {
              const s = u * 2 - 1;
              return [s * 0.148, (v - 0.5) * 0.206, f(s)];
            },
            14,
            1,
            { S: Q }
          )
        );
        for (const s of [-1, 1])
          kasten(
            'bunt',
            'seiten',
            Math.min(s * 0.012, s * 0.146),
            Math.max(s * 0.012, s * 0.146),
            -0.1,
            0.1,
            0.005,
            0.0085
          );
        band(
          'bunt',
          'rot',
          [
            [0.012, 0.1, 0.021],
            [0.013, 0.13, 0.008],
            [0.016, 0.17, 0.002],
          ],
          [0.008, 0.001],
          [0, 0, 1]
        );
      });
    }
    // books side by side from x = a to b (their backs to +y at y = 0), a few lying or leaning; h: the shelf's clear height
    const RUECKEN = [
      'wein',
      'tinte',
      'tanne',
      'senf',
      'creme',
      'rost',
      'petrol',
      'taube',
      'leder',
      'moos',
      'pflaume',
      'milch',
      'ziegel',
      'blau',
      'salbei',
      'kaffee',
    ];
    function buecher(c, l, k = 1, h = 0.27, az = 0) {
      bei(c, az, () => {
        let x = -l / 2,
          i = 0;
        const ein1 = (x0, d, hh, t, sw) => {
          kasten('bunt', sw, x0, x0 + d, -t, 0, 0, hh);
          kasten('bunt', 'seiten', x0 + 0.002, x0 + d - 0.002, -t - 0.0008, -0.006, 0.004, hh + 0.0006);
          if (d > 0.022)
            kasten(
              'bunt',
              rnd(i, k + 4) < 0.5 ? 'messing' : 'papier',
              x0 + d * 0.22,
              x0 + d * 0.78,
              0,
              0.0007,
              hh * 0.66,
              hh * 0.78
            );
        };
        while (x < l / 2 - 0.02 && i < 60) {
          const lieg = rnd(i, k + 7) > 0.86 && l / 2 - x > 0.24;
          if (lieg) {
            // a small pile lying down
            let z = 0;
            for (let j = 0; j < 3; j++) {
              const d = 0.022 + rnd(i + j, k) * 0.02,
                b = 0.2 - rnd(j, k) * 0.03;
              if (z + d > h - 0.02) break;
              kasten('bunt', RUECKEN[(i * 3 + j * 5 + k) % RUECKEN.length], x + 0.004, x + b, -0.14, 0, z, z + d);
              kasten('bunt', 'seiten', x + 0.0085, x + b + 0.0008, -0.1408, -0.004, z + 0.003, z + d - 0.003);
              z += d;
            }
            x += 0.215;
          } else {
            const d = Math.min(0.016 + rnd(i, k) * 0.03, l / 2 - x);
            ein1(
              x,
              d,
              Math.min(h - 0.012, 0.17 + rnd(i, k + 1) * 0.09),
              0.115 + rnd(i, k + 2) * 0.04,
              RUECKEN[Math.floor(rnd(i, k + 3) * RUECKEN.length)]
            );
            x += d + 0.0012;
          }
          i++;
        }
      });
    }
    // ---------------------------------------------------------------- cloth ----------------------------------------------------------------
    // a cushion: its middle c, broad b, high h, thick d; kipp leans it back (degrees)
    function kissen(c, b, h, d, sw, az = 0, kipp = 0) {
      bei(
        c,
        az,
        () => {
          const f = s => (u, v) => {
            const x = u * 2 - 1,
              z = v * 2 - 1,
              q = Math.max(0, 1 - Math.abs(x) ** 3.2) ** 0.55 * Math.max(0, 1 - Math.abs(z) ** 3.2) ** 0.55,
              e = 1 - 0.07 * (1 - Math.min(Math.abs(x), Math.abs(z))) * Math.max(Math.abs(x), Math.abs(z)) ** 6;
            return [((x * b) / 2) * e, (s * q * d) / 2, ((z * h) / 2) * e];
          };
          mach('bunt', sw, Q => H.flaeche(null, f(1), 8, 8, { um: true, S: Q }));
          mach('bunt', sw, Q => H.flaeche(null, f(-1), 8, 8, { S: Q }));
        },
        kipp
      );
    }
    // cloth lying over something: z = f(x, y) + its folds
    function liegend(sw, x0, x1, y0, y1, f, o = {}) {
      const nx = o.nx || Math.max(4, Math.round((x1 - x0) / 0.11)),
        ny = o.ny || Math.max(4, Math.round((y1 - y0) / 0.11));
      mach(
        o.m || 'bunt',
        sw,
        Q =>
          H.flaeche(
            null,
            (u, v) => {
              const x = x0 + (x1 - x0) * u,
                y = y0 + (y1 - y0) * v;
              return [x, y, f(x, y)];
            },
            nx,
            ny,
            { S: Q, dick: o.dick || 0.012 }
          ),
        o.quer
      );
    }
    // a throw over a bed or a bench: lying from y0 to its front edge yk at the height zt, then hanging down by `fall`
    // (o.bogen: the edge it hangs over is the inside of a round of this radius, as on a bench along a round wall)
    function ueberwurf(sw, x0, x1, y0, yk, zt, fall, o = {}) {
      const L = yk - y0 + fall,
        n = Math.max(6, Math.round(L / 0.075)),
        w = o.wellen || 0.006;
      mach(
        'bunt',
        sw,
        Q =>
          H.flaeche(
            null,
            (u, v) => {
              const x = x0 + (x1 - x0) * u,
                s = L * v,
                k = o.k || 1,
                rund0 = o.bogen ? o.bogen - Math.sqrt(o.bogen ** 2 - x * x) : 0,
                e = Math.sin(x * 11 + k * 2.1) * Math.cos(s * 8 + k) * w + Math.sin(x * 23 - s * 15 + k) * w * 0.4;
              if (s <= yk - y0 - 0.02) return [x, y0 + s + rund0, zt + 0.008 + Math.abs(e) + e * 0.3];
              const h = s - (yk - y0) + 0.02;
              return h < 0.05
                ? [x, yk - 0.02 + h * 0.62 + rund0, zt + 0.008 - h * h * 6]
                : [
                    x + Math.sin(x * 9 + k) * 0.006,
                    yk + 0.014 + (0.5 + 0.5 * Math.sin(x * 26 + k * 3)) * 0.02 * Math.min(1, h * 5) + rund0,
                    zt - h + 0.02,
                  ];
            },
            o.nx || Math.max(8, Math.round((x1 - x0) / 0.07)),
            n,
            { S: Q, dick: 0.008 }
          ),
        o.quer
      );
    }
    // a blanket folded three times
    function gefaltet(c, b, t, sw, az = 0, n = 3) {
      bei(c, az, () => {
        for (let i = 0; i < n; i++) {
          const z = i * 0.034,
            e = zit(i, 5) * 0.006;
          mach('bunt', sw, Q =>
            H.leiste(
              null,
              [
                [e, -t / 2, z + 0.017],
                [e, t / 2, z + 0.017],
              ],
              [b, 0.032],
              [0, 0, 1],
              { S: Q }
            )
          );
          mach('bunt', sw, Q =>
            H.schlauch(
              null,
              [
                [-b / 2 + e, t / 2, z + 0.017],
                [b / 2 + e, t / 2, z + 0.017],
              ],
              0.016,
              { seg: 8, S: Q }
            )
          );
        }
      });
    }
    // a rug with fringes, one corner a little askew
    function teppich(c, l, b, sw = 'kelim', az = 0, fransen = 'creme') {
      bei(c, az, () => {
        kasten('bunt', 'nuss', -l / 2, l / 2, -b / 2, b / 2, 0.001, 0.007);
        mach(
          'bunt',
          sw,
          Q =>
            Q.eck4(
              [-l / 2, -b / 2, 0.0085],
              [l / 2, -b / 2, 0.0085],
              [l / 2, b / 2, 0.0085],
              [-l / 2, b / 2, 0.0085],
              [0, 0, 1],
              [0, 0],
              [l, 0],
              [l, b],
              [0, b]
            ),
          true
        );
        if (fransen)
          for (const s of [-1, 1])
            for (let i = 0; i < Math.round(b / 0.028); i++) {
              const y = -b / 2 + 0.012 + i * 0.028,
                e = zit(i, s + 3) * 0.008;
              mach('bunt', fransen, Q =>
                Q.eck4(
                  [s * (l / 2), y - 0.005 * s, 0.005],
                  [s * (l / 2 + 0.055), y + e - 0.003 * s, 0.003],
                  [s * (l / 2 + 0.055), y + e + 0.003 * s, 0.003],
                  [s * (l / 2), y + 0.005 * s, 0.005],
                  [0, 0, 1],
                  [0, 0],
                  [1, 0],
                  [1, 1],
                  [0, 1]
                )
              );
            }
      });
    }
    const rundteppich = (c, r, sw = 'rund') => {
      rund(
        'bunt',
        'sand',
        c,
        [
          [r, 0.001],
          [r, 0.01],
          [r - 0.012, 0.0125],
        ],
        36,
        false
      );
      mach('bunt', sw, Q => H.scheibe(null, add(c, [0, 0, 0.0125]), r - 0.012, { seg: 36, S: Q }));
    };
    // a sheepskin: a wavy outline, thick and soft
    function fell(c, a = 0.5, b = 0.33, az = 0, sw = 'fell', flach) {
      bei(c, az, () =>
        mach('bunt', sw, Q =>
          H.flaeche(
            null,
            (u, v) => {
              const w = u * TAU,
                R = 1 + 0.1 * Math.cos(w * 2) + 0.07 * Math.sin(w * 4 + 0.6) + 0.025 * Math.sin(w * 11),
                q = 1 - v;
              return [
                Math.cos(w) * a * R * q,
                Math.sin(w) * b * R * q,
                (flach || 0.034) * Math.sqrt(Math.max(0, 1 - q ** 6)) + 0.004 * Math.sin(w * 7 + v * 9) * (1 - v),
              ];
            },
            30,
            4,
            { ring: true, S: Q, uv: (s, t, i, j, p) => [p[0], p[1]] }
          )
        )
      );
    }
    // a curtain hanging in folds from x0 to x1 (at y), gathered to one side by a tie: raff −1 | 0 | 1
    function gardine(x0, x1, y, z0, z1, sw = 'creme', raff = 0, k = 1) {
      const n = Math.max(8, Math.round((x1 - x0) / 0.026)),
        m = 6,
        zr = z0 + (z1 - z0) * 0.42;
      mach('bunt', sw, Q =>
        H.flaeche(
          null,
          (u, v) => {
            const z = z0 + (z1 - z0) * v,
              t = raff ? 0.62 * Math.exp(-(((z - zr) / ((z1 - z0) * 0.34)) ** 2)) + (z < zr ? 0.22 : 0) : 0,
              X = raff
                ? raff < 0
                  ? x0 + (x1 - x0) * u * (1 - t)
                  : x1 - (x1 - x0) * (1 - u) * (1 - t)
                : x0 + (x1 - x0) * u;
            return [
              X,
              y + Math.sin(u * n * 1.25 + k) * 0.016 * (0.65 + 0.35 * (1 - v)) + 0.004 * Math.sin(u * 7 + v * 5),
              z,
            ];
          },
          Math.round(n * 1.6),
          m,
          { S: Q, dick: 0.002, um: true, offen: true }
        )
      );
      if (raff) {
        const t = 0.62,
          a = raff < 0 ? x0 : x1 - (x1 - x0) * (1 - t),
          b = raff < 0 ? x0 + (x1 - x0) * (1 - t) : x1;
        band(
          'bunt',
          'wein',
          [
            [a - 0.004, y + 0.02, zr + 0.01],
            [(a + b) / 2, y + 0.024, zr - 0.008],
            [b + 0.004, y + 0.02, zr + 0.01],
          ],
          [0.003, 0.03],
          [0, 0, 1]
        );
      }
    }
    function stange(x0, x1, y, z, sw = 'nuss') {
      draht(
        'bunt',
        sw,
        [
          [x0, y, z],
          [x1, y, z],
        ],
        0.009,
        7
      );
      for (const x of [x0, x1]) kugel('bunt', sw, [x, y, z], 0.016, 1, 8);
    }
    // ---------------------------------------------------------------- on the wall (their backs at y = 0, they look to +y) ----------------------------------------------------------------
    function bild(c, b, h, sw = 'bild1', rahmen = 'nuss', az = 0) {
      bei(c, az, () => {
        const f = 0.022;
        kasten('bunt', rahmen, -b / 2, b / 2, 0, 0.018, -h / 2, -h / 2 + f);
        kasten('bunt', rahmen, -b / 2, b / 2, 0, 0.018, h / 2 - f, h / 2);
        for (const s of [-1, 1])
          kasten(
            'bunt',
            rahmen,
            Math.min(s * (b / 2), s * (b / 2 - f)),
            Math.max(s * (b / 2), s * (b / 2 - f)),
            0,
            0.018,
            -h / 2 + f,
            h / 2 - f
          );
        kasten('bunt', 'papier', -b / 2 + f, b / 2 - f, 0, 0.008, -h / 2 + f, h / 2 - f, { vorn: sw });
      });
    }
    const uhr = (c, r = 0.13, az = 0) =>
      bei(c, az, () => {
        mach('bunt', 'nuss', Q =>
          H.leiste(
            null,
            Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * TAU) * r, 0.018, Math.sin((i / 24) * TAU) * r]),
            [0.036, 0.022],
            i => [Math.cos((i / 24) * TAU), 0, Math.sin((i / 24) * TAU)],
            { zu: true, S: Q }
          )
        );
        mach('bunt', 'uhr', Q => {
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * TAU,
              b = ((i + 1) / 24) * TAU,
              P = w => [Math.cos(w) * r, 0.02, Math.sin(w) * r],
              u = p => [-p[0], p[2]];
            Q.tri([0, 0.02, 0], P(b), P(a), [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 0], u(P(b)), u(P(a)));
          }
        });
      });
    // a rail with pegs and what hangs there: 'hut' | 'jacke' | 'schal' | 'tasche' | 'kranz' | 'laterne' | 'schirm'
    function haken(c, L, az = 0, je = 0.2) {
      bei(c, az, () => {
        const l = L.length * je;
        kasten('bunt', 'eiche', -l / 2 - 0.03, l / 2 + 0.03, 0, 0.02, -0.045, 0.045);
        L.forEach((d, i) => {
          const x = (i - (L.length - 1) / 2) * je;
          draht(
            'bunt',
            'nuss',
            [
              [x, 0.018, 0],
              [x, 0.075, 0.018],
            ],
            0.009,
            7
          );
          kugel('bunt', 'nuss', [x, 0.08, 0.02], 0.015, 1, 8);
          bei([x, 0.05, 0], 0, () => (DING[d] ? DING[d](i) : null));
        });
      });
    }
    const DING = {
      hut: () =>
        bei(
          [0, 0.0, -0.02],
          0,
          () => {
            rund(
              'bunt',
              'stroh',
              [0, 0, 0],
              [
                [0.165, 0],
                [0.16, 0.008],
                [0.092, 0.012],
                [0.088, 0.075],
                [0.06, 0.1],
                [0.001, 0.104],
              ],
              18
            );
            rund(
              'bunt',
              'stroh',
              [0, 0, -0.002],
              [
                [0.001, 0.02],
                [0.09, 0.006],
                [0.16, 0.0],
              ],
              18
            );
            rund(
              'bunt',
              'wein',
              [0, 0, 0.012],
              [
                [0.0935, 0],
                [0.091, 0.026],
              ],
              18
            );
          },
          -68
        ),
      mantel: () => DING.jacke(0, 'creme', 1.42),
      jacke: (k, farbe, lang = 1) => {
        const sw = farbe || (k % 2 ? 'senf' : 'jeans');
        mach('bunt', sw, Q =>
          H.flaeche(
            null,
            (u, v) => {
              const a = (u - 0.5) * Math.PI * 1.06,
                z = -0.72 * lang * v,
                b = 0.05 + 0.15 * Math.min(1, v * 3.4) ** 0.6 + 0.02 * v;
              return [
                Math.sin(a) * b * (1 + 0.05 * Math.sin(v * 9)),
                0.015 + Math.cos(a) * (0.05 + 0.035 * Math.min(1, v * 4)) + 0.012 * Math.sin(u * 19) * v,
                z + 0.012,
              ];
            },
            18,
            9,
            { S: Q, dick: 0.012 }
          )
        );
        for (const s of [-1, 1])
          draht(
            'bunt',
            sw,
            kurve(
              [
                [s * 0.12, 0.03, -0.1],
                [s * 0.205, 0.04, -0.24],
                [s * 0.215, 0.055, -0.42],
                [s * 0.2, 0.06, -0.58],
              ],
              0.07
            ),
            t => 0.048 - t * 0.008,
            8
          );
        for (let i = 0; i < 4; i++) kugel('bunt', 'nuss', [0.012, 0.106, -0.16 - i * 0.12], 0.009, 1, 6);
      },
      schal: () => {
        for (const s of [-1, 1])
          band(
            'bunt',
            'karo',
            kurve(
              [
                [s * 0.026, 0.045, 0.03],
                [s * 0.032, 0.047, -0.05],
                [s * 0.035, 0.036, -0.25],
                [s * 0.03, 0.045, -0.5 - s * 0.09],
              ],
              0.06
            ),
            [0.075, 0.014],
            [0, 1, 0]
          );
      },
      tasche: () => {
        draht(
          'bunt',
          'leder',
          kurve(
            [
              [-0.09, 0.03, -0.3],
              [-0.05, 0.03, -0.1],
              [0, 0.03, 0.03],
              [0.05, 0.03, -0.1],
              [0.09, 0.03, -0.3],
            ],
            0.05
          ),
          0.006,
          5
        );
        kissen([0, 0.06, -0.42], 0.27, 0.27, 0.1, 'sand', 0);
      },
      kranz: k => kranz([0, 0.0, -0.13], 0.12, 0, k),
      laterne: () => laterne([0, 0.03, -0.36]),
    };
    // a wreath: a ring of twigs, leaves, berries
    function kranz(c, r = 0.16, az = 0, k = 1, farben = ['moos', 'blatt', 'salbei'], beeren = 'rot') {
      bei(c, az, () => {
        draht(
          'bunt',
          'rinde',
          Array.from({ length: 22 }, (_, i) => [Math.cos((i / 22) * TAU) * r, 0.02, Math.sin((i / 22) * TAU) * r]),
          0.016,
          6,
          true
        );
        const n = Math.round(r * 330);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + zit(i, k) * 0.06,
            q = r + zit(i, k + 1) * 0.02,
            o = [Math.cos(a) * q, 0.026 + rnd(i, k + 2) * 0.012, Math.sin(a) * q],
            w = a + 1.57 + zit(i, k + 3) * 1.1,
            l = 0.045 + rnd(i, k + 4) * 0.03,
            d = [Math.cos(w), 0.25 + rnd(i, k + 5) * 0.3, Math.sin(w)];
          blattform(
            'bunt',
            wahl(farben, i, k + 6),
            [o, add(o, mal(d, l * 0.5)), add(o, mal(d, l))],
            [0.003, 0.011, 0.001],
            ein(kreuz(d, [0, 1, 0]))
          );
          if (i % 6 === 0 && beeren) kugel('glanz', beeren, add(o, [0, 0.016, 0]), 0.0085, 1, 6);
        }
      });
    }
    // a bundle of herbs hanging head down, its stems tied: c: the string's end
    const KRAUT = {
      lavendel: ['blattgrau', 'lavendel'],
      salbei: ['salbei', 'blattgrau'],
      minze: ['blatt', 'moos'],
      schafgarbe: ['heu', 'creme'],
      rose: ['moos', 'wein'],
      stroh: ['heu', 'stroh'],
      hagebutte: ['borke', 'rot'],
      kamille: ['heu', 'schnee'],
    };
    function bund(c, art = 'lavendel', l = 0.34, k = 1) {
      const [st, bl] = KRAUT[art] || KRAUT.lavendel;
      bei(c, k * 77, () => {
        draht(
          'bunt',
          'sand',
          [
            [0, 0, 0],
            [0, 0, -0.07],
          ],
          0.0018,
          4
        );
        rund(
          'bunt',
          'sand',
          [0, 0, -0.1],
          [
            [0.014, 0],
            [0.0165, 0.014],
            [0.013, 0.026],
          ],
          8
        );
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4,
            s = 0.014 + 0.05 * Math.sqrt((i + 0.6) / 15),
            e = [Math.cos(a) * s * 1.35, Math.sin(a) * s * 1.35, -0.085 - l * (0.82 + rnd(i, k) * 0.2)],
            o = [Math.cos(a) * 0.008, Math.sin(a) * 0.008, -0.05],
            m = add(mal(o, 0.45), add(mal(e, 0.55), [Math.cos(a) * 0.008, Math.sin(a) * 0.008, 0])),
            q = ein([Math.sin(a + i), -Math.cos(a + i), 0.2]);
          blattform('bunt', st, [o, m, e], [0.0016, 0.0022, 0.0016], q);
          for (let j = 0; j < 3; j++) {
            const t = 0.42 + j * 0.2,
              p = add(mal(m, 1 - (t - 0.42) * 1.7), mal(e, (t - 0.42) * 1.7)),
              d = [Math.cos(a + j * 2.1) * 0.028, Math.sin(a + j * 2.1) * 0.028, -0.03];
            blattform(
              'bunt',
              st,
              [p, add(p, mal(d, 0.55)), add(p, d)],
              [0.002, 0.0075, 0.0008],
              ein(kreuz(d, [0.3, 0.2, 1]))
            );
          }
          rund(
            'bunt',
            bl,
            add(e, [0, 0, -0.05]),
            [
              [0.0008, 0],
              [0.0095, 0.014],
              [0.0085, 0.036],
              [0.001, 0.056],
            ],
            5
          );
        }
      });
    }
    // flowers in a vase
    function strauss(c, h = 0.34, farben = ['rosa', 'creme', 'wein', 'flieder'], k = 1, vase = 'emailblau') {
      bei(c, k * 53, () => {
        const v = Math.min(0.2, h * 0.52);
        rund(
          'glanz',
          vase,
          [0, 0, 0],
          [
            [0.001, 0.003],
            [0.036, 0.003],
            [0.052, v * 0.3],
            [0.046, v * 0.62],
            [0.026, v * 0.84],
            [0.034, v],
            [0.03, v],
            [0.022, v * 0.84],
            [0.02, v * 0.6],
          ],
          16
        );
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4 + k,
            s = 0.035 + 0.085 * Math.sqrt(i / 11),
            e = [Math.cos(a) * s, Math.sin(a) * s, h * (1.02 - 0.024 * i + 0.07 * rnd(i, k))],
            o = [Math.cos(a) * 0.012, Math.sin(a) * 0.012, v * 0.9],
            sw = farben[i % farben.length];
          draht(
            'bunt',
            'moos',
            kurve([o, add(mal(add(o, e), 0.5), [Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0]), e], 0.06),
            0.0018,
            4
          );
          for (let j = 0; j < 2; j++) {
            const p = add(mal(o, 0.55 - j * 0.25), mal(e, 0.45 + j * 0.25)),
              d = [Math.cos(a + 1.6 + j * 3) * 0.05, Math.sin(a + 1.6 + j * 3) * 0.05, 0.024];
            blattform(
              'bunt',
              j ? 'blatt' : 'moos',
              [p, add(p, mal(d, 0.5)), add(p, d)],
              [0.002, 0.012, 0.001],
              ein(kreuz(d, [0, 0, 1]))
            );
          }
          bluete(e, 0.02 + rnd(i, k + 3) * 0.013, sw, ein([Math.cos(a) * s * 3, Math.sin(a) * s * 3, 0.5]), i);
        }
      });
    }
    // a flower's head: petals round a middle, looking along n
    function bluete(c, r, sw, n, k = 0, mitte = 'gelb', m = 7) {
      const s = ein(kreuz(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])),
        t = kreuz(n, s);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU + k,
          d = add(mal(s, Math.cos(a)), mal(t, Math.sin(a)));
        blattform(
          'bunt',
          sw,
          [
            add(c, mal(d, r * 0.12)),
            add(c, add(mal(d, r * 0.62), mal(n, r * 0.16))),
            add(c, add(mal(d, r), mal(n, r * 0.05))),
          ],
          [r * 0.1, r * 0.33, r * 0.12],
          kreuz(n, d)
        );
      }
      kugel('bunt', mitte, add(c, mal(n, r * 0.14)), r * 0.26, 0.8, 6);
    }
    // a plant in a pot: 'farn' | 'efeu' | 'geranie' | 'kraut' | 'gras'
    function topfpflanze(c, h = 0.35, art = 'farn', k = 1, sw = 'terra') {
      bei(c, k * 61, () => {
        const r = klemm(h * 0.26, 0.05, 0.14),
          v = r * 1.55;
        rund(
          'bunt',
          sw,
          [0, 0, 0],
          [
            [0.001, 0.002],
            [r * 0.7, 0.002],
            [r * 0.95, v * 0.8],
            [r * 1.06, v * 0.8],
            [r * 1.08, v],
            [r * 0.95, v],
            [r * 0.9, v * 0.86],
          ],
          16,
          false
        );
        rund(
          'bunt',
          'kaffee',
          [0, 0, v * 0.85],
          [
            [r * 0.92, 0],
            [0.001, 0.006],
          ],
          12
        );
        const n = art === 'gras' ? 26 : art === 'geranie' ? 17 : 20;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4,
            t = (i + 0.5) / n,
            o = [Math.cos(a) * r * 0.3 * t, Math.sin(a) * r * 0.3 * t, v * 0.88],
            d = [Math.cos(a), Math.sin(a), 0],
            q = [-d[1], d[0], 0];
          if (art === 'farn' || art === 'gras') {
            const l = h * (0.55 + rnd(i, k) * 0.45),
              w = art === 'gras' ? 0.0045 : 0.024 * (h / 0.35),
              P = [0, 0.3, 0.6, 0.85, 1].map(e =>
                add(o, [
                  d[0] * l * e * (0.25 + t * 0.6),
                  d[1] * l * e * (0.25 + t * 0.6),
                  l * (e * (1.1 - t * 0.35) - e * e * t * 0.75),
                ])
              );
            blattform(
              'bunt',
              wahl(art === 'gras' ? ['blatthell', 'salbei', 'heu'] : ['blatt', 'moos', 'blatthell'], i, k),
              P,
              [w * 0.3, w, w * 0.8, w * 0.45, 0.001],
              q
            );
          } else if (art === 'efeu') {
            const P = [0, 0.35, 0.7, 1].map(e =>
              add(o, [
                d[0] * (r * 0.9 + e * h * 0.22 * t),
                d[1] * (r * 0.9 + e * h * 0.22 * t),
                0.03 + Math.sin(e * 2.4) * 0.05 - e * e * h * (0.35 + t * 0.6),
              ])
            );
            draht('bunt', 'moos', kurve(P, 0.035), 0.0018, 4);
            P.forEach((p, j) => {
              const w = 0.022 + rnd(i + j, k) * 0.012;
              blattform(
                'bunt',
                wahl(['blatt', 'tanne', 'blatthell'], i + j, k),
                [p, add(p, [d[0] * w, d[1] * w, -w * 0.3]), add(p, [d[0] * w * 2, d[1] * w * 2, -w * 0.9])],
                [0.004, w * 0.85, 0.001],
                q
              );
            });
          } else {
            const l = h * (0.4 + rnd(i, k) * 0.35),
              e = add(o, [d[0] * l * 0.62 * t, d[1] * l * 0.62 * t, l * (1 - t * 0.35)]);
            draht('bunt', 'moos', [o, add(mal(add(o, e), 0.5), [0, 0, 0.012]), e], 0.0022, 4);
            const w = art === 'kraut' ? 0.013 : 0.03;
            for (let j = 0; j < (art === 'kraut' ? 6 : 2); j++) {
              const p = add(mal(o, 0.6 - j * 0.1), mal(e, 0.4 + j * 0.1)),
                b = [Math.cos(a + j * 2.2), Math.sin(a + j * 2.2), 0.25];
              blattform(
                'bunt',
                wahl(['blatt', 'blatthell', 'moos'], i + j, k),
                [p, add(p, mal(b, w)), add(p, mal(b, w * 1.9))],
                [0.002, w * 0.75, 0.002],
                ein(kreuz(b, [0, 0, 1]))
              );
            }
            if (art === 'geranie' && i % 2 === 0)
              for (let j = 0; j < 7; j++)
                kugel(
                  'bunt',
                  [
                    ['rot', 'ziegel'],
                    ['rosa', 'beere'],
                    ['schnee', 'rosa'],
                  ][k % 3][j % 3 ? 0 : 1],
                  add(e, [
                    Math.cos(j * 1.05) * (j ? 0.021 : 0),
                    Math.sin(j * 1.05) * (j ? 0.021 : 0),
                    0.014 + (j ? (j % 2) * 0.007 : 0.014),
                  ]),
                  0.0125,
                  0.8,
                  5
                );
          }
        }
      });
    }
    // a box of flowers: c the middle of its back edge on top of what carries it, l long
    function blumenkasten(c, l, az = 0, k = 1, holz = 'nuss') {
      bei(c, az, () => {
        const b = 0.17,
          h = 0.15;
        kasten('bunt', holz, -l / 2, l / 2, b - 0.016, b, 0, h);
        kasten('bunt', holz, -l / 2, l / 2, 0.002, 0.018, 0, h);
        for (const s of [-1, 1])
          kasten(
            'bunt',
            holz,
            Math.min(s * (l / 2 - 0.016), s * (l / 2)),
            Math.max(s * (l / 2 - 0.016), s * (l / 2)),
            0.018,
            b - 0.016,
            0,
            h
          );
        kasten('bunt', 'kaffee', -l / 2 + 0.016, l / 2 - 0.016, 0.018, b - 0.016, 0, h - 0.025);
        const n = Math.max(2, Math.round(l / 0.19));
        for (let i = 0; i < n; i++)
          busch(
            [(-l / 2 + ((i + 0.5) * l) / n) * 0.94, b * 0.55, h - 0.03],
            0.24,
            i % 3 === 2 ? 'haengend' : 'geranie',
            k + i
          );
      });
    }
    // what grows in it, without a pot of its own
    function busch(c, h, art = 'geranie', k = 1) {
      bei(c, k * 47, () => {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4,
            t = Math.sqrt((i + 0.4) / n),
            d = [Math.cos(a), Math.sin(a), 0],
            hg = art === 'haengend',
            e = hg
              ? [d[0] * 0.13 * t, d[1] * 0.13 * t, 0.07 - t * h * 0.75]
              : [d[0] * 0.095 * t, d[1] * 0.095 * t, h * (0.95 - t * 0.42 + rnd(i, k) * 0.12)],
            m = hg ? [d[0] * 0.09, d[1] * 0.09, 0.06] : [d[0] * 0.035 * t, d[1] * 0.035 * t, h * 0.4];
          draht('bunt', 'moos', [m, e], 0.002, 3);
          for (let j = 0; j < 3; j++) {
            const p = add(mal(m, 0.9 - j * 0.34), mal(e, 0.1 + j * 0.34)),
              b = [Math.cos(a + j * 2.1), Math.sin(a + j * 2.1), 0.3],
              w = 0.022 + rnd(i + j, k) * 0.008;
            blattform(
              'bunt',
              wahl(['blatt', 'blatthell', 'moos', 'tanne'], i + j, k),
              [p, add(p, mal(b, w)), add(p, mal(b, w * 1.9))],
              [0.003, w * 0.8, 0.003],
              ein(kreuz(b, [0, 0, 1]))
            );
          }
          if (i % 2 === 0)
            for (let j = 0; j < 4; j++)
              kugel(
                'bunt',
                (hg
                  ? ['schnee', 'flieder', 'lavendel']
                  : [
                      ['rot', 'ziegel'],
                      ['rosa', 'beere'],
                      ['rot', 'wein'],
                    ][k % 3])[j % 2],
                add(e, [
                  Math.cos(j * 2.1) * (j ? 0.018 : 0),
                  Math.sin(j * 2.1) * (j ? 0.018 : 0),
                  0.01 + (j ? 0 : 0.012),
                ]),
                hg ? 0.011 : 0.016,
                0.85,
                4
              );
        }
      });
    }
    // ---------------------------------------------------------------- baskets, wood, boots, music ----------------------------------------------------------------
    function korb(c, r = 0.17, h = 0.2, inhalt = 'holz', henkel = true) {
      rund(
        'bunt',
        'korb',
        c,
        [
          [0.001, 0.003],
          [r * 0.78, 0.003],
          [r * 0.96, h * 0.55],
          [r, h],
          [r * 0.93, h],
          [r * 0.88, h * 0.55],
          [r * 0.7, 0.02],
          [0.001, 0.016],
        ],
        20
      );
      draht(
        'bunt',
        'honig',
        Array.from({ length: 20 }, (_, i) =>
          add(c, [Math.cos((i / 20) * TAU) * r * 0.98, Math.sin((i / 20) * TAU) * r * 0.98, h])
        ),
        0.009,
        6,
        true
      );
      if (henkel)
        draht(
          'bunt',
          'honig',
          Array.from({ length: 11 }, (_, i) =>
            add(c, [Math.cos((i / 10) * Math.PI) * r * 0.97, 0, h + Math.sin((i / 10) * Math.PI) * r * 1.15])
          ),
          0.0085,
          6
        );
      if (inhalt === 'wolle')
        ['rost', 'senf', 'taube', 'creme', 'salbei', 'wein'].forEach((s, i) =>
          kugel(
            'bunt',
            s,
            add(c, [
              Math.cos(i * 2.4) * r * (i ? 0.48 : 0),
              Math.sin(i * 2.4) * r * (i ? 0.48 : 0),
              h * (0.82 + (i % 3) * 0.12),
            ]),
            r * 0.36,
            1,
            10
          )
        );
      else if (inhalt === 'aepfel')
        for (let i = 0; i < 11; i++)
          kugel(
            'glanz',
            i % 3 ? 'apfel' : 'apfelgelb',
            add(c, [
              Math.cos(i * 2.4) * r * 0.24 * Math.sqrt(i),
              Math.sin(i * 2.4) * r * 0.24 * Math.sqrt(i),
              h * (1.02 - i * 0.02),
            ]),
            0.036,
            0.92,
            8
          );
      else if (inhalt === 'holz')
        for (let i = 0; i < 7; i++)
          scheit(
            add(c, [Math.cos(i * 2.4) * r * 0.42, Math.sin(i * 2.4) * r * 0.42, h * 0.25]),
            [zit(i, 3) * 0.05, zit(i, 4) * 0.05, h * 1.25],
            0.038,
            i
          );
    }
    // a split log from a along the vector v: bark on the round side, its ends light
    function scheit(a, v, r, k = 0) {
      const t = ein(v),
        s = ein(kreuz(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])),
        u = kreuz(t, s),
        art = k % 3,
        w0 = rnd(k, 8) * TAU,
        n = art === 0 ? 3 : art === 1 ? 5 : 7,
        bog = art === 0 ? 1.7 : art === 1 ? Math.PI : TAU,
        P = [];
      if (art < 2) P.push([0, 0]);
      for (let i = 0; i < n; i++)
        P.push([
          Math.cos(w0 + (bog * i) / (art === 2 ? n : n - 1)) * r,
          Math.sin(w0 + (bog * i) / (art === 2 ? n : n - 1)) * r,
        ]);
      const Z = (p, q) => add(add(a, mal(v, q)), add(mal(s, p[0]), mal(u, p[1]))),
        mi = [P.reduce((e, p) => e + p[0], 0) / P.length, P.reduce((e, p) => e + p[1], 0) / P.length],
        l = len(v);
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length],
          innen = art < 2 && (i === 0 || i === P.length - 1),
          e = [q[0] - p[0], q[1] - p[1]],
          nn = ein(add(mal(s, e[1]), mal(u, -e[0])));
        // (seen along the log s × u runs with t: the outline is counter-clockwise, outside is to its right)
        mach('bunt', innen ? 'holzhell' : wahl(['borke', 'rinde', 'eiche'], k, 9), Q =>
          Q.eck4(Z(p, 0), Z(q, 0), Z(q, 1), Z(p, 1), dir(nn, Z(p, 0), Z(q, 0), Z(q, 1)), [0, 0], [1, 0], [1, l], [0, l])
        );
      });
      for (const q of [0, 1])
        mach('bunt', 'ringe', Q =>
          P.forEach((p, i) => {
            const p2 = P[(i + 1) % P.length],
              N = mal(t, q ? 1 : -1),
              A = [Z(mi, q), Z(p, q), Z(p2, q)],
              ok = HKIT.pkt(kreuz(sub(A[1], A[0]), sub(A[2], A[0])), N) > 0;
            if (ok) Q.tri(A[0], A[1], A[2], N, N, N, mi, p, p2);
            else Q.tri(A[0], A[2], A[1], N, N, N, mi, p2, p);
          })
        );
    }
    // the normal that goes with a field's winding
    const dir = (n, a, b, c) => (HKIT.pkt(kreuz(sub(b, a), sub(c, a)), n) >= 0 ? n : mal(n, -1));
    // split wood stacked between x0 and x1, its ends to +y, z0 up to z1
    function stapel(x0, x1, y0, y1, z0, z1, k = 1) {
      const d = 0.088,
        nz = Math.floor((z1 - z0) / (d * 0.86));
      let i = 0;
      for (let j = 0; j < nz; j++) {
        const v = j % 2 ? d / 2 : 0;
        for (let x = x0 + d / 2 + v; x < x1 - d * 0.4; x += d) {
          i++;
          if (j === nz - 1 && rnd(i, k) < 0.35) continue;
          const e = zit(i, k + 1) * 0.018;
          scheit(
            [x + zit(i, k + 2) * 0.006, y0 + 0.02 + Math.max(0, e), z0 + d * 0.48 + j * d * 0.86],
            [zit(i, k + 3) * 0.008, y1 - y0 - 0.03 + e * 0.6, 0],
            d * 0.52,
            i * 7 + k
          );
        }
      }
    }
    // a pair of rubber boots, one a little turned
    function stiefel(c, sw = 'tanne', az = 0) {
      bei(c, az, () => {
        for (const s of [-1, 1])
          bei([s * 0.065, s * 0.012, 0], s * 7, () => {
            rund(
              'glanz',
              sw,
              [0, -0.05, 0.05],
              [
                [0.047, 0],
                [0.05, 0.1],
                [0.058, 0.24],
                [0.053, 0.24],
                [0.046, 0.12],
              ],
              12
            );
            mach('glanz', sw, Q =>
              H.flaeche(
                null,
                (u, v) => {
                  const a = u * TAU,
                    t = v,
                    y = -0.105 + t * 0.255,
                    b = 0.047 * Math.sqrt(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 3.4)) * (1 + 0.12 * t),
                    hz = 0.05 + 0.05 * (1 - t) ** 0.8;
                  return [Math.cos(a) * b, y, Math.max(0.006, hz * 0.62 + Math.sin(a) * hz * 0.62 * (b / 0.05))];
                },
                12,
                8,
                { ring: true, um: true, S: Q }
              )
            );
            kasten('bunt', 'schwarz', -0.042, 0.042, -0.1, 0.13, 0, 0.012);
          });
      });
    }
    // a guitar: leaning or hanging, its back at y = 0, c the foot of its body
    function gitarre(c, az = 0, kipp = 0) {
      bei(
        c,
        az,
        () => {
          const P = Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * TAU,
              z = 0.235 - Math.cos(a) * 0.235,
              b = z < 0.26 ? 0.175 : 0.135,
              t = z < 0.26 ? z / 0.26 : (0.47 - z) / 0.21;
            return [
              Math.sign(Math.sin(a)) *
                Math.max(z > 0.2 && z < 0.32 ? 0.108 : 0, b * Math.sqrt(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.4))),
              z,
            ];
          });
          platte('glanz', 'leder', P, { o: [0, 0.001, 0], eu: [-1, 0, 0], ev: [0, 0, 1] }, 0.075, {
            mitte: [0, 0.235],
          });
          platte(
            'glanz',
            'honig',
            P.map(p => [p[0] * 0.985, 0.235 + (p[1] - 0.235) * 0.985]),
            { o: [0, 0.0762, 0], eu: [-1, 0, 0], ev: [0, 0, 1] },
            0.003,
            { mitte: [0, 0.235] }
          );
          platte(
            'bunt',
            'schwarz',
            Array.from({ length: 18 }, (_, i) => [
              Math.cos((i / 18) * TAU) * 0.042,
              0.3 + Math.sin((i / 18) * TAU) * 0.042,
            ]),
            { o: [0, 0.0795, 0], eu: [-1, 0, 0], ev: [0, 0, 1] },
            0.0006
          );
          kasten('bunt', 'kaffee', -0.026, 0.026, 0.052, 0.088, 0.44, 0.83);
          kasten('bunt', 'kaffee', -0.034, 0.034, 0.05, 0.078, 0.83, 0.97);
          kasten('bunt', 'kaffee', -0.06, 0.06, 0.079, 0.088, 0.13, 0.15);
          for (let i = 0; i < 6; i++)
            kasten(
              'glanz',
              'messing',
              -0.0195 + i * 0.0078 - 0.0005,
              -0.0195 + i * 0.0078 + 0.0005,
              0.0885,
              0.0895,
              0.14,
              0.84
            );
          for (const s of [-1, 1])
            for (let i = 0; i < 3; i++) kugel('glanz', 'creme', [s * 0.043, 0.066, 0.855 + i * 0.04], 0.009, 1, 6);
        },
        kipp
      );
    }
    // a chair of willow hanging in the air: a round basket open to the front, a cushion and a fleece in it; c: its lowest point, zd: where it hangs from
    function haengesessel(c, zd, az = 0) {
      bei(c, az, () => {
        const r = 0.46,
          h = 1.12,
          // its shell: longitude a from the front round (0 … 1), up its height t
          P = (a, t) => {
            const w = (0.115 + 0.77 * a) * TAU + Math.PI / 2,
              q = Math.sin(Math.min(1, 0.09 + t * 0.95) * Math.PI) ** 0.62;
            return [Math.cos(w) * r * q, Math.sin(w) * r * 0.9 * q - 0.02, t * h];
          };
        for (let i = 0; i <= 13; i++)
          draht(
            'bunt',
            i % 13 ? 'honig' : 'nuss',
            Array.from({ length: 11 }, (_, k) => P(i / 13, k / 10)),
            i % 13 ? 0.0055 : 0.011,
            5
          );
        for (let k = 1; k < 13; k++)
          draht(
            'bunt',
            k % 3 ? 'stroh' : 'honig',
            Array.from({ length: 19 }, (_, i) => P(i / 18, k / 13)),
            0.0046,
            4
          );
        // the seat's bottom, closed
        for (let k = 0; k < 5; k++)
          draht(
            'bunt',
            'honig',
            Array.from({ length: 20 }, (_, i) => [
              Math.cos((i / 20) * TAU) * r * (0.3 + k * 0.14),
              Math.sin((i / 20) * TAU) * r * 0.9 * (0.3 + k * 0.14) - 0.02,
              0.05 + k * k * 0.0045,
            ]),
            0.006,
            4,
            true
          );
        for (let i = 0; i < 8; i++)
          draht(
            'bunt',
            'honig',
            [
              [0, -0.02, 0.045],
              [Math.cos((i / 8) * TAU) * r * 0.86, Math.sin((i / 8) * TAU) * r * 0.78 - 0.02, 0.12],
            ],
            0.005,
            4
          );
        kissen([0, 0, 0.17], 0.74, 0.7, 0.17, 'creme', 0, 90);
        kissen([0, -0.27, 0.48], 0.5, 0.46, 0.15, 'salbei', 0, 14);
        kissen([0.18, -0.13, 0.36], 0.32, 0.3, 0.11, 'karo', -28, 22);
        ueberwurf('strick', -0.24, 0.02, -0.1, 0.36, 0.26, 0.2, { k: 5 });
        const l = zd - (c[2] || 0);
        draht(
          'bunt',
          'eisen',
          Array.from({ length: 12 }, (_, i) => [
            Math.cos((i / 12) * TAU) * 0.032,
            0,
            h + 0.03 + Math.sin((i / 12) * TAU) * 0.032,
          ]),
          0.006,
          5,
          true
        );
        draht(
          'bunt',
          'sand',
          [
            [0, 0, h + 0.06],
            [0, 0, l],
          ],
          0.011,
          7
        );
      });
    }
    // small pennants on a string
    function wimpel(a, b, n = 9, farben = ['wein', 'creme', 'taube', 'senf', 'salbei', 'rosa'], tief = 0.12) {
      const at = t => {
          const q = add(a, mal(sub(b, a), t));
          q[2] -= Math.sin(t * Math.PI) * tief;
          return q;
        },
        side = ein([b[0] - a[0], b[1] - a[1], 0]);
      draht(
        'bunt',
        'creme',
        Array.from({ length: 15 }, (_, i) => at(i / 14)),
        0.002,
        4
      );
      for (let i = 0; i < n; i++) {
        const p = at((i + 0.5) / n),
          w = (len(sub(b, a)) / n) * 0.36;
        blattform(
          'bunt',
          i % 4 === 3 ? 'blumen' : farben[i % farben.length],
          [p, add(p, [0, 0, -w * 2.1])],
          [w, 0.002],
          side
        );
      }
    }
    // ---------------------------------------------------------------- done: the collected triangles become parts ----------------------------------------------------------------
    // (aussen: things outdoors go into a net of their own – what is in the house is not drawn from afar, gb_haus_schein.js)
    function fertig(name, x = {}) {
      K.teil(name, x.g);
      for (const m of Object.keys(S)) H.roh(x.aussen && m !== 'leucht' ? m + 'aus' : m, S[m]);
      S = {};
    }
    return {
      licht,
      bei,
      welt,
      holz,
      mach,
      kasten,
      rund,
      kugel,
      draht,
      band,
      platte,
      blattform,
      lampe,
      flamme,
      kerze: merke('kerze', kerze),
      kerzenteller: merke('kerzenteller', kerzenteller),
      laterne: merke('laterne', laterne),
      pendel: merke('pendel', pendel),
      lichterkette,
      tasse: merke('tasse', tasse),
      tassenleiste: merke('tassenleiste', tassenleiste),
      kanne: merke('kanne', kanne),
      kessel: merke('kessel', kessel),
      topf: merke('topf', topf),
      schale: merke('schale', schale),
      teller: merke('teller', teller),
      glas: merke('glas', glas),
      flasche: merke('flasche', flasche),
      brotzeit: merke('brotzeit', brotzeit),
      buchOffen: merke('buchOffen', buchOffen),
      buecher: merke('buecher', buecher),
      kissen: merke('kissen', kissen),
      liegend,
      gefaltet: merke('gefaltet', gefaltet),
      teppich: merke('teppich', teppich),
      rundteppich: merke('rundteppich', rundteppich),
      fell: merke('fell', fell),
      gardine,
      stange,
      bild: merke('bild', bild),
      uhr: merke('uhr', uhr),
      haken: merke('haken', haken),
      kranz: merke('kranz', kranz),
      bund: merke('bund', bund),
      strauss: merke('strauss', strauss),
      bluete,
      topfpflanze: merke('topfpflanze', topfpflanze),
      blumenkasten: merke('blumenkasten', blumenkasten),
      busch,
      ueberwurf,
      haengesessel,
      korb: merke('korb', korb),
      scheit,
      stapel,
      stiefel: merke('stiefel', stiefel),
      gitarre: merke('gitarre', gitarre),
      wimpel,
      fertig,
    };
  }
  return { von };
})();
