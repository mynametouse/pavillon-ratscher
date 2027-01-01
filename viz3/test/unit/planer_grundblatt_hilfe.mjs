// what the tests of the printed sheet „Das Grundstück“ share (planer_grundblatt.test.mjs, ../planer_grundblatt.py): invented properties of every kind, and their sheets as the folder prints them
//   node --no-warnings viz3/test/unit/planer_grundblatt_hilfe.mjs → { namen: whose the sheets are, deutsch, englisch: { html: one document with all of them, breit: how wide the layout takes every word on the maps for }, passe: the function that makes them fit in another typeface }
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
globalThis.window = globalThis;
const S = '../../src/';
const { ENTWMUSTER } = await import(S + 'grund/entwuerfe/entw_muster.js');
const { KLIMA } = await import(S + 'grund/klima/klima.js');
const { LAGEBLATT } = await import(S + 'grund/karte/lage_blatt.js');
const { LAND } = await import(S + 'grund/karte/laender.js');
const { UEBERSETZER } = await import(S + 'grund/sprache/uebersetzer.js');
const { GGPAPIERGRUND: G } = await import(S + 'gg/gg_papier_grund.js');
const { GGPAPIERBLATT } = await import(S + 'gg/gg_papier_blatt.js');

export const Q = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]; // prettier-ignore
export const haus = (P, hoehe = 8, o = {}) => ({ id: 'haus-1', typ: 'haus', grundriss: P, traufe: hoehe, first: hoehe, dach: 'flach', funktion: 'wohnhaus', ...o }); // prettier-ignore
// 20 × 40 metres, level, the street in the north
export function paket(o = {}, h = () => 0) {
  const z = [];
  for (let j = 0; j < 71; j++) for (let i = 0; i < 71; i++) z.push(Math.round(100 * h(i - 35, j - 35)));
  return {
    v: 1, id: 'test-muster', name: 'Mustergarten', ort: { lat: 52.5, lon: 13.4, land: 'DE', bundesland: 'BE', hoehe: 0 }, grenze: Q(-10, -20, 20, 40),
    gelaende: { x0: -35, y0: -35, schritt: 1, nx: 71, ny: 71, z }, bestand: [], quellen: [],
    umgebung: { haeuser: [], wege: [{ typ: 'weg', linie: [[-60, 24], [60, 24]], breite: 6 }], baeume: [], linien: [], wasser: [], flaechen: [] }, ...o,
  }; // prettier-ignore
}
// small and large, narrow and wide, level and steep
export const FELD = {
  ...Object.fromEntries(Object.entries(ENTWMUSTER.ORTE).map(([k, o]) => [k, o.paket()])),
  leer: paket(),
  hang: paket({ bestand: [haus(Q(-5, 5, 10, 8)), { typ: 'baum', x: 0, y: -10, krone: 6, hoehe: 8, art: 'apfel' }] }, (x, y) => 0.2 * y),
  schmal: paket({ bestand: [haus(Q(-8.7, 5, 18.2, 10))] }),
  winzig: paket({ grenze: Q(-3, -4, 6, 8) }),
  weit: paket({ grenze: [[-30, -8], [31, -9], [30, 9], [-30, 8]] }),
  riesig: paket({ grenze: Q(-140, -120, 300, 260) }),
}; // prettier-ignore
// … and all that can be said of one
export const VIEL = {
  ...Object.fromEntries(
    Object.keys(LAND.NAME).map((land, i) => [
      'Land ' + land,
      paket({ ort: { lat: 47.6 + i * 0.45, lon: 10, land: 'DE', bundesland: land, hoehe: 0 }, bestand: [haus(Q(-5, 5, 10, 8)), { typ: 'baum', x: 0, y: -10, krone: 6, hoehe: 8, art: 'apfel' }, { typ: 'hecke', linie: [[-9, -19], [9, -19]], breite: 0.8, hoehe: 1.8 }] }, (x, y) => 0.03 * x),
    ])
  ),
  alles: paket(
    {
      bestand: [
        haus(Q(-5, 3, 10, 8), 8, { dach: 'sattel', traufe: 5, first: 9, tueren: [{ x: 0, y: 3, art: 'terrasse' }, { x: 2, y: 11, art: 'haus' }] }),
        haus(Q(7, 12, 2.6, 5.5), 2.6, { id: 'haus-2', funktion: 'garage' }), haus(Q(-9.6, -19.6, 2, 1.8), 2.2, { id: 'haus-3', funktion: 'schuppen' }),
        { typ: 'baum', x: -6, y: -8, krone: 6, hoehe: 7, art: 'apfel' }, { typ: 'baum', x: 6, y: -15, krone: 9, hoehe: 16, art: 'erle' }, { typ: 'strauch', x: 8, y: -2, krone: 2, hoehe: 2 },
        { typ: 'hecke', linie: [[-9.5, -4], [-9.5, 12]], breite: 0.8, hoehe: 1.8 }, { typ: 'mauer', linie: [[-9, -14], [2, -14]], breite: 0.3, hoehe: 0.9 }, { typ: 'weg', linie: [[0, 20], [6, 12], [6, 0], [0, -12]], breite: 1.4 },
      ],
      boden: { art: 'Lehmboden', ph: 7 },
      nass: { jahre: 100, stand: '2026-12-28', flaechen: [{ ab: 0.1, umriss: Q(1, -12, 8, 6) }, { ab: 0.3, umriss: Q(3, -10, 3, 2) }] },
      schutz: { stand: '2026-12-28', gebiete: [{ art: 'lsg', name: 'Musteraue', anteil: 1 }, { art: 'usg', name: 'Musterbach', anteil: 0.3, flaechen: [{ umriss: Q(-10, -20, 20, 12) }] }, { art: 'wsg', zone: 'III', name: 'Musterquelle', anteil: 1 }], fehlt: [] },
      bplan: { stand: '2026-12-28', plaene: [{ art: 'voll', nr: '12', name: 'Am Anger', jahr: 1998, anteil: 1 }] },
    },
    (x, y) => 0.09 * y + 0.03 * x
  ),
  verein: paket({ kleingarten: { name: 'Morgentau', stand: '2026-12-30' }, grenze: Q(-7, -12, 14, 24), bestand: [haus(Q(-3, 5, 5, 4), 3, { funktion: 'laube' }), { typ: 'baum', x: 0, y: -7, krone: 4, hoehe: 5, art: 'kirsche' }, { typ: 'hecke', linie: [[-6.6, -11], [-6.6, 11]], breite: 0.7, hoehe: 1.2 }] }),
  sued: paket({ ort: { lat: -33.9, lon: 18.4, land: 'ZA', hoehe: 0 }, bestand: [haus(Q(-5, 5, 10, 8))], boden: null }),
}; // prettier-ignore

// German → English as the page of the 3D garden has it (sprache.js), the small table first; offen: what nobody has translated
export const offen = new Set();
export const englisch = (() => {
  let u = null;
  const lies = n => JSON.parse(readFileSync(new URL(`${S}grund/sprache/en/${n}`, import.meta.url), 'utf8')),
    alle = () => readdirSync(new URL(S + 'grund/sprache/en/', import.meta.url)).filter(n => n.endsWith('.json'));
  return t =>
    (u = u || UEBERSETZER.baue({ ...Object.assign({}, ...alle().map(lies)), ...lies('klein.json') }, { offen }))(t);
})();
// (the sun is counted for a tenth to half a second: once for each property)
const GRUND = new WeakMap();
export function grund(p, o = null) {
  if (!o && GRUND.has(p)) return GRUND.get(p);
  const g = LAGEBLATT.aus(p, { klima: KLIMA.schaetze(p.ort), boden: p.boden || null, ...o });
  if (!o) GRUND.set(p, g);
  return g;
}
// the folder of a garden nobody has planned anything in
export function heft(p, o = {}, g = grund(p)) {
  const D = {
    name: p.name, entwurf: 'A', titel: '', tag: '2026-12-31', grenze: p.grenze, haus: [], alt: { flaechen: [], wege: [], linien: [] }, baeume: [], dinge: [], gehoelze: [], arten: {},
    einkauf: { eur: 0, fracht: '', gruppen: [] }, bestellen: {}, jahre: [], umbau: [], heute: 2026, leute: 2, summe: { eur: 0, eigen: 0, std: 0 }, hinweise: [], hoehen: [], quellen: [], boden: null, grund: g,
  }; // prettier-ignore
  return GGPAPIERBLATT.heft(D, GGPAPIERBLATT.entwurf(D, { ohne: true }), {}, o);
}

// many of these sheets below each other, everything else of the folders left out
function buch(P, u, o) {
  const H = Object.values(P).map(([p, g]) => heft(p, o, u ? { ...g, u } : g)),
    L = H.map((h, i) => /<section class="blatt lage"[\s\S]*?<\/section>(?=\s*(?:<section class="blatt|<template))/.exec(h)[0].replace(/(id="|url\(#)gp-lage/g, `$1gp-lage${i}`)), // prettier-ignore
    breit = {};
  for (const h of L)
    for (const [, mehr, t] of h.matchAll(/<text ([^>]*)>([^<]+)</g)) breit[(/font-weight="600"/.test(mehr) ? 'fett ' : '') + t] = G.breit(t, /font-weight="600"/.test(mehr)); // prettier-ignore
  return { html: H[0].slice(0, H[0].indexOf('<section class="blatt')) + L.join('\n') + '</body></html>', breit };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lies = n => JSON.parse(readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')),
    P = { ...FELD, ...VIEL },
    o = { schrift: '/planer/schrift/schrift.css' };
  for (const n of ['eben', 'hang', 'l-form', 'schrebergarten']) P['Beispiel ' + n] = lies(n);
  for (let i = 1; i < 11; i++) P['Zufall ' + i] = ENTWMUSTER.zufall(i);
  for (const k in P) P[k] = [P[k], grund(P[k])];
  console.log(
    JSON.stringify({
      namen: Object.keys(P),
      deutsch: buch(P, null, o),
      englisch: buch(P, englisch, o),
      passe: String(G.passe),
    })
  );
}
