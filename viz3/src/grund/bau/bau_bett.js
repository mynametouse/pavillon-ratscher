// ===================== bau3d: the beds of brooks and ponds in a land that somebody else draws (BAUBETT, pure) =====================
// The big program lays its ground as a net of squares (grund/welt/gelaende_rein.js). Where water runs its squares are cut finer and pressed down to the bed, with the picture of the
// ground on them as before; what is drawn and what one stands on stays the same net.
//   BAUBETT.netz(G, paket) → N    G: { weite, schritt, n, pos, uv, ix, hoehe(x, y) }; N: the same with beds, { nor } and { roh(x, y): the land before the brook }; without water: G
//   BAUBETT.nass(paket) → true    there is open water that has a bed       BAUBETT.da(paket) → true   there is any (a basin has walls of its own: its hole is cut out of the net)
//   The water itself, its stones and the sedge on its banks: BAUBODEN.netz(d, { …, hoehe: N.roh, bett: 'fremd' })
import { BAUBODEN } from './bau_boden.js';
import { BAUGITTER } from './bau_boden_gitter.js';
import { GBFORM } from '../../gbau/gb_form.js';
//   BAUBETT.saum(z, q, wl)   the bed of a lake where the net ends and beyond it (z: the land, q: metres from the bank, wl: the water): not as deep, still under water
export const BAUBETT = (() => {
  const { min, max, floor, ceil, hypot } = Math,
    T = 5, // a square into 5 × 5
    TIEF = 1.6; // metres from the bank where a lake is as deep as it gets (BAUBODEN.teichhoehe): farther out nobody needs to know how far
  const wasser = paket => [
    ...(paket.bestand || []).filter(d => d.typ === 'wasser'),
    ...((paket.umgebung && paket.umgebung.wasser) || []),
  ];
  const da = paket => wasser(paket).some(d => d.linie || d.umriss);
  const nass = paket => wasser(paket).some(d => d.linie || (d.umriss && d.art !== 'becken'));

  const saum = (z, q, wl) => min(z, max(BAUBODEN.teichhoehe(z, q, wl), wl - 0.25));

  function netz(G, paket0) {
    if (!da(paket0)) return G;
    const paket = BAUBODEN.ganz({ ...paket0, umgebung: paket0.umgebung || {} });
    const { n, schritt: s, weite, hoehe: roh } = G,
      halb = weite / 2,
      f = s / T,
      nf = n * T, // points of the fine lattice: 0 … nf either way
      { L, T: teiche } = BAUBODEN.laeufe(paket, roh),
      ort = i => -halb + i * f,
      // the nearest water of a lattice point: metres from the middle of the brook, height; QK: the points that have one
      QD = new Float64Array((nf + 1) ** 2).fill(Infinity),
      QZ = new Float64Array((nf + 1) ** 2),
      QK = [],
      setz = (k, q, z) => {
        if (QD[k] === Infinity) QK.push(k);
        QD[k] = q;
        QZ[k] = z;
      },
      jede = (x0, x1, y0, y1, was) => {
        const [i0, i1] = [max(0, ceil((x0 + halb) / f)), min(nf, floor((x1 + halb) / f))],
          [j0, j1] = [max(0, ceil((y0 + halb) / f)), min(nf, floor((y1 + halb) / f))];
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) was(ort(i), ort(j), j * (nf + 1) + i);
      },
      // (towards the edge of the net the bed runs out: beyond it lies the coarse land)
      rand = (x, y) => max(0, min(1, (halb - max(Math.abs(x), Math.abs(y))) / 4));
    for (const Z of L)
      for (let i = 0; i + 1 < Z.length; i++) {
        const a = Z[i],
          b = Z[i + 1],
          dx = b.p[0] - a.p[0],
          dy = b.p[1] - a.p[1],
          l2 = dx * dx + dy * dy || 1e-9,
          r = max(a.b + a.u, b.b + b.u);
        jede(
          min(a.p[0], b.p[0]) - r,
          max(a.p[0], b.p[0]) + r,
          min(a.p[1], b.p[1]) - r,
          max(a.p[1], b.p[1]) + r,
          (x, y, k) => {
            let t = ((x - a.p[0]) * dx + (y - a.p[1]) * dy) / l2;
            // (round at every bend, straight where the piece ends)
            if ((t < 0 && !i) || (t > 1 && i + 2 === Z.length)) return;
            t = max(0, min(1, t));
            const q = hypot(x - a.p[0] - dx * t, y - a.p[1] - dy * t),
              m = (u, v) => u + (v - u) * t;
            if (q >= m(a.b + a.u, b.b + b.u) || QD[k] <= q) return;
            const z = roh(x, y);
            setz(k, q, z + (BAUBODEN.bachhoehe(z, q, m(a.b, b.b), m(a.u, b.u), m(a.wl, b.wl), m(a.tief, b.tief)) - z) * rand(x, y)); // prettier-ignore
          }
        );
      }
    for (const t of teiche) {
      const x = t.P.map(p => p[0]),
        y = t.P.map(p => p[1]),
        R = GBFORM.randVon(t.P);
      jede(min(...x), max(...x), min(...y), max(...y), (x, y, k) => {
        if (!R.drin(x, y)) return;
        const q = R.nah(x, y, TIEF);
        if (q <= 0) return;
        const z = roh(x, y),
          s = saum(z, q, t.wl);
        setz(k, 0, s + (BAUBODEN.teichhoehe(z, q, t.wl) - s) * rand(x, y));
      });
    }
    // the squares that are cut finer: every one with a sunken point in it or on its edge
    const fein = new Map();
    for (const k of QK) {
      const i = k % (nf + 1),
        j = (k - i) / (nf + 1);
      for (const b of [ceil(j / T) - 1, floor(j / T)])
        for (const a of [ceil(i / T) - 1, floor(i / T)])
          if (a >= 0 && b >= 0 && a < n && b < n && !fein.has(b * n + a))
            fein.set(b * n + a, new Float32Array((T + 1) ** 2));
    }
    const m = n + 1,
      eigen = new Int32Array((nf + 1) ** 2), // lattice point → its place in the net (0: none yet)
      mehr = [],
      hoch = (i, j) => {
        const k = j * (nf + 1) + i;
        return QD[k] < Infinity ? QZ[k] : roh(ort(i), ort(j));
      };
    const punkt = (i, j) => {
      if (i % T === 0 && j % T === 0) return (j / T) * m + i / T;
      const k = j * (nf + 1) + i;
      if (!eigen[k]) eigen[k] = m * m + mehr.push([i, j]) - 1;
      return eigen[k];
    };
    // the squares a basin lies in: their triangles without it; its corners are points of their own (in IX −1, −2 … until all others are counted)
    const IX = [],
      eck = [],
      LOCH = new Map(),
      platz = v => min(n - 1, max(0, floor((v + halb) / s))),
      lage = i => {
        const [a, b] = i < m * m ? [(i % m) * T, floor(i / m) * T] : mehr[i - m * m];
        return [ort(a), ort(b), hoch(a, b)];
      };
    for (const D of BAUBODEN.becken(paket)) {
      const [x, y] = [D.map(p => p[0]), D.map(p => p[1])];
      for (let b = platz(min(...y)); b <= platz(max(...y)); b++)
        for (let a = platz(min(...x)); a <= platz(max(...x)); a++)
          LOCH.set(b * n + a, [...(LOCH.get(b * n + a) || []), D]);
    }
    function drei(k, ...E) {
      const L = LOCH.get(k);
      if (!L) return IX.push(...E);
      const [A, B, C] = E.map(lage),
        D = [A, B, C].map(p => p.slice(0, 2)),
        S = L.reduce((R, Q) => R.flatMap(q => BAUGITTER.ohne(q, Q)), [D]);
      if (S.length === 1 && S[0] === D) return IX.push(...E);
      const [ux, uy, vx, vy] = [B[0] - A[0], B[1] - A[1], C[0] - A[0], C[1] - A[1]],
        det = ux * vy - vx * uy;
      for (const q of S) {
        const I = q.map(([x, y]) => {
          const [dx, dy] = [x - A[0], y - A[1]];
          return -eck.push([x, y, A[2] + ((dx * vy - vx * dy) * (B[2] - A[2]) + (ux * dy - dx * uy) * (C[2] - A[2])) / det]); // prettier-ignore
        });
        for (let i = 1; i < I.length - 1; i++) IX.push(I[0], I[i], I[i + 1]);
      }
    }
    // does the bed in a square lie on the square's own two triangles? (the level ground of a lake: cutting it finer would only give the graphics card more to draw)
    const glatt = H => {
      const [c, d, a, b] = [H[0], H[T], H[T * (T + 1)], H[(T + 1) ** 2 - 1]];
      for (let j = 0; j <= T; j++)
        for (let i = 0; i <= T; i++) {
          const z = i >= j ? c + ((d - c) * (i - j) + (b - c) * j) / T : c + ((a - c) * (j - i) + (b - c) * i) / T;
          if (Math.abs(H[j * (T + 1) + i] - z) > 1e-4) return false;
        }
      return true;
    };
    for (let k = 0; k < n * n; k++)
      if (!fein.has(k))
        for (let i = 0; i < 6; i += 3) drei(k, G.ix[k * 6 + i], G.ix[k * 6 + i + 1], G.ix[k * 6 + i + 2]);
    for (const [k, H] of fein) {
      const a0 = (k % n) * T,
        b0 = floor(k / n) * T;
      for (let j = 0; j <= T; j++) for (let i = 0; i <= T; i++) H[j * (T + 1) + i] = hoch(a0 + i, b0 + j);
      if (glatt(H)) {
        for (let i = 0; i < 6; i += 3) drei(k, G.ix[k * 6 + i], G.ix[k * 6 + i + 1], G.ix[k * 6 + i + 2]);
        continue;
      }
      for (let j = 0; j < T; j++)
        for (let i = 0; i < T; i++) {
          const [c, d, a, b] = [punkt(a0 + i, b0 + j), punkt(a0 + i + 1, b0 + j), punkt(a0 + i, b0 + j + 1), punkt(a0 + i + 1, b0 + j + 1)]; // prettier-ignore
          drei(k, c, d, b);
          drei(k, c, b, a);
        }
    }
    const M = m * m + mehr.length,
      N = M + eck.length,
      pos = new Float32Array(N * 3),
      uv = new Float32Array(N * 2),
      nor = new Float32Array(N * 3);
    pos.set(G.pos);
    uv.set(G.uv);
    for (const k of QK) {
      const i = k % (nf + 1),
        j = (k - i) / (nf + 1);
      if (i % T === 0 && j % T === 0) pos[((j / T) * m + i / T) * 3 + 2] = QZ[k];
    }
    mehr.forEach(([i, j], k) => {
      pos.set([ort(i), ort(j), hoch(i, j)], (m * m + k) * 3);
      uv.set([i / nf, j / nf], (m * m + k) * 2);
    });
    eck.forEach(([x, y, z], k) => {
      pos.set([x, y, z], (M + k) * 3);
      uv.set([(x + halb) / weite, (y + halb) / weite], (M + k) * 2);
    });
    // the normals: of the slope there, taken from the net itself (a square's width on the land, a hand's breadth in the bed)
    const hoehe = (x, y) => {
      if (!(x >= -halb && x <= halb && y >= -halb && y <= halb)) return roh(x, y);
      const a = min(n - 1, floor((x + halb) / s)),
        b = min(n - 1, floor((y + halb) / s)),
        H = fein.get(b * n + a);
      if (!H) return roh(x, y);
      const u = (x + halb - a * s) / f,
        v = (y + halb - b * s) / f,
        k = max(0, min(T - 1, floor(u))),
        j = max(0, min(T - 1, floor(v))),
        fu = u - k,
        fv = v - j,
        i = j * (T + 1) + k,
        c = H[i],
        e = H[i + T + 2];
      return fu >= fv
        ? c + (H[i + 1] - c) * (fu - fv) + (e - c) * fv
        : c + (H[i + T + 1] - c) * (fv - fu) + (e - c) * fu;
    };
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3],
        y = pos[i * 3 + 1],
        a = min(n - 1, max(0, floor((x + halb) / s))),
        b = min(n - 1, max(0, floor((y + halb) / s))),
        e = fein.has(b * n + a) ? f : s,
        h = Math.abs(hoehe(x, y) - roh(x, y)) > 1e-3 ? hoehe : e === f ? hoehe : roh,
        zx = (h(x + e, y) - h(x - e, y)) / (2 * e),
        zy = (h(x, y + e) - h(x, y - e)) / (2 * e),
        l = hypot(zx, zy, 1);
      nor.set([-zx / l, -zy / l, 1 / l], i * 3);
    }
    return { ...G, pos, uv, nor, ix: Uint32Array.from(IX, i => (i < 0 ? M - 1 - i : i)), hoehe, roh };
  }
  return { netz, nass, da, saum };
})();
