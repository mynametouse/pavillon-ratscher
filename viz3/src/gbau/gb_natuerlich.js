// ===================== natur-ideen 1: straight ways and rectangles become gentle ones (GBNATUR, pure) =====================
// Falko, 22.12.2026: „Kieswege zum Beispiel, aber auch sonstige Wege, Zäune … alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch
// organische Strukturen … oder sich eben so auch in den Vorschlägen ansonsten organisch vorbereitet sein.“ Here is the geometry both the ideas
// (gbau/gb_ideen.js, gb_ideen_natur.js) and the button „Natürlicher machen“ (gg/gg_natuerlich.js) use:
//   GBNATUR.umfeld(site, dinge)      the ground: klar(x, y) metres to what must not be touched (houses, trunks, water, border, things)
//   GBNATUR.suche(E, von, nach, o)   the way somebody would walk: over free ground, along the trails of today, along ways already there
//   GBNATUR.kurs(E, roh, o)          a way in straight pieces → its gently swinging line { L, p }: L dense, p the few points it runs through
//   GBNATUR.gabel(E, von, roh, o)    the same for a side path: it leaves its main path in an angle like a branch, never square
//   GBNATUR.amWeg(E, k, s0, s1, …)   a bed that lies along a path, its back a calm bulge
//   GBNATUR.form(f, K, o)            the outline where f(x, y) > 0 (soft minima of distances: soft shapes that answer what lies beside them)
//   GBNATUR.niere(w, d, k, o)        a kidney in the place of a rectangle
//   GBNATUR.ding(art, L, o)          the one adapter: a free form as the thing(s) of the catalogue – the free type, or the old ones in its place
//   GBNATUR.netz(teile)              pieces of path → the net they make         GBNATUR.wege(items, …)   a draft's paths, natural
//   GBNATUR.entwurf(items, …)        a whole draft, natural: same things, same place, same planting
// Everything is deterministic (k: a seed) and works in whatever frame the points come in.
import { GBFORM } from './gb_form.js';
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBREGELN } from './gb_regeln.js';
export const GBNATUR = (() => {
  const F = GBFORM,
    { rnd } = F,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    r1 = v => Math.round(v * 10) / 10,
    RAD = Math.PI / 180,
    n360 = a => ((Math.round(a) % 360) + 360) % 360,
    kompass = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  // metres from a point to a line's piece, no objects made (called some million times)
  function segD(x, y, ax, ay, bx, by) {
    const dx = bx - ax,
      dy = by - ay,
      l2 = dx * dx + dy * dy,
      t = l2 ? clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0,
      ex = ax + dx * t - x,
      ey = ay + dy * t - y;
    return Math.sqrt(ex * ex + ey * ey);
  }
  function randD(P, x, y, offen) {
    let d = 1e18,
      a = offen ? P[0] : P[P.length - 1];
    for (let i = offen ? 1 : 0; i < P.length; i++) {
      const b = P[i],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        l2 = ux * ux + uy * uy;
      let t = l2 ? ((x - a[0]) * ux + (y - a[1]) * uy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = a[0] + ux * t - x,
        ey = a[1] + uy * t - y,
        e = ex * ex + ey * ey;
      if (e < d) d = e;
      a = b;
    }
    return Math.sqrt(d);
  }
  // metres outside an outline (inside negative)
  function aussen(P, x, y) {
    let d = 1e18,
      drin = false,
      a = P[P.length - 1];
    for (let i = 0; i < P.length; i++) {
      const b = P[i],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        l2 = ux * ux + uy * uy;
      let t = l2 ? ((x - a[0]) * ux + (y - a[1]) * uy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = a[0] + ux * t - x,
        ey = a[1] + uy * t - y,
        e = ex * ex + ey * ey;
      if (e < d) d = e;
      if (a[1] > y !== b[1] > y && x < (ux * (y - a[1])) / uy + a[0]) drin = !drin;
      a = b;
    }
    return drin ? -Math.sqrt(d) : Math.sqrt(d);
  }
  // … for many places of one outline: the same number; what lies farther outside than `bis` is only „more than bis“
  function aussenVon(P) {
    const R = F.randVon(P);
    return (x, y, bis = 1e6) =>
      R.drin(x, y, true)
        ? -Math.sqrt(R.quadrat(x, y))
        : bis <= 0
          ? 1e6
          : Math.sqrt(R.quadrat(x, y, bis * bis * 1.0001 + 1e-6));
  }
  function randVon(P, offen) {
    const R = F.randVon(P, offen);
    return (x, y, bis = 1e6) => (bis <= 0 ? 1e6 : Math.sqrt(R.quadrat(x, y, bis * bis * 1.0001 + 1e-6)));
  }
  // do two outlines come nearer than `luft` to each other (or lie in one another)?
  function nahe(A, B, luft) {
    const K = F.kasten(A),
      J = F.kasten(B);
    if (K[0] > J[1] + luft || K[1] < J[0] - luft || K[2] > J[3] + luft || K[3] < J[2] - luft) return false;
    for (const p of A)
      if (
        p[0] > J[0] - luft &&
        p[0] < J[1] + luft &&
        p[1] > J[2] - luft &&
        p[1] < J[3] + luft &&
        aussen(B, p[0], p[1]) < luft
      )
        return true;
    for (const p of B)
      if (
        p[0] > K[0] - luft &&
        p[0] < K[1] + luft &&
        p[1] > K[2] - luft &&
        p[1] < K[3] + luft &&
        aussen(A, p[0], p[1]) < luft
      )
        return true;
    // (long edges may cross without a corner inside)
    for (let i = 0; i < A.length; i++) {
      const a = A[i],
        b = A[(i + 1) % A.length];
      if (
        Math.max(a[0], b[0]) < J[0] ||
        Math.min(a[0], b[0]) > J[1] ||
        Math.max(a[1], b[1]) < J[2] ||
        Math.min(a[1], b[1]) > J[3]
      )
        continue;
      for (let j = 0; j < B.length; j++) {
        const c = B[j],
          d = B[(j + 1) % B.length],
          o1 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
          o2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
        if (o1 * o2 >= 0) continue;
        const o3 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]),
          o4 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]);
        if (o3 * o4 < 0) return true;
      }
    }
    return false;
  }
  // ---------------- the ground ----------------
  const Q = 0.25,
    WEITE = 5; // what lies further away does not matter
  const GRUND = new WeakMap();
  function stempel(G, d, t) {
    // t: an outline [[x, y] …] or a round thing { x, y, r }
    const rund = !Array.isArray(t),
      K = rund ? [t.x - t.r, t.x + t.r, t.y - t.r, t.y + t.r] : F.kasten(t),
      i0 = Math.max(0, Math.floor((K[0] - WEITE - G.x0) / Q)), // (a raster of a quarter metre)
      i1 = Math.min(G.nx - 1, Math.ceil((K[1] + WEITE - G.x0) / Q)),
      j0 = Math.max(0, Math.floor((K[2] - WEITE - G.y0) / Q)),
      j1 = Math.min(G.ny - 1, Math.ceil((K[3] + WEITE - G.y0) / Q));
    const fern = rund ? (x, y) => Math.hypot(x - t.x, y - t.y) - t.r : aussenVon(t);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = G.x0 + i * Q,
          y = G.y0 + j * Q,
          k = j * G.nx + i,
          e = fern(x, y, d[k]);
        if (e < d[k]) d[k] = e;
      }
  }
  const kiste = q => [
    [q[0], q[2]],
    [q[1], q[2]],
    [q[1], q[3]],
    [q[0], q[3]],
  ];
  // the plot itself: metres inside the border, to the brook, to the trails of today – on a raster of half metres (straight lines), once per border
  const FLUR = new WeakMap(),
    QF = 0.5;
  function flur(site) {
    const bd = site.boundary;
    let f = FLUR.get(bd);
    if (f && f.paths === site.paths) return f;
    const K = F.kasten(bd),
      x0 = Math.floor(K[0]) - 1,
      y0 = Math.floor(K[2]) - 1,
      nx = Math.ceil((K[1] + 1 - x0) / QF) + 2,
      ny = Math.ceil((K[3] + 1 - y0) / QF) + 2,
      n = nx * ny,
      g = new Float32Array(n),
      w = new Float32Array(n).fill(-9),
      pfad = new Float32Array(n).fill(9),
      line = (site.bach && site.bach.line) || null,
      bach =
        typeof site.brook === 'function'
          ? site.brook
          : line && line.length > 1
            ? (x, y) => randD(line, x, y, true)
            : () => 99,
      P = (site.paths || [])
        .map(p => p.pts || p)
        .filter(L => Array.isArray(L) && L.length > 1)
        .map(L => randVon(L, true)),
      rand = aussenVon(bd);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * QF,
          y = y0 + j * QF,
          k = j * nx + i;
        g[k] = -rand(x, y);
        if (g[k] < -1.5) continue;
        w[k] = bach(x, y);
        for (const d of P) pfad[k] = Math.min(pfad[k], d(x, y, pfad[k]));
      }
    f = { x0, y0, nx, ny, q: QF, g, w, pfad, bach, paths: site.paths, K };
    FLUR.set(bd, f);
    return f;
  }
  // what stands on the plot today and stays: read once per site (GPLAN.site() or GGIDEEN.site0(): boundary, buildings, reserve, trees, young,
  // things, orte, brook as function or bach.line, ditch, paths)
  function grund(site) {
    let G = GRUND.get(site);
    if (G) return G;
    const f = flur(site),
      nx = (f.nx - 1) * 2 + 1,
      ny = (f.ny - 1) * 2 + 1,
      n = nx * ny,
      d = new Float32Array(n).fill(WEITE + 1),
      ditch = site.ditch ?? (site.bach && site.bach.ditch) ?? 2.25;
    G = { site, bd: site.boundary, x0: f.x0, y0: f.y0, nx, ny, n, q: Q, d, f, bach: f.bach, ditch, K: f.K };
    for (const b of [...(site.buildings || []), ...(site.reserve || [])]) if (b.foot) stempel(G, d, b.foot);
    for (const t of site.trees || []) stempel(G, d, { x: t[0], y: t[1], r: 0.4 });
    for (const t of site.young || []) stempel(G, d, { x: t[0], y: t[1], r: Math.max(0.3, (t[2] || 0.5) - 0.2) });
    for (const q of site.things || []) stempel(G, d, kiste(q));
    for (const o of site.orte || []) if (o.k !== 'bachplatz') stempel(G, d, { x: o.x, y: o.y, r: o.r });
    GRUND.set(site, G);
    return G;
  }
  const lese = (G, A, x, y) => {
    let u = (x - G.x0) / G.q,
      v = (y - G.y0) / G.q;
    u = u < 0 ? 0 : u > G.nx - 1.001 ? G.nx - 1.001 : u;
    v = v < 0 ? 0 : v > G.ny - 1.001 ? G.ny - 1.001 : v;
    const i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      k = j * G.nx + i;
    return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + G.nx] * (1 - a) + A[k + G.nx + 1] * a) * b;
  };
  function umfeld(site, dinge = []) {
    const G = grund(site),
      d = Float32Array.from(G.d);
    for (const t of dinge) stempel(G, d, t);
    return {
      G,
      d,
      // metres to the nearest thing that must not be touched – the border counts as one that starts a quarter metre inside
      klar: (x, y) => Math.min(lese(G, d, x, y), lese(G.f, G.f.g, x, y) - 0.25, lese(G.f, G.f.w, x, y) - G.ditch - 0.3),
      innen: (x, y) => lese(G.f, G.f.g, x, y),
      pfad: (x, y) => lese(G.f, G.f.pfad, x, y),
      bach: (x, y) => lese(G.f, G.f.w, x, y),
      dazu: t => stempel(G, d, t),
    };
  }
  // ---------------- the way somebody would walk ----------------
  // from the point `nach` to the nearest of `von` (points or lines [[x, y] …]) → the way there [von … nach] or null. o: { b, pfad: how much the
  // trails of today are liked (0 … 1), kost(x, y): dearer ground, max: longest new way }
  const NACHBAR = [];
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const a = Math.abs(i),
        b = Math.abs(j);
      if ((a || b) && !(a === 2 && b !== 1) && !(b === 2 && a !== 1)) NACHBAR.push([i, j, Math.hypot(i, j)]);
    }
  const NI = Int32Array.from(NACHBAR, q => q[0]),
    NJ = Int32Array.from(NACHBAR, q => q[1]),
    NL = Float64Array.from(NACHBAR, q => q[2]);
  function suche(E, von, nach, o = {}) {
    const S = 0.5,
      G = E.G,
      nx = Math.ceil(((G.nx - 1) * Q) / S),
      ny = Math.ceil(((G.ny - 1) * Q) / S),
      n = nx * ny,
      need = (o.b || 1) / 2 + 0.1,
      ort = k => [G.x0 + ((k % nx) + 0.5) * S, G.y0 + (Math.floor(k / nx) + 0.5) * S],
      zelle = p => {
        const i = clamp(Math.floor((p[0] - G.x0) / S), 0, nx - 1),
          j = clamp(Math.floor((p[1] - G.y0) / S), 0, ny - 1);
        return j * nx + i;
      },
      kost = new Float32Array(n).fill(-1),
      preis = k => {
        if (kost[k] >= 0) return kost[k];
        const [x, y] = ort(k),
          c = E.klar(x, y);
        let w = 1e6;
        // (a narrow gap may be passed – the way gets as narrow as it asks – but it costs)
        if (c >= Math.min(need, 0.32)) {
          w = 1 + (c < need + 1 ? 1.1 * (need + 1 - c) : 0) + (c < need ? 4 + 14 * (need - c) : 0);
          if (E.innen(x, y) < 3) w += 0.5;
          if (o.kost) w += o.kost(x, y);
          if (o.pfad && E.pfad(x, y) < 0.6) w *= 1 - 0.6 * o.pfad;
        }
        return (kost[k] = w);
      },
      dist = new Float64Array(n).fill(1e12),
      vor = new Int32Array(n).fill(-1);
    // the places still to look at, the nearest on top (of two equally near the one with the smaller number): how far and where, in two flat arrays
    let H = new Float64Array(1024),
      C = new Int32Array(1024),
      hn = 0;
    const push = (d, k) => {
      if (hn === H.length) {
        const h = new Float64Array(2 * hn),
          c = new Int32Array(2 * hn);
        h.set(H);
        c.set(C);
        H = h;
        C = c;
      }
      let c = hn++;
      while (c > 0) {
        const p = (c - 1) >> 1;
        if (!(d < H[p] || (d === H[p] && k < C[p]))) break;
        H[c] = H[p];
        C[c] = C[p];
        c = p;
      }
      H[c] = d;
      C[c] = k;
    };
    const pop = () => {
      const d = H[--hn],
        k = C[hn];
      for (let c = 0; ;) {
        let m = 2 * c + 1;
        if (m >= hn) {
          H[c] = d;
          C[c] = k;
          return;
        }
        if (m + 1 < hn && (H[m + 1] < H[m] || (H[m + 1] === H[m] && C[m + 1] < C[m]))) m++;
        if (d < H[m] || (d === H[m] && k <= C[m])) {
          H[c] = d;
          C[c] = k;
          return;
        }
        H[c] = H[m];
        C[c] = C[m];
        c = m;
      }
    };
    // the goals: every cell a point or a line of `von` lies in; from a place in a tight corner the way starts at the nearest free ground
    const ziel = new Map();
    for (const v of von) {
      const L = Array.isArray(v[0]) ? v : [v];
      for (const p of L) {
        const k = zelle(p);
        if (!ziel.has(k)) ziel.set(k, p);
      }
    }
    const da = new Uint8Array(n); // … as a mark: every step asks for it
    for (const k of ziel.keys()) da[k] = 1;
    let start = zelle(nach);
    if (preis(start) > 1e5) {
      let best = null;
      for (let r = 1; r <= 5 && !best; r++)
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++) {
            const p = [nach[0] + i * S, nach[1] + j * S],
              k = zelle(p),
              w = weit(p, nach);
            if (preis(k) < 1e5 && (!best || w < best.w)) best = { k, w };
          }
      if (!best) return null;
      start = best.k;
    }
    dist[start] = 0;
    push(0, start);
    let ende = -1;
    // (half way over a wide step it is free too: the same places come up four times)
    const eng = Math.min(need, 0.32) - 0.05,
      mx = 2 * nx + 1,
      MITTE = new Uint8Array(mx * (2 * ny + 1)), // 1 free, 2 not
      frei = (i, j) => {
        const k = j * mx + i;
        return (MITTE[k] ||= E.klar(G.x0 + (i / 2) * S, G.y0 + (j / 2) * S) < eng ? 2 : 1) === 1;
      };
    while (hn) {
      const d0 = H[0],
        k = C[0];
      pop();
      if (d0 > dist[k] + 1e-9) continue;
      if (da[k]) {
        ende = k;
        break;
      }
      const i = k % nx,
        j = Math.floor(k / nx),
        p0 = preis(k);
      for (let q = 0; q < NI.length; q++) {
        const i2 = i + NI[q],
          j2 = j + NJ[q],
          l = NL[q];
        if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= ny) continue;
        const k2 = j2 * nx + i2,
          p1 = kost[k2] >= 0 ? kost[k2] : preis(k2),
          p2 = da[k2] ? Math.min(2, p1) : p1;
        if (p2 > 1e5) continue;
        const c = d0 + (l * S * (Math.min(p0, 9) + p2)) / 2;
        if (c < dist[k2] - 1e-9 && (l <= 1.5 || frei(i + i2 + 1, j + j2 + 1))) {
          dist[k2] = c;
          vor[k2] = k;
          push(c, k2);
        }
      }
    }
    if (ende < 0) return null;
    const L = [];
    for (let k = ende; k >= 0; k = vor[k]) L.push(ort(k));
    // the true points at both ends
    L[0] = ziel.get(ende).slice(0, 2);
    if (weit(L[L.length - 1], nach) > 0.05) L.push([nach[0], nach[1]]);
    if (o.max && F.laenge(L) > o.max) return null;
    return L;
  }
  // ---------------- a line made gentle ----------------
  function gleich(L, q) {
    const G = F.laenge(L),
      n = Math.max(2, Math.round(G / q)),
      out = [];
    let i = 0,
      s0 = 0;
    for (let j = 0; j <= n; j++) {
      const s = (G * j) / n;
      while (i < L.length - 2 && s0 + weit(L[i], L[i + 1]) < s) s0 += weit(L[i], L[++i]);
      const d = weit(L[i], L[i + 1]) || 1,
        t = clamp((s - s0) / d, 0, 1);
      out.push([L[i][0] + (L[i + 1][0] - L[i][0]) * t, L[i][1] + (L[i + 1][1] - L[i][1]) * t]);
    }
    return out;
  }
  // soft: each point between its neighbours, pushed off what it comes too close to; never nearer than `need` (or than it was)
  function weich(L0, klar, need, wunsch, mal, fest = 1) {
    let L = L0.map(p => [p[0], p[1]]);
    const n = L.length;
    for (let m = 0; m < mal; m++) {
      const Z = L.map((p, i) => {
        if (i < fest || i > n - 1 - fest) return p;
        const a = L[i - 1],
          b = L[i + 1];
        let z = [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25],
          c = klar(z[0], z[1]);
        if (c < wunsch) {
          const e = 0.2,
            gx = klar(z[0] + e, z[1]) - klar(z[0] - e, z[1]),
            gy = klar(z[0], z[1] + e) - klar(z[0], z[1] - e),
            gl = Math.hypot(gx, gy);
          if (gl > 0.02) {
            const st = Math.min(0.12, (wunsch - c) * 0.35);
            z = [z[0] + (gx / gl) * st, z[1] + (gy / gl) * st];
            c = klar(z[0], z[1]);
          }
        }
        return c >= need || c >= klar(p[0], p[1]) ? z : p;
      });
      L = Z;
    }
    return L;
  }
  const normale = (L, i, w = 3) => {
    const a = L[Math.max(0, i - w)],
      b = L[Math.min(L.length - 1, i + w)],
      d = weit(a, b) || 1;
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; // to the left of the way
  };
  // the points I of a line L and, in every piece between two of them, the one the smooth line through them leaves most (more than tol)
  function mehrPunkte(L, I, zu, tol) {
    const n = L.length,
      K = F.kurve(
        I.map(i => L[i]),
        zu,
        0.25
      ),
      out = [];
    // where on the curve each point lies, so that every piece is compared with its own stretch
    const lage = I.map(i => {
      let b = 0,
        bd = 1e9;
      for (let j = 0; j < K.length; j++) {
        const d = (K[j][0] - L[i][0]) ** 2 + (K[j][1] - L[i][1]) ** 2;
        if (d < bd) {
          bd = d;
          b = j;
        }
      }
      return b;
    });
    for (let q = 0; q < I.length; q++) {
      out.push(I[q]);
      if (!zu && q === I.length - 1) break;
      const a = I[q],
        b = q + 1 < I.length ? I[q + 1] : I[0] + n,
        ka = lage[q],
        kb = q + 1 < I.length ? lage[q + 1] : K.length,
        T = K.slice(ka, kb + 1);
      if (zu && q + 1 === I.length) T.push(K[lage[0]]);
      if (T.length < 2) continue;
      let bd = tol,
        bi = -1;
      for (let i = a + 1; i < b; i++) {
        const d = randD(T, L[i % n][0], L[i % n][1], true);
        if (d > bd) {
          bd = d;
          bi = i;
        }
      }
      if (bi >= 0) out.push(bi % n);
    }
    return zu ? out.sort((a, b) => a - b) : out;
  }
  // few points whose smooth line runs along L (each where the line leaves it most)
  function wenige(L, tol = 0.09, max = 40) {
    let I = [0, L.length - 1];
    for (let m = 0; m < 12 && I.length < max; m++) {
      const J = mehrPunkte(L, I, false, tol);
      if (J.length === I.length) break;
      I = J;
    }
    return I.map(i => [Math.round(L[i][0] * 100) / 100, Math.round(L[i][1] * 100) / 100]);
  }
  // how far the line may swing to one side at every point, as a share of A (0 … 1)
  function schwinge(L0, klar, need, o) {
    const L = gleich(L0, 0.4),
      n = L.length,
      G = F.laenge(L),
      weitA = o.weit ?? 0.7,
      welle = o.welle || 8,
      k = o.k || 0;
    if (G < 3.5 || weitA <= 0.03) return L;
    const m = Math.max(1, Math.round(G / welle)),
      z = [0];
    for (let j = 1; j < m; j++) z.push((G * (j + (rnd(j, k + 11) - 0.5) * 0.36)) / m);
    z.push(G);
    // a stretch that bends by itself already needs no wave of ours
    const s = i => (G * i) / (n - 1),
      bogen = (a, b) => {
        const ia = Math.round((a / G) * (n - 1)),
          ib = Math.round((b / G) * (n - 1));
        let d = 0;
        for (let i = ia; i <= ib; i++) {
          const t = segD(L[i][0], L[i][1], L[ia][0], L[ia][1], L[ib][0], L[ib][1]);
          if (t > d) d = t;
        }
        return d;
      };
    let bester = null;
    for (const v0 of rnd(4, k) < 0.5 ? [-1, 1] : [1, -1]) {
      const off = new Float64Array(n);
      let wert = 0;
      for (let j = 0; j < m; j++) {
        const a = z[j],
          b = z[j + 1],
          A =
            Math.min(weitA, (b - a) * 0.13) *
            (0.75 + 0.5 * rnd(j, k + 5)) *
            clamp(1 - bogen(a, b) / (weitA * 1.6), 0, 1),
          v = v0 * (j % 2 ? -1 : 1);
        if (A < 0.08) continue;
        let gut = 0;
        for (const f of [1, 0.8, 0.6, 0.4, 0.22, -0.35, -0.6, 0]) {
          let ok = true;
          for (let i = 1; i < n - 1 && ok; i++) {
            const t = (s(i) - a) / (b - a);
            if (t <= 0 || t >= 1) continue;
            const N = normale(L, i),
              h = v * f * A * Math.sin(Math.PI * t),
              c = klar(L[i][0] + N[0] * h, L[i][1] + N[1] * h);
            if (c < need && c < klar(L[i][0], L[i][1]) - 0.02) ok = false;
          }
          if (ok) {
            gut = f;
            break;
          }
        }
        wert += Math.abs(gut) * A * (b - a) - (gut < 0 ? 0.3 : 0);
        for (let i = 1; i < n - 1; i++) {
          const t = (s(i) - a) / (b - a);
          if (t > 0 && t < 1) off[i] = v * gut * A * Math.sin(Math.PI * t);
        }
      }
      if (!bester || wert > bester.wert + 0.05) bester = { wert, off };
    }
    return L.map((p, i) => {
      const N = normale(L, i);
      return [p[0] + N[0] * bester.off[i], p[1] + N[1] * bester.off[i]];
    });
  }
  // a way in straight pieces → its line. o: { b, weit: how far it swings (m), welle: metres from bend to bend, k, ruhe: how much of its own
  // corners is smoothed away (rounds of 0.4 m), ende: [x, y] the direction it arrives in (a door), knapp: need less room }
  function kurs(E, roh, o = {}) {
    const b = o.b || 1.2,
      need = b / 2 + (o.luft ?? 0.12),
      klar = o.klar || E.klar;
    if (roh.length < 2) return null;
    let R = roh.map(p => [p[0], p[1]]);
    if (o.ende && F.laenge(R) > 2.4) {
      // the last metre goes straight up to the door
      const z = R[R.length - 1],
        v = [z[0] - o.ende[0] * 1.1, z[1] - o.ende[1] * 1.1];
      if (klar(v[0], v[1]) > 0.25) {
        while (R.length > 2 && weit(R[R.length - 2], z) < 1.7) R.splice(R.length - 2, 1);
        R.splice(R.length - 1, 0, v);
      }
    }
    let L = gleich(R, 0.4);
    const fest = o.ende ? 2 : 1;
    L = weich(L, klar, need, need + 0.55, o.ruhe ?? 34, fest);
    L = schwinge(L, klar, need, o);
    L = weich(gleich(L, 0.4), klar, need, need + 0.25, 7, fest);
    if (fest > 1 && L.length > 5) {
      // a short way that has to turn sharply before the door takes the turn in a bow
      const n = L.length,
        a = Math.atan2(L[n - 3][1] - L[n - 5][1], L[n - 3][0] - L[n - 5][0]),
        z = Math.atan2(L[n - 1][1] - L[n - 2][1], L[n - 1][0] - L[n - 2][0]);
      if (Math.abs(Math.atan2(Math.sin(z - a), Math.cos(z - a))) > 0.7)
        L = weich(L, (x, y) => Math.max(klar(x, y), 0.2), 0.2, 0.2, 6, 1);
    }
    const p = wenige(L);
    return { p, L: F.kurve(p, false, 0.25), b };
  }
  // the point of a line at s metres, and the metres at which it comes nearest to a point
  function bei(L, s) {
    let t = 0;
    for (let i = 0; i + 1 < L.length; i++) {
      const d = weit(L[i], L[i + 1]);
      if (t + d >= s || i + 2 === L.length) {
        const f = d ? clamp((s - t) / d, 0, 1) : 0;
        return {
          p: [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f],
          v: [(L[i + 1][0] - L[i][0]) / (d || 1), (L[i + 1][1] - L[i][1]) / (d || 1)],
          i,
        };
      }
      t += d;
    }
    return { p: L[0], v: [1, 0], i: 0 };
  }
  function lot(L, q) {
    let best = { d: 1e9, s: 0 },
      t = 0;
    for (let i = 0; i + 1 < L.length; i++) {
      const f = F.fuss(q, L[i], L[i + 1]),
        d = weit(L[i], L[i + 1]);
      if (f.d < best.d) best = { d: f.d, s: t + d * f.t, p: f.p };
      t += d;
    }
    return best;
  }
  // a side path: it leaves the line V.L (from V.s0 on, if given) before the point it would turn off square, in an angle of 30 to 50°
  function gabel(E, V, roh, o = {}) {
    const b = o.b || 0.9,
      need = b / 2 + 0.1,
      R = gleich(roh, 0.4),
      GL = F.laenge(V.L),
      weitab = Math.min(3, Math.max(1.6, F.laenge(roh) * 0.45));
    let ia = R.findIndex(p => randD(V.L, p[0], p[1], true) >= weitab);
    if (ia < 0) ia = R.length - 1;
    const A = R[ia],
      f = lot(V.L, A),
      T = bei(V.L, f.s).v,
      w = R[Math.min(R.length - 1, ia + 5)],
      v = [w[0] - R[Math.max(0, ia - 3)][0], w[1] - R[Math.max(0, ia - 3)][1]],
      vl = Math.hypot(v[0], v[1]) || 1,
      vor = (v[0] * T[0] + v[1] * T[1]) / vl,
      // it goes back rather than on: it leaves the other way
      rich = vor < -0.35 ? -1 : 1;
    let S = null;
    for (const t of [1.05, 0.85, 0.65, 0.45, 0.25, 0, -0.3]) {
      const s = f.s - rich * t * f.d;
      if (s < 0.6 || s > GL - 0.6) continue;
      const q = bei(V.L, s).p,
        n = Math.ceil(weit(q, A) / 0.3);
      let ok = true;
      for (let j = 1; j < n && ok; j++) {
        const x = q[0] + ((A[0] - q[0]) * j) / n,
          y = q[1] + ((A[1] - q[1]) * j) / n;
        if (E.klar(x, y) < need) ok = false;
      }
      if (ok) {
        S = q;
        break;
      }
    }
    const start = S || bei(V.L, clamp(lot(V.L, R[0]).s, 0, GL)).p,
      K = kurs(E, S ? [start, ...R.slice(ia)] : [start, ...R.slice(1)], Object.assign({ ruhe: 16 }, o, { b }));
    if (!K) return null;
    // it begins just inside the main path's edge
    const tief = V.b / 2 - 0.1 - b * 0.3;
    let i0 = 0;
    while (i0 < K.L.length - 3 && randD(V.L, K.L[i0][0], K.L[i0][1], true) < tief) i0++;
    if (i0 > 0) {
      const L = K.L.slice(i0);
      K.p = wenige(L);
      K.L = F.kurve(K.p, false, 0.25);
    }
    return Object.assign(K, { von: V, s: f.s });
  }
  // how wide a way may be so that it touches nothing
  function platz(E, L, von = 0.9) {
    let m = 9,
      s = 0;
    const G = F.laenge(L);
    for (let i = 0; i < L.length; i++) {
      if (i) s += weit(L[i - 1], L[i]);
      if (s > von && s < G - von) m = Math.min(m, E.klar(L[i][0], L[i][1]));
    }
    return m;
  }
  // ---------------- soft shapes ----------------
  // the soft minimum of two distances: two edges meet in a bow of about k metres
  const smin = (a, b, k) => {
    const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
    return b + (a - b) * h - k * h * (1 - h);
  };
  const smax = (a, b, k) => -smin(-a, -b, k);
  // metres inside a rounded rectangle w × d at (x, y), its width along the compass direction az
  const eirund = (x0, y0, w, d, az, e = 2.6) => {
    const c = Math.sin(az * RAD),
      s = Math.cos(az * RAD),
      a = w / 2,
      b = d / 2,
      m = Math.min(a, b);
    return (x, y) => {
      const u = (x - x0) * c + (y - y0) * s,
        v = -(x - x0) * s + (y - y0) * c,
        r = Math.pow(Math.pow(Math.abs(u) / a, e) + Math.pow(Math.abs(v) / b, e), 1 / e);
      return (1 - r) * m * (r > 1 ? 1.4 : 1);
    };
  };
  // the outline(s) where f > 0 inside the box K: marching squares, then few points. o: { q raster, min m², alle: every piece, tol }
  function form(f, K, o = {}) {
    const q = o.q || 0.3,
      nx = Math.max(2, Math.ceil((K[1] - K[0]) / q) + 1),
      ny = Math.max(2, Math.ceil((K[3] - K[2]) / q) + 1),
      A = new Float64Array(nx * ny),
      X = i => K[0] + i * q,
      Y = j => K[2] + j * q;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        A[j * nx + i] = i === 0 || j === 0 || i === nx - 1 || j === ny - 1 ? -1 : f(X(i), Y(j));
    // the pieces of the line in every square, joined end to end (inside on the left)
    const naechst = new Map(),
      pkt = new Map(),
      kante = (i, j, i2, j2) => {
        const a = A[j * nx + i],
          b = A[j2 * nx + i2],
          t = clamp(a / (a - b), 0.02, 0.98),
          key = Math.min(j * nx + i, j2 * nx + i2) * 2 + (i === i2 ? 1 : 0);
        if (!pkt.has(key)) pkt.set(key, [X(i) + (X(i2) - X(i)) * t, Y(j) + (Y(j2) - Y(j)) * t]);
        return key;
      };
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        const c = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ],
          v = c.map(([a, b]) => A[b * nx + a] > 0),
          n = v.filter(Boolean).length;
        if (!n || n === 4) continue;
        const ein = [],
          aus = [];
        for (let e = 0; e < 4; e++) {
          const a = c[e],
            b = c[(e + 1) % 4];
          if (v[e] && !v[(e + 1) % 4]) aus.push(kante(a[0], a[1], b[0], b[1]));
          else if (!v[e] && v[(e + 1) % 4]) ein.push(kante(a[0], a[1], b[0], b[1]));
        }
        if (aus.length === 1) naechst.set(aus[0], ein[0]);
        else {
          // a saddle: the middle says which corners belong together
          const m = f(X(i) + q / 2, Y(j) + q / 2) > 0,
            z = v[0] ? (m ? [1, 0] : [0, 1]) : m ? [0, 1] : [1, 0];
          naechst.set(aus[0], ein[z[0]]);
          naechst.set(aus[1], ein[z[1]]);
        }
      }
    const S = [];
    while (naechst.size) {
      const a = naechst.keys().next().value,
        P = [];
      let k = a;
      while (naechst.has(k)) {
        P.push(pkt.get(k));
        const n = naechst.get(k);
        naechst.delete(k);
        k = n;
      }
      if (P.length > 5) S.push(P);
    }
    let R = S.map(P => {
      let s = 0;
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        s += a[0] * b[1] - b[0] * a[1];
      }
      return { P, A: s / 2 };
    })
      .filter(e => Math.abs(e.A) >= (o.min || 0.5))
      .sort((a, b) => Math.abs(b.A) - Math.abs(a.A));
    // (a hole runs the other way round: it is none of the outlines)
    const vz = R.length ? Math.sign(R[0].A) : 1;
    R = R.filter(e => Math.sign(e.A) === vz);
    const fertig = R.slice(0, o.alle ? 99 : 1).map(e => glatt(e.P, o.tol || 0.12, o.weich ?? 6, o.darf));
    return o.alle ? fertig : fertig[0] || null;
  }
  // a traced outline → few points of a calm line. mal: how often it is smoothed first; darf(x, y): metres of room there (it does not go below 0)
  function glatt(P, tol, mal = 3, darf = null) {
    let R = P;
    for (let m = 0; m < mal; m++)
      R = R.map((p, i) => {
        const a = R[(i + R.length - 1) % R.length],
          b = R[(i + 1) % R.length];
        const z = [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25];
        if (!darf) return z;
        const d = darf(z[0], z[1]);
        return d >= -0.03 || d >= darf(p[0], p[1]) ? z : p;
      });
    const n = R.length;
    let I = [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4)].filter((v, i, a) => a.indexOf(v) === i);
    for (let m = 0; m < 12 && I.length < 56; m++) {
      const J = mehrPunkte(R, I, true, tol);
      if (J.length === I.length) break;
      I = J;
    }
    return I.map(i => [Math.round(R[i][0] * 100) / 100, Math.round(R[i][1] * 100) / 100]);
  }
  // a kidney w × d round the origin (its own frame): the bay on its +y side. o: { bucht 0 … 0.5, wellig }
  function niere(w, d, k = 0, o = {}) {
    const bucht = o.bucht ?? 0.3,
      n = clamp(Math.round((w + d) * 0.9), 9, 16),
      p = [],
      ab = (0.5 + (rnd(2, k) - 0.5) * 0.22) * Math.PI; // where the bay lies
    for (let i = 0; i < n; i++) {
      const a = ((i + (rnd(i, k) - 0.5) * 0.2) / n) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a),
        da = Math.atan2(Math.sin(a - ab), Math.cos(a - ab)),
        r =
          Math.pow(Math.pow(Math.abs(c), 2.2) + Math.pow(Math.abs(s), 2.2), -1 / 2.2) *
          (1 - bucht * Math.exp(-((da / 0.55) ** 2))) *
          (1 - (o.wellig ?? 0.07) * 1.6 * rnd(i, k + 5));
      p.push([(c * r * w) / 2, (s * r * d) / 2]);
    }
    const K = F.kasten(F.kurve(p, true, 0.2)),
      fx = w / (K[1] - K[0]),
      fy = d / (K[3] - K[2]);
    return p.map(q => [
      Math.round((q[0] - (K[0] + K[1]) / 2) * fx * 100) / 100,
      Math.round((q[1] - (K[2] + K[3]) / 2) * fy * 100) / 100,
    ]);
  }
  // a bed along the way k from s0 to s1 (metres), on its left (seite 1) or right (−1), as deep as `tief` in its middle; its front keeps `fuge`
  // from the path's edge, its back is a calm bulge that stays off everything (E). → points on the site or null
  function amWeg(E, k, s0, s1, seite, tief, o = {}) {
    const G = F.laenge(k.L),
      a = Math.max(0.3, s0),
      b = Math.min(G - 0.3, s1),
      luft = o.luft ?? 0.45,
      n = Math.max(4, Math.round((b - a) / 0.8)),
      T = [],
      B = [];
    if (b - a < 2) return null;
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n,
        v0 = (k.b / 2) * (k.muend ? trichter(s) : 1) + (o.fuge ?? 0.12),
        c = bei(k.L, s),
        h1 = bei(k.L, Math.max(0, s - 0.6)).p,
        h2 = bei(k.L, Math.min(G, s + 0.6)).p,
        d = weit(h1, h2) || 1,
        N = [(-(h2[1] - h1[1]) / d) * seite, ((h2[0] - h1[0]) / d) * seite],
        soll =
          tief *
          Math.pow(Math.sin(Math.PI * clamp((i + 0.35) / (n + 0.7), 0, 1)), 0.62) *
          (o.profil ? o.profil(i / n) : 1);
      let t = 0;
      for (let q = 0.2; q <= soll + 1e-6; q += 0.1) {
        const x = c.p[0] + N[0] * (v0 + q),
          y = c.p[1] + N[1] * (v0 + q);
        if ((o.klar || E.klar)(x, y) < luft) break;
        t = q;
      }
      T.push(t);
      B.push({ p: c.p, N, v0 });
    }
    // the depth changes slowly
    for (let m = 0; m < 3; m++)
      for (let i = 1; i < n; i++) T[i] = Math.min(T[i], (T[i - 1] + T[i] + T[i + 1]) / 3 + 0.12);
    // the longest stretch that is deep enough
    let best = [0, -1];
    for (let i = 0, j = 0; i <= n; i++) {
      if (T[i] < (o.minT ?? 0.55)) j = i + 1;
      else if (i - j > best[1] - best[0]) best = [j, i];
    }
    const [i0, i1] = best;
    if (i1 - i0 < 3) return null;
    const vorn = [],
      hint = [];
    for (let i = i0; i <= i1; i++) {
      const e = i === i0 || i === i1 ? 0.12 : 0;
      const v0 = B[i].v0;
      vorn.push([B[i].p[0] + B[i].N[0] * (v0 + e), B[i].p[1] + B[i].N[1] * (v0 + e)]);
      const t = i === i0 || i === i1 ? Math.min(T[i], tief * 0.5) * 0.75 : T[i];
      hint.push([B[i].p[0] + B[i].N[0] * (v0 + t), B[i].p[1] + B[i].N[1] * (v0 + t)]);
    }
    const P = F.kurve([...vorn, ...hint.reverse()], true, 0.2);
    if (F.kreuzt(P)) return null;
    return glatt(P, 0.07);
  }

  // ---------------- the one adapter: a free form → things of the catalogue ----------------
  // art: 'weg' | 'hecke' | 'zaun' | 'mauer' (lines) and 'beet' | 'wiese' | 'rasen' | 'platz' | 'teich' | 'huegel' (areas); L: its points on the site; o: the
  // choices of the free type (belag, rand, pflanzung, wiese, hoch, decke, zaun, h) and b, the width of a line. → [{ typ, x, y, az, o }]. As long as the
  // catalogue does not know the free type, the old ones stand in for it: a line as a chain of short straight pieces along the curve, an area as a
  // rectangle in its place (a mound has no old type: nothing).
  const LINIE = new Set(['weg', 'hecke', 'zaun', 'mauer']),
    alsob = new Set(); // (tests: free types taken as if they were there)
  const hat = typ => alsob.has(typ) || !!GBKAT.typ(typ);
  // is there a free form for this kind? (A place can also be a very short, very wide way.)
  const da = art => hat(art + '-frei') || (art === 'platz' && hat('weg-frei'));
  // does the free type know this choice already (o.pflanzung 'gemuese' …)? One it does not know would silently become its usual one
  const kennt = (art, k, v) => {
    const T = GBKAT.typ(art + '-frei'),
      w = T && (T.wahl || []).find(e => e.k === k);
    return alsob.has(art + '-frei') || (!!w && w.opt.some(e => e.id === v));
  };
  // what must be known for a form to be made: a hedge of wild shrubs, a bed of vegetables, a kind of fence
  const MUSS = { hecke: 'hecke', beet: 'pflanzung', zaun: 'zaun' };
  const kann = (art, o) => {
    const k = MUSS[art];
    if (!da(art)) return false;
    return !k || o[k] == null || kennt(art, k, o[k]) || (art === 'beet' && o.pflanzung !== 'gemuese');
  };
  const ALT_BELAG = {
    kies: 'kies',
    splitt: 'kies',
    mulch: 'mulchweg',
    platten: 'platten',
    holz: 'platten',
    bohlen: 'platten',
    tritt: 'trittsteine',
  };
  const ALT_BEET = { gemuese: 'gemuese' };
  const grenze = (typ, k, v) => {
    const l = (GBKAT.typ(typ).lim || {})[k] || [0, 99];
    return clamp(v, l[0], l[1]);
  };
  // the long axis of an outline: compass degrees and its size along and across
  function achse(P) {
    const m = F.mitte(P);
    let xx = 0,
      yy = 0,
      xy = 0;
    for (const q of P) {
      const a = q[0] - m[0],
        b = q[1] - m[1];
      xx += a * a;
      yy += b * b;
      xy += a * b;
    }
    const w = 0.5 * Math.atan2(2 * xy, xx - yy), // from east, counter-clockwise
      az = n360(90 - w / RAD) % 180,
      c = Math.sin(az * RAD),
      s = Math.cos(az * RAD);
    let u0 = 1e9,
      u1 = -1e9,
      v0 = 1e9,
      v1 = -1e9;
    for (const q of P) {
      const u = q[0] * c + q[1] * s,
        v = -q[0] * s + q[1] * c;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const u = (u0 + u1) / 2,
      v = (v0 + v1) / 2;
    return { az, w: u1 - u0, d: v1 - v0, x: u * c - v * s, y: u * s + v * c };
  }
  function kette(L, typ, b, lang, o) {
    const K = gleich(L, 0.25),
      G = F.laenge(K),
      min = grenze(typ, 'w', 0),
      n = Math.max(1, Math.round(G / Math.max(lang, min))),
      out = [];
    for (let i = 0; i < n; i++) {
      const p = bei(K, (G * i) / n).p,
        q = bei(K, (G * (i + 1)) / n).p,
        w = weit(p, q);
      out.push({
        typ,
        x: r1((p[0] + q[0]) / 2),
        y: r1((p[1] + q[1]) / 2),
        az: n360(kompass(p, q)) % 180,
        o: Object.assign({ w: grenze(typ, 'w', r1(w + 0.1)), d: grenze(typ, 'd', r1(b)) }, o),
      });
    }
    return out;
  }
  function ding(art, L, o = {}) {
    const linie = LINIE.has(art),
      typ = art + '-frei',
      b = o.b,
      wahl = Object.assign({}, o);
    delete wahl.b;
    for (const k of Object.keys(wahl)) if (wahl[k] === undefined) delete wahl[k];
    if (art === 'weg' && wahl.muend && !kennt('weg', 'muend', wahl.muend)) delete wahl.muend;
    // a planting the beds do not know yet: the one that comes nearest
    if (art === 'beet' && o.pflanzung && !kennt('beet', 'pflanzung', o.pflanzung) && o.pflanzung !== 'gemuese')
      wahl.pflanzung = { schatten: 'praerie', steingarten: 'praerie' }[o.pflanzung] || 'stauden';
    if (art === 'platz' && !hat('platz-frei') && hat('weg-frei')) {
      // a round place as long as there is none of its own: a way as wide as the place and as short, its ends round
      const A = achse(F.kurve(L, true, 0.3)),
        l = Math.max(0.3, A.w / 2 - A.d * 0.3),
        u = [Math.sin(A.az * RAD), Math.cos(A.az * RAD)],
        e = F.legen(
          [
            [A.x - u[0] * l, A.y - u[1] * l],
            [A.x + u[1] * 0.05 * A.d, A.y - u[0] * 0.05 * A.d],
            [A.x + u[0] * l, A.y + u[1] * l],
          ],
          { b: r1(A.d), az: A.az || 90 }
        ),
        belag = { holz: 'bohlen' }[o.belag] || o.belag || 'kies';
      return e ? [{ typ: 'weg-frei', x: e.x, y: e.y, az: e.az, o: Object.assign({}, wahl, { belag }, e.o) }] : [];
    }
    if (kann(art, o)) {
      const az = linie ? n360(kompass(L[0], L[L.length - 1])) || 90 : 90,
        e = F.legen(L, linie ? { b, az } : { zu: true, az });
      return e ? [{ typ, x: e.x, y: e.y, az: e.az, o: Object.assign({}, wahl, e.o) }] : [];
    }
    const h = o.h ? { h: o.h } : {};
    if (linie) {
      const K = F.kurve(L, false, 0.25);
      if (art === 'hecke') return kette(K, o.hecke === 'wild' ? 'wildhecke' : 'hecke', b, 3.4, h);
      if (art === 'zaun') return kette(K, GBKAT.typ(o.zaun) ? o.zaun : 'zaun', 0.3, 2.6, h);
      if (art === 'mauer') return kette(K, 'trockenmauer', 0.5, 2, h);
      const t = ALT_BELAG[o.belag || 'kies'];
      return t ? kette(K, t, b, t === 'trittsteine' ? 3.1 : 2.3, {}) : [];
    }
    const t =
      art === 'beet'
        ? ALT_BEET[o.pflanzung] || 'stauden'
        : art === 'platz'
          ? ALT_BELAG[o.belag || 'kies']
          : art === 'huegel' || art === 'rasen'
            ? null // (a mound has no old type; the ground of the garden is lawn anyway)
            : art;
    if (!t) return [];
    const A = achse(F.kurve(L, true, 0.3)),
      f = art === 'teich' ? 1 : 0.86;
    return [
      {
        typ: t,
        x: r1(A.x),
        y: r1(A.y),
        az: A.az,
        o: { w: grenze(t, 'w', r1(A.w * f)), d: grenze(t, 'd', r1(A.d * f)) },
      },
    ];
  }
  // where a side path runs into its main path it widens like a funnel (gbau/gb_weg.js does the same): how many times its width, s metres along
  const trichter = s => 1 + (s < 1.6 ? 0.8 * (1 - s / 1.6) ** 2 : 0);
  // the outline of a free form given by its points on the site
  const umriss = (art, L, b, muend) =>
    LINIE.has(art)
      ? F.band(F.kurve(L, false, 0.5), b || 1, { kappe: 0.5, weite: muend ? trichter : undefined }).P
      : F.kurve(L, true, 0.5);
  // metres from a way's edge (inside negative), its funnel counted
  function wegRand(k, x, y) {
    let d = randD(k.L, x, y, true) - k.b / 2;
    if (k.muend && d < 1 && Math.hypot(x - k.L[0][0], y - k.L[0][1]) < 2.4)
      d -= (k.b / 2) * (trichter(lot(k.L, [x, y]).s) - 1);
    return d;
  }

  // ================================================ „Natürlicher machen“ ================================================
  // A plan of straight pieces (Falko has six of them, they come from the style gardens of 19.–21.12.) → the same garden, natural. What stands
  // stays where it is; what lies gets a gentle outline in the same place, of the same size, with the same planting:
  //   ways      rows of narrow pieces with slabs at the corners → one swinging net: a main path from the gate, side paths that leave it like branches
  //   areas     meadows and lawns flow round what is there (neighbours of one kind grow together), beds, places and ponds become round
  //   lines     hedges and fences whose pieces stand end to end become one calm line
  //   arches    what stood over a path stands over it again
  const WEGTYP = { kies: 'kies', mulchweg: 'mulch', platten: 'platten' },
    ZAEUNE = new Set([
      'zaun',
      'lattenzaun',
      'jaegerzaun',
      'koppelzaun',
      'weidenzaun',
      'maschendraht',
      'stabmatte',
      'sichtschutz',
    ]);
  const mass = it => {
    const o = GBKAT.opts(it.typ, it.o || {}) || { w: 1, d: 1 };
    return { w: o.w, d: o.d, l: Math.max(o.w, o.d), k: Math.min(o.w, o.d), h: o.h, o };
  };
  // is this thing a piece of a path: narrow and long, or a slab of a metre?
  function istWeg(it) {
    if (!WEGTYP[it.typ] || (it.o && it.o.f)) return false;
    const m = mass(it);
    return m.k <= 1.65 && (m.l >= 1.7 * m.k || m.l <= 1.3);
  }
  // the outline of a thing on the site (areas and what stands alike)
  function fuss(it) {
    if (it.o && it.o.f) return F.welt(it, umriss2(it.o.f));
    const B = GBBAU.build(it.typ, it.o || {});
    return B ? GBREGELN.corners(it, GBREGELN.wallRect(B)) : [];
  }
  const umriss2 = f => F.umriss(f, { q: 0.5 });
  // pieces of path → the net they make: { K: [[x, y]], E: [[a, b]] } knots and stretches; pieces that touch are joined at their nearest points
  function netz(teile) {
    const S = teile.map(it => {
      const m = mass(it),
        az = (m.w >= m.d ? it.az : it.az + 90) * RAD,
        u = [Math.sin(az), Math.cos(az)],
        l = m.l <= 1.3 ? 0 : m.l / 2;
      return {
        it,
        a: [it.x - u[0] * l, it.y - u[1] * l],
        b: [it.x + u[0] * l, it.y + u[1] * l],
        l: 2 * l,
        P: GBREGELN.corners(it, [-m.w / 2, m.w / 2, -m.d / 2, m.d / 2]),
        T: [],
      };
    });
    const K = [],
      E = [],
      knoten = p => {
        let i = K.findIndex(q => weit(q, p) < 0.12);
        if (i < 0) i = K.push([p[0], p[1]]) - 1;
        return i;
      },
      kante = (a, b) => {
        if (a !== b && !E.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) E.push([a, b]);
      },
      an = (s, t) => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
    for (const s of S) s.T.push(0, 1);
    const Z = [];
    for (let i = 0; i < S.length; i++)
      for (let j = i + 1; j < S.length; j++) {
        const A = S[i],
          B = S[j];
        if (weit([A.it.x, A.it.y], [B.it.x, B.it.y]) > (A.l + B.l) / 2 + 2.2 || !nahe(A.P, B.P, 0.25)) continue;
        // the nearest points of the two middle lines (ends against the other line, or where they cross)
        let best = null;
        const nimm = (ta, tb) => {
          const d = weit(an(A, ta), an(B, tb));
          if (!best || d < best.d - 1e-6) best = { d, ta, tb };
        };
        for (const t of [0, 1]) {
          const f = F.fuss(an(A, t), B.a, B.b),
            g = F.fuss(an(B, t), A.a, A.b);
          nimm(t, B.l ? f.t : 0);
          nimm(A.l ? g.t : 0, t);
        }
        const r = [A.b[0] - A.a[0], A.b[1] - A.a[1]],
          q = [B.b[0] - B.a[0], B.b[1] - B.a[1]],
          n = r[0] * q[1] - r[1] * q[0];
        if (Math.abs(n) > 1e-6) {
          const t = ((B.a[0] - A.a[0]) * q[1] - (B.a[1] - A.a[1]) * q[0]) / n,
            u = ((B.a[0] - A.a[0]) * r[1] - (B.a[1] - A.a[1]) * r[0]) / n;
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) best = { d: 0, ta: t, tb: u };
        }
        A.T.push(best.ta);
        B.T.push(best.tb);
        Z.push([an(A, best.ta), an(B, best.tb)]);
      }
    for (const s of S) {
      const T = [...new Set(s.T.map(t => Math.round(t * 1000) / 1000))]
        .sort((a, b) => a - b)
        .map(t => knoten(an(s, t)));
      for (let i = 0; i + 1 < T.length; i++) kante(T[i], T[i + 1]);
    }
    for (const [p, q] of Z) kante(knoten(p), knoten(q));
    // what lies within a corner's slab is one knot (its middle where there is one)
    const mitten = S.filter(s => !s.l).map(s => s.a);
    for (let gef = true; gef;) {
      gef = false;
      for (let e = 0; e < E.length; e++) {
        const [a, b] = E[e];
        if (weit(K[a], K[b]) > 0.64) continue;
        const da = mitten.some(m => weit(m, K[a]) < 0.05),
          db = mitten.some(m => weit(m, K[b]) < 0.05);
        if (da && db) continue;
        if (!da && !db) K[a] = [(K[a][0] + K[b][0]) / 2, (K[a][1] + K[b][1]) / 2];
        const [x, y] = db ? [b, a] : [a, b]; // y goes into x
        const alt = E.splice(0, E.length);
        for (const [p, q] of alt) kante(p === y ? x : p, q === y ? x : q);
        gef = true;
        break;
      }
    }
    // a run that took a corner with it sticks out half a metre: no way of its own
    for (let m = 0; m < 3; m++) {
      const grad = K.map((_, i) => E.filter(e => e.includes(i)).length);
      const weg = E.findIndex(e => {
        const x = grad[e[0]] === 1 ? e[0] : grad[e[1]] === 1 ? e[1] : -1;
        return x >= 0 && weit(K[e[0]], K[e[1]]) < 0.72 && grad[e[0]] + grad[e[1]] > 3;
      });
      if (weg < 0) break;
      E.splice(weg, 1);
      m--;
    }
    // two nets a step apart belong together (a path that ends just before the garden's cross of paths)
    for (;;) {
      const teil = K.map((_, i) => i),
        wurzel = i => (teil[i] === i ? i : (teil[i] = wurzel(teil[i])));
      for (const [a, b] of E) teil[wurzel(a)] = wurzel(b);
      const da_ = K.map((_, i) => E.some(e => e.includes(i)));
      let best = null;
      for (let i = 0; i < K.length; i++)
        for (let j = i + 1; j < K.length; j++) {
          if (!da_[i] || !da_[j] || wurzel(i) === wurzel(j)) continue;
          const d = weit(K[i], K[j]);
          if (d < 2.2 && (!best || d < best.d)) best = { d, i, j };
        }
      if (!best) break;
      E.push([best.i, best.j]);
    }
    return { K, E };
  }
  // the pieces that hang together with this one
  function zusammen(teile, it) {
    const P = teile.map(q => {
        const m = mass(q);
        return GBREGELN.corners(q, [-m.w / 2, m.w / 2, -m.d / 2, m.d / 2]);
      }),
      i0 = teile.indexOf(it),
      S = new Set(i0 < 0 ? [] : [i0]);
    for (const i of S) P.forEach((q, j) => void (!S.has(j) && nahe(P[i], q, 0.25) && S.add(j)));
    return [...S].map(i => teile[i]);
  }
  // the net as ways: the main one from the gate (the knot nearest to `tor`) to `ziel` or to the furthest end, then the longest that is left, each
  // from where it leaves → [{ P, haupt, von: index, zu: joins at its end, too }]
  function kurse(Nz, tor, ziel) {
    const { K, E } = Nz,
      nb = K.map(() => []);
    for (const [a, b] of E) {
      nb[a].push(b);
      nb[b].push(a);
    }
    const teil = new Array(K.length).fill(-1),
      out = [];
    let nr = 0;
    // (the net at the gate comes first)
    const reihe = K.map((_, i) => i);
    if (tor) reihe.sort((a, b) => weit(K[a], tor) - weit(K[b], tor) || a - b);
    for (const s of reihe) {
      if (teil[s] >= 0 || !nb[s].length) continue;
      const todo = [s],
        M = [];
      teil[s] = nr;
      while (todo.length) {
        const a = todo.pop();
        M.push(a);
        for (const b of nb[a])
          if (teil[b] < 0) {
            teil[b] = nr;
            todo.push(b);
          }
      }
      nr++;
      const naechster = p => M.reduce((x, y) => (weit(K[y], p) < weit(K[x], p) ? y : x)),
        lauf = w => {
          const d = new Map([[w, 0]]),
            v = new Map(),
            Q = [w];
          while (Q.length) {
            Q.sort((a, b) => d.get(b) - d.get(a));
            const a = Q.pop();
            for (const b of nb[a]) {
              const e = d.get(a) + weit(K[a], K[b]);
              if (!d.has(b) || e < d.get(b) - 1e-9) {
                d.set(b, e);
                v.set(b, a);
                if (!Q.includes(b)) Q.push(b);
              }
            }
          }
          return { d, v };
        },
        fern = D => M.reduce((x, y) => (D.d.get(y) > D.d.get(x) ? y : x));
      // without a gate: from one end to the end furthest from it
      let w = tor ? naechster(tor) : fern(lauf(M[0]));
      if (tor && weit(K[w], tor) > 6) w = fern(lauf(w));
      const D = lauf(w);
      let z = ziel ? naechster(ziel) : -1;
      if (z < 0 || weit(K[z], ziel) > 5 || z === w) z = fern(D);
      const benutzt = new Set(),
        weg = (e, bis) => {
          const L = [e];
          while (L[L.length - 1] !== bis && !(L.length > 1 && benutzt.has(L[L.length - 1]))) {
            const v = D.v.get(L[L.length - 1]);
            if (v == null) break;
            L.push(v);
          }
          return L.reverse();
        },
        merke = (L, o) => {
          for (const i of L) benutzt.add(i);
          out.push(Object.assign({ P: L.map(i => K[i]), I: L, teil: nr }, o));
        };
      merke(weg(z, w), { haupt: true });
      for (;;) {
        let best = null;
        for (const e of M) {
          if (benutzt.has(e)) continue;
          const L = weg(e, w),
            l = F.laenge(L.map(i => K[i]));
          if (!best || l > best.l + 1e-9) best = { L, l };
        }
        if (!best) break;
        // where it would turn off sharply at a crossing it is two ways: one that goes on, one that branches off
        let von = 0;
        for (let i = 1; i + 1 < best.L.length; i++) {
          const [a, b, c] = [K[best.L[i - 1]], K[best.L[i]], K[best.L[i + 1]]],
            d = weit(a, b) * weit(b, c) || 1;
          if (nb[best.L[i]].length < 3 || ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / d > 0.5)
            continue;
          merke(best.L.slice(von, i + 1), {});
          von = i;
        }
        merke(best.L.slice(von), {});
      }
      // what closes a ring
      const baum = new Set();
      for (const k of out)
        for (let i = 0; i + 1 < k.I.length; i++)
          baum.add(Math.min(k.I[i], k.I[i + 1]) + ':' + Math.max(k.I[i], k.I[i + 1]));
      for (const a of M)
        for (const b of nb[a])
          if (a < b && !baum.has(a + ':' + b)) out.push({ P: [K[a], K[b]], I: [a, b], teil: nr, zu: true });
    }
    return out;
  }
  // „ruhig – verspielt“ (0 … 1) → how much is smoothed, how far and how often a way swings
  const spielraum = s => ({ ruhe: 60 + 40 * s, weit: 0.25 + 1.15 * s, welle: 11 - 3.5 * s, wellig: 0.05 + 0.09 * s });
  // ---- the ways of a plan, natural. items: [{ typ, x, y, az, o, id? }]; o: { site, tor, ziel, tueren: [{ x, y, ax, ay }], pflanzen: [{ x, y, tree }],
  // spiel: 0 … 1, k } → { weg: [items that go], dazu: [new ones], kurse } or null when there are none ----
  function wege(items, o) {
    let teile = items.filter(istWeg);
    if (o.nur) teile = zusammen(teile, o.nur);
    if (!teile.length) return null;
    const sp = spielraum(o.spiel ?? 0.5),
      k0 = o.k || 1,
      rest = items.filter(it => !teile.includes(it)),
      hart = [],
      plaetze = [];
    for (const it of rest) {
      const T = GBKAT.typ(it.typ);
      if (!T || it.typ === 'rosenbogen' || it.typ === 'gartentor') continue;
      const P = fuss(it);
      if (P.length < 3) continue;
      if (T.fl) {
        if (it.typ === 'wiese' || it.typ === 'rasen' || /^(wiese|rasen)-frei$/.test(it.typ)) continue;
        if (WEGTYP[it.typ] || it.typ === 'platz-frei') {
          plaetze.push(P);
          continue;
        }
      }
      hart.push(P);
    }
    const E = umfeld(o.site, [...hart, ...(o.pflanzen || []).map(p => ({ x: p.x, y: p.y, r: p.tree ? 0.4 : 0.25 }))]),
      Nz = netz(teile),
      C = kurse(Nz, o.tor, o.ziel),
      // a way is made of what most of it was made of (the slabs at the corners do not count)
      stoff = P => {
        const S = {};
        for (const it of teile) {
          const m = mass(it);
          if (m.l > 1.3 && randD(P, it.x, it.y, true) < 0.3) S[WEGTYP[it.typ]] = (S[WEGTYP[it.typ]] || 0) + m.l;
        }
        return Object.keys(S).sort((a, b) => S[b] - S[a])[0] || null;
      },
      breit = P => {
        const B = teile.filter(it => mass(it).l > 1.3 && randD(P, it.x, it.y, true) < 0.3).map(it => mass(it).k);
        return B.length ? B.reduce((a, b) => a + b, 0) / B.length : 1;
      },
      out = [];
    C.forEach((c, i) => {
      // the main path begins at the gate itself
      if (c.haupt && o.tor && weit(c.P[0], o.tor) < 4.5 && weit(c.P[0], o.tor) > 0.4) c.P = [o.tor.slice(0, 2), ...c.P];
      const l = F.laenge(c.P),
        b0 = breit(c.P);
      if (l < 0.7) return;
      // where it ends: a door gets the last steps straight up to it
      const e = c.P[c.P.length - 1],
        // (not a door whose step lies in the next house: the glass house stands a metre from the wash house)
        t = c.zu ? null : (o.tueren || []).find(q => weit([q.ax, q.ay], e) < 1.9 && E.klar(q.ax, q.ay) >= 0.2);
      let P = c.P.map(p => [p[0], p[1]]),
        ende = null;
      if (t) {
        const v = [t.x - t.ax, t.y - t.ay],
          d = Math.hypot(v[0], v[1]) || 1;
        ende = [v[0] / d, v[1] / d];
        // (up to the wall: an open shed's door lies behind its front)
        let q = 0;
        while (q > -0.8 && E.klar(t.ax + ende[0] * q, t.ay + ende[1] * q) < 0.2) q -= 0.1;
        while (q < d && E.klar(t.ax + ende[0] * (q + 0.1), t.ay + ende[1] * (q + 0.1)) >= 0.2) q += 0.1;
        P[P.length - 1] = [t.ax + ende[0] * q, t.ay + ende[1] * q];
      } else {
        const h = plaetze.find(q => F.drin(q, e[0], e[1]) || randD(q, e[0], e[1]) < 1.1);
        if (h && !F.drin(h, e[0], e[1])) {
          // up to the place's edge and a little over it
          const m = F.mitte(h),
            d = weit(m, e) || 1;
          P.push([
            e[0] + ((m[0] - e[0]) / d) * (randD(h, e[0], e[1]) + 0.35),
            e[1] + ((m[1] - e[1]) / d) * (randD(h, e[0], e[1]) + 0.35),
          ]);
        }
      }
      // (a straight piece two metres wide may reach under a roof: the way ends before the wall)
      if (!ende) {
        const Q = gleich(P, 0.25);
        let n = Q.length;
        while (n > 3 && E.klar(Q[n - 1][0], Q[n - 1][1]) < 0.3) n--;
        if (n < Q.length) P = Q.slice(0, n);
      }
      const wo = { k: k0 * 31 + i * 7, welle: sp.welle, ende };
      let K = null;
      if (c.haupt) {
        const b = r1(clamp(b0 * 1.3, 1.1, 1.6));
        K = kurs(E, P, Object.assign({ b, weit: sp.weit, ruhe: Math.round(sp.ruhe) }, wo));
      } else {
        // it leaves the way it touches, the one drawn before
        const b = r1(clamp(b0 * 0.9, 0.7, 1.1));
        let V = null;
        for (const v of out) {
          const d = randD(v.L, P[0][0], P[0][1], true);
          if (v.teil === c.teil && (!V || d < V.d)) V = { d, v };
        }
        if (!V) return;
        K = gabel(
          E,
          V.v,
          P,
          Object.assign(
            { b, weit: Math.min(sp.weit * 0.6, l * 0.07), ruhe: Math.round(sp.ruhe * (l > 9 ? 0.6 : 0.3)) },
            wo
          )
        );
        if (K && c.zu) K.zu = true;
      }
      if (!K || F.laenge(K.L) < 0.6) return;
      const m = platz(E, K.L, 1.3);
      K.b = r1(clamp(Math.min(K.b, 2 * (m - 0.03)), 0.6, 1.6));
      K.haupt = !!c.haupt;
      K.teil = c.teil;
      K.muend = !c.haupt;
      K.belag = stoff(c.P) || (K.von && K.von.belag) || (out[0] && out[0].belag) || WEGTYP[teile[0].typ];
      out.push(K);
    });
    const dazu = out.flatMap(K =>
      ding('weg', K.p, {
        b: K.b,
        belag: K.belag,
        rand: K.belag === 'platten' ? 'weich' : o.rand || 'weich',
        muend: K.muend ? 'anfang' : undefined,
      })
    );
    return { weg: teile, dazu, kurse: out, E };
  }

  // ---- what lies, natural: the areas and lines of a plan round the ways W.kurse (as wege() gives them) ----
  const FLART = {
    wiese: 'wiese',
    rasen: 'rasen',
    stauden: 'beet',
    gemuese: 'beet',
    kies: 'platz',
    platten: 'platz',
    teich: 'teich',
    'teich-rund': 'teich',
    'teich-lang': 'teich',
  };
  const wahlFuer = it => {
    const t = it.typ;
    return t === 'stauden'
      ? { pflanzung: 'stauden', rand: 'weich' }
      : t === 'gemuese'
        ? { pflanzung: 'gemuese', rand: 'holz' }
        : t === 'kies' || t === 'platten'
          ? { belag: t, rand: 'weich' }
          : t === 'wiese'
            ? { wiese: 'bunt' }
            : {};
  };
  // what a plan's own years and states are kept with (gb_projekte.js)
  const mitnehmen = it => {
    const o = {};
    for (const k of ['jahr', 'stand']) if (it.o && it.o[k] != null) o[k] = it.o[k];
    return o;
  };
  function flaechen(items, o, W) {
    const sp = spielraum(o.spiel ?? 0.5),
      k0 = o.k || 1,
      da_ = it => FLART[it.typ] && !istWeg(it) && gerade(it),
      L = items.filter(da_),
      raus = [],
      dazu = [],
      steht = [],
      kurse = W ? W.kurse.map(k => ({ L: gleich(k.L, 0.5), h: k.b / 2 })) : [];
    if (!L.length) return { raus, dazu };
    for (const it of items) {
      const T = GBKAT.typ(it.typ);
      if (!T || istWeg(it) || L.includes(it) || it.typ === 'rosenbogen') continue;
      if (o.zeilenAus && o.zeilenAus.includes(it)) continue;
      const P = fuss(it);
      if (P.length > 2) steht.push({ it, P, fl: !!T.fl });
    }
    const wege = (x, y) => {
        let d = 9;
        for (const k of kurse) {
          const e = randD(k.L, x, y, true) - k.h;
          if (e < d) d = e;
        }
        return d;
      },
      G = grund(o.site),
      innen = (x, y) => lese(G.f, G.f.g, x, y),
      haeuser = [...(o.site.buildings || []), ...(o.site.reserve || [])].map(b => b.foot),
      // what is laid already: outlines the next ones keep off (the hedges and fences as they will run come first)
      liegt = (o.zeilen || []).map(it => fuss(it)),
      frei = (x, y, luft) => {
        let d = innen(x, y) - 0.15;
        for (const P of haeuser) d = Math.min(d, aussen(P, x, y) - 0.1);
        for (const P of liegt) d = Math.min(d, aussen(P, x, y) - luft);
        return d;
      },
      kasten = (it, auf) => {
        const m = mass(it),
          r = Math.hypot(m.w, m.d) / 2 + auf;
        return [it.x - r, it.x + r, it.y - r, it.y + r];
      },
      lege = (it, art, P, wahl) => {
        const N2 = ding(art, P, Object.assign(wahl || wahlFuer(it), mitnehmen(it)));
        dazu.push(...N2);
        liegt.push(umriss(art, P));
      };
    // ponds, places, beds one by one: round in their place, off the ways
    const rang = { teich: 0, platz: 1, beet: 2 };
    const einzeln = L.filter(it => rang[FLART[it.typ]] !== undefined).sort(
      (a, b) => rang[FLART[a.typ]] - rang[FLART[b.typ]] || a.y - b.y || a.x - b.x
    );
    einzeln.forEach((it, i) => {
      const art = FLART[it.typ],
        m = mass(it);
      let P = null;
      if (art === 'teich') {
        const p =
          it.typ === 'teich-lang'
            ? null
            : niere(m.w, m.d, k0 + i * 3, {
                bucht: it.typ === 'teich-rund' ? 0.1 : 0.16 + 0.14 * (o.spiel ?? 0.5),
                wellig: sp.wellig,
              });
        if (p) P = p.map(q => F.welt(it, [q])[0]);
        else {
          // a long pond bends once and is wider where the bend is
          const n = 7,
            A = m.d * 0.32 * (rnd(3, k0) < 0.5 ? -1 : 1),
            L1 = [],
            L2 = [];
          for (let j = 0; j <= n; j++) {
            const t = j / n,
              x = (t - 0.5) * m.w,
              y = A * Math.sin(Math.PI * 2 * t) * 0.8,
              h = (m.d / 2) * (0.35 + 0.65 * Math.sin(Math.PI * (0.08 + 0.84 * t))) * (0.8 + 0.25 * rnd(j, k0));
            L1.push([x, y - h * 0.85]);
            L2.unshift([x, y + h * 0.85]);
          }
          P = F.welt(it, [...L1, ...L2]);
        }
      } else {
        // a place under a roof on posts must reach round the posts
        const drauf = steht.filter(q => !q.fl && F.drin(fuss(it), q.it.x, q.it.y)),
          // a bed keeps off the hedge (or the shed) beside it, which gets its own gentle line
          neben =
            art === 'beet'
              ? steht.filter(
                  q => !q.fl && !drauf.includes(q) && weit([q.it.x, q.it.y], [it.x, it.y]) < 9 + (m.w + m.d) / 2
                )
              : [],
          gross = art === 'platz' ? 1.1 : 1.04,
          e = it.typ === 'gemuese' ? 4.5 : art === 'platz' ? 2.5 : 2.8;
        for (const f of [1, 1.08, 1.17]) {
          const g = eirund(it.x, it.y, m.w * gross * f, m.d * gross * f, it.az, e),
            w = (x, y) => {
              let d = g(x, y);
              if (d <= -0.6) return d;
              if (art === 'beet') {
                d += sp.wellig * 1.6 * Math.min(1, m.k / 2) * Math.sin(x * 1.7 + y * 1.1 + k0) - 0.02;
                d = smin(d, wege(x, y) - 0.1, 0.35);
                for (const q of neben) d = Math.min(d, aussen(q.P, x, y) - 0.14);
              }
              return Math.min(d, frei(x, y, 0.1));
            };
          P = form(w, kasten(it, 1), { q: 0.2, min: 0.6, tol: 0.05, weich: 2 });
          if (!drauf.length || !P) break;
          const U = F.kurve(P, true, 0.3);
          if (drauf.every(q => q.P.every(p => F.abstand(U, p[0], p[1]) > 0.05))) break;
        }
      }
      if (!P) return;
      raus.push(it);
      lege(it, art, P);
    });
    // meadows and lawns: neighbours of one kind grow together; they flow round everything, a mown edge along the ways
    for (const typ of ['rasen', 'wiese']) {
      const M = L.filter(it => it.typ === typ);
      if (!M.length) continue;
      const E = M.map(it => {
          const m = mass(it);
          return { it, g: eirund(it.x, it.y, m.w * 1.08 + 0.2, m.d * 1.08 + 0.2, it.az, 3), K: kasten(it, 2.5) };
        }),
        saum = typ === 'wiese' ? 0.4 : 0.1,
        // the trees of a plan may stand in a meadow, everything else that stands gets a little room
        hin = steht
          .filter(q => q.it.typ !== 'insektenhotel')
          .map(q => ({ P: q.P, K: F.kasten(q.P), l: q.fl ? 0.25 : 0.35 })),
        f = (x, y) => {
          let d = -9;
          for (const e of E)
            if (x > e.K[0] && x < e.K[1] && y > e.K[2] && y < e.K[3]) d = d < -8 ? e.g(x, y) : smax(d, e.g(x, y), 1.1);
          if (d <= -0.5) return d;
          d += sp.wellig * 2.4 * (Math.sin(x * 0.8 + k0) + Math.sin(y * 0.7 - k0));
          d = smin(d, wege(x, y) - saum, 0.6);
          if (d <= -0.5) return d;
          for (const q of hin)
            if (x > q.K[0] - 1 && x < q.K[1] + 1 && y > q.K[2] - 1 && y < q.K[3] + 1)
              d = Math.min(d, aussen(q.P, x, y) - q.l);
          return Math.min(d, frei(x, y, 0.25));
        },
        K = [
          Math.min(...E.map(e => e.K[0])),
          Math.max(...E.map(e => e.K[1])),
          Math.min(...E.map(e => e.K[2])),
          Math.max(...E.map(e => e.K[3])),
        ],
        S = form(f, K, { q: 0.35, min: 2.5, tol: 0.1, weich: 5, alle: true, darf: f });
      if (!S.length) continue;
      raus.push(...M);
      for (const P of S) {
        const U = F.kurve(P, true, 0.4),
          m = F.mitte(U),
          nah = M.reduce((a, b) => (weit([b.x, b.y], m) < weit([a.x, a.y], m) ? b : a));
        lege(nah, typ, P);
      }
    }
    return { raus, dazu };
  }
  // hedges and fences whose pieces stand end to end → one calm line
  const HECKEN = { hecke: 'schnitt', wildhecke: 'wild' };
  // is this a straight thing that could be a gentle one (and does the catalogue know the free form of it)?
  const gerade = it =>
    !(it.o && it.o.f) &&
    (istWeg(it)
      ? da('weg')
      : FLART[it.typ]
        ? kann(FLART[it.typ], it.typ === 'gemuese' ? { pflanzung: 'gemuese' } : {})
        : HECKEN[it.typ]
          ? kann('hecke', { hecke: HECKEN[it.typ] })
          : ZAEUNE.has(it.typ) && kann('zaun', { zaun: it.typ }));
  function linien(items, o) {
    const raus = [],
      dazu = [],
      sp = spielraum(o.spiel ?? 0.5),
      art = it => (HECKEN[it.typ] ? 'hecke' : ZAEUNE.has(it.typ) ? 'zaun' : null),
      L = items.filter(it => art(it) && gerade(it)),
      G = grund(o.site),
      innen = (x, y) => lese(G.f, G.f.g, x, y);
    const S = L.map(it => {
        const m = mass(it),
          u = [Math.sin(it.az * RAD), Math.cos(it.az * RAD)];
        return {
          it,
          m,
          e: [
            [it.x - (u[0] * m.w) / 2, it.y - (u[1] * m.w) / 2],
            [it.x + (u[0] * m.w) / 2, it.y + (u[1] * m.w) / 2],
          ],
        };
      }),
      frei = new Set(S.map((_, i) => i)),
      passt = (a, b) => a.it.typ === b.it.typ && Math.abs(a.m.h - b.m.h) < 0.06;
    while (frei.size) {
      const i0 = o.nur ? S.findIndex(q => q.it === o.nur) : frei.values().next().value;
      if (i0 < 0 || !frei.has(i0)) break;
      frei.delete(i0);
      let P = S[i0].e.slice(),
        T = [S[i0]];
      for (const vorn of [false, true]) {
        for (;;) {
          const z = vorn ? P[0] : P[P.length - 1];
          let best = null;
          for (const j of frei) {
            if (!passt(S[j], S[i0])) continue;
            for (const k of [0, 1]) {
              const d = weit(S[j].e[k], z);
              // (pieces along the border leave a hand's breadth or two between them; round a corner they meet at half their depth)
              if (d < 0.75 && (!best || d < best.d)) best = { j, k, d };
            }
          }
          if (!best) break;
          frei.delete(best.j);
          const e = best.k ? [S[best.j].e[1], S[best.j].e[0]] : S[best.j].e;
          T.push(S[best.j]);
          if (vorn) P = [e[1], ...P];
          else P = [...P, e[1]];
        }
      }
      const l = F.laenge(P),
        b = T.reduce((s, q) => s + q.m.d, 0) / T.length,
        a = art(S[i0].it);
      // a calm line: its corners rounded, a slight swing – a boundary hedge never comes nearer to the border than it stood
      const roh = gleich(P, 0.4),
        d0 = Math.min(...roh.map(p => innen(p[0], p[1]))),
        K = weich(roh, (x, y) => innen(x, y), d0, d0, Math.round(sp.ruhe * 0.4)),
        A = Math.min(sp.weit * 0.45, l * 0.03) * (a === 'zaun' ? 0.7 : 1),
        n = K.length,
        Z = K.map((p, i) => {
          const N = normale(K, i),
            t = i / (n - 1),
            h =
              A *
              Math.sin(Math.PI * Math.max(1, Math.round(l / 6)) * t + rnd(1, (o.k || 1) + dazu.length) * 0.6) *
              Math.sin(Math.PI * t) ** 0.5,
            z = [p[0] + N[0] * h, p[1] + N[1] * h];
          return innen(z[0], z[1]) >= d0 - 0.01 ? z : p;
        }),
        Q2 = wenige(Z, 0.05),
        wahl =
          a === 'hecke'
            ? { b: Math.round(b * 10) / 10, h: S[i0].m.h, hecke: HECKEN[S[i0].it.typ] }
            : { b: 0.3, h: S[i0].m.h, zaun: S[i0].it.typ };
      if (l < 1) continue;
      raus.push(...T.map(q => q.it));
      dazu.push(...ding(a, Q2, Object.assign(wahl, mitnehmen(S[i0].it))));
    }
    return { raus, dazu };
  }
  // ---- a whole plan (or one thing of it: o.nur, an item) → { weg: [items that go], dazu: [new], kurse, n: { wege, flaechen, linien, boegen } } ----
  function entwurf(items, o) {
    const nur = o.nur || null,
      wegTeil = nur && istWeg(nur),
      raus = [],
      dazu = [],
      n = { wege: 0, flaechen: 0, linien: 0, boegen: 0 };
    let W = null,
      stand = items;
    if (!nur || wegTeil) {
      W = wege(items, o);
      if (W) {
        raus.push(...W.weg);
        dazu.push(...W.dazu);
        n.wege = W.kurse.length;
      }
    }
    const ueber = (F1, I) => {
      const R = F1(I, o, W);
      raus.push(...R.raus);
      dazu.push(...R.dazu);
      return R.dazu.length;
    };
    if (!wegTeil) {
      // hedges and fences first: the beds beside them follow their new line
      n.linien = ueber(linien, items);
      const o2 = Object.assign({}, o, { zeilen: dazu.slice(-n.linien || dazu.length), zeilenAus: raus.slice() });
      if (!n.linien) o2.zeilen = [];
      n.flaechen = ueber(
        (q, p, w) => flaechen(nur ? [...items.filter(it => it !== nur && !FLART[it.typ]), nur] : q, o2, w),
        nur ? [nur] : items
      );
    }
    // an arch (or a gate) that stood over a path stands over it again: at the nearest point, across the way
    if (W && W.kurse.length)
      for (const it of stand) {
        if (it.typ !== 'rosenbogen' && it.typ !== 'gartentor') continue;
        let best = null;
        for (const k of W.kurse) {
          const l = lot(k.L, [it.x, it.y]);
          if (!best || l.d < best.l.d) best = { l, k };
        }
        if (!best || best.l.d > 3.2) continue;
        const G = F.laenge(best.k.L),
          a = bei(best.k.L, Math.max(0, best.l.s - 0.6)).p,
          b = bei(best.k.L, Math.min(G, best.l.s + 0.6)).p,
          q = bei(best.k.L, best.l.s).p;
        raus.push(it);
        dazu.push({ typ: it.typ, x: r1(q[0]), y: r1(q[1]), az: n360(kompass(a, b) + 90), o: Object.assign({}, it.o) });
        n.boegen++;
      }
    return { weg: raus, dazu, kurse: W ? W.kurse : [], n };
  }
  return {
    entwurf,
    gerade,
    flaechen,
    linien,
    netz,
    kurse,
    wege,
    istWeg,
    fussVon: fuss,
    grund,
    umfeld,
    ding,
    da,
    kennt,
    alsob,
    umriss,
    achse,
    LINIE,
    wegRand,
    kann,
    hat,
    suche,
    kurs,
    gabel,
    platz,
    form,
    niere,
    amWeg,
    eirund,
    smin,
    smax,
    bei,
    lot,
    gleich,
    weich,
    wenige,
    schwinge,
    randD,
    aussen,
    randVon,
    aussenVon,
    nahe,
    weit,
    kompass,
    n360,
    r1,
    KAT: GBKAT,
  };
})();
if (typeof window !== 'undefined') window.GBNATUR = GBNATUR;
