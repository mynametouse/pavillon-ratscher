// ===================== natur-klang 0: when what sounds – the rules (KLANGREIN, pure) =====================
// Falko, 22.12.2026 (ticked): „Vögel nach Art und Tageszeit, Schritte je Belag, Regen je Dach, Wind je Baum“. No sound is made here, only decided:
//   KLANGREIN.gesang(art, Z)      → { v: 0 … 1 how much it sings, ruf: 0 … 1 how much it calls, lage }    Z: { doy, min, auf, unter } – the day of the year, the
//                                   minute of the day, sunrise and sunset in minutes
//   KLANGREIN.stunde(Z, W, wo)    → [{ art, v, ruf, lage }] everything that is up now, the busiest first      W: weather { regen, wind, gewitter, sicht, schnee, kalt }
//   KLANGREIN.chor(Z)             0 … 1 the murmur of all the far ones together (a May morning 1, a winter's noon next to nothing)
//   KLANGREIN.gehoer(d, o)        what is left of a sound at d metres: { v, lp, hall }     o: { ref, laub: metres of leaves in between, hinten: 0 … 1 behind one }
//   KLANGREIN.belag(B)            the step for a ground: B { t: 'boden' | 'holz' | 'stein' | 'leiter', art, dach, nass, schnee, frost, laub, hohl } → { art, nass } | null
//   KLANGREIN.dach(deck)          what rain sounds like on a covering
//   KLANGREIN.krone(art, Z)       what the wind sounds like in a crown · .windLaut(m/s) how loud
//   KLANGREIN.regen(mm/h)         how loud, how dense · .raum(wand, auf) what a house leaves of the garden
// The times are those of the hills of southern Thuringia (the garden lies at 375 m, 50.47° N). When a kind starts before sunrise: NABU's „Vogeluhr“ (black
// redstart 70 min, song thrush 55, robin 50, blackbird and yellowhammer 45, great tit 30, starling 15, chaffinch 10).
export const KLANGREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    // a value on a line through points [[x, y], …]
    linie = (P, x) => {
      if (x <= P[0][0]) return P[0][1];
      for (let i = 1; i < P.length; i++)
        if (x <= P[i][0]) {
          const [a, u] = P[i - 1],
            [b, v] = P[i];
          return u + ((v - u) * (x - a)) / (b - a || 1);
        }
      return P[P.length - 1][1];
    };
  // jahr: how much it sings through the year [[day of the year, 0 … 1] …]; vor: minutes before sunrise it starts, nach: minutes after sunset it ends;
  // tag: its share at dawn, in the forenoon, at noon, in the afternoon, towards evening; rufe: how much it calls outside its song; wo: where it sits;
  // n: how many of them one hears at most; da: [from, to] the days it is here at all (who winters elsewhere)
  const VOEGEL = {
    amsel: {
      jahr: [
        [45, 0],
        [62, 0.35],
        [85, 0.9],
        [100, 1],
        [175, 1],
        [195, 0.55],
        [206, 0],
      ],
      vor: 45,
      nach: 28,
      tag: [1, 0.4, 0.16, 0.3, 0.95],
      rufe: 0.35,
      wo: 'baum',
      n: 3,
    },
    rotkehlchen: {
      jahr: [
        [1, 0.14],
        [45, 0.25],
        [75, 0.8],
        [95, 1],
        [165, 0.9],
        [190, 0.35],
        [215, 0.1],
        [235, 0.25],
        [255, 0.6],
        [285, 0.75],
        [310, 0.6],
        [335, 0.3],
        [366, 0.14],
      ],
      vor: 50,
      nach: 38,
      tag: [1, 0.4, 0.14, 0.25, 0.85],
      rufe: 0.3,
      wo: 'busch',
      n: 2,
    },
    kohlmeise: {
      jahr: [
        [1, 0.12],
        [15, 0.25],
        [35, 0.6],
        [60, 0.9],
        [80, 1],
        [130, 0.9],
        [155, 0.5],
        [175, 0.15],
        [190, 0],
        [240, 0],
        [255, 0.2],
        [290, 0.12],
        [310, 0],
        [345, 0],
        [366, 0.12],
      ],
      vor: 30,
      nach: -10,
      tag: [1, 0.7, 0.25, 0.35, 0.25],
      rufe: 0.4,
      wo: 'baum',
      n: 2,
    },
    blaumeise: {
      jahr: [
        [10, 0.08],
        [35, 0.5],
        [65, 0.9],
        [110, 0.8],
        [135, 0.4],
        [155, 0.1],
        [170, 0],
        [260, 0.08],
        [290, 0],
      ],
      vor: 30,
      nach: -15,
      tag: [0.9, 0.6, 0.22, 0.3, 0.2],
      rufe: 0.35,
      wo: 'baum',
      n: 1,
    },
    zilpzalp: {
      jahr: [
        [69, 0],
        [78, 0.5],
        [90, 1],
        [180, 0.9],
        [205, 0.65],
        [225, 0.35],
        [245, 0.5],
        [272, 0.45],
        [290, 0.1],
        [298, 0],
      ],
      vor: 22,
      nach: -5,
      tag: [1, 0.8, 0.35, 0.5, 0.4],
      da: [72, 295],
      rufe: 0.2,
      wo: 'baum',
      n: 2,
    },
    buchfink: {
      jahr: [
        [48, 0],
        [62, 0.5],
        [80, 1],
        [165, 1],
        [185, 0.6],
        [198, 0.2],
        [206, 0],
      ],
      vor: 10,
      nach: -15,
      tag: [1, 0.85, 0.35, 0.5, 0.35],
      rufe: 0.25,
      wo: 'baum',
      n: 2,
    },
    zaunkoenig: {
      jahr: [
        [1, 0.1],
        [40, 0.3],
        [75, 0.8],
        [100, 1],
        [185, 0.9],
        [210, 0.35],
        [240, 0.2],
        [290, 0.25],
        [330, 0.1],
        [366, 0.1],
      ],
      vor: 40,
      nach: 0,
      tag: [1, 0.6, 0.25, 0.35, 0.4],
      rufe: 0.35,
      wo: 'bach',
      n: 1,
    },
    singdrossel: {
      jahr: [
        [52, 0],
        [62, 0.35],
        [72, 0.8],
        [85, 1],
        [165, 1],
        [190, 0.5],
        [202, 0],
      ],
      vor: 55,
      nach: 22,
      tag: [1, 0.25, 0.06, 0.14, 1],
      rufe: 0,
      wo: 'rand',
      n: 1,
    },
    moenchsgrasmuecke: {
      jahr: [
        [92, 0],
        [105, 0.7],
        [118, 1],
        [180, 0.9],
        [205, 0.45],
        [216, 0],
        [250, 0.05],
        [268, 0],
      ],
      vor: 26,
      nach: -10,
      tag: [1, 0.8, 0.4, 0.5, 0.4],
      da: [92, 270],
      rufe: 0.25,
      wo: 'busch',
      n: 1,
    },
    hausrotschwanz: {
      jahr: [
        [74, 0],
        [84, 0.5],
        [95, 1],
        [185, 0.9],
        [205, 0.55],
        [222, 0.25],
        [245, 0.45],
        [275, 0.55],
        [297, 0],
      ],
      vor: 70,
      nach: 5,
      tag: [1, 0.6, 0.25, 0.4, 0.5],
      da: [74, 300],
      rufe: 0.1,
      wo: 'dach',
      n: 1,
    },
    goldammer: {
      jahr: [
        [55, 0],
        [70, 0.6],
        [95, 1],
        [200, 1],
        [225, 0.5],
        [240, 0],
      ],
      vor: 45,
      nach: 0,
      tag: [0.8, 0.7, 0.5, 0.55, 0.5],
      rufe: 0.1,
      wo: 'feld',
      n: 1,
    },
    haussperling: {
      jahr: [
        [1, 0.25],
        [60, 0.7],
        [100, 1],
        [210, 0.9],
        [260, 0.6],
        [330, 0.3],
        [366, 0.25],
      ],
      vor: 5,
      nach: -15,
      tag: [1, 0.8, 0.45, 0.8, 0.7],
      rufe: 0,
      wo: 'dorf',
      n: 2,
    },
    star: {
      jahr: [
        [30, 0],
        [42, 0.35],
        [55, 0.8],
        [80, 1],
        [130, 0.7],
        [150, 0.25],
        [165, 0.1],
        [200, 0.1],
        [240, 0.3],
        [265, 0.5],
        [290, 0.35],
        [308, 0],
      ],
      vor: 15,
      nach: -10,
      tag: [0.9, 0.7, 0.35, 0.5, 0.6],
      rufe: 0,
      wo: 'baum',
      n: 1,
    },
    ringeltaube: {
      jahr: [
        [40, 0],
        [55, 0.25],
        [75, 0.7],
        [100, 1],
        [215, 1],
        [240, 0.8],
        [262, 0.3],
        [275, 0],
      ],
      vor: 35,
      nach: 5,
      tag: [1, 0.6, 0.25, 0.5, 0.6],
      rufe: 0,
      wo: 'rand',
      n: 1,
    },
    kuckuck: {
      jahr: [
        [112, 0],
        [120, 0.8],
        [130, 1],
        [160, 0.9],
        [176, 0.3],
        [185, 0],
      ],
      vor: 55,
      nach: 20,
      tag: [0.9, 0.5, 0.12, 0.3, 0.7],
      rufe: 0,
      wo: 'fern',
      n: 1,
    },
    buntspecht: {
      jahr: [
        [8, 0],
        [25, 0.35],
        [45, 0.8],
        [65, 1],
        [105, 0.7],
        [130, 0.2],
        [145, 0],
      ],
      vor: 10,
      nach: -60,
      tag: [1, 0.7, 0.2, 0.2, 0.15],
      rufe: 0.4,
      wo: 'wald',
      n: 1,
    },
    gruenspecht: {
      jahr: [
        [1, 0.25],
        [30, 0.5],
        [50, 0.9],
        [85, 1],
        [115, 0.6],
        [140, 0.35],
        [165, 0.35],
        [195, 0.6],
        [235, 0.45],
        [300, 0.3],
        [366, 0.25],
      ],
      vor: 0,
      nach: -45,
      tag: [0.8, 0.8, 0.3, 0.5, 0.5],
      rufe: 0,
      wo: 'rand',
      n: 1,
    },
    eichelhaeher: {
      jahr: [
        [1, 0.25],
        [120, 0.2],
        [180, 0.35],
        [245, 0.8],
        [265, 1],
        [300, 0.9],
        [330, 0.45],
        [366, 0.25],
      ],
      vor: 5,
      nach: -20,
      tag: [0.8, 1, 0.5, 0.8, 0.5],
      rufe: 0,
      wo: 'wald',
      n: 1,
    },
    rabenkraehe: {
      jahr: [
        [1, 0.5],
        [90, 0.7],
        [180, 0.45],
        [300, 0.7],
        [366, 0.5],
      ],
      vor: 30,
      nach: 10,
      tag: [1, 0.5, 0.3, 0.5, 0.8],
      rufe: 0,
      wo: 'fern',
      n: 1,
    },
    waldkauz: {
      jahr: [
        [1, 0.55],
        [32, 0.8],
        [60, 1],
        [100, 0.8],
        [135, 0.3],
        [160, 0.15],
        [200, 0.15],
        [225, 0.6],
        [250, 0.9],
        [265, 1],
        [310, 1],
        [335, 0.6],
        [366, 0.55],
      ],
      nacht: true,
      rufe: 0.25,
      wo: 'wald',
      n: 2,
    },
    kranich: {
      // over the garden twice a year: to the south-west from mid-October to early December, back from mid-February to the end of March
      jahr: [
        [34, 0],
        [44, 0.45],
        [56, 1],
        [68, 0.8],
        [80, 0.3],
        [90, 0],
        [274, 0],
        [284, 0.6],
        [300, 1],
        [325, 0.95],
        [338, 0.4],
        [352, 0],
      ],
      vor: -60,
      nach: 150,
      tag: [0.4, 0.6, 0.8, 1, 1],
      rufe: 0,
      wo: 'zug',
      n: 1,
    },
    feldlerche: {
      jahr: [
        [42, 0],
        [55, 0.4],
        [66, 0.8],
        [85, 1],
        [180, 1],
        [200, 0.4],
        [208, 0],
      ],
      vor: 75,
      nach: 5,
      tag: [1, 0.9, 0.45, 0.6, 0.5],
      rufe: 0,
      wo: 'himmel',
      n: 1,
    },
    mauersegler: {
      jahr: [
        [120, 0],
        [128, 0.7],
        [150, 1],
        [205, 1],
        [215, 0.3],
        [222, 0],
      ],
      vor: -20,
      nach: 10,
      tag: [0.3, 0.5, 0.35, 0.6, 1],
      rufe: 0,
      wo: 'dorf',
      n: 1,
    },
    teichfrosch: {
      // at a pond, if the garden has one: warm evenings from May to July until long after dark, now and then in the sun
      jahr: [
        [108, 0],
        [124, 0.6],
        [138, 1],
        [185, 1],
        [205, 0.4],
        [214, 0],
      ],
      vor: -120,
      nach: 190,
      tag: [0.1, 0.25, 0.4, 0.35, 1],
      rufe: 0,
      wo: 'teich',
      n: 4,
      tier: true,
    },
    rauchschwalbe: {
      jahr: [
        [100, 0],
        [112, 0.6],
        [135, 1],
        [230, 1],
        [255, 0.4],
        [268, 0],
      ],
      vor: 40,
      nach: 0,
      tag: [0.8, 0.7, 0.4, 0.6, 0.7],
      da: [98, 270],
      rufe: 0.2,
      wo: 'dorf',
      n: 1,
    },
  };
  // the course of the day of one kind, 0 … 1
  function tagesgang(V, Z) {
    const m = Z.min,
      auf = Z.auf,
      unter = Z.unter;
    if (V.nacht) {
      // from half an hour after sunset to half an hour before sunrise; most after nightfall and before dawn
      const lang = 1440 - unter + auf,
        t = m >= unter ? m - unter : m <= auf ? m + 1440 - unter : -1;
      if (t < 25 || t > lang - 30) return 0;
      return linie(
        [
          [25, 0],
          [55, 1],
          [170, 0.8],
          [lang / 2, 0.4],
          [lang - 150, 0.7],
          [lang - 60, 0.9],
          [lang - 30, 0],
        ],
        t
      );
    }
    const start = auf - V.vor,
      ende = unter + V.nach,
      mitte = (auf + unter) / 2;
    if (m <= start || m >= ende) return 0;
    const [frueh, vm, mittag, nm, abend] = V.tag,
      a1 = Math.min(auf + 50, mitte - 90),
      a2 = Math.min(auf + 190, mitte - 45),
      b1 = Math.max(unter - 170, mitte + 60),
      b2 = Math.max(unter - 50, mitte + 90);
    return linie(
      [
        [start, 0],
        [start + 14, frueh],
        [a1, frueh],
        [a2, vm],
        [mitte, mittag],
        [b1, nm],
        [b2, abend],
        [Math.max(b2 + 1, ende - 14), abend],
        [ende, 0],
      ],
      m
    );
  }
  function lage(art, Z) {
    const mitte = (Z.auf + Z.unter) / 2;
    if (Z.doy > 225 && Z.doy < 340 && art !== 'waldkauz') return 'herbst';
    if (Z.min < Math.min(Z.auf + 75, mitte)) return 'morgen';
    if (Z.min > Z.unter - 80) return 'abend';
    return 'tag';
  }
  function gesang(art, Z) {
    const V = VOEGEL[art],
      j = linie(V.jahr, Z.doy),
      g = tagesgang(V, Z);
    // calls: by day, the blackbird's and the robin's most of all at nightfall
    let ruf = 0;
    if (V.rufe && !(V.da && (Z.doy < V.da[0] || Z.doy > V.da[1]))) {
      const hell = V.nacht ? g > 0 : Z.min > Z.auf - 15 && Z.min < Z.unter + 25;
      const daemmer = Math.abs(Z.min - (Z.unter + 8)) < 28;
      ruf = hell ? V.rufe * (daemmer && (art === 'amsel' || art === 'rotkehlchen') ? 2.4 : 0.6) * (1 - 0.6 * j) : 0;
      if (V.nacht) ruf *= Z.doy > 150 && Z.doy < 320 ? 1.4 : 0.6; // the young owls beg and call in summer and autumn
    }
    return { v: j * g, ruf: clamp(ruf, 0, 1), lage: lage(art, Z) };
  }
  // what the weather leaves of it: rain keeps them quiet (the song thrush and the robin least), wind too; frost and snow stop the song, a mild day brings it on
  const ZAEH = {
    singdrossel: 0.6,
    rotkehlchen: 0.5,
    amsel: 0.45,
    zaunkoenig: 0.4,
    ringeltaube: 0.4,
    rabenkraehe: 0.7,
    kranich: 0.6,
    teichfrosch: 1,
  };
  function wetter(art, W) {
    if (!W) return 1;
    const z = ZAEH[art] || 0.12;
    let k = 1;
    if (W.gewitter) k *= 0.05;
    k *= 1 - (1 - z) * clamp((W.regen || 0) / 0.8, 0, 1);
    k *= 1 - 0.75 * clamp((W.regen || 0) / 4, 0, 1);
    k *= 1 - 0.8 * clamp(((W.wind || 0) - 6) / 8, 0, 1);
    if (W.schnee > 0.3 && art !== 'rabenkraehe' && art !== 'kranich') k *= 0.45;
    if (W.kalt > 0) k *= 1 - 0.5 * clamp(W.kalt, 0, 1);
    if (art === 'teichfrosch' && W.temp !== undefined) k *= clamp((W.temp - 6) / 6, 0, 1);
    if (W.sicht < 800) k *= art === 'kranich' ? 0.1 : 0.7;
    return k;
  }
  function stunde(Z, W) {
    const out = [];
    for (const art of Object.keys(VOEGEL)) {
      const g = gesang(art, Z),
        k = wetter(art, W),
        v = g.v * k,
        ruf = g.ruf * Math.min(1, k * 1.5);
      if (v > 0.02 || ruf > 0.03) out.push({ art, v, ruf, lage: g.lage });
    }
    return out.sort((a, b) => b.v + 0.3 * b.ruf - (a.v + 0.3 * a.ruf));
  }
  // all the far ones together
  function chor(Z, W) {
    let s = 0;
    for (const e of stunde(Z, W)) if (!VOEGEL[e.art].nacht && !VOEGEL[e.art].tier && e.art !== 'kranich') s += e.v;
    return clamp(s / 11, 0, 1);
  }

  // ---------------- on the way to the ear ----------------
  // half as loud at twice the distance (1 at ref = 10 m); the air and the leaves take the high notes first; what comes back from the edge of the wood and the
  // slope fades far more slowly than the bird itself – that is what makes a far bird sound far
  function gehoer(d, o = {}) {
    const ref = o.ref || 10,
      laub = o.laub || 0,
      hinten = o.hinten || 0,
      e = Math.max(d, 2.5);
    return {
      v: Math.min(2.2, ref / e) * Math.pow(10, -(laub * 0.09 + d * 0.012) / 20),
      lp: clamp(17000 / (1 + d / 85 + laub / 28) - 2600 * hinten, 900, 17000),
      hall: (0.15 * Math.sqrt(ref / 10)) / (1 + d / 75),
    };
  }

  // ---------------- under the feet ----------------
  // what lies on the ground → which step; the snow, the frost, fallen leaves and the rain change it – not under a roof
  const BELAG = {
    kies: 'kies',
    splitt: 'splitt',
    mulch: 'mulch',
    platten: 'platten',
    tritt: 'platten',
    gras: 'gras',
    rasen: 'gras',
    wiese: 'wiese',
    bohlen: 'steg',
    holz: 'steg',
    steg: 'steg',
    erde: 'erde',
    beet: 'erde',
    asphalt: 'platten',
    beton: 'platten',
    pflaster: 'platten',
    klinker: 'platten',
    rasengitter: 'platten',
    nadeln: 'nadeln',
    waldboden: 'nadeln',
    wasser: 'wasser',
    diele: 'diele',
    sand: 'splitt',
  };
  function belag(B) {
    if (B.t === 'leiter') return null;
    let art = BELAG[B.art] || (B.t === 'holz' ? 'steg' : B.t === 'stein' ? 'platten' : 'gras');
    if (B.t === 'holz' && B.dach && !B.hohl) art = 'diele';
    if (art === 'wasser') return { art, nass: 1 };
    if (B.dach) return { art, nass: 0 };
    const nass = clamp(B.nass || 0, 0, 1);
    if (B.schnee > 0.35) return { art: 'schnee', nass: 0 };
    if (B.laub > 0.4 && art !== 'steg' && art !== 'kies' && art !== 'splitt')
      return { art: nass > 0.55 ? 'nadeln' : 'laub', nass };
    if (B.frost > 0.35 && (art === 'gras' || art === 'wiese')) return { art: 'reif', nass: 0 };
    if (nass > 0.55 && art === 'erde') return { art: 'matsch', nass };
    return { art, nass };
  }

  // ---------------- on the roof ----------------
  // gb_katalog.js DECKUNG and the roofs of today → how rain sounds on it
  const DACH = {
    blech: 'blech',
    well: 'blech',
    stehfalz: 'blech',
    ziegel: 'ziegel',
    glas: 'glas',
    schindel: 'schindel',
    pappe: 'schindel',
    holz: 'schindel',
    gruen: 'gruen',
    plane: 'plane',
    stoff: 'plane',
    kunststoff: 'glas',
    beton: 'ziegel',
    wagen: 'wagen',
  };
  const dach = deck => DACH[deck] || 'schindel';

  // ---------------- inside ----------------
  // what a house leaves of the garden: walls of … shut, and with the door open (auf 0 … 1) → { v: loudness, lp: the highest note, hall: the room's own echo }
  const WAND = {
    holz: { v: 0.15, lp: 560, hall: 0.12 },
    massiv: { v: 0.13, lp: 480, hall: 0.2 },
    blech: { v: 0.34, lp: 1500, hall: 0.34 },
    glas: { v: 0.4, lp: 2900, hall: 0.2 },
    wagen: { v: 0.24, lp: 900, hall: 0.08 },
    plane: { v: 0.6, lp: 4200, hall: 0.02 },
  };
  function raum(wand, auf = 0) {
    const W = WAND[wand] || WAND.holz,
      k = Math.pow(clamp(auf, 0, 1), 0.7);
    return { v: W.v + (0.7 - W.v) * k, lp: W.lp * Math.pow(7500 / W.lp, k), hall: W.hall * (1 - 0.4 * k) };
  }

  // ---------------- how hard it rains, how hard it blows ----------------
  // mm/h → { v: 0 … 1 loudness, w: the shares of single drops, steady rain, a downpour }
  function regen(mm) {
    if (!(mm > 0.03)) return { v: 0, w: [0, 0, 0] };
    const x = clamp((Math.log2(mm / 0.35) / Math.log2(9 / 0.35)) * 2, 0, 2),
      s = v => Math.sqrt(Math.max(0, v));
    return { v: clamp(0.42 + 0.2 * Math.log2(1 + mm), 0, 1.15), w: [s(1 - x), s(1 - Math.abs(x - 1)), s(x - 1)] };
  }
  // m/s in the crown → its loudness in dB at 8 m (a breath is hardly there, a storm drowns the voices)
  const windLaut = w => (w < 0.7 ? -80 : Math.max(-80, -45 + 24 * Math.log10(w / 1.6)));

  // ---------------- in the crowns ----------------
  // garden/trees.js kinds and the names of the plan → the voice of the wind in it; laub: 0 bare … 1 in full leaf, gelb: 0 green … 1 dry and brown
  function krone(art, Z = {}) {
    const a = String(art || '').toLowerCase(),
      laub = Z.laub === undefined ? 1 : Z.laub,
      gelb = Z.gelb || 0;
    if (
      /pine|\bfir\b|fichte|kiefer|l[aä]rche|tanne|eibe|thuja|nadel|spruce|larch|pinus|picea|abies|taxus|larix|juniperus/.test(
        a
      )
    )
      return { art: 'nadel', v: 1 };
    if (/schilf|rohrkolben|gr[aä]s|chinaschilf|bambus|miscanthus|phragmites|typha/.test(a))
      return { art: 'halm', v: 0.8 };
    if (laub < 0.12) return { art: 'kahl', v: 0.55 };
    if (/aspen|birke|espe|pappel|weide|willow|betula|populus|salix/.test(a))
      return { art: 'flirr', v: 0.45 + 0.55 * laub };
    // oak and beech keep their dry leaves
    if (/oak|eiche|buche|hain|quercus|fagus|carpinus/.test(a) && gelb > 0.45)
      return { art: 'trocken', v: 0.5 + 0.5 * laub };
    if (gelb > 0.7) return { art: 'trocken', v: 0.3 + 0.6 * laub };
    return { art: 'laub', v: 0.35 + 0.65 * laub };
  }
  return {
    VOEGEL,
    linie,
    tagesgang,
    gesang,
    wetter,
    stunde,
    chor,
    gehoer,
    BELAG,
    belag,
    DACH,
    dach,
    WAND,
    raum,
    regen,
    windLaut,
    krone,
    lage,
  };
})();
if (typeof window !== 'undefined') window.KLANGREIN = KLANGREIN;
