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
    ]),
    METALL = new Set(['stahl', 'zink', 'anthrazit', 'zaunpf', 'ofen']);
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
    let gr = g === 'x' ? 0 : g === 'y' ? 1 : g === 'z' ? 2 : lang;
    // (a sheet of boards says which way they run; a single timber's grain runs along it whatever its picture)
    const tafel = h[mitt] > 0.17 && dick < 0.03;
    if (!tafel) gr = lang;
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
  function bretter(m, a, b) {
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
  // → [{ q: point on the face, K: the timber behind }]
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
            if (s > q0 + 0.004 && s < q1 - 0.004) out.push({ l: m, q: s, K: B });
          }
        }
      } else {
        const m = (q0 + q1) / 2,
          len = l1 - l0,
          k = max(1, round((len - 0.08) / 0.42));
        for (let i = 0; i <= k; i++) out.push({ l: l0 + 0.04 + ((len - 0.08) * i) / k, q: m, K: B });
      }
    }
    // (a slanting timber fills only part of its box: ask at the very place)
    return out
      .map(e => ({ q: add(add(f.c, lang, e.l), quer, e.q), K: e.K }))
      .filter(e => [0.008, 0.016, 0.026, 0.036, 0.046].some(t => e.K.drin(add(e.q, n, -(D + t)))));
  }
  // ---------------- the whole: a generator, a few steps a frame ----------------
  // B: what GBBAU.build gives (parts, doors, foot, o); o: { az, alter: 0 … 1 (0 new, 1 thirty years), monat 0 … 11, key }
  function* erzeuge(B, o = {}) {
    const az = o.az || 0,
      alter = o.alter == null ? { neu: 0.32, grau: 0.72, moos: 1 }[(B.o && B.o.alter) || 'neu'] || 0.32 : o.alter,
      rnd = zufall(o.key || B.typ || 'nah'),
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
      weg = (q, n, K) => frei(q, n, K, 0.006) && frei(q, n, K, 0.03),
      // outside or in a room: a point under a roof with walls round it counts as inside (houses only)
      foot = B.foot || {},
      haus = B.facts && B.facts.geschlossen,
      drinnen = q => haus && abs(q[0]) < foot.hx - 0.03 && abs(q[1]) < foot.hy - 0.03 && q[2] > 0.12,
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
          if (!frei(w, f.n, K, 0.006) || !K.drin(add(w, f.n, -0.004))) return false;
        }
        return frei(q, f.n, K, 0.012) && frei(q, f.n, K, 0.03);
      };
    let k = 0;
    for (const K of L) {
      if (++k % 12 === 0) yield aus;
      if (K.a !== 'holz' && K.a !== 'lack') continue;
      if (K.D > 0.046 || !(K.B >= 0.028) || K.L < 0.1 || (!K.e && !K.balken)) continue; // boards, laths, pales, sheets of boards
      if (/Fensterrahmen|Innenbrett|Kasten|Fensterbrett/.test(K.bt)) continue;
      for (const f of K.F) {
        if (K.e ? !f.breit : !f.brett) continue;
        if (K.m === 'schal' && K.D < 0.008) continue; // the inner side of a cladding: the same boards, nailed from outside
        const innen = drinnen(f.c),
          S = halt(K, f, G, traegt, L);
        for (const s of S) {
          const j = 0.0016,
            q = add(add(s.q, f.u, rnd.r(-j, j) * 2), f.v, rnd.r(-j, j));
          if (eng(q) || !platz(q, f, K)) continue;
          const zk = zelle(q);
          if (!gitterS.has(zk)) gitterS.set(zk, []);
          gitterS.get(zk).push(q);
          // cladding of today is nailed or screwed in stainless steel; an old thing has nails that rust
          const alt = alter > 0.85,
            z = alt
              ? 'nagelalt'
              : K.a === 'lack' && K.tafel
                ? 'nagel'
                : K.m === 'boden'
                  ? 'torx'
                  : K.m === 'moebel'
                    ? 'torx'
                    : 'kreuz',
            g = z === 'nagel' ? 0.0095 : z === 'nagelalt' ? 0.0112 : 0.0125,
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
            me: z === 'nagelalt' ? 0.25 : 0.8,
          });
          aus.n.schrauben++;
          // rust runs from old nails, on a wall and outside
          if (!innen && abs(f.n[2]) < 0.3 && rnd.oft(alt ? 0.6 : z === 'nagel' ? 0.22 * alter : 0.02)) {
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
    yield aus;
    // ---- sawn ends, cracks, worn edges, resin ----
    k = 0;
    for (const K of L) {
      if (++k % 16 === 0) yield aus;
      if (K.a !== 'holz' || (K.tafel && K.m !== 'boden')) continue;
      const grau = K.m === 'boden' || K.m === 'gel_palisade';
      for (const f of K.F) {
        if (f.stirn && !K.tafel && !f.kappe) {
          const w = f.hu * 2,
            h = f.hv * 2;
          if (w < 0.012 || h < 0.012 || w > 0.4 || h > 0.4) continue;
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
          const bz = 0.2,
            wu = min(1, w / bz),
            wv = min(1, h / bz),
            kern = min(w, h) > 0.065,
            cu = kern ? 0.5 + rnd.r(-0.16, 0.16) : rnd.oft(0.5) ? rnd.r(0.2, 0.4) : rnd.r(0.6, 0.8),
            cv = kern ? 0.5 + rnd.r(-0.16, 0.16) : rnd.r(0.18, 0.82),
            u0 = clamp(cu - wu / 2, 0.004, 0.996 - wu),
            v0 = clamp(cv - wv / 2, 0.004, 0.996 - wv),
            hell = rnd.r(0.86, 1.06) * (drinnen(f.c) ? 0.95 : 1 - 0.18 * alter),
            t = grau
              ? [0.56 * hell, 0.55 * hell, 0.55 * hell]
              : [hell, hell * rnd.r(0.94, 1), hell * rnd.r(0.88, 0.98)];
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
            const l = min(f.hu * 1.5, rnd.r(0.16, 0.62)),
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
              h: min(0.026, f.hv),
              a: 0.95,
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
    yield* wetter(L, G, D, aus, rnd, { az, alter, nord, weg, frei, drinnen, B });
    yield* weben(L, G, F, D, aus, rnd, {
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
          br = 0.006 + 0.004 * rnd(),
          u0 = rnd(),
          t = grau ? [0.78, 0.76, 0.72] : [1, 0.98, 0.94];
        for (const [n, r] of [
          [na, nb],
          [nb, na],
        ])
          D.push({
            z: 'kante',
            p: add(m, r, -br * 0.42),
            n,
            u: e[g],
            w: l,
            h: br,
            a: 0.3 + 0.3 * alter,
            t,
            r: 3.4,
            l: 1,
            uv: [u0, 0.18, u0 + l / 0.5, 0.82],
            kachel: 1,
          });
      }
  }
  // ---------------- age and weather: what grows and what runs ----------------
  function* wetter(L, G, D, aus, rnd, o) {
    const { alter, nord, weg, drinnen, B } = o;
    let k = 0;
    const gruen = (hell = 1) => {
      const t = rnd.r(0.72, 1.12) * hell;
      return [t * rnd.r(0.92, 1.1), t, t * rnd.r(0.8, 1.05)];
    };
    for (const K of L) {
      if (++k % 10 === 0) yield aus;
      if (K.a === 'glas' || K.a === 'metall') continue;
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
          unten = z - hh;
        // ---- the foot of a wall: splashes of soil all round, moss and algae only where it stays damp ----
        if (senk && unten < 0.34 && hw > 0.05 && (stein || K.a === 'lack' || K.a === 'holz') && hh > 0.03) {
          const top = min(hh * 2, 0.24 - max(0, unten) * 0.35);
          if (top > 0.05 && hw * 2 > 0.12)
            for (let a = -hw; a < hw - 0.02; a += 0.6) {
              const w = min(0.6, hw - a),
                q = add(add(f.c, waag, a + w / 2), hoch, -hh + top / 2);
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
                uv: [u0, 0.02, u0 + w / 0.62, min(1, (top / 0.22) * 0.98)],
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
                    a: (0.35 + 0.55 * alter) * fe,
                    t: gruen(),
                    r: 7,
                    l: 0,
                  });
              }
            // moss: a band at the very foot (stone more than painted wood), cushions above it
            if (stein || fe > 0.5)
              for (let a = -hw; a < hw - 0.03; a += 0.34) {
                if (!rnd.oft(fe * (stein ? 0.85 : 0.6) * (0.4 + 0.6 * alter))) continue;
                const w = min(rnd.r(0.2, 0.42), hw - a),
                  h = min(hh * 2, rnd.r(0.035, 0.085) * (stein ? 1.25 : 0.9)),
                  q = add(add(f.c, waag, a + w / 2), hoch, -hh + h / 2);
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
      // ---- the seal round a pane ----
      if (K.a === 'glas' && /Scheibe|scheibe/.test(K.bt) && K.e) {
        /* drawn by the frame */
      }
    }
    // stones of a wall: their triangles tell where they face
    k = 0;
    for (const p of B.parts) {
      if (p.t !== 'stein') continue;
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
    const m = min(16, 3 + S * 42);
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
    for (const K of streben) {
      yield aus;
      if (!rnd.oft(0.42 * viel) || n > 7) continue;
      // the brace runs from low at the post to high at the beam: the web hangs in the triangle above it, inside the corner
      const d = K.achse[2] < 0 ? mal(K.achse, -1) : K.achse, // up along the brace
        quer = [d[0], d[1], 0],
        l = hypot(quer[0], quer[1]) || 1,
        hin = mal(quer, 1 / l), // level, away from the post
        ecke = add(add(K.c, hin, -K.L * 0.5 * l), Z, K.L * 0.5 * d[2]); // post meets beam
      const R = min(0.17, K.L * 0.24),
        c = add(add(ecke, hin, R * 1.12), Z, -R * 1.12);
      if (!setze(c, R) || G.in(c, null)) continue;
      aus.netze.push({ c, n: norm(cross(hin, Z)), R });
      rad(F, c, hin, Z, R, rnd, a => {
        // cut by the brace: the lower right half ends at its line
        const q = (Math.cos(a) - Math.sin(a)) * Math.SQRT1_2;
        return q > 0.12 ? min(1, 0.62 / q) * 0.98 : 1.04;
      });
      if (rnd.oft(0.5))
        D.push({
          z: 'spinne',
          p: add(c, cross(hin, Z), 0.002),
          n: norm(cross(hin, Z)),
          u: [0, 0, -1],
          w: 0.022,
          h: 0.022,
          a: 1,
          r: 3,
          l: 4,
        });
      n++;
    }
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
        const nn = norm(cross(h, Z)),
          s =
            max(
              ...latten[i].F.filter(f => abs(dot(f.n, nn)) > 0.9).map(f => dot([f.c[0] - c[0], f.c[1] - c[1], 0], nn))
            ) + 0.006;
        aus.netze.push({ c: add(c, nn, s), n: nn, R });
        rad(F, add(c, nn, s), h, Z, R, rnd);
        n++;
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
  // all at once (tests, pictures)
  function alles(B, o) {
    const g = erzeuge(B, o);
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  }
  return { erzeuge, alles, koerper, gitter, halt, feucht, welt, zufall, bretter, rad, winkelnetz, art };
})();
