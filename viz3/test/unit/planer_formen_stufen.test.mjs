// a way laid into a slope: level across, steps where it climbs, the wall it goes through opens (src/grund/formen/formen_weg.js, formen_rein.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBWEG } from '../../src/gbau/gb_weg.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
import { FORMENBILD } from '../../src/grund/formen/formen_bild.js';
import { FORMENREIN as F } from '../../src/grund/formen/formen_rein.js';
import { FORMENMAUER } from '../../src/grund/formen/formen_mauer.js';
import { FORMENSTUFEN } from '../../src/grund/formen/formen_stufen.js';
import { ERDE } from '../../src/grund/formen/formen_typen.js';
import { flaeche, gezeichnet } from './planer_formen_netz.mjs';
import { FORMENWEG as G } from '../../src/grund/formen/formen_weg.js';

const RE = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  hang = k => x => k * x, // the land rises to the east
  nah = (a, b, q, was = '') => assert.ok(Math.abs(a - b) <= q, `${was} ${a} statt ${b} (± ${q})`),
  eben = (o = {}) => Object.assign({ art: 'eben', P: RE(-3, -2, 3, 2), z: 0, n: 1.5, tal: 'mauer', berg: 'mauer', dick: 0.4 }, o), // prettier-ignore
  weg = (L, o = {}) => Object.assign({ art: 'stufen', L, b: 1.2, rand: 'mauer' }, o),
  // one's stride over a step: twice its height and the tread before it, or one step more in between
  schritt = q => 2 * (q.oben - q.unten) + q.lang;
// out of the area westwards and down, the land falls a quarter
const HINAUS = () => F.kette([eben(), weg([[0, 0], [-9, 0]])], hang(0.25)); // prettier-ignore

test('from a level area behind its wall steps lead down to the ground, each as high as the next', () => {
  const K = HINAUS(),
    S = K.werke[1].stufen,
    T = S.slice(0, K.werke[1].laeufe[0].n); // the stair at the wall
  assert.ok(T.length >= 6, `${T.length} steps`);
  for (const q of T) {
    assert.ok(q.oben - q.unten > 0.12 && q.oben - q.unten < 0.185, `${q.oben - q.unten} high`);
    assert.ok(schritt(q) > 0.59 && schritt(q) < 0.68, `stride ${schritt(q)}`);
    nah(q.oben - q.unten, T[0].oben - T[0].unten, 0.002, 'as high as the first');
  }
  nah(T[0].oben, 0, 0.001, 'the first one lies flush with the area');
  // where they end one stands on the land
  const e = T[T.length - 1];
  nah(e.unten, 0.25 * e.x, 0.02, 'the last foot');
  nah(K.hoehe(e.x - 0.05, 0), 0.25 * e.x, 0.04, 'the ground before it');
});
test('the level area stays whole: the steps begin where it ends', () => {
  const K = HINAUS();
  for (const x of [2, 0, -2, -2.97]) assert.equal(K.hoehe(x, 0), 0);
  assert.ok(K.werke[1].stufen.every(q => q.x < -3));
});
test('… nowhere a step in the ground a stone does not cover', () => {
  const K = HINAUS();
  for (let x = -8.9; x < 2.9; x += 0.01) {
    const d = Math.abs(K.hoehe(x + 0.01, 0) - K.hoehe(x, 0));
    if (d > 0.012) assert.ok(K.werke[1].stufen.some(q => x > q.x - 0.03 && x < q.x + q.tief + 0.03), `${d} at ${x}`); // prettier-ignore
  }
});
test('the wall opens as wide as the way and stands on both sides of it', () => {
  const K = HINAUS(),
    M = K.mauern(0).flatMap(m => m.p.map(p => p)),
    W = M.filter(p => Math.abs(p[0] + 3) < 0.02).map(p => p[1]),
    [links, rechts] = [Math.min(...W.filter(y => y > 0)), Math.max(...W.filter(y => y < 0))];
  assert.ok(links > 0.6 && links < 0.85, `left of it from ${links}`);
  assert.ok(rechts < -0.6 && rechts > -0.85, `right of it from ${rechts}`);
  // without a way it is one
  assert.ok(F.kette([eben()], hang(0.25)).mauern(0).some(m => m.p.some(p => Math.abs(p[0] + 3) < 0.02 && Math.abs(p[1]) < 0.2))); // prettier-ignore
});
test('beside the steps low walls hold the ground, as far as it takes', () => {
  const K = HINAUS(),
    M = K.mauern(1);
  assert.equal(M.length, 2, 'one on each side');
  for (const m of M) {
    assert.equal(m.seite, 'tal');
    assert.ok(m.lang > 0.5 && m.lang < 3, `${m.lang} m`);
    for (const [x, , fuss, kopf] of m.p) {
      nah(fuss, 0.25 * x, 0.03, 'stands on the land');
      assert.ok(kopf > fuss + 0.1 && kopf < 0.1, `top ${kopf} over ${fuss}`);
    }
  }
});
test('down from the hill into the area: the steps are cut into the hill and end at its edge', () => {
  const K = F.kette([eben(), weg([[9, 0], [0, 0]])], hang(0.25)), // prettier-ignore
    S = K.werke[1].stufen.filter(q => q.lang < 0.5),
    e = S[S.length - 1];
  assert.ok(S.length >= 6);
  nah(e.x, 3, 0.02, 'the last riser');
  nah(e.unten, 0, 0.001, '… stands on the area');
  assert.ok(K.hoehe(3.6, 0) < 0.25 * 3.6 - 0.2, 'cut in');
  assert.ok(K.mauern(1).every(m => m.seite === 'berg') && K.mauern(1).length === 2);
});
test('a way drawn upwards gets the same steps as one drawn downwards', () => {
  const ab = HINAUS().werke[1].stufen,
    auf = F.kette([eben(), weg([[-9, 0], [0, 0]])], hang(0.25)).werke[1].stufen; // prettier-ignore
  assert.equal(auf.length, ab.length);
  ab.forEach((q, i) => {
    const p = auf[auf.length - 1 - i];
    for (const k of ['x', 'y', 'oben', 'unten']) nah(p[k], q[k], 0.02, `${i} ${k}`);
    nah(p.u[0], q.u[0], 0.01, 'both look down the hill');
  });
});
test('on a slope of a quarter single steps with a stride more between them, the ground follows', () => {
  const K = F.kette([weg([[0, 0], [-12, 0]])], hang(0.25)), // prettier-ignore
    S = K.werke[0].stufen;
  assert.ok(S.length >= 9 && S.length <= 15, `${S.length}`);
  for (const q of S) {
    assert.ok(q.oben - q.unten > 0.14 && q.oben - q.unten < 0.176, `${q.oben - q.unten} high`);
    assert.ok(schritt(q) > 1.2 && schritt(q) < 1.34, `stride ${schritt(q)}`);
  }
  for (let x = -11.5; x < 0; x += 0.1) nah(K.hoehe(x, 0), 0.25 * x, 0.2, `at ${x}`);
});
test('steeper than that it is a stair: one stride from step to step', () => {
  for (const k of [0.3, 0.35, 0.45]) {
    const S = F.kette([weg([[0, 0], [-12, 0]])], hang(k)).werke[0].stufen; // prettier-ignore
    for (const q of S) {
      assert.ok(q.oben - q.unten > 0.1 && q.oben - q.unten < 0.17, `${k}: ${q.oben - q.unten} high`);
      assert.ok(schritt(q) > 0.61 && schritt(q) < 0.67, `${k}: stride ${schritt(q)}`);
    }
  }
});
// (a hill that gets steeper and steeper: 10 to 58 percent)
const RUND = x => -0.1 * -x - 0.02 * x * x;
test('in one flight every step is like the other, however the hill bends', () => {
  const K = F.kette([weg([[0, 0], [-12, 0]])], RUND), // prettier-ignore
    W = K.werke[0];
  assert.ok(W.laeufe.length >= 2 && W.laeufe.length <= 7, `${W.laeufe.length} flights`);
  assert.equal(
    W.laeufe.reduce((s, l) => s + l.n, 0),
    W.stufen.length
  );
  let i = 0;
  for (const l of W.laeufe) {
    const S = W.stufen.slice(i, (i += l.n));
    for (const q of S) {
      nah(q.lang, S[0].lang, 0.002, 'as deep as the first');
      nah(q.oben - q.unten, S[0].oben - S[0].unten, 0.002, 'as high as the first');
    }
  }
  // … and it stays on the hill
  for (let x = -11.9; x < 0; x += 0.1) nah(K.hoehe(x, 0), RUND(x), 0.2, `at ${x.toFixed(1)}`);
});
test('a flight is six numbers, all its steps follow from them', () => {
  const W = HINAUS().werke[1],
    S = JSON.parse(JSON.stringify(W.laeufe)).flatMap(l => G.stufen(l));
  assert.equal(S.length, W.stufen.length);
  S.forEach((q, i) => {
    for (const k of ['s', 'oben', 'unten', 'tief', 'lang']) nah(q[k], W.stufen[i][k], 0.011, `${i} ${k}`);
    assert.equal(q.dir, W.stufen[i].dir);
  });
});
test('a gentle way has none', () => {
  for (const k of [0, 0.05, 0.1, 0.115]) assert.equal(F.kette([weg([[0, 0], [-12, 0]])], hang(k)).werke[0].stufen.length, 0); // prettier-ignore
});
test('across the slope the way lies level, a bank on both sides runs to the land', () => {
  const K = F.kette([weg([[0, -6], [0, 6]])], hang(0.25)); // prettier-ignore
  for (const y of [-4, 0, 3.3]) {
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) nah(K.hoehe(x, y), 0, 1e-6, `${x} ${y}`);
    assert.equal(K.hoehe(2.5, y), 0.25 * 2.5);
    assert.equal(K.hoehe(-2.5, y), -0.25 * 2.5);
  }
  assert.equal(K.werke[0].stufen.length, 0);
  assert.deepEqual(K.mauern(0), []);
});
test('on level ground nothing changes', () => {
  const K = F.kette([weg([[0, 0], [5, 1], [9, 4]])], () => 1.5); // prettier-ignore
  assert.equal(K.werke[0].stufen.length, 0);
  assert.equal(K.bilanz(0).flaeche, 0);
});
test('steps lie across a way that bends, none turned against it', () => {
  const L = Array.from({ length: 13 }, (_, i) => [-4 * Math.sin((i / 12) * 1.4), 4 * Math.cos((i / 12) * 1.4)]),
    K = F.kette([weg(L)], (x, y) => 0.35 * x + 0.35 * y),
    S = K.werke[0].stufen;
  assert.ok(S.length >= 6, `${S.length}`);
  for (const q of S) {
    nah(Math.hypot(q.x, q.y), 4, 0.05, 'on the line');
    nah(Math.abs(q.x * q.u[0] + q.y * q.u[1]) / 4, 0, 0.12, 'along it');
    assert.ok(0.35 * q.u[0] + 0.35 * q.u[1] < 0, 'looks downhill');
  }
});
test('round a corner one walks on a level landing: no step lies in the bend, where its stone would be a wedge', () => {
  for (const [grad, fall] of [
    [90, 0.25],
    [90, 0.12],
    [60, 0.3],
    [40, 0.2],
  ]) {
    // 5 m down the slope, then on at an angle across it
    const w = (grad * Math.PI) / 180,
      L = [[0, 0], [0, -5], [6 * Math.sin(w), -5 - 6 * Math.cos(w)]], // prettier-ignore
      b = 1.2,
      K = F.kette([weg(L, { b })], (x, y) => fall * y + 0.03 * x),
      W = K.werke[0],
      ecke = 5,
      frei = (b / 2) * Math.tan(w / 2);
    for (const t of W.stufen)
      assert.ok(Math.abs(t.s - ecke) > frei, `${grad}°, ${fall}: a step ${(t.s - ecke).toFixed(2)} m from the corner`);
    // the landing is level, and the way is as good to walk before and behind it
    const Z = [-0.4, 0, 0.4].map(q => K.hoehe(q * Math.sin(w) * (q > 0 ? 1 : 0), -5 - q * (q > 0 ? Math.cos(w) : 1)));
    assert.ok(Math.max(...Z) - Math.min(...Z) < 0.05, `${grad}°, ${fall}: the landing falls ${(Math.max(...Z) - Math.min(...Z)).toFixed(2)}`); // prettier-ignore
    for (const t of W.stufen) assert.ok(t.oben - t.unten > 0.08 && t.oben - t.unten < 0.2, `${grad}°, ${fall}: a step of ${(t.oben - t.unten).toFixed(2)}`); // prettier-ignore
  }
});
test('… but a bow that swings round has steps like a fan', () => {
  const L = Array.from({ length: 13 }, (_, i) => [4 - 4 * Math.cos((i * Math.PI) / 24), -4 * Math.sin((i * Math.PI) / 24)]), // prettier-ignore
    W = F.kette([weg(L)], (x, y) => 0.3 * y).werke[0];
  assert.ok(W.stufen.length > 4, `${W.stufen.length} steps`);
});
test('between two places that lie high and low close together no step gets higher than one can climb', () => {
  const oben = eben({ P: RE(0, -2, 4, 2), z: 1.3 }),
    unten = eben({ P: RE(-5, -2, -1.5, 2), z: 0 }),
    K = F.kette([oben, unten, weg([[0.3, 0], [-1.8, 0]])], hang(0.25)), // prettier-ignore
    S = K.werke[2].stufen;
  assert.equal(S.length, 7);
  for (const q of S) assert.ok(q.oben - q.unten < 0.17 && q.lang > 0.29, `${q.oben - q.unten} high, ${q.lang} deep`);
  nah(S.reduce((s, q) => s + q.oben - q.unten, 0), 1.3 * (7 / 8), 0.005, 'all but the first step down, which is the wall'); // prettier-ignore
  assert.ok(!K.werke[2].eng);
  // the land between the two is dug down to the lower one, as wide as the stair
  for (const y of [-0.6, 0, 0.6]) for (const x of [-0.5, -1, -1.4]) nah(K.hoehe(x, y), 0, 1e-9, `${x} ${y}`); // prettier-ignore
  nah(K.hoehe(-0.2, 0), F.kette([oben, unten], hang(0.25)).hoehe(-0.2, 0), 1e-9, 'under the wall as it was');
});
test('… where the lower one is too small the stair is cut into the upper, as long as that one is large enough', () => {
  const lage = tief => F.kette([eben({ P: RE(0, -2, tief, 2), z: 0.9 }), eben({ P: RE(-1.5, -2, -0.3, 2), z: 0 }), weg([[Math.min(3, tief - 0.1), 0], [-1, 0]])], hang(0.25)), // prettier-ignore
    K = lage(6),
    W = K.werke[2];
  assert.equal(W.frei.length, 0);
  assert.equal(W.laeufe.length, 1);
  for (const q of W.stufen)
    assert.ok(q.oben - q.unten < 0.19 && q.lang > 0.27, `${q.oben - q.unten} high, ${q.lang} deep`);
  nah(Math.max(...W.stufen.map(q => q.oben)), 0.9, 0.001, 'flush with the upper place');
  nah(Math.min(...W.stufen.map(q => q.unten)), 0, 0.001, 'down to the lower one');
  assert.ok(W.stufen.every(q => q.x < 2 && q.x > -0.4));
  nah(K.hoehe(2.5, 0), 0.9, 1e-9);
  assert.ok(!W.eng);
  assert.ok(lage(1).werke[2].eng, 'no room at all: it says so');
});

test('a way that comes down over the land to a place dug into the slope: the steps stand before the wall that holds the land', () => {
  // the land lies a good metre above the place, the way begins a metre before its edge
  for (const L of [
    [
      [1, 0],
      [-1, 0],
    ],
    [
      [-1, 0],
      [1, 0],
    ],
  ]) {
    // prettier-ignore
    const unten = eben({ P: RE(-6, -3, 0, 3), z: 0 }),
      K = F.kette([unten, weg(L)], () => 1.2),
      W = K.werke[1];
    assert.equal(W.frei.length, 1);
    assert.equal(W.laeufe.length, 0, 'the land before it is level');
    assert.ok(!W.eng);
    const S = [...W.stufen].sort((p, q) => q.x - p.x);
    assert.equal(S.length, 7);
    for (const q of S) assert.ok(q.u[0] < -0.99 && q.oben - q.unten < 0.17 && q.lang > 0.29);
    nah(S[0].x + S[0].lang, 0, 0.02, 'from the face of the wall');
    nah(S[S.length - 1].unten, 0, 1e-9);
    for (const x of [0.2, 0.6, 1]) nah(K.hoehe(x, 0), 1.2, 1e-9, 'the land as it was');
    // the wall stays closed; where one steps over it it ends flush with the land, beside it a hand higher
    const M = K.mauern(0)
      .flatMap(m => m.p)
      .filter(p => Math.abs(p[0]) < 0.01);
    assert.ok(M.some(p => Math.abs(p[1]) < 0.3));
    for (const p of M) nah(p[3], 1.2 + (Math.abs(p[1]) < 0.65 ? 0 : 0.05), Math.abs(Math.abs(p[1]) - 0.7) < 0.25 ? 0.051 : 0.001, `top at ${p[1]}`); // prettier-ignore
  }
});
test('from a way on a slope down to a level place beside it, too near for a stair between them', () => {
  const haupt = weg([[1.2, 6], [1.2, -6]], { b: 1.2 }), // prettier-ignore
    unten = eben({ P: RE(-6, -3, 0, 3), z: 0 }),
    K = F.kette([unten, haupt, weg([[1.2, 0], [-0.8, 0]], { b: 1 })], () => 1), // prettier-ignore
    W = K.werke[2];
  assert.equal(W.frei.length, 1);
  assert.ok(
    W.stufen.every(q => q.x < 0 && q.oben - q.unten < 0.17 && q.lang > 0.29),
    JSON.stringify(W.stufen)
  );
});
test('a way that ends before it has met the land says by how much', () => {
  // (a place half a metre deep: no stair can be cut into it)
  const lage = L => F.kette([eben({ P: RE(-3, -2, -2.5, 2) }), weg(L)], () => -1).werke[1].haengt;
  assert.deepEqual(lage([[-2.75, 0], [-6, 0]]), [0, 0]); // prettier-ignore
  const [a, b] = lage([[-2.75, 0], [-4, 0]]); // prettier-ignore
  assert.equal(a, 0);
  assert.ok(b > 0.4 && b < 0.6, `${b}`);
  assert.ok(lage([[-4, 0], [-2.75, 0]])[0] > 0.4); // prettier-ignore
});
test('a small drop beside a level place gets steps one can walk, too, not half ones', () => {
  for (const H of [0.12, 0.16, 0.22, 0.28, 0.34, 0.4, 0.5, 0.62])
    for (const k of [0, 0.05]) {
      const W = F.kette([eben(), weg([[0, 0], [-8, 0]])], x => k * (x + 3) - H).werke[1]; // prettier-ignore
      assert.ok(!W.eng, `${H}`);
      for (const l of W.laeufe) {
        const t = Math.abs(l.b - l.a) / l.n,
          h = (l.z - l.u) / l.n - (t > 0.55 ? l.f * (t - 0.35) : 0);
        assert.ok(h < 0.18 && h > 0.095, `${H}/${k}: ${h.toFixed(3)} high, ${t.toFixed(2)} deep`);
        assert.ok(t > 0.27, `${H}/${k}: ${t.toFixed(2)} deep, ${h.toFixed(3)} high`);
      }
    }
});

test('a place that lies nearly level with the land does not hold back the way beyond it', () => {
  // five centimetres above the land at its edge, from there on the land climbs a quarter
  const land = x => (x < -4 ? -0.05 : -0.05 + 0.25 * (x + 4)),
    K = F.kette([eben({ P: RE(-8, -2, -4, 2), z: 0 }), weg([[8, 0], [-5, 0]])], land), // prettier-ignore
    W = K.werke[1];
  for (let x = 7; x > -2.5; x -= 0.5) assert.ok(Math.abs(W.G.linie(8 - x) - land(x)) < 0.16, `at ${x}: ${W.G.linie(8 - x) - land(x)}`); // prettier-ignore
  assert.ok(W.haengt.every(v => Math.abs(v) < 0.01));
});

test('a way beside a level place leaves that level: it is held by a wall there, its bank ends where the place begins', () => {
  for (const rand of ['mauer', 'boeschung']) {
    const platz = eben({ P: RE(0, -4, 5, 4), z: 0, berg: 'mauer' }),
      K = F.kette([platz, weg([[-1, 7], [-1, -7]], { b: 1.2, rand })], (x, y) => 0.2 * y + 0.1); // prettier-ignore
    for (let y = -3.8; y < 3.9; y += 0.2) for (const x of [0.02, 0.1, 0.4, 1, 3]) assert.equal(K.hoehe(x, y), 0, `${rand} at ${x} ${y}`); // prettier-ignore
    // the wall of the place reaches up to what lies against it now
    for (const m of K.mauern(0))
      for (const [x, y, u, o] of m.p)
        if (m.seite === 'berg' && Math.abs(x) < 0.01 && Math.abs(y) < 3.5)
          assert.ok(o >= K.hoehe(-0.4, y) - 0.001, `${rand} ${y}: ${o} against ${K.hoehe(-0.4, y)}`);
  }
});
test('a way that only grazes a level place takes nothing of it, and the wall of the place stays closed', () => {
  const platz = eben({ P: RE(0, -4, 5, 4), z: 0 }),
    K = F.kette([platz, weg([[-0.35, 7], [-0.35, -7]], { b: 1.2 })], (x, y) => 0.2 * y + 0.1); // prettier-ignore
  for (let y = -3.8; y < 3.9; y += 0.2) for (const x of [0.02, 0.2, 0.3, 1]) assert.equal(K.hoehe(x, y), 0, `at ${x} ${y}`); // prettier-ignore
  const seite = K.mauern(0).flatMap(m => m.p).filter(p => Math.abs(p[0]) < 0.01 && Math.abs(p[1]) < 3.9 && Math.abs(p[1] + 0.5) > 0.6); // prettier-ignore
  assert.ok(
    Math.max(...seite.map(p => p[1])) > 3.4 && Math.min(...seite.map(p => p[1])) < -3.4,
    'the wall along the way'
  );
  // but one that leads in opens it over its whole width, askew too
  const S = F.kette([platz, weg([[-3, 3.4], [1, -0.6]], { b: 1.2 })], () => 0.4); // prettier-ignore
  assert.ok(!S.mauern(0).flatMap(m => m.p).some(p => Math.abs(p[0]) < 0.01 && Math.abs(p[1] - 0.4) < 0.75), 'open'); // prettier-ignore
});
test('a way that comes in askew is as high as the place from where its first side touches it: no ridge in it, no wall', () => {
  for (const [L, b] of [
    [
      [
        [-2.6, 7],
        [0.6, -2],
      ],
      1.2,
    ],
    [
      [
        [0.6, 2],
        [-2.2, -7],
      ],
      1.2,
    ],
    [
      [
        [-3, 6],
        [-0.2, 1],
        [1.5, -1],
      ],
      0.9,
    ],
    [
      [
        [-3, 3.4],
        [1, -0.6],
      ],
      1.4,
    ],
  ]) {
    const K = F.kette([eben({ P: RE(0, -4, 5, 4), z: 0 }), weg(L, { b })], (x, y) => 0.2 * y + 0.1),
      W = K.werke[1],
      ort = G.ort(W.L),
      lang = GBFORM.laenge(W.L),
      wo = JSON.stringify(L);
    assert.ok(!W.eng, wo);
    for (const q of W.stufen) assert.ok(q.oben - q.unten < 0.19, `${wo}: ${q.oben - q.unten} high`);
    for (let s = 0.013; s <= lang; s += 0.1) {
      const { x, y, u } = ort(s),
        h = [-0.47, -0.2, 0, 0.2, 0.47].map(v => K.hoehe(x - u[1] * v * b, y + u[0] * v * b));
      if (W.L.length > 2 && Math.hypot(x - W.L[1][0], y - W.L[1][1]) < b) continue; // (round a corner a step lies like a fan)
      assert.ok(Math.max(...h) - Math.min(...h) < 0.02, `${wo} at ${s.toFixed(1)}: ${h.map(v => v.toFixed(2))}`);
    }
    for (const m of K.mauern(0))
      for (const [x, y] of m.p) {
        const d = Math.min(
          ...Array.from({ length: Math.floor(lang / 0.05) }, (_, i) => ort(i * 0.05)).map(q =>
            Math.hypot(q.x - x, q.y - y)
          )
        );
        assert.ok(d > b / 2 - 0.12, `${wo}: the wall of the place ${d.toFixed(2)} beside the middle of the way`);
      }
  }
});
test('a short way from a high place to a path that is there: the stair is cut into the place, so that it ends on the path', () => {
  const K = F.kette([eben({ P: RE(0, -2, 5, 2), z: 0.8 }), weg([[1.5, 0], [-0.7, 0]])], () => 0), // prettier-ignore
    W = K.werke[1];
  assert.ok(
    W.haengt.every(v => Math.abs(v) < 0.02),
    W.haengt.join()
  );
  assert.ok(!W.eng);
  for (const q of W.stufen) assert.ok(q.oben - q.unten < 0.18 && q.lang > 0.28, `${q.oben - q.unten} ${q.lang}`);
  nah(Math.max(...W.stufen.map(q => q.oben)), 0.8, 0.001);
  nah(K.hoehe(2, 0), 0.8, 1e-9);
});

test('where another way joins it there is a landing as at a corner: nobody steps aside from a step', () => {
  const haupt = weg([[0, 0], [-14, 0]]), // prettier-ignore
    liegt = (wege, x, b) => {
      const W = F.kette([haupt], hang(0.25), { wege }).werke[0],
        an = [-0.5, -0.25, 0, 0.25, 0.5].map(v => W.stand(x + v * b, 0));
      return { W, uneben: Math.max(...an) - Math.min(...an) };
    };
  let ohne = 0;
  for (let x = -4; x > -10; x -= 0.37) {
    const quer = { L: [[x, 0.3], [x, 5]], b: 0.9 }, // prettier-ignore
      { W, uneben } = liegt([haupt, quer], x, 0.9);
    assert.ok(uneben < 1e-6, `${uneben} at ${x}`);
    assert.ok(!W.eng, 'the steps beside it are still easy');
    for (const q of W.stufen) assert.ok(Math.abs(q.x + 0 - x) > 0.45 || q.x + q.tief < x - 0.45, `a stone at ${q.x}, the way at ${x}`); // prettier-ignore
    if (liegt([haupt], x, 0.9).uneben > 0.05) ohne++;
  }
  assert.ok(ohne > 8, 'without the landing it would not be so');
  // one that ends beyond its edge asks for nothing
  assert.deepEqual(liegt([haupt, { L: [[-6, 1.4], [-6, 5]], b: 0.9 }], -6, 0.9).W.stufen.map(q => q.x), liegt([haupt], -6, 0.9).W.stufen.map(q => q.x)); // prettier-ignore
});
test('from a landing to a place beside it, one step higher: nothing is steep there', () => {
  for (const [h, eng] of [
    [0.14, false],
    [0.6, true],
  ]) {
    // prettier-ignore
    const K = F.kette([eben({ P: RE(0.5, -1, 1.3, 1), z: h }), weg([[-6, 0], [0, 0], [0, 5]]), weg([[0, 0], [1.2, 0]], { b: 0.9 })], () => 0); // prettier-ignore
    assert.equal(K.werke[2].eng, eng, `${h} higher`);
    if (!eng)
      assert.deepEqual(
        K.werke[2].stufen.map(q => +(q.oben - q.unten).toFixed(2)),
        [h]
      );
  }
});
test('a landing that ends right at a level place: where that lies lower or higher there is a stair between them and no drop', () => {
  const ds = 0.05,
    [bis, n] = [160, 200]; // the land falls a quarter for eight metres, there the place begins
  for (const z of [-2.35, -2, -1.7]) {
    const H = Array.from({ length: n + 1 }, (_, i) => (i < bis ? -0.25 * i * ds : z)),
      fest = H.map((_, i) => i >= bis);
    for (const ab of [6.9, 7.4, 7.96]) {
      const W = G.lege(H, fest, ds, [[ab - 0.7, ab]]).linie,
        jaeh = Math.max(...Array.from({ length: n - 1 }, (_, i) => Math.abs(W((i + 1) * ds) - W(i * ds)) / ds)); // prettier-ignore
      assert.ok(jaeh < 0.75, `the place at ${z}, the landing to ${ab}: as steep as ${jaeh.toFixed(2)}`);
    }
  }
});
// (two slopes from drawn gardens, by their bends [sample, height]: long treads, then a short steep end before a place, where three steps lay less than 25 cm apart)
test('a landing round a corner leaves the steps beside it their room, and is a little shorter where it has to be', () => {
  const DS = 0.05,
    // a terrace, two steps higher the land, the way bends after eighty centimetres; far off it is hard to climb whatever one does: two places close together, one 40 cm above the other
    H = Array.from({ length: 161 }, (_, j) =>
      j * DS < 0.34 ? 0 : j * DS < 6.9 ? 0.26 + 0.002 * j : j * DS < 7.3 ? 0.54 : 1
    ),
    fest = H.map((_, j) => j * DS < 0.34 || (j * DS >= 6.9 && !(j * DS > 7 && j * DS < 7.3))),
    hart = G.lege(H, fest, DS),
    W = G.lege(H, fest, DS, [[0.68, 2.3]]),
    erste = W.laeufe.find(l => Math.min(l.a, l.b) < 1),
    tritt = Math.abs(erste.b - erste.a) / erste.n;
  assert.ok(hart.eng, 'the far end is hard to climb');
  assert.ok(tritt > 0.249, `a tread is only ${Math.round(100 * tritt)} cm deep`);
  // … and behind them one walks level through the bend
  for (let s = 1.1; s < 2.1; s += 0.1) nah(W.linie(s), W.linie(1.6), 0.02, `the landing at ${s.toFixed(1)} m`);
});
test('flights that follow upon each other share the way between them so that all are good to climb', () => {
  for (const [K, fest] of [
    [
      [
        [0, 0],
        [75, 0.486],
        [77, 0.514],
        [80, 0.581],
        [87, 0.807],
        [89, 0.864],
        [90, 0.876],
        [104, 0.876],
      ],
      90,
    ],
    [
      [
        [0, 0],
        [20, 0.15],
        [35, 0.251],
        [37, 0.269],
        [39, 0.302],
        [41, 0.348],
        [50, 0.638],
        [52, 0.691],
        [53, 0.696],
        [69, 0.696],
      ],
      53,
    ],
  ]) {
    const n = K[K.length - 1][0] + 1,
      an = i =>
        ((k, [a, h] = K[k - 1], [b, z] = K[k]) => h + ((z - h) * (i - a)) / (b - a))(
          Math.max(
            1,
            K.findIndex(q => q[0] >= i)
          )
        ),
      W = G.lege(
        Float64Array.from({ length: n }, (_, i) => an(i)),
        Array.from({ length: n }, (_, i) => i >= fest),
        0.05
      );
    assert.equal(W.eng, false, JSON.stringify(W.laeufe));
    W.stufen.forEach((q, i) => i && assert.ok(q.s - W.stufen[i - 1].s > 0.28, `${W.stufen.map(q => q.s.toFixed(2))}`));
    // the land is still followed
    for (let i = 0; i < n; i++)
      assert.ok(Math.abs(W.linie(i * 0.05) - an(i)) < 0.16, `${W.linie(i * 0.05)} for ${an(i)} at ${i}`);
  }
});
test('a stair has one height of step from end to end: no last one that is higher than those before it', () => {
  // three ways of real gardens, every 5 cm: [sample, height] …, level up to a and from b on (once they had 13, 13, 13 and 20 cm, 19 and 13, 15 and 17)
  for (const [K, a, b] of [
    [
      [
        [0, 0],
        [26, 0],
        [33, 0.164],
        [42, 0.302],
        [76, 0.754],
        [80, 0.837],
        [85, 0.981],
        [92, 1.198],
        [93, 1.213],
        [133, 1.213],
      ],
      26,
      93,
    ],
    [
      [
        [0, 0.163],
        [38, 0.163],
        [39, 0.317],
        [43, 0.434],
        [49, 0.546],
        [103, 1.213],
        [137, 1.27],
        [179, 1.775],
      ],
      38,
      180,
    ],
    [
      [
        [0, 0.594],
        [11, 0.594],
        [12, 0.605],
        [17, 0.715],
        [20, 0.756],
        [26, 0.797],
        [27, 0.914],
        [83, 0.914],
      ],
      10,
      27,
    ],
  ]) {
    const n = K[K.length - 1][0] + 1,
      an = i =>
        ((k, [p, h] = K[k - 1], [q, z] = K[k]) => h + ((z - h) * (i - p)) / (q - p))(
          Math.max(
            1,
            K.findIndex(q => q[0] >= i)
          )
        ),
      W = G.lege(
        Float64Array.from({ length: n }, (_, i) => an(i)),
        Array.from({ length: n }, (_, i) => i <= a || i >= b),
        0.05
      ),
      h = q => q.oben - q.unten;
    assert.equal(W.eng, false, JSON.stringify(W.laeufe));
    assert.ok(W.stufen.length > 1, JSON.stringify(W.laeufe));
    W.stufen.forEach((q, i) => {
      const v = W.stufen[i - 1];
      if (v && Math.max(q.lang, v.lang) < G.MASS.KURZ) nah(h(q), h(v), 0.016, W.stufen.map(r => h(r).toFixed(3)).join(' ')); // prettier-ignore
    });
    for (let i = 0; i < n; i++) nah(W.linie(i * 0.05), an(i), 0.16, `the land at ${i}`);
  }
});
test('a way that branches off leaves the ground of the other one as it is and joins it without a jump', () => {
  const haupt = weg([[0, 0], [-14, 0]]), // prettier-ignore
    ab = weg([[-6, 0], [-11, 6]], { b: 0.8 }), // prettier-ignore
    A = F.kette([haupt], hang(0.25), { wege: [haupt, ab] }),
    K = F.kette([haupt, ab], hang(0.25)),
    B = K.werke[1];
  assert.ok(B.stufen.length >= 1, 'it falls, too');
  for (let x = -13; x < -1; x += 0.07) for (const y of [-0.55, 0, 0.55]) assert.equal(K.hoehe(x, y), A.hoehe(x, y), `${x} ${y}`); // prettier-ignore
  assert.ok(
    B.stufen.every(q => Math.abs(q.y) > 0.6),
    'none of its steps lies on the other way'
  );
  // where it leaves it lies as high as the other way there, give or take one step
  const e = G.ort([[-6, 0], [-11, 6]])(0.95); // prettier-ignore
  nah(B.stand(e.x, e.y), K.werke[0].stand(e.x, e.y), 0.17);
  for (let s = 0.2; s < 7; s += 0.02) {
    const [p, q] = [s, s + 0.02].map(G.ort([[-6, 0], [-11, 6]])), // prettier-ignore
      d = Math.abs(K.hoehe(p.x, p.y) - K.hoehe(q.x, q.y));
    assert.ok(d < 0.2, `a jump of ${d} at ${s}`);
  }
});

// two places side by side, the left one three quarters of a metre higher, a hand's breadth between them; a short way leads from one to the other
const NEBEN = (H = 0.74, L = [[-1.5, 0], [2.6, 0]], o = {}, u = {}) => F.kette([eben({ P: RE(-4, -2, 0, 2), z: H, ...o }), eben({ P: RE(0.15, -2, 5, 2), z: 0, ...u }), weg(L)], () => 0.2); // prettier-ignore
test('no room between two places: the steps stand before the wall, on the lower one', () => {
  for (const L of [
    [
      [-1.5, 0],
      [2.6, 0],
    ],
    [
      [2.6, 0],
      [-1.5, 0],
    ],
    [
      [-0.4, 0],
      [0.5, 0],
    ],
    [
      [0.6, 0],
      [-0.4, 0],
    ],
  ]) {
    // prettier-ignore
    const K = NEBEN(0.74, L),
      W = K.werke[2],
      S = [...W.stufen].sort((a, b) => a.x - b.x);
    assert.equal(W.frei.length, 1);
    assert.equal(W.laeufe.length, 0);
    for (const q of S) {
      assert.ok(q.oben - q.unten > 0.13 && q.oben - q.unten < 0.19, `${q.oben - q.unten} high`);
      assert.ok(q.lang > 0.28 && schritt(q) > 0.59 && schritt(q) < 0.68, `stride ${schritt(q)}`);
      assert.ok(q.u[0] > 0.99, 'looks to the lower place');
    }
    // the wall is the topmost step, the first stone a step below it, close before its face
    nah(S[0].oben, 0.74 - (S[0].oben - S[0].unten), 0.002);
    nah(S[0].x - S[0].lang, 0.43, 0.02, 'it begins at the face of the wall');
    nah(S[S.length - 1].unten, 0, 0.001);
    // the wall stays whole and the ground as it was
    assert.ok(K.mauern(0).some(m => m.p.some((p, i) => i && m.p[i - 1][1] * p[1] <= 0 && Math.abs(p[0]) < 0.05)), 'closed'); // prettier-ignore
    const ohne = F.kette([eben({ P: RE(-4, -2, 0, 2), z: 0.74 }), eben({ P: RE(0.15, -2, 5, 2), z: 0 })], () => 0.2);
    for (let x = -3.9; x < 4.9; x += 0.1) nah(K.hoehe(x, 0.1), ohne.hoehe(x, 0.1), 1e-9, `ground at ${x}`);
    assert.deepEqual(K.mauern(2), [], 'no walls beside it');
  }
});
test('… a low wall there is a step itself, and without a wall the first stone lies flush', () => {
  assert.equal(NEBEN(0.16).werke[2].stufen.length, 0);
  const W = NEBEN(0.5, undefined, { tal: 'boeschung' }, { berg: 'boeschung' }).werke[2];
  nah(Math.max(...W.stufen.map(q => q.oben)), 0.5, 0.001);
  nah(Math.min(...W.stufen.map(q => q.x - q.lang)), 0, 0.02);
});

// ---------------- as it is drawn ----------------
const HANG = k => GELAENDEREIN.netz(x => k * x, 60, 1.5);
test('the ground drawn jumps where a stone hides it: one tread before it, the other behind, in a coarse net as in a fine one', () => {
  const N = HANG(0.25),
    K = F.kette([weg([[0.3, 0.2], [-11, 3]])], N.hoehe), // prettier-ignore
    W = K.werke[0],
    S = W.stufen.slice(1, -1); // (at both ends the land begins)
  assert.ok(S.length > 8 && S.every(q => q.lang > 0.7));
  for (const fein of [5, 6, 8]) {
    const B = F.flicken(N, K, { fein });
    for (const q of S)
      for (const v of [-0.55, 0, 0.55]) {
        const bei = d => gezeichnet(B, q.x - q.u[0] * d - q.u[1] * v, q.y - q.u[1] * d + q.u[0] * v);
        nah(bei(-0.03), q.unten, 0.02, `${fein}: the tread before it`);
        for (const d of [0.02, 0.2, 0.33]) assert.ok(bei(d) < q.oben - 0.05, `${fein}: under the stone ${bei(d) - q.oben}`); // prettier-ignore
        nah(bei(q.tief + 0.03), q.oben + 0.03 * W.laeufe[0].f, 0.02, `${fein}: the tread behind it`);
        // one walks on what is drawn
        nah(B.hoehe(q.x + q.u[0] * 0.03, q.y + q.u[1] * 0.03), bei(-0.03), 0.02, 'the foot');
      }
  }
});
test('under a stair the ground lies hidden, before its last step and behind its first one it is there again', () => {
  const N = HANG(0.4),
    K = F.kette([weg([[0, 0], [-9, 0]])], N.hoehe), // prettier-ignore
    S = K.werke[0].stufen;
  for (const fein of [3, 6]) {
    const B = F.flicken(N, K, { fein });
    for (const q of S)
      for (const d of [0.03, 0.15, q.tief - 0.03]) assert.ok(gezeichnet(B, q.x + d, 0) < q.oben - 0.02, `${fein}: ${gezeichnet(B, q.x + d, 0) - q.oben} at ${q.x + d}`); // prettier-ignore
    const e = S[S.length - 1];
    if (e.x > -8.9) nah(gezeichnet(B, e.x - 0.04, 0), e.unten, 0.015, 'at the last foot');
  }
});
test('beside the stones the bank runs smooth, the net has no hole and no fold', () => {
  const N = HANG(0.25),
    K = F.kette([weg([[0, 0], [-10, 0]])], N.hoehe), // prettier-ignore
    B = F.flicken(N, K, { fein: 6 });
  for (const y of [1, -1.05, 1.3])
    for (let x = -9.5; x < -0.5; x += 0.01) {
      const d = Math.abs(K.hoehe(x + 0.01, y) - K.hoehe(x, y));
      assert.ok(d < 0.012, `${d} at ${x.toFixed(2)} ${y}`);
    }
  nah(flaeche({ pos: B.pos, ix: B.ix }) + flaeche({ pos: N.pos, ix: B.rest }), 3600, 0.02);
});

test('beside a stone the earth runs up along its side: nowhere it stands upright, where the lawn would be drawn in streaks', () => {
  for (const [k, was] of [
    [0.13, 'single steps'],
    [0.25, 'a stride between them'],
    [0.42, 'a stair'],
  ]) {
    // prettier-ignore
    const N = HANG(k),
      K = F.kette([weg([[0.3, 0.2], [-9, 1.4]], { rand: 'boeschung' })], N.hoehe), // prettier-ignore
      W = K.werke[0],
      u = [W.stufen[0].u[0], W.stufen[0].u[1]];
    assert.ok(W.stufen.length > 4, was);
    for (const fein of [5, 8]) {
      const { pos, ix } = F.flicken(N, K, { fein });
      let steil = 0; // cm² steeper than 52 degrees
      for (let t = 0; t < ix.length; t += 3) {
        const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]].map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]),
          [p, q] = [b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])],
          n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
          l = Math.hypot(...n),
          m = [0, 1].map(i => (a[i] + b[i] + c[i]) / 3 - W.stufen[0][i ? 'y' : 'x']),
          quer = Math.abs(m[1] * u[0] - m[0] * u[1]),
          entlang = m[0] * u[0] + m[1] * u[1];
        // (outside of the stones, 2 cm wider than the way on each side, and not where the way ends)
        if (l / 2 < 2e-4 || quer < 0.625 || quer > 1.5 || entlang < 0.4 || entlang > 7) continue;
        if (Math.hypot(n[0], n[1]) > 1.3 * Math.abs(n[2])) steil += (l / 2) * 1e4;
      }
      assert.ok(
        steil < 15 * W.stufen.length,
        `${was}, ${fein}: ${steil.toFixed(0)} cm² beside ${W.stufen.length} steps`
      );
    }
  }
});

// ---------------- as things of a draft ----------------
// a way 9 m down the slope, in its own frame; az 90: its frame is the world's
const WEG = { id: 4, typ: 'weg-frei', x: -4.5, y: 0, az: 90, o: { f: { p: [[4.5, 0], [-4.5, 0]], b: 1.2 }, art: 'kies' } }, // prettier-ignore
  STUFEN = (fuer = {}, o = {}) => ({
    id: 9,
    typ: 'boden-stufen',
    x: -4.5,
    y: 0,
    az: 90,
    o: { f: WEG.o.f, rand: 'mauer', mauer: 'trocken', fuer: { id: 4, typ: 'weg-frei', x: -4.5, y: 0, az: 90, ...fuer }, ...o },
  }),
  FLAECHE = { id: 2, typ: 'boden-eben', x: 0, y: 0, az: 90, o: { f: { p: RE(-3, -2, 3, 2).map(q => [...q, 1]), zu: true }, rand: 'mauer', mauer: 'trocken', stufe: 'aus' } }; // prettier-ignore
test('steps are a thing: its line is the way, whichever of the two is listed first, the level area is there before', () => {
  for (const L of [
    [STUFEN(), FLAECHE],
    [FLAECHE, STUFEN()],
  ]) {
    const K = F.aus(L, hang(0.25));
    assert.deepEqual(
      K.werke.map(w => w.id),
      [2, 9]
    );
    assert.equal(K.werke[1].art, 'stufen');
    nah(K.werke[1].stufen[0].oben, 0, 0.005, 'flush with the area');
    assert.ok(K.mauern(1).length === 2 && K.mauern(0).length >= 1);
  }
  assert.ok(F.ist(STUFEN()));
  assert.equal(
    F.aus([STUFEN({}, { rand: 'boeschung' }), FLAECHE], hang(0.25)).mauern(1).length,
    0,
    'banks have no walls'
  );
  assert.equal(F.aus([STUFEN({}, { f: null })], hang(0.25)).werke.length, 0, 'nothing without a line');
});
test('steps go along with their way: moved, turned, drawn anew, made wider', () => {
  const s = STUFEN(),
    w = structuredClone(WEG),
    L = [s, w];
  assert.equal(F.folge(L), false, 'nothing happened yet');
  w.x += 1;
  w.az = 120;
  assert.equal(F.folge(L), true);
  assert.deepEqual([s.x, s.y, s.az], [w.x, w.y, w.az]);
  assert.equal(F.folge(L), false);
  w.o = { ...w.o, f: { p: [[4.5, 0], [0, 1], [-4.5, 0]], b: 1.5 } }; // prettier-ignore
  assert.equal(F.folge(L), true);
  assert.deepEqual(s.o.f, w.o.f);
  assert.notEqual(s.o.f, w.o.f, 'a form of its own, not the same one');
  assert.equal(F.folge(L), false);
});
test('steps of a garden that was just laid find their way by its place and its line', () => {
  const s = STUFEN({ id: 0 }),
    fremd = { ...structuredClone(WEG), id: 3, y: 5 },
    L = [fremd, s, structuredClone(WEG)];
  assert.equal(F.folge(L), false, 'nothing moved');
  assert.equal(s.o.fuer.id, 4);
  // without its way it stays where it is
  const allein = STUFEN({ id: 0 });
  F.folge([fremd, allein]);
  assert.deepEqual([allein.x, allein.y, allein.o.fuer.id], [-4.5, 0, 0]);
});

// ---------------- the stones ----------------
const bau = (o = {}, grund = hang(0.25), dinge = [FLAECHE], selbst = null) => {
  const it = selbst || STUFEN({}, o),
    K = F.aus([...dinge, it], grund),
    i = K.werke.findIndex(w => w.id === 9),
    erd = ERDE.miss(K, i, it),
    X = {
      P: [],
      W: [],
      C: [],
      L: [],
      fl: (kat, was, menge, e) => X.L.push([was, menge, e]),
      holz: (kat, was, q, l, n) => X.L.push([was, n, 'Stück', l]),
      netz: (m, p) => X.P.push({ m, ...p }),
    };
  const B = FORMENSTUFEN.baue(X, { ...it.o, erd }, {}),
    z = K.werke[i].stand(it.x, it.y);
  // every triangle in the world: its middle, its area as a vector
  const D = X.P.flatMap(({ m, bt, pos, tri }) =>
    Array.from({ length: tri.length / 3 }, (_, t) => {
      const E = [0, 1, 2].map(k => {
          const j = tri[t * 3 + k] * 3,
            [w] = GBFORM.welt(it, [[pos[j], pos[j + 1]]]);
          return [w[0], w[1], pos[j + 2] + z];
        }),
        [a, b, c] = E,
        u = b.map((v, k) => v - a[k]),
        v = c.map((q, k) => q - a[k]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(q => q / 2);
      return { m, bt, E, n, mitte: a.map((q, k) => (q + b[k] + c[k]) / 3) };
    })
  );
  return { K, X, B, D, z, erd, it, S: K.werke[i].stufen };
};
const ARTEN = ['stein', 'beton', 'holz'];
test('what a way takes is written into its thing: the flights, the walls, the soil, and is the same again when a plan is read', () => {
  const { erd, S } = bau();
  assert.equal(
    erd.laeufe.reduce((s, l) => s + l[2], 0),
    S.length
  );
  assert.equal(erd.mauer.length, 2);
  assert.ok(erd.auf > 0.3, `${erd.auf} m³`);
  assert.equal(JSON.stringify(erd).includes('0000'), false, 'to the centimetre');
  assert.ok(JSON.stringify(erd.laeufe).length < 40 * erd.laeufe.length, 'a plan is sent as a link');
  assert.deepEqual(ERDE.rein(JSON.parse(JSON.stringify(erd))), erd);
  // what comes from outside is numbers or nothing
  const boese = ERDE.rein({ ...erd, laeufe: [[0, 1, 1e9, 0, 1, 0], [0, 2, 3, 0, '<b>', 0], 'x', [0, 1, 2, 0, -0.3, 0]] }); // prettier-ignore
  assert.deepEqual(boese.laeufe, [[0, 1, 2, 0, -0.3, 0]]);
});
test('one treads on every step where it was reckoned, whatever it is made of', () => {
  for (const art of ARTEN) {
    const { D, S, X, z, it } = bau({ art, rand: 'boeschung' });
    assert.equal(X.W.length, S.length, `${art}: one place to tread for each`);
    for (const q of S) {
      // the middle of its stone, a hand's breadth from its front edge
      const [x, y] = [q.x - q.u[0] * 0.1, q.y - q.u[1] * 0.1],
        oben = D.filter(d => d.n[2] > 0.9 * Math.hypot(...d.n) && drin(d.E, x, y)).map(d => d.mitte[2]);
      assert.ok(oben.length, `${art}: a top at ${x.toFixed(2)}`);
      nah(Math.max(...oben), q.oben, 0.016, `${art}: its height`);
      const w = X.W.find(c => Math.abs(c[4] + z - q.oben) < 0.012);
      assert.ok(w, `${art}: walking on ${q.oben}`);
      const [m] = GBFORM.welt(it, [[w[5].x, w[5].y]]);
      nah(Math.hypot(m[0] - q.x + (q.u[0] * q.tief) / 2, m[1] - q.y + (q.u[1] * q.tief) / 2), 0, 0.03, 'in its middle');
    }
  }
});
const drin = (E, x, y) => {
  let v = 0;
  for (let i = 0; i < 3; i++) {
    const [a, b] = [E[i], E[(i + 1) % 3]],
      c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    v += c > -1e-9 ? 1 : c < 1e-9 ? -1 : 0;
  }
  return Math.abs(v) === 3;
};
test('its front looks down the way, reaches into the ground and is as wide as the way', () => {
  for (const art of ARTEN) {
    const { D, S } = bau({ art, rand: 'boeschung' });
    for (const q of S) {
      const vorn = D.filter(
          d =>
            d.n[0] * q.u[0] + d.n[1] * q.u[1] > 0.8 * Math.hypot(...d.n) &&
            Math.abs((d.mitte[0] - q.x) * q.u[0] + (d.mitte[1] - q.y) * q.u[1]) < 0.03 &&
            d.mitte[2] < q.oben + 0.02 &&
            d.mitte[2] > q.unten - 0.12
        ),
        P = vorn.flatMap(d => d.E),
        quer = P.map(p => (p[0] - q.x) * q.u[1] - (p[1] - q.y) * q.u[0]);
      assert.ok(vorn.length, `${art}: a front at ${q.x.toFixed(2)}`);
      assert.ok(Math.min(...P.map(p => p[2])) < q.unten - 0.04, `${art}: into the ground`);
      nah(Math.max(...quer), 0.62, 0.05, `${art}: to one side`);
      nah(Math.min(...quer), -0.62, 0.05, `${art}: to the other`);
    }
  }
});
test('steps that stand free reach down to the ground, seen from the side, too', () => {
  const eben2 = (id, P, h) => ({ id, typ: 'boden-eben', x: 0, y: 0, az: 90, o: { f: { p: P.map(q => [...q, 1]), zu: true }, rand: 'mauer', mauer: 'trocken', stufe: 'aus', h } }); // prettier-ignore
  for (const art of ARTEN) {
    const w = { id: 9, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f: { p: [[-1.5, 0], [2.6, 0]], b: 1.2 }, art, rand: 'mauer', mauer: 'trocken' } }, // prettier-ignore
      G = bau({}, () => 0, [eben2(2, RE(-4, -2, 0, 2), 0.74), eben2(3, RE(0.15, -2, 5, 2), 0)], w);
    assert.ok(G.S.length === 4 || G.S.length === 3, `${G.S.length}`);
    assert.equal(G.erd.frei.length, 1);
    assert.deepEqual(ERDE.rein(JSON.parse(JSON.stringify(G.erd))), G.erd);
    for (const q of G.S)
      for (const v of [-1, 1]) {
        const seite = G.D.filter(d => d.n[1] * v > 0.7 * Math.hypot(...d.n) && d.mitte[1] * v > 0.5 && d.E.some(p => p[0] < q.x) && d.E.some(p => p[0] > q.x - q.lang)); // prettier-ignore
        assert.ok(Math.min(...seite.flatMap(d => d.E.map(p => p[2]))) < 0.02, `${art}: open below ${q.x.toFixed(2)}`);
        assert.ok(Math.max(...seite.flatMap(d => d.E.map(p => p[2]))) > q.oben - 0.05, `${art}: closed up to its top`);
      }
  }
});
test('what lies under steps that stand free is bought, too: stone, concrete, boards and gravel up to each of them', () => {
  const eben2 = (id, P, h) => ({ id, typ: 'boden-eben', x: 0, y: 0, az: 90, o: { f: { p: P.map(q => [...q, 1]), zu: true }, rand: 'mauer', mauer: 'trocken', stufe: 'aus', h } }), // prettier-ignore
    liste = art => {
      const w = { id: 9, typ: 'boden-stufen', x: 0, y: 0, az: 90, o: { f: { p: [[-1.5, 0], [2.6, 0]], b: 1.2 }, art, rand: 'boeschung' } }, // prettier-ignore
        G = bau({}, () => 0, [eben2(2, RE(-4, -2, 0, 2), 0.74), eben2(3, RE(0.15, -2, 5, 2), 0)], w),
        // (between the ground and the underside of each step, as wide as it is)
        unter = G.S.reduce((s, q) => s + (q.unten - Math.min(...G.S.map(p => p.unten))) * q.lang * 1.24, 0);
      return { unter, m: was => G.X.L.filter(z => z[0].startsWith(was)).reduce((s, z) => s + z[1], 0), L: G.X.L };
    };
  const stein = liste('stein'), beton = liste('beton'), holz = liste('holz'); // prettier-ignore
  assert.ok(stein.unter > 0.15, `${stein.unter} m³`);
  // natural stone as in the dry walls: 2.4 t a cubic metre, a good quarter of it joints
  nah(stein.m('Mauersteine Naturstein') / stein.unter, 1.73, 0.05, 'stone');
  nah(beton.m('Beton '), beton.unter, 0.03, 'concrete');
  nah(holz.m('Schotter 0/32 hinter'), holz.unter, 0.03, 'gravel');
  // boards on both sides, 20 cm each
  assert.ok(holz.m('Eichenbohlen 4 × 20 cm') > (2 * holz.unter) / 1.24 / 0.2, `${holz.m('Eichenbohlen 4 × 20 cm')} m`);
  // in a slope the hill itself lies under them
  const im = bau({ rand: 'boeschung' }).X.L;
  assert.ok(!im.some(z => /^Mauersteine|^Beton /.test(z[0])));
});
test('nothing stands up over the treads: one would trip over it', () => {
  for (const art of ARTEN) {
    const { D, S } = bau({ art, rand: 'boeschung' });
    for (const { E } of D)
      for (const p of E) {
        const q = S.find(q => (t => t > -q.tief + 0.02 && t < -0.02)((p[0] - q.x) * q.u[0] + (p[1] - q.y) * q.u[1]));
        if (q)
          assert.ok(p[2] < q.oben + 0.02, `${art}: ${(p[2] - q.oben).toFixed(3)} over the step at ${p[0].toFixed(2)}`);
      }
  }
});
test('between walls the stones reach the walls, no strip of lawn stays in between; without one they are as wide as the way', () => {
  for (const art of ARTEN)
    for (const rand of ['mauer', 'boeschung']) {
      const { D, S, erd, X } = bau({ art, rand }),
        // how far a stone reaches to the left and to the right of the way's middle
        weit = q =>
          [-1, 1].map(s =>
            Math.max(
              ...D.filter(d => /ln_stein|ln_beton|ln_holz/.test(d.m) && d.bt === 'Stufe')
                .flatMap(d => d.E)
                .filter(p => Math.abs((p[0] - q.x) * q.u[0] + (p[1] - q.y) * q.u[1] + 0.08) < 0.09)
                .map(p => s * ((p[1] - q.y) * q.u[0] - (p[0] - q.x) * q.u[1]))
            )
          );
      assert.equal(erd.mauer.length, rand === 'mauer' ? 2 : 0);
      let n = 0;
      for (const q of S)
        weit(q).forEach((w, i) => {
          // where a wall runs along there, a foot before the step and behind it, too
          const s = i ? 1 : -1,
            nah0 = t => {
              const [x, y] = [q.x - q.u[0] * t - q.u[1] * 0.7 * s, q.y - q.u[1] * t + q.u[0] * 0.7 * s];
              return erd.mauer.some(({ p }) =>
                p.some((b, j) => {
                  const a = p[Math.max(0, j - 1)],
                    [dx, dy] = [b[0] - a[0], b[1] - a[1]],
                    k = Math.max(0, Math.min(1, ((x + 4.5 - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
                  return Math.hypot(a[0] + dx * k - 4.5 - x, a[1] + dy * k - y) < 0.1;
                })
              );
            },
            da = [-0.3, 0.1, 0.5].map(nah0);
          if (da.every(v => v)) (n++, nah(w, 0.71, 0.03, `${art}, a wall at ${q.x.toFixed(2)}`));
          else if (!da.some(v => v)) nah(w, 0.62, 0.03, `${art}, none at ${q.x.toFixed(2)}`);
        });
      assert.ok(rand === 'mauer' ? n >= 6 : !n, `${n} with a wall`);
      assert.ok(X.W.length >= S.length);
    }
});
test('whoever stands on the steps sees the walls beside them closed: no look into a basket or behind a slab of concrete', () => {
  // the first thing a look meets, from the middle of a step to one side: the front of a triangle, or its back
  const blick = (D, p, u) => {
    let t0 = 1e9,
      vorn = null;
    for (const { E, n } of D) {
      const nu = n[0] * u[0] + n[1] * u[1];
      if (Math.abs(nu) < 1e-9) continue;
      const t = (n[0] * (E[0][0] - p[0]) + n[1] * (E[0][1] - p[1]) + n[2] * (E[0][2] - p[2])) / nu;
      if (t < 0.05 || t >= t0) continue;
      const q = [p[0] + u[0] * t, p[1] + u[1] * t, p[2]],
        drin = [0, 1, 2].every(i => {
          const [a, b] = [E[i], E[(i + 1) % 3]],
            c = [0, 1, 2].map(k => (b[(k + 1) % 3] - a[(k + 1) % 3]) * (q[(k + 2) % 3] - a[(k + 2) % 3]) - (b[(k + 2) % 3] - a[(k + 2) % 3]) * (q[(k + 1) % 3] - a[(k + 1) % 3])); // prettier-ignore
          return c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > -1e-9;
        });
      if (drin) [t0, vorn] = [t, nu < 0];
    }
    return vorn;
  };
  for (const mauer of ['trocken', 'beton', 'gabionen', 'palisaden']) {
    const { D, S } = bau({ rand: 'mauer', mauer }, hang(0.42)),
      M = D.filter(d => !/^Stufe|^Auftritt|^Gel|^Hand/.test(d.bt || ''));
    let [n, offen] = [0, []];
    for (const q of S)
      for (const s of [-1, 1])
        for (const h of [0.03, 0.06, 0.15, 0.3]) {
          const v = blick(M, [q.x - q.u[0] * 0.17, q.y - q.u[1] * 0.17, q.oben + h], [-q.u[1] * s, q.u[0] * s]);
          if (v === null) continue;
          n++;
          if (!v) offen.push(`${q.x.toFixed(2)} ${s} ${h}`);
        }
    // … and from below along the wall: where one basket or slab stands higher than the one before it, its end is closed
    const T = FORMENMAUER.ARTEN[mauer].dick,
      e = S[S.length - 1];
    for (const s of [-1, 1])
      for (const w of [0.3, 0.5, 0.7])
        for (let z = e.unten + 0.2; z < S[0].oben + 0.1; z += 0.07) {
          const v = (0.7 + T * w) * s,
            b = blick(M, [e.x + e.u[0] * 1.5 - e.u[1] * v, e.y + e.u[1] * 1.5 + e.u[0] * v, z], [-e.u[0], -e.u[1]]);
          if (b === null) continue;
          n++;
          if (!b) offen.push(`from below ${s} ${w} ${z.toFixed(2)}`);
        }
    assert.ok(n > 6, `${mauer}: ${n} looks meet a wall`);
    // (between two round posts or two rough stones there may be a slit)
    assert.ok(offen.length <= n * 0.04, `${mauer}: ${offen.length} of ${n} open, ${offen.slice(0, 5).join(', ')}`);
  }
});
test('the cover of the way lies as high as the stones: they reach up to it, gravel or slabs', () => {
  const kies = bau({ rand: 'boeschung' }),
    hoch = o => bau({ rand: 'boeschung', fuer: { id: 4, typ: 'weg-frei', x: -4.5, y: 0, az: 90, b: 1.2, d: o } });
  const [oben, unten] = [Math.max, Math.min].map(m => X => m(...X.D.flatMap(t => t.E.map(p => p[2]))));
  for (const d of [0.036, 0.05, 0.115]) {
    const B = hoch(d);
    nah(oben(B) - oben(kies), d, 1e-6, 'the stones');
    nah(unten(B), unten(kies), 1e-6, 'they stand in the ground as before');
    B.X.W.forEach((w, i) => nah(w[4] - kies.X.W[i][4], d, 1e-6, 'and what one walks on'));
  }
  // how high it lies is taken from the way, and goes along when that gets another one
  const W = structuredClone(WEG),
    s = STUFEN(),
    d = belag => ((W.o.belag = belag), F.folge([W, s]), s.o.fuer.d);
  assert.deepEqual([undefined, 'platten', 'gras', 'splitt', 'bohlen'].map(d), [0.036, 0.05, undefined, 0.034, 0.115]);
  assert.equal(F.folge([W, s]), false, 'the same again changes nothing');
  for (const [k, B] of Object.entries(GBWEG.BELAG))
    if (['kies', 'splitt', 'mulch'].includes(k)) assert.equal(d(k), B.z, k);
});
test('what is bought: a stone or beam for each step, two or three beside each other on a wide way', () => {
  const menge = (o, was) =>
      bau(o)
        .X.L.filter(z => z[0].startsWith(was))
        .reduce((s, z) => s + z[1], 0),
    n = bau().S.length;
  assert.equal(menge({ art: 'stein' }, 'Blockstufen Naturstein'), 3 * n);
  nah(menge({ art: 'beton' }, 'Blockstufen Beton'), 1.2 * n, 0.01);
  nah(menge({ art: 'holz' }, 'Eichenbalken'), 1.24 * n, 0.02);
  const breit = { f: { p: WEG.o.f.p, b: 2.4 } };
  assert.equal(menge({ art: 'stein', ...breit }, 'Blockstufen Naturstein'), 6 * n);
  // the side walls are on the list, too, where there are any
  assert.ok(bau().X.L.some(z => z[0].startsWith('Mauersteine')) && !bau({ rand: 'boeschung' }).X.L.some(z => z[0].startsWith('Mauersteine'))); // prettier-ignore
});
test('everything on the list has a price', () => {
  // (the table of gb_liste.js as the seam makes it: what a row begins with decides)
  const naht = readFileSync(new URL('../../planer/naht_formen.py', import.meta.url), 'utf8'),
    liste = readFileSync(new URL('../../src/gbau/gb_liste.js', import.meta.url), 'utf8'),
    PREISE = [...(naht + liste).matchAll(/\['([^'\]]+)', ([\d.]+),/g)].map(m => m[1]);
  for (const art of ARTEN)
    for (const [was] of bau({ art }).X.L.filter(z => !/^Boden /.test(z[0])))
      assert.ok(
        PREISE.some(p => was.startsWith(p)),
        `${art}: ${was}`
      );
});
test('steps and walls say that they know the height of what carries a walker: the slope below does not lift it once more', () => {
  const T = Object.fromEntries(ERDE.typen(d => ({ ...d }), []).map(t => [t.id, t])),
    { X, erd, it } = bau();
  assert.equal(ERDE.klein['boden-stufen'](X, T['boden-stufen'], { ...T['boden-stufen'].def, ...it.o, erd }, {}).info.eigenhoch, true); // prettier-ignore
  assert.equal(ERDE.klein['boden-eben'](X, T['boden-eben'], { ...T['boden-eben'].def, ...FLAECHE.o }, {}).info.eigenhoch, true); // prettier-ignore
});
test('a long stair stays light enough for a laptop', () => {
  const { D, S } = bau({}, hang(0.33), []);
  assert.ok(S.length > 15);
  assert.ok(D.length < 420 * S.length, `${Math.round(D.length / S.length)} triangles a step`);
});

test('in the catalogue: natural stone, concrete, wood with gravel, between banks or walls; its name says how many', () => {
  const T = ERDE.typen(d => ({ ...d }), []).find(t => t.id === 'boden-stufen');
  assert.deepEqual(
    T.wahl.find(w => w.k === 'art').opt.map(q => q.id),
    ARTEN
  );
  assert.ok(T.karten.length >= 3 && T.karten.every(k => FORMENBILD.svg('boden-stufen-' + k.id).startsWith('<svg')));
  const { X, erd, it, S } = bau(),
    o = Object.assign({}, T.def, it.o, { erd });
  T.passe(o, { ...it.o, erd });
  assert.deepEqual(o.erd, erd);
  assert.deepEqual(o.fuer, it.o.fuer);
  const B = ERDE.klein['boden-stufen'](X, T, o, {});
  assert.ok(B.name.includes(String(S.length)) && /Stufen/.test(B.name), B.name);
  assert.equal(B.info.stufen.n, S.length);
  // one has to clear the grass there, and a way gentle enough has none
  assert.notEqual(B.bare, false);
  const flach = bau({}, hang(0.05), []);
  assert.match(
    ERDE.klein['boden-stufen'](flach.X, T, { ...T.def, ...flach.it.o, erd: flach.erd }, {}).name,
    /^Weg ohne Stufen/
  );
});
