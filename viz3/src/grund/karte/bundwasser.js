// ===================== planer: flood plains and water protection areas of the whole country (BUNDWASSER) =====================
// Most states hand them to the Federal Institute of Hydrology (BfG), which serves all of them as one map. It is asked which areas touch a piece of land (their names, under 1 kB) and, only
// where there are any, for one small picture of each: the outlines themselves would be megabytes, those along the Elbe are eight. Baden-Württemberg has two maps of the same kind of its own,
// Bavaria hands on all but its flood plains, and of those it only shows a picture. docs/planer/karte.md, „Schutzgebiete“
//   await BUNDWASSER.fuer(ort, K, { holen, pixel, geduld }) → { gebiete: [{ art: 'usg' | 'wsg' | 'hqs', name, zone, K: Uint8Array } …], fehlt: ['hqs'] the kinds nobody could tell }
//       K: { b, h, m, x0, y1 }, a grid in the garden's metres. usg: flood plain, wsg: water protection area, hqs: the same round a healing spring
//   BUNDWASSER.quelle('usg', 'BY') → whose map that is, for paket.quellen
import { GRUNDGEO } from '../grund_geo.js';
import { LUFTBILD } from './luftbild.js';
export const BUNDWASSER = (() => {
  const ARTEN = ['usg', 'wsg', 'hqs'],
    GEDULD = 12000, // ms: mostly it answers in half a second, now and then it takes half a minute
    HOECHSTENS = 8; // areas: more never meet on one property

  // ---------------- what it calls them ----------------
  const CP1252 = new Map([...new TextDecoder('windows-1252').decode(Uint8Array.from({ length: 32 }, (_, i) => 128 + i))].map((c, i) => [c, 128 + i])); // prettier-ignore
  // „StegemÃ¼hle“: some names have been written as UTF-8 twice
  function heil(s) {
    if (!/[ÂÃ]./.test(s)) return s;
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, c => CP1252.get(c) || c.charCodeAt(0))); // prettier-ignore
    } catch {
      return s;
    }
  }
  function name(roh) {
    const s = heil(String(roh ?? '').trim())
      .replace(/^(null$|(alt-)?(t?wsg|hqsg?)\b[\s:]*)/i, '')
      .replace(/\s*\(gemfrei\)|_B\.\s?\d+\S*$|\s*-?\s*Nr\.\s?\d+$/gi, '')
      .replace(/\bWW\b/g, 'Wasserwerk')
      .replace(/\bTB\b/g, 'Tiefbrunnen')
      .replace(/\bBr\./g, 'Brunnen')
      .trim();
    return /\p{Ll}/u.test(s) ? s : s.toLowerCase().replace(/(?<!\p{L})\p{L}/gu, c => c.toUpperCase());
  }
  // Saxony and Mecklenburg-Western Pomerania write the zone into the number: …_II-01, …_3b
  function zone(nr) {
    const sn = /_(I{1,3})_?([AB])?-\d+(?:_\d+)?$/.exec(nr),
      mv = /^DEPD_DEMV_WSG_.*_([123])([ab])?o?$/.exec(nr),
      [, z, teil] = sn || mv || [];
    return z ? [mv ? 'I'.repeat(z) : z, teil && teil.toLowerCase()].filter(Boolean).join(' ') : '';
  }
  // Baden-Württemberg in words, two kinds in one where the rules are the same: „Zone I und II bzw. IIA“ → II, „Zone IIIB“ → III b
  function zoneBW(s) {
    const L = [...String(s ?? '').matchAll(/\b(I{1,3})([AB])?\b/g)],
      [, z, teil] = L.at(-1) || [];
    return z ? [z, L.length < 2 && teil && teil.toLowerCase()].filter(Boolean).join(' ') : '';
  }

  // ---------------- who serves what ----------------
  // lies: what one of its areas is called, null: it is not in force (no longer, or not yet)
  const BFG = {
      url: 'https://geoportal.bafg.de/arcgis1/rest/services/INSPIRE/AM/MapServer/',
      schicht: { 1: 'wsg', 2: 'hqs', 15: 'usg' },
      kennt: ARTEN,
      lies: (a, art) => /abgelaufen|aufgehoben|im Entwurf/i.test(a.Name) ? null : { name: name(a.Name), zone: art === 'wsg' ? zone(a.thematicIdentifier) : '' }, // prettier-ignore
    },
    UIS = nr => `https://rips-gdi.lubw.baden-wuerttemberg.de/arcgis/rest/services/wms/${nr}/MapServer/`,
    KARTEN = {
      BW: [
        // (what the flood of a hundred years reaches is a flood plain there without any ordinance: § 65 of its water law)
        { url: UIS('UIS_0100000003900001'), schicht: { 0: 'usg', 1: 'usg' }, kennt: ['usg'], lies: () => ({ name: '', zone: '' }) }, // prettier-ignore
        {
          url: UIS('UIS_0100007500200036_AGGR'),
          schicht: { 0: 'wsg' },
          kennt: ['wsg'],
          lies: a => /verfahren|abgegrenzt|aufgehoben/i.test(a.STATUS) ? null : { name: name(String(a.WSG ?? '').replace(/^WSG-(\d+-)+/, '')), zone: zoneBW(a.ZONE) }, // prettier-ignore
        },
      ],
      BY: [
        { ...BFG, kennt: ['wsg', 'hqs'] },
        { url: 'https://www.lfu.bayern.de/gdi/wms/wasser/ueberschwemmungsgebiete?', bild: 'festsetzung,sicherung', kennt: ['usg'] }, // prettier-ignore
      ],
    },
    karten = land => KARTEN[land] || [BFG];
  const QUELLE = {
      was: 'Überschwemmungs- und Wasserschutzgebiete',
      von: 'WasserBLIcK/BfG und zuständige Behörden der Länder',
      lizenz: 'CC BY 4.0',
      link: 'https://geoportal.bafg.de',
    },
    LUBW = {
      was: QUELLE.was,
      von: 'Grundlage: Daten aus dem Umweltinformationssystem (UIS) der LUBW Landesanstalt für Umwelt Baden-Württemberg',
      lizenz: 'Nutzungsvereinbarung der LUBW',
      link: 'https://www.lubw.baden-wuerttemberg.de/umweltinformationssystem/nutzungsvereinbarung',
    },
    LFU = {
      was: 'Überschwemmungsgebiete',
      von: 'Bayerisches Landesamt für Umwelt, www.lfu.bayern.de (Daten bearbeitet)',
      lizenz: 'CC BY-SA 4.0',
      link: 'https://www.lfu.bayern.de/wasser/hw_ue_gebiete/index.htm',
    },
    REST = { ...QUELLE, was: 'Wasserschutzgebiete' },
    QUELLEN = { BW: { usg: LUBW, wsg: LUBW }, BY: { usg: LFU, wsg: REST, hqs: REST } },
    quelle = (art, land) => (QUELLEN[land] || {})[art] || QUELLE;

  // ---------------- a map of ArcGIS: which areas, then a picture of each ----------------
  // both maps have north at the top, so a cell of the grid is a pixel of the picture
  function feld(ort, { b, h, m, x0, y1 }) {
    const [w, n] = GRUNDGEO.merc(...GRUNDGEO.grad(ort, x0, y1)),
      [o, s] = GRUNDGEO.merc(...GRUNDGEO.grad(ort, x0 + b * m, y1 - h * m));
    return [w, s, o, n].map(v => v.toFixed(2)).join();
  }
  const frage = (url, art, p) => url + art + '?' + new URLSearchParams(p),
    welche = ({ url, schicht }, kasten) =>
      frage(url, 'identify', { geometry: kasten, geometryType: 'esriGeometryEnvelope', sr: 3857, layers: 'all:' + Object.keys(schicht), tolerance: 0, mapExtent: kasten, imageDisplay: '100,100,96', returnGeometry: false, f: 'json' }); // prettier-ignore
  const FARBE = { renderer: { type: 'simple', symbol: { type: 'esriSFS', style: 'esriSFSSolid', color: [255, 0, 0, 255], outline: { type: 'esriSLS', style: 'esriSLSNull', color: [0, 0, 0, 0], width: 0 } } } }; // prettier-ignore
  const bild = ({ url }, kasten, { b, h }, stuecke) =>
    frage(url, 'export', {
      bbox: kasten,
      bboxSR: 3857,
      imageSR: 3857,
      size: `${b},${h}`,
      dpi: 96,
      format: 'png32',
      transparent: true,
      dynamicLayers: JSON.stringify([...stuecke].map(([id, nr]) => ({ id, source: { type: 'mapLayer', mapLayerId: id }, definitionExpression: `OBJECTID IN (${nr})`, drawingInfo: FARBE }))), // prettier-ignore
      f: 'image',
    });
  const bemalt = ({ data }) => Uint8Array.from({ length: data.length / 4 }, (_, i) => +(data[i * 4 + 3] > 127));
  async function gefragt(karte, kasten, K, { holen, pixel, geduld }) {
    const r = await holen(welche(karte, kasten), { signal: AbortSignal.timeout(geduld) }),
      M = new Map(); // its pieces belong together: one name, one zone
    for (const { layerId: id, attributes: a } of (await r.json()).results) {
      const nr = +a.OBJECTID,
        art = Object.hasOwn(karte.schicht, id) && karte.schicht[id],
        wie = art && Number.isInteger(nr) && karte.lies(a, art);
      if (!wie) continue;
      const k = [art, wie.name, wie.zone].join('|');
      if (!M.has(k)) M.set(k, { art, ...wie, stuecke: new Map() });
      const S = M.get(k).stuecke;
      S.set(id, [...(S.get(id) || []), nr]);
    }
    return Promise.all(
      [...M.values()].slice(0, HOECHSTENS).map(async ({ stuecke, ...g }) => ({ ...g, K: bemalt(await pixel(bild(karte, kasten, K, stuecke), K.b, K.h, { holen, geduld })) })) // prettier-ignore
    );
  }

  // ---------------- a map that only shows them ----------------
  // Bavaria hatches its flood plains, a line every eight pixels or so, whatever the scale. Asked for twice as fine as the grid, the gaps are two metres wide: what is painted grows by
  // LUECKE on every side and shrinks back by as much, that closes them and leaves the edge where it was
  const FEIN = 2,
    LUECKE = 8; // pixels
  function schliesse(F, b, h) {
    for (const soll of [1, 0])
      for (const [linien, n, quer, laengs] of [
        [h, b, b, 1],
        [b, h, 1, b],
      ]) {
        const Z = new Uint8Array(n);
        for (let l = 0; l < linien; l++) {
          for (let i = 0; i < n; i++) Z[i] = F[l * quer + i * laengs];
          for (const [von, schritt] of [
            [0, 1],
            [n - 1, -1],
          ])
            for (let k = 0, i = von, weit = LUECKE + 1; k < n; k++, i += schritt) {
              weit = Z[i] === soll ? 0 : weit + 1;
              if (weit <= LUECKE) F[l * quer + i * laengs] = soll;
            }
        }
      }
    return F;
  }
  async function gesehen({ url, bild: ebenen, kennt }, kasten, K, { holen, pixel, geduld }) {
    const b = K.b * FEIN,
      h = K.h * FEIN,
      p = { SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetMap', LAYERS: ebenen, STYLES: '', CRS: 'EPSG:3857', BBOX: kasten, WIDTH: b, HEIGHT: h, FORMAT: 'image/png', TRANSPARENT: 'TRUE' }, // prettier-ignore
      F = schliesse(bemalt(await pixel(url + new URLSearchParams(p), b, h, { holen, geduld })), b, h),
      Z = Uint8Array.from({ length: K.b * K.h }, (_, q) => F[((q / K.b) | 0) * FEIN * b + (q % K.b) * FEIN]);
    return Z.includes(1) ? [{ art: kennt[0], name: '', zone: '', K: Z }] : [];
  }

  async function fuer(ort, K, { holen = (...a) => fetch(...a), pixel = LUFTBILD.pixel, geduld = GEDULD } = {}) {
    const da = new Set(),
      A = karten(ort.bundesland).map(async karte => {
        try {
          const G = await (karte.bild ? gesehen : gefragt)(karte, feld(ort, K), K, { holen, pixel, geduld });
          for (const a of karte.kennt) da.add(a);
          return G;
        } catch {
          return []; // (half an answer would be a wrong one)
        }
      }),
      gebiete = (await Promise.all(A)).flat();
    return { gebiete, fehlt: ARTEN.filter(a => !da.has(a)) };
  }
  return { fuer, quelle };
})();
