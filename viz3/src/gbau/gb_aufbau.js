// ===================== feat/garten-aufbau: „Aufbau zeigen“ – a planned building phase by phase, with a cutting list (GBAUFBAU, pure) =====================
// Falko, 3.12.2026: the buildings real „auch was den äußeren und inneren Aufbau angeht“ – and useful for building them: he saws his own
// timber. gbau/gb_bau.js describes a building part by part and writes into every part and every list row the phase it is built in
// (`ph`, set there by K.phase). This module names the phases in the order a carpenter builds, says in one or two plain sentences what is
// done and what to watch, and gives the parts, the list rows and the cost of every phase – and a cutting list: per cross-section the
// lengths and counts, and a simple plan to cut them from bars of 3, 4 and 5 m (first fit decreasing) with the waste.
//   GBAUFBAU.phasen(typ, o)    → [{ n, ph, id, name, kurz, text, teile, liste: { holz, fl }, zeilen, kurzzeilen, m3,
//                                  kosten: { alles, eigen }, bis: { alles, eigen, m3 } }]   (areas, hedges and fences: [])
//   GBAUFBAU.zuschnitt(typ, o) → { gruppen: [{ q, name, stuecke, n, lfm, plan: { staebe, zahl, lfm, rest } }], lfm, kauf, rest, bretter }
//   GBAUFBAU.text(typ, o)      → the cutting list as text; GBAUFBAU.blatt(typ, o) → a sheet to print (phases, cutting list, sketches)
//   GBAUFBAU.zeige(id, n)      → the planned thing with this id built up to its phase n (null: whole again) – drawn by gg/gg_aufbau.js
import { TIERE2 } from './gb_mehr_tierchen.js'; // natur-tierchen
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBLISTE } from './gb_liste.js';
import { GBSAUNA } from './gb_sauna.js'; // planer: a sauna that runs on current
import { GBBLATT } from './gb_blatt.js'; // the sheet it is printed on
export const GBAUFBAU = (() => {
  const de = GBLISTE.de;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const zahl = v => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : de(v, 1));
  const qn = v => de(v, v % 1 ? 1 : 0);
  // the count of the first list row of a category in a phase („9 Punktfundamente“)
  const stueck = (P, kat) => {
    const r = P.liste.fl.find(e => e.kat === kat);
    return r ? Math.round(r.m2) : 0;
  };
  const DIAG = 'Über Kreuz messen: sind beide Diagonalen gleich lang, steht das Rechteck im Winkel.';
  // ---------------------------------------------------------------- the roof's two phases ----------------------------------------------------------------
  const DECK = {
    schindel:
      'Darauf eine Vordeckbahn und die Bitumenschindeln von unten nach oben – jede Reihe verdeckt die Nägel der Reihe darunter.',
    pappe: 'Darauf die Dachpappe in Bahnen von der Traufe aufwärts, mit 10 cm Überdeckung, die Nähte verklebt.',
    blech:
      'Darauf eine Trennlage und die Blechbahnen in Richtung des Gefälles; die Stehfalze werden zugedrückt, das Blech wird nirgends durchbohrt.',
    well: 'Darauf das Wellblech mit Dichtschrauben; seitlich eine Welle, in der Länge mindestens 20 cm überdecken.',
    ziegel:
      'Darauf eine Unterdeckbahn, Konterlatten und Dachlatten – in den Latten hängen die Ziegel (die Latten stehen nicht in der Liste).',
    gruen:
      'Darauf eine wurzelfeste Abdichtung, Schutzvlies, Dränschicht, Substrat und Sedum, rundum ein Kiesstreifen. Nass wiegt das Dach rund 95 kg je m² – deshalb die höheren Sparren.',
  };
  function dachstuhl(o, auf) {
    const glas = o.deck === 'glas',
      ab = glas ? 62 : 68;
    if (o.dach === 'sattel')
      return glas
        ? `Die gestrichenen Sparren tragen später die Scheiben (Abstand höchstens ${ab} cm): Giebelpfosten stellen, die Firstpfette darauflegen, die Sparren paarweise anschließen; unter jeder Dachseite hält eine Pfette in Feldmitte.`
        : `${auf === 'Rähm' ? 'An beiden Giebeln einen Giebelpfosten stellen – er gibt die Firsthöhe vor. Dann die' : 'Die'} Sparren paarweise aufrichten, am First verbinden und auf ${auf === 'Rähm' ? 'dem Rähm' : 'den Pfetten'} verankern (Abstand höchstens ${ab} cm).`;
    return (
      `Die Sparren liegen ${auf === 'Rähm' ? 'vom niedrigen Rähm hinten auf das hohe' : 'von der niedrigen Pfette hinten auf die hohe'} vorn (Abstand höchstens ${ab} cm) und stehen an beiden Enden über; auf jedem Auflager verankern.` +
      (o.dach === 'flach' ? ' Auch das flache Dach hat 2° Gefälle nach hinten, damit das Wasser abläuft.' : '') +
      (glas ? ' Sie sind gestrichen und tragen später die Scheiben; eine Pfette in Feldmitte hält sie.' : '')
    );
  }
  const deckung = o =>
    o.deck === 'glas'
      ? 'Die Scheiben von der Traufe aufwärts auf die Sparren legen und mit Deckleisten festklemmen – zu zweit, mit Handschuhen. Ortgang- und Traufbretter schließen die Ränder.'
      : 'Rauspund von der Traufe aufwärts auf die Sparren nageln, Ortgang- und Traufbretter anbringen. ' +
        DECK[o.deck] +
        (o.dach === 'sattel' && o.deck !== 'gruen' ? ' Zum Schluss der First.' : '');
  const RINNE =
    'Die Rinne mit leichtem Gefälle zum Fallrohr an das Traufbrett hängen (2 bis 3 mm je Meter); die Tonne steht auf festem Grund darunter.';
  // ---------------------------------------------------------------- closed houses ----------------------------------------------------------------
  const INNEN = {
    laube: ['Einrichtung', 'Sitzbank, Tisch, Hocker und Wandregal – aus eigenem Holz gebaut oder hineingestellt.'],
    schuppen: [
      'Einrichtung',
      'Das Regal an der Rückwand festschrauben, die Geräte griffbereit an die Wand; die Schubkarre braucht freie Fahrt zur Tür.',
    ],
    sauna: [
      'Innenausbau und Ofen',
      'Wände und Decke dämmen, die Alu-Dampfsperre lückenlos verkleben, darüber die Verkleidung; Bänke aus harzfreiem Holz. Den Ofen auf die Steinplatte stellen, Abstände nach Typenschild, das Rohr doppelwandig über Dach – vor dem ersten Anheizen nimmt der Schornsteinfeger die Feuerstätte ab.',
    ],
    saunastrom: [
      'Innenausbau und Ofen',
      'Wände und Decke dämmen, die Alu-Dampfsperre lückenlos verkleben, darüber die Verkleidung; Bänke aus harzfreiem Holz. Den Elektro-Ofen auf die Steinplatte stellen, Abstände nach Typenschild, das Steuergerät außen neben die Tür – angeschlossen wird er von einer Elektrofachkraft.',
    ],
    gewaechshaus: [
      'Beete',
      'Zwei Beete mit Brettern einfassen und mit guter Erde füllen, dazwischen bleibt der Weg; Tomaten an Stäbe binden.',
    ],
    orangerie: [
      'Kübelpflanzen',
      'Pflanztisch und Bank hineinstellen. Die Kübelpflanzen kommen vor dem ersten Frost herein und Mitte Mai nach den Eisheiligen wieder hinaus.',
    ],
    sitz: ['Tisch und Bänke', 'Tisch und zwei Bänke – aus eigenen Bohlen gebaut oder hingestellt.'],
    holz: [
      'Brennholz',
      'Das Brennholz mit etwas Abstand zur Rückwand stapeln, die Schnittflächen nach vorn – so zieht die Luft durch und es trocknet.',
    ],
  };
  const HAUS = {
    1: (o, P) => [
      'fundament',
      'Fundament',
      'Fundament',
      o.fund === 'beton'
        ? 'Erdreich abtragen, Schotter verdichten, einschalen und die Platte mit einer Baustahlmatte gießen. Erst weiterbauen, wenn der Beton nach einigen Tagen trägt.'
        : o.fund === 'streifen'
          ? `Unter den Außenwänden und der Mitte 30 cm breite Gräben ausheben, 80 cm tief, damit der Frost nicht darunterkommt. Stahl einlegen, betonieren, oben waagerecht abziehen. ${DIAG}` // natur-budget
          : o.fund === 'schraub'
            ? `${stueck(P, 'Fundament')} Schraubfundamente lotrecht eindrehen und die Köpfe auf eine Höhe bringen – vorher klären, dass dort keine Leitung liegt. ${DIAG}`
            : o.fund === 'platten'
              ? `${stueck(P, 'Fundament')} Gehwegplatten in ein verdichtetes Kiesbett legen, alle auf eine Höhe. ${DIAG}`
              : `${stueck(P, 'Fundament')} Punktfundamente auf verdichtetem Schotter setzen und mit Schnur und Wasserwaage auf eine Höhe bringen. ${DIAG}`,
    ],
    2: (o, P) => [
      'boden',
      'Boden',
      'Boden',
      `Lagerhölzer auf ${o.fund === 'beton' ? 'die Platte' : 'die Fundamente'} legen – mit einem Streifen Sperrbahn darunter, damit das Holz keine Feuchte aus dem Stein zieht. Quer darauf die Bodenbalken (höchstens 50 cm Abstand), dann ${P.liste.fl.some(r => r.bez.startsWith('Dielen')) ? 'die Dielen' : 'die Bodenplatten'} bis an die Außenkante: die Wände stehen darauf.` +
        (o.veranda > 0 ? ' Die Bodenbalken laufen bis unter die Veranda durch.' : ''),
    ],
    3: (o, P) => [
      'geruest',
      'Wandgerüst',
      'Gerüst',
      'Jede Wand liegend zusammenbauen – Schwelle, Pfosten, Riegel, Rähm – und aufrichten; neben jeder Öffnung steht ein Pfosten. Ins Lot bringen und mit schrägen Latten aussteifen, bis Schalung und Dach das Gerüst halten.' +
        (o.wand === 'glas' ? ' Pfosten und Riegel vorher hobeln und streichen.' : '') +
        (o.veranda > 0
          ? ` Die ${P.liste.holz.filter(r => r.kat === 'Veranda' && r.bez === 'Pfosten').reduce((s, r) => s + r.n, 0)} Verandapfosten${P.liste.holz.some(r => r.bez === 'Fußpfette') ? ', ihr Rähm und links und rechts je eine Fußpfette vom Haus zum Rähm' : ' und ihr Rähm'} gehören dazu: sie tragen später das Dach.`
          : ''),
    ],
    4: o => ['dachstuhl', 'Dachstuhl', 'Dachstuhl', dachstuhl(o, 'Rähm')],
    5: o => [
      'dach',
      o.deck === 'glas' ? 'Glasdach' : 'Dachschalung und Deckung',
      o.deck === 'glas' ? 'Glasdach' : 'Dach',
      deckung(o),
    ],
    6: (o, P) => {
      const nf = P.liste.fl
          .filter(r => r.kat === 'Türen und Fenster' && r.bez.startsWith('Fenster'))
          .reduce((s, r) => s + r.m2, 0),
        stufe = P.liste.holz.some(r => r.bez === 'Trittstufe') ? ' Davor liegt eine Trittstufe.' : '';
      const wand = {
        deckel:
          'Zuerst die Bodenbretter senkrecht mit Fuge anschrauben, dann die Deckleisten über die Fugen – nur in der Fuge befestigt, damit die Bretter arbeiten können.',
        stulp:
          'Die Stülpschalung waagerecht von unten nach oben: jedes Brett greift etwa 2 cm über das untere, so läuft der Regen ab. Eckbretter schließen die Ecken.',
        block:
          'Die Blockbohlen von unten nach oben einsetzen, die Feder nach oben; an den Ecken greifen sie überkreuz ineinander.',
        glas: 'Die Brüstung verschalen, dann die Scheiben in die Felder setzen und mit Leisten sichern – zu zweit, mit Handschuhen.',
      }[o.wand];
      return [
        'fassade',
        o.wand === 'glas' ? 'Verglasung und Tür' : nf ? 'Fassade, Fenster, Tür' : 'Fassade und Tür',
        o.wand === 'glas' ? 'Glas' : 'Fassade',
        `${wand} ${nf ? (nf > 1 ? 'Die Fenster' : 'Das Fenster') + ' und die Tür' : 'Die Tür'} ins Lot setzen, erst danach die Faschen; die Tür geht nach außen auf.${stufe}`,
      ];
    },
    7: o => [
      'anbau',
      o.veranda > 0 ? (o.regen ? 'Veranda und Regenrinne' : 'Veranda') : 'Regenrinne und Tonne',
      o.veranda > 0 ? 'Veranda' : 'Rinne',
      (o.veranda > 0
        ? 'Die Terrassendielen mit 5 mm Fuge auf die Bodenbalken schrauben, an beiden Seiten das Geländer, vorn eine Stufe.'
        : '') + (o.regen ? (o.veranda > 0 ? ' ' : '') + RINNE : ''),
    ],
    8: o => {
      const I = INNEN[GBSAUNA.ist(o) ? 'saunastrom' : o.innen] || INNEN.laube;
      return ['innen', I[0], 'Innen', I[1]];
    },
  };
  // ---------------------------------------------------------------- open structures ----------------------------------------------------------------
  const OFFEN = {
    1: (o, P) => [
      'fundament',
      'Fundament',
      'Fundament',
      `${stueck(P, 'Fundament')} Punktfundamente mit Pfostenschuh setzen: so stehen die Pfosten über dem Boden und bleiben trocken. Fluchten mit der Schnur prüfen. ${DIAG}`,
    ],
    3: (o, P) => [
      'geruest',
      'Tragwerk',
      'Tragwerk',
      'Die Pfosten in die Pfostenschuhe stellen, ins Lot bringen und abstützen, dann die Pfetten auflegen.' +
        (P.liste.holz.some(r => r.bez === 'Kopfband')
          ? ' Die Kopfbänder zwischen Pfosten und Pfette steifen das Gerüst aus.'
          : ' Mit schrägen Latten aussteifen, bis die Lattenwände dran sind.') +
        (o.dach === 'sattel'
          ? ` Zwei ${o.first === 'giebel' ? 'Fußpfetten' : 'Zangen'} verbinden die beiden Pfostenreihen.`
          : ''),
    ],
    4: o =>
      o.dach === 'pergola'
        ? [
            'dachstuhl',
            'Auflagehölzer',
            'Auflage',
            'Die Auflagehölzer hochkant im Abstand von knapp 50 cm über die Pfetten legen und verschrauben; sie stehen an beiden Seiten über.',
          ]
        : ['dachstuhl', 'Dachstuhl', 'Dachstuhl', dachstuhl(o, 'Pfette')],
    5: o => ['dach', 'Dachschalung und Deckung', 'Dach', deckung(o)],
    6: () => [
      'fassade',
      'Lattenwände',
      'Latten',
      'Die Latten mit Lücke an Rückwand und Seiten schrauben – der Wind soll durch das Holz ziehen. Die Front bleibt offen.',
    ],
    7: (o, P) => {
      const kies = P.liste.fl.some(r => r.bez.startsWith('Kies'));
      return [
        'anbau',
        kies
          ? o.regen
            ? 'Kiesboden und Regenrinne'
            : 'Kiesboden'
          : o.regen
            ? 'Lagerhölzer und Regenrinne'
            : 'Lagerhölzer',
        kies ? 'Boden' : 'Lager',
        (kies
          ? 'Zum Schluss der Boden: Kies 8/16 etwa 5 cm hoch einbauen.'
          : 'Kanthölzer auf den Boden legen: darauf liegt das Brennholz trocken und luftig.') +
          (o.regen ? ' ' + RINNE : ''),
      ];
    },
    8: o => ['innen', (INNEN[o.innen] || INNEN.sitz)[0], 'Innen', (INNEN[o.innen] || INNEN.sitz)[1]],
  };
  // ---------------------------------------------------------------- small things: two or three steps each ----------------------------------------------------------------
  const tonnen = kg => zahl(Math.max(0.5, Math.round(kg / 500) / 2));
  const KLEIN = {
    hochbeet: [
      [
        'Kasten',
        'Vier Eckpfosten, dazwischen die Lärchenbohlen, obenauf ein Brett als Rand zum Sitzen und Abstellen. Innen eine Noppenfolie anheften: sie hält die nasse Erde vom Holz fern.',
      ],
      [
        'Füllung',
        'Zuerst das Wühlmausgitter auf den Boden, dann von grob nach fein füllen: Äste und Häcksel, Kompost, oben Erde. Die Füllung sackt im ersten Jahr – im Frühjahr nachfüllen.',
      ],
      [
        'Bepflanzung',
        'Tomaten an die Enden, dazwischen Salat und Kräuter. Frostempfindliches erst nach den Eisheiligen Mitte Mai.',
      ],
    ],
    kompost: [
      [
        'Pfosten',
        'Die Pfosten lotrecht setzen, je Kammer ein Meter Abstand – direkt auf dem Erdboden, damit Würmer und Bodenleben einwandern.',
      ],
      [
        'Latten',
        'Die Latten mit Lücken anschrauben: der Kompost braucht Luft. Vorn nur halb hoch, damit man gut an den Inhalt kommt.',
      ],
      [
        'Befüllen',
        'Grobes nach unten, dann Grünes und Trockenes im Wechsel. Ist die erste Kammer voll, wird in die nächste umgesetzt.',
      ],
    ],
    feuerstelle: [
      [
        'Kiesbett und Steinring',
        'Die Grasnarbe im Kreis abheben, 5 cm Kies einfüllen und die Feldsteine dicht an dicht in den Ring setzen. Keine nassen Bachkiesel nehmen: sie können in der Hitze platzen.',
      ],
      [
        'Sitzklötze und Holz',
        'Stammabschnitte als Sitzklötze aufstellen, das Brennholz griffbereit, aber außerhalb des Funkenflugs. Wasser oder Sand zum Löschen bereithalten.',
      ],
    ],
    badezuber: [
      [
        'Fass',
        (o, B) =>
          `Das Fass braucht festen, ebenen Grund (verdichteter Schotter oder Platten): gefüllt wiegt es mit den Badenden rund ${tonnen(((B.extra && B.extra.liter) || 1500) + 500)} Tonnen. Ein neues Holzfass muss erst quellen, bis es dicht ist.`,
      ],
      [
        'Ofen, Treppe, Wasser',
        'Den Ofen neben das Fass stellen und mit zwei Rohren anschließen – das warme Wasser steigt von selbst ins Fass. Erst füllen, dann anheizen: ohne Wasser überhitzt der Ofen.',
      ],
    ],
    sitzplatz: [
      ['Kiesbett', 'Die Grasnarbe abheben und 5 cm Kies einfüllen; Randsteine oder ein Stahlband halten ihn zusammen.'],
      [
        'Tisch und Bänke',
        'Tisch und zwei Bänke aus Bohlen, aus eigenem Holz gebaut. Lärche oder Eiche halten draußen auch ohne Anstrich.',
      ],
    ],
    dusche: [
      [
        'Pfosten',
        'Vier Pfosten in Pfostenschuhe oder Einschlaghülsen setzen und ins Lot bringen; der hohe trägt später die Brause.',
      ],
      [
        'Sichtschutz und Rost',
        'Die Latten mit Lücke an zwei Seiten anschrauben. Der Lattenrost am Boden liegt auf zwei Kanthölzern, das Wasser versickert darunter.',
      ],
      [
        'Brause',
        'Brausearm und Wassersack an den hohen Pfosten hängen: im schwarzen Sack wird das Wasser in der Sonne warm.',
      ],
    ],
    holzdeck: [
      [
        'Fundament',
        (o, B, P) =>
          // echt-bauen gelaende: a low deck lies on slabs, a higher one on foundations and bearers
          (o.h || 0.3) >= 0.28
            ? `${stueck(P, 'Garten')} Punktfundamente setzen und auf eine Höhe bringen – am Hang gleichen sie das Gefälle aus. ${DIAG}`
            : `12 cm Schotter verdichten und ${stueck(P, 'Garten')} Betonplatten auf eine Höhe legen, unter jeden Balken alle 1,40 m eine. ${DIAG}`,
      ],
      [
        'Unterkonstruktion',
        o =>
          `${(o.h || 0.3) >= 0.28 ? 'Tragbalken hochkant auf die Fundamentreihen legen, darauf quer die Balken' : 'Die Balken hochkant auf die Platten legen'} (höchstens 50 cm Abstand) und waagerecht ausrichten; ein Streifen Sperrbahn unter jedem Auflager hält das Holz trocken.`,
      ],
      [
        'Dielen',
        'Die Dielen quer zu den Balken mit 5 mm Fuge verschrauben, je Balken zwei Schrauben; ringsum ein Blendbrett.',
      ],
    ],
    wassertank: [
      [
        'Podest',
        (o, B) =>
          `Die Kanthölzer auf festem, ebenem Grund auslegen (Platten oder verdichteter Schotter): voll wiegt der Tank rund ${zahl((B.extra && B.extra.tank) || 1000)} kg.`,
      ],
      [
        'Tank und Hahn',
        'Den Tank aufsetzen und den Zulauf vom Fallrohr anschließen. Der Hahn sitzt so hoch, dass die Gießkanne darunter passt.',
      ],
    ],
    gartenbank: [
      [
        'Seitenteile',
        'Zwei Seitenteile bauen: vorn das Bein, hinten der hohe Pfosten für die Lehne, dazwischen die Zarge für den Sitz, obenauf die Armauflage.',
      ],
      [
        'Sitz und Lehne',
        'Die Latten für Sitz und Lehne mit kleiner Fuge aufschrauben, damit der Regen abläuft; alle Kanten brechen.',
      ],
    ],
    schaukel: [
      [
        'Gestell',
        'Die beiden Böcke am Boden zusammenschrauben, aufrichten und den Balken auflegen. Die Stützen im Boden verankern: eine Schaukel zerrt bei jedem Schwung am Gestell.',
      ],
      [
        'Sitze',
        'Die Schaukelhaken durch den Balken bohren und kontern; die Sitze hängen etwa einen halben Meter über dem Boden.',
      ],
    ],
    sandkasten: [
      [
        'Kasten',
        'Vier Bohlen zum Kasten verschrauben, obenauf ringsum ein Sitzbrett. Kanten runden, Schraubenköpfe versenken.',
      ],
      [
        'Sand',
        'Ein Vlies auf den Boden – es hält Unkraut zurück und lässt den Regen durch –, darauf der gewaschene Spielsand. Über Nacht abdecken.',
      ],
    ],
    rosenbogen: [
      [
        'Bogen',
        'Die beiden Leitern aus Pfosten und Sprossen aufstellen, im Boden verankern und oben mit den Bögen verbinden: ein bewachsener Bogen fängt viel Wind.',
      ],
      [
        'Kletterrosen',
        'An jeden Fuß eine Kletterrose. Die Triebe locker anbinden und möglichst flach leiten – so blühen sie auf ganzer Länge.',
      ],
    ],
    fruehbeet: [
      [
        'Kasten',
        'Der Kasten ist hinten höher als vorn: die schräge Seite zeigt nach Süden und fängt die tiefe Frühjahrssonne.',
      ],
      [
        'Fenster',
        'Die Fenster hinten mit Scharnieren anschlagen. An sonnigen Tagen aufstellen – unter Glas wird es schnell zu heiß.',
      ],
      ['Erde und Saat', 'Gute Erde einfüllen; ab Februar Salat und Radieschen säen, später Jungpflanzen abhärten.'],
    ],
    grill: [
      [
        'Fundament und Mauern',
        'Das Fundament reicht 80 cm tief, damit der Frost die Mauern nicht hebt. Darauf die Klinker im Verband mauern, an drei Seiten um die Feuerstelle.',
      ],
      [
        'Feuerwanne und Rost',
        o =>
          `Feuerwanne und Rost zwischen die Mauern legen${o.w >= 1.5 ? ', daneben die Ablage aus Lärche' : ''}. Den Mörtel einige Tage trocknen lassen, bevor das erste Feuer brennt.`,
      ],
    ],
    ...TIERE2.SCHRITTE, // natur-tierchen
    insektenhotel: [
      [
        'Pfosten',
        'Den Pfosten fest im Boden verankern – das Hotel soll im Wind nicht schwanken. Der Platz: sonnig, die Front nach Süden bis Südosten.',
      ],
      [
        'Kasten und Füllung',
        'Hartholzklötze mit sauberen Bohrlöchern (2 bis 9 mm, ins Längsholz gebohrt), Schilfhalme und etwas Lehm; das Dach mit Überstand hält den Regen ab.',
      ],
    ],
  };
  // ---------------------------------------------------------------- the phases of one building ----------------------------------------------------------------
  const zeile = r =>
    r.q
      ? `${r.n} × ${r.bez} ${qn(r.q[0])}/${qn(r.q[1])}, ${de(r.len, 2)} m`
      : `${r.bez} – ${r.einheit === 'Stück' || r.einheit === 'Satz' ? Math.round(r.m2) : de(r.m2)} ${r.einheit}`;
  // the rows of a phase in short, for a narrow panel: timbers of one name and cross-section in one line
  function kurzliste(L) {
    const M = new Map();
    for (const r of L.holz) {
      const k = r.bez + '|' + r.q.join('/'),
        e = M.get(k) || { bez: r.bez, q: r.q, n: 0, lfm: 0, lens: new Set() };
      e.n += r.n;
      e.lfm += r.lfm;
      e.lens.add(r.len);
      M.set(k, e);
    }
    return [...M.values()]
      .map(
        e =>
          `${e.n} × ${e.bez} ${qn(e.q[0])}/${qn(e.q[1])}, ` +
          (e.lens.size === 1 ? de([...e.lens][0], 2) + ' m' : 'zusammen ' + de(e.lfm) + ' m')
      )
      .concat(L.fl.map(zeile));
  }
  const CACHE = new Map();
  function phasenVon(B) {
    if (!B || !B.o) return [];
    const T = GBKAT.typ(B.typ),
      key = B.typ + '|' + JSON.stringify(B.o);
    if (!T || (T.fl && !B.phasen)) return []; // natur-linien: a hedge, a fence along a curve bring their own steps
    if (CACHE.has(key)) return CACHE.get(key);
    const nums = [...new Set([...B.parts, ...B.list].map(e => e.ph | 0))].filter(n => n > 0).sort((a, b) => a - b),
      DEF = T.kind === 'haus' ? HAUS : T.kind === 'offen' ? OFFEN : null,
      out = [];
    // cost: the sums up to each phase come from GBLISTE.summe (rounded to 10 € there), a phase's own cost is the step between two of
    // them – so the phases add up to exactly what the list says for the whole building
    let vor = { alles: 0, eigen: 0 };
    nums.forEach((ph, i) => {
      const list = B.list.filter(e => e.ph === ph),
        bis = GBLISTE.summe({ typ: B.typ, list: B.list.filter(e => e.ph > 0 && e.ph <= ph), o: B.o }), // (typ, v25-praxis: its share of small things)
        P = {
          n: i + 1,
          ph,
          id: 'schritt' + ph,
          name: 'Schritt ' + (i + 1),
          kurz: '',
          text: '',
          teile: B.parts.filter(p => p.ph === ph).length,
          liste: GBLISTE.rows({ list }),
          m3: GBLISTE.summe({ typ: B.typ, list, o: B.o }).m3,
          kosten: { alles: bis.alles - vor.alles, eigen: bis.eigen - vor.eigen },
          bis: { alles: bis.alles, eigen: bis.eigen, m3: bis.m3 },
        };
      P.zeilen = [...P.liste.holz, ...P.liste.fl].map(zeile);
      P.kurzzeilen = kurzliste(P.liste);
      const fn = v => (typeof v === 'function' ? v(B.o, B, P) : v);
      // echt-bauen: a building may bring the names and texts of its phases along (gbau/gb_wg.js)
      if (B.phasen && B.phasen[ph]) [P.id, P.name, P.kurz, P.text] = B.phasen[ph];
      else if (DEF && DEF[ph]) [P.id, P.name, P.kurz, P.text] = DEF[ph](B.o, P);
      else if (!DEF && KLEIN[B.typ] && KLEIN[B.typ][ph - 1]) {
        P.name = KLEIN[B.typ][ph - 1][0];
        P.text = fn(KLEIN[B.typ][ph - 1][1]);
      }
      if (!P.kurz) P.kurz = P.name;
      vor = bis;
      out.push(P);
    });
    // rounding may put a phase's cost with one's own timber 10 € above its cost bought: that step goes to the nearest phase with room
    const eig = out.map(P => Math.min(P.kosten.alles, P.kosten.eigen));
    out.forEach((P, k) => {
      let x = P.kosten.eigen - eig[k];
      for (let d = 1; x > 0 && d < out.length; d++)
        for (const i of [k - d, k + d]) {
          if (i < 0 || i >= out.length) continue;
          const t = Math.min(x, out[i].kosten.alles - eig[i]);
          eig[i] += t;
          x -= t;
        }
    });
    let sum = 0;
    out.forEach((P, i) => {
      P.kosten.eigen = eig[i];
      P.bis.eigen = sum += eig[i];
    });
    if (CACHE.size > 40) CACHE.clear();
    CACHE.set(key, out);
    return out;
  }
  const phasen = (typ, o) => phasenVon(GBBAU.build(typ, o || {}));
  // ---------------------------------------------------------------- the cutting list ----------------------------------------------------------------
  const LAGER = [3, 4, 5], // lengths in m of the timbers to cut from: what a merchant stocks and what one saws from logs of 3, 4 and 5 m
    FUGE = 0.004, // what one saw cut takes
    UEBERMASS = 0.01; // timbers come a little longer than their nominal length: this much of it may go into the saw cuts
  // do pieces of the summed length `sum` with k cuts between them come out of a timber of length L?
  const passt = (sum, k, L, fuge) => sum <= L + 1e-9 && sum + fuge * k <= L + UEBERMASS + 1e-9;
  // lengths (m) → timbers [{ L, schnitte: [len …], rest, sonder }]: first fit decreasing into timbers of one length, each then
  // shortened to the shortest stock length that holds its pieces; of the stock lengths to fill, the one that needs the least timber
  function packe(lens, lager = LAGER, fuge = FUGE) {
    const max = Math.max(...lager),
      S = lens.slice().sort((a, b) => b - a);
    let best = null;
    for (const top of lager) {
      const bars = [];
      for (const len of S) {
        if (len > max + 1e-9) {
          // longer than any stock length: a piece of its own, to the next half metre
          bars.push({ L: Math.ceil(len * 2 - 1e-9) / 2, sum: len, schnitte: [len], sonder: true });
          continue;
        }
        let b = bars.find(q => !q.sonder && passt(q.sum + len, q.schnitte.length, q.cap, fuge));
        if (!b) {
          b = { cap: len <= top + 1e-9 ? top : lager.find(L => L >= len - 1e-9), sum: 0, schnitte: [] };
          bars.push(b);
        }
        b.sum += len;
        b.schnitte.push(len);
      }
      let tot = 0;
      for (const b of bars) {
        if (!b.sonder) b.L = lager.find(L => passt(b.sum, b.schnitte.length - 1, L, fuge));
        tot += b.L;
      }
      if (!best || tot < best.tot - 1e-9 || (Math.abs(tot - best.tot) < 1e-9 && bars.length < best.bars.length))
        best = { tot, bars };
    }
    return best
      ? best.bars.map(b => ({ L: b.L, schnitte: b.schnitte, rest: Math.max(0, b.L - b.sum), sonder: !!b.sonder }))
      : [];
  }
  // boards by the square metre that are wood (cladding, floor, roof sheathing, planks) with their thickness in m – as GBLISTE.summe
  // counts them into the sawn timber
  function bretterVon(B) {
    const out = [];
    for (const r of GBLISTE.rows(B).fl) {
      if (r.einheit !== 'm²') continue;
      if (r.bez.startsWith('Dämmung')) continue; // natur-budget: no wood to saw
      const b = r.bez,
        dicke =
          r.kat === 'Garten'
            ? b.startsWith('Lärchenbohlen')
              ? 0.04
              : b.startsWith('Dielen')
                ? 0.027
                : 0
            : /^(Dauben|Stirnwände)/.test(b) // natur-haeuser: the barrel's staves and ends
              ? 0.043
              : r.kat === 'Veranda' || (/^(Boden|Material)$/.test(r.kat) && /^(Terrassend|D)ielen/.test(b)) // (natur-spass: the kit's decks too)
                ? 0.027
                : r.kat === 'Wände' || (r.kat === 'Dach' && b.startsWith('Dachschalung'))
                  ? 0.02
                  : 0;
      if (dicke) out.push({ kat: r.kat, bez: b, m2: r.m2, dicke, m3: r.m2 * dicke });
    }
    return out;
  }
  // what a piece with slanted ends needs beyond its length in the list (m, to the full centimetre): rafters and barge boards are cut
  // plumb at both ends – their depth times the tangent of the pitch; the swing's struts end level (a knee brace's length in the list
  // is its long edge already)
  const cm = v => Math.ceil(v * 100 - 1e-6) / 100;
  const SCHRAEG = {
    Sparren: (q, o) => cm((Math.max(q[0], q[1]) / 100) * Math.tan(((o.neig || 0) * Math.PI) / 180)),
    Ortgangbrett: (q, o) => cm((Math.max(q[0], q[1]) / 100) * Math.tan(((o.neig || 0) * Math.PI) / 180)),
    'Schaukel: Schrägstützen': () => 0.05,
  };
  function zuschnittVon(B, opt = {}) {
    const lager = (opt.lager || LAGER).slice().sort((a, b) => a - b),
      fuge = opt.fuge != null ? opt.fuge : FUGE,
      G = new Map();
    if (!B) return null;
    const phOf = new Map();
    for (const e of B.list) if (e.q) phOf.set([e.kat, e.bez, e.q.join('×'), e.len].join('|'), e.ph | 0);
    for (const r of GBLISTE.rows(B).holz) {
      // the cross-section lying or standing is the same timber: 9/12 = 12/9
      const q = [Math.min(r.q[0], r.q[1]), Math.max(r.q[0], r.q[1])],
        k = q.join('/');
      if (!G.has(k)) G.set(k, { q, name: `${qn(q[0])}/${qn(q[1])}`, stuecke: [], n: 0, lfm: 0, m3: 0 });
      const g = G.get(k);
      // len: the length of the list; zu: the allowance for slanted ends; lang: what is sawn off the timber
      const zu = SCHRAEG[r.bez] ? SCHRAEG[r.bez](r.q, B.o) : 0;
      g.stuecke.push({
        len: r.len,
        zu,
        lang: Math.round((r.len + zu) * 100) / 100,
        n: r.n,
        bez: r.bez,
        kat: r.kat,
        ph: phOf.get([r.kat, r.bez, r.q.join('×'), r.len].join('|')) || 0,
      });
      g.n += r.n;
      g.lfm += r.lfm;
      g.m3 += r.m3;
    }
    const gruppen = [...G.values()].sort((a, b) => b.q[0] * b.q[1] - a.q[0] * a.q[1] || b.q[1] - a.q[1]);
    const R = { gruppen, lfm: 0, n: 0, kauf: 0, rest: 0, staebe: 0, sonder: 0, lager, fuge, bretter: bretterVon(B) };
    for (const g of gruppen) {
      g.stuecke.sort((a, b) => b.len - a.len || a.bez.localeCompare(b.bez));
      const lens = [];
      for (const s of g.stuecke) for (let i = 0; i < s.n; i++) lens.push(s.lang);
      const staebe = packe(lens, lager, fuge),
        zahl = {};
      let lfm = 0,
        rest = 0,
        sonder = 0;
      for (const b of staebe) {
        lfm += b.L;
        rest += b.rest;
        if (b.sonder) sonder++;
        else zahl[b.L] = (zahl[b.L] || 0) + 1;
      }
      g.plan = { staebe, zahl, lfm, rest, sonder };
      R.lfm += g.lfm;
      R.n += g.n;
      R.kauf += lfm;
      R.rest += rest;
      R.staebe += staebe.length;
      R.sonder += sonder;
    }
    return R;
  }
  const zuschnitt = (typ, o, opt) => zuschnittVon(GBBAU.build(typ, o || {}), opt);
  // equal bars of a plan as one line: [{ L, schnitte, rest, sonder, mal }]
  function gleiche(staebe) {
    const M = new Map();
    for (const b of staebe) {
      const k = b.L + '|' + b.schnitte.join('+') + (b.sonder ? 's' : '');
      if (!M.has(k)) M.set(k, Object.assign({ mal: 0 }, b));
      M.get(k).mal++;
    }
    return [...M.values()];
  }
  const schnitte = L => {
    // 1,95 + 1,95 + 0,95 → „2 × 1,95 + 0,95“
    const out = [];
    for (const l of L) {
      const e = out[out.length - 1];
      if (e && Math.abs(e[0] - l) < 1e-9) e[1]++;
      else out.push([l, 1]);
    }
    return out.map(([l, n]) => (n > 1 ? n + ' × ' : '') + de(l, 2)).join(' + ');
  };
  const kopf = B => {
    const f = B.facts,
      o = B.o;
    return `${f.name} ${de(o.w)} × ${de(o.d)} m` + (B.foot.ver ? `, Veranda ${de(B.foot.ver)} m` : '');
  };
  const stangen = p =>
    Object.keys(p.zahl)
      .map(Number)
      .sort((a, b) => b - a)
      .map(L => `${p.zahl[L]} × ${zahl(L)} m`)
      .concat(p.sonder ? [`${p.sonder} × Überlänge`] : [])
      .join(', ');
  const und = L => L.join(', ').replace(/, ([^,]*)$/, ' und $1');
  const aus = Z =>
    `Geschnitten aus Hölzern von ${und(Z.lager.map(zahl))} m Länge; je Schnitt ${Math.round(Z.fuge * 1000)} mm Sägefuge, ${Math.round(UEBERMASS * 100)} cm Überlänge der Hölzer ist angenommen.`;
  const UEBER =
    'Überlänge: länger als das längste Holz – am Stück sägen oder über einem Auflager stoßen (vorher mit einem Zimmerer klären).';
  const ZUGABE =
    'Längen wie in der Holzliste (auf 5 cm aufgerundet). Sparren, Ortgangbretter und Schrägstützen haben schräge Enden: ihre Zugabe ist eingerechnet – trotzdem vor dem Sägen am Bau nachmessen.';
  const saege = s => (s.zu ? ` – schräge Enden, ${de(s.lang, 2)} sägen` : '');
  function textVon(B, o = {}) {
    const Z = zuschnittVon(B, o);
    if (!Z) return '';
    const L = [
      'Zuschnittliste – ' + kopf(B) + (o.datum ? ', ' + o.datum : ''),
      `Querschnitte in cm, Längen in m. ${aus(Z)}`,
      '',
    ];
    if (!Z.gruppen.length) L.push('Kein Holz nach Stück – alles Weitere steht in der Holz- und Materialliste.', '');
    for (const g of Z.gruppen) {
      L.push(`${g.name} – ${g.n} Stück, ${de(g.lfm)} lfm`);
      for (const s of g.stuecke)
        L.push(`  ${String(s.n).padStart(3)} × ${de(s.len, 2).padStart(5)}  ${s.bez}${saege(s)}`);
      L.push(`  Dafür sägen oder kaufen: ${stangen(g.plan)} = ${de(g.plan.lfm)} lfm, Rest ${de(g.plan.rest)} m`);
      for (const b of gleiche(g.plan.staebe))
        L.push(
          `    ${String(b.mal).padStart(2)} × ${b.sonder ? 'Überlänge ' + de(b.L) : zahl(b.L)} m: ${schnitte(b.schnitte)}` +
            (b.rest >= 0.005 ? `   (Rest ${de(b.rest, 2)})` : '')
        );
      L.push('');
    }
    if (Z.gruppen.length)
      L.push(
        `Zusammen ${Z.n} Stück mit ${de(Z.lfm)} lfm aus ${Z.staebe === 1 ? 'einem Holz' : Z.staebe + ' Hölzern'} (${de(Z.kauf)} lfm); Rest ${de(Z.rest)} m = ${Z.kauf ? Math.round((Z.rest / Z.kauf) * 100) : 0} %.`
      );
    if (Z.sonder) L.push(UEBER);
    if (Z.bretter.length) {
      L.push('', 'Dazu Bretter nach Fläche:');
      for (const b of Z.bretter)
        L.push(
          `  ${de(b.m2).padStart(6)} m²  ${b.bez} (${b.kat}), ${Math.round(b.dicke * 1000)} mm = ${de(b.m3, 2)} m³`
        );
    }
    if (Z.gruppen.length) L.push('', ZUGABE);
    return L.join('\n');
  }
  const text = (typ, o, opt) => textVon(GBBAU.build(typ, o || {}), opt);
  // ---------------------------------------------------------------- a sheet to print: the phases, the cutting list with sketches of the bars ----------------------------------------------------------------
  function skizze(g) {
    // every different bar once, drawn to scale: its cuts with their lengths, the rest hatched
    const bars = gleiche(g.plan.staebe),
      max = Math.max(...bars.map(b => b.L)),
      k = 640 / max,
      rh = 24;
    let s = '',
      y = 0;
    for (const b of bars) {
      let x = 56;
      s += `<text class="m" x="50" y="${y + 15}" text-anchor="end">${b.mal} ×</text>`;
      for (const l of b.schnitte) {
        const w = l * k;
        s += `<rect class="st" x="${x.toFixed(1)}" y="${y + 2}" width="${w.toFixed(1)}" height="${rh - 6}"/>`;
        if (w > 30)
          s += `<text class="l" x="${(x + w / 2).toFixed(1)}" y="${y + 15}" text-anchor="middle">${de(l, 2)}</text>`;
        x += w;
      }
      if (b.rest > 0.005)
        s += `<rect class="re" x="${x.toFixed(1)}" y="${y + 2}" width="${(b.rest * k).toFixed(1)}" height="${rh - 6}"/>`;
      s += `<text class="m" x="${(56 + b.L * k + 8).toFixed(1)}" y="${y + 15}">${b.sonder ? 'Überlänge ' + de(b.L) : zahl(b.L)} m${b.rest > 0.005 ? ' · Rest ' + de(b.rest, 2) : ''}</text>`;
      y += rh;
    }
    return `<svg viewBox="0 0 860 ${y}" width="860" role="img" aria-label="Zuschnitt ${esc(g.name)}">${s}</svg>`;
  }
  // the page itself, its typefaces and its heading: gbau/gb_blatt.js. On a phone a phase is a short paragraph, not five columns; the sketch of the cuts goes sideways under the finger
  const CSS = `.handy{display:none}h3 small{font-weight:400;color:#5d645f}small{color:#5d645f}table.ph{table-layout:fixed}table.ph td{overflow-wrap:anywhere}table.ph .r{white-space:normal}table.s{width:auto;min-width:112mm;margin-bottom:5pt}.r{text-align:right;white-space:nowrap}
.g{break-inside:avoid}.g svg{display:block;max-width:100%;height:auto;margin:3pt 0 8pt}.st{fill:#f4e6c8;stroke:#1f2420;stroke-width:1}.re{fill:url(#h);stroke:#999;stroke-width:1;stroke-dasharray:3 2}.l{font:11px system-ui,sans-serif;fill:#1f2420}.m{font:11.5px system-ui,sans-serif;fill:#444}
@media screen and (max-width:700px){.handy{display:block}table.ph,table.ph tbody{display:block}table.ph colgroup,table.ph tr:first-child{display:none}table.ph tr{display:grid;grid-template-columns:26px 1fr;gap:3px 0;padding:12px 0;border-bottom:1px solid #dcdfd5}table.ph td{grid-column:2;padding:0;border:0;text-align:left}
table.ph td:first-child{grid-area:1/1;font-weight:600}table.ph td:nth-child(2){font-size:16px}table.ph td:nth-child(n+4){color:#5d645f;font-size:13px}table.ph small{display:inline;margin-left:8px}table.s{width:100%;min-width:0}table.s td,table.s th{padding:5px 8px 5px 0}.quer{overflow-x:auto}.g .quer svg{width:680px;max-width:none}}`;
  function blattVon(B, o = {}) {
    const P = phasenVon(B),
      Z = zuschnittVon(B, o),
      S = GBLISTE.summe(B);
    let h = '';
    if (P.length) {
      h +=
        '<h2>Aufbau in Phasen</h2><p class="handy gp-leise">Kosten grob: alles gekauft / mit eigenem Holz.</p><table class="ph"><colgroup><col style="width:4%"><col style="width:13%"><col style="width:38%"><col style="width:28%"><col style="width:17%"></colgroup><tr><th>Nr.</th><th>Phase</th><th>Was getan wird</th><th>Teile</th><th>Kosten grob<br>gekauft / eigenes Holz</th></tr>';
      for (const p of P)
        h += `<tr><td>${p.n}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.text)}</td><td>${p.zeilen.map(esc).join('<br>') || '–'}</td><td class="r">${p.kosten.alles} € / ${p.kosten.eigen} €<br><small>bis hierher ${p.bis.alles} € / ${p.bis.eigen} €</small></td></tr>`;
      h += '</table>';
    }
    h += `<h2>Zuschnittliste</h2><p>Querschnitte in cm, Längen in m. ${aus(Z)} Schraffiert: der Rest.</p>`;
    if (!Z.gruppen.length) h += '<p>Kein Holz nach Stück – alles Weitere steht in der Holz- und Materialliste.</p>';
    for (const g of Z.gruppen) {
      h += `<div class="g"><h3>${esc(g.name)} <small>${g.n} Stück · ${de(g.lfm)} lfm · dafür ${esc(stangen(g.plan))} · Rest ${de(g.plan.rest)} m</small></h3><table class="s"><tr><th>Anzahl</th><th>Länge</th><th>Bauteil</th><th>Phase</th></tr>`;
      for (const s of g.stuecke)
        h += `<tr><td class="r">${s.n}</td><td class="r">${de(s.len, 2)} m</td><td>${esc(s.bez + saege(s))}</td><td>${esc((P.find(p => p.ph === s.ph) || { name: '–' }).name)}</td></tr>`;
      h += `</table><div class="quer">${skizze(g)}</div></div>`;
    }
    if (Z.gruppen.length)
      h += `<p><b>Zusammen</b> ${Z.n} Stück mit ${de(Z.lfm)} lfm aus ${Z.staebe === 1 ? 'einem Holz' : Z.staebe + ' Hölzern'} (${de(Z.kauf)} lfm); Rest ${de(Z.rest)} m = ${Z.kauf ? Math.round((Z.rest / Z.kauf) * 100) : 0} %.${Z.sonder ? ' ' + UEBER : ''}</p>`;
    if (Z.bretter.length)
      h +=
        '<h3>Dazu Bretter nach Fläche</h3><table class="s"><tr><th>Fläche</th><th>Bretter</th><th>Dicke</th><th>Holz</th></tr>' +
        Z.bretter
          .map(
            b =>
              `<tr><td class="r">${de(b.m2)} m²</td><td>${esc(b.bez)} (${esc(b.kat)})</td><td class="r">${Math.round(b.dicke * 1000)} mm</td><td class="r">${de(b.m3, 2)} m³</td></tr>`
          )
          .join('') +
        '</table>';
    const unten = `<p class="gp-leise" style="margin-top:12pt">${esc(ZUGABE)} Preise: grobe Richtwerte 2026 für Material ohne Arbeit. Querschnitte für leichte Gartenbauten – bei Schnee- und Windlast im Zweifel einen Zimmerer fragen.</p>`,
      muster =
        '<svg width="0" height="0" style="position:absolute"><defs><pattern id="h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#999" stroke-width="1.2"/></pattern></defs></svg>';
    return GBBLATT.seite({
      titel: 'Aufbau und Zuschnitt – ' + esc(B.facts.name),
      kopf: 'Aufbau und Zuschnitt',
      unter: esc(kopf(B)),
      rechts: [
        o.datum ? esc(o.datum) : '',
        S.m3 >= 0.005
          ? `Schnittholz ${de(S.m3, 2)} m³${GBLISTE.eigenes(S) ? ` (rund ${de(S.rund)} Festmeter Rundholz)` : ''}`
          : '',
        `etwa ${S.alles} €${GBLISTE.eigenes(S) ? ` gekauft, ${S.eigen} € mit eigenem Holz` : ''}`,
      ]
        .filter(Boolean)
        .join('<br>'),
      inhalt: muster + h + unten,
      css: CSS,
    });
  }
  const blatt = (typ, o, opt) => blattVon(GBBAU.build(typ, o || {}), opt);
  // ---------------------------------------------------------------- showing a phase in 3D: done by gg/gg_aufbau.js ----------------------------------------------------------------
  let BUEHNE = null;
  return {
    eigenes: GBLISTE.eigenes,
    phasen,
    phasenVon,
    zuschnitt,
    zuschnittVon,
    text,
    textVon,
    blatt,
    blattVon,
    packe,
    gleiche,
    LAGER,
    FUGE,
    // the 3D side registers itself here: { zeige(id, n, rx) → bool, stand() → { id, n, rx } }
    buehne(b) {
      BUEHNE = b || null;
    },
    // the planned thing `id` built up to its phase n (1 … phasen().length); null: whole again, as it always stands
    zeige(id, n) {
      if (!BUEHNE) return false;
      const s = BUEHNE.stand();
      return BUEHNE.zeige(id, n == null ? null : n, n != null && s.id === id && s.rx);
    },
    // „Röntgen“: cladding and roofing translucent so that the frame shows – of the whole thing or of the phase shown
    roentgen(id, an) {
      if (!BUEHNE) return false;
      const s = BUEHNE.stand();
      return BUEHNE.zeige(id, s.id === id ? s.n : null, !!an);
    },
    stand: () => (BUEHNE ? BUEHNE.stand() : { id: 0, n: null, rx: false }),
  };
})();
if (typeof window !== 'undefined') window.GBAUFBAU = GBAUFBAU;
