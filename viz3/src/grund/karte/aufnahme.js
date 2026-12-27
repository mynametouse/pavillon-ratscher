// ===================== planer, map: when was the aerial photo taken? (AUFNAHME) =====================
// A tree was felled, a shed is new: the day of the photo explains what differs. Six states tell it for a point of their photo (a layer beside it, GetFeatureInfo), each in its own words.
//   AUFNAHME.frag(url, 'TH', { lon, lat }, { holen }) → Promise '2024-05-02' | ''        one question for each place of 500 m; '' where the state does not say it
//   AUFNAHME.kennt('TH', { lon, lat }) → what is known by now        .lies('TH', answer) → the day        .wort('2024-05-02') → 'Mai 2024'
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
export const AUFNAHME = (() => {
  // the layer to ask, the word before the day the photo was taken (not the day it was published), the kind of answer
  const D = {
    BY: { ebene: 'by_dop20_info', feld: 'ua' },
    BB: { ebene: 'bb_dop_info', feld: 'Ersterstellung' },
    MV: { ebene: 'mv_dop_info', feld: 'Befliegungszeitraum' },
    RP: { ebene: 'rp_dop20_info', feld: 'erstellung' },
    SN: { ebene: 'sn_dop_020_info', feld: 'Datum', art: 'application/geo+json' },
    TH: { ebene: 'th_dop_info', feld: 'Erstellung' },
  };
  const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']; // prettier-ignore
  // the last day named behind the word: „19.03. + 07.04.2024“ was finished in April
  function lies(land, text) {
    const wert = (new RegExp(`(?:^|[\\s"$#])${D[land].feld}"?\\s*[=:]\\s*["']?([^"'$\\n]*)`).exec(text) || [])[1] || '',
      tage = [...wert.matchAll(/(\d\d)\.(\d\d)\.(\d{4})|(\d{4})-(\d\d)-(\d\d)/g)]
        .map(m => (m[1] ? `${m[3]}-${m[2]}-${m[1]}` : m[0]))
        .filter(t => +t.slice(5, 7) >= 1 && +t.slice(5, 7) <= 12 && +t.slice(8) >= 1 && +t.slice(8) <= 31);
    return tages(tage);
  }
  const tages = L => L.sort().pop() || '';
  const wort = d => (/^\d{4}-\d\d/.test(d) ? T('{monat} {jahr}', { monat: T(MONAT[+d.slice(5, 7) - 1]), jahr: d.slice(0, 4) }) : d || ''); // prettier-ignore
  const gewusst = new Map(), // place → the day
    unterwegs = new Map();
  const platz = (land, o) => {
    const [x, y] = GRUNDGEO.merc(o.lon, o.lat);
    return `${land} ${Math.round(x / 800)} ${Math.round(y / 800)}`; // (Web Mercator: 800 are about 500 m here)
  };
  const kennt = (land, ort) => (ort && gewusst.get(platz(land, ort))) || '';
  function adresse(url, land, o) {
    const [x, y] = GRUNDGEO.merc(o.lon, o.lat),
      { ebene, art = 'text/plain' } = D[land],
      p = {
        SERVICE: 'WMS',
        VERSION: '1.3.0',
        REQUEST: 'GetFeatureInfo',
        LAYERS: ebene,
        QUERY_LAYERS: ebene,
        STYLES: '',
        CRS: 'EPSG:3857',
        BBOX: [x - 50, y - 50, x + 50, y + 50].map(v => v.toFixed(2)).join(','),
        WIDTH: 101,
        HEIGHT: 101,
        I: 50,
        J: 50,
        FORMAT: 'image/png',
        INFO_FORMAT: art,
      };
    return url + '?' + new URLSearchParams(p);
  }
  function frag(url, land, ort, { holen = (...a) => fetch(...a) } = {}) {
    if (!D[land]) return Promise.resolve('');
    const k = platz(land, ort);
    if (gewusst.has(k)) return Promise.resolve(gewusst.get(k));
    if (!unterwegs.has(k))
      unterwegs.set(
        k,
        holen(adresse(url, land, ort), { signal: AbortSignal.timeout(15000) })
          .then(async r => (r.ok ? lies(land, await r.text()) : ''))
          .catch(() => '')
          .then(d => (gewusst.set(k, d), unterwegs.delete(k), d))
      );
    return unterwegs.get(k);
  }
  return { frag, kennt, lies, wort };
})();
