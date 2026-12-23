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
    { sin, cos, max, min } = Math,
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
  // every face first; o.zu(F, s, t, lage): that spot is taken; nach: 'jahr' | 'winter' (November to February count, the months that decide in a garden without a grid)
  const winterWert = E => E.monat[10] + E.monat[11] + E.monat[0] + E.monat[1];
  function plaetze(FL, mass, zahl, L, o = {}) {
    const nach = o.nach || 'winter',
      wert = E => (nach === 'jahr' ? E.jahr : winterWert(E)),
      out = [];
    for (const F of FL) {
      let best = null;
      // (first without shade: a face that can never win is not worth the looking)
      for (const lage of legen(F, mass, zahl, F.rand)) {
        if (o.lage && (lage.quer !== o.lage.quer || lage.re !== o.lage.re)) continue;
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
            if (o.zu && o.zu(F, s, t, lage)) continue;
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
  // ---------------------------------------------------------------- roofs, read from a model ----------------------------------------------------------------
  // T: triangles of a building [x, y, z, x, y, z, x, y, z, …] in the world (gbau/gb_passung.js dreiecke, moved to where it stands) → the faces of its
  // roof modules can lie on: seen from above cell by cell (12 cm), the highest triangle with its slope; neighbours in one plane make a face; in it
  // the largest rectangle along eaves and slope. Chimneys, hatches and gutters fall out by themselves: they lie in another plane.
  const ZL = 0.12;
  function dachflaechen(T, name, o = {}) {
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (let i = 0; i < T.length; i += 3) {
      if (T[i] < x0) x0 = T[i];
      if (T[i] > x1) x1 = T[i];
      if (T[i + 1] < y0) y0 = T[i + 1];
      if (T[i + 1] > y1) y1 = T[i + 1];
    }
    const nx = Math.ceil((x1 - x0) / ZL),
      ny = Math.ceil((y1 - y0) / ZL);
    if (!(nx > 3 && ny > 3) || nx * ny > 4e5) return [];
    const Z = new Float32Array(nx * ny).fill(-9),
      A = new Float32Array(nx * ny),
      B = new Float32Array(nx * ny);
    for (let i = 0; i + 8 < T.length; i += 9) {
      const ax = T[i],
        ay = T[i + 1],
        az = T[i + 2],
        ux = T[i + 3] - ax,
        uy = T[i + 4] - ay,
        uz = T[i + 5] - az,
        vx = T[i + 6] - ax,
        vy = T[i + 7] - ay,
        vz = T[i + 8] - az,
        det = ux * vy - uy * vx;
      if (Math.abs(det) < 1e-5) continue; // (upright)
      // z = az + a (x − ax) + b (y − ay)
      const a = (uz * vy - uy * vz) / det,
        b = (ux * vz - uz * vx) / det;
      const i0 = max(0, Math.floor((min(ax, ax + ux, ax + vx) - x0) / ZL)),
        i1 = min(nx - 1, Math.floor((max(ax, ax + ux, ax + vx) - x0) / ZL)),
        j0 = max(0, Math.floor((min(ay, ay + uy, ay + vy) - y0) / ZL)),
        j1 = min(ny - 1, Math.floor((max(ay, ay + uy, ay + vy) - y0) / ZL));
      for (let j = j0; j <= j1; j++)
        for (let k = i0; k <= i1; k++) {
          const px = x0 + (k + 0.5) * ZL - ax,
            py = y0 + (j + 0.5) * ZL - ay,
            s = (px * vy - py * vx) / det,
            t = (ux * py - uy * px) / det;
          if (s < -1e-3 || t < -1e-3 || s + t > 1.001) continue;
          const z = az + a * px + b * py,
            c = j * nx + k;
          if (z > Z[c]) {
            Z[c] = z;
            A[c] = a;
            B[c] = b;
          }
        }
    }
    // faces: grow from the cell that is not taken yet; the plane is that of the first cells, 5 cm of play (sheet metal has waves)
    const F = new Int32Array(nx * ny),
      out = [];
    let nr = 0;
    for (let c0 = 0; c0 < F.length; c0++) {
      if (F[c0] || Z[c0] < (o.min || 1.7) || Math.hypot(A[c0], B[c0]) > 1.75) continue;
      nr++;
      const S = [c0],
        L = [];
      let a = A[c0],
        b = B[c0],
        z0 = Z[c0] - a * (c0 % nx) * ZL - b * Math.floor(c0 / nx) * ZL;
      F[c0] = nr;
      while (S.length) {
        const c = S.pop();
        L.push(c);
        const k = c % nx,
          j = (c - k) / nx;
        for (const [dk, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const u = k + dk,
            v = j + dj,
            q = v * nx + u;
          if (u < 0 || v < 0 || u >= nx || v >= ny || F[q] || Z[q] < 0) continue;
          if (Math.abs(Z[q] - (z0 + a * u * ZL + b * v * ZL)) > 0.05) continue;
          F[q] = nr;
          S.push(q);
        }
      }
      if (L.length * ZL * ZL < (o.flaeche || 1.6)) continue;
      // the plane by least squares over all its cells
      let sx = 0,
        sy = 0,
        sz = 0,
        xx = 0,
        yy = 0,
        xy = 0,
        xz = 0,
        yz = 0;
      const n = L.length;
      for (const c of L) {
        const x = (c % nx) * ZL,
          y = Math.floor(c / nx) * ZL;
        sx += x;
        sy += y;
        sz += Z[c];
        xx += x * x;
        yy += y * y;
        xy += x * y;
        xz += x * Z[c];
        yz += y * Z[c];
      }
      xx -= (sx * sx) / n;
      yy -= (sy * sy) / n;
      xy -= (sx * sy) / n;
      xz -= (sx * sz) / n;
      yz -= (sy * sz) / n;
      const d = xx * yy - xy * xy || 1e-9;
      a = (xz * yy - yz * xy) / d;
      b = (yz * xx - xz * xy) / d;
      z0 = (sz - a * sx - b * sy) / n;
      const neig = Math.atan(Math.hypot(a, b)) / D2R;
      if (neig > 62) continue;
      // it looks down its slope; a (nearly) level one along that edge of the house that is nearest to the south
      let az = (Math.atan2(-a, -b) / D2R + 360) % 360;
      if (neig < 1.5) az = o.kante === undefined ? 180 : o.kante;
      const w = az * D2R,
        dn = [sin(w), cos(w)], // down the slope on the ground
        uu = [-dn[1], dn[0]], // along the eaves, to the right seen from below
        c = cos(neig * D2R);
      const P = L.map(q => {
        const x = x0 + ((q % nx) + 0.5) * ZL,
          y = y0 + (Math.floor(q / nx) + 0.5) * ZL;
        return [x * uu[0] + y * uu[1], -(x * dn[0] + y * dn[1]) / c];
      });
      let s0 = Infinity,
        t0 = Infinity,
        s1 = -Infinity,
        t1 = -Infinity;
      for (const [s, t] of P) {
        s0 = min(s0, s);
        s1 = max(s1, s);
        t0 = min(t0, t);
        t1 = max(t1, t);
      }
      const RL = 0.2,
        ns = Math.ceil((s1 - s0) / RL) + 1,
        nt = Math.ceil((t1 - t0) / RL) + 1,
        N = new Uint8Array(ns * nt);
      for (const [s, t] of P) N[Math.floor((t - t0) / RL) * ns + Math.floor((s - s0) / RL)]++;
      const R = groesstes(N, ns, nt);
      if (!R) continue;
      const bb = (R[1] - R[0] + 1) * RL,
        hh = (R[3] - R[2] + 1) * RL;
      if (bb < 1 || hh < 1 || bb * hh < 1.6) continue;
      const s = s0 + R[0] * RL,
        t = -(t0 + R[2] * RL) * c, // metres down the slope on the ground
        x = s * uu[0] + t * dn[0],
        y = s * uu[1] + t * dn[1];
      out.push({
        art: 'dach',
        name,
        o: [x, y, z0 + a * (x - x0 - ZL / 2) + b * (y - y0 - ZL / 2)],
        az,
        neig: Math.round(neig * 10) / 10,
        b: bb,
        h: hh,
        ohne: [name],
      });
    }
    return out.sort((p, q) => q.b * q.h - p.b * p.h);
  }
  // the largest rectangle of filled cells: [s0, s1, t0, t1] or null
  function groesstes(N, ns, nt) {
    const H = new Int32Array(ns);
    let best = null,
      bA = 0;
    for (let t = 0; t < nt; t++) {
      for (let s = 0; s < ns; s++) H[s] = N[t * ns + s] ? H[s] + 1 : 0;
      for (let s = 0; s < ns; s++) {
        let h = H[s];
        for (let e = s; e < ns && h; e++) {
          h = min(h, H[e]);
          if (h * (e - s + 1) > bA) {
            bA = h * (e - s + 1);
            best = [s, e, t - h + 1, t];
          }
        }
      }
    }
    return best;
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
    dachflaechen,
    richtung,
  };
})();
