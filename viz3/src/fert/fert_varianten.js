// ===================== V52: the same machine or knack in another make – what holds the board, which router, which bridge (FVAR, pure) =====================
// Falko, 27.12.2026, 11:00: „… für den Frästisch von Hand. Da hast du jetzt so kleine Halter oder Klemmen dran. Man sieht, wie die Figur sie auch benutzt, aber ich weiß nicht, was das für
// Klemmen sind und wie das überhaupt funktioniert … Vielleicht gibt es auch verschiedene Varianten, die man da nochmal auswählen kann. Genau, mit Link zum Einkaufen oder Plan zum selber
// bauen. Genau, das gleiche gilt für die Fräsen. Es wäre natürlich gut, wenn es günstige Fräsen sind.“
// The first one of every group is what all numbers of the brick (fert/fert_baukasten.js) stand for; the others say what they take more or less than that.
//   FVAR.gruppen(id)     [{ id, name, L: [{ id, name, satz, bild, eur: [€, €] more or less, mehr: minutes a board more or less, klein: a smaller router (FABLAUF.rechne), gut: […], schlecht: […],
//                        kaufen: [{ name, wo, eur, url, satz }] }] }]
//   FVAR.wahl(id, v)     the makes chosen of a brick, v: { group: make } (else the first ones)        .eur(id, v) → [€, €] to its price        .anders(id, v) one of them changes minutes
//   FVAR.sauber(v)       only what there is
// Prices and links read on 27.12.2026. Minutes are ASSUMED: nobody has timed them here.
export const FVAR = (() => {
  const V = {
    fraesplatz: [
      {
        id: 'spannen',
        name: 'Womit liegt das Brett fest?',
        L: [
          {
            id: 'exzenter',
            name: 'Zwei Exzenter, selbst gesägt',
            satz: 'Eine Holzscheibe mit Griff, die sich um einen Stift neben ihrer Mitte dreht. Ein Schwung, und sie drückt das Brett in die feste Ecke.',
            bild: 'exzenter',
            gut: ['zu in einer Sekunde', 'flacher als jeder Fräser kommt', 'kostet ein Reststück'],
            schlecht: ['drückt nur zur Seite, nicht nach unten', 'für jede Brettgröße ein eigenes Loch'],
          },
          {
            id: 'niederzug',
            name: 'Niederzugspanner für 20-mm-Löcher',
            satz: 'Ein Zapfen steckt im Loch der Tischplatte, ein Rändelrad schiebt die Backe vor. Sie ist schräg geführt und zieht das Brett dabei auf den Tisch.',
            bild: 'niederzug',
            eur: [60, 75],
            mehr: 0.2,
            gut: ['zieht das Brett herunter, auch wenn es kippelt', 'passt für jede Größe', 'bis 750 N'],
            schlecht: [
              'schrauben statt schwenken, rund 5 Sekunden je Brett mehr',
              'der Tisch braucht ein Raster aus 20-mm-Löchern',
            ],
            kaufen: [
              {
                name: 'Bessey WNS-SET-MFT, zwei Spanner und zwei Bankhaken',
                wo: 'voelkner.de',
                eur: 71,
                url: 'https://www.voelkner.de/products/6280826/Bessey-WNS-SET-MFT-Niederzugspanner.html',
              },
              {
                name: 'Derselbe Satz',
                wo: 'contorion.de',
                url: 'https://www.contorion.de/p/waagrechtniederzugspanner-mft-f-bohr-d-20mm-bessey-56038699',
                satz: 'Mit Datenblatt.',
              },
            ],
          },
          {
            id: 'keile',
            name: 'Zwei Keile gegeneinander',
            satz: 'Ein fester Klotz, ein Paar Keile, ein leichter Schlag. So spannen Tischler seit jeher, wenn nichts hochstehen darf.',
            bild: 'keile',
            eur: [-8, -8],
            mehr: 0.15,
            gut: ['kostet nichts', 'hält sehr fest', 'nur so hoch wie der Klotz'],
            schlecht: [
              'ein Hammer mehr auf dem Tisch',
              'rüttelt sich los, wenn die Keile zu steil sind: höchstens 1 zu 8',
            ],
          },
          {
            id: 'tnut',
            name: 'T-Nut-Schienen mit flachem Schieber',
            satz: 'Zwei Aluschienen liegen bündig im Tisch. Darin läuft ein Schieber mit dem Exzenter, er passt ohne neue Löcher für jedes Maß.',
            bild: 'tnut',
            eur: [35, 70],
            mehr: 0.05,
            gut: ['stufenlos für jede Größe', 'die Schienen tragen auch den Klotz und die Rahmen'],
            schlecht: ['zwei Nuten in die Tischplatte fräsen', 'Späne setzen sich in die Schiene'],
            kaufen: [
              {
                name: 'T-Nut-Schienen und Zubehör',
                wo: 'feinewerkzeuge.de',
                url: 'https://www.feinewerkzeuge.de/t-track.html',
              },
            ],
          },
          {
            id: 'band',
            name: 'Kreppband und Sekundenkleber',
            satz: 'Ein Streifen Kreppband aufs Brett, einer auf den Tisch, dazwischen ein paar Tropfen Kleber. Nichts steht über, und nichts muss gebaut werden.',
            bild: 'band',
            eur: [-10, -5],
            mehr: 1.2,
            gut: ['ohne jeden Umbau', 'gut zum Ausprobieren'],
            schlecht: [
              'über eine Minute je Brett',
              'Kleber und Band kosten rund 30 Cent',
              'hält nur auf sauberem, ebenem Holz',
            ],
          },
          {
            id: 'vakuum',
            name: 'Vakuum',
            satz: 'Eine Pumpe saugt das Brett auf eine Platte mit Dichtschnur. Bei Längsholz wunderbar, bei Stirnholz zieht sie Luft durch das Brett.',
            bild: 'vakuum',
            eur: [120, 300],
            mehr: -0.05,
            gut: ['oben und an den Seiten völlig frei'],
            schlecht: [
              'Stirnholz ist offen wie ein Bündel Strohhalme: roh hält es kaum',
              'eine Pumpe läuft die ganze Zeit mit',
            ],
            kaufen: [
              {
                name: 'Saugplatte für 20-mm-Löcher',
                wo: 'sautershop.de',
                url: 'https://www.sautershop.de/benchdog-tools-vacudog-set-bd-bd1105',
              },
            ],
          },
        ],
      },
      {
        id: 'zweite',
        name: 'Welche Fräse für die Rille?',
        L: [
          {
            id: 'neu',
            name: 'Eine kleine Oberfräse dazu',
            satz: 'Ab 1.100 Watt, mit 8-mm-Spannzange. Sie bleibt auf ihrer breiten Platte und auf ihrer Tiefe, niemand stellt sie um.',
            gut: ['immer einsatzbereit', 'kein Fräserwechsel'],
            kaufen: [
              {
                name: 'Einhell TC-RO 1155 E, 1.100 Watt, 6 und 8 mm',
                wo: 'alternate.de',
                eur: 59.9,
                url: 'https://www.alternate.de/EINHELL/Oberfräse-TC-RO-1155-E/html/product/1268456',
              },
              {
                name: 'Dieselbe zum Abholen',
                wo: 'bauhaus.info',
                url: 'https://www.bauhaus.info/fraesmaschinen/einhell-oberfraese-tc-ro-1155-e/p/22519458',
              },
              {
                name: 'Hohlkehlfräser Radius 8 oder 10, 8-mm-Schaft',
                wo: 'kaufland.de',
                eur: 18.1,
                url: 'https://www.kaufland.de/product/52327071/',
              },
            ],
          },
          {
            id: 'gross',
            name: 'Eure große Oberfräse',
            satz: 'Geht, wenn sie eine 8-mm-Spannzange hat oder eine Reduzierhülse. Einmal je Block kommt der andere Fräser hinein.',
            eur: [-60, -121],
            mehr: 0.35,
            gut: ['spart die zweite Maschine'],
            schlecht: ['Fräser wechseln und die Tiefe jedes Mal neu messen', 'schwer für die schmale Rille'],
          },
          {
            id: 'kante',
            name: 'Eure Kantenfräse',
            satz: 'Sie fasst nur 6-mm-Schäfte. Für die Fase ist sie genau richtig, für die Rille müsste sie fünf dünne Runden drehen.',
            eur: [-60, -121],
            mehr: 2.2,
            gut: ['kostet nichts'],
            schlecht: ['ein 6-mm-Schaft federt in Eiche, die Rille wird wellig', 'heißer Motor: Pausen nötig'],
          },
        ],
      },
    ],
    bruecke: [
      {
        id: 'schlitten',
        name: 'Welcher Schlitten?',
        L: [
          {
            id: 'eure',
            name: 'Eure Fräsvorrichtung mit eigener Platte',
            satz: 'Die beiden Stangen bleiben, die Grundplatte sägt ihr neu, mit einem Loch von 55 mm. Dann passt ein Planfräser mit 50 mm hindurch.',
            bild: 'bruecke',
            gut: ['Stangen und Schienen habt ihr schon', 'zehn Bahnen je Seite'],
            schlecht: ['der große Planfräser kostet 60 bis 180 €'],
            kaufen: [
              {
                name: 'ENT Planfräser mit Wendeplatten, 12-mm-Schaft',
                wo: 'ebay.de',
                eur: 176.2,
                url: 'https://www.ebay.de/p/13049690824',
                satz: 'In den Größen von 28 bis 59 mm. Vor dem Kauf fragen, ob „MAN“ auf dem Schaft steht.',
              },
            ],
          },
          {
            id: 'wiesie',
            name: 'Eure Fräsvorrichtung, wie sie ist',
            satz: 'Ihre Grundplatte hat ein Loch von 30 mm und ist für Fräser bis 19 mm gemacht. Das geht sofort, braucht aber mehr als doppelt so viele Bahnen.',
            bild: 'bruecke',
            eur: [-60, -145],
            mehr: 3.3,
            gut: ['morgen einsatzbereit', 'ein Fräser mit 19 mm kostet rund 30 €'],
            schlecht: ['rund drei Minuten je Brett mehr'],
          },
          {
            id: 'euer38',
            name: '… mit eurem 38er Planfräser',
            satz: 'Durch die 30-mm-Bohrung geht er nicht. Ihr spannt ihn erst ein, wenn die Fräse im Schlitten sitzt, und fangt neben dem Brett an. Hochziehen lässt er sich dann nicht.',
            bild: 'bruecke',
            eur: [-60, -180],
            mehr: 0.8,
            gut: ['alles ist schon da'],
            schlecht: [
              'über dem vorgesehenen Maß der Vorrichtung',
              'der Fräser läuft immer unter der Platte: Hände weg, bis er steht',
            ],
          },
          {
            id: 'fertig',
            name: 'Fertiger Frässchlitten',
            satz: 'Schienen aus Aluminium, feste Höhenstufen, Anschläge in beide Richtungen. Auspacken, aufschrauben, planen.',
            eur: [260, 300],
            gut: ['läuft spielfrei', 'feste Stufen für die Höhe'],
            schlecht: ['für eure Bretter viel zu groß'],
            kaufen: [
              {
                name: 'SpeTool S01001',
                wo: 'spetools.com',
                eur: 260.17,
                url: 'https://spetools.com/de-eu/products/router-sled-s01001-pro',
              },
              {
                name: 'Kasper Solutions Planfräsvorrichtung XXL',
                wo: 'ebay.de',
                eur: 299.95,
                url: 'https://www.ebay.de/itm/285754015166',
              },
            ],
          },
        ],
      },
    ],
    fraese: [
      {
        id: 'groesse',
        ganz: true, // (what it costs altogether, not how much more or less)
        name: 'Welche Fräse?',
        L: [
          {
            id: 'portal',
            name: 'Portalfräse mit Werkzeugwechsler',
            satz: 'Schwer, schnell, wechselt ihre Fräser selbst. Ihr legt ein, wendet einmal und nehmt ein fertiges Brett heraus.',
            gut: ['ein Knopfdruck je Seite', 'rund 23 Minuten je Brett'],
            schlecht: ['mit Kompressor, Sauger und Fräsern über 7.000 €'],
          },
          {
            id: 'mittel',
            name: 'Tischfräse mit Linearführungen',
            satz: 'Rund 60 × 50 cm Arbeitsfläche. Die kleine Spindel ersetzt ihr durch eine Fräse mit 65 mm Hals, dann schafft sie Eiche in dünnen Schichten.',
            eur: [-4900, -4700],
            klein: { mal: 1.7, hand: 3.5 },
            gut: ['ein Drittel des Preises', 'passt auf eine Werkbank'],
            schlecht: [
              'Fräser wechselt ihr von Hand, viermal je Brett',
              'planen dauert: höchstens ein halber Millimeter je Schicht',
            ],
            kaufen: [
              {
                name: 'Genmitsu PROVerXL 6050 Plus, 600 × 500 mm',
                wo: 'sainsmart.com',
                url: 'https://www.sainsmart.com/products/proverxl-6050-plus',
                satz: 'Beim Hersteller 1.799 Dollar, mit 300-Watt-Spindel und einem Halter für 65 mm.',
              },
            ],
          },
          {
            id: 'klein',
            name: 'Günstige Tischfräse',
            satz: 'Ab rund 900 €. Rille, Fase und Schrift macht sie gut. Zum Planen ist ihre 500-Watt-Spindel schwach, das überlasst ihr besser der Trommel.',
            eur: [-5950, -5900],
            klein: { mal: 2.4, hand: 4.5 },
            gut: ['ein Siebtel des Preises', 'gut, um die Arbeit mit einer CNC zu lernen'],
            schlecht: [
              'über 50 Minuten je Brett, wenn sie auch plant',
              'federt: Die Rille braucht drei bis vier Runden',
            ],
            kaufen: [
              {
                name: 'Two Trees TTC6050, 500 Watt',
                wo: 'Bericht bei notebookcheck.com',
                eur: 906,
                url: 'https://www.notebookcheck.com/Deal-CNC-Fraesmaschine-dank-doppeltem-Rabatt-besonders-guenstig.1374708.0.html',
                satz: 'Angebotspreis, regulär knapp 1.600 €.',
              },
            ],
          },
        ],
      },
    ],
    block: [
      {
        id: 'hobel',
        name: 'Womit hobelt ihr?',
        L: [
          {
            id: 'elektro',
            name: 'Elektrohobel',
            satz: 'Eine Viertelstunde je Block, dann sind beide unebenen Seiten glatt.',
            gut: ['schnell', 'gebraucht ab 30 €'],
            schlecht: ['laut, viele Späne'],
          },
          {
            id: 'hand',
            name: 'Langer Handhobel',
            satz: 'Eine Raubank überbrückt die Leimfugen und macht die Fläche gerade wie ein Lineal. Leise, ohne Staub, aber in Eiche ist das Sport.',
            eur: [0, 40],
            mehr: 1.4,
            gut: ['kein Strom, kein Lärm, kein Feinstaub', 'die gerade Fläche kommt von selbst'],
            schlecht: ['rund 40 Minuten je Block', 'das Eisen nach jeder Seite nachschärfen'],
          },
        ],
      },
    ],
    vnut: [
      {
        id: 'womit',
        name: 'Fräsen oder sägen?',
        L: [
          {
            id: 'fraesen',
            name: 'Mit der Kantenfräse',
            satz: 'V-Nutfräser mit 90 Grad, eine Leiste als Führung. Eine Runde je Nut, und beide Hälften sind gleich breit.',
            bild: 'vnut',
            gut: ['saubere Kante, auch quer zur Faser', 'die Leiste rückt von Nut zu Nut weiter'],
            kaufen: [
              {
                name: 'V-Nutfräser 90 Grad, 6-mm-Schaft',
                wo: 'Preise vergleichen',
                suche: 'v-nutfräser 90 grad 6 mm schaft',
              },
            ],
          },
          {
            id: 'saegen',
            name: 'Mit der Handkreissäge, Blatt auf 45 Grad',
            satz: 'Zwei schräge Schnitte an der Schiene ergeben eine Nut. Dafür müsst ihr den Block achtmal je Nut anfahren.',
            bild: 'vnut',
            mehr: 1.6,
            gut: ['ohne neuen Fräser'],
            schlecht: ['doppelt so viele Schnitte', 'die beiden Schnitte treffen sich selten genau in der Mitte'],
          },
        ],
      },
    ],
    staub: [
      {
        id: 'art',
        name: 'Welche Absaugung?',
        L: [
          {
            id: 'sack',
            name: 'Absaugung mit einem Sack und Feinfilter',
            satz: 'Holt viel Luft an die Trommel, der Filter hält den feinen Staub zurück.',
            gut: ['gut für Trommel und Kreissäge'],
          },
          {
            id: 'zyklon',
            name: 'Zyklon mit Fass vor euren Sauger',
            satz: 'Neun von zehn Spänen bleiben im Fass, der Filter setzt sich nicht mehr zu. Für die Trommel zieht ein Sauger aber zu wenig Luft.',
            eur: [-140, -400],
            gut: ['kostet fast nichts', 'gut für Fräsplatz und Schleifbank'],
            schlecht: ['zu wenig Luft für die Trommel'],
          },
        ],
      },
    ],
  };
  const gruppen = id => V[id] || [];
  const wahl = (id, v = {}) => gruppen(id).map(g => g.L.find(q => q.id === (v || {})[g.id]) || g.L[0]);
  const eur = (id, v) => wahl(id, v).reduce((s, q) => (q.eur ? [s[0] + q.eur[0], s[1] + q.eur[1]] : s), [0, 0]);
  const anders = (id, v) => wahl(id, v).some(q => q.mehr || q.klein);
  const sauber = v => {
    const o = {};
    for (const [id, w] of Object.entries(v && typeof v === 'object' ? v : {}))
      for (const g of gruppen(id))
        if (w && g.L.slice(1).some(q => q.id === w[g.id])) (o[id] = o[id] || {})[g.id] = w[g.id];
    return o;
  };
  return { gruppen, wahl, eur, anders, sauber, IDS: Object.keys(V) };
})();
if (typeof window !== 'undefined') window.FVAR = FVAR;
