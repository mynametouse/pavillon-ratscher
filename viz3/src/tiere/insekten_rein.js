// ===================== natur-insekten: who hums in the garden, when, and how each kind flies – pure (INSREIN) =====================
// Falko, 22.12.2026: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken und so
// weiter … wirklich schöne kleine Details“. No three.js, no DOM, nothing imported: the kinds with their year, their hours and the weather
// they fly in, what they are drawn to, and the flight of each – a step of a small state machine with limited acceleration and a drifting
// noise (Ornstein-Uhlenbeck: a gust, a doubt, a turn – never a sine wave), so that a bee casts before a blossom, a hoverfly stands still and
// shoots away, a butterfly tumbles. The app's part (tiere/insekten.js) says where blossoms, water and lamps are and draws what comes out.
//   INSREIN.ARTEN[id]        a kind: name, latin, year, hours by the sun's height, temperature, wind, sun, size (m), speed (m/s), book text
//   INSREIN.aktiv(id, L)     0–1: how much this kind is about now. L: { doy, el (sun's height, °), T (°C), regen (mm/h), wind (m/s),
//                            wolken (0–1) }
//   INSREIN.klima(doy, min)  a usual temperature at Ratscher (450 m) for that day and minute, in fair weather – when no weather is known
//   INSREIN.lockt(art, id)   0–1: how much a kind of plant in bloom draws this insect · kennt(art): is it in the table (others draw a little)
//   INSREIN.neu(id, x, y, z, R)      an insect in the air; R: () => 0…1
//   INSREIN.schritt(a, dt, W)        one step. W: { R, boden(x, y), wahl(a, weit) → place | null, beob: [x, y, z], v (m/s), blick: [x, y, z] where
//                                    one looks, wind: [x, y], sonne: [x, y, z] towards the sun, weg: [x, y, z] where it goes home, stoert(a, r),
//                                    vorn(o): is the plant of this place right before the eye (then it is not drawn: vorLinse);
//                                    wasser(a, weit), halm(a), dung(a), lampe(a), rast(a, lamp), gras(a) → place | null (tiere/insekten_orte.js) }
//   a: { id, x, y, z, vx, vy, vz, f: [forward], u: [up], st, laut (0–1 the buzz), ton (factor on its pitch), fl (wing angle, rad),
//        blur (0–1: wings a blur), weg: true when it has left }
//   a place: { x, y, z, n: [outward normal of what one lands on], r: how far it may crawl (m), e: [the one direction in which there is room – a flat
//            picture of a flower], frei: how many sit there }
export const INSREIN = (() => {
  const hyp = Math.hypot,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    sst = (a, b, x) => {
      const t = clamp((x - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    },
    TAU = Math.PI * 2;
  // a trapezoid with soft sides: 0 before a, 1 from b to c, 0 after d
  const trapez = (x, a, b, c, d) => Math.min(sst(a, b, x), 1 - sst(c, d, x));

  // ---------------- the kinds ----------------
  // jahr: [first day, in number from, until, last day, share] (days of the year, ~450 m in southern Thuringia); el: the sun's height (°) as a
  // trapezoid; T: [none below, in number from] °C; wind: [untroubled up to, none from] m/s; sonne: 0–1 how much it needs the sun itself;
  // lang: body length, spann: wing span (m); v: usual speed on the way (m/s); hz: the wing beat one hears
  const TAG = [2, 9, 91, 92],
    ARTEN = {
      biene: {
        name: 'Honigbiene',
        latin: 'Apis mellifera',
        jahr: [[60, 92, 268, 306, 1]],
        el: [3, 11, 91, 92],
        T: [9.5, 14],
        wind: [5, 9],
        sonne: 0.35,
        lang: 0.013,
        spann: 0.022,
        v: 3.4,
        hz: 230,
        text: 'Für ein Glas Honig fliegt ein Bienenvolk rund zwei Millionen Blüten an.',
        wo: 'An allem, was blüht: Klee im Rasen, Obstblüte, Lavendel, Katzenminze.',
        wann: 'März bis Oktober, tagsüber ab etwa 10 °C, nicht bei Regen.',
      },
      hummel: {
        name: 'Hummel',
        latin: 'Bombus',
        jahr: [[66, 100, 262, 296, 1]],
        el: [-1, 5, 91, 92],
        T: [5, 9],
        wind: [7, 11],
        sonne: 0.1,
        lang: 0.019,
        spann: 0.034,
        v: 2.8,
        hz: 160,
        text: 'Hummeln fliegen schon bei 5 °C: Sie wärmen sich mit zitternden Flugmuskeln auf.',
        wo: 'An Taubnesseln, Klee, Katzenminze und Beinwell; das Nest liegt oft in einem alten Mauseloch.',
        wann: 'Von den ersten warmen Märztagen bis in den Oktober, auch wenn es Bienen zu kühl ist.',
      },
      mauerbiene: {
        name: 'Rote Mauerbiene',
        latin: 'Osmia bicornis',
        jahr: [[80, 98, 152, 172, 1]],
        el: [6, 14, 91, 92],
        T: [9.5, 13],
        wind: [5, 9],
        sonne: 0.4,
        lang: 0.011,
        spann: 0.019,
        v: 3,
        hz: 245,
        text: 'Mauerbienen leben allein: Jede füllt ihr eigenes Bohrloch mit Pollen und verschließt es mit Lehm.',
        wo: 'Am Insektenhotel und an der Obstblüte, die sie besser bestäubt als die Honigbiene.',
        wann: 'Ende März bis Anfang Juni, wenn die Sonne auf ihr Haus scheint.',
      },
      wespe: {
        name: 'Gemeine Wespe',
        latin: 'Vespula vulgaris',
        jahr: [[204, 222, 262, 284, 1]],
        el: [6, 14, 91, 92],
        T: [13, 17],
        wind: [5, 9],
        sonne: 0.2,
        lang: 0.014,
        spann: 0.025,
        v: 2.4,
        hz: 215,
        text: 'Im Spätsommer hat die Wespe keine Larven mehr zu füttern und sucht Süßes. Nicht pusten: Atem macht sie wild.',
        wo: 'Am gedeckten Tisch und am Fallobst.',
        wann: 'August und September.',
      },
      schwebfliege: {
        name: 'Schwebfliege',
        latin: 'Episyrphus balteatus',
        jahr: [[88, 130, 262, 312, 1]],
        el: [6, 15, 91, 92],
        T: [11, 16],
        wind: [3.5, 7],
        sonne: 0.6,
        lang: 0.011,
        spann: 0.021,
        v: 5,
        hz: 150,
        text: 'Die Schwebfliege sieht aus wie eine Wespe, kann aber nicht stechen – ihre Larven fressen Blattläuse.',
        wo: 'Sie steht in der Sonne in der Luft, über Beeten und am Waldrand.',
        wann: 'April bis Oktober, an windstillen, sonnigen Tagen.',
      },
      zitronenfalter: {
        name: 'Zitronenfalter',
        latin: 'Gonepteryx rhamni',
        falter: 0,
        jahr: [
          [66, 82, 138, 165, 1],
          [182, 190, 212, 226, 0.8],
          [240, 250, 270, 286, 0.45],
        ],
        el: [14, 24, 91, 92],
        T: [11, 15],
        wind: [4, 8],
        sonne: 0.85,
        lang: 0.021,
        spann: 0.055,
        v: 1.7,
        fs: 9,
        taumel: 0.85,
        zu: 1,
        text: 'Der Zitronenfalter überwintert frei im Gebüsch, mit einem eigenen Frostschutzmittel im Blut.',
        wo: 'An Hecken und Waldrändern; die Raupen leben am Faulbaum.',
        wann: 'Einer der ersten Falter im März, die neuen fliegen ab Juli.',
      },
      pfauenauge: {
        name: 'Tagpfauenauge',
        latin: 'Aglais io',
        falter: 1,
        jahr: [
          [80, 96, 130, 156, 0.6],
          [180, 194, 250, 284, 1],
        ],
        el: [14, 24, 91, 92],
        T: [13, 17],
        wind: [4, 8],
        sonne: 0.85,
        lang: 0.02,
        spann: 0.057,
        v: 2,
        fs: 8.5,
        taumel: 0.7,
        gleitet: 0.45,
        text: 'Klappt das Tagpfauenauge die Flügel auf, starren vier Augen – das erschreckt Vögel.',
        wo: 'An Sommerflieder, Disteln und Sonnenhut; die Raupen leben an Brennnesseln.',
        wann: 'April und Mai, dann wieder von Juli bis September.',
      },
      fuchs_kl: {
        name: 'Kleiner Fuchs',
        latin: 'Aglais urticae',
        falter: 2,
        jahr: [
          [68, 86, 130, 150, 0.6],
          [142, 160, 262, 296, 1],
        ],
        el: [13, 22, 91, 92],
        T: [12, 16],
        wind: [4.5, 9],
        sonne: 0.8,
        lang: 0.018,
        spann: 0.048,
        v: 2,
        fs: 9.5,
        taumel: 0.75,
        gleitet: 0.35,
        text: 'Der Kleine Fuchs legt seine Eier nur an Brennnesseln – ein paar davon am Zaun reichen ihm.',
        wo: 'Auf Blüten und sonnenwarmen Steinen im Garten.',
        wann: 'Von März bis Oktober in zwei bis drei Generationen.',
      },
      weissling: {
        name: 'Kohlweißling',
        latin: 'Pieris rapae',
        falter: 3,
        jahr: [
          [98, 116, 150, 172, 0.7],
          [170, 186, 256, 284, 1],
        ],
        el: [12, 20, 91, 92],
        T: [12, 16],
        wind: [4.5, 9],
        sonne: 0.7,
        lang: 0.019,
        spann: 0.049,
        v: 1.8,
        fs: 10.5,
        taumel: 1,
        text: 'Der Kohlweißling findet Kohl am Geruch und legt dort seine Eier ab.',
        wo: 'Über Gemüsebeeten und Wiesen.',
        wann: 'April bis Oktober in drei Generationen.',
      },
      blaeuling: {
        name: 'Hauhechel-Bläuling',
        latin: 'Polyommatus icarus',
        falter: 4,
        jahr: [
          [132, 144, 176, 194, 1],
          [196, 208, 250, 272, 0.9],
        ],
        el: [15, 25, 91, 92],
        T: [14, 18],
        wind: [3.5, 7],
        sonne: 0.85,
        lang: 0.012,
        spann: 0.031,
        v: 1.4,
        fs: 13,
        taumel: 0.8,
        tief: 0.4,
        text: 'Nur das Männchen ist blau. Die Raupen des Bläulings werden oft von Ameisen bewacht.',
        wo: 'Auf mageren Wiesen mit Hornklee, dicht über dem Gras.',
        wann: 'Mai bis September.',
      },
      // ---- at the water ----
      mosaik: {
        name: 'Blaugrüne Mosaikjungfer',
        latin: 'Aeshna cyanea',
        jahr: [[178, 200, 272, 302, 1]],
        el: [-3, 4, 91, 92],
        T: [13, 18],
        wind: [5, 9],
        sonne: 0.4,
        lang: 0.073,
        spann: 0.105,
        v: 4.2,
        hz: 38,
        text: 'Die Blaugrüne Mosaikjungfer ist neugierig: Sie bleibt vor einem in der Luft stehen und schaut.',
        wo: 'Am Bach und an Gartenteichen, auf der Jagd auch weit davon.',
        wann: 'Juli bis Oktober, bis in die Dämmerung.',
      },
      pracht: {
        name: 'Blauflügel-Prachtlibelle',
        latin: 'Calopteryx virgo',
        jahr: [[132, 150, 222, 248, 1]],
        el: [12, 22, 91, 92],
        T: [15, 20],
        wind: [4, 8],
        sonne: 0.8,
        lang: 0.048,
        spann: 0.066,
        v: 1.5,
        fs: 13,
        text: 'Die Prachtlibelle lebt nur an sauberen, kühlen Bächen – das Männchen bewacht dort ein paar Meter Ufer.',
        wo: 'Auf Halmen über dem Bach, in der Sonne.',
        wann: 'Mitte Mai bis Ende August.',
      },
      azur: {
        name: 'Hufeisen-Azurjungfer',
        latin: 'Coenagrion puella',
        jahr: [[122, 140, 206, 238, 1]],
        el: [12, 22, 91, 92],
        T: [14, 19],
        wind: [3.5, 7],
        sonne: 0.7,
        lang: 0.035,
        spann: 0.044,
        v: 0.9,
        fs: 24,
        text: 'Die Azurjungfer ist dünn wie eine Stricknadel und legt ihre Eier zu zweit, im Tandem, in Wasserpflanzen.',
        wo: 'Zwischen Schilf und Seerosen am Teich.',
        wann: 'Mai bis August.',
      },
      // ---- where it smells ----
      fliege: {
        name: 'Stubenfliege',
        latin: 'Musca domestica',
        jahr: [[96, 135, 275, 318, 1]],
        el: [-2, 4, 91, 92],
        T: [11, 17],
        wind: [6, 10],
        sonne: 0.1,
        lang: 0.0075,
        spann: 0.015,
        v: 2,
        hz: 190,
        text: 'Fliegen schmecken mit den Füßen – deshalb laufen sie über alles, was nach Essen riecht.',
        wo: 'Am Kompost, bei den Ziegen und am gedeckten Tisch.',
        wann: 'April bis Oktober.',
      },
      // ---- evening and night ----
      zuckmuecke: {
        name: 'Zuckmücken',
        latin: 'Chironomidae',
        jahr: [[88, 120, 268, 300, 1]],
        el: [-7, -3.5, 5, 11],
        T: [8, 13],
        wind: [1.5, 3.5],
        sonne: 0,
        lang: 0.005,
        spann: 0.007,
        v: 0.8,
        text: 'Zuckmücken stechen nicht: Im Schwarm tanzen die Männchen in der Dämmerung und warten auf ein Weibchen.',
        wo: 'Als Säule über dem Bach, einem Weg oder einem Busch.',
        wann: 'An milden, windstillen Abenden von April bis Oktober.',
      },
      // the only ones of the cold half: a small column in the low sun of a mild, still winter day (they would dance at zero degrees too; here it
      // takes a few more, so that a cold day stays a still one)
      wintermuecke: {
        name: 'Wintermücken',
        latin: 'Trichoceridae',
        jahr: [
          [303, 325, 367, 368, 1],
          [-1, 0, 50, 72, 1],
        ],
        el: [2, 5, 35, 45],
        T: [3.5, 6],
        wind: [1.2, 3],
        sonne: 1,
        lang: 0.007,
        spann: 0.013,
        v: 0.6,
        text: 'Wintermücken tanzen, wenn sonst nichts mehr fliegt: Etwas Sonne und milde Luft genügen ihnen. Sie stechen nicht.',
        wo: 'Als kleine Säule in der Sonne, vor einer Hecke oder über dem Weg.',
        wann: 'An milden, sonnigen Wintertagen von November bis Februar.',
      },
      stechmuecke: {
        name: 'Stechmücke',
        latin: 'Culex pipiens',
        jahr: [[128, 152, 252, 280, 1]],
        el: [-40, -30, 1.5, 6],
        T: [13, 18],
        wind: [2, 4.5],
        sonne: 0,
        lang: 0.006,
        spann: 0.009,
        v: 0.7,
        hz: 520,
        text: 'Nur das Weibchen sticht. Es brütet in stehendem Wasser – eine offene Regentonne genügt.',
        wo: 'Am Bach, am Teich und an Regentonnen.',
        wann: 'An warmen Abenden von Mai bis September.',
      },
      motte: {
        name: 'Hausmutter',
        latin: 'Noctua pronuba',
        jahr: [[95, 135, 280, 312, 1]],
        el: [-91, -90, -9, -5],
        T: [7, 12],
        wind: [4, 8],
        sonne: 0,
        lang: 0.024,
        spann: 0.05,
        v: 1.5,
        fs: 20,
        text: 'Nachtfalter kreisen um Lampen, weil sie dem Licht den Rücken zudrehen – so halten sie sonst oben und unten auseinander.',
        wo: 'An Lampen, die nachts brennen, und an duftenden Blüten.',
        wann: 'Mai bis Oktober, nachts.',
      },
      leucht: {
        name: 'Glühwürmchen',
        latin: 'Lamprohiza splendidula',
        jahr: [[160, 170, 188, 204, 1]],
        el: [-91, -90, -8, -5.5],
        T: [10, 14],
        wind: [2.5, 5],
        sonne: 0,
        lang: 0.0095,
        spann: 0.016,
        v: 0.42,
        text: 'Das Licht der Glühwürmchen ist kalt: Fast die ganze Energie wird Licht, kaum etwas Wärme.',
        wo: 'Über hohem Gras am Bach und an der Hecke; die flügellosen Weibchen leuchten unten im Gras.',
        wann: 'In warmen Nächten um Johanni, Ende Juni, etwa von zehn bis Mitternacht.',
      },
      // ---- small finds ----
      marienkaefer: {
        name: 'Siebenpunkt',
        latin: 'Coccinella septempunctata',
        jahr: [[84, 110, 268, 298, 1]],
        el: [6, 14, 91, 92],
        T: [10, 15],
        wind: [6, 10],
        sonne: 0.5,
        lang: 0.0072,
        spann: 0.018,
        v: 1.2,
        hz: 85,
        text: 'Der Siebenpunkt klettert immer nach oben und fliegt von der Spitze ab. Er frisst rund fünfzig Blattläuse am Tag.',
        wo: 'An Halmen und Blütenstielen.',
        wann: 'April bis Oktober.',
      },
      ameise: {
        name: 'Schwarze Wegameise',
        latin: 'Lasius niger',
        jahr: [[92, 118, 262, 290, 1]],
        el: [-12, 0, 91, 92],
        T: [10, 15],
        wind: [9, 14],
        sonne: 0,
        lang: 0.0042,
        spann: 0.0042,
        v: 0.03,
        text: 'Ameisen folgen einer Duftspur: Je mehr sie laufen, desto stärker riecht der Weg.',
        wo: 'Als Straße an der Kante von Platten und Wegen, vom Nest unter dem Stein zu den Blattläusen.',
        wann: 'April bis Oktober.',
      },
      heuschrecke: {
        name: 'Gemeiner Grashüpfer',
        latin: 'Pseudochorthippus parallelus',
        jahr: [[172, 195, 278, 305, 1]],
        el: [4, 12, 91, 92],
        T: [14, 19],
        wind: [8, 12],
        sonne: 0.5,
        lang: 0.017,
        spann: 0.017,
        v: 2.4,
        text: 'Der Grashüpfer streicht mit dem Hinterbein über den Flügel – sein Lied macht er also mit den Beinen.',
        wo: 'Im hohen Gras der Wiese; beim Gehen springen sie vor einem auf.',
        wann: 'Juli bis Oktober, in der Sonne.',
      },
    };
  // what a butterfly is (they share their flight)
  const istFalter = id => !!ARTEN[id] && ARTEN[id].falter !== undefined;

  // ---------------- the usual temperature, when no weather is known ----------------
  // the months' means at ~450 m in southern Thuringia (°C) and half the day's swing on a fair day; warmest at three in the afternoon,
  // coldest at sunrise
  const MITTEL = [-1, 0, 3.6, 8, 12.8, 16, 17.8, 17.5, 13.3, 8.7, 3.6, 0.3],
    SCHWUNG = [2.5, 3.5, 5, 6.2, 6.6, 6.6, 6.8, 6.8, 6, 4.4, 2.6, 2.2];
  function klima(doy, min) {
    const m = (((doy - 15.5) / 30.4375) % 12) + (doy < 15.5 ? 12 : 0),
      i = Math.floor(m) % 12,
      j = (i + 1) % 12,
      k = m - Math.floor(m),
      h = ((((min / 60) % 24) + 24) % 24) - 15,
      // from five to fifteen it climbs, the rest of the day it falls
      hh = h > 0 ? h : h + 24,
      c = h > -10 && h <= 0 ? -Math.cos(((h + 10) / 10) * Math.PI) : Math.cos((Math.min(hh, 14) / 14) * Math.PI);
    // (fair weather: warmer by day than the mean)
    return MITTEL[i] * (1 - k) + MITTEL[j] * k + (SCHWUNG[i] * (1 - k) + SCHWUNG[j] * k) * c + (c > 0 ? 1.8 * c : 0);
  }

  // ---------------- who is about ----------------
  const jahrK = (A, doy) => {
    let k = 0;
    for (const [a, b, c, d, s] of A.jahr) k = Math.max(k, trapez(doy, a, b, c, d) * (s === undefined ? 1 : s));
    return k;
  };
  function aktiv(id, L) {
    const A = ARTEN[id];
    if (!A || !L) return 0;
    let k = jahrK(A, L.doy);
    if (k <= 0) return 0;
    const el = A.el || TAG;
    k *= trapez(L.el, el[0], el[1], el[2], el[3]);
    if (k <= 0) return 0;
    if (A.T) k *= sst(A.T[0], A.T[1], L.T);
    k *= 1 - sst(0.02, 0.25, L.regen || 0);
    if (A.wind) k *= 1 - sst(A.wind[0], A.wind[1], L.wind || 0);
    if (A.sonne) k *= 1 - A.sonne * sst(0.35, 0.95, L.wolken || 0);
    return k < 0.01 ? 0 : k;
  }

  // ---------------- what draws them ----------------
  // plants in bloom, by the ids of the bed atlas (bewuchs/bw_arten.js beet), the wildflowers (blumen), the shrubs and the planner's plants;
  // [bees and bumblebees, butterflies, hoverflies]. What is not listed draws a little; double or sterile flowers hardly anybody
  const LOCKT = {
    lavendel: [1, 0.9, 0.4],
    katzenminze: [1, 0.7, 0.4],
    thymian: [1, 0.6, 0.7],
    salbei: [1, 0.4, 0.3],
    rosmarin: [0.9, 0.2, 0.3],
    minze: [0.8, 0.8, 0.9],
    schnittlauch: [0.9, 0.5, 0.4],
    beinwell: [1, 0.1, 0.1],
    'beinwell-bocking-14': [1, 0.1, 0.1],
    sonnenhut: [0.8, 1, 0.8],
    sonnenhut_rot: [0.9, 1, 0.6],
    sonnenhut_gelb: [0.6, 0.6, 0.9],
    fetthenne: [1, 1, 0.8],
    aster: [0.9, 1, 1],
    stockrose: [0.8, 0.3, 0.2],
    sonnenblume: [1, 0.5, 0.6],
    phlox: [0.2, 0.8, 0.1],
    ringelblume: [0.5, 0.3, 0.8],
    akelei: [0.7, 0, 0.1],
    frauenmantel: [0.2, 0, 0.6],
    fingerstrauch: [0.5, 0.2, 0.7],
    heide: [0.9, 0.5, 0.5],
    dahlie: [0.4, 0.3, 0.3],
    tagetes: [0.1, 0.4, 0.4],
    chrysantheme: [0.3, 0.5, 0.6],
    bodendeckerrose: [0.5, 0.05, 0.5],
    beetrose: [0.12, 0, 0.2],
    pfingstrose: [0.2, 0, 0.1],
    geranie: [0.02, 0, 0],
    begonie: [0.01, 0, 0],
    tulpe: [0.1, 0, 0.05],
    narzisse: [0.12, 0.05, 0.1],
    vergissmeinnicht: [0.4, 0.5, 0.6],
    stiefmuetterchen: [0.15, 0.05, 0.1],
    immergruen: [0.4, 0.1, 0.05],
    erdbeere: [0.6, 0, 0.6],
    kartoffel: [0.15, 0, 0.1],
    kapuzinerkresse: [0.6, 0.1, 0.2],
    dill: [0.3, 0, 1],
    // V54 (gbau/gb_staude_g.js): what flowers when hardly anything else does is worth a long way to the first bees
    krokus: [0.95, 0.15, 0.4],
    christrose: [0.6, 0.05, 0.3],
    bergenie: [0.75, 0.25, 0.3],
    paprika: [0.25, 0, 0.3],
    // the kinds of the beds that have a model of their own (gbau/gb_staude_bau.js), as far as they are not above
    rose: [0.2, 0.02, 0.3],
    rittersporn: [0.6, 0.15, 0.1],
    eisenkraut: [0.7, 1, 0.6],
    oregano: [1, 1, 0.9],
    kuechensalbei: [1, 0.3, 0.3],
    zierlauch: [1, 0.4, 0.5],
    steinkraut: [0.7, 0.4, 0.9],
    wolfsmilch: [0.4, 0.05, 0.9],
    tuerkenmohn: [0.8, 0, 0.4],
    taglilie: [0.15, 0.1, 0.1],
    purpurgloeckchen: [0.6, 0.05, 0.2],
    funkie: [0.6, 0, 0.1],
    elfenblume: [0.6, 0, 0.1],
    astilbe: [0.4, 0.1, 0.6],
    baerlauch: [0.6, 0.05, 0.8],
    waldmeister: [0.3, 0.1, 0.5],
    bohne: [0.6, 0, 0.05],
    feuerbohne: [1, 0, 0.1], // v27-arten
    buschbohne: [0.3, 0, 0.05],
    erbse: [0.2, 0.05, 0],
    tomate: [0.3, 0, 0.05],
    zucchini: [0.9, 0, 0.2],
    kuerbis: [0.9, 0, 0.2],
    iris: [0.5, 0.02, 0.1],
    sumpfdotter: [0.6, 0, 0.8],
    weiderich: [0.9, 0.9, 0.6],
    vergiss: [0.4, 0.5, 0.6],
    hechtkraut: [0.7, 0.5, 0.3],
    pfennig: [0.3, 0, 0.3],
    // the wildflowers of lawn and meadow
    weissklee: [1, 0.35, 0.1],
    rotklee: [0.8, 0.8, 0.05],
    loewenzahn: [1, 0.6, 0.7],
    gaensebluemchen: [0.25, 0.15, 0.6],
    hahnenfuss: [0.35, 0.05, 0.7],
    margerite: [0.35, 0.4, 0.8],
    glockenblume: [0.7, 0.1, 0.1],
    storchschnabel: [0.9, 0.2, 0.4],
    flockenblume: [1, 1, 0.5],
    vogelwicke: [0.9, 0.6, 0],
    wiesenschaumkraut: [0.4, 0.5, 0.4],
    wiesenpippau: [0.7, 0.3, 0.7],
    labkraut: [0.1, 0.1, 0.5],
    schafgarbe: [0.25, 0.4, 1],
    wilde_moehre: [0.25, 0.1, 1],
    wiesenkerbel: [0.25, 0.05, 1],
    baerenklau: [0.35, 0.05, 1],
    johanniskraut: [0.6, 0.1, 0.5],
    rainfarn: [0.5, 0.5, 0.7],
    wegwarte: [0.8, 0.1, 0.8],
    distel: [0.9, 1, 0.5],
    kornblume: [1, 0.6, 0.4],
    klatschmohn: [0.8, 0, 0.4],
    kamille: [0.2, 0.05, 0.8],
    herbstzeitlose: [0.4, 0.05, 0.2],
    weidenroeschen: [1, 0.4, 0.2],
    springkraut: [1, 0.1, 0.1],
    maedesuess: [0.4, 0, 0.9],
    fingerhut: [0.9, 0, 0],
    spitzwegerich: [0.15, 0, 0.4],
    breitwegerich: [0, 0, 0.1],
    brennnessel: [0, 0, 0],
    farn: [0, 0, 0],
    // shrubs
    sommerflieder: [0.6, 1, 0.3],
    brombeere: [1, 0.6, 0.5],
    himbeere: [1, 0.2, 0.3],
    schlehe: [1, 0.4, 0.6],
    weissdorn: [0.9, 0.2, 0.8],
    hundsrose: [0.7, 0.05, 0.6],
    liguster: [0.8, 0.8, 0.5],
    salweide: [1, 0.7, 0.5],
    kornelkirsche: [1, 0.2, 0.4],
    hasel: [0.4, 0, 0],
    holunder: [0.15, 0, 0.6],
    flieder: [0.3, 0.6, 0.1],
    forsythie: [0.02, 0, 0],
    hortensie: [0.02, 0, 0.02],
    linde: [1, 0.1, 0.4],
    winterlinde: [1, 0.1, 0.4],
  };
  // fruit trees in blossom and other plants an insect works although nobody listed them: by the first part of the planner's id
  const OBST =
    /^(apfel|birne|zwetsche|pflaume|kirsche|suesskirsche|sauerkirsche|mirabelle|reneklode|quitte|pfirsich|nektarine|aprikose|mispel|felsenbirne|vogelkirsche|wildapfel|johannisbeere|stachelbeere|jostabeere|aronia|kulturheidelbeere|eberesche|elsbeere|speierling|faulbaum)/;
  // (t_… stands in or at the pond, w_… in the meadow, …_weiss is the white one of its kind: gbau/gb_staude_bau.js)
  const bekannt = art => {
    const n = String(art);
    return LOCKT[n] || LOCKT[n.replace(/^[tw]_/, '').replace(/_weiss$/, '')] || LOCKT[n.split('-')[0]] || null;
  };
  function lockt(art, id) {
    // the holes of an insect hotel, the front of a hive: only for those who live there
    if (art === 'nest') return id === 'mauerbiene' ? 1 : 0;
    if (art === 'stock') return id === 'biene' ? 1 : 0;
    // the bird bath: bees carry water home
    if (art === 'traenke') return id === 'biene' ? 0.7 : 0;
    // the laid table: only for the wasp, and she comes for nothing else
    if (art === 'tisch' || id === 'wespe') return art === 'tisch' && id === 'wespe' ? 1 : 0;
    if (id === 'mauerbiene') return OBST.test(art) ? 0.6 : 0.12 * lockt(art, 'biene');
    const i = istFalter(id) ? 1 : id === 'schwebfliege' ? 2 : 0,
      L = bekannt(art);
    if (L) return L[i];
    if (OBST.test(art)) return [1, 0.25, 0.6][i];
    return [0.3, 0.15, 0.3][i];
  }

  // ---------------- small arithmetic ----------------
  // a drifting noise: tau the time it remembers (s), sig how strong; it may drift for minutes and never repeats
  const gauss = R => {
    const u = Math.max(1e-6, R()),
      v = R();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };
  function drift(n, dt, tau, sig, R) {
    const k = Math.min(1, dt / tau),
      s = sig * Math.sqrt(2 * k);
    for (let i = 0; i < 3; i++) n[i] += -n[i] * k + s * gauss(R);
  }
  const norm = v => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    v[0] /= l;
    v[1] /= l;
    v[2] /= l;
    return v;
  };
  // the body turned towards (f, u): eased, and square to each other again
  function dreh(a, f, u, k) {
    k = clamp(k, 0, 1);
    for (let i = 0; i < 3; i++) {
      a.f[i] += (f[i] - a.f[i]) * k;
      a.u[i] += (u[i] - a.u[i]) * k;
    }
    // (turning right about: the middle would be nothing)
    if (Math.hypot(a.f[0], a.f[1], a.f[2]) < 0.05) a.f[0] += 0.3;
    norm(a.f);
    const d = a.f[0] * a.u[0] + a.f[1] * a.u[1] + a.f[2] * a.u[2];
    for (let i = 0; i < 3; i++) a.u[i] -= a.f[i] * d;
    if (Math.hypot(a.u[0], a.u[1], a.u[2]) < 0.05) {
      a.u[0] = -a.f[0] * a.f[2];
      a.u[1] = -a.f[1] * a.f[2];
      a.u[2] = 1.001 - a.f[2] * a.f[2];
    }
    norm(a.u);
  }
  const _f = [0, 0, 0],
    _u = [0, 0, 0];
  // in the air: heading hd (radians from north, clockwise), pitch (nose up), roll (right wing down)
  function lage(a, hd, pitch, roll, k) {
    const ch = Math.cos(hd),
      sh = Math.sin(hd),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cr = Math.cos(roll),
      sr = Math.sin(roll);
    _f[0] = sh * cp;
    _f[1] = ch * cp;
    _f[2] = sp;
    // up without roll: (−sh·sp, −ch·sp, cp); right: (ch, −sh, 0)
    _u[0] = -sh * sp * cr + ch * sr;
    _u[1] = -ch * sp * cr - sh * sr;
    _u[2] = cp * cr;
    dreh(a, _f, _u, k);
  }
  // sitting on a face with normal n, looking towards d (made to lie in the face)
  function sitzt(a, n, d, k) {
    const q = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    _f[0] = d[0] - n[0] * q;
    _f[1] = d[1] - n[1] * q;
    _f[2] = d[2] - n[2] * q;
    if (Math.hypot(_f[0], _f[1], _f[2]) < 1e-3) _f[0] = 1;
    norm(_f);
    dreh(a, _f, n, k);
  }
  // steer towards a wished velocity: k how quickly, amax the acceleration it can give (m/s²)
  function steuer(a, vx, vy, vz, k, amax, dt) {
    let ax = (vx - a.vx) * k,
      ay = (vy - a.vy) * k,
      az = (vz - a.vz) * k;
    const l = Math.hypot(ax, ay, az);
    if (l > amax) {
      ax *= amax / l;
      ay *= amax / l;
      az *= amax / l;
    }
    // (a long frame never overshoots the wish)
    const kk = Math.min(1, 1 / Math.max(1e-6, k * dt));
    a.vx += ax * dt * kk;
    a.vy += ay * dt * kk;
    a.vz += az * dt * kk;
    a.ax = ax;
    a.ay = ay;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.z += a.vz * dt;
  }
  const winkel = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  function neu(id, x, y, z, R) {
    const hd = R() * TAU;
    return {
      id,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      ax: 0,
      ay: 0,
      f: [Math.sin(hd), Math.cos(hd), 0],
      u: [0, 0, 1],
      hd,
      st: 'frei',
      t: 0,
      n: [0, 0, 0],
      site: null,
      sx: 0,
      sy: 0,
      sz: 0,
      blueten: 0,
      satt: 7 + Math.floor(R() * 16),
      gr: 0.92 + R() * 0.16,
      muster: R(),
      ph: R() * TAU,
      fl: 0,
      auf: 0,
      blur: 0,
      laut: 0,
      ton: 1,
      weg: false,
      alter: 0,
    };
  }
  function frei(a) {
    a.tanz = null;
    if (a.site) {
      a.site.frei = Math.max(0, (a.site.frei || 0) - 1);
      a.site = null;
    }
  }
  function nimm(a, s, R) {
    frei(a);
    a.site = s;
    s.frei = (s.frei || 0) + 1;
    // the very spot on it (a head of flowers has room for more than one)
    const r = s.r || 0.004,
      w = R() * TAU,
      q = Math.sqrt(R()) * r;
    if (s.e) {
      // a flat picture of a flower: along it only
      const k = Math.cos(w) * q;
      a.sx = s.x + s.e[0] * k;
      a.sy = s.y + s.e[1] * k;
      a.sz = s.z + s.e[2] * k;
      return;
    }
    // two directions in the face
    const n = s.n || [0, 0, 1],
      e1 = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : norm([-n[1], n[0], 0]),
      e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    a.sx = s.x + (e1[0] * Math.cos(w) + e2[0] * Math.sin(w)) * q;
    a.sy = s.y + (e1[1] * Math.cos(w) + e2[1] * Math.sin(w)) * q;
    a.sz = s.z + (e1[2] * Math.cos(w) + e2[2] * Math.sin(w)) * q;
  }

  // ---------------- houses ----------------
  // a house is a box { x, y: its middle, c, s: cosine and sine of its long side's direction (counter-clockwise from east), hx, hy: half its size,
  // z0, z1: from where to where (the ridge) }. Who flies into one is set back outside the wall, goes on along it and climbs – so it comes round the
  // corner or over the roof, never through
  function wand(a, H) {
    let an = false;
    for (const b of H) {
      if (a.z > b.z1 || a.z < b.z0) continue;
      const dx = a.x - b.x,
        dy = a.y - b.y,
        lx = dx * b.c + dy * b.s,
        ly = -dx * b.s + dy * b.c,
        ex = b.hx + 0.04 - Math.abs(lx),
        ey = b.hy + 0.04 - Math.abs(ly);
      if (ex <= 0 || ey <= 0) continue;
      an = true;
      // out through the nearest wall
      let nx, ny, t;
      if (ex < ey) {
        const g = lx < 0 ? -1 : 1;
        nx = b.c * g;
        ny = b.s * g;
        t = ex;
      } else {
        const g = ly < 0 ? -1 : 1;
        nx = -b.s * g;
        ny = b.c * g;
        t = ey;
      }
      a.x += nx * t;
      a.y += ny * t;
      const vn = a.vx * nx + a.vy * ny;
      if (vn < 0) {
        a.vx -= 1.4 * vn * nx;
        a.vy -= 1.4 * vn * ny;
      }
      a.vz = Math.max(a.vz, 0.25);
    }
    return an;
  }
  // inside one of the houses?
  const drin = (x, y, z, H) =>
    H.some(b => {
      const dx = x - b.x,
        dy = y - b.y;
      return z < b.z1 && z > b.z0 && Math.abs(dx * b.c + dy * b.s) < b.hx && Math.abs(dy * b.c - dx * b.s) < b.hy;
    });
  // does a house stand in the straight way (at the height z)?
  function verstellt(ax, ay, bx, by, z, H) {
    for (const b of H) {
      if (z > b.z1 || z < b.z0) continue;
      const px = (ax - b.x) * b.c + (ay - b.y) * b.s,
        py = (ay - b.y) * b.c - (ax - b.x) * b.s,
        qx = (bx - b.x) * b.c + (by - b.y) * b.s,
        qy = (by - b.y) * b.c - (bx - b.x) * b.s;
      let t0 = 0,
        t1 = 1,
        zu = true;
      for (const [p, d, h] of [
        [px, qx - px, b.hx],
        [py, qy - py, b.hy],
      ]) {
        if (Math.abs(d) < 1e-9) {
          if (Math.abs(p) >= h) zu = false;
          continue;
        }
        const u = (-h - p) / d,
          v = (h - p) / d;
        t0 = Math.max(t0, Math.min(u, v));
        t1 = Math.min(t1, Math.max(u, v));
      }
      if (zu && t0 < t1) return true;
    }
    return false;
  }

  // ---------------- bees and bumblebees ----------------
  // zu: on the way to a blossom, casting from side to side the nearer it comes · pruef: it hangs before it and looks (now and then it does
  // not like it: somebody was here before) · land · sitz: it works the blossom, crawls, turns, pumps its abdomen · start: up and back, the
  // buzz rises · weg: full, home over the hedges
  function immen(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R,
      dick = a.id === 'hummel';
    let s = a.site;
    a.t -= dt;
    let laut = 1,
      ton = 1;
    if (a.st === 'frei') {
      const n = W.wahl(a, a.blueten === 0 || R() < 0.12);
      if (!n) a.st = 'weg';
      else {
        nimm(a, n, R);
        s = n;
        a.st = 'zu';
        a.t = 9;
        a.v = (dick ? 0.55 : 0.7) + R() * 0.5;
      }
    }
    if (a.st === 'zu' || a.st === 'pruef') {
      const n = s.n || [0, 0, 1],
        vor = (dick ? 0.055 : 0.04) + 0.012,
        // the place in front of the blossom: out from it and a little above
        zx = a.sx + n[0] * vor,
        zy = a.sy + n[1] * vor,
        zz = a.sz + Math.max(0.018, n[2] * vor),
        dx = zx - a.x,
        dy = zy - a.y,
        dh = Math.hypot(dx, dy),
        dz = zz + clamp(dh * 0.22, 0, 0.28) - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6;
      // far: straight and fast; near: slower and slower, casting
      const v = Math.min(dh > 2 ? A.v : a.v, 0.06 + d * 2.1);
      drift(a.n, dt, 0.16, 0.16 + 0.35 * Math.min(1, d), R);
      const wob = a.st === 'pruef' ? 0.16 : Math.min(1, 0.25 + d * 1.6);
      steuer(
        a,
        (dx / d) * v + a.n[0] * wob,
        (dy / d) * v + a.n[1] * wob,
        (dz / d) * v + a.n[2] * wob * 0.7,
        dick ? 7 : 9,
        dick ? 9 : 14,
        dt
      );
      const vh = Math.hypot(a.vx, a.vy);
      // it looks at the blossom when it is near, else where it flies
      const hd = dh > 0.5 && vh > 0.3 ? Math.atan2(a.vx, a.vy) : Math.atan2(a.sx - a.x, a.sy - a.y);
      const dreht = winkel(hd, a.hd);
      a.hd += dreht * Math.min(1, dt * 9);
      lage(a, a.hd, clamp(0.5 - vh * 0.16, 0.05, 0.55), clamp(dreht * 0.9, -0.7, 0.7), dt * 14);
      ton = 1 + clamp(Math.hypot(a.ax, a.ay) * 0.006, 0, 0.08) + (a.st === 'pruef' ? 0.03 : 0);
      if (a.st === 'zu' && d < 0.035) {
        a.st = 'pruef';
        a.t = 0.15 + R() * 0.55;
      } else if (a.st === 'pruef' && a.t <= 0) {
        if (R() < 0.17) {
          // somebody was here before: on to the next
          frei(a);
          a.st = 'frei';
          a.blueten++;
        } else {
          a.st = 'land';
          a.t = 0.9;
        }
      } else if (a.st === 'zu' && a.t <= 0) {
        frei(a);
        a.st = 'frei';
      }
    } else if (a.st === 'land') {
      const n = s.n || [0, 0, 1],
        h = A.lang * 0.24 * a.gr,
        dx = a.sx + n[0] * h - a.x,
        dy = a.sy + n[1] * h - a.y,
        dz = a.sz + n[2] * h - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6,
        v = Math.min(0.16, 0.02 + d * 6);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 16, 14, dt);
      if (!a.blick) a.blick = [Math.sin(a.hd), Math.cos(a.hd), n[2] > 0.7 ? 0 : 1.4];
      sitzt(a, n, a.blick, dt * 9);
      ton = 1.05;
      if (d < 0.004 || a.t <= 0) {
        a.st = 'sitz';
        a.x = a.sx + n[0] * h;
        a.y = a.sy + n[1] * h;
        a.z = a.sz + n[2] * h;
        a.vx = a.vy = a.vz = 0;
        a.t = (dick ? 1.2 : 1.6) + R() * R() * (dick ? 5 : 8);
        a.t2 = 0.3 + R();
        a.blueten++;
        // (where it crawls to on this head)
        a.kx = a.sx;
        a.ky = a.sy;
        a.kz = a.sz;
      }
    } else if (a.st === 'sitz') {
      const n = s.n || [0, 0, 1],
        h = A.lang * 0.24 * a.gr;
      a.t2 -= dt;
      if (a.t2 <= 0) {
        a.t2 = 0.35 + R() * 1.4;
        // a few steps to the next floret, a new direction
        const b = a.blick || (a.blick = [0, 1, 0]);
        const w = (R() - 0.5) * 2.2,
          c = Math.cos(w),
          si = Math.sin(w),
          k = [b[0], b[1], b[2]],
          // (turned about the face's normal)
          q = n[0] * k[0] + n[1] * k[1] + n[2] * k[2],
          kr = [n[1] * k[2] - n[2] * k[1], n[2] * k[0] - n[0] * k[2], n[0] * k[1] - n[1] * k[0]];
        for (let i = 0; i < 3; i++) b[i] = k[i] * c + kr[i] * si + n[i] * q * (1 - c);
        let g = Math.min(s.r || 0.004, 0.02) * (0.3 + R() * 0.7);
        const e = s.e || a.f;
        if (s.e && a.f[0] * e[0] + a.f[1] * e[1] + a.f[2] * e[2] < 0) g = -g;
        const nx = a.kx + e[0] * g,
          ny = a.ky + e[1] * g,
          nz = a.kz + e[2] * g;
        if (Math.hypot(nx - s.x, ny - s.y, nz - s.z) <= (s.r || 0.004) * 1.15) {
          a.kx = nx;
          a.ky = ny;
          a.kz = nz;
        }
      }
      const kk = Math.min(1, dt * 4);
      a.x += (a.kx + n[0] * h - a.x) * kk;
      a.y += (a.ky + n[1] * h - a.y) * kk;
      a.z += (a.kz + n[2] * h - a.z) * kk;
      sitzt(a, n, a.blick, dt * 5);
      laut = 0;
      // now and then a short buzz while it shifts (a bumblebee shakes the pollen loose)
      if (a.brumm > 0) {
        a.brumm -= dt;
        laut = 0.55;
        ton = dick ? 1.5 : 1.2;
      } else if (R() < dt * (dick ? 0.25 : 0.06)) a.brumm = 0.12 + R() * 0.3;
      if (a.t <= 0 || W.stoert(a, 0.32)) {
        a.st = 'start';
        a.t = 0.28 + R() * 0.25;
        a.blick = null;
        const w = R() * TAU;
        a.n[0] = Math.cos(w) * 0.2;
        a.n[1] = Math.sin(w) * 0.2;
        a.ab = n.slice();
      }
    } else if (a.st === 'start') {
      // off and up, backwards first
      const n = a.ab || [0, 0, 1];
      steuer(a, n[0] * 0.35 + a.n[0], n[1] * 0.35 + a.n[1], 0.38 + n[2] * 0.2, 9, 12, dt);
      lage(a, a.hd, 0.6, 0, dt * 9);
      ton = 1.14 - clamp(a.t, 0, 0.5) * 0.12;
      if (a.t <= 0) {
        frei(a);
        a.st = a.blueten >= a.satt ? 'weg' : 'frei';
        if (a.st === 'weg') a.t = 12;
      }
    } else if (a.st === 'weg') {
      // home: up over the hedge, straight and quick
      frei(a);
      const w = W.weg || [0, 1, 0],
        g = W.boden(a.x, a.y),
        v = A.v * 1.5;
      drift(a.n, dt, 0.5, 0.5, R);
      steuer(
        a,
        w[0] * v + a.n[0],
        w[1] * v + a.n[1],
        clamp((g + 4.5 - a.z) * 0.8, 0.2, 1.8) + a.n[2] * 0.4,
        2.6,
        6,
        dt
      );
      const hd = Math.atan2(a.vx, a.vy),
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 7);
      lage(a, a.hd, 0.12, clamp(dr, -0.8, 0.8), dt * 8);
      if (Math.hypot(a.x - W.beob[0], a.y - W.beob[1]) > 16) a.weg = true;
    }
    a.laut = laut;
    a.ton = ton * (1.02 - (a.gr - 1) * 0.8);
    // the wings: a blur in flight, folded over the back on the blossom
    a.blur += ((laut > 0.8 ? 1 : 0) - a.blur) * Math.min(1, dt * 16);
    a.fl = 0;
  }

  // ---------------- hoverflies ----------------
  // steht: still in the air as if hung on a thread · schiesst: gone, and standing again a metre away – often back where it was · sitz: on a
  // blossom, its flat abdomen dipping
  function schweb(a, dt, W) {
    const R = W.R,
      A = ARTEN[a.id];
    a.t -= dt;
    if (a.st === 'frei') {
      // its place in the sun: above a blossom, at the height of a hand or a head
      const s = W.wahl(a, a.blueten === 0);
      if (!s) {
        a.weg = true;
        return;
      }
      a.heim = [s.x + (R() - 0.5) * 0.8, s.y + (R() - 0.5) * 0.8, s.z + 0.25 + R() * R() * 1.1];
      a.zx = a.heim[0];
      a.zy = a.heim[1];
      a.zz = a.heim[2];
      a.st = 'schiesst';
      a.t = 2;
      a.runde = 4 + Math.floor(R() * 9);
      a.blick0 = Math.atan2(-(W.wind ? W.wind[0] : 0) + 0.01, -(W.wind ? W.wind[1] : 0) + 0.01) + (R() - 0.5) * 0.8;
    }
    let laut = 0.75,
      ton = 1;
    if (a.st === 'steht') {
      drift(a.n, dt, 0.25, 0.02, R);
      steuer(a, (a.zx - a.x) * 9 + a.n[0], (a.zy - a.y) * 9 + a.n[1], (a.zz - a.z) * 9 + a.n[2], 18, 26, dt);
      lage(a, a.hd, 0.08, 0, dt * 14);
      if (a.t <= 0 || W.stoert(a, 0.5)) {
        a.runde--;
        if (a.runde <= 0) {
          // down onto a blossom, or a new place
          const s = W.wahl(a, false);
          if (s && R() < 0.75) {
            nimm(a, s, R);
            a.st = 'land';
            a.t = 3;
          } else a.st = 'frei';
        } else {
          const back = R() < 0.35,
            w = R() * TAU,
            d = 0.18 + R() * R() * 1.5,
            g = W.boden(a.x, a.y);
          a.zx = back ? a.heim[0] : a.x + Math.cos(w) * d;
          a.zy = back ? a.heim[1] : a.y + Math.sin(w) * d;
          a.zz = clamp(back ? a.heim[2] : a.z + (R() - 0.5) * 0.7 * d, g + 0.2, g + 2.2);
          a.hd = R() < 0.6 ? a.blick0 + (R() - 0.5) * 0.5 : Math.atan2(a.zx - a.x, a.zy - a.y);
          a.st = 'schiesst';
          a.t = 0.8;
        }
      }
    } else if (a.st === 'schiesst') {
      const dx = a.zx - a.x,
        dy = a.zy - a.y,
        dz = a.zz - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6,
        v = Math.min(A.v, d * 13 + 0.05);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 26, 70, dt);
      const q = (a.vx * Math.cos(a.hd) - a.vy * Math.sin(a.hd)) * 0.18;
      lage(a, a.hd, 0.05, clamp(q, -0.9, 0.9), dt * 22);
      ton = 1.12;
      laut = 1;
      if (d < 0.012 || a.t <= 0) {
        a.st = 'steht';
        a.t = 0.5 + R() * R() * 4.5;
      }
    } else if (a.st === 'land') {
      const n = a.site.n || [0, 0, 1],
        h = A.lang * 0.2,
        dx = a.sx + n[0] * h - a.x,
        dy = a.sy + n[1] * h - a.y,
        dz = a.sz + n[2] * h - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6,
        v = Math.min(1.1, 0.03 + d * 3.2);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 14, 20, dt);
      if (d > 0.12) lage(a, (a.hd += winkel(Math.atan2(dx, dy), a.hd) * Math.min(1, dt * 8)), 0.1, 0, dt * 12);
      else sitzt(a, n, [Math.sin(a.hd), Math.cos(a.hd), 0.2], dt * 10);
      if (d < 0.004 || a.t <= 0) {
        a.st = 'sitz';
        a.t = 1.5 + R() * 6;
        a.vx = a.vy = a.vz = 0;
        a.blueten++;
      }
    } else if (a.st === 'sitz') {
      const n = a.site.n || [0, 0, 1];
      sitzt(a, n, [Math.sin(a.hd), Math.cos(a.hd), 0.2], dt * 6);
      if (R() < dt * 0.9) a.hd += (R() - 0.5) * 1.6;
      laut = 0;
      if (a.t <= 0 || W.stoert(a, 0.45)) {
        frei(a);
        if (a.blueten > 5) {
          a.weg = R() < 0.5;
        }
        a.st = 'frei';
      }
    }
    a.laut = laut;
    a.ton = ton;
    a.blur += ((laut > 0 ? 1 : 0) - a.blur) * Math.min(1, dt * 20);
    a.fl = 0.35; // (at rest its wings lie half spread)
  }

  // ---------------- butterflies ----------------
  // flug: every wing beat throws it another way – up, down, aside –, now and then a glide with open wings · sitz: it drinks; the wings
  // stand closed over its back or lie open in the sun, opening and closing slowly
  // two of a kind meet on the wing: they make for each other, whirl round one another and climb, for a few seconds; then each goes its way
  function wirbeln(a, b, R) {
    const q = {
      a,
      b,
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      z: (a.z + b.z) / 2,
      w: Math.atan2(a.y - b.y, a.x - b.x),
      r: Math.max(0.1, hyp(a.x - b.x, a.y - b.y) / 2),
      s: R() < 0.5 ? -1 : 1,
      n: [0, 0, 0],
      eng: 0.085 + R() * 0.05,
    };
    a.tanz = b.tanz = q;
    a.st = b.st = 'wirbel';
    a.t = b.t = 5 + R() * 5;
    a.gl = b.gl = 0;
  }
  function falter(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    if (a.st === 'flug' && W.paar) {
      a.pt = (a.pt === undefined ? R() * 3 : a.pt) - dt;
      if (a.pt <= 0) {
        a.pt = 0.8;
        const b = W.paar(a);
        if (b && b.st === 'flug') wirbeln(a, b, R);
      }
    }
    if (a.st === 'wirbel') {
      const q = a.tanz,
        b = q && (q.a === a ? q.b : q.a);
      if (!q || a.t <= 0 || b.weg || b.tanz !== q) {
        // apart: away from the middle, on to where each was going
        const w = q ? Math.atan2(a.x - q.x, a.y - q.y) : R() * TAU;
        a.tanz = null;
        a.st = a.site ? 'flug' : 'frei';
        a.t = 14;
        a.umweg = 1.2 + R() * 2.5;
        a.uw = w;
        a.imp = a.jz = a.js = a.jh = 0;
        a.pt = 25 + R() * 40;
      } else {
        if (q.a === a) {
          // (one of the two moves the middle)
          drift(q.n, dt, 0.8, 0.3, R);
          q.r += (q.eng * (1 + 0.4 * Math.sin(q.w * 0.7)) - q.r) * Math.min(1, dt * 1.5);
          q.w += q.s * dt * Math.min(9.5, 1.15 / q.r);
          const hoch = q.r < 0.4 ? 0.42 : 0.1;
          q.x += q.n[0] * dt;
          q.y += q.n[1] * dt;
          q.z += (q.z - W.boden(q.x, q.y) > 3.6 ? 0 : hoch + q.n[2]) * dt;
        }
        const w = q.w + (q.a === a ? 0 : Math.PI),
          v = q.s * q.r * Math.min(9.5, 1.15 / q.r),
          zu = (e, m) => clamp(e * 7, -m, m);
        steuer(
          a,
          zu(q.x + Math.cos(w) * q.r - a.x, 1.5) - Math.sin(w) * v,
          zu(q.y + Math.sin(w) * q.r - a.y, 1.5) + Math.cos(w) * v,
          zu(q.z + 0.035 * Math.sin(w * 1.7) - a.z, 1.1) + 0.3,
          16,
          30,
          dt
        );
        const hd = Math.atan2(a.vx, a.vy),
          dr = winkel(hd, a.hd);
        a.hd += dr * Math.min(1, dt * 14);
        lage(a, a.hd, clamp(0.35 + a.vz * 0.4, -0.3, 0.9), clamp(dr * 1.1 - q.s * 0.35, -0.9, 0.9), dt * 14);
        a.ph += dt * TAU * A.fs * 1.35;
        a.fl = 0.42 + 0.98 * Math.cos(a.ph);
        a.laut = 0;
        a.blur = 0;
        return;
      }
    }
    if (a.site && a.site.lebt) {
      // (a place that moves – a foot in the hammock: it goes along; gone: up and away)
      if (a.site.lebt(a.site)) {
        a.sx = a.site.x;
        a.sy = a.site.y;
        a.sz = a.site.z;
      } else {
        frei(a);
        a.st = 'frei';
      }
    }
    if (a.st === 'frei') {
      const s = W.wahl(a, R() < 0.45);
      if (!s || a.blueten > 6 + a.muster * 6) a.st = 'weg';
      else {
        nimm(a, s, R);
        a.st = 'flug';
        // (first a detour across the garden)
        a.umweg = R() < 0.55 ? 1.5 + R() * 5 : 0;
        a.uw = R() * TAU;
        a.hoch = A.tief ? 0.25 + R() * 0.3 : 0.5 + R() * R() * 1.3;
      }
      a.t = 14;
      a.imp = 0;
      a.jz = a.js = 0;
    }
    if (a.st === 'flug' || a.st === 'weg') {
      const zuW = a.st === 'flug';
      if (a.umweg > 0) a.umweg -= dt;
      let dx, dy, zz;
      const g = W.boden(a.x, a.y);
      if (zuW && a.umweg <= 0) {
        dx = a.sx - a.x;
        dy = a.sy - a.y;
        const dh = Math.hypot(dx, dy);
        zz = dh > 0.9 ? Math.max(g + a.hoch, a.sz + 0.2) : a.sz + 0.05 + dh * 0.35;
      } else {
        // a wide wavering curve
        a.uw += a.n[2] * dt * 1.6;
        dx = Math.sin(a.uw) * 4;
        dy = Math.cos(a.uw) * 4;
        if (!zuW && W.weg) {
          dx = W.weg[0] * 5 + a.n[0] * 4;
          dy = W.weg[1] * 5 + a.n[1] * 4;
        }
        zz = g + a.hoch + (zuW ? 0 : 2.2);
      }
      const d = Math.hypot(dx, dy) || 1e-6;
      // the wing beats: an uneven push each
      a.imp -= dt;
      if (a.imp <= 0) {
        const m = A.taumel * (zuW && a.umweg <= 0 ? clamp(d * 1.4, 0.25, 1) : 1);
        a.imp = 0.1 + R() * 0.24;
        a.jz = (R() * 1.5 - 0.62) * m;
        a.js = (R() * 2 - 1) * 0.95 * m;
        a.jh = (R() - 0.5) * 1.5 * m;
        a.schub = 0.65 + R() * 0.6;
        // (the peacock and the small tortoiseshell glide between)
        a.gl = A.gleitet && d > 0.6 && R() < A.gleitet * 0.5 ? 0.25 + R() * 0.45 : 0;
        if (a.gl) a.imp = a.gl;
      }
      const ab = Math.exp(-dt * 3.4);
      a.jz *= ab;
      a.js *= ab;
      a.jh *= ab;
      drift(a.n, dt, 0.7, 0.45, R);
      const hz = Math.atan2(dx, dy) + a.jh + a.n[0] * (d > 1 ? 0.7 : 0.25),
        v = Math.min(A.v * a.schub * (zuW ? 1 : 1.35), 0.22 + d * 1.5),
        sx = Math.cos(hz),
        sy = -Math.sin(hz);
      steuer(
        a,
        Math.sin(hz) * v + sx * a.js + (W.wind ? W.wind[0] * 0.12 : 0),
        Math.cos(hz) * v + sy * a.js + (W.wind ? W.wind[1] * 0.12 : 0),
        clamp((zz - a.z) * 1.9, -0.9, 0.9) + (a.gl > 0 ? -0.22 : a.jz),
        8,
        13,
        dt
      );
      if (a.z < g + 0.05) {
        a.z = g + 0.05;
        a.vz = Math.abs(a.vz);
      }
      const hd = Math.atan2(a.vx, a.vy),
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 11);
      lage(a, a.hd, clamp(0.25 + a.vz * 0.5, -0.5, 0.8), clamp(dr * 0.8, -0.7, 0.7), dt * 12);
      // the wings: up together over the back, down to below the body
      if (a.gl > 0) {
        a.gl -= dt;
        a.fl += (0.28 - a.fl) * Math.min(1, dt * 18);
      } else {
        a.ph += dt * TAU * A.fs * (0.85 + 0.3 * a.schub);
        a.fl = 0.42 + 0.98 * Math.cos(a.ph);
      }
      if (zuW && a.umweg <= 0 && Math.hypot(dx, dy, a.sz - a.z) < 0.05) {
        a.st = 'sitz';
        a.blueten++;
        a.t = 3 + R() * R() * 16;
        a.t2 = 0.4 + R() * 1.2;
        a.vx = a.vy = a.vz = 0;
        a.sonnt = !A.zu && R() < 0.6;
        a.auf = 0;
        // it drinks from the edge of the head; sunning it turns its back to the sun
        a.blick = a.sonnt && W.sonne ? [-W.sonne[0], -W.sonne[1], 0.12] : [Math.sin(a.hd), Math.cos(a.hd), 0.2];
      }
      if (zuW && a.t <= 0) {
        frei(a);
        a.st = 'frei';
      }
      if (!zuW && Math.hypot(a.x - W.beob[0], a.y - W.beob[1]) > 15) a.weg = true;
    } else if (a.st === 'sitz') {
      const n = a.site ? a.site.n || [0, 0, 1] : [0, 0, 1],
        // (on top of a head it stands upright on its legs; at the side of a spike it clings to it, the head up)
        steil = n[2] < 0.5,
        nn = _nn;
      nn[0] = n[0] * (steil ? 1 : 0.6);
      nn[1] = n[1] * (steil ? 1 : 0.6);
      nn[2] = steil ? n[2] + 0.15 : 0.7 + n[2] * 0.3;
      norm(nn);
      if (steil && !(a.blick[2] > 0.5)) a.blick = [a.blick[0] * 0.3, a.blick[1] * 0.3, 1];
      const h = A.lang * a.gr * 0.232,
        kk = Math.min(1, dt * 12);
      a.x += (a.sx + nn[0] * h - a.x) * kk;
      a.y += (a.sy + nn[1] * h - a.y) * kk;
      a.z += (a.sz + nn[2] * h - a.z) * kk;
      sitzt(a, nn, a.blick, dt * 5);
      a.t2 -= dt;
      if (a.t2 <= 0) {
        // the next time the wings move: closed, half open, wide open in the sun
        a.t2 = 0.7 + R() * 2.6;
        a.ziel = A.zu ? 0 : a.sonnt ? (R() < 0.72 ? 1 : 0.15) : R() < 0.35 ? 0.35 + R() * 0.4 : 0;
        if (R() < 0.3) {
          const w = (R() - 0.5) * 0.9,
            b = a.blick;
          a.blick = [b[0] * Math.cos(w) - b[1] * Math.sin(w), b[0] * Math.sin(w) + b[1] * Math.cos(w), b[2]];
        }
      }
      // (slow and eased: it opens over half a second)
      a.auf += ((a.ziel || 0) - a.auf) * Math.min(1, dt * 3.6);
      a.fl += (1.5 - a.auf * 1.32 - a.fl) * Math.min(1, dt * 14);
      if (a.t <= 0 || W.stoert(a, 0.9)) {
        frei(a);
        a.st = 'frei';
        a.vz = 0.7;
      }
    }
    a.laut = 0;
    a.blur = 0;
  }
  const _nn = [0, 0, 1];

  // ---------------- dragonflies ----------------
  // zieht: along its beat over the water, fast and level · steht: it hangs in the air for a moment · schaut: it comes and looks at one, face to
  // face, and is gone · each turn a dart
  function libelle(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    if (a.st === 'frei') {
      a.runden = (a.runden || 0) + 1;
      const s = a.runden > 10 + a.muster * 16 ? null : W.wasser(a, R() < 0.3);
      if (!s) a.st = 'weg';
      else {
        const nahe = hyp(a.x - W.beob[0], a.y - W.beob[1]) < 9;
        if (nahe && W.v < 0.4 && !a.gesehen && W.blick && R() < 0.3) {
          a.st = 'schaut';
          a.gesehen = true;
          a.t = 3.2 + R() * 1.6;
          a.seite0 = (R() - 0.5) * 0.7;
        } else {
          a.zx = s.x + (R() - 0.5) * 0.9;
          a.zy = s.y + (R() - 0.5) * 0.9;
          a.zz = s.z + 0.35 + R() * 1.1;
          a.st = 'zieht';
          a.t = 5;
        }
        a.tempo = A.v * (0.55 + 0.6 * R());
      }
    }
    if (a.st === 'schaut') {
      // a good metre before the eyes, a little below them
      const b = W.blick,
        d0 = 1.25;
      a.zx = W.beob[0] + b[0] * d0 + b[1] * a.seite0;
      a.zy = W.beob[1] + b[1] * d0 - b[0] * a.seite0;
      a.zz = W.beob[2] - 0.12 + b[2] * d0 * 0.7;
    }
    if (a.st === 'zieht' || a.st === 'schaut' || a.st === 'steht') {
      const dx = a.zx - a.x,
        dy = a.zy - a.y,
        dz = a.zz - a.z,
        d = hyp(dx, dy, dz) || 1e-6;
      drift(a.n, dt, a.st === 'steht' ? 0.3 : 0.5, a.st === 'steht' ? 0.05 : 0.35, R);
      const v = Math.min(a.tempo, d * (a.st === 'schaut' ? 3.4 : 4.5) + 0.02),
        q = Math.min(1, d);
      steuer(
        a,
        (dx / d) * v + a.n[0] * (0.25 + q),
        (dy / d) * v + a.n[1] * (0.25 + q),
        (dz / d) * v + a.n[2] * (0.2 + q * 0.5),
        d > 0.5 ? 6 : 10,
        26,
        dt
      );
      const vh = hyp(a.vx, a.vy),
        hd =
          a.st === 'schaut' && d < 0.9
            ? Math.atan2(W.beob[0] - a.x, W.beob[1] - a.y)
            : vh > 0.35
              ? Math.atan2(a.vx, a.vy)
              : a.hd,
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 12);
      lage(a, a.hd, clamp(-a.vz * 0.08, -0.3, 0.3), clamp(dr * 1.1, -1, 1), dt * 14);
      if (a.st === 'zieht' && (d < 0.12 || a.t <= 0)) {
        a.st = R() < 0.55 ? 'steht' : 'frei';
        a.t = 0.25 + R() * 1.3;
      } else if (a.st !== 'zieht' && a.t <= 0) {
        // gone: a dart to the side and on
        if (a.st === 'schaut') {
          a.vx += (R() - 0.5) * 5;
          a.vy += (R() - 0.5) * 5;
          a.vz += 1.2;
        }
        a.st = 'frei';
      }
    } else if (a.st === 'weg') heimwaerts(a, dt, W, A.v, 5);
    // four wings, 38 beats a second: never seen in the same place twice
    a.ph += dt * TAU * 38;
    a.fl = 0.08 + 0.5 * Math.cos(a.ph);
    a.laut = a.st === 'steht' || a.st === 'schaut' ? 0.8 : 0.6;
    a.ton = 1 + clamp(hyp(a.ax, a.ay) * 0.01, 0, 0.25);
    a.blur = 0;
  }
  // away over the hedge (all that have had enough)
  function heimwaerts(a, dt, W, v, hoch) {
    const w = W.weg || [0, 1, 0],
      g = W.boden(a.x, a.y);
    drift(a.n, dt, 0.6, 0.6, W.R);
    steuer(a, w[0] * v + a.n[0], w[1] * v + a.n[1], clamp((g + hoch - a.z) * 0.7, 0.1, 1.6) + a.n[2] * 0.3, 3, 9, dt);
    const hd = Math.atan2(a.vx, a.vy),
      dr = winkel(hd, a.hd);
    a.hd += dr * Math.min(1, dt * 7);
    lage(a, a.hd, 0.1, clamp(dr, -0.7, 0.7), dt * 8);
    if (hyp(a.x - W.beob[0], a.y - W.beob[1]) > 17) a.weg = true;
  }
  // damselflies: a stalk over the water is home – the demoiselle flutters out over the brook like a dark blue butterfly, round and back,
  // sits, claps its wings open once in a while; the azure one hangs about the reeds, slow as a drifting straw
  function jungfer(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R,
      azur = a.id === 'azur';
    a.t -= dt;
    if (a.st === 'frei') {
      const s = a.blueten > 9 + a.muster * 9 ? null : W.halm(a);
      if (!s) a.st = 'weg';
      else {
        nimm(a, s, R);
        a.st = 'flug';
        a.t = 12;
        a.runde = 1 + Math.floor(R() * 4);
        a.zx = NaN;
      }
    }
    if (a.st === 'flug') {
      const s = a.site;
      if (!(a.zx === a.zx) || hyp(a.zx - a.x, a.zy - a.y, a.zz - a.z) < 0.14) {
        if (a.runde-- > 0) {
          const w = R() * TAU,
            r = (azur ? 0.35 : 0.5) + R() * (azur ? 0.6 : 1.3);
          a.zx = s.x + Math.cos(w) * r;
          a.zy = s.y + Math.sin(w) * r;
          a.zz = (s.w === undefined ? s.z - 0.3 : s.w) + (azur ? 0.08 + R() * 0.35 : 0.15 + R() * 0.6);
          a.tempo = A.v * (0.5 + R() * 0.8);
        } else {
          a.zx = a.sx;
          a.zy = a.sy;
          a.zz = a.sz + 0.012;
          a.heimflug = true;
        }
      }
      const dx = a.zx - a.x,
        dy = a.zy - a.y,
        dz = a.zz - a.z,
        d = hyp(dx, dy, dz) || 1e-6,
        v = Math.min(a.tempo || A.v, 0.05 + d * 2.2);
      drift(a.n, dt, azur ? 0.6 : 0.22, azur ? 0.16 : 0.42 * Math.min(1, d + 0.2), R);
      steuer(a, (dx / d) * v + a.n[0], (dy / d) * v + a.n[1], (dz / d) * v + a.n[2] * 0.7, 7, 10, dt);
      const hd = hyp(a.vx, a.vy) > 0.15 ? Math.atan2(a.vx, a.vy) : a.hd,
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 9);
      lage(a, a.hd, azur ? 0.05 : 0.22, clamp(dr * 0.6, -0.5, 0.5), dt * 10);
      a.ph += dt * TAU * A.fs;
      a.fl = azur ? 0.1 + 0.45 * Math.cos(a.ph) : 0.35 + 0.85 * Math.cos(a.ph);
      a.auf = 1;
      if (a.heimflug && d < 0.02) {
        a.st = 'sitz';
        a.heimflug = false;
        a.vx = a.vy = a.vz = 0;
        a.t = 2.5 + R() * R() * 16;
        a.t2 = 1 + R() * 3;
        a.blueten++;
        a.blick = [Math.sin(a.hd), Math.cos(a.hd), azur ? 0.1 : 0.35];
      } else if (a.t <= 0) {
        frei(a);
        a.st = 'frei';
        a.heimflug = false;
      }
    } else if (a.st === 'sitz') {
      sitzt(a, [0, 0, 1], a.blick, dt * 6);
      const kk = Math.min(1, dt * 10);
      a.x += (a.sx - a.x) * kk;
      a.y += (a.sy - a.y) * kk;
      a.z += (a.sz + 0.008 - a.z) * kk;
      a.t2 -= dt;
      if (a.t2 <= 0) {
        // the wing clap: open at once, closed again slowly
        a.t2 = 2.2 + R() * 5;
        a.auf = 1;
      }
      a.auf -= a.auf * Math.min(1, dt * 2.6);
      a.fl = 0.2;
      if (a.t <= 0 || W.stoert(a, 1.1)) {
        // out again from the same stalk, mostly
        if (R() < 0.7) {
          a.st = 'flug';
          a.t = 12;
          a.runde = 1 + Math.floor(R() * 4);
          a.zx = NaN;
          a.vz = 0.4;
        } else {
          frei(a);
          a.st = 'frei';
        }
      }
    } else if (a.st === 'weg') {
      frei(a);
      heimwaerts(a, dt, W, A.v * 1.4, 2.5);
      a.ph += dt * TAU * A.fs;
      a.fl = 0.3 + 0.7 * Math.cos(a.ph);
      a.auf = 1;
    }
    a.laut = 0;
    a.blur = 0;
  }

  // ---------------- flies ----------------
  // straight for a moment, a kink, straight again; down onto what smells, a few quick steps, a pause, off again when somebody moves
  function fliegen(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    a.laut = 0;
    if (a.st === 'frei') {
      const s = a.blueten > 14 + a.muster * 20 ? null : W.dung(a);
      if (!s) a.st = 'weg';
      else {
        nimm(a, s, R);
        a.st = 'flug';
        a.t = 0.6 + R() * R() * 4.5;
        a.imp = 0;
      }
    }
    if (a.st === 'flug') {
      a.imp -= dt;
      const dx = a.sx - a.x,
        dy = a.sy - a.y,
        d = hyp(dx, dy) || 1e-6,
        zu = a.t <= 0;
      if (a.imp <= 0) {
        a.imp = 0.07 + R() * 0.26;
        const w = Math.atan2(dx, dy) + (R() - 0.5) * (zu ? 0.9 : clamp(3.4 - d * 1.6, 1, 3.4));
        a.kv = zu ? Math.min(A.v, 0.2 + d * 3) : A.v * (0.5 + R() * 0.7);
        a.kx = Math.sin(w);
        a.ky = Math.cos(w);
        a.kz = (R() - 0.5) * 0.9 + clamp((a.sz + 0.3 + R() * 0.5 - a.z) * 1.4, -0.7, 0.7);
        a.knick = 1.05;
      }
      if (zu && d < 0.16) {
        a.st = 'land';
        a.t = 1.2;
      }
      steuer(a, a.kx * a.kv, a.ky * a.kv, zu ? clamp((a.sz + 0.05 + d * 0.3 - a.z) * 4, -1, 1) : a.kz, 20, 46, dt);
      const g = W.boden(a.x, a.y) + 0.02;
      if (a.z < g) {
        a.z = g;
        a.vz = Math.abs(a.vz);
      }
      const hd = Math.atan2(a.vx, a.vy),
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 20);
      lage(a, a.hd, 0.15, clamp(dr, -0.9, 0.9), dt * 20);
      a.laut = 1;
      a.knick = 1 + (a.knick - 1) * Math.exp(-dt * 12);
      a.ton = a.knick;
    } else if (a.st === 'land') {
      const n = a.site.n || [0, 0, 1],
        h = A.lang * 0.2,
        dx = a.sx + n[0] * h - a.x,
        dy = a.sy + n[1] * h - a.y,
        dz = a.sz + n[2] * h - a.z,
        d = hyp(dx, dy, dz) || 1e-6,
        v = Math.min(0.8, 0.04 + d * 7);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 20, 40, dt);
      sitzt(a, n, [Math.sin(a.hd), Math.cos(a.hd), 0.1], dt * 12);
      a.laut = 0.8;
      if (d < 0.004 || a.t <= 0) {
        a.st = 'sitz';
        a.t = 1 + R() * R() * 11;
        a.t2 = 0.3 + R();
        a.lauf = 0;
        a.vx = a.vy = a.vz = 0;
        a.blueten++;
      }
    } else if (a.st === 'sitz') {
      const s = a.site,
        n = s.n || [0, 0, 1];
      a.t2 -= dt;
      if (a.t2 <= 0) {
        if (a.lauf > 0) {
          a.lauf = 0;
          a.t2 = 0.3 + R() * 1.8;
        } else {
          a.lauf = 0.05 + R() * 0.07;
          a.t2 = 0.12 + R() * 0.4;
          a.hd += (R() - 0.5) * 2.4;
        }
      }
      if (a.lauf > 0) {
        const nx = a.x + a.f[0] * a.lauf * dt,
          ny = a.y + a.f[1] * a.lauf * dt,
          nz = a.z + a.f[2] * a.lauf * dt;
        if (hyp(nx - s.x, ny - s.y, nz - s.z) < (s.r || 0.05) + 0.02) {
          a.x = nx;
          a.y = ny;
          a.z = nz;
        } else a.hd += Math.PI * 0.8;
      }
      sitzt(a, n, [Math.sin(a.hd), Math.cos(a.hd), 0.02], dt * 14);
      if (a.t <= 0 || W.stoert(a, 0.6)) {
        frei(a);
        a.st = 'frei';
        a.vz = 0.8;
      }
    } else if (a.st === 'weg') {
      frei(a);
      heimwaerts(a, dt, W, A.v * 1.3, 2.4);
      a.laut = 0.8;
      a.ton = 1;
    }
    a.blur += ((a.laut > 0 ? 1 : 0) - a.blur) * Math.min(1, dt * 24);
    a.fl = 0.35;
  }

  // ---------------- a gnat that sings ----------------
  // it smells the breath and comes, round and round the head, nearer, past the ear, off again; whoever walks leaves it behind
  function stechen(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    if (a.st === 'frei') {
      a.st = 'sucht';
      a.t = 9 + R() * 7;
      a.uw = R() * TAU;
      a.dreh = R() < 0.5 ? -1 : 1;
    }
    if (a.st === 'sucht') {
      drift(a.n, dt, 0.7, 0.55, R);
      a.uw += a.dreh * dt * (1.1 + a.n[0] * 1.2);
      if (R() < dt * 0.25) a.dreh = -a.dreh;
      // the ring round the head breathes: wide, close to the ear, wide
      const r = clamp(0.42 + a.n[1] * 0.45, 0.09, 1.1),
        zx = W.beob[0] + Math.cos(a.uw) * r,
        zy = W.beob[1] + Math.sin(a.uw) * r,
        zz = W.beob[2] - 0.02 + a.n[2] * 0.25,
        dx = zx - a.x,
        dy = zy - a.y,
        dz = zz - a.z,
        d = hyp(dx, dy, dz) || 1e-6,
        v = Math.min(A.v * (d > 1 ? 1.8 : 1), d * 3);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 5, 6, dt);
      if (a.t <= 0 || W.v > 0.8) {
        a.st = 'weg';
        a.t = 4;
      }
    } else if (a.st === 'weg') heimwaerts(a, dt, W, A.v * 1.6, 1.8);
    const hd = Math.atan2(a.vx, a.vy);
    a.hd += winkel(hd, a.hd) * Math.min(1, dt * 6);
    lage(a, a.hd, 0.3, 0, dt * 8);
    a.laut = 1;
    a.ton = 1 + a.n[0] * 0.05 + clamp(a.vz * 0.05, -0.04, 0.05);
    a.blur = 1;
    a.fl = 0;
    if (a.st === 'weg' && hyp(a.x - W.beob[0], a.y - W.beob[1]) > 5) a.weg = true;
  }

  // ---------------- moths at a lamp ----------------
  // they turn their back to the light, so they fly round and round it; they bump, drop, flutter up again; now and then one sits down beside it
  function nachtfalter(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    if (a.st === 'frei') {
      const L = W.lampe(a);
      if (!L) a.st = 'weg';
      else {
        a.site = null;
        a.L = L;
        a.st = 'kreist';
        a.t = 5 + R() * 14;
        a.dreh = R() < 0.5 ? -1 : 1;
        a.ring = 0.22 + R() * 0.42;
        a.imp = 0;
      }
    }
    if (a.st === 'kreist') {
      const L = a.L;
      let dx = L.x - a.x,
        dy = L.y - a.y,
        dz = L.z - a.z;
      const d = hyp(dx, dy, dz) || 1e-6;
      dx /= d;
      dy /= d;
      dz /= d;
      a.imp -= dt;
      if (a.imp <= 0) {
        a.imp = 0.12 + R() * 0.35;
        a.jz = (R() - 0.45) * 1.5;
        a.js = (R() - 0.5) * 1.3;
        if (R() < 0.12) a.dreh = -a.dreh;
        if (R() < 0.3) a.ring = 0.17 + R() * 0.52;
      }
      const ab = Math.exp(-dt * 4);
      a.jz *= ab;
      a.js *= ab;
      const ring = a.ring + (L.feuer ? 0.55 : 0),
        v = d > 1.2 + ring ? A.v * 1.2 : A.v * (0.7 + 0.3 * R()),
        ra = clamp((d - ring) * 3.2, -1, 1);
      steuer(
        a,
        (dx * ra + dy * a.dreh * (1 - Math.abs(ra) * 0.6)) * v + dy * a.js,
        (dy * ra - dx * a.dreh * (1 - Math.abs(ra) * 0.6)) * v - dx * a.js,
        dz * ra * v + a.jz,
        7,
        16,
        dt
      );
      // (rather beside and below the lamp than above it: there is a roof, often – but a candle stands on a table: beside and above it)
      if (L.tief ? a.z < L.z - 0.05 && a.vz < 0 && d < 1.1 : a.z > L.z + 0.26 && a.vz > 0) a.vz *= -0.4;
      if (d < 0.07) {
        // it hits the glass and drops
        a.vx = -dx * 0.6;
        a.vy = -dy * 0.6;
        a.vz = L.tief ? 0.7 : -0.9;
        a.stoss = (a.stoss || 0) + 1;
      }
      const g = W.boden(a.x, a.y) + 0.05;
      if (a.z < g) {
        a.z = g;
        a.vz = 0.6;
      }
      if (a.t <= 0) {
        const r = R() < 0.45 && W.rast ? W.rast(a, L) : null;
        if (r) {
          a.rast = r;
          a.st = 'zurRast';
          a.t = 4;
        } else a.st = R() < 0.8 ? 'frei' : 'weg';
      }
    } else if (a.st === 'zurRast') {
      // to the wall beside the lamp, or down onto the ground
      const r = a.rast,
        h = A.lang * 0.2,
        dx = r.x + r.n[0] * h - a.x,
        dy = r.y + r.n[1] * h - a.y,
        dz = r.z + r.n[2] * h - a.z,
        d = hyp(dx, dy, dz) || 1e-6,
        v = Math.min(A.v, 0.06 + d * 2.4);
      drift(a.n, dt, 0.2, 0.5 * Math.min(1, d), R);
      steuer(a, (dx / d) * v + a.n[0], (dy / d) * v + a.n[1], (dz / d) * v + a.n[2], 9, 16, dt);
      if (d < 0.012) {
        a.st = 'ruht';
        a.t = 6 + R() * 22;
        a.blick = [(R() - 0.5) * 0.9, (R() - 0.5) * 0.9, r.n[2] > 0.7 ? 0 : 1];
      } else if (a.t <= 0) a.st = 'frei';
    } else if (a.st === 'ruht') {
      // beside the lamp, the wings laid back
      const r = a.rast,
        h = A.lang * 0.2;
      a.vx = a.vy = a.vz = 0;
      a.x = r.x + r.n[0] * h;
      a.y = r.y + r.n[1] * h;
      a.z = r.z + r.n[2] * h;
      sitzt(a, r.n, a.blick, dt * 9);
      if (a.t <= 0 || W.stoert(a, 0.5)) {
        a.st = 'frei';
        a.hd = Math.atan2(a.f[0], a.f[1]);
        a.vz = 0.5;
      }
    } else if (a.st === 'weg') heimwaerts(a, dt, W, A.v, 4);
    if (a.st !== 'ruht') {
      const hd = Math.atan2(a.vx, a.vy),
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 11);
      lage(a, a.hd, clamp(a.vz * 0.4, -0.4, 0.7), clamp(dr * 0.8, -0.8, 0.8), dt * 13);
      a.ph += dt * TAU * A.fs;
      a.fl = 0.3 + 0.95 * Math.cos(a.ph);
    } else a.fl += (0.06 - a.fl) * Math.min(1, dt * 12);
    a.laut = 0;
    a.blur = 0;
  }

  // ---------------- glow-worms ----------------
  // the males drift through the dark at the height of a knee or a chest and glow steadily, go out for a while, glow again somewhere
  // else; the females sit in the grass and shine
  function leuchten(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R,
      weib = a.muster < 0.28;
    a.t -= dt;
    if (a.st === 'frei') {
      a.hx = a.x;
      a.hy = a.y;
      a.st = weib ? 'sitzt' : 'schwebt';
      a.hoch = weib ? 0.02 + R() * 0.07 : 0.35 + R() * 1.2;
      a.an = R() < 0.7;
      a.t = 2 + R() * 9;
      a.glut = a.an ? 0.6 : 0;
      a.gleich = 0.65 + R() * 0.5;
    }
    if (a.t <= 0) {
      a.an = !a.an;
      a.t = a.an ? 4 + R() * 10 : (weib ? 0.8 : 1.6) + R() * 4;
    }
    // it comes up and dies down over half a second
    a.glut += ((a.an ? a.gleich : 0) - a.glut) * Math.min(1, dt * (a.an ? 3.2 : 2.2));
    const g = W.boden(a.x, a.y);
    if (weib) {
      a.z = g + a.hoch;
      a.vx = a.vy = a.vz = 0;
    } else {
      drift(a.n, dt, 2.2, A.v, R);
      steuer(
        a,
        a.n[0] + clamp((a.hx - a.x) * 0.05, -0.2, 0.2) + (W.wind ? W.wind[0] * 0.2 : 0),
        a.n[1] + clamp((a.hy - a.y) * 0.05, -0.2, 0.2) + (W.wind ? W.wind[1] * 0.2 : 0),
        clamp((g + a.hoch - a.z) * 0.6, -0.25, 0.25) + a.n[2] * 0.3,
        2.4,
        1.6,
        dt
      );
      if (a.z < g + 0.12) a.z = g + 0.12;
      a.hd += winkel(Math.atan2(a.vx, a.vy), a.hd) * Math.min(1, dt * 3);
      lage(a, a.hd, 0.5, 0, dt * 4);
    }
    a.laut = 0;
    a.blur = weib ? 0 : 1;
    a.fl = 0;
  }

  // ---------------- a ladybird on its stalk ----------------
  function siebenpunkt(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    a.laut = 0;
    if (a.st === 'frei') {
      const s = a.blueten > 3 ? null : W.wahl(a, a.blueten === 0);
      if (!s) {
        a.weg = true;
        return;
      }
      nimm(a, s, R);
      a.blueten++;
      if (a.blueten === 1) {
        // found on the way up
        a.st = 'steigt';
        a.zz = a.sz;
        a.x = a.sx;
        a.y = a.sy;
        a.z = a.sz - 0.05 - R() * 0.12;
      } else {
        a.st = 'flug';
        a.t = 4;
      }
      const n = s.n && Math.abs(s.n[2]) < 0.6 ? s.n : [Math.cos(a.ph), Math.sin(a.ph), 0];
      a.nn = norm([n[0], n[1], 0.05]);
    }
    if (a.st === 'steigt') {
      // a centimetre a second, with pauses
      a.t2 = (a.t2 === undefined ? 0 : a.t2) - dt;
      if (a.t2 <= 0) {
        a.geht = R() < 0.75;
        a.t2 = 0.4 + R() * 2;
        a.bl = (R() - 0.5) * 0.7;
      }
      if (a.geht) a.z += 0.011 * dt;
      const h = A.lang * 0.24;
      a.x = a.sx + a.nn[0] * h;
      a.y = a.sy + a.nn[1] * h;
      sitzt(a, a.nn, [-a.nn[1] * (a.bl || 0), a.nn[0] * (a.bl || 0), 1], dt * 5);
      if (a.z >= a.zz) {
        a.st = 'oben';
        a.t = 1.2 + R() * 2.4;
      }
    } else if (a.st === 'oben') {
      // the tip: it opens its wing cases and is off
      a.fl += ((a.t < 0.5 ? 0.9 : 0) - a.fl) * Math.min(1, dt * 10);
      if (a.t <= 0) {
        frei(a);
        a.st = 'frei';
      }
    } else if (a.st === 'flug') {
      const dx = a.sx - a.x,
        dy = a.sy - a.y,
        dz = a.sz + 0.03 - a.z,
        d = hyp(dx, dy, dz) || 1e-6,
        v = Math.min(A.v, 0.05 + d * 2);
      drift(a.n, dt, 0.3, 0.35 * Math.min(1, d), R);
      steuer(a, (dx / d) * v + a.n[0], (dy / d) * v + a.n[1], (dz / d) * v + a.n[2] + 0.1, 6, 8, dt);
      a.hd += winkel(Math.atan2(a.vx, a.vy), a.hd) * Math.min(1, dt * 7);
      lage(a, a.hd, 0.5, 0, dt * 8);
      a.laut = 0.35;
      if (d < 0.02 || a.t <= 0) {
        a.st = 'steigt';
        a.vx = a.vy = a.vz = 0;
        a.zz = a.sz + 0.02;
      }
    }
    a.blur += ((a.st === 'flug' ? 1 : 0) - a.blur) * Math.min(1, dt * 18);
  }

  // ---------------- a grasshopper ----------------
  // it sits on a stalk or in the grass, turns a little, rubs its legs now and then; whoever comes near makes it leap – a flat bow of half a metre
  // to a metre, away from one, the legs stretched – and it sits again
  function huepfer(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    a.laut = 0;
    a.blur = 0;
    if (a.st === 'frei') {
      a.st = 'sitz';
      a.t = 5 + R() * 25;
      a.hoch = a.hoch === undefined ? 0.05 + R() * 0.16 : a.hoch;
      a.z = W.boden(a.x, a.y) + a.hoch;
      a.vx = a.vy = a.vz = 0;
      a.auf = 0;
    }
    if (a.st === 'sitz') {
      lage(a, a.hd, 0.18, 0, dt * 9);
      if (R() < dt * 0.12) a.hd += (R() - 0.5) * 1.4;
      const nah = W.stoert(a, 0.75 + a.muster * 0.45);
      if (nah || a.t <= 0) {
        // away from whoever comes, else just on
        const w = nah ? Math.atan2(a.x - W.beob[0], a.y - W.beob[1]) + (R() - 0.5) * 1.5 : R() * TAU,
          v = nah ? 1.5 + R() * 0.8 : 0.8 + R() * 0.7;
        a.hd = w;
        a.vx = Math.sin(w) * v;
        a.vy = Math.cos(w) * v;
        a.vz = nah ? 1.7 + R() * 0.9 : 1.1 + R() * 0.6;
        a.st = 'sprung';
        a.auf = 1;
        a.spruenge = (a.spruenge || 0) + 1;
      }
    } else if (a.st === 'sprung') {
      a.vz -= 9.81 * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      lage(a, a.hd, clamp(a.vz * 0.25, -0.7, 0.8), 0, dt * 30);
      const g = W.boden(a.x, a.y) + a.hoch;
      if (a.z <= g && a.vz < 0) {
        a.z = g;
        a.hoch = 0.04 + R() * 0.17;
        a.st = 'frei';
      }
    }
    a.fl = 0;
    a.v0 = A.v;
  }

  // ---------------- a dancing column of midges ----------------
  // up quickly, down slowly, never two alike; the column sways, thins and thickens; whoever walks through it scatters it, and it closes again
  function schwarm(n, R) {
    const S = {
      n,
      x: new Float32Array(n),
      y: new Float32Array(n),
      z: new Float32Array(n),
      v: new Float32Array(n * 3),
      d: new Float32Array(n),
      o: new Float32Array(n),
      u: new Float32Array(n),
      r: 0.34,
      h: 1.3,
      sx: 0,
      sy: 0,
      nn: [0, 0, 0],
    };
    for (let i = 0; i < n; i++) {
      S.x[i] = gauss(R) * 0.22;
      S.y[i] = gauss(R) * 0.22;
      S.z[i] = R() * S.h;
      S.d[i] = R() < 0.35 ? 1 : -1;
      S.o[i] = 0.35 + R() * 0.65;
      S.u[i] = R() * 0.45;
    }
    return S;
  }
  function schwarmSchritt(S, dt, R, stoer) {
    drift(S.nn, dt, 3, 0.22, R);
    S.sx = S.nn[0];
    S.sy = S.nn[1];
    const h = S.h * (1 + S.nn[2] * 0.5),
      q = Math.sqrt(dt) * 1.5;
    for (let i = 0; i < S.n; i++) {
      // to and fro between a floor and a roof of its own
      if (S.d[i] > 0 && S.z[i] > S.o[i] * h) {
        S.d[i] = -1;
        S.u[i] = R() * 0.5 * h;
      } else if (S.d[i] < 0 && S.z[i] < S.u[i]) {
        S.d[i] = 1;
        S.o[i] = 0.35 + R() * 0.7;
      } else if (R() < dt * 1.1) S.d[i] = -S.d[i];
      const j = i * 3,
        vz = S.d[i] > 0 ? 0.95 : -0.42;
      let ax = -S.x[i] * 3.4,
        ay = -S.y[i] * 3.4;
      if (stoer) {
        // somebody stands in it: away from him
        const dx = S.x[i] - stoer[0],
          dy = S.y[i] - stoer[1],
          d = hyp(dx, dy) || 0.01;
        if (d < 0.7) {
          ax += (dx / d) * 9 * (0.7 - d);
          ay += (dy / d) * 9 * (0.7 - d);
        }
      }
      S.v[j] += (ax - S.v[j] * 2.6) * dt + gauss(R) * q;
      S.v[j + 1] += (ay - S.v[j + 1] * 2.6) * dt + gauss(R) * q;
      S.v[j + 2] += (vz - S.v[j + 2]) * Math.min(1, dt * 7);
      S.x[i] += S.v[j] * dt;
      S.y[i] += S.v[j + 1] * dt;
      S.z[i] += S.v[j + 2] * dt;
    }
    return S;
  }

  // ---------------- an ants' road ----------------
  // P: [[x, y], …] from the nest to what they fetch; each keeps a little to its side, stops when it meets one, some carry something pale
  function strasse(P, n, R) {
    const L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const A2 = [];
    for (let i = 0; i < n; i++)
      A2.push({
        s: R() * L[L.length - 1],
        d: R() < 0.5 ? 1 : -1,
        v: 0.022 + R() * 0.016,
        o: (R() - 0.5) * 0.016,
        w: 0,
        t: 0,
        last: R() < 0.3,
      });
    return { P, L, A: A2, lang: L[L.length - 1] };
  }
  function strasseSchritt(S, dt, R) {
    for (const a of S.A) {
      a.t -= dt;
      if (a.t > 0) continue;
      if (R() < dt * 0.35) {
        // it meets another: a moment's touch of the feelers
        a.t = 0.15 + R() * 0.5;
        continue;
      }
      a.w += -a.w * dt * 1.5 + (R() - 0.5) * 0.03 * Math.sqrt(dt * 20);
      a.o = clamp(a.o + a.w * dt * 0.4, -0.014, 0.014);
      a.s += a.d * a.v * dt * (0.8 + R() * 0.4);
      if (a.s > S.lang) {
        a.s = S.lang;
        a.d = -1;
        a.last = R() < 0.6;
        a.t = R() * 2;
      } else if (a.s < 0) {
        a.s = 0;
        a.d = 1;
        a.last = false;
        a.t = R() * 2;
      }
    }
    return S;
  }
  // where an ant is: [x, y, heading]
  function strasseOrt(S, a) {
    let i = 1;
    while (i < S.L.length - 1 && a.s > S.L[i]) i++;
    const k = clamp((a.s - S.L[i - 1]) / (S.L[i] - S.L[i - 1] || 1e-6), 0, 1),
      p = S.P[i - 1],
      q = S.P[i],
      l = hyp(q[0] - p[0], q[1] - p[1]) || 1,
      nx = -(q[1] - p[1]) / l,
      ny = (q[0] - p[0]) / l,
      o = a.o + a.d * 0.004;
    return [
      p[0] + (q[0] - p[0]) * k + nx * o,
      p[1] + (q[1] - p[1]) * k + ny * o,
      Math.atan2((q[0] - p[0]) * a.d, (q[1] - p[1]) * a.d),
    ];
  }

  const FLUG = {
    biene: immen,
    hummel: immen,
    mauerbiene: immen,
    wespe: immen,
    schwebfliege: schweb,
    mosaik: libelle,
    pracht: jungfer,
    azur: jungfer,
    fliege: fliegen,
    stechmuecke: stechen,
    motte: nachtfalter,
    leucht: leuchten,
    marienkaefer: siebenpunkt,
    heuschrecke: huepfer,
  };
  // it touches something: no wings, the legs carry it
  // a place on the outside of a crown, where one can still see who flies there: t { x, y, h, r } a tree (over 2.5 m high) or a shrub, i its number →
  // [x, y, z over the ground, the way out]
  function krone(t, i) {
    const h01 = (a, b, c = 0) => {
        const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
        return s - Math.floor(s);
      },
      a = h01(i, t.x) * TAU,
      v = h01(i, t.y, 1),
      z = t.h > 2.5 ? Math.min(t.h * 0.75, 1.5 + v * 2.6) : t.h * (0.35 + 0.55 * v),
      q =
        t.r *
        (0.7 + 0.24 * h01(i, t.x, 2)) *
        Math.sqrt(Math.max(0.15, 1 - Math.pow(Math.abs(z / t.h - 0.55) * 1.5, 2)));
    return [t.x + Math.cos(a) * q, t.y + Math.sin(a) * q, z, [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.5]];
  }

  // the upright panes in a net of quads, two triangles each: P (three's attribute), X its index or null, m the 16 numbers of the mesh's matrix →
  // [{ x, y, z (the middle, garden axes), n (outwards, by the way the triangles run), b, h (width, height) }]; what lies flat (light on the ground) is none
  function scheiben(P, X, m) {
    const L = [],
      N = X ? X.count : P.count,
      p = [0, 0, 0].map(() => [0, 0, 0]);
    for (let i = 0; i + 5 < N; i += 6) {
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (let k = 0; k < 6; k++) {
        const j = X ? X.getX(i + k) : i + k,
          a = P.getX(j),
          b = P.getY(j),
          c = P.getZ(j),
          q = [
            m[0] * a + m[4] * b + m[8] * c + m[12],
            -(m[2] * a + m[6] * b + m[10] * c + m[14]),
            m[1] * a + m[5] * b + m[9] * c + m[13],
          ];
        if (k < 3) p[k] = q;
        for (let e = 0; e < 3; e++) {
          lo[e] = Math.min(lo[e], q[e]);
          hi[e] = Math.max(hi[e], q[e]);
        }
      }
      const u = [0, 1, 2].map(e => p[1][e] - p[0][e]),
        v = [0, 1, 2].map(e => p[2][e] - p[0][e]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = hyp(n[0], n[1], n[2]);
      if (!(l > 1e-6) || Math.abs(n[2]) > 0.5 * l) continue;
      const q = hyp(n[0], n[1]),
        b = hyp(hi[0] - lo[0], hi[1] - lo[1]),
        h = hi[2] - lo[2];
      // (a pane closed in a draft is as small as nothing)
      if (b < 0.15 || h < 0.15) continue;
      L.push({
        x: (lo[0] + hi[0]) / 2,
        y: (lo[1] + hi[1]) / 2,
        z: (lo[2] + hi[2]) / 2,
        n: [n[0] / q, n[1] / q, 0],
        b,
        h,
      });
    }
    return L;
  }

  // a flower of lawn and meadow is two cards that stand square to each other (bewuchs/bw_blume.js flPlant: the second turned by half a turn, then by a
  // quarter): which way the picture runs on the first (s 0) or the second (s 1), from the first one's direction
  const karte = (ux, uy, s) => (s ? [uy, -ux] : [ux, uy]);

  // ---------------- where a plant's picture lies on the flowers' sheet ----------------
  // bewuchs/bw_blume.js flBlatt: rows > 0 – all cells of one size, eight a row; 0 – the fine sheet of 8 × 12 cells: the wild flowers (0–63) in its upper
  // eight rows, below them at half that size the bed plants (64–127, left) and the crops (128–191, right). [cells across, cells down, column, row]
  const zelle = (c, rows) => {
    const s = c % 8,
      z = c >> 3;
    if (rows > 0) return [8, rows, s, z];
    return c < 64 ? [8, 12, s, z] : c < 128 ? [16, 24, s, z + 8] : [16, 24, s + 8, z];
  };

  // ---------------- the tips of what is cut out of a picture ----------------
  // a tuft of grass is some strips with a picture of blades on them, clear in between: its highest corners hang in the air. The picture's opacity says what is
  // to be seen: P, U, X three's attributes (corners, their places in the picture, the triangles or null), D = { n, A } the opacity, n × n numbers 0…255,
  // the first row at v = 0. The highest place to be seen of each strip, apart from each other: [[x, y, z] …] in the mesh's own frame (y up)
  function spitzen(P, U, X, D, zahl = 6) {
    const N = X ? X.count : P.count,
      K = [],
      platz = w => Math.min(D.n - 1, Math.floor((w - Math.floor(w)) * D.n)),
      zu = (u, v) => D.A[platz(v) * D.n + platz(u)] > 127;
    let top = -1e9,
      unten = 1e9,
      ecke = -1e9;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i);
      if (y < unten) unten = y;
      if (y > ecke) ecke = y;
    }
    for (let t = 0; t + 2 < N; t += 3) {
      const a = X ? X.getX(t) : t,
        b = X ? X.getX(t + 1) : t + 1,
        c = X ? X.getX(t + 2) : t + 2,
        ya = P.getY(a),
        yb = P.getY(b),
        yc = P.getY(c);
      // (nothing down there would be taken)
      if (Math.max(ya, yb, yc) < unten + (ecke - unten) * 0.4) continue;
      const ua = U.getX(a),
        ub = U.getX(b),
        uc = U.getX(c),
        va = U.getY(a),
        vb = U.getY(b),
        vc = U.getY(c),
        kante = Math.max(Math.hypot(ub - ua, vb - va), Math.hypot(uc - ua, vc - va), Math.hypot(uc - ub, vc - vb)),
        // as fine as the picture is there, sixteen steps at the most
        m = Math.max(1, Math.min(16, Math.ceil((kante * D.n) / 1.5)));
      let y = -1e9,
        q0 = 0,
        r0 = 0;
      for (let i = 0; i <= m; i++)
        for (let j = 0; j <= m - i; j++) {
          const q = i / m,
            r = j / m,
            e = 1 - q - r,
            h = e * ya + q * yb + r * yc;
          if (h > y && zu(e * ua + q * ub + r * uc, e * va + q * vb + r * vc)) {
            y = h;
            q0 = q;
            r0 = r;
          }
        }
      if (y < -1e8) continue;
      const e0 = 1 - q0 - r0;
      K.push([e0 * P.getX(a) + q0 * P.getX(b) + r0 * P.getX(c), y, e0 * P.getZ(a) + q0 * P.getZ(b) + r0 * P.getZ(c)]);
      top = Math.max(top, y);
    }
    K.sort((p, q) => q[1] - p[1]);
    const L = [],
      weit = (top - unten) * 0.12;
    for (const q of K) {
      if (L.length >= zahl || q[1] < unten + (top - unten) * 0.5) break;
      if (L.every(o => Math.hypot(o[0] - q[0], o[2] - q[2]) > weit)) L.push(q);
    }
    return L;
  }
  // who visits somebody that rests (insekten.js besuche) comes for him, not for flowers: it is none of those that belong here, as long as it is on its way to
  // him or sits there and the weather lets it
  const gast = (a, L) => !!(a.besuch && a.site && a.site.art === 'besuch' && aktiv(a.id, L) > 0.1);

  // ---------------- a ray against what is drawn ----------------
  // the triangles round a point, cut out of the drawn meshes in slices of a millisecond (a house is one mesh of a hundred thousand of them: a ray against the
  // whole would be felt). L: [{ P, X, m, c, r, von, bis, beide }] – P, X three's attributes, m the 16 numbers of the mesh's matrix, c and r the ball in
  // the mesh's own frame, beide: it shows both its faces. weiter(ms) → true once all is cut out; strahl(…) then asks, in the garden's axes (z up)
  function schnitt(L, uhr = () => performance.now()) {
    const D = [],
      B = [];
    let i = 0,
      j = -1;
    function weiter(ms) {
      const t1 = uhr() + ms;
      for (; i < L.length && B.length < 60000; i++, j = -1) {
        const q = L[i],
          { P, X, m, c, r } = q,
          x0 = c[0] - r,
          x1 = c[0] + r,
          y0 = c[1] - r,
          y1 = c[1] + r,
          z0 = c[2] - r,
          z1 = c[2] + r,
          det =
            m[0] * (m[5] * m[10] - m[9] * m[6]) -
            m[4] * (m[1] * m[10] - m[9] * m[2]) +
            m[8] * (m[1] * m[6] - m[5] * m[2]);
        for (j = j < 0 ? q.von : j; j + 2 < q.bis; j += 3) {
          if ((j & 511) < 3 && uhr() > t1) return false;
          const a = X ? X.getX(j) : j,
            b = X ? X.getX(j + 1) : j + 1,
            e = X ? X.getX(j + 2) : j + 2,
            ax = P.getX(a),
            bx = P.getX(b),
            ex = P.getX(e);
          if ((ax < x0 && bx < x0 && ex < x0) || (ax > x1 && bx > x1 && ex > x1)) continue;
          const ay = P.getY(a),
            by = P.getY(b),
            ey = P.getY(e);
          if ((ay < y0 && by < y0 && ey < y0) || (ay > y1 && by > y1 && ey > y1)) continue;
          const az = P.getZ(a),
            bz = P.getZ(b),
            ez = P.getZ(e);
          if ((az < z0 && bz < z0 && ez < z0) || (az > z1 && bz > z1 && ez > z1)) continue;
          // into the garden: x, −Z, Y; a mirrored mesh has its triangles the other way round
          const V = (x, y, z) =>
            D.push(
              m[0] * x + m[4] * y + m[8] * z + m[12],
              -(m[2] * x + m[6] * y + m[10] * z + m[14]),
              m[1] * x + m[5] * y + m[9] * z + m[13]
            );
          V(ax, ay, az);
          if (det < 0) {
            V(ex, ey, ez);
            V(bx, by, bz);
          } else {
            V(bx, by, bz);
            V(ex, ey, ez);
          }
          B.push(q.beide ? 1 : 0);
        }
      }
      return true;
    }
    // from (x, y, z) towards (dx, dy, dz), at most weit metres, nothing nearer than ab: the first face turned to us { x, y, z, n, d } or null
    function strahl(x, y, z, dx, dy, dz, weit, ab = 0) {
      const l = hyp(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      let best = weit,
        n = null;
      for (let k = 0, o = 0; k < B.length; k++, o += 9) {
        const e1x = D[o + 3] - D[o],
          e1y = D[o + 4] - D[o + 1],
          e1z = D[o + 5] - D[o + 2],
          e2x = D[o + 6] - D[o],
          e2y = D[o + 7] - D[o + 1],
          e2z = D[o + 8] - D[o + 2],
          px = dy * e2z - dz * e2y,
          py = dz * e2x - dx * e2z,
          pz = dx * e2y - dy * e2x,
          det = e1x * px + e1y * py + e1z * pz;
        // (det > 0: its face to us)
        if (B[k] ? Math.abs(det) < 1e-12 : det < 1e-12) continue;
        const tx = x - D[o],
          ty = y - D[o + 1],
          tz = z - D[o + 2],
          u = (tx * px + ty * py + tz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y,
          qy = tz * e1x - tx * e1z,
          qz = tx * e1y - ty * e1x,
          v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det;
        if (t < ab || t >= best) continue;
        best = t;
        const g = det < 0 ? -1 : 1;
        n = [(e1y * e2z - e1z * e2y) * g, (e1z * e2x - e1x * e2z) * g, (e1x * e2y - e1y * e2x) * g];
      }
      if (!n) return null;
      const h = hyp(n[0], n[1], n[2]) || 1;
      return { x: x + dx * best, y: y + dy * best, z: z + dz * best, n: n.map(q => q / h), d: best };
    }
    // (ganz: nothing was left out – more than sixty thousand triangles are too many to ask)
    return { weiter, strahl, zahl: () => B.length, ganz: () => i >= L.length };
  }

  const RUHT = new Set(['sitz', 'sitzt', 'ruht', 'zurRast', 'steigt', 'oben', 'land']);
  // tall plants of lawn and meadow are not drawn right before the eye (bewuchs/bw_blume.js flPlant „nothing before the lens“): how near, by the height of the
  // plant – a daisy or a clover never goes, one of 60 cm and more within 70 cm of its middle
  const linse = h => 0.7 * sst(0.2, 0.6, h);
  // b the eye, o a place on such a plant: fx, fy, fz its middle, fh its height; mehr: so much earlier than the program (m). Places without these (beds,
  // shrubs, trees, tables) are always drawn
  function vorLinse(b, o, mehr = 0.05) {
    const r = o.fh > 0 ? linse(o.fh) : 0;
    return r > 0 && hyp(b[0] - o.fx, b[1] - o.fy, b[2] - o.fz) < r + mehr;
  }
  // whoever is on the way to a flower that goes out of sight looks for another; who sits there flies on (a ladybird opens its wing cases first)
  const UNTERWEGS = new Set(['zu', 'pruef', 'land', 'flug']);
  function weiter(a) {
    if (UNTERWEGS.has(a.st)) {
      frei(a);
      a.st = 'frei';
    } else if (a.st === 'sitz') a.t = 0;
    else if (a.st === 'steigt' || a.st === 'oben') {
      a.t = a.st === 'oben' ? Math.min(a.t, 0.5) : 0.5;
      a.st = 'oben';
    }
  }
  function schritt(a, dt, W) {
    if (a.site && a.site.fh && W.vorn && W.vorn(a.site)) weiter(a);
    // long frames in small steps: a flight has corners a coarse step would cut
    let rest = Math.min(dt, 0.12);
    a.alter += rest;
    const f = FLUG[a.id] || falter;
    while (rest > 1e-5 && !a.weg) {
      const h = Math.min(rest, 0.02);
      f(a, h, W);
      if (W.haus && !RUHT.has(a.st)) wand(a, W.haus);
      rest -= h;
    }
    return a;
  }

  // ---------------- how they sound: the numbers (played by tiere/insekten_ton.js) ----------------
  // the strength of the overtones (the first is the wing beat itself), how loud beside a bee, how much its pitch wavers (share), how often
  // (per second), how much of its sound is mere rushing air
  const WELLEN = {
    biene: {
      o: [1, 0.82, 0.55, 0.42, 0.24, 0.2, 0.12, 0.1, 0.06, 0.05, 0.035, 0.025],
      laut: 1,
      zittern: 0.012,
      takt: 7,
    },
    hummel: {
      o: [1, 0.7, 0.62, 0.34, 0.3, 0.16, 0.13, 0.08, 0.06, 0.04, 0.03, 0.02],
      laut: 1.75,
      zittern: 0.016,
      takt: 5,
    },
    mauerbiene: { o: [1, 0.8, 0.5, 0.34, 0.2, 0.15, 0.09, 0.06], laut: 0.7, zittern: 0.014, takt: 8 },
    wespe: { o: [1, 0.9, 0.7, 0.4, 0.3, 0.18, 0.12, 0.08, 0.05, 0.03], laut: 0.9, zittern: 0.02, takt: 8 },
    schwebfliege: { o: [0.9, 1, 0.34, 0.3, 0.12, 0.09, 0.05, 0.03], laut: 0.5, zittern: 0.006, takt: 9 },
    fliege: {
      o: [0.75, 1, 0.7, 0.52, 0.4, 0.28, 0.22, 0.14, 0.1, 0.08, 0.05, 0.04],
      laut: 0.8,
      zittern: 0.03,
      takt: 11,
    },
    mosaik: {
      o: [0.5, 0.75, 1, 0.8, 0.6, 0.5, 0.36, 0.3, 0.2, 0.16, 0.12, 0.1, 0.08, 0.06],
      laut: 0.75,
      zittern: 0.05,
      takt: 14,
    },
    marienkaefer: { o: [1, 0.6, 0.4, 0.3, 0.2, 0.1], laut: 0.2, zittern: 0.02, takt: 6 },
    stechmuecke: { o: [1, 0.42, 0.2, 0.12, 0.05, 0.03], laut: 0.2, zittern: 0.02, takt: 6 },
  };
  // loudness by distance (m) from the ear: a hand's breadth away full, at two metres a tenth, beyond four nothing
  const laut = d => (d > 5 ? 0 : (0.062 / (0.3 + d * d * 0.85)) * (1 - sst(3.2, 5, d)));
  // the pitch of something that comes with v m/s (goes: negative) – a little more than it is, or nobody would hear it
  const doppler = v => 1 + clamp((v / 343) * 2.2, -0.08, 0.08);

  return {
    ARTEN,
    LOCKT,
    istFalter,
    aktiv,
    klima,
    lockt,
    kennt: art => !!bekannt(art),
    neu,
    nimm,
    zelle,
    spitzen,
    gast,
    linse,
    vorLinse,
    schritt,
    frei,
    trapez,
    sst,
    WELLEN,
    laut,
    doppler,
    wand,
    drin,
    verstellt,
    schwarm,
    schwarmSchritt,
    strasse,
    strasseSchritt,
    strasseOrt,
    schnitt,
    krone,
    scheiben,
    karte,
    RUHT,
  };
})();
if (typeof window !== 'undefined') window.INSREIN = INSREIN;
