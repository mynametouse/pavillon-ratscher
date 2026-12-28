// The federal map of waters (geoportal.bafg.de, ArcGIS) as the tests make it up: the areas are rings in metres round a place, the answers have the form of the real ones (28 December 2026).
//   bfg([{ schicht: 1 | 2 | 15, Name, thematicIdentifier, specialisedZoneType?, ring }], { ort, aus: 'identify' | 'export', fehler, haengt }) → { holen, pixel, gefragt }
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
export const RECHTECK = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
export function bfg(gebiete, { ort, aus = '', fehler = false, haengt = false } = {}) {
  const gefragt = [],
    meter = (e, n) => GRUNDGEO.meter(ort, ...GRUNDGEO.mercGrad(e, n));
  async function was(url, art, stopp) {
    const u = new URL(url);
    if (u.host !== 'geoportal.bafg.de') throw new TypeError('not this service: ' + u.host);
    if (!u.pathname.endsWith('/INSPIRE/AM/MapServer/' + art)) throw new TypeError('not this question: ' + u.pathname);
    gefragt.push(art);
    if (haengt) {
      const wach = setInterval(() => {}, 1000); // (else node goes home while it waits)
      await new Promise((ok, no) => stopp.addEventListener('abort', () => (clearInterval(wach), no(stopp.reason))));
    }
    if (aus === art) throw new TypeError('Failed to fetch');
    return u.searchParams;
  }
  async function holen(url, { signal } = {}) {
    const p = await was(url, 'identify', signal);
    if (fehler) return Response.json({ error: { code: 400, message: 'Requested operation is not supported by this service.', details: [] } }); // prettier-ignore
    if (p.get('sr') !== '3857' || p.get('tolerance') !== '0' || p.get('returnGeometry') !== 'false') throw new TypeError('asked wrongly'); // prettier-ignore
    const [w, s, o, n] = p.get('geometry').split(',').map(Number),
      [x0, y0] = meter(w, s),
      [x1, y1] = meter(o, n),
      schichten = p.get('layers').split(':')[1].split(',').map(Number),
      treffer = gebiete.map((g, i) => ({ ...g, nr: i + 1 })).filter(g => schichten.includes(g.schicht) && GBFORM.kasten(g.ring).every((v, k) => (k === 0 ? v < x1 : k === 1 ? v > x0 : k === 2 ? v < y1 : v > y0))); // prettier-ignore
    return Response.json({
      results: treffer.map(({ schicht, ring, nr, ...a }) => ({
        layerId: schicht,
        layerName: { 1: 'AM.DrinkingWaterProtectionArea', 2: 'AM.MineralSpringProtectionArea', 15: 'AM.Floodplain' }[schicht], // prettier-ignore
        displayFieldName: 'Name',
        value: String(nr),
        attributes: { OBJECTID: String(nr), SHAPE: 'Polygon', specialisedZoneType: 'Null', ...a },
      })),
    });
  }
  async function pixel(url, b, h, { geduld } = {}) {
    const p = await was(url, 'export', AbortSignal.timeout(geduld || 25000)),
      [w, s, o, n] = p.get('bbox').split(',').map(Number),
      [{ id, definitionExpression: wo, drawingInfo }] = JSON.parse(p.get('dynamicLayers')),
      nr = wo
        .match(/^OBJECTID IN \(([\d,]+)\)$/)[1]
        .split(',')
        .map(Number),
      R = nr.map(i => gebiete[i - 1]).filter(g => g.schicht === id),
      data = new Uint8ClampedArray(b * h * 4);
    if (p.get('size') !== `${b},${h}` || drawingInfo.renderer.symbol.style !== 'esriSFSSolid') throw new TypeError('asked wrongly'); // prettier-ignore
    for (let j = 0; j < h; j++)
      for (let i = 0; i < b; i++) {
        const [x, y] = meter(w + ((i + 0.5) * (o - w)) / b, n - ((j + 0.5) * (n - s)) / h);
        if (R.some(g => GBFORM.drin(g.ring, x, y))) data.set([255, 0, 0, 255], (j * b + i) * 4);
      }
    return { data, width: b, height: h };
  }
  return { holen, pixel, gefragt };
}
