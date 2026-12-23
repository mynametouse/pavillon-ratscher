// natur-strom: what power may cost (vs/vs_strom_budget.js) – a ladder without gaps, more money never gives less, how far it reaches is counted with the year
// of the core, the cases of „Was wäre, wenn …“ say what holds or what one does then.
//   node --test viz3/test/unit/natur_strom_budget.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { VSKERN } from '../../src/vs/vs_kern.js';
import { VSSBUDGET as B } from '../../src/vs/vs_strom_budget.js';
import { VSWBUDGET } from '../../src/vs/vs_wasser_budget.js';

const haus = (key, name, x0, y0, x1, y1) => ({ key, name, h: 3, foot: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }); // prettier-ignore
const SITE = {
  buildings: [
    haus('bungalow', 'Bungalow', 6, 5, 13, 12),
    haus('holzhaus', 'Holzhaus', 2, -10, 6, -6),
    haus('washhouse', 'Waschhaus', 7, -3, 10, 0),
    haus('werkstatt', 'Werkstatt', -19, -29, -7, -24),
  ],
};
const garten = (items = [], heute) => VSKERN.netz(items, SITE, heute ? { heute } : {});
const WE = { wie: 'wochenende', leute: 2 },
  JAHR = { wie: 'jahr', leute: 2 };

test('vier Stufen mit denselben Namen wie beim Wasser, jede kostet mehr und bringt mehr', () => {
  const N = garten(),
    S = B.stufen(WE, N);
  assert.deepEqual(
    B.STUFEN.map(s => s.name),
    VSWBUDGET.STUFEN.map(s => s.name)
  );
  for (let i = 1; i < 4; i++) {
    assert.ok(S[i].eur > S[i - 1].eur && S[i].i > S[i - 1].i, `${S[i].eur}`);
    assert.ok(S[i].wp >= S[i - 1].wp && S[i].kwh >= S[i - 1].kwh && S[i].ac >= S[i - 1].ac);
  }
  assert.ok(S[0].eur < 600, `der Anfang ist billig: ${S[0].eur}`);
  assert.ok(S[3].eur > 4000 && S[3].eur < 12000, `${S[3].eur}`);
  for (const s of S) assert.ok(s.von < s.bis && s.firma > s.neu && s.zehn >= s.eur * 0.95 && s.std > 5);
});

test('mehr Geld gibt nie weniger, und nie mehr, als es kostet', () => {
  const N = garten();
  let i = -1;
  for (let e = 0; e <= 9000; e += 250) {
    const F = B.fuer(e, WE, N);
    assert.ok(F.i >= i && F.eur <= e + 5, `${e}: ${F.i} ${F.eur}`);
    if (F.naechste) assert.ok(F.naechste.eur > e && F.naechste.plus > 0 && F.naechste.nutzen.length > 20);
    i = F.i;
  }
  assert.equal(B.fuer(20000, WE, N).naechste, null);
});

test('wie weit es reicht: im Juli immer, im dunkelsten Monat mit jeder Stufe weiter', () => {
  const N = garten();
  for (const nu of [WE, JAHR]) {
    const L = B.stufen(nu, N).map(s => B.bilanz(s, nu, N));
    for (const b of L) assert.ok(b.juli > 0.97 && b.monat.length === 12, `${b.juli}`);
    for (let i = 1; i < 4; i++)
      assert.ok(L[i].dez >= L[i - 1].dez - 0.03, `${nu.wie}: ${L.map(b => b.dez.toFixed(2))}`);
    assert.ok(L[3].dez > 0.95 && L[0].dez < 0.9, `${nu.wie}: ${L.map(b => b.dez.toFixed(2))}`);
  }
});

test('ein Akku für alle Häuser: mit den Kabeln hängen sie an der Zentrale, ohne nicht', () => {
  const N = garten(),
    L = B.leiter(WE, N),
    mit = B.stufen(WE, N)[2],
    ohne = B.stand(L.findIndex(s => s.id === 'dach'), WE, N), // prettier-ignore
    insel = S => {
      const M = B.probe(S, N),
        z = [...M.knoten.values()].find(k => k.typ === 'vs-zentrale');
      return new Set(
        M.inseln(['pv', 'dc12', 'dc48', 'ac230'])
          .find(i => i.knoten.includes(z))
          .knoten.map(k => k.id)
      );
    };
  const a = insel(mit),
    b = insel(ohne);
  for (const id of ['b:bungalow', 'b:holzhaus', 'b:washhouse', 'b:werkstatt']) assert.ok(a.has(id), id);
  assert.ok(b.has('b:bungalow') && !b.has('b:holzhaus') && !b.has('b:werkstatt'));
});

test('was schon steht, ist bezahlt: genau einmal, das kleinste, das reicht', () => {
  const S = B.stufen(WE, garten())[2],
    items = S.dinge.map((d, i) => ({ id: i + 1, typ: d.typ, x: 0, y: i * 3, az: 0, o: d.o })),
    N = garten(items),
    T = B.stand(S.i, WE, N);
  assert.ok(T.dinge.every(d => d.da), T.dinge.filter(d => !d.da).map(d => d.typ).join()); // prettier-ignore
  assert.equal(new Set(T.dinge.map(d => d.da)).size, T.dinge.length);
  assert.ok(T.neu < S.neu / 3, `${T.neu} ${S.neu}`); // (only the cables to the houses are left)
  assert.equal(T.eur, S.eur);
});

test('wer heute keine Powerstation hat, bekommt zuerst eine', () => {
  const N = garten([], { module: 0, akku: 0 }),
    L = B.leiter(WE, N);
  assert.equal(L[0].id, 'erste');
  assert.notEqual(B.leiter(WE, garten())[0].id, 'erste');
  assert.equal(B.bilanz(B.stand(-1, WE, N), WE, N).juli, 0);
});

test('„Was wäre, wenn …“: sechs Fälle, ein Satz dazu, größer ist nie schlechter', () => {
  const N = garten();
  let vor = null;
  for (const s of B.stufen(WE, N)) {
    const W = B.wenn(s, WE, N);
    assert.equal(W.length, 6);
    for (const [i, w] of W.entries()) {
      assert.ok(w.text.length > 25 && w.text.length < 175, `${w.text.length}: ${w.text}`);
      assert.doesNotMatch(w.text, /NaN|undefined|Infinity/);
      assert.ok([0, 1, 2].includes(w.lv) && w.teil >= 0 && w.teil <= 1);
      if (w.lv === 0) assert.ok(w.teil > 0.9, `${w.name} ${w.teil}`);
      if (vor && w.id !== 'saege')
        assert.ok(w.teil >= vor[i].teil - 0.06, `${s.name} ${w.name}: ${w.teil} nach ${vor[i].teil}`);
    }
    vor = W;
  }
  const saege = B.stufen(WE, N).map(s => B.wenn(s, WE, N).find(w => w.id === 'saege'));
  assert.equal(saege[0].lv, 2, 'eine Powerstation startet keine Tischsäge');
  assert.ok(saege[2].lv < 2, 'die Zentrale schon');
});

test('der Plan zum Einbauen: jedes Modul hat ein Kabel, der Platz entscheidet über Dach oder Boden', () => {
  const N = garten(),
    S = B.stufen(WE, N)[2],
    P = B.plan(S, N),
    M = P.dinge.filter(d => d.art === 'modul');
  assert.equal(M.length, 2);
  for (const d of M) {
    assert.ok(P.linien.some(l => l.netz === 'pv' && l.von === d));
    assert.ok(!('ort' in d.o) && !('hoch' in d.o));
  }
  assert.deepEqual(P.linien.filter(l => l.netz === 'ac230').map(l => l.nach).sort(), ['b:holzhaus', 'b:washhouse', 'b:werkstatt']); // prettier-ignore
  // with today's station only: the cable goes to the building it stands in
  const Q = B.plan(B.stufen(WE, N)[0], N);
  assert.equal(Q.linien[0].nach, 'b:holzhaus');
});

test('der ehrliche Vergleich: der Netzanschluss mit Preis, Stand und Quelle', () => {
  assert.ok(B.NETZ.bis30 > 2000 && B.NETZ.bis50 > B.NETZ.bis30);
  assert.match(B.NETZ.url, /^https:\/\//);
  assert.match(B.NETZ.stand, /2026/);
});
