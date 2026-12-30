#!/usr/bin/env node
// packen.mjs – the skill „gartenentwurf“ as one package for an account of claude.ai: node tools/skill/packen.mjs [folder for the result, out/skill]
// The knowledge has one source, .claude/skills/gartenentwurf/. What only holds in this repository (between <!-- nur repo --> and <!-- /nur repo -->, referenz/motor.md) stays here; the tool
// werkzeug/garten.mjs becomes one file with everything of the planner it stands on. Afterwards the package is tried out where nothing of the repository can be reached.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  VON = path.join(WURZEL, '.claude/skills/gartenentwurf'),
  AUS = path.resolve(process.argv[2] || path.join(WURZEL, 'out/skill')),
  ZIEL = path.join(AUS, 'gartenentwurf'),
  NUR = /[ \t]*<!-- nur repo -->[\s\S]*?<!-- \/nur repo -->/g,
  // what must not leave the house
  NICHT = /Falko|Ratscher|Klingenholz|viz3\/|github_pat_|ghp_[A-Za-z0-9]/;

fs.rmSync(ZIEL, { recursive: true, force: true });
for (const d of ['referenz', 'werkzeug']) fs.mkdirSync(path.join(ZIEL, d), { recursive: true });
const L = ['SKILL.md', ...fs.readdirSync(path.join(VON, 'referenz')).filter(f => f.endsWith('.md') && f !== 'motor.md').map(f => 'referenz/' + f)]; // prettier-ignore
for (const f of L) {
  const s = fs.readFileSync(path.join(VON, f), 'utf8').replace(NUR, '').replace(/\n{3,}/g, '\n\n'); // prettier-ignore
  if (NICHT.test(s)) throw new Error(`${f}: „${s.match(NICHT)[0]}“ gehört nicht in das Paket`);
  // every chapter that is named is there
  for (const [, k] of s.matchAll(/`(?:referenz\/)?([a-z]+\.md)`/g)) if (k !== 'bericht.md' && !L.includes('referenz/' + k)) throw new Error(`${f}: ${k} gibt es im Paket nicht`); // prettier-ignore
  fs.writeFileSync(path.join(ZIEL, f), s);
}
const buendel = path.join(ZIEL, 'werkzeug/garten.mjs');
execFileSync('npx', ['--yes', 'esbuild@0.24.0', path.join(VON, 'werkzeug/garten.mjs'), '--bundle', '--platform=node', '--format=esm', '--target=node18', '--minify', '--charset=utf8', '--legal-comments=none', '--log-level=warning', '--outfile=' + buendel], { stdio: 'inherit' }); // prettier-ignore
// (the planner's lists name the garden they were first made for: not in a package that may go to others)
const b = fs.readFileSync(buendel, 'utf8').replace(/ \(Falko[^)]*\)/g, '').replace(/(Garten|Gartens) (bei )?Ratscher/g, '$1').replace(/Werkhof Klingenholz|Klingenholz-Hof/g, 'Werkhof').replace(/(,)? Baumschule Kammbach, Kloster Veßra/g, (q, k) => (k ? '' : ' Baumschule')).replace(/Globus Suhl/g, 'Globus').replace(/ (in|aus|bei) (Kloster Veßra|Suhl)/g, '').replace(/\(für Ratscher /g, '(').replace(/"Ratscher"/g, '"Mittelgebirge"'), // prettier-ignore
  fund = b.match(/Falko|Klingenholz|Ratscher|Veßra/);
if (fund) throw new Error(`im Werkzeug steht „${fund[0]}“: ${b.slice(Math.max(0, fund.index - 80), fund.index + 80)}`); // prettier-ignore
fs.writeFileSync(buendel, b);

// tried out far from the repository
const probe = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-')),
  tut = (...a) => execFileSync('node', [buendel, ...a], { cwd: probe, encoding: 'utf8' });
fs.writeFileSync(path.join(probe, 'g.json'), tut('probe', '--mit-entwurf'));
const muss = (ok, was) => {
  if (!ok) throw new Error('Das Paket besteht die Probe nicht: ' + was);
};
muss(/Garten vor der Gartentür/.test(tut('lesen', 'g.json')), 'lesen');
muss(!/## Ändern/.test(tut('pruefen', 'g.json', '--bild', 'p.svg')), 'pruefen');
tut('entwerfen', 'g.json', '--n', '2', '--aus', 'e');
muss(fs.readdirSync(path.join(probe, 'e')).filter(f => f.endsWith('-mappe.html')).length === 2, 'entwerfen');
muss(/§/.test(tut('recht', '--land', 'TH', '--pflanze', 'hainbuche', '--hoehe', '2')), 'recht');
fs.rmSync(probe, { recursive: true });

const paket = path.join(AUS, 'gartenentwurf.skill');
fs.rmSync(paket, { force: true });
execFileSync('zip', ['-qr', '-X', paket, 'gartenentwurf'], { cwd: AUS });
console.log(`${paket}: ${L.length + 1} Dateien, ${Math.round(fs.statSync(paket).size / 1024)} kB (Werkzeug ${Math.round(b.length / 1024)} kB)`); // prettier-ignore
