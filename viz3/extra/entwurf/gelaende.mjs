// ===================== the test field of the design engine: plots of every size, on every ground (invented, none of them exists) =====================
// ENTMUSTER (src/entwurf/entwurf_muster.js) has the fourteen small and middle plots; here are the tiny and the large ones, slopes, hills, hollows and old terraces, and the soils.
//   FELD             { id: () => site }      the whole field, from 90 to 50,000 m²
//   BODEN            { id: soil }            as the packet has it (docs/planer/karte.md)
//   mitBoden(site, f) → the site with heights f(x, y) in metres      nass(site) → with standing water where the ground is lowest
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

// the heights as the planner hands them over (grund/entwuerfe/entw_lage.js): a grid of centimetres
export function mitBoden(site, f) {
  const K = GBFORM.kasten(site.boundary),
    schritt = Math.max(1, Math.ceil(Math.max(K[1] - K[0], K[3] - K[2]) / 110)),
    [x0, y0] = [Math.floor(K[0]) - 2, Math.floor(K[2]) - 2],
    nx = Math.ceil((K[1] + 2 - x0) / schritt) + 1,
    ny = Math.ceil((K[3] + 2 - y0) / schritt) + 1,
    z = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) z.push(Math.round(100 * f(x0 + i * schritt, y0 + j * schritt)));
  return { ...site, boden: { x0, y0, schritt, nx, ny, z } };
}
const RAUH = (x, y) => 0.12 * Math.sin(x / 7 + 1) * Math.cos(y / 9) + 0.06 * Math.sin(x / 3.1 + y / 4.3),
  ab = (y, a) => Math.max(0, -y - a),
  auf = (y, a) => Math.max(0, y - a);

// a plot with its house near the street and the garden behind it, to the north or (sued) to the south
function hinterm(b, t, o = {}) {
  const s = o.sued ? -1 : 1,
    hy = o.hy || 9,
    P = [[-b / 2, 0], [b / 2, 0], [b / 2, s * t], [-b / 2, s * t]]; // prettier-ignore
  return ENTMUSTER.baue({
    P: s > 0 ? P : P.slice().reverse(),
    haus: { x: 0, y: s * hy, b: Math.min(o.hb || 11, b - (o.eng ?? 6)), t: o.ht || 9, h: 7 },
    tuer: [0, s * (hy + (o.ht || 9) / 2)],
    vorne: [0, s * (hy - (o.ht || 9) / 2)],
    tor: [b / 2 - Math.min(3, b / 4), 0],
    strasse: [[-60, -s * 4], [60, -s * 4]], // prettier-ignore
    baeume: o.baeume || [],
    nachbarn: [[-b, s * hy, 10, 9], [b, s * hy, 10, 9]], // prettier-ignore
    dreh: o.dreh || 0,
  });
}
// 7,900 m², long and crooked, the house in the south, a river behind it
const lang = () => ENTMUSTER.baue({
  P: [[-34, -68], [-8, -80], [2, -62], [4, -42], [33, -46], [41, 24], [-6, 77], [-25, 76], [-28, 8]],
  haus: { x: 18.5, y: -33.5, b: 19, t: 16, h: 9.5 }, tuer: [9, -32], vorne: [28, -38], tor: [-33.8, -65.5], strasse: [[-58, -112], [-52, -20], [-57, 112]],
  bach: [[2, 146], [22, 86], [58, 34], [74, -20], [70, -90], [92, -146]],
  baeume: [[34, 12, 3, 8], [36, 2, 2.5, 6], [30, -20, 3.5, 9], [-26, 30, 4.5, 14], [-24, 62, 4, 12], [-14, -70, 3.5, 9], [26, 36, 3, 7]],
  nachbarn: [[-42, 20, 10, 16], [-44, 42, 9, 12], [22, -62, 12, 14]],
}); // prettier-ignore
// 25,000 m² round a hall
const werk = () => ENTMUSTER.baue({
  P: [[-100, -110], [96, -120], [110, 10], [60, 24], [-96, 20]], haus: { name: 'Halle', x: -58, y: -40, b: 48, t: 84, h: 9 }, tuer: [-34, -40], vorne: [-58, 2], tor: [-58, 21],
  strasse: [[-140, 30], [140, 30]], baeume: [[0, -20, 5, 14], [22, -60, 6, 16], [60, -30, 5, 13], [80, -90, 6, 15], [-10, -90, 4, 11], [40, -100, 5, 12], [90, -20, 4, 10]], dreh: 5,
}); // prettier-ignore

export const FELD = {
  // tiny
  'winzig': () => hinterm(5, 18, { sued: 1, hy: 6, hb: 5, ht: 8, eng: 0 }), // prettier-ignore
  'reihe-nord': () => hinterm(7, 26, { hb: 7, eng: 0 }),
  ...Object.fromEntries(ENTMUSTER.ORTE.map(o => [o.id, () => ENTMUSTER.ort(o.id)])),
  // small and middle ones on a slope: down to the south, up to the north, across
  'hang400-ab12': () => mitBoden(hinterm(16, 30, { sued: 1 }), (x, y) => -0.12 * ab(y, 14)),
  'hang400-auf15': () => mitBoden(hinterm(16, 30), (x, y) => 0.15 * auf(y, 14)),
  'hang600-quer15': () => mitBoden(hinterm(20, 32, { sued: 1 }), x => 0.15 * x),
  'hang800-ab25': () => mitBoden(hinterm(22, 40, { sued: 1 }), (x, y) => -0.25 * ab(y, 15)),
  'hang900-auf30': () => mitBoden(hinterm(24, 42), (x, y) => 0.3 * auf(y, 15)),
  'hang800-ab45': () => mitBoden(hinterm(22, 38, { sued: 1 }), (x, y) => -0.45 * ab(y, 15)),
  'hang1400-ab8': () => mitBoden(hinterm(28, 52, { sued: 1 }), (x, y) => -0.08 * ab(y, 14) + RAUH(x, y)),
  'hang1500-auf18': () => mitBoden(hinterm(30, 54), (x, y) => 0.18 * auf(y, 14) + RAUH(x, y)),
  // large ones, level
  'eben1800': () => hinterm(34, 54, { sued: 1, baeume: [[-9, -36, 3.4, 9]] }),
  'land3000': () => ENTMUSTER.baue({ P: [[-22, -66], [24, -64], [23, 0], [-23, 2]], haus: { x: -4, y: -14, b: 13, t: 10 }, tuer: [-4, -19], vorne: [-4, -9], tor: [2, 0.8], strasse: [[-60, 5], [60, 5]], baeume: [[-14, -40, 4, 11], [12, -50, 3.4, 9]], dreh: 20 }), // prettier-ignore
  'lang7900': lang,
  'halle25000': werk,
  'hof50000': () => ENTMUSTER.baue({ P: [[-120, -230], [110, -215], [105, 0], [-110, 5]], haus: { x: 10, y: -22, b: 18, t: 12 }, mehr: [{ name: 'Scheune', x: -24, y: -30, b: 14, t: 26, h: 9 }], tuer: [10, -28], vorne: [10, -16], tor: [0, 1], strasse: [[-200, 8], [200, 8]], baeume: [[-60, -120, 6, 17], [40, -90, 5, 14], [70, -180, 6, 16]], dreh: 12 }), // prettier-ignore
  'ohne-haus1200': () => ENTMUSTER.baue({ P: [[-15, -42], [16, -40], [15, 0], [-15, 1]], tor: [2, 0], strasse: [[-60, 4], [60, 4]], baeume: [[-8, -30, 3, 8]] }), // prettier-ignore
  'ohne-haus6000': () => ENTMUSTER.baue({ P: [[-35, -92], [38, -88], [36, 0], [-36, 2]], tor: [10, 0], strasse: [[-90, 4], [90, 4]], baeume: [[-20, -60, 4, 12], [22, -30, 3, 8]], dreh: 30 }), // prettier-ignore
  // large ones with hills and hollows
  'hang2500-ab15': () => mitBoden(hinterm(40, 66, { sued: 1 }), (x, y) => -0.15 * ab(y, 14) + RAUH(x, y)),
  'hang3000-quer20': () => mitBoden(hinterm(44, 72, { sued: 1 }), (x, y) => 0.2 * x + RAUH(x, y)),
  'hang5000-auf25': () => mitBoden(hinterm(56, 92), (x, y) => 0.25 * auf(y, 14) + 2 * RAUH(x, y)),
  'hang5000-ab35': () => mitBoden(hinterm(56, 92, { sued: 1 }), (x, y) => -0.35 * ab(y, 14) + 2 * RAUH(x, y)),
  'kuppe7900': () => mitBoden(lang(), (x, y) => 7 * Math.exp(-(((x - 3.5) / 30) ** 2 + ((y - 17) / 30) ** 2)) + RAUH(x, y)),
  'mulde7900': () => mitBoden(lang(), (x, y) => -5 * Math.exp(-(((y - 17) / 24) ** 2)) + 0.03 * (x + 34) + RAUH(x, y)),
  'terrassen4500': () => mitBoden(hinterm(50, 90, { sued: 1 }), (x, y) => [14, 36, 56].reduce((z, a) => z - 3 / (1 + Math.exp(-(-y - 16 - a) / 1.4)), RAUH(x, y))), // prettier-ignore
  'tal7600': () => mitBoden(
    ENTMUSTER.baue({ P: [[-34, 0], [34, 0], [40, -110], [-30, -118]].reverse(), haus: { x: 0, y: -14, b: 13, t: 10 }, tuer: [0, -19], vorne: [0, -9], tor: [10, 0], strasse: [[-70, 4], [70, 4]], bach: [[-60, -108], [0, -112], [60, -104]], baeume: [[-20, -46, 4, 12], [22, -70, 3.4, 9], [12, -100, 3, 8]] }),
    (x, y) => -Math.min(ab(y, 20) * 0.22, 12.5) - 0.01 * ab(y, 20) + RAUH(x, y)
  ), // prettier-ignore
  'huegel25000': () => mitBoden(werk(), (x, y) => 5 * Math.sin(x / 34 + 0.6) * Math.cos(y / 30) * Math.min(1, Math.hypot(x + 58, y + 40) / 90) + 4 * RAUH(x, y)), // prettier-ignore
}; // prettier-ignore

export const BODEN = {
  lehm: { art: 'lehm', ph: 6.5 },
  sand: { art: 'sand', ph: 5.5 },
  ton: { art: 'ton', ph: 7 },
  fels: { art: 'lehm', ph: 7.6, stein: true, kalk: true },
  moor: { art: 'moor', ph: 4.5, nass: 'grund' },
  nass: { art: 'ton', ph: 6.8, nass: 'stau' },
};
// water after a cloudburst, as the planner reads it from the maps of the states: here simply the lowest ground, or on a level plot a shallow dip in the far half
export function nass(site) {
  const b = site.boden,
    K = GBFORM.kasten(site.boundary),
    haus = site.buildings[0],
    P = [];
  if (b) {
    let [lo, m] = [1e9, null];
    for (let j = 0; j < b.ny; j++)
      for (let i = 0; i < b.nx; i++) {
        const [x, y] = [b.x0 + i * b.schritt, b.y0 + j * b.schritt];
        if (b.z[j * b.nx + i] < lo && GBFORM.abstand(site.boundary, x, y) > 4) [lo, m] = [b.z[j * b.nx + i], [x, y]];
      }
    if (m) P.push(m);
  } else {
    const m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
      h = haus ? haus.foot.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]) : [K[0], K[2]];
    P.push([m[0] + 0.45 * (m[0] - h[0]), m[1] + 0.45 * (m[1] - h[1])]);
  }
  if (!P.length) return site;
  const r = Math.min(9, 0.16 * Math.min(K[1] - K[0], K[3] - K[2])),
    kreis = (m, q) => Array.from({ length: 18 }, (_, i) => [m[0] + q * Math.sin((i / 18) * 2 * Math.PI), m[1] + q * Math.cos((i / 18) * 2 * Math.PI)].map(v => Math.round(v * 100) / 100)); // prettier-ignore
  return { ...site, nass: { jahre: 100, stand: '2026', flaechen: [{ ab: 0.1, umriss: kreis(P[0], r), loecher: [] }, { ab: 0.5, umriss: kreis(P[0], 0.5 * r), loecher: [] }] } }; // prettier-ignore
}
