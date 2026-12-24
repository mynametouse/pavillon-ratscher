// V39 (fert/fert_station.js): the mark of the workshop, and the eye that checks – drawn in gg/gg_fs_laser.js
import { FSTATION } from './fert_station.js';
// one board or four of them: the same machine in two widths
FSTATION.neu({
  id: 'laser',
  schritt: 'gravur',
  wege: ['laser', 'vier'],
  kap: 'gravur',
  schritte: (B, weg) =>
    weg === 'vier'
      ? [
          ['auf', 4.5, 'Deckel auf', 'Der breite Laser hat vier Plätze, jeder mit einem Winkel aus zwei Leisten.'],
          ['hinten', 5.4, 'Erst die hinteren Plätze', 'Zwei auf einmal: eines an den linken Anschlag, das obere hinüber an den rechten.'],
          ['vorn', 5.4, 'Dann die vorderen', 'Sitzt ein Anschlag schief, wird jedes Zeichen dort schief.'],
          ['zu', 4.5, 'Deckel zu, Taste', 'Der Laser brennt nur mit geschlossenem Deckel.'],
          ['brennen', 9, 'Ein Gang für alle vier', 'Zeile für Zeile, ein Zeichen nach dem anderen. Der Schlauch zieht den Rauch ab.'],
          ['raus', 7.5, 'Deckel auf, heraus damit', 'Erst ist der Rauch weg, dann kommen die vorderen heraus.'],
          ['ansehen', 9, 'Alle vier', 'Das oberste wird genau angesehen: Sitzt das Zeichen gerade, ist die Linie dunkel?'],
        ] // prettier-ignore
      : [
          ['auf', 4.5, 'Deckel auf', 'Zwei Gasfedern halten ihn. Der Kopf steht an der Seite, die Wabenplatte ist frei.'],
          ['einlegen', 7, 'Brett an den Anschlag', 'Zwei Leisten bilden eine Ecke. So sitzt das Zeichen auf jedem Brett an derselben Stelle.'],
          ['zu', 4.5, 'Deckel zu, Taste', 'Der Laser brennt nur mit geschlossenem Deckel.'],
          ['brennen', 9, 'Zeile für Zeile', 'Der Kopf fährt hin und her, das Licht brennt die Linien dunkel. Der Schlauch zieht den Rauch ab.'],
          ['raus', 7.5, 'Deckel auf, Brett heraus', 'Erst ist der Rauch weg, dann kommt das Brett heraus.'],
          ['ansehen', 7, 'Ansehen', 'Sitzt das Zeichen gerade, ist die Linie gleichmäßig dunkel? Dann auf den Stapel.'],
        ], // prettier-ignore
});
// the iron: one try, no second
FSTATION.neu({
  id: 'brennstempel',
  schritt: 'gravur',
  wege: ['stempel'],
  kap: 'gravur',
  schritte: () => [
    ['heizen', 6, 'Stempel aufheizen', 'Er steht in seiner Ablage, bis die Lampe von Rot auf Grün springt. Auf dem Reststück liegt schon die Probe.'],
    ['schablone', 5.5, 'Schablone an die Ecke', 'Zwei Leisten greifen um die Kanten, das Fenster zeigt, wohin der Stempel kommt.'],
    ['aufsetzen', 5, 'Stempel ins Fenster', 'Mit beiden Händen am Quergriff, gerade von oben.'],
    ['druecken', 5, 'Drei Sekunden drücken', 'Gleichmäßig, ein wenig in jede Richtung gewiegt. Es gibt nur einen Versuch.'],
    ['abheben', 5, 'Gerade abheben', 'Nicht verkanten, dann zurück in die Ablage.'],
    ['ansehen', 6.5, 'Das Zeichen ist da', 'Schablone ab, der letzte Rauch zieht weg, einmal mit der Hand darüber.'],
  ], // prettier-ignore
});
// a camera looks at every board, a human only at the doubtful ones
FSTATION.neu({
  id: 'kamera',
  schritt: 'kontrolle',
  wege: ['kamera'],
  kap: 'packen',
  schritte: () => [
    ['durchlauf', 7, 'Brett für Brett durchs Tor', 'Das Band hält unter Lampe und Kamera kurz an, dann kommt das nächste.'],
    ['messen', 6.6, 'Messlinie und Bild', 'Die Linie wandert über das Brett: Maß, Risse, raue Stellen. Grün läuft weiter, Rot nicht.'],
    ['raus', 4.8, 'Eines wird ausgeschleust', 'Ein Schieber drückt es auf die Ablage, das Band läuft weiter.'],
    ['ansehen', 6.6, 'Nur dieses sieht sich der Mensch an', 'Manchmal hält die Kamera eine schöne Maserung für einen Riss. Hier ist es eine raue Stelle.'],
    ['schleifen', 7, 'Mit dem Schleifklotz nach', 'Ein paar Züge mit der Faser, den Staub abwischen, mit der Hand fühlen.'],
    ['zurueck', 7, 'Zurück aufs Band', 'In die nächste Lücke, und weiter zum Packen.'],
  ], // prettier-ignore
});
