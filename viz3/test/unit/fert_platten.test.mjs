// V33: the panels as one buys them (viz3/src/fert/fert_platten.js), and what a board costs with them – Falko, 24.12.2026, 16:22 and 16:29
import test from 'node:test';
import assert from 'node:assert/strict';
import { FPLATTE } from '../../src/fert/fert_platten.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FSTROM } from '../../src/fert/fert_strom.js';
const [KLEIN, MITTEL, GROSS] = FBLOCK.GROESSEN,
  nah = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, `${a} instead of ${b}`);

test('every layer comes out of a real panel: as wide as it has to be, no longer than fits into the saw, nothing sawn that is not needed', () => {
  for (const S of FPLATTE.LADEN) {
    assert.ok(/^https:/.test(S.url) && S.wie && S.platten.length > 4, S.id);
    for (const w of FPLATTE.BREITEN) {
      const W = FPLATTE.wahl(w, S.id);
      assert.ok(W && W.P.b >= w && W.l <= FPLATTE.HOCH && W.l >= 600, `${S.id} ${w}`);
      assert.ok(W.teile * W.l + (W.teile - 1) * FPLATTE.SPALT <= W.P.l && W.streifen * w + (W.streifen - 1) * FPLATTE.SPALT <= W.P.b, `${S.id} ${w}: it fits into it`); // prettier-ignore
      nah(W.eur * W.stueck, W.P.eur, 1e-9);
      if (W.P.l === W.l && W.P.b === w) assert.equal(W.schnitte, 0, 'as it comes');
      else assert.ok(W.schnitte >= 1 && W.schnitte <= W.stueck, `${S.id} ${w}: ${W.schnitte} cuts`);
    }
  }
  // the large boards: a third of 2.20 m
  const g = FPLATTE.wahl(500, 'bauhaus');
  assert.deepEqual([g.P.l, g.P.b, g.teile, g.l, g.schnitte], [2200, 500, 3, 731, 2]);
  // an unknown shop is the first one
  assert.equal(FPLATTE.laden('nirgends').id, FPLATTE.LADEN[0].id);
});

test('an order: whole panels, pieces that are left, delivery only for long ones', () => {
  const eins = B => {
    const P = FBLOCK.plan(B);
    return FPLATTE.kauf([[P.w, P.platten]], 'bauhaus');
  };
  const k = eins(KLEIN),
    m = eins(MITTEL),
    g = eins(GROSS);
  assert.deepEqual([k.platten, m.platten, g.platten], [17, 14, 6]);
  nah(k.eur, 17 * 10.95);
  nah(m.eur, 14 * 21.95);
  assert.equal(k.lieferung + m.lieferung, 0, 'short panels come as a parcel');
  assert.equal(g.zeilen[0].uebrig, 1);
  nah(g.eur, 6 * 75.85 + 29.9);
  // three blocks share one delivery and use up what is left
  const drei = FPLATTE.kauf([[500, 51]], 'bauhaus');
  assert.deepEqual([drei.platten, drei.zeilen[0].uebrig, drei.lieferung], [17, 0, 29.9]);
  assert.deepEqual(FPLATTE.kauf([], 'globus').zeilen, []);
});

test('what a board costs: oak, what is used up, petrol, time – and every one of them goes down on the way to the router', () => {
  for (const B of FBLOCK.GROESSEN) {
    const [H, S, F] = ['heute', 'schnell', 'halb'].map(id => FABLAUF.stufe(id, { B }));
    for (const J of [H, S, F]) {
      const K = J.kosten;
      nah(K.alles, K.eiche + K.vb + K.strom + K.arbeit, 1e-9);
      nah(K.arbeit, (J.m / 60) * FABLAUF.VOR.satz, 1e-9);
      nah(K.strom, FSTROM.benzin(J.kraft.std, J.kraft.kwh) * FSTROM.LITER, 1e-9);
      assert.ok(K.eiche > 5 && K.vb > 2 && K.vb < 8 && K.strom > 0.5 && K.strom < 6, B.id + ' ' + JSON.stringify(K));
      nah(
        K.vb,
        Object.values(K.teile).reduce((n, v) => n + v, 0),
        1e-9
      );
    }
    assert.ok(H.kosten.alles > S.kosten.alles && S.kosten.alles > F.kosten.alles, B.id);
  }
  // his hour, his petrol
  const a = FABLAUF.stufe('heute', { B: MITTEL, satz: 0, liter: 0 }).kosten;
  assert.equal(a.arbeit + a.strom, 0);
  // the shop changes the oak, for the large board most of all: a panel of 60 cm sawn to 50
  const b = FABLAUF.stufe('heute', { B: GROSS }).kosten.eiche,
    c = FABLAUF.stufe('heute', { B: GROSS, laden: 'globus' }).kosten.eiche;
  assert.ok(c > b + 3 && c < b + 6, `${b} ${c}`);
});

test('dividing the long panels: a step of the story and minutes for it, where the shop does not do it', () => {
  const A = FBLOCK.ablauf(GROSS, { hand: [], fraese: false });
  assert.equal(A.schritte[0].id, 'teilen');
  assert.ok(/6 lange Platten in je 3 Stücke/.test(A.schritte[0].text) && /18 Stücke zu 73 cm, eines bleibt übrig/.test(A.schritte[0].tun) && /73 cm/.test(A.schritte[0].tun), A.schritte[0].tun); // prettier-ignore
  assert.equal(FBLOCK.ablauf(MITTEL, {}).schritte[0].id, 'platten');
  assert.equal(FBLOCK.ablauf(GROSS, { laden: 'globus' }).schritte[0].id, 'platten');
  const m = laden => FABLAUF.stufe('heute', { B: GROSS, laden }).S.platten.m;
  assert.ok(m('bauhaus') - m('globus') > 1.5 && m('bauhaus') - m('globus') < 2.5, `${m('bauhaus')} ${m('globus')}`);
});

// Falko, 24.12.2026, 19:17: „Je Größe ist doch entscheidend“
test('everything that is used up grows with the board', () => {
  for (const id of ['heute', 'schnell', 'halb', 'zelle']) {
    const [k, m, g] = FBLOCK.GROESSEN.map(B => FABLAUF.stufe(id, { B }).kosten);
    for (const t of ['leim', 'oel', 'schleif', 'schnitt', 'karton'])
      assert.ok(
        k.teile[t] < m.teile[t] && m.teile[t] < g.teile[t],
        `${id} ${t} ${k.teile[t]} ${m.teile[t]} ${g.teile[t]}`
      );
    for (const t of ['eiche', 'strom', 'arbeit', 'alles']) assert.ok(k[t] < m[t] && m[t] < g[t], `${id} ${t}`);
  }
  const J = FABLAUF.stufe('heute', { B: MITTEL }),
    { teile } = J.kosten;
  // a pair of belts for 30 € does two blocks of the middle board
  const belt = J.S['planen-o'].vb + J.S['planen-u'].vb;
  nah(belt * J.block.n * 2, 30, 1.5);
  // three tenths of a litre of oil a square metre, 12 € the litre
  nah(teile.oel, 0.3 * 12 * (2 * 0.398 * 0.25 + 2 * (0.398 + 0.25) * 0.03), 0.05);
  // the joiner takes his 60 € a block, however many boards come out of it
  for (const B of FBLOCK.GROESSEN) {
    const L = FABLAUF.rechne({
      B,
      wege: Object.assign({}, FABLAUF.STUFEN[0].wege, { 'planen-o': 'lohn', 'planen-u': 'lohn' }),
    });
    nah((L.S['planen-o'].vb + L.S['planen-u'].vb) * L.block.n, 60, 1e-6);
  }
});
