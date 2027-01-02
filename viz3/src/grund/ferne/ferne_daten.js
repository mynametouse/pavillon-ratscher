// ===================== planer: the land up to 15 km around a garden out of open maps (FERNEDATEN, pure but for the waiting) =====================
// Heights: the elevation tiles of Mapterhorn (as daten/gelaende.js, coarser). What covers the land: basemap.de of the BKG as vector tiles (as daten/basemap.js, coarser).
// Some twenty tiles, 1.5 to 2.5 MB, once for a garden: ferne.js keeps the result in the browser. docs/planer/ferne.md
//   await FERNEDATEN.hole({ lat, lon }, { netz: NETZ.mach(), atem }) → LAND | null: no service answers          atem(): waited for between two pieces of work
//     LAND = { v, ort, hoehen: [ {x0 … z} of 2.4 km, of 15.6 km ], grob, fein, nah: things of zoom 9, 12 and 13, kiste: [x0, x1, y0, y1] where the fine ones are whole,
//              reihen: [{ art: 'laub' | 'nadel' | 'hecke', P }] rows of trees, hedges, single trees (one point) of the nearest kilometre, wiesen: the share of meadow among the
//              open land, quellen, ganz: nothing is missing }          (only numbers, names and typed arrays: it goes into the store as it is)
//   *FERNEDATEN.lege(B, LAND, { paket, hoehe, nn })   paints the classes into a picture (FERNEREIN.bild), on top, near the garden, what the packet knows; hoehe(x, y),
//          nn: the place above the sea – they say what grows beyond the border, where the map of Germany ends
//   FERNEDATEN.packe(things, mass)     [{ id, v, breite, R: [[[x, y] …] …], hoch, was }] → { art, kind, breite, ringe, laenge, xy, mass, hoch, was, namen }
//   FERNEDATEN.worte(MVT.lies(…))      a tile of OpenStreetMap (schema of OpenMapTiles) laid out as one of the German map, with our classes: beyond Germany that one is asked
//   FERNEDATEN.V                       the shape of a LAND: one that was kept with another number is fetched again
// Pitfalls: tiles overlap, what lies on their border comes twice – painted twice it is still one. The coarse map knows no meadows: their share is taken from the fine one.
import { GRUNDGEO } from '../grund_geo.js';
import { GELAENDE } from '../daten/gelaende.js';
import { MVT } from '../daten/mvt.js';
import { LAND as LAENDER } from '../karte/laender.js';
import { SUEDEN } from '../klima/sueden.js';
import { FERNEREIN } from './ferne_rein.js';
export const FERNEDATEN = (() => {
  const { K, bild, flaeche, linie, raine, wildnis, wuerfel, rausch } = FERNEREIN,
    HOEHEN = (z, x, y) => `https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`,
    KARTE = (z, x, y) => `https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/${z}/${x}/${y}.pbf`,
    FELDER = [
      { z: 12, halb: 2400, schritt: 12 },
      { z: 10, halb: 15600, schritt: 60 },
    ],
    FEIN = { z: 12, halb: 1300, bis: 2700, mass: 0.25 }, // (its tiles are 6 km wide: they reach far beyond the square that is asked for)
    GROB = { z: 9, halb: 16384, bis: 16500, mass: 1.6 },
    NAH = { z: 13, halb: 700, bis: 950, mass: 0.15, dinge: true }, // (houses with their heights, rows of trees)
    WELT = 'https://tiles.openfreemap.org/planet', // (its answer says where the tiles lie today)
    WELTNAH = { ...NAH, z: 14 }, // (there single houses begin only here, rows of them one level above)
    WELTFEIN = { ...FEIN, z: 13 },
    V = 2,
    QUELLEN = [
      { was: 'Gelände der weiten Landschaft', von: 'Mapterhorn, Geländemodelle der Bundesländer', lizenz: 'offene Daten, je Land (siehe Link)', stand: '', link: 'https://mapterhorn.com/attribution' },
      { was: 'Wald, Orte und Gewässer der weiten Landschaft', von: 'basemap.de / BKG', lizenz: 'CC BY 4.0', stand: '', link: 'https://basemap.de' },
      { was: 'Gelände der weiten Landschaft', von: 'Mapterhorn, offene Geländemodelle', lizenz: 'offene Daten, je Land (siehe Link)', stand: '', link: 'https://mapterhorn.com/attribution' },
      { was: 'Wald, Orte und Gewässer der weiten Landschaft', von: 'OpenFreeMap, © OpenMapTiles, © OpenStreetMap-Mitwirkende', lizenz: 'ODbL 1.0', stand: '', link: 'https://www.openstreetmap.org/copyright' },
    ]; // prettier-ignore
  const bereich = (ort, z, halb) => {
    const E = [[-halb, -halb], [halb, -halb], [halb, halb], [-halb, halb]].map(([x, y]) => GRUNDGEO.kachel(z, ...GRUNDGEO.grad(ort, x, y))); // prettier-ignore
    return [0, 1].flatMap(c => [Math.min(...E.map(e => e[c])), Math.max(...E.map(e => e[c]))]);
  };
  const still = async (f, sonst) => {
    try {
      return await f();
    } catch (e) {
      if (e && e.art === 'abbruch') throw e;
      return sonst;
    }
  };

  // ---------------- heights ----------------
  // the tiles of a zoom put together, mended and smoothed, read at whole steps in metres; null: not one tile came
  async function feld(ort, { z, halb, schritt }, netz, atem) {
    const PX = 512,
      [u0, u1, v0, v1] = bereich(ort, z, halb),
      X0 = Math.floor(u0),
      Y0 = Math.floor(v0),
      B = Math.floor(u1) - X0 + 1,
      H = Math.floor(v1) - Y0 + 1,
      T = await Promise.all(
        Array.from({ length: B * H }, (_, k) =>
          still(() => netz.hole(HOEHEN(z, X0 + (k % B), Y0 + Math.floor(k / B)), 'bild'), null)
        )
      );
    if (!T.some(t => t && t.w === PX && t.h === PX)) return null;
    // the part that is needed, a few points more around it
    const a = Math.max(0, Math.floor((u0 - X0) * PX) - 6),
      b = Math.min(B * PX, Math.ceil((u1 - X0) * PX) + 6),
      c = Math.max(0, Math.floor((v0 - Y0) * PX) - 6),
      d = Math.min(H * PX, Math.ceil((v1 - Y0) * PX) + 6),
      w = b - a,
      h = d - c,
      roh = new Float64Array(w * h).fill(NaN);
    let q = 1;
    for (let k = 0; k < T.length; k++) {
      if (!T[k] || T[k].w !== PX || T[k].h !== PX) continue;
      const E = GELAENDE.entziffere(T[k]),
        x = (k % B) * PX,
        y = Math.floor(k / B) * PX,
        l = Math.max(a, x),
        r = Math.min(b, x + PX);
      T[k] = null;
      q = Math.min(q, E.q);
      for (let j = Math.max(c, y); j < Math.min(d, y + PX); j++)
        if (r > l) roh.set(E.z.subarray((j - y) * PX + l - x, (j - y) * PX + r - x), (j - c) * w + l - a);
      await atem();
    }
    const g = GELAENDE.glatt(roh, w, h, q);
    await atem();
    const n = Math.round((2 * halb) / schritt) + 1,
      F = new Float64Array(n * n);
    for (let j = 0; j < n; j++) {
      const y = -halb + j * schritt,
        [ua, va] = GRUNDGEO.kachel(z, ...GRUNDGEO.grad(ort, -halb, y)),
        [ub] = GRUNDGEO.kachel(z, ...GRUNDGEO.grad(ort, halb, y)),
        v = Math.max(0, Math.min(h - 1.001, (va - Y0) * PX - c - 0.5)),
        j0 = Math.floor(v),
        fv = v - j0;
      for (let i = 0; i < n; i++) {
        const u = Math.max(0, Math.min(w - 1.001, (ua + ((ub - ua) * i) / (n - 1) - X0) * PX - a - 0.5)),
          i0 = Math.floor(u),
          fu = u - i0,
          o = j0 * w + i0;
        F[j * n + i] = (g[o] * (1 - fu) + g[o + 1] * fu) * (1 - fv) + (g[o + w] * (1 - fu) + g[o + w + 1] * fu) * fv;
      }
    }
    return { x0: -halb, y0: -halb, schritt, nx: n, ny: n, F };
  }
  const packeHoehen = (f, null0) => {
    const { F, ...G } = f;
    return { ...G, z: Int16Array.from(F, m => Math.max(-32768, Math.min(32767, Math.round((m - null0) * 10)))) };
  };

  // ---------------- what covers the land ----------------
  const ART = new Map();
  const zu = (id, namen) => namen.split('|').forEach(n => ART.set(n, id));
  zu('mischwald', 'Wald|Laub- und Nadelholz');
  zu('laubwald', 'Laubholz');
  zu('nadelwald', 'Nadelholz|Weihnachtsbaumkultur');
  zu(
    'gehoelz',
    'Gehölz|Gebüsch|Bewuchs, Gehölz|Hecke|Baumschule|Baumbestand, Laubholz|Baumbestand, Nadelholz|Baumbestand, Laub- und Nadelholz|Kurzumtriebsplantage'
  );
  zu(
    'wiese',
    'Grünland|Gras|Brachland|Salzweide|Schneise|Segelfluggelände|Flugverkehr|Sonderlandeplatz|Verkehrslandeplatz'
  );
  zu('obst', 'Streuobst|Streuobstwiese|Streuobstacker|Obst- und Nussplantage');
  zu('wein', 'Rebfläche|Hopfen');
  zu('moor', 'Moor|Sumpf|Heide|Röhricht, Schilf');
  zu('fels', 'Fels|Geröll|Steine, Schotter|Tagebau, Grube, Steinbruch|Halde|Bergbau');
  zu('sand', 'Sand|Sandbank|Watt');
  zu('eis', 'Eis, Firn');
  zu(
    'garten',
    'Garten|Kleingarten|Gartenbauland|Gärtnerei|Wohnbaufläche|Wohnen und Betrieb|Fläche gemischter Nutzung|Fläche besonderer funktionaler Prägung|Wochenend- und Ferienhausfläche|Wochenendplatz|Bildung und Wissenschaft|Soziales|Kultur|Regierung und Verwaltung|Religiöse Einrichtung|Gesundheit, Kur|Beherbergung|Landwirtschaftliche Betriebsfläche|Gebäude- und Freifläche Land- und Forstwirtschaft|Forstwirtschaftliche Betriebsfläche'
  );
  zu('siedlung', 'Siedlungsfläche');
  zu(
    'gruen',
    'Grünanlage|Park|Siedlungsgrünfläche|Botanischer Garten|Friedhof|Parkfriedhof|Spielplatz, Bolzplatz|Golf|Sportanlage|Sport-, Freizeit-, und Erholungsfläche|Erholungsfläche|Freizeitanlage|Campingplatz|Schwimmen|Zoo|Reitsport|Hundeübungsplatz|Modellfluggelände'
  );
  zu(
    'industrie',
    'Industrie und Gewerbe|Handel|Handel und Dienstleistung|Logistik und Transport|Lagerfläche|Versorgungsanlage|Kraftwerk|Heizwerk|Gaswerk|Umspannstation|Raffinerie|Werft|Entsorgung|Abfallbehandlungsanlage|Deponie (oberirdisch)|Kläranlage, Klärwerk|Technik, Elektrik, Elektronik|Maschinenbau|Fahrzeugbau|Tankstelle|Sicherheit und Ordnung'
  );
  zu(
    'wasser',
    'See|Baggersee|Stausee|Meer|Fliessgewässer|Kanal|Hafenbecken|Speicherbecken|Flussmündungstrichter|Priel'
  );
  zu(
    'platz',
    'Strassenverkehr|Parkplatz|Platz|Marktplatz|Festplatz|Fußgängerzone|Busbahnhof|Bahnhof|Bahnverkehr|Rastplatz|Raststätte, Autohof|Haltepunkt'
  );
  // [class, width]: motorways are drawn once for each direction
  const WEGE = new Map(Object.entries({
    Bundesautobahn: ['strasse', 12], Bundesstraße: ['strasse', 9], 'Landesstraße, Staatsstraße': ['strasse', 7.5], Kreisstraße: ['strasse', 6.5], Gemeindestraße: ['strasse', 5.5],
    'Sonstige öffentliche Straße': ['strasse', 4.5], 'Nicht öffentliche Straße': ['strasse', 4], Hauptwirtschaftsweg: ['strasse', 3.5], Wirtschaftsweg: ['weg', 3], 'Startbahn, Landebahn': ['strasse', 24],
    Eisenbahn: ['platz', 7], Güterverkehr: ['platz', 6], Personenverkehr: ['platz', 6], 'S-Bahn': ['platz', 7], Gewässerachse: ['wasser', 2.4], Kanal: ['wasser', 9],
  })); // prettier-ignore
  const FLAECHIG = ['Siedlungsflaeche', 'Vegetationsflaeche', 'Gewaesserflaeche', 'Verkehrsflaeche'],
    EBENEN = [...FLAECHIG, 'Verkehrslinie', 'Gewaesserlinie', 'Gebaeudeflaeche', 'Hintergrund'],
    LAND = 254, // (Germany itself, and below it)
    FREMD = 255, // (what lies beyond its border: never left in a picture)
    // what is painted over what
    RANG = Object.fromEntries([[LAND, -1], ...[['siedlung', 0], ['garten', 1], ['industrie', 1], ['gruen', 2], ['wiese', 2], ['obst', 2], ['wein', 2], ['moor', 2], ['fels', 2], ['sand', 2], ['eis', 3], ['gehoelz', 4], ['laubwald', 4], ['nadelwald', 4], ['mischwald', 4], ['wasser', 5], ['platz', 6], ['weg', 7], ['strasse', 8], ['dach', 9]].map(([n, r]) => [K[n], r])]); // prettier-ignore
  function packe(L, mass) {
    L.sort((a, b) => RANG[a.id] - RANG[b.id]);
    const R = L.flatMap(d => d.R),
      namen = ['', ...new Set(L.map(d => d.was).filter(Boolean))].slice(0, 255),
      xy = new Int16Array(2 * R.reduce((s, r) => s + r.length, 0));
    let o = 0;
    for (const r of R) for (const [x, y] of r) ((xy[o++] = Math.round(x / mass)), (xy[o++] = Math.round(y / mass)));
    return {
      mass,
      art: Uint8Array.from(L, d => d.id),
      kind: Uint8Array.from(L, d => d.v || 0),
      breite: Uint8Array.from(L, d => Math.min(255, Math.round((d.breite || 0) * 10))), // (dm; 0: an area)
      ringe: Uint16Array.from(L, d => d.R.length),
      laenge: Uint32Array.from(R, r => r.length),
      xy,
      // of a house: its height (m, 0: unknown) and what it is
      hoch: Uint8Array.from(L, d => Math.min(255, Math.round(d.hoch || 0))),
      was: Uint8Array.from(L, d => (d.was ? Math.max(0, namen.indexOf(d.was)) : 0)),
      namen,
    };
  }
  // ---------------- … and beyond Germany ----------------
  RANG[K.acker] = 1;
  // layer → what it says about a place → our class. What is not named here is not drawn
  const WELTART = {
      landcover: {
        unter: { scrub: 'gehoelz', shrubbery: 'gehoelz', heath: 'moor', fell: 'moor', tundra: 'moor', orchard: 'obst', vineyard: 'wein', plant_nursery: 'gehoelz', park: 'gruen', garden: 'gruen', village_green: 'gruen', golf_course: 'gruen', recreation_ground: 'gruen', allotments: 'garten' },
        klasse: { wood: 'mischwald', grass: 'wiese', farmland: 'acker', wetland: 'moor', sand: 'sand', rock: 'fels', ice: 'eis' },
      },
      landuse: {
        unter: {},
        klasse: { residential: 'siedlung', suburb: 'siedlung', commercial: 'industrie', retail: 'industrie', industrial: 'industrie', cemetery: 'gruen', quarry: 'fels', pitch: 'gruen', stadium: 'gruen', playground: 'gruen', railway: 'platz', bus_station: 'platz', zoo: 'gruen', theme_park: 'gruen', school: 'garten', university: 'garten', hospital: 'garten' },
      },
    }, // prettier-ignore
    WELTWEG = { motorway: ['strasse', 12], trunk: ['strasse', 9], primary: ['strasse', 9], secondary: ['strasse', 7.5], tertiary: ['strasse', 6.5], minor: ['strasse', 5.5], service: ['strasse', 4], track: ['weg', 3], rail: ['platz', 7] }, // prettier-ignore
    WELTEBENEN = ['landcover', 'landuse', 'water', 'waterway', 'transportation', 'building'];
  function worte(E) {
    const aus = {},
      dazu = (ebene, von, f) => {
        if (!E[von]) return;
        const A = (aus[ebene] = aus[ebene] || { umfang: E[von].umfang, dinge: [] });
        for (const d of E[von].dinge) {
          const werte = f(d.werte);
          if (werte) A.dinge.push({ art: d.art, geo: d.geo, werte });
        }
      },
      art = n => w => {
        const k = WELTART[n].unter[w.subclass] || WELTART[n].klasse[w.class];
        return k && { id: K[k] };
      },
      // (a river that runs only after rain is a bed of stones all summer)
      trocken = w => +w.intermittent === 1;
    dazu('Siedlungsflaeche', 'landuse', art('landuse'));
    dazu('Vegetationsflaeche', 'landcover', art('landcover'));
    dazu('Gewaesserflaeche', 'water', w => w.class !== 'swimming_pool' && { id: trocken(w) ? K.fels : K.wasser });
    dazu('Gewaesserlinie', 'waterway', w => /^(river|stream|canal)$/.test(w.class) && !trocken(w) && { weg: ['wasser', 2.4] }); // prettier-ignore
    dazu('Verkehrslinie', 'transportation', w => w.brunnel !== 'tunnel' && WELTWEG[w.class] && { weg: WELTWEG[w.class] }); // prettier-ignore
    dazu('Gebaeudeflaeche', 'building', w => ({ hoehe: +w.render_height || 0 }));
    return aus;
  }
  const REIHE = {
    'Baumreihe, Laubholz': 'laub',
    'Baumreihe, Nadelholz': 'nadel',
    'Baumreihe, Laub- und Nadelholz': 'laub',
    Baumreihe: 'laub',
    Hecke: 'hecke',
    Knick: 'hecke',
    Laubbaum: 'laub',
    Nadelbaum: 'nadel',
  };
  // adresse: the tiles of the world instead of the German ones
  async function karte(ort, { z, halb, bis, mass, dinge: genau }, netz, atem, adresse) {
    const [u0, u1, v0, v1] = bereich(ort, z, halb).map(Math.floor),
      L = [],
      reihen = [],
      je = [],
      weit = 32700 * mass;
    for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) je.push([x, y]);
    let da = 0;
    // (each is unpacked as it comes: eight of them at once would stop the page for a good while)
    const roh = await Promise.all(
      je.map(([x, y]) => still(() => netz.hole(adresse ? adresse(z, x, y) : KARTE(z, x, y), 'bytes'), false))
    );
    for (let k = 0; k < je.length; k++) {
      if (roh[k] === false) continue;
      da++;
      if (!roh[k] || !roh[k].length) continue; // (nothing there: abroad, at sea)
      await atem();
      const E = await still(
          async () =>
            adresse
              ? worte(MVT.lies(await MVT.auf(roh[k]), WELTEBENEN))
              : MVT.lies(await MVT.auf(roh[k]), genau ? [...EBENEN, 'Vegetationslinie', 'Vegetationspunkt'] : EBENEN),
          {}
        ),
        [X, Y] = je[k];
      roh[k] = null;
      for (const [ebene, { umfang, dinge }] of Object.entries(E)) {
        await atem();
        const ort2m = P =>
          P.map(([a, b]) => {
            const [x, y] = GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(z, X + a / umfang, Y + b / umfang));
            return [Math.max(-weit, Math.min(weit, x)), Math.max(-weit, Math.min(weit, y))];
          });
        // (what lies on the border of two tiles comes with both: a house and a tree belong to the one its middle is in, a row to both, each its part)
        const drin = (P, i = 0, n = P.length) => {
          let a = 0,
            b = 0;
          for (let q = i; q < i + n; q++) ((a += P[q][0] / n), (b += P[q][1] / n));
          return a >= 0 && b >= 0 && a < umfang && b < umfang;
        };
        const nahe = P => {
          const x = P.map(q => q[0]),
            y = P.map(q => q[1]);
          let [a, b, c, d] = [Infinity, -Infinity, Infinity, -Infinity];
          for (let i = 0; i < x.length; i++) ((a = Math.min(a, x[i])), (b = Math.max(b, x[i])), (c = Math.min(c, y[i])), (d = Math.max(d, y[i]))); // prettier-ignore
          return a < bis && b > -bis && c < bis && d > -bis;
        };
        for (const d of dinge) {
          const kl = d.werte.klasse;
          if (/^Vegetations(linie|punkt)$/.test(ebene)) {
            const art = REIHE[kl];
            if (art)
              for (const g of d.art === 'linie' ? d.geo : d.geo.map(q => [q]))
                for (let i = 0; i < g.length; i++) {
                  let j = i;
                  while (j + 1 < g.length && drin(g, j, 2)) j++;
                  if (j === i && !(g.length === 1 && drin(g))) continue;
                  const P = ort2m(g.slice(i, j + 1)).map(p => p.map(q => Math.round(q * 10) / 10));
                  if (nahe(P)) reihen.push({ art, P });
                  i = j;
                }
          } else if (d.art === 'linie') {
            const w = d.werte.weg || WEGE.get(kl);
            if (!w || /Tunnel/.test(d.werte.bauwerk || '')) continue;
            for (const g of d.geo) {
              const P = ort2m(g);
              if (nahe(P)) L.push({ id: K[w[0]], breite: w[1], R: [P] });
            }
          } else if (d.art === 'flaeche') {
            const dach = ebene === 'Gebaeudeflaeche';
            if (dach && d.werte.lage && !/oberfl/i.test(d.werte.lage)) continue; // (underground)
            const id = dach ? K.dach : ebene === 'Hintergrund' ? LAND : (d.werte.id ?? K[ART.get(kl)]);
            if (id === undefined) continue;
            for (const g of d.geo) {
              if (genau && dach && !drin(g.aussen)) continue;
              const P = ort2m(g.aussen);
              if (!nahe(P)) continue;
              const v = dach ? Math.floor(wuerfel(Math.round(P[0][0]), Math.round(P[0][1]), 5) * 7.99) : 0;
              L.push({
                id,
                v,
                R: [P, ...(dach ? [] : g.loecher.map(ort2m))],
                ...(genau && dach && { hoch: +d.werte.hoehe || 0, was: kl || '' }),
              });
            }
          }
        }
      }
    }
    if (!da) return null;
    // (this map says what it knows, and nothing where it knows nothing: a country of no extent lets lege() ask the lie of the land there)
    if (adresse) L.push({ id: LAND, v: 0, R: [[[0, 0], [0, 0], [0, 0]]] }); // prettier-ignore
    // the square (metres) in which the tiles are whole
    const [w, n] = GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(z, u0, v0)),
      [e, s] = GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(z, u1 + 1, v1 + 1));
    return {
      ...packe(L, mass),
      reihen,
      ganz: da === je.length,
      kiste: [Math.max(w, -bis), Math.min(e, bis), Math.max(s, -bis), Math.min(n, bis)],
    };
  }

  // ---------------- all of it ----------------
  async function hole(ort, { netz, atem = () => Promise.resolve() }) {
    const fremd = !LAENDER.bei(ort.lon, ort.lat, 0.5).length,
      // (a promise the three maps wait for; no description, no map)
      wo = fremd && still(async () => (await netz.hole(WELT, 'json')).tiles[0], null),
      karten = async K => {
        const t = fremd && (await wo);
        return fremd && !t ? null : karte(ort, K, netz, atem, t && ((z, x, y) => t.replace('{z}', z).replace('{x}', x).replace('{y}', y))); // prettier-ignore
      };
    const [a, b, fein, grob, nah] = await Promise.all([
      feld(ort, FELDER[0], netz, atem),
      feld(ort, FELDER[1], netz, atem),
      karten(fremd ? WELTFEIN : FEIN),
      karten(GROB),
      karten(fremd ? WELTNAH : NAH),
    ]);
    const H = [a, b].filter(Boolean);
    if (!H.length && !fein && !grob) return null;
    const m = H[0] && H[0].F[(H[0].F.length - 1) >> 1], // (the middle point: the place itself)
      L = {
        v: V,
        ort: { lat: ort.lat, lon: ort.lon },
        hoehen: H.map(f => packeHoehen(f, m)),
        grob,
        fein,
        nah,
        reihen: (nah && nah.reihen) || [],
        kiste: fein && fein.kiste,
        wiesen: fremd ? 0.3 : 0.15,
        ...(fremd && { welt: true }),
        quellen: [H.length && QUELLEN[fremd ? 2 : 0], (fein || grob) && QUELLEN[fremd ? 3 : 1]].filter(Boolean).map(q => ({ ...q })), // prettier-ignore
        ganz: H.length === 2 && [fein, grob, nah].every(q => q && q.ganz),
      };
    await atem();
    if (fein && !fremd) {
      const B = bild(270, FEIN.bis),
        [a, b, c, d] = kaestchen(B, L.kiste);
      male(B, fein);
      raine(B);
      let w = 0,
        o = 0;
      for (let j = c; j < d; j++)
        for (let i = a; i < b; i++) (B.k[j * B.n + i] === K.wiese && w++, B.k[j * B.n + i] === K.acker && o++);
      if (w + o > 3000) L.wiesen = w / (w + o);
    }
    return L;
  }

  // ---------------- into a picture ----------------
  function male(B, D, ab = 0, zahl = Infinity) {
    const { mass, art, kind, breite, ringe, laenge, xy } = D,
      weit = B.halb + 20;
    let [i, r, o] = ab || [0, 0, 0];
    const ende = Math.min(art.length, i + zahl);
    for (; i < ende; i++) {
      const R = [];
      let drin = false;
      for (let k = 0; k < ringe[i]; k++, r++) {
        const n = laenge[r];
        if (!k) {
          // (does it reach the picture at all? most things of a wide map do not)
          let [a, b, c, d] = [32767, -32768, 32767, -32768];
          for (let q = o; q < o + 2 * n; q += 2) {
            const x = xy[q],
              y = xy[q + 1];
            if (x < a) a = x;
            if (x > b) b = x;
            if (y < c) c = y;
            if (y > d) d = y;
          }
          drin = a * mass < weit && b * mass > -weit && c * mass < weit && d * mass > -weit;
        }
        if (drin) R.push(Array.from({ length: n }, (_, q) => [xy[o + 2 * q] * mass, xy[o + 2 * q + 1] * mass]));
        o += 2 * n;
      }
      if (!drin) continue;
      if (breite[i]) linie(B, R[0], breite[i] / 10, art[i]);
      else flaeche(B, R, art[i] === LAND ? K.acker : art[i], kind[i]);
    }
    return i < art.length ? [i, r, o] : null;
  }
  function* alle(B, D) {
    for (let p = 0; p !== null;) {
      p = male(B, D, p, 400);
      yield;
    }
  }
  const PAKET = { wald: 'mischwald', gehoelz: 'gehoelz', wiese: 'wiese', rasen: 'gruen', acker: 'acker', garten: 'garten', park: 'gruen', friedhof: 'gruen', obst: 'obst', wein: 'wein', sand: 'sand', schotter: 'platz', schilf: 'moor', moor: 'moor',
    heide: 'moor', parkplatz: 'platz', platz: 'platz', hof: 'platz', strasse: 'platz', spielplatz: 'gruen', sportplatz: 'gruen' }; // prettier-ignore
  // the map of the world often knows houses and streets, but not that a town lies between them: (column, row) → is a good part of the 70 metres around built over?
  function bebaut({ n, m, k }) {
    const S = new Uint32Array((n + 1) * (n + 1)),
      r = Math.max(2, Math.round(35 / m));
    for (let j = 0; j < n; j++)
      for (let q = 0, z = 0; q < n; q++) {
        const c = k[j * n + q];
        z += c === K.dach ? 2 : c === K.strasse ? 1 : 0;
        S[(j + 1) * (n + 1) + q + 1] = S[j * (n + 1) + q + 1] + z;
      }
    return (q, j) => {
      const [a, b, c, d] = [Math.max(0, q - r), Math.min(n, q + r + 1), Math.max(0, j - r), Math.min(n, j + r + 1)];
      return S[d * (n + 1) + b] - S[c * (n + 1) + b] - S[d * (n + 1) + a] + S[c * (n + 1) + a] > 0.3 * (b - a) * (d - c); // prettier-ignore
    };
  }
  const kaestchen = ({ n, halb, m }, K) =>
    K.map((v, i) => Math.max(0, Math.min(n, i % 2 ? Math.floor((v + halb) / m) : Math.ceil((v + halb) / m))));
  function* lege(B, L, { paket, hoehe, nn = 200 } = {}) {
    const { n, halb, m } = B,
      trocken = SUEDEN.hier(paket),
      // coarse to fine: each is painted where the next finer one is not whole
      L3 = [L.grob, halb < 3000 && L.fein, halb < 3000 && L.nah].filter(Boolean),
      voll = ([a, b, c, d]) => a <= -halb && b >= halb && c <= -halb && d >= halb;
    if (L.grob && L.grob.art[0] === LAND) B.k.fill(FREMD);
    if (L.je)
      for (let j = 0, i = 0; j < n; j++) {
        if (j % 32 === 31) yield;
        for (let q = 0; q < n; q++)
          B.k[i++] = L.je(
            // (an invented land)
            (q + 0.5) * m - halb,
            (j + 0.5) * m - halb
          );
      }
    for (
      let i = Math.max(
        0,
        L3.findLastIndex(D => D.kiste && voll(D.kiste))
      );
      i < L3.length;
      i++
    ) {
      const D = L3[i];
      if (D.kiste && D !== L.grob) {
        const T = kaestchen(B, D.kiste),
          leer = D.art[0] === LAND ? FREMD : K.acker;
        for (let j = T[2]; j < T[3]; j++) {
          B.k.fill(leer, j * n + T[0], j * n + T[1]);
          B.s.fill(0, j * n + T[0], j * n + T[1]);
        }
      }
      yield* alle(B, D);
      if (D.kiste && D !== L.grob) raine(B, kaestchen(B, D.kiste));
    }
    if (L.je) raine(B);
    const d = Math.max(30, m),
      stadt = L.welt && m < 10 ? bebaut(B) : null;
    yield;
    for (let j = 0, i = 0; j < n; j++) {
      if (j % 32 === 31) yield;
      for (let q = 0; q < n; q++, i++) {
        if (B.k[i] !== FREMD) continue;
        if (stadt && stadt(q, j)) {
          B.k[i] = K.siedlung;
          continue;
        }
        const x = (q + 0.5) * m - halb,
          y = (j + 0.5) * m - halb,
          h = hoehe ? hoehe(x, y) : 0,
          steil = hoehe ? Math.hypot(hoehe(x + d, y) - h, hoehe(x, y + d) - h) / d : 0;
        B.k[i] = wildnis(nn + h, steil || 0, 0.6 * rausch(x / 700, y / 700) + 0.4 * rausch(x / 210 + 5, y / 210), trocken); // prettier-ignore
      }
    }
    const U = paket && paket.umgebung;
    if (!U || halb > 600) return;
    for (const d of U.flaechen || [])
      if (d.umriss && PAKET[d.art]) flaeche(B, [d.umriss, ...(d.loecher || [])], K[PAKET[d.art]]);
    for (const d of U.wasser || [])
      d.umriss ? flaeche(B, [d.umriss], K.wasser) : linie(B, d.linie, d.breite || 1.5, K.wasser);
    for (const d of U.wege || [])
      linie(B, d.linie, d.breite || 2, /asphalt|beton|pflaster|platten/.test(d.belag || '') ? K.strasse : K.weg);
    for (const d of U.haeuser || []) {
      const P = d.grundriss || d.umriss;
      if (P) flaeche(B, [P], K.dach, Math.floor(wuerfel(Math.round(P[0][0]), Math.round(P[0][1]), 5) * 7.99));
    }
  }
  return { V, hole, lege, packe, worte, QUELLEN };
})();
