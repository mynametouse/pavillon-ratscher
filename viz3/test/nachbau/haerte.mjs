// v25-haerte: everything once, on the model without a browser (lauf.mjs, seite.mjs) – what haerte_seite.js does inside the page, card by card.
//   node viz3/test/nachbau/haerte.mjs karten 1/4        every card of every shelf, the first of four slices (…:kurz – without every button)
//   node viz3/test/nachbau/haerte.mjs karten typ=laube,bank   only cards whose name, group or shelf has one of these words in it
// Prints one line a card, then the finds: what, how often, the steps before it. Exit code 1 when there are any.
import fs from 'node:fs';
import { starte } from './lauf.mjs';
const [teil = 'karten', wahl = '1/1', ...mehr] = process.argv.slice(2),
  MIN = +(process.env.MINUTEN || 14),
  SUCHE = process.env.SUCHE || '?modus=garten&gg=1&bauphase=0&lage=echt';
const T = await starte({ suche: SUCHE, uhr: 'rechenzeit' }),
  { E } = T;
(0, eval)(fs.readFileSync(new URL('./haerte_seite.js', import.meta.url), 'utf8'));
const H = window.HAERTE;
H.extern = () => T.FEHLER.splice(0);
const zeile = t => process.stdout.write(t + '\n');
await T.ruhe(800);
const s = await H.start();
zeile(
  `gestartet in ${Math.round(T.zeit.fertig / 1000)} s, ${Math.round(process.memoryUsage().rss / 1e6)} MB, ${JSON.stringify(s)}`
);
const t0 = Date.now(),
  reicht = () => (Date.now() - t0) / 60000 < MIN;
const { TEILE } = await import('./teile.mjs');
let raus = {};
try {
  raus = (await TEILE[teil]({ T, H, E, wahl, mehr, zeile, reicht })) || {};
} catch (e) {
  H.fund('Der Test selbst ist abgebrochen', String(e.stack || e).slice(0, 900));
}
zeile(`\n${H.n} Handlungen in ${Math.round((Date.now() - t0) / 1000)} s, ${H.funde.length} Funde`);
for (const f of H.funde)
  zeile(`\nFUND ${f.art} (${f.n}×): ${f.was}\n     ${f.mehr}\n     Weg: ${f.weg.slice(-8).join(' → ')}`);
if (H.teuer.length)
  zeile(
    '\nlangsam: ' +
      H.teuer
        .sort((a, b) => b[0] - a[0])
        .slice(0, 15)
        .map(e => e.join(' ms '))
        .join('\n         ')
  );
if (process.env.AUS)
  fs.writeFileSync(
    process.env.AUS,
    JSON.stringify({ teil, wahl, n: H.n, funde: H.funde, karten: H.karten, teuer: H.teuer, ...raus }, null, 1)
  );
zeile('ENDE ' + JSON.stringify({ n: H.n, funde: H.funde.length, ...raus }));
process.exit(H.funde.length ? 1 : 0);
