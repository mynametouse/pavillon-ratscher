// ===================== natur-insekten: who chirps, when, where, and what it sounds like – pure (INSSANGREIN) =====================
// Four singers of a garden at 450 m in southern Thuringia, each with its own instrument: the field cricket before its hole in the short grass
// (May to July: „zri-zri-zri“, nearly a pure tone at 4.6 kHz), the great green bush-cricket up in a shrub (from July: a whirr of double strokes,
// half a night long), the dark bush-cricket in the hedge (from the end of July: a single „zrit“, answered by its neighbour) and the meadow
// grasshopper by day (a scraping verse of a second). They live in fixed places – the same cricket in the same spot every evening – and whoever
// comes near makes them stop: at once, the nearest first; one stands still for a while and they begin again, softly.
// No three.js, no DOM, no sound graph: places, silence and the waves as plain numbers (tiere/insekten_sang.js plays them).
//   INSSANGREIN.SAENGER[id]             name, latin, year, hours (24 = midnight, 25 = one in the morning), temperature, shyness (m), loudness, range
//   INSSANGREIN.singt(id, L)            0–1: how much this kind sings now; L as in INSREIN.aktiv ({ doy, el, T, regen, wind, min })
//   INSSANGREIN.plaetze(x, y, wo, ids)  the singers round (x, y): [{ id, key, x, y, h, k, gr }]; wo(id, x, y) → 0–1 how well the place suits
//   INSSANGREIN.stille(s, d, v, dt, R)  the singer s (its fields ruhe, an) with somebody d metres away moving v m/s → 0–1 how loud it is
//   INSSANGREIN.welle(art, sr, R)       Float32Array: a loop ('grille', 'heupferd') or a single call ('strauch0' … '2', 'huepfer0' … '2');
//   INSSANGREIN.weben(art, sr, R)       the same as an iterator: a piece of a millisecond or so with each next(), the wave as its return value
import { INSREIN } from './insekten_rein.js';
export const INSSANGREIN = (() => {
  const { trapez, sst } = INSREIN,
    TAU = Math.PI * 2,
    hyp = Math.hypot,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    h01 = (a, b, c = 0) => {
      const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
      return s - Math.floor(s);
    };
  // jahr: [first day, in number from, until, last day] · zeit: [from, full, until, end, share] in hours of the day (over midnight: 24 +) ·
  // el: the sun's height it needs · T: [none below, full from] °C · scheu: how near one may come (m) · laut: beside a bee (1) · weit: heard so far
  // (m) · zelle: one place in a square of so many metres, dicht: how many of the suitable squares are taken · hoch: how high it sits (m)
  const SAENGER = {
    grille: {
      name: 'Feldgrille',
      latin: 'Gryllus campestris',
      jahr: [126, 140, 194, 214],
      zeit: [
        [8.5, 10.5, 18, 20, 0.5],
        [18.5, 20.2, 24.2, 25.6, 1],
      ],
      T: [10, 14.5],
      wind: [5, 9],
      scheu: 5.2,
      laut: 0.03,
      weit: 34,
      ref: 5.5,
      zelle: 9,
      dicht: 0.55,
      hoch: [0.012, 0.012],
      text: 'Vor ihrer Höhle singt die Feldgrille mit den Flügeln. Sie spürt Schritte im Boden und verstummt, ehe man sie sieht.',
      wo: 'In kurzem, sonnigem Gras; jede hat ihre eigene Höhle.',
      wann: 'Mai bis Juli, an warmen Tagen und bis nach Mitternacht.',
    },
    heupferd: {
      name: 'Grünes Heupferd',
      latin: 'Tettigonia viridissima',
      jahr: [186, 202, 262, 290],
      zeit: [
        [13, 15.5, 19, 20, 0.35],
        [18.5, 20.3, 24.4, 26, 1],
      ],
      T: [11, 15],
      wind: [5, 9],
      scheu: 3.6,
      laut: 0.024,
      weit: 40,
      ref: 7,
      zelle: 13,
      dicht: 0.5,
      hoch: [0.7, 2.3],
      text: 'Das Grüne Heupferd wird mit Flügeln fünf Zentimeter lang und singt die halbe Nacht vom selben Zweig.',
      wo: 'In Hecken, Büschen und hohen Stauden, oft über Kopfhöhe.',
      wann: 'Juli bis Anfang Oktober, vom Nachmittag bis nach Mitternacht.',
    },
    strauch: {
      name: 'Gewöhnliche Strauchschrecke',
      latin: 'Pholidoptera griseoaptera',
      jahr: [200, 218, 288, 310],
      zeit: [[15.5, 18, 25.5, 28, 1]],
      T: [6, 10],
      wind: [6, 10],
      scheu: 2.4,
      laut: 0.016,
      weit: 14,
      ref: 2.6,
      zelle: 6,
      dicht: 0.6,
      hoch: [0.15, 0.7],
      text: 'Ein kurzes „zrit“ aus der Hecke, und die Nachbarin antwortet: Strauchschrecken singen im Wechsel.',
      wo: 'In Hecken, Brombeeren und Brennnesseln, tief am Boden.',
      wann: 'Ende Juli bis in den November, auch in kühlen Nächten.',
    },
    huepfer: {
      name: 'Gemeiner Grashüpfer',
      latin: 'Pseudochorthippus parallelus',
      jahr: [172, 192, 268, 294],
      zeit: [[8, 10, 18.5, 20, 1]],
      el: [8, 18],
      T: [15, 20],
      wind: [6, 10],
      sonne: 0.6,
      scheu: 1.5,
      laut: 0.02,
      weit: 15,
      ref: 3,
      zelle: 4.5,
      dicht: 0.6,
      hoch: [0.05, 0.2],
    },
  };
  function singt(id, L) {
    const A = SAENGER[id];
    if (!A || !L) return 0;
    let k = trapez(L.doy, A.jahr[0], A.jahr[1], A.jahr[2], A.jahr[3]);
    if (k <= 0) return 0;
    let h = (((L.min === undefined ? 720 : L.min) / 60) % 24) + 0,
      z = 0;
    for (const [a, b, c, d, s] of A.zeit) for (const q of [h, h + 24]) z = Math.max(z, trapez(q, a, b, c, d) * s);
    k *= z;
    if (A.el) k *= sst(A.el[0], A.el[1], L.el);
    k *= sst(A.T[0], A.T[1], L.T);
    k *= 1 - sst(0.02, 0.2, L.regen || 0);
    k *= 1 - sst(A.wind[0], A.wind[1], L.wind || 0);
    if (A.sonne) k *= 1 - A.sonne * sst(0.4, 0.95, L.wolken || 0);
    return k < 0.02 ? 0 : k;
  }

  // ---------------- where they live ----------------
  // every kind has its own net of squares; in a square at most one, always in the same spot (the net is fixed to the ground)
  function plaetze(x, y, wo, ids = Object.keys(SAENGER)) {
    const L = [];
    for (const id of ids) {
      const A = SAENGER[id],
        q = A.zelle,
        n0 = id.length * 17 + id.charCodeAt(1),
        r = A.weit;
      for (let i = Math.floor((x - r) / q); i <= Math.floor((x + r) / q); i++)
        for (let j = Math.floor((y - r) / q); j <= Math.floor((y + r) / q); j++) {
          if (h01(i, j, n0) > A.dicht) continue;
          // three spots tried in the square, the first that suits
          for (let t = 0; t < 3; t++) {
            const px = (i + 0.1 + 0.8 * h01(i, j, n0 + 3 + t * 7)) * q,
              py = (j + 0.1 + 0.8 * h01(i, j, n0 + 5 + t * 7)) * q;
            if (wo(id, px, py) <= h01(i, j, n0 + 9)) continue;
            // (the spot is the square's, wherever one stands: only then whether it is near enough)
            if (hyp(px - x, py - y) > r) break;
            const k = h01(i, j, n0 + 11);
            L.push({
              id,
              key: id + ':' + i + ':' + j,
              x: px,
              y: py,
              h: A.hoch[0] + (A.hoch[1] - A.hoch[0]) * h01(i, j, n0 + 13),
              k,
              // (no two alike: a bigger one sings a little lower and slower)
              gr: 0.94 + 0.12 * h01(i, j, n0 + 15),
              ruhe: 0,
              an: 0.7 + 0.3 * k,
            });
            break;
          }
        }
    }
    return L;
  }

  // ---------------- silence ----------------
  // who walks up is noticed at the edge of the singer's shyness, louder steps a little sooner; it stays silent as long as somebody moves near it and for a
  // while after, then it begins again softly
  function stille(s, d, v, dt, R) {
    const A = SAENGER[s.id],
      r = A.scheu * (1 + clamp((v - 1.4) * 0.12, 0, 0.35));
    if (d < r && v > 0.22) {
      if (!(s.ruhe > 0)) s.ruhe = 9 + R() * 15;
      s.an = 0;
    }
    if (s.ruhe > 0) {
      s.ruhe -= d < r ? (v > 0.22 ? 0 : dt) : dt * 2;
      s.an = 0;
      return 0;
    }
    s.an = Math.min(1, s.an + dt * 0.22);
    // the first strokes are timid
    return s.an < 0.12 ? 0.35 : 0.35 + 0.65 * s.an;
  }

  // ---------------- the waves ----------------
  const gauss = R => Math.sqrt(-2 * Math.log(Math.max(1e-6, R()))) * Math.cos(TAU * R());
  // a band of noise: two simple resonances one after the other
  function* band(d, sr, f, q) {
    for (let k = 0; k < 2; k++) {
      const w = (TAU * f) / sr,
        al = Math.sin(w) / (2 * q),
        a0 = 1 + al,
        b0 = al / a0,
        a1 = (-2 * Math.cos(w)) / a0,
        a2 = (1 - al) / a0;
      let x1 = 0,
        x2 = 0,
        y1 = 0,
        y2 = 0;
      for (let i = 0; i < d.length; i++) {
        const x = d[i],
          y = b0 * (x - x2) - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        d[i] = y;
        if ((i & 16383) === 16383) yield;
      }
    }
    return d;
  }
  const norm = (d, m) => {
    let x = 1e-9;
    for (let i = 0; i < d.length; i++) x = Math.max(x, Math.abs(d[i]));
    for (let i = 0; i < d.length; i++) d[i] *= m / x;
    return d;
  };
  const WELLE = {
    // chirps of three or four strokes of the wing, three chirps a second, each stroke 19 ms of a nearly pure tone that falls a hair; now and
    // then it draws breath. The loop begins and ends in silence
    *grille(sr, R) {
      const dauer = 7.6,
        d = new Float32Array(Math.floor(sr * dauer));
      let t = 0.05;
      while (t < dauer - 0.34) {
        const n = R() < 0.72 ? 3 : 4,
          st = 0.85 + R() * 0.2;
        for (let i = 0; i < n; i++) {
          const t0 = t + i * 0.0365 + gauss(R) * 0.0006,
            len = 0.0185 + i * 0.0008,
            A = [0.55, 0.85, 1, 0.9][i] * st,
            i0 = Math.floor(t0 * sr),
            m = Math.floor(len * sr);
          let ph = 0;
          for (let k = 0; k < m && i0 + k < d.length; k++) {
            const u = k / m,
              f = 4640 * (1.012 - 0.03 * u),
              e = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.9);
            ph += (TAU * f) / sr;
            d[i0 + k] += A * e * (Math.sin(ph) + 0.07 * Math.sin(2 * ph + 0.6) + 0.02 * Math.sin(3 * ph));
          }
        }
        t += n * 0.0365 + 0.2 + gauss(R) * 0.008 + (R() < 0.07 ? 0.35 + R() * 0.5 : 0);
        yield;
      }
      return norm(d, 0.95);
    },
    // double strokes, twelve pairs a second, each a burst of tooth on file: noise about 8.5 kHz; it swells and sinks a little as the head turns
    *heupferd(sr, R) {
      const dauer = 4.4,
        n = Math.floor(sr * dauer),
        d = new Float32Array(n),
        paare = Math.round(dauer * 12.2),
        T = dauer / paare;
      for (let i = 0; i < n; i++) {
        d[i] = R() * 2 - 1;
        if ((i & 32767) === 32767) yield;
      }
      yield* band(d, sr, Math.min(8600, sr * 0.36), 1.5);
      norm(d, 1);
      yield;
      const env = new Float32Array(n);
      for (let p = 0; p < paare; p++) {
        const j = gauss(R) * 0.0016,
          s = 0.86 + R() * 0.14;
        for (const [o, l, a] of [
          [0.004, 0.021, 0.62],
          [0.031, 0.03, 1],
        ]) {
          const i0 = Math.floor((p * T + o + j) * sr),
            m = Math.floor(l * sr);
          for (let k = 0; k < m; k++) {
            const i = i0 + k;
            if (i < 0 || i >= n) continue;
            const u = k / m;
            // quick on, a soft end, the teeth in it
            env[i] = a * s * Math.min(1, u * 9) * Math.pow(1 - u, 0.55) * (0.72 + 0.28 * Math.sin(u * 40 + p));
          }
        }
        if (p % 6 === 5) yield;
      }
      for (let i = 0; i < n; i++) {
        d[i] *= env[i] * (0.86 + 0.14 * Math.sin((i / n) * TAU * 2 + 1));
        if ((i & 32767) === 32767) yield;
      }
      return norm(d, 0.9);
    },
    // three strokes in a tenth of a second: „zrit“
    *strauch(sr, R, nr) {
      const n = Math.floor(sr * 0.17),
        d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = R() * 2 - 1;
      yield* band(d, sr, Math.min(9400, sr * 0.38), 1.1);
      yield;
      norm(d, 1);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        let e = 0;
        for (let k = 0; k < 3; k++) {
          const t0 = 0.006 + k * (0.033 + nr * 0.0015),
            l = 0.022 + k * 0.006,
            u = (t - t0) / l;
          if (u > 0 && u < 1) e = Math.max(e, [0.5, 0.8, 1][k] * Math.min(1, u * 6) * Math.pow(1 - u, 0.7));
        }
        d[i] *= e;
      }
      return norm(d, 0.9);
    },
    // a verse of ten or so strokes of the leg over the wing, rushing, louder towards its end
    *huepfer(sr, R, nr) {
      const verse = 8 + nr * 2,
        T = 0.105 + nr * 0.012,
        n = Math.floor(sr * (verse * T + 0.06)),
        d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = R() * 2 - 1;
      yield* band(d, sr, Math.min(6800, sr * 0.33), 0.7);
      yield;
      norm(d, 1);
      for (let i = 0; i < n; i++) {
        const t = i / sr,
          v = Math.floor(t / T),
          u = (t - v * T) / (T * 0.74);
        if (v >= verse || u >= 1) d[i] = 0;
        else
          d[i] *=
            (0.25 + (0.75 * v) / (verse - 1)) *
            Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.2) *
            (0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * (4 + nr))));
      }
      return norm(d, 0.9);
    },
  };
  function weben(art, sr, R) {
    const m = /^([a-z]+?)(\d?)$/.exec(art);
    return m && WELLE[m[1]] ? WELLE[m[1]](sr, R, +(m[2] || 0)) : null;
  }
  function welle(art, sr, R) {
    const g = weben(art, sr, R);
    for (;;) {
      const q = g ? g.next() : { done: true, value: null };
      if (q.done) return q.value;
    }
  }
  // how loud at d metres (the ear between the singer and the wind: it thins out quicker than by distance alone)
  const laut = (id, d) => {
    const A = SAENGER[id];
    return d > A.weit ? 0 : (A.laut / (1 + (d / A.ref) * (d / A.ref))) * (1 - sst(A.weit * 0.7, A.weit, d));
  };
  // cold makes them slow: strokes and pitch against a mild evening (18 °C)
  const tempo = T => clamp(1 + (T - 18) * 0.016, 0.8, 1.14);
  return { SAENGER, singt, plaetze, stille, welle, weben, laut, tempo };
})();
if (typeof window !== 'undefined') window.INSSANGREIN = INSSANGREIN;
