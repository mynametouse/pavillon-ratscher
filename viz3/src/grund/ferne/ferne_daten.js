// ===================== planer: the land up to 15 km around a garden out of open maps (FERNEDATEN, pure but for the waiting) =====================
// Heights: the elevation tiles of Mapterhorn (as daten/gelaende.js, coarser). What covers the land: basemap.de of the BKG as vector tiles (as daten/basemap.js, coarser).
// Some fifteen tiles, 1 to 1.5 MB, once for a garden: ferne.js keeps the result in the browser. docs/planer/ferne.md
//   await FERNEDATEN.hole({ lat, lon }, { netz: NETZ.mach(), atem }) → LAND | null: no service answers          atem(): waited for between two pieces of work
//     LAND = { v, ort, hoehen: [ {x0 … z} of 2.4 km, of 15.6 km ], grob, fein: things of zoom 9 and 12, kiste: [x0, x1, y0, y1] where the fine ones are whole,
//              wiesen: the share of meadow among the open land, quellen, ganz: nothing is missing }          (only numbers and typed arrays: it goes into the store as it is)
//   *FERNEDATEN.lege(B, LAND, { paket, hoehe, nn })   paints the classes into a picture (FERNEREIN.bild), on top, near the garden, what the packet knows; hoehe(x, y),
//          nn: the place above the sea – they say what grows beyond the border, where the map of Germany ends
//   FERNEDATEN.packe(things, mass)     [{ id, v, breite, R: [[[x, y] …] …] }] → { art, kind, breite, ringe, laenge, xy, mass }
// Pitfalls: tiles overlap, what lies on their border comes twice – painted twice it is still one. The coarse map knows no meadows: their share is taken from the fine one.
import { GRUNDGEO } from '../grund_geo.js';
import { GELAENDE } from '../daten/gelaende.js';
import { MVT } from '../daten/mvt.js';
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
    QUELLEN = [
      { was: 'Gelände der weiten Landschaft', von: 'Mapterhorn, Geländemodelle der Bundesländer', lizenz: 'offene Daten, je Land (siehe Link)', stand: '', link: 'https://mapterhorn.com/attribution' },
      { was: 'Wald, Orte und Gewässer der weiten Landschaft', von: 'basemap.de / BKG', lizenz: 'CC BY 4.0', stand: '', link: 'https://basemap.de' },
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
      T = await Promise.all(Array.from({ length: B * H }, (_, k) => still(() => netz.hole(HOEHEN(z, X0 + (k % B), Y0 + Math.floor(k / B)), 'bild'), null)));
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
  zu('gehoelz', 'Gehölz|Gebüsch|Bewuchs, Gehölz|Hecke|Baumschule|Baumbestand, Laubholz|Baumbestand, Nadelholz|Baumbestand, Laub- und Nadelholz|Kurzumtriebsplantage');
  zu('wiese', 'Grünland|Gras|Brachland|Salzweide|Schneise|Segelfluggelände|Flugverkehr|Sonderlandeplatz|Verkehrslandeplatz');
  zu('obst', 'Streuobst|Streuobstwiese|Streuobstacker|Obst- und Nussplantage');
  zu('wein', 'Rebfläche|Hopfen');
  zu('moor', 'Moor|Sumpf|Heide|Röhricht, Schilf');
  zu('fels', 'Fels|Geröll|Steine, Schotter|Tagebau, Grube, Steinbruch|Halde|Bergbau');
  zu('sand', 'Sand|Sandbank|Watt');
  zu('eis', 'Eis, Firn');
  zu('garten', 'Garten|Kleingarten|Gartenbauland|Gärtnerei|Wohnbaufläche|Wohnen und Betrieb|Fläche gemischter Nutzung|Fläche besonderer funktionaler Prägung|Wochenend- und Ferienhausfläche|Wochenendplatz|Bildung und Wissenschaft|Soziales|Kultur|Regierung und Verwaltung|Religiöse Einrichtung|Gesundheit, Kur|Beherbergung|Landwirtschaftliche Betriebsfläche|Gebäude- und Freifläche Land- und Forstwirtschaft|Forstwirtschaftliche Betriebsfläche');
  zu('siedlung', 'Siedlungsfläche');
  zu('gruen', 'Grünanlage|Park|Siedlungsgrünfläche|Botanischer Garten|Friedhof|Parkfriedhof|Spielplatz, Bolzplatz|Golf|Sportanlage|Sport-, Freizeit-, und Erholungsfläche|Erholungsfläche|Freizeitanlage|Campingplatz|Schwimmen|Zoo|Reitsport|Hundeübungsplatz|Modellfluggelände');
  zu('industrie', 'Industrie und Gewerbe|Handel|Handel und Dienstleistung|Logistik und Transport|Lagerfläche|Versorgungsanlage|Kraftwerk|Heizwerk|Gaswerk|Umspannstation|Raffinerie|Werft|Entsorgung|Abfallbehandlungsanlage|Deponie (oberirdisch)|Kläranlage, Klärwerk|Technik, Elektrik, Elektronik|Maschinenbau|Fahrzeugbau|Tankstelle|Sicherheit und Ordnung');
  zu('wasser', 'See|Baggersee|Stausee|Meer|Fliessgewässer|Kanal|Hafenbecken|Speicherbecken|Flussmündungstrichter|Priel');
  zu('platz', 'Strassenverkehr|Parkplatz|Platz|Marktplatz|Festplatz|Fußgängerzone|Busbahnhof|Bahnhof|Bahnverkehr|Rastplatz|Raststätte, Autohof|Haltepunkt');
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
    const n = L.length,
      R = L.flatMap(d => d.R),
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
    };
  }
  async function karte(ort, { z, halb, bis, mass }, netz, atem) {
    const [u0, u1, v0, v1] = bereich(ort, z, halb).map(Math.floor),
      L = [],
      je = [],
      weit = 32700 * mass;
    for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) je.push([x, y]);
    let da = 0;
    // (each is unpacked as it comes: eight of them at once would stop the page for a good while)
    const roh = await Promise.all(je.map(([x, y]) => still(() => netz.hole(KARTE(z, x, y), 'bytes'), false)));
    for (let k = 0; k < je.length; k++) {
      if (roh[k] === false) continue;
      da++;
      if (!roh[k] || !roh[k].length) continue; // (nothing there: abroad, at sea)
      await atem();
      const E = await still(async () => MVT.lies(await MVT.auf(roh[k]), EBENEN), {}),
        [X, Y] = je[k];
      roh[k] = null;
      for (const [ebene, { umfang, dinge }] of Object.entries(E)) {
        await atem();
        const ort2m = P =>
          P.map(([a, b]) => {
            const [x, y] = GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(z, X + a / umfang, Y + b / umfang));
            return [Math.max(-weit, Math.min(weit, x)), Math.max(-weit, Math.min(weit, y))];
          });
        const nahe = P => {
          const x = P.map(q => q[0]),
            y = P.map(q => q[1]);
          let [a, b, c, d] = [Infinity, -Infinity, Infinity, -Infinity];
          for (let i = 0; i < x.length; i++) ((a = Math.min(a, x[i])), (b = Math.max(b, x[i])), (c = Math.min(c, y[i])), (d = Math.max(d, y[i]))); // prettier-ignore
          return a < bis && b > -bis && c < bis && d > -bis;
        };
        for (const d of dinge) {
          const kl = d.werte.klasse;
          if (d.art === 'linie') {
            const w = WEGE.get(kl);
            if (!w || /Tunnel/.test(d.werte.bauwerk || '')) continue;
            for (const g of d.geo) {
              const P = ort2m(g);
              if (nahe(P)) L.push({ id: K[w[0]], breite: w[1], R: [P] });
            }
          } else if (d.art === 'flaeche') {
            const dach = ebene === 'Gebaeudeflaeche';
            if (dach && d.werte.lage && !/oberfl/i.test(d.werte.lage)) continue; // (underground)
            const id = dach ? K.dach : ebene === 'Hintergrund' ? LAND : K[ART.get(kl)];
            if (id === undefined) continue;
            for (const g of d.geo) {
              const P = ort2m(g.aussen);
              if (!nahe(P)) continue;
              const v = dach ? Math.floor(wuerfel(Math.round(P[0][0]), Math.round(P[0][1]), 5) * 7.99) : 0;
              L.push({ id, v, R: [P, ...(dach ? [] : g.loecher.map(ort2m))] });
            }
          }
        }
      }
    }
    if (!da) return null;
    // the square (metres) in which the tiles are whole
    const [w, n] = GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(z, u0, v0)),
      [e, s] = GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(z, u1 + 1, v1 + 1));
    return { ...packe(L, mass), ganz: da === je.length, kiste: [Math.max(w, -bis), Math.min(e, bis), Math.max(s, -bis), Math.min(n, bis)] };
  }

  // ---------------- all of it ----------------
  async function hole(ort, { netz, atem = () => Promise.resolve() }) {
    const [a, b, fein, grob] = await Promise.all([
      feld(ort, FELDER[0], netz, atem),
      feld(ort, FELDER[1], netz, atem),
      karte(ort, FEIN, netz, atem),
      karte(ort, GROB, netz, atem),
    ]);
    const H = [a, b].filter(Boolean);
    if (!H.length && !fein && !grob) return null;
    const m = H[0] && H[0].F[(H[0].F.length - 1) >> 1], // (the middle point: the place itself)
      L = {
        v: 1,
        ort: { lat: ort.lat, lon: ort.lon },
        hoehen: H.map(f => packeHoehen(f, m)),
        grob,
        fein,
        kiste: fein && fein.kiste,
        wiesen: 0.15,
        quellen: [H.length && QUELLEN[0], (fein || grob) && QUELLEN[1]].filter(Boolean).map(q => ({ ...q })),
        ganz: H.length === 2 && !!(fein && fein.ganz && grob && grob.ganz),
      };
    await atem();
    if (fein) {
      const B = bild(270, FEIN.bis),
        [a, b, c, d] = kaestchen(B, L.kiste);
      male(B, fein);
      raine(B);
      let w = 0,
        o = 0;
      for (let j = c; j < d; j++) for (let i = a; i < b; i++) (B.k[j * B.n + i] === K.wiese && w++, B.k[j * B.n + i] === K.acker && o++);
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
    for (let p = 0; p !== null; ) {
      p = male(B, D, p, 400);
      yield;
    }
  }
  const PAKET = { wald: 'mischwald', gehoelz: 'gehoelz', wiese: 'wiese', rasen: 'gruen', acker: 'acker', garten: 'garten', park: 'gruen', friedhof: 'gruen', obst: 'obst', wein: 'wein', sand: 'sand', schotter: 'platz', schilf: 'moor', moor: 'moor',
    heide: 'moor', parkplatz: 'platz', platz: 'platz', hof: 'platz', strasse: 'platz', spielplatz: 'gruen', sportplatz: 'gruen' }; // prettier-ignore
  const kaestchen = ({ n, halb, m }, K) => K.map((v, i) => Math.max(0, Math.min(n, i % 2 ? Math.floor((v + halb) / m) : Math.ceil((v + halb) / m))));
  function* lege(B, L, { paket, hoehe, nn = 200 } = {}) {
    const { n, halb, m } = B,
      kiste = B.halb < 3000 && L.fein ? L.kiste : null;
    if (L.grob && L.grob.art[0] === LAND) B.k.fill(FREMD);
    if (L.je)
      for (let j = 0, i = 0; j < n; j++) {
        if (j % 32 === 31) yield;
        for (let q = 0; q < n; q++) B.k[i++] = L.je((q + 0.5) * m - halb, (j + 0.5) * m - halb);
      }
    // the coarse map, but where the fine one is whole
    if (L.grob && !(kiste && kiste[0] <= -halb && kiste[1] >= halb && kiste[2] <= -halb && kiste[3] >= halb)) yield* alle(B, L.grob);
    if (kiste) {
      const [a, b, c, d] = kaestchen(B, kiste),
        leer = L.fein.art[0] === LAND ? FREMD : K.acker;
      for (let j = c; j < d; j++) {
        B.k.fill(leer, j * n + a, j * n + b);
        B.s.fill(0, j * n + a, j * n + b);
      }
    }
    if (L.fein && B.halb < 3000) yield* alle(B, L.fein);
    if (kiste) raine(B, kaestchen(B, kiste));
    const d = Math.max(30, m);
    for (let j = 0, i = 0; j < n; j++) {
      if (j % 32 === 31) yield;
      for (let q = 0; q < n; q++, i++) {
        if (B.k[i] !== FREMD) continue;
        const x = (q + 0.5) * m - halb,
          y = (j + 0.5) * m - halb,
          h = hoehe ? hoehe(x, y) : 0,
          steil = hoehe ? Math.hypot(hoehe(x + d, y) - h, hoehe(x, y + d) - h) / d : 0;
        B.k[i] = wildnis(nn + h, steil || 0, 0.6 * rausch(x / 700, y / 700) + 0.4 * rausch(x / 210 + 5, y / 210));
      }
    }
    const U = paket && paket.umgebung;
    if (!U || halb > 600) return;
    for (const d of U.flaechen || [])
      if (d.umriss && PAKET[d.art]) flaeche(B, [d.umriss, ...(d.loecher || [])], K[PAKET[d.art]]);
    for (const d of U.wasser || [])
      d.umriss ? flaeche(B, [d.umriss], K.wasser) : linie(B, d.linie, d.breite || 1.5, K.wasser);
    for (const d of U.wege || []) linie(B, d.linie, d.breite || 2, /asphalt|beton|pflaster|platten/.test(d.belag || '') ? K.strasse : K.weg);
    for (const d of U.haeuser || []) {
      const P = d.grundriss || d.umriss;
      if (P) flaeche(B, [P], K.dach, Math.floor(wuerfel(Math.round(P[0][0]), Math.round(P[0][1]), 5) * 7.99));
    }
  }
  return { hole, lege, packe, QUELLEN };
})();
