// planer: a garden as a file (src/grund/ablage/teilen.js): out, in again, and what comes from strangers. Pure, in node. The link: planer_teilen_link.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';

const bsp = n =>
    GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  ohneId = p => ({ ...p, id: '' }),
  datei = t => new Blob([t], { type: 'application/json' });

test('the name of the file: what the garden is called, in letters every system takes', () => {
  for (const [name, soll] of [
    ['Garten am Hang', 'Garten-am-Hang.garten.json'],
    ['Müllers Gärtchen (Süd) – Straße 3', 'Muellers-Gaertchen-Sued-Strasse-3.garten.json'],
    ['../../etc/passwd', 'etc-passwd.garten.json'],
    ['🌳', 'Garten.garten.json'],
  ])
    assert.equal(TEILEN.alsDatei({ ...bsp('eben'), name }).name, soll);
});

test('out and in again: the same garden, and a file a person can read', async () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = bsp(n),
      { text } = TEILEN.alsDatei(p),
      r = await TEILEN.ausDatei(datei(text));
    assert.deepEqual(r.fehler, []);
    assert.deepEqual(ohneId(r.paket), ohneId(p));
    const Z = text.split('\n');
    assert.ok(Z.length > p.bestand.length + 5 && Z.length < 200, Z.length + ' lines');
    assert.ok(
      Z.some(z => /^\s*\{"id":"baum1",.*\},$/.test(z)),
      'one thing, one line'
    );
  }
});

test('from a file a garden comes in beside those that are there: with a name of its own on the shelf', async () => {
  const { text } = TEILEN.alsDatei(bsp('eben')),
    a = (await TEILEN.ausDatei(datei(text))).paket,
    b = (await TEILEN.ausDatei(text)).paket; // (a text will do, too)
  assert.match(a.id, /^g-/);
  assert.notEqual(a.id, b.id);
});

test('all gardens in one file', async () => {
  const L = [bsp('eben'), bsp('hang')],
    { name, text } = TEILEN.alsDatei(L);
  assert.match(name, /^Meine-Gaerten-\d{4}-\d\d-\d\d\.garten\.json$/);
  const r = await TEILEN.ausDatei(datei(text));
  assert.deepEqual(r.fehler, []);
  assert.deepEqual(r.pakete.map(ohneId), L.map(ohneId));
  assert.equal(r.paket, r.pakete[0]);
  // one of them is broken: the others come, and it is said
  const j = JSON.parse(text);
  j.gaerten[0].grenze = [];
  const q = await TEILEN.ausDatei(JSON.stringify(j));
  assert.deepEqual([q.pakete.length, q.fehler.length, q.hinweise.length], [1, 0, 1]);
  assert.match(q.hinweise[0], /Garten auf ebenem Land.*Grenze/);
});

test('what is no garden is said in a sentence', async () => {
  for (const [t, wort] of [
    ['', /keine Garten-Datei/],
    ['hallo', /keine Garten-Datei/],
    ['[1,2]', /keine Garten-Datei/],
    ['{"v":1}', /Ort/],
    ['{"v":1,"art":"gaerten","gaerten":[]}', /keine Garten-Datei/],
    ['{"art":"pavillon-ratscher-entwurf","v":1,"entwuerfe":[]}', /kein ganzer Garten.*Aus Datei laden/],
    [JSON.stringify({ ...bsp('eben'), v: 7 }), /neueren Fassung/],
    ['['.repeat(200000), /keine Garten-Datei/],
    [`{"v":1,"x":${'['.repeat(5000)}${']'.repeat(5000)}}`, /keine Garten-Datei/],
  ]) {
    const r = await TEILEN.ausDatei(datei(t));
    assert.equal(r.paket, null, t.slice(0, 40));
    assert.deepEqual(r.pakete, []);
    assert.match(r.fehler.join(' '), wort);
  }
  const r = await TEILEN.ausDatei({ size: 1e9, text: async () => assert.fail('never read') });
  assert.match(r.fehler[0], /zu groß/);
  const s = await TEILEN.ausDatei({ size: 10, text: async () => Promise.reject(new Error('weg')) });
  assert.match(s.fehler[0], /lesen/);
});

test('words of a stranger: no markup, no hidden signs, no address that does something', async () => {
  const p = bsp('eben');
  p.name = 'Mein <img src=x onerror=alert(1)>\u202egarten\u0007';
  p.notiz = 'Zeile 1\nZeile 2 <b>fett</b>';
  p.quellen = [
    { was: 'a', link: 'javascript:alert(1)' },
    { was: 'b', link: 'https://basemap.de/x?y=1' },
    { was: 'c', link: ' JaVaScRiPt:alert(1)' },
    { was: 'd', link: 'data:text/html,x' },
  ];
  const roh = JSON.stringify(p).replace(/^\{/, '{"__proto__":{"boese":1},"constructor":{"prototype":{"boese":1}},');
  const { paket: q } = await TEILEN.ausDatei(roh);
  assert.equal(q.name, 'Mein ‹img src=x onerror=alert(1)› garten');
  assert.equal(q.notiz, 'Zeile 1\nZeile 2 ‹b›fett‹/b›');
  assert.deepEqual(
    q.quellen.map(e => e.link),
    ['', 'https://basemap.de/x?y=1', '', '']
  );
  assert.equal(q.boese, undefined);
  assert.equal({}.boese, undefined);
  assert.deepEqual(Object.getPrototypeOf(q), Object.prototype);
  assert.ok(!Object.hasOwn(q, '__proto__') && !Object.hasOwn(q, 'constructor'));
});
