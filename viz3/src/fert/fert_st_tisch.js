// V39: the router table (juice groove, edges), plane and file at the bench, the sander after the portal router, as one watches them (fert/fert_station.js) – drawn in gg/gg_fs_tisch.js
import { FSTATION } from './fert_station.js';
const komma = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
// (two scenes at one machine: a story that sends only the groove or only the edges over it shows only that)
FSTATION.neu({
  id: 'fraestisch',
  schritt: 'rille',
  wege: ['tisch'],
  kap: 'hand',
  schritte: B => [
    ['hoehe', 6, 'Den Fräser auf Maß kurbeln', `Er sitzt unter der Platte und schaut nur ${komma(B.rt)} Millimeter heraus. So tief wird die Rille.`], // prettier-ignore
    ['absenken', 8, 'Auf den Fräser absenken', 'Die Oberseite nach unten, vorn und rechts an den Stopp, dann langsam hinunter.'], // prettier-ignore
    ['rund', 10, 'Im Kreis von Stopp zu Stopp', 'Vier Stopps halten den Weg, keine Schablone, keine Zwingen. Man sieht nicht, was der Fräser macht.'], // prettier-ignore
    ['wenden', 8, 'Umdrehen: Die Rille ist drin', `Rundum ${komma(B.ra / 10)} Zentimeter vom Rand. Dann kommt das nächste Brett.`], // prettier-ignore
  ],
});
FSTATION.neu({
  id: 'fraeskante',
  schritt: 'kante',
  wege: ['tisch'],
  kap: 'hand',
  schritte: B => {
    const wort = B.kante === 'rund' ? 'Rundung' : 'Fase',
      zwei = B.unten !== 'schweizer', // (the Swiss edge is cut later: then only the upper one is done here)
      L = [
        ['anlegen', 7, 'An den Anschlag legen', `Die Oberseite nach unten. Das Kugellager am Fräser läuft an der Kante, so wird die ${wort} überall gleich.`], // prettier-ignore
        ['rundum', zwei ? 12 : 14, 'Vier Seiten, von rechts nach links', 'Gegen die Drehrichtung des Fräsers. Nach jeder Seite eine Vierteldrehung, die Hände bleiben vorn.'], // prettier-ignore
      ];
    if (zwei) L.push(['umdrehen', 3, 'Wenden', 'Die Unterseite bekommt dieselbe Kante.'], ['zweite', 11, 'Noch einmal rundum', 'Die letzte Ecke reißt am ehesten aus: Dort langsam schieben.']); // prettier-ignore
    L.push(
      ['ansehen', 6, 'Mit den Fingern an der Kante entlang', zwei ? 'Nichts bricht mehr aus, und niemand bleibt daran hängen.' : 'Nichts bricht mehr aus, und niemand bleibt daran hängen. Die letzte Ecke reißt am ehesten.'], // prettier-ignore
      ['ablegen', 4, 'Auf den Stapel', zwei ? 'Dann kommt das nächste Brett.' : 'Unten bleibt sie noch scharf: Dort folgt die Schweizer Kante.'] // prettier-ignore
    );
    return L;
  },
});
FSTATION.neu({
  id: 'hobel',
  schritt: 'schweizer',
  wege: ['hobel'],
  kap: 'hand',
  schritte: B => [
    ['spannen', 7, 'Hochkant in die Vorderzange', 'Die Unterseite zu sich, die Kante nach oben. Der Bleistiftstrich zeigt, wie weit es geht.'], // prettier-ignore
    ['stossen', 9.5, `${B.winkel} Grad, in langen Zügen`, `Mit jedem Zug wird die schräge Kante breiter, bis sie am Strich ist: ${komma(B.tief / 10)} Zentimeter hoch.`], // prettier-ignore
    ['stirn', 9, 'Vierteldrehung, die nächste Seite', 'Im Hirnholz geht es nur mit scharfem Eisen und dünnen Spänen.'],
    ['rest', 12, 'Noch zwei Seiten', 'Lösen, drehen, spannen, hobeln.'],
    ['fertig', 6.5, 'Das Brett scheint zu schweben', 'Unten schräg: So kommen die Finger darunter.'],
  ],
});
FSTATION.neu({
  id: 'feile',
  schritt: 'kante',
  wege: ['hand'],
  kap: 'hand',
  schritte: B => {
    const mm = B.kante === 'rund' ? 6 : B.kante === 'fase' ? 3 : 1;
    return [
      ['spannen', 6.5, 'Hochkant in die Vorderzange', 'Die Oberseite zu sich, die Kante nach oben.'],
      ['feilen', 8, 'Die Feile schräg über die Kante', `In langen Zügen, nur nach vorn mit Druck, bis die Kante überall ${mm} Millimeter gebrochen ist.`], // prettier-ignore
      ['weiter', 7.5, 'Vierteldrehung, die nächste Seite', 'Den Winkel hält man nach Gefühl: So wird jede Ecke ein wenig anders.'], // prettier-ignore
      ['rest', 12, 'Noch zwei Seiten', 'Lösen, drehen, spannen, feilen.'],
      ['klotz', 5, 'Mit dem Schleifklotz nach', 'Ein paar Züge nehmen die Spuren der Feile weg.'],
      ['fertig', 6, 'Mit den Fingern an der Kante entlang', 'Nichts bricht mehr aus, und niemand bleibt daran hängen.'], // prettier-ignore
    ];
  },
});
// after the portal router one go with 120, and after the water one with 180: two scenes, so that a story shows both
FSTATION.neu({
  id: 'nachschleifen',
  schritt: 'schleifen',
  wege: ['zwei'],
  kap: 'hand',
  schritte: () => [
    ['bahnen', 9, 'Ein Gang mit 120', 'Eben ist die Fläche schon aus der Fräse. Bahn neben Bahn verschwinden nur noch deren Spuren.'], // prettier-ignore
    ['kanten', 6.5, 'Dann die Kanten', 'Das Brett liegt auf einem Klotz mit Matte: So kommt der Teller auch von der Seite heran.'], // prettier-ignore
    ['rille', 6.5, 'Die Rille von Hand', 'Schleifpapier um ein Rundholz, das genau hineinpasst. Rille und Fase bleiben Handarbeit.'], // prettier-ignore
    ['wenden', 3.5, 'Umdrehen', 'Die Unterseite bekommt denselben Gang.'],
    ['zweite', 11, 'Die andere Seite', 'Der Sauger zieht den Staub durch die Scheibe ab, sonst setzt sie sich zu.'],
    ['wischen', 5, 'Staub weg', 'Erst auf der sauberen Fläche sieht man, ob noch eine Spur geblieben ist.'],
  ],
});
FSTATION.neu({
  id: 'feingang',
  schritt: 'fein',
  wege: ['eins'],
  kap: 'hand',
  schritte: () => [
    ['scheibe', 7, 'Eine Scheibe mit 180', 'Abziehen, die neue andrücken: Sie hält mit Klett.'],
    ['bahnen', 9, 'Ein Gang mit 180', 'Er nimmt die Fasern weg, die sich beim Wässern aufgestellt haben.'],
    ['kanten', 6.5, 'Kanten nicht vergessen', 'Rundum mit wenig Druck, sonst werden die Ecken rund.'],
    ['rille', 6.5, 'Und die Rille', 'Mit Papier um das Rundholz, bis nichts mehr rau ist.'],
    ['fuehlen', 5, 'Bis es sich weich anfühlt', 'Mit der flachen Hand über die Fläche. Dann die andere Seite ebenso.'],
  ],
});
