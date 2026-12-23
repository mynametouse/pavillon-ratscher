// ===================== v25-roboter 6: how the mower finds its way (ROBPLAN, pure, imports nothing) =====================
// The good ones no longer wander about: they know their lawn, mow it in lanes side by side and leave stripes. Three lanes in the same direction make one
// stripe of 75 cm, the next one goes back; every other day the lanes run across. The simple one with its wire still drives straight on until the wire turns
// it round: no stripes, an even lawn. Both know where they have been: the lawn in front of them is yesterday's, behind them today's.
//   raster(x0, y0, nx, ny, c)              a grid over the garden, the same as garden/grass.js GRASS.MOW: { …, s: 0 lawn | 1 closed | 2 may be crossed }
//   sperre(R, poly, rand, wert = 1)        closes what lies in an outline or nearer to it than rand        kreis(R, x, y, r)
//   gebiet(R, tor, m2)                     what it can reach from the place before its station, no more than m2   → { z: [cells], drin: Uint8Array, m2 } (a generator)
//   bahnen(R, G, winkel) / wirr(R, G, tor, zufall, lang)   → [{ a, b, mow }] the straight pieces, in an order that drives little for nothing (a generator)
//   weg(R, G, a, b)                        round what is in the way: [[x, y] …]
//   fahrt(L, az)                           pieces → times: { T, wo(t) → { x, y, az, i, wendet }, … }
//   tagwerk(o)                             a day's work in small steps: a generator that ends with { F, bein: leg of every cell, … }
//   neu(o) · schritt(Z, dt, X)             the mower itself: laden → hinaus → maehen → heim → laden
// Headings: degrees from north over east. Metres and seconds.
export const ROBPLAN = (() => {
  const { sin, cos, atan2, hypot, floor, ceil, abs, min, max, round, PI, sign } = Math,
    D = PI / 180,
    BAHN = 0.25, // m between two lanes: the cut and a little of the last one
    STREIF = 3, // lanes to a stripe
    V = 0.36, // m/s
    W = 62, // degrees a second
    ANLAUF = 0.35, // s until it is up to speed
    VOR = 1.35; // m from its place at the station to where it turns
  const dreh = (a, b) => ((((b - a + 540) % 360) + 360) % 360) - 180,
    az = (dx, dy) => (atan2(dx, dy) / D + 360) % 360;

  // ---------------- the grid ----------------
  const raster = (x0, y0, nx, ny, c) => ({ x0, y0, nx, ny, c, s: new Uint8Array(nx * ny) });
  const idx = (R, x, y) => {
    const i = floor((x - R.x0) / R.c),
      j = floor((y - R.y0) / R.c);
    return i < 0 || j < 0 || i >= R.nx || j >= R.ny ? -1 : j * R.nx + i;
  };
  const ort = (R, k) => [R.x0 + ((k % R.nx) + 0.5) * R.c, R.y0 + (floor(k / R.nx) + 0.5) * R.c];
  const drin = (P, x, y) => {
    let e = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[i],
        [bx, by] = P[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) e = !e;
    }
    return e;
  };
  const abstand = (P, x, y, zu = true) => {
    let m = 1e9;
    for (let i = zu ? 0 : 1; i < P.length; i++) {
      const a = P[(i + P.length - 1) % P.length],
        b = P[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      m = min(m, hypot(a[0] + dx * t - x, a[1] + dy * t - y));
    }
    return m;
  };
  function kasten(R, P, rand, f) {
    const xs = P.map(p => p[0]),
      ys = P.map(p => p[1]),
      i0 = max(0, floor((min(...xs) - rand - R.x0) / R.c)),
      i1 = min(R.nx - 1, ceil((max(...xs) + rand - R.x0) / R.c)),
      j0 = max(0, floor((min(...ys) - rand - R.y0) / R.c)),
      j1 = min(R.ny - 1, ceil((max(...ys) + rand - R.y0) / R.c));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) f(j * R.nx + i, R.x0 + (i + 0.5) * R.c, R.y0 + (j + 0.5) * R.c);
  }
  // (1 wins over 2: what is closed stays closed)
  const sperre = (R, P, rand, wert = 1) =>
    kasten(R, P, rand, (k, x, y) => {
      if (R.s[k] !== 1 && (drin(P, x, y) || (rand > 0 && abstand(P, x, y) < rand))) R.s[k] = wert;
    });
  const kreis = (R, x, y, r) =>
    kasten(R, [[x, y]], r, (k, a, b) => {
      if (hypot(a - x, b - y) < r) R.s[k] = 1;
    });
  // everything outside an outline, and a strip along its inside
  const aussen = (R, P, rand) => {
    for (let k = 0; k < R.s.length; k++) {
      const [x, y] = ort(R, k);
      if (!drin(P, x, y) || abstand(P, x, y) < rand) R.s[k] = 1;
    }
  };
  const frei = (R, x, y, G) => {
    const k = idx(R, x, y);
    return k >= 0 && R.s[k] !== 1 && (!G || !!G.drin[k]);
  };
  // every cell a straight line passes through is free
  const linie = (R, G, a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      [X, Y] = [
        [dx, R.x0, a[0]],
        [dy, R.y0, a[1]],
      ].map(([d, o, p]) => {
        // prettier-ignore
        const i = floor((p - o) / R.c),
          st = d > 0 ? 1 : -1;
        return { i, st, t: d ? (o + (i + (d > 0 ? 1 : 0)) * R.c - p) / d : 1e9, dt: d ? R.c / abs(d) : 1e9 };
      });
    for (let n = 0; n < 4000; n++) {
      if (X.i < 0 || Y.i < 0 || X.i >= R.nx || Y.i >= R.ny) return false;
      const k = Y.i * R.nx + X.i;
      if (R.s[k] === 1 || (G && !G.drin[k])) return false;
      const w = X.t < Y.t ? X : Y;
      if (w.t >= 1) return true;
      w.i += w.st;
      w.t += w.dt;
    }
    return false;
  };

  // ---------------- what belongs to it: outwards from the gate, the nearest first, until it is as much as it can manage ----------------
  function* gebiet(R, tor, m2) {
    const G = { z: [], drin: new Uint8Array(R.s.length), m2: 0 },
      soll = m2 / (R.c * R.c),
      H = [], // a heap: [distance, cell]
      auf = e => {
        let i = H.push(e) - 1;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (H[p][0] <= H[i][0]) break;
          [H[p], H[i]] = [H[i], H[p]];
          i = p;
        }
      },
      ab = () => {
        const e = H[0],
          l = H.pop();
        if (H.length) {
          H[0] = l;
          for (let i = 0; ;) {
            const a = 2 * i + 1,
              b = a + 1;
            let m = i;
            if (a < H.length && H[a][0] < H[m][0]) m = a;
            if (b < H.length && H[b][0] < H[m][0]) m = b;
            if (m === i) break;
            [H[m], H[i]] = [H[i], H[m]];
            i = m;
          }
        }
        return e;
      };
    // (the gate itself may lie a little beside the lawn)
    let k0 = idx(R, tor[0], tor[1]);
    if (k0 < 0 || R.s[k0] === 1) {
      let bd = 1.2;
      k0 = -1;
      kasten(R, [tor], 1.2, (k, x, y) => {
        const d = hypot(x - tor[0], y - tor[1]);
        if (R.s[k] !== 1 && d < bd) [bd, k0] = [d, k];
      });
    }
    if (k0 < 0) return G;
    const da = new Uint8Array(R.s.length);
    da[k0] = 1;
    auf([0, k0]);
    let n = 0,
      takt = 0;
    while (H.length && n < soll) {
      if (++takt % 900 === 0) yield;
      const [d, k] = ab();
      G.drin[k] = 1;
      if (R.s[k] === 0) {
        G.z.push(k);
        n++;
      }
      const i = k % R.nx,
        j = floor(k / R.nx);
      for (const [a, b, l] of [
        [1, 0, 1],
        [-1, 0, 1],
        [0, 1, 1],
        [0, -1, 1],
        [1, 1, 1.4142],
        [1, -1, 1.4142],
        [-1, 1, 1.4142],
        [-1, -1, 1.4142],
      ]) {
        // prettier-ignore
        const x = i + a,
          y = j + b,
          q = y * R.nx + x;
        if (x < 0 || y < 0 || x >= R.nx || y >= R.ny || da[q] || R.s[q] === 1) continue;
        if (l > 1 && (R.s[j * R.nx + x] === 1 || R.s[y * R.nx + i] === 1)) continue;
        da[q] = 1;
        auf([d + l, q]);
      }
    }
    G.m2 = n * R.c * R.c;
    return G;
  }

  // the heading (0 … 179) in which it is longest: the lanes run that way, every other day across
  function laengs(R, G) {
    let mx = 0,
      my = 0,
      a = 0,
      b = 0,
      c = 0;
    const n = G.z.length || 1;
    for (const k of G.z) {
      const [x, y] = ort(R, k);
      mx += x / n;
      my += y / n;
    }
    for (const k of G.z) {
      const [x, y] = ort(R, k);
      a += (x - mx) ** 2;
      b += (x - mx) * (y - my);
      c += (y - my) ** 2;
    }
    const w = 90 - (0.5 * atan2(2 * b, a - c)) / D;
    return ((round(w) % 180) + 180) % 180;
  }

  // ---------------- lanes ----------------
  // a cell's place across (u) and along (v) the lanes that run towards the heading w
  const quer = w => {
    const s = sin(w * D),
      c = cos(w * D);
    return { u: (x, y) => x * c - y * s, v: (x, y) => x * s + y * c, p: (u, v) => [u * c + v * s, -u * s + v * c] };
  };
  // the straight pieces: every cell of the lawn falls into the lane that covers it
  function stuecke(R, G, w) {
    const Q = quer(w),
      L = new Map(); // lane → [[v, cell] …]
    for (const k of G.z) {
      const [x, y] = ort(R, k),
        b = floor(Q.u(x, y) / BAHN);
      if (!L.has(b)) L.set(b, []);
      L.get(b).push([Q.v(x, y), k]);
    }
    const out = [];
    for (const [b, Z0] of L) {
      Z0.sort((p, q) => p[0] - q[0]);
      const hin = ((floor(b / STREIF) % 2) + 2) % 2 === 0,
        u = (b + 0.5) * BAHN,
        darf = v => G.drin[idx(R, ...Q.p(u, v))],
        // (a cell beside a corner: the middle of the lane would run over what is closed – its neighbour takes it along)
        Z = Z0.filter(e => darf(e[0]) || (out.push({ b, z: [e[1]], a: Q.p(u, e[0]), kurz: true }), false));
      let i = 0;
      while (i < Z.length) {
        let j = i;
        while (j + 1 < Z.length && Z[j + 1][0] - Z[j][0] < 0.62 && darf((Z[j][0] + Z[j + 1][0]) / 2)) j++;
        const v0 = Z[i][0],
          v1 = Z[j][0],
          z = Z.slice(i, j + 1).map(q => q[1]);
        // (what is too short to drive along is done by its neighbour)
        out.push({
          b,
          z: hin ? z : z.reverse(),
          a: Q.p(u, hin ? v0 : v1),
          e: Q.p(u, hin ? v1 : v0),
          kurz: v1 - v0 < 0.5,
        });
        i = j + 1;
      }
    }
    return out;
  }
  function* bahnen(R, G, w, start) {
    const S = stuecke(R, G, w);
    yield;
    const offen = S.filter(s => !s.kurz),
      L = [];
    let p = start,
      n = 0;
    while (offen.length) {
      let best = 0,
        bg = 1e9;
      for (let i = 0; i < offen.length; i++) {
        const a = offen[i].a,
          d = hypot(a[0] - p[0], a[1] - p[1]);
        if (d >= bg) continue;
        const g = d < 0.9 || linie(R, G, p, a) ? d : d + 4;
        if (g < bg) [best, bg] = [i, g];
      }
      const s = offen.splice(best, 1)[0];
      for (const q of weg(R, G, p, s.a)) L.push({ p: q, mow: null });
      L.push({ p: s.e, mow: s });
      p = s.e;
      if (++n % 2 === 0) yield;
    }
    // the short ends belong to the last piece that passes near them
    for (const s of S)
      if (s.kurz) {
        let bs = null,
          bd = 1e9;
        for (const l of L) {
          if (!l.mow || abs(l.mow.b - s.b) > 2) continue;
          const d = min(
            hypot(l.mow.a[0] - s.a[0], l.mow.a[1] - s.a[1]),
            hypot(l.mow.e[0] - s.a[0], l.mow.e[1] - s.a[1])
          );
          if (d < bd) [bs, bd] = [l.mow, d];
        }
        if (bs) bs.z.push(...s.z);
      }
    return L;
  }
  // the one with the wire: straight on until it meets the edge, then somewhere else
  function* wirr(R, G, start, zufall, lang) {
    const L = [],
      wer = new Int32Array(R.s.length).fill(-1);
    let p = start,
      w = zufall() * 360,
      s = 0,
      n = 0;
    while (s < lang && n < 900) {
      let best = null;
      for (let i = 0; i < 7; i++) {
        const a = n ? w + 100 + zufall() * 160 : zufall() * 360,
          d = [sin(a * D), cos(a * D)];
        let l = 0;
        while (l < 30 && frei(R, p[0] + d[0] * (l + 0.2), p[1] + d[1] * (l + 0.2), G)) l += 0.2;
        if (!best || l > best.l) best = { a, l, d };
      }
      if (best.l < 0.4) break;
      const e = [p[0] + best.d[0] * best.l, p[1] + best.d[1] * best.l],
        z = [];
      for (let q = 0; q < best.l; q += 0.1)
        for (const r of [-0.07, 0.07]) {
          const k = idx(R, p[0] + best.d[0] * q + best.d[1] * r, p[1] + best.d[1] * q - best.d[0] * r);
          if (k >= 0 && G.drin[k] && wer[k] < 0 && R.s[k] === 0) {
            wer[k] = n;
            z.push(k);
          }
        }
      L.push({ p: e, mow: { a: p, e, z, b: n } });
      s += best.l;
      w = best.a;
      p = e;
      if (++n % 12 === 0) yield;
    }
    return L;
  }

  // ---------------- round what stands in the way ----------------
  function weg(R, G, a, b) {
    if (hypot(a[0] - b[0], a[1] - b[1]) < 0.05) return [];
    if (linie(R, G, a, b)) return [b];
    const ka = idx(R, ...a),
      kb = idx(R, ...b);
    if (ka < 0 || kb < 0) return [b];
    const von = R.von || (R.von = new Int32Array(R.s.length));
    von.fill(-2);
    von[ka] = -1;
    let Q = [ka];
    while (Q.length && von[kb] === -2) {
      const N = [];
      for (const k of Q) {
        const i = k % R.nx,
          j = floor(k / R.nx);
        for (const [x, y] of [
          [i + 1, j],
          [i - 1, j],
          [i, j + 1],
          [i, j - 1],
          [i + 1, j + 1],
          [i - 1, j + 1],
          [i + 1, j - 1],
          [i - 1, j - 1],
        ]) {
          // prettier-ignore
          const q = y * R.nx + x;
          if (x < 0 || y < 0 || x >= R.nx || y >= R.ny || von[q] !== -2 || !G.drin[q]) continue;
          if (x !== i && y !== j && (!G.drin[j * R.nx + x] || !G.drin[y * R.nx + i])) continue;
          von[q] = k;
          N.push(q);
        }
      }
      Q = N;
    }
    if (von[kb] === -2) return [b];
    const P = [b];
    for (let k = von[kb]; k !== -1 && k !== ka; k = von[k]) P.push(ort(R, k));
    P.push(a);
    P.reverse();
    // pulled tight like a string
    const out = [];
    let i = 0;
    while (i < P.length - 1) {
      let j = P.length - 1;
      while (j > i + 1 && !linie(R, G, P[i], P[j])) j = j - i > 12 ? i + ((j - i) >> 1) : j - 1;
      out.push(P[j]);
      i = j;
    }
    return out;
  }

  // ---------------- pieces → times ----------------
  // L: [{ p: [x, y], rueck? (backwards), w? (turn to this heading there), … }] from a place p0 with the heading w0
  function fahrt(L, p0, w0) {
    const B = [];
    let p = p0,
      w = w0,
      t = 0;
    for (const l of L) {
      if (l.w !== undefined) {
        const d = dreh(w, l.w);
        B.push({ t, dt: abs(d) / W, ds: 0, p, q: p, w, d, l });
        t += abs(d) / W;
        w = l.w;
        continue;
      }
      const s = hypot(l.p[0] - p[0], l.p[1] - p[1]);
      if (s < 1e-3) continue;
      const soll = az(...(l.rueck ? [p[0] - l.p[0], p[1] - l.p[1]] : [l.p[0] - p[0], l.p[1] - p[1]])),
        d = dreh(w, soll),
        dt = abs(d) / W,
        v = l.rueck || l.sacht ? V * 0.55 : V,
        ds = s / v + ANLAUF;
      B.push({ t, dt, ds, p, q: l.p, w, d, l, s, v });
      t += dt + ds;
      p = l.p;
      w = soll;
    }
    const F = { B, T: t, i: 0 };
    F.wo = q => {
      if (!B.length) return { x: p0[0], y: p0[1], az: w0, i: -1, wendet: false, s: 0 };
      let i = F.i < B.length && B[F.i].t <= q ? F.i : 0;
      if (q > B[min(B.length - 1, i + 8)].t) {
        let hi = B.length - 1;
        while (i < hi) {
          const m = (i + hi + 1) >> 1;
          if (B[m].t <= q) i = m;
          else hi = m - 1;
        }
      }
      while (i + 1 < B.length && B[i + 1].t <= q) i++;
      F.i = i;
      const b = B[i],
        a = max(0, q - b.t);
      if (a < b.dt) {
        const e = a / b.dt,
          k = min(0.35, 0.25 / b.dt), // a soft start and stop of the turn
          f =
            e < k
              ? (e * e) / (2 * k * (1 - k))
              : e > 1 - k
                ? 1 - (1 - e) ** 2 / (2 * k * (1 - k))
                : (e - k / 2) / (1 - k);
        return { x: b.p[0], y: b.p[1], az: (b.w + b.d * f + 360) % 360, i, wendet: true, s: 0 };
      }
      const e = min(b.ds, a - b.dt),
        r = ANLAUF,
        s = !b.ds
          ? 0
          : e < r
            ? (b.v * e * e) / (2 * r)
            : e > b.ds - r
              ? b.s - (b.v * (b.ds - e) ** 2) / (2 * r)
              : b.v * (e - r / 2),
        f = b.ds ? max(0, min(1, s / b.s)) : 0;
      return { x: b.p[0] + (b.q[0] - b.p[0]) * f, y: b.p[1] + (b.q[1] - b.p[1]) * f, az: (b.w + b.d + 360) % 360, i, wendet: false, s }; // prettier-ignore
    };
    return F;
  }

  // ---------------- a day's work ----------------
  // o: { R, G, tor, art: 'frei' | 'draht', w: heading of the lanes, zufall }
  function* tagwerk(o) {
    const { R, G, tor } = o;
    if (!G.z.length) return null;
    const L =
      o.art === 'frei' ? yield* bahnen(R, G, o.w, tor) : yield* wirr(R, G, tor, o.zufall, min(1400, G.m2 * 3.2));
    yield;
    const F = fahrt(
      L.map(l => ({ p: l.p, mow: l.mow })),
      tor,
      o.az || 0
    );
    yield;
    const wann = new Float32Array(R.s.length).fill(NaN); // the second at which a cell is done
    for (const b of F.B) {
      const m = b.l.mow;
      if (!m) continue;
      const u = [(b.q[0] - b.p[0]) / b.s, (b.q[1] - b.p[1]) / b.s];
      for (const k of m.z) {
        const [x, y] = ort(R, k),
          s = max(0, min(b.s, (x - b.p[0]) * u[0] + (y - b.p[1]) * u[1])),
          t = b.t + b.dt + ANLAUF / 2 + s / b.v;
        if (!(wann[k] <= t)) wann[k] = t;
      }
    }
    yield;
    // (what no lane met is done last)
    for (const k of G.z) if (!(wann[k] >= 0)) wann[k] = F.T;
    const reihe = Int32Array.from(G.z).sort((a, b) => wann[a] - wann[b]);
    return { F, wann, reihe, w: o.w, art: o.art, m: L.reduce((s, l) => s + (l.mow ? 1 : 0), 0) };
  }
  const fertig = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };

  // ---------------- the mower ----------------
  // o: { x, y, az } its axle at the station and the way it looks when it drives OUT (it stands nose first, so it looks the other way)
  const neu = o => ({
    x0: o.x,
    y0: o.y,
    az0: o.az,
    x: o.x,
    y: o.y,
    az: (o.az + 180) % 360,
    tut: 'laden',
    t: 0, // seconds of the day's work that are done
    F: null,
    tau: 0,
    P: null,
    weg: 0,
    links: 0,
    rechts: 0,
    wartet: 0,
    wendet: false,
  });
  const tor = Z => [Z.x0 + sin(Z.az0 * D) * VOR, Z.y0 + cos(Z.az0 * D) * VOR];
  const setzen = (Z, q) => {
    // the wheels roll as the ground passes under them
    const f = [sin(Z.az * D), cos(Z.az * D)],
      s = (q.x - Z.x) * f[0] + (q.y - Z.y) * f[1],
      d = dreh(Z.az, q.az) * D;
    Z.weg += hypot(q.x - Z.x, q.y - Z.y);
    Z.links += s + d * 0.171;
    Z.rechts += s - d * 0.171;
    Z.x = q.x;
    Z.y = q.y;
    Z.az = q.az;
    Z.wendet = q.wendet;
  };
  // X: { an: may it work now, halt: somebody is in its way, R, G }
  function schritt(Z, dt, X) {
    if (X.halt && Z.tut !== 'laden') {
      Z.wartet += dt;
      return Z;
    }
    Z.wartet = 0;
    if (Z.tut === 'laden') {
      if (X.an && Z.P && Z.t < Z.P.F.T - 1) {
        const T = tor(Z),
          q = Z.P.F.wo(Z.t);
        Z.F = fahrt(
          [{ p: T, rueck: true }, ...weg(X.R, X.G, T, [q.x, q.y]).map(p => ({ p })), { w: q.az }],
          [Z.x, Z.y],
          Z.az
        );
        Z.tau = 0;
        Z.tut = 'hinaus';
      }
      return Z;
    }
    if (Z.tut === 'maehen') {
      if (!X.an || !Z.P || Z.t >= Z.P.F.T) {
        const T = tor(Z);
        Z.F = fahrt(
          [...weg(X.R, X.G, [Z.x, Z.y], T).map(p => ({ p })), { p: [Z.x0, Z.y0], sacht: true }],
          [Z.x, Z.y],
          Z.az
        );
        Z.tau = 0;
        Z.tut = 'heim';
        return Z;
      }
      Z.t = min(Z.P.F.T, Z.t + dt);
      setzen(Z, Z.P.F.wo(Z.t));
      return Z;
    }
    Z.tau = min(Z.F.T, Z.tau + dt);
    setzen(Z, Z.F.wo(Z.tau));
    if (Z.tau >= Z.F.T) {
      Z.tut = Z.tut === 'hinaus' ? 'maehen' : 'laden';
      Z.F = null;
    }
    return Z;
  }
  // nobody looks: it is where the clock says it should be (t: seconds of its work, or null: at home)
  function versetzen(Z, t) {
    Z.F = null;
    Z.wartet = 0;
    if (t === null || !Z.P) {
      Object.assign(Z, { x: Z.x0, y: Z.y0, az: (Z.az0 + 180) % 360, tut: 'laden', wendet: false });
      return Z;
    }
    Z.t = max(0, min(Z.P.F.T, t));
    const q = Z.P.F.wo(Z.t);
    Object.assign(Z, { x: q.x, y: q.y, az: q.az, tut: 'maehen', wendet: q.wendet });
    return Z;
  }
  return { BAHN, STREIF, V, W, VOR, raster, idx, ort, drin, abstand, sperre, kreis, aussen, frei, linie, gebiet, laengs, quer, stuecke, bahnen, wirr, weg, fahrt, tagwerk, fertig, neu, tor, schritt, versetzen, dreh, sign, round }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.ROBPLAN = ROBPLAN;
