// ===================== natur-aussen: the pictures the new things wear, drawn in the page when first used (GGBILDER) =====================
// Each: (q, c, rnd) → [repeat across, repeat up] in pictures per metre (q the canvas' context, c the canvas – set its size –, rnd a stream of random
// numbers). At most 1024 px, nothing loaded. gg_dinge.js bild() asks here first.
import { GGHILF } from './gg_dinge_hilf.js';
export const GGBILDER = (() => {
  const TAU = Math.PI * 2;
  // ---------------------------------------------------------------- leaves and blossoms ----------------------------------------------------------------
  // Two sheets of 4 × 4 pictures of 128 px on a clear ground (GGHILF.LAUB, GGHILF.BLUETE name the cells): sprays of leaves and flowers as they grow, each
  // leaf with its light and its shaded half, midrib and veins. The things wear them as small cards (K.karte), cut out by their alpha.
  const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;
  // one leaf: its foot at (x, y), pointing to the angle a (0: up, clockwise), l long, b wide; F: [hue, saturation, lightness];
  // o.p: where it is widest (small: near its foot), o.zahn: teeth, o.kerbe: lobes, o.rippen: side veins
  function blatt(q, x, y, l, a, b, F, o = {}) {
    const n = o.zahn ? o.zahn * 2 : 14,
      p = o.p ?? 0.72,
      e = o.e ?? 0.9,
      kr = (o.krumm ?? 0) * l,
      W = t =>
        (b / 2) *
        Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, p))), e) *
        (o.kerbe ? 1 - o.kerbe * (0.5 + 0.5 * Math.cos(t * TAU * (o.lappen ?? 3))) : 1),
      M = t => kr * Math.sin(t * Math.PI * 0.5) * t;
    q.save();
    q.translate(x, y);
    q.rotate(a);
    // the outline of one half, g times as wide and long
    const halb = (s, g = 1) => {
      q.beginPath();
      q.moveTo(0, (g - 1) * l * 0.5);
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          z = o.zahn && i % 2 && i < n ? 1.16 : 1;
        q.lineTo(M(t) + s * W(t) * z * g, -t * l * g - (z > 1 ? l * 0.02 : 0) + (g - 1) * l * 0.5);
      }
      for (let i = n - 1; i >= 0; i--) q.lineTo(M(i / n), (-i / n) * l * g + (g - 1) * l * 0.5);
      q.closePath();
    };
    // its shade on the leaves below it (too faint to count where nothing is painted yet: the cards are cut at a third)
    if (l > 12)
      for (const g of [1.16, 1.07])
        for (const s of [-1, 1]) {
          halb(s, g);
          q.fillStyle = hsl(F[0] + 14, 45, 5, 0.12);
          q.fill();
        }
    for (const s of [-1, 1]) {
      halb(s);
      // the half towards the light (upper left) and the one away from it; each rises from the midrib and falls to its edge, the tip a little paler
      const hell = s * Math.cos(a) - Math.sin(a) * 0.4 < 0,
        k = hell ? 1.13 : 0.86,
        g = q.createLinearGradient(0, -l * 0.42, (s * b) / 2, -l * 0.6);
      g.addColorStop(0, hsl(F[0] + 2, F[1], F[2] * k * 0.88));
      g.addColorStop(0.45, hsl(F[0] - (hell ? 3 : 0), F[1], F[2] * k * 1.08));
      g.addColorStop(1, hsl(F[0] - 2, F[1] * 0.94, F[2] * k * 0.92));
      q.fillStyle = g;
      q.fill();
    }
    q.lineCap = 'round';
    const v = o.rippen ?? 4;
    // side veins: a fine dark furrow, a finer light line beside it
    if (v)
      for (const [f, d, w] of [
        [hsl(F[0] + 8, F[1], F[2] * 0.6, 0.4), 0, 0.034],
        [hsl(F[0] - 8, F[1] * 0.8, Math.min(76, F[2] * 1.45), 0.34), -0.011, 0.02],
      ]) {
        q.strokeStyle = f;
        q.lineWidth = Math.max(0.35, b * w);
        q.beginPath();
        for (let i = 1; i <= v; i++) {
          const t = (i - 0.35) / (v + 0.6),
            u = Math.min(0.97, t + 0.2);
          for (const s of [-1, 1]) {
            q.moveTo(M(t), (-t + d) * l);
            q.quadraticCurveTo(M(t) + s * W(t) * 0.5, (-t - 0.07 + d) * l, M(u) + s * W(u) * 0.9, (-u + d) * l);
          }
        }
        q.stroke();
      }
    q.strokeStyle = hsl(F[0] - 10, F[1] * 0.72, Math.min(80, F[2] * 1.5), 0.62);
    q.lineWidth = Math.max(0.5, b * 0.036);
    q.beginPath();
    q.moveTo(0, 0);
    for (let i = 1; i <= 5; i++) q.lineTo(M(i / 5.3), (-i / 5.3) * l);
    q.stroke();
    q.restore();
  }
  const strich = (q, x0, y0, x1, y1, w, c, kx = 0) => {
    q.strokeStyle = c;
    q.lineWidth = w;
    q.lineCap = 'round';
    q.beginPath();
    q.moveTo(x0, y0);
    q.quadraticCurveTo((x0 + x1) / 2 + kx, (y0 + y1) / 2, x1, y1);
    q.stroke();
  };
  // a round spray: n leaves from the outside to the middle, the deep ones dark, those on top light
  function buschel(q, rnd, n, l0, l1, b, F, o = {}) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        a = i * 2.39996 + rnd() * 0.5,
        l = l0 + (l1 - l0) * rnd(),
        r = Math.max(0, (o.r ?? 58) - l) * (1 - t * 0.92),
        L = F[2] * (0.62 + 0.62 * t + 0.14 * (rnd() - 0.5));
      if (o.stiel)
        strich(q, 64, 66, 64 + Math.sin(a) * r, 66 - Math.cos(a) * r, 1.3, hsl(F[0] - 6, F[1] * 0.8, F[2] * 0.8));
      blatt(
        q,
        64 + Math.sin(a) * r,
        64 - Math.cos(a) * r,
        l,
        a + (rnd() - 0.5) * 0.9,
        l * b * (0.85 + rnd() * 0.3),
        [F[0] + (rnd() - 0.5) * 14, F[1] * (0.85 + rnd() * 0.3), L],
        Object.assign({ krumm: (rnd() - 0.5) * 0.3 }, o)
      );
    }
  }
  // a shoot from (x0, y0) along a bending line, leaves left and right, smaller towards its tip
  function trieb(q, rnd, x0, y0, x1, y1, bieg, n, l, b, F, o = {}) {
    const P = t => [x0 + (x1 - x0) * t + bieg * Math.sin(t * Math.PI), y0 + (y1 - y0) * t],
      a0 = Math.atan2(x1 - x0, -(y1 - y0));
    q.strokeStyle = o.holz || hsl(F[0] - 12, F[1] * 0.7, F[2] * 0.9);
    q.lineWidth = o.dick ?? 1.8;
    q.lineCap = 'round';
    q.beginPath();
    for (let i = 0; i <= 10; i++) q[i ? 'lineTo' : 'moveTo'](...P(i / 10));
    q.stroke();
    for (let i = 0; i < n; i++) {
      const t = (o.ab ?? 0.1) + ((0.98 - (o.ab ?? 0.1)) * i) / (n - 1),
        s = i % 2 ? 1 : -1,
        g = l * (1 - (o.klein ?? 0.45) * t) * (0.85 + rnd() * 0.3),
        w = i === n - 1 ? a0 : a0 + s * (o.w ?? 0.95) * (0.8 + rnd() * 0.4);
      blatt(q, ...P(t), g, w, g * b, [F[0] + (rnd() - 0.5) * 12, F[1], F[2] * (0.8 + 0.35 * rnd() + 0.15 * t)], o);
    }
  }
  // the cells of a sheet, each drawn round its own middle
  function bogen(q, c, rnd, ZELLEN, MAL) {
    // (twice as fine where the machine is not a slow one: a leaf of 10 cm has 70 px then)
    const w = typeof window !== 'undefined' && window.GAME,
      g = w && w.RENDER && w.RENDER.tier === 'schnell' ? 1 : 2;
    c.width = c.height = 512 * g;
    q.scale(g, g);
    for (const [k, [x, y]] of Object.entries(ZELLEN)) {
      if (!MAL[k]) continue;
      q.save();
      q.translate(x * 128, y * 128);
      // nothing of a spray reaches over into its neighbour's cell
      q.beginPath();
      q.rect(0.5, 0, 127, 128);
      q.clip();
      MAL[k](q, rnd);
      q.restore();
    }
    return [1, 1];
  }
  const GRUEN = [98, 38, 31];
  const LAUB = {
    busch: (q, R) => buschel(q, R, 30, 24, 34, 0.56, GRUEN, { zahn: 0 }),
    // broad toothed leaves over each other like shingles, their tips hanging to the lower edge, the upper ones on top
    gross: (q, R) => {
      for (const [y, m, w, k] of [
        [66, 3, 58, 0.78],
        [46, 4, 82, 0.9],
        [25, 4, 84, 1],
        [7, 3, 56, 1.08],
      ])
        for (let i = 0; i < m; i++) {
          const x = 64 + ((i - (m - 1) / 2) * w) / (m - 1) + (R() - 0.5) * 9,
            a = Math.PI - ((x - 64) / 64) * 0.95 + (R() - 0.5) * 0.4,
            l = (46 + R() * 9) * (0.94 + 0.1 * k);
          blatt(q, x, y + R() * 8, l, a, l * (0.6 + R() * 0.1), [101 + R() * 9, 38 + R() * 6, 28 * k + R() * 6], {
            zahn: 9,
            rippen: 6,
            p: 0.7,
            krumm: (R() - 0.5) * 0.24,
          });
        }
    },
    fein: (q, R) => buschel(q, R, 95, 9, 15, 0.5, [96, 36, 32], { rippen: 0, r: 60 }),
    silber: (q, R) => {
      for (let i = 0; i < 46; i++) {
        const a = (R() - 0.5) * 2.5,
          l = 44 + R() * 60 * Math.cos(a * 0.8);
        blatt(
          q,
          64 + (R() - 0.5) * 22,
          124 - R() * 10,
          l,
          a * 0.75,
          6.5 + R() * 3,
          [92 + R() * 26, 13 + R() * 9, 38 + i * 0.5 + R() * 9],
          { rippen: 0, p: 0.85, krumm: a * 0.22 }
        );
      }
    },
    ranke: (q, R) => {
      trieb(q, R, 60, 3, 72, 122, 12, 21, 21, 0.62, GRUEN, { w: 1.05 });
      trieb(q, R, 56, 3, 36, 84, -10, 13, 18, 0.6, [94, 38, 34], { w: 1.05 });
      trieb(q, R, 68, 3, 98, 92, 8, 14, 18, 0.6, [102, 36, 28], { w: 1.05 });
    },
    bohne: (q, R) => {
      strich(q, 64, 126, 64, 66, 2.6, hsl(88, 34, 38), 3);
      const F = [100, 42, 31];
      blatt(q, 62, 78, 62, -1.22, 48, [F[0] + 4, F[1], F[2] * 0.86], { p: 0.62, rippen: 6 });
      blatt(q, 66, 78, 62, 1.22, 48, [F[0], F[1], F[2] * 0.95], { p: 0.62, rippen: 6 });
      blatt(q, 64, 70, 66, 0.05, 52, [F[0] - 3, F[1], F[2] * 1.12], { p: 0.64, rippen: 6 });
      void R;
    },
    tomate: (q, R) => {
      strich(q, 64, 126, 66, 24, 2.4, hsl(86, 30, 36), -5);
      for (const [y, l, w] of [
        [104, 38, 1.25],
        [80, 46, 1.12],
        [56, 40, 0.98],
        [36, 28, 0.8],
      ])
        for (const s of [-1, 1])
          blatt(q, 64, y + R() * 5, l, s * (w + R() * 0.12), l * 0.56, [104 + R() * 8, 36, 27 + R() * 8], {
            zahn: 5,
            kerbe: 0.3,
            lappen: 2.6,
            rippen: 4,
          });
      blatt(q, 66, 34, 34, 0.08, 23, [100, 38, 36], { zahn: 6, rippen: 4 });
      for (let i = 0; i < 6; i++)
        blatt(q, 65, 94 - i * 11, 11, (i % 2 ? 1 : -1) * 1.3, 7, [100, 36, 38], { rippen: 0 });
    },
    erdbeere: (q, R) => {
      strich(q, 64, 126, 64, 72, 2.2, hsl(80, 34, 42), -2);
      for (const [a, l] of [
        [-1.2, 54],
        [1.2, 54],
        [0, 60],
      ])
        blatt(q, 64, 74, l, a, l * 0.84, [104 + R() * 4, 42, a ? 28 : 34], { zahn: 9, p: 0.92, e: 0.62, rippen: 6 });
    },
    halme: (q, R) => {
      for (let i = 0; i < 58; i++) {
        const x = 64 + (R() - 0.5) * 26,
          n = (R() - 0.5) * 1.0,
          l = 74 + R() * 46;
        q.strokeStyle = hsl(92 + R() * 18, 36 + R() * 12, 22 + i * 0.3 + R() * 10);
        q.lineWidth = 2.2 + R() * 1.5;
        q.lineCap = 'round';
        q.beginPath();
        q.moveTo(x, 126);
        q.quadraticCurveTo(x + n * 14, 126 - l * 0.6, x + n * 56, Math.max(5, 126 - l));
        q.stroke();
      }
    },
    rosmarin: (q, R) => {
      for (const [x, y, b] of [
        [64, 6, 4],
        [40, 26, -8],
        [90, 22, 9],
        [54, 40, -4],
        [77, 44, 6],
      ]) {
        q.strokeStyle = 'hsl(30,24%,34%)';
        const N = 30;
        trieb(q, R, 64 + (x - 64) * 0.18, 126, x, y, b, N, 14, 0.17, [112, 17, 34], {
          w: 0.75,
          rippen: 0,
          klein: 0.25,
          dick: 2,
          holz: 'hsl(32,22%,36%)',
        });
      }
    },
    petersilie: (q, R) => {
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.27 + (R() - 0.5) * 0.12,
          l = 50 + R() * 20 + 22 * Math.cos(a) * R(),
          x = 64 + Math.sin(a) * l,
          y = 122 - Math.cos(a) * l;
        strich(q, 64 + (i - 4) * 1.4, 126, x, y, 1.7, hsl(92, 38, 38), a * 6);
        for (let k = 0; k < 15; k++)
          blatt(
            q,
            x + (R() - 0.5) * 17,
            y + (R() - 0.5) * 17,
            13 + R() * 6,
            R() * TAU,
            11,
            [100 + R() * 10, 46, 21 + k * 1.25 + R() * 6],
            { zahn: 4, kerbe: 0.4, lappen: 2, rippen: 0 }
          );
      }
    },
    basilikum: (q, R) => buschel(q, R, 21, 27, 37, 0.7, [94, 50, 36], { p: 0.66, rippen: 4, krumm: 0.05, r: 60 }),
    // a spur of the pear: oval leaves with a fine tip, each on its own long stalk, air between them – the dark ones behind, the light ones in front
    birne: (q, R) => {
      strich(q, 64, 126, 63, 78, 4, 'hsl(28,22%,32%)', 4);
      for (const [i, [y, w, stiel, l]] of [
        [106, -1.8, 13, 35],
        [105, 1.78, 14, 35],
        [98, -1.28, 21, 36],
        [97, 1.24, 22, 36],
        [88, -0.8, 27, 36],
        [86, 0.76, 27, 37],
        [80, -0.3, 29, 37],
        [80, 0.26, 24, 36],
        [103, -1.42, 5, 29],
        [101, 1.5, 6, 29],
        [92, -0.62, 8, 30],
        [90, 0.7, 9, 30],
        [84, 0.02, 7, 31],
      ].entries()) {
        const a = w + (R() - 0.5) * 0.22,
          L = l * (0.92 + R() * 0.16),
          b = L * (0.54 + R() * 0.08),
          x = 64 + Math.sin(a) * stiel,
          h = y - Math.cos(a) * stiel;
        strich(q, 64, y + 3, x, h, 1.5, 'hsl(82,36%,42%)', Math.sin(a) * 2);
        blatt(q, x, h, L, a * 1.08, b, [98 + R() * 9, 44, 23 + (i > 7 ? 11 : 0) + i * 0.3 + R() * 5], {
          rippen: 5,
          p: 0.74,
          e: 0.86,
          krumm: i % 2 ? 0.07 : -0.07,
        });
      }
    },
    efeu: (q, R) => {
      const P = t => [64 + 16 * Math.sin(t * 5), 124 - t * 116];
      q.strokeStyle = 'hsl(36,26%,34%)';
      q.lineWidth = 2;
      q.beginPath();
      for (let i = 0; i <= 14; i++) q[i ? 'lineTo' : 'moveTo'](...P(i / 14));
      q.stroke();
      for (let i = 0; i < 11; i++) {
        const [x, y] = P(0.06 + i * 0.086),
          s = i % 2 ? 1 : -1,
          l = 36 - i * 1.3,
          F = [108 + R() * 8, 34, 24 + R() * 9];
        for (const [d, k] of [
          [-0.85, 0.7],
          [0.85, 0.7],
          [0, 1],
        ])
          blatt(q, x + s * 5, y, l * k, s * 1.1 + d, l * 0.56 * k, F, { p: 0.6, rippen: 2 });
      }
    },
    farn: (q, R) => {
      for (const [x1, y1, b] of [
        [64, 6, 7],
        [22, 36, -9],
        [108, 32, 10],
      ]) {
        const N = 23,
          P = t => [64 + (x1 - 64) * t + b * Math.sin(t * 3.14), 126 + (y1 - 126) * t],
          a0 = Math.atan2(x1 - 64, 126 - y1);
        strich(q, 64, 126, x1, y1, 1.6, 'hsl(78,30%,36%)', b);
        for (let i = 0; i < N; i++) {
          const t = 0.1 + (0.9 * i) / N,
            l = 24 * Math.sin(Math.PI * Math.pow(t, 0.62)) + 3;
          for (const s of [-1, 1])
            blatt(q, ...P(t), l, a0 + s * 1.12, l * 0.27, [96 + R() * 8, 44, 27 + R() * 9], {
              rippen: 0,
              kerbe: 0.35,
              lappen: 4,
            });
        }
      }
    },
    salat: (q, R) => {
      for (const [n, l, w, L] of [
        [9, 57, 1, 30],
        [8, 46, 0.95, 38],
        [6, 33, 0.9, 47],
        [4, 20, 0.9, 56],
      ])
        for (let i = 0; i < n; i++)
          blatt(
            q,
            64,
            64,
            l * (0.92 + R() * 0.1),
            (i / n) * TAU + l + R() * 0.3,
            l * w,
            [82 + R() * 6, 48, L + R() * 4],
            { p: 1.35, e: 0.6, zahn: 12, rippen: 5 }
          );
    },
  };
  // ---- blossoms ----
  // n petals round (x, y): r long, b wide; F their colour, K the colour at their foot
  function kranz(q, R, x, y, n, r, b, F, K, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = ((i + (o.ver ?? 0)) / n) * TAU + (R() - 0.5) * (o.wild ?? 0.12),
        l = r * (0.93 + R() * 0.12),
        L = F[2] + (R() - 0.5) * (o.ton ?? 7) - (Math.cos(a) < 0 ? 5 : 0);
      q.save();
      q.translate(x, y);
      q.rotate(a);
      const g = q.createLinearGradient(0, 0, 0, -l);
      g.addColorStop(0, hsl(...K));
      g.addColorStop(o.tief ?? 0.4, hsl(F[0], F[1], L));
      g.addColorStop(1, hsl(F[0], F[1], Math.min(97, L * (o.rand ?? 1.06))));
      q.fillStyle = g;
      q.beginPath();
      q.moveTo(0, 0);
      q.bezierCurveTo(-b * 0.75, -l * 0.35, -b * 0.62, -l * 0.98, o.kerbe ? -b * 0.14 : 0, -l);
      if (o.kerbe) q.quadraticCurveTo(0, -l * (1 - o.kerbe), b * 0.14, -l);
      q.bezierCurveTo(b * 0.62, -l * 0.98, b * 0.75, -l * 0.35, 0, 0);
      q.fill();
      q.strokeStyle = hsl(F[0], F[1] * 0.9, L * (o.ader ?? 0.72), 0.4);
      q.lineWidth = Math.max(0.5, b * 0.05);
      q.beginPath();
      for (const d of [-0.2, 0, 0.2]) {
        q.moveTo(0, -l * 0.12);
        q.quadraticCurveTo(d * b * 0.7, -l * 0.5, d * b * 1.1, -l * 0.9);
      }
      q.stroke();
      q.restore();
    }
  }
  const punkte = (q, R, x, y, r, n, F, d) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        k = r * Math.sqrt((i + 0.5) / n);
      q.fillStyle = hsl(F[0] + (R() - 0.5) * 10, F[1], F[2] * (0.72 + R() * 0.5));
      q.beginPath();
      q.arc(x + Math.cos(a) * k, y + Math.sin(a) * k, d, 0, TAU);
      q.fill();
    }
  };
  // a five-lobed funnel seen from the front: dark throat, veins running out, a paler rim
  function trichter(q, R, F, dunkel, stern) {
    const o = i => 57 * (0.9 + 0.1 * Math.cos(i * 5)) * (1 + 0.012 * Math.sin(i * 17)),
      g = q.createRadialGradient(64, 64, 4, 64, 64, 58);
    g.addColorStop(0, hsl(F[0] + 6, F[1], dunkel));
    g.addColorStop(0.32, hsl(F[0] + 3, F[1], F[2] * 0.82));
    g.addColorStop(0.75, hsl(...F));
    g.addColorStop(1, hsl(F[0], F[1] * 0.9, Math.min(97, F[2] * 1.13)));
    q.fillStyle = g;
    q.beginPath();
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * TAU;
      q[i ? 'lineTo' : 'moveTo'](64 + Math.sin(a) * o(a), 64 - Math.cos(a) * o(a));
    }
    q.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      if (stern)
        strich(
          q,
          64 + Math.sin(a) * 10,
          64 - Math.cos(a) * 10,
          64 + Math.sin(a) * 50,
          64 - Math.cos(a) * 50,
          9,
          hsl(F[0], 20, 95, 0.75)
        );
      for (const d of [-0.34, -0.17, 0, 0.17, 0.34])
        strich(
          q,
          64 + Math.sin(a) * 9,
          64 - Math.cos(a) * 9,
          64 + Math.sin(a + d) * 51,
          64 - Math.cos(a + d) * 51,
          0.9,
          hsl(F[0] + 5, F[1], F[2] * 0.6, 0.5)
        );
      // the fold between two lobes
      strich(
        q,
        64 + Math.sin(a + TAU / 10) * 14,
        64 - Math.cos(a + TAU / 10) * 14,
        64 + Math.sin(a + TAU / 10) * 46,
        64 - Math.cos(a + TAU / 10) * 46,
        2.6,
        hsl(F[0] + 4, F[1], F[2] * 0.66, 0.38)
      );
    }
    punkte(q, R, 64, 64, 5, 9, [66, 45, 62], 2);
  }
  // a head of many small flowers of n petals within the radius r
  function dolde(q, R, N, r, n, g, F, streu, mitte) {
    for (let i = 0; i < N; i++) {
      const t = i / N,
        a = i * 2.39996,
        k = (r - g) * Math.sqrt(1 - t * 0.98),
        h = F[0] + (R() - 0.5) * streu,
        L = F[2] * (0.68 + 0.42 * t + (R() - 0.5) * 0.12) * (1 - 0.13 * Math.sin(a));
      kranz(
        q,
        R,
        64 + Math.cos(a) * k,
        64 + Math.sin(a) * k,
        n,
        g,
        g * 0.86,
        [h, F[1], Math.min(92, L)],
        [h + 8, F[1] * 0.8, Math.min(90, L * 0.8)],
        { ver: R(), wild: 0.2, ton: 3, ader: 0.8 }
      );
      q.fillStyle = mitte;
      q.beginPath();
      q.arc(64 + Math.cos(a) * k, 64 + Math.sin(a) * k, g * 0.13, 0, TAU);
      q.fill();
    }
  }
  const BLUETE = {
    petunie: (q, R) => trichter(q, R, [318, 62, 50], 22),
    petunieweiss: (q, R) => trichter(q, R, [282, 26, 90], 52),
    petuniestern: (q, R) => trichter(q, R, [276, 48, 42], 20, true),
    margerite: (q, R) => {
      kranz(q, R, 64, 64, 15, 58, 12.5, [48, 16, 86], [60, 16, 70], { ver: 0.5 });
      kranz(q, R, 64, 64, 14, 55, 12.5, [48, 18, 95], [60, 18, 80], {});
      punkte(q, R, 64, 64, 16, 90, [44, 86, 50], 1.9);
    },
    studentenblume: (q, R) => {
      for (const [n, r, b, L, v] of [
        [12, 57, 27, 40, 0],
        [11, 47, 25, 45, 0.4],
        [9, 36, 21, 50, 0.1],
        [7, 25, 16, 54, 0.6],
        [5, 14, 11, 58, 0.3],
      ])
        kranz(q, R, 64, 64, n, r, b, [29, 90, L], [20, 88, L * 0.62], { ver: v, wild: 0.3, kerbe: 0.12, rand: 1.18 });
    },
    lobelie: (q, R) => {
      for (const [x, y, g] of [
        [30, 34, 25],
        [88, 26, 24],
        [62, 62, 27],
        [28, 92, 24],
        [98, 82, 26],
        [66, 104, 21],
        [104, 52, 18],
      ]) {
        kranz(q, R, x, y, 3, g, g * 0.82, [232, 62, 50], [225, 60, 78], { ver: 1, wild: 0.16 });
        kranz(q, R, x, y, 2, g * 0.72, g * 0.42, [234, 60, 42], [228, 60, 60], { ver: 0.25, wild: 0.3 });
        q.fillStyle = 'hsl(220,40%,94%)';
        q.beginPath();
        q.arc(x, y + g * 0.1, g * 0.14, 0, TAU);
        q.fill();
      }
    },
    hortensie: (q, R) => dolde(q, R, 74, 62, 4, 15.5, [221, 46, 66], 26, 'hsl(214,42%,46%)'),
    hortensierosa: (q, R) => dolde(q, R, 74, 62, 4, 15.5, [298, 34, 70], 34, 'hsl(292,30%,48%)'),
    lavendel: (q, R) => {
      for (const [x0, x1, y1] of [
        [60, 34, 16],
        [64, 66, 4],
        [68, 98, 20],
        [62, 50, 34],
      ]) {
        strich(q, x0, 127, x1, y1 + 30, 1.6, 'hsl(92,20%,44%)', (x1 - 64) * 0.25);
        for (let i = 0; i < 9; i++) {
          const y = y1 + 44 - i * 5 + (i < 2 ? -i * 1.5 + 5 : 0),
            g = i < 2 ? 5.5 : 7.5 - i * 0.35;
          for (const s of [-1, 1, 0])
            blatt(
              q,
              x1 + s * 1.5 + (x0 - x1) * 0.012 * (y - y1),
              y,
              g * 1.5,
              s * 0.8 + (x1 - x0) * 0.006,
              g,
              [262 + R() * 14, 34 + R() * 12, 46 + R() * 16 + (s ? 0 : 6)],
              { rippen: 0 }
            );
        }
      }
    },
    geranie: (q, R) => dolde(q, R, 24, 60, 5, 21, [358, 78, 47], 9, 'hsl(350,60%,28%)'),
    geranierosa: (q, R) => dolde(q, R, 24, 60, 5, 21, [340, 68, 66], 10, 'hsl(338,60%,42%)'),
    sonnenblume: (q, R) => {
      kranz(q, R, 64, 64, 17, 61, 15, [40, 92, 46], [28, 88, 34], { ver: 0.5 });
      kranz(q, R, 64, 64, 16, 57, 14, [46, 94, 53], [32, 90, 42], {});
      punkte(q, R, 64, 64, 25, 190, [26, 46, 22], 1.9);
      punkte(q, R, 64, 64, 9, 40, [54, 34, 32], 1.5);
    },
    schnittlauch: (q, R) => {
      for (let i = 0; i < 70; i++) {
        const t = i / 70,
          a = i * 2.39996,
          k = 34 * Math.sqrt(1 - t);
        blatt(
          q,
          64 + Math.cos(a) * k * 0.6,
          62 + Math.sin(a) * k * 0.6,
          31 - t * 9,
          a + Math.PI / 2,
          9,
          [292 + R() * 16, 34, 44 + t * 26 + R() * 8],
          { rippen: 0, p: 0.9 }
        );
      }
    },
    hornveilchen: (q, R) => {
      kranz(q, R, 64, 58, 2, 50, 47, [264, 56, 36], [262, 50, 26], { ver: 0.0, wild: 0.02, ton: 2 });
      q.save();
      for (const a of [-0.42, 0.42]) {
        q.save();
        q.translate(64, 62);
        q.rotate(a);
        kranz(q, R, 0, 0, 1, 53, 46, [264, 58, 40], [262, 50, 28], { wild: 0, ton: 0 });
        q.restore();
      }
      for (const a of [-1.75, 1.75, Math.PI]) {
        q.save();
        q.translate(64, 66);
        q.rotate(a);
        kranz(q, R, 0, 0, 1, a === Math.PI ? 50 : 47, a === Math.PI ? 56 : 44, [48, 88, 58], [44, 92, 50], {
          wild: 0,
          ton: 0,
        });
        for (const d of [-0.26, 0, 0.26])
          strich(q, 0, -7, Math.sin(d) * 26, -Math.cos(d) * 26, 1.8, 'hsl(270,60%,16%)');
        q.restore();
      }
      q.restore();
      punkte(q, R, 64, 65, 3.4, 5, [54, 80, 74], 2);
    },
    bohnenbluete: (q, R) => {
      strich(q, 64, 127, 66, 10, 2.2, 'hsl(88,34%,38%)', 6);
      for (let i = 0; i < 9; i++) {
        const y = 100 - i * 10.5,
          s = i % 2 ? 1 : -1,
          g = 25 - i * 1.4;
        blatt(q, 66 + s * 2, y, g, s * 0.95, g * 0.8, [8, 82, 45 + R() * 6], { rippen: 0, p: 1.1, e: 0.7 });
        blatt(q, 66 + s * 2, y + 1, g * 0.72, s * 1.5, g * 0.5, [12, 84, 55], { rippen: 0, p: 1.1 });
      }
    },
    seerose: (q, R) => {
      for (const [n, r, b, L, v] of [
        [10, 60, 23, 76, 0],
        [9, 50, 21, 83, 0.5],
        [8, 38, 17, 89, 0.2],
        [6, 26, 12, 93, 0.6],
      ])
        kranz(q, R, 64, 64, n, r, b, [338, 58, L], [334, 60, L * 0.78], { ver: v, ader: 0.88, rand: 1.03 });
      punkte(q, R, 64, 64, 11, 34, [47, 92, 56], 2.1);
    },
    kosmee: (q, R) => {
      kranz(q, R, 64, 64, 8, 58, 34, [322, 58, 62], [322, 66, 42], { kerbe: 0.07, wild: 0.08, tief: 0.55 });
      punkte(q, R, 64, 64, 11, 44, [46, 88, 48], 1.9);
    },
    mohn: (q, R) => {
      kranz(q, R, 64, 64, 2, 58, 78, [6, 84, 42], [4, 80, 14], { wild: 0.05, tief: 0.3 });
      kranz(q, R, 64, 64, 2, 55, 76, [8, 88, 50], [4, 80, 16], { ver: 0.5, wild: 0.05, tief: 0.3 });
      punkte(q, R, 64, 64, 14, 46, [270, 16, 13], 1.7);
      punkte(q, R, 64, 64, 6, 14, [88, 26, 48], 2.1);
    },
  };
  const groesse = (c, w, h = w) => {
    c.width = w;
    c.height = h;
  };
  // tiles: what runs over an edge comes in again on the other side
  function wieder(w, h, x, y, r, fn) {
    for (const dx of [-w, 0, w])
      for (const dy of [-h, 0, h])
        if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < h + r) fn(x + dx, y + dy);
  }
  // threads both ways on a clear ground (STOFF hauch): four meshes a picture, d thick (px of 32), mesh metres wide. White, the stuff gives the colour; the clear
  // ground is white too, or the threads would turn black where the picture is drawn small
  function faeden(q, c, mesh, d, knoten) {
    groesse(c, 128);
    q.clearRect(0, 0, 128, 128);
    q.fillStyle = 'rgba(255,255,255,0.008)';
    q.fillRect(0, 0, 128, 128);
    q.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      q.fillRect(i * 32 + 16 - d / 2, 0, d, 128);
      q.fillRect(0, i * 32 + 16 - d / 2, 128, d);
      if (knoten)
        for (let k = 0; k < 4; k++) {
          q.beginPath();
          q.arc(i * 32 + 16, k * 32 + 16, knoten, 0, TAU);
          q.fill();
        }
    }
    return [1 / (4 * mesh), 1 / (4 * mesh)];
  }
  return {
    laubbogen: (q, c, rnd) => bogen(q, c, rnd, GGHILF.LAUB, LAUB),
    netz: (q, c) => faeden(q, c, 0.03, 3),
    // v65-dinge: the plate of the sundial, north on top: the lines of the hours where the latitude of the garden puts them (gg_alltag_mehr.js), Roman figures at
    // the rim as on every old one, quarter lines between them
    sonnenuhr(q, c, rnd) {
      const A = window.GGALMEHR,
        N = 512,
        lat = A.breite(),
        fuss = 256 - (A.U.fuss / A.U.r) * 256,
        w0 = Math.PI / 180;
      groesse(c, N);
      q.fillStyle = '#b9995c';
      q.fillRect(0, 0, N, N);
      for (let i = 0; i < 900; i++) {
        q.fillStyle = rnd() < 0.5 ? 'rgba(255,236,190,0.05)' : 'rgba(70,60,40,0.07)';
        q.beginPath();
        q.arc(rnd() * N, rnd() * N, 2 + rnd() * 16, 0, TAU);
        q.fill();
      }
      const dunkel = '#3a2c16',
        ring = (r, b) => {
          q.strokeStyle = dunkel;
          q.lineWidth = b;
          q.beginPath();
          q.arc(256, 256, r, 0, TAU);
          q.stroke();
        };
      ring(247, 5);
      ring(196, 2.5);
      ring(178, 1.5);
      // from the foot of the gnomon in the direction a (degrees, clockwise from north) as far as the circle of radius R about the middle of the plate
      const bis = (a, R) => {
          const dx = Math.sin(a * w0),
            dy = -Math.cos(a * w0),
            oy = fuss - 256,
            b = oy * dy,
            t = -b + Math.sqrt(b * b - oy * oy + R * R);
          return [256 + dx * t, fuss + dy * t];
        },
        strich = (a, R0, R1, b) => {
          const p = bis(a, R0),
            r = bis(a, R1);
          q.strokeStyle = dunkel;
          q.lineWidth = b;
          q.beginPath();
          q.moveTo(p[0], p[1]);
          q.lineTo(r[0], r[1]);
          q.stroke();
        },
        ROEM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      for (let v = -32; v <= 32; v++) {
        const h = v / 4,
          a = A.stundenlinie(lat, h);
        if (v % 4) {
          strich(a, 178, v % 2 ? 187 : 196, 1.5);
          continue;
        }
        strich(a, 100, 196, 3);
        const p = bis(a, 221);
        q.save();
        q.translate(p[0], p[1]);
        q.rotate(Math.atan2(p[0] - 256, 256 - p[1]));
        q.fillStyle = dunkel;
        // (the evening hours crowd together on the south side)
        q.font = `700 ${Math.abs(h) > 6 ? 24 : 30}px Georgia, "Times New Roman", serif`;
        q.fillText(ROEM[(h + 12) % 12], 0, 1);
        q.restore();
      }
      // a star in the south, where no hour falls
      q.fillStyle = dunkel;
      q.beginPath();
      for (let i = 0; i < 16; i++) {
        const r = i % 2 ? 8 : i % 4 ? 20 : 30,
          a = (i / 16) * TAU;
        q[i ? 'lineTo' : 'moveTo'](256 + Math.sin(a) * r, 440 - Math.cos(a) * r);
      }
      q.fill();
      return [1, 1];
    },
    // … and what a child drew on the blackboard this morning
    tafel(q, c, rnd) {
      groesse(c, 512);
      q.fillStyle = '#26332d';
      q.fillRect(0, 0, 512, 512);
      // wiped with a wet sponge many times
      for (let i = 0; i < 70; i++) {
        q.strokeStyle = `rgba(214,224,214,${(0.012 + 0.022 * rnd()).toFixed(3)})`;
        q.lineWidth = 18 + rnd() * 46;
        const x = rnd() * 512,
          y = rnd() * 512;
        q.beginPath();
        q.moveTo(x - 120, y);
        q.quadraticCurveTo(x, y - 40 + rnd() * 80, x + 120 * rnd(), y + 40 - rnd() * 60);
        q.stroke();
      }
      // a line of chalk: thin strokes side by side that do not quite meet (the board is wider than high: x is drawn narrower, 0 … 660)
      const kreide = (P, f, b = 7) => {
          for (let k = 0; k < 7; k++) {
            q.strokeStyle = f;
            q.globalAlpha = 0.34;
            q.lineWidth = b * (0.25 + 0.35 * rnd());
            q.setLineDash([9 + rnd() * 26, 1 + rnd() * 2.5]);
            const dx = (rnd() - 0.5) * b * 0.8,
              dy = (rnd() - 0.5) * b * 0.8;
            q.beginPath();
            P.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x * 0.76 + 5 + dx, y + dy));
            q.stroke();
          }
          q.globalAlpha = 1;
          q.setLineDash([]);
        },
        kreis = (x, y, r, n = 18) =>
          Array.from({ length: n + 2 }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r]),
        W = '#f3f3ec',
        G = '#f0cf5e',
        R = '#e59a9f',
        B = '#9cc3e4',
        L = '#a8d08a';
      // the sun in its corner, laughing
      kreide(kreis(560, 92, 46), G, 9);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU,
          [x, y] = [Math.cos(a), Math.sin(a)];
        kreide(
          [
            [560 + x * 60, 92 + y * 60],
            [560 + x * 86, 92 + y * 86],
          ],
          G
        );
      }
      // a house with smoke, two people and a dog, grass and flowers: [colour, breadth, x, y, x, y …]
      for (const [f, b, ...Q] of [
        [G, 5, 540, 104, 552, 114, 568, 114, 580, 104],
        [W, 8, 70, 420, 70, 250, 250, 250, 250, 420, 70, 420],
        [R, 9, 52, 256, 160, 158, 268, 256],
        [G, 7, 140, 420, 140, 330, 186, 330, 186, 420],
        [B, 6, 92, 280, 124, 280, 124, 312, 92, 312, 92, 280],
        [B, 6, 204, 280, 234, 280, 234, 312, 204, 312, 204, 280],
        [W, 6, 214, 204, 214, 160, 236, 160, 236, 224],
        [W, 5, 226, 148, 240, 132, 224, 116, 242, 98, 228, 80],
        [W, 6, 476, 424, 476, 396, 530, 396, 530, 424],
        [W, 6, 530, 396, 548, 376, 562, 386, 544, 398],
        [W, 5, 476, 396, 462, 380],
        [L, 9, 14, 434, 160, 428, 330, 436, 480, 430, 644, 436],
      ]) {
        const P = [];
        for (let i = 0; i < Q.length; i += 2) P.push([Q[i], Q[i + 1]]);
        kreide(P, f, b);
      }
      for (const [x, y, h, f] of [
        [352, 424, 120, B],
        [424, 424, 84, R],
      ]) {
        kreide(kreis(x, y - h, h * 0.2), f, 6);
        kreide([[x, y - h * 0.8], [x, y - h * 0.34]], f, 6); // prettier-ignore
        kreide([[x - h * 0.22, y], [x, y - h * 0.34], [x + h * 0.22, y]], f, 6); // prettier-ignore
        kreide([[x - h * 0.3, y - h * 0.48], [x, y - h * 0.68], [x + h * 0.3, y - h * 0.48]], f, 6); // prettier-ignore
      }
      for (const [x, f] of [
        [24, R],
        [300, G],
        [606, R],
        [580, G],
      ]) {
        kreide([[x, 432], [x, 394]], L, 5); // prettier-ignore
        kreide(kreis(x, 384, 11, 9), f, 6);
      }
      return [1, 1];
    },
    fangnetz: (q, c) => faeden(q, c, 0.03, 5.5), // (a trampoline's: one sees from afar that there is one)
    tornetz: (q, c) => faeden(q, c, 0.1, 2.4, 2.4),
    bluetenbogen: (q, c, rnd) => bogen(q, c, rnd, GGHILF.BLUETE, BLUETE),
    // the cut end of a stem: rings that are not round, darker heart, cracks from the middle, the saw's traces, the bark's rim
    stirn(q, c, rnd) {
      groesse(c, 256);
      const m = 128 + 9,
        n = 128 - 6,
        f = [rnd() * 6, rnd() * 6, rnd() * 6],
        rr = (a, r) =>
          r * (1 + 0.045 * Math.sin(a * 2 + f[0]) + 0.03 * Math.sin(a * 3 + f[1]) + 0.012 * Math.sin(a * 7 + f[2]));
      q.fillStyle = '#caa676';
      q.fillRect(0, 0, 256, 256);
      const g = q.createRadialGradient(m, n, 4, m, n, 120);
      g.addColorStop(0, 'rgba(120,74,40,0.75)');
      g.addColorStop(0.35, 'rgba(158,108,62,0.45)');
      g.addColorStop(0.75, 'rgba(214,180,130,0.25)');
      g.addColorStop(1, 'rgba(222,192,146,0.4)');
      q.fillStyle = g;
      q.fillRect(0, 0, 256, 256);
      let r = 3;
      while (r < 150) {
        q.beginPath();
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60) * TAU,
            k = rr(a, r) + (rnd() - 0.5) * 0.5;
          q[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * k, n + Math.sin(a) * k);
        }
        q.strokeStyle = `rgba(104,66,34,${0.18 + rnd() * 0.3})`;
        q.lineWidth = 0.6 + rnd() * 0.9;
        q.stroke();
        r += 2.2 + rnd() * 3.6;
      }
      // the saw: fine parallel scratches
      for (let i = 0; i < 130; i++) {
        const y = rnd() * 256;
        q.strokeStyle = `rgba(${rnd() > 0.5 ? '255,236,200' : '90,60,34'},${0.05 + rnd() * 0.07})`;
        q.lineWidth = 0.7;
        q.beginPath();
        q.moveTo(0, y);
        q.quadraticCurveTo(128, y + 14, 256, y + 3);
        q.stroke();
      }
      // cracks
      for (let i = 0; i < 6; i++) {
        let a = rnd() * TAU,
          x = m,
          y = n;
        const L = i < 2 ? 100 : 30 + rnd() * 50;
        q.strokeStyle = 'rgba(46,28,16,0.85)';
        q.lineWidth = i < 2 ? 2.1 : 1.1;
        q.beginPath();
        q.moveTo(x, y);
        for (let k = 0; k < L; k += 7) {
          a += (rnd() - 0.5) * 0.22;
          x += Math.cos(a) * 7;
          y += Math.sin(a) * 7;
          q.lineTo(x, y);
        }
        q.stroke();
      }
      q.strokeStyle = 'rgba(84,60,40,0.9)';
      q.lineWidth = 7;
      q.beginPath();
      q.arc(128, 128, 123, 0, TAU);
      q.stroke();
      return [1, 1];
    },
    // pressed straw: thousands of stalks, most along the bale
    stroh(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#9c7d3e';
      q.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const x = rnd() * 256,
          y = rnd() * 256,
          l = 10 + rnd() * 34,
          a = (rnd() - 0.5) * (rnd() < 0.22 ? 2.6 : 0.7),
          h = 40 + rnd() * 9,
          li = 36 + rnd() * 40;
        q.strokeStyle = `hsla(${h},${44 + rnd() * 22}%,${li}%,0.85)`;
        q.lineWidth = 0.7 + rnd() * 1.5;
        wieder(256, 256, x, y, 40, (X, Y) => {
          q.beginPath();
          q.moveTo(X - (Math.cos(a) * l) / 2, Y - (Math.sin(a) * l) / 2);
          q.lineTo(X + (Math.cos(a) * l) / 2, Y + (Math.sin(a) * l) / 2);
          q.stroke();
        });
      }
      return [1 / 0.42, 1 / 0.42];
    },
    // willow woven round stakes: rods over and under, each its own tone, dark where they dive
    geflecht(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#3c2816';
      q.fillRect(0, 0, 256, 256);
      const n = 8,
        z = 20,
        w = 256 / n,
        h = 256 / z;
      for (let j = 0; j < z; j++) {
        const t = 25 + rnd() * 12,
          s = 38 + rnd() * 16;
        for (let i = 0; i < n; i++) {
          if ((i + j) % 2) {
            // the stake shows
            q.fillStyle = `hsl(29,38%,${30 + rnd() * 6}%)`;
            q.fillRect(i * w + w * 0.36, j * h, w * 0.28, h);
            continue;
          }
          const x = i * w - w * 0.22,
            g = q.createLinearGradient(0, j * h, 0, (j + 1) * h);
          g.addColorStop(0, `hsl(${t},${s}%,24%)`);
          g.addColorStop(0.35, `hsl(${t + 3},${s}%,${52 + rnd() * 9}%)`);
          g.addColorStop(0.7, `hsl(${t},${s}%,38%)`);
          g.addColorStop(1, `hsl(${t},${s}%,17%)`);
          q.fillStyle = g;
          for (const dx of i === 0 ? [0, 256] : i === n - 1 ? [0, -256] : [0]) {
            q.beginPath();
            q.ellipse(x + dx + w * 0.72, j * h + h / 2, w * 0.76, h * 0.47, (rnd() - 0.5) * 0.05, 0, TAU);
            q.fill();
          }
        }
      }
      for (let i = 0; i < 700; i++) {
        q.fillStyle = `rgba(${rnd() > 0.5 ? '240,205,150' : '30,18,8'},${0.05 + rnd() * 0.12})`;
        q.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 9, 1);
      }
      return [1 / 0.3, 1 / 0.24];
    },
    // dense foliage: small leaves over each other, light on some, dark between them
    laubwerk(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#1d3016';
      q.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1500; i++) {
        const x = rnd() * 256,
          y = rnd() * 256,
          l = 7 + rnd() * 8,
          a = rnd() * TAU,
          k = i / 1500,
          h = 88 + rnd() * 26,
          li = 13 + k * 20 + rnd() * 11,
          sa = 34 + rnd() * 16;
        wieder(256, 256, x, y, 18, (X, Y) => {
          q.save();
          q.translate(X, Y);
          q.rotate(a);
          q.fillStyle = `hsl(${h},${sa}%,${li}%)`;
          q.beginPath();
          q.moveTo(0, -l);
          q.quadraticCurveTo(l * 0.62, -l * 0.1, 0, l);
          q.quadraticCurveTo(-l * 0.62, -l * 0.1, 0, -l);
          q.fill();
          q.strokeStyle = `hsla(${h},38%,${li + 16}%,0.55)`;
          q.lineWidth = 0.8;
          q.beginPath();
          q.moveTo(0, -l * 0.8);
          q.lineTo(0, l * 0.8);
          q.stroke();
          q.restore();
        });
      }
      return [4, 2.5];
    },
    // a sheep's fleece: curls of creamy wool, darker between them
    fell(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#b9ab90';
      q.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1500; i++) {
        const x = rnd() * 256,
          y = rnd() * 256,
          l = 7 + rnd() * 14,
          a = rnd() * TAU,
          k = (rnd() - 0.5) * 2.2,
          li = 68 + rnd() * 24;
        q.strokeStyle = `hsla(${38 + rnd() * 8},${16 + rnd() * 14}%,${li}%,0.7)`;
        q.lineWidth = 1.2 + rnd() * 2.2;
        wieder(256, 256, x, y, 24, (X, Y) => {
          q.beginPath();
          q.moveTo(X, Y);
          q.quadraticCurveTo(
            X + Math.cos(a) * l,
            Y + Math.sin(a) * l,
            X + Math.cos(a + k) * l * 1.5,
            Y + Math.sin(a + k) * l * 1.5
          );
          q.stroke();
        });
      }
      return [1 / 0.36, 1 / 0.36];
    },
  };
})();
