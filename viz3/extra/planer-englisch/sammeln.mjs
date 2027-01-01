// Collects the German sentences of the planner and says which have no English yet (docs/planer/englisch.md).
//   bash viz3/planer/bauen.sh viz3/dist/planer && node viz3/extra/planer-englisch/sammeln.mjs            how many there are, how many are missing, per file
//   … sammeln.mjs --liste                 the missing ones, one per line, with file and what fills the gaps
//   … sammeln.mjs --teile <folder> [n]    the missing ones as work sheets of about n characters each (default 42000): <nr>.txt with „number TAB German TAB gaps“; the English comes back
//                                         as <nr>.tsv with „number TAB English“ and is taken in by einpflegen.mjs
//   … sammeln.mjs --luecken               short pieces round a gap that --liste takes for the program's own, with the English the page makes of them
//   … sammeln.mjs --weg                   sentences of the tables that nobody says any more
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { saetzeAus, saetzeAusHtml, saetzeAusDaten, technik, vielleicht } from './saetze.mjs';
const HIER = path.dirname(fileURLToPath(import.meta.url)),
  VIZ = path.join(HIER, '../..'),
  SRC = path.join(VIZ, 'src'),
  KOPIE = path.join(VIZ, 'node_modules/.pav/planer/src'), // (the copy bauen3d.py has made: with the changes of naht.py)
  DIST = path.join(VIZ, 'dist/planer');
export const EN = path.join(SRC, 'grund/sprache/en'),
  OHNE = path.join(HIER, 'ohne.json'); // (sentences and words of the code nobody reads on the screen: looked at once, not asked for again)
// modules whose words nobody reads on the screen: the rules of the languages, and the words in German and English the search for pictures asks with
const STUMM = /^grund\/(?:sprache\/|ideen\/id_suche\.js$)/;
const lies = p => fs.readFileSync(p, 'utf8');
const alle = (d, e) => fs.readdirSync(d, { withFileTypes: true }).flatMap(q => (q.isDirectory() ? alle(path.join(d, q.name), e) : q.name.endsWith(e) ? [path.join(d, q.name)] : []));

export function tabelle() {
  const T = {};
  if (fs.existsSync(EN)) for (const f of alle(EN, '.json').sort()) Object.assign(T, JSON.parse(lies(f)));
  return T;
}
export const ohne = () => new Set(fs.existsSync(OHNE) ? JSON.parse(lies(OHNE)) : []);
// the plant data as the planner shows them: naht_worte.py makes their sentences general while they are loaded, STANDORT.daten after that
export function pflanzensaetze() {
  const g = path.join(KOPIE, 'gplan/gplan.js'),
    w = fs.existsSync(g) && lies(g).match(/JSON\.parse\((\[\[[\s\S]*?\]\])\s*\.reduce\(/),
    allgemein = t => (w ? Function('return ' + w[1])() : []).reduce((t, [a, b]) => t.split(a).join(b), t),
    [pflanzen, regeln, gilden, waldgarten] = [['pflanzen', 'pflanzen'], ['pflanzen', 'regeln'], ['pflanzen', 'gilden'], ['waldgarten', 'waldgarten']].map(([ordner, n]) => JSON.parse(allgemein(lies(path.join(VIZ, 'extra', ordner, 'dist/gartenplaner', n + '.json'))))); // prettier-ignore
  return Object.entries({ ...STANDORT.daten({ pflanzen, regeln, gilden }), waldgarten }).flatMap(([n, d]) => saetzeAusDaten(d, n + '.json'));
}
// → Map(German → { de, wo: [files], luecken, art, reihe })
export function sammle() {
  const S = new Map();
  let reihe = 0;
  const nimm = L => {
    for (const q of L) {
      const e = S.get(q.de);
      if (e) e.wo.includes(q.wo) || e.wo.push(q.wo);
      else S.set(q.de, { ...q, wo: [q.wo], reihe: reihe++ });
    }
  };
  // the small pages first, then the page of the 3D garden, its program, the programs beside it, the data
  for (const f of ['gaerten.js', 'start.js', 'laden.js', 'laden_wahl.js', 'schau.js', 'schau_rein.js', 'weiter.js', 'alles.js']) nimm(saetzeAus(lies(path.join(VIZ, 'planer', f)), 'planer/' + f));
  for (const f of ['index.html', 'neu.html', 'alles.html']) nimm(saetzeAusHtml(lies(path.join(VIZ, 'planer', f)), 'planer/' + f));
  for (const f of alle(path.join(VIZ, 'planer/beispiele'), '.json').sort()) {
    const P = JSON.parse(lies(f)),
      wo = 'planer/beispiele/' + path.basename(f);
    nimm([P.name, ...(P.quellen || []).map(q => q.was)].filter(Boolean).map(de => ({ de, wo, zeile: 0, art: 'text', luecken: [] })));
  }
  // (the list of pegs on the phone)
  for (const f of ['abstecken.js', 'abstecken_film.js']) nimm(saetzeAus(lies(path.join(VIZ, 'planer', f)), 'planer/' + f));
  nimm(saetzeAusHtml(lies(path.join(VIZ, 'planer/abstecken.html')), 'planer/abstecken.html'));
  for (const f of alle(path.join(SRC, 'grund'), '.js').filter(f => !/\/ersatz\//.test(f) && !STUMM.test(path.relative(SRC, f))).sort()) nimm(saetzeAus(lies(f), path.relative(SRC, f)));
  if (fs.existsSync(path.join(DIST, 'garten.html'))) nimm(saetzeAusHtml(lies(path.join(DIST, 'garten.html')), 'garten.html'));
  if (fs.existsSync(path.join(KOPIE, '_main.js'))) {
    const M = [...lies(path.join(KOPIE, '_main.js')).matchAll(/^import '\.\/(.+?)';$/gm)].map(m => m[1]);
    // (and what they bring along themselves)
    const L = [...M, ...alle(path.join(KOPIE, 'lazy'), '.js').map(f => path.relative(KOPIE, f))];
    for (const m of L) for (const [, a] of lies(path.join(KOPIE, m)).matchAll(/^\s*(?:import|export)\b[^'"`;]*?['"](\.{1,2}\/[^'"]+\.js)['"]/gm)) {
      const f = path.join(path.dirname(m), a);
      if (!L.includes(f) && fs.existsSync(path.join(KOPIE, f))) L.push(f);
    }
    // (V60: the finger words are in the list of modules since Falko's own garden uses them too; its rules are no sentences – as above)
    for (const m of L) if (!STUMM.test(m)) nimm(saetzeAus(lies(path.join(KOPIE, m)), m));
  }
  nimm(pflanzensaetze());
  return S;
}
export const sichtbar = de => !technik(de);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const S = sammle(),
    T = tabelle(),
    da = new Set([...Object.keys(T).map(UEBERSETZER.glatt), ...ohne()]),
    L = [...S.values()].filter(q => sichtbar(q.de)),
    offen = L.filter(q => !da.has(q.de)),
    wahl = process.argv[2];
  if (wahl === '--liste') for (const q of offen) console.log([q.wo[0], q.de, q.luecken.map((l, i) => `{${i}}=${l}`.slice(0, 90)).join(' ')].join('\t'));
  else if (wahl === '--vielleicht') for (const q of S.values()) technik(q.de) && vielleicht(q.de) && !da.has(q.de) && console.log([q.wo[0], q.de].join('\t'));
  else if (wahl === '--luecken') {
    // („{n} von {alle}“, „rund {0}“: small words round a gap count as the program's own above) what the page makes of them, with a 3 in every gap – to be read by eye
    const u = UEBERSETZER.baue(T, { offen: new Set() });
    for (const q of S.values())
      if (!sichtbar(q.de) && /\{\w+\}/.test(q.de) && /[a-zäöüß]{3,}/.test(q.de.replace(/\{\w+\}/g, '')) && !/[=<>#;_/\[\]]|\.\w/.test(q.de))
        console.log([q.wo[0], q.de, u(q.de.replace(/\{\w+\}/g, '3'))].join('\t'));
  } else if (wahl === '--weg') for (const k of da) S.has(k) || console.log(k);
  else if (wahl === '--teile') {
    const ziel = process.argv[3],
      n = +(process.argv[4] || 42000);
    fs.mkdirSync(ziel, { recursive: true });
    let teil = [],
      laenge = 0,
      nr = 0,
      datei = '';
    const schluss = () => {
      if (!teil.length) return;
      fs.writeFileSync(path.join(ziel, String(++nr).padStart(2, '0') + '.txt'), teil.join('\n') + '\n');
      teil = [];
      laenge = 0;
      datei = '';
    };
    offen.forEach((q, i) => {
      const f = q.wo[0];
      if (f !== datei) {
        if (laenge > n * 0.8) schluss();
        teil.push(`# ${f}`);
        datei = f;
      }
      const l = q.luecken.map((l, i) => `{${i}}=${l.slice(0, 60)}`).join('  ') || q.latein || '';
      teil.push(`${i + 1}\t${q.de}${l ? '\t' + l : ''}`);
      laenge += q.de.length + 4;
      if (laenge > n) schluss();
    });
    schluss();
    fs.writeFileSync(path.join(ziel, 'liste.json'), JSON.stringify(offen.map(q => q.de)));
    console.log(`${offen.length} sentences in ${nr} sheets → ${ziel}`);
  } else {
    const je = {};
    for (const q of offen) je[q.wo[0]] = (je[q.wo[0]] || 0) + 1;
    console.log(`${L.length} sentences (${L.reduce((a, q) => a + q.de.length, 0)} characters), ${L.length - offen.length} in English or not for the screen, ${offen.length} missing`);
    for (const [f, k] of Object.entries(je).sort((a, b) => b[1] - a[1]).slice(0, +(wahl || 25))) console.log(String(k).padStart(6), f);
  }
}
