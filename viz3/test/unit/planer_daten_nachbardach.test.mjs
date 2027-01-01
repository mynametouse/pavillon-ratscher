// A house nobody measured gets the roof of its neighbours (src/grund/daten/nachbardach.js), and which official houses nobody measured (haeuser.js ehrlich). Every house here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { HAEUSER } from '../../src/grund/daten/haeuser.js';
import { NACHBARDACH } from '../../src/grund/daten/nachbardach.js';
import { PASSEND } from '../../src/grund/daten/passend.js';

const eck = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
  haus = (x, y, b, t, dach, traufe, first, w = {}) => ({ typ: 'haus', grundriss: eck(x, y, b, t), dach, traufe, first, az: 0, neigung: dach === 'flach' ? 0 : 42, funktion: 'wohnhaus', quelle: 'lod2', ...w }), // prettier-ignore
  // an outline of the open map with the usual roof
  umriss = (x, y, b, t, w = {}) => PASSEND.haus({ typ: 'haus', grundriss: eck(x, y, b, t), quelle: 'basemap', funktion: 'wohnhaus', ...w }), // prettier-ignore
  rund = mach => [-22, 0, 22].flatMap(y => [-44, -22, 22, 44].map((x, i) => mach(x, y, i)));

test('among flat roofs it is flat and as high as they are', () => {
  const h = umriss(0, 0, 10, 9),
    L = [h, ...rund((x, y, i) => haus(x, y, 10, 9, 'flach', 6 + 0.1 * i, 6 + 0.1 * i))],
    [a, ...rest] = NACHBARDACH.rate(L);
  assert.equal(h.dach, 'unbekannt');
  assert.ok(a.dach === 'flach' && a.first === a.traufe && a.first >= 6 && a.first <= 6.3, JSON.stringify(a));
  assert.ok(a.dachGeschaetzt && a.hoeheGeschaetzt);
  assert.equal(a.quelle, 'lod2'); // what the official houses told is never kept
  rest.forEach((q, i) => assert.equal(q, L[i + 1]));
});
test('among gables it has theirs, the ridge as in its row', () => {
  // terraced houses 6 m wide and 10 m deep, the ridge along the row, one of them new
  const reihe = [0, 1, 2, 3, 4, 5].map(i => haus(6 * i, 0, 6, 10, 'sattel', 5.6, 9.8, { az: 90 }));
  reihe[3] = umriss(18, 0, 6, 10);
  const a = NACHBARDACH.rate([...reihe, ...rund((x, y) => haus(x, y + 40, 6, 10, 'sattel', 5.7, 9.9, { az: 92 }))])[3];
  assert.equal(a.dach, 'sattel');
  assert.ok(Math.abs(a.traufe - 5.6) < 0.2 && Math.abs(a.first - 9.8) < 0.2, JSON.stringify([a.traufe, a.first]));
  assert.ok(Math.abs(a.az - 90) < 1, String(a.az));
  // a narrow house under the same eaves has no spire
  const s = NACHBARDACH.rate([umriss(0, 0, 9.5, 4.4), ...rund((x, y) => haus(x, y, 10, 9, 'sattel', 4, 9, { az: 90 }))])[0]; // prettier-ignore
  assert.ok(s.first - s.traufe < 3.6, JSON.stringify([s.traufe, s.first]));
});
test('who does not count, and who is left alone', () => {
  const garagen = rund((x, y) => haus(x, y, 6, 8, 'flach', 2.6, 2.6, { funktion: 'garage' })),
    geraten = rund((x, y) => umriss(x + 5, y + 9, 10, 9)),
    [u] = NACHBARDACH.rate([umriss(0, 0, 10, 9), ...garagen, ...geraten]);
  assert.equal(u.dach, 'unbekannt'); // nobody to ask
  assert.equal(u.quelle, 'basemap');
  const flache = rund((x, y) => haus(x, y, 10, 9, 'flach', 6, 6)),
    L = [
      umriss(0, 0, 10, 9, { geaendert: true }),
      umriss(0, 11, 5, 6, { funktion: 'garage' }),
      haus(12, 11, 6, 7, 'sattel', 3, 5),
      { ...umriss(0, -12, 10, 9), quelle: undefined }, // drawn by hand
    ];
  NACHBARDACH.rate([...L, ...flache]).slice(0, 4).forEach((h, i) => assert.equal(h, L[i], 'untouched: ' + i)); // prettier-ignore
});
test('a whole new quarter beside three blocks of flats does not become one of them', () => {
  const neu = rund((x, y) => umriss(x, y, 10, 9)),
    L = NACHBARDACH.rate([umriss(0, 0, 10, 9), ...neu, ...[0, 1, 2].map(i => haus(-30 + 30 * i, 42, 26, 11, 'flach', 14.5, 14.5))]); // prettier-ignore
  for (const h of L.slice(0, 13)) assert.ok(h.dach !== 'flach' && h.traufe < 7, JSON.stringify(h));
});
test('an official house without a height gets the usual one when nobody stands around', () => {
  const [a] = NACHBARDACH.rate([haus(0, 0, 10, 9, 'unbekannt', undefined, undefined, { hoeheGeschaetzt: true, dachGeschaetzt: true, neigung: undefined })]); // prettier-ignore
  assert.ok(a.traufe > 3.5 && a.first > a.traufe + 1 && a.dachGeschaetzt && a.hoeheGeschaetzt, JSON.stringify(a));
});

test('the ridge of an official box runs along the house, not to the north as the box had it', () => {
  const kasten = { ...haus(0, 0, 14, 8, 'flach', 3, 3, { az: 0 }), flaechen: [eck(0, 0, 14, 8).map(p => [...p, 3])] },
    [a] = NACHBARDACH.rate([HAEUSER.ehrlich(kasten, 'wohnhaus'), ...rund((x, y) => haus(x, y, 14, 8, 'sattel', 4, 8, { az: 90 }))]); // prettier-ignore
  assert.deepEqual([a.dach, Math.round(a.az)], ['sattel', 90]);
});

// what the photo shows (dachlicht.js): the shares of five answers
const sicht = o => () => ({ flach: 0.01, laengs: 0.01, quer: 0.01, walm: 0.01, leer: 0.01, ...o }),
  // … asked in a street of gables, their ridges from east to west
  imBild = (h, S) => NACHBARDACH.rate([h, ...rund((x, y) => haus(x, y, 12, 9, 'sattel', 4.2, 8.4, { az: 90 }))], S && { sicht: sicht(S) })[0]; // prettier-ignore

test('the photo shows what the neighbours cannot know', () => {
  const u = umriss(0, 0, 12, 9),
    flach = imBild(u, { flach: 0.96 });
  assert.deepEqual([flach.dach, flach.quelle, flach.dachGeschaetzt, flach.hoeheGeschaetzt], ['flach', 'lod2', true, true]); // prettier-ignore
  assert.ok(flach.first > 5.9 && flach.first < 6.6, 'two storeys: ' + flach.first);
  const quer = imBild(u, { quer: 0.96 });
  assert.deepEqual([quer.dach, Math.round(quer.az) % 180], ['sattel', 0]);
  assert.ok(Math.abs(quer.traufe - 4.2) < 0.1 && Math.abs(quer.first - 8.4) < 0.1, JSON.stringify([quer.traufe, quer.first])); // prettier-ignore
  const walm = imBild(u, { walm: 0.96 });
  assert.deepEqual([walm.dach, Math.round(walm.az)], ['walm', 90]);
  assert.ok(Math.abs(walm.traufe - 4.2) < 0.1 && walm.first > 6 && walm.first < 7.5, JSON.stringify([walm.traufe, walm.first])); // prettier-ignore
  assert.equal(imBild(umriss(0, 0, 10, 9.6), { walm: 0.96 }).dach, 'zelt');
});
test('a street of one kind outweighs a photo that is not sure', () => {
  const h = imBild(umriss(0, 0, 12, 9), { flach: 0.5, laengs: 0.46 });
  assert.deepEqual([h.dach, Math.round(h.az)], ['sattel', 90]);
});
test('trees over the house, or a photo older than it: the street alone tells', () => {
  const u = umriss(0, 0, 12, 9);
  assert.deepEqual(imBild(u, { flach: 0.2, leer: 0.77 }), imBild(u));
  assert.deepEqual(NACHBARDACH.rate([u], { sicht: () => null }), NACHBARDACH.rate([u]));
});
test('where nobody was measured the photo is enough', () => {
  const u = umriss(0, 0, 12, 9),
    zeig = S => NACHBARDACH.rate([u, umriss(20, 0, 10, 9)], { sicht: sicht(S) })[0],
    [q, f] = [zeig({ quer: 0.96 }), zeig({ flach: 0.96 })];
  assert.deepEqual([q.dach, Math.round(q.az) % 180, q.quelle], ['sattel', 0, 'basemap']); // (nothing official in it)
  assert.ok(q.traufe > 3.5 && q.first > q.traufe + 2, JSON.stringify([q.traufe, q.first]));
  assert.ok(f.dach === 'flach' && f.first > 5.9 && f.first < 6.6, JSON.stringify([f.dach, f.first]));
  // a tent over a small house stands on two full storeys, and is flatter than a gable
  const z = NACHBARDACH.rate([umriss(0, 0, 10, 9.6)], { sicht: sicht({ walm: 0.96 }) })[0];
  assert.ok(z.dach === 'zelt' && Math.abs(z.traufe - 6.2) < 0.01 && z.first > 8 && z.first < 8.7, JSON.stringify([z.dach, z.traufe, z.first])); // prettier-ignore
  // … nor in what somebody has set for the house next door
  const eigen = {
    ...umriss(20, 0, 10, 9),
    dach: 'flach',
    traufe: 3,
    first: 3,
    geaendert: true,
    hoeheGeschaetzt: undefined,
  };
  assert.equal(NACHBARDACH.rate([u, eigen], { sicht: sicht({ flach: 0.96 }) })[0].quelle, 'basemap');
});
test('in a new quarter the houses the photo shows speak for the one it hardly shows', () => {
  const u = umriss(0, 0, 12, 9),
    unklar = { flach: 0.4, laengs: 0.55 },
    zeig = S => NACHBARDACH.rate([u, ...rund((x, y) => umriss(x, y, 12, 9))], { sicht: h => sicht(h === u ? unklar : S)() })[0].dach; // prettier-ignore
  assert.equal(zeig({ flach: 0.96 }), 'flach');
  assert.equal(zeig({ laengs: 0.96 }), 'sattel');
  // where the photo is older than the houses they tell nothing
  assert.equal(zeig({ flach: 0.2, leer: 0.77 }), 'sattel');
});
test('houses wall to wall and of one size have one kind of roof: the row decides together', () => {
  // how flat each looks on the photo: in the row two of five are in doubt, and the others are not
  const schein = [0.12, 0.7, 0.1, 0.72, 0.08],
    reihe = weit => schein.map((f, i) => umriss(6 * i + weit * i, 0, 6, 10)),
    daecher = (L, f = k => schein[k], w = {}) => {
      const sicht = h => (k => ({ flach: f(k), laengs: 0.1 * (1 - f(k)), quer: 0.9 * (1 - f(k)), walm: 0, leer: 0 }))(L.indexOf(h)); // prettier-ignore
      return NACHBARDACH.rate(L, { sicht, ...w }).map(h => h.dach);
    };
  assert.deepEqual(daecher(reihe(0)), ['sattel', 'sattel', 'sattel', 'sattel', 'sattel']);
  // with a gap between them each has its own
  assert.deepEqual(daecher(reihe(9)), ['sattel', 'flach', 'sattel', 'flach', 'sattel']);
  // … and so it is the other way round
  assert.deepEqual(
    daecher(reihe(0), k => 1 - schein[k]),
    ['flach', 'flach', 'flach', 'flach', 'flach']
  );
  // the block of flats at the end of the row is another house
  const mit = [...reihe(0), umriss(30, -6, 30, 14)];
  assert.equal(daecher(mit, k => (k < 5 ? schein[k] : 0.9))[5], 'flach');
  // one that was measured speaks, too, but what the heights see of a house weighs more
  const neben = [
    haus(-6, 0, 6, 10, 'sattel', 5.6, 9.8, { az: 90 }),
    umriss(0, 0, 6, 10),
    haus(6, 0, 6, 10, 'sattel', 5.6, 9.8, { az: 90 }),
  ];
  assert.equal(daecher(neben, () => 0.9)[1], 'sattel');
  const hoch = () => ({ flach: 0.99, laengs: 0, quer: 0.01, walm: 0, pult: 0, mass: { flach: [6.2, 6.2] }, neben: 0.1, mittel: 6, hang: 0 }); // prettier-ignore
  assert.equal(daecher(neben, () => 0.9, { hoch })[1], 'flach');
});
test('looking takes time: the photo is asked about the forty nearest', () => {
  const gefragt = new Set(),
    viele = Array.from({ length: 60 }, (_, i) => umriss(20 * (i % 10), 20 * Math.floor(i / 10), 12, 9));
  NACHBARDACH.rate(viele, { sicht: h => (gefragt.add(h), null) });
  assert.equal(gefragt.size, 40);
  assert.ok(gefragt.has(viele[0]) && !gefragt.has(viele[59]));
});
test('only houses nobody measured are looked at', () => {
  const gefragt = [],
    u = umriss(0, 0, 12, 9),
    g = umriss(0, 11, 5, 6, { funktion: 'garage' });
  NACHBARDACH.rate([u, g, umriss(0, -12, 10, 9, { geaendert: true }), ...rund((x, y) => haus(x, y, 12, 9, 'sattel', 4.2, 8.4))], { sicht: h => (gefragt.push(h), null) }); // prettier-ignore
  assert.deepEqual(gefragt, [u]);
});

// what the measured heights show (dachhoch.js): the shares of four answers, and the eaves and the top each of them would have
const hoch = (o, mass) => () => ({
    flach: 0.01,
    laengs: 0.01,
    quer: 0.01,
    walm: 0.01,
    neben: 0.2,
    ...o,
    ...(mass ? { mass } : {}),
  }),
  strasse = rund((x, y) => haus(x, y, 12, 9, 'sattel', 4.2, 8.4, { az: 90 }));
test('measured heights tell the form and how high it is, whatever the street has', () => {
  const u = umriss(0, 0, 12, 9),
    M = { flach: [6.4, 6.4], quer: [5, 7.8], walm: [5.8, 8.3] };
  for (const L of [[u], [u, ...strasse]]) {
    const wie = o => NACHBARDACH.rate(L, { hoch: h => (h === u ? hoch(o, M)() : null) })[0],
      [f, q, w] = [wie({ flach: 0.97 }), wie({ quer: 0.97 }), wie({ walm: 0.97 })];
    assert.deepEqual([f.dach, f.traufe, f.first], ['flach', 6.4, 6.4]);
    assert.deepEqual([q.dach, Math.round(q.az) % 180, q.traufe, q.first], ['sattel', 0, 5, 7.8]);
    assert.deepEqual([w.dach, w.traufe, w.first], ['walm', 5.8, 8.3]);
    for (const h of [f, q, w]) assert.equal(h.hoeheGeschaetzt, undefined, 'the heights are measured');
  }
});
test('heights that fit no form well leave the heights of the neighbours', () => {
  const u = umriss(0, 0, 12, 9),
    [a] = NACHBARDACH.rate([u, ...strasse], { hoch: h => (h === u ? hoch({ laengs: 0.4, quer: 0.3, flach: 0.25 })() : null) }); // prettier-ignore
  assert.ok(a.dach === 'sattel' && a.hoeheGeschaetzt && Math.abs(a.traufe - 4.2) < 0.1, JSON.stringify(a));
});
test('a pent roof the heights show: its low side and its heights', () => {
  const u = umriss(0, 0, 12, 9),
    M = { laengs: [3, 4.6], pult: [2.8, 4.9, 270] },
    wie = pult => NACHBARDACH.rate([u, ...strasse], { hoch: h => (h === u ? hoch({ laengs: 0.97 - pult, pult }, M)() : null) })[0]; // prettier-ignore
  const a = wie(0.9);
  assert.deepEqual([a.dach, a.az, a.traufe, a.first, a.hoeheGeschaetzt], ['pult', 270, 2.8, 4.9, undefined]);
  assert.ok(a.dachGeschaetzt, 'nine in ten are not sure enough');
  assert.equal(wie(0.2).dach, 'sattel');
});
test('a house with a terrace or a low wing: the higher part has its form, the lower one a flat roof', () => {
  const u = umriss(-8, -4.5, 17, 9),
    teile = { haupt: eck(-8, -4.5, 12, 9), neben: [{ P: eck(4, -4.5, 5, 9), z: 3.1 }] },
    M = { flach: [6.2, 6.2], laengs: [5, 9] },
    wie = o => NACHBARDACH.rate([u, ...strasse], { hoch: h => (h === u ? { ...hoch(o, M)(), teile } : null) })[0],
    [f, g] = [wie({ flach: 0.97 }), wie({ laengs: 0.97 })];
  assert.deepEqual([f.dach, f.traufe, f.first], ['flach', 6.2, 6.2]);
  assert.deepEqual(f.flaechen.map(F => [F.length, ...new Set(F.map(p => p[2]))]), [[4, 6.2], [4, 3.1]]); // prettier-ignore
  assert.deepEqual([g.dach, g.az, g.traufe, g.first], ['sattel', 90, 5, 9]);
  assert.equal(g.flaechen.length, 3);
  assert.deepEqual([...new Set(g.flaechen.flat().map(p => p[2]))].sort(), [3.1, 5, 9]);
  assert.equal(f.grundriss, u.grundriss);
  // (a wing lower down stays where nobody measured the heights of the form that won)
  assert.equal(wie({ quer: 0.97 }).flaechen, undefined);
});
test('a large building beside houses, a heating plant, has the heights that were measured; a garage under a tree has not', () => {
  const t = umriss(0, 0, 24, 16, { funktion: 'technik' }),
    g = umriss(0, 0, 6, 5, { funktion: 'garage' }),
    wie = h => NACHBARDACH.rate([h, ...strasse], { hoch: q => (q === h ? hoch({ flach: 0.97 }, { flach: [7.4, 7.4] })() : null) })[0]; // prettier-ignore
  assert.deepEqual([wie(t).first, wie(t).hoeheGeschaetzt], [7.4, undefined]);
  assert.equal(wie(g), g);
});
test('the photo and the measured heights are heard together', () => {
  const u = umriss(0, 0, 12, 9),
    wie = (S, H) => NACHBARDACH.rate([u], { sicht: sicht(S), hoch: hoch(H, { flach: [6, 6], laengs: [4, 8] }) })[0].dach; // prettier-ignore
  // a tree in the heights, a shadow in the photo
  assert.equal(wie({ flach: 0.97 }, { flach: 0.45, laengs: 0.5 }), 'flach');
  assert.equal(wie({ flach: 0.8, laengs: 0.15 }, { laengs: 0.97 }), 'sattel');
});

test('a default height is one only to the centimetre, and only where no roof around is as high', () => {
  const flach = (a, h) => ({ typ: 'haus', grundriss: eck(0, 0, a / 8, 8), dach: 'flach', az: 0, traufe: h, first: h, neigung: 0, flaechen: [eck(0, 0, a / 8, 8).map(p => [...p, h])] }), // prettier-ignore
    zahl = (h, w, L) => ((f = HAEUSER.ehrlich(h, w, L)) => [f.dach, f.first, !!f.hoeheGeschaetzt])(),
    um = h => [flach(90, h - 0.2), flach(80, h + 0.1), flach(100, h + 0.02)],
    nie = ['unbekannt', undefined, true];
  // a new house: 9 m in Baden-Württemberg, 3 m in Saxony, Berlin, Thuringia
  assert.deepEqual(zahl(flach(90, 9), 'wohnhaus'), nie);
  assert.deepEqual(zahl(flach(90, 3), ''), nie);
  assert.deepEqual(zahl(flach(90, 3), 'wohnhaus', [flach(90, 3), flach(100, 3), flach(80, 3), flach(80, 3)]), nie); // a whole new quarter
  // flat houses of three storeys, a street of bungalows
  assert.deepEqual(zahl(flach(60, 9), 'wohnhaus', um(9)), ['flach', 9, false]);
  assert.deepEqual(zahl(flach(140, 3), 'wohnhaus', um(3)), ['flach', 3, false]);
  assert.deepEqual(zahl(flach(60, 9.01), 'wohnhaus'), ['flach', 9.01, false]);
  assert.deepEqual(zahl(flach(60, 2.98), 'wohnhaus'), ['flach', 2.98, false]);
  // a garage of 3 m is a garage
  assert.deepEqual(zahl(flach(36, 3), 'garage'), ['flach', 3, true]);
  assert.deepEqual(zahl(flach(50, 3), ''), ['flach', 3, true]);
});

test('a dwelling lower than its door was measured while it was being built', () => {
  const haus = (a, h, w = {}) => ({ typ: 'haus', grundriss: eck(0, 0, a / 8, 8), dach: 'flach', az: 0, traufe: h, first: h, neigung: 0, flaechen: [eck(0, 0, a / 8, 8).map(p => [...p, h])], ...w }), // prettier-ignore
    nie = (...x) => (f => f.traufe === undefined && f.dach === 'unbekannt' && f.hoeheGeschaetzt && !f.flaechen)(HAEUSER.ehrlich(...x)); // prettier-ignore
  assert.ok(nie(haus(229, 1.23), 'wohnhaus'));
  assert.ok(nie(haus(96, 1.6), ''));
  assert.ok(nie(haus(1000, 1.03), 'buero'));
  assert.ok(nie(haus(80, 1.5, { dach: 'sattel', traufe: 0.4, neigung: 14 }), 'wohnhaus'));
  // what may be so low: a terrace, a yard shed, a barn in the slope, a bungalow under its slab
  for (const [a, h, w] of [[30, 1.2, 'wohnhaus'], [229, 1.23, 'gewerbe'], [60, 1.5, 'garage'], [60, 1.5, 'halle'], [90, 2.1, 'wohnhaus']]) assert.ok(!nie(haus(a, h), w), `${a} ${h} ${w}`); // prettier-ignore
});

test('in the opened garden: a house the official model does not have yet looks like its street', () => {
  const alt = rund((x, y) => haus(x, y, 10, 9, 'flach', 6.2, 6.2)),
    paket = { ort: { lat: 52.4, lon: 13 }, bestand: [umriss(0, 0, 10, 9, { id: 'h1' }), umriss(-22, 0, 10, 9, { id: 'h2' })], umgebung: { haeuser: alt.filter(h => h.grundriss[0][0] !== -22 || h.grundriss[0][1]).map(h => umriss(...h.grundriss[0], 10, 9)) } }, // prettier-ignore
    vorher = JSON.stringify(paket),
    p = FRISCH.lege(paket, alt);
  assert.deepEqual(p.bestand.map(h => [h.id, h.dach, h.first, h.quelle, !!h.dachGeschaetzt]), [['h1', 'flach', 6.2, 'lod2', true], ['h2', 'flach', 6.2, 'lod2', false]]); // prettier-ignore
  assert.equal(JSON.stringify(paket), vorher);
});
