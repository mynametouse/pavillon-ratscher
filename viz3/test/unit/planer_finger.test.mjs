// The garden mode with fingers (gg/gg_finger.js): the modules write their hints for mouse and keys, the phone shows words for fingers and buttons that press the keys
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GGFINGER as F } from '../../src/gg/gg_finger.js';
const lies = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8'),
  T = t =>
    F.lies(t)
      .knoepfe.map(k => k.join(':'))
      .join(' ');

test('a hint for the mouse: tapping for clicking, a button for every key that does something', () => {
  assert.deepEqual(F.lies('Gartenlaube · Klick setzt · R dreht · Mausrad zoomt · Esc legt weg'), {
    text: 'Gartenlaube · Tippen setzt',
    knoepfe: [['Drehen', 'r'], ['Weglegen', 'Escape']],
  }); // prettier-ignore
  const l = F.lies('Klick: Ecke · Doppelklick oder Eingabe: fertig · Rücktaste: Ecke zurück · Esc: Schluss · Alt frei');
  assert.equal(l.text, 'Tippen: Ecke');
  assert.deepEqual(l.knoepfe, [['Fertig', 'Enter'], ['Einen zurück', 'Backspace'], ['Weglegen', 'Escape']]); // prettier-ignore
  // on foot Esc belongs to the mouse, so the modules name Q there: the button is the same
  assert.equal(
    T('Bank · Mausrad dreht · Klick setzt · Q abbrechen · E Vorhandenes anfassen · Alt Maus frei'),
    'Drehen:r Weglegen:Escape'
  );
  // the wheel makes bigger and smaller: two buttons; putting away always stands last
  assert.equal(
    T('Apfel: 3 m hoch · Esc legt weg · Mausrad oder + und − ändert die Größe'),
    'Größer:+ Kleiner:- Weglegen:Escape'
  );
  assert.deepEqual(F.lies(''), { text: '', knoepfe: [] });
  assert.deepEqual(F.lies(null), { text: '', knoepfe: [] });
});

test('no hint of the modules keeps a word for the mouse or the name of a key', () => {
  // the hints as they stand in the sources, with the marks and the names of the keys (K('Esc') and the like) taken out
  const H = [];
  for (const n of ['gg_griff', 'gg_szenen', 'gg_zeichnen', 'gg_masse', 'gg_bestand', 'gg_dinge', 'gg_nur', 'gg_rahmen'])
    for (const z of lies(`src/gg/${n}.js`).split('\n'))
      if (!/^\s*(\/\/|\*)/.test(z))
        for (const m of z.matchAll(/`([^`]* · [^`]*)`|'([^']* · [^']*)'/g)) {
          const t = (m[1] || m[2]).replace(/\$\{K\('([^']+)'\)\}/g, '$1').replace(/<[^>]+>/g, '');
          if (/\b(Klick|Mausrad|Esc)\b/.test(t) && !/[$][{]/.test(t)) H.push(t);
        }
  assert.ok(H.length > 6, 'only ' + H.length + ' hints found');
  for (const h of H) {
    const q = F.lies(h);
    assert.doesNotMatch(
      q.text,
      /Klick|klick|Maus|\bEsc\b|\bAlt\b|\bEntf\b|\b[RQXE] (dreht|legt|nimmt|setzt)/,
      h + '  →  ' + q.text
    );
    assert.ok(q.text || q.knoepfe.length, h);
  }
});

test('the lines of „So geht es“: what is written for fingers instead, what only keys can do left out', () => {
  const L = F.zeilen([
    { t: 'Setzen', wie: 'Karte anklicken.', finger: 'Karte antippen.' },
    { t: 'Kopieren', wie: '<span class="gg-key">Strg</span> D' },
    { t: 'Sonne', wie: 'Oben stellst du die Stunde.' },
    { t: 'Nur am Rechner', wie: 'Mausrad zoomt.' },
    { t: 'Weg', wie: 'Ohne Taste.', finger: null },
  ]);
  assert.deepEqual(L.map(z => z.t + ': ' + z.wie), ['Setzen: Karte antippen.', 'Sonne: Oben stellst du die Stunde.']); // prettier-ignore
});

test('without a page, and on a page that does not ask, it is off: the other garden stays as it is', () => {
  assert.equal(F.an(), false);
  assert.equal(F.tippt({ isPrimary: true }), false);
  globalThis.document = { documentElement: { dataset: {} } };
  assert.equal(F.an(), false);
  delete globalThis.document;
  assert.doesNotMatch(lies('shell/head.html') + lies('build.py'), /data-finger/);
});
