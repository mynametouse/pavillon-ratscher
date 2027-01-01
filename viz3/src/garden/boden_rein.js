// ===================== natur-boden: what a country lawn is like, place by place – the plan of the garden's ground (BODENREIN, pure) =====================
// Falko, 22.12.2026: „Es sollte möglichst alles sehr realistisch aussehen … alles ist sehr gerade, eckig, kantig“. The lawn was one yellow-green
// carpet with a border cut by a ruler, a bare rectangle round the garage and blades of one kind. A lawn at a garden in a Thuringian valley is
// worn where one walks, long where the mower does not get (walls, posts, trunks, fences, the bank of the brook), mossy in the shade, dry on
// the open rise, dark and lush by the water. This module works that out for the garden as it stands today – buildings where they were moved
// to, the border as it was put right – and writes it into one map of four bytes per 10 cm:
//   R laub    under crowns: litter, in autumn fallen leaves          G tritt   trodden: thin and pale, bare in the middle of a way
//   B hoch    not mown: long tufts                                   A feucht  128 as usual, above: damp, shade, moss; below: dry
// garden/boden_echt.js makes the texture of it, garden/boden_glsl.js the text that reads it (the ground's shader and the blades' alike).
// Pure: no DOM, no three – viz3/test/unit/natur_boden.test.mjs.
export const BODENREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    ss = (a, b, x) => {
      const u = clamp((x - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    };
  // own random numbers: a table of 256 × 256 (the page's shared sequence must not move)
  const TAB = (() => {
    const t = new Float32Array(65536);
    let s = 20261222;
    for (let i = 0; i < t.length; i++) t[i] = (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    return t;
  })();
  // smooth value noise 0 … 1, one cell per unit
  function rausch(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = i & 255,
      b = (i + 1) & 255,
      c = (j & 255) << 8,
      d = ((j + 1) & 255) << 8;
    return (TAB[c + a] * (1 - u) + TAB[c + b] * u) * (1 - v) + (TAB[d + a] * (1 - u) + TAB[d + b] * u) * v;
  }
  // the axes of a rectangle { c, az, hx, hy } (core/geo.js: hx along az, hy to its left)
  const achsen = r => {
    const a = (r.az * Math.PI) / 180;
    return [Math.sin(a), Math.cos(a), -Math.cos(a), Math.sin(a)];
  };
  // metres from the outline of a rectangle, negative inside
  function vomHaus(r, x, y) {
    const [ux, uy, vx, vy] = r.ax || (r.ax = achsen(r)),
      dx = x - r.c[0],
      dy = y - r.c[1],
      p = Math.abs(dx * ux + dy * uy) - r.hx,
      q = Math.abs(dx * vx + dy * vy) - r.hy;
    return p > 0 && q > 0 ? Math.hypot(p, q) : Math.max(p, q);
  }
  const zurStrecke = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax,
      dy = by - ay,
      l = dx * dx + dy * dy,
      t = l > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1) : 0;
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  };
  // a point just outside a door: from the door away from its building until `luft` metres lie between them
  function vorTuer(r, x, y, luft = 0.6) {
    const [ux, uy, vx, vy] = achsen(r),
      dx = x - r.c[0],
      dy = y - r.c[1],
      p = dx * ux + dy * uy,
      q = dx * vx + dy * vy,
      quer = r.hx - Math.abs(p) < r.hy - Math.abs(q),
      an = (v, h) => clamp(v, -Math.max(0, h - 0.3), Math.max(0, h - 0.3)),
      p1 = quer ? (p < 0 ? -1 : 1) * (r.hx + luft) : an(p, r.hx),
      q1 = quer ? an(q, r.hy) : (q < 0 ? -1 : 1) * (r.hy + luft);
    return [r.c[0] + p1 * ux + q1 * vx, r.c[1] + p1 * uy + q1 * vy];
  }
  // ---------- where one walks ----------
  // Nobody walks a straight line over a meadow and nobody opens a second track beside the first: the ways are looked for on a grid, round
  // the buildings, over ground that is a little harder to walk here and there, and a way that is there already is easier than the grass.
  // o: { kasten: [x0, y0, x1, y1], frei(x, y): metres to the next thing in the way (negative: in it), leicht(x, y): 1 on grass, less on a made path, q } → { weg(a, b) → [[x, y] …] | null }
  function gaenge(o) {
    const L = gaengeLauf(o);
    let r = L.next();
    while (!r.done) r = L.next();
    return r.value;
  }
  // (v26-fluss: … a few rows at a time)
  function* gaengeLauf(o) {
    const q = o.q || 0.6,
      [x0, y0, x1, y1] = o.kasten,
      nx = Math.max(2, Math.ceil((x1 - x0) / q)),
      ny = Math.max(2, Math.ceil((y1 - y0) / q)),
      n = nx * ny,
      K = new Float32Array(n);
    for (let j = 0; j < ny; j++) {
      if (j % 12 === 11) yield;
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * q,
          y = y0 + (j + 0.5) * q,
          d = o.frei(x, y);
        K[j * nx + i] =
          d < 0.3
            ? 1e6
            : (0.75 + 0.9 * rausch(x * 0.23 + 40, y * 0.23)) *
              (1 + 1.6 * (1 - ss(0.3, 1.3, d))) *
              (o.leicht ? o.leicht(x, y) : 1);
      }
    }
    const zelle = p =>
      clamp(Math.floor((p[1] - y0) / q), 0, ny - 1) * nx + clamp(Math.floor((p[0] - x0) / q), 0, nx - 1);
    const D = new Float32Array(n),
      V = new Int32Array(n);
    // where the wanted place itself is taken (something stands before the door): the nearest free one within 3 m
    const platz = p => {
      const z = zelle(p);
      if (K[z] < 1e5) return p;
      let g = null,
        gd = 3;
      for (let k = 0; k < n; k++) {
        if (K[k] >= 1e5) continue;
        const x = x0 + ((k % nx) + 0.5) * q,
          y = y0 + (((k / nx) | 0) + 0.5) * q,
          d = Math.hypot(x - p[0], y - p[1]);
        if (d < gd) {
          gd = d;
          g = [x, y];
        }
      }
      return g || p;
    };
    function weg(a0, b0) {
      const a = platz(a0),
        b = platz(b0),
        s = zelle(a),
        e = zelle(b);
      D.fill(Infinity);
      V.fill(-1);
      const H = [[0, s]]; // a binary heap [cost, cell]
      D[s] = 0;
      const rein = z => {
        let i = H.push(z) - 1;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (H[p][0] <= H[i][0]) break;
          [H[p], H[i]] = [H[i], H[p]];
          i = p;
        }
      };
      const raus = () => {
        const z = H[0],
          l = H.pop();
        if (H.length) {
          H[0] = l;
          for (let i = 0; ;) {
            const c = 2 * i + 1;
            if (c >= H.length) break;
            const m = c + 1 < H.length && H[c + 1][0] < H[c][0] ? c + 1 : c;
            if (H[i][0] <= H[m][0]) break;
            [H[m], H[i]] = [H[i], H[m]];
            i = m;
          }
        }
        return z;
      };
      while (H.length) {
        const [d, z] = raus();
        if (z === e) break;
        if (d > D[z]) continue;
        const i = z % nx,
          j = (z / nx) | 0;
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) {
            if (!u && !v) continue;
            const I = i + u,
              J = j + v;
            if (I < 0 || J < 0 || I >= nx || J >= ny) continue;
            const w = J * nx + I,
              // (rounded as D keeps it: a sum a hair below its own rounded value would be „better“ for ever)
              c = Math.fround(d + (u && v ? 1.414 : 1) * 0.5 * (K[z] + K[w]));
            if (c < D[w]) {
              D[w] = c;
              V[w] = z;
              rein([c, w]);
            }
          }
      }
      if (!(D[e] < 5e5)) return null;
      const L = [];
      for (let z = e; z >= 0; z = V[z]) {
        L.push([x0 + ((z % nx) + 0.5) * q, y0 + (((z / nx) | 0) + 0.5) * q]);
        K[z] = Math.min(K[z], 0.42); // trodden from now on
      }
      L.reverse();
      L[0] = a.slice(0, 2);
      L[L.length - 1] = b.slice(0, 2);
      return glatt(L);
    }
    return { weg };
  }
  // the corners of a line of cells worn round; its ends stay
  function glatt(L, mal = 6) {
    let A = L;
    for (let k = 0; k < mal; k++)
      A = A.map((p, i) =>
        i && i < A.length - 1
          ? [0.25 * A[i - 1][0] + 0.5 * p[0] + 0.25 * A[i + 1][0], 0.25 * A[i - 1][1] + 0.5 * p[1] + 0.25 * A[i + 1][1]]
          : p
      );
    return A;
  }
  // the texels inside an outline (whatever crosses itself: as one draws it), row by row: f(from, to) with the numbers of the texels
  function fuelle(P, n, x0, y0, m, f) {
    const Y = P.map(p => (p[1] - y0) * m - 0.5),
      j0 = Math.max(1, Math.ceil(Math.min(...Y))),
      j1 = Math.min(n - 2, Math.floor(Math.max(...Y)));
    for (let j = j0; j <= j1; j++) {
      const X = [];
      for (let i = 0, h = P.length - 1; i < P.length; h = i++)
        if (Y[i] > j !== Y[h] > j)
          X.push((P[h][0] + ((j - Y[h]) / (Y[i] - Y[h])) * (P[i][0] - P[h][0]) - x0) * m - 0.5);
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) {
        const a = Math.max(1, Math.ceil(X[i])),
          b = Math.min(n - 2, Math.floor(X[i + 1]));
        if (b >= a) f(j * n + a, j * n + b + 1);
      }
    }
  }
  // ---------- the map ----------
  // o: { n, kasten: { x0, y0, s } (a square of s metres, n × n texels, row 0 in the south), garten: [[x, y] …], haeuser: [{ c, az, hx, hy,
  //   offen, blank }] (offen: a roof on posts; blank: ground kept bare, no wall), gaenge: [{ L: [[x, y] …], k }] (k how much used), tueren: [[x, y] …], reifen: [[[x, y] …] …],
  //   baeume: [[x, y, r, h] …], zaeune: [[[x, y] …] …], pfosten: [[x, y] …], bach(x, y): metres to the edge of the bank (0 in the bed),
  //   wuchs: [{ P: [[x, y] …], hoch, trocken }] (meadows and what is mown, in the order it was laid; 0–1) }
  // → Uint8Array(4 n²)
  // stufen(o): the same in steps (a generator, its value is the map) – for the page, a step per frame
  function* stufen(o) {
    const n = o.n,
      { x0, y0, s } = o.kasten,
      m = n / s,
      A = new Uint8Array(4 * n * n),
      F = new Float32Array(n * n); // damp (+) and dry (−)
    // calls f(k, x, y) for the texels of a box
    const flaeche = (xa, ya, xb, yb, f) => {
      const i0 = Math.max(1, Math.floor((xa - x0) * m)),
        i1 = Math.min(n - 2, Math.ceil((xb - x0) * m)),
        j0 = Math.max(1, Math.floor((ya - y0) * m)),
        j1 = Math.min(n - 2, Math.ceil((yb - y0) * m));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) f(j * n + i, x0 + (i + 0.5) / m, y0 + (j + 0.5) / m);
    };
    const mehr = (k, c, v) => {
      const b = (v * 255) | 0;
      if (b > A[4 * k + c]) A[4 * k + c] = b > 255 ? 255 : b;
    };
    // 1) dry and damp: places of 3–12 m, the brook's bank, drier away from it – worked out every 8th texel, between them in straight steps
    {
      const g = 8,
        w = Math.ceil(n / g) + 1,
        G = new Float32Array(w * w),
        W = new Float32Array(w * w); // metres to the bank
      for (let j = 0; j < w; j++)
        for (let i = 0; i < w; i++) {
          const x = x0 + (i * g) / m,
            y = y0 + (j * g) / m,
            d = o.bach ? o.bach(x, y) : 1e3;
          W[j * w + i] = Math.min(d, 9);
          G[j * w + i] =
            1.1 * (0.6 * rausch(x * 0.13, y * 0.13 + 9) + 0.4 * rausch(x * 0.42 + 5, y * 0.42) - 0.52) +
            0.75 * (1 - ss(0, 5.5, d)) -
            0.2 * ss(9, 34, d);
        }
      for (let j = 0; j < n; j++) {
        if (j % 96 === 95) yield;
        const v = (j % g) / g,
          b = ((j / g) | 0) * w;
        for (let i = 0; i < n; i++) {
          const u = (i % g) / g,
            a = b + ((i / g) | 0);
          F[j * n + i] = (G[a] * (1 - u) + G[a + 1] * u) * (1 - v) + (G[a + w] * (1 - u) + G[a + w + 1] * u) * v;
          // 3) along the brook the grass stands long towards the water
          const d = (W[a] * (1 - u) + W[a + 1] * u) * (1 - v) + (W[a + w] * (1 - u) + W[a + w + 1] * u) * v;
          if (d < 2.6) {
            const x = x0 + (i + 0.5) / m,
              y = y0 + (j + 0.5) / m;
            mehr(j * n + i, 2, 0.95 * (1 - ss(0.1, 1.5 + 1.0 * rausch(x * 0.7, y * 0.7 + 2), d)));
          }
        }
      }
    }
    yield;
    // 2) under the crowns: litter, shade and moss; round the trunk the mower keeps away
    for (const t of o.baeume || []) {
      const r = t[2] > 0 ? t[2] : 2.5,
        R = r * 1.25;
      flaeche(t[0] - R, t[1] - R, t[0] + R, t[1] + R, (k, x, y) => {
        const d = Math.hypot(x - t[0], y - t[1]) * (0.8 + 0.4 * rausch(x * 0.55 + 3, y * 0.55)),
          c = 1 - ss(0.25 * r, 1.12 * r, d);
        mehr(k, 0, 0.95 * c);
        F[k] += 0.55 * c;
        if (d < 1.1) mehr(k, 2, (0.95 - 0.35 * rausch(x * 2.1, y * 2.1)) * (1 - ss(0.35, 0.95, d)));
      });
      yield; // (v26-fluss: tree by tree, fence by fence – boden_echt.js takes as many of them a picture as fit)
    }
    // 4) along fences and the border: a ragged strip nobody mows
    const strich = function* (P, breit, k0, zu) {
      for (let i = 0; i + (zu ? 0 : 1) < P.length; i++) {
        const [ax, ay] = P[i],
          [bx, by] = P[(i + 1) % P.length],
          w = breit + 0.5;
        flaeche(Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w, (k, x, y) => {
          const d = zurStrecke(x, y, ax, ay, bx, by);
          if (d > w) return;
          const b = breit * (0.35 + 1.1 * rausch(x * 0.8 + 17, y * 0.8));
          mehr(k, 2, k0 * (0.6 + 0.4 * rausch(x * 1.9, y * 1.9 + 4)) * (1 - ss(0.45 * b, b + 0.12, d)));
        });
        yield;
      }
    };
    for (const Z of o.zaeune || []) yield* strich(Z, 0.45, 0.85, false);
    if (o.garten && o.garten.length > 2) yield* strich(o.garten, 0.75, 0.8, true);
    yield;
    // 5) round the buildings: tufts along the wall, moss on the side the sun does not reach, thin and pale under an open roof
    for (const r of o.haeuser || []) {
      yield;
      const R = Math.hypot(r.hx, r.hy) + 1.8;
      if (r.blank) {
        // ground its owner keeps bare: worn, soft at its edge
        flaeche(r.c[0] - R, r.c[1] - R, r.c[0] + R, r.c[1] + R, (k, x, y) => {
          // (a rectangle is only what its owner says – feet wear an oval, ragged)
          const [ux, uy, vx, vy] = achsen(r),
            u = ((x - r.c[0]) * ux + (y - r.c[1]) * uy) / (r.hx + 0.25),
            v = ((x - r.c[0]) * vx + (y - r.c[1]) * vy) / (r.hy + 0.25),
            d = Math.pow(Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6, 1 / 2.6) + 0.75 * (rausch(x * 1.3, y * 1.3) - 0.5);
          if (d < 1.2) mehr(k, 1, 0.82 * (1 - ss(0.45, 1.2, d)));
        });
        continue;
      }
      flaeche(r.c[0] - R, r.c[1] - R, r.c[0] + R, r.c[1] + R, (k, x, y) => {
        const d = vomHaus(r, x, y);
        if (d > 1.7) return;
        if (r.offen && d < 0.2) {
          mehr(k, 1, 0.5 * (1 - ss(-0.9, 0.2, d + 0.5 * (rausch(x * 1.1, y * 1.1) - 0.5))));
          F[k] -= 0.25;
          return;
        }
        if (!r.offen) {
          const b = 0.2 + 0.5 * rausch(x * 0.9 + 31, y * 0.9);
          mehr(k, 2, (0.55 + 0.45 * rausch(x * 2.3, y * 2.3 + 8)) * (1 - ss(0.4 * b, b + 0.1, d)));
        }
        const nord = clamp((y - r.c[1]) / Math.max(0.5, Math.hypot(x - r.c[0], y - r.c[1])), -1, 1);
        if (nord > 0) F[k] += 0.55 * nord * (1 - ss(0.2, 1.7, d));
      });
    }
    for (const p of o.pfosten || [])
      flaeche(p[0] - 0.4, p[1] - 0.4, p[0] + 0.4, p[1] + 0.4, (k, x, y) => {
        mehr(k, 2, 0.8 * (1 - ss(0.12, 0.34, Math.hypot(x - p[0], y - p[1]) * (0.7 + 0.6 * rausch(x * 3, y * 3)))));
      });
    yield;
    // 5b) what was sown there and what is mown (planer): a meadow stands tall, and its grasses go to straw while the lawn beside it stays green – thicker in one place, thinner in the
    // other. What was laid last counts: a way mown through it is lawn again, its edge as sharp as the mower leaves it
    if ((o.wuchs || []).some(q => q.hoch || q.trocken)) {
      const W = new Uint16Array(n * n);
      for (let w = 0; w < o.wuchs.length; w++) {
        fuelle(o.wuchs[w].P, n, x0, y0, m, (a, b) => W.fill(w + 1, a, b));
        yield;
      }
      for (let j = 1; j < n - 1; j++) {
        if (j % 16 === 15) yield;
        for (let i = 1; i < n - 1; i++) {
          const k = j * n + i,
            q = o.wuchs[W[k] - 1];
          if (!q || !(q.hoch || q.trocken)) continue;
          const x = x0 + (i + 0.5) / m,
            y = y0 + (j + 0.5) / m,
            v = 0.6 * rausch(x * 0.17 + 40, y * 0.17) + 0.4 * rausch(x * 0.8, y * 0.8 + 21);
          mehr(k, 2, q.hoch * (0.45 + 1.1 * v));
          F[k] -= q.trocken * (0.55 + 0.9 * v);
        }
      }
    }
    yield;
    // 6) trodden: ways that swing, wider and narrower, here worn to the ground and there hardly to be seen; nothing long stands in them
    const tritt = (k, v) => {
      mehr(k, 1, v);
      const h = 4 * k + 2,
        l = 255 * (1 - 1.25 * v);
      if (A[h] > l) A[h] = l < 0 ? 0 : l;
    };
    for (const g of o.gaenge || []) {
      let s0 = 0;
      for (let i = 0; i + 1 < g.L.length; i++) {
        const [ax, ay] = g.L[i],
          [bx, by] = g.L[i + 1];
        const st = g.k * (0.45 + 0.75 * rausch(s0 * 0.19 + 60 * g.k, 7.5));
        s0 += Math.hypot(bx - ax, by - ay);
        const s1 = g.k * (0.45 + 0.75 * rausch(s0 * 0.19 + 60 * g.k, 7.5));
        flaeche(
          Math.min(ax, bx) - 0.9,
          Math.min(ay, by) - 0.9,
          Math.max(ax, bx) + 0.9,
          Math.max(ay, by) + 0.9,
          (k, x, y) => {
            const d = zurStrecke(x, y, ax, ay, bx, by);
            if (d > 0.9) return;
            const b = 0.3 + 0.38 * rausch(x * 0.6 + 80, y * 0.6);
            tritt(k, 0.5 * (st + s1) * (1 - ss(0.25 * b, b + 0.22, d)));
          }
        );
        if (i % 6 === 5) yield;
      }
    }
    // … a worn place in front of every door
    for (const p of o.tueren || [])
      flaeche(p[0] - 1.5, p[1] - 1.5, p[0] + 1.5, p[1] + 1.5, (k, x, y) => {
        const d = Math.hypot(x - p[0], y - p[1]) * (0.65 + 0.75 * rausch(x * 0.9 + 12, y * 0.9));
        if (d < 1.2) tritt(k, 0.92 * (1 - ss(0.3, 1.15, d)));
      });
    // 7) the wheels: two narrow marks, broken, fading out on the way in
    for (const L of o.reifen || [])
      for (let i = 0; i + 1 < L.length; i++) {
        const [ax, ay] = L[i],
          [bx, by] = L[i + 1],
          aus = 1 - i / L.length;
        flaeche(
          Math.min(ax, bx) - 0.4,
          Math.min(ay, by) - 0.4,
          Math.max(ax, bx) + 0.4,
          Math.max(ay, by) + 0.4,
          (k, x, y) => {
            const d = zurStrecke(x, y, ax, ay, bx, by);
            if (d < 0.36) tritt(k, aus * (0.25 + 0.75 * rausch(x * 0.7, y * 0.7 + 50)) * (1 - ss(0.08, 0.3, d)));
          }
        );
      }
    yield;
    // no wall, no way: nothing outside; the map's rim stays as usual (what lies beyond it reads the rim)
    for (let j = 0; j < n; j++) {
      if (j % 192 === 191) yield;
      for (let i = 0; i < n; i++) {
        const k = j * n + i,
          r = i < 2 || j < 2 || i > n - 3 || j > n - 3;
        if (r) A[4 * k] = A[4 * k + 1] = A[4 * k + 2] = 0;
        A[4 * k + 3] = r ? 128 : clamp(Math.round(128 + 127 * F[k]), 0, 255);
      }
    }
    return A;
  }
  function karte(o) {
    const G = stufen(o);
    for (;;) {
      const r = G.next();
      if (r.done) return r.value;
    }
  }
  // two lines beside a way, half a track apart (the wheels of a car that drives in along it), for the first `lang` metres
  function reifen(L, lang = 9, halb = 0.72) {
    const l = [],
      r = [];
    let s = 0;
    for (let i = 0; i + 1 < L.length && s < lang; i++) {
      const dx = L[i + 1][0] - L[i][0],
        dy = L[i + 1][1] - L[i][1],
        d = Math.hypot(dx, dy) || 1;
      l.push([L[i][0] - (dy / d) * halb, L[i][1] + (dx / d) * halb]);
      r.push([L[i][0] + (dy / d) * halb, L[i][1] - (dx / d) * halb]);
      s += d;
    }
    return [glatt(l, 8), glatt(r, 8)];
  }
  return { karte, stufen, gaenge, gaengeLauf, glatt, reifen, vorTuer, vomHaus, zurStrecke, rausch };
})();
