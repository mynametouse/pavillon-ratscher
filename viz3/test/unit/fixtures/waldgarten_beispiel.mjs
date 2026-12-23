// v27-netz: the example garden of the forest garden's reckoning – what goes into GPWALD.rechne and what comes out (waldgarten_beispiel.json: { ein, aus, vergleich }).
//   node viz3/test/unit/fixtures/waldgarten_beispiel.mjs        writes the file anew after a change of gplan/gp_waldgarten*.js
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { GPWALD } from '../../../src/gplan/gp_waldgarten.js';
const HIER = path.dirname(fileURLToPath(import.meta.url)),
  lies = f => JSON.parse(fs.readFileSync(path.join(HIER, f), 'utf8')),
  PF = '../../../extra/pflanzen/dist/gartenplaner/';
export const SITE = lies('garten_site_echt.json');
export const ROH = {
  pflanzen: lies(PF + 'pflanzen.json'),
  regeln: lies(PF + 'regeln.json'),
  gilden: lies(PF + 'gilden.json'),
  wald: lies('waldgarten_mini.json'),
};
const pf = (key, id, x, y, alter = 0) => ({ key, id, x, y, alter });
// two apple trees with their island, a hazel, a bed: what somebody sets on his first evening
export const EIN = {
  jahr: 5,
  pflanzen: [
    pf('apfel1', 'apfel-rebella', -4, -8),
    pf('apfel2', 'apfel-rewena', 2, -9.5),
    pf('erbse1', 'erbsenstrauch', -7, -10.5),
    pf('goumi1', 'goumi', -1, -5.5),
    pf('johannis1', 'johannisbeere-schwarz', -2.2, -10.3),
    pf('johannis2', 'johannisbeere-schwarz', -0.6, -10.8),
    pf('beinwell1', 'beinwell-bocking-14', -5.4, -6.2),
    pf('hasel1', 'hasel', -9, -14),
    pf('baerlauch1', 'baerlauch', -8.6, -13),
    pf('baerlauch2', 'baerlauch', -9.4, -13.1),
    pf('erdbeere1', 'walderdbeere', -3.2, -8.9),
    pf('erdbeere2', 'walderdbeere', -3.7, -9.2),
    pf('erdbeere3', 'walderdbeere', -4.6, -8.8),
    pf('klee1', 'weissklee', 1.2, -8.7),
    pf('klee2', 'weissklee', 2.8, -8.9),
    pf('kohl1', 'gruenkohl', 3, -5.8),
    pf('kohl2', 'gruenkohl', 3.6, -5.8),
  ],
  bestand: [
    { key: 'b:0', art: 'willow', x: -5.07, y: 24.98, h: 6.5, r: 2.6 },
    { key: 'b:1', art: 'apple', x: -7.5, y: 1.5, h: 5.2, r: 2.8 },
    { key: 'b:2', art: 'tree', x: 8.31, y: 26.18, h: 12, r: 3.8 },
  ],
  bauten: [
    {
      key: 'bau:7',
      typ: 'gemuese',
      name: 'Gemüsebeet',
      x: 5,
      y: -14,
      az: 0,
      o: { w: 4, d: 3 },
      arten: { kartoffel: 14, gruenkohl: 6 },
    },
    { key: 'bau:8', typ: 'insektenhotel', name: 'Insektenhotel', x: -10, y: -6, az: 90, o: {} },
  ],
};
export const rechne = (ein = EIN) => GPWALD.rechne({ ...ein, site: SITE, daten: GPWALD.daten(ROH) });
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const aus = rechne(),
    mehr = {
      ...EIN,
      bauten: [...EIN.bauten, { key: 'bau:9', typ: 'kompost', name: 'Kompost', x: -11, y: -2, az: 0, o: { w: 1 } }],
    },
    vergleich = GPWALD.vergleiche(aus, rechne(mehr)),
    platz = GPWALD.platz({ ...EIN, site: SITE, daten: GPWALD.daten(ROH) }, 'goumi');
  delete aus.ms;
  const text = JSON.stringify(
    {
      _hinweis:
        'Beispiel für GPWALD (gplan/gp_waldgarten.js), mit den Testdaten waldgarten_mini.json gerechnet; geschrieben von waldgarten_beispiel.mjs',
      ein: EIN,
      aus,
      vergleich,
      platz,
    },
    null,
    1
  );
  fs.writeFileSync(path.join(HIER, 'waldgarten_beispiel.json'), text + '\n');
  console.log('geschrieben', text.length, 'Zeichen');
}
