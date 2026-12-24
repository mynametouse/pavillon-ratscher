// V39: trimming on the sliding table saw or with a rail, the wide belt sander, the joiner's one (fert/fert_station.js) – drawn in gg/gg_fs_saege.js
import { FBRETT } from './fert_brett.js';
import { FSTATION } from './fert_station.js';
// how much goes off at the sides, in words: 1 … 3 mm
const rundum = B => {
  const R = FBRETT.roh(B),
    [a, b] = [R.rl, R.rb].sort((p, q) => p - q),
    mm = v => (v === 1 ? 'ein Millimeter' : `${String(v).replace('.', ',')} Millimeter`);
  return a === b ? `Rundum ${a === 1 ? 'geht' : 'gehen'} ${mm(a)} weg` : `Rundum gehen ein bis ${mm(b)} weg`;
};
FSTATION.neu({
  id: 'formatsaege',
  schritt: 'format',
  wege: ['format'],
  kap: 'hand',
  schritte: B => [
    [
      'auflegen',
      6,
      'Auf den Schiebetisch',
      'Der Rohling kommt an den Anschlag, der Druckschuh hält ihn fest. So bleiben die Hände weg vom Blatt.',
    ],
    ['an', 3.5, 'Säge an', 'Die Absaugung läuft mit. Erst wenn das Blatt voll dreht, geht es los.'],
    [
      'seite1',
      5,
      'Die erste Seite',
      `${rundum(B)}. Das Blatt ist breiter als das, darum fallen nur Späne, der Leim ist mit weg.`,
    ],
    [
      'seite2',
      8.5,
      'Drehen, zweite Seite',
      'Immer die frische Kante an den Anschlag: Dann stimmt der rechte Winkel von allein.',
    ],
    ['seite3', 8.5, 'Dritte Seite mit Anschlagreiter', 'Der Reiter am Anschlag gibt jetzt die Länge vor.'],
    ['seite4', 8.5, 'Vierte Seite', 'Der zweite Reiter gibt die Breite. Jedes Brett wird genau gleich groß.'],
    ['fertig', 6, 'Säge aus, Kante ansehen', 'Glatt und ohne Leim: Ab auf den Stapel, das nächste.'],
  ],
});
FSTATION.neu({
  id: 'breitband',
  schritt: ['planen-o', 'planen-u'],
  wege: ['breitband'],
  kap: 'hand',
  schritte: B => [
    [
      'auflegen',
      6,
      'Auf das Band legen',
      'Erst einschalten: Schleifband, Absaugung, Druckluft. Der Rohling hat noch die Rillen der Bandsäge.',
    ],
    ['oben', 5, 'Er zieht ihn von selbst ein', 'Das breite Schleifband nimmt die ganze Fläche auf einmal.'],
    [
      'wenden',
      7,
      'Hinten kommt er eben heraus',
      'Nach wenigen Durchgängen ist keine Rille mehr da. Dann umdrehen und zurück nach vorn.',
    ],
    ['unten', 7, 'Die andere Seite', 'Dieselbe Höhe für alle Bretter, einmal eingestellt.'],
    ['fertig', 6.5, 'Beide Seiten plan', `Jetzt ist es ${(B.h / 10).toString().replace('.', ',')} cm dick, überall gleich.`], // prettier-ignore
  ],
});
FSTATION.neu({
  id: 'breitbandfein',
  schritt: ['schleifen', 'fein'],
  wege: ['breitband'],
  kap: 'hand',
  schritte: B =>
    [
      [
        'ein',
        5,
        'Noch einmal durch, feineres Band',
        'Dieselbe Maschine, jetzt mit feinem Korn. Die Unterseite ist schon durch.',
      ],
      ['durch', 5, 'Ein ganz dünner Zug', 'Er nimmt nur noch die Riefen des groben Bandes weg.'],
      [
        'heraus',
        4.5,
        'Zur Werkbank',
        'Die Flächen sind fertig. Was tiefer oder schräg liegt, erreicht das Band nicht.',
      ],
      ['kanten', 8.5, 'Die Kanten von Hand', 'Mit dem Schleifklotz rundum, immer an der Fase entlang.'],
      B.rille && ['rille', 6, 'Und die Saftrille', 'Ein Rundstab mit Schleifpapier passt genau hinein.'],
      ['stauben', 6.5, 'Abfegen und ansehen', 'Schräg gegen das Licht sieht man, ob noch irgendwo eine Riefe steht.'],
    ].filter(Boolean),
});
FSTATION.neu({
  id: 'schiene',
  schritt: 'format',
  wege: ['schiene'],
  kap: 'hand',
  schritte: B => [
    [
      'schiene',
      5.5,
      'Die Schiene auf den Riss',
      'Das Brett liegt auf zwei Leisten, sonst sägt man in den Tisch. Zwei Spannhebel halten die Schiene.',
    ],
    ['schnitt', 6, 'Eintauchen, durchziehen', `${rundum(B)}. Schlauch und Kabel laufen hinten mit, nichts darf haken.`],
    ['seite2', 8, 'Drehen, Winkel anlegen', 'Der rechte Winkel stimmt nur, wenn man ihn jedes Mal misst.'],
    ['seite3', 8, 'Dritte Seite', 'Lösen, drehen, messen, spannen: Das dauert länger als das Sägen selbst.'],
    ['seite4', 8, 'Vierte Seite', 'Die frische Kante kommt immer nach links an den Winkel.'],
    ['fertig', 5.5, 'Rundum sauber', 'Ein Blick über die Kante, dann auf den Stapel.'],
  ],
});
FSTATION.neu({
  id: 'lohn',
  schritt: ['planen-o', 'planen-u'],
  wege: ['lohn'],
  kap: 'hand',
  schritte: B => [
    [
      'laden',
      7,
      'Alle Rohlinge auf den Wagen',
      'Zu zweit ist ein Block schnell verladen. Vorher fragen, ob der Tischler Stirnholz annimmt.',
    ],
    [
      'auflegen',
      8,
      'Beim Tischler: Er legt auf',
      'Sein Breitbandschleifer hat zehnmal so viel Kraft wie ein Trommelschleifer. Ein Rohling folgt dem anderen.',
    ],
    [
      'abnehmen',
      8,
      'Hinten kommen sie eben heraus',
      'Einer nimmt ab und stapelt. Danach dasselbe mit der anderen Seite.',
    ],
    [
      'zurueck',
      6.5,
      'Wieder zu Hause',
      `Nach etwa einer halben Stunde sind alle Bretter eines Blocks plan, ${(B.h / 10).toString().replace('.', ',')} cm dick.`,
    ],
  ],
});
