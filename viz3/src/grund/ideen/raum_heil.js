// ===================== planer: in one piece and on its feet (RAUMHEIL, pure) =====================
// A body out of a picture (raum_koerper.js) sometimes brings along what does not belong to it: a splinter beside its foot, a scrap of the background that floats in the air. And sometimes it is
// not a body at all but shreds: four chairs in a row, each at another depth. Here one sees what hangs together: the small loose pieces go, and what is left says how much of it is one piece.
//   RAUMHEIL.stuecke(pos, idx) → { von: to which piece each point belongs (its number, -1: none), L: [{ f: its share of the whole surface, lo, hi }], the largest first }
//     what comes nearer than three hundredths of the height counts as joined
//   RAUMHEIL.heil({ pos, idx, mass … }) → the same with the loose pieces gone and on the ground again, and: eins: the share of the largest piece (1: whole; under .85: torn), weg: how much went
export const RAUMHEIL = (() => {
  const { min, max, hypot, floor, ceil } = Math,
    NAHE = 0.015, // half of what counts as joined, in heights
    KLEIN = 0.05, // what is less of the whole than this is a splinter
    FETZEN = [0.18, 0.35]; // … and what is less than this and no larger than that (in heights) a scrap in the air
  const grenzen = (pos, idx) => {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (const i of idx)
      for (let e = 0; e < 3; e++) {
        const v = pos[i * 3 + e];
        if (v < lo[e]) lo[e] = v;
        if (v > hi[e]) hi[e] = v;
      }
    return [lo, hi];
  };
  function stuecke(pos, idx) {
    const n = pos.length / 3,
      P = new Int32Array(n).map((_, i) => i),
      kopf = i => {
        while (P[i] !== i) i = P[i] = P[P[i]];
        return i;
      },
      eins = (a, b) => {
        a = kopf(a);
        b = kopf(b);
        if (a !== b) P[b] = a;
      };
    if (!idx.length) return { von: new Int32Array(n).fill(-1), L: [] };
    for (let t = 0; t < idx.length; t += 3) (eins(idx[t], idx[t + 1]), eins(idx[t], idx[t + 2]));
    // a grid of small boxes: what lies in the same one, or in the next, is joined
    const [lo, hi] = grenzen(pos, idx),
      z = NAHE * max(hi[1] - lo[1], 0.5 * (hi[0] - lo[0]), 0.5 * (hi[2] - lo[2]), 1e-6),
      D = [0, 1, 2].map(e => ceil((hi[e] - lo[e]) / z) + 3),
      V = new Int32Array(D[0] * D[1] * D[2]).fill(-1),
      fern = (a, b) => hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]),
      F = new Float32Array(idx.length / 3);
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3],
        // (a large triangle fills many of them)
        m = min(64, ceil(max(fern(a, b), fern(b, c), fern(c, a)) / z));
      for (let p = 0; p <= m; p++)
        for (let q = 0; q <= m - p; q++) {
          const [u, v] = m ? [p / m, q / m] : [0, 0],
            w = 1 - u - v,
            o = (floor((pos[a + 2] * w + pos[b + 2] * u + pos[c + 2] * v - lo[2]) / z) + 1) * D[1] * D[0] + (floor((pos[a + 1] * w + pos[b + 1] * u + pos[c + 1] * v - lo[1]) / z) + 1) * D[0] + floor((pos[a] * w + pos[b] * u + pos[c] * v - lo[0]) / z) + 1; // prettier-ignore
          if (V[o] < 0) V[o] = idx[t];
          else eins(V[o], idx[t]);
        }
      const x = [0, 1, 2].map(e => pos[b + e] - pos[a + e]),
        y = [0, 1, 2].map(e => pos[c + e] - pos[a + e]);
      F[t / 3] = hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]) / 2;
    }
    const [X, Y] = [D[0], D[0] * D[1]];
    for (let o = 0; o < V.length; o++)
      if (V[o] >= 0)
        for (const d of [1, X, Y, X + 1, X - 1, Y + 1, Y - 1, Y + X, Y - X])
          if (o + d < V.length && V[o + d] >= 0) eins(V[o], V[o + d]);
    const M = new Map();
    let ganz = 0;
    for (let t = 0; t < idx.length; t += 3) {
      const k = kopf(idx[t]);
      let q = M.get(k);
      if (!q) M.set(k, (q = { k, f: 0, lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity] }));
      q.f += F[t / 3];
      ganz += F[t / 3];
      for (let j = 0; j < 3; j++)
        for (let e = 0; e < 3; e++) {
          const v = pos[idx[t + j] * 3 + e];
          q.lo[e] = min(q.lo[e], v);
          q.hi[e] = max(q.hi[e], v);
        }
    }
    const L = [...M.values()].sort((p, q) => q.f - p.f),
      nr = new Map(L.map((q, i) => [q.k, i])),
      von = new Int32Array(n).fill(-1);
    for (const i of idx) von[i] = nr.get(kopf(i));
    return { von, L: L.map(({ f, lo, hi }) => ({ f: f / (ganz || 1), lo, hi })) };
  }
  function heil(K) {
    const { pos, idx, mass } = K,
      { von, L } = stuecke(pos, idx);
    if (!L.length) return { ...K, eins: 0, weg: 0 };
    const h = max(...L.map(q => q.hi[1])) - min(...L.map(q => q.lo[1])) || 1,
      bleibt = L.map((q, i) => !i || !(q.f < KLEIN || (q.f < FETZEN[0] && max(...[0, 1, 2].map(e => q.hi[e] - q.lo[e])) < FETZEN[1] * h))), // prettier-ignore
      weg = L.reduce((s, q, i) => s + (bleibt[i] ? 0 : q.f), 0),
      eins = L[0].f / (1 - weg || 1);
    if (!weg) return { ...K, eins, weg };
    const I = [];
    for (let t = 0; t < idx.length; t += 3) if (bleibt[von[idx[t]]]) I.push(idx[t], idx[t + 1], idx[t + 2]);
    // (what went may have been its highest or its lowest: as tall as before, and on the ground. Its points go with it, they would count for how large it is)
    const [lo, hi] = grenzen(pos, I),
      s = mass[1] / (hi[1] - lo[1] || 1),
      [x, z] = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2],
      neu = new Int32Array(pos.length / 3).fill(-1),
      alt = [];
    for (const i of I) if (neu[i] < 0) neu[i] = alt.push(i) - 1;
    const nimm = (Q, k) =>
        Q && Float32Array.from({ length: alt.length * k }, (_, j) => Q[alt[(j / k) | 0] * k + (j % k)]),
      p = nimm(pos, 3);
    for (let i = 0; i < p.length; i += 3) {
      p[i] = (p[i] - x) * s;
      p[i + 1] = max(0, (p[i + 1] - lo[1]) * s);
      p[i + 2] = (p[i + 2] - z) * s;
    }
    return { ...K, pos: p, nor: nimm(K.nor, 3), uv: nimm(K.uv, 2), idx: Uint32Array.from(I, i => neu[i]), mass: [(hi[0] - lo[0]) * s, mass[1], (hi[2] - lo[2]) * s], eins, weg }; // prettier-ignore
  }
  return { stuecke, heil };
})();
