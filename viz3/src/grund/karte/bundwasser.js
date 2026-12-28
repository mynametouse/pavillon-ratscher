// ===================== planer: flood plains and water protection areas of the whole country (BUNDWASSER) =====================
// The states hand them to the Federal Institute of Hydrology (BfG), which serves all of them as one map. It is asked which areas touch a piece of land (their names, under 1 kB) and, only
// where there are any, for one small picture of each: the outlines themselves would be megabytes, those along the Elbe are eight. docs/planer/karte.md, „Schutzgebiete“
//   await BUNDWASSER.fuer(ort, K, { holen, pixel, geduld }) → [{ art: 'usg' | 'wsg' | 'hqs', name, zone, K: Uint8Array } …] | null: no answer
//       K: { b, h, m, x0, y1 }, a grid in the garden's metres. usg: flood plain, wsg: water protection area, hqs: the same round a healing spring
//   BUNDWASSER.fehlt('BY') → ['usg'] the kinds that this state does not hand on          BUNDWASSER.QUELLE for paket.quellen
import { GRUNDGEO } from '../grund_geo.js';
import { LUFTBILD } from './luftbild.js';
export const BUNDWASSER = (() => {
  const DIENST = 'https://geoportal.bafg.de/arcgis1/rest/services/INSPIRE/AM/MapServer/',
    SCHICHT = { 1: 'wsg', 2: 'hqs', 15: 'usg' },
    GEDULD = 12000, // ms: mostly it answers in half a second, now and then it takes half a minute
    HOECHSTENS = 8, // areas: more never meet on one property
    OHNE = { usg: ['BW', 'BY'], wsg: ['BW'], hqs: ['BW'] }, // (looked up on the map of the whole country, 28 December 2026)
    QUELLE = {
      was: 'Überschwemmungs- und Wasserschutzgebiete',
      von: 'WasserBLIcK/BfG und zuständige Behörden der Länder',
      lizenz: 'CC BY 4.0',
      link: 'https://geoportal.bafg.de',
    };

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

  // ---------------- the two questions ----------------
  // both maps have north at the top, so a cell of the grid is a pixel of the picture
  function feld(ort, { b, h, m, x0, y1 }) {
    const [w, n] = GRUNDGEO.merc(...GRUNDGEO.grad(ort, x0, y1)),
      [o, s] = GRUNDGEO.merc(...GRUNDGEO.grad(ort, x0 + b * m, y1 - h * m));
    return [w, s, o, n].map(v => v.toFixed(2)).join();
  }
  const frage = (art, p) => DIENST + art + '?' + new URLSearchParams(p);
  const welche = kasten =>
    frage('identify', { geometry: kasten, geometryType: 'esriGeometryEnvelope', sr: 3857, layers: 'all:' + Object.keys(SCHICHT), tolerance: 0, mapExtent: kasten, imageDisplay: '100,100,96', returnGeometry: false, f: 'json' }); // prettier-ignore
  const FARBE = { renderer: { type: 'simple', symbol: { type: 'esriSFS', style: 'esriSFSSolid', color: [255, 0, 0, 255], outline: { type: 'esriSLS', style: 'esriSLSNull', color: [0, 0, 0, 0], width: 0 } } } }; // prettier-ignore
  const bild = (kasten, { b, h }, id, nr) =>
    frage('export', {
      bbox: kasten,
      bboxSR: 3857,
      imageSR: 3857,
      size: `${b},${h}`,
      dpi: 96,
      format: 'png32',
      transparent: true,
      dynamicLayers: JSON.stringify([{ id, source: { type: 'mapLayer', mapLayerId: id }, definitionExpression: `OBJECTID IN (${nr})`, drawingInfo: FARBE }]), // prettier-ignore
      f: 'image',
    });

  async function fuer(ort, K, { holen = (...a) => fetch(...a), pixel = LUFTBILD.pixel, geduld = GEDULD } = {}) {
    try {
      const kasten = feld(ort, K),
        r = await holen(welche(kasten), { signal: AbortSignal.timeout(geduld) }),
        M = new Map(); // its pieces belong together: one name, one zone
      for (const { layerId: id, attributes: a } of (await r.json()).results) {
        const nr = +a.OBJECTID;
        if (!Object.hasOwn(SCHICHT, id) || !Number.isInteger(nr)) continue;
        if (/abgelaufen|aufgehoben|im Entwurf/i.test(a.Name)) continue; // (an ordinance that has run out, or is none yet)
        const g = { art: SCHICHT[id], name: name(a.Name), zone: id === 1 ? zone(a.thematicIdentifier) : '' },
          k = Object.values(g).join('|');
        if (!M.has(k)) M.set(k, { ...g, id, nr: [] });
        M.get(k).nr.push(nr);
      }
      return await Promise.all(
        [...M.values()].slice(0, HOECHSTENS).map(async ({ id, nr, ...g }) => {
          const { data } = await pixel(bild(kasten, K, id, nr), K.b, K.h, { holen, geduld });
          return { ...g, K: Uint8Array.from({ length: K.b * K.h }, (_, i) => +(data[i * 4 + 3] > 127)) };
        })
      );
    } catch {
      return null; // (half an answer would be a wrong one)
    }
  }
  return { fuer, fehlt: land => Object.keys(OHNE).filter(a => OHNE[a].includes(land)), QUELLE };
})();
