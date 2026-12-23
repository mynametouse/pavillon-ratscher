// ===================== natur-linien 1: hedges, fences and walls that follow a curve as one thing (GBLINIE, pure) =====================
// Falko, 22.12.2026: „… Zäune … letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch organische
// Strukturen“. A fence is set as one really sets it: posts at the distances of the trade, straight fields between them – on a bend shorter
// ones, so that it reads as a curve –, a gate or a gap wherever it is wanted; what really bends (woven willow, pales on wire) bends.
//   GBLINIE.SORTEN                { typen, klein, ganz } for gb_mehr_formen.js: hecke-frei, zaun-frei, mauer-frei and how each is built
//   GBLINIE.linie(f, q)           the line as a way: { L points, S metres at each, G its length, at(s) → { x, y, tx, ty, nx, ny } }
//   GBLINIE.posten(W, { feld, winkel, stich, tor: [s, w] }) → [{ s, x, y, tx, ty, art }] the posts; art: '' | 'ende' | 'ecke' | 'tor'
//   GBLINIE.ZAEUNE                the kinds of fence: { id: { name, text, h, feld … } }
// Its parts are nets (gb_bau.js K.netz) with a colour at every corner (each pale, each rod, each tuft of leaves its own), merged by material: a
// fence is one to three draw calls. ln_… are the materials of gb_linie_bild.js. Deterministic: the same line always looks the same.
import { GBFORM } from './gb_form.js';
import { GBWEG } from './gb_weg.js';
import { LINIENZAEUNE } from './gb_linie_zaeune.js';
import { LINIENMAUER } from './gb_linie_mauer.js';
import { LINIENBUSCH } from './gb_linie_busch.js';
import { LINIENFARN } from './gb_linie_farn.js';
import { LINIENLAVENDEL } from './gb_linie_lavendel.js';
export const GBLINIE = (() => {
  const TAU = Math.PI * 2,
    rnd = GBFORM.rnd,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
    mal = (a, f) => [a[0] * f, a[1] * f, a[2] * f],
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100,
    pm = (i, k) => rnd(i, k) * 2 - 1; // −1 … 1

  // ---------------------------------------------------------------- the line ----------------------------------------------------------------
  // an: how its ends meet others (gb_linie_stoss.js): cut back by s metres, led on to the point q; vorn: how much longer it is at its beginning
  function gestutzt(L, an) {
    let P = L.map(p => [p[0], p[1]]),
      vorn = 0;
    for (const k of ['a', 'e']) {
      const z = an[k];
      if (!z) continue;
      if (k === 'e') P.reverse();
      let r = z.s || 0;
      while (r > 0 && P.length > 1) {
        const d = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
        if (d > r || P.length === 2) {
          const t = Math.min(0.98, r / (d || 1));
          P[0] = [mix(P[0][0], P[1][0], t), mix(P[0][1], P[1][1], t)];
          r = 0;
        } else {
          P.shift();
          r -= d;
        }
      }
      let l = 0;
      if (z.q) {
        l = Math.hypot(z.q[0] - P[0][0], z.q[1] - P[0][1]);
        if (l > 0.02) {
          // (a long piece in steps: the ground is asked at every point)
          const A = P[0],
            n = Math.max(1, Math.round(l / 0.1));
          for (let i = 1; i <= n; i++) P.unshift([mix(A[0], z.q[0], i / n), mix(A[1], z.q[1], i / n)]);
        }
      }
      if (k === 'a') vorn = l - (z.s || 0);
      if (k === 'e') P.reverse();
    }
    return { P, vorn };
  }
  function linie(f, q = 0.1, an = null) {
    const Z = an && (an.a || an.e) ? gestutzt(GBFORM.kurve(f.p, false, q), an) : null,
      L = Z ? Z.P : GBFORM.kurve(f.p, false, q),
      S = [0];
    for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const G = S[S.length - 1],
      n = L.length;
    // the direction at every point: the mean of the two pieces beside it, at a sharp corner the piece's own
    const richt = i => {
      const a = L[Math.max(0, i - 1)],
        b = L[Math.min(n - 1, i + 1)],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    };
    const T = L.map((_, i) => richt(i));
    let zuletzt = 0;
    function at(s) {
      const v = clamp(s, 0, G);
      // (from where it was asked last: the next place is mostly close by, before or behind)
      let i = zuletzt;
      while (i > 0 && S[i] > v) i--;
      while (i < n - 2 && S[i + 1] < v) i++;
      zuletzt = i;
      const d = S[i + 1] - S[i] || 1,
        t = (v - S[i]) / d;
      let tx = mix(T[i][0], T[i + 1][0], t),
        ty = mix(T[i][1], T[i + 1][1], t);
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      // beyond its ends the line runs on straight
      const u = s - v,
        q = {
          x: mix(L[i][0], L[i + 1][0], t) + tx * u,
          y: mix(L[i][1], L[i + 1][1], t) + ty * u,
          tx,
          ty,
          nx: -ty,
          ny: tx,
        };
      // (cut askew where it ends at a wall: its left turns into the wall's direction over the last piece)
      for (const [k, w] of [
        ['a', v],
        ['e', G - v],
      ]) {
        const n = an && an[k] && an[k].n;
        if (!n || w > 0.6) continue;
        const f = (1 - w / 0.6) ** 2 * (1 + (2 * w) / 0.6);
        q.nx = mix(q.nx, n[0], f);
        q.ny = mix(q.ny, n[1], f);
      }
      return q;
    }
    // how much it bends (radians a metre), over a window of 60 cm
    const kr = s => {
      const a = at(Math.max(0, s - 0.3)),
        b = at(Math.min(G, s + 0.3)),
        w = Math.atan2(a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty),
        d = Math.min(G, s + 0.3) - Math.max(0, s - 0.3) || 1;
      return Math.abs(w) / d;
    };
    // where the hand set a sharp corner
    const ecken = f.p
      .slice(1, -1)
      .filter(p => p[2] === 1)
      .map(p => {
        let b = 0,
          bd = 1e9;
        L.forEach((z, i) => {
          const d = Math.hypot(z[0] - p[0], z[1] - p[1]);
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        return S[b];
      });
    // how far along the line the place next to (x, y) is
    const nah = (x, y) => {
      let b = 0,
        bd = 1e9;
      L.forEach((q, i) => {
        const d = Math.hypot(q[0] - x, q[1] - y);
        if (d < bd) {
          bd = d;
          b = i;
        }
      });
      return S[b];
    };
    return { L, S, G, at, kr, ecken, nah, vorn: Z ? Z.vorn : 0 };
  }
  // the posts: no field longer than `feld`, none turning by more than `winkel` (radians) or leaving the line by more than `stich`; the fields
  // of a stretch grow shorter smoothly where it bends. A post at both ends, at every sharp corner, one at each side of the gate.
  function posten(W, o = {}) {
    const feld = o.feld || 2,
      winkel = o.winkel || 0.3,
      stich = o.stich || 0.06,
      G = W.G,
      tor = o.tor && G > o.tor[1] + 0.6 ? [clamp(o.tor[0] - o.tor[1] / 2, 0, G - o.tor[1]), 0] : null;
    if (tor) {
      tor[1] = tor[0] + o.tor[1];
      // a gate at an end begins at the end post
      if (tor[0] < 0.35) {
        tor[1] -= tor[0];
        tor[0] = 0;
      } else if (G - tor[1] < 0.35) {
        tor[0] += G - tor[1];
        tor[1] = G;
      }
    }
    const F = new Map([
      [0, 'ende'],
      [G, 'ende'],
    ]);
    for (const e of W.ecken)
      if (e > 0.3 && e < G - 0.3 && !(tor && e > tor[0] - 0.3 && e < tor[1] + 0.3)) F.set(e, 'ecke');
    if (tor) for (const e of tor) F.set(e, 'tor');
    // … and where another fence begins at it
    for (const e of o.fest || [])
      if (
        e > 0.25 &&
        e < G - 0.25 &&
        ![...F.keys()].some(v => Math.abs(v - e) < 0.12) &&
        !(tor && e > tor[0] && e < tor[1])
      )
        F.set(e, 'ecke');
    const fest = [...F.keys()].sort((a, b) => a - b),
      dicht = s => {
        const k = W.kr(s);
        return Math.max(1 / feld, k / winkel, Math.sqrt(k / (8 * stich)));
      },
      out = [];
    const setz = (s, art) => out.push(Object.assign({ s, art }, W.at(s)));
    for (let i = 0; i < fest.length; i++) {
      setz(fest[i], F.get(fest[i]));
      if (i === fest.length - 1) break;
      const a = fest[i],
        b = fest[i + 1];
      if (tor && a === tor[0]) continue; // the gate's own width
      const m = Math.max(2, Math.ceil((b - a) / 0.1)),
        I = [0];
      for (let j = 0; j < m; j++) I.push(I[j] + (dicht(a + ((b - a) * (j + 0.5)) / m) * (b - a)) / m);
      const n = Math.max(1, Math.ceil(I[m] - 0.02));
      for (let q = 1, j = 0; q < n; q++) {
        const z = (I[m] * q) / n;
        while (I[j + 1] < z) j++;
        setz(a + ((b - a) * (j + (z - I[j]) / (I[j + 1] - I[j] || 1))) / m, '');
      }
    }
    return Object.assign(out, { tor });
  }

  // ---------------------------------------------------------------- nets ----------------------------------------------------------------
  const netz = () => ({ p: [], n: [], t: [], c: [] });
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    eins = a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  function ecke(N, p, n, t, c) {
    N.p.push(p[0], p[2], -p[1]);
    N.n.push(n[0], n[2], -n[1]);
    N.t.push(t[0], t[1]);
    N.c.push(c[0], c[1], c[2]);
  }
  // a body of rings: R[i] = its corners [[x, y, z] …], counter-clockwise round the way from ring to ring. o: { rund (smooth), uv(i, j) with
  // j up to the ring's length, farbe(i, j), zu: [the first, the last end closed], stirn: the ends' colour }
  function loft(N, R, o) {
    const n = R[0].length,
      m = R.length,
      M = R.map(q => [0, 1, 2].map(c => q.reduce((s, p) => s + p[c], 0) / n)),
      glatt = (i, j) => eins(minus(R[i][j], M[i]));
    for (let i = 0; i < m - 1; i++)
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n,
          a = R[i][j],
          b = R[i][k],
          c = R[i + 1][k],
          d = R[i + 1][j],
          e = kreuz(minus(c, a), minus(d, b)),
          l = Math.hypot(e[0], e[1], e[2]);
        if (l < 1e-9) continue;
        const f = o.rund ? null : [e[0] / l, e[1] / l, e[2] / l],
          na = f || glatt(i, j),
          nb = f || glatt(i, k),
          nc = f || (i + 1 === m - 1 && o.spitz ? nb : glatt(i + 1, k)),
          nd = f || (i + 1 === m - 1 && o.spitz ? na : glatt(i + 1, j)),
          ta = o.uv(i, j, j),
          tb = o.uv(i, j + 1, j),
          tc = o.uv(i + 1, j + 1, j),
          td = o.uv(i + 1, j, j),
          ca = o.farbe(i, j),
          cb = o.farbe(i, k),
          cc = o.farbe(i + 1, k),
          cd = o.farbe(i + 1, j);
        ecke(N, a, na, ta, ca);
        ecke(N, b, nb, tb, cb);
        ecke(N, c, nc, tc, cc);
        if (!(o.spitz && i + 1 === m - 1)) {
          ecke(N, a, na, ta, ca);
          ecke(N, c, nc, tc, cc);
          ecke(N, d, nd, td, cd);
        }
      }
    for (const e of [0, 1]) {
      if (!(o.zu && o.zu[e])) continue;
      const i = e ? m - 1 : 0,
        q = R[i],
        v = eins(kreuz(minus(q[1], q[0]), minus(q[2], q[0]))),
        w = eins(minus(M[Math.min(m - 1, i + 1)], M[Math.max(0, i - 1)])),
        s = v[0] * w[0] + v[1] * w[1] + v[2] * w[2] > 0 === !!e ? 1 : -1,
        f = mal(v, s),
        u0 = o.uv(i, 0, 0),
        c = o.stirn || o.farbe(i, 0),
        tt = p => [u0[0] + (p[0] - q[0][0]) * 0.7 + (p[1] - q[0][1]) * 0.7, u0[1] + (p[2] - q[0][2])];
      for (let j = 1; j < n - 1; j++) {
        const L = s > 0 === (e === 1) || true ? (e ? [q[0], q[j], q[j + 1]] : [q[0], q[j + 1], q[j]]) : [];
        for (const p of L) ecke(N, p, f, tt(p), c);
      }
    }
  }
  // a round bar along points P with the radii R (a list or one number), n sides; uv: v along it in metres, u round it; kr: how knobbly
  function rohr(N, P, R, o = {}) {
    const n = o.n || 6,
      m = P.length,
      rad = i => (Array.isArray(R) ? R[i] : R),
      ringe = [];
    let v = o.v || 0,
      quer = null;
    const V = [];
    for (let i = 0; i < m; i++) {
      const d = eins(minus(P[Math.min(m - 1, i + 1)], P[Math.max(0, i - 1)]));
      if (i) v += Math.hypot(...minus(P[i], P[i - 1]));
      V.push(v);
      // the ring's frame carried along the bar
      if (!quer) quer = Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
      const b = eins(kreuz(d, quer)),
        a = eins(kreuz(b, d));
      quer = a;
      const q = [];
      for (let j = 0; j < n; j++) {
        const w = (TAU * j) / n + (o.dreh || 0),
          r = rad(i) * (1 + (o.kr || 0) * pm(j * 3.1 + i * 7.7, (o.k || 0) + 5));
        q.push([0, 1, 2].map(c => P[i][c] + (a[c] * Math.cos(w) + b[c] * Math.sin(w)) * r));
      }
      ringe.push(q);
    }
    const um = (o.um || 1) * TAU * (Array.isArray(R) ? R[0] : R);
    loft(N, ringe, {
      rund: true,
      zu: o.zu || [true, true],
      stirn: o.stirn,
      spitz: o.spitz,
      uv: (i, j) => [(o.u || 0) + (um * j) / n, V[i] * (o.lang || 1)],
      farbe: o.farbe || (() => o.ton || [1, 1, 1]),
    });
  }
  // a net becomes a part of the thing
  function teil(K, m, N, x = {}) {
    const n = N.p.length / 3;
    if (!n) return null;
    const pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      tri = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      tri[i] = i;
      pos[i * 3] = N.p[i * 3];
      pos[i * 3 + 1] = -N.p[i * 3 + 2];
      pos[i * 3 + 2] = N.p[i * 3 + 1];
      nor[i * 3] = N.n[i * 3];
      nor[i * 3 + 1] = -N.n[i * 3 + 2];
      nor[i * 3 + 2] = N.n[i * 3 + 1];
    }
    const p = { pos, tri, nor, uv: new Float32Array(N.t), c: new Float32Array(N.c), ...x };
    K.netz(m, p);
    return K.P[K.P.length - 1];
  }

  // ---------------------------------------------------------------- wood ----------------------------------------------------------------
  // The picture of ln_holz is weathered boards, nine a metre (tex/deck, CC0): a pale takes the middle of one board, a round post the
  // joints between them as its drying cracks. A colour is a factor on it (its mean: 0.16, 0.14, 0.11 – grey, dark).
  const BRETT = [0.0615, 0.1807, 0.2949, 0.4033, 0.5088, 0.6113, 0.7187, 0.8281, 0.9424];
  const HOLZ = {
    // two tones a pale lies between, the tone of a fresh cut
    grau: [
      [1.95, 2.02, 2.15],
      [1.75, 1.5, 1.24],
      [2.2, 1.95, 1.65],
    ],
    neu: [
      [2.75, 2.1, 1.3],
      [2.35, 1.62, 0.95],
      [3, 2.35, 1.5],
    ],
    moos: [
      [1.35, 1.5, 1.42],
      [1.3, 1.22, 0.95],
      [1.7, 1.6, 1.3],
    ],
  };
  const ton = (k, a, h = 0.22) => {
    const H = HOLZ[a] || HOLZ.grau;
    return mal(mix3(H[0], H[1], Math.pow(rnd(k, 31), 1.4)), 1 - h / 2 + h * rnd(k, 32));
  };
  // a split or sawn piece standing on (x, y): Q its section [[along, across] …] counter-clockwise, H its height; it leans, bends and twists a
  // little (o.schief, o.krumm, o.dreh), its head: kopf(a, b) → how much lower the head is at that corner of the section
  // (a section given the other way round is turned)
  const linksrum = Q =>
    Q.reduce((s, a, i) => s + a[0] * Q[(i + 1) % Q.length][1] - Q[(i + 1) % Q.length][0] * a[1], 0) < 0
      ? Q.slice().reverse()
      : Q;
  function scheit(N, q, Q0, H, k, o) {
    const Q = linksrum(Q0);
    const zf = o.z0 ?? -0.03,
      h = H - zf,
      St = o.stufen || [0, 0.45, 1],
      lt = pm(k, 11) * (o.schief ?? 0.018), // leaning along the fence and across it
      ln = pm(k, 12) * (o.schief ?? 0.018) * 0.6 + (o.neig || 0),
      kt = pm(k, 13) * (o.krumm ?? 0.006),
      kn = pm(k, 14) * (o.krumm ?? 0.006),
      dw = pm(k, 15) * (o.dreh ?? 0.06),
      bi = Math.floor(rnd(k, 16) * 9),
      v0 = rnd(k, 17),
      c0 = o.ton,
      fuss = o.fuss || 0.62,
      z = o.weit || 0; // out from the line
    const R = St.map((t, i) => {
      const w = dw * t,
        cs = Math.cos(w),
        sn = Math.sin(w),
        bg = Math.sin(Math.PI * t),
        oben = i === St.length - 1;
      return Q.map(([a, c]) => {
        const ff = 1 - (o.duenn || 0) * t,
          A = (a * cs - c * sn) * ff + lt * h * t + kt * bg,
          C = (a * sn + c * cs) * ff + ln * h * t + kn * bg + z,
          zz = zf + h * t - (oben && o.kopf ? o.kopf(a, c) : 0);
        return [q.x + q.tx * A + q.nx * C, q.y + q.ty * A + q.ny * C, zz];
      });
    });
    const nq = Q.length,
      br = Q.map((e, j) => Math.min(0.086, Math.hypot(Q[(j + 1) % nq][0] - e[0], Q[(j + 1) % nq][1] - e[1])) / 2);
    loft(N, R, {
      // each face lies within one board of the picture
      uv: (i, j, f) => [
        BRETT[(bi + f) % 9] + (j === f ? -1 : 1) * br[f],
        v0 + zf + h * St[i] - (i === St.length - 1 && o.kopf ? o.kopf(...Q[j % nq]) : 0),
      ],
      // darker and earthier at the foot, bleached at the head; each face a touch of its own
      farbe: (i, j) => {
        const t = St[i];
        return mal(
          c0,
          (t < 0.2 ? mix(fuss, 1, t / 0.2) : mix(1, 1.1, (t - 0.2) / 0.8)) * (0.93 + 0.14 * rnd(k + j, 18))
        );
      },
      zu: [false, !o.spitz],
      spitz: o.spitz,
      stirn: o.stirn || mal(c0, 1.18),
    });
  }
  // a round post: barked or peeled, a little crooked and leaning, its head sawn on the slant or hewn to a point
  function rundpfosten(N, q, H, r, k, o = {}) {
    const zf = -0.05,
      n = o.n || 9,
      St = o.spitz ? [0, 0.32, 0.68, 1 - (r * 2.1) / (H - zf), 1] : [0, 0.33, 0.7, 1],
      lt = pm(k, 11) * (o.schief ?? 0.02),
      ln = pm(k, 12) * (o.schief ?? 0.02),
      c0 = o.ton || ton(k, o.alter),
      sg = rnd(k, 19) * TAU, // the way its head slopes
      u0 = rnd(k, 20),
      R = St.map((t, i) => {
        const kopf = i === St.length - 1,
          m = [pm(k + i, 21) * r * 0.16 * (i ? 1 : 0), pm(k + i, 22) * r * 0.16 * (i ? 1 : 0)],
          rr = (o.spitz && kopf ? r * 0.16 : r) * (1.06 - 0.12 * t);
        return Array.from({ length: n }, (_, j) => {
          const w = (TAU * j) / n,
            f = rr * (1 + 0.07 * pm(j * 1.7 + i * 0.4, k + 23)),
            A = Math.cos(w) * f + m[0] + lt * (H - zf) * t,
            C = Math.sin(w) * f + m[1] + ln * (H - zf) * t + (o.weit || 0),
            z = zf + (H - zf) * t - (kopf && !o.spitz ? (0.5 + 0.5 * Math.cos(w - sg)) * r * (o.schraeg ?? 0.55) : 0);
          return [q.x + q.tx * A + q.nx * C, q.y + q.ty * A + q.ny * C, z];
        });
      });
    loft(N, R, {
      rund: true,
      uv: (i, j) => [u0 + (j / n) * TAU * r * (o.um || 1), u0 * 3 + (zf + (H - zf) * St[i]) * (o.lang || 1)],
      farbe: (i, j) => mal(c0, (i ? 1 : 0.6) * (0.92 + 0.16 * rnd(k + j * 2.3, 24)) * (St[i] > 0.9 ? 1.06 : 1)),
      zu: [false, true],
      stirn: o.stirn || mal(HOLZ.grau[2], 0.95),
    });
  }
  // a sawn or split bar from A to B ([x, y, z]), section b × h (or corners Q [[across, up] …]); ends thinner by `spitz`, hanging through by `durch`
  function riegel(N, A, B, k, o) {
    const d = minus(B, A),
      l = Math.hypot(...d),
      e = mal(d, 1 / l),
      quer = eins(kreuz(Math.abs(e[2]) > 0.97 ? [0, 1, 0] : [0, 0, 1], e)),
      hoch = kreuz(e, quer),
      b = o.b / 2,
      h = o.h / 2,
      Q = linksrum(
        o.Q || [
          [-b, -h],
          [b, -h],
          [b, h],
          [-b, h],
        ]
      ),
      St = o.stufen || [0, 1],
      br = BRETT[Math.floor(rnd(k, 16) * 9)],
      v0 = rnd(k, 17),
      c0 = o.ton,
      // the ring counter-clockwise round the way: across × up = the way
      R = St.map((t, i) => {
        const f = 1 - (o.spitz || 0) * Math.pow(Math.abs(2 * t - 1), 6),
          s = 4 * t * (1 - t),
          j = (q, w) => pm(k + i * 1.9 + q, 25) * w * (o.rauh || 0);
        return Q.map(([a, c], q) =>
          [0, 1, 2].map(
            x =>
              A[x] +
              d[x] * t +
              quer[x] * -(a * f + j(q, 1)) +
              hoch[x] * (c * f + j(q + 9, 1)) +
              (x === 2 ? -(o.durch || 0) * s : 0) +
              quer[x] * (o.krumm || 0) * s * pm(k, 26)
          )
        ).reverse();
      });
    const n = Q.length,
      lauf = [0];
    for (let j = 0; j < n; j++)
      lauf.push(lauf[j] + Math.hypot(Q[(j + 1) % n][0] - Q[j][0], Q[(j + 1) % n][1] - Q[j][1]));
    const ku = Math.min(1, 0.09 / (o.rund ? lauf[n] : Math.max(o.b, o.h)));
    loft(N, R, {
      rund: o.rund,
      uv: (i, j) =>
        o.rund
          ? [br + lauf[j], v0 + l * St[i]]
          : [br + (j % 2 ? 1 : -1) * 0.5 * Math.max(o.b, o.h) * ku, v0 + l * St[i]],
      farbe: (i, j) => mal(c0, 0.92 + 0.16 * rnd(k + j + i * 0.7, 27)),
      zu: [true, true],
      stirn: o.stirn || mal(c0, 0.8),
    });
  }

  // a board standing on q: outline of its head from right to left [[along, up] …] above the shoulders, thickness d outwards from `weit`
  function latte(N, q, b, d, H, kopf, k, o) {
    const lt = pm(k, 11) * (o.schief ?? 0.012),
      ln = pm(k, 12) * 0.006,
      zf = o.z0 ?? 0.05,
      br = BRETT[Math.floor(rnd(k, 16) * 9)],
      v0 = rnd(k, 17),
      ku = Math.min(1, 0.088 / b),
      c0 = o.ton,
      sch = H - Math.max(...kopf.map(e => e[1])) + Math.min(...kopf.map(e => e[1])),
      P = (a, c, z) => {
        const A = a + lt * (z - zf),
          C = c + ln * (z - zf);
        return [q.x + q.tx * A + q.nx * C, q.y + q.ty * A + q.ny * C, z];
      },
      f = z => mal(c0, z < zf + 0.28 ? mix(o.fuss || 0.66, 1, (z - zf) / 0.28) : 1 + 0.1 * ((z - zf) / (H - zf))),
      Z = [zf, Math.min(sch - 0.02, zf + 0.28), sch],
      top = kopf.map(e => [e[0], sch + e[1] - Math.min(...kopf.map(x => x[1]))]),
      hell = 0.94 + 0.12 * rnd(k, 33),
      dn = [q.nx, q.ny, 0],
      tn = [q.tx, q.ty, 0];
    const tri = (n, L, h) => {
      for (const e of L) ecke(N, P(e[0], e[1], e[2]), n, [br + e[0] * ku, v0 + e[2]], mal(f(e[2]), h));
    };
    for (const s of [1, -1]) {
      const c = o.weit + (s > 0 ? d : 0),
        n = s > 0 ? dn : mal(dn, -1),
        // seen from outside: left is +along for the front
        E = (a, z) => [a, c, z],
        l = -b / 2,
        r = b / 2,
        quad = (z0, z1) => {
          const A = E(l, z0),
            B = E(r, z0),
            C = E(r, z1),
            D = E(l, z1);
          // the front looks along +n: its corners run the other way round
          if (s > 0) {
            tri(n, [B, A, D], hell);
            tri(n, [B, D, C], hell);
          } else {
            tri(n, [A, B, C], hell * 0.96);
            tri(n, [A, C, D], hell * 0.96);
          }
        };
      quad(Z[0], Z[1]);
      quad(Z[1], Z[2]);
      for (let i = 1; i < top.length - 1; i++) {
        const A = E(...top[0]),
          B = E(...top[i]),
          C = E(...top[i + 1]);
        tri(n, s > 0 ? [A, C, B] : [A, B, C], hell);
      }
    }
    // the edges: both sides, the head
    const rand = [[b / 2, Z[0]], [b / 2, Z[1]], ...top, [-b / 2, Z[1]], [-b / 2, Z[0]]];
    for (let i = 0; i < rand.length - 1; i++) {
      const [a0, z0] = rand[i],
        [a1, z1] = rand[i + 1],
        l = Math.hypot(a1 - a0, z1 - z0);
      if (l < 1e-4) continue;
      const n = [(tn[0] * (z1 - z0)) / l, (tn[1] * (z1 - z0)) / l, -(a1 - a0) / l],
        A = [a0, o.weit, z0],
        B = [a0, o.weit + d, z0],
        C = [a1, o.weit + d, z1],
        D = [a1, o.weit, z1];
      tri(n, [A, B, C], 0.88);
      tri(n, [A, C, D], 0.88);
    }
  }
  // the heads of a nail: dark, a finger's breadth from the edge (a at along a, z up, on the face at `weit`)
  function nagel(N, q, a, z, weit, r = 0.0042) {
    const P = (x, y) => [q.x + q.tx * (a + x) + q.nx * weit, q.y + q.ty * (a + x) + q.ny * weit, z + y],
      n = [q.nx, q.ny, 0],
      c = [0.5, 0.52, 0.6];
    for (const L of [
      [
        [r, 0],
        [0, r],
        [0, -r],
      ],
      [
        [-r, 0],
        [0, -r],
        [0, r],
      ],
    ])
      for (const e of L.slice().reverse()) ecke(N, P(...e), n, [0.18, 0.5], c);
  }

  // ---------------------------------------------------------------- the kinds of fence ----------------------------------------------------------------
  // feld: the longest field (m), winkel: how much one may turn, b: how deep the fence stands; bau(K, X): X = { W the way, P its posts, FE its
  // fields [{ a, b, L, at(u) }], o, h, alter, N(m) the net of a material and phase }
  const m1 = v => Math.round(v * 10) / 10;
  // the head line of a fence runs a hand up and down along its way – nobody sets it with a laser
  const welle = (s, k) => 0.016 * GBFORM.welle(s * 1.1, k);
  const FUSS = { grau: 0.62, neu: 0.8, moos: 0.55 };
  // the row of upright pieces in a field: the middle of each and its seed; step: from middle to middle
  function reihe(F, step, streu, tu) {
    const n = Math.max(1, Math.round(F.L / step));
    for (let j = 0; j < n; j++) {
      const k = F.i * 97 + j;
      tu(F.at(((j + 0.5 + pm(k, 41) * streu) * F.L) / n), k, j, n);
    }
    return n;
  }
  const ZAEUNE = {
    kastanie: {
      name: 'Kastanienstaketen',
      hm: [0.6, 1, 1.4], // how high: least, usual, greatest
      std: 0.5, // hours a metre
      text: 'Gespaltene Kastanie an Draht gerollt: folgt jeder Biegung und jeder Mulde.',
      feld: 2.1,
      winkel: 0.42,
      stich: 0.09,
      bau(K, X) {
        const { W, P, FE, h, alter } = X,
          holz = X.N('ln_holz', 3),
          draht = X.N('ln_holz', 2),
          pf = X.N('ln_rinde', 1);
        for (const p of P)
          rundpfosten(
            pf,
            p,
            h + 0.05 + 0.04 * pm(p.s * 3, 1),
            p.art === 'tor' ? 0.056 : 0.044 + 0.006 * rnd(p.s, 2),
            300 + p.s * 7,
            {
              weit: -0.075,
              ton: mix3([0.62, 0.52, 0.55], [0.85, 0.75, 0.85], rnd(p.s, 3)),
              um: 1.7,
              lang: 1.4,
              schief: 0.03,
            }
          );
        let n = 0;
        const Z = h > 1.15 ? [0.2, h * 0.5, h - 0.24] : [0.21, h - 0.24];
        for (const F of FE) {
          const S = [];
          n += reihe(F, 0.083, 0.16, (q, k) => {
            const b = 0.026 + 0.018 * rnd(k, 42),
              d = 0.012 + 0.01 * rnd(k, 43),
              H = h + welle(q.s, 5) + 0.035 * pm(k, 44) - (rnd(k, 45) < 0.07 ? 0.07 * rnd(k, 46) : 0),
              // split: five uneven corners, never a sawn edge
              Q = [
                [-b / 2, -d * (0.3 + 0.3 * rnd(k, 47))],
                [b / 2, -d * (0.25 + 0.35 * rnd(k, 48))],
                [b * (0.36 + 0.1 * rnd(k, 49)), d * (0.1 + 0.4 * rnd(k, 50))],
                [b * 0.35 * pm(k, 51), d * (0.5 + 0.25 * rnd(k, 52))],
                [-b * (0.38 + 0.1 * rnd(k, 53)), d * 0.3 * rnd(k, 54)],
              ],
              sp = pm(k, 55) * b * 0.55;
            scheit(holz, q, Q, H, k, {
              ton: ton(k, alter),
              fuss: FUSS[alter],
              schief: 0.03,
              krumm: 0.013,
              dreh: 0.35,
              stufen: [0, 0.4, 0.78, 1],
              duenn: 0.12,
              // hewn on both sides to a point beside the middle
              kopf: a => Math.abs(a - sp) * 2.3 + 0.004,
            });
            S.push([q, d]);
          });
          // two strands twisted round each other between the pales
          for (const z of Z)
            for (const s of [1, -1]) {
              const L = [F.at(0), ...S.map(e => e[0]), F.at(F.L)];
              rohr(
                draht,
                L.map((q, i) => {
                  const g = (i % 2 ? s : -s) * (S[clamp(i - 1, 0, S.length - 1)] ? 0.012 : 0.01);
                  return [q.x + q.nx * g, q.y + q.ny * g, z + 0.004 * pm(i + F.i * 31, 60)];
                }),
                0.0021,
                { n: 3, zu: [false, false], ton: [2.6, 2.95, 3.6], u: BRETT[2] }
              );
            }
        }
        const nP = P.length;
        K.phase(1);
        K.fl('Garten', 'Kastanienpfähle Ø 8–10 cm, gespitzt', nP, 'Stück');
        K.phase(2);
        K.fl('Garten', 'Spanndraht mit Spannern', m1(X.lang * Z.length), 'm');
        K.phase(3);
        K.fl('Garten', `Kastanienzaun ${Math.round(h * 100)} cm am Draht (Rolle)`, m1(X.lang), 'm');
        return { latten: n };
      },
    },
    lattenzaun: {
      name: 'Lattenzaun',
      hm: [0.7, 1.1, 1.8],
      std: 1.6,
      text: 'Senkrechte Latten an zwei Riegeln, oben rund gesägt, jede von Hand gesetzt.',
      feld: 2,
      winkel: 0.3,
      stich: 0.055,
      bau(K, X) {
        const { P, FE, h, alter } = X,
          holz = X.N('ln_holz', 3),
          rg = X.N('ln_holz', 2),
          pf = X.N('ln_holz', 1);
        for (const p of P) {
          const k = 400 + p.s * 9,
            b = (p.art === 'tor' ? 0.12 : 0.09) / 2;
          scheit(
            pf,
            p,
            [
              [-b, -b],
              [b, -b],
              [b, b],
              [-b, b],
            ],
            h - 0.03 + (p.art === 'tor' ? 0.12 : 0),
            k,
            {
              ton: mal(ton(k, alter), 0.92),
              fuss: FUSS[alter],
              weit: -b - 0.012,
              krumm: 0.004,
              dreh: 0.05,
              schief: 0.012,
              z0: -0.05,
              kopf: (a, c) => (b - c) * 0.32,
            }
          );
        }
        const Z = [0.27, h - 0.27];
        let n = 0,
          mR = 0;
        for (const F of FE) {
          for (const z of Z) {
            const A = F.at(-0.03),
              B = F.at(F.L + 0.03),
              k = F.i * 11 + z * 50;
            riegel(
              rg,
              [A.x + A.nx * 0.009, A.y + A.ny * 0.009, z + 0.008 * pm(k, 1)],
              [B.x + B.nx * 0.009, B.y + B.ny * 0.009, z + 0.008 * pm(k, 2)],
              k,
              {
                b: 0.036,
                h: 0.07,
                ton: mal(ton(k, alter), 0.9),
                durch: 0.006,
              }
            );
            mR += F.L;
          }
          // a pale of nine centimetres, a gap of nearly six
          n += reihe(F, 0.144, 0.05, (q, k) => {
            const b = 0.086 + 0.012 * pm(k, 42),
              H = h + welle(q.s, 6) + 0.014 * pm(k, 44),
              r = b / 2,
              kopf = [0, 1, 2, 3, 4, 5, 6].map(i => {
                const w = (Math.PI * i) / 6;
                return [r * Math.cos(w), r * 0.92 * Math.sin(w)];
              }),
              c = ton(k, alter);
            latte(holz, q, b, 0.02, H, kopf, k, { weit: 0.028, ton: c, fuss: FUSS[alter] });
            for (const z of Z)
              for (const s of [-1, 1])
                nagel(
                  holz,
                  q,
                  s * b * (0.24 + 0.05 * rnd(k + s, 61)) + pm(k, 11) * 0.012 * z,
                  z + 0.014 * s * (0.6 + 0.4 * rnd(k, 62)),
                  0.0487 + pm(k, 12) * 0.006 * z
                );
          });
        }
        K.phase(1);
        K.holz('Garten', 'Zaunpfosten', [9, 9], h + 0.5, P.length);
        K.fl('Garten', 'Einschlaghülsen oder Pfostenschuhe', P.length, 'Stück');
        K.phase(2);
        K.holz('Garten', 'Zaunriegel', [7, 3.5], mR / (2 * FE.length), 2 * FE.length);
        K.phase(3);
        K.holz('Garten', 'Zaunlatten', [9, 2], h - 0.03, n);
        return { latten: n };
      },
    },
    weidenzaun: {
      name: 'Flechtzaun aus Weide',
      hm: [0.25, 1, 1.8],
      std: 2.6,
      text: 'Ruten um Haselpfähle geflochten – biegt sich wirklich mit der Linie.',
      feld: 0.42,
      winkel: 0.5,
      stich: 0.05,
      flecht: true,
      bau(K, X) {
        const { W, P, h, lang } = X,
          hasel = X.o.zaun === 'haselzaun',
          gefl = X.N('ln_holz', 3),
          pf = X.N('ln_rinde', 1),
          n = P.length,
          r0 = P.map(p => (p.art === 'tor' ? 0.034 : (hasel ? 0.02 : 0.015) + 0.006 * rnd(p.s, 2)));
        P.forEach((p, i) => {
          if (p.ohne) return;
          rundpfosten(pf, p, h + 0.05 + 0.09 * rnd(p.s * 5, 1) + (p.art === 'tor' ? 0.1 : 0), r0[i], 500 + p.s * 11, {
            n: 7,
            ton: mix3([0.5, 0.38, 0.4], [0.75, 0.62, 0.6], rnd(p.s, 3)),
            um: 2.4,
            lang: 2,
            schief: 0.035,
            schraeg: 1.3,
            stirn: [1.6, 1.5, 1.35],
          });
        });
        // rows of rods as long as they grow, thick at the butt, thin at the tip, turn and turn about; a long high fence of thicker rods
        const dick = hasel ? clamp(Math.sqrt((lang * h) / 9), 1.42, 2.1) : clamp(Math.sqrt((lang * h) / 6), 1, 1.75),
          eck = lang * h > (hasel ? 12 : 5) ? 3 : 4, // … and of simpler ones
          RT = hasel
            ? [
                [1.12, 0.98, 0.84],
                [0.92, 0.74, 0.6],
                [1.36, 1.24, 1.06],
                [0.76, 0.6, 0.5],
                [1.55, 1.36, 1.02],
              ]
            : [
                [1.35, 1.12, 0.72],
                [1.7, 1.42, 0.85],
                [1.02, 0.72, 0.5],
                [1.25, 0.86, 0.55],
                [1.5, 1.36, 0.78],
              ];
        let z = 0.035,
          rr = 0,
          stk = 0;
        const Tp = X.tor;
        while (z < h - 0.01) {
          const ra = 0.0104 * dick * (0.85 + 0.3 * rnd(rr, 71)),
            hoch = z / h;
          // the pieces of the row: between the ends and the gate
          const Zuege = Tp
            ? [
                [0, P.findIndex(p => p.s >= Tp[0] - 1e-6)],
                [P.findIndex(p => p.s >= Tp[1] - 1e-6), n - 1],
              ].filter(e => e[1] > e[0])
            : [[0, n - 1]];
          for (const [i0, i1] of Zuege) {
            let i = i0,
              q = 0;
            while (i < i1) {
              const k = rr * 53 + q++ * 7 + i0 * 3,
                l = Math.min(i1 - i, 3 + Math.floor(rnd(k, 72) * 4 + (i === i0 ? -2 * rnd(k, 73) : 0))),
                e = i + Math.max(1, l),
                um = rnd(k, 74) < 0.5, // which end is the thick one
                Q = [],
                R = [];
              const punkt = (s, y, dz) => {
                const w = W.at(s);
                Q.push([w.x + w.nx * y, w.y + w.ny * y, z + dz + h * 0.02 * hoch * GBFORM.welle(s * 1.3, 9)]);
                const t = clamp((s - P[i].s) / (P[e].s - P[i].s || 1), 0, 1);
                R.push(ra * mix(1.25, 0.62, um ? 1 - t : t));
              };
              const seite = j => ((j + rr) % 2 ? 1 : -1),
                ab = j => seite(j) * (r0[j] + ra * 0.85);
              punkt(P[i].s - 0.02 - (i === i0 ? 0.015 : 0.05) * rnd(k, 75), ab(i) + seite(i) * 0.004, ra * 0.3);
              for (let j = i; j <= e; j++) {
                punkt(P[j].s, ab(j), 0.003 * pm(k + j, 76));
                if (j < e) {
                  const m = (P[j].s + P[j + 1].s) / 2;
                  punkt(m, (ab(j) + ab(j + 1)) * 0.15, 0.0035 * pm(k + j, 77));
                }
              }
              punkt(
                P[e].s + 0.02 + (e === i1 ? 0.015 : 0.06) * rnd(k, 78),
                ab(e) + seite(e) * (0.004 + 0.012 * rnd(k, 79)),
                ra * 0.4 * pm(k, 80)
              );
              const c = mal(
                RT[Math.floor(rnd(k, 81) * 5)],
                (0.72 + 0.5 * rnd(k, 82)) * mix(0.72, 1.06, clamp(hoch * 1.6, 0, 1))
              );
              rohr(gefl, Q, R, {
                n: eck,
                k,
                dreh: eck === 4 ? 0.785 : rnd(k, 85),
                ton: c,
                u: BRETT[Math.floor(rnd(k, 83) * 9)],
                v: rnd(k, 84),
                um: 1.6,
                stirn: [1.9, 1.75, 1.4],
              });
              stk++;
              i = e;
            }
          }
          z += ra * 1.72;
          rr++;
        }
        K.phase(1);
        K.fl(
          'Garten',
          hasel ? 'Haselpfähle Ø 5 cm, gespitzt' : 'Haselpfähle Ø 4 cm, gespitzt',
          P.filter(p => !p.ohne).length,
          'Stück'
        );
        K.phase(3);
        if (hasel)
          K.fl(
            'Garten',
            'Haselruten 2 bis 3 m, fingerdick (Bund zu 25 Stück)',
            Math.max(1, Math.ceil((stk * 1.15) / 25)),
            'Bund'
          );
        else
          K.fl(
            'Garten',
            'Weidenruten 2 m, frisch (Bund zu 50 Stück)',
            Math.max(1, Math.ceil((stk * 1.15) / 50)),
            'Bund'
          );
        return { ruten: stk };
      },
    },
    spaltzaun: {
      name: 'Alter Spaltzaun',
      hm: [0.6, 1.1, 1.4],
      std: 0.7,
      text: 'Gespaltene Eichenriegel, mit ihren Enden durch die Pfosten gesteckt – ohne einen Nagel.',
      feld: 2.7,
      winkel: 0.36,
      stich: 0.1,
      bau(K, X) {
        const { P, FE, h, alter } = X,
          rg = X.N('ln_holz', 2),
          pf = X.N('ln_holz', 1);
        P.forEach((p, i) => {
          const k = 600 + p.s * 13,
            a = 0.055 + 0.012 * rnd(k, 1),
            c = 0.044 + 0.01 * rnd(k, 2);
          scheit(
            pf,
            p,
            [
              [-a, -c * (0.7 + 0.3 * rnd(k, 3))],
              [a * 0.9, -c],
              [a, c * 0.5],
              [a * 0.3 * pm(k, 4), c * (1 + 0.2 * rnd(k, 5))],
              [-a * 0.95, c * 0.6],
            ],
            h + 0.07 * pm(k, 6) + 0.1,
            k,
            {
              ton: mal(ton(k, alter), 0.88),
              fuss: FUSS[alter],
              krumm: 0.025,
              dreh: 0.12,
              schief: 0.035,
              stufen: [0, 0.3, 0.66, 1],
              z0: -0.05,
              kopf: (x, y) => 0.03 + x * 0.5 * pm(k, 7) + y * 0.4 * pm(k, 8),
            }
          );
        });
        const nr = h > 1.15 ? 4 : h < 0.75 ? 2 : 3;
        for (const F of FE)
          for (let j = 0; j < nr; j++) {
            const k = F.i * 17 + j * 5,
              z = 0.24 + ((h - 0.34) * j) / Math.max(1, nr - 1),
              // the ends lie beside each other in the post's slot, one a little over the next
              s = (F.i + j) % 2 ? 1 : -1,
              A = F.at(-X.ueber(F, 0, 0.11 + 0.06 * rnd(k, 1))),
              B = F.at(F.L + X.ueber(F, 1, 0.11 + 0.06 * rnd(k, 2))),
              r = 0.05 + 0.016 * rnd(k, 3),
              dreh = rnd(k, 9) * TAU,
              m = 5 + Math.floor(rnd(k, 4) * 2);
            riegel(
              rg,
              [A.x + A.nx * 0.014 * s, A.y + A.ny * 0.014 * s, z + 0.025 * pm(k, 5) + 0.012 * s],
              [B.x + B.nx * 0.014 * s, B.y + B.ny * 0.014 * s, z + 0.025 * pm(k, 6) - 0.012 * s],
              k,
              {
                b: r * 2,
                h: r * 2,
                // a third or a quarter of a split trunk: a round back, two flat faces
                Q: Array.from({ length: m }, (_, i) => {
                  const w = (TAU * i) / m + dreh,
                    f = r * (0.78 + 0.42 * rnd(k + i * 1.3, 10));
                  return [Math.cos(w) * f, Math.sin(w) * f * 0.86];
                }),
                stufen: [0, 0.06, 0.3, 0.55, 0.8, 0.94, 1],
                spitz: 0.62,
                rauh: 0.007,
                durch: 0.02 + 0.03 * rnd(k, 7),
                krumm: 0.05,
                ton: ton(k + 3, alter, 0.3),
              }
            );
          }
        K.phase(1);
        K.fl('Garten', 'Spaltpfosten Eiche, geschlitzt', P.length, 'Stück');
        K.phase(2);
        K.fl('Garten', 'Spaltriegel Eiche oder Kastanie 3 m', nr * FE.length, 'Stück');
        return { riegel: nr * FE.length };
      },
    },
  };
  {
    // six more of them (gb_linie_zaeune.js); the order of the cards: what grows out of the wood first, the bought ones last
    const Z2 = LINIENZAEUNE({
        rohr,
        scheit,
        rundpfosten,
        riegel,
        ton,
        welle,
        reihe,
        rnd,
        pm,
        mix,
        mix3,
        mal,
        clamp,
        m1,
        ecke,
        nagel,
        FUSS,
        BRETT,
        TAU,
      }),
      alle = Object.assign({}, ZAEUNE, Z2);
    alle.haselzaun = Object.assign({}, ZAEUNE.weidenzaun, {
      name: 'Flechtzaun aus Hasel',
      text: 'Fingerdicke Haselruten, grob geflochten: kräftig und haltbar, wie um alte Kräutergärten.',
      hm: [0.3, 1.05, 1.6],
      feld: 0.52,
      std: 2.1,
    });
    for (const id of Object.keys(ZAEUNE)) delete ZAEUNE[id];
    for (const id of [
      'kastanie',
      'zaun',
      'weidenzaun',
      'haselzaun',
      'spaltzaun',
      'astzaun',
      'lattenzaun',
      'koppelzaun',
      'jaegerzaun',
      'sichtschutz',
      'maschendraht',
    ])
      ZAEUNE[id] = alle[id];
  }
  // how it is built, in two or three steps (gb_aufbau.js „Aufbau zeigen“): phase → [id, name, short, text]
  const PHASEN = {
    zaun(id, Z, P, X, x) {
      const n = P.length,
        tor = x.licht ? ' Beim Tor zwei starke Pfosten 80 cm tief – sie tragen den Flügel.' : '',
        T = {
          kastanie: [
            `Die Linie mit einer Schnur oder dem Gartenschlauch auslegen, bis der Bogen gefällt. ${n} Pfähle angespitzt 60 cm tief rammen, auf der Geraden alle zwei Meter, in der Kurve enger.${tor}`,
            'Die Drähte des Zauns von Pfahl zu Pfahl führen und mit Krampen anheften, nicht ganz einschlagen: so lässt er sich nachspannen. Er folgt der Kurve ohne einen Schnitt.',
            'Die Rolle stehend abrollen und an jedem Pfahl anheften. Einzelne Staketen dürfen höher oder schiefer stehen – das gehört dazu. Unten eine Handbreit Luft für Igel lassen.',
          ],
          weidenzaun: [
            `${n} Haselpfähle anspitzen und alle 40 cm rund 30 cm tief in die Linie schlagen – Eisenstange vorbohren hilft in steinigem Boden.${tor}`,
            '',
            'Ruten abwechselnd vor und hinter den Pfählen durchflechten, jede Reihe gegen die vorige. Dicke und dünne Enden wechseln, alle paar Reihen mit dem Hammer nach unten klopfen. Zum Schluss die Pfähle schräg abschneiden.',
          ],
          spaltzaun: [
            `Den ersten der ${n} geschlitzten Pfosten 60 cm tief setzen und stampfen, die anderen erst nach und nach: jeder Pfosten nimmt die Enden der Riegel auf.${tor}`,
            'Riegel in den stehenden Pfosten stecken, den nächsten Pfosten darüberschieben, einstampfen – Feld für Feld. Die Enden liegen im Schlitz nebeneinander, das gibt in der Kurve das nötige Spiel.',
            '',
          ],
        }[id === 'haselzaun' ? 'weidenzaun' : id] || [
          `Die Linie mit Schnur oder Gartenschlauch auslegen und ${n} Pfosten setzen: höchstens alle ${String(Z.feld).replace('.', ',')} m, in der Kurve enger, damit jedes Feld gerade bleibt und der Zaun trotzdem schwingt.${tor}`,
          id === 'maschendraht'
            ? 'Drei Spanndrähte von Pfosten zu Pfosten ziehen und an Enden, Ecken und starken Knicken eine Strebe setzen: in der Kurve zieht der Draht nach innen.'
            : id === 'astzaun'
              ? 'Zwei krumme, aber zähe Stangen in Knie- und Brusthöhe an die Pfosten binden, dreimal umschlungen mit Kokosstrick. An den Pfosten dürfen sie sich überlappen.'
              : 'Die Riegel Feld für Feld von Pfosten zu Pfosten schrauben, jeder Stoß liegt auf einem Pfosten. In der Kurve die Enden leicht schräg schneiden, dann schließen sie dicht.',
          id === 'maschendraht'
            ? 'Das Geflecht an den Drähten einhängen, straff ziehen und alle 30 cm mit Bindedraht fassen. Unten eine Handbreit Luft lassen, damit Igel durchkommen.'
            : id === 'astzaun'
              ? 'Die Äste einen nach dem anderen anlegen, dick neben dünn, hell neben dunkel, und festbinden. Nicht in die Erde stellen: 2 cm Luft, dann faulen die Enden nicht.'
              : 'Die Latten von einem Pfosten zum nächsten anschrauben oder nageln, mit einem Klötzchen als Abstand. Oben nicht nach der Schnur, sondern nach Auge: ein, zwei Zentimeter auf und ab sehen lebendig aus.',
        ],
        N = {
          1: [
            'pfosten',
            id === 'kastanie' || id === 'weidenzaun' || id === 'haselzaun' ? 'Pfähle' : 'Pfosten',
            id === 'kastanie' || id === 'weidenzaun' || id === 'haselzaun' ? 'Pfähle rammen' : 'Pfosten setzen',
          ],
          2: [
            'riegel',
            id === 'kastanie' || id === 'maschendraht' ? 'Draht' : id === 'astzaun' ? 'Stangen' : 'Riegel',
            id === 'kastanie' || id === 'maschendraht' ? 'Draht spannen' : 'Riegel anbringen',
          ],
          3: [
            'latten',
            id === 'weidenzaun' || id === 'haselzaun' || id === 'maschendraht'
              ? 'Geflecht'
              : id === 'astzaun'
                ? 'Äste'
                : id === 'kastanie' || id === 'zaun'
                  ? 'Staketen'
                  : 'Latten',
            id === 'weidenzaun' || id === 'haselzaun' ? 'Ruten flechten' : 'Feld für Feld füllen',
          ],
        };
      // (without rails or pales of its own the gate comes with the last step)
      if (id === 'spaltzaun' && x.licht)
        T[2] =
          'Den Torflügel zusammenschrauben: zwei Riegel, die Strebe vom unteren Band hinauf zur Riegelseite. Einhängen, dann erst den Anschlag am zweiten Pfosten setzen.';
      if (id === 'spaltzaun') N[3] = ['tor', 'Tor', 'Tor einhängen'];
      return Object.fromEntries([1, 2, 3].filter(i => T[i - 1]).map(i => [i, [...N[i], T[i - 1]]]));
    },
    hecke: (H, X) => ({
      1: [
        'graben',
        'Pflanzgraben',
        'Graben ausheben',
        `Den Bogen mit einem Gartenschlauch auslegen, dann einen Graben von ${H.klein ? '25' : '40'} cm Breite und Tiefe ausheben, den Grund lockern und den Aushub mit Kompost mischen. Beste Zeit: Oktober bis März, wenn die Pflanzen ruhen.`,
      ],
      2: [
        'pflanzen',
        'Pflanzen und mulchen',
        'Pflanzen setzen',
        `Die Pflanzen eine Stunde ins Wasser stellen, in den Graben setzen, antreten und kräftig angießen. ${H.klein ? 'Gleich nach dem Setzen um ein Drittel einkürzen' : 'Beim Setzen um ein Drittel zurückschneiden, dann wird sie von unten dicht'}, zuletzt eine Handbreit Mulch darauf. So, wie sie hier steht, sieht sie nach einigen Jahren aus.`,
      ],
    }),
  };
  // the grass round a fence's feet, where no mower gets to: long tufts at every post, lower ones between them, here and there a flower
  function saum(W, P) {
    const L = [],
      frei = s => P.tor && s > P.tor[0] + 0.12 && s < P.tor[1] - 0.12,
      setz = (art, s, quer, k, h) => {
        if (s < 0 || s > W.G || frei(s)) return;
        const q = W.at(s);
        L.push({ art, x: q.x + q.nx * quer, y: q.y + q.ny * quer, z: 0, h, k: k * 10 + 7 });
      };
    let zuletzt = -9;
    P.forEach((p, i) => {
      // (stakes that stand close: every second or third)
      if (p.s - zuletzt < 0.8 && p.art !== 'tor') return;
      zuletzt = p.s;
      const k = 5200 + i * 7;
      for (let j = 0; j < 3; j++)
        if (rnd(k + j, 3) < 0.85)
          setz('ln_saum', p.s + pm(k + j, 4) * 0.13, pm(k + j, 5) * 0.13, k + j, 0.8 + 0.45 * rnd(k + j, 2));
    });
    for (let s = 0.12, i = 0; s < W.G; i++) {
      const k = 6100 + i * 3,
        z = rnd(k, 1),
        h = 0.62 + 0.3 * GBFORM.welle(s * 0.8, 6) + 0.2 * pm(k, 2);
      if (z < 0.62) setz('ln_saum', s, pm(k, 5) * 0.08, k, Math.max(0.34, h));
      else if (z < 0.86) setz('ln_gras', s, pm(k, 5) * 0.09, k, 1.5 * h + 0.2);
      else
        setz(
          ['w_rispe', 'w_glockenblume', 'w_margerite'][Math.floor(rnd(k, 8) * 3)],
          s,
          pm(k, 5) * 0.08,
          k,
          0.5 + 0.2 * rnd(k, 3)
        );
      s += 0.13 + 0.3 * rnd(k, 7);
    }
    return L;
  }
  // the whole fence: the way, its posts and fields, the nets into the list of parts, what stops the walker, the gate
  function zaun(K, T0, o, B) {
    const Z = ZAEUNE[o.zaun] || ZAEUNE.kastanie,
      an = o.skizze ? null : o.stoss,
      W = linie(o.f, 0.1, an),
      hatTor = Number.isFinite(o.tor) && W.G > 2.2,
      tw = o.torw || 1,
      P = posten(W, {
        feld: Z.feld,
        winkel: Z.winkel,
        stich: Z.stich,
        tor: hatTor ? [o.tor + W.vorn, tw + 0.1] : null,
        fest: an && an.m ? an.m.map(m => m + W.vorn) : null,
      }),
      FE = [];
    // (the other fence's post stands there already)
    if (an && an.a && an.a.ohne) P[0].ohne = true;
    if (an && an.e && an.e.ohne) P[P.length - 1].ohne = true;
    const PO = Object.assign(
      P.filter(p => !p.ohne),
      { tor: P.tor }
    );
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        b = P[i + 1],
        L = Math.hypot(b.x - a.x, b.y - a.y),
        tx = (b.x - a.x) / L,
        ty = (b.y - a.y) / L;
      FE.push({
        i,
        a,
        b,
        L,
        w: (Math.atan2(ty, tx) * 180) / Math.PI,
        tor: !!P.tor && a.s === P.tor[0],
        at: u => ({ x: a.x + tx * u, y: a.y + ty * u, tx, ty, nx: -ty, ny: tx, s: a.s + ((b.s - a.s) * u) / L }),
      });
    }
    const NN = new Map(),
      X = {
        W,
        P: Z.flecht ? P : PO, // (rods are woven round every stake, the shared one too)
        FE: FE.filter(e => !e.tor),
        o,
        h: o.h,
        alter: o.holz || 'grau',
        tor: P.tor,
        lang: W.G - (P.tor ? P.tor[1] - P.tor[0] : 0),
        // how far rails may stand out over the post at the beginning (0) or end (1) of a field: at a wall no further than the post itself
        ueber: (F, e, v) => {
          const z = an && (e ? F.b === P[P.length - 1] && an.e : F.a === P[0] && an.a);
          return z && (z.k === 'haus' || z.k === 'mauer') ? Math.min(v, 0.045) : v;
        },
        N(m, ph) {
          const k = m + '|' + ph;
          if (!NN.has(k)) NN.set(k, netz());
          return NN.get(k);
        },
      },
      x = Z.bau(K, X) || {},
      ranken = BW.ranke(X, o.ranke, 0.055);
    // ivy: leaf over leaf on both sides, over its top, never across the gate
    if (o.ranke === 'efeu') {
      for (const [a, e] of P.tor
        ? [
            [0, P.tor[0]],
            [P.tor[1], W.G],
          ]
        : [[0, W.G]])
        if (e - a > 0.4)
          LF.efeu(X.N('ln_laub:ef', 3), {
            at: W.at,
            a,
            e,
            h: o.h,
            halb: () => 0.045,
            k: 90 + Math.round(a),
            deckung: 0.78,
            dichte: 40,
            durch: true,
          });
      x.ranken = Math.ceil(X.lang / 0.8);
      K.phase(3);
      K.fl('Garten', 'Efeu im 9-cm-Topf', x.ranken, 'Stück');
    }
    if (ranken) {
      x.ranken = ranken;
      K.phase(3);
      K.fl('Garten', `${BW.RANKEN[o.ranke].name} im Container`, ranken, 'Stück');
    }
    if (o.saum !== 'kahl') {
      const L = saum(W, PO);
      if (L.length)
        K.P.push({
          t: 'gruen',
          m: 'gruen',
          ph: 3,
          fein: clamp(Math.sqrt(36 / L.length), 0.3, 0.85),
          liste: L,
          bt: 'Gras',
        });
    }
    for (const [k, N] of NN) {
      const [m, ph] = k.split('|');
      teil(K, m, N, {
        ph: +ph,
        bt: ['', 'Pfosten', Z.flecht ? 'Geflecht' : 'Riegel', Z.flecht ? 'Geflecht' : 'Latte'][+ph],
      });
    }
    // the gate: a leaf in the fence's own make, hung on the post at its beginning
    if (P.tor && o.torart !== 'luecke') {
      const F = FE.find(e => e.tor),
        rp = (Z.pfosten || 0.06) + 0.018,
        q = F.at(rp),
        w = F.L - 2 * rp;
      B.doors = [
        {
          key: 'tor',
          x: q.x,
          y: q.y,
          dreh: F.w,
          dir: 1,
          w,
          z0: 0.06,
          z1: o.h,
          sign: 1,
          glass: false,
          out: false,
          tor: true,
          ln: { zaun: o.zaun, alter: X.alter },
        },
      ];
      K.phase(3);
      K.holz('Garten', 'Torrahmen (Riegel und Strebe)', [7, 3.5], w * 1.5, 2);
      K.fl('Garten', 'Torbeschlag: zwei Ladenbänder mit Kloben, Riegel', 1, 'Satz');
      x.licht = r2(w);
    }
    // what stops the walker: field by field, the gate's leaf is a door
    for (const F of Z.flecht ? grob(FE) : FE)
      if (!F.tor)
        K.C.push([
          -F.L / 2,
          F.L / 2,
          -0.09,
          0.09,
          0,
          o.h,
          { x: (F.a.x + F.b.x) / 2, y: (F.a.y + F.b.y) / 2, w: F.w, b: true },
        ]);
    // its soft shade on the ground (gb_echt_rein.js): along the pales, darker round the posts
    const S = [];
    for (const F of X.FE)
      for (let u = 0.1; u < F.L; u += 0.3) {
        const q = F.at(u);
        S.push([q.x, q.y, 0.14, Z.flecht ? 0.75 : 0.4]);
      }
    if (!Z.flecht) for (const p of PO) S.push([p.x, p.y, 0.13, 0.75]);
    if (K.P.length) Object.assign(K.P[0], { boden: S });
    B.top = o.h;
    B.bare = false;
    B.drape = true;
    B.name = Z.name;
    B.phasen = PHASEN.zaun(o.zaun, Z, PO, X, x);
    // (a fence of two steps: what grows on it and round its feet belongs to the last)
    const letzte = Math.max(...Object.keys(B.phasen).map(Number));
    for (const q of [...K.P, ...K.L]) if (q.ph > letzte) q.ph = letzte;
    B.info = Object.assign(
      { lang: r2(W.G), pfosten: PO.length, felder: X.FE.length, std: r1(X.lang * (Z.std || 1) + (x.licht ? 6 : 0)) },
      x
    );
    return B;
  }
  // the leaf of a gate w × h in the make of its fence: nets by material, x from the hinge along the leaf, z up from its lower edge; the fair side is +y
  // (seite 1) or −y (−1: the second leaf of a pair, hung on the other side)
  function torblatt(d, seite = 1) {
    const NN = {},
      N = m => NN[m] || (NN[m] = netz()),
      { w } = d,
      h = d.z1 - d.z0,
      alter = d.ln.alter || 'grau',
      art = d.ln.zaun,
      holz = N('ln_holz'),
      // along the leaf from the hinge – for the second leaf from the other end, so that the outside stays outside
      at = u =>
        seite > 0
          ? { x: u, y: 0, tx: 1, ty: 0, nx: 0, ny: 1, s: u }
          : { x: w - u, y: 0, tx: -1, ty: 0, nx: 0, ny: -1, s: u },
      band = (u0, z0, u1, z1, b, hh, k, y = 0) => {
        const A = at(u0),
          B = at(u1);
        riegel(holz, [A.x, A.ny * y, z0], [B.x, B.ny * y, z1], k, { b, h: hh, ton: mal(ton(k, alter), 0.92) });
      },
      u = v => (seite > 0 ? v : w - v),
      zu = 0.17,
      zo = h - 0.22;
    // iron, forged dark
    const eisen = (u0, u1, z, hh, y = -0.022) => {
      const A = at(u0),
        B = at(u1);
      riegel(holz, [A.x, A.ny * y, z], [B.x, B.ny * y, z], 5, {
        b: 0.007,
        h: hh,
        ton: [0.42, 0.42, 0.48],
        stirn: [0.4, 0.4, 0.45],
      });
    };
    if (art === 'weidenzaun' || art === 'haselzaun') {
      // a frame of poles, rods woven round three uprights
      const st = [0.02, w * 0.34, w * 0.67, w - 0.02],
        rinde = N('ln_rinde');
      st.forEach((v, i) =>
        rundpfosten(rinde, at(v), h + (i % 3 ? 0.05 * rnd(i, 1) : 0.03), i % 3 ? 0.014 : 0.019, 70 + i, {
          n: 7,
          ton: [0.6, 0.48, 0.48],
          um: 2.4,
          lang: 2,
          schief: 0,
          stirn: [1.6, 1.5, 1.35],
        })
      );
      for (let z = 0.05, r = 0; z < h - 0.03; r++) {
        const ra = 0.0095 * (0.85 + 0.3 * rnd(r, 71)),
          Q = [];
        for (let i = 0; i < 4; i++) {
          const s = (i + r) % 2 ? 1 : -1,
            A = at(st[i]);
          Q.push([A.x, A.ny * s * (0.017 + ra), z + 0.003 * pm(r * 5 + i, 3)]);
          if (i < 3) Q.push([(A.x + at(st[i + 1]).x) / 2, 0.002 * pm(r + i, 4), z + 0.004 * pm(r * 3 + i, 5)]);
        }
        rohr(holz, Q, ra, {
          n: 4,
          k: r,
          dreh: 0.785,
          ton: mal(
            [
              [1.35, 1.12, 0.72],
              [1.7, 1.42, 0.85],
              [1.02, 0.72, 0.5],
            ][r % 3],
            0.8 + 0.4 * rnd(r, 6)
          ),
          u: BRETT[r % 9],
          v: rnd(r, 7),
          um: 1.6,
        });
        z += ra * 1.75;
      }
      // it hangs in rings of twisted willow round the post; one more holds it shut
      for (const [v, z] of [
        [0, 0.17 * h],
        [0, 0.8 * h],
        [w, 0.88 * h],
      ])
        for (const e of [0, 1])
          rohr(
            holz,
            Array.from({ length: 10 }, (_, i) => {
              const c = (i / 9) * TAU,
                A = at(v + (v ? 0.012 : -0.012) + 0.06 * Math.cos(c));
              return [A.x, A.ny * 0.041 * Math.sin(c), z + e * 0.013 + 0.006 * Math.sin(2 * c + e * 2)];
            }),
            0.0058,
            { n: 4, k: 40 + e, ton: mal([1.2, 0.86, 0.6], 0.85 + 0.2 * e), u: 0.3, v: 0, um: 1.6 }
          );
    } else if (art === 'maschendraht') {
      // a frame of the fence's own steel tube, its wire, a cross-bar
      const st = N('zaunpf'),
        ma = N('maschen'),
        rohr_ = (P, r = 0.014) =>
          rohr(
            st,
            P.map(([v, z]) => [at(v).x, 0, z]),
            r,
            { n: 7 }
          );
      rohr_([
        [0.014, 0.03],
        [0.014, h - 0.02],
        [w - 0.014, h - 0.02],
        [w - 0.014, 0.03],
        [0.014, 0.03],
      ]);
      rohr_(
        [
          [0.014, h * 0.52],
          [w - 0.014, h * 0.52],
        ],
        0.009
      );
      const E = [
        [0.02, 0.035],
        [w - 0.02, 0.035],
        [w - 0.02, h - 0.03],
        [0.02, h - 0.03],
      ].map(([v, z]) => [
        [at(v).x, at(v).ny * 0.006, z],
        [0, at(v).ny, 0],
        [v, z],
        [1, 1, 1],
      ]);
      for (const i of [1, 0, 3, 1, 3, 2]) ecke(ma, ...E[i]);
      // the handle
      rohr_(
        [
          [w - 0.05, h * 0.56],
          [w - 0.13, h * 0.565],
        ],
        0.008
      );
    } else if (art === 'koppelzaun') {
      // a field gate: round rails between two uprights, a brace that carries the latch's side
      const st = (P, r, k) =>
          rohr(
            holz,
            P.map(([v, y, z]) => [at(v).x, at(v).ny * y, z]),
            r,
            {
              n: 8,
              k,
              kr: 0.03,
              dreh: rnd(k, 7) * TAU,
              u: rnd(k, 8),
              v: rnd(k, 9),
              ton: ton(k, alter),
              stirn: mal(ton(k, 'neu'), 0.8),
            }
          ),
        m = h > 1 ? 4 : 3;
      for (const [v, k] of [
        [0.032, 61],
        [w - 0.032, 62],
      ])
        rundpfosten(holz, at(v), h + 0.02, 0.031, k, { alter, schief: 0, schraeg: 0.3, n: 9 });
      for (let j = 0; j < m; j++) {
        const k = 63 + j,
          z = mix(0.16, h - 0.1, j / (m - 1));
        st(
          [
            [0, 0.036, z + 0.006 * pm(k, 1)],
            [w / 2, 0.036, z + 0.008 * pm(k, 2)],
            [w, 0.036, z + 0.006 * pm(k, 3)],
          ],
          [0.026, 0.0245, 0.023],
          k
        );
      }
      st(
        [
          [0.05, -0.03, 0.14],
          [w - 0.06, -0.03, h - 0.1],
        ],
        0.02,
        69
      );
      // strap hinges on the lowest and the highest rail, the latch
      for (const z of [0.16, h - 0.1]) eisen(-0.03, Math.min(0.36, w * 0.45), z, 0.034, 0.065);
      eisen(w - 0.15, w + 0.03, h * 0.62, 0.026, 0.02);
    } else {
      // two rails, the brace from the lower hinge up to the latch, upright pieces on the fair side
      const rh = art === 'spaltzaun' ? 0.08 : 0.065;
      band(0, zu, w, zu, 0.034, rh, 81);
      band(0, zo, w, zo, 0.034, rh, 82);
      band(u(0.05), zu + 0.05, u(w - 0.05), zo - 0.05, 0.03, 0.06, 83);
      if (art === 'spaltzaun') {
        band(0, (zu + zo) / 2, w, (zu + zo) / 2, 0.03, rh, 84, 0.02);
        for (const v of [0.035, w - 0.035]) band(v, 0.02, v, h, 0.036, 0.075, 85 + v, 0.02);
      } else if (art === 'kastanie') {
        const n = Math.max(4, Math.round(w / 0.083));
        for (let i = 0; i < n; i++) {
          const k = 880 + i,
            b = 0.028 + 0.016 * rnd(k, 42),
            dd = 0.016,
            sp = pm(k, 55) * b * 0.5;
          scheit(
            holz,
            at(((i + 0.5) * w) / n),
            [
              [-b / 2, 0.018],
              [b / 2, 0.018],
              [b * 0.4, 0.018 + dd * 0.8],
              [0.1 * b, 0.018 + dd * 1.3],
              [-b * 0.42, 0.018 + dd * 0.7],
            ],
            h - 0.02 + 0.03 * pm(k, 44),
            k,
            {
              ton: ton(k, alter),
              schief: 0.008,
              krumm: 0.006,
              dreh: 0.05,
              stufen: [0, 0.5, 1],
              z0: 0,
              fuss: 0.8,
              kopf: a => Math.abs(a - sp) * 2.3 + 0.004,
            }
          );
        }
      } else if (art === 'jaegerzaun') {
        // the lattice goes on over the gate, cut at its edges
        for (const v of [0.02, w - 0.02]) band(v, 0.03, v, h - 0.05, 0.034, 0.045, 88 + v);
        const dx = (h - 0.04) / Math.tan((60 * Math.PI) / 180),
          m = Math.ceil((w + dx) / 0.135);
        for (const s of [1, -1])
          for (let j = 0; j < m; j++) {
            const k = 940 + j * 2 + (s > 0 ? 0 : 1),
              u0 = -dx + j * 0.135 + 0.01 * pm(k, 1),
              U = s > 0 ? [u0, u0 + dx] : [u0 + dx, u0],
              T = U.map(v => [clamp(v, 0, w), 0]).map(([v]) => (v - U[0]) / (U[1] - U[0]));
            if (T[1] - T[0] < 0.1) continue;
            const pt = t => {
              const q = at(U[0] + (U[1] - U[0]) * t);
              return [q.x, q.ny * (s > 0 ? 0.027 : 0.046), 0.02 + (h - 0.04) * t];
            };
            riegel(holz, pt(T[0]), pt(T[1]), k, {
              b: 0.019,
              h: 0.04,
              Q: [
                [0.0095, -0.02],
                [-0.004, -0.014],
                [-0.0095, 0],
                [-0.004, 0.014],
                [0.0095, 0.02],
              ],
              ton: ton(k, alter),
              stirn: mal(ton(k, 'neu'), 0.75),
            });
          }
      } else if (art === 'astzaun') {
        // grown branches side by side, as in the fence
        const rinde = N('ln_rinde'),
          n = Math.max(6, Math.round(w / 0.062));
        for (let i = 0; i < n; i++) {
          const k = 960 + i,
            r = 0.011 + 0.014 * Math.pow(rnd(k, 42), 1.5),
            q = at(((i + 0.5 + 0.2 * pm(k, 41)) * w) / n),
            H = h * (0.9 + 0.2 * rnd(k, 44)),
            kahl = rnd(k, 45) < 0.3;
          rohr(
            kahl ? holz : rinde,
            [0, 0.3, 0.62, 1].map((t, j) => [
              q.x + 0.014 * pm(k + j, 46),
              q.ny * (0.02 + r + 0.006 * pm(k + j, 47)),
              0.01 + H * t,
            ]),
            [r * 1.1, r, r * 0.86, r * 0.66],
            {
              n: 5,
              k,
              kr: 0.07,
              u: rnd(k, 48),
              v: rnd(k, 49) * 3,
              um: 2,
              lang: 1.6,
              ton: kahl ? ton(k, 'grau') : mal(mix3([0.55, 0.44, 0.46], [0.85, 0.74, 0.82], rnd(k, 50)), 0.95),
              stirn: [1.75, 1.6, 1.4],
            }
          );
        }
      } else if (art === 'sichtschutz') {
        for (const v of [0.03, w - 0.03]) band(v, 0.02, v, h - 0.01, 0.034, 0.055, 88 + v);
        for (let z = 0.03, j = 0; z < h - 0.05; j++) {
          const k = 980 + j,
            hl = 0.07 + 0.012 * pm(k, 1);
          band(0, z + hl / 2, w, z + hl / 2, 0.02, hl, k, 0.027);
          z += hl + 0.018 + 0.005 * pm(k, 4);
        }
      } else {
        const n = Math.max(3, Math.round(w / 0.144));
        for (let i = 0; i < n; i++) {
          const k = 780 + i,
            q = at(((i + 0.5) * w) / n),
            b = 0.086 + 0.01 * pm(k, 42),
            r = b / 2;
          latte(
            holz,
            q,
            b,
            0.02,
            h - 0.02 + 0.008 * pm(k, 44),
            [0, 1, 2, 3, 4, 5, 6].map(j => [r * Math.cos((Math.PI * j) / 6), r * 0.92 * Math.sin((Math.PI * j) / 6)]),
            k,
            { weit: 0.018, ton: ton(k, alter), z0: 0, fuss: 0.85, schief: 0.004 }
          );
        }
      }
      // strap hinges and the latch
      const g = seite > 0 ? [-0.03, Math.min(0.42, w * 0.5)] : [w - Math.min(0.42, w * 0.5), w + 0.03];
      eisen(g[0], g[1], zu, 0.032);
      eisen(g[0], g[1], zo, 0.032);
      const l = seite > 0 ? [w - 0.17, w + 0.03] : [-0.03, 0.17];
      eisen(l[0], l[1], zo - 0.11, 0.024);
    }
    return Object.keys(NN)
      .filter(m => NN[m].p.length)
      .map(m => ({ m, N: NN[m] }));
  }
  // three short fields of a woven fence are one collider
  function grob(FE) {
    const out = [];
    for (const F of FE) {
      const z = out[out.length - 1];
      if (z && !z.tor && !F.tor && z.n < 3) {
        z.b = F.b;
        z.n++;
        z.L = Math.hypot(z.b.x - z.a.x, z.b.y - z.a.y);
        z.w = (Math.atan2(z.b.y - z.a.y, z.b.x - z.a.x) * 180) / Math.PI;
      } else out.push({ a: F.a, b: F.b, L: F.L, w: F.w, tor: F.tor, n: 1 });
    }
    return out;
  }

  // ---------------------------------------------------------------- hedges ----------------------------------------------------------------
  // A hedge is one body along its way: at every step a section – a ray from its heart to its skin at each of M directions, from the left foot
  // over the top to the right foot – and on the skin leaf sprays in the picture of its species (gb_linie_bild.js), each turned, tilted and
  // toned for itself, deeper ones darker; young shoots stand out where nobody has cut yet. The body itself is dark leaves (and throws the
  // shadow). What the shears leave uneven, what grows round: the rays' lengths.
  const M_ = 15; // directions of a section
  // the leaves of a hedge in the picture 'hecke': [column, row] of its four cells (gb_linie_bild.js ZELLEN)
  const zelle = (c, r, n = 2) => [(c + 0.012) / n, 1 - (r + 0.988) / n, (c + 0.988) / n, 1 - (r + 0.012) / n];
  const LAUB = {
    hainbuche: { bild: 'hecke', dicht: zelle(0, 0), trieb: zelle(1, 0), mass: 0.3, ton: [1.24, 1.42, 1], art: 'hb' },
    buchs: { bild: 'hecke', dicht: zelle(0, 1), trieb: zelle(1, 1), mass: 0.2, ton: [1.0, 1.62, 1.08], art: 'ig' },
  };
  // a leaf card round c: its axes a (across) and b (up) with half their sizes, the normal its light uses, a cell of the picture, the colours below
  // and above; beide: seen from behind too
  function karte(N, c, a, b, n, Zl, c0, c1, beide) {
    const P = (i, j) => [c[0] + a[0] * i + b[0] * j, c[1] + a[1] * i + b[1] * j, c[2] + a[2] * i + b[2] * j],
      q = [
        [P(-1, -1), [Zl[0], Zl[1]], c0],
        [P(1, -1), [Zl[2], Zl[1]], c0],
        [P(1, 1), [Zl[2], Zl[3]], c1],
        [P(-1, 1), [Zl[0], Zl[3]], c1],
      ],
      v = kreuz(a, b),
      vor = v[0] * n[0] + v[1] * n[1] + v[2] * n[2] >= 0;
    const seite = L => {
      for (const i of L) ecke(N, q[i][0], n, q[i][1], q[i][2]);
    };
    if (vor || beide) seite([0, 1, 2, 0, 2, 3]);
    if (!vor || beide) seite([0, 2, 1, 0, 3, 2]);
  }
  // the body: G[i][j] = { p [x, y, z], n, d: how deep it lies (0 the skin … 1 a deep crease), h: 0 foot … 1 top }; strahl(s, w) → metres from the
  // heart (at height herz(s)) in the direction w (0 the left, π/2 up, π the right). At both ends it closes within `rund` metres: round seen from
  // above, steep seen from the side, and always standing on the ground (steil: 1 as round there as from above, small: a wall of leaves)
  // … of a stretch a … e of a hedge: not where it grows on into another one
  const enden = (X, a, e, r) => [a < 0.01 && X.stumpf[0] ? 0.03 : r, X.W.G - e < 0.01 && X.stumpf[1] ? 0.03 : r];
  // rund: how far its ends are rounded – one number, or one for each end
  function koerper(W, s0, s1, schritt, herz, strahl, rund, steil = 0.4) {
    const G = [],
      [ra, rb] = (Array.isArray(rund) ? rund : [rund, rund]).map(r => Math.min(r, (s1 - s0) / 2.2)),
      n = Math.max(2, Math.ceil((s1 - s0 - ra - rb) / schritt)),
      ANF = [0, 0.05, 0.16, 0.34, 0.62],
      ORT = [
        ...ANF.map(t => s0 + t * ra),
        ...Array.from({ length: n + 1 }, (_, i) => s0 + ra + ((s1 - s0 - ra - rb) * i) / n),
        ...ANF.map(t => s1 - t * rb).reverse(),
      ];
    ORT.forEach((s, i) => {
      const q = W.at(s),
        t = Math.min(s - s0, s1 - s),
        re = s - s0 < s1 - s ? ra : rb,
        E = t < re ? Math.sqrt(Math.max(0.004, 1 - (1 - t / re) ** 2)) : 1,
        Eh = Math.pow(E, steil),
        z0 = herz(s),
        Rg = [];
      for (let j = 0; j < M_; j++) {
        // from the left foot over the top to the right foot
        const w = -0.62 + ((Math.PI + 1.24) * j) / (M_ - 1),
          r = strahl(s, w, i, j),
          c = Math.cos(w) * r * E,
          z = Math.max(0, z0 + Math.sin(w) * r) * Eh;
        // vor: how much this place looks along the way (−1 the beginning, 1 the end)
        Rg.push({
          p: [q.x + q.nx * c, q.y + q.ny * c, z],
          r,
          w,
          s,
          h: z,
          eng: r * E,
          vor: t < re ? (s - s0 < s1 - s ? -1 : 1) * (1 - t / re) : 0,
        });
      }
      G.push(Rg);
    });
    // the normals of the skin; how deep each place lies beside its neighbours
    const nn = G.length;
    for (let i = 0; i < nn; i++)
      for (let j = 0; j < M_; j++) {
        const a = G[Math.max(0, i - 1)][j].p,
          b = G[Math.min(nn - 1, i + 1)][j].p,
          c = G[i][Math.max(0, j - 1)].p,
          d = G[i][Math.min(M_ - 1, j + 1)].p,
          g = G[i][j];
        g.n = eins(kreuz(minus(d, c), minus(b, a)));
        const q = W.at(g.s),
          aus = [q.nx * Math.cos(g.w) + q.tx * g.vor * 1.5, q.ny * Math.cos(g.w) + q.ty * g.vor * 1.5, Math.sin(g.w)];
        if (g.n[0] * aus[0] + g.n[1] * aus[1] + g.n[2] * aus[2] < 0) g.n = mal(g.n, -1);
        let m = 0,
          k = 0;
        for (const [u, v] of [
          [-2, 0],
          [2, 0],
          [0, -2],
          [0, 2],
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
        ]) {
          const e = G[i + u] && G[i + u][j + v];
          if (e) {
            m += e.r;
            k++;
          }
        }
        g.d = clamp((m / Math.max(1, k) - g.r) / 0.05, 0, 1);
      }
    return G;
  }
  function belaubt(X, G, L, o) {
    const kern = X.N('ln_kern:' + L.art, 2),
      laub = X.N('ln_laub:' + L.art, 2),
      nn = G.length,
      hoch = Math.max(...G.map(r => Math.max(...r.map(g => g.h)))) || 1,
      // light: dark at the foot and in the creases
      // (a hedge of half a metre and more: its lower half stands in its own shade and the neighbours')
      fuss = hoch > 0.5 ? 0.3 : 0.45,
      hell = g =>
        (fuss + (1 - fuss) * Math.pow(clamp(g.h / (hoch * 0.86), 0, 1), 0.8)) *
        (1 - 0.45 * Math.min(1, g.d * (o.falten || 1))),
      flach = o.flach ?? 1,
      D = L.dicht,
      mu = (D[0] + D[2]) / 2,
      mv = (D[1] + D[3]) / 2,
      hu = (D[2] - D[0]) * 0.2;
    // the dark body, a hand's breadth inside
    const innen = g => minus(g.p, mal(g.n, Math.min(0.055, g.eng * 0.3)));
    for (let i = 0; i < nn - 1; i++)
      for (let j = 0; j < M_ - 1; j++) {
        const a = G[i][j],
          b = G[i + 1][j],
          c = G[i + 1][j + 1],
          d = G[i][j + 1],
          t = [
            [i & 1, j & 1],
            [(i + 1) & 1, j & 1],
            [(i + 1) & 1, (j + 1) & 1],
            [i & 1, (j + 1) & 1],
          ].map(q => [mu + (q[0] * 2 - 1) * hu, mv + (q[1] * 2 - 1) * hu]),
          E = [a, b, c, d].map((g, q) => [innen(g), g.n, t[q], mal(o.ton || L.ton, 0.72 * hell(g))]),
          // (each triangle by itself: in a crease a square may be folded)
          aussen = (p, q, r) => {
            const v = kreuz(minus(E[q][0], E[p][0]), minus(E[r][0], E[p][0])),
              m = [0, 1, 2].map(x => E[p][1][x] + E[q][1][x] + E[r][1][x]);
            return v[0] * m[0] + v[1] * m[1] + v[2] * m[2] >= 0 ? [p, q, r] : [p, r, q];
          };
        for (const q of [...aussen(0, 1, 2), ...aussen(0, 2, 3)]) ecke(kern, ...E[q]);
      }
    // the sprays on it
    let rest = 0,
      k = o.k || 0,
      flaeche = 0;
    const dichte = o.dichte || 70;
    for (let i = 0; i < nn - 1; i++)
      for (let j = 0; j < M_ - 1; j++) {
        const a = G[i][j],
          b = G[i + 1][j],
          c = G[i + 1][j + 1],
          d = G[i][j + 1],
          A =
            (Math.hypot(...kreuz(minus(b.p, a.p), minus(d.p, a.p))) +
              Math.hypot(...kreuz(minus(b.p, c.p), minus(d.p, c.p)))) /
            2;
        flaeche += A;
        rest += A * dichte;
        while (rest > 0) {
          rest--;
          k++;
          const u = rnd(k, 1),
            v = rnd(k, 2),
            w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v],
            E = [a, b, c, d],
            q = f => E.reduce((s, e, z) => s + f(e) * w[z], 0),
            n = eins([0, 1, 2].map(x => q(e => e.n[x]))),
            tief = rnd(k, 3), // some deeper, some standing out
            p0 = [0, 1, 2].map(x => q(e => e.p[x]) + n[x] * (tief * 0.075 - 0.05) * flach),
            gr = (o.mass || L.mass) * (0.78 + 0.5 * rnd(k, 4)) * 0.5,
            // in the skin: up along it, turned by chance; tipped out of it
            hochw = eins(minus([0, 0, 1], mal(n, n[2] * 0.98))),
            quer = eins(kreuz(hochw, n)),
            wi = pm(k, 5) * (n[2] > 0.75 ? 3.1 : 1.1),
            e1 = eins([0, 1, 2].map(x => quer[x] * Math.cos(wi) + hochw[x] * Math.sin(wi))),
            e2 = eins(kreuz(n, e1)),
            ki = pm(k, 6) * 0.62 * flach,
            kq = pm(k, 7) * 0.5 * flach,
            b2 = eins([0, 1, 2].map(x => e2[x] * Math.cos(ki) + n[x] * Math.sin(ki))),
            a2 = eins([0, 1, 2].map(x => e1[x] * Math.cos(kq) + n[x] * Math.sin(kq))),
            // (each spray catches the light its own way)
            nk = kreuz(a2, b2),
            licht = eins([0, 1, 2].map(x => n[x] * 0.55 + nk[x] * 0.62 + b2[x] * 0.16 + (x === 2 ? 0.24 : 0))),
            f = q(hell) * (0.66 + 0.42 * tief) * (0.88 + 0.24 * rnd(k, 8)),
            wa = pm(k, 9) * 0.09,
            c0 = (o.ton || L.ton).map((z, x) => z * f * (x === 0 ? 1 + wa : x === 2 ? 1 - wa : 1));
          if (p0[2] < 0.03) continue;
          karte(laub, p0, mal(a2, gr), mal(b2, gr), licht, L.dicht, mal(c0, 0.9), mal(c0, 1.08), false);
        }
      }
    // … and what has grown since the last cut: shoots out of the top and the shoulders
    const nt = Math.round((o.triebe ?? 7) * (G[nn - 1][0].s - G[0][0].s));
    for (let t = 0; t < nt; t++) {
      const kk = 9000 + t,
        i = Math.floor(rnd(kk, 1) * (nn - 1)),
        j = Math.round(M_ / 2 - 0.5 + pm(kk, 2) * M_ * 0.27),
        g = G[i][clamp(j, 0, M_ - 1)],
        l = (o.trieb || 0.16) * (0.55 + 0.75 * rnd(kk, 3)),
        auf = eins([g.n[0] * 0.45 + pm(kk, 4) * 0.3, g.n[1] * 0.45 + pm(kk, 5) * 0.3, g.n[2] * 0.5 + 0.75]),
        w = rnd(kk, 6) * TAU,
        quer = eins(kreuz(auf, [Math.cos(w), Math.sin(w), 0.1])),
        c0 = mal(o.ton || L.ton, 0.95 + 0.25 * rnd(kk, 7));
      karte(
        laub,
        [0, 1, 2].map(x => g.p[x] + auf[x] * (l * 0.42) - g.n[x] * 0.02),
        mal(quer, l * 0.5),
        mal(auf, l * 0.5),
        eins([g.n[0] * 0.5, g.n[1] * 0.5, 0.9]),
        L.trieb,
        mal(c0, 0.75),
        c0,
        true
      );
    }
    return flaeche;
  }
  // rounded like a cushion: how far along a ray from (0, 0) an ellipse with its middle (mx, mz) and half axes (a, b) reaches
  function strahlEllipse(cw, sw, mx, mz, a, b) {
    const A = (cw / a) ** 2 + (sw / b) ** 2,
      Bq = (cw * mx) / (a * a) + (sw * mz) / (b * b),
      Cq = (mx / a) ** 2 + (mz / b) ** 2 - 1,
      D = Bq * Bq - A * Cq;
    return D <= 0 ? 0 : (Bq + Math.sqrt(D)) / A;
  }
  const HECKEN = {
    schnitt: {
      name: 'Schnitthecke',
      h: [0.6, 1.5, 3.5],
      b: [0.4, 0.7, 1.4],
      text: 'Hainbuche, geschnitten: unten etwas breiter als oben, mit weichen Schultern.',
      bau(K, X, a, e, k) {
        const { W, o, b, h } = X,
          fa = 0.32,
          herz = () => h * fa,
          // the section: a trapezium with round shoulders
          roh = w => {
            const cw = Math.abs(Math.cos(w)),
              sw = Math.sin(w),
              hb = b / 2,
              obn = hb * 0.84,
              // the flank leans in towards the top
              r1_ = cw < 1e-4 ? 1e9 : hb / Math.max(1e-4, cw + ((hb - obn) / h) * sw),
              r2_ = sw > 1e-4 ? (h * (1 - fa)) / sw : sw < -1e-4 ? (h * fa) / -sw : 1e9,
              p = 7; // how square its shoulders are
            return Math.pow(Math.pow(r1_, -p) + Math.pow(r2_, -p), -1 / p);
          },
          G = koerper(
            W,
            a,
            e,
            0.2,
            herz,
            (s, w, i, j) =>
              // the shears do not run on rails: slow waves in the top and the flanks, a dent here and there
              roh(w) *
              (1 +
                0.035 * GBFORM.welle(s * 1.4 + j * 0.35, k + 2) +
                0.018 * pm(i * 3.7 + j * 1.3, k + 3) +
                (Math.sin(w) > 0.5 ? 0.022 * GBFORM.welle(s * 0.8, k + 4) : 0)),
            enden(X, a, e, b * 0.46),
            0.16
          );
        return belaubt(X, G, LAUB.hainbuche, { k: k * 1000, dichte: 72, triebe: 7, trieb: 0.17 });
      },
      liste(K, X) {
        K.fl('Garten', 'Heckenpflanzen Hainbuche 80–100 cm (3 bis 4 je Meter)', Math.round(X.lang * 3.5), 'Stück');
      },
    },
    wolke: {
      name: 'Wolkenhecke',
      h: [0.6, 1.3, 2.6],
      b: [0.6, 1, 1.8],
      text: 'In runden Kissen geschnitten, jedes anders hoch und breit – wie eine Wolkenbank.',
      std: 1.1,
      bau(K, X, a, e, k) {
        const { W, b, h } = X,
          KI = [];
        // big cushions one after the other, no two alike; on their shoulders, between them and at their feet smaller ones
        for (let s = a + b * 0.42, i = 0; s < e - b * 0.3; i++) {
          const kk = k * 50 + i,
            hh = h * (0.6 + 0.45 * rnd(kk, 1)),
            r = Math.max(0.28, b * (0.5 + 0.34 * rnd(kk, 2))),
            x = pm(kk, 3) * b * 0.13;
          KI.push({
            s,
            r,
            x,
            z: hh - Math.min(hh * 0.52, r * 0.95),
            a: b * (0.4 + 0.12 * rnd(kk, 4)),
            b: Math.min(hh * 0.52, r * 0.95),
          });
          // its body, standing on the ground
          KI.push({ s, r: r * 1.02, x: x * 0.5, z: 0, a: b * 0.44, b: hh * 0.76 });
          for (let q = 0; q < 3; q++) {
            const sd = q === 1 ? 1 : q ? pm(kk, 11) : -1,
              rq = r * (0.42 + 0.26 * rnd(kk + q * 7, 6)),
              hq = hh * (0.3 + 0.52 * rnd(kk + q * 7, 5));
            KI.push({
              s: s + pm(kk + q * 7, 7) * r * 0.85,
              r: rq,
              x: sd * b * (0.24 + 0.14 * rnd(kk + q, 8)),
              z: Math.max(rq * 0.55, hq),
              a: rq * 0.86,
              b: rq * 0.82,
            });
          }
          s += r * (1.28 + 0.4 * rnd(kk, 9));
        }
        const G = koerper(
          W,
          a,
          e,
          Math.min(0.1, b * 0.12),
          () => h * 0.2,
          (s, w, i, j) => {
            const cw = Math.cos(w),
              sw = Math.sin(w);
            let r = 0.05;
            for (const q of KI) {
              const t = (s - q.s) / q.r;
              if (t * t >= 1) continue;
              const f = Math.sqrt(1 - t * t),
                d = strahlEllipse(cw, sw, q.x, q.z - h * 0.2, q.a * f, q.b * f);
              r = Math.max(r, d);
            }
            return r * (1 + 0.01 * pm(i * 2.9 + j, k + 5));
          },
          b * 0.6,
          0.55
        );
        return belaubt(X, G, LAUB.buchs, {
          k: k * 1000,
          dichte: 120,
          triebe: 2,
          trieb: 0.06,
          mass: 0.16,
          flach: 0.55,
          falten: 1.7,
        });
      },
      liste(K, X) {
        K.fl('Garten', 'Heckenpflanzen Buchs oder Eibe 40–60 cm (4 bis 5 je Meter)', Math.round(X.lang * 4.5), 'Stück');
      },
    },
    buchs: {
      name: 'Buchs-Einfassung',
      h: [0.2, 0.35, 0.6],
      b: [0.22, 0.32, 0.5],
      text: 'Niedrig und rund, rahmt Beete und Wege – der alte Bauerngarten.',
      klein: true,
      bau(K, X, a, e, k) {
        const { W, b, h } = X,
          G = koerper(
            W,
            a,
            e,
            0.11,
            () => h * 0.3,
            (s, w, i, j) => {
              const q = Math.abs(Math.cos(w)) / (b / 2),
                z = Math.abs(Math.sin(w)) / (Math.sin(w) > 0 ? h * 0.7 : h * 0.3);
              return (
                Math.pow(Math.pow(q, 3.2) + Math.pow(z, 3.2), -1 / 3.2) *
                (1 + 0.05 * GBFORM.welle(s * 2.6 + j * 0.3, k + 2) + 0.03 * pm(i * 3.7 + j * 1.3, k + 3))
              );
            },
            b * 0.5,
            0.4
          );
        return belaubt(X, G, LAUB.buchs, {
          k: k * 1000,
          dichte: 125,
          triebe: 8,
          trieb: 0.055,
          mass: 0.135,
          flach: 0.6,
        });
      },
      liste(K, X) {
        K.fl('Garten', 'Heckenpflanzen Buchs 15–20 cm (7 bis 8 je Meter)', Math.round(X.lang * 7.5), 'Stück');
      },
    },
  };
  // shrubs that grow as they like, a hedge of cut wood, a band of lavender (gb_linie_busch.js)
  const LF = LINIENFARN({ ecke, karte, zelle, rnd, pm, mix, mal, clamp, eins, kreuz, TAU });
  const BW = LINIENBUSCH({
    ecke,
    karte,
    zelle,
    rohr,
    rundpfosten,
    rnd,
    pm,
    mix,
    mix3,
    mal,
    clamp,
    eins,
    kreuz,
    minus,
    TAU,
  });
  Object.assign(HECKEN, {
    wild: {
      name: 'Blütenhecke',
      streifen: 0.6, // … under the crowns the lawn grows up to the stems
      h: [1, 1.8, 3.5],
      b: [1, 1.6, 2.4],
      std: 0.5,
      text: 'Holunder, Wildrose, Flieder, Hasel und Spierstrauch, jeder Strauch für sich: blüht von März bis Juli.',
      bau: (K, X, a, e, k) => BW.wild(Object.assign(X, { dicht: clamp(1.25 - X.lang / 45, 0.6, 1) }), a, e, k),
      liste(K, X) {
        K.fl('Garten', 'Wildsträucher und Blütensträucher, 60 bis 100 cm', X.stueck, 'Stück');
      },
      phasen: X => ({
        1: [
          'graben',
          'Pflanzlöcher',
          'Löcher ausheben',
          `Den Bogen mit einem Gartenschlauch auslegen und für jeden der ${X.stueck} Sträucher ein Loch graben, doppelt so breit wie der Ballen: alle 1 bis 1,5 m, leicht versetzt, nie in einer geraden Reihe. Den Grund lockern, Kompost untermischen.`,
        ],
        2: [
          'pflanzen',
          'Pflanzen und mulchen',
          'Sträucher setzen',
          'Zwischen Oktober und März setzen, so tief wie zuvor, antreten, kräftig gießen und eine Handbreit Mulch darauf. Kein Schnitt nötig – alle paar Jahre die ältesten Triebe am Boden herausnehmen. So, wie sie hier steht, sieht sie nach etwa sechs Jahren aus.',
        ],
      }),
    },
    benjes: {
      name: 'Benjeshecke',
      h: [0.6, 1.05, 1.6],
      b: [0.6, 0.9, 1.4],
      std: 0.8,
      text: 'Schnittgut zwischen zwei Reihen Pfähle gelegt: Unterschlupf für Igel und Zaunkönig, bald grünt es.',
      bau: (K, X, a, e, k) => BW.benjes(X, a, e, k),
      liste(K, X) {
        K.fl('Garten', 'Haselpfähle Ø 5 cm, gespitzt', X.stueck, 'Stück');
        K.fl('Garten', 'Äste und Reisig aus eigenem Schnitt', r1(X.lang * X.b * X.h * 1.6), 'm³');
      },
      phasen: X => ({
        1: [
          'pfosten',
          'Pfähle',
          'Pfähle rammen',
          `Zwei Reihen Pfähle im Abstand von ${Math.round(X.b * 100)} cm entlang der Linie 40 cm tief rammen, alle 1,2 bis 1,5 m einen, die Reihen gegeneinander versetzt.`,
        ],
        2: [
          'schichten',
          'Äste schichten',
          'Äste einlegen',
          'Dicke Äste zuunterst, dünnes Reisig darüber, alles längs legen und kräftig festtreten. Kein Grünschnitt, der heizt sich auf. Es sackt jedes Jahr zusammen: im Herbst nachlegen. Was Vögel eintragen, wächst von selbst hindurch.',
        ],
      }),
    },
    lavendel: {
      name: 'Lavendelband',
      h: [0.3, 0.45, 0.6],
      b: [0.3, 0.45, 0.8],
      klein: true,
      std: 0.4,
      text: 'Duftet und summt von Juni bis August – am Weg, am Beet, vor der Mauer.',
      bau(K, X, a, e, k) {
        const L = LINIENLAVENDEL.band({ rnd, pm }, X, a, e, k);
        X.gruen = [...(X.gruen || []), ...L];
        X.stueck = (X.stueck || 0) + L.length;
        return 0;
      },
      liste(K, X) {
        K.fl('Garten', 'Lavendel im 9-cm-Topf (3 bis 4 je Meter)', X.stueck, 'Stück');
      },
    },
  });
  function hecke(K, T0, o, B) {
    const H = HECKEN[o.hecke] || HECKEN.schnitt,
      an = o.skizze ? null : o.stoss,
      W = linie(o.f, 0.1, an),
      hatTor = Number.isFinite(o.tor) && W.G > 2.2,
      tw = (o.torw || 1) + 0.1,
      ti = hatTor ? [clamp(o.tor + W.vorn - tw / 2, 0, W.G - tw), 0] : null;
    if (ti) ti[1] = ti[0] + tw;
    const NN = new Map(),
      X = {
        W,
        o,
        h: o.h,
        b: o.f.b,
        lang: W.G - (ti ? tw : 0),
        // (where it grows into another hedge its end is not rounded)
        stumpf: [!!(an && an.a && an.a.stumpf), !!(an && an.e && an.e.stumpf)],
        N(m, ph) {
          const k = m + '|' + ph;
          if (!NN.has(k)) NN.set(k, netz());
          return NN.get(k);
        },
      };
    // left and right of the gap
    const ST = ti
      ? [
          [0, ti[0]],
          [ti[1], W.G],
        ].filter(q => q[1] - q[0] > 0.5)
      : [[0, W.G]];
    let A = 0;
    ST.forEach((q, i) => (A += H.bau(K, X, q[0], q[1], i + 1) || 0));
    for (const [k, N] of NN) {
      const [m, ph] = k.split('|');
      teil(K, m, N, { ph: +ph, bt: 'Hecke' });
    }
    // what stops the walker; the strip of bark it stands in, where the lawn goes
    B.bareForm = [];
    ST.forEach(([a, e], i) => {
      for (const q of stuecke(W, a, e, 1.1))
        K.C.push([-q.L / 2, q.L / 2, -o.f.b * 0.45, o.f.b * 0.45, 0, o.h, { x: q.x, y: q.y, w: q.w, b: true }]);
      const L = [];
      for (let s = a; s < e; s += 0.2) L.push([W.at(s).x, W.at(s).y]);
      L.push([W.at(e).x, W.at(e).y]);
      const P = GBFORM.band(L, o.f.b * (H.streifen || 1) + 0.12, { natur: 1, k: 31 + i, kappe: 0.4 }).P;
      B.bareForm.push(P);
      const n0 = K.P.length;
      GBWEG.belag(K, P, 'mulch', { rand: 'weich', k: 7 + i, lose: 0.6, gras: 0.8, hoch: 0.02 });
      for (let j = n0; j < K.P.length; j++) Object.assign(K.P[j], { ph: 1, bt: 'Pflanzstreifen' });
    });
    K.phase(1);
    K.fl('Garten', 'Kompost für den Pflanzgraben', X.lang * 0.06, 'm³');
    // its soft shade on the ground
    const S = [];
    for (const [a, e] of ST)
      for (let s = a + o.f.b * 0.3; s < e - o.f.b * 0.2; s += o.f.b * 0.45) {
        const q = W.at(s);
        S.push([q.x, q.y, o.f.b * 0.5, 0.95]);
      }
    if (X.gruen)
      K.P.push({
        t: 'gruen',
        m: 'gruen',
        ph: 2,
        fein: clamp(Math.sqrt(38 / X.gruen.length), 0.35, 1),
        liste: X.gruen,
        bt: 'Hecke',
      });
    if (K.P.length) Object.assign(K.P[0], { boden: S, hoch: o.h });
    K.phase(2);
    if (H.liste) H.liste(K, X);
    K.fl('Garten', 'Rindenmulch oder Häcksel, 5 cm', X.lang * (o.f.b + 0.12));
    B.phasen = H.phasen ? H.phasen(X) : PHASEN.hecke(H, X);
    B.top = o.h;
    B.drape = true;
    B.name = H.name;
    B.info = { lang: r2(W.G), haut: r1(A), std: r1(X.lang * (H.std || 0.6)), arten: X.arten, pflanzen: X.stueck };
    return B;
  }

  // ---------------------------------------------------------------- walls (gb_linie_mauer.js) ----------------------------------------------------------------
  const MW = LINIENMAUER({
      netz,
      ecke,
      teil,
      linie,
      stuecke,
      riegel,
      holzTon: ton,
      farn: LF.farn,
      efeu: LF.efeu,
      rnd,
      pm,
      mix,
      mix3,
      mal,
      clamp,
      eins,
      kreuz,
      minus,
      TAU,
      r1,
      r2,
    }),
    MAUERN = MW.MAUERN;

  // ---------------------------------------------------------------- the adviser ----------------------------------------------------------------
  // Thüringer Nachbarrechtsgesetz § 45 (1): hedges up to 1 m high 0.25 m from the border, up to 1.5 m 0.50 m, up to 2 m 0.75 m, above that 0.75 m
  // plus what is higher than 2 m – from the middle of the plants (§ 47); beside fields, pasture, allotments twice as much (§ 46)
  const heckenAbstand = h =>
    h <= 1 ? 0.25 : h <= 1.5 ? 0.5 : h <= 2 ? 0.75 : Math.round((0.75 + (h - 2)) * 100) / 100;
  const komma = (v, n) => (n == null ? String(Math.round(v * 100) / 100) : v.toFixed(n)).replace('.', ',');
  const TIPP = {
    kastanie: [
      'Kastanienstaketen: Pfähle alle zwei Meter, in Kurven enger; die Rolle hält mit Krampen am Draht.',
      'Kastanie hält ohne Anstrich 15 bis 25 Jahre und vergraut silbern. Den Draht nicht hart spannen – so folgt der Zaun jeder Biegung und Mulde. Unten eine Handbreit Luft für Igel.',
    ],
    lattenzaun: [
      'Lattenzaun in der Kurve: kurze gerade Felder, der Riegel stößt immer am Pfosten.',
      'Je enger der Bogen, desto kürzer das Feld – über 15 Grad Knick je Pfosten liegt der Riegel nicht mehr an. Latten oben rund oder schräg, damit Wasser abläuft; unten 5 cm Luft zum Boden.',
    ],
    weidenzaun: [
      'Flechtzaun: Pfähle alle 40 cm, Ruten im Winter schneiden und frisch verflechten.',
      'Er biegt sich mit der Linie. Dicke und dünne Enden abwechseln, jede Reihe gegen die vorige. Frisch gesteckte Weidenpfähle treiben aus – wer das nicht will, nimmt Hasel. Hält acht bis zwölf Jahre.',
    ],
    haselzaun: [
      'Flechtzaun aus Hasel: Pfähle alle 50 cm, Ruten im Winter schneiden und frisch verflechten.',
      'Dicke Ruten vorher über dem Knie biegen, an den Enden zurückführen statt abschneiden. Er hält etwa sieben bis zehn Jahre; bleibt die unterste Rute ein paar Zentimeter über dem Boden, fault sie später. Einen Haselstrauch auf den Stock setzen – nach einigen Jahren wachsen die nächsten geraden Ruten.',
    ],
    zaun: [
      'Staketenzaun: Pfosten höchstens alle 1,90 m, in Kurven enger; unten eine Handbreit Luft für Igel.',
      'Kastanie und Lärche halten ohne Anstrich 15 bis 20 Jahre. Die Pfosten in Einschlaghülsen oder angespitzt gerammt statt in Beton – so bleiben sie trocken und der Zaun rückbaubar.',
    ],
    koppelzaun: [
      'Koppelzaun: Ziegen hält er nur mit Knotengitter oder Litze dahinter – sie steigen zwischen den Stangen durch.',
      'Die Pfosten angespitzt 70 cm tief rammen, die Stangen auf die Seite der Tiere, damit sie sie nicht abdrücken. Robinie und Eiche halten am längsten.',
    ],
    astzaun: [
      'Astzaun: Holz vom eigenen Schnitt, Eiche, Robinie und Hasel halten am längsten.',
      'Die Pfosten 60 cm tief; Äste dicht an dicht mit Kokosstrick oder Draht an zwei Stangen binden, Enden nicht in die Erde stellen – so faulen sie nicht. Einzelne Äste lassen sich jederzeit tauschen.',
    ],
    jaegerzaun: [
      'Jägerzaun in der Kurve: kurze Felder, das Gitter läuft über die Pfosten durch.',
      'Als Rolle gekauft und zwischen den Pfosten auseinandergezogen, an zwei Riegel genagelt. Unten 5 cm Luft, damit die Spitzen nicht faulen.',
    ],
    sichtschutz: [
      'Sichtschutz in der Kurve: Felder von höchstens 1,50 m, zwischen den Leisten eine Fuge für den Wind.',
      'Ab 1,80 m Höhe die Pfosten 80 cm tief setzen oder abstreben – der Wind drückt stark. Näher als 3 m an der Grenze vorher mit dem Nachbarn sprechen.',
    ],
    maschendraht: [
      'Maschendraht in der Kurve: an jedem Knick zieht der Draht nach innen – dort eine Strebe setzen.',
      'Pfosten alle 2,40 m in Punktfundamenten; das Geflecht erst spannen, wenn der Beton nach einer Woche fest ist. Unten eine Handbreit Luft für Igel. Mit Waldrebe, Geißblatt oder einer Hecke davor verschwindet er.',
    ],
    spaltzaun: [
      'Spaltzaun: die Riegel stecken lose in den Pfosten – zuerst Pfosten und Riegel im Wechsel, dann den nächsten Pfosten.',
      'Eiche oder Kastanie, gespalten statt gesägt, hält Jahrzehnte ohne Anstrich. Für Hühner oder Hund innen ein Drahtgeflecht anheften.',
    ],
  };
  const HTIPP = {
    schnitt: L => [
      `Schnitthecke ${komma(r1(L))} m: etwa ${Math.round(L * 3.5)} Pflanzen, Schnitt ab Ende Juni.`,
      'Drei bis vier Pflanzen je Meter (Hainbuche, Liguster, Feldahorn). Unten breiter lassen als oben, dann bekommt auch der Fuß Licht und bleibt dicht. Vom 1. März bis 30. September sind starke Rückschnitte verboten, Form- und Pflegeschnitte erlaubt (Bundesnaturschutzgesetz § 39 Abs. 5) – vor dem Schnitt nach Nestern sehen.',
    ],
    wolke: L => [
      `Wolkenhecke ${komma(r1(L))} m: jedes Jahr mit der Handschere nachformen, nie auf eine Schnur schneiden.`,
      'Eibe oder Berg-Ilex wachsen langsam und bleiben dicht; Buchs braucht wegen des Zünslers Aufmerksamkeit. Eibe ist giftig – nicht neben Weide und Ziegen. Bis die Kissen stehen, vergehen fünf bis acht Jahre.',
    ],
    wild: L => [
      `Blütenhecke ${komma(r1(L))} m: nicht in Form schneiden – alle paar Jahre die ältesten Triebe am Boden herausnehmen.`,
      'Heimische Sträucher ernähren die meisten Vögel und Wildbienen: Holunder, Hundsrose, Hasel, Kornelkirsche, Schneeball. Sie braucht 1,5 bis 2,5 m Breite – nicht zu nah an den Weg setzen. Schneeball und unreifer Holunder sind für Kinder und Ziegen nicht bekömmlich.',
    ],
    benjes: L => [
      `Benjeshecke ${komma(r1(L))} m: Platz für den Schnitt eines ganzen Winters, jedes Jahr etwas nachlegen.`,
      'Reisig und Äste längs einlegen, dicke unten. Ab März nicht mehr umschichten – dann wird darin gebrütet. Neben dem Haus oder der Feuerstelle ist trockenes Reisig eine Brandlast: mindestens 5 m Abstand.',
    ],
    lavendel: L => [
      `Lavendelband ${komma(r1(L))} m: volle Sonne, magerer Boden, im August nach der Blüte um ein Drittel einkürzen.`,
      'In schwerem Boden vorher eine Schaufel Splitt je Pflanze untermischen – er stirbt an nassen Füßen, nicht an Frost. Nie bis ins alte Holz schneiden.',
    ],
    buchs: L => [
      `Niedrige Einfassung ${komma(r1(L))} m: etwa ${Math.round(L * 7.5)} junge Pflanzen, Schnitt im Juni an einem trüben Tag.`,
      'Gegen den Buchsbaumzünsler ab April hineinsehen und Raupen absammeln – oder Berg-Ilex, Eibe oder Gamander nehmen, die er nicht frisst.',
    ],
  };
  // advice about one line: [[level, key, text, why] …]; X: { dist(P): metres of a chain of points from the border, or null without one }
  function rat(it, B, X) {
    const o = B.o,
      out = [],
      W = linie(o.f, 0.25);
    if (it.typ === 'hecke-frei') {
      const need = heckenAbstand(o.h),
        dm = X.dist ? X.dist(GBFORM.welt({ x: it.x, y: it.y, az: it.az }, W.L)) : 99,
        name = (HECKEN[o.hecke] || HECKEN.schnitt).name,
        law = `Thüringer Nachbarrechtsgesetz § 45 Abs. 1: Hecken bis 1 m Höhe 0,25 m, bis 1,5 m 0,50 m, bis 2 m 0,75 m, darüber 0,75 m plus die Mehrhöhe – gemessen von der Mitte der Pflanzen (§ 47), an der engsten Stelle der ganzen Linie. Neben Acker, Weide oder Kleingarten gilt das Doppelte (§ 46).`;
      if (dm < need - 1e-6)
        out.push([
          'warn',
          'hecke-grenze',
          `${name}, ${komma(o.h)} m hoch: an der engsten Stelle ${komma(dm, 1)} m von der Grenze – nötig sind ${komma(need)} m.`,
          law,
        ]);
      else if (dm < 2 * need)
        out.push([
          'hint',
          'hecke-grenze',
          `${name}: an der engsten Stelle ${komma(dm, 1)} m von der Grenze – das reicht (nötig ${komma(need)} m), neben Acker oder Weide aber das Doppelte.`,
          law,
        ]);
      const t = HTIPP[o.hecke];
      if (t) out.push(['tipp', 'hecke', ...t(W.G)]);
    } else if (it.typ === 'zaun-frei') {
      const t = TIPP[o.zaun];
      if (t)
        out.push([
          'tipp',
          'zaun',
          t[0],
          t[1] + ' Zäune an der Grenze mit dem Nachbarn absprechen; im Außenbereich vorher das Bauamt fragen.',
        ]);
      if (B.extra && B.extra.licht)
        out.push([
          B.extra.licht < 0.85 ? 'hint' : 'tipp',
          'tor',
          `Tor im Zaun: lichte Weite ${komma(B.extra.licht, 2)} m – die Schubkarre braucht 0,80 m, der Aufsitzmäher 1,10 m.`,
          'Beide Torpfosten 80 cm tief setzen, sie tragen den Flügel. Die Strebe läuft vom unteren Band hinauf zur Riegelseite – anders herum sackt der Flügel ab.',
        ]);
    } else if (it.typ === 'mauer-frei' && B.extra) {
      const E = B.extra,
        Lw = GBFORM.welt({ x: it.x, y: it.y, az: it.az }, W.L),
        dg = X.dist ? X.dist(Lw) - E.dick / 2 : 99;
      out.push([
        'tipp',
        'mauer',
        `${(MAUERN[o.mauer] || MAUERN.trocken).name}: am Fuß ${Math.round(E.dick * 100)} cm dick, ${E.lagen} Schichten, rund ${komma(E.t, 1)} t Stein.`,
        o.mauer === 'hang'
          ? 'Nicht die Erde drückt Mauern um, sondern Wasser, das dahinter steht und friert: 20 cm Kies dahinter und nirgends eine Wanne bilden. Den Mutterboden vorher abtragen, er kommt obenauf. Höher als 1 m lieber mit jemandem setzen, der es gelernt hat.'
          : o.mauer === 'friesen'
            ? 'Die größten Steine nach unten, eine Handbreit in den Boden; dazwischen und dahinter Erde stampfen und gleich bepflanzen – die Wurzeln halten den Wall zusammen.'
            : `Sie steht durch ihr Gewicht, ohne Mörtel: 30 cm gestampfter Schotter darunter, beide Seiten ${Math.round(E.an * 100)} cm je Meter nach innen geneigt, jede Fuge über einem Stein, je Meter ein langer Binder quer. Regen läuft durch, und in den Fugen leben Eidechsen und Wildbienen. Höher als 1 m lieber mit jemandem setzen, der es gelernt hat.`,
      ]);
      if (o.wuchs === 'efeu')
        out.push([
          'tipp',
          'efeu',
          'Efeu: jedes Frühjahr einmal zurückschneiden, sonst zieht er über Weg und Beet.',
          'In den Fugen heben alte Triebe mit den Jahren lose Decksteine an – solche Triebe früh herausnehmen. Er blüht im Herbst, wenn Bienen sonst kaum noch etwas finden. Die schwarzen Beeren sind für Kinder giftig.',
        ]);
      if (dg < Math.max(0.5, o.h))
        out.push([
          'hint',
          'mauer-grenze',
          `Nur ${komma(Math.max(0, dg), 1)} m bis zur Grenze: vorher mit dem Nachbarn sprechen.`,
          'Das Fundament bleibt auf dem eigenen Grund, und Wasser darf nicht hinüberlaufen. Ob eine Mauer direkt an der Grenze erlaubt ist, sagt das Bauamt.',
        ]);
    }
    // near the brook: what stands across the water holds back a flood and what it carries
    if (it.typ !== 'hecke-frei' && X.bach) {
      const db = X.bach(GBFORM.welt({ x: it.x, y: it.y, az: it.az }, W.L));
      if (db < 5)
        out.push([
          'hint',
          'bach',
          `${B.facts.name}: ${komma(Math.max(0, db), 1)} m vom Bach – im Gewässerrandstreifen.`,
          `Bei Hochwasser staut ein Zaun oder eine Mauer das Wasser und fängt Äste: längs zum Bach setzen, nie quer, Zäune mit weiten Feldern. Vorher die untere Wasserbehörde fragen${X.quelle ? ' (' + X.quelle + ')' : ''}.`,
        ]);
    }
    return out;
  }
  const hat = typ => !!SORTEN.klein[typ];
  // a stretch of the way in straight pieces no longer than `lang` and hardly bent: { x, y (the middle), L, w (degrees) }
  function stuecke(W, a, e, lang) {
    const out = [];
    let s = a;
    while (s < e - 1e-6) {
      let l = Math.min(lang, e - s);
      while (l > 0.3 && W.kr(s + l / 2) * l > 0.45) l *= 0.7;
      const p = W.at(s),
        q = W.at(s + l);
      out.push({
        x: (p.x + q.x) / 2,
        y: (p.y + q.y) / 2,
        L: Math.hypot(q.x - p.x, q.y - p.y),
        w: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI,
      });
      s += l;
    }
    return out;
  }

  // ---------------------------------------------------------------- the catalogue ----------------------------------------------------------------
  // a line to begin with when none was drawn: a calm swing as long as w
  const schwung = (w, a = 0.09) => {
    const h = Math.min(1.1, w * a);
    return [
      [-w / 2, -h * 0.7],
      [-w * 0.22, h * 0.8],
      [w * 0.14, -h * 0.35],
      [w / 2, h],
    ].map(p => p.map(r2));
  };
  const tw = { k: 'torw', def: 1 };
  // gate and gap: o.tor metres along the line (none without it), o.torw its clear width, o.torart 'tor' | 'luecke'
  // (a kind keeps to its own sizes: an edging does not become as high as a man when a tall hedge is changed into one)
  function anRein(an) {
    if (!an || typeof an !== 'object') return null;
    const zahl = (v, m) => Number.isFinite(v) && Math.abs(v) <= m,
      r = {};
    for (const k of ['a', 'e']) {
      const z = an[k];
      if (!z || typeof z !== 'object') continue;
      const y = {};
      if (zahl(z.s, 100) && z.s > 0) y.s = z.s;
      if (Array.isArray(z.q) && zahl(z.q[0], 100) && zahl(z.q[1], 100)) y.q = [z.q[0], z.q[1]];
      if (Array.isArray(z.n) && zahl(z.n[0], 2.1) && zahl(z.n[1], 2.1)) y.n = [z.n[0], z.n[1]];
      for (const w of ['ohne', 'stumpf']) if (z[w] === true) y[w] = true;
      if (typeof z.k === 'string') y.k = z.k.slice(0, 8);
      r[k] = y;
    }
    if (Array.isArray(an.m)) {
      const m = an.m.filter(v => zahl(v, 100) && v > 0).slice(0, 40);
      if (m.length) r.m = m;
    }
    return Object.keys(r).length ? r : null;
  }
  function eigen(o, r) {
    const Z = r.hecke ? HECKEN[r.hecke] : r.mauer ? MAUERN[r.mauer] : ZAEUNE[r.zaun],
      hm = Z && (Z.hm || Z.h);
    if (hm) r.h = Math.round((Number.isFinite(o.h) ? clamp(o.h, hm[0], hm[2]) : hm[1]) * 20) / 20;
    // a wall is as thick as its height asks for, or thicker
    if (r.mauer && r.f) {
      const d = MW.dick(r);
      r.f = Object.assign({}, r.f, { b: o.f && o.f.b > d ? Math.min(1.6, o.f.b) : d });
      Object.assign(r, GBFORM.mass(r.f));
    }
    if (Z && Z.b && r.f) {
      r.f = Object.assign({}, r.f, { b: o.f && Number.isFinite(o.f.b) ? clamp(r.f.b, Z.b[0], Z.b[2]) : Z.b[1] });
      Object.assign(r, GBFORM.mass(r.f));
    }
    if (Number.isFinite(o.tor) && o.tor >= 0 && o.tor < 200) r.tor = r2(o.tor);
    else delete r.tor;
    r.torw = Number.isFinite(o.torw) ? r2(clamp(o.torw, 0.8, 1.6)) : tw.def;
    // how its ends meet others: worked out (gb_linie_stoss.js), never chosen
    const an = anRein(o.stoss);
    if (an) r.stoss = an;
    else delete r.stoss;
  }
  const wahlVon = (L, o = {}) =>
    Object.entries(L).map(([id, z]) => Object.assign({ id, name: z.name, text: z.text }, o));
  // cards beside those of the kinds: what one would have to put together from two choices
  const DAZU = {
    'zaun-frei': b => [
      {
        id: 'rosen',
        name: 'Zaun mit Kletterrosen',
        text: 'Lattenzaun, vergraut, und Rosen, die sich darüberlegen – der Bauerngarten im Juni.',
        o: { zaun: 'lattenzaun', ranke: 'rosen', h: 1.1 },
        f: { p: schwung(5.6), b },
      },
    ],
    'mauer-frei': () => [
      {
        id: 'efeu',
        name: 'Alte Mauer mit Efeu',
        text: 'Seit Jahren überwachsen, an manchen Stellen bis über die Decksteine, grün auch im Winter.',
        o: { mauer: 'trocken', stein: 'sand', wuchs: 'efeu', h: 0.95 },
        f: { p: schwung(5.6), b: MW.dick({ mauer: 'trocken', h: 0.95 }) },
      },
    ],
  };
  const SORTEN = {
    typen: (H, FEST) => {
      const mk = (id, name, text, m, lim, breit, wahl, gr) => ({
        id,
        name,
        gruppe: 'Hecken und Zäune',
        kind: 'klein',
        fl: true, // as the hedges and fences in straight pieces: no building, no plan for the crew; it lies on the ground as a line
        frei: 'linie',
        text,
        def: Object.assign(
          H({ w: m.w, d: m.d, h: m.h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false }),
          { torw: 1 },
          Object.fromEntries(wahl.map(e => [e.k, e.def]))
        ),
        gr,
        lim,
        breit,
        fest: FEST,
        wahl,
        form: r => ({ p: schwung(r.w), b: m.b }),
        rein: eigen,
        // one card of the library a kind (gb_mehr_formen.js)
        karten: Object.entries({ hecke: HECKEN, zaun: ZAEUNE, mauer: MAUERN }[wahl[0].k])
          .map(([k, z]) => ({
            id: k,
            name: z.name,
            text: z.text,
            o: Object.assign({ [wahl[0].k]: k, h: (z.hm || z.h)[1] }, z.stein ? { stein: z.stein } : {}),
            f: { p: schwung(5.6), b: z.b ? z.b[1] : z.dick ? MW.dick({ mauer: k, h: z.h[1] }) : m.b },
            // (tools/garten/bilder.py looks from the line's left: there the picture shall show the stones, not the earth)
            ...(z.hang ? { bild: { hang: 'rechts' } } : {}),
          }))
          .concat(DAZU[id] ? DAZU[id](m.b) : []),
      });
      const TOR = {
        k: 'torart',
        name: 'Durchgang',
        def: 'tor',
        opt: [
          { id: 'tor', name: 'Tor', text: 'ein Flügel, geht auf' },
          { id: 'luecke', name: 'Lücke', text: 'offen' },
        ],
        wenn: () => false, // (not among the chips: „Durchgang“ is a section of its own – gg/gg_linien.js)
      };
      return [
        mk(
          'hecke-frei',
          'Hecke',
          'Eine Hecke in weichem Schwung: glatt geschnitten, in Wolken, blühend und frei wachsend oder als niedriges Band – der Grenzabstand hängt von der Höhe ab.',
          { w: 8, d: 1.6, h: 1.5, b: 0.7 },
          { w: [0.5, 80], d: [0.2, 80], h: [0.2, 3.5] },
          [0.25, 0.7, 2.4],
          [{ k: 'hecke', name: 'Art', def: 'schnitt', opt: wahlVon(HECKEN) }],
          [
            ['kurz', 5, 1.4, 1.5],
            ['mittel', 8, 1.6, 1.5],
            ['lang', 14, 2, 1.8],
          ]
        ),
        mk(
          'zaun-frei',
          'Zaun',
          'Ein Zaun, der Kurven kann: Pfosten für Pfosten entlang der Linie gesetzt, mit Tor oder Lücke, wo du willst.',
          { w: 8, d: 1, h: 1.05, b: 0.12 },
          { w: [0.5, 80], d: [0.1, 80], h: [0.3, 2] },
          [0.12, 0.12, 0.12],
          [
            { k: 'zaun', name: 'Art', def: 'kastanie', opt: wahlVon(ZAEUNE) },
            {
              k: 'holz',
              name: 'Holz',
              def: 'grau',
              opt: [
                { id: 'neu', name: 'frisch', text: 'das erste Jahr' },
                { id: 'grau', name: 'vergraut', text: 'nach ein paar Sommern' },
                { id: 'moos', name: 'bemoost', text: 'alt' },
              ],
            },
            TOR,
            {
              k: 'ranke',
              name: 'Am Zaun',
              def: 'ohne',
              opt: [
                { id: 'ohne', name: 'nichts', text: 'nur der Zaun' },
                { id: 'rosen', name: 'Kletterrosen', text: 'blühen von Juni bis in den Herbst' },
                { id: 'waldrebe', name: 'Clematis', text: 'große Blüten in Blau und Rosa' },
                { id: 'efeu', name: 'Efeu', text: 'eine grüne Wand, auch im Winter' },
              ],
            },
            {
              k: 'saum',
              name: 'Am Boden',
              def: 'gras',
              opt: [
                { id: 'gras', name: 'etwas Gras', text: 'bleibt stehen, wo der Mäher nicht hinkommt' },
                { id: 'kahl', name: 'gemäht', text: 'sauber bis an den Zaun, auch für Kies und Pflaster' },
              ],
            },
          ],
          [
            ['kurz', 4, 0.8, 1.05],
            ['mittel', 8, 1, 1.05],
            ['lang', 14, 1.4, 1.05],
          ]
        ),
        mk(
          'mauer-frei',
          'Trockenmauer',
          'Eine Mauer aus Natursteinen in weichem Schwung, ohne Mörtel geschichtet – hier wohnen Eidechsen, Bienen und Thymian.',
          { w: 6, d: 1.2, h: 0.9, b: 0.6 },
          { w: [0.8, 60], d: [0.3, 60], h: [0.35, 1.5] },
          [0.4, 0.6, 1.6],
          [
            { k: 'mauer', name: 'Art', def: 'trocken', opt: wahlVon(MAUERN) },
            { k: 'stein', name: 'Stein', def: 'sand', opt: wahlVon(MW.STEINE) },
            { k: 'wuchs', name: 'Bewuchs', def: 'etwas', opt: MW.BEWUCHS },
            {
              k: 'sitz',
              name: 'Sitzfläche',
              def: 'holz',
              opt: [
                { id: 'holz', name: 'Eichenbretter', text: 'trocken und warm, auch im Frühjahr' },
                { id: 'stein', name: 'nur Stein', text: 'breite Platten' },
              ],
              wenn: o => o.mauer === 'sitz',
            },
            {
              k: 'hang',
              name: 'Hang',
              def: 'links',
              opt: [
                { id: 'links', name: 'links', text: 'links der Linie, so wie sie gezeichnet wurde' },
                { id: 'rechts', name: 'rechts', text: 'rechts der Linie' },
              ],
              wenn: o => o.mauer === 'hang',
            },
          ],
          [
            ['kurz', 4, 0.9, 0.9],
            ['mittel', 7, 1.2, 0.9],
            ['lang', 12, 1.6, 0.9],
          ]
        ),
      ];
    },
    klein: { 'hecke-frei': hecke, 'zaun-frei': zaun, 'mauer-frei': MW.mauer },
    ganz: {},
  };

  return {
    linie,
    posten,
    stuecke,
    netz,
    loft,
    rohr,
    scheit,
    rundpfosten,
    riegel,
    latte,
    teil,
    ton,
    zaun,
    hecke,
    torblatt,
    rat,
    hat,
    heckenAbstand,
    SORTEN,
    ZAEUNE,
    HECKEN,
    MAUERN,
    STEINE: MW.STEINE,
    stein: MW.stein,
    halb: MW.halb,
    HOLZ,
    BRETT,
  };
})();
if (typeof window !== 'undefined') window.GBLINIE = GBLINIE;
