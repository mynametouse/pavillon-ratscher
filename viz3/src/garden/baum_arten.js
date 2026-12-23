// ===================== natur-baeume (22.12.2026): the garden's kinds of trees and shrubs (BAUMARTEN) =====================
// What garden/trees.js builds with the tree kit (eztree): per kind a preset, a seed, what is changed of it, the tint on its leaf picture and its
// look (garden/baum_krone.js STANDARD: how it takes the light). Data only, no page – the unit test and the sketches build the same trees in node.
// The crowns are cards with a picture of a whole spray of leaves each ('laub_…', tools/garten/baum_blatt.mjs): fewer, larger cards than the kit's
// single twigs, leaves as large as they are in reality.
//   BAUMARTEN.LISTE            [{ key, preset, seed, tint, hoch: as high as it grows here (m), mod(options), look }]
//   BAUMARTEN.PLANER           the planner's own kinds in the same leaves: { key: mod(options) } (garden/trees.js buildTreeKind)
//   BAUMARTEN.karten(o, …)     the leaf cards of a kind: picture, how many a twig, how large, how different
//   BAUMARTEN.wuchs(o, B)      its boughs: the kit's options of its branch levels
//   BAUMARTEN.viertel(geo, i)  its cards show a quarter of the picture (a kind's own: viertel)
// oakA, oakB, ash, aspen and pine are the village's and the towns' trees too (world/ratscher.js …), bushA to bushD the hedge: hazel, elder,
// hawthorn, dog rose.
export const BAUMARTEN = (() => {
  const karten = (o, art, n, gr, streu = 0.5, start, winkel) => {
      o.leaves.type = art;
      o.leaves.count = n;
      o.leaves.size = gr;
      o.leaves.sizeVariance = streu;
      if (start != null) o.leaves.start = start;
      if (winkel != null) o.leaves.angle = winkel;
    },
    wuchs = (o, B) => {
      for (const k in B)
        if (B[k] && typeof B[k] === 'object') o.branch[k] = Object.assign(o.branch[k] || {}, B[k]);
        else o.branch[k] = B[k];
    },
    // the bark: which, how often its picture goes round the trunk and how many sections of the trunk it spans (a picture is about a metre), its tint
    borke = (o, x, y, typ, ton) => {
      o.bark.textureScale = { x, y };
      if (typ) o.bark.type = typ;
      if (ton != null) o.bark.tint = ton;
    },
    // > 0: the twigs reach up, < 0: they hang; stamm: the share of it that the trunk feels
    kraft = (v, stamm = 1) => ({ direction: { x: 0, y: 1, z: 0 }, strength: v, stamm });
  // the cards of a kind whose spray is a quarter of a picture (0, 1 above, 2, 3 below – tools/garten/baum_blatt.mjs HECKE)
  const viertel = (geo, i) => {
    const U = geo.attributes.uv;
    for (let k = 0; k < U.count; k++)
      U.setXY(k, (0.01 + 0.98 * U.getX(k) + (i % 2)) / 2, (0.01 + 0.98 * U.getY(k) + (i < 2 ? 1 : 0)) / 2);
    return geo;
  };
  const LISTE = [
    {
      key: 'oakA',
      preset: 'Oak Medium',
      seed: 1201,
      tint: 0xe6efc4,
      hoch: 10,
      look: { knoten: 2 },
      mod: o => {
        borke(o, 2, 0.9);
        karten(o, 'laub_eiche', 9, 3.8);
        o.leaves.kahl = 0.03;
      },
    },
    {
      key: 'oakB',
      preset: 'Oak Medium',
      seed: 77,
      tint: 0xd4e4c0,
      hoch: 10,
      look: { knoten: 2 },
      mod: o => {
        borke(o, 2, 0.9);
        karten(o, 'laub_eiche', 9, 3.8);
        o.leaves.kahl = 0.03;
      },
    },
    {
      key: 'ash',
      preset: 'Ash Medium',
      seed: 4242,
      tint: 0xeaf2c6,
      hoch: 12,
      look: { knoten: 1 },
      mod: o => {
        borke(o, 2.5, 1.2);
        karten(o, 'laub_esche', 9, 4.4);
        o.leaves.kahl = 0.05;
      },
    },
    // (the yellow spray: garden/laub_jahr.js and the village tint it through the year)
    {
      key: 'aspen',
      preset: 'Aspen Medium',
      seed: 911,
      tint: 0xf0f2d8,
      hoch: 11,
      mod: o => karten(o, 'laub_aspen_color', 10, 3.7),
    },
    // birch: a slender white stem to the top, fine boughs that rise, twigs that hang from them like a curtain, small light leaves
    {
      key: 'birke',
      preset: 'Aspen Medium',
      seed: 808,
      tint: 0xf4f6cc,
      hoch: 12.5,
      look: { dicht: 1.0, dunkel: 0.58, aussen: [1.16, 1.06, 0.7], karte: 0.26, moos: 0.35, fuss: 0.4, flechte: 0.15 },
      mod: o => {
        wuchs(o, {
          levels: 3,
          children: { 0: 21, 1: 4, 2: 2 },
          angle: { 1: 38, 2: 42, 3: 44 },
          length: { 0: 50, 1: 7.6, 2: 5, 3: 5.4 },
          radius: { 0: 0.78, 1: 0.4, 2: 0.56, 3: 0.55 },
          sections: { 0: 12, 1: 5, 2: 4, 3: 3 },
          segments: { 0: 9, 1: 5, 2: 3, 3: 3 },
          start: { 1: 0.3, 2: 0.25, 3: 0.12 },
          taper: { 0: 0.78, 1: 0.7, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.03, 1: 0.08, 2: 0.07, 3: 0.04 },
          force: kraft(-0.034, -0.25),
        });
        karten(o, 'laub_birke', 3, 4.6, 0.4, 0.05, 14);
        o.leaves.kahl = 0.03;
      },
    },
    // the big cherry at the south end: a short stem, strong boughs, a round spreading crown; bark with rings
    {
      key: 'kirsche',
      preset: 'Oak Medium',
      seed: 4711,
      tint: 0xdce9bc,
      hoch: 10.5,
      look: { aussen: [1.12, 1.05, 0.66], fuss: 0.7, moos: 0.7, knoten: 2 },
      mod: o => {
        wuchs(o, {
          children: { 0: 7, 1: 5, 2: 3 },
          angle: { 1: 56, 2: 50, 3: 40 },
          length: { 0: 24, 1: 17, 2: 12, 3: 7 },
          radius: { 0: 1.5, 1: 0.72, 2: 0.66, 3: 1 },
          sections: { 0: 8, 1: 7, 2: 4, 3: 2 },
          segments: { 0: 10, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.42, 2: 0.18, 3: 0.12 },
          gnarliness: { 0: 0.05, 1: 0.12, 2: 0.12, 3: 0.09 },
          force: kraft(0.006),
        });
        karten(o, 'laub_rund', 8, 3.8, 0.5, 0.05);
        o.leaves.kahl = 0.06;
        borke(o, 2, 0.8, 'birch', 0x7c6456);
      },
    },
    // the old apple trees are a model's trunk with a crown grown on its boughs (garden/baum_apfel.js); this kind stands in without the model,
    // and lends its leaves
    {
      key: 'apple',
      preset: 'Oak Small',
      seed: 3131,
      tint: 0xe8f0d0,
      hoch: 5.5,
      look: { aussen: [1.12, 1.05, 0.7], moos: 0.9 },
      mod: o => {
        wuchs(o, {
          angle: { 1: 62, 2: 56, 3: 48 },
          gnarliness: { 0: 0.12, 1: 0.2, 2: 0.2, 3: 0.12 },
        });
        karten(o, 'laub_rund', 11, 3, 0.6);
        o.leaves.kahl = 0.06;
        borke(o, 2, 2, 'willow');
      },
    },
    // a willow by the brook: several crooked limbs from a low head, rods that hang, narrow grey-green leaves
    {
      key: 'weide',
      preset: 'Ash Medium',
      seed: 99,
      tint: 0xf0f4d4,
      hoch: 6.5,
      look: { dicht: 1.0, dunkel: 0.6, aussen: [1.12, 1.06, 0.74], karte: 0.2, moos: 0.8, fuss: 0.7, knoten: 3 },
      mod: o => {
        wuchs(o, {
          levels: 3,
          children: { 0: 9, 1: 5, 2: 2 },
          angle: { 1: 42, 2: 50, 3: 40 },
          length: { 0: 17, 1: 15, 2: 11, 3: 12 },
          radius: { 0: 1.7, 1: 0.55, 2: 0.55, 3: 0.6 },
          sections: { 0: 8, 1: 7, 2: 5, 3: 4 },
          segments: { 0: 10, 1: 5, 2: 3, 3: 3 },
          start: { 1: 0.5, 2: 0.3, 3: 0.2 },
          taper: { 0: 0.5, 1: 0.6, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.06, 1: 0.14, 2: 0.08, 3: 0.03 },
          force: kraft(-0.045, 0),
        });
        karten(o, 'laub_weide', 5, 7, 0.4, 0, 14);
        o.leaves.kahl = 0.04;
        borke(o, 2, 3, 'willow');
      },
    },
    // spruce: a straight stem, boughs in storeys – those at the top reach up, those at the foot hang –, short twigs hanging from them
    {
      key: 'pine',
      preset: 'Pine Medium',
      seed: 555,
      tint: 0xc4d4bc,
      hoch: 12,
      look: {
        dicht: 1.2,
        dunkel: 0.48,
        innen: [0.84, 0.95, 1.06],
        aussen: [1.1, 1.08, 0.84],
        triebe: 0.12,
        moos: 0.4,
        fuss: 0.3,
        hell: 1.06,
      },
      mod: o => {
        borke(o, 1.5, 1);
        wuchs(o, {
          children: { 0: 98 },
          quirl: 6,
          haengen: -26,
          angle: { 1: 88 },
          length: { 0: 50, 1: 13 },
          radius: { 0: 1.05, 1: 0.3 },
          sections: { 0: 12, 1: 6 },
          segments: { 0: 8, 1: 4 },
          start: { 1: 0.08 },
          gnarliness: { 0: 0.02, 1: 0.05 },
          force: kraft(-0.004),
        });
        karten(o, 'pine', 13, 3.6, 0.35, 0.1, 46);
        o.leaves.kahl = 0.03;
      },
    },
    // the one tall, wide alder behind the washhouse (photos 7210, 7224, 7236 of 26.10.2026): a dense oval crown on a straight stem – built
    // like the Dorflinde (world/village_props.js) from the large oak, more upright
    {
      key: 'alder',
      preset: 'Oak Large',
      seed: 2026,
      tint: 0xdcebc6,
      hoch: 17,
      look: { fuss: 0.7, moos: 0.8, knoten: 2 },
      mod: o => {
        borke(o, 3, 1);
        wuchs(o, {
          angle: { 1: 50, 2: 40, 3: 32 },
          children: { 0: 13, 1: 6, 2: 4 },
          start: { 1: 0.24 },
          gnarliness: { 1: 0.05 },
        });
        karten(o, 'laub_rund', 7, 5.5, 0.45, 0);
        o.leaves.kahl = 0.04;
      },
    },
    // ---- the hedge belts round the garden (photos 26.10.2026)
    // hazel: many stems from the ground, broad round leaves from low down
    {
      key: 'bushA',
      viertel: 0,
      preset: 'Bush 1',
      seed: 501,
      tint: 0xe2ecc2,
      hoch: 3.8,
      look: { fuss: 0, moos: 0.5 },
      mod: o => {
        borke(o, 0.5, 2);
        wuchs(o, {
          levels: 2,
          children: { 0: 11, 1: 4 },
          angle: { 1: 24, 2: 46 },
          length: { 0: 0.1, 1: 22, 2: 9 },
          radius: { 0: 0.55, 1: 0.8, 2: 0.6 },
          sections: { 0: 2, 1: 5, 2: 3 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.18 },
          gnarliness: { 0: 0.1, 1: 0.09, 2: 0.12 },
          force: kraft(-0.02),
        });
        karten(o, 'laub_hecke', 4, 6.2, 0.45, 0.1);
      },
    },
    // elder: arching shoots, a wide loose bush, feathered leaves
    {
      key: 'bushB',
      viertel: 1,
      preset: 'Bush 1',
      seed: 733,
      tint: 0xdcebc4,
      hoch: 3.4,
      look: { fuss: 0, moos: 0.6 },
      mod: o => {
        borke(o, 0.5, 2);
        wuchs(o, {
          levels: 2,
          children: { 0: 8, 1: 5 },
          angle: { 1: 30, 2: 54 },
          length: { 0: 0.1, 1: 20, 2: 9.5 },
          radius: { 0: 0.65, 1: 0.8, 2: 0.6 },
          sections: { 0: 2, 1: 6, 2: 3 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.22 },
          gnarliness: { 0: 0.1, 1: 0.14, 2: 0.12 },
          force: kraft(-0.035),
        });
        karten(o, 'laub_hecke', 4, 7, 0.45, 0.1);
        o.leaves.kahl = 0.06;
      },
    },
    // hawthorn: dense and twiggy, small dark leaves, a crooked stem or two
    {
      key: 'bushC',
      viertel: 3,
      preset: 'Bush 1',
      seed: 1311,
      tint: 0xd8e6bc,
      hoch: 3.6,
      look: { fuss: 0, dicht: 1.8, dunkel: 0.5, moos: 0.6 },
      mod: o => {
        borke(o, 0.5, 2);
        wuchs(o, {
          levels: 3,
          children: { 0: 5, 1: 5, 2: 2 },
          angle: { 1: 30, 2: 58, 3: 50 },
          length: { 0: 0.1, 1: 19, 2: 8, 3: 4.5 },
          radius: { 0: 0.75, 1: 0.85, 2: 0.6, 3: 0.6 },
          sections: { 0: 2, 1: 7, 2: 4, 3: 2 },
          segments: { 0: 4, 1: 5, 2: 3, 3: 3 },
          start: { 1: 0.3, 2: 0.14, 3: 0.2 },
          gnarliness: { 0: 0.1, 1: 0.2, 2: 0.2, 3: 0.2 },
          force: kraft(-0.006),
        });
        karten(o, 'laub_hecke', 3, 4.6, 0.45, 0.1);
        o.leaves.kahl = 0.06;
      },
    },
    // dog rose: low, long arching shoots
    {
      key: 'bushD',
      viertel: 2,
      preset: 'Bush 1',
      seed: 88,
      tint: 0xe4efc8,
      hoch: 2.2,
      look: { fuss: 0, moos: 0 },
      mod: o => {
        borke(o, 0.5, 2);
        wuchs(o, {
          levels: 2,
          children: { 0: 12, 1: 3 },
          angle: { 1: 38, 2: 50 },
          length: { 0: 0.1, 1: 19, 2: 7 },
          radius: { 0: 0.4, 1: 0.7, 2: 0.6 },
          sections: { 0: 2, 1: 7, 2: 3 },
          segments: { 0: 4, 1: 3, 2: 3 },
          start: { 1: 0.3, 2: 0.2 },
          gnarliness: { 0: 0.1, 1: 0.1, 2: 0.14 },
          force: kraft(-0.05),
        });
        karten(o, 'laub_hecke', 4, 5, 0.45, 0.1);
      },
    },
  ];
  // what is planted in the planner (gplan/gplan_3d.js builds its fruit tree and its two bushes from presets of its own) wears the same sprays of
  // leaves as the garden's trees: key → what is changed of its options
  const PLANER = {
    'gp-obst': o => {
      karten(o, 'laub_rund', 9, 3, 0.55, 0);
      o.leaves.kahl = 0.03;
      borke(o, 2, 2);
    },
    'gp-busch1': o => {
      karten(o, 'laub_esche', 8, 3.7, 0.6);
      borke(o, 0.5, 2);
    },
    'gp-busch2': o => {
      karten(o, 'laub_rund', 7, 4.1, 0.6);
      borke(o, 0.5, 2);
    },
  };
  return { LISTE, PLANER, karten, wuchs, viertel, borke, kraft }; // (v27-arten: borke, kraft for gbau/gb_baumart_rein.js)
})();
