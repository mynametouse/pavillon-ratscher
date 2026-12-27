// ===================== planer: everything the open services know about a property, in one go (DATEN, pure) =====================
// Asks for houses (haeuser.js), the ground (gelaende.js), the official map (basemap.js) and OpenStreetMap (osm.js) at the same time, puts the finds together (misch.js)
// and gives them back in the form of the packet (grund_schema.js). Any source may fail: the others stay, a sentence in hinweise says what is missing. docs/planer/daten.md
//   await DATEN.hole({ ort: { lat, lon }, grenze }, { radius = 120, meldung(text, share 0 … 1), zwischen(result), abbruch: AbortSignal, holen = fetch, entziffere, stand: '2026-12-27' })
//     → { gelaende | null, hoehe | null (m above the sea at the origin, for ort.hoehe), bestand, umgebung, quellen, hinweise: [German],
//         adressen: [{ x, y, strasse, hausnummer, ort }], offen: [], messung: { ms, anfragen, bytes, teile: { haeuser: ms … }, unbekannt } }
//     throws only when given up: NETZ.Fehler with art 'abbruch'
//     zwischen: OpenStreetMap is often busy for up to a minute. When all the others are there first, it is called once with what there is (offen: ['osm']).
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

  // a building the map knows only as an outline: the usual roof for its size. (Its height there is a rough class: 3, 6, 9, 18 m)
  function ausUmriss(u) {
    const a = Math.abs(inhalt(u.grundriss)),
      h = u.hoehe > 1.5 ? u.hoehe : a < 60 ? 2.8 : 7,
      klein = a < 60 && h < 4.2,
      dach = klein || a > 600 ? 'flach' : 'unbekannt';
    return {
      typ: 'haus',
      grundriss: u.grundriss,
      ...(u.loecher ? { loecher: u.loecher } : {}),
      traufe: r2(dach === 'flach' ? h : Math.max(2.2, h * 0.62)),
      first: r2(h),
      dach,
      ...zweck(HAEUSER.funktion(u.funktion), a, h),
      dachGeschaetzt: true,
      hoeheGeschaetzt: true,
      quelle: 'basemap',
      sicher: 0.6,
    };
  }
  const zweck = (w, a, h) => (w ? { funktion: w } : { funktion: HAEUSER.nachGroesse(a, h), funktionGeschaetzt: true });
  const ausOsm = h => ({ ...h, ...(h.funktion ? {} : zweck('', Math.abs(inhalt(h.grundriss)), h.hoehe || 3)) });

  // The sources count a house's heights from the lowest ground along its walls, the packet from the ground in its middle (where whoever draws it puts it down).
  // hoehe(x, y): the ground of the packet
  function aufBoden(h, hoehe) {
    const G = h.grundriss,
      [x, y] = schwerpunkt(G);
    let tief = hoehe(x, y);
    G.forEach((a, i) => {
      const b = G[(i + 1) % G.length],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) || 1;
      for (let k = 0; k < n; k++) tief = Math.min(tief, hoehe(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n));
    }); // prettier-ignore
    const d = hoehe(x, y) - tief;
    if (d < 0.02) return h;
    const o = { ...h };
    for (const k of ['traufe', 'first', 'hoehe']) if (o[k] !== undefined) o[k] = r2(Math.max(0.6, o[k] - d));
    if (o.flaechen) o.flaechen = o.flaechen.map(F => F.map(p => [p[0], p[1], r2(p[2] - d)]));
    return o;
  }
  function schwerpunkt(P) {
    let f = 0,
      x = 0,
      y = 0;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        k = a[0] * b[1] - b[0] * a[1];
      f += k;
      x += (a[0] + b[0]) * k;
      y += (a[1] + b[1]) * k;
    });
    return f ? [x / (3 * f), y / (3 * f)] : P[0];
  }

  async function hole({ ort, grenze }, o = {}) {
    const { radius = 120, meldung = () => {}, zwischen, abbruch, holen, entziffere, pause, stand } = o,
      t0 = performance.now(),
      weit = Math.max(...grenze.map(p => Math.hypot(p[0], p[1]))),
      R = Math.round(Math.max(radius, weit + 40)),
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
        hinweise.push(FEHLT[name]);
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
      const { bestand, umgebung } = MISCH.zusammen(
        { grenze, radius: R },
        {
          haeuser: [...(H.haeuser || []), ...(K.umrisse || []).map(ausUmriss), ...(O.haeuser || []).map(ausOsm)],
          listen: [K.dinge || [], O.dinge || []],
        }
      );
      const boden = G.gelaende ? GRUND.hoehe({ gelaende: G.gelaende }) : () => 0;
      bestand.forEach((d, i) => d.typ === 'haus' && (bestand[i] = aufBoden(d, boden)));
      // what stands around needs its true faces only where its kind of roof does not tell them
      umgebung.haeuser = umgebung.haeuser.map(({ kennung, neigung, ...h }) => {
        if (h.flaechen && HAEUSER.einfach(h)) delete h.flaechen;
        return aufBoden(h, boden);
      });
      return schlank({
        gelaende: G.gelaende || null,
        hoehe: G.hoehe ?? null,
        bestand,
        umgebung,
        quellen: [H, G, K, O]
          .map(r => r.quelle)
          .filter(q => q && (q !== K.quelle || (K.dinge || []).length || (K.umrisse || []).length)),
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
    const osm = teil('osm', p => OSM.hole({ ort }, p));
    osm.catch(() => {}); // (given up: the others throw first)
    const [H, G, K] = await Promise.all([
      teil('haeuser', p => HAEUSER.hole({ ort, grenze }, p)),
      teil('gelaende', p => GELAENDE.hole({ ort, grenze }, p)),
      teil('karte', p => BASEMAP.hole({ ort }, p)),
    ]);
    if (zwischen && !teile.osm) zwischen(fuege(H, G, K, {}, ['osm']));
    const O = await osm;
    meldung('Fertig', 1);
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
