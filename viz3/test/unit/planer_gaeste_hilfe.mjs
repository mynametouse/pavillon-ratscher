// what the tests of guests on any property share (planer_gaeste*.test.mjs): a property of the examples or an invented one, its houses with their doors, and the world of a party on it – as gg/gg_gaeste_welt.js
// reads it from the page, but worked out from the packet: the walls, hedges, fences and trunks are the colliders of grund/welt/haeuser.js and linien.js
import { readFileSync } from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ortVon } from '../../src/grund/grund_ort.js';
import { BAUHAUS } from '../../src/grund/bau/bau_haus.js';
import { ENTWMUSTER } from '../../src/grund/entwuerfe/entw_muster.js';
import { HAUSREIN } from '../../src/grund/welt/haus_rein.js';
import { gaesteOrt } from '../../src/grund/welt/gaeste_rein.js';
import { GBGAORT as ORT } from '../../src/gbau/gb_gaeste_ort.js';
import { GBGAPLATZ as PL } from '../../src/gbau/gb_gaeste_platz.js';
export const BEISPIELE = ['eben', 'hang', 'l-form'];
// name: one of the examples, one of ENTWMUSTER.ORTE, a seed, or a packet
export function paket(name) {
  const o =
      typeof name === 'object'
        ? name
        : typeof name === 'number'
          ? ENTWMUSTER.zufall(name)
          : BEISPIELE.includes(name)
            ? JSON.parse(readFileSync(new URL(`../../planer/beispiele/${name}.json`, import.meta.url), 'utf8'))
            : ENTWMUSTER.ORTE[name].paket(),
    l = GRUND.lies(o);
  if (!l.paket) throw new Error(name + ': ' + l.fehler.join(' '));
  return l.paket;
}
const ecken = q => {
  const d = q[9],
    f = (u, v) => [d.cx + u * d.c - v * d.s, d.cy + u * d.s + v * d.c];
  return [f(q[0], q[2]), f(q[1], q[2]), f(q[1], q[3]), f(q[0], q[3])];
};
const als = (P, art) => Object.assign(P, { art });
// o: { sitze: [{ x, y, yaw, gr }], orte } what a draft has put there; hoehe: another ground than the packet's
export function welt(name, o = {}) {
  const p = paket(name),
    h = o.hoehe || GRUND.hoehe(p),
    pt = {
      ...p,
      bestand: p.bestand.map(d => {
        if (d.typ !== 'haus' || d.tueren) return d;
        const T = BAUHAUS.netz(d, { hoehe: h, paket: p, land: p.ort.land, fein: false }).daten.tueren || [];
        return T.length ? { ...d, tueren: T } : d;
      }),
    },
    S = ortVon(p),
    U = p.umgebung || {},
    tor = S.ankunft.tor,
    zu = [];
  // (open where the visitor comes in, as BAUFEST opens them)
  const offen = P => Math.hypot(P.reduce((s, q) => s + q[0], 0) / 4 - tor[0], P.reduce((s, q) => s + q[1], 0) / 4 - tor[1]) > 0.75; // prettier-ignore
  const fein = L =>
    L.slice(1).flatMap((b, i) => {
      const a = L[i],
        n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6));
      return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }).concat([L[L.length - 1]]); // prettier-ignore
  const band = (d, b, art) => {
    for (const q of HAUSREIN.mauer(fein(d.linie), b, () => 0, 1)) {
      const P = ecken(q);
      if (offen(P)) zu.push(als(P, art));
    }
  };
  for (const d of [...p.bestand, ...(U.haeuser || []), ...(U.linien || [])])
    if (d.grundriss)
      zu.push(
        als(
          d.grundriss.map(q => q.slice(0, 2)),
          'haus'
        )
      );
    else if (d.typ === 'hecke') band(d, (d.breite || 0.8) * 0.7, 'hecke');
    else if (d.typ === 'mauer') band(d, d.breite || 0.3, 'mauer');
    else if (d.typ === 'zaun') band(d, 0.12, 'zaun');
  for (const t of S.trees) zu.push(PL.kreis(t[0], t[1], 0.18));
  const K = S.garden.map(q => h(q[0], q[1])),
    G = gaesteOrt(pt, S, { hoehe: Math.max(...K) - Math.min(...K) > 0.2 ? h : null, tore: o.tore || [] }),
    W = { rand: S.garden, zu, zuF: null, teuer: [], wege: [], plaetze: [], sitze: [], orte: [], tisch: null, grill: null, achse: G.achse, klos: [], feuer: [], kino: null, haus: null, betten: 0, dach: [], baeume: S.trees.map(t => [t[0], t[1]]), bach: S.wasser }; // prettier-ignore
  ORT.hier(W, G);
  (o.sitze || []).forEach((q, i) =>
    W.sitze.push({ id: 's' + i, gr: 'g', plan: true, name: 'Sitzplatz', h: 0.45, z: 0, art: 'sitzen', ...q })
  );
  ORT.kommen(W, G);
  return { W, G, p, S, h };
}
