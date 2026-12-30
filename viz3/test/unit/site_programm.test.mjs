// V63: the published page has its program in a file of its own (viz3/deploy_site.py, tools/site/dateien.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const WURZEL = path.resolve(import.meta.dirname, '../../..'),
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'pav-site-')),
  EIN = path.join(T, 'ein'),
  AUS = path.join(T, 'aus');
test.after(() => fs.rmSync(T, { recursive: true, force: true }));
const py = (...a) => execFileSync('python3', a, { encoding: 'utf8' });
function stelle(js) {
  fs.mkdirSync(path.join(EIN, 'tex'), { recursive: true });
  fs.writeFileSync(path.join(EIN, 'tex/a.webp'), 'bild');
  fs.writeFileSync(path.join(EIN, 'app.js'), 'nicht mit');
  fs.writeFileSync(
    path.join(EIN, 'pavillon-ratscher.html'),
    `<title>Pavillon</title>\n<style>b{}</style>\n<header class="top">Gärten</header><div id="loading"></div>\n<script>window.A=1</script>\n<script type="module">\n${js}\n</script>`
  );
  // (the build of a release starts from the files of the site, the old program among them)
  if (fs.existsSync(path.join(AUS, 'programm')))
    fs.cpSync(path.join(AUS, 'programm'), path.join(EIN, 'programm'), { recursive: true });
  py(path.join(WURZEL, 'viz3/deploy_site.py'), EIN, AUS);
  py(path.join(WURZEL, 'tools/site/dateien.py'), AUS);
  const h = fs.readFileSync(path.join(AUS, 'index.html'), 'utf8');
  return {
    h,
    prog: h.match(/<script type="module" src="(programm\/[0-9a-f]{10}\.js)"/)?.[1],
    da: fs.readdirSync(path.join(AUS, 'programm')).map(n => 'programm/' + n),
    liste: fs.readFileSync(path.join(AUS, 'dateien.txt'), 'utf8'),
  };
}

test('das Programm ist eine eigene Datei aus einfachen Buchstaben und tut dasselbe', () => {
  const r = stelle('globalThis.wort = `Gärten – schön`; globalThis.muster = /[äöü]/; globalThis.zu = "<\\/script>";');
  assert.ok(r.prog, 'im Kopf der Seite genannt');
  assert.ok(
    r.h.includes(`<link rel="modulepreload" href="${r.prog}">`) && /<meta name="version" content="V\d+">/.test(r.h)
  );
  assert.ok(!r.h.includes('globalThis.wort') && r.h.includes('window.A=1') && r.h.includes('Gärten</header>'));
  const js = fs.readFileSync(path.join(AUS, r.prog));
  assert.ok(js.every(b => b < 128));
  (0, eval)(js.toString());
  assert.equal(globalThis.wort, 'Gärten – schön');
  assert.ok(globalThis.muster.test('ü') && globalThis.zu === '</script>');
  assert.ok(r.liste.includes(' ' + r.prog + '\n') && r.liste.includes(' tex/a.webp\n') && !r.liste.includes('app.js'));
});

test('das Programm der vorigen Fassung bleibt liegen, das davor nicht; ins Handy kommt nur das neue', () => {
  const eins = stelle('globalThis.n = 1'),
    zwei = stelle('globalThis.n = 2');
  assert.notEqual(eins.prog, zwei.prog);
  assert.deepEqual(zwei.da.sort(), [eins.prog, zwei.prog].sort());
  assert.ok(zwei.liste.includes(zwei.prog) && !zwei.liste.includes(eins.prog));
  const drei = stelle('globalThis.n = 3');
  assert.deepEqual(drei.da.sort(), [zwei.prog, drei.prog].sort());
  // (the same once more: nothing new, nothing lost)
  const noch = stelle('globalThis.n = 3');
  assert.equal(noch.prog, drei.prog);
  assert.deepEqual(noch.da, [drei.prog]);
});
