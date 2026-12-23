// ===================== natur-wege 6: what grows along a way by itself and what is planted into its joints (GBWEGGRUEN, pure) =====================
// Falko, 22.12.2026: „alles was … schön organisch, natürlich gestaltet“, „absolutes Top-Niveau …, was Detailliertheit … angeht“. A way without a hem of
// green looks laid on: where the mower does not reach and feet do not go, grass stands in tufts and leans over the gravel; plantain keeps to the
// trodden side, clover and daisies to the lawn's, moss to the damp places; thyme fills the joints of slabs. The plants themselves are built by
// gb_gruen.js (triangles, their year, the wind) – here are the kinds for a way and where they stand.
//   GBWEGGRUEN.ARTEN                 the kinds, for GBGRUEN.ARTEN (entered there by gb_weg3d.js)
//   GBWEGGRUEN.saum(Z, o)            [{ art, x, y, z, h, k }] along the edge Z (gb_weg.js zug: bei(s) → { p, u, n }), n towards the way's middle
//                                    o: { k, dicht: 0 … 1, aussen: true: behind an edging, wie: 'kies' | 'mulch' | 'platten' | 'tritt' }
//   GBWEGGRUEN.fugen(Q, o)           … in the joints: Q places [x, y, r 0 … 1] lying free, o: { k, z }
//   GBWEGGRUEN.laub(Z, o)            … fallen leaves, most of them blown against the edge; o: { k, b: the way's width, z: how high it lies }
//   GBWEGGRUEN.teil(liste, dazu)     the part { t: 'gruen' … } of it, with fewer blades to the plant where there are many (dazu: what costs next to nothing)
// Deterministic: the same way always has the same plants.
import { GBFORM } from './gb_form.js';
export const GBWEGGRUEN = (() => {
  const { rnd, welle } = GBFORM,
    mix = (a, b, t) => a + (b - a) * t,
    IMMER = { auf: [58, 112], bl: [], ab: [400, 401], wi: 'gruen' };
  /* prettier-ignore */
  const ARTEN = {
    weg_gras: { h: 0.125, b: 0.17, bau: 'gras', halme: 17, fuss: 0.03, breit: 0.0038, lang: 1, steil: 0.98, bogen: 1.35, gruen: '#587a30', spitzen: '#98b254', zeit: IMMER, weich: 0.6 },
    weg_gras_hoch: { h: 0.235, b: 0.26, bau: 'gras', halme: 17, fuss: 0.036, breit: 0.0048, lang: 1, steil: 1.06, bogen: 1.6, gruen: '#587a32', spitzen: '#a0b45c', kopf: 'feder', rispig: true, n: 2, kl: 0.055, kr: 0.012, ueber: 1.35, neig: 0.3, dick: 0.0011, fb: '#9a9468', sc: '#bfa878', zeit: { auf: [62, 128], bl: [[138, 184]], sa: [184, 262], ab: [400, 401], wi: 'gruen' }, weich: 1 },
    weg_wegerich: { h: 0.15, b: 0.2, bau: 'rosette', gruen: '#4a682c', spitzen: '#6d8c40', grund: { z: 'herz', n: 8, l: 0.1, b: 0.56, innen: 0.7, aussen: 0.1, mitte: 0.55, bogen: 0.35, flach: 0.25, seg: 2, r0: 0.016 }, kopf: 'aehre', n: 3, karten: 2, fuss: 0.012, ueber: 1, neig: 0.16, dick: 0.0016, kr: 0.0042, kl: 0.075, fb: '#8f8f66', sc: '#6d5a3a', zeit: { auf: [82, 128], bl: [[152, 262]], sa: [215, 320], ab: [300, 330], wi: 'weg' }, weich: 0.3 },
    weg_klee: { h: 0.085, b: 0.3, bau: 'staude', n: 5, fuss: 0.1, neig: 0.3, dick: 0.0011, gruen: '#4b7032', spitzen: '#6a9044', kopf: 'dolde', kr: 0.0105, fb: '#ece6d8', kc: '#c3c79c', sc: '#9a8460', grund: { z: 'klee', n: 22, l: 0.038, b: 0.95, el: 0.35, bogen: 0.2, flach: 0.2, seg: 1 }, zeit: { auf: [80, 125], bl: [[140, 268, 0.85]], ab: [298, 325], wi: 'weg' }, weich: 0.5 },
    weg_gaense: { h: 0.07, b: 0.1, bau: 'rosette', gruen: '#4a6d30', spitzen: '#6b8d42', grund: { z: 'oval', n: 8, l: 0.036, b: 0.44, innen: 0.6, aussen: 0.08, bogen: 0.35, seg: 1, r0: 0.006 }, kopf: 'korb', n: 3, fuss: 0.012, ueber: 1, neig: 0.24, dick: 0.0011, kr: 0.0118, fb: '#f4f2ea', kc: '#e2b02a', km: 0.36, kh: 0.2, sc: '#8a8458', schau: 0.55, zeit: { auf: [50, 85], bl: [[78, 200], [235, 300, 0.6]], ab: [400, 401], wi: 'gruen' }, weich: 0.4 },
    weg_loewenzahn: { h: 0.13, b: 0.24, bau: 'rosette', gruen: '#4b6f2a', spitzen: '#74983e', grund: { z: 'fieder', n: 9, l: 0.13, b: 0.3, innen: 0.95, aussen: 0.14, bogen: 0.45, seg: 2, r0: 0.008 }, kopf: 'korb', n: 3, fuss: 0.012, ueber: 1, neig: 0.18, dick: 0.0022, kr: 0.0185, fb: '#ecc01c', kc: '#dfa816', km: 0.42, kh: 0.22, sc: '#d9d6c8', schau: 0.45, zeit: { auf: [70, 105], bl: [[98, 142], [230, 262, 0.25]], sa: [128, 156], ab: [300, 328], wi: 'weg' }, weich: 0.5 },
    weg_moos: { h: 0.009, b: 0.13, bau: 'polster', karten: 7, n: 0, gruen: '#4d6322', spitzen: '#87993c', zeit: IMMER, weich: 0 },
    // (the thyme of the beds, lower and trodden on: between slabs it stays flat)
    weg_thymian: { h: 0.018, b: 0.22, bau: 'polster', karten: 8, n: 17, gruen: '#566b3a', spitzen: '#82955a', zweig: 'zweig', kr: 0.0125, stl: 0.008, buesch: true, farben: ['#b57ab0', '#c793c0', '#a86ea8'], zeit: { auf: [75, 120], bl: [[153, 208]], ab: [400, 401], wi: 'gruen' }, weich: 0.05 },
    // leaves of the fruit trees, four to a place, curled a little: golden from October, brown at New Year; what is left of them rots till April. Two
    // kinds at the same places, because the year of a kind runs from January to December
    weg_laub: { h: 0.02, b: 0.34, bau: 'rosette', gruen: '#a06a26', spitzen: '#cf9d3c', grund: { z: 'oval', n: 4, l: 0.066, b: 0.62, innen: 0.5, aussen: 0.32, mitte: 0.85, bogen: 0.85, flach: 0.2, seg: 2, r0: 0.3 }, zeit: { auf: [270, 304], ab: [308, 372], wi: 'weg' }, weich: 0 },
    weg_laub_alt: { h: 0.02, b: 0.34, bau: 'rosette', gruen: '#6f5234', spitzen: '#8d7250', grund: { z: 'oval', n: 4, l: 0.062, b: 0.56, innen: 0.42, aussen: 0.24, mitte: 0.85, bogen: 0.8, flach: 0.2, seg: 2, r0: 0.3 }, zeit: { auf: [-60, -30], ab: [66, 122], wi: 'weg' }, weich: 0 },
  };
  for (const A of Object.values(ARTEN)) if (!A.fb && A.farben) A.fb = A.farben[0];

  // what comes up where: [kind, share, metres inside the edge from … to, size from … to]
  const SAUM = {
    kies: [
      ['weg_gras', 0.58, -0.03, 0.13, 0.65, 1.3],
      ['weg_gras_hoch', 0.14, -0.09, 0.04, 0.75, 1.15],
      ['weg_klee', 0.09, -0.08, 0.06, 0.7, 1.1],
      ['weg_wegerich', 0.09, 0.04, 0.2, 0.7, 1.15],
      ['weg_gaense', 0.07, -0.12, 0.03, 0.8, 1.2],
      ['weg_loewenzahn', 0.03, -0.02, 0.14, 0.75, 1.1],
    ],
    // bark: hardly a seed comes up in it, moss likes it
    mulch: [
      ['weg_gras', 0.56, -0.06, 0.07, 0.7, 1.2],
      ['weg_gras_hoch', 0.18, -0.1, 0.0, 0.75, 1.15],
      ['weg_moos', 0.16, 0.0, 0.12, 0.45, 0.85],
      ['weg_klee', 0.06, -0.08, 0.02, 0.7, 1.1],
      ['weg_gaense', 0.04, -0.12, -0.02, 0.8, 1.2],
    ],
    // beside slabs: the lawn's edge, thyme and moss creeping onto the stone
    platten: [
      ['weg_gras', 0.46, -0.05, 0.05, 0.65, 1.1],
      ['weg_thymian', 0.22, -0.02, 0.07, 0.5, 1.1],
      ['weg_gras_hoch', 0.08, -0.1, -0.02, 0.7, 1.1],
      ['weg_moos', 0.1, -0.01, 0.06, 0.45, 0.85],
      ['weg_klee', 0.08, -0.08, 0.02, 0.7, 1.1],
      ['weg_gaense', 0.08, -0.12, 0.0, 0.8, 1.2],
    ],
    // round a stepping stone: the turf closes in over its rim
    tritt: [
      ['weg_gras', 0.62, -0.03, 0.03, 0.5, 0.95],
      ['weg_thymian', 0.18, 0.0, 0.05, 0.45, 0.95],
      ['weg_klee', 0.09, -0.05, 0.0, 0.6, 0.95],
      ['weg_gaense', 0.07, -0.07, -0.01, 0.8, 1.15],
      ['weg_moos', 0.06, 0.0, 0.05, 0.45, 0.8],
    ],
    // a path mown through a meadow: what the blade just missed
    wiese: [
      ['weg_gras_hoch', 0.46, -0.12, 0.05, 0.8, 1.5],
      ['weg_gras', 0.34, -0.05, 0.1, 0.8, 1.4],
      ['weg_klee', 0.1, -0.05, 0.12, 0.7, 1.1],
      ['weg_gaense', 0.1, -0.02, 0.22, 0.8, 1.2],
    ],
    // behind an edging: what the mower leaves standing against it
    rand: [
      ['weg_gras', 0.58, -0.05, 0.0, 0.8, 1.3],
      ['weg_gras_hoch', 0.2, -0.07, -0.01, 0.75, 1.15],
      ['weg_klee', 0.09, -0.08, -0.02, 0.7, 1.1],
      ['weg_gaense', 0.08, -0.1, -0.02, 0.8, 1.2],
      ['weg_moos', 0.05, -0.02, 0.0, 0.5, 0.9],
    ],
  };
  const waehle = (L, r) => {
    let s = 0;
    for (const q of L) if ((s += q[1]) >= r) return q;
    return L[L.length - 1];
  };
  function saum(Z, o = {}) {
    const k = (o.k || 0) + 211,
      T = SAUM[o.wie] || SAUM.kies,
      out = [],
      // nine tries to the metre, in clumps: here a dozen side by side, there bare
      n = Math.min(560, Math.round(Z.L * 9 * (o.dicht ?? 1)));
    for (let i = 0; i < n; i++) {
      const s = ((i + rnd(i, k)) / n) * Z.L;
      if (0.42 + 0.7 * welle(s * 1.35, k + 1) < rnd(i, k + 2)) continue;
      const q = Z.bei(s),
        [art, , w0, w1, h0, h1] = waehle(T, rnd(i, k + 3)),
        w = mix(w0, w1, rnd(i, k + 4)) + (o.weg || 0);
      out.push({
        art,
        x: q.p[0] + q.n[0] * w,
        y: q.p[1] + q.n[1] * w,
        z: 0,
        h: mix(h0, h1, rnd(i, k + 5)),
        k: 1 + Math.floor(rnd(i, k + 6) * 9973),
      });
    }
    return out;
  }
  // joints: thyme in some corners of the way, moss in the damp ones, a few blades everywhere
  function fugen(Q, o = {}) {
    const k = (o.k || 0) + 307,
      out = [];
    Q.forEach((q, i) => {
      const a = 0.5 + 0.5 * welle(q[0] * 1.1 + q[1] * 0.7, k),
        b = 0.5 + 0.5 * welle(q[1] * 1.3 - q[0] * 0.6 + 5, k + 1),
        r = rnd(i, k + 2),
        art = a > 0.58 && r < 0.66 ? 'weg_thymian' : b > 0.52 && r < 0.6 ? 'weg_moos' : r < 0.3 ? 'weg_gras' : null;
      if (!art) return;
      out.push({
        art,
        x: q[0],
        y: q[1],
        z: o.z || 0,
        // (several small cushions run along a joint, none sits on it like a ball)
        h: art === 'weg_gras' ? mix(0.4, 0.75, rnd(i, k + 3)) : mix(0.42, 0.95, Math.pow(rnd(i, k + 3), 1.4)),
        k: 1 + Math.floor(rnd(i, k + 4) * 9973),
      });
    });
    return out;
  }
  function laub(Z, o = {}) {
    const k = (o.k || 0) + 401,
      b = o.b || 1.2,
      n = Math.min(140, Math.round(Z.L * 2.6)),
      out = [];
    for (let i = 0; i < n; i++) {
      const s = ((i + rnd(i, k)) / n) * Z.L;
      if (0.5 + 0.6 * welle(s * 0.6, k + 1) < rnd(i, k + 2)) continue; // (in drifts)
      const q = Z.bei(s),
        // from the middle line outwards: two thirds lie along the edges, some already in the lawn
        w =
          (rnd(i, k + 3) < 0.5 ? -1 : 1) *
          b *
          (rnd(i, k + 4) < 0.66 ? mix(0.36, 0.62, rnd(i, k + 5)) : 0.36 * rnd(i, k + 5)),
        e = {
          x: q.p[0] + q.n[0] * w,
          y: q.p[1] + q.n[1] * w,
          z: 0.008 + (Math.abs(w) < b * 0.42 ? o.z || 0 : 0),
          h: 1,
          k: 1 + Math.floor(rnd(i, k + 6) * 9973),
        };
      out.push({ art: 'weg_laub', ...e });
      if (rnd(i, k + 7) < 0.6) out.push({ art: 'weg_laub_alt', ...e });
    }
    return out;
  }
  // about 11 000 triangles to a way of 15 m: the longer it is, the fewer blades to the plant
  const teil = (liste, dazu = []) => ({
    t: 'gruen',
    m: 'gruen',
    ph: 0,
    fein: Math.max(0.36, Math.min(0.95, Math.sqrt(70 / Math.max(1, liste.length)))),
    liste: dazu.length ? [...liste, ...dazu] : liste,
  });
  return { ARTEN, SAUM, saum, fugen, laub, teil };
})();
if (typeof window !== 'undefined') window.GBWEGGRUEN = GBWEGGRUEN;
