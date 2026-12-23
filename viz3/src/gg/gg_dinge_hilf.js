// ===================== natur-aussen: what the new things are made with (GGHILF, pure) =====================
// Falko, 22.12.2026: „mehr Interieur, Exterieur … möglichst sehr realistisch“, „wirklich schöne kleine Details“. The kit of gg_dinge_daten.js draws
// planed boards, turned pieces, tubes; nature and hands make other shapes: a post that grew, a stone that was broken, a cushion somebody sat on, a
// blanket thrown over an arm rest. They are made here from the same kit (K: sammler() of gg_dinge_daten.js) – pure, seeded, a thing looks the same
// every time. Everything in the thing's frame: x across, y deep with the front at +y, z up, metres.
export const GGHILF = (() => {
  const { sin, cos, PI, sqrt, abs, pow, max, min, floor, hypot, atan2 } = Math,
    TAU = PI * 2,
    rad = d => (d * PI) / 180;
  const plus = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t],
    minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm = a => {
      const l = hypot(a[0], a[1], a[2]) || 1e-9;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // two directions across d
  function quer(d) {
    const u = norm(kreuz(d, abs(d[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]));
    return [u, norm(kreuz(d, u))];
  }
  // a surface from a grid of points fn(i / nu, j / nv) → [x, y, z]; zu: the grid closes across (a tube); uv: metres [su, sv] over the whole
  function flaeche(K, m, nu, nv, fn, o = {}) {
    const v = [],
      uv = [],
      idx = [],
      [su, sv] = o.uv || [1, 1];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        v.push(...fn(i / nu, j / nv));
        uv.push((i / nu) * su, (j / nv) * sv);
      }
    const W = nu + 1;
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * W + i,
          b = a + 1,
          c = a + W,
          d = c + 1;
        if (o.um) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    return K.netz(m, v, idx, Object.assign({ uv, naht: o.zu ? W : 0 }, o.kipp ? { kipp: o.kipp } : {}));
  }
  // ---------------------------------------------------------------- wood as it grew ----------------------------------------------------------------
  // a round timber from p to q: radii r0 → r1, a little bent (krumm, metres), out of round, knots swelling it; bark or peeled by its material.
  // Its ends in `ende` (a cut face with rings: 'stirn') when given. Returns the point at t (0 … 1) of its middle line.
  function stamm(K, m, p, q, r0, r1, R, o = {}) {
    const d = minus(q, p),
      L = hypot(...d),
      [u, w] = quer(norm(d)),
      n = o.n ?? max(2, min(9, Math.round(L / 0.22))),
      seg = o.seg ?? 9,
      kr = o.krumm ?? L * 0.012,
      a1 = R() * TAU,
      a2 = R() * TAU,
      f1 = R() * TAU,
      f2 = R() * TAU,
      ov = o.oval ?? 0.05,
      asten = o.ast ?? 0.04,
      mitte = t => {
        const b = sin(t * PI) * kr,
          c = sin(t * TAU + a2) * kr * 0.35 * sin(t * PI);
        return [0, 1, 2].map(
          k => p[k] + d[k] * t + u[k] * (cos(a1) * b + cos(a2) * c) + w[k] * (sin(a1) * b + sin(a2) * c)
        );
      },
      radius = (t, a) =>
        (r0 + (r1 - r0) * t) *
        (1 +
          ov * sin(2 * a + f1) +
          ov * 0.6 * sin(3 * a + f2 + t * 2) +
          asten * sin(t * 9.1 + f1) * sin(a * 2 + t * 5 + f2)),
      punkt = (t, a) => {
        const c = mitte(t),
          r = radius(t, a);
        return [0, 1, 2].map(k => c[k] + (u[k] * cos(a) + w[k] * sin(a)) * r);
      };
    flaeche(K, m, seg, n, (i, j) => punkt(j, i * TAU), { uv: [TAU * (r0 + r1) * 0.5, L], zu: true, kipp: o.kipp });
    if (o.ende)
      for (const e of o.enden || [0, 1]) {
        const c = mitte(e),
          v = [...c],
          uv = [0.5, 0.5],
          idx = [],
          tief = (o.woelb ?? 0.0) * (e ? 1 : -1);
        v[0] += (d[0] / L) * tief;
        v[1] += (d[1] / L) * tief;
        v[2] += (d[2] / L) * tief;
        const dreh = R() * TAU;
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * TAU,
            b = i === seg ? 0 : a;
          v.push(...punkt(e, b));
          uv.push(0.5 + 0.48 * cos(a + dreh), 0.5 + 0.48 * sin(a + dreh));
          if (i) idx.push(...(e ? [0, i, i + 1] : [0, i + 1, i]));
        }
        K.netz(o.ende, v, idx, Object.assign({ uv }, o.kipp ? { kipp: o.kipp } : {}));
      }
    return mitte;
  }
  // a split log lying along dir: a quarter or a half of a stem – bark on its back, split wood on its faces
  function scheit(K, c, dir, r, L, R, o = {}) {
    const d = norm(dir),
      [u, w] = quer(d),
      dr = o.dreh ?? R() * TAU,
      auf = o.auf ?? R.r(1.4, 2.3), // the angle of the piece of the stem
      n = 5,
      ring = [];
    for (let i = 0; i <= n; i++) {
      const a = dr - auf / 2 + (auf * i) / n,
        q = r * R.r(0.95, 1.06);
      ring.push([cos(a) * q, sin(a) * q]);
    }
    const P = (e, [x, y], k = 1) =>
      [0, 1, 2].map(j => c[j] + d[j] * (e - 0.5) * L + (u[j] * x + w[j] * y) * k * (e ? 1 : 0.96));
    const v = [],
      uv = [],
      idx = [];
    ring.forEach((q, i) => {
      v.push(...P(0, q), ...P(1, q));
      uv.push((i / n) * auf * r, 0, (i / n) * auf * r, L);
      if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
    });
    K.netz(o.rinde || 'rinde', v, idx, { uv, kipp: o.kipp });
    // the two split faces and the ends: bright wood, the grain along the log
    const v2 = [],
      u2 = [],
      i2 = [],
      s0 = R() * 2,
      q3 = (a, b, e, f, t) => {
        const k = v2.length / 3;
        v2.push(...a, ...b, ...e, ...f);
        u2.push(s0, t ? L : 0, s0 + r, t ? L : 0, s0 + r, t ? 0 : L, s0, t ? 0 : L);
        i2.push(k, k + 1, k + 2, k, k + 2, k + 3);
      },
      o0 = P(0, [0, 0]),
      o1 = P(1, [0, 0]);
    q3(o0, P(0, ring[0]), P(1, ring[0]), o1, false);
    q3(o1, P(1, ring[n]), P(0, ring[n]), o0, true);
    for (const e of [0, 1]) {
      const k = v2.length / 3;
      v2.push(...P(e, [0, 0]));
      u2.push(s0, s0);
      ring.forEach(q => {
        v2.push(...P(e, q));
        u2.push(s0 + q[0] * 0.25, s0 + q[1] * 0.25);
      });
      for (let i = 1; i <= n; i++) i2.push(...(e ? [k, k + i, k + i + 1] : [k, k + i + 1, k + i]));
    }
    K.netz(o.holz || 'spaltholz', v2, i2, { flach: true, uv: u2, kipp: o.kipp });
  }
  // ---------------------------------------------------------------- stone ----------------------------------------------------------------
  // a broken or roughly squared stone in the box a: its corners pushed about, its edges worn (44 flat triangles); f: how wild
  function brocken(K, m, a, R, o = {}) {
    const [x0, x1, y0, y1, z0, z1] = a,
      w = [x1 - x0, y1 - y0, z1 - z0],
      f = o.f ?? 0.1,
      k = min(...w),
      c = (o.fase ?? 0.13) * k,
      v = [],
      idx = [];
    if (o.einfach) {
      // a stone nobody comes near: a box with its corners pushed about (12 triangles)
      for (let i = 0; i < 8; i++)
        v.push(...[0, 1, 2].map(q => ((i >> q) & 1 ? [x1, y1, z1][q] - R() * f * k : [x0, y0, z0][q] + R() * f * k)));
      for (const [p, q, r, t] of [
        [0, 2, 3, 1],
        [4, 5, 7, 6],
        [0, 1, 5, 4],
        [2, 6, 7, 3],
        [0, 4, 6, 2],
        [1, 3, 7, 5],
      ])
        idx.push(p, q, r, p, r, t);
      return K.netz(m, v, idx, { flach: true, kasten: true, dort: [R() * 3, R() * 3], kipp: o.kipp });
    }
    // eight corners, each cut into three points – one on each of the faces that meet there
    const at = [];
    for (let i = 0; i < 8; i++) {
      const s = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1],
        e = [
          (s[0] > 0 ? x1 : x0) - s[0] * R() * f * k,
          (s[1] > 0 ? y1 : y0) - s[1] * R() * f * k,
          (s[2] > 0 ? z1 : z0) - s[2] * R() * f * k * (o.eben ? 0.15 : 0.7),
        ],
        cc = c * R.r(0.6, 1.5);
      at.push(
        [0, 1, 2].map(ax => {
          const p = e.slice();
          for (let b = 0; b < 3; b++) if (b !== ax) p[b] -= s[b] * cc;
          v.push(...p);
          return v.length / 3 - 1;
        })
      );
    }
    const tri = (a1, b1, c1) => {
        // outward: away from the stone's middle
        const P = q => [v[q * 3], v[q * 3 + 1], v[q * 3 + 2]],
          A = P(a1),
          n = kreuz(minus(P(b1), A), minus(P(c1), A)),
          h = minus(A, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
        if (n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0) idx.push(a1, c1, b1);
        else idx.push(a1, b1, c1);
      },
      vier = (p, q, r, s) => {
        tri(p, q, r);
        tri(p, r, s);
      };
    for (let ax = 0; ax < 3; ax++) {
      const b = (ax + 1) % 3,
        d = (ax + 2) % 3;
      for (const s of [0, 1]) {
        const E = (i, j) => at[(s << ax) | (i << b) | (j << d)][ax];
        vier(E(0, 0), E(1, 0), E(1, 1), E(0, 1));
      }
      // the edges along ax: between the faces of the two other axes
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const A = at[(i << b) | (j << d)],
            B = at[(1 << ax) | (i << b) | (j << d)];
          vier(A[b], B[b], B[d], A[d]);
        }
    }
    for (const q of at) tri(q[0], q[1], q[2]);
    return K.netz(m, v, idx, { flach: true, kasten: true, dort: [R() * 3, R() * 3], kipp: o.kipp });
  }
  // a wall of field or quarry stones in courses, its face in the plane y = y1 (stones of the depth t), from x0 to x1, z0 to z1
  function mauer(K, ms, x0, x1, y0, y1, z0, z1, R, o = {}) {
    let z = z0;
    while (z < z1 - 0.02) {
      let h = min(z1 - z, R.r(o.h0 ?? 0.09, o.h1 ?? 0.16));
      if (z1 - z - h < 0.05) h = z1 - z;
      let x = x0 + (o.versatz ?? 0);
      while (x < x1 - 0.01) {
        let w = R.r(o.w0 ?? 0.14, o.w1 ?? 0.32);
        if (x1 - x - w < 0.09) w = x1 - x;
        if (!o.frei || o.frei(x + w / 2, z + h / 2, w, h))
          brocken(
            K,
            ms[floor(R() * ms.length)],
            [x + 0.004, x + w - 0.004, y0 + R.r(0, 0.012), y1 - R.r(0, 0.018), z + 0.003, z + h - 0.004],
            R,
            { f: 0.16, eben: true, einfach: o.einfach }
          );
        x += w;
      }
      z += h;
    }
  }
  // ---------------------------------------------------------------- cloth ----------------------------------------------------------------
  // a filled cushion standing on c (the middle of its underside), w × d, h thick in the middle: corners out, edges drawn in, a seam round it
  function kissen(K, m, c, w, d, h, R, o = {}) {
    const n = o.n ?? 8,
      e = o.ein ?? 0.06,
      s1 = R() * 6,
      s2 = R() * 6,
      p = o.voll ?? 0.3,
      P = (u, v, s) => {
        const x = u * (w / 2) * (1 - e * (1 - v * v)),
          y = v * (d / 2) * (1 - e * (1 - u * u)),
          b = pow(max(0, (1 - pow(abs(u), 2.8)) * (1 - pow(abs(v), 2.8))), p),
          knitter = 0.035 * h * sin(u * 5 + s1 + v * 2) * sin(v * 6 + s2) * b,
          knopf = o.knopf
            ? o.knopf.reduce(
                (q, [ku, kv]) => q - 0.55 * Math.exp(-((u - ku) ** 2 * (w * w) + (v - kv) ** 2 * (d * d)) / 0.012),
                0
              )
            : 0;
        return [c[0] + x, c[1] + y, c[2] + h / 2 + s * (h / 2) * b * (1 + (s > 0 ? knopf : knopf * 0.6)) + knitter];
      },
      kipp = o.kipp;
    // the grid runs denser towards the edges
    const dicht = t => {
      const q = 2 * t - 1;
      return Math.sign(q) * (1 - pow(1 - abs(q), 1.35));
    };
    flaeche(K, m, n, n, (i, j) => P(dicht(i), dicht(j), 1), { uv: [w, d], kipp });
    flaeche(K, o.unten || m, max(3, n - 3), max(3, n - 3), (i, j) => P(dicht(i), dicht(j), -1), {
      uv: [w, d],
      um: true,
      kipp,
    });
    if (o.paspel) {
      const pts = [];
      for (let k = 0; k < 28; k++) {
        const t = (k / 28) * 4,
          s = floor(t),
          q = (t - s) * 2 - 1,
          [u, v] = s === 0 ? [q, -1] : s === 1 ? [1, q] : s === 2 ? [-q, 1] : [-1, -q];
        pts.push(P(u, v, 1));
      }
      K.rohr(o.paspel, pts, o.pr ?? 0.004, { zu: true, seg: 56, rad: 4, kipp });
    }
  }
  // a round cushion on c: r its radius (oval: s across the depth), h thick, tufted in the middle, its edge upright with a seam
  function rundkissen(K, m, c, r, h, R, o = {}) {
    const s = o.s ?? 1,
      f = R() * 6,
      n = o.seg ?? 20,
      P = (a, t, z) => {
        const b = pow(max(0, 1 - pow(t, 7)), 0.36),
          falte = 1 + 0.02 * sin(a * 9 + f) * t,
          knopf =
            o.knopf === false
              ? 0
              : 0.5 * Math.exp(-(t * t) / 0.012) + 0.1 * Math.exp(-(t * t) / 0.12) * (0.6 + 0.4 * sin(a * 6 + f));
        return [
          c[0] + cos(a) * r * t * falte,
          c[1] + sin(a) * r * t * s * falte,
          c[2] + h / 2 + z * (h / 2) * b * (1 - (z > 0 ? knopf : 0)),
        ];
      },
      T = [0.001, 0.12, 0.3, 0.55, 0.78, 0.91, 0.975, 1];
    flaeche(K, m, n, 7, (i, j) => P(i * TAU, T[Math.round(j * 7)], 1), { uv: [TAU * r, r], zu: true, um: true });
    flaeche(K, m, n, 3, (i, j) => P(i * TAU, [0.6, 0.9, 0.98, 1][Math.round(j * 3)], -1), {
      uv: [TAU * r, r],
      zu: true,
    });
    if (o.paspel) {
      const q = [];
      for (let i = 0; i < 20; i++) q.push(P((i / 20) * TAU, 1, 1));
      K.rohr(o.paspel, q, 0.0045, { zu: true, seg: 30, rad: 4 });
    }
  }
  // a flat upholstery (a lounger's, a bench's): a rounded section run along y, closed at both ends, quilted across at `quer` places (0 … 1
  // along y); lage(x, y, z) puts a point of the flat pad where it lies (bent over a hinge)
  function polster(K, m, c, w, d, h, R, o = {}) {
    const nu = o.nu ?? 14,
      nv = o.nv ?? 14,
      q = o.quer || [],
      s1 = R() * 6,
      lage = o.lage || ((x, y, z) => [c[0] + x, c[1] + y, c[2] + z]),
      eck = t => Math.sign(t) * pow(abs(t), 0.36),
      tief = v => q.reduce((a, b) => a + 0.3 * Math.exp(-(((v - b) * d) ** 2) / 0.0011), 0),
      // along the pad: two rows close at each end, where the section shrinks to a rounded edge
      V = [];
    V.push([0, 0], [0.0, 0.62], [0.012, 0.93]);
    for (let j = 1; j < nv - 2; j++) V.push([j / (nv - 2), 1]);
    V.push([0.988, 0.93], [1, 0.62], [1, 0]);
    const W = V.length - 1;
    flaeche(
      K,
      m,
      nu,
      W,
      (i, j) => {
        const [v, k] = V[Math.round(j * W)],
          a = i * TAU,
          x = eck(cos(a)) * (w / 2) * (0.97 + 0.03 * k),
          e = eck(sin(a)),
          oben = e > 0 ? 1 - tief(v) * (1 - pow(abs(cos(a)), 6)) + 0.05 * sin(x * 21 + s1) * sin(v * 17 + s1) : 1;
        return lage(x * (k ? 1 : 0.98), (v - 0.5) * d, h / 2 + (h / 2) * e * k * oben);
      },
      { uv: [2 * (w + h), d], zu: true, um: true }
    );
    if (o.paspel)
      for (const s of [-1, 1]) {
        const pts = [];
        for (let k = 0; k <= 12; k++) pts.push(lage(s * (w / 2 + 0.001), (k / 12 - 0.5) * d * 0.985, h * 0.86));
        K.rohr(o.paspel, pts, 0.004, { seg: 24, rad: 4 });
      }
  }
  // a cloth laid over an edge: along x its width w (gathered to `eng`), v runs over the profile prof: [[y, z] …]; folds deepen where it hangs free
  function ueberwurf(K, m, xm, w, prof, R, o = {}) {
    const n = prof.length - 1,
      len = [0];
    for (let i = 1; i <= n; i++) len.push(len[i - 1] + hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const L = len[n],
      P = t => {
        const s = t * L;
        let i = 1;
        while (i < n && len[i] < s) i++;
        const k = (s - len[i - 1]) / (len[i] - len[i - 1] || 1);
        return [prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * k, prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * k];
      },
      f1 = R() * 6,
      nf = o.falten ?? 3,
      schief = o.schief ?? 0.05,
      nu = o.nu ?? 10,
      nv = o.nv ?? 14;
    return K.tuch(
      m,
      nu + 1,
      nv + 1,
      (u, v) => {
        const [y, z] = P(min(1, max(0, v + (u - 0.5) * schief))),
          frei = max(0, abs(v - (o.auf ?? 0.4)) * 2 - 0.35),
          b = w * (1 - (o.eng ?? 0.12) * frei);
        return [
          xm - (u - 0.5) * b + schief * 0.6 * (v - 0.5) * w,
          y + sin(u * PI * nf * 2 + f1) * 0.016 * frei * (y > 0 ? 1 : -1) * (o.falt ?? 1),
          z + (o.hoch ?? 0.006) + sin(u * 7 + v * 5 + f1) * 0.004,
        ];
      },
      { uv: [w, L] }
    );
  }
  // ---------------------------------------------------------------- small things ----------------------------------------------------------------
  // a turned or thrown vessel: hollow, r its widest, h its height; form: 'glas' | 'topf' | 'bauch'
  const glasForm = (r, h, d = 0.003) => [
    [0, 0.0],
    [r * 0.9, 0],
    [r, h * 0.04],
    [r, h * 0.78],
    [r * 0.84, h * 0.88],
    [r * 0.84, h],
    [r * 0.84 - d, h],
    [r * 0.84 - d, h * 0.88],
    [r - d, h * 0.77],
    [r - d, h * 0.05],
    [0, h * 0.03],
  ];
  // a sagging line from a to b: the lowest point `tief` under the straight line, `wo` (0.5: in the middle); t → point
  const seil =
    (a, b, tief, wo = 0.5) =>
    t => {
      const k = Math.log(0.5) / Math.log(wo),
        s = pow(t, k),
        p = mix(a, b, t);
      p[2] -= tief * 4 * s * (1 - s);
      return p;
    };
  // a coil of rope or cable lying at c
  function rolle(K, m, c, R0, r, n, R, o = {}) {
    const pts = [];
    for (let i = 0; i <= n * 10; i++) {
      const a = (i / 10) * TAU,
        k = R0 * (1 - 0.05 * floor(i / 10) * (o.enger ?? 1)) * (1 + 0.04 * sin(a * 1.7 + 1));
      pts.push([c[0] + cos(a) * k, c[1] + sin(a) * k * (o.oval ?? 1), c[2] + r + (i / 10) * r * 0.9 * (o.steigt ?? 1)]);
    }
    K.rohr(m, pts, r, { seg: n * 14, rad: 5 });
  }
  // grass or straw sticking out of something: n blades round c in the radius r
  function halme(K, m, c, r, n, l0, l1, R, o = {}) {
    const B = [];
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        q = r * sqrt(R());
      B.push([
        c[0] + cos(a) * q,
        c[1] + sin(a) * q,
        c[2],
        o.yaw ? o.yaw(a) : R.r(0, 360),
        R.r(o.n0 ?? 50, o.n1 ?? 86),
        R.r(l0, l1),
        0,
      ]);
    }
    K.blatt(m, 'halm', B);
  }
  // ---------------------------------------------------------------- what grows in it ----------------------------------------------------------------
  // the cells [column, row] of the two sheets of pictures (gg_dinge_bilder.js draws them): sprays of leaves – those with a foot stand on the lower edge
  // of their cell –, blossoms
  const blatt4 = L => Object.fromEntries(L.map((k, i) => [k, [i % 4, floor(i / 4)]]));
  const LAUB = blatt4([
      'busch',
      'gross',
      'fein',
      'silber',
      'ranke',
      'bohne',
      'tomate',
      'erdbeere',
      'halme',
      'rosmarin',
      'petersilie',
      'basilikum',
      'birne',
      'efeu',
      'farn',
      'salat',
    ]),
    BLUETE = blatt4([
      'petunie',
      'petunieweiss',
      'petuniestern',
      'margerite',
      'studentenblume',
      'lobelie',
      'hortensie',
      'hortensierosa',
      'lavendel',
      'geranie',
      'geranierosa',
      'sonnenblume',
      'schnittlauch',
      'hornveilchen',
      'bohnenbluete',
      'seerose',
    ]);
  // which picture the leaves of a mound take when it says nothing, by their form; how long one leaf is there, in parts of the card; which stand on a foot
  const ZELLE = { laub: 'busch', oval: 'basilikum', feige: 'petersilie', lanze: 'silber', rund: 'basilikum' },
    BLATTLANG = { busch: 0.23, gross: 0.37, fein: 0.1, basilikum: 0.26 },
    // (pictures whose leaves all hang to their lower edge: that edge lies towards the rim of the mound)
    HAENGEND = new Set(['gross']),
    BILD = {
      petunie: 'petunie',
      petunieweiss: 'petunieweiss',
      stern: 'petuniestern',
      margerite: 'margerite',
      studenten: 'studentenblume',
    };
  for (const k of ['lobelie', 'hortensie', 'hortensierosa', 'geranie', 'geranierosa', 'sonnenblume', 'hornveilchen'])
    BILD[k] = k;
  const KUGEL = new Set(['geranie', 'geranierosa', 'hortensie', 'hortensierosa']);
  // a mound of leaves and flowers over (c, r): height h; o.bild: the picture of its leaves (LAUB; else by o.f, their form), o.gr [from, to] a leaf's size,
  // o.dicht: how many cards more or less; o.bluete: [[which (BILD), –, half its width, how many, from] …]; o.haengt: how far its rim hangs over
  function strauss(K, R, c, r, h, o) {
    const [rx, ry] = Array.isArray(r) ? r : [r, r],
      ort = (t, a, k = 1) => {
        // t 0 (top) … 1 (rim): a dome, its rim hanging over
        const e = sin((t * PI) / 2),
          ueb = max(0, t - 0.75) * 4 * (o.haengt || 0);
        return [
          c[0] + cos(a) * rx * e * k,
          c[1] + sin(a) * ry * e * k,
          c[2] + h * pow(max(0, cos((t * PI) / 2)), 0.8) - ueb * R.r(0.5, 1.2),
        ];
      },
      mitte = [c[0], c[1], c[2] - h * 0.1],
      z = o.bild || ZELLE[o.f || 'laub'],
      lang = BLATTLANG[z],
      gr = (o.gr[0] + o.gr[1]) / 2,
      L = [];
    // the dark inside of the foliage: no soil shows between the leaves
    if (o.kern !== false)
      K.kugel(o.kern || 'laubdunkel', [c[0], c[1], c[2] + h * (lang ? 0.12 : 0.02)], 1, {
        s: lang ? [rx * 0.74, ry * 0.74, h * 0.6] : [rx * 0.55, ry * 0.55, h * 0.26],
        seg: [9, 6],
      });
    if (lang) {
      // cards lie like shingles on the dome, every one turned another way
      const s = min(gr / lang, 1.2 * min(rx, ry)),
        fl =
          2 * PI * pow((pow(rx * ry, 1.6) + pow(rx * h, 1.6) + pow(ry * h, 1.6)) / 3, 0.625) +
          PI * (rx + ry) * (o.haengt || 0),
        n = max(7, Math.round(((2.5 * fl) / (s * s * 0.6)) * (o.dicht ?? 1)));
      for (let i = 0; i < n; i++) {
        const t = sqrt((i + 0.5) / n) * 1.04,
          a = i * 2.39996 + R.r(-0.25, 0.25),
          p = ort(t, a, R.r(0.84, 1.04));
        L.push([
          ...p,
          270 - (a * 180) / PI + R.r(-25, 25),
          90 * min(1, t) + R.r(-26, 26),
          s * R.r(0.8, 1.2),
          R.r(-28, 28),
          HAENGEND.has(z) ? R.r(-34, 34) : R.r(0, 360),
        ]);
      }
      K.karte('laubkarte', LAUB[z], L, { mitte });
    } else {
      // sprays that grow out of the soil: upright in the middle, leaning over the rim outside
      const n = max(6, Math.round((o.n ?? 40) * 0.36 * (o.dicht ?? 1)));
      for (let i = 0; i < n; i++) {
        const t = sqrt((i + 0.4) / n),
          a = i * 2.39996 + R.r(-0.2, 0.2);
        L.push([
          c[0] + cos(a) * rx * 0.42 * t,
          c[1] + sin(a) * ry * 0.42 * t,
          c[2] - 0.01,
          90 - (a * 180) / PI + R.r(-20, 20),
          88 - 50 * t - (o.haengt || 0) * 120 * t + R.r(-9, 9),
          hypot(h * 1.12 * (1 - 0.35 * t), max(rx, ry) * 0.72 * t) * R.r(0.88, 1.14),
          R.r(-80, 80),
        ]);
      }
      K.karte('laubkarte', LAUB[z], L, { mitte, fuss: true });
    }
    for (const [m, , g, zahl, ab] of o.bluete || []) {
      const B = [];
      for (let i = 0; i < zahl; i++) {
        const t = (ab ?? 0.05) + (1.0 - (ab ?? 0.05)) * sqrt((i + R()) / zahl),
          a = i * 2.39996 * 1.03 + g * 90,
          p = ort(t, a, 1.17),
          y = 90 - (a * 180) / PI,
          s = 2.1 * g * R.r(0.82, 1.15);
        if (o.stiel) K.rund('stiel', ort(t, a, 0.7), [p[0], p[1], p[2] + o.stiel * 0.8], 0.0013, { seg: 3 });
        // it looks up and out
        const q = [p[0], p[1], p[2] + h * 0.1 + 0.012 + (o.stiel || 0) * R.r(0.75, 1)];
        B.push([...q, y + 180, 82 * t + R.r(-16, 16), s, R.r(-14, 14), R.r(0, 360)]);
        // (a round head of many small flowers: two more across it, a ball from every side)
        if (KUGEL.has(m))
          for (const e of [0, 90]) B.push([q[0], q[1], q[2] - s * 0.12, y + e + 40, 90, s * 0.9, 0, R.r(0, 360)]);
      }
      K.karte('bluetenkarte', BLUETE[BILD[m]], B, { mitte, tief: -0.18 });
    }
  }
  // a head of lettuce: rings of round leaves, the inner ones upright
  function salat(K, R, c, r, ms) {
    const L = {};
    for (const [n, neig, g, k] of [
      [7, 12, 1, 0.5],
      [6, 38, 0.86, 0.34],
      [5, 64, 0.66, 0.16],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + neig + R.r(-0.2, 0.2),
          m = ms[floor(R() * ms.length)];
        (L[m] = L[m] || []).push([
          c[0] + cos(a) * r * k * 0.4,
          c[1] + sin(a) * r * k * 0.4,
          c[2] + 0.01 + (1 - k) * r * 0.16,
          90 - (a * 180) / PI,
          neig + R.r(-7, 7),
          r * g * R.r(0.85, 1.1),
          R.r(-10, 10),
        ]);
      }
    for (const m of Object.keys(L)) K.blatt(m, 'rund', L[m]);
  }
  // upright spikes (lavender, sage in flower): thin stems with a flower at the top
  function rispen(K, R, c, r, n, h0, h1, stiel, bl, o = {}) {
    const S = [],
      B = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        q = r * sqrt((i + 0.5) / n),
        x = c[0] + cos(a) * q,
        y = c[1] + sin(a) * q,
        h = R.r(h0, h1),
        ne = 88 - 34 * (q / r) + R.r(-6, 6),
        ya = 90 - (a * 180) / PI,
        ho = cos(rad(ne)) * h,
        ex = x + cos(a) * ho,
        ey = y + sin(a) * ho,
        ez = c[2] + sin(rad(ne)) * h;
      S.push([x, y, c[2], ya, ne, h * 1.02, 0]);
      const l = o.lang ?? 0.055;
      for (const d of [0, 90])
        B.push([ex - (ex - x) * 0.05, ey - (ey - y) * 0.05, ez - l * 0.4, ya, ne, l * R.r(0.85, 1.2), d]);
    }
    K.blatt(stiel, 'halm', S);
    K.blatt(bl, o.f || 'lanze', B);
  }
  // a small bird sitting at c (its feet), looking to the compass direction yaw of the thing's frame; F: { ruecken, bauch, kopf, wange }
  function vogel(K, c, yaw, F, o = {}) {
    const g = o.g ?? 1,
      a = rad(yaw),
      v = [sin(a), cos(a)],
      s = [cos(a), -sin(a)],
      P = (x, y, z) => [c[0] + (s[0] * x + v[0] * y) * g, c[1] + (s[1] * x + v[1] * y) * g, c[2] + z * g],
      dr = [['z', -yaw, c]],
      E = (m, x, y, z, r, sk, ne = 0, seg = [9, 6]) =>
        K.kugel(m, [c[0] + x * g, c[1] + y * g, c[2] + z * g], r * g, {
          s: sk,
          seg,
          kipp: [['x', ne, [c[0] + x * g, c[1] + y * g, c[2] + z * g]], ...dr],
        });
    E(F.ruecken, 0, -0.004, 0.052, 0.026, [0.92, 1.42, 1], 28);
    E(F.bauch, 0, 0.006, 0.046, 0.0245, [0.9, 1.22, 0.98], 32);
    E(F.kopf, 0, 0.034, 0.083, 0.0185, [0.98, 1.05, 0.95]);
    if (F.wange) for (const q of [-1, 1]) E(F.wange, q * 0.0085, 0.038, 0.0795, 0.0115, [0.7, 1, 0.8], 0, [7, 5]);
    for (const q of [-1, 1]) {
      E('schnabel', q * 0.0125, 0.0445, 0.0855, 0.0026, [1, 1, 1], 0, [5, 4]);
      E(F.fluegel || F.ruecken, q * 0.022, -0.012, 0.052, 0.022, [0.28, 1.45, 0.72], 24, [7, 5]);
      K.rund('schnabel', P(q * 0.009, 0.002, 0), P(q * 0.008, 0.0, 0.03), 0.0014 * g, { seg: 3 });
    }
    K.rund('schnabel', P(0, 0.05, 0.0815), P(0, 0.0655, 0.079), 0.0036 * g, { w2: 0.0004, seg: 5 });
    K.stab(
      F.fluegel || F.ruecken,
      P(0, -0.034, 0.04),
      P(0, -0.083, 0.016 + (o.schwanz ?? 0) * 0.03),
      0.017 * g,
      0.004 * g,
      { u: [0, 0, 1] }
    );
  }
  // a ragged patch lying on the ground – ash, trodden soil: its rim on the grass, a little higher in the middle
  function fleck(K, m, c, r, h, R, o = {}) {
    const n = o.n ?? 30,
      f1 = R() * TAU,
      f2 = R() * TAU,
      f3 = R() * TAU,
      w = o.wild ?? 0.2,
      v = [c[0], c[1], c[2] + h],
      idx = [];
    for (const [k, z] of [
      [0.45, 0.92],
      [0.78, 0.55],
      [1, 0],
    ])
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU,
          q =
            r *
            k *
            (1 +
              w * k * k * (0.45 * sin(2 * a + f1) + 0.3 * sin(3 * a + f2) + 0.22 * sin(7 * a + f3) + R.r(-0.14, 0.14)));
        v.push(c[0] + cos(a) * q, c[1] + sin(a) * q * (o.oval ?? 1), c[2] + h * (z + (k < 1 ? R.r(-0.12, 0.12) : 0)));
      }
    for (let j = 0; j < n; j++) {
      const b = (j + 1) % n;
      idx.push(0, 1 + j, 1 + b);
      for (const a of [1, 1 + n]) idx.push(a + j, a + n + j, a + n + b, a + j, a + n + b, a + b);
    }
    K.netz(m, v, idx);
    // crumbs along the rim: no line between it and the lawn
    for (let j = 0; j < (o.kruemel ?? 0); j++) {
      const i = 1 + 2 * n + floor(R() * n),
        t = R.r(0.86, 1.12),
        g = R.r(0.008, 0.02);
      K.fels(m, [c[0] + (v[i * 3] - c[0]) * t, c[1] + (v[i * 3 + 1] - c[1]) * t, c[2] + g * 0.45], g, 3 + j, {
        s: [1.2, 1, 0.75],
        det: 0,
      });
    }
  }
  return {
    fleck,
    LAUB,
    BLUETE,
    strauss,
    salat,
    rispen,
    vogel,
    TAU,
    rad,
    plus,
    minus,
    mix,
    kreuz,
    norm,
    quer,
    flaeche,
    stamm,
    scheit,
    brocken,
    mauer,
    kissen,
    rundkissen,
    polster,
    ueberwurf,
    glasForm,
    seil,
    rolle,
    halme,
    atan2,
  };
})();
