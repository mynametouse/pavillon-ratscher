// ===================== echt-bauen baukasten 2: does it hold? – a free building worked out roughly (GBFREISTATIK, pure) =====================
// „Physik streng“ (Falko, 22.12.2026): every part must have a way down to the ground, nothing may break, sag, tip, buckle or wobble. This is
// a rough calculation with the usual rules of thumb of timber construction – „überschlägig gerechnet, ersetzt keinen Statiker“.
//   pruefe(L, { boden, nutz }) → { stufe: 0 holds | 1 just about | 2 does not hold, teile: Map id → { stufe, last (0…, 1 = all it can take),
//        L: [{ k, stufe, text, hilft, rechnung: [lines] }] }, gesamt: [the same for the whole], fakten, ms }
// How it is worked out:
//   1. who touches whom (gb_frei.js kontakte), what has a way to the ground.
//   2. areas (decks, sheets, roofs, glass, boards lying flat) hand their loads to what they lie on, strip by strip, by the lever rule; what
//      hangs in a rope or leans (stairs, ladder, hanging walkway) hands over its share – formulas a carpenter uses, each written out.
//   3. posts, beams, braces, poles, footings, stones and taut ropes are one frame in space (straight bars, screwed joints that give a little,
//      soil that gives a little): stiffness method, a few hundred unknowns. A frame without a brace is not „impossible“ in it – it leans as
//      far as it would in reality, and that is what is measured: it wobbles.
//   4. from the forces: bending with normal force and buckling (C24, outdoors), sag l/300, sway under wind and people, lifting and tipping
//      footings, pressure on the soil, ropes, glass over head.
// Units: kN, m, kN/m². Loads: own weight, 2,0 kN/m² on what one walks on (or one person in the middle of a board), snow 0,97 kN/m², wind
// zone 1 (0,5 kN/m²), a twentieth of the people's weight sideways.
import { GBFREI as F } from './gb_frei.js';
export const GBFREISTATIK = (() => {
  const { add, sub, mul, dot, cross, len, eins, klemm } = F.v,
    { ARTEN } = F,
    de = F.de;
  const W = {
    E: 11e6, // C24 along the grain, mean …
    E05: 7.4e6, // … and the low value buckling asks for
    G: 0.69e6,
    fm: 24e3,
    fc: 21e3,
    ft: 14e3,
    fv: 4e3,
    gM: 1.3,
    gG: 1.35,
    gQ: 1.5,
    kmod: { Q: 0.65, S: 0.7, W: 0.8 }, // outdoors in the wet
    nutz: 2,
    person: 1,
    schnee: 0.97,
    wind: 0.5,
    seit: 0.05, // people swaying: a twentieth of their weight sideways
    sog: 0.45, // storm lifting an open roof
    erdreich: 150, // pressure the soil takes without a report
    bett: 40e3, // how the soil gives: kN/m³
    durch: 300,
    schwank: 100, // sideways: a hundredth of the height
  };
  // load cases: own weight, people, snow, wind + sway along x and y, storm from below, people only where the building sticks out
  const FALL = ['G', 'Q', 'S', 'X', 'Y', 'U', 'R'],
    NF = FALL.length,
    [iG, iQ, iS, iX, iY, iU, iR] = [0, 1, 2, 3, 4, 5, 6];
  const vec = () => new Float64Array(NF * 3);
  // ---------------------------------------------------------------- the solver ----------------------------------------------------------------
  // symmetric, positive: Cholesky on the skyline; A: Map 'a' → Map b → 6×6 block (b ≤ a after ordering). Returns the displacement vectors.
  function loese(n, B, lasten) {
    // an order that keeps the neighbours close (reverse Cuthill–McKee)
    const nb = Array.from({ length: n }, () => new Set());
    for (const [a, M] of B)
      for (const b of M.keys())
        if (a !== b) {
          nb[a].add(b);
          nb[b].add(a);
        }
    const ord = [],
      da = new Uint8Array(n),
      grad = i => nb[i].size;
    const rand = s => {
      // a node at the rim of its piece: twice as far as one gets
      let e = s;
      for (let k = 0; k < 2; k++) {
        const D = new Map([[e, 0]]),
          Q = [e];
        for (let i = 0; i < Q.length; i++)
          for (const j of nb[Q[i]])
            if (!D.has(j)) {
              D.set(j, D.get(Q[i]) + 1);
              Q.push(j);
            }
        e = Q[Q.length - 1];
      }
      return e;
    };
    for (let s = 0; s < n; s++) {
      if (da[s]) continue;
      const Q = [rand(s)];
      da[Q[0]] = 1;
      for (let i = 0; i < Q.length; i++) {
        ord.push(Q[i]);
        const N = [...nb[Q[i]]].filter(j => !da[j]).sort((a, b) => grad(a) - grad(b));
        for (const j of N) {
          da[j] = 1;
          Q.push(j);
        }
      }
    }
    ord.reverse();
    const pos = new Int32Array(n);
    ord.forEach((o, i) => (pos[o] = i));
    const N = 6 * n,
      erst = new Int32Array(N);
    for (let i = 0; i < n; i++) {
      let m = i;
      for (const j of nb[ord[i]]) m = Math.min(m, pos[j]);
      for (let k = 0; k < 6; k++) erst[6 * i + k] = 6 * m;
    }
    const off = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) off[i + 1] = off[i] + (i - erst[i] + 1);
    const S = new Float64Array(off[N]),
      at = (i, j) => off[i] + (j - erst[i]);
    for (const [a, M] of B)
      for (const [b, K] of M) {
        const pa = pos[a],
          pb = pos[b];
        for (let r = 0; r < 6; r++)
          for (let c = 0; c < 6; c++) {
            const i = 6 * pa + r,
              j = 6 * pb + c;
            if (a === b) {
              if (j <= i) S[at(i, j)] += K[r * 6 + c];
            } else if (j < i) S[at(i, j)] += K[r * 6 + c];
            else S[at(j, i)] += K[r * 6 + c];
          }
      }
    let locker = 0;
    for (let i = 0; i < N; i++) {
      const fi = erst[i],
        oi = off[i] - fi;
      for (let j = fi; j < i; j++) {
        const fj = erst[j],
          oj = off[j] - fj;
        let s = S[oi + j];
        for (let k = fi > fj ? fi : fj; k < j; k++) s -= S[oi + k] * S[oj + k];
        S[oi + j] = s / S[oj + j];
      }
      let d = S[oi + i];
      for (let k = fi; k < i; k++) d -= S[oi + k] * S[oi + k];
      if (!(d > 1e-9)) {
        d = 1e12;
        locker++;
      }
      S[oi + i] = Math.sqrt(d);
    }
    const X = lasten.map(f => {
      const y = new Float64Array(N);
      for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) y[6 * i + k] = f[6 * ord[i] + k];
      for (let i = 0; i < N; i++) {
        const oi = off[i] - erst[i];
        let s = y[i];
        for (let k = erst[i]; k < i; k++) s -= S[oi + k] * y[k];
        y[i] = s / S[oi + i];
      }
      for (let i = N - 1; i >= 0; i--) {
        const oi = off[i] - erst[i];
        y[i] /= S[oi + i];
        const v = y[i];
        for (let k = erst[i]; k < i; k++) y[k] -= S[oi + k] * v;
      }
      const u = new Float64Array(N);
      for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) u[6 * ord[i] + k] = y[6 * i + k];
      return u;
    });
    return { X, locker, N };
  }
  // ---------------------------------------------------------------- the frame in space ----------------------------------------------------------------
  function fachwerk() {
    const KN = [], // nodes { i: part, t, p: [x, y, z] }
      EL = [], // bar elements { a, b, L, R: [u, v, w], EA, GJ, Ev, Ew, q: loads per metre per case (local) }
      FE = [], // springs { a, ra, b (−1: the ground), rb, k: [[n, k] ×3], kr: [[n, k] ×3], was }
      LA = []; // loads { a, r, F: Float64Array(NF·3) }
    const B = new Map(),
      block = (a, b) => {
        if (a < b) [a, b] = [b, a];
        if (!B.has(a)) B.set(a, new Map());
        const M = B.get(a);
        if (!M.has(b)) M.set(b, new Float64Array(36));
        return M.get(b);
      };
    // a dense matrix over the degrees of freedom of the nodes N (6 each) into the blocks
    function hinein(N, K) {
      const m = 6 * N.length;
      for (let i = 0; i < N.length; i++)
        for (let j = 0; j <= i; j++) {
          const M = block(N[i], N[j]),
            tausch = N[i] < N[j];
          for (let r = 0; r < 6; r++)
            for (let c = 0; c < 6; c++) {
              const v = K[(6 * i + r) * m + 6 * j + c];
              if (N[i] === N[j]) {
                M[r * 6 + c] += v;
                if (i !== j) M[c * 6 + r] += v;
              } else if (tausch) M[c * 6 + r] += v;
              else M[r * 6 + c] += v;
            }
        }
    }
    const knoten = (i, t, p) => KN.push({ i, t, p }) - 1;
    function stab(a, b, R, Q) {
      const L = len(sub(KN[b].p, KN[a].p));
      EL.push(Object.assign({ a, b, L, R }, Q));
      const e = EL[EL.length - 1],
        k = new Float64Array(144),
        put = (i, j, v) => {
          k[i * 12 + j] += v;
          if (i !== j) k[j * 12 + i] += v;
        };
      put(0, 0, e.EA / L);
      put(6, 6, e.EA / L);
      put(6, 0, -e.EA / L);
      put(3, 3, e.GJ / L);
      put(9, 9, e.GJ / L);
      put(9, 3, -e.GJ / L);
      const bieg = (EI, d1, r1, d2, r2, s) => {
        const c = EI / (L * L * L);
        put(d1, d1, 12 * c);
        put(d2, d2, 12 * c);
        put(d2, d1, -12 * c);
        put(r1, d1, s * 6 * L * c);
        put(r2, d1, s * 6 * L * c);
        put(d2, r1, -s * 6 * L * c);
        put(d2, r2, -s * 6 * L * c);
        put(r1, r1, 4 * L * L * c);
        put(r2, r2, 4 * L * L * c);
        put(r2, r1, 2 * L * L * c);
      };
      bieg(e.Ew, 1, 5, 7, 11, 1); // across: v with the turn about w
      bieg(e.Ev, 2, 4, 8, 10, -1); // up: w with the turn about v
      e.k = k;
      // turned into the building's axes, 3 × 3 block by block: K = Rᵀ k R
      const K = new Float64Array(144),
        H = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let g = 0; g < 4; g++)
        for (let q = 0; q < 4; q++) {
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 3; c++) {
              let v = 0;
              for (let m = 0; m < 3; m++) v += k[(3 * g + r) * 12 + 3 * q + m] * R[m][c];
              H[3 * r + c] = v;
            }
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 3; c++)
              K[(3 * g + r) * 12 + 3 * q + c] = R[0][r] * H[c] + R[1][r] * H[3 + c] + R[2][r] * H[6 + c];
        }
      hinein([a, b], K);
      return e;
    }
    // a spring between a point at node a (offset ra) and one at node b (offset rb; b < 0: the ground)
    function feder(a, ra, b, rb, k, kr, was) {
      const e = { a, ra, b, rb, k, kr, was };
      FE.push(e);
      const n = b < 0 ? 1 : 2,
        m = 6 * n,
        K = new Float64Array(m * m);
      const zeile = (d, r, s) => {
        // the row that gives s·(u + θ × r)·d for one node
        const x = cross(r, d);
        return [s * d[0], s * d[1], s * d[2], s * x[0], s * x[1], s * x[2]];
      };
      const dazu = (row, w) => {
        for (let i = 0; i < m; i++) if (row[i]) for (let j = 0; j < m; j++) K[i * m + j] += w * row[i] * row[j];
      };
      for (const [d, w] of k) dazu(b < 0 ? zeile(d, ra, 1) : [...zeile(d, ra, -1), ...zeile(d, rb, 1)], w);
      for (const [d, w] of kr)
        dazu(b < 0 ? [0, 0, 0, ...d] : [0, 0, 0, -d[0], -d[1], -d[2], 0, 0, 0, d[0], d[1], d[2]], w);
      hinein(b < 0 ? [a] : [a, b], K);
      return e;
    }
    function rechne() {
      const n = KN.length,
        f = FALL.map(() => new Float64Array(6 * n));
      for (const l of LA)
        for (let c = 0; c < NF; c++) {
          const P = [l.F[3 * c], l.F[3 * c + 1], l.F[3 * c + 2]];
          if (!P[0] && !P[1] && !P[2]) continue;
          const M = cross(l.r, P);
          for (let k = 0; k < 3; k++) {
            f[c][6 * l.a + k] += P[k];
            f[c][6 * l.a + 3 + k] += M[k];
          }
        }
      // loads along the bars: what they do to the ends, bar held fast (local); l: the loads along u, v, w per case, g: the end forces
      for (const e of EL) {
        const L = e.L,
          l = (e.l = new Float64Array(NF * 3)),
          g = (e.g = new Float64Array(NF * 12));
        for (let c = 0; c < NF; c++) {
          const q0 = e.q[3 * c],
            q1 = e.q[3 * c + 1],
            q2 = e.q[3 * c + 2];
          if (!q0 && !q1 && !q2) continue;
          const o = 12 * c;
          for (let k = 0; k < 3; k++) l[3 * c + k] = e.R[k][0] * q0 + e.R[k][1] * q1 + e.R[k][2] * q2;
          const l0 = (l[3 * c] * L) / 2,
            l1 = (l[3 * c + 1] * L) / 2,
            l2 = (l[3 * c + 2] * L) / 2;
          g[o] = g[o + 6] = l0;
          g[o + 1] = g[o + 7] = l1;
          g[o + 2] = g[o + 8] = l2;
          g[o + 5] = (l1 * L) / 6;
          g[o + 11] = -g[o + 5];
          g[o + 4] = (-l2 * L) / 6;
          g[o + 10] = -g[o + 4];
          for (let b = 0; b < 4; b++) {
            const no = 6 * (b < 2 ? e.a : e.b) + (b % 2) * 3;
            for (let k = 0; k < 3; k++)
              f[c][no + k] += e.R[0][k] * g[o + 3 * b] + e.R[1][k] * g[o + 3 * b + 1] + e.R[2][k] * g[o + 3 * b + 2];
          }
        }
      }
      const S = loese(n, B, f);
      // the displacements (d) and forces (p) at the ends of every bar (local), and the force and moment of every spring on its side a
      for (const e of EL) {
        const d = (e.d = new Float64Array(NF * 12)),
          p = (e.p = new Float64Array(NF * 12));
        for (let c = 0; c < NF; c++) {
          const u = S.X[c],
            o = 12 * c;
          for (let b = 0; b < 4; b++) {
            const no = 6 * (b < 2 ? e.a : e.b) + (b % 2) * 3;
            for (let k = 0; k < 3; k++)
              d[o + 3 * b + k] = e.R[k][0] * u[no] + e.R[k][1] * u[no + 1] + e.R[k][2] * u[no + 2];
          }
          for (let i = 0; i < 12; i++) {
            let v = -e.g[o + i];
            for (let m = 0; m < 12; m++) v += e.k[i * 12 + m] * d[o + m];
            p[o + i] = v;
          }
        }
      }
      for (const e of FE) {
        e.P = new Float64Array(NF * 3);
        e.M = new Float64Array(NF * 3);
        for (let c = 0; c < NF; c++) {
          const u = S.X[c],
            an = (no, r) => {
              const w = [u[6 * no + 3], u[6 * no + 4], u[6 * no + 5]],
                x = cross(w, r);
              return [u[6 * no] + x[0], u[6 * no + 1] + x[1], u[6 * no + 2] + x[2], w[0], w[1], w[2]];
            },
            ua = an(e.a, e.ra),
            ub = e.b < 0 ? null : an(e.b, e.rb),
            d = ua.map((v, i) => (ub ? ub[i] : 0) - v);
          for (const [n, k] of e.k) {
            const v = k * (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]);
            for (let z = 0; z < 3; z++) e.P[3 * c + z] += n[z] * v;
          }
          for (const [n, k] of e.kr) {
            const v = k * (n[0] * d[3] + n[1] * d[4] + n[2] * d[5]);
            for (let z = 0; z < 3; z++) e.M[3 * c + z] += n[z] * v;
          }
        }
      }
      return S;
    }
    return { KN, EL, FE, LA, knoten, stab, feder, rechne };
  }
  // ---------------------------------------------------------------- sections ----------------------------------------------------------------
  function schnitt(p) {
    const b = p.q[0] / 100,
      h = p.q[1] / 100,
      A = ARTEN[p.k];
    if (A.form === 'block') {
      const E = 2e7;
      return {
        A: b * h,
        Wv: 1,
        Ww: 1,
        EA: E * b * h,
        Ev: (E * b * h ** 3) / 12,
        Ew: (E * h * b ** 3) / 12,
        GJ: E * 0.05 * b * h,
        fest: true,
      };
    }
    if (p.k === 'seil') {
      const Am = (Math.PI / 4) * b * b * 0.5,
        E = p.v === 'tau' ? 1.5e6 : 1e8;
      return { A: Am, Wv: 1, Ww: 1, EA: E * Am, Ev: 0.02, Ew: 0.02, GJ: 0.02, seil: true };
    }
    if (A.rund) {
      const I = (Math.PI / 64) * b ** 4,
        Wd = (Math.PI / 32) * b ** 3,
        Ar = (Math.PI / 4) * b * b;
      return { A: Ar, Wv: Wd, Ww: Wd, EA: W.E * Ar, Ev: W.E * I, Ew: W.E * I, GJ: W.G * 2 * I, tr: b / 4 };
    }
    const Iv = (b * h ** 3) / 12,
      Iw = (h * b ** 3) / 12,
      s = Math.min(b, h),
      l = Math.max(b, h);
    return {
      A: b * h,
      Wv: (b * h * h) / 6,
      Ww: (h * b * b) / 6,
      EA: W.E * b * h,
      Ev: W.E * Iv,
      Ew: W.E * Iw,
      GJ: W.G * l * s ** 3 * (1 / 3 - 0.21 * (s / l)),
      tr: s / Math.sqrt(12), // the radius of gyration, its weak way
    };
  }
  // buckling: the factor kc after EN 1995-1-1 (6.25 ff.) for a length sk and a radius of gyration i
  function knickzahl(sk, i) {
    const lr = (sk / i / Math.PI) * Math.sqrt(W.fc / W.E05);
    if (lr <= 0.3) return 1;
    const k = 0.5 * (1 + 0.2 * (lr - 0.3) + lr * lr);
    return 1 / (k + Math.sqrt(k * k - lr * lr));
  }
  // what a rope may pull in use (kN): a steel rope 6 × 19 (0,33 · d² · 1770 N) with clamps (80 %), five times safe; a tau (0,135 d² kN) with
  // splices, seven times safe
  const seilZul = (d, v) => (v === 'tau' ? (0.135 * d * d * 0.7) / 7 : (0.33 * d * d * 1.77 * 0.8) / 5);
  // the smallest section of the kind that is stronger in bending / stiffer by the factors
  function groesser(p, fW, fI) {
    const S0 = schnitt(p);
    for (const q of ARTEN[p.k].Q || []) {
      if (q[0] * q[1] <= p.q[0] * p.q[1]) continue;
      const S = schnitt(Object.assign({}, p, { q }));
      if (S.Wv / S0.Wv >= fW && S.Ev / S0.Ev >= fI && S.Ww / S0.Ww >= Math.min(1, fW)) return q;
    }
    return null;
  }
  // … and strong enough for these very forces (best: the worst place of the bar)
  function stark(p, best) {
    for (const q of ARTEN[p.k].Q || []) {
      if (q[0] * q[1] <= p.q[0] * p.q[1]) continue;
      const s = schnitt(Object.assign({}, p, { q })),
        kc = knickzahl(best.sk, s.tr),
        u =
          Math.max(
            Math.abs(best.mv) / s.Wv + (0.7 * Math.abs(best.mw)) / s.Ww,
            (0.7 * Math.abs(best.mv)) / s.Wv + Math.abs(best.mw) / s.Ww
          ) /
            best.fm +
          (best.N < 0 ? -best.N / s.A / (kc * best.fc) : best.N / s.A / best.ft);
      if (u < 0.96) return q;
    }
    return null;
  }
  // ---------------------------------------------------------------- hull of the feet ----------------------------------------------------------------
  function huellkurve(P) {
    const L = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (L.length < 3) return L;
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
      half = Q => {
        const H = [];
        for (const p of Q) {
          while (H.length > 1 && x(H[H.length - 2], H[H.length - 1], p) <= 1e-9) H.pop();
          H.push(p);
        }
        H.pop();
        return H;
      };
    return [...half(L), ...half(L.slice().reverse())];
  }
  // how far a point lies inside (+) or outside (−) a hull
  function innen(H, x, y) {
    if (H.length < 3) return -1;
    let d = 1e9;
    for (let i = 0; i < H.length; i++) {
      const a = H[i],
        b = H[(i + 1) % H.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      d = Math.min(d, ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l);
    }
    return d;
  }
  // ---------------------------------------------------------------- the check ----------------------------------------------------------------
  const KN_KG = 0.00981;
  const nameVon = p => ARTEN[p.k].name,
    dieser = p => ({ der: 'Dieser ', die: 'Diese ', das: 'Dieses ' })[ARTEN[p.k].der] + nameVon(p);
  function pruefe(L0, opt = {}) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0,
      L = L0,
      grund = opt.boden || null,
      nutz = Number.isFinite(opt.nutz) ? opt.nutz : W.nutz,
      by = new Map(L.map(p => [p.i, p])),
      K = F.kontakte(L, grund ? { boden: grund } : {}),
      ok = F.getragen(L, K),
      E = new Map(L.map(p => [p.i, { stufe: 0, last: 0, L: [] }])),
      gesamt = [],
      melde = (i, k, stufe, text, hilft, rechnung, last, mehr) => {
        const e = i ? E.get(i) : null,
          m = Object.assign(
            { k, stufe, text, hilft: hilft || '', rechnung: rechnung || [] },
            i ? { i } : {},
            mehr || {}
          );
        if (!e) return void gesamt.push(m);
        e.L.push(m);
        e.stufe = Math.max(e.stufe, stufe);
        if (Number.isFinite(last)) e.last = Math.max(e.last, last);
      };
    const boden = (x, y) => (grund ? grund(x, y) : 0);
    // ---- 1. a way to the ground ----
    for (const p of L)
      if (!ok.has(p.i)) {
        const n = K.an.get(p.i).length;
        melde(
          p.i,
          'luft',
          2,
          n
            ? `${dieser(p)} hängt nur an Teilen, die selbst keinen Halt haben.`
            : `${dieser(p)} hängt in der Luft: nichts trägt ${ARTEN[p.k].der === 'die' ? 'sie' : ARTEN[p.k].der === 'das' ? 'es' : 'ihn'}.`,
          'Auf ein anderes Teil legen oder Pfosten mit Fundament darunterstellen.',
          ['Jedes Teil braucht einen Weg nach unten: Brett – Balken – Pfosten – Fundament – Erde.'],
          2
        );
      }
    const T = L.filter(p => ok.has(p.i));
    // ---- roles ----
    const R = new Map(L.map(p => [p.i, F.rahmen(p)])),
      S = new Map(T.map(p => [p.i, schnitt(p)])),
      kg = new Map(L.map(p => [p.i, F.kg(p)])),
      kont = i => (K.an.get(i) || []).filter(e => ok.has(e.p) && ok.has(e.q));
    const rolle = new Map();
    for (const p of T) {
      const A = ARTEN[p.k],
        r = R.get(p.i);
      let ro = A.form === 'flaeche' ? 'flaeche' : A.form === 'stab' || A.form === 'block' ? 'stab' : 'last';
      if (p.k === 'seil' && p.s <= 0.001) ro = 'stab';
      if (p.k === 'erde' || p.k === 'wasser') ro = 'last';
      // a single board lying flat with something below and no timber standing on it: worked out like a deck of one board
      if (p.k === 'brett' && Math.abs(r.w[2]) > 0.94 && Math.abs(r.u[2]) < 0.2) {
        const C = kont(p.i),
          unter = C.filter(e => F.weg(e, p.i)[2] < -0.7).length,
          auf = C.some(e => F.weg(e, p.i)[2] > 0.7 && ARTEN[by.get(F.andere(e, p.i)).k].form !== 'bau');
        if (unter > 1 && !auf) ro = 'flaeche';
      }
      rolle.set(p.i, ro);
    }
    // ---- the feet and the middle of the weight ----
    const fuesse = [];
    let kgAlle = 0,
      sx = 0,
      sy = 0;
    for (const p of T) {
      const z = K.boden.get(p.i);
      if (z) {
        const b = F.aabb(F.kaesten(p)[z.x]),
          r = R.get(p.i),
          auf = Math.abs(r.u[2]) > 0.3;
        // (a bar standing or leaning: its foot, a block: its four corners)
        if (ARTEN[p.k].form === 'stab' && auf) {
          const q = p.a[2] < p.b[2] ? p.a : p.b,
            h = p.q[0] / 200;
          fuesse.push([q[0] - h, q[1] - h], [q[0] + h, q[1] - h], [q[0] + h, q[1] + h], [q[0] - h, q[1] + h]);
        } else if (p.k !== 'treppe' && p.k !== 'leiter')
          fuesse.push([b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]);
      }
      const c = F.kaesten(p)[0].c,
        k = kg.get(p.i);
      kgAlle += k;
      sx += (['seil', 'haengesteg', 'treppe', 'leiter'].includes(p.k) ? (p.a[0] + p.b[0]) / 2 : c[0]) * k;
      sy += (['seil', 'haengesteg', 'treppe', 'leiter'].includes(p.k) ? (p.a[1] + p.b[1]) / 2 : c[1]) * k;
    }
    const HK = huellkurve(fuesse),
      schwer = kgAlle ? [sx / kgAlle, sy / kgAlle] : [0, 0];
    // ---- 2. loads: what lies on what ----
    const lasten = new Map(T.map(p => [p.i, []])), // bars: [{ t, r, F }]
      seilLast = new Map(), // sagging ropes: [{ t, F }]
      flInfo = new Map();
    const axial = (p, q) => {
      const r = R.get(p.i);
      return klemm(dot(sub(q, r.a), r.u), 0, r.L);
    };
    // the lines an area lies on at the place s across it: [{ T, i }] along its boards
    function auflager(p, s) {
      const I = flInfo.get(p.i),
        out = [];
      for (const c of I.unter) {
        if (s < c.s0 - 0.025 || s > c.s1 + 0.025) continue;
        if (c.t1 - c.t0 > 0.32 && c.laengs) {
          const n = Math.max(1, Math.ceil((c.t1 - c.t0) / 0.4));
          for (let k = 0; k <= n; k++) out.push({ T: c.t0 + ((c.t1 - c.t0) * k) / n, i: c.i, c });
        } else out.push({ T: c.ds ? klemm(c.tc + (s - c.sc) * c.dt, c.t0, c.t1) : c.tc, i: c.i, c });
      }
      out.sort((a, b) => a.T - b.T);
      return out.filter((q, k) => !k || q.T - out[k - 1].T > 0.02);
    }
    // the shares of a load at t between its two neighbours (beyond the last one: the lever, with a pull at the one before)
    function hebel(A, t) {
      if (!A.length) return [];
      if (A.length === 1) return [[A[0], 1]];
      let k = 0;
      while (k < A.length - 2 && t > A[k + 1].T) k++;
      const x = (t - A[k].T) / (A[k + 1].T - A[k].T);
      return [
        [A[k], 1 - x],
        [A[k + 1], x],
      ];
    }
    function last(i, q, P, tiefe = 0) {
      const p = by.get(i),
        ro = rolle.get(i);
      if (!p || tiefe > 8) return;
      if (ro === 'stab') {
        const t = axial(p, q),
          r = R.get(i);
        lasten.get(i).push({ t, r: sub(q, add(r.a, mul(r.u, t))), F: P });
      } else if (ro === 'flaeche') {
        const r = R.get(i),
          d = sub(q, r.a),
          t = klemm(dot(d, r.u), 0, r.L),
          s = klemm(dot(d, r.v), -p.q[0] / 200, p.q[0] / 200),
          I = flInfo.get(i);
        I.punkte.push({ t, s, F: P });
        const A = auflager(p, s).length ? auflager(p, s) : auflager(p, I.sNah(s));
        for (const [a, x] of hebel(A, t)) {
          if (Math.abs(x) < 1e-6) continue;
          last(
            a.i,
            add(add(r.a, mul(r.u, a.T)), add(mul(r.v, s), mul(r.w, -p.q[1] / 200))),
            P.map(v => v * x),
            tiefe + 1
          );
        }
      } else if (seilLast.has(i)) {
        const u = sub(p.b, p.a);
        seilLast.get(i).push({ t: klemm(dot(sub(q, p.a), u) / dot(u, u), 0, 1), F: P });
      }
    }
    for (const p of T) if (rolle.get(p.i) === 'last' && ARTEN[p.k].form === 'seil') seilLast.set(p.i, []);
    // what each area lies on, in its own coordinates
    for (const p of T) {
      if (rolle.get(p.i) !== 'flaeche') continue;
      const r = R.get(p.i),
        liegt = Math.abs(r.w[2]) > 0.5,
        hb = p.q[0] / 200,
        unter = [],
        rand = [];
      for (const e of kont(p.i)) {
        const j = F.andere(e, p.i),
          n = F.weg(e, p.i),
          ecken = [
            [1, 1],
            [1, -1],
            [-1, -1],
            [-1, 1],
          ].map(([x, y]) => sub(add(add(e.c, mul(e.e1, (x * e.a) / 2)), mul(e.e2, (y * e.b) / 2)), r.a)),
          tt = ecken.map(q => dot(q, r.u)),
          ss = ecken.map(q => dot(q, r.v)),
          lang = e.a >= e.b ? e.e1 : e.e2,
          c = {
            i: j,
            e,
            t0: Math.min(...tt),
            t1: Math.max(...tt),
            s0: Math.min(...ss),
            s1: Math.max(...ss),
            tc: dot(sub(e.c, r.a), r.u),
            sc: dot(sub(e.c, r.a), r.v),
          },
          ls = dot(lang, r.v),
          lt = dot(lang, r.u);
        c.laengs = Math.abs(lt) > Math.abs(ls);
        c.ds = !c.laengs && Math.abs(ls) > 0.3;
        c.dt = c.ds ? lt / ls : 0;
        if (liegt ? n[2] * Math.sign(r.w[2]) < -0.5 || dot(n, r.w) * Math.sign(r.w[2]) < -0.7 : true) unter.push(c);
        rand.push(c);
      }
      flInfo.set(p.i, {
        p,
        liegt,
        unter,
        rand,
        punkte: [],
        // the nearest place across at which something lies below
        sNah: s => {
          let b = null;
          for (const c of unter) {
            const q = klemm(s, c.s0, c.s1);
            if (b == null || Math.abs(q - s) < Math.abs(b - s)) b = q;
          }
          return b == null ? s : klemm(b, -hb, hb);
        },
      });
    }
    // things made of several timbers and ropes hand over their share
    const enden = (p, x) => kont(p.i).filter(e => (e.p === p.i ? e.kp : e.kq) === x);
    const senkrecht = (g, q, s) => {
      const f = vec();
      f[3 * iG + 2] = -g;
      f[3 * iQ + 2] = -(q || 0);
      f[3 * iS + 2] = -(s || 0);
      f[3 * iX] = (q || 0) * W.seit;
      f[3 * iY + 1] = (q || 0) * W.seit;
      return f;
    };
    const anTeile = (C, P, i) => {
      for (const e of C)
        last(
          F.andere(e, i),
          e.c,
          P.map(v => v / C.length)
        );
    };
    for (const p of T) {
      const g = kg.get(p.i) * KN_KG,
        r = R.get(p.i);
      if (p.k === 'gelaender') {
        const C = kont(p.i).filter(e => F.weg(e, p.i)[2] < -0.5);
        if (C.length) anTeile(C, senkrecht(g, 0, 0), p.i);
        else if (!K.boden.has(p.i))
          melde(
            p.i,
            'steht',
            2,
            'Das Geländer steht auf nichts.',
            'Auf die Kante des Belags oder auf den Randbalken setzen.',
            [],
            1.5
          );
      } else if (p.k === 'treppe' || p.k === 'leiter') {
        const lauf = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]),
          q = p.k === 'treppe' ? nutz * (p.q[0] / 100) * lauf : 1.5,
          oben = enden(p, 1),
          unten = enden(p, 0),
          fest = K.boden.has(p.i) || unten.length;
        if (!oben.length)
          melde(
            p.i,
            'oben',
            2,
            `${dieser(p)} ist oben nirgends befestigt.`,
            'Das obere Ende an die Kante eines Balkens oder Belags setzen.',
            [],
            1.5
          );
        else anTeile(oben, senkrecht(g / 2, q / 2, 0), p.i);
        if (!fest)
          melde(
            p.i,
            'unten',
            2,
            `${dieser(p)} steht unten in der Luft.`,
            'Das untere Ende auf den Boden oder einen Stein stellen.',
            [],
            1.5
          );
        else if (unten.length) anTeile(unten, senkrecht(g / 2, q / 2, 0), p.i);
        if (p.k === 'treppe') {
          const M = F.treppenMass(p),
            s2 = 2 * M.st + M.au;
          if (M.lauf < 0.05 || M.au < 0.17 || M.st > 0.21)
            melde(
              p.i,
              'steil',
              1,
              `Die Treppe ist steil: ${de(M.st * 100, 1)} cm hoch, ${de(M.au * 100, 1)} cm tief je Stufe.`,
              `Den Fuß weiter weg stellen: bequem sind zwei Höhen und eine Tiefe zusammen 59 bis 65 cm, hier ${de(s2 * 100, 0)} cm.`,
              [`2 × ${de(M.st * 100, 1)} + ${de(M.au * 100, 1)} = ${de(s2 * 100, 0)} cm`]
            );
          // the strings: two planks 5 × 24, the load of the stairs along their run
          const l = r.L,
            m = ((g + q) * lauf) / 8 / 2,
            wd = (0.05 * 0.24 * 0.24) / 6,
            sig = (((W.gG * g + W.gQ * q) * lauf) / 8 / 2 / wd) * 1.0,
            fd = (W.kmod.Q * W.fm) / W.gM;
          E.get(p.i).last = Math.max(E.get(p.i).last, sig / fd);
          if (sig > fd)
            melde(
              p.i,
              'wangen',
              2,
              'Die Treppe ist zu lang für ihre Wangen.',
              'Einen Absatz mit Pfosten in der Mitte einbauen.',
              [`Moment je Wange ${de(m, 2)} kNm bei ${de(l, 2)} m Länge`]
            );
        } else {
          const w = (Math.atan2(p.b[2] - p.a[2], lauf) * 180) / Math.PI;
          if (w < 60 || w > 80)
            melde(
              p.i,
              'neigung',
              1,
              `Die Leiter steht mit ${Math.round(w)}° zu ${w < 60 ? 'flach' : 'steil'}.`,
              'Sicher steht sie mit 65 bis 75°: den Fuß etwa ein Viertel der Höhe von der Kante weg.',
              []
            );
        }
      } else if (p.k === 'erde' || p.k === 'wasser') {
        const C = kont(p.i).filter(e => F.weg(e, p.i)[2] < -0.7);
        if (!K.boden.has(p.i) && C.length) anTeile(C, senkrecht(g, 0, 0), p.i);
        if (p.k === 'wasser' || p.v === 'kasten') halten(p, g);
      }
    }
    // water and boxed-in earth need something on every side
    function halten(p) {
      const r = R.get(p.i),
        seiten = [
          [r.v, p.q[1] / 100],
          [mul(r.v, -1), p.q[1] / 100],
          [r.w, p.q[0] / 100],
          [mul(r.w, -1), p.q[0] / 100],
        ];
      let offen = 0;
      for (const [n, l] of seiten) {
        let deckt = 0;
        for (const e of kont(p.i)) if (dot(F.weg(e, p.i), n) > 0.8) deckt += Math.abs(e.e1[2]) > 0.7 ? e.b : e.a;
        if (deckt < l * 0.85) offen++;
      }
      const tief = p.a[2] < boden(p.a[0], p.a[1]) - 0.05 && p.b[2] <= boden(p.a[0], p.a[1]) + 0.01;
      if (offen && !tief)
        melde(
          p.i,
          'laeuft',
          2,
          p.k === 'wasser'
            ? `Das Wasser läuft weg: ${offen === 4 ? 'ringsum' : 'an ' + offen + (offen > 1 ? ' Seiten' : ' Seite')} fehlt der Rand.`
            : `Die Erde rutscht heraus: an ${offen} ${offen > 1 ? 'Seiten' : 'Seite'} hält sie nichts.`,
          p.k === 'wasser'
            ? 'Ringsum Bretter oder Steine setzen (mit Teichfolie) – oder das Becken in den Boden graben.'
            : 'Bretter oder Steine davorstellen oder als Hügel mit Böschung schütten.',
          [],
          1.6
        );
    }
    // areas, from the top down: each strip hands its loads to what lies below
    const flaechen = [...flInfo.values()].sort((a, b) => F.kaesten(b.p)[0].c[2] - F.kaesten(a.p)[0].c[2]);
    for (const I of flaechen) {
      const p = I.p,
        r = R.get(p.i),
        br = p.q[0] / 100,
        A = br * r.L,
        g = (kg.get(p.i) * KN_KG) / A,
        eben = Math.abs(r.u[2]) < 0.18 && Math.abs(r.v[2]) < 0.18,
        cos = Math.abs(r.w[2]),
        geh = ARTEN[p.k].geh && I.liegt && eben,
        q = geh ? nutz : 0,
        neig = (Math.acos(klemm(cos, 0, 1)) * 180) / Math.PI,
        s = I.liegt && p.k !== 'glas' ? W.schnee * klemm((60 - neig) / 30, 0, 1) * cos : I.liegt ? W.schnee * cos : 0,
        sog = p.k === 'dach' ? W.sog * cos : 0,
        // wind on what stands or leans: the pressure on the area seen from the side
        wx = W.wind * 1.3 * Math.abs(r.w[0]) + q * W.seit,
        wy = W.wind * 1.3 * Math.abs(r.w[1]) + q * W.seit;
      Object.assign(I, { g, qn: q, sn: s, geh, eben, neig });
      const ns = I.liegt ? Math.max(1, Math.round(br / 0.28)) : 1,
        np = Math.max(2, Math.ceil(r.L / 0.25)),
        dF = (br / ns) * (r.L / np);
      I.streifen = [];
      if (!I.unter.length) continue;
      if (!I.liegt) {
        // standing: its weight and the wind on it go to everything it is fixed to, by length
        const C = I.rand,
          ges = C.reduce((m, c) => m + Math.max(c.e.a, c.e.b), 0) || 1,
          P = vec();
        P[3 * iG + 2] = -g * A;
        P[3 * iX] = wx * A;
        P[3 * iY + 1] = wy * A;
        for (const c of C)
          last(
            c.i,
            c.e.c,
            P.map(v => (v * Math.max(c.e.a, c.e.b)) / ges)
          );
        continue;
      }
      for (let k = 0; k < ns; k++) {
        const s0 = -br / 2 + ((k + 0.5) * br) / ns;
        let AL = auflager(p, s0),
          frei = false;
        if (AL.length < 2) {
          frei = true;
          const s1 = I.sNah(s0),
            A2 = auflager(p, s1);
          if (A2.length > AL.length) AL = A2;
        }
        const summe = AL.map(() => vec());
        for (let m = 0; m < np; m++) {
          const t = ((m + 0.5) * r.L) / np,
            c = add(add(r.a, mul(r.u, t)), mul(r.v, s0)),
            aus = HK.length > 2 && innen(HK, c[0], c[1]) < -0.02,
            P = vec();
          P[3 * iG + 2] = -g * dF;
          P[3 * iQ + 2] = -q * dF;
          P[3 * iS + 2] = -s * dF;
          P[3 * iX] = wx * dF;
          P[3 * iY + 1] = wy * dF;
          P[3 * iU + 2] = sog * dF;
          P[3 * iR + 2] = aus ? -q * dF : 0;
          for (const [a, x] of hebel(AL, t)) {
            const f = summe[AL.indexOf(a)];
            for (let z = 0; z < P.length; z++) f[z] += P[z] * x;
          }
        }
        AL.forEach((a, m) =>
          last(a.i, add(add(r.a, mul(r.u, a.T)), add(mul(r.v, s0), mul(r.w, -p.q[1] / 200))), summe[m], 1)
        );
        I.streifen.push({ s: s0, AL, frei });
      }
    }
    // ropes that sag: the pull H = M / sag, M the moment of a beam under the same loads
    const seile = new Map();
    for (const [i, Q] of seilLast) {
      const p = by.get(i),
        r = R.get(i),
        hx = p.b[0] - p.a[0],
        hy = p.b[1] - p.a[1],
        l = Math.hypot(hx, hy),
        uh = l > 0.01 ? [hx / l, hy / l, 0] : [1, 0, 0],
        sag = Math.max(p.s, 0.01),
        steg = p.k === 'haengesteg',
        g = kg.get(i) * KN_KG,
        // a hanging walkway: a person every metre and a half, at least two – not a crowd
        leute = steg ? Math.max(2, Math.round(l / 2)) * W.person : 0,
        kraft = FALL.map((_, c) => {
          let M = 0,
            Va = 0,
            V = 0;
          for (const e of Q) {
            const P = -e.F[3 * c + 2];
            V += P;
            Va += P * (1 - e.t);
            M += P * (e.t < 0.5 ? e.t * 0.5 : (1 - e.t) * 0.5) * l;
          }
          if (c === iG) {
            V += g;
            Va += g / 2;
            M += (g * l) / 8;
          }
          if (c === iQ && leute) {
            V += leute;
            Va += leute / 2;
            M += (leute * l) / 6; // spread over the middle
          }
          return { H: M / sag, Va, Vb: V - Va };
        });
      seile.set(i, { kraft, leute, l, sag });
      [
        [0, 1],
        [1, -1],
      ].forEach(([x, vz]) => {
        // (eye bolts go into a post, else into a beam or a footing – not into the boards beside them)
        const alle = enden(p, x).filter(e => rolle.get(F.andere(e, i)) !== 'last'),
          an = f => alle.filter(e => f(by.get(F.andere(e, i)))),
          pf = an(q => F.istStab(q) && F.steht(q)),
          st = an(q => rolle.get(q.i) === 'stab'),
          C = pf.length ? pf : st.length ? st : alle,
          P = vec();
        kraft.forEach((k, c) => {
          for (let z = 0; z < 2; z++) P[3 * c + z] = uh[z] * k.H * vz;
          P[3 * c + 2] = -(x ? k.Vb : k.Va);
        });
        if (C.length) anTeile(C, P, i);
        else if (!K.boden.has(i))
          melde(
            i,
            'ende',
            2,
            `${dieser(p)} ist an einem Ende nicht befestigt.`,
            'Beide Enden an einen Pfosten, Balken oder ein Fundament führen.',
            [],
            1.6
          );
      });
      if (r.L < 0.01) continue;
    }
    // ---- 3. the frame ----
    const FW = fachwerk(),
      kn = new Map(); // id → [{ t, n }]
    const staebe = T.filter(p => rolle.get(p.i) === 'stab');
    const stellen = new Map(staebe.map(p => [p.i, [0, R.get(p.i).L]])),
      merke = (i, t) => {
        const L1 = stellen.get(i);
        if (!L1.some(x => Math.abs(x - t) < 0.008)) L1.push(t);
      };
    // the joints between bars: a contact wider than half a metre becomes several
    const verb = [];
    const teileKontakt = e => {
      const l = Math.max(e.a, e.b),
        d = e.a >= e.b ? e.e1 : e.e2,
        n = l > 0.5 ? Math.ceil(l / 0.4) : 1,
        out = [];
      for (let k = 0; k < n; k++)
        out.push({
          c: add(e.c, mul(d, l * ((k + 0.5) / n - 0.5))),
          a: e.a >= e.b ? e.a / n : e.a,
          b: e.a >= e.b ? e.b : e.b / n,
          n,
        });
      return out;
    };
    // what an area rests on below a point: the bars with their shares
    function traegerVon(i, q, x = 1, tiefe = 0) {
      const p = by.get(i),
        r = R.get(i),
        d = sub(q, r.a),
        s = klemm(dot(d, r.v), -p.q[0] / 200, p.q[0] / 200),
        t = klemm(dot(d, r.u), 0, r.L),
        I = flInfo.get(i),
        A = auflager(p, s).length ? auflager(p, s) : auflager(p, I.sNah(s)),
        out = [];
      for (const [a, y] of hebel(A, t)) {
        if (Math.abs(y) < 0.02) continue;
        const Q = add(add(r.a, mul(r.u, a.T)), add(mul(r.v, s), mul(r.w, -p.q[1] / 200)));
        if (rolle.get(a.i) === 'stab') out.push({ i: a.i, q: Q, x: x * y });
        else if (rolle.get(a.i) === 'flaeche' && tiefe < 6) out.push(...traegerVon(a.i, Q, x * y, tiefe + 1));
      }
      return out;
    }
    for (const e of K.K) {
      const rp = rolle.get(e.p),
        rq = rolle.get(e.q);
      if (rp === 'stab' && rq === 'stab') {
        const p = by.get(e.p),
          q = by.get(e.q),
          up = R.get(e.p).u,
          uq = R.get(e.q).u,
          stoss = Math.abs(dot(e.n, up)) > 0.9 && Math.abs(dot(e.n, uq)) > 0.9 && !F.istBlock(p) && !F.istBlock(q);
        // two beams end to end: only a splice, it carries nothing
        if (stoss && Math.abs(up[2]) < 0.6) continue;
        for (const c of teileKontakt(e)) {
          const o = {
            e,
            p: e.p,
            q: e.q,
            tp: axial(p, c.c),
            tq: axial(q, c.c),
            c,
            x: 1,
            stoss,
            seil: p.k === 'seil' || q.k === 'seil',
          };
          merke(e.p, o.tp);
          merke(e.q, o.tq);
          verb.push(o);
        }
      } else if ((rp === 'stab' && rq === 'flaeche') || (rp === 'flaeche' && rq === 'stab')) {
        // a bar standing on a deck: carried by what is under the deck, by the lever rule
        const s = rp === 'stab' ? e.p : e.q,
          f = rp === 'stab' ? e.q : e.p;
        if (F.weg(e, s)[2] > -0.7 || !flInfo.get(f).liegt) continue;
        for (const c of teileKontakt(e))
          for (const u of traegerVon(f, c.c)) {
            if (u.x < 0.02) continue;
            const o = { e, p: s, q: u.i, tp: axial(by.get(s), c.c), tq: axial(by.get(u.i), u.q), c, cq: u.q, x: u.x };
            merke(s, o.tp);
            merke(u.i, o.tq);
            verb.push(o);
          }
      }
    }
    for (const [i, Q] of lasten) if (stellen.has(i)) for (const l of Q) merke(i, l.t);
    // sheets and boarded roofs brace what they are screwed to: two diagonals between their outermost joints
    const steif = [];
    for (const I of flInfo.values()) {
      const p = I.p,
        k =
          p.k === 'platte' ? 3000 * (p.q[1] / 2) : p.k === 'dach' && p.v !== 'steg' ? 1500 : p.k === 'dielen' ? 40 : 0;
      if (!k) continue;
      const P = [];
      for (const c of I.rand)
        if (rolle.get(c.i) === 'stab' && !F.istBlock(by.get(c.i)))
          for (const q of teileKontakt(c.e)) {
            const d = sub(q.c, R.get(p.i).a);
            P.push({ i: c.i, q: q.c, t: dot(d, R.get(p.i).u), s: dot(d, R.get(p.i).v) });
          }
      if (P.length < 3) continue;
      const aus = f => P.reduce((m, e) => (f(e) > f(m) ? e : m)),
        E4 = [aus(e => e.t + e.s), aus(e => -e.t - e.s), aus(e => e.t - e.s), aus(e => e.s - e.t)];
      for (const [a, b] of [
        [E4[0], E4[1]],
        [E4[2], E4[3]],
      ])
        if (a.i !== b.i && len(sub(a.q, b.q)) > 0.35) {
          merke(a.i, axial(by.get(a.i), a.q));
          merke(b.i, axial(by.get(b.i), b.q));
          steif.push({ a, b, k });
        }
    }
    const beschwert = [];
    for (const p of staebe) {
      // the ground under it
      const z = K.boden.get(p.i);
      if (!z) continue;
      const r = R.get(p.i);
      if (Math.abs(r.u[2]) > 0.3) {
        // (what stands deep in the ground turns about a point at two thirds of its depth: there the earth holds it)
        const auf = p.a[2] < p.b[2],
          P0 = auf ? p.a : p.b,
          tf = Math.max(0, (boden(P0[0], P0[1]) - P0[2]) / Math.abs(r.u[2])),
          t = auf ? tf / 3 : r.L - tf / 3;
        merke(p.i, t);
        beschwert.push({ i: p.i, t, z, tf: boden(P0[0], P0[1]) - P0[2] });
      } else
        for (const t of [0.05, 0.5, 0.95]) {
          merke(p.i, r.L * t);
          beschwert.push({ i: p.i, t: r.L * t, z, liegt: true });
        }
    }
    const naechster = (i, t) => {
      let b = null;
      for (const e of kn.get(i)) if (!b || Math.abs(e.t - t) < Math.abs(b.t - t)) b = e;
      return b;
    };
    for (const p of staebe) {
      const r = R.get(p.i),
        s = S.get(p.i),
        ts = stellen.get(p.i).sort((a, b) => a - b),
        N = ts.map(t => ({ t, n: FW.knoten(p.i, t, add(r.a, mul(r.u, t))) }));
      kn.set(p.i, N);
      // own weight, wind, people on a board that is a bar here
      const q = vec(),
        g = (kg.get(p.i) * KN_KG) / r.L,
        b0 = p.q[0] / 100,
        b1 = p.q[1] / 100,
        breit = n => b0 * Math.abs(dot(r.w, n)) + b1 * Math.abs(dot(r.v, n));
      q[3 * iG + 2] = -g;
      if (!F.istBlock(p) && !s.seil) {
        // (lying timbers stand in each other's lee: half)
        const cw = Math.abs(r.u[2]) > 0.5 ? 1.6 : 0.8;
        q[3 * iX] = W.wind * cw * breit([1, 0, 0]);
        q[3 * iY + 1] = W.wind * cw * breit([0, 1, 0]);
      }
      if (p.k === 'brett' && Math.abs(r.w[2]) > 0.94 && Math.abs(r.u[2]) < 0.2) q[3 * iQ + 2] = -nutz * b0;
      for (let k = 1; k < N.length; k++)
        FW.stab(N[k - 1].n, N[k].n, [r.u, r.v, r.w], Object.assign({ i: p.i, t0: N[k - 1].t, q }, s));
    }
    const ab = (no, q) => sub(q, FW.KN[no].p);
    for (const o of verb) {
      const a = naechster(o.p, o.tp).n,
        b = naechster(o.q, o.tq).n,
        A = o.c.a * o.c.b,
        n = o.e.n,
        x = o.x;
      let kN = klemm(2.5e6 * A, 1500, 80000) * x,
        kS = (5000 / o.c.n) * x,
        r1 = (0.5 * kN * o.c.b * o.c.b) / 12 + 0.3 * x,
        r2 = (0.5 * kN * o.c.a * o.c.a) / 12 + 0.3 * x,
        r3 = (kS * (o.c.a * o.c.a + o.c.b * o.c.b)) / 12 + 0.3 * x;
      if (o.seil) {
        kN = kS = 4000;
        r1 = r2 = r3 = 1e-3;
      }
      if (o.stoss) r1 = r2 = r3 = 0.3;
      o.f = FW.feder(
        a,
        ab(a, o.c.c),
        b,
        ab(b, o.cq || o.c.c),
        [
          [n, kN],
          [o.e.e1, kS],
          [o.e.e2, kS],
        ],
        [
          [o.e.e1, r1],
          [o.e.e2, r2],
          [n, r3],
        ],
        o
      );
    }
    for (const s of steif) {
      const a = naechster(s.a.i, axial(by.get(s.a.i), s.a.q)).n,
        b = naechster(s.b.i, axial(by.get(s.b.i), s.b.q)).n;
      FW.feder(a, ab(a, s.a.q), b, ab(b, s.b.q), [[eins(sub(s.b.q, s.a.q)), s.k]], [], s);
    }
    for (const g of beschwert) {
      const p = by.get(g.i),
        no = naechster(g.i, g.t).n,
        r = R.get(g.i),
        blk = F.istBlock(p) || Math.abs(r.u[2]) > 0.3,
        b = blk ? p.q[0] / 100 : r.L / 3,
        d = p.q[blk ? 1 : 0] / 100,
        P = FW.KN[no].p,
        tief = Math.max(0, g.tf || 0),
        kz = Math.max(300, W.bett * b * d),
        kh = 0.5 * kz + 2e4 * Math.min(b, d) * tief,
        ein = (2e4 * tief ** 3) / 12;
      Object.assign(g, { b, d, tief, blk });
      g.f = FW.feder(
        no,
        [0, 0, 0],
        -1,
        null,
        [
          [[0, 0, 1], kz],
          [[1, 0, 0], kh],
          [[0, 1, 0], kh],
        ],
        [
          [r.v, Math.max(0.2, (W.bett * b * d ** 3) / 12 + ein * b)],
          [r.w, Math.max(0.2, (W.bett * d * b ** 3) / 12 + ein * d)],
          [r.u, Math.max(1, kz * 0.05 + ein * b)],
        ],
        g
      );
    }
    for (const [i, Q] of lasten)
      if (kn.has(i))
        for (const l of Q) {
          const no = naechster(i, l.t),
            r = R.get(i);
          FW.LA.push({ a: no.n, r: add(l.r, mul(r.u, l.t - no.t)), F: l.F });
        }
    const RE = FW.KN.length ? FW.rechne() : { X: [], locker: 0, N: 0 };
    // ---- 4. what the forces say ----
    // a combination: a factor for every load case; mix: the i-th of w numbers per case, combined
    const kom = o => FALL.map(k => o[k] || 0),
      mix = (v, A, w, i) => {
        let s = 0;
        for (let c = 0; c < NF; c++) if (v[c]) s += v[c] * A[c * w + i];
        return s;
      };
    const KOMBI = [
      { n: 'Q', v: kom({ G: W.gG, Q: W.gQ }), km: W.kmod.Q, name: 'Eigengewicht und Menschen' },
      { n: 'S', v: kom({ G: W.gG, S: W.gQ }), km: W.kmod.S, name: 'Eigengewicht und Schnee' },
      { n: 'R', v: kom({ G: W.gG, R: W.gQ }), km: W.kmod.Q, name: 'alle am überstehenden Rand' },
      ...['X', 'Y'].flatMap(w =>
        [1, -1].flatMap(s => [
          { n: 'W', v: kom({ G: W.gG, Q: 0.7 * W.gQ, [w]: s * W.gQ }), km: W.kmod.W, name: 'Wind und Menschen' },
          { n: 'W', v: kom({ G: 0.9, [w]: s * W.gQ }), km: W.kmod.W, name: 'Wind' },
        ])
      ),
      { n: 'U', v: kom({ G: 0.9, U: W.gQ }), km: W.kmod.W, name: 'Sturm von unten' },
    ];
    const GEBR = [
      { v: kom({ G: 1, Q: 1 }), n: 'Q' },
      { v: kom({ G: 1, S: 1 }), n: 'S' },
      { v: kom({ G: 1, R: 1 }), n: 'R' },
    ];
    const ELT = new Map(staebe.map(p => [p.i, []]));
    for (const e of FW.EL) ELT.get(e.i).push(e);
    const FEV = new Map(staebe.map(p => [p.i, []])); // springs at a bar: { f, s: +1 it is the spring's side a, t }
    for (const f of FW.FE) {
      const a = FW.KN[f.a];
      FEV.get(a.i).push({ f, s: 1, t: a.t });
      if (f.b >= 0) {
        const b = FW.KN[f.b];
        FEV.get(b.i).push({ f, s: -1, t: b.t });
      }
    }
    // the force a spring puts on a bar in a combination of load cases
    const kraftAuf = (g, v) => ({
      P: [0, 1, 2].map(z => g.s * mix(v, g.f.P, 3, z)),
      M: [0, 1, 2].map(z => g.s * mix(v, g.f.M, 3, z)),
    });
    // (a rope in its loose state pushes: such a rope does not work at all)
    const haengt = haengendes(T, by, K, ok, rolle);
    const kraefte = new Map();
    for (const p of staebe) {
      if (F.istBlock(p)) continue;
      const e = E.get(p.i),
        s = S.get(p.i),
        r = R.get(p.i),
        el = ELT.get(p.i);
      if (s.seil) {
        let zug = 0,
          druck = 0;
        for (const k of KOMBI)
          for (const x of el) {
            const N = -mix(k.v, x.p, 12, 0) / 1.4;
            zug = Math.max(zug, N);
            druck = Math.min(druck, N);
          }
        const z = seilZul(p.q[0] * 10, p.v);
        e.last = Math.max(e.last, zug / z);
        kraefte.set(p.i, { N: zug });
        if (zug > z) {
          const q = (ARTEN.seil.Q || []).find(x => seilZul(x[0] * 10, p.v) >= zug);
          melde(
            p.i,
            'seil',
            2,
            `Das Seil ist zu dünn: es zieht mit ${de(zug, 1)} kN, sicher sind ${de(z, 1)} kN.`,
            q
              ? `Ein Seil von ${de(q[0] * 10, 0)} mm nehmen${p.v === 'tau' ? ' oder ein Stahlseil' : ''}.`
              : 'Zwei Seile nebeneinander oder flacher abspannen.',
            [
              `Zug ${de(zug, 2)} kN = ${Math.round(zug * 102)} kg · Bruchlast geteilt durch ${p.v === 'tau' ? 7 : 5}, Verlust am Endbeschlag eingerechnet`,
            ],
            zug / z,
            q ? { q } : null
          );
        }
        continue;
      }
      // bending with normal force, over the whole bar and all combinations
      const cs = FEV.get(p.i).filter(g => g.f.was && (g.f.b < 0 || g.f.was.e || g.f.was.k)),
        haltT = cs
          .filter(g => !(g.f.was.e && by.get(g.f.was.p === p.i ? g.f.was.q : g.f.was.p).k === 'strebe'))
          .map(g => g.t),
        tm = haltT.length ? [Math.min(...haltT), Math.max(...haltT)] : [0, r.L],
        hs = [...new Set(haltT.map(t => Math.round(t * 50) / 50))].sort((a, b) => a - b);
      // buckling length: the longest piece between two holds; a free end counts twice
      let sk = 0;
      for (let k = 1; k < hs.length; k++) sk = Math.max(sk, hs[k] - hs[k - 1]);
      sk = Math.max(sk, 2 * tm[0], 2 * (r.L - tm[1]), 0.1);
      const kc = knickzahl(sk, s.tr);
      let best = null;
      for (const k of KOMBI) {
        const fm = (k.km * W.fm) / W.gM,
          fc = (k.km * W.fc) / W.gM,
          ft = (k.km * W.ft) / W.gM;
        for (const x of el) {
          const N1 = mix(k.v, x.p, 12, 0),
            Vv = mix(k.v, x.p, 12, 1),
            Vw = mix(k.v, x.p, 12, 2),
            Mv = mix(k.v, x.p, 12, 4),
            Mw = mix(k.v, x.p, 12, 5),
            qv = mix(k.v, x.l, 3, 1),
            qw = mix(k.v, x.l, 3, 2);
          for (let j = 0; j <= 4; j++) {
            const y = (x.L * j) / 4,
              mv = -(Mv + Vw * y + (qw * y * y) / 2),
              mw = -(Mw - Vv * y - (qv * y * y) / 2),
              N = -N1,
              // (bending both ways: only 70 % of the smaller one counts – EN 1995-1-1, 6.1.6)
              s1 = Math.abs(mv) / s.Wv,
              s2 = Math.abs(mw) / s.Ww,
              sm = Math.max(s1 + 0.7 * s2, 0.7 * s1 + s2),
              sn = Math.abs(N) / s.A,
              u = sm / fm + (N < 0 ? sn / (kc * fc) : sn / ft);
            if (!best || u > best.u) best = { u, mv, mw, N, sm, sn, fm, fc, ft, k, t: x.t0 + y, kc, sk };
          }
        }
      }
      if (!best) continue;
      kraefte.set(p.i, best);
      e.last = Math.max(e.last, best.u);
      const biegt = best.sm / best.fm >= best.u * 0.5,
        rech = [
          `Größte Beanspruchung bei ${best.k.name}, ${de(best.t, 2)} m vom Anfang`,
          `Moment ${de(Math.hypot(best.mv, best.mw), 2)} kNm · Widerstand ${F.quer(p)}: ${Math.round(s.Wv * 1e6)} cm³ → ${de(best.sm / 1000, 1)} N/mm² (erlaubt ${de(best.fm / 1000, 1)}, Nadelholz C24 im Freien)`,
          best.N < -0.05
            ? `Druck ${de(-best.N, 1)} kN · Knicklänge ${de(best.sk, 2)} m → Knickbeiwert ${de(best.kc, 2)} → ${de(best.sn / 1000, 2)} N/mm² (erlaubt ${de((best.kc * best.fc) / 1000, 1)})`
            : best.N > 0.05
              ? `Zug ${de(best.N, 1)} kN → ${de(best.sn / 1000, 2)} N/mm²`
              : '',
          `Ausgelastet zu ${Math.round(best.u * 100)} %`,
        ].filter(Boolean);
      e.rechnung = rech;
      if (best.u > 1) {
        const q = stark(p, best);
        if (biegt)
          melde(
            p.i,
            'biegung',
            2,
            `${dieser(p)} bricht: ${Math.round(best.u * 100)} % von dem, was ${F.quer(p)} aushält.`,
            q
              ? `${de(q[0], 1)} × ${de(q[1], 1)} cm nehmen oder die Spannweite mit einem Pfosten halbieren.`
              : 'Einen Pfosten in die Mitte stellen.',
            rech,
            best.u,
            { q, t: best.t }
          );
        else
          melde(
            p.i,
            'knickt',
            2,
            `${dieser(p)} knickt aus: ${F.quer(p)} ist zu schlank für ${de(best.sk, 2)} m.`,
            q ? `${de(q[0], 1)} × ${de(q[1], 1)} cm nehmen oder in der Mitte halten.` : 'In der Mitte halten.',
            rech,
            best.u,
            { q, t: best.t }
          );
      } else if (best.u > 0.92)
        melde(
          p.i,
          'knapp',
          1,
          `${dieser(p)} ist bis an die Grenze belastet (${Math.round(best.u * 100)} %).`,
          'Eine Nummer dicker gibt Sicherheit.',
          rech,
          best.u
        );
      // slender posts even without much load: a hand can bend them
      if (F.steht(p) && s.tr && sk / s.tr > 200)
        melde(
          p.i,
          'schlank',
          1,
          `${dieser(p)} ist sehr schlank: ${de(sk, 1)} m bei ${F.quer(p)}.`,
          'Dicker nehmen oder in der Mitte festhalten.',
          [`Schlankheit ${Math.round(sk / s.tr)} (Knicklänge ${de(sk, 2)} m), üblich sind höchstens 150 bis 200`]
        );
      // sag between the places where it is carried
      if (!F.steht(p)) sackt(p, e, s, r, el);
    }
    function sackt(p, e, s, r, el) {
      let schlimm = null;
      for (const g of GEBR) {
        const auf = new Map();
        let oben = 0;
        for (const f of FEV.get(p.i)) {
          const z = kraftAuf(f, g.v).P[2],
            t = Math.round(f.t * 25) / 25;
          auf.set(t, (auf.get(t) || 0) + z);
        }
        for (const v of auf.values()) if (v > 0) oben += v;
        if (oben < 0.01) continue;
        const A = [...auf]
          .filter(([, v]) => v > oben * 0.04)
          .map(q => q[0])
          .sort((a, b) => a - b);
        if (!A.length) continue;
        // its line under the load, sampled
        const P = [];
        for (const x of el) {
          const D = [];
          for (let i = 0; i < 12; i++) D.push(mix(g.v, x.d, 12, i));
          const lv = mix(g.v, x.l, 3, 1),
            lw = mix(g.v, x.l, 3, 2);
          for (let j = 0; j <= 6; j++) {
            const y = x.L * (j / 6),
              q = y / x.L,
              h1 = 1 - 3 * q * q + 2 * q ** 3,
              h2 = x.L * (q - 2 * q * q + q ** 3),
              h3 = 3 * q * q - 2 * q ** 3,
              h4 = x.L * (-q * q + q ** 3),
              zu = (y * y * (x.L - y) ** 2) / 24,
              dv = h1 * D[1] + h2 * D[5] + h3 * D[7] + h4 * D[11] + (lv * zu) / s.Ew,
              dw = h1 * D[2] - h2 * D[4] + h3 * D[8] - h4 * D[10] + (lw * zu) / s.Ev,
              du = D[0] + (D[6] - D[0]) * q;
            P.push({ t: x.t0 + y, z: du * r.u[2] + dv * r.v[2] + dw * r.w[2] });
          }
        }
        const bei = t => {
          let b = P[0];
          for (const q of P) if (Math.abs(q.t - t) < Math.abs(b.t - t)) b = q;
          return b.z;
        };
        const feld = (t0, t1, z, l, lim, frei) => {
          for (const q of P) {
            if (q.t < t0 - 1e-6 || q.t > t1 + 1e-6) continue;
            const f = z(q.t) - q.z;
            if (f > 0.0005 && (!schlimm || f / lim > schlimm.f / schlimm.lim))
              schlimm = { f, lim, l, t: q.t, frei, n: g.n };
          }
        };
        for (let k = 1; k < A.length; k++) {
          const [t0, t1] = [A[k - 1], A[k]],
            z0 = bei(t0),
            z1 = bei(t1);
          if (t1 - t0 > 0.15)
            feld(t0, t1, t => z0 + ((z1 - z0) * (t - t0)) / (t1 - t0), t1 - t0, (t1 - t0) / W.durch, false);
        }
        for (const [t, l] of [
          [A[0], A[0]],
          [A[A.length - 1], r.L - A[A.length - 1]],
        ])
          if (l > 0.12) {
            const z0 = bei(t);
            feld(
              t === A[0] && l === A[0] ? 0 : t,
              t === A[0] && l === A[0] ? t : r.L,
              () => z0,
              l,
              (2 * l) / W.durch,
              true
            );
          }
      }
      if (!schlimm) return;
      const v = schlimm.f / schlimm.lim;
      e.durch = { mm: schlimm.f * 1000, erlaubt: schlimm.lim * 1000, l: schlimm.l };
      if (v > 1.05) {
        const q = groesser(p, 1, v * 1.02),
          mm = n => de(n * 1000, n < 0.0195 ? 1 : 0);
        melde(
          p.i,
          'durchbiegung',
          v > 1.6 ? 2 : 1,
          `${dieser(p)} biegt sich ${mm(schlimm.f)} mm durch, ${mm(schlimm.lim)} mm wären gut.`,
          q
            ? `${de(q[0], 1)} × ${de(q[1], 1)} cm nehmen${schlimm.frei ? ' oder weniger überstehen lassen' : ' oder in der Mitte unterstützen'}.`
            : schlimm.frei
              ? 'Weniger überstehen lassen.'
              : 'In der Mitte einen Pfosten darunterstellen.',
          [
            `${schlimm.frei ? 'Überstand' : 'Spannweite'} ${de(schlimm.l, 2)} m unter ${schlimm.n === 'S' ? 'Schnee' : 'Menschen'} und Eigengewicht`,
            `erlaubt: ${schlimm.frei ? '2 × ' : ''}${de(schlimm.l, 2)} m ÷ ${W.durch} = ${mm(schlimm.lim)} mm`,
          ],
          v > 1.6 ? v / 1.6 : 0.95,
          { q, t: schlimm.t, f: v }
        );
      }
    }
    // ---- areas: the boards themselves ----
    for (const I of flInfo.values()) flaechePruefen(I);
    function flaechePruefen(I) {
      const p = I.p,
        e = E.get(p.i),
        r = R.get(p.i),
        h = p.q[1] / 100,
        N = nameVon(p);
      if (!I.liegt) {
        if (I.rand.length < 2 && !K.boden.has(p.i))
          melde(
            p.i,
            'fest',
            2,
            `${dieser(p)} ist nur an einer Seite gehalten.`,
            'An mindestens zwei Pfosten oder Balken anschließen.',
            [],
            1.5
          );
        if (p.k === 'glas' && p.v !== 'vsg' && p.q[0] * r.L > 160)
          melde(
            p.i,
            'glas',
            1,
            'Große Scheibe aus einfachem Glas: sie zerspringt in lange Splitter.',
            'Wo Menschen vorbeigehen: Verbundsicherheitsglas.',
            []
          );
        return;
      }
      if (K.boden.has(p.i) && !I.unter.length) return;
      let feld = 0,
        kragt = 0,
        frei = 0,
        einzel = 0;
      for (const s of I.streifen) {
        if (!s.AL.length) {
          frei++;
          continue;
        }
        if (s.AL.length === 1) einzel++;
        if (s.frei && p.k !== 'platte') frei++;
        for (let k = 1; k < s.AL.length; k++) feld = Math.max(feld, s.AL[k].T - s.AL[k - 1].T);
        kragt = Math.max(kragt, s.AL[0].T, r.L - s.AL[s.AL.length - 1].T);
      }
      e.feld = feld;
      if (!I.streifen.length || frei + einzel > I.streifen.length * 0.12) {
        const alle = !I.streifen.length || frei + einzel >= I.streifen.length;
        melde(
          p.i,
          'liegt',
          2,
          alle && !I.unter.length
            ? `${dieser(p)} liegt auf nichts auf.`
            : `${p.k === 'dielen' ? 'Ein Teil der Dielen' : 'Ein Teil: ' + N} liegt nur an einer Stelle oder gar nicht auf.`,
          p.k === 'dielen'
            ? 'Balken quer zu den Dielen darunterlegen, höchstens 60 cm auseinander.'
            : 'Unter beide Enden einen Balken legen.',
          ['Jedes Brett braucht mindestens zwei Auflager.'],
          1.6
        );
        return;
      }
      if (p.k === 'glas') {
        const grenze = 1.2;
        e.last = Math.max(e.last, feld / grenze);
        if (p.v !== 'vsg')
          melde(
            p.i,
            'kopf',
            2,
            'Über dem Kopf darf nur Verbundsicherheitsglas liegen: dieses Glas fällt in Scherben herunter.',
            'Verbundsicherheitsglas (VSG) nehmen.',
            [],
            1.5,
            {
              vsg: true,
            }
          );
        if (feld > grenze + 0.005)
          melde(
            p.i,
            'glasweite',
            2,
            `Die Scheibe spannt ${de(feld, 2)} m frei, höchstens 1,2 m sind üblich.`,
            'Einen Balken in die Mitte legen oder kleinere Scheiben nehmen.',
            ['Überkopfglas: VSG, zweiseitig aufgelegt bis 1,2 m Stützweite, 1 cm Einstand.'],
            feld / grenze
          );
        if (I.punkte.length)
          melde(p.i, 'glaslast', 2, 'Auf Glas darf nichts stehen.', 'Das Teil auf einen Balken setzen.', [], 1.5);
        return;
      }
      // timber: the board (or the rafter) alone, a person in the middle or the load on the whole
      const dach = p.k === 'dach',
        bB = p.k === 'dielen' ? F.dielenZahl(p) : 1,
        breit = dach
          ? 0.06
          : p.k === 'dielen'
            ? (p.q[0] / 100 / bB) * 0.96
            : p.k === 'platte'
              ? Math.min(0.5, p.q[0] / 100)
              : p.q[0] / 100,
        teil = dach ? p.q[0] / 100 / (F.sparrenZahl(p) - 1) : p.k === 'dielen' ? p.q[0] / 100 / bB : breit,
        fmk = p.k === 'platte' ? 18e3 : W.fm,
        Ek = p.k === 'platte' ? 6e6 : W.E,
        Wb = (breit * h * h) / 6,
        Ib = (breit * h ** 3) / 12,
        g = I.g * teil,
        q = Math.max(I.qn, I.sn) * teil,
        km = W.kmod.S, // one person for minutes, snow for weeks: both „kurz“
        fd = (km * fmk) / W.gM,
        l = Math.max(feld, 0.05),
        cos = Math.max(0.5, Math.cos((I.neig * Math.PI) / 180)),
        mG = (g * l * l * cos) / 8,
        mQ = (q * l * l * cos) / 8,
        mP = I.geh ? (W.person * l) / 4 : 0,
        mK = ((W.gG * g + W.gQ * q) * kragt * kragt) / 2 + (I.geh ? W.gQ * W.person * Math.max(0, kragt - 0.05) : 0),
        mF = W.gG * mG + W.gQ * Math.max(mQ, mP),
        m = Math.max(mF, mK),
        u = m / Wb / fd,
        wQ = (5 * (g + q) * cos * l ** 4) / (384 * Ek * Ib),
        wP = I.geh ? (W.person * 0.8 * l ** 3) / (48 * Ek * Ib) : 0,
        wm = Math.max(wQ, wP),
        lim = l / (wP > wQ ? 150 : dach ? 200 : W.durch);
      e.last = Math.max(e.last, u);
      const wer = dach ? 'Ein Sparren' : p.k === 'dielen' ? 'Eine Diele' : dieser(p),
        rech = [
          `Größte Stützweite ${de(l, 2)} m${kragt > 0.05 ? ', Überstand ' + de(kragt, 2) + ' m' : ''}`,
          I.geh
            ? `Eine Person (100 kg) in der Mitte: 1 kN × ${de(l, 2)} m ÷ 4 = ${de(mP, 2)} kNm; ${de(I.qn, 1)} kN/m² auf ${de(teil * 100, 0)} cm Breite: ${de(mQ, 3)} kNm`
            : `Schnee ${de(I.sn, 2)} und Eigengewicht ${de(I.g, 2)} kN/m² auf ${de(teil * 100, 0)} cm Breite: ${de(mG + mQ, 2)} kNm`,
          `Widerstand ${de(breit * 100, 1)} × ${de(h * 100, 1)} cm: ${de(Wb * 1e6, 0)} cm³ → ${de(m / Wb / 1000, 1)} N/mm² (erlaubt ${de(fd / 1000, 1)})`,
          `Durchbiegung ${de(wm * 1000, 1)} mm, gut wären ${de(lim * 1000, 1)} mm`,
        ];
      e.rechnung = rech;
      const D = ARTEN[p.k].D || (ARTEN[p.k].Q || []).filter(x => x[0] === p.q[0]).map(x => x[1]),
        dicker = D.find(d => d > p.q[1] && (d / p.q[1]) ** 2 >= u * 1.01 && (d / p.q[1]) ** 3 >= (wm / lim) * 0.99),
        enger = klemm(Math.floor((l / Math.max(u, Math.cbrt(Math.max(1, wm / lim)))) * 20) / 20, 0.3, 2);
      const rat = dach
        ? dicker
          ? `Sparren ${de(dicker, 0)} cm hoch nehmen oder einen Balken in die Mitte legen.`
          : 'Einen Balken in die Mitte legen.'
        : `${dicker ? de(dicker, 1) + ' cm dick nehmen oder die' : 'Die'} Balken darunter enger legen, etwa alle ${de(enger * 100, 0)} cm.`;
      if (u > 1)
        melde(
          p.i,
          'brettbruch',
          2,
          `${wer} bricht: ${de(l, 2)} m weit gespannt ist zu viel für ${de(p.q[1], 1)} cm.`,
          rat,
          rech,
          u,
          {
            d: dicker,
            enger,
          }
        );
      else if (wm > lim * 1.05)
        melde(
          p.i,
          'federt',
          wm > lim * 2.2 ? 2 : 1,
          `${wer} federt stark: ${de(wm * 1000, 0)} mm bei ${de(l, 2)} m.`,
          rat,
          rech,
          wm > lim * 2.2 ? 1.1 : 0.95,
          { d: dicker, enger }
        );
    }
    // ---- ropes that sag, the hanging walkway ----
    for (const [i, s] of seile) {
      const p = by.get(i),
        steg = p.k === 'haengesteg',
        n = steg ? 2 : 1,
        c = s.kraft,
        H = c[iG].H + Math.max(c[iQ].H, c[iS].H),
        V = Math.max(c[iG].Va + Math.max(c[iQ].Va, c[iS].Va), c[iG].Vb + Math.max(c[iQ].Vb, c[iS].Vb)),
        Z = Math.hypot(H, V) / n,
        d = steg ? p.q[1] * 10 : p.q[0] * 10,
        z = seilZul(d, p.v);
      const rech = [
        steg
          ? `Für ${s.leute} Personen zugleich, dazu ${Math.round(kg.get(i))} kg Eigengewicht`
          : `Last am Seil: ${de(c[iG].Va + c[iG].Vb + c[iQ].Va + c[iQ].Vb, 2)} kN`,
        `Seilzug = Moment ÷ Durchhang: ${de(H, 1)} kN waagerecht bei ${de(s.sag * 100, 0)} cm Durchhang auf ${de(s.l, 1)} m${steg ? ' (beide Tragseile zusammen)' : ''}`,
        `Je Seil ${de(Z, 1)} kN, ${de(d, 0)} mm trägt sicher ${de(z, 1)} kN`,
      ];
      E.get(i).last = Math.max(E.get(i).last, Z / z);
      E.get(i).rechnung = rech;
      E.get(i).zug = H;
      if (Z > z) {
        const q = (ARTEN[p.k].Q || []).find(
          x => (steg ? x[0] >= p.q[0] : true) && seilZul((steg ? x[1] : x[0]) * 10, p.v) >= Z
        );
        melde(
          i,
          'seil',
          2,
          `${steg ? 'Die Tragseile sind' : 'Das Seil ist'} zu dünn: ${de(Z, 1)} kN Zug, sicher sind ${de(z, 1)} kN.`,
          `${q ? 'Seile von ' + de((steg ? q[1] : q[0]) * 10, 0) + ' mm nehmen' : 'Dickere Seile'} oder mehr durchhängen lassen: doppelter Durchhang, halber Zug.`,
          rech,
          Z / z,
          { q }
        );
      }
      if (steg && s.sag / s.l < 0.06)
        melde(
          i,
          'straff',
          1,
          'Der Steg ist sehr straff gespannt: er zieht umso stärker an den Enden.',
          'Etwa ein Zehntel der Länge durchhängen lassen.',
          rech
        );
      if (steg && s.sag / s.l > 0.16)
        melde(
          i,
          'schlaff',
          1,
          'Der Steg hängt so tief durch, dass man am Ende klettert.',
          'Etwa ein Zehntel der Länge durchhängen lassen.',
          rech
        );
    }
    // ---- joints: held in one place only ----
    for (const p of staebe) {
      if (F.istBlock(p) || S.get(p.i).seil) continue;
      const C = FEV.get(p.i).filter(g => g.f.b < 0 || (g.f.was && g.f.was.e)),
        ts = C.map(g => g.t),
        r = R.get(p.i);
      if (!C.length) continue;
      const weit = Math.max(...ts) - Math.min(...ts);
      if (weit > Math.max(0.12 * r.L, 0.2)) continue;
      // everything hangs on this one joint: what moment it must take
      let M = 0;
      for (const k of [...KOMBI.slice(0, 2)]) {
        const s = C.reduce((m, g) => add(m, kraftAuf(g, k.v).M), [0, 0, 0]);
        // (several joints close together: their forces make a couple too)
        const m0 = C.reduce(
          (m, g) => {
            const P = kraftAuf(g, k.v).P;
            return add(m, cross(mul(r.u, g.t - ts[0]), P));
          },
          [0, 0, 0]
        );
        M = Math.max(M, len(add(s, m0)));
      }
      const e0 = C.find(g => g.f.was && g.f.was.e),
        a = e0 ? Math.max(e0.f.was.e.a, e0.f.was.e.b) : 0.1,
        kann = 0.2 + 2 * a,
        steht = K.boden.has(p.i) && C.every(g => g.f.b < 0);
      if (steht) continue; // (a bar standing free on the ground: tipping, below)
      E.get(p.i).last = Math.max(E.get(p.i).last, M / kann);
      if (M > kann)
        melde(
          p.i,
          'dreht',
          2,
          `${dieser(p)} hält nur an einer Stelle und kippt dort ab.`,
          F.steht(p)
            ? 'Oben festhalten: mit einem Balken, einer Strebe oder einem Seil.'
            : 'Eine zweite Stütze darunterstellen oder mit einer Strebe halten.',
          [`Moment in der Verbindung ${de(M, 2)} kNm, Schrauben halten hier etwa ${de(kann, 1)} kNm`],
          M / kann
        );
    }
    // ---- the ground: pressure, lifting, tipping, wood in the earth ----
    for (const g of beschwert) {
      const p = by.get(g.i),
        e = E.get(p.i),
        A = g.b * g.d,
        f = { f: g.f, s: 1 };
      let Nmax = 0,
        ab1 = null,
        kippt = null;
      for (const k of [...GEBR, ...KOMBI]) {
        const { P, M } = kraftAuf(f, k.v),
          N = P[2],
          uls = !!k.km;
        if (!uls) Nmax = Math.max(Nmax, N);
        if (g.liegt) continue;
        // people and own weight as they are, wind and storm with their margins
        if (uls && k.n !== 'W' && k.n !== 'U' && k.n !== 'R') continue;
        if (N < -0.02 && (!ab1 || N < ab1.N)) ab1 = { N, k };
        if (N > 0.05 || g.tief > 0.3) {
          // the resultant leaves the foot (a footing deep in the ground is held by the earth beside it too)
          const m = Math.max(Math.abs(dot(M, R.get(p.i).v)) / g.d, Math.abs(dot(M, R.get(p.i).w)) / g.b),
            erd = 6.3 * Math.min(g.b, g.d) * g.tief ** 3,
            halt = Math.max(0.001, 0.5 * Math.max(0, N) + erd / Math.max(g.b, g.d)),
            u = m / halt;
          if (!kippt || u > kippt.u) kippt = { u, N, M: len(M), k };
        }
      }
      if (ab1) {
        const wind = ab1.k.n === 'W' || ab1.k.n === 'U',
          kgA = Math.round(-ab1.N * 102);
        melde(
          p.i,
          'hebt',
          kgA < 15 ? 1 : 2,
          wind
            ? `${ab1.k.n === 'U' ? 'Ein Sturm unter dem Dach hebt den Bau hier an' : 'Der Wind hebt diesen Fuß an'}: es fehlen ${kgA} kg Gewicht.`
            : ab1.k.n === 'R'
              ? `Stehen alle am überstehenden Rand, hebt sich dieser Fuß: der Bau kippt.`
              : `Dieser Fuß hebt ab: der Bau kippt zur anderen Seite.`,
          p.k === 'fundament'
            ? 'Ein größeres Fundament setzen oder die Füße weiter auseinanderstellen.'
            : 'Mit einem Betonfundament verankern.',
          [
            `Kraft im Fuß ${de(ab1.N, 2)} kN (${ab1.k.name || 'Eigengewicht und Menschen'}) – negativ heißt: er zieht nach oben`,
          ],
          1 + -ab1.N
        );
      }
      if (kippt && kippt.u > 1 && !ab1)
        melde(
          p.i,
          'kippt',
          2,
          p.k === 'fundament' ? 'Das Fundament wird umgekippt: zu viel Zug von der Seite.' : `${dieser(p)} kippt um.`,
          p.k === 'fundament'
            ? 'Größer wählen, abspannen oder eine Strebe setzen.'
            : F.istBlock(p)
              ? 'Breiter legen oder die Last in die Mitte bringen.'
              : 'Auf ein Fundament stellen und oben mit Balken und Streben halten.',
          [`Moment ${de(kippt.M, 2)} kNm bei ${de(kippt.N, 1)} kN Auflast – die Kraft läuft neben dem Fuß vorbei`],
          kippt.u
        );
      const sig = Nmax / A,
        zul = W.erdreich;
      if (!g.liegt) e.last = Math.max(e.last, Math.min(sig / zul, 9));
      e.rechnung =
        e.rechnung && !F.istBlock(p)
          ? e.rechnung
          : [
              `Auf dem Boden ${de(Nmax, 1)} kN auf ${de(g.b * 100, 0)} × ${de(g.d * 100, 0)} cm: ${Math.round(sig)} kN/m², gewachsener Boden trägt ${zul}`,
            ];
      const holz = !F.istBlock(p);
      if (sig > zul && !g.liegt) {
        const q = (ARTEN[p.k].Q || []).find(x => Nmax / ((x[0] * x[1]) / 1e4) <= zul);
        melde(
          p.i,
          'boden',
          sig > zul * 1.5 || !holz ? 2 : 1,
          `${dieser(p)} sackt ein: ${Math.round(sig)} kN/m² drücken auf den Boden, ${zul} hält er aus.`,
          holz
            ? 'Ein Fundament daruntersetzen.'
            : q
              ? `${de(q[0], 0)} × ${de(q[1], 0)} cm nehmen.`
              : 'Mehr Füße verteilen die Last.',
          [
            `${de(Nmax, 1)} kN ÷ ${de(A, 3)} m² = ${Math.round(sig)} kN/m² (angenommen: gewachsener Boden, nicht untersucht)`,
          ],
          sig / zul,
          { q: holz ? null : q, fund: holz }
        );
      }
      if (holz && !g.liegt && !S.get(p.i).seil)
        melde(
          p.i,
          'erdreich',
          1,
          g.tief > 0.1
            ? `${dieser(p)} steckt in der Erde und fault dort in wenigen Jahren ab.`
            : `${dieser(p)} steht auf der Erde: das Holz zieht Wasser und fault.`,
          'Auf ein Fundament mit Stützenfuß stellen.',
          ['Holz bleibt nur trocken, wenn sein Fuß eine Handbreit über dem Boden steht.'],
          NaN,
          { fund: true }
        );
      if (p.k === 'fundament' && p.v !== 'platte' && g.tief < 0.75)
        melde(
          p.i,
          'frost',
          1,
          `Das Fundament reicht nur ${Math.round(g.tief * 100)} cm tief: Frost kann es heben.`,
          '80 cm tief gründen.',
          ['Frosttiefe hier 80 cm (im Mittelgebirge besser 100 cm)']
        );
      if (p.k === 'fundament' && p.v === 'platte' && Nmax > 6)
        melde(
          p.i,
          'platte',
          1,
          'Die Gehwegplatte trägt hier viel und ist nicht frostfrei gegründet.',
          'Ein Punktfundament nehmen.',
          [`${de(Nmax, 1)} kN Auflast`]
        );
    }
    // ---- stones lie loose: the load must go through their middle ----
    for (const o of verb) {
      const p = by.get(o.p),
        q = by.get(o.q);
      if (p.k !== 'stein' && q.k !== 'stein') continue;
      if (Math.abs(o.e.n[2]) < 0.7) continue;
      const oben = o.e.n[2] > 0 ? q : p;
      if (K.boden.has(oben.i)) continue; // (let into the ground it cannot tip)
      let schl = null;
      for (const k of GEBR) {
        const { P, M } = kraftAuf({ f: o.f, s: 1 }, k.v),
          N = P[2] * (o.e.n[2] > 0 ? -1 : 1); // pressure between the two (+)
        const u =
          N < 0.002
            ? N < -0.02
              ? 9
              : 0
            : Math.max(Math.abs(dot(M, o.e.e1)) / o.c.b, Math.abs(dot(M, o.e.e2)) / o.c.a) / N / 0.5;
        if (!schl || u > schl.u) schl = { u, N };
      }
      if (schl && schl.u > 1)
        melde(
          oben.i,
          'steinkippt',
          2,
          `${dieser(oben)} kippt vom Stein: der Schwerpunkt liegt neben der Auflage.`,
          'Weiter zur Mitte rücken oder breiter auflegen.',
          [`Auflage ${de(o.c.a * 100, 0)} × ${de(o.c.b * 100, 0)} cm`],
          Math.min(3, schl.u)
        );
    }
    // ---- wobbling: sideways, along both directions ----
    const wackelt = {};
    for (const [w, n, name] of [
      [iX, 0, 'quer'],
      [iY, 1, 'längs'],
    ]) {
      let s = null;
      for (let k = 0; k < FW.KN.length; k++) {
        const N = FW.KN[k];
        if (haengt.has(N.i) || S.get(N.i).seil) continue;
        const z = N.p[2] - boden(N.p[0], N.p[1]);
        if (z < 0.25) continue;
        const u = Math.hypot(RE.X[w][6 * k], RE.X[w][6 * k + 1]),
          v = u / Math.max(0.008, z / W.schwank);
        if (!s || v > s.v) s = { v, u, z, i: N.i };
      }
      if (s) wackelt[n ? 'y' : 'x'] = Object.assign(s, { name });
    }
    for (const n of ['x', 'y']) {
      const s = wackelt[n];
      if (!s || s.v <= 1) continue;
      const stufe = s.v > 2.5 ? 2 : 1,
        rich = n === 'x' ? 'nach links und rechts' : 'nach vorn und hinten';
      gesamt.push({
        k: 'wackelt',
        achse: n,
        stufe,
        i: s.i,
        v: s.v,
        text: `Der Bau ${stufe > 1 ? 'schwankt' : 'wackelt etwas'} ${rich}: oben ${de(s.u * 100, s.u < 0.1 ? 1 : 0)} cm bei Wind und wenn sich Leute bewegen.`,
        hilft: 'Streben zwischen Pfosten und Balken in dieser Richtung setzen – oder eine Platte anschrauben.',
        rechnung: [
          `Seitenkraft: Wind 0,5 kN/m² auf alle Teile und ein Zwanzigstel der Menschen`,
          `in ${de(s.z, 2)} m Höhe sind ${de(Math.max(8, (s.z / W.schwank) * 1000), 0)} mm gut (Höhe ÷ ${W.schwank}), gerechnet ${de(s.u * 1000, 0)} mm`,
        ],
      });
    }
    // ---- as a whole: the middle of the weight over the feet ----
    const abstand = HK.length > 2 ? innen(HK, schwer[0], schwer[1]) : 0;
    if (T.length && HK.length > 2 && abstand < -0.01 && !gesamt.some(g => g.k === 'kippt'))
      gesamt.push({
        k: 'kippt',
        stufe: 2,
        text: `Der Bau kippt um: sein Schwerpunkt liegt ${de(-abstand * 100, 0)} cm neben den Füßen.`,
        hilft: 'Einen Fuß unter die überstehende Seite stellen.',
        rechnung: [`Gewicht ${Math.round(kgAlle)} kg, Schwerpunkt bei ${de(schwer[0], 2)} / ${de(schwer[1], 2)} m`],
      });
    // ---- parts that sit inside one another; heights without a railing ----
    for (const e of K.K) {
      if (e.tief < 0.03) continue;
      const p = by.get(e.p),
        q = by.get(e.q),
        P = [p, q];
      if (
        P.some(x =>
          [
            'strebe',
            'seil',
            'haengesteg',
            'gelaender',
            'treppe',
            'leiter',
            'erde',
            'wasser',
            'fundament',
            'rund',
          ].includes(x.k)
        )
      )
        continue;
      // (a bar cut askew at its end touches with a corner: that is its joint)
      if (P.some(x => F.istStab(x) && !F.steht(x) && !F.liegt(x))) continue;
      const kl = F.volumen(p) < F.volumen(q) ? p : q,
        gr = kl === p ? q : p;
      melde(
        kl.i,
        'steckt',
        e.tief > 0.06 ? 2 : 1,
        `${dieser(kl)} steckt ${de(e.tief * 100, 0)} cm tief in ${{ der: 'einem', die: 'einer', das: 'einem' }[ARTEN[gr.k].der]} ${nameVon(gr)}.`,
        'Obendrauf oder daneben setzen – oder beide Hölzer zur Hälfte ausklinken (überblatten).',
        [],
        NaN,
        { mit: gr.i }
      );
    }
    for (const I of flInfo.values()) {
      if (!I.geh) continue;
      const r = R.get(I.p.i),
        z = F.kaesten(I.p)[0].c[2] - boden(r.a[0], r.a[1]);
      if (z < 1) continue;
      const offen = offeneKante(I.p, T, by, z);
      if (offen > 0.9)
        gesamt.push({
          k: 'absturz',
          stufe: 1,
          i: I.p.i,
          text: `${de(z, 1)} m hoch und ${de(offen, 1)} m Kante ohne Geländer.`,
          hilft: 'Ab 1 m Höhe ein Geländer setzen, 90 cm hoch, Stäbe höchstens 12 cm auseinander.',
          rechnung: ['Thüringer Bauordnung: Umwehrung ab 1 m Absturzhöhe (Hinweis, keine Rechtsberatung)'],
          recht: true,
        });
    }
    // ---- the sum ----
    let stufe = 0;
    for (const e of E.values()) {
      e.L.sort((a, b) => b.stufe - a.stufe);
      stufe = Math.max(stufe, e.stufe);
    }
    // (a part held by nothing makes the whole red, a missing railing only yellow)
    for (const g of gesamt) stufe = Math.max(stufe, g.stufe);
    gesamt.sort((a, b) => b.stufe - a.stufe);
    let nmax = 0;
    for (const g of beschwert) nmax = Math.max(nmax, kraftAuf({ f: g.f, s: 1 }, GEBR[0].v).P[2]);
    return {
      stufe,
      teile: E,
      gesamt,
      wackelt,
      kraefte,
      seile,
      fakten: {
        kg: Math.round(kgAlle),
        schwer,
        abstand,
        fuesse: HK,
        nmax,
        teile: L.length,
        verbindungen: K.K.length,
        unbekannte: RE.N,
        locker: RE.locker,
        nutz,
      },
      kontakte: K,
      getragen: ok,
      // for the plan and the lists: how much a joint must take (kN, across and apart)
      verbindung: e => {
        let q = 0,
          z = 0;
        for (const o of verb)
          if (o.e === e)
            for (const k of KOMBI) {
              const { P } = kraftAuf({ f: o.f, s: 1 }, k.v),
                n = dot(P, o.e.n);
              q = Math.max(q, len(sub(P, mul(o.e.n, n))));
              z = Math.max(z, n);
            }
        return { quer: q, zug: z };
      },
      ms: typeof performance !== 'undefined' ? +(performance.now() - t0).toFixed(1) : 0,
    };
  }
  // what is carried only by ropes: it may swing
  function haengendes(T, by, K, ok, rolle) {
    const fest = new Set(),
      Q = [];
    for (const p of T)
      if (K.boden.has(p.i) && p.k !== 'seil') {
        fest.add(p.i);
        Q.push(p.i);
      }
    while (Q.length) {
      const i = Q.pop();
      for (const e of K.an.get(i) || []) {
        const j = F.andere(e, i);
        if (fest.has(j) || !ok.has(j) || by.get(j).k === 'seil' || by.get(j).k === 'haengesteg') continue;
        fest.add(j);
        Q.push(j);
      }
    }
    return new Set(T.map(p => p.i).filter(i => !fest.has(i) && rolle.get(i)));
  }
  // the length of a deck's edge with nothing beside it: no railing, no other deck, no wall, no stairs
  function offeneKante(p, T, by, z) {
    const r = F.rahmen(p),
      hb = p.q[0] / 200,
      E4 = [
        [0, -hb, r.L, -hb, mul(r.v, -1)],
        [r.L, -hb, r.L, hb, r.u],
        [0, hb, r.L, hb, r.v],
        [0, -hb, 0, hb, mul(r.u, -1)],
      ];
    const K = T.filter(q => q !== p).flatMap(q => F.kaesten(q).map(b => ({ b, q })));
    let offen = 0;
    for (const [t0, s0, t1, s1, n] of E4) {
      const l = Math.hypot(t1 - t0, s1 - s0),
        k = Math.max(1, Math.round(l / 0.25));
      for (let i = 0; i < k; i++) {
        const x = (i + 0.5) / k,
          c = add(add(r.a, mul(r.u, t0 + (t1 - t0) * x)), mul(r.v, s0 + (s1 - s0) * x)),
          in_ = (d, h, m) => {
            const q = add(add(c, mul(n, d)), [0, 0, h]);
            return K.some(({ b }) => {
              const e = sub(q, b.c);
              return (
                Math.abs(dot(e, b.u)) < b.hu + m && Math.abs(dot(e, b.v)) < b.hv + m && Math.abs(dot(e, b.w)) < b.hw + m
              );
            });
          };
        // something at hip height within 20 cm of the edge, or a floor going on beyond it
        if (in_(-0.08, 0.5, 0.12) || in_(0.08, 0.5, 0.12) || in_(0.15, 0, 0.08) || in_(0.3, -0.12, 0.1)) continue;
        const st = T.some(
          q =>
            (q.k === 'treppe' || q.k === 'leiter' || q.k === 'haengesteg') &&
            [q.a, q.b].some(
              e => Math.abs(e[2] - c[2]) < 0.25 && Math.hypot(e[0] - c[0], e[1] - c[1]) < q.q[0] / 200 + 0.15
            )
        );
        if (!st) offen += l / k;
      }
    }
    return offen;
  }
  F.EXT.pruefe = pruefe;
  return { W, pruefe, loese, fachwerk, schnitt, knickzahl, seilZul, groesser, huellkurve, innen, FALL };
})();
if (typeof window !== 'undefined') window.GBFREISTATIK = GBFREISTATIK;
