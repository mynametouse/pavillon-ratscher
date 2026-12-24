// V33: the panels as one buys them (viz3/src/fert/fert_platten.js), and what a board costs with them – Falko, 24.12.2026, 16:22 and 16:29
import test from 'node:test';
import assert from 'node:assert/strict';
import { FPLATTE } from '../../src/fert/fert_platten.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FABLAUF } from '../../src/fert/fert_ablauf.js';
import { FSTROM } from '../../src/fert/fert_strom.js';
import { FMESSEN } from '../../src/fert/fert_messen.js';
import { FWEG } from '../../src/fert/fert_weg.js';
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
      nah(K.alles, K.eiche + K.lieferung + K.vb + K.strom + K.arbeit, 1e-9);
      nah(K.arbeit, (J.m / 60) * FABLAUF.VOR.satz, 1e-9);
      nah(K.strom, FSTROM.benzin(J.kraft.std, J.kraft.kwh) * FSTROM.LITER, 1e-9);
      assert.ok(K.eiche > 5 && K.vb > 4 && K.vb < 14 && K.strom > 0.5 && K.strom < 6, B.id + ' ' + JSON.stringify(K));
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
  // a pair of belts for 30 € does two blocks of the middle board, a band for 56 € three of them, a bucket of glue for 29.99 € one and four tenths
  const belt = J.S['planen-o'].vb + J.S['planen-u'].vb;
  nah(belt * J.block.n * 2, 30, 1e-6);
  nah(J.S.saegen.vb * J.block.n * 3, 56, 1e-6);
  nah(teile.leim * J.block.n * 1.4, 29.99, 1e-6);
  // 45 hundredths of a litre of oil a square metre, 12 € the litre
  nah(teile.oel, 0.45 * 11.98 * (2 * 0.398 * 0.25 + 2 * (0.398 + 0.25) * 0.03), 1e-6);
  nah(J.S.schleifen.vb + J.S.fein.vb, (2.9 * 16.99) / 80, 1e-6);
  // the joiner takes his 60 € a block, however many boards come out of it
  for (const B of FBLOCK.GROESSEN) {
    const L = FABLAUF.rechne({
      B,
      wege: Object.assign({}, FABLAUF.STUFEN[0].wege, { 'planen-o': 'lohn', 'planen-u': 'lohn' }),
    });
    nah((L.S['planen-o'].vb + L.S['planen-u'].vb) * L.block.n, 60, 1e-6);
  }
});

// ---------------------------------------------------------------- V37: Falko, 24.12.2026, 20:04: „Rechne akkurat“ ----------------------------------------------------------------
const cent = v => Math.round(v * 100) / 100,
  brett = (g, x) => Object.assign({}, { l: g.l, b: g.b, h: g.h }, x),
  GLATT = { rille: false, unten: 'fase' };
test('reckoned a second time by another program, from the same measures and prices: the same to the cent', () => {
  // minutes and € of a board today, 25 € an hour (24.12.2026; the plain board, with the groove, with the Swiss edge, with both)
  const SOLL = [
    [GLATT, [60.8, 72.7, 89.5], [42.48, 57.41, 83.18]],
    [{ rille: true, unten: 'fase' }, [71.3, 84.0, 101.5], [47.11, 62.43, 88.59]],
    [{ rille: false, unten: 'schweizer' }, [64.2, 76.6, 93.7], [43.92, 59.02, 84.97]],
    [{ rille: true, unten: 'schweizer' }, [74.7, 87.8, 105.7], [48.55, 64.04, 90.38]],
  ];
  for (const [x, m, e] of SOLL)
    FBLOCK.GROESSEN.forEach((g, i) => {
      const J = FABLAUF.stufe('heute', { B: brett(g, x) });
      nah(J.m, m[i], 0.06);
      nah(J.kosten.alles, e[i], 0.011);
    });
  // their own order of August 2026: a block of the small ones and one of the middle ones, 493.45 € and no delivery
  const [k, m] = [KLEIN, MITTEL].map(B => FBLOCK.plan(B));
  nah(k.preis + m.preis, 493.45, 1e-6);
  assert.equal(FPLATTE.fracht(k.kauf) + FPLATTE.fracht(m.kauf), 0);
});

test('every item says what it is made of, and what one reads adds up', () => {
  for (const g of FBLOCK.GROESSEN)
    for (const id of ['heute', 'schnell', 'halb']) {
      const J = FABLAUF.stufe(id, { B: g }),
        L = FABLAUF.posten(J);
      nah(L.reduce((n, q) => n + q.eur, 0), J.kosten.alles - J.kosten.arbeit, 1e-9); // prettier-ignore
      for (const q of L) assert.ok(q.name && q.eur > 0 && /\d/.test(q.wie), `${g.id} ${id} ${q.id}: ${q.wie}`);
      assert.equal(L.some(q => q.id === 'lieferung'), g.id === 'gross', 'only long panels come with a carrier'); // prettier-ignore
    }
  // the sums under the items are the items
  const J = FABLAUF.stufe('heute', { B: MITTEL }),
    q = id => FABLAUF.posten(J).find(e => e.id === id),
    zahlen = t => t.match(/\d+,\d\d/g).map(v => +v.replace(',', '.'));
  assert.equal(q('eiche').wie, '14 Platten zu 21,95 €, geteilt durch 20 Bretter');
  assert.equal(cent((14 * 21.95) / 20), cent(q('eiche').eur));
  for (const id of ['leim', 'schleif', 'karton', 'set']) nah(zahlen(q(id).wie).reduce((n, v) => n + v, 0), q(id).eur, 0.011); // prettier-ignore
  const [l, p] = zahlen(q('strom').wie);
  nah(l * p, q('strom').eur, 0.011);
});

test('hands do not shrink with the board: taking up, laying on and changing discs cost the small one as much', () => {
  const [k, , g] = FBLOCK.GROESSEN.map(B => FABLAUF.stufe('heute', { B }));
  for (const id of ['format', 'rille', 'kante', 'schweizer', 'schleifen', 'fein', 'oelen', 'planen-o']) {
    const a = k.S[id].m / g.S[id].m;
    assert.ok(a > 0.5 && a < 0.92, `${id} ${a}`);
  }
  // both of them are at the saw: a cut takes 1.3 minutes on 40 cm, 23 minutes go into lifting, clamping, stacking – twice all of it
  const J = FABLAUF.stufe('heute', { B: MITTEL });
  nah(J.S.saegen.m * J.block.n, 2 * (1.3 * J.block.schnitte + 23), 1e-9);
  // the lower edge is done as well, by the small router or on the table saw
  const s = FABLAUF.stufe('heute', { B: brett(MITTEL, GLATT) }).S;
  assert.ok(s.kante.m > J.S.kante.m + 2 && !s.schweizer.da && s.kante.a === 2 * J.S.kante.a);
});

test('what is ordered on top costs on top: groove, Swiss edge, smoke, engraving – none of them is in the plain board', () => {
  for (const g of FBLOCK.GROESSEN) {
    const K = x => FABLAUF.stufe('heute', { B: brett(g, Object.assign({}, GLATT, x)) }).kosten.alles,
      a = K({}),
      [r, s, h, l] = [{ rille: true }, { unten: 'schweizer' }, { holz: 'raeucher' }, { gravur: 'x' }].map(
        x => K(x) - a
      );
    assert.ok(r > 4 && r < 6 && s > 1 && s < 2.5 && h > 1 && h < 2 && l > 0.8 && l < 1.5, [g.id, r, s, h, l].join());
  }
  assert.equal(FABLAUF.stufe('heute', { B: MITTEL }).S.gravur.da, false);
});

test('what goes wrong is paid by the good ones, but for its parcel', () => {
  const a = FABLAUF.stufe('heute', { B: MITTEL }),
    b = FABLAUF.stufe('heute', { B: MITTEL, gut: 0.8 });
  for (const t of ['eiche', 'strom', 'arbeit']) nah(b.kosten[t], a.kosten[t] / 0.8, 1e-9);
  for (const t of ['karton', 'set']) assert.equal(b.kosten.teile[t], a.kosten.teile[t]);
  nah(b.m, a.m / 0.8, 1e-9);
  assert.equal(FABLAUF.stufe('heute', { B: MITTEL, gut: 1.4 }).kosten.alles, a.kosten.alles);
});

test('one number wherever it stands: the groups of the sheet, the lines they time, the way through the shop all add up to the minutes of a board', () => {
  for (const g of FBLOCK.GROESSEN)
    for (const id of ['heute', 'schnell', 'halb', 'linie'])
      for (const x of [{}, { gut: 0.75 }, { tempo: { rille: 1.7, saegen: 0.8 }, plan: 2 }]) {
        const J = FABLAUF.stufe(id, Object.assign({ B: g }, x)),
          w = [g.id, id, JSON.stringify(x)].join(' ');
        nah(J.gruppen.reduce((n, q) => n + q.m, 0), J.m, 1e-9); // prettier-ignore
        nah(J.schritte.reduce((n, z) => n + z.m + z.e, 0) * J.schwund, J.m, 1e-9);
        assert.equal(J.S.wenden.da, !!J.cnc, w + ': laying in and turning over is a step at the router only');
        assert.ok(J.cnc || J.S.wenden.m === 0, w);
        if (id === 'heute') nah(FMESSEN.summe(FMESSEN.zeilen(Object.assign({ B: g }, x))), (J.m * J.block.n) / J.schwund, 1e-6); // prettier-ignore
        nah(FWEG.halte(J, J.maschinen.map(q => q.typ)).reduce((n, h) => n + h.m, 0), J.m, 1e-9); // prettier-ignore
      }
  // a number of one's own for a way is all of the step, setting up as well
  const J = FABLAUF.stufe('heute', { B: MITTEL, zahlen: { 'format.schlitten.m': 6 } });
  assert.deepEqual([J.S.format.m, J.S.format.e], [6, 0]);
});
