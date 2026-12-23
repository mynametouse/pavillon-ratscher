// ===================== natur-haeuser: what the new houses are made of beside the kit's materials (HSTOFF, pure) =====================
// Recipes only: gb_3d.js mat() asks for a key and hands its tools over (photos, boards, plain colours). Every one of them is a material the
// garden has already – the painted boards, the oak, the linen, the wool in another tint –, so no new shader program comes with them.
//   HSTOFF.von(key, F)   F: the finish of the façade (GBKAT.FARBEN) → { k: the store's key, mach(w) → material } | null
import { HBUNT } from './gb_haus_bunt.js';
export const HSTOFF = (() => {
  // the one picture of everything small (gb_haus_bunt.js), painted when the first house with it is drawn
  let BILD = null;
  const bild = w => {
    if (BILD) return BILD;
    BILD = new w.THREE.CanvasTexture(HBUNT.malen(document));
    BILD.colorSpace = w.THREE.SRGBColorSpace;
    BILD.anisotropy = 4;
    return BILD;
  };
  // the finish of a shutter or a door goes with the façade: white windows on paint, the wood's own tone on natural wood
  const LADEN = {
      natur: 0x8a6a48,
      honig: 0xe9e4d6,
      grau: 0x5f7f96,
      schwarz: 0xb5834f,
      rot: 0xefeadd,
      ocker: 0x6b7a5a,
      gruen: 0xe6dfc9,
      blau: 0xefeadd,
      weiss: 0x5f7f96,
    },
    TUER = {
      natur: 0x9c7447,
      honig: 0x6f4a26,
      grau: 0x4f6a72,
      schwarz: 0xb5834f,
      rot: 0x6f241c,
      ocker: 0x7a5528,
      gruen: 0xa67c4e,
      blau: 0x46627a,
      weiss: 0x5f7f96,
    };
  const S = {
    // painted boards
    laden: F => ({ k: 'laden:' + F.id, mach: w => w.boardMat(LADEN[F.id] ?? F.trim, 0.09, true, { wear: 0.1 }) }),
    tuerholz: F => ({ k: 'tuerholz:' + F.id, mach: w => w.boardMat(TUER[F.id] ?? F.trim, 0.12, true, { wear: 0.12 }) }),
    // oak gone grey outdoors: wheels, posts, pegs
    radholz: () => ({
      k: 'radholz',
      mach: w => w.pbrMat('oak', { fallback: 0x8a7358, color: 0xb9a68c, nrm: 0.8, rough: 1.1 }),
    }),
    // everything small in the colours and patterns of one picture: dull, and glazed or polished
    bunt: () => ({ k: 'bunt', mach: w => w.P(0xffffff, { map: bild(w), roughness: 0.92 }) }),
    glanz: () => ({ k: 'glanz', mach: w => w.P(0xffffff, { map: bild(w), roughness: 0.32 }) }),
    // … and the same two for what stands outdoors: a net of its own, the same material
    buntaus: () => S.bunt(),
    glanzaus: () => S.glanz(),
    // what shines in the evening: flames, bulbs, the inside of a shade (gb_haus_schein.js lets it follow the day)
    leucht: () => ({
      k: 'leucht',
      mach: w => w.P(0xffe6b8, { emissive: 0xffa04a, emissiveIntensity: 0.12, roughness: 0.6 }),
    }),
    // dark timber, screens of paper, shingles split from wood gone grey
    dunkelholz: () => ({
      k: 'dunkelholz',
      mach: w => w.pbrMat('larch', { fallback: 0x5d4029, color: 0x7c5738, nrm: 0.7, rough: 0.8 }),
    }),
    papierwand: () => ({
      k: 'papierwand',
      mach: w => w.P(0xf3ebd8, { emissive: 0xffb066, emissiveIntensity: 0.05, roughness: 1 }),
    }),
    holzschindel: () => ({
      k: 'holzschindel',
      mach: w => w.boardMat(0x8b8071, 0.13, true, { wear: 0.2, photo: 'weatherwood', rough: 0.95 }),
    }),
    // peeled round timber, clay plaster, reed
    rundholz: () => ({
      k: 'rundholz',
      mach: w => w.pbrMat('larch', { fallback: 0xb98d5c, color: 0xd6ab78, nrm: 0.9, rough: 0.85, tile: [0.9, 1.8] }),
    }),
    lehm: () => ({
      k: 'lehm',
      mach: w => w.pbrMat('clay', { fallback: 0xd0ab7c, color: 0xe3bb8c, nrm: 1.1, rough: 1 }),
    }),
    lehminnen: () => ({
      k: 'lehminnen',
      mach: w => w.dimIndoor(w.pbrMat('clay', { fallback: 0xe6d3b4, color: 0xf1dcbc, nrm: 0.8, rough: 1 }), 0.62, 0.5),
    }),
    reet: () => ({
      k: 'reet',
      mach: w => w.pbrMat('bark', { fallback: 0x9c8658, color: 0xd9bf84, nrm: 0.8, rough: 1.1, tile: [0.3, 0.9] }),
    }),
    // cloth
    leinen: () => ({ k: 'leinen', mach: w => w.MAT.linen }),
    decke: () => ({ k: 'decke', mach: w => w.MAT.rust }),
    wolle: () => ({ k: 'wolle', mach: w => w.MAT.woolLight }),
    tuch_natur: () => ({
      k: 'tuch_natur',
      mach: w => w.pbrMat('linen', { fallback: 0xe6dfce, color: 0xf2ebdc, nrm: 0.45 }),
    }),
    tuch_sand: () => ({
      k: 'tuch_sand',
      mach: w => w.pbrMat('linen', { fallback: 0xc4ad84, color: 0xd6bf94, nrm: 0.45 }),
    }),
    tuch_oliv: () => ({
      k: 'tuch_oliv',
      mach: w => w.pbrMat('linen', { fallback: 0x6f7550, color: 0x7f865c, nrm: 0.45 }),
    }),
    zier_blau: () => ({
      k: 'zier_blau',
      mach: w => w.pbrMat('linen', { fallback: 0x3e5f8a, color: 0x4a70a4, nrm: 0.6 }),
    }),
    // v25-drinnen: the floor inside, oiled boards and ones left as they are – honey-coloured: only sun and rain turn wood grey (the same two numbers as the
    // rooms' other linings, gb_innen_mat.js: no program of their own)
    diele_oel: () => ({
      k: 'diele_oel',
      mach: w =>
        w.dimIndoor(
          w.pbrMat('larch', { fallback: 0xb5814f, color: 0xe8c5a2, tile: [1.2, 1.2], nrm: 0.5, rough: 0.6 }),
          0.9,
          0.85
        ),
    }),
    // … and the sauna's wood, which years of steam and heat have turned to honey (the lead, 23.12.2026: „Holz darf dort honigfarben und dunkler sein“)
    saunaholz: () => ({
      k: 'saunaholz',
      mach: w => {
        const m = w.pbrMat('larch', { fallback: 0xc99a5c, tile: [0.9, 1.8], nrm: 0.7, rough: 0.85 });
        m.color.setRGB(1.3, 1.02, 0.62); // (the photo is of red larch)
        return w.dimIndoor(m, 0.9, 0.85);
      },
    }),
    diele_hell: () => ({
      k: 'diele_hell',
      mach: w =>
        w.dimIndoor(
          w.pbrMat('larch', { fallback: 0xc3a27a, color: 0xf3dabc, tile: [1.2, 1.2], nrm: 0.6, rough: 0.92 }),
          0.9,
          0.85
        ),
    }),
    gurt: () => ({ k: 'gurt', mach: w => w.pbrMat('linen', { fallback: 0xb7a27c, color: 0xc2ab80, nrm: 0.8 }) }),
    seil: () => ({ k: 'seil', mach: w => w.P(0xb9a37c, { roughness: 1 }) }),
    // peeled ash poles and laths; the frame round a door
    stange: () => ({
      k: 'stange',
      mach: w => w.pbrMat('larch', { fallback: 0xc9a877, color: 0xe2c79a, nrm: 0.5, rough: 0.8 }),
    }),
    rahmenholz: () => ({
      k: 'rahmenholz',
      mach: w => w.pbrMat('larch', { fallback: 0xa67c4e, color: 0xc79a68, nrm: 0.7, rough: 0.8 }),
    }),
  };
  const von = (key, F) => (Object.prototype.hasOwnProperty.call(S, key) ? S[key](F) : null);
  // bunt: is it painted from that picture (v26-fluss: gb_3d.js has it painted ahead)
  return { von, schluessel: Object.keys(S), bunt: k => k === 'bunt' || k === 'glanz' };
})();
