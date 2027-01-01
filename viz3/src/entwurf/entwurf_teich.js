// ===================== entwurf: the pond that is there already (ENTTEICH, pure) =====================
// Who has a pond has the middle of the garden: one sits at it, a way leads there, its shore is planted and open towards the house, and nobody digs a second one five metres beside it
// (docs/planer/entwuerfe.md H17; what it goes by: .claude/skills/gartenentwurf/referenz/teile.md, „Ein Teich, der schon da ist“).
//   ENTTEICH.finde(L, G)       → { P, Z, m, r, m2, becken } | null   the pond a garden can be about: larger than a basin one steps over, most of it in the garden G (a mask of cells); becken: it is a
//                              pool. P its outline on the site, Z its cells, m its middle in the garden's own frame, r the radius of a round one as large. finde(L, G, true): the one too small for that
//   ENTTEICH.saum(L, See, o)   → [{ P, m2, lang }]   beds along its shore, outlines on the site     o: { frei(k): may something grow in this cell, offen: [[x, y] …] places on the site towards which the
//                              shore stays open, tief: how deep the beds reach at most }
//   ENTTEICH.zaun(L, See, o)   → { beete: [{ Z, P, vorn }], L, tor } | null   where small children play: a ring of plants round it, low towards the house, and the line of a fence in the outer rim of
//                              that ring, closed, with the place of its gate in metres along it     o: { frei(k), hin: [x, y] the place on the site the gate looks to }
import { GBFORM } from '../gbau/gb_form.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTTEICH = (() => {
  const MIN = 3, // (m²: less is a basin one steps over)
    WEITE = Math.cos((62 * Math.PI) / 180), // how far to both sides of the view the shore stays open
    LUFT = 0.1, // between the water's edge and the soil: there lie the stones
    T = ENTWORTE.T,
    // (what the safety at home people ask for: a metre high, slats close together, a gate a small child cannot open – referenz/quellen.md)
    ZAUN = () => T('Weil kleine Kinder da sind, steht rundum ein Zaun: einen Meter hoch, mit engen Latten und einem Tor, das ein kleines Kind nicht öffnen kann. Aus den Augen lässt man sie am Wasser trotzdem nie.'), // prettier-ignore
    r2 = v => Math.round(v * 100) / 100;
  // (zuklein: one that is there, and too small for that)
  function finde(L, G, zuklein = false) {
    const R = L.R;
    let best = null;
    for (const q of L.site.reserve || []) {
      const m2 = Math.abs(GBFORM.inhalt(q.foot)),
        becken = q.art === 'becken';
      // (a pond comes before a pool, a large one before a small one)
      if (zuklein !== m2 < MIN || (best && (becken === best.becken ? m2 <= best.m2 : becken))) continue;
      const Z = R.maske(q.foot);
      let [n, u, v] = [0, 0, 0];
      for (let k = 0; k < R.n; k++) {
        if (!Z[k] || !G[k] || !L.innen[k]) continue;
        const p = R.ort(k);
        [n, u, v] = [n + 1, u + p[0], v + p[1]];
      }
      if (n * R.q * R.q < 0.6 * m2) continue;
      best = { P: q.foot.map(p => [p[0], p[1]]), Z, m: [u / n, v / n], r: Math.sqrt(m2 / Math.PI), m2, becken };
    }
    return best;
  }
  // the shore, point by point: where it is, which way is out
  function ufer(P, q = 0.3) {
    const U = GBFORM.kurve(P, true, q),
      n = U.length;
    return U.map((p, i) => {
      const [a, b] = [U[(i + n - 2) % n], U[(i + 2) % n]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        v = [(b[1] - a[1]) / l, (a[0] - b[0]) / l],
        // (asked of the soft line itself: a pond drawn with four points bulges over them)
        s = GBFORM.drin(U, p[0] + v[0] * 0.12, p[1] + v[1] * 0.12) ? -1 : 1;
      return { p, v: [v[0] * s, v[1] * s] };
    });
  }
  function saum(L, See, { frei, offen = [], tief = 1.35 }) {
    const R = L.R,
      U = ufer(See.P),
      n = U.length,
      kann = (p, v, t) => {
        const k = R.zelle(...R.lok(p[0] + v[0] * t, p[1] + v[1] * t));
        return k >= 0 && frei(k);
      },
      // how deep a bed may be at each point: nothing where one looks at the water from, nor where somebody sits
      D = U.map(({ p, v }) => {
        if (offen.some(o => ((o[0] - p[0]) * v[0] + (o[1] - p[1]) * v[1]) / (Math.hypot(o[0] - p[0], o[1] - p[1]) || 1) > WEITE)) return 0; // prettier-ignore
        let t = LUFT + 0.1;
        while (t < tief + 0.35 && kann(p, v, t)) t += 0.15;
        return Math.min(tief, t - LUFT - 0.3);
      }),
      erster = D.findIndex((d, i) => d < 0.5 && D[(i + 1) % n] >= 0.5),
      Z = [];
    // (free all round: it begins where it likes)
    for (let i = 1, Q = []; i <= n; i++) {
      const j = (erster + i + n) % n;
      if (D[j] >= 0.5) Q.push(j);
      if (Q.length && (D[j] < 0.5 || i === n)) [Z[Z.length], Q] = [Q, []];
    }
    return Z.flatMap(Q => {
      const s = GBFORM.laenge(Q.map(j => U[j].p)) || 0;
      if (s < 1.7) return [];
      const m = Q.length - 1,
        schritt = Math.max(1, Math.ceil(m / 32)),
        // (it swells from both ends, and never in a jump)
        wie = Q.map((j, i) => Math.min(D[j], 0.42 + (tief - 0.42) * Math.max(0, Math.sin((Math.PI * i) / m)) ** 0.6)),
        ruhig = wie.map((_, i) => Math.min(...wie.slice(Math.max(0, i - 1), i + 2))).map((_, i, A) => { const B = A.slice(Math.max(0, i - 2), i + 3); return B.reduce((a, b) => a + b, 0) / B.length; }), // prettier-ignore
        I = Q.map((_, i) => i).filter(i => i % schritt === 0 || i === m),
        an = (i, t) => [r2(U[Q[i]].p[0] + U[Q[i]].v[0] * t), r2(U[Q[i]].p[1] + U[Q[i]].v[1] * t)],
        P = [...I.map(i => an(i, LUFT)), ...I.reverse().map(i => an(i, LUFT + Math.min(ruhig[i], D[Q[i]])))];
      return [{ P, m2: Math.abs(GBFORM.inhalt(P)), lang: s }];
    });
  }
  // (a metre and a half of plants keeps a child's arm from the water as well, and hides the fence from three sides)
  function zaun(L, See, { frei, hin }) {
    const R = L.R,
      See0 = R.maske(See.P),
      d = R.weite(See0),
      um = See0.map((v, k) => (v || (d[k] < 1.75 && frei(k)) ? 1 : 0)),
      // (one piece with the water: no scrap beyond a way)
      Te0 = R.teile(um),
      nr = Te0.nr[See0.findIndex((v, k) => v && um[k])],
      Z = um.map((v, k) => (v && Te0.nr[k] === nr ? 1 : 0)),
      z = [hin[0] - R.welt(...See.m)[0], hin[1] - R.welt(...See.m)[1]],
      zl = Math.hypot(...z) || 1,
      nach = p => {
        const v = [p[0] - R.welt(...See.m)[0], p[1] - R.welt(...See.m)[1]];
        return (v[0] * z[0] + v[1] * z[1]) / ((Math.hypot(...v) || 1) * zl);
      },
      // (where something else comes close it stands nearer, but never at the water's edge)
      U = R.umriss(Z.map((v, k) => ((v && (See0[k] || d[k] < 1.5)) || (d[k] < Math.max(0.6, 2 * R.q) && L.innen[k] && !L.bau[k]) ? 1 : 0)), { tol: Math.min(0.4, 1.6 * R.q), ecke: 400 })[0]; // prettier-ignore
    if (!U) return null;
    // it begins and ends behind the water, where nobody sees the two posts side by side
    let F = GBFORM.kurve(U.P, true, 0.4).map(p => [p[0], p[1]]);
    const j = F.reduce((b, p, i) => (nach(p) < nach(F[b]) ? i : b), 0);
    F = [...F.slice(j), ...F.slice(0, j)];
    F.push([F[0][0] + (F[F.length - 1][0] - F[0][0]) * 0.35, F[0][1] + (F[F.length - 1][1] - F[0][1]) * 0.35]);
    const S = F.reduce((A, p, i) => (A.push(i ? A[i - 1] + Math.hypot(p[0] - F[i - 1][0], p[1] - F[i - 1][1]) : 0), A), []), // prettier-ignore
      t = F.reduce((b, p, i) => (nach(p) > nach(F[b]) ? i : b), 0),
      stueck = vorn => {
        const M = Z.map((v, k) => (v && !See0[k] && nach(R.welt(...R.ort(k))) > WEITE === vorn ? 1 : 0)),
          Te = R.teile(M);
        return Te.m2.flatMap((m2, i) => {
          const Q = M.map((v, k) => (v && Te.nr[k] === i ? 1 : 0)),
            P = m2 > 0.8 && R.umriss(Q, { tol: 1.3 * R.q, ecke: 400 })[0];
          return P ? [{ Z: Q, P: P.P, vorn }] : [];
        });
      };
    return { beete: [...stueck(false), ...stueck(true)], L: F.filter((_, i) => i % 2 === 0 || i === F.length - 1).map(p => p.map(r2)), tor: r2(S[t]) }; // prettier-ignore
  }
  return { finde, ufer, saum, zaun, ZAUN };
})();
