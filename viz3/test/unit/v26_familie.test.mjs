// v26-menue: one card per kind of thing (gg/gg_familie.js, gg/gg_ordnung.js – pure). „Schön glätten, zusammenführen, Ordnung reinbringen“ (23.12.2026): no name
// twice on the shelves, two hundred cards instead of five hundred, every id of before leads somewhere, every family has a picture and a variant to begin with,
// and the search still finds each single one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GGORD } from '../../src/gg/gg_ordnung.js';
import { GGFAM } from '../../src/gg/gg_familie.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gg/gg_szenen_dinge.js';
import '../../src/gg/gg_alltag_dinge.js';

const VON = {
  bauten: ['Häuser', 'Anbauten', 'Sauna', 'Glashäuser', 'Offene Bauten'],
  gelaende: ['Gelände'],
  flaechen: ['Flächen und Beete'],
  hecken: ['Hecken und Zäune'],
  bach: ['Am Bach'],
  spass: ['Verrücktes'],
  stamm: ['Aus dem eigenen Stamm'],
  versorgung: ['Strom', 'Wasser', 'Wärme', 'Leitungen'],
};
const REGAL = T => (Object.entries(VON).find(([, G]) => G.includes(T.gruppe)) || ['ausstattung'])[0];
// the cards as the shelves hand them in (gg/gg_bibliothek.js, gg_zeichnen.js, gg_einrichten.js, gg_dinge_kette.js)
const KARTEN = (() => {
  const L = [];
  // (the strings of lights are handed in by a file of their own, not in the list of the catalogue)
  const TY = [...new Set([...GBKAT.TYPEN, GBKAT.typ('lichterkette-frei')])];
  for (const T of TY)
    for (const k of T.karten && T.karten.length ? T.karten : [null])
      L.push({ regal: REGAL(T), id: k ? T.id + ':' + k.id : T.id, art: 'bau', name: (k || T).name, text: (k || T).text || '', gruppe: '', typ: T }); // prettier-ignore
  for (const d of GGDATEN.DINGE)
    L.push({ regal: 'einrichtung', id: d.id, art: 'moebel', name: d.name, text: d.text, such: d.such, gruppe: '', ding: d }); // prettier-ignore
  for (const e of L) e.platz = GGORD.platz(e);
  return L;
})();
const nach = new Map(KARTEN.map(e => [GGFAM.key(e), e]));
const sicht = (f, ort) =>
  GGORD.ordne(
    KARTEN.filter(
      e =>
        e.platz.fach === f.id &&
        (ort === 'drinnen'
          ? !!e.ding && e.ding.passt.some(p => p !== 'draussen')
          : !ort || !e.ding || e.ding.passt.includes('draussen'))
    ),
    ort
  );

test('two hundred cards instead of five hundred, and no name twice', () => {
  const alle = GGORD.FACH.flatMap(f => sicht(f, '')).flatMap(g => g.karten),
    N = alle.map(e => e.name);
  assert.ok(KARTEN.length > 400, String(KARTEN.length));
  assert.ok(alle.length <= 220, String(alle.length));
  assert.deepEqual(
    N.filter((n, i) => N.indexOf(n) !== i),
    []
  );
});

test('eight shelves at most, eight groups on each, seldom more than twelve cards in a group and never one or two', () => {
  assert.ok(GGORD.FACH.length <= 8);
  let gross = 0;
  for (const f of GGORD.FACH)
    for (const ort of f.id === 'dinge' ? ['draussen', 'drinnen'] : ['']) {
      const G = sicht(f, ort);
      assert.ok(G.length <= 8, `${f.id} ${ort} ${G.length}`);
      for (const g of G) {
        assert.ok(g.karten.length >= 3 || g.name === 'Sauna und Baden', `${f.id} ${ort} ${g.name} ${g.karten.length}`);
        if (g.karten.length > 12) gross++;
      }
    }
  assert.ok(gross <= 5, String(gross));
});

test('every family: a name, a place on the shelves, a variant to begin with that has a card; a card belongs to one family', () => {
  const M = new Map(),
    ORT = new Set(Object.entries(GGORD.GRUPPE).flatMap(([f, G]) => Object.keys(G).map(g => f + '/' + g)));
  for (const f of GGFAM.FAMILIEN) {
    // (v27: a card over the whole width has room for more; one whose kinds are handed in names none here)
    assert.ok(f.name && f.name.length <= (f.breit ? 28 : 22) && f.satz, f.id);
    assert.ok(ORT.has(f.platz), f.id + ' ' + f.platz);
    if (f.alle) {
      assert.deepEqual([f.karten, f.haupt], [[], ''], f.id);
      continue;
    }
    assert.ok(f.karten.length > 1 && f.haupt === f.karten[0], f.id);
    for (const k of f.karten) {
      assert.ok(!M.has(k), `${k} in ${f.id} and ${M.get(k)}`);
      M.set(k, f.id);
      if (!k.startsWith('p/')) assert.ok(nach.has(k), `${f.id}: ${k} has no card`);
      assert.ok(!GGFAM.ALT[k], `${f.id}: ${k} is a straight piece of before`);
    }
  }
  assert.equal(new Set(GGFAM.FAMILIEN.map(f => f.id)).size, GGFAM.FAMILIEN.length);
});

test('a short name under every picture: its own in the family, at most fifteen letters, no word too long for a third of the strip', () => {
  const M = new Set(GGFAM.FAMILIEN.flatMap(f => f.karten));
  for (const [k, n] of GGFAM.KURZ) {
    assert.ok(M.has(k), k + ' is in no family');
    assert.ok(n && n.length <= 15 && n.split(' ').every(w => w.length <= 14), `${k}: ${n}`);
  }
  for (const f of GGFAM.FAMILIEN.filter(f => !f.alle && !f.karten[0].startsWith('p/'))) {
    const N = f.karten.map(k => GGFAM.kurz(k, nach.get(k).name));
    assert.deepEqual(
      N.filter((n, i) => N.indexOf(n) !== i),
      [],
      f.id
    );
    for (const n of N) assert.ok(n.length <= 15 && n.split(' ').every(w => w.length <= 14), `${f.id}: ${n}`);
  }
});

test('every kind of the catalogue has its card, or – the straight ones of the first time – one that took its place; a plan that holds one still loads', () => {
  const da = new Set(
    GGORD.FACH.flatMap(f => sicht(f, ''))
      .flatMap(g => g.karten)
      .flatMap(e => (e.arten || [e]).map(a => String(a.id).split(':')[0]))
  );
  for (const T of GBKAT.TYPEN) {
    const z = GGFAM.ALT[T.id];
    if (!z) {
      assert.ok(da.has(T.id), T.id + ' has no card');
      continue;
    }
    assert.ok(!da.has(T.id), T.id + ' is still on a shelf');
    assert.ok(nach.has(z) && GGFAM.von(nach.get(z)), `${T.id} → ${z}`);
  }
  for (const id of Object.keys(GGFAM.ALT)) assert.ok(GBKAT.typ(id), id);
  // the drafts of the versions of before
  const alt = JSON.parse(readFileSync(new URL('./fixtures/entwuerfe_alt.json', import.meta.url), 'utf8'));
  for (const [v, d] of Object.entries(alt))
    for (const it of d.plan.items) assert.ok(it.typ === 'ding' || GBKAT.typ(it.typ), `${v}: ${it.typ}`);
});

test('the card of a family is the variant taken last, else its first; one variant alone stays the card it is', () => {
  const f = GGFAM.familie('zaun'),
    E = f.karten.map(k => nach.get(k));
  const K = GGFAM.karten(E);
  assert.equal(K.length, 1);
  assert.equal(K[0].name, f.name);
  assert.equal(K[0].arten.length, E.length);
  const letzte = GGFAM.key(E[1]);
  assert.equal(GGFAM.key(GGFAM.karten(E, { wahl: () => letzte })[0].gewaehlt), letzte);
  assert.equal(GGFAM.karten([E[1]])[0], E[1]);
});

test('the search finds every variant under its own name', () => {
  const L = KARTEN.filter(e => !GGFAM.alt(e)),
    fehlt = [];
  for (const e of L) {
    const T = GGORD.finde(e.name, L).treffer.map(i => L[i]);
    if (!T.slice(0, 12).some(q => q.name === e.name)) fehlt.push(e.name + ' [' + e.id + ']');
  }
  assert.deepEqual(fehlt, []);
});

test('the groups of before lead to the ones of today', () => {
  for (const [alt, neu] of [
    ['wege/Zäune und Tore', 'Zaun, Hecke, Mauer'],
    ['wege/Wege', 'Wege und Plätze'],
    ['dinge/Sitzen', 'Sitzen und Tische'],
    ['dinge/Licht', 'Licht'],
  ]) {
    const [f, n] = alt.split('/');
    assert.equal(GGORD.gruppe(f, n), neu);
    assert.ok(Object.values(GGORD.GRUPPE[f]).includes(neu), neu);
  }
});
