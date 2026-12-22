// ===================== echt-bauen: a winter garden at a gable, as a carpenter would fit it (GBWG, pure) =====================
// Falko, 22.12.2026: „Ein Wintergarten … darf nicht durchs Dach ragen, sondern muss so angebaut werden, … dass er auch real gebaut werden
// könnte.“ At a gable there is room for a saddle roof of the house's own pitch: its ridge lies under the house's ridge, its slopes run
// parallel to the verge boards and stay below them. Nothing of the house is cut, and its overhang keeps the joint at the wall dry.
//   GBWG.passt(wirt, w, d)  → { z, tan, mitte, seite, w } | null   whether it fits: z the highest point its roof's skin may have (over the
//                             ground), tan the slope, mitte / seite the clear height over the floor in the middle / at the side walls
//   GBWG.baue(K, T0, o)     → what GBBAU.build returns, with B.werk() – the WERKPLAN (docs/plans/auftraege/echt-bauen.md) | null
// wirt: the house's shape at that wall in the frame of the winter garden (x along the wall, z over the ground), gbau/gb_passung.js.
export const GBWG = (() => {
  const LUFT = 0.08, // between the house's verge and the new roof's skin
    HAUT = 0.05, // covering with its bars
    SPARREN = 0.12,
    PFETTE = 0.16,
    RAEHM = 0.12,
    KERVE = 0.02, // the rafters' notch over a purlin
    BODEN = 0.12, // the floor over the ground: level with the house's slab
    UEB = 0.18; // the eaves' overhang
  const MITTE = 2.1, // clear height under the ridge purlin, at least
    SEITE = 1.55; // … at the side walls (plants and benches stand there)
  function passt(wirt, w) {
    const f = wirt && wirt.art === 'giebel' && wirt.first;
    if (!f || !(f.tan > 0.15)) return null;
    const cos = Math.cos(Math.atan(f.tan));
    for (let b = w; b >= 2.4 - 1e-9; b = Math.round((b - 0.1) * 100) / 100) {
      let z = f.z - LUFT;
      for (const [x, uk] of wirt.uk)
        if (Math.abs(x - f.x) <= b / 2 + UEB + 0.02) z = Math.min(z, uk - LUFT + f.tan * Math.abs(x - f.x));
      const innen = z - (HAUT + SPARREN) / cos, // the rafters' underside at the ridge
        mitte = innen + KERVE - PFETTE - BODEN,
        seite = innen - f.tan * (b / 2 - 0.05) + KERVE - RAEHM - BODEN;
      if (mitte >= MITTE && seite >= SEITE) return { z, tan: f.tan, mitte, seite, w: b };
    }
    return null;
  }
  function baue() {
    return null;
  }
  return { passt, baue, MASS: { LUFT, HAUT, SPARREN, PFETTE, RAEHM, KERVE, BODEN, UEB } };
})();
if (typeof window !== 'undefined') window.GBWG = GBWG;
