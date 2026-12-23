// ===================== natur-verweilen: one's own body as one sees it lying down or holding a book (GGKOERPER, pure) =====================
// Lying in the hammock one sees oneself: the shirt's front at the lower edge of the picture, both hands resting on it, linen trousers, the knees, bare feet
// against the sky; reading one sees one's hands. Modelled here as nets: the shirt as one cloth laid over chest and belly, its hem loose over the trousers;
// the trousers as tubes along the legs with folds where the cloth bends and hangs; feet, hands and sleeves
// as one soft body each out of rounded bones (a distance field turned into a net), their tone – heel, toes, knuckles, nails – as a place on a small colour
// ramp (uv), so that skin needs one plain material and no program of its own.
//   GGKOERPER.liegend()           { hemd, hose, haut } in the hammock's frame (x along it to the feet, y to the left, z up; loaded cloth: GGVREIN.form)
//   GGKOERPER.hand(griff)         { haut, aermel } a right hand and its sleeve in the hand's own frame (gg/gg_buch.js poses them)
// A net: { pos, nor, uv, idx }. No three, no page; the same numbers every time.
export const GGKOERPER = (() => {
  const { sin, cos, PI, sqrt, abs, max, min, pow, hypot, floor, ceil } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    misch = (a, b, k) => a + (b - a) * k,
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    };
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    ein = a => {
      const l = hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // ---------------- nets ----------------
  function normalen(pos, idx, gleich) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3,
        u = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]],
        v = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]],
        x = kreuz(u, v);
      for (const k of [a, b, c]) {
        n[k] += x[0];
        n[k + 1] += x[1];
        n[k + 2] += x[2];
      }
    }
    // the two sides of a seam share one normal
    for (const [a, b] of gleich || [])
      for (let k = 0; k < 3; k++) {
        const s = n[a * 3 + k] + n[b * 3 + k];
        n[a * 3 + k] = n[b * 3 + k] = s;
      }
    for (let i = 0; i < n.length; i += 3) {
      const l = hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l;
      n[i + 1] /= l;
      n[i + 2] /= l;
    }
    return n;
  }
  function zusammen(L) {
    const n = L.reduce((s, m) => s + m.pos.length / 3, 0),
      k = L.reduce((s, m) => s + m.idx.length, 0),
      R = {
        pos: new Float32Array(n * 3),
        nor: new Float32Array(n * 3),
        uv: new Float32Array(n * 2),
        idx: new Uint32Array(k),
      };
    let v = 0,
      i = 0;
    for (const m of L) {
      R.pos.set(m.pos, v * 3);
      R.nor.set(m.nor, v * 3);
      R.uv.set(m.uv, v * 2);
      for (let q = 0; q < m.idx.length; q++) R.idx[i + q] = m.idx[q] + v;
      v += m.pos.length / 3;
      i += m.idx.length;
    }
    return R;
  }
  // a smooth line through points (Catmull–Rom), with whatever else a point carries (numbers) running along
  function linie(P, n) {
    const out = [],
      K = Object.keys(P[0]).filter(k => k !== 'p'),
      cr = (a, b, c, d, t) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * (P.length - 1),
        j = min(P.length - 2, floor(u)),
        t = u - j,
        a = P[max(0, j - 1)],
        b = P[j],
        c = P[j + 1],
        d = P[min(P.length - 1, j + 2)],
        o = { p: [0, 1, 2].map(k => cr(a.p[k], b.p[k], c.p[k], d.p[k], t)), u: i / n };
      for (const k of K) o[k] = cr(a[k], b[k], c[k], d[k], t);
      out.push(o);
    }
    return out;
  }
  // a tube along a line: each ring an ellipse (a across, b towards `oben`), falten(w, s, u) pushes the cloth out (m); zu: closed at the ends.
  // uv in metres (round it, along it), the seam where w = 0 (away from `oben`)
  function rohr(R, oben, o = {}) {
    const seg = o.seg || 28,
      nr = R.length,
      pos = [],
      uv = [],
      idx = [],
      gleich = [];
    let s = 0;
    for (let i = 0; i < nr; i++) {
      const r = R[i],
        t = ein(minus(R[min(nr - 1, i + 1)].p, R[max(0, i - 1)].p));
      if (i) s += hypot(...minus(r.p, R[i - 1].p));
      let e = oben;
      e = ein(plus(e, t, -punkt(e, t)));
      const q = kreuz(t, e),
        um = PI * (r.a + r.b);
      for (let k = 0; k <= seg; k++) {
        const w = (k / seg) * 2 * PI,
          c = -cos(w),
          d = sin(w),
          f = o.falten ? o.falten(w, s, r.u) : 0,
          p = plus(plus(r.p, e, c * (r.b + f)), q, d * (r.a + f));
        pos.push(p[0], p[1], p[2]);
        uv.push((k / seg) * um, s);
      }
      gleich.push([i * (seg + 1), i * (seg + 1) + seg]);
      if (i)
        for (let k = 0; k < seg; k++) {
          const a = (i - 1) * (seg + 1) + k,
            b = a + 1,
            c = a + seg + 1,
            d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
    }
    const P = Float32Array.from(pos),
      I = Uint32Array.from(idx);
    return { pos: P, nor: normalen(P, I, gleich), uv: Float32Array.from(uv), idx: I };
  }
  // ---------------- a body out of rounded bones ----------------
  const zusatz = (a, b, k) => {
    const h = max(k - abs(a - b), 0) / k;
    return min(a, b) - h * h * k * 0.25;
  };
  // the distance to a bone from A to B, its radius running from ra to rb; b (optional): flattened along a direction (0…1)
  function knochen(p, B) {
    const a = B.a,
      d = B.d,
      x = p[0] - a[0],
      y = p[1] - a[1],
      z = p[2] - a[2],
      t = clamp((x * d[0] + y * d[1] + z * d[2]) * B.il, 0, 1);
    let ex = x - d[0] * t,
      ey = y - d[1] * t,
      ez = z - d[2] * t;
    if (B.f) {
      const q = (ex * B.f[0] + ey * B.f[1] + ez * B.f[2]) * B.fk;
      ex += B.f[0] * q;
      ey += B.f[1] * q;
      ez += B.f[2] * q;
    }
    return sqrt(ex * ex + ey * ey + ez * ez) - (B.ra + (B.rb - B.ra) * t);
  }
  // [A, B, ra, rb, k (how softly it runs into the rest), group, flat: [direction, factor − 1]]
  const knochenAus = L =>
    L.map(([a, b, ra, rb, k, g, f]) => {
      const d = minus(b, a),
        l = punkt(d, d);
      return { a, d, il: l > 1e-12 ? 1 / l : 0, ra, rb, k, g: g || 0, f: f ? ein(f[0]) : null, fk: f ? f[1] : 0 };
    });
  // bones of one group run softly into each other; the groups (fingers, toes) meet with a small radius only, so that they stay apart
  function feld(B, fein = 0.0035) {
    const G = new Map();
    for (const b of B) (G.get(b.g) || G.set(b.g, []).get(b.g)).push(b);
    const L = [...G.values()];
    return p => {
      let d = 1e3;
      for (const g of L) {
        let e = 1e3;
        for (const b of g) {
          const v = knochen(p, b);
          e = e > 100 ? v : zusatz(e, v, b.k);
        }
        d = d > 100 ? e : zusatz(d, e, fein);
      }
      return d;
    };
  }
  // the surface of a field in a box as a net (one point per cell the surface passes through), h the cell; ton(p, n) → [u, v] on the ramp;
  // offen(p) true: no surface there (where the sleeve or the trouser leg begins)
  function netz(f, K, h, ton, offen) {
    const n = [0, 1, 2].map(i => ceil((K[i * 2 + 1] - K[i * 2]) / h) + 1),
      V = new Float32Array(n[0] * n[1] * n[2]),
      at = (i, j, k) => (k * n[1] + j) * n[0] + i,
      p = [0, 0, 0];
    for (let k = 0; k < n[2]; k++)
      for (let j = 0; j < n[1]; j++) {
        // far from the body whole stretches of the row are outside: the distance says how many cells may be skipped
        for (let i = 0; i < n[0]; i++) {
          p[0] = K[0] + i * h;
          p[1] = K[2] + j * h;
          p[2] = K[4] + k * h;
          const v = f(p);
          V[at(i, j, k)] = v;
          const weg = floor((abs(v) - h * 1.8) / h) - 1;
          for (let q = 0; q < weg && i + 1 < n[0]; q++) V[at(++i, j, k)] = v > 0 ? 1 : -1;
        }
      }
    const pos = [],
      idx = [],
      nr = new Map();
    const E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (let k = 0; k < n[2] - 1; k++)
      for (let j = 0; j < n[1] - 1; j++)
        for (let i = 0; i < n[0] - 1; i++) {
          const c = [];
          let m = 0;
          for (let q = 0; q < 8; q++) {
            const v = V[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
            c.push(v);
            if (v < 0) m |= 1 << q;
          }
          if (m === 0 || m === 255) continue;
          let x = 0,
            y = 0,
            z = 0,
            s = 0;
          for (const [a, b] of E) {
            if (c[a] < 0 === c[b] < 0) continue;
            const t = c[a] / (c[a] - c[b]);
            x += misch(a & 1, b & 1, t);
            y += misch((a >> 1) & 1, (b >> 1) & 1, t);
            z += misch(a >> 2, b >> 2, t);
            s++;
          }
          nr.set(at(i, j, k), pos.length / 3);
          pos.push(K[0] + (i + x / s) * h, K[2] + (j + y / s) * h, K[4] + (k + z / s) * h);
        }
    const vier = (a, b, c, d, um) => {
      const A = nr.get(a),
        B = nr.get(b),
        C = nr.get(c),
        D = nr.get(d);
      if (A === undefined || B === undefined || C === undefined || D === undefined) return;
      if (um) idx.push(A, C, B, A, D, C);
      else idx.push(A, B, C, A, C, D);
    };
    for (let k = 1; k < n[2] - 1; k++)
      for (let j = 1; j < n[1] - 1; j++)
        for (let i = 1; i < n[0] - 1; i++) {
          const v = V[at(i, j, k)] < 0;
          if (v !== V[at(i + 1, j, k)] < 0)
            vier(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), !v);
          if (v !== V[at(i, j + 1, k)] < 0) vier(at(i - 1, j, k - 1), at(i, j, k - 1), at(i, j, k), at(i - 1, j, k), v);
          if (v !== V[at(i, j, k + 1)] < 0)
            vier(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), !v);
        }
    // each point pulled onto the surface, its normal from the field
    const N = new Float32Array(pos.length),
      uv = new Float32Array((pos.length / 3) * 2),
      e = h * 0.35,
      grad = q => {
        const a = [q[0] + e, q[1], q[2]],
          b = [q[0] - e, q[1], q[2]],
          c = [q[0], q[1] + e, q[2]],
          d = [q[0], q[1] - e, q[2]],
          g = [q[0], q[1], q[2] + e],
          i = [q[0], q[1], q[2] - e];
        return ein([f(a) - f(b), f(c) - f(d), f(g) - f(i)]);
      };
    for (let i = 0; i < pos.length / 3; i++) {
      let q = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]],
        g = grad(q);
      q = plus(q, g, -f(q));
      g = grad(q);
      pos[i * 3] = q[0];
      pos[i * 3 + 1] = q[1];
      pos[i * 3 + 2] = q[2];
      N[i * 3] = g[0];
      N[i * 3 + 1] = g[1];
      N[i * 3 + 2] = g[2];
      const t = ton ? ton(q, g) : [0.3, 0.5];
      uv[i * 2] = t[0];
      uv[i * 2 + 1] = t[1];
    }
    let I = idx;
    if (offen) {
      I = [];
      for (let i = 0; i < idx.length; i += 3) {
        const c = [0, 1, 2].map(q => (pos[idx[i] * 3 + q] + pos[idx[i + 1] * 3 + q] + pos[idx[i + 2] * 3 + q]) / 3);
        if (!offen(c)) I.push(idx[i], idx[i + 1], idx[i + 2]);
      }
    }
    return { pos: Float32Array.from(pos), nor: N, uv, idx: Uint32Array.from(I) };
  }
  // a net moved: M { o: origin, x, y, z: axes } (columns); mirrored in its own y when `spiegel`
  function gestellt(m, M, spiegel) {
    const pos = new Float32Array(m.pos.length),
      nor = new Float32Array(m.nor.length),
      s = spiegel ? -1 : 1;
    for (let i = 0; i < pos.length; i += 3) {
      const a = [m.pos[i], m.pos[i + 1] * s, m.pos[i + 2]],
        b = [m.nor[i], m.nor[i + 1] * s, m.nor[i + 2]];
      for (let k = 0; k < 3; k++) {
        pos[i + k] = M.o[k] + M.x[k] * a[0] + M.y[k] * a[1] + M.z[k] * a[2];
        nor[i + k] = M.x[k] * b[0] + M.y[k] * b[1] + M.z[k] * b[2];
      }
    }
    const idx = m.idx.slice();
    if (spiegel)
      for (let i = 0; i < idx.length; i += 3) {
        const t = idx[i + 1];
        idx[i + 1] = idx[i + 2];
        idx[i + 2] = t;
      }
    return { pos, nor, uv: m.uv.slice(), idx };
  }
  // ---------------- the colour ramp of the skin: u 0 … 1 (gg/gg_verweilen_matte.js paints it) ----------------
  // 0.08 pale (sole, inside of a finger) · 0.35 the skin · 0.6 warmer (knuckles, heel, toes) · 0.9 a nail
  const TON = { hell: 0.08, haut: 0.35, warm: 0.62, nagel: 0.93 };
  // ---------------- a nail: a small curved plate on the end of a finger or a toe ----------------
  // g: { b the tip's middle, d the way the finger points, n the way the nail looks, r the finger's radius there, lang, breit (in radii) }
  function nagel(g) {
    const NU = 8,
      NV = 8,
      pos = [],
      uv = [],
      idx = [],
      n = ein(plus(g.n, g.d, -punkt(g.n, g.d))),
      q = kreuz(n, g.d),
      lang = (g.lang || 2.0) * g.r,
      breit = g.breit || 0.8;
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1,
          v = j / NV,
          // rounder at its root and at its free edge than at the sides
          rand = pow(1 - pow(abs(v * 2 - 1), 3.2), 0.32),
          w = u * rand * breit * 1.16,
          l = (g.vor ?? 0.55) * g.r - lang * (1 - v),
          // it follows the finger round and sinks at its front end
          h = g.r * (1.035 - 0.17 * pow(v, 4) - 0.03 * (1 - v)) + (abs(u) > 0.99 || j === 0 ? -0.0007 : 0);
        const p = plus(plus(plus(g.b, g.d, l), n, cos(w) * h), q, sin(w) * h);
        pos.push(p[0], p[1], p[2]);
        // the pale moon at its root, the light rim in front
        uv.push(j === 0 || j === NV ? 0.97 : j === 1 ? 0.95 : 0.9, 0.5);
        if (i && j) {
          const a = (j - 1) * (NU + 1) + i - 1;
          idx.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1);
        }
      }
    const P = Float32Array.from(pos),
      I = Uint32Array.from(idx);
    let N = normalen(P, I);
    // whichever way round the net was laid: a nail looks outwards
    if (
      punkt(
        [N[(NU / 2 + 4 * (NU + 1)) * 3], N[(NU / 2 + 4 * (NU + 1)) * 3 + 1], N[(NU / 2 + 4 * (NU + 1)) * 3 + 2]],
        n
      ) < 0
    ) {
      for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
      N = normalen(P, I);
    }
    // (at root and tip a row runs together in one point: its outermost corner has no face of its own)
    for (let i = 0; i < N.length; i += 3) if (!(N[i] || N[i + 1] || N[i + 2])) N.set(n, i);
    return { pos: P, nor: N, uv: Float32Array.from(uv), idx: I };
  }
  // ---------------- a foot ----------------
  // its own frame: x from the heel to the toes, y towards the little toe, z up the shin; the sole at z = 0. A left foot is its mirror image
  const ZEHEN = [
    // [from, to, r0, r1, nail]
    [[0.192, -0.03, 0.024], [0.243, -0.034, 0.019], 0.0148, 0.0128],
    [[0.196, -0.007, 0.023], [0.247, -0.0095, 0.0165], 0.0098, 0.0086],
    [[0.19, 0.0085, 0.021], [0.237, 0.0095, 0.0155], 0.0092, 0.0081],
    [[0.182, 0.0225, 0.019], [0.2235, 0.0275, 0.0145], 0.0088, 0.0077],
    [[0.17, 0.035, 0.0165], [0.2035, 0.0435, 0.0125], 0.0086, 0.0073],
  ];
  function fuss(h = 0.0042) {
    const L = [
      [[0.032, 0, 0.034], [0.06, 0.002, 0.04], 0.032, 0.033, 0.03],
      // along the outer and the inner edge to the balls
      [[0.05, 0.008, 0.032], [0.165, 0.028, 0.02], 0.029, 0.019, 0.03],
      [[0.06, -0.008, 0.046], [0.18, -0.026, 0.026], 0.028, 0.0215, 0.03],
      // across the balls
      [[0.183, -0.028, 0.025], [0.165, 0.032, 0.0185], 0.0215, 0.0165, 0.026],
      // the instep from the ankle down to the toes
      [[0.066, -0.003, 0.082], [0.165, -0.008, 0.032], 0.034, 0.0215, 0.032],
      // the ankle and the shin
      [[0.052, 0, 0.078], [0.052, -0.001, 0.13], 0.0335, 0.0305, 0.03],
      [[0.052, -0.001, 0.13], [0.056, 0, 0.27], 0.0305, 0.0375, 0.02],
      // the tendon, the two ankle bones
      [[0.02, 0, 0.05], [0.026, 0, 0.13], 0.016, 0.0115, 0.024],
      [[0.058, -0.029, 0.088], [0.055, -0.027, 0.095], 0.0125, 0.0115, 0.014],
      [[0.046, 0.029, 0.077], [0.044, 0.0275, 0.088], 0.0115, 0.0105, 0.014],
    ];
    ZEHEN.forEach(([a, b, r0, r1], i) => {
      const m = plus(a, minus(b, a), 0.55);
      m[2] += i ? 0.0042 : 0.0016; // toes arch a little
      // the toe grows out of the ball …
      L.push([[a[0] - 0.026, a[1] * 0.92, a[2]], a, r0 * 1.05, r0, 0.016]);
      // … and is a finger of its own in front of it
      L.push([a, m, r0, r0 * 0.95, 0.008, i + 1]);
      L.push([m, b, r0 * 0.95, r1, 0.006, i + 1, [[0, 0, 1], 0.22]]);
    });
    const f = feld(knochenAus(L), 0.0055);
    const ton = (p, n) => {
      let u = TON.haut;
      // the sole and the heel are paler, the balls and the toes' tips warmer
      u = misch(u, TON.hell, glatt(-0.2, -0.85, n[2]) * 0.8);
      const ferse = glatt(0.05, 0.0, p[0]) * glatt(0.07, 0.03, p[2]);
      u = misch(u, TON.warm, ferse * 0.7);
      u = misch(u, TON.warm, 0.6 * glatt(0.2, 0.235, p[0]));
      u = misch(u, TON.warm, 0.5 * max(0, 1 - hypot(p[0] - 0.186, (p[1] + 0.045) * 1.2, p[2] - 0.026) / 0.02));
      return [u, 0.5];
    };
    const naegel = ZEHEN.map(([a, b, , r1], i) =>
      nagel({
        b,
        d: ein(minus(b, a)),
        n: [0, 0, 1],
        r: r1 * (i ? 0.9 : 0.92),
        lang: i ? 1.45 : 1.75,
        breit: 0.82,
        vor: 0.72,
      })
    );
    return zusammen([netz(f, [-0.012, 0.268, -0.062, 0.066, -0.006, 0.236], h, ton, c => c[2] > 0.225), ...naegel]);
  }
  // ---------------- a hand ----------------
  // its own frame: x from the wrist to the finger tips, y to the thumb, z out of its back; a right hand (the left one is its mirror image).
  // griff: { finger: [[bend 1, 2, 3 (°), spread (°)] × 4 from the index finger], daumen: [out, down, bend 1, bend 2 (°)], arm: length of the
  // bare forearm (m), h: cell } – a bend goes towards the palm
  const FINGER = [
    // [knuckle, bones, radii]
    [
      [0.092, 0.0275, 0.0005],
      [0.046, 0.0275, 0.023],
      [0.0102, 0.0092, 0.0084, 0.0072],
    ],
    [
      [0.0955, 0.0065, 0.003],
      [0.0505, 0.0315, 0.024],
      [0.0104, 0.0094, 0.0085, 0.0073],
    ],
    [
      [0.0905, -0.0135, 0.0015],
      [0.047, 0.0295, 0.0235],
      [0.0099, 0.0089, 0.0081, 0.007],
    ],
    [
      [0.082, -0.0315, -0.0025],
      [0.037, 0.022, 0.0205],
      [0.0088, 0.0079, 0.0072, 0.0062],
    ],
  ];
  function hand(griff = {}) {
    const r = PI / 180,
      fing = griff.finger || [
        [22, 24, 12, 4],
        [26, 26, 13, 0],
        [28, 28, 14, -4],
        [30, 30, 15, -10],
      ],
      dau = griff.daumen || [38, 26, 14, 18],
      L = [
        // the wrist and the palm: flat, running out to the four knuckles
        [[-0.012, 0, -0.002], [0.03, 0.002, -0.001], 0.0255, 0.0245, 0.02, 0, [[0, 0, 1], 0.5]],
        [[0.02, 0.012, -0.002], [0.09, 0.0265, -0.004], 0.0165, 0.0125, 0.022],
        [[0.02, 0.003, -0.001], [0.0925, 0.0065, -0.002], 0.0175, 0.013, 0.022],
        [[0.02, -0.006, -0.002], [0.088, -0.013, -0.003], 0.0165, 0.0125, 0.022],
        [[0.018, -0.014, -0.004], [0.079, -0.0305, -0.006], 0.0155, 0.0115, 0.022],
        // the ball of the little finger
        [[0.02, -0.018, -0.012], [0.062, -0.028, -0.011], 0.0135, 0.0105, 0.022],
      ],
      naegel = [];
    FINGER.forEach(([m, l, ra], i) => {
      const [b1, b2, b3, sp] = fing[i];
      let a = 0,
        p = m;
      const c = cos(sp * r),
        s = sin(sp * r);
      // the knuckle
      L.push([plus(m, [-0.008, 0, 0]), plus(m, [0.004, 0, 0]), ra[0], ra[0], 0.012]);
      [b1, b2, b3].forEach((b, k) => {
        a += b * r;
        const d = [cos(a) * c, cos(a) * s, -sin(a)],
          q = plus(p, d, l[k]);
        L.push([p, q, ra[k], ra[k + 1], 0.0032, i + 1]);
        if (k === 2) naegel.push({ b: q, d, n: [sin(a) * c, sin(a) * s, cos(a)], r: ra[3] });
        p = q;
      });
    });
    // the thumb: its base in the palm, the ball of the thumb, two joints
    {
      // (or the thumb given by the places of its joints: griff.gelenke [knuckle, joint, tip], its nail looking to griff.nagel)
      const G3 = griff.gelenke,
        [aus, tief, b1, b2] = dau,
        ri = (w, t) => [cos(w * r) * cos(t * r), sin(w * r) * cos(t * r), -sin(t * r)],
        a = [0.022, 0.0165, -0.009],
        d1 = G3 ? ein(minus(G3[0], [0.022, 0.0165, -0.009])) : ri(aus, tief),
        m = G3 ? G3[0] : plus(a, d1, 0.047),
        d2 = ri(aus - b1, tief + b1 * 0.25),
        g = G3 ? G3[1] : plus(m, d2, 0.0345),
        d3 = G3 ? ein(minus(G3[2], G3[1])) : ri(aus - b1 - b2, tief + (b1 + b2) * 0.25),
        e = G3 ? G3[2] : plus(g, d3, 0.027);
      L.push([a, m, 0.0185, 0.0128, 0.024]);
      L.push([[0.03, 0.008, -0.011], plus(a, d1, 0.03), 0.015, 0.0135, 0.02]);
      L.push([plus(a, d1, 0.028), m, 0.0132, 0.0118, 0.01, 9]);
      L.push([m, g, 0.0118, 0.0104, 0.0035, 9]);
      L.push([g, e, 0.0106, 0.0085, 0.0035, 9]);
      // the nail looks away from the palm's middle: across the thumb's bend
      const n = griff.nagel || ein(plus([0, 0, 0.9], ein(kreuz(kreuz(d1, d3), d3)), 0.45));
      naegel.push({ b: e, d: d3, n: ein(plus(n, d3, -punkt(n, d3))), r: 0.0088, daumen: true });
    }
    const arm = griff.arm ?? 0.09;
    L.push([[-0.012, 0, -0.002], [-0.075, 0, -0.002], 0.0255, 0.0285, 0.03, 0, [[0, 0, 1], 0.34]]);
    if (arm > 0.075)
      L.push([
        [-0.075, 0, -0.002],
        [-arm, 0, -0.004],
        0.0285,
        0.0285 + (arm - 0.075) * 0.075,
        0.03,
        0,
        [[0, 0, 1], 0.22],
      ]);
    // the bone at the wrist on the little finger's side
    L.push([[-0.016, -0.019, 0.007], [-0.024, -0.018, 0.007], 0.0095, 0.0095, 0.016]);
    const B = knochenAus(L),
      f = feld(B, 0.0045),
      K = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const b of B)
      for (const [p, ra] of [
        [b.a, b.ra],
        [plus(b.a, b.d), b.rb],
      ])
        for (let i = 0; i < 3; i++) {
          K[i * 2] = min(K[i * 2], p[i] - ra - 0.012);
          K[i * 2 + 1] = max(K[i * 2 + 1], p[i] + ra + 0.012);
        }
    const h = griff.h || 0.0036,
      ton = (p, n) => {
        let u = TON.haut;
        // the palm paler, the knuckles and the finger tips warmer
        u = misch(u, TON.hell, glatt(0.1, -0.7, n[2]) * 0.6 * glatt(-0.03, 0.02, p[0]));
        for (const [m] of FINGER)
          u = misch(
            u,
            TON.warm,
            0.55 * max(0, 1 - hypot(p[0] - m[0], p[1] - m[1], (p[2] - m[2] - 0.01) * 1.2) / 0.012)
          );
        for (const g of naegel) {
          const q = minus(p, g.b),
            l = punkt(q, g.d),
            hoch = punkt(q, g.n),
            s = hypot(...plus(plus(q, g.d, -l), g.n, -hoch));
          if (l > -0.03 && hypot(...q) < 0.03) u = misch(u, TON.warm, 0.4 * glatt(-0.016, 0.0, l));
        }
        return [u, 0.5];
      };
    return zusammen([
      netz(f, K, h, ton, c => c[0] < -arm + 0.004),
      ...naegel.map(g =>
        nagel({ b: g.b, d: g.d, n: g.n, r: g.r, lang: g.daumen ? 1.95 : 1.9, breit: g.daumen ? 0.86 : 0.8, vor: 0.62 })
      ),
    ]);
  }
  // ---------------- lying in the hammock ----------------
  // a fold: a soft ridge with a sharp valley beside it
  const falte = x => {
    const s = sin(x);
    return 1 - pow(abs(s), 0.55);
  };
  // where the parts of the body lie (m; the head at x −0.62): the right leg a little bent, the left one stretched, the feet fallen outwards
  const LAGE_K = {
    auge: [-0.63, 0, 0.985],
    beine: [
      // y > 0: the left one
      {
        huefte: [0.045, 0.088, 0.748],
        knie: [0.462, 0.108, 0.79],
        knoechel: [0.868, 0.092, 0.884],
        aussen: 24,
        neig: 26,
        spiegel: false,
      },
      {
        huefte: [0.045, -0.088, 0.75],
        knie: [0.442, -0.122, 0.868],
        knoechel: [0.842, -0.098, 0.878],
        aussen: 15,
        neig: 19,
        spiegel: true,
      },
    ],
  };
  function hosenbein(B, seite) {
    const H = B.huefte,
      K = B.knie,
      A = B.knoechel,
      v = (a, b, k) => plus(a, minus(b, a), k),
      R = linie(
        [
          { p: plus(H, [-0.09, -H[1] * 0.35, 0.004]), a: 0.108, b: 0.098 },
          { p: H, a: 0.1, b: 0.094 },
          { p: v(H, K, 0.34), a: 0.088, b: 0.082 },
          { p: v(H, K, 0.72), a: 0.074, b: 0.07 },
          { p: plus(K, [0, 0, 0.006]), a: 0.066, b: 0.066 },
          { p: v(K, A, 0.3), a: 0.07, b: 0.06 },
          { p: v(K, A, 0.58), a: 0.068, b: 0.054 },
          { p: v(K, A, 0.76), a: 0.066, b: 0.05 },
        ],
        58
      ),
      lang = 0.84;
    return rohr(R, [0, 0, 1], {
      seg: 36,
      falten: (w, s, u) => {
        // w = π is the upper side; ph 0 on top
        const ph = w - PI,
          oben = 0.5 + 0.5 * cos(ph),
          x = s / lang;
        // pulled from the crotch over the thigh: long flat folds running outwards
        const zug = glatt(0.42, 0.08, x) * falte((s * 26 + ph * 2.1 * seite + 0.5) * 1.0) * (0.35 + 0.65 * oben);
        // the bent knee: short folds in its hollow, a smooth cap on top
        const knie = Math.exp(-pow((x - 0.55) / 0.085, 2)) * falte(s * 62 + sin(ph * 2) * 0.9) * (1 - oben * 0.72);
        // down the shin the cloth hangs: wide soft waves along the leg
        const haengt = glatt(0.58, 0.8, x) * (0.5 + 0.5 * sin(ph * 3 + s * 9 + seite)) * (1 - 0.35 * oben);
        const quer = glatt(0.66, 0.95, x) * falte(s * 38 + ph * 0.8 + seite * 1.3) * 0.7;
        // the hem, turned up twice
        const saum = u > 0.945 ? 0.0045 : u > 0.925 ? 0.0015 : 0;
        return 0.0075 * zug + 0.0065 * knie + 0.009 * haengt + 0.004 * quer + saum;
      },
    });
  }
  // a smooth curve through [x, value] pairs, x rising: slopes from the neighbours, flat beyond both ends
  const kurve = P => {
    const m = P.map((p, i) => {
      const a = P[max(0, i - 1)],
        b = P[min(P.length - 1, i + 1)];
      return (b[1] - a[1]) / (b[0] - a[0]);
    });
    return x => {
      if (x <= P[0][0]) return P[0][1];
      let i = 1;
      while (i < P.length && P[i][0] < x) i++;
      if (i === P.length) return P[i - 1][1];
      const a = P[i - 1],
        b = P[i],
        h = b[0] - a[0],
        t = (x - a[0]) / h,
        t2 = t * t,
        t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * a[1] +
        (t3 - 2 * t2 + t) * h * m[i - 1] +
        (3 * t2 - 2 * t3) * b[1] +
        (t3 - t2) * h * m[i]
      );
    };
  };
  // a soft rounded ridge once every 2π, narrower with a higher k (falte has a crease on its back: too sharp for a shirt lying loose)
  const welle = (x, k = 3) => pow(0.5 + 0.5 * cos(x), k);
  // ---------------- the shirt: one cloth laid over chest, belly and the top of the trousers ----------------
  // On its back a body is flat and wide: the front runs nearly level, the sides go down into the hammock. The hem hangs loose over the trousers, farther
  // out than they are all the way round (a unit test measures it), so the two never cut through each other.
  const HEMD = (() => {
    const oben = kurve([
        [-0.69, 0.838],
        [-0.62, 0.862],
        [-0.54, 0.878],
        [-0.43, 0.886],
        [-0.32, 0.882],
        [-0.2, 0.872],
        [-0.08, 0.867],
        [0.03, 0.869],
        [0.1, 0.875],
      ]),
      breit = kurve([
        [-0.69, 0.05],
        [-0.655, 0.07],
        [-0.62, 0.135],
        [-0.56, 0.168],
        [-0.45, 0.176],
        [-0.3, 0.168],
        [-0.17, 0.172],
        [-0.06, 0.19],
        [0.03, 0.204],
        [0.1, 0.208],
      ]),
      mitte = kurve([
        [-0.69, 0.83],
        [-0.6, 0.8],
        [-0.45, 0.78],
        [-0.2, 0.766],
        [0.1, 0.76],
      ]),
      eckig = kurve([
        [-0.5, 2.4],
        [-0.2, 2.6],
        [0.02, 3],
      ]);
    // the body's surface: x along it, t across (0 the middle, ±1 its widest line, beyond that round to the back)
    const flaeche = (x, t) => {
      const s = sin((PI / 2) * t),
        n = eckig(x),
        c = mitte(x);
      return [x, breit(x) * s, c + (abs(t) > 1 ? -1 : 1) * (oben(x) - c) * pow(max(0, 1 - pow(abs(s), n)), 1 / n)];
    };
    const e = 0.004,
      senkrecht = (x, t) =>
        ein(kreuz(minus(flaeche(x + e, t), flaeche(x - e, t)), minus(flaeche(x, t + e), flaeche(x, t - e))));
    // the hem: longer in the middle than at the sides, a little uneven
    const saum = t => 0.076 - 0.05 * min(1, t * t) - 0.06 * max(0, abs(t) - 1) + 0.003 * sin(t * 8 + 0.6);
    // where the arms lie the cloth is pressed flat
    const ruht = (x, y) => {
      let k = 1;
      for (const A of ARME) {
        const v = [A.finger[0] - A.ellbogen[0], A.finger[1] - A.ellbogen[1]],
          l = v[0] * v[0] + v[1] * v[1],
          q = clamp(((x - A.ellbogen[0]) * v[0] + (y - A.ellbogen[1]) * v[1]) / l, 0, 1);
        k = min(k, glatt(0.025, 0.07, hypot(x - A.ellbogen[0] - v[0] * q, y - A.ellbogen[1] - v[1] * q)));
      }
      return 0.2 + 0.8 * k;
    };
    // loose linen: long folds from the arm pits down to the belly, waves that end in the hem, all of it softly uneven. Always outwards (m)
    const falten = (x, t) => {
      const v = abs(t),
        s = t < 0 ? -1 : 1,
        y = breit(x) * sin((PI / 2) * t);
      const schraeg =
          welle(2 * PI * (1.55 * v + 2.5 * (x + 0.42)) + 0.7 * sin(9 * x + s) + (s > 0 ? 0.5 : 1.7), 4) *
          glatt(0.12, 0.34, v) *
          glatt(-0.56, -0.4, x) *
          glatt(0.06, -0.1, x),
        haengt =
          welle(2 * PI * (2.3 * t + 0.16 * sin(10 * x) + 0.21), 2) *
          glatt(-0.16, 0.05, x) *
          (0.45 + 0.55 * glatt(0.1, 0.4, v)),
        weich = 0.5 + 0.5 * sin(x * 21 + t * 3.7 + 0.7) * sin(x * 9.1 - t * 6.3 + 0.4),
        // the front is held by its buttons and stands up a little between them
        knoepft = (0.5 - 0.5 * cos((2 * PI * (x + 0.46)) / 0.085)) * glatt(0.3, 0.04, v) * glatt(-0.52, -0.44, x);
      return (0.0125 * schraeg + 0.0095 * haengt + 0.0065 * weich + 0.0032 * knoepft) * ruht(x, y);
    };
    // the cloth itself, `mehr` metres over its own surface
    const punktAuf = (x, t, mehr = 0) => plus(flaeche(x, t), senkrecht(x, t), falten(x, t) + mehr);
    // how far out a point lies: 0 the body's axis, 1 the cloth, more outside
    const innen = ([x, y, z]) => {
      const n = eckig(x),
        c = mitte(x);
      return pow(pow(abs(y) / breit(x), n) + pow(abs(z - c) / (oben(x) - c), n), 1 / n);
    };
    return { flaeche, senkrecht, saum, falten, punktAuf, innen, breit, mitte };
  })();
  function hemd() {
    const VON = -0.69,
      NT = 54,
      NX = 62,
      WEIT = 1.42,
      // the last centimetres: the seam's stitched line, the edge, the edge turned under (from the hem, over the cloth)
      ENDE = [
        [0.0145, 0],
        [0.012, -0.0011],
        [0.0095, 0.0006],
        [0.0015, 0.0009],
        [0, -0.0006],
        [0.0012, -0.0058],
      ];
    const reihen = t => {
      const bis = HEMD.saum(t),
        L = [];
      for (let i = 0; i <= NX; i++) L.push([VON + (bis - 0.02 - VON) * (i / NX), 0]);
      for (const [d, m] of ENDE) L.push([bis - d, m]);
      return L;
    };
    // a cloth over the columns T (each { t, m: metres over the shirt })
    const bahn = T => {
      const pos = [],
        uv = [],
        idx = [],
        n = T.length,
        S = T.map(c => reihen(c.t)),
        nr = S[0].length;
      for (let i = 0; i < nr; i++)
        for (let k = 0; k < n; k++) {
          const [x, m] = S[k][i];
          pos.push(...HEMD.punktAuf(x, T[k].t, m + (T[k].m || 0)));
          uv.push(T[k].t * 0.26 + 0.5, x);
          if (i && k) {
            const a = (i - 1) * n + k - 1;
            idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
          }
        }
      const P = Float32Array.from(pos),
        I = Uint32Array.from(idx);
      return { pos: P, nor: normalen(P, I), uv: Float32Array.from(uv), idx: I };
    };
    const T = [];
    for (let k = 0; k <= NT; k++) T.push({ t: WEIT * ((2 * k) / NT - 1) });
    const H = bahn(T);
    // the front with its buttons: a double strip three centimetres wide, both edges stitched
    H.leiste = bahn(
      [
        [-0.0152, -0.0008],
        [-0.0147, 0.0016],
        [-0.0122, 0.0012],
        [-0.0098, 0.002],
        [0.0098, 0.002],
        [0.0122, 0.0012],
        [0.0147, 0.0016],
        [0.0152, -0.0008],
      ].map(([y, m]) => ({ t: (2 / PI) * Math.asin(y / 0.18), m }))
    );
    return H;
  }
  // where the buttons of the shirt sit, down the front strip: frames for gestellt (z out of the cloth)
  const knoepfe = () =>
    [-0.46, -0.375, -0.29, -0.205, -0.12, -0.035, 0.045].map(l => {
      const z = HEMD.senkrecht(l, 0),
        y = ein(kreuz(z, [1, 0, 0]));
      return { o: HEMD.punktAuf(l, 0, 0.002), x: kreuz(y, z), y, z };
    });
  // a button of horn, 12 mm: a round rim, a shallow dish, four holes. uv x: 0.5 the horn, 0.9 a hole
  function knopf() {
    const dreh = (x, y, R, seg, u) => {
      const pos = [],
        uv = [],
        idx = [];
      R.forEach(([h, a], i) => {
        for (let k = 0; k < seg; k++) {
          const w = (k / seg) * 2 * PI,
            o = (i - 1) * seg,
            n = (k + 1) % seg;
          pos.push(x + cos(w) * a, y + sin(w) * a, h);
          uv.push(u, 0.5);
          if (i) idx.push(o + k, o + n, o + seg + k, o + n, o + seg + n, o + seg + k);
        }
      });
      const P = Float32Array.from(pos),
        I = Uint32Array.from(idx);
      return { pos: P, nor: normalen(P, I), uv: Float32Array.from(uv), idx: I };
    };
    const HORN = [
        [0, 0.0053],
        [0.0012, 0.006],
        [0.0023, 0.0058],
        [0.0027, 0.0049],
        [0.0021, 0.004],
        [0.0019, 0.0001],
      ],
      LOCH = [
        [0.0019, 0.00085],
        [0.0021, 0.0001],
      ],
      L = [dreh(0, 0, HORN, 18, 0.5)];
    for (const a of [-1, 1]) for (const b of [-1, 1]) L.push(dreh(a * 0.0014, b * 0.0014, LOCH, 7, 0.9));
    return zusammen(L);
  }
  function fussAn(F, B) {
    const r = PI / 180,
      s = ein(minus(B.knie, B.knoechel)), // up the shin
      z = ein(plus(s, [0, 0, 0.0])),
      // the toes point up, leaning away from the shin by `neig`, the foot fallen outwards by `aussen`
      seite = B.spiegel ? -1 : 1,
      a = B.aussen * r,
      hoch = ein(plus([0, 0, 1], z, -punkt([0, 0, 1], z))),
      quer = kreuz(z, hoch),
      zehen0 = ein(
        plus(
          hoch.map(v => v * cos(a)),
          quer,
          sin(a) * seite * (quer[1] > 0 ? 1 : -1)
        )
      ),
      n = B.neig * r,
      x = ein(
        plus(
          zehen0.map(v => v * cos(n)),
          z,
          -sin(n)
        )
      ),
      z1 = ein(plus(z, x, -punkt(z, x))),
      y = kreuz(z1, x),
      // the ankle's joint sits at (0.052, 0, 0.085) of the foot
      g = [0.052, 0, 0.085];
    return gestellt(F, { o: plus(plus(B.knoechel, x, -g[0]), z1, -g[2]), x, y, z: z1 }, B.spiegel);
  }
  // ---------------- both arms: the elbows beside one in the cloth, the hands resting on the belly ----------------
  // hand: the wrist seen from above, weg: the way the forearm points; the right hand lies low, the left one higher up, across
  const ARME = [
    {
      hand: [-0.046, -0.074],
      weg: [0.62, 0.78],
      schulter: [-0.475, -0.17, 0.808],
      spiegel: false,
      finger3: [
        [11, 21, 12, 4],
        [12, 22, 12, 0],
        [14, 24, 13, -4],
        [17, 26, 14, -9],
      ],
      daumen: [34, 2, 12, 16],
    },
    {
      hand: [-0.178, 0.022],
      weg: [0.2, -0.98],
      schulter: [-0.475, 0.17, 0.808],
      spiegel: true,
      finger3: [
        [18, 30, 16, 2.5],
        [21, 33, 17, -0.5],
        [24, 35, 18, -4],
        [28, 37, 18, -8],
      ],
      daumen: [28, 4, 14, 18],
    },
  ].map(A => {
    const l = hypot(...A.weg),
      w = A.weg.map(v => v / l);
    return Object.assign(A, {
      weg: w,
      ellbogen: [A.hand[0] - w[0] * 0.245, A.hand[1] - w[1] * 0.245, 0.868],
      finger: [A.hand[0] + w[0] * 0.17, A.hand[1] + w[1] * 0.17],
    });
  });
  // the sleeve, rolled up over the elbow: a soft body round two bones, so that its bend stays round, with creases running out of the crook of the arm
  function aermel(S, E, x) {
    const LANG = 0.088, // from the elbow to the end of the sleeve
      R = [0.054, 0.0445, 0.0418],
      o = minus(E, S),
      lo = hypot(...o),
      d1 = ein(o),
      C = plus(E, x, LANG),
      hoch = d => ein(plus([0, 0, 1], d, -d[2])),
      e1 = hoch(d1),
      q1 = kreuz(d1, e1),
      e2 = hoch(x),
      q2 = kreuz(x, e2),
      // the crook of the arm: into the bend, and across it in the arm's plane
      innen = ein(minus(x, d1)),
      quer = ein(plus(d1, innen, -punkt(d1, innen))),
      // where on the arm: [metres from the shoulder, angle round it (0 on top)]
      ort = p => {
        const v = minus(p, S),
          w = minus(p, E),
          a = punkt(v, d1),
          b = punkt(w, x);
        return b > a - lo && b > 0
          ? [lo + b, Math.atan2(punkt(w, q2), punkt(w, e2))]
          : [a, Math.atan2(punkt(v, q1), punkt(v, e1))];
      },
      f = p => {
        const v = minus(p, S),
          w = minus(p, E),
          a = clamp(punkt(v, d1) / lo, 0, 1),
          b = clamp(punkt(w, x) / LANG, 0, 1.3),
          A = hypot(...plus(v, d1, -a * lo)) - misch(R[0], R[1], a),
          B = hypot(...plus(w, x, -b * LANG)) - misch(R[1], R[2], min(1, b)),
          d = zusatz(A, B, 0.032);
        if (abs(d) > 0.02) return d;
        const [s, ang] = ort(p),
          r = hypot(...w),
          ph = Math.atan2(punkt(w, quer), punkt(w, innen));
        return (
          d -
          0.0045 * welle(ph * 7 + 0.8, 2) * glatt(0.076, 0.048, r) * glatt(2.4, 1.3, abs(ph)) -
          0.0035 * welle(ang * 2 + s * 21, 2) * glatt(lo, lo - 0.08, s)
        );
      },
      K = [0, 1, 2].flatMap(i => [
        min(S[i] - 0.075, E[i] - 0.066, C[i] - 0.062),
        max(S[i] + 0.075, E[i] + 0.066, C[i] + 0.062),
      ]),
      zu = p => max(f(p), punkt(minus(p, C), x) + 0.014),
      N = netz(zu, K, 0.0098, p => {
        const [s, ang] = ort(p);
        return [0.5 + ang * 0.05, s];
      });
    // the cuff: turned up twice, a band of its own with round edges, closing in towards the skin
    const M = [
      [-0.0345, 0.0385],
      [-0.0338, 0.0442],
      [-0.0315, 0.0456],
      [-0.004, 0.0458],
      [-0.0012, 0.045],
      [0, 0.0428],
      [0.0006, 0.026],
    ].map(([l, r], i) => ({ p: plus(C, x, l), a: r, b: r * 0.97, u: i / 6 }));
    return zusammen([N, rohr(M, [0, 0, 1], { seg: 32 })]);
  }
  function arm(A) {
    const wo = HEMD.flaeche(A.hand[0], (2 / PI) * Math.asin(A.hand[1] / HEMD.breit(A.hand[0]))),
      W = [A.hand[0], A.hand[1], wo[2] + 0.028],
      x = ein(minus(W, A.ellbogen)),
      z = ein(plus([0, 0, 1], x, -x[2])),
      H = hand({ finger: A.finger3, daumen: A.daumen, arm: 0.2, h: 0.0056 });
    return { haut: gestellt(H, { o: W, x, y: kreuz(z, x), z }, A.spiegel), aermel: aermel(A.schulter, A.ellbogen, x) };
  }
  let LIEGT = null;
  function liegend() {
    if (LIEGT) return LIEGT;
    const F = fuss(0.006),
      H = hemd(),
      A = ARME.map(arm),
      B = LAGE_K.beine;
    const fuesse = zusammen(B.map(b => fussAn(F, b)));
    LIEGT = {
      hemd: zusammen([H, H.leiste, ...A.map(a => a.aermel)]),
      knoepfe: knoepfe(),
      hose: zusammen([hosenbein(B[0], 1), hosenbein(B[1], -1)]),
      haut: zusammen([fuesse, ...A.map(a => a.haut)]),
      // (the arms for themselves: they are not there while the hands hold a book)
      ohneArm: { hemd: H.idx.length + H.leiste.idx.length, haut: fuesse.idx.length },
      auge: LAGE_K.auge.slice(),
    };
    return LIEGT;
  }
  return {
    rohr,
    linie,
    netz,
    feld,
    knochenAus,
    normalen,
    zusammen,
    gestellt,
    fuss,
    hand,
    liegend,
    knopf,
    TON,
    HEMD,
    LAGE: LAGE_K,
  };
})();
if (typeof window !== 'undefined') window.GGKOERPER = GGKOERPER;
