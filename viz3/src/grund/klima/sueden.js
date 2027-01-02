// ===================== planer: the year of the grass where the summers are dry (SUEDEN, pure) =====================
// The model has learnt its year in Thuringia: grass is green from May to September and dull in winter. Round the Mediterranean it is the other way round: the rain falls from October to April, at
// Christmas the meadows are green, in June they are straw. Nothing new is drawn for that. Grass, flowers and fields stand there as they do here on another day of the year (tag), and the ground
// takes the colour of straw (boden). Who asks: planer/naht.py for the ground and the blades, ferne/ferne_rein.js for the land to the horizon. Trees and shrubs keep their own year.
//   SUEDEN.hier(packet) → are the summers dry there? By the rain of June, July and August (klima.regen), without it by the place. packet: globalThis.GRUNDSTUECK if none is given
//   SUEDEN.tag(day of the year, packet) → the day of our year on which grass looks as it does there today. Where the summers are not dry: the same day, untouched
//   SUEDEN.boden(day, packet) → { k, ton } as LAUBREIN.boden (garden/laub_jahr_rein.js): how far the ground has left its green, and for which colour. null: ask LAUBREIN as everywhere
export const SUEDEN = (() => {
  const TROCKEN = 90, // mm from June to August. Palermo has 43, the driest places in Germany 150
    HOCH = 0.035, // days later for every metre above the sea, in spring and early summer
    STROH = [1.25, 0.975, 0.445], // the colour of a dry meadow at brightness 1, linear
    // day there → day here. In the last days of October the new green comes up: from there on it is spring
    JAHR = [[1, 114], [45, 122], [85, 142], [115, 165], [135, 196], [155, 224], [297, 232]], // prettier-ignore
    NEU = [[298, 104], [366, 114]]; // prettier-ignore
  const zu = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function hier(P = globalThis.GRUNDSTUECK) {
    const R = P && P.klima && P.klima.regen,
      { land, lat } = (P && P.ort) || {};
    if (Array.isArray(R) && R.length === 12) return R[5] + R[6] + R[7] < TROCKEN;
    return land === 'IT' && lat < 41.5;
  }
  function stelle(L, d, spaet = () => 0) {
    const X = L.map(([a]) => a + spaet(a));
    let i = 0;
    while (i < L.length - 2 && d > X[i + 1]) i++;
    const t = Math.max(0, Math.min(1, (d - X[i]) / (X[i + 1] - X[i])));
    return L[i][1] + (L[i + 1][1] - L[i][1]) * t;
  }
  function tag(tag, P = globalThis.GRUNDSTUECK) {
    if (!hier(P)) return tag;
    const d = ((((tag - 1) % 366) + 366) % 366) + 1;
    if (d >= NEU[0][0]) return stelle(NEU, d);
    const spaet = Math.max(0, Math.min(45, ((P.ort || {}).hoehe || 0) * HOCH));
    return stelle(JAHR, d, a => (a > 60 && a < 200 ? spaet : 0));
  }
  function boden(heute, P = globalThis.GRUNDSTUECK) {
    if (!hier(P)) return null;
    return { k: 0.8 * zu(165, 222, tag(heute, P)), ton: STROH.slice() };
  }
  return { hier, tag, boden };
})();
