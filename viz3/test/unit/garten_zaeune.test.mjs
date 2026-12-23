// garten-zaeune (V21e – Falko, 10.12.2026: „verschiedene Zäune“): six more fences and two gates (pure, no browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const NEU = ['maschendraht', 'stabmatte', 'jaegerzaun', 'lattenzaun', 'koppelzaun', 'weidenzaun', 'gartentor', 'einfahrtstor'];
const B = (id, o = {}) => GBBAU.build(id, o);
const row = (X, t) => X.list.find(r => r.bez.startsWith(t));

test('the catalogue: eight more in „Hecken und Zäune“, each with three sizes inside its limits; the gates are set at once', () => {
  const G = GBKAT.TYPEN.filter(T => T.gruppe === 'Hecken und Zäune').map(T => T.id);
  // (natur-linien, 23.12.2026: hedges and fences along a curve stand on the same shelf – natur_linien.test.mjs)
  assert.deepEqual(G.filter(id => !GBKAT.typ(id).frei), ['hecke', 'wildhecke', 'zaun', 'sichtschutz', ...NEU]);
  assert.deepEqual(G.filter(id => GBKAT.typ(id).frei), ['hecke-frei', 'zaun-frei', 'mauer-frei']);
  for (const id of NEU) {
    const T = GBKAT.typ(id);
    assert.ok(T.fl && T.kind === 'klein' && T.name && T.text.length > 40 && T.gr.length === 3, id);
    for (const [, w, , h] of T.gr) assert.ok(w >= T.lim.w[0] && w <= T.lim.w[1] && h >= T.lim.h[0] && h <= T.lim.h[1], id + ' ' + w + ' ' + h);
    assert.equal(!!T.tor, id === 'gartentor' || id === 'einfahrtstor');
  }
});

test('every fence: a line on the ground that keeps its lawn, stops the walker, has a price and a tip; the same twice', () => {
  const site = { boundary: [[-40, -40], [40, -40], [40, 40], [-40, 40]], buildings: [], paths: [], brook: (x, y) => Math.abs(y - 60), wet: 6 };
  for (const id of NEU) {
    const X = B(id);
    assert.ok(X.facts.linie && X.facts.flaeche && X.foot.drape && X.foot.bare === false, id);
    assert.ok(X.parts.length > 7 && X.cols.length >= 1 && Math.abs(X.facts.first - X.o.h) < 1e-9, id);
    // nothing outside its length (a hand over for rails and stones) or far from its line
    for (const p of X.parts) {
      if (p.t === 'box') assert.ok(p.a[0] >= -X.o.w / 2 - 0.08 && p.a[1] <= X.o.w / 2 + 0.08 && p.a[2] >= -0.2 && p.a[3] <= 0.2, id + ' ' + p.m + ' ' + p.a);
      if (p.t === 'prism') for (const q of p.poly) assert.ok(q[0] >= -X.o.w / 2 - 1e-6 && q[0] <= X.o.w / 2 + 1e-6 && q[1] >= 0 && q[1] <= X.o.h + 1e-6, id + ' ' + q);
    }
    const S = GBLISTE.summe(X);
    assert.ok(S.alles > 40 && X.list.every(r => (r.m2 > 0 || r.n > 0)), id + ' ' + S.alles);
    const W = GBREGELN.check([{ id: 1, typ: id, x: 0, y: 0, az: 270, B: X }], site, {});
    assert.deepEqual(W.map(w => [w.k, w.lvl]), [['zaun', 'tipp']], id + ' ' + JSON.stringify(W.map(w => w.k)));
    assert.deepEqual(B(id).parts, X.parts);
  }
});

test('longer and higher: more posts, more mesh, more boards – the list follows', () => {
  const M5 = B('maschendraht', { w: 5 }),
    M20 = B('maschendraht', { w: 20, h: 1.5 });
  assert.equal(row(M5, 'Zaunpfosten Stahlrohr').m2, 3);
  assert.equal(row(M20, 'Zaunpfosten Stahlrohr').m2, 9);
  assert.ok(row(M20, 'Maschendrahtgeflecht 150 cm').m2 === 20 && row(M20, 'Spanndraht').m2 === 60);
  assert.ok(M20.parts.filter(p => p.m === 'maschen').length === 1 && M20.parts.find(p => p.m === 'maschen').cast === false);
  const S = B('stabmatte', { w: 15 });
  assert.ok(row(S, 'Doppelstabmatten').m2 === 6 && row(S, 'Stabmattenpfosten').m2 === 7 && S.parts.filter(p => p.m === 'stabmatte').length === 6);
  const L = B('lattenzaun', { w: 6, h: 1.5 }),
    nb = L.parts.filter(p => p.t === 'prism' && p.m === 'fassV').length;
  assert.ok(nb > 50 && nb < 58 && row(L, 'Zaunlatten').n === nb && Math.abs(row(L, 'Zaunlatten').len - 1.45) < 1e-9, String(nb));
  // each board's top is cut on the slant
  for (const p of L.parts.filter(p => p.t === 'prism' && p.m === 'fassV')) assert.ok(p.poly.length === 4 && p.poly[3][1] > p.poly[2][1]);
  const K = B('koppelzaun', { w: 10 });
  assert.ok(row(K, 'Rundpfosten').n === 5 && row(K, 'Riegel aus Rundholz').n === 12);
});

test('the lattice of the Jägerzaun: slats both ways, cut at the ends; the willow fence: rods before and behind the stakes in turn', () => {
  const J = B('jaegerzaun', { w: 6 }),
    S = J.parts.filter(p => p.t === 'prism');
  assert.ok(S.length > 80 && J.extra.latten === S.length);
  const hin = S.filter(p => p.a0 < 0.04).length,
    her = S.length - hin;
  assert.ok(Math.abs(hin - her) <= 1, hin + ' ' + her);
  assert.ok(S.some(p => p.poly.length !== 5), 'slats cut at the ends');
  const W = B('weidenzaun', { w: 4, h: 1 }),
    R = W.parts.filter(p => p.t === 'box' && /^weide/.test(p.m)),
    P = W.parts.filter(p => p.t === 'pipe');
  assert.equal(P.length, 11);
  assert.ok(R.length === 11 * Math.floor(0.95 / 0.032), String(R.length));
  // two neighbours of a row lie on opposite sides, and the row above the other way round
  const y = r => (r.a[2] + r.a[3]) / 2;
  assert.ok(y(R[0]) * y(R[1]) < 0 && y(R[0]) * y(R[11]) < 0);
  assert.ok(row(W, 'Weidenruten').einheit === 'Bund' && row(W, 'Haselpfähle').m2 === 11);
  // as an edging of a bed: knee-high
  assert.ok(B('weidenzaun', { h: 0.4 }).parts.length < W.parts.length / 2);
});

test('the gates: posts in the way, the leaves are doors that open to the garden; the clear width in the tip', () => {
  const site = { boundary: [[-40, -40], [40, -40], [40, 40], [-40, 40]], buildings: [], paths: [], brook: (x, y) => Math.abs(y - 60), wet: 6 };
  const G = B('gartentor'),
    E = B('einfahrtstor', { w: 3.8 });
  assert.ok(G.doors.length === 1 && G.doors[0].tor && G.doors[0].dir === 1 && G.cols.length === 2);
  assert.ok(Math.abs(G.doors[0].w - (1.2 - 0.2 - 0.024)) < 1e-9 && G.extra.licht === 1 && G.extra.fluegel === 1, JSON.stringify([G.o.w, G.doors[0].w, G.extra]));
  // the leaf between the posts, a little above the ground, as high as the gate
  assert.ok(G.doors[0].x > -0.6 + 0.1 && G.doors[0].x + G.doors[0].w < 0.6 - 0.1 && G.doors[0].z0 > 0.04 && G.doors[0].z1 === G.o.h);
  assert.ok(E.doors.length === 2 && E.doors[0].dir === 1 && E.doors[1].dir === -1 && E.doors.every(d => d.tor && d.sign === d.dir));
  assert.ok(Math.abs(E.doors[0].x + E.doors[0].w + 0.006) < 0.01 && Math.abs(E.doors[1].x - E.doors[1].w - 0.006) < 0.01, 'the leaves meet in the middle');
  assert.ok(E.extra.licht === 3.52 && E.extra.fluegel === 2);
  // nothing of the fence across the opening: the colliders are the two posts
  for (const X of [G, E]) for (const c of X.cols) assert.ok(c[1] - c[0] < 0.2 && Math.abs((c[0] + c[1]) / 2) > X.o.w / 2 - 0.15);
  const t = X => GBREGELN.check([{ id: 1, typ: X.typ, x: 0, y: 0, az: 270, B: X }], site, {})[0].text;
  assert.match(t(G), /lichte Weite 1,00 m/);
  assert.match(t(E), /lichte Weite 3,52 m/);
  assert.ok(row(G, 'Torbeschlag') && row(G, 'Torpfosten').n === 2 && row(E, 'Torlatten').n > row(G, 'Torlatten').n * 2);
});
