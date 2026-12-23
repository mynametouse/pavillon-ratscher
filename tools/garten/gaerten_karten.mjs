// The pictures on the cards of the gardens to feel at home in (viz3/src/gbau/gb_ideen_gaerten.js, shelf „Ideen“), in viz3/extra/natur-ideen/dist/gaerten/:
//   node tools/garten/gaerten_karten.mjs                 the plan of each garden, drawn by the generator on the plot at its real place → <id>.svg
//                                                        (a card shows it as long as its garden has no photos), and what the card says about price and lights
//   node tools/garten/gaerten_karten.mjs --fotos ORDNER  takes over the photos of the browser test (viz3/test/natur_gaerten.py → out/natur_gaerten/karten/,
//                                                        <id>-tag.jpg and <id>-abend.jpg) and marks these gardens with `bild: true`; v25-stimmig: also
//                                                        the photo of each style (viz3/test/v25_stimmig.py → stil-<id>.jpg, gbau/gb_ideen_daten.js)
// Run it again when the generator, the catalogue's free types or the seeds (`beste`) have changed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const V = new URL('../../viz3/', import.meta.url),
  ZIEL = fileURLToPath(new URL('extra/natur-ideen/dist/gaerten/', V)),
  DATEN = fileURLToPath(new URL('src/gbau/gb_ideen_gaerten.js', V)),
  M = f => import(new URL('src/' + f, V)),
  { GBGAERTEN } = await M('gbau/gb_ideen_gaerten.js');
// a line of an entry, put in or replaced
const setze = (s, id, feld, wert) => {
  const i = s.indexOf(`    id: '${id}',\n`),
    e = s.indexOf('\n  },', i),
    alt = s.slice(i, e),
    zeile = `    ${feld}: ${wert},\n`,
    da = new RegExp(`    ${feld}: [^\\n]*\\n`);
  return (
    s.slice(0, i) +
    (da.test(alt) ? alt.replace(da, zeile) : alt.replace(/(    zeig: [^\n]*\n)/, '$1' + zeile)) +
    s.slice(e)
  );
};
fs.mkdirSync(ZIEL, { recursive: true });
let daten = fs.readFileSync(DATEN, 'utf8');
const k = process.argv.indexOf('--fotos');
if (k > 0) {
  const von = process.argv[k + 1];
  for (const g of GBGAERTEN) {
    const P = ['tag', 'abend'].map(z => `${g.id}-${z}.jpg`);
    if (!P.every(p => fs.existsSync(path.join(von, p)))) continue;
    for (const p of P) fs.copyFileSync(path.join(von, p), path.join(ZIEL, p));
    daten = setze(daten, g.id, 'bild', 'true');
    console.log(g.id, P.map(p => Math.round(fs.statSync(path.join(ZIEL, p)).size / 1024) + ' KB').join(' · '));
  }
  const STILE = fileURLToPath(new URL('src/gbau/gb_ideen_daten.js', V)),
    { GBIDAT } = await M('gbau/gb_ideen_daten.js');
  let stile = fs.readFileSync(STILE, 'utf8');
  for (const g of GBIDAT.GESTALT) {
    const p = `stil-${g.id}.jpg`;
    if (!fs.existsSync(path.join(von, p))) continue;
    fs.copyFileSync(path.join(von, p), path.join(ZIEL, p));
    if (!g.bild)
      stile = stile.replace(
        new RegExp(`(\n      id: '${g.id}',\n      beste: [^\n]*\n      foto: [^\n]*\n)`),
        '$1      bild: true,\n'
      );
    console.log('Stil', g.id, Math.round(fs.statSync(path.join(ZIEL, p)).size / 1024) + ' KB');
  }
  fs.writeFileSync(STILE, stile);
} else {
  const { GBIDEEN: G } = await M('gbau/gb_ideen.js'),
    { GBIDBLICK } = await M('gbau/gb_ideen_blick.js'),
    { GPMODEL } = await M('gplan/gplan_model.js'),
    { GGDATEN } = await M('gg/gg_dinge_daten.js'),
    lies = f => JSON.parse(fs.readFileSync(new URL(f, V), 'utf8')),
    P = f => lies('extra/pflanzen/dist/gartenplaner/' + f),
    site = lies('test/unit/fixtures/garten_site_echt.json'),
    db = GPMODEL.index({ pflanzen: P('pflanzen.json'), regeln: P('regeln.json'), gilden: P('gilden.json') });
  await M('gbau/gb_innen.js');
  await M('gg/gg_szenen_dinge.js'); // (the corners' own things too, as in the page: without them another garden comes out)
  G.dinge = GGDATEN;
  for (const g of GBGAERTEN) {
    const i = G.erzeuge({ site, db, gestalt: g.id, seed: g.beste[0], zeit: 1e9 }),
      svg = G.skizze(i, site, { b: 300, quer: true, db }),
      etwa = [Math.round(i.kosten.alles / 100) * 100, GBIDBLICK.lichter(i)];
    fs.writeFileSync(path.join(ZIEL, g.id + '.svg'), svg);
    daten = setze(daten, g.id, 'etwa', `[${etwa.join(', ')}]`);
    console.log(g.id, g.beste[0], `${etwa[0]} €, ${etwa[1]} Lichter, ${Math.round(svg.length / 1024)} KB`);
  }
}
fs.writeFileSync(DATEN, daten);
