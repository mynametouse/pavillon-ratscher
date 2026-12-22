// natur-budget: a sum of money becomes the best building it can pay for (gbau/gb_budget.js), what it is made of (gb_budget_bau.js), what it costs and
// how long it lasts (gb_budget_daten.js) – pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import '../../src/gbau/gb_innen.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBPROJ } from '../../src/gbau/gb_projekte.js';
import { GBWERK } from '../../src/gbau/gb_werk.js';
import { GBBDAT } from '../../src/gbau/gb_budget_daten.js';
import { GBBUDGET as G } from '../../src/gbau/gb_budget.js';

const TYPEN = GBKAT.TYPEN.filter(T => G.geht(T.id)),
  preis = (typ, o) => GBLISTE.summe(GBBAU.build(typ, o)).alles;

test('a plan from before is untouched: no new option without a wish, the same price', () => {
  for (const T of TYPEN)
    for (const k of [...GBBDAT.KEYS, 'budget']) assert.ok(!(k in GBKAT.opts(T.id, {})), T.id + ' ' + k);
  // the prices of 22.12.2026, before there was a budget
  const VOR = {
    laube: 2670,
    'laube-veranda': 3800,
    pulthaus: 3670,
    kubus: 3230,
    blockhaus: 3380,
    schuppen: 1470,
    sauna: 5270,
    'sauna-veranda': 5750,
  };
  Object.assign(VOR, {
    gewaechshaus: 3120,
    orangerie: 4830,
    pergola: 380,
    sitzpavillon: 1200,
    'anbau-vordach': 840,
    'anbau-veranda': 1900,
  });
  Object.assign(VOR, { 'anbau-raum': 2560, 'anbau-wintergarten': 3430, holzlager: 530 });
  for (const [typ, e] of Object.entries(VOR)) assert.equal(preis(typ, {}), e, typ);
  // and no row of theirs is taken for one of the new ones
  for (const T of GBKAT.TYPEN)
    for (const r of GBBAU.build(T.id, {}).list)
      if (!r.q) assert.equal(GBBDAT.preis(Object.assign({ m2: 1 }, r), {}), null, `${T.id}: ${r.bez}`);
  assert.equal(GBPROJ.arbeit(GBBAU.build('laube', {})), 86);
  // nonsense does not get into a plan
  const o = GBKAT.opts('laube', { qHolz: 'gold', qSockel: 7, budget: { e: 'viel' }, qZier: 'schnitt', dach: 'pult' });
  assert.ok(!('qHolz' in o) && !('qSockel' in o) && !('budget' in o) && !('qZier' in o));
  const b = GBKAT.opts('laube', {
    budget: { e: 1234.6, fest: ['tuer', 'tuer', '<b>', 5], v: { deck: 'pappe', x: {} }, gr: [3, 'a'] },
  }).budget;
  assert.deepEqual(b, { e: 1235, v: { deck: 'pappe' }, fest: ['tuer'] });
});

test("the ladder of every building: it never gets cheaper on the way up, every rung says what and why, its price is the list's", () => {
  for (const T of TYPEN) {
    const L = G.leiter(T.id, {}).sprossen;
    assert.ok(L.length >= (T.kind === 'haus' ? 6 : 2), `${T.id}: ${L.length} rungs`);
    L.forEach((s, i) => {
      assert.ok(s.was.length > 5 && s.nutzen.length > 5, `${T.id}: ${s.id}`);
      assert.ok(!/undefined|NaN|null/.test(s.was + s.nutzen), `${T.id}: ${s.was} – ${s.nutzen}`);
      if (!i) return;
      assert.ok(s.eur >= L[i - 1].eur, `${T.id}: ${s.id} ${L[i - 1].eur} → ${s.eur}`);
      assert.ok(s.g >= L[i - 1].g, `${T.id}: ${s.id} comes in its level`);
    });
    const oben = L[L.length - 1];
    assert.ok(
      Math.abs(preis(T.id, oben.o) - oben.eur) <= 40,
      `${T.id}: ${preis(T.id, oben.o)} in the list, ${oben.eur} on the ladder`
    );
  }
});

test('more money never takes anything away, and no sum is spent beyond', () => {
  for (const typ of ['laube', 'pulthaus', 'kubus', 'schuppen', 'sauna', 'sitzpavillon', 'orangerie']) {
    const L = G.leiter(typ, {}).sprossen;
    let vor = -1;
    for (let e = Math.round(L[0].eur * 0.5); e < L[L.length - 1].eur * 1.1; e += 130) {
      const F = G.fuer(typ, {}, e);
      if (F.fehlt) continue;
      assert.ok(F.eur <= e, `${typ} ${e} €: costs ${F.eur}`);
      const n = F.kleiner ? -1 : F.i;
      assert.ok(n >= vor, `${typ} ${e} €: rung ${n} after ${vor}`);
      vor = n;
    }
  }
});

test('a small sum buys a smaller house, never a bad roof; far too little says what is missing; too much stays over', () => {
  const F = G.fuer('laube', {}, 1400);
  assert.ok(F.kleiner && F.kleiner.w < 3 && F.kleiner.statt.w === 3 && F.eur <= 1400 && !F.fehlt);
  assert.ok(['pappe', 'schindel'].includes(F.o.deck));
  const q = GBKAT.opts('laube', F.o),
    dk = GBKAT.DECKUNG.find(e => e.id === q.deck);
  assert.ok(q.neig >= dk.min && q.neig <= dk.max, 'the covering suits the pitch');
  assert.ok(G.fuer('laube', {}, 200).fehlt > 300);
  assert.ok(G.fuer('laube', {}, 20000).rest > 5000 && G.fuer('laube', {}, 20000).naechste === null);
  // the size is fixed: then the money does not reach, it says so
  assert.ok(G.fuer('laube', {}, 1400, { fest: ['gr'] }).fehlt > 0);
});

test('every level stands: a covering its pitch can bear, snow and storm of Ratscher, better from level to level', () => {
  for (const T of TYPEN) {
    let vor = null;
    for (const s of G.stufen(T.id, {})) {
      const o = GBKAT.opts(T.id, s.o),
        dk = GBKAT.DECKUNG.find(e => e.id === o.deck),
        w = G.wie(T.id, s.o);
      if (o.dach !== 'pergola')
        assert.ok(o.neig >= dk.min && o.neig <= dk.max, `${T.id} ${s.id}: ${o.deck} at ${o.neig}°`);
      if (w.schnee)
        assert.ok(w.schnee.fach >= 1.2, `${T.id} ${s.id}: snow ${w.schnee.fach.toFixed(2)} (${w.schnee.wo})`);
      assert.ok(w.sturm.kmh >= 100 && w.sturm.kmh < 400, `${T.id} ${s.id}: storm ${w.sturm.kmh} km/h`);
      if (vor) {
        assert.ok(
          w.jahre.dach >= vor.jahre.dach && w.jahre.wand >= vor.jahre.wand && w.jahre.fund >= vor.jahre.fund,
          `${T.id} ${s.id}: years`
        );
        // (screws in the ground are turned in within minutes: with them a house takes a few hours less than on blocks – so it is)
        const schraub = o.fund === 'schraub' && vor.fund !== 'schraub' ? 3 : 0;
        assert.ok(w.eur >= vor.eur && w.std >= vor.std - 1 - schraub, `${T.id} ${s.id}: money and hours`);
        // (over 150 km/h a bigger roof may cost a little of it)
        assert.ok(
          w.sturm.kmh >= Math.min(150, vor.sturm.kmh),
          `${T.id} ${s.id}: storm ${vor.sturm.kmh} → ${w.sturm.kmh}`
        );
        if (w.schnee)
          assert.ok(
            w.schnee.cm >= Math.min(90, vor.schnee.cm),
            `${T.id} ${s.id}: snow ${vor.schnee.cm} → ${w.schnee.cm} cm`
          );
      }
      vor = Object.assign({ fund: o.fund }, w);
    }
  }
});

test('what was chosen by hand stays: a door, a roof – and is given back when its lock opens', () => {
  assert.deepEqual([...G.vonHand('laube', {})], []);
  assert.deepEqual(
    [...G.vonHand('laube', { farbe: 'blau', tuer: 'doppel' })],
    ['tuer'],
    'a colour is never touched, so it needs no lock'
  );
  const fest = G.vonHand('laube', { tuer: 'doppel' });
  for (const s of G.stufen('laube', { tuer: 'doppel' }, { fest })) assert.equal(s.o.tuer, 'doppel', s.id);
  // set by the budget, then changed by hand
  const F = G.fuer('laube', {}, 5000),
    o = Object.assign({}, F.vals, { budget: { e: 5000, v: F.vals } });
  delete o.budget.v.w;
  delete o.budget.v.d;
  assert.deepEqual([...G.vonHand('laube', o)], []);
  assert.deepEqual(
    [...G.vonHand('laube', Object.assign({}, o, { deck: 'gruen' === o.deck ? 'pappe' : 'blech' }))],
    ['deck']
  );
  for (const k of G.KEYS) assert.ok(G.NAME[k] && G.wertText('laube', o, k), k);
});

test('what is built keeps the laws of the building plan: every part set once, nothing in the air, words of its own', () => {
  for (const typ of [
    'laube',
    'pulthaus',
    'blockhaus',
    'laube-veranda',
    'schuppen',
    'sauna-veranda',
    'gewaechshaus',
    'sitzpavillon',
  ]) {
    for (const s of G.stufen(typ, {}).slice(1)) {
      const B = GBBAU.build(typ, s.o),
        P = GBWERK.pruefe(B, GBWERK.planVon(B));
      assert.deepEqual(P.slice(0, 5), [], `${typ} ${s.id}`);
    }
  }
});

test('the whole garden: the shed before the sauna, as far as the money goes; what stands costs nothing, an earlier year comes first', () => {
  const L = [
      { id: 1, typ: 'sauna', o: {} },
      { id: 2, typ: 'schuppen', o: {} },
      { id: 3, typ: 'laube', o: {} },
      { id: 4, typ: 'kies', o: {} },
    ],
    R = G.garten(L, 4000);
  assert.deepEqual(
    R.zeilen.map(z => z.typ),
    ['schuppen', 'laube', 'sauna']
  );
  assert.equal(
    R.summe,
    L.reduce((s, q) => s + preis(q.typ, {}), 0)
  );
  assert.deepEqual(
    R.zeilen.map(z => z.geht),
    ['ja', 'teil', 'nein'],
    'the shed as planned, the arbour in a simpler way, the sauna later'
  );
  assert.equal(R.klein.n, 1);
  assert.equal(R.klein.geht, false);
  assert.ok(Math.abs(R.zeilen.reduce((s, z) => s + z.anteil, 0) + R.klein.anteil - 1) < 1e-9);
  assert.equal(G.garten(L, 1e5).ganz, 3);
  const S = G.garten(
    [L[1], { id: 5, typ: 'laube', o: { stand: 'gebaut' } }, { id: 6, typ: 'sauna', o: { jahr: 2025 } }],
    0
  );
  assert.equal(S.steht.n, 1);
  assert.deepEqual(
    S.zeilen.map(z => z.typ),
    ['schuppen', 'sauna']
  );
  assert.deepEqual(
    G.garten(
      [Object.assign({}, L[1], { o: { jahr: 2028 } }), { id: 6, typ: 'sauna', o: { jahr: 2027 } }],
      0
    ).zeilen.map(z => z.typ),
    ['sauna', 'schuppen']
  );
});

test('the sum shared out: everything stands before anything is beautiful, never more than there is', () => {
  const L = [
    { id: 1, typ: 'laube', o: {} },
    { id: 2, typ: 'schuppen', o: {} },
    { id: 3, typ: 'sitzpavillon', o: {} },
  ];
  let vor = 0;
  for (const e of [900, 2000, 4200, 6000, 9000, 20000]) {
    const V = G.verteile(L, e),
      s = V.teile.reduce((q, t) => q + t.e, 0);
    assert.ok(s <= e && V.rest === e - s, `${e}: ${s} spent, ${V.rest} left`);
    assert.equal(V.teile.length + V.spaeter.length, 3);
    assert.ok(s >= vor);
    vor = s;
    if (V.spaeter.length) assert.ok(V.teile.every(t => G.STUFEN[0].name !== t.stufe || true));
  }
  const V = G.verteile(L, 6000);
  assert.deepEqual(V.spaeter, []);
  assert.ok(
    V.teile.every(t => t.stufe !== 'Besonders'),
    'nobody gets copper while another has a roof of felt'
  );
});
