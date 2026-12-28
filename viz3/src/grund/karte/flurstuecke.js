// ===================== planer, map: the official parcels (FLUR; pure but for the requests) =====================
// Every state keeps its land register map (ALKIS) and gives the parcels away; Bavaria only a picture of them. One request for a small box brings them with number and area.
//   FLUR.LAND['TH'] → { url, typ, … }, ['BY'] → { bild, ebene, … }           FLUR.adresse('TH', [e0, n0, e1, n1] in UTM metres) → URL
//   FLUR.lies(text, 'TH') → [{ id, nummer, gemarkung, gemeinde, flur, flaeche, teile: [{ aussen: [[lon, lat] …], innen: [ring …] }], lage, nutzung, buchung, recht }]      throws when it is an error message
//   FLUR.sammler({ holen, pixel }) → { zeige([w, s, o, n], ['TH']), flaechen: Map, bei(lon, lat), hoer(fn), stand('TH'), nochmal() }      asks box by box, each box once
//       await .hole([lon, lat], ['BY']): the one at this place, read off the picture where there is nothing else (ablesen.js; then f.gelesen, no number, no official area)
//   FLUR.lage() → a layer of tiles for KARTE.baue: the lines where there is only the picture of them; .an = false hides it
//   FLUR.toleranz(land) → metres that two neighbours' common corner may lie apart (UMRISS.vereinige)
// What is said about a parcel here is its number, its area and its place, nothing about people or houses. Where the addresses are from: docs/planer/karte.md
import { GRUNDGEO } from '../grund_geo.js';
import { ABLESEN } from './ablesen.js';
import { ABTAST } from './abtasten.js';
import { LAND } from './laender.js';
import { LUFTBILD } from './luftbild.js';
export const FLUR = (() => {
  const JAHR = new Date().getFullYear(),
    BY20 = { lizenz: 'dl-de/by-2-0', link: 'https://www.govdata.de/dl-de/by-2-0' },
    ZERO = { lizenz: 'dl-de/zero-2-0', link: 'https://www.govdata.de/dl-de/zero-2-0' },
    CCBY = { lizenz: 'CC BY 4.0', link: 'https://creativecommons.org/licenses/by/4.0/deed.de' },
    AVE = 'ave:Flurstueck';
  // json: answers in GeoJSON, longitude first; grad: the box in degrees, too; srs: names the system the way this service wants it ('urn': only behind the box)
  const L = {
    BW: { url: 'https://owsproxy.lgl-bw.de/owsproxy/wfs/WFS_LGL-BW_ALKIS', typ: 'nora:v_al_flurstueck', json: true, von: `© LGL-BW (${JAHR})`, ...BY20 }, // prettier-ignore
    BY: { bild: 'https://geoservices.bayern.de/od/wms/alkis/v1/parzellarkarte', ebene: 'by_alkis_parzellarkarte_farbe', linien: 'by_alkis_parzellarkarte_umr_schwarz', von: 'Bayerische Vermessungsverwaltung – www.geodaten.bayern.de', ...CCBY }, // prettier-ignore
    BE: { url: 'https://gdi.berlin.de/services/wfs/alkis_flurstuecke', typ: 'alkis_flurstuecke:flurstuecke', json: true, grad: true, von: 'Geoportal Berlin / ALKIS', ...ZERO }, // prettier-ignore
    BB: { url: 'https://isk.geobasis-bb.de/ows/alkis_vereinf_wfs', typ: AVE, srs: 'urn', von: '© GeoBasis-DE/LGB', ...BY20 }, // prettier-ignore
    HB: { url: 'https://opendata.lgln.niedersachsen.de/doorman/noauth/alkishb_wfs_sf', typ: 'adv:AX_Flurstueck', von: `Landesamt GeoInformation Bremen ${JAHR}`, ...CCBY }, // prettier-ignore
    HH: { url: 'https://geodienste.hamburg.de/WFS_HH_ALKIS_vereinfacht', typ: AVE, von: 'Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung', ...BY20 }, // prettier-ignore
    HE: { url: 'https://www.gds.hessen.de/wfs2/aaa-suite/cgi-bin/alkis/vereinf/wfs', typ: AVE, von: 'Hessische Verwaltung für Bodenmanagement und Geoinformation', ...ZERO }, // prettier-ignore
    MV: { url: 'https://www.geodaten-mv.de/dienste/alkis_wfs_einfach', typ: AVE, srs: 'urn', von: `© GeoBasis-DE/M-V ${JAHR}`, ...CCBY }, // prettier-ignore
    NI: { url: 'https://opendata.lgln.niedersachsen.de/doorman/noauth/alkis_wfs_einfach', typ: AVE, srs: 'urn', von: `© GeoBasis-DE/LGLN ${JAHR}`, ...CCBY }, // prettier-ignore
    NW: { url: 'https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht', typ: AVE, von: 'Geobasis NRW', ...ZERO }, // prettier-ignore
    RP: { url: 'https://geo5.service24.rlp.de/wfs/alkis_rp.fcgi', typ: AVE, srs: 'urn', von: `© GeoBasis-DE / LVermGeoRP ${JAHR}, www.lvermgeo.rlp.de`, ...BY20 }, // prettier-ignore
    SH: { url: 'https://service.gdi-sh.de/SH_INSPIREDOWNLOAD_AI_CP_ALKIS', typ: 'cp:CadastralParcel', von: '© GeoBasis-DE/LVermGeo SH', ...CCBY }, // prettier-ignore
    SL: { url: 'https://geoportal.saarland.de/registry/wfs/414', typ: 'ALKIS_ALKIS_WFS_ohne_Eig:Flurstueck', von: `© GeoBasis DE/LVGL-SL (${JAHR})`, ...BY20 }, // prettier-ignore
    SN: { url: 'https://geodienste.sachsen.de/aaa/public_alkis/vereinf/wfs', typ: AVE, srs: 'urn', von: 'Landesamt für Geobasisinformation Sachsen (GeoSN)', ...BY20 }, // prettier-ignore
    ST: { url: 'https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_ALKIS_WFS_OpenData/guest', typ: AVE, von: '© GeoBasis-DE / LVermGeo ST', ...BY20 }, // prettier-ignore
    TH: { url: 'https://www.geoproxy.geoportal-th.de/geoproxy/services/adv_alkis_wfs', typ: AVE, srs: 'urn', von: '© GDI-Th', ...CCBY }, // prettier-ignore
  };
  const MAX = 1000;
  function adresse(land, [e0, n0, e1, n1], anzahl = MAX) {
    const q = L[land],
      zone = LAND.zone(land),
      epsg = 25800 + zone;
    let box = [e0, n0, e1, n1].map(v => v.toFixed(2)).join(',') + (q.srs === 'urn' ? `,urn:ogc:def:crs:EPSG::${epsg}` : `,EPSG:${epsg}`); // prettier-ignore
    if (q.grad) {
      const E = [[e0, n0], [e1, n0], [e0, n1], [e1, n1]].map(p => GRUNDGEO.utmGrad(p[0], p[1], zone)), // prettier-ignore
        x = E.map(p => p[0]),
        y = E.map(p => p[1]);
      box = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map(v => v.toFixed(7)).join(',') + ',EPSG:4326'; // prettier-ignore
    }
    const p = ['SERVICE=WFS', 'VERSION=2.0.0', 'REQUEST=GetFeature', 'TYPENAMES=' + q.typ];
    if (q.json) p.push('OUTPUTFORMAT=application/json', 'SRSNAME=EPSG:4326');
    else if (q.srs !== 'urn') p.push(`SRSNAME=EPSG:${epsg}`);
    return `${q.url}?${p.join('&')}&COUNT=${anzahl}&BBOX=${box}`;
  }

  // ---------------- reading the answers ----------------
  // the number as people write it, out of the official mark: state 2, district 4, field 3, numerator 5, denominator 4, sequence 2
  function nummerAus(kz) {
    const m = String(kz || '').match(/^\d{2}.{4}.{3}([\d_]{5})([\d_]{0,4})/);
    if (!m) return '';
    const z = m[1].replace(/_/g, '').replace(/^0+/, ''),
      n = m[2].replace(/_/g, '').replace(/^0+/, '');
    return z + (n ? '/' + n : '');
  }
  const ganz = v => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  };
  const flurText = v => String(v ?? '').replace(/^flur\s*/i, '').replace(/^0+/, ''); // prettier-ignore
  // utm: easting, northing → degrees; else as it is
  const wandler = (zone, x) => (Math.abs(x) > 400 ? (a, b) => GRUNDGEO.utmGrad(a > 3e7 ? a % 1e6 : a, b, zone) : (a, b) => [a, b]); // prettier-ignore
  function ring(R, zone) {
    if (!R.length) return [];
    const w = wandler(zone, R[0][0]),
      Q = R.map(p => w(p[0], p[1])),
      a = Q[0],
      z = Q[Q.length - 1];
    if (Q.length > 1 && Math.abs(a[0] - z[0]) < 1e-9 && Math.abs(a[1] - z[1]) < 1e-9) Q.pop();
    return Q;
  }
  // what is only looked at to choose the parcels of an address (vorwahl.js) and stays on this page: it never goes into the border, the packet or a file
  const daneben = ({ lage, nutzung, buchung, recht }) => ({
    lage: String(lage ?? ''), // where it lies: „Musterweg 7“
    nutzung: String(nutzung ?? ''), // „Wohnbaufläche;800|Garten;120“
    buchung: String(buchung ?? ''), // the mark of the entry it is registered with (Baden-Württemberg, Bremen): the same mark, one property. It names nobody
    recht: /^\s*(kein|false|nein|$)/i.test(String(recht ?? '')) ? '' : String(recht), // a land consolidation is under way
  });
  function liesJson(text, land) {
    const j = JSON.parse(text),
      zone = +((JSON.stringify(j.crs || '').match(/258(3[1-3])/) || [])[1] || LAND.zone(land));
    if (!Array.isArray(j.features)) throw new Error('keine Flurstücke in der Antwort');
    return j.features.map(f => {
      const p = f.properties || {},
        kz = p.flurstueckskennzeichen || p.fsko || p.flstkennz || p.nationalCadastralReference || '',
        g = f.geometry || {},
        T = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      return {
        id: kz || String(f.id || ''),
        nummer: p.flurstueckstext || (p.zae ? p.zae + (p.nen ? '/' + p.nen : '') : '') || p.label || nummerAus(kz),
        gemarkung: p.gemarkung_name || p.namgmk || p.gemarkung || '',
        gemeinde: p.gemeinde_name || p.namgem || p.gemeinde || '',
        flur: flurText(p.flurnummer ?? p.fln ?? p.flur),
        flaeche: ganz(p.amtliche_flaeche ?? p.afl ?? p.flaeche ?? p.areaValue),
        ...daneben({ lage: p.lagebeztxt, nutzung: p.tntxt, buchung: p.ist_gebucht, recht: p.abwrecht }),
        teile: T.map(R => ({ aussen: ring(R[0] || [], zone), innen: R.slice(1).map(r => ring(r, zone)) })),
      };
    });
  }
  const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const klar = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (g, k) => (k[0] === '#' ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)) : (ZEICHEN[k] ?? g))).trim(); // prettier-ignore
  // GML without a parser of its own: names are compared without prefix and case, for the states write them differently
  function liesGml(text, land) {
    if (/<(?:\w+:)?(?:ExceptionReport|ServiceExceptionReport)\b/i.test(text.slice(0, 3000)))
      throw new Error(klar((text.match(/<(?:\w+:)?(?:ExceptionText|ServiceException)\b[^>]*>([^<]*)/i) || [, 'Fehler'])[1]).slice(0, 200)); // prettier-ignore
    if (!/<(?:\w+:)?FeatureCollection\b/i.test(text.slice(0, 3000))) throw new Error('keine Flurstücke in der Antwort');
    const zone = +((text.match(/srsName="[^"]*\b258(3[1-3])"/i) || [])[1] || LAND.zone(land)),
      A = [];
    for (const m of text.matchAll(
      /<((?:[\w.-]+:)?(?:AX_Flurstueck|Flurstueck|CadastralParcel))(\s[^>]*)?>([\s\S]*?)<\/\1>/gi
    )) {
      const s = m[3].replace(/<((?:\w+:)?(?:boundedBy|referencePoint|objektkoordinaten))\b[\s\S]*?<\/\1>/gi, ''),
        feld = n => klar((s.match(new RegExp(`<(?:[\\w.-]+:)?${n}(?:\\s[^>]*)?>([^<]*)<`, 'i')) || [, ''])[1]),
        kz = feld('flstkennz') || feld('flurstueckskennzeichen') || feld('nationalCadastralReference'),
        zae = feld('flstnrzae') || feld('zaehler'),
        nen = feld('flstnrnen') || feld('nenner');
      const teile = [];
      for (const g of s.matchAll(/<((?:\w+:)?(?:PolygonPatch|Polygon))\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
        const ringe = art => [...g[2].matchAll(new RegExp(`<((?:\\w+:)?${art})\\b[^>]*>([\\s\\S]*?)</\\1>`, 'gi'))].map(r => ring(punkte(r[2]), zone)); // prettier-ignore
        const aussen = ringe('exterior')[0];
        if (aussen && aussen.length >= 3) teile.push({ aussen, innen: ringe('interior').filter(r => r.length >= 3) });
      }
      A.push({
        id: kz || (String(m[2] || '').match(/gml:id="([^"]+)"/) || [, ''])[1],
        nummer: feld('flurstnr') || (zae ? zae.replace(/^0+/, '') + (nen ? '/' + nen.replace(/^0+/, '') : '') : '') || feld('label') || nummerAus(kz), // prettier-ignore
        gemarkung: feld('gemarkung'),
        gemeinde: feld('gemeinde'),
        flur: flurText(feld('flur')),
        flaeche: ganz(feld('flaeche') || feld('amtlicheFlaeche') || feld('areaValue')),
        ...daneben({ lage: feld('lagebeztxt'), nutzung: feld('tntxt'), buchung: (s.match(/<(?:\w+:)?istGebucht\b[^>]*href="([^"]+)"/i) || [])[1], recht: feld('abwrecht') }), // prettier-ignore
        teile,
      });
    }
    return A;
  }
  // every posList of a ring one after the other (a ring may be made of several pieces, arcs come as their three points)
  function punkte(s) {
    const R = [];
    for (const m of s.matchAll(/<(?:\w+:)?(?:posList|pos)\b([^>]*)>([^<]*)</gi)) {
      const n = /srsDimension="3"/.test(m[1]) ? 3 : 2,
        Z = m[2].trim().split(/\s+/).map(Number);
      for (let i = 0; i + 1 < Z.length; i += n) {
        const a = R[R.length - 1];
        if (!(a && Math.abs(a[0] - Z[i]) < 1e-4 && Math.abs(a[1] - Z[i + 1]) < 1e-4)) R.push([Z[i], Z[i + 1]]);
      }
    }
    return R.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1])) ? R : [];
  }
  function lies(text, land) {
    const A = /^\s*[{[]/.test(text) ? liesJson(text, land) : liesGml(text, land),
      M = new Map();
    // (one parcel in several objects: the Saarland writes each piece by itself)
    for (const f of A) {
      f.land = land;
      f.teile = f.teile.filter(t => t.aussen.length >= 3);
      if (!f.id || !f.teile.length) continue;
      if (M.has(f.id)) M.get(f.id).teile.push(...f.teile);
      else M.set(f.id, f);
    }
    return [...M.values()];
  }
  const drinRing = (R, x, y) => {
    let c = false;
    for (let i = 0, j = R.length - 1; i < R.length; j = i++)
      if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; // prettier-ignore
    return c;
  };
  // the piece of the parcel the point lies in, or null
  const teilBei = (f, lon, lat) => f.teile.find(t => drinRing(t.aussen, lon, lat) && !t.innen.some(r => drinRing(r, lon, lat))) || null; // prettier-ignore

  // ---------------- box by box, each once ----------------
  function sammler({
    holen = (...a) => fetch(...a),
    pixel = LUFTBILD.pixel,
    feld = 240,
    gleichzeitig = 3,
    geduld = 20000,
    mehr = 24,
  } = {}) {
    const flaechen = new Map(),
      kaesten = new Map(), // 'TH/2602/23315' → 'wartet' | 'laedt' | 'da' | { wieder }
      stand = {}, // state → { gut, schlecht, fehler }
      ohren = new Set();
    let warte = [],
      laufend = 0;
    const sag = was => ohren.forEach(fn => fn(was));
    function zeige([w, s, o, n], laender) {
      const neu = [];
      for (const land of laender) {
        if (!L[land] || L[land].bild) continue;
        const z = LAND.zone(land),
          E = [[w, s], [o, s], [w, n], [o, n]].map(p => GRUNDGEO.utm(p[0], p[1], z)), // prettier-ignore
          a0 = Math.floor(Math.min(...E.map(p => p[0])) / feld),
          a1 = Math.floor(Math.max(...E.map(p => p[0])) / feld),
          b0 = Math.floor(Math.min(...E.map(p => p[1])) / feld),
          b1 = Math.floor(Math.max(...E.map(p => p[1])) / feld);
        if ((a1 - a0 + 1) * (b1 - b0 + 1) > mehr) return false; // (too far away to look at single parcels)
        for (let a = a0; a <= a1; a++)
          for (let b = b0; b <= b1; b++) {
            const k = `${land}/${a}/${b}`,
              da = kaesten.get(k);
            if (da === 'da' || da === 'laedt' || (da && da.wieder > Date.now())) continue;
            const d = Math.hypot(a + 0.5 - (a0 + a1 + 1) / 2, b + 0.5 - (b0 + b1 + 1) / 2);
            neu.push({ k, land, d, box: [a * feld, b * feld, (a + 1) * feld, (b + 1) * feld] });
          }
      }
      // (what waited for another part of the map is forgotten)
      for (const q of warte) if (kaesten.get(q.k) === 'wartet') kaesten.delete(q.k);
      warte = neu.sort((a, b) => a.d - b.d);
      for (const q of warte) kaesten.set(q.k, 'wartet');
      pumpe();
      return true;
    }
    function pumpe() {
      while (laufend < gleichzeitig && warte.length) lade(warte.shift());
    }
    async function lade({ k, land, box }) {
      laufend++;
      kaesten.set(k, 'laedt');
      const S = (stand[land] = stand[land] || { gut: 0, schlecht: 0, fehler: '' }),
        stopp = new AbortController(),
        uhr = setTimeout(() => stopp.abort(), geduld);
      sag({ laedt: true });
      try {
        const r = await holen(adresse(land, box), { signal: stopp.signal });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        for (const f of lies(await r.text(), land)) {
          // (a parcel reaches into several boxes and comes the same each time)
          if (!flaechen.has(f.id)) flaechen.set(f.id, f);
        }
        kaesten.set(k, 'da');
        S.gut++;
        S.schlecht = 0;
        S.fehler = '';
      } catch (e) {
        kaesten.set(k, { wieder: Date.now() + 20000 });
        S.schlecht++;
        S.fehler = (e && e.name === 'AbortError' ? 'keine Antwort' : e && e.message) || 'Fehler';
      } finally {
        clearTimeout(uhr);
        laufend--;
        sag({ land, stand: S, laedt: laufend + warte.length > 0 });
        pumpe();
      }
    }
    async function hole([lon, lat], laender) {
      const d = 0.00002;
      zeige([lon - d, lat - d, lon + d, lat + d], laender);
      const land = laender.find(l => L[l] && L[l].bild);
      if (!land || bei(lon, lat)) return;
      const S = (stand[land] = stand[land] || { gut: 0, schlecht: 0, fehler: '' });
      laufend++;
      sag({ laedt: true });
      try {
        const r = await ABLESEN.lies(L[land], lon, lat, pixel);
        if (r.ring) {
          const m = r.ring.reduce((a, p) => [a[0] + p[0] / r.ring.length, a[1] + p[1] / r.ring.length], [0, 0]),
            id = `${land} ${m[0].toFixed(5)} ${m[1].toFixed(5)}`;
          flaechen.set(id, { id, land, gelesen: true, nummer: '', gemarkung: '', gemeinde: '', flur: '', flaeche: null, teile: [{ aussen: r.ring, innen: [] }] }); // prettier-ignore
        }
        Object.assign(S, { gut: S.gut + 1, schlecht: 0, fehler: '' });
      } catch (e) {
        S.schlecht++;
        S.fehler = (e && e.message) || 'Fehler';
      } finally {
        laufend--;
        sag({ land, stand: S, laedt: laufend + warte.length > 0 });
        pumpe();
      }
    }
    function bei(lon, lat) {
      let best = null;
      for (const f of flaechen.values()) {
        const t = teilBei(f, lon, lat);
        // (one inside the other: the smaller one)
        if (t && (!best || (f.flaeche || 1e12) < (best.f.flaeche || 1e12))) best = { f, t };
      }
      return best;
    }
    return {
      zeige,
      hole,
      flaechen,
      bei,
      laedt: () => laufend + warte.length > 0,
      stand: land => stand[land] || null,
      hoer: fn => (ohren.add(fn), () => ohren.delete(fn)),
      nochmal() {
        for (const [k, v] of kaesten) if (v && v.wieder) kaesten.delete(k);
        for (const l in stand) stand[l].schlecht = 0;
      },
    };
  }
  // (for the packet: the licences want it said that the data was worked on – turned into metres, joined, dragged)
  const quelle = land => L[land] && { was: L[land].bild ? 'Grenze, abgelesen von der Parzellarkarte' : 'Grenze, amtliche Flurstücke (ALKIS)', von: L[land].von + ' (Daten bearbeitet)', lizenz: L[land].lizenz, stand: new Date().toISOString().slice(0, 10), link: L[land].link }; // prettier-ignore
  // the picture of the lines, over the photo; white with a dark edge, as the parcels of the other states are drawn
  function lage() {
    const HALB = Math.PI * 6378137;
    const l = {
      id: 'parzellen',
      an: true,
      rang: 2,
      kachel: 512,
      von: 16,
      bis: 19,
      dicht: false,
      deckt: zoom => (l.an && zoom >= 16.8 ? 1 : 0),
      adressen(z, x, y) {
        const g = (2 * HALB) / 2 ** z,
          w = x * g - HALB,
          n = HALB - y * g,
          land = LAND.bei(...GRUNDGEO.kachelGrad(z, x + 0.5, y + 0.5), 0.6).find(k => L[k].bild);
        return land ? [{ quelle: land + ' Parzellen', url: ABLESEN.adresse(L[land], [w, n - g, w + g, n], [512, 512], true) }] : []; // prettier-ignore
      },
      quellen: () => [], // (named by the page together with the other parcels)
      lesbar: true, // (its pixels are read)
      faerbe(bild) {
        const b = new OffscreenCanvas(bild.naturalWidth, bild.naturalHeight),
          p = b.getContext('2d', { willReadFrequently: true });
        p.drawImage(bild, 0, 0);
        const d = p.getImageData(0, 0, b.width, b.height);
        ABTAST.nurLinien(d.data, b.width, b.height);
        p.putImageData(d, 0, 0);
        const male = (farbe, f) => {
          const c = new OffscreenCanvas(b.width, b.height),
            g = c.getContext('2d');
          f(g);
          g.globalCompositeOperation = 'source-in';
          g.fillStyle = farbe;
          g.fillRect(0, 0, c.width, c.height);
          return c;
        };
        const rand = male('rgba(20,28,16,.4)', g => [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([x, y]) => g.drawImage(b, x, y))), // prettier-ignore
          strich = male('rgba(255,255,255,.9)', g => g.drawImage(b, 0, 0));
        rand.getContext('2d').globalCompositeOperation = 'source-over';
        rand.getContext('2d').drawImage(strich, 0, 0);
        return rand;
      },
    };
    return l;
  }
  const toleranz = land => (L[land] && L[land].bild ? 0.3 : 0.03);
  return { LAND: L, adresse, lies, nummerAus, teilBei, sammler, quelle, lage, toleranz, MAX };
})();
