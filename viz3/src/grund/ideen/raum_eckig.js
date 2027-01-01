// ===================== planer: what people build of walls and boards (RAUMECKIG, pure) =====================
// A shed, a raised bed, a kiosk: its faces are flat, they stand upright and meet at right angles. The depth network draws them wavy. Here the large faces are found, every point is moved
// onto its own along the line of sight – so that seen from where the photograph was taken nothing changes – and what the picture does not show is added: the same again, turned about the middle
// of the ground plan, and under it a plain body (four walls and the roof that fits on them) that closes what is left open.
//   RAUMECKIG.richte({ W, H }, raum, da, dreh) → { rho, V, U } or null     raum: x, y (up), z (away) of every point of the grid, the eye at 0     da: the points that are used
//     dreh: by how much its walls stand askew     rho: how much further away each point really is     V, U: the walls across and along, [{ c, von, bis, n }] in the square frame
//   RAUMECKIG.plan(V, U) → { u: [from, to], v: [from, to] } the ground plan, or null when only one side is seen
//   RAUMECKIG.kern(P, plan, { boden, oben }) → { pos, idx }                a plain body a little inside those walls, as high as they are; P: [x, y, z …] in the square frame
export const RAUMECKIG = (() => {
  const { abs, max, min, round, hypot, sin, cos, log } = Math,
    D = 3; // how far the neighbours are that say which way a face looks
  const quantil = (L, t) => (L.length ? L.sort((a, b) => a - b)[min(L.length - 1, (L.length * t) | 0)] : 0);
  // in the square frame
  function quadrat(raum, n, dreh) {
    const [s, c] = [sin(dreh), cos(dreh)],
      Q = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 3) {
      Q[i] = raum[i] * c - raum[i + 2] * s;
      Q[i + 1] = raum[i + 1];
      Q[i + 2] = raum[i] * s + raum[i + 2] * c;
    }
    return Q;
  }
  function richte({ W, H }, raum, da, dreh) {
    const n = W * H,
      Q = quadrat(raum, n, dreh),
      // which face: 1 across (v = c), 2 along (u = c), 3 level (y = c), 4 a roof that rises along v, 5 along u
      A = new Uint8Array(n),
      K = new Float32Array(n),
      alle = [];
    for (let y = D; y < H - D; y++)
      for (let x = D; x < W - D; x++) {
        const i = y * W + x,
          N = [i - D, i + D, i - D * W, i + D * W];
        if (!da[i]) continue;
        alle.push(i);
        if (!N.every(j => da[j] && abs(log(hypot(Q[j * 3], Q[j * 3 + 2]) / hypot(Q[i * 3], Q[i * 3 + 2]))) < 0.07)) continue; // prettier-ignore
        const a = [0, 1, 2].map(k => Q[N[1] * 3 + k] - Q[N[0] * 3 + k]),
          b = [0, 1, 2].map(k => Q[N[3] * 3 + k] - Q[N[2] * 3 + k]),
          m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
          l = hypot(...m) || 1,
          [u, h, v] = m.map(t => t / l),
          q = hypot(u, v) || 1e-6;
        if (abs(h) > 0.94) A[i] = 3;
        else if (max(abs(u), abs(v)) / q < 0.9) continue;
        else if (abs(h) < 0.33) A[i] = abs(v) > abs(u) ? 1 : 2;
        else {
          A[i] = abs(v) > abs(u) ? 4 : 5;
          K[i] = abs(v) > abs(u) ? -v / h : -u / h;
        }
      }
    if (alle.length < 200) return null;
    const spanne = k => {
        const L = alle.filter((_, i) => i % 7 === 0).map(i => Q[i * 3 + k]);
        return quantil(L, 0.98) - quantil(L, 0.02);
      },
      gross = max(spanne(0), spanne(1)),
      viel = max(60, 0.025 * alle.length),
      rho = new Float32Array(n).fill(0),
      F = { 1: [], 2: [] },
      // where on its face's own scale a point lies
      wo = (i, a, k) => (a === 1 ? Q[i * 3 + 2] : a === 2 ? Q[i * 3] : a === 3 ? Q[i * 3 + 1] : Q[i * 3 + 1] - k * Q[i * 3 + (a === 4 ? 2 : 0)]); // prettier-ignore
    const ebene = (L, a, k) => {
      for (let r = 0; r < 4 && L.length >= viel; r++) {
        // (the place most of them lie at)
        const S = Float32Array.from(L, i => wo(i, a, k)).sort(),
          b = 0.025 * gross;
        let top = 0,
          c = 0;
        for (let p = 0, q = 0; p < S.length; p++) {
          while (q < S.length && S[q] < S[p] + 2 * b) q++;
          if (q - p > top) [top, c] = [q - p, S[(p + q) >> 1]];
        }
        if (top < viel) return;
        const nah = L.filter(i => abs(wo(i, a, k) - c) < 1.8 * b);
        c = quantil(nah.map(i => wo(i, a, k)), 0.5); // prettier-ignore
        // (the network bends a long wall: what goes on beside the first piece, a little before or behind it, is the same wall)
        const E = F[a] ? nah.map(i => Q[i * 3 + (a === 1 ? 0 : 2)]) : [],
          f = { c, von: quantil(E, 0.03), bis: quantil(E, 0.97), n: nah.length },
          wand = (F[a] || []).find(q => abs(q.c - c) < 0.09 * gross && min(q.bis, f.bis) - max(q.von, f.von) < 0.35 * (f.bis - f.von)); // prettier-ignore
        if (wand) {
          c = wand.c;
          wand.von = min(wand.von, f.von);
          wand.bis = max(wand.bis, f.bis);
          wand.n += f.n;
        } else if (F[a]) F[a].push(f);
        for (const i of nah) {
          const t = c / (wo(i, a, k) || 1e-9);
          if (abs(t - 1) < (wand ? 0.18 : 0.09)) rho[i] = t;
        }
        const weg = new Set(nah);
        L = L.filter(i => !weg.has(i));
      }
    };
    for (const a of [1, 2, 3]) ebene(alle.filter(i => A[i] === a), a, 0); // prettier-ignore
    for (const a of [4, 5])
      for (const s of [1, -1]) {
        const L = alle.filter(i => A[i] === a && K[i] * s > 0);
        if (L.length >= viel) ebene(L, a, quantil(L.map(i => K[i]), 0.5)); // prettier-ignore
      }
    // (a wall reaches as far as anything stands in its plane, between its foot and its eaves)
    const hoch = alle.map(i => Q[i * 3 + 1]),
      [h0, h1] = [quantil(hoch, 0.15), quantil(hoch, 0.7)];
    for (const a of [1, 2])
      for (const q of F[a]) {
        const E = alle.filter(i => A[i] !== 3 - a && Q[i * 3 + 1] > h0 && Q[i * 3 + 1] < h1 && abs(wo(i, a, 0) * (rho[i] || 1) - q.c) < 0.07 * gross).map(i => Q[i * 3 + (a === 1 ? 0 : 2)] * (rho[i] || 1)); // prettier-ignore
        if (E.length < viel) continue;
        q.von = min(q.von, quantil(E, 0.01));
        q.bis = max(q.bis, quantil(E, 0.99));
      }
    // what lies on none of them moves as its neighbours do: a window keeps its depth in the wall
    let M = alle.filter(i => rho[i]);
    if (M.length < 0.3 * alle.length) return null;
    const fest = Uint8Array.from(rho, v => (v ? 1 : 0));
    while (M.length) {
      const T = [];
      for (const i of M)
        for (const d of [1, -1, W, -W]) {
          const j = i + d;
          if (j < 0 || j >= n || !da[j] || rho[j] || abs((j % W) - (i % W)) > 1) continue;
          rho[j] = rho[i];
          T.push(j);
        }
      M = T;
    }
    for (let i = 0; i < n; i++) if (!rho[i]) rho[i] = 1;
    for (let t = 0; t < 40; t++)
      for (let y = 1; y < H - 1; y++)
        for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          if (!da[i] || fest[i]) continue;
          let s = 0,
            g = 0;
          for (const d of [1, -1, W, -W]) if (da[i + d]) ((s += rho[i + d]), g++);
          if (g) rho[i] = s / g;
        }
    return { rho, V: F[1], U: F[2] };
  }
  // the walls seen from the corner: the one across begins at its outer end and reaches the other, and that one goes back as far as it does
  function plan(V, U) {
    const a = V.reduce((p, q) => (!p || q.n > p.n ? q : p), null),
      b = U.reduce((p, q) => (!p || q.n > p.n ? q : p), null);
    if (!a || !b || min(a.n, b.n) < 0.12 * max(a.n, b.n)) return null;
    const rechts = abs(b.c - a.bis) < abs(b.c - a.von),
      u = rechts ? [min(a.von, b.c), b.c] : [b.c, max(a.bis, b.c)],
      v = [a.c, max(b.bis, a.c)];
    return u[1] - u[0] > 1e-6 && v[1] - v[0] > 1e-6 ? { u, v, rechts } : null;
  }
  // P: the points of front and back; over each wall the height it reaches, and the one sheet that hangs between all four (flat over a flat roof, a gable over gables)
  function kern(P, { u, v }, { boden, oben }) {
    const N = 16,
      w = [u[1] - u[0], v[1] - v[0]],
      nah = 0.06 * max(...w),
      T = [0, 1, 2, 3].map(() => Array.from({ length: N + 1 }, () => []));
    for (let i = 0; i < P.length; i += 3) {
      const a = (P[i] - u[0]) / w[0],
        b = (P[i + 2] - v[0]) / w[1];
      if (a > -0.03 && a < 1.03) {
        const k = max(0, min(N, round(a * N)));
        if (abs(P[i + 2] - v[0]) < nah) T[0][k].push(P[i + 1]);
        if (abs(P[i + 2] - v[1]) < nah) T[1][k].push(P[i + 1]);
      }
      if (b > -0.03 && b < 1.03) {
        const k = max(0, min(N, round(b * N)));
        if (abs(P[i] - u[0]) < nah) T[2][k].push(P[i + 1]);
        if (abs(P[i] - u[1]) < nah) T[3][k].push(P[i + 1]);
      }
    }
    // (the height of a wall where it is seen, evened, and where it is not as beside it)
    const S = T.map(L => {
      const q = L.map(t => (t.length > 2 ? quantil(t, 0.97) : NaN)),
        da = q.map((t, i) => [t, i]).filter(([t]) => t === t);
      if (!da.length) return null;
      const voll = q.map((t, i) => (t === t ? t : da.reduce((p, e) => (abs(e[1] - i) < abs(p[1] - i) ? e : p))[0])),
        m = voll.map((_, i) => quantil([voll[max(0, i - 1)], voll[i], voll[min(N, i + 1)]], 0.5));
      return m;
    });
    if (S.some(s => !s)) return null;
    const hoch = (a, b) => {
        const am = (L, t) => {
            const q = t * N,
              i = min(N - 1, q | 0);
            return L[i] + (L[i + 1] - L[i]) * (q - i);
          },
          ecke = (i, j) => (am(S[i ? 1 : 0], j) + am(S[j ? 3 : 2], i)) / 2;
        return max(
          boden + 0.2 * (oben - boden),
          (1 - b) * am(S[0], a) + b * am(S[1], a) + (1 - a) * am(S[2], b) + a * am(S[3], b) -
            ((1 - a) * (1 - b) * ecke(0, 0) + a * (1 - b) * ecke(0, 1) + (1 - a) * b * ecke(1, 0) + a * b * ecke(1, 1)) // prettier-ignore
        );
      },
      pos = [],
      idx = [],
      ein = 0.012 * max(...w),
      tief = 0.015 * (oben - boden),
      flach = (pk, M) => {
        const o = pos.length / 3;
        for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) pos.push(...pk(i / N, j / M));
        for (let j = 0; j < M; j++)
          for (let i = 0; i < N; i++) {
            const a = o + j * (N + 1) + i;
            idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
          }
      },
      U0 = u[0] + ein,
      U1 = u[1] - ein,
      V0 = v[0] + ein,
      V1 = v[1] - ein,
      y = (a, b, t) => boden + (hoch(a, b) - tief - boden) * t;
    flach((a, t) => [U0 + (U1 - U0) * a, y(a, 0, t), V0], 8);
    flach((a, t) => [U1 - (U1 - U0) * a, y(1 - a, 1, t), V1], 8);
    flach((a, t) => [U0, y(0, 1 - a, t), V1 - (V1 - V0) * a], 8);
    flach((a, t) => [U1, y(1, a, t), V0 + (V1 - V0) * a], 8);
    flach((a, b) => [U0 + (U1 - U0) * a, y(a, b, 1), V0 + (V1 - V0) * b], N);
    return { pos, idx };
  }
  return { quadrat, richte, plan, kern };
})();
