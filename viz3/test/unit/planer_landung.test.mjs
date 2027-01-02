// The landing page of the test phase (docs/planer/landingpage.md): name and domain stand in one file, the shared pieces are the start page's own, no door leads into the planner, and it
// promises nothing that is not so – without a browser (with one: test/planer_landung.py). The service behind its field, and which of the two pages stands first: planer_liste.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { einladung } from '../../planer/erprobung/anmeldungen.js';
import { ENDE } from '../../planer/erprobung/dienst/schema.js';
import { FRAGEN } from '../../planer/erprobung/startseite/fragen.js';
import { FILM } from '../../planer/film.js';

const ORT = new URL('../../planer/erprobung/startseite/', import.meta.url).pathname,
  lies = f => readFileSync(join(ORT, f), 'utf8'),
  MARKE = JSON.parse(lies('marke.json')),
  Z = mkdtempSync(join(tmpdir(), 'landung-')),
  setz = (wohin, ...wie) => (execFileSync('python3', [join(ORT, 'setzen.py'), join(Z, wohin), ...wie], { stdio: 'pipe' }), f => readFileSync(join(Z, wohin, f), 'utf8'));
test.after(() => rmSync(Z, { recursive: true, force: true }));
const TEST = setz('test', 'https://beispiel.example/'),
  SEITE = TEST('mittesten.html'),
  sichtbar = SEITE.slice(SEITE.indexOf('<body'))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

test('name and domain stand in one file, and nowhere else on the page', () => {
  assert.deepEqual(Object.keys(MARKE), ['name', 'adresse']);
  assert.ok(MARKE.name && (!MARKE.adresse || /^https:\/\/[^/]+$/.test(MARKE.adresse)));
  for (const f of ['landung.html', 'landung.css', 'landung.js', 'dabei.js', 'fragen.js', 'setzen.py']) assert.doesNotMatch(lies(f), new RegExp(MARKE.name + '\\b'), f);
  assert.ok(SEITE.includes(`<a class="marke" href="./">${MARKE.name}</a>`));
});

test('the other pages of both websites and the mail to a tester take the name from there, too', () => {
  const S = join(ORT, '../seiten');
  for (const f of readdirSync(S).filter(f => f.endsWith('.html'))) assert.doesNotMatch(readFileSync(join(S, f), 'utf8'), /(class="marke"[^>]*>|<title>|title" content=")Gartenplaner/, f);
  const m = new URL(einladung('erika@example.org', '', 'https://beispiel.example/auswertung'));
  assert.ok(m.searchParams.get('subject').includes(MARKE.name) && m.searchParams.get('body').includes(MARKE.name) && m.searchParams.get('body').includes('https://beispiel.example/?von=landung'), m.searchParams.get('body'));
});

test('it lies beside the start page, and calls the root its address: there it stands while the test runs', () => {
  assert.match(SEITE, /<h1 id="titel">Schau dir deinen neuen Garten an, bevor du ihn anlegst\.<\/h1>/);
  assert.ok(SEITE.includes(`<link rel="canonical" href="${MARKE.adresse || 'https://beispiel.example'}/">`));
  assert.match(SEITE, /<form class="adresse dabei"/);
  assert.match(TEST('index.html'), /<form class="adresse"/);
  assert.doesNotMatch(TEST('index.html'), /mittesten|adresse dabei|dabei\.js/);
});

test('what both pages have is written once: the sheets on the table, the foot', () => {
  const S = lies('index.html'),
    T = [...S.matchAll(/<!--TEIL (\w+)-->\n(.*?)<!--\/TEIL-->/gs)];
  assert.deepEqual(T.map(m => m[1]), ['mappe', 'unten']); // prettier-ignore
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

test('the first view: four pictures of one place, exactly over each other, and little to load on a telephone', () => {
  const mass = f => {
      const b = readFileSync(join(Z, 'test/start/bilder', f)),
        art = b.toString('latin1', 12, 16);
      assert.ok(art === 'VP8 ' || art === 'VP8X', f + ' ' + art);
      return art === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff, b.length] : [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3), b.length];
    },
    BUEHNE = SEITE.slice(SEITE.indexOf('id="buehne"'), SEITE.indexOf('<header')),
    lade = was => [...BUEHNE.matchAll(was)].map(m => [+m[2], +m[3], ...mass(m[1])]);
  for (const [was, grenze] of [[/<source [^>]*srcset="start\/bilder\/([^"]+)" width="(\d+)" height="(\d+)"/g, 420000], [/<img src="start\/bilder\/([^"]+)" width="(\d+)" height="(\d+)"/g, 720000]]) {
    const B = lade(was);
    assert.equal(B.length, 4);
    for (const [w, h, ww, hh] of B) assert.deepEqual([w, h, ww, hh], [B[0][0], B[0][1], B[0][0], B[0][1]]);
    const schwer = B.reduce((s, b) => s + b[4], 0);
    assert.ok(schwer < grenze, schwer + ' bytes');
  }
  // (the film is fetched when somebody is on the way to it, kino.js; where there is none, nothing of it is on the page)
  assert.doesNotMatch(SEITE, /start\/start\.js|\.mp4|<video|#film/);
});

test('the film stands in its place, with its sound: two files at most, the places one can jump to, and no second player', () => {
  const ort = join(Z, 'mitfilm', 'planer', 'film');
  mkdirSync(ort, { recursive: true });
  for (const f of ['planer.mp4', 'planer-klein.mp4', 'planer-fein.mp4']) writeFileSync(join(ort, f), 'x');
  const S = setz('mitfilm', 'https://beispiel.example/')('mittesten.html');
  assert.equal([...S.matchAll(/<video /g)].length, 1);
  assert.deepEqual([...S.matchAll(/<source src="planer\/film\/([^"]+)"/g)].map(m => m[1]), ['planer-fein.mp4', 'planer-klein.mp4']);
  assert.match(S, /preload="none"/);
  const K = [...S.matchAll(/data-t="(\d+)"><small>(\d+:\d\d)<\/small> ([^<]+)</g)];
  assert.deepEqual(K.map(m => +m[1]), FILM.kapitel.map(k => k[0]));
  assert.ok(K.length > 4 && K.every((m, i) => +m[1] < FILM.dauer && (!i || +m[1] > +K[i - 1][1])));
  assert.equal([...S.matchAll(/href="#film"/g)].length, 1);
  assert.doesNotMatch(S, /\{\{|minute/);
});

test('no picture lies there that nobody shows', () => {
  const alles = lies('landung.html') + SEITE + TEST('index.html') + TEST('start/start.css') + TEST('start/landung.css');
  assert.deepEqual(readdirSync(join(ORT, 'bilder')).filter(f => !alles.includes('/' + f)), []); // prettier-ignore
});

test('it says what is so: the day the addresses go, what does not work yet, and no big words', () => {
  const [j, m, t] = ENDE.split('-').map(Number),
    tag = new Date(Date.UTC(j, m - 1, t)).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  assert.ok(sichtbar.includes(`Spätestens am ${tag} wird sie gelöscht`), tag);
  assert.match(sichtbar, /Das kann er noch nicht/);
  assert.match(sichtbar, /Schätzungen/);
  assert.match(sichtbar, /Nur dafür verlässt das Bild deinen Computer, und nur, wenn du zustimmst\./);
  assert.doesNotMatch(sichtbar, /kostenlos|gratis|garantiert|rechtszeitig|nur noch|limitiert|exklusiv|revolution|einzigartig|der einzige|\bwir\b|\bunser/i);
  // (a field that asks for an e-mail address stands beside it: the place where somebody lives is called otherwise)
  assert.doesNotMatch(SEITE.slice(SEITE.indexOf('<h1'), SEITE.indexOf('<form')), /Deine Adresse/);
});

test('the questions after the sign-up can be answered with one tap, and their answers have short names for the service', () => {
  assert.deepEqual(Object.keys(FRAGEN), ['garten', 'geraet']);
  for (const L of Object.values(FRAGEN)) for (const [id, name] of L) assert.ok(/^[a-z]{2,12}$/.test(id) && name.length <= 24, id + ' ' + name);
  for (const k of Object.keys(FRAGEN)) assert.ok(SEITE.includes(`data-frage="${k}"`), k);
});
