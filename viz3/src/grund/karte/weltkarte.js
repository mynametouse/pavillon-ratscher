// ===================== planer, map: the map of the world (WELTKARTE) =====================
// The map of Germany (basemap.de) ends at the border. Beyond it the planner draws one itself, from the vector tiles of OpenStreetMap that OpenFreeMap gives away without a key: houses,
// streets, ways, woods and water, in the colours of the German one, so that both meet at the border without a seam. On it a property is outlined where no country gives its photo or parcels away.
//   const W = WELTKARTE.baue({ holen, leinwand })       W.lage → a layer for karte.js, the lowest: nothing is asked for a tile that lies in Germany
//   W.hole(z, x, y) → Promise of the tile's things (ordne), each tile once      W.da(z, x, y) → the same if it is here, else null: for the names (namen.js)
//   pure:  WELTKARTE.ordne(MVT.lies(…)) → { flaechen: [{ art, kasten, P }], linien: [{ art, stufe, kasten, L, … }], orte, strassen, nummern }      in units of the tile, 0 … 4096
//          WELTKARTE.fenster(z, x, y) → { z, x, y, n, ix, iy }      the tile of the data (never finer than 14) and which window of n × n in it
//          WELTKARTE.male(ctx, things, { z, x, y }, px)      draws one tile of px × px pixels
//          WELTKARTE.namen(things, z, x, y, 'de') → { orte: [{ w, text, art, rang }], strassen: [{ P: [w …], text }], nummern: [{ w, text }] }      w: [0 … 1, 0 … 1] of the world
// The tiles follow the schema of OpenMapTiles (openmaptiles.org/schema). The address of the tiles changes with every new state of the map: it is read from the service's own description first.
// Terms (openfreemap.org/tos): free, without a key, for pages like this one; its tiles are not collected. The sources stand on the map. Why no aerial photo of the world: docs/planer/karte.md
import { GRUNDGEO } from '../grund_geo.js';
import { MVT } from '../daten/mvt.js';
import { LAND } from './laender.js';
export const WELTKARTE = (() => {
  const HER = 'https://tiles.openfreemap.org/planet',
    STUFE = 14, // the finest tiles there are, 2.4 km at the equator, drawn to about half a metre
    PX = 512,
    ERDE = 40075016.7;
  const EBENEN = new Set(['water', 'waterway', 'landcover', 'landuse', 'building', 'transportation', 'transportation_name', 'housenumber', 'place', 'boundary', 'aeroway', 'water_name', 'park']); // prettier-ignore

  // ---------------- out of a tile: what is drawn, by our own names ----------------
  const LANDNUTZUNG = { residential: 'ort', suburb: 'ort', neighbourhood: 'ort', quarter: 'ort', commercial: 'ort', retail: 'ort', industrial: 'ort', garages: 'ort', railway: 'ort', bus_station: 'ort', cemetery: 'friedhof', pitch: 'platz', track: 'platz', playground: 'platz', stadium: 'platz', school: 'schule', university: 'schule', college: 'schule', kindergarten: 'schule', library: 'schule', hospital: 'schule', quarry: 'fels' }, // prettier-ignore
    BODEN = { wood: 'wald', grass: 'gras', farmland: null, sand: 'sand', ice: 'eis', rock: 'fels', wetland: 'feucht' },
    // the order areas are painted in
    REIHE = ['ort', 'schule', 'fels', 'sand', 'gras', 'feucht', 'friedhof', 'platz', 'wald', 'eis', 'wasser', 'becken', 'rollfeld', 'pflaster', 'haus'], // prettier-ignore
    // streets: how wide they are (m), how wide at least on the picture at zoom 7, 10, 13, 16 (px), their colour and that of their rim
    GRAU = '#a9a6ad',
    STRASSE = [
      { m: 3.2, px: [0, 0, 0.6, 2.6], farbe: '#fff', rand: GRAU }, // 0: drives, service ways
      { m: 5.2, px: [0, 0.4, 1.3, 4.6], farbe: '#fff', rand: GRAU }, // 1: small streets
      { m: 6.4, px: [0, 0.7, 2, 5.6], farbe: '#fff', rand: GRAU }, // 2: tertiary
      { m: 7.2, px: [0.3, 1.1, 2.6, 6.2], farbe: '#fff286', rand: '#bfae45' }, // 3: secondary
      { m: 8, px: [0.7, 1.6, 3.2, 7], farbe: '#ffd06a', rand: '#c0963a' }, // 4: primary
      { m: 9, px: [1, 2.2, 3.8, 8], farbe: '#ffbe62', rand: '#bd8230' }, // 5: trunk
      { m: 10.5, px: [1.4, 2.8, 4.6, 9], farbe: '#6f9fee', rand: '#3c69bd' }, // 6: motorway
    ],
    KLASSE = { service: 0, busway: 0, raceway: 1, minor: 1, unclassified: 1, tertiary: 2, secondary: 3, primary: 4, trunk: 5, motorway: 6 }; // prettier-ignore
  const kastenVon = P => {
    const k = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of P) {
      if (x < k[0]) k[0] = x;
      if (y < k[1]) k[1] = y;
      if (x > k[2]) k[2] = x;
      if (y > k[3]) k[3] = y;
    }
    return k;
  };
  function ordne(E) {
    const K = { flaechen: [], linien: [], orte: [], strassen: [], nummern: [] },
      dinge = n => (E[n] ? E[n].dinge.map(d => ({ ...d, w: d.werte, f: 4096 / E[n].umfang })) : []),
      ring = (R, f) => (f === 1 ? R : R.map(p => [p[0] * f, p[1] * f])),
      flaeche = (art, d) => {
        if (art && d.art === 'flaeche') for (const g of d.geo) K.flaechen.push({ art, kasten: kastenVon(ring(g.aussen, d.f)), P: [g.aussen, ...g.loecher].map(R => ring(R, d.f)) }); // prettier-ignore
      },
      linie = (was, d) => {
        if (d.art === 'linie') for (const L of d.geo) K.linien.push({ ...was, kasten: kastenVon(ring(L, d.f)), L: ring(L, d.f) }); // prettier-ignore
      };
    for (const d of dinge('landuse')) flaeche(LANDNUTZUNG[d.w.class], d);
    for (const d of dinge('landcover')) flaeche(BODEN[d.w.class], d);
    for (const d of dinge('water')) flaeche(d.w.class === 'swimming_pool' ? 'becken' : 'wasser', d);
    for (const d of dinge('aeroway')) (flaeche('rollfeld', d), linie({ art: 'rollbahn', breit: d.w.class === 'runway' ? 40 : 14 }, d)); // prettier-ignore
    for (const d of dinge('waterway')) linie({ art: d.w.brunnel === 'tunnel' ? 'rohr' : /river|canal/.test(d.w.class) ? 'fluss' : 'bach' }, d); // prettier-ignore
    for (const d of dinge('boundary')) if (!d.w.maritime && d.w.admin_level <= 4) linie({ art: d.w.admin_level <= 2 ? 'grenze' : 'landesgrenze' }, d); // prettier-ignore
    for (const d of dinge('building')) flaeche('haus', d);
    for (const d of dinge('transportation')) {
      const c = String(d.w.class || '').replace(/_construction$/, ''),
        tief = d.w.brunnel === 'tunnel';
      if (d.art === 'flaeche') flaeche(c === 'pier' || c === 'path' ? 'pflaster' : null, d);
      else if (c in KLASSE)
        linie({ art: 'strasse', stufe: d.w.service ? 0 : KLASSE[c], schmal: !!d.w.ramp || !!d.w.service, tief }, d); // prettier-ignore
      else if (c === 'path' && d.w.subclass === 'pedestrian') linie({ art: 'strasse', stufe: 1, tief }, d);
      else if (c === 'path' || c === 'track' || c === 'pier')
        linie({ art: c === 'track' ? 'feldweg' : 'weg', tief }, d);
      else if (c === 'rail' || c === 'transit') linie({ art: d.w.service ? 'nebengleis' : 'gleis', tief }, d);
      else if (c === 'ferry') linie({ art: 'faehre' }, d);
    }
    for (const d of dinge('transportation_name')) if (d.art === 'linie' && d.w.class !== 'rail') for (const L of d.geo) K.strassen.push({ L: ring(L, d.f), w: d.w }); // prettier-ignore
    for (const d of dinge('housenumber')) if (d.art === 'punkt') for (const p of d.geo) K.nummern.push({ p: [p[0] * d.f, p[1] * d.f], text: String(d.w.housenumber ?? '').split(/[;,]/)[0].trim() }); // prettier-ignore
    for (const [n, art] of [['place', null], ['water_name', 'wasser'], ['park', 'park']]) // prettier-ignore
      for (const d of dinge(n)) if (d.art === 'punkt') for (const p of d.geo) K.orte.push({ p: [p[0] * d.f, p[1] * d.f], art: art || String(d.w.class), rang: +d.w.rank || 99, w: d.w }); // prettier-ignore
    K.flaechen.sort((a, b) => REIHE.indexOf(a.art) - REIHE.indexOf(b.art));
    return K;
  }

  // ---------------- one tile as a picture ----------------
  function fenster(z, x, y) {
    const n = 2 ** Math.max(0, z - STUFE);
    return { z: Math.min(z, STUFE), x: Math.floor(x / n), y: Math.floor(y / n), n, ix: x % n, iy: y % n };
  }
  function kasten(z, x, y) {
    const [w, n] = GRUNDGEO.kachelGrad(z, x, y),
      [o, s] = GRUNDGEO.kachelGrad(z, x + 1, y + 1);
    return [w, s, o, n];
  }
  const zwischen = (z, a, b) => Math.max(0, Math.min(1, (z - a) / (b - a)));
  // a width given at zoom 7, 10, 13 and 16, between them in steps of the same share
  function breiteBei(px, z) {
    const i = Math.max(0, Math.min(2, Math.floor((z - 7) / 3))),
      t = zwischen(z, 7 + 3 * i, 10 + 3 * i);
    return px[i] + (px[i + 1] - px[i]) * t;
  }
  const FLAECHE = {
    ort: z => (z < 12.5 ? '#eeddff' : z < 14.5 ? '#f1e8fb' : '#f2ecf9'),
    schule: z => (z < 13 ? '#eeddff' : '#f6ead9'),
    fels: () => '#ece8df',
    sand: () => '#fbf1c9',
    gras: () => '#e6f7d2',
    feucht: () => '#dcf0e0',
    friedhof: () => '#d8ecc2',
    platz: () => '#d3efc0',
    wald: z => (z < 13.5 ? '#dff0b6' : z < 15.5 ? '#cfe4a6' : '#c3da98'),
    eis: () => '#f1f8fd',
    wasser: () => '#c9e2fa',
    becken: () => '#8fd0f0',
    rollfeld: () => '#e3dfe8',
    pflaster: () => '#faf7fc',
    haus: z => (z < 16.5 ? '#b3afb8' : '#c6c1cb'),
  };
  function male(g, K, { z, x, y }, px = PX) {
    const F = fenster(z, x, y),
      s = (px * F.n) / 4096, // pixels a unit
      Z = z + 1, // (a tile of 512 pixels: as large as on a map at this zoom)
      ox = (4096 / F.n) * F.ix,
      oy = (4096 / F.n) * F.iy,
      n = 2 ** z,
      lat = GRUNDGEO.kachelGrad(z, x + 0.5, y + 0.5)[1],
      proMeter = (px * n) / (ERDE * Math.cos((lat * Math.PI) / 180)),
      rand = 24 / s, // what is wide reaches in from outside
      nah = q => q.kasten[0] < ox + px / s + rand && q.kasten[2] > ox - rand && q.kasten[1] < oy + px / s + rand && q.kasten[3] > oy - rand; // prettier-ignore
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#fffdee';
    g.fillRect(0, 0, px, px);
    g.setTransform(s, 0, 0, s, -ox * s, -oy * s);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const pfad = Q => {
        g.beginPath();
        for (const P of Q) {
          g.moveTo(P[0][0], P[0][1]);
          for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]);
        }
      },
      strich = (L, farbe, breite, dash = []) => {
        if (!L.length || !(breite > 0)) return;
        pfad(L.map(q => q.L));
        g.setLineDash(dash.map(v => v / s));
        g.strokeStyle = farbe;
        g.lineWidth = breite / s;
        g.stroke();
      };
    const A = new Map(),
      L = new Map();
    for (const f of K.flaechen) if (nah(f)) (A.get(f.art) || A.set(f.art, []).get(f.art)).push(f);
    for (const l of K.linien) if (nah(l)) (L.get(l.art) || L.set(l.art, []).get(l.art)).push(l);
    const fuell = art => {
      const Q = A.get(art);
      if (!Q) return;
      g.beginPath();
      for (const f of Q)
        for (const R of f.P) {
          g.moveTo(R[0][0], R[0][1]);
          for (let i = 1; i < R.length; i++) g.lineTo(R[i][0], R[i][1]);
          g.closePath();
        }
      g.fillStyle = FLAECHE[art](Z);
      g.fill();
      if (art === 'haus' && Z >= 16.5) {
        g.setLineDash([]);
        g.strokeStyle = '#8d8794';
        g.lineWidth = Math.min(1.4, 0.7 + (Z - 16.5) * 0.3) / s;
        g.stroke();
      }
    };
    const linien = art => L.get(art) || [];
    for (const art of REIHE) if (art !== 'haus' && art !== 'pflaster') fuell(art);
    strich(linien('fluss'), '#a4c9f8', Math.max(breiteBei([0.6, 1.2, 2.2, 4], Z), Z > 15 ? 5 * proMeter : 0));
    if (Z >= 11)
      strich(linien('bach'), '#a4c9f8', Math.max(breiteBei([0, 0.4, 1, 1.8], Z), Z > 15 ? 1.6 * proMeter : 0));
    if (Z >= 14) strich(linien('rohr'), '#a4c9f8', 1, [4, 5]);
    for (const l of linien('rollbahn')) strich([l], '#dcd7e2', Math.max(1, l.breit * proMeter));
    fuell('pflaster');
    if (Z >= 9) strich(linien('faehre'), '#7fa9dd', 1, [6, 5]);
    // ways: tracks and paths in dashes
    if (Z >= 13) strich(linien('feldweg'), '#a39c93', Z < 15 ? 1 : 1.7, [Z < 15 ? 5 : 9, 4]);
    if (Z >= 14) strich(linien('weg'), '#a09aa3', Z < 16 ? 0.9 : 1.6, [Z < 16 ? 3 : 6, 4]);
    // streets: first the rims of all of them, then the streets, the important ones last
    const breite = l => {
        const q = STRASSE[l.stufe];
        return Math.max(
          breiteBei(q.px, Z) * (l.schmal ? 0.62 : 1),
          Z > 14.5 ? q.m * (l.schmal ? 0.6 : 1) * proMeter : 0
        );
      },
      gruppen = new Map();
    for (const l of linien('strasse')) {
      const k = l.stufe * 4 + (l.schmal ? 1 : 0) + (l.tief ? 2 : 0);
      (gruppen.get(k) || gruppen.set(k, []).get(k)).push(l);
    }
    const G = [...gruppen.entries()].sort((a, b) => a[0] - b[0]).map(q => q[1]);
    for (const Q of G) {
      const b = breite(Q[0]);
      if (b > 1.1) strich(Q, STRASSE[Q[0].stufe].rand, b + Math.min(2, 0.5 + b * 0.25), Q[0].tief ? [5, 4] : []);
    }
    for (const Q of G) {
      const b = breite(Q[0]),
        q = STRASSE[Q[0].stufe];
      // (too thin for a rim: a line in the colour of the rim)
      if (b > 0.25) strich(Q, b > 1.1 ? (Q[0].tief ? '#f4f0f6' : q.farbe) : q.stufe > 2 ? q.farbe : '#cfc9d4', b);
    }
    if (Z >= 9) {
      const dick = Z < 13 ? 0.9 : Z < 15 ? 1.5 : 2.6;
      strich(
        linien('gleis').filter(l => !l.tief),
        '#85808a',
        dick
      );
      if (Z >= 14)
        strich(
          linien('nebengleis').filter(l => !l.tief),
          '#aaa5af',
          dick * 0.6
        );
      if (Z >= 15)
        strich(
          linien('gleis').filter(l => !l.tief),
          '#fff',
          dick * 0.5,
          [7, 7]
        );
    }
    fuell('haus');
    if (Z >= 5) strich(linien('landesgrenze'), '#d9b9ee', Z < 8 ? 0.8 : 1.4, [6, 3]);
    strich(linien('grenze'), '#cb9fe6', Z < 6 ? 1.2 : 2);
    g.setLineDash([]);
    g.restore();
  }

  // ---------------- what stands on it ----------------
  // A town is written as on its own signs (Siracusa, not Syrakus), where one can read them; countries, regions and seas in the language of the page
  const LESBAR = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}]+$/u,
    wort = (w, sprache, hier) => String((hier && LESBAR.test(w.name || '') && w.name) || w['name:' + sprache] || w['name_' + sprache] || w['name:latin'] || w.name || '').trim(), // prettier-ignore
    WEIT = /^(continent|country|state|province|region|wasser|island)$/;
  function namen(K, z, x, y, sprache = 'de') {
    const n = 2 ** z,
      welt = p => [(x + p[0] / 4096) / n, (y + p[1] / 4096) / n],
      drin = p => p[0] >= 0 && p[1] >= 0 && p[0] < 4096 && p[1] < 4096;
    return {
      orte: K.orte.filter(o => drin(o.p)).map(o => ({ w: welt(o.p), text: wort(o.w, sprache, !WEIT.test(o.art)), art: o.art, rang: o.rang })).filter(o => o.text), // prettier-ignore
      strassen: K.strassen.map(s => ({ P: s.L.map(welt), text: String(s.w.name || s.w['name:latin'] || '').trim() })).filter(s => s.text), // prettier-ignore
      nummern: K.nummern.filter(q => q.text && drin(q.p)).map(q => ({ w: welt(q.p), text: q.text })),
    };
  }

  // ---------------- the layer ----------------
  const QUELLE = { text: '© OpenStreetMap-Mitwirkende, OpenMapTiles, OpenFreeMap', link: 'https://www.openstreetmap.org/copyright' }; // prettier-ignore
  function baue({ holen = (...a) => fetch(...a), leinwand = (b, h) => new OffscreenCanvas(b, h) } = {}) {
    const kacheln = new Map(); // 'z/x/y' → { p: Promise, K, t: when it was used last }
    let plan = null,
      zaehler = 0;
    async function lies(url, wie) {
      const r = await holen(url, { signal: AbortSignal.timeout(15000) });
      if (r.status === 404 || r.status === 204) return null; // (nothing there)
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return wie(r);
    }
    // where the tiles of today lie
    const adresse = () => (plan = plan || lies(HER, r => r.json()).then(j => {
      const t = j && (j.tiles || []).find(u => /^https:\/\/[^?]+\{z\}.*\{x\}.*\{y\}/.test(u));
      if (!t) throw new Error('keine Kacheln');
      return t;
    }).catch(e => ((plan = null), Promise.reject(e)))); // prettier-ignore
    function hole(z, x, y) {
      const k = `${z}/${x}/${y}`;
      let q = kacheln.get(k);
      if (!q) {
        q = { K: null };
        kacheln.set(k, q);
        q.p = adresse()
          .then(t =>
            lies(
              t.replace('{z}', z).replace('{x}', x).replace('{y}', y),
              async r => new Uint8Array(await r.arrayBuffer())
            )
          ) // prettier-ignore
          .then(async b => (q.K = ordne(b && b.length ? MVT.lies(await MVT.auf(b), n => EBENEN.has(n)) : {})))
          .catch(e => (kacheln.delete(k), Promise.reject(e)));
        if (kacheln.size > 60) for (const [a] of [...kacheln].filter(([, v]) => v.K).sort((a, b) => a[1].t - b[1].t).slice(0, 20)) kacheln.delete(a); // prettier-ignore
      }
      q.t = ++zaehler;
      return q.p;
    }
    const da = (z, x, y) => (kacheln.get(`${z}/${x}/${y}`) || {}).K || null;
    async function mal(z, x, y) {
      const F = fenster(z, x, y),
        K = await hole(F.z, F.x, F.y),
        c = leinwand(PX, PX);
      male(c.getContext('2d'), K, { z, x, y });
      return c;
    }
    const inland = new Map(), // tile → lies wholly in Germany
      drin = (z, x, y) => {
        const k = `${z}/${x}/${y}`;
        if (inland.size > 4000) inland.clear();
        if (!inland.has(k)) inland.set(k, LAND.deckt(kasten(z, x, y)) === 'ganz');
        return inland.get(k);
      };
    const lage = {
      id: 'weltkarte',
      rang: 1,
      kachel: PX,
      von: 0,
      bis: 20,
      dicht: true,
      hoechstens: 64, // (pictures of its own weigh a megabyte each)
      deckt: () => 1,
      wo: (lon, lat) => !LAND.bei(lon, lat, 0).length, // (who looks at Germany needs none of it)
      adressen: (z, x, y) => (drin(z, x, y) ? [] : [{ quelle: 'OpenFreeMap', mal: () => mal(z, x, y) }]),
      quellen: (ort, sicht) => ((sicht ? LAND.deckt(sicht) !== 'ganz' : !LAND.bei(ort.lon, ort.lat, 0).length) ? [QUELLE] : []), // prettier-ignore
    };
    return { lage, hole, da, fenster };
  }
  return { baue, ordne, fenster, male, namen, STUFE, QUELLE };
})();
