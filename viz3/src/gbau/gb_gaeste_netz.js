// ===================== natur-gaeste 1: the garden as a grid people walk on (GBGANETZ, pure) =====================
// 25 cm cells: what is built, planted or water is closed, half a person (21 cm) kept clear of it; paths are cheap, lawn costs more, tight places more still, a
// flower meadow a lot. Ways by A*, straightened where that costs nothing. And the search for free ground: a table, four poles, a playing field, tents.
//   GBGANETZ.netz(W)               the grid of a garden: W = { rand, zugang: [[x, y] …], offen: [polygon …] open beyond the border (the lane), zu: [polygon …],
//                                  zuF(x, y) closed by a rule, teuer: [polygon …] walked round if possible, wege: [{ id, name, L, b, art }],
//                                  plaetze: [{ id, name, P }], sitze: [{ id, gr, name, x, y, yaw, z, h, art }], orte: [{ id, name, x, y, r, art }] }
//   GBGANETZ.schliesse(N, [polygon …])   more is closed (what the host puts out) without working the grid out anew
//   GBGANETZ.pfad(N, a, b, extra) → [[x, y] …] | null   .gerade(N, a, b, max)   .nahe(N, x, y, r, ok, luft) the nearest open place
//   GBGANETZ.flaeche(N, x, y, az, w, d) is that rectangle free?   .platz(N, bei, w, d, o) → { x, y, az } | null the nearest free one
// Metres, x east, y north; az compass degrees (0 north, 90 east).
export const GBGANETZ = (() => {
  const Z = 0.25, // cell of the grid
    LEIB = 0.21, // half a person: that much nothing closed comes near to his middle
    M = LEIB + Z * 0.5; // (a cell's middle a little farther off, so that no point of an open cell is too near)
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const azVon = (dx, dy) => ((Math.atan2(dx, dy) / RAD) % 360) + (dx < 0 ? 360 : 0);
  const dreh = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
  // ---------------------------------------------------------------- the grid ----------------------------------------------------------------
  const inP = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const strecke = (x, y, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? clamp(((x - a[0]) * ux + (y - a[1]) * uy) / l, 0, 1) : 0;
    return Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y);
  };
  const zumRand = (P, x, y) => {
    let d = 1e9;
    for (let i = 0; i < P.length; i++) d = Math.min(d, strecke(x, y, P[i], P[(i + 1) % P.length]));
    return d;
  };
  const zurLinie = (L, x, y) => {
    let d = 1e9;
    for (let i = 0; i + 1 < L.length; i++) d = Math.min(d, strecke(x, y, L[i], L[i + 1]));
    return d;
  };
  const kasten = P => {
    const q = [1e9, -1e9, 1e9, -1e9];
    for (const [x, y] of P) {
      if (x < q[0]) q[0] = x;
      if (x > q[1]) q[1] = x;
      if (y < q[2]) q[2] = y;
      if (y > q[3]) q[3] = y;
    }
    return q;
  };
  function netz(W) {
    const offen = W.offen || [],
      b = kasten([W.rand, W.zugang, ...offen].flat()),
      x0 = b[0] - 1,
      y0 = b[2] - 1,
      nx = Math.ceil((b[1] + 1 - x0) / Z),
      ny = Math.ceil((b[3] + 1 - y0) / Z),
      n = nx * ny;
    const N = {
      W,
      x0,
      y0,
      nx,
      ny,
      zu: new Uint8Array(n).fill(1),
      weg: new Int16Array(n).fill(-1),
      platz: new Int16Array(n).fill(-1),
      aussen: new Uint8Array(n), // 1: outside the garden (the lane)
      plus: new Float32Array(n), // what a cell costs more
      frei: new Float32Array(n),
      kost: new Float32Array(n),
      gut: new Uint8Array(n),
      arb: { g: new Float32Array(n), von: new Int32Array(n), st: new Uint32Array(n), nr: 0, hf: [], hc: [] },
    };
    N.zelle = (x, y) => {
      const i = Math.floor((x - x0) / Z),
        j = Math.floor((y - y0) / Z);
      return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
    };
    N.offen = (x, y) => {
      const c = N.zelle(x, y);
      return c >= 0 && !N.zu[c];
    };
    N.mitte = c => [x0 + ((c % nx) + 0.5) * Z, y0 + (((c / nx) | 0) + 0.5) * Z];
    for (const P of offen)
      ueber(N, P, 0, (c, x, y) => {
        if (inP(P, x, y) && zumRand(P, x, y) > 0.1) {
          N.zu[c] = 0;
          N.aussen[c] = 1;
        }
      });
    ueber(N, W.rand, 0, (c, x, y) => {
      if (inP(W.rand, x, y) && zumRand(W.rand, x, y) > 0.3) {
        N.zu[c] = 0;
        N.aussen[c] = 0;
      }
    });
    for (const P of W.zu) zumachen(N, P);
    // what is closed by a rule of its own (the brook's ditch)
    if (W.zuF)
      for (let c = 0; c < n; c++)
        if (!N.zu[c]) {
          const m = N.mitte(c);
          if (W.zuF(m[0], m[1])) N.zu[c] = 1;
        }
    // the way in stays open: over the bridge, through the gate
    ueber(N, W.zugang, 1, (c, x, y) => {
      if (zurLinie(W.zugang, x, y) < 0.8) N.zu[c] = 0;
    });
    W.wege.forEach((w, k) =>
      ueber(N, w.L, w.b / 2, (c, x, y) => {
        if (zurLinie(w.L, x, y) <= Math.max(0.2, w.b / 2)) N.weg[c] = k;
      })
    );
    W.plaetze.forEach((p, k) =>
      ueber(N, p.P, 0, (c, x, y) => {
        if (inP(p.P, x, y)) N.platz[c] = k;
      })
    );
    // where one does not like to walk: a flower meadow
    for (const P of W.teuer || [])
      ueber(N, P, 0, (c, x, y) => {
        if (N.weg[c] < 0 && inP(P, x, y)) N.plus[c] = 2.6;
      });
    rechne(N);
    N.sitze = (W.sitze || [])
      .map(q => Object.assign({ wer: null, zuP: null, mal: 0 }, q))
      .filter(q => {
        // the place one sits down from: in front of the seat, else the nearest open place around it
        const v = q.art === 'boden' ? 0 : 0.62;
        q.zuP =
          nahe(N, q.x + Math.sin(q.yaw * RAD) * v, q.y + Math.cos(q.yaw * RAD) * v, 0.4) || nahe(N, q.x, q.y, 1.6);
        return !!q.zuP;
      });
    N.orte = (W.orte || [])
      .map(q => {
        const p = (q.steh && nahe(N, q.steh[0], q.steh[1], 1.4)) || nahe(N, q.x, q.y, q.r || 3.2);
        return p ? Object.assign({ mal: 0 }, q, { zuP: p }) : null;
      })
      .filter(Boolean);
    return N;
  }
  // f(cell, x, y) for the cells of a shape's box
  function ueber(N, P, m, f) {
    const q = kasten(P),
      i0 = Math.max(0, Math.floor((q[0] - m - N.x0) / Z)),
      i1 = Math.min(N.nx - 1, Math.floor((q[1] + m - N.x0) / Z)),
      j0 = Math.max(0, Math.floor((q[2] - m - N.y0) / Z)),
      j1 = Math.min(N.ny - 1, Math.floor((q[3] + m - N.y0) / Z));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) f(j * N.nx + i, N.x0 + (i + 0.5) * Z, N.y0 + (j + 0.5) * Z);
  }
  function zumachen(N, P) {
    ueber(N, P, M, (c, x, y) => {
      if (!N.zu[c] && (inP(P, x, y) || zumRand(P, x, y) < M)) N.zu[c] = 1;
    });
  }
  // the distance to what is closed (two sweeps), the cost of a cell, what one gets to from the gate
  function rechne(N) {
    const { nx, ny, zu, frei, kost, weg, platz, plus, gut } = N,
      n = nx * ny,
      D = Z * Math.SQRT2;
    for (let c = 0; c < n; c++) frei[c] = zu[c] ? 0 : 1e3;
    for (let j = 1; j < ny - 1; j++)
      for (let c = j * nx + 1, e = c + nx - 2; c < e; c++) {
        if (!frei[c]) continue;
        const v = Math.min(frei[c - 1] + Z, frei[c - nx] + Z, frei[c - nx - 1] + D, frei[c - nx + 1] + D);
        if (v < frei[c]) frei[c] = v;
      }
    for (let j = ny - 2; j > 0; j--)
      for (let c = j * nx + nx - 2, e = j * nx; c > e; c--) {
        if (!frei[c]) continue;
        const v = Math.min(frei[c + 1] + Z, frei[c + nx] + Z, frei[c + nx + 1] + D, frei[c + nx - 1] + D);
        if (v < frei[c]) frei[c] = v;
      }
    for (let c = 0; c < n; c++)
      kost[c] = (weg[c] >= 0 ? 1 : platz[c] >= 0 ? 1.08 : 1.55) + plus[c] + (frei[c] < 0.6 ? (0.6 - frei[c]) * 1.6 : 0);
    gut.fill(0);
    const s = N.zelle(N.W.zugang[0][0], N.W.zugang[0][1]),
      Q = [s];
    if (s < 0) return;
    gut[s] = 1;
    while (Q.length) {
      const c = Q.pop();
      for (const d of [1, -1, nx, -nx])
        if (c + d >= 0 && c + d < n && !zu[c + d] && !gut[c + d]) {
          gut[c + d] = 1;
          Q.push(c + d);
        }
    }
  }
  // what the host puts out: closed from now on
  function schliesse(N, L) {
    for (const P of L) zumachen(N, P);
    rechne(N);
    for (const q of N.sitze) if (!N.gut[N.zelle(q.zuP[0], q.zuP[1])]) q.zuP = nahe(N, q.zuP[0], q.zuP[1], 1.2) || q.zuP;
    for (const q of N.orte) if (!N.gut[N.zelle(q.zuP[0], q.zuP[1])]) q.zuP = nahe(N, q.zuP[0], q.zuP[1], 2) || q.zuP;
    return N;
  }
  // the nearest open place (reached from the gate) to a point, within r; ok(x, y) may refuse one
  function nahe(N, x, y, r = 3, ok = null, luft = 0) {
    let best = null,
      bd = 1e9;
    const m = Math.ceil(r / Z),
      i0 = Math.floor((x - N.x0) / Z),
      j0 = Math.floor((y - N.y0) / Z);
    for (let dj = -m; dj <= m; dj++)
      for (let di = -m; di <= m; di++) {
        const i = i0 + di,
          j = j0 + dj;
        if (i < 0 || j < 0 || i >= N.nx || j >= N.ny) continue;
        const c = j * N.nx + i;
        if (!N.gut[c] || N.frei[c] < luft) continue;
        const [cx, cy] = N.mitte(c),
          d = Math.hypot(cx - x, cy - y);
        if (d < bd && d <= r && (!ok || ok(cx, cy))) {
          bd = d;
          best = [cx, cy];
        }
      }
    return best;
  }
  // the cheapest way (A*): paths first, clear of walls; extra(c): more cost of a cell. → [[x, y] …] or null
  function pfad(N, a, b, extra = null) {
    const s = N.zelle(a[0], a[1]),
      e = N.zelle(b[0], b[1]),
      { nx, kost, zu } = N,
      A = N.arb;
    if (s < 0 || e < 0 || zu[e]) return null;
    if (s === e) return [a.slice(0, 2), b.slice(0, 2)];
    const nr = ++A.nr,
      { g, von, st, hf, hc } = A,
      ex = e % nx,
      ey = (e / nx) | 0;
    let hn = 0;
    const h = c => {
      const dx = Math.abs((c % nx) - ex),
        dy = Math.abs(((c / nx) | 0) - ey);
      return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
    };
    const rein = (f, c) => {
      let i = hn++;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (hf[p] <= f) break;
        hf[i] = hf[p];
        hc[i] = hc[p];
        i = p;
      }
      hf[i] = f;
      hc[i] = c;
    };
    const raus = () => {
      const c = hc[0],
        f = hf[--hn],
        q = hc[hn];
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= hn) break;
        if (k + 1 < hn && hf[k + 1] < hf[k]) k++;
        if (hf[k] >= f) break;
        hf[i] = hf[k];
        hc[i] = hc[k];
        i = k;
      }
      hf[i] = f;
      hc[i] = q;
      return c;
    };
    const DD = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1];
    g[s] = 0;
    st[s] = nr;
    von[s] = -1;
    rein(h(s), s);
    let da = false;
    while (hn) {
      const c = raus();
      if (c === e) {
        da = true;
        break;
      }
      for (let k = 0; k < 8; k++) {
        const q = c + DD[k];
        if (q < 0 || q >= zu.length || zu[q]) continue;
        if (k > 3 && (zu[c + (k === 4 || k === 6 ? 1 : -1)] || zu[c + (k < 6 ? nx : -nx)])) continue;
        const v = g[c] + (k > 3 ? 1.4142 : 1) * (kost[q] + (extra ? extra(q) : 0));
        if (st[q] !== nr || v < g[q] - 1e-4) {
          g[q] = v;
          st[q] = nr;
          von[q] = c;
          rein(v + h(q), q);
        }
      }
    }
    if (!da) return null;
    const C = [];
    for (let c = e; c >= 0; c = von[c]) C.push(c);
    C.reverse();
    // straight where that costs no more than the cells did: no staircase
    const P = [a.slice(0, 2)];
    let i = 0;
    while (i < C.length - 1) {
      let j = Math.min(C.length - 1, i + 24);
      for (; j > i + 1; j--) if (gerade(N, P[P.length - 1], N.mitte(C[j]), (g[C[j]] - g[C[i]]) * Z * 1.03)) break;
      P.push(N.mitte(C[j]));
      i = j;
    }
    P[P.length - 1] = b.slice(0, 2);
    return P;
  }
  // may one walk straight from a to b, and does it cost no more than max?
  function gerade(N, a, b, max = 1e9) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(l / 0.1));
    let k = 0;
    for (let i = 1; i <= n; i++) {
      const c = N.zelle(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
      if (c < 0 || N.zu[c]) return false;
      k += (N.kost[c] * l) / n;
      if (k > max) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- free ground ----------------------------------------------------------------
  // is a rectangle w (along az) × d free – nothing closed in it, no path (weg: true: a path may run through)?
  function flaeche(N, x, y, az, w, d, weg = false) {
    const c = Math.sin(az * RAD),
      s = Math.cos(az * RAD),
      nu = Math.max(1, Math.ceil(w / 0.45)),
      nv = Math.max(1, Math.ceil(d / 0.45));
    // from the corners inwards: a place that does not do is known soon
    for (let k = 0; k <= nu; k++) {
      const i = k % 2 ? nu - (k >> 1) : k >> 1;
      for (let j = 0; j <= nv; j++) {
        const u = -w / 2 + (w * i) / nu,
          v = -d / 2 + (d * j) / nv,
          z = N.zelle(x + u * c - v * s, y + u * s + v * c);
        if (z < 0 || !N.gut[z] || (!weg && N.weg[z] >= 0)) return false;
      }
    }
    return true;
  }
  const ecken = (x, y, az, w, d) => {
    const c = Math.sin(az * RAD),
      s = Math.cos(az * RAD);
    return [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
  };
  // the free rectangle nearest to a point: o: { az: [headings to try], min, max: metres from the point, ok(x, y, az), weg, meide: [[x, y, r] …] }
  function platz(N, bei, w, d, o = {}) {
    const A = o.az || [90, 0, 45, 135],
      max = o.max || 14,
      min = o.min || 0,
      luft = Math.min(w, d) / 2 - 0.3,
      L = [],
      i0 = Math.max(0, Math.floor((bei[0] - max - N.x0) / Z)),
      i1 = Math.min(N.nx - 1, Math.floor((bei[0] + max - N.x0) / Z)),
      j0 = Math.max(0, Math.floor((bei[1] - max - N.y0) / Z)),
      j1 = Math.min(N.ny - 1, Math.floor((bei[1] + max - N.y0) / Z)),
      st = Math.max(w, d) > 2 ? 2 : 1;
    for (let j = j0; j <= j1; j += st)
      for (let i = i0; i <= i1; i += st) {
        const c = j * N.nx + i;
        if (!N.gut[c] || N.frei[c] < luft || (!o.weg && N.weg[c] >= 0)) continue;
        const x = N.x0 + (i + 0.5) * Z,
          y = N.y0 + (j + 0.5) * Z,
          e = Math.hypot(x - bei[0], y - bei[1]);
        if (e < min || e > max) continue;
        if (o.meide && o.meide.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2])) continue;
        L.push([e, x, y]);
      }
    L.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of L)
      for (const az of A) if (flaeche(N, x, y, az, w, d, o.weg) && (!o.ok || o.ok(x, y, az))) return { x, y, az };
    return null;
  }
  // may one be seen from a to b – nothing taller than a person between them (closed cells; hoch: only what W.zu says is tall)
  function sieht(N, a, b) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(l / 0.25));
    let zu = 0;
    for (let i = 1; i < n; i++) {
      const c = N.zelle(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
      if (c < 0 || N.zu[c]) zu++;
    }
    return zu < 4; // (a metre of wall, hedge, shed hides somebody)
  }
  return {
    Z,
    LEIB,
    RAD,
    clamp,
    azVon,
    dreh,
    inP,
    strecke,
    zumRand,
    zurLinie,
    kasten,
    netz,
    schliesse,
    nahe,
    pfad,
    gerade,
    flaeche,
    ecken,
    platz,
    sieht,
  };
})();
if (typeof window !== 'undefined') window.GBGANETZ = GBGANETZ;
