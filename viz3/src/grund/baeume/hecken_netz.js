// ===================== planer: where on a photo from above are the hedges? (HECKENNETZ) =====================
// Trimmed evergreen in June, brown twigs in March, half in the shade of a house: what a hedge looks like from the air no list of marks says well (baeume_hecken.js found one in four in
// real gardens). A small net has learnt it from places where somebody knows: the laser's heights of Saxony, which show every solid band of a metre or two, and the hedges people have drawn
// into OpenStreetMap in nine more states. It reads the photo in cells of 25 cm and says for every half metre how much it looks like a hedge. The arithmetic is that of the net for the
// allotments (karte/schreber_netz.js, karte/netz_bild.js), the weights are its own (viz3/planer/netz/hecken.*, some hundred kilobytes, fetched when the first photo is looked at).
// How it was taught and how good it is: docs/planer/hecken.md.
//   await HECKENNETZ.karte(bild, { holen, geduld }) → { P: 0 … 1 per cell, first row north, b, h, m: 0.5, x0, y0, W, L, G } | null       bild as for BAEUME.finde. null: no weights, or it took
//                                                     too long. W: how much it looks like something woody, L: how light, G: how green, both against the rest of the photo (hecken_spur.js judges by them)
//   HECKENNETZ.voraus(bild, { holen })         that map begins already, for a photo that finde() will get: as soon as it is there (weiter.js), the offices still look for the houses then
//   await HECKENNETZ.finde(bild, o) → BAEUME.finde(bild, { ...o, hecken: that map }); without the map as before. o.holen, o.geduld as above; the rest as for BAEUME.finde, but o.baum may be
//                                                     a promise (auge.js reads the trees at the same time, in another worker): it is waited for two seconds more than the hedges, not longer
import { NETZBILD } from '../karte/netz_bild.js';
import { BAEUME } from './baeume_finde.js';
export const HECKENNETZ = (() => {
  const GEDULD = 15, // s
    NACH = 2, // s
    ORDNER = 'netz/hecken';
  async function lies(bild, holen) {
    const { aus, R, G, B, ...K } = await NETZBILD.lies(bild, { ordner: ORDNER, holen });
    // light and green as this photo has them: how far off its middle, in units of how much its light varies
    Object.assign(K, { P: aus[0], W: aus[1], L: R.map((r, q) => (r + G[q] + B[q]) / 3), G: G.map((g, q) => g - (R[q] + B[q]) / 2) }); // prettier-ignore
    const [ml, mg] = [K.L, K.G].map(F => F.reduce((z, q) => z + q, 0) / F.length),
      sl = Math.sqrt(K.L.reduce((z, q) => z + (q - ml) ** 2, 0) / K.L.length) + 1;
    for (let q = 0; q < K.L.length; q++) ((K.L[q] = (K.L[q] - ml) / sl), (K.G[q] = (K.G[q] - mg) / sl));
    return K;
  }
  async function karte(bild, { holen = (...a) => fetch(...a), geduld = GEDULD } = {}) {
    let uhr;
    try {
      return await Promise.race([lies(bild, holen), new Promise(ok => (uhr = setTimeout(ok, geduld * 1000, null)))]);
    } catch (e) {
      console.info('planer: no net for the hedges:', String((e && e.message) || e));
      return null;
    } finally {
      clearTimeout(uhr);
    }
  }
  const BEGONNEN = new WeakMap(); // photo → the promise of its map
  const voraus = (bild, o) => void (BEGONNEN.has(bild.data) || BEGONNEN.set(bild.data, karte(bild, o)));
  async function finde(bild, { holen, geduld, baum, ...o } = {}) {
    const hecken = (await BEGONNEN.get(bild.data)) || (await karte(bild, { ...(holen && { holen }), ...(geduld && { geduld }) })), // prettier-ignore
      B = baum && (await Promise.race([baum, new Promise(ok => setTimeout(ok, NACH * 1000, null))]));
    return BAEUME.nebenbei(bild, { ...o, ...(hecken && { hecken }), ...(B && { baum: B }) });
  }
  return { karte, voraus, finde };
})();
