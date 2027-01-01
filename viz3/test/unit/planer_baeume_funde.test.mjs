// „Das habe ich gefunden“ (src/grund/baeume/funde_rein.js): the list behind the page – pure, in node. docs/planer/baeume.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { FUNDEREIN as F } from '../../src/grund/baeume/funde_rein.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const paket = (mehr = {}) => ({
  v: 1,
  id: 'probe',
  name: 'Probe',
  ort: { lat: 52.4042, lon: 13.0385, land: 'DE', bundesland: 'BB', hoehe: 35 },
  grenze: [
    [-15, -20],
    [15, -20],
    [15, 20],
    [-15, 20],
  ],
  bestand: [
    {
      id: 'haus1',
      typ: 'haus',
      grundriss: [
        [-6, 8],
        [6, 8],
        [6, 16],
        [-6, 16],
      ],
      traufe: 4,
      first: 8,
      dach: 'sattel',
      quelle: 'lod2',
      sicher: 0.95,
    },
  ],
  ...mehr,
});
const funde = () => [
  { typ: 'baum', x: -8, y: -8, krone: 6, hoehe: 8, sicher: 0.9, quelle: 'luftbild' },
  { typ: 'baum', x: 4, y: -5, krone: 4, hoehe: 5, sicher: 0.3, quelle: 'luftbild' },
  { typ: 'strauch', x: 9, y: 2, krone: 1.6, hoehe: 1.4, sicher: 0.45, quelle: 'luftbild' },
  { typ: 'hecke', linie: [[-14.6, -19], [-14.6, 5]], breite: 1.2, hoehe: 1.8, sicher: 0.8, quelle: 'luftbild' }, // prettier-ignore
  { typ: 'baum', x: 22, y: 0, krone: 7, hoehe: 9, sicher: 0.8, quelle: 'luftbild' },
  { typ: 'baum', x: 24, y: 12, krone: 5, hoehe: 7, sicher: 0.2, quelle: 'luftbild' },
];
const von = (Z, typ) => Z.dinge.filter(d => d.typ === typ);
const heil = P => {
  const r = GRUND.lies(P);
  assert.deepEqual(r.fehler, []);
  assert.deepEqual(r.hinweise, []);
  return r.paket;
};

test('the finds come in: inside the border to choose, beyond it only to look at', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  assert.deepEqual(Z.zaehle(), { haus: 1, baum: 2, strauch: 1, hecke: 1, offen: 2 });
  assert.equal(Z.aussen.length, 2);
  assert.equal(new Set(Z.dinge.map(d => d.id)).size, Z.dinge.length, 'each has a name of its own');
  // a trunk right on the border belongs to the property
  const R = F.neu(paket());
  R.finde([{ typ: 'baum', x: 15.6, y: 0, krone: 5, hoehe: 6, sicher: 0.8, quelle: 'luftbild' }]);
  assert.equal(von(R, 'baum').length, 1);
});

test('nothing twice: a tree of the maps and the same one in the photo are one, with the crown of the photo', () => {
  const Z = F.neu(
    paket({
      bestand: [{ id: 'baum1', typ: 'baum', x: -7.2, y: -8.5, krone: 4, art: 'linde', quelle: 'osm', sicher: 0.7 }],
    })
  );
  Z.finde(funde());
  const B = von(Z, 'baum');
  assert.equal(B.length, 2);
  const L = B.find(d => d.id === 'baum1');
  assert.equal(L.art, 'linde');
  assert.equal(L.krone, 6);
  nah(L.x, -8, 0.01);
  assert.ok(L.sicher >= 0.8, 'two sources agree');
  // … a hedge that is there already does not come again
  const H = F.neu(paket({ bestand: [{ id: 'h', typ: 'hecke', linie: [[-15, -20], [-15, 6]], breite: 1, quelle: 'osm' }] })); // prettier-ignore
  H.finde(funde());
  assert.equal(von(H, 'hecke').length, 1);
  // … and bushes inside a hedge are the hedge
  H.finde([{ typ: 'strauch', x: -14.8, y: -2, krone: 1.5, hoehe: 1.5, sicher: 0.6, quelle: 'luftbild' }]);
  assert.equal(von(H, 'strauch').length, 0);
});

test('yes and no: confirmed is sure, taken away is remembered, both can be undone', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  const [u1, u2] = Z.offen();
  Z.ja(u1.id);
  assert.equal(Z.ding(u1.id).sicher, 1);
  assert.equal(Z.ding(u1.id).quelle, 'luftbild');
  Z.weg(u2.id);
  assert.equal(Z.ding(u2.id), null);
  assert.equal(Z.entfernt.length, 1);
  assert.equal(Z.offen().length, 0);
  assert.deepEqual(Z.kann, { zurueck: true, vor: false });
  Z.zurueck();
  assert.ok(Z.ding(u2.id));
  assert.equal(Z.entfernt.length, 0);
  Z.zurueck();
  assert.equal(Z.offen().length, 2);
  assert.deepEqual(Z.kann, { zurueck: false, vor: true });
  Z.vor();
  assert.equal(Z.offen().length, 1);
  Z.zurueck();
  Z.alle('weg');
  assert.equal(Z.offen().length, 0);
  assert.equal(Z.entfernt.length, 2);
  Z.zurueck();
  Z.alle('ja');
  assert.equal(Z.dinge.filter(d => d.sicher === 1).length, 2);
});

test('one after the other: always the nearest uncertain one', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  const erst = Z.naechstes([-15, 20]),
    d = Z.ding(erst);
  assert.ok(F.unsicher(d));
  Z.ja(erst);
  const zweit = Z.naechstes(F.mitte(d));
  assert.notEqual(zweit, erst);
  Z.weg(zweit);
  assert.equal(Z.naechstes([0, 0]), null);
});

test('a second search: what was confirmed, changed or taken away stays so', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  const gross = von(Z, 'baum').find(d => d.krone === 6);
  Z.ersetze(gross.id, F.mitKrone(gross, 7.5));
  const klein = Z.offen().find(d => d.typ === 'baum');
  Z.weg(klein.id);
  const P = heil(Z.paket());
  // the packet goes on its way and comes back
  const Y = F.neu(P);
  Y.finde(funde().map(d => ({ ...d, x: d.x === undefined ? undefined : d.x + 0.3 })));
  const B = von(Y, 'baum');
  assert.equal(B.length, 1, 'the tree taken away does not come back, the other is not doubled');
  assert.equal(B[0].krone, 7.5);
  assert.equal(B[0].sicher, 1);
  assert.equal(Y.offen().length, 1, 'the shrub is still open');
  assert.equal(heil(Y.paket()).umgebung.baeume.length, 1, 'the neighbour’s tree only once');
});

test('the packet: what was drawn on the photo stands in the garden, the uncertain too; taken up again it is as open as before', () => {
  const Z = F.neu(paket({ umgebung: { radius: 120, baeume: [[40, 0, 5, 7]], haeuser: [] } }));
  Z.finde(funde());
  const P = Z.paket(),
    r = heil(P);
  assert.deepEqual(r.bestand.map(d => d.typ).sort(), ['baum', 'baum', 'haus', 'hecke', 'strauch']);
  assert.equal(P.offen, undefined);
  assert.equal(P.entfernt, undefined);
  assert.equal(F.neu(r).offen().length, 2);
});

test('an older packet kept the uncertain things apart: they are open again, and come along from now on', () => {
  const nah = (x, sicher) => ({ typ: 'baum', x, y: 0, krone: 4, hoehe: 6, sicher, quelle: 'luftbild' }),
    Z = F.neu(heil({ ...paket(), offen: [nah(3, 0.3), nah(-5, 0.4)] })),
    vorher = paket().bestand.length;
  assert.equal(Z.offen().length, 2);
  const P = Z.paket();
  assert.equal(P.offen, undefined);
  assert.equal(P.bestand.length, vorher + 2);
  assert.deepEqual(P.bestand.slice(-2).map(d => d.sicher), [0.3, 0.4]); // prettier-ignore
});

test('the neighbours’ trees go along unasked, also those that are only likely: nobody can confirm them', () => {
  const Z = F.neu(paket({ umgebung: { radius: 120, baeume: [[40, 0, 5, 7]], haeuser: [] } })),
    nah = (x, sicher) => ({ typ: 'baum', x, y: 0, krone: 5, hoehe: 7, sicher, quelle: 'luftbild' });
  Z.finde([nah(22, 0.8), nah(-24, 0.32), nah(-31, 0.12)]);
  assert.deepEqual(
    heil(Z.paket()).umgebung.baeume.map(b => b[0]),
    [40, 22, -24]
  );
});

test('a neighbour’s tree set by hand is there once: on the list, not in umgebung, too', () => {
  const Z = F.neu(paket({ umgebung: { radius: 120, baeume: [[-24, 3, 6, 9], [40, 0, 5, 7]] } })); // prettier-ignore
  Z.finde(funde());
  const aussen = () => Z.aussen.filter(d => d.typ === 'baum').length;
  assert.equal(aussen(), 4, 'two from the photo, two from the maps');
  Z.setze({ typ: 'baum', x: 22.4, y: 0.3, krone: 6.5 });
  Z.setze({ typ: 'baum', x: -24.2, y: 3.1, krone: 6 });
  assert.equal(aussen(), 2, 'nothing pale under it');
  const P = heil(Z.paket());
  assert.equal(P.bestand.filter(d => d.quelle === 'hand').length, 2);
  assert.deepEqual(P.umgebung.baeume, [[40, 0, 5, 7]]);
  // … taken back: the neighbour’s again
  Z.zurueck();
  Z.zurueck();
  assert.equal(heil(Z.paket()).umgebung.baeume.length, 3);
});

test('beyond the border one sees what the maps know there, near by, and no tree twice', () => {
  const haus = x => ({ grundriss: [[x, 0], [x + 9, 0], [x + 9, 8], [x, 8]], traufe: 4, first: 7 }); // prettier-ignore
  const Z = F.neu(paket({ umgebung: { radius: 120, haeuser: [haus(20), haus(90)], baeume: [[21.7, 0.2, 6, 9], [-20, 3, 4, 5], [100, 3, 4, 5]] } })); // prettier-ignore
  Z.finde(funde());
  const A = Z.aussen;
  assert.deepEqual(A.map(d => d.typ).sort(), ['baum', 'baum', 'baum', 'haus']);
  assert.equal(heil(Z.paket()).umgebung.haeuser.length, 2, 'in the packet all of them stay');
  assert.equal(Z.treffer(24, 4, 0.3).length, 0, 'not to be chosen');
});

test('by hand: a tree, a hedge, a shed – sure at once, from hand', () => {
  const Z = F.neu(paket());
  const b = Z.setze({ typ: 'baum', x: 1.23456, y: -10, krone: 5 });
  assert.deepEqual([Z.ding(b).quelle, Z.ding(b).sicher, Z.ding(b).x, Z.ding(b).hoehe > 3], ['hand', 1, 1.23, true]);
  Z.setze({ typ: 'hecke', linie: [[0, -19], [10, -19], [14, -15]] }); // prettier-ignore
  const w = Z.winkel(8, 10);
  nah(((w % 90) + 90) % 90, 0, 0.01, 'beside the house: parallel to its wall');
  const s = Z.setze(F.gebaeude('schuppen', 9, -3, 3, 2.5, 30));
  const d = Z.ding(s);
  nah(Math.abs(GRUND.inhalt(d.grundriss)), 7.5, 0.05);
  assert.equal(d.funktion, 'schuppen');
  heil(Z.paket());
  // what one has set oneself simply goes, without a note
  Z.weg(s);
  assert.equal(Z.entfernt.length, 0);
});

test('hands on a shed: a corner moves with the one opposite fixed, it stays a rectangle; it turns about its middle', () => {
  const d = F.gebaeude('schuppen', 0, 0, 3, 2.5, 20),
    gegen = d.grundriss[3],
    e = F.mitEcke(d, 1, [4, -3]);
  nah(e.grundriss[3][0], gegen[0], 0.011);
  nah(e.grundriss[3][1], gegen[1], 0.011);
  const P = e.grundriss,
    seite = i => [P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]];
  nah(seite(0)[0] * seite(1)[0] + seite(0)[1] * seite(1)[1], 0, 0.12, 'right angles');
  assert.ok(GRUND.inhalt(P) > 0, 'counter-clockwise');
  const g = F.gedreht(d, 90);
  nah(Math.abs(GRUND.inhalt(g.grundriss)), 7.5, 0.06);
  nah(F.mitte(g)[0], 0, 0.02);
});

test('a house no map knows yet: its usual size, along the border however far that is, and so far from it', () => {
  const grenze = F.rechteck(0, 0, 30, 40, 20),
    Z = F.neu(paket({ bestand: [], grenze }));
  assert.deepEqual([Z.zaehle().haus, Z.winkel(0, 0)], [undefined, 0]); // (a shed looks 14 m around, the border is 15 m away)
  const w = Z.winkel(0, 0, true);
  nah(((w % 90) + 90) % 90, 20, 0.05);
  const id = Z.setze(F.gebaeude('wohnhaus', 0, 0, undefined, undefined, w)),
    d = Z.ding(id);
  assert.deepEqual([F.masse(d), d.dach, d.traufe, d.first, d.quelle], [[11, 9], 'sattel', 4.2, 8, 'hand']);
  assert.ok(F.formbar(d) && Z.zaehle().haus === 1);
  nah(Z.rand(d), 10.5, 0.02, 'its long side along the long side of the garden');
  // the measures of its plan are typed in: the middle stays, the direction too
  const e = F.mitMassen(d, 12.3, 8.1);
  assert.deepEqual(F.masse(e), [12.3, 8.1]);
  nah(F.mitte(e)[0], 0, 0.02);
  nah(F.mitte(e)[1], 0, 0.02);
  nah(Z.rand(e), 15 - 8.1 / 2, 0.02);
  // across the border it is below 0: so far it stands on the neighbour's ground
  const q = (20 * Math.PI) / 180;
  nah(Z.rand(F.verschoben(d, 12 * Math.cos(q), 12 * Math.sin(q))), -1.5, 0.02);
  // what it is brings roof and height along, and the usual size as long as nobody has said another one
  Z.aendere(id, { funktion: 'garage' });
  assert.deepEqual([Z.ding(id).dach, Z.ding(id).traufe, Z.ding(id).first, F.masse(Z.ding(id))], ['flach', 2.7, 2.7, [6, 3]]); // prettier-ignore
  Z.ersetze(id, F.mitMassen(Z.ding(id), 7, 3.5));
  Z.aendere(id, { funktion: 'carport' });
  assert.deepEqual([Z.ding(id).first, F.masse(Z.ding(id))], [2.4, [7, 3.5]]);
  Z.ersetze(id, F.mitMassen(Z.ding(id), 11, 9));
  Z.aendere(id, { funktion: 'wohnhaus' });
  Z.aendere(id, { traufe: 5.8, first: 9.6 }); // (two floors)
  assert.deepEqual([Z.ding(id).dach, Z.ding(id).traufe, Z.ding(id).first], ['sattel', 5.8, 9.6]);
  heil(Z.paket());
  assert.deepEqual(F.ARTEN.funktion.map(a => a[0]).sort(), Object.keys(F.BAU).sort());
});

test('the doors of a house drawn by hand: they stay on their walls when it gets other measures, is turned or pulled at a corner, and are guessed anew when it becomes a garage', () => {
  const Z = F.neu(paket({ bestand: [] })),
    id = Z.setze(F.gebaeude('wohnhaus', 0, 0, 10, 8, 30)),
    // how far along which wall each door is
    wo = d => d.tueren.map(t => {
      const P = d.grundriss,
        L = P.map((a, i) => {
          const b = P[(i + 1) % 4],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
            q = [t.x - a[0], t.y - a[1]];
          return { i, k: (q[0] * u[0] + q[1] * u[1]) / l, ab: Math.abs(q[0] * u[1] - q[1] * u[0]) };
        }).sort((x, y) => x.ab - y.ab);
      return [t.art, L[0].i, Math.round(L[0].k * 20) / 20, L[0].ab < 0.03];
    }); // prettier-ignore
  const P = Z.ding(id).grundriss,
    an = (i, k) => ({ x: P[i][0] + (P[(i + 1) % 4][0] - P[i][0]) * k, y: P[i][1] + (P[(i + 1) % 4][1] - P[i][1]) * k });
  Z.tueren(id, [
    { ...an(0, 0.3), art: 'terrasse' },
    { ...an(2, 0.5), art: 'haustuer' },
  ]);
  const soll = [['terrasse', 0, 0.3, true], ['haustuer', 2, 0.5, true]], // prettier-ignore
    d = Z.ding(id);
  assert.deepEqual(wo(d), soll);
  for (const [was, q] of Object.entries({
    masse: F.mitMassen(d, 13, 7),
    gedreht: F.gedreht(d, 70),
    ecke: F.mitEcke(d, 2, [9, 9]),
    verschoben: F.verschoben(d, 3, -4),
  }))
    // prettier-ignore
    assert.deepEqual(wo(q), soll, was);
  Z.aendere(id, { dach: 'walm' });
  assert.equal(Z.ding(id).tueren.length, 2);
  Z.aendere(id, { funktion: 'garage' });
  assert.ok(!('tueren' in Z.ding(id)));
});

test('what somebody has said is no guess any more: the height of a wall, the eaves and the roof of a house', () => {
  const p = paket(),
    mauer = { id: 'm1', typ: 'mauer', linie: [[-10, 0], [0, 0]], hoehe: 1.5, breite: 0.4, hoeheGeschaetzt: true, quelle: 'basemap', sicher: 0.9 }; // prettier-ignore
  p.bestand = [{ ...p.bestand[0], quelle: 'lod2', dach: 'walm', dachGeschaetzt: true, hoeheGeschaetzt: true }, mauer];
  const Z = F.neu(p);
  Z.aendere('m1', { hoehe: 0.9 });
  assert.equal(Z.ding('m1').hoehe, 0.9);
  assert.ok(!('hoeheGeschaetzt' in Z.ding('m1')), 'the wall');
  Z.aendere('haus1', { traufe: 5 });
  assert.ok(
    !('hoeheGeschaetzt' in Z.ding('haus1')) && Z.ding('haus1').dachGeschaetzt,
    'the eaves say nothing about the roof'
  );
  Z.aendere('haus1', { dach: 'sattel' });
  assert.ok(!('dachGeschaetzt' in Z.ding('haus1')) && Z.ding('haus1').geaendert, 'the roof');
});

test('what the photo shows where the new house stands is not there; it is again when the house moves on; a shed may stand below a crown', () => {
  const Z = F.neu(paket({ bestand: [] })),
    orte = (Y = Z) => von(Y, 'baum').map(d => [d.x, d.y].join()).sort(); // prettier-ignore
  Z.finde(funde());
  Z.setze({ typ: 'baum', x: 6, y: -7, krone: 3 });
  const alle = ['-8,-8', '4,-5', '6,-7'],
    offen = Z.offen().length;
  assert.deepEqual(orte(), alle);
  Z.weg(Z.setze(F.gebaeude('schuppen', 4, -5)));
  assert.deepEqual(orte(), alle);
  const id = Z.setze(F.gebaeude('wohnhaus', 4, -5));
  assert.deepEqual(orte(), ['-8,-8', '6,-7']); // (what a hand has set stays where it was set)
  assert.deepEqual([Z.zaehle().baum, Z.offen().length, Z.entfernt.length], [2, offen - 1, 0]);
  assert.ok(!Z.treffer(4, -5, 0.1).some(q => Z.ding(q).typ === 'baum'));
  // the packet goes on its way without it; taken up again, with another look at the photo, it is as it was
  const P = heil(Z.paket());
  assert.equal(P.bestand.filter(d => d.typ === 'baum').length, 2);
  const Y = F.neu(P);
  Y.finde(funde());
  assert.deepEqual(orte(Y), ['-8,-8', '6,-7']);
  Y.weg(Y.dinge.find(d => d.typ === 'haus').id);
  assert.deepEqual(orte(Y), alle);
  Z.fasse();
  Z.ersetze(id, F.verschoben(Z.ding(id), -10, -2));
  Z.lasse();
  assert.deepEqual(orte(), ['4,-5', '6,-7']);
  Z.zurueck();
  assert.deepEqual(
    [orte(), F.mitte(Z.ding(id))],
    [
      ['-8,-8', '6,-7'],
      [4, -5],
    ]
  );
  Z.weg(id);
  assert.deepEqual(orte(), alle);
});

test('lines: a point moved, one more, one less; never fewer than two', () => {
  const d = { id: 'h', typ: 'hecke', linie: [[0, 0], [10, 0]], breite: 1 }; // prettier-ignore
  const e = F.mitPunkt(d, 1, [10, 4]);
  assert.deepEqual(e.linie[1], [10, 4]);
  assert.deepEqual(d.linie[1], [10, 0], 'the old one stays as it was');
  const m = F.punktDazu(d, 0, [5, 2]);
  assert.equal(m.linie.length, 3);
  assert.equal(F.punktWeg(m, 1).linie.length, 2);
  assert.equal(F.punktWeg(d, 0), null);
  assert.deepEqual(F.verschoben(d, 1, -1).linie, [[1, -1], [11, -1]]); // prettier-ignore
});

test('what lies under the pointer: the smallest first, and the handles of the chosen one', () => {
  const Z = F.neu(
    paket({
      bestand: [
        { id: 'gross', typ: 'baum', x: 0, y: 0, krone: 10 },
        { id: 'klein', typ: 'strauch', x: 1, y: 1, krone: 1.5 },
        { id: 'zaun', typ: 'zaun', linie: [[-10, -10], [10, -10]], hoehe: 1 }, // prettier-ignore
        { id: 'weg', typ: 'weg', linie: [[0, -9], [0, 9]], breite: 1.2 }, // prettier-ignore
      ],
    })
  );
  assert.deepEqual(Z.treffer(1, 1, 0.3), ['klein', 'gross']);
  assert.deepEqual(Z.treffer(0, -3, 0.3), ['gross', 'weg']);
  assert.deepEqual(Z.treffer(5, -9.8, 0.3), ['zaun']);
  assert.deepEqual(Z.treffer(-9, 9, 0.3), []);
  assert.equal(F.griff(Z.ding('gross'), 5.1, 0, 0.4).teil, 'krone');
  assert.equal(F.griff(Z.ding('gross'), 1, 2, 0.4).teil, 'mitte');
  assert.equal(F.griff(Z.ding('gross'), 7, 0, 0.4), null);
  assert.deepEqual(F.griff(Z.ding('zaun'), 9.9, -10.1, 0.4), { teil: 'punkt', i: 1 });
  assert.equal(F.griff(Z.ding('zaun'), 0.1, -10, 0.4).teil, 'neu');
  assert.equal(F.griff(Z.ding('zaun'), 5, -10, 0.4).teil, 'mitte');
});

test('the hut of an allotment, read from the photo: pulled about like one drawn by hand, and then it is theirs', () => {
  const laube = { typ: 'haus', funktion: 'laube', grundriss: F.rechteck(4, -10, 6, 4, 10), dach: 'sattel', traufe: 2.2, first: 3, quelle: 'luftbild', sicher: 0.6 }, // prettier-ignore
    baum = { typ: 'baum', x: 5, y: -10, krone: 5, hoehe: 6, sicher: 0.9, quelle: 'osm' },
    Z = F.neu(paket({ bestand: [baum], grenze: F.rechteck(0, 0, 30, 40, 0) }));
  Z.finde([laube]);
  const d = von(Z, 'haus')[0];
  assert.ok(F.formbar(d) && F.griff(d, 4, -10, 0.4).teil === 'mitte' && F.griff(d, ...d.grundriss[2], 0.4).teil === 'ecke'); // prettier-ignore
  assert.equal(Z.zaehle().baum, 1, 'no newer than the photo: the tree above it has not gone');
  // pulled across the lawn in one go: one step, and only its old place is remembered
  Z.fasse();
  for (let i = 1; i <= 8; i++) Z.ersetze(d.id, F.verschoben(d, -i, 0));
  Z.lasse();
  const steht = () => [Z.ding(d.id).quelle, Z.ding(d.id).sicher, Z.paket().entfernt];
  assert.deepEqual(steht(), ['hand', 1, [{ typ: 'haus', x: 4, y: -10 }]]);
  // taken back it is the find it was
  Z.zurueck();
  assert.deepEqual(steht(), ['luftbild', 0.6, undefined]);
  Z.vor();
  Z.finde([laube]);
  assert.deepEqual(von(Z, 'haus').map(h => h.id), [d.id], 'another look at the photo sets no second one where it was'); // prettier-ignore
  heil(Z.paket());
  // another roof does not move it: it stays a find, one somebody has agreed to
  const A = F.neu(paket({ bestand: [] }));
  A.finde([laube]);
  A.aendere(A.dinge[0].id, { dach: 'pult' });
  A.finde([laube]);
  assert.deepEqual(von(A, 'haus').map(h => [h.quelle, h.dach, h.sicher]), [['luftbild', 'pult', 1]]); // prettier-ignore
  // what the offices have measured keeps its corners
  assert.ok(!F.formbar({ ...d, quelle: 'lod2' }) && !F.formbar({ ...d, quelle: 'basemap' }));
});

test('a drag is one step; a step that changes nothing is none', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  const d = von(Z, 'baum')[0];
  Z.fasse();
  for (let i = 1; i <= 5; i++) Z.ersetze(d.id, F.verschoben(d, i, 0));
  assert.equal(Z.lasse(), true);
  nah(Z.ding(d.id).x, d.x + 5, 0.001);
  assert.equal(Z.ding(d.id).sicher, 1, 'what one has moved oneself is right');
  Z.zurueck();
  assert.equal(Z.ding(d.id).x, d.x);
  assert.equal(Z.kann.zurueck, false);
  Z.fasse();
  assert.equal(Z.lasse(), false);
  assert.equal(Z.kann.zurueck, false);
});

test('a search that ends in the middle of a drag: undoing takes back the drag, not what was found', () => {
  const Z = F.neu(paket());
  const id = Z.setze({ typ: 'baum', x: 6, y: -14, krone: 3 }),
    d = Z.ding(id);
  Z.fasse();
  Z.ersetze(id, F.verschoben(d, 1, 0));
  Z.finde(funde());
  Z.ersetze(id, F.verschoben(d, 2, 0));
  assert.equal(Z.lasse(), true);
  const n = Z.dinge.length;
  Z.zurueck();
  assert.equal(Z.dinge.length, n);
  // the tree was set while the photo was looked at: that can be taken back as well, and what was found stays
  Z.zurueck();
  assert.equal(Z.dinge.length, n - 1);
  assert.equal(Z.kann.zurueck, false);
});

test('beside a line: the direction across it at its middle, and never downwards', () => {
  const q = L => F.quer({ typ: 'hecke', linie: L, breite: 1 });
  nah(q([[0, 0], [10, 0]])[1], 1, 1e-9); // prettier-ignore
  nah(q([[10, 0], [0, 0]])[1], 1, 1e-9); // prettier-ignore
  assert.deepEqual(q([[0, 0], [0, 10]]).map(v => Math.round(v * 1e6) / 1e6 + 0), [1, 0]); // prettier-ignore
  const s = q([[0, 0], [10, 10], [10, 11]]); // prettier-ignore
  nah(s[0], -Math.SQRT1_2, 1e-9);
  nah(s[1], Math.SQRT1_2, 1e-9);
});

test('a kind chosen: the height follows, unless it was set by hand; a roof changed is no longer the measured one', () => {
  const Z = F.neu(paket());
  const id = Z.setze({ typ: 'baum', x: 0, y: -10, krone: 5 });
  Z.aendere(id, { art: 'birke' });
  nah(Z.ding(id).hoehe, 11.5, 1.2, 'a birch with a crown of 5 m');
  Z.aendere(id, { hoehe: 7 });
  Z.aendere(id, { art: 'apfel' });
  assert.equal(Z.ding(id).hoehe, 7);
  Z.aendere(id, { art: '' });
  assert.equal(Z.ding(id).art, undefined);
  Z.aendere(id, { krone: 99, hoehe: -3 });
  assert.ok(Z.ding(id).krone <= 45 && Z.ding(id).hoehe >= 0.3);
  const H = F.neu(paket());
  H.dinge[0].flaechen = [[[0, 0, 4], [1, 0, 4], [1, 1, 5]]]; // prettier-ignore
  H.aendere('haus1', { dach: 'walm' });
  assert.equal(H.ding('haus1').flaechen, undefined);
  assert.equal(H.ding('haus1').dach, 'walm');
});

test('a tree that is a shrub; a plant that is there already is not set twice', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  const u = Z.offen().find(d => d.typ === 'baum');
  Z.andersrum(u.id);
  const d = Z.ding(u.id);
  assert.deepEqual([d.typ, d.sicher, d.id, d.krone], ['strauch', 1, u.id, u.krone]);
  assert.ok(d.hoehe > 0.4 && d.hoehe <= 7);
  heil(Z.paket());
  Z.zurueck();
  assert.equal(Z.ding(u.id).typ, 'baum');
  assert.equal(Z.hier({ x: u.x + 0.6, y: u.y, krone: 4 }), u.id);
  assert.equal(Z.hier({ x: u.x + 4, y: u.y, krone: 4 }), null);
});

test('the border helps: points snap to corners and sides, a whole side at once', () => {
  const Z = F.neu(paket());
  assert.deepEqual(Z.fang([14.7, -19.6], 0.8).p, [15, -20]);
  const s = Z.fang([3, -19.5], 0.8);
  nah(s.p[1], -20, 1e-9);
  assert.equal(Z.fang([0, 0], 0.8), null);
  assert.deepEqual(Z.seite([2, -19.4], 1), [
    [-15, -20],
    [15, -20],
  ]);
  assert.equal(Z.seite([0, 0], 1), null);
});

test('every kind of choice is known and has a measure', () => {
  for (const g of F.ARTEN.baum)
    for (const [id, name] of g.arten) assert.ok(id && name && F.groesse('baum', id).h > 0, id);
  for (const g of F.ARTEN.strauch) for (const [id, name] of g.arten) assert.ok(id && name, id);
  assert.ok(F.ARTEN.hecke.length && F.ARTEN.zaun.length && F.ARTEN.weg.length);
  for (const g of [...F.ARTEN.baum, ...F.ARTEN.strauch])
    for (const [id] of g.arten) assert.ok(F.baumart(id), `${id}: a tree of today's planner`);
  assert.deepEqual(
    [F.baumart('apfel'), F.baumart('linde'), F.baumart('palme'), F.baumart(undefined)],
    ['apple', 'linde', null, null]
  );
  // the names in the example gardens are among them
  const alle = new Set(F.ARTEN.baum.flatMap(g => g.arten.map(a => a[0])));
  for (const a of ['apfel', 'kirsche', 'birke', 'birne', 'erle', 'weide', 'walnuss', 'pflaume'])
    assert.ok(alle.has(a), a);
});

test('a hedge round a corner keeps its width there', () => {
  const P = F.streifen(
    [
      [0, 0],
      [10, 0],
      [10, 8],
    ],
    1
  );
  assert.deepEqual(P, [
    [0, -0.5],
    [10.5, -0.5],
    [10.5, 8],
    [9.5, 8],
    [9.5, 0.5],
    [0, 0.5],
  ]);
  assert.equal(F.streifen([[0, 0], [5, 0]], 2).length, 4); // prettier-ignore
});

test('thirty doubtful finds: only the likeliest are asked about, sure ones all stay', () => {
  const Z = F.neu(paket()),
    L = Array.from({ length: 30 }, (_, i) => ({
      typ: 'baum',
      x: -12 + (i % 6) * 5,
      y: -8 + Math.floor(i / 6) * 4,
      krone: 1.5,
      hoehe: 4,
      sicher: 0.2 + i / 100,
      quelle: 'luftbild',
    }));
  Z.finde([...L, { typ: 'baum', x: 0, y: 11, krone: 4, hoehe: 6, sicher: 0.9, quelle: 'luftbild' }]);
  const n = Z.offen().length;
  assert.ok(n >= 8 && n <= 20, String(n));
  assert.ok(Math.min(...Z.offen().map(d => d.sicher)) > 0.3);
  assert.ok(Z.dinge.some(d => d.krone === 4 && d.sicher === 0.9));
});

// ---------------- yards, ways and sheds, which the second look at the photo finds (boden_fund.js) ----------------
const kiste = (x, y, b, h) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]], // prettier-ignore
  boden = () => [
    { typ: 'haus', funktion: 'schuppen', grundriss: kiste(-14, -19, 3, 4), sicher: 0.8, quelle: 'luftbild' },
    { typ: 'flaeche', art: 'hof', umriss: kiste(6, 8, 6, 12), belag: 'pflaster', sicher: 0.9, quelle: 'luftbild' },
    { typ: 'flaeche', art: 'terrasse', umriss: kiste(-4, 4, 6, 4), belag: 'platten', sicher: 0.8, quelle: 'luftbild' },
  ],
  wer = Z => Z.dinge.map(d => d.id + (d.sicher === 1 ? '!' : ''));

test('what the second look brings comes to what is there: nothing else moves or is renamed, and undoing does not take it out', () => {
  const Z = F.neu(paket());
  // (a shed that was measured from the air is one of the first look's)
  Z.finde([...funde(), { typ: 'haus', funktion: 'schuppen', grundriss: kiste(10, -19, 3, 3), quelle: 'hoehen' }]);
  const vorher = Z.dinge,
    baum = Z.dinge.find(d => d.typ === 'baum').id;
  Z.ja(baum);
  assert.equal(Z.boden(boden()), 3);
  assert.deepEqual(Z.dinge.slice(0, vorher.length).map(d => d.id), vorher.map(d => d.id)); // prettier-ignore
  assert.deepEqual(Z.dinge.slice(vorher.length).map(d => d.art || d.funktion), ['schuppen', 'hof', 'terrasse']); // prettier-ignore
  assert.equal(new Set(Z.dinge.map(d => d.id)).size, Z.dinge.length);
  Z.zurueck();
  assert.equal(Z.ding(baum).sicher, 0.9);
  assert.equal(Z.dinge.length, vorher.length + 3);
  assert.deepEqual([Z.zaehle().flaeche, Z.zaehle().klein, Z.zaehle().offen], [2, 2, F.neu(paket()).finde(funde()).zaehle().offen]); // prettier-ignore
});

test('a second search: a yard nobody touched makes room for the new one, one that was changed stays and is not there twice, one that was taken away stays away', () => {
  const Z = F.neu(paket()),
    winkel = [[-14, 17], [-14, -10], [-12, -10], [-12, 15], [14, 15], [14, 17]], // prettier-ignore
    L = [...boden(), { typ: 'weg', umriss: winkel, sicher: 0.8, quelle: 'luftbild' }];
  Z.finde(funde());
  Z.boden(L);
  const [hof, weg] = [Z.dinge.find(d => d.art === 'hof').id, Z.dinge.find(d => d.typ === 'weg').id];
  Z.aendere(hof, { belag: 'kies' });
  Z.weg(weg);
  Z.finde(funde());
  Z.boden(L.map(d => (d.art === 'hof' ? { ...d, umriss: kiste(6.3, 8, 5.8, 12) } : d)));
  assert.deepEqual(Z.dinge.filter(d => d.typ === 'flaeche').map(d => [d.art, d.belag]).sort(), [['hof', 'kies'], ['terrasse', 'platten']]); // prettier-ignore
  assert.equal(Z.dinge.filter(d => d.typ === 'weg').length, 0);
  assert.equal(Z.dinge.filter(d => d.funktion === 'schuppen').length, 1);
});

test('the next look at the photo is told of the buildings one knows, not of those the last one only suggested', () => {
  const Z = F.neu(paket()),
    schuppen = { typ: 'haus', funktion: 'schuppen', grundriss: kiste(2, -14, 3, 3), hoehe: 2.4, quelle: 'luftbild', sicher: 0.75 }; // prettier-ignore
  Z.finde([{ ...schuppen, grundriss: kiste(9, -14, 3, 3), quelle: 'hoehen', sicher: 0.9 }]);
  Z.boden([schuppen]);
  const arten = () => Z.haeuser().map(d => d.funktion);
  assert.equal(Z.dinge.filter(d => d.funktion === 'schuppen').length, 2);
  assert.deepEqual(arten(), paket().bestand.filter(d => d.grundriss).map(d => d.funktion)); // prettier-ignore
  Z.ja(Z.dinge.find(d => d.quelle === 'luftbild' && d.funktion === 'schuppen').id);
  assert.deepEqual(arten().slice(-1), ['schuppen']);
});

test('what the map draws and the photo shows as a yard is there once; what somebody has drawn stays', () => {
  const weg = (id, quelle) => ({ id, typ: 'weg', linie: [[8, 19], [8, 9]], breite: 1.5, quelle }), // prettier-ignore
    platz = { id: 'p', typ: 'flaeche', art: 'parkplatz', umriss: kiste(6, 8.5, 6, 11), quelle: 'osm' },
    wiese = { id: 'w', typ: 'flaeche', art: 'wiese', umriss: kiste(-15, -20, 30, 40), quelle: 'osm' },
    garage = { id: 'g', typ: 'haus', funktion: 'garage', grundriss: kiste(-14, -18.5, 3, 4), quelle: 'hand', sicher: 1 }, // prettier-ignore
    quer = { ...weg('q', 'osm'), linie: [[-15, 12], [8, 12]] }, // prettier-ignore
    bei = (...mehr) => {
      const Z = F.neu(paket({ bestand: [...paket().bestand, ...mehr] }));
      Z.boden(boden().slice(0, 2));
      return Z.dinge.slice(1).map(d => (/^(a|b|p|q|w|g)$/.test(d.id) ? d.id : d.art || d.funktion));
    };
  assert.deepEqual(bei(weg('a', 'osm'), quer, weg('b', 'hand')), ['q', 'b', 'schuppen', 'hof']);
  // … and the same when the map’s ways come later than the photo
  const Z = F.neu(paket());
  Z.boden(boden().slice(0, 2));
  assert.equal(Z.dazu({ bestand: [weg('a', 'osm'), quer] }), 1);
  assert.deepEqual(bei(platz), ['p', 'schuppen']);
  // (a few parking places of the map inside the yard: two kinds of paving would shine through each other)
  const klein = { ...platz, umriss: kiste(7, 10, 2.5, 4) };
  assert.deepEqual(bei(klein), ['schuppen', 'hof']);
  assert.deepEqual(bei({ ...klein, quelle: 'hand' }), ['p', 'schuppen', 'hof']);
  assert.deepEqual(bei({ ...klein, umriss: kiste(1, 10, 9, 4) }), ['schuppen', 'hof']);
  assert.deepEqual(bei({ ...klein, umriss: kiste(0, 10, 9, 4) }), ['p', 'schuppen', 'hof']);
  assert.equal(Z.dazu({ bestand: [klein] }), 0);
  assert.deepEqual(bei(wiese), ['w', 'schuppen', 'hof']);
  assert.deepEqual(bei(garage), ['g', 'hof']);
});

test('one click takes away all that the second look has brought, but not what somebody has said yes to; undoing brings it back', () => {
  const Z = F.neu(paket());
  Z.finde(funde());
  Z.boden(boden());
  const n = Z.dinge.length,
    hof = Z.dinge.find(d => d.art === 'hof').id;
  assert.deepEqual(Z.vomBoden().length, 3);
  Z.ja(hof);
  Z.ohneBoden();
  assert.equal(Z.dinge.length, n - 2);
  assert.ok(Z.ding(hof));
  Z.finde(funde());
  Z.boden(boden());
  assert.equal(Z.dinge.length, n - 2, 'they do not come back by themselves');
  const Y = F.neu(paket());
  Y.boden(boden());
  Y.ohneBoden();
  Y.zurueck();
  assert.equal(Y.dinge.length, 4);
});

test('a click into a yard means the yard, unless something stands there; a meadow is only taken at its edge', () => {
  const wiese = { id: 'w', typ: 'flaeche', art: 'wiese', umriss: kiste(-15, -20, 30, 40), quelle: 'osm' },
    Z = F.neu(paket({ bestand: [...paket().bestand, wiese] }));
  Z.finde(funde());
  Z.boden(boden());
  const hof = Z.dinge.find(d => d.art === 'hof').id;
  assert.deepEqual(Z.treffer(9, 14, 0.4), [hof]);
  assert.deepEqual(Z.treffer(0, -15, 0.4), []);
  Z.setze({ typ: 'baum', x: 9, y: 14, krone: 3 });
  assert.equal(Z.treffer(9, 14, 0.4)[1], hof);
});

test('the sign of a yard with a corner in it stands on the yard', () => {
  const P = [[0, 0], [20, 0], [20, 3], [3, 3], [3, 20], [0, 20]], // prettier-ignore
    [x, y] = F.mitte({ typ: 'flaeche', art: 'hof', umriss: P });
  assert.ok((x < 2.5 && y < 19.5) || (y < 2.5 && x < 19.5), `${x}, ${y}`);
  assert.deepEqual(F.mitte({ typ: 'flaeche', art: 'hof', umriss: kiste(0, 0, 4, 2) }), [2, 1]);
});

test('a way the photo shows where the map has one already: the map’s stays, it is the same; elsewhere it comes', () => {
  const karte = { id: 'w', typ: 'weg', linie: [[10, 20], [10, -10]], breite: 1.2, quelle: 'osm' }, // prettier-ignore
    foto = (x, y0, y1) => ({ typ: 'weg', linie: [[x, y0], [x, y1]], breite: 1.5, sicher: 0.8, quelle: 'luftbild' }), // prettier-ignore
    bei = (...L) => {
      const Z = F.neu(paket({ bestand: [...paket().bestand, karte] }));
      Z.boden(L);
      return Z.dinge.slice(1).map(d => (d.id === 'w' ? 'karte' : d.linie[0][0]));
    };
  assert.deepEqual(bei(foto(10.4, 18, 0)), ['karte']);
  assert.deepEqual(bei(foto(-12, 18, 0)), ['karte', -12]);
  // found again after a second search it is not there twice, and one click takes it away with the rest
  const Z = F.neu(paket());
  Z.boden([foto(-12, 18, 0)]);
  Z.boden([foto(-12.2, 18, 0)]);
  assert.deepEqual(Z.dinge.slice(1).map(d => d.linie[0][0]), [-12.2]); // prettier-ignore
  Z.ohneBoden();
  assert.equal(Z.dinge.length, 1);
});
