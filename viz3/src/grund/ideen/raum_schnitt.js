// ===================== planer: the cheapest cut through a picture (RAUMSCHNITT, pure) =====================
// Which pixels are the thing and which are not: every pixel has a say of its own, and a border between two neighbours costs the more the more alike they are. The best of all outlines
// is a minimal cut; it is found here the way Boykov and Kolmogorov described it (two trees grow towards each other, 2004), on the 4 neighbours of a grid.
//   RAUMSCHNITT.schneide(W, H, q, w) → Uint8Array, 1 where the thing is
//     q[i] > 0: so much speaks for the thing, < 0: against it      w[2i], w[2i + 1]: what a border between i and its right and its lower neighbour costs
export const RAUMSCHNITT = (() => {
  const FREI = 1e-7,
    WURZEL = 4,
    WAISE = -2;
  function schneide(W, H, q, w) {
    const n = W * H,
      D = [1, W, -1, -W], // arcs: 0 right, 1 down, 2 left, 3 up
      r = new Float32Array(n * 4), // what each arc can still carry
      tr = Float32Array.from(q),
      T = new Int8Array(n), // 1 the thing's tree, 2 the other one
      P = new Int8Array(n).fill(-1), // the arc to the parent
      weg = new Int32Array(n),
      stand = new Int32Array(n),
      gegen = a => (a + 2) & 3,
      geht = (i, a) => (a === 0 ? i % W < W - 1 : a === 2 ? i % W > 0 : a === 1 ? i + W < n : i >= W);
    for (let i = 0; i < n; i++) {
      if (i % W < W - 1) r[i * 4] = r[(i + 1) * 4 + 2] = w[i * 2];
      if (i + W < n) r[i * 4 + 1] = r[(i + W) * 4 + 3] = w[i * 2 + 1];
    }
    // the points whose neighbours are still to be looked at (a ring: each stands in it once at most)
    const Q = new Int32Array(n + 1),
      drin = new Uint8Array(n);
    let qa = 0,
      qe = 0,
      zeit = 0;
    const aktiv = i => {
      if (drin[i]) return;
      drin[i] = 1;
      Q[qe] = i;
      qe = (qe + 1) % Q.length;
    };
    for (let i = 0; i < n; i++)
      if (tr[i]) {
        T[i] = tr[i] > 0 ? 1 : 2;
        P[i] = WURZEL;
        weg[i] = 1;
        aktiv(i);
      }
    const O = []; // those who lost their parent
    for (let cur = -1; ;) {
      let i = cur;
      if (i < 0 || !T[i]) {
        i = -1;
        while (qa !== qe && i < 0) {
          const c = Q[qa];
          qa = (qa + 1) % Q.length;
          drin[c] = 0;
          if (T[c]) i = c;
        }
        if (i < 0) break;
      }
      // ---- a tree grows until it meets the other ----
      let bogen = -1,
        von = -1,
        nach = -1;
      for (let a = 0; a < 4 && bogen < 0; a++) {
        if (!geht(i, a)) continue;
        const j = i + D[a];
        if ((T[i] === 1 ? r[i * 4 + a] : r[j * 4 + gegen(a)]) <= FREI) continue;
        if (!T[j]) {
          T[j] = T[i];
          P[j] = gegen(a);
          stand[j] = stand[i];
          weg[j] = weg[i] + 1;
          aktiv(j);
        } else if (T[j] !== T[i]) [von, nach, bogen] = T[i] === 1 ? [i, j, a] : [j, i, gegen(a)];
        else if (stand[j] <= stand[i] && weg[j] > weg[i]) {
          P[j] = gegen(a);
          stand[j] = stand[i];
          weg[j] = weg[i] + 1;
        }
      }
      zeit++;
      if (bogen < 0) {
        cur = -1;
        continue;
      }
      cur = i;
      // ---- as much as goes along the way between them ----
      let f = r[von * 4 + bogen];
      for (let k = von; ; k += D[P[k]]) {
        if (P[k] === WURZEL) {
          f = Math.min(f, tr[k]);
          break;
        }
        f = Math.min(f, r[(k + D[P[k]]) * 4 + gegen(P[k])]);
      }
      for (let k = nach; ; k += D[P[k]]) {
        if (P[k] === WURZEL) {
          f = Math.min(f, -tr[k]);
          break;
        }
        f = Math.min(f, r[k * 4 + P[k]]);
      }
      const waise = k => {
        P[k] = WAISE;
        O.push(k);
      };
      r[von * 4 + bogen] -= f;
      r[nach * 4 + gegen(bogen)] += f;
      for (let k = von; ;) {
        if (P[k] === WURZEL) {
          tr[k] -= f;
          if (tr[k] <= FREI) waise(k);
          break;
        }
        const p = k + D[P[k]],
          a = gegen(P[k]);
        r[p * 4 + a] -= f;
        r[k * 4 + P[k]] += f;
        if (r[p * 4 + a] <= FREI) waise(k);
        k = p;
      }
      for (let k = nach; ;) {
        if (P[k] === WURZEL) {
          tr[k] += f;
          if (tr[k] >= -FREI) waise(k);
          break;
        }
        const p = k + D[P[k]],
          a = P[k];
        r[k * 4 + a] -= f;
        r[p * 4 + gegen(a)] += f;
        if (r[k * 4 + a] <= FREI) waise(k);
        k = p;
      }
      // ---- the orphans look for a new parent in their own tree ----
      while (O.length) {
        const k = O.pop();
        let best = -1,
          kurz = 1e9;
        for (let a = 0; a < 4; a++) {
          if (!geht(k, a)) continue;
          const j = k + D[a];
          if (T[j] !== T[k] || P[j] < 0) continue;
          if ((T[k] === 1 ? r[j * 4 + gegen(a)] : r[k * 4 + a]) <= FREI) continue;
          let d = 0,
            m = j;
          for (;;) {
            if (stand[m] === zeit) {
              d += weg[m];
              break;
            }
            d++;
            if (P[m] === WURZEL) {
              stand[m] = zeit;
              weg[m] = 1;
              break;
            }
            if (P[m] < 0) {
              d = 1e9;
              break;
            }
            m += D[P[m]];
          }
          if (d >= 1e9) continue;
          if (d < kurz) [best, kurz] = [a, d];
          for (m = j; stand[m] !== zeit; m += D[P[m]]) {
            stand[m] = zeit;
            weg[m] = d--;
          }
        }
        if (best >= 0) {
          P[k] = best;
          stand[k] = zeit;
          weg[k] = kurz + 1;
          continue;
        }
        for (let a = 0; a < 4; a++) {
          if (!geht(k, a)) continue;
          const j = k + D[a];
          if (T[j] !== T[k]) continue;
          if ((T[k] === 1 ? r[j * 4 + gegen(a)] : r[k * 4 + a]) > FREI) aktiv(j);
          if (P[j] >= 0 && P[j] < WURZEL && j + D[P[j]] === k) {
            P[j] = WAISE;
            O.push(j);
          }
        }
        T[k] = 0;
        P[k] = -1;
      }
    }
    return Uint8Array.from(T, v => (v === 1 ? 1 : 0));
  }
  return { schneide };
})();
