// ===================== planer: a thing of a picture as a body (IDFORM, pure) =====================
// Somebody taps the lantern in a picture; the small model cuts it out (id_auge.js tipp). Here the cut-out becomes a body that can stand in a garden, with the picture on it, on this
// device and without any service. A single picture shows one side only, so there are three honest ways, and the thing itself says which one suits it:
//   'rund'   a pot, a bowl, a lantern, a clipped ball: its outline turned about its axis, the picture round it
//   'flach'  a trellis, a panel, a gate, a sign: the outline with a thickness, holes stay holes
//   'figur'  an animal, a statue: rounded from its outline towards the middle, the back in the same colours without the face
// What such a body cannot be: a chair or a table with legs one looks through. For those the catalogue has real models (id_werk.js einzeln).
//   IDFORM.schneide({ b, h, m }, [x, y], bildB, bildH)    the mask of the whole picture (bytes), the point tapped (0 … 1) or several, the picture's size
//                                                        → { x0, y0, x1, y1 (0 … 1), b, h, a: alpha b × h } the piece under the point, or null: too small; no point: all that is in it
//   IDFORM.art(M, concept)                               → 'rund' | 'flach' | 'figur'
//   IDFORM.kontur(M)                                     → { achse, oben, unten, ellipse, radien } of a turned body
//   IDFORM.bild(M, px, art)                              → { b, h, px }: the picture for it (its colours run on past the edge; on the right half the back)        IDFORM.farbe(M, px) → '8899aa'
//   IDFORM.netz(M, art, hoehe, fuellt)                    → { pos, uv, idx, mass: [w, h, d] } in metres; three's axes, its front to −z (the front of every thing, gg/gg_dinge.js)
//                                                        naht: pairs of points where front and back meet      fuellt: a turned body is hollow at its top, .spiegel: { r, y } what it is filled with
//   IDFORM.hoehe(concept)                                how tall such a thing usually is
//   IDFORM.kurz({ art, mass, radien, farbe, nr }) → 'eigen-…'       IDFORM.lies(id) → the same back       IDFORM.anders(id, [w, h, d]) → the same thing in another size
//       The name of such a thing says its size, its outline in twelve steps and one colour: enough for a plain stand-in on another device. The picture never travels.
export const IDFORM = (() => {
  const { abs, max, min, round, floor, ceil, sqrt, sin, cos, PI, hypot } = Math;
  // ---------------- the piece under the point ----------------
  function schneide({ b, h, m }, punkte, bB, bH, kante = 300, teile = 0) {
    const an = i => m[i] >= 128,
      start = ([px, py]) => {
        let s = -1,
          best = 1e9;
        const cx = min(b - 1, max(0, floor(px * b))),
          cy = min(h - 1, max(0, floor(py * h)));
        for (let r = 0; r <= 14 && s < 0; r++)
          for (let y = max(0, cy - r); y <= min(h - 1, cy + r); y++)
            for (let x = max(0, cx - r); x <= min(b - 1, cx + r); x++) {
              const d = hypot(x - cx, y - cy);
              if (an(y * b + x) && d < best) [best, s] = [d, y * b + x];
            }
        return s;
      },
      // (several points: a thing of several parts, the bowl and its foot)
      S = punkte ? (Array.isArray(punkte[0]) ? punkte : [punkte]).map(start).filter(i => i >= 0) : Array.from(m.keys()).filter(an); // prettier-ignore
    if (!S.length) return null;
    const T = new Uint8Array(b * h),
      // all that hangs together with these
      flute = (Q, zahl) => {
        const L = [];
        for (const i of Q) T[i] = zahl;
        while (Q.length) {
          const i = Q.pop(),
            x = i % b,
            y = (i / b) | 0;
          L.push(i);
          for (const [u, v] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            // prettier-ignore
            const X = x + u,
              Y = y + v,
              j = Y * b + X;
            if (X >= 0 && Y >= 0 && X < b && Y < h && !T[j] && an(j)) ((T[j] = zahl), Q.push(j));
          }
        }
        return L;
      };
    let da = flute([...new Set(S)], 1);
    // (a house behind the trunk of a tree is two pieces; crumbs beside it are none)
    if (teile)
      for (let i = 0, ab = teile * da.length; i < T.length; i++)
        if (!T[i] && an(i)) {
          const L = flute([i], 2);
          if (L.length < ab) continue;
          for (const j of L) T[j] = 1;
          da = da.concat(L);
        }
    const n = da.length;
    let x0 = b,
      x1 = 0,
      y0 = h,
      y1 = 0;
    for (const i of da) {
      const x = i % b,
        y = (i / b) | 0;
      x0 = min(x0, x);
      x1 = max(x1, x);
      y0 = min(y0, y);
      y1 = max(y1, y);
    }
    const w = ((x1 - x0 + 1) / b) * bB,
      g = ((y1 - y0 + 1) / h) * bH;
    if (n < 60 || w < 16 || g < 16) return null;
    const k = min(2, kante / max(w, g)),
      B = max(8, round(w * k)),
      H = max(8, round(g * k)),
      a = new Uint8Array(B * H),
      nah = (x, y) => {
        // (its own piece, one step beyond its edge: the soft border comes along, a neighbour does not)
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (x + u >= 0 && y + v >= 0 && x + u < b && y + v < h && T[(y + v) * b + x + u] === 1) return true; // prettier-ignore
        return false;
      },
      wert = (x, y) => (x < 0 || y < 0 || x >= b || y >= h || !nah(x, y) ? 0 : m[y * b + x]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < B; x++) {
        const fx = x0 + ((x + 0.5) / B) * (x1 - x0 + 1) - 0.5,
          fy = y0 + ((y + 0.5) / H) * (y1 - y0 + 1) - 0.5,
          X = floor(fx),
          Y = floor(fy),
          u = fx - X,
          v = fy - Y;
        a[y * B + x] = wert(X, Y) * (1 - u) * (1 - v) + wert(X + 1, Y) * u * (1 - v) + wert(X, Y + 1) * (1 - u) * v + wert(X + 1, Y + 1) * u * v; // prettier-ignore
      }
    return { x0: x0 / b, y0: y0 / h, x1: (x1 + 1) / b, y1: (y1 + 1) / h, b: B, h: H, a };
  }
  // ---------------- its outline, row by row ----------------
  function zeilen({ b, h, a }) {
    const L = [];
    for (let y = 0; y < h; y++) {
      let l = -1,
        r = -1,
        n = 0;
      for (let x = 0; x < b; x++)
        if (a[y * b + x] >= 128) {
          if (l < 0) l = x;
          r = x;
          n++;
        }
      L.push(n ? { l, r: r + 1, w: r + 1 - l, n } : { l: 0, r: 0, w: 0, n: 0 });
    }
    return L;
  }
  function gleich(M) {
    // the axis, how far the rows stray from it, how full they are
    const Z = zeilen(M).filter(z => z.n),
      W = Z.reduce((s, z) => s + z.w, 0) || 1,
      P = Z.map(z => [(z.l + z.r) / 2, z.w]).sort((p, q) => p[0] - q[0]);
    let s = 0,
      achse = M.b / 2;
    for (const [c, w] of P) if ((s += w) >= W / 2) { achse = c; break; } // prettier-ignore
    return {
      achse,
      schief:
        Z.reduce((t, z) => t + abs((z.l + z.r) / 2 - achse) * z.w, 0) / Z.reduce((t, z) => t + (z.w * z.w) / 2, 1),
      voll: Z.reduce((t, z) => t + z.n, 0) / W,
    };
  }
  const RUND = new Set('kuebel feuerschale laterne kerze leuchtkugel fass brunnen vogelbad schirm buchs wegleuchte miniteich grill kuerbis ampel olive zitrus kiefer ahorn huehner fackel ding feuerstelle'.split(' ')), // prettier-ignore
    FLACH = new Set('sichtschutz gartentor rankgitter holzzaun flechtzaun wimpel windspiel rosenbogen kino spielturm holzlager insektenhotel wein efeu clematis'.split(' ')), // prettier-ignore
    FIGUR = new Set('skulptur zwerg tier findling mensch upcycling'.split(' '));
  // (a bowl seen from above has a dark hole in its middle, and is round all the same)
  const SCHALE = new Set('kuebel feuerschale fass brunnen vogelbad miniteich ampel'.split(' '));
  function art(M, c = '') {
    const g = gleich(M),
      rund = g.schief < 0.1 && g.voll > 0.93;
    if (SCHALE.has(c) && g.schief < 0.16 && g.voll > 0.6) return 'rund';
    if (FLACH.has(c) || g.voll < 0.72) return 'flach';
    if (FIGUR.has(c)) return 'figur';
    if (RUND.has(c)) return g.schief < 0.2 && g.voll > 0.93 ? 'rund' : 'figur';
    return rund ? 'rund' : 'figur';
  }
  // ---------------- the outline of a turned body ----------------
  // A pot photographed a little from above ends in an ellipse: half of it is the far rim, not a dome. Where the outline is at its widest right at its end, that part is cut off
  // and becomes the picture on the lid.
  function kontur(M, n = 40) {
    const g = gleich(M),
      Z = zeilen(M).map(z => z.w),
      H = M.h;
    // (a stray hair at the edge does not count)
    const w = Z.map((_, y) => [-1, 0, 1].map(d => Z[min(H - 1, max(0, y + d))]).sort((p, q) => p - q)[1]);
    const W = max(...w),
      ende = um => {
        const at = i => (um ? w[H - 1 - i] : w[i]),
          F = ceil(H * 0.3);
        let m = 0;
        for (let i = 0; i < F; i++) m = max(m, at(i));
        let e = 0;
        while (e < F && at(e) < m * 0.985) e++;
        // (it grows on beyond that: a ball, a crown; or the end is a point)
        let d = 0;
        for (let i = F; i < min(H, F * 2); i++) d = max(d, at(i));
        return e < F * 0.8 && d < m * 1.12 && e < m * 0.42 && m > W * 0.3 ? e : 0;
      };
    const oben = ende(false),
      unten = ende(true),
      y0 = oben,
      y1 = H - unten,
      R = [];
    for (let i = 0; i <= n; i++) {
      const y = y0 + ((y1 - 1 - y0) * i) / n,
        q = [-1.5, -0.75, 0, 0.75, 1.5].map(d => w[min(H - 1, max(0, round(y + (d * (y1 - y0)) / n)))]).sort((p, r) => p - r); // prettier-ignore
      R.push((i === 0 || i === n ? w[min(H - 1, max(0, round(y)))] : q[2]) / 2);
    }
    return { achse: g.achse, oben: y0, unten: y1, ellipse: oben, fuss: unten, radien: R };
  }
  // ---------------- the picture on it ----------------
  // what is transparent takes the colour of what is next to it: no sky at the rim of the pot (coarser and coarser copies are laid under the finer ones)
  function weiter(px, a, b, h) {
    let L = [{ b, h, p: new Float32Array(b * h * 4) }];
    for (let i = 0; i < b * h; i++) {
      // (the outermost pixels already hold half of the background)
      const v = max(0, (a[i] / 255 - 0.75) * 4);
      for (let k = 0; k < 3; k++) L[0].p[i * 4 + k] = px[i * 4 + k] * v;
      L[0].p[i * 4 + 3] = v;
    }
    while (L[L.length - 1].b > 1 || L[L.length - 1].h > 1) {
      const o = L[L.length - 1],
        B = max(1, ceil(o.b / 2)),
        H = max(1, ceil(o.h / 2)),
        p = new Float32Array(B * H * 4);
      for (let y = 0; y < o.h; y++)
        for (let x = 0; x < o.b; x++)
          for (let k = 0; k < 4; k++) p[((y >> 1) * B + (x >> 1)) * 4 + k] += o.p[(y * o.b + x) * 4 + k];
      L.push({ b: B, h: H, p });
    }
    for (let i = L.length - 2; i >= 0; i--) {
      const o = L[i],
        g = L[i + 1];
      for (let y = 0; y < o.h; y++)
        for (let x = 0; x < o.b; x++) {
          const j = (y * o.b + x) * 4,
            v = min(1, o.p[j + 3]),
            q = ((y >> 1) * g.b + (x >> 1)) * 4,
            t = g.p[q + 3] || 1;
          for (let k = 0; k < 3; k++) o.p[j + k] = o.p[j + k] / (o.p[j + 3] > 1 ? o.p[j + 3] : 1) + (g.p[q + k] / t) * (1 - v); // prettier-ignore
          o.p[j + 3] = 1;
        }
    }
    return L[0].p;
  }
  // one colour for the whole piece
  function farbe({ a }, px) {
    const S = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < a.length; i++)
      if (a[i] >= 200) {
        for (let k = 0; k < 3; k++) S[k] += px[i * 4 + k];
        n++;
      }
    return S.map(v => MATT[round(v / (n || 1))].toString(16).padStart(2, '0')).join(''); // prettier-ignore
  }
  // the mean of the pixels around (two passes, running sums)
  function unscharf(F, b, h, r) {
    const Z = new Float32Array(F.length),
      A = new Float32Array(F.length),
      lauf = (von, nach, n, m, sn, sm) => {
        for (let j = 0; j < m; j++)
          for (let k = 0; k < 3; k++) {
            let s = 0;
            const at = i => von[(min(n - 1, max(0, i)) * sn + j * sm) * 4 + k];
            for (let i = -r; i <= r; i++) s += at(i);
            for (let i = 0; i < n; i++) {
              nach[(i * sn + j * sm) * 4 + k] = s / (2 * r + 1);
              s += at(i + r + 1) - at(i - r);
            }
          }
      };
    lauf(F, Z, b, h, 1, b);
    lauf(Z, A, h, b, b, 1);
    return A;
  }
  // a photograph is harder and louder than the thing itself, and shows it in its light: the curve a camera lays over everything taken back a little
  const MATT = Uint8Array.from({ length: 256 }, (_, i) => {
    const v = i / 255,
      l = (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) ** 0.76;
    return round(255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055));
  });
  function bild(M, px, form) {
    const { b, h, a } = M,
      F = weiter(px, a, b, h),
      aus = new Uint8ClampedArray(b * 2 * h * 4),
      // the back: the same colours without what makes the front a front
      G = 10,
      S = new Float32Array(G * G * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        const i = y * b + x,
          q = (min(G - 1, ((y / h) * G) | 0) * G + min(G - 1, ((x / b) * G) | 0)) * 4;
        for (let k = 0; k < 3; k++) S[q + k] += F[i * 4 + k];
        S[q + 3]++;
      }
    const K = form === 'figur' ? unscharf(F, b, h, 3) : null;
    const weich = (x, y, k) => {
      const fx = min(G - 1, max(0, (x / b) * G - 0.5)),
        fy = min(G - 1, max(0, (y / h) * G - 0.5)),
        X = floor(fx),
        Y = floor(fy),
        w = (u, v) =>
          S[(min(G - 1, v) * G + min(G - 1, u)) * 4 + k] / (S[(min(G - 1, v) * G + min(G - 1, u)) * 4 + 3] || 1);
      return (w(X, Y) * (1 - fx + X) + w(X + 1, Y) * (fx - X)) * (1 - fy + Y) + (w(X, Y + 1) * (1 - fx + X) + w(X + 1, Y + 1) * (fx - X)) * (fy - Y); // prettier-ignore
    };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        const i = y * b + x,
          l = (y * b * 2 + x) * 4,
          r = (y * b * 2 + b + x) * 4,
          al = form === 'flach' ? a[i] : 255;
        for (let k = 0; k < 3; k++) {
          aus[l + k] = F[i * 4 + k];
          // (a panel shows the same on both sides)
          aus[r + k] = form === 'figur' ? weich(x, y, k) * 0.92 + (F[i * 4 + k] - K[i * 4 + k]) * 0.8 : F[i * 4 + k];
        }
        aus[l + 3] = aus[r + 3] = al;
      }
    for (let i = 0; i < aus.length; i++) if (i % 4 < 3) aus[i] = MATT[aus[i]];
    return { b: b * 2, h, px: aus };
  }
  // ---------------- the body ----------------
  // u, v: pixels of the piece → the left half of its picture (hinten: the right half)
  const ecke = (M, u, v, hinten = 0) => [min(0.499, max(0.001, u / M.b / 2)) + (hinten ? 0.5 : 0), 1 - min(0.998, max(0.002, v / M.h))]; // prettier-ignore
  function gedreht(M, H, fuellt = '') {
    const K = kontur(M),
      N = 44,
      R = K.radien,
      n = R.length - 1,
      m = H / max(1, K.unten - K.oben), // metres per pixel
      pos = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= n; i++) {
      const y = H * (1 - i / n),
        v = K.oben + ((K.unten - 1 - K.oben) * i) / n + 0.5;
      for (let j = 0; j <= N; j++) {
        const t = -PI + (2 * PI * j) / N;
        pos.push(-R[i] * m * sin(t), y, -R[i] * m * cos(t));
        uv.push(...ecke(M, K.achse + R[i] * 0.94 * sin(t), v));
      }
    }
    const S = N + 1;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < N; j++) {
        const p = i * S + j;
        idx.push(p, p + 1, p + S, p + 1, p + S + 1, p + S);
      }
    // the lid: the ellipse the photograph shows of it, or its uppermost line; the foot is closed
    const deckel = (i, y, oben) => {
      const r = R[i],
        e = oben ? K.ellipse : 0,
        v0 = oben ? K.oben : K.unten - 1,
        o = pos.length / 3;
      pos.push(0, y - (oben && e ? min(0.012, H * 0.03) : 0), 0);
      uv.push(...ecke(M, K.achse, v0 + (e ? 0 : oben ? 2 : -2)));
      for (let j = 0; j <= N; j++) {
        const t = -PI + (2 * PI * j) / N;
        pos.push(-r * m * sin(t), y, -r * m * cos(t));
        uv.push(...ecke(M, K.achse + r * 0.9 * sin(t), v0 + (e ? e * 0.86 * cos(t) : oben ? 2 : -2)));
      }
      for (let j = 0; j < N; j++) oben ? idx.push(o, o + 2 + j, o + 1 + j) : idx.push(o, o + 1 + j, o + 2 + j);
    };
    const hohl = fuellt && R[0] * m > 0.04;
    let spiegel = null;
    if (hohl) {
      const ri = R[0] * m,
        w = min(0.05, max(0.012, ri * 0.09)), // how thick its wall is
        t = min(0.06, H * 0.12), // how far down it is filled
        o = pos.length / 3;
      for (const [q, y] of [
        [ri, H],
        [ri - w, H],
        [ri - w * 1.15, H - t],
      ])
        // prettier-ignore
        for (let j = 0; j <= N; j++) {
          const a = -PI + (2 * PI * j) / N;
          pos.push(-q * sin(a), y, -q * cos(a));
          uv.push(...ecke(M, K.achse + R[0] * 0.9 * sin(a), K.oben + 1.5 + (H - y) / m));
        }
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < N; j++) {
          const p = o + i * S + j;
          idx.push(p, p + S, p + 1, p + 1, p + S, p + S + 1);
        }
      spiegel = { r: ri - w * 1.1, y: H - t };
    } else if (R[0] * m > 0.004) deckel(0, H, true);
    if (R[n] * m > 0.004) deckel(n, 0, false);
    const d = 2 * max(...R) * m;
    return { pos, uv, idx, spiegel, mass: [d, H, d] };
  }
  function gewoelbt(M, H) {
    const N = 78,
      f = N / max(M.b, M.h),
      B = max(4, ceil(M.b * f)) + 3,
      G = max(4, ceil(M.h * f)) + 3,
      drin = new Uint8Array(B * G),
      z = new Float32Array(B * G),
      // a grid point in the picture's pixels, and how much of the thing is there
      wo = i => [((i % B) - 0.5) / f, (((i / B) | 0) - 0.5) / f],
      da = (x, y) => (x < 0 || y < 0 || x >= M.b || y >= M.h ? 0 : M.a[(y | 0) * M.b + (x | 0)]);
    for (let i = 0; i < B * G; i++) {
      const [x, y] = wo(i);
      drin[i] = da(x, y) >= 128 && i % B > 0 && i % B < B - 1 && i >= B && i < B * (G - 1) ? 1 : 0;
    }
    // a skin over the outline, blown up: ∇²z = −1. √2z of it is a circle over a bar, a flat egg over a disc: an arm is round, a belly not too fat
    for (let t = 0; t < 260; t++) {
      const w = 1.75;
      for (let y = 1; y < G - 1; y++)
        for (let x = 1; x < B - 1; x++) {
          const i = y * B + x;
          if (drin[i]) z[i] += w * ((z[i - 1] + z[i + 1] + z[i - B] + z[i + B] + 1) / 4 - z[i]);
        }
    }
    const m = H / M.h,
      pos = [],
      uv = [],
      idx = [],
      naht = [],
      nr = [new Int32Array(B * G).fill(-1), new Int32Array(B * G).fill(-1)];
    let vorn = 0,
      hint = 0;
    // (seen from the side a statue, a lantern is about two thirds as deep as wide: a wide one is blown up a little more)
    const roh = (sqrt(2 * z.reduce((p, q) => max(p, q), 0)) / f) * 1.72,
      fett = min(1.8, max(1, (0.68 * min(M.b, M.h)) / (roh || 1)));
    // a point of the grid just outside comes back onto the outline: a clean edge, front and back meet in it
    const rand = i => {
      const [x, y] = wo(i);
      let sx = 0,
        sy = 0,
        n = 0;
      for (const [u, v, g] of [
        [1, 0, 3],
        [-1, 0, 3],
        [0, 1, 3],
        [0, -1, 3],
        [1, 1, 1],
        [1, -1, 1],
        [-1, 1, 1],
        [-1, -1, 1],
      ]) {
        // prettier-ignore
        const j = i + u + v * B;
        if (!drin[j]) continue;
        let t = 1;
        for (let k = 1; k < 8; k++) if (da(x + (u * k) / 8 / f, y + (v * k) / 8 / f) >= 128) { t = k / 8; break; } // prettier-ignore
        sx += (x + (u * t) / f) * g;
        sy += (y + (v * t) / f) * g;
        n += g;
      }
      return n ? [sx / n, sy / n] : [x, y];
    };
    const punkt = (i, hinten) => {
      if (nr[hinten][i] >= 0) return nr[hinten][i];
      const [x, y] = drin[i] ? wo(i) : rand(i),
        t = drin[i] ? (sqrt(2 * z[i]) / f) * m * fett * (hinten ? 0.8 : 0.92) : 0;
      if (hinten) hint = max(hint, t);
      else vorn = max(vorn, t);
      pos.push(-(x - M.b / 2) * m, H - y * m, hinten ? t : -t);
      uv.push(...ecke(M, x, y, hinten));
      nr[hinten][i] = pos.length / 3 - 1;
      if (!drin[i] && nr[1 - hinten][i] >= 0) naht.push([nr[0][i], nr[1][i]]);
      return nr[hinten][i];
    };
    for (let y = 0; y < G - 1; y++)
      for (let x = 0; x < B - 1; x++) {
        const E = [y * B + x, y * B + x + 1, (y + 1) * B + x + 1, (y + 1) * B + x];
        if (!E.some(i => drin[i])) continue;
        const v = E.map(i => punkt(i, 0)),
          r = E.map(i => punkt(i, 1));
        idx.push(v[0], v[1], v[2], v[0], v[2], v[3]);
        idx.push(r[0], r[2], r[1], r[0], r[3], r[2]);
      }
    return { pos, uv, idx, naht, mass: [M.b * m, H, vorn + hint] };
  }
  // the outline and its holes as rings of points (marching squares on a coarse copy)
  function ringe(M, N = 150) {
    const f = min(1, N / max(M.b, M.h)),
      B = ceil(M.b * f) + 2,
      G = ceil(M.h * f) + 2,
      A = new Float32Array(B * G);
    for (let y = 1; y < G - 1; y++)
      for (let x = 1; x < B - 1; x++) A[y * B + x] = M.a[min(M.h - 1, floor((y - 0.5) / f)) * M.b + min(M.b - 1, floor((x - 0.5) / f))]; // prettier-ignore
    const S = new Map(),
      mitte = (i, j) => {
        const a = A[i],
          b = A[j],
          t = (127.5 - a) / (b - a || 1);
        return [(i % B) + ((j % B) - (i % B)) * t, ((i / B) | 0) + (((j / B) | 0) - ((i / B) | 0)) * t];
      };
    for (let y = 0; y < G - 1; y++)
      for (let x = 0; x < B - 1; x++) {
        const i = y * B + x,
          E = [i, i + 1, i + 1 + B, i + B],
          v = E.map(e => A[e] >= 127.5),
          K = [];
        for (let k = 0; k < 4; k++) if (v[k] !== v[(k + 1) % 4]) K.push([mitte(E[k], E[(k + 1) % 4]), v[k]]);
        // (leaving the inside comes first: the inside lies on one hand all the way round)
        for (let k = 0; k < K.length; k += 2) {
          const [p, q] = K[k][1] ? [K[k], K[(k + 1) % K.length]] : [K[(k + 1) % K.length], K[k]];
          const s = r => r[0].map(c => c.toFixed(3)).join();
          (S.get(s(p)) || S.set(s(p), []).get(s(p))).push({ p: p[0], q: q[0], z: s(q) });
        }
      }
    const L = [];
    for (const [k0, V] of S)
      while (V.length) {
        const R = [];
        let k = k0,
          e = V.pop();
        for (let i = 0; e && i < 9000; i++) {
          R.push(e.p);
          k = e.z;
          if (k === k0) break;
          e = (S.get(k) || []).pop();
        }
        if (R.length > 5) L.push(R.map(p => [(p[0] - 0.5) / f, (p[1] - 0.5) / f]));
      }
    return L.map(duenn).filter(R => R.length > 2);
  }
  function duenn(R, t = 0.9) {
    // what lies on a line with its neighbours goes (Douglas-Peucker, the ring cut at its two farthest points)
    const weit = (P, a, b) => {
      let d = 0,
        w = -1;
      const [x, y] = P[a],
        u = P[b][0] - x,
        v = P[b][1] - y,
        l = hypot(u, v) || 1;
      for (let i = a + 1; i < b; i++) {
        const e = abs((P[i][0] - x) * v - (P[i][1] - y) * u) / l;
        if (e > d) [d, w] = [e, i];
      }
      return d > t ? [...weit(P, a, w), ...weit(P, w, b)] : [P[a]];
    };
    let f = 0;
    for (let i = 1; i < R.length; i++) if (hypot(R[i][0] - R[0][0], R[i][1] - R[0][1]) > hypot(R[f][0] - R[0][0], R[f][1] - R[0][1])) f = i; // prettier-ignore
    const P = [...R, R[0]];
    return f ? [...weit(P, 0, f), ...weit(P, f, R.length)] : R;
  }
  function platte(M, H, dick = 0) {
    const m = H / M.h,
      W = M.b * m,
      t = (dick || min(0.045, max(0.012, W * 0.03))) / 2,
      pos = [],
      uv = [],
      idx = [];
    for (const [z, hinten] of [
      [-t, 0],
      [t, 1],
    ]) {
      // prettier-ignore
      const o = pos.length / 3;
      for (const [x, y] of [
        [0, 0],
        [M.b, 0],
        [M.b, M.h],
        [0, M.h],
      ]) {
        // prettier-ignore
        pos.push(-(x - M.b / 2) * m, H - y * m, z);
        uv.push(...ecke(M, x, y, hinten));
      }
      hinten ? idx.push(o, o + 2, o + 1, o, o + 3, o + 2) : idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    for (const R of ringe(M)) {
      const n = R.length;
      for (let i = 0; i < n; i++) {
        const p = R[i],
          q = R[(i + 1) % n],
          l = hypot(q[0] - p[0], q[1] - p[1]) || 1,
          o = pos.length / 3,
          // the colour of the edge: a little inside
          ex = (-(q[1] - p[1]) / l) * 2.2,
          ey = ((q[0] - p[0]) / l) * 2.2;
        for (const [e, z] of [
          [p, -t],
          [q, -t],
          [q, t],
          [p, t],
        ]) {
          // prettier-ignore
          pos.push(-(e[0] - M.b / 2) * m, H - e[1] * m, z);
          uv.push(...ecke(M, e[0] + ex, e[1] + ey));
        }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    return { pos, uv, idx, mass: [W, H, 2 * t] };
  }
  function netz(M, form, H, fuellt = '') {
    const N = form === 'rund' ? gedreht(M, H, fuellt) : form === 'figur' ? gewoelbt(M, H) : platte(M, H);
    // (written down as one sees them in the picture, whose right is the body's left: turned round for the outside)
    for (let i = 0; i < N.idx.length; i += 3) [N.idx[i + 1], N.idx[i + 2]] = [N.idx[i + 2], N.idx[i + 1]];
    return N;
  }
  // ---------------- how tall, by what it is (metres) ----------------
  const HOCH = { kuebel: 0.5, feuerschale: 0.45, laterne: 0.4, kerze: 0.18, leuchtkugel: 0.4, fass: 0.85, brunnen: 0.9, vogelbad: 0.75, schirm: 2.5, buchs: 0.6, wegleuchte: 0.5, fackel: 1.3, miniteich: 0.45, grill: 1.05, kuerbis: 0.3, ampel: 0.6, skulptur: 0.8, zwerg: 0.35, tier: 0.4, findling: 0.5, sichtschutz: 1.8, gartentor: 1.1, rankgitter: 1.8, rosenbogen: 2.3, windspiel: 0.7, insektenhotel: 0.9, vogelhaus: 0.35, holzlager: 1.6, olive: 1.6, zitrus: 1.3, gartendusche: 2.2, dusche: 2.2, liege: 0.8, holzsessel: 0.95, haengesessel: 1.95, bank: 0.85, lounge: 0.75, strandkorb: 1.6, kissen: 0.45, wimpel: 0.6, pergola: 2.5, pavillon: 2.9, gewaechshaus: 2.3, altglas: 2.3, orangerie: 2.8, gartenhaus: 2.5, sauna: 2.3, badezuber: 1.1, pool: 1.2, baumhaus: 3.6, teehaus: 2.8, wagen: 3, jurte: 2.8, aussenkueche: 1.6, pizzaofen: 1.7, feuerstelle: 0.45, kamin: 2, kino: 2, bruecke: 1.1, paletten: 0.8, esstisch: 0.95, bistro: 0.95, picknicktisch: 0.8, baumbank: 0.85, stammbank: 0.5, haengematte: 1.3, schaukel: 2, segel: 2.6, lichterkette: 2.4, holzzaun: 1.1, flechtzaun: 1.2, hochbeet: 0.8, blumenkasten: 0.4, upcycling: 0.6, sandkasten: 0.4, spielturm: 2.8, spielhaus: 1.9, trampolin: 2.4, tipi: 2, huehner: 1.3, bienen: 0.9, teich: 0.3, stufen: 0.6, tomate: 1.5, erdbeere: 0.4, geranie: 0.4, sukkulente: 0.3, palme: 1.8, bambus: 2.2, hortensie: 1.1, rhododendron: 1.5, rose: 1, kletterrose: 2.2, chinaschilf: 1.8, farn: 0.8, lavendel: 0.5, sonnenblume: 2 }; // prettier-ignore
  const hoehe = c => HOCH[c] || 0.7;
  // what is in it: earth, water, ash
  const FUELLT = { kuebel: 'erde', ampel: 'erde', blumenkasten: 'erde', hochbeet: 'erde', upcycling: 'erde', olive: 'erde', zitrus: 'erde', vogelbad: 'wasser', miniteich: 'wasser', feuerschale: 'asche', feuerstelle: 'asche' }; // prettier-ignore
  const fuellt = c => FUELLT[c] || '';
  // ---------------- its name ----------------
  const A36 = (v, n) => max(0, min(36 ** n - 1, round(v))).toString(36).padStart(n, '0'); // prettier-ignore
  const ART = { rund: 'r', flach: 'f', figur: 'g', modell: 'm', haus: 'h', bau: 'b' },
    TRA = Object.fromEntries(Object.entries(ART).map(e => [e[1], e[0]]));
  // (a house the planner draws itself has twelve signs of its own in the place of the outline: id_altglas_bau.js)
  function kurz({ art: form, mass, radien, farbe, nr, mehr = '' }) {
    const M = mass.map(v => A36(v * 100, 2)).join('');
    let P = mehr;
    if (radien) {
      const g = max(...radien) || 1;
      for (let i = 0; i < 12; i++) P += A36((radien[round((i * (radien.length - 1)) / 11)] / g) * 35, 1);
    }
    return `eigen-${ART[form]}${M}${farbe}${P}-${nr}`;
  }
  const NAME = /^eigen-([rfgmhb])([0-9a-z]{2})([0-9a-z]{2})([0-9a-z]{2})([0-9a-f]{6})([0-9a-z]{12})?-([0-9a-z]{4,6})$/;
  function lies(id) {
    const q = NAME.exec(id || '');
    if (!q) return null;
    return {
      art: TRA[q[1]],
      mass: [2, 3, 4].map(i => parseInt(q[i], 36) / 100),
      farbe: q[5],
      radien: q[6] && q[1] !== 'h' ? [...q[6]].map(c => parseInt(c, 36) / 35) : null,
      ...(q[1] === 'h' ? { mehr: q[6] || '' } : {}),
      nr: q[7],
    };
  }
  // (two signs of 36 for a measure: 12,95 m at most)
  const anders = (id, M) => (id || '').replace(NAME, (_, a, b, c, d, farbe, mehr, nr) => `eigen-${a}${M.map(v => A36(max(1, v * 100), 2)).join('')}${farbe}${mehr || ''}-${nr}`); // prettier-ignore
  return { schneide, zeilen, gleich, art, kontur, farbe, bild, netz, ringe, hoehe, fuellt, kurz, lies, anders };
})();
