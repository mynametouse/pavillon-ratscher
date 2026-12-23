// ===================== garten-realismus (V21a): the leaves of the garden's trees through the year – the pure part (LAUBREIN) =====================
// Falko, 10.12.2026 („noch nicht echt genug“: Pflanzen und Bäume). The garden's own trees and hedge bushes (garden/trees.js) wore one
// look all year: the bushes with the tree kit's aspen twig a golden yellow, the apple trees hardly a leaf – autumn on the first of
// June. Their leaves follow the game's date now (garden/laub_jahr.js applies this to the garden's own leaf meshes):
//   bare           from mid-November to mid-April
//   leafing out    mid-April to mid-May: the first leaves of a fresh, yellowish green, more of them day by day
//   summer         full, green
//   autumn         from early October the green turns yellow and gold, then brown; from the end of October the leaves fall
// Each kind keeps its own days (hazel and alder early, oak and ash late; ash and alder drop their leaves almost green). Ratscher lies
// at 375 m in a valley with late frosts – the days are those of the Thuringian hills, not of the Rhine.
//   LAUBREIN.zustand(doy, art?)   → { phase: 'kahl' | 'austrieb' | 'sommer' | 'herbst', f: progress 0…1 within the phase,
//                                     sichtbar, anteil: the share of its leaves on the tree 0…1, farbe: [r, g, b] factors on the
//                                     summer colour, gelb: 0 green … 1 autumn-coloured }
//   LAUBREIN.ARTEN                 the kinds' own days { aus, herbst: days later (+) or earlier (−), gruen: drops its leaves green }
//   LAUBREIN.fallTag(art, u), .streu(doy)   the leaves on the ground: the day the share u of a kind's leaves has fallen; how much of the bright and of
//                                  the old brown litter lies there (natur-baeume, garden/baum_boden.js)
//   LAUBREIN.KAHLREIS              the garden's bare crowns: { anteil: the share of the cards that show a bare twig, ton, arten: { kind: its colour } }
//   LAUBREIN.BILDER, .bild(doy, art)   blossom and fruit: which picture the kind's leaf cards show on that day | null (natur-baeume)
//   LAUBREIN.gruen(r, g, b)        a yellow autumn leaf's colour as the same leaf in summer (0…255 each) – the aspen twig's summer tint
//   LAUBREIN.doy(date)             the day of the year of a Date (UTC)
// garten-jahr: the village's trees follow the year too (garden/dorf_jahr.js applies it to the village's own meshes):
//   LAUBREIN.DORF                  the days of the village's four broadleaf looks (world/ratscher.js draws its measured crowns with the
//                                  kit's oakA, ash, oakB and aspen – whatever grows there). Each look stands for a group of what
//                                  grows in a Thuringian village and along its brook, so that the row of trees is never of one mind
//   LAUBREIN.eigen(doy, art, tage) the colours of one tree that is `tage` days ahead (+) or behind (−) of its kind: a state as of
//                                  zustand, within the kind's time in leaf (how many leaves it has stays the kind's)
//   LAUBREIN.faktor(Z, komp)       → { f: [r, g, b] the factor on a tree's leaf colour in state Z, gruen: tinted green }; komp: the
//                                  tint that turns the kit's yellow autumn twig green (null for a green picture) – in autumn the
//                                  tint fades and the picture is its own autumn
//   LAUBREIN.REISIG                a bare crown seen from far: { anteil: the share of the leaf cards drawn as a veil of twigs,
//                                  farbe: [r, g, b] its grey-brown (linear) }
//   LAUBREIN.schleier(mittel)      the factor that turns a leaf picture of mean colour `mittel` (linear) into that veil
//   LAUBREIN.boden(doy)            the ground under lawn and meadow (garden/boden_jahr.js) → { k: how far the ground has left its
//                                  summer green on that day, 0 (late April to mid-September) … 1 (December to early March),
//                                  ton: [r, g, b] the dull olive-brown of winter grass at brightness 1 (linear) }
//   LAUBREIN.schilf(doy)           reeds and bulrushes (garden/dinge_jahr.js): 0 green … 1 pale straw
//   LAUBREIN.kuebel(doy)           tender plants in pots stand outside (true) – from the Ice Saints to the first frosts
//   LAUBREIN.loewenzahn(doy)       the dandelion by the pavilion blooms (true) – from 1 April to 31 October; the rest of
//                                  the year only its flat leaves
//   LAUBREIN.farn(doy)             the ferns by the pavilion (garden/grass.js): { braun: 0 green … 1 brown, hoehe: 1 full
//                                  … 0.35 laid down } – brown and low over the winter, green and full again through spring
export const LAUBREIN = (() => {
  // days of the year: leaves appear, are full; colour begins, the fall begins, bare
  const AUS0 = 103,
    AUS1 = 136,
    HERBST0 = 276,
    FALL0 = 300,
    KAHL = 322;
  const ARTEN = {
    // (garten-jahr: the oaks' own copper – on their green picture the common gold turned only olive; DORF below)
    oakA: { aus: 8, herbst: 8, gold: [3.6, 1.3, 0.4], braun: [3.0, 1.0, 0.4] },
    oakB: { aus: 10, herbst: 10, gold: [3.6, 1.3, 0.4], braun: [3.0, 1.0, 0.4] },
    ash: { aus: 14, herbst: -8, gruen: true },
    aspen: { aus: 3, herbst: 0 },
    // (natur-baeume: the kinds with green pictures of their own – a yellow leaf throws back several times the red of a green one)
    apple: { aus: 0, herbst: 2, gold: [3.6, 1.6, 0.55], braun: [3.0, 1.0, 0.42] },
    birke: { aus: -3, herbst: -4, gold: [4.6, 1.75, 0.5], braun: [3.2, 1.1, 0.42] },
    kirsche: { aus: 2, herbst: 0, gold: [5.4, 1.1, 0.5], braun: [3.4, 0.7, 0.4] },
    weide: { aus: -4, herbst: 10, gold: [2.4, 1.4, 0.6], braun: [2.0, 1.1, 0.5] },
    // (garten-jahr: the alder's catkins are early, its leaves not – and its crown is dense: a tenth of its cards on the first day)
    alder: { aus: -2, herbst: 12, gruen: true, start: 0.1 },
    // (natur-baeume: hazel, elder, hawthorn, dog rose)
    bushA: { aus: -7, herbst: 0, gold: [4.6, 1.75, 0.5], braun: [3.2, 1.05, 0.42] },
    bushB: { aus: -3, herbst: -3, gold: [5.0, 1.8, 0.6], braun: [3.2, 1.1, 0.5] },
    bushC: { aus: -2, herbst: 4, gold: [4.1, 1.05, 0.5], braun: [2.9, 0.7, 0.4] },
    bushD: { aus: -1, herbst: 6, gold: [4.6, 1.35, 0.45], braun: [3.2, 0.9, 0.4] },
  };
  // garten-jahr: the village's looks – lime, maple and chestnut turn first and stand bare first; ash, alder and willow come late and
  // drop their leaves almost green; oak and beech are the last in both; birch, aspen and the fruit trees are the first green of April
  // (every look is full by the end of May, also a tree a week behind – the first of June is summer as built.) gold, braun: a look's own
  // autumn colours as factors on its green picture. A yellow leaf throws back several times the red of a green one: the lime's clear
  // yellow needs far more than the garden's oaks get (GOLD above), the oak's and the beech's copper a little less
  const DORF = {
    oakA: { aus: -3, herbst: -12, gold: [5.0, 1.75, 0.5], braun: [3.4, 1.05, 0.45] },
    ash: { aus: 8, herbst: -8, gruen: true },
    oakB: { aus: 8, herbst: 6, gold: [3.6, 1.3, 0.4], braun: [3.0, 1.0, 0.4] },
    aspen: { aus: -4, herbst: -4 },
  };
  // natur-baeume: the garden's bare crowns in winter (garden/laub_jahr.js) – the share of the leaf cards that show a bare twig, and the kinds' colours
  // of twigs (factors on the brown picture): the birch's dark red, the willow's yellow rods
  const KAHLREIS = {
    anteil: 0.14,
    ton: [1.0, 1.12, 1.0],
    arten: {
      birke: [0.92, 0.82, 0.74],
      kirsche: [1.0, 0.98, 0.86],
      weide: [1.5, 1.38, 0.7],
      alder: [0.88, 0.98, 0.92],
    },
  };
  // natur-baeume: what a kind's twigs wear besides leaves – blossom and fruit, days of the year (Ratscher, 375 m: a good week after the Rhine)
  // and the picture the garden's leaf cards show then (garden/laub_jahr.js; tools/garten/baum_blatt.mjs)
  const BILDER = {
    kirsche: [
      { was: 'bluete', von: 110, bis: 125, bild: 'laub_bluete' },
      { was: 'frucht', von: 168, bis: 203, bild: 'laub_kirsche' },
    ],
    apple: [
      { was: 'bluete', von: 120, bis: 135, bild: 'laub_bluete' },
      { was: 'frucht', von: 230, bis: 292, bild: 'laub_apfel' },
    ],
    bushB: [
      { was: 'bluete', von: 148, bis: 176, bild: 'laub_hecke_bluete' },
      { was: 'frucht', von: 232, bis: 284, bild: 'laub_hecke_beeren' },
    ],
    bushC: [
      { was: 'bluete', von: 132, bis: 150, bild: 'laub_hecke_bluete' },
      { was: 'frucht', von: 246, bis: 330, bild: 'laub_hecke_beeren' },
    ],
    bushD: [
      { was: 'bluete', von: 154, bis: 186, bild: 'laub_hecke_bluete' },
      { was: 'frucht', von: 250, bis: 330, bild: 'laub_hecke_beeren' },
    ],
  };
  // (v25-blick: zweige – the share when the kind already wears its bare twig instead of leaves)
  const REISIG = { anteil: 0.2, zweige: 0.42, farbe: [0.12, 0.108, 0.1] };
  const lerp = (a, b, t) => a + (b - a) * t,
    mix = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)],
    clamp01 = v => Math.max(0, Math.min(1, v));
  const FRISCH = [1.06, 1.14, 0.74], // the yellowish green of new leaves
    VOLL = [1, 1, 1],
    GOLD = [1.95, 1.2, 0.36], // on a green leaf: yellow to gold
    BRAUN = [1.5, 0.82, 0.3],
    MATT = [0.92, 0.95, 0.8]; // a kind that stays green: duller before it falls
  function zustand(doy, art) {
    const A = (typeof art === 'string' ? ARTEN[art] : art) || {},
      d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      a0 = AUS0 + (A.aus || 0),
      a1 = AUS1 + (A.aus || 0),
      h0 = HERBST0 + (A.herbst || 0),
      f0 = FALL0 + (A.herbst || 0),
      k = KAHL + (A.herbst || 0);
    if (d < a0 || d >= k) return { phase: 'kahl', f: 0, sichtbar: false, anteil: 0, farbe: VOLL.slice(), gelb: 0 };
    if (d < a1) {
      const f = (d - a0) / (a1 - a0);
      // a fifth of the leaves on the first day (a kind's own start: garten-jahr), all of them when the leafing out is done
      const st = Number.isFinite(A.start) ? A.start : 0.2;
      return {
        phase: 'austrieb',
        f,
        sichtbar: true,
        anteil: st + (1 - st) * f,
        farbe: mix(FRISCH, VOLL, f * f),
        gelb: 0,
      };
    }
    if (d < h0)
      return { phase: 'sommer', f: (d - a1) / (h0 - a1), sichtbar: true, anteil: 1, farbe: VOLL.slice(), gelb: 0 };
    const f = (d - h0) / (k - h0),
      farb = clamp01((d - h0) / (f0 - h0)), // the colouring is done when the fall begins
      fall = clamp01((d - f0) / (k - f0));
    let farbe, gelb;
    if (A.gruen) {
      farbe = mix(VOLL, MATT, farb);
      gelb = 0;
    } else {
      // (garten-jahr: a kind may bring its own autumn colours – the village's looks)
      const gold = A.gold || GOLD;
      farbe = fall > 0 ? mix(gold, A.braun || BRAUN, fall) : mix(VOLL, gold, farb);
      gelb = farb;
    }
    // (the last tenth hangs on until the tree is bare)
    return { phase: 'herbst', f, sichtbar: true, anteil: 1 - 0.9 * fall, farbe, gelb };
  }
  // what the kind's twigs wear on that day → { was, bild, voll, hell } | null: fruit trees bloom while their leaves are only coming (voll: this
  // share of the cards at least; hell: how bright they are, whatever the kind's tint)
  function bild(doy, art) {
    const d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      B = (BILDER[art] || []).find(b => d >= b.von && d < b.bis);
    if (!B) return null;
    const obst = B.bild === 'laub_bluete';
    return { was: B.was, bild: B.bild, voll: obst ? 0.92 : 0, hell: obst ? 0.92 : 0 };
  }
  // natur-baeume: what lies under the garden's trees (garden/baum_boden.js): the day on which the share u of a kind's leaves has fallen, and
  // how much of the bright litter and of the old brown one is there on a day (0…1)
  function fallTag(art, u) {
    const A = ARTEN[art] || {};
    return FALL0 - 8 + (A.herbst || 0) + u * (KAHL - FALL0 + 8);
  }
  function streu(doy) {
    const d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      zu = (a, b) => clamp01((d - a) / (b - a));
    return {
      // the bright leaves turn dull through December, the brown ones rot away until the end of March (d + 366: after New Year's Eve)
      frisch: d < 270 ? 0 : 1 - zu(330, 356),
      alt: d >= 270 ? zu(322, 350) : d <= 92 ? 1 - clamp01((d - 40) / 52) : 0,
    };
  }
  // garten-jahr: one tree of a kind, `tage` days ahead or behind – its colours on that day, kept within the kind's time in leaf
  function eigen(doy, art, tage) {
    const Z = zustand(doy, art);
    if (!Z.sichtbar || !tage) return Z;
    const A = (typeof art === 'string' ? ARTEN[art] : art) || {},
      d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      a0 = AUS0 + (A.aus || 0),
      k = KAHL + (A.herbst || 0);
    return zustand(Math.max(a0, Math.min(k - 1, d + Math.round(tage))), art);
  }
  // the factor on a tree's leaf colour (garden/laub_jahr.js, garden/dorf_jahr.js). A green picture takes the season's colour as it
  // is. The kit's yellow twig is its own autumn: its green tint fades as the colour turns, browner as the leaves fall
  function faktor(Z, komp) {
    if (!komp) return { f: Z.farbe.slice(), gruen: false };
    if (Z.phase === 'herbst') {
      const g = Z.gelb,
        br = 1 - Z.anteil;
      return {
        f: [
          (komp[0] + (1 - komp[0]) * g) * (1 - 0.18 * br),
          (komp[1] + (1 - komp[1]) * g) * (1 - 0.36 * br),
          (komp[2] + (1 - komp[2]) * g) * (1 - 0.4 * br),
        ],
        gruen: g < 0.5,
      };
    }
    return { f: [komp[0] * Z.farbe[0], komp[1] * Z.farbe[1], komp[2] * Z.farbe[2]], gruen: true };
  }
  // the light that turns a leaf picture of this mean colour (linear) into the grey-brown veil of a bare crown's twigs
  const schleier = mittel => REISIG.farbe.map((v, i) => Math.max(0.05, Math.min(4, v / Math.max(0.004, mittel[i]))));
  // garten-jahr: lawn and meadow. The blades (bewuchs) wear the season; the ground under and beyond them is an aerial photo and a
  // painted map of summer. Where that ground is green it goes towards the dull olive-brown of winter grass (the thatch between the
  // blades), at its own brightness: not at all from late April to mid-September (summer as it was), more and more through autumn,
  // all the way from December to early March, and back through March and April (the ground shader lets it come and go in patches).
  // (The blades' own winter colour is hardly different from the ground's summer green – measured, 16.12.2026 – so the colour is set
  // here: red a little over green, half the blue – tried at 1.25 / 0.98 / 0.5 first: from the Vogelblick that read as straw or sand.)
  const BODEN = { herbst: 263, winter: 335, lenz: 69, gruen: 115, ton: [1.15, 1.03, 0.55] };
  function boden(doy) {
    const d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      k =
        d >= BODEN.winter || d <= BODEN.lenz
          ? 1
          : d < BODEN.gruen
            ? 1 - (d - BODEN.lenz) / (BODEN.gruen - BODEN.lenz)
            : d <= BODEN.herbst
              ? 0
              : (d - BODEN.herbst) / (BODEN.winter - BODEN.herbst);
    return { k, ton: BODEN.ton.slice() };
  }
  // garten-jahr: reeds and bulrushes – green from late May to mid-September, straw by the end of October, standing pale through the
  // winter, the new shoots greening through May. Tender plants in pots: outside from the Ice Saints (15 May) until the first frosts
  // (early October in Ratscher's frost hollow), inside the rest of the year
  const SCHILF = { gelb: 258, stroh: 300, neu: 115, gruen: 150 },
    KUEBEL = { raus: 135, rein: 274 },
    // winter everywhere (E4.1): the dandelion by the pavilion blooms 1 April to 31 October (LOEWENZAHN.auf to LOEWENZAHN.zu);
    // the ferns brown from early October to mid-November (welk0..welk1) and are green again from early April – the colour
    // back by 30 April (treib0..treib1), the plant standing at full height by 20 May (hoehe1)
    LOEWENZAHN = { auf: 91, zu: 305 },
    FARN = { welk0: 274, welk1: 319, treib0: 100, treib1: 120, hoehe1: 140 };
  const tagOf = doy => ((Math.round(doy) - 1 + 366) % 366) + 1;
  function schilf(doy) {
    const d = tagOf(doy);
    if (d >= SCHILF.stroh || d < SCHILF.neu) return 1;
    if (d < SCHILF.gruen) return 1 - (d - SCHILF.neu) / (SCHILF.gruen - SCHILF.neu);
    if (d <= SCHILF.gelb) return 0;
    return (d - SCHILF.gelb) / (SCHILF.stroh - SCHILF.gelb);
  }
  const kuebel = doy => {
    const d = tagOf(doy);
    return d >= KUEBEL.raus && d < KUEBEL.rein;
  };
  // the dandelion by the pavilion: blooming (true) from 1 April to 31 October, the rest of the year only its flat leaves
  const loewenzahn = doy => {
    const d = tagOf(doy);
    return d >= LOEWENZAHN.auf && d < LOEWENZAHN.zu;
  };
  // the ferns by the pavilion: brown over the winter and laid down (0.35 of the summer height); in spring the colour comes
  // back first (the new fronds come out green by 30 April) while the plant stands up again (full height by 20 May)
  function farn(doy) {
    const d = tagOf(doy),
      n = 0.35; // laid down in winter: 0.35 of the summer height
    let braun;
    if (d >= FARN.welk0 && d <= FARN.welk1) braun = (d - FARN.welk0) / (FARN.welk1 - FARN.welk0);
    else if (d > FARN.welk1 || d < FARN.treib0) braun = 1;
    else if (d <= FARN.treib1) braun = 1 - (d - FARN.treib0) / (FARN.treib1 - FARN.treib0);
    else braun = 0;
    let hoehe;
    if (d >= FARN.welk0 && d <= FARN.welk1) hoehe = 1 - ((1 - n) * (d - FARN.welk0)) / (FARN.welk1 - FARN.welk0);
    else if (d > FARN.welk1 || d < FARN.treib0) hoehe = n;
    else if (d <= FARN.hoehe1) hoehe = n + ((1 - n) * (d - FARN.treib0)) / (FARN.hoehe1 - FARN.treib0);
    else hoehe = 1;
    return { braun, hoehe };
  }
  // a pixel of the yellow twig as a green one: the hue of a yellow or orange leaf (20°–75°) turned to leaf green, a little darker and
  // less saturated; brown bark (dark or dull) stays as it is
  function gruen(r, g, b) {
    const R = r / 255,
      G = g / 255,
      B = b / 255,
      mx = Math.max(R, G, B),
      mn = Math.min(R, G, B),
      l = (mx + mn) / 2,
      dd = mx - mn;
    if (dd < 0.08) return [r, g, b];
    const s = dd / (1 - Math.abs(2 * l - 1) || 1);
    let h = mx === R ? ((G - B) / dd + 6) % 6 : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4;
    h *= 60;
    if (h < 20 || h > 80 || s < 0.3 || l < 0.2) return [r, g, b];
    // orange leaves become the darker, yellow ones the lighter green
    const h2 = lerp(112, 92, clamp01((h - 28) / 40)),
      s2 = Math.min(0.62, s * 0.62),
      l2 = l * lerp(0.6, 0.72, clamp01((h - 28) / 40));
    const c = (1 - Math.abs(2 * l2 - 1)) * s2,
      x = c * (1 - Math.abs(((h2 / 60) % 2) - 1)),
      m = l2 - c / 2,
      q = h2 < 120 ? [x, c, 0] : [0, c, x];
    return [Math.round((q[0] + m) * 255), Math.round((q[1] + m) * 255), Math.round((q[2] + m) * 255)];
  }
  const doy = date => Math.floor((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  return {
    ARTEN,
    DORF,
    REISIG,
    KAHLREIS,
    BODEN,
    BILDER,
    bild,
    fallTag,
    streu,
    zustand,
    eigen,
    faktor,
    schleier,
    boden,
    schilf,
    kuebel,
    loewenzahn,
    farn,
    SCHILF,
    KUEBEL,
    LOEWENZAHN,
    FARN,
    gruen,
    doy,
    TAGE: { AUS0, AUS1, HERBST0, FALL0, KAHL },
  };
})();
