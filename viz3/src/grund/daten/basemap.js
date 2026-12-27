// ===================== planer: the official map of Germany as things of a garden (BASEMAP, pure) =====================
// basemap.de Web Vektor of the BKG: ways, water, hedges, fences, walls, trees and areas of all states in one model, as vector tiles (mvt.js). Its layers and classes:
// https://basemap.de/data/produkte/web_vektor/meta/bm_web_vektor_datenmodell.html
//   await BASEMAP.hole({ ort: { lat, lon } }, { netz, radius = 120, meldung(text, share), stand }) → {
//     dinge:    [weg | wasser | hecke | zaun | mauer | baum | flaeche …] as grund_schema.js wants them, in metres around ort, cut to the square of radius + 10 m
//     adressen: [{ x, y, strasse, hausnummer, ort }],     umrisse: [{ grundriss, funktion, hoehe? }]: houses, never cut: each whose middle lies in the square
//     quelle, hinweise: [German], unbekannt: { 'Vegetationsflaeche/Palmenhain': 2 }: classes this module does not know yet }
// What the map says not and is guessed here is marked on the thing: breiteGeschaetzt, belagGeschaetzt, hoeheGeschaetzt, geschaetzt (a tree's size); sicher falls to 0.6 with a guessed
// width, 0.5 for the trees of a row. More fields: art, name, bruecke, trocken (no water all year), holz: 'laub' | 'nadel' | 'misch', loecher: [ring …] (from 20 m² on, clockwise).
// Pitfalls: a tile shows its neighbours' edge, too, so each is cut to itself and what crossed the border is sewn together again – by equal properties and ends that meet; where both
// tiles tell a thing's properties differently it stays in two. A road's area (flaeche, art strasse) and its axis (weg) both come. Netz trouble never throws, only giving up (art
// 'abbruch') does.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { GRUNDGEO } from '../grund_geo.js';
import { MVT } from './mvt.js';
export const BASEMAP = (() => {
  const ADRESSE = 'https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/',
    Z = 15, // the finest there is: some 770 m a tile, 19 cm a unit
    U = 4096, // units along a tile
    WEIT = 1e9,
    { fuss, kasten, laenge, drin, duenn } = GBFORM,
    { inhalt, r2 } = GRUND;
  const abst = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
    auf = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    zahl = v => (Number.isFinite((v = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v)) ? v : 0),
    // names are compared by their letters alone: „Straßenverkehr“ = strassenverkehr, verkehrs_linie = Verkehrslinie
    norm = s =>
      String(s ?? '')
        .normalize('NFC')
        .toLowerCase()
        .replace(/[äöüß]/g, c => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c])
        .replace(/[^a-z0-9]/g, ''),
    tafel = o => new Map(Object.entries(o).flatMap(([k, v]) => k.split('|').map(n => [norm(n), v])));

  // ---------------- the classes of the data model; null: known, but nothing to see or to say here ----------------
  // [art, width, surface] where the map gives none
  const WEGE = tafel({
    Bundesautobahn: ['strasse', 11, 'asphalt'], // (each carriageway)
    Bundesstraße: ['strasse', 7.5, 'asphalt'],
    'Landesstraße, Staatsstraße': ['strasse', 6.5, 'asphalt'],
    Kreisstraße: ['strasse', 6, 'asphalt'],
    'Gemeindestraße|Sonstige öffentliche Straße': ['strasse', 5, 'asphalt'],
    'Nicht öffentliche Straße': ['fahrweg', 4, 'asphalt'],
    Hauptwirtschaftsweg: ['fahrweg', 3.5, 'asphalt'],
    'Wirtschaftsweg|Furt': ['fahrweg', 3, 'kies'],
    Fußweg: ['weg', 2, 'kies'],
    'Rad- und Fußweg|Radweg|Skaterstrecke': ['radweg', 2, 'asphalt'],
    Reitweg: ['pfad', 2, 'erde'],
    'Weg, Pfad, Steig|(Kletter-)Steig im Gebirge': ['pfad', 1, 'erde'],
    'Eisenbahn|Gleis|S-Bahn|Güterverkehr|Personenverkehr': ['gleis', 1.5, 'kies'],
    'Museumsbahn|Zahnradbahn|Standseilbahn|Bahn im Freizeitpark': ['gleis', 1.5, 'kies'],
    'Straßenbahn|Stadtbahn': ['gleis', 1.5, 'asphalt'],
    'U-Bahn|Magnetschwebebahn|Schwebebahn|Seilbahn, Bergbahn|Luftseilbahn, Großkabinenbahn|Kabinenbahn, Umlaufseilbahn|Materialseilbahn|Sessellift|Ski-, Schlepplift':
      null,
    'Autofährverkehr|Personenfährverkehr|Linienverkehr|Startbahn, Landebahn|Zurollbahn, Taxiway': null,
  });
  const BELAG = tafel({
    'Bitumen, Asphalt': 'asphalt',
    Beton: 'platten',
    'Gestein, zerkleinert|Leicht befestigt': 'kies',
    'Gras, Rasen': 'gras',
    Unbefestigt: 'erde',
  });
  const BAECHE = tafel({
    'Gewässerachse|Wasserfall|Genäherte Mittellinie in Gewässern|Genäherte Mittellinie in stehenden Gewässern': 'bach',
    Kanal: 'kanal',
    'Fiktive Verbindung in Fließgewässern|Fiktive Verbindung in Seen und Teichen|Gewässerstationierungsachse der WSV|Sickerstrecke':
      null,
  });
  const GEWAESSER = tafel({
    'See|Baggersee|Stausee|Quelle': 'teich', // (a large one: see)
    'Meer|Watt': 'see',
    'Fliessgewässer|Flussmündungstrichter|Priel|Stromschnelle|Wasserfall': 'fluss', // (a narrow one: bach)
    Kanal: 'kanal',
    'Hafenbecken|Speicherbecken': 'becken',
    Sandbank: 'sand',
  });
  const LINIEN = tafel({
    Hecke: 'hecke',
    Knick: 'knick',
    'Baumreihe, Laubholz': 'laubbaum',
    'Baumreihe, Nadelholz': 'nadelbaum',
    'Baumreihe, Laub- und Nadelholz': 'laubbaum nadelbaum',
    Zaun: 'zaun',
    Mauer: 'mauer',
    'Stützmauer|Spundwand|Ufermauer, Kaimauer': 'stuetzmauer',
    Treppe: 'treppe',
    'Steg|Anleger': 'steg',
    'Schneise|Brücke|Drehbrücke|Hebebrücke|Hängebrücke|Mehrstöckige Brücke|Pontonbrücke|Zugbrücke|Hochbahn, Hochstraße|Durchfahrt|Tunnelportal|Schutzgalerie, Einhausung':
      null,
    'Düker|Fischtreppe|Hafendamm, Mole|Klärbecken|Lahnung|Schleuse|Schleusenkammer|Schöpfwerk|Sicherheitstor|Siel|Sperrwerk|Staudamm|Staumauer|Uferbefestigung':
      null,
    'Verschlussbauwerk|Wassertunnel, Wasserstollen, Druckstollen|Wehr|Wellenbrecher, Buhne|Gradierwerk|Kran|Rennbahn, Laufbahn, Geläuf|Sprungschanze (Anlauf)':
      null,
    'Zuschauertribüne, überdacht|Zuschauertribüne, nicht überdacht': null,
  });
  const BAEUME = tafel({ Laubbaum: 'laubbaum', Nadelbaum: 'nadelbaum' });
  // what the ground is there, and the leaves of a wood. The many kinds of land use that say nothing about the ground are null
  const FLAECHEN = tafel({
    Strassenverkehr: 'strasse',
    'Parkplatz|Rastplatz|Raststätte, Autohof|Caravan-, Wohnmobilstellplatz': 'parkplatz',
    'Platz|Marktplatz|Festplatz|Fußgängerzone|Busbahnhof': 'platz',
    Wald: 'wald',
    Laubholz: 'wald laub',
    Nadelholz: 'wald nadel',
    'Laub- und Nadelholz': 'wald misch',
    'Gehölz|Gebüsch|Bewuchs, Gehölz|Hecke|Baumschule': 'gehoelz',
    'Baumbestand, Laubholz|Kurzumtriebsplantage': 'gehoelz laub',
    'Baumbestand, Nadelholz|Weihnachtsbaumkultur': 'gehoelz nadel',
    'Baumbestand, Laub- und Nadelholz': 'gehoelz misch',
    'Grünland|Gras|Brachland|Salzweide|Schneise|Golf': 'wiese',
    'Landwirtschaft|Hopfen|Spargel': 'acker',
    'Streuobst|Streuobstwiese|Streuobstacker|Obst- und Nussplantage': 'obst',
    Rebfläche: 'wein',
    Heide: 'heide',
    'Moor|Sumpf': 'moor',
    'Röhricht, Schilf': 'schilf',
    Sand: 'sand',
    'Steine, Schotter|Geröll|Fels': 'schotter',
    'Garten|Kleingarten|Gartenbauland|Gärtnerei': 'garten',
    'Grünanlage|Park|Siedlungsgrünfläche|Botanischer Garten': 'park',
    'Friedhof|Parkfriedhof': 'friedhof',
    'Spielplatz, Bolzplatz': 'spielplatz',
    'Bahnhof|Bahnverkehr|Haltepunkt|Haltestelle|Flugverkehr|Hubschrauberlandeplatz|Internationaler Flughafen|Regionalflughafen|Segelfluggelände|Sonderflughafen':
      null,
    'Sonderlandeplatz|Verkehrslandeplatz|Wasserlandeplatz|Startbahn, Landebahn|Zurollbahn, Taxiway|Vorfeld|Schiffsverkehr|Eis, Firn|Vegetationslose Fläche':
      null,
    'Vegetationsmerkmal|Siedlungsfläche|Wohnbaufläche|Wohnen und Betrieb|Fläche gemischter Nutzung|Fläche besonderer funktionaler Prägung|Industrie und Gewerbe':
      null,
    'Handel|Handel und Dienstleistung|Beherbergung|Ausstellung, Messe|Bildung und Wissenschaft|Forschung und Entwicklung|Gesundheit, Kur|Kultur|Soziales':
      null,
    'Regierung und Verwaltung|Religiöse Einrichtung|Sicherheit und Ordnung|Medien und Kommunikation|Öffentliche Zwecke|Vergnügung|Logistik und Transport|Lagerfläche':
      null,
    'Fahrzeugbau|Maschinenbau|Technik, Elektrik, Elektronik|Werft|Raffinerie|Tankstelle|Bergbau|Tagebau, Grube, Steinbruch|Halde|Förderanlage|Entsorgung':
      null,
    'Abfallbehandlungsanlage|Deponie (oberirdisch)|Deponie (untertägig)|Kläranlage, Klärwerk|Versorgungsanlage|Gaswerk|Heizwerk|Kraftwerk|Wasserwerk|Umspannstation':
      null,
    'Funk- und Fernmeldeanlage|Gebäude- und Freifläche Land- und Forstwirtschaft|Forstwirtschaftliche Betriebsfläche|Fischereiwirtschaftsfläche':
      null,
    'Landwirtschaftliche Betriebsfläche|Landwirtschaftliche Betriebsfläche für Tierhaltung|Landwirtschaftliche Betriebsfläche für Tierhaltung und pflanzliche Produktion':
      null,
    'Erholungsfläche|Sport-, Freizeit-, und Erholungsfläche|Sportanlage|Freizeitanlage|Freizeitpark|Freilichtbühne|Freilichtmuseum|Autokino, Freilichtkino|Zoo':
      null,
    'Safaripark, Wildpark|Campingplatz|Wochenendplatz|Wochenend- und Ferienhausfläche|Go-Kart-Bahn|Hundeübungsplatz|Kletteranlage|Modellfluggelände|Reitsport':
      null,
    'Gelände für Luftsportgeräte|Schwimmen|Tennis|Verkehrsübungsplatz, Testgelände, Fahrsicherheit': null,
  });

  // ---------------- lines and areas, cut to a box K = [x0, x1, y0, y1] ----------------
  // a line → its pieces inside (what runs along the far edges belongs to the neighbour)
  function schnitt(L, K) {
    const aus = [];
    let T = null;
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1],
        b = L[i];
      let von = 0,
        bis = 1;
      [a[0] - K[0], K[1] - a[0], a[1] - K[2], K[3] - a[1]].forEach((q, k) => {
        const d = (b[k >> 1] - a[k >> 1]) * (k % 2 ? 1 : -1);
        if (d < 0) von = Math.max(von, q / d);
        else if (d > 0) bis = Math.min(bis, q / d);
        else if (q < 0 || (k % 2 && q === 0)) bis = -1;
      });
      if (von >= bis) {
        T = null;
        continue;
      }
      if (!T || von > 0) aus.push((T = [von ? auf(a, b, von) : a]));
      T.push(bis < 1 ? auf(a, b, bis) : b);
      if (bis < 1) T = null;
    }
    return aus;
  }
  // a ring (Sutherland–Hodgman). Its parts stay tied together along the edge of the box, and a hole there lies on it with a side of its own: entwirre() sees to that
  const zelle = (P, K) =>
    K.reduce((P, g, k) => {
      const c = k >> 1,
        s = k % 2 ? -1 : 1;
      return P.flatMap((a, i) => {
        const b = P[(i + 1) % P.length],
          da = (a[c] - g) * s,
          db = (b[c] - g) * s,
          Q = da >= 0 ? [a] : [];
        if (da >= 0 !== db >= 0) {
          const p = auf(a, b, da / (da - db));
          p[c] = g;
          Q.push(p);
        }
        return Q;
      });
    }, P);
  // Areas are rings with their land all on the same side, outlines one way round and holes the other. As a chain of edges { p: start, nach: the next } they are taken apart and joined:
  // on the line where coordinate c is g, two edges that run there and back over each other by more than tol trade their ends, until none do. What is left there is the border of the
  // area alone – parts that only hung together come apart, a hole becomes a notch, and the two sides of the border of a tile grow together
  const kette = R => R.map(p => ({ p })).map((e, i, E) => Object.assign(e, { nach: E[(i + 1) % E.length] }));
  function entwirre(E, c, g, tol) {
    const S = E.filter(e => e.p[c] === g && e.nach.p[c] === g);
    for (let i = 1; i < S.length; i++)
      for (let j = 0; j < i; j++) {
        const e = S[i],
          f = S[j],
          [a, b, u, v] = [e.p, e.nach.p, f.p, f.nach.p].map(p => p[1 - c]),
          doppelt = Math.min(Math.max(a, b), Math.max(u, v)) - Math.max(Math.min(a, b), Math.min(u, v));
        if ((b - a) * (v - u) >= 0 || doppelt <= tol) continue;
        [e.nach, f.nach] = [f.nach, e.nach];
        i = j - 1; // (j is another edge now: look at it again)
        break;
      }
  }
  const ringe = E =>
    E.map(e => {
      const R = [];
      for (; !e.da; e = e.nach) {
        e.da = true;
        R.push(e.p);
      }
      return R;
    }).filter(R => R.length > 2);
  // rings in metres, outlines counter-clockwise and holes clockwise → areas { P, loecher }: each hole goes to the smallest outline around it
  function ordnen(R) {
    const A = R.filter(r => inhalt(r) > 0)
      .sort((a, b) => inhalt(a) - inhalt(b))
      .map(P => ({ P, loecher: [] }));
    for (const l of R) {
      if (inhalt(l) >= 0) continue;
      // a point just inside the hole, beside its longest edge
      const [d, a, b] = l
          .map((a, i) => [abst(a, l[(i + 1) % l.length]), a, l[(i + 1) % l.length]])
          .reduce((x, y) => (y[0] > x[0] ? y : x)),
        m = auf(a, b, 0.5),
        um = A.find(f => drin(f.P, m[0] + ((b[1] - a[1]) / d) * 0.01, m[1] - ((b[0] - a[0]) / d) * 0.01));
      if (um) um.loecher.push(l);
    }
    return A;
  }
  // neighbours closer than 5 cm are one point; whole centimetres
  function sauber(P, zu) {
    const A = [];
    for (const p of P) {
      const q = [r2(p[0]) + 0, r2(p[1]) + 0]; // (+ 0: no −0)
      if (!A.length || abst(A[A.length - 1], q) >= 0.05) A.push(q);
    }
    while (zu && A.length > 1 && abst(A[0], A[A.length - 1]) < 0.05) A.pop();
    return A;
  }
  // a line as the things carry it: few points, cut to the square Q
  const stuecke = (L, Q) =>
    schnitt(duenn(L, 0.1), Q)
      .map(T => sauber(T))
      .filter(T => T.length > 1);
  // … and an area: its parts in the square, holes from 20 m² on
  function gebiet({ P, loecher }, Q) {
    const E = [P, ...loecher].flatMap(r => kette(zelle(r, Q)));
    Q.forEach((g, k) => entwirre(E, k >> 1, g, 0.01));
    return ordnen(ringe(E).map(r => sauber(r, true)))
      .filter(a => inhalt(a.P) >= 1)
      .map(a => {
        const L = a.loecher.filter(l => -inhalt(l) >= 20);
        return { umriss: a.P, loecher: L.length ? L : undefined };
      });
  }
  // the pieces of a line outside the areas F
  function trocken(L, F) {
    const R = F.flatMap(f => [f.umriss, ...(f.loecher || [])]),
      nass = p => F.some(f => [f.umriss, ...(f.loecher || [])].every((r, i) => drin(r, p[0], p[1]) === !i)),
      aus = [];
    let T = null;
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1],
        b = L[i],
        u = [b[0] - a[0], b[1] - a[1]],
        S = [0, 1];
      for (const r of R)
        r.forEach((c, k) => {
          const d = r[(k + 1) % r.length],
            v = [d[0] - c[0], d[1] - c[1]],
            w = [c[0] - a[0], c[1] - a[1]],
            n = u[0] * v[1] - u[1] * v[0],
            s = (w[0] * v[1] - w[1] * v[0]) / n,
            t = (w[0] * u[1] - w[1] * u[0]) / n;
          if (s > 0 && s < 1 && t >= 0 && t <= 1) S.push(s);
        });
      S.sort((x, y) => x - y);
      for (let k = 1; k < S.length; k++) {
        if (nass(auf(a, b, (S[k - 1] + S[k]) / 2))) T = null;
        else {
          if (!T) aus.push((T = [auf(a, b, S[k - 1])]));
          T.push(auf(a, b, S[k]));
        }
      }
    }
    return aus.map(t => sauber(t)).filter(t => laenge(t) > 1);
  }

  // ---------------- sewing together what the border of a tile cut, in the common grid of all tiles: units from the north west corner of the first one, y down ----------------
  const NAH = 2.5, // ends this near are the same (units, some 0.5 m)
    GERADE = 1.6; // a line runs straight through a point this far off it (0.3 m): that was only the border
  // lines, points [x, y, tile] where they end on its border: joined end to end where two tiles meet
  function linien(T) {
    const ende = (s, z) => s[z ? s.length - 1 : 0],
      WIE = [[1, 0], [0, 1], [1, 1], [0, 0]]; // prettier-ignore
    for (let i = 0; i < T.length; i++)
      for (let weiter = true; weiter;) {
        let best = NAH,
          wer = null;
        for (let j = i + 1; j < T.length; j++)
          for (const [u, v] of WIE) {
            const a = ende(T[i], u),
              b = ende(T[j], v);
            if (!a[2] || !b[2] || a[2] === b[2] || abst(a, b) >= best) continue;
            best = abst(a, b);
            wer = [j, u, v];
          }
        weiter = !!wer;
        if (!wer) continue;
        const [j, u, v] = wer;
        let A = T[i],
          B = T.splice(j, 1)[0];
        if (!u && v) [A, B] = [B, A];
        else if (!u) A = A.slice().reverse();
        else if (v) B = B.slice().reverse();
        const m = auf(A[A.length - 1], B[0], 0.5),
          gerade = fuss(m, A[A.length - 2], B[1]).d < GERADE;
        T[i] = [...A.slice(0, -1), ...(gerade ? [] : [m]), ...B.slice(1)];
      }
    return T;
  }
  // areas, each its rings, cut to their tiles: rings again over all borders of the block of w × h tiles
  function flaechen(T, w, h) {
    const grenzen = [
        ...Array.from({ length: w - 1 }, (_, i) => [0, (i + 1) * U]),
        ...Array.from({ length: h - 1 }, (_, i) => [1, (i + 1) * U]),
      ],
      rand = p => grenzen.some(([c, g]) => p[c] === g),
      amRand = R => R.some(r => r.some(rand)),
      E = T.filter(amRand).flat().flatMap(kette);
    for (const [c, g] of grenzen) entwirre(E, c, g, NAH);
    const genaeht = ringe(E);
    for (const P of genaeht)
      for (let i = P.length - 1; i >= 0 && P.length > 3; i--)
        if (rand(P[i]) && fuss(P[i], P[(i || P.length) - 1], P[(i + 1) % P.length]).d < GERADE) P.splice(i, 1);
    return [...T.filter(R => !amRand(R)), genaeht];
  }

  // ---------------- a class and its properties → things; undefined: a class nobody knows ----------------
  const rein = o => Object.fromEntries(Object.entries(o).filter(e => e[1] !== undefined)),
    ja = v => (v ? true : undefined),
    text = v => (v === undefined || v === '' ? undefined : String(v));
  function weg(k, w, { L }, { Q }) {
    const A = WEGE.get(k);
    if (!A) return A;
    const bau = norm(w.bauwerk),
      zone = norm(w.funktion) === 'fussgaengerzone',
      art = bau === 'treppe' ? 'treppe' : zone ? 'weg' : A[0],
      breite = r2(zahl(w.breite)),
      belag = BELAG.get(norm(w.oberflaeche)),
      zuFuss = ['weg', 'pfad', 'treppe'].includes(art);
    let rat = zone ? 'pflaster' : bau === 'treppe' ? 'platten' : bau === 'steg' ? 'holz' : A[2];
    if (norm(w.oberflaeche) === 'befestigt') rat = zuFuss ? 'pflaster' : 'asphalt';
    return stuecke(L, Q).map(linie => ({
      typ: 'weg',
      art,
      linie,
      breite: breite || A[1],
      belag: belag || rat,
      name: text(w.name),
      bruecke: ja(/bruecke|hochbahn|^steg/.test(bau)),
      breiteGeschaetzt: ja(!breite),
      belagGeschaetzt: ja(!belag),
      sicher: breite ? 0.9 : 0.6,
    }));
  }
  const versiegt = w => ja(/nichtstaendig|trocken/.test(norm(w.merkmal)));
  function gewaesser(k, w, s, H) {
    const A = GEWAESSER.get(k);
    if (!A) return A;
    const G = gebiet(s, H.Q);
    if (A === 'sand') return G.map(g => ({ typ: 'flaeche', art: A, ...g, sicher: 0.9 }));
    const gross = (zahl(w.flaeche) || inhalt(s.P)) >= 2000,
      schmal = (2 * inhalt(s.P)) / GRUND.umfang(s.P) < 6; // (of something long: its width)
    H.wasser.push(...G);
    return G.map(g => ({
      typ: 'wasser',
      art: A === 'teich' && gross ? 'see' : A === 'fluss' && schmal ? 'bach' : A,
      ...g,
      name: text(w.name),
      trocken: versiegt(w) || ja(k === 'watt'),
      sicher: 0.9,
    }));
  }
  function bach(k, w, { L }, { Q, wasser }) {
    const A = BAECHE.get(k);
    if (!A) return A;
    const breite = r2(zahl(w.breite)),
      name = text(w.name),
      leer = versiegt(w),
      art =
        A === 'kanal' || /kanal/i.test(name)
          ? 'kanal'
          : /graben/i.test(name) || (leer && !name)
            ? 'graben'
            : breite >= 8
              ? 'fluss'
              : 'bach';
    return stuecke(L, Q)
      .flatMap(T => trocken(T, wasser))
      .map(linie => ({
        typ: 'wasser',
        art,
        linie,
        breite: breite || (A === 'kanal' ? 4 : 1.5),
        name,
        trocken: leer,
        breiteGeschaetzt: ja(!breite),
        sicher: breite ? 0.9 : 0.6,
      }));
  }
  const baum = (art, p, sicher) => ({ typ: 'baum', art, x: r2(p[0]) + 0, y: r2(p[1]) + 0, krone: 8, hoehe: 11, geschaetzt: true, sicher }); // prettier-ignore
  const innen = (p, K) => p[0] >= K[0] && p[0] < K[1] && p[1] >= K[2] && p[1] < K[3];
  // a row of trees: one every 9 m, the first half a step in
  function reihe(L, arten) {
    const G = laenge(L),
      aus = [];
    let i = 1,
      weit = 0;
    for (let s = Math.min(4.5, G / 2); s < G; s += 9) {
      while (i < L.length - 1 && weit + abst(L[i - 1], L[i]) < s) weit += abst(L[i - 1], L[i++]);
      aus.push(baum(arten[aus.length % arten.length], auf(L[i - 1], L[i], (s - weit) / abst(L[i - 1], L[i])), 0.5));
    }
    return aus;
  }
  function strich(k, w, { L }, { Q }) {
    const A = LINIEN.get(k);
    if (!A) return A;
    if (/baum/.test(A)) return reihe(sauber(duenn(L, 0.1)), A.split(' ')).filter(b => innen([b.x, b.y], Q));
    const b = r2(zahl(w.breite)),
      h = r2(zahl(w.hoehe)),
      breiteGeschaetzt = ja(!b),
      hoeheGeschaetzt = ja(!h),
      sicher = b ? 0.9 : 0.6;
    const wie = {
      hecke: { typ: 'hecke', breite: b || 1.2, hoehe: 1.8, breiteGeschaetzt, hoeheGeschaetzt: true, sicher },
      knick: { typ: 'hecke', art: 'knick', breite: b || 3, hoehe: 4, breiteGeschaetzt, hoeheGeschaetzt: true, sicher },
      zaun: { typ: 'zaun', hoehe: h || 1.2, hoeheGeschaetzt, sicher: 0.9 },
      mauer: { typ: 'mauer', breite: 0.4, hoehe: h || (/laerm/.test(norm(w.funktion)) ? 3 : 1.5), hoeheGeschaetzt, sicher: 0.9 }, // prettier-ignore
      treppe: { typ: 'weg', art: 'treppe', breite: b || 1.5, belag: 'platten', breiteGeschaetzt, belagGeschaetzt: true, sicher }, // prettier-ignore
      steg: { typ: 'weg', art: 'weg', breite: b || 1.5, belag: 'holz', bruecke: true, breiteGeschaetzt, belagGeschaetzt: true, sicher }, // prettier-ignore
    };
    wie.stuetzmauer = { ...wie.mauer, art: 'stuetzmauer' };
    return stuecke(L, Q).map(linie => ({ ...wie[A], linie }));
  }
  function flaeche(k, w, s, { Q }) {
    const A = FLAECHEN.get(k);
    // (what goes with a road or a railway – verges, yards – is neither)
    if (!A || /^(begleit|betriebs)flaeche/.test(norm(w.funktion))) return A && [];
    const [art, holz] = A.split(' '),
      belag = BELAG.get(norm(w.oberflaeche));
    return gebiet(s, Q).map(g => ({ typ: 'flaeche', art, ...g, holz, belag, sicher: 0.9 }));
  }
  function einzelbaum(k, w, { p }, { Q }) {
    const A = BAEUME.get(k);
    return A && (innen(p, Q) ? [baum(A, p, 0.9)] : []);
  }
  function haus(k, w, { P }, { Q, umrisse }) {
    if (innen(GBFORM.mitte(P), Q))
      umrisse.push(
        rein({ grundriss: sauber(P, true), funktion: text(w.klasse), hoehe: r2(zahl(w.hoehe)) || undefined })
      );
    return [];
  }
  function tuer(k, w, { p }, { Q, adressen }) {
    if (innen(p, Q) && (w.strasse || w.hausnummer))
      adressen.push({
        x: r2(p[0]) + 0,
        y: r2(p[1]) + 0,
        strasse: text(w.strasse) || '',
        hausnummer: text(w.hausnummer) || '',
        ort: text(w.ort) || text(w.ortsteil) || '',
      });
    return [];
  }
  // the layers, in the order the things come (areas of water before their axes); the end of the name tells the form
  const EBENEN = new Map([
    ['verkehrslinie', weg],
    ['gewaesserflaeche', gewaesser],
    ['gewaesserlinie', bach],
    ['vegetationslinie', strich],
    ['barrierenlinie', strich],
    ['bauwerkslinie', strich],
    ['vegetationspunkt', einzelbaum],
    ['verkehrsflaeche', flaeche],
    ['vegetationsflaeche', flaeche],
    ['siedlungsflaeche', flaeche],
    ['gebaeudeflaeche', haus],
    ['adresse', tuer],
  ]);
  const FORM = e => (/linie$/.test(e) ? 'linie' : /flaeche$/.test(e) ? 'flaeche' : 'punkt'),
    // under the ground, not built yet, given up
    unsichtbar = w =>
      zahl(w.ebene) < 0 ||
      /tunnel|durchlass|dueker/.test(norm(w.bauwerk)) ||
      /imbau|ausserbetrieb/.test(norm(w.zustand));

  // ---------------- tiles → things ----------------
  // the square of ± R metres in tiles: [x0, x1, y0, y1]
  const inKacheln = (ort, R) =>
    kasten([[-R, -R], [R, -R], [R, R], [-R, R]].map(p => GRUNDGEO.kachel(Z, ...GRUNDGEO.grad(ort, p[0], p[1])))); // prettier-ignore
  function lies(ort, R, kacheln) {
    const [x0, x1, y0, y1] = inKacheln(ort, R).map(Math.floor),
      weit = inKacheln(ort, R + 40).map((v, k) => (v - (k < 2 ? x0 : y0)) * U), // (a little more, so that what is sewn together is whole)
      meter = p => GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(Z, x0 + p[0] / U, y0 + p[1] / U)),
      nahe = P => {
        const k = kasten(P);
        return k[0] <= weit[1] && k[1] >= weit[0] && k[2] <= weit[3] && k[3] >= weit[2];
      },
      S = new Map(); // what belongs to the same layer and has the same properties
    kacheln.forEach(({ X, Y, ebenen }, nr) => {
      const x = X - x0,
        y = Y - y0,
        // a tile ends where the next one asked for begins
        K = [x ? x * U : -WEIT, X < x1 ? (x + 1) * U : WEIT, y ? y * U : -WEIT, Y < y1 ? (y + 1) * U : WEIT],
        ende = p => (K.some((g, k) => Math.abs(p[k >> 1] - g) < 1e-6) ? [p[0], p[1], nr + 1] : p);
      for (const [name, { umfang, dinge }] of Object.entries(ebenen)) {
        const e = norm(name),
          gitter = p => [(x + p[0] / umfang) * U, (y + p[1] / umfang) * U];
        for (const d of dinge) {
          if (d.art !== FORM(e)) continue;
          let T;
          if (d.art === 'punkt') T = d.geo.map(gitter).filter(p => nahe([p]) && innen(p, K));
          else if (d.art === 'linie')
            T = d.geo
              .map(L => L.map(gitter))
              .filter(nahe)
              .flatMap(L => schnitt(L, K))
              .map(L => [ende(L[0]), ...L.slice(1, -1), ende(L[L.length - 1])]);
          else
            T = d.geo
              .map(f => [f.aussen, ...f.loecher].map(r => r.map(gitter)))
              .filter(f => nahe(f[0]))
              // (a tile that turns its rings the other way round)
              .map(f => f.map(r => zelle(inhalt(f[0]) < 0 ? r.slice().reverse() : r, K)));
          if (!T.length) continue;
          const w = Object.fromEntries(Object.entries(d.werte).map(([k, v]) => [norm(k), v])),
            k = e + JSON.stringify(Object.entries(w).sort());
          if (!S.has(k)) S.set(k, { e, name, w, T: [] });
          for (const t of T) S.get(k).T.push(t);
        }
      }
    });
    const aus = { dinge: [], adressen: [], umrisse: [], unbekannt: {} },
      H = { ...aus, wasser: [], Q: [-R, R, -R, R] },
      rang = [...EBENEN.keys()],
      schon = new Set();
    for (const { e, name, w, T } of [...S.values()].sort((a, b) => rang.indexOf(a.e) - rang.indexOf(b.e))) {
      if (unsichtbar(w)) continue;
      const form = FORM(e),
        stueck =
          form === 'punkt'
            ? T.map(p => ({ p: meter(p) }))
            : form === 'linie'
              ? linien(T).map(L => ({ L: L.map(meter) }))
              : flaechen(T, x1 - x0 + 1, y1 - y0 + 1).flatMap(R => ordnen(R.map(r => r.map(meter).reverse()))); // (y up: the other way round)
      for (const s of stueck) {
        const D = EBENEN.get(e)(norm(w.klasse), w, s, H);
        for (const d of D || []) {
          const k = JSON.stringify([d.typ, d.art, d.linie, d.umriss, d.x, d.y]);
          if (!schon.has(k)) aus.dinge.push(rein({ ...d, quelle: 'basemap' }));
          schon.add(k); // (a road with two numbers comes twice)
        }
        if (D === undefined && (s.p ? innen(s.p, H.Q) : (s.L ? stuecke(s.L, H.Q) : gebiet(s, H.Q)).length)) {
          const k = `${name}/${text(w.klasse) || '?'}`;
          aus.unbekannt[k] = (aus.unbekannt[k] || 0) + 1;
        }
      }
    }
    return aus;
  }
  async function hole(
    { ort },
    { netz, radius = 120, meldung = () => {}, stand = String(new Date().getFullYear()) } = {}
  ) {
    const R = radius + 10,
      [x0, x1, y0, y1] = inKacheln(ort, R).map(Math.floor),
      K = [];
    for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) K.push({ X, Y });
    let fertig = 0,
      fehlt = 0;
    const sag = () => meldung(T('Ich hole die amtliche Karte …'), fertig / K.length);
    sag();
    await Promise.all(
      K.map(async k => {
        try {
          const b = await netz.hole(`${ADRESSE}${Z}/${k.X}/${k.Y}.pbf`, 'bytes');
          if (b) k.ebenen = MVT.lies(await MVT.auf(b), n => EBENEN.has(norm(n)));
        } catch (e) {
          if (e && e.art === 'abbruch') throw e;
          fehlt++;
        }
        fertig++;
        sag();
      })
    );
    const da = K.filter(k => k.ebenen),
      hinweise = [];
    if (fehlt === K.length)
      hinweise.push(T('Die amtliche Karte ist gerade nicht erreichbar. Wege, Hecken und Zäune kannst du selbst einzeichnen.')); // prettier-ignore
    else if (fehlt)
      hinweise.push(T('Ein Teil der amtlichen Karte fehlt gerade. Was dort liegt, kannst du selbst einzeichnen.'));
    else if (!da.length)
      hinweise.push(T('Für diesen Ort gibt es keine amtliche Karte. Wege, Hecken und Zäune kannst du selbst einzeichnen.')); // prettier-ignore
    return {
      ...lies(ort, R, da),
      quelle: {
        was: 'Wege, Gewässer, Hecken, Zäune',
        von: '© GeoBasis-DE / BKG',
        lizenz: 'CC BY 4.0',
        stand,
        link: 'https://basemap.de',
      },
      hinweise,
    };
  }
  return { hole };
})();
