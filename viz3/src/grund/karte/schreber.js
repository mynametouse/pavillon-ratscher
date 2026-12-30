// ===================== planer, map: one garden of a colony of allotments (SCHREBER) =====================
// Falko, 30.12.2026, 18:09: „Und funktioniert er auch für kleinere Schrebergärten die auf der Karte irgendwo gewählt werden in de? … du solltest ja Schrebergärten gut erkennen können an der Form
// und Kontur. Die Gärten sollten dann eigene ‚grundstücke‘ oder besser gesagt Gärten sein.“ – The register has a colony as one parcel, its gardens stand in no official map. Whoever clicks into it means
// his own: two ways lead to its border. OpenStreetMap has one garden in thirty (Berlin and Hannover more, most towns none); for the others the photo from the air is read (schreber_bild.js).
//   await SCHREBER.anlage(lon, lat, { holen }) → { name, stand, osm } | null        does the place lie in a colony? The federal map says it; what that one does not know as one somebody may have drawn
//       into OpenStreetMap (osm: true): gardens on land of their own, colonies on ground that is something else for the office (Munich, Jena). null also when nobody answers
//   await SCHREBER.suche({ lon, lat, land }, { holen, bild }) → { vorschlaege: [{ ring: [[lon, lat] …], wie: 'osm' | 'foto', nummer, quelle } …], stumm }        the best first; stumm: no photo came
//   SCHREBER.ausOsm(answer, lon, lat) → [{ ring, nummer }]  the drawn plots that hold the place, the smallest first (pure)
import { GBFORM } from '../../gbau/gb_form.js';
import { OSM } from '../daten/osm.js';
import { GRUNDGEO } from '../grund_geo.js';
import { KLEINKARTE } from './kleingartenkarte.js';
import { LUFTBILD } from './luftbild.js';
import { SCHREBERBILD } from './schreber_bild.js';
export const SCHREBER = (() => {
  const { WEITE, MPX } = SCHREBERBILD, // half the piece of the photo that is looked at, and metres a pixel
    heute = () => new Date().toISOString().slice(0, 10),
    QUELLE = {
      was: 'Grenze, Schrebergarten',
      von: '© OpenStreetMap-Mitwirkende',
      lizenz: 'ODbL 1.0',
      link: 'https://www.openstreetmap.org/copyright',
    };
  const frag = (satz, holen) => Promise.any(OSM.SERVER.map(async s => { const a = await holen(s, { method: 'POST', body: new URLSearchParams({ data: satz }), signal: AbortSignal.timeout(9000) }); if (!a.ok) throw new Error('HTTP ' + a.status); return a.json(); })); // prettier-ignore
  async function anlage(lon, lat, { holen } = {}) {
    const q = await KLEINKARTE.bei(lon, lat, { holen });
    if (q) return q;
    try {
      const r = await frag(`[out:json][timeout:8];is_in(${lat.toFixed(6)},${lon.toFixed(6)})->.a;area.a["landuse"="allotments"];out tags;`, holen || ((...a) => fetch(...a))), // prettier-ignore
        e = ((r && r.elements) || [])[0];
      return e ? { name: String((e.tags && e.tags.name) || '').slice(0, 80), stand: heute(), osm: true } : null;
    } catch (e) {
      return null;
    }
  }
  function ausOsm(antwort, lon, lat) {
    const o = { lon, lat },
      L = [];
    for (const e of (antwort && antwort.elements) || []) {
      if (!e.geometry || e.geometry.length < 4) continue;
      const ring = e.geometry.map(p => [p.lon, p.lat]),
        P = ring.map(p => GRUNDGEO.meter(o, p[0], p[1]));
      if (Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 0.05) (ring.pop(), P.pop());
      const m2 = GBFORM.inhalt(P);
      if (P.length < 3 || m2 < 40 || m2 > 2500 || !GBFORM.drin(P, 0, 0)) continue;
      // (a number, never a name: that may be a person's)
      const nr = String((e.tags && (e.tags.ref || e.tags.lot || e.tags['addr:housenumber'])) || '');
      L.push({ ring, m2, nummer: /^[\w ./-]{1,8}$/.test(nr) && /\d/.test(nr) ? nr : '' });
    }
    return L.sort((a, b) => a.m2 - b.m2).map(({ ring, nummer }) => ({ ring, nummer }));
  }
  async function osm(lon, lat, holen) {
    const frage = `[out:json][timeout:8];way["allotments"="plot"](around:40,${lat.toFixed(6)},${lon.toFixed(6)});out tags geom;`,
      r = await frag(frage, holen);
    return ausOsm(r, lon, lat).map(q => ({ ...q, wie: 'osm', quelle: { ...QUELLE, stand: heute() } }));
  }
  async function foto(lon, lat, bild) {
    const ort = { lon, lat },
      F = await bild({ ort, kasten: [-WEITE, -WEITE, WEITE, WEITE], mProPx: MPX }); // prettier-ignore
    if (!F) return null;
    const { data, width, height } = F.data,
      m = F.mProPx,
      L = await SCHREBERBILD.finde(data, width, height, m, [-F.x0 / m, F.y0 / m]);
    return L.map(k => ({ ring: k.P.map(([x, y]) => GRUNDGEO.grad(ort, F.x0 + x * m, F.y0 - y * m)), wie: 'foto', nummer: '', quelle: { ...F.quelle, was: 'Grenze, abgelesen vom Luftbild' } })); // prettier-ignore
  }
  async function suche({ lon, lat }, { holen = (...a) => fetch(...a), bild = LUFTBILD.bild } = {}) {
    const o = osm(lon, lat, holen).catch(() => []),
      f = await foto(lon, lat, bild).catch(() => null),
      // (whoever has drawn the garden knows best. Its servers are often busy: a moment more than the photo they get)
      g = await Promise.race([o, new Promise(ok => setTimeout(ok, f && f.length ? 1500 : 7000, []))]);
    return { vorschlaege: [...g.slice(0, 1), ...(f || [])].slice(0, 5), stumm: !f && !g.length };
  }
  return { anlage, suche, ausOsm };
})();
