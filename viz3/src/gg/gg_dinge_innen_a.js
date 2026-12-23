// ===================== natur-innen: things for inside, part A – sleeping, sitting, tables, cloth (pure) =====================
// Falko, 22.12.2026: „mehr Interieur … aller Couleur … möglichst sehr realistisch“, „wirklich schöne kleine Details“. Same form as the entries and the
// builders of gg/gg_dinge_daten.js; gathered by gg/gg_dinge_innen.js. The parts of a thing are pure data.
export const INNEN_A = (H, W) => {
  const { sitz, zufall } = H,
    { PI, blatt, decke, kissen, falz, ueberwurf, stapel, offen, tasse, beine } = W;
  const L = 'laube',
    S = 'sauna',
    U = 'schuppen',
    G = 'glas',
    D = 'draussen';
  const liegen = (o = {}) => Object.assign({ art: 'liegen', at: [0, 0], eye: 0.72, yaw: 0 }, o);
  const DINGE = [
    {
      id: 'bett-einzel',
      name: 'Bett, frisch bezogen',
      text: 'Fichtenbett mit Leinenbezug, dickem Kissen und Wolldecke am Fußende.',
      kat: 'schlafen',
      bau: 'bettEinzel',
      mass: [2.06, 0.87, 1.05],
      passt: [L],
      nutzen: [liegen({ yaw: 90, eye: 0.74 })],
      preis: 480,
      such: 'schlafen gästebett bettzeug leinen',
    },
    {
      id: 'bett-doppel',
      name: 'Doppelbett mit Quilt',
      text: 'Breites Bett, zwei Kissen, Leinen und ein Quilt aus bunten Flicken.',
      kat: 'schlafen',
      bau: 'bettDoppel',
      mass: [2.06, 0.93, 1.47],
      passt: [L],
      nutzen: [liegen({ yaw: 90, eye: 0.76, at: [0, 0.3] }), liegen({ yaw: 90, eye: 0.76, at: [0, -0.3] })],
      preis: 890,
      such: 'schlafen gästebett patchwork',
    },
    {
      id: 'tagesbett-kissen',
      name: 'Tagesbett mit Kissen',
      text: 'Liege an der Wand: Polster, fünf Kissen, eine Decke halb heruntergerutscht.',
      kat: 'schlafen',
      bau: 'tagesbettKissen',
      mass: [1.95, 0.86, 0.91],
      passt: [L, G],
      nutzen: [liegen({ yaw: 90, eye: 0.7 }), sitz(0.12, 0.46, { at: [0.45, 0.2] })],
      preis: 420,
      such: 'daybed sofa liege lesen',
    },
    {
      id: 'etagenbett',
      name: 'Etagenbett mit Schubladen',
      text: 'Zwei Betten übereinander, Leiter, zwei große Schubladen darunter.',
      kat: 'schlafen',
      bau: 'etagenbett',
      mass: [2.06, 1.72, 0.99],
      passt: [L],
      nutzen: [liegen({ yaw: 90, eye: 0.68 })],
      preis: 760,
      such: 'kinder hochbett koje schlafen',
    },
    {
      id: 'schlafmatte',
      name: 'Matratze am Boden',
      text: 'Zusammenrollbare Matratze mit Schlafsack und Kissen, für Besuch.',
      kat: 'schlafen',
      bau: 'schlafmatte',
      mass: [1.94, 0.23, 0.82],
      passt: [L],
      nutzen: [liegen({ yaw: 90, eye: 0.42 })],
      preis: 120,
      such: 'futon gäste kinder schlafen schlafsack',
    },
    {
      id: 'katzenkorb',
      name: 'Katzenkorb',
      text: 'Weidenkorb mit weichem Kissen. Die Katze schläft schon darin.',
      kat: 'schlafen',
      bau: 'katzenkorb',
      mass: [0.56, 0.25, 0.48],
      passt: [L, G],
      preis: 35,
      such: 'katze tier korb',
    },
    {
      id: 'fellsessel',
      name: 'Sessel mit Schaffell',
      text: 'Eichensessel mit Leinenpolster, über der Lehne ein Schaffell.',
      kat: 'sitzen',
      bau: 'fellsessel',
      mass: [0.72, 0.94, 0.82],
      passt: [L, G],
      nutzen: [sitz(0.05, 0.42, { eye: 1.12 })],
      preis: 390,
      such: 'lesen leseecke fell gemütlich',
    },
    {
      id: 'sofa-klein',
      name: 'Kleines Sofa',
      text: 'Zweisitzer mit losen Kissen, eine Decke über die Armlehne geworfen.',
      kat: 'sitzen',
      bau: 'sofaKlein',
      mass: [1.54, 0.84, 0.83],
      passt: [L, G],
      nutzen: [sitz(0.06, 0.44, { at: [-0.33, 0.06], eye: 1.14 }), sitz(0.06, 0.44, { at: [0.33, 0.06], eye: 1.14 })],
      preis: 640,
      such: 'couch zweisitzer polster',
    },
    {
      id: 'haengetuch',
      name: 'Hängesitz aus Tuch',
      text: 'Sitztuch am Holzstab, hängt an einem Seil vom Sparren.',
      kat: 'sitzen',
      bau: 'haengesessel',
      mass: [0.94, 1.64, 0.78],
      decke: true,
      seil: 0.006,
      unten: 0.3,
      passt: [L, G],
      nutzen: [sitz(0.02, 0.42, { eye: 1.12 })],
      preis: 75,
      such: 'schaukel hängematte seil',
    },
    {
      id: 'truhenbank',
      name: 'Truhenbank mit Polster',
      text: 'Unter der Sitzfläche ist Platz für Decken, zwei Kissen lehnen hinten.',
      kat: 'sitzen',
      bau: 'truhenbank',
      mass: [1.2, 0.82, 0.5],
      passt: [L, G],
      nutzen: [sitz(0.04, 0.48, { at: [-0.28, 0.04] }), sitz(0.04, 0.48, { at: [0.28, 0.04] })],
      preis: 260,
      such: 'fensterbank sitzbank kiste stauraum',
    },
    {
      id: 'sitzpuff',
      name: 'Sitzkissen, gestrickt',
      text: 'Rundes, festes Kissen aus dicker Wolle. Auch für die Füße.',
      kat: 'sitzen',
      bau: 'sitzpuff',
      mass: [0.52, 0.32, 0.52],
      passt: [L, G],
      nutzen: [sitz(0, 0.32, { eye: 1.02 })],
      preis: 60,
      such: 'pouf hocker wolle boden',
    },
    {
      id: 'bodenkissen',
      name: 'Bodenkissen, drei Stück',
      text: 'Zwei liegen aufeinander, eins daneben.',
      kat: 'sitzen',
      bau: 'bodenkissen',
      mass: [1.16, 0.23, 0.69],
      passt: [L, G],
      nutzen: [sitz(0, 0.22, { at: [-0.24, 0], eye: 0.94 })],
      preis: 70,
      such: 'kinder spielen boden',
    },
    {
      id: 'dreibein',
      name: 'Melkschemel mit Fell',
      text: 'Dreibeiniger Schemel aus Eiche, wackelt auf keinem Boden.',
      kat: 'sitzen',
      bau: 'dreibein',
      mass: [0.37, 0.45, 0.37],
      passt: [L, S, G, U],
      nutzen: [sitz(0, 0.45)],
      preis: 55,
      such: 'hocker schemel fell',
    },
    {
      id: 'schreibtisch',
      name: 'Schreibtisch',
      text: 'Eichenplatte, zwei Schubladen, eine Arbeit liegt noch da.',
      kat: 'tisch',
      bau: 'schreibtisch',
      mass: [1.2, 0.87, 0.6],
      passt: [L],
      preis: 340,
      such: 'arbeiten schreiben lernen büro',
    },
    {
      id: 'wandklapptisch',
      name: 'Klapptisch an der Wand',
      text: 'Nimmt fast keinen Platz: heruntergeklappt nur ein Brett.',
      kat: 'tisch',
      bau: 'wandklapptisch',
      mass: [0.9, 0.52, 0.5],
      wand: true,
      hoch: 0.25,
      passt: [L, G, U],
      preis: 95,
      such: 'klapptisch wandtisch klein platz',
    },
    {
      id: 'baumscheibe',
      name: 'Tisch aus einer Baumscheibe',
      text: 'Dicke Scheibe Fichte mit Rinde und Trockenriss auf drei Beinen.',
      kat: 'tisch',
      bau: 'baumscheibe',
      mass: [0.6, 0.42, 0.53],
      passt: [L, S, G],
      preis: 140,
      such: 'couchtisch beistelltisch stamm rund',
    },
    {
      id: 'kindertisch',
      name: 'Kindertisch mit Hockern',
      text: 'Niedriger Tisch, zwei Hocker, Buntstifte und ein angefangenes Bild.',
      kat: 'tisch',
      bau: 'kindertisch',
      mass: [1.17, 0.53, 0.6],
      passt: [L],
      nutzen: [sitz(0, 0.3, { at: [-0.45, 0], eye: 0.98, yaw: 90 })],
      preis: 90,
      such: 'kinder malen spielen',
    },
    {
      id: 'kelim',
      name: 'Gewebter Teppich',
      text: 'Flach gewebte Wolle mit Rauten und Fransen, 2 × 1,3 m.',
      kat: 'deko',
      bau: 'kelim',
      mass: [2.1, 0.01, 1.32],
      flach: true,
      passt: [L, G],
      preis: 180,
      such: 'teppich boden wolle muster',
    },
    {
      id: 'rundteppich',
      name: 'Runder geflochtener Teppich',
      text: 'Aus Stoffstreifen geflochten und zur Schnecke genäht, 1,5 m.',
      kat: 'deko',
      bau: 'rundteppich',
      mass: [1.5, 0.02, 1.5],
      flach: true,
      passt: [L, G],
      preis: 95,
      such: 'teppich rund boden',
    },
    {
      id: 'rundteppich-klein',
      name: 'Kleiner runder Teppich',
      text: 'Geflochten, 1 m im Durchmesser, vor Bett oder Sessel.',
      kat: 'deko',
      bau: 'rundteppich',
      par: { r: 0.5 },
      mass: [1, 0.02, 1],
      flach: true,
      passt: [L, G, S],
      preis: 50,
      such: 'teppich rund boden',
    },
    {
      id: 'schaffell',
      name: 'Schaffell am Boden',
      text: 'Naturweißes Fell mit dichten Locken.',
      kat: 'deko',
      bau: 'schaffell',
      mass: [0.63, 0.04, 1],
      flach: true,
      passt: [L, S],
      preis: 85,
      such: 'fell teppich weich',
    },
    {
      id: 'vorhang-leinen',
      name: 'Leinenvorhang, zwei Schals',
      text: 'Fällt von der Stange in weichen Falten bis unter das Fensterbrett.',
      kat: 'deko',
      bau: 'vorhangLeinen',
      mass: [1.32, 1.27, 0.12],
      wand: true,
      fenster: true,
      hoch: 0.72,
      passt: [L, G],
      preis: 60,
      such: 'gardine fenster vorhang stoff',
    },
    {
      id: 'vorhang-kurz',
      name: 'Kurzer Leinenvorhang',
      text: 'Zwei schmale Schals, enden am Fensterbrett.',
      kat: 'deko',
      bau: 'vorhangLeinen',
      par: { w: 0.47, l: 0.88 },
      mass: [1.06, 0.92, 0.12],
      wand: true,
      fenster: true,
      hoch: 1.03,
      passt: [L, G, U],
      preis: 40,
      such: 'gardine fenster vorhang stoff kurz',
    },
    {
      id: 'deckenstapel',
      name: 'Gefaltete Decken',
      text: 'Drei Wolldecken, ordentlich gefaltet, für kühle Abende.',
      kat: 'deko',
      bau: 'deckenstapel',
      mass: [0.43, 0.25, 0.33],
      klein: true,
      passt: [L, S, G],
      preis: 110,
      such: 'wolldecke plaid warm',
    },
    {
      id: 'staffelei',
      name: 'Staffelei mit Bild',
      text: 'Feldstaffelei aus Buche, die Landschaft ist fast fertig.',
      kat: 'geraet',
      bau: 'staffelei',
      mass: [0.7, 1.69, 0.78],
      passt: [L, G],
      preis: 85,
      such: 'atelier malen kunst leinwand',
    },
    {
      id: 'kinderzelt',
      name: 'Spielzelt',
      text: 'Vier Stangen, ein Baumwolltuch, drinnen ein Kissen.',
      kat: 'schlafen',
      bau: 'kinderzelt',
      mass: [1.22, 1.61, 1.22],
      passt: [L],
      preis: 70,
      such: 'kinder tipi höhle spielen',
    },
  ];
  const BAU = {};
  // a bed: posts, side boards, the mattress in its sheet, the duvet turned down, pillows; its head at −x
  function bettgestell(K, y0, y1, o = {}) {
    const m = o.m || 'fichte',
      x0 = -1.03,
      x1 = 1.03;
    for (const [x, h] of [
      [x0, o.kopf || 0.86],
      [x1 - 0.06, o.fuss || 0.52],
    ])
      for (const y of [y0, y1 - 0.06]) {
        K.box(m, x, x + 0.06, y, y + 0.06, 0, h, { r: 0.007, g: 'z' });
        K.kugel(m, [x + 0.03, y + 0.03, h - 0.004], 0.024, { s: [1, 1, 0.55], seg: [12, 6] });
      }
    // the head: three boards between the posts and a rounded rail; the foot lower
    const bretter = (x, h, n) => {
      const z0 = 0.3,
        t = (h - 0.07 - z0) / n;
      for (let i = 0; i < n; i++)
        K.box(m, x + 0.018, x + 0.042, y0 + 0.05, y1 - 0.05, z0 + i * t + 0.002, z0 + (i + 1) * t - 0.002, {
          r: 0.004,
          g: 'y',
        });
      K.box(m, x + 0.008, x + 0.052, y0 + 0.05, y1 - 0.05, h - 0.075, h - 0.03, { r: 0.012, g: 'y' });
    };
    bretter(x0, o.kopf || 0.86, 4);
    bretter(x1 - 0.06, o.fuss || 0.52, 1);
    for (const y of [y0 + 0.012, y1 - 0.037])
      K.box(m, x0 + 0.05, x1 - 0.05, y, y + 0.025, 0.21, 0.37, { r: 0.006, g: 'x' });
    // slats seen from the side, dark under the bed
    for (let i = 0; i < 7; i++)
      K.box(m, -0.9 + i * 0.29, -0.82 + i * 0.29, y0 + 0.04, y1 - 0.04, 0.3, 0.318, { g: 'y' });
  }
  BAU.bettEinzel = K => {
    bettgestell(K, -0.49, 0.49);
    decke(K, 'leinenweiss', -0.965, 0.965, -0.445, 0.445, 0.485, 0.165, {
      r: 0.05,
      bauch: 0.012,
      knitter: 0.003,
      nx: 6,
      ny: 6,
      k: 3,
    });
    // the duvet: thick, turned down at the head, hanging over the front side more than behind
    decke(K, 'bettzeug', -0.5, 0.955, -0.472, 0.478, 0.585, 0.24, {
      r: 0.075,
      fall: [0.09, 0.1, 0.2, 0.16],
      bauch: 0.02,
      knitter: 0.011,
      saum: 0.016,
      nx: 13,
      ny: 9,
      k: 7,
    });
    decke(K, 'leinenweiss', -0.6, -0.36, -0.468, 0.474, 0.604, 0.2, {
      r: 0.05,
      fall: [0.06, 0.02, 0.18, 0.13],
      bauch: 0.012,
      knitter: 0.006,
      saum: 0.01,
      nx: 4,
      ny: 9,
      k: 5,
    });
    kissen(K, 'leinenweiss', [-0.79, 0.0, 0.585], [0.4, 0.74, 0.17], {
      k: 4,
      delle: 0.03,
      kipp: [['y', -12, [-0.79, 0, 0.55]]],
    });
    // the wool blanket across the foot end, not quite straight
    decke(K, 'wollplaid', 0.42, 0.9, -0.508, 0.514, 0.61, 0.3, {
      r: 0.08,
      fall: [0.012, 0.012, 0.23, 0.19],
      bauch: 0.018,
      knitter: 0.008,
      saum: 0.007,
      nx: 6,
      ny: 9,
      k: 7,
      kipp: [['z', 3, [0.65, 0, 0]]],
    });
  };
  BAU.bettDoppel = K => {
    bettgestell(K, -0.73, 0.73, { kopf: 0.92, fuss: 0.5, m: 'laerche' });
    decke(K, 'leinenweiss', -0.965, 0.965, -0.69, 0.69, 0.485, 0.165, { r: 0.05, bauch: 0.012, knitter: 0.003, k: 3 });
    decke(K, 'quilt', -0.48, 0.955, -0.712, 0.716, 0.58, 0.26, {
      r: 0.07,
      fall: [0.08, 0.1, 0.2, 0.18],
      bauch: 0.022,
      knitter: 0.01,
      saum: 0.016,
      nx: 13,
      ny: 12,
      k: 9,
    });
    decke(K, 'leinenweiss', -0.58, -0.32, -0.708, 0.712, 0.598, 0.2, {
      r: 0.05,
      fall: [0.06, 0.02, 0.18, 0.14],
      bauch: 0.012,
      knitter: 0.007,
      saum: 0.01,
      nx: 4,
      ny: 12,
      k: 5,
    });
    kissen(K, 'leinenweiss', [-0.79, 0.35, 0.585], [0.4, 0.66, 0.17], {
      k: 4,
      delle: 0.03,
      kipp: [
        ['y', -12, [-0.79, 0, 0.55]],
        ['z', 4, [-0.79, 0.35, 0]],
      ],
    });
    kissen(K, 'leinenweiss', [-0.79, -0.35, 0.585], [0.4, 0.66, 0.17], {
      k: 6,
      delle: 0.02,
      kipp: [
        ['y', -14, [-0.79, 0, 0.55]],
        ['z', -3, [-0.79, -0.35, 0]],
      ],
    });
    kissen(K, 'leinensenf', [-0.64, 0.05, 0.69], [0.3, 0.42, 0.13], {
      k: 2,
      kipp: [
        ['y', -38, [-0.64, 0, 0.66]],
        ['z', 9, [-0.64, 0.05, 0]],
      ],
    });
  };
  BAU.tagesbettKissen = K => {
    const m = 'laerche';
    for (const s of [-1, 1]) {
      const x = s * 0.95;
      for (const y of [-0.41, 0.38]) K.box(m, x - 0.025, x + 0.025, y, y + 0.05, 0, 0.6, { r: 0.007, g: 'z' });
      K.box(m, x - 0.026, x + 0.026, -0.43, 0.44, 0.585, 0.615, { r: 0.012, g: 'y' });
      for (let i = 0; i < 4; i++)
        K.box(m, x - 0.011, x + 0.011, -0.28 + i * 0.17, -0.23 + i * 0.17, 0.3, 0.59, { r: 0.004, g: 'z' });
      K.box(m, x - 0.014, x + 0.014, -0.4, 0.42, 0.22, 0.31, { r: 0.004, g: 'y' });
    }
    for (const y of [-0.4, 0.395]) K.box(m, -0.94, 0.94, y, y + 0.024, 0.2, 0.3, { r: 0.006, g: 'x' });
    decke(K, 'leinen', -0.915, 0.915, -0.4, 0.41, 0.435, 0.145, {
      r: 0.045,
      bauch: 0.014,
      knitter: 0.003,
      nx: 6,
      ny: 6,
      k: 2,
    });
    // the cushions along the wall
    const reihe = [
      [-0.68, 'leinensalbei', 0.5, 0.17, 72, 4],
      [-0.2, 'leinen', 0.5, 0.18, 70, -5],
      [0.29, 'leinenrost', 0.48, 0.17, 73, 6],
      [0.7, 'leinensalbei', 0.46, 0.17, 71, -3],
    ];
    reihe.forEach(([x, st, w, h, a, z], i) =>
      kissen(K, st, [x, -0.29, 0.645], [w, 0.44, h], {
        k: i + 1,
        kipp: [
          ['x', 180 - a, [x, -0.29, 0.645]],
          ['z', z, [x, -0.29, 0]],
        ],
      })
    );
    kissen(K, 'leinensenf', [-0.5, -0.14, 0.575], [0.36, 0.34, 0.14], {
      k: 9,
      kipp: [
        ['x', 128, [-0.5, -0.14, 0.575]],
        ['z', -14, [-0.5, -0.14, 0]],
      ],
    });
    // a throw slipped over the front edge
    decke(K, 'wollplaid', 0.18, 0.72, -0.3, 0.462, 0.47, 0.3, {
      r: 0.05,
      fall: [0.012, 0.012, 0.3, 0.012],
      bauch: 0.014,
      knitter: 0.013,
      saum: 0.012,
      nx: 9,
      ny: 9,
      k: 11,
      kipp: [['z', -3, [0.45, 0.4, 0]]],
    });
  };
  BAU.etagenbett = K => {
    const m = 'fichte';
    for (const x of [-1.03, 0.97])
      for (const y of [-0.49, 0.43]) K.box(m, x, x + 0.06, y, y + 0.06, 0, 1.72, { r: 0.007, g: 'z' });
    for (const zb of [0.3, 1.18]) {
      for (const y of [-0.478, 0.452]) K.box(m, -0.98, 0.98, y, y + 0.026, zb, zb + 0.15, { r: 0.006, g: 'x' });
      for (const x of [-1.015, 0.985]) {
        K.box(m, x, x + 0.03, -0.44, 0.44, zb, zb + 0.15, { r: 0.005, g: 'y' });
        K.box(m, x, x + 0.03, -0.44, 0.44, zb + 0.28, zb + 0.37, { r: 0.005, g: 'y' });
      }
      for (let i = 0; i < 9; i++)
        K.box(m, -0.93 + i * 0.215, -0.85 + i * 0.215, -0.45, 0.45, zb + 0.05, zb + 0.068, { g: 'y' });
      const o = zb > 1 ? 0 : 1;
      decke(K, 'leinenweiss', -0.96, 0.96, -0.43, 0.43, zb + 0.19, 0.11, {
        r: 0.04,
        bauch: 0.01,
        knitter: 0.003,
        nx: 6,
        ny: 6,
        k: 3 + o,
      });
      decke(K, o ? 'bettzeugblau' : 'bettzeug', -0.52, 0.95, -0.436, 0.44, zb + 0.265, 0.14, {
        r: 0.06,
        fall: [0.07, 0.07, 0.11, 0.09],
        bauch: 0.03,
        knitter: 0.013,
        nx: 12,
        ny: 8,
        k: 5 + o * 3,
      });
      kissen(K, 'leinenweiss', [-0.78, 0.02, zb + 0.275], [0.36, 0.66, 0.14], {
        k: 4 + o,
        delle: 0.02,
        kipp: [['y', -8, [-0.78, 0, zb + 0.25]]],
      });
    }
    // the guard of the upper bed, open where the ladder is
    K.box(m, -0.98, 0.4, 0.452, 0.476, 1.46, 1.54, { r: 0.008, g: 'x' });
    K.box(m, 0.36, 0.4, 0.45, 0.478, 1.2, 1.56, { r: 0.005, g: 'z' });
    // the ladder
    for (const x of [0.46, 0.84]) K.stab(m, [x, 0.487, 0.005], [x, 0.487, 1.6], 0.045, 0.026, { r: 0.005 });
    for (let i = 0; i < 5; i++)
      K.rund(m, [0.46, 0.487, 0.28 + i * 0.255], [0.84, 0.487, 0.28 + i * 0.255], 0.015, { seg: 10 });
    // two drawers on castors under the lower bed, one pulled out a little
    for (const [x0, x1, v] of [
      [-0.95, -0.02, 0],
      [0.0, 0.93, -0.03],
    ]) {
      K.box(m, x0, x1, 0.41 + v, 0.434 + v, 0.035, 0.285, { r: 0.006, g: 'x' });
      K.box('hirn', x0 + 0.02, x1 - 0.02, -0.3, 0.41 + v, 0.06, 0.2, { g: 'y' });
      for (const q of [0.28, 0.72]) {
        const xk = x0 + (x1 - x0) * q;
        K.kugel('schwarzeisen', [xk, 0.447 + v, 0.17], 0.017, { seg: [10, 7] });
      }
    }
  };
  // a bear sitting: soft balls in wool, a face; s its size, a: the way it looks
  function teddy(K, x, y, z, s, a) {
    const kipp = [['z', -a, [x, y, 0]]],
      b = (m, dx, dy, dz, r, q) =>
        K.kugel(m, [x + dx * s, y + dy * s, z + dz * s], r * s, Object.assign({ kipp, seg: [11, 8] }, q || {}));
    b('wollbraun', 0, 0, 0.085, 0.085, { s: [1, 0.85, 1.05] });
    b('wollhell', 0, 0.022, 0.085, 0.066, { s: [0.95, 0.85, 1.05] });
    b('wollbraun', 0, 0.008, 0.215, 0.068, { s: [1.05, 0.95, 0.95] });
    b('wollhell', 0, 0.066, 0.2, 0.03, { s: [1.1, 0.9, 0.85] });
    b('schwarzeisen', 0, 0.094, 0.208, 0.0085, { s: [1.3, 0.8, 0.9] });
    for (const q of [-1, 1]) {
      b('wollbraun', q * 0.05, 0.0, 0.272, 0.024, { s: [1, 0.6, 1] });
      b('schwarzeisen', q * 0.026, 0.066, 0.228, 0.0062);
      b('wollbraun', q * 0.088, 0.03, 0.115, 0.032, { s: [0.9, 0.9, 1.7] });
      b('wollbraun', q * 0.06, 0.095, 0.034, 0.036, { s: [0.95, 1.8, 0.9] });
      b('wollhell', q * 0.066, 0.158, 0.036, 0.026, { s: [0.9, 0.4, 0.9] });
    }
    K.ring('leinenrost', [x, y + 0.008 * s, z + 0.16 * s], 0.05 * s, 0.009 * s, 'z', { seg: 14, rad: 5, kipp });
  }
  BAU.schlafmatte = K => {
    decke(K, 'leinen', -0.97, 0.97, -0.41, 0.41, 0.09, 0.09, { r: 0.035, bauch: 0.012, knitter: 0.003, nx: 6, ny: 5 });
    decke(K, 'bettzeugblau', -0.45, 0.95, -0.4, 0.4, 0.185, 0.1, {
      r: 0.055,
      bauch: 0.03,
      knitter: 0.014,
      nx: 13,
      ny: 8,
      k: 6,
    });
    kissen(K, 'leinenweiss', [-0.74, 0.03, 0.15], [0.36, 0.6, 0.13], {
      k: 3,
      delle: 0.02,
      kipp: [['z', 7, [-0.74, 0, 0]]],
    });
  };
  BAU.katzenkorb = K => {
    W.korb(K, 'weide', 0, 0, 0, 0.2, 0.262, 0.17, { s: [1, 0.86], reihen: 8, n: 18 });
    // a round cushion of wool
    K.dreh(
      'wollhell',
      [0, 0, 0],
      [
        [0.19, 0.03],
        [0.196, 0.06],
        [0.178, 0.092],
        [0.12, 0.102],
        [0, 0.096],
      ],
      { seg: 28, s: [1, 0.85] }
    );
    // the cat, rolled up: one skin from the rump round the basket to the neck, its middle filled; head on the paws, the tail over them
    const m = 'katzenfell',
      nu = 19,
      nv = 27,
      weg = t => {
        const a = (-60 + t * 262) * (PI / 180);
        return [Math.cos(a) * 0.088, Math.sin(a) * 0.072, 0.156 + 0.01 * Math.sin(t * PI)];
      };
    blatt(K, m, nu, nv, (i, j) => {
      const t = j / (nv - 1),
        p = weg(t),
        q = weg(Math.min(1, t + 0.02)),
        o = weg(Math.max(0, t - 0.02)),
        l = Math.hypot(q[0] - o[0], q[1] - o[1]),
        dx = (q[0] - o[0]) / l,
        dy = (q[1] - o[1]) / l,
        w = (i / (nu - 1)) * 2 * PI,
        r = (0.074 - 0.02 * t) * Math.pow(Math.sin(PI * Math.min(1, 0.07 + t * 0.86)), 0.42),
        c = Math.cos(w) * r * 1.02,
        s = Math.sin(w) * r * 1.0;
      return [p[0] + dy * c, p[1] - dx * c, p[2] + s, (i / (nu - 1)) * 2, t * 2.4];
    });
    K.kugel(m, [0, 0.0, 0.15], 0.07, { s: [1.05, 0.9, 0.85], seg: [16, 10] });
    const kopf = [-0.075, 0.06, 0.192],
      kd = [['z', -28, kopf]];
    K.kugel(m, kopf, 0.046, { s: [1.04, 1, 0.86], seg: [20, 14], kipp: kd });
    K.kugel('katzehell', [kopf[0], kopf[1] + 0.036, kopf[2] - 0.013], 0.019, {
      s: [1.25, 0.9, 0.72],
      seg: [14, 10],
      kipp: kd,
    });
    K.kugel('blueterosaz', [kopf[0], kopf[1] + 0.053, kopf[2] - 0.006], 0.0042, {
      s: [1.3, 0.7, 0.8],
      seg: [8, 6],
      kipp: kd,
    });
    for (const q of [-1, 1]) {
      // closed eyes, ears with their pale insides
      K.rohr(
        'schwarzeisen',
        [-0.009, 0, 0.009].map(a => [
          kopf[0] + q * 0.019 + a,
          kopf[1] + 0.0445 - Math.abs(a) * 0.2 - 0.004,
          kopf[2] + 0.004 - 0.0035 * (1 - Math.pow(a / 0.009, 2)),
        ]),
        0.0011,
        { seg: 6, rad: 4, kipp: kd }
      );
      const c = [kopf[0] + q * 0.027, kopf[1] - 0.004, kopf[2] + 0.027];
      K.dreh(
        m,
        c,
        [
          [0.0175, 0],
          [0.013, 0.015],
          [0.0, 0.034],
        ],
        { seg: 10, s: [1, 0.5], kipp: [['y', q * 16, c], ...kd] }
      );
    }
    K.rohr(
      m,
      [
        [0.075, -0.05, 0.135],
        [0.135, 0.0, 0.132],
        [0.115, 0.08, 0.135],
        [0.05, 0.118, 0.14],
        [-0.03, 0.125, 0.145],
        [-0.075, 0.12, 0.15],
      ],
      0.0145,
      { seg: 30, rad: 9 }
    );
    for (const q of [0, 1])
      K.kugel(m, [-0.05 + q * 0.034, 0.098 + q * 0.006, 0.147], 0.0165, { s: [1, 1.7, 0.8], seg: [12, 8] });
  };
  // wool locks on a surface: small tufts, each a bent flat cone; ort(u, v) → [x, y, z, up-normal …]
  function locken(K, R, n0, ort, g = 0.022) {
    const L2 = [],
      n = Math.round(n0 * 0.45);
    for (let i = 0; i < n; i++) {
      const p = ort(R(), R());
      if (p) L2.push([p[0], p[1], p[2], R.r(0, 360), p[3] ?? R.r(8, 40), g * R.r(0.7, 1.4), R.r(-25, 25)]);
    }
    K.blatt('fellspitze', 'lanze', L2);
  }
  BAU.fellsessel = K => {
    const m = 'eiche',
      R = zufall(9);
    // frame: back legs leaning, front legs, arms with rounded fronts
    for (const s of [-1, 1]) {
      const x = s * 0.33;
      K.stab(m, [x, -0.38, 0], [x, -0.33, 0.6], 0.045, 0.032, { r: 0.008 });
      K.stab(m, [x, 0.37, 0], [x, 0.34, 0.585], 0.045, 0.032, { r: 0.008 });
      K.stab(m, [x, -0.4, 0.595], [x, 0.41, 0.615], 0.064, 0.026, { r: 0.011, u: [1, 0, 0] });
      K.stab(m, [x, -0.34, 0.25], [x, 0.35, 0.33], 0.028, 0.06, { r: 0.006, u: [1, 0, 0] });
      K.stab(m, [x * 0.86, -0.17, 0.3], [x * 0.86, -0.36, 0.88], 0.034, 0.028, { r: 0.007 });
    }
    for (const [y, z] of [
      [0.33, 0.315],
      [-0.31, 0.25],
    ])
      K.box(m, -0.33, 0.33, y - 0.014, y + 0.014, z - 0.03, z + 0.03, { r: 0.005, g: 'x' });
    for (const q of [0.35, 0.62, 0.92])
      K.box(
        m,
        -0.29,
        0.29,
        -0.17 - 0.19 * q - 0.011,
        -0.17 - 0.19 * q + 0.011,
        0.3 + 0.58 * q - 0.028,
        0.3 + 0.58 * q + 0.028,
        { r: 0.006, g: 'x' }
      );
    // the seat cushion and the back cushion
    decke(K, 'leinen', -0.295, 0.295, -0.24, 0.355, 0.435, 0.12, {
      r: 0.05,
      bauch: 0.022,
      knitter: 0.004,
      nx: 6,
      ny: 6,
      kipp: [['x', 5, [0, 0, 0.4]]],
    });
    decke(K, 'leinen', -0.285, 0.285, -0.52, 0, 0.05, 0.115, {
      r: 0.045,
      bauch: 0.03,
      knitter: 0.004,
      nx: 6,
      ny: 6,
      k: 5,
      kipp: [['x', -69, [0, 0, 0]]],
    });
    // (the back cushion was made lying before the origin and is tipped up; now to its place)
    const p = K.P[K.P.length - 1];
    verschiebe(p, 0, -0.165, 0.43);
    // the sheepskin over the back and down onto the seat
    const fell = (u, v) => {
      // v: 0 on the seat … 1 behind the back
      const w = 0.23 * (1 - 0.35 * Math.pow(Math.abs(v - 0.45) * 1.9, 3)) * (1 + 0.06 * Math.sin(v * 23)),
        x = (u - 0.5) * 2 * w;
      let y, z;
      if (v < 0.3) {
        const t = v / 0.3;
        y = 0.2 - 0.3 * t;
        z = 0.472 + 0.012 * t;
      } else if (v < 0.78) {
        const t = (v - 0.3) / 0.48;
        y = -0.1 - 0.165 * t + 0.02 * Math.sin(t * PI);
        z = 0.484 + 0.415 * t;
      } else {
        const t = (v - 0.78) / 0.22;
        y = -0.265 - 0.13 * Math.sin(Math.min(1, t * 1.5) * PI * 0.5);
        z = 0.899 + 0.02 * Math.sin(t * PI) - 0.13 * Math.max(0, t - 0.35);
      }
      return [x, y, z];
    };
    blatt(K, 'fell', 9, 17, (i, j) => {
      const u = i / 8,
        v = j / 16,
        q = fell(u, v);
      return [
        q[0],
        q[1] + 0.012 + 0.006 * Math.sin(i * 2.3 + j * 1.7),
        q[2] + 0.012 + 0.006 * Math.sin(i * 1.9 - j * 2.9),
        u * 0.5,
        v * 1.1,
      ];
    });
    locken(K, R, 420, (u, v) => {
      const q = fell(0.02 + u * 0.96, v),
        steil = v > 0.3 && v < 0.78;
      return [q[0], q[1] + (steil ? 0.017 : 0.008), q[2] + (steil ? 0.005 : 0.013), steil ? R.r(-55, -5) : R.r(5, 35)];
    });
  };
  // a part made elsewhere moved to its place after its tilt: the points and the pivots of its turns
  function verschiebe(p, dx, dy, dz) {
    // the turns go round the origin of the piece: turn first (as points), then shift
    const q = p.kipp || [];
    let pts = p.p;
    for (const [ax, deg, at] of q) {
      const a = (deg * PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a),
        o = at || [0, 0, 0],
        out = [];
      for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i] - o[0],
          y = pts[i + 1] - o[1],
          z = pts[i + 2] - o[2];
        if (ax === 'x') out.push(x + o[0], y * c - z * s + o[1], y * s + z * c + o[2]);
        else if (ax === 'y') out.push(x * c + z * s + o[0], y + o[1], -x * s + z * c + o[2]);
        else out.push(x * c - y * s + o[0], x * s + y * c + o[1], z + o[2]);
      }
      pts = out;
    }
    p.p = pts.map((v, i) => v + [dx, dy, dz][i % 3]);
    delete p.kipp;
  }
  BAU.sofaKlein = K => {
    const st = 'leinensalbei';
    for (const x of [-0.66, 0.66])
      for (const y of [-0.33, 0.33])
        K.rund('eiche', [x, y, 0], [x * 0.98, y * 0.96, 0.15], 0.016, { w2: 0.024, seg: 10 });
    K.box(st, -0.72, 0.72, -0.4, 0.39, 0.13, 0.3, { r: 0.03, weich: true });
    for (const s of [-1, 1])
      K.box(st, s > 0 ? 0.6 : -0.75, s > 0 ? 0.75 : -0.6, -0.41, 0.4, 0.14, 0.585, { r: 0.055, weich: true });
    K.box(st, -0.7, 0.7, -0.42, -0.24, 0.16, 0.76, { r: 0.07, weich: true });
    for (const s of [-1, 1]) {
      const x = s * 0.297;
      decke(K, st, x - 0.292, x + 0.292, -0.22, 0.405, 0.435, 0.135, {
        r: 0.045,
        bauch: 0.026,
        knitter: 0.004,
        nx: 6,
        ny: 6,
        k: 3 + s,
      });
      kissen(K, st, [x, -0.2, 0.62], [0.58, 0.44, 0.22], { k: 5 + s, kipp: [['x', 104, [x, -0.2, 0.62]]] });
    }
    kissen(K, 'leinensenf', [-0.42, -0.02, 0.61], [0.42, 0.4, 0.15], {
      k: 8,
      kipp: [
        ['x', 114, [-0.42, -0.02, 0.61]],
        ['z', 16, [-0.42, -0.02, 0]],
      ],
    });
    kissen(K, 'leinenrost', [0.4, -0.05, 0.6], [0.38, 0.36, 0.14], {
      k: 2,
      kipp: [
        ['x', 112, [0.4, -0.05, 0.6]],
        ['z', -12, [0.4, -0.05, 0]],
      ],
    });
    // the blanket over the right arm
    const n0 = K.P.length;
    ueberwurf(K, 'plaidtuch', -0.28, 0.26, -0.085, 0.085, 0.592, 0.34, 0.3, { k: 3, franse: 'wollfaden' });
    for (const p of K.P.slice(n0)) dreh90(p, 0.675, 0.04);
  };
  // a piece made for an edge along x turned to an edge along y (its front to +x) at x, y
  function dreh90(p, dx, dy) {
    const f = q => [q[1] + dx, -q[0] + dy, q[2]];
    if (p.p && p.t === 'tuch') {
      const o = [];
      for (let i = 0; i < p.p.length; i += 3) o.push(...f([p.p[i], p.p[i + 1], p.p[i + 2]]));
      p.p = o;
    } else if (p.t === 'stab') {
      p.p = f(p.p);
      p.q = f(p.q);
    }
  }
  BAU.haengesessel = K => {
    // hangs: z = 0 is its lowest point, the rope goes up to its top
    const zs = 1.18,
      zt = 1.66;
    K.rund('esche', [-0.47, 0, zs], [0.47, 0, zs], 0.017, { seg: 12 });
    K.rohr(
      'seil',
      [
        [-0.42, 0, zs + 0.01],
        [-0.2, 0, zs + 0.22],
        [0, 0, zt - 0.07],
      ],
      0.006,
      { seg: 14, rad: 6 }
    );
    K.rohr(
      'seil',
      [
        [0.42, 0, zs + 0.01],
        [0.2, 0, zs + 0.22],
        [0, 0, zt - 0.07],
      ],
      0.006,
      { seg: 14, rad: 6 }
    );
    K.ring('schwarzeisen', [0, 0, zt - 0.04], 0.028, 0.005, 'y', { seg: 18 });
    K.rund('schwarzeisen', [0, 0, zt - 0.02], [0, 0, zt], 0.012, { seg: 8 });
    const form = (u, v) => {
      // u across, v from the front edge down the seat and up the back
      const q = Math.abs(u * 2 - 1),
        halb = 0.3 + 0.1 * Math.sin(v * PI * 0.9),
        x = (u * 2 - 1) * halb,
        tief = 0.36 - 0.8 * v,
        boden = v < 0.45 ? 0.1 - 0.1 * Math.sin((v / 0.45) * PI * 0.5) + 0.0 : 0.72 * Math.pow((v - 0.45) / 0.55, 1.5);
      return [
        x,
        tief * (1 - 0.16 * q) + (v > 0.6 ? 0.06 * (v - 0.6) : 0),
        0.02 + boden + 0.34 * q * q * (1 - 0.35 * v) + 0.006 * Math.sin(u * 38) * (1 - v),
      ];
    };
    blatt(K, 'webtuch', 15, 17, (i, j) => {
      const q = form(i / 14, j / 16);
      return [q[0], q[1], q[2], (i / 14) * 0.8, (j / 16) * 1.3];
    });
    for (const s of [0, 1])
      for (const v of [0.02, 0.3, 0.62, 0.98]) {
        const p = form(s, v);
        K.rohr(
          'seil',
          [p, [(p[0] + (s ? 0.43 : -0.43)) / 2, p[1] * 0.55, (p[2] + zs) / 2], [s ? 0.43 : -0.43, 0, zs - 0.012]],
          0.0035,
          { seg: 6, rad: 5 }
        );
      }
    kissen(K, 'leinensenf', [0, -0.18, 0.42], [0.42, 0.42, 0.15], { k: 3, kipp: [['x', 130, [0, -0.18, 0.42]]] });
    kissen(K, 'leinen', [0, 0.05, 0.16], [0.44, 0.42, 0.12], { k: 5 });
  };
  BAU.truhenbank = K => {
    const m = 'fichte',
      hw = 0.6;
    for (const y of [-0.235, 0.195])
      for (let i = 0; i < 3; i++)
        K.box(m, -hw + 0.02, hw - 0.02, y, y + 0.022, 0.05 + i * 0.121, 0.168 + i * 0.121, { r: 0.004, g: 'x' });
    for (const s of [-1, 1]) {
      K.box(m, s > 0 ? hw - 0.022 : -hw, s > 0 ? hw : -hw + 0.022, -0.235, 0.217, 0.05, 0.411, { r: 0.004, g: 'z' });
      for (const y of [-0.24, 0.18])
        K.box(m, s * (hw - 0.03) - 0.028, s * (hw - 0.03) + 0.028, y, y + 0.05, 0, 0.415, { r: 0.006, g: 'z' });
    }
    K.box(m, -hw, hw, -0.25, 0.25, 0.415, 0.437, { r: 0.007, g: 'x' });
    K.box('schwarzeisen', -0.05, 0.05, 0.217, 0.221, 0.32, 0.345, { r: 0.002 });
    K.rohr(
      'schwarzeisen',
      [
        [-0.04, 0.222, 0.335],
        [-0.03, 0.234, 0.318],
        [0.03, 0.234, 0.318],
        [0.04, 0.222, 0.335],
      ],
      0.004,
      { seg: 12 }
    );
    decke(K, 'leinenblau', -hw + 0.008, hw - 0.008, -0.23, 0.243, 0.5, 0.06, {
      r: 0.028,
      bauch: 0.012,
      knitter: 0.003,
      nx: 9,
      ny: 5,
    });
    kissen(K, 'leinen', [-0.37, -0.12, 0.65], [0.42, 0.36, 0.15], {
      k: 3,
      kipp: [
        ['x', 110, [-0.37, -0.12, 0.65]],
        ['z', 5, [-0.37, -0.12, 0]],
      ],
    });
    kissen(K, 'leinensenf', [0.12, -0.11, 0.65], [0.4, 0.35, 0.15], {
      k: 6,
      kipp: [
        ['x', 112, [0.12, -0.11, 0.65]],
        ['z', -8, [0.12, -0.11, 0]],
      ],
    });
  };
  BAU.sitzpuff = K => {
    const n = 26,
      nz = 11;
    blatt(K, 'strick', n + 1, nz, (i, j) => {
      const a = -(i / n) * 2 * PI,
        t = j / (nz - 1),
        w = t * PI * 0.98 + 0.02,
        rr = 0.26 * Math.pow(Math.sin(w), 0.42),
        rib = 1 + 0.012 * Math.cos(i * PI);
      return [
        Math.sin(a) * rr * rib,
        Math.cos(a) * rr * rib,
        0.16 + 0.16 * Math.sign(Math.cos(w)) * Math.pow(Math.abs(Math.cos(w)), 0.7),
        (i / n) * 1.6,
        t * 0.75,
      ];
    });
    K.kugel('strick', [0, 0, 0.308], 0.062, { s: [1, 1, 0.24], seg: [18, 8] });
  };
  BAU.bodenkissen = K => {
    const st = (m, x, y, z, a, k) =>
      decke(K, m, x - 0.28, x + 0.28, y - 0.28, y + 0.28, z + 0.1, 0.1, {
        r: 0.048,
        bauch: 0.018,
        knitter: 0.005,
        nx: 6,
        ny: 6,
        k,
        kipp: [['z', a, [x, y, 0]]],
      });
    st('leinenblau', -0.25, 0, 0, 4, 2);
    st('leinensenf', -0.235, 0.01, 0.108, -11, 4);
    st('leinenrost', 0.26, -0.02, 0, 12, 7);
  };
  BAU.dreibein = K => {
    for (const a of [90, 210, 330]) {
      const c = Math.cos((a * PI) / 180),
        s = Math.sin((a * PI) / 180);
      K.rund('eiche', [c * 0.17, s * 0.17, 0.0], [c * 0.1, s * 0.1, 0.4], 0.013, { w2: 0.02, seg: 10 });
    }
    K.dreh(
      'eiche',
      [0, 0, 0],
      [
        [0, 0.385],
        [0.155, 0.385],
        [0.165, 0.395],
        [0.165, 0.412],
        [0.155, 0.42],
        [0, 0.413],
      ],
      { seg: 28 }
    );
    // the fleece on it: thicker in the middle, its curls hanging a little over the edge
    const R = zufall(4);
    blatt(K, 'fell', 33, 8, (i, j) => {
      const a = -(i / 32) * 2 * PI,
        t = j / 7,
        locke = i % 32 === 0 ? 0 : Math.sin(i * 2.7) * 0.5 + Math.sin(i * 4.9) * 0.5,
        r = 0.182 * Math.sin((t * PI) / 2) * (1 + 0.035 * locke * t);
      return [
        Math.sin(a) * -r,
        Math.cos(a) * -r,
        0.444 - 0.034 * Math.pow(t, 3.5) + 0.004 * locke * t * (1 - t) * 4 - (j === 7 ? 0.016 + 0.006 * locke : 0),
        Math.sin(a) * r,
        Math.cos(a) * r,
      ];
    });
    locken(
      K,
      R,
      130,
      u => {
        const a = u * 2 * PI;
        return [Math.cos(a) * 0.172, Math.sin(a) * 0.172, 0.42, -35];
      },
      0.02
    );
  };
  BAU.schreibtisch = K => {
    const m = 'eiche',
      z = 0.74;
    K.box(m, -0.6, 0.6, -0.3, 0.3, z - 0.028, z, { r: 0.006, g: 'x' });
    for (const x of [-0.55, 0.55])
      for (const y of [-0.255, 0.255])
        K.rund(m, [x * 1.02, y * 1.04, 0], [x * 0.97, y * 0.95, z - 0.028], 0.014, { w2: 0.024, seg: 12 });
    K.box(m, -0.53, 0.53, -0.25, -0.232, z - 0.13, z - 0.028, { g: 'x' });
    for (const x of [-0.545, 0.527]) K.box(m, x, x + 0.018, -0.25, 0.24, z - 0.13, z - 0.028, { g: 'y' });
    for (const [x0, x1, v] of [
      [-0.525, -0.005, 0],
      [0.005, 0.525, 0.028],
    ]) {
      K.box(m, x0, x1, 0.232 + v, 0.252 + v, z - 0.126, z - 0.032, { r: 0.005, g: 'x' });
      K.box('hirn', x0 + 0.015, x1 - 0.015, -0.1, 0.232 + v, z - 0.115, z - 0.045);
      K.kugel('messing', [(x0 + x1) / 2, 0.262 + v, z - 0.08], 0.013, { seg: [12, 8] });
      K.rund('messing', [(x0 + x1) / 2, 0.25 + v, z - 0.08], [(x0 + x1) / 2, 0.262 + v, z - 0.08], 0.005, { seg: 8 });
    }
    // what lies on it: an open book, sheets, a pencil, a cup of pencils, a mug, books
    offen(K, -0.05, 0.08, z, 6);
    for (let i = 0; i < 3; i++)
      K.box('papier', 0.2, 0.41, -0.05, 0.247, z + i * 0.0008, z + i * 0.0008 + 0.0007, {
        kipp: [['z', -9 + i * 7, [0.3, 0.1, 0]]],
      });
    K.rund('senflack', [0.24, 0.02, z + 0.007], [0.34, 0.15, z + 0.007], 0.0037, { seg: 6 });
    K.dreh(
      'glasursalbei',
      [0.45, -0.2, z],
      [
        [0, 0],
        [0.034, 0],
        [0.037, 0.01],
        [0.036, 0.095],
        [0.032, 0.095],
        [0.032, 0.01],
        [0, 0.008],
      ],
      { seg: 16 }
    );
    [
      ['senflack', 0.012, 0.004, 0.185],
      ['rotlack', -0.01, 0.012, 0.17],
      ['blaulack', -0.004, -0.014, 0.18],
      ['fichte', 0.014, -0.01, 0.16],
    ].forEach(([st, dx, dy, h]) =>
      K.rund(st, [0.45 + dx * 0.6, -0.2 + dy * 0.6, z + 0.012], [0.45 + dx * 2, -0.2 + dy * 2, z + h - 0.06], 0.0036, {
        seg: 6,
      })
    );
    stapel(K, -0.46, -0.16, z, 4, 12);
    tasse(K, -0.33, 0.14, z, 'glasurcreme', { a: 200 });
  };
  BAU.wandklapptisch = K => {
    const m = 'eiche';
    K.box(m, -0.4, 0.4, -0.25, -0.228, 0.36, 0.48, { r: 0.004, g: 'x' });
    // the board of glued staves, two hinges, the folding bracket
    for (let i = 0; i < 4; i++)
      K.box(m, -0.45, 0.45, -0.226 + i * 0.119, -0.108 + i * 0.119, 0.497, 0.52, { r: 0.0025, g: 'x' });
    for (const x of [-0.27, 0.27]) {
      K.rund('schwarzeisen', [x - 0.03, -0.226, 0.494], [x + 0.03, -0.226, 0.494], 0.005, { seg: 8 });
      K.stab(m, [x, -0.225, 0.04], [x, 0.09, 0.49], 0.034, 0.022, { r: 0.004 });
      K.box(m, x - 0.018, x + 0.018, -0.25, -0.226, 0, 0.36, { r: 0.004, g: 'z' });
      K.box(m, x - 0.016, x + 0.016, -0.225, 0.13, 0.468, 0.496, { r: 0.003, g: 'y' });
    }
  };
  BAU.baumscheibe = K => {
    const R = zufall(21),
      n = 30,
      rand = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * PI;
        return [a, 1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.028 * Math.sin(a * 5 + 1) + R.r(-0.008, 0.008)];
      }),
      um = r => rand.map(([a, f]) => [Math.cos(a) * f * r, Math.sin(a) * f * r * 0.93]);
    K.platte('rindebraun', um(0.292), 0.335, 0.412);
    // the cut face with its rings and the drying crack
    blatt(K, 'jahrringe', n + 1, 5, (i, j) => {
      const [w, f] = rand[i % n],
        q = 0.281 * f * (j / 4);
      return [
        Math.cos(w) * q,
        Math.sin(w) * q * 0.93,
        0.419 - (j === 4 ? 0.005 : 0),
        0.5 + (Math.cos(w) * j) / 8,
        0.5 + (Math.sin(w) * j) / 8,
      ];
    });
    for (const a of [80, 205, 322]) {
      const c = Math.cos((a * PI) / 180),
        s = Math.sin((a * PI) / 180);
      K.rund('schwarzeisen', [c * 0.25, s * 0.23, 0], [c * 0.13, s * 0.12, 0.337], 0.007, { seg: 8 });
      K.rund('schwarzeisen', [c * 0.25, s * 0.23, 0], [c * 0.19, s * 0.175, 0.337], 0.007, { seg: 8 });
    }
  };
  BAU.kindertisch = K => {
    const m = 'fichte';
    K.platte(m, rechteck(-0.3, 0.3, -0.3, 0.3, 0.05), 0.46, 0.482);
    beine(K, m, -0.27, 0.27, -0.27, 0.27, 0.46, 0.05, { rund: true, spreiz: 0.0 });
    for (const [x, st] of [
      [-0.45, 'leinenblau'],
      [0.45, 'leinenrost'],
    ]) {
      for (const a of [45, 135, 225, 315])
        K.rund(
          m,
          [x + Math.cos((a * PI) / 180) * 0.12, Math.sin((a * PI) / 180) * 0.12, 0],
          [x + Math.cos((a * PI) / 180) * 0.085, Math.sin((a * PI) / 180) * 0.085, 0.27],
          0.012,
          { w2: 0.016, seg: 8 }
        );
      K.rund(m, [x, 0, 0.262], [x, 0, 0.284], 0.13, { seg: 24 });
      K.dreh(
        st,
        [x, 0, 0],
        [
          [0.128, 0.284],
          [0.134, 0.295],
          [0.124, 0.31],
          [0.08, 0.317],
          [0, 0.319],
        ],
        { seg: 22 }
      );
    }
    // the picture, pencils on it and beside it
    K.box('papier', -0.18, 0.03, -0.09, 0.2, 0.482, 0.4828, { kipp: [['z', 8, [-0.07, 0, 0]]] });
    blatt(K, 'kinderbild', 2, 2, (i, j) => [i ? 0.02 : -0.17, j ? -0.08 : 0.19, 0.4834, i, 1 - j], {
      kipp: [['z', 8, [-0.07, 0, 0]]],
    });
    const R = zufall(8);
    ['rotlack', 'senflack', 'blaulack', 'glasursalbei', 'rotlack', 'orangelack', 'blattdunkel1'].forEach((st, i) => {
      const x = 0.08 + (i % 4) * 0.045,
        y = -0.13 + Math.floor(i / 4) * 0.16 + R.r(-0.03, 0.03),
        a = R.r(-60, 60);
      K.rund(st, [x, y, 0.4865], [x, y + 0.13, 0.4865], 0.004, { seg: 6, kipp: [['z', a, [x, y + 0.06, 0]]] });
      K.rund('hirn', [x, y + 0.13, 0.4865], [x, y + 0.144, 0.4865], 0.0038, {
        w2: 0.0008,
        seg: 6,
        kipp: [['z', a, [x, y + 0.06, 0]]],
      });
    });
    K.dreh(
      'glasurcreme',
      [0.2, 0.2, 0.482],
      [
        [0, 0],
        [0.028, 0],
        [0.03, 0.045],
        [0.026, 0.045],
        [0.026, 0.01],
        [0, 0.008],
      ],
      { seg: 14 }
    );
  };
  function rechteck(x0, x1, y0, y1, r, n = 5) {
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
  // ---------------------------------------------------------------- cloth ----------------------------------------------------------------
  BAU.kelim = K => {
    blatt(K, 'kelim', 21, 9, (i, j) => {
      const u = i / 20,
        v = j / 8,
        x = -1 + 2 * u,
        y = 0.65 - 1.3 * v,
        rand = Math.max(Math.pow(Math.abs(x), 14), Math.pow(Math.abs(y) / 0.65, 10));
      return [
        x,
        y + 0.008 * Math.sin(u * 9),
        0.0085 + 0.0018 * Math.sin(u * 13 + v * 3) + 0.004 * Math.max(0, Math.sin(u * 6 + 2)) * rand,
        u,
        v,
      ];
    });
    const R = zufall(3);
    for (const s of [-1, 1])
      for (let i = 0; i < 44; i++) {
        const y = -0.63 + i * 0.0293;
        K.box('wollfaden', s > 0 ? 0.995 : -1.05, s > 0 ? 1.05 : -0.995, y - 0.003, y + 0.003, 0.002, 0.006, {
          kipp: [['z', R.r(-14, 14), [s, y, 0]]],
        });
      }
  };
  BAU.rundteppich = (K, par) => {
    const r = par.r || 0.75;
    blatt(K, 'rundgeflecht', 41, 7, (i, j) => {
      const a = (i / 40) * 2 * PI,
        q = (r * j) / 6;
      return [
        Math.cos(a) * q,
        Math.sin(a) * q,
        0.012 + 0.0025 * Math.sin(a * 3 + j) * (j / 6) - (j === 6 ? 0.006 : 0),
        0.5 + (Math.cos(a) * j) / 12,
        0.5 + (Math.sin(a) * j) / 12,
      ];
    });
    // the braid of its rim
    const n = Math.round(r * 80);
    for (const k of [0, 1])
      K.rohr(
        k ? 'zopfhell' : 'zopfdunkel',
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 2 * PI,
            w = (i / 4) * 2 * PI + k * PI;
          return [
            Math.cos(a) * (r - 0.01 + 0.006 * Math.cos(w)),
            Math.sin(a) * (r - 0.01 + 0.006 * Math.cos(w)),
            0.0105 + 0.004 * Math.sin(w),
          ];
        }),
        0.0062,
        { zu: true, seg: n * 2, rad: 5 }
      );
  };
  BAU.schaffell = K => {
    const R = zufall(15),
      breit = v =>
        0.3 *
        (0.72 + 0.42 * Math.pow(Math.abs(v * 2 - 1), 2.2)) *
        (v < 0.06 ? 0.55 + v * 7.5 : v > 0.93 ? 0.5 + (1 - v) * 7 : 1),
      ort = (u, v) => [
        (u * 2 - 1) * breit(v) * (1 + 0.05 * Math.sin(v * 31)),
        0.5 - v,
        0.016 + 0.012 * (1 - Math.pow(Math.abs(u * 2 - 1), 4)),
      ];
    blatt(K, 'fell', 15, 25, (i, j) => {
      const q = ort(i / 14, j / 24);
      return [
        q[0],
        q[1],
        i % 14 && j % 24 ? q[2] + 0.007 * Math.sin(i * 2.4 + j * 1.3) + 0.005 * Math.sin(i * 1.1 - j * 2.7) : 0.004,
        q[0],
        q[1],
      ];
    });
    locken(K, R, 620, (u, v) => ort(u < 0.5 ? u * 0.16 : 1 - (1 - u) * 0.16, 0.01 + v * 0.98), 0.026);
  };
  BAU.vorhangLeinen = (K, par) => {
    const lang = par.l || 1.23, // the cloth's length
      zr = lang + 0.02,
      hw = par.w || 0.6; // half the way between the brackets
    K.rund('schwarzeisen', [-hw - 0.04, 0.02, zr], [hw + 0.04, 0.02, zr], 0.008, { seg: 10 });
    for (const s of [-1, 1]) {
      K.kugel('schwarzeisen', [s * (hw + 0.047), 0.02, zr], 0.014, { seg: [12, 8] });
      K.rund('schwarzeisen', [s * hw, -0.065, zr], [s * hw, 0.02, zr], 0.005, { seg: 8 });
      K.rund('schwarzeisen', [s * hw, -0.065, zr], [s * hw, -0.061, zr], 0.018, { seg: 14 });
      const nu = 29,
        nv = 12,
        W0 = 0.27;
      blatt(K, 'vorhangleinen', nu, nv, (i, j) => {
        const u = i / (nu - 1), // seen from the room: from the right to the left (its face to the front)
          v = j / (nv - 1),
          w = W0 * (1 + 0.1 * v) * (1 - 0.1 * Math.sin(v * PI)),
          x = s * hw + (0.5 - u) * w - s * (W0 / 2 - 0.02) + s * 0.012 * Math.sin(v * 3),
          f = u * PI * 11 + 0.5 * Math.sin(v * 2.2 + s);
        return [
          x,
          0.018 + Math.sin(f) * (0.016 + 0.018 * v) + 0.006 * Math.sin(f * 0.5 + 1),
          zr - 0.012 - v * lang + 0.006 * Math.sin(u * 7) * v,
          u * 0.6,
          v * lang,
        ];
      });
      for (let i = 0; i < 6; i++)
        K.ring('schwarzeisen', [s * (hw - 0.005 - 0.24 * (i / 5)), 0.02, zr - 0.003], 0.013, 0.0016, 'x', {
          seg: 12,
          rad: 4,
        });
    }
  };
  BAU.deckenstapel = K => {
    falz(K, 'wollplaid', -0.215, 0.215, -0.165, 0.165, 0, 0.085, 4);
    falz(K, 'leinensenf', -0.205, 0.21, -0.16, 0.16, 0.086, 0.075, 4);
    falz(K, 'wollhell', -0.21, 0.2, -0.158, 0.165, 0.162, 0.09, 3);
  };
  // the painter's easel: two front legs, a rear one, the ledge with brushes, the canvas on it
  BAU.staffelei = K => {
    const m = 'hell',
      a = 0.17; // the front legs lean back by this much per metre
    for (const s of [-1, 1])
      K.stab(m, [s * 0.32, 0.37, 0], [s * 0.05, 0.37 - 1.62 * a, 1.6], 0.034, 0.022, { r: 0.005 });
    K.stab(m, [0, 0.33, 0.3], [0, 0.38 - 1.66 * a, 1.68], 0.036, 0.022, { r: 0.005 });
    K.stab(m, [0, 0.12, 1.45], [0, -0.39, 0.008], 0.03, 0.022, { r: 0.005 });
    K.box(m, -0.26, 0.26, 0.265, 0.287, 0.44, 0.475, { r: 0.004, g: 'x' });
    K.box(m, -0.3, 0.3, 0.262, 0.335, 0.715, 0.733, { r: 0.004, g: 'x' });
    K.box(m, -0.3, 0.3, 0.327, 0.337, 0.733, 0.746, { g: 'x' });
    K.rund('messing', [0, 0.275, 0.68], [0, 0.31, 0.68], 0.012, { seg: 12 });
    const kipp = [['x', 9.6, [0, 0.31, 0.735]]];
    K.box('leinen', -0.35, 0.35, 0.292, 0.31, 0.735, 1.255, { kipp });
    blatt(K, 'gemaelde1', 2, 2, (i, j) => [i ? -0.35 : 0.35, 0.3108, j ? 0.735 : 1.255, 1 - i, 1 - j], { kipp });
    K.box(m, -0.045, 0.045, 0.285, 0.318, 1.257, 1.28, { r: 0.004, kipp });
    [
      [-0.18, 'fichte', 6],
      [-0.09, 'rotlack', -9],
    ].forEach(([x, st, w]) => {
      K.rund(st, [x, 0.318, 0.7385], [x + 0.19, 0.318, 0.7385], 0.0038, {
        w2: 0.0024,
        seg: 6,
        kipp: [['z', w * 0.2, [x, 0.318, 0]]],
      });
      K.rund('kohle', [x - 0.02, 0.318, 0.7385], [x, 0.318, 0.7385], 0.0035, { seg: 6 });
    });
  };
  BAU.kinderzelt = K => {
    const h = 1.42,
      b = 0.58;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      K.rund('esche', [sx * (b + 0.02), sy * (b + 0.02), 0], [-sx * 0.07, -sy * 0.07, 1.6], 0.011, { seg: 8 });
    K.ring('seil', [0, 0, h + 0.015], 0.035, 0.007, 'z', { seg: 14 });
    const wand = (a0, a1, q0, q1) =>
      blatt(K, 'zelttuch', 9, 10, (i, j) => {
        const u = 1 - (q0 + (q1 - q0) * (i / 8)),
          v = j / 9,
          z = h * (1 - v) + 0.012,
          r = 0.03 + (b - 0.03) * v,
          x = a0[0] + (a1[0] - a0[0]) * u,
          y = a0[1] + (a1[1] - a0[1]) * u,
          durch = 0.045 * Math.sin(u * PI) * Math.sin(v * PI);
        return [
          x * r * (1 - durch),
          y * r * (1 - durch),
          z + (j === 9 ? 0.01 * Math.sin(u * 17) : 0),
          u * 1.1,
          v * 1.4,
        ];
      });
    // three sides whole, the front as two flaps held aside
    wand([1, -1], [-1, -1], 0, 1);
    wand([1, 1], [1, -1], 0, 1);
    wand([-1, -1], [-1, 1], 0, 1);
    for (const s of [-1, 1])
      blatt(K, 'zelttuch', 7, 10, (i, j) => {
        const v = j / 9,
          r = 0.03 + (b - 0.03) * v,
          auf = 0.5 * Math.sin(Math.min(1, v * 1.25) * PI * 0.5),
          u = i / 6,
          xa = s * r,
          xi = s * r * auf * 1.05,
          x = s > 0 ? xa + (xi - xa) * u : xi + (xa - xi) * u;
        return [x, r + 0.012 + 0.018 * Math.sin(u * 15) * v, h * (1 - v) + 0.012, u * 0.5, v * 1.4];
      });
    decke(K, 'wollhell', -0.45, 0.45, -0.45, 0.42, 0.06, 0.06, { r: 0.03, bauch: 0.015, knitter: 0.006, nx: 6, ny: 6 });
    kissen(K, 'leinensenf', [-0.18, -0.24, 0.16], [0.4, 0.38, 0.15], { k: 4, kipp: [['x', 24, [-0.18, -0.24, 0.12]]] });
    teddy(K, 0.16, -0.1, 0.07, 0.95, 12);
  };
  return { DINGE, BAU, hilfe: { teddy, locken, verschiebe, dreh90, rechteck } };
};
