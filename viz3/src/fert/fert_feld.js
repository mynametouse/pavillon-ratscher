// ===================== natur-fertigung 4: the workpiece that changes under the cutter (FFELD, pure) =====================
// Two sheets of heights, the upper and the lower side of the blank, over one grid of lines that lies close where something happens (edges, groove, joints) and
// wide where the wood is plain. A cutter takes from a sheet whatever its shape reaches on its way; outside the board's outline the wood goes for good. The
// numbers are the picture: nothing is painted on. Millimetres; the frame of the board: x along it, y across, z up from the lower side of the blank.
//   const F = FFELD.neu(B)              B: FBRETT.ok(…)
//   F.schnitt(seite, W, a, b)           cutter W from a to b [x, y, z] in the machine's frame of that side (z from the table) → volume taken in mm³
//   F.netz()                            { pos, nor, uv, col, idx } in metres, three's frame, z = 0 the blank's lower side at the start
//   F.frisch(fn)                        writes what changed into the net; fn(i0, n) for every run of corners written
//   FFELD.WERK                          the cutters: radius and shape h(r) – how high the edge stands over the tip at r from the axis
import { FBRETT } from './fert_brett.js';
export const FFELD = (() => {
  const { min, max, abs, sqrt, hypot, tan, PI, sin } = Math;
  const WERK = {
    plan: () => ({ r: 25, h: () => 0 }),
    schaft: () => ({ r: 6, h: () => 0 }),
    kehl: B => ({ r: B.rr, h: r => B.rr - sqrt(max(0, B.rr * B.rr - r * r)) }),
    rund: () => ({ r: 10, h: r => (r <= 4 ? 0 : sqrt(max(0, 36 - (6 - (r - 4)) ** 2))) }),
    fase: B => {
      const t = tan((B.winkel * PI) / 180);
      return { r: 20, h: r => r * t };
    },
    fein: () => ({ r: 20, h: r => r }), // the same cone, only the tip used: a broken edge
  };
  // the lines of one direction: half the finished size, half the blank, the distances from the edge where it must be fine, more lines (joints)
  function linien(k, r, B, fugen, grob) {
    const L = [],
      dazu = (x, art = '') => L.push({ x, art });
    // from the outside in: the blank's side (two corners at one place: wall and top), the rim, the outline (four), then the board
    const D = [0.5, 1.1, 1.9, 2.9, 4.2, 6, 8, 10, 12, 14.5, 17];
    if (B.unten === 'schweizer') D.push(B.tief / tan((B.winkel * PI) / 180));
    if (B.rille) for (const q of [-1, -0.93, -0.75, -0.5, -0.2, 0.2, 0.5, 0.75, 0.93, 1]) D.push(B.ra + q * B.rr);
    const S = [...new Set(D.map(v => Math.round(v * 20) / 20))]
      .sort((a, b) => a - b)
      .filter((v, i, A) => !i || v - A[i - 1] > 0.3);
    const halb = [];
    for (const d of S) if (d < k - 1) halb.push(k - d);
    const tief = S[S.length - 1];
    const innen = [];
    if (fugen) {
      for (const f of fugen) if (abs(f) < k - tief - 1) innen.push(f - 1.2, f + 1.2, f + B.leiste / 2);
    }
    const n = Math.ceil((2 * (k - tief)) / grob);
    for (let i = 1; i < n; i++) {
      const x = -(k - tief) + (i * 2 * (k - tief)) / n;
      if (!fugen || innen.every(q => abs(q - x) > grob * 0.6)) innen.push(x);
    }
    dazu(-r, 's');
    dazu(-r, 'w');
    dazu(-r);
    dazu(-(k + r) / 2);
    dazu(-k, 'a');
    dazu(-k, 'u');
    dazu(-k, 'o');
    dazu(-k, 'i');
    for (const x of halb) dazu(-x);
    for (const x of innen.filter(x => abs(x) < k - tief - 0.3).sort((a, b) => a - b))
      if (x - L[L.length - 1].x > 0.4) dazu(x);
    for (const x of halb.slice().reverse()) dazu(x);
    dazu(k, 'i');
    dazu(k, 'o');
    dazu(k, 'u');
    dazu(k, 'a');
    dazu((k + r) / 2);
    dazu(r);
    dazu(r, 'w');
    dazu(r, 's');
    return L;
  }
  function neu(B) {
    const R = FBRETT.roh(B),
      LE = FBRETT.leisten(B),
      T = R.dicke, // how thick it is when the upper side is done
      FL = R.flansch,
      K = FBRETT.kontur(B.l, B.b, B.ecke),
      LX = linien(
        B.l / 2,
        R.l / 2,
        B,
        LE.slice(1).map(q => q.x0),
        14
      ),
      LY = linien(B.b / 2, R.b / 2, B, null, 11),
      nx = LX.length,
      ny = LY.length,
      N = nx * ny,
      X = Float64Array.from(LX, q => q.x),
      Y = Float64Array.from(LY, q => q.x),
      // heights of both sheets, each from the table when its side lies up; 1: gone (outside the outline, cut through)
      Z = { A: new Float32Array(N), B: new Float32Array(N) },
      ZUST = { A: new Uint8Array(N), B: new Uint8Array(N) }, // 0 as glued, 1 faced, 2 cut
      luft = new Uint8Array(N),
      aus = new Uint8Array(N), // outside the outline
      kx = new Float32Array(N),
      ky = new Float32Array(N),
      knx = new Float32Array(N),
      kny = new Float32Array(N),
      flA = new Float32Array(N); // the ground a corner stands for (mm²)
    // the strip a line lies in
    const LI = Array.from(X, x =>
      max(
        0,
        LE.findIndex(q => x <= q.x1 + 0.01)
      )
    );
    const mm = (A, i) => (A[min(A.length - 1, i + 1)] - A[max(0, i - 1)]) / 2;
    const s = B.saat;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const v = j * nx + i,
          x = X[i],
          y = Y[j],
          q = K(x, y);
        // the copies at the outline belong to the outside or to the inside
        const af = LX[i].art + LY[j].art;
        aus[v] = q.d < -0.001 || (q.d < 0.001 && /[au]/.test(af)) ? 1 : 0;
        kx[v] = q.x;
        ky[v] = q.y;
        knx[v] = q.nx;
        kny[v] = q.ny;
        flA[v] = mm(X, i) * mm(Y, j);
        // as glued: every strip a little higher or lower, a bead of glue on the joints, never quite even along the strip
        const li = LI[i],
          fuge = min(abs(x - LE[li].x0), abs(x - LE[li].x1)),
          wul = fuge < 0.02 ? 0 : fuge < 1.4 ? 0.55 * max(0, sin(y * 0.09 + li * 2.3) + 0.35) : 0;
        Z.A[v] = R.h + LE[li].hoch + 0.22 * sin(y * 0.021 + li * 1.7 + s) + wul;
        Z.B[v] = T + LE[li].tief + 0.2 * sin(y * 0.024 + li * 2.9 + s) + wul * 0.8;
      }
    }
    const rand = v => {
      const i = v % nx,
        j = (v / nx) | 0;
      return LX[i].art === 's' || LY[j].art === 's';
    };
    // walls hang between two corners at one place: the upper takes the height inside, the lower the one outside
    function kopien(Q, i0, i1, j0, j1) {
      for (let j = max(0, j0 - 2); j <= min(ny - 1, j1 + 2); j++)
        for (let i = max(0, i0 - 2); i <= min(nx - 1, i1 + 2); i++) {
          const v = j * nx + i,
            a = LX[i].art,
            b = LY[j].art;
          if (!a && !b) continue;
          if (luft[v]) continue;
          let w = v;
          const zx = i < nx / 2 ? 1 : -1,
            zy = j < ny / 2 ? nx : -nx;
          if (a === 'w') w += zx;
          else if (a === 's') w += 2 * zx;
          else if (a === 'u') w -= zx;
          else if (a === 'o') w += zx;
          if (b === 'w') w += zy;
          else if (b === 's') w += 2 * zy;
          else if (b === 'u') w -= zy;
          else if (b === 'o') w += zy;
          if (a === 's' || b === 's') continue;
          if (w !== v) {
            Q[v] = Q[w];
          }
        }
    }
    kopien(Z.A, 0, nx, 0, ny);
    kopien(Z.B, 0, nx, 0, ny);
    // the feet of the blank's sides: both sheets meet at the height of the rim
    for (let v = 0; v < N; v++)
      if (rand(v)) {
        Z.A[v] = FL;
        Z.B[v] = T - FL;
      }
    // ---- the net: first the upper sheet, then the lower ----
    let pos = new Float32Array(N * 6),
      nor = new Float32Array(N * 6),
      col = new Float32Array(N * 6);
    const uv = new Float32Array(N * 4),
      idx = new Uint32Array((nx - 1) * (ny - 1) * 12);
    {
      let o = 0;
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const a = j * nx + i,
            b = a + 1,
            c = a + nx,
            d = c + 1;
          // (three's frame: z = −y: seen from above a, b, d, c runs counter-clockwise)
          idx.set([a, b, d, a, d, c], o);
          idx.set([N + a, N + d, N + b, N + a, N + c, N + d], o + 6);
          o += 12;
        }
      for (let v = 0; v < N; v++) {
        const u = X[v % nx] / R.l + 0.5,
          w = Y[(v / nx) | 0] / R.b + 0.5;
        uv[v * 2] = uv[(N + v) * 2] = u;
        uv[v * 2 + 1] = uv[(N + v) * 2 + 1] = w;
      }
    }
    // slopes at a corner of a sheet: only over neighbours of the same skin (never across a wall's double lines)
    function hang(Q, v, i, j, dir) {
      const step = dir ? nx : 1,
        A = dir ? Y : X,
        k = dir ? j : i,
        n = dir ? ny : nx,
        x = A[k];
      let v0 = v,
        v1 = v,
        x0 = x,
        x1 = x;
      if (k > 0 && x - A[k - 1] > 1e-6 && !(luft[v - step] && !luft[v])) {
        v0 = v - step;
        x0 = A[k - 1];
      }
      if (k < n - 1 && A[k + 1] - x > 1e-6 && !(luft[v + step] && !luft[v])) {
        v1 = v + step;
        x1 = A[k + 1];
      }
      return x1 > x0 ? (Q[v1] - Q[v0]) / (x1 - x0) : 0;
    }
    const FARB = {
      roh: [0.47, 0.42, 0.37],
      leim: [0.78, 0.69, 0.5],
      plan: [1.0, 0.985, 0.965],
      schnitt: [0.93, 0.9, 0.87],
    };
    function schreib(seite, v) {
      const i = v % nx,
        j = (v / nx) | 0,
        Q = Z[seite],
        o = (seite === 'A' ? v : N + v) * 3,
        a = LX[i].art,
        b = LY[j].art,
        z = seite === 'A' ? Q[v] : T - Q[v],
        weg = luft[v],
        x = weg ? kx[v] : X[i],
        y = weg ? ky[v] : Y[j];
      pos[o] = x / 1000;
      pos[o + 1] = z / 1000;
      pos[o + 2] = -y / 1000;
      let nxx, nyy, nzz;
      if (weg || a === 'o' || a === 'u' || b === 'o' || b === 'u') {
        nxx = knx[v];
        nyy = kny[v];
        nzz = 0;
      } else if (a === 'w' || a === 's' || b === 'w' || b === 's') {
        nxx = a === 'w' || a === 's' ? (X[i] < 0 ? -1 : 1) : 0;
        nyy = b === 'w' || b === 's' ? (Y[j] < 0 ? -1 : 1) : 0;
        nzz = 0;
      } else {
        nxx = -hang(Q, v, i, j, 0);
        nyy = -hang(Q, v, i, j, 1);
        nzz = 1;
        // at the very edge of a rounded or bevelled board the skin ends in its own slope, inside only
      }
      const l = hypot(nxx, nyy, nzz) || 1;
      nor[o] = nxx / l;
      nor[o + 1] = (seite === 'A' ? nzz : -nzz) / l;
      nor[o + 2] = -nyy / l;
      const st = ZUST[seite][v],
        r = FBRETT.h01(v, 3, 1),
        wand =
          weg || a === 'w' || a === 's' || b === 'w' || b === 's' || a === 'o' || b === 'o' || a === 'u' || b === 'u';
      let f = st === 0 ? FARB.roh : st === 1 ? FARB.plan : FARB.schnitt,
        t = 1;
      if (wand) {
        // the sides: sawn, still with the marks of the blade, until the outline is cut
        f = weg || st ? FARB.schnitt : FARB.roh;
        t = 0.9 + 0.12 * r;
      } else if (st === 0) {
        const fx = LI[i],
          e = LE[fx],
          d = min(abs(X[i] - e.x0), abs(X[i] - e.x1));
        if (d < 1.4 && d > 0.02 && sin(Y[j] * 0.09 + fx * 2.3) + 0.35 > 0.2) f = FARB.leim;
        t = 0.86 + 0.24 * r;
      } else if (st === 1) t = 0.965 + 0.05 * r;
      col[o] = f[0] * t;
      col[o + 1] = f[1] * t;
      col[o + 2] = f[2] * t;
    }
    for (const q of ['A', 'B']) for (let v = 0; v < N; v++) schreib(q, v);
    // ---- cutting ----
    const D = { A: null, B: null }; // rows changed since the last writing: [first, last]
    const merk = (seite, j0, j1) => {
      const d = D[seite];
      if (!d) D[seite] = [j0, j1];
      else {
        d[0] = min(d[0], j0);
        d[1] = max(d[1], j1);
      }
    };
    const suche = (A, x) => {
      // the first line at or after x
      let a = 0,
        b = A.length;
      while (a < b) {
        const m = (a + b) >> 1;
        if (A[m] < x) a = m + 1;
        else b = m;
      }
      return a;
    };
    let weg = 0;
    function schnitt(seite, W, a, b) {
      const Q = Z[seite],
        U = ZUST[seite],
        r = W.r,
        // the lower side lies up after the board was turned about its long axis
        sy = seite === 'B' ? -1 : 1,
        ax = a[0],
        ay = a[1] * sy,
        bx = b[0],
        by = b[1] * sy,
        dx = bx - ax,
        dy = by - ay,
        l2 = dx * dx + dy * dy,
        // (corners that were drawn onto the outline are up to 6 mm away from their line)
        i0 = max(0, suche(X, min(ax, bx) - r - 7) - 1),
        i1 = min(nx - 1, suche(X, max(ax, bx) + r + 7)),
        j0 = max(0, suche(Y, min(ay, by) - r - 7) - 1),
        j1 = min(ny - 1, suche(Y, max(ay, by) + r + 7)),
        plan = W.art === 'plan' ? 1 : 2,
        unten = T - FL;
      let vol = 0,
        ja0 = 1e9,
        ja1 = -1,
        neuWeg = false;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const v = j * nx + i,
            g = luft[v];
          if (!g && (LX[i].art === 's' || LY[j].art === 's')) continue;
          const x = g ? kx[v] : X[i],
            y = g ? ky[v] : Y[j];
          let t = l2 > 1e-9 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x - ax - t * dx,
            ey = y - ay - t * dy,
            d2 = ex * ex + ey * ey;
          if (d2 > r * r) continue;
          const z = a[2] + (b[2] - a[2]) * t + W.h(sqrt(d2));
          if (z >= Q[v] - 1e-4) continue;
          // the copies inside a wall follow by themselves; they count for nothing
          if (!g && !LX[i].art && !LY[j].art) vol += (Q[v] - z) * flA[v];
          Q[v] = z;
          U[v] = plan;
          if (seite === 'B' && aus[v] && !g && z <= unten + 0.05) {
            luft[v] = 1;
            Q[v] = min(unten, z < unten - 1 ? unten : z);
            neuWeg = true;
          }
          if (g && seite === 'B') neuWeg = true;
          if (j < ja0) ja0 = j;
          if (j > ja1) ja1 = j;
        }
      if (ja1 < 0) return 0;
      if (neuWeg) {
        // the feet of the blank's side go with the wood they stood on; the upper sheet ends where the lower one begins
        for (let j = max(0, ja0 - 2); j <= min(ny - 1, ja1 + 2); j++)
          for (let i = max(0, i0 - 2); i <= min(nx - 1, i1 + 2); i++) {
            const v = j * nx + i,
              a1 = LX[i].art,
              b1 = LY[j].art;
            if (!luft[v] && (a1 === 's' || b1 === 's' || a1 === 'w' || b1 === 'w')) {
              const zx = a1 === 's' ? (i ? -2 : 2) : a1 === 'w' ? (i < nx / 2 ? 1 : -1) : 0,
                zy = b1 === 's' ? (j ? -2 : 2) : b1 === 'w' ? (j < ny / 2 ? 1 : -1) : 0;
              if (luft[v + zx + zy * nx]) {
                luft[v] = 1;
                Z.B[v] = unten;
              }
            }
            if (luft[v]) {
              if (Z.B[v] > unten) Z.B[v] = unten;
              Z.A[v] = T - Z.B[v];
              ZUST.A[v] = 2;
              ZUST.B[v] = 2;
            }
          }
        merk('A', max(0, ja0 - 2), min(ny - 1, ja1 + 2));
      }
      kopien(Q, i0, i1, ja0, ja1);
      merk(seite, max(0, ja0 - 3), min(ny - 1, ja1 + 3));
      weg += vol;
      return vol;
    }
    // writes the changed rows into the net; fn(first corner, how many)
    function frisch(fn) {
      let n = 0;
      for (const q of ['A', 'B']) {
        const d = D[q];
        if (!d) continue;
        for (let v = d[0] * nx; v < (d[1] + 1) * nx; v++) schreib(q, v);
        if (fn) fn((q === 'A' ? 0 : N) + d[0] * nx, (d[1] - d[0] + 1) * nx);
        n += (d[1] - d[0] + 1) * nx;
        D[q] = null;
      }
      return n;
    }
    // the height at a place of a side (nearest corner), for chips and tests
    const hoehe = (seite, x, y) => {
      const i = min(nx - 1, max(0, suche(X, x))),
        j = min(ny - 1, max(0, suche(Y, seite === 'B' ? -y : y)));
      return Z[seite][j * nx + i];
    };
    return {
      B,
      R,
      T,
      N,
      nx,
      ny,
      X,
      Y,
      Z,
      ZUST,
      luft,
      schnitt,
      frisch,
      hoehe,
      netz: () => ({ pos, nor, uv, col, idx }),
      // goes on writing into the arrays of another field's net (the same board from the start again: the picture keeps its geometry)
      nimm(q) {
        q.pos.set(pos);
        q.nor.set(nor);
        q.col.set(col);
        pos = q.pos;
        nor = q.nor;
        col = q.col;
      },
      get weg() {
        return weg;
      },
    };
  }
  return { WERK, neu, linien };
})();
