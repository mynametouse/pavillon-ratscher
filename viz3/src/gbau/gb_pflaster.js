// ===================== v65 dinge: paving – concrete pavers, clinker, grass pavers (GBPFLASTER, pure) =====================
// The commonest ground round German houses: a yard, a driveway, a terrace of small stones laid in sand. A covering like gravel or slabs (o.belag of
// 'weg-frei' and 'platz-frei': 'pflaster' | 'klinker' | 'rasengitter'), with an edge of its own and what a car needs under it.
// Nothing is laid stone by stone: the surface is a flat net whose picture lies in metres of the bond, and every pixel works out which stone it is on
// (gb_pflaster3d.js) – so there is no tile that repeats, however large the yard. bond() here is the same sum in JavaScript, for the grass in the openings and
// for the test.
//   GBPFLASTER.ist(belag)            is it one of these
//   GBPFLASTER.rein(o, r)            fills in and cleans the options (o as given, r as kept): ton, verband, last, rand
//   GBPFLASTER.WAHL                  the choices for a type's wahl
//   GBPFLASTER.stoff(key)            what a material 'weg_pf_<belag>_<ton>_<verband>' is: { stein: [length, width, half a joint, kind], zeile: [along, across], … }
//   GBPFLASTER.bond(S, x, y)         the stone under a place of the bond: { id, p (from its middle), h (half its size), offen (an opening of the lattice) }
//   GBPFLASTER.platz(K, T0, o, B)    a place of any outline       (a way: entered in GBWEG.MEHR)
//   GBPFLASTER.bau(o, m2, rand)      what lies under it and what it takes: { schichten, zeilen: [[what, amount, unit]], std, aushub }
//   GBPFLASTER.regen(belag, m2, l)   litres that run off when l litres fall on each square metre
import { GBFORM } from './gb_form.js';
import { GBWEG } from './gb_weg.js';
import { GBWEGGRUEN } from './gb_weg_gruen.js';
export const GBPFLASTER = (() => {
  const F = GBFORM,
    { rnd } = F,
    { floor, round, hypot, min, max, abs, cos, sin, tan, atan2, sqrt, ceil, PI } = Math,
    mod = (a, b) => a - b * floor(a / b),
    glatt = (a, b, x) => {
      const t = min(1, max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    r1 = v => round(v * 10) / 10,
    r2 = v => round(v * 100) / 100,
    de = v => String(r1(v)).replace('.', ',');

  // ---------------- the stones ----------------
  // dick: how thick (m), kg: a square metre of them, ab: how much of the rain runs off (mean coefficient, DIN 1986-100 table 9: paving of concrete stones in
  // sand 0.7, grass pavers that are driven on often 0.2, seldom 0.1), schnitt: what is cut away at the edges
  const ART = {
    pflaster: { name: 'Betonpflaster', dick: 0.08, kg: 184, ab: 0.7, toene: ['grau', 'anthrazit', 'sand'] },
    klinker: { name: 'Klinker', dick: 0.052, kg: 110, ab: 0.7, toene: ['rot', 'braun'] },
    rasengitter: { name: 'Rasengittersteine', dick: 0.08, kg: 114, ab: 0.2, toene: ['grau'] },
  };
  const ist = b => !!ART[b];
  const Z = 0.032; // how high the surface lies above the lawn's ground
  // The kinds of bond: 0 rows, each half a stone further; 1 herringbone (a stone is a whole number of times as long as wide); 2 the lattice of grass pavers,
  // 60 × 40 cm with twelve openings like the squares of one colour on a chess board (12 fillers of 8.3 cm fit into them). Sizes with their joint.
  const STEIN = {
    pflaster: { reihe: [0.2, 0.1, 0.0021, 0], fisch: [0.2, 0.1, 0.0021, 1] },
    klinker: { reihe: [0.204, 0.102, 0.0022, 0], fisch: [0.204, 0.102, 0.0022, 1], hochkant: [0.204, 0.056, 0.002, 0] },
    rasengitter: { reihe: [0.6, 0.4, 0.0025, 2] },
  };
  // the row along the edge: metres of a stone along it, across it (clinker stands there on edge, side by side)
  const ZEILE = { pflaster: [0.2, 0.1], klinker: [0.056, 0.204], rasengitter: null };
  // three tones that take turns from stone to stone (linear light), how far one stone differs from the next, how much a stone is clouded in itself, how matt
  const TON = {
    'pflaster grau': { c: [[0.36, 0.353, 0.338], [0.318, 0.312, 0.3], [0.395, 0.385, 0.366]], streu: 0.07, wolke: 0.1, matt: 0.93 }, // prettier-ignore
    'pflaster anthrazit': { c: [[0.082, 0.083, 0.086], [0.066, 0.067, 0.071], [0.1, 0.1, 0.102]], streu: 0.09, wolke: 0.12, matt: 0.9 }, // prettier-ignore
    'pflaster sand': { c: [[0.47, 0.375, 0.262], [0.365, 0.262, 0.172], [0.42, 0.372, 0.308]], streu: 0.08, wolke: 0.42, matt: 0.93 }, // prettier-ignore
    'klinker rot': { c: [[0.262, 0.092, 0.055], [0.2, 0.07, 0.048], [0.31, 0.128, 0.068]], streu: 0.13, wolke: 0.5, matt: 0.8 }, // prettier-ignore
    'klinker braun': { c: [[0.135, 0.07, 0.052], [0.09, 0.055, 0.05], [0.2, 0.098, 0.06]], streu: 0.15, wolke: 0.55, matt: 0.76 }, // prettier-ignore
    'rasengitter grau': { c: [[0.35, 0.342, 0.322], [0.322, 0.315, 0.298], [0.372, 0.362, 0.34]], streu: 0.05, wolke: 0.14, matt: 0.94 }, // prettier-ignore
  };
  const schluessel = o => `weg_pf_${o.belag}_${o.ton}_${o.verband}`;
  function stoff(key) {
    const [, , belag, ton, verband] = key.split('_');
    if (!ist(belag)) return null;
    return Object.assign(
      {
        belag,
        stein: STEIN[belag][verband] || STEIN[belag].reihe,
        zeile: ZEILE[belag] || STEIN[belag].reihe,
        klinker: belag === 'klinker',
      },
      TON[belag + ' ' + ton] || TON[belag + ' ' + ART[belag].toene[0]]
    );
  }

  // ---------------- which stone lies here (the same as pfStein in gb_pflaster3d.js) ----------------
  const LOCH = [0.0475, 0.0775]; // an opening: half its width, and how far its cut corners reach (|x| + |y|)
  function bond([l, w, , kind], x, y) {
    if (kind === 1) {
      const n = round(l / w),
        cx = floor(x / w),
        cy = floor(y / w),
        m = mod(cx - cy, 2 * n);
      if (m < n)
        return { id: [cx - m, cy], p: [x - w * (cx - m + n / 2), y - w * (cy + 0.5)], h: [(n * w) / 2, w / 2] };
      const u = cy + m - n - (n - 1);
      return { id: [cx + 0.5, u + 0.5], p: [x - w * (cx + 0.5), y - w * (u + n / 2)], h: [w / 2, (n * w) / 2] };
    }
    const z = floor(y / w),
      q = x / l + (kind === 2 ? 1 / 3 : 0.5) * mod(z, 2),
      r = { id: [floor(q), z], p: [(q - floor(q) - 0.5) * l, (y / w - z - 0.5) * w], h: [l / 2, w / 2] };
    if (kind === 2) {
      // (the chess board runs on over the joints: a row lies two squares further than the one before)
      const i = floor(x / 0.1 + mod(z, 2) * 2 + 1e-9),
        j = floor(y / 0.1 + 1e-9),
        a = abs(x - (i - mod(z, 2) * 2 + 0.5) * 0.1),
        b = abs(y - (j + 0.5) * 0.1);
      r.feld = [i, j];
      r.offen = mod(i + j, 2) === 0 && max(a, b) < LOCH[0] && a + b < LOCH[1];
    }
    return r;
  }

  // ---------------- the outline of a paving ----------------
  const links = P => (P.reduce((s, q, i) => s + q[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * q[1], 0) < 0 ? P.slice().reverse() : P); // prettier-ignore
  // how far the outline turns at each of its points
  function ecken(P) {
    const n = P.length;
    return P.map((a, i) => {
      const v = P[(i + n - 1) % n],
        w = P[(i + 1) % n],
        d = atan2(w[1] - a[1], w[0] - a[0]) - atan2(a[1] - v[1], a[0] - v[0]);
      return atan2(sin(d), cos(d));
    });
  }
  // the outline moved inwards by d, point for point along the bisector: the row between the two is as wide in a corner as beside it
  function innen(P, d, E = ecken(P)) {
    const n = P.length;
    return P.map((a, i) => {
      const v = P[(i + n - 1) % n],
        w = P[(i + 1) % n],
        l = hypot(w[0] - v[0], w[1] - v[1]) || 1,
        g = atan2(a[1] - v[1], a[0] - v[0]) + E[i] / 2 + PI / 2,
        k = 1 / max(0.45, cos(E[i] / 2));
      void l;
      for (let f = 1; f > 0.05; f *= 0.6) {
        const z = [a[0] + cos(g) * d * k * f, a[1] + sin(g) * d * k * f];
        if (F.abstand(P, z[0], z[1]) > d * f * 0.85) return z;
      }
      return [a[0] + cos(g) * d * 0.05, a[1] + sin(g) * d * 0.05];
    });
  }
  // The direction (radians) a bond is laid in: that of the longest straight stretch, as one stretches the string for it. Of a way whichever way it runs, its two ends
  // count double (there the rows shall meet the gate and the garage squarely); viertel: of the sides of an outline, a right angle counts as the same.
  // klar: the share of the line that runs in it (a round place has none)
  function richtung(L, zu, viertel) {
    const T = viertel ? PI / 2 : PI,
      Q = [];
    let G = 0,
      s = 0;
    for (let i = 0; i < L.length - (zu ? 0 : 1); i++) {
      const q = L[(i + 1) % L.length],
        l = hypot(q[0] - L[i][0], q[1] - L[i][1]);
      if (l < 1e-6) continue;
      Q.push([atan2(q[1] - L[i][1], q[0] - L[i][0]), l, G]);
      G += l;
    }
    if (!zu) for (const q of Q) if (q[2] < 1.5 || q[2] > G - 1.5) q[1] *= 2;
    for (const q of Q) s += q[1];
    const nah = (a, b) => {
      const d = mod(a - b + T / 2, T) - T / 2;
      return d;
    };
    let w = 0,
      best = -1;
    for (let j = 0; j < 180; j++) {
      const a = (T * j) / 180;
      let e = 0;
      for (const q of Q) e += q[1] * Math.exp(-((nah(q[0], a) / 0.07) ** 2));
      if (e > best) [w, best] = [a, e];
    }
    // (to the hair: the mean of what runs about that way)
    let d = 0,
      m = 0;
    for (const q of Q) {
      const e = nah(q[0], w);
      if (abs(e) < 0.12) [d, m] = [d + e * q[1], m + q[1]];
    }
    w += m ? d / m : 0;
    // (turned as little as can be: the bond of a straight thing lies as its own frame)
    if (w > T / 2) w -= T;
    return { w, klar: m / (s || 1) };
  }
  // How a car stands at a place of the garden: along the way it is on (every way, whatever it is made of), else along the longer side of the place or the open roof
  // it is on → a direction [x, y] in the garden, or null where nothing says so. items: the plan's things { typ, x, y, az, o }
  function laengs(items, x, y) {
    let weg = null,
      nah = 0.3,
      platz = null,
      klein = Infinity;
    for (const it of items) {
      const o = it.o || {};
      if (it.typ === 'weg-frei' && o.f && o.f.p) {
        const L = F.welt(it, F.kurve(o.f.p, false, 0.5));
        for (let i = 1; i < L.length; i++) {
          const [a, b] = [L[i - 1], L[i]],
            [ux, uy] = [b[0] - a[0], b[1] - a[1]],
            l = hypot(ux, uy);
          if (l < 1e-6) continue;
          const t = min(1, max(0, ((x - a[0]) * ux + (y - a[1]) * uy) / (l * l))),
            d = hypot(a[0] + ux * t - x, a[1] + uy * t - y) - (o.f.b || o.d || 1) / 2;
          if (d < nah) [nah, weg] = [d, [ux / l, uy / l]];
        }
        continue;
      }
      const frei = it.typ === 'platz-frei' && o.f && o.f.p,
        r = !frei && /^(sitzpavillon|kies|terrasse)$/.test(it.typ) && o.w && o.d;
      if (!frei && !r) continue;
      const P = F.welt(it, frei ? F.kurve(o.f.p, true, 0.4) : [[-o.w / 2, -o.d / 2], [o.w / 2, -o.d / 2], [o.w / 2, o.d / 2], [-o.w / 2, o.d / 2]]); // prettier-ignore
      if (!F.drin(P, x, y)) continue;
      const { w } = richtung(P, true, true),
        [c, s] = [cos(w), sin(w)],
        U = P.map(q => q[0] * c + q[1] * s),
        V = P.map(q => q[1] * c - q[0] * s),
        [lu, lv] = [Math.max(...U) - Math.min(...U), Math.max(...V) - Math.min(...V)];
      // (the smallest place it is on: the roof rather than the yard below it)
      if (lu * lv < klein) [klein, platz] = [lu * lv, lu >= lv ? [c, s] : [-s, c]];
    }
    return weg || platz;
  }
  // the surface as one net. o: { z, w: how the bond is turned, von: a place where a joint shall lie, zeile: the row along the edge [along, across] or null,
  // tritt(x, y) 0 … 1 how much it is driven or walked on, zelle, sockel: its side is seen (no edging hides it) }
  // What its points carry: the picture in metres of the bond – the row along the edge has 1000 m added, so the picture knows it –, and f as in gb_weg.js
  // belag: tone, tone, tone × tread, distance from the edge
  function flaeche(K, P0, key, o) {
    const P = links(P0),
      n = P.length,
      E = ecken(P),
      pos = [],
      uv = [],
      f = [],
      tri = [],
      co = cos(o.w),
      si = sin(o.w),
      punkt = (x, y, z, u, v, s) => {
        const m = o.tritt ? o.tritt(x, y) : 0;
        pos.push(x, y, z);
        uv.push(u, v);
        f.push(1, 1, m, GBWEG.RAND.a(s));
        return pos.length / 3 - 1;
      },
      feld = (x, y) => {
        const a = x - o.von[0],
          b = y - o.von[1];
        return [a * co + b * si, b * co - a * si];
      };
    let I = P;
    const br = o.zeile ? o.zeile[1] : 0;
    let U = 0;
    const S = P.map((q, i) => {
      const w = P[(i + 1) % n],
        s = U;
      U += hypot(w[0] - q[0], w[1] - q[1]);
      return s;
    });
    if (o.zeile) {
      I = innen(P, br, E);
      // (a whole number of stones all round: each a hair longer or shorter)
      const k = (max(1, round(U / o.zeile[0])) * o.zeile[0]) / U,
        weit = i => (abs(E[i]) > 0.3 ? br * tan(E[i] / 2) : 0);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          s0 = S[i],
          s1 = j ? S[j] : U,
          d0 = min(br, max(0, F.abstand(P, I[i][0], I[i][1]))),
          d1 = min(br, max(0, F.abstand(P, I[j][0], I[j][1]))),
          a = punkt(P[i][0], P[i][1], o.z, 1000 + s0 * k, 0, 0),
          b = punkt(P[j][0], P[j][1], o.z, 1000 + s1 * k, 0, 0),
          c = punkt(I[j][0], I[j][1], o.z, 1000 + (s1 - weit(j)) * k, d1, d1),
          d = punkt(I[i][0], I[i][1], o.z, 1000 + (s0 + weit(i)) * k, d0, d0);
        tri.push(a, b, c, a, c, d);
      }
    }
    const N = F.netz(I, o.zelle || 0.5, 0),
      R = F.randVon(P),
      IDX = [];
    for (let i = 0; i < N.s.length; i++) {
      const x = N.pos[i * 2],
        y = N.pos[i * 2 + 1];
      IDX.push(punkt(x, y, o.z, ...feld(x, y), max(0, R.abstand(x, y))));
    }
    for (const i of N.tri) tri.push(IDX[i]);
    // its side, where no edging stands before it
    if (o.sockel)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          s0 = 1000 + S[i],
          s1 = 1000 + (j ? S[j] : U),
          [q, w] = [P[i], P[j]],
          a = punkt(q[0], q[1], -0.03, s0, -0.05, 0),
          b = punkt(w[0], w[1], -0.03, s1, -0.05, 0),
          c = punkt(w[0], w[1], o.z, s1, 0, 0),
          d = punkt(q[0], q[1], o.z, s0, 0, 0);
        tri.push(a, b, c, a, c, d);
      }
    const nor = new Array(pos.length).fill(0);
    for (let i = 2; i < nor.length; i += 3) nor[i] = 1;
    if (o.sockel) {
      // (the last 4 n corners stand upright, looking outwards)
      const v = pos.length / 3 - 4 * n;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          l = hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) || 1;
        for (let e = 0; e < 4; e++) {
          const m = (v + i * 4 + e) * 3;
          nor[m] = (P[j][1] - P[i][1]) / l;
          nor[m + 1] = -(P[j][0] - P[i][0]) / l;
          nor[m + 2] = 0;
        }
      }
    }
    K.netz(key, { pos, nor, uv, f, tri });
    return { U, feld };
  }

  // ---------------- edging stones of concrete ----------------
  // straight pieces of a metre, of half and a quarter of one in a bend, their upper edges chamfered, a hair of a gap between two; each its own grey
  // L: the line of their middle, t: how thick, zu: closed → metres
  const BORD = { grau: [0.92, 0.98, 0.97], dunkel: [0.3, 0.32, 0.33], warm: [1.0, 0.98, 0.88] };
  function randsteine(K, L, o = {}) {
    if (!L || L.length < 2) return 0;
    const S = GBWEG.sammler(),
      Zg = GBWEG.zug(L, !!o.zu),
      G = Zg.L,
      t = o.t || 0.06,
      z1 = o.z ?? 0.05,
      f = 0.009,
      n = max(1, round(G)),
      k = (o.k || 0) + 71,
      STK = [];
    for (let i = 0; i < n; i++) {
      const a = (G * i) / n,
        b = (G * (i + 1)) / n,
        A = Zg.bei(a + 0.02).u,
        C = Zg.bei((a + b) / 2).u,
        B = Zg.bei(b - 0.02).u,
        dreh = abs(atan2(A[0] * C[1] - A[1] * C[0], A[0] * C[0] + A[1] * C[1])) + abs(atan2(C[0] * B[1] - C[1] * B[0], C[0] * B[0] + C[1] * B[1])), // prettier-ignore
        m = dreh > 0.42 ? 4 : dreh > 0.12 ? 2 : 1;
      for (let j = 0; j < m; j++) STK.push([a + ((b - a) * j) / m, a + ((b - a) * (j + 1)) / m]);
    }
    const TON0 = BORD[o.ton] || BORD.grau,
      // (across, up, how the face there looks)
      Q = [
        [-t / 2, -0.06, -1, 0],
        [-t / 2, z1 - f, -1, 0],
        [-t / 2 + f, z1, 0, 1],
        [t / 2 - f, z1, 0, 1],
        [t / 2, z1 - f, 1, 0],
        [t / 2, -0.06, 1, 0],
      ],
      FL = [
        [0, 1, -1, 0],
        [1, 2, -0.7, 0.7],
        [2, 3, 0, 1],
        [3, 4, 0.7, 0.7],
        [4, 5, 1, 0],
      ];
    STK.forEach(([a, b], i) => {
      GBWEG.stueck(S);
      const p = Zg.bei(a),
        q = Zg.bei(b),
        l = hypot(q.p[0] - p.p[0], q.p[1] - p.p[1]) || 1,
        u = [(q.p[0] - p.p[0]) / l, (q.p[1] - p.p[1]) / l],
        v = [-u[1], u[0]],
        g = min(0.002, l * 0.1),
        dz = (rnd(i, k) - 0.5) * 0.003, // (set with the mallet: not one is level with the next to a millimetre)
        e = 0.93 + 0.13 * rnd(i, k + 1),
        c = TON0.map(w => w * e),
        u0 = rnd(i, k + 2) * 3,
        ort = (s, w, z) => [p.p[0] + u[0] * s + v[0] * w, p.p[1] + u[1] * s + v[1] * w, z + (z > 0 ? dz : 0)];
      let quer = 0;
      for (const [m, j, nx, nz] of FL) {
        const [w0, h0] = Q[m],
          [w1, h1] = Q[j],
          br = hypot(w1 - w0, h1 - h0),
          x = [ort(g, w0, h0), ort(l - g, w0, h0), ort(l - g, w1, h1), ort(g, w1, h1)],
          uvs = [[u0, quer], [u0 + l, quer], [u0 + l, quer + br], [u0, quer + br]], // prettier-ignore
          // (darker where it stands in the soil)
          hell = [h0, h0, h1, h1].map(z => (z < 0 ? 0.55 : 1)),
          I = x.map((r, d) => GBWEG.punkt(S, r[0], r[1], r[2], v[0] * nx, v[1] * nx, nz, c.map(w => w * hell[d]), ...uvs[d])); // prettier-ignore
        S.tri.push(I[0], I[1], I[2], I[0], I[2], I[3]);
        quer += br;
      }
      // its two ends
      for (const [s, um] of [
        [g, -1],
        [l - g, 1],
      ]) {
        const I = Q.map(([w, h]) => GBWEG.punkt(S, ...ort(s, w, h), u[0] * um, u[1] * um, 0, c.map(x => x * (h < 0 ? 0.5 : 0.86)), u0 + w, h)); // prettier-ignore
        for (let j = 1; j + 1 < I.length; j++)
          S.tri.push(...(um > 0 ? [I[0], I[j + 1], I[j]] : [I[0], I[j], I[j + 1]]));
      }
    });
    GBWEG.ablegen(K, 'weg_randstein', S);
    return G;
  }
  const bordTon = o =>
    o.belag === 'pflaster' && o.ton === 'anthrazit' ? 'dunkel' : o.ton === 'sand' ? 'warm' : 'grau';

  // ---------------- grass in the openings ----------------
  // blades of the lattice's own openings, scarce where the wheels run
  function halme(K, P0, key, o, k) {
    const S = GBWEG.sammler(),
      A = stoff(key).stein,
      P = links(P0),
      D = F.feld(P, 0.15),
      B = F.kasten(P),
      co = cos(o.w),
      si = sin(o.w),
      // the bond's frame over the outline's box
      X = [
        [B[0], B[2]],
        [B[1], B[2]],
        [B[1], B[3]],
        [B[0], B[3]],
      ].map(([x, y]) => [(x - o.von[0]) * co + (y - o.von[1]) * si, (y - o.von[1]) * co - (x - o.von[0]) * si]),
      x0 = floor(min(...X.map(q => q[0])) / 0.1),
      x1 = ceil(max(...X.map(q => q[0])) / 0.1),
      y0 = floor(min(...X.map(q => q[1])) / 0.1),
      y1 = ceil(max(...X.map(q => q[1])) / 0.1),
      Q = [];
    for (let j = y0; j < y1; j++)
      for (let i = x0; i < x1; i++) {
        const u = (i + 0.5) * 0.1,
          v = (j + 0.5) * 0.1;
        if (!bond(A, u, v).offen) continue;
        const x = o.von[0] + u * co - v * si,
          y = o.von[1] + u * si + v * co;
        if (D(x, y) < 0.05) continue;
        let m = o.tritt ? o.tritt(x, y) : 0;
        if (m >= 1) m -= 1;
        if (rnd(i * 1.7 + j * 31.3, k) < 0.95 - 0.8 * m) Q.push([x, y, m, i * 7 + j * 311]);
      }
    // (a large yard: fewer openings with blades of their own, the picture has green in all of them)
    const n = min(760, Q.length);
    for (let i = 0; i < n; i++) {
      const [x, y, m, s] = Q[floor(((i + 0.5) * Q.length) / n)],
        a = rnd(s, k + 1) * 2 * PI;
      GBWEG.buschel(
        S,
        x + (rnd(s, k + 2) - 0.5) * 0.03,
        y + (rnd(s, k + 3) - 0.5) * 0.03,
        cos(a),
        sin(a),
        s,
        (0.072 + 0.05 * rnd(s, k + 4)) * (1 - 0.45 * m),
        4 + floor(rnd(s, k + 5) * 3)
      );
    }
    GBWEG.ablegen(K, 'weg_lose', S);
    return Q.length;
  }

  // ---------------- what lies under it, what it takes ----------------
  // Whoever walks needs 20 cm of gravel, a car 35 cm (makers and builders' merchants ask for at least 25 cm under a car and 30 to 45 cm where the ground freezes:
  // docs/features/natur-pflaster.md), over it 4 cm of chippings drawn off level; joints of 3 to 5 mm. Gravel is ordered loose: a quarter more than it is thick when tamped.
  const TRAG = { fuss: 0.2, auto: 0.35 },
    BETT = 0.04,
    LOSE = 1.25,
    GRUBE = 0.15; // the gravel reaches this far beyond the edge: the edging stones stand on it
  const WORT = { grau: 'grau', anthrazit: 'anthrazit', sand: 'sandsteinfarben', rot: 'rot', braun: 'braun' };
  function bau(o, m2, U) {
    const A = ART[o.belag],
      auto = o.last === 'auto',
      trag = TRAG[o.last] || TRAG.fuss,
      hoch = o.verband === 'hochkant',
      dick = hoch ? 0.1 : A.dick,
      grube = m2 + U * GRUBE,
      tief = trag + BETT + dick - 0.01,
      [l, w, g] = STEIN[o.belag][o.verband] || STEIN[o.belag].reihe,
      // what the joints take: their share of the surface, as deep as the stone
      fuge = 1 - ((l - 2 * g) * (w - 2 * g)) / (l * w),
      // (herringbone and round edges are cut more)
      schnitt = o.verband === 'fisch' ? 1.1 : 1.05,
      R = [];
    R.push(['Boden abtragen und seitlich lagern, den Mutterboden getrennt', r1(grube * tief), 'm³']);
    // the good soil on top stays in the garden, what lies below has to go
    const weg = grube * max(0, tief - 0.2) * LOSE;
    if (weg > 1.5) R.push(['Boden abfahren (lose gemessen)', r1(weg), 'm³']);
    R.push(['Wegevlies, wasserdurchlässig', r1(grube * 1.1), 'm²']);
    R.push([`Schotter 0/32 als Tragschicht, ${round(trag * 100)} cm fest gerüttelt`, r2(grube * trag * LOSE), 'm³']);
    R.push(['Wegesplitt 2/5 als Bett, 4 cm', r2(m2 * BETT * 1.1), 'm³']);
    if (o.belag === 'rasengitter') {
      R.push(['Rasengittersteine aus Beton, 60 × 40 × 8 cm', ceil((m2 / 0.24) * 1.04 - 1e-6), 'Stück']);
      R.push(['Erde und Kompost mit Splitt, für die Öffnungen', r2(m2 * 0.42 * 0.06), 'm³']);
      R.push(['Rasensaat (zäher Parkplatzrasen, 25 g je m²)', r1(m2), 'm²']);
    } else {
      R.push([
        o.belag === 'pflaster'
          ? `Betonpflaster ${WORT[o.ton]}, 20 × 10 × 8 cm`
          : `Pflasterklinker ${hoch ? 'hochkant, ' : ''}${WORT[o.ton]}, 20 × 10 × 5,2 cm`,
        r1(m2 * schnitt),
        'm²',
      ]);
      R.push(['Fugensand 0/2, eingekehrt', r2(max(0.02, m2 * fuge * dick * 1.1)), 'm³']);
    }
    if (U > 0.3) {
      if (o.rand === 'bord') {
        R.push([`Randsteine aus Beton, 100 × 25 × ${auto ? 8 : 5} cm`, ceil(U - 0.05), 'Stück']);
        R.push(['Beton für die Randsteine, erdfeucht', r2(max(0.05, U * (auto ? 0.05 : 0.035))), 'm³']);
      } else if (o.rand === 'buendig') R.push(['Beton unter der Randreihe, erdfeucht', r2(max(0.05, U * 0.025)), 'm³']);
    }
    // hours of one person with spade, barrow and a hired plate compactor (assumed): digging and wheeling out 1.2 h a cubic metre, gravel in and tamped 1 h, stones laid
    // one by one 45 minutes a square metre, the lattice 20, edging stones 20 minutes a metre
    const std =
      grube * tief * 1.2 + grube * trag * 1 + m2 * (o.belag === 'rasengitter' ? 0.35 : hoch ? 1.1 : 0.75) + U * 0.33;
    return {
      trag,
      dick,
      tief,
      zeilen: R,
      std,
      aushub: grube * tief,
      // what one has delivered (kg): gravel, bedding, stones
      kg: grube * trag * LOSE * 1700 + m2 * BETT * 1.1 * 1700 + m2 * (hoch ? 200 : A.kg),
      stueck: round(m2 / (l * w)),
    };
  }
  const regen = (belag, m2, l = 20) => (ART[belag] ? ART[belag].ab * m2 * l : 0);
  function liste(K, B, o, m2, U, info) {
    const W = bau(o, m2, U);
    for (const [was, n, e] of W.zeilen) K.fl('Garten', was, n, e);
    B.info = Object.assign(info, {
      std: W.std,
      aushub: W.aushub,
      pflaster: { belag: o.belag, m2: r1(m2), rand: r1(U), trag: W.trag, kg: W.kg, stueck: W.stueck, last: o.last },
    });
  }

  // ---------------- a way ----------------
  const NAME = {
    pflaster: ['Pflasterweg', 'Einfahrt aus Betonpflaster', 'Gepflasterter Platz'],
    klinker: ['Klinkerweg', 'Einfahrt aus Klinker', 'Klinkerplatz'],
    rasengitter: ['Weg aus Rasengittersteinen', 'Einfahrt aus Rasengittersteinen', 'Stellplatz aus Rasengittersteinen'],
  };
  // where the wheels of a car run: 1.5 m from one to the other
  const spur = d => glatt(0.4, 0.62, d) * (1 - glatt(0.86, 1.1, d));
  function weg(K, T0, o0, B, C) {
    const o = rein(o0, { ...o0 }),
      { L, b, k } = C,
      auto = o.last === 'auto',
      bord = o.rand === 'bord',
      t = auto ? 0.08 : 0.05,
      key = schluessel(o),
      R = richtung(L),
      BD = F.band(L, b, { natur: 0, k, kappe: 0, weite: C.weite }),
      P = BD.P,
      // rows lie across the way one drives, a herringbone points along it
      w = R.w - PI / 2 + (STEIN[o.belag][o.verband][3] === 1 ? PI / 4 : 0),
      Zg = GBWEG.zug(L),
      M = Zg.bei(Zg.L / 2),
      zeile = ZEILE[o.belag],
      innenB = b / 2 - (zeile ? zeile[1] : 0),
      // a joint runs along the left row, so that a straight way has whole stones on both sides wherever its width allows it
      von = [M.p[0] + M.n[0] * innenB, M.p[1] + M.n[1] * innenB],
      q = nahe(L),
      // (a car's tracks have 1 added: they are dark, where feet go it is swept pale)
      tritt =
        auto && b >= 2 ? (x, y) => 1 + 0.95 * spur(q(x, y)) : (x, y) => 0.75 * (1 - glatt(b * 0.16, b * 0.42, q(x, y))),
      m2 = F.inhalt(P),
      skizze = GBWEG.leicht || o.skizze,
      U = GBWEG.zug(BD.l).L + GBWEG.zug(BD.r).L;
    flaeche(K, P, key, {
      z: Z,
      w,
      von,
      zeile,
      tritt,
      zelle: max(auto ? 0.3 : 0.4, sqrt(m2 / 900)),
      sockel: !bord,
    });
    B.name = NAME[o.belag][auto && b >= 2.2 ? 1 : 0];
    if (bord) {
      const E = F.band(L, b + t, { natur: 0, k, kappe: 0, weite: C.weite }),
        s = { t, z: Z + 0.022, ton: bordTon(o) };
      randsteine(K, E.l, { ...s, k });
      randsteine(K, E.r, { ...s, k: k + 40 });
    } else if (o.rand === 'stahl') {
      const E = F.band(L, b + 0.012, { natur: 0, k, kappe: 0, weite: C.weite });
      GBWEG.rand(K, E.l, 'stahl', { k, aussen: 1 });
      GBWEG.rand(K, E.r, 'stahl', { k: k + 40, aussen: -1 });
      GBWEG.randListe(K, U, 'stahl');
    }
    if (o.belag === 'rasengitter' && !skizze) halme(K, P, key, { w, von, tritt }, k);
    GBWEG.gehen(K, L, b * 0.98, Z, 'stone');
    const weit = F.band(L, b + (bord ? 2 * t : 0) + 0.04, { natur: 0, k, kappe: 0, weite: C.weite });
    B.bareForm = weit.P;
    B.umriss = links(P);
    // (along its two sides: at its ends one drives in and out)
    if (!skizze) gruen(K, [weit.r, weit.l.slice().reverse()], o, k, auto ? 0.36 : 0.55, Zg, b);
    liste(K, B, o, m2, U, { weg: { lang: r1(C.G), breit: b } });
    return B;
  }
  // how far (x, y) lies from the middle line
  const nahe = L => {
    const R = F.randVon(L, true);
    return (x, y) => R.nah(x, y, 9);
  };
  // what grows beside it along the lines R (the covering to their left), and the leaves of autumn on it
  function gruen(K, R, o, k, dicht, Zg, b) {
    const wie = o.rand === 'buendig' ? 'platten' : 'rand';
    K.P.push(
      GBWEGGRUEN.teil(
        R.flatMap((L, i) => GBWEGGRUEN.saum(GBWEG.zug(L), { k: k + i * 40, wie, dicht })),
        Zg ? GBWEGGRUEN.laub(Zg, { k, b, z: Z }) : []
      )
    );
  }

  // ---------------- a place ----------------
  function platz(K, T0, o0, B) {
    const o = rein(o0, { ...o0 }),
      P = links(F.umriss(o.f)),
      k = abs(round(o.f.p[0][0] * 7.3) * 31 + round(o.f.p[0][1] * 5.9) * 17) % 997,
      m2 = F.inhalt(P),
      U = F.laenge(P, true),
      auto = o.last === 'auto',
      bord = o.rand === 'bord',
      t = auto ? 0.08 : 0.05,
      key = schluessel(o),
      R = richtung(P, true, true),
      // along its straight sides; one without a direction of its own lies as the thing was put down
      w0 = R.klar > 0.3 ? R.w : 0,
      w = w0 + (STEIN[o.belag][o.verband][3] === 1 ? PI / 4 : 0),
      zeile = ZEILE[o.belag],
      // a joint in the corner that lies furthest to the left and below in that direction
      von = innen(P, zeile ? zeile[1] : 0).reduce((a, q) => (q[0] * (cos(w0) - sin(w0)) + q[1] * (sin(w0) + cos(w0)) < a[0] * (cos(w0) - sin(w0)) + a[1] * (sin(w0) + cos(w0)) ? q : a)), // prettier-ignore
      tritt = (x, y) => 0.3 + 0.25 * GBWEG.rausch(x * 0.7 + 3.1, y * 0.7 - 1.7);
    flaeche(K, P, key, { z: Z, w, von, zeile, tritt, zelle: max(0.5, sqrt(m2 / 700)), sockel: !bord });
    B.drape = true;
    B.top = 0.1;
    B.name = NAME[o.belag][2];
    B.terrasse = !auto;
    if (bord) randsteine(K, [...innen(P, -t / 2)], { zu: true, t, z: Z + 0.022, ton: bordTon(o), k });
    else if (o.rand === 'stahl') GBWEG.randListe(K, GBWEG.rand(K, P, 'stahl', { zu: true, k, aussen: -1 }), 'stahl');
    if (o.belag === 'rasengitter' && !o.skizze) halme(K, P, key, { w, von, tritt }, k);
    if (!o.skizze) gruen(K, [[...P, P[0]]], o, k, auto ? 0.36 : 0.5);
    // one walks on it: squares, each at the height of the ground at its own place
    const q = max(0.6, sqrt(m2 / 150)),
      C = F.kasten(P);
    for (let x = C[0] + q / 2; x < C[1]; x += q)
      for (let y = C[2] + q / 2; y < C[3]; y += q)
        if (F.drin(P, x, y))
          K.W.push([-q / 2 - 0.02, q / 2 + 0.02, -q / 2 - 0.02, q / 2 + 0.02, Z, { x, y, w: 0 }, 'stone']);
    if (bord) B.bareForm = innen(P, -t - 0.02);
    liste(K, B, o, m2, U, { platz: { flaeche: r1(m2), art: o.belag } });
    return B;
  }

  // ---------------- the choices ----------------
  const RAND = new Set(['bord', 'buendig', 'stahl']);
  // o: as given, r: as it is kept. A plan without paving knows none of these words
  function rein(o, r) {
    if (!ist(r.belag)) {
      for (const k of ['ton', 'verband', 'last']) delete r[k];
      if (r.rand === 'buendig') r.rand = 'weich';
      return r;
    }
    const A = ART[r.belag];
    r.ton = A.toene.includes(o.ton) ? o.ton : A.toene[0];
    r.verband = STEIN[r.belag][o.verband] ? o.verband : r.belag === 'klinker' ? 'fisch' : 'reihe';
    r.last = o.last === 'auto' ? 'auto' : 'fuss';
    // paving needs an edge that holds it: what thins out into the lawn ends with a row set in concrete
    if (!RAND.has(r.rand)) r.rand = r.rand === 'weich' || !r.rand ? 'buendig' : 'bord';
    return r;
  }
  const fuer = b => o => o.belag === b,
    WAHL = [
      {
        k: 'ton',
        name: 'Farbe',
        def: 'grau',
        opt: [
          { id: 'grau', name: 'Grau', text: 'der günstige, schlichte Stein', wenn: fuer('pflaster') },
          {
            id: 'anthrazit',
            name: 'Anthrazit',
            text: 'fast schwarz, wird mit den Jahren heller',
            wenn: fuer('pflaster'),
          },
          { id: 'sand', name: 'Sandstein', text: 'gelb, braun und grau gemischt', wenn: fuer('pflaster') },
          { id: 'rot', name: 'Rot', text: 'gebrannter Ton, jeder Stein ein wenig anders', wenn: fuer('klinker') },
          { id: 'braun', name: 'Braun', text: 'dunkel gebrannt, mit blauen Stellen', wenn: fuer('klinker') },
        ],
        wenn: o => o.belag === 'pflaster' || o.belag === 'klinker',
      },
      {
        k: 'verband',
        name: 'Muster',
        def: 'reihe',
        opt: [
          { id: 'reihe', name: 'In Reihen', text: 'jede Reihe um einen halben Stein versetzt' },
          { id: 'fisch', name: 'Fischgrät', text: 'die Steine halten einander fest, auch wenn ein Auto lenkt' },
          {
            id: 'hochkant',
            name: 'Hochkant',
            text: 'schmale Steine, dicht an dicht, sehr fest',
            wenn: fuer('klinker'),
          },
        ],
        wenn: o => o.belag === 'pflaster' || o.belag === 'klinker',
      },
      {
        k: 'last',
        name: 'Trägt',
        def: 'fuss',
        opt: [
          { id: 'fuss', name: 'Menschen', text: 'zum Gehen und Sitzen, 20 cm Schotter darunter' },
          { id: 'auto', name: 'Ein Auto', text: 'bis zwei Tonnen, 35 cm Schotter darunter' },
        ],
        wenn: o => ist(o.belag),
      },
    ];
  const TEXT = {
    pflaster: 'fest und eben, für Autos, Tonnen und Kinderwagen',
    klinker: 'gebrannter Ton, warm in der Farbe, hält hundert Jahre',
    rasengitter: 'trägt ein Auto, in den Öffnungen wächst Gras',
  };
  const BELAEGE = Object.keys(ART).map(id => ({ id, name: id === 'rasengitter' ? 'Rasengitter' : ART[id].name, text: TEXT[id] })); // prettier-ignore

  // ---------------- the adviser's words ----------------
  // B: the built thing → [[level, key, sentence, more] …]
  function rat(B) {
    const I = B.extra || B.info || {},
      p = I.pflaster;
    if (!p) return [];
    const nm = (B.facts && B.facts.name) || B.name || 'Pflaster',
      auto = p.last === 'auto',
      cm = round(p.trag * 100),
      t = p.kg / 1000,
      out = [
        [
          'tipp',
          'pflaster-bau',
          auto
            ? `${nm}, ${de(p.m2)} m²: Ein Auto wiegt zwei Tonnen, darunter gehören ${cm} cm Schotter.`
            : `${nm}, ${de(p.m2)} m²: Darunter gehören ${cm} cm Schotter und 4 cm Splitt, dann wackelt kein Stein.`,
          `Schotter in Lagen von 15 cm einfüllen und jede fest rütteln, darauf den Splitt glatt abziehen. Die Fläche fällt 2 bis 3 cm je Meter, vom Haus weg. Schotter, Splitt und Steine wiegen zusammen etwa ${t >= 10 ? round(t) : de(t)} t: liefern lassen.` +
            (auto
              ? ' Stößt die Einfahrt an die Straße, vorher bei der Gemeinde fragen: Der Bordstein wird dort abgesenkt.'
              : p.belag === 'rasengitter'
                ? ' Barfuß geht es sich darauf schlecht.'
                : ''),
        ],
      ];
    if (p.m2 >= 8) {
      const l = round(regen(p.belag, p.m2, 20) / 10) * 10;
      out.push([
        'tipp',
        'pflaster-regen',
        p.belag === 'rasengitter'
          ? `Hier versickert das meiste: Bei einem kräftigen Regen laufen von ${de(p.m2)} m² nur etwa ${l} Liter ab.`
          : `Bei einem kräftigen Regen laufen von ${de(p.m2)} m² etwa ${l} Liter ab.`,
        p.belag === 'rasengitter'
          ? 'Gerechnet mit 20 Litern Regen je Quadratmeter: Zwei Zehntel fließen ab, wenn oft ein Auto darüberfährt (DIN 1986-100), der Rest geht in den Boden. Für solche Flächen verlangen viele Gemeinden weniger Regenwassergebühr oder keine.'
          : 'Gerechnet mit 20 Litern Regen je Quadratmeter: Sieben Zehntel fließen ab (DIN 1986-100), der Rest versickert in den Fugen. Am besten läuft das Wasser in ein Beet oder den Rasen, nicht auf die Straße. Rasengitter lassen das meiste durch.',
      ]);
    }
    return out;
  }

  // ---------------- entered where ways and places look ----------------
  for (const id in ART) {
    GBWEG.MEHR[id] = weg;
    GBWEG.NAME[id] = NAME[id][0];
    GBWEG.MIT_RAND.add(id);
    GBWEG.MEHR_RAT[id] = rat;
  }
  GBWEG.BELAEGE.push(...BELAEGE);
  GBWEG.MEHR_WAHL.push(...WAHL);
  GBWEG.MEHR_REIN.push(rein);
  // the cards: ways to walk on, and a driveway in each of the three
  const fahrt = b => ({ p: [[-4.6, -0.9], [-1.6, -0.62], [1.6, 0.55], [4.6, 0.9]], b }); // prettier-ignore
  for (const [id, name, text, o, f] of [
    ['pflaster', 'Pflasterweg', 'Betonpflaster zwischen Randsteinen: eben und fest, für Tonnen, Kinderwagen und Rollstuhl.', { belag: 'pflaster', rand: 'bord' }, GBWEG.bogen(1.2)], // prettier-ignore
    ['klinker', 'Klinkerweg', 'Gebrannte Steine im Fischgrät, am Rand hochkant. Die Farbe bleibt, auch nach Jahrzehnten.', { belag: 'klinker', rand: 'buendig' }, GBWEG.bogen(1.2)], // prettier-ignore
    ['einfahrt', 'Einfahrt aus Betonpflaster', 'Drei Meter breit und fest genug für ein Auto: vom Tor bis vor die Garage ziehen, gerade oder im Bogen.', { belag: 'pflaster', rand: 'bord', last: 'auto' }, fahrt(3)], // prettier-ignore
    ['einfahrt-klinker', 'Einfahrt aus Klinker', 'Rote Klinker im Fischgrät: Die Steine halten einander fest, wenn ein Auto lenkt.', { belag: 'klinker', rand: 'bord', last: 'auto' }, fahrt(3)], // prettier-ignore
    ['einfahrt-gitter', 'Einfahrt aus Rasengittersteinen', 'Trägt ein Auto und bleibt grün: In den Öffnungen wächst Gras, der Regen versickert.', { belag: 'rasengitter', rand: 'bord', last: 'auto' }, fahrt(3)], // prettier-ignore
  ])
    GBWEG.KARTEN.push({ id, name, text, o, f });
  // … and places: a yard and a terrace with straight sides, a parking place
  const eckig = (w, d) => ({ zu: true, p: [[-w / 2, -d / 2, 1], [w / 2, -d / 2, 1], [w / 2, d / 2, 1], [-w / 2, d / 2, 1]] }), // prettier-ignore
    PLATZ = [
      ['pflaster', 'Gepflasterter Platz', 'Hof oder Terrasse aus Betonpflaster: eben und fest, der günstigste Stein.', { belag: 'pflaster', ton: 'sand', rand: 'bord' }, eckig(5, 4)], // prettier-ignore
      ['klinker', 'Klinkerplatz', 'Terrasse aus gebrannten Steinen im Fischgrät, am Rand hochkant.', { belag: 'klinker', rand: 'buendig' }, eckig(4.4, 3.8)], // prettier-ignore
      ['rasengitter', 'Stellplatz aus Rasengittersteinen', 'Platz für ein Auto, 2,5 × 5 m. Gras wächst in den Öffnungen, der Regen versickert.', { belag: 'rasengitter', rand: 'bord', last: 'auto' }, eckig(2.5, 5)], // prettier-ignore
    ].map(([id, name, text, o, f]) => ({ id, name, text, o, f }));

  return {
    ART,
    STEIN,
    ZEILE,
    TON,
    LOCH,
    Z,
    ist,
    rein,
    stoff,
    schluessel,
    bond,
    bau,
    regen,
    rat,
    platz,
    randsteine,
    innen,
    richtung,
    laengs,
    BELAEGE,
    WAHL,
    PLATZ,
    NAME,
    TEXT,
  };
})();
if (typeof window !== 'undefined') window.GBPFLASTER = GBPFLASTER;
