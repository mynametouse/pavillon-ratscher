// ===================== natur-klang 1: the voices of the birds as numbers (KLANGVOGEL, pure) =====================
// Falko, 22.12.2026 (ticked): „Klang des Gartens – Vögel nach Art und Tageszeit“. Every kind that sings round the garden is built the way its song is
// built: how long a strophe lasts, which pitches, where it trills, where it pauses. Nothing is a recording and nothing is played twice: each bird is
// somebody (a seed – its own motifs, its own pitch, as real blackbirds have them), and each strophe is put together anew from what it knows.
// How a song is made, in two steps, so that no picture ever waits for it:
//   KLANGVOGEL.vogel(art, seed)          → a bird: { art, seed, … what it knows }
//   KLANGVOGEL.strophe(vogel, R, o)      → a plan: { dauer, S: [strokes] } – only numbers, a few microseconds      o.lage: 'morgen' | 'tag' | 'abend' | 'herbst' | 'ruf'
//   KLANGVOGEL.rechner(plan)             → { x: Float32Array, weiter(ms) → true when done }   the sound itself, stroke by stroke within the time given
//   KLANGVOGEL.ganz(plan)                → Float32Array at once (tests, WAV files)
//   KLANGVOGEL.ARTEN                     { art: { name, db: loudness at 10 m beside the others, hoch: how high it sits, … } }
// A stroke is a line of [ms, Hz, strength] – the shape one sees in a sonogram –, with partials, a quiver (fm), a beat (am) and breath (rau).
import { GGKLANG } from '../gg/gg_schau_klang.js';
export const KLANGVOGEL = (() => {
  const SR = GGKLANG.SR,
    T = GGKLANG.TON,
    zufall = T.zufall,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    zw = (R, a, b) => a + (b - a) * R(),
    lw = (R, a, b) => a * Math.pow(b / a, R()),
    gz = (R, a, b) => a + Math.floor(R() * (b - a + 1)),
    aus = (R, L) => L[Math.floor(R() * L.length)];
  const SIN = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((i * Math.PI * 2) / 4096));
  // ---------------- one stroke ----------------
  // K: [ms, Hz, strength 0…1] … – pitch and strength run smoothly through the points (the pitch on a logarithmic scale)
  // o: { v strength of all of it, h: [second, third … partial], fm: [beats per s, share of the pitch], am: [per s, depth], rau: 0…1 breath,
  //      jit: 0…1 unrest of the pitch }
  function strich(out, R, t0, K, o) {
    const n = K.length,
      ms = K[n - 1][0],
      i0 = Math.max(0, Math.round(t0 * SR)),
      N = Math.min(out.length - i0, Math.ceil((ms / 1000) * SR)),
      C = 16, // pitch and strength are worked out every half millisecond
      kHz = 4096 / SR,
      h = o.h || null,
      v = o.v === undefined ? 1 : o.v,
      fm = o.fm,
      am = o.am,
      rau = o.rau || 0,
      L = K.map(q => Math.log(q[1]));
    const tang = K.map((q, i) => {
      const a = Math.max(0, i - 1),
        b = Math.min(n - 1, i + 1);
      return b === a ? 0 : (L[b] - L[a]) / Math.max(1e-3, K[b][0] - K[a][0]);
    });
    let j = 0,
      ph = R() * 4096,
      f = K[0][1],
      a = 0,
      z = 0,
      zz = 0,
      br = 0;
    const p1 = R() * 6.28,
      p2 = R() * 6.28,
      kb = clamp((K[n >> 1][1] * 2.6) / SR, 0.015, 0.4), // the breath lies round the note, half its pitch wide
      nb = rau * 1.25 * Math.sqrt((2 - kb) / kb);
    for (let i = 0; i < N;) {
      const t = ((i + C) / SR) * 1000;
      while (j < n - 2 && K[j + 1][0] < t) j++;
      const A = K[j],
        B = K[Math.min(n - 1, j + 1)],
        d = Math.max(1e-3, B[0] - A[0]),
        u = clamp((t - A[0]) / d, 0, 1),
        u2 = u * u,
        u3 = u2 * u;
      // the pitch: a smooth line (Hermite) that does not overshoot by more than a hair
      let lf =
        (2 * u3 - 3 * u2 + 1) * L[j] +
        (u3 - 2 * u2 + u) * d * tang[j] +
        (3 * u2 - 2 * u3) * L[Math.min(n - 1, j + 1)] +
        (u3 - u2) * d * tang[Math.min(n - 1, j + 1)];
      lf = clamp(
        lf,
        Math.min(L[j], L[Math.min(n - 1, j + 1)]) - 0.06,
        Math.max(L[j], L[Math.min(n - 1, j + 1)]) + 0.06
      );
      let f1 = Math.exp(lf),
        a1 = A[2] + (B[2] - A[2]) * (u * u * (3 - 2 * u));
      const s = t / 1000;
      if (fm) f1 *= 1 + fm[1] * Math.sin(6.2832 * fm[0] * s + p1);
      if (am) a1 *= 1 - am[1] * (0.5 + 0.5 * Math.sin(6.2832 * am[0] * s + p2));
      if (o.jit) {
        zz += (R() - 0.5 - zz) * 0.2;
        z += (zz - z) * 0.3;
        f1 *= 1 + z * o.jit * 0.5;
      }
      // no edge at either end
      a1 *= Math.min(1, Math.max(0, (ms - t) / 4));
      const df = (f1 - f) / C,
        da = (a1 * v - a) / C,
        M = Math.min(C, N - i);
      for (let k = 0; k < M; k++) {
        f += df;
        a += da;
        ph += f * kHz;
        let y = SIN[ph & 4095];
        if (h)
          for (let q = 0; q < h.length; q++) if (h[q] && f * (q + 2) < 15000) y += h[q] * SIN[(ph * (q + 2)) & 4095];
        if (rau) {
          br += (R() * 2 - 1 - br) * kb;
          y = y * (1 - rau * 0.5) + y * br * nb;
        }
        out[i0 + i + k] += y * a;
      }
      i += M;
    }
  }
  // noise in a band that moves: K as above, the pitch being the band's middle
  function hauch(out, R, t0, K, o) {
    const ms = K[K.length - 1][0],
      at = (t, k) => {
        let j = 0;
        while (j < K.length - 2 && K[j + 1][0] < t) j++;
        const A = K[j],
          B = K[j + 1],
          u = clamp((t - A[0]) / Math.max(1e-3, B[0] - A[0]), 0, 1);
        return A[k] + (B[k] - A[k]) * u;
      },
      am = o.am;
    T.rauschen(out, R, t0, ms / 1000, {
      art: 'bp',
      f: u => at(u * ms, 1),
      q: o.q || 1.4,
      a: o.v === undefined ? 1 : o.v,
      env: u =>
        at(u * ms, 2) *
        Math.min(1, u * ms * 0.25, (1 - u) * ms * 0.2) *
        (am ? 1 - am[1] * (0.5 + 0.5 * Math.sin((6.2832 * am[0] * u * ms) / 1000)) : 1),
      unr: o.unr || null,
    });
  }
  // ---------------- a plan: strokes in time ----------------
  function neu() {
    const P = { S: [], dauer: 0 };
    const bis = (t0, ms) => (P.dauer = Math.max(P.dauer, t0 + ms / 1000));
    P.p = (t0, K, o = {}) => {
      P.S.push([0, t0, K, o]);
      bis(t0, K[K.length - 1][0]);
      return t0 + K[K.length - 1][0] / 1000;
    };
    P.n = (t0, K, o = {}) => {
      P.S.push([1, t0, K, o]);
      bis(t0, K[K.length - 1][0]);
      return t0 + K[K.length - 1][0] / 1000;
    };
    P.m = (t0, f, a, d, an = 0.0003) => {
      P.S.push([2, t0, f, a, d, an]);
      bis(t0, d * 1000);
    };
    return P;
  }
  // a note: f, ms, strength, how fast it starts and ends
  const ton = (f, ms, a = 1, an = 14, ab = 35, f1 = f) => [
    [0, f, 0],
    [Math.min(an, ms * 0.4), f * 1.002, a],
    [Math.max(ms - ab, ms * 0.6), f1, a * 0.85],
    [ms, f1 * 0.995, 0],
  ];
  // a sweep from f0 to f1
  const zieh = (f0, f1, ms, a = 1) => [
    [0, f0, 0],
    [ms * 0.12, f0 * Math.pow(f1 / f0, 0.1), a * 0.8],
    [ms * 0.55, f0 * Math.pow(f1 / f0, 0.62), a],
    [ms, f1, 0],
  ];
  // up and down again
  const haken = (f0, fm, f1, ms, a = 1, wo = 0.4) => [
    [0, f0, 0],
    [ms * wo * 0.6, f0 + (fm - f0) * 0.7, a * 0.8],
    [ms * wo, fm, a],
    [ms * (wo + 0.3), f1 + (fm - f1) * 0.4, a * 0.8],
    [ms, f1, 0],
  ];

  // ---------------- who knows what, and how it sings it ----------------
  const ARTEN = {
    amsel: {
      name: 'Amsel',
      db: 0,
      hoch: 1, // sits at the very top
      lernt(R) {
        // ten motifs of its own: slow flute notes between 1.6 and 2.9 kHz
        const M = [];
        for (let m = 0; m < 10; m++) {
          const n = gz(R, 4, 7),
            E = [];
          let f = zw(R, 1750, 2350);
          for (let i = 0; i < n; i++) {
            f = clamp(f * lw(R, 0.76, 1.32), 1620, 2950);
            const art = aus(R, ['ton', 'ton', 'gleit', 'gleit', 'bogen', 'orgel', 'doppel']);
            E.push({
              art,
              f,
              k: lw(R, 0.78, 1.3),
              ms: art === 'orgel' ? zw(R, 210, 360) : zw(R, 85, 290),
              l: zw(R, 18, 70),
              q: R(),
            });
          }
          M.push(E);
        }
        return { M };
      },
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          // the scolding at dusk, all year round: „tix, tix, tix“, faster and slower
          let t = 0.02;
          const n = gz(R, 7, 24);
          for (let i = 0; i < n; i++) {
            const f = zw(R, 3700, 4300) * V.st;
            P.p(
              t,
              [
                [0, f * 1.5, 0],
                [3, f * 1.35, 0.9],
                [14, f, 0.8],
                [30, f * 0.72, 0],
              ],
              { h: [0.5, 0.3, 0.12], rau: 0.25 }
            );
            t += lw(R, 0.13, 0.34) * (1 + 0.5 * Math.sin(i * 0.7));
          }
          return;
        }
        let nr = gz(R, 0, V.M.length - 1);
        if (nr === V.letzt) nr = (nr + 1) % V.M.length;
        V.letzt = nr;
        const E = V.M[nr],
          st = V.st * zw(R, 0.985, 1.015),
          dehn = (o.lage === 'abend' ? 1.12 : 1) * zw(R, 0.95, 1.05);
        let t = 0.02;
        E.forEach((e, i) => {
          if (i === E.length - 1 && i > 2 && R() < 0.15) return;
          const f = e.f * st * zw(R, 0.993, 1.007),
            ms = e.ms * dehn * zw(R, 0.93, 1.07),
            v = zw(R, 0.72, 1),
            O = { v, h: [0.05, 0.025], jit: 0.012 };
          if (e.art === 'ton') P.p(t, ton(f, ms, 1, 18, 45, f * (0.96 + 0.07 * e.q)), O);
          else if (e.art === 'gleit')
            P.p(
              t,
              [
                [0, f, 0],
                [16, f * 1.01, 1],
                [ms * 0.55, f * Math.sqrt(e.k), 0.95],
                [ms - 25, f * e.k, 0.8],
                [ms, f * e.k, 0],
              ],
              O
            );
          else if (e.art === 'bogen')
            P.p(t, haken(f, f * (1.12 + 0.25 * e.q), f * 0.96, Math.max(75, ms * 0.7), 1, 0.45), O);
          else if (e.art === 'orgel')
            P.p(t, ton(f, ms, 1, 20, 50, f * 0.97), { ...O, fm: [24 + 14 * e.q, 0.045 + 0.03 * e.q], h: [0.1, 0.05] });
          else {
            P.p(t, ton(f, ms * 0.42, 0.9, 9, 20), O);
            P.p(t + (ms * 0.5) / 1000, ton(f * e.k, ms * 0.42, 1, 9, 25), O);
          }
          t += (ms + e.l * dehn) / 1000;
        });
        // the strophe ends in a squeezed twitter, softer and much higher
        const ende = R();
        if (ende < 0.3) {
          const n = gz(R, 6, 13),
            f = zw(R, 3300, 5200);
          for (let i = 0; i < n; i++)
            P.n(
              t + i * 0.0225,
              [
                [0, f, 0],
                [3, f * 1.1, 1],
                [9, f * 0.9, 0.6],
                [17, f * 0.8, 0],
              ],
              { v: 0.55 * Math.sin((Math.PI * (i + 1)) / (n + 1)), q: 0.9 }
            );
          t += n * 0.0225 + 0.02;
        }
        if (ende < 0.75) {
          const n = gz(R, 3, 8);
          for (let i = 0; i < n; i++) {
            const f = zw(R, 3800, 7800),
              ms = zw(R, 28, 75);
            P.p(t, R() < 0.5 ? zieh(f, f * lw(R, 0.6, 1.5), ms) : haken(f * 0.8, f, f * 0.7, ms), {
              v: zw(R, 0.09, 0.24),
              h: [0.15],
            });
            t += ms / 1000 + zw(R, 0.004, 0.03);
          }
        }
      },
      pause: { morgen: [2.2, 5], tag: [4, 10], abend: [3.4, 7.5], herbst: [9, 25], ruf: [6, 26] },
    },
    rotkehlchen: {
      name: 'Rotkehlchen',
      db: -4,
      hoch: 0.45,
      lernt: () => ({}),
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          let t = 0.02;
          for (let i = gz(R, 2, 9); i > 0; i--) {
            const f = zw(R, 4300, 4900);
            P.p(
              t,
              [
                [0, f * 1.3, 0],
                [2, f * 1.2, 1],
                [8, f, 0.6],
                [16, f * 0.85, 0],
              ],
              { h: [0.3, 0.2], rau: 0.3, v: 0.7 }
            );
            t += lw(R, 0.09, 0.3);
          }
          return;
        }
        // pearls and threads: very high thin notes, then down in a cascade, a trill, again high … in autumn slower and sadder
        const herbst = o.lage === 'herbst',
          n = herbst ? gz(R, 3, 6) : gz(R, 5, 9),
          la = herbst ? 1.3 : 1,
          H = { h: [0.03] };
        let t = 0.02,
          hoch = R() < 0.7;
        for (let i = 0; i < n; i++) {
          const w = R();
          if (hoch) {
            if (w < 0.55)
              for (let k = gz(R, 1, 4); k > 0; k--) {
                const f = zw(R, 6500, 8200) * V.st,
                  ms = zw(R, 60, 120) * la;
                P.p(t, haken(f * 0.86, f, f * zw(R, 0.72, 0.95), ms, 1, 0.35), { v: zw(R, 0.25, 0.5) });
                t += ms / 1000 + zw(R, 0.02, 0.09) * la;
              }
            else {
              const f = zw(R, 7400, 8600) * V.st,
                ms = zw(R, 130, 320) * la;
              P.p(t, ton(f, ms, 1, 20, 40, f * 0.94), { v: 0.4, fm: [zw(R, 20, 40), 0.025] });
              t += ms / 1000 + 0.03;
            }
          } else if (w < 0.42) {
            // a pearl string: the same small hook, ten to eighteen a second
            const f = zw(R, 3000, 4500) * V.st,
              b = zw(R, 1.15, 1.5),
              k0 = gz(R, 4, 12),
              d = zw(R, 0.055, 0.098) * la,
              ab = R() < 0.5;
            for (let k = 0; k < k0; k++) {
              const g = f * (1 - 0.012 * k),
                K = ab ? zieh(g * b, g / b, d * 620) : haken(g, g * b, g * 0.92, d * 700);
              P.p(t, K, { v: zw(R, 0.6, 0.85) * (0.75 + (0.25 * k) / k0), ...H });
              t += d;
            }
            t += 0.02;
          } else if (w < 0.78) {
            // down the stairs
            let f = zw(R, 5200, 7600) * V.st;
            for (let k = gz(R, 2, 5); k > 0; k--) {
              const g = Math.max(2300, f * zw(R, 0.52, 0.72)),
                ms = zw(R, 55, 115) * la;
              P.p(t, zieh(f, g, ms), { v: zw(R, 0.6, 1), ...H });
              t += ms / 1000 + zw(R, 0.01, 0.045) * la;
              f = clamp(g * zw(R, 1.15, 1.6), 2900, 6800);
            }
          } else {
            const f = zw(R, 2700, 3900) * V.st,
              ms = zw(R, 110, 260) * la;
            P.p(
              t,
              [
                [0, f * 1.35, 0],
                [14, f * 1.12, 1],
                [ms * 0.5, f, 0.9],
                [ms, f * 0.93, 0],
              ],
              { v: 0.75, ...H }
            );
            t += ms / 1000 + 0.03;
          }
          t += zw(R, 0.01, 0.07) * la;
          hoch = !hoch && R() < 0.75;
        }
      },
      pause: { morgen: [2.4, 6], tag: [4, 12], abend: [3, 8], herbst: [5, 14], ruf: [8, 40] },
    },
    kohlmeise: {
      name: 'Kohlmeise',
      db: -2,
      hoch: 0.7,
      lernt(R) {
        // three songs of its own, each sung for a while: „zi-da“, „zi-zi-bäh“, „da-zi“
        const L = [];
        for (let i = 0; i < 3; i++)
          L.push({
            art: ['zida', 'zizibaeh', 'dazi', 'zizida'][(i + gz(R, 0, 3)) % 4],
            f: zw(R, 4100, 4900),
            g: zw(R, 2950, 3500),
            T: zw(R, 0.42, 0.56),
          });
        return { L, nr: 0, noch: 4 };
      },
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          let t = 0.02;
          for (let i = gz(R, 2, 4); i > 0; i--, t += zw(R, 0.075, 0.1)) P.p(t, haken(6900, 7900, 6700, 52), { v: 0.4 });
          if (R() < 0.6) {
            t += 0.03;
            for (let i = gz(R, 3, 7); i > 0; i--, t += 0.062)
              P.n(
                t,
                [
                  [0, 3600, 0],
                  [8, 4000, 1],
                  [34, 3400, 0.8],
                  [48, 3000, 0],
                ],
                { v: 0.7, q: 1.1, am: [330, 0.7] }
              );
          }
          return;
        }
        if (--V.noch < 0) {
          V.nr = (V.nr + 1) % V.L.length;
          V.noch = gz(R, 3, 7);
        }
        const L = V.L[V.nr],
          st = V.st * zw(R, 0.995, 1.005),
          f = L.f * st,
          g = L.g * st,
          n = gz(R, o.lage === 'morgen' ? 6 : 4, o.lage === 'morgen' ? 13 : 8),
          H = { h: [0.05, 0.02] };
        // the two notes: a thin even one, and a full one that drops into its pitch
        const zi = (t, v) =>
            P.p(
              t,
              [
                [0, f * 1.12, 0],
                [9, f * 1.02, v],
                [70, f, v],
                [104, f * 0.985, 0],
              ],
              H
            ),
          da = (t, v) =>
            P.p(
              t,
              [
                [0, f * 1.45, 0],
                [10, f * 1.12, v * 0.7],
                [32, g * 1.12, v],
                [95, g, v * 0.85],
                [165, g * 0.97, 0],
              ],
              H
            );
        let t = 0.02;
        for (let i = 0; i < n; i++) {
          const v = Math.min(1, 0.55 + i * 0.16) * zw(R, 0.93, 1),
            T0 = L.T * zw(R, 0.985, 1.02);
          if (L.art === 'zida') {
            zi(t, v * 0.75);
            da(t + T0 * 0.38, v);
          } else if (L.art === 'dazi') {
            da(t, v);
            zi(t + T0 * 0.46, v * 0.75);
          } else if (L.art === 'zizida') {
            zi(t, v * 0.7);
            zi(t + 0.125, v * 0.7);
            da(t + 0.265, v);
            t += 0.12;
          } else {
            // two full ones and a higher, softer third
            for (const d of [0, 0.215])
              P.p(
                t + d,
                [
                  [0, g * 1.55, 0],
                  [8, g * 1.3, v * 0.7],
                  [22, g * 1.24, v],
                  [85, g * 1.22, v * 0.9],
                  [120, g * 1.2, 0],
                ],
                H
              );
            P.p(
              t + 0.355,
              [
                [0, f * 1.3, 0],
                [12, f * 1.22, v * 0.55],
                [70, f * 1.16, v * 0.5],
                [185, f * 1.13, 0],
              ],
              H
            );
            t += 0.2;
          }
          t += T0;
        }
      },
      pause: { morgen: [2.5, 6], tag: [5, 16], abend: [6, 18], herbst: [12, 40], ruf: [7, 34] },
    },
    blaumeise: {
      name: 'Blaumeise',
      db: -5,
      hoch: 0.75,
      lernt: R => ({ f: zw(R, 4900, 5700), n: gz(R, 2, 3) }),
      singt(P, R, V, o) {
        let t = 0.02;
        const st = V.st * zw(R, 0.99, 1.01);
        for (let i = 0; i < V.n; i++) {
          P.p(
            t,
            [
              [0, 8300 * st, 0],
              [12, 7900 * st, 1],
              [60, 7300 * st, 0.8],
              [98, 6900 * st, 0],
            ],
            { v: 0.5 }
          );
          t += zw(R, 0.12, 0.145);
        }
        if (o.lage === 'ruf' && R() < 0.6) return;
        const n = gz(R, 7, 15),
          d = zw(R, 0.063, 0.074);
        for (let i = 0; i < n; i++) {
          P.p(t, haken(V.f * st * 0.88, V.f * st * (1.06 - 0.004 * i), V.f * st * 0.8, d * 720), {
            v: 0.85 * (1 - (0.35 * i) / n),
            h: [0.04],
          });
          t += d;
        }
      },
      pause: { morgen: [3, 8], tag: [6, 20], abend: [8, 25], herbst: [14, 50], ruf: [8, 30] },
    },
    zilpzalp: {
      name: 'Zilpzalp',
      db: -4,
      hoch: 0.85,
      lernt: R => ({ F: [zw(R, 4500, 4900), zw(R, 3950, 4300), zw(R, 3450, 3800)], T: zw(R, 0.3, 0.36) }),
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          P.p(
            0.02,
            [
              [0, 2900, 0],
              [30, 3300, 0.8],
              [110, 4300, 1],
              [170, 4900, 0],
            ],
            { v: 0.5 }
          );
          return;
        }
        let t = 0.02,
          k = 0;
        const n = gz(R, 9, o.lage === 'morgen' ? 30 : 20);
        for (let i = 0; i < n; i++) {
          // „zilp“ and „zalp“, never quite in turn
          k = R() < 0.72 ? (k === 0 ? gz(R, 1, 2) : 0) : gz(R, 0, 2);
          const f = V.F[k] * V.st * zw(R, 0.992, 1.008),
            v = Math.min(1, 0.6 + i * 0.1) * zw(R, 0.86, 1);
          P.p(
            t,
            [
              [0, f * 1.62, 0],
              [7, f * 1.4, v * 0.75],
              [20, f * 1.1, v],
              [48, f, v * 0.95],
              [78, f * (k ? 1.04 : 1.09), v * 0.6],
              [102, f * 1.1, 0],
            ],
            { h: [0.035] }
          );
          t += V.T * zw(R, 0.94, 1.07);
        }
        // now and then the soft „tret, tret“ between two strophes
        if (R() < 0.35)
          for (let i = gz(R, 1, 3), s = t + 0.35; i > 0; i--, s += 0.19)
            P.n(
              s,
              [
                [0, 2600, 0],
                [10, 3000, 1],
                [60, 2700, 0],
              ],
              { v: 0.12, q: 2, am: [95, 0.9] }
            );
      },
      pause: { morgen: [2, 5], tag: [4, 14], abend: [6, 18], herbst: [8, 30], ruf: [6, 24] },
    },
    buchfink: {
      name: 'Buchfink',
      db: 0,
      hoch: 0.75,
      lernt(R) {
        // two or three songs: descending trills and the flourish at the end
        return {
          L: Array.from({ length: gz(R, 2, 3) }, () => ({
            a: gz(R, 5, 7),
            b: gz(R, 4, 6),
            c: gz(R, 5, 8),
            f: zw(R, 0.93, 1.07),
            haken: R() < 0.7,
            ta: zw(R, 0.142, 0.168),
            tb: zw(R, 0.132, 0.156),
            tc: zw(R, 0.066, 0.08),
            s: R(),
          })),
          nr: 0,
          noch: 6,
        };
      },
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          if (R() < 0.6)
            for (let i = gz(R, 1, 3), t = 0.02; i > 0; i--, t += zw(R, 0.35, 0.7))
              P.p(
                t,
                [
                  [0, 5200, 0],
                  [4, 4600, 1],
                  [22, 3700, 0.9],
                  [60, 3300, 0],
                ],
                { h: [0.35, 0.2], v: 0.8 }
              );
          else
            for (let i = gz(R, 2, 5), t = 0.02; i > 0; i--, t += zw(R, 1.2, 1.9))
              P.p(
                t,
                [
                  [0, 2300, 0],
                  [30, 2800, 0.9],
                  [90, 3900, 1],
                  [130, 4700, 0],
                ],
                { v: 0.6, h: [0.1] }
              );
          return;
        }
        if (--V.noch < 0) {
          V.nr = (V.nr + 1) % V.L.length;
          V.noch = gz(R, 4, 9);
        }
        const L = V.L[V.nr],
          q = V.st * L.f * zw(R, 0.99, 1.01),
          H = [0.07, 0.03],
          kurz = R() < 0.12; // breaks off before the flourish
        let t = 0.02;
        const ges = L.a + L.b;
        for (let i = 0; i < L.a; i++) {
          const v = 0.22 + (0.5 * i) / ges,
            k = 1 - 0.012 * i;
          P.p(
            t,
            [
              [0, 7100 * q * k, 0],
              [8, 6200 * q * k, v * 0.7],
              [24, 4850 * q * k, v],
              [62, 4100 * q * k, v * 0.9],
              [80, 3950 * q * k, 0],
            ],
            { h: H }
          );
          if (L.haken)
            P.p(
              t + 0.088,
              [
                [0, 5000 * q, 0],
                [8, 5500 * q, v * 0.55],
                [22, 5300 * q, 0],
              ],
              { h: H }
            );
          t += L.ta * zw(R, 0.985, 1.015);
        }
        for (let i = 0; i < L.b; i++) {
          const v = 0.5 + (0.45 * i) / L.b;
          P.p(
            t,
            [
              [0, 8300 * q, 0],
              [9, 6900 * q, v * 0.6],
              [30, 4700 * q, v],
              [70, 3300 * q, v],
              [104, 2850 * q, 0],
            ],
            { h: H }
          );
          t += L.tb * zw(R, 0.985, 1.015);
        }
        for (let i = 0; i < L.c; i++) {
          P.p(
            t,
            [
              [0, 2500 * q, 0],
              [10, 4100 * q, 0.75],
              [24, 3300 * q, 0.9],
              [44, 2300 * q, 0.6],
              [56, 1900 * q, 0],
            ],
            { h: H }
          );
          t += L.tc * zw(R, 0.98, 1.02);
        }
        if (kurz) return;
        t += 0.012;
        t =
          P.p(
            t,
            [
              [0, 8000 * q, 0],
              [8, 5200 * q, 0.7],
              [26, 2500 * q, 1],
              [60, 2250 * q, 0.95],
              [140, 3200 * q, 0.95],
              [176, 3750 * q, 0],
            ],
            { h: H }
          ) + 0.055;
        P.p(
          t,
          L.s < 0.6
            ? [
                [0, 2300 * q, 0],
                [12, 5200 * q, 0.6],
                [20, 6200 * q, 0.7],
                [44, 4300 * q, 0.95],
                [120, 2900 * q, 0.8],
                [215, 2100 * q, 0],
              ]
            : [
                [0, 5600 * q, 0],
                [14, 4600 * q, 0.9],
                [70, 3300 * q, 1],
                [170, 3900 * q, 0.7],
                [230, 4100 * q, 0],
              ],
          { h: H }
        );
      },
      pause: { morgen: [5, 9], tag: [7, 16], abend: [9, 22], herbst: [20, 60], ruf: [8, 40] },
    },
    zaunkoenig: {
      name: 'Zaunkönig',
      db: 1,
      hoch: 0.15, // low, in the thicket by the brook
      lernt(R) {
        // one long, blaring strophe: a row of short passages, two of them trills
        const n = gz(R, 9, 12),
          tr = new Set([gz(R, 3, 5), n - gz(R, 2, 3)]);
        return {
          F: Array.from({ length: n }, (_, i) =>
            tr.has(i)
              ? { tr: true, f: zw(R, 4700, 5900), n: gz(R, 13, 22), d: zw(R, 0.026, 0.036), b: zw(R, 1.12, 1.3) }
              : { f: zw(R, 3900, 6600), n: gz(R, 2, 5), d: zw(R, 0.075, 0.13), b: zw(R, 1.2, 1.65), s: gz(R, 0, 2) }
          ),
        };
      },
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          let t = 0.02;
          for (let i = gz(R, 2, 11); i > 0; i--, t += lw(R, 0.07, 0.25))
            P.n(
              t,
              [
                [0, 3800, 0],
                [2, 4300, 1],
                [9, 3600, 0.6],
                [18, 3000, 0],
              ],
              { v: 0.8, q: 1.2 }
            );
          return;
        }
        let t = 0.02;
        const st = V.st * zw(R, 0.99, 1.01),
          bis = R() < 0.2 ? gz(R, 5, 7) : 99;
        V.F.forEach((e, i) => {
          if (i >= bis) return;
          for (let k = 0; k < e.n; k++) {
            const f = e.f * st * (e.tr ? 1 - 0.002 * k : 1),
              ms = e.d * (e.tr ? 760 : zw(R, 640, 760)),
              K =
                e.tr || e.s === 0
                  ? zieh(f * e.b, f / e.b, ms)
                  : e.s === 1
                    ? haken(f / e.b, f * e.b, f * 0.9, ms)
                    : zieh(f / e.b, f * e.b, ms);
            P.p(t, K, { v: (e.tr ? 0.75 : 0.9) * zw(R, 0.9, 1), h: [0.05] });
            t += e.d;
          }
          t += zw(R, 0.006, 0.03);
        });
        P.p(t, haken(5200 * st, 6300 * st, 4300 * st, 95), { v: 0.9 });
      },
      pause: { morgen: [4, 9], tag: [9, 28], abend: [10, 25], herbst: [18, 60], ruf: [10, 50] },
    },
    singdrossel: {
      name: 'Singdrossel',
      db: 2,
      hoch: 1,
      lernt: R => ({ k: gz(R, 0, 9999) }),
      singt(P, R, V, o) {
        // every motif twice to four times, then the next – out of a store of hundreds
        const m = zufall(V.k + gz(R, 0, 70) * 31 + 7),
          E = Array.from({ length: gz(m, 1, 3) }, () => ({
            f: lw(m, 2000, 4300),
            g: lw(m, 0.55, 1.75),
            ms: zw(m, 45, 170),
            art: gz(m, 0, 3),
            l: zw(m, 0.01, 0.05),
          })),
          n = gz(R, 2, 4),
          st = V.st * zw(R, 0.995, 1.005);
        let t = 0.02;
        for (let k = 0; k < n; k++) {
          for (const e of E) {
            const f = e.f * st,
              O = { v: zw(R, 0.85, 1), h: [0.06, 0.02] };
            if (e.art === 0) P.p(t, ton(f, e.ms, 1, 8, 25), O);
            else if (e.art === 1) P.p(t, zieh(f, clamp(f * e.g, 1700, 6500), e.ms), O);
            else if (e.art === 2) P.p(t, haken(f, clamp(f * 1.4, 1700, 6500), f * e.g, e.ms), O);
            else P.p(t, ton(f, e.ms, 1, 8, 25), { ...O, fm: [zw(m, 38, 80), 0.07] });
            t += e.ms / 1000 + e.l;
          }
          t += zw(R, 0.09, 0.14);
        }
        if (o.lage !== 'tag' && R() < 0.5)
          for (let i = gz(R, 3, 6); i > 0; i--, t += 0.05)
            P.p(t, haken(5200, zw(R, 6000, 7400), 5000, 38), { v: 0.22 });
      },
      pause: { morgen: [0.7, 2.2], tag: [2, 7], abend: [0.7, 2.2], herbst: [10, 40], ruf: [10, 40] },
    },
    moenchsgrasmuecke: {
      name: 'Mönchsgrasmücke',
      db: -1,
      hoch: 0.6,
      lernt: R => ({
        M: Array.from({ length: 6 }, () =>
          Array.from({ length: gz(R, 5, 9) }, () => [lw(R, 2000, 3700), lw(R, 0.8, 1.25), zw(R, 70, 165)])
        ),
      }),
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          let t = 0.02;
          for (let i = gz(R, 4, 18); i > 0; i--, t += zw(R, 0.38, 0.62))
            P.p(
              t,
              [
                [0, 5200, 0],
                [2, 4500, 1],
                [10, 3600, 0.7],
                [22, 2700, 0],
              ],
              { h: [0.5, 0.3], rau: 0.4, v: 0.6 }
            );
          return;
        }
        // chatters to itself, gets louder, and then flutes at full voice
        let t = 0.02;
        const n = gz(R, 10, 24);
        for (let i = 0; i < n; i++) {
          const f = lw(R, 2600, 6000),
            ms = zw(R, 26, 62);
          P.p(t, R() < 0.5 ? zieh(f, f * lw(R, 0.6, 1.5), ms) : haken(f * 0.8, f, f * 0.75, ms), {
            v: (0.1 + (0.22 * i) / n) * zw(R, 0.6, 1),
            h: [0.2, 0.08],
            rau: 0.15,
          });
          t += ms / 1000 + zw(R, 0.006, 0.04);
        }
        let nr = gz(R, 0, V.M.length - 1);
        if (nr === V.letzt) nr = (nr + 1) % V.M.length;
        V.letzt = nr;
        for (const [f0, k, ms] of V.M[nr]) {
          const f = f0 * V.st * zw(R, 0.985, 1.015);
          P.p(
            t,
            [
              [0, f * 0.9, 0],
              [14, f, 1],
              [ms * 0.6, f * Math.sqrt(k), 0.95],
              [ms, f * k, 0],
            ],
            { v: zw(R, 0.8, 1), h: [0.06, 0.02] }
          );
          t += ms / 1000 + zw(R, 0.008, 0.035);
        }
      },
      pause: { morgen: [3, 8], tag: [5, 15], abend: [6, 18], herbst: [20, 60], ruf: [10, 50] },
    },
    hausrotschwanz: {
      name: 'Hausrotschwanz',
      db: -2,
      hoch: 1,
      dach: true, // sings from the ridge
      lernt: R => ({
        f: zw(R, 4500, 5300),
        n: gz(R, 6, 9),
        e: Array.from({ length: gz(R, 4, 6) }, () => [zw(R, 3200, 5200), lw(R, 0.75, 1.3)]),
      }),
      singt(P, R, V, o) {
        let t = 0.02;
        const st = V.st * zw(R, 0.99, 1.01);
        if (o.lage === 'ruf') {
          P.p(
            t,
            [
              [0, 4900, 0],
              [20, 5600, 1],
              [80, 5300, 0],
            ],
            { v: 0.6 }
          );
          for (let i = gz(R, 2, 5), s = t + 0.22; i > 0; i--, s += zw(R, 0.12, 0.2))
            P.n(
              s,
              [
                [0, 2600, 0],
                [2, 3000, 1],
                [14, 2400, 0],
              ],
              { v: 0.6, q: 1.2 }
            );
          return;
        }
        P.p(t, haken(3600, 5200, 4200, 90), { v: 0.4, rau: 0.3 });
        t += 0.12;
        for (let i = 0; i < V.n; i++) {
          P.p(t, zieh(V.f * 1.18 * st * (1 - 0.008 * i), V.f * 0.88 * st * (1 - 0.008 * i), 66), {
            v: 0.6 + 0.03 * i,
            h: [0.05],
          });
          t += zw(R, 0.088, 0.1);
        }
        t += zw(R, 0.35, 0.8);
        // the scratching – like gravel ground in the hand
        const n = gz(R, 16, 26);
        for (let i = 0; i < n; i++) {
          const f = lw(R, 2600, 7200);
          P.n(
            t + i * zw(R, 0.016, 0.02),
            [
              [0, f, 0],
              [2, f * 1.05, 1],
              [9, f * 0.92, 0.5],
              [15, f * 0.9, 0],
            ],
            { v: 0.5 * Math.sin((Math.PI * (i + 1)) / (n + 1)) * zw(R, 0.5, 1), q: 1.6 }
          );
        }
        t += n * 0.018 + 0.03;
        for (const [f, k] of V.e) {
          P.p(t, zieh(f * st, f * k * st, 78), { v: 0.85, h: [0.05] });
          t += zw(R, 0.09, 0.115);
        }
      },
      pause: { morgen: [3, 7], tag: [6, 20], abend: [7, 20], herbst: [9, 30], ruf: [9, 40] },
    },
    goldammer: {
      name: 'Goldammer',
      db: -3,
      hoch: 0.8,
      lernt: R => ({ f: zw(R, 4300, 5100), n: gz(R, 6, 9), d: zw(R, 0.108, 0.13) }),
      singt(P, R, V, o) {
        if (o.lage === 'ruf') {
          P.p(
            0.02,
            [
              [0, 5200, 0],
              [6, 5900, 1],
              [40, 4800, 0.7],
              [70, 4300, 0],
            ],
            { v: 0.6, rau: 0.5 }
          );
          return;
        }
        // „wie, wie, wie, wie hab’ ich dich – lieb“
        let t = 0.02;
        const st = V.st * zw(R, 0.99, 1.01),
          f = V.f * st;
        for (let i = 0; i < V.n; i++) {
          P.p(t, haken(f * 0.92, f * 1.2, f * 0.84, V.d * 760), {
            v: 0.25 + (0.6 * i) / V.n,
            fm: [115, 0.05],
            h: [0.06],
            rau: 0.12,
          });
          t += V.d * zw(R, 0.98, 1.02);
        }
        if (R() < 0.8) {
          if (R() < 0.6) {
            P.p(t, ton(f * 1.52, 130, 1, 20, 40, f * 1.49), { v: 0.35 });
            t += 0.16;
          }
          P.p(t, ton(f * zw(R, 0.98, 1.06), zw(R, 480, 760), 1, 60, 160, f * 0.98), {
            v: 0.62,
            fm: [38, 0.012],
            h: [0.03],
          });
        }
      },
      pause: { morgen: [5, 10], tag: [7, 18], abend: [8, 20], herbst: [20, 60], ruf: [10, 40] },
    },
    haussperling: {
      name: 'Haussperling',
      db: -7,
      hoch: 0.5,
      dach: true,
      lernt: R => ({
        F: Array.from({ length: 4 }, () => [zw(R, 3000, 3700), zw(R, 4400, 5700), zw(R, 2900, 4000), zw(R, 62, 118)]),
      }),
      singt(P, R, V, o) {
        // „tschilp … schelp … tschilp“
        let t = 0.02;
        for (let i = gz(R, 2, o.lage === 'ruf' ? 4 : 9); i > 0; i--) {
          const [a, b, c, ms] = aus(R, V.F),
            q = V.st * zw(R, 0.96, 1.04);
          P.p(t, haken(a * q, b * q, c * q, ms * zw(R, 0.9, 1.1), 1, 0.35), {
            v: zw(R, 0.6, 1),
            h: [0.22, 0.1],
            fm: [zw(R, 150, 260), 0.05],
            rau: 0.2,
          });
          t += lw(R, 0.17, 0.75);
        }
      },
      pause: { morgen: [1, 6], tag: [2, 12], abend: [3, 14], herbst: [4, 18], ruf: [5, 25] },
    },
    star: {
      name: 'Star',
      db: -4,
      hoch: 0.95,
      lernt: R => ({ f: zw(R, 0.94, 1.06), k: gz(R, 0, 999) }),
      singt(P, R, V, o) {
        // whistles that fall far down, clicks, a rattle, squeezed chatter – all in one breath
        let t = 0.02;
        for (let i = gz(R, 3, o.lage === 'ruf' ? 3 : 7); i > 0; i--) {
          const w = R();
          if (w < 0.34) {
            const ms = zw(R, 320, 620),
              f = zw(R, 5200, 7600) * V.f;
            P.p(
              t,
              [
                [0, f * 0.7, 0],
                [30, f, 0.8],
                [ms * 0.5, f * 0.55, 1],
                [ms * 0.85, f * 0.32, 0.9],
                [ms, f * 0.3, 0],
              ],
              { v: 0.75, h: [0.04] }
            );
            t += ms / 1000 + 0.06;
          } else if (w < 0.6) {
            const d = zw(R, 0.03, 0.05),
              f = zw(R, 1800, 3800);
            for (let k = gz(R, 8, 18); k > 0; k--, t += d)
              P.n(
                t,
                [
                  [0, f, 0],
                  [1.5, f * 1.1, 1],
                  [9, f * 0.9, 0],
                ],
                { v: 0.45, q: 1.8 }
              );
            t += 0.05;
          } else {
            for (let k = gz(R, 5, 12); k > 0; k--) {
              const f = lw(R, 2300, 6200),
                ms = zw(R, 30, 80);
              P.p(t, haken(f * 0.8, f, f * 0.7, ms), { v: zw(R, 0.2, 0.45), h: [0.3, 0.15], rau: 0.3 });
              t += ms / 1000 + zw(R, 0.004, 0.02);
            }
            t += 0.05;
          }
        }
      },
      pause: { morgen: [2, 6], tag: [4, 14], abend: [5, 16], herbst: [8, 30], ruf: [6, 30] },
    },
    ringeltaube: {
      name: 'Ringeltaube',
      db: -3,
      hoch: 0.8,
      lernt: R => ({ f: zw(R, 440, 510), k: zw(R, 0.95, 1.08) }),
      singt(P, R, V) {
        // „gru-GRUH-gru, gugu“, three to five times, and a last „gu“
        let t = 0.05;
        const f = V.f * V.st,
          gu = (t0, ms, v, q = 1) =>
            P.p(
              t0,
              [
                [0, f * 0.9 * q, 0],
                [45, f * q, v],
                [ms * 0.6, f * 1.03 * q, v * 0.95],
                [ms, f * 0.93 * q, 0],
              ],
              {
                h: [0.16, 0.09, 0.03],
                am: [zw(R, 21, 27), 0.35],
                rau: 0.32,
                jit: 0.02,
              }
            );
        for (let i = gz(R, 2, 5); i > 0; i--) {
          const k = V.k * zw(R, 0.98, 1.03);
          gu(t, 230, 0.55, 0.97);
          gu(t + 0.31 * k, 470, 1, 1.05);
          gu(t + 0.86 * k, 380, 0.75, 0.98);
          gu(t + 1.39 * k, 190, 0.6, 1.02);
          gu(t + 1.66 * k, 260, 0.6, 0.97);
          t += 2.12 * k;
        }
        gu(t, 190, 0.5, 0.97);
      },
      pause: { morgen: [6, 18], tag: [14, 50], abend: [12, 40], herbst: [30, 90], ruf: [30, 90] },
    },
    kuckuck: {
      name: 'Kuckuck',
      db: 2,
      hoch: 1,
      weit: true, // heard from afar, never from the garden's own trees
      lernt: R => ({ f: zw(R, 640, 705), k: zw(R, 0.785, 0.83) }),
      singt(P, R, V) {
        let t = 0.05;
        const f = V.f,
          T = zw(R, 1.18, 1.34);
        for (let i = gz(R, 3, 6); i > 0; i--) {
          const H = { h: [0.13, 0.05, 0.02], rau: 0.06 };
          P.p(
            t,
            [
              [0, f * 0.93, 0],
              [28, f * 1.02, 1],
              [95, f, 0.9],
              [155, f * 0.96, 0],
            ],
            H
          );
          P.p(
            t + 0.33,
            [
              [0, f * V.k * 0.95, 0],
              [40, f * V.k, 0.95],
              [150, f * V.k * 0.995, 0.85],
              [265, f * V.k * 0.97, 0],
            ],
            H
          );
          t += T * zw(R, 0.985, 1.015);
        }
      },
      pause: { morgen: [12, 50], tag: [30, 120], abend: [20, 90], herbst: [90, 200], ruf: [90, 200] },
    },
    buntspecht: {
      name: 'Buntspecht',
      db: -1,
      hoch: 0.7,
      wald: true,
      lernt: R => ({ f: zw(R, 880, 1500), n: gz(R, 10, 16) }),
      singt(P, R, V, o) {
        let t = 0.02;
        if (o.lage === 'ruf') {
          for (let i = gz(R, 1, 5); i > 0; i--, t += zw(R, 0.75, 1.5))
            P.p(
              t,
              [
                [0, 2100, 0],
                [5, 3300, 1],
                [18, 2900, 0.9],
                [40, 1900, 0],
              ],
              { h: [0.55, 0.3, 0.15], rau: 0.2, v: 0.9 }
            );
          return;
        }
        // the roll on a dead bough: ten to sixteen blows in little more than half a second, quicker and weaker towards the end
        const n = V.n + gz(R, -1, 2);
        let d = zw(R, 0.056, 0.063);
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1),
            v = (i ? 0.75 + 0.25 * Math.min(1, i / 3) : 0.6) * (1 - 0.65 * u * u) * zw(R, 0.88, 1);
          P.m(t, V.f, 0.75 * v, 0.055);
          P.m(t, V.f * 1.62, 0.55 * v, 0.042);
          P.m(t, V.f * 2.43, 0.3 * v, 0.03);
          P.m(t, V.f * 0.52, 0.32 * v, 0.06);
          P.n(
            t,
            [
              [0, 2300, 0],
              [1, 2600, 1],
              [6, 1900, 0],
            ],
            { v: 0.4 * v, q: 0.7 }
          );
          t += d;
          d *= 0.975;
        }
      },
      pause: { morgen: [8, 25], tag: [15, 60], abend: [25, 90], herbst: [40, 140], ruf: [14, 70] },
    },
    gruenspecht: {
      name: 'Grünspecht',
      db: 2,
      hoch: 0.7,
      lernt: R => ({ f: zw(R, 1550, 1800) }),
      singt(P, R, V) {
        // the laughing row that drops
        let t = 0.02,
          d = zw(R, 0.15, 0.17);
        const n = gz(R, 9, 17);
        for (let i = 0; i < n; i++) {
          const f = V.f * V.st * (1.08 - (0.22 * i) / n);
          P.p(t, haken(f * 0.72, f * 1.08, f * 0.78, 84), {
            v: (0.8 + 0.2 * Math.min(1, i / 3)) * (1 - (0.35 * i) / n),
            h: [0.22, 0.12, 0.05],
            rau: 0.08,
          });
          t += d;
          d *= 0.985;
        }
      },
      pause: { morgen: [25, 90], tag: [40, 150], abend: [40, 150], herbst: [60, 200], ruf: [60, 200] },
    },
    eichelhaeher: {
      name: 'Eichelhäher',
      db: 0,
      hoch: 0.7,
      wald: true,
      lernt: R => ({ f: zw(R, 0.93, 1.08) }),
      singt(P, R, V) {
        // „rrähtsch“ – torn, broad, twice at most three times
        let t = 0.02;
        for (let i = gz(R, 1, 3); i > 0; i--) {
          const ms = zw(R, 260, 400),
            q = V.f * zw(R, 0.96, 1.04),
            v = zw(R, 0.75, 1),
            am = [zw(R, 105, 150), 0.75];
          for (const [f, a, g] of [
            [1700, 0.62, 4.2],
            [2850, 1, 4],
            [4300, 0.6, 4.5],
            [5900, 0.16, 4],
          ])
            P.n(
              t,
              [
                [0, f * q * 0.92, 0],
                [14, f * q * 1.05, 1],
                [ms * 0.6, f * q, 0.9],
                [ms - 40, f * q * 0.93, 0.7],
                [ms, f * q * 0.88, 0],
              ],
              { v: a * v, q: g, am }
            );
          P.p(
            t,
            [
              [0, 1350 * q, 0],
              [16, 1560 * q, 0.5],
              [ms * 0.7, 1480 * q, 0.4],
              [ms, 1300 * q, 0],
            ],
            { h: [0.8, 0.7, 0.4, 0.2], rau: 0.8, am, v: 0.5 * v }
          );
          t += ms / 1000 + zw(R, 0.09, 0.34);
        }
      },
      pause: { morgen: [18, 80], tag: [20, 110], abend: [30, 120], herbst: [12, 60], ruf: [18, 90] },
    },
    rabenkraehe: {
      name: 'Rabenkrähe',
      db: 2,
      hoch: 1,
      weit: true,
      lernt: R => ({ f: zw(R, 345, 415) }),
      singt(P, R, V) {
        // „kraah, kraah“: the throat buzzes round 380 Hz, what one hears is the mouth’s 1.9 kHz
        let t = 0.02;
        const T0 = zw(R, 0.68, 0.84);
        for (let i = gz(R, 2, 5); i > 0; i--) {
          const ms = zw(R, 380, 520),
            f = V.f * zw(R, 0.97, 1.03),
            am = [zw(R, 58, 78), 0.5];
          P.p(
            t,
            [
              [0, f * 0.9, 0],
              [30, f * 1.03, 0.9],
              [ms * 0.6, f, 1],
              [ms - 40, f * 0.94, 0.8],
              [ms, f * 0.88, 0],
            ],
            {
              h: [2.2, 3.6, 5.2, 5.6, 3.4, 1.6, 0.8, 0.5, 0.35, 0.3],
              am,
              rau: 0.7,
              jit: 0.05,
              v: 0.13,
            }
          );
          P.n(
            t,
            [
              [0, 1700, 0],
              [30, 1950, 1],
              [ms * 0.7, 1880, 0.85],
              [ms, 1700, 0],
            ],
            { v: 0.55, q: 3.2, am }
          );
          P.n(
            t,
            [
              [0, 5900, 0],
              [30, 6200, 1],
              [ms * 0.7, 6000, 0.8],
              [ms, 5700, 0],
            ],
            { v: 0.09, q: 3.5, am }
          );
          t += T0 * zw(R, 0.95, 1.08);
        }
      },
      pause: { morgen: [12, 60], tag: [20, 110], abend: [14, 70], herbst: [14, 80], ruf: [18, 100] },
    },
    waldkauz: {
      name: 'Waldkauz',
      db: 2,
      hoch: 0.8,
      nacht: true,
      lernt: R => ({ f: zw(R, 830, 930), frau: R() < 0.3 }),
      singt(P, R, V, o) {
        const H = [0.09, 0.16, 0.05, 0.02];
        let t = 0.05;
        if (V.frau || o.lage === 'ruf') {
          // the female: „ku-witt“
          for (let i = gz(R, 1, 4); i > 0; i--, t += zw(R, 0.9, 2.2)) {
            P.p(
              t,
              [
                [0, 1100, 0],
                [30, 1350, 0.6],
                [80, 1250, 0],
              ],
              { h: [0.4, 0.3], rau: 0.25, v: 0.7 }
            );
            P.p(
              t + 0.1,
              [
                [0, 1500, 0],
                [40, 2300, 1],
                [120, 2900, 0.9],
                [190, 2300, 0],
              ],
              { h: [0.5, 0.25, 0.1], rau: 0.3, v: 0.8 }
            );
          }
          return;
        }
        // „huuuh“ – a long breath of silence – „hu, hu-hu-hu-huuuuh“
        const f = V.f * V.st * zw(R, 0.99, 1.01);
        P.p(
          t,
          [
            [0, f * 0.93, 0],
            [55, f * 1.04, 0.85],
            [300, f * 1.02, 1],
            [620, f * 0.93, 0.6],
            [820, f * 0.86, 0],
          ],
          { h: H, rau: 0.07 }
        );
        t += zw(R, 3.0, 4.6);
        P.p(
          t,
          [
            [0, f * 0.88, 0],
            [40, f * 0.95, 0.4],
            [130, f * 0.9, 0],
          ],
          { h: H }
        );
        t += zw(R, 0.6, 0.85);
        // the quivering last call: pulses that run together into one falling note
        const n = gz(R, 4, 6);
        for (let i = 0; i < n; i++) {
          P.p(
            t,
            [
              [0, f * 0.94, 0],
              [22, f * 1.03, 0.65],
              [60, f, 0.55],
              [92, f * 0.96, 0],
            ],
            { h: H }
          );
          t += zw(R, 0.082, 0.098);
        }
        P.p(
          t - 0.02,
          [
            [0, f * 0.97, 0],
            [40, f * 1.03, 0.95],
            [420, f, 1],
            [800, f * 0.92, 0.5],
            [1080, f * 0.86, 0],
          ],
          { h: H, am: [11, 0.18], rau: 0.06 }
        );
      },
      pause: { morgen: [14, 50], tag: [60, 200], abend: [14, 50], herbst: [12, 45], ruf: [25, 90] },
    },
    kranich: {
      name: 'Kraniche',
      db: 4,
      hoch: 1,
      zug: true, // a flock passing over
      lernt: R => ({ F: Array.from({ length: 7 }, () => [zw(R, 640, 900), zw(R, 26, 36), zw(R, 0.9, 1.1)]) }),
      singt(P, R, V, o) {
        // a piece of a flock: many throats at once, near and far; in autumn the thin whistling of the young among them
        const s = o.sek || 7,
          n = Math.round((o.n || 4.2) * s);
        for (let i = 0; i < n; i++) {
          const [f0, r, k] = aus(R, V.F),
            f = f0 * zw(R, 0.96, 1.05),
            ms = zw(R, 260, 720) * k,
            t = R() * Math.max(0.1, s - ms / 1000),
            v = 0.12 + 0.88 * Math.pow(R(), 2.2);
          if (o.jung && R() < 0.22) {
            const g = zw(R, 2500, 3100);
            P.p(t, haken(g * 0.9, g, g * 0.86, zw(R, 130, 240)), { v: v * 0.35 });
            continue;
          }
          // „krrruh“: a horn note, chopped thirty times a second, that jumps up at its start
          P.p(
            t,
            [
              [0, f * 0.72, 0],
              [40, f * 0.96, 0.7],
              [110, f * 1.06, 1],
              [ms * 0.7, f * 1.02, 0.9],
              [ms, f * 0.9, 0],
            ],
            {
              h: [1.1, 0.95, 0.6, 0.35, 0.18, 0.08],
              am: [r, 0.72],
              rau: 0.22,
              v: v * 0.4,
            }
          );
        }
      },
      pause: { morgen: [0, 0], tag: [0, 0], abend: [0, 0], herbst: [0, 0], ruf: [0, 0] },
    },
    feldlerche: {
      name: 'Feldlerche',
      db: -2,
      hoch: 1,
      himmel: true, // sings on the wing, high over the fields
      lernt: R => ({ k: gz(R, 0, 9999) }),
      singt(P, R, V) {
        // on and on without a breath: rows of the same small note, now high, now low
        let t = 0.02;
        const bis = zw(R, 5, 8);
        while (t < bis) {
          const f = lw(R, 2300, 6300),
            b = lw(R, 1.1, 1.5),
            d = zw(R, 0.042, 0.115),
            n = gz(R, 3, 10),
            s = gz(R, 0, 2),
            v = zw(R, 0.45, 0.9);
          for (let i = 0; i < n; i++, t += d)
            P.p(
              t,
              s === 0
                ? zieh(f * b, f / b, d * 700)
                : s === 1
                  ? zieh(f / b, f * b, d * 700)
                  : haken(f, f * b, f * 0.95, d * 720),
              { v: v * zw(R, 0.9, 1), h: [0.03] }
            );
          t += R() < 0.3 ? zw(R, 0.02, 0.09) : 0.004;
        }
      },
      pause: { morgen: [0.05, 0.6], tag: [0.05, 0.8], abend: [0.1, 1.5], herbst: [20, 60], ruf: [20, 60] },
    },
    mauersegler: {
      name: 'Mauersegler',
      db: -3,
      hoch: 1,
      himmel: true,
      dach: true,
      lernt: R => ({ f: zw(R, 4600, 5400) }),
      singt(P, R, V) {
        // „srriiih“ past the gable
        let t = 0.02;
        for (let i = gz(R, 1, 4); i > 0; i--) {
          const f = V.f * zw(R, 0.94, 1.08),
            ms = zw(R, 260, 620);
          P.p(
            t,
            [
              [0, f * 0.86, 0],
              [60, f * 1.04, 0.8],
              [ms * 0.6, f, 1],
              [ms, f * 0.85, 0],
            ],
            { v: zw(R, 0.5, 1), fm: [zw(R, 90, 130), 0.09], h: [0.22, 0.1], rau: 0.3 }
          );
          t += zw(R, 0.12, 0.5);
        }
      },
      pause: { morgen: [6, 25], tag: [6, 30], abend: [3, 14], herbst: [60, 200], ruf: [30, 90] },
    },
    rauchschwalbe: {
      name: 'Rauchschwalbe',
      db: -6,
      hoch: 0.8,
      dach: true,
      lernt: R => ({ f: zw(R, 0.94, 1.06) }),
      singt(P, R, V, o) {
        // a bubbling chatter that ends in a snarl and a high squeak
        let t = 0.02;
        if (o.lage === 'ruf') {
          for (let i = gz(R, 1, 3); i > 0; i--, t += zw(R, 0.14, 0.4))
            P.p(t, haken(3400, 5200, 3300, 62), { v: 0.7, h: [0.2] });
          return;
        }
        for (let i = gz(R, 12, 26); i > 0; i--) {
          const f = lw(R, 2600, 5600) * V.f,
            ms = zw(R, 30, 70);
          P.p(t, R() < 0.5 ? haken(f * 0.8, f, f * 0.8, ms) : zieh(f, f * lw(R, 0.65, 1.4), ms), {
            v: zw(R, 0.35, 0.75),
            h: [0.18, 0.06],
            rau: 0.1,
          });
          t += ms / 1000 + zw(R, 0.008, 0.05);
        }
        const n = gz(R, 14, 24);
        for (let i = 0; i < n; i++)
          P.n(
            t + i * 0.0185,
            [
              [0, 3000, 0],
              [2, 3400, 1],
              [12, 2700, 0],
            ],
            { v: 0.42 * (0.4 + (0.6 * i) / n), q: 1.3 }
          );
        P.p(t + n * 0.0185 + 0.01, zieh(4200, 7200, 80), { v: 0.4 });
      },
      pause: { morgen: [3, 10], tag: [5, 20], abend: [6, 22], herbst: [15, 60], ruf: [4, 20] },
    },
  };
  // ---------------- a bird, a strophe, its sound ----------------
  function vogel(art, seed) {
    const A = ARTEN[art];
    if (!A) return null;
    const R = zufall(seed * 7919 + art.length * 131 + art.charCodeAt(0) * 17 + art.charCodeAt(2));
    for (let i = 0; i < 5; i++) R();
    return Object.assign({ art, seed, st: zw(R, 0.965, 1.035), nrS: 0 }, A.lernt(R));
  }
  function strophe(V, R, o = {}) {
    const P = neu();
    ARTEN[V.art].singt(P, R, V, Object.assign({ lage: 'tag' }, o));
    P.dauer += 0.03;
    P.art = V.art;
    P.db = ARTEN[V.art].db;
    P.seed = Math.floor(R() * 1e9);
    V.nrS++;
    return P;
  }
  const jetzt = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  // the pause before the next one, in seconds
  function pause(art, lage, R) {
    const p = ARTEN[art].pause[lage] || ARTEN[art].pause.tag;
    return lw(R, Math.max(0.05, p[0]), Math.max(0.06, p[1]));
  }
  // stroke by stroke: weiter(ms) works that long (one stroke at least) and says whether it is done
  function rechner(P) {
    const x = new Float32Array(Math.ceil(P.dauer * SR)),
      R = zufall(P.seed);
    let i = 0,
      j = 0,
      mx = 0,
      pk = 0,
      fertig = !P.S.length;
    const eins = q => {
      if (q[0] === 0) strich(x, R, q[1], q[2], q[3]);
      else if (q[0] === 1) hauch(x, R, q[1], q[2], q[3]);
      else T.mode(x, q[1], q[2], q[3], q[4], q[5]);
    };
    return {
      x,
      get fertig() {
        return fertig;
      },
      weiter(ms = 1e9) {
        const t0 = jetzt();
        while (i < P.S.length) {
          eins(P.S[i++]);
          if (jetzt() - t0 >= ms) return false;
        }
        // how loud its loudest 50 ms are (every voice is brought to the same measure when it is played: P.laut), and the peak
        while (!fertig) {
          const e = Math.min(x.length, j + 1600);
          let s = 0;
          for (; j < e; j++) {
            const v = x[j];
            s += v * v;
            if (v > pk) pk = v;
            else if (-v > pk) pk = -v;
          }
          if (s > mx) mx = s;
          if (j >= x.length) {
            P.laut = 10 * Math.log10(Math.max(1e-9, mx / 1600));
            P.spitze = pk;
            fertig = true;
          } else if (jetzt() - t0 >= ms) return false;
        }
        return true;
      },
    };
  }
  function ganz(P) {
    const r = rechner(P);
    r.weiter();
    return r.x;
  }
  return { SR, ARTEN, vogel, strophe, pause, rechner, ganz, zufall, TON: { strich, hauch, ton, zieh, haken, neu } };
})();
if (typeof window !== 'undefined') window.KLANGVOGEL = KLANGVOGEL;
