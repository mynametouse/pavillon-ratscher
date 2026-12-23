// V27c: does anything float? The bodies of a net (FNETZ: corners that share a place belong together), who touches whom, and who hangs on nothing.
//   ohneHalt(netze, steht, eps)   the boxes of the bodies that neither stand (steht(corner) true for one of their corners) nor touch, over any others, one that does
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// from a point to a triangle, squared
function weit2(p, [a, b, c]) {
  const ab = minus(b, a),
    ac = minus(c, a),
    ap = minus(p, a),
    von = (o, e, t) => {
      const q = [0, 1, 2].map(i => p[i] - o[i] - e[i] * t);
      return mal(q, q);
    },
    d1 = mal(ab, ap),
    d2 = mal(ac, ap);
  if (d1 <= 0 && d2 <= 0) return mal(ap, ap);
  const bp = minus(p, b),
    d3 = mal(ab, bp),
    d4 = mal(ac, bp);
  if (d3 >= 0 && d4 <= d3) return mal(bp, bp);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return von(a, ab, d1 / (d1 - d3 || 1));
  const cp = minus(p, c),
    d5 = mal(ab, cp),
    d6 = mal(ac, cp);
  if (d6 >= 0 && d5 <= d6) return mal(cp, cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return von(a, ac, d2 / (d2 - d6 || 1));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 >= d3 && d5 >= d6) return von(b, minus(c, b), (d4 - d3) / (d4 - d3 + d5 - d6 || 1));
  const s = va + vb + vc || 1,
    q = [0, 1, 2].map(i => ap[i] - (ab[i] * vb + ac[i] * vc) / s);
  return mal(q, q);
}
// a net cut into its bodies: [[triangle …] …], corners [x, y, z] with z up
export function koerper(g) {
  const id = new Map(),
    v = [];
  for (let i = 0; i < g.pos.length; i += 3) {
    const k = [0, 1, 2].map(j => Math.round(g.pos[i + j] * 1e6)).join();
    if (!id.has(k)) id.set(k, id.size);
    v.push(id.get(k));
  }
  const vater = Array.from({ length: id.size }, (_, i) => i),
    wer = a => {
      while (vater[a] !== a) a = vater[a] = vater[vater[a]];
      return a;
    },
    aus = new Map();
  for (let i = 0; i < g.idx.length; i += 3) {
    vater[wer(v[g.idx[i]])] = wer(v[g.idx[i + 1]]);
    vater[wer(v[g.idx[i + 1]])] = wer(v[g.idx[i + 2]]);
  }
  for (let i = 0; i < g.idx.length; i += 3) {
    const w = wer(v[g.idx[i]]);
    if (!aus.has(w)) aus.set(w, []);
    aus.get(w).push(
      [0, 1, 2].map(j => {
        const e = g.idx[i + j] * 3;
        return [g.pos[e], -g.pos[e + 2], g.pos[e + 1]];
      })
    );
  }
  return [...aus.values()];
}
export function ohneHalt(netze, steht, eps = 0.0012, zelle = 0.01) {
  const K = Object.entries(netze).flatMap(([name, g]) => koerper(g).map(tri => ({ name, tri }))),
    H = new Map(),
    fach = p => p.map(x => Math.floor(x / zelle)).join(),
    G = K.map(() => new Set());
  K.forEach((k, i) => {
    for (const t of k.tri) {
      const [a, b] = [-1, 1].map(s =>
        [0, 1, 2].map(j => Math.floor(((s < 0 ? Math.min : Math.max)(...t.map(p => p[j])) + s * eps) / zelle))
      );
      for (let x = a[0]; x <= b[0]; x++)
        for (let y = a[1]; y <= b[1]; y++)
          for (let z = a[2]; z <= b[2]; z++) {
            const s = [x, y, z].join();
            if (!H.has(s)) H.set(s, []);
            H.get(s).push([i, t]);
          }
    }
  });
  // points on every triangle, four millimetres apart: whose triangle is as near as eps?
  K.forEach((k, i) => {
    for (const t of k.tri) {
      const l = Math.max(
          ...[
            [0, 1],
            [0, 2],
            [1, 2],
          ].map(([a, b]) => Math.hypot(...minus(t[a], t[b])))
        ),
        n = Math.max(1, Math.min(60, Math.ceil(l / 0.004)));
      for (let u = 0; u <= n; u++)
        for (let v = 0; v <= n - u; v++) {
          const p = [0, 1, 2].map(j => t[0][j] + ((t[1][j] - t[0][j]) * u + (t[2][j] - t[0][j]) * v) / n);
          for (const [m, q] of H.get(fach(p)) || [])
            if (m !== i && !G[i].has(m) && weit2(p, q) < eps * eps) {
              G[i].add(m);
              G[m].add(i);
            }
        }
    }
  });
  const da = new Set(),
    offen = [];
  K.forEach((k, i) => {
    if (k.tri.some(t => t.some(steht))) {
      da.add(i);
      offen.push(i);
    }
  });
  while (offen.length)
    for (const m of G[offen.pop()])
      if (!da.has(m)) {
        da.add(m);
        offen.push(m);
      }
  return K.filter((_, i) => !da.has(i)).map(k => {
    const P = k.tri.flat();
    return (
      k.name +
      ' ' +
      [0, 1, 2].map(j => [Math.min, Math.max].map(f => f(...P.map(p => p[j])).toFixed(3)).join('…')).join(' ')
    );
  });
}
