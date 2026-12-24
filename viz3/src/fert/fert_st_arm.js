// V39: the arm at work, a person beside it (fert/fert_station.js) – drawn in gg/gg_fs_arm.js
import { FSTATION } from './fert_station.js';
FSTATION.neu({
  id: 'arm_laser',
  schritt: 'gravur',
  wege: ['arm'],
  kap: 'gravur',
  schritte: () => [
    ['legt', 7, 'Ins Magazin legen', 'Die Bretter kommen auf den Heber. Er hält das oberste immer auf gleicher Höhe.'],
    ['start', 5, 'Knopf drücken, hinter die Linie', 'Ab jetzt arbeitet der Arm, im gelben Feld steht niemand mehr.'], // prettier-ignore
    ['holt', 8, 'Der Arm legt ein', 'Greifer auf, an den langen Kanten fassen, heben, schwenken, in den Laser.'],
    ['brennt', 7, 'Linie für Linie', 'Deckel zu, der Strahl brennt das Zeichen ein, der Rauch wird abgesaugt. Rund acht Minuten je Brett.'], // prettier-ignore
    ['stapel', 8.5, 'Heraus auf den Stapel', 'Und gleich das nächste. Allein bleibt der Laser trotzdem nie, einer ist immer in der Nähe.'], // prettier-ignore
  ],
});
FSTATION.neu({
  id: 'arm_tauch',
  schritt: 'oelen',
  wege: ['arm'],
  kap: 'oel',
  schritte: () => [
    [
      'legt',
      4.6,
      'Ins Magazin legen',
      'Fertig geschliffen und entstaubt. Was jetzt noch an Staub darauf liegt, schwimmt später im Öl.',
    ],
    ['deckel', 5, 'Deckel auf', 'Das Bad ist nur offen, solange es gebraucht wird. An der Luft wird das Öl zäh.'],
    ['start', 4, 'Knopf drücken, hinter die Linie', 'Der Arm fährt erst los, wenn niemand mehr im gelben Feld steht.'],
    ['holt', 7, 'Der Arm holt das oberste', 'Er fasst es an den langen Kanten und schwenkt es über das Bad.'],
    ['taucht', 6.4, 'Schräg ins Öl', 'Mit der Schmalseite zuerst, dann waagerecht: So bleibt kaum Luft darunter.'],
    ['tropft', 5.5, 'Abtropfen lassen', 'Schräg heraus und über das Blech. Was abläuft, fließt ins Bad zurück.'],
    [
      'wagen',
      8.8,
      'Fach für Fach in den Wagen',
      'Die Gabel klappt nach vorn und legt es auf Spitzen ab, von oben nach unten. Zwei Tage, bis man es anfassen kann.',
    ],
  ],
});
FSTATION.neu({
  id: 'arm_packen',
  schritt: 'verpacken',
  wege: ['arm'],
  kap: 'packen',
  schritte: () => [
    ['karton', 7, 'Karton in Passform', 'Laschen auf, über die Rollen bis an den Anschlag, dann der Knopf.'],
    [
      'greift',
      7,
      'Der Arm legt ein',
      'Senkrecht hinein, damit sich keine Ecke stößt. Der Greifer öffnet erst, wenn das Brett liegt.',
    ],
    [
      'set',
      9,
      'Das Pflegeset dazu',
      'Ein Bogen Papier, dann Leinölfirnis, Schleifschwamm und Tuch. Der Arm holt schon das nächste Brett.',
    ],
    ['zu', 7.5, 'Zu und kleben', 'Erst die kurzen Laschen, dann die langen, ein Streifen Klebeband darüber.'],
    [
      'weg',
      6,
      'Ein Paket mehr',
      'Kartons sind für Hände gemacht: Falten und Kleben bleibt beim Menschen.',
      { schau: 'paket' },
    ],
  ],
});
FSTATION.neu({
  id: 'arm_schleif',
  schritt: ['schleifen', 'fein'],
  wege: ['arm'],
  kap: 'hand',
  schritte: () => [
    ['legt', 6, 'Auf die Sauger legen', 'Unterdruck hält das Brett von unten fest, so bleiben Fläche und Kanten frei.'],
    ['start', 4, 'Knopf drücken, hinter die Linie', 'Die Bleistiftstriche zeigen später, wo der Teller schon war.'],
    [
      'flaeche',
      9,
      'Bahn neben Bahn',
      'Immer gleich schnell und gleich fest: Zu viel Druck gibt Mulden. Der Staub geht durch den Schlauch.',
    ],
    [
      'kanten',
      8.5,
      'Dann die Kanten',
      'Der Teller klappt hoch: hinten, links und rechts. Die vierte kommt nach dem Wenden.',
    ],
    ['wendet', 6.5, 'Wenden', 'Der Arm steht still, erst dann greift jemand hinein. Hebel auf, umdrehen, Hebel zu.'],
    ['zweite', 8.9, 'Die andere Seite', 'Rille und Fasen bleiben Handarbeit, für die ist der Teller zu groß.'],
  ],
});
