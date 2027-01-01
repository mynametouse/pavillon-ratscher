// ===================== entwurf 1: a plot as a grid that lies in the house's own direction (ENTRASTER, pure) =====================
// Falko, 28.12.2026: „… anstatt ein Gesamtkonzept zu entwickeln und daraufhin diverse Gartendesigns zu entwerfen, die zum individuellen Grundstück passen“. A concept
// shares out the whole plot, so everything here works on cells: every cell belongs to something in the end, whatever outline the plot has.
//   ENTRASTER.baue(P, O, V, q)   P the border, O the origin (the garden door), V the unit vector out of the house into the garden, q the width of a cell in metres
//     → R { q, nu, nv, n, U, V, lok(x, y) → [u, v], welt(u, v) → [x, y], ort(k) → [u, v] of a cell's middle, zelle(u, v) → k | −1 }      u to the right, v away from the house
//     R.maske(P)        the cells whose middle lies in the outline P          R.linie(L, b)   the cells within b / 2 of the line L (…, true): its ends are blunt, as those of a way are
//     R.weite(m)        metres from every cell to the nearest cell of m       R.teile(m)      { nr, m2 } the connected pieces of m
//     R.summe(m)        (i0, i1, j0, j1) → how many cells of m lie in that box (a table, so it costs nothing)
//     R.umriss(m, o)    the outlines of m: [{ P: [[x, y, 1?] …], loecher }], corners straight, edges pulled onto o.kanten [[a, b] …] and o.kreise [[x, y, r] …]
import { GBFORM } from '../gbau/gb_form.js';
import { ENTSCHNITT } from './entwurf_schnitt.js';
export const ENTRASTER = (() => {
  const { drin } = GBFORM,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function segD(x, y, a, b) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1);
    return Math.hypot(a[0] + t * ux - x, a[1] + t * uy - y);
  }
  // ---- how far to the next cell of m (weite) ----
  // The engine asks it two thousand times for one shelf of gardens, and half of the questions are the same again: the last ones are kept with their answers.
  const GEMERKT = 12;
  let FRAGEN = { wer: null, L: [] },
    TIEF = new Int32Array(0), // cells down or up to the next one of m in the same column
    KEHR = new Float64Array(0); // 1 / 2k
  const KEINE = 1 << 20;
  // squared distances are whole numbers, so every exact way gives the same answer: first down and up the columns, then along each row the lower envelope of the parabolas
  // (Felzenszwalb, Huttenlocher), only between two cells of m: nothing beyond them can be nearer
  function abstaende(B, nu, nv, q) {
    const n = nu * nv,
      E = new Float32Array(n);
    if (TIEF.length < n) TIEF = new Int32Array(n);
    if (KEHR.length < nu + 2) KEHR = Float64Array.from({ length: nu + 2 }, (_, k) => 1 / (2 * k));
    const G = TIEF,
      v = new Int32Array(nu + 1),
      f = new Float64Array(nu + 1),
      z = new Float64Array(nu + 1);
    for (let k = 0; k < nu; k++) G[k] = B[k] ? 0 : KEINE;
    for (let k = nu; k < n; k++) G[k] = B[k] ? 0 : G[k - nu] + 1;
    for (let k = n - nu - 1; k >= 0; k--) if (G[k] > G[k + nu]) G[k] = G[k + nu] + 1;
    for (let j = 0; j < nv; j++) {
      const r = j * nu;
      for (let a = 0, b; a < nu; a = b) {
        b = a + 1;
        if (!G[r + a]) continue;
        while (b < nu && G[r + b]) b++;
        let k = -1;
        for (let p = a ? a - 1 : 0; p <= b && p < nu; p++) {
          const g = G[r + p];
          if (g >= KEINE) continue;
          const w = g * g + p * p;
          let s = -1e20;
          if (k >= 0) while ((s = (w - f[k]) * KEHR[p - v[k]]) <= z[k]) k--;
          k++;
          v[k] = p;
          f[k] = w;
          z[k] = s;
        }
        if (k < 0) {
          E.fill(Math.min(1e4, 1e6 * q), r + a, r + b);
          continue;
        }
        for (let p = a, l = 0; p < b; p++) {
          while (l < k && z[l + 1] < p) l++;
          const h = p - v[l],
            g = G[r + v[l]];
          E[r + p] = Math.min(1e4, Math.sqrt(h * h + g * g) * q);
        }
      }
    }
    return E;
  }
  function baue(P, O, V, q) {
    const U = [V[1], -V[0]],
      lok = (x, y) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * V[0] + (y - O[1]) * V[1]],
      welt = (u, v) => [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1]],
      Q = P.map(p => lok(p[0], p[1])),
      von = i => (Math.floor(Math.min(...Q.map(p => p[i])) / q) - 1) * q,
      bis = i => (Math.ceil(Math.max(...Q.map(p => p[i])) / q) + 1) * q,
      u0 = von(0),
      v0 = von(1),
      nu = Math.round((bis(0) - u0) / q),
      nv = Math.round((bis(1) - v0) / q),
      n = nu * nv;
    const ort = k => [u0 + ((k % nu) + 0.5) * q, v0 + (((k / nu) | 0) + 0.5) * q],
      zelle = (u, v) => {
        const i = Math.floor((u - u0) / q),
          j = Math.floor((v - v0) / q);
        return i < 0 || j < 0 || i >= nu || j >= nv ? -1 : j * nu + i;
      };
    function maske(P2) {
      const A = P2.map(p => lok(p[0], p[1])),
        m = new Uint8Array(n),
        X = A.map(p => p[0]),
        Y = A.map(p => p[1]),
        i0 = Math.max(0, Math.floor((Math.min(...X) - u0) / q) - 1),
        i1 = Math.min(nu - 1, Math.ceil((Math.max(...X) - u0) / q) + 1),
        j0 = Math.max(0, Math.floor((Math.min(...Y) - v0) / q) - 1),
        j1 = Math.min(nv - 1, Math.ceil((Math.max(...Y) - v0) / q) + 1);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) if (drin(A, u0 + (i + 0.5) * q, v0 + (j + 0.5) * q)) m[j * nu + i] = 1;
      return m;
    }
    function linie(L, b, stumpf) {
      const A = L.map(p => lok(p[0], p[1])),
        m = new Uint8Array(n),
        r = b / 2;
      for (let s = 1; s < A.length; s++) {
        const a = A[s - 1],
          c = A[s],
          i0 = Math.max(0, Math.floor((Math.min(a[0], c[0]) - r - u0) / q)),
          i1 = Math.min(nu - 1, Math.ceil((Math.max(a[0], c[0]) + r - u0) / q)),
          j0 = Math.max(0, Math.floor((Math.min(a[1], c[1]) - r - v0) / q)),
          j1 = Math.min(nv - 1, Math.ceil((Math.max(a[1], c[1]) + r - v0) / q));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const x = u0 + (i + 0.5) * q,
              y = v0 + (j + 0.5) * q;
            if (segD(x, y, a, c) > r) continue;
            if (stumpf) {
              const t = (x - a[0]) * (c[0] - a[0]) + (y - a[1]) * (c[1] - a[1]);
              if ((s === 1 && t < 0) || (s === A.length - 1 && t > (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2)) continue;
            }
            m[j * nu + i] = 1;
          }
      }
      return m;
    }
    function weite(m) {
      const B = new Uint8Array((n + 3) & ~3),
        I = new Int32Array(B.buffer);
      for (let k = 0; k < n; k++) if (m[k]) B[k] = 1;
      if (FRAGEN.wer !== ort) FRAGEN = { wer: ort, L: [] };
      const { L } = FRAGEN;
      for (const e of L) {
        let k = 0;
        while (k < I.length && e.I[k] === I[k]) k++;
        if (k === I.length) return e.E.slice(); // (whoever asks may write into it)
      }
      const E = abstaende(B, nu, nv, q);
      L.unshift({ I, E });
      if (L.length > GEMERKT) L.pop();
      return E.slice();
    }
    function teile(m) {
      const nr = new Int32Array(n).fill(-1),
        m2 = [],
        S = new Int32Array(n);
      for (let k0 = 0; k0 < n; k0++) {
        if (!m[k0] || nr[k0] >= 0) continue;
        let s = 0,
          z = 0;
        S[s++] = k0;
        nr[k0] = m2.length;
        while (s) {
          const k = S[--s],
            i = k % nu;
          z++;
          for (const l of [i ? k - 1 : -1, i < nu - 1 ? k + 1 : -1, k - nu, k + nu])
            if (l >= 0 && l < n && m[l] && nr[l] < 0) {
              nr[l] = nr[k0];
              S[s++] = l;
            }
        }
        m2.push(z * q * q);
      }
      return { nr, m2 };
    }
    function summe(m) {
      const T = new Int32Array((nu + 1) * (nv + 1));
      for (let j = 0; j < nv; j++) {
        let r = 0;
        for (let i = 0; i < nu; i++) {
          r += m[j * nu + i] ? 1 : 0;
          T[(j + 1) * (nu + 1) + i + 1] = T[j * (nu + 1) + i + 1] + r;
        }
      }
      return (i0, i1, j0, j1) => {
        const a = clamp(i0, 0, nu),
          b = clamp(i1, 0, nu),
          c = clamp(j0, 0, nv),
          d = clamp(j1, 0, nv);
        return b <= a || d <= c ? 0 : T[d * (nu + 1) + b] - T[c * (nu + 1) + b] - T[d * (nu + 1) + a] + T[c * (nu + 1) + a]; // prettier-ignore
      };
    }
    // the outlines along the edges of the cells, inside on the left
    function schleifen(m) {
      const da = (i, j) => (i >= 0 && j >= 0 && i < nu && j < nv && m[j * nu + i] ? 1 : 0),
        nach = new Map(),
        key = (i, j) => j * (nu + 1) + i,
        dazu = (a, b) => {
          const L = nach.get(a);
          if (L) L.push(b);
          else nach.set(a, [b]);
        };
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          if (!da(i, j)) continue;
          if (!da(i, j - 1)) dazu(key(i, j), key(i + 1, j));
          if (!da(i + 1, j)) dazu(key(i + 1, j), key(i + 1, j + 1));
          if (!da(i, j + 1)) dazu(key(i + 1, j + 1), key(i, j + 1));
          if (!da(i - 1, j)) dazu(key(i, j + 1), key(i, j));
        }
      const aus = [];
      for (const [a] of nach) {
        while ((nach.get(a) || []).length) {
          const L = [];
          let p = a,
            vor = 0;
          do {
            const N = nach.get(p);
            // (where two cells touch at a corner: turn left, so they stay two outlines)
            const w = N.length > 1 && vor ? N.findIndex(b => drehung(vor, b - p) === 1) : 0,
              b = N.splice(Math.max(0, w), 1)[0];
            L.push([p % (nu + 1), (p / (nu + 1)) | 0]);
            vor = b - p;
            p = b;
          } while (p !== a);
          aus.push(L);
        }
      }
      return aus;
    }
    // 1: b is a left turn after a (both steps on the lattice: ±1 or ±(nu + 1))
    function drehung(a, b) {
      const w = s => (s === 1 ? 0 : s === nu + 1 ? 1 : s === -1 ? 2 : 3);
      return (w(b) - w(a) + 4) % 4;
    }
    function umriss(m, o = {}) {
      const tol = o.tol ?? 1.15 * q,
        K = (o.kanten || []).map(k => [lok(...k[0]), lok(...k[1])]),
        C = (o.kreise || []).map(k => [...lok(k[0], k[1]), k[2]]),
        S = schleifen(m)
          .map(L => L.map(p => [u0 + p[0] * q, v0 + p[1] * q]))
          .map(L => ({ L, a: gerichtet(L) }));
      const fein = L => ENTSCHNITT.einfach(ecken(ziehen(vereinfache(L, tol), K, C, o.fang ?? 1.5 * q), C, o.ecke ?? 27)); // prettier-ignore
      const aussen = S.filter(s => s.a > 0).map(s => ({ P: fein(s.L), roh: s.L, loecher: [] }));
      for (const s of S.filter(t => t.a < 0)) {
        const h = aussen.find(t => drin(t.roh, s.L[0][0] + 1e-3, s.L[0][1] + 1e-3));
        if (h && -s.a > 0.5) h.loecher.push(fein(s.L));
      }
      const inWelt = L => L.map(p => (p[2] ? [...rund(welt(p[0], p[1])), 1] : rund(welt(p[0], p[1]))));
      return aussen
        .filter(t => t.P.length > 2)
        .map(t => ({ P: inWelt(t.P), loecher: t.loecher.filter(h => h.length > 2).map(inWelt) }));
    }
    return { q, nu, nv, n, u0, v0, O, U, V, lok, welt, ort, zelle, maske, linie, weite, teile, summe, umriss };
  }
  const rund = p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  // an outline's area, positive when it runs counter-clockwise (GBFORM.inhalt has no sign)
  const gerichtet = L => L.reduce((s, a, i) => s + a[0] * L[(i + 1) % L.length][1] - L[(i + 1) % L.length][0] * a[1], 0) / 2; // prettier-ignore
  // fewer points (Douglas–Peucker) on a closed line
  function vereinfache(L, tol) {
    if (L.length < 5) return L;
    let a = 0,
      b = 0;
    L.forEach((p, i) => {
      if (p[0] + p[1] < L[a][0] + L[a][1]) a = i;
    });
    L.forEach((p, i) => {
      if (Math.hypot(p[0] - L[a][0], p[1] - L[a][1]) > Math.hypot(L[b][0] - L[a][0], L[b][1] - L[a][1])) b = i;
    });
    const M = [...L.slice(a), ...L.slice(0, a)],
      k = (b - a + L.length) % L.length,
      aus = [];
    const teil = (i, j) => {
      let w = -1,
        d = tol;
      for (let l = i + 1; l < j; l++) {
        const e = segD(M[l][0], M[l][1], M[i], M[j % M.length]);
        if (e > d) {
          d = e;
          w = l;
        }
      }
      if (w < 0) return void aus.push(M[i]);
      teil(i, w);
      teil(w, j);
    };
    teil(0, k);
    teil(k, M.length);
    return aus;
  }
  // the corners onto the lines they stand for: the border, a wall, the edge of a lawn, a circle
  function ziehen(L, K, C, fang) {
    if (!K.length && !C.length) return L;
    const aus = [];
    for (const p of L) {
      const N = K.map(k => ({ k, d: segD(p[0], p[1], k[0], k[1]) }))
        .filter(e => e.d <= fang)
        .sort((a, b) => a.d - b.d);
      let z = null;
      if (N.length) {
        const [a, b] = N[0].k,
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          t = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
        z = [a[0] + t * u[0], a[1] + t * u[1]];
        for (const e of N.slice(1)) {
          const [c, d] = e.k,
            m = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1,
            w = [(d[0] - c[0]) / m, (d[1] - c[1]) / m],
            x = u[0] * w[1] - u[1] * w[0];
          if (Math.abs(x) < 0.17) continue;
          const s = ((c[0] - a[0]) * w[1] - (c[1] - a[1]) * w[0]) / x,
            y = [a[0] + s * u[0], a[1] + s * u[1]];
          if (Math.hypot(y[0] - p[0], y[1] - p[1]) < 2.2 * fang) {
            z = y;
            break;
          }
        }
      } else
        for (const c of C) {
          const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
          if (d > 0.1 && Math.abs(d - c[2]) < fang) {
            z = [c[0] + ((p[0] - c[0]) * c[2]) / d, c[1] + ((p[1] - c[1]) * c[2]) / d];
            break;
          }
        }
      const n = z || p,
        v = aus[aus.length - 1];
      if (!v || Math.hypot(n[0] - v[0], n[1] - v[1]) > 0.12) aus.push(n);
    }
    while (aus.length > 3 && Math.hypot(aus[0][0] - aus[aus.length - 1][0], aus[0][1] - aus[aus.length - 1][1]) < 0.12)
      aus.pop();
    return aus;
  }
  // straight on: gone; a real corner: marked, so no curve runs over it
  function ecken(L, C, grad) {
    let M = L;
    for (let r = 0; r < 2; r++)
      M = M.filter((p, i) => {
        const a = M[(i + M.length - 1) % M.length],
          b = M[(i + 1) % M.length];
        return M.length < 4 || segD(p[0], p[1], a, b) > 0.05;
      });
    return M.map((p, i) => {
      const a = M[(i + M.length - 1) % M.length],
        b = M[(i + 1) % M.length],
        w = Math.abs(((Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0])) * 180) / Math.PI),
        auf = C.some(c => Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - c[2]) < 0.06);
      return Math.min(w, 360 - w) > (auf ? 50 : grad) ? [p[0], p[1], 1] : [p[0], p[1]];
    });
  }
  return { baue, segD, vereinfache, gerichtet };
})();
