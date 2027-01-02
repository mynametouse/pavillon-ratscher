// ===================== planer, map: whose photo is it? (LUFTBILD) =====================
// The states photograph the country from the air every few years and give the pictures away (DOP20: 20 cm a pixel), each from a service of its own (WMS). Below them lies
// the map of basemap.de, for the way there and wherever a photo is missing. No key, no account, no server of ours; every source is named on the map and in the packet.
//   LUFTBILD.LAND['TH'] → { url, ebene, infrarot?, von, lizenz, … }          LUFTBILD.adresse('TH', [w, s, e, n] in EPSG:3857, [breite, hoehe], { png, infrarot }) → URL
//   LUFTBILD.eintrag('TH' | 'SIZ13') → the entry, of an older photo as well        LUFTBILD.jahre(lon, lat) → [{ land, jahr }, …] the photos of a place that has two, the newest first; else []        .alter(lon, lat) → a sentence how old the newest is there, or ''
//   LUFTBILD.lagen({ aelter() }) → the layers of karte.js        LUFTBILD.quelle('TH', { lon, lat }) → the entry for paket.quellen        .name(entry) → its line of text
//   LUFTBILD.tag('TH', { lon, lat }) → Promise of the day it was taken there, '' if nobody says it (aufnahme.js); quelle() and the map name it from then on
//   LUFTBILD.ausschnitt({ ort, kasten, mProPx }) → [{ land, url, b, h, quelle } …]   who may have a photo of this piece, best first ([] abroad): addresses for an <img>
//   LUFTBILD.bild({ ort, kasten: [w, s, o, n] metres around ort, mProPx, infrarot }, { holen }) → { data: ImageData, x0, y0, mProPx, land, quelle } | null (no infrared there)
//       x0, y0: the north west corner of the first pixel, first row north, true metres (GRUNDGEO.meter). Throws an Error with a German sentence when the photo does not come.
//   LUFTBILD.reihum({ ort, kasten, mProPx }, wie, tu) → what tu(piece) made of the first photo that came, or null        (each state in turn, see there)
//   LUFTBILD.finde('ST', { ort: { lat, lon }, holen, sag }) → true when another way of asking brings a picture there: every address is that way from then on, on this page and the next.
//       Once a page      LUFTBILD.weg('ST') → that way, { ebene, crs, format, url?, von? } | null: as usual
// Where the addresses are from and what was tested: docs/planer/karte.md
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { AUFNAHME } from './aufnahme.js';
import { AUSKUNFT } from './auskunft.js';
import { KACHELFOTO } from './kachelfoto.js';
import { LAND } from './laender.js';
export const LUFTBILD = (() => {
  const JAHR = new Date().getFullYear(),
    BY20 = { lizenz: 'dl-de/by-2-0', lizenzLink: 'https://www.govdata.de/dl-de/by-2-0' },
    ZERO = { lizenz: 'dl-de/zero-2-0', lizenzLink: 'https://www.govdata.de/dl-de/zero-2-0' },
    CCBY = { lizenz: 'CC BY 4.0', lizenzLink: 'https://creativecommons.org/licenses/by/4.0/deed.de' };
  // ebene: true colour; infrarot: the same photo with near infrared as red (leaves light up); bis: finest tiles worth asking for (18: 20 cm a pixel, 19: 10 cm); auch: a second address with the same photo;
  // mit: a state this photo has in it as well
  const L = {
    BW: { url: 'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C', ebene: 'IMAGES_DOP_20_RGB', von: `© LGL-BW (${JAHR})`, ...BY20 }, // prettier-ignore
    BY: { url: 'https://geoservices.bayern.de/od/wms/dop/v1/dop20', ebene: 'by_dop20c', infrarot: { ebene: 'by_dop20cir' }, von: 'Bayerische Vermessungsverwaltung – www.geodaten.bayern.de', ...CCBY }, // prettier-ignore
    BE: { url: 'https://gdi.berlin.de/services/wms/oi_dop2026', ebene: 'OI.OrthoimageCoverage', von: 'Geoportal Berlin / DOP 2026', stand: '2026', ...ZERO }, // prettier-ignore
    BB: { url: 'https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms', ebene: 'bebb_dop20c', von: 'GeoBasis-DE/LGB', mit: 'BE', ...BY20 }, // prettier-ignore
    HB: { url: 'https://geodienste.bremen.de/wms_dop20_2023', ebene: 'DOP20_2023_HB,DOP20_2023_BHV', von: '© GeoBasis-DE / Landesamt GeoInformation Bremen 2023', stand: '2023', ...CCBY }, // prettier-ignore
    HH: { url: 'https://geodienste.hamburg.de/wms_dop_zeitreihe_unbelaubt', ebene: 'dop_zeitreihe_unbelaubt', von: 'Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung', ...BY20 }, // prettier-ignore
    HE: { url: 'https://www.gds-srv.hessen.de/cgi-bin/lika-services/ogc-free-images.ows', ebene: 'he_dop20_rgb', infrarot: { ebene: 'he_dop20_cir' }, von: 'Hessische Verwaltung für Bodenmanagement und Geoinformation', ...ZERO }, // prettier-ignore
    MV: { url: 'https://www.geodaten-mv.de/dienste/adv_dop', ebene: 'mv_dop', infrarot: { url: 'https://www.geodaten-mv.de/dienste/gdimv_dopcir', ebene: 'gdimv_dopcir' }, von: `© GeoBasis-DE/M-V ${JAHR}`, ...CCBY }, // prettier-ignore
    NI: { url: 'https://opendata.lgln.niedersachsen.de/doorman/noauth/dop_wms', ebene: 'ni_dop20', von: `© GeoBasis-DE/LGLN ${JAHR}`, ...CCBY }, // prettier-ignore
    NW: { url: 'https://www.wms.nrw.de/geobasis/wms_nw_dop', ebene: 'nw_dop_rgb', von: 'Geobasis NRW', bis: 19, ...ZERO }, // prettier-ignore
    RP: { url: 'https://geo4.service24.rlp.de/wms/rp_dop20.fcgi', ebene: 'rp_dop20', von: `© GeoBasis-DE / LVermGeoRP ${JAHR}, www.lvermgeo.rlp.de`, ...BY20 }, // prettier-ignore
    SL: { url: 'https://geoportal.saarland.de/freewms/truedop', ebene: 'sl_dop20_rgb', infrarot: { ebene: 'sl_dop20_cir' }, von: '© LVGL Saarland', stand: '2026', ...BY20 }, // prettier-ignore
    SN: { url: 'https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest', ebene: 'sn_dop_020', infrarot: { url: 'https://geodienste.sachsen.de/wms_geosn_dop-cir/guest', ebene: 'sn_dop_020_cir' }, von: 'Landesamt für Geobasisinformation Sachsen (GeoSN)', ...BY20 }, // prettier-ignore
    ST: { url: 'https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_DOP_WMS_OpenData/guest', ebene: 'lsa_lvermgeo_dop20_2', von: '© GeoBasis-DE / LVermGeo ST', ...BY20, auch: { url: 'https://www.geodatenportal.sachsen-anhalt.de/wss/service/INSPIRE_LVermGeo_ATKIS_OI/guest', ebene: 'OI.OrthoimageCoverage', von: '© GeoBasis-DE / LVermGeo LSA' } }, // prettier-ignore
    SH: { url: 'https://service.gdi-sh.de/WMS_SH_DOP20col_OpenGBD', ebene: 'sh_dop20_rgb', von: '© GeoBasis-DE/LVermGeo SH', ...CCBY }, // prettier-ignore
    TH: { url: 'https://www.geoproxy.geoportal-th.de/geoproxy/services/DOP', ebene: 'th_dop', infrarot: { ebene: 'th_dop20cir' }, von: '© GDI-Th', ...CCBY }, // prettier-ignore
    // Sicily (docs/planer/karte.md, „Sizilien“): tiles and nothing else, the finest 47 cm a pixel (kachelfoto.js); sommer: taken in the dry months, what is yellow there is a meadow in summer and no March
    SIZ: { url: 'https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2022/ImageServer/tile', kacheln: 18, sommer: true, von: '© AGEA, Ortofoto 2022', stand: '2022', ...CCBY }, // prettier-ignore
  };
  // An older photo of the same country that shows more (25 cm a pixel): the map has a switch for it (jahre), and it steps in where the new one does not answer. Everything else goes by the new one.
  // The years stand here and nowhere else: what the map, the sentences and the packet say about them follows stand
  const FRUEHER = {
    SIZ13: { fuer: 'SIZ', url: 'https://map.sitr.regione.sicilia.it/gis/rest/services/ortofoto/ortofoto_2013_25cm_sicilia/MapServer/export', export: true, sommer: true, von: 'Regione Siciliana, S.I.T.R.', stand: '2012/2013', ...CCBY }, // prettier-ignore
  };
  const eintrag = k => L[k] || FRUEHER[k],
    frueher = land => Object.keys(FRUEHER).find(k => FRUEHER[k].fuer === land),
    inLand = k => LAND.IN[(FRUEHER[k] || { fuer: k }).fuer] || 'hier';
  // the photos of a place where there are two, the newest first: [{ land, jahr }]
  function jahre(lon, lat) {
    const k = LAND.dienstRund(lon, lat, 0.5)[0],
      alt = k && frueher(k);
    return alt ? [k, alt].map(land => ({ land, jahr: eintrag(land).stand.slice(-4) })) : [];
  }
  // (and who looks at such a place for the first time is told how old the picture is)
  function alter(lon, lat) {
    const [q] = jahre(lon, lat);
    return q
      ? T('Das Luftbild ist von {jahr}. Was seitdem gebaut oder gepflanzt wurde, fehlt darauf.', { jahr: q.jahr })
      : '';
  }
  // The map below: streets, houses, names of places. Tiles, first row, then column
  const BASIS = {
    url: (z, x, y) => `https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/${z}/${y}/${x}.png`, // prettier-ignore
    von: `© GeoBasis-DE / BKG ${JAHR}`,
    ...CCBY,
  };
  const AB = 14.6; // from this zoom on the photos are shown; further out the map leads the way

  // Where a service wants to be asked another way (finde, below): the map, the loader of the 3D garden and its program each have a copy of this module and share what one of them found
  const WEGE = 'gp-luftwege',
    gefunden = {};
  function wege() {
    try {
      return JSON.parse(sessionStorage.getItem(WEGE)) || {};
    } catch (e) {
      return {}; // (no such store, or nothing of ours in it)
    }
  }
  const weg = land => (land in gefunden ? gefunden : wege())[land] || null;
  function merke(land, W) {
    gefunden[land] = W;
    try {
      sessionStorage.setItem(WEGE, JSON.stringify({ ...wege(), [land]: W }));
    } catch (e) {} // (then this copy alone knows it)
  }

  function adresse(land, kasten, [b, h], { png = false, infrarot = false, weg: W } = {}) {
    const q = eintrag(land);
    if (q.kacheln) return KACHELFOTO.adresse(q.url, q.kacheln, kasten, [b, h]);
    if (q.export) return `${q.url}?bbox=${kasten.map(v => v.toFixed(3)).join(',')}&bboxSR=3857&imageSR=3857&size=${b},${h}&format=${png ? 'png32&transparent=true' : 'jpg'}&f=image`; // prettier-ignore
    const I = infrarot && q.infrarot,
      { url = q.url, ebene = q.ebene, crs = 'EPSG:3857', format = 'image/jpeg' } = W || weg(land) || {},
      grad = /4326|84$/.test(crs) && [GRUNDGEO.mercGrad(kasten[0], kasten[1]), GRUNDGEO.mercGrad(kasten[2], kasten[3])],
      B = !grad ? kasten : grad.flatMap(([lon, lat]) => (crs === 'CRS:84' ? [lon, lat] : [lat, lon])),
      p = {
        SERVICE: 'WMS',
        VERSION: '1.3.0',
        REQUEST: 'GetMap',
        LAYERS: I ? I.ebene : ebene,
        STYLES: I ? '' : q.stil || ebene.replace(/[^,]/g, ''),
        CRS: crs,
        BBOX: B.map(v => v.toFixed(grad ? 9 : 3)).join(','),
        WIDTH: b,
        HEIGHT: h,
        FORMAT: png ? 'image/png' : format,
      };
    if (p.FORMAT === 'image/png') p.TRANSPARENT = 'TRUE';
    return (I ? I.url || q.url : url) + '?' + Object.entries(p).map(([k, v]) => k + '=' + encodeURIComponent(v).replace(/%2C/g, ',').replace(/%3A/g, ':').replace(/%2F/g, '/')).join('&'); // prettier-ignore
  }
  // The service answers, but not with a picture. Which way of asking brings one? Tried on a small piece of the place that is looked at, the first of these is the way from then on: as before
  // (it was only tired) · the same as PNG · the way its own description says (auskunft.js) · all that once more at the second address of that state, where it has one
  const gefragt = {};
  async function frage(land, { ort, holen = KACHELFOTO.holen, sag = () => {} }) {
    const q = eintrag(land),
      [x, y] = GRUNDGEO.merc(ort.lon, ort.lat),
      probiere = async W => {
        let wie;
        try {
          const b = await pixel(adresse(land, [x - 40, y - 40, x + 40, y + 40], [64, 64], { weg: W }), 64, 64, { holen, geduld: 12000 }); // prettier-ignore
          wie = leer(b.data) ? 'leer' : 'ein Bild';
        } catch (e) {
          wie = (e && e.message) || e;
        }
        sag(
          `${[W.url && 'zweite Adresse', W.ebene, W.crs, W.format || 'image/jpeg'].filter(Boolean).join(' ')}: ${wie}`
        );
        return wie === 'ein Bild' && W;
      },
      laut = async W => {
        let K = { ebenen: [] },
          wie;
        try {
          const r = await holen((W.url || q.url) + '?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities', { signal: AbortSignal.timeout(20000) }), // prettier-ignore
            t = await r.text();
          if (r.ok) K = AUSKUNFT.lies(t);
          wie = `${r.status} ${r.headers.get('content-type')} ` + (K.ebenen.length ? `Bilder ${K.formate.join(' ')} · Ebenen ${K.ebenen.slice(0, 12).map(e => e.name).join(' ')}` : AUSKUNFT.worte(t)); // prettier-ignore
        } catch (e) {
          wie = (e && e.message) || e;
        }
        sag(`${W.url ? 'zweite Adresse ' : ''}Beschreibung: ${wie}`);
        const besser = K.ebenen.length && AUSKUNFT.weg({ ebene: W.ebene || q.ebene }, K);
        return besser && probiere({ ...W, ...besser });
      };
    if (q.export || q.kacheln) return !!(await probiere({})); // (it knows one way only)
    for (const A of [{}, ...(q.auch ? [q.auch] : [])])
      for (const versuch of [probiere(A), probiere({ ...A, format: 'image/png' }), laut(A)]) {
        const W = await versuch;
        if (!W) continue;
        merke(land, Object.keys(W).length ? W : null);
        return true;
      }
    return false;
  }
  const finde = (land, o) => (gefragt[land] = gefragt[land] || frage(land, o).finally(() => (gefragt[land] = Promise.resolve(false)))); // prettier-ignore
  const text = q => `${q.von}, ${q.lizenz}`;
  // a source of quelle() as a line: „Luftbild Mai 2024 © GDI-Th, CC BY 4.0“
  const name = q => {
    const w = AUFNAHME.wort(q.stand);
    return T('Luftbild {von}', { von: w && !q.von.includes(w) ? w + ' ' + text(q) : text(q) });
  };

  // ---------------- the layers of the map ----------------
  // (who steps in when the service of this state does not answer: the one that has it in its photo)
  const sonst = (land, foto) => {
    const k = Object.keys(L).find(k => L[k].mit === land);
    return k && { sonst: foto(k) };
  };
  // aelter() → true: the older photo is wanted where there are two (karte.js)
  function lagen({ aelter = () => false } = {}) {
    const HALB = Math.PI * 6378137,
      rahmen = (z, x, y) => {
        const g = (2 * HALB) / 2 ** z;
        return [x * g - HALB, HALB - y * g - g, x * g + g - HALB, HALB - y * g];
      },
      inKacheln = (lon, lat) => !aelter() && !!(L[LAND.dienstRund(lon, lat, 0.5)[0]] || {}).kacheln,
      quellen = (ort, da) => {
        const A = LAND.dienstRund(ort.lon, ort.lat, 0.5);
        return (da && da.length ? [...new Set([...A.filter(k => da.includes(k)), ...da])] : A).map(k => ({ text: name(quelle(k, ort)), link: eintrag(k).lizenzLink })); // prettier-ignore
      };
    return [
      {
        id: 'grundkarte',
        rang: 1,
        kachel: 256,
        von: 5,
        bis: 19,
        dicht: true,
        deckt: () => 1,
        wo: (lon, lat) => LAND.staat(lon, lat) !== 'IT', // (it ends at the border, and Italy is far)
        reicht: kasten => LAND.deckt(kasten) === 'ganz' || !!LAND.bei((kasten[0] + kasten[2]) / 2, (kasten[1] + kasten[3]) / 2, 0).length, // prettier-ignore
        adressen: (z, x, y) => [{ url: BASIS.url(z, x, y), quelle: 'BKG' }],
        quellen: () => [{ text: text(BASIS), link: 'https://basemap.de' }],
      },
      {
        id: 'luftbild',
        rang: 0,
        kachel: 512,
        von: 13,
        bis: 18,
        dicht: true,
        deckt: (zoom, modus) => (modus === 'luftbild' && zoom >= AB ? 1 : 0),
        wo: (lon, lat) => !inKacheln(lon, lat),
        adressen(z, x, y) {
          const K = rahmen(z, x, y),
            [lon, lat] = GRUNDGEO.kachelGrad(z, x + 0.5, y + 0.5),
            km = ((K[2] - K[0]) / 1000 / GRUNDGEO.streckung(lat)) * 0.71,
            foto = (land, png) => ({ quelle: land, url: adresse(land, K, [512, 512], { png }) }),
            // (the outlines leave the true border by 220 metres at most)
            A = LAND.dienstRund(lon, lat, 0.3 + km).slice(0, 3);
          // (an island: out at sea its photo is white. As a JPEG a tenth as heavy as one that can leave something out, so what is white is taken out here)
          if (frueher(A[0])) return [{ ...foto(frueher(A[0])), lesbar: true, faerbe: ohneWeiss }];
          // (who has the next one in his photo needs nothing below him)
          const B = A.slice(0, 1 + A.findIndex((land, i) => A.slice(i + 1).every(k => L[land].mit === k))).reverse();
          if (B.length < 2) return B.map(land => Object.assign(foto(land), sonst(land, foto)));
          // where two states meet each leaves the other's part empty, and the one the tile's middle lies in lies on top: as a PNG, which can leave something out and is eight times as
          // large. Nothing has to shine through the lowest one – but where the country ends in this tile, the map below does
          // (between two of the coarse outlines there are cracks: a corner in one of them is not abroad)
          const ganz = [0, 1, 2, 3].every(i => {
              const o = GRUNDGEO.kachelGrad(z, x + (i & 1), y + (i >> 1));
              return LAND.bei(...o, 0).length || LAND.bei(...o, 0.3).length > 1;
            }),
            weiss = ganz && !B.slice(1).every(k => L[B[0]].mit === k);
          return B.map((land, i) => (i || !ganz ? foto(land, true) : Object.assign(foto(land), weiss && { weiss })));
        },
        quellen,
      },
      // the photo that comes in tiles of its own: beyond the finest the map enlarges them. Where it does not answer the older one steps in
      {
        id: 'luftbild-kacheln',
        rang: 0,
        kachel: 256,
        von: 13,
        bis: 18,
        dicht: true,
        deckt: (zoom, modus) => (modus === 'luftbild' && zoom >= AB ? 1 : 0),
        wo: inKacheln,
        adressen(z, x, y) {
          const K = rahmen(z, x, y),
            [lon, lat] = GRUNDGEO.kachelGrad(z, x + 0.5, y + 0.5),
            [land] = LAND.dienstRund(lon, lat, 0.3 + ((K[2] - K[0]) / 1000 / GRUNDGEO.streckung(lat)) * 0.71),
            q = L[land] || {},
            alt = frueher(land);
          if (!q.kacheln) return [];
          return [{ quelle: land, url: `${q.url}/${z}/${y}/${x}`, lesbar: true, faerbe: mitLoch, ...(alt && { sonst: { quelle: alt, url: adresse(alt, K, [256, 256]), lesbar: true, faerbe: ohneWeiss } }) }]; // prettier-ignore
        },
        quellen,
      },
    ];
  }
  const ausfall = land => T('Das Luftbild {in} antwortet gerade nicht. Solange siehst du die Karte.', { in: inLand(land) }); // prettier-ignore
  const langsam = land => T('Das Luftbild {in} lässt auf sich warten. Solange siehst du die Karte.', { in: inLand(land) }); // prettier-ignore
  const quelle = (land, ort) =>
    eintrag(land) && {
      was: 'Luftbild',
      von: (weg(land) || {}).von || eintrag(land).von,
      lizenz: eintrag(land).lizenz,
      stand: AUFNAHME.kennt(land, ort) || eintrag(land).stand || '',
      link: eintrag(land).lizenzLink,
    };
  // the day it was taken here ('' where the state does not say it); from then on every source of this place names it
  const tag = (land, ort, o) => (L[land] ? AUFNAHME.frag(L[land].url, land, ort, o) : Promise.resolve(''));

  // a tile with a hole in it (the sea): the map below has to be drawn, it shows through
  function mitLoch(bild) {
    const g = new OffscreenCanvas(16, 16).getContext('2d', { willReadFrequently: true });
    g.drawImage(bild, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return Object.assign(bild, { luecken: true });
    return bild;
  }
  // a picture that is white where its country ends → the same with nothing there; untouched where there is no such place. Only large white spots that reach the picture's rim: a roof in the sun stays
  function ohneWeiss(bild) {
    const n = 64,
      b = bild.naturalWidth || bild.width,
      h = bild.naturalHeight || bild.height,
      lies = (B, H) => {
        const g = new OffscreenCanvas(B, H).getContext('2d', { willReadFrequently: true });
        g.drawImage(bild, 0, 0, B, H);
        return [g, g.getImageData(0, 0, B, H)];
      },
      weiss = (d, k, s) => d[k] > s && d[k + 1] > s && d[k + 2] > s,
      [, klein] = lies(n, n),
      da = weisseFlecken(i => weiss(klein.data, i * 4, 250), n);
    if (!da) return bild;
    const [g, voll] = lies(b, h);
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < b; x++, k += 4)
        if (da[Math.floor((y / h) * n) * n + Math.floor((x / b) * n)] && weiss(voll.data, k, 244)) voll.data[k + 3] = 0;
    g.putImageData(voll, 0, 0);
    return Object.assign(g.canvas, { luecken: true });
  }
  // (pure: cells of n × n that are white and hang together with the rim, and one cell around them; null: fewer than a dozen)
  function weisseFlecken(weiss, n) {
    const da = new Uint8Array(n * n),
      offen = [];
    const nimm = (x, y) => {
      const i = y * n + x;
      if (x >= 0 && y >= 0 && x < n && y < n && !da[i] && weiss(i)) ((da[i] = 1), offen.push([x, y]));
    };
    for (let i = 0; i < n; i++) (nimm(i, 0), nimm(i, n - 1), nimm(0, i), nimm(n - 1, i));
    let zahl = 0;
    while (offen.length) {
      const [x, y] = offen.pop();
      zahl++;
      (nimm(x - 1, y), nimm(x + 1, y), nimm(x, y - 1), nimm(x, y + 1));
    }
    if (zahl < 12) return null;
    const mit = da.slice();
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (da[y * n + x]) for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (x + u >= 0 && y + v >= 0 && x + u < n && y + v < n) mit[(y + v) * n + x + u] = 1; // prettier-ignore
    return mit;
  }

  // ---------------- a piece of the photo as pixels, for finding trees ----------------
  // (nothing but one colour: this state has no photo here, the neighbour may have one)
  function leer(d) {
    const n = d.length / 4,
      s = Math.max(1, Math.floor(n / 4000));
    let gleich = 0,
      zahl = 0;
    for (let i = 0; i < n; i += s, zahl++) {
      const k = i * 4;
      if (d[k + 3] < 8 || (Math.abs(d[k] - d[0]) < 3 && Math.abs(d[k + 1] - d[1]) < 3 && Math.abs(d[k + 2] - d[2]) < 3))
        gleich++;
    }
    return gleich > zahl * 0.985;
  }
  // a picture of a service, read (the service has to allow it: CORS) → ImageData
  async function pixel(url, b, h, { holen = KACHELFOTO.holen, geduld = 25000 } = {}) {
    const stopp = new AbortController(),
      uhr = setTimeout(() => stopp.abort(), geduld);
    try {
      const r = await holen(url, { signal: stopp.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const roh = await r.blob();
      if (!/^image\//.test(roh.type))
        throw new Error(`kein Bild (${roh.type || '?'}): ${AUSKUNFT.worte(await roh.text())}`);
      const bmp = await createImageBitmap(roh, { colorSpaceConversion: 'none' }),
        g = new OffscreenCanvas(b, h).getContext('2d', { willReadFrequently: true });
      g.drawImage(bmp, 0, 0, b, h);
      bmp.close();
      return g.getImageData(0, 0, b, h);
    } finally {
      clearTimeout(uhr);
    }
  }
  function ausschnitt({ ort, kasten, mProPx = 0.2 }, wie) {
    const [w, s, o, n] = kasten,
      b = Math.round((o - w) / mProPx),
      h = Math.round((n - s) / mProPx);
    if (!(b > 0 && h > 0 && b <= 4000 && h <= 4000)) throw new Error(T('Der Ausschnitt ist zu groß für ein Luftbild.'));
    const sw = GRUNDGEO.merc(...GRUNDGEO.grad(ort, w, n - h * mProPx)),
      no = GRUNDGEO.merc(...GRUNDGEO.grad(ort, w + b * mProPx, n)),
      vorn = land => (land === ort.bundesland ? 0 : 1); // (the parcel has said which state it is, the outlines here are coarse)
    return LAND.dienste(...GRUNDGEO.grad(ort, (w + o) / 2, (s + n) / 2), 1.5)
      .sort((a, c) => vorn(a) - vorn(c))
      .flatMap(land => [land, frueher(land)].filter(Boolean))
      .map(land => ({ land, url: adresse(land, [...sw, ...no], [b, h], wie), b, h, quelle: quelle(land) }));
  }
  // tu(piece of ausschnitt) → something true: the photo came; null: this state has none here; anything else: it did not come – then its service is asked what it has, and it is tried once more
  async function reihum(wo, wie, tu) {
    for (const { land } of ausschnitt(wo, wie))
      for (let i = 0; i < 2 && (!i || (await finde(land, { ...wie, ort: wo.ort }))); i++) {
        const r = await tu(ausschnitt(wo, wie).find(q => q.land === land));
        if (r) return r;
        if (r === null) break;
      }
    return null;
  }
  async function bild({ ort, kasten, mProPx = 0.2, infrarot = false }, wie) {
    const wo = { ort, kasten, mProPx },
      A = ausschnitt(wo);
    if (!A.length) throw new Error(T('Luftbilder gibt es hier nur für Deutschland und Sizilien.'));
    if (infrarot && !eintrag(A[0].land).infrarot) return null;
    let grund = '';
    const da = await reihum(wo, { ...wie, infrarot }, async ({ land, url, b, h, quelle }) => {
      if (infrarot && !eintrag(land).infrarot) return null;
      try {
        const data = await pixel(url, b, h, wie);
        if (leer(data.data)) return ((grund = grund || 'leer'), null);
        return { data, x0: kasten[0], y0: kasten[3], mProPx, land, quelle, stand: eintrag(land).stand };
      } catch (e) {
        grund = grund || (e && e.message) || 'Fehler';
      }
    });
    if (da) return da;
    const f = new Error(T('Das Luftbild {in} lässt sich gerade nicht auswerten.', { in: inLand(A[0].land) }));
    f.grund = grund;
    throw f;
  }
  return {
    LAND: L,
    FRUEHER,
    BASIS,
    AB,
    eintrag,
    jahre,
    alter,
    adresse,
    ausschnitt,
    reihum,
    lagen,
    quelle,
    ausfall,
    langsam,
    finde,
    weg,
    tag,
    name,
    bild,
    pixel,
    leer,
    weisseFlecken,
    text,
  };
})();
