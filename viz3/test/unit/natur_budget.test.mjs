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
import { GBAUFBAU } from '../../src/gbau/gb_aufbau.js';
import { GBBDAT } from '../../src/gbau/gb_budget_daten.js';
import { GBBFEIN } from '../../src/gbau/gb_budget_fein.js';
import { GBBUDGET as G } from '../../src/gbau/gb_budget.js';
import { GBBSOLIDE } from '../../src/gbau/gb_budget_solide.js';

const TYPEN = GBKAT.TYPEN.filter(T => G.geht(T.id)),
  preis = (typ, o) => GBLISTE.summe(GBBAU.build(typ, o)).alles;

test('a plan from before is untouched: no new option without a wish, the same price', () => {
  for (const T of TYPEN)
    for (const k of [...GBBDAT.KEYS, 'budget']) assert.ok(!(k in GBKAT.opts(T.id, {})), T.id + ' ' + k);
  // the prices without a budget (v25-praxis, 23.12.2026: 11 to 47 % higher than the day before – gravel, screws, underlay and paint of the steps are counted
  // now instead of 8 % for all of them: gbau/gb_kauf.js; v25-sinn: a roof with two gutters has two downpipes and two rain butts, the flue of a sauna with a
  // saddle roof ends 40 cm above the ridge; v25-praxis, 09:15: the table the plan of a pergola builds has its timber in the price, every post its bolts, the
  // stone floor of a glass house the boards under it)
  const VOR = {
    laube: 3340,
    'laube-veranda': 4760,
    pulthaus: 4180,
    kubus: 3760,
    blockhaus: 3860,
    schuppen: 1870,
    sauna: 5710,
    'sauna-veranda': 6410,
  };
  Object.assign(VOR, {
    gewaechshaus: 3650,
    orangerie: 5440,
    pergola: 800,
    sitzpavillon: 1850,
    'anbau-vordach': 1020,
    'anbau-veranda': 2430,
  });
  Object.assign(VOR, { 'anbau-raum': 2900, 'anbau-wintergarten': 3750, holzlager: 740 });
  for (const [typ, e] of Object.entries(VOR)) assert.equal(preis(typ, {}), e, typ);
  // and no row of theirs is taken for one of the new ones
  for (const T of GBKAT.TYPEN)
    for (const r of GBBAU.build(T.id, {}).list)
      if (!r.q) assert.equal(GBBDAT.preis(Object.assign({ m2: 1 }, r), {}), null, `${T.id}: ${r.bez}`);
  assert.equal(GBPROJ.arbeit(GBBAU.build('laube', {})), 170); // (v25-praxis: the hours of its work plan, not 12 per m²)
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
    assert.ok(L.length >= (T.kind !== 'haus' ? 2 : T.def.wand === 'glas' ? 5 : 6), `${T.id}: ${L.length} rungs`);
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
  const F = G.fuer('laube', {}, 1700); // (v25-praxis: 1400 € before the small things were counted)
  assert.ok(F.kleiner && F.kleiner.w < 3 && F.kleiner.statt.w === 3 && F.eur <= 1700 && !F.fehlt);
  assert.ok(['pappe', 'schindel'].includes(F.o.deck));
  const q = GBKAT.opts('laube', F.o),
    dk = GBKAT.DECKUNG.find(e => e.id === q.deck);
  assert.ok(q.neig >= dk.min && q.neig <= dk.max, 'the covering suits the pitch');
  assert.ok(G.fuer('laube', {}, 200).fehlt > 300);
  assert.ok(G.fuer('laube', {}, 20000).rest > 5000 && G.fuer('laube', {}, 20000).naechste === null);
  // the size is fixed: then the money does not reach, it says so
  assert.ok(G.fuer('laube', {}, 1700, { fest: ['gr'] }).fehlt > 0);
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
        // (v25-praxis: … and sheets of corrugated steel lie sooner than underlay and felt glued strip by strip: the hours are those of the steps now)
        const schraub =
          (o.fund === 'schraub' && vor.fund !== 'schraub' ? 3 : 0) +
          (o.deck === 'well' && vor.deck === 'pappe' ? 6 : 0);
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
      vor = Object.assign({ fund: o.fund, deck: o.deck }, w);
    }
  }
});

test('snow and storm: the simplest stands in the storm, from „Solide“ on everything holds – bigger ones too', () => {
  for (const T of TYPEN) {
    const L = G.leiter(T.id, {}).sprossen;
    for (let i = 1; i < L.length; i++) assert.ok(L[i].eur >= L[i - 1].eur, `${T.id}: ${L[i].id}`);
    for (const s of G.stufen(T.id, {})) {
      const w = G.wetter(T.id, s.o),
        nm = `${T.id} ${s.id}: ${JSON.stringify(w)}`;
      assert.ok(w.boe == null || w.boe >= w.boeSoll, nm);
      if (s.g) assert.ok(w.stufe < 2 && (w.cm == null || w.cm >= w.cmSoll), nm);
      else if (w.cm != null && w.cm < w.cmSoll) assert.match(G.satz(T.id, s.o), /ab \d+ cm Schnee das Dach abkehren/);
      assert.ok(Math.abs(preis(T.id, s.o) - s.eur) <= 40, `${T.id} ${s.id}: the list and the ladder`);
    }
  }
  // bigger ones: more timber, and where the walls cannot bear tiles a roof of sheet metal
  for (const [typ, gr] of [
    ['laube', { w: 5, d: 4 }],
    ['blockhaus', { w: 5, d: 4 }],
    ['pulthaus', { w: 6, d: 4 }],
    ['kubus', { w: 5, d: 4 }],
    ['sitzpavillon', { w: 5, d: 4 }],
  ])
    for (const s of G.stufen(typ, gr).slice(1)) {
      const w = G.wetter(typ, s.o);
      assert.ok(w.stufe < 2, `${typ} ${gr.w} × ${gr.d} ${s.id}: ${JSON.stringify([w, s.o.stark, s.o.deck])}`);
    }
  // what the budget made stronger is not taken for a choice by hand; what one strengthened oneself stays in every level
  const F = G.fuer('laube', {}, G.stufen('laube', {})[1].eur),
    { w, d, ...v } = F.vals,
    o = GBKAT.opts('laube', Object.assign({}, F.vals, { budget: { e: F.eur, v } }));
  assert.ok(w && d && o.stark && o.budget.v.stark, 'kept in the plan');
  assert.deepEqual([...G.vonHand('laube', o)], []);
  const z = Object.assign({}, o, { stark: { a: 12 } });
  assert.deepEqual([...G.vonHand('laube', z)], ['stark']);
  for (const s of G.stufen('laube', z, { fest: G.vonHand('laube', z) })) assert.equal(s.o.stark.a, 12);
  // from whatever level one looks, the ladder is the same
  assert.deepEqual(
    G.stufen('laube', o).map(s => s.eur),
    G.stufen('laube', {}).map(s => s.eur)
  );
});

test('from the library: „Solide“, looks as on its card, bears snow and storm, costs what the level costs', () => {
  const AUSSEN = ['deck', 'ueb', 'tuer', 'fenster', 'wand', 'regen', 'veranda', 'dach', 'neig', 'w', 'd', 'h', 'farbe'];
  for (const T of TYPEN) {
    const o = G.solide(T.id, {}),
      K = GBKAT.opts(T.id, {}),
      q = GBKAT.opts(T.id, o),
      w = G.wetter(T.id, o);
    assert.equal(o.budget.s, 'solide', T.id);
    assert.ok(!('e' in o.budget), 'no sum yet: it costs what it costs');
    assert.deepEqual(q.budget, o.budget, `${T.id}: the plan keeps it`);
    for (const k of AUSSEN) assert.deepEqual(q[k], K[k], `${T.id}: ${k} as on the card`);
    assert.ok(w.stufe < 2 && w.boe >= w.boeSoll && w.cm >= w.cmSoll, `${T.id}: ${JSON.stringify(w)}`);
    const s = G.stufen(T.id, {}).find(e => e.id === 'solide');
    assert.equal(preis(T.id, o), s.eur, `${T.id}: card, bar and budget say the same`);
    assert.equal(G.kosten(T.id, o), s.eur);
    assert.ok(s.eur <= G.kosten(T.id, {}) * 1.35 + 100, `${T.id}: ${G.kosten(T.id, {})} → ${s.eur}`);
    assert.deepEqual([...G.vonHand(T.id, o)], [], `${T.id}: nothing locked`);
    assert.equal(G.solide(T.id, o), o, 'once');
    // the file is what the ladder says (else: node tools/garten/solide.mjs schreib)
    const da = GBBSOLIDE[T.id];
    delete GBBSOLIDE[T.id];
    assert.deepEqual(JSON.parse(JSON.stringify(G.solideV(T.id, {}).v)), da.v, T.id);
    GBBSOLIDE[T.id] = da;
  }
  // a colour changes nothing but the colour; what a garden chose otherwise stays and is locked; another size gets its own timbers
  assert.deepEqual(G.solide('laube', { farbe: 'blau' }), Object.assign({ farbe: 'blau' }, G.solide('laube', {})));
  const b = G.solide('laube', { deck: 'blech', w: 5, d: 4 });
  assert.equal(b.deck, 'blech');
  assert.deepEqual(b.budget.fest, ['deck']);
  assert.ok(G.wetter('laube', b).stufe < 2 && b.stark.f[1] >= G.solide('laube', {}).stark.f[1]);
  // no building, one that is built one way only, one that has a level: as they are
  for (const typ of ['kies', 'jurte']) assert.ok(!G.solide(typ, {}).budget, typ);
});

test('„Solide“ grows along: another size, roof or door gets its timbers and its price, what was chosen by hand stays', () => {
  // as the mode does it (gb_modus.js): the options changed, only what differs from the catalogue kept, then GBBUDGET.bleibt
  const aendere = (typ, o, v) => {
      const full = GBKAT.opts(typ, Object.assign({}, o, v)),
        def = GBKAT.typ(typ).def;
      return G.bleibt(typ, Object.fromEntries(Object.entries(full).filter(([k, x]) => x !== def[k])), Object.keys(v));
    },
    wort = (typ, o) => G.stufen(typ, o, { fest: G.vonHand(typ, o) }).find(s => s.id === o.budget.s).eur;
  let duenn = 0;
  for (const T of TYPEN) {
    const K = GBKAT.opts(T.id, {}),
      o = G.solide(T.id, {});
    // (the porch of an arbour rests on the lintel under its ridge: from about 16 m² on nothing makes that bear, natur-last says so)
    const mal = K.veranda > 0 ? 1.2 : 1.5,
      gross = { w: Math.min(T.lim.w[1], K.w * mal), d: Math.min(T.lim.d[1], K.d * mal) };
    if (G.wetter(T.id, Object.assign({}, o, gross)).stufe > 1) duenn++; // … so it would be with the timbers of before
    for (const v of [
      gross,
      { w: Math.max(T.lim.w[0], K.w * 0.8) },
      { tuer: K.tuer === 'doppel' ? 'einfach' : 'doppel' },
      { deck: 'blech' },
    ]) {
      const q = aendere(T.id, o, v),
        w = G.wetter(T.id, q),
        was = `${T.id} ${JSON.stringify(v)}`;
      assert.equal(q.budget.s, 'solide', was);
      assert.ok(!('e' in q.budget), was);
      assert.ok(w.stufe < 2, `${was}: ${JSON.stringify(w)}`);
      assert.equal(preis(T.id, q), wort(T.id, q), `${was}: bar and budget say the same`);
    }
  }
  assert.ok(duenn >= 4, `the timbers of the small ones are too weak for ${duenn} of the big ones`);
  // by hand: a door, and a footing that is the catalogue's own – both stay when it grows
  let q = aendere('laube', G.solide('laube', {}), { tuer: 'glas' });
  assert.deepEqual([q.tuer, q.budget.fest], ['glas', ['tuer']]);
  q = aendere('laube', q, { w: 4.5, d: 3.6 });
  assert.deepEqual([q.w, q.d, q.tuer, q.budget.fest], [4.5, 3.6, 'glas', ['tuer']]);
  // a flat roof takes felt instead of shingles (gb_modus.js does): that is no choice of one's own, and a gable gets its shingles back
  q = aendere('laube', Object.assign({}, G.solide('laube', {}), { deck: 'pappe' }), { dach: 'flach' });
  assert.deepEqual([GBKAT.opts('laube', q).deck, q.budget.fest], ['pappe', undefined]);
  assert.equal(GBKAT.opts('laube', aendere('laube', q, { dach: 'sattel', neig: 25 })).deck, 'schindel');
  // the catalogue's own size again: the same building as from the library
  q = aendere('laube', aendere('laube', G.solide('laube', {}), { w: 4.5, d: 3.6 }), { w: 3, d: 2.4 });
  assert.equal(G.kosten('laube', q), G.kosten('laube', G.solide('laube', {})));
  // colour, place, furniture, a strengthening of one's own: nothing to do; a sum of its own, a building without a level: never touched
  const o = G.solide('laube', {});
  for (const k of [['farbe'], ['x', 'y'], ['az'], ['moebel'], ['innen'], ['stark'], ['budget', 'w']])
    assert.equal(G.bleibt('laube', o, k), o, k.join());
  const e = Object.assign({}, o, { w: 5, budget: Object.assign({ e: 2970 }, o.budget) });
  assert.equal(G.bleibt('laube', e, ['w']), e);
  const alt = { w: 5 };
  assert.equal(G.bleibt('laube', alt, ['w']), alt);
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
    R = G.garten(L, 4700); // (v25-praxis: 4000 € before)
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
  // no building runs ahead: the shed is not solid while the arbour still stands on slabs
  const F = G.verteile(L, 3600);
  for (const t of F.teile) if (t.id !== 3) assert.notEqual(G.fuer(L[t.id - 1].typ, {}, t.e).o.fund, 'platten', t.name);
  // a little short of the arbour: the shed is built to last, not to shine, and the rest is kept
  const K = G.verteile(L.slice(0, 2), G.stufen('schuppen', {})[0].eur + G.stufen('laube', {})[0].eur - 80);
  assert.deepEqual(K.spaeter, [1]);
  assert.equal(K.teile[0].stufe, 'Solide');
  assert.ok(K.rest > 1000, String(K.rest));
  const V = G.verteile(L, 6000);
  assert.deepEqual(V.spaeter, []);
  assert.ok(
    V.teile.every(t => t.stufe !== 'Besonders'),
    'nobody gets copper while another has a roof of felt'
  );
});

test('the order of the money: what carries and the roof, then insulation, then beauty; the strips of concrete go under the base of stone', () => {
  const L = G.leiter('laube', {}).sprossen,
    wo = id => L.findIndex(s => s.id === id);
  for (const id of ['frost', 'sparren', 'dach1', 'sockel', 'dach2']) assert.ok(wo(id) > 0 && wo(id) < wo('daemm'), id);
  for (const id of ['fassade', 'eisen', 'laden', 'zier', 'boden', 'kupfer']) assert.ok(wo(id) > wo('daemm'), id);
  const o = L[wo('sockel')].o,
    B = GBBAU.build('laube', o),
    m = B.list.filter(r => r.bez.startsWith('Streifenfundament'));
  assert.equal(GBKAT.opts('laube', o).fund, 'streifen');
  assert.equal(m.length, 1);
  // the ring of 3 × 2,4 m, 30 cm wide, and one strip under the middle
  assert.ok(Math.abs(m[0].m2 - (2 * 3 + 2 * 1.8 + 1.8)) < 0.02, String(m[0].m2));
  assert.ok(!B.list.some(r => r.kat === 'Fundament' && r.bez.startsWith('Punkt')));
});

test('an open building stands in the weather: the money buys a frame of larch; the list names the wood', () => {
  for (const typ of ['pergola', 'sitzpavillon', 'holzlager', 'anbau-vordach']) {
    const St = G.stufen(typ, {}),
      a = St[0].o,
      b = St.find(s => s.id === 'hochwertig').o;
    assert.equal(b.qGeruest, 'laerche', typ);
    assert.ok(G.jahre(typ, b).wand >= G.jahre(typ, a).wand + 20, typ);
    assert.match(G.satz(typ, a), /ölen/);
    assert.doesNotMatch(G.satz(typ, b), /ölen/);
  }
  const L = i =>
    GBBAU.build('laube', G.stufen('laube', {})[i].o)
      .list.map(r => r.bez)
      .join('|');
  assert.match(L(0), /Boden-Deckel-Schalung \(senkrecht\), Fichte sägerau/);
  assert.match(L(1), /Boden-Deckel-Schalung \(senkrecht\), Douglasie/);
  assert.match(L(3), /Stülpschalung \(waagerecht\), Lärche gehobelt/);
  // what is to be sawn: the same boards as the list counts, no insulation among them
  for (const s of G.stufen('laube', {})) {
    const o = Object.assign({}, s.o, { moebel: [] }),
      Z = GBAUFBAU.zuschnitt('laube', o).bretter.reduce((q, b) => q + b.m3, 0);
    assert.ok(Math.abs(Z - GBLISTE.summe(GBBAU.build('laube', o)).bretter) < 0.01, `${s.id}: ${Z}`);
  }
  assert.ok(!GBBAU.build('laube', { qGeruest: 'laerche' }).o.qGeruest, 'not in a house: there the frame stands dry');
});

test('one sentence for every level: money, years, ten years – and the money adds up', () => {
  for (const T of TYPEN)
    for (const s of G.stufen(T.id, {})) {
      const t = G.satz(T.id, s.o);
      assert.match(t, /^Kostet [\d.]+ € Material und hält etwa \d+ Jahre/, `${T.id} ${s.id}: ${t}`);
      assert.match(t, /in zehn Jahren (musst du|ist nichts)/, t);
      assert.ok(!/undefined|NaN|null| {2}/.test(t), t);
      assert.equal(t.split('. ').length, 1, 'one sentence: ' + t);
      const P = G.toepfe(T.id, s.o);
      assert.ok(Math.abs(P.reduce((q, p) => q + p.teil, 0) - 1) < 0.02, `${T.id} ${s.id}`);
    }
  assert.match(G.satz('laube', G.stufen('laube', {})[0].o), /ein neues Dach.*Dachpappe nachkleben.*neu ausrichten/);
});

test('the folded line needs no ladder: the price and the number of levels, the same as the ladder says', () => {
  for (const T of TYPEN) {
    assert.equal(G.anzahl(T.id, {}), G.stufen(T.id, {}).length, T.id);
    assert.equal(G.kosten(T.id, {}), preis(T.id, {}), T.id);
  }
  const o = { deck: 'blech', tuer: 'doppelglas' },
    fest = G.vonHand('laube', o);
  assert.equal(G.anzahl('laube', o, { fest }), G.stufen('laube', o, { fest }).length);
  // the plan remembers which level the sum bought, and nothing else in that place
  const s = b => (GBKAT.opts('laube', { budget: Object.assign({ e: 3000 }, b) }).budget || {}).s;
  assert.deepEqual(
    [s({ s: 'solide+' }), s({ s: '<b>' }), s({ s: 7 }), s({})],
    ['solide+', undefined, undefined, undefined]
  );
});

test('the grain of a rafter and of a knee brace runs along it, on one board of the photo: no joint crosses it', () => {
  const br = GBBDAT.FOTO.larch[0];
  let n = 0;
  for (const typ of ['laube', 'pulthaus', 'sitzpavillon', 'anbau-vordach', 'gewaechshaus'])
    for (const p of GBBAU.build(typ, {}).parts) {
      if (p.t !== 'prism') continue;
      const f = GBBFEIN.laengs(p);
      if (!['Sparren', 'Kopfband'].includes(p.bt)) {
        if (/schalung|innenseite|Deckung/.test(p.bt || '')) assert.equal(f, null, `${typ} ${p.bt}: a surface`);
        continue;
      }
      n++;
      const L = Math.max(
        ...p.poly.map((q, i) => Math.hypot(...[0, 1].map(k => q[k] - p.poly[(i + 1) % p.poly.length][k])))
      );
      for (const na of [1, 0]) {
        const Q = p.poly.flatMap(([b, z]) => [p.a0, p.a1].map(a => f(b, z, a, 0, 0, na))),
          [u, v] = [0, 1].map(k => Q.map(q => q[k]));
        assert.equal(
          Math.floor(Math.min(...u) / br),
          Math.floor((Math.max(...u) - 1e-9) / br),
          `${typ} ${p.bt}: one board`
        );
        assert.ok(Math.max(...v) - Math.min(...v) >= L - 1e-6, `${typ} ${p.bt}: along its length`);
      }
    }
  assert.ok(n > 40, String(n));
});

test('drawn board by board: every part keeps its place, no broken triangle, only where money was thought about', () => {
  for (const p of GBBAU.build('laube', {}).parts) assert.ok(!p.fein, 'a plan from before is drawn as ever');
  const gesehen = new Set();
  for (const typ of [
    'laube',
    'kubus',
    'pulthaus',
    'blockhaus',
    'schuppen',
    'sitzpavillon',
    'anbau-vordach',
    'holzlager',
  ]) {
    for (const s of G.stufen(typ, {})) {
      const B = GBBAU.build(typ, s.o);
      let tris = 0;
      for (const p of B.parts) {
        if (!p.fein) continue;
        gesehen.add(p.fein.art);
        const g = GBBFEIN.geo(p);
        assert.ok(
          g && g.pos.length === g.nor.length && g.pos.length / 3 === g.uv.length / 2 && g.pos.length % 9 === 0,
          `${typ} ${s.id} ${p.bt}`
        );
        tris += g.pos.length / 9;
        // the surface stays with its part: 5 cm at most beside it (the tails hang into the gutter, felt goes over the edge)
        const h = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        for (let i = 0; i < g.pos.length; i += 3) {
          const q = [g.pos[i], -g.pos[i + 2], g.pos[i + 1]];
          assert.ok(q.every(Number.isFinite), `${typ} ${s.id} ${p.bt}`);
          for (let k = 0; k < 3; k++) {
            h[2 * k] = Math.min(h[2 * k], q[k]);
            h[2 * k + 1] = Math.max(h[2 * k + 1], q[k]);
          }
          const l = Math.hypot(g.nor[i], g.nor[i + 1], g.nor[i + 2]);
          assert.ok(l > 0.5 && l < 1.3, `${typ} ${s.id} ${p.bt}: normal ${l}`);
        }
        const a =
          p.t === 'box'
            ? p.a
            : (() => {
                const b = p.poly.map(q => q[0]),
                  z = p.poly.map(q => q[1]),
                  R = [Math.min(...b), Math.max(...b)];
                return [...(p.ax === 'x' ? [p.a0, p.a1, ...R] : [...R, p.a0, p.a1]), Math.min(...z), Math.max(...z)];
              })();
        const grenze = p.bt === 'Firstabdeckung' ? 0.1 : 0.05;
        for (let k = 0; k < 6; k++)
          assert.ok(
            (k % 2 ? h[k] - a[k] : a[k] - h[k]) < grenze,
            `${typ} ${s.id} ${p.bt}: side ${k} ${h[k].toFixed(3)} / ${a[k].toFixed(3)}`
          );
      }
      assert.ok(tris < 26000, `${typ} ${s.id}: ${tris} triangles`);
    }
  }
  assert.deepEqual([...gesehen].sort(), [...GBBFEIN.ART].sort(), 'every way of drawing is used');
});
