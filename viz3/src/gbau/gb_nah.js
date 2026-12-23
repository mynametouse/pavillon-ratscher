// ===================== natur-nah 1: what one sees from 30 cm to 1 m on a thing, worked out from its parts – pure (GBNAH) =====================
// Falko, 22.12.2026: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“. From the parts of a building
// (gbau/gb_bau.js: boxes, slanting bars, prisms, stones) this module works out where the small things sit – and only where they belong:
//   screws and nails   where a board really lies on a timber: the parts behind it are searched, one row over each post or rail, as many a
//                      board as its width asks for, none where nothing holds
//   end grain          on every sawn end one can see; drying cracks along thick timbers, worn edges, a drop of resin
//   moss, algae        by the compass: the sun dries a south wall within the hour – there is none; the north side, joints, the foot of a wall,
//                      what faces up and stays damp; lichen on stone and roof, also in the sun
//   dirt               water runs below the ends of a window sill, rust below old nails, splashes at the foot of a wall
//   webs               under eaves, in the angle of a brace, between pales – never in a door's opening or its swing
// A detail: { z: cell of the picture sheet (render/nah_zellen.js), p, n, u: point, normal, direction of its picture's x (thing's frame: x, y, z up),
//   w, h: size (m), a: cover, t: tint [r, g, b] or null, r: seen up to (m), l: layer (0 stains … 4 what lies on top), s: which switch (0 always,
//   2 dew, 3 drops of rain, 4 a snail's morning), me: metal, uv: a part of the cell [u0, v0, u1, v1] in shares of it }.
// A thread of a web: [x0, y0, z0, x1, y1, z1, half its width (mm), half a drop's (mm), distance of the drops (mm)].
// erzeuge() is a generator: the caller takes a few steps per frame (render/nah.js). Same thing, same place → the same details (own random numbers).
import { GBGEL } from './gb_gelaende.js';
export const GBNAH = (() => {
  const HOLZ = new Set([
      'holz',
      'moebel',
      'boden',
      'schal',
      'eiche',
      'liner',
      'gel_palisade',
      'w_holz',
      'w_balken',
      'kiste',
      'gel_pflock',
      'grauholz', // (render/nah_heute.js: weathered boards of today)
    ]),
    LACK = new Set(['fassV', 'fassH', 'trim', 'trimw', 'weiss']),
    STEIN = new Set([
      'beton',
      'platte',
      'klinker',
      'gel_stein1',
      'gel_stein2',
      'gel_stein3',
      'w_stein1',
      'w_stein2',
      'w_stein3',
      'ofenstein',
      'putz',
    ]),
    METALL = new Set(['stahl', 'zink', 'anthrazit', 'zaunpf', 'ofen', 'blechwand']);
  const art = m =>
    HOLZ.has(m)
      ? 'holz'
      : LACK.has(m)
        ? 'lack'
        : STEIN.has(m)
          ? 'stein'
          : METALL.has(m)
            ? 'metall'
            : m.startsWith('dach_')
              ? 'dach'
              : m === 'glas'
                ? 'glas'
                : '';
  const { abs, min, max, hypot, sign, floor, ceil, round, PI } = Math;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    mal = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm = a => {
      const l = hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  const X = [1, 0, 0],
    Y = [0, 1, 0],
    Z = [0, 0, 1];
  // own random numbers: the same for the same key
  function zufall(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    let s = h >>> 0 || 1;
    const f = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    f.r = (a, b) => a + (b - a) * f();
    f.oft = p => f() < p;
    for (let i = 0; i < 4; i++) f();
    return f;
  }
  // ---------------- the compass ----------------
  // a direction of the thing's frame → [east, north] (gb_modus: x runs along az, y to its left)
  const welt = (az, x, y) => {
    const a = (az * PI) / 180,
      s = Math.sin(a),
      c = Math.cos(a);
    return [x * s - y * c, x * c + y * s];
  };
  // how damp a surface stays, 0 … 1. nord: the northern share of its normal (1 due north, −1 due south), oben: the upward share, z: metres over
  // the ground. A wall turned south dries within the hour: 0; east and west a little; near the ground the splash keeps it wet
  function feucht(nord, oben, z) {
    if (oben < -0.35) return 0.15; // an underside: dry
    const wand = clamp((nord + 0.22) / 1.1, 0, 1),
      flach = clamp(0.42 + 0.5 * nord, 0.08, 1), // a slope or a top: north of the ridge damp, south of it dry
      k = clamp((oben - 0.2) / 0.5, 0, 1),
      hoch = z < 0.25 ? 1 : z < 1.1 ? 1 - 0.55 * ((z - 0.25) / 0.85) : max(0.25, 0.45 - 0.1 * (z - 1.1));
    return clamp((wand * (1 - k) + flach * k) * (k > 0.5 ? max(0.6, hoch) : hoch), 0, 1);
  }
  // ---------------- bodies: every part as faces and an inside ----------------
  // a face: { c, n, u, v, hu, hv, f: grain along u ('u') | 'stirn' (a sawn end) | 'v' }
  function koerper(p, i) {
    const K = { i, p, m: p.m, a: art(p.m), bt: p.bt || '', bg: p.bg || '', F: [], ph: p.ph };
    if (!K.a) return null;
    if (p.t === 'box') {
      const [x0, x1, y0, y1, z0, z1] = p.a,
        c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
        h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
      quader(K, c, [X, Y, Z], h, p.g);
    } else if (p.t === 'stab' && !p.rund) {
      const d = [p.bis[0] - p.von[0], p.bis[1] - p.von[1], p.bis[2] - p.von[2]],
        l = hypot(...d) || 1e-3,
        e = mal(d, 1 / l),
        up = p.n || (abs(e[2]) > 0.98 ? X : Z),
        s = norm(cross(e, up)),
        o = cross(s, e);
      quader(K, mal(add(p.von, p.bis), 0.5), [e, s, o], [l / 2, p.q[0] / 2, p.q[1] / 2], 'x');
    } else if (p.t === 'kiste') {
      // a box read back from a merged mesh (render/nah_heute.js): its own axes, how its picture lies
      quader(K, p.c, p.e, p.h, p.g);
      K.nut = p.nut;
      K.farbe = p.farbe;
      if (p.g != null && /^fass/.test(p.m) && K.B > 0.2 && K.L > 0.2) K.tafel = true;
    } else if (p.t === 'prism') prisma(K, p);
    else return null;
    return K;
  }
  function quader(K, c, e, h, g) {
    K.c = c;
    K.e = e;
    K.h = h;
    // the grain: named by the part, else along the longest side
    const lang = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[1] >= h[2] ? 1 : 2,
      dick = min(h[0], h[1], h[2]),
      kd = h.indexOf(dick),
      mitt = 3 - lang - kd;
    let gr = g === 'x' ? 0 : g === 'y' ? 1 : g === 'z' ? 2 : typeof g === 'number' ? g : lang;
    // (a sheet of boards says which way they run; a single timber's grain runs along it whatever its picture)
    const tafel = h[mitt] > 0.17 && dick < 0.03;
    if (!tafel && typeof g !== 'number') gr = lang;
    K.lang = gr;
    K.dick = kd;
    K.tafel = tafel;
    K.L = h[gr] * 2;
    K.D = dick * 2;
    K.B = h[3 - gr - kd] * 2;
    K.r = hypot(...h);
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        const n = mal(e[a], s),
          o1 = a === gr ? (a + 1) % 3 : gr,
          o2 = 3 - a - o1;
        K.F.push({ c: add(c, n, h[a]), n, u: e[o1], v: e[o2], hu: h[o1], hv: h[o2], stirn: a === gr, breit: a === kd });
      }
    K.drin = q => {
      const d = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
      return abs(dot(d, e[0])) < h[0] && abs(dot(d, e[1])) < h[1] && abs(dot(d, e[2])) < h[2];
    };
  }
  // a cross-section drawn out along x or y: rafters, braces, roofs, gables
  function prisma(K, p) {
    const V = (a, b, z) => (p.ax === 'x' ? [a, b, z] : [b, a, z]),
      A = p.ax === 'x' ? X : Y,
      P = p.poly,
      n = P.length,
      am = (p.a0 + p.a1) / 2,
      ha = (p.a1 - p.a0) / 2;
    let fl = 0,
      cb = 0,
      cz = 0,
      best = 0,
      lang = [1, 0];
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        w = a[0] * b[1] - b[0] * a[1],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      fl += w;
      cb += (a[0] + b[0]) * w;
      cz += (a[1] + b[1]) * w;
      if (l > best) {
        best = l;
        lang = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      }
    }
    if (abs(fl) < 1e-9) return;
    cb /= 3 * fl;
    cz /= 3 * fl;
    const dreh = fl > 0 ? 1 : -1,
      balken = ha * 2 < 0.2; // a timber with its grain along the slope; otherwise boards or a covering that run along the axis
    let dick = 1e9;
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-4) continue;
      const nb = ((b[1] - a[1]) / l) * dreh,
        nz = (-(b[0] - a[0]) / l) * dreh,
        d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        stirn = balken && abs(d[0] * lang[0] + d[1] * lang[1]) < 0.94,
        nn = V(0, nb, nz),
        ax = V(0, d[0], d[1]);
      K.F.push({
        c: V(am, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
        n: nn,
        u: stirn || !balken ? A : ax,
        v: stirn || !balken ? ax : A,
        hu: stirn || !balken ? ha : l / 2,
        hv: stirn || !balken ? l / 2 : ha,
        stirn,
        breit: !stirn,
      });
      dick = min(dick, l);
    }
    for (const s of [-1, 1]) {
      // the two flat ends: the timber's side faces (its grain along the slope) – as the rectangle along the longest edge
      let q0 = 1e9,
        q1 = -1e9,
        r0 = 1e9,
        r1 = -1e9;
      const qu = [-lang[1], lang[0]];
      for (const [b, z] of P) {
        const q = (b - cb) * lang[0] + (z - cz) * lang[1],
          r = (b - cb) * qu[0] + (z - cz) * qu[1];
        q0 = min(q0, q);
        q1 = max(q1, q);
        r0 = min(r0, r);
        r1 = max(r1, r);
      }
      const qm = (q0 + q1) / 2,
        rm = (r0 + r1) / 2;
      K.F.push({
        c: V(s > 0 ? p.a1 : p.a0, cb + lang[0] * qm + qu[0] * rm, cz + lang[1] * qm + qu[1] * rm),
        n: mal(A, s),
        u: V(0, lang[0], lang[1]),
        v: V(0, qu[0], qu[1]),
        hu: (q1 - q0) / 2,
        hv: (r1 - r0) / 2,
        stirn: !balken,
        kappe: true,
        brett: balken && ha < 0.024,
      });
      K.B = r1 - r0;
    }
    K.balken = balken;
    K.achse = balken ? V(0, lang[0], lang[1]) : A;
    K.c = V(am, cb, cz);
    K.L = balken ? best : ha * 2;
    K.D = min(ha * 2, dick);
    K.r = hypot(ha, best);
    K.drin = q => {
      const a = p.ax === 'x' ? q[0] : q[1],
        b = p.ax === 'x' ? q[1] : q[0],
        z = q[2];
      if (a <= p.a0 || a >= p.a1) return false;
      let c = false;
      for (let i = 0, j = n - 1; i < n; j = i++)
        if (P[i][1] > z !== P[j][1] > z && b < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
          c = !c;
      return c;
    };
  }
  // ---------------- which bodies are near a point: a grid of 30 cm ----------------
  function gitter(L) {
    const C = 0.3,
      G = new Map(),
      key = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512);
    for (const K of L) {
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (const f of K.F)
        for (const su of [-1, 1])
          for (const sv of [-1, 1])
            for (let k = 0; k < 3; k++) {
              const q = f.c[k] + f.u[k] * f.hu * su + f.v[k] * f.hv * sv;
              if (q < lo[k]) lo[k] = q;
              if (q > hi[k]) hi[k] = q;
            }
      K.lo = lo;
      K.hi = hi;
      for (let a = floor((lo[0] - 0.02) / C); a <= floor((hi[0] + 0.02) / C); a++)
        for (let b = floor((lo[1] - 0.02) / C); b <= floor((hi[1] + 0.02) / C); b++)
          for (let c = floor((lo[2] - 0.02) / C); c <= floor((hi[2] + 0.02) / C); c++) {
            const k = key(a, b, c);
            let l = G.get(k);
            if (!l) G.set(k, (l = []));
            l.push(K);
          }
    }
    const leer = [];
    return {
      bei: q => G.get(key(floor(q[0] / C), floor(q[1] / C), floor(q[2] / C))) || leer,
      // the first body a point lies in (but not ohne)
      in(q, ohne) {
        for (const K of this.bei(q)) if (K !== ohne && K.drin(q)) return K;
        return null;
      },
    };
  }
  // the seams of the boards in the pictures (measured in tex/*_col): where one board ends across the grain, metres in the thing's frame
  const NUTEN = {
    fassV: 1.8 / 21,
    fassH: 1.8 / 21,
    schal: 1.8 / 21,
    moebel: 1.89 / 13,
    holz: 1.89 / 13,
    boden: [0.001, 0.122, 0.241, 0.35, 0.458, 0.56, 0.662, 0.774, 0.883, 1.001],
  };
  // the boards of a sheet between a and b (across the grain): [[from, to] …]
  // nut: { o: the picture's coordinate at the middle of a..b, s: which way it grows } when it is not the thing's own
  function bretter(m, a, b, nut = null) {
    if (nut) {
      const h = (b - a) / 2,
        c = (a + b) / 2;
      return bretter(m, nut.o - h, nut.o + h).map(([p, q]) =>
        nut.s > 0 ? [c + p - nut.o, c + q - nut.o] : [c - (q - nut.o), c - (p - nut.o)]
      );
    }
    const N = NUTEN[m],
      out = [];
    if (!N) return [[a, b]];
    const S = [];
    if (Array.isArray(N))
      for (let k = floor(a) - 1; k <= ceil(b); k++) for (let i = 0; i < N.length - 1; i++) S.push(k + N[i]);
    else for (let k = floor(a / N); k <= ceil(b / N) + 1; k++) S.push(k * N);
    for (let i = 0; i + 1 < S.length; i++) {
      const p = max(a, S[i]),
        q = min(b, S[i + 1]);
      if (q - p > 0.025) out.push([p, q]);
    }
    return out;
  }
  // ---------------- screws and nails: only where wood lies on wood ----------------
  // for a board (or a sheet of boards) and one of its broad faces: what holds it from behind, and the places of the fasteners
  // → [{ q: point on the face, K: the timber behind, l, b: where that is along and across the board, reihe: 1 for a row along it }]
  function halt(K, f, G, T, L) {
    const out = [],
      n = f.n;
    // across: the direction over the boards' width, along: their grain
    const lang = f.u,
      quer = f.v,
      hl = f.hu,
      hq = f.hv,
      D = K.D;
    // timbers behind: what reaches into the 3 cm at the board's back (a post may be let into it, other boards may lie between)
    const R = [0, 1, 2].map(k => abs(lang[k]) * hl + abs(quer[k]) * hq),
      m0 = add(f.c, n, -(D + 0.015)),
      cand = [];
    for (const B of L) {
      if (B === K || !T(B)) continue;
      let ja = true;
      for (let k = 0; k < 3 && ja; k++) {
        const r = R[k] + abs(n[k]) * 0.018;
        ja = B.lo[k] < m0[k] + r && B.hi[k] > m0[k] - r;
      }
      if (ja) cand.push(B);
    }
    for (const B of cand) {
      // the timber's run seen on the board's face: its long axis
      const ax = B.achse || B.e[B.lang],
        al = dot(ax, lang),
        aq = dot(ax, quer),
        an = abs(dot(ax, n));
      const laengs = abs(al) > abs(aq); // the timber runs along the board
      // the rectangle where both overlap, in the face's coordinates
      let l0 = 1e9,
        l1 = -1e9,
        q0 = 1e9,
        q1 = -1e9,
        t0 = 1e9,
        t1 = -1e9;
      for (const e of B.F)
        for (const su of [-1, 1])
          for (const sv of [-1, 1]) {
            const w = add(add(e.c, e.u, e.hu * su), e.v, e.hv * sv),
              d = [w[0] - f.c[0], w[1] - f.c[1], w[2] - f.c[2]],
              tief = -dot(d, n),
              a = dot(d, lang),
              b = dot(d, quer);
            t0 = min(t0, tief);
            t1 = max(t1, tief);
            l0 = min(l0, a);
            l1 = max(l1, a);
            q0 = min(q0, b);
            q1 = max(q1, b);
          }
      // it begins at the board's back, at most the thickness of another board behind it, and goes on far enough to hold a screw
      if (t0 > D + 0.03 || t1 < D + 0.015 || t0 < -0.02) continue;
      // (between them there is wood, not air)
      if (t0 > D + 0.006) {
        const zw = add(
            add(
              add(f.c, lang, clamp((l0 + l1) / 2, -hl + 0.01, hl - 0.01)),
              quer,
              clamp((q0 + q1) / 2, -hq + 0.01, hq - 0.01)
            ),
            n,
            -(D + t0) / 2
          ),
          Q = G.in(zw, K);
        if (!Q || (Q.a !== 'holz' && Q.a !== 'lack')) continue;
      }
      l0 = max(l0, -hl);
      l1 = min(l1, hl);
      q0 = max(q0, -hq);
      q1 = min(q1, hq);
      if (l1 - l0 < 0.012 || q1 - q0 < 0.012) continue;
      // one row over the timber's middle, clear of the board's ends
      const rand = min(0.018, (hl * 2) / 5);
      if (!laengs || an > 0.5) {
        const m = clamp((l0 + l1) / 2, -hl + rand, hl - rand);
        if (m < l0 || m > l1) continue;
        // the boards of a sheet lie where its picture has them (the seams are counted from the thing's origin)
        const o = dot(f.c, quer),
          BR = K.tafel ? bretter(K.m, o - hq, o + hq).map(([a, b]) => [a - o, b - o]) : [[-hq, hq]];
        for (const [a, b] of BR) {
          const br = b - a,
            wo =
              br < 0.075
                ? [0.5]
                : br < 0.095 && K.tafel
                  ? [0.5]
                  : br < 0.24
                    ? [min(0.24, 0.02 / br + 0.05), 1 - min(0.24, 0.02 / br + 0.05)]
                    : [0.12, 0.5, 0.88];
          for (const w of wo) {
            const s = a + br * w;
            if (s > q0 + 0.004 && s < q1 - 0.004) out.push({ l: m, q: s, K: B, reihe: 0 });
          }
        }
      } else {
        const m = (q0 + q1) / 2,
          len = l1 - l0,
          k = max(1, round((len - 0.08) / 0.42));
        for (let i = 0; i <= k; i++) out.push({ l: l0 + 0.04 + ((len - 0.08) * i) / k, q: m, K: B, reihe: 1 });
      }
    }
    // (a slanting timber fills only part of its box: ask at the very place)
    return out
      .map(e => ({ q: add(add(f.c, lang, e.l), quer, e.q), K: e.K, l: e.l, b: e.q, reihe: e.reihe }))
      .filter(e => [0.008, 0.016, 0.026, 0.036, 0.046].some(t => e.K.drin(add(e.q, n, -(D + t)))));
  }
  // ---------------- the whole: a generator, a few steps a frame ----------------
  // B: what GBBAU.build gives (parts, doors, foot, o); o: { az, alter: 0 … 1 (0 new, 1 thirty years), monat 0 … 11, key }
  function* erzeuge(B, o = {}) {
    const az = o.az || 0,
      alter = o.alter == null ? { neu: 0.4, grau: 0.75, moos: 1 }[(B.o && B.o.alter) || 'neu'] || 0.4 : o.alter,
      key = o.key || B.typ || 'nah',
      rnd = zufall(key),
      D = [],
      F = [],
      W = [], // brackets, hangers, hinges: { t: 'winkel' …, p, n, u, w, h }
      netze = [], // where the webs hang: { c: the hub, n: the way it faces }
      aus = { D, F, W, netze, n: { schrauben: 0, hirn: 0, moos: 0, netze: 0 } };
    const L = [];
    for (let i = 0; i < B.parts.length; i++) {
      const K = koerper(B.parts[i], i);
      if (K && K.F.length) L.push(K);
      if (i % 60 === 59) yield aus;
    }
    const G = gitter(L);
    yield aus;
    const nord = n => welt(az, n[0], n[1])[1],
      // is the face open to the air at this point (nothing within d metres before it)
      frei = (q, n, K, d = 0.006) => !G.in(add(q, n, d), K),
      // (right on it as well: a casing may lie two millimetres proud over a batten and hide what is on it)
      weg = (q, n, K) => frei(q, n, K, 0.0012) && frei(q, n, K, 0.006) && frei(q, n, K, 0.03),
      // outside or in a room: a point under a roof with walls round it counts as inside (houses only)
      foot = B.foot || {},
      haus = B.facts && B.facts.geschlossen,
      drinnen = o.drinnen || (q => haus && abs(q[0]) < foot.hx - 0.03 && abs(q[1]) < foot.hy - 0.03 && q[2] > 0.12),
      tueren = (B.doors || []).map(d => ({
        d,
        x: d.ay ? d.x : d.x + (d.dir * d.w) / 2,
        y: d.ay ? d.y + (d.dir * d.w) / 2 : d.y,
        r: d.w,
      }));
    // ---- fasteners ----
    const traegt = K => (K.a === 'holz' || K.a === 'lack') && !K.tafel && K.D > 0.026,
      gitterS = new Map(),
      zelle = q => floor(q[0] / 0.03) * 73856093 + floor(q[1] / 0.03) * 19349663 + floor(q[2] / 0.03) * 83492791,
      // another head within 3 cm? (two timbers side by side behind one board take one row)
      eng = q => {
        for (let a = -1; a < 2; a++)
          for (let b = -1; b < 2; b++)
            for (let c = -1; c < 2; c++)
              for (const p of gitterS.get(zelle([q[0] + a * 0.03, q[1] + b * 0.03, q[2] + c * 0.03])) || [])
                if (hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.03) return true;
        return false;
      },
      // room for a head: open round it, on this board all round
      platz = (q, f, K) => {
        for (const [a, b] of [
          [0, 0],
          [0.0065, 0],
          [-0.0065, 0],
          [0, 0.0065],
          [0, -0.0065],
        ]) {
          const w = add(add(q, f.u, a), f.v, b);
          if (!frei(w, f.n, K, 0.0012) || !frei(w, f.n, K, 0.006) || !K.drin(add(w, f.n, -0.004))) return false;
        }
        return frei(q, f.n, K, 0.012) && frei(q, f.n, K, 0.03);
      };
    let k = 0;
    for (const K of L) {
      if (++k % 5 === 0) yield aus;
      if (K.a !== 'holz' && K.a !== 'lack') continue;
      if (K.D > 0.046 || !(K.B >= 0.028) || K.L < 0.1 || (!K.e && !K.balken)) continue; // boards, laths, pales, sheets of boards
      if (/Fensterrahmen|Innenbrett|Kasten|Fensterbrett/.test(K.bt)) continue;
      for (const f of K.F) {
        if (K.e ? !f.breit : !f.brett) continue;
        if (K.m === 'schal' && K.D < 0.008) continue; // the inner side of a cladding: the same boards, nailed from outside
        if (f.n[2] > 0.9 && /^Möbelleiste/.test(K.bt)) continue; // the slats of a table or a bench are screwed from below, unseen
        const innen = drinnen(f.c),
          // (a row along the board first: what crosses it close to one of its heads needs none of its own)
          S = halt(K, f, G, traegt, L).sort((a, b) => b.reihe - a.reihe),
          sitzt = [],
          weit = min(0.2, K.L * 0.35);
        let w0 = 0;
        if (S.length > 24) yield aus;
        for (const s of S) {
          if (++w0 % 24 === 0) yield aus; // (a deck is one sheet with hundreds of heads)
          const j = 0.0016,
            q = add(add(s.q, f.u, rnd.r(-j, j) * 2), f.v, rnd.r(-j, j));
          if (sitzt.some(e => abs(e.b - s.b) < 0.03 && abs(e.l - s.l) < weit)) continue;
          if (eng(q) || !platz(q, f, K)) continue;
          sitzt.push(s);
          const zk = zelle(q);
          if (!gitterS.has(zk)) gitterS.set(zk, []);
          gitterS.get(zk).push(q);
          // one kind for the whole thing: outside screws of stainless steel, in a room yellow ones, an old thing has nails that rust
          const alt = alter > 0.85,
            z = alt ? 'nagelalt' : innen ? 'kreuz' : 'torx',
            g = (z === 'nagelalt' ? 0.0138 : z === 'kreuz' ? 0.0135 : 0.0155) * (K.B < 0.05 ? 0.86 : 1),
            w = rnd() * 2 * PI,
            d = add(mal(f.u, Math.cos(w)), f.v, Math.sin(w));
          D.push({
            z,
            p: q,
            n: f.n,
            u: d,
            w: g,
            h: g,
            a: 1,
            t: innen ? [0.8, 0.8, 0.8] : null,
            r: 3.8,
            l: 3,
            me: z === 'nagelalt' ? 0.1 : 0.3,
          });
          aus.n.schrauben++;
          // rust runs from old nails, on a wall and outside
          if (!innen && abs(f.n[2]) < 0.3 && rnd.oft(alt ? 0.6 : 0.03)) {
            const h = rnd.r(0.03, 0.11) * (alt ? 1.2 : 0.7);
            D.push({
              z: rnd.oft(0.5) ? 'rost1' : 'rost2',
              p: add(q, Z, -h / 2 - 0.002),
              n: f.n,
              u: norm(cross(Z, f.n)),
              w: 0.013 + rnd() * 0.01,
              h,
              a: rnd.r(0.35, 0.8) * (alt ? 1 : 0.6),
              r: 3.6,
              l: 2,
            });
          }
        }
      }
    }
    yield* beschlaege(L, G, D, W, aus, zufall(key + ':b'), { frei, haus });
    if (o.heute) yield* wandnaegel(L, D, aus, zufall(key + ':n'), { platz, drinnen, alter });
    yield aus;
    // ---- sawn ends, cracks, worn edges, resin ----
    k = 0;
    for (const K of L) {
      if (++k % 16 === 0) yield aus;
      // the boarding of a room is plain in its picture: knots, one or two a board, in the boards' middles, not on their joints
      if (K.tafel && K.m === 'schal')
        for (const f of K.F) {
          if (!f.breit || !drinnen(add(f.c, f.n, 0.05))) continue;
          const o = dot(f.c, f.v),
            BR = bretter(K.m, o - f.hv, o + f.hv);
          for (let i = min(60, f.hu * f.hv * 4 * 3.2 + rnd()) | 0; i > 0 && BR.length; i--) {
            const [a, b] = BR[floor(rnd() * BR.length)],
              g = min(rnd.r(0.02, 0.048), (b - a) * 0.8),
              q = add(
                add(f.c, f.u, rnd.r(-1, 1) * (f.hu - 0.04)),
                f.v,
                (a + b) / 2 - o + rnd.r(-0.2, 0.2) * (b - a - g)
              );
            if (g < 0.014 || !weg(q, f.n, K)) continue;
            D.push({
              z: 'ast',
              p: q,
              n: f.n,
              u: mal(f.u, rnd.oft(0.5) ? 1 : -1),
              w: g * rnd.r(1, 1.5),
              h: g,
              a: rnd.r(0.55, 0.9),
              t: null,
              r: 4.6,
              l: 1,
            });
          }
          yield aus;
        }
      if (K.a !== 'holz' || (K.tafel && K.m !== 'boden')) continue;
      const grau = K.m === 'boden' || K.m === 'gel_palisade' || K.m === 'grauholz';
      for (const f of K.F) {
        if (f.stirn && !K.tafel && !f.kappe) {
          const w = f.hu * 2,
            h = f.hv * 2;
          if (w < 0.012 || h < 0.012 || w > 0.4 || h > 0.4 || (f.n[2] < -0.5 && f.c[2] < 0.35)) continue;
          // open in its middle and near two of its corners, or it is no end one sees
          let n = 0;
          for (const [a, b] of [
            [0, 0],
            [0.7, 0.6],
            [-0.7, -0.6],
          ])
            if (frei(add(add(f.c, f.u, f.hu * a), f.v, f.hv * b), f.n, K, 0.005)) n++;
          if (n < 2) continue;
          // the pith lies somewhere: under a squared timber's middle or far beside a board's – a window into the big picture of a trunk
          const bz = 0.16,
            wu = min(0.992, w / bz), // (never over the cell's border: the next picture begins there)
            wv = min(0.992, h / bz),
            kern = min(w, h) > 0.065,
            // (a thin board was sawn beside the pith: its middle at least 5 cm from it, where no crack of the heart reaches)
            weit = rnd.oft(0.5) ? rnd.r(0.09, 0.17) : rnd.r(0.83, 0.91),
            cu = kern ? 0.5 + rnd.r(-0.16, 0.16) : w >= h ? rnd.r(0.18, 0.82) : weit,
            cv = kern ? 0.5 + rnd.r(-0.16, 0.16) : w >= h ? weit : rnd.r(0.18, 0.82),
            u0 = clamp(cu - wu / 2, 0.004, 0.996 - wu),
            v0 = clamp(cv - wv / 2, 0.004, 0.996 - wv),
            hell = rnd.r(0.86, 1.06) * (drinnen(f.c) ? 0.95 : 1 - 0.18 * alter),
            t = grau
              ? [0.56 * hell, 0.55 * hell, 0.55 * hell]
              : K.m === 'holz'
                ? [0.8 * hell, 0.71 * hell * rnd.r(0.95, 1), 0.6 * hell * rnd.r(0.9, 1)]
                : [0.92 * hell, 0.85 * hell * rnd.r(0.95, 1), 0.76 * hell * rnd.r(0.9, 1)];
          D.push({
            z: 'hirn',
            p: f.c,
            n: f.n,
            u: f.u,
            w: w - 0.0016,
            h: h - 0.0016,
            a: 1,
            t,
            r: 7,
            l: 1,
            uv: [u0, v0, u0 + wu, v0 + wv],
          });
          aus.n.hirn++;
          continue;
        }
        if (f.stirn || f.hu < 0.09 || f.hv < 0.014) continue;
        const flaeche = f.hu * f.hv * 4;
        // drying cracks: thick timbers, along the grain, one or two a face, none across an edge
        if (min(K.D, f.hv * 2) > 0.055 && f.hu > 0.25 && !K.tafel) {
          const N = rnd.oft(0.7) ? (f.hu > 0.8 && rnd.oft(0.5) ? 2 : 1) : 0;
          for (let i = 0; i < N; i++) {
            // (a brace is short and thin: a hand's length at most)
            const l = K.balken ? min(f.hu * 0.6, rnd.r(0.12, 0.28)) : min(f.hu * 1.5, rnd.r(0.16, 0.62)),
              a = rnd.r(-f.hu + l / 2 + 0.03, f.hu - l / 2 - 0.03),
              b = rnd.r(-0.42, 0.42) * f.hv,
              q = add(add(f.c, f.u, a), f.v, b);
            if (!weg(q, f.n, K) || !weg(add(q, f.u, l * 0.4), f.n, K) || !weg(add(q, f.u, -l * 0.4), f.n, K)) continue;
            D.push({
              z: rnd.oft(0.5) ? 'riss1' : 'riss2',
              p: q,
              n: f.n,
              u: mal(f.u, rnd.oft(0.5) ? 1 : -1),
              w: l,
              h: min(K.balken ? 0.015 : 0.021, f.hv),
              a: 0.88,
              r: 5,
              l: 1,
            });
          }
        } else if (K.m === 'boden' && K.tafel && f.n[2] > 0.9) {
          // a deck: small cracks at the boards' ends and here and there
          const N = min(40, round(flaeche * 2.2));
          for (let i = 0; i < N; i++) {
            const am = rnd.oft(0.5),
              l = rnd.r(0.08, 0.24),
              a = am ? (rnd.oft(0.5) ? 1 : -1) * (f.hu - l / 2 - 0.002) : rnd.r(-f.hu + l, f.hu - l),
              BR = bretter(K.m, dot(f.c, f.v) - f.hv, dot(f.c, f.v) + f.hv),
              br = BR[floor(rnd() * BR.length)],
              q = add(add(f.c, f.u, a), f.v, br[0] + (br[1] - br[0]) * rnd.r(0.25, 0.75) - dot(f.c, f.v));
            if (weg(q, f.n, K))
              D.push({ z: 'riss2', p: q, n: f.n, u: mal(f.u, a > 0 ? -1 : 1), w: l, h: 0.02, a: 0.8, r: 4, l: 1 });
          }
        }
        // resin on fresh timber, now and then
        if (K.m === 'holz' && f.hv > 0.03 && abs(f.n[2]) < 0.5 && rnd.oft(0.09 * (1 - alter * 0.6))) {
          const q = add(add(f.c, f.u, rnd.r(-0.85, 0.85) * f.hu), f.v, rnd.r(-0.6, 0.6) * f.hv);
          if (weg(q, f.n, K))
            D.push({ z: 'harz', p: q, n: f.n, u: norm(cross(Z, f.n)), w: 0.013, h: 0.013, a: 1, r: 2.6, l: 3 });
        }
      }
      // worn long edges: a light, broken line where two open faces meet (furniture, posts, rails one touches)
      if (K.e && !K.tafel && K.D > 0.018 && K.L > 0.25 && K.L < 6) kante(K, D, rnd, weg, alter, grau);
    }
    yield aus;
    yield* wetter(L, G, D, aus, zufall(key + ':w'), {
      az,
      alter,
      nord,
      weg,
      frei,
      drinnen,
      B,
      monat: o.monat == null ? 5 : o.monat,
    });
    yield* weben(L, G, F, D, aus, zufall(key + ':s'), {
      az,
      alter,
      nord,
      weg,
      frei,
      drinnen,
      tueren,
      B,
      monat: o.monat == null ? 5 : o.monat,
    });
    return aus;
  }
  // ---------------- what a carpenter screws on: post shoes, angle brackets, joist hangers, pegs in the braces ----------------
  // a plate of metal: { c, e: [three axes], h: [half sizes] } into W (render/nah.js makes one small mesh of them), its screws into D
  function* beschlaege(L, G, D, W, aus, rnd, { frei, haus }) {
    const waag = K => {
        const a = K.achse || (K.e && K.e[K.lang]);
        return a && abs(a[2]) < 0.35 ? a : null;
      },
      kopf = (z, p, n, u, g, t = null) => {
        const w = rnd() * 2 * PI;
        D.push({
          z,
          p,
          n,
          u: add(mal(u, Math.cos(w)), cross(n, u), Math.sin(w)),
          w: g,
          h: g,
          a: 1,
          t,
          r: 4.6,
          l: 3,
          me: 0.3,
          be: 1, // on a plate
        });
      },
      platte = (c, e, h) => W.push({ c, e, h }),
      // a post one can walk round: open on three sides at least at half its height
      freistehend = K =>
        K.F.filter(f => !f.stirn && frei(add(f.c, Z, -0.05), f.n, K, 0.05) && frei(add(f.c, Z, 0.25), f.n, K, 0.05))
          .length > 2;
    let k = 0;
    for (const K of L) {
      if (++k % 14 === 0) yield aus;
      if ((K.a !== 'holz' && K.a !== 'lack') || K.tafel) continue;
      // ---- upright posts that stand free (not the studs in a house's wall) ----
      if (
        K.e &&
        abs(K.e[K.lang][2]) > 0.99 &&
        K.D > 0.064 &&
        K.D < 0.24 &&
        K.L > 0.9 &&
        !(haus && !/Veranda/.test(K.bt)) &&
        freistehend(K)
      ) {
        const oben = K.e[K.lang][2] > 0 ? K.e[K.lang] : mal(K.e[K.lang], -1),
          a = (K.lang + 1) % 3,
          b = (K.lang + 2) % 3,
          kopfp = add(K.c, oben, K.h[K.lang]),
          fuss = add(K.c, oben, -K.h[K.lang]),
          B = G.in(add(kopfp, oben, 0.012), K),
          F = G.in(add(fuss, oben, -0.012), K);
        // on concrete: a steel shoe, two cheeks with a bolt through each
        if (F && F.a === 'stein') {
          const q = rnd.oft(0.5) ? a : b,
            o = q === a ? b : a;
          platte(add(fuss, oben, 0.0025), [K.e[q], K.e[o], oben], [K.h[q] + 0.012, K.h[o] + 0.006, 0.0025]);
          for (const s of [-1, 1]) {
            const n = mal(K.e[q], s),
              m = add(add(fuss, oben, 0.062), n, K.h[q] + 0.002);
            if (!frei(add(m, n, 0.004), n, K, 0.004)) continue;
            platte(m, [n, K.e[o], oben], [0.002, min(0.03, K.h[o] * 0.7), 0.058]);
            for (const z of [-0.022, 0.03]) kopf('bolzen', add(add(m, oben, z), n, 0.0045), n, K.e[o], 0.03);
          }
        }
        // a beam lies on it: brackets in the two corners below the beam, where no brace is in the way
        const r = B && (B.a === 'holz' || B.a === 'lack') ? waag(B) : null;
        if (r) {
          const q = abs(dot(r, K.e[a])) > 0.98 ? a : abs(dot(r, K.e[b])) > 0.98 ? b : -1;
          if (q >= 0) {
            const o = q === a ? b : a;
            for (const s of [-1, 1]) {
              const n = mal(K.e[q], s),
                w = K.e[o],
                ecke = add(kopfp, n, K.h[q]);
              // (the beam goes on over the corner; nothing in it, and no brace that does the same work already: it crosses the corner's diagonal)
              if (
                [0.12, 0.17, 0.22, 0.27, 0.32, 0.37, 0.42].some(t => {
                  const Q = G.in(add(add(ecke, n, t), oben, -t), null);
                  return Q && /Kopfband|Strebe/.test(Q.bt);
                })
              )
                continue;
              if (
                !B.drin(add(add(ecke, n, 0.07), oben, 0.01)) ||
                G.in(add(add(ecke, n, 0.03), oben, -0.03), null) ||
                G.in(add(add(ecke, n, 0.012), oben, -0.07), null)
              )
                continue;
              const br = min(0.02, K.h[o] * 0.62);
              platte(add(add(ecke, oben, -0.045), n, 0.00125), [n, w, oben], [0.00125, br, 0.045]);
              platte(add(add(ecke, oben, -0.00125), n, 0.045), [n, w, oben], [0.045, br, 0.00125]);
              // its rib
              const d1 = norm(add(n, oben, 1));
              platte(
                add(add(ecke, oben, -0.012), n, 0.012),
                [d1, w, norm(add(n, oben, -1))],
                [0.0012, br * 0.3, 0.016]
              );
              [
                [-0.024, 0.5],
                [-0.05, -0.5],
                [-0.077, 0.45],
              ].forEach(([z, y]) => {
                kopf('torx', add(add(add(ecke, oben, z), w, y * br), n, 0.0032), n, w, 0.0105);
                kopf('torx', add(add(add(ecke, n, -z), w, -y * br), oben, -0.0032), mal(oben, -1), w, 0.0105);
              });
            }
          }
        }
      }
      // ---- a level timber whose end meets the side of another one: a hanger (floors and roofs only, not the rails of a wall) ----
      if (K.e && waag(K) && abs(K.e[K.lang][2]) < 0.02 && K.D > 0.035 && !haus) {
        const e = K.e[K.lang],
          hoch = K.e.findIndex((q, i) => i !== K.lang && abs(q[2]) > 0.98);
        if (hoch >= 0 && K.h[hoch] > 0.042) {
          const quer = 3 - K.lang - hoch;
          for (const s of [-1, 1]) {
            const n = mal(e, s),
              ende = add(K.c, n, K.h[K.lang]),
              T = G.in(add(ende, n, 0.012), K);
            if (!T || T.a !== 'holz' || T.D < 0.035 || !waag(T) || abs(dot(waag(T), e)) > 0.2) continue;
            const hh = K.h[hoch] * 0.72,
              m = add(ende, Z, -K.h[hoch] + hh);
            for (const t of [-1, 1]) {
              const w = mal(K.e[quer], t),
                c1 = add(add(m, w, K.h[quer] + 0.001), n, -0.026);
              if (!frei(c1, w, K, 0.004)) continue;
              platte(c1, [n, w, Z], [0.026, 0.001, hh]);
              const c2 = add(add(m, w, K.h[quer] + 0.018), n, -0.001);
              if (T.drin(add(c2, n, 0.006))) platte(c2, [n, w, Z], [0.001, 0.018, hh]);
              for (const z of [-0.6, 0, 0.6]) {
                kopf('nagel', add(add(c1, Z, z * hh), w, 0.0018), w, Z, 0.008);
                if (T.drin(add(c2, n, 0.006)))
                  kopf('nagel', add(add(c2, Z, z * hh + 0.008), n, -0.0018), mal(n, -1), Z, 0.008);
              }
            }
          }
        }
      }
      // ---- a brace: tenon and mortise, held by a peg through the post and one through the beam ----
      if (K.balken && /Kopfband|Strebe/.test(K.bt)) {
        for (const s of [-1, 1]) {
          const r = mal(K.achse, s),
            E = add(K.c, r, K.L * 0.5 - 0.02),
            T = G.in(add(E, r, 0.05), K);
          if (!T || !T.e) continue;
          const A = K.p.ax === 'x' ? X : Y,
            i = T.e.findIndex(q => abs(dot(q, A)) > 0.98);
          if (i < 0) continue;
          for (const t of [-1, 1]) {
            const n = mal(A, t),
              q0 = add(E, r, 0.052),
              q = add(q0, n, dot(T.c, n) + T.h[i] - dot(q0, n));
            if (!T.drin(add(q, n, -0.004)) || !frei(q, n, T, 0.005)) continue;
            D.push({
              z: 'dollen',
              p: q,
              n,
              u: norm(cross(Z, n)),
              w: 0.0215,
              h: 0.0215,
              a: 1,
              t: [rnd.r(0.8, 1), rnd.r(0.74, 0.95), rnd.r(0.7, 0.9)],
              r: 5,
              l: 3,
            });
          }
        }
      }
    }
    yield aus;
  }
  // the cladding of a house of today is one box a wall, its frame is not modelled: studs stand every 62 cm (counted along the wall, so that the row
  // goes on over the openings), rails every 80 cm of height, both at the edges of each piece – painted over with the boards, some bleeding rust
  function* wandnaegel(L, D, aus, rnd, { platz, drinnen, alter }) {
    for (const K of L) {
      if (!K.tafel || (K.m !== 'fassV' && K.m !== 'fassH') || !K.e) continue;
      yield;
      for (const f of K.F) {
        if (!f.breit || abs(f.n[2]) > 0.3) continue;
        const senk = abs(f.u[2]) > 0.5; // the boards stand upright: rails hold them
        if (drinnen(add(f.c, f.n, 0.05))) continue;
        const o = dot(f.c, f.u),
          st = senk ? 0.8 : 0.62,
          R = [-f.hu + 0.045, f.hu - 0.045];
        for (let k = ceil((o - f.hu + 0.2) / st); k * st < o + f.hu - 0.2; k++) R.push(k * st - o);
        const BR = bretter(K.m, -f.hv, f.hv, K.nut),
          t = K.farbe ? K.farbe.map(v => clamp(v * 1.05, 0.05, 1.6)) : [1, 1, 1];
        for (const r of R)
          for (const [a, b] of BR) {
            if (b - a < 0.05 || abs(r) > f.hu) continue;
            const q = add(add(f.c, f.u, r + rnd.r(-0.004, 0.004)), f.v, (a + b) / 2 + rnd.r(-0.004, 0.004));
            if (!platz(q, f, K)) continue;
            D.push({ z: 'nagel', p: q, n: f.n, u: f.u, w: 0.0112, h: 0.0112, a: 0.92, t, r: 3.6, l: 3, me: 0.05 });
            aus.n.schrauben++;
            if (rnd.oft(0.16 * alter)) {
              const h = rnd.r(0.03, 0.12);
              D.push({
                z: rnd.oft(0.5) ? 'rost1' : 'rost2',
                p: add(q, Z, -h / 2 - 0.002),
                n: f.n,
                u: norm(cross(Z, f.n)),
                w: 0.013 + rnd() * 0.01,
                h,
                a: rnd.r(0.3, 0.75),
                r: 3.8,
                l: 2,
              });
            }
          }
      }
    }
  }
  function kante(K, D, rnd, weg, alter, grau) {
    const g = K.lang,
      a = (g + 1) % 3,
      b = (g + 2) % 3,
      e = K.e,
      h = K.h;
    for (const sa of [-1, 1])
      for (const sb of [-1, 1]) {
        if (rnd.oft(0.3)) continue;
        const na = mal(e[a], sa),
          nb = mal(e[b], sb),
          q = add(add(K.c, na, h[a]), nb, h[b]);
        // both faces open at the edge's middle – and not turned to the ground
        if (na[2] < -0.5 || nb[2] < -0.5) continue;
        if (!weg(add(q, nb, -0.006), na, K) || !weg(add(q, na, -0.006), nb, K)) continue;
        const l = min(h[g] * 2 - 0.02, 1.4),
          m = add(q, e[g], rnd.r(-1, 1) * (h[g] - l / 2 - 0.01)),
          br = 0.0065 + 0.0035 * rnd(),
          u0 = rnd(),
          t = grau ? [0.66, 0.65, 0.63] : K.m === 'holz' ? [0.86, 0.77, 0.64] : [1, 0.95, 0.88];
        for (const [n, r] of [
          [na, nb],
          [nb, na],
        ])
          D.push({
            z: 'kante',
            p: add(m, r, -br * 0.5),
            n,
            u: dot(cross(n, e[g]), r) > 0 ? e[g] : mal(e[g], -1),
            w: l,
            h: br,
            a: 0.62 + 0.2 * alter,
            t,
            r: 3.4,
            l: 1,
            uv: [u0, 0.03, u0 + l / 0.5, 0.985],
            kachel: 1,
          });
      }
  }
  // ---------------- age and weather: what grows and what runs ----------------
  function* wetter(L, G, D, aus, rnd, o) {
    const { alter, nord, weg, drinnen, B } = o;
    let k = 0;
    // the seal round a pane: a dark bead of rubber where the glass meets its frame, on both sides
    function dichtung(K) {
      if (!K.e || K.D > 0.03 || K.B < 0.12) return;
      for (const f of K.F)
        if (f.breit)
          for (const [r, hr, q, hq] of [
            [f.u, f.hu, f.v, f.hv],
            [f.v, f.hv, f.u, f.hu],
          ])
            for (const s of [-1, 1])
              D.push({
                z: 'dichtung',
                p: add(f.c, q, s * (hq - 0.0032)),
                n: f.n,
                u: mal(r, s),
                w: hr * 2,
                h: 0.0072,
                a: 1,
                r: 4.4,
                l: 1,
              });
      for (const f of K.F) {
        if (!f.breit || abs(f.n[2]) > 0.3 || drinnen(add(f.c, f.n, 0.05))) continue;
        const waag = abs(f.u[2]) < 0.5 ? f.u : f.v,
          hw = waag === f.u ? f.hu : f.hv,
          hh = waag === f.u ? f.hv : f.hu,
          u0 = rnd();
        D.push({
          z: 'spritz',
          p: add(f.c, Z, -hh + 0.045),
          n: f.n,
          u: norm(cross(Z, f.n)),
          w: hw * 2,
          h: 0.09,
          a: 0.34 + 0.2 * alter,
          t: [1.5, 1.5, 1.5],
          r: 4.6,
          l: 0,
          uv: [u0, 0.02, u0 + (hw * 2) / 0.62, 0.98],
          kachel: 1,
        });
        for (let i = min(10, 1 + hw * hh * 14) | 0; i > 0; i--) {
          const g = rnd.r(0.05, 0.12),
            d = rnd() * 2 * PI,
            q = add(add(f.c, waag, rnd.r(-1, 1) * max(0, hw - g / 2)), Z, (rnd() ** 1.6 * 2 - 1) * max(0, hh - g / 2));
          D.push({
            z: 'puenktchen',
            p: q,
            n: f.n,
            u: add(mal(waag, Math.cos(d)), Z, Math.sin(d)),
            w: g,
            h: g,
            a: rnd.r(0.12, 0.3),
            t: [1.9, 1.9, 1.85],
            r: 3.2,
            l: 0,
          });
        }
      }
    }
    // what lies on a level top under the open sky or a roof: dew and drops, a leaf on the table, a snail's trail across a slab, a bird's greeting
    function* liegt(K) {
      const f = K.F.find(q => q.n[2] > 0.97 && !q.stirn) || K.F.find(q => q.n[2] > 0.97);
      if (!f || f.c[2] > 2.6 || f.hu < 0.02 || f.hv < 0.012 || drinnen(add(f.c, Z, 0.05))) return;
      const A = f.hu * f.hv * 4,
        ort = m => add(add(f.c, f.u, rnd.r(-1, 1) * max(0, f.hu - m)), f.v, rnd.r(-1, 1) * max(0, f.hv - m)),
        dreh = () => {
          const d = rnd() * 2 * PI;
          return add(mal(f.u, Math.cos(d)), f.v, Math.sin(d));
        };
      for (const [sw, dichte] of [
        [2, 38],
        [3, 60],
      ])
        for (let i = min(700, A * dichte + rnd()) | 0; i > 0; i--) {
          if (i % 60 === 0) yield aus;
          const g = min(rnd.r(0.018, 0.036), f.hv * 2),
            q = ort(g / 2);
          if (weg(q, Z, K))
            D.push({ z: 'tropfen', p: q, n: f.n, u: dreh(), w: g, h: g, a: rnd.r(0.7, 1), r: 2.7, l: 4, s: sw });
        }
      if (K.a === 'metall' || K.a === 'dach') return;
      const tisch = /Möbel|Sitz|Tisch|Platte/.test(K.bt) || K.m === 'moebel',
        m = o.monat;
      // leaves: a few in summer, many in October – as many as a hand has not wiped off
      const laub = [0.5, 0.4, 0.3, 0.3, 0.35, 0.45, 0.45, 0.6, 1.6, 4.5, 4, 1.2][m];
      // (a table under a roof: one or two in summer too, the wind has left them there)
      for (let i = (A * laub * (!tisch ? 1 : laub < 1 ? 2.6 : 0.8) + rnd()) | 0; i > 0; i--) {
        const g = rnd.r(0.045, 0.095),
          q = ort(0.02);
        if (!weg(q, Z, K)) continue;
        const h =
          m > 7 && m < 11
            ? rnd.oft(0.5)
              ? [1, 0.8, 0.32]
              : [0.85, 0.45, 0.2]
            : m > 3 && m < 8
              ? rnd.oft(0.5)
                ? [0.5, 0.62, 0.26]
                : [0.8, 0.66, 0.34]
              : [0.6, 0.42, 0.27];
        D.push({
          z: 'blatt' + (1 + floor(rnd() * 3.4)),
          p: q,
          n: norm([rnd.r(-0.12, 0.12), rnd.r(-0.12, 0.12), 1]),
          u: dreh(),
          w: g,
          h: g,
          a: 1,
          t: h,
          r: 6,
          l: 4,
          hoch: 0.003,
        });
      }
      if (rnd.oft(min(0.3, A * 0.12)))
        D.push({ z: 'klecks', p: ort(0.03), n: f.n, u: dreh(), w: 0.032, h: 0.032, a: 0.95, r: 4, l: 2 });
      if (rnd.oft(min(0.1, A * 0.03)))
        D.push({
          z: 'feder',
          p: ort(0.03),
          n: f.n,
          u: dreh(),
          w: 0.075,
          h: 0.037,
          a: 1,
          t: [0.9, 0.9, 0.92],
          r: 4.5,
          l: 4,
          hoch: 0.003,
        });
      // the trail of a snail that went over it by night
      if (f.c[2] < 0.5 && A > 0.05 && rnd.oft(min(0.5, A * 0.5))) {
        const w = min(0.6, f.hu * 1.8);
        D.push({
          z: 'schnecke',
          p: ort(0.1),
          n: f.n,
          u: norm(add(f.u, f.v, rnd.r(-0.5, 0.5))),
          w,
          h: w / 8,
          a: 1,
          r: 5,
          l: 4,
          s: 4,
        });
      }
    }
    const gruen = (hell = 1) => {
      const t = rnd.r(0.72, 1.12) * hell;
      return [t * rnd.r(0.76, 0.96), t * 0.95, t * rnd.r(0.72, 0.98)];
    };
    for (const K of L) {
      if (++k % 10 === 0) yield aus;
      if (K.a !== 'glas') yield* liegt(K);
      if (K.a === 'glas' || K.a === 'metall') {
        if (K.a === 'glas') dichtung(K);
        continue;
      }
      const stein = K.a === 'stein',
        dach = K.a === 'dach';
      for (const f of K.F) {
        const n = f.n;
        if (n[2] < -0.35) continue;
        const oben = n[2] > 0.6,
          N = nord(n),
          z = f.c[2],
          A = f.hu * f.hv * 4;
        if (A < 0.0025) continue;
        if (drinnen(add(f.c, n, 0.05)) && !dach) continue;
        // the axes of the face that lie level and run up it
        const senk = !oben && abs(n[2]) < 0.35,
          waag = senk ? norm(cross(Z, n)) : f.u,
          hoch = senk ? cross(n, waag) : f.v,
          hw = abs(dot(f.u, waag)) * f.hu + abs(dot(f.v, waag)) * f.hv,
          hh = abs(dot(f.u, hoch)) * f.hu + abs(dot(f.v, hoch)) * f.hv,
          unten = z - hh,
          h0 = senk && unten < 0 ? min(hh, -hh - unten / max(0.7, hoch[2])) : -hh; // (what stands in the ground begins at the ground)
        // ---- the foot of a wall: splashes of soil all round, moss and algae only where it stays damp ----
        if (senk && unten < 0.42 && hw > 0.05 && (stein || K.a === 'lack' || K.a === 'holz') && hh > 0.03) {
          const top = min(hh - h0, 0.24 - max(0, unten) * 0.35);
          if (top > 0.05 && hw * 2 > 0.12)
            for (let a = -hw; a < hw - 0.02; a += 0.6) {
              const w = min(0.6, hw - a),
                q = add(add(f.c, waag, a + w / 2), hoch, h0 + top / 2);
              if (!weg(add(q, hoch, -top * 0.2), n, K) && !weg(add(q, waag, w * 0.3), n, K)) continue;
              const u0 = rnd();
              D.push({
                z: 'spritz',
                p: q,
                n,
                u: waag,
                w,
                h: top,
                a: (stein ? 0.62 : 0.5) + 0.3 * alter,
                t: null,
                r: 7,
                l: 0,
                uv: [u0, max(0.02, 0.98 - top / 0.24), u0 + w / 0.62, 0.985],
                kachel: 1,
              });
            }
          const fe = feucht(N, 0, max(0, unten));
          if (fe > 0.3) {
            // algae: a green film up to knee height, thinning out
            const h1 = min(hh * 2, 0.5 * fe + 0.12);
            for (let a = -hw + 0.12; a < hw; a += 0.27)
              if (rnd.oft(fe * (0.45 + 0.5 * alter))) {
                const s = rnd.r(0.2, 0.42),
                  b = rnd.r(0, max(0.02, h1 - s * 0.7)),
                  w = min(s, hw * 2),
                  h = min(s, hh * 2),
                  q = add(
                    add(f.c, waag, clamp(a + rnd.r(-0.1, 0.1), -hw + w / 2, hw - w / 2)),
                    hoch,
                    clamp(-hh + b + h / 2, -hh + h / 2, hh - h / 2)
                  );
                if (weg(q, n, K))
                  D.push({
                    z: 'algen',
                    p: q,
                    n,
                    u: mal(waag, rnd.oft(0.5) ? 1 : -1),
                    w,
                    h,
                    a: (0.45 + 0.5 * alter) * fe,
                    t: gruen(),
                    r: 7,
                    l: 0,
                  });
              }
            // moss: a band at the very foot (stone more than painted wood), cushions above it
            if (!stein && fe > 0.5)
              for (let a = -hw; a < hw - 0.03; a += 0.09) {
                if (!rnd.oft(fe * 0.4 * (0.4 + 0.6 * alter))) continue;
                const s = min(0.018 + 0.05 * rnd() ** 1.7, hh * 1.6),
                  q = add(
                    add(f.c, waag, clamp(a + 0.09 * rnd(), -hw + s / 2, hw - s / 2)),
                    hoch,
                    -hh + s * rnd.r(0.42, 0.62)
                  ),
                  d = rnd() * 2 * PI;
                if (!weg(q, n, K)) continue;
                D.push({
                  z: rnd.oft(0.5) ? 'moos3' : 'moos2',
                  p: q,
                  n,
                  u: add(mal(waag, Math.cos(d)), hoch, Math.sin(d)),
                  w: s,
                  h: s,
                  a: 1,
                  t: gruen(0.92),
                  r: 6.5,
                  l: 2,
                });
                aus.n.moos++;
              }
            if (stein)
              for (let a = -hw; a < hw - 0.03; a += 0.34) {
                if (!rnd.oft(fe * 0.85 * (0.4 + 0.6 * alter))) continue;
                const w = min(rnd.r(0.2, 0.42), hw - a),
                  h = min(hh - h0, rnd.r(0.045, 0.105)),
                  q = add(add(f.c, waag, a + w / 2), hoch, h0 + h / 2 - 0.004);
                if (h < 0.02) continue;
                if (!weg(q, n, K)) continue;
                const u0 = rnd();
                D.push({
                  z: 'moosband',
                  p: q,
                  n,
                  u: waag,
                  w,
                  h,
                  a: 1,
                  t: gruen(0.95),
                  r: 7.4,
                  l: 2,
                  uv: [u0, 0.02, u0 + w / 0.5, 0.98],
                  kachel: 1,
                  saum: 1,
                });
                aus.n.moos++;
              }
          }
        }
        // ---- on stone and concrete: cushions of moss where it is damp, lichen where there is light ----
        if (stein && (senk || oben)) {
          const fe = feucht(N, n[2], z),
            n1 = min(9, A * 26 * fe * (0.5 + 0.5 * alter) + (oben ? 0.5 : 0) * fe),
            n2 = min(9, A * 16 * (0.35 + 0.65 * alter) * (oben || N < 0.5 ? 1 : 0.45));
          if (fe > 0.12)
            for (let i = 0; i < n1 + rnd() - 0.5; i++)
              streue(rnd.oft(0.4) ? 'moos2' : 'moos3', rnd.r(0.035, 0.095) * (0.7 + 0.5 * fe), 1, gruen(), 2, 7);
          for (let i = 0; i < n2 + rnd() - 0.5; i++) {
            const w = rnd();
            streue(
              w < 0.38 ? 'flechte1' : w < 0.6 ? 'flechte3' : w < 0.78 ? 'flechte4' : 'flechte2',
              rnd.r(0.014, 0.05),
              0.95,
              [rnd.r(0.8, 1.05), rnd.r(0.85, 1.05), rnd.r(0.8, 1)],
              1,
              5
            );
          }
        }
        // ---- the roof: moss in the courses of the north slope, lichen everywhere ----
        if (dach && n[2] > 0.3 && K.m !== 'dach_glas' && K.m !== 'dach_gruen' && z > 0.6) {
          const fe = feucht(N, n[2], 1),
            blech = K.m === 'dach_blech' || K.m === 'dach_well',
            n1 = min(70, A * 13 * max(0, fe - 0.25) * (blech ? 0.15 : 1) * (0.3 + 0.7 * alter)),
            n2 = min(26, A * 3 * (blech ? 0.3 : 1) * (0.35 + 0.65 * alter));
          for (let i = 0; i < n1; i++)
            streue(
              rnd.oft(0.5) ? 'moos1' : rnd.oft(0.5) ? 'moos2' : 'moos3',
              rnd.r(0.035, 0.12),
              1,
              gruen(),
              2,
              8,
              0.72
            );
          for (let i = 0; i < n2; i++)
            streue(rnd.oft(0.6) ? 'flechte1' : 'flechte3', rnd.r(0.02, 0.06), 0.9, null, 1, 5);
        }
        // ---- wood lying open to the sky (rails, benches, decks): a breath of green on the shaded side, lichen on old timber ----
        if (K.a === 'holz' && oben && A > 0.01 && alter > 0.5 && !/Möbel|Topf/.test(K.bt)) {
          const n2 = min(14, A * 9 * alter);
          for (let i = 0; i < n2 + rnd() - 0.5; i++)
            streue(rnd.oft(0.7) ? 'flechte1' : 'flechte4', rnd.r(0.01, 0.034), 0.85, null, 1, 4);
        }
        function streue(z, s, a, t, l, r, tief = 0) {
          // (on a roof more of it lies low, near the eaves)
          const b = tief ? -1 + 2 * Math.pow(rnd(), 1 / (0.4 + tief)) : rnd.r(-1, 1),
            fu = max(0, f.hu - s * 0.35),
            fv = max(0, f.hv - s * 0.35),
            q = add(add(f.c, f.u, rnd.r(-1, 1) * fu), f.v, (tief ? (dot(f.v, Z) > 0 ? -abs(b) * sign(b) : b) : b) * fv),
            w = min(s, f.hu * 2, f.hv * 2);
          if (w < 0.008 || !weg(q, n, K)) return;
          const d = rnd() * 2 * PI;
          D.push({ z, p: q, n, u: add(mal(f.u, Math.cos(d)), f.v, Math.sin(d)), w, h: w, a, t, r, l });
          if (z.startsWith('moos')) aus.n.moos++;
        }
      }
      // ---- water from a window sill: streaks below its two ends and here and there between ----
      if (K.bt === 'Fensterbrett' && K.e) {
        const f = K.F.find(q => q.breit && q.n[2] < -0.5) || K.F[4],
          l = K.h[K.lang],
          e = K.e[K.lang],
          a = K.e[3 - K.lang - 2] || Y, // across the wall
          aussen = add(K.c, a, 0.3),
          s = drinnen(aussen) ? -1 : 1,
          nn = mal(a, s);
        if (!f || abs(nn[2]) > 0.3) continue;
        // the wall below: go in from outside until something is met
        const N0 = 3 + round(l * 3);
        for (let i = 0; i < N0; i++) {
          const x = i === 0 ? -l + 0.02 : i === 1 ? l - 0.02 : rnd.r(-l, l) * 0.94,
            stark = i < 2 ? 1 : 0.55,
            h = rnd.r(0.18, 0.46) * (i < 2 ? 1.1 : 0.7),
            o0 = add(add(K.c, e, x), Z, -K.h[2] - 0.03);
          let q = null;
          for (let d = 0.09; d > -0.06; d -= 0.004) {
            const w = add(o0, nn, d - K.h[3 - K.lang - 2] * 0);
            const T = G.in(w, K);
            if (T) {
              q = T.a === 'lack' || T.a === 'holz' || T.a === 'stein' ? add(w, nn, 0.004) : null;
              break;
            }
          }
          if (!q) continue;
          D.push({
            z: rnd.oft(0.5) ? 'lauf1' : 'lauf2',
            p: add(q, Z, 0.03 - h / 2),
            n: nn,
            u: norm(cross(Z, nn)),
            w: rnd.r(0.08, 0.15),
            h,
            a: stark * (0.45 + 0.5 * alter),
            r: 7,
            l: 0,
          });
        }
      }
    }
    yield aus;
    // stones of a wall: their triangles tell where they face
    k = 0;
    for (const p of B.parts) {
      // (p.netz: a shape of natur-haeuser that brings its triangles along – staves, shingles, cloth, a stove – under the same name: none of them is a boulder)
      if (p.t !== 'stein' || p.netz || p.vsw) continue; // (v25-roboter: p.vsw – devices, their cloths and hoods – neither)
      if (++k % 5 === 0) yield aus;
      steine(p, D, aus, rnd, { alter: max(alter, 0.6), nord, gruen, weg });
    }
    yield aus;
  }
  // a field stone or a stone of a wall: points on its triangles – moss low down and towards the joints, lichen on what sees the sky
  function steine(p, D, aus, rnd, { alter, nord, gruen, weg }) {
    let N;
    try {
      N = GBGEL.netz(p);
    } catch (e) {
      return;
    }
    const P = N.pos,
      T = P.length / 9;
    if (!T) return;
    let z0 = 1e9,
      z1 = -1e9;
    for (let i = 1; i < P.length; i += 3) {
      z0 = min(z0, P[i]);
      z1 = max(z1, P[i]);
    }
    // (the net is in three's axes: x, up, −y)
    const V = i => [P[i], -P[i + 2], P[i + 1]];
    const A = new Float64Array(T);
    let S = 0;
    for (let t = 0; t < T; t++) {
      const a = V(t * 9),
        b = V(t * 9 + 3),
        c = V(t * 9 + 6),
        q = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      S += hypot(...q) / 2;
      A[t] = S;
    }
    const m = min(26, 4 + S * 70);
    for (let i = 0; i < m; i++) {
      const w = rnd() * S;
      let t = 0;
      while (t < T - 1 && A[t] < w) t++;
      const a = V(t * 9),
        b = V(t * 9 + 3),
        c = V(t * 9 + 6);
      let r1 = rnd(),
        r2 = rnd();
      if (r1 + r2 > 1) {
        r1 = 1 - r1;
        r2 = 1 - r2;
      }
      const q = [
          a[0] + (b[0] - a[0]) * r1 + (c[0] - a[0]) * r2,
          a[1] + (b[1] - a[1]) * r1 + (c[1] - a[1]) * r2,
          a[2] + (b[2] - a[2]) * r1 + (c[2] - a[2]) * r2,
        ],
        n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
      if (n[2] < -0.3 || q[2] < 0.005) continue;
      const fe = feucht(nord(n), n[2], q[2]),
        fuge = 1 - clamp((q[2] - z0) / max(0.02, z1 - z0), 0, 1), // low on the stone: at the joint
        d = rnd() * 2 * PI,
        u = norm(
          add(
            mal(norm(cross(abs(n[2]) > 0.9 ? X : Z, n)), Math.cos(d)),
            cross(n, norm(cross(abs(n[2]) > 0.9 ? X : Z, n))),
            Math.sin(d)
          )
        );
      if (rnd() < fe * (0.35 + 0.75 * fuge) * (0.4 + 0.6 * alter)) {
        D.push({
          z: rnd.oft(0.5) ? 'moos3' : 'moos2',
          p: q,
          n,
          u,
          w: 0,
          h: 0,
          a: 1,
          t: gruen(),
          r: 7,
          l: 2,
          g: rnd.r(0.03, 0.08),
        });
        aus.n.moos++;
      } else if (rnd.oft(0.55)) {
        const w2 = rnd();
        D.push({
          z: w2 < 0.42 ? 'flechte1' : w2 < 0.66 ? 'flechte3' : w2 < 0.86 ? 'flechte4' : 'flechte2',
          p: q,
          n,
          u,
          w: 0,
          h: 0,
          a: 0.95,
          t: [rnd.r(0.8, 1.05), rnd.r(0.85, 1.05), rnd.r(0.8, 1)],
          r: 5,
          l: 1,
          g: rnd.r(0.014, 0.045),
        });
      }
      const e = D[D.length - 1];
      if (e && e.g) {
        e.w = e.h = e.g;
        delete e.g;
      }
    }
  }
  // ---------------- webs ----------------
  // an orb web in the plane of u and v round c: spokes to its frame, the spiral that sags a little. R: its half size; A: how far each spoke
  // reaches (a function of the angle) → threads into F
  function rad(F, c, u, v, R, rnd, A = null) {
    const ns = 15 + floor(rnd() * 6),
      W = [],
      a0 = rnd() * 2 * PI,
      nabe = add(add(c, u, rnd.r(-0.1, 0.1) * R), v, rnd.r(0, 0.14) * R);
    for (let i = 0; i < ns; i++) {
      const a = a0 + ((i + rnd.r(-0.22, 0.22)) * 2 * PI) / ns;
      W.push({ a, r: (A ? A(a) : 1) * R * rnd.r(0.96, 1.04), x: Math.cos(a), y: Math.sin(a) });
    }
    const P = (s, r) => add(add(nabe, u, s.x * r), v, s.y * r),
      faden = (a, b, d, t, g) => F.push([...a, ...b, d, t, g]);
    for (let i = 0; i < ns; i++) {
      const s = W[i],
        t = W[(i + 1) % ns];
      faden(P(s, 0.012), P(s, s.r), 0.06, 0.32, 15);
      faden(P(s, s.r), P(t, t.r), 0.075, 0.34, 13); // the frame
    }
    // the hub, then the sticky spiral from outside in
    const nu = max(8, round((R - 0.03) / 0.0105));
    for (let j = 0; j < nu; j++)
      for (let i = 0; i < ns; i++) {
        const s = W[i],
          t = W[(i + 1) % ns],
          q = (0.2 + (0.76 * (j + i / ns)) / nu) * 1;
        if (rnd.oft(0.035)) continue;
        const a = P(s, s.r * q),
          b = P(t, t.r * (q + 0.76 / nu / ns)),
          m = mal(add(a, b), 0.5),
          zu = [nabe[0] - m[0], nabe[1] - m[1], nabe[2] - m[2]],
          k = 0.06 * hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 0.0006,
          l = hypot(...zu) || 1,
          h = add(add(m, zu, k / l), Z, -k * 0.6);
        faden(a, h, 0.045, 0.5, 5.2);
        faden(h, b, 0.045, 0.5, 5.2);
      }
    for (let r = 0.008; r < 0.02; r += 0.0045)
      for (let i = 0; i < ns; i++) faden(P(W[i], r), P(W[(i + 1) % ns], r), 0.05, 0.2, 9);
    return nabe;
  }
  // a tangle in a corner: threads between three faces, no order
  function winkelnetz(F, c, a, b, R, rnd, z = Z) {
    const E = (f, t) => add(add(c, a, R * f * (1 - t)), b, R * f * t);
    const n = 7 + floor(rnd() * 4);
    let alt = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        r = 1 - 0.25 * Math.sin(t * PI) + rnd.r(-0.05, 0.05),
        q = E(r, t);
      F.push([...add(c, z, -0.004 * i), ...q, 0.06, 0.32, 14]);
      if (alt)
        for (let k = 1; k <= 8; k++) {
          const s = k / 8.3,
            p0 = add(mal(c, 1 - s), alt, s),
            p1 = add(mal(c, 1 - s), q, s),
            m = add(mal(add(p0, p1), 0.5), z, -0.004 - 0.01 * s);
          F.push([...p0, ...m, 0.045, 0.42, 6], [...m, ...p1, 0.045, 0.42, 6]);
        }
      alt = q;
    }
  }
  function* weben(L, G, F, D, aus, rnd, o) {
    const { drinnen, tueren, B, monat } = o;
    // in winter only what is left of them
    const viel = monat >= 3 && monat <= 10 ? 1 : 0.35,
      // a door's opening, its swing and the way to it stay free
      tuer = (q, r) =>
        tueren.some(t => {
          const d = t.d;
          return q[2] - r < d.z1 + 0.05 && q[2] + r > d.z0 && hypot(q[0] - t.x, q[1] - t.y) < t.r + r + 0.15;
        });
    let n = 0;
    const setze = (q, r) => !tuer(q, r);
    // a) the angle between a brace, its post and the beam: the garden spider's favourite place
    const streben = L.filter(K => /Kopfband|Strebe/.test(K.bt) && K.balken);
    const strebennetz = K => {
      // the brace runs from low at the post to high at the beam: the web hangs in the triangle above it, inside the corner
      const d = K.achse[2] < 0 ? mal(K.achse, -1) : K.achse, // up along the brace
        quer = [d[0], d[1], 0],
        l = hypot(quer[0], quer[1]) || 1,
        hin = mal(quer, 1 / l), // level, away from the post
        ecke = add(add(K.c, hin, -K.L * 0.5 * l), Z, K.L * 0.5 * d[2]), // post meets beam
        R = min(0.17, K.L * 0.24),
        c = add(add(ecke, hin, R * 1.12), Z, -R * 1.12),
        nn = norm(cross(hin, Z));
      if (!setze(c, R) || G.in(c, null)) return false;
      aus.netze.push({ c, n: nn, R });
      rad(F, c, hin, Z, R, rnd, a => {
        // cut by the brace: the lower right half ends at its line
        const q = (Math.cos(a) - Math.sin(a)) * Math.SQRT1_2;
        return q > 0.12 ? min(1, 0.62 / q) * 0.98 : 1.04;
      });
      // the spider sits head down on the hub
      if (rnd.oft(0.5))
        D.push({ z: 'spinne', p: add(c, nn, 0.002), n: nn, u: [0, 0, -1], w: 0.022, h: 0.022, a: 1, r: 3, l: 4 });
      return true;
    };
    for (const K of streben) {
      yield aus;
      if (n < 7 && rnd.oft(0.42 * viel) && strebennetz(K)) n++;
    }
    // (one at least where there are such corners)
    if (!n && viel === 1) for (const K of streben) if (strebennetz(K) && ++n) break;
    // b) between pales or slats of a fence
    const latten = L.filter(
      K =>
        K.D < 0.035 &&
        K.F.some(f => f.breit && abs(f.n[2]) < 0.2) &&
        ((K.p.t === 'prism' && K.L > 0.5) || (K.e && K.lang === 2 && K.B < 0.13 && K.L > 0.5)) &&
        (K.a === 'lack' || K.a === 'holz') &&
        K.lo[2] < 0.4
    );
    if (latten.length > 5 && !(B.facts && B.facts.geschlossen)) {
      latten.sort((a, b) => a.c[0] - b.c[0] || a.c[1] - b.c[1]);
      for (let i = 0; i + 1 < latten.length && n < 9; i++) {
        if (i % 12 === 0) yield aus;
        const a = latten[i],
          b = latten[i + 1],
          d = [b.c[0] - a.c[0], b.c[1] - a.c[1], 0],
          l = hypot(d[0], d[1]);
        if (l < 0.03 || l > 0.4 || !rnd.oft(0.075 * viel)) continue;
        const h = mal(d, 1 / l),
          R = clamp(l * 0.62, 0.05, 0.11),
          c = [(a.c[0] + b.c[0]) / 2, (a.c[1] + b.c[1]) / 2, a.hi[2] - R - rnd.r(0.06, 0.3)];
        if (!setze(c, R)) continue;
        // before the pales, spun from one to the next
        const n0 = norm(cross(h, Z)),
          vor = rnd.oft(0.5) ? 1 : -1;
        for (const v of [vor, -vor]) {
          const nn = mal(n0, v),
            s =
              max(...a.F.filter(f => dot(f.n, nn) > 0.9).map(f => dot([f.c[0] - c[0], f.c[1] - c[1], 0], nn))) + 0.006,
            m = add(c, nn, s);
          if (
            !isFinite(s) ||
            [0, 1, 2, 3, 4, 5, 6, 7].some(k =>
              G.in(add(add(m, h, R * Math.cos((k * PI) / 4)), Z, R * Math.sin((k * PI) / 4)), null)
            )
          )
            continue;
          aus.netze.push({ c: m, n: nn, R });
          rad(F, m, h, Z, R, rnd);
          n++;
          break;
        }
      }
    }
    // c) under the eaves: the corner of rafter and wall (or purlin), a tangle in every third or fourth field
    const sparren = L.filter(K => K.bt === 'Sparren');
    let e = 0;
    for (const K of sparren) {
      if (++e % 3 === 0) yield aus;
      if (n > 14 || !rnd.oft(0.34 * viel)) continue;
      const ax = K.p.ax === 'x' ? X : Y,
        q = K.p.poly;
      // the lower part of the rafter, 10 to 40 cm up from its foot, on the side towards the next one
      const fuss = q.reduce((a, b) => (b[1] < a[1] ? b : a)),
        kopf = q.reduce((a, b) => (b[1] > a[1] ? b : a)),
        d2 = [kopf[0] - fuss[0], kopf[1] - fuss[1]],
        l = hypot(...d2),
        s = rnd.oft(0.5) ? 1 : -1;
      for (const t of [0.1, 0.18, 0.28, 0.4]) {
        const b = fuss[0] + (d2[0] / l) * t,
          z = fuss[1] + (d2[1] / l) * t,
          a = (s > 0 ? K.p.a1 : K.p.a0) + s * 0.004,
          V = (u, w, h) => (K.p.ax === 'x' ? [u, w, h] : [w, u, h]),
          c = V(a, b, z + 0.02);
        // something upright behind it that the web can hold on to: the wall or the purlin
        const rueck = V(0, sign(d2[0]) || 1, 0),
          w = G.in(add(c, rueck, 0.07), K);
        if (!w || w.a === 'glas') continue;
        if (!setze(c, 0.2) || drinnen(c)) break;
        const R = rnd.r(0.1, 0.2);
        aus.netze.push({ c: add(c, Z, 0.05), n: norm(add(mal(ax, s), Z, -0.5)), R });
        winkelnetz(F, add(c, Z, 0.05), mal(ax, s), norm(add(mal(rueck, -1), Z, -0.35)), R, rnd);
        n++;
        break;
      }
    }
    // d) in a room: the upper corners, thin and dusty
    if (B.facts && B.facts.geschlossen && B.foot) {
      const hx = B.foot.hx - 0.1,
        hy = B.foot.hy - 0.1,
        z = (B.o.h || 2) + 0.05;
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          const c = [sx * hx, sy * hy, z];
          if (!rnd.oft(0.6) || !setze(c, 0.15)) continue;
          winkelnetz(F, c, [-sx, 0, 0], [0, -sy, 0], rnd.r(0.12, 0.2), rnd);
          n++;
        }
    }
    aus.n.netze = n;
    yield aus;
  }
  // ---------------- what holds a door, in its leaf's frame: x from the hinge, y up, z through it (render/nah_tuer.js makes the mesh) ----------------
  // → [{ t: 'band' | 'zyl' | 'platte', … }]
  // the side the leaf swings to carries the knuckles (one sees them when the door is shut), the other side the bolt
  function tuer(w, h, sign, glas) {
    const L = [],
      s = sign > 0 ? -1 : 1,
      d = glas ? 0.035 : 0.03, // half the leaf's thickness
      gx = w - (glas ? 0.1 : 0.09),
      gz = glas ? 0.05 : 0.045, // where the bar stands (core/geo.js)
      gh = glas ? 0.12 : 0.145;
    if (h < 0.9 || w < 0.45) return L;
    if (glas)
      for (const y of [0.2, h * 0.52, h - 0.22]) {
        L.push({ t: 'zyl', c: [-0.004, y, s * (d + 0.004)], r: 0.0085, l: 0.1, ax: 'y' });
        for (const e of [-1, 1])
          L.push({ t: 'zyl', c: [-0.004, y + e * 0.055, s * (d + 0.004)], r: 0.006, l: 0.012, ax: 'y' });
        L.push({ t: 'platte', c: [0.022, y, s * (d + 0.0012)], h: [0.017, 0.045, 0.0012] });
      }
    else {
      const l = min(w * 0.62, 0.56);
      for (const y of [0.24, h - 0.27]) {
        L.push({ t: 'band', y, z: s * d, s, l, b0: 0.021, b1: 0.0125, d: 0.0045 });
        L.push({ t: 'zyl', c: [-0.006, y, s * (d + 0.0085)], r: 0.0105, l: 0.05, ax: 'y' });
        L.push({ t: 'zyl', c: [-0.006, y, s * (d + 0.0085)], r: 0.0062, l: 0.082, ax: 'y' });
        for (const x of [0.045, l * 0.5, l - 0.055])
          L.push({
            t: 'zyl',
            c: [x, y, s * (d + 0.0062)],
            r: 0.0085,
            l: 0.0045,
            ax: 'z',
            r2: s > 0 ? 0.0062 : 0.0085,
            r1: s > 0 ? 0.0085 : 0.0062,
          });
      }
      // the sliding bolt inside, at chest height: a plate, the rod with its knob, two guides
      const y = min(h - 0.5, 1.42),
        x = w - 0.1;
      L.push({ t: 'platte', c: [x, y, -s * (d + 0.001)], h: [0.062, 0.021, 0.001] });
      L.push({ t: 'zyl', c: [x + 0.012, y, -s * (d + 0.0085)], r: 0.0052, l: 0.15, ax: 'x' });
      L.push({ t: 'zyl', c: [x - 0.018, y + 0.011, -s * (d + 0.0115)], r: 0.0045, l: 0.022, ax: 'y' });
      for (const e of [-0.042, 0.042])
        L.push({ t: 'platte', c: [x + e, y, -s * (d + 0.0075)], h: [0.006, 0.0125, 0.0068] });
    }
    // the bar's feet, both sides; a plate with a rim behind it
    for (const e of [-1, 1]) {
      for (const v of [-1, 1])
        L.push({ t: 'zyl', c: [gx, 1.05 + v * gh, e * ((gz + d) / 2)], r: 0.0065, l: gz - d + 0.004, ax: 'z' });
      if (!glas) {
        L.push({ t: 'platte', c: [gx, 0.79, e * (d + 0.0011)], h: [0.019, 0.034, 0.0011] });
        L.push({ t: 'zyl', c: [gx, 0.797, e * (d + 0.0028)], r: 0.0075, l: 0.0026, ax: 'z' });
      }
    }
    return L;
  }
  // all at once (tests, pictures)
  function alles(B, o) {
    const g = erzeuge(B, o);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }
  return { erzeuge, alles, koerper, gitter, halt, feucht, welt, zufall, bretter, rad, winkelnetz, art, tuer };
})();
