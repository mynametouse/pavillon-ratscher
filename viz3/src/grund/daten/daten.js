// ===================== planer: everything the open services know about a property, in one go (DATEN, pure) =====================
// Asks for houses (haeuser.js), the ground (gelaende.js), the official map (basemap.js) and OpenStreetMap (osm.js) at the same time, puts the finds together (misch.js)
// and gives them back in the form of the packet (grund_schema.js). Any source may fail: the others stay, a sentence in hinweise says what is missing. docs/planer/daten.md
//   await DATEN.hole({ ort: { lat, lon }, grenze }, { radius = 120, meldung(text, share 0 … 1), zwischen(result), abbruch: AbortSignal, holen = fetch, entziffere, stand: '2026-12-27' })
//     → { gelaende | null, hoehe | null (m above the sea at the origin, for ort.hoehe), bestand, umgebung, quellen, hinweise: [German],
//         adressen: [{ x, y, strasse, hausnummer, ort }], offen: [], messung: { ms, anfragen, bytes, teile: { haeuser: ms … }, unbekannt } }
//     throws only when given up: NETZ.Fehler with art 'abbruch'
//     zwischen: OpenStreetMap is often busy for up to a minute. When all the others are there first, it is called once with what there is (offen: ['osm']). Not abroad:
//     there the houses come from OpenStreetMap, too, and the official services of Germany are not asked. Sicily has maps of its own (sizilien.js) and is shown early as well.
//     daecher: true asks the official 3D houses, too (LoD2: the true roofs). Their licence („3D-Beta“, 2.3) wants them used with the service only and never stored: whoever
//     keeps, saves or shares the result leaves it out. Then the houses are the outlines of the open map (CC BY 4.0) with the roof usual for their size.
//   DATEN.paket({ id, name, ort, grenze }, result) → the packet, as GRUND.lies wants it         DATEN.groesse(packet) → bytes as text
// radius counts from the origin; a larger property gets more: 40 m beyond its furthest corner.
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { LAND } from '../karte/laender.js';
import { BASEMAP } from './basemap.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { MISCH } from './misch.js';
import { NETZ } from './netz.js';
import { OSM } from './osm.js';
import { PASSEND } from './passend.js';
import { SIZILIEN } from './sizilien.js';
export const DATEN = (() => {
  const VOLL = 380000, // a packet stays below this (bytes)
    // how much of the bar each source has
    ANTEIL = { haeuser: 0.35, gelaende: 0.25, karte: 0.2, osm: 0.2 },
    FEHLT = {
      haeuser: () => T('Die Häuser ließen sich nicht lesen.'),
      gelaende: () => T('Das Gelände ließ sich nicht lesen. Der Garten ist vorerst eben.'),
      karte: () => T('Die amtliche Karte ließ sich nicht lesen.'),
      osm: () => T('OpenStreetMap ließ sich nicht lesen.'),
    };
  const { inhalt, r2 } = GRUND,
    groesse = p => JSON.stringify(p).length;

  // a building the map knows only as an outline. (Its height there is a rough class: 3, 6, 9, 18 m)
  const ausUmriss = u => ({
    ...PASSEND.haus({
      typ: 'haus',
      grundriss: u.grundriss,
      ...(u.loecher ? { loecher: u.loecher } : {}),
      hoehe: u.hoehe,
      funktion: HAEUSER.funktion(u.funktion) || undefined,
    }),
    hoeheGeschaetzt: true,
    quelle: 'basemap',
    sicher: 0.6,
  });

  async function hole({ ort, grenze }, o = {}) {
    const { radius = 120, meldung = () => {}, zwischen, abbruch, holen, entziffere, pause, stand, daecher = false } = o,
      t0 = performance.now(),
      weit = Math.max(...grenze.map(p => Math.hypot(p[0], p[1]))),
      R = Math.round(Math.max(radius, weit + 40)),
      // the official services end at the German border (its outline is coarse: near it both sides are asked)
      amtlich = LAND.bei(ort.lon, ort.lat, 2).length > 0,
      insel = LAND.sizilien(ort.lon, ort.lat),
      // (Italy: its houses have low roofs of tiles or a terrace, whatever map knows them)
      sueden = LAND.staat(ort.lon, ort.lat) === 'IT',
      nichts = async () => ({}),
      netz = o.netz || NETZ.mach({ holen, abbruch, entziffere, ...(pause ? { pause } : {}) }),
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
        hinweise.push(FEHLT[name]());
        return {};
      } finally {
        teile[name] = Math.max(1, Math.round(performance.now() - t));
        stufe[name] = 1;
        sag(name)('', 1);
      }
    }
    // what is there, put together; offen: what is still under way
    function fuege(H, G, K, O, offen) {
      // (the map's outlines are full of detail but have no roof: they only fill the gaps)
      const boden = G.gelaende ? GRUND.hoehe({ gelaende: G.gelaende }) : () => 0,
        dort = h => SIZILIEN.haus(h, { boden, meer: G.gelaende ? (G.hoehe ?? null) : null });
      const { bestand, umgebung } = MISCH.zusammen(
        { grenze, radius: R },
        {
          haeuser: sueden ? [...(K.haeuser || []), ...(O.haeuser || [])].map(dort) : [H.haeuser || [], (K.umrisse || []).map(ausUmriss), (O.haeuser || []).map(PASSEND.haus)].flatMap(PASSEND.huetten), // prettier-ignore
          listen: [K.dinge || [], O.dinge || []],
        }
      );
      const alle = [...bestand.filter(d => d.typ === 'haus'), ...umgebung.haeuser],
        ohne = alle.filter(h => h.quelle === 'osm' && h.hoeheGeschaetzt && !h.geschosse).length;
      if (!amtlich && ohne)
        hinweise.push(T('Bei {n} von {alle} Häusern steht in OpenStreetMap keine Höhe, sie ist nach der Größe geschätzt.', { n: ohne, alle: alle.length })); // prettier-ignore
      const wasser = [...umgebung.wasser, ...bestand.filter(d => d.typ === 'wasser')],
        mauern = [...umgebung.linien, ...bestand].filter(d => d.typ === 'mauer' && d.linie),
        sitzt = d => PASSEND.gefasst(PASSEND.amWasser(PASSEND.amHang(d, boden), wasser), mauern, grenze);
      // (there the eaves were measured above the sea and count from the middle of the house already: sizilien.js)
      const steht = d => (sueden ? d : PASSEND.aufBoden(d, boden));
      bestand.forEach((d, i) => (bestand[i] = d.typ === 'haus' ? steht(d) : sitzt(d)));
      for (const k of ['linien', 'wasser']) umgebung[k] = umgebung[k].map(sitzt);
      // what stands around needs its true faces only where its kind of roof does not tell them
      umgebung.haeuser = umgebung.haeuser.map(({ kennung, neigung, ...h }) => {
        if (h.flaechen && HAEUSER.einfach(h)) delete h.flaechen;
        return steht(h);
      });
      return schlank({
        gelaende: G.gelaende || null,
        hoehe: G.hoehe ?? null,
        bestand,
        umgebung,
        quellen: [H, G, K, O]
          .flatMap(r => r.quellen || r.quelle || [])
          .filter(q => q !== K.quelle || (K.dinge || []).length || (K.umrisse || []).length),
        hinweise: [...new Set(hinweise)],
        adressen: K.adressen || [],
        offen,
        messung: {
          ms: Math.round(performance.now() - t0),
          ...netz.zahl,
          teile: { ...teile },
          unbekannt: { ...(K.unbekannt || {}), ...(O.unbekannt || {}) },
        },
      });
    }
    const osm = teil('osm', p => OSM.hole({ ort }, { ...p, haeuser: !amtlich && !insel }));
    osm.catch(() => {}); // (given up: the others throw first)
    const [H, G, K] = await Promise.all([
      teil('haeuser', amtlich && daecher ? p => HAEUSER.hole({ ort, grenze }, p) : nichts),
      teil('gelaende', p => GELAENDE.hole({ ort, grenze }, p)),
      teil('karte', insel ? p => SIZILIEN.hole({ ort }, p) : amtlich ? p => BASEMAP.hole({ ort }, p) : nichts),
    ]);
    if (zwischen && (amtlich || insel) && !teile.osm) zwischen(fuege(H, G, K, {}, ['osm']));
    const O = await osm;
    meldung(T('Fertig'), 1);
    return fuege(H, G, K, O, []);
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
