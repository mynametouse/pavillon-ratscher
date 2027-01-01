// Does every module of the planner know the names it uses? What another module exports and nobody imports shows in no check until somebody clicks the one button that needs it: on
// 1 January 2027 the link of a Pinterest board waited for ever, because id_pinterest.js used IDORT without importing it. tools/check/lint.mjs looks at the modules of the other garden
// (viz3/src/modules.txt); this one at what the planner adds: viz3/src/grund, viz3/src/entwurf, viz3/planer.
//   node --no-warnings tools/planer/namen.mjs     prints file:line and the name; exit 1 when there is one          (viz3/test/unit/planer_namen.test.mjs)
// Known without an import, as in lint.mjs: what some module or build script puts on window (window.X = …); and what the same file asks for first (if (window.X) X(…)).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'),
  V = path.join(ROOT, 'viz3'),
  brauch = createRequire(path.join(ROOT, 'tools/check/package.json')),
  lies = f => fs.readFileSync(f, 'utf8'),
  // (blick/: the small networks and a runtime that is not ours)
  dateien = (d, art) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
      const f = path.join(d, e.name);
      return e.isDirectory() ? (/^(node_modules|blick)$/.test(e.name) ? [] : dateien(f, art)) : art.test(e.name) ? [f] : [];
    });
// → the names a text uses and does not know: [{ name, zeile }]
export function pruefer() {
  const { Linter } = brauch('eslint'),
    G = brauch('globals'),
    L = new Linter(),
    regeln = [
      {
        languageOptions: {
          ecmaVersion: 'latest',
          sourceType: 'module',
          globals: { ...G.browser, ...G.worker, ...G.serviceworker },
        },
        linterOptions: { reportUnusedDisableDirectives: 'off' },
        rules: { 'no-undef': 'error' },
      },
    ],
    fenster = new Set();
  for (const f of [...dateien(path.join(V, 'src'), /\.js$/), ...dateien(path.join(V, 'planer'), /\.(js|py)$/), path.join(V, 'site.js'), path.join(V, 'build.py')]) // prettier-ignore
    for (const m of lies(f).matchAll(/window\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) fenster.add(m[1]);
  return text =>
    L.verify(text, regeln)
      .map(m => ({ name: (m.message.match(/^'([^']+)' is not defined/) || [])[1] || m.message, zeile: m.line }))
      .filter(({ name }) => !fenster.has(name) && !text.includes('window.' + name));
}
export function unbekannt() {
  const pruefe = pruefer(),
    F = ['src/grund', 'src/entwurf', 'planer'].flatMap(d => dateien(path.join(V, d), /\.js$/));
  return {
    n: F.length,
    da: F.flatMap(f => pruefe(lies(f)).map(q => `${path.relative(ROOT, f)}:${q.zeile}  ${q.name}`)),
  };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { n, da } = unbekannt();
  console.log(da.length ? da.join('\n') : `${n} modules know every name they use`);
  process.exitCode = da.length ? 1 : 0;
}
