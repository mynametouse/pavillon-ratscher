// ===================== natur-gaeste 1: the garden as a grid people walk on (GBGANETZ, pure) =====================
// 25 cm cells: what is built, planted or water is closed, half a person (21 cm) kept clear of it; paths are cheap, lawn costs more, tight places more still, a
// flower meadow a lot. Ways by A*, straightened where that costs nothing. And the search for free ground: a table, four poles, a playing field, tents.
//   GBGANETZ.netz(W)               the grid of a garden: W = { rand, zugang: [[x, y] …], offen: [polygon …] open beyond the border (the lane), zu: [polygon …],
//                                  zuF(x, y) closed by a rule, teuer: [polygon …] walked round if possible, wege: [{ id, name, L, b, art }],
//                                  plaetze: [{ id, name, P }], sitze: [{ id, gr, name, x, y, yaw, z, h, art }], orte: [{ id, name, x, y, r, art }] }
//                                  where the ground is not level: hoehe(x, y) metres – too steep is closed, steep costs more; a polygon's .art says what it is (gb_gaeste_ort.js verbinde);
//                                  nurDrin: true → nothing is put up on the street; fenster: [x0, x1, y0, y1] a very large garden is only looked at in there
//   GBGANETZ.schliesse(N, [polygon …])   more is closed (what the host puts out) without working the grid out anew
//   GBGANETZ.pfad(N, a, b, extra) → [[x, y] …] | null   .gerade(N, a, b, max)   .nahe(N, x, y, r, ok, luft) the nearest open place
//   GBGANETZ.marken(N, [[x, y] …])   a large garden, when nothing more will be closed: with the places one goes to, paths are found in a tenth of the time and cost at most a few per cent more
//   GBGANETZ.flaeche(N, x, y, az, w, d) is that rectangle free?   .platz(N, bei, w, d, o) → { x, y, az } | null the nearest free one
//   GBGANETZ.lage(N, x, y, az, w, d) → { g: how much its ground falls (m per m), r: how far it leaves that plane (m) }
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
  // what closes a cell, the harder to get through the higher (gb_gaeste_ort.js)
  const MAT = { ding: 1, beet: 2, hang: 3, zaun: 4, hecke: 5, mauer: 6, haus: 7, wasser: 8 };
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
  // vorher(N): what is done before the seats and places are looked for (gb_gaeste_ort.js verbinde)
  function netz(W, vorher = null) {
    const offen = W.offen || [],
      b = kasten([W.rand, W.zugang, ...offen].flat()).map((v, i) =>
        W.fenster ? (i % 2 ? Math.min : Math.max)(v, W.fenster[i]) : v
      ),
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
      mat: new Uint8Array(n), // of what is closed: what it is (MAT)
      hoch: null, // where the ground is not level: its height at x, y
      fall: null, // … and how much it falls at a cell, in per cent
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
          if (W.zuF(m[0], m[1])) {
            N.zu[c] = 1;
            N.mat[c] = MAT.wasser;
          }
        }
    // the way in stays open: over the bridge, through the gate (nurDrin: but no house and no tree beside it)
    ueber(N, W.zugang, 1, (c, x, y) => {
      const d = zurLinie(W.zugang, x, y);
      if (d < 0.8 && (!W.nurDrin || d < 0.3 || (N.mat[c] !== MAT.ding && N.mat[c] < MAT.haus))) N.zu[c] = 0;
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
    if (W.hoehe) steigung(N);
    // where one does not like to walk: a flower meadow
    for (const P of W.teuer || [])
      ueber(N, P, 0, (c, x, y) => {
        if (N.weg[c] < 0 && inP(P, x, y)) N.plus[c] = Math.max(2.6, N.plus[c]);
      });
    rechne(N);
    if (vorher) vorher(N);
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
    const was = MAT[P.art] || MAT.ding;
    ueber(N, P, M, (c, x, y) => {
      if ((!N.zu[c] || (N.mat[c] && N.mat[c] < was)) && (inP(P, x, y) || zumRand(P, x, y) < M)) {
        N.zu[c] = 1;
        N.mat[c] = was;
      }
    });
  }
  // nothing stands there after all: open again (a place to park that nobody takes)
  function oeffne(N, L) {
    for (const P of L)
      ueber(N, P, M, (c, x, y) => {
        if (N.mat[c] === MAT.ding && (inP(P, x, y) || zumRand(P, x, y) < M)) N.zu[c] = N.mat[c] = 0;
      });
    rechne(N);
  }
  // where the ground falls: how much at each cell. Nobody walks where it is steeper than 3 in 5 – unless a way or steps lead there –, and round a bank rather than across it
  function steigung(N) {
    const { W, nx, ny, x0, y0 } = N,
      S = 2 * Z,
      mx = (nx >> 1) + 4,
      my = (ny >> 1) + 4,
      H = new Float32Array(mx * my);
    for (let j = 0; j < my; j++)
      for (let i = 0; i < mx; i++) H[j * mx + i] = W.hoehe(x0 + (i - 1) * S, y0 + (j - 1) * S) || 0;
    N.hoch = (x, y) => {
      const u = clamp((x - x0) / S + 1, 0, mx - 1.001),
        v = clamp((y - y0) / S + 1, 0, my - 1.001),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        k = j * mx + i;
      return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + mx] * (1 - a) + H[k + mx + 1] * a) * b;
    };
    N.fall = new Uint8Array(nx * ny);
    // (measured over a metre and a half: the ground of a map is rough, a step or two is no bank)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const c = j * nx + i,
          k = ((j >> 1) + 1) * mx + (i >> 1) + 1,
          gx = (H[k + 2] + H[k + mx + 2] - H[k - 1] - H[k + mx - 1]) / (6 * S),
          gy = (H[k + 2 * mx] + H[k + 2 * mx + 1] - H[k - mx] - H[k - mx + 1]) / (6 * S),
          g = Math.min(2.5, Math.hypot(gx, gy));
        N.fall[c] = Math.round(g * 100);
        if (N.zu[c] || N.weg[c] >= 0) continue;
        if (g > 0.6 && !N.aussen[c]) {
          N.zu[c] = 1;
          N.mat[c] = MAT.hang;
        } else if (g > 0.1) N.plus[c] += (g - 0.1) * 5;
      }
  }
  // how a rectangle w (along az) × d lies: its fall and how far its ground leaves that plane
  function lage(N, x, y, az, w, d) {
    if (!N.hoch) return { g: 0, r: 0 };
    const c = Math.sin(az * RAD),
      s = Math.cos(az * RAD),
      Q = [];
    let m = 0,
      a = 0,
      b = 0;
    for (const i of [-1, 0, 1])
      for (const j of [-1, 0, 1]) {
        const u = (i * w) / 2,
          v = (j * d) / 2,
          h = N.hoch(x + u * c - v * s, y + u * s + v * c);
        Q.push([u, v, h]);
        m += h / 9;
        a += (u * h) / (1.5 * w * w);
        b += (v * h) / (1.5 * d * d);
      }
    return { g: Math.hypot(a, b), r: Math.max(...Q.map(q => Math.abs(q[2] - m - a * q[0] - b * q[1]))) };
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
  // ---- a garden of half a hectare has 200 000 cells, and a path right across asks more than half of them: 35 ms, six guests at once 200 ms, the picture stands still. So for the places
  // one goes to it is worked out beforehand how far everything is from them, on squares of twice the size (4 ms each). What two cells differ in there is about the least a path between
  // them costs („landmarks“, Goldberg and Harrelson 2005): the search goes where it has to and asks one cell in fifty. L: [[x, y] …] such places, the most important first
  const GROSS = 6e4; // so many cells and more
  function marken(N, L) {
    if (N.nx * N.ny < GROSS) return N;
    const nx = (N.nx + 1) >> 1,
      n = nx * ((N.ny + 1) >> 1),
      kost = new Float32Array(n), // 0: closed
      wie = new Uint8Array(n),
      da = [];
    for (let c = 0; c < N.zu.length; c++)
      if (!N.zu[c]) {
        const q = halb(N, nx, c);
        kost[q] += (N.kost[c] - kost[q]) / ++wie[q];
      }
    N.marken = { nx, kost, D: [], E: [], war: new Uint32Array(N.zu.length) };
    for (const p of L) {
      const c = N.zelle(p[0], p[1]);
      if (c < 0 || N.zu[c] || da.length > 15 || da.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4)) continue;
      da.push(p);
      N.marken.D.push(flut(kost, nx, halb(N, nx, c)));
    }
    return N;
  }
  const halb = (N, nx, c) => (((c / N.nx) | 0) >> 1) * nx + ((c % N.nx) >> 1);
  // how far it is from square s to every other one, in steps of a cell, the same there and back (half of what either square costs); in waves of squares that are about as far
  function flut(kost, nx, s) {
    const n = kost.length,
      D = new Float32Array(n).fill(1e9),
      DD = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1];
    let jetzt = [s],
      dann = [],
      bis = 6;
    D[s] = 0;
    while (jetzt.length) {
      for (let i = 0; i < jetzt.length; i++) {
        const c = jetzt[i];
        if (D[c] >= bis) {
          dann.push(c);
          continue;
        }
        for (let k = 0; k < 8; k++) {
          const q = c + DD[k];
          if (q < 0 || q >= n || !kost[q]) continue;
          if (k > 3 && (!kost[c + (k === 4 || k === 6 ? 1 : -1)] || !kost[c + (k < 6 ? nx : -nx)])) continue;
          const v = D[c] + (k > 3 ? 1.4142 : 1) * (kost[q] + kost[c]);
          if (v > D[q] - 1e-3) continue;
          D[q] = v;
          (v < bis ? jetzt : dann).push(q);
        }
      }
      [jetzt, dann] = [dann, []];
      bis += 6;
    }
    return D;
  }
  // what is at least left at a cell of a way from s to e: the three places say it that lie best for it. Far away from all of them it is worked out from there, too (E: the last eight)
  function rest(N, s, e) {
    const { nx, kost, D, E } = N.marken,
      [a, b] = [halb(N, nx, s), halb(N, nx, e)],
      L = [...D, ...E];
    if (
      Math.max(...L.map(d => (d[a] < 1e8 && d[b] < 1e8 ? Math.abs(d[b] - d[a]) : 0))) > 80 &&
      Math.min(...L.map(d => d[b])) > 8
    ) {
      if (E.length > 7) E.shift();
      E.push(flut(kost, nx, b));
      L.push(E[E.length - 1]);
    }
    const Q = L.map(d => [Math.abs(d[b] - d[a]), d])
      .filter(q => q[0] < 1e8)
      .sort((p, q) => q[0] - p[0])
      .slice(0, 3)
      .map(q => [q[1], q[1][b]]);
    return c => {
      const q = halb(N, nx, c);
      let v = 0;
      for (let i = 0; i < Q.length; i++) {
        const w = Math.abs(Q[i][1] - Q[i][0][q]);
        if (w > v && w < 1e8) v = w;
      }
      return v - kost[q]; // (what it costs to come to a square is paid already by whoever stands there)
    };
  }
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
      ey = (e / nx) | 0,
      rst = N.marken && rest(N, s, e);
    let hn = 0;
    const h = c => {
      const dx = Math.abs((c % nx) - ex),
        dy = Math.abs(((c / nx) | 0) - ey);
      const v = Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
      return rst ? Math.max(v, rst(c)) * 1.03 : v; // (over a lawn hundreds of ways are equally short: the one begun is followed, three per cent are not worth a search)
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
      if (rst) {
        if (N.marken.war[c] === nr) continue;
        N.marken.war[c] = nr; // (once is enough)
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
        if (z < 0 || !N.gut[z] || (!weg && N.weg[z] >= 0) || (N.W.nurDrin && N.aussen[z])) return false;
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
  // the first of the limits its ground keeps, else as many as there are
  const eben = (N, x, y, az, w, d, G) => {
    const q = lage(N, x, y, az, w, d);
    let k = 0;
    while (k < G.length && (q.g > G[k] || q.r > 0.04 + G[k] * 0.6)) k++;
    return k;
  };
  const UMWEG = [0, 4, 9, 16]; // so many metres it is worth to carry something to a place that is level
  // the free rectangle nearest to a point: o: { az: [headings to try], min, max: metres from the point, ok(x, y, az), weg, meide: [[x, y, r] …] }
  // eben: [so much its ground may fall, else so much …]; k: which limit the place keeps (as many as there are: none of them). A place that keeps a better one may lie a few metres
  // farther off, not at the other end of the garden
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
    const E = N.hoch && o.eben;
    let best = null;
    for (const [e, x, y] of L) {
      if (best && e >= best.wert) break;
      // (where it falls far more than it may nobody has to look closer)
      if (best && N.fall[N.zelle(x, y)] > E[Math.min(best.k, E.length) - 1] * 130 + 8) continue;
      for (const az of A) {
        if (!flaeche(N, x, y, az, w, d, o.weg) || (o.ok && !o.ok(x, y, az))) continue;
        if (!E) return { x, y, az };
        const k = eben(N, x, y, az, w, d, E),
          wert = e + (k >= E.length ? 1e3 : UMWEG[Math.min(k, 3)]);
        if (!best || wert < best.wert) best = { x, y, az, k, wert };
        if (!k) break;
      }
    }
    return best;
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
    MAT,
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
    rechne,
    schliesse,
    oeffne,
    marken,
    nahe,
    pfad,
    gerade,
    flaeche,
    lage,
    ecken,
    platz,
    sieht,
  };
})();
if (typeof window !== 'undefined') window.GBGANETZ = GBGANETZ;
