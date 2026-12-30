// ===================== planer, map: one layer of the vector map of Germany (BUNDKACHEL) =====================
// basemap.de Web Vektor of the BKG (CC BY 4.0) at its finest: tiles of some 770 m, 19 cm a unit. For questions about one place; the things of a garden come through daten/basemap.js.
//   await BUNDKACHEL.lies(x, y, layer, holen) → { umfang, dinge } as MVT.lies gives it, without things where there is nothing; throws when the tile does not come
//   await BUNDKACHEL.bytes(x, y) → the tile as it came (Uint8Array, empty where there is nothing), kept for a while: the names on the map and the question for a colony want the same ones
//   BUNDKACHEL.kacheln(ort, [x0, x1, y0, y1]) → [[x, y] …] the tiles under a box in metres round ort
import { MVT } from '../daten/mvt.js';
import { GRUNDGEO } from '../grund_geo.js';
export const BUNDKACHEL = (() => {
  const Z = 15,
    ADRESSE = `https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/${Z}/`,
    LEER = { umfang: 4096, dinge: [] };
  async function roh(x, y, holen, warte) {
    const r = await holen(`${ADRESSE}${x}/${y}.pbf`, { signal: AbortSignal.timeout(warte) });
    if (r.status === 404 || r.status === 204) return new Uint8Array(0);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return new Uint8Array(await r.arrayBuffer());
  }
  const DA = new Map(); // 'x/y' → the bytes to come
  function bytes(x, y) {
    const k = x + '/' + y;
    if (!DA.has(k)) {
      const b = roh(x, y, (...a) => fetch(...a), 15000);
      DA.set(k, b);
      b.catch(() => DA.delete(k));
      if (DA.size > 24) DA.delete(DA.keys().next().value);
    }
    return DA.get(k);
  }
  async function lies(x, y, ebene, holen) {
    const b = await (holen ? roh(x, y, holen, 10000) : bytes(x, y));
    return (b.length && MVT.lies(await MVT.auf(b), n => n === ebene)[ebene]) || LEER;
  }
  function kacheln(ort, [x0, x1, y0, y1]) {
    const [a, b] = GRUNDGEO.kachel(Z, ...GRUNDGEO.grad(ort, x0, y1)).map(Math.floor),
      [c, d] = GRUNDGEO.kachel(Z, ...GRUNDGEO.grad(ort, x1, y0)).map(Math.floor),
      aus = [];
    for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) aus.push([x, y]);
    return aus;
  }
  return { Z, lies, bytes, kacheln };
})();
