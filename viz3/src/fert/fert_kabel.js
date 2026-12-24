// ===================== V34: cords and hoses that hang from what one holds in the hand (FKABEL, pure) =====================
// Falko, 24.12.2026, 16:29: his router and his sander have a cord, and the power comes from the generator. A cord falls from the tool onto what lies below it, over the board, over the
// edge of the bench, and hangs down to its socket; a hose is stiffer and goes there in one bow. Both are reckoned anew from where the tool is – nothing swings, nothing trembles, and
// the same moment of the story always looks the same. Frame of the bench: x along it, +y towards the one who stands there, z up, metres.
//   FKABEL.liegt(P, A, a, E, tief, r)      the limp cord: from A (direction a) to E at the bench's edge, over what tief(x, y) says is below      P: Float64Array, three numbers a point
//   FKABEL.muffe(P, A, a, M, L, tief, r)     a hose into a mouth M that opens towards +y (the vacuum behind the bench): one bow to above it, then an elbow; else it hangs over the edge and climbs up again
//   FKABEL.bogen(P, A, a, B, b, L, tief, r)  one bow of length L from A (direction a) to B (b: the direction out of B); tief: null, or what it must not sink into
//   FKABEL.kante([x0, x1, y0, y1, z] …)    what lies below: boxes; past their edges it falls away steeply, so that a line bends over them
//   FKABEL.netz(n, seg, colour)            { pos, nor, col, idx } for n points      .haut(N, P, r)   puts it round the line P; r: number or r(i, n)
//   FKABEL.neben(P, Q, A, d)               a second line along the first, d above it; it begins at A
//   FKABEL.lang(P)                         how long a line is
import { FNETZ } from './fert_netz.js';
export const FKABEL = (() => {
  const { sqrt, max, min, hypot, sin, cos, PI, abs } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    STEIL = 2.4;
  function kante(...K) {
    return (x, y) => {
      let z = 0;
      for (const k of K) {
        const d = hypot(max(k[0] - x, 0, x - k[1]), max(k[2] - y, 0, y - k[3]));
        z = max(z, k[4] - STEIL * d);
      }
      return z;
    };
  }
  const lang = P => {
    let l = 0;
    for (let i = 3; i < P.length; i += 3) l += hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2], P[i + 2] - P[i - 1]);
    return l;
  };
  // the points at even distances along the line they already are
  let T = new Float64Array(0);
  function gleich(P) {
    const n = P.length / 3;
    if (T.length < P.length) T = new Float64Array(P.length);
    T.set(P);
    const L = lang(P);
    let j = 0,
      s = 0,
      d = 0;
    const weit = i => hypot(T[i * 3 + 3] - T[i * 3], T[i * 3 + 4] - T[i * 3 + 1], T[i * 3 + 5] - T[i * 3 + 2]);
    d = weit(0);
    for (let i = 1; i < n - 1; i++) {
      const soll = (L * i) / (n - 1);
      while (j < n - 2 && s + d < soll) {
        s += d;
        d = weit(++j);
      }
      const f = d > 1e-9 ? (soll - s) / d : 0;
      for (let k = 0; k < 3; k++) P[i * 3 + k] = T[j * 3 + k] + (T[j * 3 + 3 + k] - T[j * 3 + k]) * f;
    }
  }
  // a stiff line gives way a little at every point, and rests on what is below it; its two ends keep their direction
  function weich(P, tief, r, runden, k) {
    const n = P.length / 3;
    for (let q = 0; q < runden; q++) {
      for (let i = 2; i < n - 2; i++) {
        const j = i * 3;
        for (let c = 0; c < 3; c++) P[j + c] += k * ((P[j - 3 + c] + P[j + 3 + c]) / 2 - P[j + c]);
      }
      if (tief)
        for (let i = 2; i < n - 1; i++) {
          const j = i * 3;
          P[j + 2] = max(P[j + 2], tief(P[j], P[j + 1]) + r);
        }
    }
  }
  function kubisch(P, A, a, B, b, k, um) {
    const n = P.length / 3;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        u = 1 - t,
        c0 = u * u * u,
        c1 = 3 * u * u * t,
        c2 = 3 * u * t * t,
        c3 = t * t * t;
      for (let c = 0; c < 3; c++) P[i * 3 + c] = (c0 + c1) * A[c] + (c2 + c3) * B[c] + k * (c1 * a[c] + um * c2 * b[c]);
    }
  }
  function bogen(P, A, a, B, b, L, tief, r = 0) {
    // the arms grow until it is so long; when it is too short for the way it goes straight
    const n = P.length / 3,
      lege = soll => {
        let lo = 0.02,
          hi = 3.2;
        for (let i = 0; i < 16; i++) {
          const k = (lo + hi) / 2;
          kubisch(P, A, a, B, b, k, 1);
          if (lang(P) > soll) hi = k;
          else lo = k;
        }
        if (tief) weich(P, tief, r, 10, 0.5);
        gleich(P);
        if (tief) for (let i = 2; i < n - 1; i++) P[i * 3 + 2] = max(P[i * 3 + 2], tief(P[i * 3], P[i * 3 + 1]) + r);
      };
    // (what lies under it lifts it: then the bow has to be that much shorter)
    let soll = L;
    for (let i = 0; i < (tief ? 4 : 1); i++) {
      lege(soll);
      soll += L - lang(P);
    }
    return P;
  }
  const a2 = [0, 0, 0],
    e2 = [0, 0, 0],
    A2 = [0, 0, 0],
    E2 = [0, 0, 0];
  function liegt(P, A, a, E, tief, r) {
    // seen from above: a bow from the tool to the edge; from the side: out of its sleeve, down in an arc, then along what is below
    const n = P.length / 3,
      d = hypot(E[0] - A[0], E[1] - A[1]),
      w = hypot(a[0], a[1]) || 1,
      k = clamp(0.42 * d, 0.05, 0.24);
    a2[0] = a[0] / w;
    a2[1] = a[1] / w;
    e2[1] = 1; // (over the edge at a right angle)
    A2[0] = A[0];
    A2[1] = A[1];
    E2[0] = E[0];
    E2[1] = E[1];
    kubisch(P, A2, a2, E2, e2, k, 0.8);
    gleich(P);
    const auf = a[2] / w,
      hoch = max(0.02, A[2] - tief(A[0], A[1])),
      c = (hoch + auf * 0.2) / 0.04; // on the board after a hand's length
    let s = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      if (i) s += hypot(P[j] - P[j - 3], P[j + 1] - P[j - 2]);
      P[j + 2] = max(A[2] + auf * s - c * s * s, tief(P[j], P[j + 1]) + r);
    }
    P[0] = A[0];
    P[1] = A[1];
    P[2] = A[2];
    P[n * 3 - 1] = E[2];
    weich(P, tief, r, 7, 0.5);
    gleich(P);
    return P;
  }
  function neben(P, Q, A, d) {
    const n = P.length / 3;
    for (let i = 0; i < n; i++) {
      const k = min(1, i / 9),
        g = k * k * (3 - 2 * k);
      for (let c = 0; c < 3; c++) Q[i * 3 + c] = A[c] * (1 - g) + (P[i * 3 + c] + (c === 2 ? d : 0)) * g;
    }
    // (out of its sleeve it first goes on beside the hose, not back through the tool)
    for (let i = 1; i < 9; i++) {
      const g = 1 - i / 9;
      Q[i * 3] += (P[i * 3] - P[0]) * g * 0.9;
      Q[i * 3 + 1] += (P[i * 3 + 1] - P[1]) * g * 0.9;
    }
    return Q;
  }
  // ---------------------------------------------------------------- the skin ----------------------------------------------------------------
  function netz(n, seg, farbe) {
    const nv = n * seg + 2,
      f = FNETZ.lin(farbe),
      N = {
        n,
        seg,
        pos: new Float32Array(nv * 3),
        nor: new Float32Array(nv * 3),
        col: new Float32Array(nv * 3),
        idx: new Uint32Array((n - 1) * seg * 6 + seg * 6),
      };
    for (let i = 0; i < nv; i++) N.col.set(f, i * 3);
    let q = 0;
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < seg; k++) {
        const a = i * seg + k,
          b = i * seg + ((k + 1) % seg);
        N.idx[q++] = a;
        N.idx[q++] = b;
        N.idx[q++] = b + seg;
        N.idx[q++] = a;
        N.idx[q++] = b + seg;
        N.idx[q++] = a + seg;
      }
    for (const [m, i, um] of [
      [nv - 2, 0, 0],
      [nv - 1, n - 1, 1],
    ])
      for (let k = 0; k < seg; k++) {
        const a = i * seg + k,
          b = i * seg + ((k + 1) % seg);
        N.idx[q++] = m;
        N.idx[q++] = um ? a : b;
        N.idx[q++] = um ? b : a;
      }
    return N;
  }
  // into three's axes: x, z, −y
  function haut(N, P, r) {
    const { n, seg, pos, nor } = N;
    let ux = 0,
      uy = 0,
      uz = 0;
    for (let i = 0; i < n; i++) {
      const v = max(0, i - 1) * 3,
        h = min(n - 1, i + 1) * 3;
      let dx = P[h] - P[v],
        dy = P[h + 1] - P[v + 1],
        dz = P[h + 2] - P[v + 2];
      const l = sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      if (!i) {
        // (any direction across the first piece)
        if (abs(dz) < 0.9) uz = 1;
        else ux = 1;
      }
      const s = ux * dx + uy * dy + uz * dz;
      ux -= s * dx;
      uy -= s * dy;
      uz -= s * dz;
      const m = sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= m;
      uy /= m;
      uz /= m;
      const wx = dy * uz - dz * uy,
        wy = dz * ux - dx * uz,
        wz = dx * uy - dy * ux,
        rr = typeof r === 'function' ? r(i, n) : r;
      for (let k = 0; k < seg; k++) {
        const w = (2 * PI * k) / seg,
          c = cos(w),
          e = sin(w),
          nx = c * ux + e * wx,
          ny = c * uy + e * wy,
          nz = c * uz + e * wz,
          j = (i * seg + k) * 3;
        pos[j] = P[i * 3] + rr * nx;
        pos[j + 1] = P[i * 3 + 2] + rr * nz;
        pos[j + 2] = -P[i * 3 + 1] - rr * ny;
        nor[j] = nx;
        nor[j + 1] = nz;
        nor[j + 2] = -ny;
      }
      if (!i || i === n - 1) {
        const j = (n * seg + (i ? 1 : 0)) * 3,
          f = i ? 1 : -1;
        pos[j] = P[i * 3];
        pos[j + 1] = P[i * 3 + 2];
        pos[j + 2] = -P[i * 3 + 1];
        nor[j] = f * dx;
        nor[j + 1] = f * dz;
        nor[j + 2] = -f * dy;
      }
    }
    return N;
  }
  // (V39, from the scenes at the bench; R: the elbow's radius, nk: how many of the points it has)
  function muffe(P, A, a, M, L, tief, r = 0, R = 0.075, nk = 8) {
    const n = P.length / 3;
    bogen(P.subarray(0, 3 * (n - nk)), A, a, [M[0], M[1] + R, M[2] + R], [0, 0, 1], L, tief, r);
    for (let i = 1; i <= nk; i++) {
      const w = ((i / nk) * PI) / 2,
        j = 3 * (n - nk + i - 1);
      P[j] = M[0];
      P[j + 1] = M[1] + R * cos(w);
      P[j + 2] = M[2] + R * (1 - sin(w));
    }
    return P;
  }
  return { kante, liegt, bogen, muffe, neben, netz, haut, lang };
})();
if (typeof window !== 'undefined') window.FKABEL = FKABEL;
