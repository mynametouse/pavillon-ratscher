// ===================== natur-fertigung 11: every step of a board and the ways it can be done (FWEGE, pure) =====================
// Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden“ – and 24.12., 12:15, what is really done today and what he wants on top of
// it: „… effizientere, günstigere, funktionalere Möglichkeiten vorzuschlagen, wie wir mit den bestehenden Maschinen effizienter arbeiten“. So for every step: today's way, a
// quicker one with the machines that are there (da: true), ways with a new machine, one that goes by itself. How they are reckoned with: fert/fert_ablauf.js.
//   FWEGE.SCHRITTE   the steps with their ways      .GRUPPEN .BEI   where they belong, how one says it      .STUFEN   five ready ways through all of them
//   FWEGE.TIPPS      what makes it quicker with what is there: { id, name, wege, eur, wie, ohne: its ways when it is switched off (else today's) }
//                    (zugabe among the ways is a measure, no step: so many millimetres the blanks are sawn thicker than the board, 3 today)
//   FWEGE.NEU        what a new machine or somebody else would take over: { id, name, wege, eur?, je: the price in words }
//   FWEGE.stand(ids) these proposals are there by now: today's stage is reckoned with them      .ANFANG   today's ways without any of them
// What is used up reckons with prices of December 2026: a pair of belts for the drum sander 30 € (two blocks of the middle board, 8 m², assumed), a disc for the sander 0.21, a
// band for the saw 56 (eight blocks, 16 m², assumed), a blade for the table saw 43 (1500 m, assumed), a litre of linseed oil varnish 12 (0.3 l a square metre of outside, assumed),
// a carton in the size of the board 1 to 1.20, a litre of ammonia water 14. vb is for a board of 50 × 30 × 3,5 cm; how it grows with the board: `verbrauch` in fert/fert_ablauf.js.
// Every number of a way is ASSUMED – for the block of the middle board (14 panels, 40 × 80 cm), for a board of 50 × 30 × 3,5 cm in everything after it –, for
// one person with some practice; four hours under pressure and a night in the box are Falko's.
import { FBLOCK } from './fert_block.js';
import { FPLATTE } from './fert_platten.js';
export const FWEGE = (() => {
  const TAG = 1440;
  // je: what the minutes grow with – panels, joints, cuts through the block and how far each of them goes, area, outline, what the sander has to do (both of these), or one board
  //     like the other: `mass` in fert/fert_ablauf.js
  // way: k, n (name), art: hand | hilfe | maschine | auto, m work, a machine, r setting up once a day, w waiting, p places at once, kw while it runs,
  //      mit: machines [type, options], eur: other things to buy, vb: used up per board (€), cnc: done in the router's one program, allein: nobody has to be
  //      there, neu: 'Versuch' | 'Zukunft' (nothing to buy ready-made for a small shop), f: what goes wrong
  //      block: minutes once for a whole block, by all who lend a hand; ganz: its places hold blocks, not boards; plan: what it changes at the block (FBLOCK.plan)
  //      fix: so many of the minutes m are the same for every board, however small it is – taking it up, laying it on, a new disc (V37; Falko, 24.12.2026, 20:04: „Rechne akkurat“);
  //      only the rest grows with what `je` says. Where two are needed both of them count
  //      auch: it takes in these other ways of the same step      da: goes with the machines that are there today, at most some timber, a tool or a jig; nach: only after 'cnc' (the router) or 'trommel' (the drum sander)
  const w = (k, art, n, x) =>
    Object.assign({ k, art, n, m: 0, a: 0, r: 0, w: 0, p: 0, kw: 0, mit: [], eur: [0, 0], vb: 0 }, x);
  const CNC = (n, f, r = 0) => w('cnc', 'maschine', n, { cnc: true, r, mit: [['fert-fraese', {}]], f });
  const plan = seite => [
    // (V31, Falko, 24.12.2026, 14:06: the blanks have „so ganz leichte Sägerillen … und sind nicht immer ganz plan“, so they go under the drums „normalerweise mit zwei 80er
    // Schleifbändern … Es dauert aber“)
    w('trommel', 'maschine', 'Trommelschleifer, Brett für Brett, zwei 80er Bänder', {
      m: 8.2,
      a: 8.2,
      r: 4,
      kw: 2.6,
      vb: 0.56,
      mit: [['ws-trommelschleifer', {}]],
      f: 'Brandstellen im Stirnholz, wenn man zu schnell ist',
    }),
    // (a pass takes a tenth of a millimetre, so fifteen of them a side, at 1.8 m a minute. One board alone: its length and 20 cm more, ten seconds for the walk round the machine –
    // half a minute, on the small board hardly less than on the large one. The drum is 64 cm wide: two boards side by side, 15 of 50 cm are 4 m of band, half a minute between
    // two passes – not three minutes a pass for all of them; one feeds, one takes off, both count)
    w('serie', 'hilfe', 'Trommelschleifer, nebeneinander und Stoß an Stoß', {
      da: true,
      m: 5.5,
      a: 2.75,
      r: 4,
      kw: 2.6,
      vb: 0.56,
      mit: [['ws-trommelschleifer', {}]],
      f: 'das dickste Brett zuerst, sonst klemmt es unter der Trommel; zieht der Motor schwer, nur eine Reihe',
    }),
    // (two drums are there to take off with the first and make smooth with the second: a manual of such a machine pairs 36 with 60 or 80. How much more 40 takes than 80
    // is assumed: twice as much, so eight passes instead of fifteen, and the belts are changed once for a whole block)
    w('grob', 'hilfe', 'Alle hintereinander, vorn 40er Band, hinten 80er', {
      da: true,
      auch: ['serie'],
      m: 3,
      a: 1.5,
      r: 4,
      kw: 2.6,
      vb: 0.49,
      eur: [15, 40],
      mit: [['ws-trommelschleifer', {}]],
      f: 'erst an einem Brett ausprobieren: Zu viel auf einmal brennt im Hirnholz',
    }),
    // (a joiner with a wide belt sander: so much to load, drive and unload, so much for half an hour of his machine a block – both assumed)
    w('lohn', 'hilfe', 'Beim Tischler mit Breitbandschleifer, blockweise', {
      m: 1.4,
      fix: 1,
      w: seite ? 0 : TAG,
      p: 60,
      vb: 1.5,
      f: 'vorher fragen, ob er Stirnholz annimmt',
    }),
    w('breitband', 'maschine', 'Breitbandschleifer', {
      m: 3,
      fix: 0.5,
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
      satz: 'Leimholz aus Eiche, 1,8 cm dick: abwischen, krumme aussortieren, gleiche Kante nach vorn. Lange Platten vorher teilen, wenn es der Markt nicht macht',
      je: 'platte',
      // (Falko, 24.12.2026, 16:22: „nur 50 mal … 2,20 Meter … Die müssen wir halt dann nochmal teilen“: the rail is laid on, two minutes a cut and five to begin with)
      plus: (B, W, M) =>
        M && M.P.kauf.schnitte && !FPLATTE.laden(M.P.kauf.laden).zuschnitt
          ? ((M.P.platten / M.P.kauf.stueck) * M.P.kauf.schnitte * 2 + 5) / M.n
          : 0,
      wege: [
        w('einzeln', 'hand', 'Stück für Stück auf den Leimtisch', {
          m: 10,
          f: 'eine krumme Platte, und die Fuge klafft',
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
        // (block: stops, small beams, ten clamps, all of it off again, washing up – the same for every block; m: glue and panel, joint by joint. Both of them counted)
        w('zwingen', 'hand', 'Leimrolle, kleine Balken und zehn Zwingen, zu zweit', {
          m: 20,
          block: 24,
          r: 4,
          w: FBLOCK.TROCKEN,
          p: 1,
          ganz: true,
          mit: [['ws-leimtisch', { zwingen: 9 }]],
          f: 'auf dünnen Leisten drücken Zwingen nur am Rand, in der Mitte bleiben die äußeren Fugen fast ohne Druck',
        }),
        // (V29a: the frame of fert/fert_presse.js – 370 € of timber and ten rods; two minutes to lay it on, four to draw it tight)
        w('rahmen', 'hilfe', 'Leimrolle und Pressrahmen mit zehn Stangen, zu zweit', {
          da: true,
          m: 20,
          block: 20,
          r: 4,
          w: FBLOCK.TROCKEN,
          p: 1,
          ganz: true,
          mit: [['ws-leimtisch', { zwingen: 9 }]],
          eur: [330, 410],
          f: 'Druckplatten mit Paketband abkleben, sonst leimen sie mit fest',
        }),
        w('geraet', 'hilfe', 'Leimgerät mit Walze, Pressrahmen mit zehn Stangen', {
          m: 10,
          block: 18,
          r: 5,
          w: FBLOCK.TROCKEN,
          p: 1,
          ganz: true,
          mit: [['ws-leimtisch', { zwingen: 3 }]],
          eur: [430, 510],
          f: 'nach jedem Block auswaschen, sonst klebt die Walze fest',
        }),
        w('presse', 'maschine', 'Leimgerät und Rahmenpresse', {
          m: 10,
          block: 12,
          r: 6,
          w: FBLOCK.TROCKEN,
          p: 2,
          ganz: true,
          mit: [['ws-presse', { l: 2.5 }]],
          eur: [60, 140],
          f: 'ohne Kanthölzer drückt sie Dellen in die äußere Platte',
        }),
        w('warm', 'auto', 'Leimstation: Walze und Presse', {
          m: 5,
          block: 4,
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
      satz: 'den Block hochkant zwischen die Schienen, Scheibe für Scheibe bis zur Hälfte, den Rest auf ein Brett stellen und weiter, jede ein wenig dicker als das fertige Brett',
      je: 'schnitt',
      wege: [
        // (one pushes, one takes off: a minute and a third a cut on 40 cm, for two; block: lifting in, clamping, the rest out and onto the board, stacking – 23 minutes for two)
        w('zwei', 'hand', 'Blockbandsäge, Block zu zweit hineinheben', {
          m: 2.6,
          a: 1.1,
          block: 46,
          vb: 0.53,
          mit: [['ws-blockbandsaege', { bau: 'klein', l: 1.5, antrieb: 'strom230' }]],
          f: 'ein stumpfes Band verläuft, und alle Rohlinge werden schief',
        }),
        w('klotz', 'hilfe', 'Zu zweit, den Rest zuletzt auf einen Klotz geschraubt', {
          da: true,
          m: 2.6,
          a: 1.1,
          block: 56,
          vb: 0.53,
          eur: [5, 15],
          plan: { klotz: true },
          mit: [['ws-blockbandsaege', { bau: 'klein', l: 1.5, antrieb: 'strom230' }]],
          f: 'die Schrauben höchstens anderthalb Zentimeter tief, sonst trifft sie das Band',
        }),
        w('hub', 'hilfe', 'Mit dem Hubtisch hinein, einer allein', {
          m: 1.6,
          a: 1.1,
          block: 28,
          plan: { klotz: true },
          vb: 0.53,
          eur: [180, 420],
          mit: [['ws-blockbandsaege', { bau: 'klein', l: 1.5, antrieb: 'strom230' }]],
          f: 'Bremse am Hubtisch fest, ehe der Block hinüberrutscht',
        }),
        w('mass', 'maschine', 'Säge mit elektrischer Höhe, senkt sich auf Maß', {
          m: 0.7,
          a: 1,
          block: 24,
          plan: { klotz: true },
          vb: 0.53,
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
      // round corners are ground on a disc sander when the saw does it; broken ones (3 mm) are done while sanding. The router drives round them; on the whole block
      // they are four runs down its edges, once for all its boards
      plus: (B, W) => (B.ecke > 3 && !W.cnc && W.k !== 'hobel' ? 2.5 : 0),
      wege: [
        w('schiene', 'hand', 'Handkreissäge an der Schiene', {
          m: 8,
          fix: 6.5,
          a: 1.5,
          kw: 1.4,
          vb: 0.05,
          f: 'der rechte Winkel stimmt nur, wenn man ihn jedes Mal misst',
        }),
        w('schlitten', 'hilfe', 'Jedes Brett auf der Tischkreissäge', {
          m: 5,
          fix: 3.5,
          a: 1.5,
          r: 3,
          kw: 2.2,
          vb: 0.05,
          eur: [40, 120],
          mit: [['ws-tischkreissaege', {}]],
          f: 'Stirnholz bricht an der letzten Ecke aus',
        }),
        w('hobel', 'hilfe', 'Den ganzen Block hobeln, ehe er in die Säge geht', {
          da: true,
          m: 0.4,
          fix: 0.4,
          block: 14,
          kw: 0.8,
          eur: [0, 160],
          f: 'den Winkel prüfen: Ein schiefer Block macht alle Bretter schief',
        }),
        w('format', 'maschine', 'Formatkreissäge mit Anschlag', {
          m: 3,
          fix: 2,
          a: 1,
          r: 3,
          kw: 3,
          vb: 0.05,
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
        w('schablone', 'hilfe', 'Kantenfräse mit Schablone, jedes Mal ausgerichtet', {
          m: 12,
          fix: 8,
          a: 4,
          kw: 1.6,
          eur: [40, 120],
          vb: 0.2,
          f: 'ein Ruck, und die Rille hat eine Beule',
        }),
        w('rahmen', 'hilfe', 'Schablone als Rahmen, das Brett fällt hinein', {
          da: true,
          m: 6.5,
          fix: 2.5,
          a: 4,
          kw: 1.6,
          eur: [20, 50],
          vb: 0.2,
          f: 'Späne aus den Ecken blasen, sonst sitzt das Brett schief',
        }),
        w('tisch', 'maschine', 'Frästisch mit vier Stopps', {
          m: 7,
          fix: 3,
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
      name: 'Kanten',
      satz: 'anfasen oder runden, damit nichts ausbricht und niemand hängen bleibt: oben immer, unten nur ohne Schweizer Kante',
      je: 'umfang',
      runden: B => (B.unten === 'schweizer' ? 1 : 2),
      wege: [
        w('hand', 'hand', 'Feile und Schleifpapier', { m: 9, fix: 1, vb: 0.3, f: 'jede Ecke wird anders' }),
        w('kantenfraese', 'hilfe', 'Kantenfräse mit Anlauflager, von Hand', {
          m: 4,
          fix: 2,
          a: 2,
          kw: 0.7,
          eur: [70, 130],
          vb: 0.2,
          f: 'Ausriss an der letzten Ecke',
        }),
        w('tisch', 'maschine', 'Frästisch', {
          m: 3,
          fix: 1,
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
        w('hobel', 'hand', 'Handhobel', { m: 16, fix: 2, f: 'im Hirnholz nur mit scharfem Eisen' }),
        w('blatt', 'hilfe', 'Tischkreissäge, Blatt schräg', {
          m: 7,
          fix: 3,
          a: 4,
          r: 4,
          kw: 2.2,
          vb: 0.05,
          mit: [['ws-tischkreissaege', {}]],
          f: 'gefährlich nah am Blatt',
        }),
        w('serie', 'hilfe', 'Blatt einmal schräg, alle Bretter in einer Schiebelade', {
          da: true,
          m: 3.5,
          fix: 2,
          a: 1.5,
          r: 4,
          kw: 2.2,
          vb: 0.05,
          eur: [10, 30],
          mit: [['ws-tischkreissaege', {}]],
          f: 'die Lade braucht zwei Griffe, die Hände bleiben vom Blatt weg',
        }),
        CNC('Portalfräse, Fasenfräser in mehreren Runden', 'die Fase zeigt jeden Höhenfehler'),
      ],
    },
    // (Falko, 24.12.2026: „von 120er Papier mit dem Exzenterschleifer. Dann wässern wir kurz, damit sich die Fasern aufstellen, und dann schleifen wir wieder mit 150er,
    // 240er bis 320er“ – so two goes with the water between them)
    {
      id: 'schleifen',
      g: 'schleif',
      name: 'Schleifen mit 120',
      satz: 'Flächen, Kanten und Rille glatt, bis man die Spuren der Trommel nicht mehr sieht',
      je: 'schliff',
      wege: [
        w('hand', 'hand', 'Exzenterschleifer, 120er', {
          m: 9.5,
          fix: 1.5,
          a: 8,
          kw: 1.4,
          vb: 0.4,
          f: 'Kringel sieht man erst nach dem Öl',
        }),
        w('trommel', 'hilfe', 'Das 120er Band auf dem Trommelschleifer, von Hand nur die Kanten', {
          da: true,
          nach: 'trommel',
          m: 2.5,
          fix: 1,
          a: 1,
          r: 3,
          kw: 2.6,
          vb: 0.2,
          eur: [0, 0],
          f: 'die geraden Riefen der Trommel nimmt erst das 150er ganz weg',
        }),
        w('zwei', 'hilfe', 'Exzenterschleifer nach der Fräse, 120er', {
          m: 5.5,
          fix: 1,
          a: 4.5,
          kw: 1.4,
          vb: 0.3,
          nach: 'cnc',
          f: 'Rille und Fase bleiben Handarbeit',
        }),
        w('breitband', 'maschine', 'Breitbandschleifer, Kanten von Hand', {
          m: 3,
          fix: 1.5,
          a: 1,
          r: 3,
          kw: 6,
          vb: 0.3,
          mit: [['ws-breitband', {}]],
          f: 'Rille bleibt Handarbeit',
        }),
        w('arm', 'auto', 'Schleifteller am Greifarm', {
          m: 0.6,
          fix: 0.6,
          a: 4.5,
          r: 6,
          kw: 1.2,
          vb: 0.5,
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
      satz: 'nass machen und trocknen lassen: Die Fasern stellen sich auf, der nächste Schliff nimmt sie weg',
      je: 'flaeche',
      wege: [
        // (V35: a whole block is worked at in one go, so all its boards lie somewhere to dry – on benches, trestles, pallets. How many really do is asked under „Eure Zeiten“)
        w('schwamm', 'hand', 'Schwamm, Brett für Brett', {
          m: 2.5,
          fix: 1,
          w: 90,
          p: 1,
          ganz: true,
          f: 'eine Seite nass heißt krumm',
        }),
        w('spitzen', 'hilfe', 'Sprühflasche, alle auf Leisten mit Spitzen, beide Seiten', {
          da: true,
          m: 1.2,
          fix: 0.6,
          w: 90,
          p: 48,
          f: 'gleichmäßig auf beiden Seiten, sonst wird es krumm',
        }),
        w('spruehen', 'hilfe', 'Sprühflasche, alle im Regal, beide Seiten', {
          m: 1.2,
          fix: 0.6,
          w: 90,
          p: 24,
          mit: [['ws-trockenregal', {}]],
          f: 'gleichmäßig auf beiden Seiten',
        }),
        w('nebel', 'auto', 'Nebel im Trockenwagen', {
          m: 0.2,
          a: 0.5,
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
      id: 'fein',
      g: 'schleif',
      name: 'Feinschliff',
      satz: 'nach dem Wässern, immer feiner, bis es sich weich anfühlt',
      je: 'schliff',
      wege: [
        w('hand', 'hand', 'Exzenterschleifer, 150, 240 und 320', {
          m: 18,
          fix: 2.5,
          a: 15.5,
          kw: 1.4,
          vb: 0.8,
          f: 'eine Körnung auslassen, und die Kringel bleiben',
        }),
        w('kurz', 'hilfe', 'Exzenterschleifer, 150 und 240, dann Schluss', {
          da: true,
          m: 12.5,
          fix: 2,
          a: 10.5,
          kw: 1.4,
          vb: 0.55,
          f: 'erst zwei Bretter nebeneinander ölen und vergleichen',
        }),
        w('eins', 'hilfe', 'Nach der Fräse ein Gang mit 180', {
          m: 8.5,
          fix: 1.5,
          a: 7,
          kw: 1.4,
          vb: 0.35,
          nach: 'cnc',
          f: 'Rille und Fase nicht vergessen',
        }),
        w('breitband', 'maschine', 'Breitbandschleifer, Kanten von Hand', {
          m: 5,
          fix: 3,
          a: 1.5,
          r: 4,
          kw: 6,
          vb: 0.5,
          mit: [['ws-breitband', {}]],
          f: 'das Band läuft gerade und lässt Riefen quer zum Muster',
        }),
        w('arm', 'auto', 'Schleifteller am Greifarm', {
          m: 0.6,
          fix: 0.6,
          a: 5.5,
          r: 4,
          kw: 1.2,
          vb: 0.6,
          allein: true,
          neu: 'Versuch',
          mit: [['fert-arm', {}]],
          f: 'der Druck muss stimmen, sonst Mulden',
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
          vb: 0.3,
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
          fix: 2.5,
          w: 2 * TAG,
          p: 1,
          ganz: true,
          vb: 1.3,
          f: 'nasse Öllappen können sich selbst entzünden',
        }),
        w('spitzen', 'hilfe', 'Roller, auf Leisten mit Spitzen, beide Seiten in einem Gang', {
          da: true,
          m: 6,
          fix: 2,
          w: 2 * TAG,
          p: 48,
          vb: 1.2,
          eur: [60, 110],
          f: 'Überstand nach 20 Minuten abnehmen, auch unten',
        }),
        w('regal', 'hilfe', 'Roller und Trockenregal', {
          m: 6,
          fix: 2,
          w: 2 * TAG,
          p: 24,
          vb: 1.2,
          mit: [['ws-trockenregal', {}]],
          f: 'Überstand nach 20 Minuten abnehmen',
        }),
        w('tauch', 'maschine', 'Tauchbad, abtropfen, abwischen', {
          m: 2.4,
          fix: 1.8,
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
          fix: 0.6,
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
      wenn: B => !!B.gravur, // (V37: only who orders it gets it, so it is no part of every board)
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
      satz: 'Papier, Karton, Pflegeset und Zettel',
      je: 'stueck',
      wege: [
        w('hand', 'hand', 'Karton falten, einschlagen, kleben', { m: 6, vb: 1.6, f: 'Ecken stoßen sich' }),
        w('platz', 'hilfe', 'Packtisch, Karton in Passform', {
          m: 3,
          vb: 1.6,
          mit: [['ws-packtisch', {}]],
          f: 'eine Größe Karton je Brettgröße',
        }),
        w('arm', 'auto', 'Der Arm legt ein, der Mensch klebt zu', {
          m: 1.3,
          a: 1.5,
          kw: 0.2,
          vb: 1.6,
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
    fein: 'beim Feinschliff',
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
  const mitCnc = {
    zugabe: 3,
    format: 'cnc',
    'planen-o': 'cnc',
    rille: 'cnc',
    kante: 'cnc',
    'planen-u': 'cnc',
    schweizer: 'cnc',
  };
  const HEUTE = {
    zugabe: 3,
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
    fein: 'hand',
    raeuchern: 'kiste',
    oelen: 'lappen',
    gravur: 'laser',
    kontrolle: 'auge',
    verpacken: 'hand',
  };
  // ---- what makes it quicker without a new machine (Falko, 24.12.2026, 12:15), each for itself; wie: how it is done, in words for the one who does it. PLATZ: numbers of this
  // block, put in by the sheet – {n} its boards, {s} its cuts on the table saw, {r} centimetres left over, {q} how many side by side under the drum
  const TIPPS = [
    {
      id: 'serie',
      eur: [0, 0],
      name: 'Trommelschleifer: alle Bretter in einem Zug',
      wege: { 'planen-o': 'serie', 'planen-u': 'serie' },
      wie: 'Je Durchgang geht nur ein Zehntelmillimeter weg, das sind rund 15 Durchgänge je Seite. Also immer alle {n} Rohlinge zusammen: {q} nebeneinander, Stoß an Stoß, einer gibt hinein, einer nimmt ab. Die Höhe stellt ihr einmal für alle, und die Enden bleiben eben. Vorher mit dem Bleistift eine lange Schlangenlinie über jedes Brett: Ist sie überall weg, ist es plan, und kein Durchgang ist zu viel.',
    },
    {
      id: 'grob',
      eur: [15, 40],
      name: 'Vorn ein 40er Band, hinten das 80er',
      wege: { 'planen-o': 'grob', 'planen-u': 'grob' },
      ohne: { 'planen-o': 'serie', 'planen-u': 'serie' },
      wie: 'Mit zwei gleichen Bändern bleibt der zweiten Walze wenig zu tun. Grobes Korn nimmt mit derselben Kraft etwa doppelt so viel weg (geschätzt), das 80er dahinter glättet gleich nach. Gerechnet ist es für alle Rohlinge hintereinander, dann wechselt ihr die Bänder nur einmal je Block. Bänder gibt es als Rolle, den Zuschnitt nehmt ihr vom alten ab.',
    },
    // (the cause of it: „… und sind nicht immer ganz plan“, Falko, 24.12.2026, 14:06. What the band leaves crooked has to be ground away)
    {
      id: 'zugabe',
      eur: [15, 40],
      name: 'Gerader sägen, nur 2 mm zugeben',
      wege: { zugabe: 2 },
      wie: 'Was schief aus der Säge kommt, müsst ihr abschleifen. Ein scharfes, straff gespanntes Band, die Führung dicht am Block, langsam und gleichmäßig schieben, Harz und Leim zwischendurch vom Band wischen. Kommen die Rohlinge dann gerade heraus, reichen 2 mm mehr als das fertige Brett statt 3: ein Drittel weniger Durchgänge.{mehr}',
    },
    {
      id: 'gang',
      eur: [0, 0],
      name: 'Den 120er Gang macht die Trommel',
      wege: { schleifen: 'trommel' },
      wie: 'Wenn alle plan sind, die Bänder einmal wechseln: vorn 80, hinten 120, noch zwei Durchgänge. Von Hand bleiben nur die Kanten. Dann wässern und gleich mit 150 weiter.',
    },
    {
      id: 'block',
      eur: [0, 160],
      name: 'Den Block hobeln, nicht jedes Brett besäumen',
      wege: { format: 'hobel' },
      wie: 'Nach dem Pressen stehen nur zwei Seiten des Blocks uneben. Mit dem Elektrohobel längs glatt ziehen, das geht mit der Faser und reißt nicht aus. Die Säge schneidet davon Bretter mit fertigen Seiten ab: zwei Flächen statt {s} Schnitte. Runde Ecken fräst ihr gleich am Block, viermal 80 cm.',
    },
    {
      id: 'rahmen',
      eur: [20, 50],
      name: 'Saftrille: Schablone als Rahmen',
      wege: { rille: 'rahmen' },
      wie: 'Ein Rahmen aus 12-mm-Platte, innen die Führung für die Fräse, unten vier Anschläge in Brettgröße. Er fällt über das Brett und sitzt von selbst: kein Ausrichten, keine Zwingen. Für jede Größe einen.',
    },
    {
      id: 'fein',
      eur: [0, 0],
      name: 'Bei 240 aufhören',
      wege: { fein: 'kurz' },
      wie: 'Unter Öl sieht man den Unterschied zu 320 kaum, und je feiner die Fläche, desto weniger Öl nimmt sie auf. Probiert es an zwei Brettern nebeneinander aus.',
    },
    {
      id: 'schraeg',
      eur: [10, 30],
      name: 'Schweizer Kante: alle hintereinander',
      wege: { schweizer: 'serie' },
      wie: 'Das Blatt einmal schräg stellen, dann alle {n} Bretter in einer Schiebelade mit Anschlag, viermal drehen und schieben. Das Einstellen fällt nur einmal an.',
    },
    {
      id: 'spitzen',
      eur: [60, 110],
      name: 'Wässern und ölen auf Spitzen',
      wege: { waessern: 'spitzen', oelen: 'spitzen' },
      wie: 'Leisten mit Schrauben von unten, in einem Gestell übereinander: Die Bretter liegen auf den Spitzen. So sprüht, rollt und wischt ihr beide Seiten in einem Gang, und ein ganzer Block trocknet auf einem Quadratmeter statt verteilt auf Bänken und Paletten.',
    },
    // (with the layout of the shop in V34, among the steps since V35)
    {
      id: 'packen',
      eur: [120, 320],
      name: 'Ein Platz zum Prüfen und Packen',
      wege: { kontrolle: 'lehre', verpacken: 'platz' },
      wie: 'Ein Anschlag mit den drei Brettmaßen zeigt sofort, ob es passt. Eine Lampe flach von der Seite zeigt jeden Schleifkringel. Daneben die drei Kartongrößen gefaltet, Papier, Pflegezettel und Klebeband, alles im Griff. Dann alle Bretter hintereinander.',
    },
    {
      id: 'klotz',
      eur: [5, 15],
      name: 'Den Rest auf einen Klotz schrauben',
      wege: { saegen: 'klotz' },
      wie: 'Tiefer als fünf Zentimeter über der Schiene kommt das Band nicht, {r} cm Block bleiben übrig. Einen Holzklotz von unten anschrauben, noch einmal einspannen, weitersägen.',
    },
    {
      id: 'presse',
      gut: 'hält besser', // (what it is for: it spares next to no minutes)
      eur: [330, 410],
      name: 'Pressrahmen statt Zwingen',
      wege: { leimen: 'rahmen' },
      wie: 'Spart kaum Zeit, aber der Leim bekommt überall genug Druck. Für 65 € helfen schon Kanthölzer längs unter euren kleinen Balken. Beides steht unten bei „Pressen“, mit Bild und Einkaufsliste.',
    },
  ];
  const SCHNELL = Object.assign({}, HEUTE, ...TIPPS.map(t => t.wege));
  const FRAESE = Object.assign({}, mitCnc, { wenden: 'anschlag', schleifen: 'zwei', fein: 'eins' });
  // ---- what a new machine would take over, on top of the ways one has now
  const NEU = [
    {
      id: 'fraese',
      name: 'Portalfräse mit Werkzeugwechsler',
      wege: FRAESE,
      wie: 'Sie besäumt, plant beide Seiten, zieht Rille und Kanten und wechselt ihre Werkzeuge selbst. Ihr legt den Rohling an den Anschlag, tippt die Maße ein und wendet einmal.',
    },
    {
      id: 'lohn',
      eur: [0, 0],
      je: 'rund 3 € je Brett, nichts zu kaufen',
      name: 'Planschleifen beim Tischler',
      wege: { 'planen-o': 'lohn', 'planen-u': 'lohn' },
      wie: 'Ein Breitbandschleifer hat zehnmal so viel Kraft und schafft alle Bretter eines Blocks in etwa einer halben Stunde. Fahrt und Laden sind mitgerechnet, der Preis ist geschätzt. Lohnt sich, wenn mehrere Blöcke auf einmal fertig sind.',
    },
    {
      id: 'breitband',
      name: 'Breitbandschleifer',
      wege: { 'planen-o': 'breitband', 'planen-u': 'breitband', schleifen: 'breitband', fein: 'breitband' },
      wie: 'Schleift jedes Brett in wenigen Durchgängen plan und fein. Er braucht 400 Volt und viel Druckluft, läuft also nicht an eurem Stromerzeuger.',
    },
    {
      id: 'tisch',
      eur: [250, 700],
      name: 'Frästisch für Rille und Kante',
      wege: { rille: 'tisch', kante: 'tisch' },
      wie: 'Der Fräser sitzt unter der Platte, das Brett liegt darauf und fährt an Anschlägen entlang: vier Stopps für die Saftrille, danach die Kanten. Keine Schablone, keine Zwingen.',
    },
    {
      id: 'hub',
      eur: [180, 420],
      name: 'Hubtisch an der Säge',
      wege: { saegen: 'hub' },
      wie: 'Der Tisch trägt den Block auf Höhe der Schienen und lässt ihn hinübergleiten. So legt ihn einer allein ein und spannt um, und auch der Rest auf dem Klotz wird noch zu Brettern.',
    },
    // (only with the frame: the clamps of today would be set while the glue already grows thick)
    {
      id: 'walze',
      eur: [60, 140],
      name: 'Leimgerät mit Walze',
      wege: { leimen: 'geraet' },
      ohne: { leimen: 'rahmen' },
      wie: 'Der Leim läuft aus dem Behälter über die Walze gleichmäßig auf die Platte, in einem Zug statt mit Rolle und Eimer. Nach jedem Block auswaschen.',
    },
  ];
  const STUFEN = [
    {
      id: 'heute',
      name: 'Heute',
      satz: 'Zwingen, Blockbandsäge, Tischkreissäge, Trommelschleifer, Kantenfräse mit Schablone, Exzenterschleifer.',
      wege: HEUTE,
    },
    {
      id: 'schnell',
      name: 'Schneller',
      satz: 'Dieselben Maschinen, aber alle Bretter eines Blocks hintereinander, dazu ein paar Vorrichtungen.',
      wege: SCHNELL,
    },
    {
      id: 'halb',
      name: 'Mit Fräse',
      satz: 'Der Rohling kommt von der Säge in die Fräse: Sie besäumt, plant, zieht Rille und Kanten und wechselt ihre Werkzeuge selbst. Ihr legt ein und wendet einmal.',
      wege: Object.assign({}, FRAESE, {
        platten: 'wagen',
        leimen: 'geraet',
        saegen: 'hub',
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
        fein: 'eins',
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
        fein: 'arm',
        raeuchern: 'schrank',
        oelen: 'arm',
        gravur: 'arm',
        kontrolle: 'kamera',
        verpacken: 'arm',
      }),
    },
  ];
  // ---- „Heute“ goes along with what they have by now (Falko, 24.12.2026, 17:17: „… erstmal digital beobachten …, wie wir heute herstellen und dann Stück für Stück uns
  // verbessern mit neuen Geräten“): ids of the proposals taken over, in that order. „Schneller“ then is today plus what is still open; a step a new machine has taken
  // over stays with it. No ids: the way of December 2026
  function stand(ids = []) {
    const alle = [...TIPPS, ...NEU],
      hat = ids.map(id => alle.find(t => t.id === id)).filter(Boolean),
      neu = new Set(hat.filter(t => NEU.includes(t)).flatMap(t => Object.keys(t.wege)));
    STUFEN[0].wege = Object.assign({}, HEUTE, ...hat.map(t => t.wege));
    STUFEN[1].wege = Object.assign({}, STUFEN[0].wege, ...TIPPS.filter(t => !Object.keys(t.wege).some(k => neu.has(k))).map(t => t.wege)); // prettier-ignore
    return STUFEN[0].wege;
  }
  return { SCHRITTE, BEI, GRUPPEN, STUFEN, TIPPS, NEU, ANFANG: HEUTE, stand, mitCnc };
})();
if (typeof window !== 'undefined') window.FWEGE = FWEGE;
