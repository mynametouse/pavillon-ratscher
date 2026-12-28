// The Federal Agency for Nature Conservation (geodienste.bfn.de, ArcGIS) as the tests make it up: the areas are rings in metres round a place, the answers have the form the probe page
// brought home on 28 December 2026. The service itself refuses containers and test machines: nobody asks it from there.
//   bfn([{ name, ring, loecher?, teile?: [[ring, holes …] …] }], { ort, aus: 'wfs' | 'wms', haengt: 'wfs' | 'wms', ordnung: 'grad' | 'nord' | 'krumm' | 'ohne' }) → { holen, gefragt: ['wfs', 'wms'], punkt }
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
const CRS = 'urn:ogc:def:crs:EPSG::25832';
export function bfn(gebiete, { ort, aus = '', haengt = '', ordnung = '' } = {}) {
  const D = { gefragt: [], punkt: null },
    zu = ([x, y]) => {
      const g = GRUNDGEO.grad(ort, x, y),
        [e, n] = GRUNDGEO.utm(...g, 32);
      return ordnung === 'grad' ? g : ordnung === 'nord' ? [n, e] : ordnung === 'krumm' ? [e / 1000, n / 1000] : [e, n];
    },
    ring = R => [...R, R[0]].map(zu),
    teile = ({ ring: R, loecher = [], teile: T }) => (T || [[R, ...loecher]]).map(P => P.map(ring));
  D.holen = async (url, { signal } = {}) => {
    const u = new URL(url),
      p = Object.fromEntries(u.searchParams),
      art = (/^\/ogc\/(wfs|wms)\/schutzgebiet$/.exec(u.pathname) || [])[1];
    if (u.host !== 'geodienste.bfn.de' || !art) throw new TypeError('not this service: ' + url);
    D.gefragt.push(art);
    if (haengt.includes(art)) {
      const wach = setInterval(() => {}, 1000); // (else node goes home while it waits)
      await new Promise((ok, no) => signal.addEventListener('abort', () => (clearInterval(wach), no(signal.reason))));
    }
    if (aus.includes(art)) return new Response('<ExceptionReport/>', { status: 500, headers: { 'content-type': 'text/xml' } }); // prettier-ignore
    if (art === 'wfs') {
      const [w, s, o, n, crs] = p.BBOX.split(',');
      if (p.REQUEST !== 'GetFeature' || p.VERSION !== '2.0.0' || p.TYPENAMES !== 'schutzgebiet:Landschaftsschutzgebiete' || p.SRSNAME !== CRS || crs !== CRS || p.OUTPUTFORMAT !== 'GEOJSON') throw new TypeError('asked wrongly: ' + url); // prettier-ignore
      const trifft = P => {
        const [x0, x1, y0, y1] = GBFORM.kasten(P.map(q => GRUNDGEO.utm(...GRUNDGEO.grad(ort, ...q), 32)));
        return x0 < +o && x1 > +w && y0 < +n && y1 > +s;
      };
      return Response.json({
        type: 'FeatureCollection',
        crs: { type: 'name', properties: { name: 'EPSG:25832' } },
        features: gebiete
          .filter(g => (g.teile ? g.teile.some(P => trifft(P[0])) : trifft(g.ring)))
          .map((g, i) => {
            const P = teile(g);
            return {
              type: 'Feature',
              id: i + 1,
              geometry: ordnung === 'ohne' ? null : P.length > 1 ? { type: 'MultiPolygon', coordinates: P } : { type: 'Polygon', coordinates: P[0] }, // prettier-ignore
              properties: { OBJECTID: i + 1, LANDNAME: 'Irgendwo', NAME: g.name, CDDA_CODE: 7 },
            };
          }),
      });
    }
    const [w, s, o, n] = p.BBOX.split(',').map(Number);
    if (p.REQUEST !== 'GetFeatureInfo' || p.VERSION !== '1.3.0' || p.CRS !== 'EPSG:3857' || p.QUERY_LAYERS !== 'Landschaftsschutzgebiete' || p.INFO_FORMAT !== 'application/geo+json') throw new TypeError('asked wrongly: ' + url); // prettier-ignore
    D.punkt = GRUNDGEO.meter(ort, ...GRUNDGEO.mercGrad(w + ((+p.I + 0.5) * (o - w)) / +p.WIDTH, n - ((+p.J + 0.5) * (n - s)) / +p.HEIGHT)); // prettier-ignore
    const drin = P => P.reduce((k, R) => k !== GBFORM.drin(R, ...D.punkt), false),
      da = gebiete.filter(g => (g.teile || [[g.ring, ...(g.loecher || [])]]).some(drin));
    return Response.json({ type: 'FeatureCollection', features: da.map((g, i) => ({ type: 'Feature', id: i + 1, geometry: null, properties: { NAME: g.name } })) }); // prettier-ignore
  };
  return D;
}
