// ===================== planer, map: which outlines are worth showing (SCHREBERWAHL, pure) =====================
// The net’s maps can be read in more than one way: the piece it holds for the garden under the click, drawn tighter or wider (schreber_umriss.js), and the rectangles its borders make
// (schreber_rechteck.js). Every reading gets a guess how much of the real garden it covers, from what the maps say about it; the best comes first, and of two that mean the same garden only one.
//   SCHREBERWAHL.waehle({ kante, innen, mein, n }, metres a cell, x, y, { viele }) → [{ P: [[x, y] …] in cells, wert }]        [] if nothing looks like a garden
//   SCHREBERWAHL.lesarten(the same) → [{ P, m: its marks, art }] all readings     .GUT what each mark is worth, fitted to drawn gardens (docs/planer/schreber.md)     .deckt(P, Q, n) → 0 … 1
import { GBFORM } from '../../gbau/gb_form.js';
import { SCHREBERRECHTECK } from './schreber_rechteck.js';
import { SCHREBERUMRISS } from './schreber_umriss.js';
export const SCHREBERWAHL = (() => {
  const { min, max, abs, hypot, log, PI } = Math,
    { inhalt } = GBFORM,
    { reihen, drinnen, gemein, seite, leg } = SCHREBERUMRISS,
    ANDERS = 0.72; // two outlines that have more in common than that mean the same garden

  // the outline, each side moved inwards by d cells
  function innerhalb(P, d) {
    const n = P.length,
      s = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0) > 0 ? d : -d,
      S = P.map((a, i) => {
        const b = P[(i + 1) % n],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [a[0] - ((b[1] - a[1]) / l) * s, a[1] + ((b[0] - a[0]) / l) * s, b[0] - a[0], b[1] - a[1]];
      });
    return S.map((q, i) => {
      const p = S[(i + n - 1) % n],
        k = p[2] * q[3] - p[3] * q[2],
        t = abs(k) < 1e-6 ? 0 : ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / k;
      return abs(k) < 1e-6 ? [q[0], q[1]] : [p[0] + t * p[2], p[1] + t * p[3]];
    });
  }
  // what two outlines have in common, of what they cover together; either may have a dent
  function deckt(P, Q, n) {
    const M = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      const y = j + 0.5,
        X = [];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length];
        if (a[1] > y !== b[1] > y) X.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]));
      });
      X.sort((a, b) => a - b);
      for (let k = 0; k + 1 < X.length; k += 2)
        for (let i = max(0, X[k] | 0); i < min(n, X[k + 1] + 1); i++)
          M[j * n + i] += max(0, min(X[k + 1], i + 1) - max(X[k], i));
    }
    return gemein(reihen(M, n), Q);
  }

  // how an outline fits the maps: what it shares with the one garden, what runs along its sides (the weakest two and all), what runs through its inside, how much garden it is at all, its size,
  // its corners, its shape, and how far from its nearest side somebody has clicked
  function merkmale(P, R, K, n, z, x, y) {
    const S = P.map((a, i) => seite(K, n, a, P[(i + 1) % P.length])),
      u = S.reduce((s, q) => s + q[1], 0),
      e = S.reduce((s, q) => s + q[0] * q[1], 0) / u,
      q = S.map(v => v[0]).sort((a, b) => a - b),
      f = inhalt(P),
      k = innerhalb(P, 1.5 / z),
      g = gemein(R.mein, P),
      a = log((f * z * z) / 280),
      rand = min(...P.map((a, i) => { const b = P[(i + 1) % P.length]; return abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / (hypot(b[0] - a[0], b[1] - a[1]) || 1); })); // prettier-ignore
    return [g, e, q[0], q[1], drinnen(R.kante, k) / (inhalt(k) || 1), drinnen(R.innen, P) / f, a, max(0, P.length - 4), min(8, rand * z) / 8, (4 * PI * f) / (u * u), drinnen(R.mein, P) / f, e * g]; // prettier-ignore
  }

  // A corner that lies on a way: where ways meet, many a garden has its corner cut off. The piece of the map that is this garden hardly shows it, the other map does: the tip is no garden at all.
  // There the outline goes along the slanting line that leaves most of the way outside, unless the corner moved inwards would do as well. I: the rows of `innen`, z: metres a cell
  const TIPP = 1.5, // m: how much of the corner is asked
    WEG = 0.35, // … and how little garden has to be in it
    LOHNT = 0.1, // m² of way that the cut keeps out and a moved corner does not
    AB = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5], // m of a side that may fall away
    ZU = [0, 0.25, 0.5, 0.75, 1, 1.5, 2]; // … and by which the corner may move
  function stutze(P, I, z) {
    const gut = Q => (drinnen(I, Q) - inhalt(Q) / 2) * z * z;
    for (let e = P.length - 1; e >= 0 && P.length < 7; e--) {
      const [a, p, b] = [P[(e + P.length - 1) % P.length], P[e], P[(e + 1) % P.length]],
        [u, v] = [a, b].map(q => { const l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l / z, (q[1] - p[1]) / l / z, l * z]; }), // prettier-ignore
        an = (s, t) => [p[0] + u[0] * s + v[0] * t, p[1] + u[1] * s + v[1] * t],
        T = [an(TIPP, 0), p, an(0, TIPP)];
      if (drinnen(I, T) > WEG * inhalt(T)) continue;
      const statt = C => [...P.slice(0, e), ...C, ...P.slice(e + 1)],
        beste = (S, form) => { let r = [-1e9]; for (const s of S) for (const t of S) { const Q = form(s, t), w = Q ? gut(Q) : -1e9; if (w > r[0]) r = [w, Q]; } return r; }, // prettier-ignore
        ab = beste(
          AB,
          (s, t) => s < 0.6 * u[2] && t < 0.6 * v[2] && s <= 3 * t && t <= 3 * s && statt([an(s, 0), an(0, t)])
        );
      if (ab[0] > LOHNT + beste(ZU, (s, t) => statt([an(s, t)]))[0]) P = ab[1];
    }
    return P;
  }

  const DICHT = [0.5, 0.3, 0.7], // how sure a half metre has to be to belong to the garden: the usual, a wider and a tighter reading
    VIELE = 10; // rectangles that are looked at closely
  function lesarten({ kante: K, innen: I, mein, n }, z, x, y) {
    // (a faint haze over the whole colony would blow every outline up)
    const M = mein.map(v => (v > 0.1 ? v : 0)),
      R = { mein: reihen(M, n), kante: reihen(K, n), innen: reihen(I, n) },
      L = [];
    for (const ab of DICHT) {
      const r = leg(M, K, n, x, y, { ab });
      if (r) L.push({ P: r.P, art: 'umriss' });
    }
    let V = [];
    SCHREBERRECHTECK.alle(K, I, n, z, x, y, (f, ...wo) => {
      let w = 0;
      for (let i = 0; i < f.length; i++) w += f[i] * SCHREBERRECHTECK.WERT[i];
      V.push([w, wo]);
    });
    V = V.sort((a, b) => b[0] - a[0]).slice(0, 400).map(([w, wo]) => { const P = SCHREBERRECHTECK.ecken(z, x, y, ...wo); return [w + 0.8 * gemein(R.mein, P), P]; }).sort((a, b) => b[0] - a[0]); // prettier-ignore
    const roh = [];
    for (const [, P] of V) {
      if (roh.length === VIELE) break;
      if (roh.some(q => deckt(q, P, n) > 0.75)) continue;
      roh.push(P);
      L.push({ P: SCHREBERRECHTECK.feile(P, K, n, z), art: 'rechteck' });
    }
    return L.map(k => ({ ...k, m: merkmale(k.P, R, K, n, z, x, y) }));
  }

  // each mark once as it is and once squared, behind a number to begin with
  const GUT = [-0.09358, 0.483, 0.2047, 0.007966, 0.1354, 0.4308, 0.02161, 0.07248, -0.04834, 0.02185, -0.2326, 0.2209, 0.194, 0.1901, -0.08075, 0.06562, -0.06703, -1.271, 0.08256, -0.09273, 0.01165, 0.03529, 0.008803, -0.009898, -0.1901]; // prettier-ignore
  const wert = m => m.reduce((s, v, i) => s + v * ((GUT[i + 1] || 0) + v * (GUT[i + 1 + m.length] || 0)), GUT[0]);
  function waehle(karten, z, x, y, { viele = 4 } = {}) {
    const aus = [];
    for (const k of lesarten(karten, z, x, y)
      .map(k => ({ P: k.P, wert: wert(k.m) }))
      .sort((a, b) => b.wert - a.wert)) {
      // prettier-ignore
      if (aus.some(q => deckt(q.P, k.P, karten.n) > ANDERS)) continue;
      aus.push(k);
      if (aus.length === viele) break;
    }
    const I = aus.length && reihen(karten.innen, karten.n);
    return aus.map(k => ({ ...k, P: stutze(k.P, I, z) }));
  }
  return { waehle, lesarten, merkmale, deckt, stutze, GUT };
})();
