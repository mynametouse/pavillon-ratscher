// ===================== planer: a house without its terrace (IDHAUS, pure) =====================
// Whoever taps a garden house or a sauna wants the house, not the landing stage it stands on. To the scissors and to the eye both together look quite as complete: in the free photos people drew
// their boxes round huts with their steps. So where the whole thing is a building, a smaller outline inside it wins when it was found nearly as complete and what it leaves out lies at its foot:
// a deck, a ramp, a raft, a flight of steps.
// Measured on 30 free photos of garden houses, saunas, pavilions and greenhouses (Open Images, CC BY), on many of them a deck or water in front, tapped on wall, glass and roof: the house whole
// and alone 33 times of 90 with the first scissors, 72 with id_ganz.js, 80 with this (viz3/extra/planer-ideen/werkstatt/haus/).
//   IDHAUS.ohneDeck([outline, …])   what IDGANZ.finde gives, the most complete first: { p: probabilities on b × h fields, b, h, s }   → the one to take
export const IDHAUS = (() => {
  const { max } = Math,
    KNAPP = 0.8, // so much less complete it may seem
    TEIL = 0.4, // so much of it is left at least
    FUSS = 0.3, // what is left out begins in this lowest part of the house …
    UNTEN = 0.75; // … with so much of it
  function mass({ p, b, h }) {
    let [n, oben, unten] = [0, h, 0];
    for (let i = 0; i < p.length; i++)
      if (p[i] > 0.5) {
        const y = (i / b) | 0;
        n++;
        if (y < oben) oben = y;
        unten = y + 1;
      }
    return { n, oben, unten };
  }
  function ohneDeck(V) {
    if (!V.length) return undefined;
    const M = V.map(mass);
    let a = 0;
    for (;;) {
      let w = -1;
      for (let j = 0; j < V.length; j++) {
        const { n, oben, unten } = M[j];
        if (j === a || n < TEIL * M[a].n || n > 0.97 * M[a].n || V[a].s - V[j].s > KNAPP) continue;
        const ab = unten - FUSS * (unten - oben);
        let [drin, weg, tief] = [0, 0, 0];
        for (let i = 0; i < V[a].p.length; i++) {
          if (V[a].p[i] <= 0.5) continue;
          if (V[j].p[i] > 0.5) drin++;
          else if ((weg++, ((i / V[a].b) | 0) >= ab)) tief++;
        }
        if (drin < 0.95 * n || tief <= UNTEN * max(1, weg)) continue;
        if (w < 0 || V[j].s > V[w].s) w = j;
      }
      if (w < 0) return V[a];
      a = w;
    }
  }
  return { ohneDeck };
})();
