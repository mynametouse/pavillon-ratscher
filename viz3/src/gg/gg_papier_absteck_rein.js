// ===================== planer: staking the garden out with two tape measures – where every peg stands (GGABSTECKREIN, pure) =====================
// A plan on paper says how large a bed is and how far from the border. Nobody finds the place with that: the border is a line on a map. What everybody has is a house, and its corners stand
// where they stand. From two of them two tape measures meet in exactly one place. So every bed, way and tree gets a few pegs, and every peg two lengths.
//   GGABSTECKREIN.plan(D, Z, o)     D: the garden as plain data (GGPAPIER.lies), Z: its kinds with their numbers (GGPAPIERREIN.sorten)
//                                   → { ecken: [{ b: 'A', x, y, was }], paare: [{ i, j, d }], teile: [{ id, name, Z: [thing] }], n: pegs, schraeg: lengths lie along a slope }
//                                   thing: { nr, name, art, form: 'kasten' | 'kreis' | 'linie' | 'umriss' | 'baum', L: [peg], an: [what its edge follows], b, r, m2, zu, probe, d }
//                                   peg: { id: '7a', x, y, a, b: metres, q: which pair, ecke, wand }, or { id, wie: true } where one of another thing stands there already
//   GGABSTECKREIN.wenige(S, zu, tol)    the fewest points of a line S [[x, y, corner?] …] through which a garden hose lies as S does, at most tol metres beside it
//   GGABSTECKREIN.schnitt(A, B, a, b, P)    the place a metres from A and b metres from B, on the side where P is (the tests go back with it from the lengths to the garden)
//   GGABSTECKREIN.boden(D, heute, dann)     the heights a tape lies over, as plain data: { x0, y0, s, nx, ny, h: [], d: [] | null }, null on level ground
//   GGABSTECKREIN.band(p, q, H)     how long a taut tape is from p to q over that ground
// What needs no peg gets none: where a bed ends at a way, a hedge or the wall of the house, that edge is there already once the way is laid.
import { GBFORM } from '../gbau/gb_form.js';
import { GGPAPIERBAU as BAU } from './gg_papier_bau.js';
import { GGPAPIERREIN as R } from './gg_papier_rein.js';
export const GGABSTECKREIN = (() => {
  const { min, max, abs, hypot, ceil, floor, round, sqrt, PI } = Math,
    weit = (p, q) => hypot(p[0] - q[0], p[1] - q[1]),
    r2 = v => round(v * 100) / 100;

  // ---------------- lines and outlines ----------------
  // the foot of a point on a piece of a line → { d, t }
  function fuss(p, a, b) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy,
      t = l ? max(0, min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l)) : 0;
    return { d: hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]), t };
  }
  function daneben(p, L, zu) {
    let d = Infinity;
    for (let i = 0; i < L.length - (zu ? 0 : 1); i++) d = min(d, fuss(p, L[i], L[(i + 1) % L.length]).d);
    return d;
  }
  // an outline as samples no further apart than q, its corners marked: a corner is where it turns by more than 32 degrees within a hand's breadth
  function dicht(P0, zu, q = 0.18) {
    const P = P0.filter((p, i) => i === 0 || weit(p, P0[i - 1]) > 0.015);
    if (zu && P.length > 3 && weit(P[0], P[P.length - 1]) < 0.015) P.pop();
    const n = P.length,
      nach = (i, s) => {
        let j = i,
          w = 0;
        for (let k = 0; k < n && w < 0.11; k++) {
          const m = j + s;
          if (!zu && (m < 0 || m >= n)) break;
          w += weit(P[j], P[(m + n) % n]);
          j = (m + n) % n;
        }
        return P[j];
      };
    const S = [];
    for (let i = 0; i < n; i++) {
      const p = P[i],
        a = nach(i, -1),
        b = nach(i, 1),
        w1 = Math.atan2(p[1] - a[1], p[0] - a[0]),
        w2 = Math.atan2(b[1] - p[1], b[0] - p[0]),
        dreh = abs(((w2 - w1 + 3 * PI) % (2 * PI)) - PI);
      S.push([p[0], p[1], (!zu && (i === 0 || i === n - 1)) || dreh > 0.56 ? 1 : 0]);
      if (!zu && i === n - 1) break;
      const c = P[(i + 1) % n],
        m = ceil(weit(p, c) / q - 1e-9);
      for (let k = 1; k < m; k++) S.push([p[0] + ((c[0] - p[0]) * k) / m, p[1] + ((c[1] - p[1]) * k) / m, 0]);
    }
    // (of two corners a hand apart one is enough)
    for (let i = 0; i < S.length; i++)
      if (S[i][2] && (zu || i > 0))
        for (let k = 1; k < 4; k++) {
          const c = S[(i + k) % S.length];
          if (!zu && i + k >= S.length - 1) break;
          if (c[2] && c !== S[i] && weit(c, S[i]) < 0.12) c[2] = 0;
        }
    return S;
  }
  // how far the line S lies beside the one through the points p, and where most
  function daneben2(S, p, zu) {
    const K = GBFORM.kurve(p, zu, 0.2);
    let w = 0,
      wo = -1;
    for (let i = 0; i < S.length; i++) {
      const d = daneben(S[i], K, zu);
      if (d > w) [w, wo] = [d, i];
    }
    return { w, wo };
  }
  function wenigeOffen(S, tol) {
    const n = S.length - 1;
    let I = weit(S[0], S[n]) < 0.05 ? [0, floor(n / 3), floor((2 * n) / 3), n] : [0, n];
    const punkte = J => J.map((i, k) => (k === 0 || k === J.length - 1 ? [S[i][0], S[i][1], 1] : [S[i][0], S[i][1]]));
    for (let k = 0; k < 40; k++) {
      const { w, wo } = daneben2(S, punkte(I), false);
      if (w <= tol || I.includes(wo)) break;
      I = [...I, wo].sort((a, b) => a - b);
    }
    return streiche(I, J => J.length >= 2 && daneben2(S, punkte(J), false).w <= tol, true).map(
      (i, k, J) => punkte(J)[k]
    );
  }
  // take out what the line does without: the one that matters least first
  function streiche(I, geht, enden) {
    for (let k = enden ? 1 : 0; k < I.length - (enden ? 1 : 0);) {
      const J = I.filter((_, i) => i !== k);
      if (geht(J)) I = J;
      else k++;
    }
    return I;
  }
  function wenige(S, zu, tol = 0.15) {
    if (S.length < 2) return S.map(p => [p[0], p[1], 1]);
    if (!zu) {
      // from corner to corner
      const E = S.map((p, i) => (p[2] || i === 0 || i === S.length - 1 ? i : -1)).filter(i => i >= 0),
        L = [];
      for (let k = 0; k + 1 < E.length; k++) L.push(...wenigeOffen(S.slice(E[k], E[k + 1] + 1), tol).slice(0, -1));
      return glatt([...L, [...S[S.length - 1].slice(0, 2), 1]], S, tol, false);
    }
    const e = S.findIndex(p => p[2]);
    if (e >= 0) {
      const Q = [...S.slice(e), ...S.slice(0, e), S[e]];
      return glatt(wenige(Q, false, tol).slice(0, -1), S, tol, true);
    }
    const n = S.length,
      punkte = J => J.map(i => [S[i][0], S[i][1]]);
    let I = [0, 1, 2, 3].map(k => floor((n * k) / 4));
    for (let k = 0; k < 40; k++) {
      const { w, wo } = daneben2(S, punkte(I), true);
      if (w <= tol || I.includes(wo)) break;
      I = [...I, wo].sort((a, b) => a - b);
    }
    return punkte(streiche(I, J => J.length >= 3 && daneben2(S, punkte(J), true).w <= tol));
  }
  // corners that hardly are any: without them the line lies as well
  function glatt(p, S, tol, zu) {
    const geht = L => L.length >= (zu ? 3 : 2) && daneben2(S, L, zu).w <= tol;
    if (!geht(p)) return p;
    return streiche(p, geht, !zu);
  }

  // ---------------- the ground a tape lies over ----------------
  function boden(D, heute, dann) {
    const [x0, y0, x1, y1] = R.kasten(D),
      H = D.haus.filter(h => !h.nachbar).flatMap(h => h.P),
      K = [min(x0, ...H.map(p => p[0])) - 1, min(y0, ...H.map(p => p[1])) - 1, max(x1, ...H.map(p => p[0])) + 1, max(y1, ...H.map(p => p[1])) + 1], // prettier-ignore
      s = max(0.5, ceil(max(K[2] - K[0], K[3] - K[1]) / 20) / 4),
      nx = ceil((K[2] - K[0]) / s) + 1,
      ny = ceil((K[3] - K[1]) / s) + 1,
      reihe = f => {
        const L = [];
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L.push(r2(f(K[0] + i * s, K[1] + j * s) || 0));
        return L;
      },
      h = reihe(heute || dann),
      d = dann ? reihe(dann) : h,
      hub = L => L.reduce((m, v) => max(m, v), -1e9) - L.reduce((m, v) => min(m, v), 1e9);
    // (half a metre from one end to the other lengthens no tape by as much as a finger)
    if (max(hub(h), hub(d)) < 0.5) return null;
    return { x0: K[0], y0: K[1], s, nx, ny, h, d: d.some((v, i) => abs(v - h[i]) > 0.05) ? d : null };
  }
  const hoehe = (B, L) => (x, y) => {
    const u = max(0, min(B.nx - 1.001, (x - B.x0) / B.s)),
      v = max(0, min(B.ny - 1.001, (y - B.y0) / B.s)),
      i = floor(u),
      j = floor(v),
      q = j * B.nx + i,
      f = u - i,
      g = v - j;
    return (L[q] * (1 - f) + L[q + 1] * f) * (1 - g) + (L[q + B.nx] * (1 - f) + L[q + B.nx + 1] * f) * g;
  };
  // pulled tight it touches the ground only where the ground is in its way: the upper hull of what lies below it
  function band(p, q, H) {
    const l = weit(p, q);
    if (!H || l < 0.2) return l;
    const n = max(1, ceil(l / 0.5)),
      Q = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        z = [l * t, H(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)];
      while (Q.length > 1) {
        const [a, b] = [Q[Q.length - 2], Q[Q.length - 1]];
        if ((b[1] - a[1]) * (z[0] - a[0]) > (z[1] - a[1]) * (b[0] - a[0])) break;
        Q.pop();
      }
      Q.push(z);
    }
    return Q.reduce((s, z, i) => (i ? s + weit(z, Q[i - 1]) : 0), 0);
  }

  // ---------------- the corners one measures from ----------------
  const innen = (P, um) => {
    // an outline drawn in by um metres: a tape along the wall does not go through the house
    const n = P.length,
      links = P.reduce((s, p, i) => ((q) => s + p[0] * q[1] - q[0] * p[1])(P[(i + 1) % n]), 0) > 0 ? 1 : -1; // prettier-ignore
    return P.map((p, i) => {
      const a = P[(i + n - 1) % n],
        b = P[(i + 1) % n],
        u = [(p[0] - a[0]) / (weit(p, a) || 1), (p[1] - a[1]) / (weit(p, a) || 1)],
        v = [(b[0] - p[0]) / (weit(p, b) || 1), (b[1] - p[1]) / (weit(p, b) || 1)],
        m = [-(u[1] + v[1]) * links, (u[0] + v[0]) * links],
        l = hypot(...m) || 1,
        k = um / max(0.4, (-u[1] * links * m[0] + u[0] * links * m[1]) / l);
      return [p[0] + (m[0] / l) * k, p[1] + (m[1] / l) * k];
    });
  };
  const kreuzt = (a, b, c, d) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  function wegFrei(p, q, W) {
    for (const w of W) {
      const [x0, x1, y0, y1] = w.K;
      if (max(p[0], q[0]) < x0 || min(p[0], q[0]) > x1 || max(p[1], q[1]) < y0 || min(p[1], q[1]) > y1) continue;
      for (let i = 0; i < w.P.length - (w.offen ? 1 : 0); i++)
        if (kreuzt(p, q, w.P[i], w.P[(i + 1) % w.P.length])) return false;
      if (!w.offen && GBFORM.drin(w.P, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) return false;
    }
    return true;
  }
  // a tape is read to the centimetre and gives a little with its length: how far beside its place a peg may stand that is measured from two points
  const fehler = (a, b, c) => {
    const w = max(-1, min(1, (a * a + b * b - c * c) / (2 * a * b || 1e-9))),
      s = sqrt(max(1e-9, 1 - w * w));
    return hypot(0.01 + 0.0015 * a, 0.01 + 0.0015 * b) / s;
  };
  // where the arcs around A and B meet, on the side of P
  function schnitt(A, B, a, b, P) {
    const c = weit(A, B),
      x = (a * a - b * b + c * c) / (2 * c),
      y = sqrt(max(0, a * a - x * x)),
      u = [(B[0] - A[0]) / c, (B[1] - A[1]) / c],
      s = u[0] * (P[1] - A[1]) - u[1] * (P[0] - A[0]) < 0 ? -1 : 1;
    return [A[0] + u[0] * x - u[1] * y * s, A[1] + u[1] * x + u[0] * y * s];
  }
  // which corner it is, as one says it with the plan in one's hand
  const himmel = (p, m) => ['Ost', 'Nordost', 'Nord', 'Nordwest', 'West', 'Südwest', 'Süd', 'Südost'][((round(Math.atan2(p[1] - m[1], p[0] - m[0]) / (PI / 4)) % 8) + 8) % 8]; // prettier-ignore
  function festpunkte(D) {
    const H = D.haus.filter(h => !h.weg && h.P.length > 2),
      eigen = H.filter(h => !h.nachbar && R.flaeche(h.P) >= 4).sort((a, b) => R.flaeche(b.P) - R.flaeche(a.P)),
      L = [];
    for (const h of eigen) {
      const n = h.P.length,
        links = h.P.reduce((s, p, i) => ((q) => s + p[0] * q[1] - q[0] * p[1])(h.P[(i + 1) % n]), 0) > 0 ? 1 : -1; // prettier-ignore
      h.P.forEach((p, i) => {
        const a = h.P[(i + n - 1) % n],
          b = h.P[(i + 1) % n],
          dreh = Math.atan2(((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) * links, (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])); // prettier-ignore
        // a corner one can hook a tape to: it stands out by 30 degrees at least and in no other wall
        if (dreh < 0.52 || H.some(q => q !== h && GBFORM.abstand(q.P, ...p) > 0.15)) return;
        if (!L.some(q => weit([q.x, q.y], p) < 0.6)) L.push({ x: p[0], y: p[1], was: h.name || 'Haus', wo: himmel(p, GBFORM.mitte(h.P)), h }); // prettier-ignore
      });
    }
    // (no house yet, or none one could measure from: the corners of the property)
    if (L.length < 2 && D.grenze.length > 2)
      for (const p of D.grenze) if (!L.some(q => weit([q.x, q.y], p) < 3)) L.push({ x: p[0], y: p[1], was: 'Grenze', wo: himmel(p, GBFORM.mitte(D.grenze)), h: D }); // prettier-ignore
    return L;
  }

  // ---------------- what gets pegs, and how ----------------
  // how far a hose through the pegs may lie beside the line that is planned; how far beside its place a peg may stand; how close to another one it helps nobody
  const GENAU = { belag: 0.14, stufen: 0.12, wasser: 0.18, boden: 0.3, beet: 0.2, hecke: 0.25, mauer: 0.1, zaun: 0.1, bau: 0.05, klein: 0.08 }, // prettier-ignore
    STEHT = { erde: 0.3, fest: 0.12, teich: 0.15, bau: 0.08, gehoelz: 0.2, stauden: 0.18, saat: 0.3 },
    ENG = { belag: 0.5, stufen: 0.4, wasser: 0.7, boden: 0.9, beet: 0.6, hecke: 0.8 },
    LANG = 30, // metres one likes to pull a tape
    LAENGST = 50,
    BUCH = 'abcdefghijklmnopqrstuvwxyz',
    buch = i => (i >= 26 ? BUCH[floor(i / 26) - 1] : '') + BUCH[i % 26];
  // an outline that is a circle: nobody needs more than its middle and a string
  function kreis(P) {
    if (P.length < 9) return null;
    const S = dicht(P, true, 0.3),
      m = [0, 1].map(k => S.reduce((s, p) => s + p[k], 0) / S.length),
      D = S.map(p => weit(p, m)),
      r = D.reduce((s, d) => s + d, 0) / D.length;
    return D.every(d => abs(d - r) < max(0.06, r * 0.045)) ? { m, r } : null;
  }
  // a thing twice as long as wide that is walked or grown along: its middle line
  function achse(d, art) {
    if (d.achse) return d.achse;
    if (d.P.length !== 4 || !/^(belag|stufen|hecke|mauer|zaun)$/.test(art)) return null;
    const s = [0, 1, 2, 3].map(i => weit(d.P[i], d.P[(i + 1) % 4])),
      k = s[0] + s[2] < s[1] + s[3] ? 0 : 1; // (the short sides)
    if (s[k] * 1.8 > s[k + 1]) return null;
    const m = i => [(d.P[i][0] + d.P[(i + 1) % 4][0]) / 2, (d.P[i][1] + d.P[(i + 1) % 4][1]) / 2];
    return [m(k), m((k + 2) % 4)];
  }
  const TEILE = { erde: 'Boden formen', fest: 'Wege, Plätze und Mauern', teich: 'Teich', bau: 'Bauten, Zäune, Hochbeete', gehoelz: 'Bäume, Sträucher und Hecken', stauden: 'Beete', saat: 'Rasen und Wiese' }; // prettier-ignore
  const FOLGE = Object.keys(TEILE);

  function plan(D, Z, o = {}) {
    const H = D.boden || null;
    let Hh = H ? hoehe(H, H.h) : null,
      Hd = H ? hoehe(H, H.d || H.h) : null;
    const eigen = D.haus.filter(h => !h.weg),
      wand = [
        ...eigen.map(h => ({ P: innen(h.P, 0.06) })),
        // (a wall in the garden holds a terrace: the tape lies over its edge. Nobody pulls one through a hedge, or through the summer house that stands by the time the trees are planted)
        ...(D.alt.linien || []).filter(l => l.typ === 'hecke').map(l => ({ P: l.L, offen: true })),
        ...D.dinge.filter(d => !d.flaeche && !d.linie && d.h > 1.9 && /haus|sauna|schuppen|stall|laube/i.test(d.typ + d.name) && R.flaeche(d.P) > 2).map(d => ({ P: innen(d.P, 0.06), neu: true })),
      ].map(w => ({ ...w, K: GBFORM.kasten(w.P) })),
      // what is there and gives an edge: walls of the house, paving, hedges and fences of today, the border
      da = [
        ...eigen.map(h => ({ name: h.nachbar ? 'Nachbarhaus' : h.name || 'Haus', P: h.P, voll: true })),
        ...(D.alt.linien || []).map(l => ({ name: { mauer: 'Mauer', hecke: 'Hecke', zaun: 'Zaun' }[l.typ] || 'Zaun', L: l.L, r: (l.b || 0.1) / 2 })),
        ...D.alt.flaechen.map(f => ({ name: { terrasse: 'Terrasse', hof: 'Hof', parkplatz: 'Stellplatz' }[f.art] || 'Weg', P: f.P, voll: true })),
        ...D.alt.wege.map(w => ({ name: 'Weg', L: w.L, r: w.b / 2, voll: true })),
        ...(D.grenze.length > 2 ? [{ name: 'Grenze', P: D.grenze, breit: 0.3 }] : []),
      ]; // prettier-ignore
    for (const q of da) kiste(q);
    // ---- the shapes, in the order of the work
    const L = [];
    for (const z of Z.dinge) {
      if (!z.nr) continue;
      for (const d of z.L) {
        if (d.fertig) continue;
        const t = d.typ && /^boden-(eben|mulde)|^huegel|^hangterrasse/.test(d.typ) ? 'erde' : BAU.schritt(d);
        L.push({
          z,
          d,
          art: z.art,
          nr: z.nr,
          teil: z.art === 'stufen' ? 'fest' : TEILE[t] ? t : t === 'fertig' ? 'bau' : '',
        });
      }
    }
    for (const z of Z.gehoelze) if (!z.kraut) for (const g of z.L) if (!g.fest) L.push({ z, g, art: 'baum', nr: z.nr, teil: 'gehoelz' }); // prettier-ignore
    const rang = q => (q.art === 'baum' ? 9 : q.d.achse || q.art === 'hecke' ? 5 : 1);
    // (lawn and meadow are what is left between the rest; only a way mown through them is one)
    const Q = L.filter(q => q.teil && (q.teil !== 'saat' || (q.d && q.d.achse))).sort(
      (a, b) => FOLGE.indexOf(a.teil) - FOLGE.indexOf(b.teil) || rang(a) - rang(b) || a.nr - b.nr || (b.d ? b.d.m2 : 0) - (a.d ? a.d.m2 : 0)
    ); // prettier-ignore
    // ---- their points
    for (const q of Q) if (q.art === 'boden') q.um = rundum(q, Q);
    for (const q of Q) form(q, da);
    // ---- the corners: as few pairs as do it well
    const A = paare(Q, festpunkte(D), wand, D);
    // ---- letters, lengths
    const zahl = new Map(),
      stehen = [];
    // (over a gentle fall a tape is a finger longer than the way through the air: then the plan's lengths are right as they are)
    const neigt = (f, p, h) => band(P2(f), p, h) - weit(P2(f), p) > 0.03,
      schraeg = !!H && Q.some(q => q.L.some((p, i) => q.paar[i] >= 0 && A.L[q.paar[i]].some(f => neigt(f, p, q.teil === 'erde' ? Hh : Hd)))); // prettier-ignore
    if (!schraeg) Hh = Hd = null;
    for (const q of Q) {
      const h = q.teil === 'erde' ? Hh : Hd;
      q.L = q.L.map((p, i) => {
        const w = stehen.find(s => weit([s.x, s.y], p) < (q.teil === 'stauden' || q.teil === 'saat' ? 0.25 : 0.12));
        if (w) return { id: w.id, x: w.x, y: w.y, wie: true };
        const n = zahl.get(q.nr) || 0,
          e = { id: '', x: r2(p[0]), y: r2(p[1]), nr: q.nr, n };
        zahl.set(q.nr, n + 1);
        const k = q.paar[i];
        if (k >= 0) {
          const [f, g] = A.L[k],
            P = [e.x, e.y];
          e.q = k;
          e.a = r2(band([f.x, f.y], P, h));
          e.b = r2(band([g.x, g.y], P, h));
          e.fehler = fehler(weit([f.x, f.y], P), weit([g.x, g.y], P), weit([f.x, f.y], [g.x, g.y]));
        }
        if (p[2]) e.ecke = true;
        anDerWand(e, eigen, A.ecken, STEHT[q.teil]);
        e.teil = q.teil;
        if (q.art !== 'boden') stehen.push(e);
        return e;
      });
    }
    // what cannot be reached from any corner, or only badly: from two pegs of the same step
    for (let runde = 0; runde < 3; runde++)
      for (const q of Q)
        for (const e of q.L) {
          const tol = STEHT[q.teil];
          if (e.wie || e.wand || e.nah || (e.q !== undefined && e.fehler < tol * 2.2)) continue;
          nachbarn(e, stehen.filter(s => s.teil === q.teil && s !== e && s.fehler < tol * 1.3 && (runde || !s.nah)), A.ecken, wand, tol, q.teil === 'erde' ? Hh : Hd); // prettier-ignore
        }
    for (const q of Q) for (const e of q.L) if (!e.wie) e.id = q.nr + (zahl.get(q.nr) > 1 ? buch(e.n) : '');
    for (const q of Q) for (const e of q.L) if (e.wie && !e.id) e.id = stehen.find(s => s.x === e.x && s.y === e.y).id;
    const teile = FOLGE.map(id => ({ id, name: TEILE[id], Z: Q.filter(q => q.teil === id).map(q => ({ nr: q.nr, name: q.z.name, art: q.art, form: q.form, L: q.L, an: q.an || [], zuege: q.zuege || (q.L.length > 1 ? [[0, q.L.length - 1]] : []), kanten: q.kanten || null, um: q.um ? { nr: q.um.q.nr, rand: q.um.rand } : null, b: q.b, r: q.r, m2: q.d ? q.d.m2 : 0, zu: q.zu, probe: q.probe, tief: q.tief, d: q.d || q.g })) })).filter(t => t.Z.length); // prettier-ignore
    // the helping pegs have two lengths themselves
    for (const q of Q)
      for (const e of q.L) {
        if (e.wand) e.wand = { b: e.wand.f.b, l: e.wand.l, vor: e.wand.vor };
        // from where, and how far: what one reads
        else if (e.nah) e.von = e.nah.map(([s, l]) => [s.id || s.b, l]);
        else if (e.q !== undefined) e.von = [[A.L[e.q][0].b, e.a], [A.L[e.q][1].b, e.b]]; // prettier-ignore
        delete e.nah;
        delete e.teil;
      }
    const ecken = A.ecken.map(f => {
      const e = { b: f.b, x: f.x, y: f.y, was: f.was, wo: f.wo };
      if (f.hilf) {
        const [g, h] = A.L[f.aus];
        Object.assign(e, { hilf: true, q: f.aus, a: r2(band(P2(g), P2(f), Hd)), b2: r2(band(P2(h), P2(f), Hd)) });
      }
      return e;
    });
    return {
      ecken,
      paare: A.L.map(([f, g]) => ({
        i: A.ecken.indexOf(f),
        j: A.ecken.indexOf(g),
        d: r2(band([f.x, f.y], [g.x, g.y], Hd)),
      })),
      teile,
      n: Q.reduce((s, q) => s + q.L.filter(e => !e.wie).length, 0),
      ohne: Q.reduce((s, q) => s + q.L.filter(e => !e.wie && e.q === undefined).length, 0),
      schraeg,
    };
  }
  const P2 = e => [e.x, e.y];
  // a peg at the wall, or so close before it that the two tapes lie nearly in one line: along the wall from its corner, then straight out → e.wand { b: corner, l, vor }
  function anDerWand(e, H, ecken, tol) {
    for (const h of H) {
      if (h.nachbar) continue;
      for (let i = 0; i < h.P.length; i++) {
        const a = h.P[i],
          b = h.P[(i + 1) % h.P.length],
          { d, t } = fuss(P2(e), a, b),
          l = weit(a, b) * t;
        if (t <= 0.001 || t >= 0.999 || d > 1.2 || (d > 0.12 && !(e.fehler > tol * 1.2))) continue;
        const f = ecken.filter(f => !f.hilf && (weit(P2(f), a) < 0.6 || weit(P2(f), b) < 0.6)).map(f => ({ b: f.b, f, l: weit(P2(f), a) < 0.6 ? l : weit(a, b) - l })).sort((u, v) => u.l - v.l)[0]; // prettier-ignore
        if (f && (!e.wand || d < e.wand.vor)) e.wand = { f: f.f, l: r2(f.l), vor: d > 0.12 ? r2(d) : 0 };
      }
    }
    if (e.wand) e.fehler = 0.03;
  }
  // round a corner of the house, or where the tapes from there meet at a flat angle: from two pegs of the same step → e.nah [[peg or corner, metres] ×2]
  function nachbarn(e, S, ecken, W, tol, h) {
    const p = P2(e),
      C = [...S.map(s => ({ s, f: s.fehler })), ...ecken.filter(f => !f.hilf).map(s => ({ s, f: 0 }))]
        .map(c => ({ ...c, l: weit(P2(c.s), p) }))
        .filter(c => c.l > 0.3 && c.l < 26 && wegFrei(P2(c.s), p, W))
        .sort((a, b) => a.l - b.l)
        .slice(0, 30); // prettier-ignore
    let w = e.q === undefined ? tol * 2.2 : e.fehler * 0.7;
    for (let i = 0; i < C.length; i++)
      for (let j = i + 1; j < C.length; j++) {
        const [a, b] = [C[i], C[j]],
          c = weit(P2(a.s), P2(b.s)),
          v = hypot(fehler(a.l, b.l, c), max(a.f, b.f));
        if (c < 0.8 || v >= w) continue;
        w = v;
        e.nah = [a, b].map(q => [q.s, r2(band(P2(q.s), p, h))]);
        e.fehler = v;
      }
  }
  const kiste = q => {
    const [x0, x1, y0, y1] = GBFORM.kasten(q.P || q.L),
      r = (q.r || 0) + 0.4;
    q.K = [x0 - r, x1 + r, y0 - r, y1 + r];
    return q;
  };

  // level ground is dug for something that stands on it, a hand or two wider all round: then the pegs of that thing are enough → { q: that thing, rand: metres }
  function rundum(e, Q) {
    const S = dicht(e.d.P, true, 0.4);
    for (const q of Q) {
      if (!q.d || q.art === 'boden' || q.d.achse || q.d.m2 < e.d.m2 * 0.4 || !GBFORM.drin(e.d.P, ...GBFORM.mitte(q.d.P))) continue; // prettier-ignore
      const L = S.map(p => (GBFORM.drin(q.d.P, p[0], p[1]) ? -1 : 1) * daneben(p, q.d.P, true));
      if (min(...L) > -0.1 && max(...L) < 1) return { q, rand: max(0.1, round((L.reduce((s, v) => s + v, 0) / L.length) * 10) / 10) }; // prettier-ignore
    }
    return null;
  }
  // which points a thing needs; da: what gives an edge already – and it is one itself from now on
  function form(q, da) {
    const { d, art } = q,
      tol = GENAU[art] || 0.12;
    if (q.g) {
      q.form = 'baum';
      q.L = [[q.g.x, q.g.y]];
      return;
    }
    if (q.um) {
      q.form = 'rundum';
      q.L = [];
      return;
    }
    const X = achse(d, art);
    if (X) {
      q.form = 'linie';
      q.b = d.breit || min(...[0, 1].map(i => weit(d.P[i], d.P[i + 1])));
      const S = dicht(d.achse ? GBFORM.kurve(X, false, 0.12) : X, false),
        wie = da.find(w => w.achse && S.every(p => daneben(p, w.L, false) < 0.15));
      // (steps lie on their way: one line, one row of pegs)
      q.L = wie ? [] : locker(wenige(S, false, tol), false, min(1.2, GBFORM.laenge(S) * 0.4));
      if (wie) q.an = [wie];
      if (art !== 'boden') da.push(kiste({ q, nr: q.nr, name: q.z.name, L: S.map(p => [p[0], p[1]]), r: q.b / 2, voll: true, achse: true })); // prettier-ignore
      return;
    }
    const rund = kreis(d.P);
    if (rund && rund.r < 4) {
      q.form = 'kreis';
      q.r = rund.r;
      q.L = [rund.m];
      if (art !== 'boden') da.push(kiste({ q, nr: q.nr, name: q.z.name, P: d.P, voll: true }));
      return;
    }
    const S = dicht(d.P, true),
      E = S.filter(p => p[2]);
    if (d.P.length === 4 && (art === 'bau' || art === 'klein' || !d.flaeche)) {
      q.form = 'kasten';
      q.L = d.P.map(p => [p[0], p[1], 1]);
      q.zu = true;
      const s = [weit(d.P[0], d.P[1]), weit(d.P[1], d.P[2])];
      q.probe = hypot(...s);
      // a small box: its long front edge, the rest is a folding rule
      if (R.flaeche(d.P) < 6 && max(...s) < 4.2) {
        const lang = s[0] >= s[1] ? 0 : 1,
          H0 = da.find(w => w.voll && w.P) || { P: [[0, 0]] },
          m = GBFORM.mitte(H0.P),
          k = [lang, lang + 2].sort((i, j) => weit(mitteVon(d.P, i), m) - weit(mitteVon(d.P, j), m))[0];
        q.L = [q.L[k], q.L[(k + 1) % 4]];
        q.zu = false;
        q.tief = s[1 - lang];
        q.b = s[lang];
        delete q.probe;
      }
      if (art !== 'boden') da.push(kiste({ q, nr: q.nr, name: q.z.name, P: d.P, voll: true }));
      return;
    }
    q.form = 'umriss';
    q.zu = true;
    // ---- where its edge is another one's edge
    const nah = da.filter(w => {
        const [x0, x1, y0, y1] = w.K,
          [u0, u1, v0, v1] = GBFORM.kasten(d.P);
        return x1 > u0 && x0 < u1 && y1 > v0 && y0 < v1;
      }),
      drin = (w, p) => (w.P ? GBFORM.drin(w.P, p[0], p[1]) : false),
      // (an island in a yard has all its edges to itself)
      insel = new Set(nah.filter(w => w.voll && w.P && S.every(p => drin(w, p)))),
      rand = art === 'belag' ? 0.12 : 0.2,
      wer = p => nah.find(w => (w.P ? daneben(p, w.P, true) < (w.breit || rand) || (w.voll && !insel.has(w) && drin(w, p)) : daneben(p, w.L, false) < w.r + rand)); // prettier-ignore
    const n = S.length,
      W = S.map(wer),
      frei = W.map(w => !w);
    laeufe(frei, S, true, 0.45);
    laeufe(frei, S, false, 0.45);
    const an = new Set(W.filter((w, i) => w && !frei[i]));
    q.an = [...an];
    if (frei.every(Boolean)) q.L = locker(wenige(S, true, tol), true, ENG[art] || 0.4);
    else if (!frei.some(Boolean)) q.L = [];
    else {
      const i0 = frei.findIndex((f, i) => f && !frei[(i + n - 1) % n]);
      q.L = [];
      q.zuege = [];
      q.kanten = [];
      for (let k = 0; k < n;) {
        const i = (i0 + k) % n;
        if (!frei[i]) {
          k++;
          continue;
        }
        let l = 0;
        while (l < n && frei[(i + l) % n]) l++;
        // from the last point on the edge that is there to the first one on the next
        const T = [];
        for (let t = -1; t <= l; t++) T.push(S[(i + t + n) % n].slice());
        T[0][2] = T[T.length - 1][2] = 1;
        const p = locker(wenige(T, false, tol), false, ENG[art] || 0.4);
        q.kanten.push(T.map(t => [t[0], t[1]]));
        q.zuege.push([q.L.length, q.L.length + p.length - 1]);
        q.L.push(...p);
        k += l;
      }
    }
    if (art !== 'boden') da.push(kiste({ q, nr: q.nr, name: q.z.name, P: d.P, voll: true }));
  }
  // two pegs within a step of each other help nobody: a corner stays rather than a point of a curve, the ends of a line always
  function locker(p, zu, eng) {
    const L = p.slice();
    for (let k = 0; k < L.length && L.length > (zu ? 3 : 2);) {
      const n = L.length,
        i = (k + 1) % n;
      if ((!zu && k === n - 1) || weit(L[k], L[i]) >= eng) {
        k++;
        continue;
      }
      const ende = j => !zu && (j === 0 || j === n - 1),
        weg = ende(i) || (!ende(k) && !L[k][2] && L[i][2]) ? k : i;
      if (ende(k) && ende(i)) break;
      L.splice(weg, 1);
    }
    return L;
  }
  const mitteVon = (P, i) => [(P[i][0] + P[(i + 1) % 4][0]) / 2, (P[i][1] + P[(i + 1) % 4][1]) / 2];
  // stretches of one kind that are shorter than lang are none
  function laeufe(F, S, was, lang) {
    const n = F.length;
    if (F.every(f => f === F[0])) return;
    const i0 = F.findIndex((f, i) => f !== F[(i + n - 1) % n]);
    for (let k = 0; k < n;) {
      const i = (i0 + k) % n;
      let l = 0,
        w = 0;
      while (l < n && F[(i + l) % n] === F[i]) {
        w += weit(S[(i + l) % n], S[(i + l + 1) % n]);
        l++;
      }
      if (F[i] === was && w < lang) for (let t = 0; t < l; t++) F[(i + t) % n] = !was;
      k += l;
    }
  }

  // ---------------- from which corners ----------------
  // As few corners as do it well: a further one costs a walk around the house and a letter to look for, a tape across a building or two tapes side by side cost the place of the peg
  function paare(Q, F, W, D) {
    const P = Q.flatMap(q => q.L.map((p, i) => ({ q, i, p, eng: STEHT[q.teil] })));
    for (const q of Q) q.paar = q.L.map(() => -1);
    if (!P.length || F.length < 2) return { L: [], ecken: [] };
    const haupt = F[0].h,
      NIE = 7,
      // (1: as exact as such a thing needs it)
      wert = w => (w === Infinity ? NIE : w <= 1 ? w * 0.15 : min(NIE - 1, w * 0.95 - 0.8)),
      eck = min(9, max(3, P.length * 0.028)),
      je = min(6, max(3, P.length * 0.02));
    const messe = (f, g, c, weiter, k) => P.map(e => {
      const a = weit(P2(f), e.p), b = weit(P2(g), e.p);
      if (max(a, b) > weiter) return Infinity;
      // (a tape of thirty metres is what one has at home)
      return (fehler(a, b, c) / e.eng) * k + (max(a, b) > LANG ? 0.8 + (max(a, b) - LANG) * 0.15 : 0);
    }); // prettier-ignore
    const heute = W.filter(w => !w.neu),
      hindernis = e => (/^(gehoelz|stauden|saat)$/.test(e.q.teil) ? W : heute),
      sicht = F.map(f => P.map(e => weit(P2(f), e.p) < 0.08 || wegFrei(P2(f), e.p, hindernis(e)))),
      K = [];
    for (let i = 0; i < F.length; i++)
      for (let j = i + 1; j < F.length; j++) {
        const c = weit(P2(F[i]), P2(F[j]));
        if (c < 2.5) continue;
        // (how two buildings stand to each other is less sure than how long a wall is)
        const w = messe(F[i], F[j], c, LAENGST, F[i].h !== F[j].h ? 1.25 : F[i].h === haupt ? 1 : 1.1);
        K.push({ i, j, c, roh: w, w: w.map((v, t) => (sicht[i][t] && sicht[j][t] ? v : Infinity)) });
      }
    if (!K.length) return { L: [], ecken: [] };
    // (a shrub right behind a hedge: over it, then)
    const fest0 = W.filter(w => !w.offen);
    P.forEach((e, t) => {
      if (K.some(k => k.w[t] < Infinity)) return;
      e.drueber = true;
      for (const k of K) if (wegFrei(P2(F[k.i]), e.p, fest0) && wegFrei(P2(F[k.j]), e.p, fest0)) k.w[t] = k.roh[t]; // prettier-ignore
    });
    const hilfen = [],
      // what a choice of pairs costs
      kosten = L => {
        let s = L.length * je;
        const E = new Set();
        for (const k of L) (E.add(k.i), E.add(k.j));
        for (const h of hilfen) for (const v of h.von) (E.add(v.i), E.add(v.j));
        s += E.size * eck;
        for (let t = 0; t < P.length; t++) {
          let w = Infinity;
          for (const k of L) if (k.w[t] < w) w = k.w[t];
          for (const k of hilfen) if (k.w[t] < w) w = k.w[t];
          s += wert(w);
        }
        return s;
      };
    // one more, one less, one for another: as long as that is worth it
    function suche(L) {
      let c = kosten(L);
      for (let n = 0; n < 40; n++) {
        let b = null;
        const nimm = M => {
          const v = kosten(M);
          if (v < c - 1e-6) [b, c] = [M, v];
        };
        for (let t = 0; t < L.length; t++) nimm(L.filter((_, i) => i !== t));
        for (const k of K) {
          if (L.includes(k)) continue;
          if (L.length < 7) nimm([...L, k]);
          for (let t = 0; t < L.length; t++) nimm(L.map((q, i) => (i === t ? k : q)));
        }
        if (!b) break;
        L = b;
      }
      return L;
    }
    let wahl = suche([]);
    helfer();
    wahl = suche(wahl);
    // (what only carries helping pegs is measured from, too)
    for (const h of hilfen) for (const v of h.von) if (!wahl.includes(v) && !hilfen.includes(v)) wahl.push(v);
    const alle = [...wahl, ...hilfen],
      best = P.map((_, t) => min(...alle.map(k => k.w[t])));
    // a thing is measured from one pair, if that is about as good
    let e = 0;
    for (const q of Q) {
      const I = q.L.map(() => e++);
      if (!I.length) continue;
      const S = alle.map(k => max(...I.map(i => k.w[i]))),
        eins = S.indexOf(min(...S));
      I.forEach((i, t) => {
        const f = alle.map(k => k.w[i]);
        q.paar[t] = best[i] === Infinity ? -1 : S[eins] <= max(1, best[i] * 1.6) ? eins : f.indexOf(best[i]);
      });
    }
    // the letters: A and B where most is measured from, seen from the garden A on the left; helping pegs after the corners, whatever is measured from them
    const dran = alle.map((_, k) => Q.reduce((s, q) => s + q.paar.filter(p => p === k).length, 0)),
      braucht = new Set();
    for (let k = alle.length - 1; k >= 0; k--) if (dran[k] || braucht.has(alle[k])) (braucht.add(alle[k]), (alle[k].von || []).forEach(v => braucht.add(v))); // prettier-ignore
    const da = alle.map((_, k) => k).filter(k => braucht.has(alle[k])).sort((a, b) => !!alle[a].von - !!alle[b].von || (alle[a].von ? a - b : dran[b] - dran[a])), // prettier-ignore
      ecken = [];
    for (const n of da) {
      const k = alle[n],
        N = P.filter((_, i) => k.w[i] < Infinity),
        m = N.reduce((s, e) => [s[0] + e.p[0] / N.length, s[1] + e.p[1] / N.length], [0, 0]),
        [f, g] = [F[k.i], F[k.j]],
        links = (g.x - f.x) * (m[1] - f.y) - (g.y - f.y) * (m[0] - f.x) < 0;
      for (const x of links ? [f, g] : [g, f]) if (!ecken.includes(x)) ecken.push(x);
    }
    ecken.forEach((f, i) => (f.b = String.fromCharCode(65 + i)));
    const L = da.map(n => [F[alle[n].i], F[alle[n].j]].sort((a, b) => ecken.indexOf(a) - ecken.indexOf(b)));
    for (const q of Q) q.paar = q.paar.map(k => da.indexOf(k));
    for (const f of ecken) if (f.hilf) f.aus = da.indexOf(alle.indexOf(f.hilf));
    return { L, ecken };
    // far from the house the two tapes run side by side, and nobody can say where they meet. There one does as a surveyor does: two pegs of their own on the way, measured with care, and on from
    // them. What stands around them is right among itself then, be it a hand further left
    function helfer() {
      if (D.grenze.length < 3) return;
      const [x0, x1, y0, y1] = GBFORM.kasten(D.grenze),
        s = max(1.5, sqrt(((x1 - x0) * (y1 - y0)) / 260)),
        fest = Q.filter(q => q.d && /^(belag|stufen|wasser|bau|klein|mauer|boden|hecke)$/.test(q.art)).map(q => ({ P: q.d.P, K: GBFORM.kasten(q.d.P) })), // prettier-ignore
        frei = (x, y) => GBFORM.abstand(D.grenze, x, y) > 0.8 && !W.some(w => !w.offen && GBFORM.drin(w.P, x, y)) && !fest.some(q => x > q.K[0] - 0.6 && x < q.K[1] + 0.6 && y > q.K[2] - 0.6 && y < q.K[3] + 0.6 && GBFORM.abstand(q.P, x, y) > -0.6), // prettier-ignore
        O = [];
      for (let y = y0 + s / 2; y < y1; y += s)
        for (let x = x0 + s / 2; x < x1; x += s) if (frei(x, y)) O.push([round(x * 10) / 10, round(y * 10) / 10]);
      for (let runde = 0; runde < 7; runde++) {
        const alle = [...wahl, ...hilfen],
          best = P.map((_, t) => min(...alle.map(k => k.w[t]))),
          fern = P.map((_, i) => i).filter(i => best[i] > 1.7);
        if (fern.length < 5) return;
        // (of very many a sample says the same)
        const satz = max(1, floor(fern.length / 90)),
          T = fern.filter((_, i) => i % satz === 0),
          C = [];
        for (const p of O) {
          // how well it can be measured itself, and from where: from the corners there are already, if that will do
          let b = null,
            w = 1;
          for (const k of [...alle, ...K]) {
            const [f, g] = [F[k.i], F[k.j]],
              l = [weit(P2(f), p), weit(P2(g), p)];
            if (max(...l) > 38) continue;
            const v = hypot(fehler(l[0], l[1], k.c), (k.stufe || 0) * 0.03) / 0.16 + (alle.includes(k) ? 0 : 0.5);
            if (v < w && wegFrei(P2(f), p, W) && wegFrei(P2(g), p, W)) [b, w] = [k, v];
          }
          if (b) C.push({ x: p[0], y: p[1], von: b, w, sieht: T.map(i => weit(p, P[i].p) < 32 && wegFrei(p, P[i].p, hindernis(P[i]))) }); // prettier-ignore
        }
        let paar = null,
          bw = 0;
        for (let i = 0; i < C.length; i++)
          for (let j = i + 1; j < C.length; j++) {
            const c = weit(P2(C[i]), P2(C[j]));
            if (c < 6 || c > 26) continue;
            let g = 0;
            for (let t = 0; t < T.length; t++) {
              if (!C[i].sieht[t] || !C[j].sieht[t]) continue;
              const e = P[T[t]],
                v = wert(best[T[t]]) - wert(fehler(weit(P2(C[i]), e.p), weit(P2(C[j]), e.p), c) / e.eng);
              if (v > 0) g += v;
            }
            g = g * satz - (C[i].w + C[j].w) * eck * 0.5;
            if (g > bw) [paar, bw] = [[C[i], C[j], c], g];
          }
        if (!paar || bw < 2 * eck + je) return;
        const [f, g, c] = paar,
          n = F.length;
        F.push(
          { x: f.x, y: f.y, was: 'Hilfspflock', hilf: f.von },
          { x: g.x, y: g.y, was: 'Hilfspflock', hilf: g.von }
        );
        const w = messe(f, g, c, 40, 1);
        hilfen.push({ i: n, j: n + 1, c, stufe: 1 + max(f.von.stufe || 0, g.von.stufe || 0), von: [...new Set([f.von, g.von])], w: w.map((v, t) => (v < Infinity && wegFrei(P2(f), P[t].p, hindernis(P[t])) && wegFrei(P2(g), P[t].p, hindernis(P[t])) ? v : Infinity)) }); // prettier-ignore
      }
    }
  }
  return { plan, wenige, dicht, schnitt, boden, hoehe, band, fehler, festpunkte, kreis, daneben, wegFrei, TEILE };
})();
if (typeof window !== 'undefined') window.GGABSTECKREIN = GGABSTECKREIN;
