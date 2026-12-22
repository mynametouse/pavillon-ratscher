// ===================== natur-baeume (22.12.2026): the garden's kinds of trees and shrubs (BAUMARTEN) =====================
// What garden/trees.js builds with the tree kit (eztree): per kind a preset, a seed, what is changed of it, the tint on its leaf picture and its
// look (garden/baum_krone.js STANDARD: how it takes the light). Data only, no page – the unit test and the sketches build the same trees in node.
// The crowns are cards with a picture of a whole spray of leaves each ('laub_…', tools/garten/baum_blatt.mjs): fewer, larger cards than the kit's
// single twigs, leaves as large as they are in reality.
//   BAUMARTEN.LISTE            [{ key, preset, seed, tint, mod(options), look }]
//   BAUMARTEN.karten(o, …)     the leaf cards of a kind: picture, how many a twig, how large, how different
export const BAUMARTEN = (() => {
  const karten = (o, art, n, gr, streu = 0.5, start) => {
    o.leaves.type = art;
    o.leaves.count = n;
    o.leaves.size = gr;
    o.leaves.sizeVariance = streu;
    if (start != null) o.leaves.start = start;
  };
  const LISTE = [
    { key: 'oakA', preset: 'Oak Medium', seed: 1201, tint: 0xe6efc4, mod: o => karten(o, 'laub_eiche', 9, 3.8) },
    { key: 'oakB', preset: 'Oak Medium', seed: 77, tint: 0xd4e4c0, mod: o => karten(o, 'laub_eiche', 9, 3.8) },
    { key: 'ash', preset: 'Ash Medium', seed: 4242, tint: 0xeaf2c6, mod: o => karten(o, 'laub_esche', 9, 4.4) },
    // (the yellow spray: garden/laub_jahr.js and the village tint it through the year)
    {
      key: 'aspen',
      preset: 'Aspen Medium',
      seed: 911,
      tint: 0xf0f2d8,
      mod: o => karten(o, 'laub_aspen_color', 10, 3.7),
    },
    {
      key: 'apple',
      preset: 'Oak Small',
      seed: 3131,
      tint: 0xe8f0d0,
      mod: o => {
        o.branch.angle['1'] = 62;
        karten(o, 'laub_rund', 11, 3, 0.6);
        o.bark.type = 'willow';
      },
    },
    { key: 'pine', preset: 'Pine Medium', seed: 555, tint: 0xffffff },
    // the one tall, wide alder behind the washhouse (photos 7210, 7224, 7236 of 26.10.2026): a dense oval crown on a straight stem – built
    // like the Dorflinde (world/village_props.js) from the large oak, more upright
    {
      key: 'alder',
      preset: 'Oak Large',
      seed: 2026,
      tint: 0xd0e2b2,
      mod: o => {
        Object.assign(o.branch.angle, { 1: 50, 2: 40, 3: 32 });
        Object.assign(o.branch.children, { 0: 12, 1: 6, 2: 4 });
        o.branch.start['1'] = 0.24;
        o.branch.gnarliness['1'] = 0.05;
        karten(o, 'laub_rund', 12, 5.2, 0.45, 0);
      },
    },
    // the hedge belts round the garden (photos 26.10.2026): hazel, field maple, elder – two bush shapes
    { key: 'bushA', preset: 'Bush 1', seed: 501, tint: 0xe6efc4, mod: o => karten(o, 'laub_esche', 8, 3.7, 0.6) },
    { key: 'bushB', preset: 'Bush 2', seed: 77, tint: 0xf0f2d8, mod: o => karten(o, 'laub_aspen_color', 7, 4.1, 0.6) },
  ];
  return { LISTE, karten };
})();
