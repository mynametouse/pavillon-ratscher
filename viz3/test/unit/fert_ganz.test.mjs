// V58 (Falko, 29.12.2026, 11:11 and 20:25): the block of whole panels – a slice becomes a board and a strip, or two boards –, with every stage and for every size of the shop
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FHALLE as H } from '../../src/fert/fert_halle.js';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FSTATION } from '../../src/fert/fert_station.js';
const SRC = new URL('../../src/fert/', import.meta.url);
for (const f of fs.readdirSync(SRC)) if (/^fert_st_\w+\.js$/.test(f)) await import(new URL(f, SRC));
const [KLEIN, MITTEL, GROSS] = FBLOCK.GROESSEN,
  GANZ = FABLAUF.GANZ.wege,
  plan = (g, o = { klotz: true }) => FBLOCK.plan(FBLOCK.brett(g, GANZ), o),
  STUFEN = [...FABLAUF.STUFEN, ...FABLAUF.NEBEN.filter(s => s.id !== 'ganz')];
const film = (g, wege) => {
  const B = FBLOCK.brett(FBRETT.ok({ l: g.l, b: g.b, h: g.h, holz: 'eiche' }), wege);
  return FBLOCK.ablauf(B, { rauch: false, presse: wege.leimen === 'zwingen' ? 'zwingen' : 'rahmen', fraese: wege['planen-o'] === 'cnc', hobeln: wege.format === 'hobel', hand: FHANDW.schritte(B, wege, () => 1), wege, klotz: true, min: () => 1 }); // prettier-ignore
};
test('the large board: 17 panels 80 × 60, 19 slices, 22 boards and four strips left', () => {
  const P = plan(GROSS);
  assert.deepEqual([P.platten, P.w, P.l, P.scheiben, P.n], [17, 600, 800, 19, 22]);
  assert.deepEqual([P.teil.saege, P.teil.streif, P.teil.je, P.teil.dazu, P.teil.rest, P.teil.brett], [495, 100, 5, 3, 4, 400]); // prettier-ignore
  assert.equal(P.haelften, 9);
  assert.ok(P.kilo > 98 && P.kilo < 108, String(P.kilo));
  // board, kerf and strip are the panel less a millimetre at either end
  assert.ok(P.teil.saege + 3 + P.teil.streif <= P.w - 2 + 0.5);
  assert.ok(P.teil.je * P.teil.streif >= P.teil.saege);
});
test('the middle one: panels 80 × 40, nothing to divide; the small one: every slice gives two', () => {
  const M = plan(MITTEL),
    K = plan(KLEIN);
  assert.deepEqual([M.platten, M.w, M.teil, M.n], [14, 400, null, M.scheiben]);
  assert.deepEqual([K.platten, K.w, K.teil.k, K.teil.je, K.n], [11, 600, 2, 0, 2 * K.scheiben]);
  assert.ok(2 * K.teil.saege + 3 <= 600);
  // only whole panels of the shop: none of them is divided
  for (const P of [M, K, plan(GROSS)]) assert.deepEqual([P.kauf.stueck, P.kauf.P.l, P.kauf.P.b], [1, 800, P.w]);
});
test('it goes with every stage and back again; twice is once', () => {
  for (const s of STUFEN) {
    const w = FABLAUF.mitPlatte(s.wege, 'ganz');
    assert.equal(w.platte, 'ganz', s.id);
    assert.deepEqual(FABLAUF.mitPlatte(w, 'ganz'), w, s.id);
    assert.deepEqual(FABLAUF.mitPlatte(w, 'heute'), s.wege, s.id);
    for (const g of FBLOCK.GROESSEN) {
      const B = FBLOCK.brett(g, w);
      assert.deepEqual(FBLOCK.brett(B, w), B, `${s.id} ${g.id}`);
      assert.ok(g.l - B.ganz <= 3 && g.b - B.b <= 2, `${s.id} ${g.id}: never more than 3 mm shorter`);
      const J = FABLAUF.rechne({ B: g, wege: w });
      assert.ok(J.m > 5 && J.m < 130 && J.block.n >= 20, `${s.id} ${g.id}: ${J.m} min, ${J.block.n}`);
    }
  }
});
test('the film: two halves with an hour between, then the saw for large and small, strips only for the large one', () => {
  for (const s of STUFEN)
    for (const g of FBLOCK.GROESSEN) {
      const w = FABLAUF.mitPlatte(s.wege, 'ganz'),
        A = film(g, w),
        L = A.schritte.map(q => q.id),
        name = `${s.id} ${g.id}`,
        wo = id => L.indexOf(id);
      assert.equal(new Set(L).size, L.length, name);
      assert.equal(L.some(q => q.startsWith('scheibeteilen:')), g !== MITTEL, name); // prettier-ignore
      assert.equal(L.some(q => q.startsWith('streifenkleben:')), g === GROSS, name); // prettier-ignore
      if (g !== MITTEL) assert.ok(wo('stapel') < wo('scheibeteilen:anlegen'), name);
      if (A.P.haelften && /^(zwingen|rahmen)$/.test(w.leimen)) {
        const k = 'leim-' + (A.P.haelften - 1);
        const T = L.slice(wo(k) + 1, wo(k) + 7);
        assert.deepEqual([...T.slice(0, 2).sort(), ...T.slice(2)], ['auflegen-u', 'ausrichten-u', 'pressen-u', 'ruhen', 'loesen-u', 'leim-' + A.P.haelften], name); // prettier-ignore
      }
      // every trip has its place, and no more boards on the trolley than go on it
      const F = H.folge(A, w),
        p = H.plan(F, { stufe: s.id });
      for (let i = 1; i < F.length; i++)
        if (F[i].ort !== F[i - 1].ort) assert.ok(H.weg(p, F[i - 1].ort, F[i].ort).frei, `${name}: ${F[i - 1].ort} → ${F[i].ort}`); // prettier-ignore
      for (const q of A.schritte) if (q.fahrt && q.fahrt.was === 'bretter') assert.ok(q.fahrt.n <= FBLOCK.PASST(A.B || FBLOCK.brett(g, w)) || q.fahrt.zu === 'scheibe', `${name}: ${q.fahrt.n}`); // prettier-ignore
    }
});
test('both scenes are told for every board, the ones that have no strips take the large one’s', () => {
  for (const id of ['scheibeteilen', 'streifenkleben']) {
    const D = FSTATION.L.find(s => s.id === id);
    for (const g of FBLOCK.GROESSEN) assert.ok(D.schritte0(g, D.wege[0], {}).length > 2, `${id} ${g.id}`);
  }
});
