// ===================== v25-pflege 7: where on the lawn something can be (PFORT, pure) =====================
// „Wiese statt Rasen“ needs an outline, a heap of leaves a quiet corner. The lawn as a grid of half metres: what stands, what is planned, the ways and the
// ground before the doors are left out; how far every cell lies from where one walks and sits. From it: up to three soft outlines for a meadow on the
// parts nobody sets foot on – the ways and the seats keep their short grass –, or one free place for a small thing.
//   PFORT.raster(S, belegt, o)      → R     S: the site (GPLAN.site(): boundary, buildings, paths, pathW, brook, trees), belegt: [{ P: outline, rand: m, ort: one
//                                         goes there }], o: { orte: [[x, y, r] …] seats, doors, the gate: kept clear by r }; R.gras: m² of lawn
//   PFORT.wiesen(R, anteil, n)      → [{ x, y, az, o: { w, d, f }, m2 }]     anteil: the share of the lawn that may become meadow
//   PFORT.umkreis(R, x, y, m2)      → [outline] of the lawn a mower reaches first from there
//   PFORT.ecke(R, w, d, o)          → { x, y, az } or null: the quietest free place for a thing of w × d metres, five metres and more from the brook
//                                   o: { nah: [x, y] instead: the nearest, sonne: true not under a tree (else rather under one: a heap of leaves) }
import { GBFORM } from '../gbau/gb_form.js';
export const PFORT = (() => {
  const Q = 0.5;
  const segD = (x, y, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / l)) : 0;
    return Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y);
  };
  // metres to an outline, 0 inside it
  const zu = (P, x, y) => {
    if (GBFORM.drin(P, x, y)) return 0;
    let d = Infinity;
    for (let i = 0; i < P.length; i++) d = Math.min(d, segD(x, y, P[i], P[(i + 1) % P.length]));
    return d;
  };
  // what stays as it is while one plans: border, houses, ways, brook – once for a site
  //   grund 1: grass grows here · frei 1: a meadow or a small thing may be here · nah: metres to the next house or way beyond what they need
  // vorbereiten(S): the same in small steps (a generator, a row of the grid each), so that opening the tool holds nothing up
  let FEST = null;
  function fest(S) {
    if (FEST && FEST.S === S) return FEST;
    const L = vorbereiten(S);
    while (!L.next().done);
    return FEST;
  }
  function* vorbereiten(S) {
    if (FEST && FEST.S === S) return FEST;
    const [x0, x1, y0, y1] = GBFORM.kasten(S.boundary),
      nx = Math.ceil((x1 - x0) / Q),
      ny = Math.ceil((y1 - y0) / Q),
      grund = new Uint8Array(nx * ny),
      frei = new Uint8Array(nx * ny),
      nah = new Float32Array(nx * ny),
      weg = (S.paths || []).filter(L => L.length > 1).map(L => ({ L, k: GBFORM.kasten(L) })),
      pw = (S.pathW || 0.6) / 2,
      B = S.buildings.map(b => ({ P: b.foot, k: GBFORM.kasten(b.foot) })),
      fern = (k, x, y) => Math.hypot(Math.max(k[0] - x, x - k[1], 0), Math.max(k[2] - y, y - k[3], 0));
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * Q,
          y = y0 + (j + 0.5) * Q,
          k = j * nx + i;
        if (!GBFORM.drin(S.boundary, x, y)) continue;
        const e = rnd(S.boundary, x, y),
          w = S.brook ? S.brook(x, y) : 99;
        if (e < 0.4 || w < 1.6) continue;
        let db = 40,
          dp = 40;
        for (const b of B) if (fern(b.k, x, y) < db) db = Math.min(db, zu(b.P, x, y));
        if (db < 0.2) continue;
        for (const l of weg)
          if (fern(l.k, x, y) < dp + pw)
            for (let q = 0; q + 1 < l.L.length; q++) dp = Math.min(dp, segD(x, y, l.L[q], l.L[q + 1]) - pw);
        if (dp < 0) continue;
        if (w > 2.6) grund[k] = 1; // (the steep bank is not mown)
        const d = Math.min(db - 1.1, dp - 0.5);
        if (e < 0.6 || d < 0) continue;
        frei[k] = 1;
        nah[k] = d;
      }
      yield j;
    }
    return (FEST = { S, x0, y0, nx, ny, grund, frei, nah });
  }
  function raster(S, belegt = [], o = {}) {
    const F = fest(S),
      { x0, y0, nx, ny } = F,
      grund = F.grund.slice(),
      frei = F.frei.slice(),
      nah = F.nah.slice();
    // every cell within r of a box
    const um = (k, r, f, alle) => {
      const a = Math.max(0, Math.floor((k[0] - r - x0) / Q)),
        b = Math.min(nx - 1, Math.floor((k[1] + r - x0) / Q)),
        c = Math.max(0, Math.floor((k[2] - r - y0) / Q)),
        d = Math.min(ny - 1, Math.floor((k[3] + r - y0) / Q));
      for (let j = c; j <= d; j++)
        for (let i = a; i <= b; i++) {
          const q = j * nx + i;
          if (alle || grund[q] || frei[q]) f(q, x0 + (i + 0.5) * Q, y0 + (j + 0.5) * Q);
        }
    };
    // how far it is to where one sits and walks: from all of them at once, two sweeps over the grid – not each for itself (a way has sixty corners)
    const D = belegt.some(b => b.ort) ? new Float32Array(nx * ny).fill(1e3) : null;
    for (const b of belegt) {
      const r = b.rand ?? 0.5;
      um(
        GBFORM.kasten(b.P),
        r,
        (q, x, y) => {
          const z = zu(b.P, x, y);
          if (z <= 0.05) grund[q] = 0;
          if (z >= r) return;
          frei[q] = 0;
          if (b.ort) D[q] = 0;
        },
        b.ort
      );
    }
    if (D) {
      const S2 = Math.SQRT2;
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const q = j * nx + i;
          let v = D[q];
          if (i) v = Math.min(v, D[q - 1] + 1);
          if (j) {
            v = Math.min(v, D[q - nx] + 1);
            if (i) v = Math.min(v, D[q - nx - 1] + S2);
            if (i + 1 < nx) v = Math.min(v, D[q - nx + 1] + S2);
          }
          D[q] = v;
        }
      for (let j = ny - 1; j >= 0; j--)
        for (let i = nx - 1; i >= 0; i--) {
          const q = j * nx + i;
          let v = D[q];
          if (i + 1 < nx) v = Math.min(v, D[q + 1] + 1);
          if (j + 1 < ny) {
            v = Math.min(v, D[q + nx] + 1);
            if (i) v = Math.min(v, D[q + nx - 1] + S2);
            if (i + 1 < nx) v = Math.min(v, D[q + nx + 1] + S2);
          }
          D[q] = v;
          if (v * Q < 7) nah[q] = Math.min(nah[q], v * Q);
        }
    }
    for (const c of o.orte || [])
      um([c[0], c[0], c[1], c[1]], c[2] + 7, (q, x, y) => {
        const d = Math.hypot(x - c[0], y - c[1]) - c[2];
        if (d < 0) frei[q] = 0;
        else nah[q] = Math.min(nah[q], d);
      });
    let g = 0,
      n = 0;
    for (let k = 0; k < frei.length; k++) {
      g += grund[k];
      n += frei[k];
    }
    // gras: m² that are mown today
    return { S, x0, y0, nx, ny, q: Q, grund, frei, nah, m2: n * Q * Q, gras: g * Q * Q };
  }
  // inside distance to an outline
  function rnd(P, x, y) {
    let d = Infinity;
    for (let i = 0; i < P.length; i++) d = Math.min(d, segD(x, y, P[i], P[(i + 1) % P.length]));
    return d;
  }
  // cells no further than r from a cell of M (r in cells), or – weg – those whose whole surroundings are in M
  function kreis(R, M, r, weg) {
    const out = new Uint8Array(M.length),
      L = [];
    for (let a = -Math.ceil(r); a <= Math.ceil(r); a++)
      for (let b = -Math.ceil(r); b <= Math.ceil(r); b++) if (a * a + b * b <= r * r) L.push([a, b]);
    for (let j = 0; j < R.ny; j++)
      for (let i = 0; i < R.nx; i++) {
        let v = weg ? 1 : 0;
        for (const [a, b] of L) {
          const x = i + a,
            y = j + b,
            m = x >= 0 && y >= 0 && x < R.nx && y < R.ny ? M[y * R.nx + x] : 0;
          if (weg && !m) {
            v = 0;
            break;
          }
          if (!weg && m) {
            v = 1;
            break;
          }
        }
        out[j * R.nx + i] = v;
      }
    return out;
  }
  // what hangs together, largest first: [[cell …] …]
  function inseln(R, M) {
    const da = new Uint8Array(M.length),
      out = [];
    for (let s = 0; s < M.length; s++) {
      if (!M[s] || da[s]) continue;
      const L = [s];
      da[s] = 1;
      for (let h = 0; h < L.length; h++) {
        const k = L[h],
          i = k % R.nx;
        for (const n of [i > 0 ? k - 1 : -1, i + 1 < R.nx ? k + 1 : -1, k - R.nx, k + R.nx])
          if (n >= 0 && n < M.length && M[n] && !da[n]) {
            da[n] = 1;
            L.push(n);
          }
      }
      out.push(L);
    }
    return out.sort((a, b) => b.length - a.length);
  }
  // the outline of a set of cells: along their edges, once round the outside
  function rand(R, L) {
    const M = new Set(L),
      von = new Map(),
      dazu = (a, b) => von.set(a.join(), b);
    for (const k of L) {
      const i = k % R.nx,
        j = (k - i) / R.nx;
      if (j === 0 || !M.has(k - R.nx)) dazu([i, j], [i + 1, j]);
      if (i === R.nx - 1 || !M.has(k + 1)) dazu([i + 1, j], [i + 1, j + 1]);
      if (j === R.ny - 1 || !M.has(k + R.nx)) dazu([i + 1, j + 1], [i, j + 1]);
      if (i === 0 || !M.has(k - 1)) dazu([i, j + 1], [i, j]);
    }
    let best = [];
    while (von.size) {
      const start = von.keys().next().value,
        P = [];
      let a = start;
      while (von.has(a)) {
        const b = von.get(a);
        von.delete(a);
        P.push([R.x0 + b[0] * R.q, R.y0 + b[1] * R.q]);
        a = b.join();
      }
      if (P.length > best.length) best = P;
    }
    return best;
  }
  function wiesen(R, anteil = 0.55, n = 3) {
    const W = [];
    for (let k = 0; k < R.frei.length; k++) if (R.frei[k]) W.push(R.nah[k]);
    if (W.length < 60) return [];
    W.sort((a, b) => b - a);
    // the parts furthest from where one goes: at least a metre from there
    const ab = Math.max(1, W[Math.min(W.length - 1, Math.round(W.length * anteil))]);
    let M = new Uint8Array(R.frei.length);
    for (let k = 0; k < M.length; k++) M[k] = R.frei[k] && R.nah[k] >= ab ? 1 : 0;
    // no tongues narrower than three metres
    const kern = kreis(R, M, 3, true);
    M = kreis(R, kern, 3, false);
    for (let k = 0; k < M.length; k++) if (!R.frei[k]) M[k] = 0;
    const out = [];
    for (const L of inseln(R, M)) {
      if (out.length >= n || L.length * R.q * R.q < 24) break;
      // (v51: a part that lies round a house or a way in a bow has no outline drawn in towards its middle: then what lies farther off of it, step by step)
      let T = L,
        it = null;
      for (let t = 0; t < 9 && T && !it; t++) {
        it = eine(R, T);
        if (!it) T = ferner(R, T);
      }
      if (it) out.push(it);
    }
    return out;
  }
  // of a part of the lawn what lies farthest from where one goes, again without narrow tongues
  function ferner(R, L) {
    const N = L.map(k => R.nah[k]).sort((a, b) => b - a),
      ab = N[Math.floor(N.length * 0.86)],
      M = new Uint8Array(R.frei.length);
    for (const k of L) if (R.nah[k] > ab) M[k] = 1;
    const K = kreis(R, kreis(R, M, 3, true), 3, false);
    for (let k = 0; k < K.length; k++) if (!R.frei[k]) K[k] = 0;
    const T = inseln(R, K)[0];
    return T && T.length * R.q * R.q >= 24 ? T : null;
  }
  // one part as a meadow with a soft edge, null when it cannot be drawn on free ground alone
  function eine(R, L) {
    const P0 = rand(R, L);
    let p = GBFORM.strich(P0, 0.9, true);
    if (!p || p.length < 4) return null;
    // the smooth line may swing out between its points: drawn in until it lies on free ground
    const c = GBFORM.mitte(P0);
    let gut = null;
    for (let s = 0; s < 6 && !gut; s++) {
      const q = p.map(z => {
          const d = Math.hypot(z[0] - c[0], z[1] - c[1]) || 1,
            e = Math.max(0.5, 1 - (0.25 + s * 0.3) / d);
          return [c[0] + (z[0] - c[0]) * e, c[1] + (z[1] - c[1]) * e];
        }),
        K = GBFORM.kurve(q, true, 0.4),
        aus = K.filter(z => {
          const i = Math.floor((z[0] - R.x0) / R.q),
            j = Math.floor((z[1] - R.y0) / R.q);
          return i < 0 || j < 0 || i >= R.nx || j >= R.ny || !R.frei[j * R.nx + i];
        }).length;
      if (aus <= K.length * 0.02) gut = q;
    }
    if (!gut) return null;
    const it = GBFORM.legen(gut, { zu: true, az: 90 });
    return it && Object.assign(it, { m2: Math.abs(GBFORM.inhalt(GBFORM.kurve(gut, true))) });
  }
  function ecke(R, w, d, o = {}) {
    const r = Math.hypot(w, d) / 2,
      z = Math.ceil(r / R.q);
    let best = null;
    for (let j = z; j < R.ny - z; j += 1)
      for (let i = z; i < R.nx - z; i += 1) {
        const k = j * R.nx + i;
        if (!R.frei[k]) continue;
        const x = R.x0 + (i + 0.5) * R.q,
          y = R.y0 + (j + 0.5) * R.q,
          // under a crown by choice (a heap of leaves), or as near as can be to a place
          wert = o.nah
            ? -Math.hypot(x - o.nah[0], y - o.nah[1])
            : Math.min(8, R.nah[k]) +
              ((R.S.trees || []).some(t => Math.hypot(t[0] - x, t[1] - y) < (t[2] || 2)) ? (o.sonne ? -6 : 3) : 0);
        if (best && wert <= best.wert) continue;
        // (the strip along the brook stays free: § 29 ThürWG, five metres in the village)
        if (R.S.brook && R.S.brook(x, y) < 5.2 + r) continue;
        let ok = true;
        for (let a = -z; a <= z && ok; a++)
          for (let b = -z; b <= z && ok; b++) if (a * a + b * b <= z * z && !R.frei[(j + b) * R.nx + i + a]) ok = false;
        if (ok) best = { x, y, az: 90, wert };
      }
    return best;
  }
  // the m² of lawn a mower reaches first from its station: outlines
  function umkreis(R, x, y, m2) {
    const da = new Uint8Array(R.grund.length),
      soll = m2 / (R.q * R.q);
    let s = -1,
      d0 = 36;
    for (let k = 0; k < R.grund.length; k++) {
      if (!R.grund[k]) continue;
      const i = k % R.nx,
        d = Math.hypot(R.x0 + (i + 0.5) * R.q - x, R.y0 + ((k - i) / R.nx + 0.5) * R.q - y);
      if (d < d0) [s, d0] = [k, d];
    }
    if (s < 0) return [];
    const L = [s];
    da[s] = 1;
    for (let h = 0; h < L.length && L.length < soll; h++) {
      const k = L[h],
        i = k % R.nx;
      for (const n of [i > 0 ? k - 1 : -1, i + 1 < R.nx ? k + 1 : -1, k - R.nx, k + R.nx])
        if (n >= 0 && n < da.length && R.grund[n] && !da[n]) {
          da[n] = 1;
          L.push(n);
        }
    }
    const P = GBFORM.strich(rand(R, L), 0.4, true);
    return P && P.length > 3 ? [P.map(q => [q[0], q[1]])] : [];
  }
  return { vorbereiten, raster, wiesen, ecke, umkreis, zu };
})();
if (typeof window !== 'undefined') window.PFORT = PFORT;
