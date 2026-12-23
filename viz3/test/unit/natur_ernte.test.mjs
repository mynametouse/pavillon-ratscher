// natur-ernte: harvest, basket, drying, jars and recipes without a browser (gplan/gp_ernte.js, gp_ernte_daten.js, gp_ernte_arten.js, gp_ernte_form.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GPERNTE as E } from '../../src/gplan/gp_ernte.js';
import { GPEFORM as F } from '../../src/gplan/gp_ernte_form.js';
import { GPKUECHE as K } from '../../src/gplan/gp_ernte_arten.js';
import { GPMODEL as M } from '../../src/gplan/gplan_model.js';
import { GPBLUETE } from '../../src/gplan/gp_bluete.js';
import { GBGRUEN } from '../../src/gbau/gb_gruen.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const J = n => JSON.parse(readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url)));
const db = M.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
const tag = (m, d, y = 2027) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
const st = (id, t, o = {}) => {
  const p = db.byId.get(id);
  return E.stand(Object.assign({ s: E.sorte(p), p, tag: t, alter: 12, seed: 'x' + id, m: null }, o));
};

test('every kind of harvest has a model, a hand, a sentence – and every plant with fruit for the kitchen a kind', () => {
  for (const [k, q] of Object.entries(E.SORTEN)) {
    assert.ok(F.NAMEN.includes(q.ding), k + ' ' + q.ding);
    assert.ok(q.n && q.e && q.g > 0 && q.alle > 0 && q.reif && q.tipp, k);
    assert.ok(['pfluecken', 'schneiden', 'ziehen', 'graben', 'sammeln', 'schuetteln'].includes(q.tat), k);
    assert.ok(!/[.!?]$/.test(q.reif) && /[.!?]$/.test(q.tipp), k + ': ' + q.tipp);
  }
  const ohne = db.list.filter(p => p.ernte && !E.sorte(p)).map(p => p.id);
  assert.ok(ohne.length <= 6, ohne.join());
  for (const s of Object.values(E.DATEN.VON)) assert.ok(E.SORTEN[s], s);
});

test('the harvest lies in the months of the plant data, on the days the bloom calendar draws', () => {
  for (const p of db.list) {
    if (!p.ernte || !E.sorte(p)) continue;
    assert.deepEqual(E.fenster(p), GPBLUETE.erntetage(p), p.id);
    const f = E.fenster(p),
      mitte = tag(1, 1) + (f[0] <= f[1] ? Math.round((f[0] + f[1]) / 2) : f[0] + 5) - 1;
    assert.ok(st(p.id, mitte).reif, p.id);
  }
});

test('too early, too young, just picked, over: one sentence each', () => {
  const frueh = st('tomate', tag(7, 5), { alter: 0 });
  assert.equal(frueh.warum, 'frueh');
  assert.match(frueh.satz, /noch nicht reif\. Hier ist es Ende Juli so weit/);
  assert.ok(frueh.gruen > 0.2 && frueh.gruen < 1);
  assert.match(
    st('apfel-topaz', tag(10, 12), { alter: 1 }).satz,
    /noch zu jung\. In 3 Jahren gibt es die erste Ernte\./
  );
  assert.match(st('tomate', tag(12, 5), { alter: 0 }).satz, /für dieses Jahr vorbei/);
  const t = tag(8, 15),
    a = st('tomate', t, { alter: 0 }),
    b = st('tomate', t + 1, { alter: 0, m: { t, j: 2027, sa: 2027, kg: a.kg } });
  assert.ok(a.reif);
  assert.equal(b.warum, 'gerade');
  assert.match(b.satz, /In 6 Tagen ist wieder etwas reif/);
  assert.ok(st('tomate', t + 7, { alter: 0, m: { t, j: 2027, sa: 2027, kg: a.kg } }).reif);
});

test('picked all season long a plant gives what the ten-year page says – never more', () => {
  for (const [id, alter] of [
    ['tomate', 0],
    ['zucchini', 0],
    ['buschbohne', 0],
    ['apfel-topaz', 14],
    ['himbeere-herbst', 5],
    ['johannisbeere-rot', 5],
    ['thymian', 3],
    ['lauch', 0],
    ['gruenkohl', 0],
  ]) {
    const p = db.byId.get(id),
      voll = E.kgJahr(p, alter, 'x' + id),
      Z = E.LEER();
    let sum = 0;
    for (let t = tag(1, 1); t < tag(1, 1) + 500; t++) {
      if (t > tag(4, 30, 2028)) break;
      const m = Z.geerntet.a || null,
        q = st(id, t, { alter, m });
      if (!q.reif) continue;
      if (q.saison !== 2027) continue;
      sum += q.kg;
      E.merke(Z, 'a', E.sorte(p), q.kg, t, q.saison);
    }
    assert.ok(sum <= voll * 1.001 && sum > voll * 0.8, `${id}: ${sum.toFixed(2)} of ${voll.toFixed(2)}`);
  }
});

test('leek and kale stand into the new year', () => {
  assert.ok(st('lauch', tag(1, 20), { alter: 0 }).reif);
  assert.ok(st('gruenkohl', tag(12, 10), { alter: 0 }).reif);
  // pulled in November it is not there in January either
  assert.equal(
    st('lauch', tag(1, 20, 2028), { alter: 0, m: { t: tag(11, 10), j: 2027, sa: 2027, kg: 5 } }).warum,
    'leer'
  );
});

test('a planned bed gives the kilos of the ten-year page, split over its plants', () => {
  const B = GBBAU.build('gemuese', {}),
    L = K.pflanzen(B),
    G = E.gruppen(L, db, 18.4);
  assert.ok(L.length > 60);
  assert.equal(
    new Set(G.flatMap(g => g.n)).size,
    G.reduce((a, g) => a + g.n.length, 0)
  );
  const kg = G.reduce((a, g) => a + E.kgJahr(g.p, 3, 'b') * g.k, 0);
  assert.ok(Math.abs(kg - 18.4) < 0.4, kg.toFixed(2));
  for (const g of G) for (const t of g.pts) assert.ok(Math.hypot(t.x - g.x, t.y - g.y) < 1.4, g.art);
});

// (v26-haerte: a herb bed is planted in drifts, not in rows – and cut from all the same)
test('the herb bed: eight herbs to cut, each plant numbered as it is drawn, what is no herb stays standing', () => {
  const B = GBBAU.build('beet-frei', { pflanzung: 'kraeuter' }),
    L = K.pflanzen(B),
    G = E.gruppen(L, db, 0),
    S = new Set(G.map(g => g.s));
  for (const s of ['thymian', 'rosmarin', 'salbei', 'schnittlauch', 'petersilie', 'minze', 'lavendel', 'ringelblume']) assert.ok(S.has(s), s + ' is not to be had');
  assert.equal(S.size, 8, [...S].join());
  assert.ok(G.length > 30 && G.every(g => g.k > 0 && g.n.every(n => L[n].art === g.art)), 'what is cut in one go is of one kind');
  // the first of them cut, another one taken: shorter, missing – the others as they were
  const teil = B.parts.find(p => p.t === 'gruen' && p.kueche),
    [a, b] = [G[0].n[0], G[1].n[0]],
    N = K.beet(Object.assign({}, B), 7, 175, { beetRest: (id, n) => (n === a ? 0.5 : n === b ? 0 : 1) }).parts.find(p => p.t === 'gruen' && p.kueche);
  assert.equal(N.liste.length, teil.liste.length - 1);
  assert.ok(Math.abs(N.liste.reduce((m, q) => m + q.h, 0) - (teil.liste.reduce((m, q) => m + q.h, 0) - teil.liste[a].h / 2 - teil.liste[b].h)) < 1e-6);
  // a bed of perennials is none of this
  assert.equal(K.pflanzen(GBBAU.build('beet-frei', { pflanzung: 'stauden' })).length, 0);
});
// (natur-zusammen: in a bed bent like a kidney the rows follow the edge instead, gbau/gb_pflanzung.js gemuese – to be harvested all the same)
const NIERE = { p: [[-4, -1.2], [-2.6, 0.7], [0, 1.4], [2.6, 0.7], [4, -1.2], [2.9, -2.2], [1.2, -0.8], [0, -0.5], [-1.2, -0.8], [-2.9, -2.2]], zu: true };
test('the kitchen garden: rows inside the outline, the tall ones behind (in a bent bed: along the edge), no two in one place', () => {
  for (const o of [
    { pflanzung: 'gemuese' },
    { pflanzung: 'gemuese', w: 9, d: 5 },
    { pflanzung: 'gemuese', w: 2.2, d: 1.4 },
    { pflanzung: 'gemuese', f: NIERE },
  ]) {
    const B = GBBAU.build('beet-frei', o),
      L = K.pflanzen(B),
      U = GBFORM.umriss(B.o.f);
    assert.equal(!!B.extra.gerade, !o.f, JSON.stringify(o));
    assert.ok(L.length >= (o.w === 2.2 ? 4 : 40), JSON.stringify(o) + L.length);
    const hoch = L.filter(q => q.art === 'tomate' || q.art === 'bohne'),
      kraut = L.filter(q => ['thymian', 'petersilie', 'erdbeere', 'schnittlauch'].includes(q.art)),
      m = A => A.reduce((a, q) => a + q.y, 0) / A.length;
    if (!o.f && hoch.length && kraut.length) assert.ok(m(hoch) > m(kraut) + 0.4);
    for (const q of L) assert.ok(GBFORM.abstand(U, q.x, q.y) > 0.1 && q.kind && GBGRUEN.ARTEN[q.kind], q.art);
    for (let i = 0; i < L.length; i++)
      for (let j = 0; j < i; j++)
        assert.ok(Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y) > (o.f ? 0.04 : 0.07), L[i].art + ' ' + L[j].art);
  }
  // harvested ones are missing, the rest keeps its number
  // (a bed of the card's own size has what the card says: tomatoes and beans at the stake, salad, carrots, strawberries, herbs)
  const B = GBBAU.build('beet-frei', { pflanzung: 'gemuese' }),
    L = K.pflanzen(B),
    da = new Set(L.map(q => q.art));
  for (const a of ['tomate', 'bohne', 'salat', 'moehre', 'erdbeere', 'schnittlauch']) assert.ok(da.has(a), a + ' of ' + [...da].join());
  const weg = L.find(q => q.art === 'moehre').n;
  K.beet(B, 1, 228, { beetRest: (id, n) => (n === weg ? 0 : 1) });
  assert.equal(
    B.parts.filter(p => p.t === 'gruen').reduce((a, p) => a + p.liste.length, 0),
    L.length - 1
  );
  assert.ok(B.parts.some(p => p.t === 'stab'));
});

test('with the finer models of the perennials (gb_staude.js): what was pulled is missing there, too, what was cut is shorter, no second stake', () => {
  const vorher = globalThis.window,
    B0 = GBBAU.build('gemuese', {}),
    L = K.pflanzen(B0),
    weg = L.find(q => q.art === 'zwiebel').n,
    kurz = L.find(q => q.art === 'salat').n,
    n0 = B0.parts.filter(p => p.t === 'pflanze').length,
    h0 = B0.parts.filter(p => p.t === 'pflanze')[kurz].h || 1;
  globalThis.window = Object.assign({}, vorher, { GBSTAUDE: { kennt: a => (/^(k_)?(tomate|bohne|stangenbohne|moehre|salat|kohl|zwiebel|lauch|kartoffel|kuerbis|erdbeere|tagetes)$/.test(a) ? a : null) } });
  try {
    K.beet(B0, 1, 228, { beetRest: (id, n) => (n === weg ? 0 : n === kurz ? 0.5 : 1) });
    const P = B0.parts.filter(p => p.t === 'pflanze');
    assert.equal(P.length, n0 - 1);
    assert.ok(P.some(p => p.art === 'salat' && Math.abs((p.h || 1) - h0 / 2) < 1e-9));
    const F = GBBAU.build('beet-frei', { pflanzung: 'gemuese' });
    K.beet(F, 2, 228, null);
    assert.ok(F.parts.filter(p => p.t === 'gruen').some(p => p.liste.some(q => q.art === 'k_tomate')));
    assert.ok(!F.parts.some(p => p.t === 'stab'), 'the model brings its own stake');
  } finally {
    globalThis.window = vorher;
    if (vorher === undefined) delete globalThis.window;
  }
});

test('every kitchen plant can be built, is as tall as it says, and is there in its season', () => {
  for (const art of new Set(Object.values(K.ART))) {
    const A = GBGRUEN.ARTEN[art];
    assert.ok(A, art);
    const z = A.zeit.auf ? Math.round((A.zeit.auf[1] + Math.min(A.zeit.ab[0], 360)) / 2) : 200,
      n = GBGRUEN.netz([{ art, x: 0, y: 0, z: 0, h: 1, k: 5 }], { tag: z });
    assert.ok(n.idx.length > 90, art + ' ' + n.idx.length);
    let h = 0;
    for (let i = 1; i < n.pos.length; i += 3) h = Math.max(h, n.pos[i]);
    assert.ok(h > A.h * 0.5 && h < A.h * 1.75, `${art}: ${h.toFixed(2)} of ${A.h}`);
  }
});

test('fruit hangs on leaves, stands in trusses at the stake, lies on the ground – never in the air', () => {
  assert.deepEqual(E.fruechte({ s: 'apfel', x: 0, y: 0, z: 0, h: 4, w: 3, n: 20, seed: 'a', blatt: null }), []);
  const blatt = new Float32Array([1, 2, 0, -1, 1.5, 0.5, 0.3, 2.4, -1]),
    A = E.fruechte({ s: 'apfel', x: 0, y: 0, z: 0, h: 4, w: 3, n: 20, seed: 'a', blatt });
  assert.ok(A.length > 5);
  for (const f of A) {
    let d = 9;
    for (let i = 0; i < 9; i += 3)
      d = Math.min(d, Math.hypot(f.x - blatt[i], f.y + blatt[i + 2], f.z + 0.066 - blatt[i + 1]));
    assert.ok(d < 0.06, d);
  }
  const T = E.fruechte({ s: 'tomate', x: 2, y: 3, z: 0.1, h: 1.35, w: 0.55, n: 9, seed: 't' });
  assert.ok(
    T.length >= 2 &&
      T.every(f => f.ding === 'tomatenrispe' && f.z > 0.2 && f.z < 1.4 && Math.hypot(f.x - 2, f.y - 3) < 0.05)
  );
  const B = E.fruechte({ s: 'kuerbis', x: 0, y: 0, z: 0.5, h: 0.4, w: 1.7, n: 3, seed: 'k' });
  assert.ok(B.every(f => Math.abs(f.z - 0.5) < 0.01));
});

test('what lies in the basket lies in it: inside the rim, on the bottom or on something', () => {
  const k = [];
  for (const [s, kg] of [
    ['kartoffel', 1.4],
    ['moehre', 0.8],
    ['tomate', 1.2],
    ['thymian', 0.05],
    ['zucchini', 0.5],
    ['salat', 0.6],
  ])
    E.korb.dazu(k, s, kg, 20000);
  assert.equal(k.length, 6);
  E.korb.dazu(k, 'tomate', 0.3, 20001);
  assert.equal(E.korb.hat(k, 'tomate'), 1.5);
  const L = E.korb.stuecke(k);
  assert.ok(L.length >= 12 && L.length <= 46 && new Set(L.map(q => q.s)).size === 6);
  const P = F.packe(L, { a: F.KORB.a * 0.9, b: F.KORB.b * 0.88, h: F.KORB.h, boden: F.KORB.boden, k: 3 });
  for (const e of P) {
    assert.ok(Math.hypot(e.x / F.KORB.a, e.z / F.KORB.b) <= 1.01, e.ding);
    assert.ok(e.y >= F.KORB.boden - 0.03 && e.y < 0.36, e.ding + ' ' + e.y.toFixed(3));
    // something below it: the bottom or another piece within reach
    if (e.y > F.KORB.boden + 0.05)
      assert.ok(
        P.some(q => q !== e && q.y < e.y && Math.hypot(q.x - e.x, q.z - e.z) < 0.26),
        e.ding
      );
  }
  assert.equal(E.korb.weg(k, 'kartoffel', 5), 1.4);
  assert.equal(E.korb.hat(k, 'kartoffel'), 0);
});

test('drying: about a week in the shade, then it rustles; the green goes', () => {
  assert.equal(E.trocken('minze', 0), 0);
  assert.ok(E.trocken('minze', 8) >= 1 && E.trocken('rosmarin', 8) < 1);
  assert.match(E.trockenSatz('thymian', 0), /luftig und im Schatten/);
  assert.match(E.trockenSatz('thymian', 9), /fertig getrocknet/);
  assert.match(E.trockenSatz('thymian', 8), /Noch einen Tag/);
  let v = 0;
  for (let d = 0; d <= 90; d += 3) {
    const w = E.welk('thymian', d);
    assert.ok(w >= v && w <= 1);
    v = w;
  }
  assert.ok(v > 0.95);
});

test('recipes: what the basket allows, what is missing in words, jars by the kilo', () => {
  const k = [];
  assert.deepEqual(
    E.rezepte(k)
      .filter(q => q.geht)
      .map(q => q.r.id),
    ['stockbrot']
  );
  assert.match(E.fehltSatz(E.rezepte(k).find(q => q.r.id === 'marmelade')), /Beeren oder Steinobst/);
  E.korb.dazu(k, 'kartoffel', 0.9, 1);
  E.korb.dazu(k, 'moehre', 0.4, 1);
  E.korb.dazu(k, 'zwiebel', 0.3, 1);
  E.korb.dazu(k, 'erdbeere', 2, 1);
  const geht = E.rezepte(k).filter(q => q.geht);
  assert.ok(['eintopf', 'bratkartoffeln', 'glutkartoffeln', 'marmelade'].every(i => geht.some(q => q.r.id === i)));
  const m = E.kochen(
    geht.find(q => q.r.id === 'marmelade'),
    k
  );
  assert.equal(m.name, 'Erdbeermarmelade');
  assert.ok(m.glaeser >= 3 && m.glaeser <= 6, String(m.glaeser));
  assert.equal(E.korb.hat(k, 'erdbeere'), 1);
  const e = E.kochen(
    E.rezepte(k).find(q => q.r.id === 'eintopf'),
    k
  );
  assert.ok(e.schritte.length === 3 && e.fuer >= 2);
  assert.ok(Math.abs(E.korb.hat(k, 'kartoffel') - 0.6) < 1e-6);
  for (const q of E.DATEN.REZEPTE) {
    assert.ok(q.min >= 5 && q.min <= 60 && q.schritte.length === 3, q.id);
    for (const t of [...q.schritte, q.wort]) assert.match(t, /[.!]$/, t);
  }
});

test('tea: from fresh herbs in the basket, from what hangs there dry, from the jars', () => {
  const k = [];
  assert.deepEqual(E.tees(k, E.LEER(), 20000), []);
  E.korb.dazu(k, 'minze', 0.035, 20000);
  assert.deepEqual(
    E.tees(k, E.LEER(), 20000).map(q => [q.name, q.frisch]),
    [['Pfefferminztee', true]]
  );
  const Z = E.LEER();
  Z.trocken.push({ s: 'salbei', tag: 20000 });
  assert.equal(E.tees([], Z, 20005).length, 0);
  assert.equal(E.tees([], Z, 20012)[0].s, 'salbei');
  Z.glaeser.push(
    { name: 'Thymian, getrocknet', c: '#7c7a54', tag: 20000 },
    { name: 'Hagebuttenmarmelade', c: '#b5401c', tag: 20000 }
  );
  assert.deepEqual(
    E.tees([], Z, 20001).map(q => q.s),
    ['thymian']
  );
  for (const q of Object.values(E.DATEN.TEE)) assert.ok(q.min >= 4 && q.min <= 15 && /[.!]$/.test(q.wort));
});

test('a saved state is cleaned: nothing foreign, nothing broken', () => {
  assert.deepEqual(E.sanitize(null), E.LEER());
  assert.deepEqual(E.sanitize({ v: 2 }), E.LEER());
  const Z = E.sanitize({
    v: 1,
    korb: [
      { s: 'tomate', kg: 1, tag: 20000 },
      { s: '__proto__', kg: 1 },
      { s: 'apfel', kg: 'viel' },
    ],
    trocken: [
      { s: 'thymian', tag: 20000 },
      { s: 'tomate', tag: 20000 },
      { s: 'ring', tag: 20000 },
    ],
    glaeser: [
      { name: '<b>Mus</b>', c: '#aa3322', tag: 20000 },
      { name: 'x', c: 'rot', tag: 1 },
    ],
    geerntet: { 'p:1': { t: 20000, kg: 2, sa: 2024 }, 'p:2': { t: 'x' } },
    jahr: { 2024: { tomate: 3, unfug: 2 }, x: {} },
  });
  assert.deepEqual([Z.korb.length, Z.trocken.length, Z.glaeser.length, Object.keys(Z.geerntet).length], [1, 2, 1, 1]);
  assert.ok(!/[<>]/.test(Z.glaeser[0].name));
  assert.deepEqual(Z.jahr, { 2024: { tomate: 3 } });
  assert.deepEqual(E.sanitize(JSON.parse(JSON.stringify(Z))), Z);
});
