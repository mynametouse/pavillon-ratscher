// V39: oil, water and smoke, as one watches it (fert/fert_station.js) – drawn in gg/gg_fs_oel.js
import { FSTATION } from './fert_station.js';
FSTATION.neu({
  id: 'tauchbad',
  schritt: 'oelen',
  wege: ['tauch'],
  kap: 'oel',
  schritte: () => [
    ['korb', 7, 'Zwei Bretter in den Korb', 'Hochkant und mit Abstand, damit das Öl an beide Seiten kommt.'],
    [
      'tauchen',
      5.5,
      'Langsam ins Öl',
      'Der Korb sinkt, der Pegel steigt, bis beide Bretter ganz im Leinölfirnis stehen.',
    ],
    ['zehn', 4, 'Zehn Sekunden warten', 'Stirnholz saugt: Aus den Poren steigen Blasen auf.', { warten: true }],
    ['heben', 5.5, 'Herausheben', 'Ebenso langsam wieder hoch. Das meiste läuft gleich ins Bad zurück.'],
    [
      'tropfen',
      4.5,
      'Schräg abtropfen lassen',
      'Über die tiefe Ecke läuft der Rest zurück. Dann Deckel zu, an der Luft wird das Öl zäh.',
    ],
    ['wischen', 8, 'Überstand abwischen', 'Erst die eine Seite, dann die andere. Was stehen bleibt, klebt.'],
    ['wagen', 5, 'Hochkant in den Wagen', 'Zwischen Holzstifte, so kommt Luft an beide Seiten.'],
    [
      'zwei',
      9,
      'Das zweite genauso',
      'Zwei Tage, bis man sie anfassen kann. Das ölige Tuch danach flach ausbreiten, es kann sich selbst entzünden.',
    ],
  ],
});
FSTATION.neu({
  id: 'leisten',
  schritt: 'oelen',
  wege: ['spitzen'],
  kap: 'oel',
  schritte: () => [
    [
      'rolle',
      7,
      'Oben dünn aufrollen',
      'Das Brett liegt auf Spitzen. Bahn für Bahn, jede überlappt die vorige ein wenig.',
    ],
    ['pinsel', 5.5, 'Kanten mit dem Pinsel', 'Einmal rundum, auch in die Schräge.'],
    [
      'wenden',
      3.5,
      'Auf die Spitzen wenden',
      'Nur an den Kanten fassen. Die Spitzen lassen im nassen Öl kaum eine Spur.',
    ],
    ['zwei', 6, 'Die zweite Seite', 'Noch einmal Bahn für Bahn: So sind beide Seiten in einem Gang geölt.'],
    [
      'warten',
      4.5,
      'Zwanzig Minuten einziehen',
      'Was das Holz nicht nimmt, steht als Pfützen darauf.',
      { warten: true },
    ],
    ['tuch', 6.5, 'Überstand abnehmen', 'Oben und unten, sonst wird es klebrig.'],
    [
      'weiter',
      8,
      'Ins Gestell, das nächste',
      'Leisten mit Spitzen übereinander: Ein ganzer Block trocknet auf einem Quadratmeter.',
    ],
  ],
});
FSTATION.neu({
  id: 'oelregal',
  schritt: 'oelen',
  wege: ['regal'],
  kap: 'oel',
  schritte: () => [
    ['rolle', 6.5, 'Oberseite und Kanten rollen', 'Wenig Öl auf die Rolle, Bahn für Bahn von links nach rechts.'],
    ['hochkant', 7, 'Aufstellen, die Unterseite', 'Das Brett steht auf der langen Kante, die linke Hand hält es oben.'],
    ['fach', 5.5, 'Ins Trockenregal schieben', 'Es liegt auf zwei schmalen Leisten, Luft kommt von oben und unten.'],
    [
      'warten',
      4.5,
      'Zwanzig Minuten einziehen',
      'Was das Holz nicht nimmt, bleibt in Pfützen stehen.',
      { warten: true },
    ],
    ['tuch', 8, 'Überstand abnehmen', 'Halb herausziehen, oben und unten abwischen, zurückschieben.'],
    ['naechstes', 5.5, 'Fach für Fach', 'So geht es das Regal hinauf, 24 Bretter haben Platz.'],
  ],
});
FSTATION.neu({
  id: 'grossekiste',
  schritt: 'raeuchern',
  wege: ['gross'],
  kap: 'rauch',
  schritte: () => [
    ['einschub', 6.5, 'Alle Bretter auf einmal', '24 Bretter stehen auf der Kante im Einschub, mit Abstand: Zu eng gestellt bleiben helle Streifen.'], // prettier-ignore
    ['tuer', 4, 'Tür zu, Spanner zu', 'Eine Dichtung ringsum, damit kein Gas hinausgeht.'],
    ['schale', 6.5, 'Salmiakgeist in die Schale', 'Nur draußen, mit Atemschutz, dichter Brille und Handschuhen.'],
    ['klappe', 6.5, 'Durch die Klappe hinein', 'Schale hineinschieben, Klappe zu, beide Riegel quer.'],
    [
      'nacht',
      6,
      'Über Nacht',
      'Das Ammoniak färbt die Gerbsäure der Eiche dunkel, tief ins Holz hinein.',
      { warten: true },
    ],
    ['lueften', 5.7, 'Öffnen und zurücktreten', 'Erst wenn das Gas abgezogen ist, wieder herangehen.'],
    ['heraus', 6.2, 'Heraus kommt Räuchereiche', 'Die Farbe sitzt im Holz, nicht nur darauf.'],
  ],
});
FSTATION.neu({
  id: 'spruehen',
  schritt: 'waessern',
  wege: ['spruehen'],
  kap: 'hand',
  schritte: () => [
    ['flasche', 3.5, 'Sprühflasche mit Wasser', 'Alle Bretter liegen schon im Regal, keines muss dafür auf den Tisch.'],
    ['oben', 8, 'Fach für Fach von oben', 'Feiner Nebel, keine Pfützen: Das Holz wird sofort dunkler.'],
    ['unten', 7, 'Dann von unten', 'Beide Seiten gleich nass, sonst wird das Brett krumm.'],
    [
      'trocken',
      6,
      'Trocknen lassen',
      'Rund anderthalb Stunden. Die Fasern stellen sich auf, der nächste Schliff nimmt sie weg.',
      { warten: true },
    ],
  ],
});
FSTATION.neu({
  id: 'nebel',
  schritt: 'waessern',
  wege: ['nebel'],
  kap: 'hand',
  schritte: () => [
    ['schieben', 4.5, 'Den Wagen unter die Haube', 'Die Bretter bleiben, wo sie nach dem Schleifen stehen.'],
    ['vorhang', 4, 'Folie zu', 'So bleibt der Nebel, wo er hingehört.'],
    ['ventil', 4, 'Ventil auf', 'Pumpe und Strom stehen draußen: Nebel und Strom vertragen sich nicht.'],
    ['nebel', 7, 'Nebel von allen Seiten', 'Die Bretter stehen auf der Kante, beide Seiten werden gleich nass.'],
    ['zu', 4.5, 'Ventil zu, Folie auf', 'Eine Handbewegung für den ganzen Wagen.'],
    [
      'trocken',
      6,
      'Trocknen lassen',
      'Rund anderthalb Stunden. Die Fasern stellen sich auf, der nächste Schliff nimmt sie weg.',
      { warten: true },
    ],
  ],
});
FSTATION.neu({
  id: 'schrank',
  schritt: 'raeuchern',
  wege: ['schrank'],
  kap: 'rauch',
  schritte: () => [
    ['wagen', 5, 'Der ganze Wagen hinein', 'Kein Umstapeln: Die Bretter bleiben auf der Kante im Trockenwagen stehen.'],
    ['schale', 8.6, 'Salmiakgeist unter den Wagen', 'Nur draußen, mit Atemschutz, dichter Brille und Handschuhen.'],
    ['tuer', 5.5, 'Tür zu, zwei Hebel', 'Die Hebel drücken die Dichtung ringsum an.'],
    [
      'luefter',
      3,
      'Kleiner Lüfter an',
      'Er verteilt das Gas. Kein Kupfer, kein Messing: Ammoniak frisst beides, auch im Motor.',
    ],
    [
      'nacht',
      6.5,
      'Über Nacht',
      'Das Ammoniak färbt die Gerbsäure der Eiche dunkel, tief ins Holz hinein.',
      { warten: true },
    ],
    ['lueften', 6, 'Öffnen und zurücktreten', 'Erst wenn das Gas abgezogen ist, wieder herangehen.'],
    ['heraus', 5.3, 'Heraus kommt Räuchereiche', 'Alle Bretter gleich dunkel, die Farbe sitzt im Holz.'],
  ],
});
