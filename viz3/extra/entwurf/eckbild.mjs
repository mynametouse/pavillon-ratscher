// The ready-made corners as they look from above, for the drawing of a design (viz3/src/entwurf/entwurf_eckbild.js). The drawing is made where the building kit is not loaded,
// so its measures are written down once: node viz3/extra/entwurf/eckbild.mjs writes the file, … --pruefe says whether it is still right (viz3/test/unit/entwurf_gross.test.mjs).
import fs from 'fs';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';
import { ENTECKEN } from '../../src/entwurf/entwurf_ecken.js';
const ZIEL = new URL('../../src/entwurf/entwurf_eckbild.js', import.meta.url),
  r1 = v => Math.round(v * 10) / 10,
  BODEN = {
    mulch: '#c3a27c',
    kies: '#e4d9c0',
    splitt: '#dad3c4',
    platten: '#d9d2c6',
    holz: '#cda477',
    gras: '#b9d587',
  },
  BEET = { stauden: '#c98aa6', graeser: '#c3bd80', praerie: '#d3a455', rosen: '#dc97a8', kraeuter: '#a08fc4', bauern: '#dd8f86', falter: '#b47fc0', schatten: '#7fa57f', waldboden: '#7a9c6c', gemuese: '#8fae5a' }, // prettier-ignore
  // what a thing is made of, by its name
  FARBE = [
    [/feuer|glut|grill/, '#d9662f'],
    [/teich|wasser|traenke|zuber|brunnen/, '#7db7d8'],
    [/teppich|decke|kissen|picknick|tuch|zelt|haengematte|sonnensegel/, '#c96a5a'],
    [/leinwand|tafel|schirm/, '#f1ece1'],
    [/stein|fels|mauer|platte/, '#aaa49a'],
    [/blume|hortensie|strauss|kuebel|topf|kraut|salbei|lavendel|margerite/, '#b57fb0'],
    [/stroh|heu/, '#dcc07a'],
    [/laterne|kerze|licht|fackel|lampe/, '#f0c65a'],
  ];
const farbe = t => (FARBE.find(([w]) => w.test(`${t.typ} ${t.d || ''}`)) || [0, '#a97c50'])[1];
function bild(id, g) {
  const voll = GBSZENEN.baue(id, { g: Math.max(0, g), k: 0 }),
    L = voll && g < 0 ? ENTECKEN.kern(voll) : voll;
  if (!L) return null;
  const aus = [];
  for (const t of L.teile) {
    if (/^(lichterkette|leitung)/.test(t.typ) || t.ufer) continue;
    const a = (t.w * Math.PI) / 180;
    if (t.frei) {
      const zu = t.o.f.zu !== false && !t.o.f.b,
        P = zu ? GBFORM.kurve(t.o.f.p, true, 0.6) : GBFORM.umriss(t.o.f);
      let Q = P.map(p => [
        t.x + p[0] * Math.cos(a) + p[1] * Math.sin(a),
        t.y - p[0] * Math.sin(a) + p[1] * Math.cos(a),
      ]);
      while (Q.length > 16) Q = Q.filter((_, i) => i % 2 === 0);
      const f = /^(weg|platz)/.test(t.typ) ? BODEN[t.o.belag] || BODEN.kies : /^teich/.test(t.typ) ? '#7db7d8' : /^wiese/.test(t.typ) ? '#cfdd92' : /^rasen/.test(t.typ) ? '#b3d487' : /^beet/.test(t.typ) ? BEET[t.o.pflanzung] || BEET.stauden : /^huegel/.test(t.typ) ? '#9ec573' : '#8d9a7c'; // prettier-ignore
      aus.push([f, ...Q.flatMap(p => p.map(r1))]);
    } else if (t.hx > 0.12 || t.hy > 0.12)
      aus.push([farbe(t), r1(t.x), r1(t.y), r1(2 * t.hx), r1(2 * t.hy), Math.round(t.w) % 360]);
  }
  return { r: r1(L.r), teile: aus, pflanzen: L.pflanzen.map(p => [r1(p.x), r1(p.y)]) };
}
const T = {};
for (const id of [...ENTECKEN.LISTE.map(e => e.id), 'schaeferwagen']) {
  const B = [bild(id, 0), bild(id, 1), ...(ENTECKEN.KERN[id] ? [bild(id, -1)] : [])];
  if (B[0]) T[id] = B;
}
const text = `// ===================== entwurf 18: the ready-made corners from above (ENTECKBILD, data) =====================
// written by viz3/extra/entwurf/eckbild.mjs from gbau/gb_szenen_daten.js – do not change by hand
// { id: [small, middle, only what it is about] }, each { r, teile: [[colour, x, y, w, d, turn] or [colour, x, y, x, y, …] (an outline)], pflanzen: [[x, y]] }; x to the right, y ahead, metres
export const ENTECKBILD = {
${Object.entries(T)
  .map(([id, B]) => `  '${id}': ${JSON.stringify(B)},`)
  .join('\n')}
};
`;
if (process.argv.includes('--pruefe')) {
  const gut = fs.readFileSync(ZIEL, 'utf8') === text;
  console.log(gut ? 'entwurf_eckbild.js stimmt' : 'entwurf_eckbild.js ist alt: node viz3/extra/entwurf/eckbild.mjs');
  process.exit(gut ? 0 : 1);
}
fs.writeFileSync(ZIEL, text);
console.log(Object.keys(T).length, 'Ecken', Math.round(text.length / 1024), 'KB');
