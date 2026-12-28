// ===================== bau3d: walls with windows and doors (BAUWAND, pure) =====================
//   BAUWAND.baue(N, { P: outline (counter-clockwise), boden(x, y): the ground (absolute), z0: the house's zero (absolute), oben(i): upper edge of wall i above z0 (bau_dach.js),
//     traufe, first (above z0), look (bau_look.js), fein, paket })   puts the walls of a house into the bag N, from under the ground up to the roof
//     paket (may be missing): the property – its ways, terrace and border say where the front door and the garden side are
//   BAUWAND.absaetze(N, roof (BAUDACH.neu), { look, z0, fein })   the walls above a lower roof of the same house that have room for windows; the roof leaves these to us (kante.fenster)
//   BAUWAND.plan({ … the same }) → { W: walls, O: openings [{ wand, t0, t1, z0, z1, art, licht }] }   t along the wall from its first corner, z above the house's zero
//                                         (built finely, a front door gets leuchte: [t, z] of the lamp beside it, schirm: [t, t, z] of the canopy over it, stufen: its steps)
// Real openings, no pictures of windows: a wall is cut into strips at the sides of its openings, both sides of a cut have the same corners (no cracks); reveals, frames, sashes,
// panes and a dark room behind them stand in the opening. fein: false: whole walls, the same openings as a frame with panes in front of them.
// Seen from outside a wall runs from left to right (t), z is up, depth (d) goes into the house: d < 0 stands out.
import { BAUNETZ } from './bau_netz.js';
import { BAULOOK } from './bau_look.js';
import { WANDSTOFF } from './bau_wand_stoff.js';
import { WANDPLAN } from './bau_wand_plan.js';
export const BAUWAND = (() => {
  const STOFFE = WANDSTOFF.STOFFE,
    f = BAUNETZ.farbe,
    { max, min, abs, exp } = Math,
    mal = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // ---------------- one wall as a place to draw on ----------------
  // S.q(stoff, [t, z, d] × 4, farbe): a flat piece; S.kasten: a box that stands in front of the wall or in an opening
  function flaeche(N, w, z0) {
    const [ax, ay] = w.a,
      [dx, dy] = w.d,
      [nx, ny] = w.n,
      p = (t, z, d = 0) => [ax + dx * t - nx * d, ay + dy * t - ny * d, z0 + z];
    const S = {
      p,
      q: (stoff, A, B, C, D, farbe, o) => N.viereck(stoff, p(...A), p(...B), p(...C), p(...D), { farbe, ...o }),
      vorn: (stoff, t0, t1, za, zb, d, farbe, o) =>
        S.q(stoff, [t0, za, d], [t1, za, d], [t1, zb, d], [t0, zb, d], farbe, o),
      // the four inner sides of an opening from depth d0 to d1; ohne: 'l r o u'
      innen(stoff, t0, t1, za, zb, d0, d1, farbe, o = {}) {
        const n = o.ohne || '';
        if (!n.includes('u')) S.q(stoff, [t0, za, d0], [t1, za, d0], [t1, za, d1], [t0, za, d1], o.unten || farbe);
        if (!n.includes('o')) S.q(stoff, [t0, zb, d1], [t1, zb, d1], [t1, zb, d0], [t0, zb, d0], o.oben || farbe);
        if (!n.includes('l')) S.q(stoff, [t0, za, d0], [t0, za, d1], [t0, zb, d1], [t0, zb, d0], farbe);
        if (!n.includes('r')) S.q(stoff, [t1, za, d1], [t1, za, d0], [t1, zb, d0], [t1, zb, d1], farbe);
      },
      // the outer sides of something that stands out from d1 to d0 < d1
      aussen(stoff, t0, t1, za, zb, d0, d1, farbe, o = {}) {
        const n = o.ohne || '';
        if (!n.includes('o')) S.q(stoff, [t0, zb, d0], [t1, zb, d0], [t1, zb, d1], [t0, zb, d1], farbe, o);
        if (!n.includes('u')) S.q(stoff, [t0, za, d1], [t1, za, d1], [t1, za, d0], [t0, za, d0], farbe, o);
        if (!n.includes('r')) S.q(stoff, [t1, za, d0], [t1, za, d1], [t1, zb, d1], [t1, zb, d0], farbe, o);
        if (!n.includes('l')) S.q(stoff, [t0, za, d1], [t0, za, d0], [t0, zb, d0], [t0, zb, d1], farbe, o);
      },
      kasten(stoff, t0, t1, za, zb, d0, d1, farbe, o = {}) {
        S.vorn(stoff, t0, t1, za, zb, d0, farbe, o);
        S.aussen(stoff, t0, t1, za, zb, d0, d1, farbe, o);
      },
      // a frame of width b: its face at depth d0, its inner edge back to d1
      rahmen(stoff, t0, t1, za, zb, b, d0, d1, farbe, bu = b) {
        const i0 = t0 + b,
          i1 = t1 - b,
          ya = za + bu,
          yb = zb - b;
        S.q(stoff, [t0, za, d0], [t1, za, d0], [i1, ya, d0], [i0, ya, d0], farbe);
        S.q(stoff, [i0, yb, d0], [i1, yb, d0], [t1, zb, d0], [t0, zb, d0], farbe);
        S.q(stoff, [t0, za, d0], [i0, ya, d0], [i0, yb, d0], [t0, zb, d0], farbe);
        S.q(stoff, [i1, ya, d0], [t1, za, d0], [t1, zb, d0], [i1, yb, d0], farbe);
        if (d1 > d0) S.innen(stoff, i0, i1, ya, yb, d0, d1, mal(farbe, 0.92));
        return [i0, i1, ya, yb];
      },
    };
    return S;
  }

  // ---------------- a band of wall between two heights, with its openings cut out ----------------
  // za, zb: from – to (above z0; where the wall's own upper edge is lower, that one counts); d: depth of its face; ton(t, z) → colour; stufen: heights at which it gets corners
  // → per opening the corners along its sides, so that the reveals fit without cracks
  function band(N, w, z0, { stoff, za, zb, d = 0, ton, L = [], stufen = [], quer = [] }) {
    const EPS = 1e-4,
      T = [0, w.l, ...quer.filter(t => t > EPS && t < w.l - EPS)];
    for (let k = 0; k < w.O.length; k++) {
      T.push(w.O[k][0]);
      const a = w.O[k],
        b = w.O[k + 1];
      if (b && b[0] - a[0] > EPS)
        for (const z of [za, zb])
          if ((a[1] - z) * (b[1] - z) < -1e-9) T.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]));
    }
    const O = L.filter(o => o.z1 > za + EPS && o.z0 < zb - EPS);
    for (const o of O) T.push(o.t0, o.t1);
    T.sort((a, b) => a - b);
    const X = T.filter((t, i) => !i || t - T[i - 1] > EPS).map(t => max(0, min(w.l, t))),
      kette = X.map(() => new Set()),
      stueck = [],
      klemm = z => max(za, min(zb, z));
    for (let k = 0; k + 1 < X.length; k++) {
      const a = X[k],
        b = X[k + 1],
        m = (a + b) / 2,
        ta = klemm(w.oben(a, 1)),
        tb = klemm(w.oben(b, -1)),
        drin = O.filter(o => o.t0 < m && o.t1 > m).sort((p, q) => p.z0 - q.z0);
      let u = za;
      const rein = (z0a, l1, r1) => {
        if (l1 - z0a < EPS && r1 - z0a < EPS) return;
        stueck.push([k, z0a, l1, r1]);
        kette[k].add(z0a).add(l1);
        kette[k + 1].add(z0a).add(r1);
        for (const s of stufen) {
          if (s > z0a + 0.02 && s < l1 - 0.02) kette[k].add(s);
          if (s > z0a + 0.02 && s < r1 - 0.02) kette[k + 1].add(s);
        }
      };
      for (const o of drin) {
        rein(u, max(u, o.z0), max(u, o.z0));
        u = max(u, o.z1);
      }
      rein(u, max(u, ta), max(u, tb));
    }
    const K = kette.map(s => [...s].sort((a, b) => a - b).filter((z, i, A) => !i || z - A[i - 1] > EPS));
    // the corners, each once
    const t = N.teil(stoff),
      ecke = new Map(),
      [ax, ay] = w.a,
      [dx, dy] = w.d,
      [nx, ny] = w.n,
      u0 = ax * dx + ay * dy;
    const nr = (k, z) => {
      const s = k + '|' + z.toFixed(4);
      let i = ecke.get(s);
      if (i === undefined) {
        i = t.pos.length / 3;
        const c = ton(X[k], z);
        t.pos.push(ax + dx * X[k] - nx * d, ay + dy * X[k] - ny * d, z0 + z);
        t.nor.push(nx, ny, 0);
        t.uv.push(u0 + X[k], z0 + z);
        t.col.push(c[0], c[1], c[2]);
        ecke.set(s, i);
      }
      return i;
    };
    for (const [k, u, l1, r1] of stueck) {
      const A = K[k].filter(z => z > u - EPS && z < l1 + EPS),
        B = K[k + 1].filter(z => z > u - EPS && z < r1 + EPS);
      let i = 0,
        j = 0;
      while (i < A.length - 1 || j < B.length - 1) {
        if (j >= B.length - 1 || (i < A.length - 1 && A[i + 1] <= B[j + 1] + EPS))
          (t.idx.push(nr(k, A[i]), nr(k + 1, B[j]), nr(k, A[i + 1])), i++);
        else (t.idx.push(nr(k, A[i]), nr(k + 1, B[j]), nr(k + 1, B[j + 1])), j++);
      }
    }
    return O.map(o => {
      const l = X.findIndex(x => abs(x - o.t0) < EPS * 2),
        r = X.findIndex(x => abs(x - o.t1) < EPS * 2),
        a = max(za, o.z0),
        b = min(zb, o.z1),
        z = k => K[k].filter(q => q > a - EPS && q < b + EPS);
      return { o, za: a, zb: b, l: z(l), r: z(r), T: X.slice(l, r + 1) };
    });
  }
  // the reveal of an opening that a band has cut: from depth d0 to d1, with the band's corners
  function laibung(N, S, stoff, R, d0, d1, farbe, o = {}) {
    const { l, r, T, za, zb } = R,
      t0 = T[0],
      t1 = T[T.length - 1],
      n = o.ohne || '';
    for (let i = 0; i + 1 < l.length; i++)
      S.q(stoff, [t0, l[i], d0], [t0, l[i], d1], [t0, l[i + 1], d1], [t0, l[i + 1], d0], farbe);
    for (let i = 0; i + 1 < r.length; i++)
      S.q(stoff, [t1, r[i], d1], [t1, r[i], d0], [t1, r[i + 1], d0], [t1, r[i + 1], d1], farbe);
    for (let i = 0; i + 1 < T.length; i++) {
      if (!n.includes('u')) S.q(stoff, [T[i], za, d0], [T[i + 1], za, d0], [T[i + 1], za, d1], [T[i], za, d1], farbe);
      if (!n.includes('o')) S.q(stoff, [T[i], zb, d1], [T[i + 1], zb, d1], [T[i + 1], zb, d0], [T[i], zb, d0], mal(farbe, 0.8)); // prettier-ignore
    }
  }

  // ---------------- what stands in an opening ----------------
  const TIEFE = 0.13, // the frame's face behind the wall's
    LAMPE = [-0.6, -0.42, -0.22]; // a pane with light behind it in the evening (below zero, bau_wand_stoff.js)
  const VORHANG = ['#e9e4d8', '#f1efe9', '#d9cdb8', '#cfd6d8', '#e2d5cf', '#c9b79b'].map(h => f(h));

  // the room behind a pane: dark by day; the lit ones glow in the evening (a colour below zero, bau_wand_stoff.js)
  function zimmer(S, o, z, t0, t1, za, zb, d, L) {
    const s = 'zimmer',
      m = 0.32,
      D = d + 0.55,
      an = o.licht ? -1 : 1,
      warm = o.licht ? [1, 0.68 - z() * 0.1, 0.34 - z() * 0.12] : [1, 1, 1],
      c = k => mal(warm, k * an),
      mit = (q, k) => [q[0] * k * warm[0], q[1] * k * warm[1], q[2] * k * warm[2]];
    S.vorn(s, t0 - m, t1 + m, za - m, zb + 0.15, D, c(0.17));
    S.innen(s, t0 - m, t1 + m, za - m, zb + 0.15, d, D, c(0.12), { oben: c(0.2), unten: c(0.09) });
    const art = z(),
      stoffe = VORHANG[Math.floor(z() * VORHANG.length)],
      g = d + 0.09,
      b = t1 - t0,
      falten = (a, e, u, w) => {
        const n = max(2, Math.round((e - a) / 0.09)),
          k = (e - a) / n;
        for (let i = 0; i < n; i++) {
          const x = a + i * k;
          S.q(s, [x, u, g + (i % 2 ? 0.035 : 0)], [x + k, u, g + (i % 2 ? 0 : 0.035)], [x + k, w, g + (i % 2 ? 0 : 0.035)], [x, w, g + (i % 2 ? 0.035 : 0)], mit(stoffe, an * (i % 2 ? 0.5 : 0.62))); // prettier-ignore
        }
      };
    if (o.art === 'keller' || o.schaufenster || L.art === 'schuppen' || L.art === 'scheune' || L.art === 'garage')
      return;
    if (art < 0.42) {
      const v = b * (0.16 + 0.1 * z());
      falten(t0 - 0.03, t0 + v, za - 0.05, zb + 0.05);
      falten(t1 - v, t1 + 0.03, za - 0.05, zb + 0.05);
    } else if (art < 0.6 && o.art === 'fenster')
      falten(t0 - 0.02, t1 + 0.02, za - 0.04, za + (zb - za) * (0.42 + 0.1 * z()));
    else if (art < 0.72) falten(t0 - 0.02, t1 + 0.02, za - 0.04, zb + 0.04);
    else if (art < 0.9 && o.art === 'fenster') {
      // pots on the sill
      const n = 1 + Math.floor(z() * 2.5);
      for (let i = 0; i < n; i++) {
        const x = t0 + (b * (i + 0.5)) / n + (z() - 0.5) * 0.08,
          h = 0.13 + z() * 0.18;
        S.vorn(s, x - 0.055, x + 0.055, za - 0.02, za + 0.09, g, mit(f('#9a5a40'), 0.7 * an));
        S.q(s, [x - 0.03, za + 0.08, g + 0.01], [x + 0.03, za + 0.08, g + 0.01], [x + 0.09 + h * 0.2, za + 0.09 + h, g + 0.01], [x - 0.09 - h * 0.2, za + 0.09 + h, g + 0.01], mit(f('#4f6b3c'), 0.6 * an)); // prettier-ignore
      }
    }
  }

  // a sash: its frame, its pane, its bars
  function fluegel(S, L, o, t0, t1, za, zb, d, farbe, bu = 0.055) {
    const [a, b, u, w] = S.rahmen('lack', t0, t1, za, zb, 0.052, d, d + 0.03, farbe, bu),
      e = d + 0.028;
    S.vorn('scheibe', a, b, u, w, e, [1, 1, 1]);
    const s = 0.022,
      steg = (p, q, r, v) => {
        S.vorn('lack', p, q, r, v, d + 0.008, farbe);
        S.aussen('lack', p, q, r, v, d + 0.008, e, mal(farbe, 0.9), { ohne: q - p < v - r ? 'o u' : 'l r' });
      };
    if (o.sprossen) {
      const n = w - u > 0.95 ? o.sprossen + 0 : 1;
      if (o.sprossen === 1 && b - a > 0.55) steg((a + b) / 2 - s / 2, (a + b) / 2 + s / 2, u, w);
      for (let i = 1; i <= n; i++) {
        const y = n === 1 ? u + (w - u) * (o.sprossen === 1 ? 0.64 : 0.5) : u + ((w - u) * i) / (n + 1);
        steg(a, b, y - s / 2, y + s / 2);
      }
    }
  }

  function fensterFein(N, S, w, L, R, o, z, d0) {
    const { t0, t1, z0, z1 } = o,
      farbe = L.rahmen,
      b = t1 - t0,
      h = z1 - z0,
      tuer = o.art === 'terrasse';
    // a roller shutter in its rails, now and then half way down
    let oberkante = z1;
    if (L.rollladen && o.art !== 'keller' && !o.schaufenster && z1 - z0 > 0.7) {
      const zu = o.roll || 0,
        r = max(0.07, h * zu);
      oberkante = z1 - r;
      S.vorn('lack', t0, t1, oberkante, z1, TIEFE - 0.035, mal(farbe, 0.93));
      S.q('lack', [t0, oberkante, TIEFE + 0.02], [t1, oberkante, TIEFE + 0.02], [t1, oberkante, TIEFE - 0.035], [t0, oberkante, TIEFE - 0.035], mal(farbe, 0.7)); // prettier-ignore
      if (zu > 0.1)
        for (let y = z1 - 0.05; y > oberkante + 0.02; y -= 0.05)
          S.q('lack', [t0, y - 0.006, TIEFE - 0.035], [t1, y - 0.006, TIEFE - 0.035], [t1, y + 0.004, TIEFE - 0.041], [t0, y + 0.004, TIEFE - 0.041], mal(farbe, 0.6)); // prettier-ignore
    }
    const F = S.rahmen('lack', t0, t1, z0, oberkante, 0.058, TIEFE, TIEFE + 0.028, farbe, tuer ? 0.05 : 0.065),
      [a, e, u, v] = F,
      n = o.fluegel || (b > 1.7 ? 3 : b > 0.92 ? 2 : 1),
      k = (e - a) / n;
    for (let i = 0; i < n; i++) fluegel(S, L, o, a + i * k + (i ? 0.004 : 0), a + (i + 1) * k - (i < n - 1 ? 0.004 : 0), u, v, TIEFE + 0.022, farbe, tuer ? 0.1 : 0.055); // prettier-ignore
    zimmer(S, o, z, t0 + 0.05, t1 - 0.05, z0 + 0.05, oberkante - 0.03, TIEFE + 0.055, L);
    // the sill outside
    if (!tuer && o.art !== 'keller') {
      const ue = L.faschen ? 0.12 : 0.045,
        vor = d0 - 0.045,
        x0 = max(0.02, t0 - ue),
        x1 = min(w.l - 0.02, t1 + ue);
      S.q(
        'lack',
        [x0, z0 - 0.012, vor],
        [x1, z0 - 0.012, vor],
        [t1, z0 + 0.012, TIEFE],
        [t0, z0 + 0.012, TIEFE],
        L.bank
      );
      S.vorn('lack', x0, x1, z0 - 0.05, z0 - 0.012, vor, mal(L.bank, 0.92));
      S.q(
        'lack',
        [x0, z0 - 0.05, d0],
        [x1, z0 - 0.05, d0],
        [x1, z0 - 0.05, vor],
        [x0, z0 - 0.05, vor],
        mal(L.bank, 0.6)
      );
      S.q('lack', [x1, z0 - 0.05, vor], [x1, z0 - 0.05, d0], [x1, z0 - 0.004, d0], [x1, z0 - 0.012, vor], mal(L.bank, 0.85)); // prettier-ignore
      S.q('lack', [x0, z0 - 0.05, d0], [x0, z0 - 0.05, vor], [x0, z0 - 0.012, vor], [x0, z0 - 0.004, d0], mal(L.bank, 0.85)); // prettier-ignore
    }
  }
  // a plaster band round an opening, one centimetre proud
  function fasche(S, w, o, c) {
    const b = 0.11,
      v = -0.012,
      a = o.t0 - b,
      e = o.t1 + b,
      u = o.z0 - 0.0,
      h = o.z1 + b,
      s = mal(c, 0.8);
    if (a < 0.02 || e > w.l - 0.02 || h > min(w.oben(a, 1), w.oben(e, -1))) return;
    S.vorn('putz', a, o.t0, u, h, v, c);
    S.vorn('putz', o.t1, e, u, h, v, c);
    S.vorn('putz', o.t0, o.t1, o.z1, h, v, c);
    S.aussen('putz', a, e, u, h, v, 0, s);
    S.innen('putz', o.t0, o.t1, u, o.z1, v, 0, s, { ohne: 'u' });
  }
  // a leaf of a shutter, open, against the wall: a frame with slats
  function laden(S, t0, t1, z0, z1, farbe, fein) {
    if (!fein) return S.vorn('lack', t0, t1, z0, z1, -0.035, farbe);
    const [a, b, u, w] = S.rahmen('lack', t0, t1, z0, z1, 0.06, -0.045, -0.02, farbe);
    S.aussen('lack', t0, t1, z0, z1, -0.045, 0, mal(farbe, 0.8));
    S.vorn('lack', a, b, u, w, -0.014, mal(farbe, 0.35));
    const m = (u + w) / 2;
    S.vorn('lack', a, b, m - 0.03, m + 0.03, -0.043, farbe);
    const n = Math.round((w - u) / 0.062),
      hell = mal(farbe, 1.06),
      dunkel = mal(farbe, 0.42);
    for (let i = 0; i < n; i++) {
      const y = u + ((w - u) * i) / n,
        g = (w - u) / n;
      if (y + g > m - 0.03 && y < m + 0.03) continue;
      S.q('lack', [a, y, -0.04], [b, y, -0.04], [b, y + g, -0.018], [a, y + g, -0.018], [hell, hell, dunkel, dunkel]);
    }
  }

  function tuerFein(N, S, w, L, o, z, g) {
    const { t0, t1, z0, z1 } = o,
      c = o.farbe || L.tuer,
      T = TIEFE - 0.01,
      F = S.rahmen('lack', t0, t1, z0, z1, 0.07, T, T + 0.05, L.alter === 'alt' ? mal(c, 0.85) : L.rahmen, 0.015),
      [a, b, u, v] = F,
      seite = o.seitenlicht || 0,
      e = seite ? b - seite : b;
    if (seite) {
      S.rahmen('lack', e, b, u, v, 0.05, T + 0.012, T + 0.04, L.rahmen);
      S.vorn('glas', e + 0.05, b - 0.05, u + 0.05, v - 0.05, T + 0.04, LAMPE);
    }
    const D = T + 0.03;
    if (o.art === 'bretter') {
      // a door of planks with two battens and a brace
      S.vorn('holz', a, e, u, v, D, c);
      for (const y of [u + (v - u) * 0.16, u + (v - u) * 0.8]) S.kasten('holz', a + 0.03, e - 0.03, y - 0.055, y + 0.055, D - 0.028, D, mal(c, 0.85), { u: [w.d[0], w.d[1], 0], ohne: 'l r' }); // prettier-ignore
      const y0 = u + (v - u) * 0.16 + 0.055,
        y1 = u + (v - u) * 0.8 - 0.055;
      S.q('holz', [a + 0.05, y0, D - 0.024], [a + 0.19, y0, D - 0.024], [e - 0.05, y1, D - 0.024], [e - 0.19, y1, D - 0.024], mal(c, 0.85)); // prettier-ignore
      S.kasten('lack', e - 0.1, e - 0.075, u + (v - u) * 0.46, u + (v - u) * 0.54, D - 0.05, D, f('#2b2b2b'));
      return;
    }
    if (L.alter === 'alt') {
      // panels, the upper ones glazed
      S.vorn('lack', a, e, u, v, D, c);
      const n = e - a > 0.85 ? 2 : 1,
        k = (e - a - 0.1) / n,
        Z = [
          [0.05, 0.3, 0],
          [0.34, 0.56, 0],
          [0.6, 0.95, 1],
        ];
      for (let i = 0; i < n; i++)
        for (const [p, q, glas] of Z) {
          const x0 = a + 0.05 + i * k + 0.035,
            x1 = a + 0.05 + (i + 1) * k - 0.035,
            y0 = u + (v - u) * p,
            y1 = u + (v - u) * q;
          const [i0, i1, j0, j1] = S.rahmen('lack', x0, x1, y0, y1, 0.028, D - 0.012, D - 0.002, mal(c, 1.12));
          S.aussen('lack', x0, x1, y0, y1, D - 0.012, D, mal(c, 0.75));
          S.vorn(glas ? 'glas' : 'lack', i0, i1, j0, j1, D - 0.003, glas ? LAMPE : mal(c, 0.93));
        }
    } else {
      S.vorn('lack', a, e, u, v, D, c);
      const m = a + (e - a) * 0.62;
      if ((L.saat >> 5) & 1) {
        S.rahmen('lack', m - 0.02, m + 0.2, u + 0.3, v - 0.2, 0.02, D - 0.01, D - 0.004, f('#9aa0a4'));
        S.vorn('glas', m, m + 0.18, u + 0.32, v - 0.22, D - 0.004, LAMPE);
      } else
        for (let i = 0; i < 4; i++) {
          const y = u + (v - u) * (0.34 + i * 0.16);
          S.rahmen('lack', a + 0.14, e - 0.24, y - 0.015, y + 0.135, 0.015, D - 0.01, D - 0.004, f('#9aa0a4'));
          S.vorn('glas', a + 0.155, e - 0.255, y, y + 0.12, D - 0.004, LAMPE);
        }
    }
    // handle
    const gr = f('#a7a9aa');
    if (L.alter === 'alt') S.kasten('lack', e - 0.1, e - 0.07, z0 + 0.98, z0 + 1.12, D - 0.05, D, f('#b08d4a'));
    else S.kasten('lack', e - 0.12, e - 0.085, z0 + 0.7, z0 + 1.45, D - 0.065, D - 0.03, gr);
    // beside the door: number plate (without a number), bell and letter box, lamp
    const frei = (x0, x1) => x0 > 0.15 && x1 < w.l - 0.15 && !w.L.some(q => q !== o && q.t0 < x1 + 0.05 && q.t1 > x0 - 0.05 && q.z0 < z0 + 2.1 && q.z1 > z0 + 0.6), // prettier-ignore
      re = frei(t1 + 0.1, t1 + 0.55) ? t1 + 0.18 : frei(t0 - 0.55, t0 - 0.1) ? t0 - 0.5 : null;
    if (re !== null) {
      S.kasten('lack', re + 0.05, re + 0.23, z0 + 1.62, z0 + 1.77, -0.012, 0, f('#2d4f86'));
      S.kasten('lack', re, re + 0.34, z0 + 0.98, z0 + 1.34, -0.1, 0, f('#8d9093'));
      S.vorn('lack', re + 0.04, re + 0.3, z0 + 1.255, z0 + 1.285, -0.103, f('#3c3e40'));
      const m = re + 0.14,
        y = min(z0 + 2.05, z1 - 0.08);
      S.kasten('lack', m - 0.045, m + 0.045, y - 0.02, y + 0.17, -0.03, 0, f('#33363a'));
      S.kasten('glas', m - 0.05, m + 0.05, y, y + 0.14, -0.12, -0.03, [-1.6, -1.3, -0.85]);
      S.kasten('lack', m - 0.065, m + 0.065, y + 0.14, y + 0.17, -0.135, 0, f('#33363a'));
      o.leuchte = [m, y + 0.07]; // (what it lights in the evening: grund/welt/abendlicht.js)
    }
    // canopy
    if (o.dach) {
      const x0 = max(0.05, t0 - 0.35),
        x1 = min(w.l - 0.05, re !== null && re > t1 ? t1 + 0.55 : t1 + 0.35),
        y = z1 + 0.2,
        vor = -0.95,
        dc = L.alter === 'alt' ? L.holz : f('#5d6266');
      o.schirm = [x0, x1, y];
      if (L.alter === 'alt') {
        S.q('lack', [x0, y, vor], [x1, y, vor], [x1, y + 0.32, 0], [x0, y + 0.32, 0], mal(L.dach.farbe, 0.9));
        S.q('lack', [x0, y + 0.26, 0], [x1, y + 0.26, 0], [x1, y - 0.06, vor], [x0, y - 0.06, vor], dc);
        S.vorn('lack', x0, x1, y - 0.06, y, vor, dc);
        S.q('lack', [x1, y - 0.06, vor], [x1, y + 0.26, 0], [x1, y + 0.32, 0], [x1, y, vor], dc);
        S.q('lack', [x0, y + 0.26, 0], [x0, y - 0.06, vor], [x0, y, vor], [x0, y + 0.32, 0], dc);
        for (const x of [x0 + 0.08, x1 - 0.14]) {
          S.kasten('lack', x, x + 0.06, y - 0.5, y + 0.18, -0.06, 0, dc);
          N.rohr('lack', [S.p(x + 0.03, y - 0.45, -0.04), S.p(x + 0.03, y - 0.05, vor + 0.2)], 0.03, {
            n: 4,
            farbe: dc,
          });
        }
      } else {
        S.kasten('lack', x0, x1, y, y + 0.09, vor, 0, dc);
        for (const x of [x0 + 0.06, x1 - 0.06]) N.rohr('lack', [S.p(x, y + 0.75, 0), S.p(x, y + 0.09, vor + 0.12)], 0.011, { n: 4, farbe: f('#9aa0a4') }); // prettier-ignore
      }
    }
  }
  // the steps from the ground up to a door, as WANDPLAN.treppe reckoned them
  function stufen(N, S, w, L, o) {
    const T = o.treppe;
    if (!T) return;
    const { seite, tief, g, n, x0, x1, tritt } = T,
      haupt = o.art === 'tuer',
      st = L.sockel.stoff === 'stein' ? 'stein' : 'putz',
      c = f(st === 'stein' ? '#9a9184' : '#a5a4a0'),
      s = (o.z0 - g) / n,
      u = min(g, w.boden((o.t0 + o.t1) / 2, -0.8)) - 0.5,
      oben = o.z0 - 0.015,
      klotz = (a, b, d0, d1, y, k) => {
        S.kasten(st, a, b, u, y, -d1, -d0, k ? mal(c, 0.97) : c, { ohne: 'u' });
        o.stufen.push([a, b, d0, d1, y]); // [from, to along the wall, from, to before it, height]
      };
    o.stufen = [];
    klotz(x0, x1, 0, tief, oben, 0);
    for (let i = 1; i < n; i++) {
      const v = (i - 1) * tritt;
      if (seite > 0) klotz(x1 + v, x1 + v + tritt, 0, tief, oben - i * s, i);
      else if (seite < 0) klotz(x0 - v - tritt, x0 - v, 0, tief, oben - i * s, i);
      else klotz(x0, x1, tief + v, tief + v + tritt, oben - i * s, i);
    }
    if (n < 4 || !(haupt || seite)) return;
    // a rail: on both sides of a flight straight out, round a landing and down beside a flight along the wall
    const lauf = (n - 1) * tritt,
      gr = f('#4d5256'),
      zug = Q =>
        N.rohr(
          'lack',
          Q.map(([t, y, d]) => S.p(t, y + 0.92, -d)),
          0.021,
          { n: 6, farbe: gr }
        ),
      pfosten = Q => {
        for (const [t, y, d] of Q) N.rohr('lack', [S.p(t, y - 0.02, -d), S.p(t, y + 0.92, -d)], 0.017, { n: 5, farbe: gr }); // prettier-ignore
      },
      ab = o.z0 - (n - 1) * s;
    if (!seite)
      for (const x of [x0 + 0.05, x1 - 0.05]) {
        zug([[x, o.z0, 0], [x, o.z0, tief], [x, ab, tief + lauf]]); // prettier-ignore
        pfosten([[x, o.z0, 0.08], [x, o.z0, tief - 0.04], [x, ab, tief + lauf - 0.05]]); // prettier-ignore
      }
    else {
      const d = tief - 0.05,
        a = seite > 0 ? x0 + 0.05 : x1 - 0.05,
        b = seite > 0 ? x1 : x0,
        e = b + seite * (lauf - 0.05),
        auf = k => [b + seite * lauf * k, o.z0 - (o.z0 - ab) * k, d];
      zug([[a, o.z0, 0], [a, o.z0, d], [b, o.z0, d], [e, ab, d]]); // prettier-ignore
      pfosten([[a, o.z0, 0.08], [a, o.z0, d], [b, o.z0, d], [e, ab, d], ...(lauf > 1.6 ? [auf(0.5)] : [])]); // prettier-ignore
      // bars, so that nobody falls off a landing: a second and a third line under the hand rail
      for (const k of [0.32, 0.62]) N.rohr('lack', [[a, o.z0, 0], [a, o.z0, d], [b, o.z0, d], [e, ab, d]].map(([t, y, q]) => S.p(t, y + 0.92 * k, -q)), 0.009, { n: 4, farbe: gr }); // prettier-ignore
    }
  }
  // half-timbering: a beam on every floor, posts at the corners and beside the openings, rails at their sills and heads, braces next to the corners, rafters on the gable
  function fachwerk(S, w, L, zs) {
    const c = L.fachwerk.farbe,
      v = -0.012,
      b = 0.15,
      Z = [];
    if (!L.fachwerk.ab) Z.push(zs);
    for (let y = L.eg + L.geschoss - 0.1; y < w.hoch - 0.9; y += L.geschoss) Z.push(y);
    const balken = (t0, t1, y0, y1) =>
      t1 - t0 > 0.03 && y1 - y0 > 0.03 && S.vorn('holz', t0, t1, y0, y1, v, c, { u: [0, 0, 1] });
    Z.forEach((za, k) => {
      const zb = k + 1 < Z.length ? Z[k + 1] : Infinity,
        sp = w.spanne(za + b),
        hier = w.L.filter(o => o.z1 > za + 0.05 && o.z0 < zb - 0.05),
        hoch = t => min(zb, w.oben(t) - (w.hoch - w.tiefst < 0.1 ? b : 0));
      if (!sp) return;
      // the beam under this storey, open at a door
      let x = sp[0];
      for (const o of hier.filter(o => o.z0 < za + b).sort((p, q) => p.t0 - q.t0))
        (balken(x, o.t0, za, za + b), (x = o.t1));
      balken(x, sp[1], za, za + b);
      // posts [left, right], then more of them where the field is wide
      const T = [[sp[0], sp[0] + b], [sp[1] - b, sp[1]]]; // prettier-ignore
      for (const o of hier) T.push([o.t0 - b, o.t0], [o.t1, o.t1 + b]);
      T.sort((p, q) => p[0] - q[0]);
      const Q = [];
      for (const p of T) {
        const l = Q[Q.length - 1];
        if (l && p[0] < l[1] + 0.02) {
          if (!hier.some(o => o.t0 < p[1] - 0.01 && o.t1 > l[0] + 0.01)) l[1] = max(l[1], p[1]);
          continue;
        }
        if (l && !hier.some(o => abs(o.t0 - l[1]) < 0.03)) {
          const n = Math.round((p[0] - l[1]) / 1.15);
          for (let i = 1; i < n; i++) {
            const m = l[1] + ((p[0] - l[1]) * i) / n;
            Q.push([m - b / 2, m + b / 2]);
          }
        }
        Q.push([...p]);
      }
      const oben = (t0, t1, y, bis) =>
        S.q('holz', [t0, y, v], [t1, y, v], [t1, bis(t1), v], [t0, bis(t0), v], c, { u: [0, 0, 1] });
      for (const [p, q] of Q) if (min(hoch(p), hoch(q)) > za + b + 0.05) oben(p, q, za + b, hoch);
      for (let i = 0; i + 1 < Q.length; i++) {
        const l = Q[i][1],
          r = Q[i + 1][0],
          o = hier.find(o => o.t0 < r - 0.02 && o.t1 > l + 0.02),
          h = min(hoch(l), hoch(r));
        if (r - l < 0.05) continue;
        if (o) {
          if (o.z0 - b > za + b) balken(l, r, o.z0 - b, o.z0);
          if (o.z1 + b < h) balken(l, r, o.z1, o.z1 + b);
        } else if ((i === 0 || i === Q.length - 2) && r - l > 0.55 && h > za + 1.8) {
          const s = i === 0 ? 1 : -1,
            [x0, x1] = s > 0 ? [r, l] : [l, r], // foot – head at the corner post
            B = 0.17 * s,
            V = [[x0 - B, za + b, v], [x0, za + b, v], [x1 + B, h - 0.02, v], [x1, h - 0.02, v]]; // prettier-ignore
          S.q('holz', ...(s > 0 ? V : [V[1], V[0], V[3], V[2]]), c, { u: [0, 0, 1] });
        } else if (h > za + 1.35) balken(l, r, za + 0.93, za + 0.93 + b);
      }
      if (w.hoch - w.tiefst < 0.1 && zb === Infinity) balken(sp[0], sp[1], w.hoch - b, w.hoch);
    });
    sparren(S, w, c, Z.length ? Z[0] : Infinity, b, v - 0.004);
  }
  // rafters along a gable's edge
  function sparren(S, w, c, ab, b, v) {
    for (let k = 0; k + 1 < w.O.length; k++) {
      const [ta, ya] = w.O[k],
        [tb, yb] = w.O[k + 1];
      if (tb - ta < 0.3 || abs(yb - ya) < 0.2 || min(ya, yb) < ab) continue;
      const d = b * Math.hypot(1, (yb - ya) / (tb - ta));
      S.q('holz', [ta, ya - d, v], [tb, yb - d, v], [tb, yb, v], [ta, ya, v], c, { u: [0, 0, 1] });
    }
  }
  // the same from afar, a third of the pieces: posts from the plinth to the roof, beams and the rail under the windows from corner to corner – the windows stand in front of them
  function fachwerkFern(S, w, L, zs) {
    const c = L.fachwerk.farbe,
      v = -0.014,
      b = 0.16,
      o1 = { u: [0, 0, 1] },
      ab = L.fachwerk.ab ? L.eg + L.geschoss - 0.1 : zs,
      hier = w.L.filter(o => o.z1 > ab + 0.1),
      T = [b / 2, w.l - b / 2],
      Z = [];
    if (ab > w.hoch - 0.9) return;
    for (const o of hier) for (const t of [o.t0 - b / 2, o.t1 + b / 2]) if (T.every(p => abs(p - t) > b)) T.push(t);
    T.sort((p, q) => p - q);
    const frei = (l, r) => !hier.some(o => o.t0 < r - 0.02 && o.t1 > l + 0.02);
    for (let k = 0, n = T.length; k + 1 < n; k++) {
      const m = frei(T[k] + b / 2, T[k + 1] - b / 2) ? Math.round((T[k + 1] - T[k]) / 1.35) : 0;
      for (let i = 1; i < m; i++) T.push(T[k] + ((T[k + 1] - T[k]) * i) / m);
    }
    T.sort((p, q) => p - q);
    for (const t of T) {
      const [p, q] = [t - b / 2, t + b / 2];
      if (min(w.oben(p), w.oben(q)) > ab + 0.4) S.q('holz', [p, ab, v], [q, ab, v], [q, w.oben(q), v], [p, w.oben(p), v], c, o1); // prettier-ignore
    }
    for (let y = ab; y < w.hoch - 0.9; y = Z.length === 1 && !L.fachwerk.ab ? L.eg + L.geschoss - 0.1 : y + L.geschoss) Z.push(y); // prettier-ignore
    const R = new Set(hier.filter(o => o.art === 'fenster' && o.z0 - b > ab + b).map(o => Math.round((o.z0 - b) * 10) / 10)); // prettier-ignore
    for (const y of [...Z, ...R]) {
      const x = w.spanne(y + b);
      if (x) S.vorn('holz', x[0], x[1], y, y + b, v, c, o1);
    }
    // braces at the corners
    Z.forEach((za, k) => {
      for (const s of [1, -1]) {
        const [l, r] = s > 0 ? [T[0] + b / 2, T[1] - b / 2] : [T[T.length - 2] + b / 2, T[T.length - 1] - b / 2],
          h = min(k + 1 < Z.length ? Z[k + 1] : Infinity, w.oben(l), w.oben(r)),
          [x0, x1] = s > 0 ? [r, l] : [l, r],
          B = 0.17 * s;
        if (r - l < 0.55 || h < za + 1.8 || !frei(l, r)) continue;
        const V = [[x0 - B, za + b, v], [x0, za + b, v], [x1 + B, h - 0.02, v], [x1, h - 0.02, v]]; // prettier-ignore
        S.q('holz', ...(s > 0 ? V : [V[1], V[0], V[3], V[2]]), c, o1);
      }
    });
    sparren(S, w, c, ab, b, v - 0.004);
  }
  // a balcony in front of a French window upstairs: slab, rail of bars, or a parapet on a plain house
  function balkon(S, w, L, o, fein) {
    const u = o.balkon,
      x0 = max(0.1, o.t0 - u),
      x1 = min(w.l - 0.1, o.t1 + u),
      y = o.z0 - 0.05,
      vor = -1.45,
      c = f('#c9c7c1'),
      g = L.alter === 'alt' ? L.holz : f('#7d8488');
    S.kasten('putz', x0, x1, y - 0.18, y, vor, 0, c);
    if (!fein || L.saat & 8) {
      const t = 0.05,
        P = L.alter === 'alt' ? L.holz : mal(L.rahmen, 0.9);
      S.kasten('lack', x0, x1, y - 0.1, y + 0.95, vor - t, vor, P);
      S.vorn('lack', x1, x0, y, y + 0.95, vor, mal(P, 0.8));
      for (const x of [x0, x1 - t]) S.kasten('lack', x, x + t, y, y + 0.95, vor, 0, P);
      return;
    }
    for (const [a, b, d0, d1] of [[x0, x1, vor, vor + 0.04], [x0, x0 + 0.04, vor, 0], [x1 - 0.04, x1, vor, 0]]) for (const h of [0.12, 1.0]) S.kasten('lack', a, b, y + h - 0.02, y + h + 0.02, d0, d1, g); // prettier-ignore
    const n = Math.round((x1 - x0) / 0.13),
      m = Math.round(-vor / 0.13);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0 - 0.02) * i) / n;
      S.kasten('lack', x, x + 0.018, y + 0.12, y + 1, vor + 0.01, vor + 0.028, g, { ohne: 'o u' });
    }
    for (let i = 1; i < m; i++)
      for (const x of [x0 + 0.01, x1 - 0.028])
        S.kasten('lack', x, x + 0.018, y + 0.12, y + 1, (vor * i) / m, (vor * i) / m + 0.018, g, { ohne: 'o u' });
  }
  // garage gate in sections, barn gate of planks, roller gate of a hall
  function tor(S, w, L, o, d0) {
    const { t0, t1, z0, z1 } = o,
      c = L.tor,
      D = 0.12;
    if (L.art === 'scheune') {
      const m = (t0 + t1) / 2;
      for (const [a, b, s] of [
        [t0 + 0.03, m - 0.008, 1],
        [m + 0.008, t1 - 0.03, -1],
      ]) {
        S.vorn('holz', a, b, z0 + 0.05, z1 - 0.04, 0.05, c);
        const h = z1 - z0,
          Y = [z0 + 0.35, z0 + h * 0.52, z1 - 0.35];
        for (const y of Y) S.kasten('holz', a + 0.02, b - 0.02, y - 0.08, y + 0.08, 0.015, 0.05, mal(c, 0.85), { u: [w.d[0], w.d[1], 0] }); // prettier-ignore
        for (let k = 0; k < 2; k++) {
          const [p, q] = s > 0 ? [a + 0.04, b - 0.04] : [b - 0.04, a + 0.04],
            y0 = Y[k] + 0.08,
            y1 = Y[k + 1] - 0.08,
            r = 0.16 * s;
          const V = [[p, y0, 0.02], [p + r, y0, 0.02], [q, y1, 0.02], [q - r, y1, 0.02]]; // prettier-ignore
          S.q('holz', ...(s > 0 ? V : [V[1], V[0], V[3], V[2]]), mal(c, 0.85));
        }
        for (const y of [Y[0], Y[2]]) S.kasten('lack', s > 0 ? a - 0.02 : b - 0.5, s > 0 ? a + 0.5 : b + 0.02, y - 0.022, y + 0.022, 0.004, 0.02, f('#2c2c2c')); // prettier-ignore
      }
      S.vorn('holz', t0, t1, z0, z1, 0.075, mal(c, 0.12));
      return;
    }
    const F = f('#d9d8d2');
    S.rahmen('lack', t0, t1, z0, z1, 0.06, D - 0.03, D + 0.02, L.art === 'gewerbe' ? mal(c, 0.8) : F, 0.004);
    const n = max(3, Math.round((z1 - z0) / (L.art === 'gewerbe' ? 0.28 : 0.52))),
      k = (z1 - z0 - 0.06) / n;
    for (let i = 0; i < n; i++) {
      const y = z0 + i * k,
        e = y + k;
      S.vorn('lack', t0 + 0.06, t1 - 0.06, y + 0.012, e - 0.012, D, c);
      S.q('lack', [t0 + 0.06, e - 0.012, D], [t1 - 0.06, e - 0.012, D], [t1 - 0.06, e, D + 0.014], [t0 + 0.06, e, D + 0.014], mal(c, 0.6)); // prettier-ignore
      S.q('lack', [t0 + 0.06, y, D + 0.014], [t1 - 0.06, y, D + 0.014], [t1 - 0.06, y + 0.012, D], [t0 + 0.06, y + 0.012, D], mal(c, 1.05)); // prettier-ignore
      if (L.art === 'garage') {
        const m = y + k / 2;
        S.q('lack', [t0 + 0.06, m, D - 0.001], [t1 - 0.06, m, D - 0.001], [t1 - 0.06, m + 0.012, D - 0.002], [t0 + 0.06, m + 0.012, D - 0.002], mal(c, 0.78)); // prettier-ignore
      }
    }
    if (L.art === 'garage') S.kasten('lack', (t0 + t1) / 2 - 0.09, (t0 + t1) / 2 + 0.09, z0 + 0.72, z0 + 0.75, D - 0.03, D, f('#3a3c3e')); // prettier-ignore
  }

  // the same opening for a house across the street: the wall behind it stays whole, frame and panes stand three centimetres in front of it (from afar nobody can tell),
  // the shade of the lintel lies on their upper edge
  function einfach(S, L, o, vor = 0) {
    const { t0, t1, z0, z1 } = o,
      D = vor - 0.03,
      b = t1 - t0,
      c = o.farbe || L.tuer,
      blatt = (stoff, farbe) => S.vorn(stoff, t0, t1, z0, z1, D, [farbe, farbe, mal(farbe, 0.62), mal(farbe, 0.62)]);
    if (o.art === 'tor') return blatt(L.art === 'scheune' ? 'holz' : 'lack', L.tor);
    if (o.art === 'luke' || o.art === 'bretter') return blatt('holz', o.art === 'luke' ? L.tor : c);
    if (o.art === 'tuer') {
      blatt('lack', c);
      return S.vorn('glas', t0 + 0.2, t1 - 0.2, z0 + (z1 - z0) * 0.55, z1 - 0.15, D - 0.016, LAMPE);
    }
    const r = b < 0.8 ? 0.07 : 0.09,
      n = o.fluegel || (b > 1.9 ? 3 : b > 0.92 ? 2 : 1),
      yo = z1 - r - (L.rollladen && o.roll ? (z1 - z0) * o.roll : 0),
      k = (b - r) / n,
      h = 0.75 + ((t0 * 7.3 + z0 * 3.1 + (L.saat % 97) / 97) % 1) * 0.9, // (each pane mirrors a little more or less: curtains, a window ajar)
      pane = o.licht ? [-0.8, -0.56, -0.28] : [h * 0.95, h, h * 1.07];
    blatt('lack', L.rahmen);
    for (let i = 0; i < n; i++) S.vorn('glas', t0 + i * k + r, t0 + (i + 1) * k, z0 + r, yo, D - 0.016, pane);
  }

  // ---------------- a whole house ----------------
  function baue(N, o) {
    const { P, boden, z0, fein } = o,
      E = WANDPLAN.plan(o),
      L = E.look, // (on a slope its floors lie otherwise)
      z = BAULOOK.zufall(L.saat ^ 0x5bd1e995),
      tief = min(...E.W.map(w => w.gmin)) - 0.6,
      zs = L.sockel.hoehe,
      sockelAus = fein && zs > 0.1 ? 0.022 : 0,
      sockelStoff = !fein && L.sockel.stoff === 'stein' ? 'putz' : L.sockel.stoff, // (from afar one material less)
      traufe = o.traufe,
      gewaechs = L.art === 'gewaechshaus';
    // the plinth stands out: the outline a little wider, its corners mitred
    const Q = P.map((p, i) => {
      const a = E.W[(i + P.length - 1) % P.length].n,
        b = E.W[i].n,
        k = 1 + a[0] * b[0] + a[1] * b[1];
      return k < 0.3 ? p : [p[0] + ((a[0] + b[0]) / k) * sockelAus, p[1] + ((a[1] + b[1]) / k) * sockelAus];
    });
    for (const w of E.W) {
      if (w.l < 0.03) continue;
      const S = flaeche(N, w, z0),
        i = w.i,
        O = w.L,
        loch = fein ? O : []; // (a simple wall has no holes, its windows stand in front of it)
      // dirt towards the ground, a shade under the eaves
      const schmutz = (t, y) => {
          const g = y - w.boden(t, 0),
            u = w.oben(t) - y;
          return (1 - 0.2 * exp(-max(0, g) / 0.4)) * (1 - 0.24 * exp(-max(0, u) / 0.28));
        },
        ton = c => (t, y) => mal(c, schmutz(t, y));
      // where the gable changes its skin: at the eaves, but not across an opening
      let zg = Infinity;
      const GB = L.giebel;
      if (GB && w.hoch > traufe + 1.1) {
        zg = traufe;
        for (let k = 0; k < 6; k++) {
          const q = O.find(p => p.z0 - 0.14 < zg && p.z1 + 0.14 > zg);
          if (!q) break;
          zg = q.z1 + 0.2 - traufe < traufe - q.z0 + 0.2 && q.z0 < L.eg + 2 ? q.z1 + 0.2 : q.z0 - 0.2;
        }
        if (w.hoch - zg < 0.8) zg = Infinity;
      }
      const stufenZ = fein ? [zs + 0.55, zs + 0.18, traufe - 0.5] : [zs + 0.7, traufe - 0.6],
        aus = GB && zg < Infinity ? -0.04 : 0,
        fuge = [];
      // plinth
      if (zs > 0.02) {
        const a = Q[i],
          b = Q[(i + 1) % P.length],
          v = { ...w, a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]) },
          dt = (a[0] - w.a[0]) * w.d[0] + (a[1] - w.a[1]) * w.d[1],
          k = v.l / w.l;
        v.O = w.O.map(([t, y]) => [t * k, max(y, zs + 1)]);
        v.oben = () => 1e6;
        const V = flaeche(N, v, z0),
          LO = loch.map(q => ({ ...q, t0: q.t0 - dt, t1: q.t1 - dt }));
        const R = band(N, v, z0, { stoff: sockelStoff, za: tief, zb: zs, ton: (t, y) => mal(L.sockel.farbe, 1 - 0.25 * exp(-max(0, y - w.boden(t, 0)) / 0.25)), L: LO }); // prettier-ignore
        for (const r of R) laibung(N, V, sockelStoff, r, 0, TIEFE + sockelAus, mal(L.sockel.farbe, 0.85), { ohne: (r.o.z0 < tief + 0.01 ? 'u' : '') + (r.o.z1 > zs - 1e-3 ? 'o' : '') }); // prettier-ignore
        // its upper edge, sloping a little; open where a door goes through
        if (sockelAus) {
          const X = [0, w.l];
          for (const q of O) if (q.z0 < zs - 1e-3 && q.z1 > zs + 1e-3) X.push(q.t0, q.t1);
          X.sort((p, q) => p - q);
          for (let j = 0; j + 1 < X.length; j += 2) {
            const g = t => (t <= 0 ? [a[0], a[1], z0 + zs] : t >= w.l ? [b[0], b[1], z0 + zs] : S.p(t, zs, -sockelAus));
            N.viereck(sockelStoff, g(X[j]), g(X[j + 1]), S.p(X[j + 1], zs, 0), S.p(X[j], zs, 0), { farbe: mal(L.sockel.farbe, 0.95) }); // prettier-ignore
          }
        }
      }
      // the wall, the gable above it
      const alles = band(N, w, z0, { stoff: L.wand.stoff, za: zs > 0.02 ? zs : tief, zb: min(zg, 1e5), ton: ton(L.wand.farbe), L: loch, stufen: stufenZ }); // prettier-ignore
      for (const r of alles) fuge.push([r, L.wand.stoff, L.wand.farbe, 0]);
      if (zg < Infinity) {
        const G = band(N, w, z0, { stoff: GB.stoff, za: zg, zb: 1e5, d: aus, ton: ton(GB.farbe), L: loch });
        for (const r of G) fuge.push([r, GB.stoff, GB.farbe, aus]);
        // the drip edge under the skin
        const X = w.spanne(zg);
        if (X) S.q('lack', [X[0], zg, 0], [X[1], zg, 0], [X[1], zg, aus], [X[0], zg, aus], mal(GB.farbe, 0.5));
      }
      const holzwand = s => s === 'holz' || s === 'blech' || s === 'schiefer';
      for (const [r, s, c, d] of fein ? fuge : []) {
        const q = r.o,
          D = q.art === 'tor' ? 0.12 : TIEFE;
        laibung(N, S, holzwand(s) ? 'lack' : s, r, d, D, holzwand(s) ? L.eck || L.rahmen : s === 'klinker' ? c : mal(c, 0.97), { ohne: (r.za > q.z0 + 1e-3 ? 'u' : '') + (r.zb < q.z1 - 1e-3 ? 'o' : '') }); // prettier-ignore
      }
      if (gewaechs) {
        // a frame of white bars round the glass
        const n = max(1, Math.round(w.l / 0.75));
        for (let k = 0; k <= n; k++) {
          const t = min(w.l - 0.04, (w.l * k) / n);
          S.kasten('lack', t, t + 0.04, zs, min(w.oben(t), w.oben(t + 0.04)), -0.015, 0, L.rahmen, { ohne: 'u o' });
        }
        continue;
      }
      if (L.fachwerk) (fein ? fachwerk : fachwerkFern)(S, w, L, zs);
      // what stands in the openings and beside them
      for (const q of O) {
        const vor = q.z0 > zg ? aus : 0;
        if (!fein) einfach(S, L, q, vor);
        else if (q.art === 'tor') tor(S, w, L, q, vor);
        else if (q.art === 'tuer' || q.art === 'bretter') tuerFein(N, S, w, L, q, z);
        else if (q.art === 'luke') {
          S.vorn('holz', q.t0, q.t1, q.z0, q.z1, 0.05, L.tor);
          S.rahmen('holz', q.t0, q.t1, q.z0, q.z1, 0.09, 0.02, 0.05, mal(L.tor, 0.85));
        } else fensterFein(N, S, w, L, null, q, z, vor);
        if (q.balkon) balkon(S, w, L, q, fein);
        else if (fein && (q.art === 'tuer' || q.art === 'terrasse' || q.art === 'bretter')) stufen(N, S, w, L, q);
        if (q.art === 'fenster' && q.laden) {
          const lb = q.laden;
          laden(S, q.t0 - lb - 0.01, q.t0 - 0.01, q.z0, q.z1, L.laeden, fein);
          laden(S, q.t1 + 0.01, q.t1 + lb + 0.01, q.z0, q.z1, L.laeden, fein);
        }
        if (fein && L.faschen && L.wand.stoff === 'putz' && !q.laden && vor === 0 && (q.art === 'fenster' || q.art === 'tuer' || q.art === 'terrasse')) fasche(S, w, q, L.faschen); // prettier-ignore
      }
      // boards over the corners of a wooden wall
      if (fein && L.eck && L.wand.stoff === 'holz') {
        const vor = E.W[(i + P.length - 1) % P.length],
          nach = E.W[(i + 1) % P.length],
          k = (a, b) => a.d[0] * b.d[1] - a.d[1] * b.d[0] > 0.3,
          b = 0.1;
        if (k(vor, w)) S.kasten('holz', -0.022, b, zs, w.oben(0, 1) - 0.01, -0.022, 0, L.eck, { ohne: 'l o' });
        if (k(w, nach)) S.kasten('holz', w.l - b, w.l + 0.022, zs, w.oben(w.l, -1) - 0.01, -0.022, 0, L.eck, { ohne: 'r o' }); // prettier-ignore
      }
    }
    return E;
  }
  function absaetze(N, D, { look: L, z0, fein }) {
    const z = BAULOOK.zufall(L.saat ^ 0x2c1b3c6d),
      { stoff, farbe } = L.wand,
      latten = ['holz', 'blech', 'schiefer'].includes(stoff);
    for (const w of WANDPLAN.absaetze(D, L, z0)) {
      w.kante.fenster = true;
      const S = flaeche(N, w, z0),
        R = band(N, w, z0, { stoff, za: w.unten - 0.25, zb: 1e5, ton: () => farbe, L: fein ? w.L : [] });
      for (const r of R) laibung(N, S, latten ? 'lack' : stoff, r, 0, TIEFE, latten ? L.eck || L.rahmen : stoff === 'klinker' ? farbe : mal(farbe, 0.97)); // prettier-ignore
      for (const q of w.L) {
        if (!fein) einfach(S, L, q, 0);
        else {
          fensterFein(N, S, w, L, null, q, z, 0);
          if (L.faschen && stoff === 'putz') fasche(S, w, q, L.faschen);
        }
      }
    }
  }
  return { baue, absaetze, plan: WANDPLAN.plan, band, laibung, flaeche, STOFFE };
})();
