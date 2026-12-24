// messknopf (E1.6): die reine Rechnung des Mess-Texts (gg/gg_messen_rein.js), erfundene Zahlen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stat, de, zahl, zeile, text } from '../../src/gg/gg_messen_rein.js';

test('stat: Anzahl, Mittel, langsamste, Anteil über 50 ms, Bilder pro Sekunde', () => {
  const s = stat([20, 40, 60]);
  assert.equal(s.n, 3);
  assert.equal(s.ms, 40);
  assert.equal(s.max, 60);
  assert.equal(s.over, (1 / 3) * 100);
  assert.equal(s.bps, 25);
});

test('stat: leere Liste gibt Nullen, kein NaN und kein Infinity', () => {
  assert.deepEqual(stat([]), { n: 0, ms: 0, max: 0, over: 0, bps: 0 });
});

test('stat: genau 50 ms zählt nicht als über 50 ms', () => {
  assert.equal(stat([50]).over, 0);
  assert.equal(stat([50, 51]).over, 50);
});

test('de: deutsche Zahlen', () => {
  assert.equal(de(26.4), '26,4');
  assert.equal(de(5), '5,0');
  assert.equal(de(123.456, 2), '123,46');
});

test('zahl: an den Grenzen 999, 10 000 und 1 000 000', () => {
  assert.equal(zahl(999), '999');
  assert.equal(zahl(10000), '10 Tsd.');
  assert.equal(zahl(1000000), '1 Mio.');
  assert.equal(zahl(12345), '12,3 Tsd.');
  assert.equal(zahl(1500000), '1,5 Mio.');
});

test('zeile: mit und ohne zusatz', () => {
  const a = { name: 'Plan', stat: stat([20, 40, 60]), calls: 120, tris: 50000 };
  assert.equal(
    zeile(a),
    'Plan: 25 Bilder/s · Ø 40,0 ms · langsamste 60 ms · 33 % über 50 ms · 120 Zeichenaufrufe · 50 Tsd. Dreiecke je Bild'
  );
  assert.equal(
    zeile({ ...a, zusatz: '7,2 ms je Zeigerschritt (40 Schritte)' }),
    zeile(a) + ' · 7,2 ms je Zeigerschritt (40 Schritte)'
  );
});

test('text: zwei Abschnitte, ihre Reihenfolge, Gerät und Datum drin', () => {
  const t = text({
    datum: '24.12.2026',
    gpu: 'Beispielgrafik 9000',
    px: '1366 × 768',
    stufe: 'voll',
    abs: [
      { name: 'Plan', stat: stat([20, 40, 60]), calls: 120, tris: 50000 },
      { name: 'Vogelblick', stat: stat([30, 60]), calls: 200, tris: 80000 },
    ],
    brauser: 'Beispiel-Browser 141',
  });
  const L = t.split('\n');
  assert.equal(L.length, 7);
  assert.equal(L[0], 'Gartenmodus – Messung (Plan, Vogelblick, Ziehen)');
  assert.equal(L[1], 'vom 24.12.2026');
  assert.equal(L[2], 'Grafik: Beispielgrafik 9000');
  assert.equal(L[3], 'Bild 1366 × 768 · Stufe „voll"');
  assert.ok(L[4].startsWith('Plan:'));
  assert.ok(L[5].startsWith('Vogelblick:'));
  assert.equal(L[6], 'Browser: Beispiel-Browser 141');
});

test('Kopfkommentar: die Browser-Datei heißt gg_messen.js (ohne Tippfehler)', async () => {
  const src = await readFile(new URL('../../src/gg/gg_messen_rein.js', import.meta.url), 'utf8');
  const kopf = src.split('\n').slice(0, 5).join('\n');
  assert.match(kopf, /gg\/gg_messen\.js/, 'Kopfkommentar muss die Browser-Datei gg/gg_messen.js nennen');
});
