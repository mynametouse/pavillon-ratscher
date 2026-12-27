// ===================== bau3d: walls with windows and doors (BAUWAND, pure) =====================
//   BAUWAND.baue(N, { P: outline (counter-clockwise), boden(x, y): the ground (absolute), z0: the house's zero (absolute), oben(i): upper edge of wall i above z0 (bau_dach.js),
//     traufe, first (above z0), look (bau_look.js), fein })   puts the walls of a house into the bag N, from under the ground up to the roof
export const BAUWAND = (() => {
  const STOFFE = { putz: { tex: 'plaster_ext', kachel: [2, 2] } };
  function baue(N, { P, boden, z0, oben, look }) {
    const tief = Math.min(...P.map(p => boden(p[0], p[1]))) - 0.6;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        O = oben(i),
        p = (t, z) => [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l, z];
      for (let k = 0; k + 1 < O.length; k++)
        N.viereck(
          look.wand.stoff,
          p(O[k][0], tief),
          p(O[k + 1][0], tief),
          p(O[k + 1][0], z0 + O[k + 1][1]),
          p(O[k][0], z0 + O[k][1]),
          { farbe: look.wand.farbe }
        );
    }
  }
  return { baue, STOFFE };
})();
