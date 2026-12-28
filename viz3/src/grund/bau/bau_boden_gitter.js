// ===================== bau3d: the ground as triangles, and how something lies on it (BAUGITTER, pure) =====================
// Everything flat (ways, yards, water, the lawn itself) has to lie on the very same triangles, else it pokes through or flickers. So the ground is one grid of lines, close together
// on the property and ever wider apart towards the horizon, and whatever lies on it is cut along its triangles.
//   const G = BAUGITTER.neu(paket, hoehe)      one per function hoehe, kept
//     G.X, G.Y (the lines), G.Z[j * nx + i], G.ac(i, j): the cell is cut from its lower left to its upper right corner
//     G.hoch(x, y): height of the triangles there     G.normale(x, y): smooth normal     G.auf(Q, f): f(polygon, z(x, y)) for every triangle the convex outline Q touches
//   BAUGITTER.fremd({ weite, schritt, n, hoehe }, teile) → G: a square net somebody else draws (grund/welt/gelaende_rein.js: every cell cut from its lower left to its upper right
//     corner), for BAUBODEN.netz(d, { gitter: G }). teile(i, j): into how many parts a cell is cut there, each way (1; more where the ground was shaped)
//   BAUGITTER.schnitt(P, f): the part of a convex outline where f(p) ≥ 0 (f linear)     .ohne(P, Q): a convex outline without another one → convex outlines
export const BAUGITTER = (() => {
  const GENAU = 0.025, // no further than this may the triangles lie beside the measured ground (m) …
    HOECHST = 40000, // … as long as there are not more than this many
    WEIT = 2600, // the land runs on to here
    { abs, max, min, hypot } = Math;
  const da = new WeakMap();

  // the lines in one direction: near a0 … a1 in steps s, then wider and wider; f: the far grid's { a: first line, s: step, n }
  function linien(a0, a1, s, f) {
    const A = [];
    for (let i = 0; a0 + i * s < a1 - 0.3 * s; i++) A.push(a0 + i * s);
    A.push(a1);
    const raus = (von, sg) => {
      const R = [],
        ende = sg > 0 ? f.a + (f.n - 1) * f.s : f.a;
      let x = von,
        d = s;
      while (sg * (ende - x) > 1e-6) {
        d = min(d * 1.5, f.s);
        let y = x + sg * d;
        if (d >= 0.55 * f.s) {
          // on the far grid's own lines from here on: there its heights are exact
          const k = (x - f.a) / f.s,
            weit = abs(x - von) > 130 ? 2 : 1;
          y = f.a + f.s * (sg > 0 ? Math.floor(k + 0.45) + weit : Math.ceil(k - 0.45) - weit);
          d = f.s;
        }
        if (sg * (ende - y) < 0.3 * d) y = ende;
        R.push(y);
        x = y;
      }
      for (d = max(2 * f.s, 30); abs(x) < WEIT; d *= 1.9) R.push((x += sg * d));
      return R;
    };
    return [...raus(a0, -1).reverse(), ...A, ...raus(a1, 1)];
  }

  function neu(paket, hoehe) {
    const alt = da.get(hoehe);
    if (alt) return alt;
    const g = paket.gelaende;
    let K, F, s;
    if (g) K = [g.x0, g.x0 + (g.nx - 1) * g.schritt, g.y0, g.y0 + (g.ny - 1) * g.schritt];
    else {
      const P = paket.grenze || [[-20, -20], [20, 20]]; // prettier-ignore
      K = [min(...P.map(p => p[0])) - 30, max(...P.map(p => p[0])) + 30, min(...P.map(p => p[1])) - 30, max(...P.map(p => p[1])) + 30]; // prettier-ignore
    }
    if (g && g.fern) F = [{ a: g.fern.x0, s: g.fern.schritt, n: g.fern.nx }, { a: g.fern.y0, s: g.fern.schritt, n: g.fern.ny }]; // prettier-ignore
    else F = [0, 1].map(i => ({ a: 20 * Math.floor((K[2 * i] - 160) / 20), s: 20, n: Math.ceil((K[2 * i + 1] - K[2 * i] + 340) / 20) + 1 })); // prettier-ignore
    // the widest step that still shows the ground as it was measured
    const q = g ? g.schritt : 4,
      fehler = k => {
        if (!g) return 0;
        const S = k * q;
        let m = 0;
        for (let x = K[0]; x < K[1] - 1e-6; x += S)
          for (let y = K[2]; y < K[3] - 1e-6; y += S) {
            const a = hoehe(x, y),
              b = hoehe(x + S, y),
              c = hoehe(x + S, y + S),
              d = hoehe(x, y + S);
            for (let i = 0; i <= k; i++)
              for (let j = 0; j <= k; j++) {
                const u = i / k,
                  v = j / k;
                m = max(
                  m,
                  abs(hoehe(x + u * S, y + v * S) - ((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v))
                );
              }
            if (m > GENAU) return m;
          }
        return m;
      };
    let k = 1;
    if (g) for (const m of [6, 5, 4, 3, 2]) if (m * q <= 5 && fehler(m) <= GENAU) {
      k = m;
      break;
    } // prettier-ignore
    let X, Y;
    for (; ; k++) {
      s = k * q;
      X = linien(K[0], K[1], s, F[0]);
      Y = linien(K[2], K[3], s, F[1]);
      if (2 * (X.length - 1) * (Y.length - 1) <= HOECHST || k > 40) break;
    }
    const nx = X.length,
      ny = Y.length,
      Z = new Float64Array(nx * ny),
      NN = new Float64Array(nx * ny * 2);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const n = j * nx + i,
          ex = max(0.7, 0.4 * min(X[min(nx - 1, i + 1)] - X[max(0, i - 1)], 20)),
          ey = max(0.7, 0.4 * min(Y[min(ny - 1, j + 1)] - Y[max(0, j - 1)], 20));
        Z[n] = hoehe(X[i], Y[j]);
        NN[2 * n] = (hoehe(X[i] - ex, Y[j]) - hoehe(X[i] + ex, Y[j])) / (2 * ex);
        NN[2 * n + 1] = (hoehe(X[i], Y[j] - ey) - hoehe(X[i], Y[j] + ey)) / (2 * ey);
      }
    const feld = (A, v) => {
      let a = 0,
        b = A.length - 2;
      while (a < b) {
        const m = (a + b + 1) >> 1;
        if (A[m] <= v) a = m;
        else b = m - 1;
      }
      return a;
    };
    const ac = (i, j) => {
      const n = j * nx + i;
      return abs(Z[n] - Z[n + nx + 1]) <= abs(Z[n + 1] - Z[n + nx]);
    };
    // the plane of one half of a cell: 0 the lower, 1 the upper one
    function ebene(i, j, halb) {
      const n = j * nx + i,
        x0 = X[i],
        y0 = Y[j],
        w = X[i + 1] - x0,
        h = Y[j + 1] - y0,
        a = Z[n],
        b = Z[n + 1],
        c = Z[n + nx + 1],
        d = Z[n + nx];
      let px, py, z0;
      if (ac(i, j)) ((px = halb ? (c - d) / w : (b - a) / w), (py = halb ? (d - a) / h : (c - b) / h), (z0 = a));
      else
        ((px = halb ? (c - d) / w : (b - a) / w), (py = halb ? (c - b) / h : (d - a) / h), (z0 = halb ? b + d - c : a));
      return (x, y) => z0 + (x - x0) * px + (y - y0) * py;
    }
    // which half: > 0 the lower one
    const seite = (i, j) => {
      const x0 = X[i],
        y0 = Y[j],
        w = X[i + 1] - x0,
        h = Y[j + 1] - y0;
      return ac(i, j) ? p => (p[0] - x0) / w - (p[1] - y0) / h : p => 1 - (p[0] - x0) / w - (p[1] - y0) / h;
    };
    const G = {
      X,
      Y,
      Z,
      nx,
      ny,
      ac,
      schritt: s,
      kasten: K,
      hoch(x, y) {
        const i = feld(X, x),
          j = feld(Y, y);
        return ebene(i, j, seite(i, j)([x, y]) >= 0 ? 0 : 1)(x, y);
      },
      normale(x, y) {
        const i = feld(X, x),
          j = feld(Y, y),
          u = max(0, min(1, (x - X[i]) / (X[i + 1] - X[i]))),
          v = max(0, min(1, (y - Y[j]) / (Y[j + 1] - Y[j]))),
          n = 2 * (j * nx + i),
          m = n + 2 * nx,
          a = (NN[n] * (1 - u) + NN[n + 2] * u) * (1 - v) + (NN[m] * (1 - u) + NN[m + 2] * u) * v,
          b = (NN[n + 1] * (1 - u) + NN[n + 3] * u) * (1 - v) + (NN[m + 1] * (1 - u) + NN[m + 3] * u) * v,
          l = hypot(a, b, 1);
        return [a / l, b / l, 1 / l];
      },
      // f(outline, z) for every triangle that Q (convex, counter-clockwise) touches
      auf(Q, f) {
        let x0 = Infinity,
          x1 = -Infinity;
        for (const p of Q) ((x0 = min(x0, p[0])), (x1 = max(x1, p[0])));
        const i1 = feld(X, x1 - 1e-9);
        for (let i = feld(X, x0); i <= i1; i++) {
          let S = Q;
          if (x0 < X[i]) S = schnitt(S, p => p[0] - X[i]);
          if (x1 > X[i + 1]) S = schnitt(S, p => X[i + 1] - p[0]);
          if (S.length < 3) continue;
          let y0 = Infinity,
            y1 = -Infinity;
          for (const p of S) ((y0 = min(y0, p[1])), (y1 = max(y1, p[1])));
          const j1 = feld(Y, y1 - 1e-9);
          for (let j = feld(Y, y0); j <= j1; j++) {
            let C = S;
            if (y0 < Y[j]) C = schnitt(C, p => p[1] - Y[j]);
            if (y1 > Y[j + 1]) C = schnitt(C, p => Y[j + 1] - p[1]);
            if (C.length < 3) continue;
            const sp = seite(i, j);
            for (const halb of [0, 1]) {
              const D = schnitt(C, halb ? p => -sp(p) : sp);
              if (D.length > 2 && flaeche(D) > 1e-6) f(D, ebene(i, j, halb), i, j);
            }
          }
        }
      },
    };
    da.set(hoehe, G);
    return G;
  }

  function fremd({ weite, schritt: s, n, hoehe }, teile = () => 1) {
    const o = -weite / 2,
      feld = v => max(0, min(n - 1, Math.floor((v - o) / s)));
    // the plane over one half (0 the lower, 1 the upper one) of the square of the side q whose lower left corner is x0, y0
    const ebene = (x0, y0, q, halb) => {
      const a = hoehe(x0, y0),
        c = hoehe(x0 + q, y0 + q),
        e = halb ? hoehe(x0, y0 + q) : hoehe(x0 + q, y0),
        px = (halb ? c - e : e - a) / q,
        py = (halb ? e - a : c - e) / q;
      return (x, y) => a + (x - x0) * px + (y - y0) * py;
    };
    return {
      schritt: s,
      hoch: hoehe,
      normale(x, y) {
        const e = 0.4 * s,
          a = (hoehe(x - e, y) - hoehe(x + e, y)) / (2 * e),
          b = (hoehe(x, y - e) - hoehe(x, y + e)) / (2 * e),
          l = hypot(a, b, 1);
        return [a / l, b / l, 1 / l];
      },
      auf(Q, f) {
        // the part of an outline in a box of cells of the side q from x0, y0 on: column by column, square by square, half by half
        const fuell = (P, x0, y0, q, i0, i1, j0, j1, was) => {
          for (let i = i0; i <= i1; i++) {
            const S = schnitt(
              schnitt(P, p => p[0] - x0 - i * q),
              p => x0 + (i + 1) * q - p[0]
            );
            if (S.length < 3) continue;
            for (let j = j0; j <= j1; j++) {
              const C = schnitt(
                schnitt(S, p => p[1] - y0 - j * q),
                p => y0 + (j + 1) * q - p[1]
              );
              if (C.length > 2 && flaeche(C) > 1e-6) was(C, i, j);
            }
          }
        };
        const X = Q.map(p => p[0]),
          Y = Q.map(p => p[1]);
        fuell(Q, o, o, s, feld(min(...X)), feld(max(...X)), feld(min(...Y)), feld(max(...Y)), (C, i, j) => {
          const k = teile(i, j),
            q = s / k,
            x0 = o + i * s,
            y0 = o + j * s;
          fuell(C, x0, y0, q, 0, k - 1, 0, k - 1, (D, u, v) => {
            const a = x0 + u * q,
              b = y0 + v * q;
            for (const halb of [0, 1]) {
              const E = schnitt(D, p => (halb ? -1 : 1) * (p[0] - a - (p[1] - b)));
              if (E.length > 2 && flaeche(E) > 1e-6) f(E, ebene(a, b, q, halb), i, j);
            }
          });
        });
      },
    };
  }

  const flaeche = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  function schnitt(P, f) {
    const R = [],
      n = P.length;
    if (!n) return R;
    let a = P[n - 1],
      fa = f(a);
    for (let i = 0; i < n; i++) {
      const b = P[i],
        fb = f(b);
      if (fa >= 0 !== fb >= 0) {
        const t = fa / (fa - fb);
        R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      if (fb >= 0) R.push(b);
      a = b;
      fa = fb;
    }
    return R;
  }
  function ohne(P, Q) {
    const R = [];
    let rest = P;
    for (let i = 0; i < Q.length && rest.length > 2; i++) {
      const a = Q[i],
        b = Q[(i + 1) % Q.length],
        f = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), // inside: left of every side
        aus = schnitt(rest, p => -f(p));
      if (aus.length > 2 && flaeche(aus) > 1e-7) R.push(aus);
      rest = schnitt(rest, f);
    }
    // nothing of Q in it: the piece as it was
    return rest.length > 2 && flaeche(rest) > 1e-7 ? R : [P];
  }
  return { neu, fremd, schnitt, ohne, flaeche, linien };
})();
