// The second language in the finished pages (called by viz3/planer/bauen.sh before it writes them):  node viz3/extra/planer-englisch/bauen.mjs <target folder>
//   <target>/sprache/en-klein-<hash>.json    the English table of the small pages
//   <target>/sprache/en-<hash>.json          the rest, for the 3D garden (which loads both, the small one first)
//   <target>/sprache/kopf.html, kopf-3d.html the program for the head of a page (src/grund/sprache/start.js) with the addresses of its tables; bauen.sh and bauen3d.py put it
//                                            behind wache.js. German pages load no table at all.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const VIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  EN = path.join(VIZ, 'src/grund/sprache/en'),
  ziel = path.join(path.resolve(process.argv[2]), 'sprache');
fs.mkdirSync(ziel, { recursive: true });
const lies = n => JSON.parse(fs.readFileSync(path.join(EN, n), 'utf8')),
  schreib = (name, T) => {
    const s = JSON.stringify(T),
      f = `${name}-${createHash('sha1').update(s).digest('hex').slice(0, 8)}.json`;
    fs.writeFileSync(path.join(ziel, f), s);
    return f;
  };
const namen = fs.readdirSync(EN).filter(n => n.endsWith('.json') && n !== 'klein.json').sort(),
  klein = lies('klein.json'),
  gross = Object.assign({}, ...namen.map(lies));
for (const k of Object.keys(klein)) delete gross[k];
const K = schreib('en-klein', klein),
  G = schreib('en', gross);
const js = execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(VIZ, 'src/grund/sprache/start.js'), '--bundle', '--minify', '--format=iife', '--target=es2020', '--charset=utf8', '--log-level=warning'], { cwd: VIZ, encoding: 'utf8', maxBuffer: 1 << 26 });
const kopf = T => `<script>window.SPRACHE_TAFELN=${JSON.stringify(T.map(t => 'sprache/' + t))};\n${js.replace(/<\/script/g, '<\\/script').trim()}</script>`;
fs.writeFileSync(path.join(ziel, 'kopf.html'), kopf([K]));
fs.writeFileSync(path.join(ziel, 'kopf-3d.html'), kopf([K, G]));
console.log(`planer: English: ${Object.keys(klein).length} sentences for the small pages, ${Object.keys(gross).length} more for the 3D garden, program ${(js.length / 1024).toFixed(1)} kB`);
