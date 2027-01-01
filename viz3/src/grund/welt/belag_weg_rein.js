// ===================== planer: where a plan takes up the ways and yards of today (BELAGWEGREIN, pure) =====================
// What a plan lays on the ground takes the place of what lies there today: a lawn laid over a yard is a lawn, not a yard with blades on it, a pond is no puddle on paving. Nobody has
// to say so for each thing: the outlines tell it. What is left of a yard as a narrow strip between two beds, along the fence, or as a scrap in a corner goes with it; a way that was
// narrow before stays.
//   BELAGWEGREIN.nimmt(item, form)       does a thing of the plan take the place of what lies there? (a shed, a raised bed and stepping stones stand on it)
//   BELAGWEGREIN.rechne({ heute: [outline …], plan: [outline …], grenze }) → null: nothing | { x0, y0, res, b, h, F: 1 where it goes (cells, row by row northwards),
//                                        P: the plan's outlines that meet it, R: [[x0, x1, y0, y1] …] what goes beside them, m2 }
//   BELAGWEGREIN.drin(W, x, y)           is it gone at this place?
//   BELAGWEGREIN.schneide(net, W)        a net of BELAGREIN.netz without what is gone: cut exactly along the plan's outlines
//   BELAGWEGREIN.rechneS, .schneideS     the same two as generators, for between the pictures: on 18 000 m² with four hundred things the picture stood still for five seconds
import { GBFORM } from '../../gbau/gb_form.js';
export const BELAGWEGREIN = (() => {
  const { min, max, floor, ceil, sqrt, hypot } = Math,
    SCHMAL = 0.3, // m: what is left and nowhere twice as wide as that goes, too
    REST = 1.5, // m²: … and what is smaller than that
    ZELLEN = 260000,
    LEGT =
      /^(rasen|wiese|beet|stauden|gemuese|teich|bach|huegel|platz|weg|terrasse|kies|platten|mulch|boule|hecke|wildhecke)/;
  const nimmt = (it, form) => LEGT.test(it.typ) && !(it.o && it.o.belag === 'tritt') && !(form && form.length && Array.isArray(form[0][0])); // prettier-ignore

  // the cells whose middle lies in an outline → how many of them are marked in Z
  function male(G, F, P, Z) {
    const { x0, y0, res, b, h } = G,
      n = P.length,
      k = GBFORM.kasten(P);
    let da = 0;
    for (let j = max(0, ceil((k[2] - y0) / res - 0.5)), o = min(h - 1, floor((k[3] - y0) / res - 0.5)); j <= o; j++) {
      const y = y0 + (j + 0.5) * res,
        X = [];
      for (let i = 0, k = n - 1; i < n; k = i++) {
        const [p, q] = [P[i], P[k]];
        if (p[1] > y !== q[1] > y) X.push(p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]));
      }
      X.sort((a, c) => a - c);
      for (let i = 0; i + 1 < X.length; i += 2)
        for (
          let u = max(0, ceil((X[i] - x0) / res - 0.5)), e = min(b - 1, floor((X[i + 1] - x0) / res - 0.5));
          u <= e;
          u++
        ) {
          // prettier-ignore
          F[j * b + u] = 1;
          if (Z && Z[j * b + u]) da++;
        }
    }
    return da;
  }
  const ende = g => {
    for (;;) {
      const s = g.next();
      if (s.done) return s.value;
    }
  };
  // how far each cell is from the nearest marked one, in cells (squares of distances, a row and then a column at a time)
  function* weite({ b, h }, F, ja) {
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
    yield;
    for (let j = 0; j < h; j++) {
      reihe(j * b, 1, b);
      if (j % 48 === 47) yield;
    }
    for (let i = 0; i < b; i++) {
      reihe(i, b, h);
      if (i % 48 === 47) yield;
    }
    for (let q = 0; q < D.length; q++) D[q] = sqrt(D[q]);
    return D;
  }

  function* rechneS({ heute, plan, grenze }) {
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
      innen = new Uint8Array(N),
      H = new Uint8Array(N),
      T = new Uint8Array(N),
      P = [];
    male(G, innen, grenze);
    yield;
    for (const q of da) {
      male(G, H, q.P);
      yield;
    }
    for (let q = 0; q < N; q++) if (!innen[q]) H[q] = 0;
    for (let i = 0; i < plan.length; i++) {
      if (trifft(kaesten[i], K) && male(G, T, plan[i], H)) P.push(plan[i]);
      if (i % 12 === 11) yield;
    }
    if (!P.length) return null;
    const r = SCHMAL / res,
      F = new Uint8Array(N);
    for (let q = 0; q < N; q++) F[q] = H[q] & T[q];
    // a gap between two things of the plan, or between one of them and the border, no wider than twice that
    const zu = yield* weite(G, T, (v, q) => v || !innen[q]),
      auf = yield* weite(G, zu, v => v > r);
    for (let q = 0; q < N; q++) if (H[q] && auf[q] > r) F[q] = 1;
    // what is left: was it part of something wide, and is it nowhere wide any more?
    const breit = function* (M) {
      const kern = yield* weite(G, M, v => !v);
      return yield* weite(G, kern, v => v > r);
    };
    const vorher = yield* breit(H),
      rest = H.map((v, q) => (v && !F[q] ? 1 : 0)),
      nachher = yield* breit(rest);
    for (let q = 0; q < N; q++) if (rest[q] && vorher[q] <= r && nachher[q] > r + 1) ((F[q] = 1), (rest[q] = 0));
    // … or a scrap of something larger
    const nr = new Int32Array(N);
    yield;
    for (let s = 0, k = 0; s < N; s++) {
      if (!rest[s] || nr[s]) continue;
      const L = [s];
      nr[s] = ++k;
      let neben = false;
      const schau = q => {
        if (F[q]) neben = true;
        else if (rest[q] && !nr[q]) ((nr[q] = k), L.push(q));
      };
      for (let i = 0; i < L.length; i++) {
        const q = L[i],
          u = q % G.b;
        if (u > 0) schau(q - 1);
        if (u < G.b - 1) schau(q + 1);
        if (q >= G.b) schau(q - G.b);
        if (q < N - G.b) schau(q + G.b);
        if (i % 30000 === 29999) yield;
      }
      if (neben && L.length * res * res < REST) for (const q of L) F[q] = 1;
    }
    yield;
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
  // a corner of what is left of a triangle: [x, y, its shares of the three corners]; an outline parted along a line: what lies beyond it (d > 0) and what on this side
  function trenne(Q, d) {
    const n = Q.length,
      D = Q.map(d),
      aussen = [],
      innen = [];
    for (let i = 0; i < n; i++) {
      const j = i + 1 < n ? i + 1 : 0,
        [p, q, u, v] = [Q[i], Q[j], D[i], D[j]];
      if (u >= 0) aussen.push(p);
      if (u <= 0) innen.push(p);
      if (u && v && u > 0 !== v > 0) {
        const t = u / (u - v),
          m = p.map((a, k) => a + (q[k] - a) * t);
        (aussen.push(m), innen.push(m));
      }
    }
    return [aussen, innen];
  }
  // (of the shares: a wall seen from above has no area, but it has two sides as well)
  const gross = Q => {
    let s = 0;
    for (let i = 1; i + 1 < Q.length; i++)
      s += Math.abs((Q[i][2] - Q[0][2]) * (Q[i + 1][3] - Q[0][3]) - (Q[i][3] - Q[0][3]) * (Q[i + 1][2] - Q[0][2])); // prettier-ignore
    return s;
  };
  function* schneideS(N, W) {
    if (!N || !W) return N;
    const C = [];
    for (const P of W.P) {
      const D = GBFORM.dreiecke(P);
      for (let i = 0; i < D.length; i += 3) C.push([P[D[i]], P[D[i + 1]], P[D[i + 2]]]);
      if (C.length % 8 === 7) yield;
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
      if (K.length % 256 === 0) yield;
    }
    // which of them lie in a square of two metres: a triangle asks only those (a large plot has sixty thousand triangles and some thousand pieces)
    const FACH = 2,
      M = K.reduce((a, { k }) => [min(a[0], k[0]), max(a[1], k[1]), min(a[2], k[2]), max(a[3], k[3])], [1e9, -1e9, 1e9, -1e9]), // prettier-ignore
      spalten = floor((M[1] - M[0]) / FACH) + 1,
      faecher = new Map(),
      je = (x0, x1, y0, y1, tu) => {
        for (let j = floor((max(y0, M[2]) - M[2]) / FACH), o = floor((min(y1, M[3]) - M[2]) / FACH); j <= o; j++)
          for (let i = floor((max(x0, M[0]) - M[0]) / FACH), e = floor((min(x1, M[1]) - M[0]) / FACH); i <= e; i++)
            tu(j * spalten + i);
      };
    K.forEach(({ k }, nr) => je(...k, f => (faecher.has(f) ? faecher.get(f).push(nr) : faecher.set(f, [nr]))));
    yield;
    const bei = (x0, x1, y0, y1) => {
      const L = [];
      je(x0, x1, y0, y1, f => {
        const F = faecher.get(f);
        if (!F) return;
        for (const nr of F) {
          const k = K[nr].k;
          if (x0 < k[1] && x1 > k[0] && y0 < k[3] && y1 > k[2] && !L.includes(nr)) L.push(nr);
        }
      });
      return L.length > 1 ? L.sort((a, c) => a - c) : L;
    };
    const { position: p, normal, aBe, aBeT, index: I } = N,
      [np, nn, nb, nt] = [[], [], [], []],
      ix = [],
      von = p.length / 3;
    let n = von,
      muehe = 0;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t],
        b = I[t + 1],
        c = I[t + 2],
        [ax, bx, cx, ay, by, cy] = [p[3 * a], p[3 * b], p[3 * c], -p[3 * a + 2], -p[3 * b + 2], -p[3 * c + 2]],
        [x0, x1, y0, y1] = [min(ax, bx, cx), max(ax, bx, cx), min(ay, by, cy), max(ay, by, cy)],
        L = x0 < M[1] && x1 > M[0] && y0 < M[3] && y1 > M[2] ? bei(x0, x1, y0, y1) : [];
      muehe += 1 + 12 * L.length;
      if (muehe > 3000) {
        muehe = 0;
        yield;
      }
      let S = [[[ax, ay, 1, 0, 0], [bx, by, 0, 1, 0], [cx, cy, 0, 0, 1]]], // prettier-ignore
        heil = true;
      for (const nr of L) {
        const Z = [];
        for (const Q of S) {
          const teile = [];
          let innen = Q;
          for (const d of K[nr].L) {
            if (innen.length < 3) break;
            const [da, hier] = trenne(innen, d);
            if (da.length > 2 && gross(da) > 1e-6) teile.push(da);
            innen = hier;
          }
          // (it only passes by: it stays in one piece)
          if (innen.length < 3 || gross(innen) < 1e-6) Z.push(Q);
          else ((heil = false), Z.push(...teile));
        }
        S = Z;
        if (!S.length) break;
      }
      if (heil) {
        ix.push(a, b, c);
        continue;
      }
      for (const Q of S) {
        for (const [, , s, u, v] of Q) {
          const teil = (F, m, i) => s * F[m * a + i] + u * F[m * b + i] + v * F[m * c + i];
          np.push(teil(p, 3, 0), teil(p, 3, 1), teil(p, 3, 2));
          nn.push(teil(normal, 3, 0), teil(normal, 3, 1), teil(normal, 3, 2));
          nb.push(teil(aBe, 4, 0), teil(aBe, 4, 1), aBe[4 * a + 2], teil(aBe, 4, 3));
          nt.push(teil(aBeT, 3, 0), teil(aBeT, 3, 1), teil(aBeT, 3, 2));
        }
        for (let i = 1; i + 1 < Q.length; i++) ix.push(n, n + i, n + i + 1);
        n += Q.length;
      }
    }
    if (!ix.length) return null;
    const neu = { index: n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix) };
    for (const [k, F, mehr] of [
      ['position', p, np],
      ['normal', normal, nn],
      ['aBe', aBe, nb],
      ['aBeT', aBeT, nt],
    ]) {
      // prettier-ignore
      yield;
      const Z = (neu[k] = new Float32Array(F.length + mehr.length));
      Z.set(F);
      Z.set(mehr, F.length);
    }
    return neu;
  }
  return { nimmt, drin, rechneS, schneideS, rechne: q => ende(rechneS(q)), schneide: (N, W) => ende(schneideS(N, W)) };
})();
