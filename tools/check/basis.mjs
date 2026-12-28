// One base for both planners (docs/BASIS.md, rule 5). viz3/basis.json says of everything under viz3/src/grund/ whether it belongs to a place or to the base both pages use.
//   node tools/check/basis.mjs     exit 1: something new is not listed, something listed is gone, the base reaches for a place, or `beide` is not what the code does
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  SRC = path.join(ROOT, 'viz3/src'),
  GRUND = path.join(SRC, 'grund'),
  L = JSON.parse(fs.readFileSync(path.join(ROOT, 'viz3/basis.json'), 'utf8')),
  F = [];
if (!fs.existsSync(GRUND)) process.exit(0);
const da = fs.readdirSync(GRUND, { withFileTypes: true }).map(e => e.name + (e.isDirectory() ? '/' : '')), // prettier-ignore
  liste = [...Object.keys(L.ort), ...Object.keys(L.basis)];
for (const n of da) if (!liste.includes(n)) F.push(`viz3/src/grund/${n} steht nicht in viz3/basis.json. Hängt es an einem Ort („ort“), oder können beide Seiten es brauchen („basis“)?`); // prettier-ignore
for (const n of liste) if (!da.includes(n)) F.push(`viz3/basis.json nennt ${n}, das gibt es unter viz3/src/grund/ nicht mehr.`);
for (const n of Object.keys(L.ort)) if (L.basis[n]) F.push(`${n} steht in viz3/basis.json zweimal.`);
// who outside of grund/ takes something from there: Falko's page (and so the base)
const nimmt = new Map();
(function lies(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (p !== GRUND) lies(p);
    } else if (e.name.endsWith('.js'))
      for (const m of fs.readFileSync(p, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) {
        const z = path.relative(GRUND, path.resolve(d, m[1]));
        if (z.startsWith('..')) continue;
        const n = z.includes(path.sep) ? z.split(path.sep)[0] + '/' : z;
        nimmt.set(n, [...(nimmt.get(n) || []), path.relative(SRC, p)]);
      }
  }
})(SRC);
for (const [n, wer] of nimmt) if (L.ort[n]) F.push(`${wer.join(', ')} greift auf grund/${n} zu, das an einem Ort hängt. Die Basis bekommt den Ort übergeben (docs/BASIS.md, Regel 2).`); // prettier-ignore
for (const [n, b] of Object.entries(L.basis)) if (!!b.beide !== nimmt.has(n)) F.push(b.beide ? `${n} steht als „beide“ in viz3/basis.json, aber Falkos Seite lädt es nicht.` : `Falkos Seite lädt schon etwas aus ${n}: in viz3/basis.json „beide“: true eintragen.`); // prettier-ignore
const B = Object.values(L.basis);
console.log(F.length ? 'FAIL ' + F.length + '\n  ' + F.join('\n  ') : `${B.filter(b => b.beide).length} of ${B.length} folders of the general planner that belong to the base serve both pages`); // prettier-ignore
process.exit(F.length ? 1 : 0);
