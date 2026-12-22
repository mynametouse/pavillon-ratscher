// ===================== natur-strom 3: what a module really harvests at a place, and the best places (VSSONNE, pure) =====================
// Falko, 22.12.2026: „optimale Stellen für Solarmodule finden“. Three things decide: how the face stands to the sun, what throws shade on it,
// and the weather. The sun is the page's own (gplan/gplan_sun.js), what throws shade comes from gplan/gp_sonnenkarte.js (GPSONNE.hindernisse:
// houses, planned things, crowns with and without leaves), the weather is a typical month.
//   The light is the core's (vs/vs_wetter.js: radiation of the German weather service at the garden, typical days), hour by hour in solar time; the
//   beam meets the shade, the sky's light the share of sky one sees there. PR: what is left after heat, reflection, cables, controller by month
//   (year 0.82; cold modules work better).
// Coordinates of the world: x east, y north, z up; az: the heading the face looks to (GPSUN.wahr(az) for words).
import { GPSUN } from '../gplan/gplan_sun.js';
import { VSWETTER } from './vs_wetter.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
export const VSSONNE = (() => {
  const D2R = Math.PI / 180,
    { sin, cos, min } = Math,
    TAGE = VSWETTER.M.map(e => e.tage),
    PR = [0.86, 0.86, 0.84, 0.82, 0.8, 0.79, 0.785, 0.79, 0.81, 0.83, 0.85, 0.86],
    ARTEN = VSWETTER.ARTEN;
  // the sun of every hour of a month's middle day in the coordinates one computes in (GPSUN.nord: where true north lies there)
  const LAUF = [];
  function lauf(m) {
    if (LAUF[m]) return LAUF[m];
    const L = [],
      t = VSWETTER.tage(m - 1);
    for (let h = 0; h < 24; h++) {
      const s = VSWETTER.sonne(m - 1, h + 0.5);
      if (s.el > 0) L.push({ h, az: s.az, el: s.el, W: ARTEN.map(a => [VSWETTER.stunde(m - 1, a, h), t[a]]) });
    }
    return (LAUF[m] = L);
  }
  const welt = az => (((az + GPSUN.nord) % 360) + 360) % 360;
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
      wahr = GPSUN.wahr(F.az),
      licht = [], // [m][h] share of the beam that arrives
      hims = [];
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
    for (let m = 1; m <= 12; m++) {
      const S = new Array(24).fill(0),
        LI = new Array(24).fill(1),
        hi = L ? himmel(m) : 1;
      let sum = 0;
      for (const e of lauf(m)) {
        const saz = welt(e.az);
        let l = 1;
        if (L && winkel(F.neig, F.az, saz, e.el) > 0) {
          // a row works as well as its weakest module lets it (half cells and bypass diodes save about half of that)
          let su = 0,
            mi = 1;
          for (const p of P) {
            const q = L(m, p[0], p[1], p[2], saz, e.el, F.ohne);
            su += q;
            mi = min(mi, q);
          }
          l = (su / P.length + mi) / 2;
        }
        LI[e.h] = l;
        for (const [W, t] of e.W) {
          const f = (t * PR[m - 1]) / 1000,
            w = VSWETTER.flaeche(W, F.neig, wahr, { schatten: 1 - l, himmel: hi }) * f;
          S[e.h] += w;
          sum += w;
          ohneS += VSWETTER.flaeche(W, F.neig, wahr) * f * TAGE[m - 1];
        }
      }
      stunde.push(S);
      licht.push(LI);
      hims.push(hi);
      tag.push(sum);
      monat.push(sum * TAGE[m - 1]);
    }
    const jahr = monat.reduce((a, b) => a + b, 0);
    return { monat, tag, stunde, licht, himmel: hims, jahr, dez: monat[11], frei: ohneS ? jahr / ohneS : 1 };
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
  return {
    TAGE,
    G,
    PR,
    lauf,
    winkel,
    schatten,
    ernte,
    achsen,
    punkt,
    legen,
    plaetze,
    winterWert,
    besteNeigung,
    richtung,
  };
})();
