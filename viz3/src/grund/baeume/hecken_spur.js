// ===================== planer: the net's map of a photo becomes hedges (HECKENSPUR, pure) =====================
// The map (hecken_netz.js) says for every half metre how much it looks like a hedge. Every cell votes for the lines that run through it; along the best line the stretch is taken that has
// most to say for itself (a gate does not end a hedge, a drive does), its width is what the cells across add up to, then its cells are gone and the next line is looked for.
// What runs along the border runs exactly along it: so people plant, and so it looks right on the plan.
//   HECKENSPUR.suche(K) → [{ a: [x, y], b: [x, y], breite, s, l }]      metres of the property; s 0 … 1: about how often such a hedge is one
//   HECKENSPUR.anGrenze(L, ring) → the same hedges; what runs along the border runs exactly along it
//   HECKENSPUR.seite(K, line) → { anteil, s, abstand, breite }        a side of the border: the part of it along which the photo shows a hedge, how sure, how far beside the line it runs
//                                                                     (metres, positive: to the left of the way the line runs)
//   HECKENSPUR.ecken(Z) → Z             those along two sides that nearly meet close the corner; Z: [{ p: [[x, y] …], breite, … }]
//   HECKENSPUR.ohne(K, houses) → the map without what lies on them: a flat roof's parapet looks like a hedge
//   HECKENSPUR.wert(K, x, y) → 0 … 1       the map at a place, between its cells
import { GBFORM } from '../../gbau/gb_form.js';
export const HECKENSPUR = (() => {
  const { min, max, abs, hypot, floor, ceil, round, sin, cos, exp, PI } = Math,
    AB = 0.3, // cells below say nothing
    LOHN = 0.42, // what a metre of a stretch must show to be worth having …
    LEER = 0.2, // … and what is not even this, over so many metres, is a drive: there a hedge ends. A garden gate is narrower
    TOR = 1.9,
    KURZ = 2.5, // m: shorter is a bush
    WINKEL = 72, // directions
    SPALT = 0.5, // m between two parallel lines
    NAH = 0.8, // m: so far beside the line a cell still belongs to it
    BEI = 2, // m: a hedge that far from the border is the border's
    ECKE = 2.5, // m: hedges of two sides that end so near to each other meet at the corner
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function wert(K, x, y) {
    const u = clamp((x - K.x0) / K.m - 0.5, 0, K.b - 1.001),
      v = clamp((K.y0 - y) / K.m - 0.5, 0, K.h - 1.001),
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      p = j * K.b + i,
      r = K.b > 1 ? 1 : 0,
      d = K.h > 1 ? K.b : 0;
    return (1 - b) * ((1 - a) * K.P[p] + a * K.P[p + r]) + b * ((1 - a) * K.P[p + d] + a * K.P[p + d + r]);
  }
  function ohne(K, haeuser) {
    const P = Float32Array.from(K.P);
    for (const { grundriss } of haeuser) {
      const [x0, x1, y0, y1] = GBFORM.kasten(grundriss),
        i0 = max(0, floor((x0 - K.x0) / K.m)),
        i1 = min(K.b - 1, floor((x1 - K.x0) / K.m)),
        j1 = min(K.h - 1, floor((K.y0 - y0) / K.m));
      for (let j = max(0, floor((K.y0 - y1) / K.m)); j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          if (GBFORM.abstand(grundriss, K.x0 + (i + 0.5) * K.m, K.y0 - (j + 0.5) * K.m) > -0.2) P[j * K.b + i] = 0;
    }
    return { ...K, P };
  }
  // the stretch of a row of numbers with the greatest sum over what it costs. It ends where nothing at all stands for as long as a car is wide (weit: so many of the numbers)
  function strecke(Z, preis, weit) {
    let best = { v: 0, i: 0, j: -1 },
      s = 0,
      von = 0,
      leer = 0;
    for (let i = 0; i < Z.length; i++) {
      s += Z[i] - preis;
      leer = Z[i] < LEER ? leer + 1 : 0;
      if (s <= 0 || leer >= weit) ((s = 0), (von = i + 1));
      else if (s > best.v) best = { v: s, i: von, j: i };
    }
    return best;
  }
  // along a line through p with the direction (c, s): what the map shows every half cell, the best of three close together
  function profil(Q, p, c, s, von, bis, m) {
    const Z = [];
    for (let t = von; t <= bis; t += m) {
      const x = p[0] + c * t,
        y = p[1] + s * t;
      Z.push(max(wert(Q, x, y), wert(Q, x - s * 0.35, y + c * 0.35), wert(Q, x + s * 0.35, y - c * 0.35)));
    }
    return Z;
  }

  function suche(K, { hoechstens = 80 } = {}) {
    const Q = { ...K, P: Float32Array.from(K.P) },
      { b, h, m } = K,
      cx = K.x0 + (b * m) / 2,
      cy = K.y0 - (h * m) / 2,
      R = hypot(b, h) * m,
      N = ceil(R / SPALT) + 4,
      CS = Array.from({ length: WINKEL }, (_, t) => [cos((t * PI) / WINKEL), sin((t * PI) / WINKEL)]),
      S = new Float32Array(WINKEL * N),
      stimme = (i, w) => {
        const x = ((i % b) + 0.5) * m - (b * m) / 2,
          y = (h * m) / 2 - (floor(i / b) + 0.5) * m;
        for (let t = 0; t < WINKEL; t++) S[t * N + round((y * CS[t][0] - x * CS[t][1]) / SPALT + N / 2)] += w;
      },
      aus = [];
    for (let i = 0; i < b * h; i++) if (Q.P[i] >= AB) stimme(i, Q.P[i]);
    for (let mal = 0; mal < 3 * hoechstens && aus.length < hoechstens; mal++) {
      // the lines with the most votes, and of each the stretch
      const T = [];
      for (let k = 0; k < S.length; k++) {
        if (S[k] < 2 || (T.length === 12 && S[k] <= T[11][0])) continue;
        T.push([S[k], k]);
        T.sort((p, q) => q[0] - p[0]);
        if (T.length > 12) T.pop();
      }
      let best = null;
      for (const [, k] of T) {
        const t = floor(k / N),
          [c, s] = CS[t],
          r = ((k % N) - N / 2) * SPALT,
          p = [cx - s * r, cy + c * r],
          z = strecke(profil(Q, p, c, s, -R / 2, R / 2, m), LOHN, TOR / m);
        if (z.j >= z.i && (!best || z.v > best.v))
          best = { v: z.v, p, c, s, von: z.i * m - R / 2, bis: z.j * m - R / 2 };
      }
      if (!best) break;
      // laid through its cells: their middle and their direction, twice
      let { p, c, s, von, bis } = best;
      for (let r = 0; r < 3; r++) {
        let [g, x, y, xx, xy, yy] = [0, 0, 0, 0, 0, 0];
        for (let t = von - 0.25; t <= bis + 0.25; t += m / 2)
          for (let o = -1.25; o <= 1.25; o += m / 2) {
            const u = p[0] + c * t - s * o,
              v = p[1] + s * t + c * o,
              w = max(0, wert(Q, u, v) - AB);
            ((g += w), (x += w * u), (y += w * v), (xx += w * u * u), (xy += w * u * v), (yy += w * v * v));
          }
        if (!(g > 0)) break;
        ((x /= g), (y /= g));
        const w = 0.5 * Math.atan2(2 * (xy / g - x * y), xx / g - x * x - (yy / g - y * y));
        if (bis - von >= 2 && abs(cos(w) * c + sin(w) * s) > 0.94) {
          const f = cos(w) * c + sin(w) * s < 0 ? -1 : 1;
          ((c = f * cos(w)), (s = f * sin(w)));
        }
        const l = (bis - von) / 2 + 3;
        p = [x, y];
        const z = strecke(profil(Q, p, c, s, -l, l, m / 2), LOHN, (2 * TOR) / m);
        if (z.j < z.i) break;
        ((von = (z.i * m) / 2 - l), (bis = (z.j * m) / 2 - l));
      }
      // what the cells across add up to
      let quer = 0,
        n = 0,
        hoch = 0;
      for (let t = von; t <= bis; t += m, n++) {
        let z = 0;
        for (let o = -2; o <= 2; o += 0.25) z += clamp(wert(Q, p[0] + c * t - s * o, p[1] + s * t + c * o) * 2 - 0.5, 0, 1) * 0.25; // prettier-ignore
        quer += z;
        hoch += max(0, ...profil(Q, [p[0] + c * t, p[1] + s * t], c, s, 0, 0, 1));
      }
      const l = bis - von,
        breite = clamp(quer / max(1, n), 0.6, 3),
        a = [p[0] + c * von, p[1] + s * von],
        e = [p[0] + c * bis, p[1] + s * bis];
      if (l >= KURZ && l >= 1.6 * breite)
        aus.push({ a, b: e, breite: wahr(breite), roh: breite, l, hoch: hoch / max(1, n) });
      // its cells are gone
      const weit = max(NAH, breite / 2 + 0.6);
      let da = 0;
      const [i0, i1] = [min(a[0], e[0]) - 2.5, max(a[0], e[0]) + 2.5].map(x => clamp(floor((x - K.x0) / m), 0, b - 1)),
        [j0, j1] = [max(a[1], e[1]) + 2.5, min(a[1], e[1]) - 2.5].map(y => clamp(floor((K.y0 - y) / m), 0, h - 1));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const q = j * b + i;
          if (!(Q.P[q] > 0)) continue;
          const x = K.x0 + (i + 0.5) * m - p[0],
            y = K.y0 - (j + 0.5) * m - p[1],
            t = x * c + y * s,
            o = abs(y * c - x * s);
          if (o > weit || t < von - 0.4 || t > bis + 0.4) continue;
          if (Q.P[q] >= AB) (stimme(q, -Q.P[q]), da++);
          Q.P[q] = 0;
        }
      if (!da) break;
    }
    for (const q of aus) q.s = sicher(q);
    return aus;
  }
  // the map blurs a hedge to nearly two metres, whatever it is. Those the laser has met there are 0.9 to 1.2 m wide (the middle half 0.9 to 1.4)
  const wahr = b => clamp(0.6 + 0.33 * b, 0.8, 1.2);
  // how clear it is on the map, how wide there, and that hedges stand along borders: fitted to 1,600 lines in windows that were kept out of the lessons (tools/planer/hecken/).
  // The first number is 0.85 lower than the fit's: „sure“ (0.5 and more) are those of which at least seven in ten are right, a wrong one costs more than a question
  let GEWICHT = [-5.45, 5.1, 0.45, 1.3];
  const sicher = q =>
    1 / (1 + exp(-(GEWICHT[0] + GEWICHT[1] * q.hoch + GEWICHT[2] * q.roh + (q.grenze ? GEWICHT[3] : 0))));

  // ---------------- the border ----------------
  function anGrenze(L, G) {
    return L.map(q => {
      const [ux, uy] = [(q.b[0] - q.a[0]) / q.l, (q.b[1] - q.a[1]) / q.l];
      let best = null;
      G.forEach((g, i) => {
        const e = G[(i + 1) % G.length],
          l = hypot(e[0] - g[0], e[1] - g[1]) || 1e-9,
          [c, s] = [(e[0] - g[0]) / l, (e[1] - g[1]) / l],
          lage = p => [(p[0] - g[0]) * c + (p[1] - g[1]) * s, (p[1] - g[1]) * c - (p[0] - g[0]) * s],
          [A, B] = [lage(q.a), lage(q.b)],
          mit = min(l, max(A[0], B[0])) - max(0, min(A[0], B[0])); // (so many metres beside this piece of the border)
        if (abs(ux * c + uy * s) < 0.985 || max(abs(A[1]), abs(B[1])) > BEI || mit < 0.6 * min(l, q.l)) return;
        if (!best || mit > best.mit) best = { mit, g, c, s, A, B, o: (A[1] + B[1]) / 2 };
      });
      if (!best) return q;
      const { g, c, s, A, B, o } = best,
        ort = t => [g[0] + c * t - s * o, g[1] + s * t + c * o];
      return { ...q, a: ort(A[0]), b: ort(B[0]), grenze: true, s: sicher({ ...q, grenze: true }) };
    });
  }
  // hedges along two sides that both end near the corner between them close it: each goes on to the outer edge of the other. Z: [{ p: [[x, y] …], breite }]
  function ecken(Z) {
    const Q = Z.map(z => ({ ...z, p: z.p.map(q => q.slice()) }));
    Q.forEach((z, i) => {
      for (const y of Q.slice(i + 1))
        for (const u of [0, 1])
          for (const v of [0, 1]) {
            const [A, B] = [u ? z.p.slice().reverse() : z.p, v ? y.p.slice().reverse() : y.p], // both begin at the corner
              [a, a1, b, b1] = [A[0], A[1], B[0], B[1]],
              zug = (e, d) => (l => [(d[0] - e[0]) / l, (d[1] - e[1]) / l])(hypot(d[0] - e[0], d[1] - e[1]) || 1e-9),
              [r, t] = [zug(a, a1), zug(b, b1)],
              n = r[0] * t[1] - r[1] * t[0];
            if (hypot(a[0] - b[0], a[1] - b[1]) > ECKE || abs(n) < 0.42) continue;
            const k = ((b[0] - a[0]) * t[1] - (b[1] - a[1]) * t[0]) / n, // where the two lines meet
              m = [a[0] + r[0] * k, a[1] + r[1] * k];
            if (hypot(m[0] - a[0], m[1] - a[1]) > ECKE || hypot(m[0] - b[0], m[1] - b[1]) > ECKE) continue;
            ((a[0] = m[0] - (r[0] * y.breite) / 2), (a[1] = m[1] - (r[1] * y.breite) / 2));
            ((b[0] = m[0] - (t[0] * z.breite) / 2), (b[1] = m[1] - (t[1] * z.breite) / 2));
          }
    });
    return Q;
  }
  function seite(K, L) {
    const O = [];
    for (let o = -BEI; o <= BEI + 0.01; o += 0.25) O.push(o);
    const Z = O.map(() => []);
    for (let i = 1; i < L.length; i++) {
      const [a, e] = [L[i - 1], L[i]],
        l = hypot(e[0] - a[0], e[1] - a[1]) || 1e-9,
        [c, s] = [(e[0] - a[0]) / l, (e[1] - a[1]) / l];
      for (let t = 0.25; t < l; t += 0.5) O.forEach((o, k) => Z[k].push(wert(K, a[0] + c * t - s * o, a[1] + s * t + c * o))); // prettier-ignore
    }
    const n = Z[0].length;
    if (!n) return { anteil: 0, s: 0, abstand: 0, breite: 0 };
    // over three metres along, at one distance: what only crosses the border does not count
    const G = Z.map(z => z.map((_, i) => {
      let q = 0,
        g = 0;
      for (let k = max(0, i - 3); k <= min(n - 1, i + 3); k++) ((q += z[k]), g++);
      return q / g;
    })); // prettier-ignore
    let da = 0,
      s = 0,
      ab = 0,
      br = 0;
    for (let i = 0; i < n; i++) {
      let k = 0;
      for (let j = 1; j < O.length; j++) if (G[j][i] - 0.03 * abs(O[j]) > G[k][i] - 0.03 * abs(O[k])) k = j;
      if (G[k][i] < 0.5) continue;
      // (its middle: that of the cells round it that belong to it)
      let [j0, j1] = [k, k];
      while (j0 > 0 && G[j0 - 1][i] > 0.6 * G[k][i]) j0--;
      while (j1 < O.length - 1 && G[j1 + 1][i] > 0.6 * G[k][i]) j1++;
      da++;
      s += G[k][i];
      ab += (O[j0] + O[j1]) / 2;
      br += (j1 - j0 + 1) * 0.25;
    }
    return { anteil: da / n, s: da ? s / da : 0, abstand: da ? ab / da : 0, breite: da ? clamp(br / da, 0.6, 3) : 0 };
  }
  const setze = g => (GEWICHT = g);
  return { suche, anGrenze, ecken, seite, ohne, wert, setze };
})();
