// ===================== natur-aussen: where on a wall there is room for a lamp (GGWANDREIN, pure) =====================
// A wall seen square on, cut into cells of 2.5 cm: how far out its surface stands in each, of which stuff it is, what is in the way. A lamp hangs on bare
// wall – beside a window and its shutters, not before the pane, not on a door leaf, not over another lamp –, a flower box under the window. Is the next bit
// of wall not free, then the next free one, however far along the wall, at last over the window: „geht nicht“ only where a wall has no room at all.
//   GGWANDREIN.neu(u0, u1, z0, z1)     an empty map: u metres along the wall, z above its foot
//   GGWANDREIN.male(K, a, b, c, art, stoff)   a triangle, corners [u, z, how far out (m)]; art 0 what stands there, 2 a door, 3 something that hangs there
//                                      already; stoff: a number for its material – shutters, frames, a ladder are of another one than the wall
//   GGWANDREIN.wand(K, u, weit)        the bare wall round u: { stoff, t: how far out } – the material and the depth most of it has –, or null
//   GGWANDREIN.platz(K, u, z, r, o)    the nearest place for a thing touching the wall with r = [half width, from, to] over its foot:
//                                      [du, dz, how far out the wall stands there], or null; o.unter: rather lower than aside
export const GGWANDREIN = (() => {
  const ZELLE = 0.025,
    LEER = -9,
    TIEF = 0.05, // grooves between boards and logs may lie that much deeper …
    VOR = 0.045; // … battens, waves of sheet metal stand out that much
  function neu(u0, u1, z0, z1) {
    const nu = Math.max(1, Math.ceil((u1 - u0) / ZELLE)),
      nz = Math.max(1, Math.ceil((z1 - z0) / ZELLE)),
      n = nu * nz;
    return {
      u0,
      z0,
      nu,
      nz,
      t: new Float32Array(n).fill(LEER),
      a: new Uint8Array(n),
      m: new Uint16Array(n),
      S: new Map(),
    };
  }
  function male(K, a, b, c, art, stoff = 0) {
    const x = p => (p[0] - K.u0) / ZELLE - 0.5,
      y = p => (p[1] - K.z0) / ZELLE - 0.5,
      ax = x(a),
      ay = y(a),
      bx = x(b),
      by = y(b),
      cx = x(c),
      cy = y(c),
      F = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(F) < 1e-9) return;
    if (K.S.size) K.S.clear();
    const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      i1 = Math.min(K.nu - 1, Math.floor(Math.max(ax, bx, cx))),
      j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      j1 = Math.min(K.nz - 1, Math.floor(Math.max(ay, by, cy)));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const v = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / F,
          w = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / F;
        if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
        const t = a[2] + (b[2] - a[2]) * v + (c[2] - a[2]) * w,
          k = j * K.nu + i;
        if (t > K.t[k]) {
          K.t[k] = t;
          K.a[k] = art;
          K.m[k] = stoff;
        }
      }
  }
  function wand(K, u = null, weit = 1.5) {
    const key = 'w' + (u === null ? '' : Math.round(u * 2));
    if (K.S.has(key)) return K.S.get(key);
    const m = u === null ? 0 : Math.round(u * 2) / 2,
      i0 = u === null ? 0 : Math.max(0, Math.floor((m - weit - K.u0) / ZELLE)),
      i1 = u === null ? K.nu - 1 : Math.min(K.nu - 1, Math.floor((m + weit - K.u0) / ZELLE)),
      M = [],
      H = new Float32Array(84),
      meist = Q => {
        let b = -1;
        for (let k = 0; k < Q.length; k++) if (Q[k] > 0 && (b < 0 || Q[k] > Q[b])) b = k;
        return b;
      };
    const jede = fn => {
      for (let j = 0; j < K.nz; j++)
        for (let k = j * K.nu + i0; k <= j * K.nu + i1; k++) if (!K.a[k] && K.t[k] > -0.4 && K.t[k] < 0.4) fn(k);
    };
    jede(k => (M[K.m[k]] = (M[K.m[k]] || 0) + 1));
    const st = meist(M);
    let w = null;
    if (st >= 0) {
      jede(k => {
        if (K.m[k] !== st) return;
        const b = Math.round(K.t[k] * 100) + 42;
        H[b]++;
        H[b - 1] += 0.5;
        H[b + 1] += 0.5;
      });
      w = { stoff: st, t: (meist(H) - 42) / 100 };
    }
    K.S.set(key, w);
    return w;
  }
  // running sums over the map (so that a place is judged by a few numbers): bare wall of this stuff, wall of any stuff, things of other stuff on it or
  // before it, what is in the way, holes
  function summen(K, w) {
    const key = w.stoff + ':' + w.t;
    let S = K.S.get(key);
    if (S) return S;
    const b = K.nu + 1,
      n = b * (K.nz + 1),
      neuA = () => new Int32Array(n);
    S = { b, gut: neuA(), glatt: neuA(), fremd: neuA(), zu: neuA(), loch: neuA() };
    for (let j = 0; j < K.nz; j++)
      for (let i = 0, g = 0, f = 0, x = 0, z = 0, l = 0; i < K.nu; i++) {
        const k = j * K.nu + i,
          t = K.t[k],
          o = (j + 1) * b + i + 1;
        if (K.a[k]) z++;
        else if (t <= w.t - TIEF) l += t > w.t - 0.3 ? 1 : 0;
        else if (t < w.t + VOR) {
          f++;
          if (K.m[k] === w.stoff) g++;
          else x++;
        } else x++;
        S.gut[o] = S.gut[o - b] + g;
        S.glatt[o] = S.glatt[o - b] + f;
        S.fremd[o] = S.fremd[o - b] + x;
        S.zu[o] = S.zu[o - b] + z;
        S.loch[o] = S.loch[o - b] + l;
      }
    K.S.set(key, S);
    return S;
  }
  const zahl = (S, A, q) =>
    A[(q[3] + 1) * S.b + q[1] + 1] - A[q[2] * S.b + q[1] + 1] - A[(q[3] + 1) * S.b + q[0]] + A[q[2] * S.b + q[0]];
  // the cells a thing covers at (u, z): [first, last, lowest, highest], or null where the map ends
  function feld(K, u, z, r, rand = 0) {
    const e = 1e-6,
      q = [
        Math.floor((u - r[0] - rand - K.u0) / ZELLE + e),
        Math.ceil((u + r[0] + rand - K.u0) / ZELLE - e) - 1,
        Math.floor((z + r[1] - K.z0) / ZELLE + e),
        Math.ceil((z + r[2] - K.z0) / ZELLE - e) - 1,
      ];
    return q[0] < 0 || q[1] >= K.nu || q[2] < 0 || q[3] >= K.nz ? null : q;
  }
  const gross = q => (q[1] - q[0] + 1) * (q[3] - q[2] + 1),
    RAND = [0.01, 0, 0];
  // may it hang on these cells; the ways, the best first: 0 on bare wall with a little air round it; 1 on whatever is even (a batten, the board of a frame);
  // 2 a lamp on a post that stands free, where a roof has no walls
  function passt(K, S, art, q, r) {
    if (zahl(S, S.zu, q)) return false;
    if (art === 0) return !zahl(S, S.fremd, q) && zahl(S, S.gut, q) >= 0.94 * gross(q);
    if (art === 1) return zahl(S, S.glatt, q) >= 0.86 * gross(q);
    if (r[0] > 0.12) return false;
    const m = (q[0] + q[1] + 1) / 2,
      steg = [Math.round(m - 1.6), Math.round(m + 1.6) - 1, q[2], q[3]],
      um = [Math.max(0, q[0] - 11), Math.min(K.nu - 1, q[1] + 11), q[2], q[3]];
    return zahl(S, S.glatt, steg) === gross(steg) && !zahl(S, S.loch, um);
  }
  // all the places of this wall for a thing of this size, once for a map: [u, z, u, z, …]
  function plaetze(K, w, art, r) {
    const key = [w.stoff, w.t, art, ...r].join();
    let P = K.S.get(key);
    if (P) return P;
    P = [];
    const S = summen(K, w),
      n = Math.ceil((2 * (r[0] + RAND[art])) / ZELLE - 1e-6),
      m = Math.ceil((r[2] - r[1]) / ZELLE - 1e-6),
      q = [0, 0, 0, 0];
    if (art < 2 || r[0] <= 0.12)
      for (let j = 2; j + m <= K.nz; j++)
        for (let i = 0; i + n <= K.nu; i++) {
          q[0] = i;
          q[1] = i + n - 1;
          q[2] = j;
          q[3] = j + m - 1;
          if (passt(K, S, art, q, r)) P.push(K.u0 + (i + n / 2) * ZELLE, K.z0 + j * ZELLE - r[1]);
        }
    K.S.set(key, P);
    return P;
  }
  // the outermost of the wall under it: there its back lies
  function vorn(K, u, z, r, t0) {
    const q = feld(K, u, z, r);
    let t = LEER;
    if (q)
      for (let j = q[2]; j <= q[3]; j++)
        for (let i = q[0]; i <= q[1]; i++) {
          const v = K.t[j * K.nu + i];
          if (v < t0 + VOR) t = Math.max(t, v);
        }
    return t > t0 - TIEF ? t : t0;
  }
  function platz(K, u, z, r, o = {}) {
    // the wall round the point first, then what most of the whole wall is
    const W = [wand(K, u), wand(K)].filter((w, i, A) => w && (!i || !A[0] || w.stoff !== A[0].stoff || w.t !== A[0].t)),
      da = (w, art, x, y) => {
        const q = feld(K, x, y, r, RAND[art]);
        return !!q && passt(K, summen(K, w), art, q, r);
      };
    for (const art of [0, 1, 2])
      for (const w of W) {
        // free just where one points: there
        if (art < 2 && z + r[1] >= K.z0 + 0.05 && da(w, art, u, z)) return [0, 0, vorn(K, u, z, r, w.t)];
        const P = plaetze(K, w, art, r),
          S = summen(K, w);
        let best = -1,
          wert = Infinity;
        for (let k = 0; k < P.length; k += 2) {
          const du = Math.abs(P[k] - u),
            dz = P[k + 1] - z;
          // a lamp keeps its height as well as it can and goes rather up than down, not below the hip; a flower box keeps its place along the wall
          let v = o.unter
            ? du * 2.4 + (dz > 0 ? dz * 3 : -dz)
            : du + (dz > 0 ? dz * 2 : -dz * 3 + (dz < -ZELLE && P[k + 1] - K.z0 < 1.1 ? 1.5 : 0));
          if (v >= wert) continue;
          // over a window or a door, not beside it: only when there is nothing else
          if (!o.unter && Math.abs(dz) > 0.08) {
            const q = feld(K, P[k], z, r);
            if (!q || zahl(S, S.gut, q) < 0.5 * gross(q)) v += 2.5;
          }
          if (v < wert) {
            wert = v;
            best = k;
          }
        }
        if (best < 0) continue;
        const x = P[best],
          y = Math.abs(P[best + 1] - z) < ZELLE && da(w, art, x, z) ? z : P[best + 1];
        return [x - u, y - z, vorn(K, x, y, r, w.t)];
      }
    return null;
  }
  return { ZELLE, neu, male, wand, vorn, platz };
})();
