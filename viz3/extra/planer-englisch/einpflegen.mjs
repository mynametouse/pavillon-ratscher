// Takes finished work sheets into the English tables (viz3/src/grund/sprache/en/*.json, one line per sentence, in the order of the program).
//   node viz3/extra/planer-englisch/einpflegen.mjs <folder>     <folder>/liste.json: the German sentences, number n is the nth of them (sammeln.mjs --teile writes it);
//                                                               <folder>/*.tsv: „number TAB English“, „-“ for what nobody reads on the screen (kept in ohne.json, so that nobody asks again)
//   node viz3/extra/planer-englisch/einpflegen.mjs <file>.json  a few by hand: { "German": "English" }
//   node viz3/extra/planer-englisch/einpflegen.mjs --ordne      only sorts the tables anew and leaves out what the program does not say any more
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
import { sammle, tabelle, OHNE, EN, ohne } from './sammeln.mjs';

// which table a sentence goes to: the small pages have a table of their own, it is loaded there alone
export const TAFELN = ['klein', 'garten', 'gg', 'gbau', 'gplan', 'vs', 'pflege', 'tiere', 'daten', 'woerter'];
export const tafel = q => {
  if (!q || !q.wo.length) return 'woerter';
  if (q.wo.some(w => /^(?:planer|grund)\//.test(w))) return 'klein';
  const o = q.wo[0].split('/')[0];
  return /\.json$/.test(o) ? 'daten' : TAFELN.includes(o) ? o : 'garten';
};
const GAP = /\{\w+\}/g,
  MARKE = /<\/?\w+>/g,
  gleich = (a, b, re) => [...new Set(a.match(re) || [])].sort().join() === [...new Set(b.match(re) || [])].sort().join();
// what is wrong with a line of the table, or ''
export const fehler = (de, en) =>
  !en.trim() ? 'empty' : !gleich(de, en, GAP) ? 'gaps differ' : !gleich(de, en, MARKE) ? 'marks differ' : /[\t\n]/.test(en) ? 'line break' : '';

export function schreib(T, S, weg) {
  const J = Object.fromEntries(TAFELN.map(t => [t, []])),
    reihe = de => (S.get(de) || { reihe: 1e9 }).reihe;
  for (const de of Object.keys(T).sort((a, b) => reihe(a) - reihe(b) || (a < b ? -1 : 1))) J[tafel(S.get(de))].push(de);
  fs.mkdirSync(EN, { recursive: true });
  for (const t of TAFELN) {
    const p = path.join(EN, t + '.json');
    if (J[t].length) fs.writeFileSync(p, '{\n' + J[t].map(de => JSON.stringify(de) + ': ' + JSON.stringify(T[de])).join(',\n') + '\n}\n');
    else fs.rmSync(p, { force: true });
  }
  fs.writeFileSync(OHNE, '[\n' + [...weg].sort((a, b) => reihe(a) - reihe(b) || (a < b ? -1 : 1)).map(d => JSON.stringify(d)).join(',\n') + '\n]\n');
  return TAFELN.map(t => `${t} ${J[t].length}`).join(' · ') + ` · not for the screen ${weg.size}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ordner = process.argv[2],
    S = sammle(),
    T = tabelle(),
    weg = ohne();
  let neu = 0,
    schlecht = 0;
  if (ordner.endsWith('.json')) {
    for (const [de, en] of Object.entries(JSON.parse(fs.readFileSync(ordner, 'utf8')))) {
      const k = UEBERSETZER.glatt(de),
        was = fehler(k, en);
      if (was) console.log(`${was}: ${k} → ${en}`), schlecht++;
      else (T[k] = en), weg.delete(de), neu++;
    }
  } else if (ordner !== '--ordne') {
    const L = JSON.parse(fs.readFileSync(path.join(ordner, 'liste.json'), 'utf8'));
    for (const f of fs.readdirSync(ordner).filter(f => f.endsWith('.tsv')).sort())
      for (const z of fs.readFileSync(path.join(ordner, f), 'utf8').split('\n')) {
        const [n, en] = z.split('\t'),
          de = L[+n - 1];
        if (!n.trim() || en === undefined) continue;
        if (!de) console.log(`${f}: no sentence number ${n}`), schlecht++;
        else if (en.trim() === '-') weg.add(de), delete T[de];
        else {
          const k = UEBERSETZER.glatt(de),
            was = fehler(k, en);
          if (was) console.log(`${f} ${n}: ${was}: ${k.slice(0, 100)} → ${en.slice(0, 100)}`), schlecht++;
          else (T[k] = en.trim()), weg.delete(de), neu++;
        }
      }
  } else for (const de of Object.keys(T)) S.has(de) || /^\S+$/.test(de) || delete T[de];
  console.log(`${neu} lines taken in, ${schlecht} left out\n${schreib(T, S, weg)}`);
}
