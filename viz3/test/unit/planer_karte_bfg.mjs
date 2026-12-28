// The maps of waters as the tests make them up: the areas are rings in metres round a place, the answers have the form of the real ones (28 December 2026).
//   bfg([{ schicht: 1 | 2 | 15, Name, thematicIdentifier, specialisedZoneType?, ring }], { ort, aus: 'identify' | 'export' | a name of WO, fehler, haengt, schraffur }) → { holen, pixel, gefragt }
//       the federal one (geoportal.bafg.de, ArcGIS). Areas of the other two say so:
//       { bei: 'flut', schicht: 0 | 1, ring }, { bei: 'zonen', schicht: 0, WSG, ZONE, STATUS, ring }   Baden-Württemberg, two maps of the same kind (LUBW). They answer nobody but browsers at home
//       { bei: 'lfu', schicht: 'festsetzung' | 'sicherung', ring }   Bavaria: only a picture, and the areas in it are hatched, the lines schraffur pixels apart (LfU). It wants no machines
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
export const RECHTECK = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
const UIS = 'rips-gdi.lubw.baden-wuerttemberg.de/arcgis/rest/services/wms/',
  WO = {
    bfg: 'geoportal.bafg.de/arcgis1/rest/services/INSPIRE/AM/MapServer/',
    flut: UIS + 'UIS_0100000003900001/MapServer/',
    zonen: UIS + 'UIS_0100007500200036_AGGR/MapServer/',
    lfu: 'www.lfu.bayern.de/gdi/wms/wasser/ueberschwemmungsgebiete',
  },
  SCHICHT = {
    bfg: { 1: 'AM.DrinkingWaterProtectionArea', 2: 'AM.MineralSpringProtectionArea', 15: 'AM.Floodplain' },
    flut: { 0: 'Festgesetzt durch Rechtsverordnung nach WG a. F. oder Offenlage', 1: 'HQ100-Gebiet' },
    zonen: { 0: 'Wasserschutzgebietszone M1' },
  };
export function bfg(alle, { ort, aus = '', fehler = false, haengt = false, schraffur = 8 } = {}) {
  const gefragt = [],
    meter = (e, n) => GRUNDGEO.meter(ort, ...GRUNDGEO.mercGrad(e, n)),
    vom = bei => alle.map((g, i) => ({ bei: 'bfg', ...g, nr: i + 1 })).filter(g => g.bei === bei);
  async function was(url, art, stopp) {
    const u = new URL(url),
      [bei, weg] = Object.entries(WO).find(([, w]) => (u.host + u.pathname).startsWith(w)) || [];
    if (!bei) throw new TypeError('not this service: ' + url);
    if (u.host + u.pathname !== weg + (bei === 'lfu' ? '' : art)) throw new TypeError('not this question: ' + url);
    gefragt.push(bei === 'bfg' ? art : bei === 'lfu' ? bei : bei + ' ' + art);
    if (haengt) {
      const wach = setInterval(() => {}, 1000); // (else node goes home while it waits)
      await new Promise((ok, no) => stopp.addEventListener('abort', () => (clearInterval(wach), no(stopp.reason))));
    }
    if (aus === art || aus.split(' ').includes(bei)) throw new TypeError('Failed to fetch');
    return Object.assign(u.searchParams, { bei });
  }
  async function holen(url, { signal } = {}) {
    const p = await was(url, 'identify', signal);
    if (fehler) return Response.json({ error: { code: 400, message: 'Requested operation is not supported by this service.', details: [] } }); // prettier-ignore
    if (p.get('sr') !== '3857' || p.get('tolerance') !== '0' || p.get('returnGeometry') !== 'false') throw new TypeError('asked wrongly'); // prettier-ignore
    const [w, s, o, n] = p.get('geometry').split(',').map(Number),
      [x0, y0] = meter(w, s),
      [x1, y1] = meter(o, n),
      schichten = p.get('layers').split(':')[1].split(',').map(Number),
      treffer = vom(p.bei).filter(g => schichten.includes(g.schicht) && GBFORM.kasten(g.ring).every((v, k) => (k === 0 ? v < x1 : k === 1 ? v > x0 : k === 2 ? v < y1 : v > y0))); // prettier-ignore
    return Response.json({
      results: treffer.map(({ bei, schicht, ring, nr, ...a }) => ({
        layerId: schicht,
        layerName: SCHICHT[bei][schicht],
        displayFieldName: 'Name',
        value: String(nr),
        attributes: { OBJECTID: String(nr), SHAPE: 'Polygon', ...(bei === 'bfg' && { specialisedZoneType: 'Null' }), ...a }, // prettier-ignore
      })),
    });
  }
  async function pixel(url, b, h, { geduld } = {}) {
    const p = await was(url, 'export', AbortSignal.timeout(geduld || 25000)),
      lfu = p.bei === 'lfu',
      [w, s, o, n] = p
        .get(lfu ? 'BBOX' : 'bbox')
        .split(',')
        .map(Number),
      data = new Uint8ClampedArray(b * h * 4),
      male = (g, farbe, linie = () => true) => {
        for (let j = 0; j < h; j++)
          for (let i = 0; i < b; i++)
            if (linie(i, j) && GBFORM.drin(g.ring, ...meter(w + ((i + 0.5) * (o - w)) / b, n - ((j + 0.5) * (n - s)) / h))) data.set(farbe, (j * b + i) * 4); // prettier-ignore
      };
    if (lfu) {
      const da = [p.get('REQUEST'), p.get('CRS'), p.get('TRANSPARENT'), p.get('WIDTH'), p.get('HEIGHT')].join();
      if (da !== `GetMap,EPSG:3857,TRUE,${b},${h}`) throw new TypeError('asked wrongly: ' + url);
      const N = schraffur,
        quer = {
          sicherung: (i, j) => (i + j) % N === 0,
          festsetzung: (i, j) => (i + j) % N === 0 || (i - j) % N === 0,
        };
      for (const g of vom('lfu')) if (p.get('LAYERS').split(',').includes(g.schicht)) male(g, [19, 113, 162, 255], quer[g.schicht]); // prettier-ignore
      return { data, width: b, height: h };
    }
    if (p.get('size') !== `${b},${h}`) throw new TypeError('asked wrongly: ' + url);
    for (const { id, source, definitionExpression: wo, drawingInfo } of JSON.parse(p.get('dynamicLayers'))) {
      const nr = wo.match(/^OBJECTID IN \(([\d,]+)\)$/)[1].split(',').map(Number); // prettier-ignore
      if (source.mapLayerId !== id || drawingInfo.renderer.symbol.style !== 'esriSFSSolid') throw new TypeError('asked wrongly'); // prettier-ignore
      for (const g of vom(p.bei)) if (g.schicht === id && nr.includes(g.nr)) male(g, [255, 0, 0, 255]);
    }
    return { data, width: b, height: h };
  }
  return { holen, pixel, gefragt };
}
