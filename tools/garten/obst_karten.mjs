// natur-baeume: the cards of the fruit trees (library, shelf „Pflanzen“) – fruit and habit of every variety, drawn without a browser.
//   node tools/garten/obst_karten.mjs                    all fruit trees of the plant database, the young trees of today
//   node tools/garten/obst_karten.mjs apfel-remo …       only these (also heute-jung-red … heute-pflanzloecher, the young trees of today)
//   … --nach DIR                                         into another folder;  --grob   quick and coarse (to look at while working on it)
// Writes viz3/extra/garten-bilder/dist/gbau/bilder/pflanze-<id>.jpg (400 × 300, at most 30 kB; needs python3 with Pillow for the JPEG).
//
// In June and from afar all fruit trees look the same, that is why tools/garten/bilder.py leaves them to this file. A card shows what one buys the
// tree for: in front a twig with ripe fruits (shape, skin, size, how they hang), behind it the tree in its habit (darstellung.krone: rund,
// breit, oval, ueberhaengend; height from hoehe_m, stem from the tree form) on a meadow, its fruits as dots in the crown.
// Everything is geometry with a colour function, nothing is loaded. Two layers (the twig in centimetres, the garden in metres), each drawn into a
// buffer of what is seen where, then lit by the sun and by a score of directions of the sky, each with a depth map of its own – so leaves and
// fruits shade each other as they do outdoors. A new variety needs a line in SORTEN; without one it gets the fruit of its kind.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'),
  ZIEL = path.join(WURZEL, 'viz3/extra/garten-bilder/dist/gbau/bilder'),
  PFLANZEN = path.join(WURZEL, 'viz3/extra/pflanzen/dist/gartenplaner/pflanzen.json'),
  B = 400,
  H = 300,
  MAX = process.argv.includes('--kb') ? +process.argv.splice(process.argv.indexOf('--kb'), 2)[1] * 1000 : 30000;

// ---------------- numbers, colours, noise ----------------
const klemm = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  misch = (a, b, t) => a + (b - a) * t,
  stufe = (a, b, x) => {
    const t = klemm((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  norm = v => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
  kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// '#rrggbb' → linear light
const lin = hex =>
  [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
function wuerfel(s) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const saatVon = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hs = (x, y, z) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function rausch(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z);
  let u = x - i,
    v = y - j,
    w = z - k;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const e = (a, b, t) => a + (b - a) * t;
  return e(
    e(e(hs(i, j, k), hs(i + 1, j, k), u), e(hs(i, j + 1, k), hs(i + 1, j + 1, k), u), v),
    e(e(hs(i, j, k + 1), hs(i + 1, j, k + 1), u), e(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), u), v),
    w
  );
}
const wolke = (x, y, z, n = 3) => {
  let s = 0,
    a = 0.5,
    g = 0;
  for (let i = 0; i < n; i++) {
    s += a * rausch(x, y, z);
    g += a;
    a *= 0.5;
    x = x * 2.03 + 7.1;
    y = y * 2.03 + 3.7;
    z = z * 2.03 + 1.3;
  }
  return s / g;
};

// ---------------- the light: a fair day in late summer, the sun behind the viewer's left shoulder ----------------
const SONNE = norm([-0.62, 0.7, 0.62]),
  SONNENLICHT = [3.35, 3.02, 2.5],
  WIESENLICHT = [0.13, 0.165, 0.055];
const himmel = (x, y, z) => {
  const h = Math.pow(klemm(y), 0.5),
    s = Math.pow(klemm(x * SONNE[0] + y * SONNE[1] + z * SONNE[2]), 6) * 0.35;
  return [misch(0.72, 0.26, h) + s, misch(0.8, 0.42, h) + s * 0.9, misch(0.86, 0.74, h) + s * 0.75];
};
// so many directions spread over the upper half of the sky
const RICHTUNGEN = n => {
  const L = [];
  for (let i = 0; i < n; i++) {
    const y = 0.1 + (0.9 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y),
      a = i * 2.399963;
    L.push([r * Math.cos(a), y, r * Math.sin(a)]);
  }
  return L;
};

// ---------------- what is drawn: triangles, per corner a place, a normal and three numbers for the colour function ----------------
class Netz {
  p = [];
  n = [];
  q = [];
  i = [];
  m = [];
  get zahl() {
    return this.p.length / 3;
  }
  ecke(p, n, a, b, c) {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.q.push(a, b, c);
  }
  drei(a, b, c, m) {
    this.i.push(a, b, c);
    this.m.push(m);
  }
}
// a grid of (nu + 1) × (nv + 1) corners from ort(u, v) → place; the normals come from the finished surface
function flaeche(N, nu, nv, ort, zahlen, m) {
  const o = N.zahl,
    P = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(ort(i / nu, j / nv));
  const g = (i, j) => P[klemm(j, 0, nv) * (nu + 1) + klemm(i, 0, nu)],
    rund = Math.hypot(...plus(g(0, nv >> 1), g(nu, nv >> 1), -1)) < 1e-6;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const l = rund && i === 0 ? g(nu - 1, j) : g(i - 1, j),
        r = rund && i === nu ? g(1, j) : g(i + 1, j);
      let n = norm(kreuz(plus(r, l, -1), plus(g(i, j + 1), g(i, j - 1), -1)));
      if (!(Math.abs(punkt(n, n) - 1) < 0.01)) n = [0, j < nv / 2 ? 1 : -1, 0];
      const z = zahlen(i / nu, j / nv);
      N.ecke(P[j * (nu + 1) + i], n, z[0], z[1], z[2]);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = o + j * (nu + 1) + i,
        b = a + nu + 1;
      N.drei(a, b, a + 1, m);
      N.drei(b, b + 1, a + 1, m);
    }
}
// a round twig along points with radii
function rohr(N, pts, rad, ecken, m, saat = 0) {
  const o = N.zahl;
  let q = [0, 0, 1];
  for (let k = 0; k < pts.length; k++) {
    const t = norm(plus(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)], -1));
    let a = kreuz(t, q);
    if (Math.hypot(...a) < 1e-3) a = kreuz(t, [1, 0, 0]);
    a = norm(a);
    q = kreuz(a, t);
    for (let e = 0; e < ecken; e++) {
      const w = (e / ecken) * 2 * Math.PI,
        n = [0, 1, 2].map(i => a[i] * Math.cos(w) + q[i] * Math.sin(w));
      N.ecke(plus(pts[k], n, rad[k]), n, e / ecken, k / (pts.length - 1), saat);
    }
  }
  for (let k = 0; k + 1 < pts.length; k++)
    for (let e = 0; e < ecken; e++) {
      const a = o + k * ecken + e,
        b = o + k * ecken + ((e + 1) % ecken);
      N.drei(a, b, a + ecken, m);
      N.drei(b, b + ecken, a + ecken, m);
    }
}
// Catmull-Rom through points given as arrays of equal length, t 0…1
const kurve = (P, t) => {
  const x = klemm(t, 0, 1) * (P.length - 1),
    i = Math.min(P.length - 2, Math.floor(x)),
    f = x - i,
    a = P[Math.max(0, i - 1)],
    b = P[i],
    c = P[i + 1],
    d = P[Math.min(P.length - 1, i + 2)];
  return b.map(
    (_, k) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * f +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f +
        (3 * b[k] - 3 * c[k] + d[k] - a[k]) * f * f * f)
  );
};

// ---------------- drawing: what is seen where, then the light ----------------
// fills the buffers with the nearest triangle (Z: greater is nearer); IDX etc. may be missing (a depth map)
function male(I, X, Y, Z, w, h, zb, id, bu, bv) {
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t],
      b = I[t + 1],
      c = I[t + 2],
      ax = X[a],
      ay = Y[a],
      bx = X[b],
      by = Y[b],
      cx = X[c],
      cy = Y[c],
      D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (!(D > 1e-7 || D < -1e-7)) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)),
      y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    if (x1 < x0 || y1 < y0) continue;
    const k = 1 / D,
      za = Z[a],
      zu = Z[b] - za,
      zv = Z[c] - za,
      ux = (cy - ay) * k,
      uy = (ax - cx) * k,
      vx = (ay - by) * k,
      vy = (bx - ax) * k;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5 - ay;
      let px = x0 + 0.5 - ax,
        u = px * ux + py * uy,
        v = px * vx + py * vy;
      for (let x = x0, o = y * w + x0; x <= x1; x++, o++, u += ux, v += vx) {
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = za + u * zu + v * zv;
        if (z <= zb[o]) continue;
        zb[o] = z;
        if (id) {
          id[o] = t / 3;
          bu[o] = u;
          bv[o] = v;
        }
      }
    }
  }
}
// a light from a direction with the map of what it reaches first
function karte(P, I, d, n) {
  const a = norm(kreuz(Math.abs(d[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], d)),
    b = kreuz(d, a),
    z = P.length / 3,
    X = new Float32Array(z),
    Y = new Float32Array(z),
    Z = new Float32Array(z);
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (let i = 0; i < z; i++) {
    const x = P[i * 3],
      y = P[i * 3 + 1],
      q = P[i * 3 + 2];
    X[i] = x * a[0] + y * a[1] + q * a[2];
    Y[i] = x * b[0] + y * b[1] + q * b[2];
    Z[i] = x * d[0] + y * d[1] + q * d[2];
  }
  // (as large as what throws a shade, not as the meadow: outside of it the light is free)
  for (const i of I) {
    if (X[i] < x0) x0 = X[i];
    if (X[i] > x1) x1 = X[i];
    if (Y[i] < y0) y0 = Y[i];
    if (Y[i] > y1) y1 = Y[i];
  }
  const k = (n - 4) / Math.max(x1 - x0, y1 - y0),
    zb = new Float32Array(n * n).fill(-1e9);
  for (let i = 0; i < z; i++) {
    X[i] = (X[i] - x0) * k + 2;
    Y[i] = (Y[i] - y0) * k + 2;
  }
  male(I, X, Y, Z, n, n, zb);
  return { a, b, d, k, x0, y0, n, zb };
}
const lichtAn = (L, x, y, z, jx, jy, vor) => {
  const u = ((x * L.a[0] + y * L.a[1] + z * L.a[2] - L.x0) * L.k + 2 + jx) | 0,
    v = ((x * L.b[0] + y * L.b[1] + z * L.b[2] - L.y0) * L.k + 2 + jy) | 0;
  if (u < 0 || v < 0 || u >= L.n || v >= L.n) return 1;
  return x * L.d[0] + y * L.d[1] + z * L.d[2] + vor >= L.zb[v * L.n + u] ? 1 : 0;
};
// the picture of a layer: { sicht: P → [X, Y, Z] in pixels, werfer: triangles that cast shadows, stoffe, weich: penumbra, vor: bias }
//   → { rgb: sum of the display colours per pixel of B × H, deck: how much of it is covered }
const C = { r: 0, g: 0, b: 0, rau: 0.5, glanz: 1, tr: 0, tg: 0, tb: 0, samt: 0, dichte: 1 };
function schicht(N, o) {
  const P = Float32Array.from(N.p),
    NN = Float32Array.from(N.n),
    Q = Float32Array.from(N.q),
    I = Uint32Array.from(N.i),
    M = Uint8Array.from(N.m),
    s = o.fein,
    w = Math.round(B * s),
    h = Math.round(H * s),
    z = P.length / 3,
    X = new Float32Array(z),
    Y = new Float32Array(z),
    Z = new Float32Array(z);
  for (let i = 0; i < z; i++) {
    const v = o.sicht(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    X[i] = v[0] * s;
    Y[i] = v[1] * s;
    Z[i] = v[2];
  }
  const zb = new Float32Array(w * h).fill(o.fern ?? -1e9),
    id = new Int32Array(w * h).fill(-1),
    bu = new Float32Array(w * h),
    bv = new Float32Array(w * h);
  male(I, X, Y, Z, w, h, zb, id, bu, bv);
  // what throws a shade: in the garden all but the ground, as far as it stands near the tree
  const W = o.kreis
      ? I.filter((_, i) => M[(i / 3) | 0] && Math.hypot(P[I[i - (i % 3)] * 3], P[I[i - (i % 3)] * 3 + 2]) < o.kreis)
      : I,
    sonne = karte(P, W, SONNE, o.gross),
    LL = RICHTUNGEN(o.himmel).map(d => Object.assign(karte(P, W, d, o.klein), { c: himmel(d[0], d[1], d[2]) })),
    nl = LL.length,
    gew = 2 / nl,
    rgb = new Float32Array(B * H * 3),
    deck = new Float32Array(B * H),
    A = o.auge;
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k++) {
      const t = id[k];
      if (t < 0) continue;
      const a = I[t * 3],
        b = I[t * 3 + 1],
        c = I[t * 3 + 2],
        v = bu[k],
        u = bv[k],
        r = 1 - u - v,
        px = r * P[a * 3] + v * P[b * 3] + u * P[c * 3],
        py = r * P[a * 3 + 1] + v * P[b * 3 + 1] + u * P[c * 3 + 1],
        pz = r * P[a * 3 + 2] + v * P[b * 3 + 2] + u * P[c * 3 + 2];
      let nx = r * NN[a * 3] + v * NN[b * 3] + u * NN[c * 3],
        ny = r * NN[a * 3 + 1] + v * NN[b * 3 + 1] + u * NN[c * 3 + 1],
        nz = r * NN[a * 3 + 2] + v * NN[b * 3 + 2] + u * NN[c * 3 + 2],
        l = 1 / (Math.hypot(nx, ny, nz) || 1);
      nx *= l;
      ny *= l;
      nz *= l;
      // to the eye
      let vx = 0,
        vy = 0,
        vz = 1;
      if (A) {
        vx = A[0] - px;
        vy = A[1] - py;
        vz = A[2] - pz;
        l = 1 / Math.hypot(vx, vy, vz);
        vx *= l;
        vy *= l;
        vz *= l;
      }
      const S = o.stoffe[M[t]];
      let nv = nx * vx + ny * vy + nz * vz,
        hinten = false;
      if (S.blatt && nv < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
        nv = -nv;
        hinten = true;
      }
      if (nv < 0.02) nv = 0.02;
      C.tr = C.tg = C.tb = C.samt = 0;
      C.dichte = 1;
      S.farbe(
        C,
        r * Q[a * 3] + v * Q[b * 3] + u * Q[c * 3],
        r * Q[a * 3 + 1] + v * Q[b * 3 + 1] + u * Q[c * 3 + 1],
        r * Q[a * 3 + 2] + v * Q[b * 3 + 2] + u * Q[c * 3 + 2],
        hinten,
        px,
        py,
        pz
      );
      const f = o.vor,
        qx = px + nx * f,
        qy = py + ny * f,
        qz = pz + nz * f,
        dr = hs(x, y, 5) * 6.2832;
      // the sun: a dozen looks into its map, spread over the half-shade
      let an = 0;
      for (let i = 0; i < 10; i++) {
        const g = Math.sqrt((i + 0.5) / 10) * o.weich * sonne.k,
          e = dr + i * 2.399963;
        an += lichtAn(sonne, qx, qy, qz, Math.cos(e) * g, Math.sin(e) * g, f);
      }
      an /= 10;
      const ns = nx * SONNE[0] + ny * SONNE[1] + nz * SONNE[2],
        wr = S.weich || 0,
        hell = (klemm((ns + wr) / (1 + wr)) * an) / Math.PI,
        durch = (klemm(-ns) * an) / Math.PI;
      let er = SONNENLICHT[0] * hell,
        eg = SONNENLICHT[1] * hell,
        eb = SONNENLICHT[2] * hell,
        fr = SONNENLICHT[0] * durch,
        fg = SONNENLICHT[1] * durch,
        fb = SONNENLICHT[2] * durch,
        frei = 0;
      const jx = hs(x, y, 1) * 2.4 - 1.2,
        jy = hs(x, y, 2) * 2.4 - 1.2;
      for (let i = 0; i < nl; i++) {
        const E = LL[i],
          c0 = nx * E.d[0] + ny * E.d[1] + nz * E.d[2];
        if (c0 <= 0 && !C.tr) continue;
        if (!lichtAn(E, qx, qy, qz, jx, jy, f * 1.5)) continue;
        if (c0 > 0) {
          er += E.c[0] * c0 * gew;
          eg += E.c[1] * c0 * gew;
          eb += E.c[2] * c0 * gew;
          frei += c0 * gew;
        } else {
          fr -= E.c[0] * c0 * gew;
          fg -= E.c[1] * c0 * gew;
          fb -= E.c[2] * c0 * gew;
        }
      }
      // what comes back from the meadow, and a rest that is everywhere
      const u0 = 0.5 - 0.5 * ny,
        fre = klemm(frei * 1.25 + 0.12),
        gl = (o.wiese ?? 1) * u0 * (0.35 + 0.65 * fre) + 0.1;
      er += WIESENLICHT[0] * gl;
      eg += WIESENLICHT[1] * gl;
      eb += WIESENLICHT[2] * gl + 0.012;
      let cr = C.r * er + C.tr * fr,
        cg = C.g * eg + C.tg * fg,
        cb = C.b * eb + C.tb * fb;
      // the sheen: the sun's glint and the sky mirrored on the skin
      if (C.glanz > 0) {
        const hx = SONNE[0] + vx,
          hy = SONNE[1] + vy,
          hz = SONNE[2] + vz,
          hl = 1 / Math.hypot(hx, hy, hz),
          nh = klemm((nx * hx + ny * hy + nz * hz) * hl),
          vh = klemm((vx * hx + vy * hy + vz * hz) * hl),
          a2 = Math.pow(C.rau, 4),
          dd = nh * nh * (a2 - 1) + 1,
          F = 0.04 + 0.96 * Math.pow(1 - vh, 5),
          ne = klemm(ns, 0.02, 1),
          kk = (C.rau + 1) ** 2 / 8,
          G = 1 / ((ne * (1 - kk) + kk) * (nv * (1 - kk) + kk)),
          sp = ns > 0 ? ((F * a2) / (Math.PI * dd * dd)) * G * 0.25 * ne * an * C.glanz : 0,
          rx = 2 * nv * nx - vx,
          ry = 2 * nv * ny - vy,
          rz = 2 * nv * nz - vz,
          FE = (0.04 + (1 - C.rau * 0.75) * 0.96 * Math.pow(1 - nv, 5)) * C.glanz * (0.25 + 0.75 * fre),
          E = himmel(rx, ry, rz),
          auf = stufe(-0.35, 0.45, ry),
          wo = S.wolke ? 1 + S.wolke * stufe(0.5, 0.8, wolke(rx * 2.2 + 4, ry * 3, rz * 2.2, 2)) : 1;
        cr += SONNENLICHT[0] * sp + FE * misch(0.12, E[0] * wo, auf);
        cg += SONNENLICHT[1] * sp + FE * misch(0.15, E[1] * wo, auf);
        cb += SONNENLICHT[2] * sp + FE * misch(0.06, E[2] * wo, auf);
      }
      // down on peaches and quinces: a light seam where one looks along the skin
      if (C.samt) {
        const e = C.samt * Math.pow(1 - nv, 2.2) * (0.35 + 0.65 * an);
        cr += e * (er + 0.12);
        cg += e * (eg + 0.12);
        cb += e * (eb + 0.12);
      }
      if (o.dunst) {
        const e = o.dunst(px, py, pz);
        cr = misch(cr, 0.62, e);
        cg = misch(cg, 0.72, e);
        cb = misch(cb, 0.8, e);
      }
      const j = (Math.floor(y / s) * B + Math.floor(x / s)) * 3,
        e = 1 / (s * s);
      rgb[j] += film(cr) * e;
      rgb[j + 1] += film(cg) * e;
      rgb[j + 2] += film(cb) * e;
      deck[j / 3] += e;
    }
  return { rgb, deck };
}
// light → display (sRGB 0…1): a film curve with a soft shoulder
const film = x => {
  x *= 0.92;
  const v = klemm((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
};

// ---------------- skins: what colour a fruit has where; q = (round 0…1, from the stem 0 to the calyx 1, seed) ----------------
const setze = (a, rau, glanz) => {
    C.r = a[0];
    C.g = a[1];
    C.b = a[2];
    C.rau = rau;
    C.glanz = glanz;
  },
  auf = (a, t) => {
    C.r += (a[0] - C.r) * t;
    C.g += (a[1] - C.g) * t;
    C.b += (a[2] - C.b) * t;
  };
// a dot of an uneven grid on the skin (lenticels), a share of them left out: 0…1
function tupfen(a, t, n, saat, gross, anteil = 1) {
  const j = Math.floor(t * n),
    k = Math.max(3, Math.round(2 * n * Math.sin((Math.PI * (j + 0.5)) / n))),
    i = Math.floor(a * k),
    g = hs(i, j, saat + 3);
  if (hs(j, i, saat + 5) > anteil) return 0;
  const x = a * k - i - 0.25 - 0.5 * hs(i, j, saat),
    y = t * n - j - 0.25 - 0.5 * hs(i, j, saat + 1);
  return 1 - stufe(gross * (0.3 + 0.5 * g), gross * (0.5 + 0.8 * g), Math.hypot(x, y));
}
// the side that hung in the sun, uneven: 0…1 (deck: how much of the fruit is coloured)
const backe = (a, t, saat, deck) => {
  const p = Math.PI * t,
    x = Math.sin(p) * Math.cos(2 * Math.PI * a),
    y = Math.cos(p),
    z = Math.sin(p) * Math.sin(2 * Math.PI * a),
    s = 0.5 + 0.5 * (-0.62 * x + 0.3 * y + 0.72 * z),
    w = wolke(x * 1.7 + saat, y * 1.7, z * 1.7);
  return stufe(1.02 - deck, 1.42 - deck, s + (w - 0.5) * 0.5);
};
const streif = (a, t, saat, n) =>
  rausch(a * n + saat, t * 1.7 + saat, 3) * 0.6 + rausch(a * n * 2.3, t * 2.6 + saat, 8) * 0.4;
// apples: ground colour, the red over it (deck), striped or even, dots, russet in the hollow of the stem
function apfel(o) {
  const g = lin(o.grund),
    r = lin(o.rot),
    d = lin(o.dunkel || o.rot).map(v => v * (o.dunkel ? 1 : 0.55)),
    p = lin(o.punkt || '#ecd9a4'),
    k = lin('#a08a4c');
  return {
    weich: 0.12,
    wolke: 1.2,
    farbe(_, a, t, s) {
      const m = backe(a, t, s, o.deck),
        q = streif(a, t, s, 42),
        e = klemm(m + (q - 0.5) * 2.4 * o.streif * m * (1.35 - m));
      setze(g, 0.34, 1);
      auf(lin('#b9bf55'), 0.35 * (1 - stufe(0.1, 0.4, t)));
      auf(r, e);
      auf(d, e * klemm((q - 0.45) * 2.2 * o.streif + (1 - o.streif) * 0.25 * wolke(a * 6 + s, t * 5, 1)));
      auf(p, 0.42 * (o.tupfen ?? 0.6) * tupfen(a, t, 27, s | 0, 0.13));
      auf(k, 0.85 * (1 - stufe(0.03, 0.15, t + 0.05 * rausch(a * 9, s, 2))));
      auf(lin('#4b3a22'), 0.8 * stufe(0.965, 0.985, t));
      if (o.reif) auf([0.42, 0.45, 0.55], o.reif * wolke(a * 5 + s, t * 4, 6));
    },
  };
}
// pears: smooth skin with fine dots, russet at the calyx and in patches (rost), a red cheek
function birne(o) {
  const g = lin(o.grund),
    b = lin(o.backe || '#c8402a'),
    k = lin(o.rostfarbe || '#96703a'),
    p = lin('#8d7434');
  return {
    weich: 0.12,
    wolke: 1,
    farbe(_, a, t, s) {
      const w = wolke(a * 7 + s, t * 6, 2, 4),
        f = wolke(a * 34 + s, t * 26, 5, 2),
        unten = stufe(0.62, 0.95, t + (w - 0.5) * 0.35),
        oben = 1 - stufe(0.04, 0.2, t + (w - 0.5) * 0.2),
        rost = klemm(o.rost * (unten * 1.4 + oben * 0.8 + stufe(0.44, 0.62, w) * 0.85) * (0.5 + 0.9 * f));
      setze(g, 0.42 + 0.25 * rost, 0.9 - 0.5 * rost);
      auf(lin('#7f8f35'), 0.25 * wolke(a * 3, t * 3 + s, 9));
      if (o.deck) {
        const m = backe(a, t, s + 2, o.deck);
        auf(b, m * (0.8 + 0.3 * (streif(a, t, s, 70) - 0.5)));
      }
      auf(p, 0.6 * tupfen(a, t, 26, s | 0, 0.2));
      auf(k, rost);
      auf(lin('#40331f'), 0.8 * stufe(0.965, 0.985, t));
    },
  };
}
// plums, greengages, mirabelles: the skin and the wax on it, rubbed off here and there
function pflaume(o) {
  const g = lin(o.grund),
    r = lin(o.rot || o.grund),
    wachs = lin(o.wachs || '#a9b3dc');
  return {
    weich: o.klar || 0.1,
    wolke: 0.8,
    farbe(_, a, t, s) {
      const w = wolke(a * 5 + s, t * 4, 4, 4),
        naht = Math.exp(-(((a > 0.5 ? a - 1 : a) / 0.02) ** 2)) * Math.sin(Math.PI * t),
        m = o.deck ? backe(a, t, s, o.deck) : 0,
        z = klemm(o.reif * (0.35 + 1.5 * stufe(0.3, 0.68, w)) * (0.75 + 0.5 * rausch(a * 60, t * 40, s)));
      setze(g, 0.3 + 0.3 * z, 1 - 0.75 * z);
      if (o.rot) auf(r, m * (o.punktig ? 0.22 + 0.7 * tupfen(a, t, 26, s | 0, 0.22, 0.45) : 1));
      auf(wachs, z * 0.55);
      auf(lin('#c9a36a'), 0.3 * tupfen(a, t, 24, (s | 0) + 5, 0.09));
      C.r *= 1 - 0.35 * naht;
      C.g *= 1 - 0.35 * naht;
      C.b *= 1 - 0.35 * naht;
    },
  };
}
// cherries: thin skin with a deep gloss
function kirsche(o) {
  const g = lin(o.grund),
    h = lin(o.hell);
  return {
    weich: 0.3,
    wolke: 0.7,
    farbe(_, a, t, s) {
      setze(g, 0.2, 1.35);
      auf(h, 0.65 * stufe(0.3, 0.9, wolke(a * 3 + s, t * 2.4, 1)) * (o.spiel ?? 0.6));
      auf(lin('#c98a6a'), 0.25 * tupfen(a, t, 24, s | 0, 0.1));
      auf(h, 0.5 * (1 - stufe(0.0, 0.14, t)));
    },
  };
}
// peaches and apricots: velvet, the cheek mottled; nectarine: the same without the down
function pfirsich(o) {
  const g = lin(o.grund),
    r = lin(o.rot);
  return {
    weich: 0.22,
    wolke: 0.6,
    farbe(_, a, t, s) {
      const m = backe(a, t, s, o.deck),
        f = wolke(a * 40 + s, t * 26, 2, 2),
        naht = Math.exp(-(((a > 0.5 ? a - 1 : a) / 0.018) ** 2)) * Math.sin(Math.PI * t);
      setze(g, o.samt ? 0.8 : 0.26, o.samt ? 0.25 : 1.1);
      auf(r, klemm(m * (0.74 + 0.42 * f) + (o.punktig ? 0.45 * m * tupfen(a, t, 26, s | 0, 0.2, 0.4) : 0)));
      auf(lin('#7d1420'), 0.5 * (o.tief ?? 1) * klemm(m * 1.6 - 0.7) * (0.3 + 0.7 * f));
      auf(lin('#b7b84a'), 0.5 * (1 - stufe(0.02, 0.16, t)));
      C.r *= 1 - 0.3 * naht;
      C.g *= 1 - 0.42 * naht;
      C.b *= 1 - 0.4 * naht;
      C.samt = o.samt || 0;
    },
  };
}
const quitte = {
    weich: 0.15,
    farbe(_, a, t, s) {
      const w = wolke(a * 6 + s, t * 5, 3, 4);
      setze(lin('#e2bf2e'), 0.6, 0.45);
      auf(lin('#a9b03c'), 0.55 * stufe(0.45, 0.75, wolke(a * 3 + s, t * 3, 7)));
      auf(lin('#c9c0a0'), 0.8 * klemm(stufe(0.46, 0.66, w) * 0.75 + (1 - stufe(0.02, 0.3, t)) + stufe(0.76, 0.96, t)));
      auf(lin('#6a552c'), 0.8 * stufe(0.97, 0.99, t));
      C.samt = 0.45;
    },
  },
  mispel = {
    weich: 0.05,
    farbe(_, a, t, s) {
      const w = wolke(a * 9 + s, t * 7, 3, 4);
      setze(lin('#94602f'), 0.68, 0.45);
      auf(lin('#6d4322'), stufe(0.35, 0.75, w) * 0.8);
      auf(lin('#d0a877'), 0.7 * tupfen(a, t, 20, s | 0, 0.17));
      auf(lin('#5d4227'), 0.8 * stufe(0.72, 0.8, t));
    },
  },
  beere = {
    weich: 0.25,
    wolke: 1.5,
    // q2: how ripe this one is (0 pale, 1 black-red)
    farbe(_, a, t, reif) {
      setze(lin('#e6dcc0'), 0.26, 1.2);
      auf(lin('#c23a55'), stufe(0.12, 0.5, reif));
      auf(lin('#3a1030'), stufe(0.5, 0.92, reif));
    },
  };
// small berries: thin skin; klar: light goes through (currants), reif: wax on it, adern: pale lines from the stem down (gooseberry), punkte: silver
// scales (goumi, sea buckthorn), kelch: the dark rest of the flower at the lower end, jung: some are still this colour
function beeren(o) {
  const g = lin(o.grund),
    h = lin(o.hell || o.grund),
    wachs = lin(o.wachs || '#aeb8de'),
    ke = lin(o.kelchFarbe || '#3b2a1c'),
    j = o.jung && lin(o.jung);
  return {
    weich: o.klar ? 0.45 : 0.2,
    wolke: 0.9,
    farbe(_, a, t, s) {
      const z = s - Math.floor(s);
      setze(g, o.rau ?? 0.2, o.glanz ?? 1.3);
      auf(h, 0.7 * stufe(0.25, 0.85, wolke(a * 3 + s, t * 2.4, 1)) * (o.spiel ?? 0.6));
      if (j) auf(j, stufe(1 - (o.jungAnteil ?? 0.2), 1.02 - (o.jungAnteil ?? 0.2) * 0.5, z));
      if (o.adern) auf(lin(o.aderFarbe || '#eef0c4'), (o.aderStark ?? 0.62) * Math.pow(Math.abs(Math.cos(a * Math.PI * o.adern)), 26) * Math.sin(Math.PI * t));
      if (o.punkte) auf(lin(o.punktFarbe || '#e8dcc0'), 0.75 * tupfen(a, t, 20, s | 0, 0.16));
      if (o.reif) {
        const w = klemm(o.reif * (0.4 + 1.3 * stufe(0.3, 0.7, wolke(a * 5 + s, t * 4, 4, 3))));
        auf(wachs, 0.6 * w);
        C.rau += 0.35 * w;
        C.glanz *= 1 - 0.7 * w;
      }
      if (o.kelch) auf(ke, 0.95 * stufe(1 - o.kelch, 1 - o.kelch * 0.6, t));
      if (o.stern) auf(ke, 0.8 * stufe(1 - o.stern, 1 - o.stern * 0.7, t + 0.35 * o.stern * Math.cos(a * 10 * Math.PI)));
      if (o.klar) {
        C.tr = C.r * o.klar;
        C.tg = C.g * o.klar;
        C.tb = C.b * o.klar;
      }
      C.samt = o.samt || 0;
    },
  };
}
// hazelnuts: brown with fine stripes, the pale foot in the husk
const nuss = {
  weich: 0.1,
  farbe(_, a, t, s) {
    setze(lin('#a8713a'), 0.42, 0.8);
    auf(lin('#7a4a22'), 0.6 * rausch(a * 46 + s, t * 2, 3));
    auf(lin('#d9b98a'), 0.85 * (1 - stufe(0.22, 0.4, t + 0.05 * rausch(a * 9, s, 2))));
    auf(lin('#5b3717'), 0.6 * stufe(0.93, 0.98, t));
  },
};
// twigs, stems, sepals; q = (round, along, seed)
const rinde = (hell, dunkel, quer = 0) => {
  const a = lin(hell),
    b = lin(dunkel);
  return {
    farbe(_, u, v, s, __, x, y, z) {
      setze(a, 0.7, 0.35);
      auf(b, stufe(0.3, 0.7, wolke(x * 2.3 + s, y * 2.3, z * 2.3, 4)));
      if (quer) auf(lin('#c9b79a'), quer * stufe(0.68, 0.8, rausch(u * 5 + s, v * 60, 3)));
    },
  };
};
const stiel = (hell, dunkel) => {
  const a = lin(hell),
    b = lin(dunkel);
  return {
    weich: 0.2,
    farbe(_, u, v, s) {
      setze(a, 0.45, 0.7);
      auf(b, stufe(0.35, 0.9, v + 0.3 * (rausch(u * 3, v * 9, s) - 0.5)));
    },
  };
};

// ---------------- shapes: outline from the stem down as [radius, height] for a radius of 1, how it bulges round ----------------
const gl = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
// prettier-ignore
const FORM = {
  apfel: {
    prof(t) {
      const p = Math.PI * t;
      return [
        Math.pow(Math.sin(p), 0.94) * (1 + 0.075 * Math.cos(p)),
        1.1 * (Math.cos(p) - 0.6 * gl(p, 0, 0.5) + 0.3 * gl(p, Math.PI, 0.4)),
      ];
    },
    rippe: (a, t) => 1 + 0.028 * stufe(0.55, 0.92, t) * Math.cos(5 * a) + 0.012 * Math.cos(2 * a + 1),
  },
  conference: [[0, 1.98], [0.17, 1.97], [0.27, 1.75], [0.34, 1.4], [0.44, 1.0], [0.62, 0.6], [0.84, 0.2], [0.98, -0.2], [1, -0.5], [0.92, -0.8], [0.7, -1.02], [0.42, -1.1], [0.16, -1.06], [0, -1.0]],
  concorde: [[0, 1.86], [0.2, 1.87], [0.34, 1.68], [0.43, 1.35], [0.54, 0.98], [0.71, 0.58], [0.89, 0.18], [0.99, -0.2], [0.99, -0.5], [0.9, -0.78], [0.68, -0.99], [0.4, -1.06], [0.16, -1.02], [0, -0.96]],
  williams: [[0, 1.56], [0.2, 1.58], [0.38, 1.44], [0.47, 1.12], [0.55, 0.78], [0.74, 0.42], [0.94, 0.06], [1.02, -0.3], [0.95, -0.64], [0.74, -0.9], [0.42, -1.02], [0.16, -0.97], [0, -0.9]],
  clapps: [[0, 1.4], [0.17, 1.41], [0.34, 1.28], [0.49, 0.98], [0.68, 0.63], [0.88, 0.27], [1, -0.1], [0.99, -0.42], [0.87, -0.73], [0.62, -0.95], [0.32, -1.02], [0.12, -0.97], [0, -0.92]],
  vereinsdechant: [[0, 1.02], [0.16, 1.08], [0.4, 1.06], [0.6, 0.84], [0.79, 0.5], [0.96, 0.1], [1.02, -0.27], [0.95, -0.6], [0.74, -0.86], [0.46, -0.99], [0.2, -0.93], [0, -0.82]],
  quitte: [[0, 0.8], [0.12, 0.92], [0.34, 0.98], [0.6, 0.84], [0.87, 0.46], [1, 0.02], [0.96, -0.4], [0.76, -0.74], [0.5, -0.9], [0.27, -0.88], [0.12, -0.74], [0, -0.66]],
  mispel: [[0, 0.7], [0.22, 0.72], [0.56, 0.62], [0.88, 0.32], [1, -0.04], [0.95, -0.36], [0.78, -0.62], [0.6, -0.72], [0.5, -0.68], [0.38, -0.6], [0.18, -0.56], [0, -0.55]],
  pflaume: {
    prof: (t, o) => {
      const p = Math.PI * t;
      return [
        Math.pow(Math.sin(p), 0.96) * (1 - (o.hals || 0) * Math.cos(p)),
        (o.lang || 1.25) * (Math.cos(p) - 0.09 * gl(p, 0, 0.3)),
      ];
    },
    rippe: (a, t) => 1 - 0.045 * gl(a > Math.PI ? a - 2 * Math.PI : a, 0, 0.17) * Math.sin(Math.PI * t),
  },
  kirsche: {
    prof: (t, o) => {
      const p = Math.PI * t;
      return [
        Math.sin(p) * (1 + 0.08 * Math.cos(p)),
        (o.lang || 0.94) * (Math.cos(p) - 0.36 * gl(p, 0, 0.42) + 0.05 * gl(p, Math.PI, 0.3)),
      ];
    },
    rippe: (a, t) => 1 - 0.03 * gl(a > Math.PI ? a - 2 * Math.PI : a, 0, 0.25) * Math.sin(Math.PI * t),
  },
  // spindle tree: four blunt lobes
  huetchen: {
    prof: (t, o) => {
      const p = Math.PI * t;
      return [Math.pow(Math.sin(p), 0.7), (o.lang || 0.72) * (Math.cos(p) - 0.25 * gl(p, 0, 0.5) - 0.2 * gl(p, Math.PI, 0.5))];
    },
    rippe: (a, t) => 1 - 0.3 * Math.pow(Math.abs(Math.sin(2 * a)), 1.2) * (0.4 + 0.6 * Math.sin(Math.PI * t)),
  },
  // a nut: round, a little pointed below
  nuss: {
    prof: t => {
      const p = Math.PI * t;
      return [Math.pow(Math.sin(p), 0.85) * (1 + 0.1 * Math.cos(p)), 1.02 * Math.cos(p) - 0.16 * gl(p, Math.PI, 0.3)];
    },
    rippe: (a, t) => 1 + 0.03 * Math.cos(2 * a),
  },
  pfirsich: {
    prof: (t, o) => {
      const p = Math.PI * t;
      return [
        Math.pow(Math.sin(p), 0.95) * (1 + 0.03 * Math.cos(p)),
        (o.lang || 0.96) * (Math.cos(p) - 0.46 * gl(p, 0, 0.4) - 0.05 * gl(p, Math.PI, 0.16)),
      ];
    },
    rippe: (a, t) => 1 - 0.07 * gl(a > Math.PI ? a - 2 * Math.PI : a, 0, 0.16) * Math.sin(Math.PI * t),
  },
};
const drehung = (kipp, roll, dreh) => {
  const [a, b, c] = [kipp, roll, dreh].map(g => (g * Math.PI) / 180),
    [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return (x, y, z) => {
    const x1 = x * cc + z * sc,
      z1 = -x * sc + z * cc,
      y2 = y * ca - z1 * sa,
      z2 = y * sa + z1 * ca;
    return [x1 * cb - y2 * sb, x1 * sb + y2 * cb, z2];
  };
};
// one fruit: its place, size (radius) and turn; returns where the stem sits and what turns with it
function frucht(N, form, o, ort, r, T, m, saat) {
  const F = FORM[form],
    prof = Array.isArray(F) ? t => kurve(F, t) : t => F.prof(t, o),
    uneben = o.beulen || 0,
    rippe = (a, t) =>
      (F.rippe ? F.rippe(a, t) : 1) +
      (uneben
        ? uneben * (wolke(Math.cos(a) * 1.4 + saat, t * 3, Math.sin(a) * 1.4, 2) - 0.5) * Math.sin(Math.PI * t)
        : 0),
    an = q => plus(ort, T(q[0] * r, q[1] * r, q[2] * r));
  flaeche(
    N,
    72,
    54,
    (u, v) => {
      const t = Array.isArray(F) ? v : 0.004 + 0.992 * v,
        p = prof(t),
        a = 2 * Math.PI * u,
        k = Math.max(p[0], 0.002) * rippe(a, t);
      return an([k * Math.cos(a), p[1], k * Math.sin(a)]);
    },
    (u, v) => [u, v, saat],
    m
  );
  return { oben: an([0, prof(0.012)[1] - 0.04, 0]), hoch: an([0, prof(0.012)[1] + 0.5, 0]), an, unten: prof(0.99)[1] };
}

// ---------------- leaves: half width along the leaf, fold, bend, colours (upper side, under side, veins) ----------------
const umriss = (p, e1, e2) => s => {
  const x = Math.pow(s, p);
  return Math.max(0.012, Math.pow(Math.sin(Math.PI * klemm(x, 0.0005, 0.9995)), x < 0.5 ? e1 : e2));
};
// prettier-ignore
const LAUB = {
  apfel: { b: 0.29, w: umriss(0.8, 0.62, 0.95), zahn: 0.045, zn: 26, falt: 16, bieg: 46, ober: '#476f29', unter: '#93a86c', ader: '#a3b765', rau: 0.5, adern: 7, l: 0.34 },
  birne: { b: 0.31, w: umriss(0.76, 0.55, 1.05), zahn: 0.02, zn: 30, falt: 20, bieg: 38, ober: '#3f7124', unter: '#86a35e', ader: '#a6bf6a', rau: 0.36, adern: 8, l: 0.31 },
  pflaume: { b: 0.27, w: umriss(0.92, 0.75, 0.85), zahn: 0.04, zn: 24, falt: 14, bieg: 40, ober: '#4c7a2b', unter: '#8ba565', ader: '#9db45f', rau: 0.52, adern: 7, l: 0.36 },
  kirsche: { b: 0.24, w: umriss(0.95, 0.72, 1.15), zahn: 0.05, zn: 28, falt: 22, bieg: 34, ober: '#3f7026', unter: '#86a45c', ader: '#a5bd62', rau: 0.42, adern: 10, l: 0.42 },
  pfirsich: { b: 0.125, w: umriss(0.85, 0.7, 1.1), zahn: 0.03, zn: 34, falt: 26, bieg: 62, ober: '#5a8c2c', unter: '#93b062', ader: '#c0ce7c', rau: 0.42, adern: 12, l: 0.46 },
  aprikose: { b: 0.42, w: umriss(0.68, 0.48, 1.0), zahn: 0.035, zn: 26, falt: 16, bieg: 30, ober: '#568a2c', unter: '#90ac62', ader: '#b9c878', rau: 0.42, adern: 6, l: 0.31 },
  quitte: { b: 0.33, w: umriss(0.8, 0.5, 0.75), zahn: 0, zn: 1, falt: 12, bieg: 34, ober: '#567a36', unter: '#b4bd9c', ader: '#a9b77c', rau: 0.62, adern: 6, l: 0.32 },
  mispel: { b: 0.2, w: umriss(0.95, 0.62, 0.8), zahn: 0.01, zn: 20, falt: 12, bieg: 50, ober: '#4d7a2c', unter: '#9aa978', ader: '#a8b96c', rau: 0.55, adern: 9, l: 0.44 },
  maulbeere: { b: 0.42, w: umriss(0.6, 0.38, 1.0), zahn: 0.07, zn: 16, falt: 14, bieg: 36, ober: '#4c8a26', unter: '#8cb05e', ader: '#c3d583', rau: 0.36, adern: 5, l: 0.4 },
  // … of the berry bushes: lappen – lobes from one foot, fieder – pairs of leaflets (fl: their length, a share of the leaf's)
  johannisbeere: { b: 0.36, w: umriss(0.86, 0.66, 0.9), zahn: 0.12, zn: 11, falt: 12, bieg: 24, ober: '#5a8c34', unter: '#92ae66', ader: '#a9c070', rau: 0.55, adern: 5, l: 0.33, lappen: [[0, 1], [-52, 0.8], [52, 0.8], [-102, 0.5], [102, 0.5]] },
  stachelbeere: { b: 0.36, w: umriss(0.84, 0.6, 0.7), zahn: 0.14, zn: 8, falt: 12, bieg: 22, ober: '#5f9136', unter: '#94b068', ader: '#aac472', rau: 0.45, adern: 4, l: 0.24, lappen: [[0, 1], [-50, 0.84], [50, 0.84], [-98, 0.55], [98, 0.55]] },
  wein: { b: 0.38, w: umriss(0.88, 0.7, 0.95), zahn: 0.16, zn: 9, falt: 10, bieg: 22, ober: '#5c9034', unter: '#97b36a', ader: '#b9cc7c', rau: 0.5, adern: 5, l: 0.36, lappen: [[0, 1], [-50, 0.84], [50, 0.84], [-104, 0.62], [104, 0.62]] },
  weissdorn: { b: 0.2, w: umriss(0.8, 0.55, 0.7), zahn: 0.1, zn: 7, falt: 12, bieg: 24, ober: '#467a2a', unter: '#87a55e', ader: '#a2ba66', rau: 0.36, adern: 4, l: 0.27, lappen: [[0, 1], [-36, 0.84], [36, 0.84], [-66, 0.56], [66, 0.56]] },
  schneeball: { b: 0.3, w: umriss(0.82, 0.62, 0.95), zahn: 0.12, zn: 8, falt: 12, bieg: 28, ober: '#4d822e', unter: '#8caa62', ader: '#a5bd6a', rau: 0.5, adern: 5, l: 0.34, lappen: [[0, 1], [-44, 0.92], [44, 0.92]] },
  elsbeere: { b: 0.24, w: umriss(0.86, 0.6, 1.05), zahn: 0.08, zn: 12, falt: 12, bieg: 26, ober: '#4a7f2c', unter: '#8aa860', ader: '#a6bd6a', rau: 0.4, adern: 6, l: 0.36, lappen: [[0, 1], [-34, 0.86], [34, 0.86], [-66, 0.62], [66, 0.62]] },
  himbeere: { b: 0.32, w: umriss(0.76, 0.5, 1.0), zahn: 0.07, zn: 18, falt: 16, bieg: 26, ober: '#558b30', unter: '#c3cdb4', ader: '#a8c070', rau: 0.6, adern: 7, l: 0.44, fieder: 1, fl: 0.62 },
  brombeere: { b: 0.36, w: umriss(0.76, 0.5, 0.95), zahn: 0.08, zn: 18, falt: 14, bieg: 24, ober: '#3f7426', unter: '#8ba864', ader: '#9fba62', rau: 0.42, adern: 7, l: 0.46, fieder: 1, fl: 0.64, winkel: 66 },
  rose: { b: 0.32, w: umriss(0.8, 0.55, 0.85), zahn: 0.08, zn: 16, falt: 14, bieg: 18, ober: '#4a7f2c', unter: '#8eab66', ader: '#a4bc68', rau: 0.36, adern: 6, l: 0.42, fieder: 3, fl: 0.36, winkel: 64 },
  holunder: { b: 0.23, w: umriss(0.82, 0.6, 1.05), zahn: 0.05, zn: 22, falt: 14, bieg: 32, ober: '#497e2c', unter: '#8aa962', ader: '#a3bc68', rau: 0.5, adern: 8, l: 0.56, fieder: 2, fl: 0.5, winkel: 60 },
  eberesche: { b: 0.15, w: umriss(0.86, 0.6, 0.8), zahn: 0.07, zn: 20, falt: 12, bieg: 20, ober: '#4c822c', unter: '#93af70', ader: '#a7bf6c', rau: 0.5, adern: 9, l: 0.6, fieder: 6, fl: 0.31, winkel: 66 },
  walnuss: { b: 0.23, w: umriss(0.86, 0.62, 0.95), zahn: 0, zn: 1, falt: 12, bieg: 30, ober: '#558a30', unter: '#90b066', ader: '#aec676', rau: 0.46, adern: 9, l: 0.62, fieder: 3, fl: 0.42, winkel: 62 },
  erbse: { b: 0.26, w: umriss(0.95, 0.6, 0.6), zahn: 0, zn: 1, falt: 10, bieg: 14, ober: '#6d9c40', unter: '#a4bd7e', ader: '#b3c883', rau: 0.55, adern: 5, l: 0.4, fieder: 5, fl: 0.26, winkel: 58 },
  aronia: { b: 0.3, w: umriss(0.98, 0.78, 0.7), zahn: 0.02, zn: 30, falt: 14, bieg: 34, ober: '#3c7026', unter: '#8aa963', ader: '#9ab860', rau: 0.3, adern: 7, l: 0.32 },
  heidelbeere: { b: 0.27, w: umriss(0.86, 0.6, 0.8), zahn: 0.02, zn: 22, falt: 12, bieg: 24, ober: '#5a9038', unter: '#9cb884', ader: '#adc47c', rau: 0.4, adern: 6, l: 0.27 },
  maibeere: { b: 0.23, w: umriss(0.86, 0.55, 0.6), zahn: 0, zn: 1, falt: 10, bieg: 20, ober: '#64904a', unter: '#a5b992', ader: '#b0c48a', rau: 0.62, adern: 6, l: 0.28 },
  goumi: { b: 0.25, w: umriss(0.84, 0.55, 0.75), zahn: 0, zn: 1, falt: 12, bieg: 26, ober: '#5b8c3c', unter: '#cdd2c2', ader: '#b5c58c', rau: 0.45, adern: 6, l: 0.32 },
  kornel: { b: 0.28, w: umriss(0.8, 0.55, 1.15), zahn: 0, zn: 1, falt: 18, bieg: 34, ober: '#4b8030', unter: '#90ad68', ader: '#afc577', rau: 0.36, adern: 4, l: 0.36 },
  felsenbirne: { b: 0.32, w: umriss(0.84, 0.6, 0.75), zahn: 0.03, zn: 26, falt: 14, bieg: 28, ober: '#578a38', unter: '#9cb680', ader: '#b0c47c', rau: 0.5, adern: 7, l: 0.3 },
  sanddorn: { b: 0.055, w: umriss(0.9, 0.6, 0.7), zahn: 0, zn: 1, falt: 10, bieg: 26, ober: '#7e946c', unter: '#cbd0c2', ader: '#a9b795', rau: 0.6, adern: 3, l: 0.36 },
  weide: { b: 0.075, w: umriss(0.9, 0.6, 0.8), zahn: 0, zn: 1, falt: 10, bieg: 30, ober: '#5f8f3a', unter: '#b7c4a4', ader: '#b0c37c', rau: 0.42, adern: 12, l: 0.46 },
  hasel: { b: 0.42, w: umriss(0.88, 0.5, 0.9), zahn: 0.09, zn: 15, falt: 14, bieg: 30, ober: '#568a34', unter: '#96b16e', ader: '#aec677', rau: 0.62, adern: 7, l: 0.44 },
  schlehe: { b: 0.21, w: umriss(0.95, 0.7, 0.75), zahn: 0.04, zn: 22, falt: 14, bieg: 24, ober: '#44762a', unter: '#87a560', ader: '#9fb966', rau: 0.5, adern: 6, l: 0.26 },
  faulbaum: { b: 0.3, w: umriss(0.88, 0.62, 0.9), zahn: 0, zn: 1, falt: 12, bieg: 26, ober: '#4d822e', unter: '#8fac66', ader: '#abc170', rau: 0.36, adern: 8, l: 0.32 },
  spindel: { b: 0.2, w: umriss(0.84, 0.6, 1.0), zahn: 0.03, zn: 28, falt: 14, bieg: 30, ober: '#54883a', unter: '#93ae6c', ader: '#abc174', rau: 0.45, adern: 7, l: 0.36 },
  liguster: { b: 0.16, w: umriss(0.86, 0.62, 0.95), zahn: 0, zn: 1, falt: 14, bieg: 24, ober: '#3f7228', unter: '#87a55e', ader: '#97b15e', rau: 0.3, adern: 5, l: 0.32 },
  kiwi: { b: 0.37, w: umriss(0.78, 0.5, 1.25), zahn: 0.03, zn: 34, falt: 14, bieg: 34, ober: '#4a8230', unter: '#8fae68', ader: '#aac46e', rau: 0.34, adern: 6, l: 0.38 },
};
function blattstoff(B0) {
  const ob = lin(B0.ober),
    un = lin(B0.unter),
    ad = lin(B0.ader),
    gelb = lin('#b7a53a'),
    braun = lin('#7a5427');
  return {
    blatt: true,
    // q0: -1…1 across, q1: 0…1 along, q2: seed (its fraction: how yellow)
    farbe(_, u, s, saat, hinten) {
      const q = Math.abs(u),
        k = s * B0.adern - q * 0.85,
        ader = klemm(
          Math.max(1 - q / (0.035 + 0.02 * (1 - s)), (1 - Math.abs(k - Math.round(k)) / 0.075) * (0.75 - 0.5 * q))
        ),
        w = wolke(u * 2 + saat, s * 5, 1),
        alt = saat - Math.floor(saat);
      setze(hinten ? un : ob, hinten ? 0.75 : B0.rau, hinten ? 0.35 : 0.8);
      const t = 0.78 + 0.5 * w;
      C.r *= t;
      C.g *= t;
      C.b *= t;
      auf(gelb, klemm(alt * alt * 0.75 * (0.4 + w) + 0.35 * alt * stufe(0.7, 1, q)));
      auf(ad, ader * (hinten ? 0.5 : 0.62));
      auf(braun, 0.8 * stufe(0.72, 0.8, wolke(u * 3 + saat * 3, s * 7, 6)) * alt);
      // light that comes through is yellower
      C.tr = C.r * 0.95 + 0.012;
      C.tg = C.g * 0.95 + 0.02;
      C.tb = C.b * 0.35;
    },
  };
}
function blatt(N, L, wo, hin, oben, lang, m, saat, w) {
  const seite0 = norm(kreuz(hin, oben)),
    biegen = ((L.bieg + (w() - 0.4) * 34) * Math.PI) / 180,
    dreh = (w() - 0.5) * 0.9,
    falt = ((L.falt + (w() - 0.5) * 12) * Math.PI) / 180,
    welle = 0.05 + 0.08 * w(),
    ph = w() * 6,
    J = L.fieder || L.lappen ? 40 : 84,
    mitte = [wo],
    ax = [],
    nn = norm(kreuz(seite0, hin));
  for (let j = 0; j <= J; j++) {
    const g = biegen * Math.pow(j / J, 1.25),
      d = [0, 1, 2].map(i => hin[i] * Math.cos(g) - nn[i] * Math.sin(g));
    ax.push(d);
    mitte.push(plus(mitte[j], d, lang / J));
  }
  flaeche(
    N,
    10,
    J,
    (u, v) => {
      const j = Math.round(v * J),
        d = ax[j],
        n0 = kreuz(seite0, d),
        g = dreh * v,
        s = [0, 1, 2].map(i => seite0[i] * Math.cos(g) + n0[i] * Math.sin(g)),
        n = kreuz(s, d),
        q = 2 * u - 1,
        z = L.zahn * (1 - ((v * L.zn) % 1)) * Math.abs(q),
        h = L.b * lang * L.w(v) * (1 + z),
        x = q * h;
      return plus(
        plus(mitte[j], s, x * Math.cos(falt)),
        n,
        Math.abs(x) * Math.sin(falt) + welle * h * q * q * Math.sin(v * 11 + ph + (q > 0 ? 1.7 : 0))
      );
    },
    (u, v) => [2 * u - 1, v, saat],
    m
  );
}

// a leaf as it grows: simple, with lobes (currant, vine, hawthorn: L.lappen [turn °, length] – blades from one foot that overlap) or feathered
// (elder, rowan, raspberry, rose: L.fieder pairs of leaflets along a stalk and one at its end)
function laubblatt(N, L, wo, hin, oben, lang, m, saat, w) {
  if (!L.lappen && !L.fieder) return blatt(N, L, wo, hin, oben, lang, m, saat, w);
  const s = norm(kreuz(hin, oben)),
    auf0 = norm(kreuz(s, hin)),
    dreh = (g, k = 0) => {
      const b = (g * Math.PI) / 180;
      return norm([0, 1, 2].map(i => hin[i] * Math.cos(b) + s[i] * Math.sin(b) + auf0[i] * k));
    };
  if (L.lappen) {
    for (const [g, f] of L.lappen)
      blatt(N, L, plus(wo, auf0, 0.004 * lang * w()), dreh(g + (w() - 0.5) * 8), oben, lang * f, m, saat, w);
    return;
  }
  const n = L.fieder,
    st = t => plus(plus(wo, hin, lang * t), auf0, -0.16 * lang * t * t);
  rohr(
    N,
    [0, 0.25, 0.5, 0.75, 1].map(t => st(t * 0.72)),
    [1, 0.9, 0.8, 0.7, 0.6].map(v => v * 0.011 * lang),
    6,
    3,
    saat
  );
  for (let i = 0; i < n; i++)
    for (const q of [-1, 1])
      blatt(
        N,
        L,
        st(0.72 * ((i + 0.45 + 0.08 * q) / n) + 0.06),
        dreh(q * ((L.winkel ?? 58) + (w() - 0.5) * 12)),
        oben,
        lang * L.fl * (0.82 + 0.3 * Math.sin((Math.PI * (i + 0.7)) / (n + 0.6))) * (0.94 + 0.12 * w()),
        m,
        saat,
        w
      );
  blatt(N, L, st(0.72), dreh((w() - 0.5) * 14), oben, lang * L.fl * 1.12, m, saat, w);
}

// ---------------- the twig in front: places in shares of the picture's height, x to the right (0…1.33), y up, z towards the viewer ----------------
// a fruit: [x, y, z, size, tipped towards the viewer °, leaning °, turned °]
// prettier-ignore
const GRUPPE = {
  zwei: [[0.965, 0.49, 0, 1, 16, -8, 0], [1.235, 0.385, -0.2, 0.94, -28, 12, 140]],
  birnen: [[0.95, 0.44, 0, 1, 10, -6, 0], [1.21, 0.41, -0.2, 0.95, 4, 9, 120]],
  drei: [[0.89, 0.5, 0.02, 1, 14, -9, 0], [1.085, 0.405, 0.1, 0.96, 8, 5, 70], [1.26, 0.53, -0.14, 0.98, -20, 10, 200]],
  vier: [[0.87, 0.5, 0, 1, 12, -10, 0], [1.06, 0.41, 0.1, 1, 6, 4, 40], [1.255, 0.49, -0.05, 0.96, 10, 12, 100], [1.115, 0.61, -0.2, 0.94, 0, -4, 200]],
  sechs: [[0.83, 0.52, 0, 1, 14, -10, 0], [0.99, 0.41, 0.08, 1.04, 10, -3, 50], [1.165, 0.37, 0.05, 1, 6, 6, 90], [1.29, 0.5, -0.06, 0.98, 10, 10, 150], [1.13, 0.57, -0.14, 0.95, 4, 0, 200], [0.96, 0.62, -0.18, 0.95, 0, -6, 260]],
  kirschen: [[0.88, 0.4, 0.02, 1, 14, -14, 0], [1.075, 0.33, 0.1, 1.02, 10, -2, 60], [1.26, 0.42, 0, 1, 12, 14, 130], [0.99, 0.52, -0.16, 0.95, 8, -6, 200], [1.17, 0.54, -0.18, 0.95, 6, 8, 260]],
  kronen: [[0.95, 0.5, 0, 1, -56, 6, 0], [1.225, 0.41, -0.12, 0.94, -24, -16, 40]],
  // berries: strings, bunches, plates, raspberries (each looks a little another way)
  rispen: [[0.9, 0.44, 0, 1, 0, -4, 0], [1.1, 0.4, 0.1, 1.04, 0, 2, 60], [1.27, 0.5, 0, 1, 0, 5, 120], [1.0, 0.6, -0.16, 0.92, 0, -2, 200], [1.18, 0.62, -0.18, 0.92, 0, 4, 260]],
  trauben: [[0.99, 0.37, 0, 1, 0, -3, 0], [1.28, 0.44, -0.2, 0.9, 0, 6, 120]],
  dolden: [[0.93, 0.45, 0, 1, 14, -8, 0], [1.22, 0.4, -0.06, 0.96, 8, 8, 90]],
  dolden3: [[0.88, 0.47, 0, 1, 12, -8, 0], [1.09, 0.37, 0.08, 1, 6, 2, 70], [1.28, 0.5, -0.1, 0.96, 4, 10, 150]],
  blueten: [[0.88, 0.5, 0, 1, -66, -10, 0], [1.08, 0.4, 0.08, 1.05, -58, 4, 40], [1.26, 0.5, 0, 0.96, -72, 12, 80], [1.02, 0.62, -0.16, 0.86, -40, -4, 120]],
  himbeeren: [[0.86, 0.47, 0, 1, 12, -12, 0], [1.05, 0.37, 0.12, 1.04, 8, 0, 50], [1.25, 0.46, 0, 1, 6, 10, 110], [1.13, 0.6, -0.14, 0.92, 0, 4, 170], [0.96, 0.64, -0.18, 0.86, 0, -6, 230]],
  viele: [[0.82, 0.55, 0, 1, 12, -10, 0], [0.93, 0.44, 0.08, 1, 8, -4, 40], [1.05, 0.55, 0.1, 1.02, 10, 2, 90], [1.13, 0.4, 0.06, 1, 4, 4, 130], [1.26, 0.5, 0.04, 0.98, 8, 10, 170], [1.0, 0.66, -0.12, 0.95, 4, 0, 210], [1.2, 0.65, -0.12, 0.95, 0, 6, 250], [1.3, 0.36, -0.1, 0.95, 0, 8, 290], [0.86, 0.68, -0.14, 0.92, 0, -6, 330]],
};
// prettier-ignore
const ZWEIG = [[1.5, 0.965, -0.02], [1.3, 0.895, 0], [1.08, 0.805, 0.01], [0.88, 0.775, 0.02], [0.7, 0.815, 0.03]];
// leaves on the twig: [along it 0…1, direction in the picture °, towards the viewer −1…1, length, seen from above 0…1]
// prettier-ignore
const BLAETTER = [
  [1, 186, 0.15, 0.95, 0.8],
  [0.97, 118, -0.1, 0.9, 0.7],
  [0.93, 236, 0.1, 0.9, 0.75],
  [0.8, 74, -0.25, 1, 0.75],
  [0.74, 268, -0.75, 1, 0.8],
  [0.68, 128, 0.25, 0.95, 0.85],
  [0.6, 222, -0.7, 0.95, 0.85],
  [0.52, 52, -0.2, 1, 0.8],
  [0.45, 292, 0.45, 0.9, 0.9],
  [0.38, 104, 0.3, 1, 0.85],
  [0.3, 250, -0.6, 1.05, 0.8],
  [0.22, 318, 0.2, 0.9, 0.8],
  [0.12, 84, 0.1, 1, 0.8],
];
// so many balls of radius r, pushed apart until they only touch: [[x, y, z] …] from first places
function draengen(L, r, runden, halt) {
  for (let k = 0; k < runden; k++)
    for (let i = 0; i < L.length; i++) {
      for (let j = i + 1; j < L.length; j++) {
        const d = plus(L[j], L[i], -1),
          l = Math.hypot(...d) || 1e-6,
          x = (1.9 * r - l) / 2;
        if (x <= 0) continue;
        for (let c = 0; c < 3; c++) {
          L[i][c] -= (d[c] / l) * x;
          L[j][c] += (d[c] / l) * x;
        }
      }
      if (halt) halt(L[i], i);
    }
  return L;
}
// sepals or bracts round the axis through `ort` (T turns it): n narrow leaves from radius r0 at height y, long l, turned outwards
function kraenzchen(N, ort, T, { n, r0, y, l, breit, auf: ab, hoch, m, dreh = 0 }) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 2 * Math.PI + dreh;
    flaeche(
      N,
      4,
      8,
      (u, v) => {
        const b = breit * Math.pow(Math.sin(Math.PI * Math.pow(misch(0.16, 1, v), 0.8)), 0.8) * (2 * u - 1),
          e = r0 + l * Math.sin(ab) * v,
          t = y + hoch * l * Math.cos(ab) * v - 0.25 * l * v * v * hoch;
        return plus(ort, T(Math.cos(a) * e - Math.sin(a) * b, t, Math.sin(a) * e + Math.cos(a) * b));
      },
      (u, v) => [u, v, k],
      m
    );
  }
}
// how berries hang together; each gives back where the stem sits (oben) and what lies behind it (hoch), as frucht() does
// S.n berries of radius S.r (cm), S.lang the bunch (cm), S.weit its width (cm)
const BUENDEL = {
  // currants: a string, the largest at the top
  rispe(N, S, w, ort, T, g, q) {
    const L = S.lang * (0.86 + 0.28 * w()),
      n = Math.round(S.n * (0.86 + 0.28 * w())),
      kr = (w() - 0.5) * 0.14,
      ax = t => plus(ort, T(kr * L * Math.sin(Math.PI * t * 0.9), L * (0.5 - t), 0)),
      O = [];
    for (let k = 0; k < n; k++) {
      const t = 0.06 + (0.94 * (k + 0.5)) / n,
        a = k * 2.399963 + q,
        r = g * (1.04 - 0.34 * t) * (0.94 + 0.12 * w()),
        z = ax(t);
      O.push([z[0] + Math.cos(a) * r * 1.15, z[1] - 0.25 * r, z[2] + Math.sin(a) * r * 1.15, r, t]);
    }
    const P = draengen(
      O.map(o => o.slice(0, 3)),
      g * 0.86,
      14
    );
    P.forEach((p, k) => {
      const [, , , r, t] = O[k];
      kugel(N, p, r, 26, 20, 0, q + k * 1.37 + w());
      if (S.rest) rohr(N, [plus(p, [0, -r * 0.96, 0]), plus(p, [0, -r * 1.36, 0])], [r * 0.16, r * 0.24], 6, 4, k);
      rohr(N, [ax(t - 0.05), plus(p, [0, r * 0.95, 0])], [0.03, 0.026], 5, 3, k);
    });
    rohr(
      N,
      [0, 0.2, 0.4, 0.6, 0.8, 1].map(ax),
      [0.06, 0.055, 0.05, 0.045, 0.04, 0.03],
      7,
      3,
      q
    );
    return { oben: ax(0), hoch: plus(ax(0), [0, 0.12 * L, 0]) };
  },
  // grapes: shoulders above, a tail below, close together
  traube(N, S, w, ort, T, g, q) {
    const L = S.lang,
      R = t => (S.weit / 2) * (0.62 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.62 * t))) * (1 - 0.8 * Math.pow(t, 2.2)),
      O = [];
    for (let k = 0; k < S.n; k++) {
      const t = Math.pow((k + 0.5) / S.n, 0.86),
        a = k * 2.399963 + q,
        e = R(t) * (k % 3 ? 0.9 : 0.35);
      O.push([Math.cos(a) * e, L * (0.5 - t), Math.sin(a) * e]);
    }
    draengen(O, g, 40, p => {
      const t = klemm(0.5 - p[1] / L),
        e = Math.hypot(p[0], p[2]),
        m = Math.max(0.2 * g, R(t) - 0.2 * g);
      if (e > m) for (const c of [0, 2]) p[c] *= m / e;
    });
    O.forEach((p, k) => kugel(N, plus(ort, T(...p)), g * (0.92 + 0.14 * w()), 26, 20, 0, q + k * 1.37 + w()));
    const ax = t => plus(ort, T(0, L * (0.5 - t), 0));
    rohr(N, [ax(-0.1), ax(0.1), ax(0.6)], [0.13, 0.12, 0.08], 8, 3, q);
    return { oben: ax(-0.1), hoch: ax(-0.22) };
  },
  // rowan, elder, aronia, hawthorn: many stalks from one point, the berries in a shallow bowl (S.auf 1: it looks up, −1: ripe, it nods)
  dolde(N, S, w, ort, T, g, q) {
    const W = S.weit / 2,
      auf0 = S.auf ?? -1,
      j0 = plus(ort, T(0, S.tief, 0)),
      O = [];
    for (let k = 0; k < S.n; k++) {
      const r = W * Math.sqrt((k + 0.5) / S.n),
        a = k * 2.399963 + q;
      O.push([Math.cos(a) * r, (auf0 < 0 ? 1 : -1) * 0.45 * W * (r / W) ** 2 + (w() - 0.5) * g, Math.sin(a) * r]);
    }
    draengen(O, g, 26);
    const strahl = S.strahl || 5;
    O.forEach((p, k) => {
      const z = plus(ort, T(...p)),
        r = g * (0.9 + 0.2 * w());
      kugel(N, z, r, S.fein || 18, Math.round((S.fein || 18) * 0.75), 0, q + k * 1.37 + w());
      if (S.krone) kraenzchen(N, z, (x, y, zz) => [x, y, zz], { n: 5, r0: r * 0.12, y: -r * 0.92, l: r * S.krone, breit: r * 0.16, auf: 0.75, hoch: -1, m: 4, dreh: k });
      const s = Math.floor((k * strahl) / S.n) % strahl,
        kn = plus(j0, plus(z, j0, -1), 0.48);
      kn[1] += 0.12 * W;
      rohr(N, [j0, kn, plus(z, [0, auf0 < 0 ? r * 0.9 : -r * 0.9, 0])], [S.strich || 0.05, (S.strich || 0.05) * 0.8, (S.strich || 0.05) * 0.62], 5, 3, s);
    });
    return { oben: j0, hoch: plus(j0, [0, 0.3 * W, 0]) };
  },
  // raspberries, blackberries: little drupes round a cone, sepals at the stem
  sammel(N, S, w, ort, T, g, q) {
    const n = S.n,
      l = g * S.lang,
      z = q - Math.floor(q),
      e = t => Math.pow(Math.sin(Math.PI * Math.pow(misch(0.14, 0.985, t), S.spitz || 0.82)), 0.72);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        a = k * 2.399963 + q,
        r = g * e(t),
        p = plus(ort, T(r * Math.cos(a), l * (1 - 2 * t), r * Math.sin(a)));
      kugel(N, p, g * S.kern * (0.93 + 0.14 * w()), 16, 12, 0, k + klemm(z * 0.999));
    }
    kraenzchen(N, ort, T, { n: 5, r0: 0.12 * g, y: l * 0.98, l: g * 1.25, breit: g * 0.24, auf: 1.25, hoch: 1, m: 5, dreh: q });
    return { oben: plus(ort, T(0, l * 0.98, 0)), hoch: plus(ort, T(0, l * 1.4, 0)) };
  },
  // hazel: two or three nuts, each in a ragged green ruff
  nuesse(N, S, w, ort, T, g, q) {
    const wo = [[-0.86, 0, 0.1], [0.82, -0.18, 0.2], [0.05, 0.5, -0.75]].slice(0, S.n || 3);
    for (const [k, p] of wo.entries()) {
      const o = plus(ort, T(p[0] * g, p[1] * g, p[2] * g)),
        D = drehung(10 + 14 * w(), p[0] * 26, k * 90);
      frucht(N, 'nuss', S, o, g, D, 0, q + k * 3.1);
      kraenzchen(N, o, D, { n: 8, r0: 0.62 * g, y: 0.86 * g, l: 1.3 * g, breit: 0.36 * g, auf: 0.55, hoch: -1, m: 5, dreh: k });
      kraenzchen(N, o, D, { n: 7, r0: 0.5 * g, y: 0.96 * g, l: 1.15 * g, breit: 0.34 * g, auf: 1.05, hoch: -1, m: 5, dreh: k + 0.4 });
    }
    const o = plus(ort, [0, 1.35 * g, 0]);
    for (const p of wo) rohr(N, [o, plus(ort, T(p[0] * g, p[1] * g + 0.95 * g, p[2] * g))], [0.1 * g, 0.14 * g], 7, 3, q);
    return { oben: o, hoch: plus(o, [0, 0.5 * g, 0]) };
  },
  // a white flower that nods, dark anthers round its middle (the male kiwi berry)
  bluete(N, S, w, ort, T, g, q) {
    kraenzchen(N, ort, T, { n: 5, r0: 0.08 * g, y: 0, l: g, breit: 0.44 * g, auf: 1.25, hoch: -1, m: 5, dreh: q });
    for (let k = 0; k < 22; k++) {
      const a = k * 2.399963,
        e = 0.34 * g * Math.sqrt((k + 1) / 22);
      kugel(N, plus(ort, T(Math.cos(a) * e, -0.42 * g + 0.4 * e, Math.sin(a) * e)), 0.045 * g, 7, 5, 0, k);
    }
    return { oben: ort, hoch: plus(ort, [0, 0.5 * g, 0]) };
  },
  // spindle: the pink cap, an orange seed looks out of each lobe
  huetchen(N, S, w, ort, T, g, q) {
    const F = frucht(N, 'huetchen', S, ort, g, T, 0, q);
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) * 1.5708;
      kugel(N, plus(ort, T(Math.cos(a) * 0.42 * g, -0.78 * g, Math.sin(a) * 0.42 * g)), g * 0.34, 14, 10, 5, k);
    }
    return F;
  },
};
function vorn(S, saat) {
  const w = wuerfel(saat),
    N = new Netz(),
    R = S.rahmen,
    K = p => [p[0] * R, p[1] * R, p[2] * R],
    Z = ZWEIG.map((p, i) => [p[0], p[1] + (w() - 0.5) * 0.025 * (i > 0), p[2]]),
    zw = t => K(kurve(Z, t)),
    L = LAUB[S.blatt],
    kurz = S.bl || 1,
    stoffe = [
      S.haut,
      blattstoff(L),
      rinde(...(S.rinde || ['#8a7354', '#55432f'])),
      stiel(...(S.stiel || ['#7d7a3a', '#6b4f2c'])),
      Object.assign({}, S.kelch || rinde('#6f5a3a', '#4a3a24'), { blatt: true }),
      Object.assign({}, S.zwei || stiel('#86a24c', '#5f7d36'), { blatt: true }), // sepals, the ruff of a nut, the seed in a spindle's cap
    ];
  // the twig, a little uneven where buds and spurs sit
  const pts = [],
    rad = [];
  for (let k = 0; k <= 40; k++) {
    pts.push(zw(k / 40));
    rad.push(R * misch(0.0165, 0.0062, k / 40) * (1 + 0.22 * Math.pow(Math.abs(Math.sin(k * 0.75 + 1)), 6)));
  }
  rohr(N, pts, rad, 12, 2, w() * 9);
  const r = S.r / R;
  // sea buckthorn: berries sit close along the old wood
  if (S.amZweig) {
    const O = [],
      M = [];
    for (let k = 0; k < S.amZweig; k++) {
      const t = 0.1 + 0.86 * ((k + 0.5) / S.amZweig),
        m = zw(t),
        a = k * 2.399963,
        e = R * 0.014 + S.r * (k % 3 ? 1 : 1.9);
      M.push(m);
      O.push([m[0] + (w() - 0.5) * S.r, m[1] + Math.cos(a) * e, m[2] + Math.sin(a) * e]);
    }
    draengen(O, S.r, 24);
    O.forEach((o, k) => {
      kugel(N, o, S.r * (0.88 + 0.22 * w()), 24, 18, 0, (saat % 97) + k * 1.37 + w());
      rohr(N, [M[k], o], [0.05, 0.035], 5, 3, k);
    });
  }
  for (const [i, f] of (GRUPPE[S.gruppe] || []).entries()) {
    const T = drehung(f[4] + (w() - 0.5) * 8, f[5] + (w() - 0.5) * 6, f[6]),
      ort = K([f[0], f[1], f[2]]),
      g = S.r * f[3],
      q = (saat % 97) + i * 7.3;
    let F;
    if (S.form === 'maulbeere') {
      // a mulberry: many small drupes round a spindle
      const reif = [0.96, 1, 0.9, 0.42][i % 4],
        n = 58,
        l = S.lang;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          a = k * 2.399963,
          y = 1 - 2 * t,
          e = Math.pow(1 - y * y, 0.42),
          p = plus(ort, T(g * e * Math.cos(a), g * l * y, g * e * Math.sin(a)));
        kugel(N, p, g * (0.36 + 0.05 * w()), 14, 10, 0, klemm(reif - 0.22 * w() * (reif < 0.9 ? 2 : 0.4)));
      }
      F = { oben: plus(ort, T(0, g * l, 0)), hoch: plus(ort, T(0, g * l * 1.25, 0)) };
    } else if (BUENDEL[S.form]) F = BUENDEL[S.form](N, S, w, ort, T, g, q + w());
    else F = frucht(N, S.form, S, ort, g, T, 0, q);
    // the stem, up to the twig; a long way: a spur of wood first
    const lang = (S.stielLang ?? 0.09) * R,
      dick = (S.stielDick ?? 0.0075) * R;
    let an;
    if (S.gruppe === 'kirschen') an = plus(zw(0.47), [(w() - 0.5) * 0.03 * R, -0.01 * R, 0]);
    else {
      let best = 9e9;
      for (let k = 0; k <= 60; k++) {
        const p = zw(k / 60),
          d = Math.abs(p[0] - F.oben[0] - 0.015 * R);
        if (d < best) {
          best = d;
          an = p;
        }
      }
    }
    const weg = Math.hypot(...plus(an, F.oben, -1)),
      P = [];
    if (S.gruppe !== 'kirschen' && weg - lang > 0.13 * R) {
      const o = F.oben,
        q = [
          zw(0.03),
          K([1.46, misch(o[1] / R, 0.95, 0.55), f[2]]),
          plus(o, [0.13 * R, lang * 0.55 + 0.055 * R, 0]),
          plus(o, [0.02 * R, lang * 0.95, 0]),
          plus(o, [-0.035 * R, lang * 0.98 + 0.012 * R, 0]),
        ],
        n = 22;
      rohr(
        N,
        [...Array(n + 1).keys()].map(k => kurve(q, k / n)),
        [...Array(n + 1).keys()].map(
          k => R * misch(0.0115, 0.0052, k / n) * (1 + 0.25 * Math.pow(Math.abs(Math.sin(k * 0.8)), 6))
        ),
        10,
        2,
        w() * 9
      );
      an = q[3];
    } else if (S.gruppe !== 'kirschen' && weg > lang * 1.25) {
      const k = 1 - lang / weg,
        m = plus(an, plus(F.oben, an, -1), k).map((v, j) => v + (j === 0 ? 0.012 * R : 0)),
        h = plus(an, plus(m, an, -1), 0.5).map((v, j) => v + (j === 0 ? 0.02 * R * (w() - 0.3) : 0));
      rohr(
        N,
        [0, 0.25, 0.5, 0.75, 1].map(t => kurve([an, h, m], t)),
        [1.9, 1.5, 1.35, 1.4, 1.7].map(v => v * dick),
        9,
        2,
        w() * 9
      );
      an = m;
    }
    const h = plus(F.hoch, plus(an, F.hoch, -1), 0.45);
    h[0] += (w() - 0.5) * 0.05 * R;
    for (let k = 0; k <= 12; k++)
      P.push(kurve([F.oben, F.hoch.map((v, j) => misch(F.oben[j], v, 0.6)), h, an], k / 12));
    rohr(
      N,
      P,
      P.map((_, k) => dick * (k > 10 ? 1.5 : k < 1 ? 1.25 : 1)),
      9,
      3,
      w() * 9
    );
    // what is left of the flower at the other end
    if (S.kelchLang) {
      const n = 5,
        y = F.unten + (S.kelchTief ?? 0.02);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 2 * Math.PI + 0.3;
        flaeche(
          N,
          4,
          8,
          (u, v) => {
            const b = (S.kelchBreit ?? 0.12) * (1 - v * v) * (2 * u - 1),
              e = (S.kelchInnen ?? 0.1) + S.kelchLang * v * (S.kelchAuf ?? 0.6),
              t = y - S.kelchLang * (v * 0.75 - (S.kelchRoll ?? 0) * v * v);
            return F.an([Math.cos(a) * e - Math.sin(a) * b, t, Math.sin(a) * e + Math.cos(a) * b]);
          },
          (u, v) => [u, v, k],
          4
        );
      }
    }
  }
  // leaves; those that would lie across the first fruit's face are left out
  for (const [s, wink, zz, lg, auf0] of BLAETTER) {
    const a = ((wink + (w() - 0.5) * 22) * Math.PI) / 180,
      hin = norm([Math.cos(a), Math.sin(a), zz + (w() - 0.5) * 0.2]),
      lang = L.l * kurz * lg * (0.9 + 0.22 * w()) * R,
      st = L.l * kurz * 0.16 * R,
      fuss = zw(klemm(s + (w() - 0.5) * 0.03)),
      oben = norm([(w() - 0.5) * 0.7 - 0.15, 0.55 + 0.3 * w(), auf0 + (w() - 0.5) * 0.3]),
      p1 = plus(plus(fuss, hin, st * 0.5), [0, 0.012 * R, 0]),
      p2 = plus(fuss, hin, st);
    rohr(
      N,
      [0, 0.33, 0.66, 1].map(t => kurve([fuss, p1, p2], t)),
      [1.2, 0.9, 0.8, 0.8].map(v => v * 0.0052 * R),
      7,
      3,
      w() * 9
    );
    laubblatt(N, L, p2, hin, oben, lang, 1, Math.floor(w() * 90) + w() * (S.herbst ?? 0.45), w);
  }
  return { N, stoffe, r };
}
function kugel(N, p, r, nu, nv, m, zahl) {
  flaeche(
    N,
    nu,
    nv,
    (u, v) => {
      const a = 2 * Math.PI * u,
        b = Math.PI * klemm(v, 0.004, 0.996);
      return [p[0] + r * Math.sin(b) * Math.cos(a), p[1] + r * Math.cos(b), p[2] + r * Math.sin(b) * Math.sin(a)];
    },
    (u, v) => [u, v, zahl],
    m
  );
}

// ---------------- a mown meadow: ground with a soft wave, blades of grass where one can see them, some flowers ----------------
// seen from the height auge over a foot at the distance weit; hor: the row of the horizon; frei: places without grass [x, z, radius]
// materials: 0 the ground, 4 flowers, 5 blades (wiesenstoffe)
function wiese(N, w, { f, auge, weit, mitteX, hor, frei }) {
  const nah = (f * auge) / (H - hor + 14),
    oben = Math.max(0, hor + 9),
    boden = (x, z) => 0.05 * auge * (wolke(x * 0.35 + 20, z * 0.35, 2, 2) - 0.5) * stufe(0.6, 2.5, Math.hypot(x, z)),
    bx = (sx, dd) => ((sx - mitteX) * dd) / f;
  flaeche(
    N,
    90,
    110,
    (u, v) => {
      const dd = nah * Math.pow((90 * auge) / nah + 4, v),
        x = bx(misch(-60, B + 60, u), dd),
        z = weit - dd;
      return [x, boden(x, z), z];
    },
    () => [0, 0, 0],
    0
  );
  for (let k = 0; k < 30000; k++) {
    const y = oben + (H + 8 - oben) * Math.pow(w(), 0.8),
      dd = (f * auge) / (y - hor),
      x = bx(misch(-20, B + 20, w()), dd),
      z = weit - dd + (w() - 0.5) * 0.2,
      rand = 0.85 + 0.3 * w();
    const px = f / dd;
    if (px < 13 || frei.some(q => Math.hypot(x - q[0], z - q[1]) < q[2] * rand)) continue;
    const hoch = Math.max(0.075, 2.2 / px) * (0.55 + 0.9 * w()),
      dk = Math.max(0.0035, 0.62 / px),
      a = w() * 6.2832,
      y0 = boden(x, z) - 0.01,
      nx = Math.cos(a) * hoch * 0.45,
      nz = Math.sin(a) * hoch * 0.45,
      e = N.zahl,
      n = norm([nx * 1.2, 1, nz * 1.2 + 0.1]),
      ton = w(),
      art = w() < 0.004 ? 2 + Math.floor(w() * 3) : 0;
    if (art) {
      kugel(N, [x, y0 + hoch * 1.5, z], Math.max(0.0075, 0.85 / px), 5, 4, 4, art);
      continue;
    }
    N.ecke([x - dk, y0, z], n, ton, 0, 0);
    N.ecke([x + dk, y0, z], n, ton, 0, 0);
    N.ecke([x + nx, y0 + hoch, z + nz], n, ton, 1, 0);
    N.drei(e, e + 1, e + 2, 5);
  }
}
// erde: radius of the open earth round the foot of the tree; kreis: how far blades shade each other (beyond it a little darker instead)
function wiesenstoffe(erde, kreis) {
  const gruen = lin('#70873c'),
    trocken = lin('#a3a052'),
    satt = lin('#567630'),
    braun = lin('#5a4430'),
    blueten = [0, 0, lin('#f4f1e6'), lin('#f0cf3c'), lin('#a77fc0')],
    gras = (x, z) => {
      const q = wolke(x * 0.5 + 9, z * 0.5, 4, 3);
      setze(gruen, 1, 0);
      auf(satt, stufe(0.45, 0.75, q) * 0.7);
      auf(trocken, stufe(0.55, 0.25, q) * 0.4 + 0.12 * rausch(x * 5, z * 5, 1));
      const k = 0.94 - 0.2 * stufe(0.6 * kreis, kreis, Math.hypot(x, z));
      C.r *= k;
      C.g *= k;
      C.b *= k;
    };
  return {
    0: {
      farbe(_, a, b, c, __, x, y, z) {
        gras(x, z);
        C.r *= 0.7;
        C.g *= 0.72;
        C.b *= 0.62;
        if (!erde) return;
        const q = Math.hypot(x, z) / erde + 0.35 * (wolke(x * 4, z * 4, 7, 3) - 0.5);
        auf(braun, stufe(1.08, 0.86, q));
        if (q < 1.1) {
          const k = 0.7 + 0.7 * wolke(x * 16, z * 16, 3, 2);
          C.r *= k;
          C.g *= k;
          C.b *= k;
        }
      },
    },
    4: {
      weich: 0.3,
      farbe(_, a, b, art) {
        setze(blueten[Math.round(art)], 0.8, 0.2);
      },
    },
    5: {
      blatt: true,
      farbe(_, ton, s, c, __, x, y, z) {
        gras(x, z);
        const k = misch(0.55, 1.28, s) * (0.8 + 0.4 * ton);
        C.r *= k * (1 + 0.12 * s);
        C.g *= k;
        C.b *= k;
        C.tr = C.r * 0.45 * s;
        C.tg = C.g * 0.45 * s;
        C.tb = C.b * 0.2 * s;
      },
    },
  };
}
// the view of a garden scene: the foot at [mitteX, hor + f·auge/weit], one looks level (the picture is shifted, not tilted)
const blick = ({ f, auge, weit, mitteX, hor }) => ({
  auge: [0, auge, weit],
  hor,
  sicht: (x, y, z) => {
    const e = Math.max(0.2, weit - z);
    return [mitteX + (f * x) / e, hor + (f * (auge - y)) / e, f / e];
  },
  dunst: (x, y, z) => 0.45 * stufe(25, 330, weit - z),
  vor: (0.5 * weit) / f,
  weich: (1.6 * weit) / f,
});

// ---------------- the garden behind: the tree in its habit, a mown meadow ----------------
// v: width of the crown to its height; R: its half width from below (0) to the top (1); haeng: how far the ends hang; leit: how high the leader goes
// prettier-ignore
const KRONE = {
  rund: { v: 1.08, R: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.6), haeng: 0.05, leit: 0.7, n: 42 },
  breit: { v: 1.62, R: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.5), haeng: 0.08, leit: 0.36, n: 46 },
  oval: { v: 0.72, R: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85), haeng: 0.01, leit: 0.95, n: 38 },
  ueberhaengend: { v: 1.36, R: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.6), haeng: 0.36, leit: 0.62, n: 46 },
};
Object.assign(KRONE, {
  // bushes: many stems from the ground
  buschig: { v: 1, R: t => Math.pow(Math.sin(Math.PI * Math.pow(misch(0.1, 0.99, t), 0.72)), 0.55), haeng: 0.08, leit: 0.35, n: 40 },
  schirm: { v: 0.9, R: t => Math.pow(Math.sin(Math.PI * Math.pow(misch(0.05, 0.99, t), 1.05)), 0.7), haeng: 0.08, leit: 0.6, n: 40 },
  flach: { v: 1.5, R: () => 1, haeng: 0, leit: 0.5, n: 44 },
});
const STAMM = { hochstamm: 1.8, halbstamm: 1.25, solitaer: 1.5, spindel: 0.5, busch: 0.6, strauch: 0.06, kletter: 0.55 };
function hinten(p, S, saat) {
  const w = wuerfel(saat + 11),
    N = new Netz(),
    d = p.darstellung,
    strauch = p.form === 'strauch',
    wand = p.form === 'kletter', // (on two posts with wires, as high as one reaches)
    G = wand ? 2.3 : (p.hoehe_m[0] + p.hoehe_m[1]) / 2,
    K = KRONE[d.krone] || KRONE.rund,
    s0 = Math.max(STAMM[p.form] ?? 1.2, (strauch ? 0.1 : 0.17) * G),
    hk = G - s0,
    breit = (p.breite_m[0] + p.breite_m[1]) / 2,
    br = wand ? 3 : strauch ? breit : K.v * hk * 0.86 + breit * 0.14,
    // the picture: a big tree fills more of it than a small one; its foot stands 66 px below the horizon
    teil = misch(0.56, 0.8, klemm((G - 3) / 7)),
    ppm = Math.min((teil * H) / G, 232 / br),
    f = 1.866 * H,
    weit = f / ppm,
    auge = 66 / ppm,
    mitteX = 0.325 * B,
    hor = 182;
  // ---- the skeleton: a leader, then every clump of the crown tied to the nearest branch below it
  const X = [],
    add = (x, y, z, v) => (
      X.push({ x, y, z, v, r: 0, l: v < 0 ? 0 : X[v].l + Math.hypot(x - X[v].x, y - X[v].y, z - X[v].z) }),
      X.length - 1
    ),
    schief = (w() - 0.5) * 0.05 * G;
  let last = -1;
  for (let i = 0; i <= 5; i++)
    last = add(
      schief * (i / 5) ** 2 + (w() - 0.5) * 0.012 * G * (i > 0),
      (s0 * i) / 5,
      (w() - 0.5) * 0.012 * G * (i > 0),
      last
    );
  for (let i = 1; i <= 6; i++)
    last = add(
      X[last].x + (w() - 0.5) * 0.035 * G,
      s0 + (hk * K.leit * i) / 6,
      X[last].z + (w() - 0.5) * 0.035 * G,
      last
    );
  if (strauch)
    for (let k = 0, m = 7; k < m; k++) {
      const a = (k / m) * 6.2832 + w(),
        e = (0.3 + 0.35 * w()) * (br / 2),
        h = hk * (0.55 + 0.25 * w());
      let v = add(Math.cos(a) * 0.05 * br, 0, Math.sin(a) * 0.05 * br, -1);
      for (let i = 1; i <= 5; i++) {
        const t = i / 5;
        v = add(Math.cos(a) * (0.05 * br + e * Math.pow(t, 1.3)), h * t, Math.sin(a) * (0.05 * br + e * Math.pow(t, 1.3)), v);
      }
    }
  if (wand)
    for (const q of [-1, 1])
      for (let r = 0; r < 3; r++) {
        let v = 5;
        for (let i = 1; i <= 6; i++) v = add(q * (br / 2) * 0.92 * (i / 6), s0 + hk * (0.2 + 0.34 * r) + (w() - 0.5) * 0.04, (w() - 0.5) * 0.06, v);
      }
  const verbinde = (z, ab, krumm, n) => {
    let b = 4,
      best = 1e9;
    for (let i = Math.max(4, ab); i < X.length; i++) {
      const q = X[i],
        e = Math.hypot(z[0] - q.x, z[1] - q.y, z[2] - q.z),
        k = e * (1 + 1.1 * klemm((q.y - z[1]) / (e + 1e-6) + 0.35)) + 0.2 * q.l;
      if (k < best) {
        best = k;
        b = i;
      }
    }
    const a = X[b],
      e = Math.hypot(z[0] - a.x, z[1] - a.y, z[2] - a.z),
      c = [
        misch(a.x, z[0], 0.5) - (z[0] - a.x) * 0.12,
        misch(a.y, z[1], 0.5) + e * krumm,
        misch(a.z, z[2], 0.5) - (z[2] - a.z) * 0.12,
      ];
    let v = b;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        q = 1 - t,
        j = i < n ? 0.05 * e : 0;
      v = add(
        q * q * a.x + 2 * q * t * c[0] + t * t * z[0] + (w() - 0.5) * j,
        q * q * a.y + 2 * q * t * c[1] + t * t * z[1] + (w() - 0.5) * j,
        q * q * a.z + 2 * q * t * c[2] + t * t * z[2] + (w() - 0.5) * j,
        v
      );
    }
    return v;
  };
  // clumps, evenly spread near the outline: of a few throws the one farthest from the others
  const M = [];
  for (let k = 0; k < K.n; k++) {
    let gut = null,
      weitest = -1;
    for (let i = 0; i < 14; i++) {
      const t = 0.07 + 0.88 * w(),
        a = w() * 6.2832,
        r =
          K.R(t) *
          (br / 2) *
          misch(0.35, 0.84, Math.sqrt(w())) *
          (0.9 + 0.2 * rausch(Math.cos(a) * 2 + (saat % 50), t * 3, Math.sin(a) * 2)),
        q = wand
          ? [(w() - 0.5) * br * 0.94, s0 + hk * t * 0.94, (w() - 0.5) * 0.34]
          : [r * Math.cos(a), s0 + hk * t * 0.94, r * Math.sin(a)];
      let e = 1e9;
      for (const m of M) e = Math.min(e, Math.hypot(m[0] - q[0], (m[1] - q[1]) * 1.15, m[2] - q[2]));
      if (e > weitest) {
        weitest = e;
        gut = q;
      }
    }
    M.push(gut);
  }
  M.sort((a, b) => Math.hypot(a[0], a[1] - s0, a[2]) - Math.hypot(b[0], b[1] - s0, b[2]));
  const rk = wand ? 0.27 : 0.2 * Math.cbrt(br * br * hk),
    zweige = [];
  for (const m of M) {
    const ab = X.length;
    verbinde(m, 0, 0.1, 6);
    const aussen = norm([m[0], (m[1] - s0 - hk * 0.42) * 0.9, m[2]]);
    for (let k = 0; k < 22; k++) {
      let v;
      do v = norm([w() - 0.5 + aussen[0] * 0.22, w() - 0.42 + aussen[1] * 0.2, w() - 0.5 + aussen[2] * 0.22]);
      while (punkt(v, aussen) < -0.55);
      const r = rk * misch(0.62, 1.08, w()),
        z = [m[0] + v[0] * r, m[1] + v[1] * r * 0.82, m[2] + v[2] * r],
        i = verbinde(z, ab, 0.08, 3);
      zweige.push({ i, v, m });
    }
  }
  // fruit and leaves pull the ends down
  const hx = X[5].x;
  for (const q of X) {
    const r = Math.hypot(q.x - hx, q.z) / (br / 2);
    if (q.y > s0 * 0.98)
      q.y = Math.max(0.42 * s0 + (strauch ? 0.05 * G : 0.25), q.y - K.haeng * hk * Math.pow(Math.min(r, 1.25), 2.1));
  }
  // thickness from the ends to the foot
  const E = 2.3,
    kids = X.map(() => 0),
    sum = X.map(() => 0);
  for (let i = X.length - 1; i >= 0; i--) {
    const q = X[i];
    q.r = kids[i] ? Math.pow(sum[i], 1 / E) : strauch || wand ? 0.0022 : 0.0055;
    if (q.v >= 0) {
      kids[q.v]++;
      sum[q.v] += Math.pow(q.r, E);
    }
  }
  const duenn = strauch || wand ? 0.0024 : 0.006,
    dick = (strauch ? 0.004 * G + 0.006 : wand ? 0.03 : 0.0145 * G + 0.03) / X[2].r,
    erbe = X.map(() => -1);
  for (const [i, q] of X.entries()) if (q.v >= 0 && (erbe[q.v] < 0 || X[erbe[q.v]].r < q.r)) erbe[q.v] = i;
  const rad = q =>
    Math.max(duenn, misch(q.r, q.r * dick, stufe(0.006, 0.05, q.r)) * (1 + 0.55 * Math.exp(-q.y / (0.05 * G + 0.05))));
  for (const [i, q] of X.entries()) {
    if (q.v >= 0 && erbe[q.v] === i) continue;
    const kette = q.v >= 0 ? [X[q.v]] : [];
    for (let k = i; k >= 0; k = erbe[k]) kette.push(X[k]);
    if (kette.length < 2) continue;
    const rr = kette.map(rad);
    if (q.v >= 0) rr[0] = rr[1];
    const e = rr[0] * ppm;
    rohr(
      N,
      kette.map(c => [c.x, c.y, c.z]),
      rr,
      e > 2.5 ? 10 : e > 0.9 ? 6 : 3,
      2,
      i % 13
    );
  }
  // ---- leaves: each a small folded lozenge of about 3.4 px, lit as part of its clump
  // (a bush is seen from near: its leaves are as large as they are)
  const bl = strauch || wand ? Math.max(3.5 / ppm, S.blattM ?? 0.05) : 3.5 / ppm,
    je = Math.round((35000 / zweige.length) * Math.pow(3.5 / ppm / bl, 1.6)),
    schmal = S.schmal ?? (S.blatt === 'pfirsich' ? 0.2 : S.blatt === 'mispel' ? 0.24 : 0.3);
  if (wand) {
    for (const q of [-1, 1])
      rohr(N, [[q * (br / 2 + 0.06), -0.1, -0.1], [q * (br / 2 + 0.06), G * 1.02, -0.1]], [0.045, 0.042], 10, 2, q);
    for (let r = 0; r < 3; r++)
      rohr(N, [[-br / 2, s0 + hk * (0.2 + 0.34 * r), -0.08], [br / 2, s0 + hk * (0.2 + 0.34 * r), -0.08]], [0.004, 0.004], 4, 2, r);
  }
  for (const { i, v, m } of zweige) {
    const a = X[i],
      b = X[X[i].v],
      c = X[b.v],
      ton = w();
    for (let k = 0; k < je; k++) {
      const t = Math.pow(w(), 0.8) * 2,
        q =
          t < 1
            ? [misch(a.x, b.x, t), misch(a.y, b.y, t), misch(a.z, b.z, t)]
            : [misch(b.x, c.x, t - 1), misch(b.y, c.y, t - 1), misch(b.z, c.z, t - 1)],
        hin = norm([w() - 0.5 + v[0] * 0.35, w() - 0.62, w() - 0.5 + v[2] * 0.35]),
        o = norm([v[0] * 0.55 + (w() - 0.5) * 1.1, 0.62 + (w() - 0.5) * 0.9, v[2] * 0.55 + (w() - 0.5) * 1.1]),
        s = norm(kreuz(hin, o)),
        l = bl * (0.7 + 0.6 * w()),
        g = plus([q[0], q[1], q[2]], norm([w() - 0.5, w() - 0.5, w() - 0.5]), bl * (0.3 + 1.1 * w())),
        au = norm([g[0] - m[0], (g[1] - m[1]) * 1.1 + 0.15 * rk, g[2] - m[2]]),
        e = N.zahl,
        n = [0, 1, 2].map(j => o[j] * 0.62 + au[j] * 0.6),
        knick = 0.35 * schmal,
        mi = plus(g, hin, l * 0.48),
        q0 = w(),
        n1 = norm(plus(n, s, 0.35)),
        n2 = norm(plus(n, s, -0.35));
      N.ecke(g, norm(n), q0, ton, 0);
      N.ecke(plus(plus(mi, s, l * schmal), o, l * knick), n2, q0, ton, 1);
      N.ecke(plus(plus(mi, s, -l * schmal), o, l * knick), n1, q0, ton, 1);
      N.ecke(plus(g, plus(hin, [0, -0.18, 0]), l), norm(n), q0, ton, 1);
      N.drei(e, e + 1, e + 3, 1);
      N.drei(e, e + 3, e + 2, 1);
    }
  }
  // ---- fruits in the crown: where the ends of its twigs look out
  const fr = Math.max(S.baumR ?? 0.05, (S.baumPx ?? 1.75) / ppm),
    nah = strauch || wand ? 0.2 : 1,
    vorneDran = zweige.filter(z => X[z.i].z > -0.12 * br && punkt(z.v, norm(z.m)) > -0.2);
  for (let k = 0; k < (S.baumZahl ?? 120) && vorneDran.length; k++) {
    const { i, v } = vorneDran[Math.floor(w() * vorneDran.length)],
      q = X[i],
      p = [
        q.x + v[0] * fr * 1.6 + (w() - 0.5) * 0.25 * nah,
        q.y - fr * 1.2 + (w() - 0.5) * 0.15 * nah,
        q.z + v[2] * fr * 1.6 + fr + (w() - 0.5) * 0.2 * nah,
      ];
    for (let j = 0; j < (S.baumBueschel ?? 1); j++)
      kugel(
        N,
        [p[0] + (w() - 0.5) * 2.4 * fr * (j > 0), p[1] - w() * 2 * fr * (j > 0), p[2] + (w() - 0.5) * fr * (j > 0)],
        fr * (0.85 + 0.3 * w()),
        8,
        6,
        3,
        w()
      );
  }
  const scheibe = strauch ? 0.18 + 0.14 * br : 0.36 + 0.035 * G;
  wiese(N, w, { f, auge, weit, mitteX, hor, frei: [[0, 0, scheibe]] });
  // ---- colours
  const laub = lin(d.laub || '#5f8a3a'),
    punktf = lin(S.baumFarbe || d.frucht || '#c04030'),
    kreis = 0.62 * Math.max(br, G),
    stoffe = Object.assign(wiesenstoffe(scheibe, kreis), {
      1: {
        blatt: true,
        farbe(_, zufall, ton, s, rueck) {
          const k = (rueck ? 0.95 : 0.78) + 0.36 * zufall + 0.22 * (ton - 0.5);
          setze(laub, 0.55, rueck ? 0.25 : 0.5);
          C.r *= k * (1 + 0.16 * (ton - 0.5));
          C.g *= k;
          C.b *= k * 0.9;
          if (zufall > 0.965) auf(lin('#b9a13a'), 0.7 * (S.herbst ?? 0.45));
          C.tr = C.r * 0.9;
          C.tg = C.g * 0.92;
          C.tb = C.b * 0.4;
        },
      },
      2: rinde(...(S.stamm || ['#8b7b68', '#5b4d3e']), S.quer),
      3: {
        weich: 0.2,
        farbe(_, a, t, z) {
          setze(punktf, 0.35, 0.7);
          const k = 0.72 + 0.4 * z;
          C.r *= k;
          C.g *= k;
          C.b *= k;
        },
      },
    });
  return Object.assign(blick({ f, auge, weit, mitteX, hor }), { N, stoffe, kreis });
}

// ---------------- behind all: hills with forest, a hedge, a summer sky with thin clouds (display colours, B × H) ----------------
function ferne(hor, saat) {
  const out = new Float32Array(B * H * 3),
    e = saat % 1000,
    wald = lin('#5d7a4c'),
    wald2 = lin('#3f5c34'),
    berg = lin('#8ba6a4');
  for (let x = 0; x < B; x++) {
    const h1 = 20 + 15 * wolke(x * 0.006 + e, 1, 1, 2) + 2.4 * rausch(x * 0.16, e, 1),
      h2 = 9 + 8 * wolke(x * 0.017 + e, 4, 2, 2) + 3.6 * wolke(x * 0.13 + e, 9, 3, 2);
    for (let y = 0; y < H; y++) {
      const el = hor - y,
        k = klemm(el / hor),
        w = stufe(0.5, 0.86, wolke(x * 0.0075 + e, y * 0.021 + e * 0.3, 5, 5)) * 0.75 * stufe(0.02, 0.3, k),
        q = Math.pow(k, 0.7);
      let c = [misch(0.78, 0.2, q), misch(0.87, 0.42, q), misch(0.95, 0.83, q)].map((v, i) =>
        misch(v, [1.0, 0.98, 0.95][i], w)
      );
      const b = stufe(h1 + 1.4, h1 - 0.6, el),
        a = stufe(h2 + 1.2, h2 - 0.8, el),
        t = (0.72 + 0.6 * wolke(x * 0.21 + e, y * 0.24, 6, 2)) * misch(0.7, 1, klemm(el / 5));
      c = c.map((v, i) => misch(v, berg[i] * (0.92 + 0.16 * wolke(x * 0.09, y * 0.12 + e, 8, 2)), b));
      c = c.map((v, i) => misch(v, misch(wald2[i], wald[i], klemm(el / h2)) * t * 1.15 + 0.02, a));
      const j = (y * B + x) * 3;
      for (let i = 0; i < 3; i++) out[j + i] = film(c[i]);
    }
  }
  return out;
}

// ---------------- the varieties: fruit (radius r and frame, the picture's height, in cm), skin, how it hangs, leaf, the dots in the crown ----------------
// prettier-ignore
const APFEL = { form: 'apfel', r: 3.9, rahmen: 24, gruppe: 'zwei', blatt: 'apfel', stielLang: 0.1, stielDick: 0.0062, kelchLang: 0.2, kelchTief: 0.06, kelchAuf: 0.35, baumZahl: 150, haut: apfel({ grund: '#d8c24a', rot: '#c01c1c', deck: 0.7, streif: 0.5 }) },
  BIRNE = { form: 'williams', r: 3.2, rahmen: 25, gruppe: 'birnen', blatt: 'birne', stielLang: 0.13, stielDick: 0.0072, kelchLang: 0.22, kelchTief: 0.04, kelchAuf: 0.5, baumZahl: 130, beulen: 0.1, stamm: ['#7c7062', '#4c4238'], haut: birne({ grund: '#c9c24a', rost: 0.3 }) },
  PFLAUME = { form: 'pflaume', r: 1.75, rahmen: 13.4, gruppe: 'vier', blatt: 'pflaume', stielLang: 0.11, stielDick: 0.0062, baumZahl: 150, baumPx: 1.7, baumFarbe: '#4a4a86', stiel: ['#8c9a4a', '#6f5a30'], haut: pflaume({ grund: '#2b2350', reif: 0.7 }) },
  KIRSCHE = { form: 'kirsche', r: 1.3, rahmen: 10.6, gruppe: 'kirschen', blatt: 'kirsche', stielDick: 0.0062, baumZahl: 80, baumBueschel: 3, baumPx: 1.5, stiel: ['#8fa03e', '#7d6a34'], rinde: ['#8d6a58', '#5a4238'], stamm: ['#7f6a5f', '#544540'], quer: 0.5, herbst: 0.1, haut: kirsche({ grund: '#4c0713', hell: '#8e1420' }) },
  PFIRSICH = { form: 'pfirsich', r: 3.5, rahmen: 22, gruppe: 'zwei', blatt: 'pfirsich', stielLang: 0.03, stielDick: 0.011, baumZahl: 90, baumR: 0.06, rinde: ['#93683f', '#6a4a30'], herbst: 0.25, haut: pfirsich({ grund: '#eebc62', rot: '#c23a2e', deck: 0.66, samt: 0.7 }) };
const mit = (a, b) => Object.assign({}, a, b);
// prettier-ignore
const SORTEN = {
  'apfel-rebella': mit(APFEL, { haut: apfel({ grund: '#e8cb4c', rot: '#cc1719', deck: 0.76, streif: 0.55 }), baumFarbe: '#d8261f' }),
  'apfel-rewena': mit(APFEL, { r: 3.7, haut: apfel({ grund: '#9c4a2c', rot: '#7c0f18', dunkel: '#4a0711', deck: 1.25, streif: 0.12, tupfen: 0.9 }), baumFarbe: '#8e1a20', baumZahl: 170 }),
  'apfel-remo': mit(APFEL, { r: 3.7, haut: apfel({ grund: '#b7bd4c', rot: '#9c1a2a', dunkel: '#6d1020', deck: 0.62, streif: 0.2, tupfen: 0.8, reif: 0.12 }), baumFarbe: '#b03030' }),
  'apfel-topaz': mit(APFEL, { haut: apfel({ grund: '#ecb93a', rot: '#d23a18', dunkel: '#a81e12', deck: 0.68, streif: 1.15 }), baumFarbe: '#e0561f' }),
  wildapfel: mit(APFEL, { r: 1.6, rahmen: 12.4, gruppe: 'drei', stielLang: 0.2, stielDick: 0.0058, haut: apfel({ grund: '#c3b93e', rot: '#c8552a', deck: 0.42, streif: 0.4 }), baumFarbe: '#d0a03a', baumPx: 1.5, baumZahl: 220 }),
  'birne-conference': mit(BIRNE, { form: 'conference', r: 2.9, rahmen: 24.5, haut: birne({ grund: '#a7a540', rost: 0.95, rostfarbe: '#8a6233' }), baumFarbe: '#a8a24a' }),
  'birne-clapps': mit(BIRNE, { form: 'clapps', r: 3.4, haut: birne({ grund: '#ddc443', rost: 0.12, backe: '#cf2f1c', deck: 0.56 }), baumFarbe: '#dc8a35' }),
  'birne-williams': mit(BIRNE, { r: 3.4, beulen: 0.16, haut: birne({ grund: '#d6cd4a', rost: 0.2 }), baumFarbe: '#d8d05a' }),
  'birne-concorde': mit(BIRNE, { form: 'concorde', r: 3.05, rahmen: 24.5, haut: birne({ grund: '#b6bb48', rost: 0.5, rostfarbe: '#a5834a' }), baumFarbe: '#bcc25a' }),
  'birne-vereinsdechant': mit(BIRNE, { form: 'vereinsdechant', r: 3.9, rahmen: 25, beulen: 0.26, stielDick: 0.012, haut: birne({ grund: '#cfc548', rost: 0.34, backe: '#d9762c', deck: 0.42 }), baumFarbe: '#d6c650' }),
  quitte: { form: 'quitte', r: 4.2, rahmen: 25, gruppe: 'zwei', blatt: 'quitte', beulen: 0.42, stielLang: 0.02, stielDick: 0.011, kelchLang: 0.34, kelchTief: 0.02, kelchAuf: 0.8, kelchBreit: 0.09, baumZahl: 80, baumR: 0.06, baumFarbe: '#e8c832', haut: quitte },
  mispel: { form: 'mispel', r: 2.2, rahmen: 14, gruppe: 'kronen', blatt: 'mispel', stielLang: 0.05, stielDick: 0.009, kelchLang: 0.78, kelchTief: -0.13, kelchInnen: 0.5, kelchAuf: 0.85, kelchBreit: 0.2, kelchRoll: 0.45, baumZahl: 110, baumFarbe: '#a8743c', herbst: 0.75, haut: mispel, kelch: rinde('#a08052', '#6b5030') },
  'zwetsche-wangenheim': mit(PFLAUME, { r: 1.55, lang: 1.3, rahmen: 12.6, haut: pflaume({ grund: '#2d2054', rot: '#5a2452', deck: 0.4, reif: 0.55 }) }),
  'zwetsche-stanley': mit(PFLAUME, { r: 1.85, lang: 1.46, hals: 0.16, rahmen: 14.6, gruppe: 'drei', haut: pflaume({ grund: '#241b45', reif: 0.44 }) }),
  'zwetsche-jojo': mit(PFLAUME, { r: 2.05, lang: 1.22, rahmen: 14.4, haut: pflaume({ grund: '#27265c', reif: 1.05, wachs: '#b4c0e6' }) }),
  mirabelle: mit(PFLAUME, { r: 1.2, lang: 1.0, rahmen: 10.8, gruppe: 'sechs', haut: pflaume({ grund: '#e9b52a', rot: '#d0512a', punktig: true, deck: 0.62, reif: 0.16, wachs: '#f3e6c0', klar: 0.3 }), baumFarbe: '#f0c234', baumPx: 1.5, baumZahl: 230 }),
  reneklode: mit(PFLAUME, { r: 2.0, lang: 0.97, rahmen: 14, haut: pflaume({ grund: '#8fa630', rot: '#c4a23c', deck: 0.42, reif: 0.2, wachs: '#d5e0bd', klar: 0.25 }), baumFarbe: '#bccb55' }),
  'reneklode-graf-althans': mit(PFLAUME, { r: 2.15, lang: 0.98, rahmen: 14.4, haut: pflaume({ grund: '#8e2f45', rot: '#5e2350', deck: 0.62, reif: 0.34, wachs: '#cbb2d8' }), baumFarbe: '#8a4a7a' }),
  'suesskirsche-regina': mit(KIRSCHE, { r: 1.4, haut: kirsche({ grund: '#43060f', hell: '#86101a' }), baumFarbe: '#7a1018' }),
  'suesskirsche-namare': mit(KIRSCHE, { r: 1.3, haut: kirsche({ grund: '#5a0a16', hell: '#a5182a', spiel: 0.8 }), baumFarbe: '#94162a' }),
  'sauerkirsche-jade': mit(KIRSCHE, { r: 1.2, lang: 0.86, rahmen: 10.2, haut: kirsche({ grund: '#8e0b16', hell: '#d2281f', spiel: 0.9 }), baumFarbe: '#c81a20' }),
  vogelkirsche: mit(KIRSCHE, { r: 0.6, lang: 0.95, rahmen: 7.8, gruppe: 'kirschen', haut: kirsche({ grund: '#35060d', hell: '#8a1218', spiel: 0.9 }), baumFarbe: '#8a1418', baumPx: 1.15, baumZahl: 150 }),
  pfirsich: PFIRSICH,
  nektarine: mit(PFIRSICH, { r: 3.3, haut: pfirsich({ grund: '#eba63a', rot: '#b3161c', deck: 0.92 }), baumFarbe: '#cc2c22' }),
  aprikose: mit(PFIRSICH, { r: 2.3, rahmen: 15, gruppe: 'drei', blatt: 'aprikose', lang: 1.0, haut: pfirsich({ grund: '#f0a030', rot: '#de5226', deck: 0.5, samt: 0.35, punktig: true, tief: 0.2 }), baumFarbe: '#f29a2c', baumZahl: 130 }),
  // the bushes and climbers with something to eat, the wild ones with their berries (v27-arten)
  'johannisbeere-rot': { form: 'rispe', r: 0.52, n: 16, lang: 7.8, rest: 1, rahmen: 15.5, gruppe: 'rispen', blatt: 'johannisbeere', stielLang: 0.05, stielDick: 0.004, stiel: ['#a8b45c', '#8c9a48'], haut: beeren({ grund: '#c0101a', hell: '#f0503c', klar: 0.6, adern: 7, aderFarbe: '#f08a72', aderStark: 0.3, kelch: 0.05 }), baumBueschel: 6, baumR: 0.009, baumPx: 1.1, baumZahl: 110 },
  'johannisbeere-schwarz': { form: 'rispe', r: 0.6, n: 8, lang: 5.8, rest: 1, rahmen: 15, gruppe: 'rispen', blatt: 'johannisbeere', stielLang: 0.05, stielDick: 0.004, stiel: ['#a8b45c', '#8c9a48'], haut: beeren({ grund: '#1a0f1c', hell: '#4a2538', kelch: 0.09, kelchFarbe: '#6b5136' }), baumBueschel: 4, baumR: 0.011, baumPx: 1.2, baumZahl: 120 },
  'johannisbeere-gold': { form: 'rispe', r: 0.58, n: 5, lang: 4.4, rest: 1, rahmen: 13.5, gruppe: 'rispen', blatt: 'stachelbeere', stielLang: 0.05, stielDick: 0.004, haut: beeren({ grund: '#2a1220', hell: '#7a2a3a', kelch: 0.08, kelchFarbe: '#a8854a', jung: '#c8722a', jungAnteil: 0.25 }), baumBueschel: 3, baumR: 0.012, baumPx: 1.2, baumZahl: 130 },
  jostabeere: { form: 'rispe', r: 0.82, n: 4, lang: 4.6, rest: 1, rahmen: 14.5, gruppe: 'rispen', blatt: 'stachelbeere', stielLang: 0.06, stielDick: 0.0045, haut: beeren({ grund: '#1f1026', hell: '#532a50', reif: 0.1, kelch: 0.08, kelchFarbe: '#6b5136' }), baumBueschel: 3, baumR: 0.013, baumPx: 1.25, baumZahl: 130 },
  stachelbeere: { form: 'kirsche', r: 1.2, lang: 1.14, rahmen: 12.4, gruppe: 'sechs', blatt: 'stachelbeere', stielLang: 0.05, stielDick: 0.0055, stiel: ['#9fb052', '#83953f'], kelchLang: 0.42, kelchTief: 0.04, kelchAuf: 0.28, kelchBreit: 0.12, haut: beeren({ grund: '#a7bb46', hell: '#d6dc92', klar: 0.5, adern: 10, rau: 0.3 }), baumBueschel: 2, baumR: 0.016, baumPx: 1.3, baumZahl: 120, baumFarbe: '#c3cf6c' },
  'himbeere-herbst': { form: 'sammel', r: 1.02, lang: 1.1, n: 74, kern: 0.205, spitz: 0.74, rahmen: 11.6, gruppe: 'himbeeren', blatt: 'himbeere', stielLang: 0.07, stielDick: 0.006, stiel: ['#a3b45a', '#8a7a44'], rinde: ['#a5845a', '#7a5a3c'], haut: beeren({ grund: '#ad1230', hell: '#e24a62', samt: 0.22, glanz: 0.7, rau: 0.34, klar: 0.22 }), baumBueschel: 2, baumR: 0.014, baumPx: 1.3, baumZahl: 130 },
  'himbeere-sommer': { form: 'sammel', r: 1.08, lang: 1.18, n: 78, kern: 0.2, spitz: 0.72, rahmen: 11.8, gruppe: 'himbeeren', blatt: 'himbeere', stielLang: 0.07, stielDick: 0.006, stiel: ['#a3b45a', '#8a7a44'], rinde: ['#a5845a', '#7a5a3c'], haut: beeren({ grund: '#c81e30', hell: '#f2665c', samt: 0.22, glanz: 0.7, rau: 0.34, klar: 0.25 }), baumBueschel: 2, baumR: 0.014, baumPx: 1.3, baumZahl: 130 },
  'brombeere-dornenlos': { form: 'sammel', r: 1.2, lang: 1.16, n: 44, kern: 0.28, spitz: 0.82, rahmen: 12.8, gruppe: 'himbeeren', blatt: 'brombeere', stielLang: 0.07, stielDick: 0.0062, stiel: ['#93a24e', '#7a5a40'], rinde: ['#7a5a44', '#573a30'], haut: beeren({ grund: '#130b16', hell: '#3d1c36', glanz: 1.5, rau: 0.17, jung: '#a8182c', jungAnteil: 0.24 }), baumBueschel: 3, baumR: 0.015, baumPx: 1.3, baumZahl: 120 },
  aronia: { form: 'dolde', r: 0.62, n: 10, weit: 5.4, tief: 3.4, krone: 0.34, rahmen: 15, gruppe: 'dolden3', blatt: 'aronia', stielLang: 0.06, stielDick: 0.0055, stiel: ['#9a5a48', '#7a3e38'], strich: 0.07, haut: beeren({ grund: '#150d19', hell: '#3d2342', reif: 0.08 }), baumBueschel: 6, baumR: 0.012, baumPx: 1.2, baumZahl: 90, herbst: 0.3 },
  kulturheidelbeere: { form: 'dolde', r: 0.88, n: 7, weit: 4, tief: 2.5, krone: 0.42, rahmen: 13.4, gruppe: 'dolden3', blatt: 'heidelbeere', stielLang: 0.05, stielDick: 0.0055, strich: 0.07, kelch: stiel('#5a6796', '#39447a'), haut: beeren({ grund: '#232d5a', hell: '#3f4c88', reif: 0.95, wachs: '#a9bae4', jung: '#a8445a', jungAnteil: 0.16 }), baumBueschel: 5, baumR: 0.013, baumPx: 1.25, baumZahl: 100, baumFarbe: '#5a6cab' },
  maibeere: { form: 'pflaume', r: 0.52, lang: 2.1, rahmen: 10.4, gruppe: 'viele', blatt: 'maibeere', stielLang: 0.035, stielDick: 0.0055, haut: pflaume({ grund: '#1b2352', reif: 0.8, wachs: '#93a8dc' }), baumBueschel: 2, baumR: 0.012, baumPx: 1.2, baumZahl: 130 },
  'sanddorn-weiblich': { form: 'kugel', r: 0.44, amZweig: 84, rahmen: 10.8, blatt: 'sanddorn', schmal: 0.12, haut: beeren({ grund: '#ea7208', hell: '#ffb03c', klar: 0.28, punkte: 1, kelch: 0.05 }), baumBueschel: 6, baumR: 0.012, baumPx: 1.2, baumZahl: 170, herbst: 0.15 },
  'sanddorn-maennlich': { form: 'kugel', r: 0.2, amZweig: 34, rahmen: 10.8, blatt: 'sanddorn', schmal: 0.12, haut: beeren({ grund: '#8a5a30', hell: '#b07a44', rau: 0.6, glanz: 0.4 }), baumZahl: 0, herbst: 0.1 },
  goumi: { form: 'pflaume', r: 0.74, lang: 1.3, rahmen: 11.6, gruppe: 'sechs', blatt: 'goumi', stielLang: 0.2, stielDick: 0.0048, stiel: ['#b3a45a', '#a8703c'], haut: beeren({ grund: '#bd1818', hell: '#ee5a3c', punkte: 1, klar: 0.3 }), baumBueschel: 2, baumR: 0.013, baumPx: 1.2, baumZahl: 140 },
  kornelkirsche: { form: 'pflaume', r: 0.74, lang: 1.5, rahmen: 11.4, gruppe: 'sechs', blatt: 'kornel', stielLang: 0.09, stielDick: 0.0055, haut: beeren({ grund: '#a00c1a', hell: '#e0302a', klar: 0.16, glanz: 1.5, kelch: 0.02 }), baumR: 0.02, baumPx: 1.2, baumBueschel: 2, baumZahl: 170 },
  felsenbirne: { form: 'dolde', r: 0.52, n: 8, weit: 5.4, tief: 3.1, krone: 0.42, rahmen: 13.4, gruppe: 'dolden3', blatt: 'felsenbirne', stielLang: 0.06, stielDick: 0.005, stiel: ['#b08a58', '#9a5a48'], strich: 0.055, haut: beeren({ grund: '#33102c', hell: '#7c2448', reif: 0.3, jung: '#c02a3c', jungAnteil: 0.34 }), baumBueschel: 5, baumR: 0.014, baumPx: 1.15, baumZahl: 110 },
  hasel: { form: 'nuesse', r: 1.02, n: 3, rahmen: 14.6, gruppe: 'dolden', blatt: 'hasel', stielLang: 0.05, stielDick: 0.008, haut: nuss, zwei: stiel('#a5bd62', '#7f9c44'), baumBueschel: 2, baumR: 0.024, baumPx: 1.3, baumZahl: 110, baumFarbe: '#c0a868', blattM: 0.08 },
  'walnuss-nr26': { form: 'pflaume', r: 2.35, lang: 1.1, rahmen: 21.5, gruppe: 'drei', blatt: 'walnuss', stielLang: 0.03, stielDick: 0.012, haut: beeren({ grund: '#6a9636', hell: '#97bb54', punkte: 1, punktFarbe: '#cddca0', rau: 0.5, glanz: 0.55, kelch: 0.025 }), baumBueschel: 2, baumR: 0.05, baumPx: 1.3, baumZahl: 90, baumFarbe: '#9dbb5e' },
  holunder: { form: 'dolde', r: 0.34, n: 96, weit: 11.5, tief: 5.2, fein: 12, rahmen: 22, gruppe: 'dolden', blatt: 'holunder', stielLang: 0.05, stielDick: 0.008, stiel: ['#96304c', '#6e1c38'], strich: 0.075, haut: beeren({ grund: '#120b14', hell: '#331a2c' }), baumBueschel: 12, baumR: 0.014, baumPx: 1.15, baumZahl: 60, blattM: 0.08 },
  hundsrose: { form: 'pflaume', r: 0.84, lang: 1.42, rahmen: 12.6, gruppe: 'sechs', blatt: 'rose', stielLang: 0.1, stielDick: 0.0055, kelchLang: 0.8, kelchTief: 0.04, kelchAuf: 0.75, kelchBreit: 0.1, haut: beeren({ grund: '#bd1a0e', hell: '#f2622a', glanz: 1.5, klar: 0.12 }), baumR: 0.016, baumPx: 1.25, baumBueschel: 2, baumZahl: 130 },
  schlehe: { form: 'pflaume', r: 0.7, lang: 0.98, rahmen: 10.6, gruppe: 'viele', blatt: 'schlehe', stielLang: 0.035, stielDick: 0.0055, rinde: ['#5a4a42', '#3a2e2a'], haut: pflaume({ grund: '#1a1c40', reif: 0.62, wachs: '#93a9d8' }), baumR: 0.014, baumPx: 1.2, baumBueschel: 3, baumZahl: 130, baumFarbe: '#46588c', herbst: 0.6 },
  weissdorn: { form: 'dolde', r: 0.56, n: 8, weit: 5.2, tief: 3, krone: 0.3, rahmen: 13.4, gruppe: 'dolden3', blatt: 'weissdorn', stielLang: 0.05, stielDick: 0.0055, strich: 0.055, haut: beeren({ grund: '#a01016', hell: '#dc4630', kelch: 0.05 }), baumBueschel: 6, baumR: 0.014, baumPx: 1.15, baumZahl: 120, herbst: 0.6 },
  eberesche: { form: 'dolde', r: 0.46, n: 74, weit: 10.6, tief: 4.6, fein: 14, rahmen: 21, gruppe: 'dolden', blatt: 'eberesche', stielLang: 0.05, stielDick: 0.008, strich: 0.06, haut: beeren({ grund: '#d2330c', hell: '#f88430', kelch: 0.07 }), baumBueschel: 14, baumR: 0.03, baumPx: 1.15, baumZahl: 70, baumFarbe: '#e0481c' },
  speierling: { form: 'apfel', r: 1.4, rahmen: 12.8, gruppe: 'drei', blatt: 'eberesche', stielLang: 0.1, stielDick: 0.0065, kelchLang: 0.2, kelchTief: 0.06, haut: apfel({ grund: '#c6ae48', rot: '#c4502a', deck: 0.5, streif: 0.25, tupfen: 1 }), baumBueschel: 3, baumR: 0.04, baumPx: 1.2, baumZahl: 110, baumFarbe: '#cf8a3c' },
  elsbeere: { form: 'dolde', r: 0.64, n: 11, weit: 6.4, tief: 3.4, krone: 0.2, rahmen: 15.4, gruppe: 'dolden3', blatt: 'elsbeere', stielLang: 0.05, stielDick: 0.0058, strich: 0.06, haut: beeren({ grund: '#6e4220', hell: '#a8743e', punkte: 1, punktFarbe: '#e2cda4', rau: 0.5, glanz: 0.5 }), baumBueschel: 5, baumR: 0.03, baumPx: 1.15, baumZahl: 100, herbst: 0.6 },
  faulbaum: { form: 'kirsche', r: 0.46, lang: 0.95, rahmen: 9.4, gruppe: 'viele', blatt: 'faulbaum', stielLang: 0.06, stielDick: 0.0055, haut: beeren({ grund: '#17101c', hell: '#3c2030', jung: '#b81c28', jungAnteil: 0.4 }), baumBueschel: 2, baumR: 0.011, baumPx: 1.15, baumZahl: 130 },
  pfaffenhuetchen: { form: 'huetchen', r: 0.86, rahmen: 11.4, gruppe: 'sechs', blatt: 'spindel', stielLang: 0.16, stielDick: 0.0046, haut: beeren({ grund: '#c43c68', hell: '#ec8eaa', rau: 0.5, glanz: 0.6 }), zwei: beeren({ grund: '#e8740f', hell: '#ff9c34' }), baumBueschel: 2, baumR: 0.013, baumPx: 1.25, baumZahl: 170, herbst: 0.6 },
  'gemeiner-schneeball': { form: 'dolde', r: 0.52, n: 36, weit: 8.4, tief: 4, rahmen: 18, gruppe: 'dolden', blatt: 'schneeball', stielLang: 0.05, stielDick: 0.007, strich: 0.06, haut: beeren({ grund: '#b30b12', hell: '#f2402e', klar: 0.55 }), baumBueschel: 9, baumR: 0.014, baumPx: 1.2, baumZahl: 80, herbst: 0.5 },
  liguster: { form: 'dolde', r: 0.42, n: 24, weit: 4.6, tief: 3.6, rahmen: 13.4, gruppe: 'dolden3', blatt: 'liguster', stielLang: 0.05, stielDick: 0.0055, strich: 0.05, haut: beeren({ grund: '#120f18', hell: '#2e2838', glanz: 1.6 }), baumBueschel: 8, baumR: 0.011, baumPx: 1.15, baumZahl: 90, herbst: 0.1 },
  erbsenstrauch: { form: 'pflaume', r: 0.3, lang: 6, rahmen: 12.6, gruppe: 'viele', blatt: 'erbse', stielLang: 0.05, stielDick: 0.0045, haut: beeren({ grund: '#8c8a3a', hell: '#bfa65a', rau: 0.6, glanz: 0.45 }), baumR: 0.016, baumPx: 1.1, baumBueschel: 2, baumZahl: 110, herbst: 0.2 },
  'wein-venus': { form: 'traube', r: 0.95, n: 62, lang: 12.4, weit: 8, rahmen: 26, gruppe: 'trauben', blatt: 'wein', stielLang: 0.06, stielDick: 0.007, rinde: ['#8a6a4a', '#5f4632'], haut: beeren({ grund: '#241646', hell: '#5c2f6c', reif: 0.34 }), baumBueschel: 14, baumR: 0.02, baumPx: 1.2, baumZahl: 26, blattM: 0.09 },
  'wein-regent': { form: 'traube', r: 0.86, n: 64, lang: 12, weit: 7.2, rahmen: 25, gruppe: 'trauben', blatt: 'wein', stielLang: 0.06, stielDick: 0.007, rinde: ['#8a6a4a', '#5f4632'], haut: beeren({ grund: '#170f30', hell: '#40204e', reif: 0.22 }), baumBueschel: 14, baumR: 0.018, baumPx: 1.2, baumZahl: 28, blattM: 0.09 },
  'kiwibeere-maennlich': { form: 'bluete', r: 1.7, rahmen: 14, gruppe: 'blueten', blatt: 'kiwi', stielLang: 0.12, stielDick: 0.0055, stiel: ['#a3a552', '#96603a'], haut: beeren({ grund: '#2a1c24' }), zwei: { weich: 0.4, farbe(_, u, v) { setze(lin('#f6f3e6'), 0.6, 0.4); auf(lin('#c9d29a'), 0.6 * (1 - stufe(0.05, 0.4, v))); C.tr = C.tg = C.tb = 0.5; } }, baumBueschel: 2, baumR: 0.02, baumPx: 1.3, baumZahl: 70, baumFarbe: '#f4f0e0', blattM: 0.09, herbst: 0.05 },
  korbweide: { form: 'kugel', r: 0.2, rahmen: 14, blatt: 'weide', schmal: 0.12, haut: beeren({ grund: '#8a5a30' }), rinde: ['#a89a4a', '#7a6a34'], stamm: ['#9a9050', '#6b6238'], baumZahl: 0, herbst: 0.15, blattM: 0.07 },
  'kiwibeere-weiki': { form: 'pflaume', r: 1.28, lang: 1.3, rahmen: 14.4, gruppe: 'sechs', blatt: 'kiwi', stielLang: 0.12, stielDick: 0.0055, stiel: ['#a3a552', '#96603a'], haut: beeren({ grund: '#6b9632', hell: '#a2c252', glanz: 1, rau: 0.3, kelch: 0.03, spiel: 1 }), baumBueschel: 3, baumR: 0.02, baumPx: 1.3, baumZahl: 70, baumFarbe: '#a5c05a', blattM: 0.09 },
  maulbeere: { form: 'maulbeere', r: 0.62, lang: 1.95, rahmen: 8.6, gruppe: 'vier', blatt: 'maulbeere', stielLang: 0.07, stielDick: 0.006, baumZahl: 170, baumPx: 1.35, baumFarbe: '#5a1a40', herbst: 0.1, stiel: ['#9fae4e', '#86903c'], haut: beere },
};
const VON = {
  Malus: 'apfel-rebella',
  Pyrus: 'birne-williams',
  Cydonia: 'quitte',
  Mespilus: 'mispel',
  Morus: 'maulbeere',
};
const sorte = p => {
  if (SORTEN[p.id]) return SORTEN[p.id];
  const g =
    VON[(p.art || '').split(' ')[0]] ||
    (/avium|cerasus/.test(p.art)
      ? 'sauerkirsche-jade'
      : /persica/.test(p.art)
        ? 'pfirsich'
        : /armeniaca/.test(p.art)
          ? 'aprikose'
          : 'zwetsche-stanley');
  console.log(p.id + ': no line in SORTEN yet, drawn as ' + g);
  return mit(SORTEN[g], { baumFarbe: p.darstellung.frucht });
};

// ---------------- the young trees and the planting holes of today (shelf „Heute“): the garden's own geometry ----------------
// (garden/baum_jung.js; heights and seeds as garden/garten_heute.js sets them)
const HEUTE = {
  'heute-jung-red': { art: 'red', h: 1.9 },
  'heute-jung-berry': { art: 'berry', h: 1.5 },
  'heute-jung-apple': { art: 'apple', h: 2.0 },
  'heute-jung-yellow': { art: 'yellow', h: 1.7 },
  'heute-pflanzloecher': {},
};
async function heute(id) {
  const { BAUMJUNG } = await import(new URL('../../viz3/src/garden/baum_jung.js', import.meta.url)),
    E = HEUTE[id],
    N = new Netz(),
    w = wuerfel(saatVon(id)),
    // eye height, distance and the foot's place in the picture
    K = E.art
      ? { auge: 1.45, weit: 1.866 * H * (E.h / (0.8 * H)), mitteX: 200, fuss: 266 }
      : { auge: 1.6, weit: 3.5, mitteX: 194, fuss: 168 };
  K.f = 1.866 * H;
  K.hor = K.fuss - (K.f * K.auge) / K.weit;
  const setz = (g, m, x = 0, z = 0) => {
    const o = N.zahl,
      { position: P, normal: M, color: F } = g.attributes;
    for (let i = 0; i < P.count; i++)
      N.ecke(
        [P.getX(i) + x, P.getY(i) + 0.004, P.getZ(i) + z],
        [M.getX(i), M.getY(i), M.getZ(i)],
        F ? F.getX(i) : 1,
        F ? F.getY(i) : 1,
        F ? F.getZ(i) : 1
      );
    for (let i = 0; i < g.index.count; i += 3)
      N.drei(o + g.index.getX(i), o + g.index.getX(i + 1), o + g.index.getX(i + 2), m);
  };
  let frei = [[0, 0, 0.44]];
  if (E.art) {
    const T = BAUMJUNG.baum(E.art, E.h);
    setz(BAUMJUNG.erde(0.45, { saat: E.art.length }), 6);
    setz(T.holz, 2);
    setz(T.laub, 1);
    if (T.beeren) setz(T.beeren, 3);
  } else {
    // from the garden's west side, where the first hole lies in front
    setz(BAUMJUNG.erde(0.42, { loch: true, saat: 7 }), 6, -0.55, 0.12);
    setz(BAUMJUNG.erde(0.4, { loch: true, saat: 9 }), 6, 0.62, -0.1);
    setz(BAUMJUNG.haufen(0.22), 6, 0.05, 0.02);
    frei = [
      [-0.55, 0.12, 0.41],
      [0.62, -0.1, 0.39],
      [0.05, 0.02, 0.2],
    ];
  }
  wiese(N, w, Object.assign({ frei }, K));
  const beere = lin('#24161c'),
    kreis = 1.25,
    stoffe = Object.assign(wiesenstoffe(0, kreis), {
      1: {
        blatt: true,
        farbe(_, r, g, b, rueck) {
          setze([r, g, b], 0.5, rueck ? 0.25 : 0.55);
          C.tr = r * 0.75;
          C.tg = g * 0.7;
          C.tb = b * 0.4;
        },
      },
      2: rinde('#7a6857', '#54463a'),
      3: { weich: 0.1, farbe: () => setze(beere, 0.3, 1.2) },
      // dug earth: dark and light crumbs over the shades of the clods
      6: {
        farbe(_, r, g, b, __, x, y, z) {
          const k = 0.55 + 0.9 * wolke(x * 34, y * 34, z * 34, 2);
          setze([0.0685 * r * k, 0.0513 * g * k, 0.0369 * b * k], 1, 0);
        },
      },
    });
  return Object.assign(blick(K), { N, stoffe, kreis });
}

// ---------------- a card ----------------
const garten = (h, fein) =>
  schicht(
    h.N,
    Object.assign(h, {
      fein: fein ? 3 : 2,
      gross: fein ? 1500 : 900,
      klein: fein ? 340 : 220,
      himmel: fein ? 16 : 9,
      fern: 0,
    })
  );
// the layers over what lies behind them → bytes; the garden a touch out of focus where something stands before it
function lege(a, b, fern) {
  const g = new Float32Array(B * H * 3),
    t = new Float32Array(B * H * 3),
    G = b ? [0.18, 0.64, 0.18] : [0.04, 0.92, 0.04];
  for (let i = 0; i < B * H; i++)
    for (let c = 0; c < 3; c++) g[i * 3 + c] = a.rgb[i * 3 + c] + (1 - a.deck[i]) * fern[i * 3 + c];
  for (const [dx, dy, q, z] of [
    [1, 0, g, t],
    [0, 1, t, g],
  ])
    for (let y = 0; y < H; y++)
      for (let x = 0; x < B; x++)
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let e = -1; e <= 1; e++)
            s += G[e + 1] * q[(klemm(y + e * dy, 0, H - 1) * B + klemm(x + e * dx, 0, B - 1)) * 3 + c];
          z[(y * B + x) * 3 + c] = s;
        }
  const out = Buffer.alloc(B * H * 3);
  for (let i = 0; i < B * H; i++)
    for (let c = 0; c < 3; c++)
      out[i * 3 + c] = Math.round(255 * klemm(b ? b.rgb[i * 3 + c] + (1 - b.deck[i]) * g[i * 3 + c] : g[i * 3 + c]));
  return out;
}
function zeichne(p, fein) {
  const S = sorte(p),
    saat = saatVon(p.id),
    h = hinten(p, S, saat),
    a = garten(h, fein),
    v = vorn(S, saat),
    k = H / S.rahmen,
    b = schicht(v.N, {
      stoffe: v.stoffe,
      sicht: (x, y, z) => [x * k, (S.rahmen - y) * k, z],
      vor: 0.0022 * S.rahmen,
      weich: 0.0075 * S.rahmen,
      wiese: 1.25,
      fein: fein ? 3 : 2,
      gross: fein ? 1500 : 900,
      klein: fein ? 300 : 200,
      himmel: fein ? 24 : 12,
    });
  return lege(a, b, ferne(h.hor, saat));
}
const PY = `import sys, io
from PIL import Image
im = Image.frombytes('RGB', (${B}, ${H}), sys.stdin.buffer.read())
for q, s in ((90, 0), (86, 0), (82, 0), (82, 1), (78, 1), (78, 2), (75, 2), (72, 2), (69, 2), (66, 2), (62, 2), (58, 2), (54, 2)):
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, subsampling=s, optimize=True, progressive=True)
    if b.tell() <= ${MAX}: break
open(sys.argv[1], 'wb').write(b.getvalue()); print(q, s, b.tell())`;

// (imported by the unit test: only what is known, nothing is drawn)
export const OBSTKARTEN = { SORTEN, HEUTE: Object.keys(HEUTE) };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    nimm = (name, n) => (args.includes(name) ? args.splice(args.indexOf(name), n) : null),
    grob = !!nimm('--grob', 1),
    dir = (nimm('--nach', 2) || [])[1] || ZIEL,
    obst = JSON.parse(fs.readFileSync(PFLANZEN, 'utf8')).arten.filter(
      p => p.darstellung && (p.darstellung.typ === 'obstbaum' || SORTEN[p.id])
    ),
    alle = [...obst.map(p => p.id), ...Object.keys(HEUTE)],
    fremd = args.filter(a => !alle.includes(a));
  if (fremd.length)
    throw new Error('neither a fruit tree of the plant database nor a young tree of today: ' + fremd.join(', '));
  fs.mkdirSync(dir, { recursive: true });
  for (const id of args.length ? args : alle) {
    const t = process.cpuUsage(),
      p = obst.find(q => q.id === id);
    let bild;
    if (p) bild = zeichne(p, !grob);
    else {
      const h = await heute(id);
      bild = lege(garten(h, !grob), null, ferne(h.hor, saatVon(id)));
    }
    const wie = execFileSync('python3', ['-I', '-c', PY, path.join(dir, `${p ? 'pflanze-' : ''}${id}.jpg`)], {
      input: bild,
    })
      .toString()
      .trim();
    console.log(id, '– quality, subsampling, bytes:', wie, '–', ((process.cpuUsage(t).user / 1e6) | 0) + ' s');
  }
}
