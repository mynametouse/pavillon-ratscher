// ===================== natur-haeuser: what the new houses are made of beside the kit's materials (HSTOFF, pure) =====================
// Recipes only: gb_3d.js mat() asks for a key and hands its tools over (photos, boards, plain colours). Every one of them is a material the
// garden has already – the painted boards, the oak, the linen, the wool in another tint –, so no new shader program comes with them.
//   HSTOFF.von(key, F)   F: the finish of the façade (GBKAT.FARBEN) → { k: the store's key, mach(w) → material } | null
export const HSTOFF = (() => {
  // the finish of a shutter or a door goes with the façade: white windows on paint, the wood's own tone on natural wood
  const LADEN = { natur: 0x8a6a48, honig: 0xe9e4d6, grau: 0x5f7f96, schwarz: 0xb5834f, rot: 0xefeadd, ocker: 0x6b7a5a, gruen: 0xe6dfc9, blau: 0xefeadd, weiss: 0x5f7f96 },
    TUER = { natur: 0x9c7447, honig: 0x6f4a26, grau: 0x4f6a72, schwarz: 0xb5834f, rot: 0x6f241c, ocker: 0x7a5528, gruen: 0xa67c4e, blau: 0x46627a, weiss: 0x5f7f96 };
  const S = {
    // painted boards
    laden: F => ({ k: 'laden:' + F.id, mach: w => w.boardMat(LADEN[F.id] ?? F.trim, 0.09, true, { wear: 0.1 }) }),
    tuerholz: F => ({ k: 'tuerholz:' + F.id, mach: w => w.boardMat(TUER[F.id] ?? F.trim, 0.12, true, { wear: 0.12 }) }),
    // oak gone grey outdoors: wheels, posts, pegs
    radholz: () => ({ k: 'radholz', mach: w => w.pbrMat('oak', { fallback: 0x8a7358, color: 0xb9a68c, nrm: 0.8, rough: 1.1 }) }),
    // cloth
    leinen: () => ({ k: 'leinen', mach: w => w.MAT.linen }),
    decke: () => ({ k: 'decke', mach: w => w.MAT.rust }),
    wolle: () => ({ k: 'wolle', mach: w => w.MAT.woolLight }),
    tuch_natur: () => ({ k: 'tuch_natur', mach: w => w.pbrMat('linen', { fallback: 0xe6dfce, color: 0xf2ebdc, nrm: 0.45 }) }),
    tuch_sand: () => ({ k: 'tuch_sand', mach: w => w.pbrMat('linen', { fallback: 0xc4ad84, color: 0xd6bf94, nrm: 0.45 }) }),
    tuch_oliv: () => ({ k: 'tuch_oliv', mach: w => w.pbrMat('linen', { fallback: 0x6f7550, color: 0x7f865c, nrm: 0.45 }) }),
    zier_blau: () => ({ k: 'zier_blau', mach: w => w.pbrMat('linen', { fallback: 0x3e5f8a, color: 0x4a70a4, nrm: 0.6 }) }),
    gurt: () => ({ k: 'gurt', mach: w => w.pbrMat('linen', { fallback: 0xb7a27c, color: 0xc2ab80, nrm: 0.8 }) }),
    seil: () => ({ k: 'seil', mach: w => w.P(0xb9a37c, { roughness: 1 }) }),
    // peeled ash poles and laths; the frame round a door
    stange: () => ({ k: 'stange', mach: w => w.pbrMat('larch', { fallback: 0xc9a877, color: 0xe2c79a, nrm: 0.5, rough: 0.8 }) }),
    rahmenholz: () => ({ k: 'rahmenholz', mach: w => w.pbrMat('larch', { fallback: 0xa67c4e, color: 0xc79a68, nrm: 0.7, rough: 0.8 }) }),
  };
  const von = (key, F) => (Object.prototype.hasOwnProperty.call(S, key) ? S[key](F) : null);
  return { von, schluessel: Object.keys(S) };
})();
