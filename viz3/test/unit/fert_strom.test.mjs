// natur-werkstrom: where the workshop's power comes from (fert/fert_strom.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FSTROM as F } from '../../src/fert/fert_strom.js';
import { FABLAUF as A } from '../../src/fert/fert_ablauf.js';
import { VSPSTROM } from '../../src/vs/vs_produkte_strom.js';
const B = { l: 398, b: 250, h: 30 },
  J = id => A.stufe(id, { B }),
  Q = F.quelle;

test('petrol: the two points of the data sheet, half and full load', () => {
  assert.ok(Math.abs(F.benzin(1, 2.5) - 25 / 10) < 0.1);
  assert.ok(Math.abs(F.benzin(1, 5) - 25 / 6.5) < 0.2);
  // a generator that only runs drinks too
  assert.equal(F.benzin(1, 0), F.LEER);
});

test('a board: every machine of the way is counted, the quick way needs less than half the petrol', () => {
  const h = F.brett(J('heute')),
    s = F.brett(J('schnell'));
  assert.deepEqual(h.masch.map(m => m.id).sort(), ['exzenter', 'kantenfraese', 'kreissaege', 'saege', 'trommel']);
  // (the laser only where an engraving is asked for)
  assert.ok(F.brett(A.stufe('heute', { B: Object.assign({}, B, { gravur: 'x' }) })).masch.some(m => m.id === 'laser'));
  assert.ok(Math.abs(h.masch.reduce((n, m) => n + m.kwh, 0) - h.kwh) < 1e-9);
  assert.ok(h.liter > 1.2 && h.liter < 2.3, `${h.liter} l`);
  assert.ok(s.liter < h.liter / 2);
  assert.ok(Math.abs(h.eur - h.liter * F.LITER) < 1e-9);
  // with the router: it is there, the drum sander is not
  const c = F.brett(J('halb')).masch.map(m => m.id);
  assert.ok(c.includes('fraese') && !c.includes('trommel'));
});

test('every way with a running machine knows which one it is', () => {
  for (const s of A.SCHRITTE)
    for (const w of s.wege) {
      if (!w.a || w.cnc || s.id === 'wenden') continue;
      assert.ok(F.welche(s.id, w.k) || w.kw > 0, `${s.id}.${w.k}`);
    }
});

test('which station starts which machine', () => {
  const lv = id => F.QUELLEN.slice(1).map(q => F.start(id, q).lv);
  assert.deepEqual(lv('kantenfraese'), [0, 0, 0, 0]);
  assert.deepEqual(lv('laser'), [0, 0, 0, 0]);
  // the big motors: never on the small one, on the others with a soft starter
  assert.deepEqual(lv('saege'), [2, 1, 1, 1]);
  assert.equal(F.kleinste('trommel').Q.id, 's2');
  // the router needs four kilowatts
  assert.deepEqual(lv('fraese'), [2, 2, 0, 0]);
  assert.equal(F.kleinste('fraese').Q.id, 's3');
  // the generator drives them all today
  for (const id of Object.keys(F.MASCH)) assert.equal(F.start(id, Q('benzin')).lv, 0);
});

test('the sources are products with a price and a page', () => {
  for (const q of F.QUELLEN.slice(1, 4)) {
    const S = VSPSTROM.STATION[q.id];
    assert.equal(q.wh, S.wh);
    assert.ok(S.preis > 300 && S.quelle.length && /2026$/.test(S.stand));
  }
  assert.equal(Q('fest').ac, VSPSTROM.WR.w48g.ac);
  // three modules in a row stay below what charger and station stand on the coldest morning
  const m = VSPSTROM.MODUL.m440,
    kalt = 3 * m.voc * (1 + (m.kv / 100) * (-15 - 25));
  assert.ok(kalt < VSPSTROM.REGLER.r150.v[1] && kalt < VSPSTROM.STATION.s3.ein[0].v[1], `${kalt} V`);
});

test('with a battery: what it drives, what is left for the generator, the sun', () => {
  const h = J('heute'),
    k = F.rechne(h, { q: 's1' }),
    g = F.rechne(h, { q: 's2', n: 2 });
  assert.equal(k.ganz, false);
  assert.ok(k.rest.liter > 0 && k.rest.liter < k.b.liter);
  assert.equal(g.ganz, true);
  assert.equal(g.rest.liter, 0);
  assert.ok(Math.abs(g.spart - g.b.eur) < 1e-9);
  const [jun, okt, dez] = g.monate;
  assert.ok(jun.tag > okt.tag && okt.tag > dez.tag);
  assert.ok(jun.wochenende > okt.wochenende && okt.wochenende > dez.wochenende);
  // more modules never make it worse, and a full battery is never more than a full battery
  const g1 = F.rechne(h, { q: 's2', n: 1 });
  assert.ok(g1.monate.every((e, i) => e.wochenende <= g.monate[i].wochenende));
  assert.ok(Math.abs(g.ladung * g.je - F.voll(Q('s2'))) < 1e-9);
  // less sun at the real place: longer until it is full, fewer boards, the same money
  const e = F.rechne(h, { q: 's2', n: 2, ernte: Array.from({ length: 12 }, () => 20) });
  assert.ok(e.monate[0].voll > jun.voll && e.monate[0].wochenende < jun.wochenende && e.eur === g.eur);
  // the station is too weak for the router: that part stays with the generator
  const c = F.rechne(J('halb'), { q: 's2', n: 2 });
  assert.equal(c.ganz, false);
  assert.ok(c.rest.liter > 0);
  // filling the battery at full load burns less than running beside the machines
  assert.ok(g.notlade.liter < g.b.liter);
  assert.equal(
    g.eur,
    g.kosten.reduce((t, e) => t + e[1], 0)
  );
});

test('what is proposed makes a block at every weekend from April to September, and the quick way needs less', () => {
  for (const id of ['heute', 'schnell', 'halb']) {
    const j = J(id),
      v = F.vorschlag(j);
    assert.ok(v && v.ganz, id);
    for (const m of [3, 4, 5, 6, 7, 8]) assert.ok(F.wochenende(v.Q, v.n, v.je, m) >= 0.95 * j.block.n, `${id} ${m}`);
  }
  assert.ok(F.vorschlag(J('schnell')).eur < F.vorschlag(J('heute')).eur);
});
