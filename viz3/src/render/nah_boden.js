// ===================== natur-nah 4: the ground one stands on – pure (NAHBODEN) =====================
// Between the blades of the lawn (bewuchs/bw_halm.js draws them) lies what one only sees bending down: short tufts, clover in patches, daisies,
// plantain, a dandelion's rosette, pebbles, a twig, dry stalks, crumbs, moss where the shade keeps it damp, leaves and acorns below the trees that
// drop them, now and then a feather, and an ants' road. Worked out cell by cell (CELL metres), always the same for a cell: whoever comes back finds the
// same clover. Not a row, not a grid: patches from soft noise, each kind with its own.
//   zelle(ix, iy, o) → { D, P }   D: flat finds (details as in gbau/gb_nah.js), P: plants (cards that stand or hover: art 2)
//   o: { klasse(x, y) → class of the ground (0: nothing grows – bewuchs/bw_karte.js), hoehe(x, y), monat, baeume: [{ x, y, r, art }], winter: 0 … 1,
//        tritt(x, y) → how trodden it is, 0 … 1 (garden/boden_echt.js) }
//   strasse(ix, iy, o) → an ants' road through this block of 6 m or null: { p: [[x, y] …], n }
import { GBNAH } from '../gbau/gb_nah.js';
export const NAHBODEN = (() => {
  const CELL = 1.25,
    BLOCK = 6,
    // how many instances render/nah.js holds at once: what lies round a person who crouches on an open lawn at dawn, and a building beside it
    PLATZ = { pflanzen: 8600, flach: 12000 },
    { floor, max, hypot, cos, sin, PI } = Math,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // soft noise of the place, 0 … 1 (value noise, two octaves), k: which one
  const hash = (a, b, k) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(k | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  function feld(x, y, s, k) {
    let v = 0,
      a = 0.65;
    for (let o = 0; o < 2; o++) {
      const u = x / s,
        w = y / s,
        i = floor(u),
        j = floor(w),
        f = u - i,
        g = w - j,
        p = f * f * (3 - 2 * f),
        q = g * g * (3 - 2 * g);
      v +=
        a *
        ((hash(i, j, k + o) * (1 - p) + hash(i + 1, j, k + o) * p) * (1 - q) +
          (hash(i, j + 1, k + o) * (1 - p) + hash(i + 1, j + 1, k + o) * p) * q);
      a = 0.35;
      s /= 2.7;
    }
    return v;
  }
  // the classes of the vegetation map a lawn or meadow grows on (BWARTEN.flaechen: 1 lawn, 2 public green, 3 verge, 4 hay meadow, 5 pasture, 18 Falko's own)
  const RASEN = new Set([1, 2, 18]),
    WIESE = new Set([3, 4, 5, 6]);
  const LAUB = {
    eiche: 'blatt1',
    oak: 'blatt1',
    birke: 'blatt2',
    birch: 'blatt2',
    aspen: 'blatt2',
    espe: 'blatt2',
    apfel: 'blatt3',
    apple: 'blatt3',
    ahorn: 'blatt4',
    maple: 'blatt4',
  };
  // how many leaves lie below a crown in each month, and their colours then
  const FALL = [0.45, 0.35, 0.25, 0.14, 0.07, 0.05, 0.06, 0.08, 0.3, 1, 1, 0.65];
  function laubton(monat, rnd) {
    if (monat >= 4 && monat <= 7) return [0.55 * rnd.r(0.8, 1.15), 0.66 * rnd.r(0.85, 1.1), 0.3];
    if (monat === 8 || monat === 9) {
      const w = rnd();
      return w < 0.45
        ? [1.02, 0.82 * rnd.r(0.85, 1.05), 0.34]
        : w < 0.75
          ? [0.95, 0.5 * rnd.r(0.8, 1.2), 0.2]
          : [0.62, 0.4, 0.22];
    }
    const k = rnd.r(0.75, 1.1);
    return [0.62 * k, 0.42 * k, 0.26 * k];
  }
  function zelle(ix, iy, o) {
    const rnd = GBNAH.zufall('b' + ix + ':' + iy),
      D = [],
      P = [],
      x0 = ix * CELL,
      y0 = iy * CELL,
      m = o.monat == null ? 5 : o.monat,
      gruen = m >= 3 && m <= 9 ? 1 : m === 2 || m === 10 ? 0.7 : 0.45,
      oben = [0, 0, 1],
      ort = () => [x0 + rnd() * CELL, y0 + rnd() * CELL],
      wo = (x, y, z) => [x, y, (o.hoehe ? o.hoehe(x, y) : 0) + z],
      dreh = () => {
        const a = rnd() * 2 * PI;
        return [cos(a), sin(a), 0];
      },
      ton = (h = 1) => {
        const t = rnd.r(0.78, 1.14) * h;
        return [t * rnd.r(0.94, 1.12) * (gruen < 1 ? 1.06 : 1), t, t * rnd.r(0.75, 1)];
      },
      // the shade: under crowns it is damp, moss instead of clover
      schatten = (x, y) => {
        let s = 0;
        for (const b of o.baeume || []) s = max(s, 1 - hypot(b.x - x, b.y - y) / (b.r || 3));
        return clamp(s * 1.6, 0, 1);
      },
      // a surface lying about: tilted a little against the ground
      kippe = t => {
        const a = rnd() * 2 * PI,
          s = rnd() * t;
        return [cos(a) * s, sin(a) * s, Math.sqrt(1 - s * s)];
      },
      n = (d, f = 1) => {
        const q = d * CELL * CELL * f;
        return floor(q) + (rnd() < q % 1 ? 1 : 0);
      };
    const mitte = [x0 + CELL / 2, y0 + CELL / 2],
      k0 = o.klasse ? o.klasse(...mitte) & 31 : 1;
    const waechst = (x, y) => {
      const k = o.klasse ? o.klasse(x, y) & 31 : 1;
      return RASEN.has(k) ? 1 : WIESE.has(k) ? 0.6 : 0;
    };
    // natur-boden: where one walks every day nothing grows, beside it less and less (o.tritt: 0 … 1)
    const frei = o.tritt ? (x, y) => clamp(1.15 - 1.5 * o.tritt(x, y), 0, 1) : () => 1;
    // ---- tufts of short grass between the blades ----
    // (thick where one bends down to it, thinner further off: each tuft has its own range, most of them a short one)
    for (let i = n(330); i > 0; i--) {
      const [x, y] = ort(),
        g = waechst(x, y) * frei(x, y);
      if (!g || !rnd.oft(g * (0.45 + 0.8 * feld(x, y, 0.5, 3)))) continue;
      const fern = 1.15 + 1.9 * rnd() ** 2.1,
        h = rnd.r(0.024, 0.058) * (0.72 + 0.75 * feld(x, y, 1.3, 9)) * (fern > 2.4 ? 1.25 : 1),
        a = rnd() * 2 * PI,
        // (some stand, some lean over: from a man's height one sees those from above)
        kipp = rnd.r(0.06, 0.62),
        auf = 1 / Math.sqrt(1 + kipp * kipp),
        nn = [cos(a), sin(a), kipp];
      P.push({
        z: rnd.oft(0.5) ? 'gras1' : 'gras2',
        p: wo(x, y, (h / 2) * auf - 0.004),
        n: nn,
        u: [-sin(a), cos(a), 0],
        w: h * rnd.r(1, 1.35),
        h,
        a: 1,
        t: ton(1.02),
        r: fern,
        art: 2,
      });
      // a drop of dew on two or three of its tips
      // (seen as far as the tuft itself, no further)
      if (rnd.oft(0.4))
        for (let k = rnd.oft(0.5) ? 2 : 1; k > 0; k--)
          D.push({
            perle: 1,
            p: wo(x + rnd.r(-0.45, 0.45) * h, y + rnd.r(-0.45, 0.45) * h, h * rnd.r(0.45, 0.98)),
            g: rnd.r(0.7, 1.7),
            s: 2,
            r: Math.min(fern, 2.3),
          });
    }
    // ---- clover in patches: three leaves on a stalk, hovering at the height of the sward ----
    for (let i = n(170); i > 0; i--) {
      const [x, y] = ort(),
        f = feld(x, y, 1.1, 21);
      if (f < 0.56 || !rnd.oft((f - 0.5) * 3.4) || waechst(x, y) < 1 || frei(x, y) < 0.35) continue;
      const g = rnd.r(0.019, 0.036),
        z = rnd.r(0.018, 0.05);
      // (its tint measured against the lawn in the test's pictures: without it a third too dark and too blue)
      const kt = ton(gruen);
      P.push({
        z: 'klee',
        p: wo(x, y, z),
        n: kippe(0.42),
        u: dreh(),
        w: g,
        h: g,
        a: 1,
        t: [kt[0] * 1.3, kt[1] * 1.42, kt[2] * 0.95],
        r: 3.1,
        art: 2,
      });
      if (rnd.oft(0.22))
        D.push({
          perle: 1,
          p: wo(x + rnd.r(-0.3, 0.3) * g, y + rnd.r(-0.3, 0.3) * g, z + 0.0012),
          g: rnd.r(1, 2.1),
          s: 2,
          r: 2.9,
        });
    }
    for (let i = n(16); i > 0; i--) {
      const [x, y] = ort(),
        f = feld(x, y, 1.1, 21);
      if (f < 0.5 || waechst(x, y) < 1 || frei(x, y) < 0.2) continue;
      const g = rnd.r(0.04, 0.065);
      D.push({
        z: 'klee2',
        p: wo(x, y, 0.009),
        n: oben,
        u: dreh(),
        w: g,
        h: g,
        a: 1,
        t: ton(0.92 * gruen),
        r: 3.4,
        l: 1,
      });
    }
    // ---- daisies: from March to November, a few together; closed ones are left out ----
    if (m >= 2 && m <= 10)
      for (let i = n(26); i > 0; i--) {
        const [x, y] = ort(),
          f = feld(x, y, 1.6, 41);
        if (f < 0.6 || !rnd.oft((f - 0.5) * 2.2) || waechst(x, y) < 1 || frei(x, y) < 0.5) continue;
        const h = rnd.r(0.03, 0.062),
          g = rnd.r(0.015, 0.022),
          nn = kippe(0.4),
          a = rnd() * 2 * PI;
        P.push({ z: 'bluemchen', p: wo(x, y, h), n: nn, u: dreh(), w: g, h: g, a: 1, t: null, r: 4.2, art: 2 });
        P.push({
          z: 'halm',
          p: wo(x - nn[0] * 0.004, y - nn[1] * 0.004, h / 2 - 0.002),
          n: [cos(a), sin(a), 0],
          u: [-sin(a), cos(a), 0],
          w: 0.0034,
          h: h * 1.02,
          a: 1,
          t: [0.9, 1.05, 0.75],
          r: 2.6,
          art: 2,
        });
      }
    // ---- flat rosettes ----
    for (let i = n(1.5); i > 0; i--) {
      const [x, y] = ort();
      if (waechst(x, y) < 0.5) continue;
      const w = rnd.oft(0.55),
        g = w ? rnd.r(0.06, 0.115) : rnd.r(0.07, 0.13);
      D.push({
        z: w ? 'wegerich' : 'loewe',
        p: wo(x, y, 0.008),
        n: kippe(0.1),
        u: dreh(),
        w: g,
        h: g,
        a: 1,
        t: ton(0.95 * gruen),
        r: 5,
        l: 1,
      });
    }
    // ---- moss where a crown keeps the sun off, or where the lawn lies damp ----
    for (let i = n(3.4); i > 0; i--) {
      const [x, y] = ort(),
        s = schatten(x, y),
        f = feld(x, y, 0.9, 61);
      if (!waechst(x, y) || !rnd.oft(s * 0.8 + max(0, f - 0.66))) continue;
      const g = rnd.r(0.05, 0.15);
      D.push({
        z: rnd.oft(0.6) ? 'moos2' : 'moos3',
        p: wo(x, y, 0.004),
        n: oben,
        u: dreh(),
        w: g,
        h: g,
        a: 1,
        t: ton(0.9),
        r: 5,
        l: 0,
      });
    }
    // ---- pebbles, crumbs a worm has pushed up, dry stalks, a twig ----
    const offen = k0 === 0; // gravel, slabs, trodden earth
    for (let i = n(offen ? 5 : 2.6); i > 0; i--) {
      const [x, y] = ort(),
        g = 0.009 + 0.026 * rnd() ** 2.4;
      if (offen && o.frei && !o.frei(x, y)) continue;
      D.push({
        z: 'kiesel' + (1 + floor(rnd() * 4)),
        p: wo(x, y, 0.005),
        n: oben,
        u: dreh(),
        w: g * 1.4,
        h: g * 1.4,
        a: 1,
        t: [rnd.r(0.8, 1.1), rnd.r(0.8, 1.08), rnd.r(0.78, 1.05)],
        r: 3.4,
        l: 1,
      });
    }
    if (!offen) {
      for (let i = n(1.1); i > 0; i--) {
        const [x, y] = ort(),
          g = rnd.r(0.03, 0.075);
        D.push({
          z: 'krumen',
          p: wo(x, y, 0.004),
          n: oben,
          u: dreh(),
          w: g,
          h: g,
          a: 1,
          t: [rnd.r(0.8, 1.05), rnd.r(0.78, 1), rnd.r(0.75, 1)],
          r: 3.2,
          l: 0,
        });
      }
      for (let i = n(2.4); i > 0; i--) {
        const [x, y] = ort(),
          g = rnd.r(0.08, 0.19);
        D.push({
          z: 'heu',
          p: wo(x, y, rnd.r(0.008, 0.02)),
          n: kippe(0.12),
          u: dreh(),
          w: g,
          h: g / 4,
          a: 1,
          t: [rnd.r(0.7, 1), rnd.r(0.7, 0.98), rnd.r(0.62, 0.9)],
          r: 3.6,
          l: 2,
        });
      }
    }
    // ---- below the trees ----
    for (const b of o.baeume || []) {
      const d = hypot(b.x - mitte[0], b.y - mitte[1]),
        R = (b.r || 3) * 1.25;
      if (d > R + CELL) continue;
      const nah = clamp(1.15 - d / R, 0, 1),
        blatt = LAUB[b.art] || 'blatt' + (1 + (floor(hash(floor(b.x * 7), floor(b.y * 7), 5) * 4) % 4));
      for (let i = n(26 * FALL[m] * nah); i > 0; i--) {
        const [x, y] = ort(),
          g = { blatt1: 0.1, blatt2: 0.062, blatt3: 0.075, blatt4: 0.12 }[blatt] * rnd.r(0.7, 1.05);
        D.push({
          z: blatt,
          p: wo(x, y, rnd.r(0.006, 0.02)),
          n: kippe(0.3),
          u: dreh(),
          w: g,
          h: g,
          a: 1,
          t: laubton(m, rnd),
          r: 6,
          l: 2,
        });
      }
      for (let i = n(0.7 * nah); i > 0; i--) {
        const [x, y] = ort(),
          g = rnd.r(0.09, 0.24);
        D.push({
          z: rnd.oft(0.5) ? 'zweig1' : 'zweig2',
          p: wo(x, y, 0.01),
          n: kippe(0.08),
          u: dreh(),
          w: g,
          h: g / 4,
          a: 1,
          t: [rnd.r(0.8, 1.1), rnd.r(0.78, 1.05), rnd.r(0.75, 1)],
          r: 4.5,
          l: 2,
        });
      }
      if (blatt === 'blatt1' && m >= 8 && m <= 11)
        for (let i = n(3.2 * nah); i > 0; i--) {
          const [x, y] = ort();
          D.push({
            z: 'eichel',
            p: wo(x, y, 0.008),
            n: kippe(0.2),
            u: dreh(),
            w: 0.034,
            h: 0.034,
            a: 1,
            t: null,
            r: 4.2,
            l: 3,
          });
        }
    }
    if (!offen && rnd.oft(0.035)) {
      const [x, y] = ort();
      D.push({
        z: 'feder',
        p: wo(x, y, 0.022),
        n: kippe(0.25),
        u: dreh(),
        w: rnd.r(0.05, 0.1),
        h: rnd.r(0.028, 0.048),
        a: 1,
        t: [rnd.r(0.75, 1), rnd.r(0.75, 1), rnd.r(0.78, 1.02)],
        r: 4.5,
        l: 3,
      });
    }
    return { D, P };
  }
  // an ants' road through every third block or so: from one side to the other, winding round tufts
  function strasse(ix, iy, o) {
    const m = o.monat == null ? 5 : o.monat;
    if (m < 3 || m > 9) return null;
    const rnd = GBNAH.zufall('a' + ix + ':' + iy);
    if (!rnd.oft(0.42)) return null;
    const a = rnd() * 2 * PI,
      L = rnd.r(2.2, 4.2),
      mx = (ix + 0.5) * BLOCK + rnd.r(-1, 1),
      my = (iy + 0.5) * BLOCK + rnd.r(-1, 1),
      p = [],
      w1 = rnd.r(0, 6.28),
      w2 = rnd.r(0, 6.28);
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14 - 0.5) * L,
        q = 0.12 * sin(t * 2.1 + w1) + 0.045 * sin(t * 6.3 + w2);
      p.push([mx + cos(a) * t - sin(a) * q, my + sin(a) * t + cos(a) * q]);
    }
    if (o.klasse && p.some(([x, y]) => !(o.klasse(x, y) & 31))) return null;
    return { p, n: floor(L * rnd.r(34, 52)), L }; // one every two or three centimetres, both ways
  }
  return { zelle, strasse, feld, CELL, BLOCK, FALL, PLATZ };
})();
