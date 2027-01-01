// The landing page of the test phase (docs/planer/landingpage.md): name, domain and which page comes first stand in one file, the shared pieces are the start page's own, no door leads into
// the planner, and it promises nothing that is not so – without a browser (with one: test/planer_landung.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ENDE } from '../../planer/erprobung/dienst/schema.js';
import { FRAGEN } from '../../planer/erprobung/startseite/fragen.js';

const ORT = new URL('../../planer/erprobung/startseite/', import.meta.url).pathname,
  lies = f => readFileSync(join(ORT, f), 'utf8'),
  MARKE = JSON.parse(lies('marke.json')),
  Z = mkdtempSync(join(tmpdir(), 'landung-')),
  setz = (wohin, ...wie) => (execFileSync('python3', [join(ORT, 'setzen.py'), join(Z, wohin), ...wie], { stdio: 'pipe' }), f => readFileSync(join(Z, wohin, f), 'utf8'));
test.after(() => rmSync(Z, { recursive: true, force: true }));
const TEST = setz('test', 'https://beispiel.example/', 'test'),
  SEITE = TEST('index.html'),
  sichtbar = SEITE.slice(SEITE.indexOf('<body'))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

test('name, domain and phase stand in one file, and nowhere else on the page', () => {
  assert.deepEqual(Object.keys(MARKE), ['name', 'adresse', 'phase']);
  assert.ok(MARKE.name && ['test', 'offen'].includes(MARKE.phase) && (!MARKE.adresse || /^https:\/\/[^/]+$/.test(MARKE.adresse)));
  for (const f of ['landung.html', 'landung.css', 'dabei.js', 'fragen.js', 'setzen.py']) assert.doesNotMatch(lies(f).replace(/Der Gartenplaner, der/g, '').replace(/Ein Gartenplaner, der/g, ''), new RegExp(MARKE.name + '\\b'), f); // prettier-ignore
  assert.ok(SEITE.includes(`<a class="marke" href="./">${MARKE.name}</a>`));
});

test('in the test phase it is the first page; before and after it lies beside the start page', () => {
  assert.match(SEITE, /<h1 id="titel">Geh heute durch deinen Garten von morgen\.<\/h1>/);
  assert.ok(SEITE.includes(`<link rel="canonical" href="${MARKE.adresse || 'https://beispiel.example'}/">`));
  const O = setz('offen', 'https://beispiel.example', 'offen');
  assert.match(O('index.html'), /planer\/neu\.html|form class="adresse"/);
  assert.doesNotMatch(O('index.html'), /class="adresse dabei"/);
  assert.match(O('mittesten.html'), /class="adresse dabei"/);
  assert.ok(O('mittesten.html').includes('/mittesten">'));
  assert.ok(!existsSync(join(Z, 'test/mittesten.html')));
});

test('what both pages have is written once: the minute, the sheets on the table, the foot', () => {
  const S = lies('index.html'),
    T = [...S.matchAll(/<!--TEIL (\w+)-->\n(.*?)<!--\/TEIL-->/gs)];
  assert.deepEqual(T.map(m => m[1]), ['minute', 'mappe', 'unten']); // prettier-ignore
  for (const [, n, t] of T) {
    assert.ok(lies('landung.html').includes(`{{TEIL ${n}}}`), n);
    const zeile = t.trim().split('\n').find(z => z.length > 90 && !z.includes('<!--')).trim(); // prettier-ignore
    assert.ok(SEITE.includes(zeile), n);
  }
  assert.doesNotMatch(SEITE, /\{\{|<!--/);
});

test('no door leads into the planner, and nothing comes from elsewhere', () => {
  for (const m of SEITE.matchAll(/href="([^"]+)"/g)) {
    assert.doesNotMatch(m[1], /^planer\/(?!schrift\/)/, m[1]);
    if (m[1][0] === '#') assert.ok(SEITE.includes(`id="${m[1].slice(1)}"`), m[1]);
  }
  assert.match(SEITE, /<meta name="robots" content="noindex,nofollow">/);
  for (const m of SEITE.matchAll(/<(?:img|script|source|link rel="(?:style|pre))[^>]*?(?:src|srcset|href)="([^"]+)"/g)) assert.doesNotMatch(m[1], /^(https?:)?\/\//, m[1]);
  for (const m of SEITE.matchAll(/(?:src|srcset|href)="(start\/[^"?]+)/g)) {
    assert.ok(existsSync(join(Z, 'test', m[1])), m[1]);
    if (/\.webp$/.test(m[1])) assert.ok(statSync(join(Z, 'test', m[1])).size < 260000, m[1]);
  }
});

test('it says what is so: the day the addresses go, what does not work yet, and no big words', () => {
  const [j, m, t] = ENDE.split('-').map(Number),
    tag = new Date(Date.UTC(j, m - 1, t)).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  assert.ok(sichtbar.includes(`Spätestens am ${tag} wird sie gelöscht`), tag);
  assert.match(sichtbar, /Das kann er noch nicht/);
  assert.match(sichtbar, /Schätzungen/);
  assert.match(sichtbar, /Dafür geht das Bild hinaus, aber nur mit deinem Ja\./);
  assert.doesNotMatch(sichtbar, /kostenlos|gratis|garantiert|rechtszeitig|nur noch|limitiert|exklusiv|revolution|einzigartig|der einzige|\bwir\b|\bunser/i);
  // (a field that asks for an e-mail address stands beside it: the place where somebody lives is called otherwise)
  assert.doesNotMatch(SEITE.slice(SEITE.indexOf('<h1'), SEITE.indexOf('<form')), /Deine Adresse/);
});

test('the questions after the sign-up can be answered with one tap, and their answers have short names for the service', () => {
  assert.deepEqual(Object.keys(FRAGEN), ['garten', 'geraet']);
  for (const L of Object.values(FRAGEN)) for (const [id, name] of L) assert.ok(/^[a-z]{2,12}$/.test(id) && name.length <= 24, id + ' ' + name);
  for (const k of Object.keys(FRAGEN)) assert.ok(SEITE.includes(`data-frage="${k}"`), k);
});
