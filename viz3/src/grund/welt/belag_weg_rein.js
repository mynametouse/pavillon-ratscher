// ===================== planer: where a plan takes up the ways and yards of today (BELAGWEGREIN, pure) =====================
// What a plan lays on the ground takes the place of what lies there today: a lawn laid over a yard is a lawn, not a yard with blades on it, a pond is no puddle on paving. Nobody has
// to say so for each thing: the outlines tell it. What is left of a yard as a narrow strip between two beds, along the fence, or as a scrap in a corner goes with it; a way that was
// narrow before stays.
//   BELAGWEGREIN.nimmt(item, form)       does a thing of the plan take the place of what lies there? (a shed, a raised bed and stepping stones stand on it)
//   BELAGWEGREIN.rechne({ heute: [outline …], plan: [outline …], grenze }) → null: nothing | { x0, y0, res, b, h, F: 1 where it goes (cells, row by row northwards),
//                                        P: the plan's outlines that meet it, R: [[x0, x1, y0, y1] …] what goes beside them, m2 }
//   BELAGWEGREIN.drin(W, x, y)           is it gone at this place?
//   BELAGWEGREIN.schneide(net, W)        a net of BELAGREIN.netz without what is gone: cut exactly along the plan's outlines
import { GBFORM } from '../../gbau/gb_form.js';
export const BELAGWEGREIN = (() => {
  const { min, max, floor, ceil, sqrt, hypot } = Math,
    SCHMAL = 0.3, // m: what is left and nowhere twice as wide as that goes, too
    REST = 1.5, // m²: … and what is smaller than that
    ZELLEN = 260000,
    LEGT =
      /^(rasen|wiese|beet|stauden|gemuese|teich|bach|huegel|platz|weg|terrasse|kies|platten|mulch|boule|hecke|wildhecke)/;
  const nimmt = (it, form) => LEGT.test(it.typ) && !(it.o && it.o.belag === 'tritt') && !(form && form.length && Array.isArray(form[0][0])); // prettier-ignore

  // the cells whose middle lies in an outline
  function male(G, F, P, wert = 1) {
    const { x0, y0, res, b, h } = G,
      n = P.length;
    for (let j = 0; j < h; j++) {
      const y = y0 + (j + 0.5) * res,
        X = [];
      for (let i = 0, k = n - 1; i < n; k = i++) {
        const [p, q] = [P[i], P[k]];
        if (p[1] > y !== q[1] > y) X.push(p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]));
      }
      X.sort((a, c) => a - c);
      for (let i = 0; i + 1 < X.length; i += 2)
        for (let u = max(0, ceil((X[i] - x0) / res - 0.5)), e = min(b - 1, floor((X[i + 1] - x0) / res - 0.5)); u <= e; u++) F[j * b + u] = wert; // prettier-ignore
    }
    return F;
  }
  // how far each cell is from the nearest marked one, in cells (squares of distances, a row and then a column at a time)
  function weite({ b, h }, F, ja) {
    const D = new Float32Array(b * h),
      n = max(b, h),
      [f, v, z] = [new Float32Array(n), new Int32Array(n), new Float32Array(n + 1)];
    const reihe = (o, s, l) => {
      for (let i = 0; i < l; i++) f[i] = D[o + i * s];
      let k = 0;
      ((v[0] = 0), (z[0] = -1e9), (z[1] = 1e9));
      for (let i = 1; i < l; i++) {
        let t;
        do t = (f[i] + i * i - f[v[k]] - v[k] * v[k]) / (2 * (i - v[k]));
        while (t <= z[k] && --k >= 0);
        (k++, (v[k] = i), (z[k] = t), (z[k + 1] = 1e9));
      }
      k = 0;
      for (let i = 0; i < l; i++) {
        while (z[k + 1] < i) k++;
        D[o + i * s] = (i - v[k]) ** 2 + f[v[k]];
      }
    };
    for (let q = 0; q < D.length; q++) D[q] = ja(F[q], q) ? 0 : 1e8;
    for (let j = 0; j < h; j++) reihe(j * b, 1, b);
    for (let i = 0; i < b; i++) reihe(i, b, h);
    return D.map(sqrt);
  }

  function rechne({ heute, plan, grenze }) {
    if (!heute.length || !plan.length) return null;
    const kaesten = plan.map(P => GBFORM.kasten(P)),
      H0 = heute.map(P => ({ P, k: GBFORM.kasten(P) })),
      trifft = (a, c) => a[0] < c[1] && a[1] > c[0] && a[2] < c[3] && a[3] > c[2],
      da = H0.filter(q => kaesten.some(k => trifft(q.k, k)));
    if (!da.length) return null;
    const g = GBFORM.kasten(grenze),
      K = [0, 1, 2, 3].map(i => (i % 2 ? min(g[i], max(...da.map(q => q.k[i]))) : max(g[i], min(...da.map(q => q.k[i]))))), // prettier-ignore
      [w, t] = [K[1] - K[0], K[3] - K[2]];
    if (w < 0.2 || t < 0.2) return null;
    const res = max(0.1, sqrt((w * t) / ZELLEN)),
      G = { x0: K[0] - res, y0: K[2] - res, res, b: ceil(w / res) + 2, h: ceil(t / res) + 2 },
      N = G.b * G.h,
      innen = male(G, new Uint8Array(N), grenze),
      H = new Uint8Array(N),
      T = new Uint8Array(N),
      P = [];
    for (const q of da) male(G, H, q.P);
    for (let q = 0; q < N; q++) if (!innen[q]) H[q] = 0;
    plan.forEach((p, i) => {
      if (!trifft(kaesten[i], K)) return;
      const M = male(G, new Uint8Array(N), p);
      let n = 0;
      for (let q = 0; q < N; q++) if (M[q]) ((T[q] = 1), H[q] && n++);
      if (n) P.push(p);
    });
    if (!P.length) return null;
    const r = SCHMAL / res,
      F = new Uint8Array(N);
    for (let q = 0; q < N; q++) F[q] = H[q] & T[q];
    // a gap between two things of the plan, or between one of them and the border, no wider than twice that
    const zu = weite(G, T, (v, q) => v || !innen[q]),
      auf = weite(G, zu, v => v > r);
    for (let q = 0; q < N; q++) if (H[q] && auf[q] > r) F[q] = 1;
    // what is left: was it part of something wide, and is it nowhere wide any more?
    const breit = M => {
      const kern = weite(G, M, v => !v);
      return weite(G, kern, v => v > r);
    };
    const vorher = breit(H),
      rest = H.map((v, q) => (v && !F[q] ? 1 : 0)),
      nachher = breit(rest);
    for (let q = 0; q < N; q++) if (rest[q] && vorher[q] <= r && nachher[q] > r + 1) ((F[q] = 1), (rest[q] = 0));
    // … or a scrap of something larger
    const nr = new Int32Array(N);
    for (let s = 0, k = 0; s < N; s++) {
      if (!rest[s] || nr[s]) continue;
      const L = [s];
      nr[s] = ++k;
      let neben = false;
      for (let i = 0; i < L.length; i++)
        for (const [q, geht] of [
          [L[i] - 1, L[i] % G.b > 0],
          [L[i] + 1, L[i] % G.b < G.b - 1],
          [L[i] - G.b, L[i] >= G.b],
          [L[i] + G.b, L[i] < N - G.b],
        ]) {
          // prettier-ignore
          if (!geht) continue;
          if (F[q]) neben = true;
          else if (rest[q] && !nr[q]) ((nr[q] = k), L.push(q));
        }
      if (neben && L.length * res * res < REST) for (const q of L) F[q] = 1;
    }
    // beside the plan's own outlines: cells, as large rectangles as they come, reaching a little under the outlines
    const R = [],
      offen = new Map();
    for (let j = 0; j <= G.h; j++) {
      const jetzt = new Map();
      for (let i = 0; j < G.h && i < G.b; i++) {
        if (!F[j * G.b + i] || T[j * G.b + i]) continue;
        const a = i;
        while (i + 1 < G.b && F[j * G.b + i + 1] && !T[j * G.b + i + 1]) i++;
        jetzt.set(a + ':' + i, [a, i]);
      }
      for (const [k, [a, e, v]] of offen)
        if (!jetzt.has(k)) (R.push([a - 0.6, e + 1.6, v - 0.6, j + 0.6]), offen.delete(k));
      for (const [k, [a, e]] of jetzt) if (!offen.has(k)) offen.set(k, [a, e, j]);
    }
    let n = 0;
    for (let q = 0; q < N; q++) n += F[q];
    return { ...G, F, P, R: R.map(([a, e, u, o]) => [G.x0 + a * res, G.x0 + e * res, G.y0 + u * res, G.y0 + o * res]), m2: n * res * res }; // prettier-ignore
  }
  const drin = ({ x0, y0, res, b, h, F }, x, y) => {
    const i = floor((x - x0) / res),
      j = floor((y - y0) / res);
    return i >= 0 && j >= 0 && i < b && j < h && !!F[j * b + i];
  };

  // ---------------- cutting ----------------
  // a corner of what is left of a triangle: [x, y, its shares of the three corners]; the part of an outline on one side of a line (d > 0)
  function seite(Q, d) {
    const A = [];
    Q.forEach((p, i) => {
      const q = Q[(i + 1) % Q.length],
        [u, v] = [d(p), d(q)];
      if (u >= 0) A.push(p);
      if (u > 0 !== v > 0 && u !== v && u && v) {
        const t = u / (u - v);
        A.push(p.map((a, k) => a + (q[k] - a) * t));
      }
    });
    return A;
  }
  // (of the shares: a wall seen from above has no area, but it has two sides as well)
  const gross = Q => {
    let s = 0;
    for (let i = 1; i + 1 < Q.length; i++)
      s += Math.abs((Q[i][2] - Q[0][2]) * (Q[i + 1][3] - Q[0][3]) - (Q[i][3] - Q[0][3]) * (Q[i + 1][2] - Q[0][2])); // prettier-ignore
    return s;
  };
  function schneide(N, W) {
    if (!N || !W) return N;
    const C = [];
    for (const P of W.P) {
      const D = GBFORM.dreiecke(P);
      for (let i = 0; i < D.length; i += 3) C.push([P[D[i]], P[D[i + 1]], P[D[i + 2]]]);
    }
    for (const [x0, x1, y0, y1] of W.R) C.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); // prettier-ignore
    const K = [];
    for (const P of C) {
      let s = 0;
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length];
        s += p[0] * q[1] - q[0] * p[1];
      });
      if (Math.abs(s) < 1e-7) continue;
      const Q = s < 0 ? P.slice().reverse() : P;
      K.push({
        k: GBFORM.kasten(Q),
        // how far beyond each side, outwards
        L: Q.map((p, i) => {
          const q = Q[(i + 1) % Q.length],
            l = hypot(q[0] - p[0], q[1] - p[1]) || 1,
            [nx, ny] = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
          return z => (z[0] - p[0]) * nx + (z[1] - p[1]) * ny;
        }),
      });
    }
    const A = [[N.position, 3], [N.normal, 3], [N.aBe, 4], [N.aBeT, 3]], // prettier-ignore
      neu = A.map(() => []),
      ix = [],
      von = N.position.length / 3;
    let n = von;
    for (let t = 0; t < N.index.length; t += 3) {
      const e = [N.index[t], N.index[t + 1], N.index[t + 2]],
        ecke = (i, a, c, d) => [N.position[3 * i], -N.position[3 * i + 2], a, c, d];
      let S = [[ecke(e[0], 1, 0, 0), ecke(e[1], 0, 1, 0), ecke(e[2], 0, 0, 1)]];
      const k = GBFORM.kasten(S[0]);
      let heil = true;
      for (const c of K) {
        if (k[0] >= c.k[1] || k[1] <= c.k[0] || k[2] >= c.k[3] || k[3] <= c.k[2]) continue;
        const Z = [];
        for (const Q of S) {
          const teile = [];
          let innen = Q;
          for (const d of c.L) {
            if (innen.length < 3) break;
            const aussen = seite(innen, d);
            if (aussen.length > 2 && gross(aussen) > 1e-6) teile.push(aussen);
            innen = seite(innen, z => -d(z));
          }
          // (it only passes by: it stays in one piece)
          if (innen.length < 3 || gross(innen) < 1e-6) Z.push(Q);
          else ((heil = false), Z.push(...teile));
        }
        S = Z;
        if (!S.length) break;
      }
      if (heil) {
        ix.push(...e);
        continue;
      }
      for (const Q of S) {
        for (const q of Q)
          A.forEach(([F, m], a) => {
            for (let i = 0; i < m; i++)
              neu[a].push(
                a === 2 && i === 2 ? F[m * e[0] + i] : q[2] * F[m * e[0] + i] + q[3] * F[m * e[1] + i] + q[4] * F[m * e[2] + i] // prettier-ignore
              );
          });
        for (let i = 1; i + 1 < Q.length; i++) ix.push(n, n + i, n + i + 1);
        n += Q.length;
      }
    }
    if (!ix.length) return null;
    const [position, normal, aBe, aBeT] = A.map(([F], a) => {
      const Z = new Float32Array(F.length + neu[a].length);
      Z.set(F);
      Z.set(neu[a], F.length);
      return Z;
    });
    return { position, normal, aBe, aBeT, index: n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix) };
  }
  return { nimmt, rechne, drin, schneide };
})();
