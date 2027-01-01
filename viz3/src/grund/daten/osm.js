// ===================== planer: what OpenStreetMap knows around a place (OSM, pure) =====================
// One question to Overpass, everything in it at once: ways, water, hedges, fences, walls, trees, areas, houses, in the form of the packet (grund_schema.js).
//   await OSM.hole({ ort: { lat, lon } }, { netz: NETZ.mach(…), radius = 120, meldung(text, share 0 … 1), haeuser = false (true: nobody else has them, so say so) })
//       → { dinge: [weg, wasser, hecke, zaun, mauer, baum, strauch, flaeche …], haeuser: [haus …], quelle: { was, von, lizenz, stand, link }, hinweise, unbekannt }
//       Both servers are often busy: they are asked in three rounds, so this may take a minute (DATEN shows the rest meanwhile). Then: empty lists, quelle null, one
//       sentence in hinweise. Giving up (NETZ.Fehler, art 'abbruch') is passed on.
//   OSM.frage(ort, radius) → the question        OSM.lies(answer, ort, radius) → the same as hole, without a net
// Metres around ort, to the cm; lines and areas are cut to the square of radius + 10 m (one line may become two), houses stay whole and count by their middle.
// Every thing: quelle 'osm', sicher 0 … 1. Holes of an area or a house: loecher. What OSM does not say is a usual value with a mark beside it: breiteGeschaetzt,
// belagGeschaetzt, hoeheGeschaetzt, for trees geschaetzt; trees made up along a drawn row: reihe: true, sicher 0.5.
// unbekannt: { 'key=value': how often } of the words this module does not know yet.
// Pitfalls:
// – A box finds only what has an edge in it. The forest or the field that holds all of it comes through is_in, and therefore the box is written at each line of the
//   question and not in its head, where it would cut off is_in as well.
// – Overpass answers 200 also when it gave up half way: it then says so in `remark`.
// – Old maps put streams on layer −1 along their whole length: water is hidden only by tunnel, ways also by their layer.
// – No names of people: only the tags read here get in, and a name only for ways and water.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { MISCH } from './misch.js';
export const OSM = (() => {
  // servers that websites may ask (the big one, overpass-api.de, is for mappers only: https://wiki.openstreetmap.org/wiki/Overpass_API, read 27.12.2026)
  const SERVER = ['https://overpass.private.coffee/api/interpreter', 'https://ovp.dresel.systems/api/interpreter'],
    WARTE = [10000, 15000], // both busy: so long (ms) until the next round – they ask for ten seconds
    QUELLE = { was: 'Bäume, Hecken, Zäune, Wege', von: '© OpenStreetMap-Mitwirkende', lizenz: 'ODbL 1.0' },
    LINK = 'https://www.openstreetmap.org/copyright';
  const { laenge, abstand, duenn } = GBFORM,
    zahl = Number.isFinite,
    r2 = v => Math.round(v * 100) / 100 + 0; // (+ 0: never −0)

  // ---------------- its words and ours ----------------
  // { ours: 'theirs theirs …' } → Map(theirs → ours); '' = known, and nothing for a garden
  const um = o => new Map(Object.entries(o).flatMap(([wir, sie]) => sie.split(/\s+/).map(s => [s, wir])));
  // highway, railway: kind, usual width (m) and surface
  const WEG = new Map(
    `motorway strasse 11.5 asphalt, motorway_link strasse 6 asphalt, trunk strasse 8.5 asphalt, trunk_link strasse 6 asphalt,
    primary strasse 7.5 asphalt, primary_link strasse 5.5 asphalt, secondary strasse 6.5 asphalt, secondary_link strasse 5 asphalt,
    tertiary strasse 6 asphalt, tertiary_link strasse 5 asphalt, unclassified strasse 5 asphalt, residential strasse 5 asphalt,
    living_street strasse 4.5 pflaster, road strasse 5 asphalt, busway strasse 6.5 asphalt, service fahrweg 3.5 asphalt, track fahrweg 3 kies,
    pedestrian weg 5 pflaster, footway weg 1.6 pflaster, platform weg 2.5 pflaster, cycleway radweg 2 asphalt, path pfad 1 erde,
    bridleway pfad 2 erde, steps treppe 1.5 platten, rail gleis 3 kies, light_rail gleis 3 kies, narrow_gauge gleis 2.2 kies, tram gleis 2.6 kies,
    miniature gleis 0.8 kies, preserved gleis 3 kies, disused gleis 3 kies`
      .split(',')
      .map(z => z.trim().split(' '))
      .map(([k, art, b, belag]) => [k, [art, +b, belag]])
  );
  // known, and nothing to draw
  for (const k of `proposed construction corridor elevator services rest_area escape emergency_bay bus_stop crossing raceway via_ferrata
    ladder no razed abandoned dismantled`.split(/\s+/))
    WEG.set(k, '');
  const GLEISE = [...WEG].filter(([, z]) => z[0] === 'gleis').map(([k]) => k),
    BELAG = um({
      asphalt: 'asphalt paved concrete chipseal metal tartan',
      pflaster: 'paving_stones sett cobblestone unhewn_cobblestone cobblestone:flattened bricks brick',
      platten: 'concrete:plates concrete:lanes stepping_stones stone rock',
      kies: 'gravel fine_gravel compacted pebblestone unpaved crushed_limestone shells',
      erde: 'ground dirt earth mud soil clay sand woodchips',
      gras: 'grass grass_paver',
      holz: 'wood boardwalk',
    }),
    SPUR = um({ asphalt: 'grade1', kies: 'grade2 grade3', erde: 'grade4', gras: 'grade5' }),
    LINIE = um({
      fluss: 'river tidal_channel',
      bach: 'stream',
      graben: 'ditch drain',
      kanal: 'canal',
      '': 'riverbank dock dam weir lock_gate waterfall rapids fairway boatyard fuel pressurised derelict_canal sluice_gate turning_point',
    }),
    BREIT = { fluss: 12, bach: 1.5, graben: 1, kanal: 8 },
    WASSER = um({
      teich: 'pond',
      see: 'lake reservoir lagoon oxbow',
      fluss: 'river',
      bach: 'stream',
      kanal: 'canal lock',
      graben: 'ditch drain moat',
      becken: 'basin pool fountain reflecting_pool wastewater',
    }),
    // the ground: key → value → art of a flaeche ('wasser': see WASSER)
    FLAECHE = {
      natural: um({ wasser: 'water', wald: 'wood', gehoelz: 'scrub shrubbery', heide: 'heath', wiese: 'grassland', sand: 'sand beach dune', moor: 'wetland' }), // prettier-ignore
      landuse: um({
        wald: 'forest',
        wiese: 'meadow',
        rasen: 'grass village_green recreation_ground',
        acker: 'farmland',
        obst: 'orchard',
        wein: 'vineyard',
        garten: 'allotments flowerbed plant_nursery',
        friedhof: 'cemetery',
        wasser: 'basin reservoir',
      }),
      leisure: um({ garten: 'garden', park: 'park', spielplatz: 'playground', sportplatz: 'pitch', wasser: 'swimming_pool' }), // prettier-ignore
      amenity: um({ parkplatz: 'parking', friedhof: 'grave_yard', wasser: 'fountain' }),
      waterway: um({ wasser: 'riverbank dock' }),
    },
    NASS = { reedbed: 'schilf', wet_meadow: 'wiese' },
    LAUB = um({ laub: 'broadleaved deciduous', nadel: 'needleleaved coniferous', misch: 'mixed' }),
    ZAUN = um({
      draht: 'chain_link wire barbed_wire electric wire_mesh chain chicken_wire',
      metall: 'railing metal bars metal_bars iron steel corrugated_metal sheet_metal',
      koppel: 'split_rail roundpole',
      bretter: 'planks',
      flecht: 'wattle',
      holz: 'wood bamboo',
      latten: 'picket lattice slats',
      '': 'pole concrete stone brick plastic panel glass hedge temporary',
    }),
    MAUER = um({
      trocken: 'dry_stone',
      stein: 'stone gabion natural_stone sandstone limestone granite castle_wall',
      beton: 'concrete noise_barrier flood_wall seawall jersey_barrier',
      ziegel: 'brick bricks',
      '': 'plaster wood metal block retaining_wall',
    }),
    SCHRANKE = um({
      hecke: 'hedge',
      zaun: 'fence guard_rail',
      mauer: 'wall city_wall retaining_wall',
      '': 'kerb gate lift_gate swing_gate sliding_gate hampshire_gate kissing_gate entrance bollard block chain log stile ditch cable_barrier cycle_barrier jersey_barrier handrail rope debris yes',
    }),
    // building: use, in the words of the official buildings (haeuser.js)
    HAUS = um({
      wohnhaus: 'house detached semidetached_house terrace residential apartments bungalow semi villa',
      wohnheim: 'dormitory',
      bauernhaus: 'farm',
      ferienhaus: 'static_caravan',
      gartenhaus: 'allotment_house summer_house',
      garage: 'garage garages',
      parkhaus: 'parking',
      carport: 'carport',
      schuppen: 'shed boathouse outbuilding',
      huette: 'hut cabin',
      gewaechshaus: 'greenhouse',
      scheune: 'barn farm_auxiliary',
      stall: 'stable cowshed sty livestock',
      kirche: 'church cathedral mosque synagogue temple monastery',
      kapelle: 'chapel',
      schule: 'school university college',
      kindergarten: 'kindergarten',
      klinik: 'hospital',
      oeffentlich: 'public civic government museum',
      feuerwehr: 'fire_station',
      bahnhof: 'train_station',
      schloss: 'palace castle',
      gewerbe: 'commercial',
      buero: 'office',
      laden: 'retail supermarket kiosk',
      gasthaus: 'hotel',
      halle: 'industrial warehouse hangar manufacture',
      sporthalle: 'sports_hall sports_centre',
      technik: 'service transformer_tower',
      turm: 'tower water_tower bell_tower',
      schornstein: 'chimney',
      silo: 'silo storage_tank',
      tribuene: 'grandstand',
      ueberdachung: 'roof',
      '': 'yes ruins',
    }),
    KEIN_HAUS = ['no', 'construction', 'proposed', 'demolished', 'razed'],
    DACH = um({
      flach: 'flat',
      pult: 'skillion lean_to',
      sattel: 'gabled saltbox',
      walm: 'hipped side_hipped',
      krueppelwalm: 'half-hipped side_half-hipped',
      zelt: 'pyramidal',
      mansard: 'mansard gambrel',
      rund: 'dome onion round cone',
      unbekannt: 'many',
    }),
    // genus (or genus and species) → our name
    GATTUNG = new Map(
      `tilia linde, quercus eiche, acer ahorn, aesculus kastanie, betula birke, fagus buche, fraxinus esche, platanus platane, picea fichte, pinus kiefer,
      abies tanne, larix laerche, malus apfel, pyrus birne, prunus kirsche, prunus domestica pflaume, prunus cerasifera pflaume, prunus persica pfirsich,
      prunus armeniaca aprikose, prunus spinosa schlehe, prunus laurocerasus kirschlorbeer, juglans walnuss, salix weide, populus pappel, carpinus hainbuche,
      robinia robinie, taxus eibe, thuja thuja, sorbus eberesche, ulmus ulme, alnus erle, corylus hasel, castanea esskastanie, ficus feige, morus maulbeere, crataegus weissdorn,
      ginkgo ginkgo, liquidambar amberbaum, magnolia magnolie, gleditsia gleditschie, catalpa trompetenbaum, ailanthus goetterbaum, liriodendron tulpenbaum,
      sequoiadendron mammutbaum, metasequoia urweltmammutbaum, pseudotsuga douglasie, cedrus zeder, juniperus wacholder, chamaecyparis scheinzypresse,
      ilex stechpalme, cornus hartriegel, sambucus holunder, syringa flieder, amelanchier felsenbirne, cydonia quitte, morus maulbeere, celtis zuergelbaum,
      paulownia blauglockenbaum, ligustrum liguster, buxus buchs, forsythia forsythie, rhododendron rhododendron, rosa rose`
        .split(',')
        .map(z => /^(.+) (\S+)$/.exec(z.trim()).slice(1))
    ),
    // German names are compounds with the kind at their end: our own names, and others for the same
    DEUTSCH = new Map([
      ...[...GATTUNG.values()].map(a => [a, a]),
      ...um({
        hainbuche: 'weissbuche',
        birne: 'birnbaum',
        kirsche: 'kirschbaum',
        walnuss: 'nussbaum',
        eberesche: 'vogelbeere mehlbeere elsbeere',
        esskastanie: 'edelkastanie marone',
        pflaume: 'zwetschge zwetsche mirabelle',
        kiefer: 'foehre',
        buchs: 'buchsbaum',
      }),
    ]);
  function deutsch(name) {
    const n = name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z]/g, ''); // prettier-ignore
    let best = [0, 0];
    for (const [w, art] of DEUTSCH) {
      const ende = n.lastIndexOf(w) + w.length;
      if (n.includes(w) && (ende > best[0] || (ende === best[0] && w.length > best[1]))) best = [ende, w.length, art];
    }
    return best[2];
  }
  // "3.5", "3,5 m", "350 cm", "12 ft" → metres between min and max, else undefined
  function meter(v, min, max) {
    const m = /(\d+(?:[.,]\d+)?)\s*(cm|mm|km|ft|')?/.exec(v || ''),
      x = m ? parseFloat(m[1].replace(',', '.')) * ({ cm: 0.01, mm: 0.001, km: 1000, ft: 0.3048, "'": 0.3048 }[m[2]] || 1) : NaN; // prettier-ignore
    return x >= min && x <= max ? r2(x) : undefined;
  }

  // „135“ or „SE“ → degrees from north
  function himmel(v) {
    const s = String(v ?? '').trim(),
      k = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ').indexOf(s.toUpperCase());
    return k >= 0 ? k * 22.5 : /^\d+(\.\d+)?$/.test(s) && +s <= 360 ? +s % 360 : undefined;
  }

  // ---------------- the question ----------------
  function frage(ort, radius = 120) {
    const R = radius + 10,
      E = [-R, R].flatMap(x => [-R, R].map(y => GRUNDGEO.grad(ort, x, y))),
      ende = (f, i) => f(...E.map(p => p[i])).toFixed(6),
      B = `(${ende(Math.min, 1)},${ende(Math.min, 0)},${ende(Math.max, 1)},${ende(Math.max, 0)})`,
      aus = (k, L) => `[${k}~"^(${[...L].join('|')})$"]`,
      M = 'rel[type=multipolygon]',
      grund = ['natural', 'landuse', 'leisure', 'amenity'].map(k => aus(k, FLAECHE[k].keys()));
    return [
      // (a server that is busy lets in what needs at most half of what it has left: 64 MB are plenty for a few gardens, unsaid it would be 512)
      '[out:json][timeout:20][maxsize:67108864];',
      `is_in(${(+ort.lat).toFixed(6)},${(+ort.lon).toFixed(6)})->.h;`,
      '(',
      `node[natural~"^(tree|shrub)$"]${B};`,
      ...['[natural=tree_row]', '[highway]', aus('railway', GLEISE), '[waterway]', '[barrier][barrier!=kerb]', '[man_made=bridge]', '[building]'].map(f => `way${f}${B};`), // prettier-ignore
      ...['[highway]', '[waterway]', '[building]', '[barrier=hedge]'].map(f => `${M}${f}${B};`),
      ...grund.flatMap(f => [`way${f}${B};`, `${M}${f}${B};`, `way(pivot.h)${f};`, `rel(pivot.h)[type=multipolygon]${f};`]), // prettier-ignore
      ');',
      'out geom qt;',
    ].join('\n');
  }

  // ---------------- the answer ----------------
  // open pieces joined end to end: closed rings, the first point not repeated. What stays open is left out
  function ringe(stuecke) {
    const R = [],
      offen = stuecke.filter(s => s.length > 1).map(s => s.slice()),
      gleich = (a, b) => a.lat === b.lat && a.lon === b.lon,
      ende = s => s[s.length - 1];
    while (offen.length) {
      const r = offen.shift();
      for (;;) {
        if (gleich(r[0], ende(r))) {
          if (r.length > 3) R.push(r.slice(0, -1));
          break;
        }
        const i = offen.findIndex(s => gleich(s[0], ende(r)) || gleich(ende(s), ende(r)));
        if (i < 0) break;
        const [s] = offen.splice(i, 1);
        if (!gleich(s[0], ende(r))) s.reverse();
        for (const p of s.slice(1)) r.push(p);
      }
    }
    return R;
  }
  // a long narrow outline → { linie, breite }: from tip to tip, half way between its long sides; null where it is too wide for a hedge
  function mitte(P0) {
    const U = laenge(P0, true),
      A = GBFORM.inhalt(P0),
      b = (U / 2 - Math.sqrt(Math.max(0, (U * U) / 4 - 4 * A))) / 2; // (a strip of this girth and area is so wide)
    if (b > 4 || U / 2 < 4 * b) return null;
    const P = [...P0, P0[0]],
      s = P.map((_, i) => laenge(P.slice(0, i + 1))),
      bei = m0 => {
        const m = ((m0 % U) + U) % U,
          i = Math.max(1, s.findIndex(v => v >= m)), // prettier-ignore
          t = (m - s[i - 1]) / (s[i] - s[i - 1] || 1);
        return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t];
      },
      weit = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]),
      // round a tip a hedge's width to both sides is a short way across, along a side it is twice as far
      spitzen = s.flatMap((v, i) => (i ? [s[i - 1], (v + s[i - 1]) / 2] : [])).filter(m => weit(bei(m - b), bei(m + b)) < 1.6 * b); // prettier-ignore
    let best = Infinity,
      wo = null;
    for (const a of spitzen)
      for (const z of spitzen) {
        const l = (z - a + U) % U;
        if (l < 0.35 * U || l > 0.65 * U) continue;
        let d = 0;
        for (let i = 1; i < 16; i++) d += weit(bei(a + (l * i) / 16), bei(a - ((U - l) * i) / 16));
        if (d < best) [best, wo] = [d, [a, l]];
      }
    if (!wo) return null;
    const n = Math.ceil(U / 2),
      L = Array.from({ length: n + 1 }, (_, i) => {
        const p = bei(wo[0] + (wo[1] * i) / n),
          q = bei(wo[0] - ((U - wo[1]) * i) / n);
        return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      }),
      linie = duenn(L, 0.2);
    return { linie, breite: r2(A / laenge(linie)) };
  }

  function lies(antwort, ort, radius = 120) {
    const R = radius + 10,
      quadrat = [
        [-R, -R],
        [R, -R],
        [R, R],
        [-R, R],
      ],
      innen = (x, y) => R - Math.max(Math.abs(x), Math.abs(y)),
      dinge = [],
      haeuser = [],
      unbekannt = {},
      orte = L => (Array.isArray(L) ? L : []).filter(p => p && zahl(p.lat) && zahl(p.lon)),
      m = p => GRUNDGEO.meter(ort, p.lon, p.lat),
      // to the cm, without the same point twice (zu: an outline, its last point is not the first again)
      rund = (L, zu) =>
        L.map(p => p.map(r2)).filter((p, i, A) => {
          const q = A[i + 1] || (zu ? A[0] : [NaN]);
          return p[0] !== q[0] || p[1] !== q[1];
        }),
      dazu = (sicher, d) => {
        for (const k in d) if (d[k] === undefined) delete d[k];
        dinge.push(Object.assign(d, { quelle: 'osm', sicher }));
        return d;
      };
    const neu = (k, a) => {
      const n = (k + '=' + a).slice(0, 60);
      unbekannt[n] = (unbekannt[n] || 0) + 1;
    };
    // our word for a value; '' and undefined: none. What we have never heard of is counted
    const wort = (tafel, k, v) => {
      if (!v) return undefined;
      const a = String(v).split(';')[0].trim().toLowerCase();
      if (!tafel.has(a)) neu(k, a);
      return tafel.get(a) || undefined;
    };
    const art = t => {
      const latein = ['species', 'taxon', 'genus'].filter(k => t[k]).map(k => String(t[k]).toLowerCase().replace(/×/g, ' ').trim().split(/\s+/)); // prettier-ignore
      for (const w of latein) {
        const a = GATTUNG.get(w.slice(0, 2).join(' ')) || GATTUNG.get(w[0]);
        if (a) return a;
      }
      for (const k of ['species:de', 'taxon:de', 'genus:de', 'species', 'taxon']) {
        const a = t[k] && deutsch(String(t[k]));
        if (a) return a;
      }
      if (latein.length) neu('genus', latein[0][0]);
      return undefined;
    };
    const oder = (wert, sonst, marke) => (wert === undefined ? [sonst, { [marke]: true }] : [wert, {}]);
    // the pieces of a line inside the square
    const linien = L =>
      L.length > 1 ? MISCH.teile(L, innen).filter(t => t.innen).map(t => rund(t.linie)).filter(l => l.length > 1 && laenge(l) > 0.3) : []; // prettier-ignore
    // the outlines of a closed way or a multipolygon, whole: [{ umriss, loecher? } …]
    function umrisse(e) {
      if (e.type === 'way') return ringe([orte(e.geometry)]).map(r => ({ umriss: r.map(m) }));
      const teil = (Array.isArray(e.members) ? e.members : []).filter(g => g && g.type === 'way'),
        von = rolle =>
          ringe(teil.filter(g => (g.role || 'outer') === rolle).map(g => orte(g.geometry))).map(r => r.map(m)),
        L = von('inner');
      return von('outer').map(umriss => {
        const loecher = L.filter(l => l.some(p => abstand(umriss, p[0], p[1]) > 0.01));
        return loecher.length ? { umriss, loecher } : { umriss };
      });
    }
    const richtig = P => (GRUND.inhalt(P) < 0 ? P.slice().reverse() : P),
      ganz = g => ({ umriss: rund(richtig(g.umriss), true), ...(g.loecher && { loecher: g.loecher.map(l => rund(richtig(l), true)) }) }), // prettier-ignore
      // … and cut to the square
      flaechen = e => umrisse(e).flatMap(g => MISCH.schnitt(g, quadrat).map(s => [ganz(s), GBFORM.inhalt(g.umriss)])).filter(([s]) => GBFORM.inhalt(s.umriss) > 0.3); // prettier-ignore

    const verdeckt = t => (t.tunnel && !['no', 'building_passage'].includes(t.tunnel)) || t.location === 'underground',
      drinnen = t => verdeckt(t) || parseFloat(t.layer) < 0 || t.indoor === 'yes' || ['indoor', 'roof'].includes(t.location); // prettier-ignore

    // ---------------- trees and shrubs ----------------
    function baum(q, t, mehr) {
      const strauch = t.natural === 'shrub',
        k = meter(t.diameter_crown, 0.3, strauch ? 20 : 45),
        h = meter(t.height, 0.3, strauch ? 12 : 70),
        // (a young tree whose height is known has no crown of seven metres)
        krone = k ?? (strauch ? 1.8 : h ? Math.min(7, r2(h / 1.35)) : 7),
        nadel = { laub: 'laubbaum', nadel: 'nadelbaum' }[wort(LAUB, 'leaf_type', t.leaf_type)];
      return dazu(0.9, {
        typ: strauch ? 'strauch' : 'baum',
        x: r2(q[0]),
        y: r2(q[1]),
        krone,
        hoehe: h ?? (strauch ? 1.8 : r2(1.35 * krone)),
        art: art(t) || (strauch ? undefined : nadel),
        geschaetzt: k && h ? undefined : true,
        ...mehr,
      });
    }
    const stehen = new Map(); // drawn trees by their place
    function reihe(e, t) {
      const L = orte(e.geometry),
        da = L.map(p => stehen.get(p.lat + ' ' + p.lon)).filter(Boolean);
      if (da.length) {
        for (const b of da) if (!b.art && art(t)) b.art = art(t);
        return;
      }
      if (L.length < 2) return;
      const P = L.map(m),
        G = laenge(P),
        n = Math.max(1, Math.round(G / 9));
      for (let i = 0, j = 1, weg = 0; i <= n; i++) {
        const s = (G * i) / n;
        let l = laenge([P[j - 1], P[j]]);
        while (j < P.length - 1 && weg + l < s) {
          weg += l;
          j++;
          l = laenge([P[j - 1], P[j]]);
        }
        const u = Math.min(1, (s - weg) / (l || 1)),
          q = [0, 1].map(c => P[j - 1][c] + (P[j][c] - P[j - 1][c]) * u);
        if (innen(...q) >= 0) baum(q, t, { reihe: true }).sicher = 0.5;
      }
    }

    // ---------------- ways ----------------
    function weg(e, t, k) {
      const z = wort(WEG, k, t[k]);
      if (!z || drinnen(t) || [t.footway, t.cycleway, t.path].some(v => v === 'crossing' || v === 'traffic_island'))
        return;
      let [was, b, grund] = z;
      if (t.service === 'driveway') [b, grund] = [3, 'pflaster'];
      if (k === 'highway' && t[k] === 'path') {
        // (the blue signs of Germany: ways built for bicycles and for walking)
        if (t.bicycle === 'designated') [was, b, grund] = ['radweg', 2.5, 'asphalt'];
        else if (t.foot === 'designated') [was, b, grund] = ['weg', 1.6, 'kies'];
      }
      if (was === 'strasse' && +t.lanes > 0) b = Math.max(3.5, 3 * +t.lanes);
      const gleis = was === 'gleis',
        gemessen = gleis ? undefined : (meter(t.width, 0.3, 60) ?? meter(t.est_width, 0.3, 60)),
        [breite, mb] = oder(gemessen, b, 'breiteGeschaetzt'),
        stoff = gleis ? undefined : wort(BELAG, 'surface', t.surface) || wort(SPUR, 'tracktype', t.tracktype),
        [belag, ms] = oder(stoff, grund, 'belagGeschaetzt'),
        mehr = { name: t.name, bruecke: t.bridge && t.bridge !== 'no' ? true : undefined };
      if (e.type === 'relation' || (t.area === 'yes' && !gleis))
        for (const [s] of flaechen(e)) dazu(0.9, { typ: 'weg', art: 'platz', ...s, belag, ...ms, ...mehr });
      else for (const linie of linien(orte(e.geometry).map(m))) dazu(0.9, { typ: 'weg', art: was, linie, breite, ...mb, belag, ...ms, ...mehr }); // prettier-ignore
    }

    // ---------------- water, areas ----------------
    // (a basin where the rain seeps away is a hollow in the grass most of the year)
    const trocken = t => t.intermittent === 'yes' || t.seasonal === 'yes' || ['infiltration', 'detention'].includes(t.basin) || undefined; // prettier-ignore
    function bach(e, t) {
      const was = wort(LINIE, 'waterway', t.waterway);
      if (!was || verdeckt(t) || t.covered === 'yes') return;
      const [breite, mb] = oder(
        meter(t.width, 0.1, 200) ?? meter(t.est_width, 0.1, 200),
        BREIT[was],
        'breiteGeschaetzt'
      );
      for (const linie of linien(orte(e.geometry).map(m)))
        dazu(0.9, { typ: 'wasser', art: was, linie, breite, ...mb, name: t.name, trocken: trocken(t) });
    }
    function flaeche(e, t) {
      const k = Object.keys(FLAECHE).find(q => FLAECHE[q].has(t[q]));
      if (!k || t.building) return;
      let was = FLAECHE[k].get(t[k]);
      if (was === 'wasser') {
        if (drinnen({ ...t, layer: k === 'leisure' ? t.layer : 0 })) return;
        const sonst = { leisure: 'becken', amenity: 'becken', waterway: t.waterway === 'dock' ? 'becken' : 'fluss' },
          wie = wort(WASSER, 'water', t.water) || sonst[k] || { basin: 'becken', reservoir: 'see' }[t.landuse];
        for (const [s, gross] of flaechen(e)) dazu(0.9, { typ: 'wasser', art: wie || (gross < 5000 ? 'teich' : 'see'), ...s, name: t.name, trocken: trocken(t) }); // prettier-ignore
        return;
      }
      if (was === 'parkplatz' && (drinnen(t) || !['surface', 'street_side', 'lane', undefined].includes(t.parking)))
        return;
      if (was === 'moor') was = NASS[t.wetland] || was;
      const holz = ['wald', 'gehoelz'].includes(was) ? wort(LAUB, 'leaf_type', t.leaf_type || t.wood) : undefined;
      for (const [s] of flaechen(e)) dazu(0.85, { typ: 'flaeche', art: was, ...s, holz });
    }

    // ---------------- hedges, fences, walls ----------------
    function schranke(e, t) {
      const typ = wort(SCHRANKE, 'barrier', t.barrier);
      if (!typ || drinnen(t)) return;
      const [hoehe, mh] = oder(meter(t.height, 0.1, 30), typ === 'hecke' ? 1.7 : 1.2, 'hoeheGeschaetzt'),
        gemessen = meter(t.width, 0.05, typ === 'hecke' ? 6 : t.barrier === 'city_wall' ? 8 : 3); // (wider: a slip of whoever drew it)
      if (typ === 'hecke') {
        const mehr = { hoehe, ...mh, art: art(t) };
        if (e.type === 'relation' || t.area === 'yes') {
          for (const g of umrisse(e)) {
            const s = g.loecher ? null : mitte(g.umriss);
            if (s) for (const linie of linien(s.linie)) dazu(0.85, { typ, linie, breite: s.breite, ...mehr });
            else for (const q of MISCH.schnitt(g, quadrat)) dazu(0.85, { typ: 'flaeche', art: 'gehoelz', ...ganz(q) });
          }
          return;
        }
        const [breite, mb] = oder(gemessen, 1, 'breiteGeschaetzt');
        for (const linie of linien(orte(e.geometry).map(m))) dazu(0.85, { typ, linie, breite, ...mb, ...mehr });
        return;
      }
      if (e.type === 'relation') return;
      const zaun = typ === 'zaun',
        [breite, mb] = zaun ? [undefined, {}] : oder(gemessen, t.barrier === 'city_wall' ? 1 : 0.35, 'breiteGeschaetzt'), // prettier-ignore
        was = zaun
          ? t.barrier === 'guard_rail'
            ? 'metall'
            : wort(ZAUN, 'fence_type', t.fence_type) || wort(ZAUN, 'material', t.material)
          : t.barrier === 'retaining_wall' || t.wall === 'retaining_wall'
            ? 'stuetzmauer'
            : wort(MAUER, 'wall', t.wall) || wort(MAUER, 'material', t.material);
      for (const linie of linien(orte(e.geometry).map(m)))
        dazu(0.85, { typ, linie, hoehe, ...mh, breite, ...mb, art: was });
    }

    // ---------------- houses ----------------
    function haus(e, t) {
      if (KEIN_HAUS.includes(t.building) || verdeckt(t) || parseFloat(t.layer) < 0) return;
      const mehr = {
          funktion: wort(HAUS, 'building', t.building),
          hoehe: meter(t.height, 1, 250),
          geschosse: meter(t['building:levels'], 0.5, 80),
          dach: wort(DACH, 'roof:shape', t['roof:shape']),
          dachhoehe: meter(t['roof:height'], 0.2, 60),
          quer: t['roof:orientation'] === 'across' || undefined,
        },
        // the way the water runs off: straight across the ridge
        ab = himmel(t['roof:direction']);
      if (ab !== undefined && mehr.dach) mehr.az = mehr.dach === 'pult' ? (ab + 270) % 360 : (ab + 90) % 180;
      const L = umrisse(e).map(ganz).filter(g => g.umriss.length > 2 && GBFORM.inhalt(g.umriss) > 1 && innen(...GBFORM.mitte(g.umriss)) >= 0); // prettier-ignore
      for (const { umriss, loecher } of L) {
        const h = { typ: 'haus', grundriss: umriss, loecher, ...mehr, quelle: 'osm', sicher: 0.9 };
        for (const k in h) if (h[k] === undefined) delete h[k];
        haeuser.push(h);
      }
    }

    const E = (Array.isArray(antwort && antwort.elements) ? antwort.elements : []).filter(e => e && e.tags);
    for (const e of E)
      if (e.type === 'node' && ['tree', 'shrub'].includes(e.tags.natural) && zahl(e.lat) && zahl(e.lon)) {
        const q = m(e);
        if (innen(...q) >= 0) stehen.set(e.lat + ' ' + e.lon, baum(q, e.tags));
      }
    for (const e of E) {
      const t = e.tags;
      if (e.type !== 'way' && e.type !== 'relation') continue;
      try {
        if (t.natural === 'tree_row') reihe(e, t);
        if (t.highway) weg(e, t, 'highway');
        if (GLEISE.includes(t.railway)) weg(e, t, 'railway');
        if (t.waterway && e.type === 'way') bach(e, t);
        if (t.barrier) schranke(e, t);
        if (t.building) haus(e, t);
        flaeche(e, t);
      } catch (x) {
        neu('unlesbar', e.type); // (one bad element does not cost the rest)
      }
    }
    // a bridge drawn with its outline gives its width to the one way that runs over it
    for (const e of E.filter(q => q.tags.man_made === 'bridge' && q.type === 'way'))
      for (const { umriss } of umrisse(e).filter(g => g.umriss.every(p => innen(...p) > 0))) {
        const f = (x, y) => abstand(umriss, x, y),
          L = dinge.filter(d => d.bruecke && d.linie).map(d => [d, MISCH.teile(d.linie, f).reduce((s, q) => s + (q.innen ? laenge(q.linie) : 0), 0)]).filter(q => q[1] > 1); // prettier-ignore
        if (L.length !== 1 || !L[0][0].breiteGeschaetzt) continue;
        L[0][0].breite = r2(Math.min(30, Math.max(0.6, GBFORM.inhalt(umriss) / L[0][1])));
        delete L[0][0].breiteGeschaetzt;
      }
    const stand = String((antwort && antwort.osm3s && antwort.osm3s.timestamp_osm_base) || '').slice(0, 10);
    return { dinge, haeuser, quelle: { ...QUELLE, stand, link: LINK }, hinweise: [], unbekannt };
  }

  // ---------------- asking ----------------
  const gut = a => !!a && Array.isArray(a.elements) && !/error|timed out/i.test(a.remark || '');
  async function hole({ ort }, { netz, radius = 120, haeuser = false, meldung = () => {} } = {}) {
    const o = {
      koerper: 'data=' + encodeURIComponent(frage(ort, radius)),
      kopf: { 'Content-Type': 'application/x-www-form-urlencoded' },
      zeit: 25000, // (the server itself gives up after 20 s)
      versuche: 1,
    };
    let antwort = null;
    const t0 = performance.now(),
      rufe = 1 / (SERVER.length * (WARTE.length + 1));
    for (let runde = 0; !gut(antwort); runde++) {
      if (runde) {
        if (runde > WARTE.length || performance.now() - t0 > 60000) break;
        meldung(T('OpenStreetMap ist gerade voll, gleich versuche ich es noch einmal …'), runde * SERVER.length * rufe);
        await netz.pause(WARTE[runde - 1]);
      }
      for (const [i, url] of SERVER.entries()) {
        meldung(i || runde ? T('Das dauert etwas länger, ich versuche es noch einmal …') : T('Bäume, Hecken und Wege suchen …'), (runde * SERVER.length + i) * rufe); // prettier-ignore
        try {
          antwort = await netz.hole(url, 'json', o);
        } catch (e) {
          if (e && e.art === 'abbruch') throw e;
          antwort = null;
        }
        if (gut(antwort)) break;
      }
    }
    meldung(T('Bäume, Hecken und Wege: fertig'), 1);
    if (gut(antwort)) {
      const r = lies(antwort, ort, radius);
      if (haeuser) r.quelle.was = 'Häuser, ' + r.quelle.was;
      return r;
    }
    const hinweis = haeuser
      ? T('Häuser, Bäume, Hecken, Zäune und Wege aus OpenStreetMap ließen sich gerade nicht laden: Versuch es später noch einmal oder zeichne sie selbst ein.') // prettier-ignore
      : T('Bäume, Hecken, Zäune und Wege aus OpenStreetMap ließen sich gerade nicht laden: Versuch es später noch einmal oder zeichne sie selbst ein.'); // prettier-ignore
    return { dinge: [], haeuser: [], quelle: null, hinweise: [hinweis], unbekannt: {} };
  }
  return { hole, frage, lies, SERVER };
})();
