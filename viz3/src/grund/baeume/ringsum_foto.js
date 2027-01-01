// ===================== planer: what the photo has already ticked along the border (RINGFOTO, pure) =====================
// „Was steht an deiner Grenze?“ (nachfrage.js) need not ask about a side at which the photo shows a hedge: that one is ticked, and whoever sees it otherwise says so with a click on the side.
//   RINGFOTO.gesehen(G, things) → { seiten: [index …], dinge: [thing …], haken: [[x, y] …] }
//     the sides of the ring G (ringsum_rein.js) along which a hedge from the photo stands that is sure and nobody has judged yet, these hedges, and per side where a tick belongs
//   RINGFOTO.antwort(G, things, kind, sides, alle) → { dinge, weg, neu }
//     somebody has said what stands along these sides: the photo's hedges along them are right (then they stay as they are) or make room (weg). neu: the sides that still need the thing he
//     said. alle: he was asked about the whole border and saw what is ticked, so the hedges at the other sides are right, too
import { RINGSUM } from './ringsum_rein.js';
export const RINGFOTO = (() => {
  const DA = 0.4, // so much of a side has to have it (as in ringsum_rein.js), …
    GANZ = 0.8, // … and so much for „a hedge stands along it“ to need no other one
    TEIL = 0.15, // a hedge round a corner stands along both sides
    SICHER = 0.5; // (as in funde_rein.js: what is less sure has its own question)
  const ausFoto = d => d.typ === 'hecke' && !!d.linie && (d.quelle === 'luftbild' || d.quelle === 'hoehen'),
    offen = d => ausFoto(d) && d.sicher >= SICHER && d.sicher < 1,
    an = (linie, d) => RINGSUM.steht(linie, [d]).anteil >= TEIL;
  // the middle of what stands of them along a side
  function stelle(linie, H) {
    const Q = [];
    for (const { linie: L, breite } of H)
      for (let i = 1; i < L.length; i++) {
        const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]),
          n = Math.max(1, Math.round(l / 0.5));
        for (let k = 0; k < n; k++) {
          const p = [0, 1].map(c => L[i - 1][c] + ((L[i][c] - L[i - 1][c]) * (k + 0.5)) / n);
          if (RINGSUM.steht([p, [p[0] + (L[i][0] - L[i - 1][0]) / l, p[1] + (L[i][1] - L[i - 1][1]) / l]], [{ typ: 'zaun', linie, breite }]).art) Q.push(p); // prettier-ignore
        }
      }
    return Q[Q.length >> 1];
  }
  function gesehen(G, dinge) {
    const H = dinge.filter(offen);
    if (!H.length) return { seiten: [], dinge: [], haken: [] };
    const S = RINGSUM.seiten(G),
      W = S.flatMap((s, i) => (s.laenge >= 2 && RINGSUM.steht(s.linie, H).anteil >= DA ? [i] : []));
    return { seiten: W, dinge: H.filter(d => W.some(i => an(S[i].linie, d))), haken: W.map(i => stelle(S[i].linie, H.filter(d => an(S[i].linie, d)))).filter(Boolean) }; // prettier-ignore
  }
  // a hedge round a corner without its pieces along these sides
  function rest(d, L) {
    const T = [];
    let P = null;
    for (let i = 1; i < d.linie.length; i++) {
      const [a, b] = [d.linie[i - 1], d.linie[i]];
      if (L.some(l => RINGSUM.auf(l, [a, b]))) P = null;
      else if (P) P.push(b);
      else T.push((P = [a, b]));
    }
    return T.sort((a, b) => b.length - a.length)[0];
  }
  function antwort(G, dinge, art, W, alle) {
    const S = RINGSUM.seiten(G),
      L = W.map(i => S[i].linie),
      hier = dinge.filter(d => ausFoto(d) && L.some(l => an(l, d))),
      da = art === 'hecke' ? W.filter(i => RINGSUM.steht(S[i].linie, hier).anteil >= GANZ) : [],
      ja = new Set([...hier.filter(d => da.some(i => an(S[i].linie, d))), ...(alle ? gesehen(G, dinge).dinge : [])]),
      weg = [],
      Z = [];
    for (const d of dinge) {
      const fort = L.filter((_, k) => !da.includes(W[k])),
        r = hier.includes(d) && fort.some(l => an(l, d)) ? rest(d, fort) : d.linie;
      if (hier.includes(d) && !r) weg.push(d);
      else if (r !== d.linie || (ja.has(d) && d.sicher !== 1))
        Z.push({ ...d, linie: r, sicher: ja.has(d) ? 1 : d.sicher });
      else Z.push(d);
    }
    return { dinge: Z, weg, neu: W.filter(i => !da.includes(i)) };
  }
  return { gesehen, antwort };
})();
