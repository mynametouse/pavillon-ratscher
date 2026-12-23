// ===================== natur-fertigung 14: where the machines stand – a free place, a ready layout for every stage (FPLATZ, pure) =====================
// „Einrichten“ sets a stage into the garden in one step: a roof (the type `werkschuppen` of the workshop, else a paved yard), under it only what has to be
// bought on top of today's workshop, in the order of the wood – from the left of the one who stands before it to the right –, the router in the middle where
// one sees it. Places are fixed by hand (one looks at them), only the spot in the garden is searched: near the workshop, clear of buildings, trunks, the
// planned things and three metres of the boundary, its open side to the light.
//   FPLATZ.finde(site, { w, d, vor, nahe, items, klein, az, rand })   → { x, y, az } or null
//                               (site: GPLAN.site(); items: outlines [[x, y] …] to keep clear of; klein: today's small things, better not under the roof)
//   FPLATZ.blick(site, P, { w, d, r, seite })                  → { az, el, r, zu, tgt }         from where one sees into it, past crowns and houses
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
  function finde(S, { w, d, vor = 4, nahe, items = [], klein = [], az = [270, 180, 0, 90], rand = 3, weit = 26 }) {
    const bau = (S.buildings || []).map(b => b.foot).filter(Boolean),
      G = S.boundary || null,
      // (trunks: [x, y, half the crown's breadth, …])
      baum = (S.trees || []).filter(t => hypot(t[0] - nahe[0], t[1] - nahe[1]) < weit + 14),
      busch = (S.busch || []).filter(t => hypot(t[0] - nahe[0], t[1] - nahe[1]) < weit + 14),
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
      if (bau.some(B => abstand(K, B) < 1.55 || abstand(V, B) < 0.2)) return;
      if (items.some(B => abstand(K, B) < 0.4 || abstand(V, B) < 0.1)) return;
      // (a young tree, a planting hole, a bench of today never under the roof while there is another place at all; before it they may stand)
      for (const B of klein) wert += abstand(K, B) < 0.3 ? 40 : abstand(V, B) < 0.1 ? 2 : 0;
      // the hedge: never in it, and not with one's nose at it either
      for (const t of busch) {
        const p = [t[0], t[1]];
        if (drin(p, K)) wert += 30;
        else {
          const dk = min(...K.map((k, e) => seg(p, k, K[(e + 1) % 4]))) - (t[2] || 1);
          if (dk < 0) wert += 3 - dk * 4;
          else if (drin(p, V)) wert += 1.5;
        }
      }
      if (best && wert >= best.wert) return;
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
  // From where one looks at it: before the open side, half from above. Rays go from the eye to what stands under the roof; crowns (egg-shaped, the
  // lowest fifth is stem), houses and the hall's own three walls stop them. The usual place first, another only where that sees clearly more.
  // seite: how far the picture's middle is moved to the side for the sheet, as a share of r.
  function blick(S, P, { w, d, r, seite = 0, hoch = 2.3 }) {
    const RAD = PI / 180,
      Z = [];
    for (const [u, v, z] of [
      [-0.4, 0.3, 0.6],
      [-0.4, -0.25, 1.2],
      [-0.2, 0.1, 0.9],
      [0, -0.25, 1.2],
      [0, 0.3, 0.4],
      [0.2, 0.1, 0.9],
      [0.4, 0.3, 0.6],
      [0.4, -0.25, 1.2],
      [-0.2, -0.3, 1.4],
      [0.2, -0.3, 1.4],
    ]) {
      const p = WPREIN.welt(P, u * w, v * d);
      Z.push([p[0], p[1], z]);
    }
    const nah = 3 * r,
      T = (S.trees || []).filter(t => hypot(t[0] - P.x, t[1] - P.y) < nah),
      // what leaves there are, as eggs: [middle, half breadth, half height] – crowns, and the bushes of the hedge down to the ground
      EI = [
        ...T.map(t => [[t[0], t[1], (t[3] || 6) * 0.61], (t[2] || 2) * 1.08, (t[3] || 6) * 0.41]),
        ...(S.busch || [])
          .filter(t => hypot(t[0] - P.x, t[1] - P.y) < nah)
          .map(t => [[t[0], t[1], (t[3] || 1.6) * 0.5], (t[2] || 1) * 1.05, (t[3] || 1.6) * 0.55]),
      ],
      H = (S.buildings || []).filter(b => b.foot && b.foot.some(p => hypot(p[0] - P.x, p[1] - P.y) < nah));
    // 1: free · 0: something stands in the way · between: a stem, a narrow one
    const frei = (a, b) => {
      const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      let f = 1;
      for (const [c, br, ho] of EI) {
        const q = [(a[0] - c[0]) / br, (a[1] - c[1]) / br, (a[2] - c[2]) / ho],
          g = [D[0] / br, D[1] / br, D[2] / ho],
          A = g[0] * g[0] + g[1] * g[1] + g[2] * g[2],
          B = q[0] * g[0] + q[1] * g[1] + q[2] * g[2],
          C = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - 1,
          W = B * B - A * C;
        if (C < 0) return 0;
        if (W > 0) {
          const k = (-B - Math.sqrt(W)) / A;
          if (k > 0 && k < 1) return 0;
        }
      }
      for (const t of T) if (seg([t[0], t[1]], a, b) < 0.25) f = min(f, 0.6);
      for (let i = 1; i < 40; i++) {
        const p = [a[0] + (D[0] * i) / 40, a[1] + (D[1] * i) / 40],
          z = a[2] + (D[2] * i) / 40,
          l = WPREIN.lokal(P, p[0], p[1]);
        for (const b of H) if (z < (b.h || 3) && drin(p, b.foot)) return 0;
        if (abs(l[0]) < w / 2 + 0.2 && abs(l[1]) < d / 2 + 0.2 && z < hoch) {
          // it enters over the open side, or through a wall
          if (l[1] < d / 2 - 0.5 && abs(l[0]) > w / 2 - 0.25) return 0;
          break;
        }
      }
      return f;
    };
    let best = null;
    const front = P.az - 90;
    for (const [i, k] of [1, 0.86, 1.12].entries())
      for (const [j, el] of [17, 22, 13, 28].entries())
        // (flat enough to look in under the front beam)
        for (const [m, da] of [24, -24, 8, -8, 40, -40].entries()) {
          const az = WPREIN.n360(front + da),
            R = r * k,
            s = sin(az * RAD),
            c = cos(az * RAD),
            o = WPREIN.welt(P, 0, d * 0.12),
            tgt = [o[0] + c * seite * R, o[1] - s * seite * R, 0.6],
            auge = [tgt[0] + s * cos(el * RAD) * R, tgt[1] + c * cos(el * RAD) * R, tgt[2] + sin(el * RAD) * R],
            zu = 1 - Z.reduce((q, z) => q + frei(auge, z), 0) / Z.length,
            // (twigs right before the eye are as bad as a crown in the way)
            zweige = EI.some(
              ([c, br, ho]) => hypot(auge[0] - c[0], auge[1] - c[1]) < br + 1 && abs(auge[2] - c[2]) < ho + 0.8
            ),
            wert = zu * 10 + i * 0.5 + j * 0.45 + m * 0.3 + (zweige ? 2.5 : 0);
          if (!best || wert < best.wert - 1e-9) best = { az, el, r: R, zu, tgt, wert };
        }
    return best;
  }
  // ---------------------------------------------------------------- the layouts ----------------------------------------------------------------
  // turn 0: the machine's front looks to the open side, 90: to +x (the left of the one who looks in), 270: to −x
  // How arm and magazine stand to the router, in the frame of its box (gg/gg_fertigung_arm.js looks for just this). The router is open and small: the arm's column stands
  // right of the one who works at it, the magazine behind the arm at the wall. The arm comes in over the table from the right and the front; the gantry waits at the
  // back. tisch: where the finished board comes to lie (where hands lay the board in, a little table stands right of the router: 75 cm are kept for it). Behind the router 35 cm stay free: there its hose swings.
  const ZELLE = { arm: [-0.9, 0.5], magazin: [-1.25, -0.25], tisch: [-1.7, 0.6] };
  const AUF = {
    // stark: what the hall needs to bear the snow and the gusts of the place (rafters in cm, braces across), as the adviser's sums say (gbau/gb_last_hilf.js)
    halb: {
      w: 9.4,
      d: 5,
      stark: { q: 1, s: [8, 18] },
      fraese: [-0.9, -1.45],
      L: [
        ['ws-plattenwagen', 2.55, -1.92, 0, {}],
        ['ws-leimtisch', 2.9, 0.85, 0, { zwingen: 9 }],
        ['fert-fraese', -0.9, -1.45, 0, {}],
        ['ws-trockenregal', -4.25, -1.55, 90, {}],
        ['ws-trockenregal', -4.25, -0.25, 90, {}],
        ['fert-laser', -2.75, -1.9, 0, {}],
        ['ws-packtisch', -3.2, 1.3, 0, {}],
      ],
    },
    zelle: {
      w: 11,
      d: 5.4,
      stark: { q: 1, s: [8, 20] },
      fraese: [-0.35, -1.65],
      L: [
        ['ws-plattenwagen', 3.85, -2.15, 0, {}],
        ['ws-presse', 3.55, 0.75, 0, { l: 2.5 }],
        ['fert-fraese', -0.35, -1.65, 0, {}],
        ['fert-magazin', -0.35 + ZELLE.magazin[0], -1.65 + ZELLE.magazin[1], 0, {}],
        ['fert-arm', -0.35 + ZELLE.arm[0], -1.65 + ZELLE.arm[1], 0, {}],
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
      stark: { q: 1, s: [8, 20] },
      fraese: [0.75, -1.7],
      L: [
        ['ws-plattenwagen', 3.95, -2.15, 0, {}],
        ['fert-leimstation', 4.1, 0.55, 0, {}],
        ['fert-fraese', 0.75, -1.7, 0, {}],
        ['fert-magazin', 0.75 + ZELLE.magazin[0], -1.7 + ZELLE.magazin[1], 0, {}],
        ['fert-arm', 0.75 + ZELLE.arm[0], -1.7 + ZELLE.arm[1], 0, {}],
        ['ws-trockenkammer', -3.15, -1.98, 0, {}],
        ['fert-tauchbad', -5.5, -1.95, 90, {}],
        ['fert-wagen', -5.45, -0.35, 90, {}],
        ['fert-kamera', -1.75, 1.75, 0, {}],
        ['fert-laser', -3.2, 1.75, 0, {}],
        ['ws-packtisch', -4.75, 1.9, 0, {}],
      ],
    },
    // V28: the yard where one watches the block become blanks (gg/gg_fertigung_block.js): nothing of it stays
    block: { w: 7.4, d: 3.7, L: [] },
    // the router alone, a roof of its own over it
    fraese: {
      w: 3.6,
      d: 3.2,
      stark: { q: 1 },
      fraese: [-0.1, -0.55],
      L: [['fert-fraese', -0.1, -0.55, 0, {}]],
    },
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
    'ws-plattenwagen',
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
  return { ZELLE, finde, blick, aufstellung, setze, weg, abstand, drin, AUF, REIHE };
})();
if (typeof window !== 'undefined') window.FPLATZ = FPLATZ;
