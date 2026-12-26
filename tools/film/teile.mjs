// Shares out the scenes over GitHub's machines: node tools/film/teile.mjs [pictures a machine, 95] scene scene …   → lines for viz3/extra/<branch>/tests.txt
// (a picture takes 13 to 30 seconds there, a job may last an hour, a run has at most 17 of them; scenes named with a + between them go to the same machine)
import fs from 'node:fs';
import vm from 'node:vm';
globalThis.window = globalThis;
globalThis.GAME = { P: {} };
const D = new URL('./szenen/', import.meta.url);
for (const f of ['kern', 'garten', 'geniessen', 'werkstatt']) if (fs.existsSync(new URL(f + '.js', D))) vm.runInThisContext(fs.readFileSync(new URL(f + '.js', D), 'utf8'), f);
const arg = process.argv.slice(2), je = /^\d+$/.test(arg[0]) ? +arg.shift() : 95;
if (!arg.length) for (const s of Object.values(FILM.S)) console.log(s.name, s.sek + ' s', Math.ceil((s.sek * 25) / s.takt) + 1);
const zahl = n => { const s = FILM.S[n]; if (!s) throw new Error('no scene ' + n); return Math.ceil(Math.round(s.sek * 25) / s.takt) + 1; };
let summe = 0, jobs = 0;
for (const g of arg) {
  const L = g.split('+'), z = L.reduce((a, n) => a + zahl(n), 0); summe += z;
  if (z <= je || L.length > 1) { console.log(`film_lang:${L.join(',')}`); jobs++; if (z > je * 1.15) console.error('note', g, z, 'pictures'); continue; }
  const s = FILM.S[L[0]], N = Math.round(s.sek * 25), t = Math.ceil(z / je), w = Math.ceil(N / t / s.takt) * s.takt;
  for (let a = 0; a < N; a += w) { console.log(`film_lang:${s.name}/${a}-${Math.min(N - 1, a + w - 1)}`); jobs++; }
}
if (arg.length) console.error(jobs, 'machines,', summe, 'pictures');
