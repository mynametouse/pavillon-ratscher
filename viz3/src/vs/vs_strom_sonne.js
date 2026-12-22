// ===================== natur-strom 3: what a module really harvests at a place, and the best places (VSSONNE, pure) =====================
// Falko, 22.12.2026: „optimale Stellen für Solarmodule finden“. Three things decide: how the face stands to the sun, what throws shade on it,
// and the weather. The sun is the page's own (gplan/gplan_sun.js), what throws shade comes from gplan/gp_sonnenkarte.js (GPSONNE.hindernisse:
// houses, planned things, crowns with and without leaves), the weather is a typical month.
//   G: global radiation on level ground, kWh/m² and day, by month. Worked back from the monthly yields of 1 kWp at 30° to the south for the
//   middle of Germany (PVGIS-SARAH3 2005–2023, as printed at gruenes.haus/photovoltaik-pv-ertrag); long-term means, a real year differs by ±10 %.
//   Diffuse share by Erbs' monthly relation; beam on the tilted face hour by hour with the shade; the sky's light by the share of sky one sees
//   there; a fifth of the ground's light comes back up (snow: ignored).
//   PR: what is left after heat, reflection, cables, inverter (PVGIS: 14 % losses, plus heat and reflection by month).
// Coordinates of the world: x east, y north, z up; az: the heading the face looks to (GPSUN.wahr(az) for words).
import { GPSUN } from '../gplan/gplan_sun.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
export const VSSONNE = (() => {
  const D2R = Math.PI / 180,
    { sin, cos, max, min } = Math,
    TAGE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    MITTE = [17, 16, 16, 15, 15, 11, 17, 16, 15, 15, 14, 10], // the day of each month whose sun is the month's mean (Klein)
    G = [0.82, 1.52, 2.73, 4.23, 4.94, 5.51, 5.23, 4.48, 3.38, 1.99, 1.03, 0.69],
    PR = [0.87, 0.87, 0.85, 0.83, 0.81, 0.79, 0.785, 0.79, 0.81, 0.84, 0.86, 0.87],
    ALB = 0.2,
    J = 2026;
  const tagDes = m => ({ y: J, m, d: MITTE[m - 1] });
  // ---- the sun hour by hour on the middle day of a month (hours of the clock, half past each) ----
  let LAUF = {},
    lNord = null;
  function lauf(m) {
    if (lNord !== GPSUN.nord) {
      LAUF = {};
      lNord = GPSUN.nord;
    }
    if (LAUF[m]) return LAUF[m];
    const t = tagDes(m),
      L = [];
    let ho = 0;
    for (let h = 0; h < 24; h++) {
      const s = GPSUN.sun(t.y, t.m, t.d, h + 0.5);
      if (s.el > 0) L.push({ h, az: s.az, el: s.el, sz: sin(s.el * D2R) });
      ho += max(0, sin(s.el * D2R));
    }
    // sum of the sun over the edge of the air, kWh/m² and day
    const n = Math.round((Date.UTC(t.y, t.m - 1, t.d) - Date.UTC(t.y, 0, 0)) / 864e5),
      H0 = 1.361 * (1 + 0.033 * cos((2 * Math.PI * n) / 365)) * ho;
    const kt = G[m - 1] / H0,
      kd = max(0.25, min(0.95, 1.317 - 3.023 * kt + 3.372 * kt * kt - 1.76 * kt * kt * kt)); // diffuse share of the month (Erbs, winter half year)
    // an hour's share of the day: Collares-Pereira/Rabl leans to noon, sin(el)^1.15 is that within 2 %
    const S = L.reduce((q, e) => q + Math.pow(e.sz, 1.15), 0),
      SD = L.reduce((q, e) => q + e.sz, 0);
    for (const e of L) {
      e.diff = (G[m - 1] * kd * e.sz) / SD;
      e.dir = max(0, (G[m - 1] * Math.pow(e.sz, 1.15)) / S - e.diff);
    }
    return (LAUF[m] = L);
  }
  // cosine between a face (tilt from level, heading) and a direction
  const winkel = (neig, az, saz, sel) =>
    cos(neig * D2R) * sin(sel * D2R) + sin(neig * D2R) * cos(sel * D2R) * cos((saz - az) * D2R);
  // ---------------------------------------------------------------- shade at a point in the air ----------------------------------------------------------------
  // directions asked again and again (the sun's 150 hours of a year, 40 pieces of sky): each obstacle's shadow on the level of the point is made
  // once per direction and height (10 cm steps) and kept – then a point is only looked up in polygons
  const HIMMEL = (() => {
    const L = [];
    for (const [el, n] of [
      [8, 12],
      [24, 12],
      [42, 9],
      [62, 6],
      [82, 1],
    ])
      for (let i = 0; i < n; i++) L.push({ az: (i / n) * 360, el, g: cos(el * D2R) / n });
    return L;
  })();
  function schatten(HS) {
    const K = new Map();
    // HS: month (1–12) → obstacles, or one list for all
    const von = m => (Array.isArray(HS) ? HS : HS[m]);
    function polys(m, az, el, z) {
      const zr = Math.round(z * 5) / 5,
        k = m + ':' + Math.round(az * 10) + ':' + Math.round(el * 10) + ':' + zr;
      let L = K.get(k);
      if (L) return L;
      L = [];
      von(m).forEach((q, i) => {
        for (const s of GPSONNE.schatten(q, az, el, zr)) {
          let x0 = Infinity,
            x1 = -Infinity,
            y0 = Infinity,
            y1 = -Infinity;
          for (const p of s.poly) {
            x0 = min(x0, p[0]);
            x1 = max(x1, p[0]);
            y0 = min(y0, p[1]);
            y1 = max(y1, p[1]);
          }
          L.push({ poly: s.poly, k: s.k, x0, x1, y0, y1, q, i });
        }
      });
      K.set(k, L);
      return L;
    }
    // the share of the light from there that arrives (ohne: names of what does not count – the house the module lies on)
    return function licht(m, x, y, z, az, el, ohne) {
      if (el <= 0.6) return el > 0 ? 0.3 : 0;
      let l = 1;
      const seen = new Map();
      for (const p of polys(m, az, el, z)) {
        if (x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1) continue;
        if (ohne && ohne.includes(p.q.name)) continue;
        if (!GPSUN.inConvex(p.poly, x, y)) continue;
        // (crown and trunk of one tree: the darker of the two)
        seen.set(p.i, min(seen.has(p.i) ? seen.get(p.i) : 1, p.k));
      }
      for (const k of seen.values()) l *= k;
      return l;
    };
  }
  // ---------------------------------------------------------------- the harvest of a face ----------------------------------------------------------------
  // F: { neig, az, p: [[x, y, z] …] points on it (one row of modules: their middles), ohne }; L: schatten(…) or null (nothing throws shade)
  // → { monat: [12] kWh per kWp and month, tag: [12] kWh per kWp and day, stunde: [12][24] kWh per kWp in an hour, jahr, dez, frei: share of what
  // a clear place would give }
  function ernte(F, L = null) {
    const monat = [],
      tag = [],
      stunde = [];
    let ohneS = 0;
    const P = F.p && F.p.length ? F.p : [[0, 0, 1]],
      blick = (1 + cos(F.neig * D2R)) / 2,
      boden = ((1 - cos(F.neig * D2R)) / 2) * ALB;
    // how much of the sky it sees, weighted with the angle (leaves of June and of December)
    const himmel = m => {
      let s = 0,
        g = 0;
      for (const d of HIMMEL) {
        const c = winkel(F.neig, F.az, d.az, d.el);
        if (c <= 0) continue;
        const w = c * d.g;
        g += w;
        if (!L) s += w;
        else {
          let l = 0;
          for (const p of P) l += L(m, p[0], p[1], p[2], d.az, d.el, F.ohne);
          s += (w * l) / P.length;
        }
      }
      return g ? s / g : 1;
    };
    const HI = [];
    for (let m = 1; m <= 12; m++) {
      const S = new Array(24).fill(0),
        hi = L ? (HI[m] = himmel(m)) : 1;
      let sum = 0;
      for (const e of lauf(m)) {
        const c = winkel(F.neig, F.az, e.az, e.el),
          rb = c > 0 ? min(c / max(e.sz, 0.06), 8) : 0,
          klar = e.dir * rb,
          diff = e.diff * blick + (e.dir + e.diff) * boden;
        let l = 1;
        if (L && klar > 0) {
          // a row works as well as its weakest module lets it (half cells and bypass diodes save about half of that)
          let su = 0,
            mi = 1;
          for (const p of P) {
            const q = L(m, p[0], p[1], p[2], e.az, e.el, F.ohne);
            su += q;
            mi = min(mi, q);
          }
          l = (su / P.length + mi) / 2;
        }
        const w = (klar * l + diff * hi) * PR[m - 1];
        S[e.h] += w;
        sum += w;
        ohneS += (klar + diff) * PR[m - 1] * TAGE[m - 1];
      }
      stunde.push(S);
      tag.push(sum);
      monat.push(sum * TAGE[m - 1]);
    }
    const jahr = monat.reduce((a, b) => a + b, 0);
    return { monat, tag, stunde, jahr, dez: monat[11], frei: ohneS ? jahr / ohneS : 1 };
  }
  // ---------------------------------------------------------------- places ----------------------------------------------------------------
  // a face where modules can go: { id, name, art: 'dach' | 'wand' | 'boden', o: [x, y, z] its lower left corner seen from outside, az: where it
  // looks to, neig, b: width along the eaves m, h: up the slope m, ohne } → the points of the modules in it
  const achsen = F => {
    // u: along the lower edge (to the right for one who stands before it), v: up the slope, n: outwards
    const a = F.az * D2R,
      nx = sin(a),
      ny = cos(a),
      t = F.neig * D2R;
    return { u: [-ny, nx, 0], v: [-nx * cos(t), -ny * cos(t), sin(t)], n: [nx * sin(t), ny * sin(t), cos(t)] };
  };
  const punkt = (F, s, t, ab = 0) => {
    const A = achsen(F);
    return [0, 1, 2].map(i => F.o[i] + A.u[i] * s + A.v[i] * t + A.n[i] * ab);
  };
  // how zahl modules of the size mass lie in a face: upright or across, rows and columns, 2 cm between them, rand to the edge → the ways
  function legen(F, mass, zahl, rand = 0.2) {
    const L = [];
    for (const quer of [false, true]) {
      const mb = (quer ? mass[1] : mass[0]) + 0.02,
        mh = (quer ? mass[0] : mass[1]) + 0.02,
        nx = Math.floor((F.b - 2 * rand + 0.02) / mb),
        ny = Math.floor((F.h - 2 * rand + 0.02) / mh);
      for (let r = 1; r <= ny; r++) {
        if (zahl % r) continue;
        const c = zahl / r;
        if (c <= nx) L.push({ quer, sp: c, re: r, b: c * mb - 0.02, h: r * mh - 0.02, mb, mh });
      }
    }
    return L;
  }
  // the best places for zahl modules: FL faces, L shade → [{ F, lage, s, t (its lower left corner in the face), pts, E (ernte), wert }], the best of
  // every face first; nach: 'jahr' | 'winter' (November to February count, the months that decide in a garden without a grid)
  const winterWert = E => E.monat[10] + E.monat[11] + E.monat[0] + E.monat[1];
  function plaetze(FL, mass, zahl, L, o = {}) {
    const nach = o.nach || 'winter',
      wert = E => (nach === 'jahr' ? E.jahr : winterWert(E)),
      out = [];
    for (const F of FL) {
      let best = null;
      // (first without shade: a face that can never win is not worth the looking)
      for (const lage of legen(F, mass, zahl, F.rand)) {
        const rand = F.rand === undefined ? 0.2 : F.rand,
          frS = F.b - 2 * rand - lage.b,
          frT = F.h - 2 * rand - lage.h,
          nS = Math.min(6, Math.max(1, Math.round(frS / 0.8) + 1)),
          nT = Math.min(3, Math.max(1, Math.round(frT / 0.8) + 1));
        for (let i = 0; i < nS; i++)
          for (let j = 0; j < nT; j++) {
            const s = rand + (nS > 1 ? (frS * i) / (nS - 1) : frS / 2),
              t = rand + (nT > 1 ? (frT * j) / (nT - 1) : frT / 2),
              pts = [];
            for (let a = 0; a < lage.sp; a++)
              for (let b = 0; b < lage.re; b++)
                pts.push(punkt(F, s + (a + 0.5) * lage.mb, t + (b + 0.5) * lage.mh, 0.08));
            const E = ernte({ neig: F.neig, az: F.az, p: pts, ohne: F.ohne }, L),
              w = wert(E);
            if (!best || w > best.wert + 0.5) best = { F, lage, s, t, pts, E, wert: w };
          }
      }
      if (best) out.push(best);
    }
    return out.sort((a, b) => b.wert - a.wert);
  }
  // the best tilt and heading at a clear place: for the year and for the winter
  function besteNeigung(az, L, p, nach = 'winter') {
    let best = null;
    for (let n = 15; n <= 90; n += 5) {
      const E = ernte({ neig: n, az, p }, L),
        w = nach === 'jahr' ? E.jahr : winterWert(E);
      if (!best || w > best.w) best = { neig: n, w, E };
    }
    return best;
  }
  // a heading in words
  const WORT = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  const richtung = az => WORT[Math.round((((GPSUN.wahr(az) % 360) + 360) % 360) / 45) % 8];
  return { TAGE, G, PR, lauf, winkel, schatten, ernte, achsen, punkt, legen, plaetze, winterWert, besteNeigung, richtung };
})();
