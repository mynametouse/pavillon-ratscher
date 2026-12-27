// ===================== planer: everything the open services know about a property, in one go (DATEN, pure) =====================
// Asks for houses (haeuser.js), the ground (gelaende.js), the official map (basemap.js) and OpenStreetMap (osm.js) at the same time, puts the finds together (misch.js)
// and gives them back in the form of the packet (grund_schema.js). Any source may fail: the others stay, a sentence in hinweise says what is missing. docs/planer/daten.md
//   await DATEN.hole({ ort: { lat, lon }, grenze }, { radius = 120, meldung(text, share 0 … 1), abbruch: AbortSignal, holen = fetch, entziffere, stand: '2026-12-27' })
//     → { gelaende | null, hoehe | null (m above the sea at the origin, for ort.hoehe), bestand, umgebung, quellen, hinweise: [German],
//         adressen: [{ x, y, strasse, hausnummer, ort }], messung: { ms, anfragen, bytes, teile: { haeuser: ms … }, unbekannt } }
//     throws only when given up: NETZ.Fehler with art 'abbruch'
//   DATEN.paket({ id, name, ort, grenze }, result) → the packet, as GRUND.lies wants it         DATEN.groesse(packet) → bytes as text
// radius counts from the origin; a larger property gets more: 40 m beyond its furthest corner.
import { GRUND } from '../grund_schema.js';
import { BASEMAP } from './basemap.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { MISCH } from './misch.js';
import { NETZ } from './netz.js';
import { OSM } from './osm.js';
export const DATEN = (() => {
  const VOLL = 380000, // a packet stays below this (bytes)
    // how much of the bar each source has
    ANTEIL = { haeuser: 0.35, gelaende: 0.25, karte: 0.2, osm: 0.2 },
    FEHLT = {
      haeuser: 'Die Häuser ließen sich nicht lesen.',
      gelaende: 'Das Gelände ließ sich nicht lesen. Der Garten ist vorerst eben.',
      karte: 'Die amtliche Karte ließ sich nicht lesen.',
      osm: 'OpenStreetMap ließ sich nicht lesen.',
    };
  const { inhalt, r2 } = GRUND,
    groesse = p => JSON.stringify(p).length;

  // a building the map knows only as an outline with a height: the usual roof for its size
  function ausUmriss(u) {
    const a = Math.abs(inhalt(u.grundriss)),
      h = u.hoehe > 1.5 ? u.hoehe : a < 60 ? 2.8 : 7,
      klein = a < 60 && h < 4.5,
      dach = klein || a > 600 ? 'flach' : 'unbekannt';
    return {
      typ: 'haus',
      grundriss: u.grundriss,
      ...(u.loecher ? { loecher: u.loecher } : {}),
      traufe: r2(dach === 'flach' ? h : Math.max(2.2, h * 0.62)),
      first: r2(h),
      dach,
      funktion: HAEUSER.funktion(u.funktion) || (a < 14 ? 'schuppen' : klein ? 'garage' : 'haus'),
      dachGeschaetzt: true,
      ...(u.hoehe > 1.5 ? {} : { hoeheGeschaetzt: true }),
      quelle: 'basemap',
      sicher: 0.6,
    };
  }

  async function hole({ ort, grenze }, o = {}) {
    const { radius = 120, meldung = () => {}, abbruch, holen, entziffere, stand } = o,
      t0 = performance.now(),
      weit = Math.max(...grenze.map(p => Math.hypot(p[0], p[1]))),
      R = Math.round(Math.max(radius, weit + 40)),
      netz = o.netz || NETZ.mach({ holen, abbruch, entziffere }),
      stufe = { haeuser: 0, gelaende: 0, karte: 0, osm: 0 },
      teile = {},
      hinweise = [];
    const sag = teil => (text, a) => {
      stufe[teil] = Math.max(stufe[teil], a || 0);
      meldung(text, Object.keys(stufe).reduce((s, k) => s + ANTEIL[k] * stufe[k], 0) * 0.95);
    };
    // each on its own: what goes wrong here stays here
    async function teil(name, frage) {
      const t = performance.now();
      try {
        const r = await frage({ netz, radius: R, meldung: sag(name), stand });
        hinweise.push(...(r.hinweise || []));
        return r;
      } catch (e) {
        if (e.art === 'abbruch') throw e;
        console.warn('DATEN', name, e);
        hinweise.push(FEHLT[name]);
        return {};
      } finally {
        teile[name] = Math.round(performance.now() - t);
        stufe[name] = 1;
        sag(name)('', 1);
      }
    }
    const [H, G, K, O] = await Promise.all([
      teil('haeuser', p => HAEUSER.hole({ ort, grenze }, p)),
      teil('gelaende', p => GELAENDE.hole({ ort, grenze }, p)),
      teil('karte', p => BASEMAP.hole({ ort }, p)),
      teil('osm', p => OSM.hole({ ort }, p)),
    ]);
    // (the map's outlines are full of detail but have no roof: they only fill the gaps)
    const { bestand, umgebung } = MISCH.zusammen(
      { grenze, radius: R },
      {
        haeuser: [...(H.haeuser || []), ...(K.umrisse || []).map(ausUmriss), ...(O.haeuser || [])],
        listen: [K.dinge || [], O.dinge || []],
      }
    );
    // what stands around needs its true faces only where its kind of roof does not tell them
    umgebung.haeuser = umgebung.haeuser.map(({ kennung, neigung, ...h }) => {
      if (h.flaechen && HAEUSER.einfach(h)) delete h.flaechen;
      return h;
    });
    const quellen = [H, G, K, O]
      .map(r => r.quelle)
      .filter(q => q && (q !== K.quelle || (K.dinge || []).length || (K.umrisse || []).length));
    meldung('Fertig', 1);
    return schlank({
      gelaende: G.gelaende || null,
      hoehe: G.hoehe ?? null,
      bestand,
      umgebung,
      quellen,
      hinweise: [...new Set(hinweise)],
      adressen: K.adressen || [],
      messung: {
        ms: Math.round(performance.now() - t0),
        ...netz.zahl,
        teile,
        unbekannt: { ...(K.unbekannt || {}), ...(O.unbekannt || {}) },
      },
    });
  }
  // too much for one packet: first the roofs far away get simple, then the trees at the rim go
  function schlank(r) {
    const U = r.umgebung,
      zuviel = () => groesse([r.gelaende, r.bestand, U]) > VOLL,
      fern = h => Math.hypot(h.grundriss[0][0], h.grundriss[0][1]);
    for (const d of [100, 70, 45]) {
      if (!zuviel()) return r;
      for (const h of U.haeuser) if (fern(h) > d) delete h.flaechen;
    }
    while (zuviel() && U.baeume.length > 60) U.baeume.length = Math.floor(U.baeume.length * 0.7);
    return r;
  }

  function paket({ id, name, ort, grenze }, r) {
    return {
      ...GRUND.leer({ id, name, ort: { ...ort, ...(r.hoehe === null ? {} : { hoehe: r.hoehe }) }, grenze }),
      ...(r.gelaende ? { gelaende: r.gelaende } : {}),
      bestand: r.bestand,
      umgebung: r.umgebung,
      quellen: r.quellen,
    };
  }
  return { hole, paket, groesse };
})();
