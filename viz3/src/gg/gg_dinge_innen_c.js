// ===================== natur-innen: things for inside, part C – pictures, plants, workshop, play (pure) =====================
// See gg_dinge_innen_a.js.
export const INNEN_C = (H, W, A) => {
  const { zufall } = H,
    { PI, blatt, decke, kissen, stapel, offen, tasse, schuessel, topf, glas, busch, kerze, korb, beine } = W,
    { rechteck, teddy } = A;
  const L = 'laube',
    S = 'sauna',
    U = 'schuppen',
    G = 'glas',
    D = 'draussen';
  const DINGE = [
    {
      id: 'bild-wald',
      name: 'Bild: Waldrand am Morgen',
      text: 'Ölbild mit Dunst über der Wiese, schmaler Eichenrahmen.',
      kat: 'deko',
      bau: 'bildGross',
      par: { b: 'gemaelde1' },
      mass: [0.76, 0.56, 0.03],
      wand: true,
      hoch: 1.2,
      passt: [L, S, G],
      preis: 80,
      such: 'gemälde bild rahmen landschaft wand',
    },
    {
      id: 'bild-see',
      name: 'Bild: Bergsee',
      text: 'Stilles Wasser, darin die Hänge. Schwarzer Rahmen.',
      kat: 'deko',
      bau: 'bildGross',
      par: { b: 'gemaelde2', m: 'schwarzholz' },
      mass: [0.76, 0.56, 0.03],
      wand: true,
      hoch: 1.2,
      passt: [L, S, G],
      preis: 80,
      such: 'gemälde bild rahmen landschaft wasser wand',
    },
    {
      id: 'bild-winter',
      name: 'Bild: Dorf im Schnee',
      text: 'Blaue Stunde, in den Fenstern ist Licht.',
      kat: 'deko',
      bau: 'bildGross',
      par: { b: 'gemaelde3' },
      mass: [0.76, 0.56, 0.03],
      wand: true,
      hoch: 1.2,
      passt: [L],
      preis: 80,
      such: 'gemälde bild rahmen winter wand',
    },
    {
      id: 'bilder-klein',
      name: 'Fünf kleine Bilder',
      text: 'Blätter, Blüten und eine Skizze, bunt gemischt gerahmt.',
      kat: 'deko',
      bau: 'bilderKlein',
      mass: [0.86, 0.6, 0.02],
      wand: true,
      hoch: 1.15,
      passt: [L, G],
      preis: 60,
      such: 'bilderwand rahmen pflanzen wand',
    },
    {
      id: 'spiegel-rund',
      name: 'Runder Spiegel',
      text: 'Im Eichenring, hängt an einem Lederband.',
      kat: 'deko',
      bau: 'spiegelRund',
      mass: [0.46, 0.67, 0.04],
      wand: true,
      hoch: 1.2,
      passt: [L, S],
      preis: 70,
      such: 'spiegel wand rund',
    },
    {
      id: 'wanduhr',
      name: 'Wanduhr',
      text: 'Helles Blatt, Eichenrand, ruhige Zeiger.',
      kat: 'deko',
      bau: 'wanduhr',
      mass: [0.32, 0.32, 0.04],
      wand: true,
      hoch: 1.55,
      passt: [L, U],
      preis: 40,
      such: 'uhr zeit wand',
    },
    {
      id: 'trockenkranz',
      name: 'Kranz aus Getrocknetem',
      text: 'Weidenring mit Gräsern, Strohblumen und Eukalyptus.',
      kat: 'deko',
      bau: 'trockenkranz',
      mass: [0.37, 0.42, 0.1],
      wand: true,
      hoch: 1.3,
      passt: [L, G, S],
      preis: 35,
      such: 'kranz trockenblumen wand',
    },
    {
      id: 'kraeuterleiste',
      name: 'Kräuter zum Trocknen',
      text: 'Sieben Sträuße an einer Stange: Salbei, Lavendel, Kamille, Minze.',
      kat: 'pflanze',
      bau: 'kraeuterleiste',
      mass: [1.1, 0.41, 0.17],
      wand: true,
      hoch: 1.45,
      passt: [L, G, U],
      preis: 30,
      such: 'kräuter trocknen lavendel küche',
    },
    {
      id: 'lesezeug',
      name: 'Aufgeschlagenes Buch',
      text: 'Dazu Brille und eine Tasse, die noch halb voll ist.',
      kat: 'deko',
      bau: 'lesezeug',
      mass: [0.43, 0.09, 0.26],
      klein: true,
      passt: [L, S, G, D],
      preis: 15,
      such: 'buch lesen brille tasse',
    },
    {
      id: 'brettspiel',
      name: 'Mühle, mitten im Spiel',
      text: 'Holzbrett mit Steinen, ein paar liegen schon daneben.',
      kat: 'deko',
      bau: 'brettspiel',
      mass: [0.41, 0.03, 0.32],
      klein: true,
      passt: [L, G, D],
      preis: 25,
      such: 'spiel mühle brettspiel abend',
    },
    {
      id: 'strickkorb',
      name: 'Korb mit Strickzeug',
      text: 'Drei Knäuel, zwei Nadeln und ein halber Schal.',
      kat: 'deko',
      bau: 'strickkorb',
      mass: [0.38, 0.33, 0.4],
      passt: [L],
      preis: 45,
      such: 'wolle stricken handarbeit korb',
    },
    {
      id: 'gitarre',
      name: 'Gitarre im Ständer',
      text: 'Fichtendecke, dunkler Hals, sechs Saiten.',
      kat: 'deko',
      bau: 'gitarre',
      mass: [0.39, 1.05, 0.44],
      passt: [L],
      preis: 220,
      such: 'musik instrument singen',
    },
    {
      id: 'plattenspieler',
      name: 'Plattenspieler mit Platten',
      text: 'Auf einer niedrigen Eichenbank, darunter stehen die Platten.',
      kat: 'deko',
      bau: 'plattenspieler',
      mass: [0.8, 0.62, 0.4],
      wand: true,
      passt: [L],
      preis: 260,
      such: 'musik schallplatte hören',
    },
    {
      id: 'wimpelkette',
      name: 'Wimpelkette',
      text: 'Bunte Stoffdreiecke an einer Schnur, 2 m.',
      kat: 'deko',
      bau: 'wimpelkette',
      mass: [2.01, 0.44, 0.02],
      wand: true,
      hoch: 1.55,
      passt: [L, G, D],
      preis: 15,
      such: 'kinder fest girlande',
    },
    {
      id: 'teddy',
      name: 'Teddybär',
      text: 'Sitzt gern irgendwo dabei.',
      kat: 'deko',
      bau: 'teddy',
      mass: [0.26, 0.34, 0.27],
      klein: true,
      passt: [L],
      preis: 25,
      such: 'kinder spielzeug bär',
    },
    {
      id: 'bauklotz',
      name: 'Bauklötze und Holzeisenbahn',
      text: 'Ein halb gebauter Turm, daneben fährt ein kleiner Zug.',
      kat: 'deko',
      bau: 'bauklotz',
      mass: [0.67, 0.25, 0.44],
      flach: true,
      passt: [L],
      preis: 45,
      such: 'kinder spielen spielzeug zug',
    },
    {
      id: 'fensterkraeuter',
      name: 'Kräuter fürs Fensterbrett',
      text: 'Basilikum, Schnittlauch und Rosmarin im Zinkkasten.',
      kat: 'pflanze',
      bau: 'fensterkraeuter',
      mass: [0.43, 0.27, 0.17],
      klein: true,
      passt: [L, G, D],
      preis: 20,
      such: 'kräuter küche fensterbank topf',
    },
    {
      id: 'haengepflanze',
      name: 'Hängepflanze im Makramee',
      text: 'Efeutute, die Ranken hängen einen halben Meter herunter.',
      kat: 'pflanze',
      bau: 'haengepflanze',
      mass: [0.51, 0.99, 0.46],
      decke: true,
      seil: 0.004,
      unten: 1.35,
      passt: [L, G],
      preis: 40,
      such: 'pflanze hängen makramee grün',
    },
    {
      id: 'fensterblatt',
      name: 'Große Zimmerpflanze',
      text: 'Fensterblatt im Korb, neben dem hellsten Fenster.',
      kat: 'pflanze',
      bau: 'fensterblatt',
      mass: [0.88, 1.06, 0.79],
      passt: [L, G],
      preis: 65,
      such: 'pflanze monstera grün korb',
    },
    {
      id: 'kakteen',
      name: 'Drei Kakteen',
      text: 'Rund, hoch und mit kleiner Blüte.',
      kat: 'pflanze',
      bau: 'kakteen',
      mass: [0.35, 0.22, 0.11],
      klein: true,
      passt: [L, G],
      preis: 18,
      such: 'kaktus pflanze fensterbank',
    },
    {
      id: 'wiesenstrauss',
      name: 'Wiesenstrauß im Krug',
      text: 'Margeriten, Kornblumen und Gräser vom Rand der Wiese.',
      kat: 'pflanze',
      bau: 'wiesenstrauss',
      mass: [0.33, 0.36, 0.31],
      klein: true,
      passt: [L, G, D],
      preis: 5,
      such: 'blumen strauß vase margerite',
    },
    {
      id: 'anzuchtschalen',
      name: 'Schalen mit Keimlingen',
      text: 'Zwei Reihen Töpfchen, Schildchen, einige sind schon größer.',
      kat: 'pflanze',
      bau: 'anzuchtschalen',
      mass: [0.55, 0.14, 0.35],
      klein: true,
      passt: [G, U, L],
      preis: 18,
      such: 'anzucht aussaat gewächshaus keimling',
    },
    {
      id: 'saatkasten',
      name: 'Kasten mit Saatgut',
      text: 'Tütchen nach Monaten sortiert, Bleistift und Schnur.',
      kat: 'geraet',
      bau: 'saatkasten',
      mass: [0.34, 0.17, 0.21],
      klein: true,
      passt: [G, U, L],
      preis: 25,
      such: 'samen aussaat gewächshaus',
    },
    {
      id: 'topfstapel',
      name: 'Gestapelte Tontöpfe',
      text: 'Liegend ineinander gesteckt und drei stehend.',
      kat: 'geraet',
      bau: 'topfstapel',
      mass: [0.73, 0.3, 0.39],
      passt: [G, U, D],
      preis: 40,
      such: 'blumentopf ton gewächshaus',
    },
    {
      id: 'werkbank',
      name: 'Werkbank, in Gebrauch',
      text: 'Buchenplatte mit Schraubstock, Späne, Hobel, ein halbes Werkstück.',
      kat: 'tisch',
      bau: 'werkbank',
      mass: [1.4, 1.06, 0.62],
      wand: true,
      passt: [U, L],
      preis: 380,
      such: 'werkstatt schraubstock hobel arbeiten',
    },
    {
      id: 'werkzeugwand',
      name: 'Werkzeugwand',
      text: 'Holztafel: Sägen, Hämmer, Zangen, Stechbeitel, Winkel.',
      kat: 'geraet',
      bau: 'werkzeugwand',
      mass: [1.2, 0.74, 0.05],
      wand: true,
      hoch: 1.12,
      passt: [U, L],
      preis: 190,
      such: 'werkstatt säge hammer lochwand',
    },
    {
      id: 'schraubenglaeser',
      name: 'Schraubengläser',
      text: 'Gläser unter dem Brett festgeschraubt, Dosen darauf.',
      kat: 'regal',
      bau: 'schraubenglaeser',
      mass: [0.7, 0.29, 0.13],
      wand: true,
      hoch: 1.4,
      passt: [U, L],
      preis: 30,
      such: 'werkstatt schrauben nägel ordnung',
    },
    {
      id: 'farbeimer',
      name: 'Farben und Pinsel',
      text: 'Zwei offene Dosen, Pinsel quer darüber, Tropfen am Rand.',
      kat: 'geraet',
      bau: 'farbeimer',
      mass: [0.38, 0.26, 0.3],
      passt: [U, L],
      preis: 45,
      such: 'werkstatt malen streichen lack',
    },
    {
      id: 'malzeug',
      name: 'Malzeug',
      text: 'Pinsel im Glas, Tuben und eine benutzte Palette.',
      kat: 'deko',
      bau: 'malzeug',
      mass: [0.39, 0.24, 0.26],
      klein: true,
      passt: [L, G],
      preis: 40,
      such: 'atelier malen pinsel farbe kunst',
    },
    {
      id: 'leinwaende',
      name: 'Angelehnte Leinwände',
      text: 'Drei Bilder lehnen an der Wand, zwei mit dem Rücken nach vorn.',
      kat: 'deko',
      bau: 'leinwaende',
      mass: [0.94, 0.77, 0.27],
      wand: true,
      passt: [L],
      preis: 50,
      such: 'atelier malen bild leinwand',
    },
  ];
  const BAU = {};
  // ---------------------------------------------------------------- pictures ----------------------------------------------------------------
  // a frame round (x0…x1, z0…z1), mitred look by four rails; the picture sits 6 mm back; y: the wall side
  const rahmen = (K, m, b, x0, x1, z0, z1, y, t, r, o = {}) => {
    K.box(m, x0, x0 + r, y, y + t, z0, z1, { r: 0.003, g: 'z', kipp: o.kipp });
    K.box(m, x1 - r, x1, y, y + t, z0, z1, { r: 0.003, g: 'z', kipp: o.kipp });
    K.box(m, x0 + r, x1 - r, y, y + t, z0, z0 + r, { r: 0.003, g: 'x', kipp: o.kipp });
    K.box(m, x0 + r, x1 - r, y, y + t, z1 - r, z1, { r: 0.003, g: 'x', kipp: o.kipp });
    const p = o.pp || 0,
      f = o.f || [0, 0, 1, 1];
    if (p) K.box('papier', x0 + r, x1 - r, y + 0.002, y + t - 0.008, z0 + r, z1 - r, { kipp: o.kipp });
    blatt(
      K,
      b,
      2,
      2,
      (i, j) => [
        i ? x0 + r + p : x1 - r - p,
        y + t - 0.0065,
        j ? z0 + r + p : z1 - r - p,
        f[0] + (f[2] - f[0]) * i,
        f[1] + (f[3] - f[1]) * (1 - j),
      ],
      { kipp: o.kipp }
    );
  };
  BAU.bildGross = (K, par) => rahmen(K, par.m || 'eiche', par.b, -0.38, 0.38, 0, 0.56, -0.015, 0.03, 0.03);
  BAU.bilderKlein = K => {
    // the sheet 'blaetterbild' has 3 × 2 little prints
    const f = (i, j) => [i / 3, j / 2, (i + 1) / 3, (j + 1) / 2];
    [
      [-0.43, -0.15, 0.22, 0.6, 'eiche', f(0, 1), 0.028],
      [-0.12, 0.13, 0.31, 0.6, 'schwarzholz', f(1, 1), 0.022],
      [0.17, 0.43, 0.17, 0.52, 'weissholz', f(2, 1), 0.028],
      [-0.34, -0.12, 0.0, 0.185, 'schwarzholz', f(0, 0), 0.016],
      [-0.08, 0.13, 0.02, 0.27, 'eiche', f(1, 0), 0.02],
    ].forEach(([x0, x1, z0, z1, m, q, p], i) =>
      rahmen(K, m, 'blaetterbild', x0, x1, z0, z1, -0.0125, 0.022, 0.014, {
        f: q,
        pp: p,
        kipp: [['y', [0.7, -0.5, 0.4, 1, -0.8][i], [(x0 + x1) / 2, 0, z1]]],
      })
    );
  };
  BAU.spiegelRund = K => {
    const c = [0, 0, 0.23];
    K.dreh(
      'eiche',
      [0, -0.017, 0.23],
      [
        [0.2, 0.0],
        [0.23, 0.004],
        [0.23, 0.028],
        [0.215, 0.034],
        [0.2, 0.026],
        [0.2, 0.0],
      ],
      { ax: 'y', seg: 44, kipp: [['z', 180, [0, -0.0, 0]]] }
    );
    K.scheibe('spiegel', [0, 0.004, 0.23], 0.202, 'y', { seg: 40 });
    K.box('leder', -0.012, 0.012, -0.016, -0.013, 0.44, 0.67, { g: 'z' });
    K.rund('messing', [0, -0.017, 0.665], [0, 0.012, 0.665], 0.0055, { seg: 10 });
    K.kugel('messing', [0, 0.013, 0.665], 0.0095, { seg: [12, 8] });
    void c;
  };
  BAU.wanduhr = K => {
    K.dreh(
      'eiche',
      [0, -0.0225, 0.16],
      [
        [0, 0],
        [0.152, 0],
        [0.16, 0.008],
        [0.16, 0.036],
        [0.152, 0.043],
        [0.142, 0.036],
      ],
      { ax: 'y', seg: 44, kipp: [['z', 180, [0, 0, 0]]] }
    );
    blatt(K, 'uhrblatt', 33, 2, (i, j) => {
      const a = (i / 32) * 2 * PI,
        r = j ? 0.143 : 0;
      return [
        -Math.sin(a) * r,
        0.0125,
        0.16 + Math.cos(a) * r,
        0.5 + (Math.sin(a) * j) / 2,
        0.5 + (Math.cos(a) * j) / 2,
      ];
    });
    const zeiger = (deg, l, b, y) =>
      K.box('schwarzeisen', -b / 2, b / 2, y, y + 0.0015, 0.16 - 0.018, 0.16 + l, { kipp: [['y', deg, [0, 0, 0.16]]] });
    zeiger(-52, 0.075, 0.008, 0.0145);
    zeiger(62, 0.115, 0.0055, 0.0165);
    K.rund('schwarzeisen', [0, 0.013, 0.16], [0, 0.0205, 0.16], 0.007, { seg: 12 });
  };
  BAU.trockenkranz = K => {
    const R = zufall(19),
      c = 0.177;
    for (let k = 0; k < 4; k++)
      K.rohr(
        'weide',
        Array.from({ length: 26 }, (_, i) => {
          const a = (i / 26) * 2 * PI,
            w = a * 5 + k * 1.57;
          return [
            Math.cos(a) * (0.165 + 0.009 * Math.cos(w)),
            -0.045 + 0.009 * Math.sin(w),
            c + Math.sin(a) * (0.165 + 0.009 * Math.cos(w)),
          ];
        }),
        0.0038,
        { zu: true, seg: 70, rad: 5 }
      );
    const B = { blattgrau: [], stroh: [], blattdunkel: [] };
    for (let i = 0; i < 230; i++) {
      const a = R.r(-0.6, 4.4),
        st = i % 3 === 0 ? 'stroh' : i % 3 === 1 ? 'blattgrau' : 'blattdunkel',
        r = 0.165 + R.r(-0.014, 0.018),
        auf = (Math.sin(a) >= 0 ? 1 : -1) * 0;
      void auf;
      B[st].push([
        Math.cos(a) * r,
        -0.036 + R.r(-0.01, 0.022),
        c + Math.sin(a) * r,
        Math.cos(a) > 0 ? -90 + R.r(-50, 50) : 90 + R.r(-50, 50),
        R.r(-30, 75),
        R.r(0.03, st === 'stroh' ? 0.075 : 0.052),
        R.r(-60, 60),
      ]);
    }
    for (const [m, l] of Object.entries(B)) K.blatt(m, m === 'stroh' ? 'halm' : 'oval', l);
    for (let i = 0; i < 13; i++) {
      const a = 2.0 + R.r(-1.1, 1.3),
        r = 0.165 + R.r(-0.02, 0.025),
        x = Math.cos(a) * r,
        z = c + Math.sin(a) * r,
        y = -0.005 + R.r(-0.006, 0.02),
        st = ['strohblumegelb', 'strohblumerosa', 'strohblumeweiss', 'strohblumerost'][i % 4],
        q = R.r(0.013, 0.02);
      K.blatt(
        st + '2',
        'lanze',
        Array.from({ length: 12 }, (_, j) => [x, y, z, j * 30, 90 - (j % 2 ? 55 : 32), q, 0]).map(l2 => [
          l2[0],
          l2[1],
          l2[2],
          l2[3],
          l2[4],
          l2[5],
          0,
        ]),
        { kipp: [['x', -90, [x, y, z]]] }
      );
      K.kugel(st, [x, y + 0.004, z], q * 0.42, { seg: [8, 6] });
    }
  };
  BAU.kraeuterleiste = K => {
    const R = zufall(23),
      z = 0.365;
    K.rund('holzzweig', [-0.55, 0.0, z], [0.55, 0.004, z + 0.012], 0.0095, { seg: 9, w2: 0.0075 });
    for (const x of [-0.42, 0.42])
      K.rohr(
        'seil',
        [
          [x, -0.095, z + 0.035],
          [x, -0.02, z + 0.018],
          [x, 0.011, z + 0.002],
          [x, -0.012, z - 0.006],
          [x, -0.03, z + 0.016],
        ],
        0.0026,
        { seg: 12, rad: 5 }
      );
    const arten = [
      ['blattgrau', 'oval', null, 0.045],
      ['blattgrau', 'lanze', 'lavendelblau', 0.05],
      ['blattdunkel', 'oval', null, 0.034],
      ['blatthell', 'halm', 'strohblumegelb', 0.05],
      ['blatt', 'oval', null, 0.04],
      ['blattgrau', 'lanze', 'lavendelblau', 0.05],
      ['stroh', 'halm', 'strohblumerost', 0.07],
    ];
    arten.forEach(([m, f, bl, g], i) => {
      const x = -0.465 + i * 0.155,
        L2 = [],
        len = R.r(0.25, 0.36);
      K.rohr(
        'seil',
        [
          [x, 0.012, z + 0.008],
          [x + 0.004, 0.012, z - 0.03],
        ],
        0.0018,
        { straff: true, rad: 4 }
      );
      K.ring('seil', [x, 0.006, z - 0.045], 0.0105, 0.0026, 'z', { seg: 10 });
      for (let j = 0; j < 9; j++) {
        const a = R.r(0, 6.28),
          w = R.r(0.02, 0.065),
          e = [x + Math.cos(a) * w, 0.006 + Math.sin(a) * w * 0.9, z - 0.045 - len * R.r(0.7, 1)],
          o = [x + Math.cos(a) * 0.012, 0.006 + Math.sin(a) * 0.01, z - 0.01];
        K.rund('stiel', o, e, 0.0011, { seg: 4 });
        const n = bl ? 4 : 7;
        for (let q = 0; q < n; q++) {
          const t = 0.3 + (0.7 * q) / n;
          L2.push([
            o[0] + (e[0] - o[0]) * t,
            o[1] + (e[1] - o[1]) * t,
            o[2] + (e[2] - o[2]) * t,
            R.r(0, 360),
            R.r(-80, -35),
            g * R.r(0.7, 1.2),
            R.r(-40, 40),
          ]);
        }
        if (bl)
          for (let q = 0; q < (bl === 'lavendelblau' ? 4 : 1); q++)
            K.kugel(
              bl,
              [e[0] + (o[0] - e[0]) * q * 0.045, e[1] + (o[1] - e[1]) * q * 0.045, e[2] + q * 0.011],
              bl === 'lavendelblau' ? 0.0052 : 0.0095,
              { s: [1, 1, bl === 'lavendelblau' ? 1.3 : 0.6], seg: [6, 4] }
            );
      }
      K.blatt(m, f, L2);
    });
  };
  // ---------------------------------------------------------------- on the table, on the floor ----------------------------------------------------------------
  BAU.lesezeug = K => {
    offen(K, -0.065, 0.01, 0, -7, { m: 'buch1' });
    tasse(K, 0.155, -0.05, 0, 'glasurblau', { a: -25 });
    // glasses lying on the page
    const kipp = [['z', 28, [-0.02, 0.0, 0]]];
    for (const s of [-1, 1]) {
      K.ring('schwarzeisen', [-0.05 + s * 0.031, 0.02, 0.0365], 0.0235, 0.0014, 'y', {
        seg: 20,
        rad: 5,
        s: [1.08, 0.85],
        kipp,
      });
      K.rohr(
        'schwarzeisen',
        [
          [-0.05 + s * 0.056, 0.02, 0.042],
          [-0.05 + s * 0.055, -0.06, 0.036],
          [-0.05 + s * 0.05, -0.105, 0.024],
        ],
        0.0012,
        { seg: 8, rad: 4, kipp }
      );
    }
    K.rohr(
      'schwarzeisen',
      [
        [-0.058, 0.02, 0.042],
        [-0.05, 0.022, 0.045],
        [-0.042, 0.02, 0.042],
      ],
      0.0013,
      { seg: 6, rad: 4, kipp }
    );
  };
  BAU.brettspiel = K => {
    K.box('eiche', -0.2, 0.12, -0.16, 0.16, 0, 0.018, { r: 0.004, g: 'x' });
    blatt(K, 'muehlbrett', 2, 2, (i, j) => [i ? 0.105 : -0.185, j ? -0.145 : 0.145, 0.0184, i, 1 - j]);
    const R = zufall(10),
      p = (r, k) => {
        const q = 0.116 - r * 0.036,
          t = [
            [-1, 1],
            [0, 1],
            [1, 1],
            [1, 0],
            [1, -1],
            [0, -1],
            [-1, -1],
            [-1, 0],
          ][k];
        return [-0.04 + t[0] * q, t[1] * q];
      },
      stein = (m, x, y, z) =>
        K.dreh(
          m,
          [x, y, z],
          [
            [0, 0],
            [0.0115, 0],
            [0.0128, 0.002],
            [0.0128, 0.006],
            [0.0115, 0.008],
            [0.004, 0.0072],
            [0, 0.0072],
          ],
          { seg: 16 }
        );
    for (const [r, k, w] of [
      [0, 0, 1],
      [0, 1, 1],
      [0, 3, 0],
      [0, 6, 0],
      [1, 2, 0],
      [1, 1, 1],
      [1, 5, 1],
      [2, 1, 0],
      [2, 4, 1],
      [2, 7, 0],
      [1, 7, 0],
    ]) {
      const q = p(r, k);
      stein(w ? 'hirn' : 'schwarzholz1', q[0] + R.r(-0.002, 0.002), q[1] + R.r(-0.002, 0.002), 0.0188);
    }
    for (const [x, y, z, w] of [
      [0.16, 0.08, 0, 1],
      [0.185, 0.055, 0, 1],
      [0.165, 0.078, 0.0085, 1],
      [0.17, -0.09, 0, 0],
      [0.196, -0.075, 0, 0],
    ])
      stein(w ? 'hirn' : 'schwarzholz1', x, y, z);
  };
  BAU.strickkorb = K => {
    korb(K, 'weide', 0, 0, 0, 0.13, 0.172, 0.2, { n: 14, reihen: 9 });
    const kn = (m, x, y, z, r, k) => {
      K.kugel(m, [x, y, z], r * 0.96, { seg: [16, 11] });
      for (let i = 0; i < 7; i++)
        K.ring(m, [x, y, z], r * 0.965, 0.0042, 'z', {
          seg: 20,
          rad: 3,
          kipp: [
            ['x', i * 23 + k * 11, [x, y, z]],
            ['y', i * 37 + k * 7, [x, y, z]],
          ],
        });
    };
    kn('leinenrost', -0.06, 0.05, 0.2, 0.062, 1);
    kn('leinensenf', 0.068, 0.035, 0.195, 0.058, 2);
    kn('wollhell', 0.0, -0.07, 0.2, 0.066, 3);
    for (const [a, m] of [
      [28, 'hell'],
      [-24, 'hell'],
    ]) {
      const e = [Math.sin((a * PI) / 180) * 0.17, -0.03, 0.318];
      K.rund(m, [-Math.sin((a * PI) / 180) * 0.05, 0.02, 0.14], e, 0.0026, { seg: 6 });
      K.kugel('rotlack', e, 0.0062, { seg: [8, 6] });
    }
    // the half scarf hanging over the rim
    W.ueberwurf(K, 'strick', -0.07, 0.07, 0.135, 0.188, 0.212, 0.15, 0.0, { k: 5, nu: 8 });
  };
  BAU.gitarre = K => {
    // the body's outline: two bouts and a waist
    const um = [],
      n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        z = -Math.cos(a),
        r = z < 0 ? 0.188 : 0.142,
        w = Math.sin(a) * (r - 0.05 * Math.exp(-Math.pow((z - 0.18) / 0.3, 2)));
      um.push([w, 0.235 + z * 0.235]);
    }
    const kipp = [['x', 14, [0, 0.05, 0.08]]],
      y0 = -0.04,
      y1 = 0.055;
    K.prisma(
      'mahagoni',
      'y',
      y0,
      y1,
      um.map(q => [q[0], q[1] + 0.09]),
      { kipp }
    );
    K.prisma(
      'fichtedecke',
      'y',
      y1,
      y1 + 0.003,
      um.map(q => [q[0] * 0.985, (q[1] - 0.235) * 0.987 + 0.235 + 0.09]),
      { kipp }
    );
    K.scheibe('schwarzeisen', [0, y1 + 0.0036, 0.41], 0.043, 'y', { seg: 28, kipp });
    for (const r of [0.047, 0.053])
      K.ring('mahagoni', [0, y1 + 0.0036, 0.41], r, 0.0011, 'y', { seg: 34, rad: 4, kipp });
    K.box('schwarzholz1', -0.07, 0.07, y1 + 0.003, y1 + 0.011, 0.215, 0.24, { r: 0.004, kipp });
    // neck, fingerboard with frets, head, pegs, strings
    K.box('mahagoni', -0.024, 0.024, 0.03, 0.056, 0.55, 0.95, { r: 0.01, weich: true, kipp });
    K.box('schwarzholz1', -0.026, 0.026, 0.056, 0.062, 0.455, 0.95, { r: 0.001, kipp });
    for (let i = 0; i < 15; i++) {
      const z = 0.95 - 0.5 * (1 - Math.pow(0.943, i + 1)) * 1.55;
      if (z > 0.465) K.box('blank', -0.0255, 0.0255, 0.062, 0.0632, z - 0.0008, z + 0.0008, { kipp });
    }
    K.box('mahagoni', -0.034, 0.034, 0.028, 0.045, 0.945, 1.095, {
      r: 0.005,
      weich: true,
      kipp: [['x', 13, [0, 0.04, 0.95]], ...kipp],
    });
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const k2 = [['x', 13, [0, 0.04, 0.95]], ...kipp];
        K.rund('blank', [s * 0.03, 0.036, 0.975 + i * 0.042], [s * 0.05, 0.036, 0.975 + i * 0.042], 0.003, {
          seg: 6,
          kipp: k2,
        });
        K.kugel('glasurcreme', [s * 0.055, 0.036, 0.975 + i * 0.042], 0.009, {
          s: [0.6, 0.6, 1.1],
          seg: [8, 6],
          kipp: k2,
        });
      }
    for (let i = 0; i < 6; i++)
      K.rund('blank', [-0.026 + i * 0.0104, y1 + 0.0125, 0.23], [-0.018 + i * 0.0072, 0.0645, 0.95], 0.0006, {
        seg: 3,
        kipp,
      });
    // the stand of bent steel
    for (const s of [-1, 1]) {
      K.rohr(
        'schwarzeisen',
        [
          [s * 0.1, 0.14, 0.105],
          [s * 0.1, 0.11, 0.075],
          [s * 0.1, 0.0, 0.085],
          [s * 0.14, -0.08, 0.05],
          [s * 0.19, -0.13, 0.008],
        ],
        0.0065,
        { seg: 18, rad: 7 }
      );
      K.rohr(
        'schwarzeisen',
        [
          [s * 0.1, 0.02, 0.083],
          [s * 0.13, 0.12, 0.04],
          [s * 0.16, 0.19, 0.008],
        ],
        0.0065,
        { seg: 10, rad: 7 }
      );
    }
    K.rohr(
      'schwarzeisen',
      [
        [-0.1, 0.0, 0.085],
        [0, -0.09, 0.1],
        [0.1, 0.0, 0.085],
      ],
      0.0065,
      { seg: 14, rad: 7 }
    );
    K.rohr(
      'schwarzeisen',
      [
        [0, -0.085, 0.1],
        [0, -0.17, 0.4],
        [0, -0.17, 0.56],
      ],
      0.0065,
      { seg: 12, rad: 7 }
    );
    K.rohr(
      'gummi',
      [
        [-0.11, -0.095, 0.56],
        [0, -0.17, 0.555],
        [0.11, -0.095, 0.56],
      ],
      0.0085,
      { seg: 14, rad: 7 }
    );
  };
  BAU.plattenspieler = K => {
    const m = 'eiche',
      z = 0.46,
      R = zufall(44);
    K.box(m, -0.4, 0.4, -0.2, 0.2, z - 0.022, z, { r: 0.005, g: 'x' });
    K.box(m, -0.4, 0.4, -0.19, 0.19, 0.1, 0.12, { r: 0.005, g: 'x' });
    for (const x of [-0.4, 0.378, -0.0]) K.box(m, x, x + 0.022, -0.19, 0.19, 0.12, z - 0.022, { g: 'z' });
    for (const x of [-0.36, 0.36])
      for (const y of [-0.15, 0.15]) K.rund(m, [x * 1.04, y * 1.08, 0], [x, y, 0.1], 0.011, { w2: 0.018, seg: 10 });
    // the records: a tight row of sleeves, some a little out
    let x = -0.374;
    while (x < -0.02) {
      const t = R.r(0.0034, 0.0062);
      K.box(
        ['buch1', 'buch3', 'papier', 'buch2', 'buch6', 'schwarzholz1', 'buch5'][Math.floor(R() * 7)],
        x,
        x + t,
        -0.15,
        0.165 + R.r(-0.006, 0.012),
        0.12,
        0.12 + 0.312
      );
      x += t + 0.0008;
    }
    stapel(K, 0.2, 0.0, 0.12, 4, 21);
    // the player: plinth, platter, record with its label, tone arm, the lid leaning open
    K.box('mahagoni', -0.24, 0.2, -0.17, 0.17, z + 0.012, z + 0.075, { r: 0.008, g: 'x' });
    for (const [a, b] of [
      [-0.21, -0.14],
      [0.17, -0.14],
      [-0.21, 0.14],
      [0.17, 0.14],
    ])
      K.rund('gummi', [a, b, z], [a, b, z + 0.013], 0.015, { seg: 12 });
    const c = [-0.075, 0.0];
    K.dreh(
      'alu',
      [c[0], c[1], z + 0.075],
      [
        [0, 0],
        [0.149, 0],
        [0.15, 0.002],
        [0.15, 0.013],
        [0.148, 0.015],
        [0, 0.015],
      ],
      { seg: 44 }
    );
    K.dreh(
      'vinyl',
      [c[0], c[1], z + 0.09],
      [
        [0.151, 0],
        [0.152, 0.001],
        [0.148, 0.0022],
        [0.05, 0.0018],
        [0, 0.0018],
      ],
      { seg: 44 }
    );
    K.scheibe('leinenrost', [c[0], c[1], z + 0.0923], 0.05, 'z', { seg: 26 });
    K.rund('blank', [c[0], c[1], z + 0.09], [c[0], c[1], z + 0.1], 0.0032, { seg: 8 });
    K.rund('schwarzeisen', [0.145, -0.11, z + 0.075], [0.145, -0.11, z + 0.112], 0.019, { seg: 16 });
    K.rohr(
      'blank',
      [
        [0.145, -0.155, z + 0.112],
        [0.145, -0.11, z + 0.114],
        [0.13, 0.03, z + 0.108],
        [0.085, 0.085, z + 0.101],
      ],
      0.0038,
      { seg: 18, rad: 7 }
    );
    K.rund('schwarzeisen', [0.146, -0.165, z + 0.112], [0.145, -0.135, z + 0.113], 0.012, { seg: 12 });
    K.box('schwarzeisen', 0.066, 0.09, 0.078, 0.1, z + 0.0935, z + 0.106, {
      r: 0.002,
      kipp: [['z', 38, [0.08, 0.09, 0]]],
    });
    for (const y of [0.09, 0.13]) K.rund('alu', [0.16, y, z + 0.075], [0.16, y, z + 0.085], 0.0095, { seg: 14 });
    K.box('papier', 0.24, 0.246, -0.155, 0.155, z, z + 0.158, { kipp: [['y', 6, [0.24, 0, z]]] });
    kerze(K, 0.32, 0.03, z, 0.028, 0.08, { an: false });
  };
  BAU.wimpelkette = K => {
    const f = x => 0.423 - 0.26 * (1 - Math.pow(x, 2)),
      farben = ['leinenrostz', 'leinensenfz', 'stoffblauz', 'stoffhell', 'stoffgruenz'];
    K.rohr(
      'seil',
      Array.from({ length: 13 }, (_, i) => [-1 + i / 6, 0, f(-1 + i / 6)]),
      0.0022,
      { seg: 40, rad: 5 }
    );
    for (let i = 0; i < 11; i++) {
      const x0 = -0.94 + i * 0.172,
        w = 0.142,
        k = i * 1.3;
      blatt(K, farben[i % 5], 5, 5, (a, b) => {
        const u = a / 4,
          v = b / 4,
          x = x0 + w - w * (u * (1 - v) + 0.5 * v),
          zo = f(x);
        return [x, 0.002 + 0.009 * Math.sin(u * 4 + k + v * 2) * (0.3 + v), zo - 0.165 * v + 0.0015, u, v];
      });
    }
    for (const s of [-1, 1]) K.kugel('messing', [s * 0.995, 0, 0.428], 0.008, { seg: [8, 6] });
  };
  BAU.teddy = K => teddy(K, 0, -0.03, 0, 1.13, 0);
  BAU.bauklotz = K => {
    const R = zufall(30),
      kl = (m, x, y, z, a, s = 0.04, h = 0.04) =>
        K.box(m, x - s / 2, x + s / 2, y - s / 2, y + s / 2, z, z + h, {
          r: 0.004,
          weich: true,
          kipp: [['z', a, [x, y, 0]]],
        });
    const F = ['rotlack', 'senflack', 'blaulack', 'glasursalbei', 'hirn'];
    // the tower, a gate, scattered ones
    for (let i = 0; i < 5; i++)
      kl(F[(i * 2) % 5], -0.26 + R.r(-0.004, 0.004), 0.1 + R.r(-0.004, 0.004), i * 0.0405, R.r(-14, 14));
    K.dreh(
      'rotlack',
      [-0.258, 0.1, 0.2025],
      [
        [0.028, 0],
        [0.0, 0.045],
      ],
      { seg: 4 }
    );
    for (const x of [-0.17, -0.1]) kl('hirn', x, 0.16, 0, 3, 0.035, 0.08);
    K.box('blaulack', -0.195, -0.075, 0.142, 0.178, 0.0805, 0.105, { r: 0.004, weich: true });
    for (let i = 0; i < 9; i++) kl(F[i % 5], R.r(-0.36, 0.0), R.r(-0.24, 0.02), 0, R.r(0, 90));
    // rails: an arc of wooden track with two grooves, the engine and a wagon on it
    const bog = (a0, a1, r0, r1, z0, z1, m) => {
      const n = 10,
        P = [];
      for (let i = 0; i <= n; i++)
        P.push([0.02 + Math.cos(a0 + ((a1 - a0) * i) / n) * r1, -0.27 + Math.sin(a0 + ((a1 - a0) * i) / n) * r1]);
      for (let i = n; i >= 0; i--)
        P.push([0.02 + Math.cos(a0 + ((a1 - a0) * i) / n) * r0, -0.27 + Math.sin(a0 + ((a1 - a0) * i) / n) * r0]);
      K.platte(m, P, z0, z1);
    };
    for (let k = 0; k < 4; k++) {
      const a0 = 0.06 + k * 0.52,
        a1 = a0 + 0.51;
      bog(a0, a1, 0.33, 0.366, 0, 0.012, 'hirn');
    }
    const zug = (a, m, lok) => {
      const x = 0.02 + Math.cos(a) * 0.348,
        y = -0.27 + Math.sin(a) * 0.348,
        w = (a * 180) / PI + 90,
        kipp = [['z', w, [x, y, 0]]];
      K.box(m, x - 0.034, x + 0.034, y - 0.015, y + 0.015, 0.021, lok ? 0.036 : 0.05, { r: 0.003, weich: true, kipp });
      for (const dx of [-0.02, 0.02])
        for (const s of [-1, 1])
          K.rund('schwarzeisen', [x + dx, y + s * 0.015, 0.02], [x + dx, y + s * 0.02, 0.02], 0.0085, {
            seg: 12,
            kipp,
          });
      if (lok) {
        K.rund(m, [x - 0.005, y, 0.046], [x + 0.034, y, 0.046], 0.0125, { seg: 14, kipp });
        K.box('blaulack', x - 0.034, x - 0.006, y - 0.015, y + 0.015, 0.036, 0.068, { r: 0.003, weich: true, kipp });
        K.box('senflack', x - 0.038, x - 0.002, y - 0.018, y + 0.018, 0.068, 0.073, { r: 0.002, kipp });
        K.rund('schwarzeisen', [x + 0.022, y, 0.055], [x + 0.022, y, 0.073], 0.0048, { w2: 0.0065, seg: 10, kipp });
      }
    };
    zug(1.2, 'rotlack', true);
    zug(0.96, 'glasursalbei', false);
    zug(0.72, 'senflack', false);
  };
  // ---------------------------------------------------------------- plants ----------------------------------------------------------------
  BAU.fensterkraeuter = K => {
    const R = zufall(33);
    for (const [x0, x1, y0, y1] of [
      [-0.21, 0.21, 0.055, 0.057],
      [-0.21, 0.21, -0.057, -0.055],
      [-0.212, -0.21, -0.057, 0.057],
      [0.21, 0.212, -0.057, 0.057],
    ])
      K.box('zink', x0, x1, y0, y1, 0, 0.095);
    K.box('zink', -0.21, 0.21, -0.055, 0.055, 0, 0.004);
    K.rohr(
      'zink',
      rechteck(-0.212, 0.212, -0.058, 0.058, 0.01, 2).map(q => [q[0], q[1], 0.095]),
      0.003,
      { zu: true, straff: true, seg: 24, rad: 5 }
    );
    K.box('erde', -0.209, 0.209, -0.054, 0.054, 0.07, 0.078);
    busch(K, R, -0.135, 0, 0.076, {
      n: 11,
      weit: 0.055,
      h: 0.13,
      blaetter: 6,
      gross: 0.045,
      m: 'blatthell',
      form: 'oval',
      neig: [0, 40],
    });
    const hal = [];
    for (let i = 0; i < 70; i++)
      hal.push([0.005 + R.r(-0.04, 0.04), R.r(-0.035, 0.035), 0.076, R.r(0, 360), R.r(62, 88), R.r(0.13, 0.2), 0]);
    K.blatt('blatt', 'halm', hal);
    busch(K, R, 0.14, 0, 0.076, {
      n: 9,
      weit: 0.045,
      h: 0.17,
      blaetter: 15,
      gross: 0.024,
      m: 'blattgrau',
      form: 'lanze',
      neig: [15, 60],
      stiel: 'holzzweig',
    });
  };
  BAU.haengepflanze = K => {
    const R = zufall(12),
      zt = 1.2,
      z = 0.62;
    K.ring('messing', [0, 0, zt - 0.02], 0.016, 0.003, 'y', { seg: 16 });
    // four cords, knotted together below the pot, a tassel
    for (const a of [45, 135, 225, 315]) {
      const c = Math.cos((a * PI) / 180),
        s = Math.sin((a * PI) / 180);
      K.rohr(
        'wollfaden',
        [
          [0, 0, zt - 0.045],
          [c * 0.055, s * 0.055, z + 0.33],
          [c * 0.098, s * 0.098, z + 0.13],
          [c * 0.088, s * 0.088, z + 0.02],
          [0, 0, z - 0.06],
        ],
        0.0034,
        { seg: 20, rad: 5 }
      );
      K.kugel('wollfaden', [c * 0.076, s * 0.076, z + 0.23], 0.009, { seg: [8, 6] });
    }
    K.kugel('wollfaden', [0, 0, z - 0.065], 0.014, { seg: [10, 7] });
    for (let i = 0; i < 12; i++)
      K.rund(
        'wollfaden',
        [Math.cos(i) * 0.006, Math.sin(i) * 0.006, z - 0.07],
        [Math.cos(i) * R.r(0.01, 0.022), Math.sin(i) * R.r(0.01, 0.022), z - 0.19 - R.r(0, 0.03)],
        0.0016,
        { seg: 4 }
      );
    const zs = topf(K, 'glasurcreme', 0, 0, z, 0.088, 0.145),
      BL = [];
    for (let i = 0; i < 11; i++) {
      const a = i * 0.571 * 2 + R.r(-0.2, 0.2),
        l = R.r(0.25, 0.72) * (i % 3 ? 0.75 : 1),
        w = R.r(0.13, 0.215),
        P = [];
      for (let j = 0; j <= 7; j++) {
        const t = j / 7;
        P.push([
          Math.cos(a) * w * Math.min(1, t * 2.3) + 0.012 * Math.sin(j * 1.7 + i),
          Math.sin(a) * w * Math.min(1, t * 2.3) + 0.012 * Math.cos(j * 1.3 + i),
          zs + 0.045 * Math.sin(Math.min(1, t * 3) * PI) - Math.max(0, t - 0.2) * l,
        ]);
      }
      K.rohr('stiel', P, 0.0018, { seg: 16, rad: 4 });
      for (let j = 1; j <= 7; j++)
        BL.push([...P[j], (a * -180) / PI + 90 + R.r(-60, 60), R.r(-62, -12), R.r(0.045, 0.072), R.r(-25, 25)]);
    }
    for (let i = 0; i < 16; i++)
      BL.push([R.r(-0.05, 0.05), R.r(-0.05, 0.05), zs + R.r(0.03, 0.09), i * 23, R.r(5, 45), R.r(0.05, 0.075), 0]);
    K.blatt(
      'blatt',
      'rund',
      BL.filter((_, i) => i % 3)
    );
    K.blatt(
      'blatthell',
      'rund',
      BL.filter((_, i) => i % 3 === 0)
    );
  };
  BAU.fensterblatt = K => {
    const R = zufall(61);
    korb(K, 'weide', 0, 0, 0, 0.155, 0.185, 0.27, { n: 16, reihen: 11 });
    K.scheibe('erde', [0, 0, 0.225], 0.172, 'z', { seg: 20 });
    // leaves with slits: a heart cut from both sides, drawn as a fan of triangles, gently folded at the midrib
    const blattform = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        b = 0.5 * Math.pow(Math.sin(Math.pow(t, 0.72) * PI), 0.8) + 0.02;
      blattform.push([b * (i % 2 && i > 2 && i < 11 ? 0.62 : 1), t - 0.12]);
    }
    const V = { blattdunkel: { v: [], i: [] }, fblatt: { v: [], i: [] } };
    for (let k = 0; k < 13; k++) {
      const a = k * 2.4 + R.r(-0.2, 0.2),
        h = 0.55 + (k / 13) * 0.5 + R.r(-0.04, 0.04),
        w = 0.31 * (1 - k / 22) * R.r(0.8, 1.05) * (k < 2 ? 0.8 : 1),
        g = R.r(0.2, 0.3) * (1 - k / 40),
        e = [Math.cos(a) * w, Math.sin(a) * w, h],
        M = V[k % 3 ? 'blattdunkel' : 'fblatt'];
      K.rohr(
        'blattstiel',
        [
          [Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.22],
          [Math.cos(a) * w * 0.35, Math.sin(a) * w * 0.35, 0.22 + (h - 0.22) * 0.72],
          e,
        ],
        0.0052,
        { seg: 12, rad: 6 }
      );
      // the blade: outward and hanging a little
      const nx = Math.cos(a),
        ny = Math.sin(a),
        neig = R.r(-0.75, -0.25),
        set = (s, t, hoch) => {
          const l = t * g,
            q = s * g;
          return [
            e[0] + nx * l * Math.cos(neig) - ny * q,
            e[1] + ny * l * Math.cos(neig) + nx * q,
            e[2] + l * Math.sin(neig) - 0.35 * l * l * 2 + hoch - Math.abs(q) * 0.22,
          ];
        };
      const o = M.v.length / 3;
      for (let i = 0; i < blattform.length; i++) {
        const [b, t] = blattform[i];
        M.v.push(
          ...set(-b, t, 0.004 * Math.sin(i * 2)),
          ...set(0, t, 0.012),
          ...set(b, t, 0.004 * Math.sin(i * 2 + 1))
        );
      }
      for (let i = 0; i + 1 < blattform.length; i++) {
        const p = o + i * 3;
        M.i.push(p, p + 1, p + 3, p + 1, p + 4, p + 3, p + 1, p + 2, p + 4, p + 2, p + 5, p + 4);
      }
    }
    for (const [m, M] of Object.entries(V)) K.netz(m, M.v, M.i);
  };
  BAU.kakteen = K => {
    const R = zufall(3),
      rippen = (x, y, z, r, h, n) => {
        const nu = n * 4,
          nv = 8;
        blatt(K, 'kaktus', nu + 1, nv, (i, j) => {
          const a = -(i / nu) * 2 * PI,
            t = 0.05 + (j / (nv - 1)) * (PI * 0.85),
            q = r * Math.pow(Math.sin(t), 0.7) * (1 + 0.11 * Math.cos(a * n));
          return [
            x + Math.sin(a) * q,
            y + Math.cos(a) * q,
            z + h * (0.5 + 0.5 * Math.cos(t)) - h * 0.03,
            i / nu,
            j / nv,
          ];
        });
        const D2 = [];
        for (let i = 0; i < n; i++)
          for (let j = 1; j < 6; j++) {
            const a = (i / n) * 2 * PI,
              t = 0.15 + j * 0.42,
              q = r * Math.pow(Math.sin(t), 0.7) * 1.11;
            for (let k = 0; k < 2; k++)
              D2.push([
                x + Math.sin(a) * q,
                y + Math.cos(a) * q,
                z + h * (0.5 + 0.5 * Math.cos(t)),
                (a * 180) / PI + R.r(-55, 55),
                R.r(-20, 60),
                0.013,
                0,
              ]);
          }
        K.blatt('stoffhell', 'halm', D2);
      };
    const z1 = topf(K, 'ton', -0.12, 0, 0, 0.048, 0.075);
    rippen(-0.12, 0, z1, 0.038, 0.062, 9);
    const z2 = topf(K, 'glasurcreme', 0.0, 0.005, 0, 0.05, 0.08);
    rippen(0, 0.005, z2, 0.026, 0.155, 7);
    const z3 = topf(K, 'tondunkel', 0.125, 0, 0, 0.044, 0.068);
    rippen(0.125, 0, z3, 0.033, 0.052, 8);
    K.blatt(
      'blueterosaz',
      'lanze',
      Array.from({ length: 14 }, (_, i) => [0.125, 0, z3 + 0.05, i * 26, i % 2 ? 48 : 24, 0.022, 0])
    );
    K.kugel('bluetegelb', [0.125, 0, z3 + 0.055], 0.0045, { seg: [6, 5] });
  };
  BAU.wiesenstrauss = K => {
    const R = zufall(88);
    K.dreh(
      'glasurblau',
      [0, 0, 0],
      [
        [0, 0],
        [0.042, 0],
        [0.058, 0.02],
        [0.062, 0.055],
        [0.046, 0.1],
        [0.034, 0.125],
        [0.041, 0.148],
        [0.037, 0.148],
        [0.03, 0.125],
        [0, 0.11],
      ],
      { seg: 26 }
    );
    K.rohr(
      'glasurblau',
      [
        [0.036, 0, 0.138],
        [0.078, 0, 0.13],
        [0.084, 0, 0.09],
        [0.058, 0, 0.055],
      ],
      0.0055,
      { seg: 16, rad: 7 }
    );
    const blu = (x, y, z, a, m, r, mitte, n) => {
      const kipp = [
        ['x', a[0], [x, y, z]],
        ['y', a[1], [x, y, z]],
      ];
      K.blatt(
        m,
        'lanze',
        Array.from({ length: n }, (_, i) => [x, y, z, (i * 360) / n, R.r(2, 14), r, 0]),
        { kipp }
      );
      K.kugel(mitte, [x, y, z + 0.0025], r * 0.28, { s: [1, 1, 0.6], seg: [8, 5], kipp });
    };
    const HL = [];
    for (let i = 0; i < 25; i++) {
      const a = i * 2.4,
        w = 0.04 + 0.115 * Math.sqrt((i + 1) / 25) * R.r(0.75, 1.1),
        h = R.r(0.25, 0.4) - w * 0.4,
        e = [Math.cos(a) * w, Math.sin(a) * w, h];
      K.rohr(
        'stiel',
        [
          [Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0.09],
          [Math.cos(a) * w * 0.45, Math.sin(a) * w * 0.45, 0.09 + (h - 0.09) * 0.62],
          e,
        ],
        0.0012,
        { seg: 6, rad: 4 }
      );
      const ne = [-Math.sin(a) * w * 210, Math.cos(a) * w * 210];
      if (i % 5 < 2) blu(...e, ne, 'bluetenweiss', 0.021, 'bluetegelb', 14);
      else if (i % 5 === 2) blu(...e, ne, 'kornblume', 0.0165, 'lavendelblau', 11);
      else if (i % 5 === 3) blu(...e, ne, 'blueterosaz', 0.014, 'blueterot', 9);
      else
        for (let j = 0; j < 9; j++)
          HL.push([e[0], e[1], e[2] - j * 0.008, R.r(0, 360), R.r(40, 80), R.r(0.03, 0.05), 0]);
      for (let j = 0; j < 2; j++)
        HL.push([
          e[0] * 0.55,
          e[1] * 0.55,
          0.09 + (h - 0.09) * R.r(0.45, 0.75),
          R.r(0, 360),
          R.r(10, 50),
          R.r(0.05, 0.08),
          0,
        ]);
    }
    K.blatt('blatthell', 'lanze', HL);
  };
  BAU.anzuchtschalen = K => {
    const R = zufall(71),
      BL = [],
      B2 = [];
    for (const [x0, k] of [
      [-0.275, 0],
      [0.01, 1],
    ]) {
      K.platte('tondunkel1', rechteck(x0, x0 + 0.265, -0.175, 0.175, 0.012, 2), 0, 0.012);
      K.rohr(
        'tondunkel1',
        rechteck(x0 + 0.004, x0 + 0.261, -0.171, 0.171, 0.012, 2).map(q => [q[0], q[1], 0.022]),
        0.0055,
        { zu: true, straff: true, seg: 24, rad: 5 }
      );
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 5; j++) {
          const x = x0 + 0.04 + i * 0.062,
            y = -0.13 + j * 0.065;
          K.dreh(
            'torftopf',
            [x, y, 0.012],
            [
              [0, 0],
              [0.02, 0],
              [0.027, 0.045],
              [0.0255, 0.045],
              [0.022, 0.036],
            ],
            { seg: 10 }
          );
          K.scheibe('erde', [x, y, 0.05], 0.0245, 'z', { seg: 8 });
          if (R() < 0.1) continue;
          const h = k ? R.r(0.045, 0.075) : R.r(0.018, 0.034),
            a = R.r(0, 360),
            dx = R.r(-0.006, 0.006);
          K.rund('stiel', [x, y, 0.05], [x + dx, y, 0.05 + h], 0.0009, { seg: 4 });
          for (const s of [0, 180]) (k ? BL : B2).push([x + dx, y, 0.05 + h, a + s, R.r(10, 35), k ? 0.028 : 0.017, 0]);
          if (k) for (const s of [90, 270]) BL.push([x + dx, y, 0.05 + h * 0.96, a + s, R.r(20, 45), 0.019, 0]);
        }
      K.box('fichte', x0 + 0.225, x0 + 0.24, 0.12, 0.122, 0.03, 0.135, { kipp: [['y', 6, [x0 + 0.23, 0, 0.03]]] });
    }
    K.blatt('blatt', 'oval', BL);
    K.blatt('blatthell', 'oval', B2);
  };
  BAU.saatkasten = K => {
    const R = zufall(18);
    K.box('eiche', -0.17, 0.17, -0.1, 0.1, 0, 0.01, { g: 'x' });
    for (const y of [-0.1, 0.09]) K.box('eiche', -0.17, 0.17, y, y + 0.01, 0.01, 0.11, { r: 0.002, g: 'x' });
    for (const x of [-0.17, 0.0, 0.16]) K.box('eiche', x, x + 0.01, -0.09, 0.09, 0.01, 0.11, { r: 0.002, g: 'y' });
    for (const x0 of [-0.155, 0.016])
      for (let i = 0; i < 13; i++) {
        const y = -0.078 + i * 0.0125,
          dx = R.r(0, 0.02),
          m = ['papier', 'stoffgruen', 'papier', 'leinensenf1', 'papier', 'blaulack', 'papier'][i % 7],
          h = R.r(0.115, 0.14);
        K.box(m, x0 + dx, x0 + dx + 0.108, y, y + 0.0035, 0.012, 0.012 + h, {
          kipp: [['x', R.r(4, 12), [0, y, 0.012]]],
        });
        if (i % 4 === 1) K.box('hirn', x0 + 0.04, x0 + 0.1, y + 0.006, y + 0.0075, 0.012, 0.168);
      }
    K.rund('senflack', [-0.17, 0.106, 0.115], [-0.02, 0.1, 0.1145], 0.0036, { seg: 6 });
  };
  BAU.topfstapel = K => {
    const p = (x, y, z, r, h, m, kipp) =>
      K.dreh(
        m,
        [x, y, z],
        [
          [0, 0.004],
          [r * 0.62, 0.004],
          [r * 0.66, 0],
          [r * 0.9, h * 0.8],
          [r * 1.0, h * 0.8],
          [r * 1.02, h],
          [r * 0.92, h],
          [r * 0.6, h * 0.06],
          [0, h * 0.06],
        ],
        { seg: 22, kipp }
      );
    // standing ones, one in the other
    for (let i = 0; i < 4; i++)
      p(
        0.18,
        0.02,
        i * 0.042,
        0.11,
        0.16,
        i === 2 ? 'tondunkel' : 'ton',
        i ? [['x', i * 1.2, [0.18, 0, i * 0.04]]] : undefined
      );
    // lying in a row, mouths to the left, on the floor
    for (let i = 0; i < 6; i++) {
      const x = -0.3 + i * 0.035;
      p(x, 0.0, 0.09, 0.088, 0.13, i % 3 === 1 ? 'tondunkel' : 'ton', [['y', -90 - 3.2, [x, 0, 0.09]]]);
    }
    for (const [x, y, r] of [
      [-0.06, 0.145, 0.045],
      [0.035, 0.155, 0.04],
      [-0.03, -0.14, 0.05],
    ])
      p(x, y, 0, r, r * 1.7, 'ton');
  };
  // ---------------------------------------------------------------- workshop ----------------------------------------------------------------
  const spaene = (K, R, x0, x1, y0, y1, z, n) => {
    for (let i = 0; i < n; i++) {
      const x = R.r(x0, x1),
        y = R.r(y0, y1),
        r = R.r(0.006, 0.013);
      K.ring('span', [x, y, z + r * 0.8], r, 0.0011, i % 2 ? 'x' : 'y', {
        bogen: R.r(180, 330),
        seg: 9,
        rad: 3,
        s: [1, 0.8],
        kipp: [
          ['z', R.r(0, 180), [x, y, z]],
          ['x', R.r(-50, 50), [x, y, z + r]],
        ],
      });
    }
  };
  BAU.werkbank = K => {
    const m = 'fichte',
      z = 0.86,
      R = zufall(50);
    for (let i = 0; i < 5; i++)
      K.box('buche', -0.7, 0.7, -0.3 + i * 0.12, -0.3 + i * 0.12 + 0.1195, z - 0.055, z, { r: 0.003, g: 'x' });
    for (const x of [-0.62, 0.53]) {
      for (const y of [-0.27, 0.18]) K.box(m, x, x + 0.09, y, y + 0.09, 0, z - 0.055, { r: 0.006, g: 'z' });
      for (const q of [0.14, z - 0.15]) K.box(m, x + 0.02, x + 0.07, -0.18, 0.18, q, q + 0.09, { r: 0.004, g: 'y' });
    }
    for (const y of [-0.25, 0.2]) K.box(m, -0.53, 0.53, y, y + 0.045, z - 0.155, z - 0.055, { r: 0.004, g: 'x' });
    for (let i = 0; i < 4; i++)
      K.box(m, -0.6, 0.6, -0.17 + i * 0.09, -0.17 + i * 0.09 + 0.083, 0.23, 0.25, { r: 0.003, g: 'x' });
    // a tool well edge at the back
    K.box(m, -0.7, 0.7, -0.31, -0.288, z, z + 0.05, { r: 0.004, g: 'x' });
    // the vice
    K.box('lackgruen', -0.6, -0.46, 0.17, 0.3, z, z + 0.03, { r: 0.006, weich: true });
    K.box('lackgruen', -0.59, -0.47, 0.16, 0.225, z + 0.03, z + 0.13, { r: 0.012, weich: true });
    K.box('lackgruen', -0.59, -0.47, 0.245, 0.285, z + 0.03, z + 0.13, { r: 0.01, weich: true });
    for (const y of [0.223, 0.236]) K.box('blank', -0.595, -0.465, y, y + 0.01, z + 0.1, z + 0.132, { r: 0.001 });
    K.box('fichte', -0.56, -0.5, 0.2305, 0.2375, z + 0.05, z + 0.2, { g: 'z' });
    K.rund('blank', [-0.53, 0.28, z + 0.07], [-0.53, 0.308, z + 0.07], 0.011, { seg: 12 });
    K.rund('blank', [-0.6, 0.302, z + 0.07], [-0.46, 0.302, z + 0.07], 0.0048, { seg: 8 });
    // a plane, shavings, a mallet, a try square, a workpiece, a pencil, a glue pot
    K.box('buche', -0.2, 0.03, 0.02, 0.078, z, z + 0.052, {
      r: 0.007,
      weich: true,
      kipp: [['z', 12, [-0.1, 0.05, 0]]],
    });
    K.box('blank', -0.105, -0.097, 0.026, 0.072, z + 0.02, z + 0.125, {
      kipp: [
        ['y', -38, [-0.1, 0, z + 0.04]],
        ['z', 12, [-0.1, 0.05, 0]],
      ],
    });
    K.box('schwarzholz1', -0.085, -0.055, 0.03, 0.068, z + 0.03, z + 0.09, {
      r: 0.006,
      weich: true,
      kipp: [
        ['y', -30, [-0.07, 0, z + 0.04]],
        ['z', 12, [-0.1, 0.05, 0]],
      ],
    });
    K.rohr(
      'buche',
      [
        [-0.18, 0.049, z + 0.05],
        [-0.19, 0.049, z + 0.095],
        [-0.165, 0.049, z + 0.115],
      ],
      0.011,
      { seg: 10, rad: 8, kipp: [['z', 12, [-0.1, 0.05, 0]]] }
    );
    spaene(K, R, -0.28, 0.2, -0.12, 0.26, z, 26);
    spaene(K, R, -0.4, 0.3, 0.1, 0.28, 0, 0);
    K.box('fichte', 0.05, 0.52, -0.16, -0.09, z, z + 0.022, { r: 0.002, g: 'x', kipp: [['z', -4, [0.3, -0.1, 0]]] });
    K.box('laerche', 0.18, 0.5, -0.02, 0.06, z, z + 0.018, { r: 0.002, g: 'x', kipp: [['z', 9, [0.3, 0, 0]]] });
    K.box('buche', 0.36, 0.42, 0.12, 0.25, z, z + 0.08, { r: 0.008, weich: true, kipp: [['z', 22, [0.4, 0.18, 0]]] });
    K.rund('esche', [0.39, 0.185, z + 0.04], [0.64, 0.185, z + 0.02], 0.012, {
      seg: 10,
      kipp: [['z', 22, [0.4, 0.18, 0]]],
    });
    K.rund('senflack', [0.1, 0.1, z + 0.0045], [0.26, 0.15, z + 0.0045], 0.0042, { seg: 6 });
    glas(K, -0.33, -0.22, z, 0.042, 0.11, null, { deckel: null });
    [
      [-0.34, -0.225, 0.2, 'rotlack'],
      [-0.32, -0.215, 0.18, 'fichte'],
      [-0.335, -0.21, 0.21, 'blaulack'],
    ].forEach(([x, y, h, st], i) =>
      K.rund(st, [x, y, z + 0.008], [x + (i - 1) * 0.03, y - 0.01, z + h - 0.02], 0.0045, { seg: 7 })
    );
    // on the shelf below: a crate and a tin of paint, offcuts
    K.box('fichte', -0.5, -0.12, -0.14, 0.14, 0.25, 0.42, { r: 0.004, g: 'x' });
    K.box('schwarzeisen', -0.36, -0.26, 0.14, 0.143, 0.35, 0.375, { r: 0.002 });
    for (let i = 0; i < 5; i++)
      K.box(
        i % 2 ? 'laerche' : 'fichte',
        0.0 + i * 0.006,
        0.42 + i * 0.012,
        -0.12 + i * 0.045,
        -0.08 + i * 0.045,
        0.25,
        0.27 + (i % 3) * 0.02,
        { g: 'x' }
      );
  };
  BAU.werkzeugwand = K => {
    const y = -0.032;
    for (let i = 0; i < 5; i++)
      K.box('fichte', -0.6, 0.6, -0.05, y, 0.002 + i * 0.148, 0.147 + i * 0.148, { r: 0.003, g: 'x' });
    const nagel = (x, z, l = 0.028) => K.rund('blank', [x, y, z], [x, y + l, z + 0.003], 0.0021, { seg: 6 });
    // a hand saw: blade, teeth as a line, handle
    const saege = (x, z, l, a) => {
      const kipp = [['y', a, [x, 0, z]]];
      K.prisma(
        'blank',
        'y',
        y + 0.008,
        y + 0.0092,
        [
          [x, z - 0.06],
          [x + l, z - 0.022],
          [x + l, z + 0.012],
          [x, z + 0.03],
        ],
        { kipp }
      );
      K.prisma(
        'buche',
        'y',
        y + 0.001,
        y + 0.019,
        [
          [x + 0.02, z + 0.034],
          [x - 0.06, z + 0.048],
          [x - 0.092, z + 0.03],
          [x - 0.075, z - 0.01],
          [x - 0.1, z - 0.06],
          [x - 0.06, z - 0.075],
          [x + 0.02, z - 0.062],
        ],
        { kipp }
      );
      K.rund('schwarzeisen', [x - 0.045, y + 0.0193, z - 0.012], [x - 0.045, y + 0.0197, z - 0.012], 0.02, {
        seg: 14,
        kipp,
      });
      for (const q of [0, -0.03])
        K.kugel('messing', [x + 0.004, y + 0.019, z + 0.01 + q], 0.004, { s: [1, 0.5, 1], seg: [8, 5], kipp });
    };
    saege(-0.42, 0.64, 0.46, 4);
    saege(-0.42, 0.5, 0.36, 3);
    // hammers and a mallet, heads up
    [
      [0.13, 'esche', 'schwarzeisen', 0.3, 0.075],
      [0.23, 'esche', 'schwarzeisen', 0.27, 0.055],
      [0.33, 'esche', 'buche', 0.29, 0.1],
    ].forEach(([x, st, k, l, w]) => {
      K.rund(st, [x, y + 0.022, 0.69 - l], [x, y + 0.022, 0.69], 0.0115, { w2: 0.0085, seg: 9 });
      K.box(k, x - w / 2, x + w / 2, y + 0.009, y + 0.036, 0.655, 0.655 + (k === 'buche' ? 0.055 : 0.026), {
        r: 0.005,
        weich: true,
      });
      nagel(x - 0.02, 0.645);
      nagel(x + 0.02, 0.645);
    });
    // chisels in a rail
    K.box('eiche', -0.54, -0.1, y, y + 0.034, 0.3, 0.32, { r: 0.003, g: 'x' });
    for (let i = 0; i < 6; i++) {
      const x = -0.5 + i * 0.072,
        b = 0.004 + i * 0.0018;
      K.box('blank', x - b, x + b, y + 0.014, y + 0.0175, 0.17 - (i % 2) * 0.012, 0.31);
      K.dreh(
        i % 3 ? 'buche' : 'rotlack',
        [x, y + 0.016, 0.32],
        [
          [0, 0],
          [0.009, 0],
          [0.0125, 0.03],
          [0.011, 0.07],
          [0.0128, 0.09],
          [0.008, 0.102],
          [0, 0.104],
        ],
        { seg: 12 }
      );
    }
    // pliers, a square, a folding rule, a roll of tape, screwdrivers
    [0.02, 0.105].forEach((x, i) => {
      for (const s of [-1, 1]) {
        K.rohr(
          i ? 'blaulack' : 'rotlack',
          [
            [x + s * 0.004, y + 0.016, 0.27],
            [x + s * 0.024, y + 0.016, 0.21],
            [x + s * 0.018, y + 0.016, 0.13],
          ],
          0.0062,
          { seg: 10, rad: 7 }
        );
        K.prisma(
          'schwarzeisen',
          'y',
          y + 0.01,
          y + 0.021,
          [
            [x, 0.26],
            [x + s * 0.017, 0.275],
            [x + s * 0.013, 0.32],
            [x + s * 0.002, 0.335],
          ].sort(() => 0)
        );
      }
      K.rund('blank', [x, y + 0.009, 0.273], [x, y + 0.023, 0.273], 0.0062, { seg: 10 });
      nagel(x, 0.243);
    });
    K.box('schwarzeisen', 0.42, 0.44, y + 0.002, y + 0.0045, 0.36, 0.69, { r: 0.0005 });
    K.box('schwarzeisen', 0.42, 0.57, y + 0.002, y + 0.0045, 0.67, 0.69, { r: 0.0005 });
    nagel(0.45, 0.665);
    for (let i = 0; i < 5; i++)
      K.box(
        'senflack',
        0.18 + i * 0.0045,
        0.196 + i * 0.0045,
        y + 0.004 + i * 0.0032,
        y + 0.0068 + i * 0.0032,
        0.12,
        0.345,
        { kipp: [['y', i * 1.2 - 2, [0.19, 0, 0.34]]] }
      );
    nagel(0.195, 0.352);
    for (const r of [0.036]) {
      K.dreh(
        'klebeband',
        [0.32, y + 0.005, 0.25],
        [
          [r * 0.62, 0],
          [r, 0],
          [r, 0.024],
          [r * 0.62, 0.024],
          [r * 0.62, 0],
        ],
        { ax: 'y', seg: 26, kipp: [['z', 180, [0.32, y + 0.015, 0]]] }
      );
      nagel(0.32, 0.27, 0.035);
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.43 + i * 0.042;
      K.rund('blank', [x, y + 0.014, 0.08], [x, y + 0.014, 0.2], 0.0024, { seg: 6 });
      K.rund(['rotlack', 'senflack', 'blaulack', 'rotlack'][i], [x, y + 0.014, 0.2], [x, y + 0.014, 0.285], 0.0115, {
        w2: 0.009,
        seg: 8,
      });
    }
    K.box('eiche', 0.4, 0.585, y, y + 0.03, 0.188, 0.2, { g: 'x' });
  };
  BAU.schraubenglaeser = K => {
    const z = 0.138,
      R = zufall(12);
    K.box('fichte', -0.35, 0.35, -0.065, 0.065, z, z + 0.022, { r: 0.004, g: 'x' });
    for (const x of [-0.31, 0.29])
      K.prisma('fichte', 'x', x, x + 0.02, [
        [-0.065, z + 0.022],
        [0.04, z + 0.022],
        [-0.065, z + 0.13],
      ]);
    for (let i = 0; i < 6; i++) {
      const x = -0.285 + i * 0.114;
      K.rund('zink', [x, 0, z - 0.018], [x, 0, z], 0.038, { seg: 18 });
      K.dreh(
        'glas',
        [x, 0, 0],
        [
          [0, 0],
          [0.036, 0],
          [0.041, 0.006],
          [0.041, 0.1],
          [0.035, 0.12],
        ],
        { seg: 16 }
      );
      // screws, nails: a heap of tiny bars
      const st = ['blank', 'messing', 'schwarzeisen', 'blank', 'zink', 'rost'][i];
      K.rund(st, [x, 0, 0.002], [x, 0, 0.002 + R.r(0.02, 0.05)], 0.036, { seg: 12 });
      for (let j = 0; j < 9; j++) {
        const a = R.r(0, 6.28),
          h = 0.018 + R.r(0.0, 0.045);
        K.rund(
          st,
          [x + Math.cos(a) * 0.028, Math.sin(a) * 0.028, h],
          [x - Math.cos(a) * 0.02, Math.sin(a) * -0.02, h + R.r(-0.01, 0.018)],
          0.0016,
          { seg: 4 }
        );
      }
    }
    for (const [x, m, h, r] of [
      [-0.2, 'rotlack', 0.11, 0.045],
      [-0.09, 'glasurblau', 0.085, 0.05],
      [0.05, 'zink', 0.13, 0.04],
      [0.17, 'lackgruen', 0.09, 0.045],
    ]) {
      K.rund(m, [x, 0, z + 0.022], [x, 0, z + 0.022 + h], r, { seg: 20 });
      K.ring('blank', [x, 0, z + 0.022 + h], r, 0.002, 'z', { seg: 20, rad: 4 });
      K.scheibe('blank', [x, 0, z + 0.0225 + h], r * 0.97, 'z', { seg: 18 });
    }
  };
  BAU.farbeimer = K => {
    const dose = (x, y, r, h, farbe, offenes) => {
      K.dreh(
        'blank',
        [x, y, 0],
        [
          [0, 0],
          [r, 0],
          [r, h],
          [r * 0.93, h],
          [r * 0.93, h - 0.01],
          ...(offenes ? [[r * 0.93, h * 0.7]] : [[0, h - 0.01]]),
        ],
        { seg: 26 }
      );
      for (const q of [0.004, h - 0.004]) K.ring('blank', [x, y, q], r, 0.0028, 'z', { seg: 26, rad: 5 });
      K.dreh(
        'papier',
        [x, y, 0],
        [
          [r + 0.0008, h * 0.14],
          [r + 0.0008, h * 0.84],
        ],
        { seg: 26 }
      );
      K.dreh(
        farbe,
        [x, y, 0],
        [
          [r + 0.0012, h * 0.3],
          [r + 0.0012, h * 0.62],
        ],
        { seg: 26 }
      );
      if (offenes) {
        K.scheibe(farbe, [x, y, h * 0.76], r * 0.93, 'z', { seg: 24 });
        for (const [a, l] of [
          [70, 0.06],
          [82, 0.035],
          [104, 0.08],
        ]) {
          const c = Math.cos((a * PI) / 180) * (r + 0.001),
            s = Math.sin((a * PI) / 180) * (r + 0.001);
          K.kugel(farbe, [x + c, y + s, h - l / 2], 0.0045, { s: [1, 0.5, l / 0.009], seg: [7, 6] });
        }
      }
      K.rohr(
        'blank',
        [
          [x - r, y, h * 0.8],
          [x - r * 1.02, y + r * 0.8, h * 0.45],
          [x, y + r * 1.06, h * 0.28],
          [x + r * 1.02, y + r * 0.8, h * 0.45],
          [x + r, y, h * 0.8],
        ],
        0.0018,
        { seg: 20, rad: 4 }
      );
    };
    dose(-0.11, 0.02, 0.085, 0.19, 'glasursalbei', true);
    dose(0.09, -0.05, 0.068, 0.145, 'rotlack', false);
    dose(0.1, 0.105, 0.052, 0.095, 'emaille', true);
    // a brush across the open tin, another on the floor, a stirring stick
    const pinsel = (x, y, z, a, m) => {
      const kipp = [['z', a, [x, y, 0]]];
      K.box('buche', x - 0.015, x + 0.13, y - 0.011, y + 0.011, z, z + 0.011, { r: 0.005, weich: true, kipp });
      K.box('blank', x - 0.042, x - 0.013, y - 0.024, y + 0.024, z - 0.001, z + 0.012, { r: 0.003, kipp });
      K.box('seil', x - 0.085, x - 0.042, y - 0.023, y + 0.023, z, z + 0.01, { r: 0.004, kipp });
      K.box(m, x - 0.1, x - 0.07, y - 0.022, y + 0.022, z + 0.0005, z + 0.0095, { r: 0.004, kipp });
    };
    pinsel(-0.11, 0.02, 0.192, 24, 'glasursalbei');
    pinsel(0.02, 0.155, 0.001, 8, 'emaille');
    K.rund('fichte', [-0.13, 0.0, 0.14], [-0.17, -0.05, 0.262], 0.006, { seg: 7 });
  };
  BAU.malzeug = K => {
    glas(K, -0.15, -0.05, 0, 0.042, 0.11, 'wasser', { deckel: null, voll: 0.5 });
    [
      [-0.02, 0.012, 0.21, 'fichte', 'kohle'],
      [0.018, -0.008, 0.24, 'rotlack', 'seil'],
      [0.002, 0.02, 0.19, 'schwarzholz1', 'glasurblau'],
      [-0.012, -0.018, 0.225, 'fichte', 'glasursenf'],
      [0.026, 0.012, 0.2, 'blaulack', 'kohle'],
    ].forEach(([dx, dy, h, m, sp]) => {
      const a = [-0.15 - dx * 0.5, -0.05 - dy * 0.5, 0.006],
        b = [-0.15 + dx * 1.7, -0.05 + dy * 1.7, h],
        t = q => a.map((v, i) => v + (b[i] - v) * q);
      K.rund(m, a, t(0.82), 0.0032, { w2: 0.0042, seg: 7 });
      K.rund('blank', t(0.82), t(0.89), 0.0043, { seg: 7 });
      K.rund(sp, t(0.89), b, 0.0044, { w2: 0.0012, seg: 7 });
    });
    // the palette with dabs of paint
    const P = Array.from({ length: 26 }, (_, i) => {
      const a = (i / 26) * 2 * PI;
      return [
        0.07 + Math.cos(a) * 0.125 * (1 + 0.08 * Math.sin(a * 2 + 1)),
        0.035 + Math.sin(a) * 0.09 * (1 + 0.1 * Math.cos(a * 3)),
      ];
    });
    K.platte('eiche', P, 0, 0.006);
    K.scheibe('schwarzeisen', [0.15, 0.0, 0.0064], 0.012, 'z', { seg: 14 });
    ['emaille', 'glasursenf', 'rotlack', 'glasurblau', 'glasursalbei', 'orangelack', 'schwarzeisen'].forEach((m, i) => {
      const a = 1.0 + i * 0.52;
      K.kugel(m, [0.07 + Math.cos(a) * 0.092, 0.035 + Math.sin(a) * 0.062, 0.006], 0.0115, {
        s: [1.1, 0.9, 0.45],
        seg: [10, 6],
      });
    });
    for (const [x, y, m, q] of [
      [0.045, 0.03, 'glasursenf', 0.02],
      [0.085, 0.045, 'glasursalbei', 0.024],
      [0.06, 0.06, 'glasurblau', 0.016],
    ])
      K.dreh(
        m,
        [x, y, 0.0058],
        [
          [q, 0],
          [q * 0.8, 0.0012],
          [0, 0.0012],
        ],
        { seg: 12, s: [1.4, 0.7] }
      );
    // tubes
    [
      [-0.05, -0.1, 14, 'rotlack'],
      [0.05, -0.115, -8, 'glasurblau'],
      [0.14, -0.1, 21, 'glasursenf'],
    ].forEach(([x, y, a, m]) => {
      const kipp = [['z', a, [x, y, 0]]];
      K.dreh(
        'blank',
        [x - 0.045, y, 0.009],
        [
          [0.0085, 0],
          [0.0095, 0.03],
          [0.0095, 0.06],
          [0.004, 0.068],
        ],
        { ax: 'x', seg: 12, s: [0.8, 1], kipp }
      );
      K.dreh(
        m,
        [x - 0.03, y, 0.009],
        [
          [0.0098, 0],
          [0.0099, 0.026],
        ],
        { ax: 'x', seg: 12, s: [0.8, 1], kipp }
      );
      K.rund('schwarzeisen', [x + 0.022, y, 0.009], [x + 0.034, y, 0.009], 0.0055, { seg: 10, kipp });
      K.box('blank', x - 0.056, x - 0.044, y - 0.011, y + 0.011, 0.007, 0.011, { kipp });
    });
  };
  BAU.leinwaende = K => {
    const bild = (x0, x1, h, y, a, b) => {
      const kipp = [['x', a, [0, y, 0]]];
      if (b) {
        K.box('leinen', x0, x1, y - 0.018, y, 0, h, { kipp });
        blatt(K, b, 2, 2, (i, j) => [i ? x0 : x1, y + 0.0006, j ? 0 : h, i, 1 - j], { kipp });
      } else {
        // the back: stretcher bars, the cloth folded over
        K.box('leinen', x0, x1, y - 0.018, y - 0.012, 0, h, { kipp });
        for (const [p, q, c, d, g] of [
          [x0, x0 + 0.045, 0, h, 'z'],
          [x1 - 0.045, x1, 0, h, 'z'],
          [x0 + 0.045, x1 - 0.045, 0, 0.045, 'x'],
          [x0 + 0.045, x1 - 0.045, h - 0.045, h, 'x'],
          [x0 + 0.045, x1 - 0.045, h / 2 - 0.02, h / 2 + 0.02, 'x'],
        ])
          K.box('fichte', p, q, y - 0.012, y + 0.002, c, d, { g, kipp });
      }
    };
    bild(-0.3, 0.32, 0.78, -0.01, 9, null);
    bild(-0.47, 0.13, 0.55, 0.05, 11, 'gemaelde3');
    bild(0.09, 0.47, 0.5, 0.115, 13, null);
  };
  void [decke, kissen, schuessel, beine, D, S];
  return { DINGE, BAU };
};
