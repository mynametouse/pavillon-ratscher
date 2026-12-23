// ===================== echt-bauen passung: what is built on to a house fits it – the measuring and the choice (GBPASSREIN, pure) =====
// Falko, 22.12.2026: „… erkennt, wie Objekte realistisch passen, und sie ggf. anpasst … ein Wintergarten darf nicht durchs Dach ragen,
// sondern muss so angebaut werden, dass er auch real gebaut werden könnte.“ No canopy, veranda or room built on ever cuts through a house:
// the house's shape at the wall is measured on its triangles, and out of it comes the one way of building that really works there:
//   'pult'    under the eaves or the verge: the mono-pitch roof ends at the wall below everything that juts out of the house
//   'giebel'  at a gable: a saddle roof of the house's own pitch, ridge below ridge (gbau/gb_wg.js builds it, GBWG.TYPEN: which kinds)
//   'auf'     only a canopy or veranda, at the eaves' side: set on the house's roof, above its eaves, on brackets over the wall
//   'frei'    before the overhang: walls and roof of its own, a joint that leaves the house's gutter within reach; nothing touches
//
//   raster(W, T)       the grid of a wall: W = { a, b, n } (its ends – a to b runs along +x of what is built on –, its outward normal), T the
//                      house's triangles [x, y, z, …] in the same frame → { L, ns, nt, uk, ok … }: over every 5 cm of the plan in front of
//                      the wall (and 60 cm behind it) the lowest underside and the highest top of what is higher than 1.5 m
//   first(R)           the gable's ridge at the wall: { s, z, tan } | null (s along the wall, z the underside there, tan the slope)
//   wirt(R, W, s, w, d) the house's shape in the frame of what is built on (docs/plans/auftraege/echt-bauen.md „wirt“)
//   formen(T, o, W, s, x) every way of building at this wall: [{ form, geht, grund, s, w, fuge, traufe, aufz, licht, hin … }], the best one
//                      first; T a type of the catalogue (GBKAT.typ), o its complete options, W the wall with its grid (W.R) and its art,
//                      s where along the wall the middle is wished, x: { platz(s, w, form, fuge, weg) → '' or what stands in the way (weg: with
//                      a path so wide left around it) }. o.wa: a winter garden takes the width that fits best at a gable by itself, o.da: the depth too
//   ort(T, o, x, y, H, x) the place among the walls H within reach: { x, y, az, W, F } | null
//   mitGitter(W, ruhe, tri)  the wall W with its grid R, measured on tri() when first asked for and kept with ruhe (the same wall where its
//                      house stood when it was measured)
//   geplant(it, B)     the four walls of a planned closed house (its place it, its construction B) as ort() takes them
//   wunsch(it)         the complete options a thing { id, typ, o } was wished with (before it was taken back to fit)
//   umgelegt(typ, o, f)  its options laid anew: f = optionen(…) of the new place | null
//   optionen(q, o)     the options that go with a place q = ort(…) for a thing wished with o (gbau/gb_katalog.js lets them through)
//   dreiecke(parts)    the triangles of a construction of gbau/gb_bau.js (boxes, prisms, pipes, bars, balls) – planned houses, tests
//   trifft(P, Q)       whether two convex outlines overlap by more than 2 cm
import { GBKAT } from './gb_katalog.js';
import { GBOEFFREIN } from './gb_oeffnung_rein.js';
import { GBWG } from './gb_wg.js';
export const GBPASSREIN = (() => {
  const Z = 0.05, // the grid's cell
    ZMIN = 1.5, // what is lower is no roof: window boxes and their flowers, steps, benches, barrels – they are cleared away
    RAND = 1.6, // the grid runs on beyond both ends of the wall
    INNEN = 0.6, // … behind its line (the roof over the house)
    TIEF = 4.6, // … and in front of it
    NAH = 0.1, // sills, shutters, linings: what lies this close to the wall is the wall
    LEER = 9, // a cell with nothing above
    LUFT = 0.04, // clear height between a new roof's skin and what juts out of the house
    BLECH = 0.15, // the flashing goes this far up the wall
    AUF = 0.08, // a roof set on the house's roof stands on brackets over the wall: its plate this far behind the wall's line
    RINNE = 0.1, // before the house's gutter a hand's breadth stays free
    TAN5 = Math.tan((5 * Math.PI) / 180),
    REICH = 1.15, // how far from its place a thing may be let go to take hold of a wall (as far as when the plan's wider outline counted)
    RUTSCH = 1.0, // how far it moves along the wall to where it fits
    FIRST = 1.3, // … to the ridge of a gable (a winter garden)
    WEIT = 3.6, // a joint wider than this is none: the thing does not belong to that wall (a porch of 3 m may lie between)
    WEG = 1.2, // the path left to the neighbours by a winter garden that chooses its own width
    PLATTEN = 3.1, // … and its own depth: three translucent panels of 98 cm side by side
    TUERE = 1.0; // before a door of the house so much stays free that its leaf opens and one can walk past
  const STEH = 1.95, // headroom under a canopy's front plate, a room's height at its low side – at least
    ZF = 0.247; // a room's floor over the ground (gbau/gb_bau.js haus)
  const up2 = v => Math.ceil(v * 100 - 1e-6) / 100,
    dn2 = v => Math.floor(v * 100 + 1e-6) / 100,
    r3 = v => Math.round(v * 1000) / 1000;
  // ---------------------------------------------------------------- measuring ----------------------------------------------------------------
  function raster(W, T) {
    const dx = W.b[0] - W.a[0],
      dy = W.b[1] - W.a[1],
      L = Math.hypot(dx, dy) || 1,
      ex = dx / L,
      ey = dy / L,
      [nx, ny] = W.n,
      ns = Math.ceil((L + 2 * RAND) / Z),
      nt = Math.round((INNEN + TIEF) / Z),
      uk = new Float32Array(ns * nt).fill(LEER),
      ok = new Float32Array(ns * nt),
      s1 = ns * Z,
      t1 = nt * Z;
    for (let i = 0; i + 8 < T.length; i += 9) {
      const za = T[i + 2],
        zb = T[i + 5],
        zc = T[i + 8];
      if (za < ZMIN && zb < ZMIN && zc < ZMIN) continue;
      const S = (x, y) => (x - W.a[0]) * ex + (y - W.a[1]) * ey + RAND,
        Q = (x, y) => (x - W.a[0]) * nx + (y - W.a[1]) * ny + INNEN,
        sa = S(T[i], T[i + 1]),
        sb = S(T[i + 3], T[i + 4]),
        sc = S(T[i + 6], T[i + 7]),
        ta = Q(T[i], T[i + 1]),
        tb = Q(T[i + 3], T[i + 4]),
        tc = Q(T[i + 6], T[i + 7]);
      if (
        Math.max(sa, sb, sc) < 0 ||
        Math.min(sa, sb, sc) > s1 ||
        Math.max(ta, tb, tc) < 0 ||
        Math.min(ta, tb, tc) > t1
      )
        continue;
      // sampled finer than the cells, its corners and edges included
      const m = Math.max(
          Math.hypot(sb - sa, tb - ta, zb - za),
          Math.hypot(sc - sa, tc - ta, zc - za),
          Math.hypot(sc - sb, tc - tb, zc - zb)
        ),
        n = Math.min(400, Math.max(1, Math.ceil(m / (Z * 0.8))));
      for (let j = 0; j <= n; j++)
        for (let k = 0; k <= n - j; k++) {
          const u = j / n,
            v = k / n,
            z = za + (zb - za) * u + (zc - za) * v;
          if (z < ZMIN) continue;
          const si = Math.floor((sa + (sb - sa) * u + (sc - sa) * v) / Z),
            ti = Math.floor((ta + (tb - ta) * u + (tc - ta) * v) / Z);
          if (si < 0 || ti < 0 || si >= ns || ti >= nt) continue;
          const q = si * nt + ti;
          if (z < uk[q]) uk[q] = z;
          if (z > ok[q]) ok[q] = z;
        }
    }
    return { L, ns, nt, uk, ok };
  }
  // the grid's columns along the wall that s0 … s1 touches, its rows across it for t0 … t1
  const spalte = (R, s) => Math.max(0, Math.min(R.ns - 1, Math.floor((s + RAND) / Z + 1e-6))),
    reihe = (R, t) => Math.max(0, Math.min(R.nt - 1, Math.floor((t + INNEN) / Z + 1e-6)));
  // over a window of the plan: the lowest underside (unten), the highest top (oben)
  function unten(R, s0, s1, t0, t1) {
    let m = LEER;
    for (let i = spalte(R, s0), i1 = spalte(R, s1 - 1e-4); i <= i1; i++)
      for (let j = reihe(R, t0), j1 = reihe(R, t1 - 1e-4); j <= j1; j++) m = Math.min(m, R.uk[i * R.nt + j]);
    return m;
  }
  function oben(R, s0, s1, t0, t1) {
    let m = 0;
    for (let i = spalte(R, s0), i1 = spalte(R, s1 - 1e-4); i <= i1; i++)
      for (let j = reihe(R, t0), j1 = reihe(R, t1 - 1e-4); j <= j1; j++) m = Math.max(m, R.ok[i * R.nt + j]);
    return m;
  }
  // what juts out over a stretch of the wall: how far without a gap (a second roof behind a gap counts from there on: ganz = false)
  function ausladung(R, s0, s1) {
    let vor = 0;
    for (let i = spalte(R, s0), i1 = spalte(R, s1 - 1e-4); i <= i1; i++) {
      let t = reihe(R, NAH),
        leer = 0;
      for (; t < R.nt && leer < 2; t++) {
        if (R.uk[i * R.nt + t] < LEER) {
          vor = Math.max(vor, (t + 1) * Z - INNEN);
          leer = 0;
        } else leer++;
      }
    }
    return vor;
  }
  // the ridge: among the undersides along the wall (kante: down to the verge boards; else the soffit at the wall) a tent – two straight
  // slopes of one pitch that meet; what else stands beside it (an annex, a porch's post) does not matter
  function first(R) {
    if (R.first !== undefined) return R.first;
    const an = kante => {
      const P = [];
      for (let i = spalte(R, 0.1); i <= spalte(R, R.L - 0.1); i++) {
        let m = LEER,
          leer = 0;
        const j0 = reihe(R, NAH);
        for (let j = j0; j < R.nt && leer < 2 && (kante || j < j0 + 3); j++) {
          const z = R.uk[i * R.nt + j];
          if (z < LEER) {
            m = Math.min(m, z);
            leer = 0;
          } else leer++;
        }
        P.push([(i + 0.5) * Z - RAND, m]);
      }
      let best = null;
      const N = Math.round(1.1 / Z);
      // a line through the undersides on one side of a ridge, whatever hangs below it here and there (a lamp by the door): the median of
      // the slopes; null unless three quarters of them lie on it to 2.5 cm
      const med = A => A.sort((p, q) => p - q)[A.length >> 1],
        linie = A0 => {
          const A = A0.filter(q => q[1] < LEER),
            n = A.length,
            h = n >> 1;
          if (n < 0.75 * N) return null;
          const k = med(A.slice(0, h).map((q, i) => (A[i + h][1] - q[1]) / (A[i + h][0] - q[0]))),
            z0 = med(A.map(q => q[1] - k * q[0])),
            R0 = A.map(q => Math.abs(q[1] - z0 - k * q[0])).sort((p, q) => p - q);
          return R0[Math.floor(n * 0.75)] < 0.025 ? { k, z0, r: R0[Math.floor(n * 0.75)] } : null;
        };
      for (let c = 12; c < P.length - 12; c++) {
        const l = linie(P.slice(Math.max(0, c - N), c)),
          r = l && l.k > 0.12 && linie(P.slice(c + 1, c + 1 + N));
        if (!r || !(r.k < -0.12) || Math.abs(l.k + r.k) > 0.06) continue;
        const s = (r.z0 - l.z0) / (l.k - r.k),
          rest = l.r + r.r + Math.abs(s - P[c][0]) * 0.02;
        if (Math.abs(s - P[c][0]) > 2 * Z) continue;
        if (!best || rest < best.rest - 1e-5) best = { rest, s, z: l.z0 + l.k * s, tan: (l.k - r.k) / 2 };
      }
      return best && { s: r3(best.s), z: r3(best.z), tan: r3(best.tan) };
    };
    return (R.first = an(true) || an(false));
  }
  // where the roof rises behind the wall (the eaves' side)
  const steigt = (R, s0, s1) => {
    let n = 0,
      m = 0;
    for (let i = spalte(R, s0), i1 = spalte(R, s1 - 1e-4); i <= i1; i++) {
      const a = R.ok[i * R.nt + reihe(R, -0.05)],
        b = R.ok[i * R.nt + reihe(R, -0.45)];
      if (!a || !b) continue;
      n++;
      if (b > a + 0.03) m++;
    }
    return n > 0 && m > n * 0.6;
  };
  const artOf = (R, s, w) => (first(R) ? 'giebel' : steigt(R, s - w / 2, s + w / 2) ? 'traufe' : 'flach');
  function wirt(R, W, s, w, d) {
    const f = first(R),
      h = w / 2 + 0.6,
      uk = [];
    for (let x = -Math.round(h * 10) / 10; x <= h + 1e-6; x += 0.1)
      uk.push([Math.round(x * 100) / 100, r3(unten(R, s + x - 0.05, s + x + 0.05, NAH, d + 0.35))]);
    return {
      art: artOf(R, s, w),
      vor: r3(ausladung(R, s - w / 2, s + w / 2)),
      uk,
      first: f ? { x: r3(f.s - s), z: f.z, tan: f.tan } : null,
      wandOk: r3(unten(R, Math.max(0, s - w / 2), Math.min(R.L, s + w / 2), NAH, NAH + 0.1)),
      oeff: (W.oeff || []).map(q => ({ a: r3(q.a - s), b: r3(q.b - s), s: q.s, h: q.h, tuer: !!q.tuer })),
    };
  }
  // ---------------------------------------------------------------- choosing ----------------------------------------------------------------
  // how far what is built on reaches beyond its walls: at the sides, in front (the gutter), and the build-up of its roof
  const seit = (T, o) =>
      T.kind === 'haus' ? Math.min(o.ueb, 0.35) + 0.03 : Math.max(Math.min(o.ueb, 0.3) + 0.03, 0.2),
    vorn = o => o.ueb + (o.regen ? 0.15 : 0.03),
    HAUT = { schindel: 0.012, pappe: 0.008, blech: 0.012, well: 0.03, ziegel: 0.045, gruen: 0.09, glas: 0.008 },
    dick = (deck, tan) =>
      ((deck === 'gruen' ? 0.16 : 0.12) + (deck === 'glas' ? 0 : 0.02) + (HAUT[deck] || 0.012)) * Math.hypot(1, tan);
  // the roof of a lean-to under the limit lim of its skin at the wall: first flatter (5° at least), then lower → { h, tan } (h: a room's
  // height at its low side, a canopy's headroom)
  function unterDach(T, o, lim) {
    const raum = T.kind === 'haus',
      zB = raum ? ZF : (T.anbau === 'veranda' ? 0.16 : 0) + 0.14, // the floor; under a canopy's rafters the plate too
      tw = Math.tan((o.neig * Math.PI) / 180);
    const frei = t => lim - dick(o.deck, t) - o.d * t - zB;
    let h = raum ? o.h : o.h - 0.14,
      t = tw;
    if (frei(t) < h) {
      // the steepest roof that leaves the wished height
      let lo = TAN5,
        hi = tw;
      if (frei(lo) < h) {
        h = frei(lo);
        t = lo;
      } else {
        for (let i = 0; i < 24; i++) {
          const m = (lo + hi) / 2;
          if (frei(m) >= h) lo = m;
          else hi = m;
        }
        t = lo;
      }
    }
    // (min: what the skin must reach at the wall at least – a roof of 5° over the least height one can stand under)
    const soll = Math.min(STEH, raum ? o.h : o.h - 0.14);
    return { h, tan: t, min: soll + zB + o.d * TAN5 + dick(o.deck, TAN5) };
  }
  // the columns of a wall for a thing of this depth: how high its roof's skin may reach at the wall's line (a roof of 5° or more)
  function spaltenOf(R, tief) {
    const k = Math.round(tief * 100),
      M = (R.sp = R.sp || new Map());
    if (M.has(k)) return M.get(k);
    const a = new Float32Array(R.ns),
      j0 = reihe(R, NAH),
      j1 = reihe(R, tief - 1e-4);
    for (let i = 0; i < R.ns; i++) {
      let m = LEER;
      for (let j = j0; j <= j1; j++) {
        const z = R.uk[i * R.nt + j];
        if (z >= LEER) continue;
        m = Math.min(m, z - LUFT + (j * Z - INNEN) * TAN5);
      }
      // the flashing: the wall free over the skin – up to the soffit at the wall's face, lower there where it rises away from the wall
      const z1 = R.uk[i * R.nt + j0],
        z2 = R.uk[i * R.nt + j0 + 2];
      if (z1 < LEER) m = Math.min(m, z1 - BLECH - (z2 < LEER ? Math.max(0, z2 - z1) * 1.3 : 0));
      a[i] = m;
    }
    if (M.size > 12) M.clear();
    M.set(k, a);
    return a;
  }
  const engste = (R, a, s0, s1) => {
    let m = LEER;
    for (let i = spalte(R, s0), i1 = spalte(R, s1 - 1e-4); i <= i1; i++) m = Math.min(m, a[i]);
    return m;
  };
  // the first strip before the wall where a thing with its roof's edges (breit × tief, top at z) stands clear of everything: how far its
  // roof's back edge is from the wall's line
  function strip(R, s0, s1, tief, z) {
    const n = Math.ceil((tief + RINNE) / Z),
      i0 = spalte(R, s0),
      i1 = spalte(R, s1 - 1e-4),
      A = belegt(R, z + LUFT),
      b = R.ns + 1;
    let lauf = 0;
    // (past the grid nothing of the house is left)
    for (let j = reihe(R, NAH); j < R.nt + n; j++) {
      const zu = j < R.nt && A[j * b + i1 + 1] > A[j * b + i0];
      lauf = zu ? 0 : lauf + 1;
      if (lauf >= n) return Math.max(0, (j + 1 - lauf) * Z - INNEN - (j + 1 - lauf === reihe(R, NAH) ? NAH : 0));
    }
    return null;
  }
  // how many cells lower than z a row across the wall has up to each column: a stretch of it is free where the count does not rise
  function belegt(R, z) {
    const k = Math.round(z * 50),
      M = (R.bel = R.bel || new Map());
    if (M.has(k)) return M.get(k);
    const b = R.ns + 1,
      A = new Uint16Array(R.nt * b);
    for (let j = 0; j < R.nt; j++)
      for (let i = 0; i < R.ns; i++) A[j * b + i + 1] = A[j * b + i] + (R.uk[i * R.nt + j] < k / 50 + 0.01 ? 1 : 0);
    if (M.size > 12) M.clear();
    M.set(k, A);
    return A;
  }
  // the places along the wall to try: where it is wished first, then ever further to both sides (rand: so far from the wall's ends)
  function stellen(L, w, s, weit, rand = 0) {
    const h = w / 2 + rand,
      m = 2 * h <= L ? Math.max(h, Math.min(L - h, s)) : L / 2,
      out = [m];
    if (2 * h <= L)
      for (let k = 0.05; k <= weit + 1e-6; k += 0.05)
        for (const v of [m - k, m + k]) if (v >= h - 1e-6 && v <= L - h + 1e-6) out.push(v);
    return out;
  }
  // … before the house with a joint it may reach past the wall's ends: half of it (or of the wall) stays before the wall
  function stellenFrei(L, w, s, weit) {
    const m = w <= L ? Math.max(w / 2, Math.min(L - w / 2, s)) : L / 2,
      vor = v => Math.min(v + w / 2, L) - Math.max(v - w / 2, 0) >= Math.min(w, L) / 2 - 1e-6,
      out = [m];
    for (let k = 0.05; k <= weit + 1e-6; k += 0.05) for (const v of [m - k, m + k]) if (vor(v)) out.push(v);
    return out;
  }
  // a side wall (or a veranda's railing) that would end in front of a door of the house
  const vorTuer = (W, m, w) =>
    (W.oeff || []).find(
      q =>
        q.tuer &&
        [m - w / 2, m + w / 2].some((k, i) => k + (i ? 0.03 : 0.12) > q.a - 0.05 && k - (i ? 0.12 : 0.03) < q.b + 0.05)
    );
  const NAMEN = { pult: 'Unter dem Dachrand', giebel: 'Unter dem First', auf: 'Auf dem Dach', frei: 'Frei davor' };
  const de = v => v.toFixed(2).replace('.', ',');
  function formen(T, o, W, s, x = {}) {
    const R = W.R,
      raum = T.kind === 'haus',
      wg = T.id === 'anbau-wintergarten',
      gieb = GBWG.TYPEN.has(T.id),
      platz = x.platz || (() => ''),
      sz = seit(T, o),
      rd = W.ecke ? W.ecke + sz : 0, // … between what sticks out at the wall's corners
      tief = o.d + vorn(o),
      wMin = Math.max(T.lim.w[0], Math.ceil(o.w * 6.5 - 1e-6) / 10),
      art = artOf(R, s, o.w),
      rand = art === 'traufe' ? 'Traufe' : 'Dachrand',
      hin = { hin: art, rand },
      // the rain barrel at the corner of the front stands clear of the house too (a saw mill before a workshop)
      tonne = (m, w, fuge) => {
        const s0 = m - w / 2 - sz;
        return !o.regen || unten(R, s0 - 0.2, s0 + 0.45, fuge + o.d, fuge + o.d + o.ueb + 0.55) >= LEER;
      };
    // under the eaves or the verge – as wide as wished, else narrower
    const P = { form: 'pult', geht: false, grund: '' };
    if (W.ver) Object.assign(P, { warum: 'weg', grund: 'dort liegt die Veranda' });
    else if (W.art === 'glas') Object.assign(P, { warum: 'glas', grund: 'an Glas und dünnen Profilen hält nichts' });
    else if (W.art === 'blech') Object.assign(P, { warum: 'blech', grund: 'eine Blechwand trägt keinen Anbau' });
    else if (W.art === 'pfosten' && wg) Object.assign(P, { warum: 'offen', grund: 'hier ist keine feste Wand' });
    else {
      // (no wider than the wall: the plate, the flashing and a winter garden's open back need it)
      const a = spaltenOf(R, tief),
        breit = Math.min(o.w, Math.floor((R.L - 2 * rd) * 10 + 1e-6) / 10),
        // what the roof's skin must reach at the wall so that one can stand at the low side (5°)
        mind = unterDach(T, o, 99).min;
      let hoch = 0,
        weg = '';
      for (const streng of [true, false])
        for (let w = breit; w >= wMin - 1e-6 && !P.geht; w = Math.round(w * 10 - 1) / 10)
          for (const m of stellen(R.L, w, s, RUTSCH, rd)) {
            const lim = engste(R, a, m - w / 2 - sz, m + w / 2 + sz);
            hoch = Math.max(hoch, lim);
            if (lim < mind - 1e-6 || (streng && T.anbau !== 'vordach' && vorTuer(W, m, w))) continue;
            const p = tonne(m, w, 0) ? platz(m, w, 'pult', 0) : 'ein Teil des Hauses';
            if (p) {
              weg = weg || p;
              continue;
            }
            Object.assign(P, { geht: true, s: m, w, fuge: 0, traufe: dn2(Math.min(lim, 8.9)) });
            P.licht = unterDach(T, o, P.traufe).h;
            break;
          }
      const h = Math.max(0, unterDach(T, o, hoch).h);
      if (!P.geht) P.weg = !!weg;
      if (!P.geht) P.warum = weg ? 'weg' : breit < wMin - 1e-6 ? 'schmal' : 'hoehe';
      if (!P.geht)
        P.grund = weg
          ? `im Weg: ${weg}`
          : breit < wMin - 1e-6
            ? 'die Wand ist zu schmal'
            : h < 1.2
              ? 'keine Stehhöhe'
              : `vorn wären nur ${de(h)} m Platz`;
    }
    // a saddle roof under the gable's verge, ridge below ridge
    const G = { form: 'giebel', geht: false, grund: '' };
    if (gieb) {
      const f = first(R);
      if (!f) G.grund = 'nur an einer Giebelseite';
      else if (W.ver) G.grund = 'dort liegt die Veranda';
      else if (W.art !== 'wand') G.grund = 'hier ist keine feste Wand';
      else if (Math.abs(f.s - s) > FIRST + 1e-6) G.grund = 'zu weit vom First, näher zur Mitte des Giebels ziehen';
      else {
        // as wide as wished – or, left to itself, as the gable and a path to the neighbours allow
        const d = o.da ? PLATTEN : o.d;
        const halb = Math.min(f.s, R.L - f.s) - (W.ecke ? W.ecke + GBWG.MASS.UEB + 0.07 : 0),
          wM = Math.floor(Math.min(o.wa ? T.lim.w[1] : o.w, 2 * halb) * 10 + 1e-6) / 10,
          wi = wirt(R, W, f.s, wM, d);
        let da = '';
        // (the path rather a little narrower than none; the rain barrels stand elsewhere before the house does)
        for (const [weg, tonnen] of o.wa
          ? [
              [WEG, true],
              [0.8, true],
              [0, true],
              [0, false],
            ]
          : [
              [0, true],
              [0, false],
            ])
          for (let w = wM; w > 2.3 && !G.geht;) {
            const q = GBWG.passt(wi, w, T.id);
            if (!q) break;
            const p = platz(f.s, q.w, 'giebel', 0, weg, d, tonnen);
            if (!p)
              Object.assign(G, {
                geht: true,
                s: f.s,
                w: q.w,
                d,
                fuge: 0,
                traufe: dn2(q.z),
                licht: q.mitte,
                seite: q.seite,
              });
            else da = p;
            w = Math.round(q.w * 10 - 1) / 10;
          }
        G.weg = !G.geht && !!da;
        if (!G.geht)
          G.grund = da ? `im Weg: ${da}` : wM < 2.4 ? 'erst ab 2,4 m Breite' : 'keine Stehhöhe unter dem Dachüberstand';
      }
    }
    // on the house's roof: the plate on brackets over the wall, the new roof runs out over the eaves
    const A = { form: 'auf', geht: false, grund: '' };
    if (!raum) {
      if (W.ver) A.grund = 'dort liegt die Veranda';
      else if (W.art === 'glas' || W.art === 'blech') A.grund = 'dieses Dach trägt keinen Anbau';
      else if (art !== 'traufe') A.grund = 'nur an der Traufseite';
      else {
        let weg = '';
        const vor = ausladung(R, 0, R.L),
          w = Math.min(o.w, Math.floor((R.L - 2 * rd) * 10 + 1e-6) / 10);
        for (const m of w < wMin - 1e-6 ? [] : stellen(R.L, w, s, RUTSCH, rd)) {
          const s0 = m - w / 2 - sz,
            s1 = m + w / 2 + sz,
            zd = oben(R, m - w / 2, m + w / 2, -AUF - 0.13, 0.02),
            F = aufDach(T, o, zd);
          if (!F) continue;
          // over the house's roof all the way, and nothing of the house where the posts stand
          let frei = true;
          for (let t = -AUF - 0.15; t < tief && frei; t += Z) {
            const z = F.zE + (o.d - t) * F.tan,
              h = oben(R, s0, s1, t, t + Z);
            if (h > 0 && h + 0.03 > z && !(t > vor + 0.05 && unten(R, s0, s1, t, t + Z) > z + 0.4)) frei = false;
          }
          // (a veranda's railings run to the wall at both ends: no downpipe there)
          const fallrohr =
            T.anbau === 'veranda' &&
            [m - w / 2, m + w / 2].some(k => unten(R, k - 0.1, k + 0.1, NAH, o.d) < ZMIN + 0.06);
          if (!frei || fallrohr || unten(R, s0, s1, o.d - 0.3, tief) < LEER) continue;
          const p = tonne(m, w, 0) ? platz(m, w, 'auf', 0) : 'ein Teil des Hauses';
          if (p) {
            weg = weg || p;
            continue;
          }
          const a = spaltenOf(R, tief);
          Object.assign(A, {
            geht: true,
            s: m,
            w,
            fuge: 0,
            traufe: dn2(Math.max(0.6, Math.min(engste(R, a, s0, s1), zd - 0.02))),
            aufz: up2(zd),
            licht: F.zE - 0.14 - (T.anbau === 'veranda' ? 0.16 : 0),
          });
          break;
        }
        A.weg = !A.geht && !!weg;
        if (!A.geht) A.grund = weg ? `im Weg: ${weg}` : 'auf dem Dach steht etwas im Weg';
      }
    }
    // free before the overhang
    const F = { form: 'frei', geht: false, grund: '' };
    {
      const zO = raum
        ? ZF + o.h + (o.d + o.ueb) * Math.tan((o.neig * Math.PI) / 180) + dick(o.deck, 0.3)
        : o.h + 0.16 + (o.d + o.ueb) * Math.tan((o.neig * Math.PI) / 180) + dick(o.deck, 0.3);
      let weg = '';
      for (const m of stellenFrei(R.L, o.w, s, 2 * RUTSCH)) {
        const t = strip(R, m - o.w / 2 - sz, m + o.w / 2 + sz, tief + o.ueb + 0.03, zO);
        if (t == null) continue;
        // (a door of the house behind it still opens)
        const tuer = (W.oeff || []).some(q => q.tuer && q.b > m - o.w / 2 - 0.1 && q.a < m + o.w / 2 + 0.1),
          fuge = Math.max(up2(t + RINNE + o.ueb + 0.03), tuer ? TUERE : 0);
        if (fuge > WEIT) continue;
        const p = tonne(m, o.w, fuge) ? platz(m, o.w, 'frei', fuge) : 'ein Teil des Hauses';
        if (p) {
          weg = weg || p;
          continue;
        }
        Object.assign(F, { geht: true, s: m, w: o.w, fuge, tuer, traufe: 0, licht: raum ? o.h : o.h - 0.14 });
        break;
      }
      F.weg = !F.geht && !!weg;
      if (!F.geht) F.grund = weg ? `im Weg: ${weg}` : 'dort ist kein Platz';
    }
    // (why it stands before the house: hoehe, weg, schmal, glas, blech, offen – the adviser says it)
    F.warum = P.warum || '';
    // the best first: under the ridge of a gable, at the house as wide as wished, on its roof, at the house but narrower, before it
    const voll = P.geht && P.w > o.w - 0.05,
      L = (gieb ? [G] : [])
        .concat(raum ? [P, F] : voll ? [P, A, F] : [A, P, F])
        .map(q => Object.assign(q, hin, { name: NAMEN[q.form] }));
    P.name = art === 'traufe' ? 'Unter der Traufe' : 'Unter dem Dachrand';
    return L;
  }
  // a canopy set on a roof whose skin is at zd over the wall: its front plate and pitch (as gbau/gb_bau.js anbau builds it) – the plate
  // clears the skin by a hand's breadth: a steeper roof (20° at most), then a higher front; null: the front would be higher than 3.2 m
  function aufDach(T, o, zd) {
    if (!(zd > 1.4)) return null;
    const weit = o.d + AUF,
      zB = T.anbau === 'veranda' ? 0.16 : 0,
      lim = zd + 0.35,
      zMin = zd + 0.22;
    let t = Math.tan((o.neig * Math.PI) / 180),
      z = o.h + zB;
    if (z + weit * t > lim) {
      t = Math.max(TAN5, (lim - z) / weit);
      if (z + weit * t > lim) z = lim - weit * t;
    }
    if (z + weit * t < zMin) {
      t = Math.min(Math.tan((20 * Math.PI) / 180), (zMin - z) / weit);
      if (z + weit * t < zMin) z = zMin - weit * t;
    }
    return z - 0.14 - zB < Math.min(STEH, o.h - 0.14) - 1e-6 || z > 3.4 ? null : { zE: z, tan: t };
  }
  // the form taken: the one chosen by hand where it can be built, else the best
  const wahl = (L, wunsch) => L.find(q => q.geht && q.form === wunsch) || L.find(q => q.geht) || null;
  // ---------------------------------------------------------------- the place ----------------------------------------------------------------
  const norm = a => ((a % 360) + 360) % 360;
  // H: [{ key, name, W: [wall …] }]; a wall: { a, b, n, art, oeff, R (its grid, read when asked) } in the site's frame, a to b along +x
  // of what is built on. tabu: everything else that stands [{ key, name, trifft(P) → whether the outline P meets it, box?: kasten(its
  // outline) }]
  // war: a thing that stands already – { d: how deep it is now (its back is what is near the wall), an, az, fuge: the wall it is at: it keeps
  // it while another is no better by half a metre }
  function ort(T, o, x, y, H, tabu = [], war = null) {
    const ist = war && war.d ? war.d : o.d;
    let best = null;
    for (const h of H || [])
      for (const W of h.W) {
        const dx = W.b[0] - W.a[0],
          dy = W.b[1] - W.a[1],
          L = Math.hypot(dx, dy);
        if (L < 0.8) continue;
        const e = [dx / L, dy / L],
          s = (x - W.a[0]) * e[0] + (y - W.a[1]) * e[1],
          t = (x - W.a[0]) * W.n[0] + (y - W.a[1]) * W.n[1];
        if (s < -o.w * 0.25 || s > L + o.w * 0.25 || t < -0.8 || t > o.d / 2 + 3.6 + REICH) continue;
        const R = W.R;
        if (!R) continue;
        const lage = (m, v) => [W.a[0] + e[0] * m + W.n[0] * v, W.a[1] + e[1] * m + W.n[1] * v];
        // what stands in the way of the outline with its roof's edges – or of a path (weg) around its walls; d: its depth
        const platzD =
          tief =>
          (m, w, form, fuge, weg = 0, d = tief, tonnen = true) => {
            const c = lage(m, fuge + d / 2),
              Q = (u0, u1, v0, v1) =>
                [
                  [u0, v0],
                  [u1, v0],
                  [u1, v1],
                  [u0, v1],
                ].map(([u, v]) => [c[0] + e[0] * u + W.n[0] * v, c[1] + e[1] * u + W.n[1] * v]),
              g = form === 'giebel',
              hw = w / 2 + (g ? 0.28 : seit(T, o)),
              P = Q(-hw, hw, -d / 2 + (form === 'frei' ? -o.ueb : 0.02), d / 2 + (g ? 0.2 : vorn(o))),
              // (the rain barrel at the corner of the front – a saddle roof has two)
              Pt =
                !o.regen || !tonnen
                  ? []
                  : g
                    ? [Q(-hw - 0.2, -hw + 0.45, d / 2, d / 2 + 0.67), Q(hw - 0.45, hw + 0.2, d / 2, d / 2 + 0.67)]
                    : [Q(-hw - 0.2, -hw + 0.45, d / 2, d / 2 + o.ueb + 0.55)],
              N = weg ? Q(-w / 2 - weg, w / 2 + weg, -d / 2 + 0.02, d / 2 + weg) : null,
              L = Math.hypot(w / 2 + weg + 0.5, d / 2 + weg + 1),
              // (box: roughly where it stands – most are far away)
              q = tabu.find(
                q =>
                  q.key !== h.key &&
                  !(
                    q.box &&
                    (c[0] + L < q.box[0] || c[0] - L > q.box[1] || c[1] + L < q.box[2] || c[1] - L > q.box[3])
                  ) &&
                  (q.trifft(P) || Pt.some(t => q.trifft(t, true)) || (N && q.trifft(N, true)))
              );
            return q ? q.name : '';
          };
        // (from where it slides to it is looked at once more: a second look later finds the same place – no creeping along the wall)
        let L0 = null,
          F = null;
        const suche = (q, platz) => {
          for (let i = 0, m = s; i < 5; i++, m = F.s) {
            L0 = formen(T, q, W, m, { platz });
            F = wahl(L0, o.formw);
            if (!F || Math.abs(F.s - m) < 1e-6) break;
          }
          if (F) F.d = F.d || q.d;
        };
        suche(o, platzD(o.d));
        // (something stands before it: less deep, down to two thirds)
        for (
          let d = Math.round(o.d * 10 - 1) / 10;
          !F && L0 && L0.some(q => q.weg) && d >= Math.max(T.lim.d[0], o.d * 0.65) - 1e-6;
          d = Math.round(d * 10 - 1) / 10
        )
          suche(Object.assign({}, o, { d }), platzD(d));
        if (!F) continue;
        const ab = t - ist / 2 - F.fuge,
          az = norm((Math.atan2(W.n[1], -W.n[0]) * 180) / Math.PI),
          bleibt = war && war.an === h.key && Math.abs(((az - war.az + 540) % 360) - 180) < 1;
        // (a thing let go nearer to the wall than its joint goes back to it; from further than the reach it stands free – unless it stood
        // before this very wall with a joint and goes back to it)
        if (ab > REICH && !(bleibt && ab <= (war.fuge || 0) + 0.1)) continue;
        // the wall its back was let go at – or where it stands with its joint; of two the nearer one
        const cost =
          Math.min(Math.abs(ab), Math.abs(ab + F.fuge)) +
          Math.abs(F.s - Math.max(0, Math.min(L, s))) * 0.5 +
          Math.abs(t) * 0.15 -
          (bleibt ? 0.5 : 0);
        if (!best || cost < best.cost - 1e-6) {
          const c = lage(F.s, F.fuge + F.d / 2);
          best = { cost, x: c[0], y: c[1], az, H: h, W, F, L: L0 };
        }
      }
    return best;
  }
  // ---------------------------------------------------------------- the walls ----------------------------------------------------------------
  const S = { ms: 0, n: 0 }; // the time measuring took so far, the walls measured
  function mitGitter(W, ruhe, tri) {
    Object.defineProperty(W, 'R', {
      get() {
        if (ruhe.gitter) return ruhe.gitter;
        const t0 = performance.now(),
          T = tri();
        if (!T || !T.length) return null;
        ruhe.gitter = raster(ruhe, T);
        S.n++;
        S.ms = Math.round((S.ms + performance.now() - t0) * 10) / 10;
        return ruhe.gitter;
      },
    });
    return W;
  }
  // a planned house: its walls in its own frame (gbau/gb_bau.js haus: v front, h back, l and r), kept with its construction
  const PLAN = new WeakMap();
  function geplant(it, B) {
    // (natur-haeuser: a wagon, a yurt, a round house, a tree house has no straight wall something could lean on: their outline is only a box round them)
    if ((GBKAT.typ(it.typ) || {}).ganz) return [];
    let P = PLAN.get(B);
    if (!P) {
      const { hx, hy } = B.foot,
        li = GBOEFFREIN.liste(B.o, GBKAT.typ(it.typ)),
        // (a type without a list, a sauna: its door in the front wall)
        L = li
          ? GBOEFFREIN.masse(li, B.o)
          : B.foot.door
            ? [{ w: 'v', a0: B.foot.door[0], a1: B.foot.door[1], s: 0, h: 1.95, tuer: true }]
            : [],
        ops = (w, spiegel, h) =>
          L.filter(q => q.w === w)
            .map(q => ({
              a: spiegel ? h - q.a1 : h + q.a0,
              b: spiegel ? h - q.a0 : h + q.a1,
              s: q.tuer ? ZF : ZF + q.s,
              h: ZF + q.h,
              tuer: !!q.tuer,
            }))
            .sort((p, q) => p.a - q.a);
      P = {
        T: null,
        W: [
          { a: [-hx, hy], b: [hx, hy], n: [0, 1], oeff: ops('v', false, hx) },
          { a: [hx, -hy], b: [-hx, -hy], n: [0, -1], oeff: ops('h', true, hx) },
          { a: [-hx, -hy], b: [-hx, hy], n: [-1, 0], oeff: ops('l', false, hy) },
          { a: [hx, hy], b: [hx, -hy], n: [1, 0], oeff: ops('r', true, hy) },
        ],
      };
      PLAN.set(B, P);
    }
    const a = (it.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a),
      G = ([x, y]) => [it.x + x * c - y * s, it.y + x * s + y * c],
      art = B.o.wand === 'glas' ? 'glas' : 'wand',
      // (a block house: its planks run on 7 cm past the corners – what leans on a wall keeps between them)
      ecke = B.o.wand === 'block' ? 0.06 : 0;
    return P.W.map((w, i) =>
      mitGitter(
        {
          a: G(w.a),
          b: G(w.b),
          n: [w.n[0] * c - w.n[1] * s, w.n[0] * s + w.n[1] * c],
          art,
          oeff: w.oeff,
          ecke,
          ver: !i && B.foot.ver > 0, // its porch lies before the front wall
        },
        w,
        // (its rain barrel counts as if it were as high as a wall: nothing is set into it)
        () =>
          P.T ||
          (P.T = dreiecke(
            B.parts
              .filter(p => p.ph !== 8) // (not its furniture)
              .map(p => (p.m === 'tonne' ? Object.assign({}, p, { c: [p.c[0], p.c[1], 0.85], len: 1.7 }) : p))
              // (and so does its porch: what is built on stands before it, not on its deck)
              .concat(
                B.foot.ver > 0
                  ? [{ t: 'box', a: [-B.foot.hx, B.foot.hx, B.foot.hy, B.foot.hy + B.foot.ver, 0, 1.7] }]
                  : []
              )
          ))
      )
    );
  }
  // ---------------------------------------------------------------- the options ----------------------------------------------------------------
  // what goes with the place a thing stands at (found anew whenever it is laid)
  const ORT_OPT = ['an', 'traufe', 'aufz', 'form', 'fuge', 'warum', 'giebel', 'wirt', 'wn', 'wg', 'dn', 'dg'];
  // the options it was wished with: a width taken back to fit (wn: the wished one, wg: the one given for it) counts as wished
  // too, and so does a depth (dn, dg). wa: a winter garden set down without a width of its own chooses the best one at a gable – and its
  // depth (da) until one is set by hand
  const wunsch = it => {
    const o = GBKAT.opts(it.typ, it.o || {}),
      D = GBKAT.typ(it.typ).def;
    if (o.wn) o.w = o.wn;
    if (o.dn) o.d = o.dn;
    if (it.typ === 'anbau-wintergarten' && !it.id && !(it.o && Number.isFinite(it.o.w))) o.wa = true;
    if (o.wa) {
      o.w = D.w;
      if (o.dg || (!o.wg && o.d === D.d)) {
        o.d = D.d;
        o.da = true;
      }
    }
    return o;
  };
  // the options of a thing laid anew: those of its last place go, its size is the one it was wished with again, those of the new place come
  // (f: optionen(…) | null: it stands free)
  function umgelegt(typ, o, f) {
    const q = GBKAT.opts(typ, o),
      n = Object.assign({}, o);
    if (q.wa) delete n.w;
    if (q.wa && q.dg) delete n.d;
    if (q.wn) n.w = q.wn;
    if (q.dn) n.d = q.dn;
    for (const k of ORT_OPT) delete n[k];
    return Object.assign(n, f || {});
  }
  // the options that go with a place ort() found for a thing wished with o: how it is built there, what was measured
  function optionen(q, o) {
    const { W, F, H } = q,
      r = {
        an: H.key,
        form: F.form,
        fuge: F.fuge,
        traufe: F.traufe || 0,
        aufz: F.aufz || 0,
        warum: F.form === 'frei' ? F.warum : '',
        // (whether the house has a gable where more would fit)
        giebel: F.hin !== 'giebel' && H.W.some(w => w !== W && w.art === 'wand' && w.R && !!first(w.R)),
        wirt: wirt(W.R, W, F.s, F.w, F.d),
        w: F.w,
        d: F.d,
      };
    if (o.wa) Object.assign(r, { wa: true, wg: F.w });
    else if (F.w < o.w - 0.05) Object.assign(r, { wn: o.w, wg: F.w });
    if (o.da) r.dg = F.d;
    else if (F.d < o.d - 0.05) Object.assign(r, { dn: o.d, dg: F.d });
    return r;
  }
  const kasten = P => [
    Math.min(...P.map(p => p[0])),
    Math.max(...P.map(p => p[0])),
    Math.min(...P.map(p => p[1])),
    Math.max(...P.map(p => p[1])),
  ];
  // two convex outlines overlap by more than 2 cm (separating axes)
  function trifft(P, Q) {
    for (const [A, B] of [
      [P, Q],
      [Q, P],
    ])
      for (let i = 0; i < A.length; i++) {
        const a = A[i],
          b = A[(i + 1) % A.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 1e-6) continue;
        const nx = (b[1] - a[1]) / l,
          ny = -(b[0] - a[0]) / l,
          pa = A.map(q => q[0] * nx + q[1] * ny),
          pb = B.map(q => q[0] * nx + q[1] * ny);
        if (Math.min(Math.max(...pa) - Math.min(...pb), Math.max(...pb) - Math.min(...pa)) < 0.02) return false;
      }
    return true;
  }
  // ---------------------------------------------------------------- triangles ----------------------------------------------------------------
  function dreiecke(parts) {
    const T = [],
      eck = (P, F) => {
        for (const f of F) for (let i = 1; i + 1 < f.length; i++) T.push(...P[f[0]], ...P[f[i]], ...P[f[i + 1]]);
      },
      quader = (x0, x1, y0, y1, z0, z1) =>
        eck(
          [
            [x0, y0, z0],
            [x1, y0, z0],
            [x1, y1, z0],
            [x0, y1, z0],
            [x0, y0, z1],
            [x1, y0, z1],
            [x1, y1, z1],
            [x0, y1, z1],
          ],
          [
            [0, 1, 2, 3],
            [4, 5, 6, 7],
            [0, 1, 5, 4],
            [1, 2, 6, 5],
            [2, 3, 7, 6],
            [3, 0, 4, 7],
          ]
        );
    for (const p of parts || []) {
      if (p.t === 'box') quader(...p.a);
      else if (p.t === 'prism') {
        const n = p.poly.length,
          P = [p.a0, p.a1].flatMap(a => p.poly.map(([b, z]) => (p.ax === 'x' ? [a, b, z] : [b, a, z]))),
          F = [p.poly.map((q, i) => i), p.poly.map((q, i) => n + i)];
        for (let i = 0; i < n; i++) F.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
        eck(P, F);
      } else if (p.t === 'pipe') {
        const r = p.r,
          h = p.len / 2,
          q = [r, r, r];
        q[p.ax === 'x' ? 0 : p.ax === 'y' ? 1 : 2] = h;
        quader(
          p.c[0] - q[0],
          p.c[0] + q[0],
          p.c[1] - q[1],
          p.c[1] + q[1],
          p.c[2] - q[2],
          p.half && p.ax !== 'z' ? p.c[2] : p.c[2] + q[2]
        );
      } else if (p.t === 'stab') {
        // a slanted bar: its axis, across it level (or in the plane of its normal n), and square to both
        const d = p.bis.map((v, i) => v - p.von[i]),
          kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
          ei = a => a.map(v => v / (Math.hypot(...a) || 1)),
          x = ei(d),
          q = ei(kr(x, p.n || (Math.abs(x[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]))),
          h = kr(q, x),
          E = [p.von, p.bis].flatMap(c =>
            [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ].map(([a, b]) => c.map((v, i) => v + (q[i] * a * p.q[0]) / 2 + (h[i] * b * p.q[1]) / 2))
          );
        eck(E, [
          [0, 1, 2, 3],
          [4, 5, 6, 7],
          [0, 1, 5, 4],
          [1, 2, 6, 5],
          [2, 3, 7, 6],
          [3, 0, 4, 7],
        ]);
      } else if (p.t === 'ball')
        quader(p.c[0] - p.r, p.c[0] + p.r, p.c[1] - p.r, p.c[1] + p.r, p.c[2] - p.r * p.sz, p.c[2] + p.r * p.sz);
    }
    return Float32Array.from(T);
  }
  return {
    raster,
    unten,
    oben,
    ausladung,
    first,
    artOf,
    wirt,
    formen,
    wahl,
    ort,
    unterDach,
    aufDach,
    dreiecke,
    optionen,
    wunsch,
    umgelegt,
    ORT_OPT,
    kasten,
    trifft,
    mitGitter,
    geplant,
    S,
    dick,
    MASS: { Z, ZMIN, NAH, LUFT, AUF, RINNE, REICH, RUTSCH, FIRST, STEH, ZF, LEER, TUERE },
  };
})();
if (typeof window !== 'undefined') window.GBPASSREIN = GBPASSREIN; // tests and the console
