// natur-wege: ways along a hand-drawn line (gbau/gb_weg.js) and the stroke of the hand (gg/gg_zeichnen_rein.js), without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBWEG } from '../../src/gbau/gb_weg.js';
import { GGZREIN as Z } from '../../src/gg/gg_zeichnen_rein.js';

const zufall = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
// a hand that draws an S of 14 m and trembles by ± 8 cm
function strich(zitter = 0.08, n = 120) {
  const r = zufall(7),
    L = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    L.push([t * 14 + (r() - 0.5) * 2 * zitter, 1.6 * Math.sin(t * 2 * Math.PI) + (r() - 0.5) * 2 * zitter]);
  }
  return L;
}
const S = {
  p: [
    [-6, 0],
    [-3, 1.5],
    [0, -0.4],
    [3, -1.6],
    [6, 0.3],
  ],
  b: 1.2,
};

test('a trembling stroke becomes a calm line through few points', () => {
  const p = Z.vonHand(strich(), 0.05, false);
  assert.ok(p.length >= 5 && p.length <= 14, 'points ' + p.length);
  const K = GBFORM.kurve(p, false, 0.1);
  let ab = 0;
  for (const q of K) ab = Math.max(ab, Math.abs(q[1] - 1.6 * Math.sin((q[0] / 14) * 2 * Math.PI)));
  assert.ok(ab < 0.2, 'off by ' + ab);
  // no kink: the direction turns by less than 20° over 40 cm
  const L = GBFORM.kurve(p, false, 0.2);
  for (let i = 2; i < L.length - 2; i++) {
    const a = Math.atan2(L[i][1] - L[i - 2][1], L[i][0] - L[i - 2][0]),
      b = Math.atan2(L[i + 2][1] - L[i][1], L[i + 2][0] - L[i][0]);
    assert.ok((Math.abs(b - a) * 180) / Math.PI < 20);
  }
  assert.equal(Z.vonHand([[0, 0], [0.1, 0]], 0.05, false), null, 'a slip of the hand is no way');
});

test('a closed stroke closes by itself, also when its end runs over its beginning', () => {
  const r = zufall(3),
    L = [];
  for (let i = 0; i <= 100; i++) {
    const a = (i / 100) * 6.75;
    L.push([3 * Math.cos(a) * (1 + 0.02 * a) + (r() - 0.5) * 0.08, 2 * Math.sin(a) + (r() - 0.5) * 0.08]);
  }
  const p = Z.vonHand(L, 0.05, true),
    K = GBFORM.kurve(p, true, 0.2);
  assert.ok(p.length >= 4 && !GBFORM.kreuzt(K, true));
  assert.ok(Math.abs(GBFORM.inhalt(K) - Math.PI * 6) < 2.4, String(GBFORM.inhalt(K)));
});

test('calmer and livelier, points in and out, corners', () => {
  const p = Z.vonHand(strich(), 0.05, false),
    len = q => GBFORM.laenge(GBFORM.kurve(q)),
    r = Z.ruhiger(p, false),
    g = Z.geschwungener(p, false, 1);
  assert.ok(len(r) < len(p) && len(g) > len(p));
  assert.ok(Math.hypot(r[0][0] - p[0][0], r[0][1] - p[0][1]) < 1e-3, 'the ends stay');
  assert.equal(Z.mitten(p, false).length, p.length - 1);
  assert.equal(Z.mitten(p, true).length, p.length);
  const a = Z.auf(p, false, [7, 0.4]);
  assert.ok(a.i >= 0 && a.i < p.length - 1 && a.d < 0.6);
  assert.equal(Z.dazu(p, a.i, a.p).length, p.length + 1);
  assert.equal(Z.ohne([[0, 0], [1, 0]], 0, false), null);
  assert.equal(Z.ecke(Z.ecke(p, 2), 2)[2].length, 2);
  assert.equal(Z.ecke(p, 2)[2][2], 1);
});

test('the end of a stroke takes hold of another way: its middle, or its end', () => {
  const D = [{ id: 5, L: GBFORM.kurve(S.p, false, 0.3), b: 1.2 }];
  const m = Z.magnet([0.2, 0.05], D, 0.3);
  assert.ok(m && m.id === 5 && m.ende === null);
  const e = Z.magnet([6.1, 0.35], D, 0.3);
  assert.equal(e.ende, 'ende');
  assert.equal(Z.magnet([0, 4], D, 0.3), null);
});

test('every covering with every edging is built, priced and listed; nothing is NaN', () => {
  for (const { id: belag } of GBWEG.BELAEGE)
    for (const { id: rand } of GBWEG.RAENDER) {
      const B = GBBAU.build('weg-frei', { belag, rand, f: S });
      assert.equal(B.facts.name, GBWEG.NAME[belag]);
      assert.ok(B.facts.flaeche && Math.abs(B.facts.lang - 13.2) < 1.2, belag + ' ' + B.facts.lang);
      let tri = 0;
      for (const p of B.parts)
        if (p.t === 'netz') {
          tri += p.tri.length / 3;
          for (const k of ['pos', 'nor', 'uv', 'c', 'f'])
            if (p[k]) assert.ok(!p[k].some(v => !Number.isFinite(v)), `${belag} ${rand} ${p.m} ${k}`);
          assert.ok(Math.max(...p.tri) < p.pos.length / 3);
          if (p.stk) assert.equal(p.stk.length, p.tri.length / 3, 'every triangle belongs to a piece');
        }
      assert.ok(tri < 13 * (belag === 'hirnholz' ? 1700 : 900), // (natur-hirnholz: every slice of wood is one of its own)
        `${belag} ${rand}: ${tri} triangles for 13 m`);
      assert.ok(B.foot.form.length > 20 && B.foot.drape);
      if (belag !== 'gras') assert.ok(GBLISTE.summe(B).alles > 0, belag + ' costs something');
      const t = GBLISTE.text([{ B }]);
      assert.ok(!/NaN|undefined/.test(t));
      if (belag === 'kies') assert.match(t, /Wegekies[^\n]*m³/);
    }
  const m = GBLISTE.text([{ B: GBBAU.build('weg-frei', { belag: 'kies', rand: 'stahl', f: S }) }]);
  assert.match(m, /Randband aus Stahl[^\n]* m\n/);
  assert.match(m, /Wegevlies[^\n]*m²/);
});

test('stepping stones keep the pace, boards lie across the curve', () => {
  const L = GBFORM.kurve(S.p, false, 0.2),
    T = GBWEG.tritte(null, L, { b: 0.5 });
  for (let i = 1; i < T.length; i++) {
    const d = Math.hypot(T[i].x - T[i - 1].x, T[i].y - T[i - 1].y);
    assert.ok(d > 0.52 && d < 0.74, 'step ' + d);
  }
  assert.notDeepEqual(T[0].P, T[2].P, 'no two alike');
  const B = GBBAU.build('weg-frei', { belag: 'bohlen', f: S });
  assert.ok(B.walks.length > 20 && B.walks.every(w => w[4] > 0.1 && w[5]));
});

test('the lawn goes inside the outline only, and a mown path keeps it', () => {
  const B = GBBAU.build('weg-frei', { belag: 'kies', f: S }),
    F = B.foot.bareForm;
  assert.ok(B.foot.bare && GBFORM.drin(F, 0, -0.4) && !GBFORM.drin(F, 0, 1.4));
  assert.equal(GBBAU.build('weg-frei', { belag: 'gras', f: S }).foot.klasse, 1);
  assert.equal(GBBAU.build('weg-frei', { belag: 'gras', f: S }).foot.bare, false);
  assert.ok(Array.isArray(GBBAU.build('weg-frei', { belag: 'tritt', f: S }).foot.bareForm[0][0]));
});

test('the adviser takes the outline, not the box', () => {
  const bd = [
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ],
    it = { id: 1, typ: 'weg-frei', x: 0, y: 0, az: 90, B: GBBAU.build('weg-frei', { f: S }) };
  const P = GBREGELN.grundriss(it, it.B);
  assert.ok(P.length > 20);
  const W = GBREGELN.check([it], { boundary: bd, buildings: [], paths: [], trees: [], brook: () => 50 });
  assert.ok(!W.some(w => w.lvl === 'warn'), JSON.stringify(W));
});

test('the catalogue: a card per covering, the usual form, what is saved comes back', () => {
  const T = GBKAT.typ('weg-frei');
  assert.ok(T.karten.length >= 7 && T.karten.every(k => k.name && k.text && k.o.belag));
  const o = GBKAT.opts('weg-frei', { f: S, belag: 'mulch', rand: 'holz', muend: 'ende' });
  assert.deepEqual([o.belag, o.rand, o.muend, o.f.b], ['mulch', 'holz', 'ende', 1.2]);
  assert.ok(o.w > 12 && o.d > 3);
  const o2 = GBKAT.opts('weg-frei', JSON.parse(JSON.stringify(o)));
  for (const k of ['belag', 'rand', 'muend', 'f', 'w', 'd']) assert.deepEqual(o2[k], o[k], k);
  assert.ok(GBKAT.opts('weg-frei', {}).f.p.length >= 3, 'a way without a line has a gentle bend');
});
