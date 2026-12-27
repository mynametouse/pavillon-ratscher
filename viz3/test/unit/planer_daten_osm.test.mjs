// src/grund/daten/osm.js (pure): what OpenStreetMap knows around a place, against a made-up answer of Overpass (no real place, no real people)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { NETZ } from '../../src/grund/daten/netz.js';
import { OSM } from '../../src/grund/daten/osm.js';

const ort = { lat: 52.4042, lon: 13.0385 },
  R = 130, // the radius and ten metres
  nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);

// ---------------- a made-up answer, written in metres ----------------
let nummer = 1;
const p = ([x, y]) => {
    const [lon, lat] = GRUNDGEO.grad(ort, x, y);
    return { lat: +lat.toFixed(9), lon: +lon.toFixed(9) };
  },
  knoten = (x, y, tags) => ({ type: 'node', id: nummer++, ...p([x, y]), tags }),
  strecke = (L, tags) => ({ type: 'way', id: nummer++, nodes: L.map((_, i) => i), geometry: L.map(p), tags }),
  ring = (L, tags) => strecke([...L, L[0]], tags),
  teil = (role, L) => ({ type: 'way', ref: nummer++, role, geometry: L.map(p) }),
  multi = (members, tags) => ({ type: 'relation', id: nummer++, members, tags: { type: 'multipolygon', ...tags } }),
  kiste = (x, y, b, h) => [
    [x, y],
    [x + b, y],
    [x + b, y + h],
    [x, y + h],
  ],
  antwort = elements => ({
    version: 0.6,
    generator: 'Overpass API (erfunden)',
    osm3s: { timestamp_osm_base: '2026-12-24T18:05:11Z', copyright: 'ODbL' },
    elements,
  });
const lies = (...elements) => {
  const r = OSM.lies(antwort(elements), ort, 120);
  for (const d of [...r.dinge, ...r.haeuser]) {
    assert.equal(typeof GRUND.ding(d), 'object', JSON.stringify(d).slice(0, 200));
    assert.deepEqual(GRUND.ding(d), d, 'nichts daran ist unbrauchbar');
    assert.equal(d.quelle, 'osm');
    assert.ok(d.sicher > 0 && d.sicher <= 1);
    for (const r of [d.umriss, d.grundriss, ...(d.loecher || [])].filter(Boolean)) {
      assert.ok(GRUND.inhalt(r) > 0, 'gegen den Uhrzeigersinn');
      assert.notDeepEqual(r[0], r.at(-1), 'nicht geschlossen');
    }
    for (const q of [...(d.linie || []), ...(d.umriss || []), ...(d.x === undefined ? [] : [[d.x, d.y]])])
      assert.ok(Math.abs(q[0]) <= R && Math.abs(q[1]) <= R, 'im Quadrat');
  }
  return r;
};
// one element → its one thing
const eins = e => {
  const r = lies(e);
  assert.equal(r.dinge.length, 1, JSON.stringify(e.tags) + ': ' + r.dinge.length);
  return r.dinge[0];
};
const L = [
    [-20, 10],
    [20, 12],
  ],
  F = kiste(-30, -40, 25, 20);

// ---------------- ways ----------------
test('ways: kind, width and surface, measured or guessed and then marked', () => {
  const weg = tags => {
    const d = eins(strecke(L, tags));
    return [d.art, d.breite, !!d.breiteGeschaetzt, d.belag, !!d.belagGeschaetzt];
  };
  for (const [tags, soll] of [
    [{ highway: 'residential' }, ['strasse', 5, true, 'asphalt', true]],
    [{ highway: 'residential', width: '6,5 m', surface: 'sett' }, ['strasse', 6.5, false, 'pflaster', false]],
    [{ highway: 'secondary', lanes: '3' }, ['strasse', 9, true, 'asphalt', true]],
    [{ highway: 'service', surface: 'gravel' }, ['fahrweg', 3.5, true, 'kies', false]],
    [{ highway: 'service', service: 'driveway', est_width: '2.5' }, ['fahrweg', 2.5, false, 'pflaster', true]],
    [{ highway: 'track', tracktype: 'grade5' }, ['fahrweg', 3, true, 'gras', false]],
    [{ highway: 'footway', surface: 'concrete:plates' }, ['weg', 1.6, true, 'platten', false]],
    [{ highway: 'cycleway', surface: 'asphalt' }, ['radweg', 2, true, 'asphalt', false]],
    [{ highway: 'path', bicycle: 'designated', foot: 'designated' }, ['radweg', 2.5, true, 'asphalt', true]],
    [{ highway: 'path' }, ['pfad', 1, true, 'erde', true]],
    [{ highway: 'path', surface: 'wood', width: '120 cm' }, ['pfad', 1.2, false, 'holz', false]],
    [{ highway: 'steps' }, ['treppe', 1.5, true, 'platten', true]],
    [{ railway: 'tram' }, ['gleis', 2.6, true, 'kies', true]],
  ])
    assert.deepEqual(weg(tags), soll, JSON.stringify(tags));
  const d = eins(strecke(L, { highway: 'residential', name: 'Musterstraße' }));
  assert.deepEqual([d.typ, d.name, d.linie, 'bruecke' in d], ['weg', 'Musterstraße', L, false]);
  // a street with tracks in it is both
  assert.deepEqual(
    lies(strecke(L, { highway: 'tertiary', railway: 'tram' })).dinge.map(q => q.art),
    ['strasse', 'gleis']
  );
  const platz = eins(ring(F, { highway: 'pedestrian', area: 'yes', surface: 'paving_stones', name: 'Musterplatz' }));
  assert.deepEqual([platz.art, platz.belag, platz.umriss, 'linie' in platz], ['platz', 'pflaster', F, false]);
  assert.equal(eins(ring(F, { highway: 'residential' })).linie.length, 5, 'eine Ringstraße ist kein Platz');
});

test('a bridge is marked and gets its width from its outline', () => {
  const steg = strecke([[-5, 0], [5, 0]], { highway: 'footway', bridge: 'yes', layer: '1' }), // prettier-ignore
    d = lies(steg, ring(kiste(-5, -1.2, 10, 2.4), { man_made: 'bridge' })).dinge;
  assert.equal(d.length, 1);
  assert.deepEqual([d[0].bruecke, d[0].breite, 'breiteGeschaetzt' in d[0]], [true, 2.4, false]);
});

test('what is under the ground, indoors, planned or only paint on a road is left out', () => {
  for (const tags of [
    { highway: 'residential', tunnel: 'yes' },
    { highway: 'footway', layer: '-1' },
    { highway: 'proposed' },
    { highway: 'construction' },
    { highway: 'corridor' },
    { highway: 'footway', indoor: 'yes' },
    { highway: 'footway', footway: 'crossing' },
    { railway: 'abandoned' },
    { waterway: 'stream', tunnel: 'culvert' },
    { barrier: 'kerb' },
    { barrier: 'gate' },
  ])
    assert.deepEqual([lies(strecke(L, tags)).dinge, lies(strecke(L, tags)).unbekannt], [[], {}], JSON.stringify(tags));
  for (const tags of [
    { amenity: 'parking', parking: 'underground' },
    { leisure: 'swimming_pool', indoor: 'yes' },
    { landuse: 'residential' },
    { building: 'construction' },
    { building: 'yes', location: 'underground' },
  ]) {
    const r = lies(ring(F, tags));
    assert.deepEqual([r.dinge, r.haeuser, r.unbekannt], [[], [], {}], JSON.stringify(tags));
  }
  assert.deepEqual(lies(knoten(3, 3, { barrier: 'gate' }), knoten(4, 4, { amenity: 'bench' }), knoten(5, 5)).dinge, []);
});

// ---------------- water ----------------
test('water: streams with their width, outlines by kind and size', () => {
  const nass = e => {
    const d = eins(e);
    assert.equal(d.typ, 'wasser');
    return d;
  };
  const b = nass(
    strecke(L, { waterway: 'stream', width: '1.2', name: 'Musterbach', intermittent: 'yes', layer: '-1' })
  );
  assert.deepEqual([b.art, b.breite, 'breiteGeschaetzt' in b, b.name, b.trocken], ['bach', 1.2, false, 'Musterbach', true]); // prettier-ignore
  for (const [w, art, breite] of [
    ['ditch', 'graben', 1],
    ['drain', 'graben', 1],
    ['river', 'fluss', 12],
    ['canal', 'kanal', 8],
  ]) {
    const d = nass(strecke(L, { waterway: w }));
    assert.deepEqual([d.art, d.breite, d.breiteGeschaetzt], [art, breite, true]);
  }
  for (const [tags, art, P = F] of [
    [{ natural: 'water', water: 'pond' }, 'teich'],
    [{ natural: 'water', water: 'river' }, 'fluss'],
    [{ natural: 'water' }, 'teich'],
    [{ natural: 'water' }, 'see', kiste(-60, -60, 100, 100)],
    [{ leisure: 'swimming_pool' }, 'becken', kiste(0, 0, 8, 4)],
    [{ landuse: 'basin' }, 'becken'],
    [{ natural: 'water', water: 'basin', basin: 'infiltration' }, 'becken'],
    [{ amenity: 'fountain' }, 'becken', kiste(0, 0, 3, 3)],
    [{ waterway: 'riverbank' }, 'fluss'],
  ]) {
    const d = nass(ring(P, tags));
    assert.deepEqual([d.art, d.umriss, !!d.trocken], [art, P, !!tags.basin], JSON.stringify(tags));
  }
});

// ---------------- hedges, fences, walls ----------------
test('hedges, fences, walls: height and make, guesses marked', () => {
  const h = eins(strecke(L, { barrier: 'hedge', height: '2.2', genus: 'Carpinus' }));
  assert.deepEqual([h.typ, h.linie, h.breite, h.hoehe, 'hoeheGeschaetzt' in h, h.art], ['hecke', L, 1, 2.2, false, 'hainbuche']); // prettier-ignore
  const g = eins(strecke(L, { barrier: 'hedge' }));
  assert.deepEqual([g.hoehe, g.hoeheGeschaetzt], [1.7, true]);
  assert.equal(eins(ring(F, { barrier: 'hedge' })).linie.length, 5, 'rundherum, geschlossen');
  // ten metres are no hedge and no wall (Karlsaue, Kassel): the usual width, and it says so
  for (const [barrier, width, breite, geraten] of [
    ['hedge', '10', 1, true],
    ['hedge', '2.5', 2.5, undefined],
    ['wall', '10', 0.35, true],
    ['wall', '0.6', 0.6, undefined],
    ['city_wall', '4', 4, undefined],
  ]) {
    const d = eins(strecke(L, { barrier, width }));
    assert.deepEqual([d.breite, d.breiteGeschaetzt], [breite, geraten], barrier + ' ' + width);
  }
  for (const [tags, typ, art, hoehe] of [
    [{ barrier: 'fence', fence_type: 'chain_link', height: '1.5' }, 'zaun', 'draht', 1.5],
    [{ barrier: 'fence', fence_type: 'picket' }, 'zaun', 'latten', 1.2],
    [{ barrier: 'fence', material: 'wood' }, 'zaun', 'holz', 1.2],
    [{ barrier: 'fence', fence_type: 'railing' }, 'zaun', 'metall', 1.2],
    [{ barrier: 'fence' }, 'zaun', undefined, 1.2],
    [{ barrier: 'wall', wall: 'dry_stone' }, 'mauer', 'trocken', 1.2],
    [{ barrier: 'wall', material: 'brick' }, 'mauer', 'ziegel', 1.2],
    [{ barrier: 'wall', material: 'concrete', height: '2' }, 'mauer', 'beton', 2],
    [{ barrier: 'retaining_wall' }, 'mauer', 'stuetzmauer', 1.2],
  ]) {
    const d = eins(strecke(L, tags));
    assert.deepEqual([d.typ, d.art, d.hoehe, !!d.hoeheGeschaetzt], [typ, art, hoehe, !tags.height], JSON.stringify(tags)); // prettier-ignore
    if (typ === 'mauer') assert.equal(d.breite, 0.35);
  }
  // one line of the map can be two things: a meadow and the fence round it
  const zwei = lies(ring(F, { landuse: 'meadow', barrier: 'fence' })).dinge;
  assert.deepEqual(zwei.map(d => d.typ).sort(), ['flaeche', 'zaun']);
});

test('a hedge drawn as an area: its middle line if it is narrow, else shrubs', () => {
  const gerade = eins(ring(kiste(-10, 5, 24, 1.4), { barrier: 'hedge', area: 'yes' }));
  assert.equal(gerade.typ, 'hecke');
  nah(gerade.breite, 1.4, 0.05);
  nah(GBFORM.laenge(gerade.linie), 24, 0.1);
  for (const q of gerade.linie) nah(q[1], 5.7, 0.05);
  // round a corner: 20 m and 15 m, 1.2 m wide
  const ecke = eins(
    ring([[0, 0], [20, 0], [20, 15], [18.8, 15], [18.8, 1.2], [0, 1.2]], { barrier: 'hedge', area: 'yes' }) // prettier-ignore
  );
  nah(ecke.breite, 1.2, 0.15);
  nah(GBFORM.laenge(ecke.linie), 33.8, 1.5);
  assert.ok(ecke.linie.length <= 8, ecke.linie.length + ' Punkte');
  for (const q of ecke.linie) assert.ok(Math.min(Math.abs(q[1] - 0.6), Math.abs(q[0] - 19.4)) < 0.75, q + '');
  const breit = eins(ring(kiste(0, 0, 12, 9), { barrier: 'hedge', area: 'yes' }));
  assert.deepEqual([breit.typ, breit.art], ['flaeche', 'gehoelz']);
});

// ---------------- trees ----------------
test('trees: place, crown, height and kind; guesses are marked', () => {
  const b = eins(knoten(4.25, -7.5, { natural: 'tree', species: "Tilia cordata 'Greenspire'", height: '14', diameter_crown: '8.5' })); // prettier-ignore
  assert.deepEqual(b, { typ: 'baum', x: 4.25, y: -7.5, krone: 8.5, hoehe: 14, art: 'linde', quelle: 'osm', sicher: 0.9 }); // prettier-ignore
  const g = eins(knoten(1, 1, { natural: 'tree' }));
  assert.deepEqual([g.krone, g.hoehe, g.geschaetzt, 'art' in g], [7, 9.45, true, false]);
  const jung = eins(knoten(1, 1, { natural: 'tree', height: '3' }));
  assert.ok(jung.krone < 2.5 && jung.hoehe === 3 && jung.geschaetzt, 'ein junger Baum hat keine Krone von 7 m');
  for (const [tags, art] of [
    [{ genus: 'Quercus' }, 'eiche'],
    [{ taxon: 'Acer platanoides' }, 'ahorn'],
    [{ 'genus:de': 'Rosskastanie' }, 'kastanie'],
    [{ 'species:de': 'Hain-Buche' }, 'hainbuche'],
    [{ 'species:de': 'Blutbuche' }, 'buche'],
    [{ 'species:de': 'Eberesche' }, 'eberesche'],
    [{ 'species:de': 'Weidenblättrige Birne' }, 'birne'],
    [{ species: 'Prunus domestica' }, 'pflaume'],
    [{ species: 'Prunus avium' }, 'kirsche'],
    [{ genus: 'Larix', leaf_type: 'needleleaved' }, 'laerche'],
    [{ leaf_type: 'needleleaved' }, 'nadelbaum'],
    [{ leaf_type: 'broadleaved', genus: 'Erfundus' }, 'laubbaum'],
  ])
    assert.equal(eins(knoten(1, 1, { natural: 'tree', ...tags })).art, art, JSON.stringify(tags));
  const s = eins(knoten(2, 3, { natural: 'shrub', genus: 'Syringa' }));
  assert.deepEqual([s.typ, s.krone, s.hoehe, s.art], ['strauch', 1.8, 1.8, 'flieder']);
});

test('a row of trees: one every nine metres, or those that are drawn already', () => {
  const reihe = lies(strecke([[-36, 5], [0, 5], [0, 41]], { natural: 'tree_row', genus: 'Populus' })).dinge; // prettier-ignore
  assert.equal(reihe.length, 9);
  assert.ok(reihe.every(b => b.typ === 'baum' && b.reihe === true && b.sicher === 0.5 && b.art === 'pappel'));
  assert.deepEqual([reihe[0].x, reihe[0].y, reihe[8].x, reihe[8].y], [-36, 5, 0, 41]);
  nah(reihe[1].x - reihe[0].x, 9, 0.02);
  const stellen = [[0, 0], [7, 0], [15, 1]], // prettier-ignore
    da = lies(
      strecke(stellen, { natural: 'tree_row', species: 'Betula pendula' }),
      ...stellen.map((q, i) => knoten(...q, { natural: 'tree', ...(i ? {} : { genus: 'Acer' }) }))
    ).dinge;
  assert.deepEqual(da.map(b => [b.x, b.y, b.art]), [[0, 0, 'ahorn'], [7, 0, 'birke'], [15, 1, 'birke']]); // prettier-ignore
  assert.ok(da.every(b => !b.reihe && b.sicher === 0.9));
});

// ---------------- areas ----------------
test('areas: the ground as the schema names it', () => {
  for (const [tags, art, holz] of [
    [{ landuse: 'forest', leaf_type: 'mixed' }, 'wald', 'misch'],
    [{ natural: 'wood', leaf_type: 'broadleaved' }, 'wald', 'laub'],
    [{ natural: 'scrub' }, 'gehoelz'],
    [{ natural: 'shrubbery' }, 'gehoelz'],
    [{ landuse: 'meadow' }, 'wiese'],
    [{ landuse: 'grass' }, 'rasen'],
    [{ landuse: 'farmland' }, 'acker'],
    [{ landuse: 'orchard' }, 'obst'],
    [{ landuse: 'vineyard' }, 'wein'],
    [{ landuse: 'allotments' }, 'garten'],
    [{ landuse: 'cemetery' }, 'friedhof'],
    [{ leisure: 'garden' }, 'garten'],
    [{ leisure: 'park' }, 'park'],
    [{ leisure: 'playground' }, 'spielplatz'],
    [{ leisure: 'pitch' }, 'sportplatz'],
    [{ amenity: 'parking' }, 'parkplatz'],
    [{ amenity: 'parking', parking: 'surface' }, 'parkplatz'],
    [{ natural: 'sand' }, 'sand'],
    [{ natural: 'heath' }, 'heide'],
    [{ natural: 'wetland', wetland: 'reedbed' }, 'schilf'],
    [{ natural: 'wetland', wetland: 'bog' }, 'moor'],
  ]) {
    const d = eins(ring(F.slice().reverse(), tags));
    assert.deepEqual([d.typ, d.art, d.holz], ['flaeche', art, holz], JSON.stringify(tags));
    nah(GRUND.inhalt(d.umriss), 500, 0.5);
  }
});

test('a multipolygon out of split ways, with a hole; a second outline is a thing of its own', () => {
  const aussen = kiste(-50, -50, 80, 60),
    loch = kiste(-20, -30, 10, 12),
    r = lies(
      multi(
        [
          teil('outer', [aussen[0], aussen[1], aussen[2]]),
          teil('inner', [loch[0], loch[1], loch[2]]),
          teil('outer', [aussen[0], aussen[3], aussen[2]]), // drawn the other way
          teil('inner', [loch[2], loch[3], loch[0]]),
          teil('outer', [...kiste(40, 40, 10, 10), [40, 40]]),
          teil('outer', [[90, 90], [95, 90]]), // prettier-ignore
          { type: 'node', ref: 1, role: 'label', ...p([0, 0]) },
        ],
        { landuse: 'forest' }
      )
    ).dinge;
  assert.equal(r.length, 2);
  assert.equal(r[0].loecher.length, 1);
  nah(GRUND.inhalt(r[0].umriss), 4800, 0.5);
  nah(GRUND.inhalt(r[0].loecher[0]), 120, 0.1);
  assert.ok(!('loecher' in r[1]));
});

// ---------------- the edge ----------------
test('cut at the radius and ten metres: a road that comes back is two, areas end at the edge, a house stays whole', () => {
  const r = lies(
    strecke([[-50, 100], [-50, 200], [0, 200], [0, 100]], { highway: 'service' }), // prettier-ignore
    ring(kiste(100, -20, 300, 40), { landuse: 'farmland' }),
    ring(kiste(-3000, -3000, 6000, 6000), { landuse: 'forest' }),
    ring(kiste(124, 50, 10, 8), { building: 'yes' }),
    ring(kiste(128, 80, 10, 8), { building: 'yes' }),
    knoten(129, 0, { natural: 'tree' }),
    knoten(131, 0, { natural: 'tree' }),
    strecke([[200, 200], [300, 200]], { highway: 'service' }) // prettier-ignore
  );
  const wege = r.dinge.filter(d => d.typ === 'weg');
  assert.deepEqual(
    wege.map(d => d.linie),
    [[[-50, 100], [-50, 130]], [[0, 130], [0, 100]]] // prettier-ignore
  );
  const [acker, wald] = r.dinge.filter(d => d.typ === 'flaeche');
  nah(GRUND.inhalt(acker.umriss), 30 * 40, 0.5);
  nah(GRUND.inhalt(wald.umriss), 260 * 260, 0.5, 'was alles umschließt');
  assert.equal(r.dinge.filter(d => d.typ === 'baum').length, 1);
  assert.equal(r.haeuser.length, 1);
  nah(GRUND.inhalt(r.haeuser[0].grundriss), 80, 0.1);
});

// ---------------- houses ----------------
test('houses: outline, use, height, storeys, roof; a court is a hole', () => {
  const [h] = lies(
    ring(F, { building: 'house', height: '8.5', 'building:levels': '2', 'roof:shape': 'gabled' })
  ).haeuser;
  assert.deepEqual(h, { typ: 'haus', grundriss: F, funktion: 'wohnhaus', hoehe: 8.5, geschosse: 2, dach: 'sattel', quelle: 'osm', sicher: 0.9 }); // prettier-ignore
  for (const [tags, funktion, dach] of [
    [{ building: 'yes' }, undefined, undefined],
    [{ building: 'garage', 'roof:shape': 'flat' }, 'garage', 'flach'],
    [{ building: 'shed', 'roof:shape': 'skillion' }, 'schuppen', 'pult'],
    [{ building: 'barn', 'roof:shape': 'half-hipped' }, 'scheune', 'krueppelwalm'],
    [{ building: 'greenhouse' }, 'gewaechshaus', undefined],
    [{ building: 'office' }, 'buero', undefined],
    [{ building: 'roof' }, 'ueberdachung', undefined],
  ]) {
    const [d] = lies(ring(F, tags)).haeuser;
    assert.deepEqual([d.funktion, d.dach], [funktion, dach], JSON.stringify(tags));
    assert.ok(GRUND.DACH.includes(d.dach) || d.dach === undefined);
  }
  // where the ridge runs: across the way the water runs off. The low side of a pent roof lies to its right
  for (const [tags, az] of [
    [{ 'roof:shape': 'gabled', 'roof:direction': '100' }, 10],
    [{ 'roof:shape': 'hipped', 'roof:direction': 'SE' }, 45],
    [{ 'roof:shape': 'skillion', 'roof:direction': 'S' }, 90],
    [{ 'roof:shape': 'skillion', 'roof:direction': 'hoch' }, undefined],
    [{ 'roof:direction': '100' }, undefined],
  ])
    assert.equal(lies(ring(F, { building: 'house', ...tags })).haeuser[0].az, az, JSON.stringify(tags));
  const [q] = lies(ring(F, { building: 'house', 'roof:shape': 'gabled', 'roof:orientation': 'across', 'roof:height': '3 m' })).haeuser; // prettier-ignore
  assert.deepEqual([q.quer, q.dachhoehe], [true, 3]);
  const [hof] = lies(
    multi([teil('outer', [...F, F[0]]), teil('inner', [...kiste(-24, -36, 8, 8), [-24, -36]])], { building: 'school' })
  ).haeuser;
  assert.equal(hof.loecher.length, 1);
});

// ---------------- what nobody foresaw ----------------
test('unknown values are counted, nothing throws, nothing of people is kept', () => {
  const r = lies(
    strecke(L, { highway: 'teleporter' }),
    strecke(L, { highway: 'teleporter' }),
    strecke(L, { highway: 'constructor' }),
    strecke(L, { highway: 'footway', surface: 'lava', width: 'schmal' }),
    strecke(L, { barrier: 'force_field' }),
    strecke(L, { waterway: 'lavafall' }),
    ring(F, { building: 'spaceship', 'roof:shape': 'spiral', height: 'hoch' }),
    ring(F, { natural: 'water', water: 'plasma' }),
    { type: 'way', id: 1, tags: { highway: 'path' } },
    { type: 'way', id: 2, geometry: [null, { lat: 'x' }], tags: { building: 'yes' } },
    { type: 'way', id: 3, geometry: [p([1, 1])], tags: { barrier: 'fence' } },
    { type: 'relation', id: 4, tags: { type: 'multipolygon', natural: 'water' } },
    { type: 'relation', id: 5, members: [{ type: 'way', role: 'outer' }], tags: { type: 'multipolygon', landuse: 'grass' } }, // prettier-ignore
    { type: 'node', id: 6, tags: { natural: 'tree' } },
    { type: 'node', id: 7 },
    { type: 'komet' },
    null,
    strecke(L, { landuse: 'grass' }), // an area that is not closed
    strecke(L, { barrier: 'hedge', species: 'Erfundus maximus' })
  );
  assert.deepEqual(r.unbekannt, {
    'highway=teleporter': 2,
    'highway=constructor': 1,
    'surface=lava': 1,
    'barrier=force_field': 1,
    'waterway=lavafall': 1,
    'building=spaceship': 1,
    'roof:shape=spiral': 1,
    'water=plasma': 1,
    'genus=erfundus': 1,
  });
  assert.deepEqual(r.dinge.map(d => d.typ), ['weg', 'wasser', 'hecke']); // prettier-ignore
  assert.deepEqual([r.dinge[0].belag, r.dinge[0].breiteGeschaetzt], ['pflaster', true]);
  assert.equal(r.haeuser.length, 1);
  const wer = { operator: 'Erika Mustermann', owner: 'Max Mustermann', 'contact:phone': '0123 456', 'addr:street': 'Mustermannweg', 'addr:housenumber': '7' }, // prettier-ignore
    q = lies(
      ring(F, { building: 'house', name: 'Haus Mustermann', ...wer }),
      ring(F, { leisure: 'garden', name: 'Garten Mustermann', ...wer }),
      strecke(L, { highway: 'service', ...wer }),
      knoten(0, 0, { natural: 'tree', name: 'Mustermanns Eiche', ...wer })
    );
  assert.equal(q.dinge.length + q.haeuser.length, 4);
  assert.doesNotMatch(JSON.stringify(q), /Musterm|0123/);
});

// ---------------- asking ----------------
const muster = antwort([strecke(L, { highway: 'residential' }), ring(F, { building: 'yes' })]);
// a net that writes down what it is asked: what(url) gives the answer or throws
const falsch = was => {
  const fragen = [],
    pausen = [];
  return {
    fragen,
    pausen,
    hole: async (url, art, o) => (fragen.push({ url, art, o }), was(url, fragen.length)),
    pause: async ms => void pausen.push(ms),
  };
};
// the two servers that websites may ask (the big one at overpass-api.de is for mappers only)
const ZWEI = ['https://overpass.private.coffee/api/interpreter', 'https://ovp.dresel.systems/api/interpreter'];

test('one request that holds the box around the place; the source is named', async () => {
  const netz = falsch(() => muster),
    gemeldet = [],
    r = await OSM.hole({ ort }, { netz, radius: 80, meldung: (...a) => gemeldet.push(a) });
  assert.equal(netz.fragen.length, 1);
  const { url, art, o } = netz.fragen[0];
  assert.deepEqual([url, art, o.versuche], [ZWEI[0], 'json', 1]);
  assert.equal(o.kopf['Content-Type'], 'application/x-www-form-urlencoded');
  assert.ok(o.koerper.startsWith('data=') && !/[\s"&]/.test(o.koerper.slice(5)));
  const q = decodeURIComponent(o.koerper.slice(5));
  // (a busy server lets in what asks for little)
  assert.match(q, /^\[out:json\]\[timeout:20\]\[maxsize:\d{8}\];/);
  assert.match(q, /out geom/);
  assert.equal(q.match(/out geom/g).length, 1);
  // 90 m to each side
  const [s, w, n, e] = /\((\d+\.\d+),(\d+\.\d+),(\d+\.\d+),(\d+\.\d+)\)/.exec(q).slice(1).map(Number);
  nah((n - s) * 111274, 180, 0.5);
  nah((e - w) * 68056, 180, 0.5);
  nah((n + s) / 2, ort.lat, 1e-6);
  nah((e + w) / 2, ort.lon, 1e-6);
  // balanced, and nobody is asked for
  for (const [a, b] of ['()', '[]']) assert.equal(q.split(a).length, q.split(b).length);
  assert.equal(q.split('"').length % 2, 1);
  assert.doesNotMatch(q, /operator|contact|owner|addr/);
  assert.equal(r.dinge.length, 1);
  assert.equal(r.haeuser.length, 1);
  assert.deepEqual(r.hinweise, []);
  assert.deepEqual(r.quelle, {
    was: 'Bäume, Hecken, Zäune, Wege',
    von: '© OpenStreetMap-Mitwirkende',
    lizenz: 'ODbL 1.0',
    stand: '2026-12-24',
    link: 'https://www.openstreetmap.org/copyright',
  });
  assert.ok(gemeldet.length && gemeldet.every(([t, a]) => typeof t === 'string' && a >= 0 && a <= 1));
});

test('the second server steps in: after an error, an empty answer, a time-out that says 200', async () => {
  const aus = art => () => {
    throw new NETZ.Fehler(art, 'overpass', 504);
  };
  for (const erste of [
    aus('status'),
    aus('zeit'),
    aus('inhalt'),
    () => null,
    () => ({}),
    () => ({
      ...muster,
      elements: [],
      remark: 'runtime error: Query timed out in "query" at line 3 after 21 seconds.',
    }),
    () => ({ ...muster, remark: 'runtime error: Query run out of memory using about 512 MB of RAM.' }),
  ]) {
    const netz = falsch((url, n) => (n === 1 ? erste() : muster)),
      r = await OSM.hole({ ort }, { netz });
    assert.deepEqual(
      netz.fragen.map(f => f.url),
      ZWEI
    );
    assert.equal(netz.fragen[0].o.koerper, netz.fragen[1].o.koerper);
    assert.deepEqual([r.dinge.length, r.hinweise, netz.pausen], [1, [], []]);
  }
  // a remark that is no error is not one
  const netz = falsch(() => ({ ...muster, remark: 'Welcome' }));
  assert.equal((await OSM.hole({ ort }, { netz })).dinge.length, 1);
  assert.equal(netz.fragen.length, 1);
});

test('both busy: they are left alone for a while, then asked again', async () => {
  const gemeldet = [],
    netz = falsch((url, n) => {
      if (n < 6) throw new NETZ.Fehler('status', 'overpass', n % 2 ? 504 : 429);
      return muster;
    }),
    r = await OSM.hole({ ort }, { netz, meldung: t => gemeldet.push(t) });
  assert.deepEqual(
    netz.fragen.map(f => f.url),
    [...ZWEI, ...ZWEI, ...ZWEI]
  );
  assert.equal(netz.pausen.length, 2);
  assert.ok(netz.pausen.every(ms => ms >= 10000 && ms <= 20000)); // „Please wait 10 seconds before you send another request.“
  assert.deepEqual([r.dinge.length, r.hinweise], [1, []]);
  assert.ok(new Set(gemeldet).size >= 3, gemeldet.join(' | ')); // and one is told what one is waiting for
});

test('both down for good: empty lists and one friendly sentence; giving up is passed on', async () => {
  const netz = falsch(() => {
      throw new NETZ.Fehler('netz', 'overpass');
    }),
    r = await OSM.hole({ ort }, { netz });
  assert.equal(netz.fragen.length, 6);
  assert.deepEqual([r.dinge, r.haeuser, r.unbekannt, r.quelle], [[], [], {}, null]);
  assert.equal(r.hinweise.length, 1);
  assert.match(r.hinweise[0], /^[A-ZÄÖÜ].*OpenStreetMap.*\.$/);
  assert.doesNotMatch(r.hinweise[0], /server|overpass|fehler|http|timeout/i);
  const stopp = falsch(() => {
    throw new NETZ.Fehler('abbruch', 'overpass');
  });
  await assert.rejects(OSM.hole({ ort }, { netz: stopp }), e => e.art === 'abbruch');
  assert.equal(stopp.fragen.length, 1);
});

test('through the real NETZ: a POST, once for each server', async () => {
  const gefragt = [],
    holen = async (url, o) => {
      gefragt.push([url, o.method, o.headers['Content-Type'], o.body.slice(0, 5)]);
      return gefragt.length === 1
        ? { ok: false, status: 504 }
        : { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(muster)).buffer };
    },
    r = await OSM.hole({ ort }, { netz: NETZ.mach({ holen }) });
  assert.equal(r.dinge.length, 1);
  assert.deepEqual(
    gefragt.map(g => g.slice(1)),
    Array(2).fill(['POST', 'application/x-www-form-urlencoded', 'data='])
  );
});
