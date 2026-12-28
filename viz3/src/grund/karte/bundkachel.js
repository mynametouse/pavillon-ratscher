// ===================== planer, map: one layer of the vector map of Germany (BUNDKACHEL) =====================
// basemap.de Web Vektor of the BKG (CC BY 4.0) at its finest: tiles of some 770 m, 19 cm a unit. For questions about one place; the things of a garden come through daten/basemap.js.
//   await BUNDKACHEL.lies(x, y, layer, holen) → { umfang, dinge } as MVT.lies gives it, without things where there is nothing; throws when the tile does not come
//   BUNDKACHEL.kacheln(ort, [x0, x1, y0, y1]) → [[x, y] …] the tiles under a box in metres round ort
import { MVT } from '../daten/mvt.js';
import { GRUNDGEO } from '../grund_geo.js';
export const BUNDKACHEL = (() => {
  const Z = 15,
    ADRESSE = `https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/${Z}/`,
    LEER = { umfang: 4096, dinge: [] };
  async function lies(x, y, ebene, holen) {
    const r = await holen(`${ADRESSE}${x}/${y}.pbf`, { signal: AbortSignal.timeout(10000) });
    if (r.status === 404 || r.status === 204) return LEER;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return MVT.lies(await MVT.auf(new Uint8Array(await r.arrayBuffer())), n => n === ebene)[ebene] || LEER;
  }
  function kacheln(ort, [x0, x1, y0, y1]) {
    const [a, b] = GRUNDGEO.kachel(Z, ...GRUNDGEO.grad(ort, x0, y1)).map(Math.floor),
      [c, d] = GRUNDGEO.kachel(Z, ...GRUNDGEO.grad(ort, x1, y0)).map(Math.floor),
      aus = [];
    for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) aus.push([x, y]);
    return aus;
  }
  return { Z, lies, kacheln };
})();
