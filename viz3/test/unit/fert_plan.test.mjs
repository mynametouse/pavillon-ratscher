// natur-aufbau: a block of boards on the clock (FPLAN), and the ways in the workshop (FLAUF)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FABLAUF as A } from '../../src/fert/fert_ablauf.js';
import { FPLAN } from '../../src/fert/fert_plan.js';
import { FLAUF } from '../../src/fert/fert_lauf.js';
import { WPREIN } from '../../src/werk/platz_rein.js';

const B = { l: 398, b: 250, h: 30, rille: true, unten: 'schweizer', kante: 'fase', ecke: 8, holz: 'eiche' };
const R = (stufe, b = {}) => A.rechne({ B: Object.assign({}, B, b), wege: A.STUFEN.find(s => s.id === stufe).wege });
const TAG = 1440,
  alle = p => p.tage.flatMap(T => T.balken.map(e => Object.assign({}, e, { a: T.tag * TAG + e.von, z: T.tag * TAG + e.bis }))); // prettier-ignore
const GROSS = ['Sägen', 'Planschleifen', 'Besäumen', 'Schweizer Kante', 'Fräse'];

for (const stufe of ['heute', 'schnell', 'halb'])
  for (const leute of [1, 2])
    test(`${stufe}, ${leute}: nobody does two things at once, one large machine at a time, work only while one works`, () => {
      const r = R(stufe),
        p = FPLAN.plane(r, { leute, abend: true }),
        L = alle(p);
      for (let w = 0; w < leute; w++) {
        const M = L.filter(e => e.wer === w).sort((a, b) => a.a - b.a);
        for (let i = 1; i < M.length; i++) assert.ok(M[i].a >= M[i - 1].z - 0.01, `${M[i - 1].name} / ${M[i].name}`);
      }
      const g = L.filter(e => GROSS.includes(e.name) && !(e.paar && e.wer)).sort((a, b) => a.a - b.a);
      for (let i = 1; i < g.length; i++) assert.ok(g[i].a >= g[i - 1].z - 0.01, `${g[i - 1].name} and ${g[i].name} at the generator`); // prettier-ignore
      for (const e of L) {
        const d = Math.floor(e.a / TAG) % 7;
        assert.ok(d > 4 || (d === 4 && ['Platten', 'Leimen'].includes(e.name)), `${e.name} on ${FPLAN.TAGE[d]}`);
        assert.ok(e.von >= 540 && e.bis <= 1200, `${e.name} ${e.von}`);
      }
      // all the work of the chain is in it (alone: every minute; two at the saw and at the glue share it)
      const soll = r.schritte.filter(z => z.da && !z.W.cnc && z.id !== 'wenden').reduce((s, z) => s + z.m, 0) * r.block.n / 60; // prettier-ignore
      if (leute === 1) assert.ok(Math.abs(p.stunden[0] - soll) < 1.6, `${p.stunden[0]} of ${soll} h`);
      else assert.ok(p.stunden[0] + p.stunden[1] > soll * 0.85);
    });

test('the glue, the water and the oil have their time', () => {
  const p = FPLAN.plane(R('heute'), { leute: 2 }),
    L = alle(p),
    letzte = n => Math.max(...L.filter(e => e.name === n).map(e => e.z)),
    erste = n => Math.min(...L.filter(e => e.name === n).map(e => e.a));
  assert.ok(erste('Sägen') - letzte('Leimen') >= 240);
  assert.ok(erste('Feinschliff') - erste('Wässern') >= 90);
  assert.ok(p.trocken - p.oel >= 2 * TAG - 1);
  assert.ok(p.ende > p.trocken && erste('Gravur') >= erste('Ölen') + 2 * TAG);
});

test('two are quicker than one, the evening before helps, more blocks take longer', () => {
  for (const stufe of ['heute', 'schnell', 'halb']) {
    const r = R(stufe),
      s = o => FPLAN.plane(r, o).schliff;
    assert.ok(s({ leute: 2 }) < s({ leute: 1 }), stufe);
    assert.ok(s({ leute: 2, abend: true }) < s({ leute: 2 }), stufe + ', evening');
    assert.ok(s({ leute: 2, bloecke: 2 }) > s({ leute: 2 }), stufe + ', two blocks');
  }
  assert.ok(FPLAN.plane(R('schnell'), { leute: 2 }).schliff < FPLAN.plane(R('heute'), { leute: 2 }).schliff);
});

test('in words: with a weekend and with days', () => {
  const r = R('schnell'),
    p = FPLAN.plane(r, { leute: 2, abend: true }),
    s = FPLAN.satz(p);
  assert.match(s.kurz, /^Zu zweit ist ein Block an einem Wochenende fertig geschliffen\.$/);
  assert.match(
    s.dann,
    /^Geschliffen am Sonntag um \d+:\d\d Uhr, das Öl trocken am Dienstag, alles verpackt am Samstag darauf\.$/
  );
  assert.match(FPLAN.satz(FPLAN.plane(r, { leute: 1, bloecke: 2, wann: 'taeglich' })).kurz, /^Allein sind zwei Blöcke in \S+ Tagen fertig geschliffen\.$/); // prettier-ignore
  assert.equal(FPLAN.uhr(540), '9:00');
  assert.equal(FPLAN.uhr(962), '16:00');
});

test('alone one glues in two goes', () => {
  const r = R('heute');
  assert.equal(FPLAN.plane(r, { leute: 1 }).stufen, 2);
  assert.equal(FPLAN.plane(r, { leute: 2 }).stufen, 1);
});

// ---- the workshop as it stands today: its frame 6.8 × 2.5 m, open to the front and to the right (from the running game, 24.12.2026) ----
const G = { key: 'werkstatt', x: 0, y: 0, az: 90, l: 6.8, d: 2.5, h: 2.2, offen: ['n', 'o'], tore: [] };
const stueck = (key, typ, name, u, v, dreh, o = {}) => {
  const T = WPREIN.TYP[typ],
    p = WPREIN.welt(G, u, v),
    P = { x: p[0], y: p[1], az: WPREIN.n360(G.az - dreh) },
    m = T.masse(o),
    f = T.frei(o);
  return { key: 'h:ws-' + key, typ, name, ...P, o, w: m.w, d: m.d, h: m.h, rang: T.rang, weg: false, freiR: f.flaechen, frei: f.flaechen.map(q => WPREIN.viereck(P, q.r)), op: WPREIN.welt(P, ...f.op), technik: T.technik(o) }; // prettier-ignore
};
const L = [
  stueck('saege', 'ws-blockbandsaege', 'Blockbandsäge', 0.25, 1.45, 270, WPREIN.SAEGE.KLEIN),
  stueck('aggregat', 'ws-aggregat', 'Stromaggregat', -5.07, -0.02, 0),
  stueck('kreissaege', 'ws-tischkreissaege', 'Tischkreissäge', -1.9, 0.45, 270),
  stueck('schleifer', 'ws-trommelschleifer', 'Trommelschleifer', 2.53, 0.25, 270),
  stueck('bank-hinten', 'ws-werkbank', 'Werkbank hinten', -2.46, -0.91, 0, { w: 1.82, d: 0.63 }),
  stueck('bank-west', 'ws-werkbank', 'Werkbank an der Westwand', -3.06, -0.06, 270, { w: 1.06, d: 0.62 }),
  stueck('bank-weiss', 'ws-werkbank', 'Weiße Werkbank', -0.05, -0.92, 0, { w: 1.5, d: 0.6 }),
  stueck('schubladen', 'ws-schrank', 'Schubladenschrank', 1.02, -0.92, 0, { w: 0.55, d: 0.55 }),
  stueck('bank-anbau', 'ws-werkbank', 'Werkbank im Anbau', 2.33, -0.91, 0, { w: 1.9, d: 0.62 }),
  stueck('tisch', 'ws-werkbank', 'Arbeitstisch draußen', -4.1, 0.23, 0, { w: 0.96, d: 0.71 }),
  stueck('holz', 'ws-lager', 'Holzlager', -6.5, -0.3, 0),
];

test('the way of the wood goes from the store over the saw to the parcel, round what stands there', () => {
  const W = FLAUF.wege(L, R('heute'), { G }),
    H = FLAUF.hindernisse(L, WPREIN.waende(G));
  assert.deepEqual(W.folge.slice(0, 4), ['lager', 'leim', 'saege', 'trommel']);
  assert.equal(W.stationen.saege.key, 'h:ws-saege');
  assert.equal(W.fehlt.length, 0);
  assert.ok(W.m > 60 && W.m < 400, `${W.m} m`);
  assert.ok(W.wagen.m < W.m / 2, 'a trolley takes all in one go');
  assert.notEqual(W.stationen.oel.key, W.stationen.schliff.key, 'no oil where one sands');
  for (const e of W.teile) {
    assert.ok(e.punkte.length > 1 && e.m > 0);
    // nobody walks through a machine
    for (let i = 1; i < e.punkte.length; i++) {
      const [a, b] = [e.punkte[i - 1], e.punkte[i]],
        n = 20;
      for (let k = 1; k < n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n,
          y = a[1] + ((b[1] - a[1]) * k) / n;
        for (const h of H) {
          const q = WPREIN.lokal(h.P, x, y);
          assert.ok(Math.abs(q[0]) > h.w - 0.03 || Math.abs(q[1]) > h.d - 0.03, `${e.von} → ${e.nach} through ${h.P.name}`); // prettier-ignore
        }
      }
    }
  }
});

test('stood anew: shorter ways, nothing in the way, saw where it was, generator well away', () => {
  for (const stufe of ['heute', 'schnell']) {
    const g = FLAUF.besser(L, G, R(stufe));
    let r = g.next();
    while (!r.done) r = g.next();
    const { neu, vor, nach } = r.value;
    assert.ok(!neu['h:ws-saege'], 'the band saw stays');
    assert.ok(nach.m < vor.m * 0.8, `${stufe}: ${nach.m} of ${vor.m} m`);
    assert.ok(
      nach.stoesst.length < vor.stoesst.length && nach.stoesst.length < 2,
      nach.stoesst.map(e => e.text).join()
    );
    const a = neu['h:ws-aggregat'],
      q = WPREIN.lokal(G, a.x, a.y);
    assert.ok(Math.hypot(Math.max(0, Math.abs(q[0]) - 3.4), Math.max(0, Math.abs(q[1]) - 1.25)) >= 4.9, 'exhaust');
    // everything has gone somewhere: no two in the same place
    const L2 = L.map(E => (neu[E.key] ? FLAUF.versetzt(E, neu[E.key]) : E));
    for (const x of L2) for (const y of L2) if (x !== y) assert.ok(WPREIN.schnitt(WPREIN.viereck(x, [-x.w / 2, x.w / 2, -x.d / 2, x.d / 2]), WPREIN.viereck(y, [-y.w / 2, y.w / 2, -y.d / 2, y.d / 2])) < 0.03, `${x.name} in ${y.name}`); // prettier-ignore
  }
});

test('a router that stands is left alone too', () => {
  const f = Object.assign(stueck('x', 'ws-tischkreissaege', 'Portalfräse', 5.4, 0.3, 0), {
      key: 'g:7',
      typ: 'fert-fraese',
    }),
    g = FLAUF.besser([...L, f], G, R('halb'));
  let r = g.next();
  while (!r.done) r = g.next();
  assert.ok(!r.value.neu['g:7'] && !r.value.neu['h:ws-saege']);
  assert.ok(r.value.vor.stationen.fraese.key === 'g:7');
});
