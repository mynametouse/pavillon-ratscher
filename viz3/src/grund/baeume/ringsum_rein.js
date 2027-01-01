// ===================== planer: what stands along the border (RINGSUM, pure) =====================
// Hedges and fences are what a photo from above shows least of, and what everybody misses first when he stands in his garden. The step „Das habe ich gefunden“ asks about them once
// (funde.js): „Was steht an deiner Grenze?“ Here is what the border has for sides, what stands along each, and what a side gets when somebody says it.
//   RINGSUM.seiten(G) → [{ linie, laenge }]         the sides of the ring G as one sees them: corners that hardly bend belong to one side
//   RINGSUM.steht(linie, dinge) → { art, anteil }   what stands along it: 'hecke' | 'zaun' | 'mauer' | 'haus' (its wall is the border) | 'gruen' (shrubs) | '', and how much of it is taken
//   RINGSUM.offen(G, dinge) → [index …]             the sides nothing is known of
//   RINGSUM.fragen(G, dinge, S, O) → true           enough of them to ask (O: those that are still to be asked about, else all open ones)
//   RINGSUM.ding(art, seiten, i, ring) → a thing    for grund_schema.js: a hedge stands on one's own ground, a fence and a wall on the line. ring: its neighbours get the same, the corner closes
//   RINGSUM.bei(G, [x, y], tol) → index | null      the side near a place
//   RINGSUM.auf(linie, line) → true                 this line runs along that side, all of it or nearly
//   RINGSUM.teile(G, hedge) → [[line, here] …]      a hedge in pieces, in their order: what stands on the property or at its border, and what runs on along the neighbours'. One piece: its own line
const { abs, hypot, max, min, atan2, PI } = Math;
export const RINGSUM = (() => {
  const KNICK = 25, // degrees: from here on a corner parts two sides
    NAH = 1.4, // m: so far beside the border a hedge or a fence still is that of the border (the photo is not more exact)
    LEER = 0.4, // less than that of a side taken: nobody knows what stands there
    HECKE = 0.8; // m: how wide a new hedge is
  const abst = (a, b) => hypot(a[0] - b[0], a[1] - b[1]),
    laenge = L => L.reduce((s, q, i) => s + (i ? abst(L[i - 1], q) : 0), 0),
    grad = (a, b) => (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI,
    dreh = (a, b) => abs(((b - a + 540) % 360) - 180);
  const inhalt = P => P.reduce((s, a, i) => ((s += a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1]), s), 0) / 2; // prettier-ignore
  function seiten(G) {
    const n = G.length,
      P = G.map(q => [q[0], q[1]]),
      ecke = P.map((q, i) => dreh(grad(P[(i + n - 1) % n], q), grad(q, P[(i + 1) % n])) >= KNICK),
      start = ecke.indexOf(true);
    if (start < 0) return [{ linie: [...P, P[0]], laenge: laenge([...P, P[0]]) }];
    const S = [];
    let L = [P[start]];
    for (let k = 1; k <= n; k++) {
      const i = (start + k) % n;
      L.push(P[i]);
      if (ecke[i]) (S.push({ linie: L, laenge: laenge(L) }), (L = [P[i]]));
    }
    return S;
  }
  // a point every half metre, none at the very corners: what stands along the next side does not count here
  function punkte(L) {
    const l = laenge(L),
      n = max(1, Math.round(l / 0.5)),
      Q = [];
    let i = 1,
      vor = 0;
    for (let k = 0; k < n; k++) {
      const s = ((k + 0.5) * l) / n;
      while (i < L.length - 1 && vor + abst(L[i - 1], L[i]) < s) vor += abst(L[i - 1], L[i++]);
      const t = (s - vor) / (abst(L[i - 1], L[i]) || 1);
      if (l < 4 || (s > 1 && s < l - 1)) Q.push([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t, grad(L[i - 1], L[i])]); // prettier-ignore
    }
    return Q;
  }
  // metres from a place to a line, and the heading of the piece that is nearest
  function zu(p, L, ring) {
    let d = Infinity,
      w = 0;
    for (let i = ring ? 0 : 1; i < L.length; i++) {
      const a = L[(i + L.length - 1) % L.length],
        b = L[i],
        q = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-9,
        t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / q)),
        e = hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1]));
      if (e < d) ((d = e), (w = grad(a, b)));
    }
    return { d, w };
  }
  // (a line counts where it runs along, not where it only comes near: within 35 degrees of the side)
  const laengs = (a, b) => min(dreh(a, b), dreh(a, b + 180)) < 35;
  const kasten = P => [min(...P.map(q => q[0])), max(...P.map(q => q[0])), min(...P.map(q => q[1])), max(...P.map(q => q[1]))]; // prettier-ignore
  function steht(linie, dinge) {
    const Q = punkte(linie),
      K = kasten(linie),
      da = d => {
        const P = d.linie || d.grundriss || (d.x !== undefined ? [[d.x - d.krone / 2, d.y - d.krone / 2], [d.x + d.krone / 2, d.y + d.krone / 2]] : null); // prettier-ignore
        if (!P) return false;
        const k = kasten(P);
        return k[0] < K[1] + 3 && k[1] > K[0] - 3 && k[2] < K[3] + 3 && k[3] > K[2] - 3;
      },
      N = dinge.filter(d => (/^(hecke|zaun|mauer|haus|strauch)$/.test(d.typ) && da(d)) || (d.typ === 'baum' && (d.hoehe || 9) < 4 && da(d))), // prettier-ignore
      Z = {};
    let voll = 0;
    for (const p of Q) {
      let art = '';
      for (const d of N) {
        if (d.linie) {
          const z = zu(p, d.linie);
          if (z.d <= NAH + (d.breite || 0) / 2 && laengs(p[2], z.w)) art = d.typ;
        } else if (d.grundriss) {
          const z = zu(p, d.grundriss, true);
          if (!art && z.d <= 0.7 && laengs(p[2], z.w)) art = 'haus';
        } else if (!art && hypot(p[0] - d.x, p[1] - d.y) < d.krone / 2 + 0.3) art = 'gruen';
        if (art && art !== 'haus' && art !== 'gruen') break;
      }
      if (art) ((Z[art] = (Z[art] || 0) + 1), voll++);
    }
    const [art] = Object.entries(Z).sort((a, b) => b[1] - a[1])[0] || [''];
    return { art, anteil: Q.length ? voll / Q.length : 1 };
  }
  const auf = (linie, L) => {
    const Q = punkte(L);
    return Q.filter(p => (z => z.d < NAH && laengs(p[2], z.w))(zu(p, linie))).length > 0.7 * Q.length;
  };
  // A hedge along a path belongs to every garden it passes. Here is what is here: inside, or beyond the border as far as a hedge of the border may seem to stand, abreast of a side and along it
  // (where two sides meet, and for one that leaves, only as far as it takes to close the corner)
  function teile(G, { linie: L, breite = 0 }) {
    const KURZ = 3, // m: no piece is shorter
      Z = 0.25,
      n = G.length,
      drin = ([x, y]) => G.reduce((w, a, i) => { const b = G[(i + 1) % n]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !w : w; }, false), // prettier-ignore
      hier = (p, r) => {
        if (drin(p)) return true;
        const { d, w } = zu(p, G, true);
        return d <= (laengs(r, w) && !G.some(g => abst(g, p) < d + 1e-6) ? NAH : 0.4) + breite / 2;
      },
      T = []; // { hier, L: its line, l: how long }
    L.slice(1).forEach((b, i) => {
      const a = L[i],
        k = max(1, Math.round(abst(a, b) / Z));
      for (let j = 0; j < k; j++) {
        const [p, m, q] = [j, j + 0.5, j + 1].map(t => [0, 1].map(c => a[c] + ((b[c] - a[c]) * t) / k)),
          da = hier(m, grad(a, b)),
          t = T.at(-1);
        if (!t || t.hier !== da) T.push({ hier: da, L: [j ? p : a, j === k - 1 ? b : q], l: abst(p, q) });
        else {
          // (on a straight piece only its end moves)
          if (j) t.L.pop();
          t.L.push(j === k - 1 ? b : q);
          t.l += abst(p, q);
        }
      }
    });
    while (T.length > 1) {
      const k = T.reduce((m, t, i) => (t.l < T[m].l ? i : m), 0);
      if (T[k].l >= KURZ) break;
      // (too short for a piece of its own: part of what goes on beside it)
      const von = max(0, k - 1),
        Q = T.slice(von, k + 2);
      T.splice(von, Q.length, { hier: !T[k].hier, L: Q.flatMap((t, i) => (i ? t.L.slice(1) : t.L)), l: Q.reduce((s, t) => s + t.l, 0) }); // prettier-ignore
    }
    if (T.length === 1) return [[L, T[0].hier]];
    return T.map(t => [t.L.filter((p, i) => !i || i === t.L.length - 1 || L.includes(p)), t.hier]);
  }
  const offen = (G, dinge, S = seiten(G)) => S.flatMap((s, i) => (s.laenge >= 2 && steht(s.linie, dinge).anteil < LEER ? [i] : [])); // prettier-ignore
  function fragen(G, dinge, S = seiten(G), O = offen(G, dinge, S)) {
    return O.reduce((s, i) => s + S[i].laenge, 0) >= 0.25 * S.reduce((s, q) => s + q.laenge, 0);
  }
  // the line of a side, moved b metres onto one's own ground: every point along the middle between the two pieces that meet there, at the ends as the ring goes on
  function innen(G, L, b) {
    const n = G.length,
      dreht = inhalt(G) > 0 ? 1 : -1,
      quer = (a, c) => {
        const l = abst(a, c) || 1;
        return [(-(c[1] - a[1]) / l) * dreht, ((c[0] - a[0]) / l) * dreht];
      };
    return L.map(q => {
      const i = G.findIndex(g => abst(g, q) < 1e-6),
        u = quer(G[(i + n - 1) % n], G[i]),
        v = quer(G[i], G[(i + 1) % n]),
        k = b / max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
      return [q[0] + (u[0] + v[0]) * k, q[1] + (u[1] + v[1]) * k];
    });
  }
  // … and a little longer at the ends where the next side gets the same: a hedge closes the corner
  function laenger(L, b, vorn, hinten) {
    const M = L.map(q => q.slice()),
      zug = (a, c) => {
        const l = abst(a, c) || 1;
        a[0] += ((a[0] - c[0]) / l) * b;
        a[1] += ((a[1] - c[1]) / l) * b;
      };
    if (vorn) zug(M[0], M[1]);
    if (hinten) zug(M[M.length - 1], M[M.length - 2]);
    return M;
  }
  function ding(art, G, i, ring) {
    const S = seiten(G),
      { linie } = S[i],
      n = S.length;
    if (art !== 'hecke') return { typ: art, linie: linie.map(q => q.slice()) };
    const M = innen(G, linie, HECKE / 2);
    if (n < 2) return { typ: art, breite: HECKE, linie: M };
    return { typ: art, breite: HECKE, linie: laenger(M, HECKE / 2, ring && ring.includes((i + n - 1) % n), ring && ring.includes((i + 1) % n)) }; // prettier-ignore
  }
  function bei(G, p, tol) {
    let best = null,
      m = tol;
    seiten(G).forEach((s, i) => {
      const { d } = zu(p, s.linie);
      if (d <= m) ((m = d), (best = i));
    });
    return best;
  }
  return { seiten, steht, offen, fragen, ding, bei, auf, teile };
})();
