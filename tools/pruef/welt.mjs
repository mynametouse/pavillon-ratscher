// natur-sinn: the program's own modules in node, without a browser – what draws a part (gbau/gb_3d.js geoOf) and what reckons is the real thing; what needs
// a page (core/, render/, game/, audio/, garden/ …) is a stand-in that takes every call and does nothing. For tools/pruef/sinn.mjs and its unit tests.
//   const W = await welt();   → { V: file URL of viz3/src/, hol(path) → a module of the program }
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
// another working copy of the program can be looked at from here: PAV_ROOT=/where/it/is node tools/pruef/sinn.mjs …
export const WURZEL = process.env.PAV_ROOT
  ? pathToFileURL(process.env.PAV_ROOT.replace(/\/*$/, '/'))
  : new URL('../../', import.meta.url);
export const SRC = new URL('viz3/src/', WURZEL).href;
// real: everything pure. A stand-in: what reaches for the page, the picture, the sound (a file here may still be named as real)
const ATTRAPPE =
    /^(core|render|game|audio|garden|world|foto|wetter|time|npc|werk|bewuchs|tiere|chars|boot|dinge|netz|ki)\//,
  ECHT = /_rein\.js$|^bewuchs\/bw_arten|^dinge\/.*_daten|^core\/zufall|^werk\/mod_/;
const NICHTS = `const N = globalThis.__pruef_nichts || (globalThis.__pruef_nichts = (() => { const f = function () {}; const p = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : k === 'length' ? 0 : p, apply: () => p, construct: () => p, set: () => true, has: () => true }); return p; })());\n`;
const namen = s => {
  const N = new Set();
  for (const m of s.matchAll(
    /^export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)(.*)$/gm
  )) {
    N.add(m[1]);
    // export const A = …, B = … (several names in one statement at two spaces' indent)
    if (/^export\s+(const|let|var)/.test(m[0])) {
      const rest = s.slice(m.index + m[0].length, m.index + m[0].length + 4000).split(/;\n/)[0];
      for (const q of rest.matchAll(/^ {2}([A-Za-z_$][\w$]*) = /gm)) N.add(q[1]);
    }
  }
  for (const m of s.matchAll(/^export\s*\{([^}]*)\}/gm))
    for (const q of m[1].split(','))
      N.add(
        q
          .trim()
          .split(/\s+as\s+/)
          .pop()
      );
  N.delete('');
  return [...N];
};
let an = false;
export function haken() {
  if (an) return;
  an = true;
  globalThis.window = globalThis.window || globalThis;
  globalThis.addEventListener ||= () => {};
  globalThis.removeEventListener ||= () => {};
  registerHooks({
    load(url, ctx, next) {
      if (url.startsWith(SRC)) {
        const f = url.slice(SRC.length).split('?')[0];
        if (ATTRAPPE.test(f) && !ECHT.test(f))
          return {
            format: 'module',
            shortCircuit: true,
            source:
              NICHTS +
              namen(fs.readFileSync(fileURLToPath(url), 'utf8'))
                .map(n => `export const ${n} = N;`)
                .join('\n'),
          };
      }
      return next(url, ctx);
    },
  });
}
export async function welt() {
  haken();
  return { V: SRC, hol: f => import(SRC + f) };
}
