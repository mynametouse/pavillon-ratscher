// ===================== planer, map: parcels where there is only a picture of them (ABLESEN) =====================
// Bavaria sells its parcels and gives away a map of them (Parzellarkarte, CC BY 4.0). Whoever clicks into one means the area between the lines: this asks for a sharp picture round the
// click, lets abtasten.js follow the lines, and turns the outline into degrees. Good to 10 or 20 cm; it carries no number and no official area, and it says so.
//   ABLESEN.adresse(q, [w, s, o, n] in EPSG:3857, [b, h], linien) → URL         q: the state's entry in FLUR.LAND, { bild, ebene, linien }; linien: only the lines, on nothing
//   await ABLESEN.lies(q, lon, lat, pixel) → { ring: [[lon, lat] …] } | { grund: 'rand' | 'linie' }          pixel(url, b, h) → ImageData, throws when the service is down
import { GRUNDGEO } from '../grund_geo.js';
import { ABTAST } from './abtasten.js';
export const ABLESEN = (() => {
  // metres across, metres a pixel: a garden first, then a farm. Thin lines need fine pixels
  const STUFEN = [
    [100, 0.1],
    [240, 0.2],
    [600, 0.4],
  ];
  function adresse(q, kasten, [b, h], linien) {
    const p = { SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetMap', LAYERS: linien ? q.linien : q.ebene, STYLES: '', CRS: 'EPSG:3857', BBOX: kasten.map(v => v.toFixed(3)).join(','), WIDTH: b, HEIGHT: h, FORMAT: 'image/png', TRANSPARENT: linien ? 'TRUE' : 'FALSE' }; // prettier-ignore
    return q.bild + '?' + Object.entries(p).map(([k, v]) => k + '=' + v).join('&'); // prettier-ignore
  }
  async function lies(q, lon, lat, pixel) {
    const [mx, my] = GRUNDGEO.merc(lon, lat),
      k = GRUNDGEO.streckung(lat);
    let r = { grund: 'rand' };
    for (const [weit, mpp] of STUFEN) {
      const n = Math.round(weit / mpp),
        h = (weit / 2) * k,
        d = await pixel(adresse(q, [mx - h, my - h, mx + h, my + h], [n, n]), n, n);
      r = ABTAST.parzelle(d.data, n, n, [n / 2, n / 2]);
      if (r.ring) return { ring: r.ring.map(([x, y]) => GRUNDGEO.mercGrad(mx - h + (x / n) * 2 * h, my + h - (y / n) * 2 * h)) }; // prettier-ignore
      if (r.grund !== 'rand') break;
    }
    return { grund: r.grund };
  }
  return { adresse, lies, STUFEN };
})();
