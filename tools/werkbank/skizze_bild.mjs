// The workbench without a browser: node tools/werkbank/skizze_bild.mjs <seite> name="JavaScript" … [--nach DIR] [--js]   (see README.md)
import { registerHooks } from 'node:module';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import v8 from 'node:v8';
import vm from 'node:vm';
// (every picture leaves some hundred megabytes behind: swept away at once, several of these run side by side with a browser)
v8.setFlagsFromString('--expose_gc');
globalThis.fege = vm.runInNewContext('gc');
const HIER = import.meta.dirname,
  VIZ = pathToFileURL(path.resolve(HIER, '../../viz3/src/_x.js')).href;
globalThis.window = globalThis;
globalThis.addEventListener ||= () => {};
globalThis.removeEventListener ||= () => {};
registerHooks({
  resolve(s, c, next) {
    if (s.endsWith('/buehne.js')) return next(pathToFileURL(path.join(HIER, 'skizze.mjs')).href, c);
    if (/^three(\/|$)/.test(s)) return next(s, { ...c, parentURL: VIZ });
    // the whole film (film.js): the parts of the page it asks for
    if (seite.startsWith('film') && /\/viz3\/src\//.test(c.parentURL || '') && /(^|\/)(head|kern|assets|render|camera|walkable|platz|platz_stueck|platz_aggregat|gb_modus|gb_3d|workshop|audio|fert_ton|baum_licht|geo|garage|gartenrahmen)\.js$/.test(s)) return next(pathToFileURL(path.join(HIER, 'ersatz_film.mjs')).href, c);
    // the machines of the production (station.js): their materials without the page
    if (/\/(fert_stoff|mod_stoff)\.js$/.test(c.parentURL || '') && /\/core\/assets\.js$/.test(s)) return next(pathToFileURL(path.join(HIER, 'ersatz_assets.mjs')).href, c);
    // echt-bauen schau: building along asks for the game – stand-ins
    if (/\/gg_mitbau\.js$/.test(c.parentURL || '') && /\/(core\/(kern|save|assets|geo)|render\/render|game\/(walkable|player|avatar)|gbau\/gb_3d)\.js$/.test(s)) return next(pathToFileURL(path.resolve(HIER, '../../viz3/test/unit/daten/spiel_ersatz.mjs')).href, c);
    return next(s, c);
  },
});
const a = process.argv.slice(2),
  seite = a.shift(),
  nach = a.includes('--nach') ? a[a.indexOf('--nach') + 1] : '/tmp/werkbank/' + seite,
  nurJs = a.includes('--js');
mkdirSync(nach, { recursive: true });
const t0 = Date.now();
const { speichere } = await import(pathToFileURL(path.join(HIER, 'skizze.mjs')).href);
await import(pathToFileURL(path.join(HIER, seite + '.js')).href);
while (!globalThis.FERTIG) await new Promise(r => setTimeout(r, 20));
console.log('geladen nach', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const s of a.filter(x => /^\w+=/.test(x))) {
  const i = s.indexOf('='),
    n = s.slice(0, i),
    t1 = Date.now();
  try {
    const w = await (0, eval)('(async () => (' + s.slice(i + 1) + '))()');
    console.log(n + ':', JSON.stringify(w ?? null));
    if (!nurJs) {
      speichere(path.join(nach, n + '.png'));
      console.log('  ' + path.join(nach, n + '.png'), ((Date.now() - t1) / 1000).toFixed(1), 's');
    }
  } catch (e) {
    console.log(n + ': FEHLER', e.stack);
    process.exitCode = 1;
  }
}
process.exit();
