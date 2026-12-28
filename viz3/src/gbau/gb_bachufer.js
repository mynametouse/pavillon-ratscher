// ===================== natur-bach: the banks of the brook – stones, herbs, water plants, where a thing takes its place there (GBUFER, pure) =====================
// Falko, 22.12.2026: „Ich möchte auch am Bach entlang schön gestalten können, Steingarten, vielleicht und Dekomöglichkeiten, Kräutergarten, all das.“
// What the types of gb_mehr_bach.js are made of. A thing at the bank lies in its own frame as every planned thing: x along the brook (upstream), y
// towards the water (its front), z up; the brook's middle runs along x at y = o.d / 2 + vorn.
//   GBUFER.ort(T, o, x, y)      where a thing of this type takes its place at the brook: { x, y, az, t, a } or null (too far, no brook)
//   GBUFER.da()                 is there a brook with a bank at all? Without one nothing springs anywhere: a thing stands where it is put
//   GBUFER.prof(a)              the bank's height at the distance a from the brook's middle (0: the meadow)
//   GBUFER.netz(p)              the triangles of a part with p.u (made here): { pos, nor, uv, col, fuss, n } in three's frame (x, up, −y);
//                               fuss: per point the place whose ground it stands on (a stone stays a stone on the slope), NaN: its own place
//   GBUFER.stand(q)             the height a foot stands for: the ground there – or the water, or the meadow above the bank
//   GBUFER.pflanzen             the kinds: { id: { name, h, r, wo, … } }
//   GBUFER.rat(…)               what the adviser says about it
// Deterministic: the same options always build the same thing. Colours are linear, colour = what the light finds there (0 … 1).
import { GBFORM } from './gb_form.js';
import { GBUFERBILD } from './gb_bachufer_bild.js';
export const GBUFER = (() => {
  const { rnd } = GBFORM,
    PI = Math.PI,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    mix = (a, b, t) => a + (b - a) * t,
    ss = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    r2 = v => Math.round(v * 100) / 100;
  // ---------------------------------------------------------------- the brook ----------------------------------------------------------------
  // Without the page (unit tests, a card's list) the bank as it really is: 5.2 m wide at the top, 0.8 m deep, the water 0.65 m below the meadow
  const NORM = { WT: 2.6, WB: 0.28, D: 0.8, WZ: -0.65, WW: 0.52 };
  const bach = () => (typeof window !== 'undefined' && window.STREAM) || null;
  const mass = () => bach() || NORM;
  // (the planner's gardens say „far away, no ditch“: grund/ersatz/garden/stream_geo.js. Asked for its place there a bench stood a hundred kilometres off)
  const da = () => !bach() || bach().D > 0;
  function prof(a) {
    const S = mass(),
      q = Math.abs(a);
    if (q >= S.WT) return 0;
    if (q <= S.WB) return -S.D - 0.06 * (1 - (q / S.WB) * (q / S.WB));
    const u = (q - S.WB) / (S.WT - S.WB);
    return -S.D * (1 - u) * (1 - u);
  }
  // … and the other way round: how far from the middle the bank has the height z
  function aus(z) {
    const S = mass();
    return z >= 0 ? S.WT : z <= -S.D ? S.WB : S.WB + (S.WT - S.WB) * (1 - Math.sqrt(-z / S.D));
  }
  // The stretch of the brook that belongs to the garden: from … to along the axis (t), without the piped crossings
  let ABSCHNITT = null;
  function abschnitt() {
    const S = bach();
    if (!S) return { von: 0, bis: 40, frei: [[0, 40]] };
    const key = S.TB + ':' + (S.GARTEN ? S.GARTEN.length : 0);
    if (ABSCHNITT && ABSCHNITT.key === key) return ABSCHNITT;
    const G = S.GARTEN || [];
    let von = 1e9,
      bis = -1e9;
    for (let t = S.tLim[0]; t <= S.tLim[1]; t += 0.25) {
      const p = S.wpt(t, S.cOff(t) + S.WT + 1.2);
      if (!G.length || GBFORM.drin(G, p[0], p[1])) {
        von = Math.min(von, t);
        bis = Math.max(bis, t);
      }
    }
    if (von > bis) {
      von = S.TB - 30;
      bis = S.TB + 10;
    }
    // the crossings (?lage=echt: STREAM.QUER; as drawn: the bridge at the gate) and the steps that lead down to the water today
    const Q = (S.QUER && S.QUER.length ? S.QUER : [[S.TB - 1.25, S.TB + 1.25]]).map(q => [q[0] - 0.35, q[1] + 0.35]);
    for (const q of S.STAIRS || []) Q.push([q.t - 0.62, q.t + 0.62]);
    const frei = [];
    let a = von;
    for (const q of Q.slice().sort((p, r) => p[0] - r[0])) {
      if (q[1] <= a || q[0] >= bis) continue;
      if (q[0] > a + 0.5) frei.push([a, q[0]]);
      a = Math.max(a, q[1]);
    }
    if (bis > a + 0.5) frei.push([a, bis]);
    return (ABSCHNITT = { key, von, bis, frei });
  }
  // the brook's direction at t (unit vector) and its turn as a thing's az (its x runs along it)
  function lauf(t) {
    const S = bach(),
      d = S.cOff(t + 0.5) - S.cOff(t - 0.5),
      v = [S.U[0] + S.N[0] * d, S.U[1] + S.N[1] * d],
      l = Math.hypot(v[0], v[1]);
    return [v[0] / l, v[1] / l];
  }
  // T.ufer: { vorn: the front edge's distance from the brook's middle, or quer: true – the thing lies across the brook, its middle on it;
  //           weit: how far from its place it still springs there (m; else it always does) }
  function mitteVon(T, o) {
    const U = T.ufer,
      v = typeof U.vorn === 'function' ? U.vorn(o) : U.vorn;
    return U.quer ? U.versatz || 0 : v + o.d / 2;
  }
  function ort(T, o, x, y) {
    const S = bach();
    if (!S || !da() || !T || !T.ufer) return null;
    const A = abschnitt(),
      a0 = mitteVon(T, o),
      a = S.across(x, y),
      h = (T.ufer.quer === 'laengs' ? o.d : o.w) / 2;
    let [t] = S.loc(x, y);
    // the point of the brook's middle straight across from the pointer (it bends: set again, a thing stays where it stands)
    for (let i = 0; i < 6; i++) {
      const v = lauf(t),
        c = S.wpt(t, S.cOff(t));
      t += ((x - c[0]) * v[0] + (y - c[1]) * v[1]) / (v[0] * S.U[0] + v[1] * S.U[1]);
    }
    if (T.ufer.weit != null && (Math.abs(a - a0) > T.ufer.weit || t < A.von - 2 || t > A.bis + 2)) return null;
    // the free stretch nearest to the pointer that holds the thing; a bridge may stand anywhere on it
    let best = null,
      bd = 1e9;
    for (const [p, q] of A.frei) {
      const lo = Math.min(p + h, (p + q) / 2),
        hi = Math.max(q - h, (p + q) / 2),
        u = clamp(t, lo, hi),
        d = Math.abs(u - t) + (q - p < 2 * h ? 3 : 0);
      if (d < bd) {
        bd = d;
        best = u;
      }
    }
    if (best == null) return null;
    t = best;
    const v = lauf(t),
      n = [v[1], -v[0]], // to the right of upstream: away from the garden – turned below so that it points to the garden
      sg = n[0] * S.N[0] + n[1] * S.N[1] > 0 ? 1 : -1,
      c = S.wpt(t, S.cOff(t)),
      p = [c[0] + n[0] * sg * a0, c[1] + n[1] * sg * a0],
      az = ((((Math.atan2(v[0], v[1]) * 180) / PI) % 360) + 360) % 360,
      // the front looks to az − 90°: to the water – where upstream runs the other way round the garden, x runs downstream
      front = ((az - 90) * PI) / 180,
      zumBach = Math.sin(front) * -n[0] * sg + Math.cos(front) * -n[1] * sg;
    return {
      x: Math.round(p[0] * 1e3) / 1e3,
      y: Math.round(p[1] * 1e3) / 1e3,
      az: Math.round((zumBach > 0 ? az : (az + 180) % 360) * 10) / 10,
      t,
      a: a0,
    };
  }
  // a foot's height: q = [x, y] on the site. Codes: x ≥ 5e5: the water level at the brook, else the ground (KERN.ground)
  const WASSER = 1e6;
  function wasser(x, y) {
    const S = bach();
    if (!S) return NORM.WZ;
    return S.WZ * (S.kD ? S.kD(S.loc(x, y)[0]) : 1);
  }
  // ---------------------------------------------------------------- triangles ----------------------------------------------------------------
  // fest: the whole part stands on the ground at this point ([x, y], wasser: on the water there), auf: so much above it
  function bauer(fest, auf = 0, wasser = false) {
    const pos = [],
      nor = [],
      uv = [],
      col = [],
      fu = [];
    let fx = fest ? fest[0] + (wasser ? WASSER : 0) : NaN,
      fy = fest ? fest[1] : NaN;
    const M = {
      pos,
      nor,
      uv,
      col,
      fu,
      // what follows stands as one piece on the ground at (x, y); w: on the water; without a place: every point on its own ground
      fuss(x, y, w) {
        if (fest) return;
        fx = x == null ? NaN : x + (w ? WASSER : 0);
        fy = y == null ? NaN : y;
      },
      p(x, y, z, nx, ny, nz, u, v, r, g, b, a = 1) {
        pos.push(x, z + auf, -y);
        nor.push(nx, nz, -ny);
        uv.push(u, v);
        col.push(r, g, b, a);
        fu.push(fx, fy);
      },
      fertig() {
        return {
          pos: new Float32Array(pos),
          nor: new Float32Array(nor),
          uv: new Float32Array(uv),
          col: new Float32Array(col),
          fuss: new Float32Array(fu),
          n: pos.length / 9,
        };
      },
    };
    return M;
  }
  // ---------------- a ball of triangles, finer by det (0: 20, 1: 80, 2: 320) ----------------
  const KUGEL = [];
  function kugel(det) {
    if (KUGEL[det]) return KUGEL[det];
    const g = (1 + Math.sqrt(5)) / 2;
    let V = [
        [-1, g, 0],
        [1, g, 0],
        [-1, -g, 0],
        [1, -g, 0],
        [0, -1, g],
        [0, 1, g],
        [0, -1, -g],
        [0, 1, -g],
        [g, 0, -1],
        [g, 0, 1],
        [-g, 0, -1],
        [-g, 0, 1],
      ].map(v => {
        const l = Math.hypot(...v);
        return v.map(c => c / l);
      }),
      T = [
        0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4,
        2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
      ];
    for (let d = 0; d < det; d++) {
      const M = new Map(),
        W = V.slice(),
        Q = [];
      const m = (a, b) => {
        const k = a < b ? a * 1e5 + b : b * 1e5 + a;
        if (M.has(k)) return M.get(k);
        const v = [0, 1, 2].map(i => V[a][i] + V[b][i]),
          l = Math.hypot(...v);
        W.push(v.map(c => c / l));
        M.set(k, W.length - 1);
        return W.length - 1;
      };
      for (let i = 0; i < T.length; i += 3) {
        const [a, b, c] = [T[i], T[i + 1], T[i + 2]],
          ab = m(a, b),
          bc = m(b, c),
          ca = m(c, a);
        Q.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
      }
      V = W;
      T = Q;
    }
    return (KUGEL[det] = { V, T });
  }
  // ---------------------------------------------------------------- stones ----------------------------------------------------------------
  // what lies about here: shell limestone from the Werra side, red sandstone, porphyry and greywacke from the Thuringian Forest
  const TOENE = {
    kalk: [0.37, 0.335, 0.265],
    sand: [0.33, 0.215, 0.15],
    porphyr: [0.215, 0.165, 0.135],
    grau: [0.17, 0.168, 0.155],
    hell: [0.44, 0.405, 0.335],
  };
  const ton = (name, k) => {
    const c = TOENE[name] || TOENE.kalk,
      f = 0.84 + 0.34 * rnd(k, 201),
      w = (rnd(k, 202) - 0.5) * 0.12;
    return [c[0] * f * (1 + w), c[1] * f, c[2] * f * (1 - w)];
  };
  // a stone: planes laid round a ball – many and soft for a stone the brook has rolled, few and hard for one from the quarry.
  // u: { k: its seed, hart: 3 round … 16 edged, n: planes, platt: 0 … 1 a flat top, block: true – six planes, a wall's stone, kipp: [along x,
  //      along y] tilted (rad), moos: 0 … 1.6, ton: [r, g, b], unter: no triangles deeper than this below its foot (m) }
  // p: { c: its middle, r, s: [along x, along y], sz, rot }
  function fels(M, p) {
    const u = p.u,
      k = u.k || 1,
      det = p.det ?? (p.r > 0.17 ? 2 : p.r > 0.055 ? 1 : 0),
      { V, T } = kugel(det),
      e = u.hart || 7,
      E = [];
    if (u.block) {
      for (const [x, y, z] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ]) {
        const j = E.length,
          v = [x + (rnd(k, j) - 0.5) * 0.3, y + (rnd(k, j + 9) - 0.5) * 0.3, z + (rnd(k, j + 18) - 0.5) * 0.16],
          l = Math.hypot(...v);
        E.push([v[0] / l, v[1] / l, v[2] / l, 0.8 + 0.12 * rnd(k, j + 27)]);
      }
    } else {
      const n = u.n || 9;
      for (let j = 0; j < n; j++) {
        // spread evenly over the ball, then pushed about
        const z = 1 - (2 * (j + 0.5)) / n,
          a = j * 2.399963 + rnd(k, 3) * 6.283 + (rnd(k, j + 40) - 0.5) * 0.9,
          q = Math.sqrt(1 - z * z),
          v = [Math.cos(a) * q, Math.sin(a) * q, z + (rnd(k, j + 60) - 0.5) * 0.35],
          l = Math.hypot(...v);
        E.push([v[0] / l, v[1] / l, v[2] / l, 0.74 + 0.24 * rnd(k, j + 80)]);
      }
      if (u.platt) E.push([(rnd(k, 5) - 0.5) * 0.16, (rnd(k, 6) - 0.5) * 0.16, 1, mix(0.95, 0.6, u.platt)]);
    }
    const s = p.s || [1, 1],
      sz = p.sz || 1,
      cr = Math.cos(p.rot || 0),
      sr = Math.sin(p.rot || 0),
      [kx, ky] = u.kipp || [0, 0],
      ckx = Math.cos(kx),
      skx = Math.sin(kx),
      cky = Math.cos(ky),
      sky = Math.sin(ky),
      Q = V.map(d => {
        let t = Math.pow(1 / 1.12, e);
        for (const h of E) {
          const q = (d[0] * h[0] + d[1] * h[1] + d[2] * h[2]) / h[3];
          if (q > 0) t += Math.pow(q, e);
        }
        const f = Math.pow(t, -1 / e),
          // small dents, a little different on every side
          b =
            1 +
            0.03 * Math.sin(d[0] * 5.1 + k * 1.7) * Math.cos(d[1] * 6.3 + k) +
            0.022 * Math.sin(d[2] * 9.7 + d[0] * 7.3 + k * 2.3) +
            (det > 1 ? 0.014 * Math.sin(d[1] * 17 + d[2] * 13 + k * 3.1) : 0),
          x0 = d[0] * f * b * p.r * s[0],
          y0 = d[1] * f * b * p.r * s[1],
          z0 = d[2] * f * b * p.r * sz,
          // tilted about its own axes, then turned
          x1 = x0 * cky + z0 * sky,
          z1 = -x0 * sky + z0 * cky,
          y1 = y0 * ckx - z1 * skx,
          z2 = y0 * skx + z1 * ckx;
        return [x1 * cr - y1 * sr, x1 * sr + y1 * cr, z2];
      }),
      NN = Q.map(() => [0, 0, 0]);
    for (let i = 0; i < T.length; i += 3) {
      const a = Q[T[i]],
        b = Q[T[i + 1]],
        c = Q[T[i + 2]],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      for (const j of [T[i], T[i + 1], T[i + 2]]) {
        NN[j][0] += nx;
        NN[j][1] += ny;
        NN[j][2] += nz;
      }
    }
    for (const n of NN) {
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      n[0] /= l;
      n[1] /= l;
      n[2] /= l;
    }
    const [cx, cy, cz] = p.c,
      c0 = u.ton || TOENE.kalk,
      moos = u.moos ?? 0.4,
      zf = p.fz ?? 0, // the ground's height in the part's own measure
      unter = zf - (u.unter ?? 0.16),
      ou = rnd(k, 11) * 7,
      ov = rnd(k, 12) * 7;
    for (let i = 0; i < T.length; i += 3) {
      const I = [T[i], T[i + 1], T[i + 2]];
      if (I.every(j => Q[j][2] + cz < unter)) continue;
      if (u.weg) {
        // u.weg: faces nobody sees – [x, y] into the bank behind, oben / unten between two courses of a wall
        const nx = NN[I[0]][0] + NN[I[1]][0] + NN[I[2]][0],
          ny = NN[I[0]][1] + NN[I[1]][1] + NN[I[2]][1],
          nz = NN[I[0]][2] + NN[I[1]][2] + NN[I[2]][2];
        if (nx * u.weg.d[0] + ny * u.weg.d[1] > 1.1 || (u.weg.oben && nz > 2.3) || nz < -2.3) continue;
      }
      // the picture is laid on from the side the face looks to (metres)
      const fx = Math.abs(NN[I[0]][0] + NN[I[1]][0] + NN[I[2]][0]),
        fy = Math.abs(NN[I[0]][1] + NN[I[1]][1] + NN[I[2]][1]),
        fz = Math.abs(NN[I[0]][2] + NN[I[1]][2] + NN[I[2]][2]),
        ax = fz >= fx && fz >= fy ? 2 : fx >= fy ? 0 : 1;
      for (const j of I) {
        const q = Q[j],
          n = NN[j],
          z = q[2] + cz,
          // darker where it goes into the ground
          d = 0.5 + 0.5 * ss(zf - 0.03, zf + 0.09 + p.r * 0.12, z);
        M.p(
          q[0] + cx,
          q[1] + cy,
          z,
          n[0],
          n[1],
          n[2],
          (ax === 0 ? q[1] : q[0]) + ou,
          (ax === 2 ? q[1] : q[2]) + ov,
          c0[0] * d,
          c0[1] * d,
          c0[2] * d,
          moos
        );
      }
    }
  }
  // many pebbles as one part: u: { L: [[x, y, r, k, hoch?] …], toene: [names] }
  function kiesel(M, p) {
    for (const [x, y, r, k, hoch] of p.u.L) {
      M.fuss(x, y, p.wasser);
      fels(M, {
        c: [x, y, r * (hoch ?? 0.28)],
        r,
        s: [1 + rnd(k, 21) * 0.45, 0.78 + rnd(k, 22) * 0.24],
        sz: 0.5 + rnd(k, 23) * 0.26,
        rot: rnd(k, 24) * 6.283,
        det: r > 0.05 ? 1 : 0,
        u: {
          k,
          hart: 4,
          n: 7,
          moos: p.u.moos ?? 0.12,
          ton: ton(p.u.toene[Math.floor(rnd(k, 25) * p.u.toene.length)], k),
          unter: 0.05,
        },
      });
    }
  }
  // ---------------------------------------------------------------- plants ----------------------------------------------------------------
  const B = GBUFERBILD;
  // one card: from c in the direction a (rad, round the vertical) leaning w (rad from upright), L long, b wide, drooping by hang (rad) over its
  // length in n pieces, turned about itself by dreh; f: its brightness at the foot and the tip, t: a tint [r, g, b]
  function karte(M, c, a, w, L, b, zelle, o = {}) {
    const [u0, v0, u1, v1] = o.uv || B.uv(zelle),
      n = o.n || 1,
      ca = Math.cos(a),
      sa = Math.sin(a),
      d = o.dreh || 0,
      cd = Math.cos(d),
      sd = Math.sin(d),
      fu = o.f0 ?? 0.52,
      fo = o.f1 ?? 1.04,
      t = o.t || [1, 1, 1],
      nu = o.auf ?? 0.72,
      hang = o.hang || 0;
    let p = c.slice(),
      th = w;
    const R = [];
    for (let i = 0; i <= n; i++) {
      const s = Math.sin(th),
        q = Math.cos(th),
        // the way it grows, the face's normal (up and back), the side
        g = [ca * s, sa * s, q],
        h = [-ca * q, -sa * q, s],
        e = [-sa, ca, 0],
        W = [e[0] * cd + h[0] * sd, e[1] * cd + h[1] * sd, h[2] * sd],
        bb = (o.spitz ? b * (i === n ? o.spitz : 1 - 0.1 * (i / n)) : b) / 2;
      // lit like the crown it is part of: outwards and up
      let nx = ca * (1 - nu),
        ny = sa * (1 - nu),
        nz = nu;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const f = mix(fu, fo, Math.pow(i / n, 0.8));
      R.push({ p: p.slice(), W, bb, N: [nx, ny, nz], f, v: mix(v0, v1, i / n) });
      th += hang / n;
      const s2 = Math.sin(th),
        q2 = Math.cos(th);
      p = [p[0] + (ca * s2 * L) / n, p[1] + (sa * s2 * L) / n, p[2] + (q2 * L) / n];
      void g;
    }
    const pt = (r, sg) =>
      M.p(
        r.p[0] + r.W[0] * r.bb * sg,
        r.p[1] + r.W[1] * r.bb * sg,
        r.p[2] + r.W[2] * r.bb * sg,
        r.N[0],
        r.N[1],
        r.N[2],
        sg < 0 ? u0 : u1,
        r.v,
        t[0] * r.f,
        t[1] * r.f,
        t[2] * r.f
      );
    for (let i = 0; i < n; i++) {
      const A = R[i],
        C = R[i + 1];
      pt(A, -1);
      pt(A, 1);
      pt(C, 1);
      if (C.bb > 1e-4) {
        pt(A, -1);
        pt(C, 1);
        pt(C, -1);
      }
    }
    return R[n].p;
  }
  // a blade: a narrow strip that tapers to a point, bent by its weight
  function klinge(M, c, a, w, L, b, zelle, hang, f, o = {}) {
    return karte(
      M,
      c,
      a,
      w,
      L,
      b,
      zelle,
      Object.assign({ n: 3, spitz: 0.0001, hang, f0: 0.5 * f, f1: 1.08 * f, dreh: o.dreh || 0, auf: 0.8 }, o)
    );
  }
  const tag = () => {
    try {
      const G = typeof window !== 'undefined' && window.GBKARTEN;
      return G ? G.doy() : 160;
    } catch (e) {
      return 160;
    }
  };
  // how far a plant is grown on the day d (0 … 1): shoots in spring, dies back in late autumn; immer: it stays green (duller in winter)
  const wuchs = (d, immer) => (immer ? 1 : Math.min(ss(75, 135, d), 1 - ss(300, 335, d)));
  const im = (d, a, b) => d >= a && d <= b;
  // a cushion on the ground: a low dome in the cloth of its mat, sprigs at its rim and on it
  function polster(M, x, y, R, h, matte, trieb, k, o = {}) {
    const [u0, v0, u1, v1] = B.uv(matte),
      um = (u0 + u1) / 2,
      vm = (v0 + v1) / 2,
      ur = (u1 - u0) / 2,
      vr = (v1 - v0) / 2,
      n = 9,
      ring = [0, 0.5, 0.82, 1.08],
      hoch = [1, 0.88, 0.5, -0.02],
      s = [1 + rnd(k, 31) * 0.35, 0.8 + rnd(k, 32) * 0.2],
      dr = rnd(k, 33) * 6.283,
      t = o.t || [1, 1, 1];
    const pt = (i, j) => {
      const a = (j / n) * 6.2832,
        r = ring[i],
        lx = Math.cos(a) * r * R * s[0],
        ly = Math.sin(a) * r * R * s[1],
        px = x + lx * Math.cos(dr) - ly * Math.sin(dr),
        py = y + lx * Math.sin(dr) + ly * Math.cos(dr),
        q = r / 1.08,
        nx = (px - x) / R,
        ny = (py - y) / R,
        nz = 1.1 - q * 0.5,
        l = Math.hypot(nx * 0.7, ny * 0.7, nz),
        f = (1.05 - 0.42 * q * q) * (0.9 + 0.2 * rnd(k * 7 + i * 13 + (j % n), 34));
      M.p(
        px,
        py,
        h * hoch[i] * (0.85 + 0.3 * rnd(k + (j % n) * 3 + i, 35)),
        (nx * 0.7) / l,
        (ny * 0.7) / l,
        nz / l,
        um + Math.cos(a) * r * ur * 0.92,
        vm + Math.sin(a) * r * vr * 0.92,
        t[0] * f,
        t[1] * f,
        t[2] * f
      );
    };
    M.fuss();
    for (let i = 0; i < ring.length - 1; i++)
      for (let j = 0; j < n; j++) {
        pt(i, j);
        pt(i + 1, j);
        pt(i + 1, j + 1);
        if (i) {
          pt(i, j);
          pt(i + 1, j + 1);
          pt(i, j + 1);
        }
      }
    const m = o.m ?? Math.round(8 + R * 60);
    for (let j = 0; j < m; j++) {
      const a = rnd(k + j, 36) * 6.283,
        q = Math.sqrt(rnd(k + j, 37)) * 1.02,
        px = x + Math.cos(a) * q * R,
        py = y + Math.sin(a) * q * R * 0.9;
      M.fuss(px, py);
      karte(
        M,
        [px, py, h * (1 - q * q) * 0.75],
        a,
        0.2 + q * 0.95,
        (o.L || 0.065) * (0.75 + 0.5 * rnd(k + j, 38)),
        (o.b || 0.045) * (0.85 + 0.3 * rnd(k + j, 39)),
        trieb,
        {
          f0: 0.62,
          f1: 1.08,
          t,
          dreh: (rnd(k + j, 40) - 0.5) * 1.6,
        }
      );
    }
  }
  // a bush of sprigs: n of them from its foot outwards, over each other in tiers; hoch: where they begin above the ground
  function busch(M, x, y, k, o) {
    M.fuss(x, y);
    for (let j = 0; j < o.n; j++) {
      const q = (j + 0.5) / o.n,
        a = j * 2.399963 + rnd(k, j + 50) * 0.7,
        w = mix(o.w0 ?? 0.08, o.w1 ?? 1.05, Math.pow(q, 0.8)) + (rnd(k, j + 80) - 0.5) * 0.24,
        z = o.hoch * (1 - q * 0.8) * (0.35 + 0.75 * rnd(k, j + 110)),
        r = o.r0 * (0.35 + q * 0.75),
        L = o.L * (0.78 + 0.42 * rnd(k, j + 140)),
        f = 0.86 + 0.26 * rnd(k, j + 170);
      karte(M, [x + Math.cos(a) * r, y + Math.sin(a) * r, z], a, w, L, L * o.b, o.zelle, {
        n: o.seg || 1,
        hang: o.hang || 0,
        dreh: (rnd(k, j + 200) - 0.5) * 1.9,
        f0: (o.f0 ?? 0.5) * f * (0.75 + 0.4 * (z / (o.hoch || 1))),
        f1: 1.06 * f,
        t: o.t,
      });
    }
  }
  // small flowers standing close over a cushion of the radius R, h high: n heads, L long, t their colour
  function sterne(M, x, y, R, h, k, o) {
    for (let j = 0; j < o.n; j++) {
      const a = j * 2.399963 + rnd(k, 241),
        q = Math.sqrt((j + 0.5) / o.n),
        px = x + Math.cos(a) * q * R,
        py = y + Math.sin(a) * q * R * 0.9,
        f = 0.86 + 0.26 * rnd(k + j, 242);
      M.fuss(px, py);
      karte(
        M,
        [px, py, h * (1 - q * q) * 0.7],
        a,
        0.12 + q * 0.6,
        o.L * (0.8 + 0.4 * rnd(k + j, 243)),
        o.L * 1.05,
        'sternchen',
        {
          f0: 0.8 * f,
          f1: 1.1 * f,
          dreh: (rnd(k + j, 244) - 0.5) * 2.4,
          t: o.t,
          auf: 0.8,
        }
      );
    }
  }
  // two cards crossing (a flower head, a candle)
  function kreuz(M, c, L, b, zelle, k, o = {}) {
    const a = rnd(k, 61) * PI;
    for (const d of [0, PI / 2])
      karte(M, c, a + d, o.w ?? 0.06, L, b, zelle, Object.assign({ f0: 0.9, f1: 1.1, auf: 0.6 }, o));
  }
  // ---- the kinds: h, r their size (m), wo: where at the bank they stand well (distance from the brook's middle [from, to]), eur each
  const ART = {
    thymian: { name: 'Sand-Thymian', h: 0.08, r: 0.2, wo: [1.5, 9], eur: 3.5 },
    mauerpfeffer: { name: 'Mauerpfeffer', h: 0.08, r: 0.17, wo: [1.3, 9], eur: 3.5 },
    hauswurz: { name: 'Hauswurz', h: 0.07, r: 0.12, wo: [1.3, 9], eur: 4 },
    zwergiris: { name: 'Zwerg-Iris', h: 0.2, r: 0.11, wo: [1.5, 9], eur: 4.5 },
    schwingel: { name: 'Blau-Schwingel', h: 0.26, r: 0.14, wo: [1.5, 9], eur: 4 },
    lavendel: { name: 'Lavendel', h: 0.45, r: 0.24, wo: [2.1, 9], eur: 5 },
    nelke: { name: 'Pfingst-Nelke', h: 0.14, r: 0.16, wo: [1.4, 9], eur: 4 },
    glockenblume: { name: 'Karpaten-Glockenblume', h: 0.18, r: 0.17, wo: [1.2, 9], eur: 4 },
    blaukissen: { name: 'Blaukissen', h: 0.1, r: 0.2, wo: [1.4, 9], eur: 3.5 },
    fetthenne: { name: 'Hohe Fetthenne', h: 0.45, r: 0.2, wo: [1.4, 9], eur: 5 },
    farn: { name: 'Wurmfarn', h: 0.6, r: 0.42, wo: [0.9, 2.4], eur: 6 },
    funkie: { name: 'Funkie', h: 0.35, r: 0.3, wo: [1.1, 9], eur: 8 },
    rosmarin: { name: 'Rosmarin', h: 0.55, r: 0.26, wo: [1.8, 9], eur: 6 },
    salbei: { name: 'Salbei', h: 0.42, r: 0.27, wo: [1.6, 9], eur: 4.5 },
    schnittlauch: { name: 'Schnittlauch', h: 0.3, r: 0.12, wo: [1.1, 9], eur: 3 },
    kresse: { name: 'Kapuzinerkresse', h: 0.16, r: 0.2, wo: [1.1, 9], eur: 2.5 },
    minze: { name: 'Minze', h: 0.35, r: 0.17, wo: [0.9, 9], eur: 3.5 },
    dotterblume: { name: 'Sumpfdotterblume', h: 0.28, r: 0.2, wo: [0.5, 1.15], eur: 4.5 },
    weiderich: { name: 'Blutweiderich', h: 1.05, r: 0.25, wo: [0.62, 1.7], eur: 4.5 },
    wasseriris: { name: 'Sumpf-Schwertlilie', h: 0.85, r: 0.18, wo: [0.48, 1.0], eur: 5 },
    segge: { name: 'Segge', h: 0.45, r: 0.3, wo: [0.55, 1.6], eur: 4 },
    wasserminze: { name: 'Wasserminze', h: 0.32, r: 0.22, wo: [0.5, 1.0], eur: 4 },
    bachbunge: { name: 'Bachbunge', h: 0.18, r: 0.22, wo: [0.44, 0.8], eur: 3.5 },
    vergissmeinnicht: { name: 'Sumpf-Vergissmeinnicht', h: 0.25, r: 0.16, wo: [0.55, 1.2], eur: 3.5 },
    maedesuess: { name: 'Mädesüß', h: 1.15, r: 0.28, wo: [0.8, 9], eur: 4.5 },
    lichtnelke: { name: 'Kuckucks-Lichtnelke', h: 0.5, r: 0.16, wo: [0.7, 9], eur: 3.5 },
    gras: { name: 'Ufergras', h: 0.3, r: 0.2, wo: [0.6, 9], eur: 0 },
    randgras: { name: 'Ufergras', h: 0.3, r: 0.18, wo: [0.4, 9], eur: 0 },
    moos: { name: 'Moos', h: 0.05, r: 0.16, wo: [0.4, 9], eur: 0 },
    bueschel: { name: 'Ufergras', h: 0.4, r: 0.16, wo: [0.4, 9], eur: 0 },
  };
  const MALT = {
    thymian(M, x, y, s, k, d) {
      const bl = im(d, 150, 215);
      polster(M, x, y, 0.17 * s, 0.055 * s, 'mattethymian', bl ? 'thymianbl' : 'thymian', k, {
        L: 0.062,
        b: 0.05,
        m: Math.round(16 * s + 8),
      });
    },
    mauerpfeffer(M, x, y, s, k, d) {
      const bl = im(d, 165, 212);
      polster(M, x, y, 0.15 * s, 0.05 * s, 'mattesedum', bl ? 'sedumbl' : 'sedumtrieb', k, {
        L: 0.07,
        b: 0.035,
        m: Math.round(16 * s + 8),
      });
    },
    // cushions with flowers: pinks (grey-green, rose), bellflowers (fresh, violet-blue), aubrieta (violet in April)
    nelke(M, x, y, s, k, d) {
      polster(M, x, y, 0.14 * s, 0.05 * s, 'mattethymian', 'thymian', k, { L: 0.055, b: 0.04, t: [0.95, 1.12, 1.25] });
      if (im(d, 128, 185)) sterne(M, x, y, 0.13 * s, 0.045 * s, k, { n: 15, L: 0.085 * s, t: [1.02, 0.42, 0.62] });
    },
    glockenblume(M, x, y, s, k, d) {
      polster(M, x, y, 0.15 * s, 0.075 * s, 'mattethymian', 'thymian', k, { L: 0.07, b: 0.055, t: [0.95, 1.25, 0.8] });
      if (im(d, 148, 245)) sterne(M, x, y, 0.14 * s, 0.07 * s, k, { n: 17, L: 0.1 * s, t: [0.42, 0.42, 1.0] });
    },
    blaukissen(M, x, y, s, k, d) {
      const bl = im(d, 92, 142);
      polster(M, x, y, 0.18 * s, 0.06 * s, 'mattethymian', 'thymian', k, { L: 0.055, b: 0.045, t: [1.0, 1.08, 1.0] });
      if (bl) sterne(M, x, y, 0.18 * s, 0.055 * s, k, { n: 34, L: 0.05 * s, t: [0.5, 0.34, 0.86] });
    },
    // the tall stonecrop: a dozen thick shoots, flat heads – pale green in June, rose in August, rust from October, standing through the winter
    fetthenne(M, x, y, s, k, d) {
      const g = Math.max(0.12, d < 75 ? 1 : ss(75, 165, d)),
        welk = d > 318 || d < 75;
      M.fuss(x, y);
      const n = Math.round(10 + 4 * rnd(k, 211));
      for (let j = 0; j < n; j++) {
        const q = Math.sqrt((j + 0.4) / n),
          a = j * 2.399963 + rnd(k, 212),
          w = 0.05 + 0.34 * q,
          H = (0.3 + 0.09 * rnd(k + j, 213)) * s * g,
          f = 0.86 + 0.26 * rnd(k + j, 214),
          t = karte(
            M,
            [x + Math.cos(a) * 0.075 * q * s, y + Math.sin(a) * 0.075 * q * s, 0],
            a,
            w,
            H,
            0.13 * s,
            'fettblatt',
            {
              n: 2,
              hang: 0.1,
              f0: 0.46 * f,
              f1: 1.02 * f,
              dreh: rnd(k + j, 215) * 3,
              t: welk ? [1.05, 0.72, 0.5] : [1, 1, 1],
            }
          );
        if (d > 178 || d < 75)
          kreuz(M, [t[0], t[1], t[2] - 0.035 * s], 0.1 * s, 0.13 * s, 'dolde', k + j, {
            t:
              d < 75 || d > 285
                ? [0.4, 0.22, 0.13]
                : d < 218
                  ? [0.62, 0.78, 0.42]
                  : [mix(0.92, 0.72, ss(225, 285, d)), 0.36, mix(0.5, 0.32, ss(225, 285, d))],
          });
      }
    },
    // rosettes of all sizes, close together, the small ones at the edge
    hauswurz(M, x, y, s, k) {
      const n = Math.round(6 + 5 * rnd(k, 51)),
        rot = rnd(k, 52) < 0.5;
      for (let j = 0; j < n; j++) {
        const q = Math.sqrt((j + 0.3) / n),
          a = j * 2.399963 + rnd(k, 53) * 6,
          px = x + Math.cos(a) * q * 0.115 * s,
          py = y + Math.sin(a) * q * 0.105 * s,
          R = (0.052 - 0.026 * q) * s * (0.85 + 0.35 * rnd(k + j, 54)),
          [u0, v0, u1, v1] = B.uv(rot ? 'wurzrot' : 'wurz'),
          m = 10,
          kip = 0.3 * q,
          f = 0.86 + 0.24 * rnd(k + j, 55),
          dr = rnd(k + j, 56) * 6.283;
        M.fuss(px, py);
        for (let i = 0; i < m; i++) {
          const w = [i, i + 1].map(v => (v / m) * 6.2832),
            pt = (rr, ww) => {
              const lx = Math.cos(ww) * rr * R,
                ly = Math.sin(ww) * rr * R,
                z =
                  0.012 +
                  R * (0.34 * rr * rr + 0.1) -
                  (rr > 0.9 ? R * 0.12 : 0) +
                  kip * (-(lx * Math.cos(a) + ly * Math.sin(a)) * 0.8);
              M.p(
                px + lx,
                py + ly,
                z,
                Math.cos(ww) * rr * 0.35 + Math.cos(a) * kip,
                Math.sin(ww) * rr * 0.35 + Math.sin(a) * kip,
                0.9,
                (u0 + u1) / 2 + (Math.cos(ww + dr) * rr * (u1 - u0)) / 2,
                (v0 + v1) / 2 + (Math.sin(ww + dr) * rr * (v1 - v0)) / 2,
                f * (0.72 + 0.34 * rr),
                f * (0.72 + 0.34 * rr),
                f * (0.72 + 0.34 * rr)
              );
            };
          pt(0, w[0]);
          pt(1, w[0]);
          pt(1, w[1]);
        }
      }
    },
    zwergiris(M, x, y, s, k, d) {
      const g = wuchs(d) * 0.85 + 0.15,
        n = 11,
        fa = rnd(k, 57) * PI;
      M.fuss(x, y);
      for (let j = 0; j < n; j++) {
        const q = (j / (n - 1)) * 2 - 1,
          sg = q < 0 ? PI : 0,
          px = x + Math.cos(fa) * q * 0.05 * s + (rnd(k + j, 58) - 0.5) * 0.03,
          py = y + Math.sin(fa) * q * 0.05 * s + (rnd(k + j, 59) - 0.5) * 0.03;
        klinge(
          M,
          [px, py, 0],
          fa + sg,
          Math.abs(q) * 0.5 + 0.04,
          (0.15 + 0.06 * rnd(k + j, 60)) * s * g,
          0.014,
          'schwert',
          0.15,
          0.95 + 0.2 * rnd(k + j, 61),
          { t: [0.95, 1.02, 1.05], dreh: PI / 2 }
        );
      }
      if (im(d, 95, 140))
        for (let j = 0; j < 4; j++) {
          const a = rnd(k + j, 62) * 6.283,
            r = 0.02 + 0.055 * rnd(k + j, 63);
          kreuz(M, [x + Math.cos(a) * r, y + Math.sin(a) * r, 0.07 * s], 0.105 * s, 0.09 * s, 'irisblau', k + j);
        }
    },
    schwingel(M, x, y, s, k, d) {
      M.fuss(x, y);
      const n = Math.round(46 * Math.min(1.2, s)),
        w = d > 300 || d < 80 ? 0.85 : 1;
      for (let j = 0; j < n; j++) {
        const q = Math.pow((j + 0.5) / n, 0.6),
          a = j * 2.399963;
        klinge(
          M,
          [x + Math.cos(a) * 0.03 * q * s, y + Math.sin(a) * 0.03 * q * s, 0],
          a,
          q * 0.72,
          (0.17 + 0.1 * rnd(k + j, 64)) * s,
          0.0055,
          'schwert',
          0.75,
          w * (0.95 + 0.3 * rnd(k + j, 65)),
          { t: [0.82, 1.0, 1.22] }
        );
      }
      if (im(d, 140, 230))
        for (let j = 0; j < 7; j++) {
          const a = rnd(k + j, 66) * 6.283;
          karte(M, [x, y, 0.1 * s], a, 0.2 + 0.3 * rnd(k + j, 67), 0.24 * s, 0.045 * s, 'schilfrispe', {
            t: [1.15, 1.1, 0.95],
            f0: 0.8,
          });
        }
    },
    lavendel(M, x, y, s, k, d) {
      busch(M, x, y, k, {
        n: 18,
        L: 0.17 * s,
        b: 0.42,
        hoch: 0.09 * s,
        r0: 0.07 * s,
        w1: 1.15,
        zelle: 'rosmarin',
        t: [1.22, 1.18, 1.3],
      });
      if (im(d, 160, 235))
        for (let j = 0; j < 26; j++) {
          const q = (j + 0.5) / 26,
            a = j * 2.399963 + rnd(k, 68);
          karte(
            M,
            [x + Math.cos(a) * 0.06 * q, y + Math.sin(a) * 0.06 * q, 0.1 * s],
            a,
            0.08 + 0.8 * q + (rnd(k + j, 69) - 0.5) * 0.2,
            (0.27 + 0.07 * rnd(k + j, 70)) * s,
            0.085 * s,
            'lavendel',
            { f0: 0.75, f1: 1.1, dreh: rnd(k + j, 71) * 2, hang: 0.1 }
          );
        }
    },
    farn(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      M.fuss(x, y);
      // a shuttlecock of fronds, the outer ones bowing to the ground, two or three young ones upright in the middle
      const n = Math.round(12 + 4 * rnd(k, 72));
      for (let j = 0; j < n; j++) {
        const jung = j >= n - 3,
          a = j * 2.399963 + (rnd(k + j, 73) - 0.5) * 0.4,
          L = (jung ? 0.3 : 0.42 + 0.2 * rnd(k + j, 74)) * s * g,
          f = (jung ? 1.05 : 0.72) * (0.88 + 0.3 * rnd(k + j, 75));
        karte(
          M,
          [x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, 0],
          a,
          jung ? 0.1 : 0.3 + 0.25 * rnd(k + j, 76),
          L,
          L * 0.4,
          'farn',
          {
            n: 5,
            hang: (jung ? 0.5 : 1.05) + 0.4 * rnd(k + j, 77),
            f0: 0.42 * f,
            f1: 1.02 * f,
            dreh: (rnd(k + j, 78) - 0.5) * 0.5,
            t: d > 270 ? [1.5, 1.05, 0.7] : [1, 1, 1],
          }
        );
      }
    },
    funkie(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      M.fuss(x, y);
      for (let j = 0; j < 17; j++) {
        const q = (j + 0.5) / 17,
          a = j * 2.399963 + rnd(k, 79),
          L = (0.21 + 0.1 * rnd(k + j, 80)) * s * g,
          f = 0.84 + 0.26 * rnd(k + j, 81);
        karte(
          M,
          [x + Math.cos(a) * 0.04, y + Math.sin(a) * 0.04, 0.005],
          a,
          0.18 + q * 0.72,
          L * 1.35,
          L * 0.66,
          'funkie',
          {
            n: 4,
            hang: 0.55 + q * 0.75,
            f0: 0.42 * f,
            f1: 1.08 * f,
            dreh: (rnd(k + j, 82) - 0.5) * 0.4,
            t: rnd(k, 83) < 0.5 ? [0.9, 1, 1.05] : [1.1, 1.08, 0.8],
          }
        );
      }
    },
    rosmarin(M, x, y, s, k, d) {
      const bl = im(d, 70, 135);
      // a few bare woody arms, the sprigs in tiers on them
      busch(M, x, y, k, {
        n: 34,
        L: 0.25 * s,
        b: 0.44,
        hoch: 0.3 * s,
        r0: 0.11 * s,
        w0: 0.04,
        w1: 0.85,
        zelle: 'rosmarin',
        f0: 0.42,
      });
      if (bl)
        busch(M, x, y, k + 5, {
          n: 12,
          L: 0.15 * s,
          b: 0.5,
          hoch: 0.36 * s,
          r0: 0.13 * s,
          w1: 0.8,
          zelle: 'rosmarinbl',
          f0: 0.6,
        });
    },
    salbei(M, x, y, s, k, d) {
      busch(M, x, y, k, {
        n: 27,
        L: 0.21 * s,
        b: 0.52,
        hoch: 0.17 * s,
        r0: 0.12 * s,
        w0: 0.05,
        w1: 1.12,
        zelle: 'salbei',
        f0: 0.44,
        t: d > 310 || d < 80 ? [0.92, 0.88, 0.9] : [1, 1, 1],
      });
      if (im(d, 150, 195))
        for (let j = 0; j < 8; j++) {
          const a = j * 2.399963 + rnd(k, 84),
            r = 0.1 * Math.sqrt((j + 0.5) / 8) * s;
          karte(
            M,
            [x + Math.cos(a) * r, y + Math.sin(a) * r, 0.18 * s],
            a,
            0.1 + 0.28 * rnd(k + j, 85),
            (0.24 + 0.08 * rnd(k + j, 86)) * s,
            0.06 * s,
            'salbeibl',
            { f0: 0.8, f1: 1.08, dreh: rnd(k + j, 87) * 3 }
          );
        }
    },
    schnittlauch(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      M.fuss(x, y);
      for (let j = 0; j < 48; j++) {
        const q = Math.sqrt((j + 0.5) / 48),
          a = j * 2.399963;
        klinge(
          M,
          [x + Math.cos(a) * 0.045 * q * s, y + Math.sin(a) * 0.045 * q * s, 0],
          a,
          0.04 + q * 0.34,
          (0.2 + 0.09 * rnd(k + j, 88)) * s * g,
          0.0062,
          'roehre',
          0.3,
          0.9 + 0.28 * rnd(k + j, 89),
          { dreh: rnd(k + j, 90) * 2 }
        );
      }
      if (im(d, 128, 185))
        for (let j = 0; j < 9; j++) {
          const a = j * 2.399963 + rnd(k, 91),
            q = Math.sqrt((j + 0.5) / 9),
            t = klinge(
              M,
              [x + Math.cos(a) * 0.03 * q, y + Math.sin(a) * 0.03 * q, 0],
              a,
              0.05 + 0.24 * q,
              (0.27 + 0.06 * rnd(k + j, 92)) * s,
              0.006,
              'roehre',
              0.12,
              0.95
            );
          kreuz(M, [t[0], t[1], t[2] - 0.018], 0.036 * s, 0.036 * s, 'kugelbluete', k + j);
        }
    },
    // nasturtium: round leaves on thin stalks, trailing over an edge towards o.hin, orange trumpets; gone with the first frost
    kresse(M, x, y, s, k, d, o = {}) {
      const g = Math.min(ss(132, 178, d), 1 - ss(292, 304, d));
      if (g < 0.1) return;
      M.fuss(x, y);
      const hin = o.hin ?? PI / 2,
        n = Math.round(30 * g);
      // out along a shoot: level first, then over the edge and down
      const ort = (q, w) => {
        const l = 0.36 * s * q,
          vor = l * Math.cos(w);
        return [
          x + Math.cos(hin) * Math.min(vor, 0.2) - Math.sin(hin) * l * Math.sin(w),
          y + Math.sin(hin) * Math.min(vor, 0.2) + Math.cos(hin) * l * Math.sin(w),
          0.05 + 0.05 * Math.sin(q * PI) - 1.35 * Math.max(0, vor - 0.12),
        ];
      };
      for (let j = 0; j < n; j++) {
        const q = Math.sqrt((j + 0.5) / 30),
          w = (rnd(k + j, 261) - 0.5) * 2.7 * (1.15 - 0.5 * q),
          [px, py, pz] = ort(q, w),
          b = (0.05 + 0.028 * rnd(k + j, 262)) * s,
          a = hin + w + (rnd(k + j, 263) - 0.5) * 1.6,
          f = 0.82 + 0.34 * rnd(k + j, 264);
        karte(
          M,
          [px - Math.cos(a) * b * 0.5, py - Math.sin(a) * b * 0.5, pz + 0.02 * rnd(k + j, 265)],
          a,
          1.05 + 0.4 * rnd(k + j, 266) + (pz < 0 ? 0.5 : 0),
          b,
          b,
          'dotterblatt',
          {
            f0: 0.84 * f,
            f1: 1.12 * f,
            auf: 0.85,
            t: [1.18, 1.16, 0.95],
          }
        );
      }
      if (im(d, 160, 293))
        for (let j = 0; j < 8; j++) {
          const w = (rnd(k + j, 267) - 0.5) * 2.3,
            [px, py, pz] = ort(0.25 + 0.75 * rnd(k + j, 268), w),
            r = rnd(k + j, 269);
          kreuz(M, [px, py, pz + 0.025], 0.052 * s, 0.056 * s, 'dotterbluete', k + j, {
            w: 0.5,
            t: r < 0.5 ? [1.12, 0.5, 0.35] : r < 0.8 ? [1.15, 0.78, 0.5] : [0.95, 0.2, 0.3],
          });
        }
    },
    minze(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      busch(M, x, y, k, {
        n: 24,
        L: 0.27 * s * g,
        b: 0.48,
        hoch: 0.07 * s,
        r0: 0.09 * s,
        w0: 0.03,
        w1: 0.72,
        zelle: 'minze',
        f0: 0.36,
      });
      if (im(d, 195, 260))
        busch(M, x, y, k + 3, {
          n: 6,
          L: 0.22 * s,
          b: 0.34,
          hoch: 0.16 * s,
          r0: 0.06 * s,
          w1: 0.4,
          zelle: 'minzebl',
          f0: 0.7,
        });
    },
    dotterblume(M, x, y, s, k, d) {
      const g = wuchs(d + 25);
      if (g < 0.1) return;
      M.fuss(x, y);
      for (let j = 0; j < 21; j++) {
        const q = Math.sqrt((j + 0.5) / 21),
          a = j * 2.399963 + rnd(k, 93),
          L = (0.1 + 0.07 * (1 - q)) * s * g,
          w = 0.1 + q * 0.85,
          px = x + Math.cos(a) * 0.05 * q * s,
          py = y + Math.sin(a) * 0.05 * q * s,
          f = 0.84 + 0.28 * rnd(k + j, 94),
          t = klinge(M, [px, py, 0], a, w, L, 0.007, 'halm', 0.2, 0.9, { n: 2, spitz: 0.8 });
        // the leaf lies on its stalk's end, tipped outwards
        karte(
          M,
          [t[0] - Math.cos(a) * 0.03 * s, t[1] - Math.sin(a) * 0.03 * s, t[2] + 0.004],
          a,
          1.12 + 0.3 * rnd(k + j, 95),
          0.088 * s,
          0.088 * s,
          'dotterblatt',
          { n: 2, hang: 0.45, f0: 0.8 * f, f1: 1.1 * f, auf: 0.9 }
        );
      }
      if (im(d, 88, 142))
        for (let j = 0; j < 12; j++) {
          const a = j * 2.399963 + rnd(k, 96),
            q = Math.sqrt((j + 0.5) / 12),
            t = klinge(M, [x, y, 0], a, 0.1 + 0.6 * q, (0.17 + 0.06 * rnd(k + j, 97)) * s, 0.005, 'halm', 0.1, 0.95, {
              n: 2,
            });
          karte(
            M,
            [t[0] - Math.cos(a) * 0.02, t[1] - Math.sin(a) * 0.02, t[2]],
            a,
            1.15,
            0.045 * s,
            0.045 * s,
            'dotterbluete',
            { f0: 1.1, f1: 1.2, auf: 0.9 }
          );
        }
    },
    // stands of five to nine stems, square and stiff, the candles at different heights
    weiderich(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      M.fuss(x, y);
      const n = Math.round(6 + 3 * rnd(k, 98)),
        bl = im(d, 172, 262),
        kn = im(d, 148, 171), // the spikes in bud, still green
        reif = d > 262;
      for (let j = 0; j < n; j++) {
        const a = j * 2.399963 + rnd(k, 99),
          q = Math.sqrt((j + 0.4) / n),
          px = x + Math.cos(a) * 0.13 * q * s,
          py = y + Math.sin(a) * 0.13 * q * s,
          H = (0.5 + 0.48 * rnd(k + j, 100)) * s * g,
          w = 0.03 + 0.24 * q,
          f = 0.84 + 0.28 * rnd(k + j, 101),
          o = { f0: 0.45 * f, f1: 1.02 * f, t: reif ? [1.5, 0.95, 0.6] : [1, 1, 1] },
          m = 2;
        let t = null;
        for (const dr of [0, PI / 2]) {
          let c = [px, py, 0];
          for (let i = 0; i < m; i++)
            c = karte(
              M,
              c,
              a,
              w,
              H / m,
              0.17 * s,
              'weiderichblatt',
              // (the upper half runs out into the young tip)
              Object.assign({}, o, {
                dreh: dr + i * 0.5,
                f0: i ? 0.8 * f : 0.42 * f,
                f1: (i ? 1.08 : 0.98) * f,
                spitz: i === m - 1 ? 0.34 : 0,
              })
            );
          t = c;
        }
        if (bl || kn)
          for (const dr of [0.4, 0.4 + PI / 2])
            karte(M, t, a, w, ((bl ? 0.2 : 0.12) + 0.12 * rnd(k + j, 102)) * s, (bl ? 0.068 : 0.045) * s, 'weiderich', {
              f0: 0.85,
              f1: 1.12,
              dreh: dr,
              auf: 0.55,
              t: bl ? [1, 1, 1] : [0.42, 1.25, 0.32],
            });
      }
    },
    wasseriris(M, x, y, s, k, d) {
      const g = wuchs(d + 12);
      if (g < 0.1) return;
      M.fuss(x, y);
      const n = 21;
      for (let j = 0; j < n; j++) {
        const fa = rnd(k, 103) * PI + Math.floor(j / 7) * 1.1,
          q = ((j % 7) / 6) * 2 - 1,
          sg = q < 0 ? PI : 0,
          c = [Math.cos(j * 2.4) * 0.06 * s, Math.sin(j * 2.4) * 0.06 * s];
        klinge(
          M,
          [x + c[0] + Math.cos(fa) * q * 0.03, y + c[1] + Math.sin(fa) * q * 0.03, -0.02],
          fa + sg,
          Math.abs(q) * 0.26 + 0.02,
          (0.62 + 0.26 * rnd(k + j, 104)) * s * g,
          0.027 * s,
          'schwert',
          0.1 + 0.5 * Math.pow(rnd(k + j, 105), 3),
          0.86 + 0.26 * rnd(k + j, 106),
          { dreh: PI / 2 + (rnd(k + j, 107) - 0.5) * 0.7, n: 4, t: d > 285 ? [1.6, 1.2, 0.7] : [1, 1, 1] }
        );
      }
      if (im(d, 138, 172))
        for (let j = 0; j < 4; j++) {
          const a = rnd(k + j, 108) * 6.283,
            t = klinge(
              M,
              [x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, 0],
              a,
              0.05 + 0.1 * rnd(k + j, 109),
              (0.7 + 0.16 * rnd(k + j, 110)) * s,
              0.009,
              'halm',
              0.05,
              0.9,
              { spitz: 0.7 }
            );
          kreuz(M, [t[0], t[1], t[2] - 0.055 * s], 0.115 * s, 0.115 * s, 'irisgelb', k + j);
        }
    },
    segge(M, x, y, s, k, d) {
      M.fuss(x, y);
      const n = Math.round(58 * Math.min(1.25, s)),
        w = wuchs(d);
      for (let j = 0; j < n; j++) {
        const q = Math.pow((j + 0.5) / n, 0.62),
          a = j * 2.399963 + rnd(k, 111),
          alt = rnd(k + j, 112) > 0.1 + 0.9 * w || rnd(k + j, 113) < 0.07;
        klinge(
          M,
          [x + Math.cos(a) * 0.05 * q * s, y + Math.sin(a) * 0.05 * q * s, -0.01],
          a,
          0.06 + q * 0.5,
          (0.42 + 0.24 * rnd(k + j, 114)) * s,
          0.0085 * s,
          alt ? 'stroh' : 'halm',
          0.75 + 0.75 * q,
          0.76 + 0.34 * rnd(k + j, 115),
          { n: 4, t: [0.88, 0.98, 0.9] }
        );
      }
      if (im(d, 105, 190))
        for (let j = 0; j < 6; j++) {
          const a = rnd(k + j, 116) * 6.283;
          karte(M, [x, y, 0.14 * s], a, 0.18 + 0.3 * rnd(k + j, 117), 0.42 * s, 0.05 * s, 'seggebl', {
            n: 2,
            hang: 0.4,
            f0: 0.8,
          });
        }
    },
    wasserminze(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      busch(M, x, y, k, {
        n: 20,
        L: 0.24 * s * g,
        b: 0.5,
        hoch: 0.03,
        r0: 0.17 * s,
        w0: 0.05,
        w1: 0.8,
        zelle: 'minze',
        f0: 0.38,
        t: [0.95, 0.9, 1.02],
      });
      if (im(d, 190, 265))
        busch(M, x, y, k + 3, {
          n: 9,
          L: 0.27 * s,
          b: 0.32,
          hoch: 0.05 * s,
          r0: 0.13 * s,
          w1: 0.45,
          zelle: 'minzebl',
          f0: 0.6,
        });
    },
    bachbunge(M, x, y, s, k, d) {
      const g = 0.45 + 0.55 * wuchs(d),
        bl = im(d, 130, 240);
      busch(M, x, y, k, {
        n: 19,
        L: 0.19 * s * g,
        b: 0.5,
        hoch: 0.02,
        r0: 0.2 * s,
        w0: 0.25,
        w1: 1.2,
        hang: -0.5,
        seg: 2,
        zelle: bl ? 'bachbunge' : 'minze',
        f0: 0.45,
        t: bl ? [1, 1, 1] : [0.95, 1.05, 0.9],
      });
    },
    vergissmeinnicht(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      busch(M, x, y, k, {
        n: 26,
        L: 0.2 * s * g,
        b: 0.5,
        hoch: 0.03,
        r0: 0.12 * s,
        w0: 0.05,
        w1: 0.85,
        zelle: im(d, 128, 250) ? 'vergiss' : 'thymian',
        f0: 0.5,
      });
    },
    // meadowsweet: tall red-brown stalks with dark toothed leaves, cream plumes at the top from mid June
    maedesuess(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      M.fuss(x, y);
      const n = Math.round(6 + 3 * rnd(k, 221)),
        bl = im(d, 163, 232),
        kn = im(d, 140, 162);
      for (let j = 0; j < n; j++) {
        const q = Math.sqrt((j + 0.4) / n),
          a = j * 2.399963 + rnd(k, 222),
          px = x + Math.cos(a) * 0.13 * q * s,
          py = y + Math.sin(a) * 0.13 * q * s,
          H = (0.66 + 0.32 * rnd(k + j, 223)) * s * g,
          w = 0.03 + 0.2 * q,
          f = 0.82 + 0.28 * rnd(k + j, 224);
        let t = null;
        for (const dr of [0.3, 0.3 + PI / 2]) {
          let c = [px, py, 0];
          for (let i = 0; i < 2; i++)
            c = karte(M, c, a, w, H / 2, 0.21 * s, 'maedesuessblatt', {
              dreh: dr + i * 0.7,
              f0: i ? 0.76 * f : 0.4 * f,
              f1: 0.98 * f,
              t: d > 262 ? [1.35, 1.05, 0.6] : [1, 1, 1],
            });
          t = c;
        }
        if (bl || kn || d > 232)
          kreuz(M, [t[0], t[1], t[2] - 0.05 * s], (bl ? 0.2 : 0.13) * s, (bl ? 0.18 : 0.1) * s, 'maedesuess', k + j, {
            f0: 0.8,
            f1: 1.12,
            w: w * 0.5,
            t: bl ? [1, 1, 1] : kn ? [0.72, 0.82, 0.48] : [0.55, 0.42, 0.26],
          });
      }
    },
    // ragged robin: a leafy foot, thin stalks, loose rose stars at the top
    lichtnelke(M, x, y, s, k, d) {
      const g = wuchs(d);
      if (g < 0.1) return;
      busch(M, x, y, k, {
        n: 13,
        L: 0.17 * s * g,
        b: 0.34,
        hoch: 0.02,
        r0: 0.07 * s,
        w0: 0.2,
        w1: 1.05,
        zelle: 'thymian',
        f0: 0.42,
      });
      if (!im(d, 130, 205)) return;
      for (let j = 0; j < 9; j++) {
        const a = j * 2.399963 + rnd(k, 231),
          q = Math.sqrt((j + 0.4) / 9),
          t = klinge(
            M,
            [x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, 0],
            a,
            0.05 + 0.24 * q,
            (0.32 + 0.16 * rnd(k + j, 232)) * s,
            0.006,
            'halm',
            0.12,
            0.86,
            { spitz: 0.7 }
          );
        kreuz(M, [t[0], t[1], t[2] - 0.03 * s], 0.075 * s, 0.085 * s, 'sternchen', k + j, {
          t: [1.05, 0.5, 0.78],
          w: 0.2,
        });
      }
    },
    // the grass at the very edge, few broad blades hanging over the water (the brook's natural edge: many of them, each cheap)
    randgras(M, x, y, s, k, d, o = {}) {
      M.fuss(x, y);
      const n = Math.round(12 * Math.min(1.5, s)),
        w = Math.max(0.3, wuchs(d));
      for (let j = 0; j < n; j++) {
        const a0 = j * 2.399963 + rnd(k, 251),
          q = (j + 0.5) / n,
          alt = rnd(k + j, 252) > w;
        klinge(
          M,
          [x + Math.cos(a0) * 0.07 * q * s, y + Math.sin(a0) * 0.05 * q * s, -0.015],
          (o.hin ?? a0) + (rnd(k + j, 253) - 0.5) * 2.2,
          0.05 + 0.45 * rnd(k + j, 254),
          (0.2 + 0.24 * rnd(k + j, 255)) * s,
          0.0092,
          alt ? 'stroh' : 'halm',
          0.55 + 0.75 * rnd(k + j, 256),
          0.8 + 0.42 * rnd(k + j, 257)
        );
      }
    },
    // the long grass of the bank as whole tufts on a few cards leaning out of one foot – full, and a tenth of what single blades cost
    bueschel(M, x, y, s, k, d, o = {}) {
      M.fuss(x, y);
      const g = 0.62 + 0.38 * Math.max(0, wuchs(d)),
        duerr = 1 - Math.max(0, wuchs(d)),
        n = o.karten || 4, // (fewer where many stand together)
        c = o.ton || [1, 1, 1];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 2 * PI + rnd(k, 271) * 3 + (rnd(k + j, 272) - 0.5) * 0.7,
          zu = o.hin == null ? 0 : 0.12 * Math.cos(a - o.hin), // a little more towards the water
          L = (0.34 + 0.14 * rnd(k + j, 273)) * s * g,
          f = 0.84 + 0.3 * rnd(k + j, 274);
        karte(
          M,
          [x + Math.cos(a) * 0.035 * s, y + Math.sin(a) * 0.035 * s, -0.02],
          a,
          0.13 + 0.3 * rnd(k + j, 275) + zu,
          L,
          L * 0.72,
          'bueschel',
          {
            n: 2,
            hang: 0.28 + 0.3 * rnd(k + j, 276),
            f0: 0.52 * f,
            f1: 1.08 * f,
            dreh: (rnd(k + j, 277) - 0.5) * 0.5,
            // (the picture's dry stalks take the green out of it: put back while it grows)
            t: [c[0] * mix(0.8, 1.45, duerr), c[1] * mix(1.02, 1.08, duerr), c[2] * mix(0.72, 0.86, duerr)],
          }
        );
      }
    },
    // a cushion of moss, flat, alone
    moos(M, x, y, s, k) {
      polster(M, x, y, 0.14 * s, 0.03 * s, 'mattemoos', 'mattemoos', k, { m: 0, t: [0.46, 0.54, 0.4] });
    },
    // the grass of the bank, bowing: o.hin (rad): over to that side
    gras(M, x, y, s, k, d, o = {}) {
      M.fuss(x, y);
      const n = Math.round(30 * Math.min(1.6, s)),
        w = Math.max(0.25, wuchs(d));
      for (let j = 0; j < n; j++) {
        const q = Math.pow((j + 0.5) / n, 0.55),
          a0 = j * 2.399963 + rnd(k, 118),
          a = o.hin != null ? o.hin + (rnd(k + j, 119) - 0.5) * 2.3 : a0,
          alt = rnd(k + j, 120) > w;
        klinge(
          M,
          [x + Math.cos(a0) * 0.07 * q * s, y + Math.sin(a0) * 0.07 * q * s, -0.01],
          a,
          0.08 + q * 0.62,
          (0.18 + 0.2 * rnd(k + j, 121)) * s,
          0.0062,
          alt ? 'stroh' : 'halm',
          0.75 + 0.75 * rnd(k + j, 122),
          0.78 + 0.36 * rnd(k + j, 123)
        );
      }
    },
  };
  function pflanze(M, p) {
    const u = p.u;
    MALT[u.art](M, p.c[0], p.c[1], u.s || 1, u.k || 1, u.d ?? tag(), u);
  }
  // ---------------------------------------------------------------- ground ----------------------------------------------------------------
  // the gravel and soil of a bed, following the bank: u: { P: outline, q: cell, art, uvm } – the material carries the picture (metres)
  function boden(M, p) {
    const u = p.u,
      N = GBFORM.netz(u.P, u.q || 0.3, u.saum ?? 0.14),
      m = u.uvm || 1,
      z0 = 0,
      hoch = u.hoch || 0.02;
    M.fuss();
    for (let i = 0; i < N.tri.length; i++) {
      const j = N.tri[i],
        x = N.pos[j * 2],
        y = N.pos[j * 2 + 1],
        s = N.s[j],
        f = 0.8 + 0.28 * GBFORM.rnd(Math.round(x * 9) + Math.round(y * 9) * 57, 5);
      // thin at its edge: it runs out into the grass
      M.p(x, y, z0 + mix(-0.03, hoch, ss(0, 0.16, s)), 0, 0, 1, x / m, y / m, f, f, f, 0);
    }
  }
  // loose pebbles lying flat round a bed: cards with holes on the ground – its edge frays into the grass
  function saum(M, p) {
    const [u0, v0, u1, v1] = B.uv('kiesel');
    for (const [x, y, r, k] of p.u.L) {
      const w = rnd(k, 131) * 6.283,
        c = Math.cos(w) * r,
        s = Math.sin(w) * r,
        f = 0.82 + 0.3 * rnd(k, 132);
      M.fuss();
      const E = [
        [-c + s, -s - c, u0, v0],
        [c + s, s - c, u1, v0],
        [c - s, s + c, u1, v1],
        [-c - s, -s + c, u0, v1],
      ];
      // four cells, so that it bends with the bank
      const pt = (i, j) => {
        const a = i / 2,
          b = j / 2,
          q = n => (E[0][n] * (1 - a) + E[1][n] * a) * (1 - b) + (E[3][n] * (1 - a) + E[2][n] * a) * b;
        M.p(x + q(0), y + q(1), 0.016 + (k % 5) * 0.0016, 0, 0, 1, q(2), q(3), f, f, f);
      };
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          pt(i, j);
          pt(i + 1, j);
          pt(i + 1, j + 1);
          pt(i, j);
          pt(i + 1, j + 1);
          pt(i, j + 1);
        }
    }
  }
  // a small slate with a name, stuck into the bed, leaning back a little: u: { n: 0 … 5, w: where it looks to (rad) }
  function schild(M, p) {
    const [x, y, z] = p.c,
      { n, w } = p.u,
      b = 0.07,
      h = 0.052,
      ca = Math.cos(w),
      sa = Math.sin(w),
      kip = 0.28,
      [u0, v0, u1, v1] = B.uv('schild' + n),
      E = (sx, t, vor) => [
        x - sa * sx * b + ca * (vor - Math.sin(kip) * t * h),
        y + ca * sx * b + sa * (vor - Math.sin(kip) * t * h),
        z + Math.cos(kip) * t * h,
      ],
      Q = (P, nx, ny, nz, uvs, f) => {
        for (const i of [0, 1, 2, 0, 2, 3]) M.p(...P[i], nx, ny, nz, uvs[i][0], uvs[i][1], f, f, f);
      };
    M.fuss(x, y);
    const T = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      R = [
        [u0 + 0.01, v0 - 0.012],
        [u0 + 0.02, v0 - 0.012],
        [u0 + 0.02, v0 - 0.018],
        [u0 + 0.01, v0 - 0.018],
      ];
    // the face, the back (plain slate), the edges between
    Q(
      [E(-1, -0.7, 0.004), E(1, -0.7, 0.004), E(1, 1, 0.004), E(-1, 1, 0.004)],
      ca,
      sa,
      0.3,
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ].map((q, i) => (i < 2 ? [q[0], v0] : q)),
      1
    );
    Q([E(1, -0.7, -0.004), E(-1, -0.7, -0.004), E(-1, 1, -0.004), E(1, 1, -0.004)], -ca, -sa, 0.1, R, 0.9);
    Q([E(-1, 1, 0.004), E(1, 1, 0.004), E(1, 1, -0.004), E(-1, 1, -0.004)], 0, 0, 1, R, 1.1);
    void T;
  }
  // ---------------- a round thing along a line: a branch, a rail, a jet: u: { L: [[x, y, z, r, r2?] …], n: sides, rau: uneven by this share, uvm:
  // metres of the picture, t: tint, zu: closed ends } – r2: the other half axis (upright) where the cross-section is no circle
  function rohr(M, p) {
    const u = p.u,
      L = u.L,
      n = u.n || 8,
      R = [],
      t = u.t || [1, 1, 1],
      rau = u.rau || 0,
      k = u.k || 1;
    let s = 0;
    // (lose: every ring stands on the ground at its own middle, its z over it – a root along the bank)
    M.fuss(p.c[0], p.c[1]);
    for (let i = 0; i < L.length; i++) {
      const a = L[Math.max(0, i - 1)],
        b = L[Math.min(L.length - 1, i + 1)],
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = Math.hypot(...d) || 1;
      if (i) s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]);
      d.forEach((_, j) => (d[j] /= l));
      // a side that stays level, and what stands on both
      let e = [d[1], -d[0], 0];
      const q = Math.hypot(e[0], e[1]);
      e = q < 0.05 ? [1, 0, 0] : [e[0] / q, e[1] / q, 0];
      const f = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]];
      R.push({ c: L[i], e, f, s, d });
    }
    const pt = (i, j) => {
      const q = R[i],
        w = (j / n) * 2 * PI,
        g =
          1 +
          rau *
            (Math.sin(w * 2 + k + q.s * 5) * 0.5 +
              Math.sin(w * 3 + k * 2 - q.s * 11) * 0.35 +
              Math.sin(w * 5 + q.s * 23) * 0.2),
        ce = Math.cos(w),
        sf = Math.sin(w),
        re = q.c[3] * g,
        rf = (q.c[4] ?? q.c[3]) * g,
        N = [0, 1, 2].map(c => (q.e[c] * ce) / (q.c[3] || 1) + (q.f[c] * sf) / ((q.c[4] ?? q.c[3]) || 1)),
        l = Math.hypot(...N) || 1;
      if (u.lose) M.fuss(q.c[0], q.c[1]);
      M.p(
        q.c[0] + q.e[0] * ce * re + q.f[0] * sf * rf,
        q.c[1] + q.e[1] * ce * re + q.f[1] * sf * rf,
        q.c[2] + q.e[2] * ce * re + q.f[2] * sf * rf,
        N[0] / l,
        N[1] / l,
        N[2] / l,
        (j / n) * 2 * PI * Math.max(0.02, q.c[3]) + k * 0.37,
        q.s,
        t[0],
        t[1],
        t[2],
        u.moos || 0
      );
    };
    for (let i = 0; i < R.length - 1; i++)
      for (let j = 0; j < n; j++) {
        pt(i, j);
        pt(i, j + 1);
        pt(i + 1, j + 1);
        pt(i, j);
        pt(i + 1, j + 1);
        pt(i + 1, j);
      }
    if (u.zu !== false)
      for (const [i, sg] of [
        [0, -1],
        [R.length - 1, 1],
      ]) {
        const q = R[i];
        if (u.lose) M.fuss(q.c[0], q.c[1]);
        for (let j = 0; j < n; j++)
          for (const w of sg > 0 ? [null, j, j + 1] : [null, j + 1, j]) {
            const a = w == null ? 0 : (w / n) * 2 * PI,
              r = w == null ? 0 : 1,
              ce = Math.cos(a) * r * q.c[3],
              sf = Math.sin(a) * r * (q.c[4] ?? q.c[3]);
            M.p(
              q.c[0] + q.e[0] * ce + q.f[0] * sf,
              q.c[1] + q.e[1] * ce + q.f[1] * sf,
              q.c[2] + q.e[2] * ce + q.f[2] * sf,
              q.d[0] * sg,
              q.d[1] * sg,
              q.d[2] * sg,
              ce,
              sf,
              t[0] * 0.8,
              t[1] * 0.8,
              t[2] * 0.8,
              0
            );
          }
      }
  }
  // ---------------- loops above each other: a trough, a slab with a grown edge, a lantern's roof: u: { R: [{ P: [[x, y] …], z, dz? } …] from
  // outside below to inside, all with as many points; oben, unten: closed; kante: true – edges stay sharp, laengs: 0 | 1 the grain }
  function loft(M, p) {
    const u = p.u,
      R = u.R,
      n = R[0].P.length,
      t = u.t || u.ton || [1, 1, 1],
      [cx, cy, cz] = p.c,
      co = Math.cos(p.rot || 0),
      si = Math.sin(p.rot || 0),
      rau = u.rau || 0,
      k = u.k || 1,
      X = R.map((r, i) =>
        r.P.map((q, j) => {
          const w =
              rau *
              (Math.sin(q[0] * 23 + k + i * 1.3) * Math.cos(q[1] * 19 + k * 2) +
                0.5 * Math.sin(q[0] * 51 - q[1] * 47 + i * 2.1 + k)),
            l = Math.hypot(q[0], q[1]) || 1,
            x = q[0] * (1 + w / l),
            y = q[1] * (1 + w / l);
          return [cx + x * co - y * si, cy + x * si + y * co, cz + r.z + (r.dz ? r.dz[j] : 0) + w * 0.6];
        })
      ),
      kr = (a, b, c) => {
        const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        return [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      },
      ein = v => {
        const l = Math.hypot(...v) || 1;
        return v.map(c => c / l);
      };
    M.fuss(cx, cy);
    const moos = u.moos || 0,
      uvOf = (q, N) => {
        const a = Math.abs(N[0]),
          b = Math.abs(N[1]),
          c = Math.abs(N[2]);
        const L = c >= a && c >= b ? [q[0], q[1]] : a >= b ? [q[1], q[2]] : [q[0], q[2]];
        return u.laengs ? [L[1], L[0]] : L;
      },
      pt = (q, N, f) => {
        const w = uvOf([q[0] - cx + k * 0.31, q[1] - cy, q[2] - cz], N);
        M.p(q[0], q[1], q[2], N[0], N[1], N[2], w[0], w[1], t[0] * f, t[1] * f, t[2] * f, moos);
      };
    for (let i = 0; i < R.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const j1 = (j + 1) % n,
          a = X[i][j],
          b = X[i][j1],
          c = X[i + 1][j1],
          d = X[i + 1][j],
          N = ein(kr(a, b, c).map((v, e) => v + kr(a, c, d)[e])),
          f = R[i].f ?? 1,
          g = R[i + 1].f ?? 1;
        pt(a, N, f);
        pt(b, N, f);
        pt(c, N, g);
        pt(a, N, f);
        pt(c, N, g);
        pt(d, N, g);
      }
    for (const [an, i, sg] of [
      [u.unten, 0, -1],
      [u.oben, R.length - 1, 1],
    ]) {
      if (!an) continue;
      const T = GBFORM.dreiecke(R[i].P.map(q => q)),
        N = [0, 0, sg],
        f = R[i].f ?? 1;
      for (let e = 0; e < T.length; e += 3)
        for (const j of sg > 0 ? [T[e], T[e + 1], T[e + 2]] : [T[e], T[e + 2], T[e + 1]]) pt(X[i][j], N, f);
    }
  }
  // ---------------- running water of its own over or beside the brook: u: { L: [[x, y, z, half width] …] along the flow, a: how it lies across } ----------------
  function wasserband(M, p) {
    const L = p.u.L,
      Q = [-1, -0.5, 0, 0.5, 1];
    M.fuss(p.c[0], p.c[1], p.wasser);
    let s = 0;
    const R = L.map((q, i) => {
      const a = L[Math.max(0, i - 1)],
        b = L[Math.min(L.length - 1, i + 1)],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (i) s += Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]);
      const ux = (b[0] - a[0]) / d,
        uy = (b[1] - a[1]) / d,
        dz = (b[2] - a[2]) / d,
        l = Math.hypot(dz, 1);
      return { q, n: [-uy, ux], s, N: [(-ux * dz) / l, (-uy * dz) / l, 1 / l] };
    });
    const pt = (r, e) =>
      M.p(
        r.q[0] + r.n[0] * r.q[3] * e,
        r.q[1] + r.n[1] * r.q[3] * e,
        r.q[2],
        r.N[0],
        r.N[1],
        r.N[2],
        -r.s / 1.2,
        (e * r.q[3]) / 1.2,
        1,
        1,
        1,
        0
      );
    for (let i = 0; i < R.length - 1; i++)
      for (let j = 0; j < Q.length - 1; j++) {
        pt(R[i], Q[j]);
        pt(R[i + 1], Q[j]);
        pt(R[i + 1], Q[j + 1]);
        pt(R[i], Q[j]);
        pt(R[i + 1], Q[j + 1]);
        pt(R[i], Q[j + 1]);
      }
  }
  // single cards given by hand: u: { L: [[x, y, z, a, w, l, b, cell, f, dreh, hang] …] } (karte above)
  function karten(M, p) {
    for (const [x, y, z, a, w, l, b, zelle, f = 1, dreh = 0, hang = 0] of p.u.L) {
      M.fuss(x, y, p.wasser);
      karte(M, [x, y, z], a, w, l, b, zelle, { f0: f, f1: f, dreh, hang, n: hang ? 3 : 1, auf: p.u.auf ?? 0.95 });
    }
  }
  // ---------------- wickerwork and cloth from the plants' picture: u: { R: [[radius, z, r2?] …] from below, n: sides, zelle, t: tint, innen: true –
  // seen from inside too, je: cells round it, boden: closed below } – round p.c, oval by p.s ----------------
  function korb(M, p) {
    const u = p.u,
      R = u.R,
      n = u.n || 14,
      je = u.je || Math.max(3, Math.round(n / 2)),
      [cx, cy, cz] = p.c,
      s = p.s || [1, 1],
      co = Math.cos(p.rot || 0),
      si = Math.sin(p.rot || 0),
      t = u.t || [1, 1, 1],
      [u0, v0, u1, v1] = B.uv(u.zelle || 'geflecht');
    M.fuss(cx, cy);
    const pt = (i, j, uu, vv, sg) => {
      const a = (j / n) * 2 * PI,
        x = Math.cos(a) * R[i][0] * s[0],
        y = Math.sin(a) * (R[i][2] ?? R[i][0]) * s[1],
        nx = Math.cos(a) * sg,
        ny = Math.sin(a) * sg,
        f = (sg < 0 ? 0.5 : 0.78) + 0.3 * (i / (R.length - 1));
      M.p(
        cx + x * co - y * si,
        cy + x * si + y * co,
        cz + R[i][1],
        nx * co - ny * si,
        nx * si + ny * co,
        0.35,
        mix(u0, u1, uu),
        mix(v0, v1, vv),
        t[0] * f,
        t[1] * f,
        t[2] * f
      );
    };
    const w = n / je; // sides per cell
    for (let i = 0; i < R.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const a = (j % w) / w,
          b = a + 1 / w;
        for (const sg of u.innen ? [1, -1] : [1])
          for (const [ii, jj, uu, vv] of [
            [i, j, a, 0],
            [i, j + 1, b, 0],
            [i + 1, j + 1, b, 1],
            [i, j, a, 0],
            [i + 1, j + 1, b, 1],
            [i + 1, j, a, 1],
          ])
            pt(ii, jj, uu, vv, sg);
      }
  }
  // a cushion, a folded blanket: a pillow over a rectangle: u: { b, l, h (m), zelle, t, je: [cells across, along] } round p.c, turned by p.rot
  function kissen(M, p) {
    const u = p.u,
      [cx, cy, cz] = p.c,
      co = Math.cos(p.rot || 0),
      si = Math.sin(p.rot || 0),
      je = u.je || [3, 3],
      n = 2, // points per cell
      [u0, v0, u1, v1] = B.uv(u.zelle || 'geflecht'),
      t = u.t || [1, 1, 1],
      nx = je[0] * n,
      ny = je[1] * n,
      kipp = u.kipp || 0;
    M.fuss(cx, cy);
    const hoch = (a, b) => Math.pow(Math.max(0, (1 - Math.pow(Math.abs(a), 3)) * (1 - Math.pow(Math.abs(b), 3))), 0.5);
    const pt = (i, j, uu, vv) => {
      const a = (i / nx) * 2 - 1,
        b = (j / ny) * 2 - 1,
        z = u.h * hoch(a, b),
        x = (a * u.b) / 2,
        y = (b * u.l) / 2,
        N = [a * a * a * 0.9, b * b * b * 0.9 - Math.sin(kipp), 1],
        l = Math.hypot(...N),
        y1 = y * Math.cos(kipp) - z * Math.sin(kipp),
        z1 = y * Math.sin(kipp) + z * Math.cos(kipp),
        f = 0.7 + 0.35 * hoch(a, b);
      M.p(
        cx + x * co - y1 * si,
        cy + x * si + y1 * co,
        cz + z1,
        (N[0] * co - N[1] * si) / l,
        (N[0] * si + N[1] * co) / l,
        N[2] / l,
        mix(u0, u1, uu),
        mix(v0, v1, vv),
        t[0] * f,
        t[1] * f,
        t[2] * f
      );
    };
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const a = (i % n) / n,
          b = (j % n) / n,
          e = 1 / n;
        pt(i, j, a, b);
        pt(i + 1, j, a + e, b);
        pt(i + 1, j + 1, a + e, b + e);
        pt(i, j, a, b);
        pt(i + 1, j + 1, a + e, b + e);
        pt(i, j + 1, a, b + e);
      }
  }
  const FORMEN = { fels, kiesel, pflanze, boden, saum, schild, rohr, loft, wasserband, karten, korb, kissen };
  function netz(p) {
    const M = bauer(p.fuss, p.auf || 0, p.wasser);
    if (p.u.f === 'fels') {
      M.fuss(p.c[0], p.c[1], p.wasser);
      p = Object.assign({}, p, { fz: p.u.fz });
    }
    (FORMEN[p.u.f] || (() => {}))(M, p);
    return M.fertig();
  }
  // ---------------------------------------------------------------- setting them ----------------------------------------------------------------
  // the points of a rectangle with round corners (hx, hy: half sizes, r: the corners' radius), n for each corner
  function eckig(hx, hy, r, n = 4) {
    const P = [];
    for (let e = 0; e < 4; e++) {
      const sx = e === 0 || e === 3 ? 1 : -1,
        sy = e < 2 ? 1 : -1;
      for (let i = 0; i <= n; i++) {
        const a = ((e + i / n) * PI) / 2;
        P.push([sx * (hx - r) + Math.cos(a) * r, sy * (hy - r) + Math.sin(a) * r]);
      }
    }
    return P;
  }
  // what belongs to the part itself, taken out of its looks: fuss, auf, wasser (bauer above)
  function teil(q) {
    const x = {};
    for (const k of ['fuss', 'auf', 'wasser'])
      if (q[k] != null) {
        x[k] = q[k];
        delete q[k];
      }
    return x;
  }
  // parts for the kit of gb_bau.js: every one a „ball“ for the rest of the program (its box, its place), its looks in u
  function kit(K, o, vorn) {
    const yB = o.d / 2 + vorn; // the brook's middle
    const Z = {
      yB,
      a: y => yB - y, // a point's distance from the brook's middle
      y: a => yB - a,
      hoehe: y => prof(yB - y), // the bank's height there (without the page: as it really is)
      zahl: { pflanzen: {}, steine: 0, kg: 0 },
      // a stone lying on the bank, tief: the share of its height in the ground
      stein(x, y, r, u = {}) {
        const s = u.s || [1.25, 0.95],
          sz = u.sz || 0.72,
          tief = u.tief ?? 0.36,
          c = [x, y, r * sz * (1 - 2 * tief) + (u.dz || 0)],
          q = Object.assign({ f: 'fels' }, u);
        delete q.s;
        delete q.sz;
        delete q.rot;
        const x0 = teil(q);
        K.ball('u_stein', c, r, sz, 1, Object.assign({ s, rot: u.rot || 0, u: q, det: u.det }, x0));
        Z.zahl.steine++;
        Z.zahl.kg += 4.19 * r * r * r * s[0] * s[1] * sz * 0.8 * 2600;
      },
      kiesel(L, u = {}) {
        if (!L.length) return;
        const kx = GBFORM.kasten(L);
        const q = Object.assign({ f: 'kiesel', L, toene: ['kalk', 'grau', 'porphyr', 'sand'] }, u),
          x0 = teil(q);
        K.ball(
          'u_stein',
          [(kx[0] + kx[1]) / 2, (kx[2] + kx[3]) / 2, 0],
          Math.max(0.05, (kx[1] - kx[0]) / 2),
          0.05,
          0,
          Object.assign({ u: q }, x0)
        );
      },
      pflanze(art, x, y, s = 1, k = 1, u = {}) {
        const A = ART[art];
        if (!A) return;
        const q = Object.assign({ f: 'pflanze', art, s, k }, u),
          x0 = teil(q);
        K.ball('u_gruen', [x, y, x0.auf || 0], Math.max(0.05, A.r * s), 0.4, 0, Object.assign({ u: q }, x0));
        if (A.eur) Z.zahl.pflanzen[art] = (Z.zahl.pflanzen[art] || 0) + 1;
      },
      boden(m, P, u = {}) {
        const kx = GBFORM.kasten(P);
        const q = Object.assign({ f: 'boden', P }, u),
          x0 = teil(q);
        K.ball(
          m,
          [(kx[0] + kx[1]) / 2, (kx[2] + kx[3]) / 2, x0.auf || 0],
          Math.max(0.1, (kx[1] - kx[0]) / 2),
          0.02,
          0,
          Object.assign({ u: q }, x0)
        );
      },
      saum(L) {
        if (!L.length) return;
        const kx = GBFORM.kasten(L);
        K.ball('u_gruen', [(kx[0] + kx[1]) / 2, (kx[2] + kx[3]) / 2, 0], Math.max(0.05, (kx[1] - kx[0]) / 2), 0.02, 0, {
          u: { f: 'saum', L },
        });
      },
      schild(n, x, y, z, w, fuss) {
        K.ball('u_gruen', [x, y, z], 0.07, 0.6, 0, Object.assign({ u: { f: 'schild', n, w } }, fuss ? { fuss } : {}));
      },
      // a part of any other shape made here (rohr, loft, wasserband, karten …)
      teil(m, f, c, r, u = {}, sz = 1) {
        const q = Object.assign({ f }, u),
          x0 = teil(q);
        if (q.rot != null) {
          x0.rot = q.rot;
          delete q.rot;
        }
        K.ball(m, c, r, sz, 0, Object.assign({ u: q }, x0));
      },
      // the plants into the list, kind by kind
      liste() {
        for (const [art, n] of Object.entries(Z.zahl.pflanzen)) K.fl('Garten', 'Pflanze ' + ART[art].name, n, 'Stück');
      },
    };
    return Z;
  }
  // ---------------------------------------------------------------- list and adviser ----------------------------------------------------------------
  // rough prices of 2026 (nursery, quarry, builders' merchant), by the row's beginning: euro per unit
  const PREISE = [
    ['Uferstein Findlinge', 145],
    ['Uferstein Muschelkalk, lagerhaft', 190],
    ['Uferstein Sandstein, lagerhaft', 210],
    ['Uferstein Muschelkalk', 130],
    ['Uferstein Sandstein', 150],
    ['Kies 8/32', 5],
    ['Kräutererde', 48],
    ['Tontöpfe', 16],
    ['Schiefertafeln', 2.5],
    ['Trittplatten Naturstein, dick', 34],
    ['Sitzstein', 90],
    ['Laterne aus Eisen', 34],
    ['Windlicht im Glas', 6],
    ['Schäferhaken', 22],
    ['Weidenkorb mit Wolldecke', 75],
    ['Holzbauschrauben Edelstahl', 0.45],
    ['Wasserrad', 85],
    ['Vogeltränke', 78],
    ['Weidenkorb, bepflanzt', 38],
    ...Object.values(ART).map(a => ['Pflanze ' + a.name, a.eur]),
  ];
  const preis = bez => {
    const p = PREISE.find(e => bez.startsWith(e[0]));
    return p ? p[1] : null;
  };
  // hours of work per m² of the place (two people, by hand)
  const STUNDEN = {
    'ufer-steingarten': 1.3,
    'ufer-kraeuter': 2.4,
    'ufer-wild': 0.8,
    'ufer-tritte': 0.9,
    'ufer-bruecke': 3.4,
    'ufer-bank': 1.5,
    'ufer-lichter': 0.3,
    'ufer-stufe': 0.7,
    'ufer-rad': 1.2,
    'ufer-wurzel': 0.6,
    'ufer-traenke': 0.7,
  };
  // T: the type (nothing when it is none of ours), db: metres from the brook's middle to its nearest corner → [[lvl, k, text, grund] …]
  function rat(T, B, db, quelle) {
    if (!T || !T.ufer) return [];
    const L = [];
    if (db > 3)
      L.push([
        'hint',
        'ufer-weg',
        `${T.name}: steht nicht am Bach – dafür ist er gedacht.`,
        'Im Plan näher ans Wasser ziehen: er rückt von selbst an das Ufer und dreht sich zum Bach.',
      ]);
    if (T.ufer.rat) L.push(...T.ufer.rat(B, quelle));
    return L;
  }
  return {
    NORM,
    preis,
    STUNDEN,
    rat,
    mass,
    prof,
    aus,
    abschnitt,
    lauf,
    da,
    ort,
    mitteVon,
    WASSER,
    wasser,
    netz,
    kit,
    eckig,
    ton,
    TOENE,
    pflanzen: ART,
    tag,
    ss,
    mix,
    clamp,
    r2,
  };
})();
if (typeof window !== 'undefined') window.GBUFER = GBUFER;
