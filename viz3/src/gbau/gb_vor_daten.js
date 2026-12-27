// ===================== V43: the proposals for garden and workshop (GBVORDAT, pure) =====================
// What Claude proposed on 25.12.2026 („44 Vorschläge für Garten und Werkstatt Ratscher“), as far as one can see it in the garden, and what Falko answered (12:01): the garage goes to the back
// as a further room of the workshop, its slab is free for something new. The recipes are carried out by gb_vor.js – coordinates of the garden's drawing: x to the right, y up, the slab of the
// garage 0 … 4 × 0 … 4, the brook in the north, the workshop −5.6 … 1.2 × −40.5 … −38 at the southern fence (v51); w is where a thing looks (0 up, 90 right, 180 down, 270 left, towards the evening sun).
//   id, kap (its chapter), nr (its number in the list of the 25th), name, kurz (under its name in the list), satz (what one sees), bringt [2 … 3 short lines], acht (what to look out for),
//   dazu [€ from, to, what] what the planner's own list does not know (a move, loose things) – everything else is priced by that list, so that window and bar say the same –, arbeit;
//   var [{ id, name, satz? }] forms to choose from; mit [ids] what it is built on; stimmung: the light it is shown in (gg/gg_stimmung.js) or 'regen', uhr: at this hour of that day; tor: the garage's gate stands open; blick [{ name, v: [x, y, z, distance, height °, from where °] | f: [x, y, looks to °, pitch °] }], or a function of the variant; baue(K, variant)
//   alle: [[id, variant]] all of it together
export const GBVORDAT = (() => {
  const KAPITEL = [
    ['alles', ''],
    ['platz', 'Garage und Platte'],
    ['garten', 'Garten und Bach'],
    ['sitzen', 'Sitzen, Licht, Wetter'],
    ['werk', 'Werkhof'],
    ['bild', 'Aussehen'],
  ];
  // the covered way between the workshop's annex and the garage: one roof line with it, clear sheets, slabs on the ground
  const DURCHGANG = { w: 2.5, d: 2.6, h: 2.1, dach: 'pult', neig: 6, ueb: 0.1, zu: 'einzeln', sv: 'offen', sh: 'platten', sl: 'offen', sr: 'offen', licht: 'ganz', boden: 'platten' }; // prettier-ignore
  // (v51: behind the workshop there is no room any more, the fence runs there. The third way is a wing on the western side of the yard; and what was kept before is known by ALT, gg/gg_vor.js)
  const GARAGE = { neben: [4.35, -40, 0], gang: [5.95, -40, 0], fluegel: [-10.5, -33.9, 90] },
    ALT = { neben: [4.35, -28, 0], gang: [5.95, -28, 0], hinter: [-0.9, -31.6, 90] };
  // from the garage's own corner (its door looks up) to the drawing
  const inGarage = v => {
    const [mx, my, h] = GARAGE[v] || GARAGE.neben,
      a = (h * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    return (x, y, w) => [mx + (x - 2) * c + (y - 2) * s, my - (x - 2) * s + (y - 2) * c, w + h];
  };
  const LISTE = [
    {
      id: 'alles',
      kap: 'alles',
      name: 'Alles zusammen',
      kurz: 'Euer Garten in ein paar Jahren',
      satz: 'So könnte euer Garten aussehen, wenn alles kommt: Die Garage steht hinten an der Werkstatt, auf der Platte ein kleines Haus, dazwischen Blumenwiese mit gemähten Wegen.',
      bringt: [
        'Vier Gartenräume statt einer Wiese mit Hütten',
        'Der Werkhof liegt hinter einer Hecke',
        'Jeder Teil geht auch für sich',
      ],
      acht: 'Das ist ein Bild für mehrere Jahre. Neue Bauten vorher beim Bauamt fragen.',
      alle: [
        ['farben'],
        ['garage'],
        ['werkraum'],
        ['platte', 'haus'],
        ['raeume'],
        ['wiese'],
        ['abend'],
        ['bach'],
        ['regen'],
        ['pause'],
        ['technik'],
        ['licht'],
      ],
      blick: [
        { name: 'Von oben', v: [-1, -7, 0, 50, 42, 215] },
        { name: 'Vom Tor', f: [1.9, 20.4, 188, -3] },
        { name: 'Vom Haus', f: [-3.4, 5.6, 190, -3] },
        { name: 'Am Werkhof', f: [-0.8, -27.4, 178, -3] },
      ],
    },
    // ---------------------------------------------------------------- the garage and its slab ----------------------------------------------------------------
    {
      id: 'garage',
      kap: 'platz',
      nr: 13,
      name: 'Garage an die Werkstatt',
      satz: 'Die Garage zieht nach hinten und wird ein zusätzlicher Raum der Werkstatt. Die Betonplatte in der Mitte ist danach frei.',
      bringt: ['Ein trockener, abschließbarer Raum gleich neben den Maschinen', 'Der beste Platz im Garten wird frei'],
      kurz: 'Ein Raum mehr, die Platte wird frei',
      acht: 'Darunter kommen Gehwegplatten auf Splitt, kein Beton. So lässt sie sich wieder abbauen.',
      dazu: [390, 1060, 'die Gehwegplatten unter der Garage'],
      arbeit: 'Drei Tage zu viert: abbauen, Boden legen, aufstellen.',
      var: [
        {
          id: 'neben',
          name: 'Daneben',
          satz: 'In einer Reihe mit der Werkstatt, Tore zum Hof. Ein guter Meter bleibt frei, dort steht man am Trommelschleifer.',
        },
        {
          id: 'gang',
          name: 'Mit Durchgang',
          satz: 'Dazwischen ein Dach mit hellen Platten, 2,5 m breit. Trommelschleifer und Rollwagen stehen dann ganz im Trockenen.',
        },
        {
          id: 'fluegel',
          name: 'Als Flügel',
          satz: 'An der Westseite des Hofs, das Tor zur Säge. Kein Ast über dem Dach und Schutz vor dem Westwind. Dafür sind es ein paar Meter mehr.',
        },
      ],
      blick: v =>
        v === 'fluegel'
          ? [
              { name: 'Vom Hof', v: [-6.2, -36.2, 0.8, 16, 24, 40] },
              { name: 'Von oben', v: [-5, -36.4, 0, 22, 62, 20] },
              { name: 'Zu Fuß', f: [-2.4, -28.6, 214, -4] },
              { name: 'Die freie Platte', v: [2, 2, 0.4, 15, 32, 205] },
            ]
          : [
              { name: 'Vom Hof', v: [0.8, -38.8, 0.8, 14.5, 20, 342] },
              { name: 'Von oben', v: [1, -39.4, 0, 21, 62, 340] },
              { name: 'Zu Fuß', f: [-1.6, -31.4, 158, -4] },
              { name: 'Die freie Platte', v: [2, 2, 0.4, 15, 32, 205] },
            ],
      baue(K, v) {
        K.garage(...GARAGE[v]);
        if (v !== 'fluegel') K.raeumt('h:kram'); // (tarpaulins, sacks and rubble beside the annex: they can only go)
        if (v === 'gang') K.fest('werkschuppen', 2.65, -39.3, 0, DURCHGANG);
      },
    },
    {
      id: 'werkraum',
      kap: 'platz',
      nr: 15,
      name: 'Garage als sauberer Raum',
      kurz: 'Ölen, trocknen, packen ohne Staub',
      satz: 'Regale, Mäher und Gartengeräte ziehen in einen kleinen Schuppen. In der Garage wird geölt, getrocknet und gepackt, weit weg vom Staub.',
      bringt: [
        'Kein Staub im frischen Öl',
        'Fertige Bretter liegen trocken und hinter Schloss',
        'Leim und Öl haben einen festen Platz',
      ],
      acht: 'Blech hält keinen Frost ab. Leim im Winter mit nach Hause nehmen, Öllappen in den Blecheimer vor die Tür.',
      arbeit: 'Ein Wochenende zu zweit.',
      mit: ['garage'],
      tor: true,
      blick: (v, da) => {
        const G = inGarage(da.garage),
          [x, y, w] = G(2, 6.4, 180),
          [x2, y2, w2] = G(1.55, 3.5, 176);
        return [
          { name: 'Durchs Tor', f: [x, y, w, -5] },
          { name: 'Drinnen', f: [x2, y2, w2, -9] },
          { name: 'Von oben', v: [...G(2, 2, 0).slice(0, 2), 0.8, 14, 24, da.garage === 'fluegel' ? 100 : 342] },
        ];
      },
      baue(K, v, da = {}) {
        const G = inGarage(da.garage);
        K.frei();
        // the wide wall opposite the gate: oil and what dries; right: packing; left: the finished boards
        K.fest('fert-oeltisch', ...G(1.75, 0.52, 0), { mit: 'regal' });
        K.fest('ws-packtisch', ...G(3.42, 2.35, 270), { l: 1.6 });
        K.fest('ws-trockenregal', ...G(0.42, 1.95, 90), { boeden: 12 });
        // the tin for the oily rags stands outside, the garden's own tools in a shed near the houses
        const [x, y, w] = G(4.35, 4.35, 0);
        K.stell(['zinkeimer'], x, y, w);
        K.fest('schuppen', 8.75, -8.2, 270, { w: 2, d: 1.3 });
      },
    },
    {
      id: 'platte',
      kap: 'platz',
      nr: 0,
      name: 'Was auf die freie Platte passt',
      kurz: 'Sechs Ideen für vier mal vier Meter',
      satz: 'Vier mal vier Meter Beton in der Mitte des Gartens, mit Blick nach Westen. Hier sind sechs Ideen dafür.',
      bringt: ['Das Fundament ist schon da', 'Abendsonne und Weitblick'],
      acht: 'Der Garten ist kein Baugrundstück. Vor jedem neuen Haus beim Bauamt fragen, auch auf der alten Platte.',
      arbeit: '',
      mit: ['garage'],
      var: [
        { id: 'haus', name: 'Kleines Haus', satz: 'Lesen, arbeiten, schlafen: ein Raum mit Veranda zur Abendsonne.' },
        { id: 'terrasse', name: 'Terrasse', satz: 'Pergola, langer Tisch, Töpfe. Das Einfachste und schnell gebaut.' },
        { id: 'kueche', name: 'Sommerküche', satz: 'Kochen und essen unter einem Dach, auch bei Regen.' },
        { id: 'glas', name: 'Glashaus', satz: 'Tomaten, Zitronen und zwei Stühle, im März schon warm.' },
        { id: 'sauna', name: 'Sauna', satz: 'Mit Ruheveranda nach Westen, die Dusche gleich daneben.' },
        {
          id: 'tee',
          name: 'Teehaus',
          satz: 'Schiebewände auf drei Seiten, Umgang, tiefes Dach. Euer Pavillon in klein.',
        },
      ],
      blick: [
        { name: 'Von Westen', v: [2, 2, 1, 12.5, 17, 252] },
        { name: 'Von Süden', v: [2, 2, 1, 14, 20, 205] },
        { name: 'Zu Fuß', f: [-4.4, 0.4, 74, -1] },
        { name: 'Blick von dort', f: [0.5, 2, 262, -4] },
      ],
      baue(K, v) {
        if (v === 'terrasse') {
          K.fest('pergola', 2.05, 2, 270, { w: 3.9, d: 3.7, h: 2.4 });
          K.stell(['terrakotta-gruppe', 'lorbeer'], -0.45, 4.5, 250);
          K.stell(['olive', 'zitrone'], -0.4, -0.45, 290);
          K.stell(['laterne-haken'], -0.55, 2.1, 270);
        } else if (v === 'haus') {
          K.fest('laube-veranda', 2.75, 2, 270, {
            w: 3.9,
            d: 2.5,
            veranda: 1.5,
            farbe: 'natur',
            tuer: 'glas',
            fenster: 'zwei',
          });
          K.stell(['strauss-wiese', 'geranien'], -0.7, 3.9, 270);
        } else if (v === 'kueche') {
          K.fest('sitzpavillon', 2, 2, 270, { w: 3.9, d: 3.9, h: 2.3 });
          K.fest('hirnkueche', 2, 4.85, 180, { feuer: 'gas', regal: 'mit' });
          K.stell(['kraeuterkisten', 'kraeuter'], 4.55, 3.2, 90);
        } else if (v === 'glas') {
          K.fest('orangerie', 2, 2.45, 180, { w: 3.9, d: 2.9 });
          K.stell(['gartenstuhl', 'holzstuhl'], 1.2, 0.4, 200);
          K.stell(['beistelltisch'], 1.95, 0.35, 180);
          K.stell(['gartenstuhl', 'holzstuhl'], 2.7, 0.4, 160);
          K.stell(['zitrone', 'olive'], -0.45, 0.2, 200);
        } else if (v === 'sauna') {
          K.fest('sauna-veranda', 2.9, 1.45, 270, { w: 2.7, d: 2.2, veranda: 1.8 });
          K.fest('dusche', 3.2, 3.45, 180, {});
          K.stell(['zinkwannenteich', 'holzbottich'], -1.3, 3.6, 270);
          K.stell(['sonnenliege', 'liegestuhl'], -1.7, 0.4, 265);
        } else {
          K.fest('teehaus', 2, 2, 270, {});
        }
      },
    },
    // ---------------------------------------------------------------- garden and brook ----------------------------------------------------------------
    {
      id: 'wiese',
      kap: 'garten',
      nr: 17,
      name: 'Wiese mit gemähten Wegen',
      kurz: 'Weniger mähen, mehr Blüten',
      satz: 'Gemäht werden nur die Wege und Plätze, der Rest blüht und wird zweimal im Jahr geschnitten.',
      bringt: [
        'Etwa die Hälfte weniger zu mähen',
        'Blüten, Falter und Bienen den ganzen Sommer',
        'Kostet nichts: einfach wachsen lassen',
      ],
      acht: 'Im ersten Jahr sieht es noch nach hohem Gras aus. Schnittgut immer wegtragen, dann kommen die Blumen.',
      frei: true, // (nothing has to be bought for it, whatever the list says for seed)
      arbeit: 'Zweimal im Jahr ein halber Tag mit Sense oder Balkenmäher.',
      blick: [
        { name: 'Von oben', v: [-1.5, -9, 0, 28, 50, 204] },
        { name: 'Zu Fuß', f: [0.2, -1.5, 181, -8] },
        { name: 'Von der Bank', f: [-10.0, -11.7, 78, -5] },
      ],
      baue(K) {
        const W = (P, art) => K.form('wiese-frei', P, { wiese: art }, 0, true, { kern: true });
        W([[-5.2, -2.2], [-2.0, -2.2], [-1.0, -3.6], [-1.6, -4.7], [-3.6, -4.9], [-4.3, -7.2], [-4.2, -10.4], [-1.4, -11.0], [-0.9, -13.0], [-2.2, -15.9], [-6.0, -15.6], [-7.7, -13.4], [-7.5, -9.6], [-6.7, -5.6]], 'margerite'); // prettier-ignore
        W([[-10.5, -1.4], [-9.0, -2.0], [-8.7, -5.0], [-10.2, -8.3], [-12.0, -9.6], [-12.6, -11.8], [-11.6, -14.2], [-11.2, -16.0], [-12.0, -16.8], [-13.4, -16.6], [-13.8, -12.5], [-13.6, -9.8], [-12.4, -5.0]], 'hoch'); // prettier-ignore
        W(
          [
            [1.7, -1.6],
            [4.9, -1.9],
            [5.1, -4.9],
            [3.7, -6.5],
            [1.5, -6.3],
            [1.0, -4.0],
          ],
          'bunt'
        );
        W([[3.9, -8.2], [4.5, -10.0], [4.4, -13.4], [3.2, -16.9], [1.2, -17.4], [0.8, -14.2], [1.5, -10.7], [3.1, -10.0]], 'bunt'); // prettier-ignore
        W([[6.9, -10.0], [8.3, -9.9], [8.5, -10.8], [9.3, -12.3], [9.8, -15.0], [9.2, -17.6], [6.5, -17.3], [5.7, -15.2], [6.5, -11.6]], 'hoch'); // prettier-ignore
        // mown: the way to the workshop, a round way to the west with a seat, a short one to the east
        const M = P => K.weg(P, 1.15, 'gras', 'weich', { kern: true });
        M([[0.2, -1.0], [0.0, -4.0], [0.1, -8.0], [0.0, -11.0], [-0.1, -13.5], [-0.5, -16.5], [-0.9, -19.0]]); // prettier-ignore
        M([[-7.6, -0.6], [-8.0, -3.2], [-8.4, -6.6], [-9.5, -9.6], [-10.2, -12.0], [-9.2, -15.4], [-6.4, -16.9], [-2.6, -17.6], [-1.2, -18.0]]); // prettier-ignore
        M([[0.9, -7.3], [3.2, -7.4], [5.1, -8.8], [5.3, -12.0], [4.9, -15.4], [3.4, -18.0], [0.4, -18.4]]); // prettier-ignore
        // the widest place of the round way: a trunk to sit on, looking into the meadow and to the west
        K.stell(['stammbank', 'halbstammbank'], -10.35, -11.9, 80);
        K.stell(['insektenhaus', 'vogeltraenke'], -8.75, -12.9, 20);
      },
    },
    {
      id: 'raeume',
      kap: 'garten',
      nr: 18,
      name: 'Vier Gartenräume',
      kurz: 'Eine Hecke vor dem Werkhof',
      satz: 'Ankommen am Tor, wohnen zwischen den Häusern, dahinter die Wiese und hinter einer Wildobsthecke der Werkhof. Ein Rosenbogen führt hindurch.',
      bringt: [
        'Vom Feuerplatz schaut ihr auf Grün statt auf Maschinen',
        'Hagebutten, Schlehen und Vogelnester',
        'Die Hecke schluckt Staub',
      ],
      acht: 'Wildgehölze wurzelnackt im November pflanzen, dann kosten sie zwei bis vier Euro das Stück.',
      arbeit: 'Ein Wochenende im Herbst.',
      blick: [
        { name: 'Von oben', v: [-1, -9, 0, 42, 46, 205] },
        { name: 'Durch den Bogen', f: [-0.7, -14.2, 182, -3] },
        { name: 'Vom Feuerplatz', f: [-3.4, 8.4, 188, -2] },
      ],
      baue(K) {
        const H = (P, art, b) => K.form('hecke-frei', P, { hecke: art, h: art === 'wild' ? 1.9 : 0.6 }, b, false);
        H([[-12.9, -18.3], [-9.6, -18.4], [-5.8, -18.7], [-2.7, -19.3]], 'wild', 1.5); // prettier-ignore
        H([[0.9, -19.4], [4.0, -18.9], [7.2, -19.2], [9.7, -20.4]], 'wild', 1.5); // prettier-ignore
        K.fest('rosenbogen', -0.9, -19.4, 0, { w: 1.7 });
        // the dwelling's southern edge: a low border one looks over
        K.beet([[-7.6, -0.4], [-4.6, -0.5], [-1.9, -0.2], [-1.7, -1.3], [-4.6, -1.6], [-7.4, -1.5]], 'stauden', 'weich', { kern: true }); // prettier-ignore
        // … and lavender beside the way in
        H(
          [
            [-0.1, 17.9],
            [-0.4, 19.4],
            [0.0, 21.0],
          ],
          'lavendel',
          0.6
        );
        K.schild(1.6, 20.4, 'Ankommen', 3.2);
        K.schild(-2.6, 7.2, 'Wohnen', 3.6);
        K.schild(-0.6, -9.4, 'Wiese', 2.6);
        K.schild(-2.0, -30.4, 'Werkhof', 3.4);
      },
    },
    {
      id: 'bach',
      kap: 'garten',
      nr: 20,
      name: 'Am Bach sitzen',
      kurz: 'Ein halber Stamm unter der Weide',
      satz: 'Eine Bank aus einem halben Stamm unter der Weide, flache Steine bis ans Wasser. Die alten Platten kommen weg, dort blüht es.',
      bringt: ['Der kühlste Platz im Sommer', 'Braucht nur einen Stamm und ein paar Steine'],
      acht: 'In den zehn Metern am Bach nur, was kein Hochwasser fortträgt. Nichts davon festbetonieren.',
      arbeit: 'Ein Tag zu zweit.',
      blick: [
        { name: 'Zu Fuß', f: [-3.5, 22.4, 20, -9] },
        { name: 'Von der Bank', f: [-2.9, 25.7, 24, -14] },
        { name: 'Von oben', v: [-2.8, 25.4, 0, 10, 42, 172] },
      ],
      baue(K) {
        K.raeumt('h:terrasse');
        K.ecke('bachbank', -2.9, 25.9, 22, { g: 1, k: 1 });
      },
    },
    {
      id: 'abend',
      kap: 'garten',
      nr: 19,
      name: 'Platz für den Sonnenuntergang',
      kurz: 'Wo die Sonne frei untergeht',
      satz: 'Eine Bank am Westrand, genau dort, wo die Sonne an den meisten Abenden frei untergeht. Die drei Linien zeigen, wo sie im Juni, im September und im Dezember verschwindet.',
      bringt: ['Die letzte halbe Stunde des Tages', 'Kein Dach und kein Ast steht davor'],
      acht: 'Nichts Hohes westlich davon pflanzen.',
      dazu: [60, 180, 'Bank und Laterne'],
      arbeit: 'Ein Nachmittag.',
      stimmung: 'abend',
      blick: [
        { name: 'Von der Bank', f: [-7.9, 1.7, 262, 0] },
        { name: 'Zu Fuß', f: [-4.6, 3.4, 252, -4] },
        { name: 'Von oben', v: [-10.5, 1.4, 0, 16, 34, 74] },
      ],
      baue(K) {
        K.ecke('abendbank', -8.3, 1.7, 268, { g: 1, k: 2 });
        // where the sun goes down in the drawing (true north lies 20.5° to the left of up): 21 June 311°, 23 September 270°, 21 December 230° true
        for (const [a, t] of [
          [290, '21. Juni'],
          [249, '23. September'],
          [209, '21. Dezember'],
        ]) {
          const r = (a * Math.PI) / 180,
            s = Math.sin(r),
            c = Math.cos(r);
          K.strahl([-9.1 + s * 1.6, 1.7 + c * 1.6], [-9.1 + s * 9, 1.7 + c * 9], t);
        }
      },
    },
    // ---------------------------------------------------------------- sitting, light, weather ----------------------------------------------------------------
    {
      id: 'regen',
      kap: 'sitzen',
      nr: 29,
      name: 'Regenplatz mit Blick zum Bach',
      kurz: 'Trocken sitzen, drei mal drei Meter',
      satz: 'Ein Dach auf vier Pfosten, drei mal drei Meter. Hört hin, wie der Regen darauf trommelt.',
      bringt: ['Ein nasser Samstag ist nicht verloren', 'Im August der beste Schatten'],
      acht: 'Auf Punktfundamente oder Erdschrauben stellen, dann bleibt nichts im Boden. Vorher beim Bauamt fragen.',
      arbeit: 'Zwei Wochenenden zu zweit.',
      stimmung: 'regen',
      blick: [
        { name: 'Zu Fuß', f: [-1.6, 18.6, 292, -2] },
        { name: 'Von oben', v: [-5.4, 20.4, 0.8, 13, 24, 128] },
        { name: 'Darunter', f: [-5.5, 19.4, 20, -3] },
      ],
      baue(K) {
        K.bau(['sitzpavillon'], -5.5, 20.3, 20, { w: 3, d: 3, h: 2.2 }, { kern: true });
        K.stell(['regentonne', 'holzfass'], -3.4, 18.9, 110);
        K.stell(['laternen-gruppe', 'laterne'], -7.5, 21.6, 20);
      },
    },
    {
      id: 'licht',
      kap: 'sitzen',
      nr: 30,
      name: 'Feierabendweg',
      kurz: 'Laternen vom Tor bis zur Werkstatt',
      satz: 'Warmes, niedriges Licht vom Tor über den Wohnplatz bis zur Werkstatt. Jede Laterne zeigt nur bis zur nächsten.',
      bringt: ['Abends ohne Taschenlampe', 'Der Himmel bleibt dunkel genug für Sterne'],
      acht: 'Solarleuchten mit Bewegungsmelder nehmen, dann brennt nachts nichts umsonst und Insekten bleiben verschont.',
      dazu: [125, 285, 'sechzehn Solarlaternen'],
      arbeit: 'Eine Stunde.',
      stimmung: 'lampen',
      uhr: 21.75,
      blick: [
        { name: 'Zu Fuß', f: [0.1, 1.4, 183, -5] },
        { name: 'Am Tor', f: [2.2, 20.2, 188, -5] },
        { name: 'Von oben', v: [-0.5, -4, 0, 34, 40, 200] },
        { name: 'An der Werkstatt', f: [-0.6, -26.8, 184, -4] },
      ],
      baue(K) {
        const L = [[0.9, 19.0, 90], [3.2, 16.4, 270], [0.9, 13.2, 90], [3.6, 9.0, 250], [1.2, 6.9, 110], [-1.1, 2.4, 90], [-0.8, -1.6, 90], [0.4, -5.6, 260], [-0.5, -9.9, 90], [0.3, -13.9, 270], [-2.1, -17.0, 90], [0.2, -21.4, 270], [-2.2, -25.4, 90], [0.1, -29.4, 270], [-3.9, -33.2, 120]]; // prettier-ignore
        for (const [x, y, w] of L) K.stell(['laterne-haken', 'laterne'], x, y, w);
        K.stell(['laternen-gruppe', 'laterne'], -2.6, 11.9, 200);
      },
    },
    {
      id: 'winter',
      kap: 'sitzen',
      nr: 32,
      name: 'Ein Winterabend',
      kurz: 'Schnee, Feuer, Licht im Fenster',
      satz: 'Schnee, Feuer, Licht in den Fenstern. So sieht es aus, wenn ihr im Januar kommt.',
      bringt: ['Zeigt, wo im Winter ein Platz fehlt', 'Wie warm es drinnen wird, steht beim Haus unter „Wärme“'],
      acht: 'Vor dem ersten Frost Wasser ablassen: Pumpe, Schläuche, Tanks.',
      dazu: [100, 250, 'Feuerkorb und Stühle'],
      arbeit: 'Ein Nachmittag.',
      stimmung: 'schnee',
      uhr: 16.75,
      blick: [
        { name: 'Zu Fuß', f: [-9.2, 4.0, 74, -6] },
        { name: 'Vom Bungalow', f: [2.6, 8.8, 246, -6] },
        { name: 'Von oben', v: [-3.4, 6.4, 0.5, 17, 28, 236] },
      ],
      baue(K) {
        K.ecke('winter', -4.6, 5.4, 270, { g: 1, k: 5 }); // (k 5: bulbs on the string)
      },
    },
    // ---------------------------------------------------------------- the working yard ----------------------------------------------------------------
    {
      id: 'pause',
      kap: 'werk',
      nr: 31,
      name: 'Bank am Werkhof',
      kurz: 'Kaffee unter dem Apfelbaum',
      satz: 'Tisch und Kaffee unter dem Apfelbaum, auf Hirnholz aus euren eigenen Resten.',
      bringt: ['Pause, ohne den Block aus den Augen zu lassen', 'Der Wind kommt meist von Westen, der Staub zieht weg'],
      acht: 'Nicht in den Weg des Rollwagens stellen.',
      arbeit: 'Ein Tag, aus eigenem Holz.',
      blick: [
        { name: 'Zu Fuß', f: [-3.2, -19.4, 236, -9] },
        { name: 'Von oben', v: [-4.8, -22.6, 0.5, 12, 34, 62] },
        { name: 'Von der Bank', f: [-6.6, -20.9, 136, -7] },
      ],
      baue(K) {
        K.bau(['hirnplatz'], -6.0, -21.4, 45, { w: 3.4, d: 2.9 }, { boden: true });
        K.bau(['halbstammbank'], -6.75, -20.75, 136, { lehne: 'mit' }, { kern: true });
        K.bau(['stirntisch'], -5.95, -21.6, 136, {}, { kern: true });
        K.bau(['drechselhocker'], -5.0, -21.3, 250, {});
        K.bau(['drechselhocker'], -6.0, -22.55, 10, { profil: 'sanduhr' });
      },
    },
    {
      id: 'technik',
      kap: 'werk',
      nr: 4,
      name: 'Technik verkleiden',
      kurz: 'Lamellen vor Tank und Stromerzeuger',
      satz: 'Lamellen vor Stromerzeuger und Holzstapel, ein Geflecht um den Tank am Gewächshaus. Dahinter bleibt alles, wo es ist.',
      bringt: ['Der erste Blick auf die Werkstatt wird schön', 'Ein bisschen leiser wird es auch'],
      acht: 'Vor dem Auspuff einen Meter Luft lassen und oben offen halten.',
      arbeit: 'Ein Tag.',
      blick: [
        { name: 'Vom Hof', f: [-4.6, -32.6, 214, -4] },
        { name: 'Von oben', v: [-7.4, -38.8, 0.6, 10, 46, 62] },
        { name: 'Am Gewächshaus', f: [5.2, 1.4, 104, -7] },
      ],
      baue(K) {
        const Z = (P, o) => K.form('zaun-frei', P, o, 0.2, false);
        Z([[-10.1, -40.2], [-10.1, -37.95, 1], [-6.85, -37.95]], { zaun: 'sichtschutz', h: 1.6, holz: 'neu', ranke: 'waldrebe' }); // prettier-ignore
        Z(
          [
            [7.72, 0.42],
            [7.72, 1.3, 1],
            [8.5, 1.3],
          ],
          { zaun: 'haselzaun', h: 1.1 }
        );
      },
    },
    // ---------------------------------------------------------------- how it looks ----------------------------------------------------------------
    {
      id: 'farben',
      kap: 'bild',
      nr: 1,
      name: 'Eine Farbe für alle Häuser',
      kurz: 'Grün, Silbergrau oder Schwedenrot',
      satz: 'Heute sind die Hütten gelb, grün, blau und blechgrau. Mit einer gemeinsamen Farbe gehören sie zusammen.',
      bringt: ['Ruhe im Garten, ganz ohne Umbau', 'Das Grün und die Blüten treten nach vorn'],
      acht: 'Blech vorher anschleifen und entfetten, sonst blättert der Lack.',
      arbeit: 'Drei bis vier Tage, verteilt über den Sommer.',
      var: [
        { id: 'wald', name: 'Tannengrün', satz: 'Die Häuser verschwinden fast zwischen den Bäumen.' },
        { id: 'silber', name: 'Silbergrau', satz: 'Wie altes Lärchenholz, hell und ruhig.' },
        { id: 'schweden', name: 'Schwedenrot', satz: 'Fröhlich, mit weißen Kanten.' },
      ],
      blick: [
        { name: 'Von oben', v: [4, 4, 0.5, 27, 30, 235] },
        { name: 'Vom Süden', v: [3, 3, 0.5, 26, 22, 190] },
        { name: 'Zu Fuß', f: [-3.6, -4.6, 48, 0] },
      ],
      baue(K, v) {
        const F = { wald: ['gruen', 'gruen'], silber: ['grau', 'grau'], schweden: ['rot', 'weiss'] }[v];
        for (const k of ['bungalow', 'holzhaus', 'washhouse', 'garage']) K.streiche(k, F[0]);
        K.streiche('carport', F[1]);
      },
    },
  ];
  return { KAPITEL, LISTE, GARAGE, ALT };
})();
