// V58: whole panels – a slice over the table saw, strips glued to one more board – drawn in gg/gg_fs_teilen.js
// Falko, 29.12.2026, 11:11: „Vielleicht machen wir einfach einen 60er-Block, schneiden immer 10 cm Stirnholz dann ab und kleben die 10 cm dann zum Beispiel zu 5 zu einem 50 x 30 Brett“,
// 20:25: „… sodass man diese Vorgehensweise in allen Varianten … auch für große, kleine, mittlere Bretter eben sehen kann im … Werkstattplaner im Film zum Beispiel“.
import { FSTATION } from './fert_station.js';
import { FBLOCK } from './fert_block.js';
const cm = v => FBLOCK.komma(v / 10),
  ZAHL = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs'],
  gross = w => w[0].toUpperCase() + w.slice(1);
FSTATION.neu({
  id: 'scheibeteilen',
  schritt: 'scheiben',
  wege: ['kreis'],
  kap: 'saegen',
  schritte: (B, w, o) => {
    const P = FBLOCK.geteilt(B, o),
      T = P.teil,
      was = T.k > 1 ? `Aus jeder Scheibe werden ${ZAHL[T.k]} Bretter.` : T.je ? `Rechts bleibt ein Streifen von ${cm(T.streif)} cm.` : 'Was übersteht, fällt weg.'; // prettier-ignore
    return [
      ['anlegen', 6.5, `Der Anschlag steht auf ${cm(T.saege)} cm`, 'Einmal einstellen, dann wird jedes Brett gleich lang. Vorher den Rand sauber schneiden.'], // prettier-ignore
      ['schneiden', 7.5, T.k > 1 ? 'Die Scheibe halbieren' : `Bei ${cm(T.saege)} cm durchsägen`, `Die Schiebelade hält den Winkel. ${was}`], // prettier-ignore
      ['abnehmen', 5.5, T.k > 1 ? `${gross(ZAHL[T.k])} Bretter aus einer Scheibe` : T.je ? 'Ein Brett und ein Streifen' : 'Fertig auf Länge', T.je ? `${P.scheiben} Scheiben geben ${P.scheiben} Bretter und ${P.scheiben} Streifen.` : `${P.scheiben} Scheiben geben ${P.n} Bretter.`], // prettier-ignore
    ];
  },
});
FSTATION.neu({
  id: 'streifenkleben',
  schritt: 'streifen',
  wege: ['leim'],
  kap: 'saegen',
  schritte: (B, w, o) => {
    const P = FBLOCK.geteilt(B, o, true),
      T = P.teil,
      rest = T.rest > 1 ? ` Aus den ${ZAHL[T.rest]} übrigen wird eins von ${cm(T.brett)} × ${cm(B.b)} cm.` : '';
    return [
      ['legen', 7.5, `${gross(ZAHL[T.je])} Streifen nebeneinander`, 'Noch roh, vor dem Schleifen. Jeden zweiten umdrehen, dann wiederholt sich das Muster nicht.'], // prettier-ignore
      ['leimen', 7, 'Leim an die Kanten', 'Dünn und bis an den Rand. Hier liegt Faser an Faser, das hält gut.'], // prettier-ignore
      ['spannen', 8, 'Mit drei Zwingen zusammenziehen', 'Backpapier darunter. Vor dem Festziehen mit dem Gummihammer auf eine Höhe klopfen.'], // prettier-ignore
      ['trocknen', 4, '4 Stunden trocknen', 'In der Zeit gehen die anderen Bretter schon weiter.', { warten: true, min: FBLOCK.TROCKEN }], // prettier-ignore
      ['fertig', 5.5, 'Noch ein Brett', `${P.scheiben} Streifen geben ${T.dazu} Bretter, zusammen ${P.n}.${rest}`], // prettier-ignore
    ];
  },
});
