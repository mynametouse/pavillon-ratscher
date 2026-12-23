// ===================== natur-innen: things for inside, part B – shelves, kitchen, stove, lamps (pure) =====================
// See gg_dinge_innen_a.js. Lamps glow with GGDINGE.licht (`gl: true`), flames are there only while they burn (`an: true`).
export const INNEN_B = (H, W) => {
  const { zufall } = H,
    { PI, blatt, decke, kissen, buecher, stapel, tasse, schuessel, topf, glas, busch, kerze, beine } = W;
  const L = 'laube',
    S = 'sauna',
    U = 'schuppen',
    G = 'glas',
    D = 'draussen';
  void kissen;
  const licht = (at, weite, staerke, farbe = 0xffc98a) => ({ art: 'licht', at, farbe, weite, staerke });
  const DINGE = [
    {
      id: 'wandregal-buecher',
      name: 'Wandregal mit Büchern',
      text: 'Zwei Eichenbretter an Eisenkonsolen: Bücher, Glas, Schale, eine Ranke.',
      kat: 'regal',
      bau: 'wandregalBuecher',
      mass: [1, 0.71, 0.27],
      wand: true,
      hoch: 1.2,
      passt: [L, G],
      preis: 130,
      such: 'bücher lesen bord brett',
    },
    {
      id: 'wandregal-kueche',
      name: 'Küchenbord mit Tassenhaken',
      text: 'Teller und Vorräte oben, darunter hängen Tassen und Kellen.',
      kat: 'regal',
      bau: 'wandregalKueche',
      mass: [0.9, 0.64, 0.21],
      wand: true,
      hoch: 1.25,
      passt: [L, G],
      preis: 95,
      such: 'küche tassen geschirr teller vorrat',
    },
    {
      id: 'buecherregal',
      name: 'Bücherregal, gut gefüllt',
      text: 'Fünf Fächer Fichte mit Büchern, Kisten, Steinen und einem Radio.',
      kat: 'regal',
      bau: 'buecherregal',
      mass: [0.8, 1.76, 0.3],
      wand: true,
      passt: [L],
      preis: 230,
      such: 'bücher lesen schrank regal',
    },
    {
      id: 'kistenregal',
      name: 'Regal aus Obstkisten',
      text: 'Fünf Kisten übereinander, darin Handtücher, Gläser und Bücher.',
      kat: 'regal',
      bau: 'kistenregal',
      mass: [1.01, 1.05, 0.31],
      wand: true,
      passt: [L, U, G, S],
      preis: 60,
      such: 'weinkisten kiste regal selbst gebaut',
    },
    {
      id: 'garderobe-jacken',
      name: 'Garderobe mit Jacken',
      text: 'Brett mit Eisenhaken: Regenjacke, Strickjacke, Hut und Stoffbeutel.',
      kat: 'regal',
      bau: 'garderobeJacken',
      mass: [0.99, 0.97, 0.18],
      wand: true,
      hoch: 0.72,
      passt: [L, U],
      preis: 70,
      such: 'haken jacke kleidung flur hut',
    },
    {
      id: 'buecherreihe',
      name: 'Reihe Bücher',
      text: 'Ein Dutzend gelesene Bücher und ein kleiner Topf als Stütze.',
      kat: 'regal',
      bau: 'buecherreihe',
      mass: [0.49, 0.23, 0.18],
      klein: true,
      passt: [L, G],
      preis: 40,
      such: 'bücher lesen regal brett',
    },
    {
      id: 'geschirrreihe',
      name: 'Schalen und Tassen',
      text: 'Getöpfertes in vier Farben, ineinander gestellt.',
      kat: 'ofen',
      bau: 'geschirrreihe',
      mass: [0.44, 0.14, 0.16],
      klein: true,
      passt: [L, G, S],
      preis: 45,
      such: 'geschirr schale tasse keramik küche',
    },
    {
      id: 'kaminofen',
      rohr: { at: [0, -0.06], r: 0.06, z: 2.02 }, // … it goes on through the roof (gbau/gb_innen_raum.js rohr)
      name: 'Kaminofen mit Sichtfenster',
      text: 'Stahlofen auf Glasplatte, Scheite im Fach, das Feuer sieht man.',
      kat: 'ofen',
      bau: 'kaminofen',
      mass: [0.76, 2.02, 0.82],
      passt: [L],
      nutzen: [{ art: 'feuer', at: [0, 0.05, 0.62], farbe: 0xff8a3a, weite: 4, staerke: 1.1 }],
      preis: 1450,
      such: 'ofen feuer kamin warm holz winter',
    },
    {
      id: 'kuechenzeile',
      name: 'Kleine Küche',
      text: 'Spülbecken, zwei Kochstellen, Schubladen – 1,2 m breit.',
      kat: 'ofen',
      bau: 'kuechenzeile',
      mass: [1.2, 1.18, 0.62],
      wand: true,
      passt: [L],
      preis: 980,
      such: 'küche spüle kochen herd zeile',
    },
    {
      id: 'waschtisch',
      name: 'Waschtisch mit Schüssel',
      text: 'Emailleschüssel und Krug, Handtuch an der Stange, darüber ein Spiegel.',
      kat: 'ofen',
      bau: 'waschtisch',
      mass: [0.62, 1.72, 0.48],
      wand: true,
      passt: [L, S],
      preis: 240,
      such: 'bad waschen spiegel krug',
    },
    {
      id: 'teetablett',
      name: 'Tablett mit Tee',
      text: 'Kanne, zwei Tassen, eine davon halb voll, und Kekse.',
      kat: 'ofen',
      bau: 'teetablett',
      mass: [0.42, 0.16, 0.3],
      klein: true,
      passt: [L, S, G, D],
      preis: 55,
      such: 'tee kanne tasse kekse frühstück',
    },
    {
      id: 'brotbrett',
      name: 'Brot auf dem Brett',
      text: 'Angeschnittenes Brot, Messer, zwei Scheiben und Krümel.',
      kat: 'ofen',
      bau: 'brotbrett',
      mass: [0.42, 0.11, 0.24],
      klein: true,
      passt: [L, G, D],
      preis: 25,
      such: 'brot essen küche frühstück',
    },
    {
      id: 'apfelschale',
      name: 'Schale mit Äpfeln',
      text: 'Holzschale mit Äpfeln und zwei Birnen aus dem Garten.',
      kat: 'ofen',
      bau: 'apfelschale',
      mass: [0.3, 0.14, 0.3],
      klein: true,
      passt: [L, G, D],
      preis: 30,
      such: 'obst äpfel birnen essen',
    },
    {
      id: 'einmachglaeser',
      name: 'Einmachgläser',
      text: 'Kirschen, Bohnen, Gurken und Honig, mit Etikett.',
      kat: 'ofen',
      bau: 'einmachglaeser',
      mass: [0.41, 0.18, 0.18],
      klein: true,
      passt: [L, U, G],
      preis: 25,
      such: 'vorrat marmelade honig gläser küche',
    },
    {
      id: 'papierlampe',
      name: 'Papierlampe',
      text: 'Große Kugel aus Reispapier, das Licht wird weich. Mit Akku-Birne, ganz ohne Kabel.',
      kat: 'licht',
      bau: 'papierlampe',
      mass: [0.46, 0.72, 0.46],
      decke: true,
      seil: 0.0028,
      passt: [L, G],
      nutzen: [licht([0, 0, 0.2], 5.2, 1.1, 0xffd6a0)],
      preis: 25,
      such: 'hängelampe kugel licht decke',
    },
    {
      id: 'korblampe',
      name: 'Korblampe',
      text: 'Schirm aus geflochtener Weide, wirft ein Muster an die Wände. Mit Akku-Birne, ganz ohne Kabel.',
      kat: 'licht',
      bau: 'korblampe',
      mass: [0.44, 0.76, 0.44],
      decke: true,
      seil: 0.0028,
      passt: [L, G],
      nutzen: [licht([0, 0, 0.12], 5, 1.05)],
      preis: 75,
      such: 'hängelampe rattan weide licht decke',
    },
    {
      id: 'glaslampe',
      name: 'Glaslampe',
      text: 'Bernsteinfarbenes Glas mit sichtbarer Birne am Stoffkabel.',
      kat: 'licht',
      bau: 'glaslampe',
      mass: [0.25, 0.78, 0.25],
      decke: true,
      seil: 0.0028,
      passt: [L, G],
      nutzen: [licht([0, 0, 0.1], 4.6, 1, 0xffc48a)],
      preis: 90,
      such: 'hängelampe glas licht decke',
    },
    {
      id: 'stehlampe',
      name: 'Stehlampe',
      text: 'Dreibein aus Esche mit Leinenschirm, zum Lesen. Braucht eine Steckdose oder die Powerstation.',
      kat: 'licht',
      bau: 'stehlampe',
      mass: [0.49, 1.5, 0.53],
      passt: [L],
      daemmer: true,
      nutzen: [licht([0, 0, 1.33], 4.4, 1)],
      preis: 110,
      such: 'leselampe licht dreibein',
    },
    {
      id: 'tischlampe',
      name: 'Tischlampe',
      text: 'Tonfuß mit Leinenschirm, darin eine Akku-Birne.',
      kat: 'licht',
      bau: 'tischlampe',
      mass: [0.27, 0.4, 0.26],
      klein: true,
      passt: [L],
      daemmer: true,
      nutzen: [licht([0, 0, 0.3], 3.6, 0.85)],
      preis: 55,
      such: 'nachttischlampe licht keramik',
    },
    {
      id: 'windlichter',
      name: 'Drei Kerzen im Glas',
      text: 'Stumpenkerzen, verschieden weit heruntergebrannt.',
      kat: 'licht',
      bau: 'windlichter',
      mass: [0.31, 0.2, 0.19],
      klein: true,
      passt: [L, S, G, D],
      zuend: 'Kerzen',
      nutzen: [licht([0, 0, 0.14], 3, 0.7, 0xffa85a)],
      preis: 25,
      such: 'kerze kerzen gemütlich licht',
    },
    {
      id: 'lichterglas',
      name: 'Glas mit Lichterkette',
      text: 'Großes Glas, darin ein Knäuel kleiner Lichter mit Batterie.',
      kat: 'licht',
      bau: 'lichterglas',
      mass: [0.17, 0.29, 0.17],
      klein: true,
      passt: [L, G, D],
      daemmer: true,
      nutzen: [licht([0, 0, 0.14], 3, 0.6, 0xffc070)],
      preis: 20,
      such: 'lichterkette glas licht kinder',
    },
    {
      id: 'wandlampe',
      name: 'Wandlampe mit Gelenkarm',
      text: 'Messing, der Arm lässt sich zum Lesen heranziehen. Mit Akku-Birne.',
      kat: 'licht',
      bau: 'wandlampe',
      mass: [0.17, 0.35, 0.4],
      wand: true,
      hoch: 1.35,
      passt: [L],
      nutzen: [licht([0, 0.12, 0.12], 3.6, 0.8)],
      preis: 80,
      such: 'leselampe messing licht',
    },
    {
      id: 'badetuecher',
      name: 'Badetücher',
      text: 'Vier Tücher, gerollt und gestapelt, dazu Seife.',
      kat: 'deko',
      bau: 'badetuecher',
      mass: [0.39, 0.24, 0.3],
      klein: true,
      passt: [S, L],
      preis: 60,
      such: 'handtuch sauna wellness',
    },
    {
      id: 'bademantel',
      name: 'Bademantel am Haken',
      text: 'Weißes Frottee, der Gürtel hängt herunter.',
      kat: 'deko',
      bau: 'bademantel',
      mass: [0.54, 1.27, 0.17],
      wand: true,
      hoch: 0.5,
      passt: [S, L],
      preis: 55,
      such: 'sauna wellness handtuch',
    },
    {
      id: 'saunahocker',
      name: 'Saunahocker, gedeckt',
      text: 'Hocker mit Handtuch, Bürste, Öl und Birkenreisig.',
      kat: 'tisch',
      bau: 'saunahocker',
      mass: [0.4, 0.6, 0.37],
      passt: [S],
      preis: 70,
      such: 'sauna aufguss birke duft',
    },
    {
      id: 'fusswanne',
      name: 'Fußwanne',
      text: 'Holzzuber mit warmem Wasser für nach der Sauna.',
      kat: 'deko',
      bau: 'fusswanne',
      mass: [0.5, 0.26, 0.43],
      passt: [S, D],
      preis: 80,
      such: 'sauna kneipp zuber wasser',
    },
  ];
  const BAU = {};
  const konsole = (K, x, yb, z, t) => {
    // a flat iron bracket: down the wall, out under the board, a curved stay
    K.box('schwarzeisen', x - 0.013, x + 0.013, yb, yb + 0.005, z - 0.15, z, { r: 0.0015, g: 'z' });
    K.box('schwarzeisen', x - 0.013, x + 0.013, yb, yb + t, z - 0.005, z, { r: 0.0015, g: 'y' });
    K.rohr(
      'schwarzeisen',
      [
        [x, yb + 0.004, z - 0.13],
        [x, yb + t * 0.42, z - 0.1],
        [x, yb + t * 0.8, z - 0.006],
      ],
      0.0045,
      { seg: 10, rad: 6 }
    );
    for (const q of [0.12, 0.035])
      K.kugel('schwarzeisen', [x, yb + 0.006, z - q], 0.005, { s: [1, 0.5, 1], seg: [8, 5] });
  };
  BAU.wandregalBuecher = K => {
    const R = zufall(12),
      yb = -0.11;
    for (const z of [0.15, 0.5]) {
      K.box('eiche', -0.5, 0.5, yb, 0.11, z, z + 0.026, { r: 0.005, g: 'x' });
      for (const x of [-0.36, 0.36]) konsole(K, x, yb, z, 0.19);
    }
    const a = 0.176,
      b = 0.526;
    buecher(K, -0.47, 0.02, 0.07, a, 31);
    schuessel(K, 'glasursalbei', 0.16, 0.0, a, 0.075, 0.062);
    K.kugel('stein3', [0.15, 0.01, a + 0.028], 0.022, { s: [1.3, 1, 0.7] });
    K.kugel('stein1', [0.182, -0.018, a + 0.027], 0.019, { s: [1, 1.3, 0.7] });
    glas(K, 0.32, 0.0, a, 0.045, 0.16, 'bohne', {});
    glas(K, 0.42, 0.02, a, 0.04, 0.12, 'linsen', {});
    // upper board: books lying, a trailing plant, a small picture, books
    stapel(K, -0.38, -0.01, b, 4, 8);
    kerze(K, -0.38, -0.01, b + 0.1, 0.018, 0.05, { an: false });
    const zs = topf(K, 'glasurcreme', -0.13, 0.0, b, 0.055, 0.1);
    busch(K, R, -0.13, 0.0, zs, {
      n: 13,
      weit: 0.12,
      h: 0.09,
      haengt: 1.9,
      blaetter: 8,
      gross: 0.034,
      form: 'oval',
      m: 'blatt',
      neig: [-35, 20],
    });
    buecher(K, 0.02, 0.3, 0.07, b, 5, { h: [0.15, 0.19], lehnt: false });
    K.box('eiche', 0.34, 0.47, 0.0, 0.014, b, b + 0.16, { r: 0.003, kipp: [['x', 9, [0.4, 0, b]]] });
    blatt(K, 'gemaelde2', 2, 2, (i, j) => [i ? 0.352 : 0.458, 0.0148, j ? b + 0.012 : b + 0.148, i, 1 - j], {
      kipp: [['x', 9, [0.4, 0, b]]],
    });
  };
  BAU.buecherreihe = K => {
    buecher(K, -0.25, 0.11, 0.075, 0, 63, { lehnt: false });
    const z = topf(K, 'glasursalbei', 0.185, 0.005, 0, 0.052, 0.09);
    busch(K, zufall(8), 0.185, 0.005, z, { n: 10, weit: 0.05, h: 0.09, blaetter: 5, gross: 0.03, m: 'blatthell' });
  };
  BAU.geschirrreihe = K => {
    for (let i = 0; i < 3; i++)
      schuessel(K, ['glasurcreme', 'glasursalbei', 'glasurcreme'][i], -0.15, 0, i * 0.021, 0.078, 0.06);
    tasse(K, -0.015, 0.03, 0, 'glasurblau', { voll: false, a: -60 });
    tasse(K, 0.035, -0.035, 0, 'glasursenf', { voll: false, a: 30 });
    K.dreh(
      'glasurblau',
      [0.155, 0, 0],
      [
        [0, 0],
        [0.036, 0],
        [0.06, 0.035],
        [0.056, 0.075],
        [0.03, 0.115],
        [0.034, 0.145],
        [0.03, 0.145],
        [0.026, 0.115],
        [0, 0.1],
      ],
      { seg: 24 }
    );
  };
  BAU.wandregalKueche = K => {
    const R = zufall(6),
      yb = -0.1,
      z = 0.24,
      z2 = 0.505;
    for (const q of [z, z2]) K.box('eiche', -0.45, 0.45, yb, 0.1, q, q + 0.024, { r: 0.005, g: 'x' });
    for (const s of [-1, 1])
      K.box('eiche', s > 0 ? 0.427 : -0.45, s > 0 ? 0.45 : -0.427, yb, 0.085, z - 0.06, 0.62, { r: 0.006, g: 'z' });
    K.box('eiche', -0.427, 0.427, yb, yb + 0.018, z - 0.08, z, { r: 0.004, g: 'x' });
    // plates standing in the back, jars, a jug, bowls
    for (let i = 0; i < 4; i++)
      K.dreh(
        i === 2 ? 'glasursalbei' : 'glasurcreme',
        [-0.34 + i * 0.022, -0.02, z + 0.115],
        [
          [0, 0],
          [0.065, 0.002],
          [0.09, 0.012],
          [0.092, 0.015],
          [0.064, 0.007],
          [0, 0.005],
        ],
        { seg: 22, ax: 'x' }
      );
    K.box('eiche', -0.4, -0.22, 0.065, 0.075, z + 0.024, z + 0.05, { g: 'x' });
    glas(K, -0.13, -0.02, z + 0.024, 0.046, 0.16, 'nudel', {});
    glas(K, -0.02, -0.01, z + 0.024, 0.044, 0.13, 'kirsche', {});
    glas(K, 0.085, -0.02, z + 0.024, 0.046, 0.17, 'mehl', { voll: 0.6 });
    for (let i = 0; i < 3; i++)
      schuessel(K, i === 1 ? 'glasurblau' : 'glasurcreme', 0.24, -0.01, z + 0.024 + i * 0.02, 0.075, 0.055);
    K.dreh(
      'glasursenf',
      [0.36, -0.01, z + 0.024],
      [
        [0, 0],
        [0.036, 0],
        [0.05, 0.05],
        [0.036, 0.12],
        [0.04, 0.15],
        [0.036, 0.15],
        [0.031, 0.12],
        [0, 0.1],
      ],
      { seg: 20 }
    );
    // on top: a basket-coloured box, herbs, a tin
    K.box('fichte', -0.4, -0.14, -0.08, 0.07, z2 + 0.024, z2 + 0.113, { r: 0.004, g: 'x' });
    const zt = topf(K, 'ton', 0.05, 0, z2 + 0.024, 0.045, 0.075);
    busch(K, R, 0.05, 0, zt, { n: 9, weit: 0.045, h: 0.05, blaetter: 5, gross: 0.022, m: 'blatthell' });
    // the rail with hooks below: mugs, a ladle, a towel
    K.rund('schwarzeisen', [-0.427, 0.0, 0.165], [0.427, 0.0, 0.165], 0.005, { seg: 8 });
    [
      [-0.33, 'glasurblau'],
      [-0.2, 'glasurcreme'],
      [-0.07, 'glasursenf'],
      [0.06, 'glasursalbei'],
    ].forEach(([x, st], i) => {
      K.rohr(
        'schwarzeisen',
        [
          [x, 0.006, 0.172],
          [x, 0.01, 0.158],
          [x, 0.0, 0.142],
          [x, 0.012, 0.13],
          [x, 0.02, 0.138],
        ],
        0.0022,
        { seg: 10, rad: 5 }
      );
      const n0 = K.P.length;
      tasse(K, x, 0, 0.04, st, { voll: false, a: 90, h: 0.08, r: 0.038 });
      for (const p of K.P.slice(n0))
        p.kipp = (p.kipp || []).concat([
          ['x', -64 + i * 4, [x, 0.048, 0.085]],
          ['z', i * 9 - 12, [x, 0, 0]],
        ]);
    });
    for (const [x, l] of [
      [0.19, 0.155],
      [0.25, 0.15],
    ]) {
      K.rund('blank', [x, 0.008, 0.16], [x, 0.008, 0.16 - l + 0.03], 0.003, { seg: 6 });
      K.dreh(
        'blank',
        [x, 0.022, 0.16 - l],
        [
          [0, 0],
          [0.018, 0.004],
          [0.026, 0.02],
          [0.024, 0.02],
          [0.016, 0.006],
          [0, 0.003],
        ],
        { seg: 14 }
      );
    }
    blatt(K, 'karotuch', 7, 7, (i, j) => [
      0.415 - (i / 6) * 0.095,
      0.007 + 0.009 * Math.sin(i * 1.7 + 0.5) * (0.4 + j / 8),
      0.17 - (j / 6) * 0.165,
      (i / 6) * 0.2,
      (j / 6) * 0.17,
    ]);
  };
  BAU.buecherregal = K => {
    const m = 'fichte',
      R = zufall(77),
      bz = [0.07, 0.42, 0.76, 1.09, 1.41, 1.735],
      b = i => bz[i] + 0.022;
    for (const s of [-1, 1])
      K.box(m, s > 0 ? 0.378 : -0.4, s > 0 ? 0.4 : -0.378, -0.15, 0.15, 0, 1.76, { r: 0.004, g: 'z' });
    for (const z of bz) K.box(m, -0.378, 0.378, -0.14, 0.145, z, z + 0.022, { r: 0.003, g: 'x' });
    K.box(m, -0.378, 0.378, -0.148, -0.14, 0.09, 1.74, { g: 'z' });
    K.box(m, -0.378, 0.378, 0.11, 0.128, 0, 0.07, { g: 'x' });
    buecher(K, -0.372, 0.24, 0.11, b(4), 19);
    buecher(K, -0.372, -0.06, 0.11, b(3), 41, { lehnt: false });
    buecher(K, -0.12, 0.372, 0.11, b(2), 23);
    buecher(K, 0.02, 0.372, 0.11, b(1), 57, { h: [0.2, 0.27] });
    stapel(K, 0.18, 0.0, b(3), 5, 6);
    // a radio, a clock-like dial on it; a bowl; stones and a pine cone; two boxes below
    K.box('eiche', -0.36, -0.16, -0.05, 0.07, b(2), b(2) + 0.13, { r: 0.012, weich: true });
    K.box('leinen', -0.345, -0.235, 0.07, 0.072, b(2) + 0.02, b(2) + 0.11);
    K.scheibe('glasurcreme', [-0.198, 0.0712, b(2) + 0.075], 0.024, 'y', { seg: 18 });
    for (const x of [-0.212, -0.184])
      K.rund('messing', [x, 0.07, b(2) + 0.032], [x, 0.082, b(2) + 0.032], 0.0085, { seg: 12 });
    K.rohr(
      'blank',
      [
        [-0.34, -0.03, b(2) + 0.12],
        [-0.33, -0.035, b(2) + 0.24],
      ],
      0.0015,
      { straff: true, rad: 4 }
    );
    schuessel(K, 'glasurblau', -0.24, 0.02, b(1), 0.085, 0.07);
    for (let i = 0; i < 4; i++)
      K.kugel(
        ['stein1', 'stein3', 'stein2', 'stein3'][i],
        [-0.05 + i * 0.0 - 0.02 * (i % 2), 0.06 - i * 0.035, b(1) + 0.014],
        R.r(0.014, 0.02),
        { s: [1.3, 1, 0.75], seg: [10, 7] }
      );
    for (const x of [-0.19, 0.19]) {
      K.box('leinen', x - 0.165, x + 0.165, -0.12, 0.13, b(0), b(0) + 0.24, { r: 0.018, weich: true });
      K.box('schwarzeisen', x - 0.035, x + 0.035, 0.13, 0.1325, b(0) + 0.14, b(0) + 0.17, { r: 0.002 });
      K.box('papier', x - 0.03, x + 0.03, 0.1325, 0.1335, b(0) + 0.144, b(0) + 0.166);
    }
  };
  BAU.kistenregal = K => {
    const kiste = (x, z, a) => {
      // a fruit crate on its side: slats round, boards at the ends, its opening to the front
      const w = 0.5,
        h = 0.35,
        d = 0.3,
        kipp = a ? [['z', a, [x, 0, 0]]] : undefined;
      for (const zz of [z, z + h - 0.012])
        for (let i = 0; i < 3; i++)
          K.box('laerche', x - w / 2, x + w / 2, -d / 2 + i * 0.102, -d / 2 + i * 0.102 + 0.093, zz, zz + 0.012, {
            r: 0.002,
            g: 'x',
            kipp,
          });
      for (const s of [-1, 1])
        K.box(
          'fichte',
          x + s * (w / 2 - 0.009) - 0.009,
          x + s * (w / 2 - 0.009) + 0.009,
          -d / 2,
          d / 2,
          z + 0.012,
          z + h - 0.012,
          { r: 0.002, g: 'y', kipp }
        );
      for (let i = 0; i < 3; i++)
        K.box(
          'laerche',
          x - w / 2 + 0.018,
          x + w / 2 - 0.018,
          -d / 2,
          -d / 2 + 0.01,
          z + 0.02 + i * 0.108,
          z + 0.115 + i * 0.108,
          { g: 'x', kipp }
        );
    };
    kiste(-0.255, 0, 0.6);
    kiste(0.255, 0, -0.5);
    kiste(-0.255, 0.352, -0.4);
    kiste(0.255, 0.352, 0.7);
    kiste(-0.2, 0.704, 1.2);
    // rolled towels, books, jars, twine, a plant
    for (let i = 0; i < 5; i++) {
      const x = -0.41 + (i % 3) * 0.13 + (i > 2 ? 0.065 : 0),
        z = 0.071 + (i > 2 ? 0.1 : 0);
      rolle(
        K,
        ['frotteeweiss', 'frotteeblau', 'frotteeweiss', 'frotteeblau', 'frotteeweiss'][i],
        x,
        0.0,
        z,
        0.057,
        0.24
      );
    }
    buecher(K, 0.03, 0.42, 0.09, 0.012, 9, { h: [0.17, 0.25] });
    glas(K, -0.39, 0.02, 0.364, 0.05, 0.19, 'bohne', {});
    glas(K, -0.26, 0.0, 0.364, 0.05, 0.17, 'kirsche', {});
    glas(K, -0.13, 0.03, 0.364, 0.045, 0.14, 'honig', {});
    K.kugel('seil', [0.12, 0.02, 0.41], 0.046, { seg: [12, 9] });
    K.kugel('wollfaden', [0.21, 0.04, 0.405], 0.041, { seg: [12, 9] });
    schuessel(K, 'glasursalbei', 0.37, 0.0, 0.364, 0.09, 0.07);
    stapel(K, -0.3, 0.01, 0.716, 5, 14);
    const zs = topf(K, 'ton', -0.08, 0.02, 0.716, 0.06, 0.1);
    busch(K, zufall(17), -0.08, 0.02, zs, { n: 9, weit: 0.07, h: 0.13, blaetter: 5, gross: 0.045, m: 'blattdunkel' });
    // on top: a lantern-like jar with a candle
    kerze(K, 0.3, 0.0, 0.7, 0.028, 0.09, { an: false });
    glas(K, 0.3, 0.0, 0.7, 0.05, 0.14, null, { deckel: null });
  };
  // a rolled towel lying along y, its spiral to be seen at the front
  function rolle(K, m, x, y, z, r, l) {
    K.dreh(
      m,
      [x, y - l / 2, z],
      [
        [r * 0.6, 0],
        [r * 0.94, 0.006],
        [r, 0.02],
        [r, l - 0.02],
        [r * 0.94, l - 0.006],
        [r * 0.8, l],
        [r * 0.2, l - 0.004],
      ],
      { seg: 18, ax: 'y' }
    );
    const P = [];
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * 4.6 * PI,
        q = r * (0.14 + 0.72 * (i / 26));
      P.push([x + Math.cos(a) * q, y - l / 2 + 0.001, z + Math.sin(a) * q], null);
    }
    const Q = P.filter(Boolean).map(q => [q[0], y + l / 2 + 0.0005, q[2]]);
    K.rohr('stoffhell', Q, 0.0032, { seg: 34, rad: 3 });
  }
  BAU.garderobeJacken = K => {
    const yb = -0.105,
      z = 0.773;
    K.box('eiche', -0.45, 0.45, yb, yb + 0.022, z, z + 0.12, { r: 0.006, g: 'x' });
    const haken = [-0.36, -0.12, 0.12, 0.36];
    for (const x of haken) {
      K.box('schwarzeisen', x - 0.012, x + 0.012, yb + 0.022, yb + 0.026, z + 0.018, z + 0.09, { r: 0.002 });
      K.rohr(
        'schwarzeisen',
        [
          [x, yb + 0.026, z + 0.035],
          [x, yb + 0.055, z + 0.022],
          [x, yb + 0.078, z + 0.04],
          [x, yb + 0.08, z + 0.062],
        ],
        0.0045,
        { seg: 10, rad: 6 }
      );
      K.kugel('schwarzeisen', [x, yb + 0.08, z + 0.066], 0.0085, { seg: [8, 6] });
      K.rohr(
        'schwarzeisen',
        [
          [x, yb + 0.026, z + 0.078],
          [x, yb + 0.05, z + 0.084],
          [x, yb + 0.056, z + 0.1],
        ],
        0.004,
        { seg: 8, rad: 6 }
      );
    }
    // a garment hung by its loop: narrow at the hook, broad over the shoulders, falling in deep folds, open sleeves at the sides
    const kleid = (m, x, w, l, t, k, uvs = 1) => {
      const n = 27,
        nv = 15;
      blatt(K, m, n, nv, (i, j) => {
        const a = -(i / (n - 1)) * 2 * PI,
          v = j / (nv - 1),
          br =
            w * 0.5 * Math.min(1, 0.16 + 1.05 * Math.pow(v / 0.24, 0.7)) * (v > 0.24 ? 1 - 0.1 * Math.sin(v * 4) : 1),
          ti = t * 0.5 * Math.min(1, 0.4 + v * 2.6),
          f = 1 + (0.13 * Math.sin(a * 6 + k) + 0.07 * Math.sin(a * 11 + k * 3)) * Math.min(1, v * 2.2);
        return [
          x + Math.sin(a) * br * f,
          Math.max(yb + 0.024, yb + 0.03 + ti + Math.cos(a) * ti * f),
          z + 0.035 - l * v - 0.018 * Math.pow(Math.abs(Math.sin(a)), 2) * (v < 0.4 ? 4 * v : 1.6),
          (i / (n - 1)) * 1.1 * uvs,
          v * l * uvs,
        ];
      });
      // the sleeves: tubes hanging down, a little bent
      for (const s of [-1, 1])
        K.rohr(
          m,
          [
            [x + s * w * 0.4, yb + 0.06, z - l * 0.17],
            [x + s * w * 0.5, yb + 0.07, z - l * 0.36],
            [x + s * w * 0.49, yb + 0.085, z - l * 0.58],
            [x + s * w * 0.46, yb + 0.1, z - l * 0.74],
          ],
          0.042,
          { seg: 14, rad: 9 }
        );
    };
    kleid('regenjacke', -0.31, 0.27, 0.78, 0.13, 2);
    K.rund('schwarzeisen', [-0.31, yb + 0.158, 0.573], [-0.31, yb + 0.163, 0.573], 0.009, { seg: 10 });
    kleid('strick', 0.05, 0.27, 0.68, 0.13, 5);
    // a cloth bag, a straw hat
    kleid('leinen', 0.36, 0.2, 0.46, 0.07, 8);
    const n0 = K.P.length;
    K.dreh(
      'stroh',
      [-0.12, yb + 0.1, z + 0.02],
      [
        [0.165, 0],
        [0.16, 0.006],
        [0.088, 0.012],
        [0.08, 0.05],
        [0.066, 0.082],
        [0, 0.094],
      ],
      { seg: 28 }
    );
    K.ring('rotlack', [-0.12, yb + 0.1, z + 0.039], 0.0855, 0.006, 'z', { seg: 26, rad: 6, s: [1, 1] });
    for (const p of K.P.slice(n0))
      p.kipp = [
        ['x', -78, [-0.12, yb + 0.1, z + 0.035]],
        ['z', 0, [0, 0, 0]],
      ];
  };
  BAU.kaminofen = K => {
    const m = 'schwarzstahl',
      zc = 0.52;
    // a plate of glass before and under it (the floor burns)
    K.platte('stahl', rund2(0.38, 0.41), 0, 0.008);
    // the body: a rounded box in three storeys – the log niche, the fire, the warming place
    const korpus = (r, z0, z1, st, off = 0) =>
      K.platte(st, eckrund(-0.23 - off, 0.23 + off, -0.21 - off, 0.2 + off, r), z0, z1);
    korpus(0.07, 0.008, 0.03, m, -0.02);
    korpus(0.075, 0.03, 0.05, m);
    for (const s of [-1, 1])
      K.platte(m, eckrund(s > 0 ? 0.185 : -0.23, s > 0 ? 0.23 : -0.185, -0.21, 0.2, 0.02), 0.05, 0.3);
    K.box(m, -0.19, 0.19, -0.21, -0.19, 0.05, 0.3);
    korpus(0.075, 0.3, 0.335, m);
    for (const s of [-1, 1])
      K.platte(m, eckrund(s > 0 ? 0.17 : -0.23, s > 0 ? 0.23 : -0.17, -0.21, 0.2, 0.025), 0.335, 0.74);
    K.box(m, -0.19, 0.19, -0.21, -0.18, 0.335, 0.74);
    korpus(0.075, 0.74, 0.85, m);
    korpus(0.08, 0.85, 0.868, m, 0.012);
    // the door with its window: frame, the pane as four glass edges is not drawn – one sees the fire
    for (const [x0, x1, z0, z1] of [
      [-0.185, 0.185, 0.345, 0.385],
      [-0.185, 0.185, 0.695, 0.735],
      [-0.185, -0.15, 0.385, 0.695],
      [0.15, 0.185, 0.385, 0.695],
    ])
      K.box('gusseisen', x0, x1, 0.19, 0.212, z0, z1, { r: 0.005 });
    K.rund('blank', [0.168, 0.24, 0.48], [0.168, 0.24, 0.62], 0.007, { seg: 10 });
    for (const z of [0.49, 0.61]) K.rund('blank', [0.168, 0.21, z], [0.168, 0.24, z], 0.004, { seg: 6 });
    // fire clay, embers, logs, flames
    K.box('schamotte', -0.17, 0.17, -0.18, -0.155, 0.345, 0.72);
    for (const s of [-1, 1]) K.box('schamotte', s > 0 ? 0.15 : -0.17, s > 0 ? 0.17 : -0.15, -0.155, 0.17, 0.345, 0.72);
    K.box('asche', -0.15, 0.15, -0.155, 0.17, 0.335, 0.352);
    const R = zufall(3);
    for (let i = 0; i < 16; i++)
      K.fels('glut', [R.r(-0.11, 0.11), R.r(-0.09, 0.09), 0.36 + R.r(0, 0.008)], R.r(0.012, 0.024), i + 1, {
        det: 0,
        gl: true,
      });
    K.rund('kohle', [-0.125, -0.03, 0.392], [0.12, 0.0, 0.396], 0.03, { seg: 9 });
    K.rund('kohle', [-0.11, 0.05, 0.39], [0.125, 0.02, 0.4], 0.027, { seg: 9 });
    K.rund('rinde', [-0.115, -0.02, 0.45], [0.1, 0.045, 0.436], 0.028, { seg: 9 });
    // the fire (gg_dinge_schein.js), its glow on the window, and what it lights up: the floor and the people in front of the stove
    K.lohe([0, 0.02, 0.4], 0.062, 0.25);
    K.hof([0, 0.23, 0.53], 0.62, { rot: true, k: 0.4, stumm: true });
    K.lampe([0, 0.52, 0.5], { cd: 6, weite: 4.8, gr: 0.3, fl: 0.45, farbe: 0xff8a38 });
    // logs in the niche, the flue with its collar, a little kettle on top
    for (const [x, z, r] of [
      [-0.125, 0.1, 0.05],
      [-0.02, 0.097, 0.047],
      [0.09, 0.102, 0.052],
      [-0.075, 0.186, 0.046],
      [0.035, 0.19, 0.049],
      [0.13, 0.19, 0.035],
      [-0.02, 0.262, 0.031],
    ]) {
      K.rund('rinde', [x, -0.18, z], [x, 0.165 + R.r(-0.02, 0.01), z], r, { seg: 10 });
      K.scheibe('hirn', [x, 0.172, z], r * 0.96, 'y', { seg: 10 });
    }
    K.rund(m, [0, -0.06, 0.868], [0, -0.06, 2.02], 0.06, { seg: 18 });
    K.rund(m, [0, -0.06, 0.868], [0, -0.06, 0.9], 0.07, { seg: 18 });
    K.rund(m, [0, -0.06, 1.44], [0, -0.06, 1.47], 0.063, { seg: 18 });
    void zc;
  };
  function rund2(rx, ry, n = 32) {
    // a plate straight at the back, round at the front
    const P = [
      [-rx, -0.41],
      [rx, -0.41],
    ];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * PI;
      P.push([Math.cos(a) * rx, ry - 0.3 + Math.sin(a) * 0.3]);
    }
    return P;
  }
  function eckrund(x0, x1, y0, y1, r, n = 5) {
    const P = [];
    for (const [cx, cy, a0] of [
      [x1 - r, y1 - r, 0],
      [x0 + r, y1 - r, 90],
      [x0 + r, y0 + r, 180],
      [x1 - r, y0 + r, 270],
    ])
      for (let i = 0; i <= n; i++) {
        const a = ((a0 + (90 * i) / n) * PI) / 180;
        P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    return P;
  }
  BAU.kuechenzeile = K => {
    const f = 'holzsalbei',
      z = 0.9,
      yb = -0.3;
    K.box('fichte', -0.59, 0.59, yb + 0.02, 0.22, 0.08, 0.11, { g: 'x' });
    K.box('schwarzeisen', -0.58, 0.58, 0.18, 0.2, 0, 0.09);
    K.box('schwarzeisen', -0.58, 0.58, 0.24, 0.2545, 0.1, z - 0.034);
    for (const x of [-0.6, -0.01, 0.58]) K.box(f, x, x + 0.02, yb, 0.255, 0.08, z - 0.03, { g: 'z' });
    // left: a door framed; right: three drawers
    const rahmen = (x0, x1, z0, z1) => {
      K.box(f, x0, x1, 0.255, 0.268, z0, z1, { g: 'z' });
      const b = 0.055;
      for (const [a0, a1, c0, c1, g] of [
        [x0, x0 + b, z0, z1, 'z'],
        [x1 - b, x1, z0, z1, 'z'],
        [x0 + b, x1 - b, z0, z0 + b, 'x'],
        [x0 + b, x1 - b, z1 - b, z1, 'x'],
      ])
        if (z1 - z0 > 0.25 || g === 'x' || true) K.box(f, a0, a1, 0.268, 0.276, c0, c1, { r: 0.002, g });
    };
    rahmen(-0.592, -0.006, 0.1, z - 0.036);
    K.kugel('messing', [-0.05, 0.293, 0.7], 0.014, { seg: [12, 8] });
    for (const [z0, z1] of [
      [0.1, 0.38],
      [0.388, 0.66],
      [0.668, z - 0.036],
    ]) {
      rahmen(0.006, 0.592, z0, z1);
      K.rohr(
        'messing',
        [
          [0.24, 0.277, (z0 + z1) / 2],
          [0.25, 0.3, (z0 + z1) / 2],
          [0.35, 0.3, (z0 + z1) / 2],
          [0.36, 0.277, (z0 + z1) / 2],
        ],
        0.0048,
        { seg: 14, rad: 7 }
      );
    }
    // the worktop round the enamel sink
    const w = 'eiche';
    K.box(w, -0.6, -0.5, yb, 0.3, z - 0.03, z, { r: 0.004, g: 'x' });
    K.box(w, -0.12, 0.6, yb, 0.3, z - 0.03, z, { r: 0.004, g: 'x' });
    K.box(w, -0.5, -0.12, 0.2, 0.3, z - 0.03, z, { g: 'x' });
    K.box(w, -0.5, -0.12, yb, -0.18, z - 0.03, z, { g: 'x' });
    K.platte('emaille', eckrund(-0.49, -0.13, -0.17, 0.19, 0.05), z - 0.16, z - 0.15);
    for (const [a0, a1, b0, b1] of [
      [-0.505, -0.485, -0.185, 0.205],
      [-0.135, -0.115, -0.185, 0.205],
      [-0.485, -0.135, -0.185, -0.165],
      [-0.485, -0.135, 0.185, 0.205],
    ])
      K.box('emaille', a0, a1, b0, b1, z - 0.16, z + 0.005, { r: 0.004 });
    K.ring('blank', [-0.31, 0.01, z - 0.149], 0.021, 0.003, 'z', { seg: 16 });
    K.scheibe('schwarzeisen', [-0.31, 0.01, z - 0.1492], 0.02, 'z', { seg: 14 });
    // the tap: a swan neck of brass
    K.rund('messing', [-0.31, -0.235, z], [-0.31, -0.235, z + 0.05], 0.016, { seg: 14 });
    K.rohr(
      'messing',
      [
        [-0.31, -0.235, z + 0.04],
        [-0.31, -0.235, z + 0.2],
        [-0.31, -0.2, z + 0.26],
        [-0.31, -0.13, z + 0.265],
        [-0.31, -0.095, z + 0.2],
      ],
      0.0085,
      { seg: 26, rad: 9 }
    );
    K.rund('messing', [-0.31, -0.235, z + 0.03], [-0.25, -0.235, z + 0.045], 0.005, { seg: 8 });
    // splash board and two gas rings with a pot
    K.box(w, -0.6, 0.6, yb, yb + 0.018, z, z + 0.09, { r: 0.003, g: 'x' });
    K.box('schwarzeisen', 0.12, 0.56, -0.17, 0.17, z, z + 0.02, { r: 0.006, weich: true });
    for (const x of [0.23, 0.45]) {
      K.rund('gusseisen', [x, 0.0, z + 0.018], [x, 0.0, z + 0.03], 0.034, { seg: 16 });
      for (const a of [0, 45, 90, 135]) {
        const c = Math.cos((a * PI) / 180) * 0.085,
          s = Math.sin((a * PI) / 180) * 0.085;
        K.stab('gusseisen', [x - c, -s, z + 0.036], [x + c, s, z + 0.036], 0.006, 0.007);
      }
    }
    for (const x of [0.27, 0.41]) K.rund('blank', [x, 0.165, z + 0.01], [x, 0.185, z + 0.01], 0.013, { seg: 12 });
    K.dreh(
      'glasurrot',
      [0.23, 0.0, z + 0.04],
      [
        [0, 0],
        [0.08, 0],
        [0.09, 0.008],
        [0.092, 0.095],
        [0.096, 0.098],
        [0.096, 0.102],
        [0.07, 0.115],
        [0, 0.124],
      ],
      { seg: 26 }
    );
    K.kugel('schwarzeisen', [0.23, 0, z + 0.172], 0.013, { seg: [10, 7] });
    for (const s of [-1, 1])
      K.ring('glasurrot', [0.23 + s * 0.099, 0, z + 0.118], 0.02, 0.0055, 'z', { seg: 14, rad: 6 });
    // a wash-up brush in a mug, a cloth over the edge
    tasse(K, -0.06, -0.2, z, 'glasurcreme', { voll: false });
    K.rund('fichte', [-0.06, -0.2, z + 0.01], [-0.035, -0.19, z + 0.19], 0.006, { seg: 7 });
    K.kugel('seil', [-0.033, -0.189, z + 0.2], 0.024, { s: [1, 1, 0.7], seg: [10, 7] });
    W.ueberwurf(K, 'karotuch', -0.02, 0.11, 0.16, 0.302, z + 0.002, 0.2, 0.0, { k: 2, nu: 7 });
  };
  BAU.waschtisch = K => {
    const m = 'fichte',
      z = 0.78;
    beine(K, m, -0.3, 0.3, -0.21, 0.21, z - 0.02, 0.042);
    for (const y of [-0.2, 0.182]) K.box(m, -0.26, 0.26, y, y + 0.018, z - 0.13, z - 0.02, { r: 0.003, g: 'x' });
    for (const s of [-1, 1])
      K.box(m, s * 0.282 - 0.009, s * 0.282 + 0.009, -0.17, 0.17, z - 0.13, z - 0.02, { g: 'y' });
    K.box(m, -0.31, 0.31, -0.22, 0.22, z - 0.02, z, { r: 0.005, g: 'x' });
    for (let i = 0; i < 4; i++)
      K.box(m, -0.27, 0.27, -0.19 + i * 0.097, -0.105 + i * 0.097, 0.18, 0.198, { r: 0.003, g: 'x' });
    // the enamel bowl with a blue rim and water; the jug; soap
    K.dreh(
      'emaille',
      [-0.05, 0.02, z],
      [
        [0, 0],
        [0.09, 0],
        [0.15, 0.06],
        [0.172, 0.1],
        [0.18, 0.102],
        [0.166, 0.098],
        [0.143, 0.06],
        [0, 0.01],
      ],
      { seg: 32 }
    );
    K.ring('emailleblau', [-0.05, 0.02, z + 0.102], 0.178, 0.0032, 'z', { seg: 32, rad: 6 });
    K.scheibe('klarwasser', [-0.05, 0.02, z + 0.058], 0.141, 'z', { seg: 28 });
    const kr = [0.21, -0.11, z];
    K.dreh(
      'emaille',
      kr,
      [
        [0, 0],
        [0.055, 0],
        [0.066, 0.05],
        [0.05, 0.13],
        [0.042, 0.19],
        [0.05, 0.215],
        [0.046, 0.215],
        [0.038, 0.19],
        [0, 0.17],
      ],
      { seg: 24 }
    );
    K.ring('emailleblau', [kr[0], kr[1], z + 0.215], 0.048, 0.0028, 'z', { seg: 24, rad: 6 });
    K.rohr(
      'emailleblau',
      [
        [kr[0] + 0.043, kr[1], z + 0.2],
        [kr[0] + 0.095, kr[1], z + 0.18],
        [kr[0] + 0.09, kr[1], z + 0.1],
        [kr[0] + 0.058, kr[1], z + 0.07],
      ],
      0.0052,
      { seg: 16, rad: 7 }
    );
    K.box('seife', 0.16, 0.235, 0.09, 0.14, z + 0.012, z + 0.034, { r: 0.01, weich: true });
    K.platte('eiche', eckrund(0.145, 0.25, 0.075, 0.155, 0.02), z, z + 0.012);
    // the mirror behind, its frame, a shelf-like ledge
    K.box('eiche', -0.19, 0.19, -0.22, -0.2, 1.12, 1.72, { r: 0.006, g: 'z' });
    blatt(K, 'spiegel', 2, 2, (i, j) => [i ? -0.155 : 0.155, -0.1992, j ? 1.155 : 1.685, i, 1 - j]);
    for (const s of [-1, 1])
      K.box('eiche', s * 0.17 - 0.017, s * 0.17 + 0.017, -0.205, -0.19, 1.12, 1.72, { r: 0.004, g: 'z' });
    for (const q of [1.12, 1.686]) K.box('eiche', -0.153, 0.153, -0.205, -0.19, q, q + 0.034, { r: 0.004, g: 'x' });
    for (const s of [-1, 1]) K.box('eiche', s * 0.13 - 0.014, s * 0.13 + 0.014, -0.22, -0.2, z, 1.13, { g: 'z' });
    // a towel on the rail at the front, folded towels below
    K.rund('messing', [-0.26, 0.232, z - 0.075], [0.26, 0.232, z - 0.075], 0.006, { seg: 8 });
    for (const x of [-0.24, 0.24]) K.rund('messing', [x, 0.2, z - 0.075], [x, 0.232, z - 0.075], 0.005, { seg: 6 });
    W.ueberwurf(K, 'frotteetuch', -0.2, 0.08, 0.224, 0.24, z - 0.068, 0.36, 0.012, { k: 4, nu: 9 });
    W.falz(K, 'frotteeweiss', -0.2, 0.06, -0.15, 0.13, 0.2, 0.11, 3);
    W.falz(K, 'frotteeblau', -0.19, 0.05, -0.14, 0.125, 0.312, 0.07, 2);
  };
  // ---------------------------------------------------------------- small things for the table ----------------------------------------------------------------
  const kekse = (K, x, y, z) => {
    K.dreh(
      'glasurcreme',
      [x, y, z],
      [
        [0, 0],
        [0.035, 0],
        [0.06, 0.01],
        [0.062, 0.013],
        [0.034, 0.005],
        [0, 0.004],
      ],
      { seg: 22 }
    );
    [
      [0, 0, 0],
      [0.022, 0.012, 0.004],
      [-0.018, 0.016, 0.006],
      [0.004, -0.02, 0.008],
    ].forEach(([a, b, c], i) =>
      K.dreh(
        'keks',
        [x + a, y + b, z + 0.005 + c],
        [
          [0, 0],
          [0.021, 0],
          [0.023, 0.003],
          [0.02, 0.008],
          [0, 0.01],
        ],
        { seg: 12, kipp: [['x', i * 5 - 6, [x + a, y + b, z]]] }
      )
    );
  };
  BAU.teetablett = K => {
    K.platte('eiche', eckrund(-0.21, 0.21, -0.15, 0.15, 0.04), 0, 0.01);
    const P = eckrund(-0.204, 0.204, -0.144, 0.144, 0.04).map(q => [q[0], q[1], 0.016]);
    K.rohr('eiche', P, 0.0075, { zu: true, straff: true, seg: 48, rad: 6 });
    // the pot: belly, spout, handle, lid
    const c = [-0.085, -0.03, 0.01];
    K.dreh(
      'glasurblau',
      c,
      [
        [0, 0],
        [0.042, 0],
        [0.068, 0.03],
        [0.072, 0.06],
        [0.058, 0.095],
        [0.034, 0.108],
        [0.036, 0.111],
        [0.03, 0.118],
        [0.012, 0.126],
        [0, 0.128],
      ],
      { seg: 28 }
    );
    K.kugel('glasurblau', [c[0], c[1], c[2] + 0.136], 0.0105, { seg: [10, 8] });
    K.rohr(
      'glasurblau',
      [
        [c[0] + 0.06, c[1], c[2] + 0.04],
        [c[0] + 0.095, c[1], c[2] + 0.055],
        [c[0] + 0.108, c[1], c[2] + 0.088],
        [c[0] + 0.124, c[1], c[2] + 0.1],
      ],
      0.0095,
      { seg: 14, rad: 9 }
    );
    K.rohr(
      'glasurblau',
      [
        [c[0] - 0.05, c[1], c[2] + 0.095],
        [c[0] - 0.1, c[1], c[2] + 0.092],
        [c[0] - 0.107, c[1], c[2] + 0.055],
        [c[0] - 0.068, c[1], c[2] + 0.035],
      ],
      0.0062,
      { seg: 16, rad: 7 }
    );
    tasse(K, 0.085, 0.045, 0.01, 'glasurcreme', { r: 0.037, h: 0.06, a: -30 });
    tasse(K, 0.115, -0.065, 0.01, 'glasurcreme', { r: 0.037, h: 0.06, a: 70, voll: false });
    kekse(K, -0.03, 0.085, 0.01);
    K.rund('blank', [0.02, -0.03, 0.0125], [0.055, -0.115, 0.0125], 0.0016, { seg: 5 });
    K.kugel('blank', [0.0165, -0.02, 0.0135], 0.0095, { s: [0.75, 1.2, 0.35], seg: [10, 6] });
  };
  BAU.brotbrett = K => {
    K.platte('eiche', eckrund(-0.21, 0.17, -0.12, 0.12, 0.035).concat([]), 0, 0.016);
    K.platte('eiche', eckrund(0.16, 0.21, -0.022, 0.022, 0.016), 0, 0.016);
    // the loaf: a rounded body lying along x, cut at its right end; the crust with its slashes
    const prof = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * PI;
      prof.push([Math.cos(a) * 0.066, 0.016 + 0.012 + Math.sin(a) * 0.072 - (i === 0 || i === 14 ? 0.012 : 0)]);
    }
    K.dreh(
      'kruste',
      [-0.17, 0.0, 0.058],
      [
        [0, 0],
        [0.028, 0.003],
        [0.05, 0.016],
        [0.06, 0.04],
        [0.063, 0.09],
        [0.063, 0.165],
      ],
      { ax: 'x', seg: 22, s: [0.72, 1.08] }
    );
    K.dreh(
      'krume',
      [-0.0045, 0.0, 0.058],
      [
        [0.0595, 0],
        [0, 0.0005],
      ],
      { ax: 'x', seg: 22, s: [0.72, 1.08] }
    );
    for (const x of [-0.135, -0.095, -0.055])
      K.rohr(
        'krume',
        [
          [x - 0.012, -0.034, 0.093],
          [x, 0, 0.1035],
          [x + 0.012, 0.034, 0.093],
        ],
        0.0045,
        { seg: 8, rad: 5 }
      );
    void prof;
    // two slices, one leaning on the other, crumbs, the knife
    const scheibe = (x, y, z, kipp) => {
      K.dreh(
        'kruste',
        [x, y, z],
        [
          [0.061, 0],
          [0.063, 0.001],
          [0.063, 0.01],
          [0.061, 0.011],
        ],
        { ax: 'z', seg: 20, s: [1.05, 0.75], kipp }
      );
      for (const q of [0.0004, 0.0106])
        K.scheibe('krume', [x, y, z + q], 0.061, 'z', { seg: 20, kipp: (kipp || []).slice() });
    };
    scheibe(0.075, 0.03, 0.017);
    scheibe(0.09, -0.005, 0.029, [
      ['y', 7, [0.09, 0, 0.029]],
      ['z', 24, [0.09, 0, 0]],
    ]);
    const R = zufall(2);
    for (let i = 0; i < 16; i++)
      K.kugel('krume', [R.r(-0.02, 0.15), R.r(-0.1, 0.1), 0.0175], R.r(0.001, 0.0024), { seg: [5, 4] });
    K.box('blank', -0.12, 0.05, -0.098, -0.076, 0.0165, 0.018, { kipp: [['z', -5, [0, -0.09, 0]]] });
    K.box('eiche', 0.05, 0.155, -0.099, -0.078, 0.016, 0.031, {
      r: 0.006,
      weich: true,
      kipp: [['z', -5, [0, -0.09, 0]]],
    });
  };
  BAU.apfelschale = K => {
    schuessel(K, 'eiche', 0, 0, 0, 0.15, 0.075, { seg: 30 });
    const R = zufall(5),
      apfel = (x, y, z, st, r, a) => {
        const kipp = [
          ['x', a, [x, y, z]],
          ['z', a * 5, [x, y, z]],
        ];
        K.dreh(
          st,
          [x, y, z],
          [
            [0, -r * 0.72],
            [r * 0.35, -r * 0.86],
            [r * 0.8, -r * 0.55],
            [r, 0.05 * r],
            [r * 0.86, r * 0.6],
            [r * 0.45, r * 0.84],
            [r * 0.14, r * 0.68],
            [0, r * 0.6],
          ],
          { seg: 16, kipp }
        );
        K.rund('holzzweig', [x, y, z + r * 0.6], [x + 0.004, y, z + r * 1.12], 0.0013, { seg: 4, kipp });
      };
    [
      [-0.06, 0.03, 0.05, 'apfel'],
      [0.03, 0.062, 0.05, 'apfelgelb'],
      [0.068, -0.012, 0.05, 'apfel'],
      [0.005, -0.065, 0.05, 'apfelgruen'],
      [-0.07, -0.045, 0.054, 'apfel'],
      [0.0, 0.0, 0.092, 'apfelgelb'],
    ].forEach(([x, y, z, st]) => apfel(x, y, z, st, R.r(0.035, 0.039), R.r(-28, 28)));
    const b = [0.09, 0.055, 0.075];
    K.dreh(
      'birne',
      b,
      [
        [0, -0.034],
        [0.025, -0.03],
        [0.034, -0.006],
        [0.027, 0.018],
        [0.014, 0.038],
        [0.011, 0.05],
        [0, 0.054],
      ],
      {
        seg: 16,
        kipp: [
          ['y', 62, b],
          ['z', 30, b],
        ],
      }
    );
  };
  BAU.einmachglaeser = K => {
    [
      [-0.155, -0.02, 0.05, 0.16, 'kirsche'],
      [-0.04, -0.035, 0.05, 0.16, 'bohne'],
      [0.07, -0.02, 0.05, 0.15, 'gurke'],
      [-0.095, 0.055, 0.036, 0.1, 'honig'],
      [0.01, 0.06, 0.036, 0.095, 'honig'],
      [0.165, 0.0, 0.043, 0.12, 'marmelade'],
    ].forEach(([x, y, r, h, inh], i) => {
      glas(K, x, y, 0, r, h, inh, { deckel: i > 2 ? 'zink' : null });
      if (i < 3) {
        // a glass lid, the rubber ring, the wire clip
        K.rund('glasklar', [x, y, h], [x, y, h + 0.012], r * 0.92, { seg: 14 });
        K.ring('orangelack', [x, y, h], r * 0.92, 0.0032, 'z', { seg: 18, rad: 5 });
        K.rohr(
          'blank',
          [
            [x - r * 0.95, y, h - 0.01],
            [x - r * 0.5, y, h + 0.016],
            [x + r * 0.5, y, h + 0.016],
            [x + r * 0.95, y, h - 0.01],
          ],
          0.0016,
          { seg: 10, rad: 4 }
        );
      }
      // the label on the front of the glass
      const n = 5;
      blatt(K, 'papierzwei', n, 2, (a, b) => {
        const w = 0.62 - (a / (n - 1)) * 1.24;
        return [
          x + Math.sin(w) * (r + 0.0012),
          y + Math.cos(w) * (r + 0.0012),
          b ? h * 0.24 : h * 0.55,
          a / (n - 1),
          1 - b,
        ];
      });
    });
  };
  // ---------------------------------------------------------------- lamps ----------------------------------------------------------------
  const kabel = (K, z0, z1) => {
    K.rund('textilkabel', [0, 0, z0], [0, 0, z1 - 0.02], 0.0028, { seg: 6 });
    K.dreh(
      'schwarzeisen',
      [0, 0, z1],
      [
        [0, -0.03],
        [0.012, -0.03],
        [0.045, -0.012],
        [0.048, 0],
        [0, 0],
      ],
      { seg: 20 }
    );
  };
  BAU.papierlampe = K => {
    const r = 0.23,
      n = 24,
      nz = 23;
    kabel(K, 2 * r * 0.86, 0.72);
    K.hof([0, 0, r * 0.9], 1, { k: 0.5, b: 9, stumm: true });
    K.lampe([0, 0, 0.16], { cd: 3.2, weite: 5.4, gr: 0.24, farbe: 0xffd6a0 });
    blatt(
      K,
      'reispapier',
      n + 1,
      nz,
      (i, j) => {
        const a = -(i / n) * 2 * PI,
          t = 0.16 + (j / (nz - 1)) * (PI - 0.32),
          q = r * (1 - (j % 2) * 0.022) * (1 + 0.004 * Math.sin(i * 2.1 + j));
        return [
          Math.sin(a) * Math.sin(t) * q,
          Math.cos(a) * Math.sin(t) * q,
          r * 0.9 + Math.cos(t) * r * 0.92,
          i / n,
          1 - j / (nz - 1),
        ];
      },
      { gl: true }
    );
    // the wire frame's rings at the openings
    for (const s of [-1, 1])
      K.ring('schwarzeisen', [0, 0, r * 0.9 + s * Math.cos(0.16) * r * 0.92], r * Math.sin(0.16), 0.0014, 'z', {
        seg: 20,
        rad: 4,
      });
  };
  BAU.korblampe = K => {
    kabel(K, 0.27, 0.76);
    const h = 0.26,
      form = t => 0.045 + 0.17 * Math.pow(Math.sin((Math.min(1, t * 1.12) * PI) / 2), 0.75);
    // staves from the collar down, rings of willow woven round them in groups
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 2 * PI;
      K.rohr(
        'weide',
        [0, 0.25, 0.5, 0.75, 1].map(t => [Math.cos(a) * form(t), Math.sin(a) * form(t), h * (1 - t) + 0.004]),
        0.0024,
        { seg: 9, rad: 4 }
      );
    }
    for (const t of [0.03, 0.07, 0.3, 0.34, 0.38, 0.42, 0.62, 0.655, 0.69, 0.725, 0.76, 0.93, 0.965, 0.995]) {
      const n = 44,
        pts = [];
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 2 * PI;
        pts.push([
          Math.cos(a) * (form(t) + (j % 2 ? 0.0042 : -0.0042)),
          Math.sin(a) * (form(t) + (j % 2 ? 0.0042 : -0.0042)),
          h * (1 - t) + 0.004,
        ]);
      }
      K.rohr('weide', pts, 0.0032, { zu: true, seg: n, rad: 4, straff: true });
    }
    K.rund('messing', [0, 0, 0.2], [0, 0, 0.27], 0.017, { seg: 12 });
    birne(K, 0, 0, 0.2, 0.034);
    K.hof([0, 0, 0.13], 0.62, { k: 0.75, b: 9, stumm: true });
    K.lampe([0, 0, 0.04], { cd: 3, weite: 5, gr: 0.12, farbe: 0xffc98a });
  };
  // a bulb hanging from its socket at z
  function birne(K, x, y, z, r, auf) {
    const P = [
      [0, -2.6],
      [0.5, -2.5],
      [0.92, -2.0],
      [1, -1.55],
      [0.8, -0.9],
      [0.4, -0.2],
      [0.36, 0],
    ].map(([a, b]) => [a * r, (auf ? -b : b) * r]);
    K.dreh('gluehbirne', [x, y, z], auf ? P.reverse() : P, { seg: 16, gl: true });
  }
  BAU.glaslampe = K => {
    kabel(K, 0.27, 0.78);
    K.rund('messing', [0, 0, 0.2], [0, 0, 0.27], 0.019, { seg: 14 });
    birne(K, 0, 0, 0.2, 0.026);
    K.hof([0, 0, 0.15], 0.55, { k: 0.85, b: 9, stumm: true });
    K.lampe([0, 0, 0.06], { cd: 2.8, weite: 4.8, gr: 0.1, farbe: 0xffc48a });
    K.dreh(
      'bernsteinglas',
      [0, 0, 0],
      [
        [0.075, 0.0],
        [0.108, 0.03],
        [0.125, 0.085],
        [0.115, 0.14],
        [0.075, 0.185],
        [0.03, 0.21],
        [0.028, 0.228],
      ],
      { seg: 28 }
    );
    K.ring('bernsteinglas', [0, 0, 0.0015], 0.075, 0.0025, 'z', { seg: 28, rad: 5 });
  };
  BAU.stehlampe = K => {
    for (const a of [90, 210, 330]) {
      const c = Math.cos((a * PI) / 180),
        s = Math.sin((a * PI) / 180);
      K.stab('esche', [c * 0.27, s * 0.27, 0], [c * 0.028, s * 0.028, 1.16], 0.024, 0.024, { r: 0.007 });
      K.stab(
        'esche',
        [c * 0.158, s * 0.158, 0.52],
        [Math.cos(((a + 120) * PI) / 180) * 0.158, Math.sin(((a + 120) * PI) / 180) * 0.158, 0.52],
        0.012,
        0.012,
        { r: 0.003 }
      );
    }
    K.dreh(
      'messing',
      [0, 0, 0],
      [
        [0, 1.13],
        [0.046, 1.13],
        [0.048, 1.15],
        [0.03, 1.17],
        [0.012, 1.18],
        [0.012, 1.25],
        [0, 1.25],
      ],
      { seg: 18 }
    );
    birne(K, 0, 0, 1.24, 0.026, true);
    K.hof([0, 0, 1.34], 0.8, { k: 0.5, stumm: true });
    K.lampe([0, 0, 1.28], { cd: 2.6, weite: 4.4, gr: 0.18, farbe: 0xffc98a });
    schirm(K, 0, 0, 1.2, 0.195, 0.145, 0.3, 1.2);
    K.rohr(
      'textilkabel',
      [
        [0, -0.02, 1.13],
        [0.02, -0.1, 0.6],
        [0.05, -0.19, 0.06],
        [0.1, -0.24, 0.006],
        [0.19, -0.25, 0.006],
      ],
      0.0025,
      { seg: 22, rad: 5 }
    );
  };
  // a cloth shade: r0 below, r1 above; its cloth glows through; a seam and a hem
  // (v25-sinn: zs – the socket's height: from there two bent wires go round the bulb and carry the shade, which hung free in the air)
  function schirm(K, x, y, z, r0, r1, h, zs) {
    const n = 30,
      zo = z + h - 0.02;
    if (zs != null)
      for (const s of [-1, 1])
        K.rohr(
          'messing',
          [
            [x, y + s * 0.01, zs],
            [x, y + s * 0.045, zs + (zo - zs) * 0.25],
            [x, y + s * 0.045, zs + (zo - zs) * 0.7],
            [x, y, zo],
          ],
          0.0016,
          { seg: 12, rad: 4 }
        );
    for (const s of [1, -1])
      blatt(
        K,
        'schirmstoff',
        n + 1,
        2,
        (i, j) => {
          const a = -s * (i / n) * 2 * PI,
            r = (j ? r0 : r1) - (s < 0 ? 0.0015 : 0);
          return [x + Math.sin(a) * r, y + Math.cos(a) * r, j ? z : z + h, (i / n) * 4, 1 - j];
        },
        { gl: true }
      );
    K.ring('leinenband', [x, y, z + 0.004], r0, 0.0032, 'z', { seg: n, rad: 5 });
    K.ring('leinenband', [x, y, z + h - 0.004], r1, 0.0032, 'z', { seg: n, rad: 5 });
    for (const a of [0, 60, 120]) {
      const c = Math.cos((a * PI) / 180) * (r1 - 0.002),
        q = Math.sin((a * PI) / 180) * (r1 - 0.002);
      K.rund('messing', [x - c, y - q, z + h - 0.02], [x + c, y + q, z + h - 0.02], 0.0014, { seg: 4 });
    }
  }
  BAU.tischlampe = K => {
    K.dreh(
      'glasursalbei',
      [0, 0, 0],
      [
        [0, 0],
        [0.05, 0],
        [0.053, 0.006],
        [0.066, 0.05],
        [0.07, 0.085],
        [0.052, 0.13],
        [0.022, 0.165],
        [0.018, 0.19],
        [0, 0.19],
      ],
      { seg: 26 }
    );
    K.rund('messing', [0, 0, 0.19], [0, 0, 0.235], 0.011, { seg: 12 });
    birne(K, 0, 0, 0.23, 0.022, true);
    K.hof([0, 0, 0.3], 0.5, { k: 0.5, stumm: true });
    K.lampe([0, 0, 0.27], { cd: 1.7, weite: 3.4, gr: 0.12, farbe: 0xffc98a });
    schirm(K, 0, 0, 0.21, 0.13, 0.085, 0.19, 0.225);
  };
  BAU.windlichter = K => {
    [
      [-0.105, 0.0, 0.05, 0.13, 0.05],
      [0.025, -0.045, 0.053, 0.2, 0.11],
      [0.108, 0.045, 0.045, 0.1, 0.035],
    ].forEach(([x, y, r, h, k]) => {
      K.dreh(
        'glasklar',
        [x, y, 0],
        [
          [0, 0.004],
          [r * 0.85, 0.004],
          [r * 0.9, 0],
          [r, 0.012],
          [r, h],
        ],
        { seg: 20 }
      );
      K.ring('glasklar', [x, y, h], r, 0.0016, 'z', { seg: 20, rad: 4 });
      K.scheibe('sand', [x, y, 0.011], r * 0.9, 'z', { seg: 16 });
      kerze(K, x, y, 0.011, r * 0.56, k);
    });
  };
  BAU.lichterglas = K => {
    K.dreh(
      'glasklar',
      [0, 0, 0],
      [
        [0, 0.004],
        [0.07, 0.004],
        [0.075, 0],
        [0.083, 0.015],
        [0.083, 0.2],
        [0.06, 0.24],
        [0.057, 0.265],
      ],
      { seg: 24 }
    );
    K.rund('eiche', [0, 0, 0.262], [0, 0, 0.29], 0.062, { seg: 22 });
    const R = zufall(14),
      pts = [];
    for (let i = 0; i < 34; i++) {
      const a = i * 1.9,
        r = R.r(0.02, 0.066);
      pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.014 + (i / 34) * 0.2 + R.r(-0.012, 0.012)]);
    }
    K.rohr('messing', pts, 0.0008, { seg: 120, rad: 3 });
    K.hof([0, 0, 0.12], 0.4, { k: 0.8, stumm: true });
    K.lampe([0, 0, 0.14], { cd: 1.4, weite: 2.8, gr: 0.1, farbe: 0xffc070 });
    pts.forEach(
      (p, i) => i % 2 || K.kugel('gluehbirne', [p[0], p[1], Math.max(0.012, p[2])], 0.0042, { seg: [7, 5], gl: true })
    );
  };
  BAU.wandlampe = K => {
    K.rund('messing', [0, -0.2, 0.16], [0, -0.186, 0.16], 0.042, { seg: 22 });
    K.rohr(
      'messing',
      [
        [0, -0.186, 0.16],
        [0, -0.1, 0.16],
        [0, -0.06, 0.2],
        [0, 0.0, 0.33],
        [0, 0.05, 0.345],
        [0, 0.1, 0.31],
        [0, 0.12, 0.225],
      ],
      0.0062,
      { seg: 40, rad: 8 }
    );
    K.kugel('messing', [0, -0.07, 0.178], 0.011, { seg: [10, 8] });
    K.dreh(
      'lackgruen',
      [0, 0.12, 0.09],
      [
        [0.082, 0],
        [0.084, 0.002],
        [0.07, 0.055],
        [0.034, 0.105],
        [0.018, 0.122],
        [0.016, 0.14],
        [0, 0.142],
      ],
      { seg: 26 }
    );
    K.dreh(
      'emaille',
      [0, 0.12, 0.0895],
      [
        [0.018, 0.115],
        [0.034, 0.1],
        [0.068, 0.052],
        [0.08, 0.001],
      ],
      { seg: 26 }
    );
    birne(K, 0, 0.12, 0.2, 0.024);
    K.hof([0, 0.12, 0.13], 0.36, { k: 0.8, b: 9, stumm: true });
    K.lampe([0, 0.14, 0.05], { cd: 2, weite: 3.4, gr: 0.08, farbe: 0xffc98a });
    K.rohr(
      'textilkabel',
      [
        [0, -0.19, 0.12],
        [0.004, -0.194, 0.06],
        [0, -0.196, 0],
      ],
      0.0025,
      { seg: 8, rad: 5 }
    );
  };
  // ---------------------------------------------------------------- sauna ----------------------------------------------------------------
  BAU.badetuecher = K => {
    [
      ['frotteeweiss', -0.13, 0.066],
      ['frotteeblau', 0.0, 0.066],
      ['frotteeweiss', 0.13, 0.066],
      ['frotteeweiss', -0.065, 0.18],
      ['frotteeblau', 0.066, 0.18],
    ].forEach(([m, x, z]) => rolle(K, m, x, 0, z, 0.065, 0.3));
    K.box('seife', 0.12, 0.185, -0.03, 0.02, 0.14, 0.165, { r: 0.01, weich: true, kipp: [['z', 14, [0.15, 0, 0]]] });
  };
  BAU.bademantel = K => {
    const yb = -0.085,
      z = 1.2,
      n = 33,
      nv = 18,
      l = 1.17;
    K.box('hell', -0.05, 0.05, yb, yb + 0.018, z - 0.03, z + 0.08, { r: 0.006, g: 'z' });
    K.rund('hell', [0, yb + 0.018, z + 0.02], [0, yb + 0.09, z + 0.035], 0.012, { seg: 10 });
    blatt(K, 'frotteetuch', n, nv, (i, j) => {
      const a = -(i / (n - 1)) * 2 * PI,
        v = j / (nv - 1),
        br =
          0.235 * Math.min(1, 0.14 + Math.pow(v / 0.2, 0.75)) * (1 - 0.24 * Math.exp(-Math.pow((v - 0.5) / 0.11, 2))),
        ti = 0.066 * Math.min(1, 0.35 + v * 2.4),
        f = 1 + (0.12 * Math.sin(a * 5 + 1) + 0.09 * Math.sin(a * 9 + 2)) * Math.min(1, v * 2);
      return [
        Math.sin(a) * br * f,
        Math.max(yb + 0.012, yb + 0.014 + ti + Math.cos(a) * ti * f),
        z + 0.03 - v * l - 0.05 * Math.pow(Math.sin(a), 2) * Math.min(1, v * 5),
        (i / (n - 1)) * 1.2,
        v * l,
      ];
    });
    for (const s of [-1, 1])
      K.rohr(
        'frotteetuch',
        [
          [s * 0.17, yb + 0.06, z - 0.2],
          [s * 0.2, yb + 0.07, z - 0.42],
          [s * 0.2, yb + 0.085, z - 0.62],
          [s * 0.185, yb + 0.1, z - 0.76],
        ],
        0.046,
        { seg: 14, rad: 10 }
      );
    // the shawl collar and the belt with its hanging ends
    for (const s of [-1, 1])
      K.rohr(
        'frotteeweiss',
        [
          [s * 0.012, yb + 0.1, z + 0.02],
          [s * 0.052, yb + 0.125, z - 0.12],
          [s * 0.045, yb + 0.15, z - 0.34],
          [s * 0.008, yb + 0.152, z - 0.56],
        ],
        0.018,
        { seg: 18, rad: 8 }
      );
    K.rohr(
      'frotteeblau',
      [
        [-0.15, yb + 0.11, z - 0.56],
        [-0.06, yb + 0.15, z - 0.575],
        [0.06, yb + 0.15, z - 0.575],
        [0.15, yb + 0.11, z - 0.56],
      ],
      0.014,
      { seg: 14, rad: 7 }
    );
    for (const [s, q] of [
      [-0.02, 0.95],
      [0.03, 0.88],
    ])
      K.rohr(
        'frotteeblau',
        [
          [s * 0.3, yb + 0.16, z - 0.575],
          [s, yb + 0.164, z - 0.7],
          [s * 1.4, yb + 0.158, z - q],
        ],
        0.0105,
        { seg: 12, rad: 7 }
      );
  };
  BAU.saunahocker = K => {
    const m = 'hell',
      z = 0.45;
    beine(K, m, -0.185, 0.185, -0.155, 0.155, z - 0.022, 0.036);
    for (const y of [-0.15, 0.13]) K.box(m, -0.15, 0.15, y, y + 0.02, z - 0.085, z - 0.022, { r: 0.004, g: 'x' });
    for (let i = 0; i < 4; i++)
      K.box(m, -0.2, 0.2, -0.17 + i * 0.0865, -0.17 + i * 0.0865 + 0.08, z - 0.022, z, { r: 0.005, g: 'x' });
    W.ueberwurf(K, 'frotteetuch', -0.17, 0.02, -0.14, 0.172, z + 0.002, 0.2, 0.05, { k: 3, nu: 8 });
    // the oil bottle, a brush, the bundle of birch twigs
    K.dreh(
      'bernsteinglas',
      [0.09, -0.08, z],
      [
        [0, 0],
        [0.026, 0],
        [0.028, 0.005],
        [0.028, 0.075],
        [0.011, 0.095],
        [0.011, 0.118],
      ],
      { seg: 16 }
    );
    K.rund('kork', [0.09, -0.08, z + 0.112], [0.09, -0.08, z + 0.13], 0.0105, { seg: 10 });
    K.box('eiche', 0.055, 0.125, 0.03, 0.14, z + 0.018, z + 0.036, { r: 0.012, weich: true });
    K.box('seil', 0.061, 0.119, 0.036, 0.134, z, z + 0.019, { r: 0.003 });
    const R = zufall(9),
      BL = [];
    for (let i = 0; i < 14; i++) {
      const a = R.r(-0.07, 0.07),
        e = [-0.075 + a * 1.2, -0.11 + R.r(-0.05, 0.05), z + 0.05 + R.r(0, 0.07)],
        s0 = [0.16 + R.r(-0.008, 0.008), -0.02 + R.r(-0.01, 0.01), z + 0.05];
      void s0;
      K.rohr('holzzweig', [[0.03, -0.02 + a * 0.2, z + 0.035], [-0.03, -0.06 + a, z + 0.05], e], 0.0013, {
        seg: 5,
        rad: 4,
      });
      for (let j = 0; j < 7; j++) {
        const t = 0.35 + (0.65 * j) / 6;
        BL.push([
          0.03 + (e[0] - 0.03) * t,
          -0.02 + (e[1] + 0.02) * t,
          z + 0.035 + (e[2] - z - 0.035) * t,
          R.r(0, 360),
          R.r(0, 60),
          R.r(0.03, 0.045),
          R.r(-30, 30),
        ]);
      }
    }
    K.blatt('blatt', 'oval', BL);
    K.ring('seil', [0.022, -0.025, z + 0.036], 0.011, 0.004, 'x', { seg: 12 });
  };
  BAU.fusswanne = K => {
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * PI,
        a1 = ((i + 0.97) / n) * 2 * PI,
        p = (a, r) => [Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.86];
      K.platte('hell', [p(a0, 0.225), p(a1, 0.225), p(a1, 0.245), p(a0, 0.245)], 0, i % 10 === 0 ? 0.26 : 0.21);
    }
    K.platte(
      'hell',
      Array.from({ length: 24 }, (_, i) => [
        Math.cos((i / 24) * 2 * PI) * 0.226,
        Math.sin((i / 24) * 2 * PI) * 0.226 * 0.86,
      ]),
      0.02,
      0.04
    );
    for (const z of [0.05, 0.165]) K.ring('kupfer', [0, 0, z], 0.2465, 0.004, 'z', { seg: 40, rad: 5, s: [1, 0.862] });
    K.platte(
      'klarwasser',
      Array.from({ length: 24 }, (_, i) => [
        Math.cos((i / 24) * 2 * PI) * 0.224,
        Math.sin((i / 24) * 2 * PI) * 0.224 * 0.86,
      ]),
      0.14,
      0.15
    );
    const R = zufall(7);
    K.blatt(
      'blatthell',
      'oval',
      Array.from({ length: 7 }, () => [R.r(-0.13, 0.13), R.r(-0.1, 0.1), 0.152, R.r(0, 360), 0, R.r(0.03, 0.05), 0])
    );
  };
  void decke;
  return { DINGE, BAU, hilfe: { eckrund, birne, schirm, kabel, rolle } };
};
