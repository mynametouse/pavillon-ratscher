// ===================== planer: what the open services sent for a garden, kept in the browser (DIENSTLAGER) =====================
// A garden cannot open before the photo of the land round it and the heights measured from the air are there: its roofs are read from them. The services take one to four seconds for
// each and let no browser keep an answer (no-cache, or not a word about it). So they are kept here: fetched while somebody looks at what was found in step 3 (frisch_vorab.js), there when
// the garden opens, and the next day too. A store of its own, gp-dienste; nothing is lost when it goes.
//   await DIENSTLAGER.da() → is there a store at all
//   DIENSTLAGER.ueber(netz = fetch) → (address, { signal … }) → Response   as fetch: out of the store, else from the service, and then kept
//   await DIENSTLAGER.voraus(address, { … }, netz) → true: it is there now, read by nobody        false: it is not (no store, a full one). Throws when the service does not answer
// Only for what its licence lets everybody keep: the photos and heights of the states (dl-de, CC BY). The official 3D houses may be shown, but not kept (frisch.js): they never come here.
import { KACHELFOTO } from '../karte/kachelfoto.js';
export const DIENSTLAGER = (() => {
  const NAME = 'gp-dienste',
    VIELE = 24, // answers, three for a garden: the last eight, as its far land (ferne_lager.js)
    TAGE = 30,
    SEIT = 'x-gp-seit';
  const auf = async () => {
    try {
      return globalThis.caches ? await caches.open(NAME) : null;
    } catch (e) {
      return null; // (a private window, cookies blocked)
    }
  };
  async function leg(L, url, r) {
    try {
      const b = await r.blob();
      await L.put(url, new Response(b, { headers: { 'content-type': b.type, [SEIT]: String(Date.now()) } }));
      const alle = await L.keys();
      for (const k of alle.slice(0, Math.max(0, alle.length - VIELE))) await L.delete(k);
      return true;
    } catch (e) {
      return false; // (full, or the answer was cut off)
    }
  }
  // → { r: the answer, da: a promise of true when it is in the store }
  async function frag(url, o, netz, gelesen) {
    const L = await auf(),
      alt = L && (await L.match(url).catch(() => null));
    if (alt && Date.now() - alt.headers.get(SEIT) < TAGE * 864e5) return { r: alt, da: true };
    let r;
    try {
      r = await netz(url, o);
    } catch (e) {
      if (alt) return { r: alt, da: true }; // (an old one is better than none)
      throw e;
    }
    if (!L) return { r, da: false };
    if (!r.ok || !/^image\//.test(r.headers.get('content-type') || ''))
      return alt ? { r: alt, da: true } : { r, da: false };
    return { r, da: leg(L, url, gelesen ? r.clone() : r) };
  }
  const netzwerk = KACHELFOTO.holen,
    ueber =
      (netz = netzwerk) =>
      async (url, o) =>
        (await frag(url, o, netz, true)).r,
    voraus = async (url, o, netz = netzwerk) => (await frag(url, o, netz, false)).da;
  return { NAME, VIELE, da: async () => !!(await auf()), ueber, voraus };
})();
