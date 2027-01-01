// ===================== planer: doors and windows where the photograph has them (BAUWAND, pure) =====================
// A shed out of the pattern book covers its outline, but its door and its windows are where the pattern has them, and what hangs in the wrong place is the first thing one sees. The picture
// knows better: from where it was taken is known (bau_passt.js), so every wall one sees in it can be laid flat, two centimetres a point. Whether a door or a window is there says a small head
// on what the scissors' own eye has seen anyway (lazy/ideen.js 'ganz': karte), coarsely; where exactly it begins and ends say the edges of the photograph. What the picture shows is built, what
// it does not show is left out, and a wall nobody sees stays closed.
//   BAUWAND.plan(m, choice, plan, q, { breit, hoch, M, px, karte }, box) → { plan, waende }: with its openings where they are in the picture, or null: a pattern without such walls, no map, no wall to be seen
//     m: the pattern, its parts that belong to a door or a window marked o: 1 (viz3/extra/planer-ideen/werkstatt/muster/haus.mjs)      plan, q: as it lies there (bau_wahl.js)
//     karte: { um: [x0, y0, x1, y1], w, h, p }: a window, a door (0 … 1) in each of the 32 × 32 fields of the part um of the picture, of which it fills w × h of 512 × 512 points
//   BAUWAND.farben(mats, waende)     its frames in the colour the picture has them in, once the wall has its own (BAUPASST.toene)
//   BAUWAND.waende(plan, box, q, foto) → the walls one sees, laid flat      BAUWAND.finde(wall) → [{ k: 't' | 'f', x0, y0, x1, y1, s }] in metres from its lower left corner
import { BAUFORM } from './bau_form.js';
import { BAUMUSTER } from './bau_muster.js';
import { BAUPASST } from './bau_passt.js';
import { BAUPLAN } from './bau_plan.js';
export const BAUWAND = (() => {
  const { abs, ceil, floor, hypot, log, max, min, round, sign, sqrt } = Math,
    Z = 0.02, // metres per point
    N = 32, // the fields of the map
    FELD = 16, // … and how many of the 512 points one is broad
    RAHMEN = 3; // points a frame is broad

  // ---------------- the walls ----------------
  // (what is there twice, mirrored, is two walls)
  const einzeln = p =>
    !p.mirror
      ? [p]
      : [...p.mirror].reduce(
          (L, s) => [...L, ...L.map(({ mirror: _, ...w }) => ((w.plane === 'side') === (s === 'x') ? { ...w, at: -w.at } : { ...w, outline: w.outline.map(([u, v]) => [-u, v]) }))], // prettier-ignore
          [p]
        ).map(({ mirror: _, ...w }) => w); // prettier-ignore
  const istWand = p => p.is === 'plate' && p.mat === 'wall' && p.plane !== 'top' && !p.rot && !p.repeat;
  const innen = (O, u, v) => {
    let d = false;
    for (let i = 0, j = O.length - 1; i < O.length; j = i++) {
      const [[a, b], [c, e]] = [O[i], O[j]];
      if (b > v !== e > v && u < ((c - a) * (v - b)) / (e - b) + a) d = !d;
    }
    return d;
  };
  function waende(plan, box, q, foto, L = null) {
    const { breit, hoch, M, px, karte } = foto,
      l = max(breit, hoch),
      h = box[4] - box[1],
      c = [0, 1, 2].map(e => (box[e] + box[e + 3]) / 2),
      s = [q.sx ?? 1, 1, q.sz ?? 1],
      { ort } = BAUPASST.kamera(q),
      // (what its own roof, its own posts stand before is not to be seen)
      B = L && BAUPASST.bild({ L, box }, q, foto, 480);
    return plan.parts.flatMap((p, nr) => {
      if (!istWand(p)) return [];
      const seite = p.plane === 'side',
        e = seite ? 0 : 2,
        n = sign(p.at - c[e]) || 1,
        // (seen from outside, to the right)
        re = seite ? -n : n,
        U = p.outline.map(o => o[0] * re),
        V = p.outline.map(o => o[1]),
        [u0, u1, v0, v1] = [min(...U), max(...U), min(...V), max(...V)],
        aus = p.at + n * (p.thick / 2),
        punkt = (u, v) => (seite ? [aus, v, u * re] : [u * re, v, aus]),
        mitte = punkt((u0 + u1) / 2, (v0 + v1) / 2).map((v, i) => ort[i] - ((v - c[i]) / h) * s[i]),
        W = { nr, seite, n, re, aus, u0, u1, v0, v1, cos: (n * mitte[e]) / hypot(...mitte), su: s[seite ? 2 : 0] };
      if (W.cos < 0.12) return [W];
      const b = (W.b = max(8, round(((u1 - u0) * W.su) / Z))),
        t = (W.h = max(8, round((v1 - v0) / Z))),
        P = new Float32Array(b * t * 3);
      for (let j = 0; j < t; j++)
        for (let i = 0; i < b; i++) punkt(u0 + ((i + 0.5) / b) * (u1 - u0), v1 - ((j + 0.5) / t) * (v1 - v0)).forEach((v, a) => (P[(j * b + i) * 3 + a] = (v - c[a]) / h)); // prettier-ignore
      const Q = BAUPASST.wirf({ P, Q: new Float32Array(P.length) }, q);
      W.C = new Float32Array(b * t * 3); // its colours, roots of what the picture has
      W.da = new Uint8Array(b * t); // is it the thing there, or something in front of it?
      W.in = new Uint8Array(b * t); // … and is it wall at all, or above it?
      W.f = new Float32Array(b * t); // a window there, a door there
      W.t = new Float32Array(b * t);
      const zelle = (e, x, y) => karte.p[(e * N + y) * N + x];
      const O = p.outline.map(([a, v]) => [a * re, v]);
      for (let k = 0; k < b * t; k++) {
        if (!(W.in[k] = +innen(O, u0 + (((k % b) + 0.5) / b) * (u1 - u0), v1 - ((floor(k / b) + 0.5) / t) * (v1 - v0)))) continue; // prettier-ignore
        const u = (Q[k * 3] * l) / breit + 0.5,
          v = (Q[k * 3 + 1] * l) / hoch + 0.5,
          x = floor(((u - M.x0) / (M.x1 - M.x0)) * M.b),
          y = floor(((v - M.y0) / (M.y1 - M.y0)) * M.h);
        if (x < 0 || y < 0 || x >= M.b || y >= M.h || M.a[y * M.b + x] < 128) continue;
        if (B && Q[k * 3 + 2] > B.tief[min(B.h - 1, floor(v * B.h)) * B.b + min(B.b - 1, floor(u * B.b))] + 0.035) continue; // prettier-ignore
        W.da[k] = 1;
        for (let a = 0; a < 3; a++) W.C[k * 3 + a] = sqrt(px[(y * M.b + x) * 4 + a] / 255);
        // (between the fields of the map from one to the next)
        const fx = max(0, min(N - 1.001, (((u - karte.um[0]) / (karte.um[2] - karte.um[0])) * karte.w) / FELD - 0.5)),
          fy = max(0, min(N - 1.001, (((v - karte.um[1]) / (karte.um[3] - karte.um[1])) * karte.h) / FELD - 0.5)),
          [i, j] = [floor(fx), floor(fy)],
          [a, d] = [fx - i, fy - j];
        for (const [e, F] of [[0, W.f], [1, W.t]]) F[k] = (zelle(e, i, j) * (1 - a) + zelle(e, i + 1, j) * a) * (1 - d) + (zelle(e, i, j + 1) * (1 - a) + zelle(e, i + 1, j + 1) * a) * d; // prettier-ignore
      }
      W.voll =
        W.da.reduce((s, v) => s + v, 0) /
        max(
          1,
          W.in.reduce((s, v) => s + v, 0)
        );
      // (how many points of the picture one metre of it has, across and up)
      const e1 = (((t >> 1) * b + (b >> 1)) | 0) * 3,
        weit = o => (hypot(Q[e1 + o * 3] - Q[e1], Q[e1 + o * 3 + 1] - Q[e1 + 1]) * l * M.b) / ((M.x1 - M.x0) * breit) / (5 * Z); // prettier-ignore
      W.fein = min(weit(5), weit(5 * b));
      return [W];
    });
  }

  // ---------------- its openings ----------------
  const logit = p => log(max(1e-4, min(1 - 1e-4, p)) / (1 - max(1e-4, min(1 - 1e-4, p)))),
    flaeche = ([x0, y0, x1, y1]) => (x1 - x0) * (y1 - y0),
    teilt = (p, q) => max(0, min(p[2], q[2]) - max(p[0], q[0])) * max(0, min(p[3], q[3]) - max(p[1], q[1]));
  // where the picture changes across (z 0) and downwards (z 1), 1: as strongly as its strongest edges
  function kanten({ b, h, C, da }, z) {
    const o = z ? b : 1,
      n = b * h,
      G = new Float32Array(n),
      A = new Float32Array(n);
    for (let y = z; y < h - z; y++)
      for (let x = 1 - z; x < b - 1 + z; x++) {
        const k = y * b + x;
        if (da[k] && da[k - o] && da[k + o])
          G[k] = hypot(...[0, 1, 2].map(e => C[(k + o) * 3 + e] - C[(k - o) * 3 + e]));
      }
    const L = G.filter(v => v > 0).sort(),
      g = max(0.05, L[floor(L.length * 0.93)] || 1);
    for (let k = 0; k < n; k++) A[k] = min(1, max(G[k], 0.9 * (G[k - o] || 0), 0.9 * (G[k + o] || 0)) / g);
    return A;
  }
  // what its colour says of a point: the map knows roughly what is wall and what is an opening, so the colours of both are known, and with them where exactly one ends
  function farbe({ b, h, C, da, f, t }) {
    const n = b * h,
      [auf, zu] = [0, 1].map(() => new Float32Array(1000)),
      R = new Float32Array(n),
      fach = k => min(9, floor(C[k * 3] * 10)) * 100 + min(9, floor(C[k * 3 + 1] * 10)) * 10 + min(9, floor(C[k * 3 + 2] * 10)); // prettier-ignore
    let P = Float32Array.from({ length: n }, (_, k) => min(1, f[k] + t[k]));
    for (let mal = 0; mal < MASS.mal; mal++) {
      auf.fill(0);
      zu.fill(0);
      let [a, z] = [0, 0];
      for (let k = 0; k < n; k++) if (da[k]) ((auf[fach(k)] += P[k]), (zu[fach(k)] += 1 - P[k]), (a += P[k]), (z += 1 - P[k])); // prettier-ignore
      // (a colour is never alone: what lies next to it counts half)
      const weich = H => H.map((v, i) => { let s = v; for (const d of [1, 10, 100]) s += 0.5 * ((floor(i / d) % 10 ? H[i - d] : 0) + (floor(i / d) % 10 < 9 ? H[i + d] : 0)); return s; }), // prettier-ignore
        [A, Z] = [weich(auf), weich(zu)];
      for (let k = 0; k < n; k++) if (da[k]) R[k] = max(-2, min(2, log((A[fach(k)] / (a + 1) + 0.002) / (Z[fach(k)] / (z + 1) + 0.002)))); // prettier-ignore
      P = P.map((_, k) => 1 / (1 + Math.exp(-(logit(min(1, f[k] + t[k])) + R[k]))));
    }
    return R;
  }
  // sums of a field over any rectangle
  function summe(b, h, f) {
    const A = new Float64Array((b + 1) * (h + 1));
    for (let y = 0; y < h; y++)
      for (let x = 0, s = 0; x < b; x++) A[(y + 1) * (b + 1) + x + 1] = A[y * (b + 1) + x + 1] + (s += f(y * b + x));
    return ([x0, y0, x1, y1]) =>
      A[y1 * (b + 1) + x1] - A[y0 * (b + 1) + x1] - A[y1 * (b + 1) + x0] + A[y0 * (b + 1) + x0];
  }
  // as much as its points speak for it, and as its sides lie on edges that end at its corners (the joints of boards go on)
  const MASS = {
    rand: 0.35, // how much its edges count beside its points, from how strong on (ab), and less when they go on beyond its corners (weiter)
    ab: 0.45,
    weiter: 0.1,
    fenster: 0.38, // from where on the map speaks for a window, for a door, and how much of a door may be window
    tuer: 0.45,
    glas: 0.55,
    farbe: 0.6, // how much its colours say, learned how often (of a door nothing: it may be of the boards the wall is of)
    mal: 2,
    leer: -1, // what is hidden speaks against it
    zeigt: 0.25, // so much has to speak for it, for two instead of one broad one (teil)
    teil: 0.1,
    glas2: 0.2,
    zweite: 0.18, // the only door of a hut may be seen less well: from where on the map speaks for it then, how much has to, and how much windows in its place say against it
    einzige: 0.3,
    statt: 0.5,
  };
  // (tuer: only the likeliest door, however little speaks for it)
  function finde(W, tuer = false) {
    const { b, h, da } = W,
      [E0, E1] = [kanten(W, 0), kanten(W, 1)],
      auf = summe(b, h, k => E0[k]),
      quer = summe(b, h, k => E1[k]),
      stimme = (p, t) => max(-2, min(2, logit(p) - logit(t))),
      ton = farbe(W),
      // (a frame's breadth from where the wall ends there is no room for it)
      aus = summe(b, h, k => 1 - W.in[k]),
      eng = Uint8Array.from({ length: b * h }, (_, k) => {
        const [x, y] = [k % b, floor(k / b)];
        return +(
          x < RAHMEN ||
          y < RAHMEN ||
          x >= b - RAHMEN ||
          aus([x - RAHMEN, y - RAHMEN, x + RAHMEN + 1, y + 1]) > 0
        );
      }),
      wahl = (p, t, w) => summe(b, h, k => (eng[k] ? -6 : da[k] ? max(-2, min(2, stimme(p(k), t) + w * ton[k])) : MASS.leer)), // prettier-ignore
      F = {
        f: wahl(k => W.f[k], MASS.fenster, MASS.farbe),
        t: wahl(k => min(1, W.t[k] + (tuer ? MASS.glas2 : MASS.glas) * W.f[k]), tuer ? MASS.zweite : MASS.tuer, 0),
      },
      pf = summe(b, h, k => W.f[k]),
      pt = summe(b, h, k => W.t[k]),
      cm = v => round(v / Z / 100),
      R6 = cm(12),
      hoch = (x, y0, y1) => (x < 0 || x >= b || y1 <= y0 ? 0 : auf([x, max(0, y0), x + 1, min(h, y1)]) / (y1 - y0)),
      breit = (y, x0, x1) => (y < 0 || y >= h || x1 <= x0 ? 0 : quer([max(0, x0), y, min(b, x1), y + 1]) / (x1 - x0));
    function wert(q, art) {
      const [x0, y0, x1, y1] = q,
        t = art === 't',
        seite = x => hoch(x, y0, y1) - MASS.weiter * (hoch(x, y0 - R6, y0) + (t ? 0 : hoch(x, y1, y1 + R6))) - MASS.ab,
        kante = y => breit(y, x0, x1) - MASS.weiter * (breit(y, x0 - R6, x0) + breit(y, x1, x1 + R6)) - MASS.ab;
      return F[art](q) * Z * Z + MASS.rand * Z * ((seite(x0) + seite(x1 - 1)) * (y1 - y0) + (kante(y0) + (t ? 0 : kante(y1 - 1))) * (x1 - x0)); // prettier-ignore
    }
    // from where the map is surest, far from each other
    const P = [];
    for (let y = 4; y < h - 4; y += 4)
      for (let x = 4; x < b - 4; x += 4) {
        const s = (pf([x - 4, y - 4, x + 4, y + 4]) + pt([x - 4, y - 4, x + 4, y + 4])) / 64;
        if (s > (tuer ? 0.1 : 0.3)) P.push([x, y, s]);
      }
    const K = P.sort((p, q) => q[2] - p[2]).reduce((L, p) => (L.length < 16 && L.every(q => abs(p[0] - q[0]) > 12 || abs(p[1] - q[1]) > 12) ? [...L, p] : L), []), // prettier-ignore
      R = [];
    for (const [x, y] of K)
      for (const [art, w, v] of [
        ['f', 30, 40],
        ['f', 60, 70],
        ['f', 70, 120],
        ['f', 140, 90],
        ['t', 80, 180],
        ['t', 80, 130],
        ['t', 160, 180],
        ['t', 110, 150],
      ]) {
        // prettier-ignore
        if (tuer && (art !== 't' || w > 120)) continue;
        const t = art === 't',
          [kb, kh] = t ? [cm(45), cm(90)] : [cm(22), cm(22)];
        let q = [max(0, x - (cm(w) >> 1)), max(0, t ? h - cm(v) : y - (cm(v) >> 1)), min(b, x + (cm(w) >> 1)), min(h, t ? h : y + (cm(v) >> 1))], // prettier-ignore
          s = wert(q, art);
        // (one side after the other, as long as it gets better)
        for (let mal = 0, besser = true; mal < 8 && besser; mal++) {
          besser = false;
          for (const e of [0, 2, 1, 3])
            for (let d = -20; d <= 20; d++) {
              const m = [...q];
              m[e] += d;
              if (!d || m[e] < 0 || m[e] > (e % 2 ? h : b) || m[2] - m[0] < kb || m[3] - m[1] < kh || (t && (h - m[3]) * Z > 0.35) || (tuer && m[2] - m[0] > cm(125))) continue; // prettier-ignore
              const w = wert(m, art);
              if (w > s + 1e-6) ((s = w), (q = m), (besser = true));
            }
        }
        R.push({ k: art, q, s });
      }
    const sagt = ({ k, q, s }) => ({ k, s, q, x0: q[0] * Z, x1: q[2] * Z, y0: (h - q[3]) * Z, y1: (h - q[1]) * Z, pf: pf(q) / flaeche(q), pt: pt(q) / flaeche(q) }); // prettier-ignore
    if (tuer)
      return R.sort((p, q) => q.s - p.s)
        .slice(0, 1)
        .map(sagt)[0];
    // the best of them, none over another
    const stoert = (o, r) => teilt(o.q, r.q) > 0.15 * min(flaeche(o.q), flaeche(r.q)),
      da0 = new Set(),
      A = R.filter(r => r.s > MASS.zeigt)
        .sort((p, q) => q.s - p.s)
        .filter(r => !da0.has('' + r.k + r.q) && da0.add('' + r.k + r.q)),
      G = A.reduce((L, r) => (L.some(o => stoert(o, r)) ? L : [...L, r]), []);
    // (one broad window, or two beside each other? whatever together has more that speaks for it)
    for (let i = 0; i < G.length; i++) {
      const o = G[i],
        U = A.filter(r => r !== o && stoert(o, r) && !G.some(g => g !== o && stoert(g, r))).slice(0, 14);
      let best = [[o], o.s];
      const suche = (L, s, j) => {
        if (L.length > 1 && s - MASS.teil * (L.length - 1) > best[1]) best = [L, s - MASS.teil * (L.length - 1)];
        for (let n = j; n < U.length; n++) if (!L.some(l => stoert(l, U[n]))) suche([...L, U[n]], s + U[n].s, n + 1);
      };
      suche([], 0, 0);
      if (best[0].length > 1) (G.splice(i, 1, ...best[0]), (i += best[0].length - 1));
    }
    return G.sort((p, q) => q.s - p.s).map(sagt);
  }

  // ---------------- what they are made of ----------------
  // (x to the right as one stands before it, from its middle; y from the ground; z towards whoever stands there, 0: the outside of the wall. k: how much narrower everything is drawn because
  // the whole house is made broader afterwards)
  const kasten = (x, y, z, b, h, t, mat) => ({ is: 'box', at: [x, y, z], size: [b, h, t], mat });
  // the frame round a door, and what opens it
  const zarge = (b, y, h, k) => [
    ...[-1, 1].map(s => kasten(s * (b / 2 + 0.035 * k), y + h / 2, 0.014, 0.07 * k, h, 0.03, 'frame')),
    kasten(0, y + h + 0.035, 0.014, b + 0.14 * k, 0.07, 0.03, 'frame'),
  ];
  // one leaf of it, in its room x ± b / 2: boards and two rails, or glass from a height on; griff: on which side its handle is
  function blatt(x, b, y, h, k, { mat, glas, griff, kreuz }) {
    const B = b - 0.012 * k,
      L = [];
    if (glas > 0) L.push(kasten(x, y + (glas * h) / 2, -0.005, B, glas * h, 0.034, mat));
    if (glas > 0 && glas < 1) for (const t of [0.05, glas - 0.06]) L.push(kasten(x, y + t * h + 0.03, 0.018, B - 0.06 * k, 0.08, 0.014, mat)); // prettier-ignore
    if (glas >= 1) {
      // (boards all the way up: two rails across, or the cross of a barn)
      const leiste = kreuz ? 'frame' : mat,
        d = kreuz ? 0.09 : 0.1;
      for (const t of kreuz ? [0.03, 0.5, 0.97] : [0.14, 0.84]) L.push(kasten(x, y + t * h, 0.02, B - 0.04 * k, d, 0.018, leiste)); // prettier-ignore
      if (kreuz) for (const s of [-1, 1]) L.push(kasten(x + s * (B / 2 - 0.05 * k), y + h / 2, 0.02, d * k, h - 0.03, 0.018, leiste), { is: 'bar', from: [x - s * (B / 2 - 0.08 * k), y + 0.1, 0.0205], to: [x + s * (B / 2 - 0.08 * k), y + 0.48 * h, 0.0205], thick: [0.07, 0.018], mat: leiste }); // prettier-ignore
      else for (const t of [0.14, 0.84]) L.push(kasten(x - griff * (B / 2 - 0.15 * k), y + t * h, 0.032, 0.28 * k, 0.035, 0.006, 'iron')); // prettier-ignore
    } else {
      // (glass above: a frame of its own and two bars)
      const [u, o] = [y + max(glas * h, 0.06), y + h - 0.07],
        m = (u + o) / 2,
        r = 0.07;
      L.push(kasten(x, m, 0.002, B - 0.1 * k, o - u, 0.012, 'pane'));
      for (const s of [-1, 1]) L.push(kasten(x + s * (B / 2 - (r / 2) * k), m, 0.002, r * k, o - u + 0.14, 0.04, mat));
      for (const t of [u - 0.02, o + 0.035]) L.push(kasten(x, t, 0.002, B, r, 0.04, mat));
      if (o - u > 0.5) L.push(kasten(x, m, 0.01, B - 0.14 * k, 0.025, 0.02, mat));
      if (b / k > 0.62 && o - u > 0.5 && glas > 0.2) L.push(kasten(x, m, 0.01, 0.025 * k, o - u, 0.02, mat));
    }
    L.push(kasten(x + griff * (B / 2 - 0.07 * k), y + 0.5 * h, 0.034, 0.03 * k, 0.14, 0.03, 'iron'));
    return L;
  }
  const tuer = (b, y, h, k, o) => {
    const n = o.fluegel,
      w = b / n;
    return [
      ...zarge(b, y, h, k),
      ...Array.from({ length: n }, (_, i) => blatt((i - (n - 1) / 2) * w, w, y, h, k, { ...o, griff: n === 1 ? 1 : i < n / 2 ? 1 : -1 })).flat(), // prettier-ignore
    ];
  };
  // a pane, its bars, its frame and a sill
  const fenster = (b, y, h, k, { nx, ny }) => [
    kasten(0, y + h / 2, -0.01, b - 0.02 * k, h - 0.02, 0.012, 'pane'),
    ...Array.from({ length: nx - 1 }, (_, i) => kasten(((i + 1) / nx - 0.5) * b, y + h / 2, 0.004, 0.026 * k, h, 0.024, 'frame')), // prettier-ignore
    ...Array.from({ length: ny - 1 }, (_, i) => kasten(0, y + ((i + 1) / ny) * h, 0.004, b, 0.026, 0.024, 'frame')),
    ...[-1, 1].map(s => kasten(s * (b / 2 + 0.03 * k), y + h / 2, 0.016, 0.06 * k, h + 0.12, 0.03, 'frame')),
    kasten(0, y + h + 0.03, 0.016, b + 0.12 * k, 0.06, 0.03, 'frame'),
    kasten(0, y - 0.03, 0.03, b + 0.18 * k, 0.04, 0.08, 'frame'),
  ];

  // ---------------- what it is, as the picture has it ----------------
  // the middle of a list
  const mitte = L => L.sort((a, b) => a - b)[L.length >> 1] || 0;
  // how light a rectangle of the wall is (linear), only what is the thing
  function hell({ b, C, da }, [x0, y0, x1, y1], aus = []) {
    const L = [];
    for (let y = y0; y < y1; y += 2)
      for (let x = x0; x < x1; x += 2) {
        const k = y * b + x;
        if (da[k] && !aus.some(q => x >= q[0] && x < q[2] && y >= q[1] && y < q[3])) L.push(0.3 * C[k * 3] ** 4 + 0.59 * C[k * 3 + 1] ** 4 + 0.11 * C[k * 3 + 2] ** 4); // prettier-ignore
      }
    return mitte(L);
  }
  // the colour a list of points has in the middle (linear), or null
  function farbton({ b, h, C, da }, L) {
    const F = L.filter(([x, y]) => x >= 0 && y >= 0 && x < b && y < h && da[y * b + x]).map(([x, y]) => [0, 1, 2].map(e => C[(y * b + x) * 3 + e] ** 2)); // prettier-ignore
    return F.length > 7 ? [0, 1, 2].map(e => mitte(F.map(f => f[e]))) : null;
  }
  // a band round a rectangle, from a to e points outside of it (below 0: inside)
  function band([x0, y0, x1, y1], a, e, unten) {
    const L = [];
    for (let d = a; d < e; d++) {
      for (let y = y0; y < y1; y++) L.push([x0 - 1 - d, y], [x1 + d, y]);
      for (let x = x0; x < x1; x++) (L.push([x, y0 - 1 - d]), unten && L.push([x, y1 + d]));
    }
    return L;
  }
  const weit = (a, b) => hypot(...a.map((v, i) => sqrt(v) - sqrt(b[i])));
  // the frame round an opening: outside of what was found, or inside of it (then that was the frame's outer edge), or of the colour of the wall
  function zarge0(W, r, wand) {
    const [x0, y0, x1, y1] = r.q,
      aus = farbton(W, band(r.q, 0, 2, r.k === 'f')),
      ein = farbton(W, band(r.q, -3, -1, r.k === 'f')),
      [u, v] = [(x1 - x0) >> 2, (y1 - y0) >> 2],
      M = [];
    for (let y = y0 + v; y < y1 - v; y += 2) for (let x = x0 + u; x < x1 - u; x += 2) M.push([x, y]);
    const kern = farbton(W, M);
    if (!wand || !kern) return null;
    if (aus && weit(aus, wand) > 0.14 && weit(aus, kern) > 0.14) return { f: aus, innen: false };
    // (white before a white curtain is a frame too, dark before the dark is nothing but the pane)
    if (ein && weit(ein, wand) > 0.14 && (weit(ein, kern) > 0.14 || kern[1] > 0.2)) return { f: ein, innen: true };
    return { f: wand, innen: false };
  }
  // into how many panes it is divided, across (z 0) or upwards: a bar is a line all along, and there are as many of them as there are steps
  function teile(W, E, q, z) {
    const [a, e, u, o] = z ? [q[1], q[3], q[0], q[2]] : [q[0], q[2], q[1], q[3]],
      n = e - a,
      L = Float32Array.from({ length: n }, (_, i) => {
        let s = 0;
        for (let t = u + 2; t < o - 2; t++) s += E[z ? (a + i) * W.b + t : t * W.b + a + i];
        return s / max(1, o - u - 4);
      }),
      alle = L.reduce((s, v) => s + v, 0) / n;
    let best = [1, 0.12];
    for (const t of [2, 3, 4]) {
      if ((n * Z) / t < 0.14) break;
      let s = 0;
      for (let i = 1; i < t; i++) {
        const m = round((i / t) * n);
        s += max(...L.slice(max(0, m - 2), m + 3));
      }
      const w = s / (t - 1) - alle - 0.04 * (t - 2);
      if (w > best[1]) best = [t, w];
    }
    return best[0];
  }
  // a rectangle with all that is to be said about it
  function deute(W, r, wand = 1) {
    const [x0, y0, x1, y1] = r.q,
      breit = (x1 - x0) * Z,
      hoch = (y1 - y0) * Z,
      // (a door reaches down to the ground, and one goes through it upright)
      tuer = r.y0 < 0.34 && hoch > 1.05 && hoch > 1.15 * min(breit, 1.1) && (r.k === 't' || r.pt > 0.25 || hoch > 1.5);
    if (!tuer) return { ...r, k: 'f' };
    // (row by row from the ground: where it turns into a window)
    let glas = 1;
    const z = y => {
      let [f, t] = [0, 0];
      for (let x = x0; x < x1; x++) ((f += W.f[y * W.b + x]), (t += W.t[y * W.b + x]));
      return f > t;
    };
    for (let y = y1 - 1; y >= y0; y--)
      if (z(y) && z(max(y0, y - 8))) {
        glas = (y1 - 1 - y) / (y1 - y0);
        break;
      }
    if (glas > 0.72) glas = 1;
    else if (glas < 0.16) glas = 0;
    const licht = hell(W, r.q);
    return { ...r, k: 't', glas, fluegel: breit < 1.18 ? 1 : breit < 2.3 ? 2 : round(breit / 0.95), offen: licht < 0.02 && licht < 0.3 * wand }; // prettier-ignore
  }

  // ---------------- the plan with all of that ----------------
  // (a wall is seen well enough to say what is not in it)
  const gesehen = W => W.cos > 0.3 && W.voll > 0.5;
  function setze(m, wahl, plan, q, foto, box) {
    const roh = BAUMUSTER.plan(m, wahl, true);
    roh.parts = roh.parts.flatMap(p => (istWand(p) ? einzeln(p) : [p]));
    const { plan: P } = BAUPLAN.lies(roh);
    if (!P) return null;
    const L = waende(P, box, q, foto, BAUFORM.baue(structuredClone(P), { ziel: 2500, schatten: false }).L),
      sicht = L.filter(W => W.f);
    if (!sicht.some(W => W.cos > 0.2)) return null;
    P.mats.frame = { ...(P.mats.trim || P.mats.wall) };
    const schon = [];
    for (const W of sicht) W.G = finde(W);
    // (a hut has a door. Where none was found for sure it is where a door is likeliest, unless windows stand there that are much surer)
    if (!sicht.some(W => W.G.some(r => deute(W, r).k === 't'))) {
      const [best] = sicht
        .filter(W => W.cos > 0.25)
        .map(W => ({ W, t: finde(W, true) }))
        .filter(e => e.t)
        .map(({ W, t }) => {
          const weg = W.G.filter(r => teilt(r.q, t.q) > 0.15 * min(flaeche(r.q), flaeche(t.q)));
          return { W, t, weg, s: t.s - MASS.statt * weg.reduce((s, r) => s + r.s, 0) };
        })
        .sort((a, b) => b.s - a.s);
      if (best && best.s > MASS.einzige) best.W.G = [best.t, ...best.W.G.filter(r => !best.weg.includes(r))];
    }
    for (const W of sicht) {
      const R = W.G,
        E = [kanten(W, 0), kanten(W, 1)],
        wand = hell(W, [0, 0, W.b, W.h], R.map(r => r.q)), // prettier-ignore
        P0 = Array.from({ length: (W.b >> 1) * (W.h >> 1) }, (_, k) => [(k % (W.b >> 1)) * 2, floor(k / (W.b >> 1)) * 2]),
        farbe0 = farbton(W, P0.filter(([x, y]) => !R.some(({ q }) => x >= q[0] - 4 && x < q[2] + 4 && y >= q[1] - 4 && y < q[3] + 4))); // prettier-ignore
      W.R = R.map(r => deute(W, r, wand)).map(r => (r.k === 'f' ? { ...r, nx: teile(W, E[0], r.q, 0), ny: teile(W, E[1], r.q, 1) } : { ...r, kreuz: wahl.door === 'barn' })); // prettier-ignore
      for (const r of W.R) {
        const z = zarge0(W, r, farbe0);
        if (!z) continue;
        r.rahmen = z.f.map((v, e) => v / max(0.004, farbe0[e]));
        // (what was found is the outer edge of the frame: what opens lies within)
        if (z.innen) ((r.x0 += 0.05), (r.x1 -= 0.05), (r.y1 -= 0.05), r.k === 'f' && (r.y0 += 0.05));
      }
      schon.push(...W.R);
    }
    // (no door anywhere one looks: then it is where nobody looks)
    if (!schon.some(r => r.k === 't')) {
      const W = L.filter(W => !gesehen(W)).sort((a, b) => a.cos - b.cos)[0];
      if (W) {
        const su = W.su,
          um = ((W.u1 - W.u0) * su) / 2;
        W.R = [
          { k: 't', x0: um - 0.42, x1: um + 0.42, y0: 0, y1: min(1.85, (W.v1 - W.v0) * 0.95), glas: 1, fluegel: 1 },
        ];
      }
    }
    let [nr, tueren] = [0, 0];
    for (const W of L) {
      const p = P.parts[W.nr],
        k = 1 / W.su;
      for (const r of W.R || []) {
        const t = r.k === 't',
          um = W.u0 + ((r.x0 + r.x1) / 2) * k,
          b = (r.x1 - r.x0) * k,
          y = max(W.v0 + 0.01, W.v0 + r.y0 - (t && r.y0 < 0.2 ? r.y0 : 0)),
          h = W.v0 + r.y1 - y,
          name = 'o' + ++nr;
        if (t) {
          r.mat = tueren++ ? 'door' + tueren : 'door';
          P.mats[r.mat] = P.mats[r.mat] || { ...P.mats.door };
        }
        P.groups[name] = t ? tuer(b, y, h, k, r) : fenster(b, y, h, k, r);
        P.parts.push({ is: 'group', use: name, at: W.seite ? [W.aus, 0, um * W.re] : [um * W.re, 0, W.aus], rot: [0, W.seite ? 90 * W.n : W.n > 0 ? 0 : 180, 0] }); // prettier-ignore
        p.holes = [...(p.holes || []), [[-b / 2, y], [b / 2, y], [b / 2, y + h], [-b / 2, y + h]].map(([a, v]) => [um * W.re + a, v])]; // prettier-ignore
      }
    }
    // (groups nobody uses any more)
    const da = new Set(P.parts.map(p => p.use));
    for (const g of Object.keys(P.groups)) if (!da.has(g)) delete P.groups[g];
    return { plan: BAUPLAN.lies(P).plan, waende: L };
  }
  // the frames in the colour the picture has them in: as much lighter or darker than the wall as they are there (mats: those of the plan, its wall in its colour already)
  function farben(mats, waende) {
    const L = waende.flatMap(W => (W.R || []).filter(r => r.rahmen).map(r => r.rahmen));
    if (!L.length || !mats.frame) return;
    const v = [0, 1, 2].map(e => mitte(L.map(r => r[e]))),
      w = BAUPASST.licht(mats.wall.color),
      f = w.map((c, e) => c * v[e]),
      z = min(1, 0.84 / max(...f));
    Object.assign(mats.frame, { kind: mats.trim ? mats.trim.kind : mats.wall.kind }, BAUPASST.stoff(f.map(c => max(0.012, c * z)), mats.frame)); // prettier-ignore
  }
  const plan = (m, wahl, P, q, foto, box) => {
    if (!foto.karte || !m.parts.some(p => p.o)) return null;
    return setze(m, wahl, P, q, foto, box);
  };
  return { plan, farben, waende, finde, deute, MASS, Z };
})();
