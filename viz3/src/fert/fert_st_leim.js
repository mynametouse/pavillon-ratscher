// V39: from the panels to the pressed block, as one watches it (fert/fert_station.js) – drawn in gg/gg_fs_leim.js
import { FSTATION } from './fert_station.js';
import { FBLOCK } from './fert_block.js';
const kg = P => FBLOCK.komma(P.leim / 1000, 2);
// ---- a hand tool with a tank and a roller, then the frame of ten rods ----
FSTATION.neu({
  id: 'leimgeraet',
  schritt: 'leimen',
  wege: ['geraet'],
  kap: 'leimen',
  schritte: B => {
    const P = FBLOCK.plan(B);
    return [
      ['walze', 7, 'Leim in einem Zug', 'Er läuft aus dem Behälter über die Walze, gleichmäßig und bis an den Rand.'],
      ['auflegen', 5, 'Nächste Platte darauf', 'Auflegen und in die Ecke schieben, hinten und rechts an den Anschlag.'],
      ['stapeln', 7.5, `Platte für Platte, ${P.platten} Stück`, 'Zügig: Der Leim bleibt nur rund zehn Minuten offen.'], // prettier-ignore
      ['rahmen', 8.5, 'Druckplatte, Balken, Stangen', 'Zwei Längshölzer verteilen die Kraft auf die ganze Fläche.'], // prettier-ignore
      ['pressen', 8.5, `Zehn Muttern, je ${P.presse.nm} Newtonmeter`, 'Zu zweit, vorn und hinten zugleich, von der Mitte nach außen.'], // prettier-ignore
      ['wischen', 5.5, 'Leim abwischen', 'Was aus den Fugen quillt, gleich mit dem feuchten Lappen abnehmen.'],
      ['trocknen', 5, '4 Stunden trocknen', `${kg(P)} kg Leim in ${P.fugen} Fugen. Inzwischen das Leimgerät auswaschen, sonst klebt die Walze fest.`, { warten: true, min: FBLOCK.TROCKEN }], // prettier-ignore
    ];
  },
});
// ---- the same tool at a table, then an open press with a hand pump ----
FSTATION.neu({
  id: 'rahmenpresse',
  schritt: 'leimen',
  wege: ['presse'],
  kap: 'leimen',
  schritte: B => {
    const P = FBLOCK.plan(B);
    return [
      ['walze', 6.5, 'Leim in einem Zug', 'Die Platte liegt auf dem Tisch, das Leimgerät fährt einmal hin und zurück.'],
      [
        'einlegen',
        7.5,
        'In die Presse legen',
        'Nasse Seite nach oben, dann hinten und rechts an den Anschlag schieben.',
      ],
      ['voll', 7.5, `${P.platten} Platten, dann Kanthölzer`, 'Ohne Kanthölzer drückt die Presse Dellen in die äußere Platte.'], // prettier-ignore
      ['pumpen', 6, 'Mit dem Pumpenhebel zu', 'Hub für Hub fährt der Balken herunter, bis er satt aufliegt.'],
      ['druck', 5, 'Druck geben', 'Noch ein paar Hübe, der Zeiger steigt. Leim muss überall aus den Fugen treten.'],
      ['trocknen', 4.5, '4 Stunden trocknen', `${kg(P)} kg Leim in ${P.fugen} Fugen. Inzwischen das Leimgerät auswaschen, sonst klebt die Walze fest.`, { warten: true, min: FBLOCK.TROCKEN }], // prettier-ignore
      ['heraus', 8, 'Auf, und heraus damit', `Ventil auf, der Balken hebt sich. Zu zweit ziehen sie den Block auf den Wagen, er wiegt ${Math.round(P.kilo)} Kilo.`], // prettier-ignore
    ];
  },
});
// ---- before the glue: the panels come to the table, by hand from the pallet or on a cart ----
FSTATION.neu({
  id: 'plattenwagen',
  schritt: 'platten',
  wege: ['einzeln', 'wagen'],
  kap: 'leimen',
  schritte: (B, weg) => {
    const P = FBLOCK.plan(B),
      mass = `${P.w / 10} × ${FBLOCK.komma(P.l / 10, 0)} cm, 1,8 cm dick`,
      krumm = ['ansehen', 6.5, 'Krumme aussortieren', `Über beide Kanten peilen: Eine krumme Platte, und die Fuge klafft.${weg === 'wagen' ? '' : ' Dabei den Staub abwischen.'}`]; // prettier-ignore
    return weg === 'wagen'
      ? [
          ['schieben', 5, 'Den Wagen an den Tisch', `${P.platten} Platten Eiche stehen darauf, ${mass}.`],
          ['ziehen', 9, 'Platte für Platte herüber', 'Der Wagen steht dicht am Tisch: herausheben, umdrehen, ablegen, kein Schritt zu viel.'], // prettier-ignore
          krumm,
          ['stapel', 6.5, 'Abwischen, Kante an Kante', 'Die gleiche Kante kommt bei jeder nach vorn. Nicht lange stehen lassen, sonst werden sie krumm.'], // prettier-ignore
        ]
      : [
          ['tragen', 9, 'Zu zweit, jeder eine Platte', `Vom Stapel auf der Palette an den Leimtisch: ${P.platten} Stück, ${mass}.`], // prettier-ignore
          krumm,
          ['stapel', 5.5, 'Kante an Kante', 'Die gleiche Kante kommt bei jeder nach vorn. Dann kann der Leim kommen.'],
        ];
  },
});
// ---- the line of the future: a roller that glues, warm plates that close ----
FSTATION.neu({
  id: 'leimstation',
  schritt: 'leimen',
  wege: ['warm'],
  kap: 'leimen',
  schritte: B => {
    const P = FBLOCK.plan(B);
    return [
      ['walze', 6.5, 'Durch die Walze', 'Er schiebt die oberste Platte an, die Walze zieht sie ein. Hinten kommt sie mit gleich viel Leim überall heraus.'], // prettier-ignore
      ['stapeln', 8, `Auf den Tisch, ${P.platten} Stück`, 'Abnehmen, in die Presse legen, an den Anschlag. Der Hubtisch hebt den Vorrat nach.'], // prettier-ignore
      ['zu', 5.5, 'Warme Platten fahren zu', 'Zwei Taster, für jede Hand einer: Die Presse schließt nur, wenn beide Hände draußen sind.'], // prettier-ignore
      ['warm', 4.5, 'Eine halbe Stunde Wärme', 'Ein Fühler hält die Platten bei sechzig Grad, so bindet der Leim schneller ab.', { warten: true, min: 30 }], // prettier-ignore
      ['heraus', 7.5, 'Auf, und der Block rollt heraus', `Niemand muss die ${Math.round(P.kilo)} Kilo heben: Ein Schieber drückt den Block auf den Rollentisch dahinter.`], // prettier-ignore
    ];
  },
});
// ---- into the saw by oneself: a lifting table carries the block, he only pushes and tips it (between the film's own steps `loesen` and `gerade`) ----
FSTATION.neu({
  id: 'hubtisch',
  schritt: 'saegen',
  wege: ['hub'],
  kap: 'saegen',
  ersetzt: ['heben', 'spannen'],
  schritte: B => {
    const P = FBLOCK.plan(B);
    return [
      ['kanten', 4.6, 'Auf die schmale Seite', `Nur eine Kante anheben, über die andere rollt er. Der Block wiegt ${Math.round(P.kilo)} Kilo.`], // prettier-ignore
      ['rollen', 6, 'Hubtisch an den Leimtisch', 'Mit dem Fuß auf Tischhöhe pumpen, dann die Bremse zu.'],
      ['hinueber', 4.4, 'Herüberschieben statt heben', 'Zwei runde Hölzer liegen auf der Plattform, darauf rollt der Block.'], // prettier-ignore
      ['fahren', 6, 'Vor die Schienen, dann ablassen', 'Bis der Block auf der Querstrebe aufliegt. Bremse fest, ehe er hinüberrutscht.'], // prettier-ignore
      ['kippen', 7.2, 'Über die Strebe hochkant', 'Bis zur Mitte vorschieben, dann kippt er fast von allein. Festhalten, bis er auf dem Boden steht.'], // prettier-ignore
      ['zwingen', 8.6, 'Fest an die Querstrebe ziehen', 'Hubtisch weg, dann zwei lange Zwingen: Gedreht wird am Ende der Schienen, das andere Ende greift um den Block.'], // prettier-ignore
    ];
  },
});
