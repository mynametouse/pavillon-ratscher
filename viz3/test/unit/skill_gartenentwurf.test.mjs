// The skill „gartenentwurf“ (.claude/skills/gartenentwurf): its tool stands on the planner's modules, so a change to one of them must not break it, and its chapters must exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.claude/skills/gartenentwurf'),
  GARTEN = path.join(SKILL, 'werkzeug/garten.mjs'),
  ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-')),
  tut = (...a) => execFileSync('node', ['--no-warnings', GARTEN, ...a], { cwd: ORDNER, encoding: 'utf8' });
test.after(() => fs.rmSync(ORDNER, { recursive: true, force: true }));

test('every chapter the skill names is there, and what holds in the repository only is marked in pairs', () => {
  const L = ['SKILL.md', ...fs.readdirSync(path.join(SKILL, 'referenz')).map(f => 'referenz/' + f)];
  for (const f of L) {
    const s = fs.readFileSync(path.join(SKILL, f), 'utf8');
    assert.equal((s.match(/<!-- nur repo -->/g) || []).length, (s.match(/<!-- \/nur repo -->/g) || []).length, f);
    for (const [, k] of s.matchAll(/`referenz\/([a-z]+\.md)`/g)) assert.ok(L.includes('referenz/' + k), `${f} → ${k}`);
  }
  const s = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  for (const f of L.slice(1))
    if (!/quellen|werkzeuge|motor/.test(f)) assert.ok(L.some(g => g !== f && fs.readFileSync(path.join(SKILL, g), 'utf8').includes(path.basename(f))), f + ' is named somewhere'); // prettier-ignore
  assert.ok(s.length < 9500, 'SKILL.md stays short enough to be read whole');
});

test('its sample plot is read, in the numbers of the drawing', () => {
  fs.writeFileSync(path.join(ORDNER, 'g.json'), tut('probe', '--mit-entwurf'));
  const s = tut('lesen', 'g.json');
  assert.match(s, /544 m² Grundstück, davon 320 m² Garten vor der Gartentür/);
  assert.match(s, /Vom Haus geht es nach Süden/);
  assert.match(s, /selbstversorger/);
  // turned by half: the garden lies to the north, the places are still those of the drawing
  const G = tut('probe').replace('"nord": 0', '"nord": 180');
  fs.writeFileSync(path.join(ORDNER, 'n.json'), G);
  const n = tut('lesen', 'n.json'),
    [, x, y] = n.match(/Abendsonne bei \[([-\d.]+), ([-\d.]+)\]/);
  assert.match(n, /Vom Haus geht es nach Norden/);
  assert.ok(+x > 0 && +x < 16 && +y > 0 && +y < 20, `[${x}, ${y}] lies in the garden of the drawing`);
});

test('a wish nobody knows is said, a plot without its border is refused', () => {
  fs.writeFileSync(path.join(ORDNER, 'w.json'), tut('probe').replace('"wer": ["kinder"]', '"wer": ["paar"]'));
  const r = spawnSync('node', ['--no-warnings', GARTEN, 'lesen', 'w.json'], { cwd: ORDNER, encoding: 'utf8' });
  assert.match(r.stderr, /„paar“ kenne ich nicht, es gibt zwei, kinder/);
  fs.writeFileSync(path.join(ORDNER, 'o.json'), '{}');
  const o = spawnSync('node', ['--no-warnings', GARTEN, 'lesen', 'o.json'], { cwd: ORDNER, encoding: 'utf8' });
  assert.equal(o.status, 1);
  assert.match(o.stderr, /grenze/);
});

test('its own sample design passes the check, a bad one is told what is wrong', () => {
  const s = tut('pruefen', 'g.json', '--bild', 'p.svg');
  assert.doesNotMatch(s, /## Ändern/);
  assert.match(fs.readFileSync(path.join(ORDNER, 'p.svg'), 'utf8'), /^<svg[\s\S]*<circle[\s\S]*<\/svg>$/);
  const G = JSON.parse(fs.readFileSync(path.join(ORDNER, 'g.json'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  G.entwurf.flaechen = [{ art: 'terrasse', name: 'Terrasse', P: [[4, 18.5], [18, 18.5], [18, 20], [4, 20]] }]; // prettier-ignore
  G.entwurf.baeume = [{ an: [0.2, 5], id: 'felsenbirne' }];
  G.entwurf.wege = [];
  fs.writeFileSync(path.join(ORDNER, 's.json'), JSON.stringify(G));
  const b = tut('pruefen', 's.json');
  for (const w of ['Jede Fläche hat eine Aufgabe', 'Über der Grenze', 'Terrasse: ', 'Zu nah an der Grenze', 'Ein Ziel im Garten']) assert.ok(b.slice(b.indexOf('## Ändern'), b.indexOf('## Gut')).includes(w), w); // prettier-ignore
});

test('two gardens for a narrow plot: different, with plan, folder and figures', () => {
  tut('entwerfen', 'muster:reihenhaus', '--n', '2', '--aus', 'e');
  const L = fs.readdirSync(path.join(ORDNER, 'e'));
  assert.equal(L.filter(f => /^\d-.*\.svg$/.test(f)).length, 2);
  const M = L.filter(f => f.endsWith('-mappe.html')).map(f => fs.readFileSync(path.join(ORDNER, 'e', f), 'utf8'));
  assert.equal(M.length, 2);
  for (const h of M) {
    assert.match(h, /So entsteht der Garten/);
    assert.equal(
      (h.match(/data:image\/svg\+xml;base64/g) || []).length,
      2,
      'the title and the plan have their picture'
    );
    assert.doesNotMatch(h, /Ding im Garten|undefined|NaN/);
  }
  const Z = L.filter(f => /^\d.*json$/.test(f)).map(f =>
    JSON.parse(fs.readFileSync(path.join(ORDNER, 'e', f), 'utf8'))
  );
  assert.notEqual(Z[0].id, Z[1].id);
  for (const z of Z) assert.ok(z.kosten.eur > 500 && z.raeume.length > 3 && z.stauden.length > 2);
  assert.match(fs.readFileSync(path.join(ORDNER, 'e/vergleich.html'), 'utf8'), /<svg[\s\S]*<svg/);
});

test('a garden in a colony of allotments: its own law is told, drawn after and checked', () => {
  const G = {
    name: 'Garten 17',
    land: 'Sachsen',
    schrebergarten: 'Abendruh',
    grenze: [[0, 0], [14, 0], [14, 24], [0, 24]], // prettier-ignore
    haeuser: [{ name: 'Laube', grundriss: [[1, 18], [6, 18], [6, 22], [1, 22]], hoehe: 3, tueren: [{ an: [3.5, 18], art: 'terrasse' }] }], // prettier-ignore
    tor: [10, 24],
  };
  fs.writeFileSync(path.join(ORDNER, 's.json'), JSON.stringify(G));
  const s = tut('lesen', 's.json');
  assert.match(s, /## Was im Schrebergarten gilt/);
  assert.match(s, /ein Drittel für Obst und Gemüse, hier 112 m²/);
  assert.match(s, /heute stehen 20 m²/);
  // (the same garden at a house: nothing of it)
  fs.writeFileSync(path.join(ORDNER, 'h.json'), JSON.stringify({ ...G, schrebergarten: undefined }));
  assert.doesNotMatch(tut('lesen', 'h.json'), /Schrebergarten/);
  // a design with a third of it in vegetables, one with a second hut
  const F = (y0, y1, art, mehr) => ({ art, P: [[1, y0], [13, y0], [13, y1], [1, y1]], ...mehr }), // prettier-ignore
    pruef = (flaechen, bauten = []) => {
      fs.writeFileSync(path.join(ORDNER, 'p.json'), JSON.stringify({ ...G, entwurf: { name: 'Eigener', flaechen, bauten } })); // prettier-ignore
      return tut('pruefen', 'p.json');
    };
  assert.match(pruef([F(1, 11, 'kueche'), F(11, 17, 'rasen')]), /- Obst und Gemüse: 120 m² von 336/);
  const schlecht = pruef([F(1, 5, 'kueche'), F(5, 17, 'rasen')], [{ name: 'Schuppen', P: [[8, 18], [12, 18], [12, 21], [8, 21]] }]); // prettier-ignore
  assert.match(schlecht.split('## Gut')[0], /Obst und Gemüse: 48 m² von 336, ein Drittel sind 112/);
  assert.match(schlecht.split('## Gut')[0], /Laube: 32 m² unter Dach, erlaubt sind 24/);
});

test('a bed, plants and the law', () => {
  const b = tut('beet', '--m2', '10', '--licht', 'schatten');
  assert.match(b, /Wurmfarn \*Dryopteris filix-mas\*/);
  const je = +b.match(/([\d,]+) je m²/)[1].replace(',', '.');
  assert.ok(je > 4 && je < 14, je + ' a square metre');
  assert.match(tut('recht', '--land', 'TH', '--pflanze', 'hainbuche', '--hoehe', '2'), /2 m vom Stamm zur Grenze.*§/);
  assert.match(tut('pflanzen', '--name', 'Felsenbirne', '--land', 'BY'), /felsenbirne/);
});
