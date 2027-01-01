// The public start page (docs/planer/startseite.md): its words fit the film, the name stands in one place, every picture and every source is there – without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SEKUNDEN, KAPITEL, WORTE, bei, kapitelBei } from '../../planer/erprobung/startseite/minute.js';

const ORT = new URL('../../planer/erprobung/startseite/', import.meta.url).pathname,
  lies = f => readFileSync(join(ORT, f), 'utf8'),
  SEITE = lies('index.html'),
  { name: NAME, adresse: FEST } = JSON.parse(lies('marke.json')), // (the landing page of the test phase reads it too: planer_landung.test.mjs)
  sichtbar = SEITE.slice(SEITE.indexOf('<body>'))
    .replace(/<!--.*?-->/gs, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

test('the minute lasts a minute, and its chapters follow each other', () => {
  assert.equal(SEKUNDEN, 60);
  for (const L of [KAPITEL, WORTE]) {
    assert.equal(L[0].t, 0);
    L.slice(1).forEach((q, i) => assert.ok(q.t > L[i].t && q.t < SEKUNDEN, JSON.stringify(q)));
  }
  assert.equal(kapitelBei(0), 0);
  assert.equal(kapitelBei(9.99), 0);
  assert.equal(kapitelBei(10), 1);
  assert.equal(kapitelBei(59.9), KAPITEL.length - 1);
});

test('the marks under the rule are the chapters of the film', () => {
  const L = [...SEITE.matchAll(/<li style="--t:([\d.]+)"><button type="button" data-t="([\d.]+)">([^<]+)<\/button>/g)].map(m => [+m[1], +m[2], m[3]]);
  assert.deepEqual(L, KAPITEL.map(k => [k.t, k.t, k.name])); // prettier-ignore
});

test('each sentence can be read while it stands there, and names its chapter', () => {
  WORTE.forEach((w, i) => {
    const bis = i + 1 < WORTE.length ? WORTE[i + 1].t : SEKUNDEN,
      zeichen = (w.titel + ' ' + w.satz).length;
    assert.ok(zeichen / (bis - w.t) <= 20, `${(zeichen / (bis - w.t)).toFixed(1)} letters a second: ${w.satz}`);
    assert.equal(w.titel, KAPITEL[kapitelBei(w.t)].name + '.');
    assert.equal(bei(w.t), w);
  });
  // no chapter begins in the middle of a sentence of the one before
  for (const k of KAPITEL) assert.ok(WORTE.some(w => w.t === k.t), k.name); // prettier-ignore
});

test('the name of the product stands in one place', () => {
  for (const f of ['index.html', 'start.js', 'start.css', 'minute.js', 'ideen.js', 'film.js', 'setzen.py']) assert.doesNotMatch(lies(f), new RegExp(`${NAME}|Gartenplaner|Garten-Planer`), f);
});

test('it promises nothing that is not so', () => {
  assert.doesNotMatch(sichtbar, /kostenlos|gratis|umsonst|garantiert|baugenehmigungsfrei|rechtssicher/i);
  assert.match(sichtbar, /Schätzungen/); // measures, amounts, prices, building law
  assert.match(sichtbar, /Zuerst in Deutschland/);
  // „Genau nachbauen“ sends one picture to Claude, when somebody has said yes: the page may not say that none ever leaves
  assert.match(sichtbar, /Bilder bleiben dabei in deinem Browser\. Hinaus geht eins nur mit deinem Ja\./);
  // Pinterest and Instagram are named, nobody is signed in there and no picture of theirs is fetched
  assert.doesNotMatch(sichtbar, /(Pinterest|Instagram)[^.]*(verbind|anmeld|Konto)/i);
});

test('whose pictures and maps they are stands at the foot, and nothing comes from elsewhere', () => {
  const unten = SEITE.slice(SEITE.indexOf('<footer'));
  for (const q of [/Bayerische Vermessungsverwaltung – www\.geodaten\.bayern\.de/, /creativecommons\.org\/licenses\/by\/4\.0/, /Farben angepasst/, /© GeoBasis-DE \/ BKG/, /openstreetmap\.org\/copyright/, /mapterhorn\.com\/attribution/]) assert.match(unten, q); // prettier-ignore
  assert.match(SEITE, /<meta name="robots" content="noindex,nofollow">/);
  for (const m of SEITE.matchAll(/<(?:img|script|link|source|video)\b[^>]*?(?:src|href|srcset)="([^"]+)"/g)) assert.doesNotMatch(m[1], /^(https?:)?\/\//, m[1]);
  for (const f of ['start.js', 'start.css', 'minute.js']) assert.doesNotMatch(lies(f).replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''), /https?:\/\//, f);
});

test('every picture is there, none is heavy, and the film fits a phone', () => {
  const kB = f => statSync(join(ORT, f)).size / 1000;
  for (const m of SEITE.matchAll(/start\/(bilder\/[\w-]+\.\w+)/g)) {
    assert.ok(existsSync(join(ORT, m[1])), m[1]);
    assert.ok(kB(m[1]) < 260, `${m[1]}: ${kB(m[1])} kB`);
  }
  for (const [f, hoechstens] of [['gross', 12000], ['klein', 6000]]) assert.ok(kB(`film/minute-${f}.mp4`) < hoechstens, `${f}: ${kB(`film/minute-${f}.mp4`)} kB`); // prettier-ignore
});

test('it is set into the site: nothing is left open, notes of ours stay at home, one version for all its pieces', () => {
  const Z = mkdtempSync(join(tmpdir(), 'startseite-'));
  try {
    execFileSync('python3', [join(ORT, 'setzen.py'), Z, 'https://beispiel.example/', 'offen'], { stdio: 'pipe' });
    const t = readFileSync(join(Z, 'index.html'), 'utf8'),
      V = t.match(/start\/start\.js\?v=(\w{8})/)[1];
    assert.doesNotMatch(t, /\{\{|<!--/);
    assert.ok(t.includes(`<title>${NAME}: dein Garten in 3D</title>`));
    assert.ok(t.includes(`content="${FEST || 'https://beispiel.example'}/start/bilder/vorschau.jpg"`));
    assert.ok(t.includes(`start/start.css?v=${V}`));
    assert.ok(readFileSync(join(Z, 'start/start.js'), 'utf8').includes(`'./minute.js?v=${V}'`));
    for (const m of t.matchAll(/(?:src|srcset|href)="(start\/[^"?]+)/g)) assert.ok(existsSync(join(Z, m[1])), m[1]);
    // the ways out of the page: to pages the site has (viz3/planer, viz3/planer/erprobung/seiten)
    for (const m of t.matchAll(/href="((?!start\/|https?:|#|\.\/)[^"]+)"/g)) {
      const f = m[1].split(/[?#]/)[0].replace(/\/$/, '/index').replace(/\.html$/, '');
      assert.ok([`../${f}.html`, `../seiten/${f}.html`, `../../${f.replace(/^planer\//, '')}.html`].some(p => existsSync(join(ORT, p))) || ['planer/garten', 'quellen'].includes(f) || f.startsWith('planer/schrift/') || f === 'planer/schrift/schrift.css', m[1]); // prettier-ignore
    }
  } finally {
    rmSync(Z, { recursive: true, force: true });
  }
});

test('the product film, with its voice, is offered where it lies beside the page, and only there', () => {
  const Z = mkdtempSync(join(tmpdir(), 'startseite-')),
    setz = () => {
      execFileSync('python3', [join(ORT, 'setzen.py'), Z, '', 'offen'], { stdio: 'pipe' });
      return readFileSync(join(Z, 'index.html'), 'utf8');
    };
  try {
    assert.doesNotMatch(setz(), /id="ton"/);
    assert.ok(!existsSync(join(Z, 'start/film.js')));
    mkdirSync(join(Z, 'planer/film'), { recursive: true });
    writeFileSync(join(Z, 'planer/film/planer.mp4'), '');
    const t = setz(),
      dauer = +readFileSync(new URL('../../planer/film.js', import.meta.url), 'utf8').match(/dauer: (\d+)/)[1],
      V = t.match(/start\/start\.js\?v=(\w{8})/)[1];
    assert.match(t, new RegExp(`<button[^>]*id="ton"[^>]*>Film mit Ton ansehen <small>${Math.floor(dauer / 60)}:${String(dauer % 60).padStart(2, '0')}</small></button>`));
    // (its player is the planner's own, in a piece of the page with the version of all the others)
    assert.match(readFileSync(join(Z, 'start/film.js'), 'utf8'), /film\/planer\.mp4/);
    assert.ok(readFileSync(join(Z, 'start/start.js'), 'utf8').includes(`'./film.js?v=${V}'`));
  } finally {
    rmSync(Z, { recursive: true, force: true });
  }
});
