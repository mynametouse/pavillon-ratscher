// ===================== echt-bauen werkplan: what is said at every step of building (GBWTEXT, pure) =====================
// Falko, 22.12.2026: „… muss mir als Laien helfen … Stück für Stück gut dokumentiert.“ One function per step: it gets the numbers of this
// very building from gbau/gb_werk.js and returns { titel, was, achten, fehler, sicher, werkzeug, material } – German, as a good carpenter
// tells a beginner: what exactly is done, how to see that it is right, the usual mistake. No invented standards; what the model does not
// draw is said („nicht gezeichnet“). Left and right: standing in the house, looking to the door.
export const GBWTEXT = (() => {
  const de = (v, n = 2) => v.toFixed(n).replace('.', ','),
    // 2.4 → „2,40“ m; 0.302 → „30“ cm; 0.075 → „7,5“ cm
    m = v => de(v, 2) + ' m',
    cm = v => {
      const c = Math.round(v * 1000) / 10;
      return (Math.abs(c - Math.round(c)) < 0.06 ? String(Math.round(c)) : de(c, 1)) + ' cm';
    },
    grad = v => (Math.abs(v - Math.round(v)) < 0.06 ? String(Math.round(v)) : de(v, 1)) + '°',
    WORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'],
    // 2 → „zwei“ (one: „eine“/„einen“ is up to the sentence); above twelve digits
    zahl = n => (n >= 2 && n <= 12 ? WORT[n] : String(n)),
    Zahl = n => {
      const s = zahl(n);
      return s[0].toUpperCase() + s.slice(1);
    },
    stk = (n, ein, viele) => (n === 1 ? ein : zahl(n) + ' ' + viele),
    Stk = (n, ein, viele) => (n === 1 ? ein[0].toUpperCase() + ein.slice(1) : Zahl(n) + ' ' + viele),
    kg = v =>
      v >= 1000 ? de(v / 1000, 1) + ' t' : (v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v))) + ' kg',
    m3 = v => de(v, v < 0.095 ? 2 : 1) + ' m³',
    und = L => L.join(', ').replace(/, ([^,]*)$/, ' und $1');
  const BAND = 'Maßband',
    WW = 'Wasserwaage',
    AS = 'Akkuschrauber',
    SAEGE = 'Akku-Handkreissäge',
    WINKEL = 'Zimmermannswinkel',
    STIFT = 'Bleistift',
    LEITER = 'Leiter',
    ZWINGEN = 'Schraubzwingen';
  // titel, was, achten, fehler, sicher, werkzeug, material
  const S = (titel, was, achten, fehler, sicher, werkzeug, material) => ({
    titel,
    was,
    achten,
    fehler,
    sicher: sicher || '',
    werkzeug,
    material: material || [],
  });
  const T = {};
  // ---------------------------------------------------------------- before the first spadeful ----------------------------------------------------------------
  T.vorbereiten = c => ({
    titel: 'Platz prüfen, Werkstatt im Freien einrichten',
    was: `${c.das} braucht ${m(c.w)} × ${m(c.d)}, ringsum bleibt gut ein Meter zum Arbeiten frei. Stell die Sägeböcke auf, lad die Akkus und leg das Holz nach Länge sortiert auf Kanthölzer, damit es trocken und gerade bleibt.`,
    achten:
      'Schau an jedem Holz an der Kante entlang, dann siehst du jede Krümmung. Gerade Stücke werden Pfosten und Sparren, krumme sägst du zu kurzen Riegeln.',
    fehler:
      'Frisch gesägtes Holz gleich verbauen. Es schwindet und verdreht sich noch: alles Tragende erst unter 20 % Feuchte trocknen lassen.',
    sicher: 'Vor dem Graben klären, ob unter dem Platz eine Leitung liegt – auch eine alte.',
    werkzeug: [BAND, 'Sägeböcke', SAEGE, AS, 'Ersatzakkus und Powerstation', 'Holzfeuchte-Messgerät'],
    material: c.liste,
  });
  T.schnurgeruest = c => ({
    titel: 'Schnurgerüst stellen und einmessen',
    was: c.an
      ? `Zeichne an der Hauswand die Breite von ${m(c.w)} an. Vorn schlägst du an beiden Ecken, einen knappen Meter außerhalb, Pflöcke ein und schraubst waagerechte Bretter daran. Spann die Schnüre von der Wand nach vorn und quer davor: ${m(c.d)} tief.`
      : `Schlag an jeder Ecke, einen knappen Meter außerhalb, Pflöcke ein und schraub zwei Bretter waagerecht daran. Die Schnüre laufen genau über den späteren Außenkanten: ${m(c.w)} breit, ${m(c.d)} tief.`,
    achten: `Miss beide Diagonalen: jede muss ${m(c.diag)} lang sein. Stimmt es nicht, verschiebst du die Schnüre auf den Brettern, bis beide gleich sind – dann stehen alle vier Ecken im rechten Winkel.`,
    fehler: 'Nur die Seiten messen. Auch ein schiefes Viereck hat vier richtige Seiten, erst die Diagonale verrät es.',
    sicher: '',
    werkzeug: ['Fäustel', BAND, WW, AS, 'Schlauchwaage'],
    material: [
      `${c.pfloecke} Pflöcke 5 × 5 × 80 cm, angespitzt`,
      `${c.bretter} Bretter, 70 cm lang`,
      `${Math.ceil(c.schnur)} m Maurerschnur`,
    ],
  });
  // ---------------------------------------------------------------- foundations ----------------------------------------------------------------
  T.graben = c => ({
    titel: `${Zahl(c.n)} Löcher graben`,
    was: `Häng die Schnüre aus, ihre Kerben in den Brettern bleiben. Stich an jedem Punkt ein Quadrat von ${cm(c.kante)} ab und grab ${cm(c.tief)} tief: so weit kann der Boden hier im Winter gefrieren. Zusammen sind das ${m3(c.m3)} Erde, rund ${c.karren} Schubkarren – leg sie auf eine Plane.`,
    achten: 'Die Wände stehen senkrecht, die Sohle ist eben und gewachsen: keine lose Erde, keine Wurzeln.',
    fehler:
      'Zu flach aufhören, weil es mühsam wird. Gefriert der Boden unter dem Fundament, hebt er es an, und im Frühjahr klemmt die Tür.',
    sicher: c.an
      ? 'Neben der Hauswand nie alle Löcher zugleich offen lassen: eines graben, füllen, dann das nächste. Offene Löcher abdecken.'
      : 'Offene Löcher über Nacht abdecken, damit niemand hineintritt.',
    werkzeug: ['Spaten', 'Erdbohrer oder Lochspaten', 'Schaufel', 'Schubkarre', 'Zollstock', 'Plane'],
    material: [],
  });
  T.schotter = c => ({
    titel: 'Schotter lagenweise einstampfen',
    was: `Füll Schotter 0/32 in Lagen von 15 cm ein und stampf jede fest, bevor die nächste kommt: ${zahl(c.lagen)} Lagen je Loch, bis ${cm(c.unter)} unter die Grasnarbe. Der Schotter lässt Wasser durch, deshalb kann unter dem Stein nichts gefrieren und drücken.`,
    achten: 'Am Ende klingt der Stampfer hell und hinterlässt keinen Abdruck mehr.',
    fehler:
      'Alles auf einmal einfüllen: oben fühlt es sich fest an, unten bleibt es locker und setzt sich erst unter dem fertigen Bau.',
    sicher: 'Feste Schuhe mit Kappe, der Handstampfer wiegt um die 10 kg.',
    werkzeug: ['Handstampfer', 'Schaufel', 'Schubkarre', 'Zollstock'],
    material: [`${m3(c.m3)} Schotter 0/32, rund ${kg(c.m3 * 1700)}`],
  });
  T.steine = c => ({
    titel: `${Zahl(c.n)} Fundamentsteine auf eine Höhe setzen`,
    was: `Zieh 3 cm Splitt ab, häng die Schnüre wieder ein und setz zuerst die vier Ecksteine (${c.mass}, je ${kg(c.kg)}). Klopf jeden mit dem Gummihammer, bis er ${cm(c.ueber)} aus dem Boden schaut und überall gleich weit unter der Schnur liegt.${c.n > 4 ? ` Danach die ${c.n - 4 === 1 ? 'mittlere' : 'übrigen ' + zahl(c.n - 4)}, und zum Schluss die Löcher ringsum mit Erde füllen.` : ' Zum Schluss die Löcher ringsum mit Erde füllen.'}`,
    achten: `Vom Stein zur Schnur misst du ${c.n > 4 ? 'überall' : 'an allen vier Steinen'} dasselbe, höchstens 3 mm Unterschied. Die Richtlatte liegt über je zwei Steinen im Wasser.`,
    fehler: 'Die Höhe von Stein zu Stein weitergeben: kleine Fehler addieren sich. Miss immer gegen dieselbe Schnur.',
    sicher: 'Zu zweit heben, aus den Knien, mit Handschuhen.',
    werkzeug: ['Gummihammer', WW, 'Richtlatte 2 m', 'Zollstock', 'Kelle'],
    material: [
      `${c.n} Betonsteine ${c.mass}`,
      `${Math.max(1, Math.ceil((c.n * 0.03 * 0.16 * 1600) / 25))} Sack Splitt 2/5 (25 kg)`,
    ],
  });
  T.schraubAnsetzen = c => ({
    titel: `${Zahl(c.n)} Punkte vorbohren`,
    was: `Lote von den Schnüren auf den Boden und steck an jedem der ${c.n} Punkte einen Hering. Bohr dort mit dem Erdbohrer 25 cm tief vor: so findet die Schraube ihren Weg und wandert nicht aus der Flucht.`,
    achten: 'Alle Heringe einer Reihe decken sich, wenn du über den ersten zum letzten schaust.',
    fehler: 'Auf einem Stein beharren: sitzt einer im Weg, erst mit der Brechstange lockern oder heraushebeln.',
    sicher: 'Schraubfundamente reichen 80 cm tief – ohne Leitungsauskunft nicht anfangen.',
    werkzeug: ['Erdbohrer', 'Brechstange', 'Senklot', BAND],
    material: [`${c.n} Markierungsheringe`],
  });
  T.schraubDrehen = c => ({
    titel: `${Zahl(c.n)} Schraubfundamente eindrehen`,
    was: `Setz die Schraube lotrecht ins Loch und steck die Drehstange durch den Kopf. Zwei gehen im Kreis, der dritte hält die Wasserwaage an den Schaft. Dreh, bis der Kopf ${cm(c.ueber)} aus dem Boden schaut; zuerst die vier Ecken, dann die Reihen dazwischen.`,
    achten:
      'Zum Schluss dreht es sich spürbar schwerer: dann trägt der Boden. Alle Köpfe liegen gegen die Schnur gemessen auf einer Höhe.',
    fehler:
      'Zurückdrehen, um eine Höhe zu berichtigen: das lockert die Erde. Lieber die anderen ein Stück tiefer drehen.',
    sicher: '',
    werkzeug: ['Drehstange, 1,5 m', WW, 'Schlauchwaage', BAND],
    material: [`${c.n} Schraubfundamente, 80 cm lang, verzinkt`],
  });
  T.plattenBett = c => ({
    titel: `${Zahl(c.n)} Kiesbetten anlegen`,
    was: `Heb an jedem Punkt die Grasnarbe ab, 60 × 60 cm und 25 cm tief. Füll Schotter in zwei Lagen ein, stampf jede fest und zieh oben 4 cm Splitt ab, bis das Bett ${cm(c.ueber)} über dem Rasen liegt.`,
    achten: 'Die Latte liegt auf je zwei Betten im Wasser, und dein Fuß drückt keine Mulde mehr hinein.',
    fehler: 'Platten auf Mutterboden legen: er ist weich, voller Wurzeln und gibt an jeder Ecke anders nach.',
    sicher: '',
    werkzeug: ['Spaten', 'Schubkarre', 'Handstampfer', 'Richtlatte 2 m', WW],
    material: [`${m3(c.n * 0.6 * 0.6 * 0.24)} Schotter 0/32`, `${m3(c.n * 0.6 * 0.6 * 0.05)} Splitt 2/5`],
  });
  T.plattenLegen = c => ({
    titel: `${Zahl(c.n)} Gehwegplatten auf eine Höhe legen`,
    was: `Leg zuerst die vier Eckplatten (50 × 50 × 5 cm, je ${kg(c.kg)}) genau unter die Schnurkreuzung und klopf sie mit dem Gummihammer fest. Die übrigen folgen zwischen den Schnüren, Oberkante überall ${cm(0.12)} über dem Boden.`,
    achten: 'Keine Platte kippelt, wenn du auf eine Ecke trittst, und die Schnur hat über allen denselben Abstand.',
    fehler: 'Eine zu tiefe Platte mit Holz unterfüttern. Nimm sie auf und gib Splitt darunter.',
    sicher: 'Die Platten kantest du zu zweit; Finger nie darunter.',
    werkzeug: ['Gummihammer', WW, 'Richtlatte 2 m', 'Zollstock'],
    material: [`${c.n} Gehwegplatten 50 × 50 × 5 cm`],
  });
  T.plattenGrund = c => ({
    titel: 'Baugrube ausheben und schottern',
    was: `Heb die Fläche ${m(c.w)} × ${m(c.d)} etwa 35 cm tief aus, das sind ${m3(c.m3)} Erde oder ${c.karren} Schubkarren. Darauf kommen 20 cm Schotter in zwei Lagen, jede mit der Rüttelplatte oder dem Handstampfer verdichtet.`,
    achten: 'Zieh die Richtlatte über die Fläche: nirgends schaut mehr als 1 cm Licht darunter durch.',
    fehler: 'Den Mutterboden drin lassen. Er verrottet weiter, und die Platte bekommt Risse.',
    sicher: 'Schwere Karren schiebt man leichter auf einer Bohle als über den Rasen.',
    werkzeug: ['Spaten', 'Schaufel', 'Schubkarre', 'Rüttelplatte oder Handstampfer', 'Richtlatte 2 m'],
    material: [`${m3(c.w * c.d * 0.2)} Schotter 0/32, rund ${kg(c.w * c.d * 0.2 * 1700)}`],
  });
  T.plattenSchalung = c => ({
    titel: 'Einschalen und Matte einlegen',
    was: `Stell ringsum Schalbretter auf und stütz sie außen mit Pflöcken, Oberkante genau auf Sollhöhe: ${cm(0.12)} über dem Rasen. Leg die Folie hinein und darauf die Baustahlmatte auf Abstandhalter, 3 cm über der Folie.`,
    achten: `Die Bretter liegen ringsum im Wasser, beide Diagonalen messen ${m(c.diag)}. Zwischen Matte und Brett bleiben 3 cm Luft.`,
    fehler: 'Die Matte auf der Folie liegen lassen: am Boden trägt der Stahl nichts, und er rostet.',
    sicher: 'Die Drahtenden der Matte sind scharf: Handschuhe.',
    werkzeug: ['Fäustel', AS, WW, 'Bolzenschneider', BAND],
    material: [
      `${Math.ceil(2 * (c.w + c.d))} m Schalbrett 20 cm hoch`,
      `${Math.ceil(c.w * c.d * 1.15)} m² Baufolie 0,2 mm`,
      `${Math.ceil(c.w * c.d * 1.1)} m² Baustahlmatte Q188 mit Abstandhaltern`,
    ],
  });
  T.plattenGiessen = c => ({
    titel: 'Betonplatte gießen und abziehen',
    was: `Die Platte braucht ${m3(c.m3)} Beton, das sind ${kg(c.m3 * 2350)}: ${c.m3 > 0.6 ? 'bestell ihn fertig gemischt, von Hand schafft ihr das nicht in einem Zug' : 'misch von Hand 1 Teil Zement, 4 Teile Kies 0/16 und einen halben Teil Wasser'}. Fangt hinten an, verteilt ihn feldweise, stochert ihn durch und zieht ihn mit der Latte über die Schalbretter ab.`,
    achten:
      'Beim Stochern steigen keine Blasen mehr auf, und die Latte schiebt überall einen schmalen Wulst vor sich her.',
    fehler: 'Mehr Wasser nehmen, damit er besser läuft. Zu nasser Beton wird mürbe und reißt.',
    sicher: 'Frischer Beton verätzt die Haut: Gummistiefel, Handschuhe, Spritzer sofort abwaschen.',
    werkzeug: ['Schaufel', 'Schubkarre', 'Richtlatte 3 m', 'Glättkelle', 'Gummistiefel'],
    material: [`${m3(c.m3)} Beton C25/30`, 'Folie zum Abdecken'],
  });
  T.ausschalen = c => ({
    titel: 'Beton reifen lassen und ausschalen',
    was: `Deck die Platte mit Folie ab und halt sie feucht. Nach zwei Tagen darfst du sie betreten und die Bretter lösen; die Wände stellst du erst nach etwa einer Woche darauf. Ringsum mit Erde anfüllen.`,
    achten: 'Die Kante ist glatt und fest, mit dem Nagel kannst du keine Spur mehr ritzen.',
    fehler: `Bei Sonne offen liegen lassen: der Beton trocknet, bevor er hart wird, und bekommt ein Netz feiner Risse.`,
    sicher: '',
    werkzeug: ['Hammer', 'Nageleisen', 'Spaten'],
    material: [],
  });
  // ---------------------------------------------------------------- the floor ----------------------------------------------------------------
  T.lagerholz = c => ({
    titel: `${Zahl(c.n)} Lagerhölzer auflegen`,
    was: `Leg ${c.fund === 'beton' ? 'unter jedes Holz einen Streifen' : 'auf jedes Fundament ein Stück'} Bitumenbahn, damit das Holz keine Feuchte aus dem Stein zieht. Darauf kommen ${zahl(c.n)} Lagerhölzer 8 × 5 cm, je ${m(c.l)} lang, quer zum Haus: das erste genau nach der hinteren Schnur, die anderen parallel dazu.${c.fund === 'schraub' ? ' Schraub sie auf die Kopfplatten.' : ' Ein Winkel an jedem Auflager hält sie fest.'}`,
    achten: `Miss noch einmal über Kreuz, jetzt am Holz: beide Diagonalen gleich. Dann hat das Schnurgerüst seinen Dienst getan und darf weg.`,
    fehler: 'Holz ohne Sperrbahn auf Beton legen. Es saugt sich voll und fault genau dort, wo du es nie siehst.',
    sicher: '',
    werkzeug: [WW, BAND, AS, 'Cuttermesser', 'Bohrhammer mit Akku'],
    material: [
      `${c.n} × Kantholz 8 × 5 cm, ${m(c.l)}`,
      `${Math.ceil(c.punkte * 0.25)} m Bitumenbahn, 20 cm breit`,
      `${c.punkte} Winkel 60 × 60 mm`,
    ],
  });
  T.bodenbalken = c => ({
    titel: `${Zahl(c.n)} Bodenbalken verlegen`,
    was: `Quer über die Lagerhölzer kommen ${zahl(c.n)} Balken 6 × 5 cm, je ${m(c.l)} lang, im Abstand von ${cm(c.ab)} von Mitte zu Mitte. Leg zuerst die beiden äußeren, spann eine Schnur über ihre Enden und richte die anderen danach aus. Jede Kreuzung bekommt eine Schraube 6 × 90.${c.ver > 0 ? ` Sie laufen ${m(c.ver)} weit unter die Veranda durch.` : ''}`,
    achten:
      'Leg die Richtlatte quer über alle Balken: sie liegt überall auf. Wo Luft ist, eine Hartholzscheibe unterlegen.',
    fehler: 'Den Abstand von Kante zu Kante messen. Dann stimmt am Ende die Teilung nicht, und die Dielen federn.',
    sicher: '',
    werkzeug: [BAND, STIFT, AS, 'Richtlatte 2 m', 'Schnur'],
    material: [
      `${c.n} × Kantholz 6 × 5 cm, ${m(c.l)}`,
      `${c.kreuze} Schrauben 6 × 90`,
      'Drahtgitter 10 mm gegen Mäuse, wenn du magst',
    ],
  });
  T.dielen = c => ({
    titel: `${c.n} Dielen verschrauben`,
    was: `Die erste Diele liegt an der hinteren Außenkante, die Nut zeigt nach außen, die Feder zu dir. Treib jede weitere mit Schlagholz und Hammer dicht an und schraub sie auf jedem Balken zweimal fest. ${c.n} Reihen zu ${cm(c.b)} füllen die Tiefe; sie laufen bis unter die späteren Wände.`,
    achten:
      'Alle paar Reihen zur Vorderkante messen, links und rechts: der Abstand ist gleich, sonst läuft die letzte Diele keilförmig aus.',
    fehler: 'Mit dem Hammer direkt auf die Feder schlagen. Sie splittert, und die nächste Diele schließt nicht mehr.',
    sicher: '',
    werkzeug: [AS, 'Hammer und Schlagholz', SAEGE, BAND],
    material: [
      `${de(c.m2, 1)} m² Dielen 27 mm (mit Verschnitt ${de(c.m2 * 1.1, 1)} m²)`,
      `${Math.ceil((c.n * c.balken * 2) / 50) * 50} Schrauben 4,5 × 60`,
    ],
  });
  T.steinboden = c => ({
    titel: 'Steinboden verlegen',
    was: `Schraub zuerst wasserfest verleimte Tafeln auf die Balken: Naturstein bricht, wenn er frei von Balken zu Balken liegt. Darauf kommen ${c.n} Reihen Platten, von hinten nach vorn, dicht gelegt und mit dem Gummihammer angeklopft.`,
    achten:
      'Klopf auf jede Platte: klingt eine hohl, liegt sie nicht satt auf. Die Fugen laufen durch das ganze Haus gerade.',
    fehler: 'In der Mitte anfangen. Beginn an der hinteren Außenkante, auf der später die Schwelle steht.',
    sicher: 'Beim Schneiden mit dem Trennschleifer Brille und Staubmaske.',
    werkzeug: ['Gummihammer', WW, 'Trennschleifer mit Akku', AS],
    material: [
      `${de(c.m2, 1)} m² Natursteinplatten`,
      `${de(c.m2, 1)} m² Tafeln 21 mm, wasserfest verleimt (nicht gezeichnet)`,
    ],
  });
  // ---------------------------------------------------------------- walls ----------------------------------------------------------------
  // c: { k: 'h' | 'l' | 'r' | 'v', name („Rückwand“), l (length), lp (posts), np, nr, kg, oeff: [„ein Fenster 80 × 90 cm“ …], bruestung, diag, glas,
  //      innen (it lies on the floor), hoch (how much higher than the back wall), schalung (m² of boards put on at once: at a house) }
  T.wandBauen = c => {
    const rie = c.nr ? `, dazwischen ${c.nr === 1 ? 'ein Riegel' : zahl(c.nr) + ' Riegel'}` : '',
      X = {
        h: [
          `Leg Schwelle und Rähm nebeneinander und zeichne alle ${zahl(c.np)} Pfosten auf beiden zugleich an, so stehen sie später genau senkrecht. Dann zieh die Hölzer auseinander, leg die Pfosten 7 × 7 cm (${m(c.lp)} lang) dazwischen und schraub sie durch Schwelle und Rähm fest, zwei Schrauben je Stoß${rie}.`,
          `Miss den liegenden Rahmen über Kreuz: beide Diagonalen ${m(c.diag)}. Erst wenn sie gleich sind, ziehst du die Schrauben ganz an.`,
          'Zu nah am Holzende schrauben: der Pfosten reißt auf. Bleib 3 cm vom Rand und bohr vor.',
        ],
        l: [
          `Die Seitenwand passt zwischen Rück- und Vorderwand, deshalb ist sie nur ${m(c.l)} lang: ${zahl(c.np)} Pfosten zu ${m(c.lp)}${rie}. Bau sie ${c.innen ? 'wieder auf dem Boden des Hauses' : 'neben dem Haus auf Kanthölzern'} zusammen.`,
          `Über Kreuz zweimal ${m(c.diag)}, und alle Hölzer liegen oben bündig – fahr mit der Hand darüber.`,
          'Das Maß nur aus dem Plan nehmen. Miss am Boden nach, wo die Wand stehen wird, und säg erst dann.',
        ],
        r: [
          `Das Gegenstück zur linken Wand: ${m(c.l)} lang, ${zahl(c.np)} Pfosten${rie}. ${c.innen ? 'Der Platz auf dem Boden reicht noch dafür.' : 'Auf dem Boden ist kein Platz mehr, bau sie daneben auf Kanthölzern.'}`,
          'Leg eine Latte mit den Maßen der linken Wand an: Länge und Höhe stimmen auf 2 mm überein.',
          'Die Wand spiegelverkehrt bauen. Schreib vorher „oben“ und „außen“ mit Kreide auf den Rahmen.',
        ],
        v: [
          `Die Vorderwand trägt die Tür: ${m(c.l)} lang, ${zahl(c.np)} Pfosten${c.hoch ? `, ${cm(c.hoch)} höher als die Rückwand, damit das Dach Gefälle bekommt` : ''}${rie}. Die Schwelle endet links und rechts der Tür, dort steht je ein Pfosten.`,
          `Die Öffnungen sind ringsum 1 cm größer als Zarge und Fenster. Der ganze Rahmen misst über Kreuz zweimal ${m(c.diag)}.`,
          'Die Tür zu knapp bemessen. Holz quillt im Herbst, dann klemmt sie bis zum Frühjahr.',
        ],
      }[c.k];
    return {
      titel: `${c.name}: Rahmen liegend zusammenbauen`,
      was:
        X[0] +
        (c.oeff.length
          ? ` ${c.k === 'v' ? 'Dazu kommt' : 'Lass Platz für'} ${und(c.oeff)}: darüber liegt ein Sturz${c.bruestung ? ', darunter ein Brüstungsriegel' : ''}.`
          : '') +
        (c.schalung
          ? ' Weil hinter diese Wand später niemand mehr kommt, schraubst du ihre Bretter gleich im Liegen an.'
          : ''),
      achten: X[1],
      fehler: X[2],
      sicher: '',
      werkzeug: [AS, WINKEL, BAND, STIFT, SAEGE, ZWINGEN],
      material: [
        `${de(c.lfm, 1)} m Kantholz 7 × 7 cm${c.glas ? ', gehobelt und zweimal gestrichen' : ''}`,
        `${c.np * 4 + c.nr * 4} Schrauben 6 × 140`,
        ...(c.schalung ? [`${de(c.schalung, 1)} m² Bretter 20 mm`] : []),
      ],
    };
  };
  T.wandStellen = c => {
    const W = {
        haus: {
          was: `Kippt den Rahmen (${kg(c.kg)}) gemeinsam über die Schwelle hoch und schiebt ihn an die Hauswand, dazwischen ein Fugenband. Oben, in der Mitte und unten hält ihn alle 60 cm ein Anker im tragenden Teil der Wand; die Schwelle schraubst du in jeden Bodenbalken.`,
          achten: 'Klopf vorher die Hauswand ab und such ihre Ständer: in Brettern allein hält kein Anker.',
          fehler: 'Den Rahmen ohne Fuge an die Wand pressen. Beide Bauten bewegen sich, das Band nimmt es auf.',
          sicher: 'Niemand steht dort, wohin die Wand fallen könnte. Einer gibt das Kommando.',
        },
        h: {
          was: `Einer stellt den Fuß gegen die Schwelle, die anderen heben am Rähm an und gehen Hand über Hand nach vorn, bis der Rahmen (${kg(c.kg)}) steht. Er sitzt bündig auf der Außenkante der Dielen. Sofort zwei Stützen schräg an Pflöcke schrauben, dann die Schwelle in jeden Bodenbalken.`,
          achten:
            'Wasserwaage an zwei Pfosten, einmal von vorn und einmal von der Seite. Erst wenn beide im Lot stehen, die Stützen festziehen.',
          fehler: 'Loslassen, bevor beide Stützen sitzen. Schon eine Böe wirft den Rahmen um.',
          sicher: 'Niemand steht dort, wohin die Wand fallen könnte. Einer gibt das Kommando.',
        },
        l: {
          was: `Hochkippen (${kg(c.kg)}), an die Rückwand schieben und dort oben, in der Mitte und unten verschrauben. Das freie Ende hält eine Stütze nach außen, bis die nächste Ecke geschlossen ist.`,
          achten: 'Die Ecke schließt oben wie unten ohne Spalt, und beide Rähme liegen auf einer Höhe.',
          fehler: 'Nur unten verschrauben: oben klafft die Ecke dann, sobald das Dach drückt.',
          sicher: 'Die Stütze der Rückwand bleibt dran, auch wenn sie im Weg steht.',
        },
        r: {
          was: `Gegenüber genauso (${kg(c.kg)}): an die Rückwand anschließen, drei Schrauben in die Ecke, eine Stütze ans freie Ende. Jetzt steht ein U, das zur Tür hin offen ist.`,
          achten: `Miss vorn zwischen den Seitenwänden: unten und oben ${m(c.licht)}, sonst passt die Vorderwand nicht dazwischen.`,
          fehler: 'Die Stütze nach innen stellen. Dort liegt gleich die Vorderwand zum Zusammenbauen.',
          sicher: '',
        },
        v: {
          was: `Der letzte Rahmen (${kg(c.kg)}) schließt den Kasten: hochkippen, vor die Seitenwände stellen und an beiden Ecken verschrauben. Eine eigene Stütze braucht er nicht, die Nachbarn halten ihn.`,
          achten:
            'In der Türöffnung liegt keine Schwelle, der Weg bleibt frei, und die Öffnung ist oben so breit wie unten.',
          fehler: 'Eine klaffende Ecke mit der Schraube zuziehen. Erst mit der Zwinge schließen, dann schrauben.',
          sicher: 'Beim Hochkippen Finger weg von den Ecken.',
        },
      }[c.haus ? 'haus' : c.k],
      st = c.stuetzen;
    return {
      titel: `${c.name} aufrichten${st ? ' und abstützen' : c.haus ? ' und verankern' : ''}`,
      was: W.was,
      achten: W.achten,
      fehler: W.fehler,
      sicher: W.sicher,
      werkzeug: [WW, AS, ...(c.haus ? ['Bohrhammer mit Akku', 'Ortungsgerät'] : st ? ['Fäustel'] : [ZWINGEN]), LEITER],
      material: c.haus
        ? [`${c.anker} Anker M10 mit Scheibe`, `${Math.ceil(2 * c.h + c.l)} m Fugendichtband`]
        : [
            ...(st
              ? [`${st === 1 ? 'eine Stützlatte' : zahl(st) + ' Stützlatten'} 2,4 × 10 cm, je mit einem Pflock`]
              : []),
            `${Math.ceil(c.l / 0.5) + 1} Schrauben 8 × 120 für die Schwelle`,
            ...(c.k === 'h'
              ? []
              : [`${c.k === 'v' ? 6 : 3} Schrauben 6 × 120 für ${c.k === 'v' ? 'die Ecken' : 'die Ecke'}`]),
          ],
    };
  };
  T.aussteifen = c => ({
    titel: 'Gerüst ausrichten und aussteifen',
    was: `Miss oben am Rähm über Kreuz und zieh den Kasten mit einem Spanngurt, bis beide Diagonalen ${m(c.diag)} messen. Dann schraub innen in ${c.n === 4 ? 'jede Wand' : zahl(c.n) + ' Wände'} eine Latte schräg von der Schwelle zum Rähm. Erst danach dürfen die äußeren Stützen weg.`,
    achten: 'Rüttle an einer Ecke: das ganze Haus bewegt sich als ein Stück, nichts knarrt oder wippt.',
    fehler:
      'Darauf vertrauen, dass die Bretter es schon richten. Eine senkrechte Schalung steift kaum aus: plan je Wand ein Windrispenband oder eine Strebe ein (nicht gezeichnet).',
    sicher: '',
    werkzeug: [BAND, 'Spanngurt', AS, LEITER, WW],
    material: [
      `${c.n} Latten 2,4 × 10 cm, bis ${m(c.l)}`,
      `${Math.ceil(c.l * c.n * 2)} m Windrispenband 40 × 2 mm (bleibt drin)`,
    ],
  });
  T.verandaPfosten = c => ({
    titel: `${Zahl(c.n)} Verandapfosten stellen`,
    was: `Säg die Pfosten 9 × 9 cm auf ${m(c.l)} und stell sie ${m(c.ver)} vor der Vorderwand auf die Bodenbalken. Jeder bekommt zwei Stützlatten im rechten Winkel zueinander, unten zusätzlich zwei Winkel ins Holz.`,
    achten: `Spann eine Schnur vom ersten zum letzten Pfosten: alle berühren sie gerade so. Oben liegen die Köpfe genau so hoch wie das Rähm des Hauses${c.pult ? ' plus die Dachneigung' : ''}.`,
    fehler: 'Einen Pfosten zwischen zwei Balken auf die Diele stellen. Er braucht Holz unter sich bis zum Fundament.',
    sicher: '',
    werkzeug: [SAEGE, WW, AS, 'Schnur', BAND],
    material: [`${c.n} × Kantholz 9 × 9 cm, ${m(c.l)}`, `${c.n * 2} Winkel 90 × 90 mm`, `${c.n * 2} Stützlatten`],
  });
  T.verandaRaehm = c => ({
    titel: c.fuss ? 'Verandarähm und Fußpfetten auflegen' : 'Verandarähm auflegen',
    was: `Hebt das Rähm 9 × 12 cm, ${m(c.l)} lang und ${kg(c.kg)} schwer, zu zweit auf die Pfosten und verschraubt es mit Winkeln.${c.fuss ? ` Links und rechts verbindet je eine Fußpfette (${m(c.lf)}) das Haus mit dem Rähm: auf ihnen stehen später die Sparren über der Veranda.` : ' Auf ihm liegen später die vorderen Enden der Sparren.'}`,
    achten: 'Die Oberkanten von Rähm, Fußpfetten und Hauswand bilden eine Ebene – leg die Richtlatte darüber.',
    fehler:
      'Das Rähm nur mit einer Schraube von oben halten: der Wind hebt am Verandadach. Nimm Winkel oder Lochblech.',
    sicher: 'Auf zwei standfesten Leitern oder einem Arbeitsbock, nicht vom Eimer aus.',
    werkzeug: [LEITER, AS, 'Richtlatte 2 m', ZWINGEN],
    material: [
      `1 × Kantholz 9 × 12 cm, ${m(c.l)}`,
      ...(c.fuss ? [`2 × Kantholz 9 × 12 cm, ${m(c.lf)}`] : []),
      `${c.n * 2 + (c.fuss ? 8 : 0)} Winkel 90 × 90 mm`,
    ],
  });
  // ---------------------------------------------------------------- the roof's frame ----------------------------------------------------------------
  T.giebelpfosten = c => ({
    titel: 'Zwei Giebelpfosten stellen',
    was: `In die Mitte beider Giebel kommt ein Pfosten 7 × 7 cm, ${cm(c.l)} hoch: er gibt die Firsthöhe vor. Zeichne die Mitte auf dem Rähm an, stell ihn auf, schraub zwei Winkel daran und spann eine Schnur von Kopf zu Kopf.`,
    achten: `Vom Kopf zu beiden Traufkanten misst du dasselbe, je ${m(c.schraeg)}. Die Schnur hängt nicht durch und liegt im Wasser.`,
    fehler: 'Die Mitte schätzen. Zwei Zentimeter daneben, und keine zwei Sparren passen mehr zusammen.',
    sicher: '',
    werkzeug: [BAND, WW, AS, LEITER, 'Schnur'],
    material: [`2 × Kantholz 7 × 7 cm, ${cm(c.l)}`, '4 Winkel 60 × 60 mm'],
  });
  T.sparrenSaegen = c => ({
    titel: c.paar ? 'Musterpaar anreißen und sägen' : 'Mustersparren anreißen und sägen',
    was: c.paar
      ? `Säg erst nur zwei Sparren ${c.q} cm, ${m(c.l)} lang. Stell die Säge für den Schnitt am First auf ${grad(c.neig)} ein; dort, wo der Sparren auf dem Rähm liegt, schneidest du eine flache Kerbe, die Kerve. Halt das Paar an den Giebel: passt es, ist es die Schablone für alle ${c.n}.`
      : `Leg ein Holz ${c.q} cm, ${m(c.l)} lang, hochkant über beide Rähme: ${c.rueck ? 'hinten am Haus' : 'vorn'} liegt es ${cm(c.steig)} höher${c.flach ? ', das sind die 2° Gefälle für das Wasser' : ` als ${c.rueck ? 'vorn' : 'hinten'}`}. Zeichne an beiden Auflagern die flache Kerbe an, säg sie aus und nimm diesen Sparren als Schablone für alle ${c.n}.`,
    achten: c.paar
      ? 'Am First schließen die Schnittflächen ohne Spalt, unten sitzt die Kerbe satt auf dem Holz.'
      : 'Der Sparren liegt auf beiden Hölzern voll auf und wippt nicht.',
    fehler: 'Die Kerbe tiefer als 3 cm schneiden: das schwächt den Sparren genau dort, wo er trägt.',
    sicher: 'Beim Sägen liegt das Holz auf beiden Böcken, das Reststück darf frei abfallen.',
    werkzeug: [SAEGE, WINKEL, 'Schmiege', STIFT, 'Stechbeitel'],
    material: [`${c.n} × Kantholz ${c.q} cm, ${m(c.l + 0.06)}${c.glas ? ', gehobelt, zweimal gestrichen' : ''}`],
  });
  T.erstesPaar = c => ({
    titel: c.enden ? 'Sparrenpaare an beiden Giebeln aufstellen' : 'Die ersten Sparrenpaare aufstellen',
    was: `Zwei stehen außen an den Traufen, einer innen am Giebelpfosten: Lehnt die beiden Sparren am First gegeneinander, verschraubt sie über Kreuz und am Pfosten, dann jeden Fuß mit einem Sparrenpfettenanker auf dem ${c.auf}. Danach genauso das Paar am anderen Giebel.`,
    achten: 'Der Giebelpfosten steht noch im Lot, und die Firstschnur liegt genau auf beiden Spitzen.',
    fehler: 'Den Fuß nur schräg nageln. Der Wind drückt nicht nur, er zieht auch nach oben: dafür sind die Anker da.',
    sicher: 'Wer innen steht, trägt einen Helm. Kein Sparren bleibt ungeschraubt liegen.',
    werkzeug: [AS, LEITER, WW, ZWINGEN],
    material: ['8 Schrauben 6 × 120 für den First', '4 Sparrenpfettenanker mit Ankernägeln'],
  });
  T.firstpfetteGlas = c => ({
    titel: 'Firstpfette zwischen die Giebelpaare setzen',
    was: `Hebt die gestrichene Pfette 8 × 13 cm, ${m(c.l)} lang und ${kg(c.kg)} schwer, von innen zwischen die Köpfe der beiden Giebelpaare und verschraubt sie dort. Sie steht 3 cm über die Sparren hinaus, daran stoßen später die Scheiben.`,
    achten: 'Die Schnur von Giebel zu Giebel berührt die Pfette auf ganzer Länge: sie hängt nicht durch.',
    fehler: 'Rohes Holz einbauen und oben streichen wollen. Unter Glas kommst du an die Oberseite nie mehr heran.',
    sicher: 'Zwei Leitern, zwei Leute, einer reicht die Schrauben.',
    werkzeug: [LEITER, AS, ZWINGEN, 'Schnur'],
    material: [`1 × Kantholz 8 × 13 cm, ${m(c.l)}, gestrichen`, '8 Schrauben 6 × 120'],
  });
  T.weiterePaare = c => ({
    titel: c.n === 1 ? 'Das mittlere Sparrenpaar setzen' : `Die übrigen ${zahl(c.n)} Sparrenpaare setzen`,
    was: `${c.n === 1 ? 'Dazwischen kommt ein weiteres Paar' : `Jetzt geht es schnell: ${zahl(c.n)} weitere Paare`} nach der Schablone, Abstand ${cm(c.ab)} von Mitte zu Mitte. ${c.glas ? 'Oben stoßen sie von links und rechts an die Firstpfette' : 'Zeichne die Teilung vorher auf beiden Rähmen an'}, unten hält jeden Fuß ein Anker.`,
    achten: c.glas
      ? 'Der lichte Abstand der Sparren ist überall gleich: danach werden die Scheiben bestellt, erst messen, dann bestellen.'
      : 'Schau vom Giebel her über die Oberkanten: alle Sparren liegen in einer Ebene, keiner steht vor.',
    fehler: c.glas
      ? 'Die Scheiben nach Plan bestellen, bevor die Sparren stehen. Holz weicht immer um ein paar Millimeter ab.'
      : 'Die Zange vergessen: Sparrenpaare schieben die Wände auseinander. Schraub an jedes zweite Paar ein waagerechtes Brett (nicht gezeichnet) – im Zweifel vorher einen Zimmermann fragen.',
    sicher: '',
    werkzeug: [AS, LEITER, BAND, STIFT],
    material: [
      `${c.n * 2} × Sparren nach Schablone`,
      `${c.n * 2} Sparrenpfettenanker`,
      ...(c.glas ? [] : [`${Math.ceil((c.n + 2) / 2)} Zangenbretter 2,4 × 14 cm`]),
    ],
  });
  T.pultRand = c => ({
    titel: 'Die beiden äußeren Sparren auflegen',
    was: `Leg den ersten und den letzten Sparren über den Seitenwänden auf, richte sie aus und verankere sie auf beiden Rähmen. Spann zwischen ihren Enden vorn und hinten je eine Schnur: an ihr richten sich alle anderen aus.`,
    achten: `Beide stehen vorn und hinten gleich weit über, je ${cm(c.ueb)}. Miss auch hier die Diagonale.`,
    fehler: 'Die gewölbte Seite nach unten legen. Dreh sie nach oben, das Dach drückt sie gerade.',
    sicher: 'Zu zweit von zwei Leitern aus auflegen.',
    werkzeug: [LEITER, AS, 'Schnur', BAND],
    material: ['4 Sparrenpfettenanker mit Ankernägeln', '2 Schnüre'],
  });
  T.pultRest = c => ({
    titel: c.n === 1 ? 'Den mittleren Sparren auflegen' : `${Zahl(c.n)} weitere Sparren auflegen`,
    was: `${c.n === 1 ? 'Der mittlere Sparren kommt' : `Die übrigen ${zahl(c.n)} kommen`} im Abstand von ${cm(c.ab)} dazwischen, immer mit der Stirn an die Schnur. Einer reicht hoch, zwei nehmen oben an und schrauben auf jedem Rähm einen Anker an.`,
    achten: c.glas
      ? 'Der Abstand stimmt oben und unten auf 2 mm: danach werden die Scheiben zugeschnitten.'
      : 'Kein Sparren kippelt, und die Richtlatte liegt quer über mindestens drei zugleich auf.',
    fehler: 'Den letzten Abstand ausgleichen, indem man alle ein bisschen schiebt. Miss immer vom selben Rand.',
    sicher: '',
    werkzeug: [LEITER, AS, BAND, 'Richtlatte 2 m'],
    material: [`${c.n * 2} Sparrenpfettenanker`],
  });
  T.querholz = c => ({
    titel: c.n > 1 ? 'Querhölzer in Feldmitte einsetzen' : 'Querholz in Feldmitte einsetzen',
    was: `Auf halber Höhe der Dachfläche läuft ein gestrichenes Holz 5 × 5 cm, ${m(c.l)} lang, quer durch alle Sparren, oben bündig. Säg dafür die Kerben, leg es ein und verschraub jede Kreuzung: so biegen sich die Scheiben unter Schnee nicht durch.`,
    achten: 'Eine Latte von Sparren zu Sparren liegt auf dem Querholz auf, ohne zu wippen.',
    fehler: 'Die Kerben zu groß sägen: das Holz soll sich mit leichten Schlägen eintreiben lassen.',
    sicher: '',
    werkzeug: ['Japansäge', 'Stechbeitel', 'Hammer', AS],
    material: [`${c.n} × Leiste 5 × 5 cm, ${m(c.l)}, gestrichen`],
  });
  T.flugsparren = c => ({
    titel: c.latten ? 'Montagelatten und Randsparren anbringen' : 'Randsparren anbringen',
    was: c.latten
      ? `Schraub ${zahl(c.latten)} Latten quer über die Sparren, sie halten alles in Abstand und Lot. An ihren Enden, ${cm(c.ueb)} vor der Wand, hängst du die ${zahl(c.n)} Randsparren auf: sie liegen auf keiner Wand, endgültig hält sie später die Dachschalung.`
      : `Die ${zahl(c.n)} Randsparren sitzen gerade eben vor der Wand. Schraub sie an ${c.glas === 'first' ? 'Firstpfette und Querhölzer' : 'das Querholz'}, dann schließen sie das Dach seitlich ab.`,
    achten: 'Die Randsparren laufen genau parallel zu ihren Nachbarn, oben wie unten derselbe Abstand.',
    fehler: c.latten
      ? 'Sich an einem Randsparren festhalten oder die Leiter anlehnen. Er hängt nur an den Latten.'
      : 'Von der Stirnseite ins Hirnholz schrauben, dort halten Schrauben schlecht. Bohr schräg vor.',
    sicher: '',
    werkzeug: [AS, LEITER, ZWINGEN, BAND],
    material: c.latten
      ? [`${c.latten} Latten 2,4 × 8 cm, ${m(c.l)}`, `${c.n * 2} Schrauben 5 × 80`]
      : [`${c.n * 4} Schrauben 6 × 120`],
  });
  // ---------------------------------------------------------------- the roof's skin ----------------------------------------------------------------
  T.schalungStart = c => ({
    titel: 'Dachschalung: die ersten Bretter an der Traufe',
    was: `Rauspund 20 mm, ${cm(c.b)} breit und ${m(c.l)} lang. Das erste Brett liegt ${c.seiten > 1 ? 'an beiden Traufen' : 'unten an der Traufe'} bündig mit den Sparrenenden, die Feder zeigt zum First. Schraub oder nagel es auf jedem Sparren zweimal, das nächste treibst du dicht an.`,
    achten: `Peil an der Unterkante entlang: das erste Brett ist schnurgerade. An beiden Giebeln steht es ${cm(c.ueb)} über.`,
    fehler: 'Das erste Brett nach Augenmaß legen. Läuft es schief, wird es nach oben mit jedem Brett schlimmer.',
    sicher: 'Von Leiter oder Arbeitsbock aus arbeiten, nie von den ungeschalten Sparren.',
    werkzeug: ['Hammer', AS, SAEGE, LEITER, 'Schnur'],
    material: [
      `${de(c.m2, 1)} m² Rauspund 20 mm (mit Verschnitt ${de(c.m2 * 1.1, 1)} m²)`,
      `${Math.ceil((c.n * c.sparren * 2) / 100) * 100} Nägel 2,8 × 65`,
    ],
  });
  T.schalungRest = c => ({
    titel: c.seiten > 1 ? 'Dachschalung bis zum First schließen' : 'Dachschalung nach oben schließen',
    was: `Brett für Brett geht es aufwärts, ${c.seiten > 1 ? 'abwechselnd links und rechts, damit die Last gleich verteilt bleibt' : 'immer von einem Ende zum anderen'}: noch ${c.n} Bretter. Sobald die Schalung eine Montagelatte erreicht, schraubst du die Latte ab. ${c.seiten > 1 ? 'Das letzte Brett am First' : 'Das oberste Brett'} sägst du der Länge nach passend.`,
    achten:
      'Alle fünf Reihen den Abstand zum First an beiden Giebeln messen. Unterschiede verteilst du auf die nächsten Bretter.',
    fehler:
      'Stöße übereinanderlegen. Musst du ein Brett verlängern, dann auf einem Sparren und in jeder Reihe woanders.',
    sicher: 'Auf nasser Schalung nicht laufen, sie ist glatt wie Eis. Werkzeug nie auf der Schräge ablegen.',
    werkzeug: ['Hammer', AS, SAEGE, LEITER, BAND],
    material: [],
  });
  T.randbretter = c => ({
    titel: 'Trauf- und Ortgangbretter anschrauben',
    was: `Schraub das Traufbrett (2,2 × 14 cm, ${m(c.lt)}) vor die Sparrenenden, danach an beiden Giebeln die Ortgangbretter (${m(c.lo)}, im Winkel von ${grad(c.neig)} geschnitten). Sie schützen die Kanten der Schalung und halten die Deckung.`,
    achten: 'Die Fugen an den Ecken sind geschlossen, und alle Bretter stehen gleich weit über die Schalung.',
    fehler: 'Unbehandelte Schnittflächen: das Hirnholz trinkt Wasser. Streich es vor dem Anschrauben zweimal.',
    sicher: '',
    werkzeug: [AS, SAEGE, 'Schmiege', LEITER, 'Pinsel'],
    material: [
      `${c.nt} × Brett 2,2 × 14 cm, ${m(c.lt)}`,
      `${c.no} × Brett 2,2 × 14 cm, ${m(c.lo)}`,
      'Edelstahlschrauben 4,5 × 50',
    ],
  });
  // … over the sheathing: the layer under the roofing. c: { deck, m2, lt (all eaves), seiten, ab, reihen }
  T.unterlage = c =>
    c.deck === 'ziegel'
      ? {
          titel: 'Unterdeckbahn und Dachlatten anbringen',
          was: `Roll die Unterdeckbahn von der Traufe nach oben aus, 10 cm überlappt. Auf jeden Sparren kommt eine Konterlatte, quer darauf die Dachlatten im Abstand von ${cm(c.ab)}: ${zahl(c.reihen)} ${c.seiten > 1 ? 'je Dachseite' : 'Reihen'}, an ihnen hängen gleich die Ziegel.`,
          achten:
            'Häng zwei Ziegel zur Probe ein, bevor du alle Latten festschraubst: erst danach stimmt der Abstand wirklich.',
          fehler:
            'Die Konterlatten sparen. Ohne sie läuft das Wasser unter den Ziegeln nicht ab, und die Latten faulen.',
          sicher: 'Latten tragen dich nur direkt über den Sparren.',
          werkzeug: [AS, SAEGE, BAND, 'Schlagschnur', 'Cuttermesser'],
          material: [
            `${Math.ceil(c.m2 * 1.15)} m² Unterdeckbahn`,
            `${Math.ceil(c.m2 / c.ab + c.m2 / 0.68)} m Dachlatten 4 × 6 cm (nicht gezeichnet)`,
          ],
        }
      : c.deck === 'blech'
        ? {
            titel: 'Trennlage unter das Blech legen',
            was: `Roll die Trennlage mit der Strukturmatte nach oben aus, von der Traufe zum ${c.seiten > 1 ? 'First' : 'oberen Rand'}, die Stöße verklebt. Sie lässt Luft unter das Blech, damit Tauwasser abläuft statt ins Holz zu ziehen. An die Traufe kommt zuerst das Einhangblech.`,
            achten: 'Die Bahn liegt glatt und steht an der Traufe 2 cm über das Holz.',
            fehler: 'Blech ohne Trennlage verlegen: es trommelt im Regen und schwitzt von unten.',
            sicher: 'Bei Wind zu zweit, eine offene Rolle zieht wie ein Segel.',
            werkzeug: ['Cuttermesser', 'Tacker', LEITER, BAND],
            material: [`${Math.ceil(c.m2 * 1.1)} m² Trennlage`, `${Math.ceil(c.lt)} m Einhangblech`],
          }
        : {
            titel: 'Vordeckbahn ausrollen',
            was: 'Roll die Bitumenbahn waagerecht über die Schalung: an der Traufe beginnen, jede Bahn 10 cm über die untere, am oberen Rand mit Breitkopfstiften heften. Unter die erste kommt ein Traufblech, das den Regen in die Rinne leitet.',
            achten: 'Keine Falte und keine Blase: beide drücken sich später durch die Deckung.',
            fehler: 'Oben anfangen. Dann läuft das Wasser unter jede Bahn statt darüber.',
            sicher: 'Bei Wind zu zweit, eine offene Rolle zieht wie ein Segel.',
            werkzeug: ['Cuttermesser', 'Hammer', LEITER, BAND],
            material: [
              `${Math.ceil(c.m2 * 1.15)} m² Vordeckbahn V13`,
              `${Math.ceil(c.lt)} m Traufblech`,
              'Breitkopfstifte 2,8 × 25',
            ],
          };
  // the roofing itself. c: { deck, n (rows or sheets on one side), seiten, b (their width), l (their length), m2, kgm2, neig }
  T.decken = c => {
    const je = c.seiten > 1 ? ' je Dachseite' : '',
      X = {
        schindel: {
          titel: `Schindeln legen: ${c.n} Reihen${je}`,
          was: `Die erste Lage liegt verkehrt herum an der Traufe, genau darauf die zweite richtig herum. Jede weitere Reihe sitzt eine halbe Zunge versetzt und lässt ${cm(c.b)} der unteren frei. Vier Breitkopfstifte je Schindel, knapp über den Schlitzen.`,
          achten:
            'Von keiner Reihe siehst du noch einen Nagel, und alle drei Reihen prüfst du mit der Schlagschnur, ob sie parallel zur Traufe läuft.',
          fehler: 'Bei Kälte decken: unter 10 °C brechen Schindeln beim Biegen, und die Klebepunkte halten nicht.',
          sicher: 'Von der Leiter aus oder angeseilt; Schindelkörner rollen unter den Schuhen wie Murmeln.',
          werkzeug: ['Hammer', 'Hakenklinge', 'Schlagschnur', LEITER],
          material: [
            `${Math.ceil(c.m2 * 1.1)} m² Bitumenschindeln (${kg(c.m2 * c.kgm2)})`,
            `${Math.ceil((c.m2 * 28) / 100) * 100} Breitkopfstifte`,
          ],
        },
        pappe: {
          titel: `Dachpappe legen: ${zahl(c.n)} ${c.n === 1 ? 'Bahn' : 'Bahnen'}${je}`,
          was: `Schneid die Bahnen auf ${m(c.l)} zu und lass sie eine Stunde glatt liegen. Die unterste beginnt an der Traufe, jede weitere überdeckt sie um 10 cm; die Naht verklebst du mit Kaltkleber und nagelst sie alle 5 cm.`,
          achten:
            'Drück die Nähte mit einer Rolle an, bis ein schmaler Streifen Kleber herausquillt: dann sind sie dicht.',
          fehler: 'Die Pappe an der Kante knicken. Rund über eine Dreikantleiste gelegt reißt sie nicht.',
          sicher: 'Kleber und Dämpfe nicht einatmen, nicht rauchen.',
          werkzeug: ['Hakenklinge', 'Hammer', 'Andrückrolle', 'Spachtel', LEITER],
          material: [
            `${Math.ceil(c.m2 * 1.15)} m² besandete Dachpappe`,
            `${Math.ceil(c.m2 / 6)} kg Kaltkleber`,
            'Pappstifte 25 mm',
          ],
        },
        blech: {
          titel: `${Zahl(c.n)} Blechbahnen${je} verlegen`,
          was: `Jede Bahn läuft in einem Stück von oben bis zur Traufe: ${cm(c.b)} breit, ${m(c.l)} lang. Häng sie unten ein, befestige sie mit Haften im Falz und drück den Falz zur Nachbarbahn mit der Falzzange zweimal um. Durch das Blech selbst geht kein einziges Loch.`,
          achten: 'Alle Falze stehen gerade und parallel, und unten ragt das Blech 3 cm in die Rinne.',
          fehler: 'Die Bahnen oben und unten festschrauben. Blech wird in der Sonne länger, es muss gleiten können.',
          sicher: 'Blechkanten schneiden wie Messer: schnittfeste Handschuhe. Bei Tau oder Regen nicht aufs Dach.',
          werkzeug: ['Falzzange', 'Blechschere', 'Kunststoffhammer', LEITER, BAND],
          material: [
            `${zahl(c.n * c.seiten)} Bahnen Stehfalzblech ${cm(c.b)} × ${m(c.l)} (${kg(c.m2 * c.kgm2)})`,
            `${Math.ceil(c.m2 * 6)} Haften`,
          ],
        },
        well: {
          titel: `${Zahl(c.n)} Wellblechtafeln${je} auflegen`,
          was: `Beginn auf der Seite, die vom Wetter abgewandt ist, bei uns meist Osten. Jede Tafel überdeckt die vorige um eine Welle und steht unten 5 cm über. Die Dichtschrauben sitzen auf dem Wellenberg, etwa fünf je Quadratmeter.`,
          achten:
            'Die Gummischeibe ist leicht gewölbt: sitzt die Schraube zu fest, quillt sie heraus, zu locker, tropft es.',
          fehler: 'Im Wellental schrauben. Genau dort läuft das Wasser.',
          sicher: 'Tafeln nur bei Windstille tragen, immer zu zweit und mit Handschuhen.',
          werkzeug: [AS, 'Blechschere', LEITER, 'Schlagschnur'],
          material: [
            `${c.n * c.seiten} Tafeln Wellblech, ${m(c.l)} lang (${kg(c.m2 * c.kgm2)})`,
            `${Math.ceil((c.m2 * 5) / 10) * 10} Dichtschrauben 4,8 × 60`,
          ],
        },
        ziegel: {
          titel: `Ziegel decken: ${c.n} Reihen${je}`,
          was: `Verteil die Ziegel zuerst in Stapeln zu fünf auf beide Dachseiten, sonst kippt die Last. Dann deckst du von der Traufe nach oben, jede Reihe von rechts nach links; ${cm(c.b)} jeder Reihe bleiben sichtbar. Am Rand hält jeden Ziegel eine Schraube oder Sturmklammer.`,
          achten: 'Von der Traufe aus gesehen laufen die Fugen in einer geraden Linie bis zum First.',
          fehler: `Eine Seite fertig decken und dann erst die andere. Auf dem Dach liegen am Ende ${kg(c.m2 * c.kgm2)}.`,
          sicher: 'Unter dem Dach steht niemand. Auf Dachlatten nur über den Sparren treten.',
          werkzeug: [LEITER, 'Schlagschnur', 'Winkelschleifer mit Akku', AS],
          material: [`${Math.ceil((c.m2 * 13) / 10) * 10} Dachziegel`, 'Traufgitter und Sturmklammern'],
        },
      }[c.deck];
    return X;
  };
  T.first = c => {
    const X = {
      schindel: [
        'Firstkappen aufnageln',
        `Schneid aus Schindeln ${c.n * 3} quadratische Kappen und bieg sie über den First. Jede überdeckt die vorige zur Hälfte; beginn am Ende, das vom Wind abgewandt ist.`,
        'Nur die allerletzte Kappe zeigt Nägel: darauf kommt je ein Tupfer Bitumenkleber.',
        'Kalte Schindeln knicken. Leg sie vorher in die Sonne.',
        ['Hakenklinge', 'Hammer', LEITER],
        [`${m(c.l)} Firstkappen aus Schindeln`, 'Bitumenkleber'],
      ],
      pappe: [
        'Firststreifen kleben',
        `Zieh einen 50 cm breiten Streifen Dachpappe quer über den First, ${m(c.l)} lang, 25 cm auf jede Seite. Vollflächig verkleben und an den Rändern nageln.`,
        'Streich mit der Hand darüber: nirgends eine Beule, nirgends eine lose Kante.',
        'Den Streifen stramm über die Kante ziehen: bei Frost reißt er genau dort.',
        ['Spachtel', 'Andrückrolle', 'Hammer', LEITER],
        [`${m(c.l)} Dachpappe, 50 cm breit`, 'Kaltkleber'],
      ],
      blech: [
        'Firstblech einhängen',
        `Bieg die oberen Enden aller Bahnen 3 cm hoch, setz das Firstblech (${m(c.l)}) darüber und klemm es in Haften. So kann warme Luft hinaus, aber kein Regen hinein.`,
        'Das Firstblech lässt sich mit der Hand noch ein wenig verschieben, dann kann es arbeiten.',
        'Das Firstblech durchschrauben: jedes Loch dort oben ist früher oder später undicht.',
        ['Falzzange', 'Blechschere', LEITER],
        [`${m(c.l)} Firstblech mit Haften`],
      ],
      well: [
        'Firsthaube aufschrauben',
        `Leg die Firsthaube (${m(c.l)}) auf beide Dachseiten, darunter einen Profilfüller aus Schaum, und schraub sie auf jeden zweiten Wellenberg.`,
        'Von innen schaust du gegen den Himmel: unter der Haube ist kein Licht zu sehen.',
        'Den Profilfüller weglassen. Sonst weht der Schnee unter den First.',
        [AS, 'Blechschere', LEITER],
        [`${m(c.l)} Firsthaube`, `${m(2 * c.l)} Profilfüller`],
      ],
      ziegel: [
        'Firstziegel setzen',
        `Schraub die Firstlatte auf, roll das Lüftungsband darüber und klammer die Firstziegel darauf, ${m(c.l)} weit. Sie überlappen gegen die Hauptwindrichtung.`,
        'Schau vom Giebel am First entlang: eine gerade Linie, kein Ziegel tanzt aus der Reihe.',
        'Mit Mörtel festsetzen. Er reißt im Frost, Klammern halten besser.',
        [AS, 'Schnur', LEITER],
        [`${Math.ceil(c.l * 2.5)} Firstziegel mit Klammern`, `${m(c.l)} Lüftungsband`],
      ],
    }[c.deck];
    return {
      titel: X[0],
      was: X[1],
      achten: X[2],
      fehler: X[3],
      sicher: 'Der First ist die höchste Stelle: Dachleiter einhängen, einer sichert unten.',
      werkzeug: X[4],
      material: X[5],
    };
  };
  // a green roof goes up in layers. c: { m2, kgm2, lagen }
  T.gruenDicht = c => ({
    titel: 'Wurzelfeste Abdichtung auslegen',
    was: `Feg die Schalung sauber und leg die Dichtbahn in einem Stück aus: ${de(c.m2, 1)} m², an allen Rändern 15 cm hochgezogen. Lass sie eine halbe Stunde glatt liegen, dann erst am Rand festklemmen und den Ablauf einbinden.`,
    achten: 'Gieß zwei Eimer Wasser darauf: es läuft zum Ablauf und bleibt nirgends stehen.',
    fehler:
      'Mit Straßenschuhen darüberlaufen. Ein Steinchen in der Sohle reicht für ein Loch, das du nie wieder findest.',
    sicher: '',
    werkzeug: ['Besen', 'Cuttermesser', 'Andrückrolle', LEITER],
    material: [`${Math.ceil(c.m2 * 1.25)} m² EPDM-Bahn, wurzelfest`, 'Randprofil und Dachablauf'],
  });
  T.gruenDraen = c => ({
    titel: 'Schutzvlies und Dränschicht auflegen',
    was: 'Über die Bahn kommt ein dickes Vlies, darauf die Dränplatten, Noppen nach unten: sie halten einen Vorrat Wasser fest und leiten den Rest ab. Obenauf ein Filtervlies, damit keine Erde in die Noppen schlämmt.',
    achten: 'Die Platten greifen ohne Lücke ineinander, und das Filtervlies überlappt 10 cm.',
    fehler: 'Die Dränschicht weglassen: dann stehen die Wurzeln nach jedem Regen im Wasser und faulen.',
    sicher: 'Der Rand ist offen: vom Dachrand einen Meter weg bleiben, dort nur von der Leiter aus arbeiten.',
    werkzeug: ['Cuttermesser', LEITER, 'Eimer'],
    material: [
      `${Math.ceil(c.m2 * 1.1)} m² Schutzvlies 300 g`,
      `${Math.ceil(c.m2)} m² Dränplatten 25 mm`,
      `${Math.ceil(c.m2 * 1.1)} m² Filtervlies`,
    ],
  });
  T.gruenSubstrat = c => ({
    titel: 'Substrat und Kiesstreifen aufbringen',
    was: `Zieht das Substrat in Eimern hoch und verteilt es 6 cm dick, zusammen ${m3(c.m2 * 0.06)}. Ringsum bleibt ein Streifen von 25 cm für Kies: er schützt vor Feuer und hält den Ablauf frei.`,
    achten: `Nass wiegt das fertige Dach rund ${c.kgm2} kg je m², hier also ${kg(c.m2 * c.kgm2)}. Dafür sind die Sparren höher als sonst.`,
    fehler: 'Alles auf einen Haufen schütten. Das drückt die Sparren an einer Stelle durch, verteilt gleich.',
    sicher: 'Eimer nur halb voll machen und mit einem Seil hochziehen, nicht über die Leiter tragen.',
    werkzeug: ['Eimer und Seil', 'Rechen', 'Schaufel', LEITER],
    material: [
      `${m3(c.m2 * 0.06)} Dachgarten-Substrat`,
      `${Math.ceil((c.rand * 0.25 * 0.06 * 1700) / 25)} Sack Kies 16/32 (25 kg)`,
    ],
  });
  T.gruenSedum = c => ({
    titel: 'Sedum auslegen und angießen',
    was: `Roll die Sedummatten dicht an dicht aus, ${de(c.m2, 1)} m². Tritt sie leicht an und gieß sie durchdringend, die ersten vier Wochen bei Trockenheit jeden zweiten Tag.`,
    achten: 'Heb nach zwei Wochen eine Ecke an: hält sie fest, sind die Wurzeln im Substrat.',
    fehler: 'Matten im Hochsommer legen und aufgerollt liegen lassen. Sie erhitzen sich und sterben in einem Tag.',
    sicher: '',
    werkzeug: ['Gießkanne', 'Cuttermesser', LEITER],
    material: [`${Math.ceil(c.m2)} m² Sedummatten`],
  });
  // c: { n, b, l, kg, seiten }
  T.glasdach = c => ({
    titel: `${Zahl(c.n)} Dachscheiben auflegen`,
    was: `Kleb Dichtband auf alle Sparren und schraub unten je zwei Glashalter an. Hebt jede Scheibe (${cm(c.b)} × ${m(c.l)}, ${kg(c.kg)}) von der Traufe her auf, sie liegt an beiden Seiten mindestens 1 cm auf. Danach kommen die Deckleisten mit Dichtband darüber.`,
    achten: 'Zwischen Scheibe und Schraube bleiben 5 mm Luft, und nirgends berührt Glas auf Holz oder Metall.',
    fehler:
      'Einfaches Glas nehmen. Bricht es, fällt es in Messern herunter; Verbundsicherheitsglas hält an der Folie zusammen.',
    sicher:
      'Über Kopf nur Verbundsicherheitsglas (VSG) mit mindestens 0,76 mm Folie. Vorher einen Zimmermann oder Statiker fragen. Schnittfeste Handschuhe, niemand steht darunter.',
    werkzeug: ['Saugheber', AS, LEITER, BAND],
    material: [
      `${c.n} Scheiben VSG 8 mm, ${cm(c.b)} × ${m(c.l)}`,
      `${Math.ceil(c.n * c.l * 2)} m EPDM-Dichtband`,
      `${c.n * 2} Glashalter`,
      `${Math.ceil(c.n * c.l)} m Deckleiste`,
    ],
  });
  // where the roof meets the house. c: { l, kehle }
  T.wandanschluss = c => ({
    titel: c.kehle ? 'Kehlrinne auf dem Hausdach einbauen' : 'Wandanschluss abdichten',
    was: c.kehle
      ? `Der Anbau ist höher als die Traufe des Hauses. Schneid deren Überstand dort zurück und leg entlang der Wand eine Kehlrinne aus Zink, ${m(c.l)} lang: 30 cm auf das Dach hinauf und an der Rückwand hoch. Sie führt das Wasser an beiden Enden vorbei.`
      : `Schieb das Anschlussblech (${m(c.l)}) unter die Wandbretter oder in einen gesägten Schlitz und lass es 12 cm über die Deckung laufen. An der Wand reicht es 14 cm hoch; die obere Kante dichtest du mit einer Klemmleiste.`,
    achten: 'Lass Wasser aus der Gießkanne an der Hauswand herunterlaufen: innen bleibt alles trocken.',
    fehler: c.kehle
      ? 'Die Rinne ohne Gefälle legen. Laub und Schnee stauen sich, und das Wasser sucht sich den Weg ins Haus.'
      : 'Die Fuge nur mit Silikon zuschmieren. Nach zwei Wintern reißt es, das Blech hält dreißig.',
    sicher: 'Wird am Dach des Hauses etwas abgesägt, vorher einen Zimmermann fragen.',
    werkzeug: ['Blechschere', AS, 'Falzzange', LEITER],
    material: [
      `${m(c.l)} Zinkblech${c.kehle ? ', 60 cm Zuschnitt' : ', 28 cm Zuschnitt'}`,
      'Klemmleiste und Dichtband',
    ],
  });
  // ---------------------------------------------------------------- façade ----------------------------------------------------------------
  // c: { farbe (id), name, m2 }
  T.anstrich = c => ({
    titel: c.farbe === 'schwarz' ? 'Fassadenbretter abflämmen' : 'Fassadenbretter vorstreichen',
    was:
      c.farbe === 'schwarz'
        ? `Leg die Bretter (${de(c.m2, 1)} m²) auf die Böcke und führ den Gasbrenner langsam darüber, bis die Oberfläche schwarz ist und feine Risse zeigt wie Krokodilhaut. Abkühlen lassen, mit der Messingbürste abbürsten, dann ölen. Die verkohlte Schicht schützt vor Pilz und Käfer.`
        : `Leg die Bretter (${de(c.m2, 1)} m²) auf die Böcke und streich sie rundum, auch Kanten und Stirnseiten: ${c.name}. Der zweite Anstrich kommt, wenn alles hängt. So siehst du später keine hellen Streifen, wenn das Holz schwindet.`,
    achten:
      c.farbe === 'schwarz'
        ? 'Reib mit einem Lappen darüber: er bleibt fast sauber. Färbt er stark, noch einmal bürsten.'
        : 'Die Stirnseiten sind satt gestrichen: dort zieht das Holz am meisten Wasser.',
    fehler:
      c.farbe === 'schwarz'
        ? 'Neben trockenem Gras flämmen. Such dir Kies oder nassen Boden und einen windstillen Tag.'
        : 'In der prallen Sonne streichen. Die Farbe trocknet, bevor sie einzieht, und blättert im nächsten Sommer.',
    sicher:
      c.farbe === 'schwarz'
        ? 'Wassereimer und Feuerlöscher stehen daneben. Holz eine Stunde lang nachkontrollieren.'
        : '',
    werkzeug:
      c.farbe === 'schwarz'
        ? ['Gasbrenner', 'Messingbürste', 'Pinsel', 'Feuerlöscher']
        : ['Pinsel', 'Farbrolle', 'Rührholz', 'Sägeböcke'],
    material:
      c.farbe === 'schwarz'
        ? [`${de(c.m2 / 12, 1)} Liter Leinöl`, 'Propangas']
        : [`${Math.max(1, Math.ceil((c.m2 * 3) / 9))} Liter Farbe oder Lasur „${c.name}“ für beide Anstriche`],
  });
  // boards of a façade, wall by wall. c: { wand: 'deckel' | 'stulp' | 'block', teil: 'h' | 's' | 'v' | 'g' (gables, wedges), n, l, oeff, neig,
  // keil, hoch, m2, b }
  T.bodenbretter = c => {
    const wz = [AS, SAEGE, WW, ...(c.teil === 'g' ? ['Schmiege', LEITER] : [BAND, 'Abstandsklötzchen 10 mm'])],
      mat = [
        `${c.n} Bretter 2 × 14 cm, bis ${m(c.l)}`,
        `${Math.ceil((c.n * (c.teil === 'g' ? 2 : 3)) / 10) * 10} Edelstahlschrauben 4,5 × 50`,
      ];
    if (c.teil === 'h')
      return S(
        'Rückwand: Bodenbretter anschrauben',
        `Das erste Brett steht genau an der Ecke, die übrigen ${c.n - 1} folgen mit 1 cm Fuge: ${m(c.l)} lang, unten decken sie den Bodenrahmen mit ab. Je Querholz nur eine Schraube in der Brettmitte, dann kann das Holz quellen und schwinden, ohne zu reißen.`,
        'Nach jedem fünften Brett die Wasserwaage anlegen und die Abweichung auf die nächsten Fugen verteilen.',
        'Zwei Schrauben nebeneinander setzen. Das Brett reißt dazwischen auf, sobald es trocknet.',
        '',
        wz,
        mat
      );
    if (c.teil === 's')
      return S(
        'Seitenwände: Bodenbretter anschrauben',
        `Links und rechts zusammen ${c.n} Bretter, wieder von der hinteren Ecke nach vorn.${c.oeff ? ' An der Öffnung sägst du sie passend: kurze Stücke darunter und darüber, seitlich bündig.' : ' Ohne Öffnung geht es glatt durch.'}`,
        'Das letzte Brett geht selten genau auf: miss es oben und unten, dann säg es der Länge nach.',
        'Die Bretter bis auf den Boden führen. Zum Gras bleibt eine Handbreit Luft, sonst zieht das Hirnholz Wasser.',
        '',
        wz,
        mat
      );
    if (c.teil === 'v')
      return S(
        'Vorderwand: Bodenbretter anschrauben',
        `Zuerst die ganzen Bretter links und rechts der Tür, dann die kurzen darüber${c.oeff ? ' und um das Fenster' : ''}: zusammen ${c.n}. Sie enden bündig mit der Öffnung, damit die Zarge später glatt anliegt.`,
        'Tritt ein paar Schritte zurück: die Fugen sind links und rechts der Tür gleich verteilt.',
        'Bretter in die Öffnung ragen lassen. Dann passt die Zarge nicht hinein, und du sägst im Stehen nach.',
        '',
        wz,
        mat
      );
    return S(
      c.keil ? 'Keile unter dem Pultdach schließen' : 'Giebel verschalen',
      c.keil
        ? `Über den Seitenwänden bleibt bis zum Dach ein Keil offen, am höchsten Punkt ${cm(c.hoch)}. Schraub kurze Klötze als Nagelgrund zwischen Rähm und Sparren und schließ ihn mit ${c.n} Brettern, oben schräg mit ${grad(c.neig)}.`
        : `Oben laufen die Bretter mit ${grad(c.neig)} an der Dachschräge aus. Stell die Schmiege am Sparren ein und säg immer zwei gleiche Stücke, eins je Giebelhälfte; ${c.n} Bretter schließen beide Dreiecke.`,
      'Zwischen Brett und Dachschalung bleibt 1 cm Luft: so zieht Feuchte hinaus.',
      'Jede Schräge einzeln anhalten und abzeichnen. Einmal die Schmiege einstellen spart eine Stunde.',
      'Zu zweit arbeiten: einer hält, einer schraubt, beide auf festen Leitern.',
      wz,
      mat
    );
  };
  // c: { n (joints), lfm }
  T.deckleisten = c =>
    S(
      'Deckleisten über alle Fugen setzen',
      `Über jede Fuge kommt eine Leiste 4,5 × 1,4 cm, zusammen ${Math.round(c.lfm)} m. Die Schraube sitzt genau in der Mitte der Leiste und geht durch die Fuge ins Querholz, nie durch die Bretter darunter.`,
      'Jede Leiste deckt links und rechts gleich viel, rund 1,5 cm. Bei Regen läuft das Wasser außen daran herunter.',
      'Leiste und Bretter zusammenschrauben. Dann hält sie das Holz fest, und im Winter klaffen Risse.',
      '',
      [AS, 'Japansäge', WW, LEITER],
      [
        `${Math.round(c.lfm * 1.05)} m Deckleiste 4,5 × 1,4 cm`,
        `${Math.ceil((c.lfm * 1.5) / 10) * 10} Edelstahlschrauben 4 × 45`,
      ]
    );
  T.stulp = c => {
    const wz = [AS, SAEGE, WW, ...(c.teil === 'g' ? ['Schmiege', LEITER] : ['Lehre aus Restholz'])],
      mat = [
        `${de(c.m2, 1)} m² Stülpschalung, sichtbar ${cm(c.b)} je Brett`,
        `${Math.ceil((c.m2 * 12) / 50) * 50} Edelstahlschrauben 4,5 × 50`,
      ];
    if (c.teil === 'h')
      return S(
        'Rückwand: Stülpschalung von unten nach oben',
        `Unter das erste Brett kommt eine dünne Leiste, damit es schräg steht wie alle folgenden. Dann ${c.n} Reihen aufwärts, jedes Brett greift 2 cm über das untere. Eine Schraube je Pfosten, knapp oberhalb der Überdeckung: so bleibt das untere Brett beweglich.`,
        'Säg dir ein Klötzchen als Lehre, dann ist jede Reihe gleich hoch. Alle vier Reihen die Wasserwaage anlegen.',
        'Durch beide Bretter schrauben. Das Holz kann nicht mehr arbeiten und spaltet sich.',
        '',
        wz,
        mat
      );
    if (c.teil === 's')
      return S(
        'Seitenwände: Stülpschalung anschrauben',
        `Übertrag die Höhe jeder Reihe mit der Wasserwaage um die Ecke, dann laufen die Schatten rings um das Haus durch. Je Seite ${zahl(c.n)} Reihen${c.oeff ? ', an der Öffnung in zwei kurzen Stücken' : ''}.`,
        'Von der Ecke aus gesehen treffen sich die Unterkanten beider Wände auf den Millimeter.',
        'Auf beiden Seiten nach eigenem Maß anfangen. An der vorderen Ecke passt dann keine Reihe mehr zur anderen.',
        '',
        wz,
        mat
      );
    if (c.teil === 'v')
      return S(
        'Vorderwand: Stülpschalung anschrauben',
        `Vorn teilt die Tür die Reihen in zwei Stücke. Säg sie paarweise, damit links und rechts dieselbe Höhe entsteht, und führ erst über dem Sturz wieder ganze Bretter durch: ${c.n} Reihen.`,
        'Die Stirnseiten enden bündig mit der Öffnung, später deckt das Türfutter sie ab.',
        'Stöße genau über der Türecke. Dort arbeitet das Holz am meisten, setz sie einen Pfosten weiter.',
        '',
        wz,
        mat
      );
    return S(
      c.keil ? 'Keile unter dem Pultdach schließen' : 'Giebel verschalen',
      c.keil
        ? `Zwischen Seitenwand und Dach bleibt ein Keil, am höchsten Punkt ${cm(c.hoch)}. Die Reihen laufen einfach weiter und werden nach ${c.rueck ? 'vorn' : 'hinten'} kürzer; schneid ihr Ende mit ${grad(c.neig)} an.`
        : `Die Reihen laufen weiter, nur werden sie nach oben kürzer. Beide Enden schneidest du mit ${grad(c.neig)} an die Dachschräge; ${zahl(c.n)} Reihen je Giebel.`,
      'Halt jedes Brett vor dem Schrauben an: oben bleibt 1 cm Luft zur Dachschalung.',
      'Die Bretter am Boden alle vorsägen. Miss jede Reihe neu, das Dach ist nie auf den Millimeter gleich.',
      'Zu zweit arbeiten: einer hält, einer schraubt, beide auf festen Leitern.',
      wz,
      mat
    );
  };
  // block planks go round the house course by course. c: { n, m2, b }
  T.blockErste = c =>
    S(
      'Blockbohlen: die erste Runde',
      `Setz die unterste Bohle ringsum, die Feder nach oben. An den Ecken greifen die Bohlen mit ihren Ausschnitten überkreuz ineinander und stehen 7 cm über. Klopf sie nur mit Schlagholz und Gummihammer nieder.`,
      'Die erste Runde liegt an allen vier Ecken auf einer Höhe: jeder Fehler hier wandert bis unters Dach.',
      'Die Nut nach oben drehen. Dann steht der Regen darin wie in einer Rinne.',
      '',
      ['Gummihammer', 'Schlagholz', WW, BAND],
      [`${de(c.m2, 1)} m² Blockbohlen, ${cm(c.b)} hoch`]
    );
  T.blockRest = c =>
    S(
      `Blockbohlen: Runde 2 bis ${c.n}`,
      `Immer eine ganze Runde fertig setzen, dann die nächste. Schraub die Bohlen nicht starr an die Pfosten, sondern in Langlöchern: eine Blockwand setzt sich im ersten Jahr um ein bis zwei Zentimeter.`,
      'Schau an den Ecken entlang: die Köpfe stehen senkrecht übereinander, und keine Fuge lässt Licht durch.',
      'Fenster und Tür oben satt einbauen. Lass dort 2 cm Luft und füll sie mit Hanf, sonst hängt die Wand auf der Zarge.',
      '',
      ['Gummihammer', 'Schlagholz', AS, WW, LEITER],
      ['Schrauben 6 × 80 mit Scheiben', 'Stopfhanf']
    );
  T.blockGiebel = c =>
    S(
      c.keil ? 'Keile unter dem Pultdach schließen' : 'Giebel aufsetzen',
      c.keil
        ? `Die letzten Bohlen laufen schräg aus: schneid sie mit ${grad(c.neig)} zu und schließ damit die beiden Keile zwischen Seitenwand und Dach.`
        : `Über dem Rähm werden die Bohlen kürzer. Schneid beide Enden mit ${grad(c.neig)} zu und setz sie Reihe um Reihe bis unter den First, an beiden Giebeln.`,
      'Oben bleiben 2 cm Luft zum Dach, denn der Giebel setzt sich, die Sparren nicht.',
      'Die Feder der letzten Bohle stehen lassen. Säg sie ab, sonst drückt sie gegen die Schalung.',
      'Von zwei Leitern aus, die schweren Stücke von unten anreichen lassen.',
      [SAEGE, 'Schmiege', AS, LEITER],
      [`${de(c.m2, 1)} m² Blockbohlen`]
    );
  // c: { n (corners), h }
  T.eckbretter = c =>
    S(
      `${Zahl(c.n)} Ecken mit Brettern schließen`,
      `An jede Ecke kommen zwei Bretter von 9 cm übereck, bis ${m(c.h)} lang. Schraub zuerst das eine bündig an die Kante, das zweite stößt stumpf dagegen und deckt dessen Kante.`,
      'Die Kante läuft von unten bis oben schnurgerade, die Hirnholz-Enden der Schalung sind verschwunden.',
      'Die Ecke auf Gehrung schneiden. Draußen öffnet sich die Fuge nach dem ersten Sommer.',
      '',
      [AS, SAEGE, WW, LEITER],
      [`${c.n * 2} Bretter 2 × 9 cm, bis ${m(c.h)}`, `${c.n * 12} Edelstahlschrauben 4,5 × 50`]
    );
  // the glass houses. c: { n (rows), m2 }
  T.bruestung = c =>
    S(
      'Brüstung verschalen',
      `Unter den Scheiben schützt eine Brüstung von 50 cm vor Spritzwasser und Fußtritten. ${Zahl(c.n)} Reihen Bretter ringsum, von unten nach oben, jedes überdeckt das untere um 2 cm.`,
      'Die Oberkante ist rundum bündig mit dem Riegel: darauf stehen gleich die Scheiben.',
      'Die Bretter innen anbringen. Außen läuft der Regen ab, innen läuft er hinein.',
      '',
      [AS, SAEGE, WW, BAND],
      [`${de(c.m2, 1)} m² Bretter 20 mm`, `${Math.ceil((c.m2 * 12) / 50) * 50} Edelstahlschrauben 4,5 × 50`]
    );
  // c: { wo: 'hs' | 'v' | 'g', n, b, h, kg, m2, an }
  T.scheiben = c => {
    const wz = ['Saugheber', AS, 'Klötzchen 3 mm', 'Kartuschenpresse', ...(c.wo === 'g' ? [LEITER] : [])],
      mat = [`${c.n} Scheiben ESG 4 mm (${de(c.m2, 1)} m²)`, `${Math.ceil(c.umfang)} m Glasleiste und Dichtband`];
    if (c.wo === 'hs')
      return S(
        c.an ? 'Seitenwände verglasen' : 'Rück- und Seitenwände verglasen',
        `${Zahl(c.n)} Scheiben, bis ${cm(c.b)} × ${cm(c.h)}. Kleb innen umlaufend Dichtband in den Falz, stell die Scheibe unten auf zwei Klötzchen und drück sie an. Glasleisten halten sie von außen, geschraubt, nicht genagelt.`,
        'Ringsum bleiben 3 mm Luft zum Holz, an keiner Stelle klemmt die Scheibe.',
        'Scheiben bestellen, bevor der Rahmen steht. Miss jedes Feld an drei Stellen und zieh vom kleinsten Maß 6 mm ab.',
        'Glas trägt man zu zweit, senkrecht und mit schnittfesten Handschuhen. Nie flach.',
        wz,
        mat
      );
    if (c.wo === 'v')
      return S(
        'Vorderwand verglasen',
        `Vorn sind es ${stk(c.n, 'eine Scheibe', 'Scheiben')} neben und über der Tür. Setz sie genauso, aber fang oben über dem Türsturz an, dann fällt dir nichts auf fertiges Glas.`,
        'Wisch die Fugen glatt und schau schräg gegen das Licht: das Dichtband liegt ohne Lücke an.',
        'Die Schrauben der Glasleisten ohne Vorbohren setzen. Rutscht der Bohrer ab, ist die Scheibe hin.',
        'Neben der Tür stößt leicht jemand an: dort muss es Sicherheitsglas (ESG) sein.',
        wz,
        mat
      );
    return S(
      'Giebelfelder verglasen',
      `Oben bleiben ${stk(c.n, 'ein schräges Feld', 'schräge Felder')} unter dem Dach. Nimm für jedes eine Schablone aus Pappe und bring sie dem Glaser: gehärtetes Glas lässt sich nicht nachschneiden.`,
      'Die Pappe passt ringsum mit 3 mm Luft in das Feld. Erst dann bestellen.',
      'Beide Giebel für gleich halten. Beschrifte jede Schablone mit Seite, oben und außen.',
      'Von zwei Leitern aus einsetzen; unten steht niemand.',
      wz,
      mat
    );
  };
  // ---------------------------------------------------------------- windows and the door ----------------------------------------------------------------
  // c: { b, h, wo („in der Vorderwand“), fix, kg, erstes, n, block, innen }
  T.fenster = c =>
    c.erstes
      ? S(
          `Fenster ${Math.round(c.b * 100)} × ${Math.round(c.h * 100)} cm einsetzen`,
          `Stell den Rahmen ${c.wo} auf zwei Klötzchen in die Öffnung, richte ihn mit Keilen aus und schraub ihn seitlich in die Pfosten. In die Fuge kommt Stopfhanf. Außen decken drei Faschen den Spalt, das Fensterbrett unten hat Gefälle nach außen${c.innen ? ', innen folgt das schmale Brett' : ''}.`,
          c.fix
            ? 'Das Wasser aus der Gießkanne läuft über das Fensterbrett ab, nichts bleibt in der Ecke stehen.'
            : 'Öffne den Flügel halb und lass los: bleibt er stehen, sitzt der Rahmen im Lot. Fällt er zu, noch einmal keilen.',
          'Oben fest verkeilen. Der Sturz senkt sich unter Schnee ein wenig, dann klemmt das Fenster: oben 5 mm Luft lassen.',
          c.kg > 25 ? 'Zu zweit einsetzen, einer von innen, einer von außen.' : '',
          [WW, 'Keile', AS, 'Stechbeitel', 'Kartuschenpresse'],
          [
            `1 Fenster ${Math.round(c.b * 100)} × ${Math.round(c.h * 100)} cm`,
            '4 Rahmenschrauben 7,5 × 120',
            'Stopfhanf',
            `${de(2 * c.h + 2 * c.b + 0.5, 1)} m Faschen und Fensterbrett`,
          ]
        )
      : S(
          c.n === 1 ? 'Das zweite Fenster einsetzen' : `${Zahl(c.n)} weitere Fenster einsetzen`,
          `${c.n === 1 ? `Jetzt das Fenster ${c.wo}, ${Math.round(c.b * 100)} × ${Math.round(c.h * 100)} cm` : `Eins nach dem anderen, ${c.wo}`}: Klötzchen, Keile, Schrauben, Hanf, dann Faschen und Fensterbrett. Beim zweiten Mal sitzt jeder Griff.`,
          'Peil von außen über die Oberkanten: alle Fenster und die Tür liegen auf einer Linie.',
          'Die Faschen gleich mit befestigen und die Fuge vergessen. Ohne Hanf pfeift im Winter der Wind durch.',
          '',
          [WW, 'Keile', AS, 'Stechbeitel'],
          [
            `${stk(c.n, 'ein Fenster', 'Fenster')}`,
            `${c.n * 4} Rahmenschrauben 7,5 × 120`,
            'Faschen, Fensterbretter, Stopfhanf',
          ]
        );
  // c: { b, h, dbl, wo, nr }
  T.zarge = c =>
    S(
      c.nr ? `Zarge der ${c.nr + 1}. Tür einbauen` : 'Türzarge einbauen',
      `Leg zuerst die Schwelle ein, sie schließt die Lücke in den Dielen. Dann das Türfutter links, rechts und oben: im Licht ${Math.round(c.b * 100)} × ${Math.round(c.h * 100)} cm, mit Keilen ins Lot gebracht und durch die Keile in die Pfosten geschraubt.`,
      `Miss in der Öffnung oben, in der Mitte und unten: dreimal ${Math.round(c.b * 100)} cm. Auch über Kreuz ist es gleich.`,
      'Die Zarge nach dem Pfosten ausrichten statt nach der Wasserwaage. Der Pfosten darf schief sein, die Zarge nicht.',
      '',
      [WW, 'Keile', AS, WINKEL, BAND],
      [`${de(2 * c.h + c.b, 1)} m Futterbrett 2,4 × 11 cm`, 'Hartholzschwelle', '8 Schrauben 6 × 100']
    );
  // c: { b, h, dbl, glas, kg, durch }
  T.tuer = c =>
    S(
      c.dbl ? 'Doppeltür einhängen' : 'Tür einhängen',
      `Leg unter ${c.dbl ? 'jeden Flügel' : 'das Türblatt'} (${Math.round(c.lw * 100)} × ${Math.round(c.h * 100)} cm, ${kg(c.kg)}) zwei Keile, schraub die Bänder erst an ${c.dbl ? 'den Flügel' : 'das Blatt'}, dann mit je einer Schraube an die Zarge. ${c.durch ? 'Sie schlägt in den Anbau auf.' : 'Sie geht nach außen auf, so bleibt innen Platz.'} Prüfen, erst danach alle Schrauben.`,
      c.dbl
        ? 'In der Mitte bleibt von oben bis unten ein gleichmäßiger Spalt von 4 mm, beide Flügel liegen in einer Ebene.'
        : 'Ringsum 3 mm Luft, unten 8 mm. Die Tür bleibt in jeder Stellung stehen, sie fällt weder auf noch zu.',
      'Das Schließblech nach Augenmaß setzen. Streich die Falle mit Kreide ein und schließ einmal: der Abdruck zeigt die Stelle.',
      c.glas ? 'Glastür nur zu zweit bewegen, Handschuhe an.' : '',
      [AS, 'Keile', 'Stechbeitel', WW],
      [
        `${c.dbl ? '2 Flügel' : '1 Türblatt'}${c.glas ? ' mit Sicherheitsglas' : ''}`,
        `${c.dbl ? 4 : 2} Bänder`,
        'Schloss, Drücker, Schließblech',
      ]
    );
  // c: { h, b, n }
  T.stufe = c =>
    S(
      c.n > 1 ? 'Trittstufen vor die Türen legen' : 'Trittstufe vor die Tür legen',
      `Der Boden liegt 25 cm über dem Gras, das ist für einen Schritt zu hoch. Die Stufe (${m(c.b)} breit, ${cm(c.h)} hoch) steht auf zwei Gehwegplatten im Splitt und teilt die Höhe in zwei gleiche Schritte.`,
      'Tritt auf die vordere Kante: nichts wippt. Sie hat 5 mm Gefälle vom Haus weg.',
      'Die Stufe ans Haus schrauben. Friert der Boden darunter, drückt sie die Schwelle hoch: 1 cm Fuge lassen.',
      '',
      ['Spaten', WW, 'Gummihammer', AS],
      [`${c.n * 2} Gehwegplatten 30 × 30 cm`, `${de(c.b * c.n, 1)} m Bohle 30 × 4 cm`]
    );
  // ---------------------------------------------------------------- porch ----------------------------------------------------------------
  // c: { n, b, l, ver, balken, pfosten }
  T.verandaDielen = c =>
    S(
      `Terrassendielen der Veranda verlegen`,
      `${Zahl(c.n)} Dielen, ${m(c.l)} lang, vom Haus nach vorn. Zwischen ihnen bleiben 5 mm Fuge, damit der Regen abläuft und das Holz quellen kann; an den Pfosten sägst du sie aus. Zwei Edelstahlschrauben je Balken, vorgebohrt.`,
      'Leg beim Schrauben Abstandhalter ein, dann ist jede Fuge gleich. Am Haus bleibt 1 cm frei.',
      'Verzinkte Schrauben in Lärche nehmen: die Gerbsäure macht schwarze Läufer. Edelstahl bleibt hell.',
      '',
      [AS, 'Bohrer mit Senker', SAEGE, 'Abstandhalter 5 mm'],
      [
        `${de(c.l * c.ver, 1)} m² Lärchendielen 27 mm`,
        `${Math.ceil((c.n * c.balken * 2) / 50) * 50} Edelstahlschrauben 5 × 60`,
      ]
    );
  // c: { staebe, l, h }
  T.gelaender = c =>
    S(
      'Geländer links und rechts bauen',
      `Je Seite zwei Holme 4 × 7 cm vom Haus zum Pfosten, der obere ${cm(c.h)} über den Dielen. Unter den unteren Holm kommen ${zahl(Math.round(c.staebe / 2))} Stäbe mit gleichem Abstand: säg sie in einem Rutsch auf Maß und schraub sie von oben fest.`,
      'Zwischen zwei Stäben passt keine Kinderfaust breit mehr als 11 cm durch: miss mit einem Klötzchen nach.',
      'Den Abstand vom ersten Stab aus messen und am Ende ein schmales Restfeld haben. Teil vorher die ganze Länge.',
      'Rüttle kräftig am Holm, bevor sich der Erste anlehnt.',
      [AS, SAEGE, BAND, WW],
      [`4 × Holm 4 × 7 cm, ${m(c.l)}`, `${c.staebe} Stäbe 2,4 × 4 cm`, `${c.staebe * 2} Schrauben 4,5 × 60`]
    );
  T.verandaStufe = c =>
    S(
      'Stufe vor die Veranda setzen',
      `Mittig vor den Dielen liegt eine Stufe, ${m(c.b)} breit und ${cm(c.h)} hoch, auf Gehwegplatten im Splitt. So sind es zwei gleiche Schritte hinauf.`,
      'Beide Schritte sind gleich hoch, auf 5 mm genau: über ungleiche Stufen stolpert jeder.',
      'Die Stufe direkt ins Gras legen. Nach einem Winter steht sie schief und ist faul.',
      '',
      ['Spaten', WW, 'Gummihammer', AS],
      ['4 Gehwegplatten 30 × 30 cm', `${de(c.b * 2, 1)} m Bohle`]
    );
  // ---------------------------------------------------------------- gutter ----------------------------------------------------------------
  // c: { n, l, gef }
  T.rinne = c =>
    S(
      c.n > 1 ? 'Beide Dachrinnen anhängen' : 'Dachrinne anhängen',
      `Schraub den ersten Rinnenhalter am hohen Ende an, den letzten am Fallrohr ${cm(Math.max(0.01, c.l * 0.003))} tiefer. Spann eine Schnur dazwischen, setz alle 60 cm einen Halter und häng die Rinne ein${c.n > 1 ? `, ${m(c.l)} je Traufe` : `, ${m(c.l)} lang`}.`,
      'Gieß einen Eimer Wasser hinein: es läuft in einem Zug zum Ablauf, keine Pfütze bleibt stehen.',
      'Die Rinne genau waagerecht hängen. Dann steht das Wasser, im Winter wird Eis daraus und drückt sie ab.',
      'Zu zweit von zwei Leitern aus, eine lange Rinne knickt sonst in der Mitte.',
      [LEITER, AS, 'Schnur', 'Blechsäge'],
      [`${m(c.l * c.n)} Dachrinne halbrund`, `${Math.ceil(c.l / 0.6 + 1) * c.n} Rinnenhalter`, `${c.n * 2} Endstücke`]
    );
  // c: { l }
  T.fallrohr = c =>
    S(
      'Fallrohr und Regentonne anschließen',
      `Steck den Ablauf in die Rinne und das Fallrohr (${m(c.l)}) darunter, zwei Schellen halten es. Die Tonne steht auf einer Gehwegplatte im Kies: voll wiegt sie über 200 kg. Ein Überlauf führt vom Haus weg.`,
      'Die Tonne kippelt nicht, und das Rohr endet eine Handbreit über dem Rand, damit der Deckel aufgeht.',
      'Den Überlauf vergessen. Nach einem Gewitter läuft das Wasser genau an dein Fundament.',
      'Deckel immer schließen, wenn Kinder im Garten sind.',
      [AS, 'Blechsäge', WW, 'Spaten'],
      [`${m(c.l)} Fallrohr mit Bogen und zwei Schellen`, '1 Regentonne 200 l mit Deckel', '1 Gehwegplatte 50 × 50 cm']
    );
  // ---------------------------------------------------------------- inside ----------------------------------------------------------------
  // c: { regal, garderobe, wand („an der linken Wand“), l }
  T.einbauLaube = c =>
    S(
      c.regal ? 'Wandregal und Garderobe anschrauben' : 'Garderobe anschrauben',
      c.regal
        ? `Zwei Bretter von ${m(c.l)} kommen ${c.wand} auf Konsolen${c.garderobe ? ', neben die Tür eine Hakenleiste' : ''}. Such mit einem Magneten die Schrauben der Riegel: dort sitzt Holz dahinter, das trägt.`
        : 'Neben die Tür kommt eine Hakenleiste, 1,60 m über dem Boden. Schraub sie in den Pfosten, nicht nur in die Bretter.',
      'Häng dich mit einer Hand daran: nichts gibt nach.',
      'Nur in die Schalung schrauben. Die ist 2 cm dick, volle Blumentöpfe reißen sie heraus.',
      '',
      [AS, WW, 'Magnet', BAND],
      [
        ...(c.regal ? [`2 Bretter 2,5 × 22 cm, ${m(c.l)}`, '4 Konsolen'] : []),
        ...(c.garderobe ? ['Hakenleiste 70 cm'] : []),
        'Schrauben 5 × 60',
      ]
    );
  T.einbauSchuppen = c =>
    S(
      'Regal an die Rückwand bauen',
      `Drei Wangen, dazwischen drei Böden über die ganze Breite von ${m(c.l)}. Stell die Wangen auf, schraub sie an die Pfosten der Rückwand und leg die Böden von unten nach oben auf, 50 cm, 1,05 m und 1,60 m hoch.`,
      'Unten passt ein Eimer hinein, in der Mitte liegt alles auf Griffhöhe: probier es aus, bevor du festschraubst.',
      'Das Regal frei stehen lassen. Beladen kippt es nach vorn, sobald du etwas Schweres herausziehst.',
      '',
      [AS, SAEGE, WW, BAND],
      [`${de(c.l * 3, 1)} m Regalbrett 2,5 × ${Math.round(c.t * 100)} cm`, '3 Wangen, 1,75 m', '24 Schrauben 5 × 60']
    );
  // c: { dinge: [names], art }
  T.einraeumen = c =>
    S(
      c.art === 'schuppen' ? 'Geräte einräumen' : c.art === 'orangerie' ? 'Kübelpflanzen hineinstellen' : 'Einrichten',
      c.art === 'schuppen'
        ? `Jetzt zieht ein, wofür du gebaut hast: ${c.liste}. Was du jede Woche brauchst, hängt neben der Tür, Schweres steht unten.`
        : c.art === 'orangerie'
          ? `Herein mit ${c.liste}. Die Zitrus stehen am hellsten Platz, zwischen den Kübeln bleibt überall eine Handbreit für die Luft.`
          : `Feg einmal durch, dann trag alles hinein: ${c.liste}. Das Größte zuerst, solange noch Platz zum Drehen ist.`,
      c.art === 'orangerie'
        ? 'Kein Blatt berührt die Scheiben: dort gefriert es zuerst.'
        : 'Tür und Fenster gehen ganz auf, nichts steht im Weg.',
      c.art === 'orangerie'
        ? 'Die Pflanzen von einem Tag auf den anderen umstellen. Mitte Mai und im Oktober je eine Woche halbschattig zur Gewöhnung.'
        : 'Alles an die Außenwände drücken. Zwei Finger Luft dahinter, sonst schimmelt es im Winter.',
      '',
      ['Besen', ...(c.art === 'orangerie' ? ['Sackkarre'] : [])],
      c.dinge
    );
  T.beete = c =>
    S(
      'Zwei Beete einfassen und füllen',
      `Links und rechts laufen Bretter, 23 cm hoch, dazwischen bleibt ein Weg von ${cm(c.weg)}. Füll unten Kompost ein, oben gute Gartenerde: ${m3(c.m3)}, das sind ${c.karren} Schubkarren.`,
      'Die Erde endet drei Finger unter der Brettkante, dann schwemmt das Gießwasser nichts auf den Weg.',
      'Erde direkt gegen die Glaswand schütten. Sie drückt und fault das Holz: das Brett gehört dazwischen.',
      '',
      ['Schaufel', 'Schubkarre', AS, SAEGE, 'Rechen'],
      [`${de(c.lfm, 1)} m Beetbrett 2,5 × 23 cm`, `${m3(c.m3)} Kompost und Gartenerde`]
    );
  T.pflanzen = c =>
    S(
      'Bepflanzen',
      `Links kommen ${stk(c.tomaten, 'eine Tomate', 'Tomaten')} im Abstand von gut einem halben Meter, jede mit einem Stab. Rechts wachsen Salat und Erdbeeren davor, sie bekommen dort das meiste Licht von unten.`,
      'Die Tomaten stehen bis zu den ersten Blättern in der Erde: am Stiel bilden sie neue Wurzeln.',
      'Über die Blätter gießen. Nasses Laub unter Glas holt sich die Braunfäule, gieß an den Fuß.',
      '',
      ['Pflanzkelle', 'Gießkanne', 'Schnur'],
      [`${c.tomaten} Tomatenpflanzen mit Stäben`, 'Salat und Erdbeeren', 'Bindebast']
    );
  // the sauna. c: { m2, md (ceiling) … }
  T.saunaDaemmen = c =>
    S(
      'Dämmen und Dampfsperre kleben',
      `Zwischen die Pfosten kommt 5 cm Mineralwolle, darüber an Wänden und Decke Alu-Dampfsperre, die blanke Seite zur Sauna: ${de(c.m2, 1)} m². Überlappe 10 cm und kleb jede Naht mit Alu-Band ab. Dünne Latten darauf halten 2 cm Luft für die Verkleidung frei.`,
      'Schalte innen eine Lampe ein und schau von außen: nirgends schimmert Licht durch eine Naht.',
      'Ein Loch übersehen. Der Dampf zieht hindurch, wird in der Wolle zu Wasser und lässt das Gerüst faulen.',
      'Mineralwolle juckt und staubt: Handschuhe, Brille, Staubmaske.',
      ['Dämmstoffmesser', 'Tacker', 'Cuttermesser', BAND],
      [
        `${Math.ceil(c.m2)} m² Mineralwolle 50 mm`,
        `${Math.ceil(c.m2 * 1.15)} m² Alu-Dampfsperre mit Klebeband`,
        `${Math.ceil(c.m2 * 2)} m Latten 2 × 4 cm (alles nicht gezeichnet)`,
      ]
    );
  T.saunaWand = c =>
    S(
      'Wände mit Profilholz verkleiden',
      `Espe oder Fichte ohne Harz, 15 mm stark, waagerecht von unten nach oben: ${c.n} Reihen ringsum, die Feder zeigt nach oben. Die Klammer sitzt verdeckt in der Nut, denn ein Nagelkopf wird bei 90 °C so heiß, dass er brennt.`,
      'Unten bleiben 2 cm Luft zum Boden: dort trocknet das Holz nach dem Aufguss.',
      'Kiefer oder Lärche nehmen. Bei Hitze tropft Harz heraus, und das klebt und brennt auf der Haut.',
      '',
      ['Tacker', SAEGE, WW, 'Schlagholz'],
      [`${de(c.m2, 1)} m² Profilholz Espe 15 mm`, 'Profilholzklammern']
    );
  T.saunaDecke = c =>
    S(
      'Decke verkleiden',
      `${Zahl(c.n)} Bretter, ${m(c.l)} lang, quer über den Raum. Stützt jedes mit einer Latte von unten ab, während der andere klammert. Dort, wo später das Rohr durchgeht, bleibt ein Feld von 50 × 50 cm frei.`,
      'Die Decke ist überall gleich hoch, auch in den Ecken: sonst fängt sich dort die Hitze.',
      'Das Loch fürs Ofenrohr knapp ausschneiden. Holz braucht Abstand zum Rohr, wie viel, steht auf dem Typenschild.',
      'Arbeiten über Kopf: Schutzbrille auf, öfter abwechseln.',
      ['Tacker', SAEGE, LEITER, 'Stützlatte'],
      [`${de(c.m2, 1)} m² Profilholz Espe 15 mm`]
    );
  T.saunaBank = c =>
    S(
      'Obere und untere Bank bauen',
      `Die obere Bank liegt 95 cm hoch und ist ${cm(c.to)} tief, davor die untere auf halber Höhe als Stufe. Stell zuerst die ${zahl(c.boecke)} Böcke, dann leg die Leisten mit 1 cm Fuge auf und schraub sie von unten fest. Darüber kommen zwei Lehnbretter.`,
      'Setz dich probeweise hin: von der oberen Bank bis zur Decke bleibt gut ein Meter, der Kopf ist frei.',
      'Von oben schrauben. Auf einem heißen Schraubenkopf sitzt keiner zweimal.',
      '',
      [AS, SAEGE, WW, 'Schleifklotz'],
      [
        `${de(c.lfm, 1)} m Bankleiste Espe 9 × 2,8 cm`,
        `${c.boecke} Böcke aus Espe 5 × 10 cm`,
        'Edelstahlschrauben 5 × 60',
      ]
    );
  T.saunaOfen = c =>
    S(
      'Ofenplatz bauen, Ofen aufstellen',
      `Leg die Steinplatte auf den Boden, sie reicht 50 cm vor die Feuertür. An die Wände daneben kommen Hitzeschutzplatten mit 2 cm Luft dahinter. Dann den Ofen (rund ${kg(c.kg)}) zu dritt daraufstellen und mit den Füßen ausrichten.`,
      'Die Wasserwaage auf dem Ofen steht in beide Richtungen in der Mitte, die Feuertür fällt nicht von selbst auf.',
      'Die Abstände schätzen. Auf dem Typenschild steht, wie weit brennbares Holz weg sein muss: das Maß gilt.',
      'Den leeren Ofen kippen und wiegend absetzen, nie allein heben.',
      [WW, 'Sackkarre', AS, BAND],
      ['Bodenplatte aus Stein', '2 Hitzeschutzplatten', 'Holzofen für Saunen']
    );
  T.saunaSteine = () =>
    S(
      'Steine einschichten',
      'Wasch die Saunasteine einmal ab und schichte sie locker in den Korb, die großen nach unten, die kleinen obenauf. Zwischen ihnen muss heiße Luft aufsteigen können.',
      'Schau von oben hinein: überall siehst du Lücken bis zum Blech.',
      'Feldsteine vom Acker nehmen. Sie können in der Hitze platzen, nimm nur geprüfte Saunasteine.',
      '',
      ['Handschuhe', 'Eimer'],
      ['25 kg Saunasteine']
    );
  // c: { l, ueber }
  T.saunaRohr = c =>
    S(
      'Ofenrohr durch das Dach führen',
      `Vom Ofen geht das Rohr senkrecht nach oben, durch Decke und Dach und ${cm(c.ueber)} darüber hinaus, zusammen ${m(c.l)}. Ab der Decke ist es doppelwandig. Auf dem Dach dichtet eine Manschette, oben sitzt die Regenhaube.`,
      'Von unten nach oben steckt jedes Rohr in dem darunter: Kondenswasser läuft innen zurück in den Ofen.',
      'Holz, Dämmung oder Folie ans Rohr lassen. Halt den Abstand vom Typenschild ein und füll ihn mit Steinwolle.',
      'Bevor das erste Feuer brennt, nimmt der Schornsteinfeger die Anlage ab. Ruf ihn vor dem Kauf des Ofens an.',
      ['Stichsäge', 'Blechschere', AS, LEITER],
      [`${m(c.l)} Ofenrohr, ab der Decke doppelwandig`, 'Dachdurchführung mit Manschette', 'Regenhaube']
    );
  T.saunaFertig = () =>
    S(
      'Ofengitter und Lüftung, dann Probeheizen',
      'Ein Gitter aus Leisten hält Beine vom heißen Ofen fern. Frische Luft kommt unten neben dem Ofen herein, verbrauchte zieht gegenüber unter der oberen Bank ab. Heiz zum ersten Mal zwei Stunden leer und mit offener Tür: der Lack brennt sich ein.',
      'Halt ein Streichholz vor das untere Gitter: die Flamme neigt sich nach innen, die Luft zieht.',
      'Die Lüftung zustopfen, um Wärme zu sparen. Dem Feuer und dir geht dann der Sauerstoff aus.',
      'Die Tür geht nach außen auf und hat kein Schloss. Ein Kohlenmonoxid-Melder gehört dazu.',
      [AS, SAEGE, 'Lochsäge'],
      ['Leisten Espe 4 × 4 cm', '2 Lüftungsgitter 24 × 12 cm', 'Kohlenmonoxid-Melder']
    );
  // ---------------------------------------------------------------- done ----------------------------------------------------------------
  // c: { das, farbe, name, haus, dach, glas }
  T.fertig = c =>
    S(
      'Nachziehen, aufräumen, einweihen',
      `Zieh nach ein paar warmen Tagen alle Schrauben nach, denn das Holz ist geschwunden. ${c.farbe ? 'Dann kommt der zweite Anstrich, von oben nach unten.' : 'Lärche darf ohne Anstrich grau werden, das schadet ihr nicht.'} Räum Böcke und Reste weg, sammle jede Schraube aus dem Gras und setzt euch zusammen davor.`,
      c.haus
        ? 'Nach dem ersten kräftigen Regen einmal mit der Taschenlampe unter Dach und Boden schauen: alles trocken.'
        : 'Nach dem ersten Sturm einmal rütteln und schauen: nichts hat sich gelockert.',
      'Es dabei belassen. Einmal im Jahr eine halbe Stunde: Laub aus der Rinne, Schrauben nachziehen, Holz anschauen.',
      '',
      [AS, ...(c.farbe ? ['Pinsel'] : []), 'Magnet für Schrauben', 'Besen'],
      c.farbe ? [`Farbe für den zweiten Anstrich „${c.name}“`] : []
    );
  // parts nobody named: c: { phase, namen }
  T.weiteres = c =>
    S(
      `${c.phase}: ${c.namen.length === 1 ? c.namen[0] : 'weitere Teile'}`,
      `Jetzt ${c.namen.length === 1 ? 'kommt' : 'kommen'} noch: ${und(c.namen)}. Leg alles bereit und setz es von unten nach oben ein.`,
      'Jedes Teil sitzt fest auf dem, was schon steht.',
      'Mit dem obersten Teil anfangen.',
      '',
      [AS, WW, BAND],
      []
    );
  //@@OFFEN@@
  return { T, de, m, cm, grad, zahl, Zahl, stk, Stk, kg, m3, und };
})();
if (typeof window !== 'undefined') window.GBWTEXT = GBWTEXT;
