// ===================== planer: which outline is the whole thing (IDGANZ, pure) =====================
// Whoever taps a bench means the bench: not the slat under the finger, and not the bench together with the wall behind it. The better scissors (grund/lazy/ideen.js) give an outline for every
// point and every box one likes, in a few hundredths of a second, but they cannot say which one is meant. The eye can: a thing that is cut out whole and laid on a plain ground is seen far more
// clearly than a part of it. So some outlines are tried – at the point, in the boxes round those, in boxes that are larger to one side –, each is looked at alone, and a small head says how
// complete it is. It has learned that on 2,500 free photos in which somebody had drawn a box round one thing (Open Images, and 102 arbours, pergolas and huts marked for this;
// viz3/extra/planer-ideen/werkstatt/ganz/). It belongs to the eye: with every new eye it has to learn anew.
//   await IDGANZ.finde({ schneide, blicke, kopf, tipp: [x, y], w, h, spur }) → the outlines, the most complete first: [{ p, b, h, k: [x0, y0, x1, y1], s, gut, teil, wie }, …]
//       schneide({ punkte, kasten }) → three of [p: probabilities on a small grid of b × h fields, gut: how good the scissors think it is], from small to large
//       blicke([outline, …, or null for the whole picture]) → what the eye has of each of them alone, 768 numbers each
//       w, h: how large the picture was for the scissors; a field of the grid is 4 × 4 of that
//   IDGANZ.passt({ b, h, m }, outline) → 0 … 1: how much a sharp outline of the whole picture (m: 0 … 255) is still that one
//   IDGANZ.halte({ b, h, m }, outline) → that sharp outline, with what the chosen one is sure of: m anew
//   IDGANZ.platz(k, W, H, N) → { K, b, h, x, y }: a piece with this box alone in a picture of N × N: which part of the picture (W × H) goes where
//   IDGANZ.ruhig(A, o, N, outline, Q, w, h)   A: three planes of N × N from o on, the picture already in them (−1 … 1): all but the piece becomes plain ground
//   IDGANZ.lies(bytes) → the head out of its file
export const IDGANZ = (() => {
  const { min, max, log, sqrt, exp, floor, ceil, round, abs } = Math,
    FELD = 4,
    D = 768,
    // how a box grows: to the left, up, to the right, down, in parts of its own size. There are legs under a top, a back above a seat, a second half beside the first
    WEGE = { a: [0.25, 0.25, 0.25, 0.25], u5: [0, 0, 0, 0.5], o5: [0, 0.5, 0, 0], s3: [0.3, 0, 0.3, 0], s8: [0.8, 0, 0.8, 0], o12: [0, 1.3, 0, 0], so: [0.15, 0.9, 0.15, 0], su: [0.15, 0, 0.15, 0.9] }, // prettier-ignore
    // … and round the point, whatever is there
    RINGS = [0.14, 0.26, 0.42],
    GRUND = [217, 217, 214].map(v => v / 127.5 - 1);
  // ---------------- an outline ----------------
  // its box, without the last few specks of it
  function kasten({ p, b, h }, W, H, weg = 0.004) {
    const X = new Float64Array(b),
      Y = new Float64Array(h);
    let n = 0;
    for (let i = 0; i < p.length; i++) if (p[i] > 0.5) (X[i % b]++, Y[(i / b) | 0]++, n++);
    if (n < 6) return null;
    const von = L => {
        let [s, i] = [0, 0];
        while (i < L.length - 1 && (s += L[i]) <= weg * n) i++;
        return i;
      },
      bis = L => {
        let [s, i] = [0, 0];
        while (i < L.length - 1 && (s += L[i]) < (1 - weg) * n) i++;
        return i + 1;
      };
    return [(von(X) * FELD) / W, (von(Y) * FELD) / H, min(1, (bis(X) * FELD) / W), min(1, (bis(Y) * FELD) / H)];
  }
  function gleich(a, b) {
    let [u, v] = [0, 1e-6];
    for (let i = 0; i < a.length; i++) ((u += min(a[i], b[i])), (v += max(a[i], b[i])));
    return u / v;
  }
  // how much an outline of the whole picture (m: 0 … 255) is the one that was chosen
  function passt({ b, h, m }, o) {
    let [u, v] = [0, 0];
    for (let y = 0; y < o.h; y++)
      for (let x = 0; x < o.b; x++) {
        const a = m[floor(((y + 0.5) / o.h) * h) * b + floor(((x + 0.5) / o.b) * b)] > 127,
          c = o.p[y * o.b + x] > 0.5;
        ((u += a && c), (v += a || c));
      }
    return u / max(1, v);
  }
  // The second look from close by draws the edge sharper. Now and then it loses what lies in the middle – the cushions of a bench – or takes something beside it along. What the chosen outline
  // is sure of stays, two fields and more away from its own edge (on 84 taps at houses nothing else changed by that)
  function halte({ b: B, h: H, m }, { p, b, h }) {
    const innen = new Float32Array(b * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        const q = p[y * b + x];
        let [ja, nein] = [q > 0.8, q < 0.2];
        for (let v = max(0, y - 2); (ja || nein) && v <= min(h - 1, y + 2); v++)
          for (let u = max(0, x - 2); u <= min(b - 1, x + 2); u++) p[v * b + u] > 0.5 ? (nein = false) : (ja = false);
        innen[y * b + x] = ja ? 1 : nein ? -1 : 0;
      }
    const M = new Uint8Array(m);
    for (let y = 0; y < H; y++) {
      const fy = max(0, ((y + 0.5) / H) * h - 0.5),
        y0 = min(h - 1, floor(fy)),
        y1 = min(h - 1, y0 + 1);
      for (let x = 0; x < B; x++) {
        const fx = max(0, ((x + 0.5) / B) * b - 0.5),
          x0 = min(b - 1, floor(fx)),
          x1 = min(b - 1, x0 + 1),
          [s, t] = [fx - x0, fy - y0],
          w = (1 - t) * ((1 - s) * innen[y0 * b + x0] + s * innen[y0 * b + x1]) + t * ((1 - s) * innen[y1 * b + x0] + s * innen[y1 * b + x1]); // prettier-ignore
        if (w > 0.5) M[y * B + x] = 255;
        else if (w < -0.5) M[y * B + x] = 0;
      }
    }
    return M;
  }
  function umriss(wie, { p, b, h, gut }, W, H, [x, y]) {
    let [n, innen, aussen] = [0, 0, 0];
    for (const v of p) ((n += v > 0.5), (innen += v > 0.73), (aussen += v > 0.27));
    const teil = (n * FELD * FELD) / (W * H);
    if (teil < 0.003 || teil > 0.93) return null;
    const k = kasten({ p, b, h }, W, H);
    // fest: how sharp its edge is      drin: whether the point lies in it
    return k && { wie, p, b, h, gut, teil, k, fest: innen / max(1, aussen), drin: p[min(h - 1, floor((y * H) / FELD)) * b + min(b - 1, floor((x * W) / FELD))] }; // prettier-ignore
  }
  // ---------------- alone on a plain ground ----------------
  function platz(k, W, H, N) {
    const r = 1 / 64,
      K = [max(0, k[0] - r), max(0, k[1] - r), min(1, k[2] + r), min(1, k[3] + r)],
      [b, h] = [(K[2] - K[0]) * W, (K[3] - K[1]) * H],
      f = N / (max(b, h) * 1.1),
      [u, v] = [max(1, round(b * f)), max(1, round(h * f))];
    return { K, b: u, h: v, x: (N - u) >> 1, y: (N - v) >> 1 };
  }
  const logit = v => log(min(1 - 1e-4, max(1e-4, v)) / (1 - min(1 - 1e-4, max(1e-4, v))));
  function ruhig(A, o, N, { p, b, h }, Q, W, H) {
    const F = N * N,
      L = Float32Array.from(p, logit),
      am = (i, j) => L[min(h - 1, max(0, j)) * b + min(b - 1, max(0, i))];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const z = o + y * N + x,
          [i, j] = [x - Q.x, y - Q.y];
        let a = 0;
        if (i >= 0 && j >= 0 && i < Q.b && j < Q.h) {
          const u = ((Q.K[0] + ((i + 0.5) / Q.b) * (Q.K[2] - Q.K[0])) * W) / FELD - 0.5,
            v = ((Q.K[1] + ((j + 0.5) / Q.h) * (Q.K[3] - Q.K[1])) * H) / FELD - 0.5,
            [u0, v0] = [floor(u), floor(v)],
            [s, t] = [u - u0, v - v0],
            l = (am(u0, v0) * (1 - s) + am(u0 + 1, v0) * s) * (1 - t) + (am(u0, v0 + 1) * (1 - s) + am(u0 + 1, v0 + 1) * s) * t; // prettier-ignore
          a = min(1, max(0, (1 / (1 + exp(-l)) - 0.2) / 0.6));
        }
        for (let c = 0; c < 3; c++) A[z + c * F] = a ? A[z + c * F] * a + GRUND[c] * (1 - a) : GRUND[c];
      }
  }
  // ---------------- the head ----------------
  // a header (JSON) and the first layer in eight bits: one row of n numbers for everything it is told
  function lies(B) {
    const n = new DataView(B.buffer, B.byteOffset).getUint32(0, true),
      K = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n)));
    return { ...K, W: new Int8Array(B.buffer, B.byteOffset + 4 + n) };
  }
  // what it is told of an outline besides what the eye has: how it lies in the picture and round the point
  function zahlen({ gut, teil, fest, k: [x0, y0, x1, y1], drin }, e, g, [x, y], f) {
    const [w, h] = [max(1e-3, x1 - x0), max(1e-3, y1 - y0)];
    let c = 0;
    for (let i = 0; i < D; i++) c += e[i] * g[i];
    return [gut, sqrt(teil), log(teil), fest, x0, y0, x1, y1, w, h, +(x0 < 0.01), +(y0 < 0.01), +(x1 > 0.99), +(y1 > 0.99), teil / (w * h), log((w * f) / h), (x - x0) / w - 0.5, (y - y0) / h - 0.5, max(0, x0 - x, x - x1) * 10, max(0, y0 - y, y - y1) * 10, c * 4, log(f), drin]; // prettier-ignore
  }
  function wert(K, u, e, g, tipp, f) {
    const Z = zahlen(u, e, g, tipp, f).map((v, i) => min(4, max(-4, (v - K.mu[i]) / K.sd[i]))),
      S = new Float64Array(K.n),
      dazu = (v, r) => { if (v) for (let j = 0, q = r * K.n; j < K.n; j++) S[j] += v * K.W[q + j]; }; // prettier-ignore
    for (let i = 0; i < D; i++) dazu(e[i] * K.mal, i);
    for (let i = 0; i < D; i++) dazu(g[i] * K.mal, D + i);
    Z.forEach((v, i) => dazu(v, 2 * D + i));
    return S.reduce((s, v, j) => s + max(0, v * K.f[j] + K.b[j]) * K.aus[j], K.dazu);
  }
  // ---------------- from the tap to the whole thing ----------------
  async function finde({ schneide, blicke, kopf, tipp, w, h, runden = 2, spur }) {
    const V = [],
      neu = (wie, q) => {
        const u = umriss(wie, q, w, h, tipp);
        // (nearly the same as one that is there already)
        if (u && !V.some(o => gleich(o.p, u.p) > 0.9)) V.push(u);
        return u;
      },
      ein = async (wie, k, mit = true) => {
        const K = k.map(v => min(1, max(0, v))),
          L = await schneide({ punkte: mit ? [tipp] : [], kasten: K });
        neu(wie, L.reduce((a, b) => (b.gut > a.gut ? b : a))); // prettier-ignore
      },
      [bild] = await blicke([null]),
      sieht = async () => {
        const N = V.filter(o => o.s === undefined),
          E = N.length ? await blicke(N) : [];
        N.forEach((o, i) => (o.s = wert(kopf, o, E[i], bild, tipp, w / h)));
        return V.reduce((a, b) => (b.s > a.s ? b : a), V[0]);
      };
    (await schneide({ punkte: [tipp] })).forEach((q, i) => neu('TDG'[i], q));
    for (const o of [...V]) await ein(o.wie + 'k', o.k);
    for (const r of RINGS) {
      const q = 1.2 * r * min(1, h / w);
      await ein('b' + round(r * 100), [tipp[0] - q, tipp[1] - r, tipp[0] + q, tipp[1] + r], false);
    }
    let best = await sieht();
    for (let r = 0; best && r < runden; r++) {
      const [x0, y0, x1, y1] = best.k,
        [b, t] = [x1 - x0, y1 - y0];
      for (const [n, [l, o, re, u]] of Object.entries(WEGE)) {
        const K = [max(0, x0 - l * b), max(0, y0 - o * t), min(1, x1 + re * b), min(1, y1 + u * t)];
        if (K.some((v, i) => abs(v - best.k[i]) >= 0.01)) await ein(r + n, K, best.drin > 0.5);
      }
      const n = await sieht();
      if (n === best) break;
      best = n;
    }
    V.sort((a, b) => b.s - a.s);
    if (spur) spur.push(...V.map(({ wie, s, gut, teil, k }) => ({ wie, s, gut, teil, k })));
    return V;
  }
  // (the grid the scissors answer with is square; the picture fills its upper left)
  const gitter = (w, h) => [ceil(w / FELD), ceil(h / FELD)];
  return { finde, kasten, gleich, passt, halte, platz, ruhig, lies, wert, gitter };
})();
