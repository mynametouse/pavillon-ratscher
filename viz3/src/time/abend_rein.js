// ===================== v26: when the lights of the evening come on and how strong they show (ABENDREIN, pure) =====================
// What the height of the sun (degrees) means for lamps, windows and flames, and what the switch for all of them does – one answer for the whole garden.
//   ABENDREIN.stufe(el)              { nacht, drin, dunkel, tief }
//        nacht     outside it is dark enough that one puts the lights on
//        drin      in a room it is: a room is dark before the garden is
//        dunkel    0 by day … 1 four degrees under the horizon: how much one sees of what shines itself – a flame, a bulb, their trail on the water
//        tief      0 by day … 1 nine degrees under it: how far a lamp wins over the light of the sky – for light laid over the picture as a factor
//   ABENDREIN.gilt(hand, nacht)      what somebody chose holds for the night or the day it was chosen in, then it is forgotten
export const ABENDREIN = (() => {
  const DRAUSSEN = -1.2,
    DRINNEN = 2.5;
  const klemme = v => (v < 0 ? 0 : v > 1 ? 1 : v),
    glatt = (a, b, v) => {
      const t = klemme((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  const stufe = el => ({
    nacht: el < DRAUSSEN,
    drin: el < DRINNEN,
    dunkel: klemme((1.5 - el) / 5.5),
    tief: glatt(1, -9, el),
  });
  const gilt = (hand, nacht) => (hand && hand.nacht === nacht ? hand : null);
  // one step from w towards the goal, dauer seconds from end to end
  const gleite = (w, ziel, dt, dauer) => {
    const s = dt / dauer;
    return Math.abs(ziel - w) <= s ? ziel : w + Math.sign(ziel - w) * s;
  };
  return { DRAUSSEN, DRINNEN, stufe, gilt, gleite };
})();
