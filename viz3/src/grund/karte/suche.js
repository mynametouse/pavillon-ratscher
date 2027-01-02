// ===================== planer, map: find a place (SUCHE, pure but for the one request) =====================
//   SUCHE.koordinaten('50,4991 10,7692') → { lat, lon } | null      decimal (with point or comma), degrees and minutes, UTM 32U …, links of maps with a place in them
//   SUCHE.finde(text, { holen }) → [{ name, dazu, lat, lon, zoom, kasten?, ort, land, bundesland, art, haus, strasse, nr }]      coordinates at once, else Nominatim (OpenStreetMap)
//       haus: a single house was found; strasse, nr: its address ('' where there is none), for the official address points (adresse.js)
//       land: 'DE' | 'IT' | '' (coordinates somewhere else); bundesland: 'TH' …, null abroad; statt: 'Contrada Muster' – no map knows that, this is the town behind it
//       Germany is asked as ever. Italy is asked first when the words say so („Via Roma 12, Cefalù“), and after it when Germany knows nothing of that name but an inn („Taormina“)
//   SUCHE.italienisch(text) → the same question as the service understands it, „C.da“ and „(PA)“ written out | '' when nothing in it is Italian
//   SUCHE.anlage(text) → the question in the service’s own words when a colony of allotments is meant („KGV Seilbahn, Parzelle 12, Leipzig“ → „Kleingartenanlage Seilbahn, Leipzig“) | ''
//   SUCHE.wo(lat, lon, { holen }) → { ort, land, bundesland } | null      which town and state is this? (asked for the place to about 100 m, that is enough)
// Rules of the service (operations.osmfoundation.org/policies/nominatim): asked only when the person presses Enter, never while typing, at most once a second (a second
// try when nothing came), answers are kept, the source is named. Another service takes its place by SUCHE.dienst = 'https://…'; SUCHE.dienst = '' switches it off (coordinates still work).
// The one second counts for all visitors of a website together: a page that has many of them says when it is one's turn (window.PLANER_SUCHPLATZ = async () => ms to wait, the product
// test's service: planer/erprobung/dienst/dienst.js). Whoever would wait too long, or gets no answer, is served by the second one, Photon of komoot (photon.komoot.io: free to use within
// reason; the same data, OpenStreetMap). SUCHE.zweiter = '' leaves it out.
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { LAND } from './laender.js';
export const SUCHE = (() => {
  const hin = (lat, lon) => {
    // (longitude first: turned round where only the other way lies in Europe)
    if (lat < 25 && ((lon > 40 && lon < 72) || LAND.staat(lat, lon) === 'IT')) [lat, lon] = [lon, lat];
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
  const suche = { dienst: 'https://nominatim.openstreetmap.org', zweiter: 'https://photon.komoot.io' },
    WARTE = 6000, // (longer than this nobody waits for his turn)
    gemerkt = new Map();
  // Photon's answer in the words of the first service
  const ALSWAS = {
    house: ['building', 30],
    street: ['road', 26],
    locality: ['locality', 20],
    district: ['suburb', 19],
    city: ['city', 16],
    county: ['county', 12],
    state: ['state', 8],
  };
  function vonPhoton(f) {
    const p = (f && f.properties) || {},
      [lon, lat] = (f && f.geometry && f.geometry.coordinates) || [],
      [addresstype, place_rank] = ALSWAS[p.type] || ['', 18],
      e = Array.isArray(p.extent) && p.extent.length === 4 ? p.extent : null, // (west, north, east, south)
      name = p.name || (p.type === 'house' ? '' : p.street) || '';
    return {
      lat,
      lon,
      name,
      addresstype,
      place_rank,
      category: p.osm_key,
      type: p.osm_value,
      display_name: name,
      ...(e ? { boundingbox: [e[3], e[1], e[0], e[2]] } : {}),
      address: { house_number: p.housenumber, road: p.street || (p.type === 'street' ? p.name : undefined), postcode: p.postcode, city: p.city || (p.type === 'city' ? p.name : undefined), suburb: p.district, county: p.county, state: p.state, ...(p.countrycode === 'IT' ? { country: p.country, country_code: 'it' } : {}) }, // prettier-ignore
    };
  }
  async function hole(url, holen, geduld) {
    const stopp = new AbortController(),
      uhr = setTimeout(() => stopp.abort(), geduld);
    try {
      const r = await holen(url, { signal: stopp.signal });
      return r.ok ? { j: await r.json() } : { grund: String(r.status), schluss: r.status < 500 }; // (below 500 it says no: too many questions, or a wrong one)
    } catch (e) {
      return { grund: e && e.message, schluss: !!e && e.name === 'AbortError' };
    } finally {
      clearTimeout(uhr);
    }
  }
  let zuletzt = 0;
  async function frage(pfad, holen, geduld = 15000, zweite = null, staat = 'DE') {
    if (!suche.dienst) throw new Error(T('Die Ortssuche ist abgeschaltet. Koordinaten gehen weiterhin.'));
    if (gemerkt.has(pfad)) return gemerkt.get(pfad);
    let grund = '',
      dran = 0;
    if (typeof globalThis.PLANER_SUCHPLATZ === 'function')
      dran = await Promise.race([globalThis.PLANER_SUCHPLATZ(), new Promise(r => setTimeout(r, 2500, 0))]).catch(
        () => 0
      );
    for (let mal = 0; mal < 2 && !(dran > WARTE && zweite && suche.zweiter); mal++) {
      const warten = Math.max(zuletzt + 1100 - Date.now(), mal ? 0 : +dran || 0);
      zuletzt = Math.max(Date.now() + Math.max(0, warten), zuletzt + 1100);
      if (warten > 0) await new Promise(r => setTimeout(r, warten));
      const a = await hole(suche.dienst + pfad, holen, geduld);
      if (a.j) {
        gemerkt.set(pfad, a.j);
        return a.j;
      }
      grund = a.grund;
      if (a.schluss) break;
    }
    if (zweite && suche.zweiter) {
      const a = await hole(suche.zweiter + zweite, holen, geduld),
        L = a.j && Array.isArray(a.j.features) ? a.j.features : null;
      if (L) {
        const j = L.filter(f => f.geometry && (!f.properties.countrycode || f.properties.countrycode === staat)).map(
          vonPhoton
        );
        gemerkt.set(pfad, j);
        return j;
      }
      grund = grund || a.grund;
    }
    const ohne = typeof navigator !== 'undefined' && navigator.onLine === false, // (the browser itself knows that there is no connection)
      f = new Error(ohne ? T('Gerade besteht keine Verbindung ins Internet. Die Suche und das Luftbild brauchen sie.') : T('Die Ortssuche antwortet gerade nicht. Versuch es gleich noch einmal, oder gib Koordinaten ein.')); // prettier-ignore
    f.grund = grund;
    throw f;
  }
  const stadt = a => a.city || a.town || a.village || a.municipality || a.hamlet || a.county || '',
    staat = a => String(a.country_code || 'de').toUpperCase(),
    // (the letters of its states are those of states elsewhere, too: AT-5, IT-82)
    land = a => (staat(a) !== 'DE' ? null : LAND.vonName(a.state) || String(a['ISO3166-2-lvl4'] || '').replace(/^DE-/, '') || (a.city === 'Berlin' ? 'BE' : null)); // prettier-ignore
  function treffer(q) {
    const a = q.address || {},
      ort = stadt(a),
      // (a colony of allotments may have the number of its club house: that is nobody's garden, so it is a place and no address)
      kolonie = q.type === 'allotments',
      nr = kolonie ? '' : String(a.house_number || ''),
      weg =
        (!kolonie && (a.road || a.pedestrian || a.footway || a.path)) ||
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
      staat(a) === 'DE' ? '' : a.country,
    ])
      // prettier-ignore
      if (t && t !== name && !dazu.includes(t)) dazu.push(t);
    const k = (q.boundingbox || []).map(Number),
      kasten = k.length === 4 && k.every(Number.isFinite) ? [k[2], k[0], k[3], k[1]] : null,
      rang = +q.place_rank || 0;
    // a house: right above it; a street: its length; a place: near enough for the photo to appear
    // (a colony: near enough to tell its gardens apart, however large it is)
    const weit = kasten ? Math.max((kasten[2] - kasten[0]) * 0.63, kasten[3] - kasten[1]) * 111200 : 100,
      ab = kolonie ? 17.8 : 15.6,
      // (a whole region of Italy, „Sizilien“: all of it, one goes on from there)
      fern = staat(a) !== 'DE' && rang > 0 && rang <= 12,
      zoom = rang >= 28 || nr ? 19 : Math.max(fern ? 7 : ab, Math.min(18.5, Math.log2((156543 * 0.63 * 700) / Math.max(60, weit)))); // prettier-ignore
    return { name, dazu: dazu.join(', '), lat: +q.lat, lon: +q.lon, zoom, kasten, ort, land: staat(a), bundesland: land(a), art: q.addresstype || q.type, gattung: q.category || q.class || '', typ: q.type || '', haus: !!nr, strasse: weg, nr }; // prettier-ignore
  }
  // Some houses are entered with their number in the name of the street („Musterweg 6“ and no house number), and would be shown from far above like a street. What the person has typed
  // tells them from a street that is really called „Straße 12“
  function nummer(t, q) {
    const m = t.nr ? null : /^(.*[^\d\s])\s+(\d{1,4})\s?([a-z]?)$/i.exec(t.strasse);
    if (!m || /^(stra(ß|ss)e|weg|platz|gasse|allee|ring|pfad|zeile|parzelle)$/i.test(m[1])) return t;
    if (!new RegExp(`(^|\\D)${m[2]}\\s?${m[3]}($|[^\\da-z])`, 'i').test(q)) return t;
    return { ...t, strasse: m[1], nr: m[2] + m[3], haus: true, zoom: 19 };
  }
  // An allotment has no address, one knows the name of its colony. Clubs write it in twenty ways (KGV, KGA, Gartenverein, Schrebergärten …), the map has it in yet another, and no map knows the number of a
  // plot. The service has one word for all such places, whatever they are called there: „Kleingartenanlage“ (tried with real names, 2.1.2027: „KGV …“ found a helipad, „Kleingartenverein …“ a town far away)
  const ENDE = '(?=$|[\\s,.;)])',
    VEREIN = new RegExp(`(^|[\\s,(])(?:d?kgv|kga|(?:dauer)?klein(?:garten|gärtner)(?:verein|anlage|kolonie|sparte|park|gemeinschaft|gelände)?|kleingärten|schreber(?:garten(?:verein|anlage|kolonie)?|gärten|verein)|garten(?:verein|anlage|kolonie|sparte)|lauben(?:kolonie|verein|gelände))${ENDE}`, 'gi'), // prettier-ignore
    PARZELLE = new RegExp(`(^|[\\s,(])(?:parzelle|pz|garten-?(?:nummer|nr)?|gartennummer|nummer|nr)\\.?\\s*(?:nr\\.?\\s*)?\\d{1,4}\\s?[a-z]?${ENDE}`, 'gi'), // prettier-ignore
    EV = new RegExp(`(^|[\\s,(])e\\.?\\s?v${ENDE}\\.?`, 'gi'),
    STRASSE = /(^|[\s,])(am|an de[mnr]|auf de[mnr]|beim?|bei den|hinter de[mnr]|im|neben de[mnr]|zu[mr]?|zu den)\s$/i; // („Am Schrebergarten 5“ is a street)
  function anlage(text) {
    const q = String(text || '').replace(/["„“”»«]/g, ' '),
      ohne = q.replace(VEREIN, (wort, vor, i) => (STRASSE.test(q.slice(0, i) + vor) ? wort : vor + ' '));
    if (ohne === q) return '';
    const rest = ohne.replace(PARZELLE, '$1 ').replace(EV, '$1 ').replace(/\s+/g, ' ').replace(/(?:\s*,)+/g, ',').replace(/^[\s,]+|[\s,]+$/g, ''); // prettier-ignore
    return rest ? 'Kleingartenanlage ' + rest : '';
  }
  // ---------------- Italy ----------------
  // People there write their streets short, the province in brackets, and „snc“ where a house has no number. The service knows the whole words
  const KURZ = [[/\bc\.?\s?da\b\.?/gi, 'Contrada'], [/\bv\.?\s?le\b\.?/gi, 'Viale'], [/\bp\.?\s?zz?a\b\.?/gi, 'Piazza'], [/\bc\.?\s?so\b\.?/gi, 'Corso'], [/\bv\.?\s?lo\b\.?/gi, 'Vicolo'], [/\bloc\.\s?/gi, ''], [/^v\.\s?/i, 'Via '], [/\s*\((?:[A-Z]{2})\)/g, ''], [/\b(?:n\.|n°|nr\.?|num\.)\s?(?=\d)/gi, ''], [/[\s,]*\b(?:s\.?n\.?c\.?)(?=$|[\s,])/gi, '']], // prettier-ignore
    WORT = /(^|[\s,])(via|viale|piazza|piazzale|piazzetta|corso|vicolo|contrada|lungomare|largo|salita|discesa|strada (?:statale|provinciale|comunale|vicinale)|trazzera|villaggio|borgo|sicilia|sizilien|sicily|italia|italien|italy)(?=$|[\s,])/i; // prettier-ignore
  function italienisch(text) {
    const q = KURZ.reduce((s, [m, w]) => s.replace(m, w), String(text || '')).replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim(); // prettier-ignore
    return WORT.test(q) ? q : '';
  }
  // Germany has no such place, only an inn that bears the name („Eiscafé Cefalù“ in the Palatinate), or for a single word a street and a shop: then the place they are called after was meant
  const WIRT = /^(restaurant|cafe|fast_food|ice_cream|bar|pub|biergarten|nightclub|food_court|hotel|guest_house|hostel|motel|apartment|chalet)$/, // prettier-ignore
    ORT = /^(boundary|place|natural)?$/,
    schlicht = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), // prettier-ignore
    nurName = (t, q) => (/^[^\s,\d]+$/.test(q) ? !ORT.test(t.gattung) : (WIRT.test(t.typ) || /^(shop|craft|office)$/.test(t.gattung)) && !(t.strasse && schlicht(q).includes(schlicht(t.strasse)))); // prettier-ignore

  async function finde(text, { holen = (...a) => fetch(...a) } = {}) {
    const k = koordinaten(text);
    if (k) return [{ name: T('{lat}, {lon}', { lat: k.lat.toFixed(5), lon: k.lon.toFixed(5) }), dazu: T('Koordinaten'), ...k, zoom: 19, kasten: null, ort: '', land: LAND.staat(k.lon, k.lat), bundesland: LAND.bei(k.lon, k.lat, 0)[0] || null, art: 'koordinaten', haus: false, strasse: '', nr: '' }]; // prettier-ignore
    const q = String(text || '')
      .trim()
      .replace(/\s+/g, ' ');
    if (q.length < 2) return [];
    const frag = (q, staat = 'DE') => frage('/search?' + new URLSearchParams({ q, format: 'jsonv2', countrycodes: staat.toLowerCase(), addressdetails: '1', limit: '8', 'accept-language': 'de' }), holen, 15000, '/api/?' + new URLSearchParams({ q, lang: 'de', limit: '8', bbox: staat === 'IT' ? '6.6,35.4,18.6,47.1' : '5.8,47.2,15.1,55.1' }), staat), // prettier-ignore
      liste = (L, q) => (Array.isArray(L) ? L : []).map(t => nummer(treffer(t), q)).filter(t => Number.isFinite(t.lat) && Number.isFinite(t.lon)); // prettier-ignore
    const dort = italienisch(q);
    let L = [];
    if (dort) {
      // (a street no map knows, a hamlet: the town behind the comma is found at least)
      L = liste(await frag(dort, 'IT'), dort);
      const stadt = dort.includes(',') ? dort.replace(/^[^,]*,\s*/, '').replace(/\b\d{5}\b\s*/, '') : '';
      if (!L.length && stadt) L = liste(await frag(stadt, 'IT'), stadt).map(t => ({ ...t, statt: dort.split(',')[0] }));
    }
    if (!L.length) {
      const seine = anlage(q);
      let R = seine ? await frag(seine) : [];
      if (!(Array.isArray(R) && R.length)) R = await frag(q);
      L = liste(R, q);
      if (!dort && !seine && L.every(t => nurName(t, q))) {
        const I = liste(await frag(q, 'IT').catch(e => (L.length ? [] : Promise.reject(e))), q);
        L = I.some(t => !L.length || ORT.test(t.gattung)) ? [...I, ...L] : [...L, ...I];
      }
    }
    // (the same street comes in pieces, a town as a point and as an area: once is enough)
    const da = new Set();
    return L.filter(t => {
      const s = t.name + '|' + t.dazu;
      return !da.has(s) && da.add(s);
    }).slice(0, 6);
  }
  async function wo(lat, lon, { holen = (...a) => fetch(...a) } = {}) {
    try {
      const j = await frage('/reverse?' + new URLSearchParams({ lat: lat.toFixed(3), lon: lon.toFixed(3), format: 'jsonv2', zoom: '14', addressdetails: '1', 'accept-language': 'de' }), holen, 6000); // prettier-ignore
      return j && j.address ? { ort: stadt(j.address), land: staat(j.address), bundesland: land(j.address) } : null;
    } catch (e) {
      return null;
    }
  }
  const QUELLE = { text: 'Ortssuche © OpenStreetMap-Mitwirkende', link: 'https://www.openstreetmap.org/copyright' };
  return Object.assign(suche, { koordinaten, anlage, italienisch, finde, wo, treffer, vonPhoton, QUELLE });
})();
