// ===================== the trees and shrubs of the south: how they grow (GBSUEDBAUM, data only) =====================
// More shapes for GBBAUMREIN.BAU (gbau/gb_baumart_rein.js, same form: preset, seed, hoch, look, mod(o, H) for the tree kit), with the leaves of gbau/gb_suedlaub_rein.js. What has no boughs at
// all – palms, prickly pear, agave – is built triangle by triangle: gbau/gb_suedform_rein.js.
export const GBSUEDBAUM = {
  BAU: {
    // an old olive: a short trunk as thick as it is furrowed, turned on itself, that soon parts into two or three; a loose crown with sky in it, silver at the tips
    olive: {
      preset: 'Oak Small',
      seed: 1306,
      hoch: 5,
      look: {
        knorrig: 0.5,
        fuss: 0,
        knoten: 3,
        moos: 0.15,
        flechte: 0.7,
        dicht: 1.1,
        dunkel: 0.6,
        innen: [0.9, 0.98, 1.06],
        aussen: [1.1, 1.08, 0.98],
        triebe: 0.04,
        trieb: [1.15, 1.16, 0.92],
      },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 3, 1: 8, 2: 4 },
          ende: { 0: 0.95 },
          angle: { 1: 42, 2: 44, 3: 46 },
          length: { 0: 11, 1: 17, 2: 10, 3: 4.5 },
          radius: { 0: 2.3, 1: 0.62, 2: 0.4, 3: 0.55 },
          sections: { 0: 10, 1: 8, 2: 4, 3: 2 },
          segments: { 0: 18, 1: 9, 2: 4, 3: 3 },
          start: { 1: 0.7, 2: 0.42, 3: 0.12 },
          taper: { 0: 0.3, 1: 0.7, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.1, 1: 0.24, 2: 0.2, 3: 0.14 },
          force: H.kraft(0.022, 0),
        });
        H.karten(o, 'sued_olive', 6, 4.4, 0.45, 0.1, 36);
        H.borke(o, 2, 1.1, 'oak', 0xc9c1b2);
      },
    },
    // lemon, orange: a short clean stem and a closed round crown that hangs almost to the ground
    zitrus: {
      preset: 'Oak Small',
      seed: 2207,
      hoch: 4,
      look: {
        fuss: 0.3,
        moos: 0.2,
        flechte: 0.3,
        dicht: 2.1,
        dunkel: 0.46,
        aussen: [1.14, 1.06, 0.8],
        triebe: 0.05,
        trieb: [1.24, 1.2, 0.8],
      },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 46, 1: 6 },
          ende: { 0: 0.9 },
          angle: { 1: 74, 2: 46 },
          length: { 0: 21, 1: 13.5, 2: 5 },
          radius: { 0: 0.95, 1: 0.34, 2: 0.55 },
          sections: { 0: 8, 1: 6, 2: 2 },
          segments: { 0: 8, 1: 4, 2: 3 },
          start: { 1: 0.36, 2: 0.36 },
          taper: { 0: 0.5, 1: 0.7, 2: 0.7 },
          gnarliness: { 0: 0.03, 1: 0.06, 2: 0.1 },
          force: H.kraft(0.012, 0),
        });
        H.karten(o, 'sued_zitrus', 5, 4.3, 0.3, 0.1);
        H.borke(o, 1.4, 1.2, 'birch', 0x8a8272);
      },
    },
    // the cypress of the cemeteries and the drives: a dark flame, closed from the ground to the tip
    zypresse: {
      preset: 'Pine Medium',
      seed: 51,
      hoch: 12,
      look: {
        dicht: 2.6,
        dunkel: 0.5,
        innen: [0.86, 0.97, 1.06],
        aussen: [1.12, 1.07, 0.84],
        moos: 0.1,
        fuss: 0.25,
        flechte: 0.2,
        gruppe: 0.05,
        streu: 0.1,
        triebe: 0.02,
      },
      mod(o, H) {
        H.borke(o, 1, 1, 'pine', 0xb0a89c);
        H.wuchs(o, {
          children: { 0: 168 },
          quirl: 7,
          haengen: 3,
          angle: { 1: 15 },
          length: { 0: 74, 1: 11 },
          radius: { 0: 1.05, 1: 0.2 },
          sections: { 0: 10, 1: 3 },
          segments: { 0: 8, 1: 3 },
          start: { 1: 0.012 },
          gnarliness: { 0: 0.006, 1: 0.03 },
          force: H.kraft(0.02),
        });
        H.karten(o, 'sued_zypresse', 4, 5, 0.25, 0.1, 14);
      },
    },
    // stone pine: a high bare trunk that parts like the ribs of an umbrella, and above it one wide flat dome
    pinie: {
      preset: 'Pine Medium',
      seed: 1818,
      hoch: 12,
      look: {
        flach: [0.6, 0.66],
        dicht: 1.9,
        dunkel: 0.44,
        innen: [0.86, 0.97, 1.02],
        aussen: [1.14, 1.08, 0.78],
        moos: 0,
        fuss: 0.3,
        flechte: 0.2,
      },
      mod(o, H) {
        o.type = 'deciduous';
        H.borke(o, 2, 1.1, 'pine', 0xd8b49a);
        H.wuchs(o, {
          levels: 2,
          children: { 0: 32, 1: 9 },
          ende: { 0: 0.7 },
          angle: { 1: 64, 2: 40 },
          length: { 0: 42, 1: 25, 2: 7.5 },
          radius: { 0: 1.5, 1: 0.36, 2: 0.42 },
          sections: { 0: 10, 1: 7, 2: 3 },
          segments: { 0: 10, 1: 5, 2: 3 },
          start: { 1: 0.84, 2: 0.4 },
          taper: { 0: 0.45, 1: 0.7, 2: 0.7 },
          gnarliness: { 0: 0.05, 1: 0.1, 2: 0.12 },
          force: H.kraft(0.016, 0),
        });
        H.karten(o, 'sued_pinie', 4, 4.6, 0.3, 0.3, 26);
      },
    },
    // almond: a low stem, an open vase of dark boughs, narrow leaves
    mandel: {
      preset: 'Oak Small',
      seed: 331,
      hoch: 5,
      look: { fuss: 0.5, moos: 0.2, flechte: 0.5, dicht: 1.1, knoten: 2, aussen: [1.12, 1.06, 0.8] },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 8, 1: 6, 2: 4 },
          angle: { 1: 46, 2: 40, 3: 42 },
          length: { 0: 8, 1: 21, 2: 10.5, 3: 5 },
          radius: { 0: 1.4, 1: 0.58, 2: 0.5, 3: 0.7 },
          sections: { 0: 5, 1: 7, 2: 4, 3: 2 },
          segments: { 0: 9, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.56, 2: 0.26, 3: 0.15 },
          taper: { 0: 0.4, 1: 0.75, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.07, 1: 0.14, 2: 0.14, 3: 0.1 },
          force: H.kraft(0.002, 0),
        });
        H.karten(o, 'laub_weide', 6, 3.8, 0.45, 0.05);
        H.borke(o, 2, 1, 'oak', 0x5c5048);
      },
    },
    // oleander: two dozen stiff stems out of the ground, leafy from the knee to the tip
    oleander: {
      preset: 'Bush 1',
      seed: 501,
      hoch: 3,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.7, dunkel: 0.46, flechte: 0.2 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 26, 1: 6 },
          ende: { 0: 0.9 },
          angle: { 1: 36, 2: 30 },
          length: { 0: 0.1, 1: 21, 2: 8 },
          radius: { 0: 0.5, 1: 0.7, 2: 0.6 },
          sections: { 0: 2, 1: 6, 2: 3 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.06 },
          gnarliness: { 0: 0.1, 1: 0.07, 2: 0.07 },
          force: H.kraft(0.008),
        });
        H.karten(o, 'sued_oleander', 4, 5.2, 0.35, 0.05, 22);
        H.borke(o, 0.5, 2, 'willow', 0x9a9484);
      },
    },
    // bougainvillea: long canes that climb what stands there and fall over its top, a fountain
    bougainvillea: {
      preset: 'Bush 1',
      seed: 188,
      hoch: 4,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.9, dunkel: 0.5, flechte: 0.2 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 20, 1: 9 },
          ende: { 0: 0.9 },
          angle: { 1: 26, 2: 54 },
          length: { 0: 0.1, 1: 27, 2: 7.5 },
          radius: { 0: 0.7, 1: 0.6, 2: 0.5 },
          sections: { 0: 2, 1: 9, 2: 3 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.06 },
          gnarliness: { 0: 0.1, 1: 0.1, 2: 0.12 },
          force: H.kraft(-0.009),
        });
        H.karten(o, 'sued_bougainlaub', 3, 5.2, 0.35, 0.1);
        H.borke(o, 0.6, 2, 'oak', 0x9c8a70);
      },
    },
  },
};
