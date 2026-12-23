// natur-jahre: a planned garden over ten years (gplan/gp_jahre.js) – growth, crowding, care, harvest, bloom, privacy; with the real plant data
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GPJAHRE as J } from '../../src/gplan/gp_jahre.js';
import { GPJDAT as D } from '../../src/gplan/gp_jahre_daten.js';
const pfad = ['../../dist/gartenplaner/pflanzen.json', '../../public/gartenplaner/pflanzen.json']
  .map(p => new URL(p, import.meta.url))
  .find(p => fs.existsSync(p));
const db = pfad ? new Map(JSON.parse(fs.readFileSync(pfad, 'utf8')).arten.map(p => [p.id, p])) : null;
const mit = db ? {} : { skip: 'keine Pflanzendaten' };
const pf = (id, x, y, m = {}) => Object.assign({ p: db.get(id), x, y, seed: id + x, ab: 0, alt: 0 }, m);
const ding = (typ, o, m = {}) => Object.assign({ id: typ, typ, o }, m);
const GARTEN = () => [
  ding('rasen', { w: 10, d: 8 }),
  ding('stauden', { w: 5, d: 1.6 }),
  ding('gemuese', { w: 4, d: 3 }),
  ding('hecke', { w: 8, d: 0.7, h: 1.8 }),
  ding('wiese', { w: 6, d: 5 }),
];

test('Flächen: Rechteck, freie Form, Hügel mit Beet, was keine Pflege braucht', () => {
  assert.equal(J.flaeche(ding('stauden', { w: 5, d: 2 })).m2, 10);
  const kreis = Array.from({ length: 12 }, (_, i) => [
    2 * Math.cos((i * Math.PI) / 6),
    2 * Math.sin((i * Math.PI) / 6),
  ]);
  const b = J.flaeche(ding('beet-frei', { w: 4, d: 4, pflanzung: 'praerie', f: { zu: true, p: kreis } }));
  assert.ok(Math.abs(b.m2 - 12.57) < 0.4, String(b.m2));
  assert.equal(b.saat, 'praerie');
  const h = J.flaeche(
    ding('hecke-frei', {
      w: 6,
      d: 1,
      h: 1.6,
      f: {
        b: 0.7,
        p: [
          [-3, 0],
          [0, 0.5],
          [3, 0],
        ],
      },
    })
  );
  assert.ok(h.len > 6 && h.len < 6.6 && h.hoch === 1.6);
  assert.equal(J.flaeche(ding('beet-frei', { w: 3, d: 2, pflanzung: 'gemuese' })).art, 'gemuese');
  assert.equal(J.flaeche(ding('huegel-frei', { w: 3, d: 2, decke: 'beet' })).art, 'stauden');
  assert.equal(J.flaeche(ding('laube', { w: 3, d: 2 })), null);
  assert.equal(J.flaeche(ding('toString', {})), null);
});
test('Hecke: wächst etwa 33 cm im Jahr, ist nach vier Jahren dicht, Sichtschutz erst dann', () => {
  const w = a => J.wuchs('hecke', a, 1.8);
  assert.ok(Math.abs(w(2).h * 1.8 - (0.7 + 0.66)) < 1e-9);
  assert.ok(w(0).dicht < 0.3 && w(4).dicht === 1 && w(10).h === 1);
  const pl = J.plan(GARTEN(), []);
  const s = J.sicht(pl, 1),
    s5 = J.sicht(pl, 5);
  assert.equal(s.hecke, 8);
  assert.equal(s.dicht, 0);
  assert.equal(s5.dicht, 8);
  assert.ok(s.ab > 2.5 && s.ab < 4.5, String(s.ab));
  assert.equal(J.sicht(J.plan([ding('hecke', { w: 5, d: 0.6, h: 1 })], []), 9).ab, null);
});
test('Später Gepflanztes ist vorher nicht da', () => {
  assert.equal(J.alter({ ab: 3 }, 2), null);
  assert.equal(J.alter({ ab: 3 }, 5), 2);
  assert.equal(J.alter({ alt: 4 }, 1), 5);
  const pl = J.plan([ding('stauden', { w: 5, d: 2 }, { ab: 3 })], []);
  assert.equal(J.pflege(pl, 0).h, 0);
  assert.ok(J.pflege(pl, 4).h > 1);
});
test(
  'Zu eng: zwei Halbstämme mit 2 m Abstand drängen sich, mit 9 m nicht; Kräuter unterm Baum stören nicht',
  mit,
  () => {
    const eng = J.eng([pf('apfel-topaz', 0, 0), pf('birne-conference', 2, 0)]);
    assert.equal(eng.length, 1);
    assert.ok(eng[0].t > 0.5 && eng[0].t < 9, String(eng[0].t));
    assert.equal(J.eng([pf('apfel-topaz', 0, 0), pf('birne-conference', 9, 0)]).length, 0);
    assert.equal(J.eng([pf('apfel-topaz', 0, 0), pf('schnittlauch', 0.6, 0)]).length, 0);
    const P = [pf('apfel-topaz', 0, 0), pf('johannisbeere-rot', 0.8, 0)];
    assert.ok(J.kraft(P, 1, 9) < J.kraft(P, 1, 0.5));
    assert.ok(J.kraft(P, 1, 9) < J.kraft(P, 0, 9));
    assert.ok(J.kraft(P, 1, 9) >= 0.55);
  }
);
test('Pflege: Stunden nach der Quelle, Mai voller als Januar, wenig < normal < mit Liebe', () => {
  const st = J.pflege(J.plan([ding('stauden', { w: 5, d: 2 })], []), 5, 'normal'),
    b = st.aufgaben.find(q => q.id === 'stauden');
  assert.ok(Math.abs(b.h - (10 * 10) / 60) < 1e-9); // 10 m², 8–12 minutes
  const pl = J.plan(GARTEN(), []);
  const [w, n, l] = ['wenig', 'normal', 'liebe'].map(s => J.pflege(pl, 4, s).h);
  assert.ok(w < n * 0.6 && n < l, [w, n, l].join());
  assert.ok(n > 15 && n < 60, String(n));
  const P = J.pflege(pl, 1, 'normal');
  assert.ok(P.mon[4] > P.mon[0] * 5);
  assert.ok(Math.abs(P.mon.reduce((a, b) => a + b, 0) - P.h) < 1e-9);
  assert.ok(Math.abs(P.aufgaben.reduce((a, q) => a + q.h, 0) - P.h) < 1e-9);
});
test('Gießen: Beet und Hecke nur in den ersten zwei Sommern, Gemüse immer; Stauden teilen im vierten Jahr', () => {
  const von = (pl, j) => (J.pflege(pl, j, 'normal').aufgaben.find(q => q.id === 'giessen') || { h: 0 }).h;
  const b = J.plan([ding('stauden', { w: 5, d: 2 }), ding('hecke', { w: 6, d: 0.7, h: 1.6 })], []);
  assert.ok(von(b, 0) > 0 && von(b, 1) > 0 && von(b, 2) === 0);
  assert.ok(von(J.plan([ding('gemuese', { w: 3, d: 3 })], []), 8) > 0);
  const teilt = [0, 1, 2, 3, 4, 7].filter(j => J.pflege(b, j, 'normal').aufgaben.some(q => q.id === 'teilen'));
  assert.deepEqual(teilt, [3, 7]);
});
test('Großer Rasen braucht je Quadratmeter weniger als ein kleiner', () => {
  const h = m => J.pflege(J.plan([ding('rasen', { w: m, d: 1 })], []), 3, 'normal').h / m;
  assert.ok(h(400) < h(50) * 0.6);
  assert.ok(Math.abs(h(20) - h(30)) < 1e-9);
});
test('Der Garten von heute: junge Bäume wachsen, alte kaum, Obst bleibt in Form, die Hecke nur ohne Schnitt', () => {
  const g = (a, h, s = 'normal') => J.baumHeute(a, h, 10, s).h;
  assert.ok(g('tree', 8) > 1.25 && g('tree', 8) < 1.8, String(g('tree', 8)));
  assert.ok(g('tree', 22) < 1.05);
  assert.ok(g('apple', 6) < g('apple', 6, 'wenig') && g('apple', 6, 'wenig') < 1.3);
  assert.equal(g('hecke', 3), 1);
  assert.ok(g('hecke', 3, 'wenig') > 1.3);
  assert.equal(J.baumHeute('tree', 10, 0).h, 1);
  const H = J.pflegeHeute({ gras: 1500, obst: 3, hecke: 60, laub: 300 }, 'normal');
  assert.ok(H.rasen > 15 && H.rasen < 35 && H.wiese < H.rasen / 1.5, JSON.stringify(H));
  assert.equal(J.pflegeHeute({ laub: 300 }, 'wenig').laub, 0);
});
test(
  'Ernte: der Apfel trägt nicht im ersten, aber im vierten bis sechsten Jahr, dann mehr; Tomaten jedes Jahr',
  mit,
  () => {
    const pl = J.plan([], [pf('apfel-topaz', 0, 0), pf('tomate', 5, 5)]);
    const kg = (j, n, s) => (J.ernte(pl, j, s).find(q => q.name === n) || { kg: 0 }).kg;
    assert.equal(kg(0, 'Apfel'), 0);
    assert.ok(kg(5, 'Apfel') > 0 && kg(9, 'Apfel') > kg(5, 'Apfel'));
    assert.ok(kg(0, 'Tomate') > 0 && kg(6, 'Tomate') > 0);
    assert.ok(kg(9, 'Apfel', 'wenig') < kg(9, 'Apfel', 'normal'));
    const g = J.ernte(J.plan([ding('gemuese', { w: 4, d: 3 })], []), 2, 'normal')[0];
    assert.ok(g.name === 'Gemüse' && g.kg > 10 && g.kg < 45, String(g.kg));
  }
);
test('Blüte: wer wann blüht, Lücken für Bienen', mit, () => {
  const pl = J.plan([], [pf('apfel-topaz', 0, 0), pf('phlox', 4, 0)]);
  const B = J.bluete(pl, 6, 'normal');
  assert.ok(B.wer[3].includes('Apfel') && B.luecken.includes(3) && !B.luecken.includes(4) && B.luecken.includes(6));
  assert.deepEqual(
    J.bluete(J.plan(GARTEN(), []), 4).luecken.filter(m => m >= 5 && m <= 9),
    []
  );
  assert.ok(!J.bluete(J.plan(GARTEN(), []), 4).luecken.includes(1));
});
test('Zustand: wenig Pflege verwildert langsam, normal nie, mit Liebe blüht es mehr; nie strafend auf null', () => {
  assert.equal(J.zustand('normal', 9).wild, 0);
  const z = [0, 2, 5, 10].map(a => J.zustand('wenig', a).wild);
  assert.ok(z[0] === 0 && z[1] > 0.2 && z[1] < z[2] && z[2] < z[3] && z[3] < 0.95, z.join());
  assert.ok(J.zustand('liebe', 5).bluete > 1 && J.zustand('wenig', 10).bluete >= 0.4);
  assert.equal(J.zustand('quatsch', 5).wild, 0);
});
test('Wiese: Mohn im ersten Sommer, Margeriten ab dem zweiten, ungemäht verschwinden die Blumen', () => {
  const k = (a, art, s = 'normal') => (J.wiese(a, s).find(q => q.art === art) || { k: 0 }).k;
  assert.ok(
    k(0, 'klatschmohn') > k(0, 'margerite') && k(2, 'margerite') > k(2, 'klatschmohn') && k(5, 'klatschmohn') === 0
  );
  assert.ok(k(8, 'margerite', 'wenig') < k(8, 'margerite') * 0.5);
});
test('Daten: zwölf Monate, Spannen richtig herum, Quellen genannt', () => {
  for (const R of [...Object.values(D.FLAECHEN), ...Object.values(D.EINZELN)]) {
    assert.equal(R.mon.length, 12);
    const r = R.min || R.h;
    assert.ok(r[0] < r[1] && R.q);
  }
  for (const v of Object.values(D.BLUEHEN)) assert.equal(v.length, 12);
  for (const v of Object.values(D.WIESE.arten)) assert.equal(v.length, D.WIESE.jahre.length);
});
test('In Worten', () => {
  assert.equal(J.stunden(3.1), 'etwa 3 Stunden');
  assert.equal(J.stunden(1.5), 'etwa 1,5 Stunden');
  assert.equal(J.stunden(2), 'etwa 2 Stunden');
  assert.equal(J.stunden(0.1), 'ein paar Minuten');
});
