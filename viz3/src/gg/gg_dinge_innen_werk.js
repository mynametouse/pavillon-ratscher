// ===================== natur-innen: the craft of the things for inside (INNENWERK, pure) =====================
// Helpers the lists gg_dinge_innen_a/b/c.js build with, on top of the parts of gg/gg_dinge_daten.js (K: its collector): cloth that lies
// over something and falls down its sides, cushions, books in a row, pots with leaves, jars, wicker, candles. Frame of a thing: x across,
// y deep with the front at +y, z up. A sheet (`tuch`) faces up when u runs along +x and v from the front to the back.
export const INNENWERK = H => {
  const PI = Math.PI,
    zufall = H.zufall;
  // a sheet of points with its own picture coordinates in metres: fn(i, j) → [x, y, z, u, v]
  const blatt = (K, m, nu, nv, fn, o) => {
    const p = [],
      w = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = fn(i, j);
        p.push(q[0], q[1], q[2]);
        w.push(q[3], q[4]);
      }
    K.P.push(Object.assign({ t: 'tuch', m, n: [nu, nv], p, w }, o || {}));
  };
  // gentle creases: a sum of slow waves, about −1 … 1
  const falte = (x, y, k) =>
    0.5 * Math.sin(x * 9.1 + y * 4.3 + k) +
    0.3 * Math.sin(x * 21 - y * 13 + k * 2.7) +
    0.2 * Math.sin(y * 31 + x * 7 + k * 4.1);
  // a cloth, a mattress, a duvet lying over a box: flat (a little bulged) on top, round over the edges (radius r), falling `drop` down
  // the sides. o: bauch (m), knitter (m), saum (m: how far the hem waves), fall: [left, right, front, back] own drops, k seed,
  // nx, ny (cells of the flat part), ob(x, y) → m added to the height
  function decke(K, m, x0, x1, y0, y1, z, drop, o = {}) {
    const r = o.r ?? 0.03,
      hx = (x1 - x0) / 2,
      hy = (y1 - y0) / 2,
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      F = o.fall || [drop, drop, drop, drop],
      k = o.k || 1,
      // stations along one direction: [position, fall, arc length] from −end to +end
      reihe = (h, n, a, b) => {
        const L = [],
          seite = (d, sg) => {
            const S = [];
            if (d > 1e-4) {
              const nb = o.nb || 3;
              for (let i = 1; i <= nb; i++) {
                const w = ((i / nb) * PI) / 2;
                S.push([sg * (h - r + r * Math.sin(w)), r * (1 - Math.cos(w)), sg * (h - r + r * w)]);
              }
              const rest = Math.max(0, d - r),
                ns = rest > 0.12 ? 3 : rest > 0.004 ? 1 : 0;
              for (let i = 1; i <= ns; i++)
                S.push([sg * h, r + (rest * i) / ns, sg * (h - r + (r * PI) / 2 + (rest * i) / ns)]);
            } else S.push([sg * h, 0, sg * h]);
            return S;
          };
        L.push(...seite(a, -1).reverse());
        for (let i = 0; i <= n; i++) {
          const s = -(h - r) + (2 * (h - r) * i) / n;
          L.push([s, 0, s]);
        }
        L.push(...seite(b, 1));
        return L;
      },
      X = reihe(hx, o.nx || 8, F[0], F[1]),
      Y = reihe(hy, o.ny || 8, F[2], F[3]); // from the front (+y) to the back
    blatt(
      K,
      m,
      X.length,
      Y.length,
      (i, j) => {
        const [px, fx, sx] = X[i],
          [qy, fy, sy] = Y[j],
          fall = Math.max(fx, fy),
          a = Math.min(1, Math.abs(px) / hx),
          b = Math.min(1, Math.abs(qy) / hy),
          oben = (1 - a ** 3) * (1 - b ** 3),
          tief = fall > r ? Math.min(1, (fall - r) / 0.15) : 0,
          w = (o.saum || 0) * tief;
        let x = px,
          y = -qy;
        if (w) {
          if (fx >= fy) x += Math.sign(px) * w * (0.6 + Math.sin(sy * 19 + k) * 0.6 + 0.25 * Math.sin(sy * 41 + k * 3));
          if (fy >= fx) y -= Math.sign(qy) * w * (0.6 + Math.sin(sx * 17 + k * 2) * 0.6 + 0.25 * Math.sin(sx * 37 + k));
        }
        const zz =
          z -
          fall +
          (fall < 1e-4 ? (o.bauch || 0) * oben : 0) +
          (o.knitter || 0) * falte(x, y, k) * (fall < r ? 1 : 0.2) +
          (o.ob && fall < r ? o.ob(cx + x, cy + y) : 0);
        return [cx + x, cy + y, zz, sx, sy];
      },
      o.kipp ? { kipp: o.kipp } : null
    );
  }
  // a stuffed cushion: two sheets meeting in a seam, full in the middle, its corners drawn out; c its middle, [w, d, h]; lying flat
  function kissen(K, m, c, [w, d, h], o = {}) {
    const n = o.n || 9,
      k = o.k || 1;
    for (const s of [1, -1])
      blatt(
        K,
        m,
        n,
        n,
        (i, j) => {
          const a = (i / (n - 1)) * 2 - 1,
            b = (j / (n - 1)) * 2 - 1,
            A = Math.sin((a * PI) / 2), // closer together at the seam
            B = Math.sin((b * PI) / 2),
            x = (w / 2) * A * (1 - 0.07 * (1 - B * B)),
            y = -(d / 2) * B * (1 - 0.07 * (1 - A * A)),
            voll = Math.pow(Math.max(0, 1 - A ** 4) * Math.max(0, 1 - B ** 4), 0.55),
            z =
              (h / 2) * voll * (1 + 0.1 * falte(x * 1.4, y * 1.4, k)) -
              (o.delle && s > 0 ? o.delle * Math.exp(-(A * A + B * B) * 3) : 0);
          return [c[0] + s * x, c[1] + y, c[2] + s * z, s * x, y];
        },
        o.kipp ? { kipp: o.kipp } : null
      );
  }
  // a blanket folded: layers with round folds at the front
  function falz(K, m, x0, x1, y0, y1, z, h, n, o = {}) {
    const t = h / n;
    for (let i = 0; i < n; i++) {
      const e = ((i * 7) % 3) * 0.004;
      K.box(m, x0 + e, x1 - ((i * 5) % 3) * 0.004, y0 + e, y1 - e, z + i * t + 0.001, z + (i + 1) * t - 0.0005, {
        r: t * 0.45,
        weich: true,
      });
    }
    if (o.saum) K.box(o.saum, x0 + 0.02, x0 + 0.055, y0 - 0.0015, y1 + 0.0015, z + 0.002, z + h + 0.0015, { g: 'x' });
  }
  // a throw hanging over an edge (the arm or the back of a chair): `laengs` runs along x, over the edge at height z from the front (y1)
  // to the back (y0), hanging v m at the front, h m behind; fringes at the front
  function ueberwurf(K, m, x0, x1, y0, y1, z, v, h, o = {}) {
    const nu = o.nu || 11,
      k = o.k || 1,
      tief = y1 - y0,
      L = v + tief + h,
      nv = 15,
      R = zufall(77 + k * 13);
    const ort = (u, t) => {
      const s = t * L,
        x = x0 + (x1 - x0) * u;
      let y, zz, frei;
      if (s < v) {
        y = y1 + 0.006;
        zz = z - (v - s);
        frei = (v - s) / v;
      } else if (s < v + tief) {
        const q = (s - v) / tief;
        y = y1 - tief * q;
        zz = z + 0.012 * Math.sin(q * PI) + 0.004;
        frei = 0;
      } else {
        y = y0 - 0.006;
        zz = z - (s - v - tief);
        frei = (s - v - tief) / Math.max(h, 0.01);
      }
      const w = Math.sin(u * PI * 5 + k) * 0.011 + Math.sin(u * PI * 11 + k * 2) * 0.004;
      return [
        x + (frei > 0 ? 0.02 * frei * Math.sin(k + u * 3) : 0),
        y + (s < v ? 1 : s > v + tief ? -1 : 0) * Math.abs(w) * (0.3 + frei),
        zz + (frei > 0 ? 0.015 * Math.sin(u * 4 + k) * frei : 0),
      ];
    };
    blatt(K, m, nu, nv, (i, j) => {
      const u = i / (nu - 1),
        t = j / (nv - 1),
        p = ort(u, t);
      return [p[0], p[1], p[2], u * (x1 - x0), t * L];
    });
    if (o.franse)
      for (let i = 0; i < 18; i++) {
        const p = ort((i + 0.5) / 18, 0);
        K.rund(
          o.franse,
          [p[0], p[1], p[2] + 0.004],
          [p[0] + R.r(-0.006, 0.006), p[1] + 0.002, p[2] - R.r(0.03, 0.045)],
          0.0022,
          {
            w2: 0.0012,
            seg: 4,
          }
        );
      }
  }
  // books standing from x0 to x1 on a board at height z (their backs to the front at y1), now and then one leaning, a gap at the end
  const BUCH = ['buch1', 'buch2', 'buch3', 'buch4', 'buch5', 'buch6', 'buch7', 'papier'];
  function buecher(K, x0, x1, y1, z, seed, o = {}) {
    const R = zufall(seed),
      hh = o.h || [0.16, 0.235];
    let x = x0;
    while (x < x1 - 0.05) {
      const w = R.r(0.014, 0.042),
        h = R.r(...hh),
        t = R.r(0.11, 0.16),
        m = BUCH[Math.floor(R() * BUCH.length)],
        y = y1 - R.r(0.004, 0.022);
      if (x + w > x1) break;
      // the block of pages, the cover round it, a band or two on the back
      K.box('seiten', x + 0.002, x + w - 0.002, y - t + 0.004, y - 0.002, z + 0.003, z + h - 0.004);
      K.box(m, x, x + 0.0022, y - t, y, z, z + h);
      K.box(m, x + w - 0.0022, x + w, y - t, y, z, z + h);
      K.box(m, x, x + w, y - 0.003, y + 0.0015, z, z + h, { r: 0.0014 });
      if (R() > 0.35) {
        const zb = z + h * R.r(0.68, 0.82);
        K.box(
          R() > 0.5 ? 'messingmatt' : 'papier',
          x + 0.0005,
          x + w - 0.0005,
          y + 0.0012,
          y + 0.0021,
          zb,
          zb + R.r(0.004, 0.022)
        );
      }
      x += w + R.r(0.0006, 0.002);
    }
    // the last one leans on the row
    if (x < x1 - 0.045 && o.lehnt !== false) {
      const h = R.r(0.17, 0.21),
        w = 0.02,
        a = 13;
      K.box(BUCH[seed % 7], x, x + w, y1 - 0.14, y1 - 0.01, z, z + h, {
        r: 0.002,
        kipp: [
          ['y', -a, [x, 0, z]],
          ['z', 0, [0, 0, 0]],
        ],
      });
    }
    return x;
  }
  // books lying on each other, each turned a little
  function stapel(K, x, y, z, n, seed) {
    const R = zufall(seed);
    let h = z;
    for (let i = 0; i < n; i++) {
      const w = R.r(0.125, 0.165) - i * 0.006,
        d = w * R.r(1.3, 1.45),
        t = R.r(0.014, 0.034),
        a = R.r(-14, 14),
        kipp = [['z', a, [x, y, 0]]],
        m = BUCH[Math.floor(R() * 7)];
      K.box(
        'seiten',
        x - w / 2 + 0.004,
        x + w / 2 - 0.004,
        y - d / 2 + 0.004,
        y + d / 2 - 0.004,
        h + 0.002,
        h + t - 0.002,
        { kipp }
      );
      K.box(m, x - w / 2, x + w / 2, y - d / 2, y + d / 2, h, h + 0.0022, { kipp });
      K.box(m, x - w / 2, x + w / 2, y - d / 2, y + d / 2, h + t - 0.0022, h + t, { kipp });
      K.box(m, x - w / 2 - 0.0012, x - w / 2 + 0.002, y - d / 2, y + d / 2, h, h + t, { kipp, r: 0.001 });
      h += t;
    }
    return h;
  }
  // an open book lying: two rising halves of pages on their cover
  function offen(K, x, y, z, a = 0, o = {}) {
    const kipp = [['z', a, [x, y, 0]]],
      w = o.w || 0.135,
      d = o.d || 0.2;
    K.box(o.m || 'buch3', x - w - 0.004, x + w + 0.004, y - d / 2 - 0.004, y + d / 2 + 0.004, z, z + 0.0025, { kipp });
    for (const s of [-1, 1])
      blatt(
        K,
        'schrift',
        7,
        2,
        (i, j) => {
          const t = i / 6, // from the fold outward for the right page, inward for the left one
            q = s > 0 ? t : 1 - t,
            h = 0.004 + 0.013 * Math.sin(Math.min(1, q * 1.25) * PI) * (1 - q * 0.55);
          return [x + s * q * w, y + (j ? -1 : 1) * (d / 2), z + 0.0035 + h, t * 0.5 + (s > 0 ? 0.5 : 0), j ? 1 : 0];
        },
        { kipp }
      );
    for (const sy of [-1, 1])
      for (const s of [-1, 1])
        K.prisma(
          'seiten',
          'y',
          y + sy * (d / 2) - (sy > 0 ? 0.001 : 0),
          y + sy * (d / 2) + (sy > 0 ? 0 : 0.001),
          [0, 0.2, 0.4, 0.6, 0.8, 1]
            .map(q => [
              x + s * q * w,
              z + 0.003 + 0.004 + 0.013 * Math.sin(Math.min(1, q * 1.25) * PI) * (1 - q * 0.55),
            ])
            .concat([
              [x + s * w, z + 0.002],
              [x, z + 0.002],
            ]),
          { kipp }
        );
  }
  // a glazed mug: hollow, handle; m its colour, voll: something in it
  function tasse(K, x, y, z, m = 'glasurblau', o = {}) {
    const r = o.r || 0.041,
      h = o.h || 0.088;
    K.dreh(
      m,
      [x, y, z],
      [
        [0, 0],
        [r * 0.78, 0],
        [r * 0.9, 0.004],
        [r, h * 0.35],
        [r * 0.99, h],
        [r * 0.9, h],
        [r * 0.9, h * 0.2],
        [0, h * 0.12],
      ],
      { seg: 18 }
    );
    K.ring(m, [x + r * 1.02, y, z + h * 0.52], h * 0.27, 0.0045, 'y', {
      a0: -100,
      bogen: 200,
      seg: 12,
      rad: 6,
      kipp: [['z', o.a ?? 40, [x, y, 0]]],
    });
    if (o.voll !== false) K.scheibe(o.voll || 'tee', [x, y, z + h * 0.8], r * 0.905, 'z', { seg: 18 });
  }
  // a bowl; pr scaled by r, h
  function schuessel(K, m, x, y, z, r, h, o = {}) {
    K.dreh(
      m,
      [x, y, z],
      [
        [0, 0.004],
        [r * 0.42, 0.004],
        [r * 0.42, 0],
        [r * 0.5, 0],
        [r * 0.72, h * 0.28],
        [r * 0.94, h * 0.72],
        [r, h],
        [r * 0.96, h],
        [r * 0.88, h * 0.72],
        [r * 0.64, h * 0.3],
        [0, h * 0.12],
      ],
      Object.assign({ seg: 22 }, o)
    );
  }
  // a pot with a rim and soil, for the house: m glazed or clay; returns the height of the soil
  function topf(K, m, x, y, z, r, h) {
    K.dreh(
      m,
      [x, y, z],
      [
        [0, 0],
        [r * 0.7, 0],
        [r * 0.74, 0.004],
        [r * 0.95, h * 0.8],
        [r * 1.03, h * 0.82],
        [r * 1.05, h * 0.99],
        [r * 1.0, h],
        [r * 0.93, h * 0.97],
        [r * 0.9, h * 0.84],
      ],
      { seg: 20 }
    );
    K.scheibe('erde', [x, y, z + h * 0.86], r * 0.92, 'z', { seg: 14 });
    return z + h * 0.86;
  }
  // a glass jar with what is in it and a lid (of cork or metal)
  function glas(K, x, y, z, r, h, inhalt, o = {}) {
    const f = o.voll ?? 0.75;
    if (inhalt) K.rund(inhalt, [x, y, z + 0.004], [x, y, z + h * f], r * 0.92, { seg: 12 });
    K.dreh(
      'glasklar',
      [x, y, z],
      [
        [0, 0],
        [r * 0.9, 0],
        [r, 0.006],
        [r, h * 0.86],
        [r * 0.86, h * 0.95],
        [r * 0.86, h],
      ],
      { seg: 14 }
    );
    if (o.deckel !== null) K.rund(o.deckel || 'kork', [x, y, z + h * 0.96], [x, y, z + h * 1.1], r * 0.84, { seg: 12 });
  }
  // stems with leaves rising from a pot: n shoots, each a bent stalk with leaves alternating; R random
  function busch(K, R, x, y, z, o) {
    const L = [];
    for (let i = 0; i < o.n; i++) {
      const a = R.r(0, 360),
        w = R.r(0.1, 1) * o.weit,
        h = o.h * R.r(0.65, 1.05),
        dx = Math.sin((a * PI) / 180) * w,
        dy = Math.cos((a * PI) / 180) * w,
        pt = t => [x + dx * t * t, y + dy * t * t, z + h * (t - (o.haengt || 0) * t * t)];
      if (o.stiel !== null) K.rohr(o.stiel || 'stiel', [pt(0), pt(0.5), pt(1)], o.dick || 0.0016, { seg: 4, rad: 4 });
      for (let j = 1; j <= o.blaetter; j++) {
        const t = j / o.blaetter,
          p = pt(t);
        L.push([
          p[0],
          p[1],
          p[2],
          a + (j % 2 ? 75 : -75) * (1 - t * 0.7) + R.r(-20, 20),
          R.r(...(o.neig || [5, 45])),
          o.gross * R.r(0.7, 1.15) * (1 - 0.25 * t),
          R.r(-15, 15),
        ]);
      }
    }
    K.blatt(o.m || 'blatt', o.form || 'oval', L);
  }
  // a candle that has burnt a while: the wick black, the flame only while it is lit
  function kerze(K, x, y, z, r, h, o = {}) {
    K.dreh(
      'wachs',
      [x, y, z],
      [
        [0, 0],
        [r, 0],
        [r, h - 0.004],
        [r * 0.93, h],
        [r * 0.7, h - 0.004],
        [0, h - 0.007],
      ],
      { seg: 14 }
    );
    K.rund('kohle', [x, y, z + h - 0.007], [x + 0.001, y, z + h + 0.006], 0.0011, { seg: 4 });
    if (o.an !== false)
      K.dreh(
        'flamme',
        [x + 0.001, y, z + h + 0.003],
        [
          [0, 0],
          [0.0045, 0.004],
          [0.0062, 0.01],
          [0.0046, 0.019],
          [0.0018, 0.028],
          [0, 0.034],
        ],
        { seg: 8, an: true }
      );
  }
  // a woven basket: staves and rows of willow, each row waving in and out round the staves; oval by s
  function korb(K, m, x, y, z, r0, r1, h, o = {}) {
    const n = o.n || 16,
      reihen = o.reihen || Math.max(4, Math.round(h / 0.022)),
      s = o.s || [1, 1],
      zu = [];
    void zu;
    for (let i = 0; i < reihen; i++) {
      const t = (i + 0.5) / reihen,
        R = r0 + (r1 - r0) * Math.sin((t * PI) / 2),
        pts = [];
      for (let j = 0; j < n * 2; j++) {
        const a = (j / (n * 2)) * 2 * PI,
          q = R + (j % 2 ? 0 : (i % 2 ? 1 : -1) * 0.0045);
        pts.push([x + Math.cos(a) * q * s[0], y + Math.sin(a) * q * s[1], z + h * t]);
      }
      K.rohr(m, pts, h / reihen / 1.75, { zu: true, seg: n * 2, rad: 4, straff: true });
    }
    K.ring(m, [x, y, z + h], r1 + 0.001, 0.009, 'z', { seg: 28, rad: 6, s });
    K.platte(
      m,
      Array.from({ length: 20 }, (_, i) => [
        x + Math.cos((i / 20) * 2 * PI) * r0 * s[0],
        y + Math.sin((i / 20) * 2 * PI) * r0 * s[1],
      ]),
      z,
      z + 0.008
    );
  }
  // four turned or square legs under a rectangle
  function beine(K, m, x0, x1, y0, y1, h, b = 0.045, o = {}) {
    for (const [x, sx] of [
      [x0, 1],
      [x1, -1],
    ])
      for (const [y, sy] of [
        [y0, 1],
        [y1, -1],
      ])
        if (o.rund)
          K.rund(
            m,
            [x + sx * b * 0.5 - sx * (o.spreiz || 0), y + sy * b * 0.5 - sy * (o.spreiz || 0), 0],
            [x + sx * b * 0.7, y + sy * b * 0.7, h],
            b * 0.32,
            { w2: b * 0.5, seg: 10 }
          );
        else
          K.box(
            m,
            Math.min(x, x + sx * b),
            Math.max(x, x + sx * b),
            Math.min(y, y + sy * b),
            Math.max(y, y + sy * b),
            0,
            h,
            { r: 0.004, g: 'z' }
          );
  }
  return {
    PI,
    zufall,
    blatt,
    falte,
    decke,
    kissen,
    falz,
    ueberwurf,
    buecher,
    stapel,
    offen,
    tasse,
    schuessel,
    topf,
    glas,
    busch,
    kerze,
    korb,
    beine,
  };
};
