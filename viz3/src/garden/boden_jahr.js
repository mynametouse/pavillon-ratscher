// ===================== garten-jahr: lawn and meadow leave their summer green (BODENJAHR) =====================
// Falko, 15.12.2026: „Sieht nicht echt genug aus“. The blades of the vegetation template wear the season (bewuchs/bw_phaeno.js:
// olive in winter, lying down) – but they stand only around the camera. The ground under and beyond them is the aerial photo of the
// land (world/roads.js landDetail) and the garden's own painted ground (garden/env.js): both a summer green all year. From the
// pavilion's roof and in the Vogelblick a January garden lay on a June lawn.
// The ground's shaders belong to others. They take the season from one uniform, ROADS.U.uJahr (a few marked lines in world/roads.js
// and garden/env.js – docs/features/garten-jahr.md, „Für den Lead“): rgb the colour of winter grass at brightness 1 (linear), a how
// far the ground has left its summer green (0 from late April to mid-September – summer exactly as it was – … 1 from December to
// early March; in between the shader lets it come and go in patches). Where the ground is green it goes towards that colour at its
// own brightness; paths, soil, roofs and the dark of the conifers stay.
// This module sets the uniform for the day, whenever LAUBJAHR applies one (once a game day, and when the date jumps): nothing per
// frame, no shader program touched. The colour is the blades' own (lawn and hay meadow, bewuchs/bw_phaeno.js), so near and far match.
// Without the marked lines (no uJahr) this module does nothing; `?nolaubjahr` switches it off with the rest.
//   BODENJAHR.jetzt()   { doy, k, ton, wirkt: the ground shaders take the season } (tests)
import { BWPHAENO } from '../bewuchs/bw_phaeno.js';
import { LAUBREIN } from './laub_jahr_rein.js';
import { LAUBJAHR } from './laub_jahr.js';
export const BODENJAHR = (() => {
  const S = { doy: null, k: 0, ton: null, wirkt: false };
  // lawn and hay meadow: the mean of the two classes' blades (the ground does not know which is which)
  const halme = d => {
    const K = BWPHAENO.K || {},
      a = BWPHAENO.colour(K[1], d),
      b = BWPHAENO.colour(K[4] || K[1], d);
    return [0, 1, 2].map(i => (a[i] + b[i]) / 2);
  };
  function setze(d) {
    let B;
    try {
      B = LAUBREIN.boden(d, halme(15), halme(185));
    } catch (e) {
      B = LAUBREIN.boden(d);
    }
    const U = window.ROADS && window.ROADS.U ? window.ROADS.U.uJahr : null,
      v = U && U.value && U.value.isVector4 ? U.value : null;
    S.doy = d;
    S.k = B.k;
    S.ton = B.ton;
    S.wirkt = !!v;
    if (!v) return false;
    if (Math.abs(v.w - B.k) + Math.abs(v.x - B.ton[0]) + Math.abs(v.y - B.ton[1]) + Math.abs(v.z - B.ton[2]) < 1e-4)
      return false;
    v.set(B.ton[0], B.ton[1], B.ton[2], B.k);
    return true;
  }
  LAUBJAHR.folge(setze);
  const r3 = v => Math.round(v * 1000) / 1000;
  return { jetzt: () => ({ doy: S.doy, k: r3(S.k), ton: S.ton ? S.ton.map(r3) : null, wirkt: S.wirkt }) };
})();
window.BODENJAHR = BODENJAHR;
