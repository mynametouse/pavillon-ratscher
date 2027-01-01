// the invented properties of the acceptance (abnahme.py, gutachten.py): small to large, level to steep, dry to wet – none of them is anybody's.
//   node abnahme_orte.mjs            → their names
//   node abnahme_orte.mjs <name>     → the packet
// Beside the ones drawn here every plot of the test field (viz3/extra/entwurf/gelaende.mjs: hang800-ab45, land3000 …): the numbers are taken there, here one looks at the same plot in 3D.
import { readFileSync } from 'node:fs';
import { FELD } from '../../viz3/extra/entwurf/gelaende.mjs';
import { ENTWMUSTER } from '../../viz3/src/grund/entwuerfe/entw_muster.js';
const hoehen = (p, h) => {
  const g = p.gelaende;
  g.z = g.z.map((_, i) => Math.round(100 * h(g.x0 + (i % g.nx) * g.schritt, g.y0 + Math.floor(i / g.nx) * g.schritt)));
  return p;
};
const kreis = (x, y, r, n = 20) =>
  Array.from({ length: n }, (_, i) => [
    +(x + r * Math.cos((i / n) * 2 * Math.PI)).toFixed(2),
    +(y + r * Math.sin((i / n) * 2 * Math.PI)).toFixed(2),
  ]);
const O = Object.fromEntries(Object.entries(ENTWMUSTER.ORTE).map(([k, v]) => [k, () => v.paket()]));
// a hollow behind the house, 0.9 m deep and wet after a cloudburst; clay
O.mulde = () => {
  const p = hoehen(O.hof(), (x, y) => -0.9 * Math.exp(-((x - 4) ** 2 + (y + 16) ** 2) / 90));
  p.id = 'abnahme-mulde';
  p.name = 'Garten mit Senke';
  p.nass = { flaechen: [{ ab: 0.3, umriss: kreis(4, -16, 6), loecher: [] }, { ab: 0.1, umriss: kreis(4, -16, 9), loecher: [] }] };
  return p;
};
// 7,900 m², a hill in the middle of its garden
O.gross = () => {
  const p = O.hof(),
    P = [[-42, 30], [46, 34], [52, -58], [-36, -62]], // prettier-ignore
    x0 = -62,
    y0 = -82,
    nx = 135,
    ny = 137;
  p.id = 'abnahme-gross';
  p.name = 'Großes Grundstück am Hügel';
  p.grenze = P;
  p.gelaende = { x0, y0, schritt: 1, nx, ny, z: Array(nx * ny).fill(0) };
  p.bestand = p.bestand.filter(d => d.typ === 'haus' || d.typ === 'baum');
  return hoehen(p, (x, y) => 5 * Math.exp(-((x - 14) ** 2 + (y + 34) ** 2) / 620) - 0.03 * (y - 10));
};
// ---------------- a plot of the test field as a packet ----------------
const cm = v => Math.round(v * 100) / 100,
  paare = P => P.map(p => [cm(p[0]), cm(p[1])]);
// the ground on a grid of a metre, 24 m beyond the border: the field knows it two metres beyond, from there on it goes on as it was going
function gelaende(site) {
  const X = site.boundary.map(p => p[0]),
    Y = site.boundary.map(p => p[1]),
    [x0, y0] = [Math.floor(Math.min(...X)) - 24, Math.floor(Math.min(...Y)) - 24],
    [nx, ny] = [Math.ceil(Math.max(...X)) + 25 - x0, Math.ceil(Math.max(...Y)) + 25 - y0],
    G = site.boden,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    h = (x, y) => {
      const u = klemm((x - G.x0) / G.schritt, 0, G.nx - 1.001),
        v = klemm((y - G.y0) / G.schritt, 0, G.ny - 1.001),
        i = u | 0,
        j = v | 0,
        [a, b, k] = [u - i, v - j, j * G.nx + i];
      return (G.z[k] * (1 - a) + G.z[k + 1] * a) * (1 - b) + (G.z[k + G.nx] * (1 - a) + G.z[k + G.nx + 1] * a) * b;
    },
    z = [];
  if (!G) return { x0, y0, schritt: 1, nx, ny, z: Array(nx * ny).fill(0) };
  const [rx, ry] = [G.x0 + (G.nx - 1) * G.schritt, G.y0 + (G.ny - 1) * G.schritt];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [x, y] = [x0 + i, y0 + j],
        [u, v] = [klemm(x, G.x0, rx), klemm(y, G.y0, ry)],
        [dx, dy] = [x - u, y - v],
        d = Math.hypot(dx, dy);
      z.push(Math.round(h(u, v) + (d ? ((h(u, v) - h(u - (4 * dx) / d, v - (4 * dy) / d)) / 4) * 14 * (1 - Math.exp(-d / 14)) : 0))); // prettier-ignore
    }
  return { x0, y0, schritt: 1, nx, ny, z };
}
function ausFeld(id) {
  const site = FELD[id](),
    haus = (b, i) => {
      const [halle, neben] = [b.name === 'Halle', b.key !== 'haus'];
      return {
        id: 'haus' + (i + 1),
        typ: 'haus',
        name: b.name,
        funktion: halle ? 'halle' : neben ? (b.h > 5 ? 'scheune' : 'schuppen') : 'wohnhaus',
        dach: halle ? 'flach' : 'sattel',
        sicher: 1,
        grundriss: paare(b.foot),
        ...(halle ? { traufe: b.h, first: b.h } : { traufe: cm(b.h * 0.62), first: cm(b.h * 1.12) }),
        tueren: site.doors.filter(d => d.key === b.key).map(d => ({ x: d.x, y: d.y, az: cm(((Math.atan2(d.ax - d.x, d.ay - d.y) * 180) / Math.PI + 360) % 360), art: d.art === 'terrasse' ? 'terrasse' : 'haustuer' })), // prettier-ignore
      };
    },
    // the side of the border the gate is in: a fence with a gate stands there, so everybody comes in where the field says
    K = site.boundary.map((a, i) => [a, site.boundary[(i + 1) % site.boundary.length]]),
    weit = (p, a, b) => {
      const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2,
        t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2));
      return { d: Math.hypot(a[0] + t * (b[0] - a[0]) - p[0], a[1] + t * (b[1] - a[1]) - p[1]), s: t * Math.sqrt(l2) };
    },
    tor = site.gate && K.map(k => ({ k, ...weit(site.gate, ...k) })).sort((a, b) => a.d - b.d)[0];
  return {
    v: 1,
    id: 'feld-' + id,
    name: id,
    ort: { lat: 51, lon: 11, land: 'DE', bundesland: 'BY', hoehe: 320, zeitzone: 'Europe/Berlin' },
    grenze: paare(site.boundary),
    gelaende: gelaende(site),
    bestand: [
      ...site.buildings.map(haus),
      ...site.trees.map((t, i) => ({ id: 'baum' + (i + 1), typ: 'baum', x: cm(t[0]), y: cm(t[1]), krone: cm(2 * t[2]), hoehe: t[3], art: ['apfel', 'linde', 'ahorn', 'birke'][i % 4] })), // prettier-ignore
      ...(tor ? [{ id: 'zaun1', typ: 'zaun', linie: paare(tor.k), hoehe: 1.1, art: 'holz', tor: cm(tor.s) }] : []),
      ...(site.wege || []).map((w, i) => ({ id: 'weg' + (i + 1), typ: 'weg', linie: paare(w.L), breite: w.b, belag: 'platten' })), // prettier-ignore
      ...(site.belag || []).map((b, i) => ({ id: 'flaeche' + (i + 1), typ: 'flaeche', art: b.art, umriss: paare(b.P) })),
      ...(site.bach && site.bach.line && site.bach.line.length ? [{ id: 'bach', typ: 'wasser', art: 'bach', linie: paare(site.bach.line), breite: site.bach.w || 1.2 }] : []), // prettier-ignore
    ],
    umgebung: {
      radius: 120,
      haeuser: site.neigh.map((n, i) => ({ id: 'n' + i, typ: 'haus', grundriss: paare(n), traufe: 4.4, first: 7.8, dach: 'sattel', funktion: 'wohnhaus' })), // prettier-ignore
      baeume: [],
      wege: (site.lane || []).length > 1 ? [{ typ: 'weg', linie: paare(site.lane), breite: 5, belag: 'asphalt' }] : [],
    },
    boden: { art: 'lehm', ph: 6.6 },
    quellen: [{ was: 'alles', von: 'erfunden', lizenz: 'frei', stand: '2026-12' }],
  };
}
for (const id of Object.keys(FELD)) O[id] ||= () => ausFeld(id);
// the planner's own examples, the ones a visitor opens first
for (const b of ['eben', 'hang', 'l-form', 'schrebergarten'])
  O['beispiel-' + b] = () => JSON.parse(readFileSync(new URL(`../../viz3/planer/beispiele/${b}.json`, import.meta.url), 'utf8')); // prettier-ignore
const n = process.argv[2];
if (!n) console.log(Object.keys(O).join(' '));
else if (!O[n]) throw new Error('no such plot: ' + n);
else console.log(JSON.stringify(O[n]()));
