// ===================== bau3d: where something passes through a line (BAULUECKE, pure) =====================
// A way that crosses a fence, a hedge or a wall, the gate one comes in by, the brook under a hedge, a house a line runs into: there it is open, and what stands are pieces.
//   BAULUECKE.stuecke(P, d, H, T) → [[[x, y, corner?] …] …]  P: the line as BAULINIE.zug makes it, d: its thing; H.paket: what lies round about it,
//                                                            H.oeffnungen: [[x, y, width] …] places that have to be open (the gate where the visitor begins)
//                                                            H.wege: [{ linie, breite, weiter, art }] ways of the draft (grund/welt/durchgang.js)
//                                                            T: gates in it (bau_linie_tor.js) – it reaches up to their posts
//   BAULUECKE.spannen(P, d, H) → [[from, to] …]              the openings, in metres along the line
//   BAULUECKE.offen(P, d, H)   → [[from, to, Set] …]         … and what for: 'tor' its own gate, 'ankunft' where the visitor comes in, 'weg', 'zufahrt' ways and drives of the
//                                                            property, 'fremd' a public way, 'haus', 'wasser'
export const BAULUECKE = (() => {
  const { max, min, hypot, abs, atan2, PI } = Math,
    HAND = { hecke: 0.35 }, // so much more than the way on either side (leaves lean in), else 0.15
    REST = 0.3, // a shorter piece is not worth its posts
    FAHRT = 2.2; // m: a way as wide as that is for a car
  const laengen = P => P.reduce((S, q, i) => (S.push(i ? S[i - 1] + hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), S), []); // prettier-ignore
  const kasten = (P, r = 0) => [min(...P.map(q => q[0])) - r, max(...P.map(q => q[0])) + r, min(...P.map(q => q[1])) - r, max(...P.map(q => q[1])) + r]; // prettier-ignore
  const fern = (A, B) => A[0] > B[1] || B[0] > A[1] || A[2] > B[3] || B[2] > A[3];
  function drin(F, x, y) {
    let c = false;
    for (let i = 0, j = F.length - 1; i < F.length; j = i++)
      if (F[i][1] > y !== F[j][1] > y && x < ((F[j][0] - F[i][0]) * (y - F[i][1])) / (F[j][1] - F[i][1]) + F[i][0])
        c = !c;
    return c;
  }
  // a band of a width across the line: wherever its middle crosses it; its ends reach a little further (a way often stops just before the gate)
  function quer(P, S, L, breite, rand, weiter, aus) {
    for (let j = 1; j < L.length; j++) {
      let [a, b] = [L[j - 1], L[j]];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      if (j === 1) a = [a[0] - u[0] * weiter, a[1] - u[1] * weiter];
      if (j === L.length - 1) b = [b[0] + u[0] * weiter, b[1] + u[1] * weiter];
      const lang = hypot(b[0] - a[0], b[1] - a[1]);
      for (let i = 1; i < P.length; i++) {
        const [p, q] = [P[i - 1], P[i]],
          m = S[i] - S[i - 1] || 1e-9,
          v = [(q[0] - p[0]) / m, (q[1] - p[1]) / m],
          sinus = v[0] * u[1] - v[1] * u[0];
        if (abs(sinus) < 0.17) continue; // (it runs alongside)
        const d = [a[0] - p[0], a[1] - p[1]],
          t = (d[0] * u[1] - d[1] * u[0]) / sinus,
          s = (d[0] * v[1] - d[1] * v[0]) / sinus;
        if (t < 0 || t > m || s < 0 || s > lang) continue;
        const h = (breite / 2 + rand) / max(0.4, abs(sinus));
        aus.push([S[i - 1] + t - h, S[i - 1] + t + h]);
      }
    }
  }
  // the parts of the line inside an outline
  function innen(P, S, F, will, aus) {
    if (fern(kasten(P), kasten(F))) return;
    const G = S[S.length - 1],
      n = max(4, Math.ceil(G / 0.2));
    let von = null,
      i = 1;
    for (let k = 0; k <= n + 1; k++) {
      const s = min(G, (G * k) / n);
      while (i < P.length - 1 && S[i] < s) i++;
      const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1),
        da = k <= n && drin(F, P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t);
      if (da && von === null) von = s;
      if (!da && von !== null) {
        if (will(von, s, G)) aus.push([von, s]);
        von = null;
      }
    }
  }
  function offen(P, d, H) {
    const S = laengen(P),
      G = S[S.length - 1],
      K = kasten(P, 6),
      aus = [],
      hand = HAND[d.typ] || 0.15,
      paket = H.paket || {},
      U = paket.umgebung || {},
      hier = typ => (paket.bestand || []).filter(q => q.typ === typ),
      alle = (typ, um) => [...hier(typ), ...(um || [])];
    // what was found since the last call is there for this
    let n = 0;
    const was = w => {
      for (; n < aus.length; n++) aus[n].push(w);
    };
    // (an area of paving the line runs through from end to end does not take it away)
    const durch = (a, b, g) => a > 0 && b < g && b - a < 8,
      weg = (w, fremd) => {
        if (w.umriss) innen(P, S, w.umriss, durch, aus);
        else if (w.linie && !fern(K, kasten(w.linie))) quer(P, S, w.linie, w.breite || 1.2, hand, w.weiter ?? 0.8, aus); // prettier-ignore
        was(fremd || (w.art === 'zufahrt' || w.breite >= FAHRT ? 'zufahrt' : 'weg'));
      };
    for (const w of hier('weg')) weg(w);
    for (const w of U.wege || []) weg(w, 'fremd');
    for (const w of H.wege || []) weg(w);
    if (d.typ === 'hecke')
      for (const w of alle('wasser', U.wasser)) {
        if (w.umriss) innen(P, S, w.umriss, () => true, aus);
        else if (w.linie && !fern(K, kasten(w.linie))) quer(P, S, w.linie, w.breite || 1, hand, 0, aus);
      }
    was('wasser');
    for (const h of alle('haus', U.haeuser)) if (h.grundriss) innen(P, S, h.grundriss, () => true, aus);
    was('haus');
    if (Number.isFinite(d.tor)) aus.push([d.tor - 0.5, d.tor + 0.5]);
    was('tor');
    for (const [x, y, weit = 1] of H.oeffnungen || []) {
      let best = 1,
        wo = null;
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]],
          l = S[i] - S[i - 1] || 1e-9,
          t0 = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l),
          t = max(0, min(1, t0)),
          e = hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y);
        // (a place beyond its end takes from it only what reaches over the end)
        if (e < best)
          ((best = e), (wo = S[i - 1] + l * ((i === 1 && t0 < 0) || (i === P.length - 1 && t0 > 1) ? t0 : t)));
      }
      if (wo !== null) aus.push([wo - weit / 2, wo + weit / 2]);
    }
    was('ankunft');
    const M = [];
    for (const [a, b, w] of aus.sort((p, q) => p[0] - q[0])) {
      const v = M[M.length - 1];
      if (b < 0 || a > G) continue;
      if (v && a - v[1] < REST) ((v[1] = max(v[1], b)), v[2].add(w));
      else M.push([a, b, new Set([w])]);
    }
    return M;
  }
  const spannen = (P, d, H) => offen(P, d, H).map(([a, b]) => [a, b]);
  function teil(P, S, a, b) {
    const i0 = max(1, S.findIndex(s => s > a)), // prettier-ignore
      at = (s, i) => {
        const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1);
        return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t];
      },
      L = [a <= 0 ? P[0].slice(0, 2) : at(a, i0)];
    let i = i0;
    for (; i < P.length - 1 && S[i] < b; i++) if (S[i] - a > 0.08 && b - S[i] > 0.08) L.push(P[i]);
    L.push(b >= S[S.length - 1] ? P[P.length - 1].slice(0, 2) : at(b, i));
    return L;
  }
  function stuecke(P, d, H, T = []) {
    const L = spannen(P, d, H);
    for (const g of T) for (const s of L) if (s[0] < g.m && s[1] > g.m) ((s[0] = g.a), (s[1] = g.b));
    if (!L.length) return [P];
    const S = laengen(P),
      G = S[S.length - 1],
      R = [];
    let von = 0;
    for (const [a, b] of [...L, [G, G]]) {
      if (a - von >= REST) R.push([von, a]);
      von = max(von, b);
    }
    const B = R.map(([a, b]) => teil(P, S, a, b)),
      n = B.length;
    // all round and open somewhere else than where it began: the last piece goes on in the first
    if (n > 1 && R[0][0] === 0 && R[n - 1][1] === G && hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 0.15) return [...B.slice(1, -1), naht(B[n - 1], B[0])]; // prettier-ignore
    return B;
  }
  function naht(A, B) {
    const [a, b, c] = [A[A.length - 2], B[0], B[1]],
      w = atan2(c[1] - b[1], c[0] - b[0]) - atan2(b[1] - a[1], b[0] - a[0]),
      k = abs(((w + 3 * PI) % (2 * PI)) - PI);
    return [...A.slice(0, -1), k > 0.3 ? [b[0], b[1], 1] : [b[0], b[1]], ...B.slice(1)];
  }
  return { stuecke, spannen, offen };
})();
