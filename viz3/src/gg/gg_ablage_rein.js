// ===================== natur-korb 3: where a thing one carries can be set down (GGABLAGEREIN, pure) =====================
// Falko, 24.12.2026: „… wenn ich meinen sammelkorb … auch wieder abstellen kann (bisher geht das nicht)“ – on the ground, a table, a bench, the worktop, the terrace: where
// one looks. No list of tables: the faces that are drawn near the walker are the truth (gg/gg_ablage.js gathers them), so it stands on whatever is there, at its
// very height and beside what already lies on it.
//   T: triangles near by, nine numbers each: site metres (x east, y north, z up)          n: how many of the numbers count
//   GGABLAGEREIN.strahl(T, n, o, d, weit)   the first face a look meets: { t, x, y, z, nz } or null
//   GGABLAGEREIN.feld(T, n, x, y, z, halb, boden)   the top of things round (x, y) at the height z as a grid of 2.5 cm: what carries, what stands in the way
//   GGABLAGEREIN.platz(F, form, x, y, az, ok)   the free place nearest to (x, y): { x, y, az, d } or null – form: { a, b: half breadths of the foot, A, B: of its widest
//                                               part, za: from which height on it is that wide, h: its height, rand: how much of the foot may hang over (0.2) }, az: how it should lie (rad), ok(x, y): within reach
export const GGABLAGEREIN = (() => {
  const { min, max, abs, floor, ceil, round, sqrt, hypot, cos, sin, PI } = Math;
  const Q = 0.025, // the grid
    TOL = 0.012; // how even a top has to be
  function strahl(T, n, o, d, weit = 3) {
    const [ox, oy, oz] = o,
      [dx, dy, dz] = d;
    let bt = weit,
      bi = -1;
    // the box round the look: nearly all faces are out at two comparisons
    const x0 = min(ox, ox + dx * weit) - 1e-6,
      x1 = max(ox, ox + dx * weit) + 1e-6,
      y0 = min(oy, oy + dy * weit) - 1e-6,
      y1 = max(oy, oy + dy * weit) + 1e-6;
    for (let i = 0; i < n; i += 9) {
      const ax = T[i],
        bx = T[i + 3],
        cx = T[i + 6];
      if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1)) continue;
      const ay = T[i + 1],
        by = T[i + 4],
        cy = T[i + 7];
      if ((ay < y0 && by < y0 && cy < y0) || (ay > y1 && by > y1 && cy > y1)) continue;
      const az = T[i + 2],
        ux = T[i + 3] - ax,
        uy = T[i + 4] - ay,
        uz = T[i + 5] - az,
        vx = T[i + 6] - ax,
        vy = T[i + 7] - ay,
        vz = T[i + 8] - az,
        px = dy * vz - dz * vy,
        py = dz * vx - dx * vz,
        pz = dx * vy - dy * vx,
        det = ux * px + uy * py + uz * pz;
      if (det > -1e-12 && det < 1e-12) continue;
      const f = 1 / det,
        sx = ox - ax,
        sy = oy - ay,
        sz = oz - az,
        u = (sx * px + sy * py + sz * pz) * f;
      if (u < 0 || u > 1) continue;
      const qx = sy * uz - sz * uy,
        qy = sz * ux - sx * uz,
        qz = sx * uy - sy * ux,
        v = (dx * qx + dy * qy + dz * qz) * f;
      if (v < 0 || u + v > 1) continue;
      const t = (vx * qx + vy * qy + vz * qz) * f;
      if (t > 0.05 && t < bt) {
        bt = t;
        bi = i;
      }
    }
    if (bi < 0) return null;
    const a = [T[bi + 3] - T[bi], T[bi + 4] - T[bi + 1], T[bi + 5] - T[bi + 2]],
      b = [T[bi + 6] - T[bi], T[bi + 7] - T[bi + 1], T[bi + 8] - T[bi + 2]],
      nx = a[1] * b[2] - a[2] * b[1],
      ny = a[2] * b[0] - a[0] * b[2],
      nz = a[0] * b[1] - a[1] * b[0],
      l = hypot(nx, ny, nz) || 1;
    return { t: bt, x: ox + dx * bt, y: oy + dy * bt, z: oz + dz * bt, nz: nz / l };
  }
  let H = null,
    O = null,
    N0 = 0;
  // H: how high something carries at z (NaN: nothing), O: how high above z something stands (0: free)
  function feld(T, n, x, y, z, halb = 0.62, boden = null, hoch = 0.45) {
    const N = 2 * ceil(halb / Q);
    if (N !== N0) {
      H = new Float32Array(N * N);
      O = new Float32Array(N * N);
      N0 = N;
    }
    H.fill(-1e9);
    O.fill(0);
    const x0 = x - (N / 2) * Q,
      y0 = y - (N / 2) * Q,
      x1 = x + (N / 2) * Q,
      y1 = y + (N / 2) * Q,
      zu = z - 0.3,
      zo = z + hoch;
    // the ground itself (from the walk's floor): carries where it lies at that height
    if (boden)
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) H[j * N + i] = boden(x0 + (i + 0.5) * Q, y0 + (j + 0.5) * Q);
    const punkt = (px, py, pz) => {
      const i = floor((px - x0) / Q),
        j = floor((py - y0) / Q);
      if (i < 0 || j < 0 || i >= N || j >= N || pz > zo) return;
      const k = j * N + i;
      if (pz <= z + TOL) {
        if (pz > H[k]) H[k] = pz;
      } else if (pz - z > O[k]) O[k] = pz - z;
    };
    for (let q = 0; q < n; q += 9) {
      const ax = T[q],
        bx = T[q + 3],
        cx = T[q + 6];
      if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1)) continue;
      const ay = T[q + 1],
        by = T[q + 4],
        cy = T[q + 7];
      if ((ay < y0 && by < y0 && cy < y0) || (ay > y1 && by > y1 && cy > y1)) continue;
      const az = T[q + 2],
        bz = T[q + 5],
        cz = T[q + 8];
      if ((az < zu && bz < zu && cz < zu) || (az > zo && bz > zo && cz > zo)) continue;
      // (no bigger than a cell, as most faces of bread, leaves, cups are: its corners say it all)
      if (
        max(ax, bx, cx) - min(ax, bx, cx) < Q &&
        max(ay, by, cy) - min(ay, by, cy) < Q &&
        max(az, bz, cz) - min(az, bz, cz) < 0.08
      ) {
        punkt(ax, ay, az);
        punkt(bx, by, bz);
        punkt(cx, cy, cz);
        continue;
      }
      const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (abs(D) > 1e-7) {
        const i0 = max(0, floor((min(ax, bx, cx) - x0) / Q)),
          i1 = min(N - 1, floor((max(ax, bx, cx) - x0) / Q)),
          j0 = max(0, floor((min(ay, by, cy) - y0) / Q)),
          j1 = min(N - 1, floor((max(ay, by, cy) - y0) / Q)),
          f = 1 / D;
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const px = x0 + (i + 0.5) * Q,
              py = y0 + (j + 0.5) * Q,
              u = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) * f,
              v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) * f;
            if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
            const pz = az + u * (bz - az) + v * (cz - az);
            if (pz > zo) continue;
            const k = j * N + i;
            if (pz <= z + TOL) {
              if (pz > H[k]) H[k] = pz;
            } else if (pz - z > O[k]) O[k] = pz - z;
          }
      }
      // what stands upright has no breadth from above: its edges
      const kante = (px, py, pz, qx, qy, qz) => {
        const m = min(80, ceil(max(hypot(qx - px, qy - py) / (Q * 0.8), abs(qz - pz) / 0.1)));
        for (let i = 0; i <= m; i++) {
          const t = m ? i / m : 0;
          punkt(px + (qx - px) * t, py + (qy - py) * t, pz + (qz - pz) * t);
        }
      };
      kante(ax, ay, az, bx, by, bz);
      kante(bx, by, bz, cx, cy, cz);
      kante(cx, cy, cz, ax, ay, az);
    }
    return { H, O, N, x0, y0, z };
  }
  const SPIRALE = new Map();
  // the grid's cells in the order of their distance from the middle
  function spirale(r) {
    let L = SPIRALE.get(r);
    if (L) return L;
    L = [];
    const m = ceil(r / Q);
    for (let j = -m; j <= m; j += 1)
      for (let i = -m; i <= m; i += 1) if (hypot(i, j) * Q <= r) L.push([i, j, hypot(i, j) * Q]);
    L.sort((a, b) => a[2] - b[2]);
    SPIRALE.set(r, L);
    return L;
  }
  // cells of an ellipse with the half axes a (along az) and b
  function zellen(a, b, w) {
    const L = [],
      c = cos(w),
      s = sin(w),
      m = ceil(max(a, b) / Q);
    for (let j = -m; j <= m; j++)
      for (let i = -m; i <= m; i++) {
        const u = (i * c + j * s) * Q,
          v = (-i * s + j * c) * Q;
        if ((u * u) / (a * a) + (v * v) / (b * b) <= 1) L.push(i, j);
      }
    return L;
  }
  const FORM = new Map();
  const formen = (f, w) => {
    const k = [f.a, f.b, f.A, f.B, round((w * 180) / PI)].join();
    let q = FORM.get(k);
    if (!q) {
      if (FORM.size > 60) FORM.clear();
      q = { fuss: zellen(f.a, f.b, w), rand: zellen(f.A || f.a, f.B || f.b, w) };
      FORM.set(k, q);
    }
    return q;
  };
  function geht(F, q, f, i0, j0, eben) {
    const { H, O, N, z } = F,
      n = q.fuss.length / 2,
      m = q.rand.length / 2;
    // how many cells may hang over, how many may be taken: past that it is out at once
    let frei = floor(n * (f.rand ?? 0.2)),
      stoert = floor(n * 0.035),
      oben = floor(m * 0.045);
    for (let k = 0; k < q.fuss.length; k += 2) {
      const i = i0 + q.fuss[k],
        j = j0 + q.fuss[k + 1];
      if (i < 0 || j < 0 || i >= N || j >= N) return false;
      const c = j * N + i;
      if (abs(H[c] - z) > eben && --frei < 0) return false;
      if (O[c] > eben && --stoert < 0) return false;
    }
    // higher up it is wider
    for (let k = 0; k < q.rand.length; k += 2) {
      const i = i0 + q.rand[k],
        j = j0 + q.rand[k + 1];
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      if (O[j * N + i] > (f.za || 0.02) && --oben < 0) return false;
    }
    return true;
  }
  // o: { ok(x, y): within reach, weit: how far from the look, eben: how uneven it may be }
  function platz(F, f, x, y, az, o = {}) {
    const { N, x0, y0 } = F,
      ci = floor((x - x0) / Q),
      cj = floor((y - y0) / Q),
      rund = abs(f.a - f.b) < 0.005,
      W = rund ? [az] : [az, az + PI / 2, az + PI / 4, az - PI / 4],
      G = W.map(w => formen(f, w)),
      eben = o.eben || TOL;
    let best = null;
    for (const [di, dj, d] of spirale(o.weit || 0.4)) {
      if (best && d > best.d + 0.05) break;
      // (farther out every other place is close enough)
      if (d > 0.14 && (di & 1 || dj & 1)) continue;
      const px = x0 + (ci + di + 0.5) * Q,
        py = y0 + (cj + dj + 0.5) * Q;
      if (o.ok && !o.ok(px, py)) continue;
      for (let k = 0; k < W.length; k++) {
        const wert = d + k * 0.04;
        if (best && wert >= best.wert) break;
        if (geht(F, G[k], f, ci + di, cj + dj, eben)) {
          best = { x: px, y: py, az: W[k], d, wert };
          break;
        }
      }
    }
    return best;
  }
  void sqrt;
  return { strahl, feld, platz, Q, TOL };
})();
