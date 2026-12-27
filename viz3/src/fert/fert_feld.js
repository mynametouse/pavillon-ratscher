// ===================== natur-fertigung 4: the workpiece that changes under the cutter (FFELD, pure) =====================
// Two sheets of heights, the upper and the lower side of the blank, over one grid of lines that lies close where something happens (edges, groove, joints) and
// wide where the wood is plain. A cutter takes from a sheet whatever its shape reaches on its way. The numbers are the picture: nothing is painted on. The
// board's sides stand from the start, the grid's outermost lines run along them, bent round the corners; what the blank has outside them is fert/fert_rand.js.
// V28: its faces come from the band of the sawmill, wavy across the way the band went.
// Millimetres; the frame of the board: x along it, y across, z up from the lower side of the blank.
//   const F = FFELD.neu(B, o)           B: FBRETT.ok(…); o (may be left out): fein – so many millimetres from line to line where the wood is plain, eben – both faces have been planed
//                                       elsewhere, it has its thickness
//   F.schnitt(seite, W, a, b)           cutter W from a to b [x, y, z] in the place's frame of that side (z from the table) → volume taken in mm³
//   F.netz()                            { pos, nor, uv, col, idx } in metres, three's frame, z = 0 the blank's lower side at the start
//   F.frisch(fn)                        writes what changed into the net; fn(i0, n) for every run of corners written
//   FFELD.WERK                          the cutters: radius and shape h(r) – how high the edge stands over the tip at r from the axis
import { FBRETT } from './fert_brett.js';
export const FFELD = (() => {
  const { min, max, abs, sqrt, hypot, tan, PI, sin, cos } = Math;
  const WERK = {
    plan: () => ({ r: 15, h: () => 0 }),
    kehl: B => ({ r: B.rr, h: r => B.rr - sqrt(max(0, B.rr * B.rr - r * r)) }),
    // (what trims the sides never comes over the board: fert/fert_rand.js)
    kontur: () => ({ r: 4, h: () => 0 }),
    rund: () => ({ r: 10, h: r => (r <= 4 ? 0 : sqrt(max(0, 36 - (6 - (r - 4)) ** 2))) }),
    // the bevelling cutter in place 3: the same for the lower edge and for the broken upper one (28 mm wide: it hangs down through its block)
    fase: B => {
      const t = tan((FBRETT.schraeg(B) * PI) / 180);
      return { r: 14, h: r => r * t };
    },
  };
  // the lines of one direction: half the size, the distances from the edge where it must be fine, more lines (joints)
  function linien(k, B, fugen, grob) {
    const L = [],
      dazu = (x, art = '') => L.push({ x, art });
    // from the outside in: the side (its foot, its top, the rim of the face – three corners at one place), then the board
    const D = [0.5, 1.1, 1.9, 2.9, 4.2, 6, 8, 10, 12, 14.5, 17];
    // (two lines close together where the bevel meets the face: the crease stays sharp in the light)
    if (B.unten === 'schweizer') {
      const e = B.tief / tan((B.winkel * PI) / 180);
      D.push(e - 0.3, e + 0.3);
    }
    if (B.rille) for (const q of [-1, -0.93, -0.75, -0.5, -0.2, 0.2, 0.5, 0.75, 0.93, 1]) D.push(B.ra + q * B.rr);
    const S = [...new Set(D.map(v => Math.round(v * 20) / 20))]
      .sort((a, b) => a - b)
      .filter((v, i, A) => v > 0.2 && (!i || v - A[i - 1] > 0.3));
    const halb = [];
    for (const d of S) if (d < k - 1) halb.push(k - d);
    const tief = S[S.length - 1];
    const innen = [];
    if (fugen) for (const f of fugen) if (abs(f) < k - tief - 1) innen.push(f);
    const n = Math.ceil((2 * (k - tief)) / grob);
    for (let i = 1; i < n; i++) {
      const x = -(k - tief) + (i * 2 * (k - tief)) / n;
      if (!fugen || innen.every(q => abs(q - x) > grob * 0.6)) innen.push(x);
    }
    dazu(-k, 's');
    dazu(-k, 'w');
    dazu(-k, 'i');
    for (const x of halb) dazu(-x);
    for (const x of innen.filter(x => abs(x) < k - tief - 0.3).sort((a, b) => a - b))
      if (x - L[L.length - 1].x > 0.4) dazu(x);
    for (const x of halb.slice().reverse()) dazu(x);
    dazu(k, 'i');
    dazu(k, 'w');
    dazu(k, 's');
    return L;
  }
  // a place of the grid near a corner of the rectangle → its place in the rounded board: every line at depth d runs along the outline, d further in.
  // a, b: how deep the place lies behind the two sides, r: the corner → [a', b', cosine and sine of the way out]
  function ecke(a, b, r, zone) {
    const d = min(a, b),
      m = max(a, b);
    if (a >= zone || b >= zone || d >= r) return a <= b ? [a, b, 1, 0] : [a, b, 0, 1];
    const q = r - d,
      bogen = (q * PI) / 4,
      s = ((m - d) / (zone - d)) * (zone - r + bogen),
      w = s < bogen ? PI / 4 - s / q : 0,
      // along the side a: the arc first, then straight on
      tief = r - q * cos(w),
      lang = s < bogen ? r - q * sin(w) : r + s - bogen;
    return a <= b ? [tief, lang, cos(w), sin(w)] : [lang, tief, sin(w), cos(w)];
  }
  function neu(B, o = {}) {
    const R0 = FBRETT.roh(B),
      R = o.eben ? Object.assign({}, R0, { h: B.h, dicke: B.h, oben: 0, unter: 0, naht: R0.naht - R0.unter }) : R0,
      T = R.dicke, // how thick it is when the upper side is done
      FL = R.naht, // where the two sheets meet on the board's side
      quer = FBRETT.lagen(B).quer,
      // (across the band's way the waves need a line every centimetre)
      LX = linien(B.l / 2, B, null, o.fein || (quer ? 12 : 9)),
      LY = linien(B.b / 2, B, null, o.fein || (quer ? 9 : 12)),
      nx = LX.length,
      ny = LY.length,
      N = nx * ny,
      X = Float64Array.from(LX, q => q.x),
      Y = Float64Array.from(LY, q => q.x),
      // where a corner of the grid really lies, and the way out of the board there
      PX = new Float32Array(N),
      PY = new Float32Array(N),
      NX = new Float32Array(N),
      NY = new Float32Array(N),
      ZONE = min(B.ecke + 6, B.b / 2 - 4),
      WEIT = 1 + B.ecke * 0.3, // so far a corner may lie from its lines
      // heights of both sheets, each from the table when its side lies up
      Z = { A: new Float32Array(N), B: new Float32Array(N) },
      ZUST = { A: new Uint8Array(N), B: new Uint8Array(N) }, // 0 as sawn, 1 faced, 2 cut
      flA = new Float32Array(N); // the ground a corner stands for (mm²)
    const mm = (A, i) => (A[min(A.length - 1, i + 1)] - A[max(0, i - 1)]) / 2;
    const s = B.saat;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const v = j * nx + i,
          x = X[i],
          y = Y[j],
          q = ecke(B.l / 2 - abs(x), B.b / 2 - abs(y), B.ecke, ZONE);
        PX[v] = (x < 0 ? -1 : 1) * (B.l / 2 - q[0]);
        PY[v] = (y < 0 ? -1 : 1) * (B.b / 2 - q[1]);
        NX[v] = (x < 0 ? -1 : 1) * q[2];
        NY[v] = (y < 0 ? -1 : 1) * q[3];
        flA[v] = mm(X, i) * mm(Y, j);
        if (o.eben) {
          Z.A[v] = Z.B[v] = T;
          ZUST.A[v] = ZUST.B[v] = 1;
          continue;
        }
        // as the band left it: waves across its way, a little askew, now deeper, now flatter
        const p = quer ? y : x,
          q2 = quer ? x : y;
        Z.A[v] =
          R.h +
          0.3 * sin(p * 0.235 + q2 * 0.013 + s) * (0.65 + 0.35 * sin(p * 0.031 + 1.3)) +
          0.16 * sin(q2 * 0.02 + s);
        Z.B[v] =
          T + 0.28 * sin(p * 0.219 - q2 * 0.011 + s * 2) * (0.65 + 0.35 * sin(p * 0.027)) + 0.14 * sin(q2 * 0.023);
      }
    }
    const fuss = v => LX[v % nx].art === 's' || LY[(v / nx) | 0].art === 's';
    // the walls hang between two corners at one place: the upper one takes the height of the face's rim
    function kopien(Q, i0, i1, j0, j1) {
      for (let j = max(0, j0 - 2); j <= min(ny - 1, j1 + 2); j++)
        for (let i = max(0, i0 - 2); i <= min(nx - 1, i1 + 2); i++) {
          const a = LX[i].art,
            b = LY[j].art;
          if ((a !== 'w' && b !== 'w') || a === 's' || b === 's') continue;
          Q[j * nx + i] =
            Q[(b === 'w' ? j + (j < ny / 2 ? 1 : -1) : j) * nx + (a === 'w' ? i + (i < nx / 2 ? 1 : -1) : i)];
        }
    }
    kopien(Z.A, 0, nx, 0, ny);
    kopien(Z.B, 0, nx, 0, ny);
    for (let v = 0; v < N; v++)
      if (fuss(v)) {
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
          // (three's frame: z = −y: seen from above a, b, d, c runs counter-clockwise; the cut across every cell points to the board's corner: so a mitre is one line)
          if ((X[i] + X[i + 1]) * (Y[j] + Y[j + 1]) >= 0) {
            idx.set([a, b, d, a, d, c], o);
            idx.set([N + a, N + d, N + b, N + a, N + c, N + d], o + 6);
          } else {
            idx.set([a, b, c, b, d, c], o);
            idx.set([N + a, N + c, N + b, N + b, N + c, N + d], o + 6);
          }
          o += 12;
        }
      for (let v = 0; v < N; v++) {
        uv[v * 2] = uv[(N + v) * 2] = PX[v] / R.l + 0.5;
        uv[v * 2 + 1] = uv[(N + v) * 2 + 1] = PY[v] / R.b + 0.5;
      }
    }
    // the neighbour of a corner along a line on the same skin: never across the double lines of a wall
    const naechste = (A, k, n, step) => (k + step >= 0 && k + step < n && abs(A[k + step] - A[k]) > 1e-6 ? step : 0);
    const FARB = {
      roh: [0.66, 0.6, 0.53],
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
        wand = a === 'w' || a === 's' || b === 'w' || b === 's';
      pos[o] = PX[v] / 1000;
      pos[o + 1] = (seite === 'A' ? Q[v] : T - Q[v]) / 1000;
      pos[o + 2] = -PY[v] / 1000;
      let nxx, nyy, nzz;
      if (wand) {
        nxx = NX[v];
        nyy = NY[v];
        nzz = 0;
      } else {
        // the slope between its neighbours, along the lines of the grid; right on a corner of the board that of the place behind it
        const eck = a === 'i' && b === 'i',
          I = eck ? i + (i < nx / 2 ? 1 : -1) : i,
          J = eck ? j + (j < ny / 2 ? 1 : -1) : j,
          V = J * nx + I,
          i0 = V + naechste(X, I, nx, -1),
          i1 = V + naechste(X, I, nx, 1),
          j0 = V + nx * naechste(Y, J, ny, -1),
          j1 = V + nx * naechste(Y, J, ny, 1),
          ux = PX[i1] - PX[i0],
          uy = PY[i1] - PY[i0],
          uz = Q[i1] - Q[i0],
          vx = PX[j1] - PX[j0],
          vy = PY[j1] - PY[j0],
          vz = Q[j1] - Q[j0];
        nxx = uy * vz - uz * vy;
        nyy = uz * vx - ux * vz;
        nzz = ux * vy - uy * vx;
        if (nzz <= 1e-9) {
          nxx = nyy = 0;
          nzz = 1;
        }
      }
      const l = hypot(nxx, nyy, nzz) || 1;
      nor[o] = nxx / l;
      nor[o + 1] = (seite === 'A' ? nzz : -nzz) / l;
      nor[o + 2] = -nyy / l;
      const st = ZUST[seite][v],
        // (a shade of its own for every patch of a finger's breadth, not for every line: near the edges they lie close)
        r = FBRETT.h01(Math.round(PX[v] / 13), Math.round(PY[v] / 13), 1);
      let f = st === 0 ? FARB.roh : st === 1 ? FARB.plan : FARB.schnitt,
        t = 1;
      if (wand) {
        // the sides: as the saw left them
        f = FARB.schnitt;
        t = 0.88 + 0.14 * r;
      } else if (st === 0) {
        // (fuzzy, dull; the crest of every wave a little lighter than its foot)
        const p = quer ? PY[v] : PX[v];
        t = 0.93 + 0.12 * r + 0.07 * sin(p * (seite === 'A' ? 0.235 : 0.219) + 0.6);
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
        i0 = max(0, suche(X, min(ax, bx) - r - WEIT) - 1),
        i1 = min(nx - 1, suche(X, max(ax, bx) + r + WEIT)),
        j0 = max(0, suche(Y, min(ay, by) - r - WEIT) - 1),
        j1 = min(ny - 1, suche(Y, max(ay, by) + r + WEIT)),
        plan = W.art === 'plan' ? 1 : 2;
      let vol = 0,
        ja0 = 1e9,
        ja1 = -1;
      for (let j = j0; j <= j1; j++) {
        const fj = LY[j].art;
        if (fj === 's' || fj === 'w') continue;
        for (let i = i0; i <= i1; i++) {
          const fi = LX[i].art;
          if (fi === 's' || fi === 'w') continue;
          const v = j * nx + i,
            x = PX[v],
            y = PY[v];
          let t = l2 > 1e-9 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = x - ax - t * dx,
            ey = y - ay - t * dy,
            d2 = ex * ex + ey * ey;
          if (d2 > r * r) continue;
          const z = a[2] + (b[2] - a[2]) * t + W.h(sqrt(d2));
          if (z >= Q[v] - 1e-4) continue;
          vol += (Q[v] - z) * flA[v];
          Q[v] = z;
          U[v] = plan;
          if (j < ja0) ja0 = j;
          if (j > ja1) ja1 = j;
        }
      }
      if (ja1 < 0) return 0;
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
  return { WERK, neu, linien, ecke };
})();
