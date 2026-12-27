// ===================== planer: an invented land round an invented garden (FERNEMUSTER, pure) =====================
// The examples lie nowhere: what surrounds them is made up here, in the shape ferne_daten.js gives a real place, and always the same for the same garden. Flat land with pines
// and lakes, hills with woods on top and a brook in the valley, moraines with a little of both – as the state in the packet has it. docs/planer/ferne.md
//   FERNEMUSTER.mach(paket) → LAND (ferne_daten.js) and: je(x, y) → class of a place, strassen: its roads alone      quellen: [], nothing of it exists
// The land is one endless pattern; the garden is laid where the pattern has the slope of its own ground, so no step shows. The road of the packet goes on through a village
// of its own (houses on plots along its streets, a church) to the next ones.
import { GRUND } from '../grund_schema.js';
import { FERNEREIN } from './ferne_rein.js';
import { FERNEDATEN } from './ferne_daten.js';
export const FERNEMUSTER = (() => {
  const { K, wuerfel, rausch, zu } = FERNEREIN,
    { floor, hypot, max, min, abs, PI, round, cos, sin } = Math,
    FLACH = {
      wellen: [[5200, 15], [1700, 8], [560, 2.2]], // [m from hill to hill, how high]
      see: 0.64, spiegel: -5, wald: 0.53, hoch: 0, nadel: 0.85, dorf: 2700, allee: true,
    }, // prettier-ignore
    HUEGEL = { wellen: [[6400, 170], [2300, 95], [820, 20], [270, 3]], see: 9, spiegel: 0, wald: 0.6, hoch: 0.42, nadel: 0.35, dorf: 2300 }, // prettier-ignore
    MORAENE = { wellen: [[7200, 60], [2000, 36], [640, 9], [240, 2]], see: 0.7, spiegel: -12, wald: 0.56, hoch: 0.15, nadel: 0.6, dorf: 2100 }, // prettier-ignore
    FORM = { BB: FLACH, BE: FLACH, MV: FLACH, NI: FLACH, SH: FLACH, ST: FLACH, HB: FLACH, HH: FLACH, BY: MORAENE };

  function mach(P) {
    const F = FORM[P.ort.bundesland] || HUEGEL,
      S = floor(wuerfel(round(P.ort.lat * 1e4), round(P.ort.lon * 1e4), 3) * 1e6),
      z = (a, b = 0) => wuerfel(S + a, b, 17),
      DREH = F.wellen.map((_, k) => [cos(0.6 + k * 1.1), sin(0.6 + k * 1.1)]);
    // the pattern: m above its middle
    const see = (u, v) => 0.7 * rausch(u / 2300 + 31, v / 2300) + 0.3 * rausch(u / 760, v / 760 + 11);
    const welt = (u, v) => {
      let h = 0;
      F.wellen.forEach(([l, a], k) => {
        const [c, s] = DREH[k];
        h += a * (rausch((u * c + v * s) / l + 17.3 * k, (v * c - u * s) / l + 9.1 * k) - 0.5);
      });
      if (F.see > 1) return h;
      const w = zu(F.see - 0.16, F.see, see(u, v));
      return h * (1 - w) + F.spiegel * w;
    };
    // where in it the garden lies
    const h0 = GRUND.hoehe(P),
      g = [(h0(100, 0) - h0(-100, 0)) / 200, (h0(0, 100) - h0(0, -100)) / 200].map(q => q || 0);
    let O = [0, 0],
      best = Infinity;
    for (let k = 0; k < 2500; k++) {
      const u = z(k, 1) * 3e5,
        v = z(k, 2) * 3e5,
        d = hypot(
          (welt(u + 160, v) - welt(u - 160, v)) / 320 - g[0],
          (welt(u, v + 160) - welt(u, v - 160)) / 320 - g[1]
        );
      if (d >= best || (F.see < 1 && see(u, v) > F.see - 0.09)) continue;
      best = d;
      O = [u, v];
    }
    const [ou, ov] = O,
      H = (x, y) => welt(x + ou, y + ov),
      nass = (x, y) => F.see < 1 && see(x + ou, y + ov) > F.see,
      feld = (halb, schritt) => {
        const n = (2 * halb) / schritt + 1,
          o = H(0, 0),
          Z = new Int16Array(n * n);
        for (let j = 0, i = 0; j < n; j++)
          for (let q = 0; q < n; q++) Z[i++] = round((H(q * schritt - halb, j * schritt - halb) - o) * 10);
        return { x0: -halb, y0: -halb, schritt, nx: n, ny: n, z: Z };
      };

    // ---------- the road, the villages ----------
    const W = ((P.umgebung && P.umgebung.wege) || [])
        .concat((P.bestand || []).filter(d => d.typ === 'weg'))
        .filter(w => w.linie && w.linie.length > 1),
      weit = w => max(...[w.linie[0], w.linie[w.linie.length - 1]].map(p => max(abs(p[0]), abs(p[1])))),
      weg = W.filter(w => /asphalt|beton|pflaster/.test(w.belag || '')).sort((a, b) => weit(b) - weit(a))[0] || { linie: [[-130, 40], [130, 40]], breite: 5 }, // prettier-ignore
      RB = weg.breite || 5,
      enden = [[weg.linie[0], weg.linie[1]], [weg.linie[weg.linie.length - 1], weg.linie[weg.linie.length - 2]]].map(([e, v]) => { const l = hypot(e[0] - v[0], e[1] - v[1]); return { e, d: [(e[0] - v[0]) / l, (e[1] - v[1]) / l] }; }), // prettier-ignore
      heim = enden[z(5) < 0.5 ? 0 : 1],
      fort = enden[heim === enden[0] ? 1 : 0],
      C0 = [heim.e[0] + heim.d[0] * 215, heim.e[1] + heim.d[1] * 215],
      DOERFER = [{ x: C0[0], y: C0[1], r: 235 }];
    for (let j = -6; j <= 6; j++)
      for (let i = -6; i <= 6; i++) {
        if (z(i * 40 + j, 6) > 0.8) continue;
        // in the hills down in the valley
        let q = null;
        for (let k = 0; k < 7; k++) {
          const x = (i + 0.15 + 0.7 * z(i * 40 + j, 10 + k)) * F.dorf,
            y = (j + 0.15 + 0.7 * z(i * 40 + j, 20 + k)) * F.dorf;
          if (
            hypot(x, y) < 1250 ||
            hypot(x - C0[0], y - C0[1]) < 1100 ||
            nass(x, y) ||
            nass(x + 200, y) ||
            nass(x - 200, y) ||
            nass(x, y + 200) ||
            nass(x, y - 200)
          )
            continue;
          const h = H(x, y);
          if (!q || h < q.h) q = { x, y, h };
        }
        if (q && DOERFER.every(d => hypot(d.x - q.x, d.y - q.y) > 1000))
          DOERFER.push({ ...q, r: z(i * 40 + j, 7) > 0.93 ? 620 : 130 + 210 * z(i * 40 + j, 8) });
      }
    // a road from a (leaving it in direction da) to b
    const STRASSEN = [];
    function strasse(a, da, b, breite) {
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        ta = da ? [da[0] * l, da[1] * l] : [b[0] - a[0], b[1] - a[1]],
        w = 0.35 * l * (z(round(a[0] + b[1]), 9) - 0.5),
        tb = [b[0] - a[0] - (w * (b[1] - a[1])) / l, b[1] - a[1] + (w * (b[0] - a[0])) / l],
        n = max(4, Math.ceil(l / 28)),
        L = Array.from({ length: n + 1 }, (_, i) => {
          const t = i / n,
            s = t * t,
            c = s * t;
          return [0, 1].map(
            k => a[k] * (2 * c - 3 * s + 1) + ta[k] * (c - 2 * s + t) + b[k] * (3 * s - 2 * c) + tb[k] * (c - s)
          );
        });
      STRASSEN.push({ L, breite });
      return L;
    }
    const naechstes = (p, d) =>
      DOERFER.slice(1)
        .filter(q => (q.x - p[0]) * d[0] + (q.y - p[1]) * d[1] > 0.45 * hypot(q.x - p[0], q.y - p[1]))
        .sort((a, b) => hypot(a.x - p[0], a.y - p[1]) - hypot(b.x - p[0], b.y - p[1]))[0];
    const HAUPT = strasse(heim.e, heim.d, C0, RB),
      [A, B] = [naechstes(C0, heim.d), naechstes(fort.e, fort.d)];
    const RAUS = A ? strasse(C0, heim.d, [A.x, A.y], RB) : [];
    const HIN = B
      ? strasse(fort.e, fort.d, [B.x, B.y], RB)
      : strasse(fort.e, fort.d, [fort.e[0] + fort.d[0] * 3000, fort.e[1] + fort.d[1] * 3000], RB);
    const PAARE = new Set();
    DOERFER.slice(1).forEach((d, i) => {
      const N = DOERFER.slice(1).map((q, k) => [hypot(q.x - d.x, q.y - d.y), k]).sort((a, b) => a[0] - b[0]); // prettier-ignore
      for (const [, k] of N.slice(1, 3)) {
        const p = [min(i, k), max(i, k)].join();
        if (PAARE.has(p)) continue;
        PAARE.add(p);
        const q = DOERFER[k + 1],
          m = [(d.x + q.x) / 2, (d.y + q.y) / 2];
        if (hypot(...m) > 700) strasse([d.x, d.y], null, [q.x, q.y], 6);
      }
    });

    // ---------- the village by the garden ----------
    const nahe = ([x, y]) => max(abs(x), abs(y)) < 138,
      GASSEN = [];
    const zuege = [HAUPT, RAUS.filter(p => hypot(p[0] - C0[0], p[1] - C0[1]) < 290)];
    zuege.forEach((L, k) => {
      let s = k ? 40 : 62;
      for (let i = 1; i < L.length; i++) {
        const l = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]),
          u = [(L[i][0] - L[i - 1][0]) / l, (L[i][1] - L[i - 1][1]) / l];
        for (; s < l; s += 78 + 30 * z(i, 31)) {
          const p = [L[i - 1][0] + u[0] * s, L[i - 1][1] + u[1] * s];
          for (const q of [1, -1]) {
            if (z(i * 7 + q, 32 + k) > 0.86) continue;
            const w = 0.35 * (z(i + q, 33) - 0.5),
              d = [-u[1] * q * cos(w) - u[0] * sin(w), u[0] * q * cos(w) - u[1] * sin(w)],
              lang = 90 + 110 * z(i * 3 + q, 34 + k),
              bug = 0.5 * (z(i * 5 + q, 35) - 0.5),
              G = [p];
            for (let t = 15; t <= lang; t += 15) {
              const b = (bug * t) / lang,
                e = G[G.length - 1],
                n = [e[0] + 15 * (d[0] * cos(b) - d[1] * sin(b)), e[1] + 15 * (d[1] * cos(b) + d[0] * sin(b))];
              if (nahe(n) || nass(...n)) break;
              G.push(n);
            }
            if (G.length > 3) GASSEN.push(G);
          }
        }
        s -= l;
      }
    });
    GASSEN.forEach(L => STRASSEN.push({ L, breite: 4.5, gasse: true }));
    const zur = (x, y, L) => {
      let d = Infinity;
      for (let i = 1; i < L.length; i++) {
        const [a, b] = [L[i - 1], L[i]],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        d = min(d, hypot(x - a[0] - t * dx, y - a[1] - t * dy));
      }
      return d;
    };
    const HIER = STRASSEN.filter(s => s.L.some(p => hypot(p[0] - C0[0], p[1] - C0[1]) < 420 || hypot(...p) < 420)).map(s => ({ ...s, L: s.L.filter(p => hypot(p[0], p[1]) < 1300) })), // prettier-ignore
      HAEUSER = [];
    const recht = (x, y, u, b, l) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + (u[0] * p * l - u[1] * q * b) / 2, y + (u[1] * p * l + u[0] * q * b) / 2]); // prettier-ignore
    function haus(x, y, u, b, l, hoch, was) {
      const Q = recht(x, y, u, b, l),
        r = hypot(b, l) / 2;
      if ([...Q, [x, y]].some(p => nahe([p[0] * 1.04, p[1] * 1.04]) || nass(...p))) return false;
      if (HIER.some(s => [...Q, [x, y]].some(p => zur(...p, s.L) < s.breite / 2 + 1.8))) return false;
      if (HAEUSER.some(h => hypot(h.x - x, h.y - y) < 0.86 * (h.r + r))) return false;
      HAEUSER.push({ x, y, r, id: K.dach, v: floor(wuerfel(round(x), round(y), 5) * 7.99), R: [Q], hoch, was });
      return true;
    }
    // the church first, by the main street
    const KIRCHE = [44, -44, 60, -60].map(q => { const e = HAUPT[HAUPT.length - 1], v = HAUPT[HAUPT.length - 3], l = hypot(e[0] - v[0], e[1] - v[1]); return [e[0] - ((e[1] - v[1]) / l) * q, e[1] + ((e[0] - v[0]) / l) * q]; }).find(p => haus(...p, [1, 0], 11, 25, 0, 'Kirche')); // prettier-ignore
    for (const [k, L] of [...zuege, ...GASSEN, HIN.filter(p => hypot(...p) < 330)].entries()) {
      let s = 14;
      for (let i = 1; i < L.length; i++) {
        const l = hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]),
          u = [(L[i][0] - L[i - 1][0]) / l, (L[i][1] - L[i - 1][1]) / l];
        for (; s < l; s += 21 + 6 * z(i, 41 + k)) {
          const p = [L[i - 1][0] + u[0] * s, L[i - 1][1] + u[1] * s];
          for (const q of [1, -1]) {
            const a = z(i * 11 + q + round(s), 42 + k),
              c = z(i * 13 + q + round(s), 43 + k);
            if (a > 0.9) continue; // (an empty plot)
            const n = [-u[1] * q, u[0] * q],
              breit = 8.4 + 2.4 * c,
              tief = 10 + 3.4 * a,
              t = 7.6 + 4.5 * c + (a < 0.45 ? breit : tief) / 2,
              m = [p[0] + n[0] * t, p[1] + n[1] * t];
            // the ridge along the street or towards it
            if (!haus(...m, a < 0.45 ? u : n, breit, tief, a > 0.75 ? 6 : 9, 'Wohngebäude')) continue;
            if (c < 0.42) haus(m[0] + n[0] * 3 + u[0] * 10.4, m[1] + n[1] * 3 + u[1] * 10.4, n, 3.6, 6.4, 3, 'Garage');
            else if (k < 2 && c > 0.62) haus(m[0] + n[0] * 22, m[1] + n[1] * 22, u, 9.5, 17, 9, 'Scheune');
            else if (c > 0.8)
              haus(m[0] + n[0] * 17 + u[0] * 5, m[1] + n[1] * 17 + u[1] * 5, u, 2.8, 4, 3, 'Gartenhaus');
          }
        }
        s -= l;
      }
    }

    // ---------- water ----------
    const DINGE = [];
    if (F.see > 1) {
      // brooks run down the slope; where they come to rest there is a pond
      const quelle = [
        [-g[0], -g[1]],
        ...Array.from({ length: 5 }, (_, i) => [cos(1.2 * i + 6 * z(50)), sin(1.2 * i + 6 * z(50))]),
      ];
      quelle.forEach((d, i) => {
        const l = hypot(...d) || 1,
          r = i ? 1100 + 900 * i : 300;
        let p = [(d[0] / l) * r, (d[1] / l) * r],
          v = [d[0] / l, d[1] / l];
        const L = [p];
        for (let s = 0; s < 260; s++) {
          const gx = H(p[0] + 30, p[1]) - H(p[0] - 30, p[1]),
            gy = H(p[0], p[1] + 30) - H(p[0], p[1] - 30),
            k = hypot(gx, gy) || 1;
          v = [0.55 * v[0] - (0.45 * gx) / k, 0.55 * v[1] - (0.45 * gy) / k];
          if (hypot(...v) < 0.3) break;
          p = [p[0] + 24 * v[0], p[1] + 24 * v[1]];
          if (hypot(...p) < 220 || HAEUSER.some(h => hypot(h.x - p[0], h.y - p[1]) < h.r + 12)) break;
          L.push(p);
        }
        if (L.length < 8) return;
        const [x, y] = L[L.length - 1];
        DINGE.push({ id: K.gehoelz, breite: 13, R: [L] }, { id: K.wasser, breite: 3, R: [L] });
        if (HAEUSER.every(h => hypot(h.x - x, h.y - y) > 110) && hypot(x, y) > 300)
          DINGE.push({ id: K.wasser, R: [Array.from({ length: 22 }, (_, q) => { const a = (q * PI) / 11, w = 62 + 34 * rausch(q * 0.9, i * 7); return [x + w * cos(a), y + 0.7 * w * sin(a)]; })] }); // prettier-ignore
      });
    }

    // ---------- what covers the land ----------
    const GR = F.dorf,
      RUND = new Map();
    DOERFER.forEach(d => {
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const k = (floor(d.x / GR) + a) * 1000 + floor(d.y / GR) + b;
          RUND.has(k) ? RUND.get(k).push(d) : RUND.set(k, [d]);
        }
    });
    const spanne = F.wellen.reduce((s, w) => s + w[1], 0);
    function je(x, y) {
      const r = max(abs(x), abs(y));
      if (r < 124) return K.gruen;
      if (r < 128 + 90 * rausch(x / 80 + 9, y / 80 + 4)) return K.wiese; // (no straight line where the near ground ends)
      let ort = 9;
      for (const d of RUND.get(floor(x / GR) * 1000 + floor(y / GR)) || [])
        ort = min(ort, hypot(d.x - x, d.y - y) / (d.r * (0.8 + 0.45 * rausch(x / 85 + 60, y / 85))));
      if (ort < 1) return r < 3000 ? K.garten : K.siedlung;
      const u = x + ou,
        v = y + ov;
      if (F.see < 1) {
        const s = see(u, v);
        if (s > F.see) return K.wasser;
        if (s > F.see - 0.012) return K.moor;
      }
      if (ort < 1.22 && rausch(x / 130, y / 130 + 70) > 0.52) return K.obst;
      const h = welt(u, v) / spanne + 0.5, // 0 … 1
        w =
          0.62 * rausch(u / 940 + 5, v / 940) +
          0.28 * rausch(u / 290, v / 290 + 3) +
          0.1 * rausch(u / 70, v / 70) +
          F.hoch * (h - 0.5) -
          0.3 * (1 - zu(150, 420, r)) -
          0.3 * (1 - zu(1.1, 1.9, ort));
      if (w > F.wald) {
        const n = rausch(u / 420 + 77, v / 420);
        return n < F.nadel ? (n < F.nadel - 0.22 ? K.nadelwald : K.mischwald) : K.laubwald;
      }
      if (w < F.wald - 0.08 && rausch(u / 46, v / 46 + 40) + 0.22 * rausch(u / 210, v / 210) > 1.06) return K.gehoelz;
      return h < 0.36 && F.hoch > 0.3 ? K.wiese : K.acker;
    }

    // ---------- in the shape of a real place ----------
    const nahr = 3100,
      teile = L => {
        // the pieces of a line within the nearest three kilometres
        const T = [[]];
        for (const p of L)
          max(abs(p[0]), abs(p[1])) < nahr ? T[T.length - 1].push(p) : T[T.length - 1].length && T.push([]);
        return T.filter(t => t.length > 1);
      },
      wege = STRASSEN.map(s => ({
        id: K.strasse,
        breite: s.breite,
        R: [s.L.filter(p => max(abs(p[0]), abs(p[1])) < 16300)],
      })).filter(s => s.R[0].length > 1),
      kurz = L =>
        L.flatMap(s =>
          s.breite
            ? teile(s.R[0]).map(t => ({ ...s, R: [t] }))
            : s.R[0].every(p => max(abs(p[0]), abs(p[1])) < nahr)
              ? [s]
              : []
        ),
      // the other villages: roofs to be painted only
      fremd = DOERFER.slice(1)
        .filter(d => max(abs(d.x), abs(d.y)) < 2700)
        .flatMap((d, i) =>
          Array.from({ length: floor((d.r * d.r) / 420) }, (_, k) => {
            const a = 2 * PI * z(k, 60 + i),
              r = d.r * 0.9 * Math.sqrt(z(k, 80 + i)),
              w = 3 * rausch(d.x + k / 40, i);
            return {
              id: K.dach,
              v: floor(z(k, 90 + i) * 7.99),
              R: [recht(d.x + r * cos(a), d.y + r * sin(a), [cos(w), sin(w)], 9, 13)],
            };
          })
        ),
      reihen = [];
    if (F.allee)
      for (const L of [HIN, RAUS])
        for (const q of [1, -1]) {
          const S = L.map((p, i) => {
            const a = L[max(0, i - 1)],
              b = L[min(L.length - 1, i + 1)],
              l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [p[0] - ((b[1] - a[1]) / l) * q * (RB / 2 + 2.6), p[1] + ((b[0] - a[0]) / l) * q * (RB / 2 + 2.6)];
          }).filter(p => hypot(...p) < 900 && !HAEUSER.some(h => hypot(h.x - p[0], h.y - p[1]) < 60)); // prettier-ignore
          if (S.length > 1) reihen.push({ art: 'laub', P: S });
        }
    const hof = KIRCHE && { id: K.gruen, R: [Array.from({ length: 14 }, (_, q) => [KIRCHE[0] + 27 * cos((q * PI) / 7), KIRCHE[1] + 21 * sin((q * PI) / 7)])] }; // prettier-ignore
    return {
      v: FERNEDATEN.V,
      ort: { lat: P.ort.lat, lon: P.ort.lon },
      hoehen: [feld(2400, 12), feld(15600, 60)],
      grob: FERNEDATEN.packe([...wege, ...DINGE], 0.5),
      fein: null,
      nah: FERNEDATEN.packe([...kurz([...wege, ...DINGE]), ...fremd.map(f => ({ ...f, was: 'fremd' })), ...(hof ? [hof] : []), ...HAEUSER.map(({ id, v, R, hoch, was }) => ({ id, v, R, hoch, was }))], 0.1), // prettier-ignore
      strassen: FERNEDATEN.packe(kurz(wege), 0.1),
      reihen,
      kiste: null,
      wiesen: 0.3,
      quellen: [],
      ganz: true,
      je,
    };
  }
  return { mach };
})();
