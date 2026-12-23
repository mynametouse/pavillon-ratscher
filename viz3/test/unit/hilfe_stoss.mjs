// does one net run into another? Triangles against triangles with a grid of small boxes – for machines whose parts move by a shift only (V27c)
//   const A = stoss.netz([net, …])        three's nets (pos, idx) in the machine's frame, metres
//   stoss.treffer(A, B, [dx, dy, dz], erlaubt)   points where B, shifted, cuts through A; erlaubt(x, y, z): a place where it may (a guide, a bearing)
const Z = 0.02; // a box of the grid
export function netz(L) {
  const T = [];
  for (const n of L)
    for (let i = 0; i < n.idx.length; i += 3) {
      const t = new Float64Array(9);
      for (let j = 0; j < 3; j++) {
        const e = n.idx[i + j] * 3;
        t[j * 3] = n.pos[e];
        t[j * 3 + 1] = -n.pos[e + 2];
        t[j * 3 + 2] = n.pos[e + 1];
      }
      T.push(t);
    }
  const G = new Map();
  T.forEach((t, k) => {
    const [a, b] = kasten(t);
    for (let x = a[0]; x <= b[0]; x++)
      for (let y = a[1]; y <= b[1]; y++)
        for (let z = a[2]; z <= b[2]; z++) {
          const s = x + ',' + y + ',' + z,
            q = G.get(s);
          if (q) q.push(k);
          else G.set(s, [k]);
        }
  });
  return { T, G };
}
const kasten = (t, d = [0, 0, 0]) => {
  const a = [],
    b = [];
  for (let j = 0; j < 3; j++) {
    a.push(Math.floor((Math.min(t[j], t[j + 3], t[j + 6]) + d[j]) / Z));
    b.push(Math.floor((Math.max(t[j], t[j + 3], t[j + 6]) + d[j]) / Z));
  }
  return [a, b];
};
// where the edge p–q goes through the triangle t: the point, or null. What only touches (closer than e to an end) does not count
function kante(p, q, t, e) {
  const ux = t[3] - t[0],
    uy = t[4] - t[1],
    uz = t[5] - t[2],
    vx = t[6] - t[0],
    vy = t[7] - t[1],
    vz = t[8] - t[2],
    dx = q[0] - p[0],
    dy = q[1] - p[1],
    dz = q[2] - p[2],
    hx = dy * vz - dz * vy,
    hy = dz * vx - dx * vz,
    hz = dx * vy - dy * vx,
    a = ux * hx + uy * hy + uz * hz,
    l = Math.hypot(dx, dy, dz);
  if (Math.abs(a) < 1e-14 || l < 1e-9) return null;
  const f = 1 / a,
    sx = p[0] - t[0],
    sy = p[1] - t[1],
    sz = p[2] - t[2],
    u = f * (sx * hx + sy * hy + sz * hz);
  if (u < 0 || u > 1) return null;
  const kx = sy * uz - sz * uy,
    ky = sz * ux - sx * uz,
    kz = sx * uy - sy * ux,
    v = f * (dx * kx + dy * ky + dz * kz);
  if (v < 0 || u + v > 1) return null;
  const w = f * (vx * kx + vy * ky + vz * kz);
  // (how deep both ends lie on either side of the face: across it, not along the edge)
  const n = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx),
    quer = Math.abs(a) / n; // the edge's length across the face
  if (w * quer < e || (1 - w) * quer < e) return null;
  return [p[0] + dx * w, p[1] + dy * w, p[2] + dz * w];
}
export function treffer(A, B, d = [0, 0, 0], erlaubt = () => false, e = 0.0003, hoechstens = 12) {
  const aus = [],
    t = new Float64Array(9);
  for (let i = 0; i < B.T.length; i++) {
    const b0 = B.T[i],
      [a, b] = kasten(b0, d),
      da = new Set();
    for (let x = a[0]; x <= b[0]; x++)
      for (let y = a[1]; y <= b[1]; y++)
        for (let z = a[2]; z <= b[2]; z++) for (const k of A.G.get(x + ',' + y + ',' + z) || []) da.add(k);
    if (!da.size) continue;
    for (let j = 0; j < 9; j++) t[j] = b0[j] + d[j % 3];
    for (const k of da) {
      const s = A.T[k];
      for (let m = 0; m < 3; m++) {
        const n = (m + 1) % 3,
          p =
            kante([t[m * 3], t[m * 3 + 1], t[m * 3 + 2]], [t[n * 3], t[n * 3 + 1], t[n * 3 + 2]], s, e) ||
            kante([s[m * 3], s[m * 3 + 1], s[m * 3 + 2]], [s[n * 3], s[n * 3 + 1], s[n * 3 + 2]], t, e);
        if (p && !erlaubt(...p)) {
          aus.push(p.map(v => Math.round(v * 1e4) / 1e4));
          if (aus.length >= hoechstens) return aus;
          break;
        }
      }
    }
  }
  return aus;
}
