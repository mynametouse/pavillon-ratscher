// ===================== planer, map: find a place (SUCHE, pure but for the one request) =====================
//   SUCHE.koordinaten('50,4991 10,7692') → { lat, lon } | null      decimal (with point or comma), degrees and minutes, UTM 32U …, links of maps with a place in them
//   SUCHE.finde(text, { holen, nahe, sprache }) → [{ name, dazu, lat, lon, zoom, kasten?, ort, land, bundesland, art, haus, strasse, nr }]      coordinates at once, else Nominatim
//       (OpenStreetMap), all over the world. land: 'DE', 'ZA' …, null: nobody has said so (coordinates abroad); bundesland: 'TH' …, null abroad
//       nahe: [w, s, o, n], what lies there comes first (else Germany); sprache: 'de' | 'en', of the names
//       haus: a single house was found; strasse, nr: its address ('' where there is none), for the official address points (adresse.js)
//   SUCHE.wo(lat, lon, { holen }) → { ort, land, bundesland } | null      which town, country and state is this? (asked for the place to about 100 m, that is enough)
// Rules of the service (operations.osmfoundation.org/policies/nominatim): asked only when the person presses Enter, never while typing, at most once a second (a second
// try when nothing came), answers are kept, the source is named. Another service takes its place by SUCHE.dienst = 'https://…'; SUCHE.dienst = '' switches it off (coordinates still work).
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { LAND } from './laender.js';
export const SUCHE = (() => {
  const DEUTSCHLAND = [5.8, 47.2, 15.1, 55.1],
    inD = (lon, lat) => lon > DEUTSCHLAND[0] && lat > DEUTSCHLAND[1] && lon < DEUTSCHLAND[2] && lat < DEUTSCHLAND[3];
  const hin = (lat, lon) => {
    // (longitude first: turned round where that lies in Germany. The other way round it would be the sea off Somalia; everywhere else the first number is the latitude)
    if (inD(lat, lon)) [lat, lon] = [lon, lat];
    return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null;
  };
  function koordinaten(roh) {
    let s = String(roh || '').trim();
    if (!s) return null;
    try {
      if (/^(https?|geo):/i.test(s)) s = decodeURIComponent(s);
    } catch (e) {
      // (a link with a broken %: as it is)
    }
    let m =
      s.match(/#map=[\d.]+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/) ||
      s.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i) ||
      s.match(/[?&]mlat=(-?\d+\.\d+)&mlon=(-?\d+\.\d+)/) ||
      s.match(/[@=](-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/);
    if (m) return hin(+m[1], +m[2]);
    if (/^https?:/i.test(s)) return null;
    // UTM, as surveyors write it: 32U 625450 5595700, 32 625450 5595700, 32625450 5595700
    m = s.match(/^(?:utm\s*)?(3[1-3])\s*[A-Z]?[\s,;]*(\d{6}(?:[.,]\d+)?)\s*[mE]?[\s,;]+(\d{7}(?:[.,]\d+)?)\s*[mN]?$/i);
    if (m) {
      const [lon, lat] = GRUNDGEO.utmGrad(+m[2].replace(',', '.'), +m[3].replace(',', '.'), +m[1]);
      return hin(lat, lon);
    }
    // degrees, minutes, seconds with N/S and E/O/W
    if (/[°º]/.test(s)) {
      const teile = [...s.matchAll(/([NSEOW])?\s*(\d{1,3}(?:[.,]\d+)?)\s*[°º]\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′’´]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|''|′′)\s*)?([NSEOW])?/gi)]; // prettier-ignore
      if (teile.length !== 2) return null;
      const v = teile.map(t => {
        const [g, mi, se] = [t[2], t[3], t[4]].map(q => +(q || '0').replace(',', '.')),
          h = (t[1] || t[5] || '').toUpperCase();
        return { w: (g + mi / 60 + se / 3600) * (h === 'S' || h === 'W' ? -1 : 1), h };
      });
      const breite = v.find(q => q.h === 'N' || q.h === 'S'),
        laenge = v.find(q => 'EOW'.includes(q.h) && q.h);
      return breite && laenge ? hin(breite.w, laenge.w) : hin(v[0].w, v[1].w);
    }
    // two numbers and nothing else (letters of the compass allowed)
    const rein = s.replace(/\b(lat|lon|lng|breite|länge)\b[:=]?/gi, ' ').trim();
    m =
      rein.match(/^([NS])?\s*(-?\d{1,3}\.\d+)\s*([NSEOW])?\s*[,;\s]\s*([EOW])?\s*(-?\d{1,3}\.\d+)\s*([NSEOW])?$/i) ||
      rein.match(/^([NS])?\s*(-?\d{1,3},\d+)\s*([NSEOW])?\s*[;,\s]\s*([EOW])?\s*(-?\d{1,3},\d+)\s*([NSEOW])?$/i);
    if (!m) return null;
    const a = +m[2].replace(',', '.'),
      b = +m[5].replace(',', '.'),
      ha = (m[1] || m[3] || '').toUpperCase(),
      hb = (m[4] || m[6] || '').toUpperCase();
    if ('EOW'.includes(ha) && ha) return hin(b * (hb === 'S' ? -1 : 1), a * (ha === 'W' ? -1 : 1));
    return hin(a * (ha === 'S' ? -1 : 1), b * (hb === 'W' ? -1 : 1));
  }

  // ---------------- the service ----------------
  const suche = { dienst: 'https://nominatim.openstreetmap.org' },
    gemerkt = new Map();
  let zuletzt = 0;
  async function frage(pfad, holen, geduld = 15000) {
    if (!suche.dienst) throw new Error(T('Die Ortssuche ist abgeschaltet. Koordinaten gehen weiterhin.'));
    if (gemerkt.has(pfad)) return gemerkt.get(pfad);
    let grund = '';
    for (let mal = 0; mal < 2; mal++) {
      const warten = zuletzt + 1100 - Date.now();
      zuletzt = Math.max(Date.now(), zuletzt + 1100);
      if (warten > 0) await new Promise(r => setTimeout(r, warten));
      const stopp = new AbortController(),
        uhr = setTimeout(() => stopp.abort(), geduld);
      try {
        const r = await holen(suche.dienst + pfad, { signal: stopp.signal });
        if (r.ok) {
          const j = await r.json();
          gemerkt.set(pfad, j);
          return j;
        }
        grund = String(r.status);
        if (r.status < 500) break; // (it says no: too many questions, or a wrong one)
      } catch (e) {
        grund = e && e.message;
        if (e && e.name === 'AbortError') break;
      } finally {
        clearTimeout(uhr);
      }
    }
    const ohne = typeof navigator !== 'undefined' && navigator.onLine === false, // (the browser itself knows that there is no connection)
      f = new Error(ohne ? T('Gerade besteht keine Verbindung ins Internet. Die Suche und das Luftbild brauchen sie.') : T('Die Ortssuche antwortet gerade nicht. Versuch es gleich noch einmal, oder gib Koordinaten ein.')); // prettier-ignore
    f.grund = grund;
    throw f;
  }
  const stadt = a => a.city || a.town || a.village || a.municipality || a.hamlet || a.county || '',
    land = a => String(a.country_code || '').toUpperCase() || (LAND.vonName(a.state) ? 'DE' : null),
    // (its letters are also those of states elsewhere: AT-5, NA-HA)
    bundesland = a => (land(a) !== 'DE' ? null : LAND.vonName(a.state) || (String(a['ISO3166-2-lvl4'] || '').match(/^DE-(..)$/) || [])[1] || (a.city === 'Berlin' ? 'BE' : null)); // prettier-ignore
  function treffer(q) {
    const a = q.address || {},
      ort = stadt(a),
      nr = String(a.house_number || ''),
      weg =
        a.road ||
        a.pedestrian ||
        a.footway ||
        a.path ||
        (nr && (a.place || a.hamlet || a.isolated_dwelling || a.village)) ||
        '', // (houses of a hamlet have numbers, but often no street)
      strasse = [weg, nr].filter(Boolean).join(' '),
      teil = a.suburb || a.city_district || a.quarter || a.neighbourhood || a.hamlet || '',
      name = q.name && q.name !== a.road ? q.name : strasse || q.name || String(q.display_name || '').split(',')[0],
      dazu = [];
    for (const t of [
      name === strasse ? '' : strasse,
      teil,
      [a.postcode, ort].filter(Boolean).join(' '),
      a.state,
      land(a) === 'DE' ? '' : a.country,
    ])
      // prettier-ignore
      if (t && t !== name && !dazu.includes(t)) dazu.push(t);
    const k = (q.boundingbox || []).map(Number),
      kasten = k.length === 4 && k.every(Number.isFinite) ? [k[2], k[0], k[3], k[1]] : null,
      rang = +q.place_rank || 0;
    // a house: right above it; a street: its length; a place: near enough for the photo to appear
    const weit = kasten ? Math.max((kasten[2] - kasten[0]) * 0.63, kasten[3] - kasten[1]) * 111200 : 100,
      zoom = rang >= 28 || nr ? 19 : Math.max(15.6, Math.min(18.5, Math.log2((156543 * 0.63 * 700) / Math.max(60, weit)))); // prettier-ignore
    return { name, dazu: dazu.join(', '), lat: +q.lat, lon: +q.lon, zoom, kasten, ort, land: land(a), bundesland: bundesland(a), art: q.addresstype || q.type, haus: !!nr, strasse: weg, nr }; // prettier-ignore
  }
  async function finde(text, { holen = (...a) => fetch(...a), nahe = DEUTSCHLAND, sprache = 'de' } = {}) {
    const k = koordinaten(text),
      hier = k && (LAND.bei(k.lon, k.lat, 0)[0] || null);
    if (k) return [{ name: T('{lat}, {lon}', { lat: k.lat.toFixed(5), lon: k.lon.toFixed(5) }), dazu: T('Koordinaten'), ...k, zoom: 19, kasten: null, ort: '', land: hier && 'DE', bundesland: hier, art: 'koordinaten', haus: false, strasse: '', nr: '' }]; // prettier-ignore
    const q = String(text || '')
      .trim()
      .replace(/\s+/g, ' ');
    if (q.length < 2) return [];
    const L = await frage('/search?' + new URLSearchParams({ q, format: 'jsonv2', addressdetails: '1', limit: '8', viewbox: nahe.map(v => v.toFixed(3)).join(), 'accept-language': sprache }), holen); // prettier-ignore
    // (the same street comes in pieces, a town as a point and as an area: once is enough)
    const da = new Set();
    return (Array.isArray(L) ? L : [])
      .map(treffer)
      .filter(t => Number.isFinite(t.lat) && Number.isFinite(t.lon))
      .filter(t => {
        const s = t.name + '|' + t.dazu;
        return !da.has(s) && da.add(s);
      })
      .slice(0, 6);
  }
  async function wo(lat, lon, { holen = (...a) => fetch(...a) } = {}) {
    try {
      const j = await frage('/reverse?' + new URLSearchParams({ lat: lat.toFixed(3), lon: lon.toFixed(3), format: 'jsonv2', zoom: '14', addressdetails: '1', 'accept-language': 'de' }), holen, 6000); // prettier-ignore
      return j && j.address ? { ort: stadt(j.address), land: land(j.address), bundesland: bundesland(j.address) } : null; // prettier-ignore
    } catch (e) {
      return null;
    }
  }
  const QUELLE = { text: 'Ortssuche © OpenStreetMap-Mitwirkende', link: 'https://www.openstreetmap.org/copyright' };
  return Object.assign(suche, { koordinaten, finde, wo, treffer, QUELLE });
})();
