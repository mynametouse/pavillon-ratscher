// v27-netz: how the plants of a garden live together (gplan/gp_waldgarten*.js) – on small gardens whose result a gardener knows beforehand, with the numbers
// of fixtures/waldgarten_mini.json; the real ones (viz3/extra/waldgarten) are looked at in gp_waldgarten_daten.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GPWALD } from '../../src/gplan/gp_waldgarten.js';
import { GPWALDSCHEMA as SCH } from '../../src/gplan/gp_waldgarten_schema.js';
import { GPWALDWORT as T } from '../../src/gplan/gp_waldgarten_worte.js';
import { GPWALDLICHT as L } from '../../src/gplan/gp_waldgarten_licht.js';
import { GPWALDESSEN as EB } from '../../src/gplan/gp_waldgarten_essen.js';
import { GPWALDLUECKEN as LU } from '../../src/gplan/gp_waldgarten_luecken.js';
import { GPSONNE } from '../../src/gplan/gp_sonnenkarte.js';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { GPRULES } from '../../src/gplan/gplan_rules.js';
import { SITE, ROH, EIN, rechne } from './fixtures/waldgarten_beispiel.mjs';
const D = GPWALD.daten(ROH),
  // an open meadow of sixty by sixty metres: nothing stands there
  WIESE = {
    boundary: [
      [-30, -30],
      [30, -30],
      [30, 30],
      [-30, 30],
    ],
    buildings: [],
    trees: [],
    paths: [],
  },
  pf = (id, x, y, m = {}) => Object.assign({ key: id + x + '/' + y, id, x, y, alter: 0 }, m),
  garten = (pflanzen, m = {}) =>
    GPWALD.rechne(Object.assign({ daten: D, site: WIESE, pflanzen, bauten: [], jahr: 8 }, m)),
  paar = (R, a, b, w) => R.paare.find(p => p.a.startsWith(a) && p.b.startsWith(b) && (!w || p.wodurch === w)),
  je = (R, id) => R.je[Object.keys(R.je).find(k => k.startsWith(id))];

test('Wörter: jeder Name kennt sein Geschlecht, auch „Schwarzer Holunder“ nach „dem“', () => {
  for (const p of ROH.pflanzen.arten) assert.ok(T.kennt(p.name), p.name);
  assert.deepEqual(
    [
      T.der('Apfel'),
      T.dem('Schwarzer Holunder'),
      T.den('Gemeiner Schneeball'),
      T.dem('Rote Johannisbeere'),
      T.des('Apfel'),
      T.des('Birne'),
    ],
    [
      'der Apfel',
      'dem Schwarzen Holunder',
      'den Gemeinen Schneeball',
      'der Roten Johannisbeere',
      'des Apfels',
      'der Birne',
    ]
  );
  assert.equal(T.dem('Goumi (Vielblütige Ölweide)'), 'dem Goumi');
  assert.equal(T.im([3, 6, 7, 8]), 'im März und von Juni bis August');
  assert.equal(T.im([12, 1, 2]), 'von Dezember bis Februar');
  assert.deepEqual(
    [T.stunden(6.4), T.stunden(1), T.kg(0.254), T.kg(1240)],
    ['6½ Stunden', 'eine Stunde', '0,25 kg', '1.240 kg']
  );
});
test('Prüfer: die Testdaten sind in Ordnung, übliche Fehler werden gefunden', () => {
  assert.deepEqual(SCH.pruefe(ROH.wald, ROH.pflanzen), { ok: true, errors: [], warnings: [] });
  const falsch = JSON.parse(JSON.stringify(ROH.wald)),
    a = falsch.arten;
  a.apfel.isst[0].eiweiss_100g = 30;
  a.hasel.zehrt = 7;
  a.goumi.isst[0].monate = [7, 13];
  a.walnuss.hemmt.push('stockwerk:keller');
  delete a.walnuss.grund;
  a.holunder.stockwerk = 'dach';
  falsch.beziehungen[0].satz = 'ohne Punkt';
  falsch.tiere.igel.braucht.wohnung = ['villa'];
  const E = SCH.pruefe(falsch, ROH.pflanzen).errors.join('\n');
  for (const w of [
    /apfel.*Eiweiß/,
    /hasel\.zehrt/,
    /goumi.*monate/,
    /unbekanntes Stockwerk/,
    /walnuss\.grund/,
    /holunder\.stockwerk/,
    /beziehungen\[0.*satz/,
    /igel.*villa/,
  ])
    assert.match(E, w);
  // „von bis“ instead of all months
  a.goumi.isst[0].monate = [7, 10];
  assert.match(SCH.pruefe(falsch, ROH.pflanzen).warnings.join('\n'), /goumi.*von bis/);
  assert.ok(!SCH.pruefe(null).ok);
});
test('Gruppen: „apfel“ sind alle Apfelsorten, „gattung:Malus“ auch der Holzapfel', () => {
  const p = id => D.db.byId.get(id);
  assert.ok(SCH.trifft('apfel', p('apfel-topaz')) && !SCH.trifft('apfel', p('birne-williams')));
  assert.ok(SCH.trifft('gattung:Malus', p('wildapfel')) && !SCH.trifft('gattung:Malus', p('quitte')));
  assert.ok(
    SCH.trifft('stickstoff', p('erbsenstrauch'), D.W('erbsenstrauch')) &&
      !SCH.trifft('stickstoff', p('hasel'), D.W('hasel'))
  );
  // an entry „apfel“ stands for every sort, a plant without one is taken from pflanzen.json
  assert.equal(D.W('apfel-topaz').licht.wirft, 0.7);
  assert.ok(D.W('quitte').geschaetzt && D.W('quitte').stockwerk === 'unterkrone');
});
test('Licht: dieselben Stunden wie die Sonnenkarte, und wer im Weg steht', () => {
  const n0 = GPSUN.nord,
    kronen = SITE.trees.map(t => ({ x: t[0], y: t[1], zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2], k: 0.92 })),
    kisten = SITE.buildings.map(b => ({ foot: b.foot, h: b.h, k: 1 })),
    orte = Array.from({ length: 24 }, (_, i) => ({ x: -9 + ((i * 7.3) % 18), y: -36 + ((i * 11.7) % 58), z: 0 })),
    R = L.stunden(orte, kronen, kisten, L.lauf(SITE.nord, 10)),
    H = [
      ...SITE.buildings.map(b => ({
        art: 'koerper',
        pts: b.foot.map(p => [...p, 0]).concat(b.foot.map(p => [...p, b.h])),
        dicht: 1,
      })),
      ...kronen.map(k => ({ art: 'krone', x: k.x, y: k.y, c: { zb: 0, zc: k.zc, a: k.a, r: k.r, tr: 0 }, dicht: k.k })),
    ];
  try {
    GPSUN.nord = SITE.nord;
    orte.forEach((o, i) => {
      const p = GPSONNE.punkt(o.x, o.y, L.TAG, H, { schritt: 10 });
      assert.ok(Math.abs(p.h - R.h[i]) < 0.45, `${o.x}/${o.y}: Karte ${p.h.toFixed(2)}, hier ${R.h[i].toFixed(2)}`);
    });
  } finally {
    GPSUN.nord = n0;
  }
  // a crown to the south takes hours, the same one to the north next to nothing; its own crown shades nobody
  const eine = (x, y) => L.stunden([{ x: 0, y: 0, z: 0 }], [{ x, y, zc: 4, a: 3, r: 3, k: 0.9 }], [], L.lauf(0)),
    S = eine(0, -4),
    N = eine(0, 4);
  assert.ok(S.nimmt(0, 0) > 3 && N.nimmt(0, 0) < 1.2, `${S.nimmt(0, 0)} ${N.nimmt(0, 0)}`);
  assert.ok(Math.abs(S.h[0] + S.nimmt(0, 0) - L.lauf(0).max) < 0.01);
  assert.equal(
    L.stunden([{ x: 0, y: 0, z: 3, selbst: 0 }], [{ x: 0, y: 0, zc: 4, a: 3, r: 3, k: 0.9 }], [], L.lauf(0)).nimmt(
      0,
      0
    ),
    0
  );
});
test('Nährstoffe: Kohl im Gras hungert oder ist knapp, Kompost macht ihn satt, ein Sammler hilft in eine Richtung', () => {
  const kohl = [pf('gruenkohl', 0, 0), pf('gruenkohl', 0.5, 0), pf('gruenkohl', 0, 0.5)],
    A = garten(kohl),
    B = garten(kohl, { bauten: [{ key: 'k', typ: 'kompost', x: 9, y: 9, o: { w: 1 } }] });
  assert.notEqual(je(A, 'gruenkohl').naehr, 'satt');
  assert.ok(A.luecken.some(l => l.id === 'kompost') || je(A, 'gruenkohl').naehr === 'knapp');
  assert.equal(je(B, 'gruenkohl').naehr, 'satt');
  assert.ok(!B.luecken.some(l => l.id === 'kompost'));
  const nah = garten([pf('apfel-rebella', 0, 0), pf('goumi', 3, 0)]),
    fern = garten([pf('apfel-rebella', 0, 0), pf('goumi', 12, 0)]),
    p = paar(nah, 'goumi', 'apfel', 'stickstoff');
  assert.ok(p && p.wirkung === 'hilft' && p.zaehlt && p.abstand_m === 3);
  assert.match(p.satz, /^Der Goumi gibt dem Apfel Stickstoff: .* g im Jahr, .* % dessen, was er braucht\.$/);
  assert.ok(!paar(nah, 'apfel', 'goumi', 'stickstoff') && !paar(fern, 'goumi', 'apfel', 'stickstoff'));
  // nobody gets more out of a square metre than it holds: ten in one spot share it
  const eng = garten(Array.from({ length: 10 }, (_, i) => pf('gruenkohl', (i % 5) * 0.2, Math.floor(i / 5) * 0.2)));
  assert.equal(je(eng, 'gruenkohl').naehr, 'hungert');
  assert.match(
    paar(eng, 'gruenkohl', 'gruenkohl', 'wurzelraum').satz,
    /^Zu eng: Der nächste Grünkohl steht nur 0,2 m entfernt/
  );
  // … but at the distance its kind wants the next one in the bed is no nuisance
  const beet = garten(Array.from({ length: 6 }, (_, i) => pf('gruenkohl', (i % 3) * 0.5, Math.floor(i / 3) * 0.5)));
  assert.ok(!beet.paare.some(p => p.wirkung === 'stoert'), JSON.stringify(beet.paare[0]));
});
test('Befruchter: zwei Sorten finden sich, eine allein trägt fast nichts, ein alter Baum von heute hilft', () => {
  const zwei = garten([pf('apfel-rebella', 0, 0), pf('apfel-rewena', 9, 0)]),
    allein = garten([pf('apfel-rebella', 0, 0)]),
    alt = garten([pf('apfel-rebella', 0, 0)], { bestand: [{ key: 'b:0', art: 'apple', x: 20, y: 0, h: 5, r: 2.5 }] }),
    P = zwei.paare.filter(p => p.wodurch === 'befruchter');
  assert.equal(P.length, 1);
  assert.ok(P[0].beide);
  assert.match(P[0].satz, /befruchten sich gegenseitig, die Bienen fliegen die 9 m\.$/);
  const l = allein.luecken.find(q => q.id === 'befruchter:apfel-rebella');
  assert.ok(
    l && l.wichtig === 3 && l.fuellt.length && l.fuellt.every(f => /^(apfel|wildapfel)/.test(f.id)),
    JSON.stringify(l)
  );
  assert.ok(allein.essen.kg < zwei.essen.kg / 4 && je(allein, 'apfel').saetze.join(' ').includes('fast nichts'));
  assert.ok(paar(alt, 'b:0', 'apfel', 'befruchter') && !alt.luecken.some(q => q.id.startsWith('befruchter')));
});
test('Walnuss: bremst den Apfel und sagt warum; Johannisbeeren neben ihr nicht; Umstrittenes zählt nicht', () => {
  const R = garten([pf('walnuss-nr26', 0, 0), pf('apfel-rebella', 4, 0), pf('johannisbeere-rot', 0, 4)], { jahr: 15 }),
    p = paar(R, 'walnuss', 'apfel', 'hemmstoff');
  assert.ok(p && p.wirkung === 'stoert' && /Juglon/.test(p.satz + p.grund));
  assert.ok(!paar(R, 'walnuss', 'johannisbeere', 'hemmstoff'));
  // a young walnut reaches no further than its crown
  assert.ok(
    !paar(garten([pf('walnuss-nr26', 0, 0), pf('apfel-rebella', 4, 0)], { jahr: 1 }), 'walnuss', 'apfel', 'hemmstoff')
  );
  const S = garten([pf('schnittlauch', 0.5, 0), pf('apfel-rebella', 0, 0)]),
    q = paar(S, 'schnittlauch', 'apfel', 'abwehr');
  assert.ok(q && !q.zaehlt && q.beleg === 'umstritten' && /umstritten/.test(q.satz), JSON.stringify(q));
  assert.ok(S.paare.indexOf(q) === S.paare.length - 1);
  assert.ok(!je(S, 'apfel').saetze.includes(q.satz));
});
test('Viele Gleiche: ein Satz mit Zahl, winzige Wirkungen sind als klein vermerkt und stehen bei keiner Pflanze', () => {
  const R = garten([
      pf('hasel', 0, 0),
      pf('baerlauch', 0.6, 0.8),
      pf('baerlauch', -0.6, 0.8),
      pf('baerlauch', 0, 1),
      pf('apfel-rebella', 9, 0),
      pf('erbsenstrauch', 13.5, 0),
    ]),
    g = R.gruppen.find(q => q.wodurch === 'schatten');
  assert.equal(g.satz, 'Die Haselnuss gibt drei Pflanzen Bärlauch den Schatten, den sie mögen.');
  assert.deepEqual([g.a.length, g.b.length], [1, 3]);
  for (const p of R.paare)
    assert.ok(R.gruppen[p.gruppe].b.includes(p.b) || R.gruppen[p.gruppe].b.includes(p.a), p.satz);
  assert.equal(new Set(R.gruppen.map(q => q.satz)).size, R.gruppen.length, 'no sentence twice');
  const winzig = R.paare.filter(p => p.wodurch === 'stickstoff' && p.klein);
  assert.ok(winzig.length && winzig.every(p => !Object.values(R.je).some(k => k.saetze.includes(p.satz))));
  assert.ok(R.gruppen.findIndex(q => q.klein) > R.gruppen.findIndex(q => !q.klein));
  assert.deepEqual(
    [
      T.viele(2, 'Haselnuss'),
      T.viele(3, 'Haselnuss', 'dem'),
      T.viele(2, 'Rote Johannisbeere', 'dem'),
      T.viele(4, 'Bärlauch'),
      T.viele(1, 'Apfel', 'dem'),
    ],
    ['zwei Haselnüsse', 'drei Haselnüssen', 'zwei Roten Johannisbeeren', 'vier Pflanzen Bärlauch', 'dem Apfel']
  );
});
test('Schatten: im alten Hain ist es dem Erbsenstrauch zu dunkel, der Bärlauch ist dort richtig', () => {
  // twenty-five trees of fourteen metres, their crowns touching: under a single one the low sun still comes in from beside
  const bestand = Array.from({ length: 25 }, (_, i) => ({
      key: 'b:' + i,
      art: 'tree',
      x: ((i % 5) - 2) * 7,
      y: (Math.floor(i / 5) - 2) * 7,
      h: 14,
      r: 4.5,
    })),
    R = garten([pf('johannisbeere-schwarz', 3, 1), pf('baerlauch', 2, 2.4), pf('erbsenstrauch', 2, 0.5)], {
      bestand,
      jahr: 3,
    }),
    e = je(R, 'erbsenstrauch');
  assert.equal(e.licht, 'dunkel', e.sonne_h + ' h');
  assert.match(e.saetze[0], /^Zu dunkel: .* Im Licht steht /);
  assert.ok(R.luecken.some(l => l.id === 'dunkel' && l.keys.some(k => k.startsWith('erbsenstrauch'))));
  assert.equal(je(R, 'baerlauch').licht, 'gut');
  assert.ok(R.paare.some(p => p.b.startsWith('baerlauch') && p.wodurch === 'schatten' && p.wirkung === 'hilft'));
  assert.ok(R.paare.some(p => p.b.startsWith('erbsenstrauch') && p.wodurch === 'licht' && p.wirkung === 'stoert'));
  assert.ok(e.traegt < 0.6 && je(R, 'baerlauch').traegt > 0.8);
});
test('Essen: von Hand nachgerechnet – gegessen und übrig sind zusammen die Ernte, der Keller reicht so lange er hält', () => {
  const kart = kg => ({
      id: 'kartoffel',
      name: 'Kartoffel',
      teil: 'Knollen',
      kg,
      essbar: 0.8,
      kcal: 70,
      eiweiss: 2,
      vitc: 0,
      monate: [9],
      lagert: 5,
      gruppe: 'sattmacher',
    }),
    E = EB.jahr([kart(60)]);
  assert.ok(Math.abs(E.gegessen + E.uebrig - 60) < 0.1 && E.uebrig < 0.1, `${E.gegessen} ${E.uebrig}`);
  // 60 kg, 48 on the plate, over six months from September: 8 kg a month, 5600 kcal
  assert.ok(Math.abs(E.monate[8].frisch[0].kg - 10) < 0.05 && Math.abs(E.monate[1].lager[0].kg - 10) < 0.05);
  assert.equal(E.monate[2].lager.length, 0);
  assert.ok(Math.abs(E.monate[8].anteil.energie - 5600 / (EB.BEDARF.energie * 30)) < 1e-3);
  assert.equal(E.tage, Math.round((48 * 700) / EB.BEDARF.energie));
  // nobody eats two hundred kilos of plums in August
  const Z = EB.jahr([
    {
      id: 'zwetsche',
      name: 'Zwetsche',
      teil: 'Früchte',
      kg: 200,
      essbar: 0.9,
      kcal: 48,
      eiweiss: 0.7,
      vitc: 6,
      monate: [8],
      lagert: 0,
      gruppe: 'obst',
    },
  ]);
  assert.ok(Math.abs(Z.gegessen - EB.HOECHSTENS.obst / 0.9) < 0.1 && Math.abs(Z.gegessen + Z.uebrig - 200) < 0.1);
  // more vitamin C in July than one needs does not help in February
  const C = EB.jahr([
    {
      id: 'j',
      name: 'Johannisbeere',
      teil: 'Beeren',
      kg: 20,
      essbar: 1,
      kcal: 57,
      eiweiss: 1.3,
      vitc: 180,
      monate: [7],
      lagert: 0,
      gruppe: 'obst',
    },
  ]);
  assert.equal(C.monate[6].anteil.vitc, 1);
  assert.ok(Math.abs(C.anteil.vitc - 31 / 365.25) < 1e-3);
  assert.ok(EB.eier(4).reduce((s, q) => s + q.kg, 0) > 45 && EB.eier(4).reduce((s, q) => s + q.kg, 0) < 62);
});
test('Beete und Stämme: Erdbeeren im Waldboden zählen nach ihrer Zahl, Pilze ab dem zweiten Herbst, Eingemachtes hält ein Jahr', () => {
  const P = [pf('apfel-rebella', 0, 0)],
    beet = {
      key: 'b',
      typ: 'beet-frei',
      x: 4,
      y: 4,
      o: { w: 3, d: 2, pflanzung: 'waldboden' },
      arten: { erdbeere: 12, baerlauch: 6, farn: 3 },
    },
    pilze = { key: 'p', typ: 'ding', x: 6, y: 0, o: { moebel: [{ d: 'sz-pilzstaemme' }] } },
    R = garten(P, { bauten: [beet, pilze], jahr: 3 }),
    was = (E, n) => E.monate.flatMap(m => [...m.frisch, ...m.lager]).some(q => q.name === n);
  assert.ok(was(R.essen, 'Walderdbeere') && was(R.essen, 'Bärlauch'));
  assert.equal(R.schichten.find(q => q.id === 'pilz').stand, 'da');
  assert.equal(R.schichten.find(q => q.id === 'boden').stand, 'da');
  assert.ok(!R.luecken.some(l => l.id === 'schicht:pilz'));
  // jam in January, but with less vitamin C than the berry had
  const saft = m => ({
      id: 'j',
      name: 'Johannisbeere',
      teil: 'Beeren',
      kg: 12,
      essbar: 1,
      kcal: 57,
      eiweiss: 1.3,
      vitc: 100,
      monate: [7],
      lagert: m,
      roh: 0,
      gruppe: 'obst',
    }),
    G = EB.jahr([saft(11)]);
  assert.ok(G.monate[0].lager[0].kg > 0.9 && G.monate[0].anteil.vitc < G.monate[6].anteil.vitc * 0.5);
  assert.equal(EB.haltbar({ lagert_monate: 0.2, wie: 'frisch | eingemacht' }), 11);
  assert.equal(EB.haltbar({ lagert_monate: 3, wie: 'frisch' }), 3);
});
test('Beete zum Essen: die essbaren zählen, das Falterbeet nicht; ein dichtes Beet trägt nicht mehr als seine Fläche', () => {
  const beet = (pflanzung, arten, m = {}) => ({
      key: 'b',
      typ: 'beet-frei',
      x: 4,
      y: 4,
      o: { w: 3, d: 2, pflanzung },
      flaeche: 6,
      arten,
      ...m,
    }),
    kg = b => garten([], { bauten: [b], jahr: 3 }).essen.kg;
  assert.equal(kg(beet('falter', { baerlauch: 20, erdbeere: 5 })), 0, 'a border for butterflies is no kitchen garden');
  assert.equal(kg(beet('waldboden', { farn: 12 })), 0, 'a fern is no food');
  const e = kg(beet('essbar', { erdbeere: 10 })),
    v = kg(beet('essbar', { erdbeere: 400 }));
  assert.ok(e > 0.5 && v > e && v < e * 6, `${e} kg, ${v} kg`);
});
test('Beet im Schatten: es trägt weniger und wird genannt; Kräuter, die niemand braucht, sind keine Ernte', () => {
  const hain = Array.from({ length: 25 }, (_, i) => ({ key: 'b:' + i, art: 'tree', x: ((i % 5) - 2) * 6 + 1, y: (Math.floor(i / 5) - 2) * 6 + 1, h: 14, r: 5.5 })); // prettier-ignore
  const beet = {
      key: 'g',
      typ: 'beet-frei',
      x: 0,
      y: 0,
      o: { w: 4, d: 2, pflanzung: 'gemuese' },
      flaeche: 8,
      arten: { salat: 8, moehre: 20 },
    },
    hell = garten([], { bauten: [beet], jahr: 3 }),
    dunkel = garten([], { bauten: [beet], jahr: 3, bestand: hain }),
    kg = R => R.essen.kg - R.essen.alt_kg;
  assert.ok(kg(hell) > 5, String(kg(hell)));
  assert.ok(kg(dunkel) < kg(hell) * 0.6, `${kg(dunkel)} statt ${kg(hell)} kg`);
  assert.ok(!hell.luecken.some(l => l.id === 'beet-dunkel'));
  const l = dunkel.luecken.find(q => q.id === 'beet-dunkel');
  assert.deepEqual(l.keys, ['g']);
  assert.match(l.satz, /nur .*Stunde.* Sonne am Tag/);
  const kraut = n => ({ id: 'k', name: 'Schnittlauch', teil: 'Halme', kg: n, essbar: 1, kcal: 30, eiweiss: 3, vitc: 60, monate: [5, 6, 7], lagert: 0, gruppe: 'kraut' }), // prettier-ignore
    E = EB.jahr([kraut(40)]);
  assert.ok(E.kg === E.gegessen && E.kg < 3 && E.uebrig === 0, `${E.kg} kg`);
});
test('Vorsicht: die Warnungen stehen dort, wo wächst, wovon sie sprechen; alle zusammen in den Daten', () => {
  const W = {
      ...ROH.wald,
      warnungen: [
        { was: 'Bärlauch', satz: 'Nur selbst gepflanzten essen.', quellen: ['x'] },
        { was: 'Pilze', satz: 'Nur vom eigenen Stamm.', quellen: ['x'] },
        { was: 'Riesen-Bärenklau', satz: 'Nicht anfassen.', quellen: ['x'] },
      ],
    },
    D2 = GPWALD.daten({ ...ROH, wald: W }),
    was = m => garten([], { daten: D2, ...m }).essen.vorsicht.map(q => q.was);
  assert.equal(D2.warnungen.length, 3);
  assert.deepEqual(was({}), []);
  assert.deepEqual(was({ pflanzen: [pf('baerlauch', 0, 0)] }), ['Bärlauch']);
  assert.deepEqual(was({ bauten: [{ key: 'p', typ: 'ding', x: 6, y: 0, o: { moebel: [{ d: 'sz-pilzstaemme' }] } }] }), ['Pilze']); // prettier-ignore
});
test('Hält er sich selbst: was wiederkommt, was man neu sät; Ausläufer drängen mit den Jahren das Gras zurück', () => {
  const R = garten([pf('apfel-rebella', 0, 0), pf('johannisbeere-rot', 4, 0), pf('buschbohne', 2, 4)]);
  assert.equal(R.arbeit.selbst.mehrjaehrig, 0.67);
  assert.match(R.arbeit.selbst.satz, /^Zwei von drei Pflanzen kommen jedes Jahr von selbst wieder, eine sät man neu\./);
  assert.equal(garten([]).arbeit.selbst, null);
  // the same currant, with six strawberries round it: young they are no carpet, five years on there is hardly any grass left at its roots
  const beere = [0, 1, 2, 3, 4, 5].map(i => pf('walderdbeere', Math.cos(i * 1.047) * 0.9, Math.sin(i * 1.047) * 0.9)),
    strauch = pf('johannisbeere-rot', 0, 0),
    satt = (P, jahr) => {
      const k = je(garten(P, { jahr }), 'johannisbeere');
      return k.n.bekommt / k.n.braucht;
    };
  assert.ok(
    satt([strauch, ...beere], 5) > satt([strauch], 5) + 0.05,
    `${satt([strauch], 5)} → ${satt([strauch, ...beere], 5)}`
  );
  const v = GPWALD.vergleiche(garten([strauch]), garten([strauch, ...beere]));
  assert.ok(!/im [A-Z][a-zä]+ bis/.test(v.satz + v.teile.map(q => q.satz).join(' ')), v.satz);
});
test('Der Regler: jedes Jahr dieselbe Geschichte, Bäume tragen mit den Jahren mehr', () => {
  const ein = { ...EIN, site: SITE, daten: D },
    R = GPWALD.rechne({ ...ein, jahr: 10 }),
    E = GPWALD.essen(ein, 10);
  assert.equal(E.kg, R.essen.kg);
  assert.deepEqual(E.anteil, R.essen.anteil);
  assert.equal(R.essen.verlauf.length, 20);
  assert.equal(R.essen.verlauf[9].kg, Math.round(R.essen.kg));
  assert.ok(R.essen.verlauf[19].kg > R.essen.verlauf[4].kg && R.essen.verlauf[4].kg > R.essen.verlauf[0].kg);
  assert.ok(R.essen.anteil.energie < 0.15, 'a small garden feeds nobody');
  assert.match(
    R.essen.satz,
    /^Nach zehn Jahren kommen rund .* kg im Jahr zusammen, davon .* alten Obstbäumen\. Für zwei Menschen sind das .* der Energie/
  );
});
test('Tiere: ein Nistkasten macht aus dem Gast einen Bewohner, wer nur eine Pflanze braucht, bekommt sie genannt', () => {
  const P = [pf('apfel-rebella', 0, 0), pf('holunder', 6, 0)],
    ohne = garten(P),
    mit = garten(P, { bauten: [{ key: 'n', typ: 'nistkasten', x: 3, y: 3, o: {} }] }),
    t = (R, id) => R.tiere.find(q => q.id === id);
  assert.equal(t(ohne, 'kohlmeise').stand, 'kommt');
  assert.equal(t(ohne, 'kohlmeise').fehlt[0].id, 'bau:nistkasten');
  assert.equal(t(mit, 'kohlmeise').stand, 'wohnt');
  assert.deepEqual(
    t(ohne, 'zitronenfalter').fehlt.map(f => f.id),
    ['faulbaum']
  );
  assert.equal(t(garten([...P, pf('faulbaum', -5, 0)]), 'zitronenfalter').stand, 'wohnt');
  const V = GPWALD.vergleiche(ohne, mit);
  assert.match(V.satz, /^Neu zu Hause: Kohlmeisen/);
  assert.ok(V.teile.every(q => q.satz.endsWith('.')));
  assert.match(GPWALD.vergleiche(ohne, ohne).satz, /nichts Wesentliches/);
});
test('Der beste Platz: der Pflanzenberater hat nichts dagegen, das Licht reicht', () => {
  const ein = { ...EIN, site: SITE, daten: D },
    S = LU.berater(SITE);
  let n = 0;
  for (const id of ['goumi', 'baerlauch', 'hasel', 'apfel-topaz', 'weissdorn', 'walderdbeere', 'quitte']) {
    const q = GPWALD.platz(ein, id);
    assert.ok(q, id + ': kein Platz');
    n++;
    const plan = {
        items: [
          ...EIN.pflanzen.map(e => ({ id: e.id, x: e.x, y: e.y, jahr: 2026 })),
          { id, x: q.x, y: q.y, jahr: 2026 },
        ],
      },
      W = GPRULES.check(plan, D.db, S, { year: 2026, age: 5 }).filter(
        w => w.level === 'warn' && w.items.includes(EIN.pflanzen.length) && w.key !== 'frost'
      );
    assert.deepEqual(
      W.map(w => w.text),
      [],
      id
    );
    assert.ok(q.sonne_h >= D.W(id).licht.braucht_h[0] && /Sonne im Juni/.test(q.satz), id + ' ' + JSON.stringify(q));
  }
  assert.equal(n, 7);
  assert.ok(GPWALD.platz(ein, 'bau:laubhaufen') && GPWALD.platz(ein, 'gibt-es-nicht') === null);
});
test('Viele auf einmal: Walderdbeeren breiten sich unter den Bäumen aus, keine auf der anderen, der Boden schließt sich', () => {
  const ein = { ...EIN, site: SITE, daten: D },
    L2 = GPWALD.plaetze(ein, 'walderdbeere', 24),
    neu = L2.map((q, i) => ({ key: 'neu' + i, id: 'walderdbeere', x: q.x, y: q.y, alter: 0 })),
    S = LU.berater(SITE);
  assert.ok(L2.length >= 18, L2.length + ' Plätze');
  L2.forEach((a, i) => L2.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0.3)));
  const W = GPRULES.check(
    { items: [...EIN.pflanzen, ...neu].map(e => ({ id: e.id, x: e.x, y: e.y, jahr: 2026 })) },
    D.db,
    S,
    { year: 2026, age: 5, light: false }
  ).filter(w => w.level === 'warn' && w.items.some(i => i >= EIN.pflanzen.length));
  assert.deepEqual(
    W.map(w => w.text),
    []
  );
  const vor = GPWALD.rechne(ein),
    nach = GPWALD.rechne({ ...ein, pflanzen: [...EIN.pflanzen, ...neu] });
  assert.ok(nach.boden.bedeckt > vor.boden.bedeckt + 0.08, `${vor.boden.bedeckt} ${nach.boden.bedeckt}`);
  assert.equal(GPWALD.plaetze(ein, 'hasel', 2).length, 2);
  assert.deepEqual(GPWALD.plaetze({ daten: D, pflanzen: [] }, 'walderdbeere', 5), []);
});
test('Lücken: jede sagt einen ganzen Satz und hat etwas, das sie füllt; das Wichtigste steht vorn', () => {
  const R = rechne();
  assert.ok(R.luecken.length >= 4);
  R.luecken.reduce((v, l) => (assert.ok(l.wichtig <= v, l.id), l.wichtig), 3);
  for (const l of R.luecken) {
    assert.ok(l.fuellt.length >= 1 && l.fuellt.length <= 3, l.id);
    assert.match(l.satz, /[.!]$/, l.id);
    for (const f of l.fuellt) {
      assert.ok(f.platz === null && f.n >= 1 && f.name && /^[A-ZÄÖÜ0-9].*\.$/.test(f.warum), JSON.stringify(f));
      assert.ok(/^(bau|ding):/.test(f.id) || D.db.byId.has(f.id), f.id);
    }
  }
  for (const l of R.luecken) assert.ok(l.satz.split(/(?<=[.!:]) /)[0].length <= 92, l.satz);
  for (const m of R.essen.mehr) assert.ok(m.n >= 1 && m.n <= 24, m.satz);
  const leer = garten([]);
  assert.equal(leer.luecken[0].id, 'anfang');
  assert.equal(leer.essen.kg, 0);
  assert.equal(leer.boden.bedeckt, null);
  // the beginning feeds: a tree with a partner among the old ones, berries one eats from the bush
  const F = garten([], { site: SITE }).luecken[0].fuellt;
  assert.match(F[0].id, /^apfel-/);
  assert.ok(F.slice(1).every(f => f.n === 1 && !/schlehe|weissdorn/.test(f.id)));
  // months without blossoms: nobody proposes what blooms there already; what needs a second one says so
  const himbeere = garten([pf('himbeere-herbst', 0, 0)]).luecken.filter(l => l.id.startsWith('bluete'));
  for (const l of himbeere)
    assert.ok(!l.fuellt.some(f => f.id === 'himbeere-herbst' && /fast nur/.test(l.satz)), l.satz);
  const wein = garten([pf('hasel', 0, 0), pf('hasel', 4, 0)]).luecken.flatMap(l => l.fuellt);
  for (const f of wein.filter(q => /^sanddorn-weiblich|^kiwibeere-weiki/.test(q.id)))
    assert.match(f.warum, /Trägt nur, wenn /);
});
test('Sätze: nirgends ein leeres Wort, jeder endet, keiner zweimal bei einer Pflanze', () => {
  for (const R of [
    rechne(),
    garten([
      pf('kiwibeere-weiki', 0, 0),
      pf('kiwibeere-maennlich', 3, 0),
      pf('sanddorn-weiblich', 8, 0),
      pf('eibe', -6, 0),
      pf('rosmarin', 1, 4),
    ]),
  ]) {
    const A = [
      ...R.paare.map(p => p.satz),
      ...R.gruppen.map(g => g.satz),
      ...Object.values(R.je).flatMap(k => k.saetze),
      ...R.schichten.map(s => s.satz),
      ...R.luecken.map(l => l.satz),
      ...R.tiere.map(t => t.satz),
      ...R.saetze.gut.map(s => s.satz),
      R.boden.satz,
      R.arbeit.satz,
      R.essen.satz,
      ...R.essen.mehr.map(m => m.satz),
    ];
    for (const s of A) {
      assert.ok(typeof s === 'string' && s.length > 5 && !/undefined|NaN|null|\[object|  |\.\./.test(s), s);
      assert.match(s, /[.!]$/);
      assert.match(s, /^[A-ZÄÖÜ0-9½]/, s);
    }
    for (const k of Object.values(R.je)) assert.equal(new Set(k.saetze).size, k.saetze.length);
  }
});
test('Eingabe: Unbekanntes und Kaputtes wird übergangen, nichts daran geändert', () => {
  const P = [
      pf('apfel-rebella', 0, 0),
      pf('gibt-es-nicht', 1, 1),
      { key: 'x', id: 'hasel' },
      { key: 'y', id: 'hasel', x: NaN, y: 2 },
    ],
    vorher = JSON.stringify(P),
    R = garten(P, { bestand: [{ key: 'b', art: 'tree', x: 3, y: 3 }], bauten: [{ typ: 'laube', x: 1, y: 1 }] });
  assert.deepEqual(Object.keys(R.je), ['apfel-rebella0/0']);
  assert.equal(JSON.stringify(P), vorher);
  assert.ok(GPWALD.rechne({ daten: D, pflanzen: [pf('apfel-rebella', 0, 0)] }).je);
  // without waldgarten.json: from pflanzen.json alone
  const ohne = GPWALD.rechne({
    daten: GPWALD.daten({ pflanzen: ROH.pflanzen, regeln: ROH.regeln }),
    site: WIESE,
    pflanzen: [pf('apfel-rebella', 0, 0), pf('erbsenstrauch', 3, 0)],
    jahr: 8,
  });
  assert.ok(ohne.je['apfel-rebella0/0'].geschaetzt && ohne.tiere.length === 0 && ohne.essen.ohne.includes('Apfel'));
});
test('Das Beispiel im Ordner ist das, was gerechnet wird (sonst: node viz3/test/unit/fixtures/waldgarten_beispiel.mjs)', () => {
  const B = JSON.parse(fs.readFileSync(new URL('./fixtures/waldgarten_beispiel.json', import.meta.url), 'utf8')),
    R = JSON.parse(JSON.stringify(rechne()));
  delete R.ms;
  assert.deepEqual(R, B.aus);
});
test('Schnell genug: achtzig Pflanzen, wenn die Seite warmgelaufen ist', () => {
  let i = 77;
  const zu = () => (i = (i * 16807) % 2147483647) / 2147483647,
    ids = D.db.list.map(p => p.id),
    cpu = () => {
      const c = process.cpuUsage();
      return (c.user + c.system) / 1000;
    },
    // (v27-zusammen: the machines on GitHub took 129 ms where this one takes sixty – so a yardstick runs beside it: work of the same kind, small objects,
    // distances, a map, of a fixed size; it takes 20 ms where the ninety were measured, and a machine that needs longer for it may need longer here)
    latte = () => {
      let z = 1,
        s = 0;
      const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647,
        O = Array.from({ length: 700 }, (_, j) => ({ id: 'p' + j, x: rnd() * 40, y: rnd() * 40, r: rnd() * 3 })),
        M = new Map(O.map(q => [q.id, q]));
      for (const a of O) {
        const N = [];
        for (const b of O) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < a.r + b.r + 2) N.push({ b: b.id, d, w: d * 0.5 });
        }
        N.sort((p, q) => p.d - q.d);
        for (const n of N) s += M.get(n.b).r * n.w;
      }
      return s;
    },
    ms = [],
    lat = [];
  for (let k = 0; k < 16; k++) {
    const pflanzen = Array.from({ length: 80 }, (_, j) =>
      pf(ids[Math.floor(zu() * ids.length)], -10 + zu() * 20, -38 + zu() * 58, { key: 'p' + j })
    );
    let c = cpu();
    GPWALD.rechne({ daten: D, site: SITE, pflanzen, bauten: [], jahr: 5 });
    ms.push(cpu() - c);
    c = cpu();
    assert.ok(latte() > 0);
    lat.push(cpu() - c);
  }
  // the second best of ten: what the code needs – the rest is what else runs on the machine (fifty on a laptop; the one that tests is slower)
  const zweit = L => L.slice(6).sort((a, b) => a - b)[1],
    m = zweit(ms),
    e = zweit(lat),
    bis = 90 * Math.max(1, e / 20);
  assert.ok(
    m < bis,
    `${m.toFixed(0)} ms, bis ${bis.toFixed(0)} (Messlatte ${e.toFixed(0)}); alle: ${ms.map(v => v.toFixed(0)).join(' ')}`
  );
  console.log(`# achtzig Pflanzen: ${m.toFixed(0)} ms, Messlatte ${e.toFixed(0)} ms, erlaubt ${bis.toFixed(0)}`);
});
