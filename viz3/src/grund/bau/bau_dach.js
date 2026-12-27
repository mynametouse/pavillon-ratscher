// ===================== bau3d: roofs (BAUDACH, pure) =====================
//   BAUDACH.neu(haus { grundriss (counter-clockwise), dach, traufe, first, az, flaechen }, look) → D
//   D.oben(i) → [[t, z] …]   the upper edge of the wall over the i-th side of the outline: t metres from its beginning, z above the house's zero; two points with the same t: a step
//   D.hoehe(x, y) → height of the roof over a point (above the house's zero; NaN: none)     D.traufe, D.first     D.flaechen, D.kanten
//   D.male(N, { z0, fein })  puts the roof into a bag: skin, underside, boards, gutters, ridge, chimney, and the walls between two roofs of different height
export const BAUDACH = (() => {
  const STOFFE = { ziegel: { tex: 'rooftiles', kachel: [2.6, 2.6] } };
  function neu(d, L) {
    const P = d.grundriss,
      t = d.traufe || 3;
    return {
      traufe: t,
      first: d.first || t,
      flaechen: [],
      kanten: [],
      hoehe: () => t,
      oben(i) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        return [
          [0, t],
          [Math.hypot(b[0] - a[0], b[1] - a[1]), t],
        ];
      },
      male(N, { z0 }) {
        N.vieleck(
          L.dach.stoff,
          P.map(p => [p[0], p[1], z0 + t]),
          { farbe: L.dach.farbe }
        );
      },
    };
  }
  return { neu, STOFFE };
})();
