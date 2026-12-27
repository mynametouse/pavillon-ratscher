// The official map as things of a garden (src/grund/daten/basemap.js): made-up tiles around a public place (the park of Sanssouci), no net, no real map data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { BASEMAP } from '../../src/grund/daten/basemap.js';
import { MVT } from '../../src/grund/daten/mvt.js';
import { NETZ } from '../../src/grund/daten/netz.js';
import { GRUNDGEO as G } from '../../src/grund/grund_geo.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const ORT = { lat: 52.4042, lon: 13.0385 }, // its tile is 17570/10763, the next begins 155 m east, 198 m south of here
  adresse = (x, y) => `https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/15/${x}/${y}.pbf`,
  abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`),
  gleich = (L, M, was, tol = 0.3) => {
    assert.equal(L.length, M.length, `${was || ''}: ${JSON.stringify(L)}`);
    L.forEach((p, i) => assert.ok(abst(p, M[i]) <= tol, `${was || ''} Punkt ${i}: ${p} statt ${M[i]}`));
  },
  // (a ring may begin at any of its corners)
  rund = (P, M, was) => {
    const i = Math.max(0, P.findIndex(p => abst(p, M[0]) <= 0.3)); // prettier-ignore
    gleich([...P.slice(i), ...P.slice(0, i)], M, was);
  },
  rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  ohne = ({ linie, umriss, loecher, x, y, ...rest }) => rest;

// ---------------- the server: things in metres around a place → tiles, each with what lies in it and a border of 64 units around, cut there as real ones are ----------------
function halb(L, zu, [c, g, s]) {
  const aus = [[]];
  L.forEach((a, i) => {
    const b = L[i + 1] || (zu ? L[0] : null),
      da = (a[c] - g) * s;
    if (da >= 0) aus[aus.length - 1].push(a);
    if (!b) return;
    const db = (b[c] - g) * s;
    if (da >= 0 === db >= 0) return;
    const t = da / (da - db);
    if (!zu && db >= 0) aus.push([]);
    aus[aus.length - 1].push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  });
  return aus.filter(T => T.length > (zu ? 2 : 1));
}
const zuschnitt = (L, zu, r) =>
  [[0, -r, 1], [0, 4096 + r, -1], [1, -r, 1], [1, 4096 + r, -1]].reduce((T, h) => T.flatMap(t => halb(t, zu, h)), [L]); // prettier-ignore
function karte(ort, D, rand = 64) {
  const K = new Map(),
    [kx, ky] = G.kachel(15, ort.lon, ort.lat).map(Math.floor);
  for (const X of [kx - 1, kx, kx + 1])
    for (const Y of [ky - 1, ky, ky + 1]) {
      const E = {},
        u = p => {
          const [a, b] = G.kachel(15, ...G.grad(ort, p[0], p[1]));
          return [(a - X) * 4096, (b - Y) * 4096];
        };
      for (const [ebene, art, geo, werte] of D) {
        const g =
          art === 'punkt'
            ? geo.map(u).filter(p => Math.min(p[0], p[1], 4096 - p[0], 4096 - p[1]) >= -rand)
            : art === 'linie'
              ? geo.flatMap(L => zuschnitt(L.map(u), false, rand))
              : geo.flatMap(([aussen, ...loecher]) =>
                  zuschnitt(aussen.map(u), true, rand).map(a => ({
                    aussen: a,
                    loecher: loecher.flatMap(l => zuschnitt(l.map(u), true, rand)),
                  }))
                );
        if (g.length) (E[ebene] = E[ebene] || { umfang: 4096, dinge: [] }).dinge.push({ art, geo: g, werte });
      }
      if (Object.keys(E).length) K.set(adresse(X, Y), MVT.schreib(E));
    }
  return K;
}
const netz = K => {
  const gefragt = [];
  return {
    gefragt,
    hole: async (url, art) => {
      assert.equal(art, 'bytes');
      gefragt.push(url);
      const b = K.get(url);
      if (b instanceof Error) throw b;
      return b || null;
    },
  };
};
const hole = (D, o = {}, ort = ORT) => BASEMAP.hole({ ort }, { netz: netz(karte(ort, D)), stand: '2026', ...o });
const linie = (ebene, werte, L) => [ebene, 'linie', [L], werte];
const flaeche = (ebene, werte, ...ringe) => [ebene, 'flaeche', [ringe], werte];
// many lines of one layer, one every 5 m from south to north; the answer comes back by their order
async function reihen(ebene, W) {
  const y = i => 5 * i - 120,
    r = await hole(W.map((w, i) => linie(ebene, w, [[-50, y(i)], [30, y(i)]]))); // prettier-ignore
  return { ...r, je: W.map((_, i) => r.dinge.filter(d => d.linie && Math.abs(d.linie[0][1] - y(i)) < 1)) };
}

test('it asks for the tiles the square touches, once each, and says where the data come from', async () => {
  const frage = async radius => {
    const n = netz(new Map());
    await BASEMAP.hole({ ort: ORT }, { netz: n, radius });
    return n.gefragt.sort();
  };
  assert.deepEqual(await frage(undefined), [adresse(17570, 10763)]);
  assert.deepEqual(await frage(150), [adresse(17570, 10763), adresse(17571, 10763)]);
  assert.deepEqual(
    await frage(200),
    [[17570, 10763], [17570, 10764], [17571, 10763], [17571, 10764]].map(k => adresse(...k)) // prettier-ignore
  );
  const M = [],
    r = await hole([linie('Verkehrslinie', { klasse: 'Fußweg' }, [[0, 0], [9, 9]])], { radius: 200, meldung: (t, a) => M.push([t, a]) }); // prettier-ignore
  assert.deepEqual(r.quelle, {
    was: 'Wege, Gewässer, Hecken, Zäune',
    von: '© GeoBasis-DE / BKG',
    lizenz: 'CC BY 4.0',
    stand: '2026',
    link: 'https://basemap.de',
  });
  assert.deepEqual([r.hinweise, r.unbekannt, r.adressen, r.umrisse], [[], {}, [], []]);
  assert.deepEqual(M.map(m => m[1]), [0, 0.25, 0.5, 0.75, 1]); // prettier-ignore
  assert.ok(M.every(m => /Karte/.test(m[0])));
  const jetzt = await BASEMAP.hole({ ort: ORT }, { netz: netz(new Map()) });
  assert.equal(jetzt.quelle.stand, String(new Date().getFullYear()));
});

test('ways: every class with its kind, its width and surface where the map gives none', async () => {
  // prettier-ignore
  const W = [
    ['Bundesautobahn', 'strasse', 11, 'asphalt'], ['Bundesstraße', 'strasse', 7.5, 'asphalt'],
    ['Landesstraße, Staatsstraße', 'strasse', 6.5, 'asphalt'], ['Kreisstraße', 'strasse', 6, 'asphalt'],
    ['Gemeindestraße', 'strasse', 5, 'asphalt'], ['Sonstige öffentliche Straße', 'strasse', 5, 'asphalt'],
    ['Nicht öffentliche Straße', 'fahrweg', 4, 'asphalt'], ['Hauptwirtschaftsweg', 'fahrweg', 3.5, 'asphalt'],
    ['Wirtschaftsweg', 'fahrweg', 3, 'kies'], ['Furt', 'fahrweg', 3, 'kies'], ['Fußweg', 'weg', 2, 'kies'],
    ['Rad- und Fußweg', 'radweg', 2, 'asphalt'], ['Radweg', 'radweg', 2, 'asphalt'], ['Skaterstrecke', 'radweg', 2, 'asphalt'],
    ['Reitweg', 'pfad', 2, 'erde'], ['Weg, Pfad, Steig', 'pfad', 1, 'erde'], ['(Kletter-)Steig im Gebirge', 'pfad', 1, 'erde'],
    ['Eisenbahn', 'gleis', 1.5, 'kies'], ['Gleis', 'gleis', 1.5, 'kies'], ['S-Bahn', 'gleis', 1.5, 'kies'],
    ['Museumsbahn', 'gleis', 1.5, 'kies'], ['Straßenbahn', 'gleis', 1.5, 'asphalt'], ['Stadtbahn', 'gleis', 1.5, 'asphalt'],
  ];
  const { je, unbekannt } = await reihen('Verkehrslinie', W.map(([klasse], i) => ({ klasse, ...(i % 2 ? { breite: 0 } : {}) }))); // prettier-ignore
  W.forEach(([klasse, art, breite, belag], i) => {
    assert.equal(je[i].length, 1, klasse);
    assert.deepEqual(
      ohne(je[i][0]),
      { typ: 'weg', art, breite, belag, breiteGeschaetzt: true, belagGeschaetzt: true, quelle: 'basemap', sicher: 0.6 },
      klasse
    );
  });
  assert.deepEqual(unbekannt, {});
});

test('ways: what the map says goes before what one would guess', async () => {
  // prettier-ignore
  const W = [
    [{ klasse: 'Gemeindestraße', breite: 5.5, oberflaeche: 'Bitumen, Asphalt', name: 'Musterallee' }, { art: 'strasse', breite: 5.5, belag: 'asphalt', name: 'Musterallee' }],
    [{ klasse: 'Gemeindestraße', breite: { float: 4.8 }, oberflaeche: 'Beton' }, { art: 'strasse', breite: 4.8, belag: 'platten' }],
    [{ klasse: 'Wirtschaftsweg', breite: '3,5', oberflaeche: 'Gestein, zerkleinert' }, { art: 'fahrweg', breite: 3.5, belag: 'kies' }],
    [{ klasse: 'Wirtschaftsweg', breite: 3, oberflaeche: 'Gras, Rasen' }, { art: 'fahrweg', breite: 3, belag: 'gras' }],
    [{ klasse: 'Wirtschaftsweg', breite: 3, oberflaeche: 'Leicht befestigt' }, { art: 'fahrweg', breite: 3, belag: 'kies' }],
    [{ klasse: 'Fußweg', breite: 2, oberflaeche: 'Unbefestigt' }, { art: 'weg', breite: 2, belag: 'erde' }],
    [{ klasse: 'Fußweg', breite: 2, oberflaeche: 'Befestigt' }, { art: 'weg', breite: 2, belag: 'pflaster', belagGeschaetzt: true }],
    [{ klasse: 'Wirtschaftsweg', breite: 3, oberflaeche: 'Befestigt' }, { art: 'fahrweg', breite: 3, belag: 'asphalt', belagGeschaetzt: true }],
    [{ klasse: 'Gemeindestraße', breite: 6, funktion: 'Fußgängerzone' }, { art: 'weg', breite: 6, belag: 'pflaster', belagGeschaetzt: true }],
    [{ klasse: 'Fußweg', breite: 2, oberflaeche: 'Beton', bauwerk: 'Brücke', ebene: 1 }, { art: 'weg', breite: 2, belag: 'platten', bruecke: true }],
    [{ klasse: 'Fußweg', breite: 2, bauwerk: 'Steg' }, { art: 'weg', breite: 2, belag: 'holz', bruecke: true, belagGeschaetzt: true }],
    [{ klasse: 'Fußweg', breite: 3, bauwerk: 'Treppe' }, { art: 'treppe', breite: 3, belag: 'platten', belagGeschaetzt: true }],
    [{ klasse: 'Gemeindestraße', breite: 5, oberflaeche: 'Beton', bauwerk: 'Durchfahrt', ebene: 0 }, { art: 'strasse', breite: 5, belag: 'platten' }],
  ];
  const { je } = await reihen('Verkehrslinie', W.map(w => w[0])); // prettier-ignore
  W.forEach(([w, soll], i) => {
    assert.equal(je[i].length, 1, JSON.stringify(w));
    assert.deepEqual(ohne(je[i][0]), { typ: 'weg', ...soll, quelle: 'basemap', sicher: 0.9 });
  });
});

test('what one does not see is left out: under the ground, in the air, on the water, not built, given up, made up', async () => {
  const weg = klasse => ['Verkehrslinie', { klasse }],
    strasse = w => ['Verkehrslinie', { klasse: 'Gemeindestraße', ...w }],
    bach = w => ['Gewaesserlinie', { klasse: 'Gewässerachse', ...w }];
  const W = [
    strasse({ ebene: -1 }),
    strasse({ bauwerk: 'Tunnel, Unterführung' }),
    strasse({ zustand: 'Im Bau' }),
    strasse({ zustand: 'Außer Betrieb, stillgelegt, verlassen' }),
    ...['U-Bahn', 'Autofährverkehr', 'Personenfährverkehr', 'Linienverkehr', 'Sessellift', 'Ski-, Schlepplift', 'Seilbahn, Bergbahn', 'Startbahn, Landebahn'].map(weg), // prettier-ignore
    bach({ bauwerk: 'Durchlass' }),
    bach({ bauwerk: 'Rohrdurchlass' }),
    bach({ bauwerk: 'Düker' }),
    bach({ bauwerk: 'Wassertunnel, Wasserstollen, Druckstollen' }),
    bach({ ebene: '-2' }),
    bach({ klasse: 'Fiktive Verbindung in Fließgewässern' }),
    bach({ klasse: 'Fiktive Verbindung in Seen und Teichen' }),
    bach({ klasse: 'Sickerstrecke' }),
    ['Barrierenlinie', { klasse: 'Mauer', ebene: -1 }],
    ['Vegetationslinie', { klasse: 'Schneise' }],
    ['Bauwerkslinie', { klasse: 'Kran' }],
  ];
  const r = await hole([
    ...W.map(([e, w], i) => linie(e, w, [[-50, 5 * i - 120], [30, 5 * i - 120]])), // prettier-ignore
    ...[
      'Wohnbaufläche',
      'Industrie und Gewerbe',
      'Fläche gemischter Nutzung',
      'Sport-, Freizeit-, und Erholungsfläche',
    ].map((klasse, i) => flaeche('Siedlungsflaeche', { klasse }, rechteck(40 + 20 * i, 0, 58 + 20 * i, 60))),
    flaeche('Verkehrsflaeche', { klasse: 'Bahnverkehr' }, rechteck(40, 70, 90, 90)),
    // (the verge of a road is no road)
    flaeche('Verkehrsflaeche', { klasse: 'Strassenverkehr', funktion: 'Begleitfläche Straßenverkehr' }, rechteck(40, 100, 90, 110)), // prettier-ignore
    flaeche('Verkehrsflaeche', { klasse: 'Strassenverkehr', bauwerk: 'Tunnel, Unterführung' }, rechteck(-90, 100, -60, 110)), // prettier-ignore
  ]);
  assert.deepEqual(r.dinge, []);
  assert.deepEqual(r.unbekannt, {}); // all of that is known
});

test('water: brook, ditch, river, canal, pond and lake', async () => {
  // prettier-ignore
  const W = [
    [{ klasse: 'Gewässerachse' }, { art: 'bach', breite: 1.5, breiteGeschaetzt: true, sicher: 0.6 }],
    [{ klasse: 'Gewässerachse', breite: 3, name: 'Schafbach' }, { art: 'bach', breite: 3, name: 'Schafbach', sicher: 0.9 }],
    [{ klasse: 'Gewässerachse', breite: 3, name: 'Schafgraben' }, { art: 'graben', breite: 3, name: 'Schafgraben', sicher: 0.9 }],
    [{ klasse: 'Gewässerachse', breite: 12, name: 'Nuthe' }, { art: 'fluss', breite: 12, name: 'Nuthe', sicher: 0.9 }],
    [{ klasse: 'Gewässerachse', merkmal: 'Nicht ständig Wasser führend' }, { art: 'graben', breite: 1.5, trocken: true, breiteGeschaetzt: true, sicher: 0.6 }],
    [{ klasse: 'Gewässerachse', merkmal: 'Trocken, versiegt', name: 'Elsbach', breite: 6 }, { art: 'bach', breite: 6, name: 'Elsbach', trocken: true, sicher: 0.9 }],
    [{ klasse: 'Kanal', breite: 6 }, { art: 'kanal', breite: 6, sicher: 0.9 }],
    [{ klasse: 'Genäherte Mittellinie in Gewässern', bauwerk: 'Brücke' }, { art: 'bach', breite: 1.5, breiteGeschaetzt: true, sicher: 0.6 }],
  ];
  const { je } = await reihen('Gewaesserlinie', W.map(w => w[0])); // prettier-ignore
  W.forEach(([w, soll], i) => {
    assert.equal(je[i].length, 1, JSON.stringify(w));
    assert.deepEqual(ohne(je[i][0]), { typ: 'wasser', quelle: 'basemap', ...soll });
  });
  // prettier-ignore
  const F = [
    [{ klasse: 'See', name: 'Maschinenteich' }, rechteck(-120, -120, -80, -80), { art: 'teich', name: 'Maschinenteich' }],
    [{ klasse: 'See' }, rechteck(-70, -120, 0, -80), { art: 'see' }],
    [{ klasse: 'Stausee', flaeche: 1e6 }, rechteck(10, -120, 30, -100), { art: 'see' }], // (the map says how large the whole is)
    [{ klasse: 'Fliessgewässer' }, rechteck(-120, -60, 120, -40), { art: 'fluss' }],
    [{ klasse: 'Fließgewässer' }, rechteck(-120, -30, 120, -26), { art: 'bach' }],
    [{ klasse: 'Kanal' }, rechteck(-120, -10, 120, 10), { art: 'kanal' }],
    [{ klasse: 'Speicherbecken' }, rechteck(-120, 30, -100, 50), { art: 'becken' }],
    [{ klasse: 'Hafenbecken' }, rechteck(-80, 30, -60, 50), { art: 'becken' }],
    [{ klasse: 'Watt' }, rechteck(-40, 30, -20, 50), { art: 'see', trocken: true }],
  ];
  const r = await hole([
    ...F.map(([w, R]) => flaeche('Gewaesserflaeche', w, R)),
    flaeche('Gewaesserflaeche', { klasse: 'Sandbank' }, rechteck(0, 30, 20, 50)),
  ]);
  F.forEach(([, R, soll], i) => {
    const d = r.dinge.find(d => abst(d.umriss[0], R[0]) < 0.3);
    gleich(d.umriss, R, soll.art);
    assert.deepEqual(ohne(d), { typ: 'wasser', ...soll, quelle: 'basemap', sicher: 0.9 }, String(i));
  });
  assert.deepEqual(ohne(r.dinge.find(d => d.typ === 'flaeche')), { typ: 'flaeche', art: 'sand', quelle: 'basemap', sicher: 0.9 }); // prettier-ignore
  assert.equal(r.dinge.length, F.length + 1);
});

test('hedges, fences, walls, steps and jetties', async () => {
  // prettier-ignore
  const W = [
    ['Vegetationslinie', { klasse: 'Hecke' }, { typ: 'hecke', breite: 1.2, hoehe: 1.8, breiteGeschaetzt: true, hoeheGeschaetzt: true, sicher: 0.6 }],
    ['Vegetationslinie', { klasse: 'Hecke', breite: 2 }, { typ: 'hecke', breite: 2, hoehe: 1.8, hoeheGeschaetzt: true, sicher: 0.9 }],
    ['Vegetationslinie', { klasse: 'Knick' }, { typ: 'hecke', art: 'knick', breite: 3, hoehe: 4, breiteGeschaetzt: true, hoeheGeschaetzt: true, sicher: 0.6 }],
    ['Barrierenlinie', { klasse: 'Zaun' }, { typ: 'zaun', hoehe: 1.2, hoeheGeschaetzt: true, sicher: 0.9 }],
    ['Barrierenlinie', { klasse: 'Zaun', hoehe: 2 }, { typ: 'zaun', hoehe: 2, sicher: 0.9 }],
    ['Barrierenlinie', { klasse: 'Mauer', hoehe: { float: 2.2 } }, { typ: 'mauer', breite: 0.4, hoehe: 2.2, sicher: 0.9 }],
    ['Barrierenlinie', { klasse: 'Mauer' }, { typ: 'mauer', breite: 0.4, hoehe: 1.5, hoeheGeschaetzt: true, sicher: 0.9 }],
    ['Barrierenlinie', { klasse: 'Mauer', funktion: 'Lärmschutz' }, { typ: 'mauer', breite: 0.4, hoehe: 3, hoeheGeschaetzt: true, sicher: 0.9 }],
    ['Barrierenlinie', { klasse: 'Stützmauer', hoehe: 3 }, { typ: 'mauer', art: 'stuetzmauer', breite: 0.4, hoehe: 3, sicher: 0.9 }],
    ['Barrierenlinie', { klasse: 'Treppe' }, { typ: 'weg', art: 'treppe', breite: 1.5, belag: 'platten', breiteGeschaetzt: true, belagGeschaetzt: true, sicher: 0.6 }],
    ['Bauwerkslinie', { klasse: 'Zaun' }, { typ: 'zaun', hoehe: 1.2, hoeheGeschaetzt: true, sicher: 0.9 }],
    ['Bauwerkslinie', { klasse: 'Steg', breite: 2 }, { typ: 'weg', art: 'weg', breite: 2, belag: 'holz', bruecke: true, belagGeschaetzt: true, sicher: 0.9 }],
    ['Bauwerkslinie', { klasse: 'Ufermauer, Kaimauer' }, { typ: 'mauer', art: 'stuetzmauer', breite: 0.4, hoehe: 1.5, hoeheGeschaetzt: true, sicher: 0.9 }],
  ];
  const y = i => 5 * i - 100,
    r = await hole(W.map(([e, w], i) => linie(e, w, [[-50, y(i)], [0, y(i)], [30, y(i) + 2]]))); // prettier-ignore
  assert.equal(r.dinge.length, W.length);
  W.forEach(([, w, soll], i) => {
    const d = r.dinge.find(d => Math.abs(d.linie[0][1] - y(i)) < 1);
    gleich(d.linie, [[-50, y(i)], [0, y(i)], [30, y(i) + 2]], w.klasse); // prettier-ignore
    assert.deepEqual(ohne(d), { quelle: 'basemap', ...soll }, JSON.stringify(w));
  });
});

test('trees: each where it stands, a row every nine metres', async () => {
  const r = await hole([
    ['Vegetationspunkt', 'punkt', [[10, 20], [-30, 40]], { klasse: 'Laubbaum' }], // prettier-ignore
    ['Vegetationspunkt', 'punkt', [[50, 60]], { klasse: 'Nadelbaum' }],
    ['Vegetationspunkt', 'punkt', [[0, 131]], { klasse: 'Laubbaum' }], // (too far)
    linie('Vegetationslinie', { klasse: 'Baumreihe, Laubholz' }, [[-80, -50], [-60, -50], [-60, -34]]), // prettier-ignore
    linie('Vegetationslinie', { klasse: 'Baumreihe, Laub- und Nadelholz' }, [[0, -50], [36, -50]]), // prettier-ignore
    linie('Vegetationslinie', { klasse: 'Baumreihe, Nadelholz' }, [[0, 110], [0, 150]]), // prettier-ignore
  ]);
  const baum = (x, y, art, sicher) => ({ typ: 'baum', art, x, y, krone: 8, hoehe: 11, geschaetzt: true, quelle: 'basemap', sicher }); // prettier-ignore
  // prettier-ignore
  const S = [
    baum(10, 20, 'laubbaum', 0.9), baum(-30, 40, 'laubbaum', 0.9), baum(50, 60, 'nadelbaum', 0.9),
    baum(-75.5, -50, 'laubbaum', 0.5), baum(-66.5, -50, 'laubbaum', 0.5), baum(-60, -47.5, 'laubbaum', 0.5), baum(-60, -38.5, 'laubbaum', 0.5),
    baum(4.5, -50, 'laubbaum', 0.5), baum(13.5, -50, 'nadelbaum', 0.5), baum(22.5, -50, 'laubbaum', 0.5), baum(31.5, -50, 'nadelbaum', 0.5),
    baum(0, 114.5, 'nadelbaum', 0.5), baum(0, 123.5, 'nadelbaum', 0.5), // the row goes on, the square ends
  ];
  assert.equal(r.dinge.length, S.length);
  for (const s of S) {
    const d = r.dinge.find(d => abst([d.x, d.y], [s.x, s.y]) < 0.3);
    assert.deepEqual(d && { ...d, x: s.x, y: s.y }, s);
  }
  const kurz = await hole([linie('Vegetationslinie', { klasse: 'Baumreihe, Laubholz' }, [[0, 0], [4, 0]])]); // prettier-ignore
  assert.equal(kurz.dinge.length, 1); // a very short row is still a tree
});

test('areas: what grows or lies there, and for woods their leaves', async () => {
  // prettier-ignore
  const A = {
    Vegetationsflaeche: {
      Wald: 'wald', Laubholz: 'wald laub', Nadelholz: 'wald nadel', 'Laub- und Nadelholz': 'wald misch', 'Gehölz': 'gehoelz', 'Gebüsch': 'gehoelz',
      'Bewuchs, Gehölz': 'gehoelz', 'Baumbestand, Laubholz': 'gehoelz laub', 'Baumbestand, Nadelholz': 'gehoelz nadel', 'Baumbestand, Laub- und Nadelholz': 'gehoelz misch',
      Hecke: 'gehoelz', Baumschule: 'gehoelz', Landwirtschaft: 'acker', 'Grünland': 'wiese', Gras: 'wiese', Brachland: 'wiese', Gartenbauland: 'garten', Heide: 'heide',
      Moor: 'moor', Sumpf: 'moor', 'Röhricht, Schilf': 'schilf', Sand: 'sand', 'Steine, Schotter': 'schotter', Streuobst: 'obst', Streuobstwiese: 'obst',
      Streuobstacker: 'obst', 'Obst- und Nussplantage': 'obst', 'Rebfläche': 'wein',
    },
    Siedlungsflaeche: {
      'Grünanlage': 'park', Park: 'park', 'Siedlungsgrünfläche': 'park', Garten: 'garten', Kleingarten: 'garten', Friedhof: 'friedhof', 'Spielplatz, Bolzplatz': 'spielplatz',
    },
    Verkehrsflaeche: { Strassenverkehr: 'strasse', Parkplatz: 'parkplatz', Platz: 'platz', Marktplatz: 'platz', 'Fußgängerzone': 'platz', Festplatz: 'platz' },
  };
  const L = Object.entries(A).flatMap(([e, K]) => Object.entries(K).map(([klasse, soll]) => [e, klasse, soll])),
    feld = i => rechteck(30 * (i % 8) - 120, 30 * Math.floor(i / 8) - 120, 30 * (i % 8) - 100, 30 * Math.floor(i / 8) - 100), // prettier-ignore
    r = await hole(L.map(([e, klasse], i) => flaeche(e, { klasse }, feld(i))));
  assert.equal(r.dinge.length, L.length);
  L.forEach(([, klasse, soll], i) => {
    const d = r.dinge.find(d => abst(d.umriss[0], feld(i)[0]) < 0.3),
      [art, holz] = soll.split(' ');
    gleich(d.umriss, feld(i), klasse);
    assert.deepEqual(ohne(d), { typ: 'flaeche', art, ...(holz ? { holz } : {}), quelle: 'basemap', sicher: 0.9 }, klasse); // prettier-ignore
  });
  assert.deepEqual(r.unbekannt, {});
  const p = await hole([flaeche('Verkehrsflaeche', { klasse: 'Festplatz', oberflaeche: 'Gras, Rasen' }, feld(0))]);
  assert.equal(p.dinge[0].belag, 'gras');
});

test('everything lies where it is, to 30 cm, with no more points than the course needs', async () => {
  const L = [[-101.3, -88.8], [-20.7, -3.1], [14.2, 0.4], [77.7, 93.9]], // prettier-ignore
    // the same way with points in between that say nothing: on the straight, and one twice
    voll = [L[0], [-61, -45.95], [-60.96, -45.97], L[1], [-3.25, -1.35], L[2], L[3]],
    r = await hole([
      linie('Verkehrslinie', { klasse: 'Fußweg' }, voll),
      // an outline the map gives the other way round: counter-clockwise here, as the border of a property
      flaeche('Vegetationsflaeche', { klasse: 'Gras' }, [[60, -60], [60, -90], [20, -90], [20, -60]]), // prettier-ignore
    ]);
  gleich(r.dinge[0].linie, L);
  assert.ok(GRUND.inhalt(r.dinge[1].umriss) > 0);
  nah(GRUND.inhalt(r.dinge[1].umriss), 1200, 12);
  for (const p of [...r.dinge[0].linie, ...r.dinge[1].umriss])
    for (const v of p) assert.ok(Object.is(v, Math.round(v * 100) / 100 + 0), String(v)); // whole centimetres, no −0
});

// a place 30 m west and 25 m north of a point where four tiles meet
const ECK = (() => {
  const [lon, lat] = G.kachelGrad(15, 17571, 10764),
    [l, b] = G.grad({ lon, lat }, -30, 25);
  return { lat: b, lon: l };
})();

test('a road across the border of a tile is one line, without a trace of the border', async () => {
  const w = { klasse: 'Gemeindestraße', breite: 5, name: 'Allee nach Sanssouci' },
    L = [[-110, 40], [18, 31], [41, 28], [110, 60]], // prettier-ignore
    quer = [[-90, 90], [5, -5], [55, -45], [100, -100]], // prettier-ignore
    ring = Array.from({ length: 12 }, (_, i) => [30 + 15 * Math.cos((i * Math.PI) / 6 + 0.2), 70 + 15 * Math.sin((i * Math.PI) / 6 + 0.2)]); // prettier-ignore
  const n = netz(karte(ECK, [linie('Verkehrslinie', w, L)]));
  const r = await BASEMAP.hole({ ort: ECK }, { netz: n });
  assert.equal(n.gefragt.length, 4);
  assert.equal(r.dinge.length, 1);
  gleich(r.dinge[0].linie, L);
  assert.equal(r.dinge[0].name, w.name);
  // through three tiles, and a roundabout that lies in two
  const s = await hole([linie('Verkehrslinie', w, quer), linie('Verkehrslinie', { klasse: 'Kreisstraße' }, [...ring, ring[0]])], {}, ECK); // prettier-ignore
  assert.equal(s.dinge.length, 2);
  gleich(s.dinge.find(d => d.name).linie, quer);
  const R = s.dinge.find(d => !d.name).linie;
  assert.ok(abst(R[0], R[R.length - 1]) < 0.6);
  nah(
    R.slice(1).reduce((g, p, i) => g + abst(p, R[i]), 0),
    93.2,
    1,
    'Länge'
  );
  // two different roads that meet at the border stay two
  const x = G.meter(ECK, ...G.kachelGrad(15, 17571, 10763.9))[0];
  const t = await hole([
    linie('Verkehrslinie', w, [[-50, 40], [x, 40]]), // prettier-ignore
    linie('Verkehrslinie', { ...w, name: 'Schopenhauerstraße' }, [[x, 40], [90, 40]]), // prettier-ignore
  ], {}, ECK); // prettier-ignore
  assert.deepEqual(t.dinge.map(d => d.name).sort(), ['Allee nach Sanssouci', 'Schopenhauerstraße']); // prettier-ignore
  // a tile that writes its half the other way round, and tiles without any border around them
  const K = karte(ECK, [linie('Verkehrslinie', w, L)], 0),
    b = MVT.lies(K.get(adresse(17571, 10763)));
  b.Verkehrslinie.dinge[0].geo[0].reverse();
  K.set(adresse(17571, 10763), MVT.schreib(b));
  const u = (await BASEMAP.hole({ ort: ECK }, { netz: netz(K) })).dinge;
  assert.equal(u.length, 1);
  gleich(u[0].linie[0][0] < 0 ? u[0].linie : u[0].linie.slice().reverse(), L, 'umgekehrt', 0.35);
});

test('areas across the border grow together again, with their holes', async () => {
  const wiese = rechteck(-60, -90, 90, 90),
    teich = rechteck(10, 20, 60, 50), // a hole over the border of two tiles
    haus = rechteck(24, -31, 38, -19), // on the corner of four
    r = await hole(
      [
        flaeche('Vegetationsflaeche', { klasse: 'Grünland' }, wiese, teich.slice().reverse()),
        flaeche('Gebaeudeflaeche', { klasse: 'Orangerie', hoehe: 6.5 }, haus),
      ],
      {},
      ECK
    );
  assert.equal(r.dinge.length, 1);
  nah(GRUND.inhalt(r.dinge[0].umriss), 150 * 180, 60);
  assert.equal(r.dinge[0].umriss.length, 4);
  assert.equal(r.dinge[0].loecher.length, 1);
  assert.equal(r.dinge[0].loecher[0].length, 4);
  nah(-GRUND.inhalt(r.dinge[0].loecher[0]), 1500, 20); // (a hole runs the other way round)
  assert.equal(r.umrisse.length, 1);
  assert.equal(r.umrisse[0].grundriss.length, 4);
  nah(GRUND.inhalt(r.umrisse[0].grundriss), 14 * 12, 6);
});

test('cut at the square: a line that leaves and comes back is two, areas end there, small holes are filled', async () => {
  const r = await hole([
    linie('Verkehrslinie', { klasse: 'Fußweg' }, [[-50, 60], [-40, 180], [40, 180], [50, 60]]), // prettier-ignore
    linie('Verkehrslinie', { klasse: 'Radweg' }, [
      [-150, -140],
      [150, -140],
    ]), // (passes by)
  ]);
  assert.equal(r.dinge.length, 2);
  const x = 50 - (10 * 70) / 120;
  gleich(r.dinge[0].linie, [[-50, 60], [-x, 130]]); // prettier-ignore
  gleich(r.dinge[1].linie, [[x, 130], [50, 60]]); // prettier-ignore
  const eng = await hole([linie('Verkehrslinie', { klasse: 'Radweg' }, [[-150, 0], [150, 0]])], { radius: 40 }); // prettier-ignore
  gleich(eng.dinge[0].linie, [[-50, 0], [50, 0]], 'radius 40', 0.1); // prettier-ignore
  const loch = (x, y, a) => rechteck(x, y, x + a, y + a).reverse(),
    wald = async (...R) => (await hole([flaeche('Vegetationsflaeche', { klasse: 'Wald' }, ...R)])).dinge;
  const f = await wald(rechteck(-300, 0, 200, 300), loch(0, 50, 30), loch(60, 50, 4), loch(100, 100, 60));
  assert.equal(f.length, 1);
  // (the hole that reaches the edge of the square is a notch in the outline)
  rund(f[0].umriss, [[-130, 0], [130, 0], [130, 100], [100, 100], [100, 130], [-130, 130]]); // prettier-ignore
  assert.equal(f[0].loecher.length, 1);
  rund(f[0].loecher[0], loch(0, 50, 30));
  // the property lies in a clearing: no wood here at all
  assert.deepEqual(await wald(rechteck(-400, -400, 400, 400), loch(-200, -200, 400)), []);
  // … and one around everything is the whole square
  rund((await wald(rechteck(-400, -400, 400, 400)))[0].umriss, rechteck(-130, -130, 130, 130));
  // an area that leaves the square and comes back is two
  const u = await wald([[-90, 60], [90, 60], [90, 200], [40, 200], [40, 100], [-40, 100], [-40, 200], [-90, 200]]); // prettier-ignore
  assert.equal(u.length, 1); // (joined inside: one)
  const v = await wald([[-90, 200], [-90, 60], [-40, 60], [-40, 170], [40, 170], [40, 60], [90, 60], [90, 200]]); // prettier-ignore
  assert.equal(v.length, 2); // (joined outside)
  v.sort((a, b) => a.umriss[0][0] - b.umriss[0][0]);
  rund(v[0].umriss, rechteck(-90, 60, -40, 130));
  rund(v[1].umriss, rechteck(40, 60, 90, 130));
});

test('the axis of a river is dropped where its area lies, and kept beyond', async () => {
  const r = await hole([
    flaeche('Gewaesserflaeche', { klasse: 'Fliessgewässer' }, rechteck(-140, -60, 140, -40)),
    linie('Gewaesserlinie', { klasse: 'Gewässerachse', breite: 20 }, [[-140, -50], [0, -48], [140, -50]]), // prettier-ignore
    // a brook through a pond with an island
    flaeche('Gewaesserflaeche', { klasse: 'See' }, rechteck(-20, 0, 40, 30), rechteck(0, 10, 12, 20).reverse()),
    linie('Gewaesserlinie', { klasse: 'Gewässerachse', name: 'Teichbach' }, [[-100, 15], [-50, 14], [100, 14]]), // prettier-ignore
  ]);
  const L = r.dinge.filter(d => d.linie).sort((a, b) => a.linie[0][0] - b.linie[0][0]);
  assert.equal(r.dinge.filter(d => d.umriss).length, 2);
  assert.deepEqual(L.map(d => d.name), ['Teichbach', 'Teichbach', 'Teichbach']); // prettier-ignore
  gleich(L[0].linie, [[-100, 15], [-50, 14], [-20, 14]]); // prettier-ignore
  gleich(L[1].linie, [[0, 14], [12, 14]]); // prettier-ignore
  gleich(L[2].linie, [[40, 14], [100, 14]]); // prettier-ignore
});

test('houses whole and once, addresses as they stand on the door', async () => {
  const [x] = G.meter(ORT, ...G.kachelGrad(15, 17571, 10763.7)), // the border, 155 m east
    r = await hole(
      [
        flaeche('Gebaeudeflaeche', { klasse: 'Wohnhaus', hoehe: { double: 9.42 } }, rechteck(10, 10, 22, 20)),
        flaeche('Gebaeudeflaeche', { klasse: 'Garage' }, rechteck(23, 10, 26, 16)),
        flaeche('Gebaeudeflaeche', { klasse: 'Schloss', hoehe: 12 }, rechteck(-160, 0, -110, 15)), // its middle lies beyond the square
        flaeche('Gebaeudeflaeche', { klasse: 'Museum', hoehe: 12 }, rechteck(-140, 50, -110, 65)), // sticks out of it
        flaeche('Gebaeudeflaeche', { klasse: 'Schule', hoehe: 10 }, rechteck(x - 40, -50, x + 40, -30)), // lies in two tiles
        ['Adresse', 'punkt', [[16, 9]], { strasse: 'Musterweg', hausnummer: '1a', ort: 'Potsdam', ortsteil: 'Potsdam-West' }], // prettier-ignore
        ['Adresse', 'punkt', [[x, 40]], { strasse: 'Musterallee', hausnummer: 4, ortsteil: 'Sanssouci' }],
        ['Adresse', 'punkt', [[300, 0]], { strasse: 'Fern', hausnummer: '9', ort: 'Potsdam' }],
      ],
      { radius: 160 }
    ),
    H = Object.fromEntries(r.umrisse.map(u => [u.funktion, u]));
  assert.equal(r.umrisse.length, 5);
  gleich(H.Wohnhaus.grundriss, rechteck(10, 10, 22, 20));
  assert.deepEqual({ ...H.Wohnhaus, grundriss: 0 }, { grundriss: 0, funktion: 'Wohnhaus', hoehe: 9.42 });
  assert.deepEqual({ ...H.Garage, grundriss: 0 }, { grundriss: 0, funktion: 'Garage' });
  assert.equal(H.Schule.grundriss.length, 4);
  nah(GRUND.inhalt(H.Schule.grundriss), 1600, 20);
  assert.equal(r.adressen.length, 2);
  const [a, b] = r.adressen.sort((p, q) => p.x - q.x);
  assert.ok(abst([a.x, a.y], [16, 9]) < 0.3);
  assert.deepEqual({ ...a, x: 0, y: 0 }, { x: 0, y: 0, strasse: 'Musterweg', hausnummer: '1a', ort: 'Potsdam' }); // prettier-ignore
  assert.deepEqual({ ...b, x: 0, y: 0 }, { x: 0, y: 0, strasse: 'Musterallee', hausnummer: '4', ort: 'Sanssouci' });
  const nur = (await hole([flaeche('Gebaeudeflaeche', { klasse: 'Schloss' }, rechteck(-160, 0, -110, 15)), flaeche('Gebaeudeflaeche', { klasse: 'Museum' }, rechteck(-140, 50, -110, 65))])).umrisse; // prettier-ignore
  assert.deepEqual(nur.map(u => u.funktion), ['Museum']); // prettier-ignore
  gleich(nur[0].grundriss, rechteck(-140, 50, -110, 65), 'nicht abgeschnitten');
});

test('names in any spelling; a class nobody knows is counted, never thrown', async () => {
  const L = [[0, 0], [20, 0]], // prettier-ignore
    r = await hole([
      linie('verkehrslinie', { KLASSE: 'Gemeindestrasse', Breite: 5 }, L),
      linie('vegetations_linie', { klasse: 'HECKE' }, [[0, 9], [20, 9]]), // prettier-ignore
      flaeche('Gewässerfläche', { klasse: 'Fließgewässer' }, rechteck(-100, 20, 100, 40)),
      flaeche('Verkehrsflaeche', { klasse: 'Straßenverkehr' }, rechteck(-100, 50, 100, 60)),
      flaeche('Vegetationsflaeche', { klasse: 'Palmenhain' }, rechteck(-100, 70, -80, 80)),
      flaeche('Vegetationsflaeche', { klasse: 'Palmenhain' }, rechteck(-70, 70, -50, 80)),
      flaeche('Vegetationsflaeche', { klasse: 'Palmenhain' }, rechteck(-70, 270, -50, 280)), // (far away)
      linie('Verkehrslinie', { klasse: 'constructor' }, [[0, -9], [20, -9]]), // prettier-ignore
      linie('Verkehrslinie', {}, [[0, -19], [20, -19]]), // prettier-ignore
      ['Vegetationspunkt', 'punkt', [[1, 1]], { klasse: 'Mammutbaum' }],
      ['Name_Punkt', 'punkt', [[1, 1]], { klasse: 'Potsdam' }], // a layer that is none of ours
      ['Vegetationspunkt', 'linie', [L], { klasse: 'Laubbaum' }], // a tree that is a line
    ]);
  assert.deepEqual(r.dinge.map(d => [d.typ, d.art]).sort(), [['flaeche', 'strasse'], ['hecke', undefined], ['wasser', 'fluss'], ['weg', 'strasse']]); // prettier-ignore
  assert.deepEqual(r.unbekannt, {
    'Vegetationsflaeche/Palmenhain': 2,
    'Verkehrslinie/constructor': 1,
    'Verkehrslinie/?': 1,
    'Vegetationspunkt/Mammutbaum': 1,
  });
  assert.deepEqual(r.hinweise, []);
});

test('the same thing said twice is there once', async () => {
  const L = [[0, 0], [20, 7]], // prettier-ignore
    r = await hole([
      linie('Verkehrslinie', { klasse: 'Bundesstraße', name: 'B 1' }, L),
      linie('Verkehrslinie', { klasse: 'Bundesstraße', name: 'B 2' }, L),
      linie('Barrierenlinie', { klasse: 'Mauer' }, L),
      linie('Bauwerkslinie', { klasse: 'Mauer' }, L),
    ]);
  assert.deepEqual(r.dinge.map(d => d.typ).sort(), ['mauer', 'weg']);
});

test('a service in trouble: one tile fails, all fail, none there, broken, zipped, given up', async () => {
  const D = [linie('Verkehrslinie', { klasse: 'Fußweg' }, [[-100, 0], [-20, 0]]), linie('Verkehrslinie', { klasse: 'Fußweg' }, [[60, 0], [100, 0]])], // prettier-ignore
    K = karte(ECK, D),
    west = adresse(17570, 10763),
    ost = adresse(17571, 10763),
    mit = o => BASEMAP.hole({ ort: ECK }, { netz: netz(new Map([...K, ...Object.entries(o)])) }),
    fehler = (art, status) => new NETZ.Fehler(art, 'sgx.geodatenzentrum.de', status);
  assert.equal((await mit({})).dinge.length, 2);
  for (const f of [
    fehler('status', 503),
    fehler('zeit'),
    new TypeError('was auch immer'),
    new TextEncoder().encode('<html>Wartung</html>'),
    K.get(ost).slice(0, 40),
  ]) {
    // prettier-ignore
    const r = await mit({ [ost]: f });
    assert.equal(r.dinge.length, 1, String(f));
    assert.equal(r.hinweise.length, 1);
    assert.match(r.hinweise[0], /Teil/);
  }
  const leer = async (kacheln, wort) => {
    const r = await BASEMAP.hole({ ort: ECK }, { netz: { hole: kacheln } });
    assert.deepEqual([r.dinge, r.adressen, r.umrisse, r.unbekannt], [[], [], [], {}]);
    assert.equal(r.hinweise.length, 1);
    assert.match(r.hinweise[0], wort);
    assert.equal(r.quelle.von, '© GeoBasis-DE / BKG');
  };
  await leer(async () => {
    throw fehler('netz');
  }, /nicht erreichbar/);
  await leer(async () => null, /keine amtliche Karte/);
  // zipped as it lay on the disk
  assert.equal((await mit({ [west]: new Uint8Array(gzipSync(K.get(west))) })).dinge.length, 2);
  await assert.rejects(mit({ [ost]: fehler('abbruch') }), e => e.art === 'abbruch');
});

test('every thing is good for the packet of a property', async () => {
  const E = {
    Verkehrslinie: ['Gemeindestraße', 'Fußweg', 'Eisenbahn'],
    Gewaesserlinie: ['Gewässerachse', 'Kanal'],
    Vegetationslinie: ['Hecke', 'Knick', 'Baumreihe, Laubholz'],
    Barrierenlinie: ['Mauer', 'Stützmauer', 'Zaun', 'Treppe'],
    Verkehrsflaeche: ['Parkplatz'],
    Gewaesserflaeche: ['See'],
    Vegetationsflaeche: ['Laubholz'],
    Siedlungsflaeche: ['Kleingarten'],
  };
  let i = 0;
  const D = Object.entries(E).flatMap(([e, K]) =>
    K.map(klasse => {
      const y = 12 * i++ - 110;
      return e.endsWith('linie')
        ? linie(e, { klasse }, [[-90, y], [-20, y + 3], [90, y]]) // prettier-ignore
        : flaeche(e, { klasse }, rechteck(-90, y, 90, y + 9), rechteck(0, y + 2, 20, y + 7).reverse());
    })
  );
  const r = await hole([...D, ['Vegetationspunkt', 'punkt', [[1, 2]], { klasse: 'Laubbaum' }]]);
  assert.deepEqual([...new Set(r.dinge.map(d => d.typ))].sort(), ['baum', 'flaeche', 'hecke', 'mauer', 'wasser', 'weg', 'zaun']); // prettier-ignore
  for (const d of r.dinge) {
    assert.deepEqual(GRUND.ding(d), d); // taken as it is, nothing thrown away
    assert.equal(d.quelle, 'basemap');
    assert.ok(d.sicher > 0 && d.sicher <= 1);
    assert.ok(Object.values(d).every(v => v !== undefined && !Number.isNaN(v)));
  }
  const p = GRUND.lies({ ...GRUND.leer({ ort: ORT, grenze: rechteck(-20, -20, 20, 20) }), bestand: r.dinge, quellen: [r.quelle] }); // prettier-ignore
  assert.deepEqual([p.fehler, p.hinweise, p.paket.bestand.length], [[], [], r.dinge.length]);
});
