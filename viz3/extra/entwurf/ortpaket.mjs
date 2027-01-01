// A plot of the test field as a packet of the planner, so that it can be opened in 3D and goes the way a real property goes (GRUND → ideenOrt → the engine).
//   node viz3/extra/entwurf/ortpaket.mjs                          → the names
//   node viz3/extra/entwurf/ortpaket.mjs vorgarten-nord > viz3/dist/planer/beispiele/vorgarten-nord.json     then …/planer/garten.html?beispiel=vorgarten-nord&gg
//   ortpaket(site, id, name)      → packet
import { KLEIN } from './klein.mjs';
import { GBFORM } from '../../src/gbau/gb_form.js';
const r2 = v => Math.round(v * 100) / 100;

export function ortpaket(site, id, name = id) {
  const P = site.boundary,
    X = P.map(p => p[0]),
    Y = P.map(p => p[1]),
    x0 = Math.floor(Math.min(...X)) - 20,
    y0 = Math.floor(Math.min(...Y)) - 20,
    nx = Math.ceil(Math.max(...X)) + 21 - x0,
    ny = Math.ceil(Math.max(...Y)) + 21 - y0,
    B = site.boden,
    // (the site knows its ground a few metres round the plot only: beyond that it goes on level)
    h = (x, y) => {
      if (!B) return 0;
      const i = Math.max(0, Math.min(B.nx - 1, x - B.x0)),
        j = Math.max(0, Math.min(B.ny - 1, y - B.y0));
      return B.z[j * B.nx + i];
    },
    z = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(h(x0 + i, y0 + j));
  // the fence round the plot, open at the gate; walls of the neighbours need none, but one more hurts nobody
  const n = P.length,
    zaun = [];
  if (site.gate)
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        t = ((site.gate[0] - a[0]) * (b[0] - a[0]) + (site.gate[1] - a[1]) * (b[1] - a[1])) / (L * L),
        d = Math.hypot(a[0] + t * (b[0] - a[0]) - site.gate[0], a[1] + t * (b[1] - a[1]) - site.gate[1]);
      if (d < 0.4 && t > 0 && t < 1)
        zaun.push({
          id: 'zaun' + i,
          typ: 'zaun',
          linie: [a, b],
          hoehe: 1,
          breite: 1.1,
          art: 'staketen',
          tor: r2(t * L),
        });
    }
  const haus = (foot, q) => ({
    typ: 'haus',
    grundriss: foot,
    traufe: Math.max(2.1, r2((q.h || 8) * 0.68)),
    first: q.h || 8,
    dach: (q.h || 8) < 3.4 ? 'flach' : 'sattel',
    az: 90,
    ...q.mehr,
  });
  return {
    v: 1,
    id: 'probe-' + id,
    name,
    ort: { lat: site.ort.lat, lon: site.ort.lon, land: 'DE', bundesland: 'TH', hoehe: 200, zeitzone: 'Europe/Berlin' },
    grenze: GBFORM.inhalt(P) < 0 ? P.slice().reverse() : P,
    gelaende: { x0, y0, schritt: 1, nx, ny, z },
    bestand: [
      ...site.buildings.map((b, i) => ({
        id: 'haus' + (i + 1),
        ...haus(b.foot, {
          h: b.h,
          mehr: {
            funktion: /schuppen/i.test(b.name)
              ? 'schuppen'
              : /laube/i.test(b.name)
                ? 'gartenhaus'
                : /garage/i.test(b.name)
                  ? 'garage'
                  : 'wohnhaus',
          },
        }),
        ...(i || !site.doors.length
          ? {}
          : {
              tueren: site.doors.map(d => ({
                x: d.x,
                y: d.y,
                art: d.art === 'terrasse' ? 'terrasse' : 'haustuer',
                b: d.art === 'terrasse' ? 1.8 : 1,
                h: 2.1,
              })),
            }),
      })),
      ...(site.trees || []).map((t, i) => ({
        id: 'baum' + (i + 1),
        typ: 'baum',
        x: t[0],
        y: t[1],
        krone: r2(2 * t[2]),
        hoehe: t[3],
        art: 'apfel',
      })),
      ...(site.belag || []).map((b, i) => ({ id: 'platz' + (i + 1), typ: 'platz', umriss: b.P, belag: 'platten' })),
      ...zaun,
    ],
    umgebung: {
      radius: 120,
      haeuser: (site.neigh || []).map((f, i) => ({
        id: 'n' + i,
        ...haus(f, { h: 8.5, mehr: { funktion: 'wohnhaus' } }),
      })),
      baeume: [],
      wege:
        (site.lane || []).length > 1
          ? [
              {
                typ: 'weg',
                linie: site.lane,
                breite: site.kleingarten ? 2.4 : 5,
                belag: site.kleingarten ? 'kies' : 'asphalt',
              },
            ]
          : [],
    },
    boden: { art: 'lehm', ph: 6.8 },
    ...(site.kleingarten && { kleingarten: { name: '' } }),
    quellen: [{ was: 'alles', von: 'erfunden', lizenz: 'frei', stand: '2026-12' }],
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const n = process.argv[2];
  if (!n) console.log(Object.keys(KLEIN).join(' '));
  else console.log(JSON.stringify(ortpaket(KLEIN[n](), n)));
}
