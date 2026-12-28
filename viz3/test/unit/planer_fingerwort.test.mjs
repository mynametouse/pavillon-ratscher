// the words of the pages for fingers (src/grund/sprache/finger.js), over every sentence there is: the tables of the English layer hold them all, German and English
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FINGERWORT as F } from '../../src/grund/sprache/finger.js';
const EN = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/grund/sprache/en');
const PAARE = fs.readdirSync(EN).flatMap(f => Object.entries(JSON.parse(fs.readFileSync(path.join(EN, f), 'utf8'))));
const luecken = s => (s.match(/\{\w+\}|<\/?\w+>/g) || []).sort().join();

test('clicking becomes tapping, as one says it', () => {
  for (const [a, b] of [
    ['Klick in den Plan: so viel Sonne hat die Stelle', 'Tipp in den Plan: so viel Sonne hat die Stelle'],
    ['Klick es an, ein zweiter Klick nimmt es wieder weg.', 'Tipp es an, ein zweiter Fingertipp nimmt es wieder weg.'],
    ['Ein ganzer Garten mit einem Klick, bei Tag und am Abend', 'Ein ganzer Garten mit einem Fingertipp, bei Tag und am Abend'],
    ['Mit gedrückter Maus ziehen, die Bögen kommen von selbst', 'Mit dem Finger ziehen, die Bögen kommen von selbst'],
    ['Karte links anklicken, dann in den Plan klicken.', 'Karte links antippen, dann in den Plan tippen.'],
    ['Klick für Klick den Weg entlang, Doppelklick beendet. Esc: fertig.', 'Punkt für Punkt den Weg entlang, doppelt tippen beendet.'],
    ['Strg+Z nimmt es zurück.', 'Der Pfeil oben nimmt es zurück.'],
    ['Das Plus auf einer Seite setzt einen neuen Punkt, ein Rechtsklick löscht einen.', 'Das Plus auf einer Seite setzt einen neuen Punkt. Einen Punkt, den du antippst, kannst du löschen.'],
    ['Ein Klick auf den ersten Punkt schließt die Grenze, Enter auch.', 'Ein Fingertipp auf den ersten Punkt schließt die Grenze.'],
    ['Foto hierher ziehen', 'Foto aufnehmen'],
    ['oder klicken und auswählen', 'oder eines auswählen'],
    ['hierher ziehen oder klicken und auswählen', 'aufnehmen oder auswählen'],
    ['Du kannst auch in der Karte suchen: Ziehen verschiebt sie, das Mausrad holt sie näher.', 'Du kannst auch in der Karte suchen: Ziehen verschiebt sie, zwei Finger holen sie näher.'],
  ]) assert.equal(F.de(a), b); // prettier-ignore
  assert.equal(F.en('Click on a month. A second click opens it, double-click closes it.'), 'Tap on a month. A second tap opens it, double-tap closes it.'); // prettier-ignore
  assert.equal(F.en('Paths and beds: hold the mouse button and drag.'), 'Paths and beds: drag with your finger.');
  assert.equal(F.en('Click the first point to close the boundary, or press Enter.'), 'Tap the first point to close the boundary.');
  assert.equal(F.en('The plus on a side adds a new point, a right-click deletes one.'), 'The plus on a side adds a new point. A point you tap can be deleted.'); // prettier-ignore
  assert.equal(F.en('<b>Drag a photo here</b><span>or click and choose</span>'), '<b>Take a photo</b><span>or choose one</span>'); // prettier-ignore
});
test('no sentence of the program loses a gap or a mark on the way, none goes on speaking of clicks', () => {
  assert.ok(PAARE.length > 30000);
  let n = 0;
  for (const [de, en] of PAARE)
    for (const [s, lies] of [[de, F.de], [en, F.en]]) {
      const t = lies(s);
      if (t === s) continue;
      n++;
      assert.equal(luecken(t), luecken(s), s);
      assert.doesNotMatch(t, /[Kk]lick|[Cc]lick|gedrückter Maus|Strg\+Z (nimmt|holt)/, s);
      assert.equal(lies(t), t, 'read twice it stays as it is: ' + s);
    } // prettier-ignore
  assert.ok(n > 400, `${n} sentences`);
  // what is left standing with a click in it
  assert.deepEqual(PAARE.filter(([de]) => /\b(klick|anklick|doppelklick)/i.test(F.de(de))).map(p => p[0]), []);
});
