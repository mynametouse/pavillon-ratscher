// ===================== planer: the net's map of a photo becomes hedges (HECKENSPUR, pure) =====================
// The map (hecken_netz.js) says for every half metre how much it looks like a hedge. Every cell votes for the lines that run through it; along the best line the stretch is taken that has
// most to say for itself (a gate does not end a hedge, a drive does), its width is what the cells across add up to, then its cells are gone and the next line is looked for.
// What runs along the border runs exactly along it: so people plant, and so it looks right on the plan.
//   HECKENSPUR.suche(K) → [{ a: [x, y], b: [x, y], breite, s, l }]      metres of the property; s 0 … 1: about how often such a hedge is one
//   HECKENSPUR.sucheStueck(K, o)        the same as a generator, one line after the other: whoever runs it can let the page have its turn between them
//   HECKENSPUR.anGrenze(L, ring) → the same hedges; what runs along the border runs exactly along it, round its bends, too: { …, a, b, p: [[x, y] …], grenze: true }.
//                                       One that goes on past a corner becomes pieces: one for each side it stands at, and the neighbours' (without grenze).
//                                       ganz: most of the side or of the hedge lies there, which speaks for a hedge
//   HECKENSPUR.seite(K, line) → { anteil, s, abstand, breite }        a side of the border: the part of it along which the photo shows a hedge, how sure, how far beside the line it runs
//                                                                     (metres, positive: to the left of the way the line runs)
//   HECKENSPUR.ecken(Z, K) → Z          those that nearly meet do meet, unless the map shows a gate or a path between them; Z: [{ p: [[x, y] …], breite, … }]
//   HECKENSPUR.ohne(K, houses) → the map without what lies on them: a flat roof's parapet looks like a hedge
//   HECKENSPUR.wert(K, x, y) → 0 … 1       the map at a place, between its cells
import { GBFORM } from '../../gbau/gb_form.js';
import { RINGSUM } from './ringsum_rein.js';
export const HECKENSPUR = (() => {
  const { min, max, abs, hypot, floor, ceil, round, sin, cos, exp, PI } = Math,
    AB = 0.3, // cells below say nothing
    LOHN = 0.42, // what a metre of a stretch must show to be worth having …
    LEER = 0.2, // … and what is not even this, over so many metres, is a drive: there a hedge ends. A garden gate is narrower
    TOR = 1.9,
    KURZ = 2.5, // m: shorter is a bush
    WINKEL = 72, // directions
    SPALT = 0.5, // m between two parallel lines
    NAH = 0.8, // m: so far beside the line a cell still belongs to it
    BEI = 2, // m: a hedge that far from the border is the border's …
    SCHIEF = 3.2, // … and may end so far from it: on a dull photo the line runs a little askew
    TEIL = 3, // m: what stands beside the border for so long is the border's, too, even if most of it does not. That it is a hedge has to be clear without the border, then
    REST = 3, // m: what goes on past the corner of the property and is longer than this is a hedge, too: the neighbours'. A shorter stump belongs to nobody
    FERN = 12, // m: a house farther off says nothing
    KURZ_KLAR = 3, // under 8 m a line has to be the clearer the shorter it is (so much in logits for one of no length)
    ECKE = 4, // m: a hedge that ends so near to another one goes on to it …
    ZWISCHEN = 0.4, // … when it looks so much like a hedge all the way between them; …
    ECKNAH = 1.2, // … when it is as near as this …
    KAUM = 0.15, // … so much is enough
    UEBER = 2.5, // m: one that runs so far past a corner is cut there
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function wert(K, x, y, F = K.P) {
    const u = clamp((x - K.x0) / K.m - 0.5, 0, K.b - 1.001),
      v = clamp((K.y0 - y) / K.m - 0.5, 0, K.h - 1.001),
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      p = j * K.b + i,
      r = K.b > 1 ? 1 : 0,
      d = K.h > 1 ? K.b : 0;
    return (1 - b) * ((1 - a) * F[p] + a * F[p + r]) + b * ((1 - a) * F[p + d] + a * F[p + d + r]);
  }
  function ohne(K, haeuser) {
    const P = Float32Array.from(K.P);
    for (const { grundriss } of haeuser) {
      const [x0, x1, y0, y1] = GBFORM.kasten(grundriss),
        i0 = max(0, floor((x0 - K.x0) / K.m)),
        i1 = min(K.b - 1, floor((x1 - K.x0) / K.m)),
        j1 = min(K.h - 1, floor((K.y0 - y0) / K.m));
      for (let j = max(0, floor((K.y0 - y1) / K.m)); j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          if (GBFORM.abstand(grundriss, K.x0 + (i + 0.5) * K.m, K.y0 - (j + 0.5) * K.m) > -0.2) P[j * K.b + i] = 0;
    }
    return { ...K, P };
  }
  // the stretch of a row of numbers with the greatest sum over what it costs. It ends where nothing at all stands for as long as a car is wide (weit: so many of the numbers)
  function strecke(Z, preis, weit) {
    let best = { v: 0, i: 0, j: -1 },
      s = 0,
      von = 0,
      leer = 0;
    for (let i = 0; i < Z.length; i++) {
      s += Z[i] - preis;
      leer = Z[i] < LEER ? leer + 1 : 0;
      if (s <= 0 || leer >= weit) ((s = 0), (von = i + 1));
      else if (s > best.v) best = { v: s, i: von, j: i };
    }
    return best;
  }
  // along a line through p with the direction (c, s): what the map shows every half cell, the best of three close together
  function profil(Q, p, c, s, von, bis, m) {
    const Z = [];
    for (let t = von; t <= bis; t += m) {
      const x = p[0] + c * t,
        y = p[1] + s * t;
      Z.push(max(wert(Q, x, y), wert(Q, x - s * 0.35, y + c * 0.35), wert(Q, x + s * 0.35, y - c * 0.35)));
    }
    return Z;
  }

  function* sucheStueck(K, { hoechstens = 80, haeuser = [] } = {}) {
    const Q = { ...K, P: Float32Array.from(K.P) },
      { b, h, m } = K,
      cx = K.x0 + (b * m) / 2,
      cy = K.y0 - (h * m) / 2,
      R = hypot(b, h) * m,
      N = ceil(R / SPALT) + 4,
      CS = Array.from({ length: WINKEL }, (_, t) => [cos((t * PI) / WINKEL), sin((t * PI) / WINKEL)]),
      S = new Float32Array(WINKEL * N),
      stimme = (i, w) => {
        const x = ((i % b) + 0.5) * m - (b * m) / 2,
          y = (h * m) / 2 - (floor(i / b) + 0.5) * m;
        for (let t = 0; t < WINKEL; t++) S[t * N + round((y * CS[t][0] - x * CS[t][1]) / SPALT + N / 2)] += w;
      },
      aus = [];
    for (let i = 0; i < b * h; i++) if (Q.P[i] >= AB) stimme(i, Q.P[i]);
    for (let mal = 0; mal < 3 * hoechstens && aus.length < hoechstens; mal++) {
      yield;
      // the lines with the most votes, and of each the stretch
      const T = [];
      for (let k = 0; k < S.length; k++) {
        if (S[k] < 2 || (T.length === 12 && S[k] <= T[11][0])) continue;
        T.push([S[k], k]);
        T.sort((p, q) => q[0] - p[0]);
        if (T.length > 12) T.pop();
      }
      let best = null;
      for (const [, k] of T) {
        const t = floor(k / N),
          [c, s] = CS[t],
          r = ((k % N) - N / 2) * SPALT,
          p = [cx - s * r, cy + c * r],
          z = strecke(profil(Q, p, c, s, -R / 2, R / 2, m), LOHN, TOR / m);
        if (z.j >= z.i && (!best || z.v > best.v))
          best = { v: z.v, p, c, s, von: z.i * m - R / 2, bis: z.j * m - R / 2 };
      }
      if (!best) break;
      // laid through its cells: their middle and their direction, twice
      let { p, c, s, von, bis } = best;
      for (let r = 0; r < 3; r++) {
        let [g, x, y, xx, xy, yy] = [0, 0, 0, 0, 0, 0];
        for (let t = von - 0.25; t <= bis + 0.25; t += m / 2)
          for (let o = -1.25; o <= 1.25; o += m / 2) {
            const u = p[0] + c * t - s * o,
              v = p[1] + s * t + c * o,
              w = max(0, wert(Q, u, v) - AB);
            ((g += w), (x += w * u), (y += w * v), (xx += w * u * u), (xy += w * u * v), (yy += w * v * v));
          }
        if (!(g > 0)) break;
        ((x /= g), (y /= g));
        const w = 0.5 * Math.atan2(2 * (xy / g - x * y), xx / g - x * x - (yy / g - y * y));
        if (bis - von >= 2 && abs(cos(w) * c + sin(w) * s) > 0.94) {
          const f = cos(w) * c + sin(w) * s < 0 ? -1 : 1;
          ((c = f * cos(w)), (s = f * sin(w)));
        }
        const l = (bis - von) / 2 + 3;
        p = [x, y];
        const z = strecke(profil(Q, p, c, s, -l, l, m / 2), LOHN, (2 * TOR) / m);
        if (z.j < z.i) break;
        ((von = (z.i * m) / 2 - l), (bis = (z.j * m) / 2 - l));
      }
      // what the cells across add up to
      let quer = 0,
        n = 0,
        hoch = 0;
      for (let t = von; t <= bis; t += m, n++) {
        let z = 0;
        for (let o = -2; o <= 2; o += 0.25) z += clamp(wert(Q, p[0] + c * t - s * o, p[1] + s * t + c * o) * 2 - 0.5, 0, 1) * 0.25; // prettier-ignore
        quer += z;
        hoch += max(0, ...profil(Q, [p[0] + c * t, p[1] + s * t], c, s, 0, 0, 1));
      }
      const l = bis - von,
        breite = clamp(quer / max(1, n), 0.6, 3),
        a = [p[0] + c * von, p[1] + s * von],
        e = [p[0] + c * bis, p[1] + s * bis];
      if (l >= KURZ && l >= 1.6 * breite)
        aus.push({ a, b: e, breite: wahr(breite), roh: breite, l, hoch: hoch / max(1, n) });
      // its cells are gone
      const weit = max(NAH, breite / 2 + 0.6);
      let da = 0;
      const [i0, i1] = [min(a[0], e[0]) - 2.5, max(a[0], e[0]) + 2.5].map(x => clamp(floor((x - K.x0) / m), 0, b - 1)),
        [j0, j1] = [max(a[1], e[1]) + 2.5, min(a[1], e[1]) - 2.5].map(y => clamp(floor((K.y0 - y) / m), 0, h - 1));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const q = j * b + i;
          if (!(Q.P[q] > 0)) continue;
          const x = K.x0 + (i + 0.5) * m - p[0],
            y = K.y0 - (j + 0.5) * m - p[1],
            t = x * c + y * s,
            o = abs(y * c - x * s);
          if (o > weit || t < von - 0.4 || t > bis + 0.4) continue;
          if (Q.P[q] >= AB) (stimme(q, -Q.P[q]), da++);
          Q.P[q] = 0;
        }
      if (!da) break;
    }
    for (const q of aus) ((q.z = zeichen(K, q, haeuser)), (q.s = sicher(q)));
    return aus;
  }
  // the map blurs a hedge to nearly two metres, whatever it is. Those the laser has met there are 0.9 to 1.2 m wide (the middle half 0.9 to 1.4)
  const wahr = b => clamp(0.6 + 0.33 * b, 0.8, 1.2);
  // ---------------- is it one? ----------------
  // The map alone takes many a wall's shadow and many a verge for a hedge. What else there is to see along the line: how long and how even it is, whether it looks woody and what is beside
  // it, how light and how green it is against the rest of the photo, how near to a house it runs. Each says little, together they tell half of the wrong ones
  const mitte = A => (
      (A = Float64Array.from(A).sort()),
      A.length ? (A[(A.length - 1) >> 1] + A[A.length >> 1]) / 2 : 0
    ),
    schnitt = A => A.reduce((z, q) => z + q, 0) / max(1, A.length),
    streut = A => Math.sqrt(max(0, schnitt(A.map(q => q * q)) - schnitt(A) ** 2));
  function zeichen(K, q, haeuser) {
    const { W = K.P } = K, // (a map without the rest: what looks like a hedge looks woody, of light and green nothing is known)
      [c, s] = [(q.b[0] - q.a[0]) / q.l, (q.b[1] - q.a[1]) / q.l],
      T = Array.from({ length: max(1, round(q.l / K.m)) }, (_, i) => (i + 0.5) * K.m).map(t => [
        q.a[0] + c * t,
        q.a[1] + s * t,
      ]),
      an = (F, ...O) => T.map(([x, y]) => O.map(o => (F ? wert(K, x - s * o, y + c * o, F) : 0))), // prettier-ignore
      P = an(K.P, -0.5, 0, 0.5).map(z => max(...z)),
      licht = an(K.L, 0).flat(),
      [links, rechts] = [an(K.L, -3, -2.5, -2), an(K.L, 2, 2.5, 3)].map(F => F.map(schnitt)),
      nah = haeuser
        .map(h => h.grundriss)
        .filter(g => {
          const [x0, x1, y0, y1] = GBFORM.kasten(g);
          return max(q.a[0], q.b[0]) > x0 - FERN && min(q.a[0], q.b[0]) < x1 + FERN && max(q.a[1], q.b[1]) > y0 - FERN && min(q.a[1], q.b[1]) < y1 + FERN; // prettier-ignore
        }),
      weg = T.map(([x, y]) => clamp(-max(-FERN, ...nah.map(g => GBFORM.abstand(g, x, y))), 0, FERN)),
      anteil = f => T.filter((_, i) => f(i)).length / T.length;
    return [
      Math.log(clamp(q.l, 8, 25)), // (beyond that the length says nothing more)
      q.hoch,
      q.roh,
      streut(P),
      schnitt(an(W, -0.5, 0, 0.5).map(schnitt)),
      schnitt(an(W, -3.5, -3, 3, 3.5).map(schnitt)),
      mitte(weg),
      anteil(i => weg[i] < 1.5),
      anteil(i => weg[i] < 4),
      mitte(licht),
      mitte(licht.map((l, i) => min(links[i], rechts[i]) - l)),
      mitte(licht.map((l, i) => max(links[i], rechts[i]) - l)),
      mitte(an(K.G, 0).flat()),
      streut(licht),
    ];
  }
  // fitted to 1,600 lines in windows that were kept out of the lessons (tools/planer/hecken/eichen.mjs): the first number, what a place along the border adds, then those of zeichen().
  // The first is 1.05 lower than the fit's: of what is „sure“ (0.5 and more) nine metres in ten are right by the laser. A hedge that does not exist costs more than a question
  let GEWICHT = [
    -4.796, 1.128, -0.919, 3.815, 0.379, 7.985, 6.423, -1.147, -0.074, -0.867, -0.745, -0.396, -0.281, -0.07, 0, 1.525,
  ];
  const sicher = q =>
    1 /
    (1 +
      exp(
        KURZ_KLAR * max(0, 1 - q.l / 8) -
          q.z.reduce((z, v, i) => z + v * GEWICHT[i + 2], GEWICHT[0] + (q.grenze ? GEWICHT[1] : 0))
      ));

  // ---------------- the border ----------------
  // a side bends a little here and there: how far along it a place lies (before its beginning and beyond its end, too), and how far to its left
  function neben({ P, W }, [x, y]) {
    let best = null;
    for (let i = 1; i < P.length; i++) {
      const [g, e, l] = [P[i - 1], P[i], W[i] - W[i - 1]];
      if (l < 1e-6) continue;
      const [c, s] = [(e[0] - g[0]) / l, (e[1] - g[1]) / l],
        t = (x - g[0]) * c + (y - g[1]) * s,
        u = clamp(t, i === 1 ? -Infinity : 0, i === P.length - 1 ? Infinity : l),
        o = (y - g[1]) * c - (x - g[0]) * s,
        d = hypot(o, t - u);
      if (!best || d < best.d) best = { d, t: W[i - 1] + u, o };
    }
    return best;
  }
  // the piece of a side from t0 to t1, o metres to its left: its bends stay, as far as one sees them
  function stueck({ P, W }, t0, t1, o) {
    const R = P.slice(1).map((e, i) => (l => [(e[0] - P[i][0]) / l, (e[1] - P[i][1]) / l])(W[i + 1] - W[i] || 1e-9)),
      an = t => {
        let i = 0;
        while (i < R.length - 1 && t > W[i + 1]) i++;
        const [c, s] = R[i];
        return [P[i][0] + c * (t - W[i]) - s * o, P[i][1] + s * (t - W[i]) + c * o];
      },
      Z = [an(t0)];
    for (let i = 1; i < P.length - 1; i++) {
      if (W[i] <= t0 + 0.3 || W[i] >= t1 - 0.3) continue;
      const [n, m] = [R[i - 1][0] + R[i][0], R[i - 1][1] + R[i][1]],
        k = (2 * o) / (n * n + m * m || 1); // (the corner of the two lines beside it)
      Z.push([P[i][0] - m * k, P[i][1] + n * k]);
    }
    Z.push(an(t1));
    return Z;
  }
  // what bends less than ten centimetres off the straight is straight
  function gerade(Z) {
    for (let i = Z.length - 2; i > 0; i--) {
      const [a, q, b] = [Z[i - 1], Z[i], Z[i + 1]];
      if (abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) < 0.1 * hypot(b[0] - a[0], b[1] - a[1])) Z.splice(i, 1); // prettier-ignore
    }
    return Z;
  }
  function anGrenze(L, G) {
    const S = RINGSUM.seiten(G).map(({ linie: P }) => {
      const W = [0];
      for (let i = 1; i < P.length; i++) W.push(W[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      return { P, W, l: W[W.length - 1] };
    });
    // (a hedge goes on behind the neighbours' gardens, or round a step in the border: what is left of it past the corner is a piece of its own, and as sure)
    const aus = [],
      warten = L.slice();
    for (let q; (q = warten.shift());) {
      const l0 = hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1e-9,
        n = max(1, round(l0)),
        [ux, uy] = [(q.b[0] - q.a[0]) / l0, (q.b[1] - q.a[1]) / l0],
        orte = Array.from({ length: n + 1 }, (_, i) => [q.a[0] + (ux * l0 * i) / n, q.a[1] + (uy * l0 * i) / n]);
      let best = null;
      for (const s of S) {
        const N = orte.map(p => neben(s, p)),
          drin = N.flatMap((z, i) => (z.t > -0.5 && z.t < s.l + 0.5 ? [i] : [])),
          [i, k] = [drin[0], drin[drin.length - 1]],
          mit = drin.length && abs(N[k].t - N[i].t); // so many metres beside this side
        const ganz = mit >= 0.6 * min(s.l, l0);
        if (mit < (ganz ? 1 : TEIL)) continue;
        const O = drin.map(i => N[i].o),
          o = O.reduce((z, v) => z + v, 0) / O.length;
        if (abs(o) > BEI || max(...O.map(abs)) > SCHIEF) continue;
        // as far as the line runs, and to the corner exactly where it goes on past it
        const um = N[i].t > N[k].t,
          t0 = i > 0 ? (um ? s.l : 0) : clamp(N[i].t, 0, s.l),
          t1 = k < n ? (um ? 0 : s.l) : clamp(N[k].t, 0, s.l),
          p = stueck(s, min(t0, t1), max(t0, t1), o);
        if (um) p.reverse();
        const [a, b] = [p[0], p[p.length - 1]],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
        if (abs(ux * (b[0] - a[0]) + uy * (b[1] - a[1])) / l < 0.985) continue;
        if (!best || mit > best.mit) best = { mit, ganz, a, b, p: gerade(p) };
      }
      if (!best) {
        aus.push(q);
        continue;
      }
      const { a, b, p, ganz } = best,
        s = ganz ? max(q.s, sicher({ ...q, grenze: true })) : q.s;
      aus.push({ ...q, a, b, p, grenze: true, ganz, s });
      for (const [e, z] of [
        [a, q.a],
        [b, q.b],
      ]) {
        const d = (z[0] - e[0]) * ux + (z[1] - e[1]) * uy; // (how far it goes on from there)
        if ((z === q.a ? -d : d) > REST) warten.push({ ...q, s, a: e, b: [e[0] + ux * d, e[1] + uy * d] });
      }
    }
    return aus;
  }
  // Hedges that nearly meet do meet. (The first line has taken the cells of both where they cross, so the other one ends a metre before it.) Two that end near the crossing close the
  // corner: each goes on to the outer edge of the other, or the corner is cut off where the hedge goes round it. One that ends beside another goes on to it, and what has run a little past
  // it is cut off. A good metre is closed unless the map K shows nothing there, what is wider only where it shows a hedge all the way; else it is a gate or a path. Without K all are closed.
  // A sure one never changes for the sake of a doubtful one. Z: [{ p: [[x, y] …], breite, s }]
  function ecken(Z, K) {
    const Q = Z.map(z => ({ ...z, p: z.p.map(q => q.slice()) })),
      zu = new Set(), // the ends that are done
      // both ends: the point, the one before it, the way back
      enden = L =>
        L.flatMap(z =>
          [z.p, [z.p[z.p.length - 1], z.p[z.p.length - 2]]].map(([a, b], u) => {
            const l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
            return { z, u, a, b, r: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
          })
        ),
      // at least so much like a hedge from there on, for l metres?
      gruen = ([x, y], [c, s], l, mind) => {
        for (let t = 0.25; t < l; t += 0.25) if (wert(K, x + c * t, y + s * t) < mind) return false;
        return true;
      },
      // may it go on by k to the middle of one that is w wide? (k < 0: it has run past it)
      frei = ({ a, b, r }, k, w) =>
        k < 0
          ? -k < min(UEBER, hypot(b[0] - a[0], b[1] - a[1]) - 0.3)
          : k <= ECKE && (!K || gruen(a, [-r[0], -r[1]], k - w / 2, k - w / 2 < ECKNAH ? KAUM : ZWISCHEN)),
      setz = ({ a, r }, k) => ((a[0] -= r[0] * k), (a[1] -= r[1] * k));
    for (const sicher of [true, false]) {
      const D = Q.filter(z => !(z.s < 0.5) === sicher),
        E = enden(D),
        paare = [];
      E.forEach((A, i) => {
        for (const B of E.slice(i + 1)) {
          const n = A.r[0] * B.r[1] - A.r[1] * B.r[0],
            [dx, dy] = [B.a[0] - A.a[0], B.a[1] - A.a[1]],
            l = hypot(dx, dy);
          if (A.z === B.z || l > 2 * ECKE) continue;
          // (what goes on in another one has no end there: one hedge in two pieces, mine and the neighbours')
          if (l < 0.6 && A.r[0] * B.r[0] + A.r[1] * B.r[1] < -0.9) (zu.add(A.a), zu.add(B.a));
          // so far on from its end either one meets the other
          const [ka, kb] = [(dy * B.r[0] - dx * B.r[1]) / n, (dy * A.r[0] - dx * A.r[1]) / n];
          if (abs(n) >= 0.42) paare.push({ A, B, ka, kb, l, d: [dx / l, dy / l], weg: abs(ka) + abs(kb) });
        }
      });
      for (const { A, B, ka, kb, l, d } of paare.sort((x, y) => x.weg - y.weg)) {
        if (zu.has(A.a) || zu.has(B.a)) continue;
        if (frei(A, ka, B.z.breite) && frei(B, kb, A.z.breite))
          (setz(A, ka + B.z.breite / 2), setz(B, kb + A.z.breite / 2));
        else if (K && ka > 0 && kb > 0 && l <= ECKE && gruen(A.a, d, l, ZWISCHEN)) {
          const m = [(A.a[0] + B.a[0]) / 2, (A.a[1] + B.a[1]) / 2];
          for (const { z, u } of [A, B]) z.p[u ? 'push' : 'unshift'](m.slice());
        } else continue;
        (zu.add(A.a), zu.add(B.a));
      }
      for (const A of E) {
        if (zu.has(A.a)) continue;
        let best = null;
        for (const y of sicher ? D : Q)
          for (let q = 1; y !== A.z && q < y.p.length; q++) {
            const [b, e] = [y.p[q - 1], y.p[q]],
              l = hypot(e[0] - b[0], e[1] - b[1]) || 1e-9,
              t = [(e[0] - b[0]) / l, (e[1] - b[1]) / l],
              n = A.r[0] * t[1] - A.r[1] * t[0],
              [dx, dy] = [b[0] - A.a[0], b[1] - A.a[1]],
              k = (dy * t[0] - dx * t[1]) / n,
              o = (dx * A.r[1] - dy * A.r[0]) / n, // (where on that piece)
              nach = A.z.breite / 2 + 0.3;
            if (abs(n) >= 0.42 && k > -ECKNAH && o > -nach && o < l + nach && !(best && best.k <= k)) best = { k, w: y.breite }; // prettier-ignore
          }
        if (!best || abs(best.k) <= best.w / 2) continue;
        if (frei(A, best.k, best.w)) setz(A, best.k < 0 ? best.k + best.w / 2 : best.k);
      }
    }
    return Q;
  }
  function seite(K, L) {
    const O = [];
    for (let o = -BEI; o <= BEI + 0.01; o += 0.25) O.push(o);
    const Z = O.map(() => []);
    for (let i = 1; i < L.length; i++) {
      const [a, e] = [L[i - 1], L[i]],
        l = hypot(e[0] - a[0], e[1] - a[1]) || 1e-9,
        [c, s] = [(e[0] - a[0]) / l, (e[1] - a[1]) / l];
      for (let t = 0.25; t < l; t += 0.5) O.forEach((o, k) => Z[k].push(wert(K, a[0] + c * t - s * o, a[1] + s * t + c * o))); // prettier-ignore
    }
    const n = Z[0].length;
    if (!n) return { anteil: 0, s: 0, abstand: 0, breite: 0 };
    // over three metres along, at one distance: what only crosses the border does not count
    const G = Z.map(z => z.map((_, i) => {
      let q = 0,
        g = 0;
      for (let k = max(0, i - 3); k <= min(n - 1, i + 3); k++) ((q += z[k]), g++);
      return q / g;
    })); // prettier-ignore
    let da = 0,
      s = 0,
      ab = 0,
      br = 0;
    for (let i = 0; i < n; i++) {
      let k = 0;
      for (let j = 1; j < O.length; j++) if (G[j][i] - 0.03 * abs(O[j]) > G[k][i] - 0.03 * abs(O[k])) k = j;
      if (G[k][i] < 0.5) continue;
      // (its middle: that of the cells round it that belong to it)
      let [j0, j1] = [k, k];
      while (j0 > 0 && G[j0 - 1][i] > 0.6 * G[k][i]) j0--;
      while (j1 < O.length - 1 && G[j1 + 1][i] > 0.6 * G[k][i]) j1++;
      da++;
      s += G[k][i];
      ab += (O[j0] + O[j1]) / 2;
      br += (j1 - j0 + 1) * 0.25;
    }
    return { anteil: da / n, s: da ? s / da : 0, abstand: da ? ab / da : 0, breite: da ? clamp(br / da, 0.6, 3) : 0 };
  }
  const setze = g => (GEWICHT = g);
  function suche(K, o) {
    const g = sucheStueck(K, o);
    let q = g.next();
    while (!q.done) q = g.next();
    return q.value;
  }
  return { suche, sucheStueck, anGrenze, ecken, seite, ohne, wert, sicher, setze };
})();
