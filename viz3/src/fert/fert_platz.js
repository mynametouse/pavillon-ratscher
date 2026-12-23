// ===================== natur-fertigung 14: where the machines stand – a free place, a ready layout for every stage (FPLATZ, pure) =====================
// „Einrichten“ sets a stage into the garden in one step: a roof (the type `werkschuppen` of the workshop, else a paved yard), under it only what has to be
// bought on top of today's workshop, in the order of the wood – from the left of the one who stands before it to the right –, the router in the middle where
// one sees it. Places are fixed by hand (one looks at them), only the spot in the garden is searched: near the workshop, clear of buildings, trunks, the
// planned things and three metres of the boundary, its open side to the light.
//   FPLATZ.finde(site, { w, d, vor, nahe, items, az, rand })   → { x, y, az } or null           (site: GPLAN.site(); items: outlines [[x, y] …] to keep clear of)
//   FPLATZ.aufstellung(stufe)   { w, d, L: [[typ, x, y, turn, o] …], blick }     the layout in the roof's frame (x along the front, +y the open side)
//   FPLATZ.setze(stufe, P, { halle, da })     → [{ typ, x, y, az, o }] for WPLATZ.setzeAlle
//   FPLATZ.weg(L)               the way of the wood through the list, points in the garden
import { WPREIN } from '../werk/platz_rein.js';
export const FPLATZ = (() => {
  const { hypot, min, max, cos, sin, PI, abs } = Math;
  const seg = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
    return hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const drin = (p, P) => {
    let r = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (
        P[i][1] > p[1] !== P[j][1] > p[1] &&
        p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
      )
        r = !r;
    return r;
  };
  // how far apart two outlines are (0: they touch or overlap)
  function abstand(A, B) {
    if (A.some(p => drin(p, B)) || B.some(p => drin(p, A))) return 0;
    let d = Infinity;
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < B.length; j++)
        d = min(d, seg(A[i], B[j], B[(j + 1) % B.length]), seg(B[j], A[i], A[(i + 1) % A.length]));
    return d;
  }
  function finde(S, { w, d, vor = 4, nahe, items = [], az = [270, 180, 0, 90], rand = 3, weit = 26 }) {
    const bau = (S.buildings || []).map(b => b.foot).filter(Boolean),
      G = S.boundary || null,
      // (trunks: [x, y, half the crown's breadth, …])
      baum = (S.trees || []).filter(t => hypot(t[0] - nahe[0], t[1] - nahe[1]) < weit + 14),
      mitte = G ? [G.reduce((s, p) => s + p[0], 0) / G.length, G.reduce((s, p) => s + p[1], 0) / G.length] : [0, 0];
    let best = null;
    function probe(x, y, q, a) {
      const weg = hypot(x - nahe[0], y - nahe[1]);
      // the open side to the south counts most: light falls in, and one looks at it with the garden behind
      let wert = weg + [0, 5, 7, 5][q % 4] + hypot(x - mitte[0], y - mitte[1]) * 0.05;
      if (best && wert >= best.wert) return;
      const P = { x, y, az: a },
        K = WPREIN.viereck(P, [-w / 2, w / 2, -d / 2, d / 2]),
        V = WPREIN.viereck(P, [-w / 2, w / 2, d / 2, d / 2 + vor]);
      if (G) {
        if (!K.every(p => drin(p, G)) || !V.every(p => drin(p, G))) return;
        for (let e = 0; e < G.length; e++) for (const p of K) if (seg(p, G[e], G[(e + 1) % G.length]) < rand) return;
      }
      for (const t of baum) {
        const p = [t[0], t[1]],
          r = t[2] || 2,
          dk = drin(p, K) ? 0 : min(...K.map((k, e) => seg(p, k, K[(e + 1) % 4])));
        if (dk < 1 || (r > 0.8 && drin(p, V))) return;
        // under a crown it is dark, and things fall on the roof
        if (dk < r) wert += (r - dk) * 2;
      }
      if (best && wert >= best.wert) return;
      if (S.brook && K.some(p => S.brook(p[0], p[1]) < 5)) return;
      if (bau.some(B => abstand(K, B) < 0.8 || abstand(V, B) < 0.2)) return;
      if (items.some(B => abstand(K, B) < 0.4 || abstand(V, B) < 0.1)) return;
      for (const L of S.paths || [])
        for (let e = 0; e + 1 < L.length; e++)
          if (K.some((p, j) => kreuzt(p, K[(j + 1) % 4], L[e], L[e + 1]))) wert += 6;
      if (!best || wert < best.wert) best = { x, y, az: a, q, wert };
    }
    // every metre first, from near to far; then half a metre round the best
    const N = [],
      n = Math.ceil(weit);
    for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) if (hypot(i, k) <= weit) N.push([hypot(i, k), i, k]);
    N.sort((a, b) => a[0] - b[0]);
    for (const [r, i, k] of N) {
      if (best && r >= best.wert) break;
      for (const [q, a] of az.entries()) probe(nahe[0] + i, nahe[1] + k, q, a);
    }
    if (best) {
      const { x, y, q, az: a } = best;
      for (const dx of [-0.5, 0, 0.5]) for (const dy of [-0.5, 0, 0.5]) probe(x + dx, y + dy, q, a);
    }
    return best && { x: WPREIN.r2(best.x), y: WPREIN.r2(best.y), az: best.az };
  }
  const kreuzt = (a, b, c, d) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  // ---------------------------------------------------------------- the layouts ----------------------------------------------------------------
  // turn 0: the machine's front looks to the open side, 90: to +x (the left of the one who looks in), 270: to −x
  // how arm and magazine stand to the router, in its frame: near enough to reach both places under the hood (gg/gg_fertigung_arm.js looks for just this)
  const ZELLE = { arm: [-0.55, 1.055], magazin: [-1.75, 1.055] };
  const AUF = {
    halb: {
      w: 9.4,
      d: 5,
      fraese: [-0.9, -1.62],
      L: [
        ['ws-kappsaege', 2.55, -1.92, 0, {}],
        ['ws-leimtisch', 2.9, 0.85, 0, { zwingen: 9 }],
        ['fert-fraese', -0.9, -1.62, 0, {}],
        ['ws-trockenregal', -4.25, -1.55, 90, {}],
        ['ws-trockenregal', -4.25, -0.25, 90, {}],
        ['fert-laser', -2.75, -1.9, 0, {}],
        ['ws-packtisch', -3.2, 1.3, 0, {}],
      ],
    },
    zelle: {
      w: 11,
      d: 5.4,
      fraese: [-0.35, -1.8],
      L: [
        ['ws-kappsaege', 3.35, -2.1, 0, {}],
        ['ws-presse', 3.55, 0.75, 0, { l: 2.5 }],
        ['fert-fraese', -0.35, -1.8, 0, {}],
        ['fert-magazin', -0.35 + ZELLE.magazin[0], -1.8 + ZELLE.magazin[1], 0, {}],
        ['fert-arm', -0.35 + ZELLE.arm[0], -1.8 + ZELLE.arm[1], 0, {}],
        ['fert-tauchbad', -3.35, -2.25, 0, {}],
        ['fert-wagen', -4.95, -1.55, 90, {}],
        ['ws-trockenregal', -5.05, 0.1, 90, {}],
        ['fert-laser', -2.35, 1.6, 0, { breit: 'ja' }],
        ['ws-packtisch', -4.35, 1.75, 0, {}],
      ],
    },
    linie: {
      w: 12,
      d: 5.5,
      fraese: [0.75, -1.85],
      L: [
        ['ws-kappsaege', 3.95, -2.15, 0, {}],
        ['fert-leimstation', 4.1, 0.55, 0, {}],
        ['fert-fraese', 0.75, -1.85, 0, {}],
        ['fert-magazin', 0.75 + ZELLE.magazin[0], -1.85 + ZELLE.magazin[1], 0, {}],
        ['fert-arm', 0.75 + ZELLE.arm[0], -1.85 + ZELLE.arm[1], 0, {}],
        ['ws-trockenkammer', -3.15, -1.98, 0, {}],
        ['fert-tauchbad', -5.5, -1.95, 90, {}],
        ['fert-wagen', -5.45, -0.35, 90, {}],
        ['fert-kamera', -1.75, 1.75, 0, {}],
        ['fert-laser', -3.2, 1.75, 0, {}],
        ['ws-packtisch', -4.75, 1.9, 0, {}],
      ],
    },
    // the router alone, a roof of its own over it
    fraese: { w: 3.6, d: 3.2, fraese: [-0.35, -0.6], L: [['fert-fraese', -0.35, -0.6, 0, {}]] },
  };
  const aufstellung = id => AUF[id] || null;
  function setze(id, P, { halle = null, da = [] } = {}) {
    const A = AUF[id];
    if (!A) return [];
    const L = [];
    if (halle) L.push({ typ: halle.typ, x: P.x, y: P.y, az: P.az, o: Object.assign({ w: A.w, d: A.d }, halle.o) });
    for (const [typ, x, y, dreh, o] of A.L) {
      if (da.includes(typ)) continue;
      const q = WPREIN.welt(P, x, y);
      L.push({ typ, x: WPREIN.r2(q[0]), y: WPREIN.r2(q[1]), az: WPREIN.n360(P.az + dreh), o: Object.assign({}, o) });
    }
    return L;
  }
  // the way of the wood: from where each machine takes it to where it gives it on
  const REIHE = [
    'ws-kappsaege',
    'ws-hobel',
    'ws-leimtisch',
    'ws-presse',
    'fert-leimstation',
    'ws-trockenkammer',
    'fert-magazin',
    'fert-fraese',
    'ws-trockenregal',
    'fert-tauchbad',
    'fert-wagen',
    'fert-laser',
    'fert-kamera',
    'ws-packtisch',
  ];
  function weg(L) {
    const P = [];
    for (const typ of REIHE) {
      const q = L.find(e => e.typ === typ);
      if (q) P.push({ typ, x: q.x, y: q.y, az: q.az });
    }
    return P;
  }
  return { ZELLE, finde, aufstellung, setze, weg, abstand, drin, AUF, REIHE, cos, sin, PI, abs };
})();
if (typeof window !== 'undefined') window.FPLATZ = FPLATZ;
