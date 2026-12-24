// ===================== natur-fertigung 11: the chain from the panel to the parcel (FABLAUF, pure) =====================
// Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden“. Sixteen steps, for each of them three or four ways – by
// hand, with a jig, with a machine, by itself – and what they cost: minutes of work, minutes of the machine, waiting, power, room, money. The answer to the
// question is not „the router“ but where it jams.
// V28 (Falko, 23.12.2026, 22:08): the chain as it really is. Glued panels from the store become one block, the band sawmill cuts it into blanks – what is done
// at the block is shared by all its boards –, the sides are trimmed on the table saw today and by the router tomorrow, the sanded board is smoked over night.
//   FABLAUF.SCHRITTE          the steps with their ways            FABLAUF.STUFEN  four ready ways through all of them
//   FABLAUF.rechne(E)         E = { B, mass, wege, stunden, satz, strom, magazin, zahlen } → { m, proTag, klemmt, schritte, gruppen, tage, kwh, dazu, … }
//   FABLAUF.stufe(id, E)      … for a ready stage       .lohnt(a, b)  from how many boards on b pays against a       .rat(E)  what would help most now
//   FABLAUF.je(s, W, B)       what a way costs for one board: { m, a, w, p }
//   FABLAUF.maschinen(wege)   what has to stand there: [{ typ, o, n }]        .allein(E)  the router alone against today's shop: price, minutes, boards
// Every number of a way is ASSUMED – for the block of the middle board (14 panels, 40 × 80 cm), for a board of 50 × 30 × 3,5 cm in everything after it –, for
// one person with some practice; four hours in the clamps and a night in the box are Falko's; the router's minutes come from its program (FBAHN). Prices and
// sizes of the machines: WSMASCH, FERTIGUNG. One's own numbers go over all of them (E.zahlen, 'schleifen.hand.m': 18).
import { FBRETT } from './fert_brett.js';
import { FBAHN } from './fert_bahn.js';
import { FBLOCK } from './fert_block.js';
import { FERTIGUNG } from './fert_typen.js';
import { FZELLE } from './fert_mod_zelle.js';
import { WSMASCH } from '../gbau/gb_mehr_werkstatt.js';
export const FABLAUF = (() => {
  const { max, min, floor, ceil, round } = Math;
  const TAG = 1440;
  // je: what the minutes grow with – panels, glued area, cuts through the block, area, outline, or one board like the other
  // way: k, n (name), art: hand | hilfe | maschine | auto, m work, a machine, r setting up once a day, w waiting, p places at once, kw while it runs,
  //      mit: machines [type, options], eur: other things to buy, vb: used up per board (€), cnc: done in the router's one program, allein: nobody has to be
  //      there, neu: 'Versuch' | 'Zukunft' (nothing to buy ready-made for a small shop), f: what goes wrong
  //      block: minutes once for a whole block, by all who lend a hand; ganz: its places hold blocks, not boards
  const w = (k, art, n, x) =>
    Object.assign({ k, art, n, m: 0, a: 0, r: 0, w: 0, p: 0, kw: 0, mit: [], eur: [0, 0], vb: 0 }, x);
  const CNC = (n, f, r = 0) => w('cnc', 'maschine', n, { cnc: true, r, mit: [['fert-fraese', {}]], f });
  const plan = seite => [
    w('schlitten', 'hilfe', 'Oberfräse auf dem Schlitten', {
      m: 20,
      a: 17,
      kw: 1.6,
      eur: [60, 150],
      vb: 0.4,
      f: 'Rattermarken, viel Staub',
    }),
    w('trommel', 'maschine', 'Zylinderschleifer', {
      m: 11,
      a: 11,
      r: 4,
      kw: 2.6,
      vb: 0.8,
      mit: [['ws-trommelschleifer', {}]],
      f: 'Brandstellen im Stirnholz, wenn man zu schnell ist',
    }),
    w('breitband', 'maschine', 'Breitbandschleifer', {
      m: 3,
      a: 2.5,
      r: 6,
      kw: 6,
      vb: 0.7,
      mit: [['ws-breitband', {}]],
      f: 'braucht 400 Volt und viel Druckluft',
    }),
    // (once a day: switch on, open the air, the reference run, look at the tools)
    CNC('Portalfräse, Planfräser' + (seite ? ', zweite Seite' : ''), 'Rohling muss satt aufliegen', seite ? 0 : 6),
  ];
  const SCHRITTE = [
    {
      id: 'platten',
      g: 'block',
      name: 'Platten bereitlegen',
      satz: 'Leimholz aus Eiche, 1,8 cm dick, 80 cm lang: abwischen, krumme aussortieren, gleiche Kante nach vorn',
      je: 'platte',
      wege: [
        w('einzeln', 'hand', 'Fertig zugeschnitten auf 80 cm', {
          m: 10,
          f: 'eine krumme Platte, und die Fuge klafft',
        }),
        w('lang', 'hilfe', 'Zwei-Meter-Platten selbst ablängen', {
          m: 24,
          a: 8,
          kw: 1.4,
          f: 'aus zwei Metern werden zwei Stücke, 40 cm bleiben übrig',
        }),
        w('wagen', 'maschine', 'Plattenwagen am Leimtisch', {
          m: 6,
          mit: [['ws-plattenwagen', {}]],
          f: 'nicht lange stehen lassen: flach lagern, sonst werden sie krumm',
        }),
      ],
    },
    {
      id: 'leimen',
      g: 'block',
      name: 'Block verleimen',
      satz: 'Leim in jede Fuge, jede Platte in die Ecke am Anschlag, vorn zwei Leisten dagegen, von der Mitte nach außen pressen, dann vier Stunden Ruhe',
      je: 'fuge',
      wege: [
        w('zwingen', 'hand', 'Leimrolle und zehn Zwingen, zu zweit', {
          m: 44,
          r: 4,
          w: FBLOCK.TROCKEN,
          p: 1,
          ganz: true,
          mit: [['ws-leimtisch', { zwingen: 9 }]],
          f: 'auf dünnen Leisten drücken Zwingen nur am Rand, in der Mitte bleiben die äußeren Fugen fast ohne Druck',
        }),
        // (V29a: the frame of fert/fert_presse.js – 370 € of timber and ten rods; two minutes to lay it on, four to draw it tight)
        w('geraet', 'hilfe', 'Leimgerät mit Walze, Pressrahmen mit zehn Stangen', {
          m: 28,
          r: 5,
          w: FBLOCK.TROCKEN,
          p: 1,
          ganz: true,
          mit: [['ws-leimtisch', { zwingen: 3 }]],
          eur: [430, 510],
          f: 'nach jedem Block auswaschen, sonst klebt die Walze fest',
        }),
        w('presse', 'maschine', 'Leimgerät und Rahmenpresse', {
          m: 22,
          r: 6,
          w: FBLOCK.TROCKEN,
          p: 2,
          ganz: true,
          mit: [['ws-presse', { l: 2.5 }]],
          eur: [60, 140],
          f: 'ohne Kanthölzer drückt sie Dellen in die äußere Platte',
        }),
        w('warm', 'auto', 'Leimstation: Walze und Presse', {
          m: 9,
          a: 12,
          r: 15,
          w: FBLOCK.TROCKEN,
          p: 3,
          ganz: true,
          kw: 2,
          neu: 'Zukunft',
          mit: [['fert-leimstation', {}]],
          f: 'sie nimmt schwere Blöcke nur mit einem Rollentisch dahinter',
        }),
      ],
    },
    {
      id: 'saegen',
      g: 'block',
      name: 'Rohlinge sägen',
      satz: 'den Block hochkant zwischen die Schienen, Scheibe für Scheibe bis zur Hälfte, den Rest auf ein Brett stellen und weiter, jede 3 mm dicker als das Brett',
      je: 'schnitt',
      wege: [
        w('zwei', 'hand', 'Blockbandsäge, Block zu zweit hineinheben', {
          m: 1.3,
          a: 1.1,
          block: 30,
          vb: 0.2,
          mit: [['ws-blockbandsaege', { bau: 'klein', l: 1.5, antrieb: 'strom230' }]],
          f: 'ein stumpfes Band verläuft, und alle Rohlinge werden schief',
        }),
        w('hub', 'hilfe', 'Mit dem Hubtisch hinein, einer allein', {
          m: 1.3,
          a: 1.1,
          block: 16,
          vb: 0.2,
          eur: [180, 420],
          mit: [['ws-blockbandsaege', { bau: 'klein', l: 1.5, antrieb: 'strom230' }]],
          f: 'Bremse am Hubtisch fest, ehe der Block hinüberrutscht',
        }),
        w('mass', 'maschine', 'Säge mit elektrischer Höhe, senkt sich auf Maß', {
          m: 0.7,
          a: 1,
          block: 12,
          vb: 0.2,
          eur: [900, 2600],
          neu: 'Versuch',
          mit: [['ws-blockbandsaege', { bau: 'klein', l: 1.5, antrieb: 'strom230' }]],
          f: 'nach jedem Bandwechsel neu einmessen',
        }),
      ],
    },
    {
      id: 'format',
      g: 'fraes',
      name: 'Seiten besäumen',
      satz: 'rundum ein bis drei Millimeter ab, dann stehen keine Platten mehr über und der Leim ist weg',
      je: 'umfang',
      // round corners are ground on a disc sander when the saw does it; broken ones (3 mm) are done while sanding. The router drives round them
      plus: (B, W) => (B.ecke > 3 && !W.cnc ? 2.5 : 0),
      wege: [
        w('schiene', 'hand', 'Handkreissäge an der Schiene', {
          m: 8,
          a: 1.5,
          kw: 1.4,
          f: 'der rechte Winkel stimmt nur, wenn man ihn jedes Mal misst',
        }),
        w('schlitten', 'hilfe', 'Jedes Brett auf der Tischkreissäge', {
          m: 5,
          a: 1.5,
          r: 3,
          kw: 2.2,
          eur: [40, 120],
          mit: [['ws-tischkreissaege', {}]],
          f: 'Stirnholz bricht an der letzten Ecke aus',
        }),
        w('format', 'maschine', 'Formatkreissäge mit Anschlag', {
          m: 3,
          a: 1,
          r: 3,
          kw: 3,
          mit: [['ws-formatsaege', { schlitten: 1.6 }]],
          f: 'braucht viel Platz und meist 400 Volt',
        }),
        CNC(
          'Portalfräse, Schaftfräser rundum',
          'der Rohling muss größer sein als das Brett, sonst bleibt eine Stelle rau'
        ),
      ],
    },
    {
      id: 'planen-o',
      g: 'fraes',
      name: 'Planen oben',
      satz: 'die Oberseite eben machen',
      je: 'flaeche',
      wege: plan(0),
    },
    {
      id: 'rille',
      g: 'fraes',
      name: 'Saftrille',
      satz: 'eine runde Rille rundum',
      je: 'umfang',
      wenn: B => B.rille,
      wege: [
        w('schablone', 'hilfe', 'Oberfräse mit Schablone', {
          m: 12,
          a: 4,
          kw: 1.6,
          eur: [40, 120],
          vb: 0.2,
          f: 'ein Ruck, und die Rille hat eine Beule',
        }),
        w('tisch', 'maschine', 'Frästisch mit vier Stopps', {
          m: 7,
          a: 4,
          kw: 1.8,
          eur: [250, 700],
          vb: 0.2,
          f: 'man sieht nicht, was der Fräser macht',
        }),
        CNC('Portalfräse, Hohlkehlfräser', 'nur mit gespanntem Brett'),
      ],
    },
    {
      id: 'kante',
      g: 'fraes',
      name: 'Kante oben',
      satz: 'anfasen oder runden, damit nichts ausbricht und niemand hängen bleibt',
      je: 'umfang',
      wege: [
        w('hand', 'hand', 'Feile und Schleifpapier', { m: 9, vb: 0.3, f: 'jede Ecke wird anders' }),
        w('kantenfraese', 'hilfe', 'Kantenfräse von Hand', {
          m: 4,
          a: 2,
          kw: 0.7,
          eur: [90, 220],
          vb: 0.2,
          f: 'Ausriss an der letzten Ecke',
        }),
        w('tisch', 'maschine', 'Frästisch', {
          m: 3,
          a: 2,
          kw: 1.8,
          eur: [250, 700],
          vb: 0.2,
          f: 'Ausriss an der letzten Ecke',
        }),
        CNC('Portalfräse, Fase oder Rundung', 'im Hirnholz reißt die Ecke, wenn der Fräser stumpf ist'),
      ],
    },
    {
      id: 'wenden',
      g: 'fraes',
      name: 'Einlegen und wenden',
      satz: 'der Rohling liegt zweimal in derselben Ecke, erst die Oberseite, dann die Unterseite',
      je: 'stueck',
      wege: [
        w('hand', 'hand', 'Ohne Anschlag, jedes Brett neu ausrichten', {
          m: 5,
          f: 'jedes Brett liegt ein wenig anders, die Kante wird ungleich',
        }),
        w('anschlag', 'hilfe', 'Fester Anschlag in der Ecke, Maße eintippen', {
          m: 2.2,
          f: 'ein Span in der Ecke, und das Brett liegt schief',
        }),
        w('arm', 'auto', 'Magazin und Greifarm, auch nach Feierabend', {
          m: 0.5,
          a: 1.1,
          r: 6,
          kw: 0.3,
          allein: true,
          mit: [
            ['fert-magazin', {}],
            ['fert-arm', {}],
          ],
          f: 'die Fräse ist offen: Um sie und den Arm gehört ein Zaun',
        }),
      ],
    },
    { id: 'planen-u', g: 'fraes', name: 'Planen unten', satz: 'die Unterseite, auf Maß', je: 'flaeche', wege: plan(1) },
    {
      id: 'schweizer',
      g: 'fraes',
      name: 'Schweizer Kante',
      satz: 'unten schräg, das Brett scheint zu schweben',
      je: 'umfang',
      wenn: B => B.unten === 'schweizer',
      wege: [
        w('hobel', 'hand', 'Handhobel', { m: 16, f: 'im Hirnholz nur mit scharfem Eisen' }),
        w('blatt', 'hilfe', 'Tischkreissäge, Blatt schräg', {
          m: 7,
          a: 4,
          r: 4,
          kw: 2.2,
          mit: [['ws-tischkreissaege', {}]],
          f: 'gefährlich nah am Blatt',
        }),
        CNC('Portalfräse, Fasenfräser in mehreren Runden', 'die Fase zeigt jeden Höhenfehler'),
      ],
    },
    {
      id: 'schleifen',
      g: 'schleif',
      name: 'Schleifen',
      satz: 'Flächen, Rille und Kanten glatt',
      je: 'flaeche',
      wege: [
        w('hand', 'hand', 'Exzenterschleifer, vier Körnungen', {
          m: 24,
          a: 21,
          kw: 1.4,
          vb: 1.4,
          f: 'Kringel sieht man erst nach dem Öl',
        }),
        w('zwei', 'hilfe', 'Exzenterschleifer nach der Fräse, zwei Körnungen', {
          m: 11,
          a: 9,
          kw: 1.4,
          vb: 0.8,
          nach: 'cnc',
          f: 'Rille und Fase bleiben Handarbeit',
        }),
        w('breitband', 'maschine', 'Breitbandschleifer, Kanten von Hand', {
          m: 6,
          a: 2,
          r: 6,
          kw: 6,
          vb: 0.7,
          mit: [['ws-breitband', {}]],
          f: 'Rille bleibt Handarbeit',
        }),
        w('arm', 'auto', 'Schleifteller am Greifarm', {
          m: 1.2,
          a: 9,
          r: 10,
          kw: 1.2,
          vb: 0.9,
          allein: true,
          neu: 'Versuch',
          eur: [2500, 6000],
          mit: [['fert-arm', {}]],
          f: 'der Druck muss stimmen, sonst Mulden',
        }),
      ],
    },
    {
      id: 'waessern',
      g: 'schleif',
      name: 'Wässern',
      satz: 'nass machen, trocknen, nachschleifen: danach bleibt das Brett glatt',
      je: 'flaeche',
      wege: [
        w('schwamm', 'hand', 'Schwamm, Bank, nachschleifen', {
          m: 6,
          w: 90,
          p: 4,
          vb: 0.2,
          f: 'eine Seite nass heißt krumm',
        }),
        w('spruehen', 'hilfe', 'Sprühflasche, Regal, nachschleifen', {
          m: 4.5,
          w: 90,
          p: 24,
          vb: 0.2,
          mit: [['ws-trockenregal', {}]],
          f: 'gleichmäßig auf beiden Seiten',
        }),
        w('nebel', 'auto', 'Nebel im Trockenwagen, der Arm schleift nach', {
          m: 0.4,
          a: 2,
          w: 90,
          p: 40,
          kw: 0.8,
          allein: true,
          neu: 'Versuch',
          eur: [300, 900],
          mit: [['fert-wagen', {}]],
          f: 'Nebel und Strom vertragen sich nicht',
        }),
      ],
    },
    {
      id: 'raeuchern',
      g: 'rauch',
      name: 'Räuchern',
      satz: 'fertig geschliffen über Nacht in die Kiste mit Salmiakgeist: Das Ammoniak färbt die Gerbsäure der Eiche dunkel',
      je: 'stueck',
      wenn: B => B.holz === 'raeucher',
      wege: [
        w('kiste', 'hand', 'Kiste mit Schale, über Nacht', {
          m: 2.5,
          w: FBLOCK.RAUCH * 60,
          p: 12,
          vb: 0.4,
          mit: [['fert-raeucherkiste', {}]],
          f: 'nur draußen, mit Atemschutz, dichter Brille und Handschuhen',
        }),
        w('gross', 'hilfe', 'Große Kiste mit Einschub', {
          m: 1.4,
          w: FBLOCK.RAUCH * 60,
          p: 24,
          vb: 0.3,
          mit: [['fert-raeucherkiste', { gross: 'ja' }]],
          f: 'zu eng gestellt bleiben helle Streifen',
        }),
        w('schrank', 'auto', 'Dichter Schrank mit kleinem Lüfter', {
          m: 1,
          w: 600,
          p: 40,
          kw: 0,
          vb: 0.3,
          eur: [300, 900],
          neu: 'Versuch',
          mit: [],
          f: 'Ammoniak frisst Kupfer und Messing, auch im Lüfter',
        }),
      ],
    },
    {
      id: 'oelen',
      g: 'oel',
      name: 'Ölen',
      satz: 'Leinölfirnis: zwei Tage, bis man es anfassen kann, Wochen, bis es ganz hart ist',
      je: 'flaeche',
      wege: [
        w('lappen', 'hand', 'Lappen, zwei Gänge', {
          m: 9,
          w: 2 * TAG,
          p: 4,
          vb: 1.6,
          f: 'nasse Öllappen können sich selbst entzünden',
        }),
        w('regal', 'hilfe', 'Roller und Regal mit Stiften', {
          m: 6,
          w: 2 * TAG,
          p: 24,
          vb: 1.5,
          mit: [['ws-trockenregal', {}]],
          f: 'Überstand nach 20 Minuten abnehmen',
        }),
        w('tauch', 'maschine', 'Tauchbad, abtropfen, abwischen', {
          m: 2.4,
          w: 2 * TAG,
          p: 40,
          vb: 2.4,
          mit: [
            ['fert-tauchbad', {}],
            ['fert-wagen', {}],
          ],
          f: 'Öl im Bad wird zäh, Deckel zu',
        }),
        w('arm', 'auto', 'Tauchbad, der Arm hebt hinein und in den Wagen', {
          m: 0.6,
          a: 2.5,
          w: 2 * TAG,
          p: 40,
          kw: 0.3,
          vb: 2.4,
          allein: true,
          neu: 'Versuch',
          mit: [
            ['fert-tauchbad', {}],
            ['fert-wagen', {}],
            ['fert-arm', {}],
          ],
          f: 'Tropfen auf dem Boden, Greifer wird glatt',
        }),
      ],
    },
    {
      id: 'gravur',
      g: 'ende',
      name: 'Gravur',
      satz: 'Zeichen oder Name, mit Licht eingebrannt',
      je: 'stueck',
      wege: [
        w('stempel', 'hand', 'Brennstempel', { m: 3, kw: 0.3, a: 3, eur: [60, 180], f: 'ein Versuch, kein zweiter' }),
        w('laser', 'hilfe', 'Laser, Brett einlegen', {
          m: 1.6,
          a: 8,
          kw: 0.15,
          mit: [['fert-laser', {}]],
          f: 'Rauch muss hinaus',
        }),
        w('vier', 'maschine', 'Laser mit Anschlag, vier Bretter auf einmal', {
          m: 0.7,
          a: 8,
          kw: 0.15,
          mit: [['fert-laser', { breit: 'ja' }]],
          f: 'Anschlag prüfen, sonst viermal schief',
        }),
        w('arm', 'auto', 'Laser, der Arm legt ein', {
          m: 0.1,
          a: 8.5,
          kw: 0.2,
          allein: true,
          neu: 'Versuch',
          mit: [
            ['fert-laser', {}],
            ['fert-arm', {}],
          ],
          f: 'Laser nie ohne Aufsicht und Rauchmelder',
        }),
      ],
    },
    {
      id: 'kontrolle',
      g: 'ende',
      name: 'Kontrolle',
      satz: 'eben, dicht, glatt, richtiges Maß',
      je: 'stueck',
      wege: [
        w('auge', 'hand', 'Auge, Lineal, Messschieber', { m: 3, f: 'abends sieht man weniger' }),
        w('lehre', 'hilfe', 'Prüfplatz mit Anschlag und Streiflicht', {
          m: 1.5,
          eur: [60, 160],
          f: 'die Lehre selbst nachmessen',
        }),
        w('kamera', 'auto', 'Kamera prüft, der Mensch sieht nur die zweifelhaften', {
          m: 0.3,
          a: 0.5,
          kw: 0.1,
          allein: true,
          neu: 'Zukunft',
          mit: [['fert-kamera', {}]],
          f: 'hält eine schöne Maserung für einen Riss',
        }),
      ],
    },
    {
      id: 'verpacken',
      g: 'ende',
      name: 'Verpacken',
      satz: 'Papier, Karton, Pflegezettel',
      je: 'stueck',
      wege: [
        w('hand', 'hand', 'Karton falten, einschlagen, kleben', { m: 6, vb: 1.8, f: 'Ecken stoßen sich' }),
        w('platz', 'hilfe', 'Packtisch, Karton in Passform', {
          m: 3,
          vb: 1.8,
          mit: [['ws-packtisch', {}]],
          f: 'eine Größe Karton je Brettgröße',
        }),
        w('arm', 'auto', 'Der Arm legt ein, der Mensch klebt zu', {
          m: 1.3,
          a: 1.5,
          kw: 0.2,
          vb: 1.8,
          neu: 'Zukunft',
          mit: [
            ['ws-packtisch', {}],
            ['fert-arm', {}],
          ],
          f: 'Kartons sind für Hände gemacht',
        }),
      ],
    },
  ];
  // (for sentences)
  const BEI = {
    platten: 'beim Bereitlegen',
    leimen: 'beim Verleimen',
    saegen: 'an der Blockbandsäge',
    format: 'beim Besäumen',
    'planen-o': 'beim Planen',
    rille: 'bei der Saftrille',
    kante: 'bei der Kante',
    wenden: 'beim Einlegen',
    'planen-u': 'beim Planen',
    schweizer: 'bei der Schweizer Kante',
    schleifen: 'beim Schleifen',
    waessern: 'beim Wässern',
    raeuchern: 'beim Räuchern',
    oelen: 'beim Ölen',
    gravur: 'beim Gravieren',
    kontrolle: 'bei der Kontrolle',
    verpacken: 'beim Verpacken',
  };
  const GRUPPEN = [
    { id: 'block', name: 'Block leimen und sägen', kurz: 'Leimen und Sägen' },
    { id: 'fraes', name: 'Seiten, Flächen, Kanten', kurz: 'Seiten, Flächen und Kanten' },
    { id: 'schleif', name: 'Schleifen und wässern', kurz: 'Schleifen' },
    { id: 'rauch', name: 'Räuchern', kurz: 'Räuchern' },
    { id: 'oel', name: 'Ölen', kurz: 'Ölen' },
    { id: 'ende', name: 'Gravur und Verpacken', kurz: 'Gravur und Verpacken' },
  ];
  const NACH = new Map(SCHRITTE.map(s => [s.id, s]));
  const FRAES = SCHRITTE.filter(s => s.wege.some(q => q.cnc)).map(s => s.id); // what the router's one program does
  const mitCnc = { format: 'cnc', 'planen-o': 'cnc', rille: 'cnc', kante: 'cnc', 'planen-u': 'cnc', schweizer: 'cnc' };
  const STUFEN = [
    {
      id: 'heute',
      name: 'Wie heute',
      satz: 'Block leimen, Rohlinge sägen, jedes Brett auf der Kreissäge besäumen, Zylinderschleifer, Oberfräse mit Schablone.',
      wege: {
        platten: 'einzeln',
        leimen: 'zwingen',
        saegen: 'zwei',
        format: 'schlitten',
        'planen-o': 'trommel',
        rille: 'schablone',
        kante: 'kantenfraese',
        wenden: 'hand',
        'planen-u': 'trommel',
        schweizer: 'blatt',
        schleifen: 'hand',
        waessern: 'schwamm',
        raeuchern: 'kiste',
        oelen: 'lappen',
        gravur: 'laser',
        kontrolle: 'auge',
        verpacken: 'hand',
      },
    },
    {
      id: 'halb',
      name: 'Halb automatisch',
      satz: 'Der Rohling kommt von der Säge in die Fräse: Sie besäumt, plant, zieht Rille und Kanten und wechselt ihre Werkzeuge selbst. Du legst ein und wendest einmal.',
      wege: Object.assign({}, mitCnc, {
        platten: 'wagen',
        leimen: 'geraet',
        saegen: 'hub',
        wenden: 'anschlag',
        schleifen: 'zwei',
        waessern: 'spruehen',
        raeuchern: 'gross',
        oelen: 'regal',
        gravur: 'laser',
        kontrolle: 'lehre',
        verpacken: 'platz',
      }),
    },
    {
      id: 'zelle',
      name: 'Zelle',
      satz: 'Magazin und Greifarm bedienen die Fräse, auch nach Feierabend. Tauchbad und Trockenwagen statt Lappen.',
      wege: Object.assign({}, mitCnc, {
        platten: 'wagen',
        leimen: 'presse',
        saegen: 'hub',
        wenden: 'arm',
        schleifen: 'zwei',
        waessern: 'spruehen',
        raeuchern: 'gross',
        oelen: 'tauch',
        gravur: 'vier',
        kontrolle: 'lehre',
        verpacken: 'platz',
      }),
    },
    {
      id: 'linie',
      name: 'Linie',
      zukunft: true,
      satz: 'Zukunft: Leimstation, die Säge senkt sich von selbst auf Maß, der Arm schleift, ölt und graviert, eine Kamera prüft.',
      wege: Object.assign({}, mitCnc, {
        platten: 'wagen',
        leimen: 'warm',
        saegen: 'mass',
        wenden: 'arm',
        schleifen: 'arm',
        waessern: 'nebel',
        raeuchern: 'schrank',
        oelen: 'arm',
        gravur: 'arm',
        kontrolle: 'kamera',
        verpacken: 'arm',
      }),
    },
  ];
  // ---------------------------------------------------------------- the reckoning ----------------------------------------------------------------
  // bis: with the arm the router goes on after work, but it is an open machine and loud: at ten in the evening it stops (work starts at eight)
  const VOR = { stunden: 8, satz: 25, strom: 0.38, magazin: 12, bis: 14 * 60 };
  const masch = typ => FERTIGUNG.masch[typ] || WSMASCH.masch[typ] || null;
  const weg = (s, k) => s.wege.find(q => q.k === k) || s.wege[0];
  const merk = { s: '', p: null };
  function programm(B, mass, rand) {
    const s = JSON.stringify([B, mass, rand]);
    if (merk.s !== s) {
      merk.s = s;
      merk.p = FBAHN.programm(B, { mass, rand });
    }
    return merk.p;
  }
  // which of the program's paths belong to which step
  const PFAD = {
    format: /^kontur-/,
    'planen-o': /^planen-A/,
    rille: /^rille/,
    kante: /^kante-/,
    'planen-u': /^planen-B/,
    schweizer: /^schweizer/,
  };
  // what is done at the block is shared by the boards that come out of it
  function mass(B) {
    const P = FBLOCK.plan(B),
      n = max(1, P.n);
    return {
      P,
      n,
      platte: P.platten / 14 / n,
      fuge: (P.fugen * P.fuge) / 4.16 / n,
      schnitt: P.schnitte / n,
      flaeche: (B.l * B.b) / 150000,
      umfang: (B.l + B.b) / 800,
      stueck: 1,
    };
  }
  const JE_KG = 8; // € for a kilo of glue from the big bucket (assumed)
  function je(s, W, B, M = mass(B)) {
    const f = M[s.je];
    return {
      m: W.m * f + (W.block || 0) / M.n + (s.plus ? s.plus(B, W) : 0),
      a: W.a * (s.je === 'stueck' ? 1 : f),
      w: W.w,
      p: W.p * (W.ganz ? M.n : 1),
      vb: W.vb + (s.id === 'leimen' ? ((M.P.leim / 1000) * JE_KG) / M.n : 0),
    };
  }
  const schluessel = (s, k, f) => `${s}.${k}.${f}`;
  const REGALE = ['ws-trockenregal', 'fert-wagen'];
  function rechne(E = {}) {
    const B = FBRETT.ok(E.B || {}),
      T = max(1, E.stunden || VOR.stunden) * 60,
      Z = E.zahlen || {},
      strom = E.strom == null ? VOR.strom : E.strom,
      magazin = E.magazin || VOR.magazin,
      M = mass(B),
      wege = Object.assign({}, STUFEN[0].wege, E.wege || {}),
      eigen = (s, k, f, v) => (Z[schluessel(s, k, f)] == null ? v : +Z[schluessel(s, k, f)]),
      // what the arm cannot serve – too heavy, too long, too thin – hands lay in, and the router waits for them again
      nein = wege.wenden === 'arm' ? FZELLE.kann(FBRETT.roh(B)) : '';
    const schritte = [],
      jeMasch = new Map(); // minutes per board on every machine that several steps share
    let cncSchritte = 0;
    for (const s of SCHRITTE) {
      const W = weg(s, wege[s.id]),
        da = !s.wenn || s.wenn(B),
        q = je(s, W, B, M),
        z = {
          id: s.id,
          g: s.g,
          name: s.name,
          satz: s.satz,
          weg: W.k,
          W,
          da,
          m: da ? eigen(s.id, W.k, 'm', q.m) : 0,
          a: da ? eigen(s.id, W.k, 'a', q.a) : 0,
          r: da ? W.r : 0,
          w: da ? eigen(s.id, W.k, 'w', q.w) : 0,
          p: eigen(s.id, W.k, 'p', q.p),
          vb: da ? q.vb : 0,
        };
      if (W.cnc && da) cncSchritte++;
      schritte.push(z);
    }
    const S = Object.fromEntries(schritte.map(z => [z.id, z]));
    if (nein) {
      const h = weg(NACH.get('wenden'), 'anschlag');
      Object.assign(S.wenden, { m: eigen('wenden', h.k, 'm', h.m), a: 0, r: 0 });
    }
    // the router: one program for all it does; what it leaves to other machines is taken out of the program's time
    let cnc = null;
    if (cncSchritte) {
      // (the radio probe spares the typing and costs its own way round the board)
      if (E.mass === 'taster' && (nein || S.wenden.weg !== 'arm')) S.wenden.m = max(0, S.wenden.m - 0.3);
      const P = programm(B, E.mass === 'taster' ? 'taster' : 'tippen', S.format.W.cnc);
      let sek = P.maschine;
      for (const id of FRAES)
        if (id !== 'format' && !S[id].W.cnc) for (const q of P.schritte) if (PFAD[id].test(q.id)) sek -= q.t;
      const min1 = eigen('fraese', 'cnc', 'a', max(3, sek / 60)) + S.wenden.a,
        arm = S.wenden.weg === 'arm' && !nein;
      // there is one place on its table: while hands lay in, turn over and take out, it stands still
      cnc = { min: min1, arm, steht: arm ? 0 : S.wenden.m };
      // shown at the steps: the program's minutes where they are spent
      for (const id of FRAES)
        if (S[id].W.cnc && S[id].da) {
          const t = P.schritte.filter(q => PFAD[id].test(q.id)).reduce((n, q) => n + q.t, 0);
          S[id].a = t / 60;
          S[id].m = 0;
        }
    } else if (S.wenden.weg !== 'hand') {
      S.wenden.m = 0.6; // without the router there is nothing an arm could serve
      S.wenden.a = 0;
    } else S.wenden.m = eigen('wenden', 'hand', 'm', 0.6);
    // sanding with two grits only after the router
    if (S.schleifen.W.nach === 'cnc' && !cnc) S.schleifen.m = eigen('schleifen', 'hand', 'm', 24 * M.flaeche);
    // ---- what each of them lets through on one day
    // (setting up once a day; on a short day one does not set up everything)
    const ruest = min(
        T * 0.6,
        schritte.reduce((n, z) => n + z.r, 0)
      ),
      hand = schritte.reduce((n, z) => n + z.m, 0);
    const grenzen = [];
    grenzen.push({ art: 'mensch', id: 'hand', name: 'deine Hände', kap: max(0, T - ruest) / max(0.5, hand) });
    for (const z of schritte) {
      if (!z.da || z.W.cnc || !z.a) continue;
      if (z.id === 'wenden') continue;
      const key = (z.W.mit.find(q => !/^(fert-wagen|ws-trockenregal)$/.test(q[0])) || [z.id])[0],
        q = jeMasch.get(key) || { min: 0, allein: true, ids: [] };
      q.min += z.a;
      q.allein = q.allein && !!z.W.allein;
      q.ids.push(z.id);
      jeMasch.set(key, q);
    }
    for (const [key, q] of jeMasch)
      grenzen.push({
        art: 'maschine',
        id: q.ids[0],
        ids: q.ids,
        name: masch(key) ? masch(key).name : NACH.get(q.ids[0]).name,
        kap: (q.allein ? T + min(TAG - T, 480) : T) / q.min,
      });
    // the router: attended it runs while one is there; with the arm on into the evening, as long as the magazine lasts
    if (cnc) {
      const tags = T / (cnc.min + cnc.steht);
      cnc.kap = cnc.arm ? tags + min(magazin, max(0, VOR.bis - T) / cnc.min) : tags;
      grenzen.push({ art: 'maschine', id: 'planen-o', ids: FRAES, name: 'die Fräse', kap: cnc.kap, cnc: true });
    }
    // places where boards wait: how long each board keeps one, in days; what is put in last stays there over night
    const tage = z => {
      if (z.w >= T) return ceil((z.w + 1) / TAG - 0.02);
      return 1 / (z.W.allein && z.w < 60 ? floor((T + 480) / (z.w + 10)) : floor(T / (z.w + 10)) + 1);
    };
    // a shelf, a trolley serves several steps at once: the gluing, the wetting and the oil share its places. There are as many of them as are needed
    const pools = new Map();
    for (const z of schritte) {
      if (!z.da || !z.w || !z.p) continue;
      z.kap = z.p / tage(z);
      const q = z.W.mit.find(e => REGALE.includes(e[0]));
      if (!q) {
        grenzen.push({ art: 'platz', id: z.id, name: z.name, kap: z.kap, p: z.p, w: z.w });
        continue;
      }
      const P = pools.get(q[0]) || { typ: q[0], p: z.p, tage: 0, ids: [], w: 0, id: z.id };
      P.tage += tage(z);
      P.ids.push(z.id);
      if (z.w > P.w) Object.assign(P, { w: z.w, id: z.id });
      pools.set(q[0], P);
    }
    const sonst = grenzen.reduce((k, g) => min(k, g.kap), Infinity),
      regale = {};
    for (const P of pools.values()) {
      const n = (regale[P.typ] = max(1, min(4, ceil((sonst * P.tage) / P.p - 0.03))));
      grenzen.push({
        art: 'platz',
        id: P.id,
        ids: P.ids,
        name: masch(P.typ) ? masch(P.typ).name : P.typ,
        kap: (n * P.p) / P.tage,
        p: n * P.p,
        w: P.w,
        n,
      });
    }
    grenzen.sort((a, b) => a.kap - b.kap);
    const proTag = grenzen[0].kap,
      ganzTag = max(0.1, proTag);
    // ---- money and power
    const kwh =
      schritte.reduce((n, z) => n + (z.W.cnc ? 0 : (z.a / 60) * z.W.kw) + (z.W.kwT ? z.W.kwT / max(1, z.p) : 0), 0) +
      (cnc ? (cnc.min / 60) * 1.9 : 0); // router 0.6, vacuum 1.1, compressor and control 0.2 kW on an average, assumed
    const vb = schritte.reduce((n, z) => n + z.vb, 0) + (cnc ? 0.9 : 0);
    const L = maschinen(wege, B),
      eur = [0, 0];
    for (const q of L) if (regale[q.typ]) q.n = regale[q.typ];
    let platz = 0;
    for (const q of L) {
      const X = masch(q.typ);
      if (!X) continue;
      const t = X.technik(q.o),
        ms = X.masse(q.o);
      eur[0] += t.preis[0] * q.n;
      eur[1] += t.preis[1] * q.n;
      platz += ms.w * ms.d * q.n;
    }
    for (const z of schritte)
      if (z.da) {
        eur[0] += z.W.eur[0];
        eur[1] += z.W.eur[1];
      }
    // ---- groups for the picture: the narrowest of its steps, and the work in it
    const engste = ids => {
      let k = Infinity,
        von = null;
      for (const g of grenzen)
        if (g.art !== 'mensch' && (g.ids || [g.id]).some(i => ids.includes(i)) && g.kap < k) {
          k = g.kap;
          von = g;
        }
      const m = schritte.filter(z => ids.includes(z.id)).reduce((n, z) => n + z.m, 0),
        h = (T - ruest) / max(0.01, m);
      return { kap: min(k, h), von: k <= h ? von : { art: 'mensch', id: ids[0], name: 'Handarbeit', kap: h }, m };
    };
    const gruppen = GRUPPEN.map(g => {
      const ids = schritte.filter(z => z.g === g.id && z.da).map(z => z.id);
      return Object.assign({ id: g.id, name: g.name, kurz: g.kurz, ids }, ids.length ? engste(ids) : {});
    }).filter(g => g.ids.length);
    const warten = schritte.reduce((n, z) => n + z.w, 0);
    return {
      B,
      block: M.P,
      wege,
      T,
      schritte,
      S,
      gruppen,
      grenzen,
      klemmt: grenzen[0],
      dann: grenzen.find(g => g.id !== grenzen[0].id) || null,
      proTag,
      hand,
      ruest,
      m: hand + ruest / max(1, floor(ganzTag)),
      cnc,
      nein: cnc ? nein : '',
      warten,
      tage: ceil(schritte.reduce((n, z) => n + (z.w >= 480 ? ceil(z.w / TAG) : 0), 0) + 1),
      kwh,
      strom: kwh * strom,
      vb,
      maschinen: L,
      eur,
      platz,
    };
  }
  // what has to stand there for these ways: every machine once, with the largest options asked for
  function maschinen(wege, B) {
    const R = new Map();
    for (const s of SCHRITTE) {
      if (B && s.wenn && !s.wenn(B)) continue;
      const W = weg(s, wege[s.id]);
      for (const [typ, o] of W.mit) {
        const q = R.get(typ);
        if (!q) R.set(typ, { typ, o: Object.assign({}, o), n: 1, rang: s.id });
        else Object.assign(q.o, o);
      }
    }
    return [...R.values()];
  }
  // what is to be bought on top of what the other stage has
  function dazu(von, nach) {
    const key = q => q.typ + JSON.stringify(q.o),
      da = new Map(von.maschinen.map(q => [key(q), q.n])),
      eur = [0, 0],
      L = [];
    for (const q of nach.maschinen) {
      const n = q.n - (da.get(key(q)) || 0),
        X = masch(q.typ);
      if (n <= 0 || !X) continue;
      const p = X.technik(q.o).preis;
      L.push({ typ: q.typ, name: X.name, n, eur: [p[0] * n, p[1] * n] });
      eur[0] += p[0] * n;
      eur[1] += p[1] * n;
    }
    for (const z of nach.schritte)
      if (z.da && z.W.eur[1] && von.S[z.id].weg !== z.weg) {
        L.push({ typ: '', name: z.W.n, n: 1, eur: z.W.eur });
        eur[0] += z.W.eur[0];
        eur[1] += z.W.eur[1];
      }
    return { eur, L };
  }
  // from how many boards on `nach` pays against `von`: [at the low price, at the high one], null when it never does
  function lohnt(von, nach, E = {}) {
    const satz = E.satz == null ? VOR.satz : E.satz,
      d = dazu(von, nach),
      jeBrett = ((von.m - nach.m) / 60) * satz + (von.strom + von.vb - nach.strom - nach.vb);
    return {
      eur: d.eur,
      L: d.L,
      jeBrett,
      minuten: von.m - nach.m,
      ab: jeBrett > 0.05 ? [ceil(d.eur[0] / jeBrett), ceil(d.eur[1] / jeBrett)] : null,
    };
  }
  // The router alone against today's shop: it takes over its six steps, after it two grits are enough for sanding, everything else stays as it is.
  function allein(E = {}) {
    const von = stufe('heute', E),
      wege = Object.assign({}, STUFEN[0].wege, mitCnc, { wenden: 'anschlag', schleifen: 'zwei' }),
      nach = rechne(Object.assign({}, E, { wege }));
    return Object.assign(lohnt(von, nach, E), { von, nach });
  }
  const stufe = (id, E = {}) =>
    rechne(Object.assign({}, E, { wege: (STUFEN.find(s => s.id === id) || STUFEN[0]).wege }));
  // the one change that brings most now: more boards a day where a place or a machine is the limit, fewer minutes where it is the hands
  function rat(E = {}) {
    const J = rechne(E);
    let best = null;
    for (const s of SCHRITTE) {
      if (!J.S[s.id].da) continue;
      for (const W of s.wege) {
        if (W.k === J.S[s.id].weg || W.neu) continue;
        const wege = Object.assign({}, J.wege, { [s.id]: W.k });
        if (W.cnc) for (const id of FRAES) wege[id] = 'cnc'; // the router does all of it or nothing
        if (W.k === 'arm' && !J.cnc) continue;
        if (W.nach === 'cnc' && !J.cnc) continue;
        if (W.cnc) wege.wenden = J.wege.wenden === 'arm' ? 'arm' : 'anschlag';
        const N = rechne(Object.assign({}, E, { wege })),
          L = lohnt(J, N, E),
          mehr = N.proTag - J.proTag,
          // where a place or a machine is the limit a wider one is worth money too: the hands wait meanwhile
          wert = max(0, L.jeBrett) + max(0, mehr) * 1.5,
          kosten = max(60, (L.eur[0] + L.eur[1]) / 2);
        if ((mehr < 0.2 && L.minuten < 1) || L.minuten < -1) continue;
        const note = wert / kosten;
        if (!best || note > best.note)
          best = {
            note,
            id: s.id,
            k: W.k,
            name: s.name,
            n: W.n,
            cnc: !!W.cnc,
            wege,
            mehr,
            minuten: L.minuten,
            proTag: N.proTag,
            m: N.m,
            eur: L.eur,
            ab: L.ab,
          };
      }
    }
    if (best) best.gut = !!best.ab && best.ab[0] <= 1200; // (more than that many boards: then it is not advice)
    return best;
  }
  return {
    SCHRITTE,
    BEI,
    GRUPPEN,
    STUFEN,
    VOR,
    FRAES,
    rechne,
    stufe,
    maschinen,
    dazu,
    lohnt,
    allein,
    rat,
    schluessel,
    je,
    weg,
    masch,
    round,
  };
})();
if (typeof window !== 'undefined') window.FABLAUF = FABLAUF;
