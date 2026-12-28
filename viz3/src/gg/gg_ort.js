// ===================== V56: this garden as the design engine reads a plot (GGORT, pure) =====================
// The engine that draws whole gardens (viz3/src/entwurf/, docs/features/entwurf.md) knows a plot as the general planner makes it of a packet (grund/grund_ideen.js ideenOrt): north is up,
// the ground, the ways and the hard places of today are said, the first door leads into the garden. Falko's garden is read by gg/gg_ideen.js site0(), in the coordinates of his drawing.
// Here is the way from the one to the other and back; the general planner's plot needs none of it.
//   GGORT.ort(s0, o)    site0() → the plot for the engine.  o: { nach(x, y), achse: heading of the drawing's „up“, hoehe(x, y) → m, land, lat, lon }
//   GGORT.ETWA, FOTOS   what the library's cards say and show of this plot
//   GGORT.heim(idee, o) an idea of the engine → the same in the drawing's coordinates.  o: { zurueck(x, y), achse }
import { GBFORM } from '../gbau/gb_form.js';
export const GGORT = (() => {
  // what the templates of the library come to on this plot as it is today: [€, hours of care a week] – the cards say it before anything is drawn (grund/entwurf_ein.js;
  // measured in the page by test/natur_vorlagen.py, which also takes the photos)
  const ETWA = {
    waldgarten: [16100, 3],
    haengematte: [10300, 1.5],
    skandinavisch: [22800, 2],
    naturgarten: [16800, 2],
    familiengarten: [13500, 2.5],
    wassergarten: [14200, 2.5],
    landhaus: [15900, 2.5],
    japanisch: [15700, 1.5],
    abendgarten: [17200, 2.5],
    tafelgarten: [22800, 3.5],
    modern: [20400, 3],
    mediterran: [21100, 2.5],
    selbstversorger: [28500, 5],
    rosengarten: [17900, 2.5],
    bauerngarten: [19400, 3.5],
  };
  const RATSCHER = { land: 'TH', lat: 50.4705, lon: 10.7797 }, // (as time/daynight.js)
    r2 = v => Math.round(v * 100) / 100 || 0,
    r4 = v => Math.round(v * 1e4) / 1e4 || 0,
    n360 = a => ((a % 360) + 360) % 360;
  // which door the garden is planned from: the house one lives in, its side towards the garden first; the sheds follow
  const TUEREN = ['bungalowS', 'bungalowN', 'holzhaus', 'washhouse', 'greenhouse', 'garage', 'werkstatt'],
    rang = d => TUEREN.indexOf(d.key) + 1 || 99;
  // the heights inside the border, a metre apart, in centimetres; level ground: null (as grund/entwuerfe/entw_lage.js boden)
  function boden(P, hoehe) {
    if (!hoehe) return null;
    const K = GBFORM.kasten(P),
      x0 = Math.floor(K[0]) - 2,
      y0 = Math.floor(K[2]) - 2,
      nx = Math.ceil(K[1] + 2 - x0) + 1,
      ny = Math.ceil(K[3] + 2 - y0) + 1,
      z = [];
    let steil = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(Math.round(100 * (hoehe(x0 + i, y0 + j) || 0)));
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        if (!GBFORM.drin(P, x0 + i, y0 + j)) continue;
        const a = z[j * nx + i];
        steil = Math.max(steil, Math.abs(z[j * nx + i + 1] - a), Math.abs(z[(j + 1) * nx + i] - a));
      }
    return steil > 2 ? { x0, y0, schritt: 1, nx, ny, z } : null;
  }
  function ort(s, { nach, achse = 0, hoehe = null, land = '', lat = 51, lon = 10 }) {
    const p = q => nach(q[0], q[1]).map(r2),
      L = P => P.map(p),
      mit = (q, n) => [...p(q), ...q.slice(n)],
      // what is given as a box of the drawing lies askew on the ground: the box round it
      kasten = t => {
        const E = L([[t[0], t[2]], [t[1], t[2]], [t[1], t[3]], [t[0], t[3]]]), // prettier-ignore
          K = GBFORM.kasten(E);
        // (a thin long thing would grow to a square: as long as it is, at its middle, one after the other)
        const l = Math.max(t[1] - t[0], t[3] - t[2]),
          b = Math.min(t[1] - t[0], t[3] - t[2]);
        if (l < 3 * b || l < 1.2) return [[...K.map(r2), t[4]]];
        const n = Math.ceil(l / Math.max(0.4, b)),
          quer = t[1] - t[0] > t[3] - t[2],
          h = Math.max(b, l / n) / 2;
        return Array.from({ length: n }, (_, i) => {
          const f = (i + 0.5) / n,
            m = p(quer ? [t[0] + l * f, (t[2] + t[3]) / 2] : [(t[0] + t[1]) / 2, t[2] + l * f]);
          return [r2(m[0] - h), r2(m[0] + h), r2(m[1] - h), r2(m[1] + h), t[4]];
        });
      },
      boundary = L(s.boundary),
      platz = (s.orte || []).find(o => o.k === 'bachplatz'),
      belag = [];
    if (platz) {
      // (the place at the brook is a court of planks beside the bridge)
      const c = p([platz.x, platz.y]),
        r = platz.r;
      belag.push({ id: 'bachplatz', art: 'terrasse', P: Array.from({ length: 12 }, (_, i) => [r2(c[0] + r * Math.cos((i * Math.PI) / 6)), r2(c[1] + r * Math.sin((i * Math.PI) / 6))]) }); // prettier-ignore
    }
    if (s.bridge && s.bridge.length > 2) belag.push({ id: 'bruecke', art: 'weg', P: L(s.bridge) });
    // the hedge and the shrubs that stand there stay: nothing is planted into them, no way leads through one
    const gruen = (s.busch || [])
      .map(q => [...p(q), q[2] * 0.7])
      .filter(q => GBFORM.drin(boundary, q[0], q[1]))
      .map(([x, y, r]) => [r2(x - r), r2(x + r), r2(y - r), r2(y + r), GBFORM.abstand(boundary, x, y) < 3 ? 'hecke' : 'strauch']) // prettier-ignore
      // … and so do the young trees
      .concat((s.young || []).map(q => p(q)).map(([x, y]) => [r2(x - 0.55), r2(x + 0.55), r2(y - 0.55), r2(y + 0.55), 'strauch'])); // prettier-ignore
    return {
      ...s,
      nord: 0,
      ort: { lat, lon },
      land,
      feld: true, // (meadows and a farm all round: the law of the state asks twice the distance of a hedge there)
      boundary,
      buildings: s.buildings.map(b => ({ ...b, foot: L(b.foot) })),
      // (the pavilion is an idea, not a plan: Falko, 23.12.2026 – what somebody says stands there already does: gbau/gb_vorhanden.js)
      reserve: (s.reserve || []).filter(r => /^da:/.test(r.key)).map(r => ({ ...r, foot: L(r.foot) })),
      paths: s.paths.map(L),
      bridge: null,
      bach: { ...s.bach, line: L(s.bach.line) },
      trees: s.trees.map(t => mit(t, 2)),
      busch: (s.busch || []).map(t => mit(t, 2)),
      young: (s.young || []).map(t => mit(t, 2)),
      klein: (s.klein || []).map(k => ({ ...k, P: L(k.P) })),
      things: [...(s.things || []).flatMap(kasten), ...gruen],
      doors: s.doors
        .map(d => {
          const [x, y] = p([d.x, d.y]),
            [ax, ay] = p([d.ax, d.ay]),
            tor = /^(garage|werkstatt)$/.test(d.key);
          return { ...d, haus: d.key, key: d.key.replace(/^bungalow[NS]$/, 'bungalow'), x, y, ax, ay, az: r2(n360((Math.atan2(ax - x, ay - y) * 180) / Math.PI)), art: tor ? 'tor' : rang(d) < 3 ? 'terrasse' : 'tuer' }; // prettier-ignore
        })
        .sort((a, b) => rang({ key: a.haus }) - rang({ key: b.haus })),
      gate: p(s.gate),
      lane: L(s.lane),
      neigh: s.neigh.map(L),
      fences: s.fences.map(L),
      orte: (s.orte || []).map(o => ({ ...o, x: p([o.x, o.y])[0], y: p([o.x, o.y])[1] })),
      belag: [...belag, ...(s.belag || []).map(b => ({ ...b, P: L(b.P) }))],
      wege: [...s.paths.map((w, i) => ({ id: 'weg' + (i + 1), L: L(w), b: s.pathW || 0.6, belag: 'erde' })), ...(s.wege || []).map(w => ({ ...w, L: L(w.L) }))], // prettier-ignore
      linien: [...s.fences.map((f, i) => ({ id: 'zaun' + (i + 1), typ: 'zaun', L: L(f), b: 0.05 })), ...(s.linien || []).map(z => ({ ...z, L: L(z.L) }))], // prettier-ignore
      da: (s.da || []).map(q => ({ ...q, P: L(q.P) })),
      boden: boden(boundary, hoehe),
      achse,
    };
  }
  // (what lies in an idea has its own frame: a place, a heading, and an outline in it)
  function heim(idee, { zurueck, achse = 0 }) {
    const dreh = it => {
      const [x, y] = zurueck(it.x, it.y);
      return { ...it, x: r4(x), y: r4(y), ...(Number.isFinite(it.az) ? { az: r4(n360(it.az - achse)) } : null) };
    };
    return { ...idee, items: (idee.items || []).map(dreh), pflanzen: (idee.pflanzen || []).map(dreh), eben: undefined };
  }
  return { ort, heim, RATSCHER, ETWA, FOTOS: true };
})();
