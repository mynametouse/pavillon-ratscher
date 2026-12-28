// ===================== planer: the landscape protection areas of the whole country (BUNDNATUR) =====================
// Five states hand theirs on with the vector map of Germany (schutz.js), those of all sixteen lie with the Federal Agency for Nature Conservation (BfN). It is asked for the outlines that
// touch the property (WFS: mostly some dozen kB, the largest areas a megabyte or two) and beside that for what its map shows in the middle of it (WMS, under 1 kB): should the outlines
// not come in time, that at least is known. It refuses computers in data centres and answers browsers at home (28 December 2026). docs/planer/karte.md, „Schutzgebiete“
//   await BUNDNATUR.fuer({ ort, grenze }, K, { holen, geduld }) → [{ art: 'lsg', name, zone: '', K: Uint8Array } …] | null: no answer      K: ANTEIL.gitter
//   BUNDNATUR.QUELLE for paket.quellen
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { ANTEIL } from './anteil.js';
export const BUNDNATUR = (() => {
  const EBENE = 'Landschaftsschutzgebiete',
    CRS = 'urn:ogc:def:crs:EPSG::25832',
    GEDULD = 12000, // ms
    HOECHSTENS = 20, // areas: more never meet on one property
    QUELLE = {
      was: 'Landschaftsschutzgebiete',
      von: 'Bundesamt für Naturschutz (BfN) (Daten bearbeitet)', // (§ 3 of that ordinance: whoever changes the data says so)
      lizenz: 'GeoNutzV',
      link: 'https://www.gesetze-im-internet.de/geonutzv/',
    };

  // ---------------- the two questions ----------------
  const frage = (dienst, p) => `https://geodienste.bfn.de/ogc/${dienst}/schutzgebiet?` + new URLSearchParams(p);
  function umrisse(ort, grenze) {
    const [w, o, s, n] = GBFORM.kasten(grenze.map(p => GRUNDGEO.utm(...GRUNDGEO.grad(ort, ...p), 32)));
    return frage('wfs', {
      SERVICE: 'WFS',
      VERSION: '2.0.0',
      REQUEST: 'GetFeature',
      TYPENAMES: 'schutzgebiet:' + EBENE,
      SRSNAME: CRS,
      BBOX: [...[w, s, o, n].map(v => v.toFixed(1)), CRS].join(),
      COUNT: HOECHSTENS,
      OUTPUTFORMAT: 'GEOJSON',
    });
  }
  function hier(ort, [x, y]) {
    const [e, n] = GRUNDGEO.merc(...GRUNDGEO.grad(ort, x, y)),
      r = 50 / Math.cos((ort.lat * Math.PI) / 180); // (its map, a pixel a metre)
    return frage('wms', {
      SERVICE: 'WMS',
      VERSION: '1.3.0',
      REQUEST: 'GetFeatureInfo',
      LAYERS: EBENE,
      QUERY_LAYERS: EBENE,
      STYLES: '',
      CRS: 'EPSG:3857',
      BBOX: [e - r, n - r, e + r, n + r].map(v => v.toFixed(2)).join(),
      WIDTH: 101,
      HEIGHT: 101,
      I: 50,
      J: 50,
      INFO_FORMAT: 'application/geo+json',
      FEATURE_COUNT: HOECHSTENS,
      FORMAT: 'image/png',
    });
  }
  // a point well inside: the deepest of an even pattern. In a narrow strip none of those may lie, but the middle of some corner always does
  function innen(P) {
    const [w, o, s, n] = GBFORM.kasten(P),
      N = 24,
      muster = Array.from({ length: N * N }, (_, i) => [w + ((o - w) * ((i % N) + 0.5)) / N, s + ((n - s) * (((i / N) | 0) + 0.5)) / N]), // prettier-ignore
      ecken = P.map((p, i) => [0, 1].map(k => (P.at(i - 1)[k] + p[k] + P[(i + 1) % P.length][k]) / 3));
    let tief = -Infinity,
      punkt;
    for (const q of [...muster, ...ecken]) {
      const t = GBFORM.abstand(P, ...q);
      if (t > tief) [tief, punkt] = [t, q];
    }
    return punkt;
  }

  // ---------------- the answers ----------------
  // The corners come as they were asked for, east and north in UTM 32; this server can also send degrees, or north first. Round a property the UTM grid is an even one, only turned a little
  function meter(ort) {
    const utm = (x, y) => GRUNDGEO.utm(...GRUNDGEO.grad(ort, x, y), 32),
      [e0, n0] = utm(0, 0),
      [a, c] = utm(100, 0).map((v, i) => (v - [e0, n0][i]) / 100),
      [b, d] = utm(0, 100).map((v, i) => (v - [e0, n0][i]) / 100),
      det = a * d - b * c;
    return ([p, q]) => {
      if (Math.abs(p) <= 180 && Math.abs(q) <= 180) return GRUNDGEO.meter(ort, ...(p > q ? [q, p] : [p, q])); // (in Germany the latitude is the larger one)
      const [e, n] = p > q ? [q - e0, p - n0] : [p - e0, q - n0];
      return [(d * e - b * n) / det, (a * n - c * e) / det];
    };
  }
  function name({ properties: p }) {
    const K = Object.keys(p || {}),
      k = K.find(s => /^name$/i.test(s)) || K.find(s => /name/i.test(s));
    return String(p?.[k] ?? '');
  }

  async function fuer({ ort, grenze }, K, { holen = (...a) => fetch(...a), geduld = GEDULD } = {}) {
    const lies = url => holen(url, { signal: AbortSignal.timeout(geduld) }).then(r => r.json()).then(j => j.features); // prettier-ignore
    const [umriss, mitte] = await Promise.all(
      [umrisse(ort, grenze), hier(ort, innen(grenze))].map(url => lies(url).catch(() => null))
    );
    const M = new Map(), // the pieces of one area belong together
      feld = n => M.get(n) || M.set(n, new Uint8Array(K.b * K.h)).get(n);
    let da = !!umriss;
    try {
      const m = meter(ort);
      for (const f of umriss || []) {
        const { type, coordinates: C } = f.geometry,
          F = feld(name(f));
        for (const ringe of type === 'Polygon' ? [C] : C) ANTEIL.fuelle(F, K, ringe.map(R => R.map(m))); // prettier-ignore
      }
    } catch (e) {
      da = false;
    }
    if (!da && !(mitte || []).length) return null;
    // (an outline that did not come, or none that makes sense: the map says that it lies there)
    for (const f of mitte || []) if (!feld(name(f)).includes(1)) feld(name(f)).fill(1);
    return [...M].map(([n, F]) => ({ art: 'lsg', name: n, zone: '', K: F }));
  }
  return { fuer, QUELLE };
})();
