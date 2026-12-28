// ===================== everyday things, part one: what children play on (GGALSPIEL, pure) =====================
// A family with a small garden asks the shelf for a trampoline, a slide, a paddling pool, a goal – things of the shop, not of the workshop. Built here from
// the parts of the kit (gg_dinge_daten.js sammler, gg_dinge_hilf.js), as big as such things are sold; what the shelf says about them stands in
// gg_alltag_dinge.js. A thing's frame: x across, y deep with the front at +y, z up, metres.
import { GGHILF as H } from './gg_dinge_hilf.js';
export const GGALSPIEL = (() => {
  const { sin, cos, PI, max, min, floor, round, hypot, abs } = Math,
    TAU = PI * 2,
    rad = d => (d * PI) / 180,
    um = (a, r, z, c = [0, 0]) => [c[0] + cos(a) * r, c[1] + sin(a) * r, z];

  // ---------------------------------------------------------------- helpers ----------------------------------------------------------------
  // a smooth line through points of a vertical plane: t (0 … 1) → [along, up, and its direction there]
  function kurve(P) {
    const n = P.length - 1,
      ort = t => {
        const q = min(n - 1e-6, max(0, t * n)),
          i = floor(q),
          f = q - i,
          g = k => P[max(0, min(n, i + k))];
        return [0, 1].map(k => {
          const [a, b, c, d] = [g(-1)[k], g(0)[k], g(1)[k], g(2)[k]];
          return (
            0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)
          );
        });
      };
    return t => {
      const p = ort(t),
        a = ort(max(0, t - 0.01)),
        b = ort(min(1, t + 0.01)),
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0], p[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
  }
  // the chute of a slide along the points P [how far out, how high]; wo(s, q, z): from „so far out, so far to the side, so high“ to the thing's own frame
  function rinne(K, m, P, w, h, wo, o = {}) {
    const k = kurve(P),
      n = o.n || 15,
      b = w / 2,
      Q = [
        [-b - 0.034, h - 0.032],
        [-b - 0.026, h],
        [-b - 0.004, h - 0.004],
        [-b + 0.022, 0.03],
        [-b + 0.06, 0.006],
        [b - 0.06, 0.006],
        [b - 0.022, 0.03],
        [b + 0.004, h - 0.004],
        [b + 0.026, h],
        [b + 0.034, h - 0.032],
      ];
    K.tuch(m, Q.length, n, (u, v) => {
      const [q, auf] = Q[round(u * (Q.length - 1))],
        [s, z, ds, dz] = k(v);
      return wo(s - dz * auf, q, z + ds * auf);
    });
    return k;
  }
  // a wall of lying boards with openings, in the plane x = c (ax 'x') or y = c ('y'), d thick towards the positive side: from a0 to a1 and z0 to z1;
  // o.aus: [[a0, a1, z0, z1] …] what stays open; o.rand(z) → [from, to]: the slanting edges of a gable
  function brettwand(K, m, ax, c, d, a0, a1, z0, z1, o = {}) {
    const n = max(1, round((z1 - z0) / (o.b || 0.12))),
      b = (z1 - z0) / n,
      f = o.f ?? 0.007;
    for (let i = 0; i < n; i++) {
      const u = z0 + i * b,
        v = u + b - (i < n - 1 ? f : 0);
      let S = [[a0, a1]];
      for (const [p, q, r, s] of o.aus || [])
        if (v > r + 0.012 && u < s - 0.012)
          S = S.flatMap(([g, h]) => [
            [g, min(h, p)],
            [max(g, q), h],
          ]).filter(([g, h]) => h - g > 0.015);
      for (const [p, q] of S) {
        const E = z => {
            const R = o.rand ? o.rand(z) : [-9, 9];
            return [max(p, R[0]), min(q, R[1])];
          },
          [pu, qu] = E(u),
          [pv, qv] = E(v);
        if (qu - pu < 0.01) continue;
        K.prisma(
          m,
          ax,
          c,
          c + d,
          qv - pv > 0.004
            ? [
                [pu, u],
                [qu, u],
                [qv, v],
                [pv, v],
              ]
            : [
                [pu, u],
                [qu, u],
                [(pv + qv) / 2, v],
              ]
        );
      }
    }
  }
  // a ball with dark patches
  function fussball(K, c, r) {
    K.kugel('al_weiss', c, r, { seg: [14, 9] });
    const F = [[0, 0.99]];
    for (let i = 0; i < 5; i++) F.push([(i * 72 + 20) % 360, 0.36], [(i * 72 + 56) % 360, -0.36]);
    for (const [a, z] of F) {
      const q = Math.sqrt(1 - z * z),
        n = [cos(rad(a)) * q, sin(rad(a)) * q, z],
        t = [-sin(rad(a)), cos(rad(a)), 0],
        s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]],
        v = [],
        I = [];
      const P = (e, w, h) => c.map((m, k) => m + (n[k] * cos(e) + (t[k] * cos(w) + s[k] * sin(w)) * sin(e)) * h);
      v.push(...P(0, 0, r * 1.012));
      for (let k = 0; k < 5; k++) v.push(...P(0.34, (k / 5) * TAU + 0.3, r * 1.006));
      for (let k = 0; k < 5; k++) I.push(0, 1 + k, 1 + ((k + 1) % 5));
      K.netz('al_schwarz', v, I);
    }
  }
  const BAU = {
    // ---------------------------------------------------------------- the trampoline ----------------------------------------------------------------
    // 3.05 m over the frame; four bows of tube as legs, the pad over the springs, eight padded poles outside, the net between them, a slit to climb in
    // through and the little ladder before it
    altrampolin: K => {
      const R0 = 1.47,
        zr = 0.74,
        zn = 2.58,
        Rp = R0 + 0.05;
      K.ring('zink', [0, 0, zr], R0, 0.021, 'z', { seg: 40, rad: 5 });
      for (let i = 0; i < 4; i++) {
        const a = rad(45 + i * 90),
          w = rad(17);
        K.rohr(
          'zink',
          [
            um(a - w, R0, zr),
            um(a - w, R0, 0.09),
            um(a - w * 0.8, R0 * 0.99, 0.021),
            um(a + w * 0.8, R0 * 0.99, 0.021),
            um(a + w, R0, 0.09),
            um(a + w, R0, zr),
          ],
          0.021,
          { straff: true, seg: 14, rad: 5 }
        );
      }
      K.dreh(
        'al_sprungtuch',
        [0, 0, 0],
        [
          [R0 - 0.17, zr + 0.012],
          [0.8, zr - 0.008],
          [0, zr - 0.022],
        ],
        { seg: 40 }
      );
      K.dreh(
        'al_gruen',
        [0, 0, 0],
        [
          [R0 + 0.058, zr - 0.045],
          [R0 + 0.066, zr + 0.022],
          [R0 + 0.03, zr + 0.047],
          [R0 - 0.19, zr + 0.042],
          [R0 - 0.22, zr + 0.01],
        ],
        { seg: 40 }
      );
      for (let i = 0; i < 8; i++) {
        const a = rad(22.5 + i * 45);
        K.rund('zink', um(a, Rp, zr - 0.42), um(a, Rp, zr + 0.1), 0.017, { seg: 6 });
        K.rund('al_schaum', um(a, Rp, zr + 0.08), um(a, Rp, zn - 0.05), 0.029, { seg: 8, offen: true });
        K.rund('al_gruen', um(a, Rp, zn - 0.06), um(a, Rp, zn), 0.031, { seg: 8, w2: 0.022 });
      }
      // the net hangs from a hoop between the caps, drawn in a little between two poles
      K.ring('zink', [0, 0, zn - 0.05], R0 + 0.012, 0.009, 'z', { seg: 40, rad: 4 });
      K.tuch(
        'al_fangnetz',
        49,
        4,
        (u, v) => {
          const a = u * TAU + rad(22.5),
            tief = 0.05 * sin(v * PI) * (0.4 + 0.6 * abs(sin((u * TAU * 8) / 2)));
          return um(a, R0 - 0.03 - tief, zr + 0.045 + v * (zn - 0.05 - zr - 0.045));
        },
        { uv: [TAU * R0, zn - zr - 0.1] }
      );
      // the slit in front, bound in dark tape, with three buckles
      for (const s of [-1, 1])
        K.tuch('al_dunkel2', 2, 5, (u, v) =>
          um(rad(90) + s * (0.014 + u * 0.034), R0 - 0.02 - 0.035 * sin(v * PI), zr + 0.07 + v * 1.62)
        );
      for (const z of [1.12, 1.52, 1.92]) K.box('al_gruen', -0.05, 0.05, R0 - 0.05, R0 - 0.026, z, z + 0.035);
      // the ladder
      for (const s of [-1, 1])
        K.rund('zink', [s * 0.2, R0 + 0.055, zr + 0.03], [s * 0.2, R0 + 0.36, 0], 0.014, { seg: 6 });
      for (const t of [0.3, 0.62]) {
        const y = R0 + 0.055 + 0.305 * (1 - t) + 0,
          z = (zr + 0.03) * t;
        K.box('zink', -0.2, 0.2, y - 0.045, y + 0.045, z - 0.012, z + 0.012, { r: 0.004 });
      }
    },
    // ---------------------------------------------------------------- the slide ----------------------------------------------------------------
    // a ladder of larch, a platform at 1.20 m, the chute with one wave and a flat end
    alrutsche: K => {
      const y0 = -0.42,
        zp = 1.2,
        b = 0.25;
      // the stringers of the ladder lean and end as hand posts, the steps between them
      const L = t => [-1.12 + 0.6 * t, 1.62 * t];
      for (const s of [-1, 1]) {
        const [a, c] = [L(0), L(1)];
        K.stab('laerche', [s * b, a[0], a[1]], [s * b, c[0], c[1]], 0.044, 0.09, { r: 0.008, u: [0, 1, 0] });
        // the hand rail: a bow from the post down to the platform's front
        K.rohr(
          'al_gruen',
          [
            [s * b, c[0] - 0.01, c[1] - 0.05],
            [s * b, c[0] + 0.1, c[1] + 0.1],
            [s * b, c[0] + 0.33, c[1] + 0.06],
            [s * b, y0 + 0.36, zp + 0.17],
            [s * b, y0 + 0.37, zp - 0.02],
          ],
          0.016,
          { seg: 14, rad: 6 }
        );
        // the front leg, the strut
        K.stab('laerche', [s * b, 0.3, 0], [s * b, y0 + 0.3, zp - 0.03], 0.044, 0.09, { r: 0.008, u: [0, 1, 0] });
        K.stab('laerche', [s * (b - 0.036), -0.86, 0.42], [s * (b - 0.036), 0.16, 0.42], 0.028, 0.07, { r: 0.006 });
      }
      for (let i = 1; i <= 4; i++) {
        const [y, z] = L((i * 0.24) / 1.62);
        K.box('laerche', -b + 0.022, b - 0.022, y - 0.02, y + 0.09, z - 0.03, z, { r: 0.006, g: 'x' });
      }
      for (let i = 0; i < 4; i++)
        K.box('laerche', -b - 0.022, b + 0.022, y0 - 0.12 + i * 0.105, y0 - 0.12 + i * 0.105 + 0.098, zp - 0.032, zp, {
          r: 0.006,
          g: 'x',
        });
      const k = rinne(
        K,
        'al_gruen',
        [
          [-0.16, 1.225],
          [0.02, 1.215],
          [0.3, 1.02],
          [0.66, 0.68],
          [0.98, 0.5],
          [1.3, 0.27],
          [1.62, 0.17],
          [1.86, 0.175],
        ],
        0.42,
        0.13,
        (s, q, z) => [q, y0 + 0.34 + s, z],
        { n: 21 }
      );
      // … it rests on a cross bar in the middle and on a foot at its end
      const m = k(0.52);
      for (const s of [-1, 1]) {
        K.rund('al_gruen', [s * 0.2, y0 + 0.34 + m[0] - 0.05, 0], [s * 0.2, y0 + 0.34 + m[0], m[1]], 0.014, { seg: 6 });
        K.rund('al_gruen', [s * 0.19, y0 + 0.34 + 1.6, 0], [s * 0.19, y0 + 0.34 + 1.6, 0.17], 0.014, { seg: 6 });
      }
      K.rund(
        'al_gruen',
        [-0.2, y0 + 0.34 + m[0] - 0.02, m[1] * 0.4],
        [0.2, y0 + 0.34 + m[0] - 0.02, m[1] * 0.4],
        0.012,
        { seg: 6 }
      );
    },
    // ---------------------------------------------------------------- the climbing tower ----------------------------------------------------------------
    // four posts, a platform at 1.35 m under a striped roof, the slide to the right, a wall with coloured holds to the left, sand below
    alspielturm: (K, par, { zufall }) => {
      const R = zufall(41),
        a = 0.56,
        zp = 1.35,
        zt = 2.28,
        p = 0.045;
      for (const x of [-a, a])
        for (const y of [-a, a]) K.box('laerche', x - p, x + p, y - p, y + p, 0, zt, { r: 0.008, g: 'z' });
      // bearers, platform, sand box
      for (const y of [-a, a])
        K.box(
          'laerche',
          -a - p,
          a + p,
          y - 0.068 * Math.sign(y) - 0.022,
          y - 0.068 * Math.sign(y) + 0.022,
          zp - 0.148,
          zp - 0.028,
          { g: 'x' }
        );
      for (let i = 0; i < 9; i++)
        K.box('laerche', -a - p + i * 0.1345, -a - p + i * 0.1345 + 0.126, -a + p, a - p, zp - 0.028, zp, {
          r: 0.005,
          g: 'y',
        });
      for (const s of [-1, 1]) {
        K.box('laerche', -a + p, a - p, s * a - 0.016, s * a + 0.016, 0, 0.2, { r: 0.006, g: 'x' });
        K.box('laerche', s * a - 0.016, s * a + 0.016, -a + p, a - p, 0, 0.2, { r: 0.006, g: 'y' });
      }
      K.tuch('sand', 9, 9, (u, v) => {
        const x = (u - 0.5) * 2 * (a - 0.014),
          y = (0.5 - v) * 2 * (a - 0.014);
        return [
          x,
          y,
          0.12 +
            0.05 * Math.exp(-((x + 0.15) ** 2 + (y - 0.1) ** 2) / 0.08) -
            0.03 * Math.exp(-((x - 0.25) ** 2 + (y - 0.2) ** 2) / 0.02) +
            0.01 * R(),
        ];
      });
      // railings: front and back full, right and left only beside the openings
      const latten = (ax, c, von, bis) => {
        const n = round((bis - von) / 0.128);
        for (let i = 0; i < n; i++) {
          const q = von + ((bis - von) * (i + 0.5)) / n,
            h = zp + 0.6 + 0.018 * cos(i * PI);
          if (ax === 'y') K.box('laerche', q - 0.045, q + 0.045, c - 0.01, c + 0.01, zp + 0.05, h, { g: 'z' });
          else K.box('laerche', c - 0.01, c + 0.01, q - 0.045, q + 0.045, zp + 0.05, h, { g: 'z' });
        }
      };
      for (const s of [-1, 1]) {
        latten('y', s * (a + 0.034), -a + p, a - p);
        for (const z of [zp + 0.13, zp + 0.5])
          K.box('laerche', -a + p, a - p, s * (a + 0.008) - 0.016, s * (a + 0.008) + 0.016, z, z + 0.07, { g: 'x' });
      }
      for (const s of [-1, 1])
        K.box('laerche', -a - 0.016, -a + 0.016, s * a, s * 0.3, zp + 0.5, zp + 0.57, { g: 'y' });
      for (const s of [-1, 1]) K.box('laerche', a - 0.016, a + 0.016, s * a, s * 0.27, zp + 0.5, zp + 0.57, { g: 'y' });
      latten('x', a + 0.03, -a + p, -0.27);
      latten('x', a + 0.03, 0.27, a - p);
      // the roof: a ridge from front to back, two purlins, the cloth over them with a scalloped edge
      const zf = zt + 0.5;
      for (const y of [-a, a]) {
        for (const s of [-1, 1])
          K.stab('laerche', [s * (a + 0.02), y, zt - 0.04], [0, y, zf - 0.02], 0.06, 0.034, { u: [0, 1, 0] });
        K.box('laerche', -a - p, a + p, y - 0.02, y + 0.02, zt - 0.09, zt - 0.02, { g: 'x' });
      }
      K.box('laerche', -0.02, 0.02, -a - 0.12, a + 0.12, zf - 0.05, zf + 0.01, { g: 'y' });
      for (const s of [-1, 1])
        K.tuch(
          'markise',
          13,
          5,
          (u, v) => {
            const t = min(1, v / 0.8),
              w = max(0, (v - 0.8) / 0.2),
              y = (u - 0.5) * 2 * (a + 0.13);
            return [
              s * (t * (a + 0.1) + 0.004),
              y,
              zf + 0.018 - t * (zf - zt + 0.06) - 0.03 * sin(t * PI) - w * (0.09 + 0.03 * cos(u * 12 * PI)),
            ];
          },
          { uv: [2 * a + 0.26, 0.9] }
        );
      // the slide to the right
      const wo = (s, q, z) => [a + 0.02 + s, q, z];
      const k = rinne(
        K,
        'al_gelb',
        [
          [-0.1, zp + 0.03],
          [0.1, zp + 0.015],
          [0.42, zp - 0.24],
          [0.86, zp - 0.68],
          [1.24, zp - 0.94],
          [1.6, 0.21],
          [1.94, 0.15],
          [2.2, 0.155],
        ],
        0.44,
        0.14,
        wo,
        { n: 21 }
      );
      const e = k(0.93);
      for (const s of [-1, 1])
        K.rund('zink', [a + 0.02 + e[0], s * 0.19, 0], [a + 0.02 + e[0], s * 0.19, e[1]], 0.014, { seg: 6 });
      // the climbing wall to the left, leaning, with its holds and a rope
      const W = (y, t, h = 0) => [-a - p - 0.02 - (1 - t) * 0.62 - h * 0.9, y, t * (zp - 0.01) + h * 0.42];
      for (let i = 0; i < 5; i++) {
        const y = -0.29 + i * 0.145;
        K.stab('laerche', W(y, 0), W(y, 1), 0.138, 0.026, { u: [0.9, 0, -0.42], r: 0.005 });
      }
      const F = ['al_rot', 'al_blau', 'al_gelb', 'al_gruen'];
      for (let i = 0; i < 10; i++) {
        const [x, y, z] = W(-0.24 + ((i * 0.31) % 0.52), 0.09 + i * 0.09, 0.028);
        K.kugel(F[i % 4], [x, y, z], 0.042, { s: [0.7, 1, 0.8], seg: [7, 5] });
      }
      // a ship's wheel on the railing in front
      const c = [0, a + 0.06, zp + 0.42];
      K.ring('al_rot', c, 0.13, 0.014, 'y', { seg: 16, rad: 5 });
      for (let i = 0; i < 3; i++) {
        const w = (i / 3) * PI;
        K.rund(
          'al_rot',
          [c[0] - cos(w) * 0.17, c[1], c[2] - sin(w) * 0.17],
          [c[0] + cos(w) * 0.17, c[1], c[2] + sin(w) * 0.17],
          0.008,
          { seg: 5 }
        );
      }
    },
    // ---------------------------------------------------------------- the playhouse ----------------------------------------------------------------
    // 1.50 m wide, boards painted in sage and white, a door in two halves, two windows, a flower box, a roof of shingled boards
    alspielhaus: (K, par, { zufall }) => {
      const R = zufall(23),
        w = 0.7,
        t = 0.6,
        z0 = 0.09,
        ze = 1.14,
        zf = 1.62,
        F = 'al_salbei',
        T = [-0.5, -0.06, z0, 0.98], // the door
        N = [0.16, 0.54, 0.5, 0.88]; // the window beside it
      // base, floor
      K.box('laerche', -w - 0.03, w + 0.03, -t - 0.03, t + 0.03, 0, z0, { r: 0.01, g: 'x' });
      const rand = z => {
        const q = max(0, (z - ze) / (zf - ze));
        return [-w * (1 - q) - 0.001, w * (1 - q) + 0.001];
      };
      brettwand(K, F, 'y', t - 0.018, 0.018, -w, w, z0, zf - 0.02, {
        aus: [T, N],
        rand: z => (z > ze ? rand(z) : [-w, w]),
        b: 0.118,
      });
      brettwand(K, F, 'y', -t, 0.018, -w, w, z0, zf - 0.02, { rand: z => (z > ze ? rand(z) : [-w, w]), b: 0.118 });
      const giebel = z => (z > ze ? rand(z) : [-w, w]);
      brettwand(K, 'al_innen', 'y', t - 0.03, 0.01, -w, w, z0, zf - 0.02, { aus: [T, N], rand: giebel, b: 0.24, f: 0 });
      brettwand(K, 'al_innen', 'y', -t + 0.018, 0.01, -w, w, z0, zf - 0.02, { rand: giebel, b: 0.26, f: 0 });
      for (const s of [-1, 1]) {
        const c = s > 0 ? w - 0.018 : -w,
          G = [-0.2, 0.2, 0.5, 0.88];
        brettwand(K, F, 'x', c, 0.018, -t + 0.018, t - 0.018, z0, ze, { aus: [G], b: 0.118 });
        brettwand(K, 'al_innen', 'x', s > 0 ? w - 0.028 : -w + 0.018, 0.01, -t + 0.03, t - 0.03, z0, ze, {
          aus: [G],
          b: 0.35,
          f: 0,
        });
        rahmen('x', s * (w + 0.004), G);
      }
      // white corner posts, frames, crossbars
      for (const x of [-w, w])
        for (const y of [-t, t])
          K.box('al_weiss', x - 0.026, x + 0.026, y - 0.026, y + 0.026, z0, ze + 0.02, { r: 0.006 });
      function rahmen(ax, c, [a, b, u, v], kreuz = true) {
        const B = (p, q, r, s, d = 0.012) =>
          ax === 'y' ? K.box('al_weiss', p, q, c - d, c + d, r, s) : K.box('al_weiss', c - d, c + d, p, q, r, s);
        B(a - 0.035, a, u - 0.035, v + 0.035);
        B(b, b + 0.035, u - 0.035, v + 0.035);
        B(a, b, v, v + 0.035);
        if (kreuz) {
          B(a, b, u - 0.035, u);
          B(a, b, (u + v) / 2 - 0.009, (u + v) / 2 + 0.009, 0.007);
          B((a + b) / 2 - 0.009, (a + b) / 2 + 0.009, u, v, 0.007);
        }
      }
      rahmen('y', t + 0.004, N);
      rahmen('y', t + 0.004, T, false);
      // the door: its lower half shut, the upper one open against the wall
      const zt = 0.52;
      for (let i = 0; i < 4; i++) {
        const x = T[0] + 0.006 + i * 0.108;
        K.box('al_weiss', x, x + 0.103, t - 0.014, t + 0.006, z0 + 0.012, zt, { g: 'z' });
      }
      K.box('al_weiss', T[0] + 0.02, T[1] - 0.02, t + 0.006, t + 0.017, z0 + 0.07, z0 + 0.12);
      K.box('al_weiss', T[0] + 0.02, T[1] - 0.02, t + 0.006, t + 0.017, zt - 0.09, zt - 0.04);
      K.kugel('messing', [T[1] - 0.045, t + 0.03, zt - 0.14], 0.016, { seg: [8, 6] });
      const kl = { kipp: [['z', -102, [T[0], t + 0.012, 0]]] };
      for (let i = 0; i < 4; i++)
        K.box(
          'al_weiss',
          T[0] + 0.006 + i * 0.108,
          T[0] + 0.109 + i * 0.108,
          t + 0.002,
          t + 0.02,
          zt + 0.012,
          T[3] - 0.012,
          Object.assign({ g: 'z' }, kl)
        );
      // the flower box under the window
      K.box('al_weiss', N[0] - 0.03, N[1] + 0.03, t + 0.012, t + 0.13, N[2] - 0.17, N[2] - 0.05, { r: 0.006, g: 'x' });
      K.box('erde', N[0] - 0.02, N[1] + 0.02, t + 0.022, t + 0.12, N[2] - 0.06, N[2] - 0.043);
      const L = [],
        B = [[], []];
      for (let i = 0; i < 34; i++)
        L.push([
          N[0] + R() * (N[1] - N[0]),
          t + 0.03 + R() * 0.08,
          N[2] - 0.05,
          R() * 360,
          30 + R() * 55,
          0.06 + R() * 0.05,
          R() * 90,
        ]);
      for (let i = 0; i < 16; i++)
        B[i % 2].push([
          N[0] + R() * (N[1] - N[0]),
          t + 0.03 + R() * 0.09,
          N[2] + 0.005 + R() * 0.05,
          180 + R() * 60 - 30,
          60,
          0.024,
          R() * 90,
        ]);
      K.blatt('blatt', 'laub', L);
      K.blatt('blueterot', 'stern', B[0]);
      K.blatt('blueterosa', 'stern', B[1]);
      // the roof: seven courses a side, each lying on the one below, a ridge board
      const n = 6,
        ue = 0.13;
      for (const s of [-1, 1]) {
        const dx = w + ue,
          dz = zf - ze,
          g = dz / w,
          l = hypot(1, g);
        for (let i = 0; i < n; i++) {
          const x0 = s * dx * (1 - i / n),
            x1 = s * dx * (1 - (i + 1.12) / n),
            z = x => zf + 0.03 - abs(x) * g;
          K.stab(
            'al_schindel',
            [(x0 + x1) / 2, -t - 0.1, (z(x0) + z(x1)) / 2 + 0.006],
            [(x0 + x1) / 2, t + 0.1, (z(x0) + z(x1)) / 2 + 0.006],
            0.017,
            hypot(x1 - x0, z(x1) - z(x0)),
            { u: [-1 / l, 0, (s * g) / l] }
          );
        }
        for (const y of [-t - 0.1, t + 0.085])
          K.stab('al_weiss', [s * dx, y + 0.008, zf - dx * g - 0.005], [0, y + 0.008, zf - 0.005], 0.07, 0.016, {
            u: [0, 1, 0],
          });
      }
      K.box('al_schindel', -0.05, 0.05, -t - 0.11, t + 0.11, zf + 0.03, zf + 0.05, { r: 0.006, g: 'y' });
    },
    // ---------------------------------------------------------------- the paddling pool ----------------------------------------------------------------
    alplansch: K => {
      const r = 0.092,
        R0 = 0.8;
      ['al_blau', 'al_weiss', 'al_tuerkis'].forEach((m, i) =>
        K.ring(m, [0, 0, r + i * 0.152], R0 + (i === 1 ? 0.006 : 0), r, 'z', { seg: 34, rad: 8 })
      );
      K.dreh(
        'al_poolwasser',
        [0, 0, 0.3],
        [
          [R0 - 0.05, 0],
          [0, 0],
        ],
        { seg: 34 }
      );
      // a duck, a boat, a ball
      const ente = (x, y, a, g) => {
        const z = 0.3,
          q = [cos(a), sin(a)];
        K.kugel('al_gelb', [x, y, z + 0.028 * g], 0.05 * g, { s: [1.15, 1, 0.8], seg: [10, 7] });
        K.kugel('al_gelb', [x + q[0] * 0.035 * g, y + q[1] * 0.035 * g, z + 0.08 * g], 0.029 * g, { seg: [9, 7] });
        K.kugel('al_orange', [x + q[0] * 0.066 * g, y + q[1] * 0.066 * g, z + 0.076 * g], 0.012 * g, {
          s: [1.2, 1.2, 0.5],
          seg: [6, 4],
        });
      };
      ente(-0.3, 0.2, 0.6, 1.2);
      ente(-0.14, 0.33, 0.9, 0.7);
      K.kugel('al_rot', [0.36, -0.22, 0.39], 0.12, { seg: [14, 9] });
      K.ring('al_weiss', [0.36, -0.22, 0.39], 0.119, 0.004, 'x', { seg: 18, rad: 4 });
      K.ring('al_weiss', [0.36, -0.22, 0.39], 0.119, 0.004, 'y', { seg: 18, rad: 4 });
    },
    // ---------------------------------------------------------------- the pool one puts up ----------------------------------------------------------------
    // 3.66 m across, 84 cm high: a frame of tubes, a skin in it, the ladder over the rim, the pump with its two hoses
    alpool: K => {
      const R0 = 1.8,
        h = 0.84,
        zw = 0.7,
        n = 12;
      K.dreh(
        'al_folie',
        [0, 0, 0],
        [
          [R0 - 0.02, 0],
          [R0 + 0.012, 0.12],
          [R0 + 0.012, h - 0.1],
          [R0 - 0.01, h - 0.02],
        ],
        { seg: 48 }
      );
      K.dreh(
        'al_poolblau',
        [0, 0, 0],
        [
          [R0 - 0.012, h - 0.01],
          [R0 - 0.03, h - 0.06],
          [R0 - 0.03, zw - 0.03],
        ],
        { seg: 48 }
      );
      K.dreh(
        'al_poolwasser',
        [0, 0, zw],
        [
          [R0 - 0.03, 0],
          [0, 0],
        ],
        { seg: 48 }
      );
      K.dreh(
        'al_dunkel',
        [0, 0, 0],
        [
          [R0 + 0.0135, 0.2],
          [R0 + 0.0135, 0.23],
        ],
        { seg: 48 }
      );
      K.ring('al_weiss', [0, 0, h - 0.02], R0, 0.03, 'z', { seg: 48, rad: 6 });
      for (let i = 0; i < n; i++) {
        const a = rad(15 + i * 30);
        K.rund('al_weiss', um(a, R0 + 0.05, 0.02), um(a, R0 + 0.012, h - 0.02), 0.022, { seg: 7, offen: true });
        K.rund('al_weiss', um(a, R0 + 0.052, 0), um(a, R0 + 0.052, 0.022), 0.045, { seg: 9 });
        K.rund('al_dunkel', um(a, R0 + 0.024, h - 0.14), um(a, R0 + 0.022, h - 0.11), 0.026, { seg: 7, offen: true });
      }
      // the ladder: two sides of steps that meet above the rim
      const zo = h + 0.36;
      for (const s of [-1, 1]) {
        const x = s * 0.24;
        K.rohr(
          'blank',
          [
            [x, R0 + 0.4, 0],
            [x, R0 + 0.12, zo - 0.06],
            [x, R0, zo],
            [x, R0 - 0.12, zo - 0.06],
            [x, R0 - 0.36, 0.16],
          ],
          0.017,
          { seg: 18, rad: 6 }
        );
      }
      for (const [y0, z0, y1, z1, k] of [
        [R0 + 0.4, 0, R0 + 0.12, zo - 0.06, 4],
        [R0 - 0.12, zo - 0.06, R0 - 0.36, 0.16, 2],
      ])
        for (let i = 0; i < k; i++) {
          const t = y0 > y1 && k === 4 ? (i + 0.9) / 5.2 : (i + 0.8) / 5,
            y = y0 + (y1 - y0) * t,
            z = z0 + (z1 - z0) * t;
          K.box('al_weiss', -0.24, 0.24, y - 0.045, y + 0.045, z - 0.013, z + 0.013, { r: 0.006 });
        }
      // the filter pump on the left
      const q = rad(196),
        c = um(q, R0 + 0.3, 0);
      K.box('al_folie', c[0] - 0.14, c[0] + 0.14, c[1] - 0.12, c[1] + 0.12, 0, 0.05, { r: 0.01 });
      K.dreh(
        'al_folie',
        [c[0] - 0.02, c[1] - 0.03, 0.05],
        [
          [0.085, 0],
          [0.088, 0.26],
          [0.07, 0.3],
          [0, 0.31],
        ],
        { seg: 14 }
      );
      K.dreh(
        'al_dunkel',
        [c[0] + 0.09, c[1] + 0.05, 0.05],
        [
          [0.05, 0],
          [0.05, 0.14],
          [0, 0.15],
        ],
        { seg: 10 }
      );
      for (const [d, z, zz] of [
        [-0.05, 0.24, 0.5],
        [0.09, 0.12, 0.26],
      ]) {
        const w = um(q + d * 0.7, R0 + 0.01, zz);
        K.rohr(
          'al_dunkel',
          [
            [c[0] + (d > 0 ? 0.05 : 0.03), c[1] + d, z],
            [c[0] + 0.12, c[1] + d * 1.2, z + 0.02],
            [(c[0] + w[0]) / 2 + 0.05, (c[1] + w[1]) / 2 + d * 0.6, (z + zz) / 2],
            w,
          ],
          0.02,
          { seg: 9, rad: 6 }
        );
      }
    },
    // ---------------------------------------------------------------- the goal ----------------------------------------------------------------
    // 1.80 × 1.20 m, the mouth to the front; the net hangs from the bar over the bow behind, a ball lies ready
    altor: K => {
      const b = 0.9,
        h = 1.2,
        yv = 0.35,
        yh = -0.42,
        yo = 0.1,
        r = 0.024;
      K.rohr(
        'al_weiss',
        [
          [-b + r, yv, 0],
          [-b + r, yv, h - 0.05],
          [-b + r + 0.05, yv, h - r],
          [b - r - 0.05, yv, h - r],
          [b - r, yv, h - 0.05],
          [b - r, yv, 0],
        ],
        r,
        { straff: true, seg: 34, rad: 8 }
      );
      for (const s of [-1, 1]) {
        const x = s * (b - r);
        K.rohr(
          'al_weiss',
          [
            [x, yv, h - r],
            [x, yo, h - r - 0.02],
            [x, yh, 0.02],
            [x, yv, 0.02],
          ],
          0.014,
          { straff: true, seg: 14, rad: 6 }
        );
      }
      K.rund('al_weiss', [-b + r, yh, 0.02], [b - r, yh, 0.02], 0.014, { seg: 6 });
      const P = [
        [yv - 0.01, h - r - 0.01],
        [yo, h - 0.05],
        [yo + (yh - yo) * 0.5, h * 0.5],
        [yh, 0.025],
      ];
      K.tuch(
        'al_tornetz',
        9,
        7,
        (u, v) => {
          const q = min(P.length - 1.0001, v * (P.length - 1)),
            i = floor(q),
            f = q - i,
            durch = sin(u * PI) * sin(v * PI);
          return [
            (u - 0.5) * 2 * (b - r),
            P[i][0] + (P[i + 1][0] - P[i][0]) * f - 0.05 * durch,
            P[i][1] + (P[i + 1][1] - P[i][1]) * f - 0.03 * durch,
          ];
        },
        { uv: [1.8, 1.62] }
      );
      for (const s of [-1, 1]) {
        const x = s * (b - r),
          V = [
            [yv, h - r],
            [yo, h - 0.05],
            [yh, 0.025],
            [yv, 0.025],
          ];
        K.netz(
          'al_tornetz',
          V.flatMap(([y, z]) => [x, y, z]),
          [0, 1, 3, 1, 2, 3],
          { uv: V.flat() }
        );
      }
      fussball(K, [0.42, 0.5, 0.11], 0.11);
    },
    // ---------------------------------------------------------------- the seesaw ----------------------------------------------------------------
    // a beam of larch, 2.60 m, on a steel axle between two posts; seats, bows to hold on to, half a tyre in the ground under each end
    alwippe: K => {
      const n = rad(14),
        z0 = 0.52,
        auf = [-sin(n), 0, cos(n)],
        // along the beam, across it, above its middle
        ort = (s, y, h) => [s * cos(n) + h * auf[0], y, z0 + s * sin(n) + h * auf[2]];
      for (const s of [-1, 1]) {
        K.stab('laerche', [0, s * 0.125, 0], [0, s * 0.125, 0.63], 0.09, 0.07, { u: [1, 0, 0], r: 0.008 });
        K.stab('laerche', [-0.34, s * 0.125, 0.035], [0.34, s * 0.125, 0.035], 0.07, 0.07, { u: [0, 0, 1], r: 0.008 });
        for (const x of [-1, 1])
          K.stab('laerche', [x * 0.28, s * 0.125, 0.06], [x * 0.03, s * 0.125, 0.36], 0.05, 0.05, {
            u: [0, 1, 0],
            r: 0.006,
          });
        K.rund('al_dunkel', [0, s * 0.158, z0], [0, s * 0.176, z0], 0.024, { seg: 10 });
      }
      K.rund('al_dunkel', [0, -0.17, z0], [0, 0.17, z0], 0.012, { seg: 8 });
      K.stab('laerche', ort(-1.3, 0, 0), ort(1.3, 0, 0), 0.13, 0.1, { u: auf, r: 0.012 });
      for (const s of [-1, 1]) {
        K.stab(s > 0 ? 'al_rot' : 'al_blau', ort(s * 0.98, 0, 0.065), ort(s * 1.28, 0, 0.065), 0.27, 0.03, {
          u: auf,
          r: 0.012,
        });
        K.rohr(
          'al_dunkel',
          [
            ort(s * 0.84, -0.13, 0.05),
            ort(s * 0.82, -0.13, 0.27),
            ort(s * 0.815, -0.09, 0.31),
            ort(s * 0.815, 0.09, 0.31),
            ort(s * 0.82, 0.13, 0.27),
            ort(s * 0.84, 0.13, 0.05),
          ],
          0.013,
          { straff: true, seg: 22, rad: 7 }
        );
        K.rund('al_dunkel', ort(s * 0.84, -0.145, 0.055), ort(s * 0.84, 0.145, 0.055), 0.012, { seg: 6 });
        const x = s * 1.16,
          R = s > 0 ? 0.17 : 0.15;
        K.tuch(
          'gummi',
          15,
          7,
          (u, v) => {
            const a = u * PI,
              q = (v - 0.5) * PI * 1.25,
              r = R - 0.055 + cos(q) * 0.055;
            return [x + cos(a) * r, sin(q) * 0.085, max(0, sin(a) * r)];
          },
          { uv: [1, 0.2] }
        );
      }
    },
    // ---------------------------------------------------------------- table tennis ----------------------------------------------------------------
    // the table as the rules have it: 2.74 × 1.525 m, 76 cm high, the net 15 cm; two bats and a ball lie ready
    altischtennis: K => {
      const L = 1.37,
        B = 0.7625,
        z = 0.76;
      for (const s of [-1, 1]) {
        K.box('al_platte', min(s * 0.004, s * L), max(s * 0.004, s * L), -B, B, z - 0.022, z, { r: 0.004 });
        // the steel edge, the white lines
        for (const y of [-B, B - 0.02])
          K.box('al_weiss', min(s * 0.004, s * L), max(s * 0.004, s * L), y, y + 0.02, z - 0.0005, z + 0.0012);
        K.box('al_weiss', s > 0 ? L - 0.02 : -L, s > 0 ? L : -L + 0.02, -B, B, z - 0.0005, z + 0.0013);
        K.box('al_weiss', min(s * 0.004, s * L), max(s * 0.004, s * L), -0.003, 0.003, z - 0.0005, z + 0.0012);
        for (const y of [-B + 0.05, B - 0.05])
          K.box(
            'al_dunkel',
            min(s * 0.05, s * (L - 0.04)),
            max(s * 0.05, s * (L - 0.04)),
            y - 0.015,
            y + 0.015,
            z - 0.062,
            z - 0.022
          );
        // the undercarriage: a leg frame near the net on rollers, one near the end
        for (const y of [-0.56, 0.56]) {
          K.stab('al_dunkel', [s * 0.3, y, 0.09], [s * 0.3, y, z - 0.05], 0.034, 0.034);
          K.stab('al_dunkel', [s * 1.02, y, 0.012], [s * 1.02, y, z - 0.05], 0.03, 0.03);
          K.rund('gummi', [s * 0.3, y - 0.014, 0.05], [s * 0.3, y + 0.014, 0.05], 0.05, { seg: 14 });
          K.rund('al_dunkel', [s * 1.02, y, 0], [s * 1.02, y, 0.02], 0.026, { seg: 8 });
        }
        for (const [x, q] of [
          [0.3, 0.16],
          [1.02, 0.14],
          [0.3, z - 0.07],
          [1.02, z - 0.07],
        ])
          K.stab('al_dunkel', [s * x, -0.56, q], [s * x, 0.56, q], 0.026, 0.026);
        K.stab('al_dunkel', [s * 0.3, 0.56, 0.3], [s * 1.02, 0.56, z - 0.08], 0.018, 0.018);
        K.stab('al_dunkel', [s * 0.3, -0.56, 0.3], [s * 1.02, -0.56, z - 0.08], 0.018, 0.018);
      }
      // the net on its two clamps
      const yn = B + 0.15;
      for (const s of [-1, 1]) {
        K.rund('al_dunkel', [0, s * yn, z - 0.02], [0, s * yn, z + 0.155], 0.009, { seg: 7 });
        K.box('al_dunkel', -0.02, 0.02, min(s * (B - 0.03), s * yn), max(s * (B - 0.03), s * yn), z - 0.04, z - 0.022);
      }
      K.tuch('al_netz', 5, 2, (u, v) => [0, (u - 0.5) * 2 * yn, z + 0.004 + v * 0.14], { uv: [2 * yn, 0.15] });
      K.box('al_weiss', -0.004, 0.004, -yn, yn, z + 0.14, z + 0.154);
      // two bats, one with its red side up, one with its black, and the ball
      const schlaeger = (x, y, a, m) => {
        const q = [cos(a), sin(a)];
        K.dreh(
          m,
          [x, y, z + 0.002],
          [
            [0.075, 0],
            [0.076, 0.012],
            [0, 0.0122],
          ],
          { seg: 18 }
        );
        K.stab(
          'laerche',
          [x + q[0] * 0.06, y + q[1] * 0.06, z + 0.012],
          [x + q[0] * 0.17, y + q[1] * 0.17, z + 0.012],
          0.022,
          0.028,
          { r: 0.006 }
        );
      };
      schlaeger(0.95, 0.3, -0.5, 'al_rot');
      schlaeger(-0.85, -0.34, 2.5, 'al_schwarz');
      K.kugel('al_weiss', [0.76, 0.12, z + 0.02], 0.02, { seg: [9, 7] });
    },
    // ---------------------------------------------------------------- the basketball stand ----------------------------------------------------------------
    // the ring at 2.60 m: for children who grow; a tank full of water as its foot
    albasket: K => {
      const zr = 2.6,
        yb = 0.05;
      K.netz(
        'al_dunkel',
        [
          -0.42, -0.62, 0, 0.42, -0.62, 0, 0.42, 0.0, 0, -0.42, 0.0, 0, -0.36, -0.58, 0.16, 0.36, -0.58, 0.16, 0.3,
          -0.05, 0.1, -0.3, -0.05, 0.1,
        ],
        [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7],
        { flach: true }
      );
      K.rund('al_schwarz', [0.22, -0.52, 0.16], [0.22, -0.52, 0.185], 0.035, { seg: 10 });
      for (const s of [-1, 1]) K.rund('gummi', [s * 0.2, 0.02, 0.04], [s * 0.25, 0.02, 0.04], 0.04, { seg: 12 });
      K.rund('al_dunkel', [0, -0.3, 0.12], [0, -0.3, 1.35], 0.038, { seg: 10 });
      K.rund('al_dunkel', [0, -0.3, 1.3], [0, -0.3, zr + 0.22], 0.032, { seg: 10 });
      for (const s of [-1, 1]) {
        K.stab('al_dunkel', [s * 0.24, -0.02, 0.08], [s * 0.03, -0.3, 0.72], 0.022, 0.022);
        K.stab('al_dunkel', [s * 0.03, -0.3, zr + 0.17], [s * 0.1, yb - 0.02, zr + 0.3], 0.022, 0.022);
        K.stab('al_dunkel', [s * 0.03, -0.3, zr - 0.1], [s * 0.1, yb - 0.02, zr + 0.04], 0.022, 0.022);
      }
      // the board with its painted square, the ring, the net of cords
      const u = zr - 0.08,
        o = u + 0.6;
      K.box('al_weiss', -0.45, 0.45, yb, yb + 0.025, u, o, { r: 0.006 });
      const strich = (x0, x1, z0, z1, m) => K.box(m, x0, x1, yb + 0.024, yb + 0.0275, z0, z1);
      for (const s of [-1, 1]) {
        strich(s > 0 ? 0.425 : -0.45, s > 0 ? 0.45 : -0.425, u, o, 'al_blau');
        strich(s > 0 ? 0.155 : -0.18, s > 0 ? 0.18 : -0.155, zr + 0.06, zr + 0.34, 'al_rot');
      }
      strich(-0.45, 0.45, o - 0.025, o, 'al_blau');
      strich(-0.45, 0.45, u, u + 0.025, 'al_blau');
      strich(-0.18, 0.18, zr + 0.315, zr + 0.34, 'al_rot');
      strich(-0.18, 0.18, zr + 0.06, zr + 0.085, 'al_rot');
      const c = [0, yb + 0.29, zr];
      K.ring('al_orange', c, 0.225, 0.009, 'z', { seg: 24, rad: 6 });
      K.box('al_orange', -0.06, 0.06, yb + 0.025, yb + 0.075, zr - 0.03, zr + 0.01);
      const nk = 10,
        S = [
          [0.222, -0.012],
          [0.185, -0.13],
          [0.15, -0.25],
          [0.142, -0.38],
        ];
      for (let k = 0; k < S.length - 1; k++)
        for (let i = 0; i < nk; i++)
          for (const d of [-0.5, 0.5]) {
            const a = ((i + (k % 2) * 0.5) / nk) * TAU,
              e = a + (d / nk) * TAU;
            K.rund('al_weiss', um(a, S[k][0], zr + S[k][1], c), um(e, S[k + 1][0], zr + S[k + 1][1], c), 0.0032, {
              seg: 3,
              offen: true,
            });
          }
    },
    // ---------------------------------------------------------------- the climbing dome ----------------------------------------------------------------
    // half a ball of triangles, 2.50 m across: the edges of an icosahedron, each cut in two
    alkuppel: K => {
      const R0 = 1.23,
        G = [[0, 0, 1]],
        q = 1 / Math.sqrt(5);
      for (const [z, d] of [
        [q, 0],
        [-q, 36],
      ])
        for (let i = 0; i < 5; i++) G.push([cos(rad(i * 72 + d)) * 2 * q, sin(rad(i * 72 + d)) * 2 * q, z]);
      G.push([0, 0, -1]);
      const nah = (a, b) => abs(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 1.0515) < 0.02,
        E = [],
        T = [];
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (nah(G[i], G[j])) E.push([i, j]);
      for (let i = 0; i < 12; i++)
        for (let j = i + 1; j < 12; j++)
          for (let k = j + 1; k < 12; k++) if (nah(G[i], G[j]) && nah(G[j], G[k]) && nah(G[i], G[k])) T.push([i, j, k]);
      const P = G.slice(),
        M = new Map(),
        mitte = (a, b) => {
          const s = min(a, b) + '-' + max(a, b);
          if (!M.has(s)) {
            const m = G[a].map((v, k) => v + G[b][k]),
              l = hypot(...m);
            M.set(s, P.push(m.map(v => v / l)) - 1);
          }
          return M.get(s);
        },
        S = new Map(),
        strebe = (a, b) => S.set(min(a, b) + '-' + max(a, b), [a, b]);
      for (const [a, b] of E) {
        const m = mitte(a, b);
        strebe(a, m);
        strebe(m, b);
      }
      for (const [a, b, c] of T) {
        strebe(mitte(a, b), mitte(b, c));
        strebe(mitte(b, c), mitte(a, c));
        strebe(mitte(a, c), mitte(a, b));
      }
      const o = p => [p[0] * R0, p[1] * R0, max(0, p[2]) * R0 + 0.035],
        da = p => p[2] > -0.01;
      for (const [a, b] of S.values())
        if (da(P[a]) && da(P[b]))
          K.rund(P[a][2] < 0.02 && P[b][2] < 0.02 ? 'al_blau' : 'al_tuerkis', o(P[a]), o(P[b]), 0.0165, {
            seg: 7,
            offen: true,
          });
      for (const p of P) if (da(p)) K.kugel(p[2] < 0.02 ? 'al_blau' : 'al_gelb', o(p), 0.036, { seg: [8, 6] });
    },
  };
  return { BAU, kurve, rinne, brettwand, um };
})();
