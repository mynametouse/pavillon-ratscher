// V43: the garden of today for the proposals (gbau/gb_vor.js) without a browser – the garden's real place in the coordinates of its drawing (fixtures/garten_site_echt.json), the workshop as
// the open lean-to it is today, today's garage where a proposal puts it.   umgebung(best) → { U, site, rein }      zeige(id, v) → all that is shown for it, in order
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GBVOR } from '../../src/gbau/gb_vor.js';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SITE = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/garten_site_echt.json'), 'utf8'));
const segD = (p, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    l2 = ux * ux + uy * uy,
    t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
  return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
};
export const bach = (x, y) => {
  let d = Infinity;
  const L = SITE.bach.line;
  for (let i = 0; i + 1 < L.length; i++) d = Math.min(d, segD([x, y], L[i], L[i + 1]));
  return d;
};
export const UNTERSTAND = [[-5.6, -28.5], [1.2, -28.5], [1.2, -26], [-5.6, -26]]; // prettier-ignore
const viereck = (m, h, a = 2) => {
  const r = (h * Math.PI) / 180,
    c = Math.cos(r),
    s = Math.sin(r);
  return [[-a, -a], [a, -a], [a, a], [-a, a]].map(([x, y]) => [m[0] + x * c + y * s, m[1] - x * s + y * c]); // prettier-ignore
};
export function umgebung(best = {}) {
  const g = best.garage && best.garage.m,
    B = SITE.buildings.filter(b => b.key !== 'werkstatt' && b.key !== 'garage'),
    garage = { key: 'garage', name: 'Garage', gen: 'der Garage', h: 2.4, foot: g ? viereck(g, best.garage.h) : [[0, 0], [4, 0], [4, 4], [0, 4]] }, // prettier-ignore
    bauten = [...B, { key: 'werkstatt', name: 'Werkstatt', gen: 'der Werkstatt', h: 2.4, foot: UNTERSTAND }, garage],
    dinge = SITE.klein
      .filter(d => d.key !== 'h:zaun' && !(best.weg || []).includes(d.key))
      .map(d => (best.dinge && best.dinge[d.key] ? { key: d.key, name: d.name, P: viereck(best.dinge[d.key], 0, 0.4) } : d)); // prettier-ignore
  const site = {
    boundary: SITE.boundary,
    buildings: bauten,
    paths: SITE.paths,
    pathW: SITE.pathW,
    bridge: SITE.bridge,
    brook: bach,
    ditch: SITE.bach.ditch,
    wet: SITE.bach.wet,
    trees: SITE.trees,
  };
  const U = {
    grenze: SITE.boundary,
    bauten: bauten.map(b => ({ key: b.key, name: b.name, gen: b.gen, h: b.h, P: b.foot })),
    baeume: SITE.trees.map(t => ({ x: t[0], y: t[1], R: t[2] || 1.5, h: t[3] || 6, r: 0.14 + (t[3] || 6) * 0.014, name: 'dem Baum' })), // prettier-ignore
    straeucher: SITE.busch.map(t => ({ x: t[0], y: t[1], r: t[2], h: t[3] })),
    dinge: dinge.map(d => ({ name: d.name, P: d.P })),
    geplant: [],
    wege: SITE.paths.map(p => p.pts || p),
    bach,
    bruecke: SITE.bridge,
    boden: () => 0,
    nord: SITE.nord,
    sonne: (m, h) => GPSUN.sun(2026, m, 15, h),
  };
  return { U, site };
}
export const nach = (x, y) => [x, y],
  az = a => ((a % 360) + 360) % 360;
export function zeige(id, v = '', da = new Map()) {
  const K = GBVOR.kette(id, da, v),
    rein = { nach, az, da: {} },
    best = {},
    out = { K, best, items: [], pflanzen: [], fehlt: [], schilder: [], strahlen: [], teile: [] };
  for (const [q, w] of K) {
    rein.da[q] = w;
    const b = GBVOR.bestand(q, w, rein);
    if (b) for (const k of ['garage', 'dinge', 'umbau']) if (b[k]) best[k] = Object.assign(best[k] || {}, b[k]);
    if (b && b.weg) best.weg = [...(best.weg || []), ...b.weg];
  }
  const E = umgebung(best);
  rein.U = E.U;
  rein.da = {};
  for (const [q, w] of K) {
    rein.da[q] = w;
    const l = GBVOR.lege(q, w, rein);
    out.teile.push(l);
    for (const k of ['items', 'pflanzen', 'fehlt', 'schilder', 'strahlen']) out[k].push(...l[k]);
  }
  return Object.assign(out, E);
}
