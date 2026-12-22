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
  for (const T of TYPEN) for (const k of [...GBBDAT.KEYS, 'budget']) assert.ok(!(k in GBKAT.opts(T.id, {})), T.id + ' ' + k);
  assert.equal(preis('laube', {}), 2670);
  assert.equal(GBPROJ.arbeit(GBBAU.build('laube', {})), 86);
  // nonsense does not get into a plan
  const o = GBKAT.opts('laube', { qHolz: 'gold', qSockel: 7, budget: { e: 'viel' }, qZier: 'schnitt', dach: 'pult' });
  assert.ok(!('qHolz' in o) && !('qSockel' in o) && !('budget' in o) && !('qZier' in o));
  const b = GBKAT.opts('laube', { budget: { e: 1234.6, fest: ['tuer', 'tuer', '<b>', 5], v: { deck: 'pappe', x: {} }, gr: [3, 'a'] } }).budget;
  assert.deepEqual(b, { e: 1235, v: { deck: 'pappe' }, fest: ['tuer'] });
});

test('the ladder of every building: it never gets cheaper on the way up, every rung says what and why, its price is the list\'s', () => {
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
    assert.ok(Math.abs(preis(T.id, oben.o) - oben.eur) <= 40, `${T.id}: ${preis(T.id, oben.o)} in the list, ${oben.eur} on the ladder`);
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
      if (o.dach !== 'pergola') assert.ok(o.neig >= dk.min && o.neig <= dk.max, `${T.id} ${s.id}: ${o.deck} at ${o.neig}°`);
      if (w.schnee) assert.ok(w.schnee.fach >= 1, `${T.id} ${s.id}: snow ${w.schnee.fach.toFixed(2)} (${w.schnee.wo})`);
      assert.ok(w.sturm.kmh >= 80 && w.sturm.kmh < 400, `${T.id} ${s.id}: storm ${w.sturm.kmh} km/h`);
      if (vor) {
        assert.ok(w.jahre.dach >= vor.jahre.dach && w.jahre.wand >= vor.jahre.wand && w.jahre.fund >= vor.jahre.fund, `${T.id} ${s.id}: years`);
        assert.ok(w.eur >= vor.eur && w.std >= vor.std - 1, `${T.id} ${s.id}: money and hours`);
      }
      vor = w;
    }
  }
});

test('what was chosen by hand stays: a door, a roof – and is given back when its lock opens', () => {
  assert.deepEqual([...G.vonHand('laube', {})], []);
  assert.deepEqual([...G.vonHand('laube', { farbe: 'blau', tuer: 'doppel' })], ['tuer'], 'a colour is never touched, so it needs no lock');
  const fest = G.vonHand('laube', { tuer: 'doppel' });
  for (const s of G.stufen('laube', { tuer: 'doppel' }, { fest })) assert.equal(s.o.tuer, 'doppel', s.id);
  // set by the budget, then changed by hand
  const F = G.fuer('laube', {}, 5000),
    o = Object.assign({}, F.vals, { budget: { e: 5000, v: F.vals } });
  delete o.budget.v.w;
  delete o.budget.v.d;
  assert.deepEqual([...G.vonHand('laube', o)], []);
  assert.deepEqual([...G.vonHand('laube', Object.assign({}, o, { deck: 'gruen' === o.deck ? 'pappe' : 'blech' }))], ['deck']);
  for (const k of G.KEYS) assert.ok(G.NAME[k] && G.wertText('laube', o, k), k);
});

test('what is built keeps the laws of the building plan: every part set once, nothing in the air, words of its own', () => {
  for (const typ of ['laube', 'pulthaus', 'blockhaus', 'laube-veranda', 'schuppen', 'sauna-veranda', 'gewaechshaus', 'sitzpavillon']) {
    for (const s of G.stufen(typ, {}).slice(1)) {
      const B = GBBAU.build(typ, s.o),
        P = GBWERK.pruefe(B, GBWERK.planVon(B));
      assert.deepEqual(P.slice(0, 5), [], `${typ} ${s.id}`);
    }
  }
});

test('the whole garden: the shed before the sauna, as far as the money goes, a simple one where it nearly reaches', () => {
  const L = [
      { id: 1, typ: 'sauna', o: {} },
      { id: 2, typ: 'schuppen', o: {} },
      { id: 3, typ: 'laube', o: {} },
    ],
    R = G.garten(L, 4000);
  assert.deepEqual(
    R.zeilen.map(z => z.typ),
    ['schuppen', 'laube', 'sauna']
  );
  assert.equal(R.summe, L.reduce((s, q) => s + preis(q.typ, {}), 0));
  assert.equal(R.zeilen[0].geht, 'ja');
  assert.equal(R.zeilen[1].geht, 'teil', 'the arbour in a simpler way');
  assert.equal(R.zeilen[2].geht, 'nein');
  assert.ok(R.rest >= 0);
  assert.ok(Math.abs(R.zeilen.reduce((s, z) => s + z.anteil, 0) - 1) < 1e-9);
});
