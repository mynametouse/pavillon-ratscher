// Makes the bytes of falte.wat and puts them into viz3/src/grund/baeume/netz_schnell.js:  node tools/planer/hecken/falte.mjs   (after a change of falte.wat; test: planer_hecken.test.mjs)
import fs from 'fs';
import { execFileSync } from 'child_process';
const hier = new URL('.', import.meta.url).pathname,
  ziel = new URL('../../../viz3/src/grund/baeume/netz_schnell.js', import.meta.url).pathname,
  wasm = '/tmp/falte.wasm';
execFileSync('npx', ['--yes', '--package=wabt@1.0.39', 'wat2wasm', hier + 'falte.wat', '-o', wasm]);
const b = fs.readFileSync(wasm),
  alt = fs.readFileSync(ziel, 'utf8'),
  neu = alt.replace(/atob\('[^']*'\)/, `atob('${b.toString('base64')}')`);
if (!WebAssembly.validate(b) || !neu.includes(b.toString('base64'))) throw new Error('not put in');
fs.writeFileSync(ziel, neu);
console.log(b.length, 'bytes', neu === alt ? '(as before)' : '(new)');
