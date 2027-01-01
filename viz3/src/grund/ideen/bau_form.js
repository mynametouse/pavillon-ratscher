// ===================== planer: a thing built after its plan (BAUFORM, pure) =====================
// The parts of a building plan (bau_plan.js) as geometry: boards with broken edges, posts, turned pots, cushions, stones, leaves. What a plan does not say, a hand that builds does: no edge is
// quite sharp, no board quite like the next, in the corners it is darker. Worked out beside the page (grund/lazy/ideen.js op 'baue'); bau_stoff.js gives it its surfaces.
//   BAUFORM.baue(plan, { ziel }) → { L: [{ mat, pos, nor, uv, far, idx, st: [number of a piece, its first point, how many, …] }], box: [x0, y0, z0, x1, y1, z1], dreiecke, stuecke, geraten: how much of it was concluded (0 … 1) }
//     { trenne: (piece (BAUPLAN.stuecke), its number there) → a word }: what has another word stays a body of its own, L: { mat, teil: that word, … }: the leaf of a door, what comes in one step of the building
//     { grob: as simple as it goes, nur: (piece) → is it wanted, schatten: false }: for whoever only wants to measure it (bau_orte.js)
//     metres, x to the right, y up, z to the front; on the ground      far: shade at every point, linear (a plant: its colour)      uv: metres; along the grain is v      ziel: triangles at most
import { Earcut } from 'three/src/extras/Earcut.js';
import { BAUBILD } from './bau_bild.js';
import { BAUPLAN } from './bau_plan.js';
export const BAUFORM = (() => {
  const { abs, max, min, round, floor, ceil, sin, cos, tan, sqrt, hypot, PI, sign } = Math;
  // (materials with a grain: it runs along the longest side; all others lie upright)
  const FASER = new Set(['wood', 'paint', 'straw', 'wicker']),
    WEICH = new Set(['cloth']),
    LICHT = new Set(['glass', 'water', 'glow']); // (light goes through them or comes out of them: no shade on them, none from them)
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dazu = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    fern = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    eins = a => {
      const l = hypot(...a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    neu = () => ({ pos: [], nor: [], uv: [], idx: [], far: null }),
    punkt = (N, p, n, u, v) => (N.pos.push(p[0], p[1], p[2]), N.nor.push(n[0], n[1], n[2]), N.uv.push(u, v), N.pos.length / 3 - 1); // prettier-ignore
  // a triangle the way round its normals say
  function dreieck(N, a, b, c) {
    const P = i => [N.pos[i * 3], N.pos[i * 3 + 1], N.pos[i * 3 + 2]],
      A = P(a),
      n = kreuz(dazu(P(b), A, -1), dazu(P(c), A, -1)),
      m = [0, 1, 2].map(k => N.nor[a * 3 + k] + N.nor[b * 3 + k] + N.nor[c * 3 + k]);
    if (skal(n, m) >= 0) N.idx.push(a, b, c);
    else N.idx.push(a, c, b);
  }
  const viereck = (N, a, b, c, d) => (dreieck(N, a, b, c), dreieck(N, a, c, d));

  // ---------------- boxes: boards, slabs, cushions ----------------
  // its edges are round with radius r, in k steps; weich: a cushion, thick in the middle
  function kasten([w, h, d], r, k, faser, weich, muster) {
    const N = neu(),
      A = [w / 2, h / 2, d / 2],
      lang = A.indexOf(max(...A));
    if (k === 1 && r > 0 && !weich) {
      // (most boards: six sides, twelve broken edges, eight corners. An edge turns from one side to the other, its light shows it round)
      const ecke = (f, s, wie = f) => {
        const P = [0, 1, 2].map(e => s[e] * (A[e] - (e === f ? 0 : r))),
          n = [0, 0, 0],
          [p, q] = [(wie + 1) % 3, (wie + 2) % 3],
          [u, v] = p === (faser ? lang : wie === 1 ? 2 : 1) ? [q, p] : [p, q];
        n[f] = s[f];
        return punkt(N, P, n, P[u] + (muster ? A[u] : (wie + 1) * (faser ? 0.37 : 0)), P[v] + (muster ? A[v] : 0));
      };
      for (let p = 0; p < 3; p++) {
        // (what is printed on a side goes on round its upper and lower edge)
        const [f, q] = [
            [2, 1],
            [0, 2],
            [0, 1],
          ][p],
          s = (a, b, c) => [0, 1, 2].map(e => (e === p ? a : e === f ? b : c));
        for (const b of [1, -1]) {
          viereck(N, ecke(p, s(b, -1, -1)), ecke(p, s(b, 1, -1)), ecke(p, s(b, 1, 1)), ecke(p, s(b, -1, 1)));
          for (const c of [1, -1]) viereck(N, ecke(f, s(-1, b, c)), ecke(f, s(1, b, c)), ecke(q, s(1, b, c), f), ecke(q, s(-1, b, c), f)); // prettier-ignore
        }
      }
      for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) dreieck(N, ecke(0, [a, b, c]), ecke(1, [a, b, c], 0), ecke(2, [a, b, c], 0)); // prettier-ignore
      return N;
    }
    const duenn = A.indexOf(min(...A)),
      // (a cushion is thick in the middle: that needs points along and across it, none through its thickness)
      reihe = (a, e) => {
        const L = [],
          R = r > 0 ? r : 0,
          mitten = weich && e !== duenn ? 5 : 1;
        for (let i = 0; i < (R ? k : 0); i++)
          L.push([-(a - R) - R * tan((PI / 4) * (1 - i / k)), -R * tan((PI / 4) * (1 - i / k))]);
        for (let i = 0; i <= mitten; i++) L.push([(a - R) * ((2 * i) / mitten - 1), 0]);
        for (let i = 1; i <= (R ? k : 0); i++)
          L.push([a - R + R * tan((PI / 4) * (i / k)), R * tan((PI / 4) * (i / k))]);
        return L;
      },
      G = A.map(reihe);
    for (let f = 0; f < 3; f++)
      for (const s of [1, -1]) {
        const [p, q] = [(f + 1) % 3, (f + 2) % 3],
          J = [];
        for (const [cq, dq] of G[q])
          for (const [cp, dp] of G[p]) {
            const o = [0, 0, 0],
              P = [0, 0, 0];
            o[p] = dp;
            o[q] = dq;
            o[f] = s * (r || 1);
            const n = eins(o);
            P[p] = max(-(A[p] - r), min(A[p] - r, cp)) + n[p] * r;
            P[q] = max(-(A[q] - r), min(A[q] - r, cq)) + n[q] * r;
            P[f] = s * (A[f] - r) + n[f] * r;
            // (grain along the longest side; else upright as it stands)
            const hoch = faser ? lang : f === 1 ? 2 : 1,
              [u, v] = p === hoch ? [q, p] : q === hoch ? [p, q] : [p, q];
            J.push(punkt(N, P, n, P[u] + (muster ? A[u] : (f + 1) * (faser ? 0.37 : 0)), P[v] + (muster ? A[v] : 0)));
          }
        const m = G[p].length;
        for (let j = 0; j < G[q].length - 1; j++) for (let i = 0; i < m - 1; i++) viereck(N, J[j * m + i], J[j * m + i + 1], J[(j + 1) * m + i + 1], J[(j + 1) * m + i]); // prettier-ignore
      }
    if (weich) {
      const [a, b] = [0, 1, 2].filter(i => i !== duenn);
      for (let i = 0; i < N.pos.length; i += 3) {
        const [x, y] = [N.pos[i + a] / A[a], N.pos[i + b] / A[b]];
        N.pos[i + duenn] *= 0.66 + 0.44 * (1 - min(1, x ** 4)) * (1 - min(1, y ** 4));
      }
      glaette(N, 80);
    }
    return N;
  }

  // ---------------- something along a line ----------------
  // the outline of a bar: across (x), the other way (y); rect with broken edges, or round
  function schnitt([a, b], rund, fein, fase) {
    if (rund) {
      // (a wire as thin as a pencil is round with eight sides)
      const n = max(6, round((2.2 + 140 * min(0.1, max(a, b)) + 90 * max(0, max(a, b) - 0.1)) * fein) * 2);
      return { glatt: true, P: Array.from({ length: n }, (_, i) => [(a / 2) * cos((2 * PI * i) / n), (b / 2) * sin((2 * PI * i) / n)]) }; // prettier-ignore
    }
    const f = fase ? min(0.006, a * 0.14, b * 0.14) : 0,
      [x, y] = [a / 2, b / 2];
    return { glatt: false, P: f ? [[x, -y + f], [x, y - f], [x - f, y], [-x + f, y], [-x, y - f], [-x, -y + f], [-x + f, -y], [x - f, -y]] : [[x, -y], [x, y], [-x, y], [-x, -y]] }; // prettier-ignore
  }
  // R: places along it [{ p, x, y, s: [sx, sy] }], its outline drawn from each to the next; zu: a ring
  function zug(R, { P, glatt }, zu) {
    const N = neu(),
      n = P.length,
      weg = [0];
    for (let i = 1; i < R.length; i++) weg.push(weg[i - 1] + fern(R[i].p, R[i - 1].p));
    const at = (r, [u, v]) => dazu(dazu(r.p, r.x, u * r.s[0]), r.y, v * r.s[1]),
      um = [0];
    for (let k = 1; k <= n; k++) um.push(um[k - 1] + hypot(P[k % n][0] - P[k - 1][0], P[k % n][1] - P[k - 1][1]));
    if (glatt) {
      const J = R.map((r, i) =>
        Array.from({ length: n + 1 }, (_, k) => {
          const q = P[k % n],
            l = P[(k + 1) % n],
            j = P[(k + n - 1) % n],
            nx = l[1] - j[1],
            ny = j[0] - l[0];
          return punkt(N, at(r, q), eins(dazu(dazu([0, 0, 0], r.x, nx / r.s[0]), r.y, ny / r.s[1])), um[k], weg[i]);
        })
      );
      for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) viereck(N, J[i - 1][k], J[i - 1][k + 1], J[i][k + 1], J[i][k]); // prettier-ignore
    } else
      for (let k = 0; k < n; k++) {
        const q = P[k],
          l = P[(k + 1) % n],
          breit = um[k + 1] - um[k],
          ab = k * 0.31;
        let alt = null;
        for (let i = 0; i < R.length; i++) {
          const r = R[i],
            nn = eins(dazu(dazu([0, 0, 0], r.x, l[1] - q[1]), r.y, q[0] - l[0])),
            a = punkt(N, at(r, q), nn, ab, weg[i]),
            b = punkt(N, at(r, l), nn, ab + breit, weg[i]);
          if (alt) viereck(N, alt[0], alt[1], b, a);
          alt = [a, b];
        }
      }
    // its two ends
    if (!zu)
      for (const [r, q, v] of [
        [R[0], R[1], -1],
        [R[R.length - 1], R[R.length - 2], 1],
      ]) {
        const nn = eins(dazu(r.p, q.p, -1)),
          J = P.map(p => punkt(N, at(r, p), nn, p[0], p[1] + v * 0.1));
        for (let k = 1; k < n - 1; k++) dreieck(N, J[0], J[k], J[k + 1]);
      }
    return N;
  }
  function stab({ from, to, thick, end, round: rund }, fein, fase) {
    const d = eins(dazu(to, from, -1)),
      x = abs(d[1]) > 0.999 ? [1, 0, 0] : eins(kreuz(d, [0, 1, 0])),
      y = eins(kreuz(x, d)),
      e = end || thick,
      S = schnitt(thick, rund, fein, fase);
    // (towards its front for an upright one: across is x, the other way z)
    return zug([{ p: from, x, y, s: [1, 1] }, { p: to, x, y, s: [max(1e-3, e[0] / thick[0]), max(1e-3, e[1] / thick[1])] }], S); // prettier-ignore
  }
  // a smooth line through points (Catmull and Rom, centripetal)
  function kurve(P, zu, teilung) {
    const n = P.length;
    if (n < 3 && !zu) return P;
    const am = i =>
        zu
          ? P[(i + n) % n]
          : i < 0
            ? dazu(P[0], dazu(P[1], P[0], -1), -1)
            : i >= n
              ? dazu(P[n - 1], dazu(P[n - 1], P[n - 2], -1))
              : P[i],
      L = [];
    for (let i = 0; i < (zu ? n : n - 1); i++) {
      const [a, b, c, d] = [am(i - 1), am(i), am(i + 1), am(i + 2)],
        t1 = sqrt(fern(a, b)) || 1e-4,
        t2 = t1 + (sqrt(fern(b, c)) || 1e-4),
        t3 = t2 + (sqrt(fern(c, d)) || 1e-4),
        k = max(2, min(14, ceil(fern(b, c) / teilung)));
      for (let j = 0; j < k; j++) {
        const t = t1 + ((t2 - t1) * j) / k,
          m = (p, q, u, v) => p.map((w, e) => (w * (v - t) + q[e] * (t - u)) / (v - u)),
          A1 = m(a, b, 0, t1),
          A2 = m(b, c, t1, t2),
          A3 = m(c, d, t2, t3);
        L.push(m(m(A1, A2, 0, t2), m(A2, A3, t1, t3), t1, t2));
      }
    }
    if (!zu) L.push(P[n - 1]);
    return L;
  }
  function rohr({ path, thick, closed, round: rund }, fein, fase) {
    const lang = path.reduce((s, p, i) => s + (i ? fern(p, path[i - 1]) : 0), 0),
      P = kurve(path, closed, max(0.012, lang / (36 * fein + 6))),
      n = P.length,
      T = P.map((_, i) => eins(dazu(P[closed ? (i + 1) % n : min(n - 1, i + 1)], P[closed ? (i + n - 1) % n : max(0, i - 1)], -1))); // prettier-ignore
    // its width lies across the plane it bends in, its thickness in that plane; the frame goes along without turning about itself
    const m = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / n);
    let quer = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const c = kreuz(dazu(P[i], m, -1), dazu(P[(i + 1) % n], m, -1)),
        // (a line that bends one way and back again: every bend counts, whichever way it goes)
        k = i ? kreuz(T[i - 1], T[i]) : [0, 0, 0],
        d = skal(k, quer) < 0 ? -1 : 1;
      quer = dazu(dazu(quer, k, d * lang * 0.5), c, skal(c, quer) < 0 ? -0.2 : 0.2);
    }
    quer = dazu(quer, T[0], -skal(quer, T[0]));
    let x =
      hypot(...quer) > 1e-3 * lang * lang ? eins(quer) : abs(T[0][1]) > 0.98 ? [1, 0, 0] : eins(kreuz(T[0], [0, 1, 0]));
    const R = P.map((p, i) => {
      x = eins(dazu(x, T[i], -skal(x, T[i])));
      return { p, x, y: eins(kreuz(x, T[i])), s: [1, 1] };
    });
    if (closed) {
      // (and comes back to where it began: what it has turned by then is taken back little by little)
      const z = eins(dazu(R[0].x, T[0], -skal(R[0].x, T[0]))),
        e = eins(dazu(R[n - 1].x, T[0], -skal(R[n - 1].x, T[0]))),
        w = Math.atan2(skal(kreuz(e, z), T[0]), skal(e, z));
      R.forEach((r, i) => {
        const v = (w * i) / n,
          a = r.x;
        r.x = dazu(a.map(q => q * cos(v)), kreuz(T[i], a), sin(v)); // prettier-ignore
        r.y = eins(kreuz(r.x, T[i]));
      });
      R.push({ ...R[0] });
    }
    return zug(gerafft(R, max(0.0004, 0.025 * min(...thick)) / fein), schnitt(thick, rund !== false, fein, fase), closed); // prettier-ignore
  }
  // where a line runs straight on it needs no points between: none that is left out lies further off than e
  function gerafft(R, e) {
    const L = [R[0]];
    for (let a = 0, b; a < R.length - 1; a = b) {
      b = a + 1;
      for (let c = a + 2; c < R.length; c++) {
        const d = eins(dazu(R[c].p, R[a].p, -1));
        let ab = 0;
        for (let i = a + 1; i < c; i++) {
          const q = dazu(R[i].p, R[a].p, -1);
          ab = max(
            ab,
            fern(
              q,
              d.map(v => v * skal(q, d))
            )
          );
        }
        if (ab > e || skal(d, eins(dazu(R[a + 1].p, R[a].p, -1))) < 0.97) break;
        b = c;
      }
      L.push(R[b]);
    }
    return L;
  }

  // links in each other, every other one turned
  function kette({ path, thick, link }, fein) {
    const N = neu(),
      P = kurve(path, false, link * 0.5),
      weg = [0];
    for (let i = 1; i < P.length; i++) weg.push(weg[i - 1] + fern(P[i], P[i - 1]));
    const teilung = max(link - thick * 2.2, thick * 2),
      n = min(260, max(1, round(weg[weg.length - 1] / teilung))),
      w = link * 0.36,
      S = schnitt([thick, thick], true, 0.01, false);
    S.P = Array.from({ length: fein > 0.6 ? 6 : 4 }, (_, i, L = fein > 0.6 ? 6 : 4) => [(thick / 2) * cos((2 * PI * i) / L), (thick / 2) * sin((2 * PI * i) / L)]); // prettier-ignore
    let x = null;
    for (let i = 0, k = 1; i < n; i++) {
      const s = ((i + 0.5) / n) * weg[weg.length - 1];
      while (k < P.length - 1 && weg[k] < s) k++;
      const d = eins(dazu(P[k], P[k - 1], -1)),
        m = dazu(P[k - 1], dazu(P[k], P[k - 1], -1), (s - weg[k - 1]) / max(1e-9, weg[k] - weg[k - 1]));
      if (!x) x = abs(d[1]) > 0.98 ? [1, 0, 0] : eins(kreuz(d, [0, 1, 0]));
      x = eins(dazu(x, d, -skal(x, d)));
      const b = i % 2 ? eins(kreuz(d, x)) : x,
        o = kreuz(d, b),
        R = [],
        e = fein > 0.6 ? 4 : 2;
      for (const q of [1, -1])
        for (let j = 0; j <= e; j++) {
          const a = (PI * j) / e - PI / 2 + (q < 0 ? PI : 0),
            r = (w - thick) / 2,
            t = (link - w) / 2;
          R.push({ p: dazu(dazu(m, d, q * t + cos(a) * r), b, sin(a) * r), x: eins(dazu(d.map(v => v * cos(a)), b, sin(a))), y: o, s: [1, 1] }); // prettier-ignore
        }
      R.push({ ...R[0] });
      const T = zug(R, S, true),
        ab = N.pos.length / 3;
      for (const f of ['pos', 'nor', 'uv']) for (const v of T[f]) N[f].push(v);
      for (const v of T.idx) N.idx.push(v + ab);
    }
    return N;
  }

  // ---------------- turned on a wheel ----------------
  // an outline of a few points: gentle bends are meant as curves, sharp ones as edges
  function weiches(P, zu, grad = 42, teilung = 0.02) {
    const n = P.length,
      W = P.map((p, i) => {
        if (!zu && (i === 0 || i === n - 1)) return true;
        const a = P[(i + n - 1) % n],
          b = P[(i + 1) % n],
          u = [p[0] - a[0], p[1] - a[1]],
          v = [b[0] - p[0], b[1] - p[1]],
          l = hypot(...u) * hypot(...v);
        return l < 1e-12 || (u[0] * v[0] + u[1] * v[1]) / l < cos((grad * PI) / 180);
      });
    // pieces from edge to edge: [{ p, kante }]
    const L = [];
    let a = zu ? max(0, W.indexOf(true)) : 0;
    if (zu && !W.includes(true)) return straff(kurve(P.map(p => [...p, 0]), true, teilung).map(p => ({ p: [p[0], p[1]], kante: false })), teilung * 0.018); // prettier-ignore
    for (let g = 0, k = a; g < (zu ? n : n - 1);) {
      const S = [P[k % n]];
      do (S.push(P[++k % n]), g++);
      while (!W[k % n] && g < (zu ? n : n - 1));
      const K = S.length > 2 ? kurve(S.map(p => [...p, 0]), false, teilung) : S.map(p => [...p, 0]); // prettier-ignore
      K.slice(0, -1).forEach((p, i) => L.push({ p: [p[0], p[1]], kante: i === 0 }));
      if (!zu && g >= n - 1) L.push({ p: P[n - 1], kante: true });
    }
    return straff(L, teilung * 0.018);
  }
  // (as with tubes: where it runs straight on, no points between)
  function straff(L, e) {
    const A = [L[0]],
      d = (p, a, c) =>
        abs((c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])) / (hypot(c[0] - a[0], c[1] - a[1]) || 1);
    for (let a = 0, b; a < L.length - 1; a = b) {
      b = a + 1;
      for (let c = a + 2; c < L.length && !L[c - 1].kante; c++) {
        let ab = 0;
        for (let i = a + 1; i < c; i++) ab = max(ab, d(L[i].p, L[a].p, L[c].p));
        if (ab > e) break;
        b = c;
      }
      A.push(L[b]);
    }
    return A;
  }
  function gedreht({ profile, sides }, fein, fuge) {
    const N = neu(),
      gross = max(...profile.map(p => p[0])),
      fuss = min(...profile.map(p => p[1])),
      // (bricks: a whole number of them round about, two courses that differ make one piece of the pattern)
      um = fuge ? max(2, 2 * round((PI * gross) / fuge)) * fuge : 2 * PI * gross,
      L = weiches(profile, false, 42, max(0.006, gross * 0.12) / fein),
      n = sides || max(12, round((18 + 46 * min(1, gross * 1.6)) * fein)),
      weg = [0];
    for (let i = 1; i < L.length; i++)
      weg.push(weg[i - 1] + hypot(L[i].p[0] - L[i - 1].p[0], L[i].p[1] - L[i - 1].p[1]));
    // (which way is out: on the left of a line that goes up outside and down inside)
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1],
        b = L[i],
        nr = (q, vor, nach) => {
          const t = (u, v) => eins([v.p[1] - u.p[1], -(v.p[0] - u.p[0]), 0]);
          if (q.kante || !vor || !nach) return t(a, b);
          return eins(dazu(t(vor, q), t(q, nach)));
        },
        na = nr(a, L[i - 2], b),
        nb = nr(b, a, L[i + 1]),
        steil = abs(b.p[1] - a.p[1]) > abs(b.p[0] - a.p[0]),
        [va, vb] = fuge && steil ? [a.p[1] - fuss, b.p[1] - fuss] : [weg[i - 1], weg[i]];
      if (hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) < 1e-6) continue;
      let alt = null;
      for (let k = 0; k <= n; k++) {
        const w = (2 * PI * k) / n + (sides ? PI / n : 0),
          am = (q, m, v, e = 0) => {
            const ww = sides ? (2 * PI * (k + e)) / n + PI / n : w;
            return punkt(N, [q.p[0] * sin(ww), q.p[1], q.p[0] * cos(ww)], [m[0] * sin(sides ? w + PI / n : w), m[1], m[0] * cos(sides ? w + PI / n : w)], (um * (k + e)) / n, v); // prettier-ignore
          };
        if (sides) {
          if (k < n) viereck(N, am(a, na, va), am(a, na, va, 1), am(b, nb, vb, 1), am(b, nb, vb)); // prettier-ignore
          continue;
        }
        const q = [am(a, na, va), am(b, nb, vb)];
        if (alt) {
          if (a.p[0] > 1e-6) dreieck(N, alt[0], q[0], q[1]);
          if (b.p[0] > 1e-6) dreieck(N, alt[0], q[1], alt[1]);
        }
        alt = q;
      }
    }
    return N;
  }

  // ---------------- boards of any outline ----------------
  const flaeche = P =>
    P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
  // moved inwards by e (a hole: outwards)
  const einwaerts = (P, e) =>
    P.map((p, i) => {
      const n = P.length,
        t = (a, b) => {
          const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        },
        u = t(P[(i + n - 1) % n], p),
        v = t(p, P[(i + 1) % n]),
        m = [u[0] + v[0], u[1] + v[1]],
        k = min(2.5, 2 / max(1e-6, m[0] ** 2 + m[1] ** 2));
      return [p[0] + m[0] * k * e, p[1] + m[1] * k * e];
    });
  // a hole that reaches its board's edge (a door down to the ground) stays a hair within it: the cutter of polygons knows no holes that touch
  function innen(H, A, e = 0.0015) {
    const n = A.length,
      // the nearest place on the edge, and whether a point lies within
      rand = p => {
        let b = null,
          drin = false;
        for (let i = 0; i < n; i++) {
          const a = A[i],
            c = A[(i + 1) % n],
            [u, v] = [c[0] - a[0], c[1] - a[1]],
            l = u * u + v * v || 1e-12,
            t = max(0, min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / l)),
            q = [a[0] + u * t, a[1] + v * t],
            d = hypot(p[0] - q[0], p[1] - q[1]);
          if (!b || d < b.d - 1e-9) b = { d, q, n: [-v / sqrt(l), u / sqrt(l)], t };
          if (a[1] > p[1] !== c[1] > p[1] && p[0] < ((c[0] - a[0]) * (p[1] - a[1])) / (c[1] - a[1]) + a[0])
            drin = !drin;
        }
        return { ...b, drin };
      };
    let weg = 0;
    const L = H.map(p => {
      let q = p;
      for (let k = 0; k < 3; k++) {
        const r = rand(q);
        if (r.drin && r.d >= e * 0.99) break;
        q = [r.q[0] + r.n[0] * e, r.q[1] + r.n[1] * e];
        weg++;
      }
      return q;
    });
    return weg && abs(flaeche(L)) < 1e-6 ? null : Object.assign(L, { weg });
  }
  function platte({ plane, at, thick, outline, holes, smooth }, fein, faser, fase) {
    const N = neu(),
      spanne = [0, 1].map(k => max(...outline.map(p => p[k])) - min(...outline.map(p => p[k]))),
      teilung = max(0.008, 0.05 * max(...spanne)) / fein,
      rein = (P, auf) => {
        let L = (smooth ? weiches(P, true, 60, teilung) : P.map(p => ({ p, kante: true }))).map(q => q.p);
        L = L.filter((p, i) => hypot(p[0] - L[(i + 1) % L.length][0], p[1] - L[(i + 1) % L.length][1]) > 1e-5);
        return flaeche(L) > 0 === auf ? L : L.reverse();
      },
      A = rein(outline, true),
      H = (holes || []).map(h => innen(rein(h, false), A)).filter(Boolean),
      // (its edges are broken where there is room for it)
      f = fase && !H.some(h => h.weg) ? min(0.004, thick * 0.2, 0.06 * min(...spanne)) : 0,
      // u to the right, v up, t out of the board
      raum = { front: (u, v, t) => [u, v, at + t], side: (u, v, t) => [at + t, v, u], top: (u, v, t) => [u, at + t, v] }[plane], // prettier-ignore
      lot = { front: (u, v, t) => [u, v, t], side: (u, v, t) => [t, v, u], top: (u, v, t) => [u, t, v] }[plane],
      laengs = faser && spanne[0] > spanne[1];
    if (A.length < 3) return N;
    for (const s of [1, -1]) {
      const R = [A, ...H].map(P => (f ? einwaerts(P, f) : P)),
        flach = R.flat(),
        I = flach.map(([u, v]) => punkt(N, raum(u, v, (s * thick) / 2), lot(0, 0, s), laengs ? v + (s > 0 ? 0 : 0.37) : u + (s > 0 ? 0 : 0.37), laengs ? u : v)), // prettier-ignore
        loecher = [];
      let o = A.length;
      for (const h of H) {
        loecher.push(o);
        o += h.length;
      }
      const T = Earcut.triangulate(flach.flat(), loecher.length ? loecher : null, 2);
      for (let i = 0; i < T.length; i += 3) dreieck(N, I[T[i]], I[T[i + 1]], I[T[i + 2]]);
    }
    // its edge, broken on both sides
    for (const P of [A, ...H]) {
      const Q = f ? einwaerts(P, f) : P,
        n = P.length;
      let weg = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          l = hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]),
          nn = [(P[j][1] - P[i][1]) / (l || 1), -(P[j][0] - P[i][0]) / (l || 1)],
          // (a curve is smooth along its edge)
          ecke = (a, b, c) => {
            const t = (p, q) => eins([q[1] - p[1], -(q[0] - p[0]), 0]);
            const [u, v] = [t(a, b), t(b, c)];
            return skal(u, v) > 0.8 ? eins(dazu(u, v)) : null;
          },
          n0 = (smooth && ecke(P[(i + n - 1) % n], P[i], P[j])) || [...nn, 0],
          n1 = (smooth && ecke(P[i], P[j], P[(j + 1) % n])) || [...nn, 0],
          band = (p0, p1, q0, q1, t0, t1, k) => {
            const m = (e, z) => eins(lot(e[0] * (1 - abs(z)), e[1] * (1 - abs(z)), z));
            viereck(N, punkt(N, raum(p0[0], p0[1], t0), m(n0, k), t0, weg), punkt(N, raum(p1[0], p1[1], t0), m(n1, k), t0, weg + l), punkt(N, raum(q1[0], q1[1], t1), m(n1, k), t1, weg + l), punkt(N, raum(q0[0], q0[1], t1), m(n0, k), t1, weg)); // prettier-ignore
          };
        const t = thick / 2;
        band(P[i], P[j], P[i], P[j], -t + f, t - f, 0);
        if (f) {
          band(P[i], P[j], Q[i], Q[j], t - f, t, 0.5);
          band(P[i], P[j], Q[i], Q[j], -t + f, -t, -0.5);
        }
        weg += l;
      }
    }
    return N;
  }
  // roof sides, panes, awnings: three or four corners, it may hang
  function segel({ corners, thick, sag }, fein, faser, stroh) {
    const N = neu(),
      C = corners.length === 3 ? [...corners, corners[2]] : corners,
      k = sag ? max(4, round(10 * fein)) : 1,
      am = (s, t) => [0, 1, 2].map(i => (C[0][i] * (1 - s) + C[1][i] * s) * (1 - t) + (C[3][i] * (1 - s) + C[2][i] * s) * t - (i === 1 ? (sag || 0) * 16 * s * (1 - s) * t * (1 - t) : 0)), // prettier-ignore
      b = (fern(C[0], C[1]) + fern(C[3], C[2])) / 2,
      h = (fern(C[0], C[3]) + fern(C[1], C[2])) / 2,
      // (boards lie the long way; thatch hangs down the slope)
      [du, dv] = [1, 3].map(i => abs(C[i][1] - C[0][1])),
      laengs = stroh && du + dv > 0.02 ? du > dv : faser && b > h,
      nn = (s, t) => {
        const e = 0.01,
          u = dazu(am(min(1, s + e), t), am(max(0, s - e), t), -1),
          v = dazu(am(s, min(1, t + e)), am(s, max(0, t - e)), -1),
          n = kreuz(u, v);
        return hypot(...n) < 1e-9 ? eins(kreuz(dazu(C[1], C[0], -1), dazu(C[2], C[0], -1))) : eins(n);
      },
      S = [];
    for (const s of [1, -1]) {
      const J = [];
      for (let j = 0; j <= k; j++)
        for (let i = 0; i <= k; i++) {
          const m = nn(i / k, j / k),
            [u, v] = [(i / k) * b, (j / k) * h];
          J.push(punkt(N, dazu(am(i / k, j / k), m, (s * thick) / 2), m.map(q => q * s), laengs ? v : u, laengs ? u : v)); // prettier-ignore
        }
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) viereck(N, J[j * (k + 1) + i], J[j * (k + 1) + i + 1], J[(j + 1) * (k + 1) + i + 1], J[(j + 1) * (k + 1) + i]); // prettier-ignore
      S.push(J);
    }
    const rand = [];
    for (let i = 0; i < k; i++)
      rand.push([i, 0, i + 1, 0], [k, i, k, i + 1], [k - i, k, k - i - 1, k], [0, k - i, 0, k - i - 1]);
    const mitte = am(0.5, 0.5);
    for (const [a, c, d, e] of rand) {
      const P = (q, i, j) => N.pos.slice(S[q][j * (k + 1) + i] * 3, S[q][j * (k + 1) + i] * 3 + 3),
        [p0, p1, q0, q1] = [P(0, a, c), P(0, d, e), P(1, a, c), P(1, d, e)];
      if (fern(p0, p1) < 1e-6) continue;
      let m = eins(kreuz(dazu(p1, p0, -1), dazu(q0, p0, -1)));
      if (skal(m, dazu(p0, mitte, -1)) < 0) m = m.map(v => -v);
      const l = fern(p0, p1);
      viereck(N, punkt(N, p0, m, 0, 0), punkt(N, p1, m, 0, l), punkt(N, q1, m, thick, l), punkt(N, q0, m, thick, 0));
    }
    return N;
  }

  // ---------------- what has grown or was modelled ----------------
  // of those rings only the ones without which the body would be another by more than e
  function ringe(R, e) {
    const Q = R.map(r => [r[0], r[1], r[2], r[3] / 2, r[4] / 2, (r[5] * max(r[3], r[4])) / 5, (r[6] * PI * max(r[3], r[4])) / 360]), // prettier-ignore
      weit = (a, b) => hypot(...Q[a].map((v, k) => v - Q[b][k])),
      weg = [0],
      L = [R[0]];
    for (let i = 1; i < R.length; i++) weg.push(weg[i - 1] + max(1e-9, weit(i, i - 1)));
    for (let a = 0, b; a < R.length - 1; a = b) {
      b = a + 1;
      for (let c = a + 2; c < R.length; c++) {
        let ab = 0;
        for (let i = a + 1; i < c; i++) {
          const t = (weg[i] - weg[a]) / (weg[c] - weg[a]);
          ab = max(ab, hypot(...Q[i].map((v, k) => v - Q[a][k] * (1 - t) - Q[c][k] * t)));
        }
        if (ab > e) break;
        b = c;
      }
      L.push(R[b]);
    }
    return L;
  }
  function haut({ axis, rings }, fein) {
    const N = neu(),
      gross = max(...rings.map(r => max(r[3], r[4]))),
      lang = rings.reduce((s, r, i) => s + (i ? fern(r, rings[i - 1]) : 0), 0),
      // between the rings: every number of them runs along a smooth curve
      alle = [],
      m = rings.length,
      k = max(1, min(8, round(((lang / (m - 1) / max(0.01, gross)) * 10 + 2) * fein)));
    for (let i = 0; i < m - 1; i++) {
      const Q = [rings[max(0, i - 1)], rings[i], rings[i + 1], rings[min(m - 1, i + 2)]];
      for (let j = 0; j < k; j++) {
        const t = j / k;
        alle.push(Q[1].map((_, e) => 0.5 * (2 * Q[1][e] + (Q[2][e] - Q[0][e]) * t + (2 * Q[0][e] - 5 * Q[1][e] + 4 * Q[2][e] - Q[3][e]) * t * t + (3 * Q[1][e] - Q[0][e] - 3 * Q[2][e] + Q[3][e]) * t ** 3))); // prettier-ignore
      }
    }
    alle.push(rings[m - 1]);
    const R = ringe(alle, max(0.0005, 0.009 * gross) / fein),
      // (a beak, a finger: round with few sides)
      n = max(8, round((16 + 24 * min(1, gross)) * min(1, 0.55 + 2.2 * gross) * fein)),
      // (the same way round at every height: on a cone the grain would run aslant)
      um = PI * max(...rings.map(r => abs(r[3]) + abs(r[4]))),
      // across: [width, depth] of a ring lie along these
      [B, T] = axis === 'y' ? [[1, 0, 0], [0, 0, 1]] : axis === 'x' ? [[0, 0, -1], [0, 1, 0]] : [[1, 0, 0], [0, 1, 0]], // prettier-ignore
      J = [];
    let weg = 0;
    R.forEach((r, i) => {
      if (i) weg += fern(r, R[i - 1]);
      const e = 2 / (2 + 8 * max(0, min(1, r[5]))),
        [w, d] = [max(1e-4, abs(r[3])) / 2, max(1e-4, abs(r[4])) / 2],
        a = (r[6] * PI) / 180,
        Z = [];
      for (let q = 0; q <= n; q++) {
        const t = (2 * PI * (q % n)) / n,
          kern = v => (abs(v) < 1e-9 ? 0 : sign(v) * abs(v) ** e),
          x = kern(cos(t)) * w,
          y = kern(sin(t)) * d,
          [u, v] = [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
        Z.push(punkt(N, dazu(dazu([r[0], r[1], r[2]], B, u), T, v), dazu(dazu([0, 0, 0], B, u / w), T, v / d), (q / n - 0.5) * um, weg)); // prettier-ignore
      }
      J.push(Z);
    });
    for (let i = 1; i < J.length; i++) for (let q = 0; q < n; q++) viereck(N, J[i - 1][q], J[i - 1][q + 1], J[i][q + 1], J[i][q]); // prettier-ignore
    for (const [i, j] of [
      [0, 1],
      [J.length - 1, J.length - 2],
    ]) {
      const nn = eins(dazu(R[i], R[j], -1).slice(0, 3)),
        M = punkt(N, R[i].slice(0, 3), nn, 0, 0),
        Z = J[i].map(p => punkt(N, N.pos.slice(p * 3, p * 3 + 3), nn, N.pos[p * 3], N.pos[p * 3 + 2]));
      for (let q = 0; q < n; q++) dreieck(N, M, Z[q], Z[q + 1]);
    }
    glaette(N, 50);
    return N;
  }
  function kugel([w, h, d], fein) {
    const N = neu(),
      g = max(w, h, d),
      // (a coal, a pebble: round with few sides; a boulder needs them)
      n = max(7, round((5 + 82 * min(0.12, g) + 28 * max(0, min(1, g) - 0.12)) * fein)),
      m = max(3, round(n * 0.46)),
      J = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [a, b] = [(PI * j) / m - PI / 2, (2 * PI * i) / n],
          q = [cos(a) * sin(b), sin(a), cos(a) * cos(b)];
        J.push(punkt(N, [(q[0] * w) / 2, (q[1] * h) / 2, (q[2] * d) / 2], eins([q[0] / w, q[1] / h, q[2] / d]), (b * g) / 2, (a * g) / 2)); // prettier-ignore
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        if (j) dreieck(N, J[a], J[a + 1], J[a + n + 2]);
        if (j < m - 1) dreieck(N, J[a], J[a + n + 2], J[a + n + 1]);
      }
    return N;
  }
  // normals out of the triangles: what meets at less than so many degrees is round
  function glaette(N, grad) {
    const n = N.pos.length / 3,
      K = new Map(),
      F = [],
      wer = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const k = [0, 1, 2].map(e => round(N.pos[i * 3 + e] * 2e4)).join();
      if (!K.has(k)) K.set(k, K.size);
      wer[i] = K.get(k);
    }
    const an = Array.from({ length: K.size }, () => []);
    for (let t = 0; t < N.idx.length; t += 3) {
      const P = [0, 1, 2].map(e => N.pos.slice(N.idx[t + e] * 3, N.idx[t + e] * 3 + 3)),
        q = kreuz(dazu(P[1], P[0], -1), dazu(P[2], P[0], -1));
      F.push({ q, e: eins(q) });
      for (let e = 0; e < 3; e++) an[wer[N.idx[t + e]]].push(t / 3);
    }
    const c = cos((grad * PI) / 180),
      eigen = Array.from({ length: n }, () => [0, 0, 0]);
    for (let t = 0; t < N.idx.length; t += 3)
      for (let e = 0; e < 3; e++) {
        const i = N.idx[t + e];
        for (const f of an[wer[i]]) if (skal(F[f].e, F[t / 3].e) > c) for (let k = 0; k < 3; k++) eigen[i][k] += F[f].q[k]; // prettier-ignore
      }
    eigen.forEach((v, i) => hypot(...v) > 1e-15 && eins(v).forEach((q, k) => (N.nor[i * 3 + k] = q)));
  }

  // ---------------- what grows ----------------
  const kanal = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    lin = h => [0, 2, 4].map(i => kanal(parseInt(h.slice(i, i + 2), 16) / 255));
  // one leaf: from p along d, its face towards o, l long, b broad, bent by k; c: its colour at the foot and at the tip
  function blatt(N, p, d, o, l, b, k, c0, c1, nu = 3, spitz = 1) {
    d = eins(d);
    const x = eins(kreuz(o, d)),
      z = eins(kreuz(d, x)),
      J = [];
    if (l < 0.06) {
      // (small ones: an outline of six points folded along the middle; nobody sees more of them)
      for (const [s, q, c, h] of [
        [0, 0, c0, 0.86],
        [0.3, -0.92, c0, 1],
        [0.66, -0.86, c1, 0.92],
        [1, 0, c1, 1],
        [0.66, 0.86, c1, 0.92],
        [0.3, 0.92, c0, 1],
      ]) {
        // prettier-ignore
        const m = dazu(dazu(dazu(p, d, l * s), z, k * l * s * s), x, (q * b) / 2);
        J.push(punkt(N, dazu(m, z, abs(q) * b * 0.17), eins(dazu(dazu(z, d, -2 * k * s), x, -q * 0.35)), 0, 0));
        N.far.push(c[0] * h, c[1] * h, c[2] * h);
      }
      for (const [a, e, i] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) dreieck(N, J[a], J[e], J[i]); // prettier-ignore
      return;
    }
    for (let i = 0; i <= nu; i++) {
      const s = i / nu,
        w = (b / 2) * (i === nu ? 0.04 : sin(PI * min(1, 0.16 + 0.84 * s ** spitz)) ** 0.8),
        m = dazu(dazu(p, d, l * s), z, k * l * s * s),
        nn = eins(dazu(z, d, -2 * k * s));
      for (const q of [-1, 0, 1]) {
        J.push(punkt(N, dazu(dazu(m, x, w * q), z, abs(q) * w * 0.35), eins(dazu(nn, x, -q * 0.3)), 0, 0));
        for (let e = 0; e < 3; e++) N.far.push((c0[e] + (c1[e] - c0[e]) * s) * (q ? 1 : 0.86));
      }
    }
    for (let i = 0; i < nu; i++) for (const q of [0, 1]) {
      const a = i * 3 + q;
      viereck(N, J[a], J[a + 1], J[a + 4], J[a + 3]);
    } // prettier-ignore
  }
  // a slim head of many small blossoms, as lavender and sage have it: from p along v, l long, d thick; its rings stand turned against each other, so it is knobbly
  const AEHRE = [[0, 0.3], [0.2, 1], [0.5, 0.72], [0.76, 0.86], [1, 0]]; // prettier-ignore
  function aehre(N, p, v, l, d, c) {
    const x = eins(kreuz(v, abs(v[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      y = kreuz(v, x);
    let A = null;
    AEHRE.forEach(([s, r], i) => {
      const B = [0, 1, 2].map(j => {
        const a = (2 * PI * (j + (i % 2) / 2)) / 3,
          n = [0, 1, 2].map(e => x[e] * cos(a) + y[e] * sin(a));
        N.far.push(...c.map(q => min(1, q * (0.66 + 0.56 * s))));
        return punkt(N, dazu(dazu(p, v, l * s), n, (d / 2) * r), eins(dazu(n, v, r ? 0.15 : 2)), 0, 0);
      });
      // (between two rings a zigzag, at the tip they meet)
      if (A)
        for (let j = 0; j < 3; j++) {
          const k = (j + 1) % 3;
          dreieck(N, A[j], A[k], B[i % 2 ? j : k]);
          if (r) dreieck(N, B[j], B[k], A[i % 2 ? k : j]);
        }
      A = B;
    });
  }
  // what stands behind the leaves of a shrub: an uneven body of few triangles with leaves drawn on it (bau_bild.js LAUB), so nobody sees through the plant
  //   schmal: so many times slimmer are the leaves drawn on it, standing up      hell: how bright it is beside other plants' bodies
  function kern(R, h, k, gross, c, rnd, schmal = 1, hell = 1) {
    const N = { ...neu(), far: [] },
      W = new Map(),
      n = 3,
      f = [schmal, 1, schmal].map(q => (q * 0.036) / gross);
    for (let s = 0; s < 6; s++) {
      const a = s >> 1,
        [b, d] = [(a + 1) % 3, (a + 2) % 3],
        J = [];
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n; j++) {
          const q = [0, 0, 0];
          q[a] = s % 2 ? 1 : -1;
          q[b] = tan(((2 * i) / n - 1) * (PI / 4));
          q[d] = tan(((2 * j) / n - 1) * (PI / 4));
          const r = eins(q),
            key = r.map(v => round(v * 50)).join(),
            [z, g] = W.get(key) || W.set(key, [k * rnd(0.9, 1.04), rnd(0.5, 0.8)]).get(key),
            p = [r[0] * R[0] * z * 0.92, h * (0.48 + 0.48 * r[1] * z), r[2] * R[1] * z * 0.92];
          J.push(punkt(N, p, eins([r[0] / R[0], r[1] / (h / 2), r[2] / R[1]]), p[b] * f[b], p[d] * f[d]));
          // (the picture is half as bright as its leaves)
          N.far.push(...c.map(v => v * 2 * g * hell * (1 + 0.3 * r[1])));
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const o = i * (n + 1) + j;
          viereck(N, J[o], J[o + 1], J[o + n + 2], J[o + n + 1]);
        }
    }
    return N;
  }
  // lavender, sage, catmint: a cushion of narrow leaves that stand up, and slim spikes on thin stalks that fan out above it
  function lavendel(N, { h, R, m, c, b, hell, leaf }, rnd, n) {
    const l = leaf || max(0.02, min(0.058, 0.13 * m)),
      H = h * 0.74, // (so high the leaves, above them only blossoms)
      F = PI * (R[0] * R[1] + (R[0] + R[1]) * H * 0.8),
      Z = min(n(520), max(n(70), n((F / (l * l)) * 2.3)));
    N.kern = kern(R, H, 0.58, l * 0.8, c, rnd, 3.2, 0.6);
    for (let i = 0; i < Z; i++) {
      const y = 1 - 1.8 * ((i + 0.5) / Z),
        a = i * 2.39996 + rnd(-0.2, 0.2),
        q = sqrt(max(0, 1 - y * y)),
        tief = rnd(0.5, 0.82),
        r = [q * sin(a), y, q * cos(a)],
        v = eins([r[0] * 0.8 + rnd(-0.35, 0.35), 0.75 + 0.5 * y + rnd(-0.2, 0.2), r[2] * 0.8 + rnd(-0.35, 0.35)]),
        g = rnd(0.72, 1.2) * (0.66 + 0.34 * ((y + 1) / 2));
      blatt(N, [r[0] * R[0] * tief, H * (0.5 + 0.5 * y * tief), r[2] * R[1] * tief], v, kreuz(v, [rnd(-1, 1), rnd(-0.3, 0.3), rnd(-1, 1)]), l * rnd(0.8, 1.3), l * rnd(0.15, 0.2), 0.1, hell(0.85 * g), hell(1.6 * g), 1, 0.8); // prettier-ignore
    }
    const A = min(n(72), max(n(16), n((PI * R[0] * R[1]) / 0.0034))),
      lang = max(0.022, min(0.062, 0.15 * m));
    for (let i = 0; i < A; i++) {
      const q = sqrt((i + 0.5) / A),
        a = i * 2.39996 + rnd(-0.25, 0.25),
        r = [sin(a) * R[0] * q, 0, cos(a) * R[1] * q],
        fuss = [r[0] * 0.5, H * 0.55, r[2] * 0.5],
        kopf = [r[0] * rnd(0.9, 1), h * (1 - 0.34 * q * q) * rnd(0.9, 1.02), r[2] * rnd(0.9, 1)],
        v = eins(dazu(kopf, fuss, -1)),
        e = lang * rnd(0.75, 1.15),
        k = rnd(0.8, 1.2);
      blatt(N, fuss, v, [r[2] + 1e-4, 0, -r[0]], max(0.02, fern(kopf, fuss) - e * 0.9), max(0.003, 0.006 * m), 0, hell(0.8), hell(1.05), 1, 1); // prettier-ignore
      aehre(N, dazu(kopf, v, -e), v, e, e * 0.25, b.map(x => x * k)); // prettier-ignore
    }
    return N;
  }
  function pflanze({ kind, size: [w, h, d], color, bloom, leaf }, rnd, fein) {
    const N = { ...neu(), far: [] },
      c = lin(color),
      hell = s => c.map(v => min(1, v * s)),
      b = bloom && lin(bloom),
      R = [w / 2, d / 2],
      hoch = [0, 1, 0],
      weit = max(w, d),
      n = k => max(3, round(k * fein));
    if (kind === 'succulent') {
      const Z = n(30);
      for (let i = 0; i < Z; i++) {
        const k = i / (Z - 1),
          a = i * 2.39996,
          st = 0.14 + 1.15 * k ** 0.85 + rnd(-0.05, 0.05),
          r = [sin(a), 0, cos(a)],
          v = dazu(r.map(q => q * cos(st)), hoch, sin(st)), // prettier-ignore
          o = dazu(hoch.map(q => q * cos(st)), r, -sin(st)), // prettier-ignore
          l = hypot(R[0] * r[0], R[1] * r[2]) * (1 - 0.55 * k ** 1.3) * rnd(0.92, 1.05),
          g = rnd(0.85, 1.1) * (0.8 + 0.25 * k);
        blatt(
          N,
          [0, h * (0.08 + 0.45 * k), 0],
          v,
          o,
          max(l, h * 0.5 * k),
          weit * 0.2,
          0.15,
          hell(0.5 * g),
          hell(1.25 * g),
          3,
          0.7
        );
      }
      if (b) bluete(N, [0, h, 0], h * 0.4, b, rnd);
    } else if (kind === 'grass') {
      const Z = n(70);
      for (let i = 0; i < Z; i++) {
        const a = rnd(0, 2 * PI),
          s = rnd(0, 1) ** 0.6,
          r = [sin(a), 0, cos(a)],
          p = [r[0] * R[0] * 0.25 * s, 0, r[2] * R[1] * 0.25 * s],
          // (a third of the way out it leans, two thirds of it hang over)
          aus = (hypot(R[0] * r[0], R[1] * r[2]) * (0.12 + 0.72 * s)) / h,
          g = rnd(0.75, 1.15);
        blatt(N, p, dazu(hoch, r, aus * 0.36), r.map(q => -q), h * rnd(0.72, 1.02), max(0.004, weit * 0.016), -aus * 0.64, hell(0.55 * g), hell(1.1 * g), 4, 0.5); // prettier-ignore
      }
      if (b) for (let i = 0; i < n(7); i++) bluete(N, [rnd(-1, 1) * R[0] * 0.5, h * rnd(0.9, 1.1), rnd(-1, 1) * R[1] * 0.5], weit * 0.05, b, rnd); // prettier-ignore
    } else {
      // shrubs, herbs, flowers, climbers: leaves all over a body, each looking outwards, darker within
      const flach = kind === 'vine',
        m = flach ? max(w, h) * 0.35 : min(weit, h * 1.6);
      // (a herb that blooms in violet or blue is lavender, sage or catmint; one in white or yellow bears small stars like a flower; cabbage and salad do not bloom in a garden one shows)
      if (kind === 'herb' && b && b[2] > 1.25 * b[1] && b[2] > 0.5 * b[0]) return lavendel(N, { h, R, m, c, b, hell, leaf }, rnd, n); // prettier-ignore
      const blume = b && (kind === 'flower' || kind === 'herb');
      const fein_ = blume && !leaf,
        gross = leaf || (fein_ ? max(0.018, min(0.045, 0.115 * m)) : max(0.02, min(0.11, (kind === 'shrub' ? 0.11 : 0.15) * m))), // prettier-ignore
        flaechen = PI * (R[0] * R[1] + (R[0] + R[1]) * h * 0.8);
      const innen = { shrub: 0.94, flower: 0.86, herb: 0.66 }[kind] || 0,
        Z = min(n(innen ? 600 : 900), max(n(36), round((flaechen / (gross * gross)) * (innen ? 1.25 : 1.9) * fein)));
      if (innen) N.kern = kern(R, h, innen, fein_ ? gross * 0.6 : gross, c, rnd);
      // (where it is in bloom: every so many leaves, from how high up. All over a flower, a shrub and a climber, at the top of a herb)
      const [je, ab] = { flower: [fein_ ? 3 : 4, -0.25], shrub: [5, -0.7], vine: [6, -1], herb: [3, 0.1] }[kind] || [
        5, -0.7,
      ];
      for (let i = 0; i < Z; i++) {
        const t = (i + 0.5) / Z,
          a = i * 2.39996 + rnd(-0.2, 0.2),
          y = flach ? rnd(-1, 1) : 1 - 1.75 * t,
          q = sqrt(max(0, 1 - y * y)),
          r = flach ? [rnd(-1, 1), y, rnd(-0.2, 1)] : [q * sin(a), y, q * cos(a)],
          tiefe = innen ? rnd(0, 0.15) : rnd(0, 1) ** 2 * 0.3,
          p = [
            r[0] * R[0] * (1 - tiefe) * 0.92,
            h * (0.5 + 0.5 * y * (1 - tiefe)) * 0.96 + 0.01,
            r[2] * R[1] * (1 - tiefe) * 0.92,
          ],
          aus = eins([r[0] / max(R[0], 0.05), (y * 1.2 + 0.35) / max(h / 2, 0.05), r[2] / max(R[1], 0.05)]),
          seit = eins(kreuz(aus, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)])),
          g = rnd(0.72, 1.18) * (1 - tiefe * 1.6) * (0.72 + 0.28 * ((y + 1) / 2));
        if (b && y > ab && i % je === 0) {
          // (the leaves of a climber fill the whole of its place, its blossoms sit where the light is: outside)
          const s = flach ? 1 / max(0.05, abs(r[0]), abs(r[2])) : 1;
          if (blume) stern(N, p, aus, gross * 0.54, b, hell(0.9), rnd);
          else bluete(N, dazu([p[0] * s, p[1], p[2] * s], aus, gross * 0.35), gross * 0.55, b, rnd, aus);
        } else blatt(N, p, dazu(seit, aus, 0.45), aus, gross * rnd(0.8, 1.25), gross * rnd(0.5, 0.72) * (fein_ ? 0.7 : 1), 0.12, hell(0.62 * g), hell(1.12 * g), 2, 0.8); // prettier-ignore
      }
    }
    return N;
  }
  // a small star of five petals on a thin stalk above the leaves, turned to the light: up, and away from the plant
  function stern(N, p, aus, r, c, gruen, rnd) {
    const v = eins([aus[0] + rnd(-0.55, 0.55), 0.62, aus[2] + rnd(-0.55, 0.55)]),
      l = r * rnd(0.8, 1.9),
      o = dazu(p, v, l),
      a0 = rnd(0, 6),
      k = rnd(0.85, 1.14),
      x = eins(kreuz(v, [0.3, 0.2, 0.9])),
      y = kreuz(v, x);
    blatt(N, p, v, x, l, r * 0.16, 0, gruen, gruen, 1, 1);
    for (let i = 0; i < 5; i++) {
      const a = a0 + (2 * PI * i) / 5,
        q = [0, 1, 2].map(e => x[e] * cos(a) + y[e] * sin(a) + v[e] * 0.22);
      blatt(N, o, q, v, r * rnd(0.9, 1.1), r * 0.54, -0.12, c.map(f => f * 0.74 * k), c.map(f => min(1, f * 1.1 * k)), 2, 0.8); // prettier-ignore
    }
  }
  // (a flower of a climber or a shrub looks away from it: aus; on a stalk it looks up)
  function bluete(N, p, r, c, rnd, aus = null) {
    const n = 6,
      a0 = rnd(0, 6),
      k = rnd(0.85, 1.12),
      oben = [rnd(-0.3, 0.3), 1, rnd(-0.1, 0.5)],
      hoch = eins(aus ? dazu(aus, oben, 0.45) : oben);
    for (let i = 0; i < n; i++) {
      const a = a0 + (2 * PI * i) / n,
        v = eins(dazu(dazu([sin(a), 0, cos(a)], hoch, -skal([sin(a), 0, cos(a)], hoch)), hoch, 0.35));
      blatt(N, p, v, hoch, r, r * 0.75, 0.2, c.map(q => q * 0.72 * k), c.map(q => min(1, q * 1.08 * k)), 2, 0.8); // prettier-ignore
    }
  }

  // The photograph of timber shows nine boards side by side, with dark joints between them. On a slat such a joint would be a crack: what is no broader than a few boards lies within one of them.
  //   (where they begin, how broad they are; the picture shows one metre)
  const BRETT = [[0.008, 0.106], [0.131, 0.102], [0.249, 0.092], [0.357, 0.093], [0.467, 0.085], [0.568, 0.088], [0.672, 0.095], [0.783, 0.092], [0.891, 0.103]]; // prettier-ignore
  // the sides of a part: points that hang together over triangles      → { wer: to which one a point belongs, L: [[from, to] …] across the grain }
  function seiten(N) {
    const n = N.pos.length / 3,
      E = Int32Array.from({ length: n }, (_, i) => i),
      kopf = i => {
        while (E[i] !== i) i = E[i] = E[E[i]];
        return i;
      };
    for (let t = 0; t < N.idx.length; t += 3) for (const e of [1, 2]) E[kopf(N.idx[t + e])] = kopf(N.idx[t]);
    // (round a gentle bend it is still the same side)
    const O = new Map(),
      nor = i => [N.nor[i * 3], N.nor[i * 3 + 1], N.nor[i * 3 + 2]];
    for (let i = 0; i < n; i++) {
      const k = [0, 1, 2].map(e => round(N.pos[i * 3 + e] * 2e4)).join(),
        A = O.get(k);
      if (!A) O.set(k, [i]);
      else {
        for (const j of A) if (abs(N.uv[i * 2] - N.uv[j * 2]) < 1e-5 && skal(nor(i), nor(j)) > 0.76) E[kopf(i)] = kopf(j); // prettier-ignore
        A.push(i);
      }
    }
    const K = new Map(),
      L = [],
      wer = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const k = kopf(i);
      if (!K.has(k)) (K.set(k, L.length), L.push([Infinity, -Infinity]));
      const q = L[(wer[i] = K.get(k))];
      q[0] = min(q[0], N.uv[i * 2]);
      q[1] = max(q[1], N.uv[i * 2]);
    }
    return { wer, L };
  }
  // → for each of its sides [factor, shift]
  const bretter = ({ L }, rnd) =>
    L.map(([a, b]) => {
      if (b - a > 0.24) return [1, rnd(0, 3)];
      const [x, w] = BRETT[floor(rnd(0, 8.999))],
        f = min(1, w / max(1e-6, b - a));
      return [f, x + rnd(0, w - (b - a) * f) - a * f];
    });

  // ---------------- all of it ----------------
  // what a part looks like by itself, in its own place (boxes, balls, pots, plants stand about 0, all others where they say)
  function form(q, art, rnd, stufe, fuge = null, muster = false) {
    const fein = [1, 0.72, 0.5, 0.36][stufe],
      faser = FASER.has(art) && !muster,
      klein = m => min(...m) < [0.004, 0.012, 0.03, 9][stufe];
    if (q.is === 'box') {
      const weich = WEICH.has(art) && (q.round || 0) > 0.18 * min(...q.size),
        r = q.round ? min(q.round, 0.499 * min(...q.size)) : klein(q.size) ? 0 : min(0.004, 0.09 * min(...q.size));
      // (an edge broken by a centimetre is one narrow side; only what is rounder than that needs more of them)
      return kasten(q.size, r, weich ? max(1, round(3 * fein)) : q.round && r > 0.012 ? max(1, round((1.5 + 28 * min(0.1, r)) * fein)) : 1, faser, weich, muster); // prettier-ignore
    }
    if (q.is === 'bar') return stab(q, fein, !klein(q.thick));
    if (q.is === 'tube') return rohr(q, fein, !klein(q.thick));
    if (q.is === 'chain') return kette(q, fein);
    if (q.is === 'lathe') return gedreht(q, fein, fuge && fuge[0]);
    if (q.is === 'plate') return platte(q, fein, faser, !klein([q.thick]));
    if (q.is === 'panel') return segel(q, fein, faser, art === 'straw');
    if (q.is === 'loft') return haut(q, fein);
    if (q.is === 'ball') return kugel(q.size, fein);
    return pflanze(q, rnd, fein);
  }
  // a flame: its first colour where it is fed, its second where it ends
  function lohe({ pos }, m) {
    let u = Infinity,
      o = -Infinity;
    for (let i = 1; i < pos.length; i += 3) ((u = min(u, pos[i])), (o = max(o, pos[i])));
    const [a, b] = [lin(m.color), lin(m.color2)];
    return y => {
      const k = min(1, max(0, (y - u) / max(1e-6, o - u))) ** 0.8;
      return a.map((v, e) => v + (b[e] - v) * k);
    };
  }
  function einmal(plan, S, stufe, trenne, nur) {
    let saat = 29;
    const rnd = (a = 0, b = 1) => {
        saat = (saat * 1664525 + 1013904223) >>> 0;
        return a + (b - a) * (saat / 4294967296);
      },
      Z = new Map(),
      F = new Map();
    let n = 0;
    for (const [nr, s] of S.entries()) {
      if (nur && !nur(s)) continue;
      const mat = s.is === 'plant' ? '·' : s.mat,
        m = plan.mats[s.mat] || {},
        art = s.is === 'plant' ? 'leaves' : m.kind || 'wood',
        muster = s.is !== 'plant' && !!(m.pattern || art === 'brick');
      // (a part that comes again has the same shape; what grows is never the same twice, but for the seventh time nobody sees it)
      if (!F.has(s.q)) F.set(s.q, []);
      const V = F.get(s.q);
      if (V.length < (s.is === 'plant' ? 5 : 1))
        V.push(form(s.q, art, rnd, stufe, muster ? BAUBILD.fugen(m) : null, muster));
      const K = V[s.is === 'plant' ? floor(rnd(0, V.length - 0.001)) : 0],
        M = s.M,
        // (the columns of its inverse, turned over: how normals go)
        [a, b, c] = [M.slice(0, 3), M.slice(3, 6), M.slice(6, 9)],
        Q = [kreuz(b, c), kreuz(c, a), kreuz(a, b)],
        det = skal(a, Q[0]),
        dreht = det < 0 ? -1 : 1,
        hell = s.is === 'plant' || LICHT.has(art) ? 1 : rnd(0.9, 1.07),
        flamme = art === 'glow' && m.color2 && lohe(K, m),
        [du, dv] = muster ? [0, 0] : FASER.has(art) ? [rnd(0, 3), rnd(0, 3)] : [rnd(0, 1), rnd(0, 1)],
        seite = art === 'wood' && !muster && (K.seiten = K.seiten || seiten(K)),
        brett = seite && bretter(seite, rnd),
        teil = trenne ? String(trenne(s, nr) ?? '') : '';
      for (const [N, wo] of K.kern
        ? [
            [K, mat],
            [K.kern, '·k'],
          ]
        : [[K, mat]]) {
        // prettier-ignore
        const fach = teil ? wo + '\n' + teil : wo,
          T = Z.get(fach) || Z.set(fach, { mat: wo, teil, pos: [], nor: [], uv: [], far: [], idx: [], st: [] }).get(fach),
          o = T.pos.length / 3;
        T.st.push(nr, o, N.pos.length / 3);
        for (let i = 0; i < N.pos.length; i += 3) {
          const [x, y, z] = [N.pos[i], N.pos[i + 1], N.pos[i + 2]],
            [u, v, w] = [N.nor[i], N.nor[i + 1], N.nor[i + 2]],
            nn = eins([0, 1, 2].map(e => (Q[0][e] * u + Q[1][e] * v + Q[2][e] * w) * dreht));
          T.pos.push(a[0] * x + b[0] * y + c[0] * z + M[9], a[1] * x + b[1] * y + c[1] * z + M[10], a[2] * x + b[2] * y + c[2] * z + M[11]); // prettier-ignore
          T.nor.push(...nn);
          const [f, d] = brett ? brett[seite.wer[i / 3]] : [1, du];
          T.uv.push(N.uv[(i / 3) * 2] * f + d, N.uv[(i / 3) * 2 + 1] + dv);
          if (flamme) T.far.push(...flamme(y));
          else if (N.far) T.far.push(N.far[i], N.far[i + 1], N.far[i + 2]);
          else T.far.push(hell, hell, hell);
        }
        for (let i = 0; i < N.idx.length; i += 3) T.idx.push(N.idx[i] + o, N.idx[i + (det < 0 ? 2 : 1)] + o, N.idx[i + (det < 0 ? 1 : 2)] + o); // prettier-ignore
        n += N.idx.length / 3;
      }
    }
    return { L: [...Z.values()], n };
  }
  // what is at the height a comes to b, the foot and the top stay where they are
  function biege(L, [a, b]) {
    let [u, o] = [Infinity, -Infinity];
    for (const t of L) for (let i = 1; i < t.pos.length; i += 3) ((u = min(u, t.pos[i])), (o = max(o, t.pos[i])));
    if (!(a > u + 0.01 && a < o - 0.01 && b > u + 0.01 && b < o - 0.01)) return;
    const f = (b - u) / (a - u),
      g = (o - b) / (o - a);
    for (const t of L)
      for (let i = 0; i < t.pos.length; i += 3) {
        const y = t.pos[i + 1],
          n = eins([t.nor[i], t.nor[i + 1] / (y < a ? f : g), t.nor[i + 2]]);
        t.pos[i + 1] = y < a ? u + (y - u) * f : o - (o - y) * g;
        for (let e = 0; e < 3; e++) t.nor[i + e] = n[e];
      }
  }
  // broader here and narrower there than its turned parts say (plan.form: [[height, times], …], read off a photograph: bau_profil.js)
  function geschwellt(S, F) {
    const an = y => {
        const i = F.findIndex(p => p[0] >= y);
        if (i < 1) return F[i ? F.length - 1 : 0][1];
        const [a, b] = [F[i - 1], F[i]];
        return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0] || 1);
      },
      // (a belly needs points on the way)
      dicht = P =>
        P.flatMap((p, i) => {
          if (!i) return [p];
          const a = P[i - 1],
            n = max(1, ceil(hypot(p[0] - a[0], p[1] - a[1]) / 0.015));
          return Array.from({ length: n }, (_, k) => [0, 1].map(e => a[e] + ((p[e] - a[e]) * (k + 1)) / n));
        });
    return S.map(s => {
      const [xx, , , , yy, , , , zz, tx, ty, tz] = s.M;
      if (s.is !== 'lathe' || s.q.sides || hypot(tx, tz) > 0.02 || min(xx, yy, zz) < 0.999) return s;
      return { ...s, q: { ...s.q, profile: dicht(s.q.profile).map(([r, y]) => [r * an(y + ty), y]) } };
    });
  }
  function baue(plan, { ziel = 42000, schatten = true, trenne = null, grob = false, nur = null } = {}) {
    const S = plan.form ? geschwellt(BAUPLAN.stuecke(plan), plan.form) : BAUPLAN.stuecke(plan);
    let E = null;
    for (let stufe = grob ? 3 : 0; stufe < 4; stufe++) if ((E = einmal(plan, S, stufe, trenne, nur)).n <= ziel) break;
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
      fit = plan.fit;
    if (plan.bend) biege(E.L, plan.bend);
    if (fit)
      for (const t of E.L)
        for (let i = 0; i < t.pos.length; i += 3) {
          const n = eins([0, 1, 2].map(e => t.nor[i + e] / fit[e]));
          for (let e = 0; e < 3; e++) ((t.pos[i + e] *= fit[e]), (t.nor[i + e] = n[e]));
        }
    for (const t of E.L)
      for (let i = 0; i < t.pos.length; i++) {
        box[i % 3] = min(box[i % 3], t.pos[i]);
        box[3 + (i % 3)] = max(box[3 + (i % 3)], t.pos[i]);
      }
    if (schatten) dunkel(E.L, box, plan);
    return {
      L: E.L.map(t => ({ mat: t.mat, ...(t.teil ? { teil: t.teil } : {}), pos: Float32Array.from(t.pos), nor: Float32Array.from(t.nor), uv: Float32Array.from(t.uv), far: Float32Array.from(t.far), idx: Uint32Array.from(t.idx), st: Uint32Array.from(t.st) })), // prettier-ignore
      box,
      dreiecke: E.n,
      stuecke: S.length,
      geraten: S.length ? S.filter(s => !s.seen).length / S.length : 0,
    };
  }

  // ---------------- where little light comes ----------------
  // from every point a few looks outwards: what meets another part near by, or the ground, sees less of the sky
  function dunkel(L, box, plan) {
    const g = max(box[3] - box[0], box[4] - box[1], box[5] - box[2]),
      N = 56,
      z = g / N,
      dim = [0, 1, 2].map(k => ceil((box[3 + k] - box[k]) / z) + 3),
      V = new Uint8Array(dim[0] * dim[1] * dim[2]),
      ort = (x, y, w) => {
        const i = floor((x - box[0]) / z) + 1,
          j = floor((y - box[1]) / z) + 1,
          k = floor((w - box[2]) / z) + 1;
        return i < 0 || j < 0 || k < 0 || i >= dim[0] || j >= dim[1] || k >= dim[2]
          ? -1
          : (k * dim[1] + j) * dim[0] + i;
      };
    for (const t of L) {
      const art = (plan.mats[t.mat] || {}).kind;
      if (LICHT.has(art)) continue;
      for (let i = 0; i < t.idx.length; i += 3) {
        const P = [0, 1, 2].map(e => t.pos.slice(t.idx[i + e] * 3, t.idx[i + e] * 3 + 3)),
          l = max(fern(P[0], P[1]), fern(P[1], P[2]), fern(P[2], P[0])),
          k = min(40, ceil(l / z / 0.8));
        for (let a = 0; a <= k; a++)
          for (let b = 0; b <= k - a; b++) {
            const [u, v] = [a / k, b / k],
              o = ort(...[0, 1, 2].map(e => P[0][e] * (1 - u - v) + P[1][e] * u + P[2][e] * v));
            if (o >= 0) V[o] = 1;
          }
      }
    }
    const R = [[0, 0, 1], [0.86, 0, 0.5], [0.27, 0.82, 0.5], [-0.7, 0.5, 0.5], [-0.7, -0.5, 0.5], [0.27, -0.82, 0.5]], // prettier-ignore
      merk = new Map();
    for (const t of L) {
      const art = (plan.mats[t.mat] || {}).kind;
      if (LICHT.has(art) || t.mat === '·k') continue;
      for (let i = 0; i < t.pos.length; i += 3) {
        const p = t.pos.slice(i, i + 3),
          n = t.nor.slice(i, i + 3),
          key = p.map(v => round((v / z) * 1.5)).join() + '|' + n.map(v => round(v * 2)).join();
        let hell = merk.get(key);
        if (hell === undefined) {
          const x = eins(kreuz(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
            y = kreuz(n, x);
          let zu = 0;
          for (const [a, b, c] of R) {
            const v = dazu(dazu(x.map(q => q * a), y, b), n, c); // prettier-ignore
            for (let s = 1.9; s < 15; s *= 1.45) {
              const q = dazu(p, v, s * z),
                o = ort(...q);
              if (q[1] < 0 || (o >= 0 && V[o])) {
                zu += (q[1] < 0 ? 0.5 : 1) * (1 - s / 17) * (c === 1 ? 1.4 : 1);
                break;
              }
            }
          }
          merk.set(key, (hell = 1 - 0.62 * min(1, zu / 5.2)));
        }
        for (let e = 0; e < 3; e++) t.far[i + e] *= hell;
      }
    }
  }
  return { baue, form, kasten, kurve, FASER, BRETT };
})();
