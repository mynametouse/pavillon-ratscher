// ===================== planer: a house in two parts, one lower than the other (ANBAU, pure) =====================
// A storey set back behind a terrace, a wing of one storey, a terrace in a corner: within one outline a roof at two heights. In the heights somebody measured (dachhoch.js) one of the two
// parts nearly always fills a box along the walls. How often that is right: docs/planer/daecher.md, „Zwei Ebenen“
//   ANBAU.teile(outline, { Z: [{ z: its height, d: [,,,, metres from one wall across the house, … from one along it] } …], achsen: [across, along], ab: where the outline begins on each,
//     tief: how far it reaches, schritt: metres from cell to cell }) → [{ haupt: the outline of the higher part, neben: [the outlines beside it], z: how high these are, eben: the cells of
//     them, [how many, how far they lie beside z] } …]: every way worth a closer look, none when it is in one piece
//   ANBAU.dach({ dach, az, traufe, first }, { haupt, neben: [{ P, z } …] }) → the faces [[x, y, z] …] of that roof over the higher part and of level ones over the others
import { GRUND } from '../grund_schema.js';
import { HAEUSER } from './haeuser.js';
import { MISCH } from './misch.js';
export const ANBAU = (() => {
  const { abs, min, max, floor, ceil, sin, cos, PI } = Math,
    { r2 } = GRUND,
    STOCK = 2.1, // metres from one level to the other at least
    BREIT = 2.6, // so wide the higher part is at least: narrower are the eaves of the house next to it
    SCHMAL = 1.2, // … and the lower one
    TEIL = 0.08, // of the cells at least belong to each
    HAUPT = 0.3, // … to the higher one: less is a tree
    LEER = 0.2, // … at most lie within 75 cm of the height that parts them
    RAND = 1, // metres: a strip along the wall has no less
    mitte = L => Float64Array.from(L).sort()[L.length >> 1],
    weg = (z, a) => min(abs(z - a), 1.5);

  // the two levels the cells lie closest to, each with an eighth of them or more: [how far beside the nearer one, the lower, the higher]
  function stufen(Z) {
    const H = Float64Array.from(Z, c => c.z).sort(),
      n = H.length;
    let best = [9];
    for (let k = ceil(n / 8); k <= n - n / 8; k += ceil(n / 60)) {
      const [u, o] = [H[k >> 1], H[(k + n) >> 1]],
        rest = H.reduce((s, z) => s + min(weg(z, u), weg(z, o)), 0) / n;
      if (rest < best[0]) best = [rest, u, o];
    }
    return best;
  }
  // the height hardly a cell lies at, while others lie above and below: the middle of those below it and of those above (a steep roof and its wing have no two levels, but such a gap)
  function luecke(Z) {
    const H = Float64Array.from(Z, c => c.z).sort(),
      n = H.length;
    let best = [LEER * n],
      [i, k] = [0, 0];
    for (let t = H[0] + 0.5; t < H[n - 1] - 0.5; t += 0.1) {
      while (i < n && H[i] < t - 0.75) i++;
      while (k < n && H[k] < t + 0.75) k++;
      if (min(i, n - k) > TEIL * n && k - i < best[0]) best = [k - i, H[i >> 1], H[(k + n) >> 1]];
    }
    return best;
  }

  // the box along the walls that holds the cells of level a best and leaves out those of level b: [from, to] across the house and along it, in steps of the cells
  function kiste(Z, m, a, b) {
    const [q, l] = [4, 5].map(k => Z.map(c => floor(c.d[k] / m))),
      [n, t] = [q, l].map(L => 1 + max(...L)),
      G = new Float64Array(n * t);
    Z.forEach((c, i) => (G[q[i] * t + l[i]] += weg(c.z, b) - weg(c.z, a)));
    let [meist, best] = [0, null];
    for (let i = 0; i < n; i++) {
      const S = new Float64Array(t);
      for (let k = i; k < n; k++)
        for (let j = 0, s = 0, von = 0; j < t; j++) {
          S[j] += G[k * t + j];
          if (s <= 0) [s, von] = [0, j];
          s += S[j];
          if (s > meist) [meist, best] = [s, [[i, k + 1], [von, j + 1]]]; // prettier-ignore
        }
    }
    return best && best.map(L => L.map(v => v * m));
  }
  const drin = (K, c) => K.every(([u, o], k) => c.d[4 + k] >= u && c.d[4 + k] < o);

  // one edge of the box (of axis k, e 0 or 1), where it parts the cells best; where a corner of the outline is nearly as good, that is where the step is
  function kante(Z, K, k, e, m, a, b, ecken) {
    const vor = e ? 1 : -1,
      ort = K[k][e],
      weit = K.map((r, i) => (i !== k ? r : e ? [r[0], 1e9] : [-1e9, r[1]])),
      L = Z.filter(c => drin(weit, c))
        .map(c => [vor * (c.d[4 + k] - ort), weg(c.z, b) - weg(c.z, a)])
        .filter(([t]) => abs(t) < 2.2 * m)
        .sort((p, q) => p[0] - q[0]);
    if (L.length < 2) return ort;
    let [s, best, t] = [0, -1e9, 0];
    for (let i = 0; i <= L.length; i++) {
      // (never between two cells of one row)
      if (s > best + 1e-9 && !(i && i < L.length && L[i][0] - L[i - 1][0] < 0.01))
        [best, t] = [s, ((i ? L[i - 1][0] : L[0][0] - m / 2) + (i < L.length ? L[i][0] : L[i - 1][0] + m / 2)) / 2];
      if (i < L.length) s += L[i][1];
    }
    const wert = w => L.reduce((q, [x, g]) => q + (x < w ? g : 0), 0),
      [nah] = ecken
        .map(v => vor * (v - ort))
        .filter(w => abs(w - t) < 1.1 && wert(w) > best - 1.5)
        .sort((p, q) => abs(p - t) - abs(q - t));
    return ort + vor * (nah ?? t);
  }

  // the same edge, moved on to a wall that runs along most of it less than a metre farther out: no ledge is that narrow, there the outline is a little larger than the roof
  function bisWand(K, k, e, E) {
    const vor = e ? 1 : -1,
      [von, bis] = K[1 - k],
      n = E[k].length,
      W = E[k]
        .map((v, i) => {
          const j = (i + 1) % n,
            [a, b] = [E[1 - k][i], E[1 - k][j]].sort((p, q) => p - q);
          return [max(...[v, E[k][j]].map(w => vor * (w - K[k][e]))), abs(v - E[k][j]) < 0.3 ? min(b, bis) - max(a, von) : 0]; // prettier-ignore
        })
        .filter(([d, lang]) => d > 0 && d < RAND && lang > (bis - von) / 2);
    return K[k][e] + vor * max(0, ...W.map(q => q[0]));
  }

  function teile(P, { Z, achsen, ab, tief, schritt }) {
    const E = achsen.map((r, k) => P.map(p => p[0] * r[0] + p[1] * r[1] - ab[k])),
      aus = [];
    for (const [, u, o] of [stufen(Z), luecke(Z)])
      for (const hoch of o - u > STOCK - 0.5 ? [true, false] : []) {
        // (a inside the box, b outside it)
        let [a, b] = hoch ? [o, u] : [u, o],
          K = null;
        for (let runde = 0; runde < 3; runde++) {
          K = kiste(Z, schritt, a, b);
          const [I, A] = [Z.filter(c => K && drin(K, c)), Z.filter(c => !K || !drin(K, c))],
            da = [a, b];
          if (!I.length || !A.length) K = null;
          if (!K) break;
          [a, b] = [I, A].map(L => mitte(L.map(c => c.z)));
          if (abs(a - da[0]) + abs(b - da[1]) < 0.02) break;
        }
        if (!K || (a - b) * (hoch ? 1 : -1) < STOCK) continue;
        for (let runde = 0; runde < 2; runde++)
          K.forEach((r, k) => [0, 1].forEach(e => (r[e] = kante(Z, K, k, e, schritt, a, b, E[k]))));
        K.forEach((r, k) => [0, 1].forEach(e => (r[e] = bisWand(K, k, e, E))));
        K = K.map(([p, q], k) => [p < RAND ? 0 : p, q > tief[k] - RAND ? tief[k] : q]);
        const innen = min(...K.map(([p, q]) => q - p)),
          aussen = max(...K.flatMap(([p, q], k) => [p, tief[k] - q]));
        if (innen < (hoch ? BREIT : SCHMAL) || aussen < (hoch ? SCHMAL : BREIT)) continue;
        if (aus.some(q => q.hoch === hoch && q.K.flat().every((v, i) => abs(v - K.flat()[i]) < 0.1))) continue;
        aus.push({ hoch, K });
      }
    return aus.flatMap(({ hoch, K }) => {
      const um = max(...tief) + 9,
        feld = ([[q0, q1], [l0, l1]]) => [[q0, l0], [q0, l1], [q1, l1], [q1, l0]].map(w => [0, 1].map(i => w.reduce((s, v, k) => s + (v + ab[k]) * achsen[k][i], 0))), // prettier-ignore
        // (an open side reaches over the wall)
        B = feld(K.map(([p, q], k) => [p > 0 ? p : -5, q < tief[k] ? q : tief[k] + 5])),
        in_ = MISCH.schnitt({ umriss: P }, { umriss: B }),
        aus_ = MISCH.schnitt({ umriss: P }, { umriss: feld([[-um, um], [-um, um]]), loecher: [B] }), // prettier-ignore
        [H, N] = hoch ? [in_, aus_] : [aus_, in_],
        L = Z.filter(c => drin(K, c) !== hoch),
        z = L.length ? mitte(L.map(c => c.z)) : 0;
      if (L.length > (1 - HAUPT) * Z.length) return [];
      // (the higher part in one piece, without a court)
      if (!H.length || H[0].loecher || !L.length || MISCH.groesse(H[0]) < 0.95 * H.reduce((s, q) => s + MISCH.groesse(q), 0)) return []; // prettier-ignore
      return [{ haupt: H[0].umriss.map(p => p.map(r2)), neben: N.filter(q => MISCH.groesse(q) > 0.3), z, eben: [L.length, L.reduce((s, c) => s + weg(c.z, z), 0) / L.length] }]; // prettier-ignore
    });
  }

  function dach({ dach, az = 0, traufe, first }, { haupt, neben }) {
    const w = (az * PI) / 180,
      // along the ridge and to its right: the form stands on the box around the higher part, its walls cut it off
      achsen = [[sin(w), cos(w)], [cos(w), -sin(w)]], // prettier-ignore
      [[u0, u1], [v0, v1]] = achsen.map(r => haupt.map(p => p[0] * r[0] + p[1] * r[1])).map(L => [min(...L), max(...L)]), // prettier-ignore
      K = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => [0, 1].map(i => u * achsen[0][i] + v * achsen[1][i])), // prettier-ignore
      F = dach === 'flach' ? [haupt.map(p => [...p, first])] : HAEUSER.dachflaechen({ grundriss: K, dach, az, traufe, first }); // prettier-ignore
    return [
      ...(F || [haupt.map(p => [...p, first])]).flatMap(f => {
        const z = flaeche(f);
        return MISCH.schnitt({ umriss: haupt }, { umriss: f.map(p => p.slice(0, 2)) }).map(q => q.umriss.map(p => [r2(p[0]), r2(p[1]), r2(z(p))])); // prettier-ignore
      }),
      ...neben.map(({ P, z }) => P.map(p => [...p, z])),
    ];
  }
  // how high the plane of a face is at a place
  function flaeche(F) {
    const m = [0, 1, 2].map(i => F.reduce((s, p) => s + p[i], 0) / F.length),
      n = [0, 0, 0];
    F.forEach((p, k) => {
      const q = F[(k + 1) % F.length];
      for (let i = 0; i < 3; i++) n[i] += (p[(i + 1) % 3] - q[(i + 1) % 3]) * (p[(i + 2) % 3] + q[(i + 2) % 3]);
    });
    return p => m[2] - (n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1])) / n[2];
  }
  return { teile, dach, stufen };
})();
