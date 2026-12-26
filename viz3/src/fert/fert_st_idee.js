// V47: the new ideas (fert/fert_wege.js IDEEN), as one watches them – drawn in gg/gg_fs_idee.js
// Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach wie wir noch effizienter Bretter produzieren können“
import { FSTATION } from './fert_station.js';
import { FBLOCK } from './fert_block.js';
FSTATION.neu({
  id: 'blockrund',
  schritt: 'format',
  wege: ['fein'],
  kap: 'saegen',
  ersetzt: ['rundum'],
  schritte: B => [
    ['schleifen', 9, 'Den ganzen Block schleifen', `Längs mit der Faser: 80, 120, 150. Vier lange Seiten, statt ${FBLOCK.plan(B).n} Bretter rundum.`], // prettier-ignore
    ['ecken', 9, 'Dann die vier langen Ecken', 'Die Kantenfräse rundet sie in einem Zug. Erst jetzt, sonst rollt der Schleifer über die Ecke.'], // prettier-ignore
    [
      'fuehlen',
      5,
      'Fertig, ehe die Säge kommt',
      'Jedes Brett, das von diesem Block fällt, hat schon glatte Seiten und runde Ecken.',
    ],
  ],
});
FSTATION.neu({
  id: 'vnut',
  schritt: 'kante',
  wege: ['vnut'],
  kap: 'saegen',
  ersetzt: ['vnut'],
  schritte: B => [
    ['nuten', 10.5, 'Eine V-Nut, wo die Säge schneidet', `Die Führung greift in die Nut davor: So stimmt der Abstand jedes Mal, ${FBLOCK.plan(B).hub} Millimeter.`], // prettier-ignore
    ['weiter', 7, 'Nut für Nut rundum', 'Dann den Block drehen, bis jede Nut einmal herumläuft.'],
    ['probe', 6.5, 'So kommt jedes Brett heraus', 'Das Band läuft durch die Mitte der Nut. An einem Reststück sieht man es vorher: Beide Kanten sind schon gebrochen.'], // prettier-ignore
  ],
});
FSTATION.neu({
  id: 'feld',
  schritt: 'fein',
  wege: ['feld'],
  kap: 'hand',
  schritte: () => [
    ['legen', 6.5, 'Sechs Bretter in einen Rahmen', 'Dicht an dicht auf der Antirutschmatte, zum Schluss der Keil.'], // prettier-ignore
    [
      'bahnen',
      11,
      'Eine einzige große Fläche',
      'Erst 150, dann 240, längs über alle sechs. An keiner Kante kippt der Schleifer.',
    ],
    [
      'fuehlen',
      5.5,
      'Die Fugen spürt man nicht mehr',
      'Steht eins höher, kommt es heraus und wird für sich fertig. Dann wenden, noch einmal.',
    ],
  ],
});
